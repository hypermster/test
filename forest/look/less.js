// 그림자와 먼 물건은 성긴 모양으로 그린다. 점은 그대로 두고 세모만 한 줄 건너 하나씩 이어서, 가까이서 보는 모습은 조금도 달라지지 않는다.
import * as THREE from '../vendor/three.module.min.js';

const step = (n, k) => { const L = []; for (let i = 0; i < n; i += k) L.push(i); L.push(n); return L; };
// 가로 w칸 세로 h칸 그물. 세모 두 개의 차례는 three.js와 같다. top·end = 맨 위(아래) 줄이 한 점으로 모이는가
function net(w, h, kw, kh, put) { const X = step(w, kw), Y = step(h, kh); for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < X.length - 1; i++) put(X[i], X[i + 1], Y[j], Y[j + 1], j === 0, j === Y.length - 2); }
const ball = (w, h, kw, kh, top, end) => { const I = [], W = w + 1; net(w, h, kw, kh, (x0, x1, y0, y1, a, z) => { const p = y0 * W + x1, q = y0 * W + x0, r = y1 * W + x0, s = y1 * W + x1; if (!a || !top) I.push(p, q, s); if (!z || !end) I.push(q, r, s); }); return I; };
const torus = (w, h, kw, kh) => { const I = [], W = w + 1; net(w, h, kw, kh, (x0, x1, y0, y1) => { const a = W * y1 + x0, b = W * y0 + x0, c = W * y0 + x1, d = W * y1 + x1; I.push(a, b, d, b, c, d); }); return I; };
const tube = (w, h, kw, r0, r1, open) => {
  const I = [], W = w + 1; for (const [x0, x1] of step(w, kw).slice(0, -1).map((x, i, L) => [x, L[i + 1] ?? w])) for (let y = 0; y < h; y++) { const a = y * W + x0, b = (y + 1) * W + x0, c = (y + 1) * W + x1, d = y * W + x1; if (r0 > 0 || y !== 0) I.push(a, b, d); if (r1 > 0 || y !== h - 1) I.push(b, c, d); }
  let at = W * (h + 1); if (!open) for (const [r, up] of [[r0, 1], [r1, 0]]) if (r > 0) { const e = at + w; step(w, kw).slice(0, -1).forEach((x, i, L) => { const n = L[i + 1] ?? w; up ? I.push(e + x, e + n, at + x) : I.push(e + n, e + x, at + x); }); at = e + W; }
  return I;
};
// 모양 하나를 성기게: [차례, 겉이 안으로 들어가는 정도(반지름의 몇 배)]. 성기게 할 것이 없으면 null
const memo = {}, dent = (n, k) => 1 - Math.cos(Math.PI / (n / k));
export function weave(g, full) {
  const p = g.parameters, t = g.type; if (!p) return null; const half = (n, m) => !full && n >= m ? 2 : 1; let key, f;
  if (t === 'SphereGeometry') { const w = p.widthSegments, h = p.heightSegments, a = half(w, 12), b = half(h, 8), top = !(p.thetaStart > 0), end = !(Math.min(p.thetaStart + p.thetaLength, Math.PI) < Math.PI); if (a * b === 1 && !full) return null; key = ['s', w, h, a, b, top, end].join(); f = () => [ball(w, h, a, b, top, end), Math.max(a > 1 ? dent(w, 2) : 0, b > 1 ? dent(h * 2 * Math.PI / (p.thetaLength || Math.PI), 2) : 0)]; }
  else if (t === 'CylinderGeometry' || t === 'ConeGeometry') { const w = p.radialSegments, h = p.heightSegments, a = half(w, 12), r0 = t === 'ConeGeometry' ? 0 : p.radiusTop, r1 = t === 'ConeGeometry' ? p.radius : p.radiusBottom, o = !!p.openEnded; if (a === 1 && !full) return null; key = ['c', w, h, a, r0 > 0, r1 > 0, o].join(); f = () => [tube(w, h, a, r0, r1, o), dent(w, 2)]; }
  else if (t === 'TorusGeometry') { const w = p.tubularSegments, h = p.radialSegments, a = half(w, 16), b = half(h, 8); if (a * b === 1 && !full) return null; key = ['t', w, h, a, b].join(); f = () => [torus(w, h, a, b), Math.max(a > 1 ? dent(w * 6.2832 / p.arc, 2) : 0, b > 1 ? dent(h, 2) * p.tube / p.radius : 0)]; }
  else if (t === 'Limb') { const { w, h } = p, a = half(w, 10), b = half(h, 12); if (a * b === 1 && !full) return null; key = ['l', w, h, a, b].join(); f = () => { const I = [], W = w + 1; net(w, h, a, b, (x0, x1, y0, y1) => { const q = y0 * W + x0, r = y1 * W + x0; I.push(q, y0 * W + x1, r, y0 * W + x1, y1 * W + x1, r); }); return [I, dent(w, 2) + .1]; }; }
  else return null;
  return memo[key + !!full] ??= f();
}

const split = new Map(), S = new THREE.Vector3();
// 덩어리 g의 세모 차례 뒤에 성긴 차례를 이어 붙인다: [성긴 차례의 처음, 개수, 들어간 정도]
function add(g) {
  if (g.userData.thin) return g.userData.thin; const L = g.userData.less, hi = g.index; if (!L || L.n !== hi.count || g.userData.core || g.drawRange.count !== Infinity) return null;
  const out = []; for (let i = 0; i < L.length; i += 2) { const b = L[i], q = L[i + 1]; if (typeof q === 'number') for (let k = 0; k < q; k++) out.push(b + k); else if (q.fan) for (let k = 1; k < q.fan - 1; k++) out.push(b, b + k, b + k + 1); else for (let k = 0; k < q.length; k++) out.push(b + q[k]); }
  /* 잔 조각이 많아 거의 줄지 않는 것은 가까운 점끼리 모은다 (그림자에만 쓴다) */
  let I = out, e = L.e; if (out.length > hi.count * .5) { const q = gather(g, Math.max(.05, g.boundingSphere.radius * .07)); if (q.length < out.length) { I = q; e = 1e9; } } if (I.length > hi.count * .7) return null; const n = hi.count, all = new (g.attributes.position.count > 65535 ? Uint32Array : Uint16Array)(n + I.length); all.set(hi.array); all.set(I, n); g.dispose(); split.set(g, hi); g.setIndex(new THREE.BufferAttribute(all, 1)); g.setDrawRange(0, n); return g.userData.thin = [n, I.length, e];
}
function gather(g, cell) {
  const p = g.attributes.position.array, I = g.index.array, n = p.length / 3, m = new Map(), to = new Uint32Array(n), out = [], R = Math.round;
  for (let v = 0; v < n; v++) { const a = v * 3, q = (R(p[a] / cell) + 4096) * 67108864 + (R(p[a + 1] / cell) + 4096) * 8192 + R(p[a + 2] / cell) + 4096, h = m.get(q); if (h === undefined) { m.set(q, v); to[v] = v; } else to[v] = h; }
  for (let i = 0; i < I.length; i += 3) { const a = to[I[i]], b = to[I[i + 1]], c = to[I[i + 2]]; if (a !== b && b !== c && a !== c) out.push(a, b, c); } return out;
}
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
// 이 묶음 안의 큰 덩어리들이 그림자와 멀리서는 성긴 모양을 쓰게 한다
export function lighten(root, screen) {
  root.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh || own(o, 'onBeforeShadow')) return; const g = o.geometry; if (!g.index || g.index.count < 900 || !g.userData.less) return; const T = add(g); if (!T) return; const [n, l, e] = T;
    o.onBeforeShadow = () => g.setDrawRange(n, l); o.onAfterShadow = () => g.setDrawRange(0, n); if (own(o, 'onBeforeRender')) return;
    o.onBeforeRender = (r, s, cam) => { if (!cam.isPerspectiveCamera) return; const b = o.isInstancedMesh ? o.boundingSphere : g.boundingSphere; if (!b) return; const m = o.matrixWorld, k = o.isInstancedMesh ? o.userData.big ??= bigOf(o) : 1, w = m.getMaxScaleOnAxis(), d = S.copy(b.center).applyMatrix4(m).distanceTo(cam.getWorldPosition(P)) - b.radius * w; if (d > 0 && e * k * w * screen() / (2 * Math.tan(cam.fov * .008727) * d) < .7) g.setDrawRange(n, l); };
    o.onAfterRender = () => g.setDrawRange(0, n);
  });
}
const P = new THREE.Vector3(), M = new THREE.Matrix4(), bigOf = o => { let k = 0; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); k = Math.max(k, M.getMaxScaleOnAxis()); } return k || 1; };
// 떠날 때: 이어 붙인 차례를 떼어, 마을에서 같은 모양을 다시 쓸 수 있게 한다
export function restore() { for (const [g, hi] of split) { g.dispose(); g.setIndex(hi); g.setDrawRange(0, Infinity); delete g.userData.thin; } split.clear(); }
