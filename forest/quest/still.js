// 무궁화 꽃 놀이: 술래가 노래하는 동안 달리고, 돌아보면 멈춘다. 나무를 톡 치면 잡힌 친구들이 모두 풀려나고, 이번에는 술래가 쫓아온다!
import { SCR } from '../size.js';
import { THREE, Clay, SHAPES, MAT, mesh, rnd, int, pick, clamp, mix, ease, shuffle, RAIN, stars, many, count, shout, once, PROPS, tr } from './kit.js';
import { season, lawn, mow, grove, hills, shrub, wave, disks } from './nature.js';
const THEME = [
  { key: 'sp', trees: ['cherry', 'green', 'bloom'], props: ['mushroom', 'stump', 'rock'], bud: '#ff9fc4' },
  { key: 'au', trees: ['maple', 'redmaple', 'gold'], props: ['pumpkin', 'leaves', 'stump'], bud: '#ffe27a' },
  { key: 'wi', trees: ['pine', 'pine', 'green'], props: ['snowman', 'rock', 'gift'], bud: '#ff6f7a' },
];
const CHANT = () => tr('무궁화 꽃이 피었습니다');
export default function start(c) {
  const L = c.lv - 1, h = c.hero, Q = THEME[L], LEN = [38, 46, 54][L], Z0 = LEN / 2, ZT = -LEN / 2, TZ = ZT + 2.1, XW = 5.6, GRACE = [.36, .3, .26][L], RUN = 5.5, CHASE = [4.7, 5.05, 5.3][L], FAKE = [0, .16, .3][L], WHO = ['bear', 'fox', 'penguin'][L];
  const P = season(Q.key, { trees: Q.trees, props: Q.props }); c.look(P); c.haze(46, 100); c.fall(P.fall);
  lawn(c, P, { r: LEN / 2 + 8, tall: .8, paths: [[0, Z0 + 3, rnd(-3, 3), 0, 0, ZT + 1]], spots: [{ x: 0, z: ZT + 1.5, r: 3.4 }, { x: 0, z: Z0 + 1, r: 3.2 }] }); hills(c, LEN / 2 + 14, LEN / 2, ...(P.hills || []));
  // 길을 막거나 가려 주는 것들
  const cover = [], hard = [], slick = [], far = (x, z, r, l) => l.every(q => Math.hypot(q.x - x, q.z - z) > r + q.r);
  for (let k = 0, n = [4, 5, 6][L]; k < 400 && cover.length < n; k++) { const x = rnd(-4.2, 4.2), z = Z0 - 5 - (cover.length + rnd(.1, .9)) * (LEN - 13) / n; if (far(x, z, 2, cover)) cover.push({ x, z, r: 1.05, wig: 0 }); }
  for (let k = 0, n = [2, 4, 4][L]; k < 400 && slick.length < (L ? n : 0); k++) { const x = rnd(-3.6, 3.6), z = rnd(ZT + 6, Z0 - 4); if (far(x, z, 1.9, [...cover, ...slick])) slick.push({ x, z, r: rnd(1.3, 1.9) }); }
  for (let k = 0; k < 400 && hard.length < [6, 8, 10][L]; k++) { const x = rnd(-5, 5), z = rnd(ZT + 5.5, Z0 - 4); if (far(x, z, 1.5, [...cover, ...slick, ...hard])) hard.push({ x, z, r: .55, k: pick(Q.props.filter(p => p !== 'leaves')) }); }
  for (const p of Q.props) many(c, c.G3('p' + p, () => PROPS[p]().build()), MAT.soft, hard.filter(q => q.k === p).map(q => ({ x: q.x, z: q.z, s: .95, a: rnd(-.6, .6) })));
  const budG = c.G3('budS' + L, () => { const b = new Clay(); for (let k = 0; k < 13; k++) { const a = k * 2.4, v = .28 + (k % 5) * .19, q = 1.02 - v * .32; b.add(L === 2 ? 'mini' : SHAPES.flower, Q.bud, [Math.cos(a) * q, v, Math.sin(a) * q * .8 + .1], L === 2 ? .075 : .13, [-.3, Math.sin(a) * .5, a]); } return b.build(); });
  for (const q of cover) { q.m = shrub(Q.key); q.m.add(mesh(budG)); q.m.position.set(q.x, 0, q.z); q.m.rotation.y = rnd(-.4, .4); c.g.add(q.m); }
  if (slick.length) wave(c, disks(slick), L === 2 ? ['#d6effc', '#8ec8ee', '#ffffff'] : ['#b98550', '#8f5f35', '#d9ae78'], .035, L === 2 ? 'ice' : 'milk');
  grove(c, P, { r0: XW + 3.2, r1: LEN / 2 + 13, n: 84, b: 52, p: 14, key: Q.key, skip: (x, z) => Math.abs(x) < XW + 2.4 || z > Z0 + 7 });
  mow([...hard.map(q => ({ x: q.x, z: q.z, r: .75 })), ...cover.map(q => ({ x: q.x, z: q.z, r: .8 })), ...slick.map(q => ({ x: q.x, z: q.z, r: q.r * 1.06 }))]); c.settle([...cover.map(q => [q.x, q.z, 2, 0, .45]), ...hard.map(q => [q.x, q.z, 1.05, 0, .3])], P.shade || '14,72,52');
  // 커다란 꽃나무와 출발선
  { const b = new Clay().add('taper', '#8a6248', [0, 1.7, 0], [.95, 3.6, .95]); for (const s of [1, -1]) b.add('taper', '#8a6248', [s * .9, 3.1, 0], [.32, 2, .32], [0, 0, -s * .8]).add('mid', '#7a5540', [s * .6, .2, .5], [.5, .3, .6]); const B = [[0, 5.6, 0, 2.3], [2, 4.7, .3, 1.7], [-2, 4.7, .3, 1.7], [.3, 4.4, 1.4, 1.5], [-.4, 6.9, .2, 1.6], [1.4, 6.3, -.2, 1.5]]; const LF = L === 2 ? ['#9fd0c0', '#c4e4da'] : L ? ['#e0843f', '#f0a53c'] : ['#5fc25a', '#8bd45c']; for (let k = 0; k < 64; k++) { const [x, y, z, r] = B[k % 6], a = k * 2.4, v = .1 + (k * 7 % 10) / 11, q = Math.sqrt(1 - v * v * .5), X = x + Math.sin(a) * r * q, Z = z + Math.abs(Math.cos(a)) * r * q, Y = y + (v - .45) * r; b.add(SHAPES.flower, k % 3 ? '#ff9fc9' : '#ffffff', [X, Y, Z], .36, [-.15, Math.sin(a) * .9, k]).add('mini', '#e0407a', [X + Math.sin(a) * .08, Y, Z + .12], [.13, .13, .08]); } b.crown(B.map(([x, y, z, r], i) => [x, y, z, r, LF[i % 2], .92]), 620, .8, 11, [.5, 1.25]); const m = once(mesh(b.build())); m.position.set(0, 0, ZT); c.g.add(m); }
  { const b = new Clay(); for (let k = 0; k < 14; k++) b.add('box', k % 2 ? '#ffffff' : '#ff8fa8', [-5.85 + k * .9, .04, Z0 - 1.2], [.9, .05, .5]); for (const s of [1, -1]) b.add('cyl', '#ffffff', [s * 6.4, 1, Z0 - 1.2], [.08, 2, .08]).add('cone', '#ffd24a', [s * 6.4 + .42, 1.75, Z0 - 1.2], [.26, .8, .05], [0, 0, -1.5708]).add('ball', '#ff8fa8', [s * 6.4, 2.05, Z0 - 1.2], .13); c.g.add(once(mesh(b.build()))); }
  const fan = new THREE.Mesh(c.G3('fanS', () => new THREE.CircleGeometry(60, 20, -1.5708 - .5, 1).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: '#ff6f5a', transparent: true, opacity: 0, depthWrite: false })); fan.position.set(0, .07, TZ); fan.renderOrder = 3; c.g.add(fan);
  const it = c.tale ? { m: c.cloud(0, 1.1, TZ), x: 0, z: TZ, y: 1.1, t: 0, hop: 0 } : c.animal(WHO, 0, TZ); if (c.tale) c.mood(it.m, true); it.a = Math.PI; it.big = c.tale ? 1.1 : 1.55; const pool = shuffle(Object.keys(c.names).filter(k => k !== WHO && k !== 'unicorn')), pals = Array.from({ length: [4, 5, 6][L] }, (_, i) => { const x = (i % 2 ? 1 : -1) * (1.4 + (i >> 1) * 1.35), a = c.animal(pool[i], x, Z0 + rnd(-.3, .5)); a.a = Math.PI; return { a, i, x, st: 'go', lag: rnd(.2, 1), sp: rnd(2.5, 4.1), slip: 0 }; });
  const ST = stars(c, 40, .34); for (const q of [...cover]) for (let k = 0; k < 3; k++) ST.add(clamp(q.x + (q.x > 0 ? -1 : 1) * (1.8 + k * .8), -5, 5), .8, q.z - 1.2 - k * .4); for (const q of slick) ST.add(q.x, .8, q.z);
  Object.assign(h, { x: 0, z: Z0 + .6, a: Math.PI });
  // 노랫말: 한 글자씩 색이 찬다
  const ui = document.createElement('div'); ui.className = 'chant'; const text = CHANT(), LET = [...text], SUNG = LET.map((q, i) => /[\p{L}\p{N}]/u.test(q) ? i : -1).filter(i => i >= 0); ui.innerHTML = LET.map(q => `<i>${q === ' ' ? '&nbsp;' : q}</i>`).join(''); c.ui.append(ui); { const k = (SCR.w - 22) / ui.scrollWidth; if (k < 1) ui.style.fontSize = parseFloat(getComputedStyle(ui).fontSize) * k * .97 + 'px'; } const LI = [...ui.children], red = document.createElement('div'); red.className = 'peek'; c.ui.append(red);
  const msg = document.getElementById('msg'), seat = () => { ui.style.top = msg.classList.contains('off') ? '' : Math.max(88, msg.getBoundingClientRect().bottom + 8) + 'px'; }; let tick = 0;      // 안내말이 떠 있는 동안은 그 아래로 비켜선다
  const beats = SUNG.length, wait = count(c, tr('시작!')), TUNE = [67, 67, 69, 67, 64, 67, 67, 69, 67, 64]; let st = 'sing', t = 0, plan = [], sung = 0, dur = 0, vx = 0, vz = 0, hearts = 3, stun = 0, inv = 0, last = 9, done = 0, chase = 0, touch = false, turns = 0, fake = false, close = 0, told = 0, hid = false, held = 0;
  const sing = () => { st = 'sing'; t = 0; sung = 0; turns++; const total = rnd([2, 1.7, 1.45][L], [3.9, 3.6, 3.4][L]) * (turns === 1 ? 1.25 : 1), k = int(4), w = Array.from({ length: beats }, (_, i) => { const u = i / beats; return k === 0 ? 1 : k === 1 ? 1.7 - u * 1.3 : k === 2 ? .5 + u * 1.1 : u > .74 && u < .84 ? 4.2 : .8; }), s = w.reduce((a, b) => a + b); let q = 0; plan = w.map(v => (q += v / s * total)); dur = total; fake = turns > 2 && Math.random() < FAKE; ui.className = 'chant'; LI.forEach(e => e.className = ''); };
  sing();
  const hidden = (x, z) => cover.some(q => { const dx = x - it.x, dz = z - it.z, d = Math.hypot(dx, dz), k = ((q.x - it.x) * dx + (q.z - it.z) * dz) / d; return k < d - .3 && k > 0 && Math.abs((q.x - it.x) * dz - (q.z - it.z) * dx) / d < q.r + .1 && d - k < 3.6; });
  const pain = why => { hearts--; inv = 1.8; stun = 1.05; vx = vz = 0; c.sfx.no(); shout(c, tr(why)); c.burst(h.x, 1.4, h.z, 12, 'star', ['#ffd24a', '#ffffff'], 4, .18); if (hearts <= 0) { done = .01; c.after(1, () => c.finish(0, tr('들켜 버렸어요. 노랫말이 끝나기 전에 미리 멈춰 봐요!'))); } };
  const jail = p => { p.st = 'cap'; p.n = pals.filter(q => q.st === 'cap').length; c.jump(p.a); c.sfx.squeak(); };
  function freeAll() { touch = true; st = 'run'; t = 0; chase = 0; ui.className = 'chant go'; ui.textContent = tr('모두 도망쳐!'); c.sfx.win(); c.pace(1.25); shout(c, tr('톡! 도망쳐!'), true); const n = pals.filter(p => p.st === 'cap').length; c.star(3 + n * 2); for (const p of pals) { p.st = 'back'; p.lag = rnd(.05, .5); p.sp = rnd(5.3, 6.4); c.jump(p.a); c.burst(p.a.x, 1.2, p.a.z, 6, 'heart', ['#ff6f91', '#ffb3c6'], 3, .16); } fan.material.opacity = 0; }
  return {
    tall: 46, wide: 36, camK: 7, outro: 2.6, get st() { return { st, hearts, touch, left: dur - t }; }, cover, hard, pals,
    step(dt, T) {
      if ((tick -= dt) < 0) { tick = .3; seat(); }
      const go = !wait(dt); stun = Math.max(0, stun - dt); inv = Math.max(0, inv - dt); let X = c.input.x, Z = c.input.y; const l = Math.hypot(X, Z); if (l > 1) { X /= l; Z /= l; } if (!go || stun > 0 || done) X = Z = 0;
      const wet = slick.some(q => Math.hypot(q.x - h.x, (q.z - h.z) / .9) < q.r), k = wet ? 1.5 : 15, top = touch ? RUN + .5 : RUN; vx = ease(vx, X * top, k, dt); vz = ease(vz, Z * top, k, dt); const v = Math.hypot(vx, vz), x0 = h.x, z0 = h.z; if (v > .05) { h.x += vx * dt; h.z += vz * dt; } h.x = clamp(h.x, -XW, XW); h.z = clamp(h.z, ZT + 1.5, Z0 + 3); for (const q of [...hard, ...cover]) { const dx = h.x - q.x, dz = h.z - q.z, d = Math.hypot(dx, dz), m = q.r + .42; if (d < m && d > .001) { h.x += dx / d * (m - d); h.z += dz / d * (m - d); if (q.wig !== undefined && !q.wig && v > 2) { q.wig = 1; c.sfx.rustle(); } } }
      if (l > .1 && stun <= 0 && !done && go) c.turn(h, Math.atan2(X, Z), dt * 13); h.sp = ease(h.sp, X || Z ? v : wet ? 0 : v, 14, dt); if (wet && !(X || Z) && v > .6) c.spark({ k: 'drop', x: h.x, y: .1, z: h.z, vx: rnd(-1, 1), vy: 1.4, g: 7, s: .09, l: .35, c: '#ffffff' });
      const real = Math.hypot(h.x - x0, h.z - z0) / dt; if (real > .6) last = 0; else last += dt; hid = hidden(h.x, h.z); for (const q of cover) { q.wig = Math.max(0, (q.wig || 0) - dt * 1.4); q.m.rotation.z = Math.sin(T * 24) * .06 * q.wig; q.m.scale.setScalar(1.36 + (hid && Math.hypot(q.x - h.x, q.z - h.z) < 3 ? Math.sin(T * 4) * .012 : 0)); }
      if (go && !done) {
        t += dt;
        if (st === 'sing') {
          while (sung < beats && t >= plan[sung]) { LI[SUNG[sung]].className = 'on'; c.sfx.note(TUNE[sung % 10] + (sung > beats - 3 ? 2 : 0), .16); sung++; } it.a = ease(it.a, Math.PI + Math.sin(T * 5) * .06, 10, dt);
          if (t >= dur + .06) { st = 'turn'; t = 0; ui.className = 'chant ' + (fake ? '' : 'stop'); c.sfx.squeak(); }
        } else if (st === 'turn') { const f = fake ? .24 : .2; it.a = fake ? Math.PI - Math.sin(Math.min(1, t / f) * 3.14) * 1.1 : mix(Math.PI, 0, Math.min(1, t / f)); if (t >= f) { if (fake) { if (!told) { told = 1; c.hint(tr('속임수예요! 안 돌아봤어요.'), 2); } sing(); } else { st = 'look'; t = 0; held = rnd([1.2, 1.3, 1.3][L], [2, 2.4, 2.8][L]); c.sfx.hit(); if (last > .02 && last < .32 && !hid) { close++; c.star(2); shout(c, tr('아슬아슬!')); } } } }
        else if (st === 'look') {
          it.a = Math.sin(t * 2.6) * .42; if (t > GRACE && real > .7 && inv <= 0 && !hid && h.z < Z0 - 1.2) { pain('움직였다!'); if (hearts > 0) { const z = Math.min(Z0 + .4, h.z + 8); c.after(.45, () => { h.z = z; for (const q of [...hard, ...cover]) if (Math.hypot(h.x - q.x, h.z - q.z) < q.r + .4) h.x += h.x > q.x ? 1.3 : -1.3; c.burst(h.x, .8, h.z, 10, 'drop', ['#ffffff', '#ffe9c4'], 3, .16); c.sfx.puff(); }); } }
          for (const p of pals) if (p.st === 'go' && t > .3 && !p.seen) { p.seen = 1; const near = p.a.z < TZ + 6; if (p.a.z < Z0 - 1.6 && (near || Math.random() < .2)) { p.slip = .6; c.after(.35, () => { if (p.st === 'go' && !touch) jail(p); }); } }
          if (t > held) { st = 'back'; t = 0; }
        } else if (st === 'back') { it.a = mix(0, Math.PI, Math.min(1, t / .35)); if (t > .4) { for (const p of pals) p.seen = 0; sing(); } }
        else if (st === 'run') {
          chase += dt; const wait1 = [1.3, 1.05, .9][L]; if (chase > wait1 && inv <= 0) { const d = c.goto(it, h.x, h.z, CHASE * (it.rest > 0 ? 0 : 1), dt); it.rest = Math.max(0, (it.rest || 0) - dt); for (const q of [...hard, ...cover]) { const dx = it.x - q.x, dz = it.z - q.z, e = Math.hypot(dx, dz), m = q.r + .6; if (e < m && e > .001) { it.x += dx / e * (m - e) + dz / e * dt * 2; it.z += dz / e * (m - e); } } if (d < 1.15 && !(it.rest > 0)) { it.rest = 1.7; c.jump(it); pain('잡았다!'); } } else it.moving = false;
          if (chase < wait1) { it.a = ease(it.a, Math.sin(T * 9) * .3, 9, dt); }
          if (h.z > Z0 - .7 && hearts > 0) { done = .01; h.cheer = 9; it.moving = false; c.jump(it); c.sfx.bloom(); c.burst(h.x, 2.6, h.z, 26, 'star', RAIN, 6, .24); c.star(5); shout(c, tr('도착!')); if (c.tale) { c.smile(it.m); c.mood(it.m, false); } c.after(.6, () => c.finish(hearts, hearts === 3 ? close ? tr('한 번도 안 들켰어요! 아슬아슬하게 멈춘 게 {0}번이나 돼요.', close) : tr('한 번도 안 들키고 친구들을 모두 구했어요!') : tr('친구들을 모두 구했어요! 안 들키면 별이 셋이에요.'))); }
        }
        if (!touch && Math.hypot(h.x, h.z - TZ) < 1.75 && st !== 'look') freeAll();
      } else if (done) { done += dt; it.moving = false; }
      const look = st === 'look' && !done; fan.material.opacity = ease(fan.material.opacity, look ? .2 : 0, 12, dt); fan.visible = fan.material.opacity > .01; fan.rotation.y = it.a; red.style.opacity = look ? 1 : 0;
      for (const p of pals) { const a = p.a; p.lag -= go ? dt : 0; a.moving = false; if (p.st === 'go') { if (st === 'sing' && p.lag < 0 && t < dur - .12 && go) { c.goto(a, p.x + Math.sin(a.z * .4 + p.i) * .8, TZ + 3.4 + p.i * .4, p.sp, dt); } if (st === 'look' && p.slip > 0) { p.slip -= dt; a.tilt = Math.sin(T * 30) * .12; } else a.tilt = 0; if (st === 'turn') p.lag = rnd(0, .5); }
        else if (p.st === 'cap') { a.tilt = 0; const s = p.n % 2 ? -1 : 1; if (c.goto(a, s * (1.75 + (p.n >> 1) * 1.05), TZ + .2, 8, dt) < .1) c.turn(a, 0, dt * 8); } else { a.tilt = 0; if (p.lag < 0 && c.goto(a, p.x, Z0 + 1.6, p.sp, dt) < .1) { c.turn(a, done ? 0 : Math.PI, dt * 8); if (a.hop <= 0 && Math.random() < dt * 1.4) c.jump(a); } }
        for (const q of [...hard, ...cover]) { const dx = a.x - q.x, dz = a.z - q.z, d = Math.hypot(dx, dz), m = q.r + .35; if (d < m && d > .001 && a.moving) { a.x += dx / d * (m - d) + Math.sign(dx || 1) * dt * 2.4; a.z += dz / d * (m - d); } } c.draw(a, dt); }
      c.draw(it, dt); it.m.scale.multiplyScalar(it.big); ST.step(dt, T, { x: h.x, y: .8, z: h.z }, 1, 1.7); if (h.m) h.m.g.visible = !(inv > 0 && stun <= 0 && Math.sin(T * 36) > .4); if (stun > 0) h.a += dt * 9;
      c.num(`<span>${c.hearts(hearts)}</span>`); c.time(touch ? clamp((Z0 - h.z) / LEN, 0, 1) : clamp((h.z - TZ) / (Z0 - TZ), 0, 1));
    },
    view(l, e, tall) { if (done && touch) { e.set(h.x * .6, 5.2, h.z + (tall ? 11.5 : 9)); l.set(h.x * .6, 1.2, h.z - 1); return; } if (touch) { const d = tall ? 1.06 : .86; l.set(h.x * .5, .4, h.z + 1.6); e.set(h.x * .5, 15 * d, h.z + 13.4 * d); return; } const d = tall ? 1.2 : 1.02; l.set(h.x * .45, .6, h.z - 5.4); e.set(h.x * .45, 9.8 * d, h.z + 10 * d); },
    pose(m) { if (touch || done) return; if (h.sp < .4 && st === 'look') { m.b.armL.rotation.set(0, 0, 1.15); m.b.armR.rotation.set(-1.2, 0, -.5); m.b.legL.rotation.set(-.5, 0, 0); } },
    dispose() { ui.remove(); red.remove(); },
    bot() { if (done) return {}; let x = 0, z = touch ? 1 : -1; const safe = touch || st === 'back' || st === 'sing' && dur - t > .34 && !(fake && false); if (!safe) return {}; if (!touch && Math.hypot(h.x, h.z - TZ) < 5) { x = -h.x * .5; } for (const q of [...hard, ...cover]) { const dx = h.x - q.x, dz = h.z - q.z, d = Math.hypot(dx, dz); if (d < q.r + 1.7 && dz * z < .5) x += Math.sign(dx || 1) * (q.r + 1.9 - d) * 1.6; } return { x: clamp(x - h.x * .06, -1, 1), y: z }; },
  };
}
