// 방울 호수: 물고기들은 하늘이 궁금하다. 물가 어디서나 방울을 불어 태워 주면, 하늘 구경을 하고 다시 호수로 돌아간다. 만난 물고기는 도감에 적는다
import * as THREE from '../vendor/three.module.min.js';
import { MAT, Clay } from '../models.js';
import { SCR } from '../size.js';
import { tr } from '../lang.js';
import { rnd, clamp, mix, pick, RAIN } from '../quest/kit.js';
import { block, lakeMesh, dockGeo, boatGeo, reedGeo, padGeo, stoneGeo } from './art.js';
import { aqua } from '../look/water.js';
import { POND, JUNK, pondGeo, outNow } from './fish.js';
import { ball, ringOf, wandGeo, hold, needOf, fit, sizeAt, judge, tick, deep, popAt, POP, LAY, SPEED } from './bubble.js';
const { sin, cos, hypot, atan2, PI, min, max } = Math, TAU = PI * 2, PAY = [0, 3, 6, 12, 30], RATE = [0, 10, 5, 2, .55], REACH = 9.6;
// 물가의 모양: 가운데에서 각도(0 = 남쪽 +z, 시계 반대)마다 거리
const rim = a => 7.1 * (1 + .07 * sin(a * 3 + .6) + .045 * sin(a * 5 + 2));

export function makeLake(c) {
  const { S, hero, sfx, burst, input, turn, hint } = c; S.fish ??= {};
  let X = 0, Z = 0, st = 'off', t = 0, pond = [], F = null, wand, bub, wrap, band, mark, wave, wt = 1, got = null, quiet = false, card = null, boat, box = null, cry = null, pal = 0, rushes = [], down = false, q = 0, step1 = 0, layer = 0, need = .5, verdict = 0, late = 0, outs = [], due = [], now = 0, miss = 0, glow = 0, side = 0; const tip = new THREE.Vector3(), up = new THREE.Vector3(), at0 = new THREE.Vector3(), p = new THREE.Vector3(), time = aqua.clock, /* 새 물을 그리지 못하는 휴대폰에서는 예전처럼 하얀 고리 하나로 물결을 보여 준다 */ old = !c.look || c.look.bad;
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
    [X, Z] = c.at.lake; st = 'off'; quiet = down = false; pond = []; outs = []; due = []; F = got = null; const W = c.add(lakeMesh(rim, time, c.look)); aqua.calm(); if (c.look) c.look.pool = { o: W, r: 8, y: .05, k: 1, every: 2 }; W.position.set(X, .045, Z); W.renderOrder = 1;
    const stones = [], reeds = rushes = [], pads = [[], []]; for (let k = 0; k < 46; k++) { const a = k / 46 * TAU, x = X + sin(a) * (rim(a) + .22), z = Z + cos(a) * (rim(a) + .22); if (Math.abs(x - X - 2.4) < 1.5 && z > Z) continue; stones.push({ x, z, a: a * 3, s: rnd(.75, 1.25) }); } for (let k = 0; k < 26; k++) { const a = 1.2 + k / 26 * 3.9 + rnd(.12), d = rim(a) + rnd(-.55, .5); reeds.push({ x: X + sin(a) * d, z: Z + cos(a) * d, a: rnd(6), s: rnd(.75, 1.25) }); }
    for (let k = 0; k < 11; k++) { const a = rnd(1.1, 5.3), d = rim(a) * rnd(.72, .9); pads[k % 2].push({ x: X + sin(a) * d, z: Z + cos(a) * d, y: .07, a: rnd(6), s: rnd(.75, 1.15) }); }
    c.scatter(c.G3('tw_stone', stoneGeo), MAT.soft, stones, true); c.scatter(c.G3('tw_reed', reedGeo), MAT.sway, reeds, true); c.scatter(c.G3('tw_pad0', () => padGeo('#ff9fc4')), MAT.soft, pads[0], false); c.scatter(c.G3('tw_pad1', () => padGeo('')), MAT.soft, pads[1], false);
    c.add(block([[c.G3('tw_dock', dockGeo), X + 2.4, Z + 8, 0, 1]])); boat = new THREE.Mesh(c.G3('tw_boat', boatGeo), MAT.soft); boat.castShadow = true; boat.position.set(X - 2.6, .02, Z - 1.6); boat.rotation.y = .9; c.add(boat);
    wand = new THREE.Mesh(c.G3('tw_wand', wandGeo), MAT.soft); wand.castShadow = true; bub = ball(c); wrap = ball(c); band = ringOf(c); wave = new THREE.Mesh(new THREE.TorusGeometry(1, .03, 5, 30), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 })); wave.rotation.x = PI / 2; wave.userData.own = true; mark = new THREE.Mesh(c.G3('tw_mark', () => new THREE.RingGeometry(.93, 1.05, 44).rotateX(-PI / 2)), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: .9, depthWrite: false })); mark.renderOrder = 2; for (const o of [wand, wave, mark]) { o.visible = false; c.add(o); } for (const o of [bub, wrap, band]) c.add(o);
    for (let k = 0; k < 7; k++) spawn();
    c.place({ id: 'lake', x: X + 2.4, z: Z + 9.2, r: 0, tx: X, tz: Z, h: 2, hit: 5.6, name: '방울 호수', run: () => c.goTo(...stand(), begin, PI) });
  }
  // 물고기: 등을 물 위로 내놓고 헤엄친다. 드문 물고기는 반짝이며 잠깐만 놀다 간다
  function choose() { const L = Object.keys(POND).filter(outNow), n = {}; for (const f of pond) n[f.k] = (n[f.k] || 0) + 1; const w = L.map(k => RATE[POND[k][1]] * (S.fish[k] ? 1 : 1.5) / (1 + (n[k] || 0) * 6)); let r = Math.random() * (w.reduce((a, b) => a + b, 0) + 2.2); if (r < 1.5) return n.boot ? L[0] : 'boot'; if (r < 2.2) return n.chest ? L[0] : 'chest'; r -= 2.2; for (let i = 0; i < L.length; i++) if ((r -= w[i]) <= 0) return L[i]; return L[0]; }
  const sizeOf = k => JUNK[k] ? .8 : clamp(.5 + POND[k][3] / 100, .52, 1.4), rare = k => POND[k]?.[1] > 2;
  function spot() { for (;;) { const a = rnd(TAU), d = Math.sqrt(Math.random()) * rim(a) * .72, x = X + sin(a) * d, z = Z + cos(a) * d; if (!inDock(x, z) && hypot(x - boat.position.x, z - boat.position.z) > 1.7) return [x, z]; } }
  function spawn(k = choose()) { const m = new THREE.Mesh(pondGeo(k), MAT.food), [x, z] = spot(), [tx, tz] = spot(), s = sizeOf(k), f = { k, m, s, x, z, tx, tz, a: rnd(TAU), st: 'swim', w: rnd(9), v: JUNK[k] ? .12 : rnd(.45, .85), dive: 1, hop: 0, hw: rnd(3, 14), life: rare(k) ? rnd(40, 60) : 1e9, sp: 0 }; m.scale.setScalar(s); m.rotation.order = 'YXZ'; m.position.set(x, -2, z); c.add(m); pond.push(f); return f; }
  const drop = f => { f.m.removeFromParent(); const i = pond.indexOf(f); if (i >= 0) pond.splice(i, 1); if (F === f) F = null; };
  // 퐁당: 왕관처럼 둥글게 튀는 물방울과, 그 자리에서 퍼져 나가는 물결 고리. n = 세기 (3 톡, 6 물고기, 12 풍덩).
  // 물방울은 26m보다 멀면 화면에서 두 점도 안 되므로 만들지 않는다 (주인공이 호수에서 멀리 있을 때 물고기가 뛰는 것)
  const ring = (x, z, k) => { if (old) { wave.visible = true; wave.position.set(x, .08, z); wt = 0; } else aqua.ring(x, z, k); };
  const splash = (x, z, n = 8) => { if (hypot(hero.x - x, hero.z - z) < 26) c.splash(x, .05, z, n / 8, old ? 0 : .13); ring(x, z, min(1.3, .4 + n / 13)); };
  function swim(f, dt, T) {
    f.life -= dt; const mine = f === F && st !== 'got', junk = JUNK[f.k]; let sp = f.v; if (f.st === 'wrap' || f.st === 'ride') return; if (mine && st !== 'aim') sp = 0; else if (mine) sp *= .35; if (f.life < 0 && !mine) { f.dive = min(1.2, f.dive + dt * .9); if (f.dive >= 1.2) { drop(f); due.push(rnd(1, 3)); return; } } else f.dive = max(0, f.dive - dt * .8);
    const dx = f.tx - f.x, dz = f.tz - f.z, d = hypot(dx, dz); if (sp) { if (d < .4) [f.tx, f.tz] = spot(); else { junk ? f.a += dt * .2 : turn(f, atan2(dx, dz), dt * 2.4); const h = junk ? atan2(dx, dz) : f.a; f.x += sin(h) * sp * dt; f.z += cos(h) * sp * dt; } } else turn(f, atan2(hero.x - f.x, hero.z - f.z) + .9, dt * 3);
    if (!junk && f.hop <= 0 && !mine && f.dive <= 0 && (f.hw -= dt) < 0) { f.hop = 1; f.hw = rnd(7, 20); if (hypot(hero.x - X, hero.z - Z) < 18) splash(f.x, f.z, 5); }
    let y = deep(f.k, f.s) + sin(T * 2.2 + f.w) * .03 - f.dive * 1.5, tilt = -.08; if (f.hop > 0) { f.hop -= dt * 1.25; const k = 1 - max(0, f.hop); y += sin(k * PI) * (.7 + f.s * .35); tilt = -cos(k * PI) * .85; f.x += sin(f.a) * dt * 1.1; f.z += cos(f.a) * dt * 1.1; if (f.hop <= 0) splash(f.x, f.z, 6); }
    f.m.position.set(f.x, y, f.z); f.m.rotation.set(tilt, f.a + (junk ? 0 : sin(T * (4 + sp * 4) + f.w) * .17), junk ? sin(T * 1.7 + f.w) * .16 : 0); if (rare(f.k) && f.dive <= 0 && Math.random() < dt * 5) burst(f.x + rnd(-.5, .5), .45, f.z + rnd(-.4, .4), 1, 'star', ['#fff3b8', '#ffd24a'], 1, .12);
  }

  /* ---------- 방울 불기 ---------- */
  const ease = () => S.tipBub > 5 ? 0 : 1 - (S.tipBub || 0) / 6;
  function pickF(x = hero.x, z = hero.z, r = REACH) { let b = null; for (const f of pond) { if (f.dive > .3 || f.life < 1 || f.hop > 0) continue; const d = hypot(f.x - x, f.z - z); if (d < r && hypot(f.x - hero.x, f.z - hero.z) < REACH + 1.5 && (!b || d < b[1])) b = [f, d]; } return b?.[0] || null; }
  function begin() { if (st !== 'off') return; c.stopWalk(); hero.sp = 0; down = false; layer = 0; F = null; panel(); aimed(); sfx.pop(); if (!S.tipBub) hint(tr('물고기들이 하늘 구경을 하고 싶대요! 화면을 꾹 눌러 방울을 불어요.'), 5); }
  function aimed() { st = 'aim'; t = 0; q = 0; if (!F) F = pickF(); }
  function panel() {
    box?.remove(); box = document.createElement('div'); box.id = 'blow'; box.innerHTML = `<div class="bpad"></div><button class="round" data-k="x" aria-label="${tr('그만하기')}">${c.icon('x')}</button><p>${tr('꾹 눌러요')}</p>`; const pad = box.firstChild;
    pad.onpointerdown = e => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } press(e); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, lift); pad.oncontextmenu = e => e.preventDefault(); box.querySelector('[data-k]').onclick = () => { sfx.pop(); quit(); }; document.body.append(box); addEventListener('keyup', off);
  }
  const off = e => { if (/^(Space|Enter)$/.test(e.code)) lift(); };
  function quit() { free(); if (F) { F.st = 'swim'; F = null; } st = 'off'; down = false; layer = 0; bub.visible = wrap.visible = band.visible = mark.visible = wand.visible = false; hideCard(); cry?.remove(); cry = null; box?.remove(); box = null; removeEventListener('keyup', off); }
  function press(e) {
    down = true; if (st === 'got') { if (t > .9) again(); down = false; return; } if (st !== 'aim') return; if (e && !layer) { const g = c.groundAt(e), f = g && pickF(g.x, g.z, 1.5); if (f) F = f; } start1();
  }
  function start1() { c.$('msg').classList.add('off'); if (!F) F = pickF(); if (!F) { down = false; return hint(tr('물고기가 가까이 올 때까지 조금만 기다려요.'), 2.4); } if (F.st !== 'wrap') F.st = 'look'; st = 'blow'; t = 0; step1 = 0; need = needOf(F.k, F.s) * (1 + layer * .14); sfx.puff(); }
  function lift() { if (!down) return; down = false; if (st !== 'blow') return; if (q < .34) { st = 'aim'; t = 0; q = 0; bub.visible = false; if (F?.st === 'look') F.st = 'swim'; return hint(tr('꾹 누르고 있으면 방울이 점점 커져요!'), 2.6); } go(); }
  function go() { verdict = judge(q, ease()); st = 'fly'; t = 0; at0.copy(bub.position); band.visible = false; sfx.throw(); hero.throwT = .55; if (!verdict && Math.abs(q - 1.03) < .085) { glow = 1; sfx.friend(6); } else glow = 0; }
  function burstBig() { popAt(burst, bub.position, need * q, 0); bub.visible = band.visible = false; sfx.pop(); setTimeout(() => sfx.no(), 90); down = false; if (F?.st === 'look') F.st = 'swim'; st = 'oops'; t = 0; miss++; hint(tr('펑! 너무 컸어요. 노란 띠에 닿으면 손을 떼요!'), 3); }
  /* 방울이 물고기에게 닿았을 때 */
  function arrive() {
    if (!F) { bub.visible = false; return aimed(); }
    if (verdict < 0) { popAt(burst, bub.position, need * q, 0); bub.visible = false; sfx.pop(); if (F.st !== 'wrap') { F.st = 'swim'; F.hop = JUNK[F.k] ? 0 : 1; } st = 'oops'; t = 0; miss++; return hint(tr('통! 방울이 작아요. 조금만 더 크게 불어요!'), 3); }
    if (verdict > 0) return;
    layer++; miss = 0; F.st = 'wrap'; splash(F.x, F.z, 12); sfx.bubble(); wrap.set(F.x, .1, F.z, need, glow); bub.visible = false; late = 9; const all = JUNK[F.k] ? 1 : LAY[POND[F.k][1]]; if (glow) { burst(F.x, .8, F.z, 12, 'star', RAIN, 3, .15); c.addStars(2); }
    if (layer < all) { if (glow) hint(tr('딱 맞았어요! 한 겹 더 불어요. {0}/{1}', layer, all), 3); else hint(tr('한 겹 더! 이 물고기는 방울이 {1}겹 필요해요. {0}/{1}', layer, all), 3); st = 'aim'; t = 0; q = 0; if (down) start1(); return; }
    if (glow) hint(tr('딱 맞았어요!'), 1.4); st = 'ride'; t = 0; F.st = 'ride'; side = pick([-1, 1]); sfx.bloom();
  }
  function flee() { popAt(burst, wrap.position, need, 0); wrap.visible = bub.visible = band.visible = false; sfx.pop(); layer = 0; down = false; if (F) { F.st = 'swim'; F.hop = 1; F.x = clamp(F.x, X - 6, X + 6); F = null; } hint(tr('앗, 방울이 톡 터졌어요! 다시 해 봐요.'), 2.8); st = 'oops'; t = 0; }
  function land() {
    const k = F.k; pond.splice(pond.indexOf(F), 1); got = F; F = null; layer = 0; st = 'got'; t = 0; c.$('msg').classList.add('off'); S.tipBub = min(9, (S.tipBub || 0) + 1); hero.cheer = 1.6; sfx.win(); burst(hero.x, 3.1, hero.z, 14, 'star', RAIN, 3.6, .17); c.did('fish'); due.push(1.5);
    if (JUNK[k]) { const n = k === 'chest' ? 40 : 8; c.addStars(n); showCard(k, tr(JUNK[k][0]), tr(JUNK[k][1]), n, 0, ''); return c.save(); }
    const [name, r, lo, hi, , say] = POND[k], u = Math.pow(Math.random(), 1.5), cm = Math.round((lo + (hi - lo) * u) * 10) / 10, o = S.fish[k], first = !o, best = !first && cm > o[1]; S.fish[k] = [(o?.[0] || 0) + 1, max(cm, o?.[1] || 0)]; const n = PAY[r] + (first ? 10 : 0); c.addStars(n); let more = ''; const cnt = Object.keys(S.fish).length; if (first) more = c.fishGift(cnt); showCard(k, tr(name), tr(say), n, cm, first ? tr('처음 만났어요!') : best ? tr('새 기록!') : '', more); c.save();
  }
  function showCard(k, name, say, n, cm, tag, more = '') { hideCard(); card = document.createElement('div'); card.id = 'catch'; card.innerHTML = `${tag ? `<em>${tag}</em>` : ''}<img alt="" src="${c.thumb('fi', k)}"><div><b>${name}</b>${cm ? `<span>${cm} cm</span>` : ''}<p>${say}</p>${more}<p class="pay">${c.icon('star', 'star')}+${n}</p></div><div class="row"><button class="btn soft" data-k="x">${tr('그만하기')}</button><button class="btn" data-k="go">${tr('한 번 더')}</button></div>`; card.onclick = e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k === 'x') quit(); else if (k === 'go') again(); }; document.body.append(card); }
  const hideCard = () => { card?.remove(); card = null; };
  /* 하늘 구경을 마친 물고기는 방울을 타고 호수 위로 돌아가 퐁당 들어간다 */
  function free() { if (!got) return; const f = got, b = ball(c); got = null; c.add(b); wrap.visible = false; const a = atan2(X - f.m.position.x, Z - f.m.position.z); outs.push({ f, b, x: f.m.position.x, y: f.m.position.y, z: f.m.position.z, a, t: 0, r: f.r || .6 }); sfx.bubble(); }
  function again() { free(); hideCard(); aimed(); }
  function away(dt, T) { for (const o of [...outs]) { o.t += dt * .75; const k = min(1, o.t), d = k * 4.6, x = o.x + sin(o.a) * d, z = o.z + cos(o.a) * d, m = o.f.m; if (k < 1) { const y = o.y + sin(k * PI) * .9 - k * 1.1; m.rotation.y = T * 1.6; fit(m, o.f.k, x, y, z); o.b.set(x, y, z, o.r); continue; } if (!o.d) { o.d = 1; o.vy = 0; o.h = o.y - 1.1; popAt(burst, { x, y: o.h, z }, o.r, 0); o.b.free(); sfx.pop(); m.rotation.set(.9, o.a, 0); } o.vy += dt * 11; o.h -= o.vy * dt; m.position.set(x, o.h, z); if (o.h < -.4) { m.removeFromParent(); splash(x, z, 12); sfx.wet(); outs.splice(outs.indexOf(o), 1); } } }
  function step(dt, T, open) {
    time.value = now = T; tick(T); t += dt; wt = min(1, wt + dt * 1.1); if (wave.visible) { wave.scale.setScalar(.25 + wt * 1.4); wave.material.opacity = (1 - wt) * .8; if (wt >= 1) wave.visible = false; } boat.position.y = .03 + sin(T * 1.3) * .03; boat.rotation.z = sin(T * 1.1) * .03; if (outs.length) away(dt, T); if (quiet) return; const seen = hypot(hero.x - X, hero.z - Z) < 34;
    if (seen) { for (const f of [...pond]) swim(f, dt, T); for (let i = due.length; i--;) if ((due[i] -= dt) < 0) { due.splice(i, 1); const f = spawn(); if (st !== 'off' && POND[f.k]?.[1] > 3) { hint(tr('전설의 물고기가 나타났어요! 가기 전에 태워 줘요!'), 3); sfx.twinkle(); } } }
    if (st === 'off') return; if (pal > 0) { pal -= dt; hero.x += (X + 2.95 - hero.x) * min(1, dt * 3); } if (!open) return quit(); if (hypot(input.x, input.y) > .3) return quit();
    if (st === 'aim' && !layer && F && (hypot(F.x - hero.x, F.z - hero.z) > REACH + 1.6 || F.dive > .3)) { F.st = 'swim'; F = null; } if (st === 'aim' && !F) F = pickF(); if (layer && st !== 'ride' && st !== 'got' && (late -= dt) < 0 && st !== 'fly') return flee();
    turn(hero, st === 'got' ? 0 : F ? atan2(F.x - hero.x, F.z - hero.z) : atan2(X - hero.x, Z - hero.z), dt * 7); const show = st !== 'got'; wand.visible = show; if (show) hold(wand, { x: hero.x, y: hero.y || 0, z: hero.z, a: hero.a }, true, tip, up, st === 'blow' ? .06 + sin(T * 18) * .012 : st === 'fly' && t < .25 ? .7 : 0);
    mark.visible = !!F && (st === 'aim' || st === 'blow') && F.st !== 'wrap' && F.dive <= .3; if (mark.visible) { mark.position.set(F.x, .075, F.z); mark.scale.setScalar(needOf(F.k, F.s) * (1.12 + sin(T * 5) * .06)); }
    if (F?.st === 'wrap') { const y = .1 + sin(T * 3) * .05, w = late < 3 ? .05 + .05 * sin(T * 22) : .03; F.m.rotation.set(0, F.a + sin(T * 9) * .25, sin(T * 7) * .1); fit(F.m, F.k, F.x, y + .12, F.z); wrap.set(F.x, y + .12, F.z, needOf(F.k, F.s) * (1 + (layer - 1) * .14), glow * .5, w); }
    const ask = !(S.tipBub > 5) && st === 'aim'; if (box.lastChild.classList.contains('on') !== ask) box.lastChild.classList.toggle('on', ask);
    if (st === 'blow') {
      const sp = JUNK[F.k] ? 1.25 : SPEED[POND[F.k][1]] + .35 * ease(); q = sizeAt(t, sp); if (q >= POP) return burstBig(); const v = judge(q, ease()), r = need * q; p.copy(tip).addScaledVector(up, r * .96); bub.set(p.x, p.y, p.z, r, v ? 0 : .85, .014 + max(0, q - 1.25) * .12); band.set(p, need, ease(), !v, c.cam); const n = q / .115 | 0; if (n !== step1) { step1 = n; sfx.soft(v < 0 ? 58 + n : v ? 80 - n : 67 + n, .09); if (!v && !cry) { cry = c.bubble(tr('지금!')); cry.classList.add('now'); } } if (v > 0 || v < 0) { cry?.remove(); cry = null; } if (cry) c.putTag(cry, p.x, p.y + need * 1.3 + .1, p.z, true);
    } else { cry?.remove(); cry = null; band.visible = false; }
    if (st === 'aim' && down && t > .05) start1();
    if (st === 'fly') { const k = min(1, t / .62), e = k * k * (3 - 2 * k), tx = verdict > 0 ? at0.x + side : F.x, tz = verdict > 0 ? at0.z - .5 : F.z, r = need * q; if (verdict > 0) { bub.set(at0.x + sin(t * 2) * .5, at0.y + t * 2.2, at0.z, r, 0, .05); if (t > 1) { popAt(burst, bub.position, r, 0); bub.visible = false; sfx.pop(); st = 'oops'; t = 0; miss++; if (F?.st === 'look') F.st = 'swim'; hint(tr('너무 커서 하늘로 날아갔어요! 조금 일찍 손을 떼요.'), 3); } } else { bub.set(mix(at0.x, tx, e), mix(at0.y, .15, e) + sin(k * PI) * .7, mix(at0.z, tz, e), r, glow * .8, .03 + .04 * (1 - k)); if (k >= 1) arrive(); } }
    else if (st === 'oops') { if (t > .8) aimed(); }
    else if (st === 'ride' && F) { const k = min(1, t / 1.25), e = k * k * (3 - 2 * k), r0 = needOf(F.k, F.s) * (1 + (layer - 1) * .14), r1 = min(r0, .82), s = r1 / r0, x1 = hero.x, y1 = (hero.y || 0) + 2.5 + r1, z1 = hero.z + .15, w = sin(k * PI) * (SCR.w < SCR.h ? .7 : 1.5) * side, y = mix(.2, y1, e) + sin(k * PI) * .6; const fx = mix(F.x, x1, e) + w, fz = mix(F.z, z1, e); F.m.rotation.set(0, F.a + e * TAU * 1.25, 0); F.m.scale.setScalar(F.s * mix(1, s, e)); fit(F.m, F.k, fx, y, fz); wrap.set(fx, y, fz, mix(r0, r1, e), glow * .5, .03); F.r = r1; if (Math.random() < dt * 14) c.drip(fx + rnd(-.12, .12), y - r0 * .8, fz + rnd(-.12, .12), .05, old ? 0 : .07); if (k >= 1) land(); }
    else if (st === 'got' && got) { const y = (hero.y || 0) + 2.5 + got.r + sin(T * 2.6) * .06; got.m.rotation.set(0, PI / 2 + sin(T * 1.4) * .7, sin(T * 6) * .06); fit(got.m, got.k, hero.x, y, hero.z + .15); wrap.set(hero.x, y, hero.z + .15, got.r, glow * .4, .022); }
  }
  return {
    start, step, stand, ripple: (x, z, n = 3) => splash(x, z, n), ring, stop: () => { if (st !== 'off') quit(); for (const o of outs) if (!o.d) o.b.free(); outs = []; bub?.free(); wrap?.free(); band?.free(); bub = null; }, get busy() { return st !== 'off'; }, get st() { return st; }, press, lift, begin, quit, get q() { return q; }, get layer() { return layer; }, spawn, take(f) { F = f; }, 
    // 방울 대회가 열리는 동안에는 물고기와 배를 치운다
    hush(on, all = 1) { if (on && st !== 'off') quit(); quiet = on; boat.visible = !on || !all; for (const f of pond) f.m.visible = !on; },
    get F() { return F; }, pond: () => pond,
    // 물가 1.7걸음 안이면 방울을 불 수 있다
    near() { if (st !== 'off') return null; const e = edge(hero.x, hero.z); return e < 1.7 || inDock(hero.x, hero.z) ? { id: 'lake', label: '방울 불기', icon: 'fish', run: begin } : null; },
    tap(e) { if (st === 'off') return false; press(e); return true; },
    pose(m) { if (st === 'off' || st === 'got') return; const k = st === 'fly' && t < .25 ? .5 : 0; m.b.armR.rotation.set(-1.5 + k, 0, -.35); m.b.armL.rotation.set(-.25, 0, .12); },
    get boat() { return boat; }, reeds: () => rushes, skirt, by: (x, z) => hypot(x - X, z - Z) < 12,
    // 따라다니는 친구도 물 위에 서지 않게: 아이가 나루에 있으면 나루 위로, 아니면 물가로
    dry(q) { const z = q.z - Z, dx = q.x - X - 2.4, up = inDock(hero.x, hero.z) && Math.abs(dx) < 3 && z > 1.6 && z < 8.3 || Math.abs(dx) < 1.05 && z > 2.2 && z < 8.3; if (up) { q.x = X + 2.4 + clamp(dx, -.62, .62); q.z = max(q.z, Z + 3.9); q.y = .26; q.dock = 1; return; } if (q.dock) { q.dock = 0; q.y = 0; } const e = edge(q.x, q.z); if (e < .8 && e > -5) { const a = atan2(q.x - X, z), r = rim(a) + .8; q.x = X + sin(a) * r; q.z = Z + cos(a) * r; } },
    // 나루에서 방울을 부는 동안 단짝은 옆에 나란히 서서 물고기를 본다
    perch() { if (st === 'off' || !inDock(hero.x, hero.z) || hero.z > Z + 6) return null; pal = .3; return [X + 1.8, hero.z, st === 'got' ? .25 : F ? atan2(F.x - X - 1.8, F.z - hero.z) : PI]; },
    // 물에는 들어가지 못한다. 나루 위로는 걸어갈 수 있다
    fix() { const d = inDock(hero.x, hero.z); hero.y = d && hero.z < Z + 8.3 ? .26 : 0; if (d) { if (hero.z < Z + 3.92) hero.z = Z + 3.92; if (hero.z < Z + 7) hero.x = clamp(hero.x, X + 1.65, X + 3.15); return; } const e = edge(hero.x, hero.z); if (e < .95) { const a = atan2(hero.x - X, hero.z - Z), r = rim(a) + .95; if (e < -3) return; hero.x = X + sin(a) * r; hero.z = Z + cos(a) * r; } },
    view(l, e, tall, asp) {
      if (st === 'off') return false; const g = st === 'got' || st === 'ride' && t > .5, tx = F ? F.x : hero.x + sin(hero.a) * 3, tz = F ? F.z : hero.z + cos(hero.a) * 3, big = g || !F ? 0 : min(1, max(0, needOf(F.k, F.s) * (1 + layer * .14) - .55)), low = !tall && SCR.h < 480;
      const d = g ? (tall ? 12.8 : low ? 12 : 8.8) : tall ? 15.5 + big * 3 : 11 + big * 3.6, mx = g ? hero.x : st === 'blow' && tall ? mix(hero.x - cos(hero.a) * .3, tx, .14) : mix(hero.x, tx, tall ? .3 : .42), mz = g ? hero.z : mix(hero.z, tz, .4);
      l.set(mx + (g && !tall ? .9 : 0), g ? (tall ? 1.7 : low ? 1.55 : 2.2) : 1.2 + big * (tall ? .4 : 1.5), mz); e.set(mx, g ? 3.8 : d * .62, mz + d * .82); return true;
    },
  };
}
