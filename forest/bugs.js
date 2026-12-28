// 곤충: 살금살금 다가가 잡고, 도감에 모으고, 우리 마을에 풀어 놓는다
import * as THREE from './vendor/three.module.min.js';
import { Clay, SHAPES, MAT, DECOS } from './models.js';
import { INK, GOLD, up, dn, spin } from './shop/base.js';
import { tr } from './lang.js';
import './decos.js';
const C = Math.cos, S = Math.sin, X = 1.5708, RB = ['#ff7f7a', '#ffb04d', '#ffe27a', '#8fd68a', '#7fc8f0', '#b79af0'], rnd = (a, b) => a + Math.random() * (b - a), clay = () => new Clay();
/* ---------- 모양: 앞은 +z. 날개는 따로 만들어 펄럭인다 ---------- */
const eyes = (b, x, y, z, r = .045) => b.add('mini', INK, [x, y, z], r).add('mini', INK, [-x, y, z], r).add('bit', '#ff9fae', [x * 1.35, y - r * 1.3, z - .01], [r * .9, r * .5, r * .4]).add('bit', '#ff9fae', [-x * 1.35, y - r * 1.3, z - .01], [r * .9, r * .5, r * .4]);
const horns = (b, c, y, z, L = .22, tip = c) => { for (const s of [1, -1]) b.add('stem', c, [s * .07, y + L * .42, z + L * .3], [.011, L, .011], [.6, 0, -s * .35]).add('bit', tip, [s * (.07 + L * .17), y + L * .85, z + L * .57], .028); };
const feet = (b, c, y, w, n = 3, L = .14, gap = .13) => { for (let k = 0; k < n; k++) for (const s of [1, -1]) b.add('stem', c, [s * (w + L * .3), y, (k - (n - 1) / 2) * gap], [.016, L * 1.5, .016], [0, 0, s * .8]); };
const wingPair = fn => { const L = clay(), R = clay(); fn(R, 1); fn(L, -1); return [R, L]; };
// 나비: 위아래 날개와 무늬
const fly = (c, c2 = up(c, .5), o = {}) => ({ body: () => { const b = clay().add('lo', o.body || '#6a5560', [0, 0, -.08], [.055, .055, .24]).add('lo', o.body || '#6a5560', [0, .03, .2], .085); eyes(b, .045, .05, .27, .026); horns(b, o.body || '#6a5560', .08, .22, .22); return b; },
  wings: () => wingPair((b, s) => { const e = o.edge || dn(c, .78); b.add('lo', e, [s * .27, 0, .1], [.27, .018, .24], [0, s * .45, 0]).add('lo', c, [s * .26, .008, .1], [.225, .02, .195], [0, s * .45, 0]).add('lo', e, [s * .2, -.005, -.19], [.2, .018, .19], [0, -s * .5, 0]).add('lo', c2, [s * .195, .004, -.185], [.16, .02, .15], [0, -s * .5, 0]);
    if (o.spot) b.add('bit', o.spot, [s * .33, .022, .14], [.065, .012, .065]).add('bit', o.spot, [s * .22, .022, .2], [.035, .012, .035]).add('bit', o.spot, [s * .2, .02, -.2], [.05, .012, .05]); if (o.bar) for (let k = 0; k < 3; k++) b.add('bit', o.bar, [s * (.17 + k * .1), .024, .12 - k * .02], [.016, .01, .12 - k * .02], [0, s * .3, 0]); if (o.shape) b.add(SHAPES[o.shape], o.sc || '#fff', [s * .28, .02, .12], [.085, .085, .06], [-X, 0, 0]); if (o.tail) b.add('bit', e, [s * .2, -.005, -.4], [.035, .014, .12], [0, -s * .2, 0]); if (o.rain) RB.forEach((q, k) => b.add('bit', q, [s * (.09 + k * .072), .024, .12 - k * .008], [.034, .01, .13], [0, s * .2, 0])); }), flap: 9 });
const moth = (c, c2, o = {}) => ({ body: () => { const b = clay(); for (let k = 0; k < 4; k++) b.add('mini', k % 2 ? c2 : '#fff8f0', [0, 0, .06 - k * .1], [.1 - k * .012, .095 - k * .012, .085]); b.add('lo', '#fff8f0', [0, .03, .2], .12); eyes(b, .06, .05, .3, .032); for (const s of [1, -1]) for (let k = 0; k < 4; k++) b.add('bit', c2, [s * (.06 + k * .035), .15 + k * .035, .24 + k * .02], [.05 - k * .008, .014, .02], [0, 0, s * .5]); return b; }, wings: () => wingPair((b, s) => { b.add('lo', c, [s * .27, 0, .02], [.29, .022, .26], [0, s * .75, 0]).add('lo', c2, [s * .2, .004, -.2], [.18, .022, .17], [0, -s * .3, 0]).add('bit', '#fff', [s * .3, .024, .06], [.07, .012, .07]).add('bit', o.dot || dn(c, .7), [s * .3, .034, .06], [.035, .01, .035]); }), flap: 7 });
const dragon = (c, c2 = up(c, .3), wing = '#dff3fb') => ({ body: () => { const b = clay().add('lo', c, [0, 0, .12], [.1, .1, .14]); for (let k = 0; k < 6; k++) b.add('bit', k % 2 ? c2 : c, [0, 0, -.06 - k * .1], [.045, .045, .06]); b.add('lo', c2, [0, .02, .28], .1); b.add('lo', INK, [.075, .05, .32], .055).add('lo', INK, [-.075, .05, .32], .055).add('bit', '#fff', [.09, .08, .36], .018).add('bit', '#fff', [-.06, .08, .36], .018); return b; }, wings: () => wingPair((b, s) => b.add('mini', wing, [s * .33, .02, .16], [.33, .012, .07], [0, s * -.12, 0]).add('mini', wing, [s * .31, .02, .02], [.3, .012, .075], [0, s * .16, 0]).add('bit', c, [s * .58, .03, .2], [.04, .01, .03]).add('bit', c, [s * .54, .03, -.04], [.04, .01, .03])), flap: 26 });
const bee = (c = '#ffd24a', c2 = '#5a4048', o = {}) => ({ body: () => { const b = clay(); [c, c2, c, c2].forEach((q, k) => b.add('lo', q, [0, 0, .1 - k * .1], [.15 - (k > 2) * .05 - (k === 0) * .01, .14 - (k > 2) * .05, .085])); b.add('lo', c, [0, .02, .22], .125).add('cone', c2, [0, 0, -.32], [.03, .08, .03], [-X, 0, 0]); eyes(b, .055, .05, .325, .032); horns(b, c2, .1, .24, .15); if (o.shape) b.add(SHAPES[o.shape], '#fff', [0, .15, 0], .06, [-X, 0, 0]); return b; }, wings: () => wingPair((b, s) => b.add('mini', '#eaf7fc', [s * .17, .12, .02], [.17, .014, .1], [0, s * .3, s * .3])), flap: 34 });
const ladybug = (c, o = {}) => ({ body: () => { const b = clay().add('ball', c, [0, .13, -.02], [.24, .19, .27]).add('lo', o.head || INK, [0, .13, .22], [.14, .13, .12]).add('box', o.head || INK, [0, .29, -.05], [.014, .06, .4], [.15, 0, 0]); eyes(b, .06, .17, .31, .03); if (!o.head) b.add('bit', '#fff', [.065, .18, .315], .034).add('bit', '#fff', [-.065, .18, .315], .034).add('bit', INK, [.065, .18, .345], .017).add('bit', INK, [-.065, .18, .345], .017); (o.dots || [[.1, .07], [-.1, .07], [.15, -.06], [-.15, -.06], [.09, -.17], [-.09, -.17], [0, .15]]).forEach(([x, z], k) => { const y = .13 + .19 * Math.sqrt(Math.max(0, 1 - (x / .24) ** 2 - ((z + .02) / .27) ** 2)); b.add('bit', o.dot === 'rain' ? RB[k % 6] : o.dot || INK, [x, y, z], [.042, .022, .042], [z * 2, 0, -x * 3]); }); horns(b, o.head || INK, .24, .24, .12); feet(b, INK, .06, .18); return b; } });
const beetle = (c, o = {}) => ({ body: () => { const h = up(c, .3), b = clay().add('ball', c, [0, .15, -.08], [.23, .17, .3]).add('lo', c, [0, .15, .2], [.2, .14, .13]).add('lo', dn(c, .85), [0, .14, .34], [.13, .11, .1]).add('bit', h, [.09, .28, 0], [.045, .02, .11], [0, .1, -.3]).add('box', dn(c, .6), [0, .3, -.1], [.012, .05, .42], [0, 0, 0]); eyes(b, .06, .19, .43, .026); feet(b, dn(c, .6), .07, .19, 3, .18, .17);
  if (o.horn === 'rhino') { b.add('stem', dn(c, .8), [0, .33, .53], [.045, .42, .045], [.75, 0, 0]).add('stem', dn(c, .8), [.07, .53, .7], [.032, .19, .032], [.7, 0, -.8]).add('stem', dn(c, .8), [-.07, .53, .7], [.032, .19, .032], [.7, 0, .8]).add('stem', dn(c, .8), [0, .36, .28], [.035, .2, .035], [.5, 0, 0]); } if (o.horn === 'stag') for (const s of [1, -1]) b.add('bit', dn(c, .8), [s * .1, .15, .52], [.045, .04, .15], [0, s * .5, 0]).add('bit', dn(c, .8), [s * .11, .15, .68], [.04, .035, .12], [0, -s * .5, 0]).add('bit', dn(c, .8), [s * .06, .15, .56], [.045, .02, .02]);
  if (o.long) for (const s of [1, -1]) for (let k = 0; k < 7; k++) b.add('bit', k % 2 ? '#fff' : dn(c, .7), [s * (.1 + k * .055), .24 + S(k * .5) * .08, .38 - k * k * .014], [.036, .014, .014], [0, s * k * .16, 0]); if (o.stripe) for (const z of [.06, -.07, -.2]) { const q = Math.sqrt(1 - ((z + .08) / .3) ** 2); b.add('ball', o.stripe, [0, .15, z], [.232 * q + .006, .172 * q + .006, .026]); } if (o.shine) b.add('ball', o.shine, [.045, .168, -.1], [.17, .163, .22]).add('bit', '#fff', [-.09, .29, .03], [.05, .016, .07], [0, 0, .3]); if (o.shape) b.add(SHAPES[o.shape], '#fff', [0, .32, -.1], .09, [-X, 0, 0]); return b; } });
const hopper = (c, o = {}) => ({ body: () => { const h = up(c, .25), b = clay().add('lo', c, [0, .17, -.08], [.1, .11, .32], [.12, 0, 0]).add('lo', c, [0, .23, .22], [.11, .12, .11]).add('mini', h, [.06, .22, -.16], [.045, .1, .28]).add('mini', h, [-.06, .22, -.16], [.045, .1, .28]); eyes(b, .065, .27, .3, .034); horns(b, dn(c), .32, .26, o.long ? .42 : .16); for (const s of [1, -1]) b.add('bit', dn(c, .9), [s * .15, .25, -.16], [.04, .06, .2], [-.8, 0, 0]).add('stem', dn(c, .9), [s * .16, .16, -.33], [.016, .36, .016], [.5, 0, 0]); feet(b, dn(c), .08, .1, 2, .14, .2); return b; } });
const cater = (cs, o = {}) => ({ body: () => { const b = clay(); for (let k = 0; k < 6; k++) b.add('lo', cs[k % cs.length], [0, .1 + (k % 2) * .035, .1 - k * .13], .115 - (k > 4) * .02); b.add('lo', cs[0], [0, .18, .24], .15); eyes(b, .06, .21, .37, .034); b.add('smile', INK, [0, .165, .39], [.025, .022, .02], [0, 0, Math.PI]); horns(b, o.tip || cs[1] || cs[0], .28, .24, .13, o.tip || '#ff8fb0'); if (o.fuzz) for (let k = 0; k < 5; k++) b.add('bit', '#fff', [0, .23 + (k % 2) * .035, .06 - k * .13], [.05, .04, .05]); return b; }, slow: 1 });
const snail = (c, c2, o = {}) => ({ body: () => { const b = clay().add('lo', '#ffe3bd', [0, .06, 0], [.1, .06, .32]).add('lo', '#ffe3bd', [0, .17, .24], [.09, .14, .09]); for (let k = 0; k < 4; k++) b.add('lo', k % 2 ? c2 : c, [0, .27 - k * .006, -.07 + k * .012], [.12 + k * .022, .22 - k * .05, .22 - k * .05]); for (const s of [1, -1]) b.add('stem', '#ffe3bd', [s * .05, .35, .28], [.015, .15, .015], [.2, 0, -s * .3]).add('bit', INK, [s * .072, .43, .3], .028); b.add('bit', '#ff9fae', [.075, .2, .3], [.025, .02, .02]).add('bit', '#ff9fae', [-.075, .2, .3], [.025, .02, .02]).add('smile', INK, [0, .19, .33], [.025, .02, .02], [0, 0, Math.PI]); return b; }, slow: 1 });
const ant = c => ({ body: () => { const b = clay().add('lo', c, [0, .13, -.2], [.12, .11, .16]).add('lo', c, [0, .12, 0], [.07, .07, .1]).add('lo', c, [0, .15, .18], [.12, .11, .11]).add('bit', '#8fd06a', [0, .35, .02], [.16, .02, .11], [.2, 0, .1]); eyes(b, .055, .18, .27, .028); horns(b, c, .23, .2, .14); feet(b, c, .06, .05, 3, .16, .1); return b; } });
const mantis = c => ({ body: () => { const b = clay().add('lo', c, [0, .16, -.18], [.09, .08, .3], [.12, 0, 0]).add('bit', up(c, .2), [0, .22, -.2], [.08, .04, .27], [.12, 0, 0]).add('stem', c, [0, .3, .12], [.04, .3, .04], [.5, 0, 0]).add('lo', c, [0, .47, .2], [.13, .09, .08]).add('lo', INK, [.11, .5, .23], .045).add('lo', INK, [-.11, .5, .23], .045); b.add('smile', INK, [0, .44, .275], [.025, .02, .02], [0, 0, Math.PI]); horns(b, c, .53, .2, .2); for (const s of [1, -1]) b.add('stem', c, [s * .1, .34, .28], [.022, .22, .022], [1.2, 0, 0]).add('bit', dn(c), [s * .1, .38, .4], [.028, .11, .035], [-.35, 0, 0]); feet(b, dn(c), .08, .06, 2, .2, .22); return b; } });
const stick = c => ({ body: () => { const b = clay(); for (let k = 0; k < 6; k++) b.add('stem', k % 2 ? c : dn(c, .85), [0, .2, .3 - k * .13], [.03, .14, .03], [X, 0, 0]); b.add('mini', c, [0, .22, .42], [.05, .05, .07]).add('bit', '#8fd06a', [0, .28, -.3], [.09, .015, .05]); eyes(b, .035, .24, .46, .02); horns(b, c, .24, .44, .2); feet(b, c, .11, .03, 3, .24, .24); return b; }, slow: 1 });
const pill = c => ({ body: () => { const b = clay(); for (let k = 0; k < 6; k++) b.add('lo', k % 2 ? up(c, .15) : c, [0, .1, .16 - k * .08], [.15 - Math.abs(k - 2.5) * .014, .13 - Math.abs(k - 2.5) * .014, .06]); b.add('lo', up(c, .25), [0, .1, .24], [.1, .09, .07]); eyes(b, .045, .13, .3, .024); horns(b, c, .16, .24, .12); feet(b, c, .04, .1, 4, .08, .1); return b; }, slow: 1 });
const strider = c => ({ body: () => { const b = clay().add('lo', c, [0, .22, 0], [.055, .05, .24]).add('lo', c, [0, .24, .24], .07); eyes(b, .04, .27, .29, .022); for (const [z, a] of [[.12, .5], [0, 0], [-.12, -.5]]) for (const s of [1, -1]) b.add('stem', c, [s * .17, .27, z + S(a) * .1], [.012, .3, .012], [a * .8, 0, s * 1.15]).add('stem', c, [s * .36, .13, z + S(a) * .24], [.01, .28, .01], [a * .5, 0, s * .35]).add('disc', '#bfe8f7', [s * .41, .012, z + S(a) * .3], [.06, .01, .06]); return b; } });
const cicada = c => ({ body: () => { const b = clay().add('lo', c, [0, .15, -.06], [.15, .13, .24]).add('lo', dn(c, .8), [0, .17, .18], [.17, .12, .1]); for (const z of [-.1, -.2]) b.add('bit', up(c, .4), [0, .26 + z * .3, z], [.09, .02, .02]); b.add('lo', INK, [.15, .2, .22], .045).add('lo', INK, [-.15, .2, .22], .045).add('bit', '#ff9fae', [.09, .14, .28], [.03, .02, .02]).add('bit', '#ff9fae', [-.09, .14, .28], [.03, .02, .02]); for (const s of [1, -1]) b.add('mini', '#dff3e8', [s * .15, .22, -.16], [.1, .018, .32], [0, s * .28, -s * .5]); feet(b, dn(c), .06, .12); return b; } });
const glow = c => ({ body: () => { const b = clay().add('lo', '#5a5068', [0, 0, .04], [.09, .08, .16]).add('lo', '#ff8f7a', [0, .02, .2], .09).add('lo', c, [0, 0, -.18], [.12, .115, .14]).add('lo', '#fffbe0', [0, .01, -.2], [.085, .125, .1]); eyes(b, .045, .045, .275, .026); horns(b, '#5a5068', .08, .22, .14); return b; }, wings: () => wingPair((b, s) => b.add('mini', '#e8e0f5', [s * .16, .09, .03], [.16, .014, .09], [0, s * .4, s * .35])), flap: 22, light: c });
/* ---------- 목록: [이름, 사는 곳, 드문 정도 1~3, 나오는 마을 단계, 움직임, 모양, 이야기] ---------- */
export const BUGS = {
  white: ['배추흰나비', 'home', 1, 1, 'fly', fly('#fffdf6', '#fff6d8', { spot: '#5a5068', edge: '#cfc7d6' }), '배추와 무 잎에 알을 낳아요.'],
  lady: ['칠성무당벌레', 'home', 1, 1, 'walk', ladybug('#f0503f'), '등에 까만 점이 일곱 개 있어요.'],
  ant: ['부지런 개미', 'home', 1, 1, 'walk', ant('#6a4a48'), '제 몸보다 훨씬 무거운 것도 번쩍 들어요.'],
  bee: ['꿀벌', 'home', 1, 1, 'fly', bee(), '춤을 춰서 친구에게 꽃이 있는 곳을 알려 줘요.'],
  snail: ['달팽이', 'home', 1, 1, 'walk', snail('#e8a860', '#fff0d0'), '사실은 곤충이 아니라 조개의 친척이에요.'],
  pill: ['공벌레', 'home', 2, 1, 'walk', pill('#7f8aa8'), '놀라면 몸을 동그랗게 말아요. 새우의 친척이랍니다.'],
  cater: ['초록 애벌레', 'home', 2, 1, 'walk', cater(['#8fd06a', '#b5e07a'], { tip: '#ffb04d' }), '잎을 냠냠 먹고 자라면 나비가 돼요.'],
  fire: ['반딧불이', 'home', 3, 1, 'fly', glow('#e8ff7a'), '배에서 빛을 내어 친구를 불러요.'],
  yellow: ['노랑나비', 0, 1, 1, 'fly', fly('#ffe25a', '#fff0a0', { spot: '#ff9f45' }), '토끼풀이 있는 풀밭을 좋아해요.'],
  blossom: ['벚꽃나비', 0, 1, 1, 'fly', fly('#ffb3cb', '#ffe0ea', { shape: 'flower' }), '꽃잎 사이에 앉으면 아무도 못 찾아요.'],
  grass: ['메뚜기', 0, 1, 1, 'hop', hopper('#8fcf5a'), '제 몸길이의 스무 배쯤 뛰어요.'],
  ylady: ['노랑무당벌레', 0, 1, 1, 'walk', ladybug('#ffd84a', { dots: [[0, .15], [.09, .13], [-.09, .13]] }), '잎에 생기는 하얀 곰팡이를 먹어 줘요.'],
  tiger: ['호랑나비', 0, 2, 2, 'fly', fly('#ffe08a', '#ffd05a', { bar: '#4a3a44', edge: '#4a3a44', tail: 1 }), '귤나무 잎에 알을 낳아요.'],
  long: ['하늘소', 0, 2, 2, 'walk', beetle('#4f5f8a', { long: 1, stripe: '#cfe0ff' }), '더듬이가 몸보다 길어요.'],
  stag: ['사슴벌레', 0, 2, 3, 'walk', beetle('#7a4a3a', { horn: 'stag', shine: '#a8685a' }), '수컷의 큰 턱이 사슴뿔을 닮았어요.'],
  fairy: ['요정나비', 0, 3, 4, 'fly', fly('#c9a8f5', '#ffc1e0', { shape: 'star', sc: '#ffe27a', tail: 1 }), '지나간 자리에 반짝이가 남아요.'],
  damsel: ['파란 실잠자리', 1, 1, 1, 'fly', dragon('#4fb0e8', '#8fd8f8'), '앉을 때 날개를 얌전히 접어요.'],
  blue: ['푸른부전나비', 1, 1, 1, 'fly', fly('#7fb8f5', '#b8d8ff', { edge: '#5a80c8' }), '날개가 손톱만큼 작은 나비예요.'],
  stride: ['소금쟁이', 1, 1, 1, 'hop', strider('#5a6a80'), '발이 물에 젖지 않아 물 위를 걸어요.'],
  skim: ['밀잠자리', 1, 1, 1, 'fly', dragon('#8fb0d0', '#c8dcf0'), '수컷은 자라면서 하늘빛이 돼요.'],
  dive: ['물방개', 1, 2, 2, 'walk', beetle('#3f7a68', { shine: '#7fc8a8' }), '날개 밑에 공기를 담고 잠수해요.'],
  coral: ['산호나방', 1, 2, 2, 'fly', moth('#ff9f94', '#ffd1c2'), '분홍 산호처럼 보송보송해요.'],
  shell: ['조개딱정벌레', 1, 2, 3, 'walk', beetle('#ffb8a8', { stripe: '#fff3ea' }), '등딱지가 조개껍데기를 닮았어요.'],
  pearl: ['진주풍뎅이', 1, 3, 4, 'walk', beetle('#f0e4f8', { shine: '#ffffff', shape: 'heart' }), '달밤이면 진주처럼 빛나요.'],
  red: ['고추잠자리', 2, 1, 1, 'fly', dragon('#f0503f', '#ff8a6a'), '다 자란 수컷만 새빨갛게 변해요.'],
  cricket: ['귀뚜라미', 2, 1, 1, 'hop', hopper('#8a5f48', { long: 1 }), '날개를 비벼 노래하고, 귀는 앞다리에 있어요.'],
  leaf: ['단풍나비', 2, 1, 1, 'fly', fly('#ff9a4a', '#ffc86a', { edge: '#c8502f', spot: '#fff3d0' }), '낙엽인 척 내려앉아요.'],
  cicada: ['매미', 2, 2, 1, 'walk', cicada('#7a8a4a'), '땅속에서 여러 해를 살다가 올라와요.'],
  mantis: ['사마귀', 2, 2, 2, 'walk', mantis('#8fc85a'), '고개를 빙글 돌려 뒤도 볼 수 있어요.'],
  stick: ['대벌레', 2, 2, 2, 'walk', stick('#a8784a'), '나뭇가지인 척하면 아무도 몰라요.'],
  rhino: ['장수풍뎅이', 2, 2, 3, 'walk', beetle('#6a3f34', { horn: 'rhino', shine: '#9a6050' }), '뿔로 힘겨루기를 해요. 나뭇진을 좋아하죠.'],
  gold: ['황금풍뎅이', 2, 3, 4, 'walk', beetle('#ffc83a', { shine: '#fff3b0', shape: 'star' }), '햇빛을 받으면 온몸이 번쩍번쩍!'],
  snow: ['눈꽃나비', 3, 1, 1, 'fly', fly('#e8f6ff', '#c8e6fb', { shape: 'snow', sc: '#8fc0ee', edge: '#a8cdee' }), '날개마다 눈송이 무늬가 달라요.'],
  frost: ['서리무당벌레', 3, 1, 1, 'walk', ladybug('#8fc8f0', { dot: '#ffffff' }), '하얀 점이 눈처럼 콕콕.'],
  wool: ['솜털나방', 3, 1, 1, 'fly', moth('#ffffff', '#dbe8f8', { dot: '#8fb8e0' }), '목도리를 두른 것처럼 따뜻해요.'],
  icefly: ['얼음잠자리', 3, 1, 1, 'fly', dragon('#a8dcf5', '#e0f4ff', '#f4fbff'), '날개에서 잘그랑 소리가 나요.'],
  snowc: ['눈송이 애벌레', 3, 2, 2, 'walk', cater(['#d8ecfb', '#ffffff'], { fuzz: 1, tip: '#8fc0ee' }), '눈밭에서는 눈만 보여요.'],
  glass: ['유리날개나비', 3, 2, 2, 'fly', fly('#e4f5fa', '#f4fbfd', { edge: '#8a7a9a', body: '#8a7a9a' }), '날개가 유리처럼 맑게 비쳐요.'],
  cedar: ['파란하늘소', 3, 2, 3, 'walk', beetle('#6fb8e8', { long: 1, stripe: '#3f5f90' }), '하늘빛 옷에 까만 줄무늬.'],
  aurora: ['오로라나비', 3, 3, 4, 'fly', fly('#8fe8c8', '#b79af0', { edge: '#5f7fd8', spot: '#fffbd0', tail: 1 }), '밤하늘의 오로라가 날개에 내려앉았어요.'],
  jelly: ['젤리 애벌레', 4, 1, 1, 'walk', cater(RB), '한 마디마다 맛이 달라요.'],
  pop: ['막대사탕 달팽이', 4, 1, 1, 'walk', snail('#ff8fb0', '#ffffff'), '빙글빙글 사탕 집을 지고 다녀요.'],
  choco: ['초코풍뎅이', 4, 1, 1, 'walk', beetle('#7a4a35', { stripe: '#fff0dc' }), '햇볕을 오래 쬐면 살짝 녹아요.'],
  floss: ['솜사탕나방', 4, 1, 1, 'fly', moth('#ffc1dc', '#bfe3fb', { dot: '#ff8fb0' }), '날개에서 달콤한 냄새가 나요.'],
  sugar: ['별사탕벌', 4, 2, 2, 'fly', bee('#ff9fc4', '#8f6fc0', { shape: 'star' }), '꿀 대신 별사탕을 만들어요.'],
  donut: ['도넛무당벌레', 4, 2, 2, 'walk', ladybug('#ffb3c8', { dot: 'rain', head: '#c98652' }), '등에 알록달록 가루를 뿌렸어요.'],
  heart: ['하트나비', 4, 2, 3, 'fly', fly('#ff7f9f', '#ffc1d0', { shape: 'heart' }), '만나면 하루 종일 기분이 좋아요.'],
  rainbow: ['무지개나비', 4, 3, 4, 'fly', fly('#fffdf6', '#fff3f8', { rain: 1, edge: '#b79af0', tail: 1 }), '일곱 마을의 색을 모두 가졌어요.'],
};
const cache = {};
export function bugMesh(k) {
  const D = BUGS[k][5], G = cache[k] ??= { b: D.body().build(), w: D.wings?.().map(q => q.build()) }, g = new THREE.Group(), add = q => { const m = new THREE.Mesh(q, MAT.soft); m.castShadow = true; g.add(m); return m; }; add(G.b); if (G.w) g.userData.w = G.w.map(add); g.userData.flap = D.flap; return g;
}
export const PLACES = ['home', 0, 1, 2, 3, 4], found = V => Object.keys(BUGS).filter(k => V.bug[k]).length;
export const PRIZES = Object.keys(DECOS).filter(k => /^bug:/.test(DECOS[k][3])).map(k => [k, +DECOS[k][3].slice(4)]).sort((a, b) => a[1] - b[1]);   // 여러 가지를 찾으면 받는 물건
export const bugsAt = (w, lv = 99) => Object.keys(BUGS).filter(k => BUGS[k][1] === w && BUGS[k][3] <= lv);

/* ---------- 돌아다니는 곤충 ---------- */
export function makeBugs(c) {
  const { S: V, hero, sfx, burst, bubble, putTag, save, thumb, $, hint } = c; let L = [], where = null, lv = 1, R = 12, wait = 0, okAt = () => true, told = 0;
  const spot = (near, r = 0) => { for (let k = 0; k < 40; k++) { const a = rnd(0, 6.28), q = near ? r * rnd(.8, 1.2) : Math.sqrt(Math.random()) * R, x = (near?.x || 0) + C(a) * q, z = (near?.z || 0) + S(a) * q; if (Math.hypot(x, z) < R && okAt(x, z) && Math.hypot(x - hero.x, z - hero.z) > 4) return { x, z }; } return { x: rnd(-4, 4), z: rnd(2, 6) }; };
  function put(k, free) { const p = spot(), m = bugMesh(k), D = BUGS[k]; m.scale.setScalar(D[4] === 'fly' ? 1.15 : 1.25); c.world().add(m); const b = { k, m, free, x: p.x, z: p.z, ax: p.x, az: p.z, y: 0, a: rnd(0, 6), al: 0, t: rnd(0, 9), run: 0, tag: free ? null : bubble('?') }; b.tag?.classList.add('bugq'); L.push(b); }
  // 드문 곤충일수록 덜 나온다
  function wild() { const P = bugsAt(where, lv).filter(k => !L.some(b => b.k === k)), W = P.map(k => [0, 6, 3, 1][BUGS[k][2]] * (V.bug[k] ? 1 : 1.7)); let q = Math.random() * W.reduce((a, b) => a + b, 0); for (let i = 0; i < P.length; i++) if ((q -= W[i]) <= 0) return put(P[i]); }
  function start(w, level, r, ok, n) { L = []; where = w; lv = level; R = r; okAt = ok || (() => true); wait = 12; for (let k = 0; k < n; k++) wild(); if (w === 'home') V.loose.filter(k => BUGS[k]).forEach(k => put(k, true)); }
  function drop(b) { c.world().remove(b.m); b.tag?.remove(); L.splice(L.indexOf(b), 1); }
  function got(b) {
    const D = BUGS[b.k], first = !V.bug[b.k], n = first ? [0, 5, 10, 25][D[2]] : [0, 1, 2, 5][D[2]]; V.bug[b.k] = (V.bug[b.k] || 0) + 1; if (first && V.loose.length < 8) V.loose.push(b.k); c.addStars(n); c.quest('bug', 1); const P = first && PRIZES.find(q => q[1] === found(V)); if (P) { V.gift[DECOS[P[0]][3]] = 1; V.store[P[0]] = (V.store[P[0]] || 0) + 1; setTimeout(() => hint(tr('곤충 {0}가지를 찾았어요! 선물 「{1}」, 꾸미기에서 놓아 보세요.', P[1], tr(DECOS[P[0]][0])), 5), 2600); } hero.throwT = 1; hero.cheer = 1.2; burst(b.x, b.y + .6, b.z, first ? 22 : 10, 'star', undefined, 3.4); first ? sfx.win() : sfx.friend(2); drop(b); save(); wait = Math.min(wait, 14);
    $('msg').classList.add('off'); const e = $('got'); e.innerHTML = `<img alt="" src="${thumb('b', b.k)}"><p><small>${first ? tr('새 곤충을 만났어요!') : tr('{0}번째 만남', V.bug[b.k])}</small><b>${tr(D[0])}</b></p><i><svg><use href="#i-star"/></svg>${n}</i>`; e.hidden = false; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); clearTimeout(got.t); got.t = setTimeout(() => e.hidden = true, 2800);
  }
  function step(dt, T, hide) {
    if ((wait -= dt) < 0) { wait = rnd(14, 24); if (L.filter(b => !b.free).length < (where === 'home' ? 2 : 4)) wild(); }
    for (const b of [...L]) {
      const D = BUGS[b.k], air = D[4] === 'fly', d = Math.hypot(hero.x - b.x, hero.z - b.z); b.t += dt; b.m.visible = !hide;
      // 뛰어오면 놀라 달아나고, 살금살금 오거나 멈추면 마음을 놓는다
      if (!b.free && !hide) { if (d < 4.6 && hero.sp > 2.2) b.al += (hero.sp - 2.2) / 5 * [0, 1.4, 2.3, 3][D[2]] * dt; else b.al = Math.max(0, b.al - dt * .9); if (b.al >= 1 && !b.run) { b.run = air ? 1.5 : 1.1; const p = spot(b, 7); b.ax = p.x; b.az = p.z; b.al = 1; sfx.soft?.(6); } if (d < 4.6 && !V.bugTip && !told && !c.hush?.()) { told = 1; V.bugTip = 1; hint(tr('곤충이다! 뛰지 말고 살금살금 다가가면 잡을 수 있어요.'), 5); } if (d < (V.look.hand === 'net' ? 1.9 : 1.15) && !b.run) { got(b); continue; } }
      if (b.run) { b.run = Math.max(0, b.run - dt); if (!b.run) b.al = .2; }
      let gx = b.ax, gz = b.az, sp = b.run ? (air ? 7 : 6) : air ? 1.5 : D[5].slow ? .35 : .8; if (!b.run) { gx += C(b.t * .7 + b.k.length) * (air ? 1.7 : 1); gz += S(b.t * .93) * (air ? 1.7 : 1); if (Math.random() < dt * .08) { const p = spot(b, 4); b.ax = p.x; b.az = p.z; } }
      const dx = gx - b.x, dz = gz - b.z, q = Math.hypot(dx, dz), still = !air && !b.run && S(b.t * .8 + b.k.length) > .2; if (q > .08 && !still) { const v = Math.min(q, sp * dt); b.x += dx / q * v; b.z += dz / q * v; const w = Math.atan2(dx, dz); b.a += Math.atan2(S(w - b.a), C(w - b.a)) * Math.min(1, dt * 5); }
      const up1 = air ? (b.run ? 2.2 : 1.05 + S(b.t * 1.9) * .25) : D[4] === 'hop' ? Math.abs(S(b.t * (b.run ? 9 : 2.6))) * (b.run ? .9 : still ? 0 : .35) : 0; b.y += (up1 - b.y) * Math.min(1, dt * (air ? 3 : 14)); b.m.position.set(b.x, b.y, b.z); b.m.rotation.set(air ? .1 : 0, b.a, D[5].slow && !still ? S(b.t * 6) * .04 : 0); const w = b.m.userData.w; if (w) { const f = S(b.t * b.m.userData.flap * (b.run ? 1.7 : 1)) * .85 + .25; w[0].rotation.z = f; w[1].rotation.z = -f; } if (D[5].light && Math.random() < dt * 5) burst(b.x, b.y, b.z, 1, 'star', [D[5].light, '#fff'], .5, .1); if (D[2] === 3 && !b.free && Math.random() < dt * 4) burst(b.x, b.y + .2, b.z, 1, 'star', ['#ffe27a', '#fff', '#ffc1e0'], .7, .12);
      if (b.tag) { const on = !hide && (b.run > .3 || (d < 4.6 && b.al > .12)); b.tag.textContent = b.run ? '!' : '?'; b.tag.style.setProperty('--al', Math.round(Math.min(1, b.al) * 100) + '%'); putTag(b.tag, b.x, b.y + .85, b.z, on); }
    }
  }
  // 풀어 놓은 곤충을 다시 맞춘다
  function free() { for (const b of [...L]) if (b.free && !V.loose.includes(b.k)) drop(b); for (const k of V.loose) if (BUGS[k] && !L.some(b => b.k === k && b.free)) put(k, true); }
  return { start, step, free, stop() { L = []; }, get list() { return L; } };
}
