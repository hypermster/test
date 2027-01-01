// 팝업 그림책의 종이: 모양대로 오려 흰 테두리를 남긴 두꺼운 종이 조각과, 그 위에 색종이를 겹쳐 붙인 그림. 한 쪽의 그림은 모두 종이 한 장(캔버스)에 모아 그린다
import { THREE } from './kit.js';
const { sin, cos, PI, max, min, hypot, abs } = Math, TAU = PI * 2;
export const INK = '#4a2f3c';

/* ---------- 오리는 선 (점 목록, y가 위) ---------- */
export const smooth = (P, n = 7) => { const o = [], L = P.length; for (let i = 0; i < L; i++) { const a = P[(i + L - 1) % L], b = P[i], c = P[(i + 1) % L], d = P[(i + 2) % L]; for (let k = 0; k < n; k++) { const t = k / n, u = t * t, v = u * t; o.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * v))); } } return o; };
export const box = (w, h, r = .14, x = 0, y = 0) => { const o = []; r = min(r, w / 2, h / 2); for (const [cx, cy, a] of [[x + w / 2 - r, y + r, -PI / 2], [x + w / 2 - r, y + h - r, 0], [x - w / 2 + r, y + h - r, PI / 2], [x - w / 2 + r, y + r, PI]]) for (let k = 0; k <= 5; k++) o.push([cx + cos(a + k / 5 * PI / 2) * r, cy + sin(a + k / 5 * PI / 2) * r]); return o; };
export const oval = (rx, ry = rx, x = 0, y = 0, n = 40) => Array.from({ length: n }, (_, k) => [x + cos(k / n * TAU) * rx, y + sin(k / n * TAU) * ry]);
// 몽글몽글한 테두리: 구름, 수풀, 나뭇잎 뭉치. flat이면 아래가 평평하다
export const puffy = (w, h, n = 7, x = 0, y = 0, flat = true, amp = .13) => Array.from({ length: n * 8 }, (_, k) => { const a = k / (n * 8) * TAU, r = 1 - amp + amp * 1.6 * abs(sin(a * n / 2 + .35)); const py = sin(a) * h / 2 * r + h / 2; return [x + cos(a) * w / 2 * r, y + (flat ? max(h * .12, py) - h * .12 : py)]; });
export const starry = (r, q = .5, n = 5, x = 0, y = 0) => smooth(Array.from({ length: n * 2 }, (_, k) => { const a = PI / 2 + k / n * PI, d = k % 2 ? r * q : r; return [x + cos(a) * d, y + sin(a) * d]; }), 4);
export const petal = (r, n = 6, q = .72, x = 0, y = 0) => Array.from({ length: n * 10 }, (_, k) => { const a = k / (n * 10) * TAU, d = r * (q + (1 - q) * abs(cos(a * n / 2)) ** .7); return [x + cos(a) * d, y + sin(a) * d]; });
export const ridge = (w, hs, y0 = 0) => { const n = hs.length - 1, top = []; for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) { const t = k / 8, s = t * t * (3 - 2 * t); top.push([-w / 2 + (i + t) / n * w, y0 + hs[i] + (hs[i + 1] - hs[i]) * s]); } return [[-w / 2, y0], ...top, [w / 2, y0 + hs[n]], [w / 2, y0]].reverse(); };
export const waves = (w, h, n = 6, a = .12) => { const o = [[-w / 2, 0]]; for (let k = 0; k <= n * 8; k++) o.push([-w / 2 + k / (n * 8) * w, h - a + a * abs(cos(k / 8 * PI)) ** .8 * 1.6]); return [...o, [w / 2, 0]].reverse(); };
export const treePts = (w, h, trunk = .26, th = .55) => { const C = puffy(w, h - th * .7, 8, 0, th * .7, false, .1), i = C.reduce((a, p, k) => p[1] < C[a][1] ? k : a, 0), o = [...C.slice(i + 1), ...C.slice(0, i)].filter(p => p[1] > th || abs(p[0]) > trunk); return [[trunk / 2, 0], [trunk / 2, th * .8], ...o.filter(p => !(abs(p[0]) < trunk * .6 && p[1] < h * .4)), [-trunk / 2, th * .8], [-trunk / 2 - .06, 0]]; };
export const shift = (P, x, y, s = 1) => P.map(p => [p[0] * s + x, p[1] * s + y]);
export const path = P => { const p = new Path2D(); P.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };

/* ---------- 색종이 붙이기 ---------- */
let K = 128;
export const lay = (g, P, col, sh = 1) => { g.save(); if (sh) { g.shadowColor = 'rgba(78,40,66,.34)'; g.shadowBlur = K * .07 * sh; g.shadowOffsetY = K * .03 * sh; } g.fillStyle = col; g.fill(path(P)); g.restore(); };
const inside = (g, P, f) => { g.save(); g.clip(path(P)); f(); g.restore(); };
// 무늬 색종이: dot 물방울, line 줄, check 체크, flower 꽃
export const print = (g, P, col, kind, ink, s = .3, sh = 1) => {
  lay(g, P, col, sh); const X = P.map(p => p[0]), Y = P.map(p => p[1]), x0 = min(...X), x1 = max(...X), y0 = min(...Y), y1 = max(...Y);
  inside(g, P, () => { g.fillStyle = g.strokeStyle = ink; if (kind === 'line') { g.lineWidth = s * .34; g.beginPath(); for (let x = x0 - (y1 - y0); x < x1; x += s) { g.moveTo(x, y0); g.lineTo(x + (y1 - y0) * .6, y1); } g.stroke(); } else if (kind === 'check') { g.globalAlpha = .5; for (let x = x0; x < x1; x += s * 2) g.fillRect(x, y0, s, y1 - y0); for (let y = y0; y < y1; y += s * 2) g.fillRect(x0, y, x1 - x0, s); } else { let r = 0; for (let y = y0; y < y1 + s; y += s * .86, r++) for (let x = x0 + (r % 2) * s / 2; x < x1 + s; x += s) { if (kind === 'flower') { for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + cos(k * 1.257) * s * .13, y + sin(k * 1.257) * s * .13, s * .1, 0, 7); g.fill(); } } else { g.beginPath(); g.arc(x, y, s * .16, 0, 7); g.fill(); } } } });
};
export const dot = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export const arc = (g, x, y, r, a, b, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
export const line = (g, P, w, col, dash) => { g.save(); g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; if (dash) g.setLineDash(dash); g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.restore(); };
// 얼굴: happy, sleep, wow, grump
export function face(g, x, y, s, mood = 'happy', cheek = '#ff9db0') {
  for (const k of [-1, 1]) { dot(g, x + k * s * .5, y - s * .16, s * .17, cheek); if (mood === 'sleep') arc(g, x + k * s * .32, y + s * .1, s * .12, PI, TAU, s * .07, INK); else { g.fillStyle = INK; g.beginPath(); g.ellipse(x + k * s * .3, y + s * .1, s * .1, s * .135, 0, 0, 7); g.fill(); dot(g, x + k * s * .3 + s * .035, y + s * .15, s * .04, '#fff'); } if (mood === 'grump') line(g, [[x + k * s * .16, y + s * .26], [x + k * s * .42, y + s * .36]], s * .07, INK); }
  if (mood === 'wow') dot(g, x, y - s * .2, s * .1, INK); else if (mood === 'grump') arc(g, x, y - s * .32, s * .13, .5, PI - .5, s * .06, INK); else arc(g, x, y - s * .06, s * .13, PI + .4, TAU - .4, s * .06, INK);
}

/* ---------- 종이 한 장에 모아 그리고 오리기 ---------- */
let grain = null; const noise = () => { if (grain) return grain; const c = document.createElement('canvas'), n = c.width = c.height = 256, g = c.getContext('2d'), d = g.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = 247 + Math.random() * 8 - (Math.random() < .012 ? 16 : 0); d.data[i * 4] = v; d.data[i * 4 + 1] = v - 1; d.data[i * 4 + 2] = v - 2; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); return grain = c; };
export class Sheet {
  constructor(px = 2048, k = 128) {
    const c = this.cv = document.createElement('canvas'); c.width = c.height = this.px = px; this.k = k; this.g = c.getContext('2d'); this.g.fillStyle = '#fffdf8'; this.g.fillRect(0, 0, px, px); this.rows = [{ x: 0, y: 10, w: px, h: px - 10 }];
    const t = this.tex = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.mat = new THREE.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .25 }); this.clear = null; this.used = [];
  }
  /* 빈 네모들 가운데 가장 꼭 맞는 자리에 넣고, 겹친 빈 네모는 잘게 나눈다 */
  room(w, h) {
    w = Math.ceil(w); h = Math.ceil(h); let b = null, bs = 1e9; for (const f of this.rows) if (f.w >= w && f.h >= h) { const s = min(f.w - w, f.h - h); if (s < bs) { bs = s; b = f; } } if (!b) return null; const x = b.x, y = b.y, N = [];
    for (const f of this.rows) { if (x >= f.x + f.w || x + w <= f.x || y >= f.y + f.h || y + h <= f.y) { N.push(f); continue; } if (x > f.x) N.push({ x: f.x, y: f.y, w: x - f.x, h: f.h }); if (x + w < f.x + f.w) N.push({ x: x + w, y: f.y, w: f.x + f.w - x - w, h: f.h }); if (y > f.y) N.push({ x: f.x, y: f.y, w: f.w, h: y - f.y }); if (y + h < f.y + f.h) N.push({ x: f.x, y: y + h, w: f.w, h: f.y + f.h - y - h }); }
    this.rows = N.filter((f, i) => f.w > 9 && f.h > 9 && !N.some((q, j) => j !== i && q.x <= f.x && q.y <= f.y && q.x + q.w >= f.x + f.w && q.y + q.h >= f.y + f.h && (j < i || q.w > f.w || q.h > f.h))); return [x, y];
  }
  /** P대로 오린 종이. paint(g)는 같은 좌표에 그림을 그린다. o: d 두께, edge 흰 테두리, holes 구멍, flat 눕힌 종이, see 비치는 종이, k 그림의 촘촘함 */
  card(P, paint, o = {}) {
    const X = P.map(p => p[0]), Y = P.map(p => p[1]), pad = .05, x0 = min(...X) - pad, x1 = max(...X) + pad, y0 = min(...Y) - pad, y1 = max(...Y) + pad; let k = (o.k || 1) * this.k, at = null; while (!(at = this.room((x1 - x0) * k + 2, (y1 - y0) * k + 2)) && k > 24) k *= .85; if (!at) { at = [0, 0]; this.over = true; }
    const g = this.g, px = this.px; K = k; g.save(); g.beginPath(); g.rect(at[0], at[1], (x1 - x0) * k + 2, (y1 - y0) * k + 2); g.clip(); g.setTransform(k, 0, 0, -k, at[0] + 1 - x0 * k, at[1] + 1 + y1 * k); const T = path(P); g.save(); g.clip(T); paint?.(g); g.restore(); const e = o.edge ?? .055; if (e) { g.lineJoin = 'round'; g.strokeStyle = o.rim || '#fffdf8'; g.lineWidth = e * 2; g.stroke(T); for (const h of o.holes || []) g.stroke(path(h)); } g.restore(); this.tex.needsUpdate = true;
    const s = new THREE.Shape(P.map(p => new THREE.Vector2(...p))); for (const h of o.holes || []) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))));
    const d = o.d ?? .05, G = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 1 }), A = G.attributes.position, N = G.attributes.normal, U = G.attributes.uv; for (let i = 0; i < A.count; i++) if (N.getZ(i) > .5) U.setXY(i, (at[0] + 1 + (A.getX(i) - x0) * k) / px, 1 - (at[1] + 1 + (y1 - A.getY(i)) * k) / px); else U.setXY(i, 4 / px, 1 - 4 / px);
    G.clearGroups(); G.translate(0, 0, -d); if (o.flat) G.rotateX(-PI / 2); const m = new THREE.Mesh(G, o.see ? this.clear ??= new THREE.MeshLambertMaterial({ map: this.tex, emissive: '#ffffff', emissiveMap: this.tex, emissiveIntensity: .17, transparent: true, opacity: .62, depthWrite: false }) : this.mat); m.castShadow = !o.see && !o.quiet; m.receiveShadow = true; m.userData.geo = true; if (o.later) m.userData.again = f => { K = k; g.save(); g.setTransform(k, 0, 0, -k, at[0] + 1 - x0 * k, at[1] + 1 + y1 * k); g.clip(T); f(g); g.restore(); this.tex.needsUpdate = true; }; return m;
  }
  done() { const g = this.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(noise(), 'repeat'); g.fillRect(0, 0, this.px, this.px); g.restore(); this.tex.needsUpdate = true; }
  free() { this.tex.dispose(); this.mat.dispose(); this.clear?.dispose(); this.cv.width = this.cv.height = 1; }
}

/* ---------- 책의 빛깔 ---------- */
export const LOOKS = {
  forest: { sky: '#bfe6d6', desk: '#e9c79a', top: '#c9efe4', low: '#fff3cd', land: '#a9d98a', land2: '#8bc97a', deep: '#5fae7a', pop: '#ff8f7a', pat: 'dot' },
  garden: { sky: '#ffd6df', desk: '#eec4a4', top: '#ffe0ea', low: '#fff6dc', land: '#b9e29a', land2: '#9bd48d', deep: '#6dbb86', pop: '#ff8fb8', pat: 'flower' },
  sea: { sky: '#a9dcf0', desk: '#e6c89e', top: '#c4ecf8', low: '#fdf3d6', land: '#ffe3a3', land2: '#f7cf86', deep: '#58b4d8', pop: '#ff9a62', pat: 'line' },
  castle: { sky: '#c3b4ee', desk: '#d9b49a', top: '#8f83d8', low: '#ffd2d6', land: '#cdbdf2', land2: '#b7a3ea', deep: '#8069c9', pop: '#ffc247', pat: 'check' },
  snow: { sky: '#bcd4f4', desk: '#d8bfa8', top: '#7f9fe0', low: '#e8f4ff', land: '#dcebfd', land2: '#c9def8', deep: '#8fb4e4', pop: '#ff7f9d', pat: 'dot' },
  party: { sky: '#ffcfd9', desk: '#eec4a4', top: '#ffb3c8', low: '#fff0c9', land: '#ffe1a6', land2: '#ffd07e', deep: '#f58fae', pop: '#7fc8f0', pat: 'dot' },
};
const grad = (g, y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };

/* ---------- 뒤쪽 큰 그림 (너비 W, 높이 H) ---------- */
export function backdrop(g, kind, W, H, R) {
  const C = LOOKS[kind]; g.fillStyle = grad(g, H, 0, C.top, C.low); g.fillRect(-W / 2 - 1, -1, W + 2, H + 2);
  const cloud = (x, y, w, col = '#ffffff') => lay(g, puffy(w, w * .5, 6, x, y), col, 1.2), hill = (hs, col, ink, kind2 = C.pat, s = .32) => print(g, ridge(W + .4, hs), col, kind2, ink, s, 1.6);
  if (kind === 'forest') {
    g.save(); g.globalAlpha = .55; for (let k = 0; k < 12; k++) { g.save(); g.translate(-2.1, 6.5); g.rotate(k / 12 * TAU); lay(g, [[-.14, 1.2], [.14, 1.2], [.3, 7], [-.3, 7]], '#fff8d8', 0); g.restore(); } g.restore(); lay(g, petal(1.02, 14, .86, -2.1, 6.5), '#ffb84d'); lay(g, oval(.8, .8, -2.1, 6.5), '#ffd76a'); face(g, -2.1, 6.5, .8);
    cloud(2.7, 7, 1.5); cloud(-.3, 5.6, 1.2, '#fffaf0'); cloud(3.1, 4.7, 1.3, '#fffaf0'); hill([3.4, 4.3, 3.5, 4.6, 3.8], '#cfe9b6', '#c0dfa4'); hill([2.5, 2.9, 3.6, 2.7, 3.3], '#b2dc98', '#a2d187', 'line', .3); for (let k = 0; k < 9; k++) { const x = -3.5 + k * .88 + R() * .2, h = 1.5 + R() * .9; lay(g, shift(treePts(.95, h, .16, .5), x, 2.1 + R() * .5), ['#8ccb86', '#7abf80', '#a3d58d'][k % 3]); } hill([1.6, 2.1, 1.7, 2.3, 1.9], '#8fce85', '#82c279', 'dot', .3);
  } else if (kind === 'garden') {
    ['#ff9db0', '#ffc387', '#ffe58f', '#a9dfa0', '#9fd4f2', '#c3b1f2'].forEach((q, k) => arc(g, .2, 2.4, 4.15 - k * .3, 0, PI, .3, q)); cloud(-3, 2.7, 1.9); cloud(3.2, 2.6, 2.1); cloud(-1.9, 7, 1.4); cloud(2.4, 7.1, 1.2); hill([2.6, 3.1, 2.5, 3.2, 2.8], '#cdebb0', '#bfe2a0', 'flower', .42);
    for (let k = 0; k < 8; k++) { const x = -3.3 + k * .95, y = 2.2 + R() * .5; line(g, [[x, 1.6], [x, y]], .07, '#79bf7f'); lay(g, petal(.32, 6, .6, x, y), ['#ff9fc4', '#ffd25e', '#ffffff', '#b89af0'][k % 4]); dot(g, x, y, .1, '#ffb03a'); } hill([1.3, 1.8, 1.5, 1.9, 1.4], '#a6d98f', '#98cf82');
  } else if (kind === 'sea') {
    cloud(1.2, 7, 1.7); cloud(-.2, 5.9, 1.3); cloud(3, 5.5, 1.2); lay(g, ridge(3.2, [.1, 1.5, .5, 1.9, .2], 0).map(p => [p[0] + 1.9, p[1] + 3.5]), '#b5dcae', 1.4); lay(g, shift(treePts(.8, 1.1, .12, .5), 1.6, 5), '#8ccb86'); ['#9fdcef', '#86cee9', '#6cbfe2', '#58b1da'].forEach((q, k) => { print(g, shift(waves(W + 1.4, 3.7 - k * .75, 9, .16), k % 2 * .4, 0), q, 'line', ['#aee3f2', '#94d5ed', '#79c7e6', '#65b9df'][k], .5, 1.3); });
    for (const [x, y, s] of [[-2.7, 1.1, .5], [2.6, 1.7, .4]]) { lay(g, smooth([[x - s, y], [x, y + s * .5], [x + s * .7, y], [x + s * 1.2, y + s * .4], [x + s * 1.2, y - s * .4], [x + s * .7, y], [x, y - s * .5]]), '#ffb27a', .7); dot(g, x - s * .45, y + s * .1, .05, INK); }
  } else if (kind === 'castle') {
    for (let k = 0; k < 26; k++) lay(g, starry(.05 + R() * .09, .45, 5, (R() - .5) * W, 3.6 + R() * 4.2), '#fff2b8', 0); cloud(-2.6, 5.4, 1.8, '#d9cdfa'); cloud(1.1, 5.1, 1.3, '#d9cdfa'); hill([2.8, 3.6, 3, 3.9, 3.1], '#a799e2', '#9d8edc', 'line', .34);
    for (const [x, w, h, q] of [[-2.7, 1.2, 3.6, '#c6b5f2'], [-1.3, 1, 4.5, '#d3c4f7'], [.1, 1.5, 5.2, '#dfd2fb'], [1.6, 1, 4.3, '#d3c4f7'], [2.9, 1.2, 3.5, '#c6b5f2']]) { lay(g, box(w, h, .06, x, 0), q, 1.2); lay(g, [[x - w * .66, h - .05], [x + w * .66, h - .05], [x, h + 1.15]], '#f58fae', 1); lay(g, box(.34, .55, .17, x, h - 1.1), '#ffdf8a', .5); line(g, [[x, h + 1.1], [x, h + 1.5]], .05, INK); lay(g, [[x, h + 1.5], [x + .42, h + 1.36], [x, h + 1.22]], '#ffc247', .5); }
  } else if (kind === 'snow') {
    [['#9fe3d5', 5.6], ['#c7b6f4', 6.4], ['#f7b9d3', 7.1]].forEach(([q, y], k) => { g.save(); g.globalAlpha = .7; lay(g, ridge(W + .6, [.2, .8, .1, .7, .3]).map(p => [p[0], p[1] + y + (p[1] > .05 ? .5 : 0)]), q, .6); g.restore(); }); for (let k = 0; k < 30; k++) dot(g, (R() - .5) * W, 3.4 + R() * 4.4, .03 + R() * .05, '#ffffff'); lay(g, [[-4, 2.4], [-2.2, 5.2], [-.6, 2.4]], '#a9c5ee', 1.4); lay(g, [[-2.72, 4.4], [-2.2, 5.2], [-1.74, 4.4], [-2, 4.15], [-2.25, 4.45], [-2.5, 4.15]], '#ffffff', .4); lay(g, [[.2, 2.2], [2.1, 5.8], [4.1, 2.2]], '#b9d1f3', 1.4); lay(g, [[1.52, 4.7], [2.1, 5.8], [2.68, 4.7], [2.36, 4.4], [2.1, 4.75], [1.8, 4.4]], '#ffffff', .4); hill([2.3, 2.9, 2.2, 3, 2.5], '#e3effc', '#d6e6f8');
    for (let k = 0; k < 8; k++) { const x = -3.4 + k * .98, y = 1.6 + R() * .5; for (let j = 0; j < 3; j++) lay(g, [[x - .5 + j * .1, y + j * .5], [x + .5 - j * .1, y + j * .5], [x, y + .8 + j * .5]], ['#7fb9a4', '#90c6b0', '#a3d3be'][j], .5); } hill([1.5, 1.9, 1.4, 1.8, 1.6], '#f3f9ff', '#e2eefb');
  } else {
    for (let k = 0; k < 14; k++) { g.save(); g.translate(0, 3.4); g.rotate(k / 14 * TAU); lay(g, [[-.05, 0], [.05, 0], [1, 9], [-1, 9]], k % 2 ? '#ffc6d6' : '#ffe0b8', 0); g.restore(); } for (let k = 0; k < 40; k++) lay(g, k % 3 ? oval(.07, .07, (R() - .5) * W, R() * H, 10) : starry(.11, .5, 5, (R() - .5) * W, R() * H), ['#ff8fb0', '#ffd25e', '#8fd6f2', '#b79af0', '#9bdc9a'][k % 5], .4); cloud(-2.9, 1.2, 2, '#fff7ef'); cloud(3, 1.1, 2.1, '#fff7ef');
  }
}
/* ---------- 바닥 (너비 W, 깊이 D. y = 0이 앞쪽) ---------- */
export function floor(g, kind, W, D, R) {
  const C = LOOKS[kind]; print(g, box(W + .4, D + .4, 0, 0, -.2), C.land, C.pat, kind === 'snow' ? '#edf5ff' : kind === 'party' ? '#ffd68e' : C.land2, .46, 0);
  if (kind === 'sea') ['#fff0c8', '#c4eaf5', '#a6dcef'].forEach((q, k) => { const P = [[-W / 2 - .3, D + .4]]; for (let x = -W / 2 - .3; x <= W / 2 + .3; x += .1) P.push([x, D - 3.5 + k * .42 + sin(x * 1.5 + k * 1.7) * .13 + sin(x * 3.7 + k) * .05]); P.push([W / 2 + .3, D + .4]); lay(g, P, q, 1); });
  else if (kind === 'party') { lay(g, oval(3.1, 2.4, 0, D * .5), '#ffb9c8', 1.2); lay(g, oval(2.75, 2.1, 0, D * .5), '#fff3da', .6); for (let k = 0; k < 16; k++) lay(g, starry(.16, .5, 5, cos(k / 16 * TAU) * 2.92, D * .5 + sin(k / 16 * TAU) * 2.25), k % 2 ? '#ffd25e' : '#ffffff', .4); }
  else for (let k = 0; k < 22; k++) { const x = (R() - .5) * W * .94, y = R() * D * .94 + .1; if (kind === 'forest') { line(g, [[x - .08, y + .13], [x, y], [x + .02, y + .17], [x + .02, y], [x + .12, y + .12]], .035, '#74b96e'); } else if (kind === 'garden') { lay(g, petal(.12, 5, .5, x, y), ['#ffffff', '#ffc2d6', '#ffe28a'][k % 3], .3); dot(g, x, y, .035, '#ffab3d'); } else if (kind === 'castle') lay(g, box(.3, .2, .04, x, y), k % 2 ? '#bfaeee' : '#d9ccf8', .3); else { for (let j = 0; j < 3; j++) { const a = j * 1.047; line(g, [[x - cos(a) * .1, y - sin(a) * .1], [x + cos(a) * .1, y + sin(a) * .1]], .025, '#b9d3f0'); } } }
}

/* ---------- 덮개 뒤에 숨어 있는 친구들 ---------- */
export const PEEK = {
  mole(g) { lay(g, puffy(1.1, .5, 7, 0, -.5), '#b98a62', .5); lay(g, oval(.36, .42, 0, .02), '#8a6a72', .5); lay(g, oval(.2, .15, 0, -.06), '#ffd9c9', .2); dot(g, 0, .02, .07, '#ff8f9d'); for (const k of [-1, 1]) dot(g, k * .15, .16, .045, INK); },
  chick(g) { lay(g, oval(.38, .36, 0, -.04), '#ffe07a', .5); lay(g, [[-.09, -.02], [.09, -.02], [0, -.14]], '#ff9a3c', .2); for (const k of [-1, 1]) { dot(g, k * .16, .08, .05, INK); dot(g, k * .25, -.05, .06, '#ffb0a0'); } line(g, [[-.05, .4], [0, .3], [.06, .42]], .05, '#ffb03a'); },
  frog(g) { lay(g, oval(.42, .32, 0, -.1), '#8fd68a', .5); for (const k of [-1, 1]) { lay(g, oval(.13, .13, k * .22, .2), '#8fd68a', .3); dot(g, k * .22, .21, .075, '#fff'); dot(g, k * .22, .21, .045, INK); dot(g, k * .3, -.1, .06, '#ffb0a0'); } arc(g, 0, -.02, .2, PI + .35, TAU - .35, .04, INK); },
  bear(g) { for (const k of [-1, 1]) lay(g, oval(.14, .14, k * .28, .28), '#d99a62', .3); lay(g, oval(.4, .37, 0, -.02), '#e8ad74', .5); lay(g, oval(.17, .13, 0, -.12), '#fff0dc', .2); dot(g, 0, -.07, .055, INK); for (const k of [-1, 1]) arc(g, k * .17, .06, .055, PI, TAU, .04, INK); },
  candy(g) { for (const k of [-1, 1]) lay(g, [[k * .2, 0], [k * .52, .22], [k * .52, -.22]], '#ff9fc4', .4); lay(g, oval(.27, .27), '#ff6f9c', .5); arc(g, 0, 0, .15, 0, 4.6, .06, '#fff'); },
  bug(g) { lay(g, oval(.34, .3, 0, -.04), '#ff7f6e', .5); line(g, [[0, .24], [0, -.34]], .04, INK); for (const [x, y] of [[-.18, .06], [.18, .06], [-.15, -.16], [.15, -.16]]) dot(g, x, y, .055, INK); lay(g, oval(.17, .13, 0, .28), INK, .2); for (const k of [-1, 1]) dot(g, k * .07, .3, .035, '#fff'); },
  star(g) { for (let k = 0; k < 10; k++) { g.save(); g.rotate(k / 10 * TAU); lay(g, [[-.02, 0], [.02, 0], [.12, .8], [-.12, .8]], '#fff3b8', 0); g.restore(); } },
};
