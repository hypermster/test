// 하늘: 아주 밝은 해까지 담는 하늘(HDR)을 셈으로 만든다. 큰 공에는 또렷하게, 물건에 비치는 그림에는 거친 정도마다 흐리게.
import * as THREE from '../vendor/three.module.min.js';
const { sin, cos, max, min, pow, PI, atan2, acos, sqrt } = Math, half = THREE.DataUtils.toHalfFloat, L = 7, W0 = 64, H0 = 32;
const N0 = 32, M0 = 16;                              // 흐린 그림을 만들 때 쓰는 바탕 크기
const dirs = (w, h) => { const D = new Float32Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = ((x + .5) / w - .5) * 2 * PI, t = (y + .5) / h * PI, o = (y * w + x) * 4; D[o] = cos(p) * sin(t); D[o + 1] = cos(t); D[o + 2] = sin(p) * sin(t); D[o + 3] = sin(t); } return D; };
export function makeSky() {
  const mips = Array.from({ length: L }, (_, i) => { const w = max(1, W0 >> i), h = max(1, H0 >> i); return { data: new Uint16Array(w * h * 4), width: w, height: h, d: dirs(w, h) }; }), src = dirs(N0, M0), col = new Float32Array(N0 * M0 * 3);
  const t = new THREE.DataTexture(mips[0].data, W0, H0, THREE.RGBAFormat, THREE.HalfFloatType); t.mipmaps = mips; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.colorSpace = THREE.NoColorSpace;
  const lo = new THREE.Color(), hi = new THREE.Color(), gr = new THREE.Color(), su = new THREE.Color(), at = new THREE.Vector3(0, 1, 0), c = [0, 0, 0], mid = new THREE.Color(), band = { value: 0 }, night = { value: new THREE.Vector4(0, 0, 0, 1) }, moon = new THREE.Vector3(-.17, .108, -.98).normalize(), veil = new THREE.Color('#ffffff'); let sunK = 1, job = null;
  // 한쪽을 보았을 때의 빛깔. 해 둘레는 1보다 훨씬 밝다
  const soft = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  /* 노을: 땅에 닿은 곳은 해 쪽이 환한 주황, 등진 쪽은 분홍. 위로 가면서 보라, 짙은 파랑 */
  const glow = (x, y, z) => { const h = sqrt(x * x + z * z) + 1e-4, H = sqrt(at.x * at.x + at.z * at.z) + 1e-4, near = pow(max(0, .5 + .5 * (x * at.x + z * at.z) / h / H), 2.2), a = soft(0, .2, y), b = soft(.08, .52, y), g = y < 0 ? min(1, -y * 5) : 0, d = max(0, x * at.x + y * at.y + z * at.z), s = (pow(d, 10) * .5 + pow(d, 90) * 5 + pow(d, 900) * 40) * sunK; for (let i = 0; i < 3; i++) { const e = 'rgb'[i]; let q = mid[e] + (lo[e] - mid[e]) * near; q += (mid[e] * .8 - q) * a; q += (hi[e] - q) * b; c[i] = q + (gr[e] - q) * g + su[e] * s; } return c; };
  const see = (x, y, z) => { if (band.value > .5) return glow(x, y, z); const k = y > 0 ? min(1, y * 2.1) : 0, g = y < 0 ? min(1, -y * 4) : 0, d = max(0, x * at.x + y * at.y + z * at.z), s = (pow(d, 24) * 2.2 + pow(d, 160) * 14) * sunK, w = y > .05 ? max(0, sin(x * 5 + z * 3) * sin(z * 6 - x * 2 + 1)) * .35 * min(1, y * 3) : 0; for (let i = 0; i < 3; i++) { const e = 'rgb'[i], q = lo[e] + (hi[e] - lo[e]) * k, a = q + (gr[e] - q) * g; c[i] = a + (1 - a) * w + su[e] * s; } return c; };
  return {
    wisp: { value: 1 }, tex: t, lo, hi, sun: su, at, mid, band, night, moon, veil, ground: gr,
    // 하늘 두 빛깔, 땅 빛깔, 해 빛깔과 자리
    set(a, b, g, s, pos, k = 1, m = null) {
      band.value = m ? 1 : 0; if (m) mid.set(m); lo.set(a); hi.set(b); gr.set(g); su.set(s); at.set(...pos).normalize(); sunK = k;
      job = null; night.value.set(0, 0, 0, 1); veil.set('#ffffff'); for (const _ of paint()); t.needsUpdate = true;
    },
    // 하늘빛이 천천히 바뀐 다음, 물건에 비치는 하늘을 조금씩 나누어 다시 그린다 (놀이가 멈칫하지 않게). 다 그리면 참
    soon(k = 1) { sunK = k; job = paint(); }, get busy() { return !!job; },
    some(ms = 1.5) { if (!job) return; const e = performance.now() + ms; do if (job.next().done) { job = null; t.needsUpdate = true; return; } while (performance.now() < e); },
  };
  function* paint() {
      let o = 0; for (let i = 0; i < N0 * M0; i++, o += 4) { const q = see(src[o], src[o + 1], src[o + 2]); col[i * 3] = q[0]; col[i * 3 + 1] = q[1]; col[i * 3 + 2] = q[2]; } yield;
      for (let l = 0; l < mips.length; l++) { const m = mips[l], e = l ? [0, 90, 26, 9, 4, 2, 1][l] : 0; for (let i = 0, D = m.d; i < m.width * m.height; i++) { if (l && i % 16 === 15) yield; const x = D[i * 4], y = D[i * 4 + 1], z = D[i * 4 + 2]; let r, G, B; if (!l) [r, G, B] = see(x, y, z); else { let w = r = G = B = 0; for (let j = 0; j < N0 * M0; j++) { const d = x * src[j * 4] + y * src[j * 4 + 1] + z * src[j * 4 + 2]; if (d <= 0) continue; const f = pow(d, e) * src[j * 4 + 3]; w += f; r += f * col[j * 3]; G += f * col[j * 3 + 1]; B += f * col[j * 3 + 2]; } w = 1 / (w || 1); r *= w; G *= w; B *= w; } m.data[i * 4] = half(min(60, r)); m.data[i * 4 + 1] = half(min(60, G)); m.data[i * 4 + 2] = half(min(60, B)); m.data[i * 4 + 3] = half(1); } }
  }
}
// 눈에 보이는 하늘: 위로 갈수록 짙고, 해 둘레는 환하고, 노이즈 구름이 천천히 흘러간다
export function skyMat(sky, grain, time) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, fog: false, depthWrite: false, uniforms: { uLo: { value: sky.lo }, uHi: { value: sky.hi }, uSun: { value: sky.sun }, uAt: { value: sky.at }, uT: time, uG: { value: grain }, uC: { value: 1 }, uMid: { value: sky.mid }, uBand: sky.band, uN: sky.night, uMoon: { value: sky.moon }, uVeil: { value: sky.veil } },
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `precision highp sampler2DArray;uniform vec3 uLo,uHi,uSun,uAt,uMid,uMoon,uVeil;uniform vec4 uN;uniform float uT,uC,uBand;uniform sampler2DArray uG;varying vec3 vD;
    float hs(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    /* 별: 하늘을 잘게 나눈 칸마다 하나씩, 저마다 다른 때에 깜빡인다 */
    float stars(vec3 d,float k,float cut){vec3 p=d*k,c=floor(p);float h=hs(c);if(h<cut)return 0.;vec3 o=vec3(hs(c+7.),hs(c+13.),hs(c+29.))*.5-.25;float r=length(fract(p)-.5-o),s=fract(h*917.3);return smoothstep(.16+.12*s,0.,r)*(.55+.45*sin(uT*(.8+2.6*s)+s*60.))*(.35+.65*s);}
    void main(){vec3 d=normalize(vD);float y=d.y;vec3 c=mix(uLo,uHi,clamp(y*2.1-.04,0.,1.));float s=max(0.,dot(d,uAt));
      vec2 q=d.xz/(max(y,0.)+.22);float n=texture(uG,vec3(q*.09+uT*.0011,0.)).a*.62+texture(uG,vec3(q*.23-uT*.0016,2.)).a*.38,k=smoothstep(.5,.72,n)*smoothstep(.02,.22,y)*uC;
      vec3 c0=c;if(uBand>0.){float sa=pow(max(1e-4,.5+.5*dot(normalize(d.xz+1e-5),normalize(uAt.xz))),2.2);c=mix(uMid,uLo,sa);c=mix(c,uMid*.8,smoothstep(0.,.2,y)*(1.-.45*sa));c=mix(c,uHi,smoothstep(.08,.52,y)*(1.-.3*sa));
        vec2 q2=vec2(dot(d.xz,normalize(uAt.xz)),dot(d.xz,normalize(vec2(-uAt.z,uAt.x))))/(max(y,0.)+.13);float n2=texture(uG,vec3(q2*vec2(.13,.036)+uT*.0008,0.)).a*.6+texture(uG,vec3(q2*vec2(.31,.1)-uT*.0011,2.)).a*.4,k2=smoothstep(.47,.7,n2)*smoothstep(.015,.12,y)*uC,th=smoothstep(.55,.8,n2);
        vec3 lit=mix(uMid*1.25,uSun*1.12,sa*.85),low=mix(uHi*1.25,uMid*.75,.45);c=mix(c,mix(lit,low,th*(1.-.55*sa)),k2*(.55+.4*sa));
        c+=uSun*(pow(s,8.)*.22+pow(s,48.)*.4+0.)*(1.-k2*.35);c=mix(c,vec3(1.25,.86,.42),smoothstep(.9986,.99915,s));if(uBand>=1.){gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        return;}c0=c;c=mix(uLo,uHi,clamp(y*2.1-.04,0.,1.));}
      vec3 w=mix(vec3(1.),uSun,.18);if(uN.x>0.){float up=smoothstep(.0,.06,y),b=1.-abs(dot(d,normalize(vec3(.55,.62,.56))));b=pow(b,5.)*(.45+.9*n);c+=vec3(.16,.2,.42)*b*up*uN.x;c+=vec3(.95,.97,1.15)*(stars(d,58.,.955)*1.25+stars(d,112.,.95)*.7*(.5+b))*up*uN.x*(1.-k*.6);
        float m=dot(d,uMoon);vec3 mx=normalize(cross(vec3(0.,1.,0.),uMoon)),my=cross(uMoon,mx);vec2 mp=vec2(dot(d,mx),dot(d,my))/.05;float mr=length(mp),disc=smoothstep(1.,.955,mr)*step(0.,m);float cr=smoothstep(.34,.3,length(mp-vec2(-.3,.28)))*.5+smoothstep(.22,.18,length(mp-vec2(.36,.1)))*.6+smoothstep(.27,.23,length(mp-vec2(.02,-.42)))*.45+smoothstep(.13,.1,length(mp-vec2(-.5,-.24)))*.5+smoothstep(.12,.09,length(mp-vec2(.3,.56)))*.45;
        vec3 mo=mix(vec3(1.02,.98,.84),vec3(.86,.84,.76),clamp(cr,0.,1.))*(1.-.12*mr*mr);c+=vec3(.55,.62,.95)*(pow(max(m,0.),220.)*.55+pow(max(m,0.),26.)*.2)*uN.y*smoothstep(-.15,.02,y);c=mix(c,mo*1.08,disc*uN.y);}
      c=mix(c,w*uVeil*(.94+.1*n),k*.75*uN.w);c+=uSun*(pow(s,8.)*.1+pow(s,60.)*.22+smoothstep(.9988,.9994,s)*3.)*(1.-k*.6)*(1.-uN.z);if(uBand>0.)c=mix(c,c0,uBand);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  });
}
