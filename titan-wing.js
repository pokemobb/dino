// ปีกแสง: แผ่นพลังงานแผ่ต่อจากใบปีก ปลายแฉก ไล่โตจากโคนไปปลาย
import * as THREE from 'three';
export function createLightWing({ parts }) { const D2 = Math.PI / 180, { sin, cos, min } = Math, uT = { value: 0 }, uG = { value: 0 }, uK = { value: 0 }, HS = [], NT = 144, NS = 12;
  for (const n of ['wingL', 'wingR']) { const p = parts.find(q => q.n === n), m = n === 'wingR' ? -1 : 1, pos = [], uv = [], id = [];
    for (let i = 0; i <= NT; i++) { const t = i / NT, x = .15 + 2.35 * t, y = .10 + 1.05 * t + 1.45 * t * t, a = (-80 + 128 * t ** .92) * D2, f = t * 5.999 % 1, L = (3.1 + 4.6 * t ** 1.5) * (.62 + .38 * (1 - f) ** 1.3 * min(1, f * 14 + (t < .01 ? 1 : 0))); for (let j = 0; j <= NS; j++) { const s = j / NS, r = L * (.10 + .90 * s), b = a - .20 * s * s; pos.push(m * (x + cos(b) * r), y + sin(b) * r, -.20 - .25 * s * s); uv.push(t, s); } }
    for (let i = 0; i < NT; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + NS + 1; id.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id);
    const e = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: 2, uniforms: { uT, uG, uK }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform float uT,uG,uK; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ float t=u.x,s=u.y, g=clamp((uG*1.6-t*.6),0.,1.); float q=s/max(g,.001); if(q>1.) discard; float fl=n(vec2(t*34.,s*2.2-uT*1.5))*.6+n(vec2(t*90.,s*3.-uT*2.4))*.4, cl=n(vec2(t*7.+uT*.12,s*3.-uT*.5));
      float f=fract(t*5.999), ray=pow(n(vec2(t*62.+s*3.,s*1.3-uT*.9)),2.)*1.5, lead=exp(-f*7.)*smoothstep(0.,.06,f), sf=smoothstep(1.,.62+.22*fl,q);
      float a=(.10+.62*ray+.34*cl*fl+lead*.75)*sf*smoothstep(.0,.22,s); a*=1.75*smoothstep(0.,.05,t)*smoothstep(1.,.97,t);
      vec3 c=mix(vec3(.10,.55,1.),vec3(.05,.20,1.),smoothstep(.1,.6,q)); c=mix(c,vec3(.42,.10,.95),smoothstep(.55,1.,q)*.7); c+=vec3(.35,.45,.30)*(lead*.8+ray*.35)*(1.-q*.6); gl_FragColor=vec4(c*a*uK,1.);
      #include <colorspace_fragment>
      }` })); e.frustumCulled = false; e.renderOrder = 3; e.visible = false; p.g.add(e); HS.push(e); }
  let g = 0; const put = (G, k) => { uG.value = G; uK.value = k; for (const e of HS) e.visible = k > .01 && G > .01; };
  return { HS, put, warm(on) { for (const e of HS) e.visible = on; }, tick(dt, want) { uT.value += dt; g += Math.sign(want - g) * Math.min(Math.abs(want - g), dt * (want > g ? 2.4 : 1.5)); put(Math.min(1, g * 1.05), g * .95); } }; }
