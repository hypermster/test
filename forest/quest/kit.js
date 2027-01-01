// 모험들이 함께 쓰는 도구
import { SCR } from '../size.js';
import * as THREE from '../vendor/three.module.min.js';
import { light, leafMat, Clay, SHAPES, MAT, mesh, prim, TREES, PROPS, decoMesh, animalMesh } from '../models.js';
import { tr } from '../lang.js';
import { MEDAL } from '../quest.js';
export { THREE, Clay, SHAPES, MAT, mesh, prim, TREES, PROPS, decoMesh, animalMesh, tr };
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), int = n => Math.random() * n | 0, pick = a => a[int(a.length)];
/* 글자나 화면 크기가 바뀌었을 때만 너비를 다시 잰다 (매번 재면 달릴 때 버벅인다) */
export const wideOf = d => { const k = SCR.w + d.className + d.textContent; if (d.wideK !== k || !d.wideW) { d.wideK = k; d.wideW = d.offsetWidth; } return d.wideW; };
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const RAIN = ['#ff7f7a', '#ffb04d', '#ffe27a', '#8fd68a', '#7fc8f0', '#b79af0'];
const O = new THREE.Object3D(), C = new THREE.Color();
// 줍는 별 (한 번에 그리기)
export function stars(c, n = 170, s = .34) {
  const m = new THREE.InstancedMesh(SHAPES.star, MAT.gold, n), L = []; m.frustumCulled = false; m.castShadow = true; c.g.add(m);
  return {
    list: L, add(x, y, z) { if (L.length < n) L.push({ x, y, z, p: rnd(6) }); },
    step(dt, T, q, r = 1, pull = 2.2) {
      for (let i = L.length - 1; i >= 0; i--) { const a = L[i], dx = q.x - a.x, dy = q.y - a.y, dz = q.z - a.z, d = Math.hypot(dx, dy, dz); if (d < r) { c.star(1); L.splice(i, 1); } else if (d < pull) { const k = Math.min(1, dt * 9); a.x += dx * k; a.y += dy * k; a.z += dz * k; } }
      for (let i = 0; i < n; i++) { const a = L[i]; if (a) { O.position.set(a.x, a.y + Math.sin(T * 3 + a.p) * .08, a.z); O.rotation.set(0, T * 2.4 + a.p, 0); O.scale.setScalar(s); } else { if (i > (m.last ?? n)) break; O.scale.setScalar(0); } O.updateMatrix(); m.setMatrixAt(i, O.matrix); } m.last = L.length; m.instanceMatrix.needsUpdate = true;
    },
  };
}
// 같은 모양 여러 개를 한 번에: list = [{x,y,z,a,s,c}]
export function many(c, geo, mat, list, shadow = true) { if (!list.length) return null; const m = new THREE.InstancedMesh(geo, leafMat(geo, mat), list.length); list.forEach((p, i) => { O.position.set(p.x, p.y || 0, p.z); O.rotation.set(p.rx || 0, p.a || 0, p.rz || 0); Array.isArray(p.s) ? O.scale.set(...p.s) : O.scale.setScalar(p.s ?? 1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); if (p.c) m.setColorAt(i, C.set(p.c)); }); m.castShadow = shadow; light(m); m.receiveShadow = false; m.computeBoundingSphere(); c.g.add(m); return m; }
export const hideAt = (m, i) => { O.scale.setScalar(0); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.instanceMatrix.needsUpdate = true; };
export const plain = (col, o = {}) => new THREE.MeshLambertMaterial({ color: col, ...o });
export function solid(c, geo, col, p, s = 1, o = {}) { const m = new THREE.Mesh(typeof geo === 'string' ? prim[geo] : geo, plain(col, o)); m.position.set(...p); Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s); m.castShadow = true; m.userData.tint = true; (c.g || c).add(m); return m; }
// 폭신한 구름 발판
export const puff = (w, col = '#ffffff', low = '#dfeefb') => { const b = new Clay(); for (const [x, y, z, r] of [[0, -.1, 0, .62], [.62, -.16, .1, .46], [-.62, -.16, .08, .48], [.3, -.2, .32, .42], [-.32, -.2, .34, .42], [.02, -.34, -.1, .5], [1.02, -.22, 0, .3], [-1.02, -.22, 0, .3]]) b.add('mid', y < -.18 ? low : col, [x * w, y, z], [r * w * .95, r * .62, r * .9]); return b.build(); };
// 친구들이 지나온 길을 따라 줄서기
export function follow(c) {
  const path = [], L = []; return { list: L, add(a) { L.push(a); }, step(dt) { const h = c.hero, q = path[0]; if (!q || Math.hypot(q.x - h.x, q.z - h.z) > .25) { path.unshift({ x: h.x, z: h.z }); if (path.length > 120) path.pop(); } L.forEach((a, k) => { const p = path[Math.min(path.length - 1, 5 + k * 4)], d = Math.hypot(p.x - a.x, p.z - a.z); if (d > .35) c.goto(a, p.x, p.z, d > 4 ? 14 : 8, dt); else a.moving = false; c.draw(a, dt); }); } };
}
// 화면을 어둡게 덮고 빛나는 곳만 뚫는다. lights = [{x,y,z,r}]
export function darkness(c, col = '#1b1f4d') {
  const N = 20, U = { uL: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, uD: { value: new THREE.Color(col) }, uK: { value: 1 }, uA: { value: 1 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, blending: THREE.MultiplyBlending, vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = vec4( position.xy, 0., 1. ); }',
    fragmentShader: `varying vec2 v; uniform vec4 uL[${N}]; uniform vec3 uD; uniform float uK, uA; void main(){ float l = 0.; for( int i = 0; i < ${N}; i++ ){ if( uL[i].z <= 0. ) continue; vec2 d = ( v - uL[i].xy ) * vec2( uA, 1.28 ); l = max( l, uL[i].w * ( 1. - smoothstep( uL[i].z * .45, uL[i].z, length( d ) ) ) ); } vec3 warm = mix( vec3( 1. ), vec3( 1., .95, .8 ), .6 ); gl_FragColor = vec4( mix( vec3( 1. ), mix( uD, warm, l ), uK ), 1. ); }` }));
  m.frustumCulled = false; m.renderOrder = 900; c.g.add(m); const V = new THREE.Vector3(), t = {};
  return { mesh: m, set k(v) { U.uK.value = v; }, get k() { return U.uK.value; }, light(list, cam) { U.uA.value = cam.aspect; const f = 1 / Math.tan(cam.fov * Math.PI / 360); for (let i = 0; i < N; i++) { const q = list[i], u = U.uL.value[i]; if (!q || q.r <= 0) { u.z = 0; continue; } V.set(q.x, q.y ?? 1, q.z); const d = V.distanceTo(cam.position); V.project(cam); u.set(V.x, V.y, q.r * f / d, q.k ?? 1); } } };
}
export const over = m => { m.renderOrder = 950; m.material.depthTest = true; m.material.transparent = true; return m; };       // 어둠 위에서도 빛나게

// 셋, 둘, 하나, 출발! 세는 동안 참을 돌려준다
export function count(c, go) { const d = document.createElement('div'); d.className = 'cnt'; c.ui.append(d); c.ui.classList.add('counting'); let t = 3.2, n = 4; return dt => { if (t <= -.8) return false; t -= dt; const k = Math.max(0, Math.ceil(t)); if (k < n) { n = k; d.textContent = k || go; if (!k) { const u = [...go].reduce((a, q) => a + (q.charCodeAt() > 0x2e7f ? 1.02 : .66), 0), v = Math.min(SCR.w, SCR.h), f = Math.min(clamp(v * .3, 110, 220), Math.max(SCR.w * .84 / u, clamp(v * .11, 40, 70))); d.style.fontSize = f + 'px'; d.style.webkitTextStrokeWidth = Math.max(9, Math.min(18, f * .17)) + 'px'; } d.classList.remove('pop'); void d.offsetWidth; d.classList.add('pop'); k ? c.sfx.note(72, .15) : c.sfx.cheer(); } if (t <= 0) c.ui.classList.remove('counting'); if (t <= -.8) d.remove(); return t > 0; }; }
// 큰 글씨가 좁은 화면을 넘지 않게
export function bigFit(d, text, w = SCR.w) { const n = Math.max(...text.split(/[ \u00ad]/).map(q => [...q].reduce((a, k) => a + (k.charCodeAt() > 0x2e7f ? 1.02 : .7), 0))), fs = w * .86 / n; if (fs < clamp(Math.min(SCR.w, SCR.h) * .11, 44, 84)) d.style.fontSize = fs + 'px'; }
// 화면 가운데에 잠깐 뜨는 큰 글씨
export function shout(c, text, low) { c.ui.querySelectorAll('.cnt.small').forEach(e => e.remove()); const d = document.createElement('div'); d.className = 'cnt small pop' + (low ? ' dn' : ''); d.textContent = text; bigFit(d, text); c.ui.append(d); if (c.end) document.getElementById('msg').classList.add('off'); setTimeout(() => under(d)); setTimeout(() => d.remove(), 900); }
/** 설명 말풍선이 떠 있으면 큰 글씨를 그 바로 아래에 놓는다 */
export function under(d) { const m = document.getElementById('msg'); if (d.classList.contains('dn') || m.classList.contains('off')) return; const b = m.offsetTop + m.offsetHeight; d.style.inset = `${b + 10}px 0 auto`; }
// 타고 앉은 자세
export function ride(h, wide = 0, up = 0) { const b = h.b; b.legL.rotation.set(-1.35 + wide * .5, 0, wide * .55); b.legR.rotation.set(-1.35 + wide * .5, 0, -wide * .55); b.footL.rotation.set(0, 0, 0); b.footR.rotation.set(0, 0, 0); if (up) { b.armL.rotation.set(0, 0, 1.9); b.armR.rotation.set(0, 0, -1.9); } else { b.armL.rotation.set(-.85, 0, 0); b.armR.rotation.set(-.85, 0, 0); } b.foreL.rotation.set(-.3, 0, 0); b.foreR.rotation.set(-.3, 0, 0); }
// 너비 w, 앞뒤 d, 높이 hh인 판이 화면에 꼭 들어오게 카메라를 놓는다. a = 내려다보는 각도, up = 위쪽 글자 자리만큼 밀기
export function frame(c, l, e, x, z, w, d, hh = 1.5, a = 1, up = 0) { const f = Math.tan(c.cam.fov * Math.PI / 360), k = Math.max(w / 2 / (f * c.cam.aspect) + d / 2 * Math.cos(a), (d / 2 * Math.sin(a) + hh / 2 * Math.cos(a)) / f + d / 2 * Math.cos(a) * .5); l.set(x, hh * .3, z - up * k); e.set(x, hh * .3 + Math.sin(a) * k, z - up * k + Math.cos(a) * k); return k; }
/* 바닥의 네모(와 높은 점들)가 화면의 r = [왼, 위, 오른, 아래] 안에 꼭 들어오게 하는 카메라 자리. a = 내려다보는 각도, yw = 옆으로 도는 각도. k가 같으면 다시 세지 않는다 */
export const flat4 = (w, d, z0 = 0, y = 0) => [[-w / 2, 0, z0 - d / 2], [w / 2, 0, z0 - d / 2], [-w / 2, 0, z0 + d / 2], [w / 2, 0, z0 + d / 2], [0, y, z0 - d / 2]];
export function fitter(c) {
  const { sin, cos, max, min, PI } = Math; let was = '', out = null;
  return (key, P0, a, r, yw = 0) => {
    const k0 = [key, SCR.w, SCR.h, c.cam.fov, yw, ...r].join(); if (k0 === was) return out; const cy = cos(yw), sy = sin(yw), pts = P0.map(([x, y, z]) => [x * cy - z * sy, y, x * sy + z * cy]); const w = SCR.w, hh = SCR.h, f = Math.tan(c.cam.fov * PI / 360), asp = w / hh, sa = sin(a), ca = cos(a), X0 = r[0] / w * 2 - 1, X1 = r[2] / w * 2 - 1, Y0 = 1 - r[3] / hh * 2, Y1 = 1 - r[1] / hh * 2; let k = 26, lx = 0, lz = 0;
    for (let n = 0; n < 50; n++) { let u0 = 9, u1 = -9, v0 = 9, v1 = -9; for (const [x, y, z] of pts) { const dz = z - lz, dep = k - y * sa - dz * ca, u = (x - lx) / (dep * f * asp), v = (y * ca - dz * sa) / (dep * f); u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v); } const q = max((u1 - u0) / (X1 - X0), (v1 - v0) / (Y1 - Y0)); k *= 1 + (q - 1) * .8; lx += ((u0 + u1) / 2 - (X0 + X1) / 2) * k * f * asp * .8; lz -= ((v0 + v1) / 2 - (Y0 + Y1) / 2) * k * f / sa * .8; }
    const bk = (x, z) => [x * cy + z * sy, z * cy - x * sy], p = bk(lx, lz), q = bk(lx, lz + ca * k); was = k0; return out = { l: [p[0], 0, p[1]], e: [q[0], sa * k, q[1]] };
  };
}
export const own = m => { m.userData.own = true; return m; }, once = m => { m.userData.geo = true; return m; };   // 모험이 끝나면 함께 치울 것: own = 모양과 색, once = 모양만
export const tallNow = () => SCR.w < SCR.h;
// 둘레에 나무와 꽃 심기: in(x, z)가 참인 자리는 비운다
export function garden(c, r0, r1, n, trees, skip = () => false) { const P = {}; for (let k = 0; k < n; k++) { const a = rnd(6.283), r = rnd(r0, r1), x = Math.cos(a) * r, z = Math.sin(a) * r * .9; if (skip(x, z)) continue; (P[trees[k % trees.length]] ??= []).push({ x, z, s: rnd(.8, 1.35), a: rnd(6) }); } for (const k in P) many(c, c.G3((TREES[k] ? 't' : 'p') + k, () => (TREES[k] || PROPS[k])().build()), MAT.soft, P[k]); }
export const petals = (c, r0, r1, n, cols, skip = () => false) => { const L = []; for (let k = 0; k < n; k++) { const a = rnd(6.283), r = rnd(r0, r1), x = Math.cos(a) * r, z = Math.sin(a) * r; if (!skip(x, z)) L.push({ x, y: .1, z, rx: -1.35, a: 0, rz: rnd(6), s: rnd(.13, .24), c: pick(cols) }); } return many(c, SHAPES.flower, new THREE.MeshLambertMaterial(), L, false); };

/* ---------- 끝없는 도전 ---------- */
// 같은 씨앗이면 언제나 같은 차례로 나오는 수: 둘이 겨룰 때 똑같은 길을 만든다
export function seeded(n) { let a = n | 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return { hit: p => f() < p, r: (a, b) => a + f() * (b - a), pick: L => L[f() * L.length | 0] }; }
// 지금 기록과 다음 목표를 보여 주고, 목표를 넘는 순간 축하한다. c.aims = [{ v, m: 메달 번호 | best | name: 겨루는 사람 }]
export const aimIcon = (c, q) => q.m ? c.icon('medal', 'm' + q.m) : c.icon('crown', q.name ? 'rival' : 'mine'), aimText = q => q.m ? MEDAL[q.m - 1] : q.name || tr('내 최고 기록');
export function race(c) {
  const L = c.aims; let at = 0, hot = false;
  return v => {
    while (at < L.length && v >= L[at].v) { const q = L[at++], h = c.hero; hot ||= !q.m; c.sfx.win(); c.burst(h.x, (h.y || 0) + 1.6, h.z, 22, 'star', RAIN, 6, .22); shout(c, q.m ? tr('{0}!', tr(MEDAL[q.m - 1])) : q.name ? q.me ? tr('내 기록 추월!') : tr('{0} 추월!', q.name) : tr('신기록!')); }
    const q = L[at]; c.num(`<span class="now${hot ? ' hot' : ''}">${c.fmt(v)}</span>${q ? `<span class="aim">${aimIcon(c, q)}${c.fmt(q.v)}</span>` : ''}`);
  };
}
// 목표가 있는 자리에 뜨는 이름표
export const aimTags = c => c.aims.map(q => { const d = c.tag(`${aimIcon(c, q)}<span>${q.m ? tr(aimText(q)) : aimText(q)} ${c.fmt(q.v)}</span>`); d.classList.add('aim'); return { q, d }; });
