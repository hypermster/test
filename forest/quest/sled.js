// 씽씽 눈썰매: 구불구불한 눈길을 달리는 경주. 피하고, 뛰어넘고, 화살표 길로 빨라진다.
import { THREE, Clay, SHAPES, MAT, mesh, rnd, pick, clamp, mix, ease, RAIN, stars, many, count, shout, ride, shuffle, TREES, PROPS, tr, once } from './kit.js';
import { season, heaven, peaks, slopeMat } from './nature.js';
export const SEATY = .4;      // 썰매 바닥 높이: 앉은 아이의 엉덩이가 여기 온다
export const sledGeo = (col, col2) => {
  const b = new Clay(); for (const x of [-.56, .56]) { b.add('box', col2, [x, .07, .05], [.12, .12, 2.3]); for (let k = 0; k < 6; k++) { const a = k / 5 * 2.5; b.add('mid', col2, [x, .43 - Math.cos(a) * .36, 1.2 + Math.sin(a) * .36], .08); } for (const z of [-.7, .6]) b.add('cyl', col2, [x, .2, z], [.06, .22, .06]); }
  b.add('box', col, [0, .32, 0], [1.4, .12, 2.1]).add('box', '#ffffff', [0, .39, -.1], [.9, .04, 1.5]);
  for (const x of [-.7, .7]) { b.add('box', col, [x, .52, -.12], [.12, .42, 1.9]); for (let k = 0; k < 7; k++) b.add('mid', '#ffffff', [x, .75, -.98 + k * .29], [.1, .085, .17]); }
  b.add('ball', col, [0, .5, .98], [.76, .36, .3]).add('ball', col2, [0, .56, 1.24], [.13, .13, .08]);
  b.add('box', col, [0, .66, -1.04], [1.46, .72, .14], [-.12, 0, 0]).add('ball', col, [0, 1, -1.08], [.72, .3, .09], [-.12, 0, 0]);
  for (let k = 0; k < 9; k++) { const a = Math.PI * k / 8; b.add('mid', '#ffffff', [Math.cos(a) * .72, 1.02 + Math.sin(a) * .28, -1.1], .1); }
  return b.add(SHAPES.heart, '#ffffff', [0, .78, -1.16], [.5, .5, .3], [-.12, Math.PI, 0]).build();
};
// 길 위의 것들 (끝없는 눈썰매와 함께 쓴다)
export const ROAD = c => ({ snowman: c.G3('psnowman', () => PROPS.snowman().build()), rock: c.G3('rockS', () => new Clay().add('lo', '#aab4c9', [0, .35, 0], [.85, .6, .7]).add('lo', '#94a0b8', [.5, .22, .3], [.45, .35, .4]).add('lo', '#ffffff', [0, .72, 0], [.62, .26, .5]).build()), log: c.G3('logS', () => new Clay().add('cyl', '#a5714e', [0, .35, 0], [.35, 3.2, .35], [0, 0, 1.57]).pair('disc', '#eac893', [1.62, .35, 0], [.3, .05, .3], [0, 0, 1.57]).add('ball', '#ffffff', [0, .66, 0], [1.4, .12, .28]).build()), boost: c.G3('boostS', () => { const b = new Clay().add('box', '#ffe07a', [0, .03, 0], [2.3, .05, 3.6]); for (let k = 0; k < 3; k++) for (const x of [1, -1]) b.add('box', '#ff8a5c', [x * .42, .08, 1 - k * 1.05], [1.05, .05, .32], [0, x * .75, 0]); return b.build(); }), ramp: c.G3('rampS', () => { const g = new THREE.CylinderGeometry(1, 1, 1, 3); return new Clay().add('box', '#8fc6f5', [0, .5, 0], [2.7, .14, 3], [.36, 0, 0]).add('box', '#ffffff', [-1.3, .6, 0], [.14, .16, 3], [.36, 0, 0]).add('box', '#ffffff', [1.3, .6, 0], [.14, .16, 3], [.36, 0, 0]).add('box', '#ffd24a', [0, .59, 0], [.6, .1, 2.6], [.36, 0, 0]).add('ball', '#ffffff', [0, .2, -1.2], [1.4, .7, .5]).build(); }) });
export default function start(c) {
  const L = c.lv - 1, h = c.hero, LEN = [520, 640, 760][L], TOP = [16.5, 18.5, 20.5][L], A = [3.6, 5, 6.4][L], HW = 3.7;
  const cx = s => { const k = clamp(s / 60, 0, 1); return k * A * (Math.sin(s * .019) + 1.5 * Math.sin(s * .0083 + .4) - .6); }, el = s => -.14 * s + .42 * Math.sin(s * .085), dir = s => Math.atan2(cx(s + 1) - cx(s - 1), -2);
  heaven(c, { ...season('wi'), sky: ['#d3e8fd', '#ffe3d6', '#d9e2ff'][L], high: ['#4f9df0', '#8fa6ee', '#5f86e6'][L], near: 55, far: 150 }); c.fall('#ffffff'); const far = peaks(c);
  // 눈길
  const O = [-46, -20, -9, -5.6, -4.5, -HW, -1.9, 0, 1.9, HW, 4.5, 5.6, 9, 20, 46], Y = [6, 2.6, 1.5, 1.25, .7, .02, 0, 0, 0, .02, .7, 1.25, 1.5, 2.6, 6], hgt = o => { for (let i = 1; i < O.length; i++) if (o <= O[i]) return mix(Y[i - 1], Y[i], (o - O[i - 1]) / (O[i] - O[i - 1])); return 6; };
  const seg = 60, step = 2; for (let a = -30; a < LEN + 110; a += seg * step) { const pos = [], col = [], idx = [], lane = [], q = new THREE.Color(); for (let i = 0; i <= seg; i++) { const s = a + i * step, X = cx(s), E = el(s); O.forEach((o, j) => { pos.push(X + o, E + Y[j], -s); lane.push(o); q.set(j > 4 && j < 10 ? (Math.floor(s / 8) % 2 ? '#cfe3f8' : '#d9eafb') : j === 4 || j === 10 ? '#ffffff' : '#f4f9ff'); col.push(q.r, q.g, q.b); if (i < seg && j < O.length - 1) { const k = i * O.length + j; idx.push(k, k + 1, k + O.length, k + 1, k + O.length + 1, k + O.length); } }); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('lane', new THREE.Float32BufferAttribute(lane, 1)); g.setIndex(idx); g.computeVertexNormals(); const m = once(new THREE.Mesh(g, slopeMat())); m.receiveShadow = true; c.g.add(m); }
  const at = (s, o, y = 0) => [cx(s) + o, el(s) + hgt(o) + y, -s], chunks = [];
  const pine = c.G3('tpine', () => TREES.pine().build());
  for (let a = -20; a < LEN + 100; a += 60) { const T = [], F = []; for (let k = 0; k < 26; k++) { const s = a + rnd(60), o = (k % 2 ? 1 : -1) * rnd(6.8, 26), p = at(s, o); T.push({ x: p[0], y: p[1] - .2, z: p[2], s: rnd(.8, 1.7), a: rnd(6) }); } for (let k = 0; k < 7; k++) { const s = a + k * 60 / 7; for (const o of [-5.2, 5.2]) { const p = at(s, o); F.push({ x: p[0], y: p[1], z: p[2], s: 1, a: dir(s) }); } } chunks.push({ s: a + 30, m: [many(c, pine, MAT.soft, T), many(c, c.G3('flag', () => new Clay().add('cyl', '#ffffff', [0, .5, 0], [.05, 1.2, .05]).add('ball', '#ff7f7a', [0, 1.15, 0], .15).build()), MAT.soft, F, false)] }); }
  // 길 위의 것들
  const G = ROAD(c);
  const SIZE = { snowman: [.75, 1.9], rock: [.95, 1], log: [1.75, .75], cloud: [1.05, 1.5] }, items = [], ST = stars(c, 240, .36);
  const put = (k, s, o) => { const p = at(s, o); let m; if (k === 'cloud') { m = c.cloud(p[0], p[1] + .75, p[2], .95); c.mood(m, true); m.rotation.y = 0; } else { m = mesh(G[k]); m.position.set(...p); m.rotation.y = k === 'snowman' ? dir(s) + Math.PI : dir(s); c.g.add(m); } items.push({ k, s, o, m, y0: p[1], t: rnd(6) }); };
  const line = (s, o, n, y = .8, d = 0) => { for (let i = 0; i < n; i++) { const p = at(s + i * 2.4, clamp(o + d * i, -3, 3), y); ST.add(p[0], el(s + i * 2.4) + y, p[2]); } };
  const D = [15, 12.5, 11][L]; let last = '';
  for (let s = 46; s < LEN - 26; s += D) { let k = pick(['one', 'one', 'two', 'line', 'boost', 'ramp', 'log', 'cloud']); if (k === last) k = 'one'; last = k; const o = rnd(-2.6, 2.6);
    if (k === 'one') { put(pick(['snowman', 'rock']), s, o); line(s - 3, o > 0 ? o - 2.7 : o + 2.7, 3); }
    else if (k === 'two') { const w = pick([-2.4, 0, 2.4]); for (const q of [-2.4, 0, 2.4]) if (q !== w) put(pick(['snowman', 'rock']), s, q); line(s - 2.4, w, 3); }
    else if (k === 'line') line(s - 2, o, 5, .8, o > 0 ? -.9 : .9);
    else if (k === 'boost') { put('boost', s, o); line(s + 4, o, 4); if (L) put('rock', s, o > 0 ? o - 3 : o + 3); }
    else if (k === 'ramp') { const q = clamp(o, -2, 2); put('ramp', s, q); for (let i = 1; i < 7; i++) { const z = s + 1 + i * 2; ST.add(cx(z) + q, el(z) + 1.4 + 2.1 * Math.sin(i / 7 * 3.14), -z); } if (L) put('log', s + 8, q); s += 6; }
    else if (k === 'log') { put('log', s, clamp(o, -1.9, 1.9)); line(s - 1.2, clamp(o, -1.9, 1.9), 2, 2.2); } else put('cloud', s, o);
  }
  // 결승선
  const gate = new Clay(); for (const x of [-4.4, 4.4]) gate.add('cyl', '#ffffff', [x, 2.2, 0], [.18, 4.4, .18]).add('ball', '#ff8fb0', [x, 4.5, 0], .36); for (let k = 0; k < 11; k++) for (let j = 0; j < 2; j++) gate.add('box', (k + j) % 2 ? '#ffffff' : '#ff6f8a', [-4 + k * .8, 3.6 + j * .6, 0], [.8, .6, .12]); const gm = mesh(gate.build()); gm.position.set(cx(LEN), el(LEN), -LEN); gm.rotation.y = dir(LEN) + Math.PI; c.g.add(gm);
  // 선수들
  const sled = mesh(sledGeo('#ff6f7a', '#ffd24a')); c.g.add(sled); const wait = count(c, tr('출발!'));
  const kinds = shuffle(['penguin', 'puppy', 'bear', 'fox', 'rabbit', 'hamster', 'cat']).slice(0, 3), BASE = [[.83, .87, .905], [.87, .905, .94], [.9, .935, .965]][L];
  const foes = kinds.map((k, i) => { const m = mesh(sledGeo(['#7fc8f0', '#8fd68a', '#b79af0'][i], '#ffffff')); c.g.add(m); const a = c.animal(k, 0, 0); a.y = 0; return { a, m, s: 4 - i * .2, o: [-2.6, 2.6, 0][i], to: [-2.6, 2.6, 0][i], v: 0, k: BASE[i], t: rnd(6), place: 0, hit: 0 }; }); foes[2].s = 7;
  const me = { s: 0, o: 0, v: 0, y: 0, vy: 0, boost: 0, spin: 0, inv: 0, vo: 0 }; let fired = false, done = 0, rank = 4, hits = 0;
  const place = () => 1 + foes.filter(f => f.place || f.s > me.s).length;
  function draw(dt) { const s = me.s; h.x = cx(s) + me.o; h.z = -s; const gy = el(s); h.y = gy + me.y + SEATY - .5; h.a = dir(s) - me.vo * .035 + me.spin * 12.566; sled.position.set(h.x, gy + me.y, h.z); sled.rotation.set(0, h.a, 0); }
  draw(0); far.to(h.x, el(0) - 6, h.z);
  return {
    tall: 60, wide: 48, camK: 16, outro: 2.6,
    step(dt, T) {
      const go = !wait(dt); for (const q of chunks) { const on = q.s > me.s - 70 && q.s < me.s + 135; for (const m of q.m) if (m) m.visible = on; }
      if (go) {
        const X = clamp(c.input.x, -1, 1), want = done ? 0 : TOP + (me.boost > 0 ? 9 : 0); me.v = ease(me.v, want, done ? 1.1 : me.boost > 0 ? 3 : me.v > want ? 1.2 : .9 + L * .1, dt); me.boost = Math.max(0, me.boost - dt); me.inv = Math.max(0, me.inv - dt); me.spin = Math.max(0, me.spin - dt * 1.25);
        me.vo = ease(me.vo, (done ? 0 : X) * 9 * Math.min(1, me.v / 9), me.y > 0 ? 3 : 9, dt); me.o += me.vo * dt; if (Math.abs(me.o) > HW - .55) { me.o = Math.sign(me.o) * (HW - .55); me.vo *= -.2; me.v -= me.v * dt * .5; } me.s += me.v * dt;
        const jump = c.input.fire || c.input.y < -.7; if (jump && !fired && me.y <= 0 && !done) { me.vy = 7.4; me.y = .01; c.sfx.throw(); } fired = jump; if (me.y > 0) { me.vy -= 19 * dt; me.y += me.vy * dt; if (me.y <= 0) { me.y = me.vy = 0; c.sfx.hit(); for (let i = 0; i < 8; i++) c.spark({ k: 'drop', x: h.x + rnd(-.6, .6), y: h.y, z: h.z, vx: rnd(-3, 3), vy: rnd(1, 3), vz: -me.v * .6, g: 9, s: .13, l: .5, c: '#ffffff' }); } }
        else if (Math.abs(me.vo) > 3 || me.boost > 0) c.spark({ k: me.boost > 0 ? 'star' : 'drop', x: h.x + rnd(-.4, .4), y: h.y + .1, z: h.z + .9, vx: -me.vo * .4, vy: rnd(1, 2.4), vz: -me.v * .4, g: 7, s: me.boost > 0 ? .13 : .1, l: .5, c: me.boost > 0 ? pick(RAIN) : '#ffffff' });
        for (const q of items) { const d = q.s - me.s; if (q.k === 'cloud') { q.t += dt; q.m.position.y = q.y0 + .8 + Math.sin(q.t * 2) * .12; } if (d < -3 || d > 3 || q.off) continue; const w = Math.abs(q.o - me.o);
          if (q.k === 'boost') { if (Math.abs(d) < 1.8 && w < 1.3 && me.y < .4) { q.off = 1; me.boost = 1.5; c.sfx.cheer(); shout(c, tr('씽씽!')); } } else if (q.k === 'ramp') { if (d > 0 && d < 1.5 && w < 1.5 && me.y < .5) { q.off = 1; me.y = .9; me.vy = 9.4; c.sfx.friend(3); } }
          else { const [rw, rh] = SIZE[q.k]; if (Math.abs(d) < .85 && w < rw + .42 && me.y < rh - .25 && me.inv <= 0 && !done) { me.v *= .3; me.boost = 0; me.inv = 1.5; me.spin = 1; hits++; c.sfx.no(); c.burst(h.x, h.y + .8, h.z, 10, 'drop', ['#ffffff', '#cfe6fb'], 3.6, .17); if (q.k === 'cloud') { c.smile(q.m); c.mood(q.m, false); q.off = 1; } } else if (q.k === 'cloud' && Math.abs(d) < .8 && w < 1.3 && me.y >= rh - .25) { q.off = 1; c.smile(q.m); c.mood(q.m, false); c.star(3); c.sfx.cheer(); c.burst(cx(q.s) + q.o, q.y0 + 1.6, -q.s, 8, 'heart', ['#ff6f91', '#ffffff'], 3, .18); } } }
        for (const f of foes) { f.t += dt; const e = items.find(q => q.s > f.s && q.s < f.s + 13 && !['boost', 'ramp'].includes(q.k) && Math.abs(q.o - f.to) < SIZE[q.k][0] + .8); if (e) { const w = SIZE[e.k][0] + 1; f.to = e.o > 0 ? e.o - w : e.o + w; } else if (Math.random() < dt * .5) f.to = rnd(-2.8, 2.8); f.to = clamp(f.to, -2.9, 2.9); f.o = ease(f.o, f.to, 2.6, dt);
          const near = clamp((me.s - f.s) * .055, -2, 2.6), w = f.place && f.s > LEN + 10 + f.place * 4 ? 0 : TOP * f.k + near + Math.sin(f.t * .7) * .6; f.v = ease(f.v, w, 1, dt); f.s += f.v * dt; const dx = me.o - f.o, dz = me.s - f.s; if (Math.abs(dx) < 1.15 && Math.abs(dz) < 1.7 && me.y < .8 && !done) { const k = Math.sign(dx || 1); me.vo += k * 26 * dt; f.o -= k * 3 * dt; } if (!f.place && f.s >= LEN) f.place = 1 + foes.filter(z => z.place).length + (done ? 1 : 0); }
        if (!done && me.s >= LEN) { done = 1; rank = place(); h.cheer = 9; c.time(null); c.sfx.bloom(); c.burst(h.x, h.y + 3, h.z - 4, 28, 'star', RAIN, 7, .26); shout(c, tr('{0}등!', rank)); c.star([10, 6, 4, 2][rank - 1]); c.finish(rank === 1 ? 3 : rank === 2 ? 2 : 1, rank === 1 ? hits ? tr('동물 친구들을 모두 앞질렀어요!') : tr('한 번도 부딪히지 않고 1등이에요!') : tr('{0}등으로 들어왔어요. 화살표 길을 더 밟아 봐요!', rank)); }
      }
      for (const f of foes) { const a = f.a, y = el(f.s); a.x = cx(f.s) + f.o; a.z = -f.s; a.y = y + SEATY - .06; a.a = dir(f.s); f.m.position.set(a.x, y, a.z); f.m.rotation.y = a.a; const on = Math.abs(f.s - me.s) < 120; a.m.visible = f.m.visible = on; c.draw(a, dt); }
      draw(dt); far.to(h.x, el(me.s) - 6, h.z); ST.step(dt, T, { x: h.x, y: h.y + .7, z: h.z }, 1.25, 1.9); if (h.m) h.m.g.visible = !(me.inv > .3 && Math.sin(T * 38) > .35);
      if (!done) { rank = place(); c.num(`<span>${c.icon('crown')}${tr('{0}등', rank)}</span>`); c.time(1 - me.s / LEN); }
    },
    view(l, e, tall) { const s = me.s, d = tall ? 11.4 : 9.2, u = tall ? 6.6 : 4.8; e.set(mix(cx(s - 3), cx(s), .5) + me.o * .7, el(s) + u + me.y * .35, -s + d); l.set(cx(s + 8) + me.o * .55, el(s + 8) + .6 + me.y * .3, -s - 8); },
    pose(m) { ride(m, 0, done || me.y > .6); },
    bot() { if (done) return {}; let to = me.o; const S = me.s, near = items.filter(q => q.s > S + 1 && q.s < S + 15 && SIZE[q.k]), good = items.find(q => q.s > S + 2 && q.s < S + 22 && q.k === 'boost' && !q.off); if (good) to = good.o; const free = o => near.every(q => Math.abs(q.o - o) > SIZE[q.k][0] + .75); if (!free(to)) { let b = 99; for (let o = -3; o <= 3; o += .3) if (free(o) && Math.abs(o - me.o) < b) { b = Math.abs(o - me.o); to = o; } } const hit = near.find(q => q.s - S < me.v * .32 + 1 && Math.abs(q.o - me.o) < SIZE[q.k][0] + .5); return { x: clamp((to - me.o) * 1.4, -1, 1), fire: !!hit && hit.k !== 'snowman' && me.y <= 0 && !fired }; },
  };
}
