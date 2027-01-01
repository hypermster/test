// 「아기 친구 돌잔치」: 다 키운 아기의 첫 생일. 쪽지를 읽고 돌상을 차리고, 요정 딸랑이로 아장아장 불러 꿈 보따리를 풀고, 고른 물건으로 아기의 꿈을 정해 준다
import * as THREE from '../vendor/three.module.min.js';
import { SCR } from '../size.js';
import { DECOS } from '../models.js';
import { PETS, kidLook, dressPet } from '../pets.js';
import { tr } from '../lang.js';
import { music } from '../sound.js';
import { rnd, clamp, mix, pick, shuffle, RAIN } from '../quest/kit.js';
import { festKit, fitView } from './festkit.js';
import { standing } from './hand.js';
import { DISH, DREAM, SPOTS, CALLERS, HEARTS, MAT, GRAB, CALLAT, levelOf, holds, puzzle, toys, hearts, newBaby, crawl, starsOf } from './dolrule.js';
import { TOP, SCREEN, SEATZ, TABZ, TABY, DISHN, rugGeo, screenGeo, balloonGeo, seatGeo, tableGeo, tableW, slotX, dishGeo, haloGeo, rattleGeo, heartGeo, wrapGeo, toyGeo } from './dolart.js';
const { sin, cos, hypot, atan2, min, max, abs, PI, random, floor, exp } = Math, TAU = PI * 2, DRY = new THREE.MeshLambertMaterial({ vertexColors: true }), PINKS = ['#ff8fb0', '#ffd0de', '#ffffff'], ease = u => u * u * (3 - 2 * u), back = u => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;
const HEAD = { rabbit: 1.75, bear: 1.5, penguin: 1.6, sheep: 1.55, duck: 1.45, hamster: 1.45, cat: 1.5, fox: 1.5, puppy: 1.4, hedgehog: 1.15, seal: 1.35, squirrel: 1.5, deer: 1.7, turtle: 1.15, unicorn: 1.7 }, KB = .72;
const PALS = ['rabbit', 'bear', 'cat', 'puppy', 'hamster', 'duck', 'sheep', 'penguin', 'fox', 'hedgehog', 'squirrel', 'deer'];
/* 손님 자리: 상 차릴 때, 돌잡이 때, 꿈을 보여 줄 때. [x, z, 보는 쪽] */
const SEATS = { set: [[1.22, 1.5, -.12], [-2.62, 2.1, .5], [2.66, 2.1, -.5]], wide: [[1.22, 1.5, -.12], [2.6, 1.9, -.4], [3.9, 2.3, -.6]], grab: [[2.88, CALLAT[0][1], -1.35], [-2.88, CALLAT[1][1], 1.35], [2.88, CALLAT[2][1], -1.6]], show: [[1.32, 3.5, -.2], [-2.32, 3.3, .3], [2.44, 3.3, -.35]] };
/* 꿈마다 터지는 것: [모양, 빛깔, 소리] */
const FX = { paint: ['drop', RAIN, 'wet'], sing: ['note', RAIN, 'twinkle'], cook: ['star', ['#ffd98a', '#ffffff', '#ff9fba'], 'munch'], doc: ['heart', PINKS, 'friend'], space: ['star', ['#ffe48a', '#ffffff', '#9fd2f8'], 'whee'], ball: ['star', RAIN, 'cheer'], book: ['star', ['#ffe48a', '#c5aef5'], 'twinkle'], garden: ['flower', ['#ff8fb0', '#ffd24a', '#ffffff', '#c5aef5'], 'bloom'], sail: ['drop', ['#9fdcff', '#ffffff'], 'drip'], rescue: ['heart', ['#ff5f6f', '#ffffff'], 'ring'], fix: ['star', ['#ffd24a', '#a7e0ee'], 'spin'], thread: ['heart', PINKS, 'giggle'] };
const CLUE = { first: '맨 왼쪽', last: '맨 오른쪽', mid: '한가운데', side: '바로 옆에 나란히', left: '왼쪽부터 이 차례', far: '서로 떨어져서' };

export function makeDol(c) {
  const { S, hero, sfx, burst, hint, icon, turn, project, jump } = c, RAY = new THREE.Raycaster(), P2 = new THREE.Vector2();
  const kit = festKit(c, { key: 'dol', title: '아기 친구 돌잔치', how: '', fields: ['돌잔치'], pics: [['d', 'd_dtab']], lock: '', on: () => false, real: '', gift: '돌잔치를 {0}번 열었어요! 선물 「{1}」, 꾸미기에서 놓아 보세요.', pay: [40] });
  let X = 0, Z = 0, W = null, G = null, O = {}, mats = [], st = 'off', t = 0, T = 0, lv = 0, who = '', Q = null, A = [], cam = null, camK = '', hold = null, shot = '', miss = 0, snack = 0, shake = 0, idle = 0, tipped = {}, lab = null, fire = 0;
  /* 돌상 */ let P = null, F = [], slot = [], sel = null, n = 0, cur = 0, key = 0;
  /* 돌잡이 */ let L = null, b0 = null, H = [], Y = [], C = [], got = 0, near = null, dream = '', opened = 0, rang = 0;
  const D = () => { const d = S.baby ??= { n: 0, w: 0, open: 0, m: {} }; d.done ??= {}; return d; }, kid = () => D().done[who], name = () => tr(kid()?.name || '아기'), seen = () => kit.D.seen ??= {}, tall = () => SCR.w < SCR.h, $b = q => kit.box?.querySelector(q), /* 낮은 화면에서는 말풍선을 맨 위까지 올려 얼굴을 비운다(왼쪽 위 하트 칸 밑에서만 아래로) */ roof = (q, x, y, z, n) => { if (SCR.h >= 460) { const e = st === 'set' && $b('.scard'); return e && !e.hidden ? max(n, e.offsetTop + e.offsetHeight + 5) : n; } const e = $b('.dt'); return e && !e.hidden && project(x, y, z)[0] - q.tag.offsetWidth / 2 < e.offsetLeft + e.offsetWidth + 10 ? 58 : 5; }, alive = () => st !== 'off' && st !== 'wait', soon = (s, f) => { const k = st; setTimeout(() => { if (st === k && alive()) f(); }, s * 1000); };
  const to = (s, f) => { st = 'cut'; t = 0; hold = null; btn(''); pan(''); c.flash(() => { if (st !== 'cut') return; st = s; t = 0; idle = 0; f?.(); cam = null; c.snapCam(); }); };
  const pic = (g, k) => c.thumb('o', `dol${g}_${k}`, 0, () => new THREE.Mesh((g ? toyGeo : dishGeo)(k), DRY)), say = (q, s, l = 2.2) => { if (q) kit.talk(q, s, l); };

  function start() { st = 'off'; [X, Z] = c.at.baby; W = c.world(); }
  /* ---------- 여는 화면 ---------- */
  function card(k) {
    if (st !== 'off' || !D().done[k]) return; who = k; const q = kit.prizes.find(q => q[1] > kit.D.w), all = Object.keys(DREAM), s = seen(), m = all.filter(d => s[d]).length, now = kid().dream;
    c.modal(`<h2>${tr('{0}의 돌잔치', name())}</h2><div class="bnow"><img alt="" src="${c.thumb('a', k, 0, kidLook(kid(), k.length % 5))}"><div><b>${now ? tr('꿈: {0}', tr(DREAM[now][0])) : tr('어떤 꿈을 고를까요?')}</b><small>${tr('찾은 꿈 {0}/{1}', m, all.length)}</small></div></div><div class="wbook dbook">${all.map(d => s[d] ? `<i><img alt="" src="${pic(1, d)}"><span>${tr(DREAM[d][0])}</span></i>` : `<i class="no"><img alt="" src="${pic(1, d)}"><span>?</span></i>`).join('')}</div>${q ? `<p class="sit2">${tr('돌잔치를 {0}번 더 열면 선물 「{1}」!', q[1] - kit.D.w, tr(DECOS[q[0]][0]))}</p>` : ''}<div class="row"><button class="btn soft" data-k="x">${tr('닫기')}</button><button class="btn" data-k="go">${tr(now ? '돌잔치 다시 열기' : '돌잔치 열기')}</button></div>`, a => { if (a === 'go') go(k); });
  }

  /* ---------- 시작과 끝 ---------- */
  const mesh = (g, m = DRY, on = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = m === DRY; o.frustumCulled = false; o.visible = on; G.add(o); return o; }, glow = (col, a = .85) => { const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: a, depthWrite: false }); mats.push(m); return m; };
  async function go(k = who) {
    if (st !== 'off' || !D().done[k] || c.others()) return; c.stopWalk(); who = k; st = 'wait'; t = 0; c.$('msg').classList.add('off'); const w0 = W = c.world(); lv = levelOf(kit.D.w); document.body.classList.add('inderby', 'insoup', 'inbaby', 'indol'); let N = shuffle(PALS.filter(p => p !== k)); if (S.mate && S.mate !== k && PALS.includes(S.mate)) N = [S.mate, ...N.filter(p => p !== S.mate)]; N = N.slice(0, 3); try { await Promise.all([c.baby().ready(), c.need([k, ...N])]); } catch { /* 그림이 늦어도 잔치는 연다 */ } if (c.world() !== w0 || st !== 'wait') return; c.flash(() => { if (c.world() === w0 && st === 'wait') open(k, N); });
  }
  function open(k, N) {
    miss = snack = 0; shot = ''; shake = idle = 0; hold = null; cam = null; tipped = {}; dream = ''; got = 0; mats = []; near = null; F = []; H = []; Y = []; C = []; c.baby().veil(true); n = SPOTS[lv];
    G = new THREE.Group(); G.position.set(X, 0, Z); W.add(G); O = { rug: mesh(rugGeo()), screen: mesh(screenGeo()), bal: mesh(balloonGeo()), seat: mesh(seatGeo()), table: mesh(tableGeo(n)), halo: Array.from({ length: n }, () => mesh(haloGeo(), glow('#ffcf4d'))), rattle: mesh(rattleGeo(), DRY, false), ring: mesh(haloGeo(), glow('#ff9fba', .8), false), plate: [0, 1, 2].map(() => mesh(dishGeo('song'), DRY, false)) };
    O.rug.castShadow = false; O.screen.position.set(SCREEN[0], 0, SCREEN[1]); O.bal.position.set(0, 0, .95); O.seat.position.set(0, .03, SEATZ); O.table.position.z = TABZ; O.halo.forEach((m, i) => m.position.set(slotX(i, n), TABY + .022, TABZ + .02));
    kit.away([k, ...N], X, Z + 3, 12); kit.bare(X, Z + 2, tall() ? 5 : 8, 24); hero.y = 0; hero.sp = 0;
    const b = c.addAnimal(k, X, Z + SEATZ, { look: kidLook(kid(), k.length % 5) }); b.a = 0; b.k = KB; Q = { b, k, tag: kit.tag(), say: 0, x: 0, y: .22, z: SEATZ, a: 0 }; b.lips = 1; A = N.map((p, i) => { const q = { i, k: p, b: c.addAnimal(p, X, Z), say: 0, tag: kit.tag(), wave: 0 }, live = q.b.m.userData.live; q.b.lips = 1; if (live) live.act = () => act(q); return q; }); sit(tall() ? 'set' : 'wide'); lab = c.bubble(''); lab.classList.add('talk', 'dtag', 'dlab'); lab.hidden = true;
    kit.ui('dawnui soupui babyui dolui', `<div class="lpad" data-pad></div><p class="dt" hidden></p><div class="scard" hidden></div><div class="bpan" hidden></div><button class="btn sgo" hidden></button>`, leave);
    const pad = $b('[data-pad]'); pad.onpointerdown = e => { e.preventDefault(); touch(e); try { pad.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } }; pad.onpointermove = e => { if (hold?.id === e.pointerId) { hold.x = e.clientX; hold.y = e.clientY; } else if (!hold && st === 'grab' && e.buttons) touch(e); /* 손가락을 대고 있는 채로 다음 차례가 되어도 이어서 끈다 */ }; pad.onpointerup = pad.onpointercancel = e => { if (hold?.id === e.pointerId) { const h = hold; hold = null; if (h.d) drop(h, e.type === 'pointercancel'); } }; $b('.sgo').onclick = check;
    c.lit(); setGo(); c.snapCam();
  }
  const sit = k => { A.forEach((q, i) => { const [x, z, a] = SEATS[k][i]; q.x = x; q.z = z; q.a = a; q.b.x = X + x; q.b.z = Z + z; q.b.y = k === 'show' ? TOP : 0; q.b.a = a; q.b.hop = 0; q.b.vh = 0; q.b.k = 1; q.on = 0; q.wave = 0; }); };
  function clean() {
    for (const q of [Q, ...A]) { if (!q) continue; q.b.trk?.stop?.(); q.tag.remove(); const live = q.b.m.userData.live; if (live) live.act = null; q.b.m.removeFromParent(); c.free(q.b.m); } Q = null; A = []; lab?.remove(); lab = null; if (G) G.removeFromParent(); for (const m of mats) m.dispose(); mats = []; G = null; O = {}; F = []; H = []; Y = []; hold = null; kit.shut(); kit.bare(); c.baby().veil(false); document.body.classList.remove('inderby', 'insoup', 'inbaby', 'indol'); hero.y = 0; hero.cheer = 0; hero.sp = 0;
  }
  function leave() { clean(); st = 'off'; kit.recall(); hero.x = X; hero.z = Z + 3.5; hero.a = PI; c.baby().again(); const o = c.outing.Q; if (o?.k === who) dressPet(o.b.m, who, kidLook(kid(), who.length % 5)); music(-1); c.tune(); c.lit(); c.snapCam(); }
  function stop() { if (st !== 'off') { clean(); kit.lose(); } kit.forget(); st = 'off'; }

  /* ---------- 화면 글 ---------- */
  const pan = html => { const e = $b('.bpan'); if (!e) return e; e.hidden = !html; if (html) e.innerHTML = html; return e; }, btn = s => { const e = $b('.sgo'); if (!e) return; e.hidden = !s; if (s) e.textContent = tr(s); }, top = html => { const e = $b('.dt'); e.hidden = !html; if (html) e.innerHTML = html; }, slip = html => { const e = $b('.scard'); e.hidden = !html; if (html) e.innerHTML = html; };
  const flyT = (x, y, z, s, cl = '#fff') => { const e = document.createElement('div'); e.className = 'tag dfly sfly'; e.style.color = cl; e.textContent = s; c.$('tags').append(e); c.putTag(e, X + x, y, Z + z, true); setTimeout(() => e.remove(), 1000); };
  const unit = z => { const a = project(X, .3, Z + z)[0], b = project(X + 1, .3, Z + z)[0]; return max(20, abs(b - a)); }, off = (x, y, px, py, pz) => { const [a, b] = project(X + px, py, Z + pz); return hypot(a - x, b - y); };
  function spot(x, y, h) { P2.set(x / SCR.w * 2 - 1, 1 - y / SCR.h * 2); RAY.setFromCamera(P2, c.cam); const { origin: o, direction: d } = RAY.ray, k = d.y < -.02 ? (h - o.y) / d.y : 40; return [o.x + d.x * k - X, o.z + d.z * k - Z]; }

  /* ---------- 하나: 돌상 차리기 ---------- */
  function setGo() {
    st = 'set'; t = 0; P = puzzle(lv); n = P.T.length; slot = Array(n).fill(null); sel = null; cur = 0; F = shuffle(P.T).map((k, i) => { const m = mesh(dishGeo(k)); return { k, m, slot: -1, hx: slotX(i, n) * 1.12, hz: 4.3, x: slotX(i, n) * 1.12, y: 1.6 + i * .25, z: 4.3, j: 0, fix: 0 }; });
    hero.x = X - 1.24; hero.z = Z + 1.52; hero.a = .2; music('skip', true); slip(`<div>${P.C.map(chip).join('')}</div>`); kit.note(`<b>${tr('{0}의 첫 생일!', name())}</b><span>${tr('쪽지를 보고 돌상에 음식을 놓아 주세요.')}</span>`); soon(3, () => kit.note('')); say(Q, tr(pick(['우아, 맛있는 냄새!', '내 생일이에요!'])), 2.8); for (const q of A) if (random() < .6) jump(q.b);
  }
  const chip = ([k, a, b], i) => { const im = v => `<img alt="${tr(DISHN[v])}" src="${pic('', v)}">`, dot = '<u></u>', m = n - 1; return `<span class="chip" data-q="${i}"><em>${k === 'first' ? im(a) + dot.repeat(m) : k === 'last' ? dot.repeat(m) + im(a) : k === 'mid' ? dot.repeat(m / 2) + im(a) + dot.repeat(m / 2) : k === 'side' ? im(a) + icon('heart') + im(b) : k === 'left' ? `${im(a)}<b class="dto">${icon('arrow')}</b>${im(b)}` : `${im(a)}<b>···</b>${im(b)}`}</em><small>${tr(CLUE[k])}</small></span>`; };
  const plain = () => $b('.scard')?.querySelectorAll('.chip').forEach(e => e.classList.remove('ok', 'bad'));
  function touch(e) {
    idle = 0; const x = e.clientX, y = e.clientY; if (t > .5) c.$('msg').classList.add('off'); if (hold) return;
    if (st === 'set') { let d = null, r = max(42, unit(TABZ) * .4); for (const q of F) { const e1 = off(x, y, q.x, q.y + .13, q.z); if (e1 < r) { r = e1; d = q; } } if (d?.fix) { sfx.soft(60); d.j = .5; return; } if (d) { hold = { id: e.pointerId, x, y, x0: x, y0: y, d }; d.j = .6; return; } if (sel) { const i = slotAt(x, y); if (i >= 0) put(sel, i); } return; }
    if (st === 'grab') hold = { id: e.pointerId, x, y, mouse: e.pointerType === 'mouse' };
  }
  const slotAt = (x, y) => { let i = -1, r = max(46, unit(TABZ) * .5); slot.forEach((_, k) => { const e = off(x, y, slotX(k, n), TABY + .1, TABZ); if (e < r) { r = e; i = k; } }); return i; };
  function drop(h, bad) {
    const d = h.d; if (st !== 'set') return; if (hypot(h.x - h.x0, h.y - h.y0) < 12 && !bad) { if (sel && sel !== d && d.slot >= 0) return put(sel, d.slot); sel = sel === d ? null : d; sfx.pop(); if (sel && !tipped.sel) { tipped.sel = 1; hint(tr('이제 놓을 자리를 누르세요!'), 2.6); } return; }
    const [px, py] = project(X + d.x, d.y + .1, Z + d.z), i = bad ? -1 : slotAt(px, py); if (i >= 0) put(d, i); else { if (d.slot >= 0) slot[d.slot] = null; d.slot = -1; sel = null; sfx.soft(55); btn(''); plain(); }
  }
  function put(d, i) {
    const o = slot[i], from = d.slot; if (o?.fix) { sel = null; sfx.soft(60); return; } sel = null; if (o === d) return; if (from >= 0) slot[from] = null; if (o) { o.slot = from; if (from >= 0) slot[from] = o; } slot[i] = d; d.slot = i; d.j = 1; sfx.knock(2); sfx.note(67 + i * 3, .2); burst(X + slotX(i, n), TABY + .3, Z + TABZ, 6, 'star', ['#ffe48a', '#fff'], 1.8, .1); plain(); btn(slot.every(Boolean) ? '다 차렸어요!' : ''); if (random() < .35) say(Q, tr(pick(['맛있겠다!', '그건 내가 좋아하는 거!', '냠냠!'])), 1.6);
  }
  function check() {
    if (st !== 'set' || !slot.every(Boolean) || t < .3) return; const T1 = slot.map(q => q.k), R = P.C.map(q => holds(q, T1)); $b('.scard').querySelectorAll('.chip').forEach((e, i) => { e.classList.remove('ok', 'bad'); void e.offsetWidth; e.classList.add(R[i] ? 'ok' : 'bad'); });
    if (R.every(Boolean)) { st = 'done'; t = 0; btn(''); sfx.win(); sfx.cheer(); hero.cheer = 1.6; for (const q of [Q, ...A]) { jump(q.b); q.b.joy = 1.4; } F.forEach((d, i) => { d.j = 1; burst(X + slotX(i, n), 1, Z + TABZ, 6, 'heart', PINKS, 2.6, .14); }); kit.note(`<b>${tr('돌상 완성!')}</b>`, 'win'); say(Q, tr('우아! 고마워요!'), 2.4); return; }
    miss++; sfx.no(); btn(''); say(A[0], tr(pick(['쪽지를 다시 볼까?', '음, 자리가 조금 달라!'])), 2.2); A.forEach(q => { q.tilt = 1; });
    /* 두 번 넘게 어려워하면 친구가 하나를 제자리에 놓아 준다 */
    if (miss > 1) { const i = P.T.findIndex((k, j) => slot[j].k !== k); if (i >= 0) { const d = F.find(q => q.k === P.T[i]); soon(.9, () => { if (d.slot === i) return; const f = d.slot, o = slot[i]; if (f >= 0) slot[f] = o; if (o) o.slot = f; slot[i] = d; d.slot = i; d.j = 1; d.fix = 1; sfx.twinkle(); burst(X + slotX(i, n), 1, Z + TABZ, 10, 'star', undefined, 2.4, .13); hint(tr('친구가 하나를 제자리에 놓아 줬어요!'), 3); btn('다 차렸어요!'); }); } } else soon(.8, () => btn('다 차렸어요!'));
  }
  function stepSet(dt) {
    const k = min(1, dt * 11), i = c.input; if (st === 'set' && t > .4) { if (abs(i.x) > .5 && key < 1) { cur = (cur + Math.sign(i.x) + n) % n; key = 1; sfx.step?.(); O.halo[cur].userData.j = 1; } else if (i.fire && key < 2) { key = 2; if (!slot[cur]?.fix) { const free = F.filter(d => d.slot < 0), at = slot[cur]; if (free.length) put(free[0], cur); else { const o = F.filter(d => !d.fix && d !== at); if (o.length) put(o[(F.indexOf(at) + 1) % o.length], cur); } } } else if (abs(i.x) < .3 && !i.fire) key = 0; if ((idle += dt) > 9) { idle = 0; if (!slot.some(Boolean)) hint(tr('음식을 끌어서 돌상 위에 놓아요!'), 3); } }
    for (const d of F) { let x = d.hx, y = TOP, z = d.hz; if (d.slot >= 0) { x = slotX(d.slot, n); y = TABY + .008; z = TABZ + .02; } if (hold?.d === d && hypot(hold.x - hold.x0, hold.y - hold.y0) > 8) { const [a, b] = spot(hold.x, hold.y - (hold.mouse ? 0 : 26), .8); x = clamp(a, -3, 3); z = clamp(b, 1.9, 4.9); y = .74; d.x += (x - d.x) * min(1, dt * 26); d.z += (z - d.z) * min(1, dt * 26); d.y += (y - d.y) * k; } else { const far = hypot(x - d.x, z - d.z); d.x += (x - d.x) * k; d.z += (z - d.z) * k; d.y += (y + (far > .1 ? min(.5, far * .5) : 0) - d.y) * k; } d.j = max(0, d.j - dt * 2); d.s = mix(d.s ?? 1.2, d.slot < 0 ? 1.2 : 1.04, min(1, dt * 9)); const s = d.s + (sel === d ? .1 + sin(T * 7) * .04 : 0), q = sin(d.j * PI * 2) * d.j * .14; d.m.position.set(d.x, d.y + (sel === d ? .08 : 0), d.z); d.m.scale.set(s + q, s - q, s + q); }
    const drag = hold?.d ? slotAt(...project(X + hold.d.x, hold.d.y + .1, Z + hold.d.z)) : -1; O.halo.forEach((m, j) => { m.userData.j = max(0, (m.userData.j || 0) - dt); const on = st === 'set' && (!slot[j] || drag === j || m.userData.j > 0); m.visible = on; const big = drag === j || m.userData.j > 0; m.scale.setScalar((big ? 1.1 : 1) + sin(T * 4 + j) * .025); m.material.opacity = big ? 1 : sel || hold?.d ? .95 : .6; });
  }

  /* ---------- 둘: 요정 딸랑이로 부르기 ---------- */
  function grabGo() {
    slip(''); kit.note(''); sit('grab'); O.halo.forEach(m => { m.visible = false; }); O.seat.visible = false; b0 = newBaby(); L = { x: 0, z: 4.75, vx: 0, vz: 0, d: 0 }; Y = toys(seen()).map((q, i) => { const w = mesh(wrapGeo(i)), m = mesh(toyGeo(q.k), DRY, false); w.position.set(q.x, TOP, q.z); w.rotation.y = rnd(-.4, .4); m.position.set(q.x, TOP, q.z); m.rotation.y = -q.x * .16; return { ...q, w, m, j: 0, i }; }); H = hearts(Y, HEARTS[lv]).map(h => ({ ...h, m: mesh(heartGeo()), ph: rnd(TAU) })); got = 0; opened = 0; near = null; dream = '';
    C = A.slice(0, CALLERS[lv]).map((q, i) => ({ q, x: SEATS.grab[i][0], z: SEATS.grab[i][1], on: 0, t: 3.4 + i * 1.7, w: 0 })); O.plate.forEach((m, i) => { m.geometry = dishGeo(P.T[i]); m.visible = false; }); O.rattle.visible = O.ring.visible = true; hero.x = X - 2.72; hero.z = Z + 3.2; hero.a = .75; count(); music('spring', true); kit.note(`<b>${tr('돌잡이 시작!')}</b><span>${tr('딸랑이를 끌고 다니면 아기가 아장아장 따라와요. 하트를 모두 모아요!')}</span>`); soon(3.8, () => kit.note(''));
  }
  const count = () => top(`<img alt="" src="${c.thumb('a', who)}">${got < H.length ? `<span class="bgr">${H.map((_, i) => `<i class="${i < got ? 'on' : ''}">${icon('heart')}</i>`).join('')}</span>` : `<span>${tr('마음에 드는 물건으로 데려가요!')}</span>`}`);
  function stepGrab(dt) {
    /* 딸랑이 */ const i = c.input; let gx = L.x, gz = L.z; if (hold && !hold.d) { [gx, gz] = spot(hold.x, hold.y - (hold.mouse ? 0 : 34), .55); idle = 0; } else if (abs(i.x) + abs(i.y) > .1) { gx = L.x + i.x * .5; gz = L.z + i.y * .5; idle = 0; } gx = clamp(gx, -2.75, 2.75); gz = clamp(gz, 3.2, 7.75); const dx = gx - L.x, dz = gz - L.z, d = hypot(dx, dz), v = min(d * 9, 4.6), ox = L.x, oz = L.z; if (d > .001) { L.x += dx / d * v * dt; L.z += dz / d * v * dt; } const vx = (L.x - ox) / max(.001, dt), vz = (L.z - oz) / max(.001, dt); L.vx += (vx - L.vx) * min(1, dt * 9); L.vz += (vz - L.vz) * min(1, dt * 9); L.d += hypot(L.x - ox, L.z - oz); if (L.d > .5) { L.d = 0; sfx.note([84, 88, 91, 86][rang++ % 4], .07); if (rang % 2) burst(X + L.x, .95, Z + L.z, 1, 'note', PINKS, 1, .11); }
    /* 친구들이 간식으로 부른다 */ if (t > 1.2) for (const q of C) { q.t -= dt; if (!q.on && q.t < .8 && q.t + dt >= .8) { jump(q.q.b); sfx.squeak(); } if (q.t < 0) { q.on = q.on ? 0 : 1; q.t = q.on ? 2.6 : rnd(4, 6); if (q.on) { say(q.q, tr(pick(['이리 와! 간식 줄게!', '맛있는 거 있어!', '여기야, 여기!'])), 2.5); if (!tipped.call) { tipped.call = 1; hint(tr('친구가 간식으로 불러요! 딸랑이를 아기 가까이 대 주세요.'), 3.6); } } } }
    /* 아기 */ const b = b0, was = b.mood, aim = got === H.length && Y.find(q => !q.off && hypot(q.x - L.x, q.z - L.z) < .75) /* 딸랑이를 꿈 물건 가까이 대면 아기는 물건까지 간다 */, r = t < .5 ? '' : crawl(b, aim || L, C, dt); if (got < H.length) for (const q of Y) { const ax = b.x - q.x, az = b.z - q.z, e = hypot(ax, az) || .01; if (e < .66) { /* 보따리에 닿으면 딸랑이 쪽으로 돌아서 간다 */ const nx = ax / e, nz = az / e, w = (-nz * (L.x - b.x) + nx * (L.z - b.z)) / (hypot(L.x - b.x, L.z - b.z) || 1); if (abs(w) > .35 || !(T - q.hit < .6)) q.side = w < 0 ? -1 : 1; q.hit = T; const s = b.mood === 'go' ? q.side * dt * .8 : 0; b.x = clamp(q.x + nx * .66 - nz * s, -MAT.x, MAT.x); b.z = clamp(q.z + nz * .66 + nx * s, MAT.z0, MAT.z1); q.j = max(q.j, .25); } } { const ax = b.x + 2.72, az = b.z - 3.2, e = hypot(ax, az) || .01; if (e < .8) { b.x = -2.72 + ax / e * .8; b.z = 3.2 + az / e * .8; } }
    if (r === 'got') { Q.b.joy = 1; jump(Q.b); Q.b.vh = 2.4; sfx.giggle(rang % 6); say(Q, tr(pick(['잡았다!', '까르르!', '딸랑딸랑!'])), 1.1); burst(X + b.x, 1, Z + b.z, 5, 'heart', PINKS, 1.8, .12); } else if (r === 'lost') { say(Q, tr(pick(['어디 갔지?', '딸랑이가 안 보여요!'])), 1.6); sfx.soft(62); } else if (r === 'snack') { snack++; const q = C.reduce((a, q) => hypot(q.x - b.x, q.z - b.z) < hypot(a.x - b.x, a.z - b.z) ? q : a); q.w = 1.9; sfx.munch(); say(Q, tr(pick(['냠냠! 맛있다!', '간식 최고!'])), 1.8); jump(q.q.b); q.q.b.joy = 1; }
    if (b.mood === 'lost' && b.lost > 3.2) { b.lost = .1; say(Q, '?', 1); if (!tipped.lost) { tipped.lost = 1; hint(tr('딸랑이를 아기 가까이 가져가면 다시 따라와요!'), 3); } } if (b.mood !== was && b.mood === 'go' && random() < .3) sfx.squeak(); if (hold ? 0 : (idle += dt) > 6) { idle = 0; hint(tr('화면을 누른 채 딸랑이를 움직여 봐요!'), 3); } for (const q of C) q.w = max(0, q.w - dt);
    /* 하트와 보따리 */ for (const h of H) if (h.on && hypot(h.x - b.x, h.z - b.z) < .52) { h.on = 0; h.t = 0; got++; sfx.note(67 + [0, 2, 4, 7, 9, 12, 14][min(6, got - 1)], .35); sfx.pop(); burst(X + h.x, .6, Z + h.z, 9, 'heart', PINKS, 2.4, .14); Q.b.joy = .5; const w = Y[(got * 5) % 6]; w.j = 1; count(); if (got === H.length) { t = 0; st = 'open'; hold = null; for (const q of C) q.on = 0; kit.note(''); sfx.bloom(); say(Q, tr('보따리가 움직여요!'), 2); } }
    if (got === H.length && st === 'grab') { near = null; let e = 1.25; for (const q of Y) { q.off = max(0, q.off - dt); const d1 = hypot(q.x - b.x, q.z - b.z); if (d1 < e) { e = d1; near = q; } if (d1 < GRAB + .06 && !q.off && !(b.sit > 0 && b.mood === 'snack')) return chooseGo(q); } }
  }
  function stepOpen(dt) { Y.forEach((q, i) => { const a = .7 + i * .22; if (t < a) q.j = max(q.j, min(1, t * 1.4)); else if (q.w.visible) { q.w.visible = false; q.m.visible = true; q.born = 0; opened++; sfx.pop(); sfx.note(72 + i * 2, .25); burst(X + q.x, .6, Z + q.z, 10, 'star', RAIN, 2.8, .14); } }); if (t > 2.6) { st = 'grab'; t = 1.3; count(); b0.sit = 0; kit.note(`<b>${tr('꿈 물건이 나왔어요!')}</b>`); soon(1.8, () => kit.note('')); } }
  function chooseGo(q) {
    st = 'pick'; t = 0; near = q; hold = null; for (const o of C) o.on = 0; b0.mood = ''; b0.v = 0; sfx.friend(4); sfx.twinkle(); jump(Q.b); Q.b.joy = 1; kit.note(''); top(''); c.$('msg').classList.add('off'); const [nm, line, hat] = DREAM[q.k]; b0.a = atan2(q.x - b0.x, q.z - b0.z) * .3; q.j = 1; burst(X + q.x, .7, Z + q.z, 9, 'star', ['#ffe48a', '#fff'], 2.2, .13);
    const e = pan(`<p class="bq">${tr(line)}</p><div class="dpk"><img alt="" src="${pic(1, q.k)}"><b>${tr(nm)}</b><img alt="" src="${c.thumb('p', hat + ':0')}"></div><div class="row"><button class="btn soft" data-n>${tr('다른 물건')}</button><button class="btn" data-y>${tr('이 꿈으로 할래요!')}</button></div>`); cam = null; e.querySelector('[data-n]').onclick = () => { if (st !== 'pick' || t < .3) return; sfx.pop(); pan(''); st = 'grab'; t = 1.3; q.off = 3; b0.x += (b0.x > q.x ? 1 : -1) * .35; b0.z = clamp(b0.z + (b0.z > q.z ? .3 : -.3), MAT.z0, MAT.z1); L.x = clamp(b0.x * .5, -2, 2); L.z = clamp(b0.z + (b0.z > 5.6 ? -1 : 1), 3.6, 7.4); near = null; b0.sit = .2; for (const o of C) o.t = max(o.t, 2); count(); c.snapCam(); cam = null; }; e.querySelector('[data-y]').onclick = () => { if (st !== 'pick' || t < .3) return; sfx.win(); dream = q.k; to('show', showGo); };
  }

  /* ---------- 셋: 꿈 보여 주기 ---------- */
  function showGo() {
    sit('show'); top(''); O.rattle.visible = O.ring.visible = false; O.plate.forEach(m => { m.visible = false; }); for (const h of H) h.m.visible = false; for (const q of Y) { q.w.visible = false; q.m.visible = q.k === dream; if (q.k === dream) { q.m.position.set(.74, TOP, 4.62); q.m.rotation.y = -.25; near = q; } } hero.x = X - 1.18; hero.z = Z + 3.72; hero.a = .16; const hat = DREAM[dream][2], q = kid(), sn = seen(); O.fresh = !S.hats[hat] && PETS[hat][3] === 'dol'; O.first = !sn[dream]; q.dream = dream; q.look = { ...q.look, h: hat, hc: 0 }; if (PETS[hat][3] === 'dol') S.hats[hat] = 1; sn[dream] = 1; c.save(); dressPet(Q.b.m, who, { ...kidLook(q, who.length % 5), h: '' }); O.hat = 0; b0 = null; music('joy', true);
  }
  function stepShow(dt) {
    const [shape, cols, snd] = FX[dream], b = Q.b; /* 세로 화면: 아기만 보이다가 주인공이 폴짝 들어온다 */ if (tall()) { const u = ease(clamp((t - 2.1) / .9, 0, 1)); hero.x = X + mix(-2.8, -1.18, u); hero.y = abs(sin(u * PI * 2)) * .2; } if (!O.hat && t > .55) { O.hat = 1; dressPet(b.m, who, kidLook(kid(), who.length % 5)); jump(b); b.vh = 3.2; b.joy = 3; b.tw = .8; sfx.bloom(); sfx.cheer(); hero.cheer = 2.6; shake = .06; burst(X, 1.4, Z + 4.3, 26, shape, cols, 4, .19); kit.note(`<b>${tr('{0}의 꿈은 {1}!', name(), tr(DREAM[dream][0]))}</b>`, 'win'); for (const q of A) { jump(q.b); q.b.joy = 2.6; q.wave = 2.6; } } if (O.hat && O.hat < 2 && t > 1.2) { O.hat = 2; say(Q, tr(DREAM[dream][1]), 3); sfx[snd]?.(3); }
    if (O.hat && t < 4.2 && floor(t / .36) !== floor((t - dt) / .36)) { burst(X + rnd(-1.6, 1.6), rnd(1.4, 2.4), Z + rnd(3.4, 4.6), 5, shape, cols, 2.2, .15); if (random() < .5) jump(pick(A).b); }
    if (t > 4.4 && !shot) { const v = tall(), p = project(X, .95, Z + 4), w1 = v ? SCR.w : min(SCR.w * .72, SCR.h * 1.25), h = w1 * (v ? 1.05 : .75); for (const q of [Q, ...A]) q.tag.hidden = true; kit.note(''); shot = kit.snap(p[0], p[1] - h * .14, w1, v ? 1.05 : .75); } if (t > 5.4) finish();
  }
  function finish() {
    st = 'card'; const hat = tr(PETS[DREAM[dream][2]][0]), s = seen(), m = Object.keys(DREAM).filter(d => s[d]).length; kit.finish({ win: true, n3: starsOf(miss, snack), lv: 0, plus: O.first ? 10 : 0, shot, tall: tall(), title: tr('{0}의 꿈은 {1}!', name(), tr(DREAM[dream][0])), sub: tr('찾은 꿈 {0}/{1}', m, 12), open: O.fresh ? tr('「{0}」 모자를 이제 다른 친구들도 쓸 수 있어요!', hat) : '' }, l => { const k = who; leave(); if (l >= 0) go(k); });
  }

  /* ---------- 친구들의 몸짓 ---------- */
  const act = q => { const B = q.b.m.bones; if (!B) return; if (q.wave > 0 || q.on) for (const [k, d] of [['armL', 1], ['armR', -1], ['wingL', 1], ['wingR', -1]]) if (B[k]) B[k].rotation.z += d * (.75 + .35 * sin(T * 11 + d)); if (q.tilt > 0 && B.head) B.head.rotation.z += sin(min(1, q.tilt) * PI) * .22 * (q.i % 2 ? 1 : -1); if (q.look && B.head) B.head.rotation.y += q.look; };
  function stepPals(dt) {
    for (const q of A) { const b = q.b; q.wave = max(0, q.wave - dt); q.tilt = max(0, (q.tilt || 0) - dt); b.moving = false; const w = C.find(o => o.q === q); q.on = (st === 'grab') && !!w && (w.on || w.w > 0); if (st === 'grab' || st === 'open') turn(b, atan2(b0.x - q.x, b0.z - q.z), dt * 4); else if (st === 'set' && random() < dt * .12) jump(b); const m = O.plate[q.i]; if (m) { m.visible = q.on; if (q.on) { m.position.set(q.x + sin(b.a) * .78, .42 + sin(T * 5) * .03, q.z + cos(b.a) * .78); m.scale.setScalar(.8); } } c.drawAnimal(b, dt); b.m.visible = st !== 'pick' || (q.z < b0.z - .3 || abs(q.x - b0.x) > 3.6) && hypot(q.x - b0.x, q.z - b0.z) > 2; const y = (HEAD[q.k] || 1.5) + .16 + (b.hop || 0); kit.say(q, b.x, y, b.z, dt, roof(q, b.x, y, b.z, 70), SCR.h < 460 ? SCR.w - 62 : SCR.w); }
  }
  function stepBaby(dt) {
    const b = Q.b; b.moving = false; b.sy = 1; if (b0) { Q.x = b0.x; Q.z = b0.z; Q.y = TOP; Q.a = b0.a; b.moving = b0.v > .12 && !(b0.sit > 0); b.roll = b.moving ? sin(T * 13) * .06 : 0; if (st === 'grab' && b0.sit > 0) b.sy = .94 + sin(T * 16) * (b0.mood === 'sit' ? .03 : .01); } else if (st === 'show' || st === 'card') { Q.x = 0; Q.z = 4.3; Q.y = TOP; Q.a = -.05; b.roll = 0; } else { Q.x = 0; Q.y = .22; Q.z = SEATZ; const hx = hold?.d ? hold.d.x : 0; Q.a += (clamp(hx * .22, -.4, .4) - Q.a) * min(1, dt * 5); b.roll = 0; if (st === 'set' && random() < dt * .1) jump(b); }
    b.x = X + Q.x; b.z = Z + Q.z; b.y = Q.y; b.a = Q.a; b.k = KB; c.drawAnimal(b, dt); const y = Q.y + (HEAD[Q.k] || 1.5) * KB + .3 + (b.hop || 0); const x = b.x + (st === 'show' ? tall() ? .2 : .75 : 0); kit.say(Q, x, y, b.z, dt, roof(Q, x, y, b.z, 74), SCR.h < 460 ? SCR.w - 62 : SCR.w);
  }

  /* ---------- 매 순간 ---------- */
  function step(dt, now) {
    T = now; if (!alive()) return; t += dt; shake = max(0, shake - dt * .3);
    if (st === 'set' || st === 'done') stepSet(dt); if (st === 'done' && t > 2.5) to('grab', grabGo); if (st === 'grab') stepGrab(dt); else if (st === 'open') stepOpen(dt); if (!alive()) return;
    if (st === 'pick' && c.input.fire && !fire && t > .5) $b('[data-y]')?.click(); fire = c.input.fire; if (st === 'show') stepShow(dt);
    if (O.rattle.visible) { const v = min(1, hypot(L.vx, L.vz) / 2.4), y = .74 + sin(T * 3) * .05; O.rattle.position.set(L.x, y, L.z); O.rattle.rotation.set(.12, 0, clamp(-L.vx * .13, -.5, .5) + sin(T * 34) * v * .28); O.rattle.scale.setScalar(st === 'pick' ? .001 : 1.15); O.ring.position.set(L.x, TOP + .03, L.z); O.ring.scale.setScalar(st === 'pick' ? .001 : 1.05 + sin(T * 6) * .08); O.ring.material.opacity = b0?.mood === 'lost' ? .95 : .6; O.ring.material.color.set(b0?.mood === 'lost' ? '#ffb02e' : '#ff9fba'); }
    for (const h of H) { if (h.on) { h.m.position.set(h.x, .5 + sin(T * 2.4 + h.ph) * .06, h.z); h.m.rotation.y = sin(T * 1.6 + h.ph) * .6; h.m.scale.setScalar(1.1); } else if (h.m.visible) { h.t += dt; h.m.position.y += dt * 1.8; h.m.scale.setScalar(max(.001, 1.1 - h.t * 2.6)); if (h.t > .45) h.m.visible = false; } }
    for (const q of Y) { q.j = max(0, q.j - dt * 1.3); if (q.w.visible) { const s = sin(T * 24) * q.j; q.w.rotation.z = s * .1; q.w.scale.set(1.12 + s * .03, 1.12 - abs(s) * .07, 1.12); } if (q.m.visible) { q.born = min(1, (q.born ?? 0) + dt * 2.6); q.v = clamp((q.v ?? 1) + dt * (st === 'pick' && q !== near ? -4 : 4), .001, 1); const s = (st === 'show' || st === 'card' ? 1.2 : 1.25) * max(.01, back(q.born)) * q.v * (near === q && st !== 'show' ? 1.08 + sin(T * 7) * .03 : 1); q.m.scale.setScalar(s); if (st !== 'show' && st !== 'card') { q.m.position.y = TOP + sin(q.j * PI) * .22; q.m.rotation.y = -q.x * .16 + sin(T * 1.4 + q.i) * .12; } } }
    if (lab) { const on = near && near.m.visible && st === 'grab'; if (on) { const s = tr(DREAM[near.k][0]); if (lab.textContent !== s) lab.textContent = s; } c.putTag(lab, X + (near?.x || 0), 1.12, Z + (near?.z || 0), !!on); }
    stepPals(dt); stepBaby(dt); glide(dt);
  }

  /* ---------- 카메라 ---------- */
  const place = () => st === 'set' || st === 'done' ? 'set' : st === 'grab' || st === 'open' ? 'grab' : st === 'pick' ? 'pick' : st === 'show' && t < 2.5 ? 'solo' : st === 'show' || st === 'card' ? 'show' : camK || 'set';
  function goal() {
    const k = place(), w = SCR.w, h = SCR.h, v = tall(), low = h < 460; let p, a, r; if (k === 'set') { const q = tableW(n) / 2 + .08, e = $b('.scard'), y = e && !e.hidden ? e.offsetTop + e.offsetHeight : 90; p = [[-q, 0, 4.66], [q, 0, 4.66], [-q, 1.5, 1.6], [q, 1.5, 1.6]]; a = v ? .56 : .47; r = v ? [6, max(h * .24, y + 12), w - 6, h - 92] : [max(w * .35, 14 + (e?.offsetWidth || 0) + 14), low ? 40 : 60, w - (low ? 70 : 24), h - (low ? 12 : 36)]; }
    else if (k === 'grab') { const q = v ? 2.5 : 2.75; p = [[-q, 0, 7.75], [q, 0, 7.75], [-q, .2, 3], [q, .2, 3], [0, v ? .8 : 1.45, 2]]; a = v ? .92 : .66; r = v ? [4, h * .17, w - 4, h * .94] : [w * .1, low ? 8 : 60, w * .9, h - (low ? 8 : 30)]; }
    else if (k === 'pick') { const x = b0.x, z = b0.z, e = $b('.bpan'), ph = e && !e.hidden ? e.offsetHeight : 180; p = [[x - 1.15, 0, z + .5], [x + 1.15, 0, z + .5], [x - 1, 1.45, z - .3], [x + 1, 1.45, z - .3]]; a = .4; r = v ? [14, h * .16, w - 14, h - ph - 40] : [14 + (e?.offsetWidth || w * .3) + 24, low ? 14 : 80, w - 24, h - (low ? 14 : 50)]; }
    else if (k === 'solo') { p = v ? [[-.95, 0, 4.9], [1.2, 0, 4.9], [-.9, 1.5, 4], [1.1, 1.5, 4]] : [[-1.1, 0, 4.9], [1.2, 0, 4.9], [-1.3, 2.3, 3.7], [1.1, 1.5, 4]]; a = .2; r = v ? [16, h * .2, w - 16, h * .74] : [w * .2, low ? 14 : 60, w * .8, h - (low ? 76 : 130)]; }
    else { p = v ? [[-1.62, 0, 4.6], [1.62, 0, 4.6], [-1.5, 2.15, 2.6], [1.5, 2.15, 2.6]] : [[-2.75, 0, 4.7], [2.75, 0, 4.7], [-2.5, 2.1, 1.6], [2.5, 2.1, 1.6]]; a = .16; r = v ? [6, h * .2, w - 6, h * .8] : [w * .1, low ? 14 : 60, w * .9, h - (low ? 16 : 60)]; }
    return fitView(c.cam, p, a, r);
  }
  function glide(dt) { const k = place(); if (!cam || cam.w !== SCR.w || cam.h !== SCR.h || cam.k !== k) { const f = goal(), old = cam; cam = { f, w: SCR.w, h: SCR.h, k, l: old && old.k !== k ? old.l : [...f.l], e: old && old.k !== k ? old.e : [...f.e], sx: old?.sx || 0 }; } camK = k; const q = 1 - exp(-dt * 4.5), sx = k === 'grab' && tall() ? clamp((b0.x + L.x) * .14, -.3, .3) : 0; cam.sx += (sx - cam.sx) * (1 - exp(-dt * 2.4)); for (let i = 0; i < 3; i++) { cam.l[i] += (cam.f.l[i] - cam.l[i]) * q; cam.e[i] += (cam.f.e[i] - cam.e[i]) * q; } }
  function view(l, e) { if (!alive()) return false; if (!cam) glide(0); const s = shake > 0 ? sin(T * 72) * shake * .12 : 0; l.set(X + cam.l[0] + cam.sx, cam.l[1] + s, Z + cam.l[2]); e.set(X + cam.e[0] + cam.sx, cam.e[1] + s, Z + cam.e[2]); return true; }

  /* ---------- 나 ---------- */
  function act1(m) {
    const b = m.b; if (st === 'show' || st === 'card') { if (O.hat) { b.armL.rotation.set(-.5, .3, .5 + sin(T * 9) * .12); b.armR.rotation.set(0, 0, -2.3 - sin(T * 8) * .14); } return; }
    const lean = st === 'set' || st === 'done' ? .08 : .14; b.body.position.y -= .27; b.body.rotation.x = lean; b.legL.rotation.set(1.42 - lean, 0, .07); b.legR.rotation.set(1.42 - lean, 0, -.07); b.footL.rotation.set(.5, 0, 0); b.footR.rotation.set(.5, 0, 0); b.skirt?.rotation.set(-.35 * lean, 0, 0); const q = sin(T * 9) * .12 * (st === 'done' || st === 'open' ? 1.6 : st === 'grab' ? .6 : 0); b.armL.rotation.set(-1.05, .42 + q, 0); b.armR.rotation.set(-1.05, -.42 - q, 0); b.foreL?.rotation.set(-.5, .25, 0); b.foreR?.rotation.set(-.5, -.25, 0); b.head.rotation.x += .06;
    if (b0 && st !== 'show') { const a = atan2(X + b0.x - hero.x, Z + b0.z - hero.z); b.head.rotation.y += clamp(atan2(sin(a - hero.a), cos(a - hero.a)), -.6, .6); }
  }
  const MOW = [[-2.1, 3.75], [2.1, 3.75], [-2.1, 7.1], [2.1, 7.1], [0, 2.4]];
  return {
    start, stop, step, view, card, go, leave, check, put, press: () => [], fires: () => [], mow: () => alive() ? MOW.map(([x, z]) => ({ x: X + x, z: Z + z, r: 1.75 })) : [], get busy() { return st !== 'off'; }, get clear() { return alive(); }, tap: () => alive(), pose(m) { if (alive() && m.b?.armR) standing(m, () => act1(m)); },
    get st() { return st; }, set st(v) { st = v; t = 0; }, get t() { return t; }, set t(v) { t = v; }, get X() { return X; }, get Z() { return Z; }, get P() { return P; }, get F() { return F; }, get slot() { return slot; }, get L() { return L; }, get b() { return b0; }, get H() { return H; }, get Y() { return Y; }, get C() { return C; }, get Q() { return Q; }, get A() { return A; }, get got() { return got; }, get miss() { return miss; }, get snack() { return snack; }, get lv() { return lv; }, get dream() { return dream; }, get hold() { return hold; }, set hold(v) { hold = v; }, chooseGo, grabGo, to, DREAM,
  };
}
