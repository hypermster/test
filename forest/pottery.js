// 내가 빚은 도자기: 모양(반지름 열여섯 개와 키), 붙인 것, 유약, 붓 자국을 작은 글로 간직했다가 진짜 그릇으로 세운다
import * as THREE from './vendor/three.module.min.js';
import { Clay, MAT, SHAPES, finely } from './models.js';
const { sin, cos, PI, min, max, abs, hypot, floor, round } = Math, TAU = PI * 2;
export const GLAZE = [['우유', '#fff3df'], ['딸기', '#ff9fb8'], ['버터', '#ffd777'], ['살구', '#ffb187'], ['새싹', '#a9d77a'], ['민트', '#8fdcc6'], ['하늘', '#8cc8f2'], ['포도', '#b7a3ee'], ['바다', '#4d78cf'], ['초코', '#8d5b49']];
export const PARTS = ['그대로', '손잡이', '두 손잡이', '토끼 귀', '곰 귀', '동글 발', '뚜껑', '주전자'];
export const STAMPS = ['dot', 'heart', 'star', 'flower', 'paw', 'smile'];
export const NR = 16, WALL = .045, CLAY = '#c08a6c', DRYC = '#e3b899', KEEP = 12;
const OUT = 34, RIM = 5, INN = 15, TOPV = 1 - 24 / 256, ROWS = 4 + OUT + RIM + INN + 1;

/* ---------- 작은 글로 적기 ---------- */
/* 0…89 를 글자 하나로 */
export const enc = i => { const k = 35 + max(0, min(89, round(i))); return String.fromCharCode(k >= 92 ? k + 1 : k); }, dec = ch => { const k = ch.charCodeAt(0); return (k > 92 ? k - 1 : k) - 35; };
const num = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
export const good = o => !!o && num(o.h, 20, 130) && Array.isArray(o.r) && o.r.length === NR && o.r.every(v => num(v, 2, 70)) && PARTS[o.p] !== undefined && GLAZE[o.c] !== undefined && Array.isArray(o.s) && o.s.every(s => typeof s === 'string' && s.length < 4200 && /^[0-6][0-9][0-3]/.test(s));
export const pots = S => (Array.isArray(S.box?.pots) ? S.box.pots : []).filter(good);
export const keepPot = (list, o) => good(o) ? [o, ...(list || []).filter(good)].slice(0, KEEP) : list || [];

/* ---------- 모양 ---------- */
export const at = (r, u) => { const f = min(1, max(0, u)) * (NR - 1), i = min(NR - 2, floor(f)), t = f - i, a = r[max(0, i - 1)], b = r[i], c = r[i + 1], d = r[min(NR - 1, i + 2)]; return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
/* 아래에서 위로, 입술을 넘어 안쪽 바닥까지: [반지름, 높이, 그림 자리, 어느 빛깔(-1 = 그림)] */
const row = Array.from({ length: ROWS }, () => [0, 0, 0, 0]);
function rows(r, h, op) {
  let n = 0; const put = (a, y, v, k) => { const q = row[n++]; q[0] = a; q[1] = y; q[2] = v; q[3] = k; }, r0 = at(r, 0), top = at(r, 1), w = min(WALL, top * .42);
  put(0, .012, 0, 1); put(r0 * .8, .012, 0, 1); put(r0 * .87, 0, 0, 1); put(r0 * .97, .004, 0, 1); let len = 0, pa = 0, py = 0; const s = n; for (let i = 0; i < OUT; i++) { const u = i / (OUT - 1), y = .006 + u * (h - .006), a = at(r, u); if (i) len += hypot(a - pa, y - py); pa = a; py = y; put(a, y, len, -1); } for (let i = s; i < n; i++) row[i][2] *= TOPV / len;
  const hw = w / 2, k = .02 + .98 * op; for (let i = 0; i < RIM; i++) { const a = i / (RIM - 1) * PI; put(top - hw + cos(a) * hw, h + sin(a) * hw * .9, 0, 0); } const yb = h - .01 - (h - .01 - max(.055, h * .09)) * op; for (let i = 1; i <= INN; i++) { const y = h + (yb - h) * i / INN, a = max(.003, at(r, y / h) - w) * k; put(i === INN ? a * .86 : a, y, 0, 0); } put(0, yb, 0, 0); return len;
}
const CELL = [[.125, .953], [.375, .953], [.625, .953], [.875, .953]];
/* pos, nor, uv 에 채운다. wob = [x로 기울기, z로 기울기] (빚는 동안 흔들흔들) */
function fill(P, N, V, r, h, op, seg, wx = 0, wz = 0) {
  const len = rows(r, h, op); let i = 0, j = 0;
  for (let k = 0; k < ROWS; k++) {
    const q = row[k]; let a = k - 1, b = k + 1; while (a > 0 && hypot(row[a][0] - q[0], row[a][1] - q[1]) < 2e-3) a--; while (b < ROWS - 1 && hypot(row[b][0] - q[0], row[b][1] - q[1]) < 2e-3) b++; const A = row[max(0, a)], B = row[min(ROWS - 1, b)]; let nr = 0, ny = 0; for (const [c, d] of [[A, q], [q, B]]) { const dr = d[0] - c[0], dy = d[1] - c[1], l = hypot(dr, dy); if (l > 1e-5) { nr += dy / l; ny -= dr / l; } } const l = hypot(nr, ny) || 1; nr /= l; ny /= l; if (!k) { nr = 0; ny = -1; } if (k === ROWS - 1) { nr = 0; ny = 1; }
    const x0 = wx * q[1] * q[1], z0 = wz * q[1] * q[1]; for (let s = 0; s <= seg; s++) { const t = s / seg * TAU, c = cos(t), d = sin(t); P[i] = c * q[0] + x0; P[i + 1] = q[1]; P[i + 2] = d * q[0] + z0; N[i] = c * nr; N[i + 1] = ny; N[i + 2] = d * nr; i += 3; if (q[3] < 0) { V[j] = 1 - s / seg; V[j + 1] = q[2]; } else { V[j] = CELL[q[3]][0]; V[j + 1] = CELL[q[3]][1]; } j += 2; }
  }
  return len;
}
function weave(seg) { const I = new Uint16Array((ROWS - 1) * seg * 6); let n = 0; for (let k = 0; k < ROWS - 1; k++) for (let s = 0; s < seg; s++) { const a = k * (seg + 1) + s, b = a + seg + 1; I[n++] = a; I[n++] = b; I[n++] = a + 1; I[n++] = a + 1; I[n++] = b; I[n++] = b + 1; } return I; }
/* 물레 위의 흙: 날마다 모양이 바뀐다 */
export class Lump {
  constructor(seg = 56) { const n = ROWS * (seg + 1), g = this.g = new THREE.BufferGeometry(); this.seg = seg; for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new THREE.BufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.setIndex(new THREE.BufferAttribute(weave(seg), 1)); }
  draw(r, h, op, wx, wz) { const A = this.g.attributes; fill(A.position.array, A.normal.array, A.uv.array, r, h, op, this.seg, wx, wz); A.position.needsUpdate = A.normal.needsUpdate = A.uv.needsUpdate = true; this.g.boundingSphere ??= new THREE.Sphere(new THREE.Vector3(0, .5, 0), 1.2); }
}

/* ---------- 붙이는 것: 빛깔 대신 자리 표시(빨강 = 유약, 초록 = 흙, 파랑 = 분홍, 까망 = 눈)로 빚는다 ---------- */
const GL = '#ff0000', PK = '#0000ff';
function parts(o, r, h) {
  const b = new Clay(), R = u => at(r, u), top = R(1); let up = 0;
  const handle = (s, a, c, out, t) => { const ra = R(a), rc = R(c), m = max(ra, rc, R((a + c) / 2)) + out; b.limb(GL, [[s * (rc - .03), c * h, 0, t], [s * (rc + out * .6), c * h + .025, 0, t], [s * m, (c * .62 + a * .38) * h, 0, t * .96], [s * (m - out * .12), (c * .26 + a * .74) * h, 0, t * .94], [s * (ra - .03), a * h, 0, t * .9]], 26, 11); };
  if (o.p === 1) handle(1, .24, .8, .19, .036); if (o.p === 2) { handle(1, .52, .88, .13, .032); handle(-1, .52, .88, .13, .032); }
  if (o.p === 3) for (const s of [1, -1]) b.limb(GL, [[s * top * .52, h - .02, 0, .05], [s * (top * .55 + .01), h + .1, 0, .068], [s * (top * .58 + .03), h + .22, 0, .062], [s * (top * .6 + .045), h + .31, 0, .03]], 20, 12).add('ball', PK, [s * (top * .57 + .018), h + .165, .045], [.032, .1, .03], [0, 0, -s * .13]);
  if (o.p === 4) for (const s of [1, -1]) b.add('ball', GL, [s * (top * .66 + .01), h + .045, 0], [.095, .095, .062]).add('ball', PK, [s * (top * .66 + .01), h + .047, .042], [.056, .056, .034]);
  if (o.p === 5) { up = .06; for (let i = 0; i < 3; i++) { const a = PI / 2 + i * TAU / 3; b.add('ball', GL, [cos(a) * R(.05) * .74, -.004, sin(a) * R(.05) * .74], [.085, .062, .085]); } }
  if (o.p === 6 || o.p === 7) { const k = top * 1.05, d = new THREE.LatheGeometry([[0, .36], [.3, .34], [.6, .25], [.86, .12], [1, .02], [1, -.03], [.9, -.05], [0, -.05]].map(q => new THREE.Vector2(...q)), 36); b.add(d, GL, [0, h + .035, 0], [k, k * .9, k]).add('ball', GL, [0, h + .06 + k * .36, 0], .052); }
  if (o.p === 7) { const a = R(.34), y = h * .34; b.limb(GL, [[-a + .05, y, 0, .085], [-a - .08, y + .05, 0, .068], [-a - .17, h * .66, 0, .05], [-a - .27, h * .88, 0, .042]], 24, 12).add('disc', '#000000', [-a - .283, h * .88 + .035, 0], [.028, .008, .028], [0, 0, .5]); handle(1, .22, .84, .2, .034); }
  return [b, up];
}
/* 다 만든 그릇 하나. 그릇과 붙인 것이 한 덩어리라 한 번에 그린다 */
export function potGeo(o, seg = 48) {
  const r = o.r.map(v => v / 100), h = o.h / 100, n = ROWS * (seg + 1), [b, up] = parts(o, r, h), q = o.p ? finely(() => b.build(), 1) : null, m = q ? q.attributes.position.count : 0, P = new Float32Array((n + m) * 3), N = new Float32Array((n + m) * 3), V = new Float32Array((n + m) * 2), W = weave(seg), I = new Uint16Array(W.length + (q ? q.index.count : 0)); fill(P, N, V, r, h, 1, seg); I.set(W); if (up) for (let i = 1; i < n * 3; i += 3) P[i] += up;
  if (q) { P.set(q.attributes.position.array, n * 3); N.set(q.attributes.normal.array, n * 3); const C = q.attributes.color; for (let i = 0; i < m; i++) { const a = C.getX(i), c = C.getY(i), d = C.getZ(i), k = a > c && a > d ? 0 : c > d ? 1 : d > .01 ? 2 : 3; V[(n + i) * 2] = CELL[k][0]; V[(n + i) * 2 + 1] = CELL[k][1]; } const X = q.index.array; for (let i = 0; i < X.length; i++) I[W.length + i] = X[i] + n; q.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(V, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
/* 가장 높은 곳과 가장 넓은 곳 */
export const sizeOf = o => { const w = max(...o.r) / 100; return { h: o.h / 100 + [0, 0, 0, .33, .14, .06, .12, .12][o.p] + (o.p > 5 ? o.r[NR - 1] / 100 * .36 : 0), w, l: w + [0, 0, .13, 0, 0, 0, 0, .28][o.p], r: w + [0, .19, .13, 0, 0, 0, 0, .2][o.p], top: o.r[NR - 1] / 100 }; };

/* ---------- 그림: 유약, 흘러내린 유약, 붓과 도장 ---------- */
const mixed = (a, b, k) => { const p = i => parseInt(a.slice(i, i + 2), 16), q = i => parseInt(b.slice(i, i + 2), 16); return '#' + [1, 3, 5].map(i => round(p(i) + (q(i) - p(i)) * k).toString(16).padStart(2, '0')).join(''); };
const UNIT = {
  dot: x => { x.arc(0, 0, 1, 0, TAU); x.fill(); },
  heart: x => { x.moveTo(0, .95); x.bezierCurveTo(-1.5, -.1, -.85, -1.2, 0, -.45); x.bezierCurveTo(.85, -1.2, 1.5, -.1, 0, .95); x.fill(); },
  star: x => { for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, r = i % 2 ? .5 : 1.12; x[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } x.closePath(); x.fill(); x.lineJoin = 'round'; x.lineWidth = .22; x.strokeStyle = x.fillStyle; x.stroke(); },
  flower: (x, c) => { for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - PI / 2; x.moveTo(cos(a) * .58 + .48, sin(a) * .58); x.arc(cos(a) * .58, sin(a) * .58, .48, 0, TAU); } x.fill(); x.beginPath(); x.fillStyle = c === GLAZE[2][1] ? '#ff9a5c' : '#ffe08a'; x.arc(0, 0, .36, 0, TAU); x.fill(); },
  paw: x => { x.ellipse(0, .38, .72, .58, 0, 0, TAU); for (const [a, b, r] of [[-.82, -.22, .29], [-.3, -.72, .31], [.3, -.72, .31], [.82, -.22, .29]]) { x.moveTo(a + r, b); x.arc(a, b, r, 0, TAU); } x.fill(); },
  smile: x => { const c = x.fillStyle; for (const s of [-1, 1]) { x.beginPath(); x.fillStyle = '#4a3040'; x.ellipse(s * .62, -.2, .17, .25, 0, 0, TAU); x.fill(); x.beginPath(); x.fillStyle = '#ffffff'; x.arc(s * .62 - .05, -.3, .075, 0, TAU); x.fill(); x.beginPath(); x.fillStyle = c; x.ellipse(s * 1.02, .2, .25, .16, 0, 0, TAU); x.fill(); } x.beginPath(); x.strokeStyle = '#4a3040'; x.lineWidth = .13; x.lineCap = 'round'; x.arc(0, .06, .26, .25, PI - .25); x.stroke(); },
};
export const SIZES = [.026, .05, .085];
export class Skin {
  /* px = 둘레 그림의 너비 (높이는 그 반) */
  constructor(px = 512) { const c = this.cv = document.createElement('canvas'); c.width = px; c.height = px / 2; this.x = c.getContext('2d'); const t = this.tex = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; }
  /* 흙만 있을 때: 물레 자국 */
  mud(col = CLAY) { const { x, cv } = this, W = cv.width, H = cv.height; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = col; x.fillRect(0, 0, W, H); for (let i = 0; i < 70; i++) { x.globalAlpha = .05 + .07 * (i * .37 % 1); x.fillStyle = i % 2 ? '#fff0dc' : '#6b3f30'; x.fillRect(0, H * (i * .6180339 % 1), W, 1 + i % 3); } x.globalAlpha = 1; this.strip(x, col, col); this.tex.needsUpdate = true; }
  strip(x, a, b) { const W = this.cv.width, S = this.cv.height * 24 / 256; [a, b, '#ffb9c8', '#4a3040'].forEach((c, i) => { x.fillStyle = c; x.fillRect(W * i / 4, 0, W / 4 + 1, S); }); }
  /* o 를 통째로 다시 그린다. rise 0…1 = 유약이 어디까지 묻었나 */
  paint(o, rise = 1) {
    const { x, cv } = this, W = cv.width, H = cv.height, S = H * 24 / 256, B = H - S, col = GLAZE[o.c][1]; this.r = o.r.map(v => v / 100); this.h = o.h / 100; this.len = rows(this.r, this.h, 1); this.rad = []; for (let i = 0; i <= 32; i++) this.rad.push(at(this.r, i / 32)); this.B = B; this.S = S; this.W = W;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = DRYC; x.fillRect(0, 0, W, H); this.strip(x, rise < .98 ? DRYC : col, DRYC); if (rise <= 0) { this.tex.needsUpdate = true; return; }
    let q = o.h * 131 + o.r[3] * 17 + o.r[9]; const rnd = () => (q = (q * 16807 + 11) % 2147483647) / 2147483647;
    /* 밑동은 유약이 닿지 않은 맨 흙, 입술에는 유약이 얇아져 흙빛이 비친다 */
    const foot = B * .045, y0 = H - foot - (B - foot) * rise; x.fillStyle = col; x.beginPath(); x.moveTo(0, y0); x.lineTo(W, y0); for (let i = 24; i >= 0; i--) x.lineTo(W * i / 24, H - foot * (1 + .28 * sin(i / 24 * TAU * 2 + 1) + .2 * sin(i / 24 * TAU * 5))); x.closePath(); x.fill();
    let g = x.createLinearGradient(0, S, 0, H); const rim = mixed(col, '#b06c48', .38), deep = mixed(col, '#5b3a4a', .2); g.addColorStop(0, rim); g.addColorStop(.035, rim + '66'); g.addColorStop(.075, col + '00'); g.addColorStop(.72, col + '00'); g.addColorStop(1, deep); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = min(1, rise); x.fillStyle = g; x.fillRect(0, max(S, y0), W, H - foot * 1.1 - max(S, y0)); x.globalCompositeOperation = 'source-over';
    x.fillStyle = mixed(col, '#7a4a3c', .6); for (let i = 0; i < 90; i++) { const a = rnd() * W, b = S + rnd() * (B - foot * 1.4), s = (.5 + rnd() * 1.1) * W / 512; if (b < y0) continue; x.globalAlpha = .12 + .22 * rnd(); x.beginPath(); x.arc(a, b, s, 0, TAU); x.fill(); } x.globalAlpha = 1;
    if (rise >= 1) for (const s of o.s) this.stroke(s); this.tex.needsUpdate = true;
  }
  /* 그 높이에서 찌그러지지 않게: 가로와 세로의 늘임 */
  dab(kind, col, u, v, s) { const { x, W, B, S, len } = this, y = S + (1 - v) * B, kx = W / (TAU * max(.05, this.rad[round(max(0, min(1, v)) * 32)])), ky = B / len, px = u * W, e = s * kx * 1.5; for (const d of [-W, 0, W]) { if (px + d < -e || px + d > W + e) continue; x.save(); x.beginPath(); x.rect(0, S, W, B); x.clip(); x.setTransform(s * kx, 0, 0, s * ky, px + d, y); x.fillStyle = col; x.beginPath(); UNIT[kind](x, col); x.restore(); } }
  /* 붓 자국 하나: 첫 글자 = 도구(0 붓, 1… 도장), 빛깔, 굵기, 그다음은 자리들 */
  stroke(s, from = 3) { const k = +s[0], col = GLAZE[+s[1]][1], z = SIZES[+s[2]] ?? SIZES[1]; if (k) { for (let i = 3; i + 1 < s.length; i += 2) this.dab(STAMPS[k - 1], col, dec(s[i]) / 90, dec(s[i + 1]) / 89, z * 1.25); return; } let pu = -1, pv = 0; for (let i = max(3, from); i + 1 < s.length; i += 2) { const u = dec(s[i]) / 90, v = dec(s[i + 1]) / 89; if (pu < 0) this.dab('dot', col, u, v, z); else { let du = u - pu; du -= round(du); const n = max(1, Math.ceil(hypot(du * TAU * this.rad[round(v * 32)], (v - pv) * this.len) / (z * .34))); for (let j = 1; j <= n; j++) this.dab('dot', col, ((pu + du * j / n) % 1 + 1) % 1, pv + (v - pv) * j / n, z); } pu = u; pv = v; } }
  dispose() { this.tex.dispose(); }
}
/* 반들거리는 겉: gl = [거칠기, 비침, 물레 자국] */
export function glazeMat(map) {
  const u = { value: new THREE.Vector3(.2, .06, 0) }, m = new THREE.MeshLambertMaterial({ map }); m.defines = { G_WET: '' }; m.userData.gl = u.value;
  m.onBeforeCompile = s => { s.uniforms.uGl = u; s.fragmentShader = 'uniform vec3 uGl;\n' + s.fragmentShader.replace('gRo=.13;gSp=.05;gWax=0.;', 'gRo=uGl.x;gSp=uGl.y;gWax=.5;if(uGl.z>0.)normal=normalize(normal+normalMatrix*vec3(0.,sin(vGp.y*130.)*uGl.z,0.));'); }; m.customProgramCacheKey = () => 'pot'; return m;
}
export const SHINE = [[.34, .05], [.24, .055], [.17, .062]];
/* 다 구운 그릇 */
export function potMesh(o, px = 256, seg = 32) { const k = new Skin(px); k.paint(o); const mat = glazeMat(k.tex), m = new THREE.Mesh(potGeo(o, seg), mat), s = SHINE[o.g] || SHINE[1]; mat.userData.gl.set(s[0], s[1], 0); m.castShadow = m.receiveShadow = true; m.userData.pot = { skin: k, dispose() { m.geometry.dispose(); mat.dispose(); k.dispose(); } }; return m; }

/* ---------- 마당에 놓는 내 도자기: 꽃이 꽂힌 화분 ---------- */
const BLOOM = [['#ff8fb0', '#ffe08a'], ['#ffd24a', '#ff9a4a'], ['#b59aef', '#ffe9a0'], ['#ffffff', '#ffc64a'], ['#ff9f6e', '#ffe9a0']], bunch = new Map();
/* 입 크기에 맞춘 꽃다발 */
export function posy(k) { const id = k % BLOOM.length; if (!bunch.has(id)) { const b = new Clay(), [c, d] = BLOOM[id]; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .1 + .32 * (i / 9) ** .5, x = cos(a) * r, z = sin(a) * r, y = .62 - r * .62 + (i % 3) * .07; b.limb(i % 2 ? '#63b35a' : '#4f9f58', [[x * .35, -.2, z * .35, .022], [x * .8, y * .55, z * .8, .018], [x * 1.25, y, z * 1.25, .014]], 8, 6); b.add('ball', i % 2 ? '#7cc75f' : '#5bae58', [x * 1.7, y * .42, z * 1.7], [.13, .035, .07], [0, -a, .45]); if (i < 7) { const s = i ? .15 : .2; for (let j = 0; j < 6; j++) { const e = j * TAU / 6; b.add('mid', c, [x * 1.3 + cos(e) * s * .62, y + .02, z * 1.3 + sin(e) * s * .62], [s * .5, s * .2, s * .34], [0, -e, .2]); } b.add('ball', d, [x * 1.3, y + .04, z * 1.3], [s * .4, s * .26, s * .4]); } else b.add(SHAPES.heart, '#8fd06a', [x * 1.5, y * .8, z * 1.5], .1); } bunch.set(id, b.build()); } return bunch.get(id); }
