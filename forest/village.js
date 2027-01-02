// 우리 마을 꾸미기: 등급, 물건 고르기, 놓아 보기, 색 바꾸기, 길과 울타리 그리기, 앉고 타기
import { SCR } from './size.js';
import * as THREE from './vendor/three.module.min.js';
import { MAT, DECOS, ANIMALS, decoMesh, finely, Clay, SHAPES } from './models.js';
import { land } from './lush.js';
import { boardPics, totalStars } from './album.js'; import { framePic } from './town/askalbum.js';
import { breadShelf, breadHop } from './bread.js'; import { potStand, nextPot } from './potstand.js';
import { META, SURF, lay, KINDS, byKind, RANKS, rankOf, newAt, PAL, PALN, defCol } from './shop/index.js';
import { sizeOf, MOVE, HORSE } from './shop/big.js';
import { ride } from './quest/kit.js';
import { tr } from './lang.js';
import { allHearts } from './friends.js'; import { seen } from './town/tricks.js';
import { ENDS } from './tale.js'; import { HOUSES } from './style/index.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
const LIVE = /^(carousel|balloon|g_ring|y_swing|y_seesaw|y_round|y_ferris|h_rock|y_spring|w_tube|p_board|g_bake|ask_frame|d_mypot)$/, BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
// 앉거나 탈 수 있는 것 [높이, 앞으로, 이름, 옆으로 떨어진 자리들]
const SEAT = { bench: [.5, .05, '앉기', [-.4, .4]], b_lady: [.9, -.05, '앉기', [0]], h_chair: [.56, .02, '앉기', [0]], h_sofa: [.62, .1, '앉기', [-.38, .38]], h_rock: [.68, .02, '앉기', [0]], h_stool: [.44, 0, '앉기', [0]], mushroom: [.8, 0, '앉기', [0]], h_throne: [.62, .05, '앉기', [0]], w_shell: [.56, .1, '앉기', [0]], d_moon: [.42, .1, '앉기', [.2]], bow_bench: [.58, .08, '앉기', [-.4, .4]], pal_log: [.76, 0, '앉기', [-.38, .44]], trk_paw: [.47, .16, '앉기', [0]], s_melon: [1.02, .44, '앉기', [0]], h_bed: [.72, .2, '눕기', [0]], h_hammock: [.68, 0, '눕기', [0]], w_sunbed: [.42, .3, '눕기', [0]], y_swing: [.52, 0, '타기', [-.5, .5]], y_spring: [1.12, -.1, '타기', [0]], y_bike: [1, -.35, '타기', [0]], y_car: [.66, -.14, '타기', [0]], y_ball: [.72, 0, '올라가기', [0]], y_seesaw: [.72, 0, '타기', [1.16]], y_round: [.42, .75, '타기', [0]], w_tube: [.04, -.02, '타기', [0]], tramp: [.5, 0, '뛰기', [0]], carousel: [HORSE[0], HORSE[1], '타기', [0]], balloon: [.18, 0, '타기', [0]] };
// 앉으면 엉덩이가 자리에 닿게 그만큼 내린다. 서서 타는 것은 그대로. 눕는 것: [뒤로 눕는 각, 도는 각, 다리, 높이, 발 자리]
const HIP = .52, STANDING = /^(tramp|balloon|y_ball|w_tube)$/, LIE = { h_bed: [-1.02, 0, -.5, .84, .42], h_hammock: [-1.42, Math.PI / 2, 0, 1.12, .82], w_sunbed: [-.72, 0, -.85, .24, -.16] };

export function makeVillage(c) {
  const { S, $, hero, hint, sfx, burst, save, icon, thumb, modal, input } = c;
  let M = [], baked = null, picked = -1, drag = false, brush = null, lastP = null, kind = 'tree', dirty = '', news = 0, seat = null, near = null; const surf = { path: null, fence: null }, pan = { x: 0, z: 2, on: false, px: 0, py: 0 };
  const ST = c.ST, packOf = k => /^pack:/.test(DECOS[k]?.[3] || '') ? DECOS[k][3].slice(5) : '', ownHouse = k => !HOUSES[k].price ? !HOUSES[k].pack || !!S.pack[HOUSES[k].pack] : !!S.homes[k]; let trial = null, spin = 0;      // trial = 사기 전에 해 보는 집 모양
  const colOf = (k, i) => META[k]?.cols?.[i ?? defCol(k)] || '', ghost = () => S.deco.find(d => d.ghost), nm = k => tr(DECOS[k][0]);
  const points = () => Object.values(S.lv).reduce((a, l) => a + Math.min(20, l - 1) * 2, 0) + Object.values(S.badge).reduce((a, b) => a + (b & 1) + (b >> 1 & 1) + (b >> 2 & 1), 0) + Object.values(S.adv).reduce((a, r) => a + r.s.reduce((p, q) => p + q, 0), 0) + Object.keys(S.dex).length + Object.keys(S.crown).length + Object.keys(S.bug || {}).length + Object.keys(S.sec || {}).length;
  const radius = () => 17 + Math.min(12, (S.rank - 1) * .8), cap = () => Math.min(160, 40 + S.rank * 8);

  /* ---------- 등급 ---------- */
  function rankUp() { const r = rankOf(points()); if (r > S.rank) { for (let q = S.rank + 1; q <= r; q++) { news = r; newAt(q).forEach(k => S.fresh[k] = 1); } S.rank = r; save(); } }
  function tell() {
    const L = Object.keys(S.fresh).filter(k => META[k]?.lv <= S.rank).sort((a, b) => META[b].lv - META[a].lv), n = L.length; news = 0; sfx.win(); burst(hero.x, 2, hero.z, 26, 'star', undefined, 5); hero.cheer = 1.6;
    modal(`<h2>${tr('마을 등급 {0}!', S.rank)}</h2><p>${tr('마을이 더 넓어지고, 새 물건 {0}가지를 살 수 있어요.', n)}</p><div class="news">${L.slice(0, 8).map(k => `<img alt="${nm(k)}" src="${thumb('d', k)}">`).join('')}</div><div class="row"><button class="btn soft" data-k="no">${tr('나중에')}</button><button class="btn" data-k="go">${tr('꾸미러 가기')}</button></div>`, k => { if (k === 'go') { kind = META[L[0]].t; c.openSheet('deco'); } });
  }

  /* ---------- 놓인 물건 ---------- */
  // 그네와 시소는 매달린 부분이 따로 움직인다
  const limbs = {}; function moving(m, d) { const Q = MOVE[d.k], c = colOf(d.k, d.c), s = sizeOf(d.k), g = limbs[d.k + c] ??= [Q.body, Q.limb].map(f => finely(() => f(c)).build().scale(s, s, s)); m.geometry = g[0]; m.userData.part = Q.at.map(p => { const q = new THREE.Mesh(g[1], MAT.soft); q.castShadow = q.receiveShadow = true; q.position.set(p[0] * s, p[1] * s, p[2] * s); m.add(q); return q; }); }
  function place(d, i) { const m = DECOS[d.k] ? decoMesh(d.k, colOf(d.k, d.c)) : new THREE.Object3D(); if (MOVE[d.k]) moving(m, d); if (d.k === 'p_board') boardPics(m); if (d.k === 'ask_frame') framePic(m); m.position.set(d.x, 0, d.z); m.rotation.y = d.r; c.world().add(m); M[i] = m; if (d.k === 'g_bake') breadShelf(m, S); if (d.k === 'd_mypot') potStand(m, d, S, i); }
  function relay(t) { const w = c.world(); if (surf[t]) { w.remove(surf[t]); surf[t].children.forEach(o => o.dispose()); } surf[t] = lay(S[t]); w.add(surf[t]); if (t === 'path') weed(); }
  // 길이나 물건이 놓인 자리의 들꽃과 풀은 숨긴다 (치우면 다시 보인다)
  function weed() {
    land.open?.([...Object.keys(S.path).map(p => { const [x, z] = p.split(',').map(Number); return { x, z, r: .74 }; }), ...S.deco.map(d => ({ x: d.x, z: d.z, r: Math.max(.45, (META[d.k]?.r || .3) * 1.05, d.k === 'picnic' || d.k === 'y_sand' ? 1.2 : 0) }))]);
    const gone = land.holes.filter(q => q.r < 2);
    for (const o of c.world().children) { if (!o.isInstancedMesh || (o.material !== MAT.flower && o.material !== MAT.grass)) continue; const A = o.instanceMatrix.array, K = o.userData.all ??= A.slice(); A.set(K); for (let i = 0; i < A.length; i += 16) { const x = K[i + 12], z = K[i + 14]; if (S.path[Math.round(x) + ',' + Math.round(z)] || S.deco.some(d => { const r = META[d.k]?.r || (d.k === 'picnic' || d.k === 'y_sand' ? 1.1 : .3); return Math.abs(d.x - x) < r && Math.abs(d.z - z) < r; }) || gone.some(q => Math.hypot(q.x - x, q.z - z) < q.r)) A[i] = A[i + 5] = A[i + 10] = A[i + 1] = A[i + 2] = A[i + 4] = A[i + 6] = A[i + 8] = A[i + 9] = 0; } o.instanceMatrix.needsUpdate = true; }
  }
  // 꾸미는 중이 아닐 때는 움직이지 않는 물건을 구역마다 한 덩어리로 합쳐 가볍게 그린다
  let parts = {}; const poked = new Map();
  function bake(on) {
    if (baked) { c.world().remove(baked); baked.children.forEach(o => o.geometry.dispose()); baked = null; } parts = {}; poked.clear(); M.forEach(m => { m.visible = true; m.scale.setScalar(1); }); if (!on) return;
    const by = {}; S.deco.forEach((d, i) => { if (DECOS[d.k] && !LIVE.test(d.k) && !d.ghost) (by[(M[i].geometry.userData.leafy ? 'l' : '') + Math.floor(d.x / 12) + ',' + Math.floor(d.z / 12)] ??= []).push(i); }); baked = new THREE.Group();
    for (const [key, L] of Object.entries(by)) { const leafy = key[0] === 'l'; /* 잎 그림이 있는 것은 잎끼리 모은다 */
      let nv = 0, ni = 0; for (const i of L) { nv += M[i].geometry.attributes.position.count; ni += M[i].geometry.index.count; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), K = new Float32Array(nv * 3), I = new Uint32Array(ni), U = leafy && new Float32Array(nv * 2); let v = 0, q = 0;
      for (const i of L) { const m = M[i], g = m.geometry, p = g.attributes.position.array, n = g.attributes.normal.array, k = Math.cos(m.rotation.y), s = Math.sin(m.rotation.y); for (let j = 0; j < p.length; j += 3) { const o = v * 3 + j; P[o] = p[j] * k + p[j + 2] * s + m.position.x; P[o + 1] = p[j + 1]; P[o + 2] = -p[j] * s + p[j + 2] * k + m.position.z; N[o] = n[j] * k + n[j + 2] * s; N[o + 1] = n[j + 1]; N[o + 2] = -n[j] * s + n[j + 2] * k; } K.set(g.attributes.color.array, v * 3); if (U) U.set(g.attributes.uv.array, v * 2); const ix = g.index.array; for (let j = 0; j < ix.length; j++) I[q + j] = ix[j] + v; parts[i] = [by, q, ix]; q += ix.length; v += p.length / 3; m.visible = false; }
      const g = new THREE.BufferGeometry(); for (const i of L) parts[i][0] = g; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); if (U) g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); const m = new THREE.Mesh(g, leafy ? MAT.leafy : MAT.soft); m.castShadow = m.receiveShadow = true; m.userData.geo = 1; baked.add(m);
    }
    c.world().add(baked);
  }
  // 누른 물건 하나만 덩어리에서 잠깐 빼내어 통통 튀게 하고, 멈추면 다시 넣는다
  const show = (i, on) => { const q = parts[i]; if (!q) return; const [g, at, ix] = q, A = g.index.array; if (on) A.set(q[3], at); else { q[3] ??= A.slice(at, at + ix.length); A.fill(A[0], at, at + ix.length); } g.index.addUpdateRange?.(at, ix.length); g.index.needsUpdate = true; };
  function poke(i) { const m = M[i]; if (!m) return 1; if (!poked.has(i)) show(i, false); poked.set(i, 0); m.geometry.boundingBox || m.geometry.computeBoundingBox(); return m.geometry.boundingBox.max.y; }
  function wobble(dt) { for (const [i, t] of poked) { const m = M[i], k = Math.min(1, (t + dt) / .75); if (!m) { poked.delete(i); continue; } const q = Math.sin(k * 17) * (1 - k) ** 2 * .2; m.scale.set(1 + q, 1 - q, 1 + q); if (k >= 1) { m.scale.setScalar(1); poked.delete(i); show(i, true); } else poked.set(i, t + dt); } }
  function start() { parts = {}; poked.clear(); M = []; baked = null; surf.path = surf.fence = null; picked = -1; brush = null; seat = null; hero.y = 0; S.deco.forEach(place); relay('path'); relay('fence'); bake(true); }
  // 선물로 받은 물건을 마당의 빈자리에 바로 놓는다
  function put(k, x, z, r = 0) { const ok = (x, z) => fits(x, z) && Math.hypot(x - hero.x, z - hero.z) > 1.4 + META[k].r && S.deco.every(q => Math.hypot(q.x - x, q.z - z) > (META[q.k]?.r || .4) + (META[k].r || .4) + .3); let p = [x, z]; for (let n = 0; n < 90 && !ok(...p); n++) { const a = n * 2.4, d = .6 + n * .11; p = [Math.round(x + Math.cos(a) * d), Math.round(z + Math.sin(a) * d)]; } const d = { k, x: p[0], z: p[1], r, c: defCol(k) }; S.deco.push(d); place(d, S.deco.length - 1); bake(true); weed(); c.stale(); return d; }
  const solidList = () => S.deco.filter(d => !d.ghost && META[d.k]?.r && !(seat && S.deco[seat.i] === d)).map(d => ({ x: d.x, z: d.z, r: META[d.k].r }));

  /* ---------- 마을에서 움직일 때 ---------- */
  function step(dt, T, solo) {
    if (dirty) { relay(dirty); dirty = ''; } for (const g of [surf.path, surf.fence, baked]) if (g) g.visible = !solo;
    S.deco.forEach((d, i) => { const m = M[i]; if (!m) return; m.visible = !solo && (!baked || LIVE.test(d.k) || poked.has(i)); if (!m.visible) return; if (d.ghost) { m.position.y = .12 + Math.sin(T * 5) * .1; return; }
      if (d.k === 'carousel' || d.k === 'y_round') m.rotation.y = d.r + T * .5; else if (d.k === 'balloon') m.position.y = 1.1 + Math.sin(T * .9 + i) * .45; else if (d.k === 'g_bake') breadHop(m, T); else if (m.userData.part) { const on = seat?.i === i, L = m.userData.part; if (d.k === 'y_swing') L.forEach((q, j) => q.rotation.x = on && (j ? 1 : -1) === Math.sign(seat.side) ? seat.tilt || 0 : on && seat.tilt2 !== undefined ? seat.tilt2 : Math.sin(T * 1.3 + j * 2 + i) * .05); else L[0].rotation.z = on ? seat.roll || 0 : .16; } else if (d.k === 'g_ring') m.rotation.y = d.r + Math.sin(T * .8) * .5; else if (seat?.i === i) { if (d.k === 'h_rock') m.rotation.x = Math.sin(T * 2.4) * .14; if (d.k === 'y_spring') m.rotation.x = Math.sin(T * 5) * .16; } else m.rotation.x = 0; });
    wobble(dt); if (c.sheet() !== null) return; if (news && $('modal').hidden && $('fade').classList.contains('off')) tell();
    if (seat) return sit(dt, T); if (c.flying()) { near = null; hero.hop = 0; $('sit').hidden = true; return; }
    let y = 0; if (hero.hop > 0) { hero.hop = Math.max(0, hero.hop - dt * 2.4); y = Math.sin(hero.hop * Math.PI) * .95; } else if (hero.sp > 1.5 && fenceNear()) { hero.hop = 1; sfx.pop(); }
    near = null; let bd = 9; S.deco.forEach((d, i) => { const dx = hero.x - d.x, dz = hero.z - d.z, q = Math.hypot(dx, dz); if (d.k === 'w_bridge') { const k = Math.cos(d.r), s = Math.sin(d.r), lx = dx * k - dz * s, lz = dx * s + dz * k; if (Math.abs(lx) < 1.6 && Math.abs(lz) < .75) y = Math.max(y, .1 + Math.max(0, 1 - (lx / 1.5) ** 2) * .42); } if (SEAT[d.k] && q < (META[d.k].r || .5) + 1.25 && q < bd) { bd = q; near = i; } });
    hero.y = y; const B = $('sit'); B.hidden = near === null; if (near !== null) { const d = S.deco[near], p = c.project(d.x, 2.1, d.z); B.textContent = tr(SEAT[d.k][2]); B.style.left = p[0] + 'px'; B.style.top = p[1] + 'px'; }
  }
  function fenceNear() { const x = Math.round(hero.x), z = Math.round(hero.z), F = S.fence; for (let a = x - 1; a <= x + 1; a++) for (let b = z - 1; b <= z + 1; b++) if (F[a + ',' + b]) { if (Math.hypot(hero.x - a, hero.z - b) < .5) return true; if (F[(a + 1) + ',' + b] && hero.x > a && hero.x < a + 1 && Math.abs(hero.z - b) < .45) return true; if (F[a + ',' + (b + 1)] && hero.z > b && hero.z < b + 1 && Math.abs(hero.x - a) < .45) return true; } return false; }
  $('sit').onclick = () => { if (near === null) return; const d = S.deco[near], Q = SEAT[d.k], k = Math.cos(d.r), s = Math.sin(d.r), side = Q[3].map(x => [x, Math.hypot(d.x + x * k - hero.x, d.z - x * s - hero.z)]).sort((a, b) => a[1] - b[1])[0][0]; seat = { i: near, side, t: 0, T: 0, x: hero.x, z: hero.z }; $('sit').hidden = true; sfx.pop(); hero.sp = 0; };
  function sit(dt, T) {
    const d = S.deco[seat.i]; if (!d || (seat.t += dt) > .4 && Math.hypot(input.x, input.y) > .3) { const a = d ? Math.atan2(input.x, input.y) : 0, r = d ? (META[d.k].r || .5) + .5 : 0; if (d) { hero.x = d.x + Math.sin(a) * r; hero.z = d.z + Math.cos(a) * r; } hero.y = 0; seat = null; sfx.pop(); return; }
    const Q = SEAT[d.k], m = M[seat.i], g = sizeOf(d.k), lie = LIE[d.k]; let a = d.r, y = Q[0] * g - (STANDING.test(d.k) ? 0 : HIP), f = Q[1] * g, x = seat.side * g, face = 0; seat.tilt = 0; seat.T = T;
    if (d.k === 'carousel' || d.k === 'y_round') a = m.rotation.y; if (d.k === 'carousel') face = Math.PI / 2;
    if (d.k === 'y_swing') { const w = seat.tilt = Math.sin(T * 2.2) * .5 * Math.min(1, seat.t / 2), L = 1.68 * g + HIP; f = -Math.sin(w) * L; y = 2.2 * g - Math.cos(w) * L; }
    if (d.k === 'y_seesaw') { const w = seat.roll = Math.sin(T * 1.7) * .17, X = x; face = -Math.sign(x) * Math.PI / 2; x = X * Math.cos(w); y = .68 * g + X * Math.sin(w) - HIP; }
    if (d.k === 'tramp') y += Math.abs(Math.sin(T * 3.4)) * 1.7; if (d.k === 'balloon') y += m.position.y; if (d.k === 'y_spring') { seat.tilt = Math.sin(T * 5) * .16; f += seat.tilt * (y + HIP); } if (d.k === 'h_rock') seat.tilt = Math.sin(T * 2.4) * .14; if (d.k === 'w_tube') { y += .05 + Math.sin(T * 2) * .05; seat.tilt = Math.sin(T * 1.6) * .05; m.position.y = y - .04; }
    if (lie) { seat.tilt = lie[0]; face = lie[1]; y = lie[3]; const p = lie[4]; x = Math.sin(face) * p; f = Math.cos(face) * p; }
    const k = Math.cos(a), s = Math.sin(a), e = Math.min(1, dt * 14); hero.x += (d.x + x * k + f * s - hero.x) * e; hero.z += (d.z - x * s + f * k - hero.z) * e; hero.y += (y - hero.y) * e; hero.a = a + face; hero.sp = 0;
  }
  // 침대에 누우면 폭신한 이불을 덮어 준다
  let quilt = null; const cover = on => { if (!on) { if (quilt?.parent) { quilt.parent.remove(quilt); quilt.geometry.dispose(); } return; } if (quilt?.parent) return; const d = S.deco[seat.i], q = colOf(d.k, d.c) || '#ff8fb0', b = new Clay(); b.add('ball', q, [0, .86, .62], [.92, .72, .88]).add('ball', '#fff6ec', [0, 1.02, .02], [.74, .42, .24]).add('ball', '#fff', [0, 1.12, -.98], [.8, .44, .3], [-.55, 0, 0]); for (const [x, z] of [[-.4, .42], [.42, .55], [0, .72], [-.38, .98], [.34, 1.04]]) b.add(SHAPES.heart, '#fff', [x, .87 + .72 * Math.sqrt(1 - (x / .92) ** 2 - ((z - .62) / .88) ** 2), z], .1, [-1.57 + (z - .62) * .8, 0, -x * .5]); quilt = new THREE.Mesh(b.build(), MAT.soft); quilt.castShadow = quilt.receiveShadow = true; quilt.position.set(d.x, 0, d.z); quilt.rotation.y = d.r; c.world().add(quilt); };
  // 짝꿍도 같이 탄다: 물건마다 친구가 앉을 자리 [옆, 높이, 앞, 도는 각]
  const PAL2 = { bench: [.4, .5], h_sofa: [.38, .62], y_round: [0, .33, -.78, Math.PI] };
  function lead(q, dt) {
    if (!seat || q.kind !== S.mate || seat.t < .1) { if (seat) return false; if (q.sat) { q.sat = 0; q.y = 0; q.tilt = 0; } return false; } const d = S.deco[seat.i], g = sizeOf(d?.k), m = M[seat.i]; if (!d || !m) return false; let x, y, f = 0, face = 0, a = d.r, tilt = 0;
    if (d.k === 'y_seesaw') { const X = -seat.side * g, w = seat.roll || 0; x = X * Math.cos(w); y = .68 * g + X * Math.sin(w); face = -Math.sign(X) * Math.PI / 2; }
    else if (d.k === 'y_swing') { const w = tilt = Math.sin(seat.T * 2.2 + 1.1) * .42 * Math.min(1, seat.t / 2), L = 1.66 * g; seat.tilt2 = w; x = -seat.side * g; f = -Math.sin(w) * L; y = 2.2 * g - Math.cos(w) * L; }
    else if (d.k === 'carousel') { const b = m.rotation.y + Math.PI / 3; x = Math.sin(b) * HORSE[1]; f = Math.cos(b) * HORSE[1]; y = .52; a = 0; face = b + Math.PI / 2; }
    else if (PAL2[d.k]) { const Q = PAL2[d.k]; if (d.k === 'y_round') a = m.rotation.y; x = Q[2] ? 0 : -Math.sign(seat.side) * Q[0] * g; y = Q[1] * g; f = (Q[2] ?? .08) * g; face = Q[3] || 0; } else return false;
    const k = Math.cos(a), s = Math.sin(a), wx = d.x + x * k + f * s, wz = d.z - x * s + f * k, e = q.sat ? Math.min(1, dt * 16) : 1; if (!q.sat) { q.from = [q.x, q.z]; q.sat = .001; } q.sat = Math.min(1, q.sat + dt / .55); const u = q.sat * q.sat * (3 - 2 * q.sat); q.moving = false; q.x = q.from[0] + (wx - q.from[0]) * u; q.z = q.from[1] + (wz - q.from[1]) * u; q.y = y * u + Math.sin(u * Math.PI) * .9 * (u < 1 ? 1 : 0); q.a = a + face; q.tilt = tilt * u; return true;
  }
  let bent = false;
  const pose = m => {
    if (!seat) { if (bent) { bent = false; m.g.rotation.x = 0; cover(false); } return; } const k = S.deco[seat.i]?.k; if (!k) return; bent = true; if (k === 'h_bed') cover(seat.t > .35); m.g.rotation.order = 'YXZ'; m.g.rotation.x += ((seat.tilt || 0) - m.g.rotation.x) * (LIE[k] ? .25 : 1);
    if (!STANDING.test(k)) ride(m, /spring|bike|car$|carousel/.test(k) ? .3 : 0); const L = LIE[k]; if (L) { m.b.legL.rotation.x = m.b.legR.rotation.x = L[2]; m.b.armL.rotation.set(0, 0, .22); m.b.armR.rotation.set(0, 0, -.22); if (k === 'h_bed') m.b.head.rotation.x = .3; } if (k === 'y_swing') { m.b.legL.rotation.x = m.b.legR.rotation.x = -1.25 - (seat.tilt || 0) * .7; m.b.armL.rotation.set(-1.25, 0, .5); m.b.armR.rotation.set(-1.25, 0, -.5); }
  };

  /* ---------- 고르는 창 ---------- */
  function tabs() { const F = {}; for (const k in S.fresh) if (META[k]) F[META[k].t] = 1; $('sTabs').innerHTML = [['house', '집 모양'], ...Object.entries(KINDS).filter(q => q[0] !== 'pack' || c.shopping() || byKind('pack').some(k => S.pack[packOf(k)]))].map(([k, n]) => `<button data-t="${k}" class="${k === kind ? 'on' : ''} ${F[k] ? 'dot' : ''}">${tr(n)}</button>`).join(''); }
  const has = adv => S.gift[adv] || (/^tale:/.test(adv) && S.tale.end[adv.slice(5)]);      // 받은 적이 있는 기념품
  function houseHtml() {
    const H = trial || ST.mine(); return Object.entries(HOUSES).filter(([k, q]) => !q.pack || S.pack[q.pack] || c.shopping()).map(([k, q]) => { const on = H.k === k, own = ownHouse(k), far = !own && q.lv > S.rank, p = q.price && c.cost('house', k, q.price); return `<button class="item ${on ? 'on' : ''} ${trial?.k === k ? 'try' : ''} ${q.pack && !own ? 'pk' : ''} ${far ? 'far' : ''}" data-d="h:${k}"><img alt="" data-th="house:${k}:${on ? H.c || 0 : 0}|y" src="${BLANK}"><span>${q.name}</span><small ${q.pack && !own ? 'class="rib"' : ''}>${own ? on ? tr('쓰는 중') : tr('내 것') : on ? tr('해 보는 중') : q.pack ? icon('gift') + tr('꾸러미') : far ? tr('등급 {0}에 열려요', q.lv) : (p < q.price ? `<s>${q.price}</s>` : '') + icon('star', 'star') + p}</small></button>`; }).join('');
  }
  function houseFoot() {
    const H = trial || ST.mine(), q = HOUSES[H.k], sw = `<div class="sw">${q.cols.map((x, n) => `<button data-f="col:${n}" aria-label="${tr('색')} ${n + 1}" class="${(H.c || 0) === n ? 'on' : ''}" style="background:${c.chip(Array.isArray(x) ? x.slice(0, 2) : x)}"></button>`).join('')}</div>`;
    if (!trial) return `${sw}<p><b>${q.name}</b><small>${tr('색은 언제든 바꿀 수 있어요')}</small></p>`; const no = `<button class="btn soft nox nx" data-f="no" aria-label="${tr('안 할래요')}">${icon('x')}<span>${tr('안 할래요')}</span></button>`;
    if (q.pack) return `${sw}<p><b>${q.name}</b><small>${tr('꾸러미에 들어 있어요')}</small></p>${no}<button class="btn" data-f="pack:${q.pack}">${icon('gift')}${tr('꾸러미 보기')}</button>`; if (q.lv > S.rank) return `${sw}<p><b>${q.name}</b><small>${tr('등급 {0}에 열려요', q.lv)}</small></p>${no}`;
    const p = c.cost('house', H.k, q.price), less = p - S.stars; return `${sw}<p><b>${q.name}</b><small>${tr('아직 사지 않았어요')}</small></p>${no}<button class="btn ${less > 0 ? 'sun' : ''}" data-f="yes">${icon('star')}${less > 0 ? tr('{0}개 부족', less) : tr('{0} 사기', p)}</button>`;
  }
  const shine = () => { sfx.cheer(); burst(0, 2.4, -2, 26, 'star', undefined, 5); burst(0, 4.6, -4, 14, 'heart', undefined, 4); };
  function dropTrial() { if (!trial) return; trial = null; const h = ST.mine(); ST.dress(h.k, h.c || 0); }
  function pickHouse(k) { sfx.pop(); spin = 0; const now = ST.mine(); if (ownHouse(k)) { trial = null; const same = now.k === k; S.home = { k, c: same ? now.c || 0 : 0 }; ST.dress(k, S.home.c); if (!same) shine(); save(); } else if (trial?.k === k) dropTrial(); else { trial = { k, c: 0 }; ST.dress(k, 0); burst(0, 2.2, -1.5, 12, 'puff', ['#ffffff'], 3.4, .3); } }
  function houseClick(f) { if (f.startsWith('col:')) { const n = +f.slice(4), H = trial || (S.home = { ...ST.mine() }); H.c = n; ST.dress(H.k, n); burst(0, 3.4, -2.6, 8, 'star', undefined, 3); } else if (f === 'no') dropTrial(); else if (f === 'yes' && trial) { const p = c.cost('house', trial.k, HOUSES[trial.k].price); if (HOUSES[trial.k].lv > S.rank || !c.pay(p)) return; S.homes[trial.k] = 1; S.home = trial; trial = null; hero.cheer = 1.6; shine(); } }
  // 선물로 받는 물건: [얼마나 모았는지, 어떻게 받는지]. 새 선물이 표에 없어도 상점은 멈추지 않는다
  const WILD = { sea: '조개 바닷가', wind: '바람 들판', bee: '꿀벌 꽃밭', gem: '수정 숲' }, size = o => Object.keys(o || {}).length, GIFT = {
    bug: [n => tr('곤충 도감 {0}/{1}', size(S.bug), n), n => tr('곤충을 {0}가지 찾으면 드려요.', n)], pho: [n => tr('바다 사진 별 {0}/{1}', Math.min(totalStars(), n), n), n => tr('바다 사진첩의 별을 {0}개 모으면 드려요.', n)],
    day: [n => tr('오늘의 사건 도장 {0}/{1}', S.daily?.n || 0, n), n => tr('오늘의 사건 도장을 {0}개 모으면 드려요.', n)], sec: [n => tr('비밀 수첩 {0}/{1}', size(S.sec), n), n => tr('마을의 비밀을 {0}가지 찾으면 드려요.', n)],
    trip: [n => tr('여러 모험 하기 {0}/{1}', Object.values(S.adv).filter(q => q.s.some(Boolean)).length, n), n => tr('모험 {0}가지를 해내면 드려요.', n)],
    song: [n => tr('노래 도감 {0}/{1}', size(S.songs), n), n => tr('노래를 {0}곡 들으면 드려요.', n)], fish: [n => tr('물고기 도감 {0}/{1}', size(S.fish), n), n => tr('물고기를 {0}가지 만나면 드려요.', n)],
    dig: [n => tr('보물 도감 {0}', `${size(S.dig?.n)}/${n}`), n => tr('보물을 {0}가지 찾으면 드려요.', n)],
    fires: [n => tr('불꽃놀이 성공 {0}/{1}', S.fires?.w || 0, n), n => tr('불꽃놀이에 {0}번 성공하면 드려요.', n)],
    ask: [n => tr('친구 부탁 {0}/{1}', S.asks?.t || 0, n), n => tr('친구 부탁을 {0}번 들어주면 드려요.', n)],
    band: [n => tr('숲속 밴드 공연 {0}/{1}', S.band?.w || 0, n), n => tr('숲속 밴드 공연을 {0}번 하면 드려요.', n)],
    trk: [n => tr('친구들의 재롱 {0}/{1}', seen(S), n), n => tr('친구들의 재롱을 {0}가지 보면 드려요.', n)],
    pal: [n => tr('우정 하트 {0}/{1}', allHearts(S, Object.keys(ANIMALS)), n), n => tr('우정 하트를 {0}개 모으면 드려요.', n)],
    air: [n => tr('하늘 수첩 {0}/{1}', size(S.air?.book), n), n => tr('하늘 수첩의 스티커를 {0}가지 모으면 드려요.', n)],
    sky: [n => tr('하늘 별 다 모으기 {0}/{1}', S.sky?.n || 0, n), n => n > 1 ? tr('날개를 달고 하늘 별 열두 개를 {0}번 다 모으면 드려요.', n) : tr('날개를 달고 하늘 별 열두 개를 다 모으면 드려요.')],
    walk: [n => tr('패션쇼 {0}/{1}', S.runway?.n || 0, n), n => tr('숲속 패션쇼를 {0}번 하면 드려요.', n)],
    nest: [n => tr('친구 방 꾸미기 {0}/{1}', S.nest?.n || 0, n), n => tr('친구 방을 {0}번 꾸며 주면 드려요.', n)],
    muse: [n => tr('박물관 손님 {0}/{1}', S.muse?.g || 0, n), n => tr('박물관 손님 {0}명을 기쁘게 하면 드려요.', n)], bones: [n => tr('공룡 뼈 {0}/{1}', S.muse?.b || 0, n), () => tr('박물관의 공룡 뼈를 모두 맞추면 드려요.')],
    dawn: [n => tr('해맞이 종 놀이 성공 {0}/{1}', S.dawn?.w || 0, n), n => tr('해맞이 종 놀이에 {0}번 성공하면 드려요.', n)], luck: [() => tr('새해 첫 해맞이'), () => tr('새해나 설날에 새벽 종을 치면 드려요.')],
    leafy: [n => tr('낙엽 산 놀이 성공 {0}/{1}', S.leafy?.w || 0, n), n => tr('낙엽 산 놀이에 {0}번 성공하면 드려요.', n)],
    kites: [n => tr('연날리기 1등 {0}/{1}', S.kites?.w || 0, n), n => tr('연날리기에서 1등을 {0}번 하면 드려요.', n)],
    snowy: [n => tr('눈싸움 이기기 {0}/{1}', S.snowy?.w || 0, n), n => tr('눈싸움에서 {0}번 이기면 드려요.', n)],
    derby: [n => tr('방울 대회 1등 {0}/{1}', S.derby?.w || 0, n), n => tr('방울 대회에서 1등을 {0}번 하면 드려요.', n)],
    bday: [n => tr('생일잔치 {0}/{1}', S.party?.n || 0, n), n => tr('생일잔치를 {0}번 열면 드려요.', n)],
    wish: [n => tr('모래 놀이터 친구 바람 {0}/{1}', S.box?.sand?.n || 0, n), n => tr('「졸졸 물길」의 내 모래 놀이터에서 바람을 {0}가지 들어주면 드려요.', n)],
    shell: [n => tr('조개 도감 {0}', `${size(S.wild?.sh)}/${n}`), n => tr('조개 바닷가에서 조개를 {0}가지 모으면 드려요.', n)],
    wild: [n => n === 'all' ? tr('마음 꽃 {0}', `${['sea', 'gem', 'wind', 'bee'].filter(k => S.wild?.st?.[k] >= 4).length}/4`) : tr('{0}의 마음 꽃', tr(WILD[n])), n => n === 'all' ? tr('바깥 땅 네 곳의 마음 새싹을 모두 꽃피우면 드려요.') : tr('{0}의 마음 새싹을 꽃피우면 드려요.', tr(WILD[n]))],
    toy: [() => tr('인형 뽑기에서 뽑기'), () => tr('놀이동산의 인형 뽑기에서 뽑을 수 있어요.')], lost: [() => tr('콩알 대모험에서 찾기'), () => tr('「콩알 대모험」의 숨은 샛길에 있어요.')], tale: [() => tr('이야기책 선물'), n => tr('이야기책에서 「{0}」 결말을 보면 드려요.', ENDS[n].name)],
  }, gift = (adv, i) => { const [p, n] = adv.split(':'), A = c.ADV[adv]; return n && GIFT[p] ? GIFT[p][i](n) : !A ? tr('선물이에요!') : i ? tr('깜짝 모험 「{0}」에서 별 셋을 받으면 드려요.', tr(A.name)) : tr('「{0}」 선물', tr(A.name)); };
  function html() {
    if (kind === 'house') return houseHtml(); const r = S.rank, p = points(), a = RANKS[r - 1], b = RANKS[r], g = ghost()?.k || brush?.k;
    return (g ? '' : `<div class="rank"><b>${tr('마을 등급 {0}', r)}</b><div class="bar"><i style="width:${b ? clamp((p - a) / (b - a), 0, 1) * 100 : 100}%"></i><span>${b ? tr('다음 등급까지 {0}점', Math.max(1, b - p)) : tr('가장 높은 등급')}</span></div></div>`) + byKind(kind).filter(k => kind !== 'pack' || c.shopping() || S.pack[packOf(k)]).map(k => { const [, full, , adv] = DECOS[k], price = full && c.cost('deco', k, full), pk = packOf(k), lock = META[k].lv > r; return `<button class="item ${g === k ? 'on try' : ''} ${pk ? S.pack[pk] ? '' : 'pk' : adv && !has(adv) ? 'gift' : ''} ${lock ? 'far' : ''}" data-d="${k}"><img alt="" data-th="${k}" src="${BLANK}"><span>${nm(k)}</span>${lock ? `<small>${tr('등급 {0}에 열려요', META[k].lv)}</small>` : S.store[k] ? `<small>${tr('상자에 {0}개', S.store[k])}</small>` : pk ? S.pack[pk] ? `<small>${tr('마음껏 놓아요')}</small>` : `<small class="rib">${icon('gift')}${tr('꾸러미')}</small>` : adv ? `<small>${has(adv) ? tr('마을에 있어요') : gift(adv, 0)}</small>` : `<small>${price < full ? `<s>${full}</s>` : ''}${icon('star', 'star')}${price}</small>`}${S.fresh[k] && !lock ? `<em>${tr('새것')}</em>` : ''}</button>`; }).join('');
  }
  let job = 0; function lazy(body) { const L = [...body.querySelectorAll('[data-th]')], my = ++job; body.dataset.job = my; const go = () => { if (body.dataset.job !== String(my)) return; const t0 = performance.now(), now = L.filter(e => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < SCR.h && r.right > 0 && r.left < SCR.w; }); while (L.length && performance.now() - t0 < 14) { const e = now.shift() || L[0]; L.splice(L.indexOf(e), 1); const [k, t] = e.dataset.th.split('|'); e.src = thumb(t ? t.replace('*', '') : 'd', k, !!t?.endsWith('*')); } if (L.length) requestAnimationFrame(go); }; go(); }
  const swatch = (k, i) => META[k].cols?.length > 1 ? `<div class="sw">${META[k].cols.map((q, n) => `<button data-f="col:${n}" aria-label="${tr(PALN[PAL.indexOf(q)] || '색')} ${n + 1}" class="${(i ?? defCol(k)) === n ? 'on' : ''}" style="background:${q}"></button>`).join('')}</div>` : '';
  function foot() {
    if (kind === 'house') return houseFoot(); const q = ghost(), d = !q && !brush && S.deco[picked];
    if (brush) { const p = SURF[brush.k].price; return `${swatch(brush.k, brush.c)}<p><b>${nm(brush.k)}</b><small>${tr('땅을 쓱쓱 문질러요. 한 칸에 별 {0}', p)}</small></p><div class="seg">${[['draw', '그리기'], ['erase', '지우기'], ['move', '둘러보기']].map(([k, n]) => `<button data-f="${k}" class="${brush.m === k ? 'on' : ''}">${tr(n)}</button>`).join('')}</div>`; }
    if (q && packOf(q.k) && !S.pack[packOf(q.k)]) return `${swatch(q.k, q.c)}<p><b>${nm(q.k)}</b><small>${tr('꾸러미에 들어 있어요')}</small></p><button class="btn soft nox nx" data-f="no" aria-label="${tr('안 할래요')}">${icon('x')}<span>${tr('안 할래요')}</span></button><button class="btn" data-f="pack:${packOf(q.k)}">${icon('gift')}${tr('꾸러미 보기')}</button>`;
    if (q) { const have = S.store[q.k] || packOf(q.k), p = DECOS[q.k][1] && c.cost('deco', q.k, DECOS[q.k][1]), less = have ? 0 : p - S.stars; return `${swatch(q.k, q.c)}<p><b>${nm(q.k)}</b><small>${tr('끌어서 옮기고 돌려 봐요')}</small></p><button class="btn soft nox nx" data-f="no" aria-label="${tr('안 할래요')}">${icon('x')}<span>${tr('안 할래요')}</span></button><button class="btn ${less > 0 ? 'sun' : ''}" data-f="yes">${have ? tr('여기에 놓기') : less > 0 ? icon('star') + tr('{0}개 부족', less) : icon('star') + tr('{0} 사기', p)}</button>`; }
    if (d && META[d.k]?.cols?.length > 1) return `${swatch(d.k, d.c)}<p><b>${nm(d.k)}</b><small>${tr('색은 언제든 바꿀 수 있어요')}</small></p>`;
    return '';
  }
  function tint(i) { const q = ghost(), d = q || S.deco[picked]; if (brush) { brush.c = i; brush.m = 'draw'; return; } if (!d) return; const n = S.deco.indexOf(d), old = M[n]; d.c = i; c.world().remove(old); place(d, n); if (q) { M[n].material = old.material; } else burst(d.x, 1, d.z, 8, 'star'); }
  function footClick(k) {
    if (kind === 'house') return houseClick(k);
    if (k.startsWith('col:')) tint(+k.slice(4)); else if (brush) brush.m = k;
    else { const d = ghost(); if (!d) return; if (k === 'no') dropGhost(); else { buy(d); weed(); } }
  }
  function buy(d) {
    if (S.store[d.k]) S.store[d.k]--; else if (packOf(d.k) ? !S.pack[packOf(d.k)] : DECOS[d.k][3] || !c.pay(c.cost('deco', d.k, DECOS[d.k][1]))) return; delete d.ghost; const m = M[S.deco.indexOf(d)]; m.material.dispose(); m.material = MAT.soft; m.position.y = 0; burst(d.x, 1, d.z, 18, 'star'); sfx.cheer(); select(-1);
    // 나무나 꽃은 여러 개를 이어 심기 좋게, 옆에 하나 더 들고 있는다
    if (/tree|flower|grass/.test(META[d.k].t) && S.deco.length < cap() && (S.store[d.k] || S.stars >= DECOS[d.k][1])) { const s = Math.max(1, META[d.k].r * 2.6), w = [[s, 0], [0, s], [-s, 0], [0, -s], [s, s], [-s, s]].map(([x, z]) => [d.x + x, d.z + z]).find(([x, z]) => fits(x, z) && S.deco.every(q => Math.hypot(q.x - x, q.z - z) > .7)); if (w) hold(d.k, w[0], w[1], d.r, d.c); }
  }
  const fits = (x, z) => Math.hypot(x, z - 1) <= radius() - 5 && !(Math.abs(x) < 3.4 && z < -1 && z > -8);
  function dropGhost() { const i = S.deco.findIndex(d => d.ghost); if (i < 0) return; c.world().remove(M[i]); M[i].material.dispose(); S.deco.splice(i, 1); M.splice(i, 1); select(-1); }
  function hold(k, x, z, r = 0, col = defCol(k)) { const d = { k, x, z, r, c: col, ghost: true }; S.deco.push(d); place(d, S.deco.length - 1); M.at(-1).material = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .84, emissive: '#ff9ab5', emissiveIntensity: .18 }); select(S.deco.length - 1); }
  function choose(k) {
    if (k.startsWith('h:')) { dropGhost(); brush = null; return pickHouse(k.slice(2)); }
    delete S.fresh[k]; const lv = META[k].lv; if (lv > S.rank) { sfx.no(); return hint(tr('마을 등급 {0}이 되면 살 수 있어요. 모험을 하면 등급이 올라요!', lv)); }
    const was = ghost(), at = was && { x: was.x, z: was.z, r: was.r }; dropGhost(); if (was?.k === k || brush?.k === k) { brush = null; return; } brush = null; if (SURF[k]) { brush = { k, c: defCol(k), m: 'draw' }; select(-1); sfx.pop(); return; }
    if (S.deco.length >= cap()) return hint(tr('마을이 가득 찼어요. 물건을 상자에 넣거나 등급을 올려 주세요.')); const adv = DECOS[k][3]; if (adv && !packOf(k) && !S.store[k]) { sfx.no(); return hint(has(adv) ? tr('벌써 마을에 놓았어요!') : gift(adv, 1)); }
    let x = Math.round(pan.x), z = Math.round(pan.z) + 1; if (at) ({ x, z } = at); else for (let n = 0, R = radius() - 6; n < 80 && !(fits(x, z) && Math.hypot(x - hero.x, z - hero.z) > 1.4 + META[k].r && S.deco.every(q => Math.hypot(q.x - x, q.z - z) > (META[q.k]?.r || .4) + (META[k].r || .4) + .3)); n++) { const w = 1 + n * .09; x = Math.round(clamp(pan.x + rnd(-3, 3) * w, -R, R)); z = Math.round(clamp(pan.z + rnd(-2, 4) * w, -R, R)); }
    hold(k, x, z, at?.r || 0); look(x, z); sfx.pop();
  }
  const look = (x, z) => { const R = radius() - 9; pan.x = clamp(x, -R, R); pan.z = clamp(z - .5, -R + 3, R); };
  function select(i) { picked = i; $('edit').hidden = i < 0; }
  $('eTurn').onclick = () => { const d = S.deco[picked]; if (!d) return; d.r = (d.r + Math.PI / 4) % TAU; M[picked].rotation.y = d.r; sfx.pop(); save(); };
  $('eStore').onclick = () => { const d = S.deco[picked]; if (!d) return; if (d.ghost) { dropGhost(); sfx.pop(); return c.draw(); } if (!packOf(d.k)) S.store[d.k] = (S.store[d.k] || 0) + 1; c.world().remove(M[picked]); S.deco.splice(picked, 1); M.splice(picked, 1); select(-1); sfx.pop(); save(); c.draw(); };

  /* ---------- 손가락 ---------- */
  const spend = n => { S.stars -= n; $('nStar').textContent = $('sStar').textContent = S.stars; };
  function paint(p) {
    const from = lastP || p, n = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.z - from.z) / .4)); lastP = p;
    for (let i = 1; i <= n; i++) {
      const x = Math.round(from.x + (p.x - from.x) * i / n), z = Math.round(from.z + (p.z - from.z) * i / n), k = x + ',' + z, D = SURF[brush.k], L = S[D.kind], v = brush.k + ':' + brush.c, was = L[k], back = was ? SURF[was.split(':')[0]]?.price || 0 : 0;
      if (brush.m === 'erase') { if (was) { delete L[k]; spend(-back); dirty = D.kind; sfx.pop(); } continue; }
      if (was === v || Math.hypot(x, z - 1) > radius() - 4.5 || (Math.abs(x) < 3 && z < -2 && z > -7)) continue;
      if (!was && Object.keys(L).length >= 600) { hint(tr('더는 그릴 수 없어요. 조금 지워 볼까요?')); return stop(); } if (S.stars + back < D.price) { sfx.no(); hint(tr('별이 모자라요. 모험에서 모아 봐요!')); return stop(); }
      L[k] = v; spend(D.price - back); dirty = D.kind; sfx.pop();
    }
  }
  const stop = () => { lastP = null; painting = false; }; let painting = false;
  function down(e) {
    if (kind === 'house') { pan.on = true; pan.px = e.clientX; return; }
    const p = c.groundAt(e); if (!p) return; pan.px = e.clientX; pan.py = e.clientY; if (brush && brush.m !== 'move') { painting = true; lastP = null; paint(p); return; }
    let best = -1, bd = 9; if (!brush) S.deco.forEach((d, i) => { const q = Math.hypot(d.x - p.x, d.z - p.z - .4); if (q < Math.max(.8, (META[d.k]?.r || .4) + .55) && q < bd) { bd = q; best = i; } }); const g = S.deco.findIndex(d => d.ghost); if (g >= 0 && best !== g) { if (Math.hypot(S.deco[g].x - p.x, S.deco[g].z - p.z) < 2.2) best = g; else best = -1; } if (g < 0) select(best); drag = best >= 0; pan.on = !drag; c.foot();
  }
  function move(e) {
    if (kind === 'house') { if (pan.on) { spin = clamp(spin - (e.clientX - pan.px) * .008, -1.5, .9); pan.px = e.clientX; } return pan.on; }
    if (painting) { const p = c.groundAt(e); if (p) paint(p); return true; }
    if (drag && picked >= 0) { const p = c.groundAt(e); if (p) { const d = S.deco[picked], x = Math.round(p.x * 2) / 2, z = Math.round(p.z * 2) / 2; if (fits(x, z)) { d.x = x; d.z = z; M[picked].position.x = x; M[picked].position.z = z; } } return true; }
    if (pan.on) { const k = .034, R = radius() - 8; pan.x = clamp(pan.x - (e.clientX - pan.px) * k, -R, R); pan.z = clamp(pan.z - (e.clientY - pan.py) * k * 1.25, -R + 2, R); pan.px = e.clientX; pan.py = e.clientY; return true; }
  }
  function up() { pan.on = false; if (drag || painting) save(); if (drag) weed(); drag = false; stop(); }
  return { poke, nextPot: i => { const ok = nextPot(M[i], S.deco[i], S); if (ok) save(); return ok; }, put, mesh: i => M[i], points, radius, rankUp, start, step, pose, tabs, html, lazy, foot, footClick, choose, down, move, up, solidList, pan, lead, get seat() { return seat; }, get zoom() { return ghost() ? .62 : 1; }, get picked() { return S.deco[picked]; }, get kind() { return kind; }, set kind(k) { if (k !== kind) { dropTrial(); if (k === 'house') { dropGhost(); brush = null; select(-1); } } kind = k; }, get spin() { return spin; }, ownHouse, open() { seat = null; hero.y = 0; $('sit').hidden = true; bake(false); document.body.classList.add('side'); }, close() { dropGhost(); dropTrial(); brush = null; select(-1); if (dirty) { relay(dirty); dirty = ''; } bake(true); document.body.classList.remove('side'); }, hide() { $('sit').hidden = true; }, get busy() { return Math.min(26, S.deco.length); } };
}
