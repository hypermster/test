// 콩알 대모험의 길: 할 때마다 새로 짜는 마당 지도. 동그란 빈터를 구불구불한 흙길로 잇고, 풀숲에는 숨은 샛길을 둔다
import { rnd, int, pick, clamp, shuffle } from './kit.js';
const HEX = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]], D = 18.5, far = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
export function layout(L, picks) {
  const ring = []; for (let q = -2; q < 3; q++) for (let r = -2; r < 3; r++) if (Math.abs(q + r) <= 2 && (q || r)) ring.push({ q, r, k: Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) });
  const N = [{ q: 0, r: 0, id: 0, kind: 'start', rad: 4.8, to: [] }], outer = ring.filter(p => p.k === 2 && p.r < 2), s = int(3); for (const p of [...shuffle(ring.filter(p => p.k === 1)), ...shuffle(outer).sort((a, b) => ((a.q - a.r + 9 + s) % 3) - ((b.q - b.r + 9 + s) % 3)).slice(0, [0, 3, 6][L])]) N.push({ q: p.q, r: p.r, id: N.length, to: [], rad: 4 });
  for (const n of N) { n.x = n.id ? D * (n.q + n.r / 2) + rnd(-1.3, 1.3) : 0; n.z = n.id ? D * .866 * n.r + rnd(-1.1, 1.1) : 0; }
  // 할 일 나누기. 거인 친구는 맨 위 빈터 뒤에 있다
  const top = [...N].sort((a, b) => a.z - b.z)[0], rest = shuffle(N.slice(1).filter(n => n !== top || !picks.includes('tall'))); if (picks.includes('tall')) top.kind = 'tall'; for (const k of picks) if (k !== 'tall') rest.pop().kind = k; rest.forEach((n, i) => { n.kind = ['pop', 'hop'][(i + int(2)) % 2]; if (i < 2) n.kind = ['pop', 'hop'][i]; }); for (const n of N) if (n.id) n.rad = { boat: 8.3, tall: 6.4, pop: 3.9, hop: 4.3, bell: 6.2, roll: 6.2, fly: 5.6 }[n.kind] || 5.6;
  // 길 잇기: 어디든 갈 수 있게 나무처럼 잇고, 몇 개를 더 이어 갈림길을 만든다
  const E = [], near = []; for (const a of N) for (const b of N) if (a.id < b.id && far(a, b) === 1) near.push([a, b]); const link = (a, b) => { E.push([a, b]); a.to.push(b); b.to.push(a); }, inn = new Set([N[0]]);
  while (inn.size < N.length) { const L = near.filter(([a, b]) => inn.has(a) !== inn.has(b)).map(e => [e, rnd() + (e[0].id ? 0 : e[0].to.length > 2 ? 9 : e[0].to.length > 1 ? .6 : 0)]).sort((a, b) => a[1] - b[1]); const [a, b] = L[0][0]; link(a, b); inn.add(a).add(b); }
  const free = all => shuffle(near.filter(([a, b]) => !a.to.includes(b) && (all || a.id))); for (const [a, b] of free().slice(0, [1, 3, 5][L])) link(a, b);
  const S = N.map(n => ({ x: n.x, z: n.z, r: n.rad, n })), way = [], hide = [];
  const road = (a, b, r, hid) => { const w = rnd(-3.4, 3.4), dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), mx = (a.x + b.x) / 2 - dz / d * w, mz = (a.z + b.z) / 2 + dx / d * w, P = [], n = Math.ceil(d / .9); for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, x = u * u * a.x + 2 * u * t * mx + t * t * b.x, z = u * u * a.z + 2 * u * t * mz + t * t * b.z, p = { x, z, r, hid, a, b, i }; P.push(p); if (Math.hypot(x - a.x, z - a.z) > a.rad - r - .3 && Math.hypot(x - b.x, z - b.z) > b.rad - r - .3) S.push(p); } return P; };
  for (const [a, b] of E) way.push(road(a, b, 1.75));
  for (const [a, b] of free(true).sort((p, q) => !p[0].id - !q[0].id).slice(0, [2, 2, 3][L])) { const P = road(a, b, 1.2, true), m = P[P.length >> 1], e = P.filter(p => S.includes(p)); m.r = 2.1; hide.push({ a, b, P: e, mid: m, ends: [e[0], e.at(-1)] }); }
  const R = Math.max(...N.map(n => Math.hypot(n.x, n.z) + n.rad)) + 2;
  // 지금 자리에서 가장 가까운 길. d < 0 이면 길 안
  const near1 = (x, z, open) => { let b = null, d = 1e9; for (const s of S) { if (open && s.hid) continue; const e = Math.hypot(s.x - x, s.z - z) - s.r; if (e < d) { d = e; b = s; } } return { s: b, d }; };
  const keep = (o, pad = .45) => { const { s, d } = near1(o.x, o.z); if (d <= -pad) return false; const q = Math.hypot(o.x - s.x, o.z - s.z) || 1e-3, k = Math.max(0, s.r - pad) / q; o.x = s.x + (o.x - s.x) * k; o.z = s.z + (o.z - s.z) * k; return true; };
  // 촘촘한 자리표: 풀을 심을 때 쓴다
  const st = .8, G0 = -R - 16, M = Math.ceil(-G0 * 2 / st), F = new Float32Array(M * M); for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) F[i * M + j] = near1(G0 + j * st, G0 + i * st).d; const sd = (x, z) => F[clamp(Math.round((z - G0) / st), 0, M - 1) * M + clamp(Math.round((x - G0) / st), 0, M - 1)];
  // 이 자리의 풀이 북쪽 길을 가리지 않으려면 얼마나 커도 되는지
  const cap = (x, z) => { for (let d = .4; d < 15; d += .8) if (sd(x, z - d) < .1) return .35 + d * .62; return 14; };
  // 길 찾기: 빈터와 길의 점들을 이은 그물에서 가장 짧은 길
  const W = []; for (const n of N) W.push({ x: n.x, z: n.z, n, e: [] }); for (const P of way) { let q = W[P[0].a.id]; for (let i = 2; i < P.length - 2; i += 2) { const w = { x: P[i].x, z: P[i].z, e: [] }; W.push(w); w.e.push(q); q.e.push(w); q = w; } const z = W[P[0].b.id]; q.e.push(z); z.e.push(q); }
  const route = (x, z, tx, tz) => { const open = (x, z, w) => { const n = Math.ceil(Math.hypot(w.x - x, w.z - z) / .7); for (let i = 1; i < n; i++) if (near1(x + (w.x - x) * i / n, z + (w.z - z) * i / n).d > -.1) return false; return true; }, at = (x, z) => { const L = W.map(w => [w, Math.hypot(w.x - x, w.z - z)]).sort((a, b) => a[1] - b[1]).slice(0, 14); return (L.find(q => open(x, z, q[0])) || L[0])[0]; }, s = at(tx, tz), g = at(x, z); for (const w of W) { w.d = 1e9; w.p = null; } s.d = 0; const Q = [s]; while (Q.length) { let i = 0; for (let k = 1; k < Q.length; k++) if (Q[k].d < Q[i].d) i = k; const u = Q.splice(i, 1)[0]; if (u === g) break; for (const v of u.e) { const d = u.d + Math.hypot(u.x - v.x, u.z - v.z); if (d < v.d) { if (v.d === 1e9) Q.push(v); v.d = d; v.p = u; } } } const P = []; for (let w = g; w; w = w.p) P.push({ x: w.x, z: w.z }); P.push({ x: tx, z: tz }); return P; };
  return { N, E, S, way, hide, R, near: near1, keep, sd, cap, route, top };
}
