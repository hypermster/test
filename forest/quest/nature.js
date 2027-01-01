// 모험의 자연: 마을과 같은 긴 풀밭, 동글동글한 덤불, 나무 둘레, 물결이 이는 물. 모험마다 따로 그리지 않고 여기 것을 가져다 쓴다.
import * as THREE from '../vendor/three.module.min.js';
import { MAT, TREES, PROPS, life, lifeMat, Clay } from '../models.js';
import { land } from '../lush.js';
import { water, sheet, ringSea, litter } from '../lands.js';
import { bushOf } from '../town/shrub.js';
import { hillGeo, hillMat } from '../town/art.js';
import { THEME } from '../town/season.js';
import { SHAPES, many, mesh, rnd, pick, own } from './kit.js';

const { sin, cos, hypot, min, max, abs, PI } = Math, TAU = PI * 2;
/* 철마다 다른 마을의 땅·하늘·햇살·나무 (sp 봄, su 여름, au 가을, wi 겨울) */
const BASE = { ground: '#66cb52', ground2: '#36ae58', path: '#f3dba6', path2: '#e3c287', edge: '#c9b27c', out: '#48b255', trees: ['cherry', 'green', 'maple'], props: ['rock', 'mushroom', 'stump'], grass: '#7cc668', wither: '#b7a9b8', turf: {} };
export const season = (key, o) => ({ ...BASE, ...THEME[key], name: 'adv' + key, ...o });
/* 긴 풀밭을 깐다. low = 땅을 낮출 높이(놀이판이 땅에서 솟아 보인다), spots·paths = 흙길, holes = 풀을 비울 둥근 자리 */
export function lawn(c, P, { r = 28, paths = [], spots = [], low = 0, holes = [], tall = 1, bloom } = {}) {
  const t = { ...(P.turf || {}), tall: (P.turf?.tall || 1) * tall }; if (bloom !== undefined) t.bloom = bloom;
  c.ground({ ...P, sea: 0, land: null, skin: P.frost ? P.skin : null, isle: null, turf: t, low }, paths, spots, r); if (holes.length) mow(holes);
}
/* 풀을 비울 자리를 새로 정한다 */
export const mow = holes => land.open?.(holes);

/* 덤불. key = 철(sp su au wi), list = { x, z, s, k: 0 큰 것, 1 작은 것 } */
export function bushes(c, key, list, y = 0) { for (const k of [0, 1]) many(c, bushOf(key, k), MAT.sway, list.filter(q => (q.k || 0) === k).map(q => ({ y, a: rnd(TAU), ...q }))); }

export const shrub = (key, k = 0) => mesh(bushOf(key, k), MAT.sway);
/* 둘레 꾸미기: 나무 n그루, 덤불 b무더기, 소품 p개를 빈자리에 심고 발치에 그늘을 넣는다. skip(x, z)가 참이면 비운다 */
export function grove(c, P, { r0 = 8, r1 = 26, n = 60, b = 30, p = 10, low = 0, key = 'sp', skip = () => false, squash = .92, near = 1.7, s = [.85, 1.3], tint } = {}) {
  const T = [], B = [], K = [], y = -low, free = (x, z, d) => !skip(x, z) && [...T, ...B, ...K].every(q => hypot(q.x - x, q.z - z) > (d + q.r) * .62), spot = d => { for (let i = 0; i < 40; i++) { const a = rnd(TAU), q = Math.sqrt(rnd(r0 * r0, r1 * r1)), x = cos(a) * q, z = sin(a) * q * squash; if (free(x, z, d)) return { x, z, r: d, y }; } };
  for (let i = 0; i < n; i++) { const q = spot(near); if (q) T.push({ ...q, s: rnd(...s), a: rnd(TAU), t: P.trees[i % P.trees.length] }); }
  for (let i = 0; i < b; i++) { const q = spot(1.2); if (!q) continue; B.push({ ...q, s: rnd(.85, 1.25), k: 0 }); const e = rnd(TAU), x = q.x + cos(e) * 1.15, z = q.z + sin(e) * 1.05; if (!skip(x, z)) B.push({ ...q, x, z, s: rnd(.75, 1.1), k: 1 }); }
  for (let i = 0; i < p; i++) { const q = spot(1); if (q) K.push({ ...q, s: rnd(.8, 1.1), a: rnd(-.6, .6), t: P.props[i % P.props.length] }); }
  if (tint) for (const q of [...T, ...B, ...K]) q.c = tint;
  for (const t of new Set(T.map(q => q.t))) many(c, c.G3('t' + t, () => TREES[t]().build()), MAT.sway, T.filter(q => q.t === t)); for (const t of new Set(K.map(q => q.t))) many(c, c.G3('p' + t, () => PROPS[t]().build()), MAT.life, K.filter(q => q.t === t)); bushes(c, key, B, y);
  if (land.open) c.settle([...T.map(q => [q.x, q.z, 1.9 * q.s, .34, .5]), ...B.map(q => [q.x, q.z, (q.k ? .95 : 1.35) * q.s, .3, .4]), ...K.map(q => [q.x, q.z, 1.05, .5, .3])], P.frost ? '84,118,176' : P.shade || '14,72,52');
  return { T, B, K };
}

/* 바다로 둘러싸인 모래섬. r + 4.2 쯤이 물가. clear(x, z) = 조개를 놓아도 되는 자리 */
export function isle(c, P, r, { low = 0, clear = () => true, spots = [], paths = [], n = .5 } = {}) {
  c.ground({ ...P, turf: null, isle: null, low }, paths, spots, r); const D = P.land, m = own(new THREE.Mesh(ringSea(P, r), water('sea', D.sea))); m.position.y = -low; m.renderOrder = 1; m.receiveShadow = true; c.g.add(m);
  const g = new THREE.Group(); g.position.y = -low; c.g.add(g); litter(g, { land: { cover: D.cover.map(([k, q, lo, hi]) => [k, q * n, lo, hi]) } }, r, clear, []); g.updateMatrixWorld(true);
}
/* 바다 없는 모래·크림 땅 (사탕 나라). 색 설탕 가루가 뿌려진 크림 위에 과자를 흩어 놓는다 */
export function plainOf(c, P, r, { low = 0, clear = () => true, n = 1, paths = [], spots = [] } = {}) { c.ground({ ...P, sea: 0, out: P.ground, turf: null, isle: null, low }, paths, spots, r); const g = new THREE.Group(); g.position.y = -low; c.g.add(g); litter(g, { land: { cover: P.land.cover.map(([k, q, lo, hi]) => [k, q * n, lo, hi]) } }, r, clear, []); g.updateMatrixWorld(true); }
/* 멀리 둘러선 언덕. L = 언덕까지 거리, south = 앞쪽 비울 자리, cols = [먼 언덕, 가까운 언덕] (철의 hills) */
export function hills(c, L, south, ...cols) { const m = own(new THREE.Mesh(hillGeo(L, south, ...cols), hillMat())); m.receiveShadow = false; c.g.add(m); return m; }

/* ---------- 밤 언덕의 풀: 둥근 언덕(반지름 S, 가운데 at) 앞쪽에 가는 풀을 심는다 ---------- */
const KV = `attribute vec4 aB;uniform float uTime;uniform vec3 uRoot,uTip;varying vec3 vK;
void main(){vec3 p=position;float y=aB.x,h=aB.y,s=aB.z,f=aB.w,g=sin(p.x*.42+uTime*.9)*.5+sin(p.x*1.3-p.z*.9+uTime*1.7+f)*.32;float w=sin(p.x*.8+p.z*1.1)*sin(p.z*.7-p.x*.35)*.5+.5;
vK=mix(uRoot,uTip,y*(.55+.45*w))*(.84+.3*fract(f*7.31));vK+=uTip*max(0.,g-.35)*y*.35;p.x+=s*(1.-y*.92)+(g*.3+(fract(f*3.7)-.5)*.7)*h*y*y;p.y+=h*y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, KF = `varying vec3 vK;void main(){gl_FragColor=vec4(vK,1.);
#include <colorspace_fragment>
}`;
export function knoll(c, to, S, at, { x: X = 8, back = 1.2, n = 5200, tall = .36, root = '#2c5a58', tip = '#8fd2a6', clear = [], flowers = 26, deep = S[2] * .96, high = (x, z) => S[1] * Math.sqrt(Math.max(0, 1 - (x / S[0]) ** 2 - (z / S[2]) ** 2)), floor = .1 } = {}) {
  const p = [], a = [], I = [], F = [];
  for (let k = 0; k < n; k++) { const x = rnd(-X, X), z = rnd(-back, deep), y = high(x, z); if (y <= floor) continue; const near = Math.min(1, ...clear.map(([u, v, r]) => Math.max(0, (Math.hypot(x + at[0] - u, z + at[2] - v) - r * .4) / (r * .6)))); if (near < .12) continue; const h = tall * rnd(.6, 1.25) * near, w = rnd(.028, .05), f = rnd(6.28), q = p.length / 3; for (const [v, s] of [[0, -1], [0, 1], [.5, -1], [.5, 1], [1, 0]]) { p.push(x + at[0], y + at[1] - .03, z + at[2]); a.push(v, h, s * w, f); } I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2, q + 2, q + 3, q + 4); if (F.length < flowers && k % 90 === 7 && near === 1) F.push({ x: x + at[0], y: y + at[1] + tall * .8, z: z + at[2], rx: -.55, rz: rnd(6), s: rnd(.075, .12), c: pick(['#fff6d8', '#ffc4e0', '#cfc6ff']) }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(a, 4)); g.setIndex(I);
  const m = own(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTime: life.uTime, uRoot: { value: new THREE.Color(root) }, uTip: { value: new THREE.Color(tip) } }, vertexShader: KV, fragmentShader: KF, side: THREE.DoubleSide }))); m.frustumCulled = false; m.userData.sky = 1; to.add(m); if (F.length && flowers) to.add(many(c, SHAPES.flower, new THREE.MeshBasicMaterial({ fog: false }), F, false)); return m;
}

/* ---------- 구름 바다: 뭉게뭉게 부푼 구름이 끝없이 깔린다 ---------- */
const CV = `attribute vec2 uvs;uniform float uTime,uLift;varying vec3 vN,vP;varying float vH;
#include <fog_pars_vertex>
vec3 h3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float dome(vec2 p){vec2 i=floor(p),f=p-i;float h=0.;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 g=vec2(float(a),float(b));vec3 r=h3(i+g);vec2 d=g+.15+r.xy*.7-f;float R=.5+.45*r.z;h=max(h,sqrt(max(0.,R*R-dot(d,d))));}return h;}
float high(vec2 p){float b=dome(p*.075+vec2(uTime*.006,0.));return (b*3.6+dome(p*.19+7.)*(.5+b)*1.5+dome(p*.47+3.)*.42)*uLift;}
void main(){vec3 P=(modelMatrix*vec4(position,1.)).xyz;vec2 p=P.xz;float e=.35+.012*length(P-cameraPosition),h=high(p);vH=h;vN=normalize(vec3(h-high(p+vec2(e,0.)),e,h-high(p+vec2(0.,e))));P.y+=h;vP=P;vec4 mvPosition=viewMatrix*vec4(P,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`, CF = `uniform vec3 uTop,uLow,uGlow,uSun;uniform float uLift;varying vec3 vN,vP;varying float vH;
#include <common>
#include <fog_pars_fragment>
void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vP);float k=smoothstep(.2,4.4,vH/uLift),l=dot(n,normalize(uSun))*.5+.5,r=pow(1.-max(0.,dot(n,v)),3.);vec3 c=mix(uLow,uTop,clamp(k*.55+l*l*.75-.12,0.,1.));c=mix(c,uGlow,smoothstep(.72,1.,l)*k*.55+r*.22);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
#include <fog_fragment>
}`;
export function cloudSea(c, { y = -8, w = 120, d = 170, back = 18, lift = 1, top = '#ffffff', low = '#c3d2f2', glow = '#fff6e2' } = {}) {
  const nx = 110, nz = 130, p = [], I = [], m = nx + 1, S = 1.2; for (let j = 0; j <= nz; j++) { const v = j / nz, z = back - (back + d) * (v * .35 + v ** 2.2 * .65); for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1; p.push(Math.sign(u) * (abs(u) * .4 + abs(u) ** 2.2 * .6) * w, 0, z); } } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = j * m + i; I.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); const C = q => ({ value: new THREE.Color(q) }), U = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: life.uTime, uLift: { value: lift }, uTop: C(top), uLow: C(low), uGlow: C(glow), uSun: { value: new THREE.Vector3(.5, .7, .35) } };
  const o = own(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: CV.replace('attribute vec2 uvs;', ''), fragmentShader: CF, fog: true }))); o.position.y = y; o.frustumCulled = false; o.userData.sky = 1; c.g.add(o);
  return { o, U, to(z) { o.position.z = Math.round(z / S) * S; } };
}

/* ---------- 물 ---------- */
/* 물결 재질을 입힌 판. kind = sea milk ice, cols = [얕은 곳, 깊은 곳, 거품] */
export function wave(c, geo, cols = ['#8fe6e4', '#2fa3dc', '#ffffff'], y = 0, kind = 'pond') { const m = own(new THREE.Mesh(geo, water(kind, cols))); m.position.y = y; m.receiveShadow = true; m.renderOrder = 1; c.g.add(m); return m; }
/* 모눈 칸으로 된 웅덩이. list = [[칸 x, 칸 z]], wet(x, z) = 그 칸이 물인가, U = 칸 크기, X·Z = 칸의 한가운데 자리 */
export function cells(list, wet, U, X, Z, n = 5) {
  const p = [], s = [], N = [], I = []; for (const [cx, cz] of list) { const b = p.length / 3, m = n + 1; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / n; let d = 9; for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) if ((a || e) && !wet(cx + a, cz + e)) d = min(d, hypot(a ? a > 0 ? 1 - u : u : 0, e ? e > 0 ? 1 - v : v : 0)); p.push(X(cx) + (u - .5) * U, 0, Z(cz) + (v - .5) * U); s.push(min(d, 1.2) * U); N.push(0, 1, 0); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = b + j * m + i; I.push(q, q + m, q + 1, q + 1, q + m, q + m + 1); } }
  return sheet(p, s, N, I);
}
/* 둥근 못 여러 개. list = [{ x, z, r }] */
export function disks(list, n = 26) { const p = [], s = [], N = [], I = [], K = [0, .5, .8, 1], m = K.length; for (const o of list) { const b = p.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = o.r * (1 + .06 * sin(a * 2 + o.r * 9) + .04 * sin(a * 3 + 2)); for (const k of K) { p.push(o.x + cos(a) * q * k, 0, o.z + sin(a) * q * k); s.push(o.r * (1 - k)); N.push(0, 1, 0); } } for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = b + i * m + j, e = a + m; I.push(a, e, a + 1, e, e + 1, a + 1); } } for (let i = 0; i < I.length; i += 3) { const [a, b, d] = [I[i], I[i + 1], I[i + 2]], y = (p[b * 3 + 2] - p[a * 3 + 2]) * (p[d * 3] - p[a * 3]) - (p[b * 3] - p[a * 3]) * (p[d * 3 + 2] - p[a * 3 + 2]); if (y < 0) { I[i + 1] = d; I[i + 2] = b; } } return sheet(p, s, N, I); }
/* 모서리가 둥근 네모 물. w·d = 반 너비, r = 모서리 */
export function tub(w, d, r, nx = 14, nz = 22) {
  const p = [], s = [], N = [], I = [], m = nx + 1; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = (i / nx * 2 - 1) * w, z = (j / nz * 2 - 1) * d; const ex = abs(x) - (w - r), ez = abs(z) - (d - r); if (ex > 0 && ez > 0) { const h = hypot(ex, ez), k = max(ex, ez) / h; x = Math.sign(x) * (w - r + ex * k); z = Math.sign(z) * (d - r + ez * k); } const qx = abs(x) - (w - r), qz = abs(z) - (d - r); p.push(x, 0, z); s.push(max(0, r - (qx > 0 && qz > 0 ? hypot(qx, qz) : max(qx, qz)))); N.push(0, 1, 0); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = j * m + i; I.push(q, q + m, q + 1, q + 1, q + m, q + m + 1); } return sheet(p, s, N, I);
}
/* 넓은 바다. shore(x, z) = 물가에서 떨어진 거리(섬이나 얼음판 둘레에 거품이 인다) */
export function ocean(size, n, shore) { const p = [], s = [], N = [], I = [], m = n + 1; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const e = v => Math.sign(v) * abs(v) ** 1.6 * size, x = e(i / n * 2 - 1), z = e(j / n * 2 - 1); p.push(x, 0, z); s.push(shore(x, z)); N.push(0, 1, 0); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * m + i; I.push(q, q + m, q + 1, q + 1, q + m, q + m + 1); } return sheet(p, s, N, I); }

/* ---------- 하늘: 위로 갈수록 짙어지는 진짜 하늘과 뭉게구름. to(아래 빛, 위 빛, 밤 0~1)로 천천히 바꿀 수 있다 ---------- */
export function heaven(c, { sky, high, near = 60, far = 165, ...o }) {
  c.look({ ...c.stages[0], clouds: 0, ...o, sky, high }); c.haze(near, far); const u = c.gfx.dome.uniforms;
  return { to(lo, hi, night) { if (night !== undefined) u.uN.value.set(night, night, night, 1 - .5 * night); u.uLo.value.copy(lo); u.uHi.value.copy(hi); c.scene.fog.color.copy(lo); if (c.scene.background?.isColor) c.scene.background.copy(lo); } };
}

/* ---------- 먼 눈 산: 하늘 끝에 두 겹으로 둘러선다. 하늘빛을 따라 저절로 물든다 ---------- */
const PF = `uniform vec3 uHaze,uHi;varying vec2 vP;
float h1(float i,float per){return fract(sin(mod(i,per)*127.1+per)*43758.5453);}
float n1(float x,float per){float i=floor(x);return mix(h1(i,per),h1(i+1.,per),x-i);}
float ridge(float x,float per){float s=0.,a=.5;for(int k=0;k<4;k++){s+=a*(1.-abs(2.*n1(x,per)-1.));x*=2.;per*=2.;a*=.5;}return s;}
vec4 layer(float x,float per,float y,float lo,float hi,float far){float r=ridge(x,per),h=lo+(hi-lo)*r*r*1.5,d=h-y,a=smoothstep(-.12,.12,d);if(a<=0.)return vec4(0.);
float w=x+d*.045*(n1(x*5.,per*5.)-.5)*2.,g=ridge(w+.05,per)-ridge(w-.05,per),l=smoothstep(-.05,.06,g),k=clamp(y/h,0.,1.);
vec3 top=mix(uHaze,vec3(1.),.8),low=mix(uHaze,uHi,.42);vec3 q=mix(low,top,l*.85+.1);q=mix(uHaze,q,(.25+.75*smoothstep(.0,.75,k))*far);return vec4(q,a);}
void main(){vec4 b=layer(vP.x*22.,22.,vP.y,5.,30.,.62),f=layer(vP.x*34.+3.,34.,vP.y,2.,17.,.95);vec3 q=mix(b.rgb,f.rgb,f.a);float a=max(b.a,f.a);if(a<.01)discard;gl_FragColor=vec4(q,a*smoothstep(-3.,1.5,vP.y));
#include <colorspace_fragment>
}`;
export function peaks(c, { r = 128, tall = 1 } = {}) {
  const u = c.gfx.dome.uniforms, g = new THREE.CylinderGeometry(r, r, 34, 64, 1, true).translate(0, 14, 0), o = own(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, uniforms: { uHaze: { value: c.scene.fog.color }, uHi: u.uHi }, vertexShader: 'varying vec2 vP;void main(){vP=vec2(uv.x,position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: PF })));
  o.scale.y = tall; o.frustumCulled = false; o.renderOrder = -7; o.userData.sky = 1; c.g.add(o); return { o, to(x, y, z) { o.position.set(x, y, z); } };
}

/* ---------- 층층이 떠 있는 뭉게구름 그림. list = { x, y, z, s 너비, k 0~3 모양 } ---------- */
let skyTex = null;
export function drifts(c, list, { fade = .9 } = {}) {
  skyTex ??= new THREE.TextureLoader().load('assets/sky/clouds.webp', t => { t.colorSpace = THREE.NoColorSpace; }); const u = c.gfx.dome.uniforms, g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), A = new Float32Array(list.length * 4), B = new Float32Array(list.length * 2);
  list.forEach((q, i) => { A.set([q.x, q.y, q.z, q.s], i * 4); B.set([q.k ?? i % 4, i % 2 ? 1 : -1], i * 2); }); g.setAttribute('at', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('kd', new THREE.InstancedBufferAttribute(B, 2)); g.instanceCount = list.length; const uK = { value: fade };
  const o = own(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { tC: { value: skyTex }, uT: life.uTime, uLo: u.uLo, uHi: u.uHi, uK },
    vertexShader: 'attribute vec4 at;attribute vec2 kd;uniform float uT;varying vec2 vU;varying float vF;void main(){vec2 q=uv;if(kd.y<0.)q.x=1.-q.x;vU=(vec2(mod(kd.x,2.),floor(kd.x*.5))+.004+q*.992)*.5;vec3 p=at.xyz+vec3(position.x*at.w+sin(uT*.07*(1.+fract(at.w))+at.y)*1.6,position.y*at.w*.584,0.);vF=clamp((-at.z-12.)/34.,0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader: `uniform sampler2D tC;uniform vec3 uLo,uHi;uniform float uK;varying vec2 vU;varying float vF;void main(){vec4 t=texture2D(tC,vU);if(t.a<.01)discard;float l=smoothstep(.3,1.,t.g);vec3 c=mix(mix(uHi,uLo,.62)*.98,mix(uLo,vec3(1.),.9),l);gl_FragColor=vec4(mix(c,uLo,vF*.45),t.a*uK*(1.-vF*.35));
#include <colorspace_fragment>
}` }))); o.frustumCulled = false; o.renderOrder = -6; o.userData.sky = 1; c.g.add(o); return { o, uK };
}

/* ---------- 딛고 오르는 구름: 몽실몽실한 덩어리 여러 개와 포근한 빛 ---------- */
export const cloudMat = (() => { let m = null; return () => m ??= (() => { const q = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#8fa6d8', emissiveIntensity: .2 }); q.defines = { G_THIN: '.3' }; q.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=vec3(.95,.97,1.)*pow(1.-clamp(normalize(vNormal).z,0.,1.),2.2)*.3;\n#include <opaque_fragment>'); }; q.customProgramCacheKey = () => 'stepcloud'; return q; })(); })();
export function floaty(w, [top, mid, low] = ['#ffffff', '#f3f7ff', '#d6e2fa']) {
  const b = new Clay(); for (const [x, y, z, r, c] of [[0, -.1, 0, .56, 0], [.5, -.15, .12, .46, 0], [-.5, -.14, .1, .48, 0], [.26, -.19, .36, .4, 1], [-.28, -.2, .36, .41, 1], [.88, -.2, .04, .37, 1], [-.88, -.2, .02, .38, 1], [1.17, -.25, .02, .22, 2], [-1.18, -.25, 0, .23, 2], [.58, -.33, .3, .29, 2], [-.6, -.34, .28, .3, 2], [0, -.38, .24, .36, 2], [.02, -.44, -.05, .42, 2], [.72, -.1, -.22, .33, 0], [-.7, -.09, -.24, .34, 0], [.2, -.05, -.3, .4, 0]]) b.add('ball', [top, mid, low][c], [x * w, y, z], [r * w * .95, r * .68, r * .9]); return b.build();
}

/* ---------- 눈 비탈: 바람이 빚은 눈결과 반짝이. 점마다 lane(길 가운데에서 떨어진 거리)이 있어야 한다 ---------- */
let slopeM = null; export const slopeMat = () => slopeM ??= (() => {
  const m = lifeMat({ vertexColors: true, skin: { key: 'slope', vert: 'attribute float lane;varying float vO;\n', put: 'vO=lane;', pre: `varying float vO;vec2 slope=vec2(0.);float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 nd(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=h1(i),b=h1(i+vec2(1.,0.)),c=h1(i+vec2(0.,1.)),e=h1(i+vec2(1.,1.));return vec3(mix(mix(a,b,u.x),mix(c,e,u.x),u.y),d*(vec2(b-a,c-a)+(a-b-c+e)*u.yx));}\n`,
    color: `vec2 p=vLW.xz;float px=max(length(dFdx(p)),length(dFdy(p))),o=abs(vO),in0=smoothstep(4.1,3.4,o),wild=1.-in0;vec3 a=nd(p*vec2(.34,.2)),b=nd(p*vec2(1.5,.7)+a.x*2.);
      slope=(a.yz*vec2(.34,.2)*1.5+b.yz*vec2(1.5,.7)*.13)*wild;float rib=smoothstep(.09,.02,px);slope.x+=cos(vO*24.)*.16*in0*rib;diffuseColor.rgb*=1.+sin(vO*24.)*.025*in0*rib;
      float t=smoothstep(.3,.02,abs(o-.55+.1*sin(p.y*.21)))+smoothstep(.26,.02,abs(o-2.1+.22*sin(p.y*.13+2.)))*.7;diffuseColor.rgb*=1.-t*in0*vec3(.075,.05,.018);
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.87,.94,1.),diffuseColor.rgb*1.03,mix(1.,smoothstep(.1,.75,a.x),wild));
      {vec2 c=floor(p*5.),f=fract(p*5.)-.5;float h=h1(c);if(h>.94){float s=pow(.5+.5*sin(uTime*2.2+h*900.),6.);diffuseColor.rgb+=s*.6*smoothstep(.17+px*3.,.02,length(f-(vec2(h1(c+3.),h1(c+7.))-.5)*.5));}}`, bump: 'normal=normalize(normal+mat3(viewMatrix)*vec3(-slope.x,0.,-slope.y));' } });
  m.fog = true; return m;
})();
