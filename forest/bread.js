// 내가 구운 빵: 빚은 모양을 작은 글로 간직했다가, 카드에는 그림으로, 우리 마을 구름 빵집 앞에는 진짜 빵으로 세워 둔다
import * as THREE from './vendor/three.module.min.js';
import { Clay, MAT } from './models.js';
export const TASTE = [['우유', '#fff1d6'], ['딸기', '#ffc2d2'], ['초코', '#bd8761'], ['민트', '#bfeed3'], ['소다', '#bbe0fb']];
const K = 20, MAX = 12, hyp = Math.hypot, ok = o => o && Array.isArray(o.o) && o.o.length && o.o.every(L => Array.isArray(L) && L.length > 11 && L.length < 400 && L.every(Number.isFinite)) && Array.isArray(o.f) && o.f.every(Number.isFinite) && TASTE[o.t];
// 테두리를 듬성듬성 적는다. 가운데가 0, 한 칸은 1/20
export function packLoaf(D, t, b, gold) {
  const m = D.mid(), f = D.fat(), R = v => Math.round(v * K), thin = L => { const P = []; let d = 9; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + L.length - 1) % L.length]; d += hyp(p[0] - q[0], p[1] - q[1]); if (d > .34) { d = 0; P.push(R(p[0] - m.x), R(p[1] - m.y)); } } return P; };
  return { t, b: Math.round(Math.min(b, 1.3) * 10) / 10, g: gold ? 1 : 0, o: D.loops().map(q => thin(q.L)).filter(L => L.length > 11), f: [R(f.x - m.x), R(f.y - m.y), R(f.r)] };
}
export const keepLoaf = (list, o) => ok(o) ? [o, ...(list || []).filter(ok)].slice(0, MAX) : list || [];
export const loaves = S => (Array.isArray(S.box?.loaves) ? S.box.loaves : []).filter(ok);

/* ---------- 그림으로 ---------- */
const mixed = (a, b, k) => { const p = i => parseInt(a.slice(i, i + 2), 16), q = i => parseInt(b.slice(i, i + 2), 16); return '#' + [1, 3, 5].map(i => Math.round(p(i) + (q(i) - p(i)) * k).toString(16).padStart(2, '0')).join(''); };
const path = L => { const n = L.length / 2, P = i => [L[(i % n) * 2], -L[(i % n) * 2 + 1]], M = i => { const a = P(i), b = P(i + 1); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }; let s = 'M' + M(0).join(' '); for (let i = 1; i <= n; i++) s += 'Q' + P(i).join(' ') + ' ' + M(i).join(' '); return s + 'Z'; };
export function loafSVG(o) {
  let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < o.o[0].length; i += 2) { a = Math.min(a, o.o[0][i]); b = Math.max(b, o.o[0][i]); c = Math.min(c, -o.o[0][i + 1]); d = Math.max(d, -o.o[0][i + 1]); }
  const w = Math.max(b - a, d - c) + 14, x = (a + b) / 2 - w / 2, y = (c + d) / 2 - w / 2, p = o.o.map(path).join(''), base = TASTE[o.t][1], k = Math.min(1, o.b), crust = mixed(base, '#e09a3e', .42 * k), edge = mixed(base, '#8a4a22', .62), [fx, fy, fr] = o.f, r = Math.max(6, Math.min(20, fr)), e = (s, v) => `<ellipse cx="${fx + s * r * .34}" cy="${-fy}" rx="${r * .13}" ry="${r * .18}" fill="#3a2a33"/><circle cx="${fx + s * r * .34 - r * .04}" cy="${-fy - r * .07}" r="${r * .055}" fill="#fff"/><ellipse cx="${fx + s * r * .58}" cy="${-fy + r * .22}" rx="${r * .14}" ry="${r * .09}" fill="#ff8f9f" opacity=".8"/>`;
  return `<svg viewBox="${x} ${y} ${w} ${w}"><path d="${p}" fill="${crust}" stroke="${edge}" stroke-width="5" stroke-linejoin="round" fill-rule="evenodd"/><path d="${p}" fill="none" stroke="${mixed(base, '#fff3d0', .5)}" stroke-width="2.500" opacity=".55" transform="translate(${fx * .16} ${-fy * .16 - 1}) scale(.84)" fill-rule="evenodd"/>${e(-1)}${e(1)}<path d="M${fx - r * .13} ${-fy + r * .16}q${r * .13} ${r * .17} ${r * .26} 0" fill="none" stroke="#7a3a2a" stroke-width="${r * .07}" stroke-linecap="round"/>${o.g ? `<path d="M0-6 1.800-2 6-1.600 2.800 1.300 3.700 5.500 0 3.300-3.700 5.500-2.800 1.300-6-1.600-1.800-2Z" transform="translate(${x + w * .86} ${y + w * .15}) scale(${w / 62})" fill="#ffc93c" stroke="#fff" stroke-width="1.600" stroke-linejoin="round"/>` : ''}</svg>`;
}
export const loafRow = (list, n = 6) => list.length ? `<span class="loaves">${list.slice(0, n).map(loafSVG).join('')}</span>` : '';

/* ---------- 마을 구름 빵집 앞에 세우기: 가장 최근에 구운 셋 ---------- */
const SPOT = [[-.1, .3, 1.36, 1.04], [-1.42, .02, .86, .96], [1.36, .02, .96, .96]], made = new Map(); let kit;
function face(r) { const b = new Clay(); for (const s of [-1, 1]) b.add('ball', '#3a2a33', [s * r * .34, 0, 0], [r * .135, r * .185, r * .08]).add('lo', '#ffffff', [s * r * .34 - r * .04, r * .07, r * .06], [r * .055, r * .065, r * .035]).add('ball', '#ff8f9f', [s * r * .58, -r * .2, -r * .02], [r * .13, r * .085, r * .04]); return b.add('smile', '#7a3a2a', [0, -r * .13, r * .02], [r * .12, r * .11, r * .14], [0, 0, Math.PI]).build(); }
function build(o) {
  const { Dough, Loaf, breadMat, poly } = kit, F = o.o.map(L => poly(Array.from({ length: L.length / 2 }, (_, i) => [L[i * 2] / K, L[i * 2 + 1] / K]))); let w = 0, h = 0; for (let i = 0; i < o.o[0].length; i += 2) { w = Math.max(w, Math.abs(o.o[0][i]) / K); h = Math.max(h, Math.abs(o.o[0][i + 1]) / K); }
  const D = new Dough(-w - .5, -h - .5, w * 2 + 1, h * 2 + 1, .15, 8); D.set((x, y) => { let v = F[0](x, y); for (let i = 1; i < F.length; i++) v = Math.min(v, -F[i](x, y)); return v; });
  const L = new Loaf(D, MAT.soft), g = new THREE.BufferGeometry(); L.draw(1.5, .8); for (const [a, z] of [['position', 3], ['normal', 3], ['aE', 1]]) g.setAttribute(a, new THREE.BufferAttribute(L.g.attributes[a].array.slice(0, L.v * z), z)); g.setIndex(new THREE.BufferAttribute(L.g.index.array.slice(0, L.g.drawRange.count), 1)); L.g.dispose();
  const mat = breadMat(mixed(TASTE[o.t][1], '#d98a34', .34)); mat.userData.uBake.value = Math.min(1.3, o.b + .2); mat.userData.uGold.value = o.g ? .4 : 0; const B = D.box(), f = D.fat(), q = { g, mat, f: face(Math.max(.34, Math.min(1, f.r * 1.02))), y: B.y0, x: (B.x0 + B.x1) / 2, s: Math.min(.27, 1.3 / Math.max(B.w, B.h)), at: [f.x, f.y, f.z * 1.5 + .015], use: 0 }; return q;
}
export function breadShelf(m, S) {
  const L = loaves(S).slice(0, 3); m.userData.loaf = []; if (!L.length) return m;
  const put = () => { if (!m.parent || m.userData.loaf.length) return; const now = new Set(L.map(o => JSON.stringify(o))); for (const [k, q] of made) if (!now.has(k)) { q.g.dispose(); q.f.dispose(); q.mat.dispose(); made.delete(k); } L.forEach((o, i) => { const id = JSON.stringify(o), q = made.get(id) || build(o); made.set(id, q); const g = new THREE.Group(), a = new THREE.Mesh(q.g, q.mat), b = new THREE.Mesh(q.f, MAT.soft), [x, y, z, s] = SPOT[i]; a.position.set(-q.x, -q.y, 0); b.position.set(q.at[0] - q.x, q.at[1] - q.y, q.at[2]); a.castShadow = a.receiveShadow = true; g.add(a, b); g.scale.setScalar(q.s * s); g.position.set(x, y, z); g.rotation.y = x * .35; g.userData.y = y; m.add(g); m.userData.loaf.push(g); }); };
  kit ? put() : import('./quest/dough.js').then(k => { kit = k; put(); }).catch(() => {}); return m;
}
export function breadHop(m, T) { for (const [i, g] of (m.userData.loaf || []).entries()) { const t = (T * .55 + i * .37) % 2.4, h = t < 1 ? Math.abs(Math.sin(t * Math.PI * 2)) * (1 - t * .4) : 0; g.position.y = g.userData.y + h * .2; g.rotation.z = Math.sin(T * 1.7 + i * 2) * .06; } }
