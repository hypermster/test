// 그림 껍질: 그려 준 그림을 3D 뼈대에 입힌다. 동물은 보는 쪽에 가장 가까운 그림을 고르고(wear), 주인공은 한 몸이 진짜로 돌면서 그림들이 이어서 섞인다(spin).
import * as THREE from './vendor/three.module.min.js';
import { CHARS, COATS, TURNS } from './chars.js';
import { unzip, waits, grab, faceFit } from './rig.js';
import { shape, VERT, LIDS } from './face.js';
import { FLAP } from './bare.js';
import { SHY } from './size.js';

/* ---------- 그림 불러오기 ---------- */
const TEX = {}, BLANK = document.createElement('canvas'); BLANK.width = BLANK.height = 1;     // 그림이 오기 전에는 투명하게 두어 받침 몸만 보인다
export function tex(i) {
  if (TEX[i]) { if (TEX[i].userData.bad) pull(TEX[i], i); return TEX[i]; } const t = TEX[i] = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.image = BLANK; t.needsUpdate = true;
  pull(t, i); return t;
}
function pull(t, i) { t.userData.bad = false; waits.push(t.userData.wait = new Promise(ok => { const im = new Image(); im.onload = () => { t.dispose(); t.image = im; t.userData.ok = true; t.needsUpdate = true; ok(); }; im.onerror = () => { t.userData.bad = true; ok(); }; im.src = `skins/${i}.webp`; })); }
export async function ready() { for (let n = -1; n !== waits.length;) { n = waits.length; await Promise.all(waits); await new Promise(k => setTimeout(k)); } }      // 받아 온 옷이 새 그림을 부르면 그것까지

/* ---------- 두 배 또렷한 그림 ----------
   처음에는 작은 그림으로 바로 뜨고, 화면에 보이는 것만 가만히 있을 때 하나씩 큰 그림(skins/2x)으로 바꿔 끼운다. 오래 안 보인 것은 치워서 메모리를 아낀다 */
const FINE = new Set('face t_hero rabbit puppy cat bear fox duck hamster squirrel sheep penguin deer hedgehog seal turtle unicorn tree cloud_good cloud_bad'.split(' '));
let big = null, clock = 0, coming = null, last = 0;
const bytes = t => t.image.width * t.image.height * 5.4, drop = u => { u.hi.dispose(); u.hi = null; };
export function sharpen(r, on, calm, now, room = 100e6) {
  big = on ? r : null; clock = now; if (!on || now - last < 350) return;
  if (coming?.im) { if (!calm) return; const { t, im } = coming, u = t.userData, h = t.clone(); coming = null; last = now; h.source = new THREE.Source(im); h.userData = { low: t }; h.needsUpdate = true; r.initTexture(h); u.hi = h; return; }
  if (coming) return; const L = Object.entries(TEX).filter(([i]) => FINE.has(i)).map(([i, t]) => [i, t, t.userData]), held = L.filter(q => q[2].hi).sort((a, b) => a[2].seen - b[2].seen); let sum = held.reduce((n, q) => n + bytes(q[2].hi), 0);
  while (sum > room && held.length && now - held[0][2].seen > 8000) { const u = held.shift()[2]; sum -= bytes(u.hi); drop(u); }
  const q = sum < room && L.filter(q => q[2].ok && !q[2].hi && !q[2].none && now - q[2].seen < 700).sort((a, b) => /^t_/.test(b[0]) - /^t_/.test(a[0]))[0]; if (!q) return;
  const c = coming = { t: q[1] }, im = new Image(), no = () => { q[2].none = 1; if (coming === c) coming = null; }; im.onload = () => (im.decode ? im.decode() : Promise.resolve()).then(() => { c.im = im; }, no); im.onerror = no; im.src = `skins/2x/${q[0]}.webp`;
}
/* 그리기 바로 앞에서 큰 그림이 있으면 그것을 쓴다 (작은 그림을 찍는 다른 화면은 그대로) */
const crisp = (r, M) => { const t = M.map; if (!t) return; const low = t.userData.low || t, u = low.userData; if (r === big) u.seen = clock; const w = r === big && u.hi || low; if (w !== t) M.map = w; };

/* ---------- 껍질 모양 풀기 ---------- */
const cache = {}, swap = n => n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('R') ? n.slice(0, -1) + 'L' : n;
function coat(k) {
  if (cache[k] !== undefined) return cache[k]; let c = COATS[k], W; if (!c) return null; if (Array.isArray(c)) { W = c[1]; c = COATS[c[0]]; } if (!c) return null; const RAW = c.raw, names = (CHARS[k] || CHARS.hero_base).b.map(b => b[0]), sw = names.map(n => Math.max(0, names.indexOf(swap(n)))), V = [];
  for (const v of c.v) {
    const { n, t } = v; let o = v.o; const nt = t * 3, p = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new Uint8Array(n * 4), w = new Float32Array(n * 4), cls = new Uint8Array(n), f = new Uint16Array(nt);
    const wide = (out, m, fn) => { for (let a = 0; a < m; a++) for (let i = 0, s = 0, q = o + a * n; i < n; i++) { const z = RAW[q + i] | RAW[q + n * m + i] << 8; s += (z >> 1) ^ -(z & 1); out[i * m + a] = fn(s, a); } o += n * m * 2; }, row = (out, m, fn) => { for (let a = 0; a < m; a++) for (let i = 0, s = 0; i < n; i++) { s = (s + RAW[o++]) & 255; out[i * m + a] = fn(s); } };
    wide(p, 3, s => s * c.s); wide(uv, 2, (s, a) => s / 8 / (a ? c.h : c.w)); row(si, 4, s => s); row(w, 4, s => s / 30); row(cls, 1, s => s); for (let i = 0, h = 0; i < nt; i++) { const s = h - (RAW[o + i] | RAW[o + nt + i] << 8); f[i] = s; if (s === h) h++; }
    if (W) for (let i = 0; i < n; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let j = 0; j < 4; j++) { const q = w[i * 4 + j], b = si[i * 4 + j] * 6; if (q) { X += q * (W[b] * x + W[b + 3]); Y += q * (W[b + 1] * y + W[b + 4]); Z += q * (W[b + 2] * z + W[b + 5]); } } p[i * 3] = X; p[i * 3 + 1] = Y; p[i * 3 + 2] = Z; }   // 다른 그림의 옷을 기본 소녀의 몸에 맞춘다
    const make = flip => { const P = p.slice(), S = si.slice(), F = f.slice(); if (flip) { for (let i = 0; i < n; i++) P[i * 3] *= -1; for (let i = 0; i < n * 4; i++) S[i] = sw[S[i]]; } else for (let i = 0; i < nt; i += 3) { F[i] = f[i + 1]; F[i + 1] = f[i]; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(S, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); g.setAttribute('cls', new THREE.BufferAttribute(cls, 1)); g.setIndex(new THREE.BufferAttribute(F, 1)); const plain = g; plain.setDrawRange(0, v.k * 3); let full = plain; if (v.k < t) { full = new THREE.BufferGeometry(); for (const a in g.attributes) full.setAttribute(a, g.attributes[a]); full.setIndex(g.index); } const q = v.m; return { a: flip ? -v.a : v.a, e: v.e, sit: v.r, g: [plain, full], see: q && { m: [0, 4, 8].map(i => new THREE.Vector4(flip ? -q[i] : q[i], q[i + 1], q[i + 2], q[i + 3])), b: new THREE.Vector4(...v.b) } }; };
    V.push(make(false)); if (Math.abs(v.a) > .2 && Math.abs(v.a) < 2.95) V.push(make(true));
  }
  return cache[k] = { V, i: c.i };
}

/* ---------- 한 몸으로 도는 껍질 풀기 ----------
   반쪽만 들어 있고 왼쪽은 뒤집어 만든다. 점마다 그림별로 (조금 옮길 거리, 그림 속 자리, 믿을 만함)이 있고, 그림은 세 줄이다: 받은 그림 그대로 / 팔 / 몸. 아래 두 줄은 앞의 것에 가렸던 자리를 이어 그린 것이라 팔을 흔들어도 자국이 남지 않는다. 가만히 있으면 첫 줄, 움직이면 제 줄을 쓴다. 두 그림 사이 각도에서는 둘을 이어서 섞는다. */
const spins = {}, got = {};
/* 옷마다의 도는 몸은 입을 때만 받아 온다 (turns/*.js). 오기 전이나 받지 못할 때는 그림을 바꿔 가며 보이는 껍질을 그대로 쓴다. */
const LOOK3D = new Set('h_bag h_bee h_beret h_bob h_bun h_bunny h_butterfly h_cape h_crown h_curl h_fairy h_gown h_hanbok h_long h_overall h_pony h_rain h_ribbon h_straw h_wizard h_wreath'.split(' ')), parts = look => Object.keys(TURNS).filter(k => k.startsWith(look + ':'));
export const turning = look => got[look]?.ok ? parts(look) : null, eyeAt = look => got[look]?.eye;
export function bring(look) {
  if (!LOOK3D.has(look)) return null; if (got[look]) return got[look].wait; const q = got[look] = {};
  q.wait = grab('turns/' + look).then(async ({ T, EYE, SIZE, DATA }) => { const t = tex('t_' + look); await t.userData.wait; if (!t.userData.ok) throw 0; const raw = await unzip(DATA, SIZE); for (const k in T) TURNS[k] = { ...T[k], raw, thin: 1 }; parts(look).forEach(turn); q.eye = EYE; return q.ok = true; }).catch(() => { delete got[look]; delete TEX['t_' + look]; return false; });
  waits.push(q.wait); return q.wait;
}
function turn(k) {
  if (spins[k]) return spins[k]; const c = TURNS[k]; if (!c) return null; const RAW_ = c.raw, names = CHARS.hero_base.b.map(b => b[0]), sw = names.map(n => Math.max(0, names.indexOf(swap(n)))), { m, c: mid, t } = c, h = m + mid, n = h + m, nt = t * 3, mi = i => i < m ? i + h : i < h ? i : i - h; let o = c.o;
  const wide = (out, N, s) => { for (let a = 0; a < 3; a++) for (let i = 0, v = 0, q = o + a * N; i < N; i++) { const z = RAW_[q + i] | RAW_[q + N * 3 + i] << 8; v += (z >> 1) ^ -(z & 1); out[i * 3 + a] = v * s; } o += N * 6; }, row = (out, N, d, fn) => { for (let a = 0; a < d; a++) for (let i = 0, v = 0; i < N; i++) { v = (v + RAW_[o++]) & 255; out[i * d + a] = fn(v); } };
  const p = new Float32Array(n * 3), si = new Uint8Array(n * 4), w = new Float32Array(n * 4), col = new Float32Array(n * 3), lay = new Uint8Array(n), f = new Uint16Array(nt * 2); wide(p, h, c.s); row(si, h, 4, v => v); row(w, h, 4, v => v / 30); row(col, h, 3, v => (v / 255) ** 2.2); row(lay, h, 1, v => v);
  for (let i = 0; i < m; i++) { const j = i + h; for (let a = 0; a < 3; a++) { p[j * 3 + a] = a ? p[i * 3 + a] : -p[i * 3]; col[j * 3 + a] = col[i * 3 + a]; } lay[j] = lay[i]; for (let a = 0; a < 4; a++) { si[j * 4 + a] = sw[si[i * 4 + a]]; w[j * 4 + a] = w[i * 4 + a]; } }
  const V = []; for (const g of c.v) {
    const E = new Float32Array(n * 3), T = new Float32Array(n * 3), k = new Float32Array(n); wide(E, n, 5e-4); row(k, n, 1, v => (v / 255) ** 2);
    const [a, e, r, z, dx, dy, dd, x0, y0, ox] = g, ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(e), se = Math.sin(e), cr = Math.cos(r), sr = Math.sin(r), D = 5.5 * c.z * Math.exp(dd), K = Math.exp(z) * 512 * .86 / c.z;      // 그림을 맞출 때 쓴 카메라 그대로
    for (let i = 0; i < n; i++) { const X = p[i * 3] + E[i * 3] - c.y[0], Y = p[i * 3 + 1] + E[i * 3 + 1] - c.y[1], Z = p[i * 3 + 2] + E[i * 3 + 2] - c.y[2], x = X * ca - Z * sa, q = X * sa + Z * ca, y = Y * ce - q * se, s = D / (D - Y * se - q * ce) * K; T[i * 3] = (((x * cr - y * sr) * s + 256 + dx * 512 - x0) * c.k + ox) / c.w; T[i * 3 + 1] = ((256 + dy * 512 - (x * sr + y * cr) * s - y0) * c.k + lay[i] * c.l) / c.h; T[i * 3 + 2] = k[i]; }
    V.push({ a, e, E, T }); if (Math.abs(Math.sin(a)) > .25) { const E2 = new Float32Array(n * 3), T2 = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const j = mi(i); for (let q = 0; q < 3; q++) { E2[i * 3 + q] = q ? E[j * 3 + q] : -E[j * 3]; T2[i * 3 + q] = T[j * 3 + q]; } } V.push({ a: -a, e, E: E2, T: T2 }); }
  }
  for (let i = 0, q = 0; i < nt; i++) { const z = RAW_[o + i] | RAW_[o + nt + i] << 8; q += (z >> 1) ^ -(z & 1); f[i] = q; f[nt + (i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i)] = mi(q); }
  if (FLAP[k]) { const b = atob(FLAP[k]); for (let i = 0; i < n; i++) if (b.charCodeAt(i >> 3) >> (i & 7) & 1) col[i * 3] = -1; }      // 머리카락 겹에 딸려 온 얼굴 조각
  /* 얼굴은 따로 그리므로(face.js) 이 몸에서는 머리 조각을 뺀다 */
  let keepF = f, ears = false; if (/base$/.test(k)) { const id = new Map(), up = [], to = new Int32Array(n), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let i = 0; i < n; i++) { const q = `${Math.round(p[i * 3] * 1e4)},${Math.round(p[i * 3 + 1] * 1e4)},${Math.round(p[i * 3 + 2] * 1e4)}`; if (!id.has(q)) { id.set(q, up.length); up.push(up.length); } to[i] = id.get(q); }
    for (let i = 0; i < f.length; i += 3) { const a = root(to[f[i]]); up[root(to[f[i + 1]])] = a; up[root(to[f[i + 2]])] = root(a); } const top = new Float32Array(up.length).fill(-9), side = new Float32Array(up.length).fill(9); for (let i = 0; i < n; i++) if (si[i * 4] === HEADS[0] || si[i * 4] === HEADS[1] || si[i * 4] === HEADS[1] + 1) { const r = root(to[i]); top[r] = Math.max(top[r], p[i * 3 + 1]); side[r] = Math.min(side[r], Math.abs(p[i * 3])); }
    const out = []; for (let i = 0; i < f.length; i += 3) if (top[root(to[f[i]])] < 1) out.push(f[i], f[i + 1], f[i + 2]); for (let r = 0; r < up.length; r++) if (top[r] > 1 && side[r] > .2 && side[r] < 9) ears = true; keepF = new Uint16Array(out); }
  V.sort((a, b) => a.a - b.a); const at = (x, d) => new THREE.BufferAttribute(x, d), A = { position: at(p, 3), skinIndex: at(si, 4), skinWeight: at(w, 4), col: at(col, 3), lay: at(new Float32Array(lay), 1) }, idx = at(keepF, 1); for (const v of V) { v.E = at(v.E, 3); v.T = at(v.T, 3); }
  const G = V.map((v, i) => { const g = new THREE.BufferGeometry(), b = V[(i + 1) % V.length]; for (const a in A) g.setAttribute(a, A[a]); g.setAttribute('ea', v.E); g.setAttribute('eb', b.E); g.setAttribute('ta', v.T); g.setAttribute('tb', b.T); g.setIndex(idx); return g; });
  return spins[k] = { V, G, ears, i: c.i, z: c.z, l: c.l / c.h, thin: !!c.thin };
}

/* ---------- 재질: 그림 색 그대로 (빛을 받지 않음). 높은 데서 내려다봐도 그림처럼 보이게 몸을 카메라 쪽으로 눕힌다 ---------- */
const HEAD = 'uniform float uYaw, uTilt, uBack, uMove;', TURN = `
  { float c_ = cos( uYaw ), s_ = sin( uYaw ); transformed.xz = vec2( transformed.x * c_ + transformed.z * s_, transformed.z * c_ - transformed.x * s_ ); }
  vec4 mvPosition = modelViewMatrix * vec4( transformed, 1. ), cp_ = projectionMatrix * vec4( mvPosition.xy, mvPosition.z - uBack, 1. ), o_ = modelViewMatrix * vec4( 0., 0., 0., 1. );
  { vec2 d_ = mvPosition.yz - o_.yz; float c_ = cos( uTilt ), s_ = sin( uTilt ); mvPosition.yz = o_.yz + vec2( d_.x * c_ + d_.y * s_, d_.y * c_ - d_.x * s_ ); }
  gl_Position = projectionMatrix * mvPosition; gl_Position.z = cp_.z / cp_.w * gl_Position.w;`;
const DYE = `
  uniform vec3 uRef[ 4 ], uTo[ 4 ]; uniform float uDye[ 4 ]; varying float vCls;
  float lum_( vec3 c ) { return dot( c, vec3( .2126, .7152, .0722 ) ); } float sat_( vec3 c ) { float m = max( c.r, max( c.g, c.b ) ); return ( m - min( c.r, min( c.g, c.b ) ) ) / ( m + .001 ); }
  float shine_( float l ) { return l < .11 ? l : .11 + .045 * ( 1. - exp( ( .11 - l ) / .045 ) ); }      // 머리카락 윤기보다 밝은 곳은 살과 만나는 경계: 더 밝게 물들이지 않는다
  vec3 dye( vec3 c ) { int k = int( vCls + .5 ); if ( k < 1 || uDye[ k ] < .5 ) return c; vec3 r = uRef[ k ], t = uTo[ k ]; float lc = lum_( c ), lr = lum_( r ), q = sat_( c ) / ( sat_( r ) + .001 );
    if ( k == 1 ) return c * mix( vec3( 1. ), t / r, smoothstep( .25, .7, q ) ); if ( k == 2 ) return mix( t * pow( shine_( lc ) / lr + .001, lum_( t ) > .2 ? .62 : .85 ), c, max( max( smoothstep( .28, .4, c.r ) * smoothstep( .76, .86, sat_( c ) ), smoothstep( .42, .55, c.r ) * smoothstep( .6, .72, sat_( c ) ) ), smoothstep( .24, .34, lc ) ) );
    vec3 dc = c - lc, dr = r - lr; float same = smoothstep( .55, .85, dot( dc, dr ) / ( length( dc ) * length( dr ) + 1e-4 ) ); vec3 full = t * pow( lc / lr + .001, .8 ); return mix( c, mix( vec3( lc ) , full, clamp( q * 1.25, 0., 1. ) ), same ); }`;
/* 살과 머리띠에 묻어 있는 원래 머리색도 고른 색으로 (눈썹과 눈은 그대로) */
const STRAY = `varying vec3 vOwn;
  vec3 stray( vec3 c, vec3 d ) { vec3 r = uRef[ 2 ], t = uTo[ 2 ]; float lc = lum_( c ), h = smoothstep( .97, .986, dot( c, r ) / ( length( c ) * length( r ) + 1e-4 ) ) * ( 1. - smoothstep( .13, .22, lc ) ) * step( .75, vOwn.y ) * ( 1. - smoothstep( .12, .18, vOwn.z ) ); return mix( d, uDye[ 2 ] < .5 ? c : t * pow( shine_( lc ) / lum_( r ) + .001, lum_( t ) > .2 ? .62 : .85 ), h ); }`;
/* 받침 몸을 지금 보이는 그림의 윤곽대로 오린다: 그림 사이의 틈만 메우고 밖으로는 삐져나오지 않게 */
const SEE = 'uniform vec4 uSee[ 3 ], uBox; uniform sampler2D uSkin; uniform float uCut, uHip, uMove; varying vec3 vSee; void see() { if ( uCut < .5 || uMove > .5 && vSee.y < uHip ) return; vec4 p_ = vec4( vSee, 1. ); vec2 q_ = vec2( dot( uSee[ 0 ], p_ ), dot( uSee[ 1 ], p_ ) ) / dot( uSee[ 2 ], p_ ); if ( q_.x < uBox.x || q_.y < uBox.y || q_.x > uBox.z || q_.y > uBox.w || textureLod( uSkin, q_, 0. ).a < .5 ) discard; vec2 r_ = 13. / vec2( textureSize( uSkin, 0 ) ); for ( int i = 0; i < 8; i ++ ) { float a_ = float( i ) * .7854; if ( textureLod( uSkin, q_ + r_ * vec2( cos( a_ ), sin( a_ ) ), 0. ).a < .5 ) discard; } }\n';
const BAYER = 'float ba_ = fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( .06711056, .00583715 ) ) ) );';
function mat(o, U, extra = {}) {
  const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...o }), dyed = !!extra.dye;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = HEAD + (o.map ? 'attribute float cls; varying float vCls; varying vec3 vWas, vNow;' : '') + (extra.life ? 'varying vec3 vLW;' : '') + (o.map && extra.cut ? 'varying float vY;' : '') + '\n' + s.vertexShader.replace('#include <project_vertex>', (o.map ? 'float wh_ = floor( cls / 16. + .01 ); vCls = cls - 16. * wh_; vWas = position; vNow = transformed;' : '') + (o.map && extra.cut ? 'vY = position.y;' : '') + (extra.life ? 'vLW = ( modelMatrix * vec4( transformed, 1. ) ).xyz;' : '') + TURN + (o.map ? 'if ( wh_ > .5 && ( wh_ > 1.5 ) != ( uMove > .5 ) ) gl_Position = vec4( 2., 2., 2., 1. );' : ''));
    if (extra.see) s.vertexShader = 'varying vec3 vSee;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSee = position;');
    let f = 'uniform float uFade' + (extra.see ? '' : ', uMove') + '; uniform vec3 uTint;' + (o.map ? 'varying vec3 vWas, vNow;' : '') + (extra.see ? SEE : '') + (dyed ? DYE : '') + (extra.life ? extra.life[0] : '') + (o.map && extra.cut ? 'varying float vY;' : '') + '\n' + s.fragmentShader; if (o.map && extra.cut) f = f.replace('void main() {', `void main() { if ( vY > ${extra.cut.toFixed(3)} ) discard;`); if (o.map) f = f.replace('void main() {', 'void main() { if ( uFade < .999 && uFade > -.999 ) { ' + BAYER + ' if ( uFade >= 0. ? ba_ > uFade : ba_ < 1. + uFade ) discard; } if ( uMove > .5 ) { vec3 a_ = dFdx( vNow ), b_ = dFdy( vNow ), c_ = dFdx( vWas ), d_ = dFdy( vWas ); if ( dot( a_, a_ ) > 3.2 * dot( c_, c_ ) || dot( b_, b_ ) > 3.2 * dot( d_, d_ ) ) discard; }');
    if (extra.see) f = f.replace('void main() {', 'void main() { see();'); s.fragmentShader = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + (dyed ? 'diffuseColor.rgb = dye( diffuseColor.rgb );' : '') + 'diffuseColor.rgb *= uTint;' + (extra.life ? extra.life[1] : ''));
  };
  m.customProgramCacheKey = () => 'coat' + !!o.map + dyed + !!extra.life + (o.map && extra.cut || '') + !!extra.see; return m;
}
/* 큰 모자를 쓰면 말총과 곱슬 뭉치를 챙 밑으로 내린다: [지금 꼭대기, 내린 꼭대기, 길이, 앞으로] */
const LOW = { pony: [1.75, 1.27, .74, .09], curl: [1.57, 1.25, .84, 0] } /* 머리 뼈, 눈 뼈 */, HEADS = ['head', 'eyeL'].map(n => CHARS.hero_base.b.findIndex(b => b[0] === n)), TAILS = ['hairL', 'hairR', 'hairB'].map(n => CHARS.hero_base.b.findIndex(b => b[0] === n));
/* 그림에서 얼굴이 있던 자리는 투명하게 비워 두었다 (색은 머리카락 색으로 이어 놓았다). 머리카락은 그 자리를 그리지 않고, 그림에 안 보이던 점은 bare.js가 알려 준다 (얼굴은 face.js) */
const BARE = cls => cls === 2 ? ' vec2 bare( vec4 c ) { float t = clamp( ( 1. - c.a ) * 1.335, 0., 1. ), l = smoothstep( .16, .26, c.g ), k = step( .48 * c.r, c.g ) * step( c.g, .86 * c.r ) * step( .5 * c.g, c.b ) * step( c.b, .92 * c.g ); return vec2( l, max( t, l * k ) ); }' : '';      // [머리카락 색이 아닌 만큼, 얼굴인 만큼]
/* 캐릭터에는 틈새 그늘을 옅게: 그림의 투명 칸에 세기를 적는다 (size.js의 SHY) */
const shyly = s => { s.uniforms.uShy = SHY; s.fragmentShader = 'uniform float uShy;\n' + s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = uShy;'); };
const shy = M => { const v = SHY.value; if (M.blending !== THREE.CustomBlending || M.blendAlpha === v) return; M.blendAlpha = v; M.blendSrcAlpha = v < 1 ? THREE.ConstantAlphaFactor : THREE.OneFactor; M.blendDstAlpha = v < 1 ? THREE.ZeroFactor : THREE.OneFactor; };
function spinMat(map, U, dye, cut, cls, thin, moved, low, hairy) {
  hairy = dye && hairy;
  const m = new THREE.MeshBasicMaterial({ toneMapped: false, map });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = HEAD + (moved ? 'uniform vec3 uSize, uPut; ' : '') + (hairy || cls === 2 ? 'varying vec3 vOwn; ' : '') + 'uniform float uMix; attribute vec3 ea, eb, ta, tb, col; attribute float lay; varying vec3 vTa, vTb, vCol; varying float vY, vL;' + '\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat tail = 0.;' + (hairy || cls === 2 ? ' vOwn = position;' : '') + ' transformed += mix( ea, eb, uMix );' + (moved ? ' transformed = transformed * uSize + uPut;' : '') + (low ? ` { vec4 k_ = step( abs( skinIndex - ${TAILS[1]}. ), vec4( 1.1 ) ); float t_ = dot( k_, skinWeight ); tail = t_; transformed.y = mix( transformed.y, ${low[1]} + ( transformed.y - ${low[0]} ) * ${low[2]}, t_ ); transformed.z += ${low[3].toFixed(2)} * t_; }` : '') + ` vTa = ta; vTb = tb; vCol = col; vY = ${Array.isArray(cut) ? `transformed.y - ${cut[1].toFixed(4)} * transformed.z - 9. * tail` : `dot( step( abs( skinIndex - ${HEADS[0]}. ), vec4( .1 ) ) + step( abs( skinIndex - ${HEADS[1] + .5} ), vec4( .6 ) ), skinWeight )`}; vL = lay;`).replace('#include <project_vertex>', TURN);
    s.fragmentShader = 'uniform float uMix, uKeep, uRow; uniform vec3 uTint; varying vec3 vTa, vTb, vCol; varying float vY, vL;' + BARE(cls) + (dye ? DYE.replace('varying float vCls;', `const float vCls = ${cls}.;`) : '') + (hairy ? STRAY : cls === 2 ? 'varying vec3 vOwn;' : '') + '\n' + s.fragmentShader.replace('void main() {', 'void main() {' + (!cut ? '' : cut === 'head' ? ' if ( vY < .3 ) discard;' : cut === 'body' ? ' if ( vY > .7 ) discard;' : ` if ( vY > ${cut[0].toFixed(4)} ) discard;`)).replace('#include <map_fragment>', `{ float a_ = max( vTa.z, 0. ) * ( 1. - uMix ), b_ = max( vTb.z, 0. ) * uMix, e_ = 6e-4 + .12 * uMix * ( 1. - uMix )${thin && cls === 1 ? ' * ( 1. - .95 * smoothstep( .0012, .004, a_ + b_ ) )' : ''}, ${thin ? 'ka_ = uKeep * ( 1. - smoothstep( .025, .28, uMix ) ), kb_ = uKeep * ( 1. - smoothstep( .025, .28, 1. - uMix ) )' : 'ka_ = uKeep * ( 1. - smoothstep( .1, .8, 4. * uMix * ( 1. - uMix ) ) ), kb_ = ka_'}; vec2 o_ = vec2( 0., vL * uRow );
      vec4 ta_ = mix( texture2D( map, vTa.xy ), texture2D( map, vTa.xy - o_ ), ka_ ), tb_ = mix( texture2D( map, vTb.xy ), texture2D( map, vTb.xy - o_ ), kb_ ); vec3 pa_ = ta_.rgb, pb_ = tb_.rgb; ${cls === 2 ? 'vec2 qa_ = bare( ta_ ), qb_ = bare( tb_ ); float w_ = smoothstep( .03, .09, vOwn.z ) * ( 1. - smoothstep( 1.29, 1.33, vOwn.y ) ); float d_ = mix( e_, 8e-4, w_ ), n_ = smoothstep( .284, .292, abs( vOwn.x ) ) * max( smoothstep( 1.1, 1.12, vOwn.y ), 1. - smoothstep( .89, .91, vOwn.y ) ); /* 얼굴보다 바깥이고 귀보다 위나 아래는 언제나 머리카락 */ if ( ( a_ * qa_.y + b_ * qb_.y + d_ * max( w_, clamp( - vCol.r, 0., 1. ) ) ) * ( 1. - n_ ) > .5 * ( a_ + b_ + d_ ) ) discard; a_ *= 1. - qa_.x; b_ *= 1. - qb_.x;' : ''} diffuseColor.rgb = ( pa_ * a_ + pb_ * b_ + ${cls === 2 ? 'vec3( 2.4, 1., .62 ) * clamp( vCol.g, .012, .042 )' : 'clamp( vCol, 0., 1. )'} * e_ ) / ( a_ + b_ + e_ ); }`).replace('#include <color_fragment>', (hairy ? 'diffuseColor.rgb = stray( diffuseColor.rgb, dye( diffuseColor.rgb ) );' : dye ? 'diffuseColor.rgb = dye( diffuseColor.rgb );' : '') + 'diffuseColor.rgb *= uTint;');
    shyly(s);
  };
  if (thin) m.side = THREE.DoubleSide;
  m.customProgramCacheKey = () => 'spin' + (thin ? 't' : '') + cls + (dye ? 'd' : '-') + (cut || '') + (moved ? 'm' : '') + (low || '') + (hairy ? 'h' : ''); return m;
}
/* 얼굴은 어느 쪽에서 봐도 모양이 바뀌지 않는 입체 하나 (face.js) */
const faceG = []; const headG = ears => { if (faceG[ears]) return faceG[ears]; if (!ears) { const g = headG(1).clone(); for (const a in headG(1).attributes) g.setAttribute(a, headG(1).attributes[a]); g.setIndex(new THREE.BufferAttribute(headG(1).index.array.slice(0, bald), 1)); const q = headG(1).attributes.position.array.slice(); for (let i = 0; i < q.length; i += 3) { const t = Math.max(0, Math.min(1, (Math.atan2(Math.abs(q[i]), q[i + 2]) - .9) / .5)), k = 1 - .09 * t * t * (3 - 2 * t); q[i] *= k; q[i + 2] *= k; } g.setAttribute('position', new THREE.BufferAttribute(q, 3)); return faceG[0] = g; }      /* 두건·긴 곱슬이 덮는 옆얼굴은 조금 안으로 */ const { P, UV, I, B, bald: q } = shape(); bald = q; const n = P.length / 3, g = new THREE.BufferGeometry(), si = new Uint8Array(n * 4), w = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = HEADS[0]; w[i * 4] = 1; } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals(); g.setAttribute('uv2_', new THREE.BufferAttribute(UV, 2)); g.setAttribute('brown', new THREE.BufferAttribute(B, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); return faceG[1] = g; }; let bald = 0;
function faceMat(U, dye) {
  const m = new THREE.MeshBasicMaterial({ toneMapped: false, map: tex('face') });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = HEAD + VERT + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = transformed * uSize + uPut + uOff; vF = uv2_; vBrown = brown;').replace('#include <project_vertex>', TURN + '\n { vec3 n_ = normalize( transformedNormal ); float c_ = cos( uTilt ), s_ = sin( uTilt ); n_.yz = vec2( n_.y * c_ + n_.z * s_, n_.z * c_ - n_.y * s_ ); vEdge = dot( n_, normalize( -mvPosition.xyz ) ); }');
    s.fragmentShader = 'uniform vec3 uTint;' + (dye ? DYE.replace('varying float vCls;', 'const float vCls = 1.;') : '') + s.fragmentShader.replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\n' + LIDS).replace('#include <map_fragment>', 'diffuseColor.rgb = lids( texture2D( map, vF ).rgb );').replace('#include <color_fragment>', (dye ? '{ vec3 c_ = diffuseColor.rgb; float l_ = lum_( c_ ), h_ = vBrown * ( 1. - smoothstep( .12, .26, l_ ) ); diffuseColor.rgb = mix( dye( c_ ), uDye[ 2 ] < .5 ? c_ : uTo[ 2 ] * pow( shine_( l_ ) / lum_( uRef[ 2 ] ) + .001, lum_( uTo[ 2 ] ) > .2 ? .62 : .85 ), h_ ); }' : '') + ' { float e_ = 1. - smoothstep( 0., .62, vEdge ); diffuseColor.rgb *= mix( vec3( 1. ), vec3( .8, .66, .6 ), e_ * e_ * .55 ); } diffuseColor.rgb *= uTint;');
    shyly(s);
  };
  m.customProgramCacheKey = () => 'face' + (dye ? 'd' : ''); return m;
}
const near = (V, a, cur, go) => { let b = 0, d = 9; V.forEach((v, i) => { if (go && v.sit) return; let x = Math.abs(Math.atan2(Math.sin(a - v.a), Math.cos(a - v.a))); if (i === cur) x -= .1; if (x < d) { d = x; b = i; } }); return b; };
const one = v => ({ value: v });
const LIFT = .16;                       // 발이 바닥에 묻히지 않게 깊이만 카메라 쪽으로 조금 당긴다
export const look = { pull: .3 };         // 그림과 그림 사이에서 몸을 얼마나 돌려 보일까 (0 = 그림에 딱 붙음)
/* m = 받침 몸(SkinnedMesh), keys = 입을 껍질들. dye(열쇠) = { ref, to, on } 바꿀 색, cut(열쇠) = 이 높이 위로는 자르기 (모자 속 머리) */
export const flat = (o, v) => o?.traverse(k => { const f = k.userData.coat?.fit; if (f) f.lift = v; });      // 지붕이나 이불 속에 들어가면 0: 몸을 앞으로 띄워 그리지 않는다
export function wear(m, keys, o = {}) {
  if (keys.every(turn)) return spin(m, keys, o);
  const C = keys.map(k => [coat(k), k]).filter(q => q[0]); if (!C.length) return m; const Z = COATS[keys[0]].z || 1, mid = Z / 2, crown = o.crown ? 1 : 0, tint = one(new THREE.Color('#fff')); let V0 = C[0][0].V;
  const U = { uYaw: one(0), uTilt: one(0), uBack: one(-LIFT * Z), uFade: one(1), uMove: one(0), uTint: tint, ...(o.life?.[2]) }, O = { ...U, uYaw: one(0), uFade: one(0) }, B = { ...U, uYaw: one(0), uBack: one(((o.back ?? .15) - LIFT) * Z), uFade: one(1) }, mats = [];
  const see = V0[0].see && !o.life; if (see) Object.assign(B, { uSee: one(V0[0].see.m), uBox: one(V0[0].see.b), uSkin: one(tex(C[0][0].i)), uCut: one(0), uHip: one(((h, l) => l ? Math.max(l, h) : 0)(m.skeleton.bones.find(b => b.name === 'head')?.userData.at.y || 0, Math.max(0, ...m.skeleton.bones.filter(b => /^leg/.test(b.name)).map(b => b.userData.at.y)))) }); const trim = v => { if (see) { B.uSee.value = v.see.m; B.uBox.value = v.see.b; B.uCut.value = B.uSkin.value.userData.ok ? 1 : 0; } };
  m.material = mat({ vertexColors: true }, B, { life: o.life, see: !!see }); mats.push(m.material);
  const pair = c => V0.map(v => c.V === V0 ? 0 : near(c.V, v.a, -1)).map((q, i) => c.V === V0 ? i : q);        // 다른 그림에서 온 조각은 가장 가까운 각도의 그림을 쓴다
  const L = C.map(([c, k]) => { const d = o.dye?.(k), cut = o.cut?.(k) || 0, bias = /^hero_back/.test(k) ? [.3, -.1] : /^hero_hat/.test(k) ? [.55, .2] : k === 'hero_hair_long' ? [.42, 0] : 0, own = bias && one(0), set = u => { if (bias) u = { ...u, uBack: own }; const M = mat({ map: tex(c.i), alphaTest: .5, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }, d ? { ...u, uRef: one(d.ref), uTo: one(d.to), uDye: one(d.on) } : u, { dye: d, life: o.life, cut }), s = new THREE.SkinnedMesh(c.V[0].g[crown], M); mats.push(M); s.bind(m.skeleton, m.bindMatrix); s.boundingSphere = m.boundingSphere || m.geometry.boundingSphere; s.castShadow = false; m.add(s); return s; }; const q = { c, bias, own, map: pair(c), a: set(U), b: set(O) }; q.b.visible = false; return q; });
  const put = (q, which, i) => { q[which].geometry = q.c.V[q.map[i]].g[crown]; }, st = { v: 0, next: 0, old: -1, f: 1, t: -1, frame: -1 }, p = new THREE.Vector3(), inv = new THREE.Matrix4(), wrap = x => Math.atan2(Math.sin(x), Math.cos(x)), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  /* 그림이 바뀔 때는 세 걸음: 앞 그림이 두 그림의 가운데 각도까지 돌고(0~.3), 눈코가 딱 겹친 채 섞이고(.3~.62), 새 그림이 제자리로 돈다(.62~1) */
  const eye = cam => p.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv.copy(m.matrixWorld).invert());
  const fit = { m, uYaw: B.uYaw, uTilt: U.uTilt, lift: 1, get back() { return LIFT * Z * fit.lift; } }, aim = (cam, frame) => {
    if (st.frame === frame && frame !== undefined) return; st.frame = frame; eye(cam); U.uBack.value = -fit.back; B.uBack.value = (o.back ?? .15) * Z - fit.back; const a = Math.atan2(p.x, p.z), el = Math.atan2(p.y - mid, Math.hypot(p.x, p.z)), turn = v => wrap(a - v.a) * (1 - (o.pull ?? look.pull)); st.v = st.next; const meet = st.old >= 0 ? V0[st.old].a + wrap(V0[st.v].a - V0[st.old].a) / 2 : 0, bend = (v, k) => { const t = turn(v); return t + (wrap(a - v.a) - wrap(meet - v.a) - t) * k; };
    const now = performance.now() / 1000, dt = Math.min(.1, Math.max(0, now - (st.t < 0 ? now : st.t))); st.t = now; if (st.old >= 0) st.f = Math.min(1, st.f + dt / .3); const go = st.old >= 0 ? sm(0, .3, st.f) * (1 - sm(.62, 1, st.f)) : 0, v = V0[st.v], w = st.old >= 0 && st.f < .46 ? V0[st.old] : v; U.uYaw.value = bend(v, go); B.uYaw.value = bend(w, go); U.uTilt.value = O.uTilt.value = B.uTilt.value = Math.max(0, el - v.e) * fit.lift; trim(w); if (see && go > .02) B.uCut.value = 0;
    if (st.old >= 0) { const g = Math.min(1, Math.max(0, (st.f - .3) / .32)); U.uFade.value = g; O.uFade.value = g - 1; O.uYaw.value = bend(V0[st.old], go); if (st.f >= 1) { st.old = -1; U.uFade.value = 1; for (const q of L) q.b.visible = false; } }
    const c = Math.cos(a); for (const q of L) if (q.bias) q.own.value = -(LIFT + (c < 0 ? -c * q.bias[0] : c * q.bias[1])) * Z * fit.lift;       // 등에 멘 것은 뒤에서 볼 때, 모자는 늘 머리보다 앞에 보이게
    const n = st.old >= 0 ? st.v : near(V0, a, st.v, U.uMove.value); if (n !== st.v) { st.next = n; st.old = st.v; st.f = 0; for (const q of L) { put(q, 'b', st.v); q.b.visible = true; put(q, 'a', n); } }
  };
  const all = [m, ...L.flatMap(q => [q.a, q.b])]; for (const s of all) { const f = s === m ? m.onBeforeRender : null; s.onBeforeRender = (r, sc, cam, ...z) => { shy(z[1]); crisp(r, z[1]); aim(cam, r.info.render.frame); f?.call(m, r, sc, cam, ...z); }; }
  m.userData.coat = {
    all, z: Z, fit, aim, tint: c => tint.value.set(c), move: v => U.uMove.value = v ? 1 : 0, dispose: () => mats.forEach(q => q.dispose()),
    snap(cam) { cam.updateMatrixWorld(); m.updateWorldMatrix(true, false); eye(cam); st.v = st.next = near(V0, Math.atan2(p.x, p.z), -1); st.old = -1; st.f = 1; U.uFade.value = 1; for (const q of L) { put(q, 'a', st.v); q.b.visible = false; } aim(cam); },
    swapTo(k) { const c = coat(k), q = L[0], a = V0[st.next].a; if (!c) return; V0 = q.c.V !== c.V ? c.V : V0; q.c = c; q.map = V0.map((_, i) => i); q.a.material.map = q.b.material.map = tex(c.i); st.v = st.next = near(V0, a, -1); st.old = -1; st.f = 1; U.uFade.value = 1; q.b.visible = false; put(q, 'a', st.next); },
  };
  return m;
}
const CLS = k => /base$/.test(k) ? 1 : /hair_/.test(k) ? 2 : /(dress|overall|rain|hood|hanbok|fairy|gown)$/.test(k) ? 3 : 0, wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
/* 한 몸이 진짜로 도는 옷 입히기: 보는 각도의 양옆 그림 둘을 각도만큼 섞는다. 그림이 있는 각도에서는 그 그림과 똑같다. */
function spin(m, keys, o) {
  const C = keys.map(turn), Z = C[0].z, tint = one(new THREE.Color('#fff')), p = new THREE.Vector3(), inv = new THREE.Matrix4(), st = { frame: -1 }, keep = one(1), limbs = m.skeleton.bones.filter(b => /^(arm|leg)[LR]$/.test(b.name)), mats = [m.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })];       // 받침 몸은 그림자만 드리운다
  const lead = keys.findIndex(k => /base$/.test(k) && o.cut?.(k) !== 'body'), faced = lead >= 0; const L = C.map((c, j) => { const k = keys[j], d = o.dye?.(k), put = o.put?.[k]?.how, bias = put && o.put[k].near, U = { uYaw: one(0), uTilt: one(0), uBack: one(-LIFT * Z), uMove: one(0), uTint: tint, uMix: one(0), uKeep: o.put?.[k]?.bare ? one(0) : keep, uRow: one(c.l) }; if (d) Object.assign(U, { uRef: one(d.ref), uTo: one(d.to), uDye: one(d.on) }); if (put) Object.assign(U, { uSize: one(new THREE.Vector3(put[0], put[1], put[2])), uPut: one(new THREE.Vector3(0, put[3], put[4])) }); const M = spinMat(tex(c.i), U, !!d, /base$/.test(k) ? 0 : o.cut?.(k) || 0, CLS(k), !!c.thin, !!put, o.low && LOW[k.split(':hair_')[1]], /base$|hat_(ribbon|bunny|tiara|wreath)$|antenna$/.test(k)), s = new THREE.SkinnedMesh(c.G[0], M); mats.push(M); s.bind(m.skeleton, m.bindMatrix); s.boundingSphere = m.boundingSphere || m.geometry.boundingSphere; s.castShadow = false; m.add(s); if (j === lead && o.cut?.(k) === 'head') s.visible = false; return { c, s, U, bias, i: 0 }; });
  let face = null; if (faced) { const k = keys[lead], d = o.dye?.(k), F = faceFit(k, o.put?.[k]?.how), U = { uYaw: L[lead].U.uYaw, uTilt: L[lead].U.uTilt, uBack: L[lead].U.uBack, uMove: one(0), uTint: tint, uSize: one(new THREE.Vector3(F[0], F[1], F[2])), uPut: one(new THREE.Vector3(0, F[3], F[4])), uOff: one(new THREE.Vector3()), uLid: one(0) }; if (d) Object.assign(U, { uRef: one(d.ref), uTo: one(d.to), uDye: one(d.on) }); const M = faceMat(U, !!d), s = new THREE.SkinnedMesh(headG(L[lead].c.ears ? 1 : 0), M), e = m.skeleton.bones[HEADS[1]]; mats.push(M); s.bind(m.skeleton, m.bindMatrix); s.boundingSphere = m.boundingSphere || m.geometry.boundingSphere; s.castShadow = false; m.add(s); face = { s, U, lid() { U.uLid.value = Math.max(0, Math.min(1, (1 - e.scale.y) / .9)); } }; }
  const eye = cam => p.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv.copy(m.matrixWorld).invert()), seg = (V, a) => { let b = V.length - 1; for (let i = 0; i < V.length; i++) if (V[i].a <= a) b = i; return b; };
  const fit = { m, uYaw: L[0].U.uYaw, uTilt: L[0].U.uTilt, lift: 1, get back() { return LIFT * Z * fit.lift; } }, aim = (cam, frame, now) => {
    if (st.frame === frame && frame !== undefined) return; st.frame = frame; eye(cam); const a = Math.atan2(p.x, p.z), el = Math.atan2(p.y - Z / 2, Math.hypot(p.x, p.z)), c = Math.cos(a); let mv = 0; for (const b of limbs) mv = Math.max(mv, Math.abs(b.rotation.x), Math.abs(b.rotation.y), Math.abs(b.rotation.z)); mv = Math.max(0, Math.min(1, (mv - .06) / .24)); keep.value = 1 - mv * mv * (3 - 2 * mv); face?.lid();
    for (const q of L) {
      const V = q.c.V, n = seg(V, a), i = now ? n : q.i, A = V[i], B = V[(i + 1) % V.length], gap = (B.a - A.a + 6.28319) % 6.28319; let t = wrap(a - A.a - gap / 2) / gap + .5; t = Math.max(0, Math.min(1, t)); t *= t * (3 - 2 * t); if (q.c.thin) t *= t * (3 - 2 * t);      // 옆 칸으로 넘어가는 순간에는 둘 다 같은 그림이라 표가 나지 않는다
      q.U.uMix.value = t; q.U.uTilt.value = Math.max(0, el - A.e * (1 - t) - B.e * t) * fit.lift; q.U.uBack.value = q.bias ? -(LIFT + q.bias[2] + (c < 0 ? -c * q.bias[0] : c * q.bias[1])) * Z * fit.lift : -fit.back; q.i = n; q.s.geometry = q.c.G[n];
    }
  };
  const all = [m, ...L.map(q => q.s), ...(face ? [face.s] : [])]; for (const s of all) { const f = s === m ? m.onBeforeRender : null; s.onBeforeRender = (r, sc, cam, ...z) => { shy(z[1]); crisp(r, z[1]); aim(cam, r.info.render.frame); f?.call(m, r, sc, cam, ...z); }; }
  m.userData.coat = { all, z: Z, fit, tint: c => tint.value.set(c), move() { }, dispose: () => mats.forEach(q => q.dispose()), snap(cam) { cam.updateMatrixWorld(); m.updateWorldMatrix(true, false); aim(cam, undefined, true); }, spin: true, face: face && { size: face.U.uSize.value, put: face.U.uPut.value } };
  return m;
}
// 몸에 다는 물건의 재질: 껍질과 똑같이 눕히고 돌려서 그림 겉면에 딱 붙어 보이게 한다
export function worn(fit, near = .05, M = new THREE.MeshLambertMaterial({ vertexColors: true })) {
  const U = { uYaw: fit.uYaw, uTilt: fit.uTilt, uBack: one(-fit.back - near), uHero: one(new THREE.Matrix4()), uInv: one(new THREE.Matrix4()) };
  M.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'uniform float uYaw, uTilt, uBack; uniform mat4 uHero, uInv;\n' + s.vertexShader.replace('#include <project_vertex>', `
  vec4 h_ = uInv * ( modelViewMatrix * vec4( transformed, 1. ) ); { float c_ = cos( uYaw ), s_ = sin( uYaw ); h_.xz = vec2( h_.x * c_ + h_.z * s_, h_.z * c_ - h_.x * s_ ); }
  vec4 mvPosition = uHero * h_, cp_ = projectionMatrix * vec4( mvPosition.xy, mvPosition.z - uBack, 1. ), o_ = uHero * vec4( 0., 0., 0., 1. );
  { vec2 d_ = mvPosition.yz - o_.yz; float c_ = cos( uTilt ), s_ = sin( uTilt ); mvPosition.yz = o_.yz + vec2( d_.x * c_ + d_.y * s_, d_.y * c_ - d_.x * s_ ); }
  gl_Position = projectionMatrix * mvPosition; gl_Position.z = cp_.z / cp_.w * gl_Position.w;`); };
  M.customProgramCacheKey = () => 'worn'; M.userData.aim = cam => { U.uBack.value = -fit.back - near * fit.lift; U.uHero.value.multiplyMatrices(cam.matrixWorldInverse, fit.m.matrixWorld); U.uInv.value.copy(U.uHero.value).invert(); }; M.userData.near = v => near = v; return M;
}
export const snap = (o, cam) => o.traverse(q => q.userData.coat?.snap(cam));
