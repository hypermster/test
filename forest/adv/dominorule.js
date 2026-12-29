// 도르르 도미노의 규칙: 마당 만들기, 손가락을 따라 도미노 세우기, 쓰러지는 차례 셈하기, 풀이 찾기. 그림은 하나도 없다.
const { sin, cos, hypot, atan2, min, max, abs, PI, ceil, floor, round } = Math, TAU = PI * 2;
// SP = 도미노 사이, V = 물결이 달리는 빠르기, REACH = 쓰러지며 닿는 거리, BALL = 구슬 빠르기
export const SP = .42, V = 4.8, REACH = 1.24, BALL = 5.4, DIRS = 8, JOIN = 1.15;
export const wrap = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
const near = (a, b) => hypot(a.x - b.x, a.z - b.z), rnd = (R, a, b) => a + (b - a) * R();

/* 냇물: 마당을 가로지르는 구불구불한 띠. 긴 쪽을 둘로 나눈다. off = 냇물 한가운데까지의 거리 */
export function streamAt(s, p) { const u = s.up ? p.x : p.z, v = s.up ? p.z : p.x; return v - (s.at + sin(u * s.f + s.p) * s.amp); }
const onBridge = (s, p) => s.bridge != null && abs((s.up ? p.x : p.z) - s.bridge) < s.bw / 2 - .22;
export function wet(M, p) { const s = M.stream; return !!s && abs(streamAt(s, p)) < s.r + .12 && !onBridge(s, p); }
/* 이 자리에 도미노를 세울 수 있을까? pad = 몸집 */
export function blocked(M, p, pad = .3) { const pg = min(pad, .32);
  if (abs(p.x) > M.W / 2 - .3 || abs(p.z) > M.D / 2 - .3) return 'edge'; if (wet(M, p)) return 'wet';
  for (const b of M.blocks) if (near(b, p) < b.r + pad) return b; for (const g of M.goals) if (near(g, p) < .74 + pg) return g; for (const h of M.holes) if (near(h, p) < .6 + pg) return h;
  if (M.ball && near(M.ball, p) < .56 + pg) return M.ball; return null;
}

/* ---------- 마당 만들기 ----------
   o = { n: 잠꾸러기 수, rocks, stream: 0|'bridge'|'ball'|'hole', ball, hole, order, stars, slack: 도미노 넉넉함 } */
export function make(R, W, D, o) {
  for (let k = 0; k < 400; k++) { const M = lay0(R, W, D, o); if (!M) continue; const A = solve(M); if (!A) continue; const n = A.reduce((s, l) => s + l.len, 0) / SP; if (n < 14) continue; M.max = ceil((n * o.slack + 6) / 5) * 5; M.way = A; if (!check(M)) continue; return M; }
  return null;
}
function lay0(R, W, D, o) {
  const up = D >= W, long = up ? D : W, wide = up ? W : D, at = (u, v) => up ? { x: u * wide / 2, z: -v * long / 2 } : { x: v * long / 2, z: u * wide / 2 };
  const M = { W, D, up, blocks: [], goals: [], stars: [], holes: [], stream: null, ball: null, order: !!o.order };
  M.start = { ...at(rnd(R, -.55, .55), -.86) }; M.start.a = up ? PI : PI / 2;
  if (o.stream) { M.stream = { up, at: (up ? -1 : 1) * rnd(R, -.12, .12) * long / 2, f: rnd(R, .5, .75), p: rnd(R, 0, 6), amp: .34, r: .62, bridge: null, bw: 1.9 }; if (o.stream === 'bridge') M.stream.bridge = rnd(R, -.62, .62) * wide / 2; }
  const far = (p, d) => near(p, M.start) > d && M.goals.every(q => near(q, p) > d) && M.stars.every(q => near(q, p) > d * .7) && M.holes.every(q => near(q, p) > d) && M.blocks.every(q => near(q, p) > q.r + d * .62) && (!M.ball || near(M.ball, p) > d), dry = p => !M.stream || abs(streamAt(M.stream, p)) > 1.5;
  const put = (f, d, n = 80) => { for (let i = 0; i < n; i++) { const p = f(); if (abs(p.x) < W / 2 - 1 && abs(p.z) < D / 2 - 1 && dry(p) && far(p, d)) return p; } return null; }, side = p => M.stream ? Math.sign(streamAt(M.stream, p)) * (up ? -1 : 1) : 1;
  /* 두더지 굴과 구슬은 냇물 이쪽과 저쪽을 이어 준다 */
  if (o.hole) { const a = put(() => at(rnd(R, -.7, .7), rnd(R, -.5, -.1)), 2.2), b = a && put(() => at(rnd(R, -.7, .7), rnd(R, .2, .6)), 2.6); if (!b || M.stream && side(a) === side(b)) return null; M.holes.push(a, b); }
  if (o.ball) { const b = put(() => at(rnd(R, -.7, .7), rnd(R, -.55, -.2)), 2.2); if (!b || M.stream && side(b) > 0) return null; M.ball = { ...b, d: 0 }; }
  /* 잠꾸러기들: 되도록 먼 쪽에, 서로 떨어져서 */
  for (let i = 0; i < o.n; i++) { const p = put(() => at(rnd(R, -.78, .78), i || o.order ? rnd(R, -.35, .86) : rnd(R, .5, .86)), 3.3); if (!p) return null; if (M.stream && (o.stream !== 'bridge') && side(p) < 0 && i === 0) return null; M.goals.push({ ...p, i }); }
  for (let i = 0; i < o.stars; i++) { const p = put(() => at(rnd(R, -.85, .85), rnd(R, -.6, .8)), 1.9); if (!p) return null; M.stars.push(p); }
  for (let i = 0; i < o.rocks; i++) { const r = rnd(R, .5, .95), p = put(() => at(rnd(R, -.8, .8), rnd(R, -.6, .75)), 1.5 + r * .5); if (p) M.blocks.push({ ...p, r, k: floor(R() * 5) }); }
  return M;
}

/* ---------- 풀이: 가까운 것부터 가지를 이어 붙인 나무 ---------- */
const C = .3;
function field(M, extra = []) { const nx = floor(M.W / C), nz = floor(M.D / C), ok = new Uint8Array(nx * nz), P = i => ({ x: (i % nx + .5) * C - nx * C / 2, z: (floor(i / nx) + .5) * C - nz * C / 2 }); for (let i = 0; i < nx * nz; i++) { const p = P(i); ok[i] = !blocked(M, p, .42) && !extra.some(g => near(g, p) < 1.6) ? 1 : 0; } return { nx, nz, ok, P, at: p => max(0, min(nx - 1, floor((p.x + nx * C / 2) / C))) + nx * max(0, min(nz - 1, floor((p.z + nz * C / 2) / C))) }; }
/* 여러 자리에서 한꺼번에 퍼져 나가 want(자리)가 참인 첫 칸까지의 길 */
function reach(F, from, want) {
  const n = F.nx * F.nz, d = new Float64Array(n).fill(1e9), prev = new Int32Array(n).fill(-1), H = []; const push = (k, v) => { let i = H.length; H.push([k, v]); while (i) { const j = (i - 1) >> 1; if (H[j][0] <= H[i][0]) break; [H[i], H[j]] = [H[j], H[i]]; i = j; } }, pop = () => { const t = H[0], e = H.pop(); if (H.length) { H[0] = e; let i = 0; for (;;) { let j = i * 2 + 1; if (j >= H.length) break; if (j + 1 < H.length && H[j + 1][0] < H[j][0]) j++; if (H[i][0] <= H[j][0]) break; [H[i], H[j]] = [H[j], H[i]]; i = j; } } return t; };
  for (const p of from) { const i = F.at(p); if (d[i] > 0) { d[i] = 0; push(0, i); } }
  while (H.length) { const [k, i] = pop(); if (k > d[i]) continue; const p = F.P(i); if (F.ok[i] && want(p)) { const w = []; for (let j = i; j >= 0; j = prev[j]) w.push(F.P(j)); return { way: w.reverse(), d: k }; } const x = i % F.nx, z = floor(i / F.nx); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b || x + a < 0 || z + b < 0 || x + a >= F.nx || z + b >= F.nz) continue; const j = i + a + b * F.nx; if (!F.ok[j]) continue; const e = k + C * (a && b ? 1.4142 : 1); if (e < d[j]) { d[j] = e; prev[j] = i; push(e, j); } } }
  return null;
}
/* 톱니 같은 길을 부드럽게 */
function smooth(M, w) { let L = w.filter((_, i) => i % 3 === 0 || i === w.length - 1); for (let k = 0; k < 2; k++) { const o = [L[0]]; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1]; o.push({ x: a.x * .75 + b.x * .25, z: a.z * .75 + b.z * .25 }, { x: a.x * .25 + b.x * .75, z: a.z * .25 + b.z * .75 }); } o.push(L[L.length - 1]); L = o; } return L.some(p => blocked(M, p, .2)) ? w : L; }
const length = w => { let s = 0; for (let i = 1; i < w.length; i++) s += near(w[i], w[i - 1]); return s; };
export const ray = (M, d) => { const L = [], a = d * TAU / DIRS, q = { x: M.ball.x, z: M.ball.z }; for (let s = 1; s < 30; s += .15) { const p = { x: q.x + sin(a) * s, z: q.z + cos(a) * s }; if (abs(p.x) > M.W / 2 || abs(p.z) > M.D / 2 || M.blocks.some(b => near(b, p) < b.r + .2)) break; L.push(p); if (M.goals.some(g => near(g, p) < .8)) break; } return L; };
export function solve(M) {
  const out = [], add = (r, o) => { const w = smooth(M, r.way); out.push({ way: w, len: length(w), ...o }); return w; }, S0 = { x: M.start.x + sin(M.start.a) * SP, z: M.start.z + cos(M.start.a) * SP };
  if (M.order) { let from = [S0]; for (const [i, g] of M.goals.entries()) { const r = reach(field(M, M.goals.slice(i + 1)), from, p => near(p, g) < REACH - .1); if (!r) return null; const w = add(r, { to: i }); from = [w[w.length - 1]]; } const F = field(M), tr = out.flatMap(l => l.way); for (const s of M.stars) { const r = reach(field(M, M.goals), tr, p => near(p, s) < .32) || reach(F, tr, p => near(p, s) < .32); if (!r) return null; tr.push(...add(r, { star: 1 })); } return out; }
  const F = field(M), tree = [S0], left = [...M.goals.map(g => [g, REACH - .1, 'to']), ...M.stars.map(s => [s, .32, 'star'])], holes = M.holes.length ? [0] : []; let ball = M.ball ? 1 : 0;
  while (left.length) {
    let b = null; for (const q of left) { const r = reach(F, tree, p => near(p, q[0]) < q[1]); if (r && (!b || r.d < b.r.d)) b = { r, q }; } if (b) { tree.push(...add(b.r, { [b.q[2]]: M.goals.indexOf(b.q[0]) })); left.splice(left.indexOf(b.q), 1); continue; }
    if (holes.length) { const r = reach(F, tree, p => near(p, M.holes[0]) < REACH - .1); if (!r) return null; tree.push(...add(r, { hole: 1 })); const h = M.holes[1]; for (let a = 0; a < 16; a++) { const p = { x: h.x + sin(a * TAU / 16) * .96, z: h.z + cos(a * TAU / 16) * .96 }; if (!blocked(M, p)) tree.push(p); } holes.pop(); continue; }
    if (ball) { const r = reach(F, tree, p => near(p, M.ball) < REACH - .1); if (!r) return null; tree.push(...add(r, { ball: 1 })); let best = null; for (let d = 0; d < DIRS; d++) { const L = ray(M, d).filter(p => !blocked(M, p, .42) && (!M.stream || streamAt(M.stream, p) * streamAt(M.stream, M.ball) < 0)); if (!L.length) continue; for (const q of left) { const r = reach(F, L, p => near(p, q[0]) < q[1]); if (r && q[2] === 'to' && (!best || r.d < best.r.d)) best = { r, d, L }; } } if (!best) return null; M.ball.sol = best.d; tree.push(...best.L); ball = 0; continue; }
    return null;
  }
  return out;
}

/* ---------- 도미노 세우기 ----------
   S.n = 도미노들 { x, z, a: 보는 쪽, l: 줄 번호, to: [이어진 것] }, S.tip = 지금 그리는 끝, S.line = 줄 번호 */
export const fresh = M => ({ n: [], tip: -1, line: 0, len: 0, why: null });
const mix = (a, b, k) => a + (b - a) * k;
const link = (S, a, b) => { if (a !== b && !S.n[a].to.includes(b)) { S.n[a].to.push(b); S.n[b].to.push(a); } };
export function put(S, x, z, a) { S.n.push({ x, z, a, l: S.line, to: [], id: S.id = (S.id || 0) + 1 }); return S.n.length - 1; }
/* 맨 끝 도미노 하나를 치운다 */
export function drop(S) { const i = S.n.length - 1, q = S.n[i]; for (const j of q.to) S.n[j].to.splice(S.n[j].to.indexOf(i), 1); S.n.pop(); S.tip = q.up ?? -1; S.len = max(0, S.len - 1); if (S.tip >= 0 && S.n[S.tip].l === q.l) { /* 앞 도미노의 보는 쪽을 되돌린다 */ const p = S.n[S.tip]; if (p.up != null && p.up >= 0) p.a = atan2(p.x - S.n[p.up].x, p.z - S.n[p.up].z); } return q; }
/* 손가락을 댄 자리: 가까운 도미노나 시작 자리에 이어 붙이고, 아니면 그 자리에서 새 줄 */
export function begin(S, M, x, z) {
  const p = { x, z }; let b = -1, d = JOIN; S.n.forEach((q, i) => { const e = near(q, p); if (e < d) { d = e; b = i; } }); S.line++; S.len = 0; S.why = null; S.path = []; S.pi = 0; S.met = 0;
  if (b >= 0) { S.tip = b; /* 종이나 굴에 닿은 끝은 다 된 길: 지우지 않고 거기서 새로 갈라진다 */ if (b === S.n.length - 1 && ![...M.goals, ...M.holes, ...(M.ball ? [M.ball] : [])].some(g => near(g, S.n[b]) < REACH)) { S.line = S.n[b].l; S.len = S.n.reduce((k, q) => k + (q.l === S.line), 0); } return 'join'; } const s = { x: M.start.x + sin(M.start.a) * SP, z: M.start.z + cos(M.start.a) * SP }; if (near(M.start, p) < 1.7 || near(s, p) < 1.3) { S.tip = -2; return 'start'; } S.tip = -3; S.at = p; return 'free';
}
const heading = (S, i) => { const q = S.n[i]; return q.up != null && q.up >= 0 ? atan2(q.x - S.n[q.up].x, q.z - S.n[q.up].z) : null; };
/* 손가락이 (x,z)로 갔다. 도미노가 손가락이 지나온 길(S.path)을 그대로 따라가며 선다. 돌려주는 값 = 새로 선 수 */
export function drag(S, M, x, z) {
  const f = { x, z }; let made = 0; S.why = null; S.path.push(f); if (S.tip >= 0 && near(S.n[S.tip], f) < SP) { S.path = [f]; S.pi = 0; }
  if (S.tip < -1) { if (S.n.length >= M.max) { S.why = 'max'; return 0; } const p = S.tip === -2 ? { x: M.start.x + sin(M.start.a) * SP, z: M.start.z + cos(M.start.a) * SP } : S.at; if (near(p, f) < .12) return 0; if (blocked(M, p)) { S.at = f; return 0; } const i = put(S, p.x, p.z, S.tip === -2 ? M.start.a : atan2(f.x - p.x, f.z - p.z)); S.n[i].up = null; S.tip = i; S.len = 1; made++; }
  /* 되돌아가면 지워진다: 방금 세운 여섯 개 안에서 손가락 가까이로 */
  if (S.len > 1) { let j = S.tip, k = 0, b = 0, d = near(S.n[S.tip], f); while (k < 6 && k < S.len - 1) { j = S.n[j].up; if (j == null || j < 0) break; k++; const e = near(S.n[j], f); if (e < d && e < SP * 1.05) { d = e; b = k; } } if (b > 0 && k > 0 && d < near(S.n[S.tip], f) - .1) { for (let q = 0; q < b; q++) drop(S); S.path = [f]; S.pi = 0; return -b; } }
  for (let g = 0; g < 80; g++) {
    if (S.tip < 0) break; const t = S.n[S.tip], P = S.path; let k = S.pi; while (k < P.length && near(P[k], t) < SP * .98) k++; if (k >= P.length) break; if (S.n.length >= M.max) { S.why = 'max'; break; }
    const h = S.len > 0 ? heading(S, S.tip) : null; let ok = null, join = -1;
    for (let u = k, m = 0; m < 26 && !ok && join < 0; m++, u++) { if (m === 25) u = P.length - 1; if (u >= P.length) break; let to = P[u]; const d0 = near(to, t); if (d0 < SP * .98) continue; if (u < P.length - 1) { const w = blocked(M, to); if (w) { S.why ||= w; continue; } }
      /* 길 위에서 꼭 한 칸 떨어진 곳 */ if (u > 0 && near(P[u - 1], t) < SP * .98) { let a = 0, b = 1; for (let n = 0; n < 8; n++) { const c = (a + b) / 2; near({ x: mix(P[u - 1].x, to.x, c), z: mix(P[u - 1].z, to.z, c) }, t) < SP ? a = c : b = c; } to = { x: mix(P[u - 1].x, to.x, b), z: mix(P[u - 1].z, to.z, b) }; }
      const want = atan2(to.x - t.x, to.z - t.z), D = near(to, t); let a0 = want; if (h != null) { const w = wrap(want - h); if (abs(w) > 1.1) a0 = h + Math.sign(w) * 1.1; } let cand = -1;
      for (const e of [0, .25, -.25, .5, -.5, .8, -.8, 1.15, -1.15, 1.5, -1.5]) { const a = a0 + e; if (h != null && abs(wrap(a - h)) > 1.32) continue; const p = { x: t.x + sin(a) * SP, z: t.z + cos(a) * SP }, w = blocked(M, p); if (w) { S.why ||= w; continue; } let q = -1, qd = SP * .55; S.n.forEach((v, i) => { const e = i === S.tip ? 9 : near(v, p); if (e < qd) { qd = e; q = i; } });
        /* 이미 선 도미노와 만나면 거기에 이어 붙이고 계속 간다 */ if (q >= 0) { if (!e && !(S.n[q].l === S.line && S.n.length - q < 6)) { join = q; break; } if (cand < 0 && S.n[q].l !== S.line && near(S.n[q], to) < D - .1) cand = q; continue; }
        if (near(p, to) > D + .02 && !(h != null && a0 !== want && g < 4)) continue; ok = { p, a }; break; }
      if (!ok && join < 0) join = cand; if (ok || join >= 0) S.pi = u;
    }
    if (join >= 0) { link(S, S.tip, join); S.tip = join; S.len = 0; S.met = 1; S.why = null; continue; }
    if (!ok) break; S.why = null; const i = put(S, ok.p.x, ok.p.z, ok.a); S.n[i].up = S.tip; link(S, i, S.tip); if (S.len > 0 || t.to.length < 2) t.a = t.up != null && t.up >= 0 ? t.a + wrap(ok.a - t.a) / 2 : S.tip === 0 && near(t, M.start) < .6 ? t.a : ok.a; S.tip = i; S.len++; made++;
    /* 다른 줄 옆을 지나면 서로 이어진다 */ S.n.forEach((q, j) => { if (j !== i && j !== S.n[i].up && near(q, S.n[i]) < SP * 1.12 && S.n[i].up !== q.up && !(q.l === S.line && i - j < 4)) link(S, i, j); });
  }
  return made;
}
/* 손가락을 뗐다. 끝이 다른 줄이나 종, 시작 자리 가까이면 마저 이어 준다 */
export function finish(S, M) {
  if (S.tip < 0) return 0; const t = S.n[S.tip]; let made = 0, b = null, d = 2; for (const g of [...M.goals, ...M.holes, ...(M.ball ? [M.ball] : [])]) { const e = near(g, t); if (e >= REACH - .06 && e < d) { d = e; b = g; } }
  const go = S.len > 0 || S.met; if (go) S.n.forEach((q, j) => { if (q.l === S.line) return; const e = near(q, t); if (e > SP * 1.12 && e < min(d, JOIN)) { d = e; b = q; } });
  if (b && go) { const lim = b.to ? SP : 1.1; for (let k = 0; k < 4; k++) { const n = S.n[S.tip], e = near(n, b); if (e < (b.to ? SP * 1.12 : REACH - .06)) break; const a = atan2(b.x - n.x, b.z - n.z), g = e - lim; if (S.len > 0 && g < SP * .6 && n.up != null && n.up >= 0) { n.x += sin(a) * g; n.z += cos(a) * g; break; } if (S.n.length >= M.max) break; const st = min(SP, max(.3, g)), p = { x: n.x + sin(a) * st, z: n.z + cos(a) * st }; if (blocked(M, p, .28)) break; const i = put(S, p.x, p.z, a); S.n[i].up = S.tip; link(S, i, S.tip); S.tip = i; S.len++; made++; } if (b.to && near(S.n[S.tip], b) < SP * 1.4) link(S, S.tip, S.n.indexOf(b)); }
  S.tip = -1; return made;
}
/* 줄 하나를 통째로 치운다 (마지막에 그린 줄부터) */
export function undo(S) { const out = []; if (!S.n.length) return out; const l = S.n[S.n.length - 1].l; while (S.n.length && S.n[S.n.length - 1].l === l) { const i = S.n.length - 1, q = S.n[i]; for (const j of q.to) S.n[j].to.splice(S.n[j].to.indexOf(i), 1); out.push(S.n.pop()); } S.tip = -1; return out; }

/* ---------- 쓰러지는 차례 ----------
   t[i] = 그 도미노가 쓰러지기 시작하는 때, from[i] = 누가 밀었나(보는 쪽 각도), ev = 일어난 일들 */
export function wave(S, M) {
  const n = S.n.length, t = new Array(n).fill(Infinity), dir = new Array(n).fill(0), par = new Array(n).fill(-1), ev = [], Q = [], done = { goal: {}, star: {}, hole: 0, ball: 0 }; const add = (at, k, i, a, p = -1) => { Q.push({ at, k, i, a, p }); };
  S.n.forEach((q, i) => { if (near(q, M.start) < SP * 1.7) add(.02, 'n', i, M.start.a); });
  let end = 0; for (let g = 0; g < 20000 && Q.length; g++) {
    let b = 0; for (let i = 1; i < Q.length; i++) if (Q[i].at < Q[b].at) b = i; const e = Q.splice(b, 1)[0];
    if (e.k !== 'n') { ev.push(e); end = max(end, e.at); continue; } if (t[e.i] <= e.at) continue; const q = S.n[e.i]; t[e.i] = e.at; dir[e.i] = e.a; par[e.i] = e.p; end = max(end, e.at);
    for (const j of q.to) if (t[j] === Infinity) { const d = near(q, S.n[j]); add(e.at + d / V, 'n', j, atan2(S.n[j].x - q.x, S.n[j].z - q.z), e.i); }
    M.stars.forEach((s, i) => { if (!done.star[i] && near(s, q) < .72) { done.star[i] = 1; add(e.at + .08, 'star', i); } });
    M.goals.forEach((s, i) => { if (!done.goal[i] && near(s, q) < REACH) { done.goal[i] = 1; add(e.at + .16, 'goal', i); } });
    if (!done.hole) M.holes.forEach((s, i) => { if (done.hole || near(s, q) >= REACH) return; done.hole = 1; const o = M.holes[1 - i]; add(e.at + .14, 'dive', i); add(e.at + .75, 'pop', 1 - i); S.n.forEach((r, j) => { if (near(o, r) < REACH) add(e.at + .85, 'n', j, atan2(r.x - o.x, r.z - o.z), e.i); }); });
    if (M.ball && !done.ball && near(M.ball, q) < REACH) { done.ball = 1; const a = M.ball.d * TAU / DIRS, t0 = e.at + .16; let s = 0, hit = null; const L = ray(M, M.ball.d); for (const p of L) { s = near(p, M.ball); const j = S.n.findIndex(r => near(r, p) < .42); if (j >= 0) { hit = j; break; } } const last = L[L.length - 1] || M.ball, len = hit != null ? s : near(last, M.ball); add(t0, 'roll', 0, { a, len, hit: hit != null }); const tE = t0 + len / BALL; if (hit != null) add(tE, 'n', hit, a, e.i); else { const g2 = M.goals.findIndex(g => near(g, last) < .95); if (g2 >= 0 && !done.goal[g2]) { done.goal[g2] = 1; add(tE + .05, 'goal', g2); } } add(tE, 'stop', 0); }
  }
  const bells = ev.filter(e => e.k === 'goal').map(e => e.i), all = bells.length === M.goals.length, right = !M.order || bells.every((v, i) => v === i); return { t, dir, par, ev: ev.sort((a, b) => a.at - b.at), end, bells, stars: ev.filter(e => e.k === 'star').map(e => e.i), all, ok: all && right };
}
/* 풀이대로 손가락을 움직여 정말 되는지 본다 */
/* 손가락이 a에서 b로 갔다: 잘게 나눠서 */
export function stroke(S, M, a, b) { const k = ceil(near(a, b) / .2) || 1; let n = 0; for (let i = 1; i <= k; i++) n += drag(S, M, mix(a.x, b.x, i / k), mix(a.z, b.z, i / k)); return n; }
export function play(M) { const S = fresh(M); if (M.ball && M.ball.sol != null) M.ball.d = M.ball.sol; for (const l of M.way) { const w = l.way; begin(S, M, w[0].x, w[0].z); for (let i = 1; i < w.length; i++) stroke(S, M, w[i - 1], w[i]); finish(S, M); } return S; }
function check(M) { const d = M.ball?.d, S = play(M), r = wave(S, M); if (M.ball) M.ball.d = (M.ball.sol + 3) % DIRS; M.need = S.n.length; return r.ok && r.stars.length === M.stars.length && S.n.length <= M.max; }

/* ---------- 마지막 그림: 스물네 칸 네모에 색을 칠한다 ---------- */
export const PN = 24;
const ell = (x, y, a, b) => hypot(x / a, y / b), five = (x, y, r0, r1) => { const a = atan2(x, y), u = abs(((a / TAU * 5 + .5) % 1 + 1) % 1 - .5) * 2; return hypot(x, y) < r0 + (r1 - r0) * (1 - u) ** 1.25; };
const PIC = {
  heart: (x, y) => { const X = abs(x) * 1.18, Y = y * 1.16 + .06, k = (X * X + Y * Y - .58) ** 3 - X * X * Y * Y * Y * 1.5; if (k < 0) return ell(abs(x) - .27, y - .12, .085, .13) < 1 ? '#5b3246' : ell(abs(x) - .45, y + .1, .12, .08) < 1 ? '#ffb7c9' : ell(x, y + .13, .1, .07) < 1 ? '#d9406a' : ell(x + .5, y - .42, .1, .1) < 1 ? '#ffd9e4' : '#ff6f91'; return (floor((x + 1) * 6) + floor((y + 1) * 6)) % 2 ? '#fff0c9' : '#ffe39a'; },
  rabbit: (x, y) => { const X = abs(x); if (ell(X, y + .27, .66, .52) < 1) { if (abs(X - .29) < .083 && abs(y + .17) < .125) return '#5b3246'; if (ell(X - .47, y + .4, .12, .08) < 1) return '#ffb3c6'; if (ell(X, y + .37, .1, .07) < 1) return '#ff6f91'; if (y < -.6 && ell(X, y + .72, .3, .1) < 1) return '#ff8fa8'; return '#fffaf2'; } if (ell(X - .32, y - .52, .17, .42) < 1) return ell(X - .32, y - .48, .085, .28) < 1 ? '#ffb3c6' : '#fffaf2'; return y < -.66 ? '#8fd66f' : ell(X - .82, y - .7, .16, .1) < 1 ? '#ffffff' : '#8ad3f2'; },
  star: (x, y) => { if (five(x, y + .04, .5, .98)) return abs(abs(x) - .25) < .083 && abs(y - .04) < .125 ? '#5b3246' : ell(abs(x) - .42, y + .15, .1, .07) < 1 ? '#ff9fb4' : ell(x, y + .17, .1, .06) < 1 ? '#d9604a' : '#ffd24a'; const i = round((x + 1) * 12), j = round((y + 1) * 12); return (i * 7 + j * 11) % 23 === 0 ? '#ffffff' : '#7d7be0'; },
  flower: (x, y) => { const Y = y - .24, r = hypot(x, Y); if (r < .24) return ell(abs(x) - .1, Y - .03, .05, .07) < 1 ? '#5b3246' : '#ffc93c'; for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + .52; if (hypot(x - sin(a) * .42, Y - cos(a) * .42) < .235) return k % 2 ? '#ff8fb4' : '#ff6f9c'; } if (abs(x) < .06 && y < 0 && y > -.84) return '#4fb36a'; if (ell(abs(x) - .26, y + .56 - (abs(x) - .26) * .7, .22, .1) < 1) return '#5fc47a'; return y < -.8 ? '#8fd66f' : '#c8ecff'; },
  rainbow: (x, y) => { const r = hypot(x * 1.02, y + .52), k = floor((1.17 - r) / .125); if (min(ell(abs(x) - .74, y + .5, .25, .19), ell(abs(x) - .56, y + .56, .18, .15), ell(abs(x) - .92, y + .58, .16, .13)) < 1) return '#ffffff'; if (y > -.52 && k >= 0 && k < 6) return ['#ff6f7d', '#ffa14d', '#ffd84d', '#79d279', '#6bb8f5', '#a98bea'][k]; if (y < -.68) return '#8fd66f'; return ell(x, y + .28, .17, .17) < 1 ? '#ffd24a' : '#cdeeff'; },
  cake: (x, y) => { if (abs(x) < .06 && y > .3 && y < .62) return '#6fc3f0'; if (ell(x, y - .74, .09, .14) < 1) return '#ff9d2e'; const X = abs(x); if (X < .5 && y <= .34 && y > -.12) return y > .18 - .08 * abs(sin(x * 10)) ? '#fffaf2' : '#ff9fc0'; if (X < .76 && y <= -.12 && y > -.68) return y > -.3 - .08 * abs(sin(x * 9 + 1)) ? '#fffaf2' : ell((abs(x) + .001) % .34 - .17, y + .52, .08, .08) < 1 ? '#ff6f91' : '#f2bd80'; if (X < .92 && y <= -.68 && y > -.82) return '#8a5a44'; return (floor((x + 1) * 12) * 5 + floor((y + 1) * 12) * 7) % 29 === 0 ? '#ffd25e' : '#d9c9f7'; },
};
export const PICS = Object.keys(PIC);
/* 왼쪽 위부터 한 줄씩. 바탕까지 모두 색이 있다 */
export const paint = k => Array.from({ length: PN * PN }, (_, i) => PIC[k]((i % PN + .5) / PN * 2 - 1, 1 - (floor(i / PN) + .5) / PN * 2));

/* 단계마다 나오는 마당들 */
export const COURSE = [
  [{ n: 1, rocks: 2, stars: 1, slack: 1.7 }, { n: 2, rocks: 3, stars: 2, slack: 1.6 }, { n: 2, rocks: 2, stars: 2, stream: 'bridge', slack: 1.6 }],
  [{ n: 2, rocks: 4, stars: 2, stream: 'bridge', slack: 1.45 }, { n: 2, rocks: 2, stars: 2, stream: 'dig', hole: 1, slack: 1.4 }, { n: 1, rocks: 2, stars: 2, stream: 'ball', ball: 1, slack: 1.5 }, { n: 3, rocks: 4, stars: 2, slack: 1.35 }],
  [{ n: 2, rocks: 4, stars: 2, order: 1, slack: 1.35 }, { n: 2, rocks: 3, stars: 2, stream: 'ball', ball: 1, slack: 1.3 }, { n: 3, rocks: 3, stars: 2, order: 1, slack: 1.3 }, { n: 3, rocks: 3, stars: 3, stream: 'dig', hole: 1, slack: 1.25 }],
];
