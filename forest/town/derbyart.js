// 낚시 대회의 모양들: 통통배, 시상대, 컵 셋, 대회 안내판, 1등을 여러 번 하면 받는 물건
import * as THREE from '../vendor/three.module.min.js';
import { Clay, SHAPES, DECOS, finely } from '../models.js';
import { pondGeo } from './fish.js';
const { sin: S, cos: C, PI } = Math, TAU = PI * 2, X = PI / 2, INK = '#3a2a33', GOLD = '#ffd24a', WOOD = '#dca56c', WOOD1 = '#e8bb84', WOOD2 = '#a8703f', CREAM = '#fff8ee';
const ring = (n, f, o = 0) => { for (let k = 0; k < n; k++) f(k / n * TAU + o, k); }, make = (f, k = 1) => finely(() => { const b = new Clay(); f(b); return b.build(); }, k), memo = {}, once = (k, f) => memo[k] ??= f(), lathe = (P, n, a = 0, l = TAU) => new THREE.LatheGeometry(P.map(q => new THREE.Vector2(...q)), n, a, l);
// 이미 만든 모양을 옮기고 돌리고 줄여서 붙인다. 색을 주면 그 색으로 물들인다
const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), K = new THREE.Color();
function paste(b, g, pos, s = 1, rot = [0, 0, 0], tint = '', w = .8) { M.compose(new THREE.Vector3(...pos), Q.setFromEuler(E.set(...rot, 'YXZ')), new THREE.Vector3(s, s, s)); const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, o = b.p.length / 3; if (tint) K.set(tint); for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(M); b.p.push(V.x, V.y, V.z); V.fromBufferAttribute(n, i).applyQuaternion(Q); b.n.push(V.x, V.y, V.z); const l = tint ? w : 0; b.c.push(c.getX(i) * (1 - l) + K.r * l, c.getY(i) * (1 - l) + K.g * l, c.getZ(i) * (1 - l) + K.b * l); } for (let i = 0; i < g.index.count; i++) b.i.push(o + g.index.getX(i)); return b; }

/* ---------- 통통배: 나무통처럼 둥근 배. 속이 비어 있어 안에 쏙 들어간다 ---------- */
export const TUBF = .1, TUBR = 1.06;      // 바닥 높이, 반지름
const tub = (b, col, light) => {
  const out = [[.0001, -.2], [.72, -.2], [.8, -.16], [.95, .16], [1, .42], [.98, .56]], N = 18; for (let k = 0; k < N; k++) b.add(lathe(out, 3, k / N * TAU, TAU / N), k % 2 ? WOOD : WOOD1);
  b.add(lathe([[.98, .56], [.88, .56], [.86, .4], [.78, TUBF], [.0001, TUBF]], 40), '#b9824f');
  for (const [y, r] of [[.06, .915], [.36, 1]]) b.add(new THREE.TorusGeometry(r, .045, 8, 44), col, [0, y, 0], 1, [X, 0, 0]);
  const T = 12; for (let k = 0; k < T; k++) b.add(new THREE.TorusGeometry(.95, .115, 10, 7, TAU / T), k % 2 ? '#ffffff' : col, [0, .58, 0], 1, [X, 0, k / T * TAU]);      // 폭신한 테두리
  b.add('tube', '#ffffff', [-.86, 1.12, -.34], [.032, 1.1, .032]).add('mini', GOLD, [-.86, 1.7, -.34], .07); b.add('ball', light, [-.6, 1.5, -.34], [.2, .11, .04]).add('ball', light, [-.36, 1.55, -.34], [.09, .06, .035], [0, 0, .7]).add('ball', light, [-.36, 1.45, -.34], [.09, .06, .035], [0, 0, -.7]).add('bit', INK, [-.73, 1.53, -.3], .02).add('bit', INK, [-.73, 1.53, -.38], .02);
};
export const TUBC = [['#ff7f9f', '#ff9fb8'], ['#5fb8ea', '#8fd0f5'], ['#ffc23a', '#ffd97a'], ['#8a90ee', '#b3b7fa']], tubGeo = i => once('tub' + i, () => make(b => tub(b, ...TUBC[i % 4]), 1.2));

/* ---------- 시상대: 물에서 떠오르는 뗏목 위에 1, 2, 3 ---------- */
const NUM = { 1: [[-.1, .13], [.03, .22], [.03, -.22]], 2: [[-.12, .12], [0, .22], [.12, .12], [.04, -.03], [-.13, -.21], [.14, -.21]], 3: [[-.12, .17], [.02, .22], [.11, .11], [-.01, .01], [.13, -.1], [.01, -.22], [-.13, -.16]] };
const digit = (b, n, x, y, z, s, col) => { const P = NUM[n], q = n === 1 ? [[P[0], P[1]], [P[1], P[2]]] : [P]; for (const L of q) b.limb(col, L.length === 2 ? [L[0], [(L[0][0] + L[1][0]) / 2, (L[0][1] + L[1][1]) / 2], L[1]].map(([a, c]) => [x + a * s, y + c * s, z, .042 * s]) : L.map(([a, c]) => [x + a * s, y + c * s, z, .042 * s]), 22, 8); };
export const STEP = [[0, 1.02], [-1.44, .68], [1.44, .42]];      // 1, 2, 3등이 서는 곳 [x, 높이]
const steps = b => { for (const [i, [x, h]] of STEP.entries()) { const c = ['#ffd45c', '#d7dbe8', '#e8a878'][i], d = ['#ffe9a3', '#f1f3fa', '#f7cfae'][i], w = 1.4; b.add('box', c, [x, h / 2, 0], [w, h, 1.36]).add('box', d, [x, h - .03, 0], [w + .06, .1, 1.44]).add('box', '#ffffff', [x, h * .5 - .02, .69], [w * .74, h * .62, .03]); digit(b, i + 1, x, h * .5 - .02, .73, h * 1.12, ['#e09a1e', '#7d86a8', '#c06f3a'][i]); } };
export const podGeo = () => once('pod', () => make(b => { for (let k = 0; k < 9; k++) b.add('cyl', k % 2 ? WOOD : WOOD1, [-2 + k * .5, -.1, 0], [.26, 2.5, .26], [X, 0, 0]); b.pair('disc', '#ff7f9f', [2.36, .02, .8], [.3, .3, .3]).pair('disc', '#ff7f9f', [2.36, .02, -.8], [.3, .3, .3]).pair('disc', '#ffffff', [2.36, .02, .8], [.31, .1, .31]).pair('disc', '#ffffff', [2.36, .02, -.8], [.31, .1, .31]); steps(b); }, 1.2));

/* ---------- 컵 셋: 연못 컵, 호수 컵, 왕 컵. 바닥 가운데가 원점 ---------- */
const CUPC = [['#e8a06a', '#f7c79c', '#7cc668'], ['#cfd8ea', '#f4f8ff', '#5fb8ea'], ['#ffc93c', '#ffe58a', '#ff6f91']];
function cup(b, i, s = 1, y0 = 0) {
  const [a, l, d] = CUPC[i], g = (n, c, p, z, r) => b.add(n, c, [p[0] * s, y0 + p[1] * s, p[2] * s], (Array.isArray(z) ? z : [z, z, z]).map(q => q * s), r), L = (P, c) => b.add(lathe(P.map(q => [q[0] * s, q[1] * s]), 36), c, [0, y0, 0]);
  g('disc', '#8a5a3a', [0, .07, 0], [.3, .14, .3]); g('disc', '#a8703f', [0, .16, 0], [.26, .05, .26]); L([[.2, .18], [.2, .22], [.07, .3], [.05, .4], [.09, .46], [.05, .5]], a);
  L([[.0001, .48], [.12, .5], [.27, .62], [.34, .82], [.36, 1.02], [.39, 1.06], [.36, 1.09], [.32, 1.05], [.29, .84], [.0001, .7]], a); g('ring', l, [0, 1.06, 0], [.365, .365, .12], [X, 0, 0]); g('ring', l, [0, .62, 0], [.262, .262, .08], [X, 0, 0]);
  for (const e of [1, -1]) b.limb(l, [[e * .33, .98], [e * .5, 1.02], [e * .58, .88], [e * .5, .72], [e * .29, .66]].map(([x, y]) => [x * s, y0 + y * s, 0, .038 * s]), 20, 8);
  if (i === 0) { ring(7, k => g('ball', '#ffb3cf', [C(k) * .16, 1.16, S(k) * .16], [.14, .05, .08], [0, -k, .5])); ring(5, k => g('ball', '#fff0f6', [C(k) * .08, 1.22, S(k) * .08], [.1, .04, .06], [0, -k, .8])); g('mini', GOLD, [0, 1.24, 0], .06); g('disc', d, [0, 1.09, 0], [.3, .03, .3]); g(SHAPES.heart, '#ffffff', [0, .86, .335], [.1, .1, .1]); }
  if (i === 1) { paste(b, pondGeo('petal'), [0, y0 + 1.36 * s, 0], .52 * s, [-.45, X - .25, 0], '#4fb2ee', .72); for (const [x, y, r] of [[.3, 1.2, .05], [-.28, 1.26, .06], [.2, 1.36, .035]]) g('mini', '#d9f1ff', [x, y, .1], r); g(SHAPES.star, '#ffffff', [0, .86, .335], .11); }
  if (i === 2) { g('cyl', GOLD, [0, 1.17, 0], [.2, .13, .2]); ring(6, (k, j) => { g('cone', GOLD, [C(k) * .17, 1.31, S(k) * .17], [.06, .18, .06]); g('mini', j % 2 ? '#6fc3f0' : '#ff6f91', [C(k) * .17, 1.42, S(k) * .17], .038); }, X); g('ball', '#e8486f', [0, 1.22, 0], [.17, .13, .17]); g(SHAPES.star, '#ffffff', [0, .86, .335], .14); ring(8, (k, j) => g('mini', j % 2 ? '#ff6f91' : '#6fc3f0', [C(k) * .272, .62, S(k) * .272], .034)); }
  return b;
}
export const cupGeo = i => once('cup' + i, () => make(b => cup(b, i), 2));

/* ---------- 대회 안내판 ---------- */
export const boardGeo = () => once('board', () => make(b => {
  b.pair('tube', WOOD2, [1.02, .95, -.04], [.075, 1.9, .075]).pair('ball', GOLD, [1.02, 1.95, -.04], .12).add('box', '#5fb8ea', [0, 1.3, 0], [1.98, 1.16, .1]).add('box', '#dff3ff', [0, 1.3, .045], [1.8, .98, .04]);
  for (let k = 0; k < 6; k++) b.add('ball', '#8fd0f5', [-.75 + k * .3, .92, .06], [.17, .09, .03]); paste(b, pondGeo('carp'), [-.36, 1.36, .16], .74, [-.12, X, 0]); paste(b, cupGeo(2), [.52, .9, .2], .56);
  b.add('box', '#ff7f9f', [0, 2, .02], [2.24, .13, .46]).add('box', '#fff6fa', [0, 2.09, .02], [2.06, .08, .38]); for (let k = 0; k < 9; k++) b.add('mid', k % 2 ? '#fff6fa' : '#ff7f9f', [-.99 + k * .2475, 1.92, .25], [.125, .13, .05]);
  b.pair('disc', '#cfc4b8', [1.02, .05, -.04], [.2, .1, .2]);
}, 1.4));

/* ---------- 1등을 여러 번 하면 받는 물건 ---------- */
// 바람에 날리는 물고기 깃발 한 마리: 입이 깃대 쪽
const streamer = (b, y, s, a, c, f) => { const L = 1.25 * s, r = .2 * s, x0 = .09; b.limb(a, [[x0, y, 0, r * .8, r * .8], [x0 + L * .25, y + .03, .03, r, r * .95], [x0 + L * .6, y - .01, -.03, r * .82, r * .7], [x0 + L, y + .02, .03, r * .5, r * .34]], 22, 14); b.add('ring', '#ffffff', [x0, y, 0], [r * .82, r * .82, r * .5], [0, X, 0]); for (const e of [1, -1]) b.add('ball', f, [x0 + L * 1.13, y + e * r * .62, .03], [r * 1.05, r * .5, r * .2], [0, 0, e * .6]); for (let k = 0; k < 3; k++) for (const e of [1, -1]) b.add('mid', c, [x0 + L * (.4 + k * .17), y + (k % 2 ? .035 : -.03) * s, e * r * (.92 - k * .11)], [r * .34, r * .42, r * .1]); for (const e of [1, -1]) b.add('mid', '#ffffff', [x0 + L * .16, y + r * .36, e * r * .78], r * .34).add('mini', INK, [x0 + L * .15, y + r * .38, e * r * 1.02], r * .2); };
Object.assign(DECOS, {
  d_dflag: ['물고기 깃발', 0, () => { const b = new Clay(); b.add('disc', '#cfc4b8', [0, .07, 0], [.34, .14, .34]).add('tube', '#fffaf2', [0, 1.6, 0], [.05, 3.1, .05]).add('ball', GOLD, [0, 3.2, 0], .13); streamer(b, 2.72, 1, '#5fb8ea', '#ffffff', '#3f9cd6'); streamer(b, 2.16, .84, '#ff7f9f', '#ffe3ea', '#f0567c'); streamer(b, 1.68, .68, '#ffc93c', '#fff3c0', '#f0a01e'); return b; }, 'derby:1'],
  d_dtub: ['물고기 통통배', 0, () => { const b = new Clay(); tub(b, ...TUBC[1]); paste(b, pondGeo('carp'), [.1, .84, -.05], .72, [-.62, 1.25, 0]); paste(b, pondGeo('goldfish'), [-.3, .62, .42], .6, [-.4, -.95, 0]); for (const [x, z] of [[.4, .3], [-.1, .55], [.5, -.3], [-.4, -.35], [.05, -.5]]) b.add('ball', '#9fdcf7', [x, .46, z], [.4, .09, .34]); return paste(new Clay(), b.build(), [0, .2, 0], .92); }, 'derby:3'],
  d_dpod: ['꼬마 시상대', 0, () => { const b = new Clay(); steps(b); paste(b, cupGeo(2), [0, 1.06, 0], .82); paste(b, cupGeo(1), [-1.44, .72, 0], .66); paste(b, cupGeo(0), [1.44, .46, 0], .66); return paste(new Clay(), b.build(), [0, 0, 0], .72); }, 'derby:6'],
  d_dking: ['황금 물고기 상', 0, () => { const b = new Clay(); b.add('disc', '#d9d2de', [0, .1, 0], [1.02, .2, 1.02]).add('disc', '#efeaf4', [0, .28, 0], [.86, .18, .86]).add('disc', '#7ccdf2', [0, .4, 0], [.76, .08, .76]); ring(9, (a, k) => b.add('cone', k % 2 ? '#bfe9fc' : '#8fd8f7', [C(a) * .42, .72, S(a) * .42], [.17, .66 + (k % 3) * .12, .17], [S(a) * .42, 0, -C(a) * .42]).add('mid', '#ffffff', [C(a) * .6, .98 + (k % 3) * .06, S(a) * .6], .075)); ring(12, a => b.add('mini', GOLD, [C(a) * .94, .22, S(a) * .94], .06)); paste(b, pondGeo('gold'), [0, 1.62, 0], 1.5, [-.62, 1.05, 0], '#ffcf45', .45); for (const [x, y, z] of [[.75, 2.1, .2], [-.7, 1.9, .3], [.2, 2.55, -.3]]) b.add(SHAPES.star, '#fff3b8', [x, y, z], .1); return b; }, 'derby:10'],
});
export const CUPPRIZE = Object.keys(DECOS).filter(k => /^derby:/.test(DECOS[k][3])).map(k => [k, +DECOS[k][3].slice(6)]).sort((a, b) => a[1] - b[1]);
