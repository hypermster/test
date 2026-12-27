// 바닷속의 물빛과 땅: 깊을수록 어두워지는 재질, 흔들리는 햇살 그물, 절벽과 모래, 산호와 해초, 가라앉은 배
import { THREE, Clay, SHAPES, rnd, pick, clamp, mix, many, once, own } from './kit.js';
const C = Math.cos, S = Math.sin, TAU = 6.28319, V3 = THREE.Vector3, UP = new V3(0, 1, 0), _a = new V3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const rod = (b, col, p, q, r, g = 'tube') => { _a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); const l = _a.length(); _e.setFromQuaternion(_q.setFromUnitVectors(UP, _a.divideScalar(l))); return b.add(g, col, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [r, l, r], [_e.x, _e.y, _e.z]); };

/* ---------- 물빛 ---------- */
// 모든 것이 함께 쓰는 빛: 깊이, 잠수함 등불(고깔 모양), 반짝이는 친구들이 둘레에 뿌리는 빛 여섯 개
export const SEA = { uT: { value: 0 }, uTop: { value: 0 }, uBot: { value: -20 }, uDark: { value: .5 }, uF: { value: 0 }, uTint: { value: new THREE.Color('#7fb4ff') }, uL: { value: new THREE.Vector4() }, uD: { value: new V3(1, 0, 0) }, uG: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uGC: { value: Array.from({ length: 6 }, () => new THREE.Color()) } };
const HEAD = `uniform float uT,uTop,uBot,uDark,uF;uniform vec3 uTint,uD;uniform vec4 uL,uG[6];uniform vec3 uGC[6];varying vec3 vSea,vSn;
float net(vec2 p){float a=sin(p.x*1.9+uT*.9+sin(p.y*1.6-uT*.7)*1.5)+sin(p.y*2.2-uT*.8+sin(p.x*1.8+uT*.5)*1.6),b=sin(p.x*1.3-uT*.6+sin(p.y*2.1+uT*.8)*1.4)+sin(p.y*1.5+uT*.7+sin(p.x*2.3-uT*.6)*1.3),q=max(0.,1.-min(abs(a),abs(b))*1.1);return q*q*q;}
vec3 sea(vec3 k){float d=clamp((uTop-vSea.y)/(uTop-uBot),0.,1.),m=mix(1.,uDark,smoothstep(0.,.95,d));vec3 L=vSea-uL.xyz;float r=length(L),c=dot(L/max(r,.001),uD),w=uL.w*(smoothstep(.76,.95,c)*(1.-smoothstep(5.,14.,r))+.5*(1.-smoothstep(.6,4.,r)));
vec3 l=mix(vec3(1.),uTint,d)*m+vec3(1.15,1.02,.78)*w*(1.05-m)+uF;for(int i=0;i<6;i++)if(uG[i].w>0.){float g=1.-smoothstep(0.,uG[i].w,distance(vSea,uG[i].xyz));l+=uGC[i]*g*g;}
return k*l*(1.+net(vSea.xz*.62+vec2(vSea.y*.2,0.))*(1.-d)*(1.-d)*max(0.,vSn.y)*.95);}\n`;
export function wet(o = {}, sway = 0) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, SEA);
    sh.vertexShader = 'uniform float uT;varying vec3 vSea,vSn;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      mat4 sm=modelMatrix;
      #ifdef USE_INSTANCING
      sm=modelMatrix*instanceMatrix;
      #endif
      ${sway ? `{vec2 lc=sm[3].xz;float h=max(0.,transformed.y);transformed.x+=(sin(uT*1.1+lc.x*.7+h*.55)+.4*sin(uT*2.3+lc.y+h))*${sway.toFixed(3)}*h;transformed.z+=cos(uT*.9+lc.y*.8+h*.5)*${(sway * .5).toFixed(3)}*h;}` : ''}
      vSea=(sm*vec4(transformed,1.)).xyz;vSn=normalize(mat3(sm)*objectNormal);`);
    sh.fragmentShader = HEAD + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=sea(diffuseColor.rgb);');
  };
  m.customProgramCacheKey = () => 'sea' + sway; return m;
}
export const WET = wet(), KELP = wet({ side: THREE.DoubleSide }, .11), REED = wet({ side: THREE.DoubleSide }, .3), SOFT = wet({}, .16);
// 유리나 물방울: 가장자리만 밝다
export const glass = (col = '#d8f4ff', a = .08, rim = .6, o = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...o, uniforms: { c: { value: new THREE.Color(col) }, a: { value: a }, r: { value: rim } }, vertexShader: 'varying vec3 n,v;void main(){\n#ifdef USE_INSTANCING\nmat4 M=modelViewMatrix*instanceMatrix;\n#else\nmat4 M=modelViewMatrix;\n#endif\nvec4 p=M*vec4(position,1.);n=normalize(mat3(M)*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;uniform vec3 c;uniform float a,r;void main(){float k=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c,a+r*k*k*k);\n#include <colorspace_fragment>\n}' });

/* ---------- 산호와 해초 ---------- */
const TIP = { '#ff7f9f': '#ffd3dd', '#ff9f5a': '#ffe2b8', '#ffd24a': '#fff3b8', '#b58cf0': '#e6d6ff', '#5fd0b0': '#cdf6e6', '#6fa8ff': '#d3e4ff', '#ff6f6f': '#ffd0c8' };
export const CORAL = Object.keys(TIP);
export const PLANT = {
  branch(col, seed) { const b = new Clay(); let s = seed * 7919 + 13; const R = () => (s = s * 16807 % 2147483647) / 2147483647; const grow = (p, a, e, l, r, n) => { const q = [p[0] + C(a) * C(e) * l, p[1] + S(e) * l, p[2] + S(a) * C(e) * l]; rod(b, col, p, q, r); b.add('mini', n ? col : TIP[col], q, n ? r * 1.05 : r * 1.35); if (n) for (let k = 0; k < 2 + (R() < .3); k++) grow(q, a + (R() - .5) * 2.6, clamp(e + (R() - .5) * 1.1, .55, 1.55), l * (.7 + R() * .2), r * .76, n - 1); }; for (let k = 0; k < 4; k++) grow([C(k * 1.6) * .1, 0, S(k * 1.6) * .1], k * 1.6 + R(), 1 + R() * .45, .42, .1, 3); return b.build(); },
  fan(col) { const b = new Clay(); for (let k = 0; k < 9; k++) { const a = mix(.35, 2.79, k / 8), l = 1.15 + .35 * S(a); let p = [0, .1, 0]; for (let j = 1; j < 6; j++) { const w = a + S(j * 1.7 + k) * .09, q = [C(w) * l * j / 5, .1 + S(w) * l * j / 5, S(k * 2 + j) * .04]; rod(b, col, p, q, .06 - j * .006); p = q; } b.add('mini', TIP[col], p, .075); } for (let j = 2; j < 5; j++) for (let k = 0; k < 8; k++) { const f = (n) => { const a = mix(.35, 2.79, n / 8), l = (1.15 + .35 * S(a)) * j / 5; return [C(a) * l, .1 + S(a) * l, 0]; }; rod(b, col, f(k), f(k + 1), .026); } return b.add('ball', '#8d7fb8', [0, 0, 0], [.3, .16, .24]).build(); },
  tube(col, seed) { const b = new Clay(); for (let k = 0; k < 6; k++) { const a = k * 1.05 + seed, r = k ? .34 : 0, h = [1.15, .7, .92, .55, .8, .62][k], q = .19 - k * .012, x = C(a) * r, z = S(a) * r; b.add('taper', col, [x, h / 2, z], [q, h, q], [Math.PI, 0, 0]).add('ring', TIP[col], [x, h, z], [q, q, q * .9], [1.571, 0, 0]).add('cyl', '#7a4a7a', [x, h - .01, z], [q * .82, .03, q * .82]); } return b.build(); },
  brain(col) { const b = new Clay().add('ball', col, [0, .3, 0], [.72, .56, .66]); for (let k = -3; k < 4; k++) { const w = Math.sqrt(1 - (k / 4) ** 2); b.add('ring', TIP[col], [k * .18, .3, 0], [.66 * w, .55 * w, .16], [0, 1.571, 0]); } return b.build(); },
  plate(col) { const b = new Clay(); [[0, .85, 0, .8], [.45, .5, .2, .55], [-.5, .62, .1, .5]].forEach(([x, y, z, r]) => { b.add('cone', '#d9c3e8', [x * .7, y / 2, z * .7], [.16, y, .16], [Math.PI, 0, 0]).add('ball', col, [x, y, z], [r, .1, r * .85]).add('ball', TIP[col], [x, y + .04, z], [r * .82, .08, r * .7]); }); return b.build(); },
  vase(col) { const b = new Clay(); [[0, 0, .3, 1.1], [.46, .2, .2, .7], [-.4, .1, .22, .55]].forEach(([x, z, r, h]) => { b.add('taper', col, [x, h / 2, z], [r, h, r], [Math.PI, 0, 0]); for (let k = 0; k < 7; k++) b.add('mini', TIP[col], [x + C(k * .9) * r * .98, h, z + S(k * .9) * r * .98], .075); b.add('cyl', '#6a4a86', [x, h - .02, z], [r * .86, .03, r * .86]); }); return b.build(); },
  sheet(cols = ['#3fae7a', '#8fdc7a']) { const P = [], N = [], K = [], I = [], a = new THREE.Color(cols[0]), z = new THREE.Color(cols[1]); for (let q = 0; q < 5; q++) { const w = q * 1.26, h = [1.5, 1.1, 1.3, .8, 1][q], ox = C(w) * .14, oz = S(w) * .14, base = P.length / 3; for (let j = 0; j <= 7; j++) { const t = j / 7, r = .075 * (1 - t * .85), x = ox + C(w) * t * t * .4, zz = oz + S(w) * t * t * .4; for (const s of [-1, 1]) { P.push(x - S(w) * r * s, t * h, zz + C(w) * r * s); N.push(C(w) * .5, .7, S(w) * .5); const c = a.clone().lerp(z, t); K.push(c.r, c.g, c.b); } if (j) { const i = base + j * 2; I.push(i - 2, i - 1, i, i - 1, i + 1, i); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g; },
  // 줄기에 잎이 번갈아 달린 키 큰 다시마. 동그란 물주머니가 달려 있다
  kelp(cols = ['#4f9e62', '#a4d66a'], h = 7) { const P = [], N = [], K = [], I = [], a = new THREE.Color(cols[0]), z = new THREE.Color(cols[1]); const strip = (f, n, w) => { const base = P.length / 3; for (let j = 0; j <= n; j++) { const t = j / n, [x, y, q, nx, nz] = f(t), r = w * Math.pow(S(Math.min(1, t * .96 + .03) * Math.PI), .7); for (const s of [-1, 1]) { P.push(x + nz * r * s, y, q - nx * r * s); N.push(nx * .6, .55, nz * .6 + .3); const c = a.clone().lerp(z, clamp(y / h, 0, 1) * .75 + (s > 0 ? .12 : 0)); K.push(c.r, c.g, c.b); } if (j) { const i = base + j * 2; I.push(i - 2, i - 1, i, i - 1, i + 1, i); } } }; strip(t => [S(t * 5) * .08, t * h, 0, 0, 1], 14, .06); strip(t => [S(t * 5) * .08, t * h, 0, 1, 0], 14, .06); for (let k = 0; k < h * 3.2; k++) { const y = .5 + k * .3, d = k % 2 ? 1 : -1, w = k * 2.4, L = .95 + S(k * 3) * .2; strip(t => [S(y / h * 5) * .08 + d * t * L * C(w * .2), y + t * .55 - t * t * .35, S(w) * t * .5, S(w) * .4, .92], 5, .13); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g; },
  shell(col) { const b = new Clay(); for (let k = 0; k < 7; k++) { const a = mix(-.95, .95, k / 6); b.add('ball', k % 2 ? '#fff6ee' : col, [S(a) * .2, .06, -C(a) * .2 + .12], [.07, .05, .2], [0, -a, 0]); } return b.add('ball', col, [0, .05, .17], [.1, .05, .07]).build(); },
  star(col) { return new Clay().add(SHAPES.star, col, [0, .07, 0], [.34, .34, .2], [-1.571, 0, 0]).add('mini', '#fff3df', [0, .13, 0], .05).build(); },
  rock(col, seed) { const b = new Clay(); for (let k = 0; k < 4; k++) b.add('lo', col, [C(k * 1.7 + seed) * .4, .16 + (k ? 0 : .2), S(k * 1.7 + seed) * .32], [.42 - k * .05, .36 - k * .05, .38 - k * .04], [seed + k, k, 0]); return b.build(); },
  // 깊은 바다에서 스스로 빛나는 버섯 산호와 수정
  lampion(col) { const b = new Clay(); [[0, 0, 1.2, .34], [.45, .15, .75, .24], [-.38, .2, .9, .26], [.1, .4, .5, .18]].forEach(([x, z, h, r]) => { rod(b, '#cfd8ff', [x * .5, 0, z * .5], [x, h, z], .05); b.add('dome', col, [x, h - .06, z], [r, r * .8, r]).add('mini', '#ffffff', [x - r * .3, h + r * .4, z + r * .5], r * .16); }); return b.build(); },
  gem(col) { const b = new Clay(); [[0, 0, 1.3, .2, 0], [.3, .1, .85, .16, -.35], [-.3, .05, .95, .17, .32], [.08, .3, .6, .13, -.1]].forEach(([x, z, h, r, a]) => b.add('tube', col, [x - S(a) * h * .5, h * .42, z], [r, h * .84, r], [0, 0, a]).add('hex', '#ffffff', [x - S(a) * h * .97, h * .95, z], [r, r * 1.5, r], [0, 0, a])); return b.build(); },
};

/* ---------- 땅 ---------- */
const lump = (x, y) => S(x * .7 + S(y * .5) * 1.3) * .75 + S(y * .9 + x * .35) * .65 + S(x * 1.9 + y * 1.4) * .22 + S(x * 3.7 - y * 3.1) * .08;
export const wallZ = (x, y, BX) => { const a = Math.abs(x + S(y * .31) * .9), t = step(2.2, 6.4, a); return mix(-27, -7.6, t) + step(BX - 1.5, BX + 5, a) * 12.5 + lump(x, y) * mix(1.5, 1, t); };
export const duneY = (x, z) => S(x * .5 + z * .3) * .16 + S(x * 1.3 - z * .8) * .06;
const sheet = (nx, ny, f) => { const P = [], K = [], I = [], c = new THREE.Color(); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [x, y, z] = f(i / nx, j / ny, c); P.push(x, y, z); K.push(c.r, c.g, c.b); if (i && j) { const a = j * (nx + 1) + i; I.push(a - nx - 2, a, a - 1, a - nx - 2, a - nx - 1, a); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
// 등장하는 세 바다의 빛깔: 바위 두 가지, 모래, 물(위·아래), 가장 깊은 곳의 밝기
export const SEAS = [
  { rock: ['#c3a6e2', '#7f9fe6'], sand: '#ffeec4', top: '#5fd2ee', deep: '#2f8fd6', dark: .72, tint: '#a8d8ff' },
  { rock: ['#86c8a8', '#6fa4dc'], sand: '#f4ecc0', top: '#54d0d4', deep: '#2380aa', dark: .62, tint: '#8fd8e0' },
  { rock: ['#8f86dc', '#5a63b8'], sand: '#a9a4e6', top: '#3aa0d8', deep: '#10183f', dark: .1, tint: '#7f94ff' },
];
export function land(c, D, BX, P) {
  const a = new THREE.Color(P.rock[0]), b = new THREE.Color(P.rock[1]), s = new THREE.Color(P.sand), w = new THREE.Color('#ffffff');
  const wall = sheet(72, Math.round(D * 2.1 + 20), (u, v, k) => { const x = (u - .5) * 54, y = mix(-D - 1.5, 17, v), z = wallZ(x, y, BX); k.copy(b).lerp(a, clamp(.5 + lump(x * 1.3 + 4, y * .8) * .4, 0, 1)); const st = S(y * 2.1 + S(x * .6) * 1.2); k.multiplyScalar(.92 + .1 * st); if (lump(x + 9, y * 1.6) > .9) k.lerp(w, .16); return [x, y, z]; });
  const floor = sheet(64, 40, (u, v, k) => { const x = (u - .5) * 54, z = mix(11, -28, v); k.copy(s).multiplyScalar(.95 + .06 * S(x * 2.6 + S(z * 1.3) * 2)); return [x, -D + duneY(x, z) + step(BX, BX + 8, Math.abs(x)) * 2.4, z]; });
  for (const g of [wall, floor]) { const m = once(new THREE.Mesh(g, WET)); m.receiveShadow = g === floor; c.g.add(m); }
}
// 절벽에서 튀어나온 모래 선반. 위쪽이 y
export function shelf(P, w, seed) { const b = new Clay(), d = 3.5; b.add('ball', P.rock[1], [0, -.95, -3.1], [w * 1.02, .95, d]).add('ball', P.rock[0], [w * .3, -1.5, -3.4], [w * .55, .9, d * .7]).add('ball', P.rock[1], [-w * .35, -1.7, -3.8], [w * .45, .9, d * .6]).add('ball', P.sand, [0, -.42, -3], [w, .5, d]); for (let k = 0; k < 9; k++) { const a = mix(.3, 2.84, k / 8), q = 1 + .04 * S(k * 5 + seed); b.add('lo', P.rock[k % 2], [C(a) * w * .98 * q, -.62, -3 + S(a) * d * .96], [.42 + .12 * S(k * 3 + seed), .34, .36]); } return b.build(); }
// 물빛 배경: 위는 밝고 아래로 갈수록 짙다
export function water(c, D, P) { const g = new THREE.PlaneGeometry(150, D + 60, 1, 24), K = [], t = new THREE.Color(P.top), d = new THREE.Color(P.deep), q = new THREE.Color(), w = new THREE.Color('#dffaff'); for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) - D / 2; q.copy(t).lerp(d, step(-2, -D * .95, y)); if (y > -5) q.lerp(w, step(-5, 6, y) * .6); K.push(q.r, q.g, q.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); const m = own(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false }))); m.position.set(0, -D / 2, -31); m.renderOrder = -5; c.g.add(m); return y => q.copy(t).lerp(d, step(-2, -D * .95, y)); }
// 위에서 내려오는 햇살
export function rays(c, D, n, k) { const g = new THREE.PlaneGeometry(1, 1, 1, 1); g.translate(0, -.5, 0); const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: SEA.uT, k: { value: k } }, vertexShader: 'varying vec2 u;varying float s;void main(){u=uv;s=instanceMatrix[3].x;vec4 p=instanceMatrix*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*p;}', fragmentShader: 'varying vec2 u;varying float s;uniform float uT,k;void main(){float x=sin(u.x*3.1416);float a=x*x*pow(u.y,1.4)*k*(.6+.4*sin(uT*.5+s*3.));gl_FragColor=vec4(vec3(.8,.97,1.)*a,1.);}' }), m = new THREE.InstancedMesh(g, mat, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { o.position.set(mix(-15, 15, (i + rnd(.2, .8)) / n), 7, rnd(-7, -1)); o.rotation.set(0, 0, rnd(-.28, -.1)); o.scale.set(rnd(1.6, 3.6), D * rnd(.55, .9), 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.frustumCulled = false; m.renderOrder = 3; c.g.add(own(m)); return m; }
// 가라앉은 배: 기울어진 뱃전, 동그란 창 셋, 부러진 돛대와 낡은 깃발
export function wreck() {
  const b = new Clay(), A = '#a8744a', B = '#8f5f3d', D = '#6e4630'; const hull = (t, h) => { const e = Math.pow(Math.abs(t), 2.6); return [t * (4.6 + h * .5), .2 + h * 2.7 + e * .75 * h, 1.7 * (1 - e) * (.62 + h * .38)]; };
  for (let r = 0; r < 7; r++) for (let k = 0; k < 12; k++) { if ((r === 5 && k === 9) || (r === 6 && (k === 8 || k === 9)) || (r === 4 && k === 2)) continue; for (const s of [1, -1]) { const p = hull(-1 + k / 6, r / 6), q = hull(-1 + (k + 1) / 6, r / 6), an = Math.atan2(q[1] - p[1], q[0] - p[0]), ay = Math.atan2(-(q[2] - p[2]) * s, q[0] - p[0]); b.add('box', (r + k) % 3 ? A : B, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, s * (p[2] + q[2]) / 2], [Math.hypot(q[0] - p[0], q[2] - p[2]) + .05, .43, .14], [0, ay, an]); } }
  for (let k = 0; k < 14; k++) { const p = hull(-.95 + k / 13 * 1.9, 1); b.add('box', k % 2 ? B : A, [p[0], p[1] - .32, 0], [.62, .1, p[2] * 2 + .1]); for (const s of [1, -1]) if (k % 3 === 1) b.add('tube', D, [p[0], p[1] + .3, s * p[2]], [.06, .7, .06]); }
  for (const s of [1, -1]) for (let k = 0; k < 13; k++) { const p = hull(-.97 + k / 13 * 1.94, 1.02), q = hull(-.97 + (k + 1) / 13 * 1.94, 1.02); if (k !== 9) rod(b, D, [p[0], p[1] + .2, s * p[2]], [q[0], q[1] + .2, s * q[2]], .1); }
  for (const x of [-2.1, -.2, 1.7]) { b.add('cyl', '#2c2438', [x, 1.75, 1.6], [.42, .12, .42], [1.571, 0, 0]).add('ring', '#e8b94a', [x, 1.75, 1.68], [.46, .46, .34]); for (let k = 0; k < 6; k++) b.add('mini', '#fff0b8', [x + C(k * 1.05) * .47, 1.75 + S(k * 1.05) * .47, 1.8], .05); }
  rod(b, B, [-1, 2.8, 0], [-1.5, 6.6, .1], .17); rod(b, B, [-2.7, 5.2, .1], [.2, 5.7, .1], .1); b.add('ball', '#e8b94a', [-1.52, 6.72, .1], .2); for (let k = 0; k < 5; k++) b.add('box', k % 2 ? '#f6ead2' : '#ff9fb0', [-2.35 + k * .52, 4.75 + k * .09 - (k % 2) * .12, .14], [.5, 1.05 - (k === 3 ? .4 : 0) + (k % 2) * .24, .05], [0, 0, .17]);
  rod(b, D, [4.8, 3.6, 0], [6.6, 4.5, 0], .13); for (let k = 0; k < 9; k++) b.add('mini', pick(['#8fdc9a', '#6fc88a']), [mix(-4, 4, k / 8), 3.05 + S(k * 2) * .15, 1.2 * S(k * 3)], [.3, .13, .26]); return b.build();
}
