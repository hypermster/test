// 통통 두더지: 뿅망치로 콩! 헬멧은 두 번, 황금은 다섯 점, 토끼는 때리지 않기. 시간이 다 되면 끝
import { THREE, mesh, rnd, clamp, mix, ease, RAIN, solid, shout, tallNow, own, once, race, seeded, frame, tr } from './kit.js';
import { tent, pops, crowd, make, LAMP, SHAPES } from './booth.js';
const { sin, cos, PI, abs, min, max, hypot } = Math, INK = '#3b2a3a', PX = 1.95, PZ = 1.72;
const FUR = { mole: ['#a5745a', '#edcfb0'], hat: ['#a5745a', '#edcfb0'], gold: ['#ffc933', '#fff3bd'], clock: ['#7fb6ea', '#e3f3ff'], king: ['#9a7bdc', '#eadcff'], bunny: ['#ffffff', '#fff0f4'] };
const moleGeo = (k, ko) => make(b => {
  const [F, L] = FUR[k], bun = k === 'bunny'; b.add('ball', F, [0, 0, 0], [.6, .92, .54]).add('ball', L, [0, -.1, .17], [.44, .66, .4]);
  if (bun) { b.pair('ball', F, [.23, 1.12, -.02], [.14, .46, .1], [0, 0, -.16]).pair('ball', '#ffb3c6', [.235, 1.12, .06], [.075, .34, .05], [0, 0, -.16]).add('ball', '#ff6f91', [.42, .74, .2], [.13, .09, .07], [0, 0, .5]).add('ball', '#ff6f91', [.2, .84, .22], [.13, .09, .07], [0, 0, -.2]).add('mini', '#ffd24a', [.31, .79, .27], .055); }
  b.add('ball', bun ? '#fff' : '#f6dcc0', [0, .33, .44], [bun ? .2 : .27, .18, .17]).add('mid', '#ff7f93', [0, bun ? .42 : .44, bun ? .6 : .62], bun ? [.06, .045, .04] : [.115, .09, .08]).pair('mid', '#ff9fb0', [.34, .34, .4], [.1, .065, .05], [0, .6, 0]);
  if (ko) { for (const s of [1, -1]) for (const r of [.78, -.78]) b.add('box', INK, [s * .2, .58, .465], [.2, .05, .05], [0, s * .35, r]); b.add('mid', '#8f3f4a', [0, .2, .56], [.1, .11, .05]).add('mini', '#ff8fa3', [0, .15, .6], [.06, .05, .03]); }
  else { b.pair('mid', INK, [.2, .58, .44], [.075, .1, .05]).pair('mini', '#fff', [.225, .62, .49], .03).add('smile', INK, [0, .26, .585], [.09, .07, .05], [0, 0, PI]); if (!bun) b.pair('box', '#fff', [.035, .19, .585], [.06, .09, .03]); }
  b.pair('mid', bun ? F : '#f5b79c', [.52, -.02, .34], [.17, .13, .13]); if (!bun) for (const s of [1, -1]) for (const q of [-.09, 0, .09]) b.add('mini', '#fff', [s * .52 + q, -.09, .45], [.03, .05, .03]);
  if (k === 'hat') b.add('dome', '#ffc62e', [0, .6, -.02], [.56, .48, .52], [-.12, 0, 0]).add('disc', '#f0a81e', [0, .63, .06], [.66, .07, .64], [-.12, 0, 0]).add('box', '#f0a81e', [0, 1.05, -.04], [.14, .1, .7], [-.12, 0, 0]).add('cyl', '#fff', [0, .88, .47], [.14, .1, .14], [1.35, 0, 0]).add('ball', '#fff6b8', [0, .89, .53], [.11, .11, .05]);
  if (k === 'gold') b.add(SHAPES.star, '#fff6c9', [0, -.18, .56], .2).add('cyl', '#ff8f3a', [0, .93, 0], [.2, .1, .2]);
  if (k === 'clock') { b.add('cyl', '#ff6f91', [0, -.2, .56], [.33, .12, .33], [1.57, 0, 0]).add('cyl', '#fff', [0, -.2, .6], [.27, .1, .27], [1.57, 0, 0]).add('box', INK, [0, -.13, .67], [.045, .17, .03]).add('box', INK, [.055, -.2, .67], [.13, .045, .03]).pair('mid', '#ff6f91', [.2, .11, .55], [.1, .08, .08]); }
  if (k === 'king') { b.add('cyl', '#ffc933', [0, .92, 0], [.36, .2, .36]); for (let q = 0; q < 6; q++) { const a = q * 1.0472 + .52; b.add('cone', '#ffc933', [sin(a) * .31, 1.13, cos(a) * .31], [.11, .3, .11]).add('mini', ['#ff6f91', '#6fc3f0'][q % 2], [sin(a) * .31, 1.3, cos(a) * .31], .06).add('mini', '#ff6f91', [sin(a) * .36, .92, cos(a) * .36], .055); } b.pair('ball', '#fff', [.15, .26, .6], [.17, .06, .05], [0, 0, -.35]).pair('ball', '#ff6f91', [.5, -.3, -.12], [.3, .55, .4], [0, 0, .2]); }
}, 1.7);
const hamGeo = () => make(b => { b.add('cyl', '#ffd24a', [0, -.75, 0], [.075, 1.6, .075]).add('ball', '#ff9f45', [0, -1.55, 0], .12); for (let k = 0; k < 7; k++) b.add('cyl', k % 2 ? '#e8415f' : '#ff6f85', [(k - 3) * .14, .1, 0], [k % 2 ? .3 : .36, .15, k % 2 ? .3 : .36], [0, 0, 1.57]); b.pair('cyl', '#fff', [.55, .1, 0], [.4, .16, .4], [0, 0, 1.57]).pair('cyl', '#ffd24a', [.64, .1, 0], [.3, .04, .3], [0, 0, 1.57]); }, 1.5);
export default function start(c) {
  const h = c.hero, tall = tallNow(), Q = seeded(c.seed), P = c.sfx, st = tent(c, '#ff9f5a', { sky: '#ffe6c9', pale: '#fff3dc' }), pop = pops(c), HOLE = [], show = race(c);
  // 놀이판
  const board = make(b => { b.add('box', '#7cc668', [0, -.16, 0], [6.3, .32, 5.7]).add('box', '#69b558', [0, -.34, 0], [6.5, .14, 5.9]).add('box', '#c98d5e', [0, -.85, 0], [6.2, .95, 5.6]); for (let k = 0; k < 9; k++) b.add('box', k % 2 ? '#fff3dc' : '#ff8f5a', [(k - 4) * .69, -.85, 2.83], [.69, .86, .08]); b.add('box', '#ffd24a', [0, -.4, 2.96], [6.5, .1, .08]).add(SHAPES.star, '#ffd24a', [0, -.86, 2.95], .4).add(SHAPES.star, '#fff3bd', [0, -.85, 3.04], .24);
    for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * PX, z = ((i / 3 | 0) - 1) * PZ; b.add('disc', '#8a5a3c', [x, .03, z], [.82, .1, .74]).add('disc', '#3d2620', [x, .07, z], [.66, .06, .58]); for (let k = 0; k < 13; k++) { const a = k / 13 * 6.283; b.add('lo', k % 2 ? '#a5714e' : '#8f5f41', [x + sin(a) * .76, .07, z + cos(a) * .69], [.18, .12, .16]); } } for (const [x, z] of [[-.98, -.86], [.98, -.86], [-.98, .86], [.98, .86], [0, -2.6], [2.9, 0], [-2.9, .2]]) for (let k = 0; k < 4; k++) b.add('stem', '#5fae4d', [x + (k - 1.5) * .07, .1, z], [.022, .2, .022], [0, 0, (1.5 - k) * .28]); }, 1); const bm = once(mesh(board)); bm.receiveShadow = true; c.g.add(bm);
  // 판 둘레의 전구: 잘할수록 차오르고, 다 차면 황금 두더지 잔치
  const BL = []; for (let k = 0; k < 28; k++) { const p = k / 28 * 4, s = p | 0, u = (p - s) * 2 - 1, X = 3.1, Z = 2.8; BL.push(s === 0 ? [u * X, Z] : s === 1 ? [X, -u * Z] : s === 2 ? [-u * X, -Z] : [-X, u * Z]); } const O = new THREE.Object3D(), C = new THREE.Color(), bulbs = own(new THREE.InstancedMesh(new THREE.SphereGeometry(.12, 9, 7), new THREE.MeshBasicMaterial(), 28)); BL.forEach(([x, z], i) => { O.position.set(x, .06, z); O.updateMatrix(); bulbs.setMatrixAt(i, O.matrix); bulbs.setColorAt(i, C.set('#fff')); }); c.g.add(bulbs);
  const G = (k, ko) => c.G3('mole_' + k + (ko ? 1 : 0), () => moleGeo(k, ko)); for (let i = 0; i < 9; i++) { const m = mesh(G('mole')); m.visible = false; c.g.add(m); HOLE.push({ i, x: (i % 3 - 1) * PX, z: ((i / 3 | 0) - 1) * PZ, m, st: 'no', t: 0, y: 0, k: 'mole', hp: 1, sq: 0 }); }
  const HAM = [0, 1, 2].map(() => { const m = mesh(c.G3('mole_ham', hamGeo)); m.visible = false; c.g.add(m); return { m, t: 9 }; }), dizzy = []; let hamN = 0;
  Object.assign(h, { x: tall ? 0 : -1, y: -.55, z: -3.9, a: 0 }); const box = solid(c, 'box', '#ffd9a8', [h.x, -.95, -3.9], [1.5, .75, 1]); box.receiveShadow = true; const pals = crowd(c, tall ? [[-1.9, -3.7, .25], [1.9, -3.7, -.25]] : [[-4.6, -1.6, 1], [-4.9, 1, 1.3], [4.6, -1.6, -1], [4.9, 1, -1.3], [1.6, -3.9, -.15]]);
  let el = 0, left = 40, n = 0, combo = 0, heat = 0, fever = 0, wait = 1.2, king = 22, kn = 0, boss = null, done = 0, shake = 0, bt = 0, hits = 0, warned = 0; show(0);
  const free = () => HOLE.filter(q => q.st === 'no'), lvl = () => el / 13;
  function rise(q, k) { q.k = k; q.st = 'up'; q.t = 0; q.hp = k === 'hat' ? 2 : k === 'king' ? 10 + kn * 4 : 1; q.hp0 = q.hp; q.m.geometry = G(k); q.stay = k === 'king' ? 6 : (k === 'gold' ? .8 : k === 'bunny' ? 1.1 : 1) * max(.62, 1.55 - lvl() * .15); q.m.visible = true; q.m.rotation.set(0, Q.r(-.25, .25), 0); if (k !== 'king') c.burst(q.x, .15, q.z, 3, 'puff', ['#a5714e', '#c99a6e'], 1.6, .12); else { P.whoosh?.(); P.boing(); c.burst(q.x, .3, q.z, 18, 'puff', ['#a5714e', '#c99a6e'], 4, .24); } }
  function choose() { if (fever > 0) return 'gold'; const r = Q.r(0, 1); if (el > 6 && r < .2) return 'hat'; if (el > 9 && r < .29) return 'gold'; if (el > 13 && r < .36 && left < 36) return 'clock'; if (el > 11 && r < .49) return 'bunny'; return 'mole'; }
  const add = (v, q, cls) => { n = max(0, n + v); if (v > 0) c.star(v * .2, true); pop.add(q.x, 1.2, q.z, (v > 0 ? '+' : '−') + abs(v), cls); show(n); };
  function hammer(x, z, y, big = 1) { const q = HAM[hamN++ % 3]; Object.assign(q, { x, z, y, t: 0, big }); }
  function whack(q) {
    hammer(q.x, q.z, q.y + (q.k === 'king' ? 1.7 : .75), q.k === 'king' ? 1.4 : 1);
    if (q.k === 'bunny') { q.st = 'ko'; q.t = 0; q.m.geometry = G('bunny', 1); combo = 0; heat = max(0, heat - .35); P.no(); add(-3, q, 'bad'); shout(c, tr('앗, 토끼는 친구예요!')); return; }
    q.hp--; q.sq = 1; hits++; combo++; const mul = combo >= 25 ? 3 : combo >= 10 ? 2 : 1; P.boing(); P.note(62 + min(combo, 16) * 1.5 | 0, .1); if (!fever && q.k !== 'king') heat = min(1, heat + .075);
    if (q.k === 'king') { shake = .3; c.burst(q.x, 1.9, q.z, 6, 'star', RAIN, 5, .2); if (q.hp > 0) { if (q.hp % 3 === 0) add(1, q); return; } boss = null; add(12 + kn * 4, { ...q, z: q.z + .4 }, 'big'); left += 6; kn++; king = el + 24; shout(c, tr('임금 두더지를 이겼어요!')); P.win(); c.burst(q.x, 1.6, q.z, 40, 'star', RAIN, 8, .28); pals.cheer(1); h.cheer = 2; }
    else if (q.hp > 0) { q.m.geometry = G('mole'); c.burst(q.x, 1.4, q.z, 9, 'star', ['#ffc62e', '#fff0a8'], 4.4, .18); P.hit(); q.t = min(q.t, .1); add(mul, q); const m = mesh(c.G3('mole_cap', () => make(b => b.add('dome', '#ffc62e', [0, 0, 0], [.56, .48, .52]).add('disc', '#f0a81e', [0, .03, .06], [.66, .07, .64]), 1.5))); m.position.set(q.x, 1.3, q.z); c.g.add(m); dizzy.push({ m, t: 0, vx: rnd(-3, 3), vy: 7, vz: rnd(-1, 1.5), fly: 1 }); return; }
    else if (q.k === 'clock') { left = min(60, left + 5); add(2, q); P.friend(6); shout(c, tr('시간 +{0}초!', 5)); } else add(q.k === 'gold' ? fever ? 2 : 5 * mul : (q.k === 'hat' ? 2 : 1) * mul, q, q.k === 'gold' ? 'gold' : ''); if (q.k === 'gold') P.coin();
    q.st = 'ko'; q.t = 0; q.m.geometry = G(q.k, 1); c.burst(q.x, 1.2, q.z, q.k === 'gold' ? 16 : 8, 'star', q.k === 'gold' ? ['#ffd24a', '#fff3bd', '#ffffff'] : RAIN, 4.6, .19);
    if (combo === 10 || combo === 25) { shout(c, tr('{0}번 연속! 점수 {1}배', combo, mul)); pals.cheer(1); h.cheer = 1.2; P.cheer(); }
    if (heat >= 1 && !fever && !boss) { fever = 6.5; heat = 0; shout(c, tr('황금 두더지 잔치!')); P.rush(); c.pace(1.35); st.party = 1; HOLE.forEach(e => { if (e.st === 'stay' || e.st === 'up') e.st = 'down', e.t = 0; }); wait = .35; pals.cheer(1); }
  }
  function tap(x, y) {
    if (done) return; let b = null, bd = 1e9; const p0 = c.project(-PX, .3, 0), p1 = c.project(0, .3, 0), R = abs(p1[0] - p0[0]) * .56; for (const q of HOLE) { const up = q.st === 'up' || q.st === 'stay' || q.st === 'down' && q.t < .1, p = c.project(q.x, q.k === 'king' && up ? 1 : up ? .55 : .1, q.z), d = hypot(p[0] - x, (p[1] - y) * .92) - (up ? R * .25 : 0) - (q.k === 'king' && up ? R * .6 : 0); if (d < bd) { bd = d; b = q; } }
    if (!b || bd > R) return; if (b.st === 'up' && b.y > -.75 || b.st === 'stay' || b.st === 'down' && b.t < .1) return whack(b); if (b.st === 'ko') return; hammer(b.x, b.z, .1); P.soft(48, .16); c.burst(b.x, .15, b.z, 4, 'puff', ['#a5714e', '#c99a6e'], 2, .14); if (combo >= 5) pop.add(b.x, .6, b.z, tr('헛방!'), 'bad'); combo = 0; heat = max(0, heat - .12);
  }
  function end() { done = .01; c.pace(1); st.party = 1; P.cheer(); shout(c, tr('끝! 두더지 {0}마리', hits)); h.cheer = 9; pals.cheer(1); HOLE.forEach(q => { if (q.st !== 'no') { q.st = 'down'; q.t = 0; } }); c.time(null); c.finish(n); }
  const DEEP = -1.6, TILT = tall ? .58 : .46;
  return {
    tall: 40, wide: 34, camK: 5, outro: 2.6, tap,
    step(dt, T) {
      st.step(dt, T); pop.step(dt); pals.step(dt); shake = max(0, shake - dt); if (!done) { el += dt; if (el > 1) left -= dt * (1 + lvl() * .03); c.time(left / 40); if (left < 6 && ceilS(left) !== warned && left > 0) { warned = ceilS(left); P.note(76, .12); } if (left <= 0) end(); }
      if (fever > 0 && !done) { fever -= dt; if (fever <= 0) { fever = 0; st.party = 0; c.pace(1); combo = min(combo, 9); } }
      if (!done && !boss && el > king && !fever) { HOLE.forEach(q => { if (q.st === 'up' || q.st === 'stay') { q.st = 'down'; q.t = 0; } }); if (HOLE.every(q => q.st === 'no')) { boss = HOLE[4]; rise(boss, 'king'); shout(c, tr('임금 두더지다! 마구 눌러요!')); } }
      if (!done && !boss && el < king && (wait -= dt) < 0) { const F = free(), cap = fever ? 7 : 1 + min(4, lvl() * .75 + .4 | 0); if (F.length && 9 - F.length < cap) { const q = Q.pick(F); rise(q, choose()); } wait = fever ? .13 : max(.24, .82 - lvl() * .085) * Q.r(.7, 1.25); }
      for (const q of HOLE) {
        if (q.st === 'no') continue; q.t += dt; q.sq = max(0, q.sq - dt * 6); const big = q.k === 'king' ? 1.75 : 1, top = q.k === 'king' ? .55 : .42;
        if (q.st === 'up') { const k = min(1, q.t / .16); q.y = mix(DEEP * big, top, 1 - (1 - k) ** 2) + sin(k * PI) * .14; if (k >= 1) { q.st = 'stay'; q.t = 0; } }
        else if (q.st === 'stay') { q.y = top + sin(T * 7 + q.i) * .035; if (q.t > q.stay) { q.st = 'down'; q.t = 0; if (q.k === 'king') { boss = null; king = el + 20; shout(c, tr('임금 두더지가 숨었어요!')); } else if (q.k === 'bunny') { pop.add(q.x, 1, q.z, '♥', 'love'); P.chirp(); } } }
        else if (q.st === 'ko') { q.y = top - .1 - max(0, q.t - .28) * 5.4; q.m.rotation.z = sin(q.t * 26) * .16 * (1 - min(1, q.t * 2)); if (q.y < DEEP * big) { q.st = 'no'; q.m.visible = false; } }
        else { q.y = top - q.t * 6.5; if (q.y < DEEP * big) { q.st = 'no'; q.m.visible = false; } }
        const s = sin(q.sq * PI) * .3 + (q.st === 'ko' && q.t < .2 ? .22 : 0), hp = q.k === 'king' ? .72 + .28 * q.hp / q.hp0 : 1; q.m.scale.set((1 + s) * big, (1 - s) * big * hp, (1 + s) * big); q.m.rotation.x = -TILT; q.m.position.set(q.x + (q.k === 'king' && q.sq > 0 ? sin(T * 60) * .05 : 0), q.y * (q.k === 'king' ? 1.15 : 1), q.z + .12); if (q.st !== 'ko') q.m.rotation.z = q.st === 'stay' ? sin(T * 5 + q.i * 2) * .05 : 0;
        if (q.k === 'gold' && Math.random() < dt * 9) c.burst(q.x + rnd(-.5, .5), q.y + rnd(.2, 1.2), q.z + .4, 1, 'star', ['#fff3bd', '#ffffff'], .8, .1);
      }
      for (const q of HAM) { q.t += dt; q.m.visible = q.t < .3; if (!q.m.visible) continue; const k = min(1, q.t / .07), o = q.t > .19 ? 1 - (q.t - .19) / .11 : 1; q.m.position.set(q.x + 1.15 * q.big, q.y + .55 + (1 - k) * .9, q.z + .35); q.m.rotation.set(.35, -.25, mix(-.5, 1.02, k * k)); q.m.scale.setScalar(max(.01, o) * 1.02 * q.big); q.m.position.x -= sin(q.m.rotation.z) * .35; }
      for (let i = dizzy.length - 1; i >= 0; i--) { const q = dizzy[i]; q.t += dt; q.vy -= 20 * dt; q.m.position.x += q.vx * dt; q.m.position.y += q.vy * dt; q.m.position.z += q.vz * dt; q.m.rotation.x += dt * 7; q.m.rotation.z += dt * 5; if (q.t > 1.1) { q.m.removeFromParent(); dizzy.splice(i, 1); } }
      const on = fever ? 28 : Math.round(heat * 28); for (let i = 0; i < 28; i++) bulbs.setColorAt(i, C.set(fever ? LAMP[(i + (T * 14 | 0)) % 6] : i < on ? LAMP[i % 6] : '#e9dcc4')); bulbs.instanceColor.needsUpdate = true; h.sp = 0; if (h.cheer <= 0 && combo >= 5) h.cheer = .4; if (done) done += dt;
    },
    view(l, e) { frame(c, l, e, 0, tall ? -.35 : -.25, tall ? 6.5 : 7.6, tall ? 7.6 : 6.4, 1.7, tall ? .98 : .82, tall ? .06 : .05); if (shake > 0) { const k = shake * .35; l.x += rnd(-k, k); l.y += rnd(-k, k); } },
    down(x, y) { tap(x, y); }, drag() {}, up() {}, dispose() { pop.clear(); }, peek: () => ({ n, left, combo, el, fever, boss: !!boss, hits }),
    bot(dt) { bt -= dt; if (bt > 0 || done) return {}; const L = HOLE.filter(q => q.st === 'stay' && (q.k !== 'bunny')); if (!L.length) return {}; const q = L.sort((a, b) => (b.t / b.stay) - (a.t / a.stay))[0]; bt = window.__pace || .3; if (Math.random() < (window.__miss || 0)) { combo = 0; heat = max(0, heat - .12); hammer(q.x + .9, q.z, .1); return {}; } whack(q); return {}; },
  };
}
const ceilS = v => Math.ceil(v);
