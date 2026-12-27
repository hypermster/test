// 요술 크레파스: 손가락으로 그린 것이 진짜가 된다. 다리, 공, 배, 방방이, 구름을 그려서 친구를 집까지 데려다준다.
import { THREE, Clay, SHAPES, mesh, rnd, pick, clamp, mix, ease, RAIN, shout, ride, own, once, race, tallNow, seeded, tr } from './kit.js';
import { makeSim, tidy, lengthOf, read, write, DT, WOOD, JELLY, CLOUD, INKLEN, FH } from './doodle.js';
import { book, more } from './pages.js';
import { HUES, JAM, SKYB, INK, THEMES, backdrop, ground, garden, pond, doodle, alive, crayon, PART, wetSpot, sheet, eraser, PAINT } from './easel.js';
import { houseGeo } from '../models.js';
const STAR = SHAPES.star, S = Math.sin, PI = Math.PI, V3 = THREE.Vector3, KIDS = ['rabbit', 'fox', 'hedgehog', 'puppy', 'hamster', 'penguin', 'sheep', 'squirrel', 'cat', 'bear'], CX = 4.3;

export default function start(c) {
  // F = 끝없는 그림책, tape = 다시 보기(적어 둔 그림). 같은 번호면 언제나 같은 그림책이 나온다
  const film = c.show && read(c.show.rec), tape = c.show ? film?.pages || [[]] : null, F = c.end && !tape, L = film ? film.m : F ? +(c.from?.rec?.[0] || 0) : c.lv - 1, S0 = film?.from || 0, h = c.hero, seed = c.end ? c.seed : Math.random() * 1e9 | 0, R = seeded(seed), pages = book(R, L), kid = R.pick(KIDS), $ = id => document.getElementById(id);
  const pageAt = i => { while (pages.length <= i) pages.push(more(seeded(seed + pages.length * 131), pages.length, pages.slice(-2).map(p => p.k))); return pages[i]; }, N = tape ? S0 + tape.length : F ? 1e9 : pages.length, looks = L ? [...THEMES].map(t => [R.r(0, 1), t]).sort((a, b) => a[0] - b[0]).map(q => q[1]) : [THEMES[0], THEMES[4], THEMES[2], THEMES[1], THEMES[3]];
  c.look({ ...c.stages[0], light: { hemi: ['#ffffff', '#e8dcc8', 1.95], sun: ['#fffaf0', 1.75], at: [-5, 13, 11] } }); c.sky(looks[0].fog, 60, 160); c.fall(null); c.life(1e5); INK.uFront.value = INK.uWipe.value = -99; INK.uDab.value.forEach(v => v.set(0, 0, 0));
  document.body.classList.add('incray'); const K = c.end ? 3 : L + 1, el = (cls, html = '', tag = 'div') => { const d = document.createElement(tag); d.className = cls; d.innerHTML = html; c.ui.append(d); return d; }, NAME = ['뚝딱', '통통', '둥둥'], TIP = ['그리면 진짜가 되는 뚝딱 크레파스!', '밟으면 튀어 오르는 통통 크레파스!', '하늘에 둥둥 뜨는 구름 크레파스!'];
  const tools = el('tools crays n' + (K + 2), Array.from({ length: K }, (_, k) => `<button data-k="${k}" aria-label="${tr(NAME[k])}"><i class="cray c${k}"><b></b></i><small>${tr(NAME[k])}</small></button>`).join('') + `<button data-k="rub" aria-label="${tr('지우개')}"><i class="rub"></i><small>${tr('지우개')}</small></button><button data-k="new" aria-label="${tr('다시')}"><i>${c.icon('turn')}</i><small>${tr('다시')}</small></button>`), T3 = Object.fromEntries([...tools.children].map(b => [b.dataset.k, b])), ask = c.tag('<b>?</b>'), say = c.tag(''); say.classList.add('psst'); say.hidden = ask.hidden = true; ask.classList.add('ask');
  tools.addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (!b || done) return; e.preventDefault(); const k = b.dataset.k; k === 'rub' ? rub() : k === 'new' ? again() : use(+k); });

  // 긴 낱말은 단추 너비에 맞춰 조금 작게
  let fitW = 0; const fit = () => { fitW = innerWidth + innerHeight * 7; for (const b of tools.children) { const s = b.lastChild; s.style.cssText = ''; const w = b.clientWidth - 8, k = s.scrollWidth, z = parseFloat(getComputedStyle(s).fontSize) * w / k; if (k > w) s.style.cssText = z < 9.5 ? 'display:none' : `font-size:${z}px`; } };

  /* ---------- 요술 크레파스와 주인공 ---------- */
  const crays = [0, 1, 2].map(k => { const g = crayon(k); g.visible = k === 0; return g; }), broom = new THREE.Group(); crays.forEach(g => broom.add(g)); c.g.add(broom); broom.rotation.order = 'ZYX'; const fly = { x: 12, y: 8, z: 2, tilt: .3, w: 0 };
  const dots = own(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 7), new THREE.MeshLambertMaterial(), 240)), O = new THREE.Object3D(), Q = new THREE.Color(); dots.frustumCulled = false; dots.count = 0; dots.renderOrder = 5; c.g.add(dots);
  const ghost = own(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, depthTest: false }), 90)); ghost.frustumCulled = false; ghost.count = 0; ghost.renderOrder = 8; c.g.add(ghost);
  const bub = own(new THREE.Mesh(new THREE.SphereGeometry(.98, 24, 16), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.2);float s=pow(max(0.,dot(normalize(n),normalize(vec3(-.5,.7,.6)))),40.);gl_FragColor=vec4(mix(vec3(.75,.92,1.),vec3(1.,.8,.95),n.y*.5+.5)+s,.12+f*.75+s);}' }))); bub.visible = false; bub.renderOrder = 6; c.g.add(bub);
  const turnS = sheet(c.g), star = own(new THREE.Mesh(new Clay().add(STAR, '#ffd24a', [0, 0, 0], 1).add('mini', '#3a2a33', [-.22, .04, .24], [.075, .11, .05]).add('mini', '#3a2a33', [.22, .04, .24], [.075, .11, .05]).add('smile', '#a0503a', [0, -.12, .23], [.13, .1, .1], [0, 0, PI]).build(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#7a4a00', emissiveIntensity: .5 }))); star.castShadow = true; c.g.add(star);
  const pal = c.animal(kid, 0, 0); pal.a = PI / 2; const zzz = c.tag('Zzz'); zzz.classList.add('zzz'); zzz.hidden = true;

  const boss = F ? eraser() : null; if (boss) { c.g.add(boss.g); boss.x = -3.4; boss.g.visible = false; } const tick = F ? race(c) : null, shots = []; tools.hidden = !!tape;
  let at = -1, pg = null, sim = null, G = null, parts = [], live = new Map(), wets = [], th = null, bearA = null, pen = null, kind = 0, hueN = 0, acc = 0, stuck = 0, calm = 0, swap = -1, next = 0, done = 0, got = 0, best = 0, t = 0, dab = 0, lastX = 0, hop = 0, helped = 0, taught = {}, drew = 0, goal = null, cleared = 0; const REC = [];

  /* ---------- 한 쪽 펼치기 ---------- */
  function close() { if (!G) return; G.traverse(o => o.userData.free?.()); if (bearA) { c.clear([bearA.m]); bearA = null; } c.clear([G]); G = null; live.clear(); parts = []; wets = []; zzz.hidden = true; }
  function open(i, keep = false) {
    if (!keep) { close(); at = i; pg = pageAt(i); th = looks[i % looks.length]; G = new THREE.Group(); c.g.add(G); const D = { g: G, G3: c.G3 }, r = seeded(seed + i * 97); G.add(new THREE.Group()); backdrop(G, th, r); for (const P of pg.land) G.add(ground(P, th)); garden(D, pg, th, r); if (pg.water) G.add(pond(pg.water)); wets = (pg.wet || []).map(w => wetSpot(G, w)); c.sky(th.fog, 60, 160); INK.uDab.value.forEach(v => v.set(0, 0, 0)); INK.uFront.value = -3; if (boss) { boss.x = -3.4 - Math.max(0, 1.2 - i * .2); boss.v = 5.6 / Math.max(12, 36 - i * 1.5); boss.on = 0; } }
    else { for (const v of live.values()) c.clear([v.g]); live.clear(); for (const o of G.userData.parts || []) c.clear([o]); if (bearA) { c.clear([bearA.m]); bearA = null; } zzz.hidden = true; }
    sim = makeSim(pg); REC[at] = []; const box = new THREE.Group(); G.add(box); G.userData.parts = [box]; parts = [];
    for (const q of sim.props) { if (q.k === 'bell') q.roof = pg.land.length > 1; if (PART[q.k]) parts.push(PART[q.k](box, q, sim)); if (q.k === 'bear') { bearA = c.animal('bear', q.x + .25, -.05); bearA.a = -.35; bearA.big = 1.62; bearA.m.userData.live.off = true; for (const e of ['eyeL', 'eyeR']) if (bearA.m.bones?.[e]) bearA.m.bones[e].scale.y = .1; } }
    star.visible = !!sim.star; stuck = calm = acc = helped = 0; best = sim.F.x; goal = null; ghost.count = 0; pen = null; dots.count = 0; ink(); Object.assign(pal, { x: sim.F.x, y: sim.F.y, z: 0, a: PI / 2 }); lastX = sim.F.x;
    for (let k = 0; k < K; k++) T3[k].classList.toggle('none', !(full(k) > 0)); if (!(full(kind) > 0)) use(0); T3.new.classList.remove('good');
  }
  function again() { if (swap >= 0 || !sim || !REC[at].length && sim.t < 4) { c.sfx.click(); return; } c.sfx.rustle(); if (REC[at].got) got--; open(at, true); say.hidden = ask.hidden = true; }
  function use(k) { if (pg && !(full(k) > 0)) return; kind = k; c.sfx.note([72, 76, 79][k], .2); crays.forEach((g, i) => { g.visible = i === k; }); if (sim) ink(); if (!taught['k' + k] && k) { taught['k' + k] = 1; if (!tape) c.hint(tr(TIP[k]), 3.5); } }
  function rub(o = sim?.things.filter(q => !q.gone).at(-1)) { if (!o || !sim || swap >= 0) { c.sfx.no(); return; } REC[at].push([sim.n, -1, o.id]); wipe(o); }
  function wipe(o) { const v = live.get(o.id); sim.erase(o); if (v) { c.burst(o.x, o.y, .5, 9, 'puff', [v.hue, '#ffffff'], 1.6, .2); c.clear([v.g]); live.delete(o.id); } c.sfx.puff(); ink(); }
  const full = k => pg?.ink?.[k] ?? INKLEN[k], left = k => sim ? Math.max(0, sim.free(k) - (pen && pen.kind === k ? pen.len : 0)) : 1;
  function ink() { for (let k = 0; k < K; k++) { const f = full(k), v = f ? left(k) / f : 0; T3[k].classList.toggle('on', k === kind); T3[k].classList.toggle('dry', v < .06); T3[k].firstChild.style.setProperty('--k', v.toFixed(3)); } T3[0].firstChild.style.setProperty('--c', HUES[hueN % 6]); }
  const hueOf = k => k === JELLY ? JAM : k === CLOUD ? SKYB : HUES[hueN % 6];

  /* ---------- 그리기 ---------- */
  const _v = new V3(), under = (x, y) => { _v.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(c.cam).sub(c.cam.position); const k = -c.cam.position.z / _v.z; return [c.cam.position.x + _v.x * k, c.cam.position.y + _v.y * k]; };
  const wetAt = (x, y) => (pg.wet || []).findIndex(w => Math.hypot(w[0] - x, w[1] - y) < w[2]), room = (x, y) => !sim.inside(x, y) && !sim.inside(x + .15, y) && !sim.inside(x - .15, y) && !sim.inside(x, y + .15) && !sim.inside(x, y - .15);
  function put(x, y) {
    const P = pen.P, a = P.at(-1); if (pen.dry) return; if (y > 7.6 || x < -6 || x > pg.w + 6) return;
    if (!a) { if (wetAt(x, y) >= 0) { soak(wetAt(x, y)); return; } if (room(x, y) && sim.clear([x, y], [x, y])) { P.push([x, y]); spot(); } return; }
    let d = Math.hypot(x - a[0], y - a[1]); if (d < .07) return; const n = Math.ceil(d / .09), w = []; for (let i = 1; i <= n; i++) { const q = [mix(a[0], x, i / n), mix(a[1], y, i / n)], z = wetAt(...q); if (z >= 0) { soak(z); break; } if (!room(...q)) break; w.push(q); } if (!w.length || !sim.clear(a, w.at(-1))) return;
    for (const q of w) { const s = Math.hypot(q[0] - P.at(-1)[0], q[1] - P.at(-1)[1]); if (pen.len + s > sim.free(pen.kind) + 1e-6) { pen.dry = true; c.sfx.squeak(); fly.w = 1; T3[pen.kind].classList.add('hit'); setTimeout(() => T3[pen?.kind ?? 0]?.classList.remove('hit'), 300); if (!taught.dry) { taught.dry = 1; c.hint(tr('그린 것을 톡 누르면 지워지고, 크레파스가 다시 길어져요!'), 4); } break; } pen.len += s; P.push(q); spot(); } ink();
  }
  function soak(i) { wets[i].material.uniforms.uHit.value = 1; if (!pen.wet) { pen.wet = 1; c.sfx.wet?.(); if (!taught.wet) { taught.wet = 1; c.hint(tr('젖은 종이에는 그릴 수 없어요.'), 3); } } }
  function spot() { const i = pen.P.length - 1; if (i >= 240) return; const [x, y] = pen.P[i]; O.position.set(x, y, 0); O.rotation.set(0, 0, 0); O.scale.set(.15, .15, .34); O.updateMatrix(); dots.setMatrixAt(i, O.matrix); dots.setColorAt(i, Q.set(hueOf(pen.kind))); dots.count = i + 1; dots.instanceMatrix.needsUpdate = true; if (dots.instanceColor) dots.instanceColor.needsUpdate = true; if (i % 3 === 0) c.sfx.soft(64 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(10, i / 6 | 0)], .06); if (i % 4 === 0) c.spark({ x, y, z: .5, vy: rnd(.4, 1.2), vx: rnd(-.8, .8), g: 2, s: .07, l: .5, c: hueOf(pen.kind) }); }
  function born(o) { const hue = hueOf(o.kind), v = doodle(o, hue); v.hue = hue; G.add(v.g); live.set(o.id, v); alive(v, 0); if (o.kind === WOOD) hueN++; const d = INK.uDab.value[dab++ % 8]; d.set(o.x, o.y, .1); d.to = Math.min(3, 1 + (o.size || .5)); c.sfx.friend(clamp(Math.round(o.len), 0, 8)); c.burst(o.x, o.y, .6, 8, 'star', [hue, '#fff3a8', '#ffffff'], 2.6, .13); ink(); drew++; stuck = 0; calm = Math.min(calm, 6); goal = null; ghost.count = 0; }
  function finishPen() { const p = pen; pen = null; dots.count = 0; if (!p || p.P.length < 2 || !sim) { ink(); return; } const T = tidy(p.P); if (!T) { ink(); return; } add(T, p.kind); }
  function add(T, k) { REC[at].push([sim.n, k, T]); born(sim.make(T, k)); }

  /* ---------- 한 걸음마다 ---------- */
  function events() {
    for (const e of sim.ev.splice(0)) {
      if (e.k === 'star') { got++; REC[at].got = 1; star.visible = false; if (!tape) c.star(5); c.sfx.twinkle(); if (boss) { boss.back = 2.6; } c.burst(e.x, e.y, .4, 16, 'star', RAIN, 4, .18); shout(c, tr(boss?.on ? '지우개 대장이 뒤로 물러나요!' : '별 스티커!')); }
      if (e.k === 'click') { c.sfx.knock(2); c.after(.1, () => c.sfx.bloom()); c.burst(e.q.x, e.q.y + .3, .4, 8, 'star', ['#ff8f8a', '#ffd24a'], 2.4, .12); }
      if (e.k === 'ring') { c.sfx.ring(); c.burst(e.q.x, e.q.y, .5, 10, 'star', ['#ffd24a', '#fff3a8'], 3, .13); }
      if (e.k === 'awake' && bearA) { bearA.m.userData.live.off = false; bearA.up = 1; c.jump(bearA); c.sfx.cheer(); }
      if (e.k === 'boing') { c.sfx.boing(); const v = live.get(e.o.id); if (v) v.w = 1; c.burst(e.x, e.y, .4, 6, 'heart', ['#ff9fc4', '#ffffff'], 2, .12); }
      if (e.k === 'splash') { c.sfx.wet?.(); c.burst(e.x, (pg.water?.y ?? -1) + .1, .4, 14, 'puff', ['#bfe6ff', '#ffffff'], 3, .2); }
      if (e.k === 'plop') c.burst(e.x, e.y + .1, .7, 6, 'puff', ['#bfe6ff', '#ffffff'], 1.8, .14);
      if (e.k === 'land') c.sfx.pop(); if (e.k === 'hop') { pal.sq = 1; c.sfx.soft(76, .08); }
      if (e.k === 'erase') { const v = live.get(e.o.id); if (v) { c.clear([v.g]); live.delete(e.o.id); ink(); } }
      if (e.k === 'done') { INK.uFront.value = Math.max(INK.uFront.value, 9); cleared++; if (!tape) c.star(3); if (!c.end) c.after(.12, snap); c.sfx.cheer(); c.burst(pg.w - .6, sim.F.y + 1.2, .4, 20, 'star', RAIN, 5, .18); pen = null; dots.count = 0; ink(); next = at + 1; c.after(.8, () => { swap = 0; c.sfx.rustle(); }); }
    }
  }
  const home = { on: false, L: [] };
  // 마지막 쪽: 집 앞에서 기다리는 가족
  function goHome() {
    INK.uWipe.value = -99; close(); at = N; pg = { land: [[[-14, -16], [23, -16], [23, 0], [-14, 0]]], w: 8.6, props: [] }; sim = null; th = looks[N % looks.length]; G = new THREE.Group(); c.g.add(G); const D = { g: G, G3: c.G3 }, r = seeded(seed + 999); backdrop(G, th, r); G.add(ground(pg.land[0], th)); garden(D, { ...pg, props: [{ x: 6.2 }, { x: 5 }, { x: 7.2 }] }, th, r); c.sky(th.fog, 60, 160); INK.uFront.value = -2; INK.uDab.value.forEach(v => v.set(0, 0, 0));
    const H = once(mesh(houseGeo('#fff3df', pick(['#ff8f7a', '#7fb8f0', '#b79af0'])), PAINT)); H.position.set(6.3, -.02, -.95); H.rotation.y = -.35; H.scale.setScalar(1.12); G.add(H); star.visible = false; home.on = true; home.t = 0; home.L = [[4.5, .15, .92], [5.35, .5, .62], [7.7, .35, .8]].map(([x, z, s]) => { const a = c.animal(kid, x, z); a.a = -PI / 2; a.big = s * 1.02; return a; }); Object.assign(pal, { x: -1.4, y: 0, z: .2, a: PI / 2 }); lastX = -1.4; ask.hidden = say.hidden = true; tools.hidden = true; c.num('');
  }
  function win() {
    if (done) return; done = 1; if (tape) { c.finish(1); return; } c.made = { rec: write({ m: L, from: 0, pages: REC.slice(0, N) }) }; c.madeSeed = seed; c.madeN = N; const n = got >= N - 1 ? 3 : got >= N / 2 ? 2 : 1;
    // 내가 그린 그림책 펼쳐 보기
    c.after(2, () => { const x = el('expo n' + shots.length, `<h3>${tr('내가 그린 그림책')}</h3><div></div>`), b = x.lastChild; shots.forEach((q, i) => { const f = document.createElement('figure'), m = new Image(); m.alt = ''; m.src = q.j; f.style.animationDelay = i * .3 + 's'; f.style.setProperty('--a', (i % 2 ? 1 : -1) * rnd(1.4, 4) + 'deg'); f.innerHTML = `<u>${c.icon('star', q.s ? 'on' : '')}</u><figcaption>${tr('{0}쪽 그림', i + 1)}</figcaption>`; f.prepend(m); b.append(f); c.after(i * .3, () => c.sfx.note([72, 76, 79, 84, 88][i], .3)); }); });
    ret.outro = 5 + N * .3; c.finish(n, got === N ? tr('별 스티커를 모두 모았어요!') : tr('별 스티커 {0}개를 모았어요. 다 모아 볼까요?', got)); }

  // 다 푼 쪽을 한 장 찍어 둔다
  function snap() { if (!sim) return; const q = c.photo([CX + .2, 3.4 + pg.end * .3, 11.5], [CX + .2, 2.3 + pg.end * .3, 0], 220, 165, 40); shots.push({ j: q.toDataURL('image/jpeg', .82), s: sim.star?.got }); }
  function lose() { if (done) return; done = 1; pen = null; dots.count = 0; tools.hidden = true; ask.hidden = say.hidden = true; const F = sim.F; c.sfx.no(); c.burst(F.x, F.y + .8, .5, 18, 'puff', ['#ffffff', '#ffd3e0'], 3, .3); c.mood(pal.m, true); boss.won = 1; shout(c, tr('쓱싹쓱싹!')); if (cleared) c.made = { rec: write({ m: L, from: 0, pages: REC.slice(0, cleared) }) }; ret.outro = 2.2; c.finish(cleared); }
  // 지우개 대장: 별 스티커를 모으면 물러나고, 친구가 물에 빠지면 잠깐 기다려 준다
  function chase(dt, T) {
    const B = boss, f = sim.F, go = swap < 0 && !sim.done && !done; if (go) { if (B.back > 0) { const d = Math.min(B.back, dt * 5); B.back -= d; B.x -= d; } else if (f.mode === 'bubble') B.x = Math.max(-3.4, B.x - dt * 4); else if (sim.t > 1.5) B.x += B.v * dt * (pen ? .5 : 1); if (B.x > -2.6 && !B.on) { B.on = 1; if (at < 2) { c.sfx.knock(0); c.hint(tr('지우개 대장이 쫓아와요! 어서 길을 그려 주세요!'), 3); } } if (B.x + .85 > f.x - .25) lose(); }
    B.g.visible = B.x > -5; const w = go || done; B.g.position.set(B.x + (B.won ? S(T * 9) * .12 : 0), Math.abs(S(T * 5)) * .12 * w + (at === N ? 0 : pg.start[1]), .1); B.g.rotation.set(0, .28, S(T * 10) * .07 * w - (B.back > 0 ? -.25 : .05)); B.e.scale.y = T % 3.1 < .13 ? .12 : 1; INK.uWipe.value = B.x - .1; if (go && Math.random() < dt * 14) c.spark({ x: B.x + rnd(-.6, .6), y: pg.start[1] + rnd(0, .6), z: .8, vx: rnd(-1.4, .4), vy: rnd(.5, 2), g: 7, s: rnd(.05, .1), l: .7, c: pick(['#ff9db8', '#ffffff', '#ffc9d8']) });
  }
  let cm = 0; // 도움말은 주인공 얼굴을 가리지 않게 바로 아래에 띄운다
  const idle = () => ret.spot || (tallNow() ? [5.9, 8.1] : [9.3, 3.9 + (sim ? Math.max(0, pg.end - 1.4) * .5 : 0)]);
  const ret = {
    tall: 50, wide: 40, camK: 5, outro: 3.4, st: { get sim() { return sim; }, get pg() { return pg; }, get at() { return at; }, get got() { return got; }, REC, pages, kid, use, rub, again, open, add, get kind() { return kind; }, goHome, get done() { return done; }, get swap() { return swap; }, boss, shots, get cleared() { return cleared; } },
    down(x, y, id) { if (pen || done || !sim || swap >= 0 || sim.done || tape) return; const [wx, wy] = under(x, y); pen = { id, P: [], kind, len: 0, x0: wx, y0: wy, t: 0, sx: x, sy: y, far: 0, hit: sim.at(wx, wy, .16) }; put(wx, wy); },
    drag(x, y, id) { if (pen?.id !== id) return; pen.far = Math.max(pen.far, Math.hypot(x - pen.sx, y - pen.sy)); const [wx, wy] = under(x, y); pen.x = wx; pen.y = wy; if (pen.far > 7) put(wx, wy); },
    up(id) { if (!pen || id !== undefined && pen.id !== id) return; if (pen.far <= 9 && pen.t < .5) { const o = pen.hit; pen = null; dots.count = 0; ink(); if (o && sim.things.includes(o)) rub(o); return; } finishPen(); },
    key(k) { const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(k); if (n >= 0 && n < K) use(n); if (k === 'KeyZ' || k === 'Backspace') rub(); if (k === 'KeyR') again(); },
    peek() { return `${at + 1}/${N > 1e8 ? '∞' : N} ${pg?.k} x${sim?.F.x.toFixed(1)} ${sim?.F.mode} ${sim?.F.why} 별${got}`; },
    step(dt, T) {
      t += dt; if (fitW !== innerWidth + innerHeight * 7) fit(); if ((cm -= dt) < 0) { cm = .4; document.body.style.setProperty('--cm', (tallNow() ? Math.round(c.project(5.9, 7.3, 1)[1] / 6) * 6 : 0) + 'px'); } if (pen) pen.t += dt; if (sim && !home.on) {
        // 그리는 동안에는 세상이 천천히 움직인다
        acc += dt * (swap >= 0 && swap < 1.2 ? 0 : done ? .3 : tape ? 1.5 : pen && pen.P.length > 1 ? .12 : 1); let n = 0; while (acc >= DT && n++ < 5) { acc -= DT; if (tape) for (const q of tape[at - S0] || []) if (q[0] === sim.n) q[1] < 0 ? (o => o && wipe(o))(sim.things.find(o => o.id === q[2])) : q[2].len < sim.free(q[1]) + 1.5 && born(sim.make(q[2], q[1])); if (!sim.done || swap < 0) sim.step(); events(); } if (acc > DT * 5) acc = 0;
        const F = sim.F, was = pal.y; pal.x = F.x; pal.y = F.y; pal.z = 0; c.turn(pal, F.mode === 'back' ? -PI / 2 + .3 : F.mode === 'stop' || F.mode === 'ride' ? .55 : F.mode === 'bubble' ? T * 2 : PI / 2 - .12, dt * 7); if (F.mode === 'jump') pal.tilt = clamp(-F.vy * .03, -.25, .25); else pal.tilt = ease(pal.tilt || 0, 0, 10, dt); INK.uFront.value = Math.max(INK.uFront.value, F.x + 1.1 + (sim.done ? 20 : 0));
        bub.visible = F.mode === 'bubble'; if (bub.visible) { bub.position.set(F.x, F.y + .62, 0); bub.scale.set(1 + S(T * 5) * .04, 1 - S(T * 5) * .04, 1); }
        for (const p of parts) p(dt, T); for (const v of live.values()) alive(v, dt); if (sim.star) { star.position.set(sim.star.x, sim.star.y + S(T * 2.2) * .06, 0); star.rotation.set(0, S(T * 1.5) * .5, S(T * 1.1) * .1); star.scale.setScalar(.36 + S(T * 4) * .015); }
        if (bearA) { const q = sim.props.find(p => p.k === 'bear'), b = bearA; if (q.wake && sim.t - q.wake > .4 && !b.up) { b.m.userData.live.off = false; } if (b.up) { b.z = ease(b.z, -1.05, 2.4, dt); c.turn(b, .1, dt * 4); if (b.hop <= 0 && Math.random() < dt * .5) c.jump(b); } c.draw(b, dt); const br = b.up ? 0 : S(T * 1.6) * .03; b.m.scale.multiplyScalar(b.big); b.m.scale.y *= 1 + br; if (!b.up) { b.m.rotation.set(-.12, b.a, .32, 'YXZ'); } zzz.hidden = true; if (!q.wake) c.put(zzz, q.x + .75 + S(T) * .06, 2.05 + S(T * 1.6) * .08, 0); }
        // 막혔을 때: 물음표 → 말 → 점선으로 살짝 보여 주기
        const lifted = F.foot?.u?.thing?.kind === CLOUD && F.foot.u.thing.v > .1, stop = F.mode === 'stop' && !sim.done && swap < 0 && !tape && !done && !lifted; if (stop && !pen) stuck += dt; if (F.x > best + .6) { best = F.x; calm = stuck = 0; } calm += pen ? 0 : dt; c.put(ask, F.x, F.y + 1.72, 0, stop && stuck < [2.5, 5, 7][L]); const talk = stop && stuck >= [2.5, 5, 7][L]; if (talk) { if (say.for !== at) { say.for = at; say.innerHTML = tr(pg.say); } const p = c.project(F.x, F.y + 1.75, 0), w = say.offsetWidth / 2 + 8; say.hidden = false; say.style.transform = `translate(${clamp(p[0], w, innerWidth - w).toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`; } else say.hidden = true;
        if (stop && calm > [13, 22, 26][L] && !goal) { goal = show(); helped = 1; } if (goal) trace(T);
        for (const w of wets) w.material.uniforms.uHit.value = ease(w.material.uniforms.uHit.value, pen?.wet ? .5 : 0, 5, dt); for (const d of INK.uDab.value) if (d.z > 0 && d.to) d.z = ease(d.z, d.to, 3, dt); if (tick) tick(cleared); else c.num(tape ? '' : `<span class="stk">${Array.from({ length: N }, (_, i) => c.icon('star', REC[i]?.got ? 'on' : i === at ? 'now' : '')).join('')}</span>`); if (boss) chase(dt, T); c.draw(pal, dt);
      }
      if (home.on) {
        home.t += dt; const go = home.t > .9 ? Math.min(3.45, pal.x + dt * 2.5) : pal.x; pal.x = go; INK.uFront.value = Math.max(INK.uFront.value, pal.x + 1.2 + Math.max(0, home.t - 2.4) * 5); if (home.t > 2.9 && !home.hug) { home.hug = 1; c.sfx.bloom(); win(); } for (const a of [pal, ...home.L]) { if (home.hug && a.hop <= 0 && Math.random() < dt * 2) { c.jump(a); if (Math.random() < .5) c.burst(a.x, 1.5, .4, 3, 'heart', ['#ff8fb0', '#ffc4d8'], 2, .16); } c.turn(a, home.hug ? .35 * (a.x > 4 ? -1 : 1) : a === pal ? PI / 2 : -PI / 2 + .5, dt * 6); c.draw(a, dt); if (a.big) a.m.scale.multiplyScalar(a.big); } for (const d of INK.uDab.value) if (d.z > 0) d.z = ease(d.z, 3, 2, dt);
      }
      // 책장 넘기기
      if (swap >= 0) { const w = swap; swap += dt * 1.55; if (w < 1 && swap >= 1) { swap = 1; next >= N ? goHome() : open(next); if (next < N && next) c.sfx.soft(79, .2); } turnS.visible = swap < 2; turnS.material.uniforms.k.value = swap < 1 ? swap * swap * (3 - 2 * swap) : 1 + (swap - 1) ** 2 * (3 - 2 * (swap - 1)); turnS.material.uniforms.a.value = c.cam.aspect; if (swap >= 2) { swap = -1; turnS.visible = false; if (sim) { acc = 0; if (at === 0 && !tape) c.hint(tr('손가락으로 슥슥 그려 보세요!'), 4); } } }
      // 주인공과 크레파스
      const [ix, iy] = home.on ? tallNow() ? [3, 6.2] : [3.4, 3.9] : idle(), on = pen && pen.P.length, [px, py] = on ? pen.P.at(-1) : [ix + S(T * .9) * .25, iy + S(T * 1.7) * .16]; fly.w = Math.max(0, fly.w - dt * 2.2); fly.x = ease(fly.x, px, on ? 24 : 3.4, dt); fly.y = ease(fly.y, py, on ? 24 : 3.4, dt); fly.z = ease(fly.z, on ? .5 : 1.2, 7, dt); fly.tilt = ease(fly.tilt, on ? .72 + S(T * 26) * .05 : .22 + S(T * 1.3) * .05, 9, dt); broom.position.set(fly.x + S(fly.w * 40) * fly.w * .15, fly.y, fly.z); broom.rotation.set(0, -.28, fly.tilt); broom.scale.setScalar(.62);
      _v.set(2.45, .3, 0).applyEuler(broom.rotation).multiplyScalar(.62).add(broom.position); h.x = _v.x; h.y = _v.y - .28; h.z = _v.z; h.a = on ? -1 : home.on ? .5 : -.75; if (home.hug) h.cheer = 1;
    },
    view(l, e, tall, asp) { const f = Math.tan(c.cam.fov * PI / 360), hw = 4.75, CX = tall ? 4.3 : asp > 1.5 ? 3.75 : 3.5, d = Math.max(hw / (f * asp), (tall ? 4.6 : 4.35) / f), hh = f * d, cy = tall ? hh * .3 : 2.75, p = pal ? (clamp(pal.x, 0, 8.6) - CX) * .1 : 0; l.set(CX, cy, 0); e.set(CX + p, cy + (tall ? 1.6 : 1.1), d); },
    pose(m) { m.g.scale.setScalar(.74); ride(m, .15, h.cheer > 0); if (h.cheer <= 0) { m.b.armL.rotation.set(-1.15, 0, -.1); m.b.armR.rotation.set(-1.15, 0, .1); } },
    // 시험용: 푸는 법대로 손가락을 움직여 그린다
    bot(dt) { if (!sim || swap >= 0 || sim.done || tape) return {}; const B = bot; if (B.sim !== sim) { B.sim = sim; B.i = 0; B.t = 0; B.w = window.__late || .5; B.path = null; } if (B.path) { const q = B.path.shift(); if (!q) { ret.up(9); B.path = null; B.w = 1.2; } else { const p = c.project(q[0], q[1], 0); B.first ? ret.down(p[0], p[1], 9) : ret.drag(p[0], p[1], 9); B.first = false; } return {}; } if ((B.w -= dt) > 0) return {}; const s = pg.sol[B.i]; if (s) { B.i++; use(s[0]); const P = s[1], L = lengthOf(P), n = Math.max(4, Math.ceil(L / .3)); B.path = []; let k = 1, a = 0; for (let i = 0; i <= n; i++) { const w = L * i / n; while (k < P.length - 1 && a + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]) < w) { a += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); k++; } const l = Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]) || 1, u = Math.min(1, (w - a) / l); B.path.push([mix(P[k - 1][0], P[k][0], u), mix(P[k - 1][1], P[k][1], u)]); } B.first = true; } else if ((B.t = (B.t || 0) + dt) > 14) { B.t = 0; again(); B.sim = null; } return {}; },
    dispose() { close(); document.body.classList.remove('incray'); INK.uFront.value = INK.uWipe.value = -99; if (h.m) h.m.g.scale.setScalar(1.2); },
  }; const bot = ret.bot;
  // 점선으로 보여 주기: 푸는 법 하나를 천천히 그려 보인다
  function show() { const s = pg.sol.find((q, i) => i >= sim.things.length) || pg.sol[0]; return { k: s[0], P: s[1], t: 0, L: lengthOf(s[1]) }; }
  function trace(T) { goal.t += 1 / 60; const n = Math.min(90, Math.ceil(goal.L / .2)), P = goal.P; let k = 1, a = 0; ghost.material.color.set([HUES[hueN % 6], JAM, SKYB][goal.k]).lerp(Q.set('#ffffff'), .25); for (let i = 0; i < n; i++) { const w = goal.L * i / (n - 1); while (k < P.length - 1 && a + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]) < w) { a += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); k++; } const l = Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]) || 1, u = Math.min(1, (w - a) / l), run = (goal.t * .5 - i / n) % 1.4; O.position.set(mix(P[k - 1][0], P[k][0], u), mix(P[k - 1][1], P[k][1], u), .3); O.scale.setScalar(run > 0 ? .055 + .05 * Math.exp(-run * 6) : .035); O.rotation.set(0, 0, 0); O.updateMatrix(); ghost.setMatrixAt(i, O.matrix); } ghost.count = n; ghost.instanceMatrix.needsUpdate = true; for (let j = 0; j < K; j++) T3[j].classList.toggle('good', j === goal.k && kind !== j); }
  open(S0); swap = 1; turnS.visible = true; if (L && !c.end) c.after(1.2, () => use(L)); return ret;
}
