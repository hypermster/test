// 호수의 물고기 열여덟 가지와 모양
import { Clay, SHAPES, DECOS, finely } from '../models.js';
import { RAIN } from '../quest/kit.js';
const INK = '#3a2a33', GOLD = '#ffd24a', { sin, cos, PI } = Math;
/* [이름, 드문 정도 1~4, 작은 것 cm, 큰 것 cm, 나오는 때('' 언제나, 'd' 낮, 'n' 밤), 한마디, 모양]
   모양: { a 몸, b 배, f 지느러미, l 길이, h 높이, w 두께, p 무늬, pc 무늬 색 } */
export const POND = {
  minnow: ['피라미', 1, 5, 12, '', '작지만 헤엄은 제일 빨라요.', { a: '#a9c4d8', b: '#f4fbff', f: '#7fa3be', l: 1.05, h: .62, w: .55, p: 'line', pc: '#5f8fb4' }],
  medaka: ['송사리', 1, 2, 5, 'd', '햇볕이 드는 얕은 물을 좋아해요.', { a: '#e8c98a', b: '#fff6dc', f: '#d9a85a', l: .85, h: .6, w: .6 }],
  crucian: ['붕어', 1, 10, 28, '', '물풀 사이에서 낮잠을 자요.', { a: '#b99a62', b: '#f5e6be', f: '#9a7b48', l: 1, h: .95, w: .7, p: 'scale', pc: '#a3844e' }],
  goldfish: ['금붕어', 1, 6, 16, 'd', '꼬리를 치마처럼 살랑살랑 흔들어요.', { a: '#ff7f3f', b: '#ffe3b8', f: '#ffb27a', l: .8, h: .95, w: .8, tail: 1.6 }],
  loach: ['미꾸라지', 1, 9, 20, '', '미끌미끌! 진흙 속에 숨는 걸 좋아해요.', { a: '#d2a45c', b: '#fff0c4', f: '#e8b86a', l: 1.55, h: .52, w: .5, p: 'dot', pc: '#a8763a', beard: 1 }],
  puffer: ['통통 복어', 2, 12, 30, 'd', '깜짝 놀라면 공처럼 부풀어요.', { a: '#8fcf7f', b: '#fffbe6', f: '#6fb562', l: .82, h: 1.12, w: 1.05, p: 'dot', pc: '#5fa554', spike: 1 }],
  carp: ['비단잉어', 2, 25, 62, '', '비단옷을 입은 멋쟁이예요.', { a: '#fffaf2', b: '#ffffff', f: '#ffe1d0', l: 1.15, h: .85, w: .72, p: 'patch', pc: '#f0604f', beard: 1 }],
  catfish: ['메기', 2, 30, 80, 'n', '긴 수염으로 어두운 물속도 다 알아요.', { a: '#6f7690', b: '#e8e6f0', f: '#565c78', l: 1.35, h: .72, w: .9, beard: 2 }],
  berry: ['딸기 물고기', 2, 8, 18, 'd', '정말로 딸기 냄새가 나요!', { a: '#f2475a', b: '#ff9aa6', f: '#6fbf5c', l: .85, h: .92, w: .82, p: 'dot', pc: '#ffe58a', leaf: 1 }],
  melon: ['수박 물고기', 2, 20, 45, 'd', '여름이면 더 달콤해진대요.', { a: '#5fb356', b: '#ff7f86', f: '#3f8f45', l: .95, h: 1.02, w: .9, p: 'band', pc: '#2f7038' }],
  petal: ['꽃잎 물고기', 2, 7, 15, '', '지느러미가 꽃잎으로 되어 있어요.', { a: '#ffc2d6', b: '#fff4f8', f: '#ff8fb0', l: .9, h: .8, w: .62, petal: 1 }],
  moon: ['달빛 물고기', 3, 18, 40, 'n', '달이 뜬 밤에만 은빛으로 빛나요.', { a: '#c9d4ff', b: '#ffffff', f: '#fff0b0', l: .85, h: 1.2, w: .42, p: 'moon', pc: '#fff6cf' }],
  firefly: ['반딧불 물고기', 3, 5, 11, 'n', '꼬리 끝에 작은 등불이 달렸어요.', { a: '#4f5a94', b: '#a9b6f0', f: '#7f8ae0', l: .95, h: .7, w: .62, p: 'dot', pc: '#f6ff9a', lamp: 1 }],
  cloud: ['구름 물고기', 3, 22, 48, 'd', '만지면 솜사탕처럼 폭신해요.', { a: '#ffffff', b: '#eaf5ff', f: '#bfe2fa', l: .9, h: .9, w: .9, puff: 1 }],
  rain: ['무지개 물고기', 3, 26, 55, '', '비가 갠 날 하늘에서 내려왔대요.', { a: '#7fc8f0', b: '#ffffff', f: '#ff9fc4', l: 1.15, h: .85, w: .66, p: 'rain' }],
  gold: ['황금 잉어', 4, 40, 88, 'd', '백 년에 한 번 웃어 주는 행운의 물고기예요.', { a: '#ffcf3f', b: '#fff3b8', f: '#ff9f2f', l: 1.2, h: .9, w: .76, p: 'scale', pc: '#f0a81e', beard: 1, crown: 1 }],
  star: ['별똥 물고기', 4, 12, 26, 'n', '별똥별이 호수에 떨어져 물고기가 되었어요.', { a: '#5b55b8', b: '#b9b4ff', f: GOLD, l: 1, h: .82, w: .64, p: 'star', pc: GOLD, tail: 1.3 }],
  king: ['호수의 왕', 4, 90, 160, '', '호수에서 제일 나이 많은 할아버지예요. 만나서 영광이구나!', { a: '#5f8f86', b: '#e4f3df', f: '#41706a', l: 1.35, h: 1, w: .95, p: 'scale', pc: '#4d7d74', beard: 2, crown: 1, tail: 1.2 }],
};
// 물고기가 아닌 것: 헌 장화와 보물 상자
export const JUNK = { boot: ['헌 장화', '앗, 장화잖아! 속에서 별이 쏟아졌어요.'], chest: ['작은 보물 상자', '우아, 보물 상자가 둥둥 떠내려왔어요!'] };
const geos = {}; export const pondGeo = k => geos[k] ??= finely(() => build(k), 2.2);
function build(k) {
  const g = new Clay();
  if (k === 'boot') { g.add('cyl', '#5f8fd0', [0, .2, -.12], [.24, .62, .24]).add('ball', '#5f8fd0', [0, -.16, .12], [.24, .22, .44]).add('disc', '#3f6aa8', [0, -.33, .08], [.27, .09, .46]).add('ring', '#ffd24a', [0, .5, -.12], [.24, .24, .16], [PI / 2, 0, 0]).add(SHAPES.star, GOLD, [0, .72, -.1], .16).add(SHAPES.star, '#ffe78a', [.2, .86, -.1], .1); return g.build(); }
  if (k === 'chest') { g.add('box', '#a9693a', [0, -.1, 0], [.9, .5, .6]).add('cyl', '#b97844', [0, .16, 0], [.3, .9, .3], [0, 0, PI / 2]); for (const x of [-.36, .36]) g.add('box', GOLD, [x, -.1, 0], [.09, .52, .62]).add('cyl', GOLD, [x, .16, 0], [.31, .09, .31], [0, 0, PI / 2]); g.add('box', GOLD, [0, .1, .31], [.2, .22, .06]).add('mini', INK, [0, .08, .35], .035).add(SHAPES.star, GOLD, [0, .62, 0], .16); return g.build(); }
  const q = POND[k][6], H = .36 * q.h, W = .3 * q.w, Z = .56 * q.l, N = 9, at = t => [Z - t * Z * 2, Math.pow(sin(PI * Math.min(1, .12 + t * .92)), .62) * (1 - t * .34)];   // t = 0 머리, 1 꼬리
  const pts = []; for (let i = 0; i <= N; i++) { const [z, s] = at(i / N); pts.push([0, sin(i / N * PI) * .02, z * .94, Math.max(.03, W * s), Math.max(.04, H * s)]); } g.limb(q.a, pts, 30, 18);
  g.add('ball', q.b, [0, -H * .3, Z * .16], [W * .93, H * .68, Z * .74]);                    // 배
  const tl = (q.tail || 1) * .3 * Math.max(.8, q.h), tz = -Z * .96; for (const s of [1, -1]) g.add('ball', q.f, [0, s * tl * .55, tz - tl * .55], [.045, tl * .72, tl * .42], [s * .75, 0, 0]); g.add('ball', q.f, [0, 0, tz - .02], [.05, tl * .3, .12]);
  if (q.petal) for (let i = 0; i < 5; i++) g.add('ball', i % 2 ? '#ffb0c8' : q.f, [0, H * .95 + sin(i / 4 * PI) * .06, Z * .4 - i * .16], [.05, .17, .12], [-.4, 0, 0]);
  else g.add('ball', q.f, [0, H * .96, -Z * .02], [.045, .15 * q.h, .26 * q.l], [.22, 0, 0]);
  g.pair('ball', q.f, [W * .98, -H * .2, Z * .22], [.17, .05, .11], [0, .55, -.55]); g.add('ball', q.f, [0, -H * .92, -Z * .38], [.04, .1, .12], [-.4, 0, 0]);
  const skin = (t, a, f) => { const [z, s] = at(t), y = cos(a) * H * s, x = sin(a) * W * s; for (const e of [1, -1]) f(e * x * 1.005, y, z * .94, e); };
  if (q.p === 'dot') for (const [t, a, r] of [[.34, .5, .05], [.48, .95, .045], [.52, .35, .055], [.64, .75, .045], [.72, .3, .04], [.42, 1.35, .035], [.78, 1, .035]]) skin(t, a, (x, y, z) => g.add('mid', q.pc, [x, y, z], [.03, r, r]));
  if (q.p === 'scale') for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) skin(.36 + i * .12 + (j % 2) * .06, .45 + j * .32, (x, y, z) => g.add('bit', q.pc, [x, y, z], [.02, .04, .045]));
  if (q.p === 'line') for (let i = 0; i < 9; i++) skin(.26 + i * .07, 1.35, (x, y, z) => g.add('bit', q.pc, [x, y, z], [.02, .026, .05]));
  if (q.p === 'patch') for (const [t, a, r, u] of [[.3, .35, .16, .2], [.56, .5, .17, .2], [.8, .3, .1, .12]]) skin(t, a, (x, y, z) => g.add('mid', q.pc, [x * .86, y * .9, z], [W * .5, r, u]));
  if (q.p === 'band' || q.p === 'rain') for (let i = 0; i < 6; i++) { const [z, s] = at(.26 + i * .12); g.add('ring', q.p === 'rain' ? RAIN[i % RAIN.length] : q.pc, [0, 0, z * .94], [W * s * (i ? .92 : .84), H * s * (i ? .92 : .82), q.p === 'rain' ? .22 : .13]); }
  if (q.p === 'star') for (const [t, a, r] of [[.38, .9, .1], [.6, .6, .075], [.72, 1.2, .06]]) skin(t, a, (x, y, z, e) => g.add(SHAPES.star, q.pc, [x * 1.03, y, z], r, [0, e * PI / 2, 0]));
  if (q.p === 'moon') skin(.55, 1.35, (x, y, z) => g.add('mid', q.pc, [x, y, z], [.02, .15, .15]).add('mid', q.a, [x * 1.05, y + .04, z + .06], [.02, .12, .12]));
  if (q.spike) for (let i = 0; i < 12; i++) skin(.3 + (i % 4) * .15, .35 + (i / 4 | 0) * .6, (x, y, z) => g.add('cone', '#c9efb8', [x * 1.08, y * 1.08, z], [.03, .1, .03], [0, 0, -Math.atan2(x, y)]));
  if (q.puff) for (const [x, y, z, r] of [[.16, .22, .1, .19], [-.16, .22, .1, .19], [0, .3, -.12, .21], [.2, .02, -.12, .2], [-.2, .02, -.12, .2], [.16, -.18, .08, .18], [-.16, -.18, .08, .18], [0, .08, -.32, .2]]) g.add('mid', q.a, [x, y, z], r);
  if (q.leaf) { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.add('mid', '#7cc668', [cos(a) * .1, H * .92, Z * .42 + sin(a) * .1], [.1, .03, .05], [0, -a, .3]); } g.add('tube', '#5fb356', [0, H + .07, Z * .42], [.018, .12, .018]); }
  if (q.beard) for (const [y, l] of q.beard > 1 ? [[.02, .46], [-.07, .28]] : [[-.03, .2]]) for (const e of [1, -1]) g.limb(q.f, [[e * W * .3, -H * .22 + y, Z * .86, .022], [e * (W * .5 + l * .35), -H * .26 + y + l * .1, Z * .96 + l * .12, .018], [e * (W * .5 + l * .8), -H * .42 + y - l * .25, Z * .9 - l * .1, .009]], 12, 6);
  if (q.lamp) g.add('mid', '#f6ff9a', [0, .03, tz - tl * 1.15], .1).add('mini', '#ffffff', [.03, .06, tz - tl * 1.1], .04);
  if (q.crown) { g.add('cyl', GOLD, [0, H * .98, Z * .5], [.13, .09, .13]); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.add('cone', GOLD, [cos(a) * .11, H * .98 + .09, Z * .5 + sin(a) * .11], [.045, .11, .045]).add('bit', '#ff6f91', [cos(a) * .11, H * .98 + .15, Z * .5 + sin(a) * .11], .025); } }
  const [ez, es] = at(.17), ex = W * es * .9, er = Math.min(.1, .085 * Math.max(.85, q.h)); g.pair('ball', '#fff', [ex, H * .18, ez * .95], er).pair('ball', INK, [ex + er * .42, H * .18, ez * .95 + er * .3], er * .72).pair('lo', '#fff', [ex + er * .85, H * .18 + er * .4, ez * .95 + er * .55], er * .26).pair('mini', '#ff9fae', [ex * 1.02, -H * .12, ez * .98], [.03, .035, .05]);
  g.add('smile', INK, [0, -H * .1, Z * .955], [.05, .04, .04], [0, 0, PI]); return g.build();
}
export const FISHPRIZE = Object.keys(DECOS).filter(k => /^fish:/.test(DECOS[k][3])).map(k => [k, +DECOS[k][3].slice(5)]).sort((a, b) => a[1] - b[1]);   // 여러 가지를 낚으면 받는 물건
export const pondClock = { hour: () => new Date().getHours() }; export const isNight = (h = pondClock.hour()) => h >= 18 || h < 6;
export const outNow = k => { const w = POND[k][4]; return !w || (w === 'n') === isNight(); };
