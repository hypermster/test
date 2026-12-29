// 그림자 극장: 등불 앞에 둥둥 뜬 물건 뭉치를 손가락으로 돌리면 무대 천의 그림자가 바뀐다. 딱 맞으면 그림자가 색을 입고 살아나 인형극을 한다.
import { SCR } from '../size.js';
import { THREE, MAT, rnd, int, pick, clamp, mix, ease, shuffle, RAIN, shout, tallNow, tr } from './kit.js';
import { SHOW, SETS } from './shadows.js';
import { CW, CH, INK, ink, dance, PUFF, theatre } from './stage.js';
const PI = Math.PI, C1 = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), O = new THREE.Object3D();
/* ---------- 조각 모양: 어느 쪽이 앞이든 겉이 둥글게 이어지는 네 가지 ---------- */
// at(i/n, j/m) -> [자리, 바깥 방향], col(i/n, j/m, 자리) -> 색
function skinGeo(n, m, at, col) {
  const P = [], N = [], K = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const [p, q] = at(i / n, j / m); P.push(...p); N.push(...q); C1.set(col(i / n, j / m, p)); const sh = .9 + .1 * q[1]; K.push(C1.r * sh, C1.g * sh, C1.b * sh); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g;
}
const unit = (u, v) => { const a = u * 2 * PI, b = (v - .5) * PI; return [Math.cos(b) * Math.cos(a), Math.sin(b), -Math.cos(b) * Math.sin(a)]; }, norm = q => { const l = Math.hypot(...q) || 1; return q.map(x => x / l); };
const ballGeo = (a, b, d, col) => skinGeo(36, 20, (u, v) => { const q = unit(u, v); return [[q[0] * a, q[1] * b, q[2] * d], norm([q[0] / a, q[1] / b, q[2] / d])]; }, col);
const boxGeo = (a, b, d, col) => skinGeo(36, 24, (u, v) => { const q = unit(u, v), k = Math.pow(q.reduce((s, x) => s + Math.abs(x) ** 9, 0), -1 / 9); return [[q[0] * k * a, q[1] * k * b, q[2] * k * d], norm(q.map(x => Math.sign(x) * Math.abs(x) ** 5))]; }, col);
// 굵기 a인 공에서 굵기 b인 공까지 L만큼 이어진 막대 (+y 쪽으로)
const barGeo = (a, b, L, col) => { const f = Math.asin(clamp((a - b) / L, -.99, .99)), M = 28; return skinGeo(24, M, (u, v) => { const j = Math.round(v * M), t = u * 2 * PI, [ang, r, y] = j <= 7 ? [mix(-PI / 2, f, j / 7), a, 0] : j >= 21 ? [mix(f, PI / 2, (j - 21) / 7), b, L] : [f, mix(a, b, (j - 7) / 14), L * (j - 7) / 14], c = Math.cos(ang), s = Math.sin(ang); return [[Math.cos(t) * c * r, y + s * r, -Math.sin(t) * c * r], [Math.cos(t) * c, s, -Math.sin(t) * c]]; }, col); };
const ringGeo = (R, r, col) => skinGeo(48, 18, (u, v) => { const a = u * 2 * PI, b = v * 2 * PI, c = Math.cos(b), s = Math.sin(b); return [[Math.cos(a) * (R + r * c), Math.sin(a) * (R + r * c), -r * s], [Math.cos(a) * c, Math.sin(a) * c, -s]]; }, col);
/* ---------- 겉모습: 숲에서 주운 장난감처럼 ---------- */
const TOY = {
  ball: [() => { const A = shuffle(RAIN); return (u, v) => v < .06 || v > .94 ? '#fff8ec' : u * 6 % 2 < 1 ? A[int(1) + (u * 6 / 2 | 0) % 3] : '#fff8ec'; }, () => (u, v) => Math.abs(Math.sin(u * PI * 8 + Math.sin(v * 22) * .35)) < .42 ? '#2f8a4a' : '#7fce5f', () => { const A = pick(RAIN); return (u, v) => Math.sin(u * PI * 8) * Math.sin(v * PI * 5) > .45 ? '#fff8ec' : A; }, () => { const A = pick(['#ff9fc4', '#8fd0f5', '#c9a6f5']); return (u, v) => Math.sin(v * 34 + u * 12) > .25 ? A : '#fff3e0'; }],
  bar: [() => { const A = pick(['#ff6f7f', '#5fb8f0', '#7fd08a']); return (u, v) => (v * 9 + u * 2) % 2 < 1 ? A : '#fffaf0'; }, () => (u, v) => v < .16 || v > .84 ? '#f0cf9a' : Math.sin(u * 40) > .5 ? '#94643f' : '#ad7a4e', () => { const A = pick(RAIN); return (u, v) => v > .3 && v < .38 || v > .62 && v < .7 ? '#4a3a55' : A; }],
  horn: [() => (u, v) => v < .14 ? '#6fc05a' : Math.sin(v * 46) > .8 ? '#ee7d28' : '#ff9a3d', () => { const A = pick(['#ff7fa8', '#7fc8f0', '#ffd24a']); return (u, v) => (v * 8) % 2 < 1 ? A : '#fffaf0'; }],
  ring: [() => (u, v) => v < .47 ? '#eab873' : Math.sin(u * 60) * Math.sin(v * 40) > .55 ? pick(RAIN) : '#ff9fc4', () => (u) => u * 8 % 2 < 1 ? '#ff6f6a' : '#fffaf0'],
  box: [() => { const A = pick(['#6f9fe0', '#e0708f', '#6fbf8a']); return (u, v, p) => Math.abs(p[0]) < .14 || Math.abs(p[1]) < .14 ? '#ffd24a' : A; }],
};
const wrap = a => { a %= PI; return a > PI / 2 ? a - PI : a < -PI / 2 ? a + PI : a; };       // 반 바퀴 돈 그림자는 좌우만 바뀌므로 똑같이 맞은 것으로 친다 (뭉치가 둘이면 서로 어긋나니 앞모습만)

export default function start(c) {
  const L = c.lv - 1, h = c.hero, off = L > 1 ? a => a - Math.round(a / 2 / PI) * 2 * PI : wrap, ROUND = 3, LIST = shuffle(SETS[L]).slice(0, ROUND), toyM = MAT.soft.clone(), th = theatre(c), { stage, cloth, lamp, lamp2, halo, halo2, aura, beamG, beam2, FR, land, junk, put3 } = th; junk.push(toyM); toyM.color.setRGB(1.85, 1.75, 1.6); let wantOpen = 0;
  /* ---------- 화면에 맞춰 자리 잡기 ---------- */
  let T0 = 20, was = '', toyAt = [0, -7, .7], tl = tallNow();
  function layout() {
    const W = SCR.w, H = SCR.h, key = W + 'x' + H + c.cam.fov; if (key === was) return; was = key; tl = W < H; const u = tl ? Math.min(W / 10.3, H / 20.4) : Math.min(H / 10.7, W / 21.6), top = CH + .7 + (tl ? clamp(H * .135, 84, 128) : Math.max(H * .045, (H - u * 10.7) * .7)) / u; T0 = H / u; th.D = T0 / 2 / Math.tan(c.cam.fov * PI / 360); th.mid = top - T0 / 2; const bot = top - T0, gy = th.gy = bot + (tl ? clamp(T0 * .1, 1.6, 2.4) : 1.15);
    const lo = gy + (tl ? 2 : 1.9), hi = tl ? -CH - .75 : 3.7, k = clamp((hi - lo) / 2 / 3.55, .4, tl ? .8 : L > 1 ? .78 : .68), lx = tl ? 0 : -8; toyAt = [lx, (lo + hi) / 2, k]; put3(land, 0, gy, 1.5); land.scale.setScalar(1);
    const seat = (o, x, z) => { put3(o, x, gy, z); return o.position; }; const lp = seat(lamp, lx, 3.4); halo.position.set(lp.x, lp.y + 1.05, lp.z + .5); halo.scale.setScalar(4.4); { const p = seat(O, tl ? -2 : lx + 1.7, 3.2); Object.assign(h, { x: p.x, y: p.y, z: p.z, a: tl ? 2.6 : 2.2 }); }
    FR.forEach((a, i) => { const p = seat(O, tl ? [-3.5, 1.5, -4.75][i] : [6, 7.25, -10][i], tl ? [2.4, 2.3, 3.6][i] : [2.4, 3.2, 3][i]); a.x = p.x; a.y = p.y; a.z = p.z; a.a = tl ? [2.5, -2.7, 2.2][i] : [-2.3, -2.5, 2.3][i]; });
    const pair = L > 1 && !tl; lamp2.visible = halo2.visible = beam2.visible = pair; { const p = seat(lamp2, 7.7, 3.4); halo2.position.set(p.x, p.y + 1.05, p.z + .5); } FR[1].m.visible = !pair;
    const B = beamG.attributes.position, l = halo.position, q = (i, x, y) => { put3(O, x, y, .7); B.setXYZ(i, O.position.x, O.position.y, .7); }; { const x = lx, y = gy + 1.1; if (tl) { q(0, x - .25, y); q(1, x + .25, y); q(2, -CW, -CH - .5); q(3, CW, -CH - .5); } else { q(0, x, y + .3); q(1, x + .2, y - .2); q(2, -CW - .5, CH); q(3, -CW - .5, -CH); } } B.needsUpdate = true; for (const t of toys) seatToy(t);
  }
  /* ---------- 문제 하나: 물건 뭉치(하나나 둘)와 그 그림자 ---------- */
  let toys = [], sel = 0, no = 0, mode = 'wait', t = 0, hints = 0, guide = L ? 0 : 1, guideT = 0, idle = 0, ask = 0, drag = null, fired = false, S1 = null, kept = [], done = 0, tone = 0, near = 0, warm = 0, fast = 0;
  const goldM = ink('#ffc23d', .1), fillM = ink('#fff3cf'); junk.push(goldM, fillM);
  function seatToy(q) { const two = toys.length > 1, X = !two ? toyAt[0] : tl ? (q.i ? 2.35 : -2.35) : q.i ? 8 : toyAt[0]; put3(q.tilt, X, toyAt[1] + (two && !tl && q.i ? .5 : 0), 3.2); q.y0 = q.tilt.position.y; q.size = toyAt[2] * (two && tl ? .82 : 1); }
  function build() {
    const id = LIST[no], K = SHOW[id], root = new THREE.Group(), act = new THREE.Group(), dark = ink(INK), blur = ink('#c9a07f', .13), G = new THREE.Group(); root.add(act); root.scale.set(1, 1, .001); root.position.z = .16; stage.add(root); const halves = L > 1 ? 2 : 1, mx = p => p[0] === 'c' ? (p[1] + p[4]) / 2 : p[1], order = K.p.map((_, i) => i).sort((a, b) => mx(K.p[a]) - mx(K.p[b])), half = i => halves > 1 && order.indexOf(i) >= order.length / 2 ? 1 : 0;
    const deep = shuffle(K.p.map((_, i) => (i / (K.p.length - 1) - .5) * 2 * [1.35, 1.6, 1.5][L])); toys = Array.from({ length: halves }, (_, i) => { const tilt = new THREE.Group(), rot = new THREE.Group(), sh = new THREE.Group(); tilt.rotation.x = .55; tilt.add(rot); c.g.add(tilt); const my = K.p.filter((_, j) => half(j) === i), mid = halves < 2 ? [0, 0] : [0, 1].map(a => { const v = my.map(p => p[0] === 'c' ? (p[1 + a] + p[4 + a]) / 2 : p[1 + a]); return (Math.min(...v) + Math.max(...v)) / 2; }); sh.position.set(mid[0], mid[1], 0); act.add(sh); return { i, tilt, rot, sh, mid, yaw: 0, pit: 0, vy: 0, vp: 0, ok: false, pop: 0, parts: [] }; });
    const J = {}; for (const k in K.J || {}) J[k] = [];
    K.p.forEach((p, i) => {
      const q = toys[half(i)], z = deep[i], kind = p[0], j = p[kind === 'e' ? 6 : kind === 'c' ? 7 : 5], pos = new THREE.Vector3(p[1] - q.mid[0], p[2] - q.mid[1], z), quat = new THREE.Quaternion(); let geo;
      if (kind === 'e') { geo = ballGeo(p[3], p[4], Math.max(.2, Math.min(p[3], p[4]) * (id === 'butterfly' && p[3] > 1 ? .28 : rnd(.8, 1.05))), pick(TOY.ball)()); quat.setFromAxisAngle(V.set(0, 0, 1), p[5] || 0); }
      else if (kind === 'c') { const z2 = clamp(z + rnd(.35, 1) * (Math.random() < .5 ? 1 : -1), -1.8, 1.8), d = new THREE.Vector3(p[4] - p[1], p[5] - p[2], z2 - z), l = d.length(); geo = barGeo(p[3], p[6], l, pick(p[6] < p[3] * .6 ? TOY.horn : TOY.bar)()); quat.setFromUnitVectors(UP, d.normalize()); }
      else if (kind === 'o') geo = ringGeo(p[3], p[4], pick(TOY.ring)()); else geo = boxGeo(p[3] / 2, p[4] / 2, p[3] * .45, TOY.box[0]());
      junk.push(geo); const one = (m, k = 0) => { const o = new THREE.Mesh(geo, m); o.position.copy(pos); o.quaternion.copy(quat); o.castShadow = false; return o; }, solid = one(toyM); q.rot.add(solid); q.parts.push(solid);
      // 그림자는 마디째 움직일 수 있게 마디 자리에 한 겹 더 둔다. 번짐, 테두리, 속은 살짝 뒤에
      const [jx, jy] = j ? [K.J[j][0] - q.mid[0], K.J[j][1] - q.mid[1]] : [0, 0], pv = new THREE.Group(); pv.position.set(jx, jy, 0); pv.userData.y = jy; const add = (m, zz) => { const o = one(m), w = new THREE.Group(); o.position.x -= jx; o.position.y -= jy; w.add(o); w.userData.z = zz; pv.add(w); return o; }; add(dark, 0); q.sh.add(pv); if (j) J[j].push(pv);
      const bl = one(blur); (q.bl ??= (() => { const g = new THREE.Group(); G.add(g); g.position.copy(q.sh.position); return g; })()).add(bl);
      for (const [m, g] of [[goldM, 'au'], [fillM, 'fi']]) { const o = one(m); (q[g] ??= (() => { const w = new THREE.Group(); w.position.set(q.mid[0], q.mid[1], 0); return w; })()).add(o); }
    });
    const back = (g, z) => { const w = new THREE.Group(); w.scale.set(1, 1, .001); w.position.z = z; w.add(g); stage.add(w); return w; }, B = back(G, .12), A = new THREE.Group(), F = new THREE.Group(); toys.forEach(q => { A.add(q.au); F.add(q.fi); }); const Aw = back(A, .04), Fw = back(F, .08);
    toys.forEach(q => { q.yaw = rnd(.95, 1.5) * (Math.random() < .5 ? 1 : -1) + (Math.random() < .5 ? PI : 0); if (L) q.pit = rnd(.5, .95) * (Math.random() < .5 ? 1 : -1); seatToy(q); });
    // 눈과 색 놀이(셀로판지처럼 비치는 배경)
    const face = new THREE.Group(); face.visible = false; face.position.z = .2; stage.add(face); K.eye.forEach(([x, y, r]) => { const a = new THREE.Mesh(CIRC, WHITE), b = new THREE.Mesh(CIRC, BLACK); a.position.set(x, y, 0); a.scale.setScalar(r * 1.25); b.position.set(x + r * .2, y, .02); b.scale.setScalar(r * .75); face.add(a, b); });
    S1 = { id, K, root, act, face, dark, blur, B, Aw, Fw, J, set: scenery(K), dir: K.f || 1, flip: 1, puff: 1.6, g: Math.cos(toys[0].yaw) < 0 && L < 2 ? -1 : 1 }; Aw.scale.x = Fw.scale.x = S1.g; sel = 0; idle = 0; near = 0; tone = 0; guide = L ? 0 : 1; guideT = 0;
  }
  const CIRC = new THREE.CircleGeometry(1, 28), WHITE = ink('#fffdf2'), BLACK = ink('#3a2a45'); junk.push(CIRC, WHITE, BLACK); const gel = {}; const gelM = k => gel[k] ??= (() => { const m = ink(k, 0, .55); junk.push(m); return m; })();
  function scenery(K) {
    const g = new THREE.Group(), put = (col, x, y, sx, sy = sx) => { const m = new THREE.Mesh(CIRC, gelM(col)); m.position.set(x, y, g.children.length * .0012); m.scale.set(sx, sy, 1); g.add(m); }; g.position.z = .015; g.visible = false; stage.add(g);
    if (K.move === 'swim') { for (let k = 0; k < 9; k++) put('#8fcdf0', -4.4 + k * 1.1, -4.1, .9, .9 + k % 2 * .3); for (let k = 0; k < 6; k++) put('#bfe6f7', rnd(-4, 4), rnd(-2, 3.4), rnd(.12, .3)); }
    else if (K.move === 'fly') { for (let k = 0; k < 12; k++) put('#c9a6f5', rnd(-4, 4), rnd(-3.4, 3.4), rnd(.08, .2)); put('#ffd77a', 2.7, 2.3, .85); }
    else { put('#ffc07a', -2.9, 2.4, .85); put('#a8d68a', -1.6, -4.7, 4, 1.7); put('#8fc97c', 2.6, -4.9, 3.6, 1.8); for (let k = 0; k < 7; k++) { const x = rnd(-4, 4), y = -3 - Math.random() * .4; for (let j = 0; j < 5; j++) put(k % 2 ? '#ff9fc4' : '#c9a6f5', x + Math.cos(j * 1.257) * .17, y + Math.sin(j * 1.257) * .17, .13); put('#fff3b0', x, y, .1); } } return g;
  }
  /* ---------- 맞았는지 ---------- */
  const err = q => Math.hypot(off(q.yaw), q.pit);
  function lock(q) {
    q.ok = true; q.pop = 1; q.vy = q.vp = 0; q.pit = 0; q.flip = Math.abs(Math.cos(q.yaw) - 1) < 1 ? 1 : -1; q.yaw = q.flip > 0 ? 0 : PI; c.sfx.bloom(); const p = q.tilt.position; c.burst(p.x, p.y, p.z, 16, 'star', RAIN, 4, .22); idle = 0;
    if (toys.length > 1) { const o = toys[1 - q.i]; if (!o.ok) { sel = o.i; tone = 0; c.hint(tr('한쪽은 딱 맞았어요! 다른 뭉치도 돌려 봐요.'), 3); return; } }
    mode = 'pop'; t = 0; drag = null;
  }
  function alive() {
    const S = S1, K = S.K; mode = 'show'; t = 0; fast = 0; S.flip = toys[0].flip; toys.forEach(q => { q.yaw = q.pit = 0; q.sh.rotation.set(0, 0, 0); }); S.act.scale.x = S.flip; S.face.visible = S.set.visible = true; S.B.visible = S.Aw.visible = S.Fw.visible = false; c.star(6); c.keep('dolls', { ...c.keep('dolls'), [S.id]: 1 }); c.sfx.win(); c.sfx[K.cry]?.(); shout(c, tr(K.n) + '!'); h.cheer = 2.6; FR.forEach((a, i) => c.after(i * .18, () => c.jump(a))); for (let k = 0; k < 3; k++) c.after(k * .3, () => c.burst(rnd(-3, 3), rnd(-2, 3), 1.2, 12, 'star', RAIN, 5, .22));
  }
  const LONG = 5; function play(dt, T) {
    const S = S1, K = S.K, k = clamp((t - 1) / (LONG - 1.4), 0, 1), [x, y, a, sx, sy] = dance(S, t); let X = 0, Y = 0; const go = S.dir * S.flip; S.dark.uniforms.uC.value.set(INK).lerp(C1.set(K.c), clamp(t * 1.6, 0, 1));
    if (t > 1) { if (K.move === 'fly') { Y = k < .5 ? k * k * 36 : -9 + (1 - (1 - (k - .5) * 2) ** 2) * 9; } else if (K.move === 'slide') X = Math.sin(k * PI) * 1.5 * go; else if (K.move !== 'flap') X = (k < .5 ? k * 18 : -9 + (k - .5) * 18) * go; }
    place(S, X + x, Y + y, a, 1, sx, sy); if (t > S.puff) { S.puff += .85; const [k, cols] = PUFF[S.id], [px, py] = S.id === 'whale' ? [-1.1, 2.2] : S.id === 'elephant' ? [3.2, -1.6] : S.id === 'rocket' ? [0, -2.8] : [0, 1.4]; if (Math.abs(X + px) < CW && Math.abs(Y + py) < CH) c.burst(X + px * S.flip, Y + py, .9, 10, k, cols, 3.4, .2); }
    kept.forEach((B, i) => { const u = clamp((t - 1.2 - i * .3) * 2, 0, 1) * clamp((LONG - t) * 3, 0, 1), [x, y, a, sx, sy] = dance(B, T + i * 1.3, .35); B.root.visible = B.face.visible = u > 0; B.root.position.z = .19 + i * .02; place(B, (i ? 2.75 : -2.75) + x * .3, -4.7 + u * 1.75 + y * .3, a, .33, sx, sy); B.face.position.z = .24 + i * .02; });
    S.set.children.forEach((m, i) => { m.userData.s ??= m.scale.clone(); const e = clamp(t * 3 - i * .05, 0, 1); m.scale.copy(m.userData.s).multiplyScalar(e * (1.2 - .2 * e)); });
  }
  function place(S, x, y, a, k = 1, sx = 1, sy = 1) { S.act.position.set(x, y, 0); S.act.rotation.z = a; S.act.scale.set(S.flip * k * sx, k * sy, 1); S.face.position.set(x, y, .2); S.face.rotation.z = a; S.face.scale.set(S.flip * k * sx, k * sy, 1); }
  function sweep() { toys.forEach(q => { const p = q.tilt.position; c.burst(p.x, p.y, p.z, 10, 'star', RAIN, 3, .2); c.g.remove(q.tilt); }); toys = []; }
  /* ---------- 마지막 인사: 살아난 그림자가 모두 나와 춤춘다 ---------- */
  function finale() { mode = 'bow'; t = 0; wantOpen = 1; kept.forEach((S, i) => { S.root.visible = S.face.visible = true; S.set.visible = i === 0; S.set.children.forEach(m => m.userData.s && m.scale.copy(m.userData.s)); S.hop = 0; S.at = (i - 1) * 2.55; S.root.position.z = .16 + i * .05; S.face.position.z = .2 + i * .05; }); c.sfx.cheer(); c.hint(tr('그림자를 톡톡 눌러 인사해요!'), 4); h.cheer = 9; }
  function bow(dt, T) { kept.forEach((S, i) => { S.hop = Math.max(0, S.hop - dt * 1.6); const [x, y, a, sx, sy] = dance(S, T + i * .7, .5), k = .42, u = Math.sin(S.hop * PI); place(S, mix(S.at - 9 * (i - 1 || 1), S.at, 1 - (1 - clamp(t * 1.2 - i * .15, 0, 1)) ** 2) + x * k, (i === 1 ? -.1 : -.9) + y * k + u * 1.3, a + S.hop * 6.283 * (S.hop > 0 ? 1 : 0), k, sx, sy); S.face.position.z = .2 + i * .05; }); if (T % .8 < dt) { c.burst(rnd(-3.5, 3.5), rnd(-2, 3), 1.2, 8, pick(['star', 'heart', 'flower']), RAIN, 3.6, .2); c.jump(pick(FR)); } if (t > 6.5 && !done) { done = 1; c.star(4); c.finish(hints < 1 ? 3 : hints < 3 ? 2 : 1, hints ? tr('그림자 {0}개를 살려 냈어요!', ROUND) : tr('힌트 없이 그림자 {0}개를 살려 냈어요!', ROUND)); } }
  // 손가락 자리에 가까운 뭉치
  const which = (x, y) => { if (toys.length < 2) return 0; const d = toys.map(q => { const p = c.project(q.tilt.position.x, q.tilt.position.y, q.tilt.position.z); return p ? Math.hypot(p[0] - x, p[1] - y) : 1e9; }), i = d[0] < d[1] ? 0 : 1; return toys[i].ok ? 1 - i : d[i] < Math.min(SCR.w, SCR.h) * .34 ? i : sel; };
  const help = () => { const q = toys.find(q => !q.ok && q.i === sel) || toys.find(q => !q.ok); if (!q) return; hints++; guideT = 7; q.nudge = 1; idle = 0; c.sfx.twinkle(); };
  layout();
  return {
    tall: 40, wide: 32, camK: 9, outro: 1.4, get toys() { return toys; }, get kept() { return kept; }, peek: () => ({ mode, no, t, hints, sel, id: S1?.id, err: toys.map(q => +err(q).toFixed(2)), ok: toys.map(q => q.ok) }), err,
    step(dt, T) {
      t += dt * (1 + fast); th.hang(dt, wantOpen); const cl = cloth.material.color, hot = mode === 'play' ? .8 + near * .2 : 1; cl.setScalar(ease(cl.r, hot, 5, dt)); halo.scale.setScalar(3 + Math.sin(T * 9) * .1 + near * 1.2); halo2.scale.copy(halo.scale);
      if (mode === 'wait' && t > .5) { build(); mode = 'open'; t = 0; wantOpen = 1; c.sfx.rustle(); layout(); }
      else if (mode === 'open' && t > .9) { mode = 'play'; t = 0; c.hint(tr(S1.K.q), 5); if (!no) c.after(5.2, () => { if (mode === 'play' && !no) c.hint(L > 1 ? tr('두 뭉치를 따로따로 돌려요. 둘 다 맞으면 살아나요!') : L ? tr('옆으로도, 위아래로도 돌려 봐요!') : tr('노란 테두리에 그림자를 딱 맞춰요!'), 4); }); }
      else if (mode === 'play') {
        idle += dt; if (c.input.fire && !fired) help(); fired = c.input.fire; guideT = Math.max(0, guideT - dt); guide = ease(guide, L === 0 || guideT > 0 ? 1 : 0, 4, dt);
        for (const q of toys) { if (q.ok) continue; const held = drag?.on === q.i; if (!held) { q.yaw += q.vy * dt; q.pit = clamp(q.pit + q.vp * dt, -1.25, 1.25); const f = Math.exp(-3.2 * dt); q.vy *= f; q.vp *= f; }
          const e = err(q); if (q.nudge) { const k = Math.min(1, dt * 1.4); q.yaw -= off(q.yaw) * k; q.pit -= q.pit * k; if (e < .5) q.nudge = 0; } else if (!held && e < .36 && Math.hypot(q.vy, q.vp) < 1.6) { const k = Math.min(1, dt * 5.5); q.yaw -= off(q.yaw) * k; q.pit -= q.pit * k; q.vy *= .8; q.vp *= .8; }
          if (e < (held ? .12 : .09)) { q.held = (q.held || 0) + dt; if (q.held > (held ? .16 : .02)) { lock(q); if (mode !== 'play') break; } } else q.held = 0; }
        const q = toys[sel], e = q && !q.ok ? err(q) : 1.5; near = ease(near, clamp(1 - e / 1.1, 0, 1), 8, dt); const n = Math.floor(clamp(1 - e / 1.25, 0, .99) * 6); if (n > tone && (drag || Math.abs(q.vy) > .3)) c.sfx.note([60, 64, 67, 72, 76, 79][n], .12); tone = n;
        if (idle > 14) { idle = 3; const k = ask++ % 3; if (!k) c.hint(tr(S1.K.q), 5); else if (L && k < 2) { guideT = 3.5; c.hint(tr('여기에 꼭 맞는 그림자를 만들어요!'), 3); } else { c.hint(tr('어려우면 힌트를 눌러요!'), 3); } }
      } else if (mode === 'pop') { near = 1; guide = ease(guide, 0, 8, dt); if (t > .45) alive(); }
      else if (mode === 'show') { near = ease(near, 0, 2, dt); play(dt, t); if (t > LONG) { mode = 'shut'; t = 0; wantOpen = 0; c.sfx.rustle(); } }
      else if (mode === 'shut' && t > .75) { fast = 0; const S = S1; for (const B of [...kept, S]) B.root.visible = B.face.visible = B.set.visible = false; stage.remove(S.B, S.Aw, S.Fw); place(S, 0, 0, 0); kept.push(S); sweep(); no++; if (no < ROUND) { mode = 'wait'; t = .3; } else finale(); }
      else if (mode === 'bow') bow(dt, T);
      if (S1 && mode !== 'bow') { if (L < 2 && toys[0] && S1.g * Math.cos(toys[0].yaw) < -.25) S1.g = -S1.g; S1.Aw.scale.x = S1.Fw.scale.x = ease(S1.Fw.scale.x, S1.g, 11, dt); S1.Aw.visible = S1.Fw.visible = guide > .03 && (mode === 'play' || mode === 'open' || mode === 'pop'); goldM.uniforms.uF.value = .11 * guide + Math.sin(T * 4) * .015 * guide; C1.set('#fff3cf'); fillM.uniforms.uC.value.copy(C1).multiplyScalar(cl.r * .5 + .5); }
      for (const q of toys) { q.pop = Math.max(0, q.pop - dt * 1.6); q.rot.rotation.set(q.pit, q.yaw, 0); if (mode !== 'show' && mode !== 'shut') { q.sh.rotation.copy(q.rot.rotation); q.bl.rotation.copy(q.rot.rotation); } else q.rot.rotation.y = q.flip > 0 ? 0 : PI; const on = mode === 'open' ? clamp(t * 1.6, 0, 1) : mode === 'shut' ? clamp(1 - t * 1.6, 0, 1) : 1; q.tilt.scale.setScalar(q.size * on * (1 + Math.sin(q.pop * PI) * .16) * (toys.length > 1 && q.i === sel && !q.ok && mode === 'play' ? 1.05 : 1)); q.tilt.position.y = q.y0 + Math.sin(T * 1.7 + q.i * 2) * .1; }
      const s = toys[sel]; aura.visible = !!s && mode === 'play'; if (s) { aura.position.copy(s.tilt.position); aura.position.z -= 2.4; aura.scale.setScalar(s.size * 11 + near * 2); }
      th.flies(T);
      h.sp = 0; for (const a of FR) { a.moving = false; c.draw(a, dt); } c.num(`<span>${c.icon('star')}${Math.min(no + (mode === 'show' || mode === 'shut' ? 1 : 0), ROUND)}/${ROUND}</span>`);
    },
    view(l, e) { layout(); l.set(0, th.mid, 0); e.set(0, th.mid, th.D); },
    down(x, y, id) { if (mode === 'show') { if (t > .8) fast = 1.6; return; } if (mode === 'bow') { let b = null, d = 90; for (const S of kept) { const p = c.project(S.act.position.x, S.act.position.y, .2); if (p) { const q = Math.hypot(p[0] - x, p[1] - y); if (q < d) { d = q; b = S; } } } if (b && b.hop <= 0) { b.hop = 1; c.sfx[b.K.cry]?.(); c.star(1); } return; } if (mode !== 'play' || drag) return; const i = which(x, y); if (i !== sel) { sel = i; tone = 0; c.sfx.soft(72, .08); } const q = toys[i]; drag = { id, on: i, x, y, t: performance.now() }; q.vy = q.vp = 0; q.nudge = 0; },
    drag(x, y, id) { if (drag?.id !== id || mode !== 'play') return; const q = toys[drag.on]; if (!q || q.ok) { drag = null; return; } const k = PI / (Math.min(SCR.w, SCR.h) * .82), dx = (x - drag.x) * k, dy = (y - drag.y) * k, now = performance.now(), dt = Math.max(.008, (now - drag.t) / 1000); q.yaw += dx; if (L) q.pit = clamp(q.pit + dy, -1.25, 1.25); q.vy = mix(q.vy, clamp(dx / dt, -7, 7), .4); q.vp = L ? mix(q.vp, clamp(dy / dt, -7, 7), .4) : 0; drag.x = x; drag.y = y; drag.t = now; idle = Math.min(idle, 8); },
    up(id) { if (drag?.id !== id) return; const q = toys[drag.on]; if (q && performance.now() - drag.t > 90) q.vy = q.vp = 0; drag = null; },
    pose(m) { if (h.cheer > 0) return; m.b.armL.rotation.set(-1.5, 0, .5); m.b.armR.rotation.set(-1.5, 0, -.5); },
    dispose() { junk.forEach(o => o.dispose()); kept.concat(S1 || []).forEach(S => { S.dark.dispose(); S.blur.dispose(); }); },
    bot(dt = .033) { if (mode !== 'play') return {}; const q = toys.find(q => !q.ok); if (!q) return {}; sel = q.i; const k = Math.min(1, dt * 3); q.yaw -= off(q.yaw) * k; q.pit -= q.pit * k; q.vy = q.vp = 0; return {}; },
  };
}
