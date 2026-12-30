// 몽글몽글 양 몰이: 강아지를 손가락으로 이끌어 양 떼를 집으로 모은다. 밤이 되면 잠이 안 오는 친구 앞에서 양들이 하나씩 울타리를 뛰어넘는다.
// 양 떼의 마음은 herdrule.js, 모양은 herdart.js, 여기는 손가락·카메라·놀이의 흐름.
import { SCR } from '../size.js';
import { dressPet } from '../pets.js';
import { THREE, SHAPES, MAT, Clay, mesh, rnd, pick, clamp, ease, mix, RAIN, shout, tallNow, tr, flat4, fitter, darkness } from './kit.js';
import { COURSE, make, fresh, step as move, bark, drive } from './herdrule.js';
import { meadow, pen, clover, block, mud, shower, rings, hurdle, cot, lampost, heaven } from './herdart.js';
import { brook } from './dominoart.js';
const { sin, cos, PI, min, max, abs, hypot, floor } = Math, HP = PI / 2;
const TIP = { first: '강아지를 끌어 봐요. 양들이 피해서 달아나요. 양 집으로 몰아 줘요!', clover: '토끼풀을 먹는 양은 꿈쩍도 안 해요. 멍멍! 하고 불러 봐요.', stream: '양은 물이 무서워요. 다리로 건너게 해 줘요!', lamb: '아기 양은 강아지를 졸졸 따라와요!', pens: '리본과 색이 같은 집으로 보내 줘요!', mud: '진흙 묻은 양은 꽃 샤워로 씻겨서 들여보내요!', fox: '여우가 양을 놀라게 해요! 가까이 가서 멍멍! 세 번 짖어 줘요.' };
const COUNT = ['양 한 마리', '양 두 마리', '양 세 마리', '양 네 마리', '양 다섯 마리', '양 여섯 마리', '양 일곱 마리', '양 여덟 마리', '양 아홉 마리', '양 열 마리'];
const WOOL = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:1.2em;height:1.2em;vertical-align:-.24em"><g fill="#fff" stroke="#e3cfc6" stroke-width="1.2"><circle cx="7" cy="9" r="4.6"/><circle cx="17" cy="9" r="4.6"/><circle cx="6" cy="15" r="4.4"/><circle cx="18" cy="15" r="4.4"/><circle cx="12" cy="6.6" r="4.6"/><circle cx="12" cy="17" r="4.8"/></g><ellipse cx="12" cy="12.6" rx="4.6" ry="5" fill="#ffe3d2"/><circle cx="10.2" cy="12" r=".9" fill="#4a3540"/><circle cx="13.8" cy="12" r=".9" fill="#4a3540"/><path d="M11 14.6q1 .9 2 0" fill="none" stroke="#e08a94" stroke-width="1"/></svg>';
export default function start(c) {
  const L = c.lv - 1, h = c.hero, list = globalThis.__herd || COURSE[L], N = list.length, tall0 = tallNow(), asp0 = SCR.w / SCR.h, W = tall0 ? 8.8 : clamp(8.4 * asp0, 12.4, 16.4), D = tall0 ? clamp(6.7 / asp0, 11.4, 14.8) : asp0 < 1.6 ? 10.4 : 9.4, WHO = ['bear', 'hamster', 'cat'][L], CN = [6, 8, 10][L], Z0 = -D / 2 + 2.35;
  c.look(c.stages[0]); c.sky('#cdeefb', 60, 130); c.fall(null); c.life(1e5); const F = meadow(c, W, D, Z0), R = rings(c), dog = c.animal('puppy', 0, 0), pal = c.animal(WHO, 0, 0); if (!dog.m.userData.wearing?.length) dressPet(dog.m, 'puppy', { n: 'scarf', nc: 1 });
  let ph = 'in', pt = 0, no = 0, B = null, S = null, A = [], got = 0, total = 0, grades = [], told = {}, held = null, keys = 0, idle = 0, hintT = 0, late = 0, fire = false, ring = 9, night = null, n0 = 1, sky = 0, seen = 0; list.forEach(o => { total += o.stars; });
  const say = []; for (let i = 0; i < 4; i++) { const d = c.tag(''); d.hidden = true; say.push({ d, t: 0, x: 0, y: 0, z: 0, f: null }); }
  const talk = (text, f, sec = 1.1, y = 1.25) => { const q = say.reduce((a, b) => a.t < b.t ? a : b); q.d.textContent = text; q.t = sec; q.f = f; q.y = y; };
  /* ---------- 들판 하나 ---------- */
  const place = (m, x, z, y = 0) => { m.position.set(x, y, z); B.G.add(m); return m; }, grow = (m, d = 0, s = 1) => { m.scale.setScalar(.001); B.grow.push({ m, d, s }); return m; };
  function build(i) {
    const M = make(Math.random, W, D, list[i]); S = fresh(M); B = { M, G: new THREE.Group(), grow: [], pens: [], stars: [], t: 0, gone: 0 }; c.g.add(B.G); late = 0;
    if (M.stream) { B.brook = brook(c, { W, D, stream: { ...M.stream } }); B.G.add(B.brook); if (!M.stream.up) { /* 세로로 흐르는 냇물은 우리와 꽃밭까지 이어진다 */ } }
    M.pens.forEach((p, j) => { const q = pen(c, p.w, p.k); q.u = 0; place(q.g, p.x, Z0); grow(q.g, j * .1); B.pens.push(q); const a = mesh(c.G3('hdArrow', () => { const f = k => { const s = new THREE.Shape([[0, -.5], [.5, .04], [.21, .04], [.21, .5], [-.21, .5], [-.21, .04], [-.5, .04]].map(p => new THREE.Vector2(p[0] * k, p[1] * k))); return new THREE.ExtrudeGeometry(s, { depth: .08, bevelEnabled: true, bevelSize: .05, bevelThickness: .03, bevelSegments: 2 }); }; return new Clay().add(f(1.12), '#ffffff', [0, 0, -.1]).add(f(.86), '#ff6f91', [0, .01, 0]).build(); })); a.castShadow = false; a.rotation.order = 'YXZ'; a.rotation.x = -.7; place(a, p.x, Z0 + .3); q.arrow = a; });
    M.clover.forEach((q, j) => grow(place(clover(c), q.x, q.z), .1 + j * .08, q.r)); M.rocks.forEach((q, j) => { const m = place(block(c, q.k), q.x, q.z); m.rotation.y = q.k ? q.x * 3 : (q.x > 0 ? .4 : -.4); grow(m, .15 + j * .07, q.r); });
    if (M.mud) { grow(place(mud(c), M.mud.x, M.mud.z), .2, M.mud.r); grow(place(shower(c), M.spray.x, M.spray.z), .3); }
    M.stars.forEach((q, j) => { const m = mesh(SHAPES.star, MAT.gold); place(m, q.x, q.z, .6); grow(m, .35 + j * .08, .36); B.stars.push(m); });
    A.forEach(a => { c.clear([a.m]); }); A = S.sheep.map(q => { const a = c.animal('sheep', q.x, q.z, { look: q.lamb ? { n: 'tie', nc: 4 } : q.k >= 0 ? { h: 'bow', hc: q.k ? 6 : 0 } : { n: 'bell', nc: q.i } }); a.s = q.lamb ? .56 : .84; a.md = q.mud; a.pop = -.2 - q.i * .07; return a; }); if (S.fox) { B.fox = c.animal('fox', S.fox.x, S.fox.z); B.G.add(B.fox.m); }
    /* 나와 잠 못 드는 친구는 양 집 옆에서 응원한다 */
    const p = M.pens[0], s = p.x > 0 ? 1 : -1; if (M.pens.length > 1) { B.h = tall0 ? [-.1, Z0 - 1.7] : [-.7, Z0 - .6]; B.p = tall0 ? [.12, Z0 - .5] : [.75, Z0 - .6]; } else { B.h = [p.x + s * (p.w / 2 + .62), Z0 - .55]; B.p = [p.x - s * (p.w / 2 + .62), Z0 - .9]; } show();
  }
  const inn = () => S.sheep.filter(q => q.pen >= 0).length, show = () => c.num(night ? `<span>${WOOL}${night.n}/${CN}</span>` : `<span>${c.icon('list')}${min(no + 1, N)}/${N}</span><span>${c.icon('star')}${got}/${total}</span><span>${WOOL}${inn()}/${S.sheep.length}</span>`);
  const to = p => { ph = p; pt = 0; }, tip = (k, sec = 5) => { c.hint(tr(TIP[k]), sec); hintT = sec; };
  function ready() { to('play'); S.t = 0; idle = 0; const o = list[no], Q = [!no && !L && 'first', o.stream && 'stream', o.pens === 2 && 'pens', o.mud && 'mud', o.fox && 'fox', o.lamb && 'lamb', o.clover && 'clover'].filter(k => k && !told[k]); B.tips = Q; nextTip(); }
  const nextTip = () => { const k = B.tips?.shift(); if (k) { told[k] = 1; tip(k); } };
  const woof = () => { if (ph !== 'play' || !bark(S)) return; ring = 0; idle = 0; c.sfx.woof(); c.jump(dog); talk(tr('멍멍!'), dog, .7, 1); };
  /* ---------- 일어난 일 ---------- */
  const EV = {
    bark(e) { R.bark.forEach(m => m.position.set(e.x, .07, e.z)); }, star(e) { got++; c.star(2); B.stars[e.i].visible = false; c.burst(e.x, .7, e.z, 10, 'star', ['#ffd25e', '#ffffff'], 2.8, .15); show(); },
    in(e) { const a = A[e.i], n = inn(); c.jump(a); c.sfx.baa(S.sheep[e.i].lamb); c.sfx.friend(n); c.burst(a.x, .9, a.z, 9, 'heart', ['#ff6f91', '#ffb3c6', '#ffffff'], 2.6, .16); talk(pick([tr('메에!'), tr('메에에~')]), a, 1, 1.1); h.cheer = max(h.cheer, .8); c.jump(pal); c.star(1, true); show(); },
    eat(e) { c.sfx.munch(); talk(tr('냠냠'), A[e.i], 1.6, 1.15); }, up(e) { c.sfx.pop(); c.jump(A[e.i]); talk('!', A[e.i], .6, 1.2); }, mud(e) { c.sfx.wet(); const a = A[e.i]; c.burst(a.x, .3, a.z, 8, 'drop', ['#a97b58', '#c49a74'], 2.4, .16); talk(tr('철퍽!'), a, .9); if (hintT <= 0) tip('mud', 4); },
    wash(e) { const a = A[e.i]; c.sfx.bubble(); c.sfx.bloom(); c.burst(a.x, .8, a.z, 14, 'drop', ['#8fdcff', '#ffffff', '#ffd3e2'], 2.8, .16); talk(tr('보송보송!'), a, 1.1); c.jump(a); },
    color(e) { c.sfx.boing(); c.jump(A[e.i]); B.pens[e.j].shake = .5; if (hintT <= 1) { c.hint(tr('앗, 리본 색이 달라요! 색이 같은 집으로 가야 해요.'), 3.5); hintT = 5; } }, dirty(e) { c.sfx.boing(); c.jump(A[e.i]); B.pens[e.j].shake = .5; if (hintT <= 1) { c.hint(tr('먼저 꽃 샤워로 씻겨 줘요!'), 3.5); hintT = 5; } },
    fox(e) { c.sfx.giggle(); c.jump(B.fox); talk(e.n > 1 ? tr('히히, 깜짝이야!') : tr('딱 한 번만 더!'), B.fox, 1.3); }, foxout() { c.sfx.friend(5); c.jump(B.fox); talk(tr('미안해, 이제 안 할게!'), B.fox, 2); c.star(3, true); c.burst(B.fox.x, 1, B.fox.z, 12, 'heart', ['#ff9f45', '#ffd25e', '#ffffff'], 2.8, .17); },
  };
  function won() { const left = 1 - S.t / B.M.o.time, g = left >= .3 ? 3 : left > 0 ? 2 : 1; grades.push(g); to('won'); held = null; c.time(null); c.star(3 * g, true); c.sfx.cheer(); c.sfx.ring(); h.cheer = 1.9; shout(c, g > 2 ? tr('번개처럼 모았어요!') : g > 1 ? tr('모두 모았어요!') : tr('끝까지 해냈어요!')); B.pens.forEach(q => { q.shut = 1; }); document.getElementById('msg').classList.add('off'); for (let i = 0; i < g; i++) c.after(.25 + i * .22, () => { c.sfx.coin(); const p = B.M.pens[0]; c.burst(p.x + (i - (g - 1) / 2) * 1.2, 2, Z0 - .5, 10, 'star', ['#ffd25e', '#ffffff'], 3, .2); }); }
  /* ---------- 밤: 양 세기 ---------- */
  function dusk() {
    c.clear([B.G]); B.gone = 1; const t = !tall0, hz = t ? -.7 : -2.1, bx = t ? 3.4 : 0, bz = t ? 1.5 : 2.5, G = new THREE.Group(); c.g.add(G); const X = L > 1 ? [-1.25, 1.45] : [.1], bars = X.map(x => { const m = hurdle(c); m.position.set(x, 0, hz); G.add(m); return m; }), bed = cot(c), lamp = lampost(c), sk = heaven(c, t ? 11 : 6.4, -D / 2 - 5); bed.g.position.set(bx, 0, bz); lamp.position.set(bx + 1.35, 0, bz - .7); sk.moon.position.set(t ? -4.6 : 1.5, t ? 5 : 6.1, -D / 2 - 5); G.add(bed.g, lamp, sk.g);
    /* 도약할 자리에 핀 꽃 */ const spots = X.map(x => { const m = mesh(c.G3('hdSpot', () => { const b = new Clay(); for (let i = 0; i < 12; i++) { const a = i * PI / 6; b.add(SHAPES.flower, ['#ff9fb8', '#ffffff', '#ffe27a'][i % 3], [sin(a) * .52, .05, cos(a) * .66], [.14, .14, .08], [-HP, 0, a]); } return b.build(); })); m.castShadow = false; m.position.set(x - 1.12, 0, hz); G.add(m); return m; });
    while (A.length > CN) c.clear([A.pop().m]); while (A.length < CN) A.push(c.animal('sheep', -W / 2 - 1, hz, { look: { n: 'bell', nc: A.length } })); A.sort((a, b) => (b.s || .84) - (a.s || .84)); const V = 1.75 + L * .3;
    A.forEach((a, i) => { a.s = a.s && a.s < .6 ? .56 : .84; a.md = 0; a.m.userData.coat?.tint('#ffffff'); a.st = 'line'; a.k = 0; a.pop = 9; a.x = X[0] - 2.5 - i * .98 - (i ? .5 : 0); a.z = hz + (i % 2) * .06; a.y = 0; a.a = HP; });
    night = { G, X, bars, bed, lamp, sk, spots, hz, bx, bz, n: 0, i: 0, V, D: darkness(c, '#5d62ad'), pf: 0, sleep: 0, zt: 0 }; night.D.k = 0; Object.assign(h, { x: bx + (t ? 2.45 : -1.85), z: bz - .1, a: t ? -.6 : .9, sp: 0 }); Object.assign(dog, { x: bx + (t ? -1.5 : 1.55), z: bz + .75, a: t ? .7 : -.7, y: 0 }); n0 = t ? -1 : 1; Object.assign(pal, { x: bx, z: bz - .3, a: 0, y: .36 }); R.at.visible = false; to('night'); show(); c.song('lull'); c.hint(tr('양이 꽃 앞에 오면 톡! 울타리를 넘게 해 줘요.'), 5.5);
  }
  function hopNow() {
    const n = night, a = A[n.i]; if (!a || a.st !== 'go' && a.st !== 'huh') return; const at = n.X[a.k] - 1.12, d = a.x - at; if (d < -.62) { c.sfx.step(); return; } const good = abs(d) < .4 && a.st === 'go'; a.st = 'hop'; a.t = 0; a.x0 = a.x; a.good = good; c.sfx.boing(); c.sfx.soft([72, 76, 79, 84][(n.n + a.k) % 4], .5); if (good) { n.pf++; c.star(1); for (let i = 0; i < 7; i++) c.spark({ k: 'star', x: a.x + rnd(-.3, .3), y: .3, z: a.z + rnd(-.3, .3), vx: rnd(-.6, .6), vy: rnd(1, 2.4), g: -2, s: rnd(.12, .2), l: .8, c: pick(['#ffe27a', '#ffffff', '#ff9fb8']) }); }
  }
  function counted(a) { const n = night; n.n++; show(); shout(c, tr(COUNT[n.n - 1])); c.sfx.baa(a.s < .6); c.jump(dog); n.nod = .5; if (n.n >= CN) c.after(1.1, () => { if (ph !== 'night') return; to('sleep'); c.sfx.rustle(); }); }
  function nightStep(dt, T) {
    const n = night, u = min(1, n.n / (CN - 1)); sky = ease(sky, ph === 'night' ? .45 + .55 * u : 1, .8, dt); n.D.k = sky * .8; const col = new THREE.Color('#ffc9a0').lerp(new THREE.Color('#454b93'), clamp((sky - .1) / .6, 0, 1)); c.sky('#' + col.getHexString(), 60, 130); n.sk.g.userData.step(T, clamp((sky - .3) * 2.4, 0, 1), min(1, pt * 1.6 + (n.n ? 1 : 0)));
    n.D.light([{ x: n.bx, y: .9, z: n.bz, r: 4.2 }, { x: n.bx + 1.35, y: 1.45, z: n.bz - .7, r: 3 }, ...n.X.map(x => ({ x, y: .5, z: n.hz, r: 3.4, k: .8 })), ...(A[n.i] ? [{ x: A[n.i].x, y: .6, z: A[n.i].z, r: 2, k: .8 }] : [])], c.cam);
    A.forEach((a, i) => {
      a.y = 0; if (a.st === 'line' && i === n.i && pt > (i ? 0 : 1.4)) a.st = 'go'; const end = n.X.length;
      if (a.st === 'line') { const gx = n.X[0] - 2.5 - (i - n.i) * .98; if (a.x < gx - .04) a.x = min(gx, a.x + dt * 2); a.a = HP; }
      else if (a.st === 'go') { a.x += dt * (n.V + n.n * .05) * (a.s < .6 ? 1.15 : 1); a.a = HP; if (a.x > n.X[a.k] - .56) { a.x = n.X[a.k] - .56; a.st = 'huh'; talk(tr('메에?'), a, 1, 1.15); } }
      else if (a.st === 'hop') { a.t += dt / .72; const v = min(1, a.t), x1 = n.X[a.k] + .95; a.x = mix(a.x0, x1, v); a.y = sin(v * PI) * (a.good ? 1.3 : 1.02); a.a = HP; if (v >= 1) { c.sfx.step(); c.burst(a.x, .15, a.z, 4, 'puff', ['#fff6dd'], 1, .12); a.k++; if (a.k < end) a.st = 'go'; else { a.st = 'off'; n.i++; counted(a); } } }
      else if (a.st === 'off') { const j = i, t = tall0, cx = t ? 2.6 - (j % 4) * 1.02 : 2.2 + (j % 5) * 1.05, cz = n.hz - (t ? 1.6 : 2.1) - floor(j / (t ? 4 : 5)) * 1; if (c.goto(a, a.x < n.X[end - 1] + 1.5 && a.z > n.hz - .5 ? n.X[end - 1] + 1.7 : cx, a.x < n.X[end - 1] + 1.5 && a.z > n.hz - .5 ? n.hz - .9 : cz, 2.4, dt) < .1) c.turn(a, .2 - (j % 3) * .2, dt * 4); }
      c.draw(a, dt); a.m.scale.multiplyScalar(a.s);
    });
    n.spots.forEach((m, k) => { const a = A[n.i], on = a && a.st === 'go' && a.k === k && abs(a.x - n.X[k] + 1.12) < .5; m.scale.setScalar(ease(m.scale.x, on ? 1.22 : 1, 14, dt)); m.rotation.y = 0; });
    /* 친구는 셀수록 꾸벅꾸벅, 이불이 점점 올라온다 */
    n.nod = max(0, (n.nod || 0) - dt); const sl = ph === 'night' ? u * .42 : 1; n.sleep = ease(n.sleep, sl, ph === 'night' ? 3 : 2.2, dt); const s = n.sleep, br = sin(T * 1.8); n.bed.quilt.position.set(0, .5 + s * .1, .2 - s * .32); n.bed.quilt.scale.set(1 + s * .04 + br * .012, 1 + s * .5 + br * .03 * s, 1 + s * .1); pal.y = .36 - s * .1; pal.tilt = sin(T * 1.6) * .05 + (n.nod > 0 ? sin((1 - n.nod / .5) * PI) * .22 : 0) - max(0, s - .5) * 1.1; pal.a = sin(T * .8) * .12 * (1 - s); c.draw(pal, dt); pal.m.scale.multiplyScalar(.84 * clamp(1.75 - s * 1.75, .01, 1)); if (ph === 'sleep' && s > .97) pal.m.visible = false;
    if (ph === 'sleep' || s > .3) { n.zt -= dt; if (n.zt < 0) { n.zt = ph === 'sleep' ? .75 : 1.8; n.zs = ((n.zs || 0) + 1) % 2; const q = say[n.zs]; if (q.t <= 0) { talk(tr('쿨…'), { x: n.bx + .45, z: n.bz - .5 }, .9, 1.7); } } }
    dog.a = -.7 * n0 + sin(T * .7) * .15; c.draw(dog, dt); dog.m.scale.multiplyScalar(.88); h.y = 0; h.sp = 0; c.turn(h, (ph === 'night' ? .5 : .9) * n0, dt * 4);
    if (ph === 'sleep' && pt > 1.7 && !n.fin) { n.fin = 1; to('end'); const av = grades.reduce((a, b) => a + b, 0) / max(1, grades.length); shout(c, tr('잘 자요!')); c.sfx.twinkle(); c.star(5); c.after(2.3, () => c.finish(av >= 2.5 ? 3 : av >= 1.6 ? 2 : 1, av >= 2.5 ? tr('양을 모두 세자마자 쿨쿨 잠들었어요.') : tr('해가 지기 전에 빨리 모으면 별을 더 받아요!'))); }
  }
  /* ---------- 카메라와 손가락 ---------- */
  const fit = fitter(c), fitN = fitter(c), side = () => tallNow() === tall0 ? 0 : HP, touchy = matchMedia('(pointer:coarse)').matches; const area = () => { const t = tallNow(), p = document.getElementById('bPause').getBoundingClientRect(), up = (p.width ? p.bottom : 60) + 12, q = document.getElementById('throw').getBoundingClientRect(); return t ? [6, up, SCR.w - 6, (q.width ? q.top : SCR.h - 120) - 2] : [10, up - 6, (q.width ? q.left : SCR.w - 130) - 4, SCR.h - 8]; };
  const V = new THREE.Vector3(), O = new THREE.Vector3(), floorAt = (x, y) => { c.cam.updateMatrixWorld(); V.set(x / SCR.w * 2 - 1, 1 - y / SCR.h * 2, .5).unproject(c.cam); O.copy(c.cam.position); V.sub(O); const t = -(O.y - .2) / V.y; return { x: O.x + V.x * t, z: O.z + V.z * t }; };
  const lead = (x, y) => { const p = floorAt(x, y - (touchy ? 26 : 0)); S.dog.tx = p.x; S.dog.tz = p.z; idle = 0; seen = 1; };
  const ghost = c.tag(''); ghost.hidden = true; ghost.style.cssText = 'width:46px;height:46px;padding:0;border-radius:50%;background:rgba(255,255,255,.6);border:4px solid #ff6f91'; let gT = 0;
  build(0); h.x = B.h[0]; h.z = B.h[1]; h.a = 0; pal.x = B.p[0]; pal.z = B.p[1]; pal.a = 0; const show0 = () => { talk(tr('잠이 안 와…'), pal, 2.2, 1.35); }; let auto = 0, intro = 0;
  const st = { get ph() { return ph; }, get S() { return S; }, get B() { return B; }, get night() { return night; }, get A() { return A; }, lead, won: () => { S.sheep.forEach((q, i) => { if (q.pen < 0) { q.pen = max(0, q.k); q.slot = S.inn[q.pen]++; q.mud = 0; } }); }, dusk };
  return {
    tall: 34, wide: 30, camK: 4.5, outro: 3, st, peek: () => ({ ph, no, in: S.sheep.filter(q => q.pen >= 0).length, n: S.sheep.length, t: +S.t.toFixed(1), got, total, grades: grades.join(''), cnt: night?.n, perfect: night?.pf }),
    down(x, y) { if (ph === 'night') { hopNow(); return; } if (ph !== 'play') return; const p = floorAt(x, y); held = { x, y, near: hypot(p.x - S.dog.x, p.z - S.dog.z) < .9, on: 0, t: 0 }; if (!held.near) lead(x, y); },
    drag(x, y) { if (!held || ph !== 'play') return; if (!held.on && hypot(x - held.x, y - held.y) > 8) held.on = 1; if (held.on || !held.near) lead(x, y); }, up() { if (held && held.near && !held.on) woof(); held = null; },
    key(k) { if (k === 'Enter' && ph === 'night') { hopNow(); return true; } },
    step(dt, T) {
      pt += dt; hintT = max(0, hintT - dt); for (const q of say) if (q.t > 0) { q.t -= dt; c.put(q.d, q.f.x, (q.f.y || 0) * .5 + q.y, q.f.z, q.t > 0); }
      if (c.input.fire && !fire) { if (ph === 'night') hopNow(); else woof(); } fire = c.input.fire; const btn = document.getElementById('tThrow'), bt = ph === 'night' || ph === 'sleep' || ph === 'end' ? tr('폴짝!') : tr('멍멍!'); if (btn.textContent !== bt) btn.textContent = bt;
      ring += dt; R.bark.forEach((m, i) => { const u = (ring - i * .1) / .5; m.visible = u > 0 && u < 1; if (m.visible) { m.scale.setScalar(.4 + u * 3.3); m.material.opacity = (1 - u) * .8; } });
      if (night) { nightStep(dt, T); return; }
      const M = B.M; for (const g of B.grow) { g.d -= dt; const u = clamp(-g.d / .4, 0, 1), k = B.gone ? max(0, 1 - pt * 2.4) : u < 1 ? u * (1 + sin(u * PI) * .3) : 1; g.m.scale.setScalar(max(.001, k * g.s)); } if (B.brook) B.brook.userData.step(T); B.stars.forEach((m, i) => { m.rotation.set(-.5, side() + sin(T * 1.7 + i) * .8, 0); m.position.y = .6 + sin(T * 2.4 + i * 2) * .09; });
      B.pens.forEach((q, i) => { q.u = ease(q.u, q.shut ? 0 : ph === 'in' && pt < (no ? .5 : 2.2) ? 0 : 1, q.shut ? 7 : 4, dt); q.open(q.u); q.shake = max(0, (q.shake || 0) - dt); q.g.rotation.z = sin(q.shake * 38) * q.shake * .05; q.arrow.visible = ph === 'play' && (S.t < 8 || idle > 5) && !B.gone; q.arrow.rotation.y = side(); q.arrow.position.y = 1.75 + sin(T * 5) * .16; });
      if (M.spray && Math.random() < dt * 34) c.spark({ k: 'drop', x: M.spray.x + rnd(-.75, .75), y: rnd(1.5, 1.8), z: M.spray.z + rnd(-.5, .5), vy: -1.6, g: 3, s: rnd(.07, .12), l: .65, c: pick(['#8fdcff', '#c8f0ff', '#ffffff']) });
      /* 나와 친구 */
      h.y = 0; const hd = hypot(B.h[0] - h.x, B.h[1] - h.z); if (hd > .06) { const k = min(hd, dt * 4.4) / hd; h.x += (B.h[0] - h.x) * k; h.z += (B.h[1] - h.z) * k; h.sp = 4; c.turn(h, Math.atan2(B.h[0] - h.x, B.h[1] - h.z), dt * 10); } else { h.sp = 0; const q = S.dog; c.turn(h, ph === 'play' ? clamp(Math.atan2(q.x - h.x, q.z - h.z), -.9, .9) : 0, dt * 4); } if (c.goto(pal, B.p[0], B.p[1], 3.6, dt) < .1) { pal.moving = false; c.turn(pal, 0, dt * 5); } c.draw(pal, dt); pal.m.scale.multiplyScalar(.86);
      if (ph === 'in') { if (!no && !intro && pt > .5) { intro = 1; show0(); } if (pt > (no ? 1.1 : 3)) ready(); }
      if (ph === 'play') {
        idle += held ? 0 : dt; const IX = c.input.x || 0, IY = c.input.y || 0, i0 = side() ? IY : IX, i1 = side() ? -IX : IY; if (hypot(i0, i1) > .2) { S.dog.tx = S.dog.x + i0 * 1.7; S.dog.tz = S.dog.z + i1 * 1.7; keys = 1; idle = 0; seen = 1; } else if (keys) { keys = 0; S.dog.tx = S.dog.x; S.dog.tz = S.dog.z; }
        const n = max(1, Math.ceil(dt * 60)); let all = false; for (let i = 0; i < n; i++) all = move(S, dt / n); for (const e of S.ev.splice(0)) EV[e.k]?.(e); if (hintT <= 0 && B.tips?.length && S.t > 3) nextTip();
        c.time(max(0, 1 - S.t / M.o.time)); if (S.t > M.o.time && !late) { late = 1; c.time(null); c.hint(tr('시간이 다 됐어요. 괜찮아요, 끝까지 모아 봐요!'), 4); hintT = 4; } else if (late) c.time(null);
        /* 처음이거나 오래 가만히 있으면 어디로 가면 좋은지 손가락 모양이 보여 준다 */
        const wait = !L && !no && !seen ? .8 : 8 + L * 3; if (idle > wait && !held) { const g = drive(S); gT = (gT + dt / 1.5) % 1.3; const u = min(1, gT), q = g && c.project(mix(S.dog.x, g.x, u), .2, mix(S.dog.z, g.z, u)); ghost.hidden = !g || gT > 1.15; if (g) ghost.style.transform = `translate(${q[0]}px,${q[1]}px) translate(-50%,-50%)`; } else { ghost.hidden = true; gT = 0; }
        if (all) won();
      } else { ghost.hidden = true; if (ph === 'won' || ph === 'in' && !S.fox) { move(S, dt); S.ev.length = 0; } }
      if (ph === 'won' && pt > 2.5) { to('next'); B.gone = 1; c.sfx.rustle(); }
      if (ph === 'next' && pt > .55) { no++; if (no < N) { const o = B; build(no); c.clear([o.G]); to('in'); } else { dusk(); return; } }
      /* 강아지, 양, 여우 */
      const d = S.dog; dog.x = d.x; dog.z = d.z; dog.a = d.a; dog.y = d.hop * .5; dog.moving = d.sp > .3; c.draw(dog, dt); dog.m.scale.multiplyScalar(.9); if (d.sp > 4 && Math.random() < dt * 9) c.spark({ k: 'leaf', x: d.x, y: .1, z: d.z, vx: rnd(-.7, .7), vy: rnd(.6, 1.3), vz: rnd(-.7, .7), g: -3, s: .1, l: .5, c: pick(['#8fce62', '#c6ec9c']) }); const far = hypot(d.tx - d.x, d.tz - d.z); R.at.visible = ph === 'play' && (!!held || far > .5) && far > .15; R.at.position.set(clamp(d.tx, -M.X, M.X), .07, clamp(d.tz, M.Z0 + .45, M.Z1)); R.at.scale.setScalar(1 + sin(T * 7) * .06);
      S.sheep.forEach((q, i) => {
        const a = A[i]; a.pop += dt; a.x = q.x; a.z = q.z; a.a = q.a; a.moving = q.sp > .2; a.tilt = q.eat > 0 ? .1 + sin(T * 7 + i) * .05 : 0; a.y = q.sp > 2 && q.pen < 0 ? abs(sin(T * 9 + i * 1.3)) * .06 : 0; if (q.pen >= 0 && q.sp < .1) { c.turn(q, 0, dt * 4); if (ph === 'won' && !(a.hop > 0) && Math.random() < dt * 1.8) c.jump(a); }
        if (q.eat > 0 && Math.random() < dt * 2) c.spark({ k: 'leaf', x: q.x + sin(q.a) * .4, y: .35, z: q.z + cos(q.a) * .4, vx: rnd(-.5, .5), vy: 1, g: -3, s: .09, l: .6, c: '#7cc65a' }); if (abs(a.md - q.mud) > .01) { a.md = ease(a.md, q.mud, 7, dt); a.m.userData.coat?.tint(new THREE.Color('#ffffff').lerp(new THREE.Color('#d8bd94'), a.md)); } else if (a.md && !a.dyed) { a.dyed = 1; a.m.userData.coat?.tint('#d8bd94'); }
        c.draw(a, dt); const u = clamp(a.pop / .35, 0, 1); a.m.scale.multiplyScalar(a.s * max(.01, B.gone && no >= N - 1 ? 1 : B.gone ? max(.01, 1 - pt * 2.2) : u < 1 ? u * (1 + sin(u * PI) * .3) : 1));
      });
      if (B.fox) { const f = S.fox, a = B.fox; a.x = f.x; a.z = f.z; if (f.st === 'out' && !f.sp) c.turn(a, 0, dt * 5); else a.a = f.a; f.a = a.a; c.draw(a, dt); a.m.scale.multiplyScalar(.82 * (B.gone ? max(.01, 1 - pt * 2.2) : min(1, .01 + pt * (ph === 'in' ? 1.4 : 9)))); }
    },
    view(l, e) {
      const w = SCR.w < SCR.h ? 1 : .82; if (night) { const n = night, t = tall0, r = area(), q = ph === 'sleep' || ph === 'end' ? fitN('s', [[n.bx - 2.6, 0, n.bz + 1], [n.bx + 2.4, 0, n.bz + 1], [n.bx, 3.2, n.bz - 1.5]], .36, r) : fitN('n', t ? [[-3.5, 0, 3.9], [3.5, 0, 3.9], [0, 6, n.hz - 4.6]] : [[-4.4, 0, 2.7], [5.6, 0, 2.7], [0, 5.4, n.hz - 3.4]], t ? .56 : .36, r); l.set(...q.l); e.set(...q.e); return; }
      if (ph === 'in' && !no && pt < 2.6) { const k = 5.6 * w, x = pal.x, z = pal.z; l.set(x, .85, z); e.set(x - Math.sign(x) * .8, .85 + sin(.4) * k, z + cos(.4) * k); return; }
      const q = fit('f', [...flat4(W + .3, D + .3), [-W * .3, 1.7, -D / 2 - .7], [W * .3, 1.7, -D / 2 - .7]], tallNow() ? 1.03 : .94, area(), side()); l.set(...q.l); e.set(...q.e); if (ph === 'won') { const p = B.M.pens.reduce((s, q) => s + q.x, 0) / B.M.pens.length, k = .3; l.lerp(V.set(p, 0, Z0), k); e.lerp(V.set(p + sin(side()) * 8 * w, 11 * w, Z0 + cos(side()) * 8 * w), k); }
    },
    bot(dt) { auto -= dt; if (ph === 'night') { const a = A[night.i]; if (a && (a.st === 'huh' || a.st === 'go' && abs(a.x - night.X[a.k] + 1.12) < .12)) hopNow(); return {}; } if (ph !== 'play' || auto > 0) return {}; auto = .08; const d = drive(S); if (d) { S.dog.tx = d.x; S.dog.tz = d.z; idle = 0; seen = 1; if (d.bark) woof(); } return {}; },
    dispose() { ghost.remove(); c.clear([F.g, B.G, dog.m, pal.m, ...A.map(a => a.m), ...(night ? [night.G, night.D.mesh] : []), R.at, ...R.bark]); },
  };
}
