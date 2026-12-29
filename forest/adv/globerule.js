// 데굴데굴 스노볼의 규칙: 둥근 미로 만들기, 구슬 굴리기, 길 찾기. 그림은 전혀 모른다.
// 미로와 함께 도는 좌표로 셈한다. phi = 스노볼이 돌아간 각도, 중력만 반대로 돈다.
const { sin, cos, PI, abs, hypot, atan2, max, min, floor, exp, asin } = Math, TAU = PI * 2;
export const R = 6, HALF = .13;                                 // 유리 안쪽 반지름, 벽 두께의 반
const seeded = n => { let a = n | 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return { hit: p => f() < p, r: (a, b) => a + f() * (b - a) }; };
export const gapTo = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
export const LAWS = {                                            // g 중력(음수면 떠오름), e 튀는 정도, f 느려지는 정도
  snow: { g: 17, e: .22, f: .5 }, sea: { g: -8.5, e: .12, f: 1.7 }, candy: { g: 17, e: .2, f: .5 }, space: { g: 7.5, e: .42, f: .35 }, flower: { g: 16, e: .25, f: .5 },
};
export const sizes = Z => { const r0 = Z === 3 ? 2.15 : 1.72, r = []; for (let i = 0; i < Z; i++) r.push(r0 + (R - r0) * i / (Z - 1)); return { r, c: (R - r0) / (Z - 1), b: Z === 3 ? .76 : .575 }; };
// Z = 방의 수(가운데 방 + 둥근 길), hard = 0..2
export function make(seed, kind, Z, hard) {
  const q = seeded(seed), { r, c, b } = sizes(Z), rings = [], walls = [], M = { seed, kind, Z, hard, r, c, b, rings, walls, law: LAWS[kind], half: [], port: null, key: null, caps: [], stars: [] };
  const wide = i => asin(min(.95, (b + HALF) * (hard ? 1.24 : 1.42) / r[i])), at = (i, u = b + HALF + .02) => r[i] - u; for (let i = 0; i < Z; i++) M.half.push(wide(i));
  const shut = kind === 'space' ? 1 + (q.hit(.5) ? 1 : 0) * (Z > 3) : -1;                             // 별나라: 이 고리에는 틈이 없다
  for (let i = 0; i < Z - 1; i++) { const L = []; if (i !== shut) { const n = i && q.hit(hard ? .3 : .15) ? 2 : 1; for (let k = 0, w = 0; k < n && w < 40; w++) { const a = q.r(0, TAU); if (L.some(o => abs(gapTo(o, a)) < 1.5)) continue; L.push(a); k++; } } rings.push(L); }
  M.gate = q.r(0, TAU);
  const free = (k, a, m) => (k ? rings[k - 1].every(o => abs(gapTo(o, a)) > M.half[k - 1] * .9 + m / r[k - 1]) : true) && (k < Z - 1 ? rings[k] : [M.gate]).every(o => abs(gapTo(o, a)) > M.half[k] * .9 + m / r[k]);
  for (let k = 1; k < Z; k++) { const n = hard ? (q.hit(hard > 1 ? .8 : .5) ? 2 : 1) : k === 1 ? (q.hit(.4) ? 1 : 0) : 1; for (let j = 0, w = 0; j < n && w < 60; w++) { const a = q.r(0, TAU); if (!free(k, a, .2) || walls.some(o => o.k === k && abs(gapTo(o.a, a)) < 1.25)) continue; walls.push({ k, a }); j++; } }
  const off = (k, a, m) => free(k, a, m) && walls.every(o => o.k !== k || abs(gapTo(o.a, a)) * r[k] > m + .5), used = [], spot = (k, m = .8, u) => { for (let w = 0; w < 80; w++) { const a = q.r(0, TAU), d = k ? at(k, u) : 0, x = cos(a) * d, y = sin(a) * d; if (!off(k, a, m) || used.some(o => hypot(o.x - x, o.y - y) < 1.7)) continue; const o = { k, a, x, y }; used.push(o); return o; } return null; };
  if (kind === 'space') { const A = spot(shut, .9), B = spot(shut + 1, .9); if (!A || !B) return null; M.port = [A, B]; }
  if (kind === 'candy') { M.key = spot(Z - 1 - (hard > 1 && q.hit(.5) ? 1 : 0), .6); if (!M.key) return null; }
  if (kind === 'flower') for (let k = 1; k < Z; k++) for (let j = 0; j < (k === Z - 1 ? 2 : 1); j++) { const o = spot(k, 1.05, .1); if (o) M.caps.push(o); }
  for (let j = 0; j < 3; j++) { const o = spot(1 + (j + (Z > 3 && q.hit(.4) ? 1 : 0)) % (Z - 1), .4); if (!o) return null; M.stars.push(o); }
  return M;
}
export const fresh = (M, phi = 0) => ({ x: 0, y: 0, vx: 0, vy: 0, phi, key: !M.key, cd: 0, got: 0, out: 0, hit: 0, ev: '' });
const near = (S, o, d) => (S.x - o.x) ** 2 + (S.y - o.y) ** 2 < d * d;
// 한 걸음: dphi = 이번에 돌린 각도. ev 에 무슨 일이 있었는지 적는다
const H = 1 / 120;
export function step(M, S, dphi, dt) {
  const n = max(1, Math.round(dt / H)), h = dt / n, { g, e, f } = M.law, { b, r, Z } = M; S.ev = ''; S.hit = 0;
  for (let i = 0; i < n && !S.out; i++) {
    S.phi += dphi / n; S.vx -= sin(S.phi) * g * h; S.vy -= cos(S.phi) * g * h; const k = exp(-f * h); S.vx *= k; S.vy *= k; const s = hypot(S.vx, S.vy); if (s > 13) { S.vx *= 13 / s; S.vy *= 13 / s; } S.x += S.vx * h; S.y += S.vy * h; if (S.cd > 0) S.cd -= h;
    push: for (let w = 0; w < 2; w++) {
      const d = hypot(S.x, S.y), a = atan2(S.y, S.x);
      for (let j = 0; j < Z; j++) {
        if (abs(d - r[j]) > b + HALF + .02) continue; const last = j === Z - 1, L = last ? (S.key ? [M.gate] : []) : M.rings[j], gh = M.half[j]; let o = null;
        for (const q of L) { const t = gapTo(a, q); if (abs(t) < gh) { o = [q, t]; break; } }
        if (!o) { if (last) { if (d > R - b) bump(S, S.x / d, S.y / d, d - (R - b), -1, e); } else { const u = d > r[j] ? 1 : -1; bump(S, S.x / d * u, S.y / d * u, b + HALF - abs(d - r[j]), 1, e); } }
        else { if (last && d > R + b * .4) { S.out = 1; S.ev = 'out'; break push; } const q = o[0] + (o[1] > 0 ? gh : -gh), px = cos(q) * r[j], py = sin(q) * r[j], dx = S.x - px, dy = S.y - py, l = hypot(dx, dy) || 1; if (l < b + HALF) bump(S, dx / l, dy / l, b + HALF - l, 1, e); }
      }
      for (const o of M.walls) { const r0 = r[o.k - 1], r1 = r[o.k], ca = cos(o.a), sa = sin(o.a), t = max(r0, min(r1, S.x * ca + S.y * sa)), dx = S.x - ca * t, dy = S.y - sa * t, l = hypot(dx, dy) || 1; if (l < b + HALF) bump(S, dx / l, dy / l, b + HALF - l, 1, e); }
    }
    for (const o of M.caps) { const u = o.k === Z - 1 ? .1 : HALF, cx = cos(o.a) * (r[o.k] - u), cy = sin(o.a) * (r[o.k] - u), dx = S.x - cx, dy = S.y - cy, l = hypot(dx, dy) || 1, m = b + .42; if (l < m) { S.x = cx + dx / l * m; S.y = cy + dy / l * m; const vn = S.vx * dx / l + S.vy * dy / l; if (vn < 7) { const p = 8.2 - vn; S.vx += dx / l * p; S.vy += dy / l * p; S.ev = 'cap'; S.cap = o; } } }
    if (M.key && !S.key && near(S, M.key, b + .42)) { S.key = true; S.ev = 'key'; }
    if (M.port && S.cd <= 0) for (let j = 0; j < 2; j++) if (near(S, M.port[j], .5)) { const o = M.port[1 - j]; S.from = M.port[j]; S.x = o.x; S.y = o.y; S.vx *= .3; S.vy *= .3; S.cd = .9; S.ev = 'port'; break; }
    if (S.cd > 0 && S.cd < .5 && M.port && M.port.some(o => near(S, o, .95))) S.cd = .5;              // 구멍 위에 머무는 동안은 다시 빨려들지 않는다
    for (let j = 0; j < 3; j++) if (!(S.got >> j & 1) && near(S, M.stars[j], b + .3)) { S.got |= 1 << j; S.ev = S.ev === 'port' ? 'port' : 'star'; S.star = j; }
  }
  return S;
}
function bump(S, nx, ny, pen, dir, e) { if (pen <= 0) return; nx *= dir; ny *= dir; S.x += nx * pen; S.y += ny * pen; const v = S.vx * nx + S.vy * ny; if (v < 0) { const k = v < -1.2 ? 1 + e : 1; S.vx -= nx * v * k; S.vy -= ny * v * k; if (-v > S.hit) S.hit = -v; } }
export const copy = S => ({ x: S.x, y: S.y, vx: S.vx, vy: S.vy, phi: S.phi, key: S.key, cd: S.cd, got: S.got, out: S.out, hit: 0, ev: '' });
// 조금씩 돌려 보며 목표까지 가장 적게 도는 길을 찾는다. 잠깐씩 쉬어 가며(yield) 셈할 수 있다
export const ARC = PI / 9;
export const act = (M, S, d) => { for (let i = 0; i < 4 && !S.out; i++) step(M, S, d * ARC / 4, .05); for (let i = 0; i < 5 && !S.out; i++) step(M, S, 0, .06); return S; };
export function* plan(M, S0, goal, limit = 6000, mask = false) {
  const id = S => `${floor(((S.phi % TAU) + TAU) % TAU / ARC + .5) % 18},${Math.round(S.x / .45)},${Math.round(S.y / .45)},${+S.key}${mask ? ',' + S.got : ''}`, seen = new Set([id(S0)]); let L = [{ S: copy(S0), p: null, d: 0 }], n = 0;
  while (L.length && n < limit) { const next = []; for (const q of L) for (const d of [1, -1]) { const S = act(M, copy(q.S), d); n++; if (n % 24 === 0) yield n; const o = { S, p: q, d }; if (goal(S)) { const P = []; for (let k = o; k.p; k = k.p) P.unshift(k.d); return { way: P, S, n, path: path(o) }; } const k = id(S); if (S.out || seen.has(k)) continue; seen.add(k); next.push(o); } L = next; }
  return null;
}
const path = o => { const P = []; for (let k = o; k; k = k.p) P.unshift([k.S.x, k.S.y]); return P; };
export const solve = (...a) => { const G = plan(...a); let q = G.next(); while (!q.done) q = G.next(); return q.value; };
// 골라 둔 문제들: [방의 수][어려움] = 씨앗 번호. 모두 끝까지 풀어 보았고, 어디로 굴러가도 나갈 길이 있다
export const BANK = {
  candy: { 30: [2,3,8,10,11,12,15,16,18,19,20,21,23,24,26,27,28,30,32,36,37,38,40,41], 31: [1,10,28,41,50,52,53,58,62,64,75,76,77,81,82,84,85,90,97,105,116,117,123,129], 41: [0,4,12,18,26,27,29,33,44,46,53,60,61,62,64,67,74,77,82,88,92,96,97,107], 42: [18,53,60,62,65,71,74,109,115,148,200,223,291,323,353,426,451,452,468,549,550,557,561,604] },
  flower: { 30: [2,10,13,19,23,24,27,32,35,44,50,60,63,66,70,77,88,91,93,94,98,105,114,144], 31: [12,191,200,203,241,426,468,557,579,673,819,880,917,918,990,994,1042,1066,1127,1142,1251,1337,1373,1434], 41: [12,50,79,137,223,257,316,354,578,654,671,688,693,696,718,761,806,825,843,854,911,968,1024,1070] },
  sea: { 30: [2,3,4,8,9,12,14,18,19,20,21,23,30,31,32,33,36,38,42,43,44,45,48,49], 31: [1,6,8,17,19,26,32,36,41,50,57,62,64,66,72,74,75,76,81,82,84,85,86,89], 41: [4,5,6,10,12,14,16,23,25,26,27,29,42,46,52,53,59,60,62,64,65,67,69,70], 42: [4,10,16,23,62,65,69,74,92,147,148,223,276,290,291,293,302,324,331,337,357,358,364,368] },
  snow: { 30: [2,4,8,10,13,14,15,18,19,20,21,23,24,27,28,30,33,36,37,38,42,43,44,45], 31: [7,12,52,62,64,75,76,77,85,90,108,117,123,129,139,140,153,183,189,191,197,211,218,230], 41: [4,5,12,14,23,28,29,46,55,62,74,76,77,83,92,96,115,117,126,127,133,140,142,150], 42: [23,74,115,148,291,302,452,497,561,602,615,621,655,706,740,881,975,979,1134,1171,1199,1228,1364,1401] },
  space: { 30: [0,1,3,5,7,8,9,11,12,13,14,15,16,17,18,19,20,21,23,25,29,30,31,32], 31: [1,5,8,9,10,11,12,36,37,42,44,47,52,53,57,60,62,65,66,68,69,71,74,78], 41: [4,5,8,9,13,15,21,26,33,36,39,46,52,53,54,55,62,66,68,70,77,91,98,100], 42: [21,70,123,162,166,186,188,200,206,226,268,314,316,317,321,346,353,356,429,436,439,459,466,473] },
};
