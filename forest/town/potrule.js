// 「빙글빙글 도자기 공방」의 셈: 친구가 바라는 그릇 만들기, 얼마나 닮았는지 재기, 흙을 밀고 당기기
import { NR, at, enc, GLAZE } from '../pottery.js';
const { abs, exp, max, min, round, random, floor } = Math;
const pick = a => a[floor(random() * a.length)], clamp = (v, a, b) => max(a, min(b, v));
/* 모양 책: [이름, 키, [아래에서 위로 반지름…]] */
export const SHAPES3 = [
  [['동글 컵', 50, [20, 29, 33, 33, 32, 32]], ['튤립 컵', 54, [15, 24, 31, 31, 28, 33]], ['넓은 국그릇', 40, [18, 30, 39, 44, 47, 49]], ['키다리 컵', 66, [22, 25, 26, 26, 27, 30]], ['달걀 컵', 58, [13, 15, 26, 33, 33, 27]], ['꽃잎 그릇', 44, [24, 27, 29, 33, 40, 48]]],
  [['물방울 꽃병', 84, [20, 35, 41, 36, 23, 15, 15, 20]], ['종 모양 꽃병', 74, [39, 38, 34, 27, 20, 17, 19, 25]], ['나팔 꽃병', 88, [25, 24, 20, 17, 16, 19, 27, 40]], ['동글 꽃병', 68, [17, 32, 41, 43, 39, 28, 18, 20]], ['배불뚝이 꽃병', 80, [24, 27, 31, 38, 42, 38, 25, 22]], ['잘록 꽃병', 82, [33, 35, 30, 20, 17, 25, 33, 32]]],
  [['눈사람 병', 90, [23, 37, 39, 31, 20, 27, 31, 25, 15, 17]], ['버섯 단지', 72, [27, 26, 22, 21, 26, 41, 46, 41, 28, 24]], ['땅콩 단지', 84, [22, 34, 36, 29, 23, 27, 36, 37, 30, 24]], ['항아리', 76, [22, 31, 39, 44, 46, 45, 41, 33, 25, 28]], ['모래시계 병', 88, [36, 38, 33, 24, 17, 17, 24, 33, 37, 33]], ['표주박', 92, [22, 38, 42, 36, 22, 20, 28, 28, 18, 14]]],
];
export const fillR = K => Array.from({ length: NR }, (_, i) => { const f = i / (NR - 1) * (K.length - 1), j = min(K.length - 2, floor(f)), t = f - j, a = K[max(0, j - 1)], b = K[j], c = K[j + 1], d = K[min(K.length - 1, j + 2)]; return round(b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))); });
/* 줄무늬 한 바퀴, 도장을 빙 둘러 */
export const band = (col, v, size = 1) => '0' + col + size + Array.from({ length: 13 }, (_, i) => enc(i * 7.5 % 90) + enc(v * 89)).join('');
export const around = (k, col, v, n, size = 1, off = 0) => '' + (k + 1) + col + size + Array.from({ length: n }, (_, i) => enc((i + .5 + off) / n * 90 % 90) + enc(v * 89)).join('');
/* 바라는 그릇. past = 앞에서 나온 모양 이름들 */
export function wishOf(lv, past = []) {
  const L = SHAPES3[lv].filter(q => !past.includes(q[0])), [name, h, K] = pick(L.length ? L : SHAPES3[lv]), r = fillR(K), c = floor(random() * 9), wide = r[NR - 1], o = { h, r, c, p: 0, s: [], g: 2 }; let col = c; while (col === c || abs(col - c) === 1 && (c === 0 || c === 3)) col = floor(random() * 10); if (c === 9 || c === 8) col = pick([0, 2, 1]); const dark = pick([8, 9]), ink = random() < .5 && c < 8 ? dark : col;
  o.p = lv === 0 ? pick([0, 1, 1, 3, 4, 5]) : lv === 1 ? pick([0, 0, 2, 5]) : pick([2, 3, 4, 5, 6, 7]); if (o.p === 7 && wide > 30) o.p = 6; if ((o.p === 3 || o.p === 4) && wide < 14) o.p = 5;
  /* 무늬: 첫 단계는 줄 하나, 그다음은 줄 둘이나 도장, 마지막은 줄과 도장 */
  const k = 1 + floor(random() * 4); let w; if (lv === 0) { w = { k: 0, c: ink }; o.s = [band(ink, .5, 2)]; } else if (lv === 1) { if (random() < .5) { w = { k: 0, c: ink }; o.s = [band(ink, .28, 1), band(ink, .46, 1)]; } else { w = { k: k + 1, c: ink }; o.s = [around(k, ink, .36, 6, 2)]; } } else { w = { k: k + 1, c: ink, two: 1 }; o.s = [band(ink, .16, 1), around(k, ink, .42, 7, 2), band(ink, .66, 1)]; }
  return { name, o, w, grip: [.1, .082, .066][lv] };
}
/* 모양이 얼마나 닮았나 0…1. 어디가 가장 다른지도 알려 준다 */
export function alike(r, h, W) {
  const R = W.o.r, H = W.o.h / 100; let s = 0, big = 0, u = 0; for (let i = 0; i <= 20; i++) { const y = i / 20, d = at(r, y) - at(R, y) / 100; s += min(.16, abs(d)); if (abs(d) > abs(big)) { big = d; u = y; } } const e = s / 21, k = clamp(1 - max(0, e - .008) / .1, 0, 1), q = clamp(1 - max(0, abs(h - H) - .015) / .3, 0, 1); return { k: k * (.55 + .45 * q), big, u, dh: h - H };
}
/* 무늬를 보고 그렸나: 같은 도구로 같은 빛깔을 썼는지 */
export const drawn = (S, W) => { const t = S.find(s => +s[0] === W.w.k && +s[1] === W.w.c), c = S.find(s => +s[0] === W.w.k), d = S.find(s => +s[1] === W.w.c), band = !W.w.two || S.some(s => s[0] === '0' && +s[1] === W.w.c); return !S.length ? 0 : t && band ? 1 : t ? .75 : c && d ? .6 : c || d ? .4 : .2; };
/* 점수: 모양 45, 붙인 것 12, 유약 13, 무늬 15, 불 15 */
export function score(o, W, fire) { const s = clamp((alike(o.r.map(v => v / 100), o.h / 100, W).k - .25) / .6, 0, 1), L = [s * 45, o.p === W.o.p ? 12 : 3, o.c === W.o.c ? 13 : 3, drawn(o.s, W) * 15, fire * 15], n = L.reduce((a, b) => a + b, 0); return { n, n3: n >= 82 ? 3 : n >= 56 ? 2 : 1, L, s }; }

/* ---------- 흙 ---------- */
export const LOW = .2, HIGH = 1.05, THIN = .085, FAT = .54;
export const start = () => ({ r: Array.from({ length: NR }, (_, i) => { const u = i / (NR - 1); return .34 * Math.sqrt(max(.1, 1 - u * u * .86)); }), h: .46, op: 0 });
/* 바라는 모양이 있으면 흙이 그 줄에 살짝 걸린다: 조금 지나쳐 밀어도 줄에 서고, 이미 맞은 곳은 옆을 밀 때 덜 딸려 간다 */
const KEPT = .032;
/* y 높이에서 반지름을 to 쪽으로 민다. 둘레의 흙도 부드럽게 따라온다 */
export function push(q, y, to, dt, W = null, wide = .12) { const g = 1 - exp(-dt * 8), v0 = clamp(to, THIN, FAT), H = W && W.o.h / 100; let m = 0; for (let i = 0; i < NR; i++) { const d = (i / (NR - 1) * q.h - y) / wide, w = exp(-d * d); if (w < .004) continue; let v = v0, s = 1; if (W) { const a = q.r[i], b = clamp(at(W.o.r, min(1, i / (NR - 1) * q.h / H)) / 100, THIN, FAT), CATCH = W.grip; if (abs(v - b) < CATCH && (v - b) * (a - b) <= 0) v = b; else if (abs(a - b) < KEPT && abs(v - b) < CATCH * 1.6) { v = b; } else if (abs(a - b) < KEPT && w < .75) s = .12; } const c = (v - q.r[i]) * w * g * s, e = clamp(c, -dt * .75, dt * .75); q.r[i] = clamp(q.r[i] + e, THIN, FAT); m = max(m, abs(e)); } smooth(q, dt); return m / max(dt, .001); }
/* 뾰족한 곳은 저절로 부드러워진다 */
export function smooth(q, dt) { const r = q.r, k = min(.5, dt * 1.6); let a = r[0]; for (let i = 1; i < NR - 1; i++) { const b = r[i], m = (a + r[i + 1]) / 2, d = b - m; if (abs(d) > .012) r[i] -= (d - Math.sign(d) * .012) * k; a = b; } }
/* 입술을 잡고 키를 늘이거나 줄인다 */
export function stretch(q, to, top, dt, W = null) { if (W) { const H = W.o.h / 100, b = W.o.r[NR - 1] / 100; if (abs(to - H) < .07) to = H; if (top !== null && abs(top - b) < .07) top = b; } const g = 1 - exp(-dt * 7), h = q.h; q.h = clamp(q.h + clamp((to - q.h) * g, -dt * .6, dt * .6), LOW, HIGH); if (top !== null) { const v = clamp(top, THIN, FAT); for (let i = NR - 4; i < NR; i++) { const w = [.12, .4, .75, 1][i - NR + 4]; q.r[i] = clamp(q.r[i] + clamp((v - q.r[i]) * w * g, -dt * .6, dt * .6), THIN, FAT); } } return abs(q.h - h) / max(dt, .001); }
export const freeze = (q, p = 0, c = 0, s = [], g = 1) => ({ h: round(q.h * 100), r: q.r.map(v => round(v * 100)), p, c, s, g });
export const GN = GLAZE.length;
