// 도전장: 내 기록과 길 번호를 짧은 링크에 담아 친구에게 보낸다. 이름처럼 누군지 알 수 있는 것은 하나도 넣지 않는다.
const KIND = { s: 'sled', j: 'jump', c: 'cake', r: 'coaster', p: 'show', b: 'balloon', d: 'crayon', w: 'claw', n: 'cans', m: 'mole' }, MOST = { sled: 99999, jump: 99999, cake: 9999, coaster: 999, show: 9999, balloon: 9999, crayon: 999, claw: 999, cans: 9999, mole: 9999 }, HOME = 'https://hypermster.github.io/test/forest/', FINE = 70;
export const fine = h => Math.round(h * FINE) / FINE;                       // 링크에 담을 수 있는 높이 칸에 맞춘다
const sum = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(), 16777619); return ((h >>> 0) % 46656).toString(36).padStart(3, '0'); };
/* v114까지 놀이동산 놀이 셋은 이름표가 빠져 「.씨앗.점수.합」으로 나갔다. 그렇게 나간 링크도 연다: 어느 놀이인지는 받은 사람이 고른다 (값 = 그 놀이에서 나올 만한 가장 큰 기록) */
const LOST = { claw: 60, cans: 9999, mole: 9999 };
// { id, seed, sc, box: { hs, pc } (롤러코스터) 또는 { rec } (인형극) } → 글자. 이름표가 없는 놀이는 이름을 그대로 적는다 (빈칸으로 나가지 않게)
export function pack({ id, seed, sc, box }) {
  const L = [Object.keys(KIND).find(k => KIND[k] === id) || id, (seed >>> 0).toString(36), Math.round(sc).toString(36)]; if (box) L.push(box.rec || box.pc.join('') + box.hs.map(h => Math.round(h * FINE).toString(36).padStart(2, '0')).join(''));
  const s = L.join('.'); return s + '.' + sum(s);
}
// 잘렸거나 이상한 링크는 null
export function unpack(t) {
  const m = /^((([a-z]{0,12})\.([0-9a-z]{1,7})\.([0-9a-z]{1,4}))(?:\.([\w-]{8,1500}))?)\.([0-9a-z]{3})$/.exec(t || ''); if (!m || sum(m[1]) !== m[7]) return null;
  const id = Object.hasOwn(KIND, m[3]) ? KIND[m[3]] : m[3], seed = parseInt(m[4], 36) | 0, sc = parseInt(m[5], 36), d = m[6];
  if (!id) { const ids = d ? [] : Object.keys(LOST).filter(k => sc > 0 && sc <= LOST[k]); return ids.length ? { id: ids.length > 1 ? null : ids[0], ids, seed, sc, code: t, box: null } : null; }
  if (!(sc > 0 && sc <= (MOST[id] ?? 99999)) || !d !== !/coaster|show|crayon/.test(id) || id === 'coaster' && !/^([0-2]{6}[0-9a-z]{12}|[0-2]{8}[0-9a-z]{16})$/.test(d)) return null; if (id === 'show' || id === 'crayon') return { id, seed, sc, code: t, box: { rec: d } };
  const n = d?.length / 3; return { id, seed, sc, code: t, box: d ? { pc: [...d.slice(0, n)].map(Number), hs: Array.from({ length: n }, (_, i) => parseInt(d.substr(n + i * 2, 2), 36) / FINE) } : null };
}
export const link = d => (location.hostname.endsWith('github.io') ? location.origin + location.pathname.replace(/index\.html$/, '') : HOME) + '#d=' + pack(d);
/* 메신저가 링크 뒤에 붙인 글자(마침표, 괄호, &꼬리표)나 %로 바꾼 글자는 떼고 읽는다 */
export const tidy = h => { let t = /^#d=(.+)$/.exec(h || '')?.[1] || ''; try { t = decodeURIComponent(t); } catch { /* 그대로 읽는다 */ } return t.trim().split(/[&?#\s]/)[0].replace(/[^0-9a-z]+$/, ''); };
export const here = () => unpack(tidy(location.hash));

/* ---------- 옆에 있는 친구가 카메라로 비추는 네모 그림 (QR, 바이트 방식, 고침 M, 1~6판) ---------- */
const VER = [[10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 64], [24, 2, 86], [16, 4, 108]], EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x > 127 ? 285 : 0); }
const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
function rest(data, n) { let g = [1]; for (let i = 0; i < n; i++) { const q = [...g, 0]; g.forEach((v, k) => { q[k + 1] ^= mul(v, EXP[i]); }); g = q; } const r = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) for (let k = 0; k <= n; k++) r[i + k] ^= mul(g[k], f); } return r.slice(data.length); }
export function qr(text) {
  const B = [...new TextEncoder().encode(text)], v = VER.findIndex(q => B.length + 2 <= q[2]); if (v < 0) return null; const [ec, nb, cap] = VER[v], N = 21 + v * 4;
  const bits = []; const put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >> i & 1); }; put(4, 4); put(B.length, 8); B.forEach(b => put(b, 8)); put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const D = []; for (let i = 0; i < bits.length; i += 8) D.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let k = 0; D.length < cap; k++) D.push(k % 2 ? 17 : 236);
  const sz = Math.floor(cap / nb), big = cap % nb, P = []; for (let i = 0, a = 0; i < nb; i++) { const n = sz + (i >= nb - big); P.push(D.slice(a, a + n)); a += n; } const Q = P.map(p => rest(p, ec)), out = [];
  for (let i = 0; i <= sz; i++) for (const p of P) if (i < p.length) out.push(p[i]); for (let i = 0; i < ec; i++) for (const q of Q) out.push(q[i]);
  const M = Array.from({ length: N }, () => Array(N).fill(0)), F = Array.from({ length: N }, () => Array(N).fill(false)), set = (x, y, b) => { if (x >= 0 && y >= 0 && x < N && y < N) { M[y][x] = +b; F[y][x] = true; } };
  for (const [a, b] of [[0, 0], [N - 7, 0], [0, N - 7]]) for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) { const r = Math.max(Math.abs(x - 3), Math.abs(y - 3)); set(a + x, b + y, r !== 2 && r < 4); }
  for (let i = 8; i < N - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); } if (v) for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) set(N - 7 + x, N - 7 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  const form = (m, M) => { let d = m, r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 1335; const f = (d << 10 | r) ^ 21522, w = (x, y, i) => { M[y][x] = f >> i & 1; F[y][x] = true; }; for (let i = 0; i < 6; i++) w(8, i, i); w(8, 7, 6); w(8, 8, 7); w(7, 8, 8); for (let i = 9; i < 15; i++) w(14 - i, 8, i); for (let i = 0; i < 8; i++) w(N - 1 - i, 8, i); for (let i = 8; i < 15; i++) w(8, N - 15 + i, i); M[N - 8][8] = 1; F[N - 8][8] = true; };
  form(0, M); let k = 0; const all = out.flatMap(b => [7, 6, 5, 4, 3, 2, 1, 0].map(i => b >> i & 1)); for (let x = N - 1, up = true; x > 0; x -= 2, up = !up) { if (x === 6) x--; for (let i = 0; i < N; i++) for (const X of [x, x - 1]) { const y = up ? N - 1 - i : i; if (!F[y][X]) M[y][X] = all[k++] || 0; } }
  const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2]; let best = null, low = 1e9;
  MASK.forEach((f, m) => { const Z = M.map((r, y) => r.map((b, x) => F[y][x] ? b : b ^ (f(x, y) === 0))); form(m, Z); const s = ugly(Z); if (s < low) { low = s; best = Z; } }); return best;
}
function ugly(Z) {
  const N = Z.length; let s = 0, on = 0; for (const G of [Z, Z[0].map((_, x) => Z.map(r => r[x]))]) for (const r of G) { let n = 1; for (let i = 1; i <= N; i++) if (i < N && r[i] === r[i - 1]) n++; else { if (n > 4) s += n - 2; n = 1; } const t = r.join(''); for (const p of ['10111010000', '00001011101']) for (let i = t.indexOf(p); i >= 0; i = t.indexOf(p, i + 1)) s += 40; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { on += Z[y][x]; if (x && y && Z[y][x] === Z[y - 1][x] && Z[y][x] === Z[y][x - 1] && Z[y][x] === Z[y - 1][x - 1]) s += 3; } return s + Math.floor(Math.abs(on * 20 / N / N - 10)) * 10;
}
// 둥근 흰 종이 위에 그린 그림. 둘레에 네 칸을 비워야 카메라가 잘 읽는다
export function qrSvg(text) { const M = qr(text); if (!M) return ''; const N = M.length + 8; let d = ''; M.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x]) { let n = 1; while (r[x + n]) n++; d += `M${x + 4} ${y + 4}h${n}v1h-${n}z`; x += n; } }); return `<svg class="qr" viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fff" d="M0 0h${N}v${N}H0z"/><path fill="#40243a" d="${d}"/></svg>`; }
