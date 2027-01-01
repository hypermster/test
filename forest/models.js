// 숲속 마을 구조대 — 모든 모형을 코드로 빚는다. 한 모형 = 정점 색이 들어간 합쳐진 메시 하나.
import * as THREE from './vendor/three.module.min.js';
import { CHARS, COATS, TURNS } from './chars.js';
import { geo, rigged, live, pose, heroParts, mixOf, poseHero } from './rig.js';
import { wear, snap, ready, tex, turning, bring } from './coat.js';
import { wings } from './wings.js';
import { weave } from './look/less.js';
export { poseHero, snap, ready, tex }; export { clock, PIC, loaded, need, files, soles } from './rig.js';

/* ---------- 모양 합치기 ---------- */
const prim = {
  ball: new THREE.SphereGeometry(1, 18, 13), lo: new THREE.SphereGeometry(1, 10, 7),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 14), cone: new THREE.ConeGeometry(1, 1, 16),
  box: new THREE.BoxGeometry(1, 1, 1), ring: new THREE.TorusGeometry(1, .22, 8, 22),
  smile: new THREE.TorusGeometry(1, .2, 6, 10, Math.PI), taper: new THREE.CylinderGeometry(.62, 1, 1, 16),
  bell: new THREE.CylinderGeometry(.36, 1, 1, 20), dome: new THREE.SphereGeometry(1, 18, 9, 0, 6.2832, 0, 1.62),
  disc: new THREE.CylinderGeometry(1, 1, 1, 24), roof: new THREE.ConeGeometry(1, 1, 4), mid: new THREE.SphereGeometry(1, 13, 9), hex: new THREE.ConeGeometry(1, 1, 9), mini: new THREE.SphereGeometry(1, 7, 5), bit: new THREE.SphereGeometry(1, 6, 3), tube: new THREE.CylinderGeometry(1, 1, 1, 7), stem: new THREE.CylinderGeometry(1, 1, 1, 5, 1, true),
};
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3(), _v = new THREE.Vector3();
const _d = new THREE.Color(), _u = new THREE.Vector3(), _t = new THREE.Vector3(), _w = new THREE.Vector3();
// 꾸미기 물건은 가까이서 보니까 큰 조각만 더 둥글게 만든다. [이만큼 크면, 이 모양으로]
const FINE = {
  ball: [[.55, new THREE.SphereGeometry(1, 28, 20)]], mid: [[.7, new THREE.SphereGeometry(1, 26, 18)], [.22, new THREE.SphereGeometry(1, 20, 14)]],
  lo: [[.55, new THREE.SphereGeometry(1, 26, 18)], [.2, new THREE.SphereGeometry(1, 18, 13)], [.1, new THREE.SphereGeometry(1, 13, 9)]], mini: [[.2, new THREE.SphereGeometry(1, 16, 11)], [.07, new THREE.SphereGeometry(1, 10, 7)]],
  bit: [[.2, new THREE.SphereGeometry(1, 14, 10)], [.055, new THREE.SphereGeometry(1, 9, 6)], [0, new THREE.SphereGeometry(1, 7, 4)]],
  tube: [[.12, new THREE.CylinderGeometry(1, 1, 1, 18)], [.05, new THREE.CylinderGeometry(1, 1, 1, 10)]], cyl: [[.45, new THREE.CylinderGeometry(1, 1, 1, 36)], [.18, new THREE.CylinderGeometry(1, 1, 1, 22)]],
  disc: [[.6, new THREE.CylinderGeometry(1, 1, 1, 40)]], cone: [[.45, new THREE.ConeGeometry(1, 1, 34)]], taper: [[.35, new THREE.CylinderGeometry(.62, 1, 1, 32)]], bell: [[.45, new THREE.CylinderGeometry(.36, 1, 1, 34)]], dome: [[.6, new THREE.SphereGeometry(1, 34, 15, 0, 6.2832, 0, 1.62)]],
  ring: [[.45, new THREE.TorusGeometry(1, .22, 12, 40)]],
};
let fine = 0; export const finely = (f, k = 1) => { const was = fine; fine = k; try { return f(); } finally { fine = was; } };       // k = 이만큼 더 가까이서 보는 물건
const finer = (g, s) => { const L = FINE[g], z = /^(tube|cyl|disc|cone|taper|bell)$/.test(g) ? Math.max(s[0], s[2]) : Math.max(...s); if (L) for (const [k, q] of L) if (z * fine >= k) return q; return prim[g]; };
/* 새로 빚은 모양을 적어 두었다가 다른 곳으로 떠날 때 그래픽 메모리에서 내린다. 다시 쓰는 모양은 그릴 때 저절로 다시 올라간다 */
let born = typeof WeakRef === 'function' ? [] : null;
export const flush = () => { if (born) for (const r of born.splice(0)) r.deref()?.dispose(); };
const FAN = [];
// 잎 덩어리의 그늘진 쪽: 어두워지면서 푸른빛이 돈다
const dusk = (c, k) => c.setRGB(c.r * k * .86, c.g * k, c.b * k * 1.25);
export class Clay {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.less = []; this.less.n = 0; this.less.e = 0; }      // less = 그림자와 먼 곳에서 쓸 성긴 모양 (look/less.js)
  // add('ball', 색, [위치], [크기] 또는 숫자, [회전])
  add(g, col, pos = [0, 0, 0], size = 1, rot = [0, 0, 0]) {
    const s = Array.isArray(size) ? size : [size, size, size], geo = typeof g !== 'string' ? g : fine ? finer(g, s) : prim[g];
    _m.compose(_p.set(...pos), _q.setFromEuler(_e.set(...rot)), _s.set(...s)); _n.getNormalMatrix(_m); _c.set(col);
    const P = geo.attributes.position, N = geo.attributes.normal, base = this.p.length / 3;
    for (let k = 0; k < P.count; k++) {
      _v.fromBufferAttribute(P, k).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, k).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z);
      const sh = .9 + .1 * _v.y; this.c.push(_c.r * sh, _c.g * sh, _c.b * sh);   // 아래쪽을 살짝 어둡게
    }
    if (geo.index) for (let k = 0; k < geo.index.count; k++) this.i.push(base + geo.index.getX(k));
    else for (let k = 0; k < P.count; k++) this.i.push(base + k);
    if (!this.core) { const L = this.less, u = geo.userData.weave ??= weave(geo) || 0; L.push(base, u ? u[0] : geo.index ? geo.index.array : P.count); L.n += geo.index ? geo.index.count : P.count; if (u) L.e = Math.max(L.e, u[1] * (geo.parameters.r ?? Math.max(...s))); }
    return this;
  }
  // 좌우 대칭으로 둘
  pair(g, col, [x, y, z], size, [rx, ry, rz] = [0, 0, 0]) { return this.add(g, col, [x, y, z], size, [rx, ry, rz]).add(g, col, [-x, y, z], size, [rx, -ry, -rz]); }
  // 구불구불한 살: 점 [x, y, z, 굵기, 옆굵기] 들을 매끈하게 잇는다. 양 끝은 둥글게 막는다. flat = 안쪽 색(안쪽은 옆굵기 축과 직각인 아래)
  limb(col, pts, seg = 24, sides = 12) {
    const K = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(q[0], q[1], q[2]))), at = (t, i) => { const f = t * (pts.length - 1), a = Math.min(pts.length - 2, Math.floor(f)), k = f - a, z = q => pts[q][i] ?? pts[q][3]; return z(a) + (z(a + 1) - z(a)) * k; };
    const P = [], N = [], I = [], T = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3(), O = new THREE.Vector3(), ref = new THREE.Vector3(0, 0, 1), cap = 4, rows = [];
    for (let k = cap; k > 0; k--) rows.push([0, k / cap * 1.5708, -1]); for (let k = 0; k <= seg; k++) rows.push([k / seg, 0, 0]); for (let k = 1; k <= cap; k++) rows.push([1, k / cap * 1.5708, 1]);
    K.getTangentAt(.5, T); if (Math.abs(T.z) > .8) ref.set(0, 1, 0);
    rows.forEach(([t, e, d]) => { K.getPoint(t, O); K.getTangent(t, T); W.copy(ref).addScaledVector(T, -ref.dot(T)).normalize(); U.crossVectors(W, T); const ru = at(t, 3), rw = at(t, 4), c = Math.cos(e), s = Math.sin(e) * d; for (let j = 0; j <= sides; j++) { const a = j / sides * 6.28319, x = Math.cos(a), y = Math.sin(a); P.push(O.x + U.x * x * ru * c + W.x * y * rw * c + T.x * s * Math.min(ru, rw), O.y + U.y * x * ru * c + W.y * y * rw * c + T.y * s * Math.min(ru, rw), O.z + U.z * x * ru * c + W.z * y * rw * c + T.z * s * Math.min(ru, rw)); _v.set(U.x * x * c / ru + W.x * y * c / rw + T.x * s / ru, U.y * x * c / ru + W.y * y * c / rw + T.y * s / ru, U.z * x * c / ru + W.z * y * c / rw + T.z * s / ru).normalize(); N.push(_v.x, _v.y, _v.z); } });
    for (let r = 0; r < rows.length - 1; r++) for (let j = 0; j < sides; j++) { const a = r * (sides + 1) + j, b = a + sides + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.type = 'Limb'; g.parameters = { w: sides, h: rows.length - 1, r: Math.max(...pts.map(q => Math.max(q[3], q[4] ?? 0))) }; return this.add(g, col);
  }
  // 납작한 조각 하나: 점들을 부채꼴로 잇는다. 색은 점마다 하나씩
  poly(P, n, cols) { const b = this.p.length / 3; if (!this.core) { this.less.push(b, FAN[P.length] ??= { fan: P.length }); this.less.n += (P.length - 2) * 3; } P.forEach((q, k) => { this.p.push(...q); this.n.push(...n); const c = cols[k] || cols[0]; this.c.push(c.r, c.g, c.b); }); for (let k = 1; k < P.length - 1; k++) this.i.push(b, b + k, b + k + 1); return this; }
  // 둥근 덩어리들 [x, y, z, r, 색, 납작함] 겉에 잎을 n장 붙인다. 속에는 어두운 덩어리를 넣어 틈으로 하늘이 안 보인다
  fluff(B, n, L = .3, W = .3, seed = 7) {
    const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, lo = Math.min(...B.map(b => b[1] - b[3])), hi = Math.max(...B.map(b => b[1] + b[3])), tot = B.reduce((a, b) => a + b[3] ** 2, 0), mid = [0, 1, 2].map(i => B.reduce((a, b) => a + b[i] * b[3] ** 2, 0) / tot);
    for (const [x, y, z, r, c, f = 1] of B) this.add(prim.mini, dusk(_d.set(c), .5).getStyle(), [x, y, z], [r * .92, r * .92 * f, r * .92]); this.core ??= this.i.length;
    for (const [x, y, z, r, c, f = 1] of B) for (let k = 0, m = Math.round(n * r * r / tot); k < m; k++) {
      const v = 1 - 2 * (k + .5) / m, q = Math.sqrt(1 - v * v), a = k * 2.39996 + R() * .5, o = .96 + R() * .14; _u.set(q * Math.cos(a), v, q * Math.sin(a)); _p.set(x + _u.x * r * o, y + _u.y * r * o * f, z + _u.z * r * o);
      let near = 9; for (const e of B) if (e[0] !== x || e[1] !== y || e[2] !== z) near = Math.min(near, Math.hypot(_p.x - e[0], (_p.y - e[1]) / (e[5] || 1), _p.z - e[2]) / e[3]); if (near < .93) continue;
      _t.set(R() - .5, R() - .5, R() - .5).addScaledVector(_u, -_t.dot(_u)).normalize().addScaledVector(_u, .25 + R() * .3); _t.y -= .35; _t.normalize(); _w.crossVectors(_u, _t).normalize();
      const l = L * (.75 + R() * .5), w = l * W * 1.6, h = Math.min(1, Math.max(0, (_p.y - lo) / (hi - lo) * .62 + (_u.y * .5 + .5) * .5 - .1)), sh = (.8 + .2 * Math.min(1, (near - .93) * 4)) * (.95 + R() * .1), P = [[-.45, 0, 0], [0, w, .035], [.55, 0, 0], [0, -w, .035]].map(([i, j, e]) => [_p.x + _t.x * i * l + _w.x * j + _u.x * e, _p.y + _t.y * i * l + _w.y * j + _u.y * e, _p.z + _t.z * i * l + _w.z * j + _u.z * e]);
      _d.set(c); const e = h * h * (3 - 2 * h), m3 = (v, a, b) => v * (a + (b - a) * e) * sh, A = { r: m3(_d.r, .46, 1.2) + .03 * e, g: m3(_d.g, .54, 1.14) + .03 * e, b: m3(_d.b, .72, .92) }, T = { r: A.r * 1.12 + .012, g: A.g * 1.1 + .012, b: A.b * 1.04 };
      _v.set(_p.x - mid[0], _p.y - mid[1], _p.z - mid[2]).normalize().multiplyScalar(.62).addScaledVector(_u, .5); _v.y += .16; _v.x += (R() - .5) * .22; _v.z += (R() - .5) * .22; _v.normalize(); this.poly([P[0], P[3], P[2], P[1]], [_v.x, _v.y, _v.z], [A, A, T, A]);
    }
    return this;
  }
  // 보송보송한 나무 머리: 잎이 여러 장 그려진 조각을 겉에 비스듬히 붙인다. 빛과 빛깔은 나무 머리 전체가 하나의 둥근 덩어리인 것처럼 부드럽게 이어진다
  crown(B, n, S = .7, seed = 7, [lo2, hi2] = [.44, 1.24]) {
    const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, lo = Math.min(...B.map(b => b[1] - b[3])), hi = Math.max(...B.map(b => b[1] + b[3])), tot = B.reduce((a, b) => a + b[3] ** 2, 0), mid = [0, 1, 2].map(i => B.reduce((a, b) => a + b[i] * b[3] ** 2, 0) / tot);
    for (const [x, y, z, r, c, f = 1] of B) this.add(prim.mini, dusk(_d.set(c), .42).getStyle(), [x, y, z], [r * .84, r * .84 * f, r * .84]); this.core ??= this.i.length; this.leaf ??= [];
    for (const [x, y, z, r, c, f = 1] of B) for (let k = 0, m = Math.round(n * r * r / tot); k < m; k++) {
      const v = 1 - 2 * (k + .5) / m, q = Math.sqrt(1 - v * v), a = k * 2.39996 + R() * .5, o = .9 + R() * .16; _u.set(q * Math.cos(a), v, q * Math.sin(a)); _p.set(x + _u.x * r * o, y + _u.y * r * o * f, z + _u.z * r * o);
      let near = 9; for (const e of B) if (e[0] !== x || e[1] !== y || e[2] !== z) near = Math.min(near, Math.hypot(_p.x - e[0], (_p.y - e[1]) / (e[5] || 1), _p.z - e[2]) / e[3]); if (near < .84) continue;
      const pit = .74 + .26 * Math.min(1, (near - .84) * 3.2), W = _w.set(_u.x + (R() - .5) * 1.5, _u.y + (R() - .5) * 1.5, _u.z + (R() - .5) * 1.5).normalize(), T = _t.set(R() - .5, R() - .5, R() - .5).cross(W).normalize(), H = S * (.4 + R() * .22), at = this.p.length / 3, wx = W.y * T.z - W.z * T.y, wy = W.z * T.x - W.x * T.z, wz = W.x * T.y - W.y * T.x; _d.set(c);
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const X = _p.x + (T.x * i + wx * j) * H, Y = _p.y + (T.y * i + wy * j) * H, Z = _p.z + (T.z * i + wz * j) * H; _v.set(X - mid[0], Y - mid[1], Z - mid[2]).normalize().multiplyScalar(.6).addScaledVector(_u, .55); _v.y += .12; _v.normalize();
        let h = (Y - lo) / (hi - lo) * .6 + (_v.y * .5 + .5) * .46 - .06; h = h < 0 ? 0 : h > 1 ? 1 : h; const e = h * h * (3 - 2 * h), g = (lo2 + (hi2 - lo2) * e) * pit;
        this.p.push(X, Y, Z); this.n.push(_v.x, _v.y, _v.z); this.c.push(_d.r * g * (.86 + .2 * e) + .035 * e, _d.g * g * (1.02 - .03 * e) + .035 * e, _d.b * g * (1.4 - .55 * e)); this.leaf.push(this.p.length / 3 - 1, i, j);
      }
      this.i.push(at, at + 1, at + 2, at, at + 2, at + 3);
    }
    return this;
  }
  // 바늘잎나무: 원뿔 [반지름, 가운데 높이, 키] 마다 잎이 바깥 아래로 처진다. snow = 위쪽에 눈이 쌓일 만큼
  boughs(tiers, col, n, snow = 0, seed = 9) {
    const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, c = new THREE.Color(col), W = new THREE.Color('#ffffff'), tot = tiers.reduce((a, t) => a + t[0] * t[2], 0);
    for (const [r, y, h] of tiers) this.add(prim.hex, _d.copy(c).multiplyScalar(.5).getStyle(), [0, y, 0], [r * .86, h * .94, r * .86]); this.core ??= this.i.length;
    tiers.forEach(([r, y, h], i) => {
      for (let k = 0, m = Math.round(n * r * h / tot); k < m; k++) {
        const v = 1 - Math.sqrt((k + .5) / m), a = k * 2.39996 + R() * .6, q = r * (1 - v) * (.86 + R() * .1), l = .3 + .16 * r * (1 - v) + R() * .1, x = Math.cos(a), z = Math.sin(a), y0 = y - h / 2 + v * h * .97 + .05, w = l * .27, d = -.42 - R() * .3, white = R() < snow * (.55 + .8 * v), s = (.72 + .34 * v + .1 * i) * (.9 + R() * .2), A = (white ? W : c).clone().multiplyScalar(white ? .86 + R() * .1 : s), T = (white ? W : c).clone().multiplyScalar(white ? 1 : s * 1.25), at = (o, j, e) => [x * (q + o * l) - z * j, y0 + d * o * l + e, z * (q + o * l) + x * j];
        this.poly([at(-.3, 0, .02), at(.25, w, .03), at(.75, 0, 0), at(.25, -w, .03)], [x * .72, .69, z * .72], [A, A, T, A]);
      }
    }); return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.leaf) { const U = new Float32Array(this.p.length / 3 * 2); for (let k = 0; k < this.leaf.length; k += 3) { const v = this.leaf[k] * 2; U[v] = this.leaf[k + 1] > 0 ? .985 : .015; U[v + 1] = this.leaf[k + 2] > 0 ? .985 : .015; } g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.userData.leafy = true; }
    g.setIndex(this.i); g.computeBoundingSphere(); if (this.core) g.userData.core = this.core; else if (this.less.n === this.i.length && this.i.length >= 900) g.userData.less = this.less; if (born) { if (born.length > 4000) born = born.filter(r => r.deref()); born.push(new WeakRef(g)); } return g;
  }
}
// 그림자는 잎을 빼고 속 덩어리로만 만든다 (그리는 양이 절반)
export function light(m) { const n = m.geometry.userData.core; if (n) { m.onBeforeShadow = (a, b, c, d, g) => g.setDrawRange(0, n); m.onAfterShadow = (a, b, c, d, g) => g.setDrawRange(0, Infinity); } return m; }
const clay = () => new Clay();

/* ---------- 납작한 모양: 별·하트·꽃·눈송이 ---------- */
function flat(shape, d = .22) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 2, curveSegments: 8 });
  g.translate(0, 0, -d / 2); return g;
}
function polar(fn, n) { const s = new THREE.Shape(); for (let i = 0; i <= n; i++) { const a = i / n * 6.2832 + 1.5708, r = fn(i, a); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return s; }
const heartShape = new THREE.Shape(); heartShape.moveTo(0, -.95); heartShape.bezierCurveTo(-1.5, .1, -.85, 1.15, 0, .45); heartShape.bezierCurveTo(.85, 1.15, 1.5, .1, 0, -.95);
export const SHAPES = {
  star: flat(polar(i => i % 2 ? .5 : 1, 10)), heart: flat(heartShape),
  flower: flat(polar((i, a) => .72 + .3 * Math.cos(5 * (a - 1.5708)), 50)), snow: flat(polar(i => i % 2 ? .28 : 1, 12), .12),
};

/* ---------- 재질 ---------- */
// '생기' 셰이더: 꽃밭이 피어난 원 안만 제 색으로 보이고, 바깥은 시든 색으로 보인다.
export const life = {
  uSpots: { value: Array.from({ length: 12 }, () => new THREE.Vector3()) },
  uTime: { value: 0 }, uWither: { value: new THREE.Color('#b3a6b5') }, uSnow: { value: 0 }, uCloud: { value: 0 }, uGale: { value: 1 }, /* 바람의 세기: 1 = 산들바람 */
  uPeek: { value: new THREE.Vector4(0, 0, 0, 0) }, /* 눈에서 본 주인공의 자리와, 앞을 가리는 것이 비쳐 보이는 정도 */
};
// 눈 덮인 마을: 위를 보는 곳마다 하얗게 쌓인다 (uSnow = 1일 때만)
const SNOW = `if(uSnow>0.){float q=normalize(vSN).y+(sin(vLW.x*6.1+vLW.z*4.3)*sin(vLW.z*7.3-vLW.x*2.9+vLW.y*3.7))*.11;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.925,.985),smoothstep(.4,.6,q)*uSnow);}`, UP = 'vSN=mat3(lm)*objectNormal;';
// 구름 그림자: 땅과 풀과 나무와 집 위로 천천히 지나간다
export const CLOUDY = `float cloudy(vec2 p){vec2 q=p*.05+vec2(uTime*.021,uTime*.012);float w=sin(q.y*1.3+1.);return smoothstep(.12,.8,sin(q.x*1.7+w*1.4)*sin(q.y*1.9+q.x*1.1+w)+.18*sin(q.x*4.3+q.y*3.4))*uCloud;}\nconst vec3 DIM=vec3(.6,.7,.8);\n`;
export const LIFE = `uniform vec3 uSpots[12];uniform float uTime,uCloud,uGale;varying vec3 vLW;
${CLOUDY}float lifeAt(vec2 p){if(uSpots[0].z>100.)return 1.;float l=0.;for(int i=0;i<12;i++){vec3 s=uSpots[i];if(s.z>0.)l=max(l,1.-smoothstep(s.z-2.2,s.z,distance(p,s.xy)));}return l;}\n`;
const AWAKE = 'lifeAt(vLW.xz+vec2(sin(vLW.z*.9),cos(vLW.x*.9))*.5)', TINT = (l, cl) => `{float l=${l};float g=dot(diffuseColor.rgb,vec3(.3,.5,.2));
      diffuseColor.rgb=mix(mix(vec3(g),uWither*(.35+g),.6),diffuseColor.rgb,l);
      diffuseColor.rgb+=l*(1.-l)*1.5*vec3(1.,.8,.4);diffuseColor.rgb*=mix(vec3(1.),DIM,${cl});}`;
export const FADE = TINT(AWAKE, 'cloudy(vLW.xz)');
// 잎 조각 그림: 뾰족한 잎 마흔여 장. 붉은 칸 = 밝기, 초록 칸 = 잎이 있는 자리. 화면이 없는 곳에서는 만들지 않는다
let leafPic = null; const leaves = () => leafPic ??= (() => {
  const N = 256, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = N; let s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < 74; k++) { const f = k / 74, a = k * 2.39996, d = Math.sqrt(1 - f * .93) * 88 * (.8 + R() * .3), x = N / 2 + Math.cos(a) * d, y = N / 2 + Math.sin(a) * d, L = 27 + R() * 13, w = L * (.36 + R() * .1), v = 150 + f * 84 + R() * 20 | 0; g.save(); g.translate(x, y); g.rotate(a + (R() - .5) * 1.5); g.beginPath(); g.moveTo(-L * .8, 0); g.quadraticCurveTo(-L * .1, -w * 1.5, L, 0); g.quadraticCurveTo(-L * .1, w * 1.5, -L * .8, 0); const q = g.createLinearGradient(-L * .8, 0, L, 0); q.addColorStop(0, `rgb(${v - 46},${v - 46},${v - 46})`); q.addColorStop(1, `rgb(${v},${v},${v})`); g.fillStyle = q; g.fill(); g.strokeStyle = `rgba(${v - 60},${v - 60},${v - 60},.5)`; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-L * .7, 0); g.lineTo(L * .8, 0); g.stroke(); g.restore(); }
  const D = g.getImageData(0, 0, N, N).data, O = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { const a = D[i * 4 + 3]; O[i * 4] = a > 8 ? D[i * 4] : 190; O[i * 4 + 1] = a; O[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(O, N, N); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 2; t.needsUpdate = true; return t;
})();
// 주인공 앞을 가리는 것은 주인공 둘레만 비워 그린다
const PEEK = `if(uPeek.w>0.&&-vViewPosition.z>uPeek.z+.25){vec2 pk=(vViewPosition.xy*(uPeek.z/vViewPosition.z)-uPeek.xy)*vec2(1.,.74);float pa=mix(1.,smoothstep(.86,1.2,length(pk)),uPeek.w);if(pa<.999&&pa<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}\n`;
const uLeaf = { get value() { return leaves(); } }, LEAF = '{vec4 lf=texture2D(uLeaf,vLf);if(vLf.x>.001){float a=(lf.g-.36)/max(fwidth(lf.g),.06)+.5;if(a<.5)discard;diffuseColor.rgb*=.34+lf.r*.92;}}\n' + PEEK;
export function lifeMat({ leaf = false, grow = false, sway = 0, skin, ...o } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: !o.map && !skin, ...o }), K = skin || {}, fine = !o.map && !skin; m.defines = o.map ? { G_GROUND: '' } : skin ? { G_WET: '' } : grow || sway || leaf ? { G_THIN: grow ? '.9' : '.7', ...(leaf && { G_LEAF: '' }) } : undefined;      /* 잘게 나뉜 모양은 살아난 정도와 구름 그림자를 점마다 한 번만 셈한다 */
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, life, K.u); if (leaf) sh.uniforms.uLeaf = uLeaf;
    sh.vertexShader = LIFE + 'varying vec3 vSN;\n' + (fine ? 'varying vec2 vWake;\n' : '') + (leaf ? 'varying vec2 vLf;\n' : '') + (K.vert || '') + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      ${leaf ? 'vLf=uv;' : ''}
      mat4 lm=modelMatrix;
      #ifdef USE_INSTANCING
      lm=modelMatrix*instanceMatrix;
      #endif
      vec2 lc=(lm*vec4(0.,0.,0.,1.)).xz;
      ${grow ? 'float lg=lifeAt(lc);transformed*=lg*(1.+.35*sin(lg*3.1416));' : ''}
      ${K.key || grow ? '' : UP}${sway ? `transformed.x+=sin(uTime*1.7+lc.x*.6+lc.y*.4)*${sway.toFixed(3)}*uGale*transformed.y;` : ''}
      vLW=(lm*vec4(transformed,1.)).xyz;${fine ? `vWake=vec2(${AWAKE},cloudy(vLW.xz));` : ''}${K.put || ''}`);
    sh.fragmentShader = LIFE + 'uniform vec3 uWither;uniform float uSnow;varying vec3 vSN;\n' + (fine ? 'varying vec2 vWake;\n' : '') + (leaf ? 'uniform sampler2D uLeaf;uniform vec4 uPeek;varying vec2 vLf;\n' : '') + (K.pre || '') + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      ${leaf ? LEAF : ''}{${K.color || ''}}${K.key || grow ? '' : '\n#ifndef G_HEAP\n' + SNOW + '\n#endif\n'}${fine ? TINT('vWake.x', 'vWake.y') : FADE}`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (K.bump || '')).replace(leaf ? '#include <normal_fragment_begin>' : '\0', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
  };
  m.customProgramCacheKey = () => 'life' + leaf + grow + sway + !!o.map + (K.key || '');
  return m;
}
// 집, 가게, 물건의 재질: 눈만 쌓일 줄 안다
function softMat(leaf, peek) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: leaf ? THREE.DoubleSide : THREE.FrontSide }); if (leaf) m.defines = { G_THIN: '.7', G_LEAF: '' };
  m.onBeforeCompile = sh => { sh.uniforms.uSnow = life.uSnow; sh.uniforms.uTime = life.uTime; sh.uniforms.uCloud = life.uCloud; sh.uniforms.uPeek = life.uPeek; if (leaf) sh.uniforms.uLeaf = uLeaf; sh.vertexShader = 'uniform float uTime,uCloud;varying vec3 vSN,vLW;varying vec2 vLf;varying float vCl;\n' + CLOUDY + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      ${leaf ? 'vLf=uv;' : ''}
      mat4 lm=modelMatrix;
      #ifdef USE_INSTANCING
      lm=modelMatrix*instanceMatrix;
      #endif
      vLW=(lm*vec4(transformed,1.)).xyz;vCl=cloudy(vLW.xz);${UP}`); sh.fragmentShader = 'uniform float uSnow;uniform vec4 uPeek;varying vec3 vSN,vLW;varying vec2 vLf;varying float vCl;uniform sampler2D uLeaf;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (leaf ? LEAF : peek ? PEEK : '') + SNOW + 'diffuseColor.rgb*=mix(vec3(1.),vec3(.6,.7,.8),vCl);').replace(leaf ? '#include <normal_fragment_begin>' : '\0', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); };
  m.customProgramCacheKey = () => 'soft' + !!leaf + !!peek; return m;
}
export const MAT = {
  soft: softMat(), peek: softMat(false, true), /* soft와 똑같되 주인공을 가리면 비쳐 보인다 */
  food: new THREE.MeshLambertMaterial({ vertexColors: true }), /* 먹는 것에는 눈이 쌓이지 않는다 */
  fade: Object.assign(softMat(), { alphaHash: true }), /* 앞을 가리면 스르르 옅어지는 것 (놀이동산 문) */
  hide: softMat(), /* 거북의 살과 등딱지: 갈색이어도 나뭇결이 생기지 않고, 겨울엔 눈이 쌓인다 */
  sad: new THREE.MeshLambertMaterial({ vertexColors: true, color: '#8f9bb5' }),
  life: lifeMat(), sway: lifeMat({ sway: .035, leaf: true, side: THREE.DoubleSide }), leafy: softMat(true), flower: lifeMat({ grow: true, sway: .12 }), grass: lifeMat({ sway: .14 }),
  gold: new THREE.MeshLambertMaterial({ color: '#ffd24a', emissive: '#a86a00', emissiveIntensity: .55 }),
};
// 그림자를 만들 때도 잎 모양대로 비운다
let leafD = null; export const leafShade = () => leafD ??= (() => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.onBeforeCompile = sh => { sh.uniforms.uLeaf = uLeaf; sh.vertexShader = 'varying vec2 vLf;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLf=uv;'); sh.fragmentShader = 'varying vec2 vLf;uniform sampler2D uLeaf;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vLf.x>.001&&texture2D(uLeaf,vLf).g<.36)discard;'); }; m.customProgramCacheKey = () => 'leafD'; return m; })();
// 잎 그림이 붙은 모양은 잎을 그릴 줄 아는 재질로 바꾼다
export const leafMat = (g, m) => g?.userData.leafy && (m === MAT.soft || m === MAT.life || m === MAT.hide) ? MAT.leafy : m;
MAT.peek.userData.kin = MAT.soft; /* 그림자 아끼기(look/cast.js)가 같은 것으로 본다: 드리우는 그림자가 똑같다 */ MAT.heap = lifeMat(); MAT.heap.defines = { G_HEAP: '' }; MAT.food.defines = { G_CLAY: '' }; MAT.hide.defines = { G_CLAY: '' };
const mesh = (g, m = MAT.soft) => { const o = new THREE.Mesh(g, leafMat(g, m)); o.castShadow = true; return o; };

/* ---------- 동물 ---------- */
const INK = '#3a2a33', PINK = '#ff9fae';
function face(b, y, z, k = 1, { gap = .19, nose = INK, muzzle, blush = PINK, mouth = true } = {}) {
  if (muzzle) b.add('ball', muzzle, [0, y - .11 * k, z - .05], [.17 * k, .12 * k, .12 * k]);
  b.pair('ball', INK, [gap * k, y, z - .02], [.052 * k, .072 * k, .035 * k]);
  b.pair('lo', '#ffffff', [(gap - .015) * k, y + .03 * k, z + .008], .019 * k);
  b.pair('ball', blush, [(gap + .12) * k, y - .1 * k, z - .07], [.065 * k, .038 * k, .03]);
  if (nose) b.add('ball', nose, [0, y - .06 * k, z + (muzzle ? .06 : .01)], [.038 * k, .028 * k, .025]);
  if (mouth) b.pair('smile', INK, [.028 * k, y - .105 * k, z + (muzzle ? .055 : .005)], [.028 * k, .024 * k, .03], [0, 0, Math.PI]);
}
// 모양과 뼈대는 chars.js, 각도마다의 그림은 skins/ 에 있다
export const ANIMALS = {
  rabbit: { name: '토끼', say: '깡충깡충 뛰는 걸 제일 좋아해요.' },
  deer: { name: '아기 사슴', say: '수줍지만 한번 친해지면 꼭 붙어 다녀요.' },
  fox: { name: '여우', say: '꼬리가 폭신폭신해서 낮잠 베개로 최고예요.' },
  cat: { name: '고양이', say: '햇볕 드는 모래밭을 찾는 데 천재예요.' },
  turtle: { name: '거북이', say: '느려 보여도 절대 포기하지 않아요.' },
  duck: { name: '아기 오리', say: '물웅덩이만 보면 첨벙 뛰어들어요.' },
  squirrel: { name: '다람쥐', say: '도토리를 어디에 숨겼는지 자꾸 잊어버려요.' },
  hedgehog: { name: '고슴도치', say: '가시가 뾰족해 보여도 마음은 말랑해요.' },
  bear: { name: '아기 곰', say: '꿀 냄새는 백 걸음 밖에서도 맡아요.' },
  penguin: { name: '아기 펭귄', say: '뒤뚱뒤뚱 걷다가 배로 쭉 미끄러져요.' },
  puppy: { name: '강아지', say: '눈이 오면 제일 먼저 뛰어나가요.' },
  seal: { name: '아기 물범', say: '박수 치기 대회에서 늘 일등이에요.' },
  sheep: { name: '솜사탕 양', say: '털에서 달콤한 딸기 냄새가 나요.' },
  unicorn: { name: '유니콘', say: '뿔을 만지면 하루 종일 기분이 좋아져요.' },
  hamster: { name: '햄스터', say: '볼 안에 젤리를 열두 개나 넣을 수 있어요.' },
};
const geoCache = {};
const cgeo = k => geoCache[k] ??= geo(k.endsWith('*') ? [k.slice(0, -1), k] : [k]);
export const CAST = [...Object.keys(ANIMALS), 'cloud_bad', 'cloud_good', 'tree'];      // 집 밖으로 나가려면 있어야 하는 모양들
export function animalMesh(kind, special) { return wear(live(rigged(cgeo(kind), CHARS[kind].b), kind), [kind], { crown: special }); }
// 도감 그림처럼 한 장면만 그릴 때: 고양이는 손을 흔든다
export function posed(m, kind) { m.userData.live.off = true; pose(m.bones, kind, 1, 0, 0, 0, { blink: 9, tw: 2, sit: 1, wave: 1 }, .01); return m; }
function crown(b, y, z, r, x = 0) {
  b.add('cyl', '#ffcf40', [x, y, z], [r, r * .5, r]);
  for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832 + 1.5708; b.add('cone', '#ffcf40', [x + Math.cos(a) * r * .85, y + r * .5, z + Math.sin(a) * r * .85], [r * .3, r * .8, r * .3]).add('lo', '#ff7f9d', [x + Math.cos(a) * r * .85, y + r * .95, z + Math.sin(a) * r * .85], r * .16); }
}

/* ---------- 먹구름 ---------- */
export function cloudMesh() { tex('cloud_good'); return wear(live(rigged(cgeo('cloud_bad'), CHARS.cloud_bad.b), 'cloud'), ['cloud_bad'], { pull: 0 }); }
export function smile(m) { m.geometry = cgeo('cloud_good'); m.userData.coat.swapTo('cloud_good'); }
export const mood = (m, sad) => m.userData.coat.tint(sad ? '#8f9bb5' : '#ffffff');      // 시무룩하면 푸르스름하게

/* ---------- 주인공 ---------- */
export const HAIR_COLORS = ['#6b4334', '#2f2a35', '#c4703c', '#f2c25c', '#f08aa8', '#8c6fd0', '#5fa8d8', '#7fc49a'];
export const CLOTH_COLORS = ['#ff837d', '#ffc247', '#7ccf7a', '#5fb8e8', '#a98be8', '#ff9fc4', '#ffffff', '#4d5f96'];
export const SKINS = ['#ffdac8', '#f6c9a2', '#d89f74', '#a06a48'];
export const LOOKS = {
  hair: [['bob', '단발', 0], ['twin', '양갈래', 0], ['pony', '높이 묶기', 30], ['long', '긴 머리', 40], ['bun', '똥머리', 40], ['curl', '뽀글머리', 60]],
  outfit: [['dress', '원피스', 0], ['overall', '멜빵바지', 0], ['rain', '우비', 40], ['hanbok', '한복', 70], ['fairy', '요정 옷', 90], ['gown', '공주 드레스', 120]],
  hat: [['none', '없음', 0], ['ribbon', '리본', 20], ['straw', '밀짚모자', 35], ['beret', '베레모', 45], ['bunny', '토끼 귀', 55], ['wreath', '꽃관', 60], ['wizard', '마법사 모자', 80], ['crown', '왕관', 150]],
  back: [['none', '없음', 0], ['bag', '가방', 25], ['cape', '망토', 50], ['bee', '꿀벌 날개', 70], ['butterfly', '나비 날개', 110]],
  spark: [['star', '별', 0], ['heart', '하트', 30], ['flower', '꽃', 45], ['snow', '눈송이', 60]],
};
const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const tint = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color('#fff'), k).getHexString();
const BIG = /straw|wizard|beret/, lin = c => new THREE.Color(c), CUT = { straw: 1.42, wizard: 1.42, beret: 1.42 };   // 큰 모자 속으로 들어가는 머리는 이 높이에서 자른다
export function heroModel(L) {
  const P = heroParts(L), X = !P.look && !P.plain && mixOf(L), need3 = P.look ? [P.look] : X ? X.src : [], skin = X?.base && tex(TURNS.hero_base.i).userData, lack = need3.filter(k => !turning(k)), late = lack.length || skin && !skin.ok, wait = late && Promise.all([...lack.map(bring), skin && skin.wait]).then(r => r.slice(0, -1).every(Boolean) && (!skin || skin.ok));
  const parts = X && !late && X.parts(), put = parts && Object.fromEntries(parts), keys = P.look ? [P.look] : P.base, coats = parts ? parts.map(q => q[0]) : P.look ? turning(P.look) || Object.keys(COATS).filter(k => k.startsWith(P.look + ':')) : P.base, up = P.cut ? CUT[L.hat] : 0, cut = k => up && k.replace(/^hero_|^.*:/, '') === P.cut.slice(5) && up;
  // 고른 색이 그림의 색과 다를 때만 물들인다
  const on = [0, L.skin ? 1 : 0, L.hairColor ? 1 : 0, L.outfitColor ? 1 : 0], to = [lin('#fff'), lin(SKINS[L.skin]), lin(HAIR_COLORS[L.hairColor]), lin(CLOTH_COLORS[L.outfitColor])], dyed = on.some(Boolean), main = k => { const q = CHARS[P.look || parts && X.main || (CHARS[k]?.m?.[3] ? k : '')]?.m?.[3]; return q ? new THREE.Color(...q) : lin(CLOTH_COLORS[0]); };
  const ref = k => [lin('#fff'), lin(SKINS[0]), lin(HAIR_COLORS[0]), main(k)], pal = dyed && ((k, c) => { if (c === 4 || c === 5) c = 3; if (!on[c]) return null; const r = ref(k)[c], t = to[c]; return [t.r / r.r, t.g / r.g, t.b / r.b].map(x => Math.min(8, x)); });
  const g = new THREE.Group(), m = rigged(geo(keys, pal || undefined, up ? cut : undefined), CHARS.hero_base.b); wear(m, coats, { dye: k => dyed && { ref: ref(k), to, on }, cut: parts ? k => put[k]?.cut : cut, put, low: parts && BIG.test(L.hat) }); g.add(m); wings(m, L, Clay); return { g, m, wait, b: m.bones, s: { blink: 2, hop: 0, v: 0, y: 0, w: 0 } };
}

/* ---------- 나무와 소품 (마을마다 다름) ---------- */
const PUFF = [[0, 0, 0, 1], [.75, -.25, .1, .7], [-.72, -.2, .15, .72], [.1, -.2, .75, .7], [-.05, -.15, -.75, .7], [.3, .55, .1, .62], [-.35, .5, -.1, .55]];
export const puffs = (b, col, col2, y, s, n = 1250, L = .26, W = .3, m = 7) => b.fluff(PUFF.slice(0, m).map(([x, q, z, r], i) => [x * s, y + q * s, z * s, r * s, i % 2 ? col2 : col]), n, L, W);
export const leafage = (b, col, col2, y, s, n = 430, S = .74, m = 7) => b.crown(PUFF.slice(0, m).map(([x, q, z, r], i) => [x * s, y + q * s, z * s, r * s * 1.04, i % 2 ? col2 : col]), n, S);
const candyStem = h => { const b = clay(); for (let k = 0; k < 8; k++) b.add('tube', k % 2 ? '#ffffff' : '#ff8fae', [0, (k + .5) * h / 8, 0], [.17, h / 8 + .01, .17], [0, k * .4, 0]); return b; };
function swirl(y, r, c1, c2, arms, way = 1) {
  const b = clay(), A = new THREE.Color(c1), W = new THREE.Color(c2), n = arms * 10, R = [0, .16, .32, .48, .64, .79, .92, 1], tw = q => way * 2.5 * Math.sqrt(q); for (let k = 0; k < 6; k++) b.add('tube', k % 2 ? '#fff' : '#ffd9e4', [0, (k + .5) * y / 6, 0], [.085, y / 6 + .01, .085]);
  for (const s of [1, -1]) for (let i = 0; i < n; i++) for (let j = 0; j < R.length - 1; j++) { const at = (e, q) => { const t = e / n * 6.2832 + tw(q); return [Math.cos(t) * r * q, y + Math.sin(t) * r * q, (.24 * Math.sqrt(1 - q ** 4) + .015) * s * r]; }, m = (i + .5) / n * 6.2832 + tw(R[j]), C = (i % 10 < 5 ? A : W).clone().multiplyScalar(.93 + .1 * Math.sin(m)), P = [at(i, R[j]), at(i, R[j + 1]), at(i + 1, R[j + 1]), at(i + 1, R[j])], q = R[j + 1] ** 3; if (s < 0) P.reverse(); b.poly(P, [Math.cos(m) * q * .8, Math.sin(m) * q * .8 + .12, s * (1 - q * .55)], [C]); }
  return b.add('mini', '#ff9fbd', [0, y - r * 1.02, .02], [.2, .1, .07]).add('bit', '#ff7fa6', [0, y - r * 1.02, .07], .06);
}
// 솜사탕 나무: 몽글몽글한 덩어리. 아래는 진하고 위로 갈수록 하얗다
function floss(b, lo, hi, y, s) {
  const A = new THREE.Color(lo), W = new THREE.Color(hi), c = new THREE.Color(); b.add('mini', lo, [0, y, 0], [1.05 * s, .92 * s, 1.05 * s]); b.core = b.i.length; for (let k = 0; k < 40; k++) { const v = 1 - 2 * (k + .5) / 40, q = Math.sqrt(1 - v * v), a = k * 2.39996, r = (.36 + (k * 7 % 5) * .035) * s, d = 1.02 + (k * 3 % 4) * .035, Y = y + v * d * .86 * s; c.copy(A).lerp(W, clamp01((Y - y) / s * .5 + .5 + (k * 5 % 3 - 1) * .12)); b.add('mini', c, [q * Math.cos(a) * d * s, Y, q * Math.sin(a) * d * s], r); }
  return b;
}
const clamp01 = v => Math.max(0, Math.min(1, v));
export const TREES = {
  cherry: () => leafage(clay().add('taper', '#9a6a55', [0, .9, 0], [.24, 1.9, .24]).add('taper', '#9a6a55', [.35, 1.5, 0], [.1, .9, .1], [0, 0, -.7]), '#ff9dc0', '#ffb8d2', 2.8, 1.2),
  green: () => leafage(clay().add('taper', '#8a6248', [0, .8, 0], [.26, 1.7, .26]), '#52b646', '#7fcb44', 2.6, 1.2),
  bloom: () => leafage(clay().add('taper', '#8a6656', [0, .9, 0], [.23, 1.9, .23]).add('taper', '#8a6656', [-.33, 1.5, 0], [.1, .9, .1], [0, 0, .7]), '#ffd6e6', '#fff0f6', 2.75, 1.15),
  fruit: () => { const b = leafage(clay().add('taper', '#8a6248', [0, .8, 0], [.25, 1.7, .25]), '#3aa648', '#5dbd45', 2.6, 1.2); for (let k = 0; k < 13; k++) { const a = k * 2.4, v = .55 - k * .09, q = Math.sqrt(1 - v * v) * 1.36; b.add('mini', k % 3 ? '#ff9a4a' : '#ff7a5a', [Math.cos(a) * q, 2.55 + v * 1.25, Math.sin(a) * q], .13); } return b; },
  gold: () => leafage(clay().add('taper', '#7d5140', [0, .85, 0], [.24, 1.8, .24]), '#ffc93a', '#ffe06a', 2.7, 1.1),
  // 야자잎 하나 = 휘어진 줄기 양옆에 붙은 길쭉한 잎들
  palm: () => {
    const b = clay(), c1 = new THREE.Color('#3f9f58'), c2 = new THREE.Color('#8bdc7c'); for (let k = 0; k < 8; k++) b.add('taper', k % 2 ? '#c99a63' : '#b98650', [k * k * .0125, .2 + k * .39, 0], [.24 - k * .011, .43, .24 - k * .011], [0, 0, -.03 * k]);
    for (let k = 0; k < 11; k++) { const a = k / 11 * 6.2832 + (k % 2) * .1, x = Math.cos(a), z = Math.sin(a), L = 1.75 + (k % 3) * .16, up = .2 + (k % 2) * .3, at = (t, j, e) => { const o = .05 + t * L * (1 - .1 * t); return [.6 + x * o - z * j, 3.16 + up * t * 1.8 - t * t * (1.15 + up) + e, z * o + x * j]; };
      for (let i = 0; i < 10; i++) { const t = i / 10, w = .46 * Math.sin(Math.min(1, t * 1.5 + .28) * 2.2) * (1 - t * .45), q = .8 + (k % 2) * .16; for (const s of [1, -1]) { const A = c1.clone().lerp(c2, t * .5).multiplyScalar(q), T = c2.clone().multiplyScalar(q), P = [at(t, 0, 0), at(t + .13, 0, 0), at(t + .22, s * w, -.17 - t * .1), at(t + .1, s * w * .62, -.06)]; if (s > 0) P.reverse(); const n = [x * .2 - z * s * .25, .92, z * .2 + x * s * .25], C = s > 0 ? [A, T, A, A] : [A, A, T, A]; b.poly(P, n, C).poly([...P].reverse(), [n[0], .35, n[2]], [...C].reverse()); } } }
    for (const [x, z] of [[.16, .13], [-.13, .15], [0, -.19]]) b.add('lo', '#8a5a3a', [.6 + x, 3.0, z], .16); return b;
  },
  maple: () => leafage(clay().add('taper', '#7d5140', [0, .85, 0], [.25, 1.8, .25]), '#f58a45', '#ffb04d', 2.7, 1.15),
  redmaple: () => leafage(clay().add('taper', '#7d5140', [0, .85, 0], [.23, 1.8, .23]), '#e55d48', '#f27a55', 2.6, 1.05),
  pine: () => clay().add('cyl', '#7d5a48', [0, .4, 0], [.22, .9, .22]).boughs([[1.35, 1.35, 1.35], [1.08, 2.25, 1.35], [.76, 3.1, 1.35]], '#5fa58c', 640, .72),
  // 막대 사탕: 둥글납작한 사탕 앞뒤에 소용돌이 줄무늬를 새긴다
  lolly: () => swirl(2.75, 1.08, '#ff7fa6', '#fff6f8', 3), lolly2: () => swirl(2.3, .92, '#6fcfc6', '#f7fffd', 3, -1),
  cotton: () => floss(candyStem(1.75), '#ff9ac2', '#fff0f6', 2.6, 1.12), cotton2: () => floss(candyStem(1.75), '#93c9f8', '#f4faff', 2.5, 1.02),
};
export const PROPS = {
  rock: () => clay().add('lo', '#b9b4bd', [0, .25, 0], [.6, .42, .5]).add('lo', '#a7a2ad', [.45, .15, .2], [.32, .25, .3]),
  mushroom: () => clay().add('taper', '#fff3e0', [0, .25, 0], [.17, .5, .17]).add('dome', '#f0604f', [0, .42, 0], [.46, .36, .46]).add('lo', '#fff', [.2, .7, .15], [.09, .05, .09]).add('lo', '#fff', [-.2, .67, .18], [.08, .05, .08]).add('lo', '#fff', [0, .77, -.1], [.1, .04, .1]),
  stump: () => clay().add('taper', '#9a6a4c', [0, .2, 0], [.5, .45, .5]).add('disc', '#eac893', [0, .43, 0], [.31, .04, .31]).add('disc', '#d1a56c', [0, .455, 0], [.17, .02, .17]),
  shell: () => { const b = clay(); for (let k = -3; k <= 3; k++) b.add('ball', k % 2 ? '#ffd1c2' : '#ff9f94', [Math.sin(k * .35) * .3, .1, -Math.cos(k * .35) * .3 + .2], [.08, .1, .28], [0, -k * .35, 0]); return b; },
  sandcastle: () => { const b = clay().add('taper', '#ecc887', [0, .4, 0], [.75, .8, .75]).add('taper', '#f6d99b', [0, 1.05, 0], [.42, .6, .42]); for (let k = 0; k < 4; k++) { const a = k * 1.57 + .78; b.add('taper', '#f6d99b', [Math.cos(a) * .72, .5, Math.sin(a) * .72], [.25, 1, .25]).add('cone', '#ff9f94', [Math.cos(a) * .72, 1.15, Math.sin(a) * .72], [.24, .35, .24]); } return b.add('cyl', '#8a6248', [0, 1.6, 0], [.02, .55, .02]).add('box', '#5fb8e8', [.17, 1.75, 0], [.32, .2, .03]); },
  parasol: () => { const b = clay().add('cyl', '#fff', [0, 1, 0], [.05, 2.1, .05]); for (let k = 0; k < 8; k++) b.add(new THREE.ConeGeometry(1.3, .55, 5, 1, false, k * .7854, .7854), k % 2 ? '#fff' : '#ff7f7a', [0, 2.1, 0]); return b.add('box', '#7fd0e8', [.9, .05, .6], [.9, .06, 1.7], [0, .3, 0]); },
  pumpkin: () => { const b = clay(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.2832; b.add('ball', '#f7923a', [Math.cos(a) * .2, .32, Math.sin(a) * .2], [.27, .33, .27]); } return b.add('cyl', '#5f8f4a', [0, .7, 0], [.06, .2, .06], [.2, 0, .2]); },
  leaves: () => { const b = clay(); for (let k = 0; k < 9; k++) b.add('lo', ['#f58a45', '#ffb04d', '#e55d48'][k % 3], [Math.cos(k * 2.4) * .12 * k, .06, Math.sin(k * 2.4) * .1 * k], [.17, .03, .12], [0, k, .2]); return b; },
  snowman: () => clay().add('ball', '#fff', [0, .5, 0], .56).add('ball', '#fff', [0, 1.25, 0], .4).add('cone', '#ff9a3c', [0, 1.25, .47], [.06, .26, .06], [1.57, 0, 0]).pair('lo', INK, [.14, 1.36, .36], .045).add('ring', '#f0604f', [0, .95, 0], [.32, .32, .4], [1.57, 0, 0]).add('box', '#f0604f', [.2, .75, .4], [.13, .4, .07], [-.2, 0, .1]).add('cyl', '#5f6b98', [0, 1.72, 0], [.24, .3, .24]).add('disc', '#5f6b98', [0, 1.58, 0], [.38, .05, .38]).pair('cyl', '#8a6248', [.68, .8, 0], [.03, .55, .03], [0, 0, -1]),
  igloo: () => { const b = clay().add('dome', '#a9c6e2', [0, 0, 0], [1.44, 1.2, 1.44]).add('cyl', '#b7d0e8', [0, .32, 1.35], [.56, .8, .62], [1.57, 0, 0]).add('cyl', '#48608c', [0, .28, 1.72], [.42, .1, .42], [1.57, 0, 0]); for (let k = 0; k < 6; k++) { const v = (k + .5) / 6 * 1.42, y = Math.sin(v) * 1.24, q = Math.cos(v) * 1.48, n = Math.max(3, Math.round(q * 6.2832 / .62)); for (let i = 0; i < n; i++) { const a = (i + k % 2 * .5) / n * 6.2832; if (k < 3 && Math.abs(Math.atan2(Math.sin(a - 1.5708), Math.cos(a - 1.5708))) < .36) continue; b.add('box', ['#f6fbff', '#eaf4fd', '#ffffff'][(i * 7 + k) % 3], [Math.cos(a) * q, y, Math.sin(a) * q], [.16, .31, q * 6.2832 / n * .93], [0, -a, v * .9]); } }
    for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; b.add('box', i % 2 ? '#ffffff' : '#e6f2fc', [Math.cos(a) * .56, .1 + Math.sin(a) * .6, 1.68], [.22, .22, .3], [0, 0, a]); } return b.add('mini', '#ffffff', [0, 1.26, 0], [.4, .1, .4]); },
  gift: () => clay().add('box', '#ff7f7a', [0, .35, 0], [.75, .7, .75]).add('box', '#ffe27a', [0, .36, 0], [.17, .72, .78]).add('box', '#ffe27a', [0, .36, 0], [.78, .72, .17]).pair('ball', '#ffe27a', [.16, .82, 0], [.17, .11, .08], [0, 0, .4]),
  cane: () => { const b = clay(); for (let k = 0; k < 8; k++) b.add('cyl', k % 2 ? '#fff' : '#f0584f', [0, .15 + k * .28, 0], [.13, .3, .13]); for (let k = 0; k < 7; k++) { const a = k / 6 * 3.3; b.add('ball', k % 2 ? '#fff' : '#f0584f', [.42 - Math.cos(a) * .42, 2.35 + Math.sin(a) * .42, 0], .155); } return b; },
  cupcake: () => { const b = clay().add(new THREE.CylinderGeometry(1, .72, 1, 12), '#c98fd8', [0, .35, 0], [.6, .7, .6]); [[.62, .75], [.46, 1.0], [.28, 1.22]].forEach(([r, y]) => b.add('ball', '#fff3df', [0, y, 0], [r, .2, r])); for (let k = 0; k < 9; k++) b.add('lo', ['#ff7f9d', '#ffd24a', '#7fd0e8'][k % 3], [Math.cos(k * 2.4) * .42, .95 + (k % 2) * .1, Math.sin(k * 2.4) * .42], .05); return b.add('ball', '#f0384f', [0, 1.48, 0], .15); },
  gumdrop: () => clay().add('dome', '#a7e08a', [0, 0, 0], [.42, .55, .42]).add('dome', '#ffc247', [.65, 0, .25], [.32, .42, .32]).add('dome', '#ff8fb0', [-.4, 0, .5], [.28, .36, .28]),
};
// 우리 집: 돌 주춧돌, 나무 기둥, 덧문과 꽃 상자, 한 장씩 얹은 기와
// o: 다른 모양의 집을 지을 때 바꾸는 것 { wood, dark, trim, shut 덧문, tile 기와 색 고르기, front 벽에 붙이는 것, top 지붕 대신, vine 덩굴 }
export function houseGeo(wall, roof, door = '#b06a3c', o = {}) {
  const b = clay(), WOOD = o.wood || '#a9714a', DARK = o.dark || '#8a5836', TRIM = o.trim || '#e8dccd', SHUT = o.shut || '#7fc7b0', tileOf = o.tile, col = new THREE.Color(); let sd = 11; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, vary = (c, k) => '#' + col.set(c).multiplyScalar(1 - k / 2 + R() * k).getHexString();
  b.add('box', wall, [0, 1.02, 0], [2.5, 1.76, 2.2]);
  for (const s of [1, -1]) { for (let x = -1.2; x < 1.3; x += .3) if (s < 0 || Math.abs(x) > .4) b.add('lo', vary('#c9bfb6', .22), [x + R() * .04, .1, s * 1.13], [.18, .14 + R() * .03, .12]); for (let z = -.95; z < 1.05; z += .3) b.add('lo', vary('#c9bfb6', .22), [s * 1.28, .1, z], [.12, .14 + R() * .03, .18]); }
  b.add('box', '#d9cfc4', [0, .06, 1.34], [.96, .12, .42]).add('box', '#cabfb3', [0, .03, 1.62], [1.16, .06, .34]);
  for (const x of [-1.22, 1.22]) for (const z of [-1.07, 1.07]) b.add('box', vary(WOOD, .1), [x, 1.02, z], [.15, 1.76, .15]);
  for (const z of [-1.09, 1.09]) b.add('box', WOOD, [0, 1.84, z], [2.6, .13, .14]); for (const x of [-1.24, 1.24]) b.add('box', WOOD, [x, 1.84, 0], [.14, .13, 2.3]).add('box', DARK, [x, 1.02, 0], [.1, .1, 2.1]);
  // 문: 판자와 둥근 틀
  for (let k = 0; k < 4; k++) { const x = (k - 1.5) * .15; b.add('box', vary(door, .16), [x, .66 + (k % 3 ? .04 : 0), 1.11], [.142, 1.12 + (k % 3 ? .08 : 0), .08]); } b.add('cyl', door, [0, 1.2, 1.1], [.3, .08, .3], [1.57, 0, 0]);
  for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI; b.add('box', vary(TRIM, .12), [Math.cos(a) * .37, 1.2 + Math.sin(a) * .37, 1.13], [.13, .15, .12], [0, 0, a]); } for (const x of [-.37, .37]) for (let y = .2; y < 1.2; y += .165) b.add('box', vary(TRIM, .12), [x, y, 1.13], [.13, .155, .12]);
  b.add('box', '#7a4a2c', [0, .42, 1.155], [.56, .05, .02]).add('box', '#7a4a2c', [0, 1, 1.155], [.56, .05, .02]).add('mini', '#ffd24a', [.2, .7, 1.18], .045).add('ball', '#ffeeb0', [0, 1.36, 1.15], [.09, .09, .03]);
  // 창문
  for (const x of [-.82, .82]) {
    b.add('box', '#ffffff', [x, 1.14, 1.11], [.58, .62, .08]).add('box', '#8fd4f0', [x, 1.14, 1.135], [.44, .48, .06]).add('box', '#bfeaff', [x - .09, 1.24, 1.15], [.16, .2, .045], [0, 0, .5]).add('box', '#fff', [x, 1.14, 1.17], [.045, .5, .03]).add('box', '#fff', [x, 1.16, 1.17], [.46, .045, .03]).add('box', '#fff', [x, 1.47, 1.14], [.68, .07, .16]);
    for (const s of [-1, 1]) if (x * s < 0 || 1) { const q = x + s * .355; if (Math.abs(q) > 1.12 || Math.abs(q) < .46) continue; b.add('box', SHUT, [q, 1.14, 1.13], [.13, .62, .05]); for (let y = .92; y < 1.4; y += .1) b.add('box', shade(SHUT, .84), [q, y, 1.16], [.1, .035, .02], [.4, 0, 0]); }
    b.add('box', DARK, [x, .74, 1.24], [.66, .16, .22]); b.fluff([[x - .2, .86, 1.24, .12, '#6fbf5c'], [x, .88, 1.25, .12, '#7ccc68'], [x + .2, .86, 1.24, .12, '#6fbf5c']], 60, .11, .34, 5); [-.24, -.12, 0, .12, .24].forEach((k, i) => { const c = ['#ff86a4', '#fff6ec', '#ffc53d'][i % 3]; for (let e = 0; e < 5; e++) b.add('bit', c, [x + k + Math.cos(e * 1.257) * .035, .97 + (i % 2) * .03 + Math.sin(e * 1.257) * .035, 1.31], [.03, .03, .02]); b.add('bit', i % 3 === 2 ? '#ff8a3c' : '#ffd24a', [x + k, .97 + (i % 2) * .03, 1.33], .02); });
  }
  o.front?.(b, { R, vary }); if (o.top) { o.top(b, { R, vary }); chimney(); if (o.vine !== 0) vine(); return b.build(); }
  // 지붕: 네 면에 기와를 어긋나게 얹고, 모서리에는 둥근 마룻기와
  const X = 1.78, Z = 1.6, Y = 1.8, T = [.32, 3.42], C = [[X, Y, Z], [X, Y, -Z], [-X, Y, -Z], [-X, Y, Z]], E = [[T[0], T[1], 0], [-T[0], T[1], 0]], V3 = a => new THREE.Vector3(...a);
  const deep = new THREE.Color(roof).multiplyScalar(.5), under = new THREE.Color(WOOD).multiplyScalar(.7); b.poly([[X, Y - .02, Z], [-X, Y - .02, Z], [-X, Y - .02, -Z], [X, Y - .02, -Z]].reverse(), [0, -1, 0], [under]);
  for (const [l, r, rt, lt] of [[C[3], C[0], E[0], E[1]], [C[1], C[2], E[1], E[0]], [C[0], C[1], E[0], E[0]], [C[2], C[3], E[1], E[1]]]) {
    const a = V3(l), c = V3(r), e = V3(rt), f = V3(lt), n = c.clone().sub(a).cross(e.clone().add(f).multiplyScalar(.5).sub(a)).normalize(), nn = [n.x, n.y, n.z], u = c.clone().sub(a).normalize(), up = n.clone().cross(u).normalize(), rows = 9; b.poly([l, r, rt, lt], nn, [deep]);
    const slope = e.clone().add(f).multiplyScalar(.5).sub(a.clone().add(c).multiplyScalar(.5)).length() / rows;
    for (let k = 0; k < rows; k++) { const p = a.clone().lerp(f, k / rows), q = c.clone().lerp(e, k / rows), w = p.distanceTo(q), m = Math.max(1, Math.round(w / .27)), tw = w / m;
      for (let i = 0; i < m + k % 2; i++) { const s = .86 + R() * .24, TC = tileOf ? tileOf(k, i, R) : roof, A = new THREE.Color(TC).multiplyScalar(s * .8), B = new THREE.Color(TC).multiplyScalar(s * 1.06), D = new THREE.Color(TC).multiplyScalar(s * .52), cx = clampTo((i + .5 - (k % 2) / 2) * tw, tw * .3, w - tw * .3), o = p.clone().addScaledVector(u, cx), at = (x, y, z) => { const t = o.clone().addScaledVector(u, x * tw * .49).addScaledVector(up, y * slope).addScaledVector(n, z); return [t.x, t.y, t.z]; }, low = [[1, .3, .075], [.72, .02, .085], [.3, -.12, .09], [-.3, -.12, .09], [-.72, .02, .085], [-1, .3, .075]];
        b.poly([at(-1, 1.12, .02), ...low.slice().reverse().map(t => at(...t)), at(1, 1.12, .02)], nn, [A, B, B, B, B, B, B, A]); for (let t = 0; t < 5; t++) { const g = low[5 - t], h = low[4 - t]; b.poly([at(g[0], g[1], g[2] - .05), at(h[0], h[1], h[2] - .05), at(...h), at(...g)], [n.x * .3 - up.x, -.4, n.z * .3 - up.z], [D]); } } }
  }
  for (const [p, q] of [[C[0], E[0]], [C[1], E[0]], [C[2], E[1]], [C[3], E[1]], [E[1], E[0]]]) { const a = V3(p), c = V3(q), d = c.clone().sub(a), m = Math.round(d.length() / .2), an = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize())); for (let k = 0; k < m; k++) { const t = a.clone().addScaledVector(d, (k + .5) / m); b.add('mini', vary(roof, .2), [t.x, t.y + .05, t.z], [.14, .075, .1], [an.x, an.y, an.z]); } }
  o.cap?.(b, { R, vary }); chimney(); if (o.vine !== 0) vine(); return b.build();
  // 굴뚝
  function chimney() { for (let k = 0; k < 7; k++) for (const [x, z] of [[-.1, -.1], [.1, -.1], [-.1, .1], [.1, .1]]) b.add('box', vary(o.brick || '#c98672', .26), [.95 + x * (k % 2 ? 1 : .92), 2.42 + k * .17, -.35 + z * (k % 2 ? .92 : 1)], [k % 2 ? .19 : .21, .155, k % 2 ? .21 : .19]);
  b.add('box', '#efe4d6', [.95, 3.6, -.35], [.54, .1, .54]).add('box', '#6e5a55', [.95, 3.66, -.35], [.3, .03, .3]); }
  // 벽을 타고 오르는 덩굴
  function vine() { b.fluff([[1.24, .35, 1.02, .2, '#6fbf5c'], [1.27, .7, 1.04, .17, '#7ccc68'], [1.22, 1.02, 1.07, .16, '#6fbf5c'], [1.27, 1.34, 1.02, .15, '#7ccc68'], [1.18, 1.62, 1.08, .14, '#6fbf5c'], [1.0, 1.76, 1.13, .12, '#7ccc68']], 230, .13, .34, 3);
  [[1.24, .55, 1.22], [1.36, .85, 1.16], [1.2, 1.15, 1.22], [1.34, 1.42, 1.13], [1.12, 1.7, 1.22], [1.1, .3, 1.2]].forEach(([x, y, z], i) => { for (let e = 0; e < 5; e++) b.add('bit', i % 2 ? '#ff9fbb' : '#ffd0de', [x + Math.cos(e * 1.257) * .042, y + Math.sin(e * 1.257) * .042, z], [.034, .034, .02]); b.add('bit', '#ffd24a', [x, y, z + .02], .022); }); }
}
const clampTo = (v, a, b) => Math.max(a, Math.min(b, v));
export const grassGeo = col => { const b = clay(), c = new THREE.Color(col), d = c.clone().multiplyScalar(.66), e = c.clone().multiplyScalar(1.2); for (let k = 0; k < 8; k++) { const a = k * 2.4, r = .03 + (k % 3) * .05, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .3 + (k * 5 % 4) * .06, l = .06 + r, P = [[x - .032, 0, z], [x + .032, 0, z], [x + Math.cos(a) * l, h, z + Math.sin(a) * l]]; b.poly(P, [0, 1, 0], [d, d, e]).poly([P[1], P[0], P[2]], [0, 1, 0], [d, d, e]); } return b.build(); };
// 꽃잎 하나는 가운데가 진하고 끝이 밝은, 살짝 말려 올라간 조각
export const flowerGeo = (col, mid = '#ffd24a') => {
  const b = clay().add('stem', '#5aa552', [0, .2, 0], [.022, .42, .022]), c = new THREE.Color(col), W = new THREE.Color('#fff'), d = c.clone().multiplyScalar(.74), e = c.clone().lerp(W, .3), g1 = new THREE.Color('#4f9a48'), g2 = new THREE.Color('#86d070');
  for (const a of [.5, 3.4]) { const x = Math.cos(a), z = Math.sin(a); b.poly([[0, .06, 0], [x * .11 - z * .045, .17, z * .11 + x * .045], [x * .24, .2, z * .24], [x * .11 + z * .045, .17, z * .11 - x * .045]], [0, 1, 0], [g1, g1, g2, g1]).poly([[0, .06, 0], [x * .11 + z * .045, .17, z * .11 - x * .045], [x * .24, .2, z * .24], [x * .11 - z * .045, .17, z * .11 + x * .045]], [0, .6, 0], [g1]); }
  for (let q = 0; q < 2; q++) for (let k = 0; k < 6; k++) { const a = (k + q * .5) / 6 * 6.2832, x = Math.cos(a), z = Math.sin(a), l = q ? .15 : .22, w = q ? .052 : .072, y = .43 + q * .025, u = q ? .07 : .035, n = [x * -.25, .95, z * -.25], p = (i, j, h) => [x * i - z * j, y + h, z * i + x * j];
    b.poly([p(.03, 0, 0), p(l * .62, w, u * .7), p(l * .92, w * .62, u), p(l, 0, u * .8), p(l * .92, -w * .62, u), p(l * .62, -w, u * .7)], n, q ? [d, c, e, e, e, c] : [d, d, c, e, c, d]); }
  return b.add('bit', mid, [0, .455, 0], [.066, .045, .066]).build();
};

/* ---------- 꽃밭 (꽃봉오리 → 큰 꽃) ---------- */
export function bedModel(col) {
  const g = new THREE.Group(), base = clay();
  for (let k = 0; k < 18; k++) { const a = k / 18 * 6.2832; base.add('lo', k % 2 ? '#e2d3c4' : '#cbbcae', [Math.cos(a) * 2.1, .12, Math.sin(a) * 2.1], [.36, .24, .28], [0, -a, 0]); }
  base.add('disc', '#8d6a55', [0, .05, 0], [2, .14, 2]).add('taper', '#6cb865', [0, .75, 0], [.13, 1.5, .13]).pair('ball', '#7fcb72', [.5, .5, 0], [.5, .06, .22], [0, .3, .45]);
  g.add(mesh(base.build(), MAT.life));
  const bud = mesh(clay().add('ball', '#8fbf7a', [0, 0, 0], [.36, .5, .36]).add('ball', col, [0, .28, 0], [.2, .34, .2]).build(), MAT.life); bud.position.y = 1.75; g.add(bud);
  const f = clay(); for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) { const a = (k + r * .5) / 7 * 6.2832; f.add('ball', r ? tint(col, .35) : col, [Math.cos(a) * (.85 - r * .3), r * .16, Math.sin(a) * (.85 - r * .3)], [.52 - r * .12, .1, .34 - r * .06], [0, -a, .22 + r * .2]); }
  f.add('ball', '#ffd24a', [0, .16, 0], [.42, .26, .42]); f.pair('ball', INK, [.13, .385, .13], [.045, .03, .062]).add('smile', INK, [0, .385, .2], [.07, .06, .05], [-1.3, 0, Math.PI]).pair('ball', '#ff9a5c', [.245, .31, .21], [.06, .025, .04]);
  const bloom = mesh(f.build(), MAT.soft); bloom.position.y = 1.75; bloom.rotation.x = .55; bloom.scale.setScalar(.001); g.add(bloom);
  for (const o of g.children) o.userData.geo = true;   // 숲을 떠날 때 함께 치운다
  return { g, bud, bloom, col };
}
export function heartTree() { return wear(live(rigged(cgeo('tree'), CHARS.tree.b), 'tree'), ['tree'], { life: ['uniform vec3 uWither;' + LIFE, FADE, life] }); }

/* ---------- 내 마을에 놓는 물건 ---------- */
export const DECOS = {
  flowers: ['꽃 화단', 15, () => { const b = clay().add('box', '#c98652', [0, .15, 0], [1.6, .3, .8]).add('box', '#7a5542', [0, .28, 0], [1.45, .08, .65]); for (let k = 0; k < 8; k++) { const x = -.6 + (k % 4) * .4, z = k < 4 ? -.15 : .15; b.add('cyl', '#63b35c', [x, .42, z], [.03, .3, .03]).add('ball', ['#ff8fa8', '#fff', '#ffd24a', '#a98be8'][k % 4], [x, .62, z], [.15, .1, .15]).add('lo', '#ff9a3c', [x, .69, z], .05); } return b; }],
  lamp: ['꽃 가로등', 20, () => clay().add('cyl', '#5a7a6a', [0, 1.1, 0], [.07, 2.2, .07]).add('ball', '#5a7a6a', [0, .08, 0], [.28, .12, .28]).add('ball', '#fff2b0', [0, 2.35, 0], .3).add('cone', '#ff8fa8', [0, 2.7, 0], [.4, .3, .4])],
  bench: ['벤치', 25, () => clay().add('box', '#e8b27a', [0, .45, 0], [1.6, .1, .55]).add('box', '#e8b27a', [0, .85, -.25], [1.6, .3, .08]).pair('box', '#8a6248', [.65, .22, 0], [.1, .45, .5]).pair('box', '#8a6248', [.65, .65, -.27], [.09, .5, .07])],
  mushroom: ['버섯 의자', 25, () => clay().add('taper', '#fff3e0', [0, .25, 0], [.35, .5, .35]).add('dome', '#f0604f', [0, .4, 0], [.8, .4, .8]).add('lo', '#fff', [.35, .7, .2], [.14, .06, .14]).add('lo', '#fff', [-.3, .72, .25], [.12, .06, .12]).add('lo', '#fff', [0, .77, -.3], [.14, .05, .14])],
  picnic: ['소풍 자리', 35, () => { const b = clay(); for (let x = 0; x < 4; x++) for (let z = 0; z < 4; z++) b.add('box', (x + z) % 2 ? '#fff' : '#ff8f8a', [x * .5 - .75, .03, z * .5 - .75], [.5, .05, .5]); return b.add('box', '#c98652', [-.3, .25, -.3], [.6, .36, .4]).add('ring', '#c98652', [-.3, .45, -.3], [.26, .3, .14]).add('ball', '#ffe0a8', [.4, .12, .3], [.24, .1, .24]).add('ball', '#f0384f', [.4, .24, .3], .1); }],
  tent: ['별 텐트', 50, () => { const b = clay(); for (let k = 0; k < 8; k++) b.add(new THREE.ConeGeometry(1.15, 2.2, 3, 1, false, k * .7854, .7854), k % 2 ? '#fff6e6' : '#8fd0e8', [0, 1.1, 0]); return b.add('cone', '#5a4a58', [0, .6, .62], [.42, 1.2, .3]).add(SHAPES.star, '#ffd24a', [0, 2.35, 0], .2); }],
  tramp: ['방방이', 60, () => { const b = clay().add('disc', '#5f6b98', [0, .45, 0], [1.05, .05, 1.05]).add('ring', '#ffc247', [0, .47, 0], [1.1, 1.1, .55], [1.57, 0, 0]); for (let k = 0; k < 6; k++) { const a = k * 1.047; b.add('cyl', '#b9c3d8', [Math.cos(a) * 1.05, .22, Math.sin(a) * 1.05], [.05, .45, .05]); } return b; }],
  cake: ['생일 케이크', 70, () => { const b = clay().add('disc', '#fff', [0, .5, 0], [1.1, .08, 1.1]).add('cyl', '#e8b27a', [0, .25, 0], [.14, .5, .14]).add('cyl', '#ffb8cc', [0, .8, 0], [.75, .5, .75]).add('cyl', '#fff6e6', [0, 1.25, 0], [.5, .42, .5]); for (let k = 0; k < 10; k++) { const a = k * .628; b.add('ball', '#fff', [Math.cos(a) * .72, 1.05, Math.sin(a) * .72], .11); if (k % 2) b.add('ball', '#f0384f', [Math.cos(a) * .4, 1.5, Math.sin(a) * .4], .09); } return b.add('cyl', '#8fd0f5', [0, 1.65, 0], [.04, .35, .04]).add('ball', '#ffc247', [0, 1.88, 0], [.05, .08, .05]); }],
  fountain: ['분수', 90, () => clay().add('cyl', '#e6ddea', [0, .25, 0], [1.4, .5, 1.4]).add('cyl', '#7fd4ee', [0, .47, 0], [1.22, .1, 1.22]).add('taper', '#e6ddea', [0, .8, 0], [.25, 1, .25]).add('cyl', '#e6ddea', [0, 1.3, 0], [.65, .16, .65]).add('cyl', '#7fd4ee', [0, 1.38, 0], [.54, .05, .54]).add('ball', '#c8f0fb', [0, 1.6, 0], [.13, .35, .13]).add(SHAPES.heart, '#ff8fa8', [0, 2.05, 0], .22)],
  mill: ['풍차', 120, () => { const b = clay().add('taper', '#fff1dd', [0, 1.3, 0], [.95, 2.6, .95]).add('cone', '#ff8f7a', [0, 2.95, 0], [.85, .8, .85]).add('box', '#a5653a', [0, .5, .87], [.5, .95, .15], [-.14, 0, 0]).add('cyl', '#8a6248', [0, 2.3, .85], [.1, .5, .1], [1.57, 0, 0]); for (let k = 0; k < 4; k++) { const a = k * 1.5708 + .5; b.add('box', k % 2 ? '#8fd0f5' : '#ffd24a', [Math.cos(a) * .85, 2.3 + Math.sin(a) * .85, 1.05], [1.4, .36, .05], [0, 0, a]); } return b; }],
  house: ['버섯 집', 150, () => clay().add('taper', '#fff3e0', [0, .95, 0], [1.15, 1.9, 1.15]).add('dome', '#ff7f7a', [0, 1.6, 0], [1.95, 1.35, 1.95]).add('lo', '#fff', [.8, 2.5, .8], [.32, .16, .32]).add('lo', '#fff', [-.9, 2.45, .7], [.28, .16, .28]).add('lo', '#fff', [0, 2.93, .1], [.33, .1, .33]).add('box', '#a5653a', [0, .6, 1.05], [.6, 1.15, .15], [-.15, 0, 0]).add('ball', '#9fdcf2', [.62, 1.15, .72], [.2, .2, .1], [0, .7, 0]).add('ball', '#9fdcf2', [-.62, 1.15, .72], [.2, .2, .1], [0, -.7, 0])],
  rainbow: ['무지개 문', 180, () => { const b = clay(); ['#ff7f7a', '#ffb04d', '#ffe27a', '#8fd68a', '#7fc8f0', '#b79af0'].forEach((c, k) => b.add(new THREE.TorusGeometry(1.9 - k * .16, .085, 8, 30, Math.PI), c, [0, .2, 0], [1, 1, 1.8])); for (const s of [1, -1]) for (const [x, y, r] of [[1.5, .25, .4], [1.1, .2, .3], [1.9, .2, .32]]) b.add('ball', '#fff', [s * x, y, .05], r); return b; }],
};
Object.assign(DECOS, {
  swanboat: ['백조 배', 200, () => { const b = clay().add('disc', '#7fd4ee', [0, .05, 0], [2, .1, 1.45]).add('ring', '#c8f0fb', [0, .1, 0], [1.9, 1.35, .25], [1.57, 0, 0]);
    b.add('ball', '#fff', [0, .55, 0], [1.35, .55, .8]).add('ball', '#e8a9bd', [.1, .92, 0], [.85, .22, .5]).add('ball', '#fff', [-1.25, .95, 0], [.3, .5, .3], [0, 0, .5]);
    for (const z of [.72, -.72]) for (let k = 0; k < 3; k++) b.add('ball', k % 2 ? '#f2ecf5' : '#fff', [-.15 - k * .32, .75 + k * .1, z], [.55, .3, .13], [0, 0, -.35]);
    b.limb('#fff', Array.from({ length: 8 }, (_, k) => { const t = k / 7; return [1.15 + Math.sin(t * 3.4) * .32, .75 + t * 1.45, 0, .27 - t * .06]; }), 22, 16);
    b.add('ball', '#fff', [1.2, 2.3, 0], [.36, .32, .31]).add('cone', '#ff9a3c', [1.62, 2.22, 0], [.13, .4, .13], [0, 0, -1.65]); for (const z of [.25, -.25]) b.add('ball', INK, [1.36, 2.36, z], [.06, .08, .05]).add('ball', '#ffb0c4', [1.34, 2.2, z], [.08, .05, .05]);
    crown(b, 2.66, 0, .2, 1.18); return b; }],
  snail: ['달팽이 놀이집', 220, () => { const b = clay().add('ball', '#ffe3bd', [.1, .32, 0], [1.6, .34, .62]).add('ball', '#ffe3bd', [1.25, .85, 0], [.42, .75, .4], [0, 0, -.15]).add('ball', '#ffe3bd', [1.42, 1.5, 0], [.48, .44, .44]);
    ['#ff9fc4', '#fff3df', '#8fd8d0', '#fff3df', '#ffb04d', '#fff3df', '#ff7f9f'].forEach((c, k) => { const r = 1.18 - k * .165; b.add('ball', c, [-.25 + k * .012, 1.25 - k * .02, 0], [r, r, .42 + k * .075]); });
    for (const z of [.22, -.22]) b.add('cyl', '#ffe3bd', [1.55, 2.05, z], [.05, .5, .05], [z * .8, 0, -.15]).add('ball', '#ff9fc4', [1.59, 2.32, z * 1.5], .12);
    for (const z of [.2, -.2]) b.add('ball', INK, [1.84, 1.56, z], [.05, .09, .06]).add('ball', '#ff9fae', [1.78, 1.38, z * 1.6], [.05, .05, .08]); b.add('smile', INK, [1.9, 1.38, 0], [.07, .06, .05], [0, 1.57, Math.PI]);
    return b.add('ball', '#a5653a', [-.25, .72, .78], [.3, .42, .12]).add('lo', '#ffd24a', [-.1, .72, .91], .04); }],
  balloon: ['열기구', 260, () => { const b = clay(), C = ['#ff7f7a', '#ffd24a', '#8fd68a', '#7fc8f0', '#b79af0', '#fff3df']; for (let k = 0; k < 12; k++) { const g = new THREE.SphereGeometry(1, 5, 14, k * .5236, .5236); b.add(g, C[k % 6], [0, 3.1, 0], [1.3, 1.42, 1.3]); }
    b.add('taper', '#fff3df', [0, 1.72, 0], [.52, .35, .52], [3.14, 0, 0]).add('ring', '#ff8fa8', [0, 2.15, 0], [.88, .88, .2], [1.57, 0, 0]); for (let k = 0; k < 4; k++) { const a = k * 1.571 + .785; b.add('cyl', '#8a6248', [Math.cos(a) * .5, 1.2, Math.sin(a) * .5], [.025, 1.3, .025]); }
    return b.add('taper', '#d99e5f', [0, .42, 0], [.58, .72, .58], [3.14, 0, 0]).add('cyl', '#7a5542', [0, .77, 0], [.5, .04, .5]).add('ring', '#b97b45', [0, .8, 0], [.56, .56, .35], [1.57, 0, 0]).add(SHAPES.heart, '#ff6f91', [0, .45, .5], .2).add('ball', '#fff', [0, 4.5, 0], .1); }],
  carousel: ['회전목마', 320, () => { const b = clay().add('disc', '#ff9fb8', [0, .15, 0], [2, .3, 2]).add('disc', '#fff3df', [0, .34, 0], [1.8, .12, 1.8]).add('cyl', '#ffe3a8', [0, 1.5, 0], [.42, 2.3, .42]);
    for (let k = 0; k < 12; k++) { b.add(new THREE.ConeGeometry(1.95, 1.05, 3, 1, false, k * .5236, .5236), k % 2 ? '#fff' : '#ff8fa8', [0, 3.3, 0]); const a = k * .5236; b.add('ball', k % 2 ? '#8fd0f5' : '#ffd24a', [Math.cos(a) * 1.88, 2.72, Math.sin(a) * 1.88], [.24, .2, .24]); }
    b.add('ring', '#ffd24a', [0, 2.8, 0], [1.8, 1.8, .45], [1.57, 0, 0]).add(SHAPES.star, '#ffd24a', [0, 4.05, 0], .3);
    for (let k = 0; k < 6; k++) { const a = k * 1.0472, ca = Math.cos(a), sa = Math.sin(a), y = 1.1 + (k % 2) * .28, c = ['#fff', '#ffd9e6', '#d8ecff'][k % 3], at = (f, u, r = 1.3) => [ca * r - sa * f, y + u, sa * r + ca * f]; b.add('cyl', '#ffd24a', [ca * 1.3, 1.6, sa * 1.3], [.035, 2.4, .035]);
      b.add('ball', c, at(0, 0), [.2, .2, .36], [0, -a, 0]).add('ball', c, at(.32, .27), [.12, .24, .14], [.3, -a, 0]).add('ball', c, at(.45, .42), [.11, .12, .2], [.3, -a, 0]).add('ball', '#ff8fa8', at(0, .17), [.19, .07, .17], [0, -a, 0]); for (const q of [[.24, .08], [.24, -.08], [-.22, .08], [-.22, -.08]]) b.add('ball', c, at(q[0], -.25, 1.3 + q[1]), [.055, .17, .055]);
      b.add('ball', ['#ff9f5a', '#b79af0', '#7fc8f0'][k % 3], at(.22, .4), [.05, .2, .1], [.3, -a, 0]).add('ball', ['#ff9f5a', '#b79af0', '#7fc8f0'][k % 3], at(-.4, .02), [.06, .2, .08], [-.5, -a, 0]).add('lo', INK, at(.5, .46, 1.4), .025); } return b; }],
  castle: ['공주 성', 400, () => { const b = clay().add('disc', '#8fd68a', [0, .08, 0], [2.3, .16, 2]).add('box', '#fff1e4', [0, .95, 0], [2.6, 1.7, 1.7]);
    const tw = (x, z, r, h, col) => { b.add('cyl', '#fff6ec', [x, h / 2, z], [r, h, r]).add('ring', '#ffd9e4', [x, h, z], [r, r, .35], [1.57, 0, 0]).add('cone', col, [x, h + r * 1.5, z], [r * 1.35, r * 3, r * 1.35]).add('lo', '#ffd24a', [x, h + r * 3.05, z], r * .2).add('ball', '#8fd0f5', [x, h * .74, z + r * .93], [r * .28, r * .42, .06]); };
    tw(-1.35, .75, .5, 2.5, '#ff8fb0'); tw(1.35, .75, .5, 2.5, '#ff8fb0'); tw(-1.3, -.7, .45, 3, '#b79af0'); tw(1.3, -.7, .45, 3, '#b79af0'); tw(0, -.2, .72, 3.3, '#ff7fa4');
    for (let k = 0; k < 5; k++) b.add('box', '#ffd9e4', [-.8 + k * .4, 1.9, .82], [.24, .26, .16]); b.add('box', '#c98652', [0, .55, .87], [.7, .95, .1]).add('cyl', '#c98652', [0, 1.02, .87], [.35, .1, .35], [1.57, 0, 0]).add('ring', '#ffd24a', [0, 1.02, .9], [.38, .38, .2]).add(SHAPES.heart, '#ff6f91', [0, 1.62, .88], .15).add('box', '#f7e6bd', [0, .17, 1.4], [.8, .06, 1.1]);
    for (const x of [-.7, .7]) b.add('ball', '#7cc668', [x, .4, 1.2], [.28, .3, .28]).add('lo', '#ff8fa8', [x, .62, 1.35], .08).add('lo', '#ffd24a', [x + .15, .5, 1.42], .07); return b; }],
});
const decoCache = {};
export const decoMesh = (k, c = '') => mesh(decoCache[k + c] ??= finely(() => DECOS[k][2](c)).build());   // c = 고른 색

/* ---------- 간식 ---------- */
export const SNACKS = {
  carrot: ['당근', () => clay().add('cone', '#ff8f3c', [0, .3, 0], [.2, .75, .2], [3.14, 0, 0]).add('ball', '#6cba63', [0, .8, 0], [.06, .2, .06]).pair('ball', '#6cba63', [.1, .76, 0], [.05, .18, .05], [0, 0, -.5])],
  fish: ['생선', () => clay().add('ball', '#6fb7e6', [0, .35, 0], [.42, .24, .14]).add('cone', '#6fb7e6', [-.5, .35, 0], [.2, .3, .08], [0, 0, -1.57]).pair('lo', INK, [.24, .4, .12], .035).add('ball', '#cfeaf7', [.02, .24, 0], [.28, .12, .13])],
  acorn: ['도토리', () => clay().add('ball', '#d9924c', [0, .3, 0], [.24, .32, .24]).add('dome', '#8a5a34', [0, .42, 0], [.29, .22, .29]).add('cyl', '#8a5a34', [0, .68, 0], [.03, .12, .03])],
  soup: ['따뜻한 우유', () => clay().add('taper', '#ff8f8a', [0, .28, 0], [.32, .5, .32], [3.14, 0, 0]).add('cyl', '#fffaf0', [0, .5, 0], [.27, .06, .27]).add('ring', '#ff8f8a', [.33, .3, 0], [.13, .15, .13]).add(SHAPES.heart, '#fff', [0, .3, .28], .1)],
  jelly: ['별 젤리', () => clay().add(SHAPES.star, '#ffd24a', [0, .4, 0], [.42, .42, .8])],
};
export const snackMesh = k => mesh(geoCache['s' + k] ??= finely(() => SNACKS[k][1](), 1.6).build(), MAT.soft);
export { mesh, prim };
