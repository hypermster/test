// 요술 크레파스의 속: 그린 선을 진짜 물건으로 바꾸고, 물건과 친구를 움직인다. 그림은 그리지 않으므로 화면 없이도 돌릴 수 있다.
// 같은 쪽에 같은 때 같은 것을 그리면 어느 기기에서나 똑같이 움직인다. 그래서 그린 것만 기억해 두면 언제든 다시 볼 수 있다.
import { World, Vec2, Circle, Polygon, Chain, Settings, sin, cos, atan2 } from '../vendor/planck.min.js';
Settings.maxPolygonVertices = 12; Settings.linearSlop = .004;
export const DT = 1 / 60, R = .15, FR = .36, FH = 1.12, G = 15, GRID = 32;         // R = 크레파스 굵기의 절반, FR·FH = 친구의 반지름과 키
export const WOOD = 0, JELLY = 1, CLOUD = 2, INKLEN = [15, 5, 4.2];
const V = Vec2, hyp = Math.sqrt, H = (x, y) => hyp(x * x + y * y), cl = (v, a, b) => v < a ? a : v > b ? b : v, near = v => Math.round(v * GRID) / GRID;
const LAND = 1, FRIEND = 2, THING = 4, BLOCK = 8;                                    // 부딪힘 무리

/* ---------- 선 다듬기 ---------- */
export const lengthOf = P => { let n = 0; for (let i = 1; i < P.length; i++) n += H(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return n; };
function thin(P, e) {                                                                // 모양을 지키며 점을 줄인다
  if (P.length < 3) return P; const a = P[0], b = P.at(-1), dx = b[0] - a[0], dy = b[1] - a[1], d = H(dx, dy); let k = 0, m = 0;
  for (let i = 1; i < P.length - 1; i++) { const q = d > 1e-6 ? Math.abs((P[i][0] - a[0]) * dy - (P[i][1] - a[1]) * dx) / d : H(P[i][0] - a[0], P[i][1] - a[1]); if (q > m) { m = q; k = i; } }
  return m > e ? [...thin(P.slice(0, k + 1), e).slice(0, -1), ...thin(P.slice(k), e)] : [a, b];
}
function even(P, n, loop) {                                                          // 같은 사이로 n칸 나누기
  const Q = loop ? [...P, P[0]] : P, L = lengthOf(Q), o = []; let i = 1, at = 0, d = H(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]);
  for (let k = 0; k < n + (loop ? 0 : 1); k++) { const w = L * k / n; while (at + d < w - 1e-9 && i < Q.length - 1) { at += d; i++; d = H(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); } const t = d ? cl((w - at) / d, 0, 1) : 0; o.push([Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * t, Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * t]); } return o;
}
const area = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
// 손으로 그린 선 → { pts, kind: line | ball | shape | wire }. 거의 곧으면 곧게, 거의 동그라면 동그랗게 펴 준다
export function tidy(raw) {
  const P = raw.filter((p, i) => !i || H(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]) > .02), L = lengthOf(P); if (P.length < 2 || L < .3) return null;
  const a = P[0], b = P.at(-1), gap = H(a[0] - b[0], a[1] - b[1]);
  if (L > 1.1 && gap < Math.max(.42, L * .16)) {
    let Q = even(P, Math.min(28, Math.max(12, Math.round(L / .22))), true); const x = Q.reduce((s, p) => s + p[0], 0) / Q.length, y = Q.reduce((s, p) => s + p[1], 0) / Q.length, D = Q.map(p => H(p[0] - x, p[1] - y)), r = D.reduce((s, d) => s + d, 0) / D.length, off = hyp(D.reduce((s, d) => s + (d - r) * (d - r), 0) / D.length) / r;
    if (Math.abs(area(Q)) > .12) { if (off < .16) return { shape: 'ball', x: near(x), y: near(y), r: Math.max(.25, near(r)), len: L }; Q = Q.map((p, i) => { const u = Q[(i + Q.length - 1) % Q.length], v = Q[(i + 1) % Q.length]; return [(u[0] + p[0] * 2 + v[0]) / 4, (u[1] + p[1] * 2 + v[1]) / 4]; }); Q = thin([...Q, Q[0]], .05).slice(0, -1).map(p => p.map(near)); if (Q.length > 2) { if (area(Q) < 0) Q.reverse(); return { shape: 'shape', pts: Q, len: L }; } }
  }
  let off = 0; for (const p of P) off = Math.max(off, gap > .01 ? Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / gap : 9);
  if (off < Math.max(.09, gap * .045)) return { shape: 'line', pts: [a, b].map(p => p.map(near)), len: L };
  // 아주 꼬불꼬불한 낙서는 점을 더 줄여야 느린 휴대폰에서도 부드럽게 움직인다
  const Q = even(P, Math.max(3, Math.round(L / .16)), false); let e = .035, W = thin(Q, e); while (W.length > 26) W = thin(Q, e *= 1.35); return { shape: 'wire', pts: W.map(p => p.map(near)), len: L };
}
// 오목한 모양을 세모로 나누기
export function triangles(P) {
  const I = P.map((_, i) => i), out = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let g = 0;
  while (I.length > 3 && g++ < 400) { let ok = false; for (let k = 0; k < I.length; k++) { const a = P[I[(k + I.length - 1) % I.length]], b = P[I[k]], d = P[I[(k + 1) % I.length]]; if (cr(a, b, d) <= 1e-6) continue; if (I.some(i => P[i] !== a && P[i] !== b && P[i] !== d && cr(a, b, P[i]) >= 0 && cr(b, d, P[i]) >= 0 && cr(d, a, P[i]) >= 0)) continue; out.push([a, b, d]); I.splice(k, 1); ok = true; break; } if (!ok) break; }
  if (I.length === 3) out.push(I.map(i => P[i])); return out;
}

/* ---------- 한 쪽의 세상 ---------- */
export function makeSim(pg) {
  const W = new World({ gravity: new V(0, -G), allowSleep: true, continuousPhysics: false }), solid = { friction: .75, restitution: 0 }, F = { x: pg.start[0], y: pg.start[1], vx: 0, vy: 0, face: 1, mode: 'walk', st: 'go', wait: 0, air: 0, why: '', bub: 0, k0: 0 };
  const S = { pg, W, F, t: 0, n: 0, things: [], props: [], ev: [], ink: [0, 0, 0], star: pg.star ? { x: pg.star[0], y: pg.star[1], got: false } : null, done: false, id: 0 }, say = (k, o) => S.ev.push({ k, ...o });
  W.setAutoClearForces(false); const land = W.createBody({ type: 'static' }); for (const p of pg.land) land.createFixture(new Chain(p.map(q => new V(q[0], q[1])), true), { ...solid, filterCategoryBits: LAND, userData: { land: 1 } });
  const cat = (b, k, m = 0xffff) => ({ filterCategoryBits: b, filterMaskBits: m, userData: k });

  /* ---------- 친구 ---------- */
  const fb = W.createBody({ type: 'dynamic', position: new V(F.x, F.y + FR), fixedRotation: true, allowSleep: false });
  fb.createFixture(new Circle(new V(0, 0), FR), { density: .9, friction: 0, ...cat(FRIEND, { friend: 1 }) }); fb.createFixture(new Circle(new V(0, FH - FR * 2), FR), { density: .5, friction: 0, ...cat(FRIEND, { friend: 1 }) });
  S.fb = fb;

  /* ---------- 그린 물건 ---------- */
  S.free = k => (pg.ink?.[k] ?? INKLEN[k]) - S.ink[k];
  S.make = (T, kind) => {
    const c = T.shape === 'ball' ? [T.x, T.y] : [T.pts.reduce((s, p) => s + p[0], 0) / T.pts.length, T.pts.reduce((s, p) => s + p[1], 0) / T.pts.length], cx = near(c[0]), cy = near(c[1]), o = { id: S.id++, kind, shape: T.shape, len: T.len, r: T.r || 0, pts: T.pts ? T.pts.map(p => [p[0] - cx, p[1] - cy]) : [[0, 0]], x: cx, y: cy, a: 0, born: S.n, base: cy, lift: 0 };
    const b = o.b = W.createBody({ type: kind === CLOUD ? 'kinematic' : 'dynamic', position: new V(cx, cy), angularDamping: .35, linearDamping: .02 }), f = { density: kind === JELLY ? .7 : 1, friction: kind === JELLY ? .9 : .8, restitution: kind === JELLY ? .72 : T.shape === 'ball' ? .22 : .04, ...cat(THING, { thing: o }) };
    if (T.shape === 'ball') b.createFixture(new Circle(new V(0, 0), T.r + R * .4), f);
    else { const P = o.pts, n = P.length, m = T.shape === 'shape' ? n : n - 1; for (let i = 0; i < m; i++) { const p = P[i], q = P[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = H(dx, dy); if (l < .02) continue; b.createFixture(new Polygon([[p[0] + dy / l * R, p[1] - dx / l * R], [q[0] + dy / l * R, q[1] - dx / l * R], [q[0] - dy / l * R, q[1] + dx / l * R], [p[0] - dy / l * R, p[1] + dx / l * R]].map(v => new V(v[0], v[1]))), f); } for (let i = 0; i < n; i++) { const p = P[i], u = P[i - 1] || (m === n ? P[n - 1] : null), v = P[i + 1] || (m === n ? P[0] : null); if (u && v) { const ax = p[0] - u[0], ay = p[1] - u[1], bx = v[0] - p[0], by = v[1] - p[1]; if (ax * bx + ay * by > .94 * H(ax, ay) * H(bx, by)) continue; } b.createFixture(new Circle(new V(p[0], p[1]), R), f); } if (T.shape === 'shape') for (const t of triangles(P)) if (Math.abs(area(t)) > .012) b.createFixture(new Polygon(t.map(v => new V(v[0], v[1]))), { ...f, density: .55 }); }
    o.m = b.getMass(); o.size = T.shape === 'ball' ? T.r : Math.max(...o.pts.map(p => H(p[0], p[1]))); S.things.push(o); S.ink[kind] += T.len; S.news = true; say('make', { o }); aboard(o); return o;
  };
  // 손가락으로 그린 점들을 물건으로 바꾼다. 너무 짧으면 null
  S.draw = (raw, kind) => { const T = tidy(raw); return T ? S.make(T, kind) : null; };
  S.erase = o => { const i = S.things.indexOf(o); if (i < 0) return; S.things.splice(i, 1); S.ink[o.kind] = Math.max(0, S.ink[o.kind] - o.len); W.destroyBody(o.b); S.news = true; for (const q of S.things) q.b.setAwake(true); for (const q of S.props) if (q.k === 'crate') q.b.setAwake(true); say('erase', { o }); };
  // 친구가 선 자리에 그리면 친구가 그림 위로 폴짝 올라선다. 친구 머리 위로 지나가는 비탈도 마찬가지
  function aboard(o) {
    if (F.bub > 0) return; const x = F.x, y = F.y, over = o.shape !== 'ball' && o.shape !== 'shape' && o.pts.length > 1 && (() => { const a = o.pts[0], b = o.pts.at(-1), [l, r] = a[0] < b[0] ? [a, b] : [b, a]; return o.x + l[0] < x && o.x + r[0] > x + .3 && o.y + l[1] < y + .9 && (r[1] - l[1]) > (r[0] - l[0]) * .22; })();
    if (!over && ![FR, FH / 2, FH - FR].some(k => touch(o, x, y + k, FR * .82))) return; let top = -99; for (const d of [-.26, 0, .26]) { const r = cast(x + d, y + 4, x + d, y, u => u?.thing !== o); if (r && r.k > 0) top = Math.max(top, r.y); }
    if (top < y - .1 || top > y + 2.6 || cast(x, top + .1, x, top + FH + .05, u => u?.thing === o) || S.inside(x, top + .5) && !touch(o, x, top + .5, 0)) return; fb.setTransform(new V(x, top + FR + .03), 0); fb.setLinearVelocity(new V(0, 1.6)); F.y = top + .03; F.air = .1; F.st = 'go'; F.held = 0; say('hop', {});
  }
  // 크레파스가 지나갈 수 있는 자리인지: 땅, 상자, 다른 그림 속으로는 못 그린다
  const p0 = new V(0, 0), p1 = new V(0, 0); S.clear = (a, b) => { if (S.star && !S.star.got && pg.star[2] && H(S.star.x - b[0], S.star.y - b[1]) < .55) return false; if (S.inside(b[0], b[1])) return false; if (H(a[0] - b[0], a[1] - b[1]) < 1e-4) return true; let hit = false; p0.set(a[0], a[1]); p1.set(b[0], b[1]); W.rayCast(p0, p1, f => { if (f.isSensor() || f.getUserData()?.friend) return -1; hit = true; return 0; }); return !hit; };
  S.inside = (x, y) => { for (const q of pg.land) { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; if (c) return true; } const v = new V(x, y); for (const l of [S.things, S.props]) for (const o of l) if (o.b && !o.ghost) for (let f = o.b.getFixtureList(); f; f = f.getNext()) if (!f.isSensor() && f.testPoint(v)) return true; return false; };
  S.at = (x, y, r) => { let best = null, bd = r; for (const o of S.things) { const c = cos(o.a), s = sin(o.a), n = o.pts.length; if (o.shape === 'ball') { const d = H(x - o.x, y - o.y) - o.r; if (d < bd) { bd = d; best = o; } continue; } const lx = (x - o.x) * c + (y - o.y) * s, ly = -(x - o.x) * s + (y - o.y) * c; for (let i = 0; i < n - (o.shape === 'shape' ? 0 : 1); i++) { const p = o.pts[i], q = o.pts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], t = cl(((lx - p[0]) * dx + (ly - p[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = H(lx - p[0] - dx * t, ly - p[1] - dy * t) - R; if (d < bd) { bd = d; best = o; } } if (o.shape === 'shape' && bd > .01) { let k = false; for (let i = 0, j = n - 1; i < n; j = i++) { const a = o.pts[i], b = o.pts[j]; if (a[1] > ly !== b[1] > ly && lx < (b[0] - a[0]) * (ly - a[1]) / (b[1] - a[1]) + a[0]) k = !k; } if (k) { bd = 0; best = o; } } } return best; };

  /* ---------- 쪽마다 있는 물건 ---------- */
  const box = (b, w, h, o) => b.createFixture(new Polygon([new V(-w / 2, -h / 2), new V(w / 2, -h / 2), new V(w / 2, h / 2), new V(-w / 2, h / 2)]), o);
  for (const d of pg.props || []) {
    const q = { ...d, v: 0, on: false }; S.props.push(q);
    if (d.k === 'crate') { q.b = W.createBody({ type: 'dynamic', position: new V(d.x, d.y), angularDamping: .6 }); box(q.b, d.w, d.h, { density: .22, friction: .35, restitution: .05, ...cat(BLOCK, { crate: q }) }); }
    if (d.k === 'gate') { q.b = W.createBody({ type: 'kinematic', position: new V(d.x, d.y + d.h / 2) }); box(q.b, .42, d.h, { friction: .1, ...cat(BLOCK, { gate: q }) }); q.y0 = d.y + d.h / 2; }
    if (d.k === 'bear') { q.b = W.createBody({ type: 'static', position: new V(d.x, d.y) }); q.b.createFixture(new Circle(new V(0, .62), .8), { friction: .5, restitution: .3, ...cat(BLOCK, { bear: q }) }); q.b.createFixture(new Circle(new V(.5, .5), .72), { friction: .5, restitution: .3, ...cat(BLOCK, { bear: q }) }); }
    if (d.k === 'lift') { q.b = W.createBody({ type: 'kinematic', position: new V(d.x, d.y) }); q.b.createFixture(new Polygon([[-d.w / 2, -.26], [d.w / 2, -.26], [d.w / 2, 0], [-d.w / 2, 0]].map(v => new V(...v))), { friction: .8, ...cat(BLOCK, { lift: q }) }); q.c = W.createBody({ type: 'kinematic', position: new V(d.bx, d.by) }); const w = d.bw / 2; for (const P of [[[-w, -.2], [w, -.2], [w, 0], [-w, 0]], [[-w - .16, -.2], [-w, -.2], [-w, .72], [-w - .16, .72]], [[w, -.2], [w + .16, -.2], [w + .16, .72], [w, .72]]]) q.c.createFixture(new Polygon(P.map(v => new V(...v))), { friction: .8, ...cat(BLOCK, { basket: q }) }); }
  }
  const gate = S.props.find(q => q.k === 'gate'), bear = S.props.find(q => q.k === 'bear'), rain = S.props.find(q => q.k === 'rain'), lift = S.props.find(q => q.k === 'lift');
  // 물건의 여러 점을 두루 살피기
  const spots = o => { if (o.w) { const l = [[-o.w / 2, -o.h / 2], [o.w / 2, -o.h / 2], [o.w / 2, o.h / 2], [-o.w / 2, o.h / 2]]; return l; } if (o.shape === 'ball') return Array.from({ length: 8 }, (_, i) => [cos(i * .7853982) * o.r * .75, sin(i * .7853982) * o.r * .75]); return o.grid ??= (() => { const n = o.pts.length, l = []; for (let i = 0; i < n - (o.shape === 'shape' ? 0 : 1); i++) { const p = o.pts[i], q = o.pts[(i + 1) % n], m = Math.max(1, Math.ceil(H(q[0] - p[0], q[1] - p[1]) / .3)); for (let k = 0; k < m; k++) l.push([p[0] + (q[0] - p[0]) * (k + .5) / m, p[1] + (q[1] - p[1]) * (k + .5) / m]); } if (o.shape === 'shape') for (const t of triangles(o.pts)) l.push([(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3]); return l; })(); };
  const touch = (o, x, y, r) => { if (o.w) return H(o.x - x, o.y - y) < r + Math.max(o.w, o.h) * .55; if (o.shape === 'ball') return H(o.x - x, o.y - y) < r + o.r + R * .4; const c = cos(o.a), s = sin(o.a), lx = (x - o.x) * c + (y - o.y) * s, ly = -(x - o.x) * s + (y - o.y) * c, n = o.pts.length; for (let i = 0; i < n - (o.shape === 'shape' ? 0 : 1); i++) { const p = o.pts[i], q = o.pts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], t = cl(((lx - p[0]) * dx + (ly - p[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (H(lx - p[0] - dx * t, ly - p[1] - dy * t) < r + R) return true; } return false; };
  const cast = (x0, y0, x1, y1, skip) => { let r = null; p0.set(x0, y0); p1.set(x1, y1); W.rayCast(p0, p1, (f, p, n, k) => { const u = f.getUserData(); if (f.isSensor() || u?.friend || skip && skip(u)) return -1; r = { x: p.x, y: p.y, nx: n.x, ny: n.y, k, u }; return k; }); return r; }; S.cast = cast;

  /* ---------- 친구의 걸음: 앞이 비었고 디딜 곳이 있으면 걷고, 아니면 멈춰서 기다린다 ---------- */
  function feet() { let best = null; for (let e = fb.getContactList(); e; e = e.next) { const k = e.contact; if (!k.isTouching() || k.getFixtureA().isSensor() || k.getFixtureB().isSensor()) continue; const m = k.getWorldManifold(null); if (!m) continue; const a = k.getFixtureA().getBody() === fb, nx = a ? -m.normal.x : m.normal.x, ny = a ? -m.normal.y : m.normal.y, o = a ? k.getFixtureB() : k.getFixtureA(); if (ny > .42 && (!best || ny > best.ny)) best = { nx, ny, u: o.getUserData(), b: o.getBody() }; } return best; }
  function ahead(foot) {
    const x = F.x, y = F.y;                                                          // y = 발바닥
    if (rain && !rain.off) for (const d of [.3, .55, .8]) { const px = x + d; if (px > rain.x0 && px < rain.x1 && x < rain.x1 - .2 && !dry(px, y + FH)) return x > rain.x0 + .4 ? 'run' : 'rain'; }
    let wall = 0, stuff = null, hard = false; for (const k of [.24, .5, .8, 1.04]) { const r = cast(x, y + k, x + FR + .2, y + k); if (r && r.nx < -.62) { wall = Math.max(wall, k); if (r.u?.thing && r.u.thing.kind !== CLOUD || r.u?.crate && !S.props.some(q => q.k === 'crate' && q.y > r.u.crate.y + .5 && Math.abs(q.x - r.u.crate.x) < .6 && !(F.tries > 2))) stuff = r.u; else hard = true; } }
    if (wall) { const top = cast(x + FR + .24, y + 1.75, x + FR + .24, y + .1, null); if (top && top.k > 0 && top.y - y < .98 && top.ny > .5 && !cast(x, y + FH + .1, x, y + FH + .8) && !cast(x + .1, top.y + .3, x + FR + .5, top.y + .3) && !cast(x + FR + .24, top.y + .15, x + FR + .24, top.y + FH)) return 'hop'; if (wall > .24 || !top || top.y - y > .3) return stuff && !hard && !(F.tired > 0) ? 'push' : 'wall'; }
    let deep = true; for (const d of [.46, .74]) { const r = cast(x + d, y + .7, x + d, y - 1.02); if (r) deep = false; } if (deep) { const far = cast(x + 1.05, y + .5, x + 1.05, y - .45); if (far && foot?.u?.thing) return 'skip'; const on = foot?.u?.thing ? foot.u.thing.kind !== CLOUD : foot?.u?.crate; if (on && !F.raft && (F.leap > 0 || F.wait > 1)) { const r = cast(x + .74, y, x + .74, y - 4.5); if (r && !(pg.water && x + .74 > pg.water.x0 && x + .74 < pg.water.x1)) { if (!(F.leap > 0)) F.leap = .9; return 'go'; } } return 'edge'; }
    return 'go';
  }
  const dry = (x, y) => { const r = cast(x, rain.y, x, y, u => !u?.thing && !u?.crate); return !!r; }; S.dry = dry;
  function friend() {
    const p = fb.getPosition(), v = fb.getLinearVelocity(); F.x = p.x; F.y = p.y - FR; F.vx = v.x; F.vy = v.y;
    if (F.bub > 0) { F.bub -= DT; const t = 1 - Math.max(0, F.bub) / 1.7, e = t * t * (3 - 2 * t), x = F.bx + (F.sx - F.bx) * e, y = F.by + (F.sy - F.by) * e + sin(t * 3.14159265) * 1.3; fb.setTransform(new V(x, y + FR), 0); fb.setLinearVelocity(new V(0, 0)); F.x = x; F.y = y; F.mode = 'bubble'; if (F.bub <= 0) { for (const f of fixtures(fb)) f.setSensor(false); fb.setGravityScale(1); F.wait = 0; F.st = 'go'; say('land', {}); } return; }
    if (pg.water && F.y < pg.water.y - .5 && F.x > pg.water.x0 && F.x < pg.water.x1 || F.y < -9) { say('splash', { x: F.x, y: F.y }); for (const f of fixtures(fb)) f.setSensor(true); F.bub = 1.7; F.bx = F.x; F.by = F.y; F.sx = pg.start[0] + .5; F.sy = pg.start[1] + .02; fb.setGravityScale(0); return; }
    if (F.leap > 0) F.leap -= DT; const g = feet(); F.air = g ? 0 : F.air + DT; F.foot = g; const base = g ? g.b.getLinearVelocity() : null, bx = base ? base.x : 0, th = g?.u?.thing;
    if (th?.kind === JELLY && g.ny > .72 && F.vy < 2.5 && F.air === 0 && (F.jc = (F.jc || 0) - DT) <= 0) { fb.setLinearVelocity(new V(1.85, 10.4)); F.jc = .3; F.air = .1; F.mode = 'jump'; th.calm = 14; say('boing', { o: th, x: F.x, y: F.y }); return; } if (F.jc > 0) F.jc -= DT;
    let w = 0, a = 'air'; if (g) { a = F.look = ahead(g); if (F.raft && a === 'go' && F.x > F.raft.b.getWorldCenter().x + .15) { const o = F.raft, q = o.x + (o.w ? o.w / 2 : o.shape === 'ball' ? o.r : Math.max(...o.pts.map(p => p[0] * cos(o.a) - p[1] * sin(o.a)))); if (!cast(q + .4, F.y + 1.2, q + .4, F.y - .8, u => u?.thing || u?.crate)) a = 'edge'; } if (F.st !== 'go') a = F.st; w = a === 'go' || a === 'hop' || a === 'skip' ? 1.75 : a === 'run' ? 2.6  : a === 'push' ? 1.3 : a === 'back' ? -1.35 : 0; F.tired = (F.tired || 0) - DT; if (a === 'push') { F.pt = (F.pt || 0) + DT; if (F.pt > .7) { if (F.x - F.p0 < .12) F.tired = 2.4; F.pt = 0; F.p0 = F.x; } } else { F.pt = 0; F.p0 = F.x; } if (a === 'edge' && F.raft) w = 0; }
    // 걷는데도 제자리면 폴짝 뛰어넘어 본다
    if (g && w > 1 && a !== 'hop' && a !== 'skip') { F.sk = (F.sk || 0) + DT; if (F.sk > .8) { const m = Math.abs(F.x - F.k0); F.sk = 0; F.k0 = F.x; if (m < .2) a = 'hop'; } } else { F.sk = 0; F.k0 = F.x; }
    // 길이 막히면 몇 걸음 물러나서 기다린다. 그래야 앞에 그림을 그릴 자리가 생긴다. 새 그림이 생기거나 조금 지나면 다시 가 본다
    if (g?.u?.land) { if (F.st === 'go') { F.held = a === 'edge' || a === 'wall' || a === 'rain' ? (F.held || 0) + DT : 0; if (F.held > .22) { F.st = 'back'; F.tries = F.x > (F.far ?? -9) + .5 ? 1 : (F.tries || 0) + 1; F.far = Math.max(F.far ?? -9, F.x); F.mark = F.x; F.held = 0; F.rest = 0; F.bt = 0; } } else if (F.st === 'back') { if ((F.bt += DT) > 1.7 || F.x < F.mark - 1.3 || F.x < -.7 || !cast(F.x - .55, F.y + .3, F.x - .55, F.y - .25) || cast(F.x, F.y + .5, F.x - FR - .2, F.y + .5)) F.st = 'rest'; } else { F.rest += DT; if (F.rest > .3 && S.news || F.rest > 2.6) { F.st = 'go'; S.news = false; } } } else if (g) F.st = 'go';
    F.raft = g && (th || g.u?.crate) && (g.u.thing || g.u.crate).wet > .3 ? g.u.thing || g.u.crate : null;
    if (F.raft && a !== 'go') { const o = F.raft, d = o.b.getWorldCenter().x - F.x; w = cl(d * 2.4, -1.1, 1.1); if (a === 'edge' || a === 'wall' || a === 'hop') o.b.applyForceToCenter(new V((1.05 - o.b.getLinearVelocity().x) * (o.m + 1) * 3, 0), true); if (a === 'hop' || a === 'skip') w = 1.75; }
    if ((a === 'hop' || a === 'skip') && F.vy < 1 && !(F.hc > 0)) { fb.setLinearVelocity(new V(1.75 + bx, a === 'skip' ? 4.2 : 5.9)); F.hc = .45; F.mode = 'jump'; F.air = .1; say('hop', {}); return; } F.hc = (F.hc || 0) - DT; if (F.hc > .3) return;
    if (!g) { if (F.vx < 1.75 && F.air < 2.5) { const free = !cast(F.x, F.y + .2, F.x + FR + .08, F.y + .2) && !cast(F.x, F.y + .9, F.x + FR + .08, F.y + .9); fb.setLinearVelocity(new V(free ? Math.min(1.75, Math.max(F.vx, .2) + 9 * DT) : 0, F.vy)); } }
    else { const tx = w * (a === 'go' ? cl(g.ny * 1.15, .55, 1) : 1) + bx, nv = F.vx + (tx - F.vx) * .22; let vy = F.vy; if (g.ny < .995 && !(F.hc > .3)) { const sl = -g.nx / g.ny; vy = (nv - bx) * sl + (base ? base.y : 0) - .15; } fb.setLinearVelocity(new V(nv, !w && g.ny < .995 ? (base ? base.y : 0) : vy)); fb.setGravityScale(!w && g.ny < .995 ? 0 : 1); } if (!g) fb.setGravityScale(1);
    F.mode = !g ? F.air > .12 ? 'jump' : F.mode : w > .8 ? 'walk' : F.raft ? 'ride' : w < 0 ? 'back' : 'stop'; F.why = a; F.wait = F.mode === 'stop' ? F.wait + DT : 0;
    // 구름은 친구가 올라서서 막혀 있을 때만 떠오른다
    if (th?.kind === CLOUD && (a === 'wall' || a === 'edge' && th.lift > .1)) th.up = .25;
    if (F.x > pg.w - .1 && !S.done) { S.done = true; say('done', {}); }
  }
  const fixtures = b => { const l = []; for (let f = b.getFixtureList(); f; f = f.getNext()) l.push(f); return l; };

  /* ---------- 한 걸음 ---------- */
  S.step = () => {
    S.n++; S.t += DT;
    for (const o of S.things) if (o.kind === CLOUD) { o.up = (o.up || 0) - DT; const want = o.up > 0 && o.lift < 5.2 && !cast(F.x, F.y + FH, F.x, F.y + FH + .16) ? 1.25 : o.up < -1.2 && o.lift > .02 ? -.9 : 0; o.v = (o.v || 0) + (want - (o.v || 0)) * .1; o.lift += o.v * DT; o.b.setLinearVelocity(new V(0, o.v)); }
    if (gate && gate.v >= .99 && !gate.up) { gate.up = true; S.news = true; } if (gate) { gate.v = gate.on ? Math.min(1, gate.v + DT * .9) : 0; const y = gate.y0 + gate.v * (gate.h + .1); gate.b.setLinearVelocity(new V(0, (y - gate.b.getPosition().y) / DT)); }
    if (lift) { const L = [...S.things, ...S.props.filter(q => q.k === 'crate')].reduce((s, o) => s + (Math.abs(o.x - lift.bx) < lift.bw / 2 + .1 && o.y > lift.cy0() - .1 && o.y < lift.cy0() + 2.6 ? o.b.getMass() : 0), 0); lift.load = L / lift.need; const on = Math.abs(F.x - lift.x) < lift.w / 2 - .1 && F.y > lift.b.getPosition().y - .15 && F.y < lift.b.getPosition().y + .3, want = on || lift.v > lift.h - .3 && F.x > lift.x ? cl(lift.load, 0, 1) * lift.h : 0; lift.v += cl(want - lift.v, -1.1 * DT, 1.1 * DT); lift.b.setLinearVelocity(new V(0, (lift.y + lift.v - lift.b.getPosition().y) / DT)); lift.c.setLinearVelocity(new V(0, (lift.by - lift.v * lift.k2 - lift.c.getPosition().y) / DT)); }
    // 방방이는 밟혀도 제자리에 있다
    for (const o of S.things) if (o.calm > 0) { o.calm--; const v = o.b.getLinearVelocity(); o.b.setLinearVelocity(new V(v.x * .3, Math.min(0, v.y))); o.b.setAngularVelocity(o.b.getAngularVelocity() * .3); }
    friend(); W.step(DT / 2, 6, 3); W.step(DT / 2, 6, 3); W.clearForces();
    for (const l of [S.things, S.props]) for (const o of l) { if (!o.b || o.k && o.k !== 'crate') continue; const p = o.b.getPosition(); o.px = o.x; o.py = o.y; o.x = p.x; o.y = p.y; o.a = o.b.getAngle(); if (pg.water && o.b.isDynamic()) float(o); }
    for (let i = S.things.length - 1; i >= 0; i--) { const o = S.things[i]; if (o.y < -9 || o.x < -7 || o.x > pg.w + 7) S.erase(o); }
    const p = fb.getPosition(); F.x = p.x; F.y = p.y - FR; const all = [...S.things, ...S.props.filter(q => q.k === 'crate')];
    if (S.star && !S.star.got) { const s = S.star; if (H(F.x - s.x, F.y + FH / 2 - s.y) < .82 || all.some(o => o.born !== undefined && S.n - o.born > 2 && touch(o, s.x, s.y, .3))) { s.got = true; say('star', { x: s.x, y: s.y }); } }
    for (const q of S.props) {
      if (q.k === 'button' && !q.on) { q.v = all.some(o => touch(o, q.x, q.y + .1, .26)) ? q.v + DT : 0; if (q.v > .22) { q.on = true; if (gate) gate.on = true; say('click', { q }); } }
      if (q.k === 'bell' && !q.on && S.n > 5 && all.some(o => touch(o, q.x, q.y, .36))) { q.on = true; q.at = S.t; say('ring', { q }); if (bear) { bear.wake = S.t; } }
      if (q.k === 'bear' && q.wake && !q.on && S.t - q.wake > 1.5) { q.on = true; q.ghost = true; S.news = true; W.destroyBody(q.b); q.b = null; for (const o of all) o.b.setAwake(true); say('awake', { q }); }
    }
  };
  if (lift) lift.cy0 = () => lift.c.getPosition().y;
  // 물: 잠긴 만큼 떠오르고, 천천히 멈춘다
  function float(o) {
    const w = pg.water, b = o.b, L = spots(o), c = cos(o.a), s = sin(o.a), m = b.getMass(), n = L.length; let k = 0; if (o.y - (o.size || 1) > w.y + .1 || o.x < w.x0 - 3 || o.x > w.x1 + 3) { o.wet = 0; return; }
    for (const q of L) { const x = o.x + q[0] * c - q[1] * s, y = o.y + q[0] * s + q[1] * c; if (x < w.x0 || x > w.x1) continue; const d = cl((w.y - y + .1) / .24, 0, 1); if (!d) continue; k += d / n; const at = new V(x, y), v = b.getLinearVelocityFromWorldPoint(at), g = m / n * d; b.applyForce(new V(-v.x * g * .8, g * G * 2.3 - v.y * g * 5.5), at, true); }
    if (k > .02 && !(o.wet > .02) && (o.py ?? o.y) - o.y > .02) say('plop', { x: o.x, y: w.y }); o.wet = k; if (k > .05) b.setAngularVelocity(b.getAngularVelocity() * (1 - .06 * Math.min(1, k * 2)));
  }
  for (const o of S.props) if (o.k === 'crate') { o.a = 0; } return S;
}
export const roll = (a, x, y) => { const c = cos(a), s = sin(a); return [x * c - y * s, x * s + y * c]; }; export { sin, cos, atan2 };

/* ---------- 그린 것을 글자로 적기 ---------- */
// 어느 쪽에서, 몇 걸음째에, 무엇을 그렸는지만 적는다. 읽어서 다시 돌리면 똑같이 움직인다
const B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', put = (v, n) => { let s = ''; for (v = Math.max(0, Math.round(v)); n--; v = Math.floor(v / 62)) s = B62[v % 62] + s; return s; }, SH = ['ball', 'line', 'shape', 'wire'], at = v => put((v + 8) * GRID, 2);
export function write({ m, from, pages }) {
  const P = pages.map(L => L.map(([n, k, T]) => k < 0 ? 'Z' + put(n, 3) + put(T, 1) : B62[k * 4 + SH.indexOf(T.shape)] + put(n, 3) + (T.shape === 'ball' ? at(T.x) + at(T.y) + put(T.r * GRID, 2) : (T.shape === 'line' ? '' : put(T.pts.length, 1)) + T.pts.map(p => at(p[0]) + at(p[1])).join(''))).join('')); while (P.length > 1 && P.join('-').length > 1480) { P.shift(); from++; } return m + put(from, 2) + P.join('-');
}
export function read(s) {
  let i = 3; const num = n => { let v = 0; while (n--) { const d = B62.indexOf(s[i++]); if (d < 0) throw 0; v = v * 62 + d; } return v; }, xy = () => num(2) / GRID - 8;
  try { const m = +s[0], from = B62.indexOf(s[1]) * 62 + B62.indexOf(s[2]), pages = [[]]; if (!(m >= 0 && m < 3) || from < 0) return null; while (i < s.length) { if (s[i] === '-') { i++; pages.push([]); continue; } const c = s[i++]; if (c === 'Z') { pages.at(-1).push([num(3), -1, num(1)]); continue; } const q = B62.indexOf(c), n = num(3), shape = SH[q % 4]; if (q > 11) return null; let T; if (shape === 'ball') { T = { shape, x: xy(), y: xy(), r: num(2) / GRID }; if (!(T.r > .1 && T.r < 4)) return null; T.len = T.r * 6.2832; } else { const N = shape === 'line' ? 2 : num(1), pts = Array.from({ length: N }, () => [xy(), xy()]); if (N < 2 || shape === 'shape' && N < 3) return null; T = { shape, pts, len: lengthOf(pts) }; } pages.at(-1).push([n, q >> 2, T]); } return { m, from, pages }; } catch { return null; }
}
