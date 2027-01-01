// 뼈대가 든 캐릭터: chars.js(주인공)와 bodies/*.js(동물·옷)를 풀어 SkinnedMesh로 만들고, 움직임에 맞춰 스스로 걷고 깜빡이고 귀와 꼬리를 흔든다.
import * as THREE from './vendor/three.module.min.js';
import { CHARS, COATS, TURNS, DATA, SIZE } from './chars.js';

/* 작은 압축 풀기 (deflate) */
function inflate(src, size) {
  const out = new Uint8Array(size); let p = 0, b = 0, n = 0, o = 0; const need = k => { while (n < k) { b |= (src[p++] | 0) << n; n += 8; } }, bits = k => { need(k); const v = b & ((1 << k) - 1); b >>>= k; n -= k; return v; };
  const table = L => { const c = new Uint16Array(17), x = new Uint16Array(17), T = new Uint16Array(32768); for (const l of L) c[l]++; c[0] = 0; for (let i = 1; i < 16; i++) x[i] = (x[i - 1] + c[i - 1]) << 1; L.forEach((l, s) => { if (!l) return; let k = x[l]++, r = 0; for (let i = 0; i < l; i++) { r = (r << 1) | (k & 1); k >>= 1; } for (; r < 32768; r += 1 << l) T[r] = (s << 4) | l; }); return T; };
  const sym = T => { need(15); const v = T[b & 32767]; b >>>= v & 15; n -= v & 15; return v >> 4; }, LB = [], LX = [], DB = [], DX = []; for (let i = 0, v = 3; i < 28; i++) { LX[i] = i < 8 ? 0 : (i >> 2) - 1; LB[i] = v; v += 1 << LX[i]; } LB[28] = 258; LX[28] = 0; for (let i = 0, v = 1; i < 30; i++) { DX[i] = i < 4 ? 0 : (i >> 1) - 1; DB[i] = v; v += 1 << DX[i]; }
  for (let last = 0; !last;) {
    last = bits(1); const type = bits(2); if (!type) { bits(n & 7); const l = bits(16); bits(16); for (let i = 0; i < l; i++) out[o++] = bits(8); continue; }
    let A, B; if (type === 1) { A = table(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)); B = table(Array(30).fill(5)); }
    else { const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, cl = Array(19).fill(0); for (let i = 0; i < nc; i++) cl[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3); const T = table(cl), L = []; while (L.length < nl + nd) { const s = sym(T); if (s < 16) L.push(s); else { const v = s === 16 ? L.at(-1) : 0; for (let k = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); k--;) L.push(v); } } A = table(L.slice(0, nl)); B = table(L.slice(nl)); }
    for (;;) { const s = sym(A); if (s < 256) out[o++] = s; else if (s === 256) break; else { let l = LB[s - 257] + bits(LX[s - 257]); const q = sym(B), d = DB[q] + bits(DX[q]); for (; l--; o++) out[o] = out[o - d]; } }
  }
  return out;
}
const bytes = d => { const s = atob(d), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return b; };
export const unpack = (d, n) => inflate(bytes(d), n);
// 노는 중에 받아 온 것은 브라우저가 뒤에서 풀게 한다. 못 하는 브라우저에서는 여기서 푼다
export async function unzip(d, n) { const b = bytes(d); try { const r = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); if (r.length === n) return r; } catch { } return inflate(b, n); }
 /* 어깨: 주인공에게는 쇄골 끝(sh)과 어깨 한가운데(cap) 뼈를 하나씩 더 넣는다. 팔을 들면 sh는 솟고, cap은 팔의 반만 돌아서 살이 몸에서 팔까지 차츰 이어진다 (soften, shoulder) */
const JOINT = [.16, .81, 0], girdle = B => { if (B && !B.girdle && B.some(b => b[0] === 'foreL')) { B.girdle = 1; const c = B.findIndex(b => b[0] === 'chest'); for (const [n, x] of [['shL', 1], ['shR', -1], ['capL', 1], ['capR', -1]]) B.push([n, c, JOINT[0] * x, JOINT[1], JOINT[2]]); } };
const RAW = unpack(DATA, SIZE), cache = {}, _v = new THREE.Vector3(), own = (T, r) => { for (const k in T) if (!Array.isArray(T[k])) { T[k].raw = r; girdle(T[k].b); } };
[CHARS, COATS, TURNS].forEach(T => own(T, RAW));
/* 동물과 옷의 모양은 하나씩 따로 받아 온다. 받아 온 것은 다시 받지 않고, 못 받으면 false. 한 번 못 받은 주소를 기억하는 브라우저가 있어 다시 할 때는 주소를 조금 바꾼다 */
const got = {}, tries = {}; export const waits = [];
export const grab = p => import(`./${p}.js${tries[p] ? '?' + tries[p] : ''}`).catch(e => { tries[p] = (tries[p] || 0) + 1; throw e; });
export const loaded = L => L.every(k => got[k]?.ok);
export const ONE = new Set('rabbit deer fox cat turtle duck squirrel hedgehog bear penguin puppy seal sheep unicorn hamster'.split(' '));      // 한 몸이 진짜로 도는 친구들
export function need(L) { return Promise.all(L.map(k => { if (got[k]) return got[k].wait; const q = got[k] = {}; q.wait = grab('bodies/' + (ONE.has(k) ? 'b_' : '') + k).then(async ({ C, V, SIZE, DATA }) => { const r = await unzip(DATA, SIZE); own(C, r); own(V, r); Object.assign(CHARS, C); Object.assign(COATS, V); return q.ok = true; }).catch(() => { delete got[k]; return false; }); waits.push(q.wait); return q.wait; })).then(r => r.every(Boolean)); }
// 눌러 담은 숫자를 풀기: 위치, 방향, 색(제곱해서 1.3배), 뼈 번호와 힘, 바꿀 수 있는 색 번호. 모두 앞 꼭짓점과의 차이로 적혀 있다.
export function raw(k) {
  if (cache[k]) return cache[k]; const d = CHARS[k], RAW = d.raw, n = d.n, t = d.t * 3; let o = d.o; const p = new Float32Array(n * 3), nn = new Float32Array(n * 3), c = new Float32Array(n * 3), w = new Float32Array(n * 4), si = new Uint8Array(n * 4), cls = new Uint8Array(n), f = new Uint16Array(t);
  for (let a = 0; a < 3; a++) for (let i = 0, v = 0, q = o + a * n; i < n; i++) { const z = RAW[q + i] | RAW[q + n * 3 + i] << 8; v += (z >> 1) ^ -(z & 1); p[i * 3 + a] = v * d.s; } o += n * 6;
  const row = (out, m, fn) => { for (let a = 0; a < m; a++) for (let i = 0, v = 0; i < n; i++) { v = (v + RAW[o++]) & 255; out[i * m + a] = fn(v); } };
  row(nn, 3, v => (v > 127 ? v - 256 : v) / 60); row(c, 3, v => (v / 127) ** 2 * 1.3); row(si, 4, v => v); row(w, 4, v => v / 30); row(cls, 1, v => v); for (let i = 0, h = 0; i < t; i++) { const v = h - (RAW[o + i] | RAW[o + t + i] << 8); f[i] = v; if (v === h) h++; }
  soften(p, si, w, d.b.map(b => b[0])); return cache[k] = { p, n: nn, c, si, w, cls, f, b: d.b };
}
/* 어깨와 팔꿈치의 살을 뼈에 나누어 붙이기: 소매와 팔은 몸과 떨어진 조각이라 한 뼈에만 붙이면 팔을 들 때 막대처럼 빠져 보인다.
   팔을 따라 내려가며 쇄골 → 어깨 → 팔 → 아래팔로 차츰 옮기고, 몸 쪽 어깨와 겨드랑이도 조금 따라가게 한다. 자리만 보고 정하므로 옷과 살이 똑같이 움직인다 */
const DOWN = new THREE.Vector3(.095, -.2, .01).normalize(), REACH = .2217, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function soften(p, si, w, names) {
  const id = n => names.indexOf(n), chest = id('chest'), sides = ['L', 'R'].map(s => ['sh', 'cap', 'arm', 'fore'].map(n => id(n + s))); if (sides[0][0] < 0) return;
  const M = new Float32Array(names.length), used = []; const put = (b, v) => { if (v > 0) { if (!M[b]) used.push(b); M[b] += v; } };
  for (let i = 0; i < w.length / 4; i++) {
    let c = 0; const arm = [0, 0]; for (let j = 0; j < 4; j++) { const b = si[i * 4 + j], q = w[i * 4 + j]; if (!q) continue; const s = b === sides[0][2] || b === sides[0][3] ? 0 : b === sides[1][2] || b === sides[1][3] ? 1 : -1; if (s >= 0) arm[s] += q; else if (b === chest) c += q; else put(b, q); }
    const y = p[i * 3 + 1], z = p[i * 3 + 2];
    for (let s = 0; s < 2; s++) if (arm[s]) { const [K, H, A, F] = sides[s], x = p[i * 3] * (s ? -1 : 1), t = (x - JOINT[0]) * DOWN.x + (y - JOINT[1]) * DOWN.y + (z - JOINT[2]) * DOWN.z, k = sm(-.01, .135, (x - JOINT[0]) * .85 - (y - JOINT[1]) * .53), r = sm(-.045, .05, t - REACH), m = arm[s]; put(K, m * Math.max(0, 1 - 2 * k)); put(H, m * (k < .5 ? 2 * k : 2 - 2 * k)); put(A, m * Math.max(0, 2 * k - 1) * (1 - r)); put(F, m * Math.max(0, 2 * k - 1) * r); }
    if (c) { const s = p[i * 3] < 0 ? 1 : 0, x = Math.abs(p[i * 3]), k = c * sm(.055, .14, x) * sm(.64, .82, y) * (1 - sm(.86, .93, y)), h = k * .2 * sm(.085, .14, x); put(chest, c - k); put(sides[s][0], k - h); put(sides[s][1], h); }
    used.sort((a, b) => M[b] - M[a]); let sum = 0; for (let j = 0; j < 4; j++) sum += j < used.length ? M[used[j]] : 0; for (let j = 0; j < 4; j++) { const b = used[j]; si[i * 4 + j] = b ?? 0; w[i * 4 + j] = b === undefined || !sum ? 0 : M[b] / sum; } for (const b of used) M[b] = 0; used.length = 0;
  }
}
// 여러 조각을 한 몸으로. pal[번호] = 바꿀 색
export function geo(keys, pal, cut) {
  const R = keys.map(k => { const q = raw(k), y = cut?.(k); if (!y) return q; const f = []; for (let i = 0; i < q.f.length; i += 3) if (Math.max(q.p[q.f[i] * 3 + 1], q.p[q.f[i + 1] * 3 + 1], q.p[q.f[i + 2] * 3 + 1]) < y) f.push(q.f[i], q.f[i + 1], q.f[i + 2]); return { ...q, f }; }), n = R.reduce((a, r) => a + r.p.length / 3, 0), t = R.reduce((a, r) => a + r.f.length, 0), g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), nn = new Float32Array(n * 3), c = new Float32Array(n * 3), si = new Uint8Array(n * 4), w = new Float32Array(n * 4), f = new (n > 65535 ? Uint32Array : Uint16Array)(t); let a = 0, b = 0;
  R.forEach((r, k) => { p.set(r.p, a * 3); nn.set(r.n, a * 3); c.set(r.c, a * 3); si.set(r.si, a * 4); w.set(r.w, a * 4); for (let i = 0; i < r.f.length; i++) f[b + i] = r.f[i] + a; const m = r.p.length / 3; if (pal) for (let i = 0; i < m; i++) { const q = pal(keys[k], r.cls[i]); if (q) for (let x = 0; x < 3; x++) c[(a + i) * 3 + x] *= q[x]; } a += m; b += r.f.length; });
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); g.setIndex(new THREE.BufferAttribute(f, 1)); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.25; return g;
}
export function rigged(g, bones, mat) {
  const B = bones.map(([name, , x, y, z]) => { const b = new THREE.Bone(); b.name = name; b.userData.at = new THREE.Vector3(x, y, z); return b; }); bones.forEach(([, pi], i) => { B[i].position.copy(B[i].userData.at); if (pi >= 0) { B[i].position.sub(B[pi].userData.at); B[pi].add(B[i]); } B[i].userData.p0 = B[i].position.clone(); });
  const m = new THREE.SkinnedMesh(g, mat); m.add(B[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B)); m.boundingSphere = g.boundingSphere; m.castShadow = true; m.bones = Object.fromEntries(B.map(b => [b.name, b])); if (m.bones.capL) shoulder(m); return m;
}

/* 팔을 사람처럼: 자세를 정하는 곳에서는 팔의 각도만 정하면 된다. 그리기 바로 앞에서
   1) 각도가 갑자기 바뀌면 지금 자세에서 새 자세로 부드럽게 옮겨 가고 (이어지는 움직임은 하나도 늦추지 않는다. 아래팔은 조금 늦게 따라온다),
   2) 팔이 올라간 만큼 쇄골이 솟고, 앞으로 뻗은 만큼 어깨가 앞으로 나가고,
   3) 팔은 머리를 뚫지 않고 옆으로 비켜 올라간다: 위팔은 머리 옆에서 멈추고 나머지는 팔꿈치가 굽어서 올린다. 옆으로 들 때는 사람처럼 조금 앞으로 나온다 */
const _t = new THREE.Quaternion(), _c = new THREE.Quaternion(), _d = new THREE.Vector3(), _o = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1);
const log = (q, v) => { const k = q.w < 0 ? -1 : 1, l = Math.hypot(q.x, q.y, q.z), a = l < 1e-6 ? 2 : 2 * Math.atan2(l, q.w * k) / l; return v.set(q.x, q.y, q.z).multiplyScalar(a * k); }, exp = (v, q) => { const a = v.length(), k = a < 1e-6 ? .5 : Math.sin(a / 2) / a; return q.set(v.x * k, v.y * k, v.z * k, Math.cos(a / 2)); };
function eased(aim, tick, rate) {
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), S = { n: -1, t: -9, dt: 0, on: false, o0: V(), o1: V(), v0: V(), v1: V(), w0: V(), w1: V(), q0: Q(), q1: Q(), T0: Q(), T1: Q() };
  return () => {
    if (S.n !== tick.n) { S.dt = tick.t - S.t; S.on = S.n >= 0 && S.dt > 0 && S.dt < .3; S.n = tick.n; S.t = tick.t; S.o0.copy(S.o1); S.v0.copy(S.v1); S.w0.copy(S.w1); S.q0.copy(S.q1); S.T0.copy(S.T1); }
    const T = aim(), dt = S.dt; S.T1.copy(T); if (!S.on) { S.o1.set(0, 0, 0); S.v1.set(0, 0, 0); S.w1.set(0, 0, 0); return S.q1.copy(T); }
    log(_c.copy(T).multiply(_t.copy(S.T0).invert()), _d); _d.divideScalar(dt); const jump = _o.copy(_d).sub(S.w0).length() * dt > Math.min(.5, .16 + 240 * dt * dt);
    if (jump) { log(_c.copy(S.q0).multiply(_t.copy(T).invert()), S.o1); S.v1.copy(S.v0).add(S.w0); S.w1.set(0, 0, 0); } else { S.o1.copy(S.o0); S.v1.copy(S.v0); S.w1.copy(_d); }
    const r = rate * (tick.fast || 1), e = Math.exp(-r * dt), a = _o.copy(S.v1).addScaledVector(S.o1, r); S.v1.addScaledVector(a, -r * dt).multiplyScalar(e); S.o1.addScaledVector(a, dt).multiplyScalar(e); return exp(S.o1, S.q1).multiply(T);
  };
}
const WRIST = new THREE.Vector3(.16, -.24, -.03).normalize(), SKULL = new THREE.Vector3(0, 1.13, .02), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _h = new THREE.Vector3(), _g = new THREE.Vector3(), _w = new THREE.Quaternion();
/* v를 축 h에서 적어도 a만큼 떨어지게 부드럽게 민다 */
const shun = (v, h, a) => { const c = Math.max(-1, Math.min(1, v.dot(h))), t = Math.acos(c), k = (t - a) / .1, n = k > 20 ? t : a + .1 * Math.log(1 + Math.exp(k)); if (n - t < 1e-4) return v; _g.copy(v).addScaledVector(h, -c).normalize(); return v.copy(h).multiplyScalar(Math.cos(n)).addScaledVector(_g, Math.sin(n)); }, apart = (l, h, r) => Math.acos(Math.max(-1, Math.min(1, (l * l + h * h - r * r) / (2 * l * h))));
/* 얼굴 옆 머리카락이 앞으로 얼마나 나와 있나: 칸마다 가장 앞쪽 z. 단발이나 옆머리가 팔을 가로막으면 팔이 그 앞으로 비켜 간다 */
const CELL = .04, COLS = 8, ROWS = 9, X0 = .28, Y0 = .8;
function locks(m) {
  const L = new Float32Array(COLS * ROWS).fill(-9), T = new Float32Array(COLS * ROWS).fill(-9), N = m.skeleton.bones.map(b => /^(head|hair[LRB])$/.test(b.name)); m.parent.traverse(o => {
    if (!o.isSkinnedMesh || o === m && m.userData.coat) return; const { position: p, skinIndex: q } = o.geometry.attributes; for (let i = 0; i < p.count; i++) { if (!N[q.getX(i)]) continue; const c = Math.floor((Math.abs(p.getX(i)) - X0) / CELL), r = Math.floor((p.getY(i) - Y0) / CELL); if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue; const n = r * COLS + c; if (p.getZ(i) > L[n]) L[n] = p.getZ(i); }
  });
  /* 빈 칸은 둘레에서 메운다 */ for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const n = r * COLS + c; T[n] = L[n]; if (L[n] === -9) for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (r + a >= 0 && r + a < ROWS && c + b >= 0 && c + b < COLS) T[n] = Math.max(T[n], L[n + a * COLS + b]); } return T;
}
/* 팔(위팔 u, 아래팔 f)이 머리카락보다 앞에 있는 만큼. 모자라면 0보다 작다 */
const room = (H, o, u, f, x) => { let k = 1; for (let i = 1; i < 7; i++) { const a = i < 3 ? REACH * i / 2 : REACH, b = i < 3 ? 0 : (i - 2) * .075, X = Math.abs(o.x + u.x * a + f.x * b), Y = o.y + u.y * a + f.y * b, c = Math.floor((X - X0) / CELL), r = Math.floor((Y - Y0) / CELL); if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue; k = Math.min(k, o.z + u.z * a + f.z * b - H[r * COLS + c] - .025); } return k; };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), lean = (s, u, f, x) => { _a.copy(u); _a.y -= .25 * s; _a.z += 1.5 * s; _b.copy(f); _b.x += .25 * x * s; _b.z += .8 * s; _a.normalize(); _b.normalize(); };
function bearing(arm, fore, x, m) {
  const A = new THREE.Quaternion(), F = new THREE.Quaternion(), d = new THREE.Vector3(DOWN.x * x, DOWN.y, DOWN.z), r = new THREE.Vector3(WRIST.x * x, WRIST.y, WRIST.z), o = new THREE.Vector3(JOINT[0] * x, JOINT[1] + .04, JOINT[2]);
  const tick = m.userData.tick; let keep = 0, n = -1, t0 = 0;
  return { A, F, set() {
    A.copy(arm.quaternion); F.copy(fore.quaternion); _u.copy(d).applyQuaternion(A); const y = _u.y; if (y < -.5) { keep = 0; n = tick.n; t0 = tick.t; return; } _f.copy(r).applyQuaternion(F).applyQuaternion(A); const k = sm(-.5, .4, y), side = 1 - sm(.3, .75, Math.abs(_u.z));
    const v = sm(.3, 1, y); _d.copy(_u); _u.x += x * .6 * v; _u.z += .36 * k * side; shun(_u.normalize(), _h.copy(SKULL).sub(o).normalize(), 1.38); A.premultiply(_w.setFromUnitVectors(_d, _u));
    _d.copy(r).applyQuaternion(F).applyQuaternion(A); _f.x += x * .42 * v; _f.y += .28 * k * side; _f.z += .24 * k * side; _h.copy(SKULL).sub(o).addScaledVector(_u, -REACH); const l = _h.length(); shun(_f.normalize(), _h.divideScalar(l), apart(.33, l, .42)); const H = m.userData.locks ??= locks(m); let b = 0; if (room(H, o, _u, _f, x) < 0) { let a = 0; b = .8; for (let i = 0; i < 6; i++) { const c = (a + b) / 2; lean(c, _u, _f, x); room(H, o, _a, _b, x) < 0 ? a = c : b = c; } }
    /* 앞으로 비킬 때는 빨리, 돌아올 때는 천천히: 뛰는 동안 팔이 떨지 않게 */ if (n !== tick.n) { const dt = tick.t - t0; keep = n < 0 || dt > .3 || dt < 0 ? b : keep + (b - keep) * Math.min(1, dt * (b > keep ? 14 : 3)); n = tick.n; t0 = tick.t; }
    if (keep > .002) { lean(keep, _u, _f, x); A.premultiply(_w.setFromUnitVectors(_u, _a)); _d.applyQuaternion(_w); _f.copy(_b); }
    F.premultiply(_c.copy(A).invert().multiply(_w.setFromUnitVectors(_d, _f)).multiply(A));
  } };
}
function shoulder(m) {
  const B = m.bones, tick = m.userData.tick = { n: 0, t: 0 };
  for (const [s, x] of [['L', 1], ['R', -1]]) {
    const arm = B['arm' + s], fore = B['fore' + s], sh = B['sh' + s], cap = B['cap' + s], up = new THREE.Vector3(), at = new THREE.Vector3(), half = new THREE.Quaternion(), G = bearing(arm, fore, x, m), q = arm.userData.now = eased(() => { G.set(); return G.A; }, tick, 14), f = fore.userData.now = eased(() => { G.set(); return G.F; }, tick, 11); sh.matrixAutoUpdate = cap.matrixAutoUpdate = false;
    arm.updateMatrix = () => { const Q = q(); arm.userData.far = 2 * Math.acos(Math.min(1, Math.abs(Q.w))); _d.set(DOWN.x * x, DOWN.y, DOWN.z).applyQuaternion(Q); const e = sm(-.75, .8, _d.y), z = Math.max(0, _d.z); up.set(-.018 * e * x, .06 * e, .03 * z * (1 - .5 * e)); at.copy(arm.position).add(up); arm.matrix.compose(at, Q, arm.scale); arm.matrixWorldNeedsUpdate = true; half.identity().slerp(Q, .5); cap.matrix.compose(at.copy(cap.position).add(up), half, _one); sh.matrix.compose(at.copy(sh.position).add(up), half.identity(), _one); cap.matrixWorldNeedsUpdate = sh.matrixWorldNeedsUpdate = true; };
    fore.updateMatrix = () => { fore.matrix.compose(fore.position, f(), fore.scale); fore.matrixWorldNeedsUpdate = true; };
  }
}

/* 스스로 움직이기: 그려질 때마다 지난번 자리와 견줘 얼마나 빨리 가는지 알아낸다 */
export const clock = { t: 0 };
const GAIT = { duck: 'waddle', penguin: 'waddle', hamster: 'waddle', squirrel: 'waddle', bear: 'waddle', seal: 'flop', rabbit: 'hop' };
export function live(m, kind) {
  const s = { x: 0, y: 0, z: 0, t: -1, ph: Math.random() * 6, sp: 0, up: 0, blink: 1 + Math.random() * 4, o: Math.random() * 9, tw: 0 }; m.userData.live = s;
  m.onBeforeRender = () => { const t = clock.t; if (s.off || t === s.t) return; const dt = Math.min(.1, Math.max(.001, t - s.t)); m.getWorldPosition(_v); if (s.t < 0) { s.x = _v.x; s.y = _v.y; s.z = _v.z; } let v = Math.hypot(_v.x - s.x, _v.z - s.z) / dt; if (v > 25) v = 0; const vy = (_v.y - s.y) / dt; s.x = _v.x; s.y = _v.y; s.z = _v.z; const q = Math.min(1, dt * 10); s.sp += (v - s.sp) * q; s.up += (Math.max(-3, Math.min(3, vy)) - s.up) * q; s.t = t; s.ph += dt * (4 + Math.min(4.6, s.sp) * 3.4); s.still = s.sp < .25 && Math.abs(s.up) < .4 ? (s.still || 0) + dt : 0; const rest = (o, on) => Math.max(0, Math.min(1, (o || 0) + (on ? dt * 2.2 : -dt * 5))); if (kind === 'cat') s.wave = rest(s.wave, s.still > .6 && Math.sin((t + s.o) * .8) > -.1); m.userData.coat?.move(s.sp > .25); pose(m.bones, kind, t + s.o, s.ph, Math.min(1, s.sp / 2.2), s.up, s, dt); s.act?.(); };      /* act = 재롱 (town/tricks.js) */
  return m;
}
export function blink(b, s, dt) { s.blink -= dt; if (s.blink < 0) s.blink = 2 + Math.random() * 4; const k = s.blink < .16 ? Math.max(.08, Math.abs(s.blink - .08) / .08) : 1; if (b.eyeL) b.eyeL.scale.y = b.eyeR.scale.y = k; }
/* 다리 하나: 앞뒤로 조금 흔들고, 앞으로 나갈 때는 들어 올린다 */
const step = (b, ph, w, sw, up) => { if (!b) return; const p = b.userData.p0; b.rotation.set(-Math.sin(ph) * sw * w, 0, 0); b.position.set(p.x, p.y + Math.max(0, Math.cos(ph)) * up * w, p.z + Math.sin(ph) * .03 * w); };
export function pose(b, kind, t, ph, w, up, s, dt) {
  const S = Math.sin, C = Math.cos, g = GAIT[kind], idle = 1 - w, br = S(t * 2.1); blink(b, s, dt); s.tw -= dt; if (s.tw < -.5) s.tw = 2 + Math.random() * 5; const tw = s.tw < 0 ? S(s.tw * 25) * .35 : 0;
  const set = (n, x, y, z) => b[n]?.rotation.set(x, y, z), body = b.body, y0 = body.userData.p0.y;
  if (kind === 'cloud') { body.scale.set(1 + br * .02, 1 - br * .025, 1); set('puffL', 0, 0, S(t * 1.7) * .08); set('puffR', 0, 0, -S(t * 1.7 + .6) * .08); b.top.position.y = b.top.userData.p0.y + S(t * 1.7 + 1) * .025; return; }
  if (kind === 'tree') { set('top', S(t * .7) * .012, 0, S(t * .9) * .02); set('puffL', 0, 0, S(t * 1.1) * .03); set('puffR', 0, 0, S(t * 1.1 + 1) * .03); return; }
  body.scale.set(1 - br * .008 * idle, 1 + br * .016 * idle, 1 - br * .008 * idle);
  if (g === 'waddle') { body.position.y = y0 + Math.abs(S(ph)) * .035 * w; set('body', w * .06, 0, S(ph) * .13 * w); step(b.legL, ph, w, .4, .05); step(b.legR, ph + Math.PI, w, .4, .05); const f = Math.max(0, Math.abs(up) - .5) * .4, wb = kind === 'duck' ? -.02 : .1; set('wingL', 0, 0, wb + Math.abs(S(t * 3)) * .1 * idle + (.25 + .2 * S(ph * 2)) * w + f * (1 + S(t * 30) * .5)); set('wingR', 0, 0, -wb - Math.abs(S(t * 3)) * .1 * idle - (.25 + .2 * S(ph * 2)) * w - f * (1 + S(t * 30) * .5)); const aw = kind === 'bear' ? .4 : .13, ai = kind === 'bear' ? .08 : .05; /* 다람쥐와 햄스터는 두 손을 배에 모으고 있어서 조금만 흔든다 */ set('armL', S(ph) * aw * w + S(t * 5) * ai * idle, 0, 0); set('armR', -S(ph) * aw * w + S(t * 5 + 1) * ai * idle, 0, 0); }
  else if (g === 'flop') { const q = S(ph * .9); body.position.y = y0 + Math.max(0, q) * .07 * w; set('body', -q * .13 * w, 0, 0); set('wingL', 0, q * .5 * w, .1 * br * idle - .2 * w * q); set('wingR', 0, -q * .5 * w, -.1 * br * idle + .2 * w * q); }
  else if (g === 'hop') { const q = S(ph); body.position.y = y0 + Math.max(0, q) * .13 * w; set('body', -C(ph) * .16 * w, 0, 0); step(b.legFL, ph, w, .3, .03); step(b.legFR, ph + .25, w, .3, .03); step(b.legBL, ph + Math.PI, w, .34, .02); step(b.legBR, ph + Math.PI + .25, w, .34, .02); }
  else { body.position.y = y0 + Math.abs(S(ph)) * .04 * w; set('body', S(ph * 2) * .025 * w, 0, S(ph) * .04 * w); step(b.legFL, ph + Math.PI, w, .31, .05); step(b.legBR, ph + Math.PI, w, .31, .05); step(b.legFR, ph, w, .31, .05); step(b.legBL, ph, w, .31, .05); }
  const nod = kind === 'cat' ? Math.max(0, Math.min(1, s.wave ?? 0)) : 0;      /* 고양이는 가만히 있으면 고개를 갸우뚱한다 */
  const tall = kind === 'rabbit' ? 1.7 : kind === 'puppy' ? 1.5 : 1, lift = Math.max(-1, Math.min(1, up * .35)), fl = (kind === 'puppy' ? .45 : .2) * -lift;
  set('head', S(ph * 2 + 1) * .05 * w + S(t * 1.3) * .025 * idle - lift * .12, S(t * .57) * S(t * .31) * .28 * idle, S(t * .8) * .045 * idle + nod * nod * (3 - 2 * nod) * .13); set('earL', (S(ph * 2) * .1 * w + .02 * br) * tall, 0, -fl * 0 + (kind === 'puppy' ? lift * -.5 : 0) + tw); set('earR', (S(ph * 2 + .4) * .1 * w + .02 * br) * tall, 0, (kind === 'puppy' ? lift * .5 : 0) - (s.tw < -.2 ? tw : 0));
  const wag = kind === 'puppy' ? 9 : kind === 'cat' ? 1.6 : 3.5, wa = kind === 'puppy' ? .55 : kind === 'squirrel' ? .07 : .28; set('tail', 0, S(t * wag) * wa, kind === 'squirrel' ? S(t * 1.8) * .05 : 0); set('tail2', kind === 'squirrel' ? S(t * 1.8 + .7) * .05 : 0, S(t * wag - .8) * wa, 0); set('tail3', S(t * 1.8 + 1.4) * .06, 0, 0); set('tuft', S(t * 4) * .15, 0, S(ph) * .2 * w);
}

/* ── 발 붙박기 ────────────────────────────────────────────────────────────────────────────────
   발이 땅에 닿아 있는 동안에는 그 발을 땅의 한 자리에 붙박아 둔다. 몸이 나아가면 다리가 그 자리를 딛고 넘어가고
   (뒤꿈치로 딛고 → 발바닥 → 발끝으로 밀고), 땅에서 뗀 발만 앞으로 옮긴다. 걸음 박자는 실제로 나아간 거리에 맞춘다.
   그래서 벽에 막혀 못 가면 제자리에서 헛달리지 않고 서고, 돌거나 멈출 때에도 디딘 발은 미끄러지지 않는다.
   다리는 무릎이 없는 한 덩어리라서, 길이가 남을 때는 다리를 몸속으로 조금 밀어 넣어 맞춘다.
   LS = 엉덩이 관절에서 발바닥까지, HEEL·TOE = 다리 축에서 뒤꿈치·발끝까지, YG = 모델에서 땅의 높이 (soles가 이만큼 올려 그린다) */
const LS = .508, HEEL = -.1, TOE = .1, YG = -.138, PI2 = Math.PI * 2, gQ = new THREE.Quaternion(), gP = new THREE.Quaternion(), gE = new THREE.Euler(), gH = new THREE.Vector3(), gN = new THREE.Vector3();
const sat = v => v < 0 ? 0 : v > 1 ? 1 : v, turnOf = a => a - Math.round(a / PI2) * PI2;

/* 이번 장면에 실제로 얼마나 나아갔는지 보고 걸음 박자(q.ph)를 나아가게 한다. 돌려주는 값 = 지금 걷는 빠르기(칸/초).
   speed = 걸으려는 빠르기(0이면 걷지 않는다: 탈것에 실려 가는 것으로 본다), real = 조종해서 걷는 중(막히면 선다).
   real이 아닌데 자리가 그대로면 제자리걸음으로 본다: 땅이 뒤로 흘러가는 셈으로 친다. */
function tread(m, dt, speed, real, gap) {
  const q = m.s, g = m.g, p = g.position, px = p.x - (q.gx || 0), pz = p.z - (q.gz || 0), sc = g.scale.y || 1, yb = g.rotation.y;      /* gx·gz: 딛고 선 바닥이 움직일 때 (고래 등) 그 바닥의 자리. 걸음은 바닥을 기준으로 잰다. yb = 몸이 보는 쪽 */
  const G = q.G || (q.G = { x: px, z: pz, a: yb, ya: yb, sc, ox: 0, oz: 0, v: 0, dx: Math.sin(yb), dz: Math.cos(yb), y: 0, go: 0, rs: 0, nw: 1, f: [0, 1].map(() => ({ on: 1, X: 0, Z: 0, A: yb, u: 1, x: 0, z: 0, a: 0, cx: 0, cz: 0, hx: 0, hz: 0, ps: 0, up: 0, kick: 0, off: 0, l0: 0, aim: -1, dx: 0, dz: 1, ex: 0, ey: 0, ez: 0 })) });
  if (q.ph == null) q.ph = 0;
  let mx = px - G.x, mz = pz - G.z; const far = Math.hypot(mx, mz), spin = Math.abs(turnOf(yb - G.ya)), tilt = Math.abs(g.rotation.x) + Math.abs(g.rotation.z) > .05;
  const rs = G.nw || gap || far > 14 * dt + .05, grow = Math.abs(sc - G.sc) > 1e-4 * sc; G.x = px; G.z = pz; G.ya = yb; G.sc = sc; G.nw = 0; if (rs) mx = mz = 0;
  const walk = speed > .05 && !tilt; let step = rs ? 0 : far / dt;
  /* 다리가 향하는 쪽 (ya): 보통은 몸이 보는 쪽 그대로다. 달리다가 몸만 확 돌려서 던질 때 (q.tw)는 다리는 가던 쪽으로 계속 달리고 몸만 그 위에서 돈다.
     몸이 돌아오면 (또는 0.4초가 지나거나 멈추면) 다리가 다시 몸을 따라간다 */
  let ya = yb; if (q.tw && walk && !rs && step > 1) { G.lk = 1; G.th = .4; } q.tw = 0;
  if (G.lk) { if (!walk || rs) G.lk = 0; else { const d = turnOf(yb - G.a); G.th -= dt; if (G.th > 0 && Math.abs(d) > .25 && step > 1) ya = G.a; else { G.th = 0; ya = G.a + d * Math.min(1, dt * 14); if (Math.abs(turnOf(yb - ya)) < .01) { ya = yb; G.lk = 0; } } } }
  const sn = Math.sin(ya), cs = Math.cos(ya); G.a = ya; G.dl = ya === yb ? 0 : turnOf(ya - yb);
  if (walk && !real && !rs && step < speed * .02) { mx = sn * speed * dt; mz = cs * speed * dt; G.ox += mx; G.oz += mz; step = speed; }      /* 제자리걸음 */
  G.ct = !walk && !rs && step > .02 ? (G.ct || 0) + dt : 0;      /* 걷지 않는데 계속 옮겨지고 있는 시간 (열기구 바구니처럼 천천히 실려 갈 때) */
  G.rs = rs ? 1 : 0; G.gl = rs ? 1 : !walk && (step > .5 || G.ct > .25 || spin > .05 * dt || grow || tilt) ? Math.min(1, dt * 25) : 0;       /* 걷지 않는데 몸이 실려 가거나 돌려지면 발도 몸을 따라간다 */
  if (rs && !walk) G.v = 0; G.v += ((walk ? Math.min(8, step) : 0) - G.v) * Math.min(1, dt * 14);
  const d = Math.hypot(mx, mz); if (walk && step > .05 && d > 0) { const k = Math.min(1, dt * 20); G.dx += (mx / d - G.dx) * k; G.dz += (mz / d - G.dz) * k; }
  const dl = Math.hypot(G.dx, G.dz) || 1; G.mx = (G.dx * cs - G.dz * sn) / dl; G.mz = (G.dx * sn + G.dz * cs) / dl;                /* 나아가는 쪽 (모델 기준) */
  /* 걸음새: 느리면 종종걸음(두 발이 번갈아 땅에), 빠르면 보폭이 커지고 두 발이 다 뜨는 달리기 */
  const vm = G.v / sc, fw = .13 + .184 * sat(vm / 3.2), duty = .6 - .31 * sat((vm - .8) / 2.6);
  /* 한 걸음의 절반 길이: 앞으로는 길게, 뒤로는 조금 짧게, 옆으로는 다리가 닿는 만큼만 (타원). 너무 잦은 걸음이 되면 (1초에 네 걸음 넘게) 그만큼 늘린다 */
  const ha = Math.max(fw / Math.hypot(G.mz >= 0 ? G.mz : G.mz / .7, G.mx * fw / .085), vm * duty / 8), stride = 2 * ha / duty, mv = walk && step > .25;
  if (mv && !G.go) {      /* 막 걷기 시작: 앞에 있는 발을 딛고 있는 발로 삼고, 다른 발부터 뗀다 */
    const [A, B] = G.f, fa = A.on ? A.cx * G.mx + A.cz * G.mz : -9, fb = B.on ? B.cx * G.mx + B.cz * G.mz : -9;
    if (fa > -9 || fb > -9) { const lead = fa >= fb ? 0 : 1, F = G.f[lead]; q.ph = lead * Math.PI - PI2 * Math.max(-duty / 2, Math.min(duty / 2, (F.cx * G.mx + F.cz * G.mz - F.hx * G.mx - F.hz * G.mz) / stride)); }
  }
  G.dp = mv ? d / sc / stride : 0; q.ph += PI2 * G.dp; G.go = mv; G.du = duty; G.st = stride; G.vm = vm; return G.v;
}

/* 다리 하나를 푼다: 엉덩이에서 발 자리까지. 뒤꿈치나 발끝을 땅에 댄 채로 다리가 넘어가는 각도를 구하고, 남는 길이는 몸속으로 밀어 넣는다.
   몸통의 지금 자세를 그대로 읽으므로, 다른 동작이 몸통을 기울인 뒤에 다시 불러도 발은 제자리에 남는다. 돌려주는 값 = 다리 길이의 남음(+)·모자람(−) */
function leg(m, i) {
  const b = m.b, G = m.s.G, F = G.f[i], L = i ? b.legR : b.legL, body = b.body, p0 = L.userData.p0, cj = G.cj || 0; gP.copy(body.quaternion).invert(); gH.copy(p0).applyQuaternion(body.quaternion).add(body.position);
  const fx = Math.sin(F.ps), fz = Math.cos(F.ps), dx = gH.x - F.cx, dz = gH.z - F.cz, hz = Math.max(-.37, Math.min(.37, dx * fx + dz * fz)), hx = dx * fz - dz * fx, hy = gH.y - YG - F.up;
  const rho = Math.atan2(hx, hy), hr = Math.hypot(hx, hy), zp = hz >= 0 ? TOE : HEEL; let tau = Math.asin(Math.max(-1, Math.min(1, hz / LS)));
  for (let n = 0; n < 3; n++) tau -= (LS * Math.sin(tau) + zp * (1 - Math.cos(tau)) - hz) / (LS * Math.cos(tau) + zp * Math.sin(tau));
  const e = LS * Math.cos(tau) + zp * Math.sin(tau) - hr, s = Math.max(-.012, Math.min(.1, e)), r = L.rotation;
  /* 몸만 돌려 던지는 중 (G.dl): 두 다리는 엉덩이째로 가던 쪽을 보고 달린다. 위에서 푼 다리를 통째로 그만큼 돌려서 몸 아래에 붙인다 */
  let ps = F.ps, ax = fx, az = fz, tx = 0, tz = 0; if (G.dl) { const c = Math.cos(G.dl), d = Math.sin(G.dl); ps += G.dl; ax = Math.sin(ps); az = Math.cos(ps); tx = gH.x * c + gH.z * d - gH.x; tz = gH.z * c - gH.x * d - gH.z; }
  L.quaternion.copy(gP).multiply(gQ.setFromEuler(gE.set(tau, ps, -rho, 'YZX')));
  gN.set(Math.sin(rho) * az, Math.cos(rho), -Math.sin(rho) * ax).multiplyScalar(s); gN.x += tx; gN.z += tz; L.position.copy(p0).add(gN.applyQuaternion(gP));
  if (cj > 1e-4) i ? r.set(r.x - cj * .2, r.y, r.z - cj * .13) : r.set(r.x + cj * .12, r.y, r.z + cj * .13);      /* 만세하며 뛰면 두 다리가 공중에서 살짝 벌어진다 */
  (i ? b.footR : b.footL).rotation.set(F.kick + cj * .4, 0, 0); F.ex = r.x; F.ey = r.y; F.ez = r.z; return e;      /* ex·ey·ez: soles가 「걸음이 놓은 다리 그대로인지」 알아보게 적어 둔다 */
}

/* 두 발을 놓는다: 디딘 발은 붙박은 자리에, 뗀 발은 다음에 디딜 자리로 옮기는 길 위에. 몸 높이까지 정해서 그 높이(뛰어오름 lift 포함)를 돌려준다.
   몸통의 기울기는 이 셈보다 먼저 정해 두어야 한다 (다리가 몸통에 매달려 있다). k = 걸음에 따른 몸 높이를 얼마나 쓸지 (만세하며 뛸 때 0) */
function plant(m, dt, lift, k) {
  const b = m.b, q = m.s, G = q.G, sc = G.sc, ya = G.a, sn = Math.sin(ya), cs = Math.cos(ya), gx = G.x + G.ox, gz = G.z + G.oz, body = b.body, y0 = body.userData.p0.y, duty = G.du, stride = G.st, mv = G.go, w = q.w;
  const toWorld = (F, x, z) => { F.X = gx + sc * (x * cs + z * sn); F.Z = gz + sc * (z * cs - x * sn); };
  body.position.y = y0 + lift + G.y * k; G.cj = k < 1 ? lift / .28 : 0;
  /* 발마다: 엉덩이 관절 바로 아래(hx, hz)가 제자리. 디딘 발은 붙박은 자리를 모델 기준으로 옮겨 본다 */
  for (let i = 0; i < 2; i++) {
    const F = G.f[i], leg = i ? b.legR : b.legL; gH.copy(leg.userData.p0).applyQuaternion(body.quaternion).add(body.position); F.hx = gH.x; F.hz = gH.z;
    if (!F.on) continue;
    if (G.rs) { F.cx = F.hx; F.cz = F.hz; F.ps = 0; }
    else if (G.gl) { F.cx += (F.hx - F.cx) * G.gl; F.cz += (F.hz - F.cz) * G.gl; F.ps *= 1 - G.gl; }      /* 실려 가는 중: 발은 몸에 매달려 따라가며 제자리로 모인다 */
    else { const rx = (F.X - gx) / sc, rz = (F.Z - gz) / sc; F.cx = rx * cs - rz * sn; F.cz = rx * sn + rz * cs; F.ps = turnOf(F.A - ya); }
    if (G.rs || G.gl) { toWorld(F, F.cx, F.cz); F.A = ya + F.ps; }
    F.up = 0; F.kick = 0; F.off = Math.hypot(F.cx - F.hx, F.cz - F.hz);
  }
  let busy = 0;
  for (let i = 0; i < 2; i++) {
    const F = G.f[i], O = G.f[1 - i], pr = turnOf(q.ph - i * Math.PI) / PI2, win = Math.abs(pr) <= duty / 2;
    if (F.on) {
      const ox = F.cx - F.hx, oz = F.cz - F.hz, fw = ox * Math.sin(F.ps) + oz * Math.cos(F.ps), lat = ox * Math.cos(F.ps) - oz * Math.sin(F.ps);
      const out = Math.abs(fw) > .35 || Math.abs(lat) > .13 || Math.abs(F.ps) > .6, home = !mv && F.off > .035 && O.on && (F.off > O.off || F.off === O.off && !i);
      if (!G.rs && (mv && !win || out || home)) { F.on = 0; F.u = 0; F.x = F.cx; F.z = F.cz; F.a = F.ps; F.l0 = 0; F.aim = -1; F.dx = G.mx; F.dz = G.mz; } else { if (F.off > .035) busy = 1; continue; }
    }
    /* 뗀 발: 디딜 자리(걷는 중이면 박자에 맞는 앞쪽, 멈추는 중이면 제자리)로 옮긴다 */
    busy = 1; let tx = F.hx, tz = F.hz, du = dt / .16; const aim = mv ? win ? 2 : 1 : 0;
    const veer = mv && G.mx * F.dx + G.mz * F.dz < .5;      /* 나아가는 쪽이 확 바뀜 (뒤로 되감기, 갑자기 뒤돌기) */
    if (F.u > 0 && (veer || aim !== F.aim && !(F.aim === 1 && aim === 2))) { F.x = F.cx; F.z = F.cz; F.a = F.ps; F.u = 0; F.l0 = F.up; } if (veer || !F.u) { F.dx = G.mx; F.dz = G.mz; } F.aim = aim;      /* 디딜 자리가 바뀜: 지금 자리에서 다시 */
    if (mv) {
      const at = Math.max(0, -(win ? pr : -duty / 2)) * stride, left = win ? 0 : ((-duty / 2 - pr) % 1 + 1) % 1; tx += G.mx * at; tz += G.mz * at;
      du = Math.min(left + G.dp > 1e-6 ? (1 - F.u) * G.dp / (left + G.dp) : 1 - F.u, dt / .09);
    }
    F.u = Math.min(1, F.u + du); const e = F.u * F.u * (3 - 2 * F.u); F.cx = F.x + (tx - F.x) * e; F.cz = F.z + (tz - F.z) * e; F.ps = F.a * (1 - e);
    if (F.u >= .985) { F.cx = tx; F.cz = tz; F.u = 1; F.on = 1; F.A = ya; F.ps = 0; F.up = 0; F.kick = 0; toWorld(F, F.cx, F.cz); F.off = Math.hypot(F.cx - F.hx, F.cz - F.hz); }
    else { const fast = sat(G.vm / 3); F.up = Math.max(Math.pow(Math.sin(Math.PI * F.u), .6) * (mv ? .025 + .045 * fast : .03), F.l0 * (1 - F.u) * (1 - F.u)); F.kick = mv ? Math.sin(Math.PI * Math.pow(F.u, .7)) ** 2 * .5 * fast : 0; }
  }
  G.busy = busy;
  /* 몸 높이: 달릴 때는 디딜 때 낮아지고 떠 있을 때 높아진다. 디딘 발이 땅에 안 닿을 만큼 높으면 그만큼 더 낮춘다 */
  const run = sat((.5 - duty) / .2), yc = -w * run * (.0285 + .0165 * Math.cos(2 * q.ph)); let low = 0;
  if (k > .5) { body.position.y = y0 + lift + yc * k; for (let i = 0; i < 2; i++) { const e = leg(m, i); if (G.f[i].on && e + .012 < low) low = e + .012; } }
  const yt = yc + (k > .5 ? low / k : 0); G.y = G.rs ? yt : Math.min(yt, G.y + (yt - G.y) * Math.min(1, dt * 40));      /* 낮출 때는 바로, 올릴 때는 부드럽게 */ body.position.y = y0 + lift + G.y * k; leg(m, 0); leg(m, 1);
  return lift + G.y * k;
}

/* 주인공: 걷기, 던지기, 만세, 머리카락과 치마와 날개의 출렁임. real = 조종해서 걷는 중 (막혀서 못 가면 제자리에서 헛달리지 않고 선다) */
export function poseHero(m, t, speed, throwT = 0, cheer = 0, real = false) {
  const K = m.m.userData.tick; if (K) { K.n++; K.t = t; K.fast = throwT > 0 ? 2.4 : 1; }      /* 던질 때는 팔이 빨리 올라간다 */
  const S = Math.sin, b = m.b, q = m.s, gap = t - (q.t ?? t), dt = Math.min(.1, Math.max(.001, gap)); q.t = t; const go = tread(m, dt, Math.max(0, speed), real, gap > .25 || gap < 0), ph = q.ph; const joy = q.joy = q.n ? q.joy + ((cheer ? 1 : 0) - q.joy) * Math.min(1, dt * 11) : cheer ? 1 : 0; q.n = 1; q.w += (Math.min(1, go / 5) - q.w) * Math.min(1, dt * 12); m.m.userData.coat?.move(q.w > .06 || throwT > 0 || cheer || q.G.busy); const w = q.w, i = 1 - w, s = S(ph), top = Math.abs(S(t * 6)), set = (n, x, y, z) => b[n].rotation.set(x, y, z);
  /* 몸통 기울기를 먼저 정하고(던질 때 숙이는 것까지), 그 몸통에 맞춰 두 발을 땅에 놓는다 */
  const tk = throwT > 0 ? 1 - Math.min(1, throwT) : -1; set('body', w * .07 + (tk < 0 ? 0 : .12 * sm(.22, .62, tk) * (1 - sm(.55, 1, tk))), 0, S(ph) * .035 * w + S(t * 1.6) * .008 * i); const hop = plant(m, dt, top * .28 * joy, 1 - joy);
  const v = (hop - q.y) / dt; q.y = hop; q.v += (Math.max(-2, Math.min(2, v)) - q.v) * Math.min(1, dt * 9); const lift = q.v * -.16; blink(b, q, dt);
  set('chest', 0, s * .09 * w, 0); b.chest.scale.set(1, 1, 1); b.chest.position.y = b.chest.userData.p0.y + S(t * 2.2) * .0035;
  set('head', -w * .04 + S(t * 1.7) * .02 * i, S(t * .5) * S(t * .23) * .22 * i - s * .06 * w, S(t * (w > .3 ? 5.5 : 1.3)) * .035);
  const sw = S(t * 2) * .035 * i; set('armL', -s * .75 * w, 0, sw + w * .08); set('armR', s * .75 * w, 0, -sw - w * .08); set('foreL', -.35 * w, 0, 0); set('foreR', -.35 * w, 0, 0);
  /* 던지기: 뒤로 젖혔던 팔이 앞으로 뻗고 아래로 따라 내려온다. 가슴은 팔보다 먼저 돌고, 반대쪽 팔이 균형을 잡는다 */
  if (throwT > 0) { const k = 1 - Math.min(1, throwT), a = sm(.22, .62, k), c = sm(.55, 1, k); set('armL', -2.75 + a * 1.35 + c * .75, 0, .1); set('foreL', -.95 * (1 - a) - .1, 0, 0); set('armR', .45 * (1 - c), 0, -.35 * (1 - c)); b.chest.rotation.y = -.3 * sm(0, .15, k) + a * .62 - c * .32; }
  /* 만세: 뛰어오를 때 팔이 쭉 올라가고 내려오며 조금 풀린다. 가슴을 펴고 고개를 들고, 두 다리는 공중에서 살짝 벌어진다 */
  if (joy > .001) { if (cheer) { set('armL', 0, 0, 1.42 + top * .4 + S(t * 6.7) * .05); set('armR', 0, 0, -1.42 - top * .4 + S(t * 6.7 + 1) * .05); set('foreL', 0, 0, .1 + S(t * 12 + .5) * .1); set('foreR', 0, 0, -.1 - S(t * 12) * .1); } b.chest.rotation.x -= .07 * joy; b.head.rotation.x -= (.05 + top * .07) * joy; }
  const h = S(ph + .9) * .1 * w, id = S(t * 2.1) * .025; set('hairL', w * .22, 0, id + h + lift); set('hairR', w * .22, 0, -id + h - lift); set('hairB', w * .3 + lift * .6 + id, 0, h * 1.2); set('hat', S(ph * 2) * .012 * w, 0, 0);
  set('skirt', w * .05 + id * .3, s * .05 * w, S(ph + .5) * .035 * w); set('cape', .04 + w * (.42 + S(t * 13) * .08) + Math.max(0, -lift) + id, 0, h * .5); const f = S(t * (w > .3 || cheer ? 14 : 5)) * (w > .3 || cheer ? .35 : .16); set('wingL', 0, .22 + f, 0); set('wingR', 0, -.22 - f, 0);
}

/* 서 있으면 발바닥이 땅에 닿게 올린다. 앉거나 눕거나 탈 때는 엉덩이 높이로 맞춰 두었으니 그대로 둔다. 자세를 다 잡은 뒤(다른 동작이 손댄 뒤)에 부른다.
   걸음이 놓은 그대로인 다리(own)는 마지막 몸통 자세에 맞춰 다시 풀어서, 몸을 흔들거나 기울여도 디딘 발이 제자리에 남게 한다.
   다른 동작이 가져간 다리는 걸음이 밀어 넣은 길이와 비틀림을 지워서, 그 동작이 정한 각도 그대로 보이게 한다.
   두 다리가 다 걸음 그대로면 서 있는 것이다: 함께 앞으로 나와 있어도 앉은 것으로 보지 않는다 */
export function soles(m) {
  const b = m.b, G = m.s.G; let own = G ? 1 : 0;
  if (G) { let low = 0;
    for (let i = 0; i < 2; i++) { const F = G.f[i], L = i ? b.legR : b.legL, r = L.rotation; if (r.x === F.ex) { const e = leg(m, i); if (F.on && e + .012 < low) low = e + .012; } else { own = 0; L.position.copy(L.userData.p0); if (r.y === F.ey && r.z === F.ez && (r.y || r.z)) r.set(r.x, 0, 0); } }
    if (own && low < 0 && !G.cj) { b.body.position.y += low; leg(m, 0); leg(m, 1); }      /* 몸이 기울어 디딘 발이 땅에 안 닿으면 몸을 그만큼 낮춘다 (뛰어오른 때는 빼고) */
  }
  const sit = Math.max(own ? 0 : Math.min(1, Math.max(0, Math.min(-b.legL.rotation.x, -b.legR.rotation.x) / .85)), Math.min(1, Math.abs(m.g.rotation.x) / .5)); m.g.position.y += -YG * m.g.scale.y * (1 - sit);
}

/* 주인공이 입을 그림 고르기: 그려 준 그림과 똑같이 입었으면 그 그림을 통째로, 섞어 입었으면 그림마다 필요한 조각만 가져온다 */
export const PIC = { bag: 'h_bag', cape: 'h_cape', bee: 'h_bee', butterfly: 'h_butterfly', long: 'h_long', pony: 'h_pony', bob: 'h_bob', bun: 'h_bun', curl: 'h_curl', ribbon: 'h_ribbon', straw: 'h_straw', beret: 'h_beret', bunny: 'h_bunny', wreath: 'h_wreath', wizard: 'h_wizard', crown: 'h_crown', fairy: 'h_fairy', gown: 'h_gown', overall: 'h_overall', hanbok: 'h_hanbok', rain: 'h_rain' };
/* 섞어 입기: 몸은 그림 하나(main)를 통째로 쓰고, 머리·모자·등에 멘 것은 다른 그림에서 빌려 와 그 몸에 맞춘다.
   FIT = 그림마다 [얼굴, 머리 위, 몸통]을 기본 소녀에 맞추는 크기(옆, 위, 앞)와 옮기기(위, 앞) */
const FIT = { bag: [[.964, .989, .978, .04, -.051], [.881, .967, .955, .064, -.04], [1.048, 1.009, .904, .025, .006]], bee: [[.85, .971, .94, .055, -.018], [.88, .981, .927, .025, -.01], [.962, 1.009, .9, -.01, .007]], beret: [[.914, .968, .992, .068, -.031], [.887, 1.026, .943, -.013, -.021], [.973, .989, .905, .002, .003]], bob: [[.939, .987, .914, .04, -.033], [.877, 1.008, .906, .009, -.031], [1.055, 1.025, .941, .007, .009]], bun: [[.982, .978, 1, .064, -.029], [.904, .996, .912, .018, -.007], [1.059, 1.008, .941, .009, .004]], bunny: [[.963, .978, .993, .076, .006], [.955, 1.044, .988, -.008, .007], [1.008, 1.02, .934, -.009, .005]], butterfly: [[.93, .973, .961, .079, -.029], [.923, .992, .956, .047, -.024], [.995, 1.011, .9, .003, -.006]], cape: [[.894, .989, .955, .057, -.049], [.868, .974, .941, .059, -.044], [1.041, .994, .874, .024, -.02]], crown: [[.876, .962, .945, .045, -.009], [.846, .97, .943, .031, -.006], [1.023, .996, .902, -.004, .032]], curl: [[1.023, .98, .929, .068, -.027], [.993, .951, .903, .095, -.015], [1.057, 1.015, .917, .016, .019]], fairy: [[1.003, .98, .987, .071, -.005], [.93, .972, .98, .075, -0], [1, 1, 1, 0, .005]], gown: [[.982, .99, 1.001, .04, .01], [.937, 1.018, .982, .004, .012], [1, 1, 1, 0, .026]], hanbok: [[.985, .978, .995, .065, .039], [.988, 1.005, 1.069, .019, .017], [1, 1, 1, 0, .037]], long: [[1.014, .968, .942, .05, -.013], [.945, .977, .94, .036, -.006], [1.019, 1.05, .906, .028, -.012]], overall: [[.92, .986, .965, .055, .002], [.875, .961, .91, .052, .014], [1, 1, 1, 0, .02]], pony: [[.95, .993, .971, .036, -.047], [.886, .965, .923, .07, -.034], [1.081, 1.006, .949, .017, .012]], rain: [[1.028, 1.023, 1.011, .04, -.019], [1.041, .989, .997, .07, -.013], [1, 1, 1, 0, .009]], ribbon: [[.955, 1.019, .944, .035, -.016], [.95, 1.008, .934, .04, -.011], [1.043, 1.028, .926, .017, .01]], straw: [[.866, .966, .958, .058, -.015], [.861, 1.011, .948, -.003, -.016], [.998, .986, .924, .005, .033]], wizard: [[.885, .986, .964, .038, -.013], [.882, 1.028, 1.003, -.02, -.03], [.949, .963, .9, .008, .007]], wreath: [[.913, .957, .969, .081, -.006], [.891, .983, .961, .028, -.003], [1.02, 1.011, .917, -.007, .014]] };
const then = (a, b) => [a[0] * b[0], a[1] * b[1], a[2] * b[2], a[3] * b[1] + b[3], a[4] * b[2] + b[4]], undo = a => [1 / a[0], 1 / a[1], 1 / a[2], -a[3] / a[1], -a[4] / a[2]], fitTo = (src, to, g) => then(FIT[src.slice(2)]?.[g] || [1, 1, 1, 0, 0], undo(FIT[to.slice(2)]?.[g] || [1, 1, 1, 0, 0]));
/* 얼굴 하나를 그 그림의 머리에 맞추기 (how = 그 머리를 다른 몸에 얹을 때) */
export const faceFit = (k, how) => { const f = undo(FIT[k.split(':')[0].slice(2)]?.[0] || [1, 1, 1, 0, 0]); return how ? then(f, how) : f; };
/* 머리띠처럼 머리에 딱 얹히는 것: [무엇]: { 머리: 그 머리 겉면에 얹히는 크기와 자리 } (gown = 작은 왕관, bee = 더듬이) */
const BAND = { ribbon: { bob: [1.09, 1.013, 1.003, .08, .028], long: [1.065, 1.005, 1.002, .057, .021], pony: [1.041, 1.006, 1.001, .065, .022], bun: [1.066, 1.002, 1.001, .067, .021], curl: [1.004, 1.015, 1.003, .011, .015], overall: [1.09, .999, 1, .079, .017] },
  bunny: { bob: [1.183, 1.009, 1, .095, -.004], long: [1.102, .992, .999, .091, .007], pony: [1.11, .998, 1.001, .089, .004], bun: [1.127, .996, 1, .091, .004], curl: [1.053, 1.014, 1.001, .035, 0], overall: [1.21, 1, 1, .094, -.004] },
  wreath: { bob: [1.038, 1.003, 1.031, .027, .02], long: [1.025, .996, .987, .006, -.003], pony: [1.025, .993, .985, .027, .026], bun: [.987, .993, .979, .012, .024], curl: [.921, .992, .996, .001, .017], overall: [1.071, .999, 1.001, .009, -.025] },
  gown: { bob: [.981, 1.02, 1.006, .067, .031], long: [.956, 1.011, 1.004, .045, .023], pony: [.925, 1.008, 1.002, .06, .026], bun: [.96, 1.007, 1.002, .053, .023], curl: [.884, 1.014, 1.006, .009, .013] },
  bee: { bob: [1.005, 1.008, 1.001, .038, .009], long: [.965, 1.005, 1.001, .009, .009], pony: [.967, 1.006, 1.001, .017, .008], bun: [.972, 1.004, 1.001, .019, .008], curl: [.872, 1.011, 1.001, -.023, .005], overall: [1.042, 1.002, 1.001, .028, .005], hanbok: [.991, .997, 1, -.013, .001], gown: [1.012, .993, 1, -.023, -.002], fairy: [.985, .993, 1, -.005, .001], hero: [.909, 1.002, 1, .011, .008] } };
const BRIM = { straw: [1.293, .25], wizard: [1.31, .218], beret: [1.487, .226] };
/* 날개는 몸 그림에 넣지 않고 따로 단다 (wings.js). 꿀벌은 더듬이만 그림에서 가져온다 */
const WING = /^(bee|butterfly)$/, OLD = /^(bag|cape|bee|butterfly)$/;      // 그림에 있던 네 가지. 나머지 등 장식은 backs.js가 몸에 따로 단다
export function mixOf(L) {
  const hat = L.hat || 'none', back = OLD.test(L.back) ? L.back : 'none', out = L.outfit || 'dress', hair = L.hair || 'twin', fly = WING.test(back), own = out === 'overall' && hair === 'bob', O = out !== 'dress' && PIC[out], H = hair !== 'twin' && !own && PIC[hair], A = hat !== 'none' && PIC[hat], B = back !== 'none' && !fly && PIC[back], main = O || H || A || 'hero';
  const hood = out === 'rain' && !A && hair === 'twin', S = H || (own || hood ? O : A || (out === 'overall' ? 'hero' : main)), feel = back === 'bee' && !A && !hood && PIC.bee, src = [...new Set([main, S, A, B, feel].filter(Boolean))];      // S = 머리카락을 가져올 그림
  return { main, base: S === 'hero', src: src.filter(k => k !== 'hero'), parts() {
    const R = [], all = l => Object.keys(TURNS).filter(k => l === 'hero' ? /^hero_/.test(k) : k.startsWith(l + ':')), nm = k => k.replace(/^hero_|^.*:/, ''), seat = l => BAND[l.slice(2)]?.[S.replace('h_', '')] || fitTo(l, S, 1), top = l => l === S ? head : head ? then(seat(l), head) : seat(l), head = S === main ? null : fitTo(S, main, 0), brim = A && S !== A && (hat !== 'beret' || hair === 'bun') && BRIM[hat], q = brim && top(A), hide = brim && [q[1] * (brim[0] - brim[1] * q[4] / q[2]) + q[3], brim[1] * q[1] / q[2]], take = (l, re, how, near, cut, bare) => { for (const k of all(l)) if (re.test(nm(k))) R.push([k, (how || cut || bare) && { how, near, cut, bare }]); };      // near = 깊이를 앞으로 당기는 정도 [뒤에서 볼 때, 앞에서 볼 때, 늘], cut = 모자 챙이 이루는 면 [높이, 기울기]. 그 위의 머리는 모자 속이라 그리지 않는다 ('head'·'body' = 머리만·몸만), bare = 머리핀을 뺐으니 핀이 그려진 겹은 쓰지 않는다
    take(main, /^base$/, null, 0, S !== main && 'body'); if (S !== main) take(S, /^base$/, head, 0, 'head'); take(main, /^(dress|gown|hanbok|fairy|overall|rain|shoe_.*)$/); if (hood) take(O, /^hood$/); const pins = /bun|curl/.test(hair) || (hair === 'twin' || !A) && !(hood && H); take(S, /^hair_/, head, 0, hide, !pins);
    if (pins) take(S, /^tie_/, head, 0, hide);
    const over = l => l !== S && (/straw|wizard|beret/.test(hat) ? [.55, .2, 0] : [.02, .02, .05]); if (A) take(A, /^hat_/, top(A), over(A)); else if (out === 'gown') take(O, /^hat_/, top(O), over(O)); if (B) { take(B, /^back_/, B === main ? null : fitTo(B, main, 2), B === 'h_cape' ? [.22, 0, .08] : [.3, .07, 0]); } if (feel) take(feel, /^antenna$/, top(feel), over(feel)); return R;
  } };
}
export const files = L => { const P = heroParts(L); return P.look ? [P.look] : [...new Set(P.base.map(k => COATS[k]).filter(Array.isArray).map(c => c[0].split(':')[0]))]; };      // 이 차림에 필요한 파일
export function heroParts(L) {
  const hat = L.hat || 'none', back = OLD.test(L.back) ? L.back : 'none', out = L.outfit || 'dress', hair = L.hair || 'twin', fly = WING.test(back), odd = [hat, back].filter(x => x !== 'none' && x !== 'butterfly'); if (out !== 'dress') odd.push(out); if (hair !== 'twin' && !(out === 'overall' && hair === 'bob')) odd.push(hair);
  if (!(out === 'overall' && hair === 'twin')) { if (!odd.length) return { plain: true, base: ['hero_base', 'hero_dress', 'hero_shoe_red', 'hero_hair_twin', 'hero_tie_bow'] }; if (odd.length === 1 && !/bee|bag|cape/.test(odd[0])) return { look: PIC[odd[0]] }; }
  const big = /straw|wizard|beret/.test(hat), hood = out === 'rain' && hat === 'none' && /twin|bob|long/.test(hair), K = ['base', out, 'hair_' + hair]; if (out === 'dress') K.push(/long|pony|bob|bun/.test(hair) || /ribbon|crown|wizard|straw/.test(hat) ? 'shoe_brown' : 'shoe_red');
  if (hair === 'twin') K.push(hood ? 'tie_knot' : 'tie_bow'); if (!hood && hat === 'none') { if (hair === 'pony') K.push('tie_pony'); if (hair === 'long') K.push('tie_side'); if (hair === 'bob') K.push('tie_one'); } if (hood) K.push('hood');
  if (hat !== 'none') K.push('hat_' + hat); else if (out === 'gown') K.push('hat_tiara'); if (back !== 'none' && !fly) K.push('back_' + back); if (back === 'bee' && hat === 'none' && !hood) K.push('antenna'); return { base: K.map(k => 'hero_' + k), cut: big && /bun|pony/.test(hair) ? 'hero_hair_' + hair : 0 };
}
