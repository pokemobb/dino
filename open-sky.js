// ท้องฟ้าครึ่งเกาะ: ตะวันออกกลางวัน ตะวันตกกลางคืน มีดาว ทางช้างเผือก พระจันทร์ ดาวตก และสิ่งมีชีวิตบนฟ้า (นก เทอโรซอร์ หิ่งห้อย เห็ดเรืองแสง)
import * as THREE from 'three';
import { groundY, U, M, SUND, NF, nightAt, slope } from './open-world.js?v=1798397634';
const { sin, cos, min, max, abs, hypot, atan2, exp, sqrt, PI } = Math, TAU = PI * 2, V3 = THREE.Vector3, R = (a = 0, b = 1) => a + (b - a) * Math.random();

export function createSky(FOG) {
  const skyU = { uF: { value: FOG }, uT: { value: 0 }, uS: { value: SUND.clone() }, uE: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 32), new THREE.ShaderMaterial({ side: 1, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: `varying vec3 d; uniform vec3 uF,uS; uniform float uT,uE; ${NF}
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.62,1.22,-1.22,1.62)*p+7.1;a*=.5;}return s;}
    vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
    vec3 star(vec3 e,float S,float den,float sz){ vec3 p=e*S,i=floor(p),q=h3(i); if(q.x>den) return vec3(0.); vec3 r=h3(i+17.); vec3 f=fract(p)-.5-(r-.5)*.7; float m=pow(q.y,5.)*1.0+.10, a=smoothstep(sz*(.6+m),0.,length(f)); float tw=.72+.28*sin(uT*(1.5+4.*q.z)+q.y*40.); return mix(vec3(1.,.80,.62),vec3(.70,.84,1.),q.z)*a*(.35+3.4*m)*tw; }
    // ดาวเคราะห์วงแหวน: ลูกแก๊สมีแถบพายุ เงากลางคืน บรรยากาศขอบ และวงแหวนบังหน้า-หลัง
    vec4 planet(vec3 e,vec3 P,float Rr,vec3 L,vec3 Rn,vec3 a,vec3 b,vec3 g,float ring){ float bb=dot(e,P); vec4 o=vec4(0.); float d2=1.-bb*bb, R2=Rr*Rr, ts=9.; if(bb<=0.) return o;
      if(d2<R2){ ts=bb-sqrt(R2-d2); vec3 N=(e*ts-P)/Rr; float la=dot(N,Rn), lo=atan(dot(N,normalize(cross(Rn,vec3(0.,1.,.2)))),dot(N,normalize(cross(Rn,cross(Rn,vec3(0.,1.,.2)))))); float w=fb(vec2(lo*2.2+uT*.006,la*7.)), bn=fb(vec2(la*13.+w*1.7,3.+w*.5)); vec3 c=mix(a,b,smoothstep(.30,.72,bn)); c*=.72+.6*fb(vec2(lo*5.+w*3.+uT*.01,la*26.)); float nl=dot(N,L), li=smoothstep(-.16,.75,nl), rim=pow(1.-max(0.,-dot(N,e)),3.); c=c*(li*1.25+.035)+g*rim*(.25+.9*smoothstep(-.3,.6,nl)); if(ring>0.){ float sd=abs(dot(N,Rn)-.10); c*=1.-.45*smoothstep(.10,.02,sd)*li; } o=vec4(c,smoothstep(R2,R2*.985,d2)); }
      if(ring>0.){ float tt=dot(P,Rn)/dot(e,Rn); if(tt>0.){ vec3 q=e*tt-P; float r=length(q)/Rr; if(r>1.28&&r<2.45){ float de=smoothstep(1.28,1.40,r)*smoothstep(2.45,2.25,r)*(.35+.65*n(vec2(r*24.,2.)))*(.55+.45*n(vec2(r*90.,7.)))*(1.-.85*smoothstep(.035,.0,abs(r-1.93))); float sh=smoothstep(.75,1.05,length(q/Rr-L*dot(q/Rr,L)))+step(0.,dot(q,L)); float al=de*.85*(tt<ts?1.:1.-o.a); vec3 rc=mix(b,vec3(.95,.90,.85),.45)*(.10+.95*min(1.,sh)); o.rgb=mix(o.rgb,rc,al); o.a=max(o.a,al); } } }
      else if(o.a<.01){ } return o; }
    void main(){ vec3 e=normalize(d); float y=max(e.y,0.), su=max(dot(e,uS),0.);
      float nk=nf(cameraPosition.xz+e.xz*26.*(1.-y*.7)); if(uE>.5) nk=0.;
      // กลางวัน: ฟ้าเข้มด้านบน ขอบฟ้าอมหมอก เมฆสองชั้นมีเงาในตัว
      vec3 c=mix(uF,vec3(.070,.165,.330),1.-pow(1.-y,2.6)); c+=vec3(.42,.36,.27)*pow(su,6.)*(1.-smoothstep(0.,.6,y))*.8;
      vec2 u=e.xz/(y+.13)*.95+uT*.0035; float q=fb(u), q2=fb(u+uS.xz*.16), q3=fb(u*2.7+3.); float k=smoothstep(.45,.66,q+(q3-.5)*.16)*smoothstep(.015,.17,y); float li=clamp(.50+(q-q2)*4.6,0.,1.);
      vec3 cl=mix(vec3(.17,.215,.27),vec3(.80,.79,.77),li)*(1.-.35*smoothstep(.62,.85,q)); cl+=vec3(1.,.86,.66)*pow(su,8.)*.5*(1.-k*.6); vec3 day=mix(c,mix(uF,cl,smoothstep(.0,.28,y)*.8+.2),k*.92);
      day+=vec3(1.,.93,.80)*(pow(su,14.)*.10+pow(su,900.)*6.)*(1.-k*.75);
      vec3 col=day;
      if(nk>.003){ // กลางคืน
        vec3 g=mix(vec3(.014,.030,.062),vec3(.0035,.0080,.024),smoothstep(0.,.55,y));
        vec3 A=normalize(vec3(.52,.46,.72)); float t=dot(e,A); vec2 mu=vec2(atan(dot(e,normalize(cross(A,vec3(0.,1.,0.)))),dot(e,normalize(cross(A,cross(A,vec3(0.,1.,0.))))))*3.,t*7.); float f1=fb(mu*1.3+2.), f2=fb(mu*3.1+9.); float bd=exp(-pow(t/.23,2.)), core=exp(-pow(t/.10,2.)); float du=smoothstep(.42,.70,f2)*core;
        vec3 mw=(vec3(.055,.070,.125)*bd*(.35+1.1*f1)+vec3(.150,.105,.115)*core*smoothstep(.30,.75,f1))*(1.-.80*du);
        vec3 s=star(e,46.,.34,.105)+star(e.zxy,88.,.40,.115)*.75+star(e.yzx,150.,.30+.5*bd,.15)*.5; s*=smoothstep(.0,.16,y)*(1.-.55*du);
        g+=mw*smoothstep(0.,.16,y)*1.7+s*1.35;
        // เนบิวลาสีและแสงเหนือพาดขอบฟ้า
        { float az=atan(e.x,e.z), n1=fb(e.xz*1.8+e.y*2.4+11.), n3=fb(e.zy*2.6+n1*1.6+4.); g+=(vec3(.17,.035,.21)*smoothstep(.45,.85,n1)+vec3(.015,.11,.19)*smoothstep(.45,.85,n3))*(1.-.5*y);
          float azw=.5*smoothstep(2.4,3.14159,abs(az)), aS=az>0.?-6.28318:6.28318; for(int ai=0;ai<2;ai++){ float aw=ai==0?1.-azw:azw; if(aw>.001){ float aZ=az+(ai==0?0.:aS); float cv=n(vec2(aZ*2.2+uT*.012,uT*.02))*.5+n(vec2(aZ*5.+7.,uT*.03))*.22, h0=.085+.17*cv, k2=(y-h0)/.26, ry=.45+.55*n(vec2(aZ*46.+uT*.18,uT*.10)); float au=smoothstep(0.,.10,k2)*exp(-max(k2,0.)*3.4)*ry*smoothstep(.36,.62,n(vec2(aZ*1.4+3.+uT*.01,2.))); g+=mix(vec3(.05,.85,.42),vec3(.42,.14,.80),smoothstep(.05,.75,k2))*au*.62*aw; } } }
        // ดาวตก
        float ti=floor(uT/6.5), tf=fract(uT/6.5)*6.5; vec3 r=h3(vec3(ti,3.,7.)); vec3 p0=normalize(vec3(-.8+.9*r.x,.34+.35*r.y,-1.+2.*r.z)), dr=normalize(cross(p0,vec3(.3,1.,.2))+vec3(0.,-.45,0.)); float sp=tf*.62; vec3 pe=e-p0; float al=dot(pe,dr), pd=length(pe-dr*al); g+=vec3(.8,.92,1.)*smoothstep(.0035,0.,pd)*smoothstep(sp-.22,sp,al)*step(al,sp)*(1.-smoothstep(.35,.95,tf))*2.2;
        // พระจันทร์
        float md=acos(clamp(dot(e,uS),-1.,1.)); vec3 mx=normalize(cross(uS,vec3(0.,1.,0.))), my=cross(mx,uS); vec2 mp=vec2(dot(e,mx),dot(e,my))/.040; float mr=length(mp), disc=smoothstep(1.,.94,mr); float cr=mr<1.1?fb(mp*1.7+4.)*.6+fb(mp*4.+1.)*.4:0.; g=mix(g,vec3(.92,.94,.98)*(.62+.75*smoothstep(.36,.62,cr))*(1.-.35*mr*mr),disc); g+=vec3(.30,.42,.62)*(exp(-md*22.)*.34+exp(-md*6.)*.085);
        // เมฆบางสะท้อนแสงจันทร์
        float ck=smoothstep(.50,.78,q)*smoothstep(.02,.2,y)*.34; g=mix(g,vec3(.020,.032,.058)+vec3(.10,.13,.18)*li*(.18+pow(su,3.)),ck);
        vec4 p1=planet(e,normalize(vec3(-.95,.27,.31)),.235,normalize(vec3(.35,.55,.75)),normalize(vec3(.28,.90,.34)),vec3(.62,.27,.16),vec3(.98,.70,.44),vec3(.30,.55,1.),1.), p2=planet(e,normalize(vec3(.42,.26,.87)),.070,normalize(vec3(-.6,.5,-.3)),vec3(0.,1.,0.),vec3(.16,.12,.42),vec3(.55,.35,.85),vec3(.75,.4,1.),0.), p3=planet(e,normalize(vec3(.22,.40,.89)),.024,normalize(vec3(-.6,.5,-.3)),vec3(0.,1.,0.),vec3(.12,.40,.40),vec3(.55,.85,.75),vec3(.4,1.,.9),0.);
        g=mix(g,p1.rgb*1.15,p1.a); g=mix(g,p2.rgb*1.2,p2.a); g=mix(g,p3.rgb*1.2,p3.a); float pg=max(dot(e,normalize(vec3(-.95,.27,.31))),0.); g+=vec3(.20,.10,.07)*pow(pg,9.)*.55*(1.-p1.a);
        col=mix(day,g,smoothstep(.08,.92,nk)); float tw=4.*nk*(1.-nk); col+=(vec3(.52,.20,.075)*exp(-y*7.)+vec3(.16,.06,.13)*exp(-y*2.6))*tw*.62; }
      if(uE>.5&&e.y<0.) col=vec3(.055,.060,.038);
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); sky.renderOrder = -10; sky.frustumCulled = false;
  // แสงรอบทิศจากท้องฟ้าจริงของเกาะ ใช้สะท้อนบนทุกผิว
  const env = r => { const s = new THREE.Scene(), m = sky.clone(), p = new THREE.PMREMGenerator(r); s.add(m); skyU.uE.value = 1; const k = r.toneMapping; const t = p.fromScene(s, .02, .1, 900).texture; r.toneMapping = k; skyU.uE.value = 0; s.remove(m); return t; };
  return { sky, skyU, env };
}

/* ---------- สิ่งมีชีวิตบนฟ้าและแสงกลางคืน ---------- */
export function createLife({ scene, isle, P, lead, snd }) {
  const root = new THREE.Group(); scene.add(root);
  // นก: ลำตัวเพรียว ปีกสองท่อนมีปลายขน หางแผ่
  const wing = (W, seg, chord, sweep, thick) => { const P0 = [], I = [], n = seg, m = 4; for (const s of [-1, 1]) { const o = P0.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, c = chord(t), x = s * W * t, z0 = sweep(t); for (let j = 0; j <= m; j++) { const v = j / m; P0.push(x, thick * sin(PI * v) * (1 - t * .8), z0 + c * (.5 - v)); if (i && j) { const a = o + (i - 1) * (m + 1) + j - 1, b = a + m + 1; s > 0 ? I.push(a, b, a + 1, b, b + 1, a + 1) : I.push(a, a + 1, b, b, a + 1, b + 1); } } } } return [P0, I]; };
  const merge = L => { const P0 = [], I = []; for (const [p, i] of L) { const o = P0.length / 3; P0.push(...p); I.push(...i.map(q => q + o)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const lathe = (pts, sy = 1) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 10).rotateX(PI / 2).scale(1, sy, 1); return [[...g.attributes.position.array], [...g.index.array]]; };
  const birdG = merge([wing(.72, 9, t => .30 * (1 - .15 * t) * sqrt(max(.02, 1 - t ** 3)), t => .06 + .10 * sin(t * 2.2) - .16 * t * t, .03), lathe([[0, -.34], [.035, -.30], [.075, -.12], [.085, .04], [.06, .2], [.052, .27], [.035, .33], [.008, .39], [0, .40]]), [[0, .01, -.24, -.12, 0, -.50, 0, .01, -.47, .12, 0, -.50], [0, 1, 2, 0, 2, 3]]]);
  // เทอโรซอร์: ปีกหนังกว้าง ลำตัวเล็ก หัวมีหงอนยาวและจะงอยปาก
  const pterG = merge([wing(3.5, 16, t => (1.35 * (1 - t) ** .75 + .28 * (1 - t)) * (1 + .10 * sin(t * PI * 3)) + .03, t => .35 + .55 * sin(min(1, t * 2.2) * PI / 2) - 1.15 * max(0, t - .42) ** 1.25 - .5 * (1 - t) * .5, .05), lathe([[0, -1.05], [.05, -.9], [.17, -.45], [.24, 0], [.21, .42], [.11, .68], [.085, .95], [.12, 1.12], [.14, 1.26], [.10, 1.42], [.05, 1.75], [.018, 2.2], [0, 2.28]], 1.05), [[0, .10, 1.32, 0, .72, .52, 0, .60, .42, 0, .05, 1.05], [0, 1, 2, 0, 2, 3]]]);
  const flap = (hz, am, tip) => s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; attribute vec2 aF;').replace('#include <begin_vertex>', `#include <begin_vertex>
    { float a=abs(position.x), f=uT*${hz.toFixed(2)}*aF.y+aF.x, g=smoothstep(-.35,.5,sin(uT*.23*aF.y+aF.x*2.3)); float w=sin(f)*g, w2=sin(f-1.05)*g; transformed.y+=a*(w*${am.toFixed(3)}+.10)+max(a-${tip.toFixed(2)},0.)*(w2-w)*${(am * .9).toFixed(3)}; transformed.x*=1.-.12*abs(w); }`); };
  const mkFlock = (g, m, n) => { const I = new THREE.InstancedMesh(g, m, n); I.frustumCulled = false; const f = new Float32Array(n * 2); for (let i = 0; i < n; i++) { f[i * 2] = R(0, TAU); f[i * 2 + 1] = R(.85, 1.15); } g.setAttribute('aF', new THREE.InstancedBufferAttribute(f, 2)); root.add(I); return I; };
  const NB = 34, birds = mkFlock(birdG, M({ color: '#33312f', side: 2, roughness: .85 }, flap(9.5, .62, .34)), NB), NP = 4, pters = mkFlock(pterG, M({ color: '#6b5543', side: 2, roughness: .8, emissive: '#2a1a10', emissiveIntensity: .5 }, flap(2.3, .34, 1.5)), NP);
  const FL = [{ n: 13, r: 78, h: 20, w: .062, a: 0, v: 1 }, { n: 12, r: 96, h: 27, w: -.05, a: 2.2, v: 1 }, { n: 9, r: 52, h: 13, w: .10, a: 4.1, v: 0 }]; let k = 0; const BD = []; for (const f of FL) for (let i = 0; i < f.n; i++) BD.push({ f, i, ox: f.v ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.55 + R(-.3, .3) : R(-6, 6), oz: f.v ? -Math.ceil(i / 2) * 1.35 + R(-.3, .3) : R(-6, 6), oy: R(-.7, .7) * (f.v ? 1 : 2.4), s: R(1.25, 1.7) });
  const PT = Array.from({ length: NP }, (_, i) => ({ r: [62, 88, 74, 104][i], h: [19, 25, 30, 22][i], w: [.055, -.045, .05, .038][i], a: i * 1.7 + .4, s: [1, 1.25, .85, 1.1][i], cx: 0, cz: 0 })), CC = new V3(), O = new THREE.Object3D(); O.rotation.order = 'YXZ';

  /* ---------- จุดแสง: หิ่งห้อยและเรืองแสงของพืช ---------- */
  const glowM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, uH: U.uH }, vertexShader: `attribute vec4 aC; attribute vec2 aS; varying vec4 c; uniform float uT; uniform vec2 uH; void main(){ vec4 p=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; float b=aS.y<0.?.82+.18*sin(uT*.9+position.x):pow(.5+.5*sin(uT*(1.1+aS.y)+aS.y*50.),2.2); c=vec4(aC.rgb,aC.a*b*(1.-smoothstep(45.,80.,-p.z))*smoothstep(.8,2.6,-p.z)); gl_PointSize=min(uH.y*.22,aS.x*uH.y*projectionMatrix[1][1]*.5/-p.z); }`, fragmentShader: `varying vec4 c; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.||c.a<.004) discard; float a=pow(1.-r,2.4)*.55+smoothstep(.16,.0,r)*.9; gl_FragColor=vec4(c.rgb*a*c.a,1.);
    #include <colorspace_fragment>
  }` });
  const points = n => { const g = new THREE.BufferGeometry(), a = (k, s) => { const b = new THREE.BufferAttribute(new Float32Array(n * s), s); g.setAttribute(k, b); return b; }, o = { p: a('position', 3), c: a('aC', 4), s: a('aS', 2) }; const m = new THREE.Points(g, glowM); m.frustumCulled = false; m.renderOrder = 8; root.add(m); o.m = m; return o; };
  const NFly = 60, fly = points(NFly), FD = Array.from({ length: NFly }, () => ({ x: 1e6, y: 0, z: 0, a: R(0, TAU), b: R(.4, 1.1), r: R(.4, 1.4), n: 0 })); for (let i = 0; i < NFly; i++) { const w = Math.random() < .8; fly.c.setXYZW(i, w ? .85 : .45, w ? 1 : .95, w ? .28 : .85, 0); fly.s.setXY(i, R(.34, .6), R(.1, 1.6)); }

  /* ---------- เห็ดและดอกไม้เรืองแสง ฝั่งกลางคืน ---------- */
  const HUE = [['#2ff0d0', .25, 1, .85], ['#5ab4ff', .30, .62, 1], ['#b57bff', .66, .42, 1]], spots = []; { let sd = 991; const rr = (a = 0, b = 1) => (sd = sd * 16807 % 2147483647, a + (b - a) * sd / 2147483647); const solids = []; for (const q in isle.trees) for (const [x, , z, s] of isle.trees[q].L) if (nightAt(x, z) > .7) solids.push([x, z, isle.trees[q].r * s]);
    for (let i = 0; i < 2600 && spots.length < 44; i++) { const s = solids[rr(0, solids.length) | 0], a = rr(0, TAU), x = s[0] + cos(a) * (s[2] + rr(.25, .8)), z = s[1] + sin(a) * (s[2] + rr(.25, .8)), h = groundY(x, z), [p, q] = slope(x, z); if (nightAt(x, z) < .7 || h < .35 || hypot(p, q) > .8 || spots.some(o => hypot(o.x - x, o.z - z) < 11)) continue; spots.push({ x, y: h, z, c: rr(0, 3) | 0, s: rr(.7, 1.35), a: rr(0, TAU) }); } }
  const cap = new THREE.LatheGeometry([[0, .30], [.06, .295], [.12, .265], [.155, .215], [.162, .19], [.14, .198], [.05, .21], [0, .21]].map(p => new THREE.Vector2(...p)), 18), stem = new THREE.LatheGeometry([[.034, -.05], [.026, .06], [.02, .15], [.024, .215]].map(p => new THREE.Vector2(...p)), 10), NM = spots.length * 5;
  const caps = new THREE.InstancedMesh(cap, M({ color: '#ffffff', roughness: .35, emissive: '#ffffff', emissiveIntensity: 1 }, s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=vColor*vColor*7.5; diffuseColor.rgb*=.4;'); }), NM), stems = new THREE.InstancedMesh(stem, M({ color: '#b9d8d8', roughness: .6, emissive: '#3aa0a0', emissiveIntensity: 1.6 }, () => {}), NM), C = new THREE.Color(); let m = 0; const halo = points(spots.length);
  spots.forEach((q, i) => { for (let j = 0; j < 5; j++) { const a = q.a + j * 2.1, d = j ? .16 + .09 * j : 0, x = q.x + cos(a) * d, z = q.z + sin(a) * d, s = q.s * (j ? .95 - .12 * j : 1.55); O.position.set(x, groundY(x, z) - .01, z); O.rotation.set(.12 * cos(a) * (j ? 1 : 0), a, .16 * sin(a)); O.scale.setScalar(s); O.updateMatrix(); caps.setMatrixAt(m, O.matrix); stems.setMatrixAt(m, O.matrix); caps.setColorAt(m, C.set(HUE[q.c][0])); m++; } const h = HUE[q.c]; halo.p.setXYZ(i, q.x, q.y + .38 * q.s, q.z); halo.c.setXYZW(i, h[1], h[2], h[3], .34); halo.s.setXY(i, 2.6 * q.s, -1); }); caps.count = stems.count = m; caps.frustumCulled = stems.frustumCulled = false; root.add(caps, stems); isle.glow = spots;
  let gt = 0, L4 = []; const G = U.uG.value, GC = U.uGC.value; // ช่อง 0 = แสงนวลรอบตัวนำ ช่อง 1 = แสงจากชุดหรือยาน ช่อง 2-5 = เห็ด
  return { root, birds, pters, tick(dt, T, wet, cam) {
    const l = P(lead()), nk = nightAt(l.x, l.z), cn = nightAt(cam.position.x, cam.position.z); root.visible = !wet; CC.x += (l.x - CC.x) * (1 - exp(-dt * .35)); CC.z += (l.z - CC.z) * (1 - exp(-dt * .35)); const base = max(0, groundY(CC.x, CC.z)) * .8;
    for (const f of FL) f.a += f.w * dt; BD.forEach((b, i) => { const f = b.f, sg = Math.sign(f.w), rr = f.r + b.ox + 7 * sin(T * .11 + f.h), a = f.a + sg * b.oz / f.r, x = CC.x + sin(a) * rr, z = CC.z + cos(a) * rr; O.position.set(x, base + f.h + b.oy + .5 * sin(T * .8 + b.i) + 2.5 * sin(T * .13 + f.r), z); O.rotation.set(0, a + sg * PI / 2, -sg * .16); O.scale.setScalar(b.s * (1 - .999 * min(1, nightAt(x, z) * 1.5))); O.updateMatrix(); birds.setMatrixAt(i, O.matrix); }); birds.instanceMatrix.needsUpdate = true;
    PT.forEach((q, i) => { q.a += q.w * dt; const r = q.r + 14 * sin(T * .06 + i * 2), a = q.a, sg = Math.sign(q.w); O.position.set(CC.x + sin(a) * r, base + q.h + 3 * sin(T * .17 + i), CC.z + cos(a) * r); O.rotation.set(-.06 * cos(T * .17 + i), a + sg * PI / 2, -sg * (.22 + .10 * sin(T * .3 + i))); O.scale.setScalar(q.s); O.updateMatrix(); pters.setMatrixAt(i, O.matrix); }); pters.instanceMatrix.needsUpdate = true;
    // หิ่งห้อยอยู่รอบตัวนำเฉพาะฝั่งมืด
    fly.m.visible = halo.m.visible = cn > .02 || nk > .02 || nightAt(l.x - 40, l.z + 40) > .02; if (nk > .02) { FD.forEach((f, i) => { if (hypot(f.x - l.x, f.z - l.z) > 24) { const a = R(0, TAU), r = f.x > 1e5 ? 23 * sqrt(Math.random()) : R(16, 23); f.x = l.x + cos(a) * r; f.z = l.z + sin(a) * r; const h = groundY(f.x, f.z); f.y = max(h, 0) + R(.35, 2.6); f.n = nightAt(f.x, f.z) * (h > -.6 ? 1 : 0); } fly.p.setXYZ(i, f.x + f.r * sin(T * .5 * f.b + f.a), f.y + .35 * sin(T * .7 * f.b + f.a * 3), f.z + f.r * cos(T * .43 * f.b + f.a * 2)); fly.c.setW(i, f.n); }); fly.p.needsUpdate = fly.c.needsUpdate = true; } else fly.m.visible = false;
    G[0].set(l.x, l.y + 2.2, l.z, 9 + 5 * G[6].x); GC[0].set(.85, .95, 1.1);
    // แสงจากเห็ดใกล้ตัวส่องพื้นจริง 4 กอ
    if ((gt -= dt) < 0) { gt = .4; L4 = nk > .02 || G[6].x > .02 ? spots.map(q => [hypot(q.x - l.x, q.z - l.z), q]).sort((a, b) => a[0] - b[0]).slice(0, 4) : []; } for (let i = 0; i < 4; i++) { const q = L4[i]; if (!q) { G[2 + i].w = 0; continue; } const w = q[1], h = HUE[w.c], k = min(1, max(0, (24 - hypot(w.x - l.x, w.z - l.z)) / 7)); G[2 + i].set(w.x, w.y + .5, w.z, 4.6 * w.s * (.93 + .07 * sin(T * .9 + w.x))); GC[2 + i].set(h[1] * .75 * k, h[2] * .75 * k, h[3] * .75 * k); }
  } };
}
