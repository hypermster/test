// 「빙글빙글 도자기 공방」의 모양들: 선반이 있는 작업실, 물레, 볼이 발그레한 가마, 유약 통, 전시대, 선물. 앞은 +z
import * as THREE from '../vendor/three.module.min.js';
import { Clay, SHAPES, DECOS, finely } from '../models.js';
import { soft } from '../shop/indoor.js';
import { GLAZE } from '../pottery.js';
const { sin, cos, PI, abs } = Math, TAU = PI * 2, X = PI / 2;
const make = (f, k = 2) => finely(() => { const b = new Clay(); f(b); return b.build(); }, k), memo = {}, once = (k, f) => memo[k] ??= f(), lathe = (P, n = 36) => new THREE.LatheGeometry(P.map(q => new THREE.Vector2(...q)), n);
const CREAM = '#fff4e0', WOOD = '#c98950', WOOD2 = '#9a5f3a', WOOD3 = '#e6b47c', CLAY = '#d98e6a', CLAY2 = '#efb394', CLAY3 = '#b96a4c', STONE = '#d6ccbf', STONE2 = '#ece3d5', MINT = '#7fcdb9', MINT2 = '#a9e2d2', GOLD = '#ffcf4d', INK = '#4a3040', PINK = '#ff9fb4', LEAF = '#63b35a';
/* 물레, 가마, 전시대의 자리와 높이 */
export const WH = { x: -.7, z: .1, y: .54 }, KI = { x: 2.35, z: -1.15 }, ST = { x: .95, z: .95, y: .5 };
/* 선반: 그릇 여덟 개의 자리 [x, y, z] */
export const RACK = [0, 1].flatMap(k => [-1.32, -.44, .44, 1.32].map(x => [WH.x + x, [1.36, .6][k], -2.02]));

/* ---------- 늘 서 있는 것 ---------- */
/* 벽돌을 둥글게 쌓은 가마. 앞의 아치가 불구멍 */
/* 가마의 흙 빛깔. 마당에 놓는 것은 눈도 쌓이는 겉면이라 흙이 나무결로 보이지 않게 조금 더 발그레한 빛깔을 쓴다 */
const BRICK = { body: CLAY2, pipe: CLAY, row: ['#e7a283', '#f5c3a6', '#dd9474'] }, BRICK2 = { body: '#f4a390', pipe: '#ee9683', row: ['#ef9a88', '#f7bcae', '#e98d7d'] };
function kiln(b, x, z, p = BRICK) {
  b.add(soft(2.3, .2, 2.1, .09, 3), STONE, [x, .08, z]); for (let k = 0; k < 9; k++) b.add('lo', k % 2 ? '#c7bdb0' : STONE2, [x - 1 + k * .25, .1, z + 1.03], [.15, .1, .07]);
  b.add(lathe([[1.02, 0], [1.05, .1], [1.04, .42], [.96, .78], [.79, 1.1], [.54, 1.34], [.28, 1.45], [0, 1.48]], 48), p.body, [x, .16, z]);
  /* 벽돌 줄: 줄마다 반 칸씩 어긋난다 */
  [[1.045, .32, 11], [1.02, .58, 11], [.945, .83, 10], [.82, 1.05, 9], [.63, 1.26, 7]].forEach(([r, y, n], j) => { for (let k = 0; k < n * 2; k++) { const a = (k + (j % 2) * .5) / (n * 2) * TAU; if (cos(a) > .8 && y < 1.1) continue; b.add('lo', p.row[(k * 7 + j * 3) % 3], [x + sin(a) * r, .16 + y, z + cos(a) * r], [.125, .088, .045], [-(j * .2), a, 0]); } });
  /* 아치 불구멍 둘레 */
  b.add(new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, X), '#4a2c26', [x, .2, z + .72], [.5, .68, .36]); for (let k = 0; k <= 10; k++) { const a = k / 10 * PI; b.add('lo', k % 2 ? CREAM : '#f2d6bb', [x + cos(a) * .58, .22 + sin(a) * .74, z + .99 - sin(a) * .1], [.1, .12, .1], [-.14, 0, a]); } b.add(soft(1.35, .1, .42, .04, 3), STONE2, [x, .2, z + 1.02]);
  /* 얼굴: 졸린 눈과 발그레한 볼 */
  for (const s of [1, -1]) { b.add(new THREE.TorusGeometry(.085, .019, 8, 16, PI), INK, [x + s * .3, 1.17, z + .7], 1, [-.62, s * .3, PI]).add('mid', PINK, [x + s * .53, 1.05, z + .7], [.1, .065, .05], [-.5, s * .5, 0]); } b.add('smile', INK, [x, 1.1, z + .815], [.06, .055, .06], [-.45, 0, PI]);
  /* 굴뚝 */
  b.add(lathe([[.3, 0], [.27, .3], [.235, 1.16], [.3, 1.2], [.32, 1.3], [.29, 1.36], [.2, 1.36], [.19, 1.1], [0, 1.1]]), p.pipe, [x + .34, 1.3, z - .42]); for (let j = 0; j < 4; j++) for (let k = 0; k < 7; k++) { const a = (k + j % 2 * .5) / 7 * TAU; b.add('lo', p.row[(k + j) % 2], [x + .34 + sin(a) * (.265 - j * .01), 1.62 + j * .22, z - .42 + cos(a) * (.265 - j * .01)], [.1, .075, .035], [0, a, 0]); }
  /* 장작 */
  for (const [dx, y, r] of [[1.35, .1, 0], [1.56, .1, .1], [1.45, .27, -.05]]) b.add('cyl', '#a86a45', [x + dx - 2.72, y, z + .78], [.1, .6, .1], [X, 0, r]).add('disc', '#f0c897', [x + dx - 2.72 - sin(r) * .3, y, z + 1.085], [.088, .02, .088], [X, 0, 0]).add('ring', '#c98f5c', [x + dx - 2.72 - sin(r) * .3, y, z + 1.1], [.048, .048, .06]);
}
function vase(b, x, z, s) { b.add(lathe([[0, 0], [.34, 0], [.4, .05], [.62, .42], [.72, .82], [.66, 1.16], [.44, 1.4], [.3, 1.56], [.3, 1.66], [.42, 1.8], [.46, 1.84], [.4, 1.86], [.24, 1.66], [0, 1.6]], 44), '#8cc8f2', [x, 0, z], s); for (const [y, r, c] of [[.5, .655, CREAM], [1.17, .655, CREAM], [1.6, .3, GOLD]]) b.add('ring', c, [x, y * s, z], [r * s, r * s, .32 * s], [X, 0, 0]); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; b.add(SHAPES.heart, k % 2 ? '#ffffff' : PINK, [x + sin(a) * .71 * s, .84 * s, z + cos(a) * .71 * s], [.17 * s, .17 * s, .05], [0, a, 0]); } }
const bloom = (b, x, y, z, c, d, s) => { for (let j = 0; j < 6; j++) { const e = j * TAU / 6; b.add('mid', c, [x + cos(e) * s * .62, y, z + sin(e) * s * .62], [s * .5, s * .2, s * .34], [0, -e, .25]); } b.add('ball', d, [x, y + s * .14, z], [s * .4, s * .28, s * .4]); };
export const yardGeo = () => once('yard', () => make(b => {
  const w = WH.x;
  /* 나무 마루 */
  b.add(soft(4.5, .1, 3.5, .05, 3), WOOD2, [w, .03, -.75]); for (let k = 0; k < 10; k++) b.add(soft(.43, .05, 3.42, .02, 2), k % 2 ? WOOD3 : '#dca56d', [w - 1.98 + k * .44, .085, -.75]);
  /* 뒷벽과 선반 */
  for (const s of [1, -1]) b.add(soft(.17, 2.5, .17, .05, 2), WOOD, [w + s * 1.98, 1.24, -2.28]); b; for (const y of [.5, 1.26]) b.add(soft(3.86, .08, .56, .03, 2), WOOD, [w, y, -2.02]).add(soft(3.86, .05, .05, .02, 1), WOOD3, [w, y + .045, -1.76]); for (const s of [-1.8, -.6, .6, 1.8]) for (const y of [.36, 1.12]) b.add(soft(.07, .2, .4, .025, 1), WOOD2, [w + s, y, -2.1]); for (let k = 0; k < 7; k++) b.add(SHAPES.flower, [PINK, GOLD, '#8cc8f2'][k % 3], [w - 1.62 + k * .54, .24, -2.26], [.09, .09, .04]);
  /* 물결 차양 */
  for (let k = 0; k < 9; k++) { const x = w - 2.0 + k * .5, c = k % 2 ? '#ffe9a6' : MINT; b.add(soft(.5, .07, 1.5, .03, 2), c, [x, 2.5, -1.86], 1, [.3, 0, 0]).add('ball', c, [x, 2.255, -1.13], [.25, .15, .06]); } b.add('cyl', WOOD2, [w, 2.73, -2.56], [.07, 4.6, .07], [0, 0, X]); for (const s of [1, -1]) b.add('ball', GOLD, [w + s * 2.3, 2.73, -2.56], .11);
  for (const s of [1, -1]) b.add('cyl', WOOD2, [w + s * .3, 2.66, -2.3], [.035, .5, .035]);
  /* 유약 통을 늘어놓은 낮은 탁자 */
  b.add(soft(.86, .08, 1.7, .035, 3), WOOD, [w - 2.0, .56, -.7]); for (const s of [1, -1]) for (const e of [1, -1]) b.add('cyl', WOOD2, [w - 2.0 + s * .32, .32, -.7 + e * .7], [.05, .5, .05]);
  /* 아이가 올라서는 디딤대 */ b.add(soft(1, .16, .56, .05, 3), WOOD, [w, .19, WH.z - .78]);
}, 1.5));
/* 가마와 꽃병과 유약 통: 나뭇결이 나지 않는 반들한 것 */
export const wareGeo = () => once('ware', () => make(b => {
  const w = WH.x; b.add(soft(3.9, 2.1, .1, .04, 2), '#9fdcf0', [w, 1.14, -2.34]);
  /* 간판: 물레 자국이 난 접시 */
  b.add('disc', '#8cc8f2', [w, 3.02, -2.2], [.52, .09, .52], [X, 0, 0]).add('ring', CREAM, [w, 3.02, -2.15], [.42, .42, .32]).add('ring', CREAM, [w, 3.02, -2.14], [.27, .27, .3]).add(SHAPES.heart, PINK, [w, 3.02, -2.11], [.17, .17, .07]);
  kiln(b, KI.x, KI.z);
  /* 커다란 꽃병 */
  vase(b, -3.72, .55, 1); for (const [x, y, z, c, s] of [[-3.72, 2.5, .62, PINK, .3], [-4.02, 2.3, .5, GOLD, .24], [-3.44, 2.34, .45, '#b59aef', .24], [-3.66, 2.2, .86, '#ffffff', .22]]) { b.limb(LEAF, [[-3.72, 1.7, .55, .035], [(x - 3.72) / 2, (y + 1.9) / 2, (z + .55) / 2, .03], [x, y - .02, z, .024]], 12, 7); bloom(b, x, y, z, c, c === GOLD ? '#ff9a4a' : '#ffe08a', s); } for (const [x, y, z, r] of [[-4.0, 2.02, .78, .6], [-3.4, 2.05, .74, -.6], [-3.8, 2.12, .28, .2]]) b.add('ball', LEAF, [x, y, z], [.1, .22, .05], [0, 0, r]);
  GLAZE.forEach(([, c], i) => { const x = w - 2.19 + (i % 2) * .38, z = -1.38 + floor5(i) * .34; b.add(lathe([[.11, 0], [.135, .04], [.14, .15], [.12, .19], [.1, .19], [.1, .15], [0, .15]], 18), i % 3 ? CREAM : CLAY2, [x, .6, z]).add('disc', c, [x, .765, z], [.104, .02, .104]).add('ball', c, [x + .1, .7, z + .09], [.035, .06, .03]); });
  /* 흙덩이와 물그릇 */
  for (const [x, y, z, r] of [[1.35, .2, -1.3, .2], [1.72, .2, -1.18, -.15], [1.52, .44, -1.26, .5]]) b.add(soft(.36, .24, .3, .08, 3), '#b98468', [w + x, y, z], 1, [0, r, 0]);
}, 1.5));
const floor5 = i => Math.floor(i / 2);
/* 물레의 몸통과 둘레 통: 눈이 쌓이지 않는다 */
export const benchGeo = () => once('bench', () => make(b => {
  const { x, z, y } = WH; b.add(lathe([[0, 0], [.46, 0], [.5, .06], [.44, .14], [.3, .2], [.26, .32], [.34, .38], [0, .38]], 40), '#7f8fae', [x, .1, z]).add('ring', GOLD, [x, .2, z], [.475, .475, .3], [X, 0, 0]);
  b.add(lathe([[0, .0], [.58, 0], [.7, .05], [.75, .16], [.77, .2], [.73, .215], [.68, .17], [.62, .07], [0, .05]], 48), CREAM, [x, y - .18, z]); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; b.add(SHAPES.flower, [PINK, '#8cc8f2'][k % 2], [x + sin(a) * .735, y - .1, z + cos(a) * .735], [.055, .055, .03], [0, a, 0]); }
  /* 물그릇과 스펀지 */
  b.add(lathe([[0, 0], [.13, 0], [.2, .1], [.215, .15], [.18, .15], [.16, .09], [0, .07]], 28), MINT, [x + .98, .11, z + .3]).add('disc', '#bfe8fb', [x + .98, .225, z + .3], [.175, .012, .175]).add(soft(.2, .1, .15, .04, 2), GOLD, [x + .7, .16, z + .62], 1, [0, .5, 0]);
  /* 전시대 */
  b.add(lathe([[0, 0], [.42, 0], [.45, .05], [.36, .1], [.27, .18], [.25, .32], [.36, .42], [.42, .45], [.42, .5], [0, .5]], 40), CREAM, [ST.x, 0, ST.z]).add('ring', MINT, [ST.x, .47, ST.z], [.42, .42, .3], [X, 0, 0]).add('ring', PINK, [ST.x, .26, ST.z], [.262, .262, .26], [X, 0, 0]);
}, 1.5));
/* 도는 판: 도는 것이 보이게 자국이 있다 */
export const discGeo = () => once('disc', () => make(b => { b.add(lathe([[0, -.05], [.5, -.05], [.535, -.03], [.535, -.01], [.5, 0], [0, 0]], 48), '#9fb0cc', [0, 0, 0]).add('ring', '#c5d2e6', [0, .001, 0], [.42, .42, .12], [X, 0, 0]).add('ring', '#c5d2e6', [0, .001, 0], [.3, .3, .1], [X, 0, 0]); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; b.add('mini', k ? '#7f8fae' : GOLD, [cos(a) * .47, .002, sin(a) * .47], [.035, .012, .035]); } }));
/* 가마 문: 왼쪽 돌쩌귀로 열린다. 원점이 돌쩌귀 */
export const doorGeo = () => once('door', () => make(b => { b.add(new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, X), '#8a5a3c', [.5, 0, 0], [.5, .68, .1]).add(new THREE.TorusGeometry(.43, .035, 8, 26, PI), '#6d7690', [.5, .02, .075], [1, 1.36, 1]).add(soft(.9, .08, .07, .025, 2), '#6d7690', [.5, .2, .09]).add('ball', GOLD, [.82, .34, .13], .055).add(SHAPES.heart, '#ffb36b', [.5, .4, .1], [.11, .11, .05]); }));
/* 불빛: 구멍 안에서 일렁인다 */
export const emberGeo = () => once('ember', () => make(b => { b.add(new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, X), '#ff9a3c', [0, 0, 0], [.545, .735, .1]).add(new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, X), '#ffd66b', [0, 0, .05], [.3, .38, .08]); }));
/* 풀무: 누르면 접힌다. 원점이 주둥이 끝, 몸은 +x 쪽 */
export const puffGeo = () => once('puff', () => make(b => { b.limb('#6d7690', [[0, 0, 0, .03], [.18, 0, 0, .045], [.32, .02, 0, .09]], 10, 10); for (let k = 0; k < 6; k++) b.add('ball', k % 2 ? '#e8604f' : '#ff8a78', [.38 + k * .07, .02, 0], [.05, .2 - abs(k - 2.5) * .012, .2]); b.add(soft(.05, .44, .38, .02, 2), WOOD, [.82, .02, 0]).add('ball', WOOD2, [.9, .02, 0], [.07, .05, .05]); }));
/* 붓 */
export const brushGeo = () => once('brush', () => make(b => { b.limb(WOOD3, [[0, .5, 0, .018], [0, .3, 0, .026], [0, .15, 0, .02]], 10, 9).add('cyl', '#9fb0cc', [0, .125, 0], [.027, .06, .027]).add('mid', '#ffffff', [0, .05, 0], [.032, .07, .032]); }));
/* 길잡이 점 하나 */
export const dotGeo = () => once('dot', () => new THREE.SphereGeometry(.016, 10, 8));
/* 여기를 누르세요: 작은 화살 (가리키는 쪽이 +x) */
export const arrowGeo = () => once('arrow', () => make(b => { b.add(new THREE.ConeGeometry(.07, .12, 20), '#ffffff', [.06, 0, 0], 1, [0, 0, -X]).add('cyl', '#ffffff', [-.05, 0, 0], [.026, .12, .026], [0, 0, X]); }));

/* ---------- 공방에서 받는 선물 ---------- */
const P = (x, y, z) => [x, y, z];
Object.assign(DECOS, {
  d_mypot: ['내 도자기 자리', 60, () => { const b = new Clay(); return b.add(lathe([[0, 0], [.44, 0], [.47, .05], [.38, .1], [.29, .17], [.28, .24], [.4, .31], [.44, .34], [.44, .38], [0, .38]], 40), CREAM, P(0, 0, 0)).add('ring', MINT, P(0, .345, 0), [.445, .445, .3], [X, 0, 0]).add('ring', PINK, P(0, .2, 0), [.29, .29, .26], [X, 0, 0]); }, 'pot:1'],
  d_pwheel: ['꼬마 물레', 90, () => { const b = new Clay(); b.add(lathe([[0, 0], [.38, 0], [.42, .05], [.36, .12], [.24, .17], [.22, .3], [.3, .36], [0, .36]], 40), '#7f8fae', P(0, 0, 0)).add('ring', GOLD, P(0, .1, 0), [.39, .39, .3], [X, 0, 0]).add(lathe([[0, 0], [.42, 0], [.5, .05], [.53, .13], [.5, .145], [.46, .06], [0, .05]], 40), CREAM, P(0, .32, 0)).add('disc', '#9fb0cc', P(0, .41, 0), [.36, .05, .36]).add(lathe([[0, 0], [.17, 0], [.26, .1], [.28, .2], [.22, .31], [.15, .37], [.17, .43], [.2, .45], [.16, .46], [.12, .38], [0, .36]], 36), '#b9705f', P(0, .43, 0)); for (const y of [.1, .2, .3]) b.add('ring', '#d08576', P(0, .43 + y, 0), [[.262, .284, .228][Math.round(y * 10) - 1], [.262, .284, .228][Math.round(y * 10) - 1], .12], [X, 0, 0]); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; b.add(SHAPES.flower, k % 2 ? PINK : '#8cc8f2', P(sin(a) * .52, .4, cos(a) * .52), [.05, .05, .03], [0, a, 0]); } return b; }, 'pot:3'],
  d_pjars: ['알록달록 유약 통', 110, () => { const b = new Clay(); b.add(soft(1.3, .09, .5, .035, 3), WOOD, P(0, .32, 0)).add(soft(1.3, .07, .4, .03, 2), WOOD3, P(0, .1, 0)); for (const s of [1, -1]) b.add(soft(.09, .4, .44, .03, 2), WOOD2, P(s * .58, .2, 0)); [1, 5, 2, 6].forEach((g, i) => { const c = GLAZE[g][1], x = -.44 + i * .293; b.add(lathe([[.1, 0], [.13, .04], [.135, .19], [.115, .235], [.095, .235], [.095, .19], [0, .19]], 20), CREAM, P(x, .36, 0)).add('disc', c, P(x, .565, 0), [.1, .025, .1]).add('ball', c, P(x + .05, .51, .115), [.035, .075, .03]).add(SHAPES.heart, c, P(x - .03, .45, .13), [.05, .05, .02]); }); b.limb(WOOD3, [[-.15, .58, 0, .018], [-.1, .78, .02, .024], [-.06, .92, .03, .016]], 8, 8).add('mid', GLAZE[5][1], P(-.16, .55, 0), [.03, .05, .03]); return b; }, 'pot:5'],
  d_pkiln: ['볼 빨간 가마', 180, () => { const b = new Clay(); kiln(b, 0, 0, BRICK2); b.add(new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, X), '#ff9a3c', P(0, .22, .93), [.44, .56, .17]).add(new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, X), '#ffd66b', P(0, .22, 1.02), [.26, .34, .1]); return b; }, 'pot:8'],
});
