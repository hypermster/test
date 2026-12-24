// 그림 껍질: 그려 준 그림을 각도마다 그대로 3D 뼈대에 입힌다. 보는 쪽에 가장 가까운 그림을 고르고, 바뀔 때는 살짝 섞는다.
import * as THREE from './vendor/three.module.min.js';
import { CHARS, COATS } from './chars.js';
import { RAW } from './rig.js';

/* ---------- 그림 불러오기 ---------- */
const TEX = {}, waits = []; const BLANK = document.createElement('canvas'); BLANK.width = BLANK.height = 1;     // 그림이 오기 전에는 투명하게 두어 받침 몸만 보인다
export function tex(i) {
  if (TEX[i]) return TEX[i]; const t = TEX[i] = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.image = BLANK; t.needsUpdate = true;
  waits.push(new Promise(ok => { const im = new Image(); im.onload = () => { t.dispose(); t.image = im; t.userData.ok = true; t.needsUpdate = true; ok(); }; im.onerror = () => ok(); im.src = `skins/${i}.webp`; })); return t;
}
export const ready = () => Promise.all(waits);

/* ---------- 껍질 모양 풀기 ---------- */
const cache = {}, swap = n => n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('R') ? n.slice(0, -1) + 'L' : n;
function coat(k) {
  if (cache[k] !== undefined) return cache[k]; let c = COATS[k], W; if (!c) return cache[k] = null; if (Array.isArray(c)) { W = c[1]; c = COATS[c[0]]; } const names = (CHARS[k] || CHARS.hero_base).b.map(b => b[0]), sw = names.map(n => Math.max(0, names.indexOf(swap(n)))), V = [];
  for (const v of c.v) {
    const { n, t } = v; let o = v.o; const nt = t * 3, p = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new Uint8Array(n * 4), w = new Float32Array(n * 4), cls = new Uint8Array(n), f = new Uint16Array(nt);
    const wide = (out, m, fn) => { for (let a = 0; a < m; a++) for (let i = 0, s = 0, q = o + a * n; i < n; i++) { const z = RAW[q + i] | RAW[q + n * m + i] << 8; s += (z >> 1) ^ -(z & 1); out[i * m + a] = fn(s, a); } o += n * m * 2; }, row = (out, m, fn) => { for (let a = 0; a < m; a++) for (let i = 0, s = 0; i < n; i++) { s = (s + RAW[o++]) & 255; out[i * m + a] = fn(s); } };
    wide(p, 3, s => s * c.s); wide(uv, 2, (s, a) => s / 8 / (a ? c.h : c.w)); row(si, 4, s => s); row(w, 4, s => s / 30); row(cls, 1, s => s); for (let i = 0, h = 0; i < nt; i++) { const s = h - (RAW[o + i] | RAW[o + nt + i] << 8); f[i] = s; if (s === h) h++; }
    if (W) for (let i = 0; i < n; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let j = 0; j < 4; j++) { const q = w[i * 4 + j], b = si[i * 4 + j] * 6; if (q) { X += q * (W[b] * x + W[b + 3]); Y += q * (W[b + 1] * y + W[b + 4]); Z += q * (W[b + 2] * z + W[b + 5]); } } p[i * 3] = X; p[i * 3 + 1] = Y; p[i * 3 + 2] = Z; }   // 다른 그림의 옷을 기본 소녀의 몸에 맞춘다
    const make = flip => { const P = p.slice(), S = si.slice(), F = f.slice(); if (flip) { for (let i = 0; i < n; i++) P[i * 3] *= -1; for (let i = 0; i < n * 4; i++) S[i] = sw[S[i]]; } else for (let i = 0; i < nt; i += 3) { F[i] = f[i + 1]; F[i + 1] = f[i]; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(S, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); g.setAttribute('cls', new THREE.BufferAttribute(cls, 1)); g.setIndex(new THREE.BufferAttribute(F, 1)); const plain = g; plain.setDrawRange(0, v.k * 3); let full = plain; if (v.k < t) { full = new THREE.BufferGeometry(); for (const a in g.attributes) full.setAttribute(a, g.attributes[a]); full.setIndex(g.index); } return { a: flip ? -v.a : v.a, e: v.e, g: [plain, full] }; };
    V.push(make(false)); if (Math.abs(v.a) > .2 && Math.abs(v.a) < 2.95) V.push(make(true));
  }
  return cache[k] = { V, i: c.i };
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
  vec3 dye( vec3 c ) { int k = int( vCls + .5 ); if ( k < 1 || uDye[ k ] < .5 ) return c; vec3 r = uRef[ k ], t = uTo[ k ]; float lc = lum_( c ), lr = lum_( r ), q = sat_( c ) / ( sat_( r ) + .001 );
    if ( k == 1 ) return c * mix( vec3( 1. ), t / r, smoothstep( .25, .7, q ) ); if ( k == 2 ) return mix( t * pow( lc / lr + .001, lum_( t ) > .2 ? .62 : .85 ), c, max( smoothstep( .28, .4, c.r ) * smoothstep( .6, .72, sat_( c ) ), smoothstep( .24, .34, lc ) ) );
    vec3 dc = c - lc, dr = r - lr; float same = smoothstep( .55, .85, dot( dc, dr ) / ( length( dc ) * length( dr ) + 1e-4 ) ); vec3 full = t * pow( lc / lr + .001, .8 ); return mix( c, mix( vec3( lc ) , full, clamp( q * 1.25, 0., 1. ) ), same ); }`;
const BAYER = 'float ba_ = fract( dot( floor( mod( gl_FragCoord.xy, 4. ) ), vec2( .5, .25 ) ) + fract( gl_FragCoord.x * .125 + gl_FragCoord.y * .0625 ) * .999 );';
function mat(o, U, extra = {}) {
  const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...o }), dyed = !!extra.dye;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = HEAD + (o.map ? 'attribute float cls; varying float vCls;' : '') + (extra.life ? 'varying vec3 vLW;' : '') + (o.map && extra.cut ? 'varying float vY;' : '') + '\n' + s.vertexShader.replace('#include <project_vertex>', (o.map ? 'float wh_ = floor( cls / 16. + .01 ); vCls = cls - 16. * wh_;' : '') + (o.map && extra.cut ? 'vY = position.y;' : '') + (extra.life ? 'vLW = ( modelMatrix * vec4( transformed, 1. ) ).xyz;' : '') + TURN + (o.map ? 'if ( wh_ > .5 && ( wh_ > 1.5 ) != ( uMove > .5 ) ) gl_Position = vec4( 2., 2., 2., 1. );' : ''));
    let f = 'uniform float uFade; uniform vec3 uTint;' + (dyed ? DYE : '') + (extra.life ? extra.life[0] : '') + (o.map && extra.cut ? 'varying float vY;' : '') + '\n' + s.fragmentShader; if (o.map && extra.cut) f = f.replace('void main() {', `void main() { if ( vY > ${extra.cut.toFixed(3)} ) discard;`); if (o.map) f = f.replace('void main() {', 'void main() { if ( uFade < .999 && uFade > -.999 ) { ' + BAYER + ' if ( uFade >= 0. ? ba_ > uFade : ba_ < 1. + uFade ) discard; }');
    s.fragmentShader = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + (dyed ? 'diffuseColor.rgb = dye( diffuseColor.rgb );' : '') + 'diffuseColor.rgb *= uTint;' + (extra.life ? extra.life[1] : ''));
  };
  m.customProgramCacheKey = () => 'coat' + !!o.map + dyed + !!extra.life + (o.map && extra.cut || ''); return m;
}
const near = (V, a, cur) => { let b = 0, d = 9; V.forEach((v, i) => { let x = Math.abs(Math.atan2(Math.sin(a - v.a), Math.cos(a - v.a))); if (i === cur) x -= .1; if (x < d) { d = x; b = i; } }); return b; };
const one = v => ({ value: v });
const LIFT = .16;                       // 발이 바닥에 묻히지 않게 깊이만 카메라 쪽으로 조금 당긴다
export const look = { pull: .3 };         // 그림과 그림 사이에서 몸을 얼마나 돌려 보일까 (0 = 그림에 딱 붙음)
/* m = 받침 몸(SkinnedMesh), keys = 입을 껍질들. dye(열쇠) = { ref, to, on } 바꿀 색, cut(열쇠) = 이 높이 위로는 자르기 (모자 속 머리) */
export function wear(m, keys, o = {}) {
  const C = keys.map(k => [coat(k), k]).filter(q => q[0]); if (!C.length) return m; const Z = COATS[keys[0]].z || 1, mid = Z / 2, crown = o.crown ? 1 : 0, tint = one(new THREE.Color('#fff')); let V0 = C[0][0].V;
  const U = { uYaw: one(0), uTilt: one(0), uBack: one(-LIFT * Z), uFade: one(1), uMove: one(0), uTint: tint, ...(o.life?.[2]) }, O = { ...U, uYaw: one(0), uFade: one(0) }, B = { ...U, uYaw: one(0), uBack: one(((o.back ?? .15) - LIFT) * Z), uFade: one(1) }, mats = [];
  m.material = mat({ vertexColors: true }, B, { life: o.life }); mats.push(m.material);
  const pair = c => V0.map(v => c.V === V0 ? 0 : near(c.V, v.a, -1)).map((q, i) => c.V === V0 ? i : q);        // 다른 그림에서 온 조각은 가장 가까운 각도의 그림을 쓴다
  const L = C.map(([c, k]) => { const d = o.dye?.(k), cut = o.cut?.(k) || 0, bias = /^hero_back/.test(k) ? [.3, -.1] : /^hero_hat/.test(k) ? [.55, .2] : k === 'hero_hair_long' ? [.42, 0] : 0, own = bias && one(0), set = u => { if (bias) u = { ...u, uBack: own }; const M = mat({ map: tex(c.i), alphaTest: .5, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }, d ? { ...u, uRef: one(d.ref), uTo: one(d.to), uDye: one(d.on) } : u, { dye: d, life: o.life, cut }), s = new THREE.SkinnedMesh(c.V[0].g[crown], M); mats.push(M); s.bind(m.skeleton, m.bindMatrix); s.boundingSphere = m.boundingSphere || m.geometry.boundingSphere; s.castShadow = false; m.add(s); return s; }; const q = { c, bias, own, map: pair(c), a: set(U), b: set(O) }; q.b.visible = false; return q; });
  const put = (q, which, i) => { q[which].geometry = q.c.V[q.map[i]].g[crown]; }, st = { v: 0, next: 0, old: -1, f: 1, t: -1, frame: -1 }, p = new THREE.Vector3(), inv = new THREE.Matrix4(), wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
  const eye = cam => p.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv.copy(m.matrixWorld).invert());
  const aim = (cam, frame) => {
    if (st.frame === frame && frame !== undefined) return; st.frame = frame; eye(cam); const a = Math.atan2(p.x, p.z), el = Math.atan2(p.y - mid, Math.hypot(p.x, p.z)), turn = v => wrap(a - v.a) * (1 - (o.pull ?? look.pull)); st.v = st.next;
    const now = performance.now() / 1000, dt = Math.min(.1, Math.max(0, now - (st.t < 0 ? now : st.t))); st.t = now; const v = V0[st.v]; U.uYaw.value = B.uYaw.value = turn(v); U.uTilt.value = O.uTilt.value = B.uTilt.value = Math.max(0, el - v.e);
    if (st.old >= 0) { st.f = Math.min(1, st.f + dt / .14); U.uFade.value = st.f; O.uFade.value = st.f - 1; O.uYaw.value = turn(V0[st.old]); if (st.f >= 1) { st.old = -1; U.uFade.value = 1; for (const q of L) q.b.visible = false; } }
    const c = Math.cos(a); for (const q of L) if (q.bias) q.own.value = -(LIFT + (c < 0 ? -c * q.bias[0] : c * q.bias[1])) * Z;       // 등에 멘 것은 뒤에서 볼 때, 모자는 늘 머리보다 앞에 보이게
    const n = near(V0, a, st.v); if (n !== st.v) { st.next = n; st.old = st.v; st.f = 0; for (const q of L) { put(q, 'b', st.v); q.b.visible = true; put(q, 'a', n); } }
  };
  const all = [m, ...L.flatMap(q => [q.a, q.b])]; for (const s of all) { const f = s === m ? m.onBeforeRender : null; s.onBeforeRender = (r, sc, cam, ...z) => { aim(cam, r.info.render.frame); f?.call(m, r, sc, cam, ...z); }; }
  m.userData.coat = {
    all, z: Z, tint: c => tint.value.set(c), move: v => U.uMove.value = v ? 1 : 0, dispose: () => mats.forEach(q => q.dispose()),
    snap(cam) { cam.updateMatrixWorld(); m.updateWorldMatrix(true, false); eye(cam); st.v = st.next = near(V0, Math.atan2(p.x, p.z), -1); st.old = -1; st.f = 1; U.uFade.value = 1; for (const q of L) { put(q, 'a', st.v); q.b.visible = false; } aim(cam); },
    swapTo(k) { const c = coat(k), q = L[0], a = V0[st.next].a; if (!c) return; V0 = q.c.V !== c.V ? c.V : V0; q.c = c; q.map = V0.map((_, i) => i); q.a.material.map = q.b.material.map = tex(c.i); st.v = st.next = near(V0, a, -1); st.old = -1; st.f = 1; U.uFade.value = 1; q.b.visible = false; put(q, 'a', st.next); },
  };
  return m;
}
export const snap = (o, cam) => o.traverse(q => q.userData.coat?.snap(cam));
