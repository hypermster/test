// 하늘: 아주 밝은 해까지 담는 하늘(HDR)을 셈으로 만든다. 큰 공에는 또렷하게, 물건에 비치는 그림에는 거친 정도마다 흐리게.
import * as THREE from '../vendor/three.module.min.js';
const { sin, cos, max, min, pow, PI, atan2, acos, sqrt } = Math, half = THREE.DataUtils.toHalfFloat, L = 7, W0 = 64, H0 = 32;
const N0 = 32, M0 = 16;                              // 흐린 그림을 만들 때 쓰는 바탕 크기
const dirs = (w, h) => { const D = new Float32Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = ((x + .5) / w - .5) * 2 * PI, t = (y + .5) / h * PI, o = (y * w + x) * 4; D[o] = cos(p) * sin(t); D[o + 1] = cos(t); D[o + 2] = sin(p) * sin(t); D[o + 3] = sin(t); } return D; };
export function makeSky() {
  const mips = Array.from({ length: L }, (_, i) => { const w = max(1, W0 >> i), h = max(1, H0 >> i); return { data: new Uint16Array(w * h * 4), width: w, height: h, d: dirs(w, h) }; }), src = dirs(N0, M0), col = new Float32Array(N0 * M0 * 3);
  const t = new THREE.DataTexture(mips[0].data, W0, H0, THREE.RGBAFormat, THREE.HalfFloatType); t.mipmaps = mips; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.colorSpace = THREE.NoColorSpace;
  const lo = new THREE.Color(), hi = new THREE.Color(), gr = new THREE.Color(), su = new THREE.Color(), at = new THREE.Vector3(0, 1, 0), c = [0, 0, 0], mid = new THREE.Color(), band = { value: 0 }; let sunK = 1;
  // 한쪽을 보았을 때의 빛깔. 해 둘레는 1보다 훨씬 밝다
  const soft = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  /* 노을: 땅에 닿은 곳은 해 쪽이 환한 주황, 등진 쪽은 분홍. 위로 가면서 보라, 짙은 파랑 */
  const glow = (x, y, z) => { const h = sqrt(x * x + z * z) + 1e-4, H = sqrt(at.x * at.x + at.z * at.z) + 1e-4, near = pow(max(0, .5 + .5 * (x * at.x + z * at.z) / h / H), 2.2), a = soft(0, .2, y), b = soft(.08, .52, y), g = y < 0 ? min(1, -y * 5) : 0, d = max(0, x * at.x + y * at.y + z * at.z), s = (pow(d, 10) * .5 + pow(d, 90) * 5 + pow(d, 900) * 40) * sunK; for (let i = 0; i < 3; i++) { const e = 'rgb'[i]; let q = mid[e] + (lo[e] - mid[e]) * near; q += (mid[e] * .8 - q) * a; q += (hi[e] - q) * b; c[i] = q + (gr[e] - q) * g + su[e] * s; } return c; };
  const see = (x, y, z) => { if (band.value) return glow(x, y, z); const k = y > 0 ? min(1, y * 2.1) : 0, g = y < 0 ? min(1, -y * 4) : 0, d = max(0, x * at.x + y * at.y + z * at.z), s = (pow(d, 24) * 2.2 + pow(d, 160) * 14) * sunK, w = y > .05 ? max(0, sin(x * 5 + z * 3) * sin(z * 6 - x * 2 + 1)) * .35 * min(1, y * 3) : 0; for (let i = 0; i < 3; i++) { const e = 'rgb'[i], q = lo[e] + (hi[e] - lo[e]) * k, a = q + (gr[e] - q) * g; c[i] = a + (1 - a) * w + su[e] * s; } return c; };
  return {
    tex: t, lo, hi, sun: su, at, mid, band,
    // 하늘 두 빛깔, 땅 빛깔, 해 빛깔과 자리
    set(a, b, g, s, pos, k = 1, m = null) {
      band.value = m ? 1 : 0; if (m) mid.set(m); lo.set(a); hi.set(b); gr.set(g); su.set(s); at.set(...pos).normalize(); sunK = k;
      let o = 0; for (let i = 0; i < N0 * M0; i++, o += 4) { const q = see(src[o], src[o + 1], src[o + 2]); col[i * 3] = q[0]; col[i * 3 + 1] = q[1]; col[i * 3 + 2] = q[2]; }
      mips.forEach((m, l) => { const e = l ? [0, 90, 26, 9, 4, 2, 1][l] : 0; for (let i = 0, D = m.d; i < m.width * m.height; i++) { const x = D[i * 4], y = D[i * 4 + 1], z = D[i * 4 + 2]; let r, G, B; if (!l) [r, G, B] = see(x, y, z); else { let w = r = G = B = 0; for (let j = 0; j < N0 * M0; j++) { const d = x * src[j * 4] + y * src[j * 4 + 1] + z * src[j * 4 + 2]; if (d <= 0) continue; const f = pow(d, e) * src[j * 4 + 3]; w += f; r += f * col[j * 3]; G += f * col[j * 3 + 1]; B += f * col[j * 3 + 2]; } w = 1 / (w || 1); r *= w; G *= w; B *= w; } m.data[i * 4] = half(min(60, r)); m.data[i * 4 + 1] = half(min(60, G)); m.data[i * 4 + 2] = half(min(60, B)); m.data[i * 4 + 3] = half(1); } });
      t.needsUpdate = true;
    },
  };
}
// 눈에 보이는 하늘: 위로 갈수록 짙고, 해 둘레는 환하고, 노이즈 구름이 천천히 흘러간다
export function skyMat(sky, grain, time) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, fog: false, depthWrite: false, uniforms: { uLo: { value: sky.lo }, uHi: { value: sky.hi }, uSun: { value: sky.sun }, uAt: { value: sky.at }, uT: time, uG: { value: grain }, uC: { value: 1 }, uMid: { value: sky.mid }, uBand: sky.band },
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `precision highp sampler2DArray;uniform vec3 uLo,uHi,uSun,uAt,uMid;uniform float uT,uC,uBand;uniform sampler2DArray uG;varying vec3 vD;
    void main(){vec3 d=normalize(vD);float y=d.y;vec3 c=mix(uLo,uHi,clamp(y*2.1-.04,0.,1.));float s=max(0.,dot(d,uAt));
      vec2 q=d.xz/(max(y,0.)+.22);float n=texture(uG,vec3(q*.09+uT*.0011,0.)).a*.62+texture(uG,vec3(q*.23-uT*.0016,2.)).a*.38,k=smoothstep(.5,.72,n)*smoothstep(.02,.22,y)*uC;
      if(uBand>.5){float sa=pow(max(1e-4,.5+.5*dot(normalize(d.xz+1e-5),normalize(uAt.xz))),2.2);c=mix(uMid,uLo,sa);c=mix(c,uMid*.8,smoothstep(0.,.2,y)*(1.-.45*sa));c=mix(c,uHi,smoothstep(.08,.52,y)*(1.-.3*sa));
        vec2 q2=vec2(dot(d.xz,normalize(uAt.xz)),dot(d.xz,normalize(vec2(-uAt.z,uAt.x))))/(max(y,0.)+.13);float n2=texture(uG,vec3(q2*vec2(.13,.036)+uT*.0008,0.)).a*.6+texture(uG,vec3(q2*vec2(.31,.1)-uT*.0011,2.)).a*.4,k2=smoothstep(.47,.7,n2)*smoothstep(.015,.12,y)*uC,th=smoothstep(.55,.8,n2);
        vec3 lit=mix(uMid*1.25,uSun*1.12,sa*.85),low=mix(uHi*1.25,uMid*.75,.45);c=mix(c,mix(lit,low,th*(1.-.55*sa)),k2*(.55+.4*sa));
        c+=uSun*(pow(s,8.)*.22+pow(s,48.)*.4+0.)*(1.-k2*.35);c=mix(c,vec3(1.25,.86,.42),smoothstep(.9986,.99915,s));gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        return;}
      vec3 w=mix(vec3(1.),uSun,.18);c=mix(c,w*(.94+.1*n),k*.75);c+=uSun*(pow(s,8.)*.1+pow(s,60.)*.22+smoothstep(.9988,.9994,s)*3.)*(1.-k*.6);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  });
}
