// 윷놀이 규칙: 스물아홉 밭과 지름길, 던지기, 업기, 잡기, 그리고 동물 친구의 생각. 화면과 상관없는 셈만 한다.
export const HOME = -1, DONE = 99, C = 20;
/* 밭의 자리 (한 칸 = 1, 오른쪽 앞이 시작). 0~19 둘레, 5→21,22,20,23,24→15 와 10→25,26,20,27,28→끝 이 지름길 */
export const SPOT = (() => {
  const P = []; for (let i = 0; i < 5; i++) { P[i] = [2.5, 2.5 - i]; P[5 + i] = [2.5 - i, -2.5]; P[10 + i] = [-2.5, -2.5 + i]; P[15 + i] = [-2.5 + i, 2.5]; }
  const mid = (a, k) => [P[a][0] * (1 - k), P[a][1] * (1 - k)]; P[C] = [0, 0]; P[21] = mid(5, 1 / 3); P[22] = mid(5, 2 / 3); P[24] = mid(15, 1 / 3); P[23] = mid(15, 2 / 3); P[25] = mid(10, 1 / 3); P[26] = mid(10, 2 / 3); P[28] = mid(0, 1 / 3); P[27] = mid(0, 2 / 3); return P;
})();
/* 밭과 밭을 잇는 줄 */
export const LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 16], [16, 17], [17, 18], [18, 19], [19, 0], [5, 21], [21, 22], [22, 20], [20, 23], [23, 24], [24, 15], [10, 25], [25, 26], [26, 20], [20, 27], [27, 28], [28, 0]];
const A = { 21: 22, 22: 20, 20: 23, 23: 24, 24: 15 }, B = { 25: 26, 26: 20, 20: 27, 27: 28, 28: DONE }, BACK = { 21: 5, 22: 21, 23: 20, 24: 23, 25: 10, 26: 25, 27: 20, 28: 27 };
/* 한 칸 앞: 모퉁이와 한가운데에서 떠날 때만 지름길로 꺾는다 */
function ahead(at, r, first) {
  if (at === HOME) return [1, 0]; if (first && at === 5) return [21, 1]; if (first && at === 10) return [25, 2]; if (first && at === C) return [27, 2];
  if (r === 1 && A[at]) return [A[at], 1]; if (r === 2 && B[at]) return [B[at], 2]; return at === 19 || at === 0 ? [DONE, 0] : [at + 1, 0];
}
/** n칸 걸어간 길. 뒷도(-1)는 온 길로 한 칸 */
export function walk(p, n) {
  let { at, r } = p; const way = [];
  if (n < 0) { if (at === 1) return { way: [DONE], at: DONE, r: 0 }; const b = at === C ? (r === 1 ? 22 : 26) : at === 15 && r === 1 ? 24 : BACK[at] ?? at - 1; return { way: [b], at: b, r: b < C && b !== 15 ? 0 : r }; }
  for (let i = 0; i < n && at !== DONE; i++) { [at, r] = ahead(at, r, !i); way.push(at); } return { way, at, r };
}
/** 새 판. o = { n: 말 수, spring: {밭: 더 가는 칸}, safe: [밭], stars: [밭] } */
export const fresh = o => ({ n: o.n, spring: { ...o.spring }, safe: new Set(o.safe), stars: new Set(o.stars), T: [0, 1].map(() => Array.from({ length: o.n }, () => ({ at: HOME, r: 0 }))) });
export const home = (S, t) => S.T[t].filter(p => p.at === DONE).length, won = (S, t) => home(S, t) === S.n;
/* 함께 움직이는 무리: 같은 밭의 우리 말은 한 덩어리. 출발 전인 말은 하나씩 */
export function groups(S, t, n = 1) {
  const L = []; S.T[t].forEach((p, i) => { if (p.at === DONE) return; if (p.at === HOME) { if (n > 0 && !L.some(g => g.at === HOME)) L.push({ at: HOME, who: [i] }); return; } const g = L.find(g => g.at === p.at); g ? g.who.push(i) : L.push({ at: p.at, who: [i] }); }); return L;
}
/** 이 무리가 n칸 가면 어디로, 무슨 일이: S는 바꾸지 않는다 */
export function look(S, t, g, n) {
  const p = S.T[t][g.who[0]], w = walk(p, n), hop = n > 0 && S.spring[w.at] ? walk({ at: w.at, r: w.r, on: 1 }, 0) : null; let { at, r } = w; const way = [...w.way]; let up = 0;
  if (hop) { up = S.spring[at]; for (let i = 0; i < up && at !== DONE; i++) [at, r] = ahead(at, r, false); }
  const meet = at === DONE ? [] : S.T[1 - t].map((q, i) => q.at === at ? i : -1).filter(i => i >= 0), hit = S.safe.has(at) ? [] : meet, join = at === DONE ? [] : S.T[t].map((q, i) => q.at === at && !g.who.includes(i) ? i : -1).filter(i => i >= 0);
  return { who: g.who, from: p.at, way, up, at, r, hit, join, done: at === DONE, again: hit.length > 0 || n >= 4 };
}
export function apply(S, t, m) { for (const i of m.who) Object.assign(S.T[t][i], { at: m.at, r: m.r }); for (const i of m.hit) Object.assign(S.T[1 - t][i], { at: HOME, r: 0 }); return m; }
/* ---------- 던지기 ---------- */
/** 꽃이 보이는 막대 수만큼. 하나도 없으면 모(5). back = 파란 꽃 막대만 보이면 뒷도 */
export const count = (f, back) => { const n = f.filter(Boolean).length; return !n ? 5 : back && n === 1 && f[0] ? -1 : n; };
export const NAME = { '-1': '뒷도', 1: '도 ' /* 계이름 「도」와 헷갈리지 않게 한 칸 */, 2: '개', 3: '걸', 4: '윷', 5: '모' };
/* ---------- 생각 ---------- */
const LEFT = (() => { const o = { [HOME]: 17, [DONE]: -4, 1: 16, 2: 15, 3: 14.4, 4: 14, 5: 8.5, 6: 13, 7: 12, 8: 11, 9: 10, 10: 5.6, 11: 9, 12: 8, 13: 7, 14: 6, 15: 5, 16: 4, 17: 3, 18: 2, 19: 1, 20: 2.8, 21: 7.8, 22: 6.6, 23: 7, 24: 6, 25: 4.8, 26: 3.8, 27: 1.9, 28: 1, 0: .5 }; return o; })();
const RISK = [0, .3, .42, .34, .24, .24];
export function worth(S, t) {
  let v = 0; for (const s of [0, 1]) { const k = s === t ? 1 : -1; for (const p of S.T[s]) v += k * (17 - LEFT[p.at]); const G = groups(S, s), F = groups(S, 1 - s); for (const g of G) { if (g.at === HOME || S.safe.has(g.at)) continue; let q = 0; for (const f of F) for (let n = 1; n < 6; n++) if (walk(S.T[1 - s][f.who[0]], n).at === g.at) q += RISK[n]; v -= k * Math.min(.8, q) * (17 - LEFT[g.at]) * g.who.length * (s === t ? .8 : .35); } } return v;
}
const copy = S => ({ ...S, T: S.T.map(L => L.map(p => ({ ...p }))) });
/** 가장 좋은 수. 셈이 비슷하면 앞의 것 */
export function best(S, t, n) { let b = null; for (const g of groups(S, t, n)) { const m = look(S, t, g, n), Q = copy(S); apply(Q, t, m); const v = worth(Q, t) + (m.again ? 4.5 : 0); if (!b || v > b.v + .01) b = { m, v }; } return b || { m: null, v: worth(S, t) }; }
/** k번까지 뒤집어 만들 수 있는 가장 좋은 막대. 바꿀 막대 번호를 돌려준다 */
export function wish(S, t, f, k, back) {
  let b = null; for (let q = 0; q < 16; q++) { const L = [0, 1, 2, 3].filter(i => q >> i & 1); if (L.length > k) continue; const n = count(f.map((v, i) => L.includes(i) ? !v : v), back), v = best(S, t, n).v - L.length * 1.1; if (!b || v > b.v + .01) b = { L, v, n }; } return b;
}
/* ---------- 판 ---------- */
export const LEVEL = [
  { n: 2, flip: 2, foe: 0, sec: 8, wise: .45, spring: {}, safe: [], stars: [2, 7, 12, 17, 22, 26, 23, 28] },
  { n: 3, flip: 2, foe: 1, sec: 7, wise: .55, spring: { 3: 2, 13: 2 }, safe: [8, 18], stars: [5, 10, 15, 20, 6, 27] },
  { n: 3, flip: 2, foe: 1, sec: 6, wise: 1, back: 1, wind: 1, spring: { 7: 3, 17: 2 }, safe: [3, 12, 20], stars: [5, 10, 15, 2, 22, 28] },
];
