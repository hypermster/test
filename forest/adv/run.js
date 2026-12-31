// 끝없는 눈썰매: 점점 빨라지는 눈길. 별을 모으면 무지개 질주로 다 뚫고 지나가고, 부딪히면 눈덩이가 되어 데굴데굴!
import { SCR } from '../size.js';
import { THREE, Clay, SHAPES, MAT, mesh, rnd, clamp, mix, ease, RAIN, stars, many, shout, ride, once, seeded, race, aimTags, TREES, pick, tr } from './kit.js';
import { sledGeo, SEATY, ROAD } from './sled.js';
import { season, heaven, peaks, slopeMat } from './nature.js';
const ZONE = [      // 400미터마다 바뀌는 길: 하늘, 길 두 가지 색, 길가, 언덕, 나무, 햇빛
  { name: '눈마을 길', sky: '#d3e8fd', high: '#4f9df0', a: '#cfe3f8', b: '#d9eafb', edge: '#ffffff', snow: '#f4f9ff', tree: ['pine'], sun: 1.9 },
  { name: '노을 언덕', sky: '#ffd9bf', high: '#c98fd0', a: '#ffd9cf', b: '#ffe5dc', edge: '#fff6f0', snow: '#ffeee6', tree: ['pine', 'maple', 'redmaple'], sun: 1.7 },
  { name: '오로라 밤길', sky: '#5a66b8', high: '#20265e', a: '#8f9fe0', b: '#a0afea', edge: '#dfe6ff', snow: '#b4c0f0', tree: ['pine'], sun: 1.15, night: 1 },
  { name: '사탕 눈길', sky: '#ffdcee', high: '#c79af2', a: '#ffc9e2', b: '#ffdcec', edge: '#ffffff', snow: '#fff0f8', tree: ['lolly', 'lolly2'], sun: 1.9 },
  { name: '벚꽃 눈길', sky: '#dff6ee', high: '#6fc6dc', a: '#d2efe4', b: '#e0f6ee', edge: '#ffffff', snow: '#f3fcf8', tree: ['cherry', 'pine'], sun: 1.9 },
], ZL = 400, zoneAt = s => ZONE[Math.floor(Math.max(0, s) / ZL) % ZONE.length];
const skin = new THREE.MeshLambertMaterial({ color: '#bfe6ff', transparent: true, opacity: .34, depthWrite: false });      // 보호 방울
const SIZE = { snowman: [.75, 1.9], rock: [.95, 1], log: [1.75, .75], cloud: [1.05, 1.5], roll: [1.05, 2.1] };
export default function start(c) {
  const h = c.hero, HW = 3.7, A = 5, Q = seeded(c.seed), CH = 60, speed = s => 17 + 18 * (1 - Math.exp(-s / 1100));
  const cx = s => { const k = clamp(s / 60, 0, 1); return k * A * (Math.sin(s * .019) + 1.5 * Math.sin(s * .0083 + .4) - .6); }, el = s => -.14 * s + .42 * Math.sin(s * .085), dir = s => Math.atan2(cx(s + 1) - cx(s - 1), -2);
  const air = heaven(c, { ...season('wi'), sky: ZONE[0].sky, high: ZONE[0].high, near: 58, far: 150 }), far = peaks(c); c.fall('#ffffff');
  const O = [-46, -20, -9, -5.6, -4.5, -HW, -1.9, 0, 1.9, HW, 4.5, 5.6, 9, 20, 46], Y = [6, 2.6, 1.5, 1.25, .7, .02, 0, 0, 0, .02, .7, 1.25, 1.5, 2.6, 6], hgt = o => { for (let i = 1; i < O.length; i++) if (o <= O[i]) return mix(Y[i - 1], Y[i], (o - O[i - 1]) / (O[i] - O[i - 1])); return 6; };
  const at = (s, o, y = 0) => [cx(s) + o, el(s) + hgt(o) + y, -s], G = ROAD(c), flag = c.G3('flag', () => new Clay().add('cyl', '#ffffff', [0, .5, 0], [.05, 1.2, .05]).add('ball', '#ff7f7a', [0, 1.15, 0], .15).build());
  const lamp = c.G3('flagN', () => new Clay().add('cyl', '#dfe6ff', [0, .5, 0], [.05, 1.2, .05]).add('ball', '#ffe27a', [0, 1.2, 0], .24).build());
  // 길은 앞쪽을 조금씩 만들고 지나온 쪽은 치운다
  const chunks = []; let ca = -30;
  function road() {
    const a = ca, Z = zoneAt(a + 30), n = 30, pos = [], col = [], idx = [], lane = [], q = new THREE.Color(); ca += CH;
    for (let i = 0; i <= n; i++) { const s = a + i * 2, X = cx(s), E = el(s); O.forEach((o, j) => { pos.push(X + o, E + Y[j], -s); lane.push(o); q.set(j > 4 && j < 10 ? (Math.floor(s / 8) % 2 ? Z.a : Z.b) : j === 4 || j === 10 ? Z.edge : Z.snow); col.push(q.r, q.g, q.b); if (i < n && j < O.length - 1) { const k = i * O.length + j; idx.push(k, k + 1, k + O.length, k + 1, k + O.length + 1, k + O.length); } }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('lane', new THREE.Float32BufferAttribute(lane, 1)); g.setIndex(idx); g.computeVertexNormals(); const m = once(new THREE.Mesh(g, slopeMat())); m.receiveShadow = true; c.g.add(m);
    const T = {}, F = []; for (let k = 0; k < 24; k++) { const s = a + rnd(CH), o = (k % 2 ? 1 : -1) * rnd(6.8, 26), p = at(s, o); (T[Z.tree[k % 3 % Z.tree.length]] ??= []).push({ x: p[0], y: p[1] - .2, z: p[2], s: rnd(.8, 1.7), a: rnd(6) }); } for (let k = 0; k < 7; k++) { const s = a + k * CH / 7; for (const o of [-5.2, 5.2]) { const p = at(s, o); F.push({ x: p[0], y: p[1], z: p[2], s: 1, a: dir(s) }); } }
    chunks.push({ end: a + CH, m, L: [...Object.keys(T).map(k => many(c, c.G3('t' + k, () => TREES[k]().build()), MAT.soft, T[k])), many(c, Z.night ? lamp : flag, MAT.soft, F, false)] });
  }
  // 길 위의 것들
  const items = [], ST = stars(c, 260, .36), rollG = c.G3('rollS', () => { const b = new Clay().add('ball', '#ffffff', [0, 0, 0], 1.05); for (let k = 0; k < 9; k++) b.add('lo', k % 2 ? '#f4f9ff' : '#e8f1fd', [Math.cos(k * 2.4) * .82, Math.sin(k * 1.7) * .82, Math.sin(k * 2.4) * .6], .3); return b.build(); });
  const heart = c.G3('safeS', () => new Clay().add(SHAPES.heart, '#ff6f91', [0, 0, 0], .5).build()), bubG = c.G3('safeB', () => new THREE.SphereGeometry(1, 20, 14)); 
  const sky = Array.from({ length: 4 }, () => { const m = c.cloud(0, -99, 0, .95); c.mood(m, true); m.visible = false; return { m, free: true }; });
  const put = (k, s, o, x = {}) => { const p = at(s, clamp(o, -3.6, 3.6)); let m, q; if (k === 'cloud') { q = sky.find(q => q.free); if (!q) return; q.free = false; m = q.m; m.visible = true; c.mood(m, true); m.rotation.y = 0; } else if (k === 'safe') { m = new THREE.Group(); m.add(mesh(heart), new THREE.Mesh(bubG, skin)); m.children[1].scale.setScalar(.85); c.g.add(m); } else { m = mesh(k === 'roll' ? rollG : G[k]); m.rotation.y = k === 'snowman' ? dir(s) + Math.PI : dir(s); c.g.add(m); } m.position.set(...p); items.push({ k, s, o, o0: o, m, y0: p[1], q, t: s, ...x }); };
  const drop = q => { if (q.q) { q.q.free = true; q.m.visible = false; } else c.g.remove(q.m); }, star = (s, o, y = .8) => ST.add(cx(s) + clamp(o, -3.1, 3.1), el(s) + y, -s), line = (s, o, n, d = 0, y = .8) => { for (let i = 0; i < n; i++) star(s + i * 2.4, o + d * i, y); };
  const LN = [-2.4, 0, 2.4]; let gs = 44, lane = 0, last = '', safeAt = 420, n = 0;
  const row = (s, near) => { const w = Q.pick(LN.filter(x => x !== lane && Math.abs(x - lane) < (near ? 3 : 9))); lane = w; for (const q of LN) if (q !== w) put(Q.pick(['snowman', 'rock']), s, q); line(s - 2.4, w, 3); };
  function next() {      // 같은 씨앗이면 똑같이 나온다
    const s = gs, v = speed(s), gap = mix(1.04, .7, clamp(s / 2400, 0, 1)) * v, L = ['one', 'one', 'two', 'line', 'log']; let more = 0; n++; if (s > 110) L.push('boost', 'ramp', 'two'); if (s > 220) L.push('wall', 'cloud'); if (s > 420) L.push('slalom', 'roll', 'cloud'); if (s > 900) L.push('wall', 'slalom', 'roll', 'duo');
    let k = Q.pick(L); if (k === last) k = Q.pick(L); last = k; const o = Q.r(-2.6, 2.6);
    if (n < 3) k = n === 1 ? 'line' : 'one';
    if (s > safeAt) { put('safe', s + gap * .5, Q.pick(LN)); safeAt = s + 430; }
    if (k === 'one') { put(Q.pick(['snowman', 'rock']), s, o); line(s - 3, o > 0 ? o - 2.7 : o + 2.7, 3); lane = o > 0 ? -2.4 : 2.4; }
    else if (k === 'two') row(s, v > 26);
    else if (k === 'line') { line(s - 4, o, 7, o > 0 ? -.8 : .8); }
    else if (k === 'boost') { put('boost', s, o); line(s + 5, o, 5); }
    else if (k === 'ramp') { const q = clamp(o, -2, 2); put('ramp', s, q); for (let i = 1; i < 8; i++) { const t = i / 8 * 1.04; star(s + 1 + v * t, q, .9 + 9.4 * t - 9.5 * t * t + .7); } for (const x of [-1.9, 1.9]) put('log', s + v * .52, x); more = v * .55; lane = q > 0 ? 2.4 : q < 0 ? -2.4 : 0; }
    else if (k === 'log') { const q = clamp(o, -1.9, 1.9); put('log', s, q); line(s - 1.2, q, 2, 0, 2.2); }
    else if (k === 'wall') { for (const x of [-1.9, 1.9]) put('log', s, x); for (let i = -2; i < 3; i++) star(s + i * v * .1, lane, 2.4 - i * i * .28); }
    else if (k === 'cloud') put('cloud', s, o * .5, { amp: 2.1, f: .085, ph: Q.r(0, 6) });
    else if (k === 'duo') { put('cloud', s, -1.7, { amp: .9, f: .1, ph: Q.r(0, 6) }); put('roll', s + v * .5, 0, { amp: 2.4, f: .07, ph: Q.r(0, 6) }); more = v * .5; }
    else if (k === 'roll') put('roll', s, 0, { amp: 2.5, f: .06, ph: Q.r(0, 6) });
    else { for (let i = 0; i < 3; i++) row(s + i * v * .56, true); more = v * 1.12; }
    gs = s + gap + more;
  }
  // 기록 깃발
  const show = race(c), tags = aimTags(c).map(t => { const s = t.q.v, b = new Clay(), col = t.q.m ? ['#d99a6c', '#c3cde0', '#ffc93c', '#c78bf0'][t.q.m - 1] : t.q.name ? '#5fb4ea' : '#ff6f91'; for (const x of [-4.4, 4.4]) b.add('cyl', '#ffffff', [x, 2.4, 0], [.16, 4.8, .16]).add('ball', col, [x, 4.9, 0], .34); for (let k = 0; k < 10; k++) b.add('mid', k % 2 ? '#ffffff' : col, [-3.96 + k * .88, 4.5 - Math.sin((k + .5) / 10 * Math.PI) * .7, 0], [.42, .34, .1]); b.add('box', col, [0, .03, 0], [7.4, .05, .7]); const m = once(mesh(b.build())); m.position.set(cx(s), el(s), -s); m.rotation.y = dir(s) + Math.PI; m.visible = false; c.g.add(m); return { ...t, s, m }; });
  // 주인공
  const sled = mesh(sledGeo('#ff6f7a', '#ffd24a')); once(sled); c.g.add(sled); const tail = mesh(c.G3('tailS', () => { const b = new Clay(); RAIN.forEach((q, i) => b.add('box', q, [(i - 2.5) * .27, .2, -.5], [.25, .06, 1])); return b.build(); })); tail.visible = false; c.g.add(tail);
  const safe = new THREE.Mesh(bubG, skin); safe.visible = false; safe.renderOrder = 5; c.g.add(safe); const ball = mesh(rollG); ball.visible = false; c.g.add(ball);
  const me = { s: 0, o: 0, v: 9, y: 0, vy: 0, vo: 0, boost: 0, inv: 0, fev: 0, g: 0, safe: 1, fov: 0 }; let dark = 0, dead = 0, fired = true, up = true, roll = 0, zone = 0, smash = 0; const lo = new THREE.Color(ZONE[0].sky), hi = new THREE.Color(ZONE[0].high), bg = new THREE.Color(), lights = []; c.scene.traverse(o => { if (o.isDirectionalLight || o.isHemisphereLight) lights.push([o, o.intensity / 1.9]); });
  function draw() { const s = me.s, gy = el(s); h.x = cx(s) + me.o; h.z = -s; h.y = gy + me.y + (dead ? .12 + ball.scale.x * 1.12 : SEATY - .5); h.a = dead ? h.a : dir(s) - me.vo * .035; sled.position.set(h.x, gy + me.y, h.z); sled.rotation.set(0, dead ? sled.rotation.y : h.a, 0); }
  function crash(q) {
    if (me.safe) { me.safe = 0; me.inv = 1.6; me.v *= .6; c.sfx.wet(); shout(c, tr('방울이 지켜 줬어요!')); c.burst(h.x, h.y + 1, h.z, 14, 'drop', ['#bfe6ff', '#ffffff'], 4, .18); toss(q); return; }
    dead = .01; me.fev = 0; c.pace(1); c.sfx.crash(); shout(c, tr('콰당!')); c.burst(h.x, h.y + .8, h.z, 26, 'drop', ['#ffffff', '#cfe6fb', '#e8f2ff'], 6, .24); ball.visible = true; sled.visible = false; toss(q); if (q.k === 'cloud') { c.smile(q.m); c.mood(q.m, false); } c.fill(null); c.finish(Math.floor(me.s));
  }
  const along = (n, w) => { for (let i = 0; i < n; i++) c.spark({ x: h.x + rnd(-.5, .5), y: h.y + rnd(.5, 1.5), z: h.z - 1.2, vx: rnd(-w, w), vy: rnd(2, 6.5), vz: -me.v * rnd(.85, 1.15), r: rnd(6), g: 10, s: rnd(.12, .2), l: rnd(.5, .8), c: pick(RAIN) }); };       // 별이 썰매와 같이 달려서 화면을 가리지 않아요
  const toss = q => { q.off = 1; q.fly = { x: (q.o - me.o || rnd(-1, 1)) * 5 + rnd(-3, 3), y: rnd(8, 12), z: -me.v * rnd(.7, 1.1), r: rnd(-7, 7) }; };
  while (ca < 200) road(); while (gs < 175) next(); draw();
  return {
    tall: 60, wide: 48, camK: 16, outro: 2.1,
    step(dt, T) {
      if (ca < me.s + 175) road(); while (gs < me.s + 185) next(); while (chunks[0].end < me.s - 24) { const q = chunks.shift(); c.g.remove(q.m); q.m.geometry.dispose(); for (const m of q.L) { c.g.remove(m); m.dispose(); } }
      const was = me.s; 
      if (dead) { dead += dt; me.v = ease(me.v, 0, 1.6, dt); me.s += me.v * dt; me.y = Math.max(0, me.y - dt * 5); roll += me.v * dt / 1.05; const r = mix(.4, .98, Math.min(1, dead * 2.4)); ball.scale.setScalar(r); ball.position.set(cx(me.s) + me.o, el(me.s) + r * 1.02, -me.s); ball.rotation.set(-roll, 0, 0); h.a = me.v > 1.5 ? h.a + dt * me.v * 1.1 : c.turn(h, 0, dt * 8) || h.a; if (me.v > 2) c.spark({ k: 'drop', x: h.x + rnd(-1, 1), y: el(me.s) + .3, z: h.z + .8, vx: rnd(-2, 2), vy: rnd(1, 4), g: 8, s: .15, l: .5, c: '#ffffff' }); else if (Math.random() < dt * 9) { const a = T * 5 + rnd(1); c.spark({ x: h.x + Math.cos(a) * .7, y: h.y + 2, z: h.z + Math.sin(a) * .5, vy: .3, s: .14, l: .6 }); } }
      else {
        const X = clamp(c.input.x, -1, 1), top = speed(me.s) + (me.fev > 0 ? 11 : me.boost > 0 ? 6.5 : 0); me.v = ease(me.v, top, me.v < 16 ? 1.1 : 2, dt); me.boost = Math.max(0, me.boost - dt); me.inv = Math.max(0, me.inv - dt);
        me.vo = ease(me.vo, X * mix(9, 11.5, clamp((me.v - 17) / 18, 0, 1)), me.y > 0 ? 4 : 10, dt); me.o += me.vo * dt; if (Math.abs(me.o) > HW - .55) { me.o = Math.sign(me.o) * (HW - .55); me.vo *= -.2; } me.s += me.v * dt;
        const lift = c.input.y < -.7, go = c.input.fire && !fired || lift && !up; fired = c.input.fire; up = lift; if (go && me.y <= 0) { me.vy = 7.4; me.y = .01; c.sfx.throw(); }
        if (me.y > 0) { me.vy -= 19 * dt; me.y += me.vy * dt; if (me.y <= 0) { me.y = me.vy = 0; c.sfx.hit(); for (let i = 0; i < 8; i++) c.spark({ k: 'drop', x: h.x + rnd(-.6, .6), y: h.y, z: h.z, vx: rnd(-3, 3), vy: rnd(1, 3), vz: -me.v * .6, g: 9, s: .13, l: .5, c: '#ffffff' }); } }
        if (me.fev > 0) { me.fev -= dt; me.g = Math.max(0, me.fev / 5); for (let i = 0; i < 2; i++) c.spark({ x: h.x + rnd(-.8, .8), y: h.y + rnd(.1, 1.2), z: h.z + .9, vx: rnd(-2, 2), vy: rnd(0, 2), vz: -me.v * .72, s: .14, l: .5, c: pick(RAIN) }); if (me.fev <= 0) { me.inv = 1.5; me.g = 0; c.pace(1 + (me.v - 17) / 60); if (smash > 2) shout(c, tr('와르르! {0}개', smash)); } }
        else { if (me.y <= 0 && (Math.abs(me.vo) > 3 || me.boost > 0)) c.spark({ k: me.boost > 0 ? 'star' : 'drop', x: h.x + rnd(-.4, .4), y: h.y + .1, z: h.z + .9, vx: -me.vo * .4, vy: rnd(1, 2.4), vz: -me.v * .4, g: 7, s: .12, l: .5, c: me.boost > 0 ? pick(RAIN) : '#ffffff' }); if (me.g >= 1) { me.fev = 5; smash = 0; c.sfx.rush(); c.pace(1.45); shout(c, tr('무지개 질주!')); along(16, 6); } }
        for (const q of items) {
          if (q.off) continue; const d = q.s - me.s; if (q.amp) { q.o = clamp(q.o0 + Math.sin(d * q.f + q.ph) * q.amp, -3.3, 3.3); q.m.position.x = cx(q.s) + q.o; if (q.k === 'roll') { q.m.position.y = q.y0 + 1.05; q.m.rotation.set(d * .16, 0, -q.o / 1.05); } } if (q.k === 'cloud') q.m.position.y = q.y0 + .8 + Math.sin(T * 2 + q.t) * .12; if (q.k === 'safe') { q.m.position.y = q.y0 + 1.05 + Math.sin(T * 3) * .12; q.m.children[0].rotation.y = T * 2; }
          if (d > 2 || was - q.s > 2.2) continue; const w = Math.abs(q.o - me.o), on = d < .85 && q.s > was - .85;
          if (q.k === 'boost') { if (d < 1.8 && q.s > was - 1.8 && w < 1.3 && me.y < .4) { q.off = 1; me.boost = 1.3; me.g = Math.min(1, me.g + .1); c.sfx.cheer(); shout(c, tr('씽씽!')); } }
          else if (q.k === 'ramp') { if (d < 1.5 && q.s > was && w < 1.5 && me.y < .5) { q.off = 1; me.y = .9; me.vy = 9.4; c.sfx.friend(3); } }
          else if (q.k === 'safe') { if (on && w < 1.5 && me.y < 2) { q.off = 1; q.m.visible = false; me.safe = 1; c.sfx.bloom(); shout(c, tr('보호 방울!')); } }
          else { const [rw, rh] = SIZE[q.k], hit = on && w < rw + .4 && me.y < rh - .25; if (hit && me.fev > 0) { toss(q); smash++; c.star(1, true); c.sfx.note(60 + Math.min(smash, 14) * 2, .14); along(9, 7); } else if (hit && me.inv <= 0) { crash(q); break; } else if (!hit && !q.near && q.s <= me.s && q.s > was && me.inv <= 0 && me.fev <= 0 && w < rw + .95 && me.y < .3) { q.near = 1; me.g = Math.min(1, me.g + .07); c.sfx.soft(90, .12); shout(c, tr('아슬아슬!')); } }
        }
        const z = Math.floor(me.s / ZL); if (z > zone) { zone = z; shout(c, tr(ZONE[z % ZONE.length].name)); c.sfx.bloom(); if (me.fev <= 0) c.pace(1 + (me.v - 17) / 60); }
      }
      for (let i = items.length - 1; i >= 0; i--) { const q = items[i]; if (q.fly) { const f = q.fly; f.y -= 24 * dt; q.m.position.x += f.x * dt; q.m.position.y += f.y * dt; q.m.position.z += f.z * dt; q.m.rotation.z += f.r * dt; q.m.rotation.x += f.r * .7 * dt; } if (q.s < me.s - 9 && !(q.fly && q.m.position.y > el(me.s) - 6)) { drop(q); items.splice(i, 1); } }
      while (ST.list.length && -ST.list[0].z < me.s - 6) ST.list.shift();
      draw(); const had = c.got(); if (!dead) ST.step(dt, T, { x: h.x, y: h.y + .7, z: h.z }, me.fev > 0 ? 2 : 1.3, me.fev > 0 ? 6 : 2); if (me.fev <= 0 && !dead) me.g = Math.min(1, me.g + (c.got() - had) / 22);
      tail.visible = me.fev > 0; if (tail.visible) { tail.position.copy(sled.position); tail.rotation.y = h.a; tail.scale.set(1, 1, 5.5 + Math.sin(T * 20) * .4); } safe.visible = !!me.safe || me.inv > 0 && me.fev <= 0 && !dead; safe.position.set(h.x, h.y + .95, h.z); safe.scale.setScalar(1.5 + Math.sin(T * 6) * .04); if (h.m) h.m.g.visible = !(me.inv > .3 && !dead && Math.sin(T * 38) > .35);
      const Z = zoneAt(me.s + 25); { const k = Math.min(1, dt * 1.6); dark += ((Z.night || 0) - dark) * k; air.to(lo.lerp(bg.set(Z.sky), k), hi.lerp(bg.set(Z.high), k), dark); far.to(h.x, el(me.s) - 6, h.z); } for (const [o, k] of lights) o.intensity = ease(o.intensity, Z.sun * k, 1.6, dt);
      for (const t of tags) { const d = t.s - me.s; t.m.visible = d > -12 && d < 150; c.put(t.d, cx(t.s), el(t.s) + 5.9, -t.s, d > 1 && d < 95 && !dead); }
      me.fov = ease(me.fov, dead ? -8 : clamp((me.v - 17) * .55, 0, 14), 4, dt); c.fov((SCR.w < SCR.h ? 60 : 48) + me.fov); if (!dead) show(Math.floor(me.s)); if (!dead) c.fill(me.g, me.fev > 0);
    },
    view(l, e, tall) { const s = me.s; if (dead) { const k = Math.min(1, dead * 1.4), y = el(s); e.set(cx(s) + me.o * .8, y + mix(5.2, 2.9, k), -s + mix(9, tall ? 7 : 6, k)); l.set(cx(s) + me.o, y + 1.5, -s); return; } const d = tall ? 9.6 : 7.6, u = tall ? 5.6 : 4; e.set(mix(cx(s - 3), cx(s), .5) + me.o * .7, el(s) + u + me.y * .35, -s + d); l.set(cx(s + 8) + me.o * .55, el(s + 8) + .6 + me.y * .3, -s - 8); },
    pose(m, T) { if (dead) { ride(m, .6, true); m.b.head && (m.b.head.rotation.z = Math.sin(T * 7) * .16); } else ride(m, 0, me.y > .6 || me.fev > 0); },
    peek: () => ({ s: me.s, y: me.y, v: me.v, fev: me.fev, safe: me.safe }),
    // 시험에서 대신 놀 때: see = 몇 초 앞까지 보는지, miss = 가끔 못 보는 정도
    bot() {
      if (dead) return {}; const S = me.s, see = (window.__see ?? 1.3) * me.v, near = items.filter(q => !q.off && q.s > S - .5 && q.s < S + see && SIZE[q.k] && !(window.__miss && Math.sin(q.t * 99.7) * .5 + .5 < window.__miss)); let to = clamp(me.o, -3, 3), first = near[0]?.s ?? 0; const free = (o, L) => L.every(q => { const x = q.amp ? clamp(q.o0 + Math.sin(q.ph) * q.amp, -3.3, 3.3) : q.o; return Math.abs(x - o) > SIZE[q.k][0] + .55; }), L1 = near.filter(q => q.s < first + 3), L2 = near.filter(q => q.s < first + 24);
      if (!free(to, L1) || !free(to, L2)) { let b = 99; for (const L of [L2, L1]) { for (let o = -3.1; o <= 3.1; o += .2) if (free(o, L) && Math.abs(o - me.o) < b) { b = Math.abs(o - me.o); to = o; } if (b < 99) break; } if (b === 99) to = 0; }
      const hit = near.find(q => q.k === 'log' || q.k === 'rock' ? q.s - S < me.v * .3 + 1 && Math.abs(q.o - me.o) < SIZE[q.k][0] + .45 : false); return { x: clamp((to - me.o) * 1.6 - me.vo * .05, -1, 1), y: 0, fire: !!hit && me.y <= 0 && !fired };
    },
  };
}
