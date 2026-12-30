// วิวนอกหน้าต่างห้องแต่งตัว: อวกาศ ดาว และโลกที่มีเกาะกับแดนล่าของเราอยู่บนผิว ทั้งหมดเป็นทรงกลมแผ่นเดียว วาดครั้งเดียว
import * as THREE from 'three';
const { sin, cos, PI } = Math;
export function createSpace() {
  const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: false }), tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const sea = () => { const d = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n * .7); d.addColorStop(0, '#1c5672'); d.addColorStop(.6, '#123f5c'); d.addColorStop(1, '#0c2c46'); g.fillStyle = d; g.fillRect(0, 0, n, n); }; sea();
  // แปะแผ่นดินแบบขอบจางลงทะเล พร้อมน้ำตื้นรอบฝั่ง
  const land = (im, sx, sy, sr, x, y, r, a = .84) => { const t = document.createElement('canvas'), q = t.width = t.height = r * 2 | 0, h = t.getContext('2d'); h.drawImage(im, sx - sr, sy - sr, sr * 2, sr * 2, 0, 0, q, q); h.globalCompositeOperation = 'destination-in'; const m = h.createRadialGradient(r, r, r * a, r, r, r); m.addColorStop(0, '#000'); m.addColorStop(1, '#0000'); h.fillStyle = m; h.fillRect(0, 0, q, q); const s = g.createRadialGradient(x, y, r * .7, x, y, r * 1.28); s.addColorStop(0, '#4fa3a8cc'); s.addColorStop(1, '#4fa3a800'); g.fillStyle = s; g.fillRect(x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6); g.drawImage(t, x - r, y - r); };
  const V = (az, el) => new THREE.Vector3(sin(az) * cos(el), sin(el), cos(az) * cos(el)), P = V(PI + .01, .13), R = .19;
  const U = { uG: { value: new THREE.Color('#7fe6ff') }, uK: { value: 0 }, uT: { value: 0 }, t: { value: tx }, uP: { value: P }, uX: { value: new THREE.Vector3(0, 1, 0).cross(P).normalize().negate() }, uY: { value: new THREE.Vector3() }, uR: { value: R } }; U.uY.value.copy(U.uX.value).cross(P).normalize(); if (U.uY.value.y < 0) U.uY.value.negate();
  const m = new THREE.Mesh(new THREE.SphereGeometry(70, 40, 24), new THREE.ShaderMaterial({ side: 1, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ vec4 w=modelMatrix*vec4(position,1.); d=w.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 d; uniform vec3 uG,uP,uX,uY; uniform float uK,uT,uR; uniform sampler2D t;
    float h3(vec3 p){ p=fract(p*.3183099+vec3(.71,.113,.419)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float ns(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float fb(vec3 p){ return ns(p)*.5+ns(p*2.1+3.)*.27+ns(p*4.3+7.)*.15+ns(p*8.9+1.)*.08; }
    float star(vec3 e,float s,float k){ vec3 p=e*s, i=floor(p), f=fract(p)-.5; float r=h3(i); vec3 o=vec3(h3(i+3.1),h3(i+5.7),h3(i+9.2))-.5; float q=length(f-o*.6), w=max(.09,fwidth(p.x)+fwidth(p.y)); return step(k,r)*smoothstep(w,0.,q)*(.35+.65*fract(r*91.)); }
    void main(){ vec3 e=normalize(d); vec2 p=vec2(dot(e,uX),dot(e,uY)); float z=dot(e,uP), r=length(p)/uR; if(z<0.) r=9.;
      vec3 c=vec3(.0014,.0022,.0045);
      if(r>1.){ float b=dot(e,normalize(vec3(.35,.8,-.45))), nb=exp(-b*b*9.); if(nb>.04){ float v=ns(e*3.)*.6+ns(e*7.)*.4; c+=nb*v*v*vec3(.018,.021,.040); }
        c+=vec3(.95,.97,1.)*star(e,46.,.86)*.8+vec3(.8,.88,1.)*star(e,92.,.80)*.35; }
      vec3 S=normalize(vec3(-.62,.42,.62)); /* แสงอาทิตย์ในแกนของโลก */
      float fw=clamp(fwidth(r),.002,.02);
      if(r<1.){ vec3 N=vec3(p/uR,sqrt(max(0.,1.-r*r))); float a=.16*sin(uT*.018), q=.10; vec3 M=vec3(N.x*cos(a)+N.z*sin(a),N.y,-N.x*sin(a)+N.z*cos(a)); M=vec3(M.x,M.y*cos(q)+M.z*sin(q),-M.y*sin(q)+M.z*cos(q));
        vec2 u=M.xy/sqrt(1.+abs(M.z)); /* แผ่นแผนที่คลุมซีกที่หันมา */ u+=(vec2(ns(M*13.),ns(M*13.+9.))-.5)*.020+(vec2(ns(M*37.),ns(M*37.+4.))-.5)*.008;
        vec3 g=texture2D(t,vec2(.5+u.x*.5,.5+u.y*.5)).rgb; float w=smoothstep(.02,.10,g.b-g.r);
        float l=dot(N,S), dl=smoothstep(-.10,.85,l); vec3 k=g*(.02+1.75*dl);
        vec3 h=normalize(S+vec3(0.,0.,1.)); k+=w*vec3(1.,.93,.8)*pow(max(0.,dot(N,h)),70.)*.34;
        vec3 cp=M*vec3(3.4,5.6,3.4)+vec3(uT*.006,0.,0.); cp+=ns(cp*.9)*1.1; float cl=smoothstep(.50,.72,fb(cp)); k=mix(k,vec3(.92,.95,1.)*(.015+1.05*dl),cl*.80);
        float f=pow(r,5.); k+=vec3(.16,.40,.85)*f*(.03+.95*dl); k+=vec3(.55,.20,.06)*exp(-pow((l-.02)/.09,2.))*.05; k/=1.+k*.32; float l1=dot(normalize(vec3(p/uR,.12)),S); c=mix(k,vec3(.22,.50,1.)*.64*smoothstep(-.35,.75,l1),smoothstep(1.-fw*1.5,1.,r)); }
      else { float l=dot(normalize(vec3(p/max(r,.001)/uR,.12)),S); c+=vec3(.22,.50,1.)*(exp(-(r-1.)*26.)*.55+exp(-(r-1.)*7.)*.09)*smoothstep(-.35,.75,l); }
      c+=uG*.003*uK*exp(-pow(e.y*3.,2.)); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); m.renderOrder = -12; m.frustumCulled = false; m.name = 'space';
  return { mesh: m, U,
    // เกาะ = ภาพแผนที่จริงของเกาะ, แดนล่าสามแดน = ตัดมาจากแผนที่โลกในเกม
    map(isle, src = 'tex/globe-hunt.webp') { const I = new Image(); const go = () => { sea(); if (I.naturalWidth) { const k = I.naturalWidth / 720; land(I, 183 * k, 250 * k, 150 * k, 300, 262, 150, .80); land(I, 540 * k, 252 * k, 150 * k, 792, 330, 158, .80); land(I, 360 * k, 566 * k, 154 * k, 742, 742, 172, .80); } const w = isle.width; land(isle, w / 2, w / 2, w * .5, 420, 590, 262, .90); tx.needsUpdate = true; }; I.onload = go; I.onerror = go; go(); I.src = src; } };
}
