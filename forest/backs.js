// 등에 다는 것들: 날개 여덟 가지, 꾸러미 날개 네 가지, 등에 메는 것 네 가지. 날개는 오른쪽 한 장만 만들고 왼쪽은 거울처럼 뒤집는다.
import * as THREE from './vendor/three.module.min.js';
import { Clay, SHAPES, finely } from './models.js';
import { up, dn, GOLD, TAU } from './shop/base.js';
import { WEAR, it } from './wear.js';
import { MORE } from './wings.js';
const { sin, cos, PI, abs, min, max, hypot, sqrt } = Math, RB = ['#ff7f7a', '#ffb04d', '#ffe27a', '#8fd68a', '#7fc8f0', '#b79af0'];
const C = c => new THREE.Color(c), mix = (a, b, k) => a.clone().lerp(b, min(1, max(0, k))), soft = (a, b, x) => { const k = min(1, max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/* 꽃잎처럼 도톰한 조각: (x, y)에서 a 쪽으로 L만큼. p = 가장 넓은 자리, curl = 휘어짐, col(u, v) = 자리마다의 색 */
function petal(b, { x = 0, y = 0, z = 0, a = 0, L, W, p = .55, e = .8, curl = 0, t = .02, N = 16, M = 10, col }) {
  const q = Math.log(.5) / Math.log(p);
  for (const f of [1, -1]) {
    const P = [], I = [], K = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const u = i / N, v = j / M * 2 - 1, w = max(0, sin(PI * u ** q)) ** e, s = L * u, d = W * w * v + curl * L * u * u; P.push(x + s * cos(a) - d * sin(a), y + s * sin(a) + d * cos(a), z + f * t * sqrt(max(0, 1 - v * v)) * sqrt(w)); K.push(col(u, v)); }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const o = i * (M + 1) + j, r = o + M + 1; if (f > 0) I.push(o, r, o + 1, o + 1, r, r + 1); else I.push(o, o + 1, r, o + 1, r + 1, r); }
    lay(b, P, I, K);
  }
  return b;
}
function lay(b, P, I, K) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const n = g.attributes.normal.array, o = b.p.length / 3; b.p.push(...P); b.n.push(...n); for (const c of K) b.c.push(c.r, c.g, c.b); for (const i of I) b.i.push(o + i); }
const vein = (b, c, pts, r = .009) => b.limb(c, pts.map(([x, y, z = 0], i) => [x, y, z, r * (1 - i / pts.length * .5)]), 10, 6);
const ray = (a, L, x = 0, y = 0) => [x + cos(a) * L, y + sin(a) * L];

/* ---------- 날개: fn(만들기, 색, 밝은 색, 어두운 색) ---------- */
export const WINGY = {};
const wing = (lv, id, name, price, fn, cols, o = {}) => { it('back', lv, id, name, price, fn, cols); WINGY[id] = { back: .4, twist: .3, z: -.05, ...o }; };
wing(1, 'leafy', '나뭇잎 날개', 45, (b, c, h, d) => {
  const A = C(d), B = C(c), D = C(h), leaf = (x, y, a, L, W, curl) => { petal(b, { x, y, a, L, W, p: .42, e: .75, curl, t: .013, col: (u, v) => mix(mix(A, B, soft(0, .45, u)), D, .75 * soft(.45, 1, abs(v)) + .25 * u) }); const S = u => { const s = L * u, q = curl * L * u * u; return [x + s * cos(a) - q * sin(a), y + s * sin(a) + q * cos(a)]; }; const V = up(c, .72); vein(b, V, [.02, .3, .6, .92].map(S), .02); for (const u of [.22, .4, .58, .74]) for (const k of [1, -1]) { const p = S(u), w = W * (1.05 - u) * .95; vein(b, V, [p, [p[0] + cos(a + k * .75) * w * .5, p[1] + sin(a + k * .75) * w * .5], [p[0] + cos(a + k * .62) * w, p[1] + sin(a + k * .62) * w]], .0175); } };
  leaf(.02, .04, .92, .72, .2, -.12); leaf(.02, -.02, .12, .6, .165, .1); leaf(.02, -.08, -.72, .44, .13, .12);
}, ['#6cc065', '#f39a4a', '#ff9fc4', '#e8c84a', '#5fb8c8']);
wing(2, 'fairy', '요정 날개', 60, (b, c, h) => {
  const W0 = C('#ffffff'), B = C(c), D = C(h), lobe = (x, y, a, L, W, curl, p) => { petal(b, { x, y, a, L, W, p, e: .7, curl, t: .014, N: 20, M: 14, col: (u, v) => { const r = max(soft(.72, .95, abs(v)), soft(.86, .97, u)); return mix(mix(mix(W0, D, soft(0, .35, u)), B, .75 * soft(.3, .95, u)), W0, r * .85); } }); const S = (u, k) => { const s = L * u, q = curl * L * u * u + k * W * sin(PI * u ** .8) * .9; return [x + s * cos(a) - q * sin(a), y + s * sin(a) + q * cos(a)]; }; for (const k of [-.5, 0, .5]) vein(b, '#ffffff', [.05, .3, .6, .86].map(u => S(u, k)), .008); for (const [u, k, r] of [[.72, .28, .03], [.78, -.25, .024], [.9, 0, .02]]) { const q = S(u, k); b.add('lo', '#fff', [q[0], q[1], 0], [r, r, .02]); } };
  lobe(.02, .04, .88, .8, .23, -.1, .62); lobe(.02, -.04, -.5, .58, .17, .12, .62);
}, ['#ff9fc8', '#8fe0c0', '#b79af0', '#8fcff5', '#ffd76a']);
wing(3, 'hearty', '하트 날개', 70, (b, c, h, d) => {
  for (const [x, y, r, a] of [[.26, .2, .31, -.72], [.2, -.15, .2, -1.8]]) b.add(SHAPES.heart, d, [x, y, 0], [r, r, .07], [0, 0, a]).add(SHAPES.heart, c, [x, y, 0], [r * .88, r * .88, .1], [0, 0, a]).add(SHAPES.heart, h, [x, y, 0], [r * .55, r * .55, .13], [0, 0, a]);
  for (const s of [1, -1]) b.add('bit', '#fff', [.2, .375, s * .04], [.05, .028, .012], [0, 0, .5]).add('bit', '#fff', [.225, -.05, s * .04], [.03, .018, .012], [0, 0, .5]);
}, ['#ff7fa6', '#f0503f', '#b79af0', '#ffc247', '#7fc8f0']);
const plume = (b, L, tip) => L.forEach(([x, y, a, l, w, z, A, B]) => petal(b, { x, y, z, a, L: l, W: w, p: .66, e: .5, curl: -.1, t: .028, N: 9, M: 6, col: (u, v) => mix(mix(A, B, soft(.1, .9, u)), tip, .55 * soft(.6, 1, abs(v))) }));
wing(4, 'angel', '천사 날개', 120, (b, c, h, d) => {
  const W0 = C('#ffffff'), A = mix(C(c), C('#cdbfe0'), .2), B = mix(C(c), W0, .45), L = [];
  for (let k = 0; k < 8; k++) { const t = k / 7; L.push([.12 + .13 * (1 - t), .14 - .12 * t, 1.05 - t * 2, .56 - .24 * t * t, .075, 0, A, B]); }
  for (let k = 0; k < 6; k++) { const t = k / 5; L.push([.1 + .1 * (1 - t), .14 - .1 * t, 1.1 - t * 1.85, .37 - .13 * t, .072, 0, A, B]); }
  plume(b, L.slice(0, 8), W0); for (const s of [.024, -.024]) plume(b, L.slice(8).map(q => [...q.slice(0, 5), s, q[6], q[7]]), W0);
  for (const [x, y, r] of [[.05, .02, .075], [.12, .1, .085], [.2, .19, .08], [.265, .285, .066], [.12, .01, .06], [.21, .1, .06]]) b.add('ball', '#' + mix(C(c), W0, .6).getHexString(), [x, y, 0], [r, r, .058]);
}, ['#ffffff', '#ffc1dc', '#bfe3ff', '#ffe9a0', '#cdb8f5'], { back: .36 });
wing(5, 'dfly', '잠자리 날개', 75, (b, c, h, d) => {
  const W0 = C('#ffffff'), B = C(c), long = (y, a, L, W, curl) => { const x = .02; petal(b, { x, y, a, L, W, p: .68, e: .55, curl, t: .01, N: 22, M: 10, col: (u, v) => { const q = abs(sin(u * 21 + v * 2.4) * cos(v * 5 + u * 3)); return mix(mix(W0, B, .35 + .4 * u), W0, .55 * soft(.72, .95, q) + soft(.82, 1, abs(v)) * .4); } }); const S = (u, k) => { const s = L * u, q = curl * L * u * u + k * W * sin(PI * u ** 1.75) ** .55; return [x + s * cos(a) - q * sin(a), y + s * sin(a) + q * cos(a)]; }; vein(b, d, [.03, .25, .5, .75, .97].map(u => S(u, .98)), .012); vein(b, d, [.03, .3, .6, .9].map(u => S(u, .1)), .008); const e = S(.86, .72); b.add('lo', d, [e[0], e[1], 0], [.05, .026, .018], [0, 0, a]); };
  long(.05, .52, .78, .1, -.08); long(-.03, -.1, .74, .105, .02); 
}, ['#8fd0f5', '#ffa8c8', '#a8e6a0', '#c8b0ff', '#ffd76a'], { back: .3 });
wing(6, 'dragon', '아기 용 날개', 140, (b, c, h, d) => {
  const R = [.02, .02], T = [ray(1.02, .7), ray(.46, .76), ray(-.1, .66), ray(-.72, .46)], A = mix(C(h), C(c), .35), D = C(d), W0 = C('#fff6e0'), J = [.2, .3];
  const root = i => i ? [J[0] * .5, J[1] * .55] : J, N = 9, M = 12;
  for (let i = 0; i < 3; i++) for (const f of [1, -1]) { const P = [], I = [], K = []; for (let q = 0; q <= N; q++) for (let j = 0; j <= M; j++) { const r = q / N, v = j / M, o = [T[i][0] + (T[i + 1][0] - T[i][0]) * v, T[i][1] + (T[i + 1][1] - T[i][1]) * v], k = 1 - .2 * sin(PI * v) * r, O = [R[0] + (J[0] * .6 - R[0]) * (1 - v) * (i ? 0 : 1), R[1] + (J[1] * .6 - R[1]) * (1 - v) * (i ? 0 : 1)]; P.push(O[0] + (o[0] - O[0]) * r * k, O[1] + (o[1] - O[1]) * r * k, .05 * sin(PI * v) * r + f * .006); K.push(mix(mix(D, A, soft(0, .75, r)), W0, .35 * soft(.7, 1, r) * sin(PI * v))); }
    for (let q = 0; q < N; q++) for (let j = 0; j < M; j++) { const o = q * (M + 1) + j, r = o + M + 1; if (f > 0) I.push(o, o + 1, r, o + 1, r + 1, r); else I.push(o, r, o + 1, o + 1, r, r + 1); } lay(b, P, I, K); }
  b.limb(c, [[0, 0, 0, .05], [.1, .14, 0, .045], [J[0], J[1], 0, .042], [T[0][0], T[0][1], 0, .02]], 16, 10); for (let i = 1; i < 4; i++) b.limb(c, [[R[0], R[1], 0, .03], [T[i][0] * .5, T[i][1] * .5 + .03, 0, .024], [T[i][0], T[i][1], 0, .014]], 12, 8);
  for (let i = 0; i < 4; i++) b.add('ball', '#fff6e0', [T[i][0] * 1.01, T[i][1] * 1.01, 0], [.024, .024, .02]); b.add('cone', '#fff6e0', [J[0] - .035, J[1] + .075, 0], [.034, .11, .034], [0, 0, .35]).add('ball', c, [J[0], J[1], 0], .054);
}, ['#7ccf7a', '#a98be8', '#ff837d', '#5fb8e8', '#4d5f96'], { back: .34 });
wing(8, 'icy', '눈꽃 날개', 110, (b, c, h, d) => {
  const W0 = C('#ffffff'), A = C(d), B = C(c); for (const [a, L, w, z] of [[1.12, .66, .062, 0], [.76, .78, .075, .01], [.36, .7, .068, -.01], [-.06, .58, .062, .01], [-.5, .47, .055, 0], [-.92, .34, .045, 0]]) petal(b, { x: .03, y: .02, z, a, L, W: w, p: .72, e: 1, t: .034, N: 7, M: 4, col: (u, v) => mix(mix(A, B, soft(0, .6, u)), W0, .5 * soft(.55, 1, u) + (v > .1 ? .28 : 0)) });
  for (const [a, L, r] of [[.94, .73, .05], [.56, .8, .06], [.15, .7, .05], [-.28, .55, .042]]) b.add(SHAPES.snow, '#ffffff', [...ray(a, L), 0], [r, r, .05]); b.add('ball', '#ffffff', [.05, .02, 0], [.07, .07, .05]);
}, ['#8fd0f5', '#c0a8ff', '#ffa8c8', '#8fe0d0'], { back: .32 });
wing(10, 'rainy', '무지개 날개', 160, b => {
  RB.forEach((q, k) => { const r = .5 - k * .055; b.limb(q, [0, .25, .5, .75, 1].map(u => { const a = PI * (1.02 - u * .86); return [.36 + cos(a) * r * .72 + .0, -.06 + sin(a) * r * 1.12, 0, .031, .034]; }), 20, 8); });
  for (const s of [0]) for (const [x, y, r] of [[.6, .06, .1], [.68, .13, .085], [.52, .02, .085], [.7, .02, .08], [.6, -.03, .08]]) b.add('ball', '#ffffff', [x, y, s], [r, r * .9, .085]);
  b.add(SHAPES.star, GOLD, [.42, -.2, 0], [.1, .1, .06], [0, 0, .2]).add('stem', '#ffffff', [.47, -.09, 0], [.007, .16, .007], [0, 0, -.3]);
}, ['#ffffff'], { back: .3 });

/* ---------- 꾸러미에만 들어 있는 날개 넷 ---------- */
const only = (pack, id, name, fn, cols, o) => { wing(1, id, name, 0, fn, cols, o); WEAR.back[id].pack = pack; };
only('castle', 'royal', '여왕님 날개', (b, c, h, d) => {
  const W0 = C('#ffffff'), G = C(GOLD), A = mix(C(d), C(c), .55), B = mix(C(c), W0, .5), quill = (x, y, z, a, L, W, g) => petal(b, { x, y, z, a, L, W, p: .68, e: .48, curl: -.16, t: .028, N: 13, M: 6, col: (u, v) => mix(mix(mix(A, B, soft(.05, .7, u)), W0, .5 * soft(.55, 1, abs(v))), G, g * soft(.8, .9, u)) });
  for (let k = 0; k < 9; k++) { const t = k / 8; quill(.13 + .14 * (1 - t), .17 - .17 * t, 0, 1.12 - t * 2.15, .68 - .34 * t * t, .078, .95); }
  for (const s of [.026, -.026]) for (let k = 0; k < 6; k++) { const t = k / 5; quill(.1 + .12 * (1 - t), .16 - .14 * t, s, 1.16 - t * 1.9, .4 - .15 * t, .07, 0); }
  b.limb(GOLD, [[-.01, -.07, 0, .034], [.06, .08, 0, .04], [.17, .22, 0, .038], [.3, .36, 0, .028], [.37, .5, 0, .016], [.33, .57, 0, .012], [.29, .53, 0, .01]], 34, 9);
  for (const s of [1, -1]) { for (const [x, y, r] of [[.09, .12, .026], [.24, .295, .026], [.31, .385, .021], [.345, .455, .016]]) b.add('mini', '#fffaf2', [x, y, s * .036], r); b.add(SHAPES.heart, GOLD, [.165, .2, s * .03], [.088, .088, .04], [0, 0, -.6]).add(SHAPES.heart, c === '#ffffff' ? '#ff6f91' : d, [.165, .2, s * .044], [.062, .062, .045], [0, 0, -.6]).add('bit', '#ffffff', [.15, .225, s * .07], [.014, .01, .006]); }
}, ['#ffb3d1', '#ffffff', '#cdb8f5', '#b5dcfa', '#ffe08a'], { back: .34 });
only('candy', 'floss', '달콤 사탕 날개', (b, c, h, d) => {
  const W0 = C('#ffffff'), A = C(c), D = C(d), K = C(c === '#8fd3f5' ? '#ffb3d6' : '#a9e0f7'), lobe = (x, y, a, L, W, curl, p, n) => {
    petal(b, { x, y, a, L, W, p, e: .6, curl, t: .05, N: 40, M: 12, col: (u, v) => { const q = sin(u * n + v * v * 2), w = soft(-.4, .4, q); return mix(mix(mix(D, A, soft(0, .3, u)), K, .75 * soft(.45, 1, u)), W0, w * .86 + (1 - w) * .12); } });
    const E = (u, f) => { const s = L * u, q = curl * L * u * u + f * W * max(0, sin(PI * u ** (Math.log(.5) / Math.log(p)))) ** .6; return [x + s * cos(a) - q * sin(a), y + s * sin(a) + q * cos(a)]; };
    for (const f of [1, -1]) for (let u = .16, i = 0; u < .985; u += .056 / L, i++) { const [X, Y] = E(u, f), r = .037 + .011 * sin(u * PI) + (i % 2) * .005; b.add('bit', i % 2 ? '#fffaf4' : '#fff0f4', [X, Y, 0], [r, r, r * 1.35]); } const [X, Y] = E(1, 0); b.add('mini', '#fffaf4', [X, Y, 0], [.04, .04, .05]); return u => E(u, 0); };
  const U = lobe(.03, .04, .84, .74, .23, -.1, .64, 30), V = lobe(.03, -.05, -.46, .54, .17, .1, .62, 24), Q = ['#ff6f91', '#ffd24a', '#7ccf7a', '#8f97ea'];
  for (const s of [1, -1]) { [[U(.8), .05], [V(.78), .042]].forEach(([[x, y], r], i) => b.add('mid', i ? '#ffd24a' : '#ff6f91', [x, y, s * .05], [r, r, .03]).add('bit', '#ffffff', [x - r * .3, y + r * .35, s * .078], [r * .3, r * .2, .006]));
    [[U(.3), .5], [U(.45), 2.1], [U(.6), 1.1], [V(.35), 2.6], [V(.55), .9]].forEach(([[x, y], a], i) => b.add('lo', Q[i % 4], [x, y + (i % 2 - .5) * .09, s * .052], [.028, .011, .011], [0, 0, a]));
    b.add('cyl', '#ffffff', [.055, .01, s * .066], [.105, .03, .105], [PI / 2, 0, 0]); b.limb('#ff6f91', Array.from({ length: 13 }, (_, k) => { const a = k * 1.05, r = .09 * (1 - k / 13.5); return [.055 + cos(a) * r, .01 + sin(a) * r, s * .082, .013]; }), 40, 5); }
}, ['#ff9fc8', '#8fd3f5', '#ffc266', '#b99cf2', '#8fdcb4'], { back: .32 });
only('sea', 'mermaid', '인어 날개', (b, c, h, d) => {
  const W0 = C('#ffffff'), A = C(d), B = C(c), D = C(c === '#b79af0' ? '#8fe3e0' : '#c9b2f7'), fin = (x, y, a, L, W, curl) => {
    petal(b, { x, y, a, L, W, p: .74, e: .62, curl, t: .013, N: 24, M: 14, col: (u, v) => { const g = .5 + .5 * cos(v * PI * 4), e = soft(.84, .98, u + .06 * abs(cos(v * PI * 2))); return mix(mix(mix(mix(A, B, soft(0, .42, u)), D, soft(.4, .95, u)), W0, .22 * g), W0, .8 * e); } });
    for (const k of [-.55, 0, .55]) { const S = u => { const s = L * u, q = curl * L * u * u + k * W * sin(PI * u ** 2.3) ** .62; return [x + s * cos(a) - q * sin(a), y + s * sin(a) + q * cos(a)]; }; vein(b, h, [.04, .25, .5, .72, .88].map(S), .011); } const s = L * 1.0, q = curl * L; b.add('mini', '#fffaf6', [x + s * cos(a) - q * sin(a), y + s * sin(a) + q * cos(a), 0], .03); };
  fin(.02, .04, 1.06, .78, .15, -.14); fin(.02, .02, .46, .84, .165, -.1); fin(.02, -.02, -.16, .7, .15, .02); fin(.02, -.05, -.8, .5, .115, .12);
  for (const s of [1, -1]) { for (let k = 0; k < 7; k++) { const a = -.95 + k * .32; b.add('ball', k % 2 ? '#fff3ea' : '#ffd3dc', [.045 + cos(a) * .055, .01 + sin(a) * .06, s * .02], [.075, .024, .034], [0, 0, a]); } b.add('mini', '#ffffff', [-.005, .01, s * .05], .032); }
}, ['#6fd0dd', '#ff9fc4', '#b79af0', '#7fdcb4', '#7fb0f5'], { back: .32 });
only('star', 'galaxy', '은하수 날개', (b, c, h, d) => {
  const W0 = C('#ffffff'), A = C(c), N0 = mix(C('#2c2a66'), A, .22), K = C(c === '#ff9fd0' ? '#8fb8ff' : '#ff9fd0'), lobe = (x, y, a, L, W, curl, p) => {
    petal(b, { x, y, a, L, W, p, e: .66, curl, t: .016, N: 26, M: 16, col: (u, v) => { const m = .5 + .5 * sin(u * 7 + v * 2.6 + a * 3), q = mix(mix(N0, A, .82 * soft(.1, .85, u) * (.55 + .45 * m)), K, .5 * soft(.55, 1, m) * soft(.15, .6, u) * (1 - soft(.7, 1, abs(v)))); return mix(q, W0, .3 * soft(.75, 1, u)); } });
    const E = f => [0, .08, .2, .35, .5, .65, .8, .92, 1].map(u => { const s = L * u, q = curl * L * u * u + f * W * max(0, sin(PI * u ** (Math.log(.5) / Math.log(p)))) ** .66; return [x + s * cos(a) - q * sin(a), y + s * sin(a) + q * cos(a), 0, .011]; }); for (const f of [1, -1]) b.limb(GOLD, E(f), 40, 7); return (u, k) => { const s = L * u, q = curl * L * u * u + k * W; return [x + s * cos(a) - q * sin(a), y + s * sin(a) + q * cos(a)]; }; };
  const U = lobe(.02, .04, .82, .84, .235, -.12, .64), V = lobe(.02, -.04, -.5, .62, .18, .14, .62);
  for (const s of [1, -1]) { for (const [f, u, k, r] of [[U, .82, .3, .05], [U, .5, -.5, .034], [U, .36, .3, .026], [U, .92, -.12, .026], [V, .82, -.2, .042], [V, .45, .35, .028]]) b.add(SHAPES.star, '#ffe27a', [...f(u, k), s * .017], [r, r, .022], [0, 0, u * 5]); for (const [f, u, k] of [[U, .3, -.2], [U, .62, .55], [U, .7, -.3], [U, .56, .1], [V, .3, -.2], [V, .6, .5], [V, .66, -.55]]) b.add('bit', '#ffffff', [...f(u, k), s * .017], [.012, .012, .008]);
    const [x, y] = U(.68, .02); b.add('mid', '#ffc98a', [x, y, s * .02], [.062, .062, .03]).add('ring', '#fff0c4', [x, y, s * .034], [.092, .03, .03], [0, 0, .5]); }
  b.add(SHAPES.star, GOLD, [.05, .01, 0], [.085, .085, .1], [0, 0, .2]);
}, ['#8f97ea', '#ff9fd0', '#6fc3f0', '#b07fe8', '#6fd0b8'], { back: .34 });

/* ---------- 등에 메는 것: 몸 크기 그대로의 자리에 만든다. 등은 -z 쪽 ---------- */
export const PACKY = {};
const pack = (lv, id, name, price, fn, cols, o = {}) => { it('back', lv, id, name, price, fn, cols); PACKY[id] = o; };
const straps = (b, c) => { for (const s of [1, -1]) b.limb(c, [[s * .1, .79, -.17, .022, .014], [s * .125, .855, -.06, .022, .014], [s * .13, .815, .07, .022, .014], [s * .135, .72, .135, .022, .014], [s * .165, .62, .1, .022, .014], [s * .17, .57, -.06, .022, .014]], 20, 8); };
pack(2, 'shell', '거북이 등딱지', 50, (b, c, h, d) => {
  straps(b, dn(c, .7)); b.add('ball', '#ffe9b8', [0, .62, -.2], [.285, .315, .07], [.06, 0, 0]).add('ball', c, [0, .625, -.225], [.25, .28, .165], [.06, 0, 0]);
  const on = (x, y, r) => { const u = x / .25, v = y / .28, k = sqrt(max(.01, 1 - u * u - v * v)), n = new THREE.Vector3(u / .25, v / .28, -k / .165).normalize(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)); b.add('hex', h, [x, .625 + y, -.225 - .165 * k], [r, .022, r], [e.x, e.y, e.z]); };
  on(0, 0, .078); for (let k = 0; k < 6; k++) on(sin(k * TAU / 6 + .52) * .152, cos(k * TAU / 6 + .52) * .17, .056);
}, ['#7cc668', '#5fb8e8', '#ff9fc4', '#c98a56', '#a98be8']);
pack(3, 'teddy', '곰돌이 가방', 60, (b, c, h, d) => {
  straps(b, d); const z = -.27, E = '#4a3a40', F = z - .1; b.add('ball', c, [0, .56, z + .02], [.17, .165, .12]).add('ball', h, [0, .55, z - .06], [.115, .11, .062]).add('ball', c, [0, .8, z], [.185, .16, .135]); for (const s of [1, -1]) b.add('ball', c, [s * .135, .935, z + .01], [.062, .062, .04]).add('ball', h, [s * .135, .935, z - .025], [.036, .036, .02]).add('ball', c, [s * .165, .61, z - .035], [.055, .085, .055], [0, 0, s * .5]).add('ball', c, [s * .095, .42, z - .05], [.068, .062, .085]).add('ball', h, [s * .095, .42, z - .125], [.036, .036, .016]).add('bit', E, [s * .068, .82, F - .024], [.017, .022, .012]).add('bit', '#ff9fb0', [s * .115, .775, F - .008], [.024, .016, .01]);
  b.add('ball', '#fff3e2', [0, .765, F - .008], [.062, .046, .036]).add('bit', E, [0, .782, F - .042], [.02, .014, .012]); for (const s of [1, -1]) b.add('lo', '#ff837d', [s * .05, .672, F + .005], [.046, .032, .022], [0, 0, s * .3]); b.add('bit', '#e0605a', [0, .672, F - .014], .02);
}, ['#c98a56', '#ffb3cc', '#fffaf4', '#8a6a5a', '#9fb4c8']);
pack(4, 'loons', '풍선 다발', 55, (b, c) => { straps(b, '#ffffff'); b.add('ball', '#ffffff', [0, .72, -.17], [.05, .05, .035]).add(SHAPES.heart, '#ff7fa6', [0, .72, -.205], [.045, .045, .03], [0, PI, 0]); }, ['#ffffff'], { fly: 'loons' });
pack(7, 'rocket', '로켓 가방', 130, (b, c, h, d) => {
  straps(b, '#5a5f78'); for (const s of [1, -1]) { const x = s * .12, z = -.25; b.add('ball', '#f4f2fa', [x, .64, z], [.1, .2, .1]).add('ball', c, [x, .8, z], [.082, .115, .082]).add('ring', c, [x, .62, z], [.098, .098, .16], [PI / 2, 0, 0]).add('cyl', '#5a5f78', [x, .45, z], [.066, .07, .066]).add('cyl', '#8a90ac', [x, .415, z], [.08, .03, .08]).add('box', c, [s * .225, .53, z - .01], [.07, .13, .025], [0, 0, s * .5]).add('bit', '#fff', [x - .03, .72, z - .085], [.016, .05, .012]); }
  b.add('ball', '#8a90ac', [0, .64, -.21], [.07, .1, .06]).add(SHAPES.star, GOLD, [0, .65, -.285], [.075, .075, .04], [0, PI, 0]);
}, ['#ff837d', '#5fb8e8', '#ffc247', '#a98be8', '#7ccf7a'], { fly: 'fire' });

/* ---------- 모양 굽기: 그림처럼 보이게 은은한 그늘을 색에 넣어 둔다 ---------- */
const geos = {}, colOf = (id, i) => { const w = WEAR.back[id]; return w.cols[(i || 0) % w.cols.length]; };
export function shade(g) { const N = g.attributes.normal.array, K = g.attributes.color.array; for (let i = 0; i < K.length; i += 3) { const k = min(1.04, .7 + .22 * max(0, N[i + 1]) + .3 * abs(N[i + 2]) + .06 * N[i]); K[i] *= k; K[i + 1] *= k ** 1.18; K[i + 2] *= k ** 1.06; } return g; }
const form = (id, i) => { const w = WEAR.back[id], c = colOf(id, i), b = new Clay(); finely(() => w.fn(b, c, up(c, .4), dn(c)), 4); return shade(b.build()); };
function bend(g, w, s) { const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = w.back - w.twist * y * .8, c = cos(r), n = sin(r), a = N.getX(i), e = N.getZ(i); P.setXYZ(i, s * (x * c + z * n), y, w.z - x * n + z * c); N.setXYZ(i, s * (a * c + e * n), N.getY(i), e * c - a * n); } if (s < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } } return g; }
export const wingGeo = (id, i, s) => geos[`${id}${colOf(id, i)}${s}`] ??= bend(form(id, i), WINGY[id], s);
export const packGeo = (id, i) => geos[id + colOf(id, i)] ??= form(id, i);
/* 풍선과 불꽃은 따로 움직인다 */
export const loonGeo = k => geos['loon' + k] ??= shade(new Clay().add('ball', RB[k], [0, 1.02, 0], [.155, .185, .155]).add('cone', RB[k], [0, .825, 0], [.034, .045, .034]).add('bit', '#fff', [-.055, 1.1, -.125], [.03, .046, .018], [0, 0, -.4]).add('stem', '#ffffff', [0, .41, 0], [.0085, .82, .0085]).build());
export const fireGeo = () => geos.fire ??= (() => { const b = new Clay(); for (const s of [1, -1]) b.add('cone', '#ff9a3c', [s * .12, -.1, 0], [.058, .2, .058], [PI, 0, 0]).add('cone', '#ffe27a', [s * .12, -.065, 0], [.066 * .75, .13, .05], [PI, 0, 0]); return b.build(); })();
/* 옷장 그림: 뒤에서 본 모습 */
export function backThumb(id, i) { const M = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), g = new THREE.Group(), put = (q, f) => { const m = new THREE.Mesh(q, M); f?.(m); g.add(m); return m; }; if (WINGY[id]) { put(wingGeo(id, i, 1), m => m.position.x = .05); put(wingGeo(id, i, -1), m => m.position.x = -.05); } else { put(packGeo(id, i)); if (id === 'loons') [0, 4, 2, 5, 1].forEach((k, n) => put(loonGeo(k), m => { m.position.set(0, .74, -.17); m.rotation.set(-.16 - (n % 2) * .12, 0, (n - 2) * .33); })); if (id === 'rocket') put(fireGeo(), m => m.position.set(0, .4, -.25)); } g.rotation.y = PI - (WINGY[id] ? .2 : .45); return g; }

/* ---------- 몸에 달기 ---------- */
for (const id in WINGY) MORE[id] = ({ L, on, paint }) => { const M = paint({ vertexColors: true }); on(wingGeo(id, L.backC, 1), M, 'wingL'); on(wingGeo(id, L.backC, -1), M, 'wingR'); };
for (const id in PACKY) MORE[id] = ({ L, on, off, paint, B }) => {
  const M = paint({ vertexColors: true }, .03), run = () => abs(abs(B.wingL.rotation.y) - .22) > .17 ? 1 : 0; off(on(packGeo(id, L.backC), M, 'chest'), 0, 0, 0); let w = 0, t0 = 0;
  const step = () => { const t = performance.now() / 1000, d = min(.1, t - t0); t0 = t; w += ((run() ? 1 : 0) - w) * min(1, d * 6); return t; };
  if (id === 'loons') [0, 4, 2, 5, 1].forEach((k, n) => { const o = off(on(loonGeo(k), M, 'chest', q => { const t = n ? performance.now() / 1000 : step(); q.rotation.set(-.2 - (n % 2) * .13 - w * .45 + sin(t * 1.7 + n * 2) * .05, 0, (n - 2) * .33 + sin(t * 1.3 + n * 1.7) * .06); }), 0, .74, -.17); o.rotation.set(-.2, 0, (n - 2) * .33); });
  if (id === 'rocket') off(on(fireGeo(), M, 'chest', q => { const t = step(); q.scale.y = .55 + w * 1.1 + sin(t * 31) * .12 + sin(t * 47) * .08; }), 0, .4, -.25);
};
