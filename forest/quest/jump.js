// 구름 계단: 구름을 밟으며 위로, 위로. 떨어져도 착한 구름이 받아 올려 준다.
import { THREE, Clay, SHAPES, MAT, mesh, rnd, int, pick, clamp, mix, ease, RAIN, stars, many, decoMesh, tr } from './kit.js';
import { heaven, drifts, cloudSea, floaty, cloudMat, knoll } from './nature.js';
const lo = new THREE.Color(), hi = new THREE.Color();
export default function start(c) {
  const L = c.lv - 1, h = c.hero, H = [56, 76, 98][L], GAP = [2.05, 2.35, 2.6][L], W = [1.12, .98, .86][L], R = 3.5, GR = 27, V = 13.6;
  const col = l => l.map(x => new THREE.Color(x)), SKY = col(['#c4e6fc', '#d3e2ff', '#ffd9e9', '#cdc3f7']), HIGH = col(['#4aa3f0', '#7aa0f4', '#b59cf0', '#6a68c8']), air = heaven(c, { sky: '#c4e6fc', high: '#4aa3f0', near: 40, far: 150 });
  // 출발하는 섬
  const isle = new Clay().add('ball', '#a8dc86', [0, -.35, 0], [6, .8, 3.4]).add('ball', '#c99a72', [0, -1.7, 0], [4.8, 1.9, 2.6]); for (let k = 0; k < 9; k++) isle.add('lo', ['#ff8fb0', '#ffffff', '#ffd24a'][k % 3], [-4.6 + k * 1.15, .42, 1.2 - Math.abs(k - 4) * .28], .13); c.g.add(mesh(c.G3('jumpisle', () => isle.build()))); knoll(c, c.g, [6, .8, 3.4], [0, -.35, 0], { x: 5.7, back: 2.2, n: 5600, tall: .34, root: '#3f9a55', tip: '#c6ec78', flowers: 20 });
  for (const [x, s] of [[-4.2, .8], [4.3, .95]]) { const t = decoMesh('flowers'); t.position.set(x * .72, .35, -1.2); c.g.add(t); }
  const pf = (k, w, ...col) => c.G3(`jump${k}${w}`, () => floaty(w, ...col)), GEO = { n: pf('n', W), m: pf('m', W, ['#ffd3e3', '#ffbcd5', '#f58fb8']), t: pf('t', W, ['#e6dffa', '#cfc5ee', '#ab9fd6']), s: pf('s', W, ['#fff7cc', '#ffe99a', '#fbc95a']), g: pf('g', 3) };
  const spring = c.G3('jumpspring', () => new Clay().add('taper', '#fff3e0', [0, .2, 0], [.3, .42, .3]).add('dome', '#ff7f7a', [0, .32, 0], [.72, .42, .72]).add('lo', '#fff', [.3, .62, .22], [.13, .07, .13]).add('lo', '#fff', [-.28, .62, .26], [.12, .07, .12]).build());
  const P = [], ST = stars(c), clouds = [], pals = []; let y = 0, x = 0, side = 1;
  const plat = (x, y, k, o = {}) => { const m = mesh(GEO[k], cloudMat()); m.position.set(x, y - .25, 0); c.g.add(m); if (k === 's') { const q = mesh(spring); q.position.y = .22; m.add(q); m.userData.q = q; } const p = { x, y, k, m, bx: x, w: k === 'g' ? 4 : W * 1.32, t: rnd(6), sq: 0, dead: 0, ...o }; P.push(p); return p; };
  plat(0, .1, 'n').m.visible = false; P[0].w = 5;
  const palAt = [.25, .5, .76].map(f => f * H); let n = 0;
  const STEP = Math.ceil((H - .1) / (GAP * .97)), D = (H - .1) / STEP;                     // 간격을 고르게 나눠 언제나 뛰어오를 수 있게
  while (++n < STEP) {
    y = .1 + D * (n + rnd(-.04, .04)); let nx = clamp(x + rnd(1.5, 3.2) * (Math.random() < .5 ? 1 : -1), -R, R); if (Math.abs(nx - x) < 1) nx = clamp(x - Math.sign(x || 1) * 2, -R, R); x = nx;
    const f = y / H, q = Math.random(), pal = palAt.length && y > palAt[0], k = pal ? 'n' : n > 4 && q < .1 ? 's' : n > 3 && q < .22 + L * .1 ? 'm' : n > 5 && q < .3 + L * .16 ? 't' : 'n'; const p = plat(x, y, k);
    if (pal) { palAt.shift(); const kind = pick(c.stages[int(5)].animals.filter(a => !pals.some(z => z.kind === a))), a = c.animal(kind, x, 0); a.y = y; a.a = 0; a.m.scale.setScalar(.9); a.home = p; pals.push(a); const ball = mesh(new Clay().add('ball', RAIN[pals.length], [0, 0, 0], [.42, .5, .42]).add('cyl', '#fff', [0, -.95, 0], [.015, .9, .015]).build()); ball.visible = false; c.g.add(ball); a.ball = ball; }
    else if (k === 's') for (let i = 0; i < 6; i++) ST.add(x, y + 2 + i * 1.05, 0); else if (q > .5) for (let i = -1; i < 2; i++) ST.add(clamp(x + i * .8, -R - .4, R + .4), y + 1.4 + (i ? 0 : .3), 0);
    if (Math.random() < .3 + L * .1 && !pal && n > 3) { const ox = clamp(-x * 1.05 + rnd(-.6, .6), -R, R); if (Math.abs(ox - x) > 2.4) { plat(ox, y + rnd(-.3, .3), 'n'); ST.add(ox, y + 1.4, 0); } }
    if (n > 6 && n % [7, 5, 4][L] === 0 && !pal) { const m = c.cloud(0, y + GAP * .5 + .4, 0, .92); c.mood(m, true); clouds.push({ m, x: 0, y: y + GAP * .5 + .4, r: rnd(1.4, 2.6), t: rnd(6), sad: true }); }
  }
  plat(0, H, 'g'); const castle = decoMesh('g_castle'); castle.scale.setScalar(1.7); castle.position.set(0, H - .3, -2.6); c.g.add(castle);
  // 멀리 보이는 것들
  const far = []; for (let k = 0, n = Math.round(H * .62); k < n; k++) far.push({ x: rnd(-24, 24), y: -4 + k / n * (H + 22) + rnd(-1.5, 1.5), z: -46 + (k * 7 % 5) * 7 + rnd(3), s: rnd(8, 15) }); far.sort((a, b) => a.z - b.z); drifts(c, far, { fade: .72 }); cloudSea(c, { y: -9, back: 26, top: '#ffffff', low: '#b4cdf4', glow: '#fff4dc' });
  const deco = [['balloon', -7.5, .3, .9], ['balloon', 8, .55, 1], ['rainbow', 0, .42, 3.4], ['balloon', -8.5, .8, .9]].map(([k, x, f, s]) => { const m = decoMesh(k); m.position.set(x, f * H, k === 'rainbow' ? -9 : -4); m.scale.setScalar(s); m.castShadow = false; c.g.add(m); return m; });
  const night = many(c, SHAPES.star, MAT.gold, Array.from({ length: 34 }, () => ({ x: rnd(-15, 15), y: rnd(H * .7, H + 14), z: rnd(-14, -6), s: rnd(.08, .24), rz: rnd(3) })), false);
  Object.assign(h, { x: 0, y: .1, z: 0, a: 0 }); let vx = 0, vy = V, camY = 3, falls = 0, saved = 0, safe = P[0], lift = null, inv = 0, won = 0, top = 0, aim = null;
  const show = () => c.num(`<span>${c.icon('paw')}${saved}/3</span><span>${c.icon('house')}${Math.min(100, Math.round(top / H * 100))}%</span>`);
  function land(p) {
    p.sq = 1; h.y = p.y; safe = p.k === 't' ? safe : p; if (p.k === 'g') { won = .01; vy = 0; h.cheer = 9; c.sfx.bloom(); c.burst(0, H + 2, 0, 26, 'star', RAIN, 6, .24); c.star(5); c.finish(1 + (saved === 3) + (falls <= [3, 3, 2][L]), saved === 3 ? tr('친구 셋을 모두 성에 데려왔어요!') : tr('친구를 {0}명 구했어요. 셋 다 구해 볼까요?', saved)); return; }
    vy = p.k === 's' ? V * 1.62 : V; if (p.k === 's') { c.sfx.cheer(); c.burst(h.x, h.y + .3, .4, 8, 'star', RAIN, 3.4, .16); } else c.sfx.hit(); if (p.k === 't') p.dead = .01; else c.burst(h.x, h.y, .3, 3, 'drop', ['#ffffff'], 1.6, .12);
  }
  return {
    tall: 34, wide: 34, camK: 9, outro: 3,
    step(dt, T) {
      top = Math.max(top, h.y); show(); ST.step(dt, T, { x: h.x, y: h.y + .9, z: 0 }, 1.05, 2);
      for (const p of P) { p.t += dt; if (p.k === 'm') p.x = clamp(p.bx, -R + 1.3, R - 1.3) + Math.sin(p.t * (1 + L * .25)) * 1.7; p.sq = Math.max(0, p.sq - dt * 3.4); if (p.dead) { p.dead += dt; p.m.scale.setScalar(Math.max(0, 1 - p.dead * 2.4)); if (p.dead > 5) p.dead = 0; } else p.m.scale.set(1 + p.sq * .12, 1 - p.sq * .28, 1); p.m.position.set(p.x, p.y - .25 - Math.sin(p.sq * 3.14) * .3 + Math.sin(p.t * 1.3) * .04, 0); p.m.visible = p !== P[0] && Math.abs(p.y - camY) < 17; if (p.m.userData.q) p.m.userData.q.scale.set(1 + p.sq * .3, 1 - p.sq * .6, 1 + p.sq * .3); }
      for (const q of clouds) { q.t += dt; q.x = Math.sin(q.t * .9) * q.r; if (!q.sad) q.y += dt * 1.1; q.m.position.set(q.x, q.y, 0); q.m.visible = Math.abs(q.y - camY) < 17; const d = Math.hypot(q.x - h.x, q.y - h.y - .75); if (q.sad && d < 1.15 && !won && !lift) { if (vy < 0 && h.y > q.y - .1) { q.sad = false; c.smile(q.m); c.mood(q.m, false); vy = V * 1.12; c.star(3); c.sfx.cheer(); c.burst(q.x, q.y + .8, .3, 9, 'heart', ['#ff6f91', '#ffb3c6', '#ffffff'], 3.4, .18); } else if (inv <= 0) { vy = Math.min(vy, -2.5); vx = Math.sign(h.x - q.x || 1) * 6; inv = 1.4; c.sfx.wet(); c.burst(h.x, h.y + 1, .4, 7, 'drop', ['#8fd0f5'], 2.6, .12); } } }
      inv = Math.max(0, inv - dt); if (h.m) h.m.g.visible = !(inv > 0 && Math.sin(T * 40) > .3);
      if (won) { won += dt; h.x = ease(h.x, 0, 4, dt); h.a = ease(h.a, 0, 6, dt); }
      else if (lift) { lift.t += dt / 1.25; const k = Math.min(1, lift.t), e = k * k * (3 - 2 * k); h.x = mix(lift.x, safe.x, e); h.y = mix(lift.y, safe.y + 1.6, e); h.a = ease(h.a, 0, 6, dt); lift.m.position.set(h.x, h.y - .75, 0); if (k === 1) { const m = lift.m; lift = null; vy = 3; vx = 0; c.after(.9, () => c.g.remove(m)); c.sfx.friend(1); } }
      else {
        vx = ease(vx, clamp(c.input.x, -1, 1) * 8.4, 11, dt); h.x = clamp(h.x + vx * dt, -R - 1.1, R + 1.1); const o = h.y, v0 = vy; vy = Math.max(-19, vy - GR * dt); h.y += (v0 + vy) / 2 * dt; h.a = ease(h.a, clamp(vx * .13, -.95, .95), 10, dt);
        if (vy < 0) for (const p of P) if (!p.dead && o >= p.y - .02 && h.y <= p.y && Math.abs(h.x - p.x) < p.w + .22) { land(p); break; }
        if (!won && h.y < camY - 8.6) { falls++; const m = c.cloud(h.x, h.y - .75, 0, 1.15); c.smile(m); lift = { m, t: 0, x: h.x, y: h.y }; if (safe.y < top - 14 || safe.dead) safe = P.filter(p => p.k === 'n' && p.y < top - 1).at(-1) || P[0]; c.sfx.no(); c.hint(tr('착한 구름이 받아 줬어요!'), 2); }
      }
      pals.forEach((a, i) => { if (a.home) { a.x = a.home.x; a.y = a.home.y - Math.sin(a.home.sq * 3.14) * .3; if (Math.hypot(a.x - h.x, a.y - h.y) < 1.5 && !lift) { a.home = null; saved++; a.no = saved; a.ball.visible = true; c.sfx.friend(saved * 2); c.star(3); c.burst(a.x, a.y + 1, .4, 12, 'heart', ['#ff6f91', '#ffb3c6'], 3.4, .19); c.hint(tr('{0} 구출! 풍선을 타고 따라와요.', tr(c.names[a.kind].name)), 2.4); } else if (Math.sin(T * 1.6 + i) > .985) c.jump(a); }
        else { const s = a.no * 1.25 - 2.5, tx = won ? s * 1.35 : clamp(h.x * .5 + s, -4, 4), ty = won ? H : h.y + 1.9 + Math.sin(T * 2 + i) * .25; a.x = ease(a.x, tx, 3, dt); a.y = ease(a.y, ty, 3.4, dt); a.z = ease(a.z, won ? .8 : -1.1, 3, dt); a.a = ease(a.a, 0, 5, dt); a.ball.position.set(a.x + .15, a.y + 2.35 + (won ? won * 3 : 0), a.z); if (won > .8 && Math.sin(T * 5 + i) > .97) c.jump(a); }
        c.draw(a, dt); });
      camY = won ? ease(camY, H + 2.2, 3, dt) : lift ? Math.min(camY, Math.max(h.y + 1, 3)) : Math.max(camY, h.y + .8, 3);
      const f = clamp(camY / H, 0, 1) * 2.999, i = f | 0; air.to(lo.lerpColors(SKY[i], SKY[i + 1], f - i), hi.lerpColors(HIGH[i], HIGH[i + 1], f - i)); deco.forEach((m, i) => { if (i !== 2) m.position.x += Math.sin(T * .5 + i) * dt * .5; }); if (night) night.rotation.z = Math.sin(T * .3) * .01;
    },
    view(l, e, tall, asp) { const d = Math.max(20, 14.4 / asp); l.set(0, camY + .6, 0); e.set(0, camY + 2.4, d); },
    pose(m, T) { if (won) return; const b = m.b, k = clamp(vy / V, -1, 1); b.armL.rotation.set(0, 0, k > 0 ? 1.2 + k * .9 : 1.25 + Math.sin(T * 24) * .22); b.armR.rotation.set(0, 0, k > 0 ? -1.2 - k * .9 : -1.25 - Math.sin(T * 24) * .22); b.legL.rotation.x = k > 0 ? .35 : -.45; b.legR.rotation.x = k > 0 ? -.55 : .4; b.hairL.rotation.z += k * -.35; b.hairR.rotation.z += k * .35; },
    bot() { if (lift || won) return {}; const up = vy > 0 ? h.y + vy * vy / 2 / GR : h.y, ok = P.filter(p => !p.dead && p.y < up - .35 && Math.abs(p.x - h.x) < 6.2 && (p.k !== 'm' || Math.random() < 2)); if (!aim || aim.dead || !ok.includes(aim) || aim.y < up - 3.2) aim = ok.sort((a, b) => b.y - a.y)[0]; const a = pals.find(a => a.home && a.home.y < up - .3 && a.home.y > h.y - 3); if (a) aim = a.home; return { x: aim ? clamp((aim.x - h.x) * 1.6 - vx * .06, -1, 1) : 0 }; },
  };
}
