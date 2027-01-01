// 「빙글빙글 도자기 공방」: 도는 흙을 손가락으로 밀고 당겨 모양을 빚고, 유약을 칠하고, 가마 불을 맞춰 구운 다음 친구에게 선물한다. 내가 만든 그릇은 공방 선반과 우리 마당에 진짜로 놓인다
import { SCR } from '../size.js';
import * as THREE from '../vendor/three.module.min.js';
import { MAT } from '../models.js';
import { tr } from '../lang.js';
import { music } from '../sound.js';
import { rnd, clamp, mix, pick } from '../quest/kit.js';
import { layered } from './art.js';
import { festKit } from './festkit.js';
import { GLAZE, PARTS, STAMPS, SIZES, NR, CLAY, DRYC, at, enc, Lump, Skin, glazeMat, potGeo, potMesh, sizeOf, pots, keepPot, SHINE } from '../pottery.js';
import { SHAPES3, wishOf, alike, score, start as lumpOf, push, stretch, smooth, freeze, fillR, band, around, HIGH } from './potrule.js';
import { WH, KI, ST, RACK, yardGeo, wareGeo, benchGeo, discGeo, doorGeo, emberGeo, puffGeo, brushGeo, dotGeo, arrowGeo } from './potart.js';
import { reach, standing } from './hand.js';
import { grow } from '../friends.js';
/* 눈이 쌓이지 않는 살림살이 */ const DRY = new THREE.MeshLambertMaterial({ vertexColors: true });
const { sin, cos, hypot, atan2, min, max, abs, PI, random, floor, round, exp } = Math, TAU = PI * 2, ease = u => u * u * (3 - 2 * u);
const PALS = ['rabbit', 'bear', 'cat', 'puppy', 'hamster', 'duck', 'sheep', 'penguin', 'fox', 'hedgehog', 'seal', 'squirrel', 'deer', 'turtle', 'unicorn'], HEAD = { rabbit: 1.75, bear: 1.5, penguin: 1.6, sheep: 1.55, duck: 1.45, hamster: 1.45, cat: 1.5, fox: 1.5, puppy: 1.4, hedgehog: 1.15, seal: 1.35, squirrel: 1.5, deer: 1.7, turtle: 1.15, unicorn: 1.75 };
export const KINDS = ['컵과 그릇', '꽃병', '재미난 단지'];
const DECK = .11, STEP = .27, BACK = .68, TURN = 2.6, TOPV = 1 - 24 / 256, INKS = 5200, BAKE = 11.5;
const WANT = ['그림처럼 생긴 {0}, 만들어 줄래?', '이런 {0}, 꼭 갖고 싶었어!', '내 방에 놓을 {0}! 부탁해!'], WOW = ['빙글빙글, 신기해!', '우아, 모양이 나온다!', '손이 요술 같아!'], THANKS = ['우아! 내 마음에 쏙 들어!', '세상에 하나뿐인 선물이야!', '매일매일 쓸 거야, 고마워!'], NEAT = ['조금 다르지만 더 재미있어!', '네가 만들어 줘서 좋아!'];
/* 고르는 화면에 보이는 그릇 셋 */
const SAMPLE = [{ h: 50, r: fillR(SHAPES3[0][0][2]), p: 3, c: 1, s: [band(0, .5, 2)], g: 2 }, { h: 84, r: fillR(SHAPES3[1][0][2]), p: 0, c: 6, s: [around(1, 0, .36, 6, 2)], g: 2 }, { h: 90, r: fillR(SHAPES3[2][0][2]), p: 2, c: 2, s: [band(9, .16, 1), around(3, 1, .42, 7, 2), band(9, .66, 1)], g: 2 }];

export function makePot(c) {
  const { S, hero, sfx, burst, hint, icon, jump, turn, project } = c, fits = {}, M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), COL = new THREE.Color(), RAY = new THREE.Raycaster(), P2 = new THREE.Vector2(), HOT = new THREE.Color('#ff5a1e');
  const sample = (o, a = -.35) => { const m = potMesh(o, 256, 40); m.rotation.set(.16, a, 0); return m; };
  const kit = festKit(c, { key: 'pot', title: '빙글빙글 도자기 공방', how: '도는 흙을 손가락으로 밀고 당겨서 그릇을 빚어요!', fields: KINDS, pics: SAMPLE.map((o, i) => ['o', 'pot' + i, 0, () => sample(o)]), next: '{0}번 더 구우면 선물 「{1}」!', lock: '앞의 그릇을 구우면 열려요!', on: () => false, real: '', gift: '도자기를 {0}번 구웠어요! 선물 「{1}」, 꾸미기에서 놓아 보세요.', pay: [26, 36, 48] });
  let X = 0, Z = 0, W = null, G = null, O = {}, B = {}, yard = null, st = 'off', t = 0, T = 0, lv = 0, free = false, cam = null, camT = '', shot = '', shake = 0, tipped = {}, past = [], rack = [], shown = '';
  /* 흙 */ let q = null, lump = null, skin = null, mat = null, hold = null, spin = 0, turnV = 0, turnTo = null, wob = 0, same = null, best = 0, lit = 0, tick = 0, peek = 0, idle = 0;
  /* 꾸미기 */ let o = null, pot = null, rise = 0, tool = 0, size = 1, ink = 1, undo = [], done = null, lastUV = null, near = null;
  /* 굽기 */ let heat = 0, hv = 0, want = .3, inb = 0, total = 0, doorA = 0, out = 0;
  /* 친구 */ let A = null, wish = null;
  const hush = () => c.$('msg').classList.add('off'); const tall = () => SCR.w < SCR.h, $b = s => kit.box?.querySelector(s), alive = () => st !== 'off' && st !== 'wait', show = (s, html) => { const e = $b(s); if (!e) return e; e.hidden = !html; if (html && html !== true) e.innerHTML = html; return e; }, go1 = (s, hop) => { const e = $b('.pgo'); if (!e) return; e.hidden = !s; if (s) e.textContent = tr(s); e.classList.toggle('hop', !!hop); }, note = (a, b, cl) => kit.note(a ? `<b>${a}</b>${b ? `<span>${b}</span>` : ''}` : '', cl), soon = (s, f) => { const k = st; setTimeout(() => { if (st === k) f(); }, s * 1000); }, say = (s, l = 2.2) => A && kit.talk(A, s, l);
  const to = (s, f) => { const k = st; c.flash(() => { if (st !== k && st !== 'line') return; f?.(); st = s; t = 0; cam = null; c.snapCam(); }); };

  /* ---------- 늘 서 있는 공방 ---------- */
  function start() {
    st = 'off'; [X, Z] = c.at.pot; W = c.world(); const put = (g, m, far, x = 0, y = 0, z = 0) => { const e = far ? layered(new THREE.Mesh(g, m), far) : new THREE.Mesh(g, m); e.castShadow = e.receiveShadow = m === MAT.soft || m === MAT.food; e.position.set(X + x, y, Z + z); W.add(e); return e; };
    yard = put(yardGeo(), MAT.soft, .12); B = { ware: put(wareGeo(), MAT.food, .12), bench: put(benchGeo(), MAT.food, .13), disc: put(discGeo(), MAT.food, 0, WH.x, WH.y, WH.z), door: put(doorGeo(), MAT.soft, 0, KI.x - .5, .22, KI.z + .98), ember: put(emberGeo(), new THREE.MeshBasicMaterial({ vertexColors: true }), 0, KI.x, .22, KI.z + .93) }; B.ember.userData.own = true; rack = []; shown = '';
    const w = WH.x; for (const [x, z, r] of [[w, WH.z, .82], [w - 1.5, -2.2, .7], [w - .5, -2.3, .7], [w + .5, -2.3, .7], [w + 1.5, -2.2, .7], [KI.x, KI.z, 1.2], [KI.x - .5, KI.z + .6, .8], [KI.x + .5, KI.z + .6, .8], [-3.72, .55, .75], [w - 2, -1.1, .5], [w - 2, -.3, .5], [ST.x, ST.z, .5]]) c.hard.push({ x: X + x, z: Z + z, r });
    c.place({ id: 'pot', x: X, z: Z + 2.5, r: 2.3, y: 3.2, tx: X + w, tz: Z - .8, h: 4.3, name: '도자기 공방', label: '도자기 빚기', icon: 'heart', run: card });
  }
  /* 선반에는 내가 구운 그릇이 여덟 개까지 놓인다 */
  function fillRack() { const L = pots(S).slice(0, RACK.length), id = JSON.stringify(L); if (id === shown) return; shown = id; for (const m of rack) { m.removeFromParent(); m.userData.pot.dispose(); } rack = L.map((p, i) => { const m = potMesh(p, 256, 28), z = sizeOf(p), s = min(.62, .56 / z.h, .78 / (z.l + z.r)); m.scale.setScalar(s); m.position.set(X + RACK[i][0], RACK[i][1], Z + RACK[i][2]); m.rotation.y = -.3 + (i * .37 % .6); W.add(m); return m; }); }
  function card() { if (st !== 'off') return; kit.card(k => go(k), () => `<button class="pfree" data-k="free"><img alt="" src="${c.thumb('d', 'd_pwheel')}"><span>${tr('마음대로 빚기')}</span></button>`, k => { if (k !== 'free') return false; go(0, true); return false; }); }

  /* ---------- 시작과 끝 ---------- */
  const mesh = (g, m = DRY, on = true) => { const e = new THREE.Mesh(g, m); e.castShadow = e.receiveShadow = m === DRY; e.frustumCulled = false; e.visible = on; G.add(e); return e; };
  async function go(level, mine = false) {
    if (st !== 'off') return; c.stopWalk(); st = 'wait'; t = 0; lv = level; free = mine; const w = W = c.world(); document.body.classList.add('inderby', 'insoup', 'inpot'); const day = c.bday?.(); let N = PALS.filter(k => k !== past[0] && k !== day); if (S.mate && N.includes(S.mate) && (free || random() < .35)) N = [S.mate]; const who = pick(N); past = [who]; await c.need([who]); if (c.world() !== w || st !== 'wait') return;
    shot = ''; shake = 0; tipped = {}; cam = null; camT = ''; q = lumpOf(); spin = 0; turnV = TURN; wob = 0; hold = null; best = lit = idle = 0; rise = 0; tool = 0; size = 1; ink = 1; undo = []; done = null; lastUV = null; heat = hv = inb = total = doorA = out = 0; want = .3; o = null; pot = null; wish = free ? null : wishOf(lv, kit.D.past || []); if (wish) { kit.D.past = [wish.name, ...(kit.D.past || [])].slice(0, 4); }
    G = new THREE.Group(); W.add(G); lump = new Lump(); skin = new Skin(512); skin.mud(); mat = glazeMat(skin.tex); mat.userData.gl.set(.3, .055, .1); O = { lump: mesh(lump.g, mat), brush: mesh(brushGeo(), DRY, false), puff: mesh(puffGeo(), DRY, false), arrow: mesh(arrowGeo(), new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, depthTest: false }), false) }; O.lump.castShadow = O.lump.receiveShadow = true; O.arrow.renderOrder = 9;
    O.dots = new THREE.InstancedMesh(dotGeo(), new THREE.MeshBasicMaterial({ transparent: true, opacity: .92, depthTest: false }), 72); O.dots.frustumCulled = false; O.dots.renderOrder = 8; O.dots.visible = false; O.dots.setColorAt(0, COL.set('#fff')); G.add(O.dots);
    const b = c.addAnimal(who, X + WH.x + 1.04, Z - 1.15); b.a = -.35; b.y = DECK; A = { who, b, tag: kit.tag(), say: 0 };
    hero.x = X + WH.x; hero.z = Z + WH.z - BACK; hero.a = 0; hero.y = STEP; hero.sp = 0; kit.away([who], X, Z, 8); kit.bare(X, Z, tall() ? 4 : 7, 20); kit.ui('dawnui potui', `<div class="lpad" data-pad></div><div class="pcard" hidden></div><div class="ptray" hidden></div><div class="pfire" hidden><i class="pz"></i><i class="pm">${icon('star')}</i></div><button class="btn pgo" hidden></button>`, leave);
    const pad = $b('[data-pad]'); pad.onpointerdown = e => { e.preventDefault(); down(e); try { pad.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } }; pad.onpointermove = e => { if (hold?.id === e.pointerId) { hold.x = e.clientX; hold.y = e.clientY; } }; pad.onpointerup = pad.onpointercancel = e => { if (hold?.id === e.pointerId) lift(); }; $b('.pgo').onclick = next; $b('.pcard').onclick = e => { sfx.pop(); if (st === 'shape') peek = 2.6; else e.currentTarget.classList.toggle('big'); }; $b('.ptray').onclick = tray;
    music('cozy', true); st = 'in'; t = 0; c.save(); c.lit(); c.snapCam(); if (wish) { wishCard(); say(tr(pick(WANT), tr(wish.name)), 3.2); sfx.friend(3); note(tr(wish.name), tr('그림과 닮게 빚어 봐요!')); } else note(tr('마음대로 빚기'), tr('어떤 그릇이든 좋아요!'));
  }
  function wishCard() { const k = JSON.stringify(wish.o); show('.pcard', `<img class="who" alt="" src="${c.thumb('a', A.who)}"><img class="wpot" alt="${tr(wish.name)}" src="${c.thumb('o', 'w' + k, 0, () => sample(wish.o))}"><div><small>${tr('닮은 만큼')}</small><span class="pgau"><b></b>${[40, 64, 86].map(v => `<i style="left:${v}%">${icon('star')}</i>`).join('')}</span></div>`); }
  function gauge(v) { const e = $b('.pgau b'); if (!e) return; e.style.width = (v * 100).toFixed(1) + '%'; $b('.pgau').querySelectorAll('i').forEach((i, k) => i.classList.toggle('on', v * 100 >= [40, 64, 86][k])); }
  function clean() {
    if (A) { A.b.trk?.stop?.(); A.tag.remove(); A.b.m.removeFromParent(); c.free(A.b.m); } A = null; if (G) { O.dots.dispose(); O.dots.material.dispose(); O.arrow.material.dispose(); G.removeFromParent(); } lump?.g.dispose(); pot?.geometry.dispose(); mat?.dispose(); skin?.dispose(); G = lump = skin = mat = pot = hold = null; O = {}; kit.shut(); kit.bare(); document.body.classList.remove('inderby', 'insoup', 'inpot'); hero.y = 0; hero.cheer = 0; hero.sp = 0; if (B.door) { B.door.rotation.y = 0; }
  }
  function leave() { clean(); st = 'off'; kit.recall(); hero.x = X; hero.z = Z + 2.6; hero.a = 0; music(-1); c.tune(); c.lit(); c.snapCam(); }
  function stop() { if (st !== 'off') { clean(); kit.lose(); } for (const m of rack) m.userData.pot.dispose(); rack = []; shown = ''; kit.forget(); st = 'off'; yard = null; B = {}; }

  /* ---------- 손가락 ---------- */
  /* 물레 한가운데에 세운 판에서 본 자리: [옆으로, 높이] */
  function spot(x, y) { P2.set(x / SCR.w * 2 - 1, 1 - y / SCR.h * 2); RAY.setFromCamera(P2, c.cam); const { origin: e, direction: d } = RAY.ray, k = (Z + WH.z - e.z) / d.z; return [e.x + d.x * k - X - WH.x, e.y + d.y * k - WH.y]; }
  /* 그릇의 겉을 짚었나: 그림 자리 [u, v] */
  function onPot(x, y) { if (!pot) return null; P2.set(x / SCR.w * 2 - 1, 1 - y / SCR.h * 2); RAY.setFromCamera(P2, c.cam); const h = RAY.intersectObject(pot)[0]; if (!h?.uv || h.uv.y > TOPV + .004) return null; near = h.point; return [(h.uv.x % 1 + 1) % 1, min(1, h.uv.y / TOPV)]; }
  function down(e) {
    idle = 0; if (t > .4) hush(); if (hold) return; const h = hold = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, n: 0 };
    if (st === 'shape') { const [x, y] = spot(h.x, h.y), top = at(q.r, 1); if (abs(x) > .95 || y < -.22 || y > q.h + .5) { hold = null; return; } h.s = x < 0 ? -1 : 1; h.rim = y > q.h - .085 && abs(x) < top + .2 || y > q.h; h.dy = q.h - y; h.dx = clamp((h.rim ? top : at(q.r, clamp(y / q.h, 0, 1))) - abs(x), -.34, .34); note(''); }
    if (st === 'paint' && tool > 0) { h.a0 = spin; h.tap = 1; turnTo = null; } if (st === 'show' || st === 'part') h.a0 = spin;
  }
  function lift() {
    const h = hold; hold = null; if (!h) return; if (st === 'paint') { if (tool > 0 && h.tap && hypot(h.x - h.x0, h.y - h.y0) < 12) stamp(h.x, h.y); if (h.n) undo.push(h.n); lastUV = null; done = null; }
  }

  /* ---------- 하나: 흙을 열고 빚기 ---------- */
  function stepOpen(dt) {
    if (hold) { const [x, y] = spot(hold.x, hold.y); if (abs(x) < .75 && y > -.2 && y < 1.1) { q.op = min(1, q.op + dt / 1.25); for (let i = 9; i < NR; i++) { const w = (i - 8) / 7; q.r[i] += (mix(q.r[i], .29, w) - q.r[i]) * min(1, dt * 2.4); } wob = min(1, wob + dt * .8); if ((tick -= dt) < 0) { tick = .2; sfx.bubble(); burst(X + WH.x, WH.y + q.h, Z + WH.z, 2, 'drop', [CLAY, '#f0d3bd'], 1.3, .05); } } }
    if (q.op >= 1) { st = 'shape'; t = 0; sfx.win(); hold = null; note(''); hint(tr('옆을 안쪽으로 밀면 홀쭉, 바깥으로 끌면 통통! 맨 위를 끌면 키가 커져요.'), 7); if (wish) O.dots.visible = true; if (random() < .8) soon(1.2, () => say(tr(pick(WOW)))); }
  }
  function stepShape(dt) {
    if (hold) { const h = hold, [x, y] = spot(h.x, h.y), far = h.s * x + h.dx; let v; if (h.rim) v = stretch(q, y + h.dy, hypot(h.x - h.x0) > 9 || h.w ? (h.w = 1, far) : null, dt, wish) + .02; else v = push(q, clamp(y, 0, q.h), far, dt, wish); wob = min(1, wob + v * dt * 1.4); h.v = v; if (v > .06 && (tick -= dt) < 0) { tick = .16; sfx.soft(50 + floor(clamp(y, 0, 1) * 14), .07); burst(X + WH.x + h.s * at(q.r, clamp(y / q.h, 0, 1)), WH.y + clamp(y, 0, q.h), Z + WH.z + .1, 1, 'drop', [CLAY, '#f0d3bd'], 1.2, .045); } } else smooth(q, dt * .4);
    if (!wish) { if (t > 3) go1('다 빚었어요!'); return; } same = alike(q.r, q.h, wish); gauge(same.k); const k = same.k >= .86 ? 3 : same.k >= .64 ? 2 : same.k >= .4 ? 1 : 0; if (k > best) { best = k; sfx.note(72 + k * 4, .4); burst(X + WH.x, WH.y + q.h + .25, Z + WH.z, 8, 'star', ['#ffe48a', '#fff'], 2.2, .12); if (k > 1) say(tr(pick(['똑같아지고 있어!', '그거야, 그거!', '거의 다 됐다!'])), 1.6); } if (t > 2.5) go1('다 빚었어요!', same.k >= .86); idle += dt; if (lv === 2 && t > 4 && !tipped.peek) { tipped.peek = 1; hint(tr('길잡이 점이 안 보이면 그림을 눌러요!'), 4); }
  }
  /* 친구가 바라는 모양을 따라 빛나는 점. 맞으면 금빛 */
  function dots(dt) {
    const on = O.dots.visible = st === 'shape' && !!wish; O.arrow.visible = false; if (!on) return; const R = wish.o.r, H = wish.o.h / 100, hide = lv === 2 && t > 4 && peek <= 0 ? clamp(1 - (t - 4), 0, 1) : 1; peek = max(0, peek - dt); O.dots.material.opacity = .92 * hide; if (hide <= 0) { O.dots.visible = false; return; } let n = 0, g = 0; const put = (x, y, z, ok) => { const s = ok ? 1.25 + .15 * sin(T * 6 + n) : 1; O.dots.setMatrixAt(n, M4.compose(V3.set(X + WH.x + x, WH.y + y, Z + WH.z + z), Q0, S3.setScalar(s))); O.dots.setColorAt(n++, COL.set(ok ? '#ffc62e' : '#ffffff')); g += ok; };
    for (let i = 0; i < 26; i++) { const u = .03 + i / 25 * .95, r = at(R, u) / 100, ok = abs(at(q.r, min(1, u * H / q.h)) - r) < .026 && u * H < q.h + .03; put(r, u * H, 0, ok); put(-r, u * H, 0, ok); } const r1 = R[NR - 1] / 100, ok = abs(q.h - H) < .03 && abs(at(q.r, 1) - r1) < .035; for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * TAU; put(cos(a) * r1, H, sin(a) * r1, ok); } O.dots.instanceMatrix.needsUpdate = O.dots.instanceColor.needsUpdate = true; if (g > lit + 3) { lit = g; if (hold) sfx.soft(76 + floor(g / 9), .12); } else if (g < lit) lit = g;
    /* 한참 헤매면 가장 다른 곳을 화살로 알려 준다 */
    if (!hold && same && t > 3 && same.k < .9) { const m = O.arrow, p = .05 * sin(T * 6); m.visible = true; if (abs(same.dh) > .07 && abs(same.dh) > abs(same.big) * .9) { const s = same.dh < 0 ? 1 : -1; m.position.set(X + WH.x, WH.y + q.h + .12 + p * s, Z + WH.z); m.rotation.set(0, 0, s * PI / 2); } else { const y = same.u * q.h, r = at(q.r, same.u), s = same.big < 0 ? 1 : -1; m.position.set(X + WH.x + r + .16 + p * s, WH.y + y, Z + WH.z); m.rotation.set(0, 0, s > 0 ? 0 : PI); } }
  }

  /* ---------- 둘: 붙이기 ---------- */
  function partGo() {
    o = freeze(q); O.dots.visible = O.arrow.visible = false; O.lump.visible = false; skin.cv.width = 512; skin.mud(DRYC); mat.userData.gl.set(.72, .03, .05); setPot(0); st = 'part'; t = 0; turnV = .7; go1(''); note(tr('무엇을 붙일까요?')); soon(3, () => note('')); sfx.cheer(); if (A) A.say = 0;
    show('.ptray', `<div class="pgrid">${PARTS.map((s, i) => `<button data-a="${i}" class="${i ? '' : 'on'}"><img alt="" src="${clayPic(i)}"><span>${tr(s)}</span></button>`).join('')}</div>`); go1('좋아요!'); $b('.pcard').classList.add('mini');
  }
  /* 붙인 모습 그림: 내 그릇 그대로 작은 사진 여덟 장 */
  const clayPic = i => { const p = { ...o, p: i, c: 3, s: [], g: 0 }; return c.thumb('o', 'pp' + JSON.stringify([p.h, p.r, i]), 0, () => sample(p, i === 7 ? -.5 : -.25)); };
  function setPot(p) { o.p = p; pot?.geometry.dispose(); const g = potGeo(o, 56); if (pot) pot.geometry = g; else { pot = mesh(g, mat); pot.castShadow = pot.receiveShadow = true; } }

  /* ---------- 셋: 유약과 그림 ---------- */
  function dipGo() { st = 'dip'; t = 0; turnV = .9; go1(''); hold = null; note(tr('유약 통에 퐁당!'), tr('바탕 빛깔을 골라요.')); show('.ptray', `<div class="pcols big">${GLAZE.map(([s, h], i) => `<button data-c="${i}" aria-label="${tr(s)}" style="--c:${h}"></button>`).join('')}</div>`); }
  function dip(i) { if (rise > 0 && rise < 1) return; o.c = i; rise = .001; done = null; sfx.wet(); note(''); if (st === 'dip') { st = 'dipping'; t = 0; show('.ptray', ''); } }
  function paintGo(late) { st = 'paint'; t = 0; tool = 0; turnV = TURN; ink = wish && wish.w.c !== o.c ? (wish.w.c + 3) % 10 === o.c ? (wish.w.c + 1) % 10 : (wish.w.c + 3) % 10 : o.c === 0 ? 1 : 0; tools(); go1('가마로 가요!'); soon(late, () => { if (!o.s.length) note(tr('붓을 대 보세요!'), tr('돌아가는 그릇에 대면 줄이 그어져요.')); }); soon(late + 3.4, () => note('')); }
  const STAMP = { dot: '<circle cx="12" cy="12" r="7"/>', heart: '', star: '', flower: '', paw: '', smile: '<circle cx="7" cy="10" r="2.100"/><circle cx="17" cy="10" r="2.100"/><path d="M8 15q4 4 8 0" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>' };
  function tools() {
    const sv = k => STAMP[k] ? `<svg viewBox="0 0 24 24" fill="currentColor">${STAMP[k]}</svg>` : icon(k); show('.ptray', `<div class="ptool"><button data-t="0" class="${tool ? '' : 'on'}" aria-label="${tr('붓')}"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.500 2.500c-5 2-9 6-11 9.500l2.800 2.800c3.500-2 7.500-6 9.500-11zM8.300 13.300c-2.300.2-3.300 1.700-3.500 3.700-.1 1.400-.9 2.300-2.300 2.700 3.300 2 8.300 1.400 8.800-3.400z"/></svg></button>${STAMPS.map((k, i) => `<button data-t="${i + 1}" class="${tool === i + 1 ? 'on' : ''}">${sv(k)}</button>`).join('')}</div><div class="pcols">${GLAZE.map(([s, h], i) => `<button data-c="${i}" aria-label="${tr(s)}" class="${i === ink ? 'on' : ''}" style="--c:${h}"></button>`).join('')}</div><div class="pext">${SIZES.map((_, i) => `<button data-s="${i}" class="${size === i ? 'on' : ''}"><i style="--z:${[9, 15, 23][i]}px"></i></button>`).join('')}<button data-u="1" class="pun" aria-label="${tr('되돌리기')}">${icon('turn')}</button></div>`);
  }
  function tray(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; idle = 0;
    if (d.a !== undefined && st === 'part') { note(''); setPot(+d.a); sfx.pop(); sfx.note(67 + d.a * 2, .2); burst(X + WH.x, WH.y + sizeOf(o).h, Z + WH.z + .2, 7, 'star', ['#ffe48a', '#fff'], 2, .1); $b('.ptray').querySelectorAll('button').forEach(k => k.classList.toggle('on', k === b)); wob = 1; if (wish && +d.a === wish.o.p) say(tr('맞아, 그거야!'), 1.6); return; }
    if (d.c !== undefined) { if (st === 'dip') return dip(+d.c); if (st === 'paint') { ink = +d.c; sfx.pop(); tools(); } return; } if (st !== 'paint') return; sfx.pop(); if (d.t !== undefined) { tool = +d.t; note(''); if (tool && !tipped.stamp) { tipped.stamp = 1; hint(tr('톡톡 누르면 도장이 한 바퀴 찍혀요. 옆으로 끌면 그릇이 돌아가요!'), 4); } tools(); } if (d.s !== undefined) { size = +d.s; tools(); } if (d.u) { const n = undo.pop(); if (!n) { sfx.no(); return; } o.s.splice(-n, n); skin.paint(o); sfx.drip(); }
  }
  const ink0 = () => o.s.reduce((a, s) => a + s.length, 0);
  function full() { if (ink0() < INKS && o.s.length < 90) return false; if (!tipped.full) { tipped.full = 1; hint(tr('그림이 가득 찼어요! 이제 구워 볼까요?'), 3); } return true; }
  /* 붓: 돌아가는 그릇에 대고 있으면 저절로 줄이 된다 */
  function brush(dt) {
    const uv = onPot(hold.x, hold.y); if (!uv) { lastUV = null; return; } hold.hit = 1; if (full()) return; const cell = (round(uv[0] * 30) % 30) + ',' + round(uv[1] * 45) + ',' + ink + ',' + size; done ??= new Set(); let s = o.s[o.s.length - 1]; const fresh = !hold.n || !lastUV || lastUV.c !== ink || lastUV.s !== size || lastUV.gap || s.length > 3600, a = enc(uv[0] * 90 % 90) + enc(uv[1] * 89);
    if (done.has(cell) && lastUV && abs(lastUV.v - uv[1]) < .012) { lastUV = { u: uv[0], v: uv[1], c: ink, s: size, gap: 1, last: a }; return; }
    if (!fresh && s.slice(-2) === a) return; const from = fresh ? 3 : max(3, s.length - 2); if (fresh) { o.s.push('0' + ink + size + (lastUV?.gap ? lastUV.last : '') + a); hold.n++; } else o.s[o.s.length - 1] += a; done.add(cell); lastUV = { u: uv[0], v: uv[1], c: ink, s: size }; skin.stroke(o.s[o.s.length - 1], from); skin.tex.needsUpdate = true; if ((tick -= dt) < 0) { tick = .24; sfx.soft(72 + floor(uv[1] * 12), .05); }
  }
  function stamp(x, y) { const uv = onPot(x, y); if (!uv || full()) return; o.s.push('' + tool + ink + size + enc(uv[0] * 90 % 90) + enc(uv[1] * 89)); undo.push(1); skin.stroke(o.s[o.s.length - 1]); skin.tex.needsUpdate = true; sfx.pop(); sfx.note(74 + tool * 2, .25); wob = .5; turnTo = spin + TAU / [9, 7, 5][size]; burst(near.x, near.y, near.z + .05, 5, 'star', [GLAZE[ink][1], '#fff'], 1.6, .08); }

  /* ---------- 넷: 가마 ---------- */
  function kilnGo() { go1(''); hold = null; note(''); show('.ptray', ''); show('.pcard', ''); to('load', () => { O.brush.visible = false; turnV = 0; hero.x = X + KI.x - 1.62; hero.z = Z + KI.z + 1.5; hero.a = 1.9; hero.y = 0; A.b.x = X + KI.x + 1.35; A.b.z = Z + KI.z + 1.5; A.b.y = 0; A.b.a = -.5; O.puff.visible = true; skin.paint(o); mat.userData.gl.set(.62, .03, 0); }); }
  function stepFire(dt) {
    const b = [.27, .25, .22][lv] * (free ? 1.1 : 1), f = t / BAKE, goal = f < .3 ? mix(.2, .36, f / .3) : f < .62 ? mix(.36, .6, ease((f - .3) / .32)) : mix(.6, .82, ease(min(1, (f - .62) / .25))); want = goal + sin(t * 1.3) * .03; const on = hold || c.input.fire; hv += ((on ? .5 : -.34) - hv) * min(1, dt * 5); heat = clamp(heat + hv * dt, 0, 1); const ok = abs(heat - want) < b / 2; if (t > 1.6) { total += dt; if (ok) inb += dt; }
    const z = $b('.pz'), m = $b('.pm'); if (z) { z.style.bottom = ((want - b / 2) * 100).toFixed(1) + '%'; z.style.height = (b * 100).toFixed(1) + '%'; m.style.bottom = (heat * 100).toFixed(1) + '%'; m.parentNode.classList.toggle('ok', ok); }
    if ((tick -= dt) < 0) { tick = on ? .26 : .5; if (on) sfx.puff(); burst(X + KI.x + .34, 2.74, Z + KI.z - .42, 2, 'puff', [ok ? '#fffaf0' : '#d9d2dc'], .6, .075, { g: -1.1, l: 1.5 }); if (ok) burst(X + KI.x + rnd(-.3, .3), .5, Z + KI.z + 1.05, 2, 'star', ['#ffb347', '#ffe48a'], 1.4, .07); }
    if (!tipped.fire && t > 1) { tipped.fire = 1; hint(tr('꾹 누르면 불이 세지고, 떼면 약해져요. 불꽃을 반짝이는 칸에 맞춰요!'), 6); } if (t > 4 && ok && random() < dt * .25) say(tr(pick(['따끈따끈해!', '불빛이 예쁘다!', '잘 구워져라!'])), 1.6); if (t > BAKE) { show('.pfire', ''); hold = null; st = 'rest'; t = 0; sfx.gong?.(3); O.puff.visible = false; note(tr('다 구워졌어요!')); }
  }
  const fireK = () => clamp(inb / max(1, total) * 1.18, 0, 1);

  /* ---------- 다섯: 문 열기와 선물 ---------- */
  function giveGo() {
    st = 'give'; t = 0; go1(''); hold = null; note(''); const r = wish ? score(o, wish, fireK()) : null; A.r = r; say(wish ? tr(pick(r.n3 > 1 ? THANKS : NEAT)) : tr(pick(['우아, 멋지다!', '나도 이런 거 갖고 싶어!', '세상에 하나뿐이야!'])), 3); jump(A.b); A.b.joy = 2; hero.cheer = 1.8; turnTo = round(spin / TAU) * TAU; sfx.cheer(); sfx.friend(5); burst(X + ST.x, ST.y + sizeOf(o).h + .3, Z + ST.z, 16, 'heart', ['#ff8fb0', '#ffd24a', '#fff'], 3.2, .18);
  }
  function finish() {
    st = 'card'; t = 0; A.tag.hidden = true; const r = A.r, box = S.box ??= {}; box.pots = keepPot(box.pots, { ...o, s: [...o.s] }); const n = c.nameOf(A.who); let sub = ''; const up = []; if (r) { const miss = [45, 12, 13, 15, 15].map((m, i) => m - r.L[i]), w = miss.indexOf(max(...miss)); sub = tr('모양이 {0}% 닮았어요!', round(40 + r.s * 60)) + ' ' + tr(r.n3 > 2 ? '똑같은 것을 공방 선반에도 놓았어요.' : ['다음엔 그림을 보면서 조금만 더 밀고 당겨 봐요.', '그림에 무엇이 붙어 있는지도 살펴봐요.', '유약 빛깔도 그림과 같게 골라 봐요.', '무늬도 그림과 같게 그려 봐요.', '다음엔 불꽃을 반짝이는 칸에 오래 맞춰 봐요.'][w]); for (const h of grow(S, A.who, r.n3 > 1 ? 2 : 1)) up.push([A.who, h]); } else sub = tr('공방 선반에 놓았어요. 마당에도 놓을 수 있어요!');
    kit.finish({ win: 1, n3: r ? r.n3 : 0, lv, plus: r ? round(r.n / 10) : 0, shot, tall: tall(), title: r ? [tr('조금 다르지만 좋아!'), tr('{0}에게 선물했어요!', n), tr('친구 마음에 쏙!')][r.n3 - 1] : tr('내 도자기 완성!'), sub }, k => c.friendGifts(up, () => { if (st !== 'card') return; const f = free; clean(); st = 'off'; if (k < 0) { st = 'x'; leave(); } else go(f ? 0 : k, f); }));
  }
  function next() {
    sfx.pop(); hush(); if (st === 'shape') { if (t < .5) return; hold = null; partGo(); } else if (st === 'part') dipGo(); else if (st === 'paint') kilnGo(); else if (st === 'show') giveGo();
  }

  /* ---------- 매 순간 ---------- */
  function step(dt, now) {
    T = now; if (!yard) return; const d = hypot(hero.x - X, hero.z - Z), close = d < 46 || alive(); if (d < 30 || alive()) fillRack(); for (const m of rack) m.visible = d < 30 || alive();
    B.ember.visible = close; if (close) { const h = /fire|load|rest/.test(st) ? heat : .12, e = .55 + h * .75 + .1 * sin(T * 9) * (.4 + h) + .25 * (c.dusk?.() || 0); B.ember.material.color.setRGB(e, e * (.62 + .5 * h), e * (.4 + .9 * h * h)); } if (!alive()) { if (close) B.disc.rotation.y = -T * .5; return; }
    t += dt; shake = max(0, shake - dt); wob = max(0, wob - dt * .8);
    if (st === 'in' && t > (wish ? 2.6 : 1.8)) { st = 'open'; t = 0; note(tr('흙을 꾹 눌러요!'), tr('가운데가 쏙 들어갈 때까지.')); } if (st === 'open') stepOpen(dt); else if (st === 'shape') stepShape(dt);
    if (st === 'dipping') { rise = min(1, rise + dt / .95); skin.paint(o, ease(rise)); if ((tick -= dt) < 0) { tick = .12; const y = rise * o.h / 100, r = at(o.r, rise) / 100, a = random() * PI; burst(X + WH.x + cos(a) * r, WH.y + y, Z + WH.z + sin(a) * r, 2, 'drop', [GLAZE[o.c][1], '#fff'], 1.5, .06); } mat.userData.gl.set(mix(.72, .2, rise), mix(.03, .06, rise), 0); if (rise >= 1) { sfx.win(); rise = 0; const like = wish && o.c === wish.o.c; if (like) say(tr('내가 좋아하는 빛깔이야!'), 1.7); paintGo(like ? 1.8 : 0); } }
    if (st === 'paint' && hold && tool === 0) brush(dt);
    if (st === 'load') { doorA = ease(clamp(t / .3, 0, 1)) * (1 - ease(clamp((t - 1.5) / .7, 0, 1))); if (t > 2.3) { st = 'fire'; t = 0; tick = 0; heat = .1; hv = 0; show('.pfire', true); sfx.whee?.(); } } if (st === 'fire') stepFire(dt); if (st === 'rest') { heat = max(.5, heat - dt * .2); if (t > 1.5) { const s = fireK(); o.g = s > .72 ? 2 : s > .4 ? 1 : 0; st = 'door'; t = 0; note(''); sfx.twinkle?.(); } }
    if (st === 'door') { doorA = ease(clamp(t / .8, 0, 1)); out = ease(clamp((t - .7) / 1.5, 0, 1)); if (t > 2.5) { st = 'cool'; t = 0; } } if (st === 'cool') { doorA = 1 - ease(clamp(t - .5, 0, 1)); heat = max(.1, heat - dt * .4); if ((tick -= dt) < 0 && t < 2.2) { tick = rnd(.1, .34); sfx.click(); sfx.soft(pick([88, 91, 95, 84]), .05); } if (t > 2.5) { st = 'show'; t = 0; spin = 0; turnV = .55; sfx.win(); sfx.cheer(); hero.cheer = 1.4; burst(X + ST.x, ST.y + .6, Z + ST.z + .3, 22, 'star', ['#ffe48a', '#fff', '#ffb9c8'], 3.4, .15); note(tr('짜잔!'), tr(['은은하게 빛나는 그릇이에요.', '반들반들 잘 구워졌어요!', '반짝반짝 보석 같아요!'][o.g]), 'win'); soon(2.4, () => note('')); go1(wish ? '선물하기' : '완성!', true); } }
    if (st === 'give') { if (t > 1.25 && !shot) { const v = tall(), [x, y] = project(X + ST.x, ST.y + .45, Z + ST.z), w = min(SCR.w, v ? SCR.w : SCR.h * 1.25); A.tag.hidden = true; shot = kit.snap(x, y, w, v ? 1.1 : .75); } if (t > 2.3) finish(); }
    /* 물레는 늘 돈다. 도장을 찍을 때는 멈추고, 끌면 손을 따라 돈다 */
    const held = hold && (st === 'paint' && tool > 0 || st === 'show' || st === 'part'), v = held ? 0 : st === 'paint' && tool > 0 ? 0 : turnV; if (held) { const dx = hold.x - hold.x0; if (abs(dx) > 10) hold.tap = 0; if (!hold.tap) { const s = hold.a0 + dx / max(60, SCR.w * .22); spin += (s - spin) * min(1, dt * 18); } } else if (turnTo !== null && (st === 'paint' && tool > 0 || /give|card/.test(st))) { spin += (turnTo - spin) * min(1, dt * 9); if (abs(turnTo - spin) < .01 && st === 'paint') turnTo = null; } else spin += v * dt; if (SHAPING.test(st)) spin += dt * 4.2;
    place(dt); dots(dt); stepPal(dt); glide(dt);
  }
  /* 그릇과 도구를 제자리에 */
  function place(dt) {
    const wx = sin(spin) * wob * .07, wz = cos(spin) * wob * .07; B.disc.rotation.y = /load|fire|rest|door|cool|show|give|card/.test(st) ? 0 : -spin; B.door.rotation.y = -doorA * 2;
    if (O.lump.visible) { lump.draw(q.r, q.h, q.op, wx, wz); O.lump.position.set(X + WH.x, WH.y, Z + WH.z); O.lump.rotation.y = -spin; } if (!pot) return; const P = pot.position, k = 1 + wob * .05 * sin(T * 30); pot.scale.set(1 / k, k, 1 / k); mat.emissive.set(0);
    if (/load|fire|rest/.test(st)) { const u = ease(clamp(t / .9, 0, 1)), s = min(1, .56 / sizeOf(o).h, .8 / (sizeOf(o).l + sizeOf(o).r)); pot.visible = st === 'load' && t < 2.2; pot.scale.setScalar(s); P.set(X + KI.x, .24, Z + KI.z + mix(1.9, .98, u)); pot.rotation.y = -.3; }
    else if (/door|cool|show|give|card/.test(st)) { const s0 = min(1, .56 / sizeOf(o).h, .8 / (sizeOf(o).l + sizeOf(o).r)), u = st === 'door' ? out : 1, hot = st === 'door' ? 1 : st === 'cool' ? 1 - ease(clamp(t / 2.4, 0, 1)) : 0; pot.visible = true; pot.scale.multiplyScalar(mix(s0, 1, u)); P.set(X + mix(KI.x, ST.x, u), mix(.24, ST.y, u) + sin(u * PI) * .5, Z + mix(KI.z + .98, ST.z, u)); pot.rotation.y = -.3 - (/show|give|card/.test(st) ? spin : 0); mat.color.setScalar(1 - hot * .82); mat.emissive.copy(HOT).multiplyScalar(hot * (1.05 + .1 * sin(T * 11))); const g = SHINE[o.g]; mat.userData.gl.set(mix(.5, g[0], 1 - hot), mix(.03, g[1], 1 - hot), 0); }
    else { P.set(X + WH.x, WH.y, Z + WH.z); pot.rotation.y = -spin; }
    const b = O.brush; b.visible = st === 'paint'; if (b.visible) { const on = hold && tool === 0 && hold.hit && near && lastUV; if (on) V3.set(near.x + .012, near.y - .01, near.z + .02); else V3.set(X + WH.x + max(...o.r) / 100 + .2, WH.y + .1 + .03 * sin(T * 2), Z + WH.z + .34); b.position.lerp(V3, b.userData.on ? min(1, dt * 16) : 1); b.userData.on = 1; b.rotation.set(-.35, 0, on ? -.75 : -.5); } const f = O.puff; if (f.visible) { const on = st === 'fire' && (hold || c.input.fire); f.userData.k = (f.userData.k ?? 1) + ((on ? .72 + .28 * sin(T * 13) : 1) - (f.userData.k ?? 1)) * min(1, dt * 16); f.position.set(X + KI.x - .46, .44, Z + KI.z + 1.16); f.rotation.set(0, PI + .32, .1); f.scale.set(f.userData.k, 1 + (1 - f.userData.k) * .35, 1); }
  }
  function stepPal(dt) {
    const b = A?.b; if (!b) return; b.moving = false; const near2 = /cool|show|give|card/.test(st), gx = near2 ? X + ST.x + 1.06 : 0, gz = Z + ST.z - .3; if (near2) { const dx = gx - b.x, dz = gz - b.z, e = hypot(dx, dz), v = min(e, dt * 2.6); if (e > .03) { b.x += dx / e * v; b.z += dz / e * v; b.moving = true; turn(b, atan2(dx, dz), dt * 9); } else turn(b, /give|card/.test(st) ? -.12 : -.55, dt * 7); } else if (/load|fire|rest|door/.test(st)) turn(b, -.75, dt * 5); else turn(b, -.42, dt * 5); if (!b.hop && random() < dt * (st === 'give' ? .8 : .05)) jump(b); const y = HEAD[A.who] + (b.y || 0) + .12; c.drawAnimal(b, dt); const wk = WORK.test(st), side = SCR.h < 460 ? 306 : 372; const gap = wk && !tall() && SCR.h < 460 && A.say > 0 ? roomFor(A.tag) : null; if (!gap && A.tag.style.maxWidth) A.tag.style.maxWidth = ''; kit.say(A, b.x + (wk && !tall() ? .35 : 0), wk && tall() ? max(y, 2.28) : y, b.z, dt, gap ? 8 : wk && tall() ? SCR.w > 600 ? 168 : 118 : 74, gap ? gap[1] : wk && !tall() ? SCR.w - side : where() === 'fire' ? barX() : SCR.w, gap && [(gap[0] + gap[1]) / 2, 0]);
  }
  /* 낮은 가로 화면: 말풍선을 얼굴 위가 아니라, 맨 위 그림 카드와 도구 상자(또는 닫기 단추) 사이 빈자리에 */
  const roomFor = d => { const e = $b('.pcard:not([hidden])'), q = $b('.round'), l = e ? e.getBoundingClientRect().right : 0, r = q ? q.getBoundingClientRect().left : SCR.w; if (r - l < 96) return null; d.style.maxWidth = Math.floor(r - l - 14) + 'px'; return [l, r]; };
  /* 불 막대 왼쪽 끝: 말풍선이 그 뒤로 숨지 않게 */
  let barW = 0, barL = 0; function barX() { if (barW !== SCR.w) { const l = $b('.pfire')?.getBoundingClientRect().left || 0; if (l <= 0) return SCR.w - 84; barW = SCR.w; barL = l - 6; } return barL; }
  const WORK = /^(in|open|shape|part|dip|dipping|paint)$/, SHAPING = /^(in|open|shape)$/;
  function walkHero(dt) {
    const w = WORK.test(st), up = w ? STEP + max(0, (pot ? sizeOf(o).h + (o.p === 3 ? .16 : 0) : q.r.length && st !== 'in' ? q.h : .5) - .55) * .95 : 0; hero.y += (up - hero.y) * min(1, dt * 3); const p = w ? [WH.x, WH.z - BACK] : /door|cool|show|give|card/.test(st) ? [ST.x - .98, ST.z - .28] : [KI.x - 1.62, KI.z + 1.5], dx = X + p[0] - hero.x, dz = Z + p[1] - hero.z, e = hypot(dx, dz), v = min(e, dt * 3); if (e > .03) { hero.x += dx / e * v; hero.z += dz / e * v; hero.sp = 3; turn(hero, atan2(dx, dz), dt * 10); } else { hero.sp = 0; turn(hero, w ? 0 : /give|card/.test(st) ? .14 : /door|cool|show/.test(st) ? .6 : 1.75, dt * 8); }
  }

  /* ---------- 카메라 ---------- */
  const VIEW = {
    work: () => [[[WH.x - .86, .44, .55], [WH.x + .86, .44, .55], [WH.x - .5, 1.98, -.72], [WH.x + .5, 1.98, -.72]], .2],
    fire: () => [[[KI.x - 2.02, .05, 1.1], [KI.x + 1.86, .05, 1.1], [KI.x - 1.2, 2.6, -.9], [KI.x + 1, 2.6, -.9]], .15],
    show: () => [[[ST.x - 1.66, .05, 1.1], [ST.x + 1.56, .05, 1.1], [ST.x - 1.2, 2.0, .6], [ST.x + 1.2, 2.0, .6]], .15],
  };
  const where = () => /load|fire|rest/.test(st) || st === 'door' && t < .75 ? 'fire' : /door|cool|show|give|card/.test(st) ? 'show' : 'work';
  function rect(k) { const w = SCR.w, h = SCR.h, v = tall(), low = h < 460, wide = v && w > 600; if (v) return k === 'work' ? [8, wide ? 190 : max(132, h * .2), w - 8, h - (wide ? 320 : 236)] : k === 'fire' ? [10, h * .2, w - 74, h * .78] : [10, h * .22, w - 10, h - 130]; return k === 'work' ? [w * .24, low ? 16 : 60, w - (low ? 300 : 380), h - (low ? 8 : 30)] : k === 'fire' ? [w * .16, low ? 30 : 80, w * .84, h - (low ? 16 : 50)] : [w * .2, low ? 40 : 90, w * .8, h - (low ? 24 : 110)]; }
  /* 가까이에서 보는 자리라서, 바라보는 곳을 위아래로 옮겨 가며 맞춘다 */
  function fit(k, pts, a, r) {
    const id = [k, SCR.w, SCR.h, c.cam.fov].join(); if (fits[k]?.id === id) return fits[k]; const f = Math.tan(c.cam.fov * PI / 360), asp = SCR.w / SCR.h, sa = sin(a), ca = cos(a), X0 = r[0] / SCR.w * 2 - 1, X1 = r[2] / SCR.w * 2 - 1, Y0 = 1 - r[3] / SCR.h * 2, Y1 = 1 - r[1] / SCR.h * 2; let d = 9, lx = WH.x, ly = 1;
    for (let n = 0; n < 60; n++) { let u0 = 9, u1 = -9, v0 = 9, v1 = -9; for (const [x, y, z] of pts) { const e = max(.3, d - (y - ly) * sa - z * ca), u = (x - lx) / (e * f * asp), v = ((y - ly) * ca - z * sa) / (e * f); u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v); } d = clamp(d * (1 + (max((u1 - u0) / (X1 - X0), (v1 - v0) / (Y1 - Y0)) - 1) * .5), 2.2, 24); lx += ((u0 + u1) - (X0 + X1)) / 2 * d * f * asp * .7; ly += ((v0 + v1) - (Y0 + Y1)) / 2 * d * f * .7; }
    return fits[k] = { id, l: [lx, ly, 0], e: [lx, ly + sa * d, ca * d] };
  }
  const goal = () => { const k = where(), [pts, a] = VIEW[k](); return fit(k, pts, a, rect(k)); };
  function glide(dt) { walkHero(dt); const f = goal(), k = where(); if (!cam) cam = { l: [...f.l], e: [...f.e] }; const r = min(1, dt * (k === camT ? 5 : 3)); camT = k; for (let i = 0; i < 3; i++) { cam.l[i] += (f.l[i] - cam.l[i]) * r; cam.e[i] += (f.e[i] - cam.e[i]) * r; } }
  function view(l, e) { if (!alive()) return false; if (!cam) { const f = goal(); cam = { l: [...f.l], e: [...f.e] }; } l.set(X + cam.l[0], cam.l[1], Z + cam.l[2]); e.set(X + cam.e[0], cam.e[1], Z + cam.e[2]); return true; }

  return {
    start, stop, step, view, card, go, tap() { }, near: () => null, press: () => [], get busy() { return st !== 'off'; }, get clear() { return alive(); }, mow: () => alive() ? [{ x: X + ST.x - .98, z: Z + ST.z - .28 }, { x: X + ST.x + 1.06, z: Z + ST.z - .3 }, { x: X + ST.x, z: Z + ST.z + .5 }] : [], get st() { return st; }, set st(v) { st = v; t = 0; }, get t() { return t; }, set t(v) { t = v; }, get q() { return q; }, get o() { return o; }, get A() { return A; }, get wish() { return wish; }, get same() { return same; }, get heat() { return heat; }, get want() { return want; }, set hold(v) { hold = v; }, get hold() { return hold; }, get tool() { return tool; }, get spin() { return spin; }, rack: () => rack.length, next, fireK, get X() { return X; }, get Z() { return Z; }, WH, KI, ST, HIGH, set wish(v) { wish = v; }, tray, dip,
    fires: () => yard ? [{ x: X + KI.x, z: Z + KI.z + 1.5, y: .6, r: 4.4, k: .8 }, { x: X + WH.x, z: Z - 1.6, y: 2.1, r: 3.6, k: .36 }] : [],
    pose(m) { if (alive() && m.b?.armR) standing(m, () => arms(m)); },
  };
  /* 손: 빚을 때는 두 손으로 흙을 감싸고, 불을 땔 때는 풀무를 누른다 */
  function arms(m) {
    const b = m.b; m.g.rotation.x = 0; if (hero.sp > .5) return;
    if (st === 'give' || st === 'card') { const w = sin(T * 7) * .12; b.armL.rotation.set(0, 0, 2.2 + w); b.armR.rotation.set(0, 0, -2.2 - w); return; }
    if (SHAPING.test(st) && st !== 'line') { const on = hold && /open|shape/.test(st), y = on && hold.v !== undefined ? clamp(spot(hold.x, hold.y)[1], .04, q.h) : q.h * .55, r = st === 'open' && on ? .1 : at(q.r, clamp(y / q.h, 0, 1)) + (on ? .02 : .07), h = WH.y + (st === 'open' && on ? q.h + .04 : y); b.head.rotation.x += .24; b.chest.rotation.x += .12; for (const s of [1, -1]) reach(m, s, X + WH.x + s * (r + .02), h + .02, Z + WH.z - .05, [1, -.4, -.1]); return; }
    if (/part|dip|dipping/.test(st)) { b.head.rotation.x += .16; for (const s of [1, -1]) reach(m, s, X + WH.x + s * .34, WH.y + .06, Z + WH.z - .52, [1, -.6, -.2]); return; }
    if (st === 'paint') { const p = O.brush.position; b.head.rotation.x += .18; b.chest.rotation.x += .08; reach(m, 1, min(hero.x + .52, p.x + .1), p.y + .36, p.z - .34, [1, -.4, -.3]); reach(m, -1, X + WH.x - at(o.r, .3) / 100 - .04, WH.y + .14, Z + WH.z - .2, [1, -.5, -.2]); return; }
    if (/load|fire|rest/.test(st) && O.puff.visible) { const k = O.puff.userData.k || 1, x = X + KI.x - .46 - .82 * k * .95, z = Z + KI.z + 1.16 + .27 * k; b.head.rotation.x += .1; b.chest.rotation.x += .14; reach(m, -1, x - .02, .6, z - .04, [1, -.5, -.3]); reach(m, 1, x + .02, .62, z + .1, [1, -.5, -.3]); }
  }
}
