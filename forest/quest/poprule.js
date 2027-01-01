// 팝업 그림책의 쪽마다 있는 수수께끼: 모양은 poppage.js, 여기는 규칙과 문제 만들기. 만든 문제는 모두 끝까지 풀어 보고 내보낸다.
// R = { r(): 0~1 }. 난이도 d = 1, 2, 3
const int = (R, n) => R() * n | 0, pick = (R, a) => a[int(R, a.length)], mixUp = (R, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(R, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 넓이 우선 찾기: next(s) = [[움직임, 다음]…], 답의 길(움직임 목록)을 돌려준다
export function solve(s0, key, next, won, cap = 20000) {
  const seen = new Map([[key(s0), null]]), Q = [s0]; if (won(s0)) return [];
  for (let i = 0; i < Q.length && i < cap; i++) { const s = Q[i], k = key(s); for (const [m, t] of next(s)) { const q = key(t); if (seen.has(q)) continue; seen.set(q, [k, m]); if (won(t)) { const L = []; for (let a = q; seen.get(a); a = seen.get(a)[0]) L.unshift(seen.get(a)[1]); return L; } Q.push(t); } }
  return null;
}

/* ---------- 숲: 밀어서 옮기는 다리 ----------
   길 두 줄에 물이 흐르는 틈이 있고, 종이 탭을 밀면 줄마다 하나씩 있는 다리가 함께 움직인다. way = 줄마다 다리가 움직이는 쪽 */
export function forest(R, d) {
  for (;;) {
    const lanes = d > 1 ? 3 : 2, L = []; for (let k = 0; k < lanes; k++) { const gaps = mixUp(R, [0, 1, 2]).slice(0, d > 1 || k ? 2 : 2).sort(); L.push({ gaps, way: k ? pick(R, [1, -1]) : 1, off: 0 }); }
    const q = { kind: 'forest', d, L, n: 3, at0: 1 }; const at = (l, s) => l.way > 0 ? s : 2 - s; q.over = (k, s) => at(L[k], s);
    // 주인공은 틈 앞에서 기다린다: 자리 = [줄, 건넌 틈 수]
    const next = s => { const o = []; for (const n of [s.x - 1, s.x + 1]) if (n >= 0 && n < 3) o.push([{ tab: 0, to: n }, go({ ...s, x: n })]); return o; };
    const go = s => { while (s.k < lanes) { const l = L[s.k], g = l.gaps; const i = s.k % 2 ? g.length - 1 - s.i : s.i; if (s.i >= g.length) { s = { ...s, k: s.k + 1, i: 0 }; continue; } if (q.over(s.k, s.x) === g[i]) s = { ...s, i: s.i + 1 }; else break; } return s; };
    q.go = go; q.start = { x: q.at0, k: 0, i: 0 }; q.next = next; q.won = s => s.k >= lanes; q.key = s => s.x + '/' + s.k + '/' + s.i;
    const a = solve(go(q.start), q.key, next, q.won); if (!a || a.length < (d > 1 ? 6 : 3) || a.length > 9) continue; if (go(q.start).k || go(q.start).i) continue; q.way = a; return q;
  }
}

/* ---------- 꽃밭: 날씨 돌림판 ----------
   비 0, 해 1, 달 2, 바람 3. 계단이 되는 식물마다 좋아하는 날씨가 다르다.
   튤립: 비를 맞으면 자라고, 해가 뜨면 핀다. 달이 뜨면 다시 오므린다 / 버섯: 비가 오면 쑥 크고, 해가 뜨면 쪼그라든다
   달맞이꽃: 달이 떠 있을 때만 핀다 / 해바라기: 해가 뜨면 피고, 비가 오면 고개를 숙인다 / 솜구름: 비가 오면 오고, 바람이 불면 떠난다 */
export const RAINY = 0, SUNNY = 1, MOON = 2, WINDY = 3;
const GROW = {
  tulip: { s: 0, on: (s, w) => w === 0 ? (s ? s : 1) : w === 1 ? (s ? 2 : 0) : w === 2 ? (s ? 1 : 0) : s, ok: s => s === 2 },
  shroom: { s: 0, on: (s, w) => w === 0 ? 1 : w === 1 ? 0 : s, ok: s => s === 1 },
  moon: { s: 0, on: (s, w) => w === 2 ? 1 : 0, ok: s => s === 1 },
  sunny: { s: 0, on: (s, w) => w === 1 ? 1 : w === 0 ? 0 : s, ok: s => s === 1 },
  cloud: { s: 0, on: (s, w) => w === 0 ? 1 : w === 3 ? 0 : s, ok: s => s === 1 },
};
export const PLANTS = Object.keys(GROW);
export function garden(R, d) {
  const n = d === 1 ? 3 : d === 2 ? 4 : 5, pool = d === 1 ? ['tulip', 'shroom', 'moon', 'sunny'] : ['tulip', 'shroom', 'moon', 'sunny', 'cloud'], W = d === 1 ? [0, 1, 2] : [0, 1, 2, 3];
  for (;;) {
    const P = []; while (P.length < n) { const k = pick(R, pool); if (P.at(-1) !== k && P.filter(q => q === k).length < 2) P.push(k); } if (d === 1 && new Set(P).size < 3) continue;
    const w0 = pick(R, W), q = { kind: 'garden', d, P, W, w0 }, start = { w: w0, s: P.map(k => GROW[k].on(GROW[k].s, w0)), i: -1 };
    // 밟고 있던 것이 오므라들면 그 앞에 서 있던 자리로 내려온다 (모두 닫혔으면 맨 처음으로)
    const go = s => { let i = s.i; while (i >= 0 && i < n && !GROW[P[i]].ok(s.s[i])) i--; while (i + 1 <= n && (i + 1 === n || GROW[P[i + 1]].ok(s.s[i + 1]))) { i++; if (i === n) break; } return { ...s, i }; };
    const turn = (s, w) => go({ w, s: P.map((k, j) => GROW[k].on(s.s[j], w)), i: s.i });
    q.open = (k, s) => GROW[k].ok(s); q.go = go; q.turn = turn; q.start = start; q.next = s => W.filter(w => w !== s.w).map(w => [{ wheel: w }, turn(s, w)]); q.won = s => s.i >= n; q.key = s => s.w + '/' + s.s.join('') + '/' + s.i;
    if (go(start).i >= 0) continue; const a = solve(start, q.key, q.next, q.won), lo = [0, 3, 4, 5][d], hi = [0, 4, 6, 9][d]; if (!a || a.length < lo || a.length > hi) continue; q.way = a; return q;
  }
}

/* ---------- 바다: 물 높이와 바람 ----------
   배는 종이 탭으로 옆으로, 물 높이 손잡이로 위아래로 간다. 바위(칸)에는 못 들어간다. 왼쪽 아래에서 오른쪽 위 나루까지 */
export function sea(R, d) {
  const W = d === 3 ? 6 : 5, H = d === 1 ? 3 : 4;
  for (;;) {
    const w = Array.from({ length: H }, () => Array(W).fill(0)), n = [0, 3, 6, 9][d]; let k = 0; for (let t = 0; t < 60 && k < n; t++) { const x = int(R, W), y = int(R, H); if ((x === 0 && y === 0) || (x === W - 1 && y === H - 1) || w[y][x]) continue; w[y][x] = 1; k++; }
    const q = { kind: 'sea', d, w, W, H }; q.free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !w[y][x]; q.start = { x: 0, y: 0 }; q.won = s => s.x === W - 1 && s.y === H - 1; q.key = s => s.x + ',' + s.y;
    q.next = s => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => q.free(s.x + a, s.y + b)).map(([a, b]) => [{ dx: a, dy: b }, { x: s.x + a, y: s.y + b }]);
    const a = solve(q.start, q.key, q.next, q.won); if (!a) continue; let turns = 0; for (let i = 1; i < a.length; i++) if (!a[i].dx !== !a[i - 1].dx) turns++;
    // 배가 떠 있는 물 아래쪽의 바위는 물속에 있는 것처럼, 위쪽은 하늘에 매달린 것처럼 보이면 된다. 꺾는 수로 어려움을 잰다
    if (turns < [0, 2, 4, 6][d] || turns > [0, 3, 5, 9][d]) continue; if (d > 1 && !a.some(m => m.dx < 0 || m.dy < 0) && R() < .75) continue; q.way = a; q.turns = turns; return q;
  }
}

/* ---------- 성: 함께 움직이는 승강기 ----------
   탭 하나를 밀면 이어진 승강기들이 함께 오르내린다. 옆 승강기와 높이가 같으면 건너간다. 끝까지 오르거나 내려간 승강기가 있으면 탭이 더 밀리지 않는다 */
export function castle(R, d) {
  const n = d === 1 ? 2 : 3, T = d === 1 ? 2 : d === 2 ? 2 : 3, H = 3;
  for (;;) {
    const M = Array.from({ length: n }, () => Array.from({ length: T }, () => pick(R, [-1, 0, 0, 1, 1]))), h0 = M.map(() => int(R, H + 1)); if (M.some(r => !r.some(v => v))) continue; let bad = false; for (let t = 0; t < T; t++) if (M.filter(r => r[t]).length < (t || d === 1 ? 1 : 2)) bad = true; if (bad) continue;
    for (let i = 0; i < T; i++) for (let j = i + 1; j < T; j++) if (M.every(r => r[i] === r[j]) || M.every(r => r[i] === -r[j])) bad = true; if (bad) continue;
    const q = { kind: 'castle', d, M, h0, n, T, H }; const go = s => { let i = s.i; for (;;) { if (i === -1) { if (s.h[0] === 0) i = 0; else break; } else if (i === n - 1) { if (s.h[i] === H) i = n; break; } else if (s.h[i + 1] === s.h[i]) i++; else break; } return { ...s, i }; };
    const push = (s, t, v) => { const h = s.h.map((a, j) => a + M[j][t] * v); return h.some(a => a < 0 || a > H) ? null : go({ h, i: s.i }); };
    q.push = push; q.go = go; q.start = { h: h0, i: -1 }; q.key = s => s.h.join('') + '/' + s.i; q.won = s => s.i >= n; q.next = s => { const o = []; for (let t = 0; t < T; t++) for (const v of [1, -1]) { const e = push(s, t, v); if (e) o.push([{ tab: t, by: v }, e]); } return o; };
    if (go(q.start).i > 0) continue; const a = solve(go(q.start), q.key, q.next, q.won), lo = [0, 3, 5, 7][d], hi = [0, 5, 8, 11][d]; if (!a || a.length < lo || a.length > hi) continue; q.way = a; return q;
  }
}

/* ---------- 눈 나라: 접는 길 ----------
   접는 자리 j를 누르면 이웃한 두 칸(j, j+1)이 함께 접혀 들어가고 길이 짧아진다. 집게 F개로 구덩이(1)를 모두 숨겨야 한다.
   등불(2)이 서 있는 칸은 접히지 않는다. 줄이 둘이면 한 번 접을 때 두 줄이 함께 접힌다. 왼쪽부터 차례로 접기만 해서는 풀리지 않는 문제만 낸다 */
export function snow(R, d) {
  const N = d === 1 ? 8 : 10, F = d === 1 ? 2 : 3, rows = d === 3 ? 2 : 1;
  for (;;) {
    const G = Array.from({ length: rows }, () => { let left = d === 1 ? 1 : d === 2 ? 1 : 1; return Array.from({ length: N }, (_, i) => { if (!i || i === N - 1) return 0; const r = R(); if (r < (rows > 1 ? .3 : .46)) return 1; if (r > .82 && left) { left--; return 2; } return 0; }); });
    const J = []; for (let j = 1; j < N - 2; j++) if (G.every(r => r[j] !== 2 && r[j + 1] !== 2)) J.push(j); const pit = i => G.some(r => r[i] === 1), hid = (S, i) => S.includes(i) || S.includes(i - 1), pits = []; for (let i = 1; i < N - 1; i++) if (pit(i)) pits.push(i); const ok = S => S.length <= F && pits.every(i => hid(S, i)), can = (S, j) => S.length < F && !S.includes(j) && !S.includes(j - 1) && !S.includes(j + 1);
    if (pits.length < F || J.length < F + 1) continue; const all = []; const rec = (k, S) => { if (S.length === F) { if (ok(S)) all.push(S); return; } for (let a = k; a < J.length; a++) if (can(S, J[a])) rec(a + 1, [...S, J[a]]); }; rec(0, []); if (!all.length || all.length > (d === 1 ? 2 : 1) || all.some(S => S.some((_, k) => ok(S.filter((_, a) => a !== k))))) continue;
    // 왼쪽(오른쪽) 구덩이부터 무턱대고 접으면 막히는지
    const greedy = v => { const S = []; for (const i of v > 0 ? pits : [...pits].reverse()) if (!hid(S, i)) { const q = v > 0 ? i : i - 1; if (!J.includes(q) || !can(S, q)) return false; S.push(q); } return ok(S); }; const a1 = greedy(1), a2 = greedy(-1); if (d === 1 ? a1 && a2 : a1 || a2) continue;
    const q = { kind: 'snow', d, N, F, rows, G, J, sol: all[0], ok, can, hid }; q.start = { S: [] }; q.key = s => [...s.S].sort().join(); q.won = s => s.S.length === F && ok(s.S); q.next = s => J.map(j => s.S.includes(j) ? [{ fold: j }, { S: s.S.filter(a => a !== j) }] : can(s.S, j) ? [{ fold: j }, { S: [...s.S, j] }] : null).filter(Boolean); q.way = all[0].map(j => ({ fold: j })); return q;
  }
}

export const KINDS = { forest, garden, sea, castle, snow };
// 단계마다의 책: 쪽 = [종류, 어려움]
export const BOOKS = [[['forest', 1], ['garden', 1], ['sea', 1]], [['snow', 1], ['castle', 1], ['garden', 2], ['sea', 2]], [['castle', 2], ['snow', 2], ['sea', 3], ['garden', 3]]];
export const bind = (R, L) => BOOKS[L].map(([k, d]) => KINDS[k](R, d));
