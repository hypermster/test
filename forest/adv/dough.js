// 구름 반죽: 손가락으로 끌면 늘어나고, 찌르면 구멍이 나는 말랑한 덩어리.
// f = 가장자리까지의 거리(안쪽이 +). 늘려도 양은 언제나 그대로라서, 길게 하면 가늘어진다.
// u = 부푼 정도. 넓은 곳일수록 통통하게 부풀어 오르고, 가장자리는 둥글게 말린다.
import { THREE } from './kit.js';
const { abs, min, max, sqrt, hypot, floor, ceil } = Math, BIG = 9;
export class Dough {
  constructor(x0, y0, w, h, step = .1, amount = 8) {
    this.h = step; this.x0 = x0; this.y0 = y0; this.nx = ceil(w / step) + 1; this.ny = ceil(h / step) + 1; this.n = this.nx * this.ny; this.A = amount;
    for (const k of ['f', 'u', 't', 'w']) this[k] = new Float32Array(this.n); this.lab = new Int8Array(this.n); this.q = new Int32Array(this.n); this.wall = null; this.holes = []; this.torn = 0; this.f.fill(-BIG);
  }
  X(i) { return this.x0 + i % this.nx * this.h; } Y(i) { return this.y0 + floor(i / this.nx) * this.h; }
  // 모양을 거리 함수로 정한다: d(x, y) > 0 이면 안쪽
  set(d) { const { nx, ny, h } = this; for (let j = 0, i = 0; j < ny; j++) for (let k = 0; k < nx; k++, i++) this.f[i] = d(this.x0 + k * h, this.y0 + j * h); this.settle(); this.settle(); this.u.fill(0); this.puff(160); return this; }
  // 반죽이 들어갈 수 없는 단단한 것: d(x, y) > 0 이면 빈자리
  solid(d) { this.wall = new Float32Array(this.n); for (let i = 0; i < this.n; i++) this.wall[i] = d(this.X(i), this.Y(i)); return this; }
  at(x, y, F = this.f) { const a = (x - this.x0) / this.h, b = (y - this.y0) / this.h; if (a < 0 || b < 0 || a >= this.nx - 1 || b >= this.ny - 1) return F === this.f ? -BIG : 0; const i = a | 0, j = b | 0, p = a - i, q = b - j, o = j * this.nx + i; return (F[o] * (1 - p) + F[o + 1] * p) * (1 - q) + (F[o + this.nx] * (1 - p) + F[o + this.nx + 1] * p) * q; }
  area() { const { f, h } = this; let s = 0; for (let i = 0; i < this.n; i++) { const v = f[i] / h + .5; s += v <= 0 ? 0 : v >= 1 ? 1 : v; } return s * h * h; }
  // 손가락이 a에서 b로: 손가락 둘레의 반죽이 함께 끌려간다. push = 빈자리에서 밀 때: 비어 있던 곳은 그대로 비어 있어서 구멍이 넓어진다
  pull(ax, ay, bx, by, r = 1, push = false) {
    const was = push ? (this.wk ??= new Float32Array(this.n)) : null; if (push) was.set(this.f);
    const L = hypot(bx - ax, by - ay), n = max(1, ceil(L / (r * .3))), dx = (bx - ax) / n, dy = (by - ay) / n, { f, t, nx, ny, h } = this;
    for (let s = 1; s <= n; s++) {
      const cx = ax + dx * s, cy = ay + dy * s, i0 = max(1, floor((cx - r - this.x0) / h)), i1 = min(nx - 2, ceil((cx + r - this.x0) / h)), j0 = max(1, floor((cy - r - this.y0) / h)), j1 = min(ny - 2, ceil((cy + r - this.y0) / h));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = this.x0 + i * h, y = this.y0 + j * h, q = ((x - cx) ** 2 + (y - cy) ** 2) / (r * r), o = j * nx + i; if (q >= 1) { t[o] = f[o]; continue; } const e = min(1, (1 - q) / .72), w = e * e * (3 - 2 * e); t[o] = this.at(x - dx * w, y - dy * w); }
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f[j * nx + i] = t[j * nx + i];
      // 손이 닿은 자리는 매끈해진다
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const o = j * nx + i, q = ((this.x0 + i * h - cx) ** 2 + (this.y0 + j * h - cy) ** 2) / (r * r); if (q < 1) f[o] += (t[o - 1] + t[o + 1] + t[o - nx] + t[o + nx] - 4 * t[o]) * .07 * (1 - q); }
    }
    if (push) for (let i = 0; i < this.n; i++) if (was[i] <= 0 && f[i] > was[i]) f[i] = was[i];
  }
  poke(x, y, r = .5) { const { f } = this; for (let i = 0; i < this.n; i++) { const d = hypot(this.X(i) - x, this.Y(i) - y) - r; if (d < f[i]) f[i] = d; } }
  // 모양을 고른다: 단단한 것 피하기 → 떨어진 조각 거두기 → 양 맞추기 → 거리 다시 재기
  settle() {
    const { f, t, w, n, nx, ny, h, lab, q, wall } = this; if (wall) for (let i = 0; i < n; i++) if (wall[i] < f[i]) f[i] = wall[i];
    for (let i = 0; i < nx; i++) f[i] = f[n - 1 - i] = -BIG; for (let j = 0; j < ny; j++) f[j * nx] = f[j * nx + nx - 1] = -BIG;
    lab.fill(0); const flood = (s, v, inside) => { let a = 0, b = 1; q[0] = s; lab[s] = v; while (a < b) { const i = q[a++]; for (const k of [i - 1, i + 1, i - nx, i + nx]) if (k >= 0 && k < n && !lab[k] && f[k] > 0 === inside) { lab[k] = v; q[b++] = k; } } return b; };
    // 가장 큰 덩어리만 남긴다
    let best = 0, bi = -1; const L = []; for (let i = 0; i < n; i++) if (f[i] > 0 && !lab[i]) { const c = flood(i, 2, true); L.push([i, c]); if (c > best) { best = c; bi = i; } } this.torn = L.length > 1 && L.reduce((s, a) => s + a[1], 0) - best > 6 ? 1 : 0;
    if (L.length > 1) { for (const [s] of L) if (s !== bi) { let a = 0, b = 1; q[0] = s; lab[s] = 0; while (a < b) { const i = q[a++]; f[i] = -h * .5; for (const k of [i - 1, i + 1, i - nx, i + nx]) if (lab[k] === 2 && f[k] > 0) { lab[k] = 0; q[b++] = k; } } } }
    // 바깥과 이어지지 않은 빈자리 = 구멍
    flood(0, 1, false); this.holes = []; for (let i = 0; i < n; i++) if (f[i] <= 0 && !lab[i]) { const c = flood(i, 3, false); let x = 0, y = 0, r = 0; for (let k = 0; k < c; k++) { x += this.X(q[k]); y += this.Y(q[k]); } x /= c; y /= c; for (let k = 0; k < c; k++) r = max(r, -f[q[k]]); if (c > 3) this.holes.push({ x, y, a: c * h * h, r }); else for (let k = 0; k < c; k++) f[q[k]] = h * .5; }
    this.ruler();
    // 겉이 살짝 당겨져서 뾰족한 끝과 들쭉날쭉한 자국이 둥글어진다
    t.set(f); for (let j = 2; j < ny - 2; j++) for (let i = 2; i < nx - 2; i++) { const o = j * nx + i; if (abs(t[o]) < h * 2.2) { const c = t[o - 1] + t[o + 1] + t[o - nx] + t[o + nx] - 4 * t[o]; f[o] += c * (c < 0 ? .1 : .012); } }
    // 두툼한 곳에서 덜어 오고, 두툼한 곳부터 부푼다. 구멍은 그대로 둔다
    for (let i = 0; i < n; i++) t[i] = f[i] > 0 ? f[i] : 0; const R = max(2, Math.round(.42 / h)); for (let p = 0; p < 2; p++) { box(t, w, nx, ny, R, 1, nx); box(w, t, ny, nx, R, nx, 1); } let m = 1e-6; for (let i = 0; i < n; i++) m = max(m, t[i]);
    for (let i = 0; i < n; i++) w[i] = .06 + (t[i] / m) ** 1.5; if (this.holes.length) for (let j = 3; j < ny - 3; j++) for (let i = 3; i < nx - 3; i++) { const o = j * nx + i; if (lab[o] === 3) for (let b = -3; b < 4; b++) for (let a = -3; a < 4; a++) w[o + b * nx + a] = 0; }
    for (let p = 0; p < 4; p++) { const d = this.A - this.area(); if (abs(d) < .004) break; let s = 0; for (let i = 0; i < n; i++) if (abs(f[i]) < h * .5) s += w[i]; if (s < 1e-3) break; const c = max(-h * .9, min(h * .9, d / (s * h))); for (let i = 0; i < n; i++) if (f[i] > -h * 4) f[i] += c * w[i]; if (wall) for (let i = 0; i < n; i++) if (wall[i] < f[i]) f[i] = wall[i]; }
  }
  // 가장자리까지의 거리를 다시 잰다
  ruler() {
    const { f, t, nx, ny, n, h } = this;
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = j * nx + i, v = f[o], s = v > 0; let a = BIG, b = BIG; const g = k => { const z = f[k]; return z > 0 !== s ? max(1e-4, h * abs(v) / (abs(v) + abs(z) + 1e-9)) : BIG; }; a = min(g(o - 1), g(o + 1)); b = min(g(o - nx), g(o + nx)); t[o] = a < BIG || b < BIG ? max(1e-4, a < BIG && b < BIG ? a * b / sqrt(a * a + b * b) : min(a, b)) : BIG; }
    for (let i = 0; i < nx; i++) t[i] = t[n - 1 - i] = BIG; for (let j = 0; j < ny; j++) t[j * nx] = t[j * nx + nx - 1] = BIG;
    const near = this.lk ??= new Uint8Array(n); for (let i = 0; i < n; i++) near[i] = t[i] < BIG ? 1 : 0;
    for (let p = 0; p < 4; p++) { const di = p & 1 ? -1 : 1, dj = p & 2 ? -1 : 1; for (let j = dj > 0 ? 1 : ny - 2; j > 0 && j < ny - 1; j += dj) for (let i = di > 0 ? 1 : nx - 2; i > 0 && i < nx - 1; i += di) { const o = j * nx + i; if (near[o]) continue; const a = min(t[o - 1], t[o + 1]), b = min(t[o - nx], t[o + nx]), d = abs(a - b) >= h ? min(a, b) + h : (a + b + sqrt(2 * h * h - (a - b) * (a - b))) / 2; if (d < t[o]) t[o] = d; } }
    for (let i = 0; i < n; i++) f[i] = f[i] > 0 ? t[i] : -t[i];
  }
  // 부풀리기: 같은 힘으로 밀어 올린 비눗막의 모양
  puff(k = 10) {
    const { f, u, nx, ny, h } = this, H2 = h * h; for (let p = 0; p < k; p++) for (let j = 1; j < ny - 1; j++) { for (let i = 1, o = j * nx + 1; i < nx - 1; i++, o++) { const v = f[o]; if (v <= 0) { u[o] = 0; continue; } const L = f[o - 1], R = f[o + 1], D = f[o - nx], U = f[o + nx], a = L > 0 ? 1 : max(.12, v / (v - L)), b = R > 0 ? 1 : max(.12, v / (v - R)), c = D > 0 ? 1 : max(.12, v / (v - D)), d = U > 0 ? 1 : max(.12, v / (v - U)), A = 2 / (a + b), B = 2 / (c + d), num = A * ((L > 0 ? u[o - 1] / a : 0) + (R > 0 ? u[o + 1] / b : 0)) + B * ((D > 0 ? u[o - nx] / c : 0) + (U > 0 ? u[o + nx] / d : 0)) + H2, den = A * (1 / a + 1 / b) + B * (1 / c + 1 / d); u[o] += (num / den - u[o]) * 1.55; if (u[o] < 0) u[o] = 0; } }
  }

  /* ---------- 모양 재기 ---------- */
  // 칸마다 가장 높은 곳과 낮은 곳: [{ x, lo, hi }]
  columns() { const { f, nx, ny, h } = this, C = []; for (let i = 1; i < nx - 1; i++) { let lo = null, hi = null; for (let j = 1; j < ny; j++) { const a = f[(j - 1) * nx + i], b = f[j * nx + i]; if (a <= 0 && b > 0 && lo === null) lo = this.y0 + (j - 1 + a / (a - b)) * h; if (a > 0 && b <= 0) hi = this.y0 + (j - 1 + a / (a - b)) * h; } if (lo !== null) C.push({ x: this.x0 + i * h, lo, hi }); } return C; }
  box() { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < this.n; i++) if (this.f[i] > 0) { const x = this.X(i), y = this.Y(i), v = min(this.f[i], this.h); a = min(a, x - v); b = max(b, x + v); c = min(c, y - v); d = max(d, y + v); } return { x0: a, x1: b, y0: c, y1: d, w: b - a, h: d - c }; }
  mid() { let x = 0, y = 0, s = 0; for (let i = 0; i < this.n; i++) if (this.f[i] > 0) { x += this.X(i); y += this.Y(i); s++; } return { x: x / s, y: y / s }; }
  // 가장 통통한 곳: 얼굴이 생길 자리
  fat() { let m = 0, k = 0; for (let i = 0; i < this.n; i++) { const v = this.f[i] + this.Y(i) * .04; if (this.f[i] > 0 && v > m || !k && this.f[i] > 0) { m = v; k = i; } } return { x: this.X(k), y: this.Y(k), r: this.f[k], z: sqrt(this.u[k]) }; }
  // 다른 모양과 얼마나 겹치나 (0..1)
  like(d) { let a = 0, b = 0; for (let i = 0; i < this.n; i++) { const p = this.f[i] > 0, q = d(this.X(i), this.Y(i)) > 0; if (p || q) b++; if (p && q) a++; } return a / b; }
  // 테두리 고리들: 바깥은 시계 반대 방향, 구멍은 시계 방향
  loops() {
    const { f, nx, ny, h } = this, E = new Map(), P = new Map(), pt = (a, b) => { const k = a < b ? a * 2 + (b - a === 1 ? 0 : 1) : b * 2 + (a - b === 1 ? 0 : 1); if (!P.has(k)) { const t = f[a] / (f[a] - f[b]); P.set(k, [this.X(a) + (this.X(b) - this.X(a)) * t, this.Y(a) + (this.Y(b) - this.Y(a)) * t]); } return k; };
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const o = j * nx + i, c = [o, o + 1, o + nx + 1, o + nx], s = c.map(k => f[k] > 0); if (s.every(v => v === s[0])) continue; const out = [], inn = []; for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4]; if (s[k] && !s[(k + 1) % 4]) out.push(pt(a, b)); if (!s[k] && s[(k + 1) % 4]) inn.push(pt(a, b)); } if (out.length === 1) E.set(out[0], inn[0]); else { const cen = (f[c[0]] + f[c[1]] + f[c[2]] + f[c[3]]) > 0; const at = s[0] ? 0 : 1, K = [0, 1, 2, 3].map(k => pt(c[(at + k) % 4], c[(at + k + 1) % 4])); if (cen) { E.set(K[0], K[1]); E.set(K[2], K[3]); } else { E.set(K[0], K[3]); E.set(K[2], K[1]); } } }
    const out = []; while (E.size) { const s = E.keys().next().value, L = []; let k = s; while (E.has(k)) { L.push(P.get(k)); const n = E.get(k); E.delete(k); k = n; } if (L.length > 5) out.push(L); } const ar = L => { let s = 0; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }; return out.map(L => ({ L, a: ar(L) })).sort((a, b) => abs(b.a) - abs(a.a));
  }
}
// 한 줄씩 평균 내기 (번짐)
function box(A, B, n, m, r, a, b) { const k = 1 / (2 * r + 1); for (let j = 0; j < m; j++) { let s = 0; const o = j * b; for (let i = -r; i <= r; i++) s += A[o + max(0, min(n - 1, i)) * a]; for (let i = 0; i < n; i++) { B[o + i * a] = s * k; s += A[o + min(n - 1, i + r + 1) * a] - A[o + max(0, i - r) * a]; } } }
export function hull(P) { const Q = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = L => { const H = []; for (const p of L) { while (H.length > 1 && cr(H.at(-2), H.at(-1), p) <= 0) H.pop(); H.push(p); } H.pop(); return H; }; return [...half(Q), ...half(Q.reverse())]; }

/* ---------- 거리 함수 조각: 빵의 본보기를 만든다 ---------- */
export const ball = (x, y, r) => (a, b) => r - hypot(a - x, b - y), bar = (x0, y0, x1, y1, r, r1 = r) => { const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1; return (a, b) => { const t = max(0, min(1, ((a - x0) * dx + (b - y0) * dy) / L)); return r + (r1 - r) * t - hypot(a - x0 - dx * t, b - y0 - dy * t); }; }, any = (...F) => (a, b) => { let m = -BIG; for (const f of F) m = max(m, f(a, b)); return m; }, less = (F, G) => (a, b) => min(F(a, b), -G(a, b)), path = (P, r) => any(...P.slice(1).map((p, i) => bar(P[i][0], P[i][1], p[0], p[1], P[i][2] || r, p[2] || r)));
export const poly = P => (x, y) => { let d = 1e9, s = -1; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, ay] = P[i], [bx, by] = P[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, t = max(0, min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1))); d = min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2); if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) s = -s; } return s * sqrt(d); };
// 넓이가 a가 되도록 고르게 살찌우거나 깎는다
export function sized(F, D, a) { let lo = -1.2, hi = 1.2; for (let k = 0; k < 14; k++) { const c = (lo + hi) / 2; let s = 0; for (let i = 0; i < D.n; i += 2) { const x = D.X(i), y = D.Y(i), v = min(F(x, y) + c, D.wall ? D.wall[i] : BIG) / D.h + .5; s += v <= 0 ? 0 : v >= 1 ? 1 : v; } s * D.h * D.h * 2 > a ? hi = c : lo = c; } const c = (lo + hi) / 2; return (x, y) => F(x, y) + c; }

/* ---------- 부푼 모양을 입체로 ---------- */
export const BU = { uGlow: { value: 0 } };
// 반죽과 빵의 재질. bake 0 = 뽀얀 반죽, 1 = 노릇노릇, 1.6 = 거뭇거뭇
export function breadMat(col = '#fff1d6') {
  const U = { uBake: { value: 0 }, uTint: { value: new THREE.Color(col) }, uHot: { value: 0 }, uGold: { value: 0 } }, m = new THREE.MeshPhongMaterial({ color: '#ffffff', specular: '#6b563f', shininess: 34 }); m.userData = U;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U); sh.vertexShader = 'attribute float aE;varying float vE;varying vec3 vP;varying vec3 vN2;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=aE;vP=position;vN2=normal;');
    sh.fragmentShader = `varying float vE;varying vec3 vP;varying vec3 vN2;uniform float uBake,uHot,uGold;uniform vec3 uTint;
      float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float n=vn(vP.xy*2.3)*.6+vn(vP.xy*6.1)*.4, fine=vn(vP.xy*19.), up=clamp(vN2.z,0.,1.), rim=1.-up, top=clamp(vN2.y*.5+.5,0.,1.);
        vec3 raw=uTint*mix(vec3(.93,.9,.96),vec3(1.04),smoothstep(-.4,.9,vN2.y+vN2.z*.5)); raw*=.985+.03*fine;
        float g=dot(uTint,vec3(.3,.55,.15)); vec3 crust=mix(uTint*vec3(1.,.9,.74),vec3(.9,.5,.14)*(.45+.6*g),.68), pale=mix(uTint,vec3(.98,.76,.42),.46), dark=vec3(.74,.36,.1)*(.5+.55*g);
        float t=smoothstep(.0,.34,vE+(n-.5)*.07)*(.62+.5*top);
        vec3 b=mix(pale,crust,clamp(t*1.15,0.,1.)); b=mix(b,dark,smoothstep(.62,1.1,t+(n-.5)*.22)*.42); b*=.98+.04*fine; b=mix(b,vec3(.33,.19,.12)*(.8+.4*n),smoothstep(1.05,1.75,uBake+(n-.5)*.35)*.86);
        diffuseColor.rgb=mix(raw,b,smoothstep(0.,1.,min(uBake,1.)));
        diffuseColor.rgb+=uHot*vec3(1.,.42,.08)*(.16+.3*rim)+uGold*vec3(1.,.8,.3)*.3*pow(rim,1.5); }`).replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*vec3(1.,.72,.5)*pow(1.-clamp(normal.z,0.,1.),2.6)*.3;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'bread'; return m;
}
export class Loaf {
  constructor(D, mat) { this.D = D; const N = this.max = 9000, g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(N * 3); this.m = new Float32Array(N * 3); this.e = new Float32Array(N); this.i = new Uint16Array(N * 6); const a = (v, n) => { const q = new THREE.BufferAttribute(v, n); q.setUsage(THREE.DynamicDrawUsage); return q; }; g.setAttribute('position', a(this.p, 3)); g.setAttribute('normal', a(this.m, 3)); g.setAttribute('aE', a(this.e, 1)); g.setIndex(a(this.i, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(D.x0 + D.nx * D.h / 2, D.y0 + D.ny * D.h / 2, 0), hypot(D.nx, D.ny) * D.h / 2); this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.userData.own = true; this.map = new Int32Array(D.n * 3); }
  // k = 앞으로 부푼 정도, b = 뒤쪽
  draw(k = 1.5, b = .8) {
    const { D, p, m, e, i: I, map } = this, { f, u, nx, ny, h } = D; let v = 0, c = 0; map.fill(-1); const N = this.max - 4, len = (x, y, z) => { const l = hypot(x, y, z) || 1; m[v * 3] = x / l; m[v * 3 + 1] = y / l; m[v * 3 + 2] = z / l; };
    const side = (s, K) => {
      const node = o => { const q = o * 3; if (map[q] >= 0) return map[q]; const z = sqrt(max(0, u[o])), G = (a, b) => { const A = f[a] > 0 ? u[a] : -u[o] * min(4, max(0, -f[a] / f[o])), B = f[b] > 0 ? u[b] : -u[o] * min(4, max(0, -f[b] / f[o])); return (B - A) / (2 * h); }; p[v * 3] = D.X(o); p[v * 3 + 1] = D.Y(o); p[v * 3 + 2] = s * K * z; len(-K * G(o - 1, o + 1), -K * G(o - nx, o + nx), s * 2 * z + s * .02); e[v] = f[o]; return map[q] = v++; };
      const edge = (a, b2) => { const lo = min(a, b2), q = lo * 3 + (abs(a - b2) === 1 ? 1 : 2); if (map[q] >= 0) return map[q]; const t = f[a] / (f[a] - f[b2]), x = D.X(a) + (D.X(b2) - D.X(a)) * t, y = D.Y(a) + (D.Y(b2) - D.Y(a)) * t; p[v * 3] = x; p[v * 3 + 1] = y; p[v * 3 + 2] = 0; const r = h * .8; len(D.at(x - r, y) - D.at(x + r, y), D.at(x, y - r) - D.at(x, y + r), 0); e[v] = 0; return map[q] = v++; };
      for (let j = 1; j < ny - 2 && v < N; j++) for (let i = 1; i < nx - 2; i++) { const o = j * nx + i, C = [o, o + 1, o + nx + 1, o + nx], S = [f[C[0]] > 0, f[C[1]] > 0, f[C[2]] > 0, f[C[3]] > 0]; const n = S[0] + S[1] + S[2] + S[3]; if (!n || v >= N) continue; const V = []; for (let q = 0; q < 4; q++) { const a = C[q], z = C[(q + 1) % 4]; if (S[q]) V.push(node(a)); if (S[q] !== S[(q + 1) % 4]) V.push(S[q] ? edge(a, z) : edge(z, a)); } for (let q = 1; q < V.length - 1; q++) { I[c++] = V[0]; if (s > 0) { I[c++] = V[q]; I[c++] = V[q + 1]; } else { I[c++] = V[q + 1]; I[c++] = V[q]; } } }
    };
    side(1, k); if (b > 0) { for (let o = 0; o < D.n; o++) map[o * 3] = -1; side(-1, b); }
    this.v = v; this.g.setDrawRange(0, c); for (const q of ['position', 'normal', 'aE']) this.g.attributes[q].needsUpdate = true; this.g.index.needsUpdate = true;
  }
}
