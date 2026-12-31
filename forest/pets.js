// 동물 친구 꾸미기: 머리에 쓰는 것(h)과 목에 두르는 것(n)
import * as THREE from './vendor/three.module.min.js';
import { Clay, SHAPES, MAT, finely } from './models.js';
import { worn } from './coat.js';
import { SPOT, NECK, hug } from './neck.js';
import { WEAR, SEW, sewn, clothe } from './cloth.js';
import { PAL } from './shop/index.js';
const TAU = 6.28319, C = Math.cos, S = Math.sin, _c = new THREE.Color();
const dn = (c, k = .78) => '#' + _c.set(c).multiplyScalar(k).getHexString(), up = (c, k = .4) => '#' + _c.set(c).lerp(new THREE.Color('#fff'), k).getHexString();
const torus = (r, t, n = 24) => new THREE.TorusGeometry(r, t, 7, n), FLAT = [1.5708, 0, 0];
const RED = ['#ff6f91', ...PAL.filter(c => c !== '#ff6f91')].slice(0, 7);
/* [이름, 자리, 값, 얻는 비밀, 색들, 만드는 법]. 자리: t = 정수리, s = 귀 옆, n = 목 */
export const PETS = {
  bow: ['큰 리본', 's', 0, '', RED, (b, c) => { for (const s of [1, -1]) b.add('mid', c, [s * .125, .02, 0], [.125, .095, .055], [0, 0, s * .32]).add('mini', dn(c), [s * .1, .015, .035], [.06, .04, .03], [0, 0, s * .3]).add('mid', dn(c, .88), [s * .06, -.1, -.01], [.045, .1, .025], [0, 0, s * .45]); return b.add('mid', up(c, .25), [0, .01, .035], [.05, .058, .045]); }],
  pin: ['꽃핀', 's', 0, '', RED, (b, c) => b.add(SHAPES.flower, c, [0, 0, 0], [.13, .13, .1], [0, 0, .2]).add('mid', '#ffd24a', [0, 0, .025], [.05, .05, .035]).add('mid', '#8fd07a', [.13, -.08, -.01], [.07, .035, .02], [0, 0, -.6])],
  party: ['고깔모자', 't', 40, '', RED, (b, c, h) => { b.add('cone', c, [0, .23, 0], [.2, .5, .2]).add(torus(.195, .03), h, [0, 0, 0], 1, FLAT); for (let k = 0; k < 12; k++) { const y = .07 + (k % 4) * .1, a = k * 2.4, r = .2 * (1 - (y + .02) / .5); b.add('bit', k % 2 ? '#fff' : '#ffd24a', [C(a) * r, y, S(a) * r], .025); } return b.add('mini', '#fff', [0, .49, 0], .065); }],
  straw: ['밀짚모자', 't', 50, '', ['#ff6f91', '#6fc3f0', '#8fd07a', '#ffb347', '#b78cf0'], (b, c) => { b.add('disc', '#f0cf86', [0, .015, 0], [.43, .03, .43]).add('disc', '#dcb568', [0, .035, 0], [.36, .015, .36]).add('dome', '#f5da98', [0, .02, 0], [.255, .24, .255]).add(torus(.25, .032), c, [0, .06, 0], 1, FLAT); for (const y of [.13, .19]) b.add(torus(.25 * Math.sqrt(1 - (y / .26) ** 2) + .004, .008), '#dcb568', [0, y, 0], 1, FLAT); return b.add('mid', c, [.2, .07, .17], [.07, .05, .035], [0, .8, .3]).add('mid', c, [.13, .07, .22], [.07, .05, .035], [0, .5, -.3]); }],
  beret: ['베레모', 't', 60, '', RED, (b, c) => b.add('ball', c, [.05, .055, 0], [.34, .1, .32], [0, 0, -.18]).add(torus(.23, .032), dn(c), [0, 0, 0], 1, FLAT).add('stem', dn(c), [.06, .17, 0], [.018, .07, .018])],
  knit: ['털모자', 't', 70, '', RED, (b, c) => { b.add('dome', c, [0, .01, 0], [.29, .27, .29]).add(torus(.275, .062, 28), '#fff', [0, .02, 0], [1, 1, .9], FLAT); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; b.add('bit', up(c, .3), [C(a) * .235, .16, S(a) * .235], [.045, .026, .045]); } b.add('mid', '#fff', [0, .31, 0], .1); return b; }],
  chef: ['요리사 모자', 't', 90, '', null, b => { b.add('cyl', '#ffffff', [0, .08, 0], [.21, .18, .21]).add(torus(.21, .018), '#ff8fae', [0, .03, 0], 1, FLAT); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.add('mid', k % 2 ? '#fdf7f3' : '#ffffff', [C(a) * .15, .25, S(a) * .15], [.13, .12, .13]); } return b.add('mid', '#ffffff', [0, .3, 0], .15); }],
  witch: ['마법사 모자', 't', 120, '', ['#7f6fd6', '#4f6fc9', '#d05f9a', '#4fa38f', '#51406b'], (b, c) => b.add('disc', c, [0, .012, 0], [.42, .028, .42]).add('cone', c, [0, .22, 0], [.235, .44, .235]).add('cone', c, [.055, .44, -.02], [.085, .2, .085], [0, 0, -.65]).add(torus(.215, .03), '#ffd24a', [0, .045, 0], 1, FLAT).add(SHAPES.star, '#ffe27a', [.13, .48, 0], [.055, .055, .05]).add(SHAPES.star, '#ffe27a', [0, .19, .145], [.045, .045, .03], [-.45, 0, 0]).add(SHAPES.star, '#ffe27a', [-.12, .29, .05], [.03, .03, .03], [0, -.9, 0])],
  sprout: ['머리 위 새싹', 't', 0, 'bloom', ['#7ccf5c', '#ff9fc0', '#ffd24a', '#7fc8f0'], (b, c) => { b.add('stem', '#5fae4a', [0, .1, 0], [.022, .22, .022]); for (const s of [1, -1]) b.add('mid', c, [s * .12, .235, 0], [.13, .035, .075], [0, 0, s * .42]).add('bit', up(c, .4), [s * .12, .255, .005], [.09, .012, .02], [0, 0, s * .42]); return b.add('mini', '#8a6248', [0, .01, 0], [.07, .025, .07]); }],
  mush: ['버섯 모자', 't', 0, 'piano', ['#f0604f', '#6fa8e8', '#b78cf0', '#ffb347'], (b, c) => { b.add('dome', c, [0, .01, 0], [.36, .29, .36]).add('disc', '#fff3e0', [0, .008, 0], [.335, .03, .335]); [[0, .3, 0, .085], [.2, .2, .15, .07], [-.21, .19, .13, .075], [.02, .16, .29, .06], [.18, .17, -.2, .065], [-.17, .2, -.17, .06]].forEach(([x, y, z, r]) => b.add('bit', '#fff', [x, y, z], [r, r * .55, r])); return b; }],
  berry: ['딸기 모자', 't', 0, 'chest', ['#f2475a', '#ff9fc0', '#fff1e0'], (b, c) => { b.add('dome', c, [0, 0, 0], [.29, .32, .29]); for (let k = 0; k < 14; k++) { const y = .05 + (k % 3) * .075, a = k * 2.4, r = .29 * Math.sqrt(1 - (y / .32) ** 2) + .004; b.add('bit', '#ffe9a0', [C(a) * r, y, S(a) * r], [.017, .025, .017]); } for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.add('mini', '#66b84f', [C(a) * .11, .29, S(a) * .11], [.1, .025, .045], [0, -a, -.45]); } return b.add('stem', '#4f9a3f', [0, .36, 0], [.022, .1, .022]); }],
  wreath: ['꽃 화관', 't', 0, 'clover', null, b => { b.add(torus(.27, .03), '#7cc05a', [0, .02, 0], 1, FLAT); const F = ['#ff8fb0', '#ffffff', '#ffd24a', '#b79af0', '#8fd0f5']; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + .3, x = C(a) * .275, z = S(a) * .275; for (let e = 0; e < 5; e++) { const q = e / 5 * TAU; b.add('bit', F[k % 5], [x + C(q) * .042, .05 + (k % 2) * .015, z + S(q) * .042], [.036, .024, .036]); } b.add('bit', k % 5 === 2 ? '#ff8a3c' : '#ffd24a', [x, .072 + (k % 2) * .015, z], .023); } return b; }],
  star: ['별 안테나', 't', 0, 'wish', ['#ffd24a', '#ff8fb0', '#8fd0f5', '#b79af0'], (b, c) => { for (const s of [1, -1]) { for (let k = 0; k < 6; k++) b.add('bit', '#8a7f9c', [s * (.09 + k * .02), .02 + k * .045, 0], .02); b.add(SHAPES.star, c, [s * .2, .33, 0], [.1, .1, .1], [0, 0, -s * .25]); } return b.add('box', '#8a7f9c', [0, .012, 0], [.24, .025, .04]); }],
  frog: ['개구리 모자', 't', 0, 'frog', ['#86cf63', '#ffd24a', '#ff9fc0'], (b, c) => { b.add('dome', c, [0, 0, 0], [.31, .25, .31]); for (const s of [1, -1]) b.add('mid', c, [s * .15, .24, .08], .09).add('mini', '#fff', [s * .155, .25, .135], [.058, .058, .035]).add('bit', '#3a2a33', [s * .155, .25, .165], [.03, .034, .018]).add('bit', '#ff9fae', [s * .2, .11, .235], [.035, .022, .015]); return b.add(new THREE.TorusGeometry(.09, .011, 5, 12, Math.PI), '#4f7f3f', [0, .13, .275], 1, [-.35, 0, Math.PI]).add('disc', dn(c), [0, .01, .2], [.2, .025, .17]); }],
  tie: ['나비넥타이', 'n', 0, '', RED, (b, c) => { for (const s of [1, -1]) b.add('mid', c, [s * .085, 0, .02], [.085, .062, .035], [0, 0, s * .18]).add('bit', dn(c), [s * .06, 0, .05], [.035, .02, .012]); return b.add('mid', dn(c, .9), [0, 0, .035], [.032, .04, .03]); }],
  bell: ['방울 목걸이', 'n', 40, '', RED, (b, c, h, r, low, k) => (NECK[k] ? b.add(hug(k, .026, .032, .012), c, [0, 0, 0]) : b.add(torus(r, .03, 30), c, [0, .02 + r * .24, -r * .95], 1, [1.82, 0, 0])).add('mid', '#ffd24a', [0, -.045, .035], .062).add('mini', '#a8791e', [0, -.07, .085], [.022, .014, .012]).add('bit', '#fff3c0', [-.02, -.02, .085], [.02, .014, .01])],
  scarf: ['목도리', 'n', 60, '', RED, (b, c, h, r, low, k) => { (NECK[k] ? b.add(hug(k, .05, .066, .026), c, [0, 0, 0]) : b.add(torus(r * .98, .065, 30), c, [0, .02 + r * .2, -r * .95], 1, [1.78, 0, 0])).add('mid', c, [.1, -.02, .02], [.075, .06, .05]); for (let k = 0; k < (low ? 2 : 4); k++) b.add('box', k % 2 ? up(c, .55) : c, [.13, -.07 - k * .055, .045 - k * .004], [.1, .058, .04], [-.1, 0, .12]); return b; }],
};
/* 왕관: 물결치는 테두리를 둥글게 두른 진짜 입체. 어느 쪽에서 봐도 머리에 꼭 앉는다. 고르는 물건이 아니라 「왕관 친구」만 쓴다 */
const wall = () => {
  const N = 80, P = [], I = [], tip = a => .115 + .15 * Math.pow(.5 + .5 * C(a * 5), 1.35), at = (a, f, d) => { const h = tip(a) * f, r = .178 + .052 * Math.pow(h / .265, 1.3) + d; return [S(a) * r, h, C(a) * r]; };
  const ring = [[0, .012], [.3, .013], [.6, .013], [.86, .011], [.97, .007], [1, 0], [.97, -.007], [.86, -.011], [.6, -.013], [.3, -.013], [0, -.012]];
  for (let k = 0; k <= N; k++) for (const [f, d] of ring) P.push(...at(k / N * TAU, f, d));
  for (let k = 0; k < N; k++) for (let j = 0; j < ring.length - 1; j++) { const a = k * ring.length + j, b = a + ring.length; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
};
const CROWN = ['왕관', 't', 0, '', null, b => {
  b.add(wall(), '#f2b632').add(torus(.186, .021, 40), '#ffd35c', [0, .018, 0], 1, FLAT);
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; b.add('mini', '#ffdf7c', [S(a) * .236, .287, C(a) * .236], .036); if (k) b.add('mini', '#ffe9a6', [S(a) * .2, .1, C(a) * .2], [.02, .026, .02]); }
  return b.add('mini', '#ffdf7c', [0, .1, .19], [.04, .05, .02]).add('mini', '#e63b55', [0, .1, .2], [.029, .038, .022]).add('bit', '#ffc3cc', [-.009, .114, .219], [.008, .009, .005]);
}];
const SEAT = { rabbit: [1.02, .17, .74, .05], deer: [1.17, .13, .74], cat: [1.22, .13, .82, .13], fox: [1.2, .11, .78], squirrel: [1.33, .09, .8, .2], hamster: [1.17, .06, .88, .2], unicorn: [1.23, -.06, .8], bear: [1.2, .05, .8], sheep: [1.27, .13, .95, .16] };      // 왕관만의 자리 [높이, 앞뒤, 크기, 앞으로 당김]. 없으면 모자 자리
/* 아기 친구만 쓰는 것: 턱받이와 머리 위 새싹 (한 잎 → 두 잎 → 하트 꽃). 고르는 물건이 아니다 */
const stalk = (b, h) => b.add('stem', '#5fae4a', [0, h / 2 - .05, 0], [.024, h + .08, .024]).add('mini', '#5fae4a', [0, .004, 0], [.042, .03, .042]), BIB = ['#ffb3c7', '#ffd873', '#a8d6f8', '#cbb6f5', '#a9e3c6'];
const BABY = {
  _bud0: ['', 't', 0, '', null, b => stalk(b, .17).add('mid', '#8fdc6f', [.075, .2, 0], [.1, .035, .06], [0, 0, .75]).add('bit', '#c9f2ae', [.08, .222, .005], [.06, .012, .018], [0, 0, .75])],
  _bud1: ['', 't', 0, '', null, b => { stalk(b, .24); for (const s of [1, -1]) b.add('mid', '#7ccf5c', [s * .125, .265, 0], [.14, .038, .08], [0, 0, s * .42]).add('bit', '#c0efa4', [s * .125, .287, .005], [.095, .012, .022], [0, 0, s * .42]); return b; }],
  _bloom: ['', 't', 0, '', null, b => { stalk(b, .3); for (const s of [1, -1]) b.add('mid', '#7ccf5c', [s * .11, .16, 0], [.12, .034, .07], [0, 0, s * .5]); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.add('mid', '#ffd3e0', [C(a) * .1, .345, S(a) * .1], [.085, .03, .06], [0, -a, .3]); } return b.add(SHAPES.heart, '#ff6f94', [0, .47, 0], [.15, .15, .13]); }],
  _bib: ['', 'n', 0, '', BIB, (b, c, h, r, low, k) => { const y = low ? -.075 : -.105, v = low ? .085 : .115; (NECK[k] ? b.add(hug(k, .024, .03, .012), c, [0, 0, 0]) : b.add(torus(r, .028, 30), c, [0, .02 + r * .24, -r * .95], 1, [1.82, 0, 0])).add('mid', '#ffffff', [0, y, .02], [.16, v + .015, .03], [-.22, 0, 0]).add('mid', c, [0, y, .034], [.14, v - .005, .026], [-.22, 0, 0]); return b.add(SHAPES.heart, '#ffffff', [0, y - .005, .064], [.042, .042, .02], [-.22, 0, 0]); }],
};
/* 옷 (자리 'b'). 색 단추에는 바탕과 테두리 두 빛깔을 같이 보여 준다 */
PETS.c_sew = ['내가 만드는 옷', 'b', 90, '', null]; for (const id in WEAR) { const [n, p, s, C] = WEAR[id]; PETS[id] = [n, 'b', p, s, C.map(c => `linear-gradient(135deg,${c[0]} 54%,${c[3] || (c[0] === c[2] ? c[1] : c[2])} 54%)`)]; }
export const goodsOf = id => sewn(id) ? 'c_sew' : id;      // 내가 만든 옷은 재봉틀 하나로 친다
const item = id => id === '_crown' ? CROWN : BABY[id] || PETS[id];
/* 다 키운 아기의 차림: 하트 꽃과 턱받이. 옷을 입으면 턱받이는 벗는다. 옷장에서 고른 것(q.look)이 먼저다 */
export const kidLook = (q, i = 0) => ({ h: '_bloom', n: q?.look?.b ? '' : '_bib', nc: q?.c ?? i, ...q?.look });
export const spotOf = id => /[nb]/.test(PETS[id][1]) ? PETS[id][1] : 'h', petIds = s => Object.keys(PETS).filter(k => spotOf(k) === s);
const geos = {}, geo = (id, i, r, low, k) => { const P = item(id), c = P[4]?.[(i || 0) % P[4].length] || '#fff'; return geos[id + c + (P[1] === 'n' ? r + '' + low + (NECK[k] ? k : '') : '')] ??= finely(() => P[5](new Clay(), c, up(c), r, low, k), 2.5).build(); };
export const petItem = (id, i) => { const m = new THREE.Mesh(geo(id, i, .3), MAT.soft); return m; };
export const hasPet = (V, id) => !PETS[id][2] && !PETS[id][3] || !!V.hats?.[id];
// 친구에게 씌운다. L = { h, hc, n, nc }. 이미 쓴 것은 벗기고 다시 씌운다
export function dressPet(m, kind, L) {
  for (const o of m.userData.wearing || []) { o.removeFromParent(); o.material.dispose(); } const on = m.userData.wearing = [], P = SPOT[kind], fit = m.userData.coat?.fit; clothe(m, kind, L?.b === 'c_sew' ? SEW.first : L?.b, L?.bc); if (!P || !fit || !L) return m;
  for (const s of ['h', 'n']) { const id = L[s], it = item(id); if (!it) continue; const t = it[1], seat = it === CROWN ? SEAT[kind] || [P.top[0] - .03, P.top[1], P.top[2] * .95] : 0, at = seat || P.top, o = new THREE.Mesh(geo(id, L[s + 'c'], P.neck[2], P.neck[0] < .3, kind), worn(fit, seat ? seat[3] || .12 : .07)), bone = t === 'n' ? m.bones.body : m.bones.head, a = bone.userData.at; o.castShadow = t !== 'n'; o.frustumCulled = false; o.userData.worn = true; o.onBeforeRender = (r, sc, cam) => o.material.userData.aim(cam);
    if (t === 't') { o.position.set(0, at[0] - a.y, at[1] - a.z); o.scale.setScalar(at[2]); if (!seat) o.rotation.x = at[3] || 0; } else if (t === 's') { o.position.set(P.side[0] - a.x, P.side[1] - a.y, P.side[2] - a.z); o.rotation.set(-.35, .35, -.5); } else { o.position.set(0, P.neck[0] - a.y, P.neck[1] - a.z); }
    bone.add(o); on.push(o); }
  return m;
}
