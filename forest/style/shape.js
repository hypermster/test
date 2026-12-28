// 새 집·탈것·꾸러미 물건이 함께 쓰는 모양 도구
import * as THREE from '../vendor/three.module.min.js';
import { Clay, SHAPES, finely } from '../models.js';
export { THREE, SHAPES };
export const C = Math.cos, S = Math.sin, PI = Math.PI, TAU = PI * 2, X = PI / 2, INK = '#3a2a33', GOLD = '#ffd24a';
export const make = (f, k = 1) => finely(() => { const b = new Clay(); f(b); return b.build(); }, k);
const A = new THREE.Color(), B = new THREE.Color();
export const mixc = (a, b, t) => '#' + A.set(a).lerp(B.set(b), Math.max(0, Math.min(1, t))).getHexString();
export const ring = (n, f, off = 0) => { for (let k = 0; k < n; k++) f(k / n * TAU + off, k); };
// 매끈한 겉면: at(u, v) → [x, y, z], u와 v는 0~1. 색은 하나 또는 (u, v) → 색. 안팎이 뒤집히면 flip
export function skin(b, at, nu, nv, col, { loop = false, flip = false, both = false } = {}) {
  const P = [], o = b.p.length / 3, W = nu + 1, V = (i, j) => P[j * W + i], q = new THREE.Color();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(at(i / nu, j / nv));
  const sub = (p, r) => [p[0] - r[0], p[1] - r[1], p[2] - r[2]], f0 = flip ? -1 : 1;
  for (const side of both ? [1, -1] : [1]) { const f = f0 * side, o = b.p.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const l = loop && i === 0 ? V(nu - 1, j) : V(Math.max(0, i - 1), j), r = loop && i === nu ? V(1, j) : V(Math.min(nu, i + 1), j), d = V(i, Math.max(0, j - 1)), t = V(i, Math.min(nv, j + 1)), a = sub(r, l), c = sub(t, d); let n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], L = Math.hypot(...n); if (L < 1e-9) { n = [0, 1, 0]; L = f; } const p = V(i, j);
      b.p.push(...p); b.n.push(n[0] / L * f, n[1] / L * f, n[2] / L * f); q.set(typeof col === 'function' ? col(i / nu, j / nv, side) : col); b.c.push(q.r, q.g, q.b);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * W + i, c = a + W; f > 0 ? b.i.push(a, a + 1, c, a + 1, c + 1, c) : b.i.push(a, c, a + 1, a + 1, c, c + 1); }
  } return b;
}
// 돌려 만든 둥근 모양: 옆모습 점들 [반지름, 높이]를 매끈하게 잇는다. 앞뒤 납작하게 zs, 반지름 물결 wave(각도, v)
export function turn(b, pts, col, { x = 0, y = 0, z = 0, xs = 1, zs = 1, nu = 40, nv = 18, wave = null, both = false } = {}) {
  const K = new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))), q = new THREE.Vector2();
  return skin(b, (u, v) => { K.getPoint(v, q); const a = -u * TAU, r = Math.max(0, q.x) * (wave ? wave(a, v) : 1); return [x + S(a) * r * xs, y + q.y, z + C(a) * r * zs]; }, nu, nv, typeof col === 'function' ? (u, v) => col(-u * TAU, v) : col, { loop: true, flip: true, both });
}
// 겉면 위의 자리와 바깥 방향으로 납작한 것을 붙인다
const Q = new THREE.Quaternion(), E = new THREE.Euler(), Z = new THREE.Vector3(0, 0, 1), N = new THREE.Vector3();
export const face = (nx, ny, nz) => { N.set(nx, ny, nz).normalize(); E.setFromQuaternion(Q.setFromUnitVectors(Z, N)); return [E.x, E.y, E.z]; };
export const stuck = (b, g, col, p, n, s) => b.add(g, col, p, s, face(...n));
// 돌려 만든 겉면 위의 한 점: (각도, 높이 0~1) → [자리, 바깥 방향]. turn과 같은 옆모습과 크기를 준다
export function onTurn(pts, { xs = 1, zs = 1 } = {}) {
  const K = new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))), a0 = new THREE.Vector2(), a1 = new THREE.Vector2();
  return (a, v) => { K.getPoint(v, a0); K.getPoint(Math.min(1, v + .01), a1); const dx = a1.x - a0.x, dy = a1.y - a0.y, L = Math.hypot(dx, dy) || 1; return [[S(a) * a0.x * xs, a0.y, C(a) * a0.x * zs], [S(a) * dy / L / xs, -dx / L, C(a) * dy / L / zs]]; };
}
