// 도토리 자동차: 빙 도는 길을 세 바퀴 도는 경주. 커브에서 안쪽으로 꾹 밀면 미끄러지며 불꽃이 모이고, 놓으면 슝! 선물 상자에서는 재미난 물건이 나온다.
import { THREE, Clay, MAT, mesh, rnd, int, pick, clamp, mix, ease, RAIN, stars, many, count, shout, ride, shuffle, once, tr } from './kit.js';
import { ROAD } from './sled.js';
import { season, lawn, isle, plainOf, hills, mow, bushes } from './nature.js';
import { dusk, DUSK } from './kartdusk.js'; import { garage } from './kartcar.js';
const HW = 4.4, LAPS = 3, TAU = 6.28319, BIG = 1.22;
// 길: 지나갈 점들(닫힌 곡선), 땅 색, 길 색, 언덕. over = 다리로 건너는 곳
const TRACK = [
  { pts: [[-36, 2], [-33, -18], [-15, -27], [3, -17], [19, -25], [37, -15], [38, 7], [21, 18], [2, 12], [-19, 22]], road: ['#f3dcc0', '#ecd1b0'], kerb: ['#ff8fa8', '#ffffff'], bank: '#7cc552', hill: [.8, 2], ramps: [], pads: [.3, .78],
    P: { ground: '#74d058', ground2: '#42b45a', path: '#f3dcc0', out: '#4fb858', sky: '#bfe6fb', trees: ['cherry', 'green'], props: ['mushroom', 'rock', 'stump'], flowers: ['#ff9fc4', '#ffffff', '#ffd24a', '#b79af0'], fall: '#ffd1e0', grass: '#5cbf52', wither: '#c9c2b8' } },
  { pts: [[-42, 8], [-40, -16], [-22, -28], [-9, -13], [7, -8], [21, -24], [40, -21], [43, 0], [27, 9], [12, 13], [7, 29], [-13, 33], [-22, 17]], road: ['#dcb583', '#d2a873'], kerb: ['#5fb8e8', '#ffffff'], bank: '#f6e2b4', hill: [.7, 3], ramps: [.5], pads: [.16, .66, .9],
    P: { ground: '#f7e2b0', ground2: '#f1d9a2', path: '#dcb583', out: '#f0d79f', sky: '#aee6f5', trees: ['palm'], props: ['shell', 'parasol', 'sandcastle', 'rock'], flowers: ['#ff9f94', '#ffffff', '#ffd24a'], fall: '#ffffff', grass: '#a9cf7a', wither: '#cfc6b4' } },
  { pts: [[-40, -3], [-32, -23], [-13, -22], [0, 0], [13, 22], [32, 24], [42, 4], [32, -21], [13, -22], [0, 0], [-13, 22], [-32, 21]], road: ['#ffe9cf', '#ffdfbd'], kerb: ['#b79af0', '#ffffff'], bank: '#ffc4dc', hill: [0, 1], over: 5.2, ramps: [.36], pads: [.1, .58, .86],
    P: { ground: '#ffd9ea', ground2: '#ffcfe3', path: '#ffe9cf', out: '#ffc4dc', sky: '#e8d6ff', trees: ['lolly', 'lolly2', 'cotton', 'cotton2'], props: ['cane', 'cupcake', 'gumdrop', 'gift'], flowers: ['#ffffff', '#b79af0', '#ffd24a'], fall: '#ffffff', grass: '#ff9fc4', wither: '#d0c4d0' } },
  /* 노을 눈길: 해를 마주 보고 달려 나간다. 녹은 자리(wet)에는 풍경이 비친다 */
  { snow: 1, pts: [[-6, 30], [-38, 24], [-44, 4], [-30, -10], [-38, -26], [-16, -32], [4, -20], [22, -30], [42, -18], [40, 6], [24, 16], [16, 30]], kerb: [], hill: [0, 1], ramps: [], pads: [.12, .47, .84], wet: [[.02, .1], [.3, .4], [.55, .66], [.86, .95]],
    P: { ground: '#eef2fb', ground2: '#e2e8f6', path: '#dfe5f4', out: '#d9e0f2', sky: DUSK.sky, high: DUSK.high, band: DUSK.band, trees: [], props: [], flowers: [], fall: '#ffffff', grass: '#dfe8f4', wither: '#c9c2d8', snow: 1, light: { hemi: ['#a3bcfa', '#8c86b4', 1.55], sun: ['#ffa45e', 2.5], at: [0, 0, 0] } } },
];
// 선물 상자에서 나오는 것
const ART = {
  carrot: '<path d="M44 20c5 6 1 16-10 27S14 58 12 56 11 41 20 30s19-15 24-10z" fill="#ff9a3c"/><path d="M27 31l6 5M21 39l6 5" stroke="#d97320" stroke-width="3" stroke-linecap="round"/><path d="M42 22c-3-8 0-14 4-16 2 4 2 8 0 12 5-4 10-3 12 0-3 4-9 7-16 4z" fill="#5fbf5a"/>',
  honey: '<path d="M14 24h36c5 10 5 26-3 32H17c-8-6-8-22-3-32z" fill="#ffc21f"/><path d="M12 18h40v8H12z" fill="#fff3d0"/><path d="M14 26h36c0 8-5 5-6 12s-7 5-7-1-5-4-6 2-8 4-8-4-9-2-9-9z" fill="#ffe08a"/><circle cx="32" cy="46" r="5" fill="#d98a12"/>',
  bubble: '<circle cx="32" cy="33" r="23" fill="#8fdcf7"/><circle cx="32" cy="33" r="18" fill="#c4f0ff"/><path d="M20 28c2-6 6-9 11-10" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="43" cy="43" r="3.4" fill="#fff"/>',
  tiny: '<path d="M25 36h14l3 20H22z" fill="#fff3e0"/><path d="M8 37C8 20 18 9 32 9s24 11 24 28c-16 5-32 5-48 0z" fill="#8c7be8"/><circle cx="22" cy="25" r="5" fill="#fff"/><circle cx="40" cy="21" r="4" fill="#fff"/><circle cx="43" cy="33" r="3.4" fill="#fff"/>',
  star: '<path d="M32 6l8 17 18 2-13 13 3 18-16-9-16 9 3-18L6 25l18-2z" fill="#ffd24a"/><path d="M32 6l8 17-8 24-16 9 3-18L6 25l18-2z" fill="#ff9fc4" opacity=".75"/>',
};
const NAME = { carrot: '당근 로켓!', honey: '꿀단지!', bubble: '물방울!', tiny: '꼬마 버섯!', star: '무지개 별!' }, KEYS = Object.keys(ART);
/* 길가: 흙이 풀밭으로 부드럽게 번지고, 길 위에는 풀이 나지 않는다. 덤불과 먼 언덕 */
function roadside(c, L, { N, at, deck, Y, near, HW, R, taken, LAND }) {
  const mid = ['#ecd2a0', '#f3dcab', '#ffe7d2'][L], S = []; for (let i = 0; i < N; i += 2) if (!deck(i)) { const [x, , z] = at(i); S.push([x, z, HW + 3.6 + Y[i] * 1.25, 0, .5]); } const n = parseInt(mid.slice(1), 16); c.settle(S, `${n >> 16},${n >> 8 & 255},${n & 255}`);
  if (L !== 1) hills(c, R - 6, 1e3, ...(L ? [['#f3c6e4', '#e6c4f2', '#fad0e2'], ['#ffb9d8', '#f7aed6', '#ffc6da']] : LAND.hills));
  if (L) return; const H = []; for (let i = 0; i < N; i++) { const [x, , z] = at(i); H.push({ x, z, r: HW + .62 + (deck(i) ? 0 : Y[i] * .95) }); } mow(H);
  const B = []; for (let k = 0; k < 900 && B.length < 110; k++) { const i = int(N), [x, , z] = at(i, (k % 2 ? 1 : -1) * rnd(HW + 3.6 + Y[i] * 1.25, HW + 12)); if (near(x, z) < HW + 3 + Y[i] * 1.25 || !taken.every(q => Math.hypot(q.x - x, q.z - z) > q.r + 1.1)) continue; taken.push({ x, z, r: 1.1 }); B.push({ x, z, s: rnd(.8, 1.2), k: k % 3 ? 1 : 0 }); } bushes(c, 'sp', B); c.settle(B.map(q => [q.x, q.z, (q.k ? .95 : 1.35) * q.s, .3, .4]), '14,72,52');
}
export default function start(c) {
  const L = c.lv - 1, h = c.hero, Q = TRACK[L], TOP = [18.4, 20.4, 22.2, 20.6][L], CHASE = [6.4, 7.4, 8.8, 7.6][L], P = Q.P;
  const LAND = Q.snow ? null : L ? { ...c.stages[[0, 1, 4][L]], trees: P.trees, props: P.props } : season('sp', { deal: null, trees: P.trees, props: P.props, path: P.path }); if (LAND) { c.look(LAND); c.haze(...[[62, 175], [70, 190], [60, 170]][L]); c.fall(null); }
  // 길을 1미터 간격의 점으로 바꾼다
  const cur = new THREE.CatmullRomCurve3(Q.pts.map(([x, z]) => new THREE.Vector3(x * BIG, 0, z * BIG)), true, 'catmullrom', .5); cur.arcLengthDivisions = 900;
  const LEN = Math.round(cur.getLength()), N = LEN, S = cur.getSpacedPoints(N).slice(0, N), wrap = i => (i % N + N) % N, TX = [], TZ = [], K = [], Y = [];
  S.forEach((p, i) => { const a = S[wrap(i - 1)], b = S[wrap(i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z); TX.push((b.x - a.x) / d); TZ.push((b.z - a.z) / d); });
  for (let i = 0; i < N; i++) { const a = wrap(i - 4), b = wrap(i + 4); K.push(((TX[b] - TX[a]) * -TZ[i] + (TZ[b] - TZ[a]) * TX[i]) / 8); }      // 오른쪽으로 굽으면 +
  let hop = -1; if (Q.over) { let best = 99; for (let i = N >> 1; i < N; i++) { const d = Math.hypot(S[i].x, S[i].z); if (d < best) { best = d; hop = i; } } }
  for (let i = 0; i < N; i++) { let y = Q.hill[0] * (1 - Math.cos(i / N * TAU * Q.hill[1])); if (hop >= 0) { const d = Math.abs(i - hop); if (d < 38) y += Q.over * (d < 7 ? 1 : (1 + Math.cos((d - 7) / 31 * Math.PI)) / 2); } Y.push(y); }
  const lp = (A, s) => { const i = Math.floor(s), f = s - i; return mix(A[wrap(i)], A[wrap(i + 1)], f); }, XS = S.map(p => p.x), ZS = S.map(p => p.z);
  const at = (s, o = 0, y = 0) => [lp(XS, s) - lp(TZ, s) * o, lp(Y, s) + y, lp(ZS, s) + lp(TX, s) * o], dir = s => Math.atan2(lp(TX, s), lp(TZ, s)), el = s => lp(Y, s), curve = s => lp(K, s), pitch = s => -Math.atan2(el(s + 1) - el(s - 1), 2);
  const near = (x, z) => { let d = 1e9; for (let i = 0; i < N; i += 2) d = Math.min(d, (XS[i] - x) ** 2 + (ZS[i] - z) ** 2); return Math.sqrt(d); };
  if (Q.snow) { const a = dir(0) - .3; P.light.at = [Math.sin(a) * 30, 5.7, Math.cos(a) * 30]; c.look(P); c.fall(null); }
  const wetAt = i => Math.max(0, ...(Q.wet || []).map(([a, b]) => { const f = i / N, k = .022, up = clamp((f - a) / k, 0, 1), dn = clamp((b - f) / k, 0, 1); return Math.min(up, dn); }));
  const R = Q.snow ? 78 : [66, 57, 66][L]; const free = (x, z) => near(x, z) > HW + 3.4; if (Q.snow) c.ground(P, [], [], R); else if (!L) lawn(c, LAND, { r: R }); else if (L === 1) isle(c, LAND, R, { n: 3.4, clear: free }); else plainOf(c, LAND, R, { n: 1.7, clear: free }); const taken = [], ok = (x, z, r) => near(x, z) > HW + 1.6 + r && taken.every(q => Math.hypot(q.x - x, q.z - z) > r + q.r);
  const D = Q.snow ? dusk(c, { N, LEN, at, dir, near, TX, TZ, wetAt, sun: P.light.at }) : null;
  if (!D) { c.plant({ ...LAND, isle: null, land: null }, ok, taken, R, [], { nt: 80, ring: 54, nf: 0 }); roadside(c, L, { N, at, deck: i => hop >= 0 && Math.abs(i - hop) < 16, Y, near, HW, R, taken, LAND }); }
  if (!D && L) { const F = P.flowers.map(() => []), G = []; for (let k = 0; k < 1100; k++) { const i = int(N), o = (k % 2 ? 1 : -1) * rnd(HW + 2.2, HW + 9), [x, , z] = at(i, o); if (near(x, z) < HW + 1.9 + Y[i] * 1.2) continue; (k % 3 ? F[k % F.length] : G).push({ x, z, s: rnd(.9, 1.5), a: rnd(6) }); } F.forEach((l, j) => many(c, c.G3('fk' + P.flowers[j], () => { const b = new Clay().add('stem', '#6fb560', [0, .16, 0], [.025, .34, .025]); for (let k = 0; k < 5; k++) b.add('mini', P.flowers[j], [Math.cos(k * 1.2566) * .11, .36, Math.sin(k * 1.2566) * .11], [.09, .05, .09]); return b.add('mini', '#ffd24a', [0, .39, 0], .06).build(); }), MAT.soft, l, false)); many(c, c.G3('gk' + P.grass, () => { const b = new Clay(); for (let k = 0; k < 5; k++) b.add('hex', P.grass, [Math.cos(k * 2.4) * .12, .17, Math.sin(k * 2.4) * .12], [.05, .4, .05], [Math.sin(k * 2.4) * .4, 0, -Math.cos(k * 2.4) * .4]); return b.build(); }), MAT.soft, G, false); }
  // 길 만들기: 가운데 점선, 두 줄무늬 턱, 옆 비탈. 다리는 아래가 뚫려 있다
  const deck = i => hop >= 0 && Math.abs(i - hop) < 16;
  if (!D) { const pos = [], col = [], idx = [], nor = [], q = new THREE.Color(); const O = [-9, -HW - .6, -HW - .6, -HW, -HW, -.16, -.16, .16, .16, HW, HW, HW + .6, HW + .6, 9];
    for (let i = 0; i < N; i++) { const a = pos.length / 3, br = deck(i); for (const j of [i, i + 1]) { const e = lp(Y, j), w = br ? HW + .75 : HW + .75 + e * 1.25; O.forEach((o, k) => { const edge = k === 0 || k === 13, side = k < 2 || k > 11, x = edge ? Math.sign(o) * w : o, y = edge ? br ? e - .75 : -.04 : k < 3 || k > 10 ? e + .13 : e + .05, p = at(j, x); pos.push(p[0], y, p[2]); const n = side ? .62 : 1, s = side ? Math.sign(o) * .78 : 0; nor.push(-lp(TZ, j) * s, n, lp(TX, j) * s); q.set(side ? br ? '#c98d5e' : Q.bank : k < 4 || k > 9 ? Q.kerb[(i >> 1) & 1] : k > 5 && k < 8 ? (i >> 2) % 2 ? '#ffffff' : Q.road[0] : Q.road[(i >> 3) & 1]); col.push(q.r, q.g, q.b); }); } const m = O.length; for (let k = 0; k < m - 1; k++) { if (k === 1 || k === 3 || k === 5 || k === 7 || k === 9 || k === 11) continue; const u = a + k, v = a + m + k; idx.push(u, u + 1, v, u + 1, v + 1, v); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); const m = once(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); m.material.defines = { G_GROUND: '' }; m.receiveShadow = true; m.userData.own = true; c.g.add(m); }
  if (hop >= 0) { const under = new Clay(); for (let i = hop - 15; i <= hop + 15; i += 1) { const p = at(i); under.add('box', i % 2 ? '#c98d5e' : '#b97f52', [p[0], p[1] - .5, p[2]], [2 * HW + 1.3, .3, 1.06], [0, dir(i), 0]); if (Math.abs(i - hop) === 9) for (const o of [-HW, HW]) { const q = at(i, o); under.add('cyl', '#fff6ea', [q[0], q[1] / 2 - .4, q[2]], [.36, q[1], .36]); } }
    for (let i = hop - 18; i <= hop + 18; i += 3) for (const o of [-HW - .55, HW + .55]) { const q = at(i, o); under.add('mid', RAIN[(i + 60) % 6], [q[0], q[1] + .55, q[2]], .32).add('cyl', '#ffffff', [q[0], q[1] + .2, q[2]], [.09, .6, .09]); } c.g.add(once(mesh(under.build()))); }
  // 출발선, 깃발 문, 길가 응원 깃발
  { const b = new Clay(), p = at(0), a = dir(0), put = (o, y) => { const q = at(0, o); return [q[0], q[1] + y, q[2]]; }; for (let k = 0; k < 11; k++) for (let j = 0; j < 2; j++) { const q = at(j * .8 - .4, -4 + k * .8); b.add('box', (k + j) % 2 ? '#ffffff' : '#5b3246', [q[0], q[1] + .06, q[2]], [.8, .03, .8], [0, a, 0]); }
    for (const o of [-HW - .9, HW + .9]) b.add('cyl', '#ffffff', put(o, 2.6), [.2, 5.2, .2]).add('ball', '#ffd24a', put(o, 5.3), .42); for (let k = 0; k < 13; k++) for (let j = 0; j < 2; j++) b.add('box', (k + j) % 2 ? '#ffffff' : '#ff6f8a', put(-4.8 + k * .8, 4.1 + j * .62), [.8, .62, .14], [0, a, 0]); c.g.add(once(mesh(b.build()))); }
  const cheer = []; if (!D) for (let i = 6; i < N; i += 7) for (const o of [-HW - 1.15, HW + 1.15]) if (!deck(i) && near(at(i, o)[0], at(i, o)[2]) > HW + .9) { const q = at(i, o); cheer.push({ x: q[0], y: q[1] - .1, z: q[2], s: 1, a: dir(i), c: RAIN[(i / 7 | 0) % 6] }); }
  many(c, c.G3('poleK', () => new Clay().add('cyl', '#ffffff', [0, .5, 0], [.05, 1.1, .05]).build()), MAT.soft, cheer.map(({ c: _, ...q }) => q), false); many(c, c.G3('topK', () => new THREE.SphereGeometry(.17, 10, 8).translate(0, 1.1, 0)), new THREE.MeshLambertMaterial(), cheer, false);
  // 화살표 길, 뜀틀, 선물 상자
  const G = ROAD(c), pads = [], ramps = [], boxes = [], honey = [], shots = [], ST = stars(c, 60, .36);
  const lay = (g, s, o) => { const m = mesh(G[g]), p = at(s, o); m.position.set(p[0], p[1] + .05, p[2]); m.rotation.set(pitch(s), dir(s), 0, 'YXZ'); m.castShadow = false; m.receiveShadow = true; c.g.add(m); return { s, o, m }; };
  Q.pads.forEach((f, i) => pads.push(lay('boost', f * LEN, [-2, 2, 0][i % 3]))); Q.ramps.forEach(f => ramps.push(lay('ramp', f * LEN, 0)));
  const boxG = c.G3('boxK', () => new Clay().add('box', '#ffffff', [0, 0, 0], .92).add('box', '#ff8fb0', [0, 0, 0], [.26, .96, .96]).add('box', '#ff8fb0', [0, 0, 0], [.96, .26, .96]).pair('ball', '#ff6f8a', [.2, .6, 0], [.22, .14, .12], [0, 0, .5]).build());
  for (const f of [.13, .42, .7]) for (const o of [-3.1, -1.05, 1.05, 3.1]) { const m = mesh(boxG, D ? D.shiny : MAT.soft), p = at(f * LEN, o); m.position.set(...p); c.g.add(m); boxes.push({ s: f * LEN, o, m, y: p[1], t: 0, p: rnd(6) }); }
  const honeyG = c.G3('honeyK', () => new Clay().add('disc', '#ffc83d', [0, .05, 0], [1.15, .07, 1]).add('disc', '#ffdc7a', [.1, .09, 0], [.7, .05, .6]).add('mid', '#ffc83d', [.9, .05, .5], [.4, .08, .36]).add('mid', '#ffc83d', [-.9, .05, -.4], [.42, .08, .36]).build()), bubM = new THREE.MeshLambertMaterial({ color: '#bfeeff', transparent: true, opacity: .45, depthWrite: false, emissive: '#7fd0f0', emissiveIntensity: .4 }), bubG = c.G3('bubK', () => new THREE.SphereGeometry(1, 20, 14));
  const lines = () => { ST.list.length = 0; for (const [f, o, w] of [[.05, -1.5, .3], [.22, 1.8, -.4], [.34, -2, .5], [.62, 0, .5], [.83, 2, -.5]]) for (let i = 0; i < 5; i++) { const s = f * LEN + i * 2.6, p = at(s, clamp(o + w * i, -3.4, 3.4), .85); ST.add(...p); } }; lines();
  // 여섯 대: 0번이 나
  const GA = garage(c, D ? {} : { ground: P.ground, wood: P.grass, strong: 1 }), wheels = new THREE.InstancedMesh(...GA.wheels, 24), W = new THREE.Object3D(); wheels.frustumCulled = false; wheels.castShadow = true; wheels.userData.keep = 1; c.g.add(wheels);
  const COL = [['#ff6f7a', '#d9475a'], ['#5fb8e8', '#3a8cc4'], ['#8fd68a', '#58ab58'], ['#ffc247', '#dd9420'], ['#b79af0', '#8a68d0'], ['#ff9fc4', '#e06a98']];
  const kinds = shuffle(['rabbit', 'puppy', 'bear', 'fox', 'cat', 'hamster', 'penguin', 'squirrel']).slice(0, 5), BASE = [[.83, .865, .89, .915, .935], [.84, .875, .9, .925, .945], [.87, .9, .925, .95, .97], [.84, .875, .9, .925, .945]][L];
  const cars = COL.map(([a, b], i) => { const m = GA.car(i, a, b); c.g.add(m); const bub = new THREE.Mesh(bubG, bubM); bub.visible = false; bub.scale.setScalar(1.75); c.g.add(bub); const row = 5 - i, q = { i, m, bub, s: -2.5 - (i ? 5 - i : 5) * 2.1, o: i % 2 ? -1.8 : 1.8, v: 0, vo: 0, yaw: 0, roll: 0, y: 0, vy: 0, boost: 0, star: 0, trap: 0, stick: 0, tiny: 0, inv: 0, dr: 0, size: 1, item: null, cool: 0, t: rnd(6), place: 0, to: 0, spin: 0, k: i ? BASE[i - 1] : 1 }; if (i) { const n = c.animal(kinds[i - 1], 0, 0); n.y = 0; q.a = n; } return q; }), me = cars[0], foes = cars.slice(1);
  // 단추에 가진 물건 그림을 보여 준다
  const btn = document.getElementById('throw'), pic = btn.querySelector('svg'), was = pic.innerHTML; let shown = ''; const face = k => { if (shown !== k) { shown = k; pic.innerHTML = k ? `<svg viewBox="0 0 64 64">${ART[k]}</svg>` : was; btn.style.opacity = k ? '' : .5; btn.classList.toggle('pulse', !!me.item); } }; face(null); btn.style.opacity = .5;
  // 작은 지도
  const map = document.createElement('div'), sc = p => `${(p.x / BIG + 50).toFixed(1)} ${(p.z / BIG + 40).toFixed(1)}`; map.className = 'kmap'; map.innerHTML = `<svg viewBox="0 0 100 80"><path d="M${S.filter((_, i) => i % 5 === 0).map(sc).join('L')}Z"/>${cars.map((_, i) => `<circle r="${i ? 4 : 5.6}" fill="${COL[i][0]}"/>`).reverse().join('')}</svg>`; c.ui.append(map); const dots = [...map.querySelectorAll('circle')].reverse();
  const wait = count(c, tr('출발!')); let clock = 0, rocket = 0, fired = false, done = 0, rank = 6, lap = 0, roll = 0, mercy = 6, told = {}, hits = 0, showT = 0;
  const place = () => 1 + foes.filter(f => f.place || f.s > me.s).length, rankOf = q => 1 + cars.filter(z => z !== q && z.s > q.s).length, ahead = q => cars.filter(z => z !== q && z.s > q.s && z.s < q.s + 60 && !z.place).sort((a, b) => a.s - b.s)[0], gone = q => q.s >= LEN * LAPS;
  const deal = r => { const w = r <= 1 ? { honey: 5, bubble: 1, carrot: 2 } : r <= 3 ? { carrot: 4, bubble: 4, honey: 2, star: 1, tiny: 1 } : { carrot: 4, star: 3, tiny: 3, bubble: 2 }; let n = Math.random() * Object.values(w).reduce((a, b) => a + b); for (const k in w) if ((n -= w[k]) < 0) return k; return 'carrot'; };
  const puffAt = (q, n, cols, k = 'star', s = .16) => { const p = at(q.s, q.o, .7 + q.y); c.burst(p[0], p[1], p[2], n, k, cols, 4, s); };
  function hurt(q, how) { if (q.star > 0 || q.inv > 0 || q.trap > 0 || gone(q)) return false; if (how === 'bubble') { q.trap = q.i ? 1.9 : 1.5; q.boost = 0; } else { q.stick = 1.15; q.boost = 0; q.spin = 1; } q.inv = q.i ? 2 : 3.4; if (!q.i) { hits++; mercy = 9; c.sfx.no(); shout(c, tr(how === 'bubble' ? '뽀글뽀글!' : '끈적끈적!')); } return true; }
  function use(q) {
    const k = q.item, mine = !q.i; q.item = null; if (!k) return; const p = at(q.s, q.o);
    if (k === 'carrot') { q.boost = Math.max(q.boost, 1.7); if (mine) c.sfx.cheer(); } else if (k === 'star') { q.star = 4.2; if (mine) c.sfx.bloom(); }
    else if (k === 'tiny') { for (const z of cars) if (z !== q && z.star <= 0 && !gone(z) && (z.i || mercy <= 0)) z.tiny = z.i ? 3.6 : 2.4; if (mine) c.sfx.bloom(); else c.sfx.wet(); shout(c, tr('모두 작아져라!')); }
    else if (k === 'honey') { const m = mesh(honeyG), s = q.s - 2.4, z = at(s, q.o); m.position.set(z[0], z[1] + .06, z[2]); m.rotation.set(pitch(s), dir(s), 0, 'YXZ'); m.castShadow = false; c.g.add(m); honey.push({ s: ((s % LEN) + LEN) % LEN, o: q.o, m, by: q, t: 0 }); if (honey.length > 9) c.g.remove(honey.shift().m); if (mine) c.sfx.pop(); }
    else { const m = new THREE.Mesh(bubG, bubM); m.scale.setScalar(.7); c.g.add(m); shots.push({ m, s: q.s + 2, o: q.o, by: q, to: ahead(q), t: 0 }); if (mine) c.sfx.puff(); }
    if (mine) puffAt(q, 8, RAIN); void p;
  }
  function move(q, steer, dt) {
    const k = curve(q.s), off = Math.abs(q.o) > HW - .2; for (const n of ['boost', 'star', 'trap', 'stick', 'tiny', 'inv']) q[n] = Math.max(0, q[n] - dt); q.spin = Math.max(0, q.spin - dt * 1.1); q.size = ease(q.size, q.tiny > 0 ? .55 : 1, 6, dt);
    let top = TOP * q.k + (q.gap || 0) + (q.boost > 0 ? 8 : 0) + (q.star > 0 ? 6 : 0); if (q.tiny > 0) top *= .74; if (off && q.star <= 0) top *= .72; if (q.stick > 0) top *= .4; if (q.trap > 0) top = 0; if (gone(q)) top = q.i ? TOP * .5 : 0;
    q.v = ease(q.v, top, q.trap > 0 ? 7 : q.boost > 0 ? 3.4 : q.v > top ? 1.7 : 1.15, dt); q.vo = ease(q.vo, (q.trap > 0 ? 0 : steer) * Math.min(1, q.v / 8) - clamp(k * q.v * q.v * .15, -3.4, 3.4), q.y > 0 ? 2 : 8, dt); q.o += q.vo * dt; if (Math.abs(q.o) > HW + .15) { q.o = Math.sign(q.o) * (HW + .15); q.vo *= -.1; } q.s += q.v * dt;
    if (q.y > 0 || q.vy > 0) { q.vy -= 20 * dt; q.y += q.vy * dt; if (q.y <= 0) { q.y = q.vy = 0; q.sq = 1; if (!q.i) { c.sfx.hit(); q.boost = Math.max(q.boost, .5); } } } q.sq = Math.max(0, (q.sq || 0) - dt * 5);
    const S0 = ((q.s % LEN) + LEN) % LEN, hit = (z, a, b) => Math.abs(S0 - z.s) < a && Math.abs(q.o - z.o) < b;
    for (const z of pads) if (q.y <= .2 && hit(z, 1.7, 1.4) && q.boost < .9) { q.boost = 1.25; if (!q.i) { c.sfx.cheer(); shout(c, tr('씽씽!')); } }
    for (const z of ramps) if (q.y <= 0 && q.vy <= 0 && S0 - z.s > -1.5 && S0 - z.s < 1 && Math.abs(q.o - z.o) < 1.5) { q.vy = 8.6; q.y = .5; if (!q.i) c.sfx.friend(3); }
    for (const z of boxes) if (z.t <= 0 && hit(z, 1.3, 1.15) && q.y < 1) { z.t = 4; const p = z.m.position; c.burst(p.x, p.y, p.z, 9, 'star', RAIN, 3.6, .15); if (!q.item && !(q.i ? 0 : roll)) { if (q.i) { q.item = deal(rankOf(q)); q.cool = rnd(1.2, 4.5); } else { roll = 1.05; c.sfx.friend(2); } } }
    for (let i = honey.length - 1; i >= 0; i--) { const z = honey[i]; if ((z.by !== q || z.t > 1.2) && q.y < .4 && hit(z, 1.2, 1.35)) { if (q.star > 0 || hurt(q, 'honey')) { c.g.remove(z.m); honey.splice(i, 1); puffAt(q, 9, ['#ffc83d', '#ffe08a'], 'drop', .17); if (z.by === me && q.i) { c.star(2); c.sfx.friend(3); } } } }
  }
  /* 눈길에서는 바퀴 자국이 남는다. 남의 자국 위로 달리면 눈이 다져져 있어 더 빠르다 */
  const ruts = new Float32Array(N * 24).fill(-99), cell = (s, o) => (((Math.floor(s) % N) + N) % N) * 24 + clamp(Math.round((o + 5.5) * 2), 0, 23); let inRut = 0;
  function follow(dt) { let n = 0; for (const x of [-.66, .66]) { const t = clock - ruts[cell(me.s + 1, me.o + x)]; if (t > .05 && t < 45) n++; } const on = n > 1 && me.v > 9 && me.y <= 0; inRut = clamp(inRut + (on ? dt * 2.4 : -dt * 3), 0, 1); me.gap = inRut * 2.4; if (inRut > .9 && !told.rut) { told.rut = 1; shout(c, tr('자국을 따라 씽씽!')); c.sfx.friend(3); } for (const q of cars) if (q.i && q.y <= 0 && q.trap <= 0) for (const x of [-.66, .66]) ruts[cell(q.s - .8, q.o + x)] = clock; }
  const LEG = [[.66, .78], [-.66, .78], [.66, -.74], [-.66, -.74]];
  function show(q, dt, T) {
    const p = at(q.s, q.o), a = dir(q.s) - q.yaw + (q.spin > 0 ? q.spin * 12.566 : 0) + (q.trap > 0 ? T * 2.4 : 0), up = q.trap > 0 ? 1.1 + Math.sin(T * 5) * .15 : 0; q.up = ease(q.up || 0, up, 6, dt); const y = p[1] + .05 + q.y + q.up, z = q.size, jog = q.v > 2 && q.y <= 0 ? Math.abs(Math.sin(T * 15.5 + q.i * 2)) * .018 : 0;
    q.m.position.set(p[0], y + jog + .006 * z, p[2]); q.m.rotation.set(pitch(q.s) * (q.y > 0 ? 0 : 1) - Math.min(.3, q.y * .1), a, q.vo * -.012, 'YXZ'); q.m.scale.set(z, z * (1 - Math.sin((q.sq || 0) * 3.14) * .14), z); q.x = p[0]; q.z = p[2]; q.h = y; q.ang = a; q.roll += q.v * dt / .31;
    q.m.updateMatrixWorld(); LEG.forEach(([x, w], j) => { W.position.set(x, .31, w); W.rotation.set(q.roll, j < 2 ? clamp(q.vo * -.05, -.42, .42) : 0, 0, 'YXZ'); W.scale.setScalar(1); W.updateMatrix(); W.matrix.premultiply(q.m.matrixWorld); wheels.setMatrixAt(q.i * 4 + j, W.matrix); });
    q.bub.visible = q.trap > 0; if (q.trap > 0) { q.bub.position.set(p[0], y + .95, p[2]); q.bub.scale.setScalar(1.7 + Math.sin(T * 6) * .06); }
    if (q.star > 0 && Math.random() < .7) c.spark({ k: 'star', x: p[0] + rnd(-.8, .8), y: y + rnd(.3, 1.6), z: p[2] + rnd(-.8, .8), vy: rnd(.6, 2), s: .16, l: .6, c: pick(RAIN) });
    if (q.boost > 0 && q.trap <= 0) for (const x of [-.34, .34]) c.spark({ k: 'drop', x: p[0] + Math.cos(a) * x - Math.sin(a) * 1.3, y: y + .42, z: p[2] - Math.sin(a) * x - Math.cos(a) * 1.3, vx: rnd(-.5, .5), vy: rnd(.2, 1), vz: rnd(-.5, .5), s: rnd(.12, .2) * (D ? .55 : 1), l: .32, c: pick(['#ffd24a', '#ff9a3c', '#ff6f7a']) });
    if (q.a) { const n = q.a; n.x = p[0] - Math.sin(a) * .28 * z; n.z = p[2] - Math.cos(a) * .28 * z; n.y = y + .4 * z + jog; n.a = a; c.draw(n, dt); n.m.scale.multiplyScalar(.9 * z); } else { h.x = p[0] - Math.sin(a) * .3 * z; h.z = p[2] - Math.cos(a) * .3 * z; h.y = y + .2 * z + jog; h.a = a; if (h.m) { h.m.g.scale.setScalar(1.12 * z); h.m.g.visible = !(q.inv > 0 && q.trap <= 0 && Math.sin(T * 36) > .5); } }
  }
  cars.forEach(q => show(q, .01, 0)); wheels.instanceMatrix.needsUpdate = true;
  return {
    tall: 62, wide: 50, camK: 9, outro: 3, cars, LEN,
    step(dt, T) {
      const go = !wait(dt), X = clamp(c.input.x, -1, 1), press = c.input.fire && !fired; fired = c.input.fire; clock += dt; showT += dt;
      if (!go) { if (press && !rocket) rocket = clock > 2.05 ? 1 : -1; } else if (rocket === 1) { rocket = 2; me.boost = 1.4; me.v = 9; c.sfx.cheer(); c.after(.75, () => shout(c, tr('로켓 출발!'))); }
      if (go) {
        mercy = Math.max(0, mercy - dt); if (roll > 0) { roll = Math.max(0, roll - dt); face(KEYS[(clock * 14 | 0) % 5]); if (!roll) { me.item = deal(place()); shown = ''; face(me.item); c.sfx.friend(4); if (!told[me.item]) { told[me.item] = 1; shout(c, tr(NAME[me.item])); } } } else face(me.item);
        if (D && !done) follow(dt); if (press && me.item && !done && me.trap <= 0) use(me);
        // 커브 안쪽으로 밀고 있으면 미끄러지며 불꽃을 모은다
        const k = curve(me.s), into = Math.abs(X) > .42 && Math.abs(k) > .022 && X * k > 0 && me.y <= 0 && me.v > 9 && me.trap <= 0 && !done; if (into) { me.dr += dt; me.dl = .2; } else if (me.dr > 0 && (me.dl = (me.dl || 0) - dt) <= 0) { if (me.dr > .55) { me.boost = Math.max(me.boost, me.dr > 1.25 ? 1.35 : .75); c.sfx.puff(); if (me.dr > 1.25) { shout(c, tr('슝!')); c.star(1, true); } } me.dr = 0; }
        move(me, X * (into ? 5.6 : 8.6), dt); me.yaw = ease(me.yaw, me.dr > 0 ? Math.sign(k) * .42 : X * .16, 9, dt);
        if (me.dr > (D ? .55 : .12)) for (const o of [-.7, .7]) c.spark({ k: me.dr > .55 ? 'star' : 'drop', x: me.x - Math.sin(me.ang) * .8 + Math.cos(me.ang) * o, y: me.h + .1, z: me.z - Math.cos(me.ang) * .8 - Math.sin(me.ang) * o, vx: rnd(-1.6, 1.6), vy: rnd(1, 2.6), vz: rnd(-1.6, 1.6), g: 8, s: me.dr > .55 ? .13 : .1, l: .35, c: me.dr > 1.25 ? pick(['#ff9a3c', '#ffd24a']) : me.dr > .55 ? '#7fd6ff' : '#ffffff' });
        for (const f of foes) {
          f.t += dt; const S0 = ((f.s % LEN) + LEN) % LEN, jar = honey.find(z => (z.s - S0 + LEN) % LEN < 9 && Math.abs(z.o - f.to) < 1.6 && Math.sin(f.t * 3 + f.i) > -.75), box = !f.item && boxes.find(z => z.t <= 0 && (z.s - S0 + LEN) % LEN < 16 && Math.abs(z.o - f.o) < 2);
          if (jar) f.to = jar.o > 0 ? jar.o - 2.3 : jar.o + 2.3; else if (box) f.to = box.o; else if (Math.random() < dt * .6) f.to = clamp(rnd(-2.8, 2.8) + clamp(curve(f.s + 8) * 40, -1.6, 1.6), -3.2, 3.2);
          f.gap = done ? 0 : clamp((me.s - f.s) * .09, -2.6, CHASE - f.i * .5) + Math.sin(f.t * .5 + f.i) * .5; const k = curve(f.s); move(f, clamp((f.to - f.o) * 2.2, -5, 5) + clamp(k * f.v * f.v * .15, -3.4, 3.4), dt); f.yaw = ease(f.yaw, clamp(f.vo * .05, -.2, .2) + clamp(k * 5, -.24, .24), 6, dt);
          if (f.item && (f.cool -= dt) < 0) { const z = ahead(f); if (f.item === 'bubble' && (!z || z === me && (mercy > 0 || !L))) f.cool = 1; else if (f.item === 'tiny' && (mercy > 0 || !L)) f.item = 'carrot'; else if (f.trap <= 0 && !gone(f)) { if (Math.abs(f.s - me.s) < 70 || f.item !== 'honey') use(f); else f.item = null; } }
          if (!f.place && gone(f)) f.place = 1 + foes.filter(z => z.place).length + (done ? 1 : 0);
        }
        // 서로 콩 부딪히기
        for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const a = cars[i], b = cars[j], ds = a.s - b.s, dx = a.o - b.o; if (Math.abs(ds) > 2.1 || Math.abs(dx) > 1.45 || Math.abs(a.y - b.y) > 1 || a.trap > 0 || b.trap > 0) continue; const w = Math.sign(dx || 1), p = (1.45 - Math.abs(dx)) * 9; a.vo += w * p * dt * 9 * (b.size / a.size); b.vo -= w * p * dt * 9 * (a.size / b.size); if (a.star > 0 !== b.star > 0) { const z = a.star > 0 ? b : a; if (hurt(z, 'bubble') && !(a.star > 0 ? a : b).i) { c.star(2); c.sfx.friend(4); } } else if (Math.abs(ds) > .8) { const [f, g] = ds > 0 ? [a, b] : [b, a]; f.v += dt * 9; g.v -= dt * 7; } if (!a.i && !(a.bump > T)) { a.bump = T + .6; c.sfx.hit(); } }
        for (let i = shots.length - 1; i >= 0; i--) { const q = shots[i], z = q.to; q.t += dt; q.s += 40 * dt; if (z) q.o = ease(q.o, z.o, 3, dt); const p = at(q.s, q.o, .9 + Math.sin(T * 9) * .08); q.m.position.set(...p); if (z && q.s > z.s - 1 && q.s < z.s + 3.5) { if (hurt(z, 'bubble')) { puffAt(z, 8, ['#bfeeff', '#ffffff'], 'drop', .16); if (q.by === me) { c.star(3); c.sfx.friend(5); } } q.t = 9; } if (q.t > 2.6) { c.g.remove(q.m); shots.splice(i, 1); } }
        for (const z of honey) z.t += dt;
        const n = Math.max(0, Math.floor(me.s / LEN)); if (n > lap && n < LAPS) { lap = n; lines(); c.sfx.friend(2 + n); if (n === LAPS - 1) { shout(c, tr('마지막 바퀴!')); c.pace(1.18); } else shout(c, tr('{0}바퀴째!', n + 1)); }
        if (!done && gone(me)) { done = .01; rank = place(); me.item = null; roll = 0; face(null); h.cheer = 9; c.time(null); c.sfx.bloom(); c.burst(me.x, me.h + 3, me.z, 28, 'star', RAIN, 7, .26); shout(c, tr('{0}등!', rank)); c.star([14, 10, 8, 5, 4, 3][rank - 1]); c.finish(rank === 1 ? 3 : rank <= 3 ? 2 : 1, rank === 1 ? hits ? tr('동물 친구들을 모두 앞질렀어요!') : tr('물건에 한 번도 안 걸리고 1등이에요!') : tr('{0}등으로 들어왔어요. 커브에서 안쪽으로 꾹 밀었다 놓아 봐요!', rank)); }
        if (done) done += dt;
      }
      for (const q of cars) show(q, dt, T); wheels.instanceMatrix.needsUpdate = true; if (D) D.step(dt, T, cars, me.s / LEN / LAPS, me);
      for (const z of boxes) { z.t = Math.max(0, z.t - dt); z.m.visible = z.t <= 0; z.m.position.y = z.y + .95 + Math.sin(T * 2.6 + z.p) * .12; z.m.rotation.set(.3, T * 1.4 + z.p, 0); z.m.scale.setScalar(1); }
      ST.step(dt, T, { x: me.x, y: me.h + .8, z: me.z }, 1.3, 2.3);
      if (!done) { rank = go ? place() : 6; c.num(`<span>${c.icon('crown')}${tr('{0}등', rank)}</span><span>${c.icon('turn')}${Math.min(LAPS, lap + 1)}/${LAPS}</span>`); c.time(clamp(1 - me.s / LEN / LAPS, 0, 1)); }
      if (showT > .08) { showT = 0; cars.forEach((q, i) => { dots[i].setAttribute('cx', q.x / BIG + 50); dots[i].setAttribute('cy', q.z / BIG + 40); }); }
    },
    view(l, e, tall) {
      if (done) { const a = dir(me.s) + .5, d = tall ? 8.5 : 6.6; e.set(me.x + Math.sin(a) * d, me.h + 2.6, me.z + Math.cos(a) * d); l.set(me.x, me.h + 1.1, me.z); return; }
      const d = D ? tall ? 8.8 : 7.4 : tall ? 9 : 7.4, u = D ? tall ? 3.7 : 2.9 : tall ? 5 : 3.6, a = dir(me.s + 3), x = lp(XS, me.s) - lp(TZ, me.s) * me.o, z = lp(ZS, me.s) + lp(TX, me.s) * me.o, k = clamp(curve(me.s + 6) * 26, -1.6, 1.6) * (tall ? .5 : 1), f = tall ? 4.6 : 6; e.set(x - Math.sin(a) * d, me.h + u + me.y * .3, z - Math.cos(a) * d); l.set(x + Math.sin(a) * f - Math.cos(a) * k, mix(me.h, el(me.s + 7), .6) + .7, z + Math.cos(a) * f + Math.sin(a) * k);
    },
    pose(m) { ride(m, .08, done > 0 || me.y > .7 || me.star > 0); if (!done && me.y <= .7 && me.star <= 0) { m.b.armL.rotation.set(-1.15, 0, -.3); m.b.armR.rotation.set(-1.15, 0, .3); } },
    dispose() { D?.dispose(); GA.dispose(); pic.innerHTML = was; btn.style.opacity = ''; btn.classList.remove('pulse'); },
    bot() { if (done) return {}; const k = curve(me.s + 4), S0 = ((me.s % LEN) + LEN) % LEN, box = !me.item && boxes.find(z => z.t <= 0 && (z.s - S0 + LEN) % LEN < 15), jar = honey.find(z => (z.s - S0 + LEN) % LEN < 10 && Math.abs(z.o - me.o) < 1.7); let to = clamp(k * 60, -2.6, 2.6); if (box) to = box.o; if (jar) to = jar.o > 0 ? jar.o - 2.4 : jar.o + 2.4; let x = clamp((to - me.o) * .9 + curve(me.s) * 9, -1, 1); if (!jar && Math.abs(curve(me.s)) > .03 && Math.abs(me.o - to) < 1.6) x = Math.sign(curve(me.s)) * .7; return { x, fire: !fired && (!!me.item || clock > 2.2 && clock < 2.6) }; },
  };
}
