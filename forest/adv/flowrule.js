// 졸졸 물길의 규칙: 모래밭 만들기, 파고 쌓기, 물이 진짜로 흐르는 셈, 풀이 찾기. 그림은 하나도 없다.
// 모래밭은 촘촘한 그물이고, 그물코마다 모래 높이(H)와 물 깊이(w)가 있다. 물은 물낯이 낮은 쪽으로 밀려간다.
const { sin, cos, hypot, min, max, abs, PI, ceil, floor, round, sqrt } = Math;
export const CELL = .15, TOP = 2.15, CUT = .32, DEEP = .62, HEAP = .24, BR = .46, POND = 1.08, RATE = .24;
const GRAV = 7, ROUGH = .075, WET = .012;
const clamp = (v, a, b) => max(a, min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, near = (a, b) => hypot(a.x - b.x, a.z - b.z), rnd = (R, a, b) => a + (b - a) * R();

/* ---------- 모래밭의 바탕 높이: 뒤(샘)에서 앞(바다)으로 비탈지고, 양옆과 뒤는 둔덕 ---------- */
export function slope(M, x, z) {
  const { W, D, p } = M, v = (z + D / 2) / D, e = abs(x) - (W / 2 - .7), b = -D / 2 + .5 - z;
  return TOP * (1 - v) + .045 * sin(x * 1.1 + p) * sin(z * .9 + p * 2) + .025 * sin(x * 2.3 - z * 1.7 + p) + (e > 0 ? .62 * sm(0, 1.15, e) * sm(1.04, .86, v) : 0) + (b > 0 ? .5 * sm(0, .9, b) : 0) - .3 * sm(.955, 1.01, v);
}
export function fresh(M) {
  const nx = round(M.W / CELL) + 1, nz = round(M.D / CELL) + 1, n = nx * nz, F = () => new Float32Array(n), S = { M, nx, nz, n, H: F(), H0: F(), was: F(), cut: F(), w: F(), b: F(), qx: F(), qz: F(), out: F(), moist: F(), hard: new Uint8Array(n), lo: nx, hi: -1, zo: nz, zi: -1, t: 0, on: false, mt: 0 };
  const X = i => i * CELL - M.W / 2, Z = j => j * CELL - M.D / 2; S.X = X; S.Z = Z;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) S.H[j * nx + i] = slope(M, X(i), Z(j));
  const each = (o, r, f) => cells(S, o.x, o.z, r, f);
  for (const s of M.springs) { s.L = slope(M, s.x, s.z) + .02; each(s, 1.05, (k, d) => { S.H[k] = d < .62 ? s.L - .34 * sm(.62, .34, d) : S.H[k] + max(0, s.L - S.H[k]) * sm(1.05, .72, d); if (d < .5) S.hard[k] = 1; }); }
  for (const p of M.ponds) { p.L = slope(M, p.x, p.z) + .04; p.fill = 0; p.share = .5; p.done = false; let vol = 0; each(p, p.r + .75, (k, d) => { if (d < p.r) { S.H[k] = p.L - .46 * sm(p.r, p.r * .62, d); if (d < p.r * .84) S.hard[k] = 1; } else S.H[k] = max(S.H[k], p.L - (d - p.r) * .35) * sm(p.r + .75, p.r, d) + S.H[k] * (1 - sm(p.r + .75, p.r, d)); if (d < p.r * .9) vol += max(0, p.L - .05 - S.H[k]); }); p.vol = vol; }
  /* 못 아래쪽 둑은 못보다 낮게 파이지 않는다: 어떻게 파도 못은 찰 수 있다 */
  const sill = S.sill = new Float32Array(n).fill(-9); for (const p of M.ponds) each(p, p.r + .62, (k, d, i, j) => { if (d > p.r * .8 && Z(j) > p.z + p.r * .4) sill[k] = p.L + .015; });
  for (const o of M.rocks) each(o, o.r + .1, (k, d) => { S.H[k] += .5 * sm(o.r + .1, o.r * .6, d); S.hard[k] = 1; });
  for (const o of M.castles) { o.hp = 1; o.L = slope(M, o.x, o.z); each(o, o.r + .3, (k, d) => { S.H[k] = o.L + (S.H[k] - o.L) * sm(o.r * .6, o.r + .3, d); if (d < o.r) S.hard[k] = 1; }); }
  for (const s of M.stars) s.got = false; S.H0.set(S.H); if (M.gully) { S.was.set(S.H); S.cut.fill(0); const G = M.gully; for (let i = 1; i < G.length; i++) seg(S, G[i - 1], G[i], 'dig'); } touch(S, 0, 0, nx - 1, nz - 1); return S;
}
function cells(S, x, z, r, f) { const { nx, nz, M } = S, i0 = max(0, ceil((x - r + M.W / 2) / CELL)), i1 = min(nx - 1, floor((x + r + M.W / 2) / CELL)), j0 = max(0, ceil((z - r + M.D / 2) / CELL)), j1 = min(nz - 1, floor((z + r + M.D / 2) / CELL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = hypot(S.X(i) - x, S.Z(j) - z); if (d < r) f(j * nx + i, d, i, j); } }
const touch = (S, a, b, c, d) => { S.lo = min(S.lo, a); S.zo = min(S.zo, b); S.hi = max(S.hi, c); S.zi = max(S.zi, d); };
/* 이 자리의 값을 부드럽게 읽는다 */
export function at(S, A, x, z) { const { nx, nz, M } = S, u = clamp((x + M.W / 2) / CELL, 0, nx - 1.001), v = clamp((z + M.D / 2) / CELL, 0, nz - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * nx + i; return (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + nx] * (1 - f) + A[k + nx + 1] * f) * g; }

/* ---------- 파기와 쌓기 ----------
   한 번 긋는 동안에는 같은 깊이로만 판다. 손을 떼고 다시 그으면 더 깊어진다. */
export function begin(S, x, z) { S.was.set(S.H); S.cut.fill(0); S.pen = { x, z }; }
function dab(S, x, z, kind) {
  let n = 0; const r = BR + .26; cells(S, x, z, r, (k, d, i, j) => {
    if (S.hard[k]) return; const p = 1 - sm(.16, BR, d), a = S.was[k];
    if (kind === 'dig') { if (p > S.cut[k]) { S.cut[k] = p; n += p; } const c = S.cut[k]; if (c > 0) S.H[k] = max(min(a, S.H0[k] - (S.deep || DEEP)), min(a - CUT * c, a > S.H0[k] ? S.H0[k] + (a - S.H0[k]) * (1 - c) - CUT * c : a), min(a, S.sill[k])); /* 파낸 모래는 양옆에 살짝 쌓인다 */ else if (d > BR && a > S.H0[k] - .02 && a < S.H0[k] + .04) S.H[k] = max(S.H[k], a + .05 * sm(r, BR + .06, d)); }
    else if (kind === 'flat') { if (p > S.cut[k]) { S.cut[k] = p; if (abs(S.H0[k] - a) > .02) n += p; } S.H[k] = a + (S.H0[k] - a) * S.cut[k]; }
    else { if (p > S.cut[k]) { S.cut[k] = p; n += p; } S.H[k] = max(S.H[k], S.tall ? max(a, min(S.H0[k] + S.tall, a + HEAP * 1.25 * S.cut[k])) : a + max(0, S.H0[k] + HEAP - a) * S.cut[k]); }
  }); touch(S, max(0, floor((x - r + S.M.W / 2) / CELL) - 1), max(0, floor((z - r + S.M.D / 2) / CELL) - 1), min(S.nx - 1, ceil((x + r + S.M.W / 2) / CELL) + 1), min(S.nz - 1, ceil((z + r + S.M.D / 2) / CELL) + 1)); return n;
}
const seg = (S, a, b, kind) => { const d = near(a, b), n = max(1, ceil(d / .11)); let s = 0; for (let i = 1; i <= n; i++) s += dab(S, a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, kind); return s; };
export function stroke(S, x, z, kind) { const q = S.pen || { x, z }, n = seg(S, q, { x, z }, kind); S.pen = { x, z }; return n; }

/* ---------- 물이 흐르는 셈 ----------
   이웃한 두 자리의 물낯 차이로 물을 밀고, 바닥의 거칠기로 늦춘다. b = 두 번째 샘에서 온 물 */
export function flow(S, dt) {
  const { H, w, b, qx, qz, out, nx, nz, n, M } = S, k = 1 / CELL; S.t += dt; if (S.on) S.run = (S.run || 0) + dt;
  /* 오래 걸리면 샘이 조금씩 힘을 낸다: 아무도 막히지 않게 */ const push = 1 + clamp(((S.run || 0) - 32) / 40, 0, 1.2), more = M.ponds.some(p => !p.done);
  if (S.on) for (const s of M.springs) { const c = s.cell ??= (() => { const L = []; cells(S, s.x, s.z, .4, q => L.push(q)); return L; })(); let e = 0; for (const q of c) e += H[q] + w[q]; e /= c.length; const add = RATE * push * clamp((s.L + .03 - e) / .07, 0, 1) * dt / (c.length * CELL * CELL); s.run = add > 0; for (const q of c) { w[q] += add; if (s.k) b[q] += add; } }
  /* 놀이터의 샘과 비구름: 어디에나 놓을 수 있고, 물감이 섞여 나온다 */
  if (S.taps) for (const s of S.taps) { if (s.off) continue; const c = s.cell ??= (() => { const L = []; cells(S, s.x, s.z, s.r || .4, q => L.push(q)); return L; })(), top = s.L == null ? 1 : (() => { let e = 0; for (const q of c) e += H[q] + w[q]; return clamp((s.L + .03 - e / c.length) / .07, 0, 1); })(), add = s.rate * top * dt / (max(1, c.length) * CELL * CELL); s.run = top > .1; if (add > 0) for (const q of c) if (w[q] < .5) { w[q] += add; if (s.c) for (let k = 0; k < 3; k++) S.dyes[k][q] += add * s.c[k]; } }
  /* 가장자리마다 흐르는 물의 양 */
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * nx + i, wa = w[a], ea = H[a] + wa;
    if (i < nx - 1) { const c = a + 1, wc = w[c]; if (wa < 1e-4 && wc < 1e-4) qx[a] = 0; else { const ec = H[c] + wc, d = max(ea, ec) - max(H[a], H[c]); if (d < 1e-4) qx[a] = 0; else { const q = qx[a]; qx[a] = (q - GRAV * d * dt * (ec - ea) * k) / (1 + GRAV * dt * ROUGH * ROUGH * abs(q) / (d * d * Math.cbrt(d))); } } }
    if (j < nz - 1) { const c = a + nx, wc = w[c]; if (wa < 1e-4 && wc < 1e-4) qz[a] = 0; else { const ec = H[c] + wc, d = max(ea, ec) - max(H[a], H[c]); if (d < 1e-4) qz[a] = 0; else { const q = qz[a]; qz[a] = (q - GRAV * d * dt * (ec - ea) * k) / (1 + GRAV * dt * ROUGH * ROUGH * abs(q) / (d * d * Math.cbrt(d))); } } }
  }
  /* 가진 것보다 많이 내보내지 않게 줄인다 */
  const T = dt * k; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * nx + i; let o = max(0, qx[a]) + max(0, qz[a]); if (i) o += max(0, -qx[a - 1]); if (j) o += max(0, -qz[a - nx]); o *= T; out[a] = o > w[a] ? w[a] / o : 1; }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * nx + i; if (qx[a]) qx[a] *= out[qx[a] > 0 ? a : a + 1]; if (qz[a]) qz[a] *= out[qz[a] > 0 ? a : a + nx]; }
  /* 물감 세 가지를 먼저 싣고 간다 */
  /* 나란히 흐르는 두 물은 조금씩 서로 번져서 새 색이 된다 */ if (S.dyes) { const g = S.g ??= new Float32Array(n), D = min(.2, 4.5 * dt); for (const B of S.dyes) { let any = 0; for (let a = 0; a < n; a++) { g[a] = w[a] > 1e-5 ? B[a] / w[a] : 0; if (g[a] > .001) any = 1; } if (any) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * nx + i; if (w[a] < 1e-4) continue; if (i < nx - 1) { const m = min(w[a], w[a + 1]); if (m > 1e-4) { const s = D * m * (g[a] - g[a + 1]); B[a] -= s; B[a + 1] += s; } } if (j < nz - 1) { const m = min(w[a], w[a + nx]); if (m > 1e-4) { const s = D * m * (g[a] - g[a + nx]); B[a] -= s; B[a + nx] += s; } } if (qx[a]) { const v = qx[a] * T, s = v * g[v > 0 ? a : a + 1]; B[a] -= s; B[a + 1] += s; } if (qz[a]) { const v = qz[a] * T, s = v * g[v > 0 ? a : a + nx]; B[a] -= s; B[a + nx] += s; } } } }
  /* 옮긴다. 물감도 흘러 나가는 쪽의 짙기만큼 따라간다 */
  const f = S.f ??= new Float32Array(n); for (let a = 0; a < n; a++) f[a] = w[a] > 1e-5 ? b[a] / w[a] : 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * nx + i; if (qx[a]) { const v = qx[a] * T, s = v * f[v > 0 ? a : a + 1]; w[a] -= v; w[a + 1] += v; b[a] -= s; b[a + 1] += s; } if (qz[a]) { const v = qz[a] * T, s = v * f[v > 0 ? a : a + nx]; w[a] -= v; w[a + nx] += v; b[a] -= s; b[a + nx] += s; } }
  /* 얇은 물은 모래가 마시고, 맨 앞줄은 바다로 간다 */
  const sip = .006 * dt; for (let a = 0; a < n; a++) { if (w[a] <= 0) { w[a] = b[a] = out[a] = 0; continue; } const v = max(0, w[a] - (w[a] < .02 ? sip * 2.2 : sip * .15)); out[a] = v / w[a]; b[a] = clamp(b[a] * (v / w[a]), 0, v); w[a] = v; } for (let i = 0; i < nx; i++) for (let j = nz - 3; j < nz; j++) { const a = j * nx + i; w[a] = b[a] = out[a] = 0; }
  if (S.dyes) for (const B of S.dyes) for (let a = 0; a < n; a++) B[a] = clamp(B[a] * out[a], 0, w[a]);
  /* 못 */
  for (const p of M.ponds) { const L = p.cells ??= (() => { const q = []; cells(S, p.x, p.z, p.r * .9, k => q.push(k)); return q; })(); let v = 0, s = 0; for (const a of L) { v += w[a]; s += b[a]; } p.fill = min(1, v / p.vol / .74); p.share = v > .01 ? s / v : .5; if (p.done) for (const a of L) { const t = max(0, p.L - (more ? .005 : .05) - H[a]), g = clamp((t - w[a]) * 2.5 * dt, -.5 * dt, .3 * dt), sh = p.want === 1 ? 1 : p.want === 2 ? .5 : p.want === 0 ? 0 : p.share; w[a] = max(0, w[a] + g); b[a] += (w[a] * sh - b[a]) * min(1, dt * 1.5); } }
  /* 모래성이 젖으면 조금씩 무너진다 */
  for (const o of M.castles) { if (o.hp <= 0) continue; const L = o.ring ??= (() => { const q = []; cells(S, o.x, o.z, o.r + .22, k => q.push(k)); return q; })(); let c = 0; for (const a of L) if (w[a] > .03) c++; o.wet = c > 5; if (o.wet) o.hp = max(0, o.hp - dt / 5); }
  /* 물 곁의 모래는 촉촉해지고, 촉촉함은 조금씩 둘레로 번진다 */
  if ((S.mt += dt) > .12) { S.mt = 0; const m = S.moist, u = S.dry ?? .15; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * nx + i; if (w[a] > WET * 2) m[a] = 1; else if (i && m[a - 1] - u > m[a]) m[a] = m[a - 1] - u; else if (j && m[a - nx] - u > m[a]) m[a] = m[a - nx] - u; } for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const a = j * nx + i; if (i < nx - 1 && m[a + 1] - u > m[a]) m[a] = m[a + 1] - u; else if (j < nz - 1 && m[a + nx] - u > m[a]) m[a] = m[a + nx] - u; } S.damp = true; }
}
/* ---------- 내 모래 놀이터 ----------
   아무것도 없는 모래밭. 물감 세 가지(빨강, 노랑, 파랑)가 물에 실려 다니고, 더 깊이 파고 더 높이 쌓을 수 있다 */
export function open(W, D, p) { const S = fresh({ W, D, p, springs: [], ponds: [], rocks: [], castles: [], stars: [], way: [], gully: null }), F = () => new Float32Array(S.n); S.dyes = [F(), F(), F()]; S.taps = []; S.deep = .8; S.tall = .95; return S; }
export const around = cells;
/* 놓은 물건의 바닥: 모래를 누르거나 돋운 만큼(d)을 기억했다가 치울 때 되돌린다 */
export function press(S, P, k) { for (const [a, d] of P) { S.H[a] += d * k; S.H0[a] += d * k; } touch(S, 0, 0, S.nx - 1, S.nz - 1); }
/* 물빛 이름: 0 맑은 물, 1 빨강, 2 노랑, 3 주황, 4 파랑, 5 보라, 6 초록, 7 초콜릿 */
export function hue(S, a) { const w = S.w[a]; if (w < .004) return 0; const r = S.dyes[0][a] / w, y = S.dyes[1][a] / w, b = S.dyes[2][a] / w, q = max(r, y, b); return q < .16 ? 0 : (r > q * .42 ? 1 : 0) + (y > q * .42 ? 2 : 0) + (b > q * .42 ? 4 : 0); }
/* 못에 맞는 물일까? 0 = 첫째 샘, 1 = 둘째 샘, 2 = 섞인 물, null = 아무 물이나 */
export const right = p => p.want == null || (p.want === 0 ? p.share < .16 : p.want === 1 ? p.share > .84 : p.share > .2 && p.share < .8);
export const full = p => p.fill >= 1;

/* ---------- 모래밭 만들기 ----------
   o = { ponds, rocks, stars, castles, gully, dye: 두 가지 색, want: 못마다 바라는 물 } */
export function make(R, W, D, o) { for (let k = 0; k < 500; k++) { const M = lay(R, W, D, o); if (M) return M; } return null; }
function lay(R, W, D, o) {
  const M = { W, D, p: rnd(R, 0, 6), springs: [], ponds: [], rocks: [], castles: [], stars: [], way: [], gully: null, dye: !!o.dye, want: o.want || null }, zAt = v => -D / 2 + v * D, X = W / 2 - 1.75;
  if (o.dye) for (const k of [0, 1]) M.springs.push({ x: (k ? 1 : -1) * W * rnd(R, .2, .25), z: zAt(.125), k }); else M.springs.push({ x: rnd(R, -.3, .3) * W * .5, z: zAt(.115), k: 0 });
  const n = o.ponds; for (let i = 0; i < n; i++) { const c = n === 1 ? (o.gully ? (R() < .5 ? -1 : 1) * rnd(R, .55, 1) : rnd(R, -1, 1)) * X * .9 : (i / (n - 1) * 2 - 1) * X * rnd(R, .86, 1), v = n === 3 && i === 1 ? rnd(R, .72, .8) : n === 3 ? rnd(R, .44, .54) : n === 2 ? (o.gully ? rnd(R, .7, .8) : i ? rnd(R, .54, .8) : rnd(R, .5, .76)) : rnd(R, .62, .8); M.ponds.push({ x: c, z: zAt(v), r: n === 3 ? POND * .88 : POND, want: o.want ? o.want[i] : null, i }); }
  for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) if (near(M.ponds[i], M.ponds[j]) < M.ponds[i].r + M.ponds[j].r + .9) return null;
  /* 이미 나 있는 물길: 샘에서 모래성으로 곧장 간다 */
  const S0 = M.springs[0]; if (o.gully) { const side = n > 1 ? (R() < .5 ? -1 : 1) : -Math.sign(M.ponds[0].x - S0.x) || 1, cx = n > 1 ? rnd(R, -.5, .5) : clamp(S0.x + side * rnd(R, 1.2, 2.4), -X, X), cz = zAt(n > 1 ? rnd(R, .44, .54) : rnd(R, .56, .66)); if (n < 2 && abs(cx - S0.x) < .5 || M.ponds.some(p => near(p, { x: cx, z: cz }) < p.r + (n > 1 ? 1.25 : 1.9))) return null; const c = { x: cx, z: cz, r: .72 }; M.castles.push(c); const a = { x: S0.x, z: S0.z + .5 }, e = { x: cx, z: cz - 1.05 }; M.gully = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const t = i / 8, u = sm(0, 1, t); return { x: a.x + (e.x - a.x) * u + sin(t * PI) * .3 * side, z: a.z + (e.z - a.z) * t }; }); }
  const clear = (p, d) => M.springs.every(q => near(p, q) > d + 1) && M.ponds.every(q => near(p, q) > d + q.r + .45) && M.rocks.every(q => near(p, q) > d + q.r + .5) && M.castles.every(q => near(p, q) > d + q.r + .6) && (!M.gully || M.gully.every(q => near(p, q) > d + .7));
  for (let i = M.castles.length; i < (o.castles || 0); i++) { let p = null; for (let k = 0; k < 40 && !p; k++) { const g = M.ponds[i % n], t = rnd(R, .35, .8), q = { x: clamp(S0.x + (g.x - S0.x) * t + rnd(R, -.7, .7), -X, X), z: S0.z + (g.z - S0.z) * t + rnd(R, -.3, .3), r: .72 }; if (clear(q, .72)) p = q; } if (!p) return null; M.castles.push(p); }
  for (let i = 0; i < (o.rocks || 0); i++) { let p = null; for (let k = 0; k < 40 && !p; k++) { const r = rnd(R, .5, .8), g = M.ponds[i % n], s = M.springs[i % M.springs.length], t = rnd(R, .3, .8), q = { x: clamp(s.x + (g.x - s.x) * t + rnd(R, -1, 1), -X - .3, X + .3), z: s.z + (g.z - s.z) * t + rnd(R, -.5, .5), r, k: i }; if (clear(q, r)) p = q; } if (!p) return null; M.rocks.push(p); }
  /* 풀이: 못마다 샘에서 이어지는 길. 별은 그 길 위에 놓는다 */
  let left = o.stars || 0; const order = o.dye ? [...M.ponds].sort((a, b) => (a.want === 2) - (b.want === 2)) : [...M.ponds].sort((a, b) => a.z - b.z), lines = [];
  for (const g of order) {
    const from = g.want === 2 ? [0, 1] : [g.want === 1 ? 1 : 0]; for (const s of from) {
      const src = M.springs[s], foe = lines.filter(l => l.s !== s && !(g.want === 2 && l.g === g)), mine = lines.filter(l => l.s === s), k = left > 0 ? ceil(left / max(1, (order.length - order.indexOf(g)))) : 0, pts = [], start = mine.length ? null : { x: src.x, z: src.z };
      const z0 = src.z + 1.6, z1 = g.z - g.r - .9; for (let i = 0; i < (from.length > 1 && s ? 0 : k); i++) { let p = null; for (let t = 0; t < 30 && !p; t++) { const u = (i + rnd(R, .3, .8)) / k, q = { x: clamp(src.x + (g.x - src.x) * u + rnd(R, -1.5, 1.5), -X, X), z: z0 + (z1 - z0) * u }; if (q.z > z0 - .3 && clear(q, .35) && M.stars.every(e => near(e, q) > 1.3) && foe.every(l => l.pts.every(e => near(e, q) > 1.2))) p = q; } if (p) { pts.push(p); M.stars.push(p); left--; } }
      let a = start, L = null; const legs = [...pts.map(p => [p, .25]), [g, g.r * .8]]; for (const [e, r] of legs) { const q = trace(M, a ? [a] : mine.flatMap(l => l.pts), e, r, g, foe); if (!q) return null; L = L ? L.concat(q.slice(1)) : q; a = q[q.length - 1]; } if (!legs.length) return null; lines.push({ s, g, pts: smooth(L) });
    }
  }
  if (left > 0) return null; M.way = lines.map(l => ({ s: l.s, g: l.g.i, pts: l.pts })); if (M.gully) { const G = M.gully, a = G[3], b = G[4], d = near(a, b), nx = -(b.z - a.z) / d, nz = (b.x - a.x) / d; M.dam = [{ x: a.x - nx * .6, z: a.z - nz * .6 }, { x: a.x + nx * .6, z: a.z + nz * .6 }]; if (M.way.some(l => l.pts.some(p => near(p, a) < .75))) return null; } return M;
}
const smooth = P => { let Q = P; for (let k = 0; k < 2; k++) Q = Q.map((p, i) => i && i < Q.length - 1 ? { x: (Q[i - 1].x + p.x * 2 + Q[i + 1].x) / 4, z: (Q[i - 1].z + p.z * 2 + Q[i + 1].z) / 4 } : p); return Q; };
/* 물이 갈 수 있는 길 찾기: 내리막은 싸고 오르막은 아주 비싸다 */
function trace(M, from, to, r, goal, foe) {
  const h = .3, nx = floor(M.W / h), nz = floor(M.D / h), n = nx * nz, X = i => (i + .5) * h - M.W / 2, Z = j => (j + .5) * h - M.D / 2, D = new Float32Array(n).fill(1e9), P = new Int32Array(n).fill(-1), shut = new Uint8Array(n);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const p = { x: X(i), z: Z(j) }, a = j * nx + i; if (abs(p.x) > M.W / 2 - 1 || p.z > M.D / 2 - 1.1 || p.z < -M.D / 2 + .9 || M.rocks.some(o => near(o, p) < o.r + .52) || M.castles.some(o => near(o, p) < o.r + .85) || M.ponds.some(o => o !== goal && near(o, p) < o.r + .62) || foe.some(l => l.pts.some(q => near(q, p) < 1.05)) || M.gully && M.gully.some((q, k) => k > (goal.i && M.ponds.length > 1 ? 3 : 2) && near(q, p) < .8) || M.springs.some(o => near(o, p) < .9 && !from.some(q => near(q, o) < .3))) shut[a] = 1; }
  const Q = []; for (const p of from) { const i = clamp(floor((p.x + M.W / 2) / h), 0, nx - 1), j = clamp(floor((p.z + M.D / 2) / h), 0, nz - 1), a = j * nx + i; D[a] = 0; shut[a] = 0; Q.push(a); }
  while (Q.length) { let m = 0; for (let k = 1; k < Q.length; k++) if (D[Q[k]] < D[Q[m]]) m = k; const a = Q[m]; Q[m] = Q[Q.length - 1]; Q.pop(); const i = a % nx, j = a / nx | 0; if (hypot(X(i) - to.x, Z(j) - to.z) < max(r, h * .75)) { const L = [{ x: to.x, z: to.z }]; for (let c = a; c >= 0; c = P[c]) L.unshift({ x: X(c % nx), z: Z(c / nx | 0) }); return L; }
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const u = i + di, v = j + dj; if (u < 0 || v < 0 || u >= nx || v >= nz) continue; const c = v * nx + u; if (shut[c]) continue; const l = hypot(di, dj) * h, d = D[a] + l * (dj < 0 ? 12 : dj ? 1 : 1.5); if (d < D[c] - 1e-6) { if (D[c] > 1e8) Q.push(c); D[c] = d; P[c] = a; } } }
  return null;
}
/* 배가 지나갈 물길: 물이 있는 곳만 밟아 샘에서 못까지. 깊은 곳을 좋아한다 */
export function sail(S, s, p) {
  const { nx, nz, n, w, M } = S, D = new Float32Array(n).fill(1e9), P = new Int32Array(n).fill(-1), cell = q => clamp(round((q.z + M.D / 2) / CELL), 0, nz - 1) * nx + clamp(round((q.x + M.W / 2) / CELL), 0, nx - 1), a0 = cell(s), a1 = cell(p), B = []; const push = (a, d) => { D[a] = d; const k = d * 6 | 0; (B[k] ??= []).push(a); }; push(a0, 0);
  for (let k = 0; k < B.length; k++) { const L = B[k]; if (!L) continue; for (let e = 0; e < L.length; e++) { const a = L[e]; if ((D[a] * 6 | 0) !== k) continue; if (a === a1) { const Q = []; for (let c = a; c >= 0; c = P[c]) Q.unshift({ x: S.X(c % nx), z: S.Z(c / nx | 0) }); let q = Q; for (let t = 0; t < 5; t++) q = smooth(q); return q; } const i = a % nx, j = a / nx | 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const u = i + di, v = j + dj; if (u < 1 || v < 1 || u >= nx - 1 || v >= nz - 1) continue; const c = v * nx + u; if (w[c] < .006) continue; const d = D[a] + hypot(di, dj) * (1 + .1 / max(.012, w[c])); if (d < D[c] - 1e-5) { P[c] = a; push(c, d); } } } }
  return null;
}
/* 단계마다 모래밭 셋. want: 0 = 왼쪽 샘 색, 1 = 오른쪽 샘 색, 2 = 섞은 색 */
export const COURSE = [
  [{ ponds: 1, rocks: 1, stars: 2 }, { ponds: 1, rocks: 3, stars: 3 }, { ponds: 2, rocks: 2, stars: 3 }],
  [{ ponds: 1, castles: 1, gully: 1, rocks: 1, stars: 2 }, { ponds: 2, castles: 2, rocks: 1, stars: 3 }, { ponds: 2, castles: 2, gully: 1, rocks: 1, stars: 3 }],
  [{ ponds: 2, dye: 1, want: [0, 1], rocks: 2, stars: 2 }, { ponds: 1, dye: 1, want: [2], rocks: 2, stars: 3 }, { ponds: 3, dye: 1, want: [0, 2, 1], rocks: 1, stars: 4 }],
];
