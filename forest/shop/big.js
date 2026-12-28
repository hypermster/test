// 앉고 타는 물건을 아이(키 1.9)에게 맞는 크기로 다시 맞춘다. 회전목마와 열기구, 그네와 시소, 자동차는 새로 만든다
import { THREE, SHAPES, DECOS, META, C, S, INK, GOLD, WOOD, WOOD2, up, dn, spin, face } from './base.js';
import { Clay } from '../models.js';
import { fuse, caroGeo, cupGeo, HR, HF } from '../town/art.js';
import { rideOf } from '../style/rides.js';
const X = 1.5708, TAU = 6.28319, RB = ['#ff7f7a', '#ffb04d', '#ffe27a', '#8fd68a', '#7fc8f0', '#b79af0'], torus = (r, t, n = 40) => new THREE.TorusGeometry(r, t, 8, n);
const GROW = { h_chair: 1.32, h_sofa: 1.25, h_rock: 1.32, h_stool: 1.25, h_throne: 1.3, h_bed: 1.35, h_hammock: 1.3, h_table: 1.15, h_ptable: 1.2, h_dress: 1.15, w_sunbed: 1.4, w_shell: 1.25, w_tube: 1.42, d_moon: 1.12, y_swing: 1.4, y_slide: 1.35, y_seesaw: 1.35, y_spring: 1.15, y_round: 1.4, y_car: 1.42, y_bike: 1.42 };
export const sizeOf = k => GROW[k] || 1;
const own = (k, cols, fn) => { DECOS[k][2] = c => { const b = new Clay(), m = c || cols; fn(b, m, up(m, .26), dn(m)); return b; }; };

/* ---------- 움직이는 부분이 따로 있는 것: [가만히 있는 몸, 움직이는 부분, 그 부분이 매달린 자리들] ---------- */
const frame = (b, c) => { for (const x of [-1.05, 1.05]) b.limb(c, [[x, 0, .82, .08], [x, 2.2, 0, .075]], 4, 10).limb(c, [[x, 0, -.82, .08], [x, 2.2, 0, .075]], 4, 10); b.add('tube', c, [0, 2.2, 0], [.08, 2.3, .08], [0, 0, X]); spin(5, (a, k) => b.add('bit', RB[k], [-.9 + k * .45, 2.32, .02], .08)); };
const swing = (b, c, h, x = 0, y = 0) => { b.add('box', h, [x, y - 1.72, 0], [.62, .07, .36]); for (const q of [-.27, .27]) b.add('stem', '#8a7a82', [x + q, y - .86, 0], [.018, 1.74, .018]); };
const stand = b => b.add('cone', '#fff', [0, .28, 0], [.42, .56, .42]).add('bit', GOLD, [0, .56, .2], .07);
const plank = (b, c, h) => { b.add('box', c, [0, 0, 0], [2.8, .1, .36]); for (const s of [1, -1]) b.add('box', h, [s * 1.16, .08, 0], [.44, .08, .46]).add(new THREE.TorusGeometry(.15, .035, 6, 8, Math.PI), '#fff', [s * .82, .05, 0], 1, [0, X, 0]); };
const part = (c, f) => { const b = new Clay(); f(b, c, up(c, .26), dn(c)); return b; };
export const MOVE = { y_swing: { body: c => part(c, frame), limb: c => part(c, (b, c, h) => swing(b, c, h)), at: [[-.5, 2.2, 0], [.5, 2.2, 0]] }, y_seesaw: { body: c => part(c, stand), limb: c => part(c, plank), at: [[0, .56, 0]] } };
own('y_swing', '#ff8fb0', (b, c, h) => { frame(b, c); swing(b, c, h, -.5, 2.2); swing(b, c, h, .5, 2.2); });
own('y_seesaw', '#ff8fb0', (b, c, h) => { stand(b); b.add('box', c, [0, .56, 0], [2.8, .1, .36], [0, 0, .16]); for (const s of [1, -1]) b.add('box', h, [s * 1.15, .64 + s * .185, 0], [.44, .08, .46], [0, 0, .16]).add(new THREE.TorusGeometry(.15, .035, 6, 8, Math.PI), '#fff', [s * .82, .61 + s * .13, 0], 1, [0, X, 0]); });

/* ---------- 지붕 없는 자동차: 몸통 속에 쏙 들어가 앉는다 ---------- */
own('y_car', '#ff8fb0', (b, c, h, d) => {
  b.add('ball', c, [0, .55, 0], [.7, .4, 1.18]).add('ball', h, [0, .72, -.72], [.5, .36, .42]).add('ball', '#fff3df', [0, .86, -.02], [.44, .1, .5]).add(torus(.44, .055), h, [0, .87, -.02], [1, 1.14, 1], [X, 0, 0]).add('ball', '#ffffff', [0, 1, -.52], [.36, .26, .1], [-.2, 0, 0]);
  b.add('box', '#bfe9f7', [0, .98, .62], [.8, .2, .03], [-.6, 0, 0]).add('tube', '#fff', [0, 1.07, .56], [.032, .84, .032], [0, 0, X]).add(torus(.14, .03, 20), INK, [0, .95, .38], 1, [-.9, 0, 0]);
  for (const x of [-.62, .62]) for (const z of [-.68, .72]) b.add('ring', '#5a4a58', [x, .28, z], [.24, .24, .24], [0, X, 0]).add('tube', '#fff', [x, .28, z], [.15, .1, .15], [0, 0, X]);
  b.pair('lo', '#fff3b0', [.36, .62, 1.06], [.13, .13, .08]).add('smile', INK, [0, .5, 1.15], [.13, .1, .1], [.1, 0, Math.PI]).add('box', '#fff', [0, .3, 1.04], [.9, .12, .2]).add('box', '#fff', [0, .3, -1.08], [.9, .12, .16]);
});

/* ---------- 회전목마: 놀이동산의 것을 마당에 맞게 줄인 것 ---------- */
const K = .72; let ring = null;
DECOS.carousel[2] = () => ({ build: () => ring ??= fuse([[caroGeo(), 0, 0, 0, K], ...[0, 1, 2, 3, 4, 5].map(k => { const a = k / 6 * TAU; return [k % 3 === 1 ? cupGeo(k === 1 ? '#8fd0f5' : '#ffc45e') : rideOf('pony', [0, 0, 1, 2, 0, 3][k]), S(a) * HR * K, C(a) * HR * K, a + X, K, (HF + (k % 3 === 1 ? 0 : .1 + (k % 2) * .16)) * K]; })]) });
export const HORSE = [(HF + .1 + 1.12) * K, HR * K];

/* ---------- 열기구: 바구니 안에 온몸이 들어간다 ---------- */
DECOS.balloon[2] = () => {
  const b = new Clay(), Q = ['#ff7f7a', '#ffd24a', '#8fd68a', '#7fc8f0', '#b79af0', '#fff3df'], P = [[.0001, .1], [.62, .1], [.74, .3], [.82, .95]], I = [[.76, .95], [.68, .32], [.0001, .16]], lathe = q => new THREE.LatheGeometry(q.map(p => new THREE.Vector2(...p)), 32);
  for (let k = 0; k < 12; k++) b.add(new THREE.SphereGeometry(1, 5, 16, k * TAU / 12, TAU / 12), Q[k % 6], [0, 4.55, 0], [1.75, 1.85, 1.75]);
  b.add('taper', '#fff3df', [0, 2.84, 0], [.66, .36, .66], [Math.PI, 0, 0]).add(torus(1.28, .07, 48), '#ff8fa8', [0, 3.29, 0], 1, [X, 0, 0]).add('ball', '#fff', [0, 6.42, 0], .13);
  for (let k = 0; k < 12; k++) { const a = k * TAU / 12; b.add('ball', k % 2 ? '#ffffff' : '#ff8fa8', [S(a) * 1.27, 3.16, C(a) * 1.27], [.32, .2, .06], [0, a, 0]); }
  b.add(lathe(P), '#d99e5f').add(lathe(I), '#f0cfa0').add(torus(.79, .075, 36), '#b97b45', [0, .97, 0], 1, [X, 0, 0]).add(torus(.8, .035, 36), '#b97b45', [0, .62, 0], 1, [X, 0, 0]).add(SHAPES.heart, '#ff6f91', [0, .56, .8], .2, [-.1, 0, 0]);
  for (let k = 0; k < 4; k++) { const a = k * X + .785; b.limb('#8a6248', [[C(a) * .78, .98, S(a) * .78, .03], [C(a) * .66, 2.7, S(a) * .66, .03]], 3, 7).add('ball', '#f6dfb4', [C(a) * .86, .74, S(a) * .86], [.13, .17, .13]); }
  return b;
};
for (const k in GROW) { const f = DECOS[k][2], s = GROW[k]; META[k].r *= s; DECOS[k][2] = c => { const b = f(c); for (let i = 0; i < b.p.length; i++) b.p[i] *= s; return b; }; }
