// 바깥 땅의 모양들 (v117): 조개 바닷가의 야자나무·파라솔·모래성·큰 소라, 바람 들판의 풍차·바람개비·민들레, 꿀벌 꽃밭의 큰 꽃·벌집·꿀벌, 수정 숲의 수정, 네 곳의 마음 새싹
// 모양은 모두 b => b 꼴이다 (b = Clay). 마을 풍경과 선물로 주는 꾸미기 물건이 같은 모양을 쓴다. 이 파일은 three와 models.js, 그리고 지도 표시를 보태려고 art.js만 쓴다
import * as THREE from '../vendor/three.module.min.js';
import { Clay, SHAPES, DECOS, finely } from '../models.js';
import { MARK } from './art.js';
const { sin, cos, PI, hypot, atan2 } = Math, TAU = PI * 2, INK = '#3a2a33';
const ring = (n, f, o = 0) => { for (let k = 0; k < n; k++) f(k / n * TAU + o, k); };
const K = h => new THREE.Color(h), dim = (c, k) => ({ r: c.r * k, g: c.g * k, b: c.b * k }), pale = c => ({ r: c.r * .55 + .45, g: c.g * .55 + .45, b: c.b * .55 + .45 });
/* 납작한 조각: 점의 차례가 어느 쪽이든 n 쪽이 앞이 되게 맞추고, 뒤쪽에도 조금 어두운 면을 댄다 (재질이 한쪽 면만 그린다) */
function flat(b, P, n, cols, back = .72) {
  const [a, c, d] = P, ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  const ok = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] >= 0, F = ok ? P : [...P].reverse(), FC = ok ? cols : [...cols].reverse();
  b.poly(F, n, FC); if (back) b.poly([...F].reverse(), [-n[0], -n[1], -n[2]], [...FC].reverse().map(q => dim(q, back))); return b;
}
const memo = {};
/* 모양 하나를 한 번만 빚어 둔다. fine = 이만큼 가까이서 보는 물건 */
export const geoOf = (k, f, fine = 1) => memo[k] ??= finely(() => f(new Clay()).build(), fine);
/* 꾸미기 물건으로 줄 때는 크기만 줄인다 */
export const scaled = (f, s) => { const b = f(new Clay()); for (let i = 0; i < b.p.length; i++) b.p[i] *= s; return b; };
/* 따로 빚은 덩어리를 옮기고 (z축으로 돌려서) 붙인다 */
const join = (b, q, [x, y, z], rz = 0) => { const base = b.p.length / 3, c = cos(rz), s = sin(rz); for (let i = 0; i < q.p.length; i += 3) { b.p.push(q.p[i] * c - q.p[i + 1] * s + x, q.p[i] * s + q.p[i + 1] * c + y, q.p[i + 2] + z); b.n.push(q.n[i] * c - q.n[i + 1] * s, q.n[i] * s + q.n[i + 1] * c, q.n[i + 2]); } for (const v of q.c) b.c.push(v); for (const v of q.i) b.i.push(base + v); return b; };

/* ================= 조개 바닷가 ================= */
const SAND = '#f3dfb4', SAND2 = '#e6cb94';
const G0 = K('#2c8a4c'), G1 = K('#52b257'), G2 = K('#a3dc6c');
/* 야자 잎 한 장: 가운데 잎줄기가 위로 솟았다가 아래로 휘고, 양옆으로 작은 잎이 깃털처럼 붙는다 */
function frond(b, ox, oy, oz, yaw, len, droop) {
  const dx = cos(yaw), dz = sin(yaw), sx = -dz, sz = dx, rib = t => [len * t, len * (.5 * t - .86 * droop * t * t)], W = ([x, y], w = 0) => [ox + dx * x + sx * w, oy + y, oz + dz * x + sz * w], n = 9;
  b.limb('#3f9a4f', [0, .3, .62, 1].map(t => { const p = W(rib(t)); return [p[0], p[1], p[2], .034 - t * .022]; }), 6, 4);
  for (let k = 1; k <= n; k++) {
    const t = k / (n + .6), e = .42 / (n + .6), [x, y] = rib(t), [x0, y0] = rib(t - e), [x1, y1] = rib(t + e), l = hypot(x1 - x0, y1 - y0), tx = (x1 - x0) / l, ty = (y1 - y0) / l, w = len * .4 * sin(PI * (t * .86 + .1));
    for (const s of [1, -1]) {
      const B0 = W([x0, y0]), B1 = W([x1, y1]), M = W([x1 + tx * w * .12, y1 + ty * w * .12 - w * .12], s * w * .6), T = W([x + tx * w * .55, y + ty * w * .55 - w * .45], s * w);
      flat(b, [B0, B1, M, T], [sx * s * .42 - dx * ty * .5, .78, sz * s * .42 - dz * ty * .5], [G0, G0, G1, G2], .6);
    }
  }
  const [xe, ye] = rib(.93), [xt, yt] = rib(1.06), we = len * .07; flat(b, [W([xe, ye], we), W([xt, yt]), W([xe, ye], -we), W(rib(.86))], [0, 1, 0], [G1, G2, G1, G0], .6);
}
/* 야자나무: 컵을 쌓은 듯한 줄기가 lean 쪽(+x)으로 휘어 올라간다 */
export const PALM = (b, lean = 1, turn = 0) => {
  const H = 3.5, N = 8, at = t => [lean * (.16 * t + .92 * t * t), H * t];
  for (let k = 0; k < N; k++) { const [x0, y0] = at(k / N), [x1, y1] = at((k + 1) / N), r = .25 - .1 * k / N, a = atan2(x1 - x0, y1 - y0); b.add('taper', k % 2 ? '#cfa06a' : '#bd8a55', [(x0 + x1) / 2, (y0 + y1) / 2, 0], [r, hypot(x1 - x0, y1 - y0) * 1.14, r], [0, 0, -a]); }
  b.add('dome', '#b98550', [0, 0, 0], [.34, .14, .34]);
  const [tx, ty] = at(1); b.add('mid', '#8a5a34', [tx, ty + .02, 0], [.2, .18, .2]);
  for (const [x, z] of [[.19, .12], [-.16, .15], [.03, -.2]]) b.add('mid', '#6f4526', [tx + x, ty - .2, z], .155);
  ring(8, (a, k) => frond(b, tx, ty + .06, 0, a, 1.8 + (k % 2) * .28, 1 + (k % 3) * .13), turn + .25);
  return b;
};
/* 파라솔: 여덟 쪽 천이 번갈아 두 빛깔 */
export const PARASOL = (b, ca = '#ff7f8f', cb = '#fff6ea') => {
  const R = 1.42, y0 = 1.92, y1 = 2.42, A = K(ca), B = K(cb);
  b.add('cyl', '#fff6e6', [0, 1.2, 0], [.04, 2.4, .04]).add('mini', ca, [0, y1 + .05, 0], .075).add('dome', SAND2, [0, 0, 0], [.26, .1, .26]);
  ring(8, (a, k) => { const c = k % 2 ? B : A, a1 = a + TAU / 8, am = a + PI / 8; flat(b, [[0, y1, 0], [cos(a) * R, y0, sin(a) * R], [cos(am) * R * 1.04, y0 + .07, sin(am) * R * 1.04], [cos(a1) * R, y0, sin(a1) * R]], [cos(am) * .42, .9, sin(am) * .42], [c, c, c, c], .66); });
  return b;
};
/* 바닷가 깔개 */
export const TOWEL = b => { b.add('box', '#ffe79f', [0, .03, 0], [1.7, .05, .95]); for (const x of [-.55, 0, .55]) b.add('box', '#ff9fb4', [x, .036, 0], [.22, .05, .95]); b.add('box', '#fffaf0', [0, .04, 0], [1.7, .045, .06]); return b; };
const WEDGE = []; for (let k = 0; k < 6; k++) WEDGE.push(new THREE.SphereGeometry(1, 4, 10, k * PI / 3, PI / 3));
/* 공기 공: 여섯 쪽 */
export const BALL = b => { const C = ['#ff6f7f', '#ffffff', '#ffd24a', '#ffffff', '#5fb8ff', '#ffffff']; WEDGE.forEach((g, k) => b.add(g, C[k], [0, .3, 0], .3, [.55, 0, .4])); return b; };
/* 모래 양동이 */
export const BUCKET = b => b.add('taper', '#ff6f7f', [0, .17, 0], [.21, .34, .21], [PI, 0, 0]).add('ring', '#ffd24a', [0, .34, 0], [.2, .2, .1], [PI / 2, 0, 0]).add('disc', SAND2, [0, .31, 0], [.175, .04, .175]).add('ring', '#ffd24a', [0, .36, 0], [.2, .2, .07], [0, .5, 0]).add('dome', SAND, [.42, 0, .12], [.24, .16, .2]);
/* 모래성 */
const RED = K('#ff6f7f');
export const CASTLE = b => {
  b.add('dome', SAND2, [0, 0, 0], [1.35, .26, 1.1]).add('box', SAND, [0, .46, 0], [1.36, .52, .86]);
  const tower = (x, z, r, h, n) => { b.add('cyl', SAND, [x, .2 + h / 2, z], [r, h, r]).add('cyl', SAND2, [x, .2 + h - .03, z], [r * 1.08, .07, r * 1.08]); ring(n, a => b.add('box', SAND, [x + cos(a) * r * .8, .2 + h + .06, z + sin(a) * r * .8], [r * .44, .13, r * .44], [0, -a, 0])); };
  for (const [x, z] of [[-.7, .42], [.7, .42], [-.7, -.42], [.7, -.42]]) tower(x, z, .25, .74, 6);
  tower(0, -.06, .36, 1.12, 8);
  for (let k = -2; k <= 2; k++) b.add('box', SAND, [k * .2, .77, .4], [.11, .11, .1]);
  b.add('cyl', '#b89060', [0, .4, .435], [.17, .03, .17], [PI / 2, 0, 0]).add('box', '#b89060', [0, .3, .435], [.34, .2, .03]);
  b.add('cyl', '#b98550', [0, 1.62, -.06], [.018, .56, .018]); flat(b, [[.012, 1.9, -.06], [.36, 1.79, -.06], [.012, 1.68, -.06]], [0, 0, 1], [RED, RED, RED], .8);
  for (const [x, y, z, c] of [[-.32, .5, .44, '#ffb3c6'], [.34, .54, .44, '#fff3df'], [.02, .98, .3, '#ffb3c6']]) b.add('mini', c, [x, y, z], [.055, .055, .03]);
  return b;
};
/* 커다란 소라: 구슬 꿴 듯 작아지는 고리들이 왼쪽 위로 말려 올라가고, 앞에 분홍 입이 벌어져 있다 */
const WHORL = new THREE.SphereGeometry(1, 16, 11), BAND = new THREE.TorusGeometry(1, .1, 5, 22), KNOB = new THREE.SphereGeometry(1, 6, 4);
export const CONCH = b => {
  const al = -.72, ux = sin(al), uy = cos(al); let x = .22, y = .6, r = .6;
  b.add('dome', SAND2, [0, 0, 0], [.95, .12, .7]);
  for (let i = 0; i < 7; i++) {
    b.add(i < 4 ? WHORL : KNOB, i % 2 ? '#ffc6a0' : '#fff1de', [x, y, 0], [r, r * .82, r], [0, 0, -al]);
    if (i < 5) b.add(BAND, '#f6a184', [x + ux * r * .5, y + uy * r * .5, 0], [r * .84, r * .84, r * .9], [-PI / 2, al, 0]);
    if (i < 3) for (const f of [-1.1, -.35, .4, 1.15, 1.9]) { const cx = uy * cos(f), cy = -ux * cos(f), cz = sin(f); b.add(KNOB, '#fff8ec', [x + (cx * .93 + ux * .16) * r, y + (cy * .93 + uy * .16) * r, cz * .93 * r], r * .16); }
    x += ux * r * .66; y += uy * r * .66; r *= .74;
  }
  b.add(WHORL, '#ffb3bd', [.5, .5, .36], [.3, .5, .2], [0, .5, .42]).add(WHORL, '#ff93a6', [.53, .49, .42], [.22, .4, .17], [0, .5, .42]).add(KNOB, '#e0667e', [.55, .47, .47], [.12, .27, .13], [0, .5, .42]);
  return b;
};

/* ================= 바람 들판 ================= */
/* 풍차 몸통: 날개는 따로 돌린다. 날개의 축은 HUB, 남쪽(+z)을 본다 */
export const HUB = [0, 3.3, 1.02];
export const MILL = b => {
  b.add('cyl', '#d9cab4', [0, .15, 0], [1.4, .3, 1.4]).add('taper', '#fff4e0', [0, 1.95, 0], [1.28, 3.3, 1.28]).add('cyl', '#f3c98b', [0, .42, 0], [1.3, .16, 1.3]);
  b.add('cone', '#e8566f', [0, 4.1, 0], [1.04, 1.02, 1.04]).add('cyl', '#d9475f', [0, 3.62, 0], [1.06, .1, 1.06]).add('mini', '#ffd24a', [0, 4.66, 0], .1);
  b.add('box', '#a9693a', [0, .78, 1.2], [.6, .96, .12], [-.1, 0, 0]).add('cyl', '#a9693a', [0, 1.24, 1.16], [.3, .12, .3], [PI / 2 - .1, 0, 0]).add('mini', '#ffd24a', [.18, .78, 1.27], .04).add('box', '#8a5a34', [0, .32, 1.32], [.86, .08, .3]);
  b.add('cyl', '#9ad8f0', [0, 2.3, .97], [.2, .08, .2], [PI / 2 - .1, 0, 0]).add('ring', '#f3c98b', [0, 2.3, 1.0], [.22, .22, .5], [-.1, 0, 0]);
  for (const s of [1, -1]) b.add('cyl', '#9ad8f0', [s * .78, 1.55, .78], [.15, .08, .15], [PI / 2 - .1, 0, s * -.78]).add('ring', '#f3c98b', [s * .8, 1.55, .8], [.17, .17, .5], [-.1, s * .78, 0]);
  b.add('cyl', '#8a5a34', [0, HUB[1], .88], [.1, .42, .1], [PI / 2, 0, 0]);
  return b;
};
const VANE = ['#ff7f8f', '#ffd24a', '#7fd8a8', '#6fb8ff'];
/* 풍차 날개 넷: 축이 원점, 남쪽(+z)을 본다 */
export const SAILS = b => {
  b.add('mid', '#8a5a34', [0, 0, .04], [.17, .17, .13]).add('mini', '#ffd24a', [0, 0, .16], .07);
  for (let k = 0; k < 4; k++) {
    const a = k * PI / 2, at = (x, y, z) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z];
    b.add('box', '#a9693a', at(0, 1.18, 0), [.08, 2.36, .06], [0, 0, a]).add('box', '#fff8ec', at(.31, 1.42, .02), [.52, 1.72, .035], [0, 0, a]).add('box', VANE[k], at(.31, 2.12, .03), [.52, .3, .04], [0, 0, a]);
    for (const y of [.86, 1.3, 1.74]) b.add('box', '#d8b98a', at(.31, y, .045), [.52, .035, .02], [0, 0, a]);
  }
  return b;
};
/* 바람개비 막대와 돌아가는 머리 (머리의 가운데가 원점, +z를 본다) */
export const STICK = (b, h = 1.3) => b.add('cyl', '#fff1d6', [0, h / 2, 0], [.03, h, .03]).add('mini', '#ffd24a', [0, h, .03], .045);
const vanes = (b, r, y = 0, a0 = 0) => { for (let k = 0; k < 4; k++) { const a = k * PI / 2 + a0, at = (x, u, z) => [x * cos(a) - u * sin(a), y + x * sin(a) + u * cos(a), z], c = K(VANE[k]), l = pale(c); flat(b, [at(0, 0, .03), at(r, 0, .03), at(r * .5, r * .5, .12)], [0, 0, 1], [c, c, c], .7); flat(b, [at(0, 0, .03), at(r * .5, r * .5, .12), at(0, r * .46, .04)], [0, 0, 1], [l, l, l], .7); } return b.add('mini', '#ffffff', [0, y, .1], r * .13); };
export const WHEEL = b => vanes(b, .44);
/* 민들레: 줄기와 홀씨 머리 (머리의 가운데가 원점) */
export const DSTEM = (b, h = .55) => b.add('cyl', '#6cc364', [0, h / 2, 0], [.018, h, .018]).add('mid', '#6cc364', [.1, .03, 0], [.16, .03, .07], [0, .3, .2]).add('mid', '#6cc364', [-.09, .03, .04], [.15, .03, .07], [0, -.5, -.2]);
export const PUFF = b => { b.add('mid', '#fffdf4', [0, 0, 0], .13); for (let k = 0; k < 9; k++) { const v = 1 - 2 * (k + .5) / 9, q = Math.sqrt(1 - v * v), a = k * 2.39996; b.add('bit', '#ffffff', [q * cos(a) * .17, v * .17, q * sin(a) * .17], .045); } return b; };

/* ================= 꿀벌 꽃밭 ================= */
/* 큰 꽃의 줄기: 꽃 머리는 (0, h, 0)에 따로 놓는다 */
export const STEM = (b, h = 1.2) => {
  b.limb('#5fae5a', [[0, 0, 0, .07], [.05, h * .5, 0, .06], [0, h, 0, .05]], 8, 7);
  b.add('lo', '#6cc364', [.26, h * .36, .04], [.27, .05, .13], [0, 0, .5]).add('lo', '#7ad16c', [-.25, h * .55, .04], [.25, .05, .12], [0, 0, -.55]);
  return b;
};
/* 꽃봉오리: 밑동이 원점 */
export const BUD = b => {
  b.add('mid', '#c4f0a0', [0, .33, 0], [.27, .36, .27]).add('cone', '#fff3a6', [0, .76, 0], [.16, .3, .16]).add('mini', '#ffd86b', [0, .93, 0], .05);
  ring(5, a => b.add('mini', '#6cc364', [cos(a) * .23, .14, sin(a) * .23], [.1, .21, .06], [sin(a) * .5, -a + PI / 2, -cos(a) * .5]), .4);
  return b;
};
/* 꽃 덤불: 둥근 풀 더미에 작은 꽃이 총총 (꽃밭 둘레를 두른다) */
export const MOUND = (b, col = '#ff8fb8', lite = '#ffd0e0') => {
  b.add('ball', '#5fb85a', [0, .26, 0], [.66, .36, .52]).add('ball', '#74cc68', [-.34, .2, .16], [.38, .26, .32]).add('ball', '#69c25f', [.4, .19, .1], [.34, .24, .3]);
  for (let k = 0; k < 13; k++) { const v = .18 + .8 * (k + .5) / 13, q = Math.sqrt(1 - v * v), a = k * 2.39996; b.add('mini', k % 3 ? col : lite, [q * cos(a) * .64, .27 + v * .35, q * sin(a) * .5], .075).add('bit', '#ffe27a', [q * cos(a) * .7, .27 + v * .39, q * sin(a) * .55], .03); }
  return b;
};
/* 꽃 여섯 가지: 밑동이 원점이고 얼굴이 +z를 본다. 빛깔도 다르고 생김새도 달라서 빛깔을 잘 못 가려도 알아볼 수 있다 */
export const BLOOM = {
  sun: b => { ring(14, (a, k) => b.add('lo', k % 2 ? '#ffbe2e' : '#ffd84a', [cos(a) * .4, .42 + sin(a) * .4, k % 2 ? -.02 : .02], [.105, .25, .05], [0, 0, a - PI / 2])); b.add('ball', '#9a5a2c', [0, .42, .04], [.27, .27, .13]).add('mid', '#7a4322', [0, .42, .12], [.17, .17, .08]); ring(9, a => b.add('bit', '#c98a4a', [cos(a) * .2, .42 + sin(a) * .2, .145], .028)); return b; },
  tulip: b => { b.add('ball', '#ff5c6c', [0, .36, 0], [.2, .36, .17]).add('cone', '#ff5c6c', [0, .77, 0], [.1, .2, .09]); for (const s of [1, -1]) b.add('ball', '#ff7a86', [s * .17, .34, .05], [.17, .34, .15], [0, 0, -s * .3]).add('cone', '#ff7a86', [s * .3, .7, .05], [.09, .2, .08], [0, 0, -s * .32]); b.add('mid', '#ffa3ab', [0, .3, .16], [.1, .2, .05]); return b; },
  daisy: b => { ring(10, a => b.add('lo', '#ffffff', [cos(a) * .36, .42 + sin(a) * .36, 0], [.095, .24, .045], [0, 0, a - PI / 2])); b.add('ball', '#ffd24a', [0, .42, .04], [.2, .2, .12]).add('mid', '#ffb02e', [0, .42, .12], [.12, .12, .06]); return b; },
  rose: b => { ring(5, a => b.add('ball', '#ff8fb8', [cos(a) * .28, .42 + sin(a) * .28, 0], [.25, .25, .1]), .3); ring(4, a => b.add('mid', '#ff6fa3', [cos(a) * .15, .42 + sin(a) * .15, .08], [.17, .17, .09]), .8); b.add('mid', '#f0508c', [0, .42, .16], [.11, .11, .08]).add('mini', '#ffb3cf', [.03, .45, .23], [.05, .04, .03]); return b; },
  bell: b => { b.add('bell', '#6fa8ff', [0, .44, 0], [.34, .5, .3], [PI, 0, 0]).add('mid', '#6fa8ff', [0, .2, 0], [.14, .12, .13]); ring(6, a => b.add('mid', '#9cc6ff', [cos(a) * .3, .69, sin(a) * .26], [.1, .07, .09])); b.add('cyl', '#fff1b0', [0, .7, 0], [.025, .24, .025]).add('mini', '#ffd24a', [0, .84, 0], .06); return b; },
  star: b => { ring(5, a => b.add('cone', '#b084f5', [cos(a) * .3, .42 + sin(a) * .3, 0], [.15, .46, .06], [0, 0, a - PI / 2]), PI / 2); b.add('ball', '#ffffff', [0, .42, .03], [.15, .15, .09]).add('mini', '#ffd24a', [0, .42, .11], .06); return b; },
};
export const KINDS = Object.keys(BLOOM);
/* 짚으로 엮은 벌집과 받침 */
export const HIVE = b => {
  b.add('box', '#b98550', [0, .55, 0], [1.2, .09, .86]); for (const [x, z] of [[-.5, .34], [.5, .34], [-.5, -.34], [.5, -.34]]) b.add('cyl', '#a9693a', [x, .27, z], [.05, .54, .05]);
  for (let i = 0; i < 6; i++) { const t = i / 6, r = .5 * Math.sqrt(1 - t * t * .86); b.add('ball', i % 2 ? '#e8b247' : '#f4c65c', [0, .7 + i * .17, 0], [r, .125, r]); }
  b.add('mini', '#e8b247', [0, 1.72, 0], [.07, .07, .07]).add('cyl', '#5a3a22', [0, .76, .47], [.11, .08, .11], [PI / 2, 0, 0]).add('box', '#c9975e', [0, .64, .56], [.3, .04, .18]);
  return b;
};
/* 꿀단지 */
export const HONEY = b => b.add('ball', '#ffb52e', [0, .24, 0], [.25, .24, .25]).add('cyl', '#fff3d8', [0, .46, 0], [.17, .07, .17]).add('mid', '#ffd86b', [0, .5, 0], [.15, .05, .15]).add(SHAPES.heart, '#fff8ec', [0, .25, .262], [.075, .075, .05]).add('mid', '#ffd86b', [.13, .4, .13], [.05, .09, .04]);
/* 꿀벌: +x 쪽으로 난다 */
export const BEE = b => b.add('mid', '#ffd23f', [0, 0, 0], [.1, .08, .08]).add('mini', INK, [.035, 0, 0], [.022, .084, .084]).add('mini', INK, [-.04, 0, 0], [.02, .077, .077]).add('mini', INK, [.105, .01, 0], .052).add('mini', '#f4fbff', [-.02, .085, .07], [.055, .012, .04], [.7, .3, 0]).add('mini', '#f4fbff', [-.02, .085, -.07], [.055, .012, .04], [-.7, -.3, 0]);

/* ================= 수정 숲 ================= */
const flatGeo = g => { const q = g.toNonIndexed(); q.computeVertexNormals(); return q; };
const PRISM = flatGeo(new THREE.CylinderGeometry(.92, .72, 1, 6, 1)), TIP = flatGeo(new THREE.ConeGeometry(.92, 1, 6, 1));
/* 수정 기둥 하나: 밑동 (x, y, z)에서 dir 쪽으로 tilt만큼 기운다 */
function shard(b, col, tip, x, y, z, r, h, tilt = 0, dir = 0) {
  const ax = sin(tilt) * cos(dir), ay = cos(tilt), az = sin(tilt) * sin(dir), rot = [0, -dir, -tilt], th = r * 1.15;
  b.add(PRISM, col, [x + ax * h / 2, y + ay * h / 2, z + az * h / 2], [r, h, r], rot).add(TIP, tip, [x + ax * (h + th / 2), y + ay * (h + th / 2), z + az * (h + th / 2)], [r, th, r], rot);
}
/* 수정 무리: 가운데 큰 것 하나와 곁가지. 노래하는 수정은 빛깔만 다르고 모양은 같다 */
export const CLUSTER = (b, col = '#b48cff', tip = '#e6d8ff') => {
  shard(b, col, tip, 0, 0, 0, .4, 1.9, .06, 1.2); shard(b, col, tip, .42, 0, .1, .27, 1.15, .36, .2); shard(b, col, tip, -.4, 0, .16, .25, 1.0, .4, 2.9); shard(b, col, tip, .08, 0, .4, .2, .7, .45, 1.45); shard(b, col, tip, -.1, 0, -.36, .23, 1.3, .3, -1.7); shard(b, col, tip, .34, 0, -.28, .16, .6, .5, -.7);
  return b;
};
/* 수정 밑의 바위 */
export const ROCKS = b => b.add('lo', '#a99bb8', [.1, .1, 0], [.78, .24, .66]).add('lo', '#b9adc8', [-.5, .1, .3], [.36, .2, .3]).add('lo', '#9c8fae', [.55, .09, -.3], [.32, .17, .28]).add('lo', '#c6bcd4', [.4, .08, .44], [.24, .13, .2]);
/* 작은 장식 수정 (노래하지 않는다) */
export const GEMLET = (b, col = '#a8e6ef', tip = '#e9fbff') => { shard(b, col, tip, 0, 0, 0, .17, .62, .1, .6); shard(b, col, tip, .2, 0, .04, .12, .4, .42, .1); shard(b, col, tip, -.17, 0, .08, .11, .36, .45, 3); b.add('lo', '#b9adc8', [0, .04, 0], [.34, .1, .28]); return b; };
export const TONES = [['#ff6f91', '#ffd0dc'], ['#ffb347', '#ffe6bd'], ['#62d68a', '#d3f7df'], ['#5fb8ff', '#d6eeff'], ['#b48cff', '#e8dcff']];
/* 메아리 돌: 다섯 빛깔 구슬이 박힌 둥근 돌 */
export const ECHO = b => {
  b.add('disc', '#9c8fae', [0, .1, 0], [.86, .2, .86]).add('disc', '#b9adc8', [0, .21, 0], [.74, .06, .74]).add('ring', '#d9d0e6', [0, .245, 0], [.5, .5, .2], [PI / 2, 0, 0]);
  ring(5, (a, k) => b.add('mid', TONES[k][0], [cos(a) * .5, .26, sin(a) * .5], [.1, .06, .1]), -PI * .9);
  b.add(SHAPES.star, '#fff6c8', [0, .26, 0], [.17, .17, .1], [-PI / 2, 0, 0]);
  return b;
};

/* ================= 마음 새싹 ================= */
/* 마음 나무의 씨앗이 자라는 다섯 단계: 0 씨앗, 1 새싹, 2 잎, 3 꽃봉오리, 4 마음 꽃. col = 그 땅의 빛깔 */
export const SPROUT = (b, st = 0, col = '#ff8fb8', lite = '#ffd0e0') => {
  b.add('dome', '#a9784e', [0, 0, 0], [.42, .17, .42]).add('ring', '#c9975e', [0, .03, 0], [.4, .4, .3], [PI / 2, 0, 0]);
  if (!st) return b.add(SHAPES.heart, col, [0, .2, .03], [.12, .12, .2], [-.5, 0, 0]).add('mini', lite, [-.04, .25, .1], [.03, .025, .02]);
  const h = [0, .3, .56, .82, 1.05][st], LEAF = '#7ad16c', LEAF2 = '#5fae5a';
  b.limb(LEAF2, [[0, .1, 0, .045], [.03, h * .55, 0, .04], [0, h, 0, .034]], 8, 6);
  const leaf = (y, s, w) => b.add('lo', LEAF, [s * w * .9, y + w * .28, .02], [w, w * .2, w * .52], [0, 0, s * .55]);
  leaf(h * (st > 1 ? .34 : .62), 1, st > 2 ? .24 : .17); leaf(h * (st > 1 ? .4 : .7), -1, st > 2 ? .22 : .16);
  if (st > 1) { leaf(h * .66, 1, .15); leaf(h * .72, -1, .14); }
  if (st === 1) b.add('mini', LEAF, [0, h + .03, 0], .05);
  if (st === 2) b.add('mid', '#9be07f', [0, h + .06, 0], [.07, .1, .07]);
  if (st === 3) { b.add(SHAPES.heart, col, [0, h + .16, 0], [.17, .17, .55]); ring(3, a => b.add('mid', LEAF2, [cos(a) * .1, h + .02, sin(a) * .1], [.06, .12, .04], [sin(a) * .4, 0, -cos(a) * .4]), .5); }
  if (st === 4) {
    const y = h + .3;
    ring(5, a => b.add(SHAPES.heart, col, [cos(a) * .3, y + sin(a) * .3, -.02], [.21, .21, .3], [0, 0, a + PI / 2]), PI / 2);
    b.add('ball', '#fff3df', [0, y, .05], [.23, .23, .13]).pair('mini', INK, [.085, y + .03, .17], [.028, .04, .02]).pair('mini', '#ff9fb4', [.14, y - .045, .155], [.045, .028, .02]).add('smile', INK, [0, y - .025, .175], [.05, .045, .04], [0, 0, PI]);
  }
  return b;
};
export const LANDCOL = { sea: ['#5fd0e6', '#d3f6fb'], wind: ['#ffd24a', '#fff2b8'], bee: ['#ff8fb8', '#ffd0e0'], gem: ['#b48cff', '#e8dcff'] };

/* ================= 지도 표시 ================= */
export const MARKS = {
  sea: b => { const u = [-.55, .5]; [[0, .3], [.22, .24], [.4, .18], [.55, .125], [.67, .08]].forEach(([t, r], i) => b.add('ball', i % 2 ? '#ff9f7a' : '#ffe9cf', [.14 + u[0] * t * 1.1, -.12 + u[1] * t * 1.1, 0], [r * .78, r * 1.06, r], [0, 0, -.7])); b.add('ball', '#ff8f9c', [.26, -.2, .17], [.17, .24, .13], [0, .5, .5]).add('ball', '#ffc9cf', [.28, -.2, .22], [.11, .17, .1], [0, .5, .5]); },
  wind: b => { b.add('tube', '#fff1d6', [0, -.28, -.02], [.03, .5, .03]); vanes(b, .42, .12, .3); },
  bee: b => { ring(6, a => b.add('mid', '#ff8fb8', [cos(a) * .25, sin(a) * .25 - .04, 0], [.16, .16, .07])); b.add('mid', '#ffd24a', [0, -.04, .06], [.15, .15, .09]).add('mid', '#ffd23f', [.24, .3, .16], [.1, .08, .08]).add('mid', INK, [.275, .3, .16], [.022, .083, .083]).add('mid', INK, [.2, .3, .16], [.02, .075, .075]).add('mini', INK, [.345, .31, .16], .05).add('mini', '#f4fbff', [.23, .4, .16], [.075, .03, .05]); },
  gem: b => { shard(b, '#b48cff', '#e8dcff', 0, -.42, 0, .17, .52, .05, 1); shard(b, '#5fb8ff', '#d6eeff', .17, -.42, .04, .12, .34, .4, .1); shard(b, '#ff6f91', '#ffd0dc', -.16, -.42, .06, .11, .3, .42, 3); b.add('lo', '#b9adc8', [0, -.42, 0], [.34, .08, .26]); },
};
/* 지도 핀 그림으로 쓴다: w_sea, w_wind, w_bee, w_gem */
for (const k in MARKS) MARK['w_' + k] = MARKS[k];

/* ================= 선물로 받는 꾸미기 물건 ================= */
/* 조개를 모으면 셋, 마음 꽃이 피면 땅마다 하나, 네 곳이 다 피면 「마음 꽃」 */
Object.assign(DECOS, {
  w_castle: ['모래성', 0, () => scaled(CASTLE, .8), 'shell:5'],
  w_parasol: ['줄무늬 파라솔', 0, () => scaled(b => join(PARASOL(b), TOWEL(new Clay()), [.6, 0, .75]), .85), 'shell:10'],
  w_palm: ['코코넛 야자나무', 0, () => scaled(b => PALM(b, 1, 0), .8), 'shell:16'],
  w_conch: ['노래하는 큰 소라', 0, () => scaled(CONCH, .95), 'wild:sea'],
  w_mill: ['빨간 지붕 풍차', 0, () => scaled(b => join(MILL(b), SAILS(new Clay()), HUB, .5), .62), 'wild:wind'],
  w_hive: ['꿀단지 벌집', 0, () => scaled(b => join(HIVE(b), HONEY(new Clay()), [.78, 0, .34]), 1), 'wild:bee'],
  w_gem: ['노래하는 수정', 0, () => scaled(b => CLUSTER(ROCKS(b)), .8), 'wild:gem'],
  w_heart: ['마음 꽃', 0, () => scaled(b => SPROUT(b, 4, '#ff6f91', '#ffd0dc'), 1.25), 'wild:all'],
});
