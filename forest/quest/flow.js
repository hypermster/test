// 졸졸 물길: 손가락으로 모래를 파면 샘물이 그 길을 따라 진짜로 흘러간다. 목마른 꽃밭의 못을 채우면 꽃이 피고, 친구가 나뭇잎 배를 타고 내 물길을 내려간다.
// 물이 흐르는 셈은 flowrule.js, 모양은 flowart.js, 여기는 파기·쌓기·카메라·놀이의 흐름.
import { SCR } from '../size.js';
import { THREE, MAT, SHAPES, mesh, rnd, pick, clamp, ease, mix, shuffle, RAIN, shout, tallNow, tr, fitter } from './kit.js';
import { TOP, COURSE, make, fresh, begin, stroke, flow, at, right, full, sail, slope } from './flowrule.js';
import sandbox from './flowbox.js';
import { DYE, PAIRS, sand, hills, water, sea, garden, spring, rim, badge, castle, boat, trowel, arc, rock } from './flowart.js';
const { sin, cos, PI, min, max, abs, hypot, atan2, floor } = Math, HP = PI / 2;
const HIGH = TOP + .22, sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const FRIENDS = ['duck', 'penguin', 'rabbit', 'hamster', 'puppy', 'cat', 'bear', 'fox', 'squirrel', 'hedgehog', 'turtle', 'frog'];
const TIP = { first: '샘에서 꽃밭까지 손가락으로 모래를 파요!', two: '꽃밭이 여러 곳이에요! 물길을 나눠서 이어 줘요.', castle: '모래성이 젖으면 무너져요! 모래성을 비켜서 파요.', gully: '앗, 물이 모래성으로 가요! 「쌓기」를 골라 둑을 쌓아요.', dye: '샘마다 물빛이 달라요. 꽃밭이 바라는 색을 보내 줘요!', mix: '두 가지 물이 만나면 새로운 색이 돼요!', deep: '한 번 더 그으면 더 깊이 파져요!', wrong: '물빛이 달라요! 다른 샘의 물도 보내 봐요.', melt: '앗, 모래성이 젖고 있어요! 둑을 쌓아 막아요!', stuck: '물이 막혔나요? 「다시」를 누르면 파도가 모래밭을 고쳐 줘요!' };
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20 9.5 15.5M14 3l7 7-3.2 1.6L12.4 6.2zM12.4 6.2 7 11.6a2 2 0 0 0 0 2.8l2.6 2.6a2 2 0 0 0 2.8 0l5.4-5.4" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>', HILL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 20c3.2 0 4.2-3 5.6-6.4C8.9 10.3 10.1 7 12 7s3.1 3.3 4.4 6.600C17.8 17 18.8 20 22 20z" fill="currentColor"/></svg>';
export default function start(c) {
  if (c.lv === 4) return sandbox(c);
  const L = c.lv - 1, h = c.hero, list = globalThis.__flow || COURSE[L], N = list.length, asp0 = tallNow() ? (SCR.h - 190) / SCR.w : SCR.w / SCR.h * 1.06, D = 12.6, W = clamp(D / asp0, 7.6, 9.4), pen0 = rnd(6), WHO = shuffle(FRIENDS.filter(k => c.names[k]));
  c.look(c.stages[0]); c.sky('#cdeefb', 60, 130); c.fall(null); c.life(1e5); const two = L > 0;
  let no = 0, ph = 'in', pt = 0, S = null, B = null, idle = 0, told = {}, hintT = 0, total = 0, got = 0, back = 0, tool = 'dig', press = null, done = 0, lastWet = 0, noteT = 0, gT = 0, lush = 0, keyPen = false, who = 0, scratch = 0, skip = 0, turnNo = false;
  const course = o => { let M = null; for (let k = 0; k < 3 && !M; k++) M = make(Math.random, W, D, o); return M ||= make(Math.random, W, D, { ponds: 1, rocks: 1, stars: o.stars > 1 ? 2 : o.stars }); };
  const maps = list.map(course); for (const M of maps) { M.p = pen0; total += M.stars.length + M.castles.length; }
  const first = fresh(maps[0]), land = hills(c, first), bed = sand(c, first), wat = water(c, first), ocean = sea(c, maps[0]), green = garden(c, first), spade = trowel(c), ghost = c.tag(''); ghost.hidden = true; ghost.style.cssText = 'width:46px;height:46px;padding:0;border-radius:50%;background:rgba(255,255,255,.6);border:4px solid #3fb3e6'; let bow = null;
  const side = () => tallNow() ? 0 : -HP, Y = (x, z) => at(S, S.H, clamp(x, -W / 2, W / 2), clamp(z, -D / 2, D / 2)), lake = (x, z) => Y(x, z) + at(S, S.w, x, z);
  /* ---------- 모래밭 하나 ---------- */
  const grow = (m, d = 0, s = 1) => { m.scale.setScalar(.001); B.grow.push({ m, d, s }); return m; };
  function build(i) {
    const o = list[i], M = maps[i]; S = B ? fresh(M) : first; B = { M, G: new THREE.Group(), grow: [], ponds: [], castles: [], stars: [], boats: [], t: 0 }; c.g.add(B.G); bed.still(S); green.clear();
    const put = (m, p, y = Y(p.x, p.z)) => { m.position.set(p.x, y, p.z); B.G.add(m); return m; }, P3 = M.dye ? pick(PAIRS) : ['water', 'water', 'water']; B.col = P3; wat.dye(P3);
    M.springs.forEach((s, k) => { grow(put(spring(c, M.dye ? P3[k] : 'water'), s, s.L - .02), k * .1); });
    M.ponds.forEach((p, k) => { const col = p.want == null ? 'water' : P3[p.want], r = rim(c, p, p.want == null ? null : col), b = badge(c, col, p.want === 2 ? P3.slice(0, 2) : null); B.G.add(r.g, b.m); b.m.position.set(p.x, p.L + 1.35, p.z); B.ponds.push({ p, rim: r, b, col, up: 0 }); });
    M.rocks.forEach((r, k) => { const m = rock(c, r.k % 3 === 1 ? 1 : 0); m.rotation.y = r.x * 3; grow(put(m, r, slope(M, r.x, r.z) + .1), .15 + k * .06, r.r * 1.12); });
    M.castles.forEach((q, k) => { const m = castle(c); grow(put(m.g, q, q.L - .02), .2 + k * .1); m.q = q; m.sad = 0; B.castles.push(m); });
    M.stars.forEach((s, k) => { const m = mesh(SHAPES.star, MAT.gold); B.stars.push(m); grow(put(m, s), .3 + k * .08, .34); });
    /* 배를 기다리는 친구들은 샘 뒤에 서 있다 */
    const n = M.ponds.length, s0 = M.springs[0], X1 = W / 2 - .65, spots = []; for (let x = -X1; x <= X1 + .01; x += .1) if (M.springs.every(q => abs(q.x - x) > 1.4)) spots.push(x); const cost = x => min(...M.springs.map(q => abs(q.x - x))) + (side() && x > s0.x ? 1.6 : 0) + (M.springs.length > 1 ? abs(x) * .3 : 0), take = d => { spots.sort((a, b) => cost(a) - cost(b)); const x = spots[0] ?? X1; for (let i = spots.length - 1; i >= 0; i--) if (abs(spots[i] - x) < d) spots.splice(i, 1); return x; };
    B.home = { x: take(1.15), z: s0.z - .15 }; B.wait = M.ponds.map((p, k) => { const q = c.animal(WHO[who++ % WHO.length], 0, 0); q.x = take(1.05); q.z = s0.z - .1 - (k % 2) * .2; q.a = 0; q.y = Y(q.x, q.z); return q; });
    B.path = M.way.flatMap(w => w.pts.map((p, i) => ({ x: p.x, z: p.z, cut: !i, g: w.g }))); lastWet = 0; back = got; h.x = B.home.x; h.z = B.home.z; h.a = 0; show();
  }
  const show = () => c.num(ph === 'end' ? '' : `<span>${c.icon('list')}${min(no + 1, N)}/${N}</span><span>${c.icon('star')}${got}/${total}</span>`);
  /* ---------- 단추 ---------- */
  const bar = document.createElement('div'); bar.className = 'dmbar flbar' + (two ? ' two' : ''); bar.innerHTML = `<button class="btn soft" aria-label="${tr('다시')}">${c.icon('turn')}<span>${tr('다시')}</span></button>${two ? `<div class="flseg"><button class="on">${STAR}<span>${tr('파기')}</span></button><button>${HILL}<span>${tr('쌓기')}</span></button></div>` : ''}`; c.ui.append(bar); const bR = bar.firstElementChild, segs = [...bar.querySelectorAll('.flseg button')];
  const use = k => { tool = k; segs.forEach((b, i) => b.classList.toggle('on', (i ? 'pile' : 'dig') === k)); c.sfx.click(); idle = 0; }; segs.forEach((b, i) => b.addEventListener('click', () => use(i ? 'pile' : 'dig')));
  /* 처음 모습으로: 파도가 쓸고 가면 모래밭이 다시 고르게 된다 */
  const again = () => { if (ph !== 'play') return; bR.classList.remove('beat'); to('wash'); B.redo = 1; c.sfx.rustle(); c.sfx.wet(); }; bR.addEventListener('click', again);
  const to = p => { ph = p; pt = 0; }, say = (k, sec = 4.5) => { c.hint(tr(TIP[k]), sec); hintT = sec; };
  function ready() {
    to('play'); idle = 0; const o = list[no], K = [!no && !L && 'first', B.M.gully && 'gully', !B.M.gully && B.M.castles.length && 'castle', o.want?.includes(2) && 'mix', B.M.dye && 'dye', o.ponds > 1 && 'two'].filter(Boolean), k = K.find(q => !told[q]) || ''; if (k) { told[k] = 1; say(k, 5.5); }
  }
  /* ---------- 손가락 자리: 비탈진 모래 위의 점 ---------- */
  const V = new THREE.Vector3(), O = new THREE.Vector3(); const floorAt = (x, y) => { c.cam.updateMatrixWorld(); V.set(x / SCR.w * 2 - 1, 1 - y / SCR.h * 2, .5).unproject(c.cam); O.copy(c.cam.position); V.sub(O); let yy = 1, q = null; for (let k = 0; k < 6; k++) { const t = (yy - O.y) / V.y; q = { x: O.x + V.x * t, z: O.z + V.z * t }; yy = slope(B.M, clamp(q.x, -W / 2, W / 2), clamp(q.z, -D / 2, D / 2)); } return q; };
  const hold = p => ({ x: clamp(p.x, -W / 2 + .75, W / 2 - .75), z: clamp(p.z, -D / 2 + .85, D / 2 - .3) });
  function work(p) {
    const q = hold(p), n = stroke(S, q.x, q.z, tool); idle = 0; spade.g.visible = true; spade.at = q; spade.t = .28; if (n > .5) { scratch += n; B.dug = (B.dug || 0) + n; if (scratch > 9) { scratch = 0; tool === 'dig' ? c.sfx.soft(48 + (Math.random() * 4 | 0), .05) : c.sfx.knock(-1); const y = Y(q.x, q.z); for (let k = 0; k < 2; k++) c.spark({ k: 'puff', x: q.x + rnd(-.2, .2), y: y + .2, z: q.z + rnd(-.2, .2), vx: rnd(-1.4, 1.4), vy: rnd(1.2, 2.4), vz: rnd(-1.4, 1.4), g: 9, s: rnd(.05, .1), l: .5, c: pick(['#f0d39a', '#dcb478', '#fbe8c0']) }); } } return n;
  }
  /* ---------- 못이 가득 차면 ---------- */
  function fill(k) {
    const q = B.ponds[k], p = q.p; p.done = true; done++; const cols = q.col === 'water' ? null : [DYE[q.col][0], DYE[q.col][1], '#ffffff']; green.bloom(p.x, p.z, p.r + .28, p.r + 1.05, 26, cols); c.sfx.bloom(); c.sfx.friend(k * 2); c.burst(p.x, p.L + .5, p.z, 16, 'flower', cols || RAIN, 4, .2); c.burst(p.x, p.L + .4, p.z, 10, 'drop', [DYE[q.col][0], '#ffffff'], 3.4, .11); shout(c, tr('꽃이 피었어요!')); h.cheer = max(h.cheer, 1.4); c.star(3, true); idle = 0;
    B.boats.push({ a: B.wait[k], p, k, t: -.7, s: 0, m: null, on: 0, last: done === B.M.ponds.length }); if (done === B.M.ponds.length) { to('ride'); press = null; spade.g.visible = false; const live = B.castles.filter(m => m.q.hp > 0); live.forEach((m, i) => c.after(.5 + i * .3, () => { got++; m.flag.visible = false; const w = m.g.position; c.burst(w.x, w.y + 1.6, w.z, 10, 'star', ['#ffd25e', '#ffffff'], 3, .16); c.star(1); show(); })); document.getElementById('msg').classList.add('off'); }
  }
  const way = (s, p) => { const Q = sail(S, s, p) || [{ x: s.x, z: s.z }, { x: p.x, z: p.z }], A = [0]; for (let i = 1; i < Q.length; i++) A.push(A[i - 1] + hypot(Q[i].x - Q[i - 1].x, Q[i].z - Q[i - 1].z)); return { Q, A, len: A[A.length - 1], fly: Q.length < 3, i: 0 }; }, on = (w, s) => { while (w.i < w.A.length - 2 && w.A[w.i + 1] < s) w.i++; const a = w.Q[w.i], b = w.Q[w.i + 1], u = clamp((s - w.A[w.i]) / max(1e-4, w.A[w.i + 1] - w.A[w.i]), 0, 1); return { x: mix(a.x, b.x, u), z: mix(a.z, b.z, u), a: atan2(b.x - a.x, b.z - a.z) }; };
  function sailing(q, dt, T) {
    q.t += dt; const a = q.a; if (q.t < 0) return false; if (!q.w) { q.w = way(B.M.springs[q.p.want === 1 ? 1 : 0], q.p); q.m = boat(c); B.G.add(q.m); q.m.scale.setScalar(.001); q.from = { x: a.x, z: a.z, y: a.y }; c.sfx.boing(); }
    const go = max(0, q.t - .55), v = q.w.fly ? 4 : 3.4; q.s = min(q.w.len, q.s + (go > 0 ? dt * v * min(1, go * 1.6) * (q.end ? 0 : 1) : 0)); const e = on(q.w, q.s), left = q.w.len - q.s, dx = sin(q.d ?? e.a) * .5, dz = cos(q.d ?? e.a) * .5, yA = lake(e.x + dx, e.z + dz), yB = lake(e.x - dx, e.z - dz), y0 = max(lake(e.x, e.z), min(yA, yB) + abs(yA - yB) * .4, ph === 'wash' ? ocean.y + .02 : -9) + (q.w.fly ? sin(q.s / q.w.len * PI) * 1.4 : 0); q.y = q.t < .1 ? y0 : ease(q.y, y0, 14, dt); let d = e.a - (q.d ??= e.a); while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; if (left > .3) q.d += d * min(1, dt * 9); q.x = e.x; q.z = e.z; const bob = sin(T * 3.4 + q.k) * .025, roll = sin(T * 2.6 + q.k * 2) * .06 - clamp(d, -.4, .4) * .5; q.m.scale.setScalar(1.18 * min(1, q.t * 3.2) * (ph === 'wash' ? max(.001, 1 - sm(.66, .82, pt)) : 1)); q.m.position.set(e.x, q.y + .01 + bob, e.z); q.tip = ease(q.tip || 0, ph === 'wash' ? 0 : clamp(yB - yA, -.25, .3) * .7, 6, dt); q.m.rotation.set(q.tip, q.d, roll, 'YXZ');
    /* 깡충 올라타기 */ const u = clamp(q.t / .5, 0, 1); a.x = mix(q.from.x, e.x, u); a.z = mix(q.from.z, e.z, u); a.y = mix(q.from.y, q.y + .07 + bob, u) + sin(u * PI) * 1.1; a.a = u < 1 ? atan2(e.x - q.from.x, e.z - q.from.z) : q.d; a.tilt = 0; a.moving = false; a.sp = 0; c.draw(a, dt); if (ph === 'wash' && pt > .66) a.m.scale.multiplyScalar(max(.001, 1 - sm(.66, .82, pt)));
    if (go > 0 && !q.end && Math.random() < dt * 16) c.spark({ k: 'drop', x: e.x + rnd(-.3, .3), y: q.y + .05, z: e.z + rnd(-.3, .3), vx: rnd(-.8, .8), vy: rnd(.6, 1.6), vz: rnd(-.8, .8), g: 7, s: rnd(.03, .07), l: .5, c: '#ffffff' });
    if (!q.end && left < .05) { q.end = q.t; c.sfx.wet(); c.sfx.friend(4); c.jump(a); c.burst(e.x, q.y + .2, e.z, 14, 'drop', ['#ffffff', DYE[B.ponds[q.k].col][0]], 3.6, .1); c.burst(e.x, q.y + 1, e.z, 8, 'heart', ['#ff6f91', '#ffb3c6'], 2.8, .17); } if (q.end && q.t - q.end > .3 && !(a.hop > 0) && Math.random() < dt * 1.3) c.jump(a); return !!q.end;
  }
  /* ---------- 마무리 ---------- */
  function finale() { to('end'); show(); bar.hidden = true; lush = 1; shout(c, tr('온 모래밭이 꽃밭이 됐어요!')); c.sfx.cheer(); c.sfx.bloom(); h.cheer = 2.8; c.song('joy'); c.star(5); bow = arc(c, W * .47); bow.position.set(0, TOP * .75, -D / 2 + 2.2); for (let k = 0; k < 5; k++) c.after(.3 + k * .28, () => green.bloom(rnd(-1, 1) * (W / 2 - 1.6), mix(-D / 2 + 2, D / 2 - 2, (k + .5) / 5), .2, 1.7, 12)); const k = total ? got / total : 1; c.after(3.2, () => c.finish(k > .8 ? 3 : k > .45 ? 2 : 1, k >= 1 ? tr('반짝이는 별을 모두 모았어요!') : tr('별 {0}개를 모았어요. 물길을 별 위로 내면 더 모을 수 있어요!', got))); }
  /* ---------- 카메라 ---------- */
  const fit = fitter(c), area = () => { const t = tallNow(), p = document.getElementById('bPause').getBoundingClientRect(), up = (p.width ? p.bottom : 60) + 4, q = bar.getBoundingClientRect(); return t ? [6, up, SCR.w - 6, (q.width ? q.top : SCR.h - 80) - 4] : [8, up - 4, (q.width ? q.left : SCR.w - 130) - 6, SCR.h - 6]; };
  const box = () => { const x = W / 2 - .35; return [[-x, TOP + .1, -D / 2 + .1], [x, TOP + .1, -D / 2 + .1], [-x, 0, D / 2 - .1], [x, 0, D / 2 - .1], [0, TOP + 1.5, -D / 2 + 1]]; };
  document.body.classList.add('indom', 'inflow'); build(0); land.side(side()); const cur = { get ph() { return ph; }, get S() { return S; }, get B() { return B; }, get no() { return no; }, get got() { return got; }, work, use, floorAt }; let auto = null, autoT = 0;
  return {
    tall: 34, wide: 30, camK: 4.5, outro: 3, st: cur, peek: () => ({ ph, no, got, total, done, fill: B.M.ponds.map(p => +p.fill.toFixed(2)), share: B.M.ponds.map(p => +p.share.toFixed(2)), hp: B.M.castles.map(q => +q.hp.toFixed(2)) }),
    down(x, y) { if (ph !== 'play') return; const p = floorAt(x, y); press = { x, y, on: 0, p }; idle = 0; },
    drag(x, y) { if (!press || ph !== 'play') return; const p = floorAt(x, y); if (!press.on) { if (hypot(x - press.x, y - press.y) < 6) return; press.on = 1; const q = hold(press.p); begin(S, q.x, q.z); } work(p); },
    up() { const q = press; press = null; spade.g.visible = false; if (ph === 'play' && q && !q.on) { const p = hold(q.p); begin(S, p.x, p.z); work(p); } },
    key(k) { if (k === 'Enter' || k === ' ' || k === 'Space') { if (two) use(tool === 'dig' ? 'pile' : 'dig'); return true; } if (k === 'Backspace') { again(); return true; } },
    step(dt, T) {
      pt += dt; hintT = max(0, hintT - dt); const M = B.M, i0 = c.input.x || 0, i1 = c.input.y || 0, IX = side() ? -i1 : i0, IY = side() ? i0 : i1; land.side(side());
      /* 물은 늘 흐른다. 느린 휴대폰에서도 셈이 튀지 않게 잘게 나눈다 */
      S.on = (ph === 'play' && (!M.gully || pt > 2.6 || B.dug > 6)) || ph === 'ride' || ph === 'end'; if (ph !== 'in' || pt > .2) { const n = clamp(Math.ceil(dt * 62), 1, 3), q = min(dt, .05) / n; for (let i = 0; i < n; i++) flow(S, q); } if (lush) { S.dry = max(.004, (S.dry ?? .15) - dt * .09); }
      /* 물 모양과 풀 모양은 한 장면씩 번갈아 고친다: 느린 휴대폰의 짐을 반으로 */ bed.step(S, dt); skip += dt; if (!(turnNo = !turnNo) || dt > .024) { wat.step(S, T, skip); skip = 0; } else wat.now(T); if (turnNo || dt > .024) green.step(S, dt > .024 ? dt : dt * 2, B.boats.filter(q => q.m && !q.w.fly)); ocean.step(T);
      if (ph !== 'wash') for (const g of B.grow) { g.d -= dt; const u = clamp(-g.d / .4, 0, 1), k = u < 1 ? u * (1 + sin(u * PI) * .35) : 1; if (!g.done || u < 1) g.m.scale.setScalar(max(.001, k * g.s)); if (u >= 1) g.done = 1; }
      B.t += dt; B.stars.forEach((m, i) => { const s = M.stars[i]; if (!m.visible) return; m.rotation.y = side() + sin(T * 1.7 + i) * .75; m.position.y = Y(s.x, s.z) + .52 + sin(T * 2.4 + i * 2) * .08; if (!s.got && at(S, S.w, s.x, s.z) > .03) { s.got = true; m.visible = false; got++; c.star(1); c.burst(s.x, m.position.y, s.z, 10, 'star', ['#ffd25e', '#ffffff'], 2.8, .15); c.burst(s.x, m.position.y - .4, s.z, 5, 'drop', ['#ffffff', '#bff0fa'], 2.2, .08); show(); } });
      /* 못 */
      B.ponds.forEach((q, k) => { const p = q.p, born = clamp(B.t * 2.2 - .4 - k * .2, 0, 1); q.rim.step(S, born, dt); q.up = ease(q.up, p.fill, 6, dt); const bad = p.fill > .55 && !right(p); q.b.set(q.up, bad); q.b.m.visible = born > .9 && !p.done; q.b.m.position.y = p.L + 1.3 + sin(T * 2.2 + k) * .06; if (p.done || ph !== 'play') return; if (full(p) && right(p)) fill(k); else if (bad && p.fill > .9 && hintT <= 0 && !B.told) { B.told = 1; say('wrong', 5); } });
      /* 모래성: 젖으면 스르르 */
      for (const m of B.castles) { const q = m.q, k = q.hp; m.m.scale.set(1 + (1 - k) * .35, max(.12, .25 + k * .75), 1 + (1 - k) * .35); m.m.rotation.z = (1 - k) * .12; m.flag.position.y = .3 + 1.4 * (.25 + k * .75) + sin(T * 3) * .02; m.flag.rotation.y = T * 1.5; m.crab.position.y = Y(m.g.position.x + .86, m.g.position.z + .42) - m.g.position.y; m.crab.rotation.y = sin(T * 2) * .25; const mad = q.wet && k > 0; m.crab.position.x = .86 + sin(T * (mad ? 16 : 1.7)) * (mad ? .12 : .05); if (mad) { m.crab.position.y += abs(sin(T * 11)) * .22; if (hintT <= 0 && !B.melt) { B.melt = 1; say('melt', 4); } } if (k <= 0 && !m.sad) { m.sad = 1; m.flag.visible = false; const w = m.g.position; c.burst(w.x, w.y + .5, w.z, 14, 'puff', ['#f0cf8e', '#e3bb76', '#fbe8c0'], 2, .22); c.sfx.no(); c.hint(tr('모래성이 무너졌어요. 게가 다시 지을 거예요!'), 3.5); hintT = 3.5; } }
      /* 물이 새로 닿은 만큼 졸졸 노래한다 */
      if ((noteT -= dt) < 0 && ph === 'play') { noteT = .17; let n = 0; for (let a = 0; a < S.n; a += 3) if (S.w[a] > .02) n++; if (n > lastWet + 3) { const F = [72, 74, 76, 79, 81, 84, 86, 88, 91]; c.sfx.soft(F[(n / 9 | 0) % F.length], .16); lastWet = n; } }
      for (const s of M.springs) if (s.run && Math.random() < dt * 9) c.spark({ k: 'drop', x: s.x + rnd(-.25, .25), y: s.L + .05, z: s.z + rnd(-.25, .25), vx: rnd(-.5, .5), vy: rnd(1, 2), vz: rnd(-.5, .5), g: 7, s: rnd(.03, .06), l: .5, c: '#ffffff' });
      /* 친구들과 주인공 */
      B.wait.forEach((a, k) => { if (B.boats.some(q => q.a === a && q.t >= 0)) return; a.moving = false; a.sp = 0; a.y = Y(a.x, a.z); c.turn(a, 0, dt * 5); if (Math.random() < dt * (B.boats.length ? .5 : .16) && !(a.hop > 0)) c.jump(a); c.draw(a, dt); a.m.visible = B.t > .3; });
      let all = B.boats.length > 0; for (const q of B.boats) if (!sailing(q, dt, T)) all = false; h.x = B.home.x; h.z = B.home.z; h.y = Y(h.x, h.z); h.sp = 0; const face = spade.g.visible ? spade.at : ph === 'ride' ? B.boats.find(q => q.last) : null; c.turn(h, face?.x != null ? atan2(face.x - h.x, face.z - h.z) : 0, dt * 5);
      if (spade.at && spade.g.visible) { const q = spade.at; spade.t = max(0, spade.t - dt); const k = spade.t > 0 ? sin(T * 26) : 0; spade.g.position.set(q.x, Y(q.x, q.z) + .06 + max(0, k) * .1, q.z); spade.g.rotation.set(tool === 'pile' ? -.95 : -.55 + k * .12, side() ? side() + .3 : .35, -.18 + k * .06); if (!press && !keyPen && spade.t <= 0) spade.g.visible = false; }
      /* ---------- 때마다 ---------- */
      if (ph === 'in') { ocean.y = no || B.back ? HIGH * (1 - sm(0, 1.1, pt)) : 0; if (pt > (no ? 1.15 : 1.4)) { ocean.y = 0; ready(); } }
      else if (ph === 'play') {
        idle += press ? 0 : dt; if (hypot(IX, IY) > .2) { const q = spade.key ||= { x: M.springs[0].x, z: M.springs[0].z + .4 }; if (!keyPen) { begin(S, q.x, q.z); keyPen = true; } Object.assign(q, hold({ x: q.x + IX * dt * 3.4, z: q.z + IY * dt * 3.4 })); work(q); } else if (keyPen) keyPen = false;
        /* 오래 막히면 파도로 새로 시작할 수 있다고 알려 준다 */ B.long = (B.long || 0) + dt; if (B.was !== done) { B.was = done; B.long = 0; } if (B.long > 55 && hintT <= 0) { B.long = 20; say('stuck', 5); bR.classList.add('beat'); }
        /* 물길이 닿았는데 물이 모자라면 더 깊이 파 보라고 알려 준다 */ if (idle > 9 && hintT <= 0 && !told.deep && (B.dug || 0) > 60 && M.ponds.some(p => p.fill < .7)) { told.deep = 1; say('deep', 5); }
        const wait = !L && !no ? 1.4 : 10 + L * 4; if (idle > wait && !press) { const g = M.ponds.findIndex(p => !p.done), w = M.gully && idle < wait + 6 && !(B.dug > 6) ? { pts: M.dam } : M.way.find(q => q.g === g) || M.way[0], n = w.pts.length; gT = (gT + dt / max(1.3, n * .11)) % 1.25; const f = min(1, gT) * (n - 1), i = min(n - 2, floor(f)), u = f - i, x = mix(w.pts[i].x, w.pts[i + 1].x, u), z = mix(w.pts[i].z, w.pts[i + 1].z, u), y = Y(x, z), q = c.project(x, y + .1, z); ghost.hidden = gT > 1.12; ghost.style.transform = `translate(${q[0]}px,${q[1]}px) translate(-50%,-50%)`; if (gT < 1 && Math.random() < dt * 20) c.spark({ k: 'star', x: x + rnd(-.1, .1), y: y + .2, z: z + rnd(-.1, .1), vy: .5, s: .13, l: .8, c: pick(['#ffd24a', '#8fdcff', '#ffffff']) }); segs[1]?.classList.toggle('beat', !!M.gully && tool === 'dig' && !(B.dug > 6)); } else { ghost.hidden = true; gT = 0; if (!M.gully || B.dug > 6 || tool === 'pile') segs[1]?.classList.remove('beat'); else segs[1]?.classList.add('beat'); }
      } else ghost.hidden = true;
      if (ph === 'ride') { if (all && B.boats.every(q => q.t - q.end > 1.5)) { if (no < N - 1) { to('wash'); c.sfx.wet(); c.sfx.rustle(); } else finale(); } }
      else if (ph === 'wash') { const u = pt / .85; ocean.y = HIGH * (1 - (1 - min(1, u)) ** 2); for (const g of B.grow) { g.m.scale.setScalar(max(.001, g.s * (1 - sm(.55, .97, u)))); g.done = 1; } if (Math.random() < dt * 40) c.spark({ k: 'drop', x: rnd(-W / 2, W / 2), y: ocean.y + .1, z: mix(D / 2, -D / 2, min(1, u)) + rnd(-1, 1), vx: rnd(-.6, .6), vy: rnd(1, 2.6), vz: rnd(-1.5, 0), g: 8, s: rnd(.06, .13), l: .6, c: '#ffffff' }); if (u >= 1) { const redo = B.redo; c.clear([B.G, ...B.wait.map(a => a.m)]); if (redo) { got = back; who -= B.wait.length; } else no++; done = 0; build(no); B.back = 1; S.damp = true; to('in'); } }
      else if (ph === 'end') { if (bow) bow.children.forEach((m, i) => { m.material.opacity = clamp(pt * 1.4 - i * .16, 0, 1) * .72; }); if (Math.random() < dt * 5) c.burst(rnd(-W / 2, W / 2) * .9, rnd(2, 4), rnd(-D / 3, D / 3), 6, pick(['star', 'heart', 'flower']), RAIN, 2.4, .18); }
      const ok = ph === 'play'; if (!ok) bR.classList.remove('beat'); bar.classList.toggle('off', !ok && ph !== 'in'); bR.disabled = !ok || !(B.dug > 0);
    },
    view(l, e) {
      const t = tallNow(), q = fit('f', box(), t ? .98 : .86, area(), side()), b = B.boats.find(q => q.last && q.w);
      if (ph === 'ride' && b) { const s = side() + sin(b.d ?? 0) * .35, k = t ? 12.5 : 9.5, a = .72, y = b.y + .5; l.set(b.x, y, b.z); e.set(b.x + sin(s) * cos(a) * k, y + sin(a) * k, b.z + cos(s) * cos(a) * k); }
      else { l.set(...q.l); e.set(...q.e); }
    },
    bot(dt) {
      if (ph !== 'play' || pt < .5) { auto = null; return {}; } autoT -= dt; if (autoT > 0) return {}; autoT = .05; const M = B.M;
      if (!auto) { auto = { q: B.path, i: 0, t: 0, dam: !!M.dam }; if (auto.dam) { use('pile'); begin(S, M.dam[0].x, M.dam[0].z); work(M.dam[1]); use('dig'); } } auto.t += .05; for (let n = 0; n < 2 && auto.i < auto.q.length; n++) { const p = auto.q[auto.i++]; if (p.cut) begin(S, p.x, p.z); work(p); } if (auto.i >= auto.q.length && auto.t > 24) { auto.t = 0; auto.i = 0; auto.q = B.path.filter(p => !M.ponds[p.g].done); } return {};
    },
    dispose() { document.body.classList.remove('indom', 'inflow'); bar.remove(); c.clear([B.G, land.g, bed.m, wat.m, ocean.m, ...green.all, spade.g, ...(bow ? [bow] : []), ...B.wait.map(a => a.m)]); },
  };
}
