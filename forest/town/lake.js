// 낚시 호수: 물가 어디서나 낚싯대를 던진다. 찌가 쏙 들어가면 톡! 큰 물고기는 힘겨루기를 한다. 잡은 물고기는 도감에 적고 물에 놓아준다
import * as THREE from '../vendor/three.module.min.js';
import { MAT, Clay } from '../models.js';
import { tr } from '../lang.js';
import { rnd, clamp, mix, pick, RAIN } from '../adv/kit.js';
import { block, lakeMesh, dockGeo, boatGeo, reedGeo, padGeo, stoneGeo } from './art.js';
import { POND, JUNK, pondGeo, outNow } from './fish.js';
const { sin, cos, hypot, atan2, PI, min, max } = Math, TAU = PI * 2, PAY = [0, 3, 6, 12, 30], RATE = [0, 10, 5, 2, .55], UP = new THREE.Vector3(0, 1, 0);
// 물가의 모양: 가운데에서 각도(0 = 남쪽 +z, 시계 반대)마다 거리
const rim = a => 7.1 * (1 + .07 * sin(a * 3 + .6) + .045 * sin(a * 5 + 2));

export function makeLake(c) {
  const { S, hero, sfx, burst, input, turn, hint } = c; S.fish ??= {};
  let X = 0, Z = 0, st = 'off', t = 0, pond = [], F = null, bx = 0, bz = 0, by = 0, fx = 0, fz = 0, rod, cord, bob, wave, wt = 1, got = null, pull = 0, dip = 0, ang = 0, quiet = false, mats, card = null, wait = 0, tries = 0, boat, bang = null; const tip = new THREE.Vector3(), dv = new THREE.Vector3(), time = { value: 0 };
  const inDock = (x, z) => Math.abs(x - X - 2.4) < 1.05 && z > Z + 2.2 && z < Z + 8.4, stand = () => [X + 2.4, Z + 4];
  const edge = (x, z) => { const dx = x - X, dz = z - Z; return hypot(dx, dz) - rim(atan2(dx, dz)); };
  // 서쪽 물가는 마을 끝이라 지나갈 수 없다: 늘 동쪽으로 돈다. 남서쪽 안내판은 물가 쪽으로 지난다
  const turnOf = (x, z) => { const a = atan2(x - X, z - Z); return a < -1.6 ? a + TAU : a; };
  // 저절로 걷는 길이 물을 가로지르지 않게: 물가를 따라 돌고, 나루에는 앞쪽으로만 오르내린다
  function skirt(x, z, L) {
    const out = [], off = (x, z) => { const a = atan2(x - X, z - Z), r = rim(a) + 1.5; return hypot(x - X, z - Z) < r && !inDock(x, z) ? [X + sin(a) * r, Z + cos(a) * r] : [x, z]; }, P = [];
    let was = inDock(x, z); if (!was) [x, z] = off(x, z); for (const q of L) { const on = inDock(q[0], q[1]); if (on && !was) P.push([X + 2.4, Z + 10], [X + 2.4, Z + 8.3]); else if (was && !on) P.push([X + 2.4, Z + 9.6]); P.push(on ? q : off(q[0], q[1])); was = on; }
    for (const q of P) {
      const dx = q[0] - x, dz = q[1] - z, n = dx * dx + dz * dz, k = n ? clamp(((X - x) * dx + (Z - z) * dz) / n, 0, 1) : 0, mx = x + dx * k, mz = z + dz * k;
      if (!inDock(x, z) && !inDock(q[0], q[1]) && edge(mx, mz) < 1) { const a = turnOf(x, z), d = turnOf(q[0], q[1]) - a, m = Math.ceil(Math.abs(d) / .4); for (let i = 1; i < m; i++) { const w = a + d * i / m, r = w > -.65 && w < -.05 ? rim(w) + 1.05 : max(rim(w) + 1.6, Math.abs(w - .28) < .3 ? 9.5 : 0); out.push([X + sin(w) * r, Z + cos(w) * r]); } }
      out.push(q); [x, z] = q;
    }
    return out;
  }
  function start() {
    [X, Z] = c.at.lake; st = 'off'; quiet = false; pond = []; F = null; got = null; const W = c.add(lakeMesh(rim, time, c.look?.mirror)); if (c.look) c.look.pool = { o: W, r: 8, y: .05, k: 1, every: 2 }; W.position.set(X, .045, Z); W.renderOrder = 1;
    const stones = [], reeds = [], pads = [[], []]; for (let k = 0; k < 46; k++) { const a = k / 46 * TAU, x = X + sin(a) * (rim(a) + .22), z = Z + cos(a) * (rim(a) + .22); if (Math.abs(x - X - 2.4) < 1.5 && z > Z) continue; stones.push({ x, z, a: a * 3, s: rnd(.75, 1.25) }); } for (let k = 0; k < 26; k++) { const a = 1.2 + k / 26 * 3.9 + rnd(.12), d = rim(a) + rnd(-.55, .5); reeds.push({ x: X + sin(a) * d, z: Z + cos(a) * d, a: rnd(6), s: rnd(.75, 1.25) }); }
    for (let k = 0; k < 11; k++) { const a = rnd(1.1, 5.3), d = rim(a) * rnd(.72, .9); pads[k % 2].push({ x: X + sin(a) * d, z: Z + cos(a) * d, y: .07, a: rnd(6), s: rnd(.75, 1.15) }); }
    c.scatter(c.G3('tw_stone', stoneGeo), MAT.soft, stones, true); c.scatter(c.G3('tw_reed', reedGeo), MAT.sway, reeds, true); c.scatter(c.G3('tw_pad0', () => padGeo('#ff9fc4')), MAT.soft, pads[0], false); c.scatter(c.G3('tw_pad1', () => padGeo('')), MAT.soft, pads[1], false);
    c.add(block([[c.G3('tw_dock', dockGeo), X + 2.4, Z + 8, 0, 1]])); boat = new THREE.Mesh(c.G3('tw_boat', boatGeo), MAT.soft); boat.castShadow = true; boat.position.set(X - 2.6, .02, Z - 1.6); boat.rotation.y = .9; c.add(boat);
    rod = new THREE.Mesh(c.G3('tw_rod', () => new Clay().add('cyl', '#c98d5e', [0, 1.05, 0], [.032, 2.1, .032]).add('cyl', '#7a4a2c', [0, .16, 0], [.055, .4, .055]).add('ring', '#ffd24a', [.07, .4, 0], [.08, .08, .08]).build()), MAT.soft); rod.castShadow = true; bob = new THREE.Mesh(c.G3('tw_bob', () => new Clay().add('ball', '#ff5f6f', [0, .08, 0], [.19, .2, .19]).add('ball', '#fff', [0, -.03, 0], [.185, .16, .185]).add('cyl', '#ffd24a', [0, .32, 0], [.03, .16, .03]).build()), MAT.soft); cord = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1, 5), new THREE.MeshBasicMaterial({ color: '#ffffff' })); cord.userData.own = true; wave = new THREE.Mesh(new THREE.TorusGeometry(1, .03, 5, 30), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 })); wave.rotation.x = PI / 2; wave.userData.own = true; for (const o of [rod, bob, cord, wave]) { o.visible = false; c.add(o); }
    mats = new THREE.MeshBasicMaterial({ color: '#1d5570', transparent: true, opacity: .42, depthWrite: false }); for (let k = 0; k < 6; k++) spawn();
    c.place({ id: 'lake', x: X + 2.4, z: Z + 9.2, r: 0, tx: X, tz: Z, h: 2, hit: 5.6, name: '낚시 호수', run: () => c.goTo(...stand(), begin, PI) });
  }
  // 물고기 그림자: 큰 물고기는 그림자도 크다
  function choose() { const L = Object.keys(POND).filter(outNow), w = L.map(k => RATE[POND[k][1]] * (S.fish[k] ? 1 : 1.5)); let r = Math.random() * (w.reduce((a, b) => a + b, 0) + 2.2); if (r < 1.5) return 'boot'; if (r < 2.2) return 'chest'; r -= 2.2; for (let i = 0; i < L.length; i++) if ((r -= w[i]) <= 0) return L[i]; return L[0]; }
  const sizeOf = k => JUNK[k] ? .62 : clamp(.42 + POND[k][3] / 95, .45, 1.55);
  function spot() { for (;;) { const a = rnd(TAU), d = Math.sqrt(Math.random()) * rim(a) * .74, x = X + sin(a) * d, z = Z + cos(a) * d; if (!inDock(x, z)) return [x, z]; } }
  function spawn(k = choose()) { const m = new THREE.Mesh(c.G3('tw_shade', () => { const b = new Clay(); b.add('ball', '#fff', [0, 0, .1], [.26, .05, .5]).add('ball', '#fff', [.1, 0, -.52], [.09, .05, .22], [0, .5, 0]).add('ball', '#fff', [-.1, 0, -.52], [.09, .05, .22], [0, -.5, 0]); return b.build(); }), mats), [x, z] = spot(), [tx, tz] = spot(), s = sizeOf(k); m.scale.set(s, .3, s); m.position.set(x, .062, z); m.renderOrder = 2; c.add(m); pond.push({ k, m, x, z, tx, tz, a: rnd(TAU), st: 'swim', scare: 0, w: rnd(9), v: rnd(.5, .95) }); return pond[pond.length - 1]; }
  const splash = (x, z, n = 8) => { burst(x, .15, z, n, 'drop', ['#bfe6ff', '#ffffff'], 3, .13); wave.visible = true; wave.position.set(x, .08, z); wt = 0; };

  /* ---------- 낚시하기 ---------- */
  function begin() { if (st !== 'off') return; c.stopWalk(); st = 'cast'; t = 0; tries = 0; hero.sp = 0; if (!S.tipFish) { S.tipFish = 1; hint(tr('찌가 물속으로 쏙 들어가면 화면을 톡 눌러요!'), 4.5); } rod.visible = bob.visible = cord.visible = true; cast(); }
  function cast() { let b = null; for (const f of pond) { const d = hypot(f.x - hero.x, f.z - hero.z); if (d < 9 && d > 1.6 && (!b || d < b[1])) b = [f, d]; } const a = b ? atan2(b[0].x - hero.x, b[0].z - hero.z) : atan2(X - hero.x, Z - hero.z), d = b ? clamp(b[1] - .5, 2, 7) : 3.6; fx = hero.x + sin(a) * d; fz = hero.z + cos(a) * d; const q = atan2(fx - X, fz - Z), l = rim(q) * .84; if (hypot(fx - X, fz - Z) > l) { fx = X + sin(q) * l; fz = Z + cos(q) * l; } st = 'cast'; t = 0; wait = 0; hero.throwT = 1; sfx.throw(); if (F) { F.st = 'swim'; F = null; } }
  function quit() { if (F) { F.st = 'swim'; F.scare = 1; F = null; } st = 'off'; rod.visible = bob.visible = cord.visible = false; got?.removeFromParent(); got = null; hideCard(); bang?.remove(); bang = null; document.getElementById('tug').hidden = true; }
  function press() {
    if (st === 'bite') { if (JUNK[F.k] || POND[F.k][1] < 3) land(); else { st = 'tug'; t = 0; pull = .35; sfx.cheer(); splash(bx, bz, 14); document.getElementById('tug').hidden = false; hint(tr('큰 물고기예요! 빨리빨리 눌러요!'), 2.5); } }
    else if (st === 'tug') { pull += .115; sfx.soft(64 + pull * 20 | 0, .06); splash(bx + rnd(-.3, .3), bz + rnd(-.3, .3), 3); }
    else if (st === 'wait' && F?.st === 'nib') { F.st = 'swim'; F.scare = 2; F = null; sfx.no(); hint(tr('너무 빨랐어요! 찌가 쏙 들어갈 때까지 기다려요.'), 3); wait = 0; }
    else if (st === 'got' && t > .7) again();
  }
  function lose(msg) { document.getElementById('tug').hidden = true; bang?.remove(); bang = null; if (F) { F.scare = 2.4; F.st = 'swim'; F = null; } sfx.no(); hint(msg, 2.6); splash(bx, bz); st = 'lost'; t = 0; }
  function land() {
    document.getElementById('tug').hidden = true; bang?.remove(); bang = null; const k = F.k; pond.splice(pond.indexOf(F), 1); F.m.removeFromParent(); F = null; st = 'got'; t = 0; c.$('msg').classList.add('off'); got = new THREE.Mesh(pondGeo(k), MAT.soft); got.castShadow = true; got.userData.s = JUNK[k] ? .8 : clamp(sizeOf(k) * .95, .62, 1.3); c.add(got); hero.cheer = 1.6; sfx.win(); splash(bx, bz, 16); burst(hero.x, 2.6, hero.z, 14, 'star', RAIN, 3.6, .17); c.did('fish'); setTimeout(() => spawn(), 1500);
    if (JUNK[k]) { const n = k === 'chest' ? 40 : 8; c.addStars(n); showCard(k, tr(JUNK[k][0]), tr(JUNK[k][1]), n, 0, ''); return c.save(); }
    const [name, r, lo, hi, , say] = POND[k], q = Math.pow(Math.random(), 1.5), cm = Math.round((lo + (hi - lo) * q) * 10) / 10, o = S.fish[k], first = !o, best = !first && cm > o[1]; S.fish[k] = [(o?.[0] || 0) + 1, max(cm, o?.[1] || 0)]; const n = PAY[r] + (first ? 10 : 0); c.addStars(n); let more = ''; const cnt = Object.keys(S.fish).length; if (first) more = c.fishGift(cnt); showCard(k, tr(name), tr(say), n, cm, first ? tr('처음 만났어요!') : best ? tr('새 기록!') : '', more); c.save();
  }
  function showCard(k, name, say, n, cm, tag, more = '') { hideCard(); card = document.createElement('div'); card.id = 'catch'; card.innerHTML = `${tag ? `<em>${tag}</em>` : ''}<img alt="" src="${c.thumb('fi', k)}"><div><b>${name}</b>${cm ? `<span>${cm} cm</span>` : ''}<p>${say}</p>${more}<p class="pay">${c.icon('star', 'star')}+${n}</p></div><div class="row"><button class="btn soft" data-k="x">${tr('그만하기')}</button><button class="btn" data-k="go">${tr('한 번 더')}</button></div>`; card.onclick = e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k === 'x') { free(); quit(); } else if (k === 'go') again(); }; document.body.append(card); }
  const hideCard = () => { card?.remove(); card = null; };
  function free() { if (!got) return; const m = got, x = hero.x, z = hero.z, a = atan2(fx - x, fz - z); got = null; let q = 0; sfx.pop(); const id = setInterval(() => { q += .05; if (!m.parent || q >= 1) { clearInterval(id); if (m.parent) { m.removeFromParent(); splash(m.position.x, m.position.z, 10); sfx.wet(); } return; } m.position.set(x + sin(a) * q * 2.6, 2.7 + sin(q * PI) * .8 - q * 2.6, z + cos(a) * q * 2.6); m.rotation.x = q * 2; }, 25); }
  function again() { free(); hideCard(); cast(); }
  function step(dt, T, open) {
    time.value = T; t += dt; wt = min(1, wt + dt * 1.1); if (wave.visible) { wave.scale.setScalar(.25 + wt * 1.4); wave.material.opacity = (1 - wt) * .8; if (wt >= 1) wave.visible = false; } boat.position.y = .03 + sin(T * 1.3) * .03; boat.rotation.z = sin(T * 1.1) * .03; if (quiet) return; const seen = hypot(hero.x - X, hero.z - Z) < 34;
    if (seen) for (const f of pond) { f.scare = max(0, f.scare - dt); let tx = f.tx, tz = f.tz, sp = f.v; if (f.st === 'come') { tx = bx; tz = bz; sp = 1.5; } else if (f.st !== 'swim') sp = 0; else if (f.scare > 0) sp = 2.6; const dx = tx - f.x, dz = tz - f.z, d = hypot(dx, dz); if (sp) { if (d < (f.st === 'come' ? .7 : .4)) { if (f.st === 'come') { f.st = 'nib'; f.n = Math.random() * 3 | 0; f.w = rnd(.5, 1.1); } else [f.tx, f.tz] = spot(); } else { turn(f, atan2(dx, dz), dt * 3); f.x += sin(f.a) * sp * dt; f.z += cos(f.a) * sp * dt; } } f.m.position.set(f.x, .062, f.z); f.m.rotation.y = f.a + sin(T * (4 + sp * 3) + f.w) * .2; }
    if (st === 'off') return; if (!open) return quit(); if (hypot(input.x, input.y) > .3 && t > .4 && st !== 'tug') { free(); return quit(); }
    turn(hero, st === 'got' ? 0 : atan2(fx - hero.x, fz - hero.z), dt * 7); const sx = hero.x + sin(hero.a) * .45, sz = hero.z + cos(hero.a) * .45;
    if (st === 'cast') { const k = min(1, max(0, t - .12) / .5); bx = mix(sx, fx, k); bz = mix(sz, fz, k); by = sin(k * PI) * 2.2 + (1 - k) * 1.3 + .06; if (k >= 1) { st = 'wait'; t = 0; splash(bx, bz); sfx.wet(); } }
    else if (st === 'wait') {
      by = .06 + sin(T * 2.6) * .03; if (!F && t > .5) { let b = null; for (const f of pond) { if (f.scare > 0) continue; const e = hypot(f.x - bx, f.z - bz); if (e < 5.5 && (!b || e < b[1])) b = [f, e]; } if (b) { F = b[0]; F.st = 'come'; } else if (!pond.length) spawn(); else if (t > 3) { const f = pick(pond); f.tx = bx; f.tz = bz; } }
      if (F?.st === 'nib') { F.a = atan2(bx - F.x, bz - F.z); if ((F.w -= dt) < 0) { if (F.n-- > 0) { F.w = rnd(.6, 1.2); dip = 1; sfx.soft(74, .08); wave.visible = true; wave.position.set(bx, .08, bz); wt = .35; } else { st = 'bite'; t = 0; F.st = 'hook'; splash(bx, bz, 12); sfx.friend(6); bang = c.bubble('<b>!</b>'); bang.classList.add('bang'); } } } dip = max(0, dip - dt * 4); by -= dip * .12;
    } else if (st === 'bite') { by = -.1 + sin(T * 30) * .03; const lim = JUNK[F.k] ? 2 : [0, 1.7, 1.45, 1.2, 1.05][POND[F.k][1]] + (Object.keys(S.fish).length < 3 ? .8 : 0); if (t > lim) lose(tr('놓쳤어요! 찌가 들어가면 바로 톡!')); }
    else if (st === 'tug') { const r = POND[F.k][1]; pull -= dt * (r > 3 ? .5 : .4); by = sin(T * 24) * .05; const a = T * 5; bx = fx + sin(a) * .5; bz = fz + cos(a * .7) * .4; F.x = bx; F.z = bz; F.a = a; document.getElementById('tug').firstElementChild.style.width = clamp(pull, 0, 1) * 100 + '%'; if (Math.random() < dt * 10) burst(bx, .1, bz, 2, 'drop', ['#dff4ff'], 2.4, .11); if (pull >= 1) land(); else if (pull <= 0) lose(tr('앗, 줄을 끌고 도망갔어요!')); }
    else if (st === 'lost') { by = .06; if (t > 1.1) cast(); }
    else if (st === 'got' && got) { const k = min(1, t * 2.4), s = got.userData.s; got.position.set(mix(fx, hero.x, k), mix(.1, 2.75, k) + sin(k * PI) * 1 + sin(T * 3) * .04, mix(fz, hero.z + .12, k)); got.rotation.set(0, PI / 2 + sin(T * 2) * .35, sin(T * 9) * .06 * (t < 2)); got.scale.setScalar(s * (.4 + .6 * k)); bx = hero.x + .5; bz = hero.z + .3; by = .3; }
    if (bang) c.putTag(bang, hero.x, 2.5, hero.z, true); const vis = st !== 'got'; rod.visible = bob.visible = cord.visible = vis; if (!vis) return;
    const to = st === 'tug' ? .3 + sin(T * 22) * .05 : st === 'cast' && t < .2 ? -.6 : st === 'bite' ? .55 : .78; ang += (to - ang) * min(1, dt * 12); const ca = cos(hero.a), sa = sin(hero.a); rod.position.set(hero.x + sa * .42 + ca * .22 * -1, 1.02 + (hero.y || 0), hero.z + ca * .42 + sa * .22); const ya = atan2(bx - rod.position.x, bz - rod.position.z); rod.rotation.set(0, 0, 0); rod.rotateY(ya); rod.rotateX(ang); rod.updateMatrix(); tip.set(0, 2.08, 0).applyMatrix4(rod.matrix); bob.position.set(bx, by, bz); dv.copy(bob.position); dv.y += .3; dv.sub(tip); cord.position.copy(tip).addScaledVector(dv, .5); cord.scale.set(1, dv.length(), 1); cord.quaternion.setFromUnitVectors(UP, dv.normalize());
  }
  return {
    start, step, stand, stop: () => { if (st !== 'off') quit(); mats?.dispose(); }, get busy() { return st !== 'off'; }, get st() { return st; }, press, begin, quit, splash: (x, z) => { wave.visible = true; wave.position.set(x, .08, z); wt = 0; },
    // 낚시 대회가 열리는 동안에는 그림자와 배를 치운다
    hush(on) { if (on && st !== 'off') quit(); quiet = on; boat.visible = !on; for (const f of pond) f.m.visible = !on; },
    get F() { return F; }, pond: () => pond,
    // 물가 1.7걸음 안이면 낚시할 수 있다
    near() { if (st !== 'off') return null; const e = edge(hero.x, hero.z); return e < 1.7 || inDock(hero.x, hero.z) ? { id: 'lake', label: '낚시하기', icon: 'fish', run: begin } : null; },
    tap() { if (st === 'off') return false; press(); return true; },
    pose(m) { if (st === 'off' || st === 'got' || hero.throwT > 0) return; m.b.armR.rotation.set(-1.15, 0, .2); m.b.armL.rotation.set(-1.15, 0, -.2); },
    skirt, by: (x, z) => hypot(x - X, z - Z) < 12,
    // 따라다니는 친구도 물 위에 서지 않게: 아이가 나루에 있으면 나루 위로, 아니면 물가로
    dry(q) { const z = q.z - Z, dx = q.x - X - 2.4, up = inDock(hero.x, hero.z) && Math.abs(dx) < 3 && z > 1.6 && z < 8.3 || Math.abs(dx) < 1.05 && z > 2.2 && z < 8.3; if (up) { q.x = X + 2.4 + clamp(dx, -.62, .62); q.z = max(q.z, Z + 3.9); q.y = .26; q.dock = 1; return; } if (q.dock) { q.dock = 0; q.y = 0; } const e = edge(q.x, q.z); if (e < .8 && e > -5) { const a = atan2(q.x - X, z), r = rim(a) + .8; q.x = X + sin(a) * r; q.z = Z + cos(a) * r; } },
    // 물에는 들어가지 못한다. 나루 위로는 걸어갈 수 있다
    fix() { const d = inDock(hero.x, hero.z); hero.y = d && hero.z < Z + 8.3 ? .26 : 0; if (d) { if (hero.z < Z + 3.92) hero.z = Z + 3.92; if (hero.z < Z + 7) hero.x = clamp(hero.x, X + 1.65, X + 3.15); return; } const e = edge(hero.x, hero.z); if (e < .95) { const a = atan2(hero.x - X, hero.z - Z), r = rim(a) + .95; if (e < -3) return; hero.x = X + sin(a) * r; hero.z = Z + cos(a) * r; } },
    view(l, e, tall, asp) { if (st === 'off') return false; const g = st === 'got', d = g ? (tall ? 11.4 : 7.6) : tall ? 14 : 10.5, mx = g ? hero.x : mix(hero.x, bx || fx, .45), mz = g ? hero.z : mix(hero.z, bz || fz, .4); l.set(mx + (g && !tall ? .9 : 0), g ? (tall ? .9 : 1.75) : .6, mz); e.set(mx, g ? 3.4 : d * .62, mz + d * .82); return true; },
  };
}
