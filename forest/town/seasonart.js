// 계절 광장의 모양들: 네 가지 색 계절 나무, 깃발 기둥, 눈 요새, 눈덩이, 눈사람 옷, 눈싸움 안내판, 선물 썰매, 눈싸움에서 이기면 받는 물건
import * as THREE from '../vendor/three.module.min.js';
import { Clay, SHAPES, DECOS, finely } from '../models.js';
const { sin: S, cos: C, PI, sqrt, hypot } = Math, TAU = PI * 2, X = PI / 2, INK = '#3a2a33', GOLD = '#ffd24a', WOOD = '#dca56c', WOOD2 = '#a8703f', SNOW = '#ffffff', ICE = '#dcecfa', ICE2 = '#c3dcf4';
const ring = (n, f, o = 0) => { for (let k = 0; k < n; k++) f(k / n * TAU + o, k); }, make = (f, k = 1) => finely(() => { const b = new Clay(); f(b); return b.build(); }, k), memo = {}, once = (k, f) => memo[k] ??= f();

/* ---------- 계절 나무: 봄, 여름, 가을, 겨울이 한 나무에 ---------- */
export const FOUR = ['#ff9ec4', '#74cc5c', '#ff9a3c', '#f2f8ff'];
export const treeGeo = () => once('tree', () => {
  const b = new Clay(), W = '#8d6250'; b.add('taper', W, [0, 1.05, 0], [.42, 2.3, .42]); ring(6, a => b.add('taper', W, [C(a) * .42, .16, S(a) * .42], [.15, .5, .15], [S(a) * .75, 0, -C(a) * .75]));
  for (const [x, z, r] of [[-.75, .1, .62], [.75, .1, -.62], [-.3, -.3, .22], [.3, .25, -.22]]) b.add('taper', W, [x, 2.35, z], [.17, 1.5, .17], [0, 0, r]);
  b.fluff([[-1.62, 2.95, .1, 1.02, FOUR[0]], [-1.05, 3.5, -.45, .82, FOUR[0]], [-.7, 4.02, .1, .98, FOUR[1]], [-.42, 3.02, .55, .74, FOUR[1]], [.7, 4.02, .1, .98, FOUR[2]], [.42, 3.02, .55, .74, FOUR[2]], [1.62, 2.95, .1, 1.02, FOUR[3]], [1.05, 3.5, -.45, .82, FOUR[3]]], 2300, .24, .4);
  // 계절마다 하나씩: 벚꽃, 오렌지, 도토리, 눈송이
  const on = (x, y, z, r, u, v, o = .98) => { const q = sqrt(1 - v * v); return [x + S(u) * q * r * o, y + v * r * o, z + C(u) * q * r * o]; };
  for (const [u, v] of [[-.7, .1], [.05, .35], [-.2, -.45], [-1.3, -.2]]) { const p = on(-1.62, 2.95, .1, 1.02, u, v, 1.03); b.add(SHAPES.flower, '#fff2f7', p, [.17, .17, .12], [-v * .8, u, 0]).add('mini', GOLD, [p[0] + S(u) * .04, p[1], p[2] + C(u) * .04], .055); }
  for (const [u, v] of [[-.6, .1], [.1, .45], [-.1, -.3], [-1.2, .4]]) b.add('mid', '#ffa030', on(-.7, 4.02, .1, .98, u, v, 1.02), .14);
  for (const [u, v] of [[.6, .1], [-.1, .45], [.1, -.3], [1.2, .4]]) { const p = on(.7, 4.02, .1, .98, u, v, 1.02); b.add('mid', '#c98a4a', p, [.1, .13, .1]).add('dome', '#8a5a3a', [p[0], p[1] + .04, p[2]], [.125, .1, .125]); }
  for (const [u, v] of [[.7, .1], [-.05, .35], [.2, -.45], [1.3, -.2]]) b.add(SHAPES.snow, '#8fc8f5', on(1.62, 2.95, .1, 1.02, u, v, 1.05), [.22, .22, .1], [-v * .8, u, 0]);
  ring(20, (a, k) => b.add('lo', FOUR[(k / 5 | 0)] === FOUR[3] ? '#cfe2f6' : FOUR[k / 5 | 0], [S(a) * 1.18, .1, C(a) * 1.18], [.2, .16, .15], [0, a, 0]), .16);
  return b.build();
});
// 광장 둘레의 깃발 기둥. 깃발은 그 계절의 색으로
export const flagGeo = (c1, c2) => once('flag' + c1, () => make(b => { b.add('disc', '#d9d0c8', [0, .06, 0], [.26, .12, .26]).add('tube', '#fffaf4', [0, 1.35, 0], [.05, 2.7, .05]).add('mid', GOLD, [0, 2.75, 0], .1); for (let k = 0; k < 5; k++) b.add('box', k % 2 ? c2 : c1, [.17 + k * .15, 2.42 - k * .012, S(k * 1.1) * .06], [.155, .5 - k * .075, .025], [0, S(k * 1.1 + 1) * .35, 0]); }, 1.2));

/* ---------- 눈싸움 ---------- */
// 눈 벽돌을 둥글게 쌓은 요새. 셋이 조금씩 다르다
export const FORTW = .92, fortGeo = i => once('fort' + i, () => make(b => {
  for (let r = 0; r < 3; r++) { const n = 5 - (r % 2); for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) / 5, a = u * 1.7, R = 1.12; b.add('ball', (k + r) % 2 ? SNOW : ICE, [S(a) * R, .17 + r * .27, C(a) * R - .95], [.24, .175, .2], [0, a, 0]); } }
  for (const e of [1, -1]) b.add('ball', SNOW, [e * .98, .16, -.42], [.26, .22, .26]);
  if (i % 3 === 0) duck(b, 0, .87, .18, .62); if (i % 3 === 1) { b.add('tube', WOOD, [.52, 1.2, .1], [.026, 1.15, .026]).add('box', '#ff7f9f', [.73, 1.6, .1], [.4, .27, .025]).add(SHAPES.heart, '#fff', [.73, 1.6, .12], .08); } if (i % 3 === 2) { duck(b, -.36, .85, .14, .5); duck(b, .34, .85, .14, .5); }
}, 1.3));
// 눈오리: 눈으로 찍어 낸 꼬마 오리
function duck(b, x, y, z, s = 1, a = 0, c = SNOW) { const g = (n, col, p, k, r) => b.add(n, col, [x + (p[0] * C(a) + p[2] * S(a)) * s, y + p[1] * s, z + (p[2] * C(a) - p[0] * S(a)) * s], k.map(q => q * s), [r?.[0] || 0, a + (r?.[1] || 0), r?.[2] || 0]); g('ball', c, [0, .22, 0], [.27, .23, .34]); g('ball', c, [0, .56, .14], [.21, .2, .21]); g('ball', c, [0, .35, -.32], [.1, .1, .16], [.7]); g('ball', '#ffb347', [0, .53, .37], [.09, .045, .1]); for (const e of [1, -1]) { g('mini', INK, [e * .1, .62, .305], [.026, .03, .02]); g('mid', '#e6f1fc', [e * .235, .26, -.02], [.06, .13, .2]); } return b; }
export const ballGeo = () => once('ball', () => make(b => { b.add('ball', SNOW, [0, 0, 0], 1); ring(5, (a, k) => b.add('mid', ICE, [C(a) * .72, S(k * 2.1) * .5, S(a) * .72], .36)); }, 1));
// 맞으면 머리에 얹히는 눈 모자와 몸에 붙는 눈, 다 맞으면 입는 눈사람 옷 (목 아래의 커다란 눈덩이)
export const capGeo = () => once('cap', () => make(b => { b.add('dome', SNOW, [0, -.03, 0], [.31, .19, .31]); ring(7, (a, k) => b.add('mid', k % 2 ? SNOW : ICE, [C(a) * .25, .01, S(a) * .25], [.1, .075, .1])); b.add('mid', SNOW, [.05, .15, .02], .12); }, 1.4));
export const blobGeo = () => once('blob', () => make(b => { for (const [x, y, z, r] of [[-.3, .52, .22, .13], [.27, .4, .3, .15], [.02, .27, .39, .12], [.36, .6, -.02, .12], [-.38, .32, -.02, .14], [.1, .55, -.36, .14], [-.2, .34, -.36, .13]]) b.add('mid', SNOW, [x, y, z], [r, r * .8, r]); }, 1.2));
export const bucketGeo = () => once('bucket', () => make(b => b.add('taper', '#ff7f9f', [0, .16, 0], [.26, .34, .26], [Math.PI, 0, 0]).add('disc', '#e8486f', [0, .335, 0], [.262, .03, .262]).add('ring', '#ffb3c6', [0, .32, 0], [.262, .262, .2], [X, 0, 0]).add('ring', GOLD, [0, .13, .02], [.25, .25, .1], [-.9, 0, 0]), 1.4));
export const suitGeo = () => once('suit', () => make(b => { b.add('ball', SNOW, [0, .38, 0], [.62, .56, .6]); for (const y of [.62, .4, .2]) b.add('mini', INK, [0, y, .52 + (y === .4 ? .08 : 0)], .045); for (const e of [1, -1]) { b.add('tube', '#8a5f45', [e * .72, .56, .05], [.028, .5, .028], [0, 0, -e * 1.05]); b.add('tube', '#8a5f45', [e * .9, .74, .05], [.02, .2, .02], [0, 0, -e * .2]); } ring(7, (a, k) => b.add('mid', k % 2 ? ICE : SNOW, [C(a) * .52, .08, S(a) * .5], [.2, .12, .2])); b.add('ring', '#6fc3f0', [0, .75, .02], [.475, .465, .62], [X, 0, 0]).add('box', '#6fc3f0', [.22, .58, .5], [.13, .34, .05], [-.2, 0, .12]).add('box', '#ffffff', [.235, .47, .535], [.135, .06, .05], [-.2, 0, .12]); }, 1.5));
// 떨어질 자리를 알리는 동그라미
export const spotGeo = () => once('spot', () => { const a = new THREE.RingGeometry(.86, 1, 36); a.rotateX(-X); return a; }), dotGeo = () => once('dot', () => { const a = new THREE.CircleGeometry(.84, 32); a.rotateX(-X); return a; }), laneGeo = () => once('lane', () => { const a = new THREE.PlaneGeometry(1, 1); a.rotateX(-X); return a; });
// 여우의 속임수: 막대기에 걸린 털모자
export const decoyGeo = () => once('decoy', () => make(b => b.add('tube', '#8a5f45', [0, .55, 0], [.03, 1.2, .03]).add('dome', '#ff7f4f', [0, 1.08, 0], [.27, .27, .27]).add('ring', '#ffffff', [0, 1.09, 0], [.255, .255, .55], [X, 0, 0]).add('mid', '#ffffff', [0, 1.38, 0], .09), 1.4));
// 선물 썰매
export const sleighGeo = () => once('sleigh', () => make(b => { for (const e of [1, -1]) { b.limb('#ffd24a', [[-.85, .1, e * .36, .045], [.5, .08, e * .36, .045], [.85, .2, e * .36, .045], [.95, .44, e * .36, .045]], 20, 8); for (const x of [-.5, .35]) b.add('tube', GOLD, [x, .22, e * .34], [.035, .26, .035]); } b.add('box', '#ff6f8f', [-.05, .42, 0], [1.4, .16, .74]).add('box', '#ff8fab', [-.72, .66, 0], [.14, .5, .74]).add('box', '#ff8fab', [.62, .56, 0], [.12, .28, .74]); for (const [x, y, z, s, c, r] of [[-.36, .72, .12, .42, '#7fd0a8', GOLD], [.16, .7, -.1, .38, '#8fb8ff', '#ffffff'], [-.12, 1.06, 0, .34, '#ffd97a', '#ff6f91']]) b.add('box', c, [x, y, z], s).add('box', r, [x, y, z], [s * 1.03, s * 1.03, s * .22]).add('box', r, [x, y, z], [s * .22, s * 1.03, s * 1.03]).add('mid', r, [x - .07, y + s * .56, z], [.09, .055, .05], [0, 0, -.4]).add('mid', r, [x + .07, y + s * .56, z], [.09, .055, .05], [0, 0, .4]); }, 1.3));
export const boxGeo = () => once('box', () => make(b => b.add('box', '#ff8fb0', [0, 0, 0], .44).add('box', GOLD, [0, 0, 0], [.46, .46, .11]).add('box', GOLD, [0, 0, 0], [.11, .46, .46]).add('mid', GOLD, [-.09, .27, 0], [.11, .07, .06], [0, 0, -.4]).add('mid', GOLD, [.09, .27, 0], [.11, .07, .06], [0, 0, .4]), 1.3));
const man = (b, x, y, z, s, a = 0) => { const g = (n, c, p, k, r = [0, 0, 0]) => b.add(n, c, [x + (p[0] * C(a) + p[2] * S(a)) * s, y + p[1] * s, z + (p[2] * C(a) - p[0] * S(a)) * s], (Array.isArray(k) ? k : [k, k, k]).map(q => q * s), [r[0], a + r[1], r[2]]); g('ball', SNOW, [0, .46, 0], [.54, .5, .54]); g('ball', SNOW, [0, 1.14, 0], .38); g('cone', '#ff9a3c', [0, 1.13, .44], [.05, .24, .05], [X, 0, 0]); for (const e of [1, -1]) { g('mini', INK, [e * .13, 1.23, .345], .04); g('mini', '#ffb3c6', [e * .22, 1.08, .3], [.065, .045, .03]); } for (const h of [.62, .4]) g('mini', INK, [0, h, .53], .042); g('ring', '#ff6f91', [0, .84, 0], [.31, .31, .6], [X, 0, 0]); };
export const signGeo = () => once('sign', () => make(b => {
  b.pair('tube', WOOD2, [1.02, .95, -.04], [.075, 1.9, .075]).pair('ball', SNOW, [1.02, 1.95, -.04], [.16, .13, .16]).add('box', '#8a90ee', [0, 1.3, 0], [1.98, 1.16, .1]).add('box', '#e9efff', [0, 1.3, .045], [1.8, .98, .04]);
  man(b, -.42, .82, .16, .68); for (const [x, y, r] of [[.42, 1.12, .2], [.68, .96, .15], [.3, .92, .13]]) b.add('ball', SNOW, [x, y, .16], r); b.add('ball', SNOW, [.62, 1.56, .2], .17); for (const [x, y] of [[.3, 1.64], [.14, 1.5], [.36, 1.44]]) b.add('mini', '#b9d3f5', [x, y, .1], [.06, .025, .02], [0, 0, .5]);
  b.add('box', '#ff7f9f', [0, 2, .02], [2.24, .13, .46]); ring(9, (a, k) => b.add('ball', SNOW, [-1 + k * .25, 2.1 + (k % 2) * .03, .02], [.17, .1, .25])); b.pair('ball', SNOW, [1.02, .06, -.04], [.3, .16, .26]);
}, 1.4));

/* ---------- 이기면 받는 물건 ---------- */
Object.assign(DECOS, {
  d_sduck: ['눈오리 가족', 0, () => { const b = new Clay(); b.add('ball', '#eaf4ff', [0, .02, 0], [1, .09, .62]); duck(b, -.5, .03, 0, 1.15, .5); [[.2, .2, .2], [.52, .05, .1], [.8, -.16, 0]].forEach(([x, z, a]) => duck(b, x, .04, z, .62, .5 + a)); return b; }, 'snowy:1'],
  d_sfort: ['눈 요새', 0, () => { const b = new Clay(); for (let r = 0; r < 4; r++) { const n = 9 - (r % 2); for (let k = 0; k < n; k++) { const a = (k - (n - 1) / 2) / 9 * 3.9, R = 1.12; b.add('ball', (k + r) % 2 ? SNOW : ICE, [S(a) * R, .17 + r * .27, -C(a) * R + .3], [.25, .175, .2], [0, -a, 0]); } } duck(b, -.62, 1.13, -.63, .56, .4); duck(b, .62, 1.13, -.63, .56, -.4); b.add('tube', WOOD, [0, 1.7, -.82], [.035, 1.5, .035]).add('box', '#ff7f9f', [.3, 2.2, -.82], [.58, .38, .03]).add(SHAPES.heart, '#fff', [.3, 2.2, -.795], .11); for (const [x, y, z] of [[-.24, .15, .5], [.06, .15, .56], [-.09, .38, .52]]) b.add('ball', SNOW, [x, y, z], .16); return b; }, 'snowy:3'],
  d_slamp: ['눈송이 등불', 0, () => { const b = new Clay(); b.add('disc', '#cfdcf0', [0, .06, 0], [.36, .12, .36]).add('tube', '#8a90ee', [0, 1.05, 0], [.055, 2, .055]); ring(6, (a, k) => b.add('mid', k % 2 ? SNOW : '#bfe4ff', [C(a) * .1, .3 + k * .28, S(a) * .1], .05)); b.add(SHAPES.snow, '#fff7d0', [0, 2.52, 0], [.62, .62, .5]).add(SHAPES.snow, '#a9dcff', [0, 2.52, -.03], [.74, .74, .3]).add('mid', '#ffe27a', [0, 2.52, .07], [.16, .16, .08]); for (const e of [1, -1]) b.add('tube', '#c9b2ff', [e * .16, 1.86, 0], [.03, .3, .03], [0, 0, e * .9]).add('mid', '#ffe27a', [e * .3, 1.68, 0], .1); return b; }, 'snowy:6'],
  d_sking: ['왕관 쓴 눈사람 친구들', 0, () => { const b = new Clay(); b.add('ball', '#eaf4ff', [0, .02, 0], [1.5, .1, .8]); man(b, 0, .04, -.12, 1.22); man(b, -.92, .04, .16, .74, .35); man(b, .92, .04, .16, .74, -.35); b.add('cyl', GOLD, [0, 1.93, -.12], [.27, .16, .27]); ring(6, (a, k) => { b.add('cone', GOLD, [C(a) * .23, 2.08, -.12 + S(a) * .23], [.075, .2, .075]).add('mini', k % 2 ? '#6fc3f0' : '#ff6f91', [C(a) * .23, 2.2, -.12 + S(a) * .23], .045); }, X); for (const [x, a] of [[-.92, .35], [.92, -.35]]) b.add('cone', x < 0 ? '#8a90ee' : '#7fd0a8', [x, 1.32, .16], [.17, .36, .17]).add('mid', '#ffffff', [x, 1.52, .16], .07); return b; }, 'snowy:10'],
});
export const SNOWPRIZE = Object.keys(DECOS).filter(k => /^snowy:/.test(DECOS[k][3])).map(k => [k, +DECOS[k][3].slice(6)]).sort((a, b) => a[1] - b[1]);
