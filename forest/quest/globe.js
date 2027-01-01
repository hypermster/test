// 데굴데굴 스노볼: 커다란 스노볼을 손가락으로 돌리면, 구슬에 갇힌 친구가 둥근 미로를 굴러 문으로 나온다.
// 규칙은 globerule.js, 모양은 globeart.js, 여기는 돌리기·차례·카메라·놀이의 흐름.
import { SCR } from '../size.js';
import { THREE, Clay, SHAPES, MAT, mesh, rnd, pick, clamp, ease, mix, shuffle, RAIN, shout, own, tr } from './kit.js';
import { R, make, fresh, step, copy, plan, solve, act, gapTo, BANK } from './globerule.js';
import { LOOKS, RIM, maze, town, glass, bubble, keyG, capG, portal, gate, flurry } from './globeart.js';
import { room, stand } from './globeroom.js';
const { sin, cos, PI, min, max, abs, hypot, atan2 } = Math, HP = PI / 2, TAU = PI * 2;
const FRIENDS = ['rabbit', 'hamster', 'puppy', 'cat', 'bear', 'duck', 'penguin', 'fox', 'squirrel', 'sheep'];
const COURSE = [[['snow', 3, 0], ['sea', 3, 0], ['candy', 3, 0]], [['flower', 3, 0], ['space', 3, 1], ['candy', 4, 1]], [['snow', 4, 1], ['sea', 4, 2], ['flower', 4, 1], ['space', 4, 2]]];
const TIP = { snow: '스노볼을 빙글빙글 돌려 봐요! 친구가 데굴데굴 굴러가요.', sea: '바닷속 친구는 둥실둥실 위로 떠올라요!', candy: '열쇠를 주워야 초콜릿 문이 열려요!', space: '별나라 구멍에 쏙 들어가면 다른 곳으로 나와요!', flower: '버섯에 닿으면 통통 튀어요!' };
export default function start(c) {
  const L = c.lv - 1, h = c.hero, list = globalThis.__globe || COURSE[L], N = list.length, who = shuffle(FRIENDS).slice(0, N);
  c.look(c.stages[0]); c.sky('#e9dcf4', 70, 150); c.fall(null); c.life(1e5);
  const RM = room(c), ST = stand(c); let tall = null, Y0 = 11.7;
  /* ---------- 스노볼 하나 ---------- */
  const build = i => {
    const [kind, Z, hard] = list[i], look = LOOKS[kind], P = BANK[kind][`${Z}${hard}`], M = make(globalThis.__seed ?? pick(P), kind, Z, hard), G = new THREE.Group(), W = new THREE.Group(); G.add(W); c.g.add(G);
    W.add(town(kind, look), maze(M, look)); const gt = gate(c, M, look); W.add(gt.g); const fl = flurry(kind, look); G.add(fl.m); const gl = glass(R + .3, .5); G.add(gl);
    const st = M.stars.map(o => { const m = mesh(SHAPES.star, MAT.gold); m.scale.setScalar(M.b * .62); m.position.set(o.x, o.y, .12); W.add(m); return m; });
    const ky = M.key ? mesh(keyG(c)) : null; if (ky) { ky.position.set(M.key.x, M.key.y, .12); ky.scale.setScalar(M.b * 1.05); W.add(ky); }
    const caps = M.caps.map(o => { const g = new THREE.Group(), m = mesh(capG(c)); g.add(m); m.scale.setScalar(.98); const d = M.r[o.k] - (o.k === Z - 1 ? 0 : .1); g.position.set(cos(o.a) * d, sin(o.a) * d, 0); g.rotation.z = o.a + HP; W.add(g); o.m = m; o.t = 0; return m; });
    const ports = (M.port || []).map((o, j) => { const m = portal(j ? '#ff9fd0' : '#7fe0ff'); m.position.set(o.x, o.y, -.42); m.scale.setScalar(Z > 3 ? .95 : 1.15); W.add(m); return m; });
    const ball = bubble(M.b), a = c.animal(who[i], 0, 0), S = fresh(M, rnd(TAU)); G.add(ball.g); for (let k = 0; k < 12; k++) step(M, S, 0, .05); if (S.out || S.got) { Object.assign(S, fresh(M, 0)); }
    a.y = 0; a.a = 0; return { i, kind, look, M, G, W, S, gt, fl, st, ky, caps, ports, ball, a, w: 0, x: 0, roll: 0, dizzy: 0, open: M.key ? 0 : 1 };
  };
  /* ---------- 흐름 ---------- */
  let ph = 'in', pt = 0, no = 0, B = build(0), old = null, stars = 0, want = 0, grab = null, idle = 0, spun = 0, near = 1, told = {}, clue = null, think = null, lost = 0, fly = null, run = 0, cheered = false, spinT = 0; const friends = [];
  const show = () => c.num(ph === 'end' ? '' : `<span>${c.icon('list')}${min(no + 1, N)}/${N}</span><span>${c.icon('star')}${stars}/${N * 3}</span>`);
  const arrow = [1, -1].map(d => { const t = c.tag(`<span style="display:inline-flex;transform:scaleX(${d})">${c.icon('turn')}</span>`); t.hidden = true; t.style.cssText = 'padding:9px;border-radius:50%;background:#ffc93c;color:#5b3246;font-size:30px'; return t; });
  const doorT = c.tag(c.icon('arrow')); doorT.hidden = true; doorT.style.cssText = 'padding:7px;border-radius:50%;background:#ffc93c;color:#5b3246;font-size:22px';
  const site = () => { const t = SCR.w < SCR.h; if (t === tall) return; tall = t; Y0 = ST.place(t); RM.place(t, Y0); for (const [i, f] of friends.entries()) if (!f.fly) spot(f, i); };
  const seat = i => tall ? [[-4.1, 5.2, 0], [4.1, 5.2, 0], [-2.6, 8, 0], [2.6, 8, 0]][i] : [[7, 2.9, 1.1], [8.7, 2.9, 1.1], [7, 1.3, 2.7], [8.7, 1.3, 2.7]][i], big = () => tall ? BIG : 1.12;
  const spot = (f, i) => { [f.x, f.z, f.by] = seat(i); f.y = 0; };
  function begin() { ph = 'play'; RM.tint(B.look.room); pt = 0; idle = 0; spun = 0; clue = null; think = null; show(); c.after(.3, () => { if (ph === 'play') c.hint(tr(TIP[B.kind]), 5); }); }
  /* 지금 자리에서 나가는 길 찾기: 한 번에 조금씩 셈해서 끊기지 않게 */
  function ponder() {
    if (!think) { const S = copy(B.S); S.vx = S.vy = 0; think = { g: plan(B.M, S, q => q.out || (!B.S.key && q.key), 5000), phi: B.S.phi }; } const t0 = performance.now(); while (performance.now() - t0 < 3) { const q = think.g.next(); if (q.done) { think = null; if (q.value?.way.length) { const w = q.value.way; let n = 1; while (w[n] === w[0]) n++; clue = { d: w[0], to: B.S.phi + w[0] * n * PI / 9 }; } else { lost++; again(); } return; } }
  }
  /* 도저히 나갈 수 없으면 가운데로 다시 */
  function again() { const S = B.S; Object.assign(S, { x: 0, y: 0, vx: 0, vy: 0, cd: 0 }); c.sfx.twinkle(); pop(0, 0, 12, 'star', ['#ffd25e', '#ffffff']); }
  const world = (x, y) => { const a = B.S.phi, C = cos(a), Q = sin(a); return [B.x + x * C - y * Q, Y0 + x * Q + y * C, .4]; }, pop = (x, y, n, s, cols, pow = 2.6, z = .15) => { const p = world(x, y); c.burst(p[0], p[1], p[2] + .5, n, s, cols, pow, z); };
  const E = {
    star() { const m = B.st[B.S.star]; m.visible = false; stars++; show(); c.star(2); pop(B.M.stars[B.S.star].x, B.M.stars[B.S.star].y, 12, 'star', ['#ffd25e', '#ffffff', '#ffb3c6']); h.cheer = max(h.cheer, .7); },
    key() { B.ky.visible = false; c.sfx.twinkle(); c.sfx.friend(2); pop(B.M.key.x, B.M.key.y, 14, 'heart', ['#ff8fb4', '#ffd25e']); c.hint(tr('찰칵! 문이 열렸어요. 문으로 굴러가요!'), 3.5); clue = null; think = null; },
    cap() { const o = B.S.cap; o.t = 1; c.sfx.boing(); pop(B.S.x, B.S.y, 5, 'star', ['#ff9fb4', '#ffffff'], 2, .12); },
    port() { const f = B.S.from; c.sfx.whee(); pop(f.x, f.y, 10, 'star', ['#8fe6ff', '#ffffff']); pop(B.S.x, B.S.y, 12, 'star', ['#ff9fd0', '#fff2b8']); B.pop = 1; clue = null; think = null; },
    out() { ph = 'out'; pt = 0; grab = null; doorT.hidden = true; arrow.forEach(t => t.hidden = true); document.getElementById('msg').classList.add('off'); const p = world(B.S.x, B.S.y), i = friends.length, a = B.a; friends.push(a); a.fly = 1; B.free = 1; fly = { a, i, p, s: B.M.b }; c.sfx.pop(); c.sfx.whee(); if (B.S.got === 7) c.after(.5, () => { if (!c.over) shout(c, tr('별을 모두 모았어요!')); }); },
  };
  /* 지금 구슬을 든 채 여러 가지로 흔들면 친구 표정이 바뀐다 */
  function live(b, dt, T) {
    const { S, M } = b, z = M.b, vx = S.vx, v = hypot(S.vx, S.vy), px = S.x, py = S.y;
    b.W.rotation.z = S.phi; b.fl.step(dt, T, b.w); b.st.forEach((m, j) => { m.rotation.z = -S.phi; m.rotation.y = sin(T * 2.2 + j * 2) * .5; m.position.z = .12; }); if (b.ky) b.ky.rotation.z = -S.phi + sin(T * 3) * .16; b.ports.forEach((m, j) => { m.material.uniforms.t.value = j ? T : -T; });
    for (const o of M.caps) { o.t = max(0, o.t - dt * 2.6); const k = sin(o.t * PI * 3) * o.t * .32; o.m.scale.set(.98 + k, .98 - k, .98 + k); }
    b.gt.glow.material.uniforms.t.value = T; b.open = ease(b.open, S.key ? 1 : 0, 6, dt); b.gt.glow.material.uniforms.o.value = b.open; if (b.gt.door) { b.gt.door.rotation.z = b.open * M.half[M.Z - 1] * 2.1; b.gt.door.position.z = -b.open * .3; }
    if (b.free) return; const q = b.S.phi, X = px * cos(q) - py * sin(q), Y = px * sin(q) + py * cos(q); b.ball.g.position.set(X, Y, 0); b.pop = max(0, (b.pop || 0) - dt * 3); const g = z * (1 + sin(b.pop * PI) * .25); b.ball.g.scale.setScalar(g); b.roll -= (vx * cos(q) - S.vy * sin(q)) * dt / z; b.ball.spin.rotation.z = b.roll;
    const a = b.a; b.dizzy = clamp(b.dizzy + (abs(b.w) > 4.2 ? dt : -dt * .8), 0, 1.6); a.x = b.G.position.x + X; a.z = b.G.position.z; a.y = b.G.position.y + Y - z * .74; a.a = ease(a.a, clamp((vx * cos(q) - S.vy * sin(q)) * .16, -.7, .7), 6, dt); a.sp = min(3, v); a.moving = v > .8; c.draw(a, dt); a.m.scale.multiplyScalar(z * FIT[a.kind] * (1 + sin(b.pop * PI) * .25)); a.m.rotation.z = clamp(-(vx * cos(q) - S.vy * sin(q)) * .05, -.35, .35) + (b.dizzy > 1 ? sin(T * 9) * .2 : 0);
  }
  /* 돌리기: 손가락이 가는 만큼 따라 돈다 */
  const mid = () => { const q = c.project(B.x, Y0, 0), e = c.project(B.x + RIM, Y0, 0); return [q[0], q[1], abs(e[0] - q[0])]; }, angle = (x, y) => { const [a, b] = mid(); return atan2(-(y - b), x - a); };
  const cur = { get ph() { return ph; }, get no() { return no; }, get B() { return B; }, get stars() { return stars; }, get friends() { return friends; }, set phi(v) { want = v; }, get want() { return want; }, mid };
  let way = null, wayT = 0, tries = 0, tryK = '', fit = null, fitK = '';
  const layout = () => {
    const key = [SCR.w, SCR.h, tall, ph === 'end', c.cam.fov].join(); if (key === fitK) return fit; const { w, h: hh } = SCR, p = document.getElementById('bPause').getBoundingClientRect(), f = Math.tan(c.cam.fov * PI / 360), asp = w / hh, tilt = tall ? .1 : .07, sa = sin(tilt), ca = cos(tilt), low = -1 + 8 / hh * 2, X = 1 - 8 / w * 2;
    const T = tall ? [[RIM + .1, Y0, 0], [0, Y0 + RIM + .1, 0], [0, -.2, 8.8], [4.9, 1, 5.4]] : [[RIM + .1, Y0, 0], [0, Y0 + RIM + .1, 0], [0, .2, 0], [9.5, 2, 2.9]]; let k = 30, ly = Y0, B2; const see = () => { B2 = [0, 9, -9]; for (const [x, y, z] of T) { const yy = y - ly, dep = k - yy * sa - z * ca, u = x / (dep * f * asp), v = (yy * ca - z * sa) / (dep * f); B2 = [max(B2[0], u), min(B2[1], v), max(B2[2], v)]; } };
    const under = (p.width ? p.bottom : 64) + 8, tops = [...document.querySelectorAll('.pill, .round')].map(q => q.getBoundingClientRect()).filter(q => q.width && q.bottom < hh * .4);
    /* 가로 화면에서는 위쪽 단추 사이로 스노볼이 올라가도 되니까, 단추에 닿지 않는 만큼 크게 */
    for (let top = tall ? under : 6; ; top = min(under, top + 7)) { const topY = 1 - top / hh * 2; k = 30; ly = Y0; for (let n = 0; n < 60; n++) { see(); k *= max(B2[0] / X, (B2[2] - B2[1]) / (topY - low)); see(); const wantY = tall ? mix((topY + low) / 2, low + (B2[2] - B2[1]) / 2, .75) : (topY + low) / 2; ly += ((B2[1] + B2[2]) / 2 - wantY) * f * k / ca * .8; } const dep = k - (Y0 - ly) * sa, cy = hh / 2 * (1 - (Y0 - ly) * ca / (dep * f)), rr = RIM / (dep * f) * hh / 2 + 12; if (top >= under || !tops.some(q => { const x = clamp(w / 2, q.left, q.right), y = clamp(cy, q.top, q.bottom); return hypot(x - w / 2, y - cy) < rr; })) break; } fit = { k, ly, sa, ca }; if (p.width || ph === 'end') fitK = key; return fit;
  };
  document.body.classList.add('inglobe'); site(); h.x = ST.drum[0]; h.y = ST.drum[1]; h.z = ST.drum[2]; h.a = 0; B.x = -26; B.S0 = B.S.phi; show();
  return {
    tall: 34, wide: 30, camK: 5, outro: 2.6, st: cur, peek: () => ({ ph, no, stars, kind: B.kind, phi: +B.S.phi.toFixed(2), x: +B.S.x.toFixed(2), y: +B.S.y.toFixed(2), key: B.S.key, lost, f: friends.length }),
    down(x, y) { if (ph !== 'play') return; const [a, b, r] = mid(); if (hypot(x - a, y - b) < r * .12) { grab = { x, y, far: 1 }; return; } grab = { a: angle(x, y) }; idle = 0; },
    drag(x, y) { if (!grab || ph !== 'play') return; if (grab.far) { const [a, b, r] = mid(); if (hypot(x - a, y - b) > r * .16) grab = { a: angle(x, y) }; return; } const n = angle(x, y), d = gapTo(n, grab.a); grab.a = n; want += d; spun += abs(d); idle = 0; },
    up() { grab = null; },
    step(dt, T) {
      pt += dt; site(); const S = B.S, I = c.input.x || 0;
      if (ph === 'play') {
        if (I) { want -= I * dt * 2.2; idle = 0; spun += dt * 2; } const d = clamp((want - S.phi) * min(1, dt * 16), -dt * 7, dt * 7); step(B.M, S, d, dt); B.w = ease(B.w, d / max(dt, .001), 14, dt); if (S.hit > 4.5) c.sfx.soft?.(60 + min(12, S.hit | 0), .06); const e = S.ev; if (e) E[e]?.(); if (abs(B.w) > .3) { spinT += abs(d); if (spinT > .52) { spinT = 0; c.sfx.click(); } }
        if (B.dizzy > 1 && !told.dizzy) { told.dizzy = 1; c.sfx.giggle(); c.hint(tr('어질어질~ 천천히 돌려도 괜찮아요!'), 3); } if (B.dizzy > 1 && Math.random() < dt * 5) { const p = world(S.x, S.y); c.spark({ k: 'star', x: p[0] + rnd(-.6, .6), y: p[1] + B.M.b * .9, z: 1.4, vx: rnd(-.6, .6), vy: .5, s: .12, l: .6, c: '#ffd24a' }); }
        idle += dt; const slow = hypot(S.vx, S.vy) < .5; if (ph === 'play' && !clue && slow && (idle > (told.clue ? 7 : 9) || spun > 24 + L * 14 && idle > 1.2)) ponder(); else if (!slow) think = null;
        if (clue) { const g = gapTo(clue.to, S.phi) * clue.d; if ((clue.to - S.phi) * clue.d < .12 || abs(clue.to - S.phi) > 6.6) { clue = null; idle = max(idle, 6.6); told.clue = 1; spun = 0; } }
      } else if (ph === 'in') {
        /* 새 스노볼이 옆에서 데굴데굴 굴러 들어온다 */
        const t = clamp(pt / 1.7, 0, 1), e = 1 - (1 - t) ** 3, x0 = -26, x = x0 * (1 - e) + sin(min(1, max(0, (pt - 1.35) / .8)) * PI * 2) * .25; const d = -(x - B.x) / RIM; B.x = x; B.w = d / max(dt, .001) * .6; S.phi += d; want = S.phi; if (!told['r' + no]) { told['r' + no] = 1; c.sfx.rush?.(); } if (t >= 1 && !told['k' + no]) { told['k' + no] = 1; c.sfx.knock(); } if (pt > 2.2) { B.x = 0; begin(); }
        for (let k = 0; k < 2; k++) step(B.M, S, 0, dt / 2); if (S.got || S.out) { S.got = S.out = 0; S.x = S.y = S.vx = S.vy = 0; } B.st.forEach(m => m.visible = true);
      } else if (ph === 'out') {
        B.w = ease(B.w, 0, 4, dt); if (pt > 2.1 && !fly) { if (no + 1 >= N) finale(); else { old = B; no++; B = build(no); B.G.visible = false; B.x = -26; ph = 'in'; pt = -.45; show(); } }
      } else if (ph === 'end') { B.w = ease(B.w, .5, 2, dt); S.phi += B.w * dt; if (cheered && Math.random() < dt * 4) c.burst(rnd(-4, 4), rnd(2, 6), 6, 6, pick(['star', 'heart', 'flower']), RAIN, 2.4, .18); }
      if (old) { const d = dt * (6 + pt * 14 + 6); old.x += max(0, d); old.S.phi -= max(0, d) / RIM; old.w = -2; old.G.position.set(old.x, Y0, 0); live(old, dt, T); if (old.x > 30) { junk(old); old = null; } }
      B.G.visible = true; B.G.position.set(B.x, Y0 + (ph === 'in' ? abs(sin(B.x * .5)) * .12 : 0), 0); live(B, dt, T);
      /* 문으로 나온 친구: 구슬째 앞으로 날아와 톡 터지며 커진다 */
      if (fly) { const { a, p, i } = fly, t = clamp(pt / 1.15, 0, 1), e = t * t * (3 - 2 * t), [x, z, y] = seat(i), s0 = fly.s * FIT[a.kind], s = s0 + (big() - s0) * e, g = fly.s + (1.35 - fly.s) * e; a.x = p[0] + (x - p[0]) * e; a.z = p[2] * (1 - e) + z * min(1, e * 1.1); a.y = (p[1] - fly.s * .74) * (1 - e) + sin(t * PI) * 2.6 + e * (.4 + y); a.a = ease(a.a, 0, 5, dt); a.sp = 0; a.moving = false; c.draw(a, dt); a.m.scale.multiplyScalar(s); a.m.rotation.z = sin(t * PI * 2) * .3; B.ball.g.position.set(a.x - B.x, a.y + g * .74 - Y0, a.z); B.ball.g.scale.setScalar(g); B.ball.spin.rotation.z -= dt * 5; if (t >= 1) { B.ball.g.visible = false; a.fly = 0; spot(a, i); fly = null; c.sfx.pop(); c.sfx.bloom(); c.sfx.friend(3); c.star(3); c.jump(a); h.cheer = 1.4; c.burst(x, y + 1.4, z + .4, 16, 'heart', ['#ff6f91', '#ffb3c6'], 3.4, .2); c.burst(x, y + 1.2, z + .4, 12, 'star', RAIN, 2.8, .16); } }
      for (const a of friends) if (!a.fly) { a.sp = 0; a.moving = false; a.a = ease(a.a, a.x * -.03, 4, dt); if (ph !== 'end' && Math.random() < dt * .12) c.jump(a); if (cheered && !(a.hop > 0) && Math.random() < dt * 2.2) c.jump(a); a.y = 0; c.draw(a, dt); a.m.position.y += a.by; a.m.scale.multiplyScalar(big()); }
      /* 주인공은 통 위에서 달려 스노볼을 돌린다 */
      const w = ph === 'play' ? B.w : 0, go = abs(w) > .25; run = ease(run, go ? clamp(abs(w) * 2.3, 1.8, 6) : 0, go ? 10 : 7, dt); h.x = ST.drum[0]; h.y = ST.drum[1]; h.z = ST.drum[2]; h.sp = run > .3 ? run : 0; c.turn(h, go ? -Math.sign(w) * HP * .92 : 0, dt * (go ? 13 : 7)); ST.step(dt, T, w); RM.step(dt, T);
      /* 처음 몇 초: 열쇠나 문이 어디 있는지 */ const at = ph === 'play' && pt < 5.5 && !clue; doorT.hidden = !at; if (at) { const M = B.M, k = !S.key, t = k ? atan2(M.key.y, M.key.x) : M.gate, r = (k ? hypot(M.key.x, M.key.y) - M.b * 1.6 : R - 1.25) + sin(T * 6) * .16, q = world(cos(t) * r, sin(t) * r), p = c.project(q[0], q[1], .5); doorT.style.transform = `translate(${p[0]}px,${p[1]}px) translate(-50%,-50%) rotate(${HP - t - S.phi}rad)`; }
      const sh = clue && ph === 'play' && idle > .4; arrow.forEach((t, j) => { const on = sh && (clue.d > 0) === !!j; t.hidden = !on; if (on) { const [x, y, r] = mid(), u = T * .75 % 1, o = clue.d * (u * 1.1 - .55), a = HP + o; t.style.opacity = min(1, sin(u * PI) * 2.2); t.style.transform = `translate(${x + cos(a) * r * .84}px,${y - sin(a) * r * .84}px) translate(-50%,-50%) rotate(${-o}rad)`; } });
    },
    view(l, e) { const q = layout(); l.set(0, q.ly, 0); e.set(0, q.ly + q.sa * q.k, q.ca * q.k); },
    pose(m) { m.g.scale.setScalar(tall ? 2 : 1.7); },
    bot(dt) { if (ph !== 'play') { way = null; return {}; } if (!way) { const S = copy(B.S); S.vx = S.vy = 0; want = S.phi; const k = `${no}:${S.got}`; tries = k === tryK ? tries + 1 : 0; tryK = k; const n = tries < 3 && S.got !== 7, q = solve(B.M, S, q => q.out || q.got !== S.got || q.key !== S.key, 9000); const r = n ? solve(B.M, S, q => q.got !== S.got, 9000) : q; way = [...((r || q)?.way || [1])]; wayT = 0; } wayT -= dt; if (wayT <= 0) { if (!way.length) { way = null; return {}; } want += way.shift() * PI / 9; wayT = .5; } return {}; },
    dispose() { document.body.classList.remove('inglobe'); junk(B); if (old) junk(old); c.clear(friends.map(a => a.m)); RM.free(); ST.free(); if (h.m) h.m.g.scale.setScalar(1.2); },
  };
  function junk(b) { c.clear([b.G]); if (!friends.includes(b.a)) c.clear([b.a.m]); }
  function finale() { ph = 'end'; pt = 0; show(); c.after(.35, () => { cheered = true; h.cheer = 2.4; shout(c, tr('모두 나왔다!')); c.sfx.cheer(); }); const k = stars / (N * 3); c.after(2.2, () => c.finish(k > .74 ? 3 : k > .45 ? 2 : 1, k >= 1 ? tr('반짝이는 별을 모두 모았어요!') : tr('별 {0}개를 모았어요. 스노볼 속에 {1}개가 숨어 있어요!', stars, N * 3))); }
}
// 구슬 속에 쏙 들어가는 크기 (구슬 반지름의 몇 배), 밖으로 나왔을 때의 크기
const FIT = { rabbit: .86, hamster: 1.12, puppy: 1.08, cat: 1.02, bear: 1.05, duck: 1.1, penguin: 1.06, fox: 1, squirrel: 1.02, sheep: 1.05 }, BIG = 1.35;
