// 몽글몽글 양 몰이의 규칙: 들판 만들기, 양 떼의 마음, 강아지의 달리기. 그림은 모르고 셈만 한다.
const { sin, cos, PI, min, max, abs, hypot, sign, sqrt } = Math, TAU = PI * 2;
export const GW = 1.05, PEN = 2.35;                        // 문 너비의 반, 우리의 깊이
const SEE = 2.75, BARK = 3.7;                              // 양이 강아지를 무서워하는 거리, 멍멍 소리가 닿는 거리
export const clampTo = (v, a, b) => max(a, min(b, v));
/* 들판 차례. n = 양, pens = 우리 수(둘이면 리본 색 나누기), clover = 토끼풀, rocks = 비켜 갈 것, stream = 냇물, mud = 진흙과 꽃 샤워, lamb = 아기 양, fox = 장난꾸러기 여우, time = 해가 질 때까지(초) */
export const COURSE = [
  [{ n: 3, rocks: 0, stars: 2, time: 45 }, { n: 4, rocks: 2, clover: 1, stars: 2, time: 60 }, { n: 5, rocks: 1, stream: 1, stars: 3, time: 75 }],
  [{ n: 5, rocks: 3, clover: 1, lamb: 1, stars: 3, time: 65 }, { n: 6, pens: 2, rocks: 1, stars: 3, time: 90 }, { n: 5, rocks: 2, mud: 1, stars: 3, time: 85 }],
  [{ n: 6, pens: 2, rocks: 2, clover: 1, stars: 3, time: 90 }, { n: 6, rocks: 1, stream: 1, lamb: 2, stars: 3, time: 90 }, { n: 7, rocks: 2, mud: 1, fox: 1, stars: 3, time: 110 }],
];
export const streamAt = (s, p) => { const u = s.up ? p.x : p.z, v = s.up ? p.z : p.x; return v - (s.at + sin(u * s.f + s.p) * s.amp); };
const BW = .82, along = (s, p) => (s.up ? p.x : p.z) - s.bridge;
/* 들판 하나. W = 너비, D = 앞뒤 길이. 뒤쪽 PEN만큼은 우리와 꽃밭이고, 그 앞이 뛰어다니는 풀밭이다 */
export function make(R, W, D, o) {
  const r = (a, b) => a + R() * (b - a), Z0 = -D / 2 + PEN, Z1 = D / 2 - .45, X = W / 2 - .5, tall = W < D, M = { W, D, Z0, Z1, X, o, pens: [], rocks: [], clover: [], stars: [], sheep: [], stream: null, mud: null, spray: null };
  if (o.pens === 2) for (const k of [0, 1]) M.pens.push({ x: (k ? 1 : -1) * W * (tall ? .245 : .27), k, w: tall ? min(3.4, W / 2 - 1.4) : 4.2 }); else M.pens.push({ x: o.stream && !tall ? -W * .27 : r(-.12, .12) * W, k: -1, w: min(5, W * .52) });
  if (o.stream) M.stream = { up: tall, at: tall ? Z0 + (Z1 - Z0) * .47 : W * .06, f: tall ? .5 : .8, p: r(0, 6), amp: .28, r: .72, bridge: tall ? r(-.2, .2) * W : (Z0 + Z1) / 2 + r(-.4, .6) };
  const mid = (Z0 + Z1) / 2, near = (a, b) => hypot(a.x - b.x, a.z - b.z), gates = M.pens.map(q => ({ x: q.x, z: Z0 })), taken = [], free = (p, d) => taken.every(q => near(p, q) > d + q.r) && gates.every(q => near(p, q) > d + 1.7) && (!M.stream || abs(streamAt(M.stream, p)) > M.stream.r + d + .25 && hypot(...(M.stream.up ? [p.x - M.stream.bridge, p.z - M.stream.at] : [p.z - M.stream.bridge, p.x - M.stream.at])) > 2.2 + d);
  const spot = (d, z0 = Z0 + .9, z1 = Z1 - .8, tries = 160) => { for (let i = 0; i < tries; i++) { const p = { x: r(-X + .7, X - .7), z: r(z0, z1) }; if (free(p, d)) { taken.push({ ...p, r: d }); return p; } } return null; };
  if (o.mud) { const s = R() < .5 ? 1 : -1; M.mud = { x: -s * W * .2, z: mid + (Z1 - Z0) * .2, r: 1.15 }; M.spray = { x: s * W * .24, z: mid - (Z1 - Z0) * .06, r: 1.1 }; taken.push({ ...M.mud }, { ...M.spray }); }
  for (let i = 0; i < (o.clover || 0); i++) { const p = spot(1.05, mid - 1); if (p) M.clover.push({ ...p, r: 1.05 }); }
  for (let i = 0; i < (o.rocks || 0); i++) { const s = r(.55, .8), p = spot(s + .5); if (p) M.rocks.push({ ...p, r: s, k: R() * 5 | 0 }); }
  /* 양은 우리에서 먼 쪽에 흩어져 있다. 냇물이 있으면 건너편에 */
  const over = p => !M.stream || (M.stream.up ? streamAt(M.stream, p) > 1.1 : streamAt(M.stream, p) > 1.1), N = o.n, L = o.lamb || 0;
  for (let i = 0; i < N; i++) { let p = null; for (let k = 0; k < 300 && !p; k++) { const q = { x: r(-X + .6, X - .6), z: r(k < 150 ? mid - .4 : Z0 + 2, Z1 - .5) }; if (over(q) && M.sheep.every(e => near(e, q) > .95) && M.rocks.every(e => near(e, q) > e.r + .5) && gates.every(e => near(e, q) > 3) && (!M.mud || near(M.mud, q) > M.mud.r + .3 && near(M.spray, q) > 1.6)) p = q; } p ||= { x: r(-1, 1) * X * .7, z: Z1 - .7 }; M.sheep.push({ x: p.x, z: p.z, a: r(0, 6), k: o.pens === 2 ? i % 2 : -1, lamb: i >= N - L ? 1 : 0, mud: o.mud && i < Math.ceil(N * .6) ? 1 : 0 }); }
  for (let i = 0; i < (o.stars || 0); i++) { const p = spot(.5); if (p) M.stars.push({ x: p.x, z: p.z }); }
  M.dog = o.stream && !tall ? { x: M.pens[0].x + 2, z: mid } : { x: M.pens[0].x + (M.pens[0].x > 0 ? 1 : -1) * 1.7, z: Z0 + 1.1 };
  if (o.fox) M.fox = { x: M.pens[0].x > 0 ? -X + .8 : X - .8, z: mid };
  return M;
}
/* 놀이의 지금 모습 */
export function fresh(M) {
  const S = { M, t: 0, bark: 0, ev: [], dog: { ...M.dog, a: 0, sp: 0, tx: M.dog.x, tz: M.dog.z, hop: 0 }, fox: M.fox ? { ...M.fox, a: 0, n: 3, st: 'play', t: 0, dash: 0 } : null, sheep: M.sheep.map((q, i) => ({ ...q, i, vx: 0, vz: 0, fear: 0, eat: 0, pen: -1, slot: 0, wx: q.x, wz: q.z, wt: i * .7, no: 0, side: M.stream ? sign(streamAt(M.stream, q)) : 0, r: q.lamb ? .3 : .42 })), stars: M.stars.map(q => ({ ...q, got: 0 })), inn: M.pens.map(() => 0) };
  return S;
}
const say = (S, k, o = {}) => S.ev.push({ k, ...o });
/* 우리 안에서 설 자리: 뒷줄부터 고르게 */
export function slot(M, pen, i, n) { const c = min(4, max(2, Math.ceil(n / 2))), w = min(1.12, (pen.w - .9) / (c - 1)), row = i / c | 0, m = min(c, n - row * c); return { x: pen.x + (i % c - (m - 1) / 2) * w, z: M.Z0 - PEN + .72 + row * .86 }; }
const room = (S, p) => S.sheep.filter(q => S.M.pens[p].k < 0 || q.k === S.M.pens[p].k).length;
/* 냇물: 다리가 아니면 건너지 못한다 */
function bank(M, p, x0, z0) {
  const s = M.stream; if (!s) return; const v = streamAt(s, p), lim = s.r + .16; if (abs(v) >= lim) { p.side = sign(v); return; }
  const u = along(s, p); if (abs(u) < BW) return; const was = abs(along(s, { x: x0, z: z0 })) < BW && abs(streamAt(s, { x: x0, z: z0 })) < lim;
  if (was) { if (s.up) { p.x = s.bridge + clampTo(u, -BW + .02, BW - .02); p.vx = 0; } else { p.z = s.bridge + clampTo(u, -BW + .02, BW - .02); p.vz = 0; } return; }
  const k = (p.side || 1) * lim - v; if (s.up) { p.z += k; p.vz *= .2; } else { p.x += k; p.vx *= .2; }
}
/* 멍멍! 둘레의 양이 깜짝 놀라 달아나고, 토끼풀을 먹던 양도 고개를 든다 */
export function bark(S) {
  if (S.bark > 0) return false; S.bark = .85; const d = S.dog; let n = 0; say(S, 'bark', { x: d.x, z: d.z });
  for (const q of S.sheep) { if (q.pen >= 0) continue; const dx = q.x - d.x, dz = q.z - d.z, l = hypot(dx, dz) || .01; if (l > BARK) continue; if (q.eat > 0) { q.eat = 0; q.full = 5; say(S, 'up', { i: q.i }); } if (q.lamb) { q.fear = .6; continue; } n++; q.fear = 1; const k = (1 - l / BARK) * 2.2 + .8; q.vx += dx / l * k; q.vz += dz / l * k; }
  const f = S.fox; if (f && f.st === 'play' && hypot(f.x - d.x, f.z - d.z) < BARK) { f.n--; f.t = 0; f.dash = 1.5; say(S, f.n > 0 ? 'fox' : 'foxout', { n: f.n }); if (f.n <= 0) { f.st = 'out'; } n++; }
  return n || true;
}
function dogStep(S, dt) {
  const { M, dog: d } = S, dx = d.tx - d.x, dz = d.tz - d.z, l = hypot(dx, dz), want = l < .12 ? 0 : min(7.2, l * 5 + 1); d.sp += (want - d.sp) * min(1, dt * 9); if (l > .02) { const s = min(l, d.sp * dt); d.x += dx / l * s; d.z += dz / l * s; if (l > .2) d.a = Math.atan2(dx, dz); }
  d.x = clampTo(d.x, -M.X, M.X); d.z = clampTo(d.z, M.Z0 + .45, M.Z1);
  for (const o of M.rocks) { const x = d.x - o.x, z = d.z - o.z, q = hypot(x, z) || .01, k = o.r + .32; if (q < k) { d.x = o.x + x / q * k; d.z = o.z + z / q * k; const t = (dx * -z + dz * x) > 0 ? 1 : -1; d.x += -z / q * t * dt * 4; d.z += x / q * t * dt * 4; } }
  const s = M.stream; d.hop = s && abs(along(s, d)) > BW ? max(0, 1 - (streamAt(s, d) / (s.r + .35)) ** 2) : 0;      // 강아지는 냇물을 폴짝 뛰어넘는다
  S.stars.forEach((q, i) => { if (!q.got && hypot(q.x - d.x, q.z - d.z) < .72) { q.got = 1; say(S, 'star', { x: q.x, z: q.z, i }); } });
}
function foxStep(S, dt) {
  const f = S.fox, { M, dog: d } = S; if (!f) return; f.t += dt; let tx = f.x, tz = f.z, sp = 0;
  if (f.st === 'out') { const p = M.pens[0], s = p.x > 0 ? -1 : 1; tx = p.x + s * (p.w / 2 + 1.35); tz = M.Z0 - .75; sp = hypot(tx - f.x, tz - f.z) > .15 ? 4.6 : 0; }
  else if (f.dash > 0) { f.dash -= dt; const x = f.x - d.x, z = f.z - d.z, l = hypot(x, z) || 1; tx = f.x + x / l * 2; tz = f.z + z / l * 2; if (abs(tx) > M.X) { tx = f.x; tz = f.z + (f.z > 0 ? -2 : 2); } sp = 5.4; }
  else { const L = S.sheep.filter(q => q.pen < 0); if (L.length) { const q = L.reduce((a, b) => hypot(a.x - f.x, a.z - f.z) < hypot(b.x - f.x, b.z - f.z) ? a : b), on = sin(f.t * .9) > -.25; tx = q.x + sin(f.t * 1.3) * 1.2; tz = q.z + cos(f.t * 1.3) * 1.2; sp = on ? 2.1 : 0; } }
  const dx = tx - f.x, dz = tz - f.z, l = hypot(dx, dz); if (sp && l > .05) { f.x += dx / l * min(l, sp * dt); f.z += dz / l * min(l, sp * dt); f.a = Math.atan2(dx, dz); } f.sp = sp; if (f.st !== 'out') { f.x = clampTo(f.x, -M.X, M.X); f.z = clampTo(f.z, M.Z0 + .5, M.Z1); }
  for (const o of M.rocks) { const x = f.x - o.x, z = f.z - o.z, q = hypot(x, z) || .01, k = o.r + .35; if (q < k) { f.x = o.x + x / q * k; f.z = o.z + z / q * k; } }
}
/* 양의 마음: 강아지에게서 달아나고, 무서우면 뭉치고, 심심하면 풀을 뜯으며 돌아다닌다 */
export function step(S, dt) {
  const { M, dog: d } = S; S.t += dt; S.bark = max(0, S.bark - dt); dogStep(S, dt); foxStep(S, dt); const F = S.sheep.filter(q => q.pen < 0), st = M.stream, fox = S.fox?.st === 'play' ? S.fox : null;
  for (const q of S.sheep) {
    if (q.pen >= 0) { const p = slot(M, M.pens[q.pen], q.slot, room(S, q.pen)), dx = p.x - q.x, dz = p.z - q.z, l = hypot(dx, dz), v = q.z > M.Z0 - .5 && abs(dx) > .4 ? 2.4 : min(2.6, l * 3); if (l > .04) { const gx = q.z > M.Z0 - .35 ? (M.pens[q.pen].x - q.x) * .5 : dx, k = hypot(gx, dz) || 1; q.x += gx / k * v * dt; q.z += dz / k * v * dt; if (l > .2) q.a = Math.atan2(gx, dz); } q.sp = l > .04 ? v : 0; continue; }
    let fx = 0, fz = 0; const x0 = q.x, z0 = q.z; q.no = max(0, q.no - dt); q.full = max(0, (q.full || 0) - dt); q.shy = max(0, (q.shy || 0) - dt);
    /* 무서운 것 */
    const dx = q.x - d.x, dz = q.z - d.z, l = hypot(dx, dz) || .01; let push = 0; const gate = M.pens.findIndex(p => p.k < 0 || p.k === q.k), G = M.pens[gate], gd = hypot(q.x - G.x, q.z - M.Z0);
    if (q.lamb) { /* 아기 양은 강아지를 좋아해서 졸졸 따라온다 */ q.like = l < 3.4 || q.like && l < 5; if (q.like && q.fear < .3) { const k = l > 1.15 ? 1 : l < .85 ? -.6 : 0; fx -= dx / l * k * 5.4; fz -= dz / l * k * 5.4; q.fear = max(q.fear, 0); } }
    else if (l < SEE) { push = 1 - l / SEE; if (q.eat > 0) push *= .12; q.fear = max(q.fear, min(1, push * 1.5)); const k = 3 + push * 11; if (!(q.eat > 0)) { fx += dx / l * k * push * 1.6; fz += dz / l * k * push * 1.6; } }
    if (fox && !q.lamb) { const x = q.x - fox.x, z = q.z - fox.z, e = hypot(x, z) || .01; if (e < 1.8) { const k = (1 - e / 1.8); q.fear = max(q.fear, k); q.eat = 0; fx += x / e * k * 11; fz += z / e * k * 11; } }
    q.fear = max(0, q.fear - dt * (push > 0 ? .2 : .8));
    /* 떼 */
    let cx = 0, cz = 0, n = 0; for (const e of F) { if (e === q || e.pen >= 0) continue; const x = e.x - q.x, z = e.z - q.z, m = hypot(x, z) || .01, need = q.r + e.r; if (m < need + .1) { const k = (need + .1 - m) / (need + .1) * 15; fx -= x / m * k; fz -= z / m * k; } if (m < 2.5 && !e.lamb && !(e.eat > 0) && (!st || e.side === q.side)) { cx += x; cz += z; n++; } }
    if (n && !q.lamb && !(q.eat > 0)) { const m = hypot(cx, cz) || 1, k = min(1, m / n) * (.35 + q.fear * 2.6); fx += cx / m * k; fz += cz / m * k; }
    /* 토끼풀: 가까이 오면 멈춰서 냠냠 */
    if (!q.lamb) for (const v of M.clover) { const e = hypot(v.x - q.x, v.z - q.z); if (e < v.r * .8 && !q.eat && !q.full && q.fear < .85) { q.eat = 1; say(S, 'eat', { i: q.i }); } } if (q.eat > 0) { fx *= .1; fz *= .1; }
    /* 심심할 때는 둘레를 어슬렁 */
    if (q.fear < .08 && !(q.eat > 0) && !q.like) { q.wt -= dt; if (q.wt < 0) { q.wt = 2 + (q.i * 7919 % 13) * .25 + sin(S.t * 3 + q.i) * .8; const a = S.t * 1.7 + q.i * 2.4, home = { x: q.x * .8, z: q.z * .85 + (M.Z0 + M.Z1) * .075 }; q.wx = clampTo(home.x + sin(a) * 1.3, -M.X + .5, M.X - .5); q.wz = clampTo(home.z + cos(a) * 1.3, M.Z0 + 1.6, M.Z1 - .4); } const x = q.wx - q.x, z = q.wz - q.z, m = hypot(x, z); if (m > .25 && q.wt < 2.2) { fx += x / m * 1.7; fz += z / m * 1.7; } }
    /* 울타리: 부딪히기 전에 옆으로 흐른다. 흐르는 쪽은 되도록 문이 있는 쪽 */
    const E = .85, wall = (dist, nx, nz, tx, tz) => { if (dist > E) return; const k = 1 - max(0, dist) / E; const into = -(fx * nx + fz * nz); fx += nx * k * 5; fz += nz * k * 5; if (into > 0) { fx += nx * into * k; fz += nz * into * k; const s = sign(tx * (G.x - q.x) + tz * (M.Z0 - q.z)) || 1; fx += tx * s * into * k * .85; fz += tz * s * into * k * .85; } }, atGate = abs(q.x - G.x) < GW && q.z < M.Z0 + 1.3 && !q.no && !(q.mud && M.spray);
    wall(q.x + M.X, 1, 0, 0, 1); wall(M.X - q.x, -1, 0, 0, 1); wall(M.Z1 - q.z, 0, -1, 1, 0); if (!atGate) wall(q.z - M.Z0 - .1, 0, 1, 1, 0);
    for (const o of M.rocks) { const x = q.x - o.x, z = q.z - o.z, m = hypot(x, z) || .01, k = o.r + q.r; if (m < k + .45) { const p = (k + .45 - m) / .45, into = -(fx * x + fz * z) / m; fx += x / m * p * 5; fz += z / m * p * 5; if (into > 0) { const s = (-z * fx + x * fz) > 0 ? 1 : -1; fx += -z / m * s * into * p * .8; fz += x / m * s * into * p * .8; } } }
    /* 문 가까이 오면 "저기 우리 집이다!" 하고 들어간다 */
    if (gd < 2.5 && !q.no && !(q.mud && M.spray) && q.z > M.Z0 - .1 && (q.fear > .06 || q.lamb && q.like || gd < 1.3) && (!st || q.side === (st.up ? -1 : sign(G.x - st.at)))) { const k = (q.lamb ? 9 : 6.5) * (1.15 - gd / 2.7), x = G.x - q.x, z = M.Z0 - .5 - q.z, m = hypot(x, z) || 1; fx = fx * .55 + x / m * k; fz = fz * .55 + z / m * k; }
    /* 다리 앞에서는 한 줄로, 다리 위에서는 끝까지 */
    if (st && (q.fear > .1 || q.like)) { const v = streamAt(st, q), u = along(st, q), lim = st.r + .16, dv = streamAt(st, d), go = q.like ? sign(v) !== sign(dv) && abs(dv) > lim * .6 : v > 0; if (abs(v) < lim + .2 && abs(u) < BW + .1) { const w = q.like ? sign(dv - v) : -1, k = 4.5; q.fear = max(q.fear, .35); if (st.up) { fz += w * k; fx = fx * .4 - u * 5; } else { fx += w * k; fz = fz * .4 - u * 5; } } else if (go && abs(v) < 2.1 && abs(u) < 2.4) { const k = (q.like ? 5 : 5.4) * (1.2 - abs(u) / 3), a = -u, b = -sign(v) * .75, m = hypot(a, b) || 1; if (st.up) { fx += a / m * k; fz += b / m * k; } else { fz += a / m * k; fx += b / m * k; } } }
    /* 진흙과 꽃 샤워 */
    if (M.mud && !q.mud && hypot(M.mud.x - q.x, M.mud.z - q.z) < M.mud.r * .8) { q.mud = 1; say(S, 'mud', { i: q.i }); } if (M.spray && q.mud) { const x = M.spray.x - q.x, z = M.spray.z - q.z, m = hypot(x, z); if (m < 2 && q.fear > .1) { fx += x / (m || 1) * 3; fz += z / (m || 1) * 3; } if (m < M.spray.r * .85) { q.mud = 0; q.wash = 1.2; say(S, 'wash', { i: q.i }); } }
    /* 움직임 */
    const V = q.lamb ? q.like ? 4.4 : 1 : .75 + q.fear * 3.3 + (q.shy ? 1 : 0); q.vx += fx * dt; q.vz += fz * dt; const damp = Math.exp(-dt * (q.eat > 0 ? 6 : 2.6)); q.vx *= damp; q.vz *= damp; const s = hypot(q.vx, q.vz); if (s > V) { q.vx *= V / s; q.vz *= V / s; } q.x += q.vx * dt; q.z += q.vz * dt; q.sp = hypot(q.vx, q.vz); if (q.sp > .22) { let t = Math.atan2(q.vx, q.vz) - q.a; t = Math.atan2(sin(t), cos(t)); q.a += t * min(1, dt * 7); }
    for (const o of M.rocks) { const x = q.x - o.x, z = q.z - o.z, m = hypot(x, z) || .01, k = o.r + q.r * .8; if (m < k) { q.x = o.x + x / m * k; q.z = o.z + z / m * k; } }
    q.x = clampTo(q.x, -M.X, M.X); q.z = min(q.z, M.Z1); bank(M, q, x0, z0);
    /* 문 */
    if (q.z < M.Z0 + .08) { const j = M.pens.findIndex(p => abs(q.x - p.x) < GW + .12), p = M.pens[j], bad = p && (p.k >= 0 && p.k !== q.k ? 'color' : q.mud && M.spray ? 'dirty' : ''); if (p && !bad && !(q.no > 0)) { q.pen = j; q.slot = S.inn[j]++; q.eat = 0; say(S, 'in', { i: q.i, j, n: S.inn[j] }); } else { q.z = M.Z0 + .1; q.vz = abs(q.vz) * .5; if (bad && !q.no) { q.no = 1.6; q.vz = 3.4; q.vx = (p.x > 0 ? -1 : 1) * 1.6; q.fear = .5; say(S, bad, { i: q.i, j }); } } }
  }
  return S.sheep.every(q => q.pen >= 0);
}

/* ---------- 어디로 몰아야 할까: 도움말과 시험이 함께 쓴다 ---------- */
/* 양 q가 다음에 가야 할 곳 */
export function goal(S, q) {
  const M = S.M, s = M.stream; if (q.mud && M.spray) return { ...M.spray, w: .6 };
  if (s && q.side > 0) { const v = streamAt(s, q), u = along(s, q); const at = k => s.up ? { x: s.bridge, z: s.at + sin(s.bridge * s.f + s.p) * s.amp + k } : { x: s.at + sin(s.bridge * s.f + s.p) * s.amp + k, z: s.bridge }; return abs(u) < 1 && v < 2.2 ? at(-1.4) : at(1.35); }
  const j = M.pens.findIndex(p => p.k < 0 || p.k === q.k); return { x: M.pens[j].x, z: M.Z0 - .3 };
}
/* 강아지가 서야 할 자리: 양을 사이에 두고 가야 할 곳의 반대쪽 */
export function drive(S) {
  const { M, dog: d } = S, L = S.sheep.filter(q => q.pen < 0); if (!L.length) return null; const f = S.fox;
  if (f && f.st === 'play' && f.n > 0 && hypot(f.x - d.x, f.z - d.z) < 6 && !(f.dash > 0)) return { x: f.x, z: f.z, bark: hypot(f.x - d.x, f.z - d.z) < 2.4 };
  const cost = q => { const g = goal(S, q); return hypot(g.x - q.x, g.z - q.z) + (q.lamb ? 30 : 0) + (S.pick === q.i ? -2.2 : 0) + (M.stream && q.side > 0 ? 0 : -8); }, q = L.filter(q => !q.lamb).length ? L.filter(q => !q.lamb).reduce((a, b) => cost(a) < cost(b) ? a : b) : L.reduce((a, b) => cost(a) < cost(b) ? a : b); S.pick = q.i; const g = goal(S, q);
  if (q.lamb) { const l = hypot(q.x - d.x, q.z - d.z); if (l > 2.6) return { x: q.x, z: q.z, i: q.i }; const k = hypot(g.x - d.x, g.z - d.z); if (k < .6) return { x: d.x + 1.6, z: d.z + .2, i: q.i }; return { x: d.x + (g.x - d.x) / k * 1.1, z: max(M.Z0 + .5, d.z + (g.z - d.z) / k * 1.1), i: q.i }; }
  const dx = q.x - g.x, dz = q.z - g.z, l = hypot(dx, dz) || 1, back = q.eat > 0 ? 1.2 : 1.35; let x = q.x + dx / l * back, z = q.z + dz / l * back; x = clampTo(x, -M.X, M.X); z = clampTo(z, M.Z0 + .5, M.Z1);
  /* 양의 앞쪽에 있으면 멀리 돌아서 뒤로 간다 */
  const ax = d.x - q.x, az = d.z - q.z, front = (ax * dx + az * dz) / l; if (front < .25 && hypot(ax, az) < 3.6) { const s = (ax * -dz + az * dx) > 0 ? 1 : -1, w = 2.9, b = 1.6; let sx = q.x - dz / l * s * w + dx / l * b, sz = q.z + dx / l * s * w + dz / l * b; if (abs(sx) > M.X + .6 || sz > M.Z1 + .8 || sz < M.Z0) { sx = q.x + dz / l * s * w + dx / l * b; sz = q.z - dx / l * s * w + dz / l * b; } return { x: clampTo(sx, -M.X, M.X), z: clampTo(sz, M.Z0 + .5, M.Z1), i: q.i, far: 1 }; }
  return { x, z, i: q.i, bark: q.eat > 0 && hypot(ax, az) < 2 };
}
