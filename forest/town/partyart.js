// 생일잔치의 모양들: 케이크와 토핑, 풍선 문, 잔칫상, 커다란 박, 생일 달력, 기념 선물
import * as THREE from '../vendor/three.module.min.js';
import { Clay, SHAPES, DECOS, MAT, finely } from '../models.js';
const { sin: S, cos: C, PI } = Math, TAU = PI * 2, X = PI / 2, INK = '#3a2a33', GOLD = '#ffd24a', WOOD = '#c98f5e', WOOD2 = '#a8703f', CREAM = '#fff8ee', BAL = ['#ff8fb4', '#fff3df', '#8fd8d0', '#8fc8f5', '#c9a8f5', '#ffd76a'];
const ring = (n, f, o = 0) => { for (let k = 0; k < n; k++) f(k / n * TAU + o, k); }, make = (f, k = 1) => finely(() => { const b = new Clay(); f(b); return b.build(); }, k), memo = {}, once = (k, f) => memo[k] ??= f();

/* ---------- 케이크 ---------- */
export const TIER = [[0, .42, .64], [.42, .8, .42]];      // [아래, 위, 반지름]
// 맛: [이름, 빵, 크림, 흘러내린 것]
export const FLAV = [['딸기 맛', '#ffb3c9', '#fff6fa', '#ff6f97'], ['초코 맛', '#a9745a', '#fff0dc', '#6b3f33'], ['바닐라 맛', '#fff3d0', '#ffffff', '#ffd24a'], ['민트 맛', '#bfeedd', '#ffffff', '#59c7a4'], ['포도 맛', '#d9c6fa', '#ffffff', '#9a7be0']];
// 토핑: 위쪽이 y. 납작한 것은 눕혀 두고, 그림의 아래쪽이 z
const flat = [-X, 0, 0];
const BERRY = new THREE.LatheGeometry([[.0001, 0], [.3, .02], [.45, .12], [.51, .28], [.47, .47], [.37, .66], [.24, .83], [.1, .96], [.0001, 1]].map(q => new THREE.Vector2(...q)), 16);
export const TOPS = {
  berry: b => { b.add(BERRY, '#f0435c', [0, 0, 0], .19); ring(6, a => b.add('bit', '#ffe08a', [C(a) * .087, .066, S(a) * .087], .011)); ring(5, a => b.add('bit', '#ffe08a', [C(a) * .066, .112, S(a) * .066], .01), .5); ring(5, a => b.add('bit', '#6cc06a', [C(a) * .074, .012, S(a) * .074], [.05, .014, .03], [0, -a, 0])); },
  cream: b => { b.add('ball', '#ffffff', [0, .035, 0], [.115, .05, .115]).add('ball', '#fff6fa', [.008, .085, 0], [.085, .045, .085]).add('ball', '#ffffff', [-.006, .128, 0], [.055, .036, .055]).add('cone', '#ffffff', [0, .17, 0], [.03, .07, .03]); },
  star: b => { b.add(SHAPES.star, GOLD, [0, .04, 0], [.1, .1, .16], flat).add(SHAPES.star, '#ffe99a', [0, .062, 0], [.055, .055, .13], flat); },
  heart: b => { b.add(SHAPES.heart, '#ff5f86', [0, .045, 0], [.095, .095, .19], flat).add('bit', '#ffd0dc', [-.045, .082, -.03], [.024, .01, .016]); },
  flower: b => { ring(6, a => b.add('mid', '#ffffff', [C(a) * .07, .03, S(a) * .07], [.05, .026, .05])); b.add('mid', '#ffc93c', [0, .045, 0], [.045, .034, .045]); },
  blue: b => { for (const [x, z] of [[-.05, .035], [.055, .03], [0, -.055]]) b.add('mid', '#5a78d8', [x, .055, z], .06).add('bit', '#3f57ad', [x, .112, z], [.022, .01, .022]).add('bit', '#b9c8f7', [x - .02, .09, z + .03], .012); },
  maca: b => { b.add('ball', '#8fdcc0', [0, .03, 0], [.1, .04, .1]).add('ring', '#fff', [0, .062, 0], [.084, .084, .1], flat).add('ball', '#8fdcc0', [0, .095, 0], [.1, .045, .1]); },
  bear: b => { b.add('ball', '#f0b878', [0, .035, 0], [.105, .04, .1]).pair('mid', '#f0b878', [.08, .035, -.075], [.04, .032, .04]).add('mid', '#fff0d8', [0, .066, .03], [.045, .02, .034]).add('bit', INK, [0, .086, .018], [.014, .008, .01]).pair('bit', INK, [.042, .074, -.018], [.011, .007, .014]); },
};
export const TOPK = Object.keys(TOPS), topGeo = k => once('t' + k, () => make(TOPS[k], 4));
const base = i => once('c' + i, () => make(b => {
  const [, A, W, D] = FLAV[i]; for (const [k, [y0, y1, r]] of TIER.entries()) {
    const h = y1 - y0; b.add('disc', A, [0, y0 + h / 2, 0], [r, h, r]).add('disc', D, [0, y1 - .012, 0], [r * 1.012, .05, r * 1.012]).add('disc', W, [0, y0 + h * .46, 0], [r * 1.006, .035, r * 1.006]); const n = k ? 13 : 19;
    ring(n, (a, q) => { const l = .055 + (q * 7 % 5) * .017; b.add('mid', D, [C(a) * r * .992, y1 - .03 - l * .5, S(a) * r * .992], [r * TAU / n * .36, l, .026], [0, X - a, 0]); }); const m = k ? 20 : 30; ring(m, a => b.add('mid', W, [C(a) * (r + .012), y0 + .035, S(a) * (r + .012)], [.052, .046, .052]));
  }
}, 2.4));
// 토핑이 놓이는 자리. f = 0 아래층 옆, 1 아래층 위, 2 위층 옆, 3 위층 위. a = 도는 각(0~119), u = 높이나 반지름(0~35)
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _o = new THREE.Vector3();
export function topAt(f, a, u, M = new THREE.Matrix4()) {
  const t = a / 120 * TAU, [y0, y1, r] = TIER[f >> 1], k = u / 35, c = C(t), s = S(t);
  if (f & 1) { const q = f > 1 ? k * (r - .07) : TIER[1][2] + .1 + k * (r - TIER[1][2] - .17); _o.set(c * q, y1 + .012, s * q); _y.set(0, 1, 0); q < .05 ? _z.set(0, 0, 1) : _z.set(c, 0, s); }
  else { _o.set(c * (r + .004), y0 + .11 + k * (y1 - y0 - .2), s * (r + .004)); _y.set(c, 0, s); _z.set(0, -1, 0); }
  _x.crossVectors(_y, _z); return M.makeBasis(_x, _y, _z).setPosition(_o);
}
// 손가락이 닿은 곳(케이크 안의 자리)을 [면, 각, 높이]로
export function spotOf([ox, oy, oz], [dx, dy, dz]) {
  let best = null, bt = 1e9; const put = (t, f, u) => { if (t > 0 && t < bt) { bt = t; const x = ox + dx * t, z = oz + dz * t; best = [f, ((Math.round(Math.atan2(z, x) / TAU * 120) % 120) + 120) % 120, Math.round(Math.max(0, Math.min(1, u)) * 35)]; } };
  TIER.forEach(([y0, y1, r], i) => { const A = dx * dx + dz * dz, B = ox * dx + oz * dz, Q = B * B - A * (ox * ox + oz * oz - r * r); if (Q > 0) { const t = (-B - Math.sqrt(Q)) / A, y = oy + dy * t; if (y >= y0 && y <= y1) put(t, i * 2, (y - y0 - .11) / (y1 - y0 - .2)); } const t = (y1 - oy) / dy, q = Math.hypot(ox + dx * t, oz + dz * t); if (q <= r && (i || q > TIER[1][2])) put(t, i * 2 + 1, i ? q / (r - .07) : (q - TIER[1][2] - .1) / (r - TIER[1][2] - .17)); });
  return best;
}
// 케이크를 글자로 적어 둔다: 맛 한 자, 토핑마다 다섯 자
export const pack = (fl, L) => fl + L.map(([t, f, a, u]) => t.toString(36) + f + a.toString(36).padStart(2, '0') + u.toString(36)).join('');
export const unpack = s => { const L = []; for (let i = 1; i + 5 <= s.length; i += 5) { const q = [parseInt(s[i], 36), +s[i + 1], parseInt(s.slice(i + 2, i + 4), 36), parseInt(s[i + 4], 36)]; if (q[0] < TOPK.length && q[1] < 4 && q[2] < 120 && q[3] < 36) L.push(q); } return [+s[0] % FLAV.length || 0, L]; };
export const baseGeo = base;
// 다 만든 케이크를 한 덩어리로
export function cakeGeo(str) {
  const [fl, L] = unpack(str || '0'), G = [[base(fl), null], ...L.map(([t, f, a, u]) => [topGeo(TOPK[t]), topAt(f, a, u)])], P = [], N = [], K = [], I = [], v = new THREE.Vector3(), n = new THREE.Matrix3();
  for (const [g, M] of G) { const o = P.length / 3, p = g.attributes.position, q = g.attributes.normal, c = g.attributes.color; if (M) n.getNormalMatrix(M); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (M) v.applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(q, i); if (M) v.applyMatrix3(n).normalize(); N.push(v.x, v.y, v.z); K.push(c.getX(i), c.getY(i), c.getZ(i)); } for (let i = 0; i < g.index.count; i++) I.push(o + g.index.getX(i)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g;
}
export const candleGeo = i => once('d' + i, () => make(b => { const c = BAL[[0, 5, 2, 3, 4][i % 5]]; b.add('cyl', '#ffffff', [0, .13, 0], [.026, .26, .026]); for (let k = 0; k < 4; k++) b.add('ring', c, [0, .035 + k * .062, 0], [.026, .026, .05], [X + .35, 0, 0]); b.add('cyl', INK, [0, .275, 0], [.005, .04, .005]); }, 3));
export const flameGeo = () => once('fl', () => make(b => b.add('mid', '#ffb02e', [0, .05, 0], [.036, .05, .036]).add('cone', '#ffb02e', [0, .105, 0], [.031, .08, .031]).add('mid', '#fff6c8', [0, .045, .012], [.02, .032, .03]), 3));

/* ---------- 잔칫상과 풍선 문 ---------- */
export const TOP = .62;       // 상의 높이
export const tableGeo = () => once('table', () => make(b => {
  b.add('box', '#ff9fc0', [0, TOP * .5, 0], [3.3, TOP - .05, 1.16]).add('box', '#fffafd', [0, TOP - .03, 0], [3.44, .07, 1.3]); for (let k = 0; k < 14; k++) { const x = -1.6 + k * .2462; b.pair('mid', '#fffafd', [x, TOP - .07, .625], [.125, .11, .045]).add('mid', '#fffafd', [x, TOP - .07, -.625], [.125, .11, .045]); } for (let k = 0; k < 5; k++) b.pair('mid', '#fffafd', [1.695, TOP - .07, -.5 + k * .25], [.045, .11, .125]);
  for (let k = 0; k < 7; k++) b.add(SHAPES.heart, k % 2 ? '#ffd24a' : '#ffffff', [-1.35 + k * .45, .27, .585], [.07, .07, .1]);
  b.add('disc', '#ffffff', [0, TOP + .03, 0], [.3, .06, .3]).add('taper', '#ffffff', [0, TOP + .08, 0], [.12, .07, .12]).add('disc', '#ffffff', [0, TOP + .125, 0], [.78, .035, .78]); ring(22, a => b.add('mini', '#ffd9e6', [C(a) * .78, TOP + .125, S(a) * .78], .034));
  // 쿠키 접시, 주스, 컵케이크
  for (const s of [1, -1]) { b.add('disc', '#d9f0fa', [s * 1.22, TOP + .02, .18], [.27, .035, .27]); if (s > 0) { ring(5, (a, k) => b.add('disc', k % 2 ? '#d99a5c' : '#e8b87a', [s * 1.22 + C(a) * .13, TOP + .06, .18 + S(a) * .13], [.09, .04, .09]).add('bit', '#6b3f33', [s * 1.22 + C(a) * .13, TOP + .085, .18 + S(a) * .13 + .02], .022)); b.add('disc', '#e8b87a', [s * 1.22, TOP + .1, .18], [.1, .04, .1]).add('bit', '#ff6f91', [s * 1.22, TOP + .125, .18], .025); } else ring(3, (a, k) => b.add('taper', '#ffd24a', [s * 1.22 + C(a) * .13, TOP + .1, .18 + S(a) * .13], [.085, -.13, .085]).add('mid', BAL[k * 2], [s * 1.22 + C(a) * .13, TOP + .19, .18 + S(a) * .13], [.1, .075, .1]).add('bit', '#f0435c', [s * 1.22 + C(a) * .13, TOP + .27, .18 + S(a) * .13], .035)); }
  for (const [x, z, c] of [[-1.42, -.32, '#ff9f45'], [-1.02, -.36, '#ff7f9f'], [1.4, -.34, '#8fd68a'], [1.02, -.34, '#ffd24a']]) b.add('cyl', c, [x, TOP + .1, z], [.075, .2, .075]).add('cyl', '#ffffff', [x, TOP + .21, z], [.082, .025, .082]).add('stem', '#ff6f91', [x + .03, TOP + .3, z], [.012, .26, .012], [0, 0, -.2]);
}, 1.6));
export const ARCH = 4.35;
export const archGeo = () => once('arch', () => make(b => {
  const N = 23, at = t => { const a = t * PI; return [C(a) * 2.12, a < .0 ? 0 : 1.15 + S(a) * 2.75]; }; let k = 0; const clump = (x, y, i) => { for (let j = 0; j < 4; j++) { const a = j * X + i * .7, r = .25 + ((i * 3 + j * 5) % 4) * .035, c = BAL[(i * 2 + j) % 6], px = x + C(a) * .2, pz = S(a) * .22, py = y + (j % 2 ? .1 : -.08); b.add('ball', c, [px, py, pz], [r, r * 1.08, r]).add('bit', '#ffffff', [px - r * .34, py + r * .5, pz + r * .72], [r * .2, r * .26, r * .1], [.3, -.3, .4]); } b.add('mini', '#ffffff', [x, y, .4], .07); };
  for (let i = 0; i < N; i++) { const [x, y] = at(i / (N - 1)); clump(x, y, k++); } for (const s of [1, -1]) for (const y of [.22, .68]) clump(s * 2.14, y, k++); b.pair('disc', '#ffffff', [2.14, .05, 0], [.46, .1, .46]);
  b.add(SHAPES.star, GOLD, [0, ARCH - .1, .5], [.42, .42, .7]).add(SHAPES.star, '#ffe99a', [0, ARCH - .1, .6], [.24, .24, .6]);
}, .8));
// 양옆 기둥에 건 깃발 줄
export const flagGeo = () => once('flag', () => make(b => { for (const s of [1, -1]) { b.add('tube', '#ffffff', [s * 3.6, 1.45, 0], [.055, 2.9, .055]).add('ball', GOLD, [s * 3.6, 2.95, 0], .13).add('disc', '#ffd9e6', [s * 3.6, .06, 0], [.3, .12, .3]); for (let k = 0; k < 6; k++) { const t = k / 5, x = s * (3.55 - t * 1.25), y = 2.8 - S(t * PI) * .3; b.add('roof', BAL[(k * 2 + (s > 0)) % 6], [x, y - .17, 0], [.15, .3, .03], [PI, 0, 0]).add('bit', '#ffffff', [x, y, 0], .035); } } }, 1));
const parcel = (b, x, z, s, c, r, a = .3, y = 0) => { b.add('box', c, [x, y + s * .42, z], [s, s * .84, s], [0, a, 0]).add('box', r, [x, y + s * .42, z], [s * .2, s * .86, s * 1.03], [0, a, 0]).add('box', r, [x, y + s * .42, z], [s * 1.03, s * .86, s * .2], [0, a, 0]).add('box', c, [x, y + s * .85, z], [s * 1.1, s * .14, s * 1.1], [0, a, 0]); for (const q of [1, -1]) b.add('mid', r, [x + q * s * .2 * C(a), y + s * 1.02, z - q * s * .2 * S(a)], [s * .22, s * .13, s * .1], [0, a, q * .45]); b.add('mini', r, [x, y + s, z], s * .09); };
export const heapGeo = () => once('heap', () => make(b => { parcel(b, 0, 0, .74, '#8fc8f5', '#ffffff'); parcel(b, .72, .28, .5, '#ffd76a', '#ff6f91', -.2); parcel(b, -.6, .4, .46, '#c9a8f5', '#fff3b8', .7); parcel(b, .04, -.02, .44, '#ff9fc0', GOLD, -.35, .7); }, 1.2));
export const boxGeo = i => once('box' + i, () => make(b => parcel(b, 0, 0, .62, BAL[[0, 2, 4][i]], [GOLD, '#ffffff', '#ffd76a'][i], 0), 1.6));
// 생일 달력
export const signGeo = () => once('sign', () => make(b => { b.pair('tube', WOOD2, [.78, .85, -.04], [.07, 1.7, .07]).add('box', WOOD, [0, 1.3, 0], [1.86, 1.26, .1]).add('box', CREAM, [0, 1.27, .055], [1.66, 1.02, .03]).add('box', '#ff8fb4', [0, 1.69, .075], [1.66, .2, .03]).add('box', '#ff8fb4', [0, 2.02, .02], [2.06, .12, .42]).add('box', '#fff6fa', [0, 2.1, .02], [1.9, .08, .34]); for (let k = 0; k < 8; k++) b.add('mid', k % 2 ? '#fff6fa' : '#ff8fb4', [-.91 + k * .26, 1.95, .23], [.13, .13, .05]); for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const x = -.65 + k * .26, y = 1.48 - r * .24, on = (r * 6 + k) % 5 === 2; b.add('box', on ? '#fff0b8' : '#f3e6da', [x, y, .075], [.2, .18, .015]); if (on) b.add(SHAPES.heart, '#ff5f86', [x, y, .09], .05); }
  b.add('disc', '#ffffff', [0, 2.17, .04], [.3, .05, .3]).add('disc', '#ffb3c9', [0, 2.29, .04], [.24, .2, .24]).add('disc', '#ffffff', [0, 2.395, .04], [.25, .04, .25]).add('cyl', '#8fc8f5', [0, 2.51, .04], [.03, .2, .03]).add('mid', '#ffb02e', [0, 2.65, .04], [.04, .07, .04]); ring(6, a => b.add('bit', '#f0435c', [C(a) * .17, 2.44, .04 + S(a) * .17], .045)); }, 1.4));

/* ---------- 잔치 놀이 ---------- */
// 박 반쪽: 매단 곳이 원점, 아래로 늘어진다
export const GOURD = .66, halfGeo = s => once('half' + s, () => { const g = new THREE.SphereGeometry(1, 20, 18, s > 0 ? X : -X, PI), d = new THREE.CircleGeometry(1, 28); return make(b => { const r = GOURD, y = -r; b.add(g, '#ffb84d', [0, y, 0], r).add(d, '#fff3d0', [s * .004, y, 0], r * .985, [0, -s * X, 0]).add(d, '#ffd98a', [s * .008, y, 0], r * .85, [0, -s * X, 0]); for (let k = 0; k < 4; k++) { const a = -X + (k + .5) / 4 * PI; b.add(new THREE.TorusGeometry(1, .028, 6, 22, PI), k % 2 ? '#ff6f91' : '#fff6dc', [0, y, 0], r * 1.005, [0, s * (X - a) + X, X]); } b.add('mini', GOLD, [s * .03, .02, 0], .07); }, 1.6); });
export const bagGeo = () => once('bag', () => make(b => b.add('mid', '#ff6f91', [-.05, 0, 0], [.1, .1, .13]).add('mid', '#6fc3f0', [.05, 0, 0], [.1, .1, .13]).add('bit', '#ffffff', [0, .09, 0], .03), 2));
export const candyGeo = i => once('candy' + i, () => make(b => { if (i === 0) { b.add('mid', '#ffffff', [0, 0, 0], [.13, .11, .11]).pair('cone', '#ffffff', [.19, 0, 0], [.075, .12, .03], [0, 0, X]); b.add('ring', '#fff3b8', [0, 0, 0], [.1, .1, .22], [0, X, 0]); } else if (i === 1) { b.add('stem', '#ffffff', [0, -.14, 0], [.014, .28, .014]).add('disc', '#ffffff', [0, .06, 0], [.13, .05, .13], [X, 0, 0]).add('ring', '#fff3b8', [0, .06, .025], [.07, .07, .16]); } else b.add(SHAPES.star, '#ffffff', [0, 0, 0], [.13, .13, .22]).add('bit', '#fff3b8', [0, .01, .05], .035); }, 2));
export const seat2 = i => once('seat' + i, () => make(b => { const c = BAL[[0, 3, 2, 5][i % 4]]; ring(4, a => b.add('tube', '#ffffff', [C(a) * .22, .2, S(a) * .22], [.045, .42, .045]), .785); b.add('disc', '#ffffff', [0, .4, 0], [.36, .07, .36]).add('ball', c, [0, .46, 0], [.38, .1, .38]).add('ring', '#ffffff', [0, .46, 0], [.345, .345, .1], [X, 0, 0]).add(SHAPES.star, '#ffffff', [0, .555, 0], [.12, .12, .1], flat); }, 1.6));

/* ---------- 잔치를 여러 번 열면 받는 물건 ---------- */
Object.assign(DECOS, {
  d_barch: ['풍선 문', 0, () => { const b = new Clay(); return paste(b, archGeo(), .62); }, 'bday:1'],
  d_bheap: ['선물 산', 0, () => { const b = new Clay(); parcel(b, 0, 0, .8, '#ff9fc0', '#ffffff', .2); parcel(b, .78, .2, .6, '#8fc8f5', GOLD, -.25); parcel(b, -.7, .3, .56, '#ffd76a', '#ff6f91', .6); parcel(b, .05, 0, .56, '#a6e3cb', '#ffffff', -.3, .76); parcel(b, 0, 0, .36, '#c9a8f5', GOLD, .4, 1.3); b.add('ball', '#ff7fa6', [-.62, 1.75, -.1], [.27, .31, .27]).add('ball', GOLD, [.72, 1.62, -.1], [.25, .29, .25]).add('stem', '#ffffff', [-.62, .98, -.1], [.012, 1.1, .012]).add('stem', '#ffffff', [.72, .95, -.1], [.012, .95, .012]); return b; }, 'bday:3'],
  d_bgourd: ['잔치 박', 0, () => { const b = new Clay().pair('tube', WOOD2, [.95, 1.25, 0], [.07, 2.5, .07]).add('tube', WOOD, [0, 2.45, 0], [.07, 2.2, .07], [0, 0, X]).pair('disc', '#b7dd8c', [.95, .04, 0], [.24, .08, .24]).add('stem', '#ffffff', [0, 2.28, 0], [.02, .34, .02]).add('ball', '#ffb84d', [0, 1.55, 0], [.62, .6, .62]); for (let k = 0; k < 4; k++) b.add('ring', k % 2 ? '#ff6f91' : '#fff6dc', [0, 1.55, 0], [.62, .6, .12], [0, k * PI / 4, 0]); b.add('mid', GOLD, [0, 2.15, 0], .1); for (const [x, c] of [[-.12, '#ff6f91'], [0, '#ffd24a'], [.12, '#6fc3f0']]) b.add('box', c, [x, .72, 0], [.08, .5, .02], [0, 0, x * .5]); return b; }, 'bday:6'],
  d_bking: ['왕 생일 케이크', 0, () => { const b = new Clay(), T = [[0, .5, .95, '#ffb3c9', '#ff6f97'], [.5, .95, .68, '#fff3d0', '#ffd24a'], [.95, 1.35, .42, '#bfeedd', '#59c7a4']]; b.add('disc', '#ffffff', [0, .03, 0], [1.12, .06, 1.12]); for (const [y0, y1, r, a, d] of T) { b.add('disc', a, [0, .06 + (y0 + y1) / 2, 0], [r, y1 - y0, r]).add('disc', d, [0, .05 + y1, 0], [r * 1.02, .07, r * 1.02]); const n = Math.round(r * 22); ring(n, (t, k) => b.add('mid', d, [C(t) * r, y1 - .04 - (k % 3) * .035, S(t) * r], [r * TAU / n * .4, .11, .04], [0, X - t, 0])); ring(Math.round(r * 24), t => b.add('mid', '#ffffff', [C(t) * (r + .02), .1 + y0, S(t) * (r + .02)], .075)); } ring(8, a => b.add('cone', '#f0435c', [C(a) * .81, .64, S(a) * .81], [.09, .18, .09]).add('mid', '#f0435c', [C(a) * .81, .58, S(a) * .81], [.1, .06, .1])); ring(5, (a, k) => b.add('cyl', '#ffffff', [C(a) * .24, 1.62, S(a) * .24], [.035, .4, .035]).add('mid', '#ffb02e', [C(a) * .24, 1.88, S(a) * .24], [.045, .08, .045])); return b.add(SHAPES.star, GOLD, [0, 1.75, 0], [.24, .24, .5]); }, 'bday:10'],
});
// 이미 만든 모양을 줄여서 붙인다
function paste(b, g, s) { const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, o = b.p.length / 3; for (let i = 0; i < p.count; i++) { b.p.push(p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); b.n.push(n.getX(i), n.getY(i), n.getZ(i)); b.c.push(c.getX(i), c.getY(i), c.getZ(i)); } for (let i = 0; i < g.index.count; i++) b.i.push(o + g.index.getX(i)); return b; }
export const DAYPRIZE = Object.keys(DECOS).filter(k => /^bday:/.test(DECOS[k][3])).map(k => [k, +DECOS[k][3].slice(5)]).sort((a, b) => a[1] - b[1]);
