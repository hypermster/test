// 꾸미기 물건의 틀. it(갈래, 등급, 이름표, 이름, 값, 부딪히는 반지름, 만드는 법, 고를 수 있는 색)
import * as THREE from '../vendor/three.module.min.js';
import { Clay, SHAPES, DECOS } from '../models.js';
export { THREE, SHAPES, DECOS };
export const TAU = 6.28319, C = Math.cos, S = Math.sin, INK = '#3a2a33', WOOD = '#c98f5e', WOOD2 = '#a8703f', LEAF = '#7cc668', LEAF2 = '#93d67a', STEM = '#63b35c', GOLD = '#ffd24a', CREAM = '#fff6ec';
export const PAL = ['#ff8fb0', '#f0604f', '#ff9f45', '#ffd24a', '#7cc668', '#6fc3f0', '#a98bf0', '#fff6ec'];
export const PALN = ['분홍', '빨강', '주황', '노랑', '초록', '하늘', '보라', '하양'];
const _c = new THREE.Color(), W = new THREE.Color('#fff');
export const up = (c, k = .45) => '#' + _c.set(c).lerp(W, k).getHexString(), dn = (c, k = .8) => '#' + _c.set(c).multiplyScalar(k).getHexString();
export const META = {};                         // 이름표 → { t 갈래, lv 등급, r 반지름, cols 색 }
export function it(t, lv, id, name, price, r, fn, cols = PAL) {
  DECOS[id] = [name, price, c => { const b = new Clay(), m = c || cols?.[0] || '#fff'; fn(b, m, up(m, .26), dn(m)); return b; }];
  META[id] = { t, lv, r, cols };
}
export const old = (t, lv, r, ids) => { for (const id of ids) META[id] = { t, lv, r, cols: null }; };
// 자주 쓰는 모양
export const spin = (n, f, off = 0) => { for (let k = 0; k < n; k++) f(k / n * TAU + off, k); };
export const tuft = (b, x, z, h = .25, col = STEM, n = 3) => spin(n, (a, k) => b.add('bit', k % 2 ? up(col, .1) : col, [x + C(a) * .07, h * .42, z + S(a) * .07], [.045, h * .55, .03], [S(a) * .45, 0, -C(a) * .45]), x * 7);
export const legs = (b, col, w, d, h, r = .06, y = 0) => { for (const x of [-w, w]) for (const z of [-d, d]) b.add('cyl', col, [x, y + h / 2, z], [r, h, r]); };
export const roof = (b, c, y, w, d, h, stripes = 6) => { for (let k = 0; k < stripes; k++) for (const s of [1, -1]) b.add('box', k % 2 ? '#fff' : c, [-w / 2 + (k + .5) * w / stripes, y, s * d / 4], [w / stripes, .08, d / 2 / C(h) + .06], [s * h, 0, 0]); };
export const face = (b, x, y, z, s = 1, blush = '#ff9fae') => { b.add('mini', INK, [x - .16 * s, y, z], [.045 * s, .07 * s, .03 * s]).add('mini', INK, [x + .16 * s, y, z], [.045 * s, .07 * s, .03 * s]).add('smile', INK, [x, y - .07 * s, z], [.05 * s, .045 * s, .04 * s], [0, 0, Math.PI]); for (const q of [-.28, .28]) b.add('mini', blush, [x + q * s, y - .09 * s, z - .01], [.07 * s, .045 * s, .02 * s]); };
export const win = (b, x, y, z, s = .5, ry = 0) => { const X = S(ry), Z = C(ry), o = (d, w, h, t, c) => b.add('box', c, [x + X * d, y, z + Z * d], [w, h, t], [0, ry, 0]); o(0, s, s, .08, '#fff'); o(.03, s * .76, s * .76, .06, '#9fdcf2'); o(.06, s * .09, s * .76, .05, '#fff'); o(.06, s * .76, s * .09, .05, '#fff'); };
export const door = (b, x, z, c, w = .6, h = 1) => b.add('box', c, [x, h / 2, z], [w, h, .1]).add('cyl', c, [x, h, z], [w / 2, .1, w / 2], [1.57, 0, 0]).add('mini', GOLD, [x + w * .3, h * .55, z + .07], .05);
