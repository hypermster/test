// 조개 바닷가 (v117): 파도가 두고 가는 조개 열여섯 가지와 조개 도감
import * as THREE from '../vendor/three.module.min.js';
import { Clay, SHAPES, DECOS, finely } from '../models.js';
const { sin: S, cos: C, PI, sqrt } = Math, TAU = PI * 2;
const ring = (n, f, o = 0) => { for (let k = 0; k < n; k++) f(k / n * TAU + o, k); };
export const SHELLSETS = ['조개', '고둥', '바닷가 보물', '반짝이는 것'];

const sheet = (P, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
/* 부채꼴 조개의 골 하나: 이음매(아래)에서 가장자리까지 봉긋한 골이 부챗살처럼 퍼지고, 가장자리는 골마다 둥글게 나온다 */
function rib(a0, a1, m = 5, V = 6) {
  const hy = -.34, R = .38, P = [], I = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= m; i++) {
    const f = i / m, a = a0 + (a1 - a0) * f, v = j / V, hump = S(PI * f), t = (.36 * C(a) + sqrt(R * R - .1296 * S(a) * S(a))) * v * (1 + .04 * hump), x = S(a) * t, y = hy + C(a) * t, q = 1 - (x / .41) ** 2 - ((y - .02) / .41) ** 2;
    P.push(x, y, (.028 + .08 * sqrt(Math.max(q, 0))) * (.5 + .5 * hump) * Math.min(1, v * 3.5));
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < m; i++) { const q = j * (m + 1) + i, w = q + m + 1; I.push(q, q + 1, w, q + 1, w + 1, w); }
  return sheet(P, I);
}
const RIBS = {};
function scallop(b, cols, back, ear) {
  const n = cols.length, L = RIBS[n] ??= cols.map((_, k) => rib(-1.16 + k * 2.32 / n, -1.16 + (k + 1) * 2.32 / n));
  L.forEach((g, k) => b.add(g, cols[k])); b.add('ball', back, [0, .02, -.012], [.36, .37, .03]);
  for (const s of [1, -1]) b.add('mid', ear, [s * .13, -.31, -.01], [.12, .06, .04]);
  b.add('mid', ear, [0, -.34, 0], [.085, .06, .06]);
}
/* 둥근 조개의 띠 하나: 꼭지(위)에서 나이테처럼 넓어진다. v0~v1 = 꼭지에서 가장자리까지 가운데 어디 */
function band(v0, v1, n = 24) {
  const P = [], I = [];
  for (let j = 0; j <= 2; j++) for (let i = 0; i <= n; i++) {
    const a = (i / n - .5) * PI * .985, v = v0 + (v1 - v0) * j / 2, ca = C(a), sa = S(a), t = (2 * ca / .34) / (sa * sa / .1936 + ca * ca / .1156) * v, x = t * sa, y = .3 - t * ca, q = 1 - (x / .44) ** 2 - ((y + .04) / .34) ** 2;
    P.push(x, y, .135 * sqrt(Math.max(q, 0)) * (1 + .035 * C(a * 16)) + (j === 1 ? .006 : 0));
  }
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const q = j * (n + 1) + i, w = q + n + 1; I.push(q, w, q + 1, q + 1, w, w + 1); }
  return sheet(P, I);
}
const BANDS = [0, .3, .5, .66, .8, .91, 1].slice(1).map((v, i, L) => band(i ? L[i - 1] : 0, v));
function clam(b, cols, umbo) {
  BANDS.forEach((g, i) => b.add(g, cols[i % cols.length]));
  b.add('ball', cols[0], [0, -.04, -.012], [.43, .33, .03]).add('mid', umbo, [0, .3, .005], [.085, .05, .06]);
}
/* 바깥으로 tilt만큼 기운 뿔 (y축 모양을 방위 dir 쪽으로 눕힌다) */
const spike = (b, col, x, y, z, r, dir, tilt, w, h) => b.add('cone', col, [x + S(tilt) * C(dir) * r, y + C(tilt) * r * .8, z + S(tilt) * S(dir) * r], [w, h, w], [0, -dir, -tilt]);
const twinkle = (b, x, y, s, c = '#fff3b0') => b.add(SHAPES.star, c, [x, y, .06], [s, s, s * .6]);
const MOON = (() => { const s = new THREE.Shape(); s.absarc(0, 0, 1, .927, TAU - .927, false); s.absarc(.42, 0, .82, -1.349, 1.349, true); const g = new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, -.15); return g; })();

/* [이름, 묶음, 드문 정도 1~3, 한마디, 모양] 모양은 반지름 .45쯤, 앞(+z)에서 본다 */
export const SHELLS = {
  clam: ['바지락', 0, 1, '물결무늬 옷을 입은 조개예요. 모래 속에 숨는 걸 좋아해요.', b => clam(b, ['#efd9b4', '#d9b98c'], '#c9a070')],
  scallop: ['가리비', 0, 1, '부채처럼 생겼죠? 껍데기를 딱딱 부딪치며 헤엄친대요.', b => scallop(b, ['#ff9a8b', '#ffbcab', '#ff9a8b', '#ffbcab', '#ff9a8b', '#ffbcab', '#ff9a8b', '#ffbcab', '#ff9a8b', '#ffbcab', '#ff9a8b'], '#ee7d6c', '#ffc9ba')],
  razor: ['맛조개', 0, 1, '길쭉길쭉 대나무 같은 조개예요. 구멍 속으로 쏙 숨어요.', b => {
    for (const s of [1, -1]) b.limb(s > 0 ? '#dcc68c' : '#c8af76', [[s * .075, -.4, 0, .085, .06], [s * .08, 0, 0, .092, .066], [s * .075, .4, 0, .085, .06]], 6, 10);
    for (const y of [-.25, -.085, .085, .25]) for (const s of [1, -1]) b.add('mid', '#f4e7bb', [s * .08, y, .048], [.074, .018, .03]);
    b.add('mid', '#f9cdb6', [0, -.42, 0], [.07, .075, .045]);
  }],
  rainbow: ['무지개 가리비', 0, 3, '비 온 뒤 바다에 무지개가 뜨면 하나씩 생긴대요.', b => { scallop(b, ['#ff7f8f', '#ffa66b', '#ffd95a', '#8fe08a', '#6fc3ff', '#8f9bff', '#c58fff'], '#fff6ea', '#fff6ea'); twinkle(b, .34, .34, .07, '#ffffff'); twinkle(b, -.36, .2, .045, '#ffffff'); }],
  turban: ['뿔소라', 1, 1, '뾰족뾰족 뿔이 난 소라예요. 귀에 대면 파도 소리가 나요.', b => {
    for (const [x, y, r, c] of [[.03, -.14, .3, '#7fb0a4'], [-.03, .1, .23, '#92c2b4'], [-.07, .27, .155, '#a9d3c4'], [-.09, .38, .09, '#c2e3d6']]) b.add('ball', c, [x, y, 0], [r, r * .8, r]);
    b.add('cone', '#d9efe6', [-.1, .47, 0], [.05, .1, .05]);
    ring(6, a => spike(b, '#f4fbf7', .03, -.1, 0, .29, a, 1.15, .085, .22), .5); ring(5, a => spike(b, '#f4fbf7', -.03, .12, 0, .215, a, 1.0, .065, .17), 1.1);
    b.add('ball', '#ffe3cf', [.17, -.2, .2], [.15, .19, .1], [0, .5, .3]).add('mid', '#f2a98f', [.19, -.21, .25], [.09, .13, .07], [0, .5, .3]);
  }],
  cone: ['고깔고둥', 1, 1, '점박이 고깔모자를 쓴 고둥이에요.', b => {
    b.add('cone', '#fff1d8', [0, -.07, 0], [.25, .62, .25], [PI, 0, 0]).add('cone', '#f0d5a8', [0, .3, 0], [.25, .13, .25]).add('mini', '#e3b982', [0, .365, 0], .04).add('ring', '#e8b27a', [0, .238, 0], [.243, .243, .13], [PI / 2, 0, 0]);
    [.13, -.01, -.15].forEach((y, j) => { const r = .25 * (y + .38) / .62 + .004; for (const a of j % 2 ? [-.6, 0, .6] : [-.95, -.32, .32, .95]) b.add('bit', '#c27a45', [r * S(a), y, r * C(a)], [.034, .04, .02], [0, a, 0]); });
  }],
  moon: ['달고둥', 1, 2, '보름달처럼 동그란 고둥이에요. 밤이면 은은하게 빛난대요.', b => {
    b.add('ball', '#f7f1e6', [.03, -.06, 0], [.37, .33, .33]).add('ball', '#ede3d1', [-.12, .17, -.02], [.23, .19, .22]).add('mid', '#e0d3bd', [-.2, .29, -.02], [.12, .1, .12]).add('mini', '#cdbfa6', [-.24, .36, -.02], .05);
    b.add('ring', '#d3d8ee', [-.05, .07, 0], [.275, .275, .12], [-PI / 2, -.53, 0]);
    b.add('ball', '#f9dcc6', [.17, -.1, .22], [.17, .23, .1], [0, .5, .25]).add('mid', '#e3a78c', [.2, -.11, .27], [.1, .15, .07], [0, .5, .25]);
  }],
  auger: ['송곳고둥', 1, 2, '빙글빙글 높이 쌓은 탑 같아요. 몇 층일까요?', b => {
    let y = -.36, r = .165; for (let i = 0; i < 9; i++) { b.add('mid', i % 2 ? '#f0a86a' : '#fff0d6', [0, y, 0], [r, r * .66, r]); y += r * .92; r *= .84; }
    b.add('cone', '#fff0d6', [0, y + r * .6, 0], [r * .9, r * 2.4, r * .9]).add('mid', '#ffd9c4', [.09, -.39, .1], [.09, .075, .06], [0, .5, 0]);
  }],
  star: ['별 불가사리', 2, 1, '바다에 떨어진 별이에요. 팔이 다섯 개!', b => {
    b.add('ball', '#ff8f62', [0, 0, 0], [.17, .17, .09]);
    ring(5, (a, k) => {
      const c = C(a), s = S(a), e = .05 * (k % 2 ? 1 : -1), at = (t, f = 1) => [c * t - s * e * f, s * t + c * e * f];
      b.limb('#ff8f62', [[c * .06, s * .06, 0, .13, .075], [...at(.25), 0, .092, .06], [...at(.44, 0), 0, .042, .035]], 8, 8);
      for (const t of [.15, .25, .34]) b.add('bit', '#ffe2c4', [...at(t, t < .3 ? .7 : .3), .078 - t * .075], .026 - t * .02);
    }, PI / 2);
    ring(5, a => b.add('bit', '#ffe2c4', [C(a) * .075, S(a) * .075, .082], .022), PI / 2 + .63);
  }],
  dollar: ['모래 동전', 2, 2, '바다 친구들이 쓰는 동전이래요. 꽃무늬가 찍혀 있어요.', b => {
    b.add('ball', '#f7efde', [0, 0, 0], [.42, .42, .075]).add('disc', '#eee2ca', [0, 0, -.02], [.42, .06, .42], [PI / 2, 0, 0]);
    ring(5, a => { b.add('mid', '#d5c29c', [C(a) * .17, S(a) * .17, .06], [.13, .05, .02], [0, 0, a]); b.add('bit', '#c2ad86', [C(a + .63) * .31, S(a + .63) * .31, .045], [.05, .02, .015], [0, 0, a + .63]); }, PI / 2);
    b.add('mini', '#d5c29c', [0, 0, .075], [.04, .04, .015]);
  }],
  urchin: ['성게 껍데기', 2, 2, '가시를 벗은 성게의 집이에요. 오돌토돌 구슬 무늬가 예뻐요.', b => {
    b.add('ball', '#d9a9dc', [0, 0, 0], [.38, .31, .38]);
    ring(10, (a, k) => { for (let j = -2; j <= 2; j++) { const la = j * .44 + .12, x = C(la) * S(a), y = S(la), z = C(la) * C(a); if (z > -.3) b.add('bit', k % 2 ? '#fff6ea' : '#f9cfe8', [x * .385, y * .315, z * .385], .03); } });
    b.add('ring', '#a877b0', [0, .31, 0], [.07, .07, .3], [PI / 2, 0, 0]).add('mini', '#8d5c96', [0, .3, 0], [.05, .02, .05]);
  }],
  coral: ['산호 조각', 2, 2, '바닷속 꽃밭에서 파도를 타고 온 산호 가지예요.', b => {
    const L = (P, r0, r1) => b.limb('#ff7a7a', P.map(([x, y], i) => [x, y, 0, r0 + (r1 - r0) * i / (P.length - 1)]), 10, 8);
    L([[0, -.4], [.01, -.2], [0, 0], [.03, .2], [.02, .4]], .085, .045); L([[0, -.18], [-.14, -.02], [-.24, .14], [-.27, .32]], .065, .04); L([[.01, -.05], [.15, .06], [.25, .2], [.23, .36]], .06, .038);
    L([[-.2, .08], [-.33, .13], [-.4, .24]], .045, .032); L([[.2, .13], [.33, .14], [.4, .06]], .042, .03); L([[.02, .18], [-.08, .28], [-.09, .4]], .045, .03);
    for (const [x, y] of [[0, -.3], [.02, .1], [-.2, .1], [.2, .16], [-.26, .28], [.03, .34]]) b.add('bit', '#ffd0c8', [x, y, .06], .02);
  }],
  glass: ['바다 유리', 3, 1, '파도가 오래오래 쓰다듬어 보석처럼 매끈해진 유리예요.', b => {
    b.add('ball', '#8fe3d2', [-.08, -.05, 0], [.3, .22, .1], [0, 0, .35]).add('ball', '#8fe3d2', [.02, .06, 0], [.2, .2, .1]).add('mid', '#d4f8ef', [-.14, .04, .085], [.09, .04, .02], [0, 0, .5]);
    b.add('ball', '#f6c57e', [.24, -.2, .04], [.15, .12, .08], [0, 0, -.3]).add('mid', '#fde6bd', [.21, -.16, .105], [.05, .025, .015], [0, 0, -.3]);
    b.add('ball', '#7fb5f5', [.2, .24, -.02], [.12, .1, .07], [0, 0, .6]).add('mid', '#cfe4ff', [.18, .27, .04], [.04, .02, .012], [0, 0, .6]);
  }],
  abalone: ['무지개 전복', 3, 2, '안쪽이 무지갯빛으로 반짝반짝 빛나요.', b => {
    b.add('ball', '#8f8698', [0, 0, -.03], [.45, .34, .1]);
    [['#ff9fd0', 0, 0, .41, .3], ['#c3a4ff', .03, -.01, .33, .24], ['#8fe8e2', .07, -.02, .24, .175], ['#b9f5c3', .11, -.03, .15, .11], ['#fff3b0', .14, -.035, .075, .055]].forEach(([c, x, y, w, h], i) => b.add('ball', c, [x, y, .005 + i * .012], [w, h, .075]));
    for (let k = 0; k < 6; k++) { const a = 2 + k * .3; b.add('bit', '#5f566b', [C(a) * .345, S(a) * .25, .062], [.03, .03, .02]); }
  }],
  moonpearl: ['달빛 진주', 3, 3, '달빛을 오래 머금은 진주예요. 아주 드물어요!', b => {
    b.add('ball', '#c9d2f3', [0, -.3, -.02], [.42, .1, .32]).add('ball', '#e3e8fc', [0, -.27, -.02], [.38, .12, .28]);
    b.add('ball', '#f7f8ff', [0, .02, 0], .27).add('ball', '#dfe6ff', [.045, -.035, -.03], .26).add('mid', '#ffffff', [-.1, .13, .205], [.07, .05, .03], [0, 0, .5]);
    b.add(MOON, '#ffe38a', [.3, .3, .02], [.12, .12, .1], [0, 0, -.5]); twinkle(b, -.34, .22, .045);
  }],
  gold: ['황금 조개', 3, 3, '백 년에 한 번 파도가 데려온다는 황금 조개!', b => { clam(b, ['#ffd24a', '#f5ae22'], '#fff3b8'); twinkle(b, .36, .3, .07, '#fff8d0'); twinkle(b, -.38, .1, .045, '#fff8d0'); twinkle(b, .3, -.28, .04, '#fff8d0'); }],
};
/* 누워 있는 모양: [x로 돌리기, z로 돌리기] */
const POSE = { razor: [0, -.55], cone: [0, .45], auger: [0, -.5], urchin: [.6, 0], turban: [0, -.12] };
const geos = {};
/* fine = 2: 도감과 알림의 그림, 0: 바닷가 모래 위 */
export const shellGeo = (k, fine = 2) => geos[k + fine] ??= finely(() => { const b = new Clay(); SHELLS[k][4](b); const g = b.build(), p = POSE[k]; if (p) { if (p[0]) g.rotateX(p[0]); if (p[1]) g.rotateZ(p[1]); } return g; }, fine);
let prizes = null;
/* 여러 가지를 모으면 받는 물건: [물건, 가짓수] */
export const shellPrize = () => prizes ??= Object.keys(DECOS).filter(k => /^shell:/.test(DECOS[k][3])).map(k => [k, +DECOS[k][3].slice(6)]).sort((a, b) => a[1] - b[1]);
export const shellKinds = Object.keys(SHELLS);
