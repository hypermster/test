// 수정 숲 (v117): 노래하는 수정 다섯 개. 수정이 들려준 가락을 그대로 따라 하는 「메아리 놀이」. 놀이를 하지 않을 때는 악기처럼 그냥 친다
import * as THREE from '../vendor/three.module.min.js';
import { tr } from '../lang.js';
import { geoOf, CLUSTER, ROCKS, GEMLET, TONES, ECHO } from './wildart.js';
const { sin, cos, hypot, max, exp, random, PI } = Math;
/* 왼쪽부터 도 레 미 솔 라. 어떤 차례로 쳐도 듣기 좋다 */
const NOTE = [72, 74, 76, 79, 81], ANG = [-66, -33, 0, 33, 66].map(a => a * PI / 180), RAD = 5.2, SC = 1.25, TOUCH = 1.7, LIVES = 2, PALE = ['#a8e6ef', '#e9fbff'];
const SAY = ['수정 숲에 온 걸 환영해!', '수정을 톡 치면 맑은 소리가 나. 한번 쳐 볼래?', '메아리 돌에서 「메아리 놀이」를 해 봐. 수정이 들려준 가락을 그대로 따라 하는 거야.', '가락이 길어질수록 별을 많이 받아!', '밤에 오면 수정이 반짝반짝 빛나서 정말 예뻐.'];

export function makeGrove(U) {
  const { c } = U, { hero, sfx, burst, hint, icon } = c;
  let X = 0, Z = 0, ready = false, shown = true, cr = [], tag = null, G = null, armed = -1, base = .16, drawn = '';
  /* 놀이하는 동안에는 장소 이름표가 수정을 가리지 않게 한다 */ const busy = () => !!G;
  const rnd = not => { let k; do k = random() * 5 | 0; while (k === not); return k; };
  /* 수정 하나를 울린다 */
  function ring(j, loud = 1) { const q = cr[j]; q.glow = 1; q.pop = 1; sfx.note(NOTE[j], .55); burst(q.x, 3.1, q.z, loud ? 4 : 2, 'note', TONES[j], 2.4, .2); }
  const paint = () => {
    if (!G) return; const s = G.st === 'play' ? 'p' + G.i + G.life + G.seq.length : G.st + G.life; if (s === drawn) return; drawn = s;
    const hearts = Array.from({ length: LIVES }, (_, k) => icon('heart', k < G.life ? '' : 'no')).join('');
    tag.innerHTML = G.st === 'play' ? G.seq.map((k, i) => `<i ${i < G.i ? `class="on" style="--c:${TONES[k][0]}"` : ''}></i>`).join('') + hearts : `<span>${tr({ good: '잘했어요!', oops: '다시 들어 봐요', end: '아쉬워요!' }[G.st] || '잘 들어 봐요')}</span>` + hearts;
  };
  function begin() {
    if (!ready) return U.need('gem'); if (G) return; sfx.pop(); G = { seq: [rnd(-1)], st: 'wait', t: .9, k: 0, i: 0, life: LIVES, ok: 0, idle: 0 }; G.seq.push(rnd(G.seq[0])); drawn = ''; armed = -1;
    hint('수정이 들려주는 가락을 잘 듣고, 그대로 따라 해 봐요!', 4);
  }
  function finish(quiet) {
    const n = G.ok, v = U.sv(); G = null; tag.hidden = true; if (n < 2) { if (!quiet) hint('괜찮아요! 메아리 돌에서 다시 해 볼 수 있어요.', 3); return; }
    const best = n > (v.echo || 0), stars = (n - 1) * 2 + (best ? 5 : 0); if (best) v.echo = n; c.addStars(stars); hero.cheer = 1.2; best ? sfx.win() : sfx.cheer(); burst(X, 1.2, Z, 14, 'star', TONES.map(q => q[0]), 3.4, .18);
    U.toast(c.thumb('d', 'w_gem'), best ? tr('새 기록이에요!') : tr('메아리 놀이'), tr('{0}마디를 따라 했어요', n), stars); c.save();
  }
  /* 놀이하는 사람이 수정을 쳤다 */
  function strike(j) {
    if (!G) return ring(j); if (G.st !== 'play') return; G.idle = 0;
    if (j === G.seq[G.i]) { ring(j); if (++G.i === G.seq.length) { G.ok = G.seq.length; G.seq.push(rnd(G.seq[G.seq.length - 1])); G.st = 'good'; G.t = 1.15; sfx.friend(2); burst(X, 1, Z, 8, 'star', TONES.map(q => q[0]), 3, .16); } }
    else { G.life--; sfx.no(); cr[j].shake = .5; if (G.life <= 0) { G.st = 'end'; G.t = .8; } else { G.st = 'oops'; G.t = 1.3; } }
  }
  function start() {
    [X, Z] = c.at.gem; ready = false; shown = true; cr = []; G = null; armed = -1; drawn = '';
    const at = i => [X + sin(ANG[i]) * RAD, Z - cos(ANG[i]) * RAD], back = [[-6.4, 1.5, .9, .4], [6.4, 1.8, .85, 2.9]], small = [[-5.6, 3.6, 0, 1.6], [-4.4, 5, 3, 1.9], [5.3, 4.5, 1, 1.7], [6.5, 3.6, 4, 1.5], [-2.3, 6.1, 1, 1.4], [2.4, 5.7, 2, 1.5], [-6.7, -.6, 2, 1.7], [6.8, -.4, 4, 1.6]];
    for (let i = 0; i < 5; i++) c.hard.push({ x: at(i)[0], z: at(i)[1], r: 1 }); c.hard.push({ x: X, z: Z, r: .8 });
    for (const [x, z, s] of back) c.hard.push({ x: X + x, z: Z + z, r: .6 * s }); for (const [x, z, , sc] of small) c.hard.push({ x: X + x, z: Z + z, r: .28 * sc });
    c.place({ id: 'w_gem', x: X, z: Z + 1.75, r: 1.6, tx: X, tz: Z, h: .5, name: '메아리 돌', label: '메아리 놀이', icon: 'note', quiet: busy, run: begin });
    U.keeper('gem', 'unicorn', { h: 'wreath', hc: 2, n: 'bell', nc: 3 }, X - 2.9, Z + 4.3, .6, SAY); U.sprout('gem', X + 3.1, Z + 2.3, busy);
    const g = {}, make = (k, f) => U.job('gem', () => { g[k] = geoOf(k, f, 0); });
    make('g_rocks', ROCKS); make('g_echo', ECHO); make('g_pale', b => CLUSTER(b, ...PALE)); TONES.forEach((q, i) => { make('g_let' + i, b => GEMLET(b, ...q)); make('g_cl' + i, b => CLUSTER(b, ...q)); });
    U.job('gem', () => {
      const L = [[g.g_echo, X, Z, 0, 1]]; for (let i = 0; i < 5; i++) L.push([g.g_rocks, ...at(i), i * 1.3, SC]);
      for (const [x, z, s, r] of back) L.push([g.g_pale, X + x, Z + z, r, s], [g.g_rocks, X + x, Z + z, r + 1, s]); for (const [x, z, k, s] of small) L.push([g['g_let' + k], X + x, Z + z, x * 2.1, s]);
      U.still(L);
      for (let i = 0; i < 5; i++) { const [x, z] = at(i), mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: TONES[i][0], emissiveIntensity: base }), m = U.put(g['g_cl' + i], mat, x, 0, z); m.scale.setScalar(SC); m.rotation.y = -ANG[i] * .6; m.userData.worn = 1; cr.push({ m, mat, x, z, glow: 0, pop: 0, shake: 0 }); }
      tag = c.bubble(''); tag.className = 'tag wg'; ready = true;
    });
  }
  function step(dt, t, open) {
    if (!ready) return; const on = U.D.gem < 46; if (on !== shown) { shown = on; for (const q of cr) q.m.visible = on; } if (!on) { if (G) finish(true); return; }
    base = .16 + .34 * c.dusk();
    for (const q of cr) { if (q.glow > .004 || q.pop > 0 || q.shake > 0 || q.mat.emissiveIntensity !== base) { q.glow *= exp(-3 * dt); q.pop = max(0, q.pop - dt * 3.2); q.shake = max(0, q.shake - dt); q.mat.emissiveIntensity = base + q.glow * 1.15; const p = sin(q.pop * PI); q.m.scale.set(SC * (1 - p * .05), SC * (1 + p * .12), SC * (1 - p * .05)); q.m.rotation.z = sin(q.shake * 38) * q.shake * .16; } }
    /* 놀이를 하지 않을 때는 곁을 지나가기만 해도 울린다 (놀이 중에는 잘못 건드리지 않게, 누르거나 「수정 치기」 단추로만) */
    const free = open && !c.others() && !c.flying(); let near = -1, nd = TOUCH; for (let i = 0; i < 5; i++) { const d = hypot(hero.x - cr[i].x, hero.z - cr[i].z); if (d < nd) { nd = d; near = i; } }
    if (armed >= 0 && hypot(hero.x - cr[armed].x, hero.z - cr[armed].z) > TOUCH + .45) armed = -1; if (near >= 0 && near !== armed && free) { armed = near; if (!G) ring(near); }
    if (!G) return;
    if (U.D.gem > 11 || !free && c.others()) return finish(true);
    if (G.st === 'wait' || G.st === 'oops' || G.st === 'good') { if ((G.t -= dt) < 0) { G.st = 'show'; G.k = 0; G.t = .1; } }
    else if (G.st === 'show') { if ((G.t -= dt) < 0) { if (G.k < G.seq.length) { ring(G.seq[G.k++], 0); G.t = max(.4, .62 - G.seq.length * .025); } else { G.st = 'play'; G.i = 0; G.idle = 0; } } }
    else if (G.st === 'play') { if ((G.idle += dt) > 14) { G.idle = 0; if (G.again) return finish(); G.again = 1; G.st = 'oops'; G.t = .6; } }
    else if ((G.t -= dt) < 0) return finish();
    paint(); /* 알림판은 수정 줄 위에 둔다 (작은 화면에서 수정을 가리지 않게) */ U.tag(tag, X, 4.7, Z - RAD, true);
  }
  /* 놀이 중: 수정 곁이면 「수정 치기」, 아니면 「그만하기」 */
  function near() { if (!G || U.D.gem > 11) return null; let b = -1, bd = 2.4; for (let i = 0; i < 5; i++) { const d = hypot(hero.x - cr[i].x, hero.z - cr[i].z); if (d < bd) { bd = d; b = i; } } return b >= 0 && G.st === 'play' ? { label: '수정 치기', icon: 'note', run: () => strike(b) } : { label: '그만하기', icon: 'x', run: () => { sfx.pop(); finish(); } }; }
  function tap(e) {
    if (!ready || U.D.gem > 14) return false; const { origin: o, direction: d } = c.ray(e); let b = -1, bk = 1e9;
    for (let i = 0; i < 5; i++) { const x = cr[i].x - o.x, y = 1.45 - o.y, z = cr[i].z - o.z, k = x * d.x + y * d.y + z * d.z, e = hypot(x - d.x * k, y - d.y * k, z - d.z * k); if (e < 1.4 && e < bk) { bk = e; b = i; } }
    if (b < 0) return false; strike(b); return true;
  }
  function stop() { ready = false; G = null; cr = []; tag = null; }
  return { k: 'gem', start, step, stop, near, tap, begin, strike, get game() { return G; }, get ready() { return ready; }, get crystals() { return cr; } };
}
