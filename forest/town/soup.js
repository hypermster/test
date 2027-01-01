// 「새해 떡국 잔치」: 가래떡을 장단에 맞춰 썰고, 솥에서 국자로 딱 맞게 뜨고, 그림 쪽지를 풀어 고명을 올린다. 마지막엔 다 같이 거북 할아버지께 세배한다
import { SCR } from '../size.js';
import * as THREE from '../vendor/three.module.min.js';
import { MAT } from '../models.js';
import { SPOT } from '../neck.js';
import { tr } from '../lang.js';
import { music } from '../sound.js';
import { rnd, clamp, mix, pick, shuffle, fitter } from '../quest/kit.js';
import { layered } from './art.js';
import { festKit } from './festkit.js';
import { newYear } from './dawn.js';
import { TOPS, MOST, LV, marksOf, potWish, wish, holds, wrong, total, starsOf } from './souprule.js';
import { TAB, LAMPS, PIC, yardGeo, benchGeo, glowGeo, lidGeo, restGeo, boardGeo, knifeGeo, basketGeo, ropeGeo, markGeo, sliceGeo, starGeo, manduGeo, chiliGeo, pressGeo, brothGeo, foamGeo, ladleGeo, bowlGeo, dishGeo, trayGeo, topGeo, spoonGeo, padGeo, rugGeo, steam, stepGeo, gatGeo, beardGeo, pouchGeo, screenGeo } from './soupart.js'; import { reach, palm, standing } from './hand.js';
/* 눈이 쌓이지 않는 살림살이 (나뭇결은 그대로) */ const DRY = new THREE.MeshLambertMaterial({ vertexColors: true });
const { sin, cos, hypot, atan2, min, max, abs, PI, random, floor } = Math, TAU = PI * 2, ease = u => u * u * (3 - 2 * u), G5 = 2.39996;
export const SOUPS = ['쌀 떡국', '만두 떡국', '무지개 떡국'];
const PALS = ['rabbit', 'bear', 'cat', 'puppy', 'hamster', 'duck', 'sheep', 'penguin', 'fox', 'hedgehog', 'seal', 'squirrel', 'deer'], ZOO = { 0: 'hamster', 3: 'rabbit', 7: 'sheep', 10: 'puppy' };
const HI = ['배고파! 내 떡국은 뭐야?', '냄새가 정말 좋다!', '꼬르륵… 어서 먹고 싶어!', '두근두근, 내 차례다!'], YUM = ['후루룩! 따끈해!', '쫄깃쫄깃, 맛있어!', '냠냠, 배가 따뜻해!', '우아, 딱 내 입맛이야!'], TOO = ['앗, 너무 많아!', '이건 안 넣을래!'], BLESS = ['올해도 많이 웃으렴!', '아프지 말고 쑥쑥 크렴!', '사이좋게 지내렴!', '좋은 일만 가득하렴!'];
const PAINT = { rice: '#fffdf6', pink: '#ffb3c6', green: '#b9e6a0', mandu: '#ffffff', chili: '#ffffff' };
/* 떡을 썰 때마다 이어지는 가락 (내가 지은 것) */
const TUNE = [[67, 69, 72, 69, 67, 64, 67, 69, 72, 76, 74, 72], [72, 69, 67, 69, 72, 74, 72, 69, 67, 69, 72, 76, 74, 76, 79], [67, 69, 72, 74, 76, 74, 72, 69, 72, 74, 76, 79, 76, 74, 76, 74, 72, 74, 76, 79, 81, 79, 84]];
const HERO = [-2.5, -.7], KX = -.3, KY = .185, EL = [1.4, 4.35], BR = .69, BY = .775, MOUTH = .6;

export function makeSoup(c) {
  const { S, hero, sfx, burst, hint, icon, jump, turn, project } = c, fits = {}, M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E3 = new THREE.Euler(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), COL = new THREE.Color(), RAY = new THREE.Raycaster(), P2 = new THREE.Vector2();
  const kit = festKit(c, { key: 'soup', title: '새해 떡국 잔치', how: '떡을 썰고, 국자로 뜨고, 고명을 올려 친구들에게 떡국을 끓여 줘요!', fields: SOUPS, pics: [['d', 'd_spot'], ['d', 'd_sjar'], ['d', 'd_stable']], next: '{0}번 더 성공하면 선물 「{1}」!', lock: '앞의 떡국을 끓이면 열려요!', on: () => !!newYear(), real: '새해 잔치라 별을 더 받았어요!', gift: '떡국 잔치를 {0}번 열었어요! 선물 「{1}」, 꾸미기에서 놓아 보세요.', pay: [28, 38, 50] });
  let X = 0, Z = 0, W = null, G = null, O = {}, B = {}, yard = null, st = 'off', t = 0, T = 0, lv = 0, A = [], who = 0, ny = null, cam = null, camT = '', miss = 0, bad = 0, stray = 0, perfect = 0, exact = 0, neat = 0, shot = '', shake = 0, idle = 0, tipped = {};
  /* 썰기 */ let M = [], done = [], tc = 0, sp = 0, knife = 1, beat = -9, wallT = 0, spoiled = 0, pile = [], combo = 0;
  /* 뜨기와 고명 */ let P = [], air = [], ladle = null, hold = null, bowl = null, bowls = [], serve = 0, badge = [], peek = 0;
  /* 세배 */ let elder = null, bow = 0, bowT = 0, round = 0, call = 0, need = 0, doze = 0, gave = [], early = 0, pads = [];
  const L = () => LV[lv], tall = () => SCR.w < SCR.h, $b = q => kit.box?.querySelector(q), alive = () => st !== 'off' && st !== 'wait', soon = (s, f) => { const k = st; setTimeout(() => { if (st === k) f(); }, s * 1000); };

  /* ---------- 늘 서 있는 마당 ---------- */
  function start() {
    st = 'off'; [X, Z] = c.at.soup; W = c.world(); const put = (g, m, far) => { const o = far ? layered(new THREE.Mesh(g, m), far) : new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = m === MAT.soft || m === DRY; o.position.set(X, 0, Z); W.add(o); return o; };
    yard = put(yardGeo(), MAT.soft, .12); B = { bench: put(benchGeo(), DRY, .12), glow: put(glowGeo(), new THREE.MeshBasicMaterial({ vertexColors: true })), lid: put(lidGeo(), DRY), rest: put(restGeo(), DRY, .14) }; B.glow.userData.own = true; B.lid.position.y = .88;
    for (const [x, z, r] of [[0, 0, 1.25], [-2, 0, .9], [-3, 0, .9], [2, 0, .9], [3, 0, .9], [-3.6, -2.7, .8], [-2.4, -2.7, .8], [-1.2, -2.9, .8], [0, -2.9, .8], [1.2, -2.9, .8], [2.4, -2.9, .8], [3.6, -2.7, .8]]) c.hard.push({ x: X + x, z: Z + z, r });
    c.place({ id: 'soup', x: X, z: Z + 2.9, r: 2.3, y: 3.1, tx: X, tz: Z, h: 4.2, name: '가마솥 마당', label: '떡국 잔치 열기', icon: 'heart', run: card });
  }
  function card() { if (st !== 'off') return; ny = newYear(); kit.card(go, () => ny ? `<p class="sit2 ny">${tr(ny.moon ? '설날이에요! 새해 복 많이 받아요!' : '{0}년 새해예요! 떡국 먹고 한 살 더!', ny.y)}</p>` : ''); }

  /* ---------- 시작과 끝 ---------- */
  const mesh = (g, m = DRY, on = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = m === DRY; o.frustumCulled = false; o.visible = on; G.add(o); return o; };
  const many = (g, n) => { const o = new THREE.InstancedMesh(g, MAT.food, n); o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; o.count = 0; o.setColorAt(0, COL.set('#fff')); G.add(o); return o; };
  async function go(level) {
    if (st !== 'off') return; c.stopWalk(); st = 'wait'; t = 0; lv = level; ny = newYear(); const w = W = c.world(); document.body.classList.add('inderby', 'insoup'); const n = L().guests, zoo = ny && ZOO[(ny.y - 2020) % 12]; let N = shuffle(PALS); if (S.mate && PALS.includes(S.mate)) N = [S.mate, ...N.filter(k => k !== S.mate)]; N = shuffle(N.slice(0, n)); if (zoo) N = [zoo, ...N.filter(k => k !== zoo)].slice(0, n); await c.need([...N, 'turtle']); if (c.world() !== w || st !== 'wait') return;
    miss = bad = stray = perfect = exact = neat = who = round = early = 0; shot = ''; shake = idle = 0; tipped = {}; cam = null; camT = ''; bowls = []; air = []; P = []; pile = []; gave = []; badge = []; bow = 0; ladle = hold = bowl = null;
    G = new THREE.Group(); W.add(G); O = { board: mesh(boardGeo()), knife: mesh(knifeGeo()), basket: mesh(basketGeo()), press: mesh(pressGeo()), rope: mesh(ropeGeo(), MAT.food), broth: mesh(brothGeo(), MAT.food), ladle: mesh(ladleGeo(), DRY, false), tray: mesh(trayGeo()), spoon: mesh(spoonGeo(), DRY, false), soups: many(brothGeo(), 6), slice: many(sliceGeo(), 70), star: many(starGeo(), 70), mandu: many(manduGeo(), 24), chili: many(chiliGeo(), 6), foam: many(foamGeo(), 14), mark: many(markGeo(), 26) }; for (const k of TOPS) O[k] = many(topGeo(k), 44); O.fog = [steam(), steam()]; for (const m of O.fog) { m.visible = false; G.add(m); } O.bowls = Array.from({ length: n }, () => mesh(bowlGeo(), DRY, false)); O.dish = TOPS.slice(0, L().tops).map(() => mesh(dishGeo())); for (const k of ['broth', 'soups', 'foam', 'mark']) O[k].castShadow = false;
    B.lid.visible = B.rest.visible = false; const y = TAB.y; O.board.position.set(X - 2.5, y, Z - .1); O.board.scale.set(.76, 1, .8); O.press.position.set(X - 1.6, y, Z - .1); O.basket.position.set(X - 3.24, y, Z + .02); O.basket.scale.setScalar(.92); O.knife.rotation.y = .12; O.broth.position.set(X, BY, Z); O.broth.scale.set(BR, 1, BR); O.tray.position.set(X + 2.4, 0, Z + .98); O.dish.forEach((d, i) => d.position.set(X + dishX(i), .585, Z + .98));
    const past = {}; A = N.map((k, i) => { const q = { i, who: k, say: 0, zoo: k === zoo, w: 0, path: [], ph: rnd(TAU), pot: potWish(lv, i) }; Object.assign(q, wish(lv, i, past)); past[i] = q.A; const b = q.b = c.addAnimal(k, X + 1.15 + i * .72, Z - 1.75 - i % 2 * .3); b.a = 0; q.tag = kit.tag(); const live = b.m.userData.live; if (live) live.act = () => act(q); return q; });
    M = marksOf(lv).map(v => v * L().beat); done = M.map(() => 0); tc = -4 * L().beat - 1.2; beat = -9; knife = 1; spoiled = combo = 0; sp = .43 * .62 / L().beat; if (lv) sp = .5 * .62 / L().beat;
    hero.x = X + HERO[0]; hero.z = Z + HERO[1]; hero.a = 0; hero.y = 0; hero.sp = 0; kit.away([...N, 'turtle'], X, Z + 1, 9); kit.bare(X, Z, tall() ? 5 : 9, 24);
    kit.ui('dawnui soupui', `<div class="lpad" data-pad></div><p class="dt"><span class="dfs">${A.map(q => `<i data-f="${q.i}"><img alt="" src="${c.thumb('a', q.who)}"></i>`).join('')}</span></p><div class="scard" hidden></div><button class="btn sgo" hidden>${tr('다 됐어요!')}</button>`, leave);
    const pad = $b('[data-pad]'); pad.onpointerdown = e => { e.preventDefault(); down(e); try { pad.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } }; pad.onpointermove = e => { if (hold?.id === e.pointerId) { hold.x = e.clientX; hold.y = e.clientY; } }; pad.onpointerup = pad.onpointercancel = e => { if (hold?.id === e.pointerId) lift(); }; $b('.sgo').onclick = () => give();
    music(-1); st = 'in'; t = 0; c.save(); c.lit(); sfx.friend(3); kit.note(`<b>${tr(SOUPS[lv])}</b><span>${tr('첫째! 장단에 맞춰 떡을 썰어요.')}</span>`); c.snapCam();
  }
  const dishX = i => { const n = L().tops, w = n > 4 ? .35 : n > 3 ? .47 : .56; return 2.4 + (i - (n - 1) / 2) * w; };
  function clean() {
    for (const q of [...A, elder].filter(Boolean)) { q.b.trk?.stop?.(); q.tag?.remove(); for (const o of q.worn || []) o.removeFromParent(); const live = q.b.m.userData.live; if (live) live.act = null; q.b.m.removeFromParent(); c.free(q.b.m); } A = []; elder = null; for (const e of badge) e.remove(); badge = [];
    if (G) { G.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); for (const m of O.fog) { m.geometry.dispose(); m.material.dispose(); } G.removeFromParent(); } G = null; O = {}; hold = ladle = bowl = null; kit.shut(); kit.bare(); document.body.classList.remove('inderby', 'insoup'); hero.y = 0; hero.cheer = 0; hero.sp = 0; if (hero.m) { hero.m.g.rotation.x = hero.m.g.rotation.z = 0; } if (B.lid) B.lid.visible = B.rest.visible = true;
  }
  function leave() { clean(); st = 'off'; kit.recall(); hero.x = X; hero.z = Z + 3; hero.a = 0; music(-1); c.tune(); c.lit(); c.snapCam(); }
  function stop() { if (st !== 'off') { clean(); kit.lose(); } kit.forget(); st = 'off'; yard = null; B = {}; }

  /* ---------- 손가락 ---------- */
  function spot(x, y, h) { P2.set(x / SCR.w * 2 - 1, 1 - y / SCR.h * 2); RAY.setFromCamera(P2, c.cam); const { origin: o, direction: d } = RAY.ray, k = (h - o.y) / d.y; return [o.x + d.x * k - X, o.z + d.z * k - Z]; }
  function down(e) { idle = 0; if (st === 'cut') { chop(min(.05, max(0, (performance.now() - wallT) / 1000))); return; } if (hold) return; hold = { id: e.pointerId, x: e.clientX, y: e.clientY }; /* 손을 대면 알림이 비켜 준다 */ if (/pot|top/.test(st) && t > .6) c.$('msg').classList.add('off'); if (st === 'pot') dip(); else if (st === 'top') { tapTop(e.clientX, e.clientY); hold = null; } }
  function lift() { hold = null; if (st === 'pot') scoop(); }
  function fly(x, y, z, s, col) { const e = document.createElement('div'); e.className = 'tag dfly sfly'; if (col) e.style.color = col; e.textContent = s; c.$('tags').append(e); c.putTag(e, x, y, z, true); setTimeout(() => e.remove(), 1000); }

  /* ---------- 첫째: 떡 썰기 ---------- */
  const markX = i => -2.5 + KX - (tc - M[i]) * sp;
  /* 칼이 내려온다. 가장 가까운 분홍 줄과 얼마나 맞았을까 */
  function chop(late = 0) {
    if (st !== 'cut' || knife < .3) return; knife = 0; const now = tc + late; let j = -1, d = 9; M.forEach((m, i) => { if (!done[i] && abs(now - m) < abs(d)) { d = now - m; j = i; } }); const gap = j < 0 ? 1 : min(M[j] - (M[j - 1] ?? -9), (M[j + 1] ?? 99) - M[j]), ok = min(.21, gap * .47);
    if (j < 0 || abs(d) > ok) { stray++; spoiled = 1; combo = 0; sfx.knock(-2); return; } const f = abs(d) <= (lv ? .085 : .1) && !spoiled ? 2 : 1; spoiled = 0; slice(j, f);
  }
  function slice(j, f) {
    done[j] = f || -1; const x = -2.5 + KX - .06, k = f === 2 ? 'star' : 'slice', a = pile.length, r = .04 + .062 * Math.sqrt(a % 14), y = TAB.y + .1 + floor(a / 14) * .07 + (14 - a % 14) * .004; const p = { k, x, y: TAB.y + KY, z: -.1, a: rnd(TAU), tilt: f ? rnd(-.25, .25) : .7, s: f ? .1 : .088, c: PAINT.rice }; pile.push(p); air.push({ p, t: 0, T: .42, h: .34, x0: p.x, y0: p.y, z0: p.z, x1: -3.24 + cos(a * G5) * r, y1: y, z1: .02 + sin(a * G5) * r, sp: 9 });
    const n = TUNE[lv][j]; if (f) { sfx.note(n, .32); sfx.knock(2); combo++; if (f === 2) { perfect++; burst(X + x + .06, TAB.y + .3, Z - .05, 7, 'star', ['#ffe48a', '#fff', '#ffc93c'], 2.2, .13); } fly(X + x + .1, TAB.y + .62, Z, tr(f === 2 ? '딱!' : '좋아!'), f === 2 ? '#ffe48a' : '#ffffff'); shake = f === 2 ? .1 : .05; if (combo && combo % 6 === 0) sfx.cheer(); } else { bad++; combo = 0; sfx.soft(n - 12, .2); knife = .2; }
  }
  function stepCut(dt) {
    tc += dt; const b = L().beat, k = floor(tc / b + 1e-6), end = M[M.length - 1]; if (k !== beat) { beat = k; if (k >= -4 && tc < end + b * .5) { sfx.soft(k & 3 ? 43 : 36, .12); if (k < 0) { sfx.knock(k === -1 ? 3 : 0); const e = document.createElement('div'); kit.note(''); e.remove(); fly(X - 2.8, TAB.y + .72, Z, String(-k), '#ffe48a'); } else if (k % 4 === 2) sfx.click(); } }
    M.forEach((m, i) => { const g = min(m - (M[i - 1] ?? -9), (M[i + 1] ?? 99) - m); if (!done[i] && tc - m > min(.21, g * .47)) slice(i, 0); });
    if (tc > end + .9) { st = 'drop'; t = 0; O.rope.visible = O.press.visible = O.board.visible = O.knife.visible = false; const n = done.filter(v => v === 2).length; kit.note(`<b>${tr('떡 {0}쪽!', M.length)}</b><span>${tr(n ? '별 모양 떡이 {0}쪽 나왔어요.' : '이제 솥에 퐁당!', n)}</span>`); sfx.win(); pile.forEach((p, i) => { air.push({ p, t: -.75 - i * .035, T: .7, h: 1.3, x0: p.x, y0: p.y, z0: p.z, x1: rnd(-.42, .42), y1: BY, z1: rnd(-.4, .4), sp: 12, end: () => { p.gone = 1; if (i % 3 === 0) sfx.bubble(); burst(X + air.lastX, BY + .05, Z, 2, 'drop', ['#fff3cf', '#fff'], 1.6, .07); } }); }); }
  }

  /* ---------- 둘째: 국자로 뜨기 ---------- */
  const cur = () => A[who];
  function potGo() {
    st = 'pot'; t = 0; idle = 0; const q = cur(), n = Object.entries(q.pot); P = []; const pool = []; for (const [k, v] of n) for (let i = 0; i < v + 2; i++) pool.push(k); for (const k of L().pot) while (pool.length < 10 || pool.filter(z => z === k).length < 2) pool.push(k); for (let i = 0; i < L().chili; i++) pool.push('chili'); shuffle(pool).forEach((k, i) => P.push(newBit(k, i))); ladle = { x: .46, y: BY + .1, z: -.12, st: 'rest', t: 0, got: [] }; bowl = { q, x: 1.62, y: TAB.y, z: .12, pot: [], top: [], soup: 1 }; bowls.push(bowl); potCard(); kit.note(''); $b(`[data-f="${q.i}"]`)?.classList.add('now');
    if (!q.came) { q.came = 1; walk(q, [[1.4, -1.75], [3.06, -1.02]]); kit.talk(q, tr(q.zoo ? '올해는 내 해야! 새해 복 많이 받아!' : HI[(who + lv) % HI.length]), 2.6); } if (!tipped.pot) { tipped.pot = 1; hint(tr('솥을 꾹 누르고 끌면 국자에 담겨요. 손을 떼면 그릇에 부어요!'), 6); } sfx.bubble();
  }
  const newBit = (k, i = random() * 12) => { const a = i * G5, r = .12 + .42 * Math.sqrt((i % 13) / 13); return { k, star: k === 'rice' && random() < perfect / M.length, x: cos(a) * r, z: sin(a) * r, y: -.25 - random() * .3, a: rnd(TAU), v: rnd(.12, .24) * (random() < .5 ? 1 : .7), ph: rnd(TAU), st: 'pot' }; };
  const inBowl = () => { const n = {}; for (const p of bowl.pot) n[p.k] = (n[p.k] || 0) + 1; return n; };
  function potCard() { const q = cur(), have = inBowl(), e = $b('.scard'); e.hidden = false; e.className = 'scard pot'; e.innerHTML = `<img class="who" alt="" src="${c.thumb('a', q.who)}"><div>${Object.entries(q.pot).map(([k, v]) => `<span class="chip">${Array.from({ length: v }, (_, i) => `<i class="${i < (have[k] || 0) ? 'on' : ''}">${PIC[k]}</i>`).join('')}</span>`).join('')}</div>`; }
  function dip() { const l = ladle; if (!l || l.st !== 'rest') { hold = null; return; } const [x, z] = spot(hold.x, hold.y, BY + .05); if (hypot(x, z) > BR + .45) { hold = null; return; } l.st = 'in'; l.t = 0; sfx.drip(); }
  function scoop() { const l = ladle; if (!l || l.st !== 'in') return; l.t = 0; l.st = l.got.length ? 'pour' : 'rest'; if (l.got.length) { sfx.wet(); l.was = [l.x, l.y, l.z]; } }
  /* 국자에 담긴 것이 그릇으로: 바라던 것이면 담기고, 아니면 퐁 되돌아간다 */
  function drop1(p) {
    const q = cur(), n = inBowl()[p.k] || 0, l = ladle, ok = n < (q.pot[p.k] || 0), i = bowl.pot.length, r = .08 + .05 * Math.sqrt(i) * (i ? 1.5 : 0), x1 = cos(i * G5) * r, z1 = sin(i * G5) * r; l.all = (l.all ?? true) && ok;
    if (ok) { p.st = 'bowl'; bowl.pot.push(p); air.push({ p, t: 0, T: .3, h: .16, x0: l.x, y0: l.y, z0: l.z, x1: bowl.x + x1, y1: bowl.y + .25, z1: bowl.z + z1, sp: 3, end: () => { p.dx = x1; p.dz = z1; p.x = p.z = 0; } }); sfx.note(72 + [0, 2, 4, 7, 9, 12, 14][min(6, i)], .2); soon(.24, () => potCard()); }
    else { p.st = 'air'; air.push({ p, t: 0, T: .7, h: .8, x0: l.x, y0: l.y, z0: l.z, x1: rnd(-.3, .3), y1: BY, z1: rnd(-.3, .3), sp: 9, end: () => { p.st = 'pot'; p.y = 0; burst(X + p.x, BY + .05, Z + p.z, 5, 'drop', ['#fff3cf', '#fff'], 1.8, .07); sfx.bubble(); } }); if (!l.no) { l.no = 1; miss++; sfx.boing(); kit.talk(q, tr(q.pot[p.k] ? TOO[0] : p.k === 'chili' ? '앗, 매워! 고추는 빼 줘!' : TOO[1]), 1.8); q.shake = .7; } }
  }
  function stepPot(dt) {
    const l = ladle; l.t += dt; const go2 = (x, y, z, k) => { l.x += (x - l.x) * min(1, dt * k); l.y += (y - l.y) * min(1, dt * k); l.z += (z - l.z) * min(1, dt * k); };
    if (l.st === 'in') { if (hold) { let [x, z] = spot(hold.x, hold.y, BY + .05); const r = hypot(x, z), R = BR - .17; if (r > R) { x *= R / r; z *= R / r; } go2(x, BY - .01, z, 16); } if (l.y < BY + .12) for (const p of P) if (p.st === 'pot' && l.got.length < 3 && hypot(p.x - l.x, p.z - l.z) < .165) { p.st = 'ladle'; p.n = l.got.length; l.got.push(p); sfx.pop(); if (l.got.length === 3) hint(tr('국자가 가득 찼어요. 손을 떼요!'), 1.8); } }
    else if (l.st === 'pour') { const k = min(1, l.t / .42); l.x = mix(l.was[0], bowl.x - .24, ease(k)); l.z = mix(l.was[2], bowl.z - .04, ease(k)); l.y = mix(l.was[1], 1.12, ease(min(1, k * 1.6))); l.tip = max(0, min(1, (l.t - .38) / .15)); const n = l.got.length; if (n && l.t > .46 + (l.out || 0) * .13) { l.out = (l.out || 0) + 1; drop1(l.got.shift()); } if (!n && l.t > .7 + (l.out || 0) * .13) { if (l.all) exact++; l.st = 'rest'; l.t = 0; l.out = l.no = 0; l.all = undefined; full(); } }
    else { l.tip = max(0, (l.tip || 0) - dt * 5); go2(.46, BY + .02, -.12, 7); }
    /* 떡은 솥 안을 천천히 돈다. 서로 너무 겹치면 살짝 비켜 선다 */
    for (const p of P) { if (p.st !== 'pot') continue; p.y = min(0, p.y + dt * .5); const r = hypot(p.x, p.z) || .01, a = atan2(p.z, p.x) + p.v * dt * (st === 'pot' ? 1 : .4), R = clamp(r + sin(T * .7 + p.ph) * dt * .05, .08, BR - .14); p.x = cos(a) * R; p.z = sin(a) * R; p.a += p.v * dt * 1.4; for (const o of P) if (o !== p && o.st === 'pot') { const dx = p.x - o.x, dz = p.z - o.z, d = hypot(dx, dz); if (d < .2 && d > .001) { p.x += dx / d * (.2 - d) * dt * 2.2; p.z += dz / d * (.2 - d) * dt * 2.2; } } }
    if (st === 'pot') { idle += dt; if (idle > 8 && !hold) { idle = 0; hint(tr('그림에 있는 것만, 딱 그만큼 떠 줘요!'), 3.4); } }
  }
  function full() { const q = cur(), n = inBowl(); if (st !== 'pot' || Object.entries(q.pot).some(([k, v]) => (n[k] || 0) < v)) { const left = P.filter(p => p.st === 'pot'); for (const [k, v] of Object.entries(q.pot)) if ((n[k] || 0) < v && left.filter(p => p.k === k).length < v - (n[k] || 0)) P.push(newBit(k)); return; } st = 'slide'; t = 0; hold = null; sfx.bloom(); burst(X + bowl.x, 1.1, Z + bowl.z, 10, 'star', undefined, 2.4, .14); }

  /* ---------- 셋째: 그림 쪽지와 고명 ---------- */
  const seen = () => Object.fromEntries(A.slice(0, who).map(q => [q.i, q.A])), counts = () => { const o = {}; for (const p of bowl.top) o[p.k] = (o[p.k] || 0) + 1; return o; };
  const chip = (q, i) => { const p = k => `<i>${PIC[k]}</i>`; return `<span class="chip" data-q="${i}">${q.k === 'n' ? p(q.a).repeat(q.v) : q.k === 'no' ? `<i class="no">${PIC[q.a]}</i>` : q.k === 'eq' ? `${p(q.a)}<b>=</b>${p(q.b)}` : q.k === 'up' ? `${p(q.a)}<b>=</b>${p(q.b)}<b>+1</b>` : q.k === 'sum' ? `${p('bowl')}<b>= ${q.v}</b>` : `${p(q.a)}<b>=</b><button data-as="${q.who}" data-t="${q.a}"><img alt="" src="${c.thumb('a', A[q.who].who)}">${p(q.a)}</button>`}</span>`; };
  function topCard() { const q = cur(), e = $b('.scard'); e.hidden = false; e.className = 'scard'; e.innerHTML = `<img class="who" alt="" src="${c.thumb('a', q.who)}"><div>${q.C.map(chip).join('')}</div>`; e.onclick = v => { const b = v.target.closest('[data-as]'); if (b) look(+b.dataset.as); }; marks(); }
  /* 앞 친구의 그릇을 잠깐 다시 본다 */
  function look(i) { sfx.pop(); $b('.speek')?.remove(); const q = A[i], e = document.createElement('div'); e.className = 'speek'; e.innerHTML = `<img alt="" src="${c.thumb('a', q.who)}"><span>${TOPS.filter(k => q.A[k]).map(k => `<i>${PIC[k]}</i>`.repeat(q.A[k])).join('')}</span>`; $b('.scard').append(e); peek = 2.6; }
  /* 첫 단계에서는 맞은 쪽지에 바로 표시가 된다 */
  function marks() { const q = cur(); if (lv || st !== 'top') return; const o = counts(), p = seen(); q.C.forEach((k, i) => $b(`[data-q="${i}"]`)?.classList.toggle('ok', holds(k, o, p) && (k.k !== 'no' || total(o) > 0))); }
  function topGo() {
    st = 'top'; t = 0; idle = 0; topCard(); $b('.sgo').hidden = false; badge = O.dish.map(() => { const e = c.bubble(''); e.classList.add('dtag', 'snum'); return e; }); if (!tipped.top) { tipped.top = 1; hint(tr('그림 쪽지대로 고명을 올려요. 그릇을 누르면 하나 내려와요!'), 6); } else if (cur().C.some(q => q.k === 'as') && !tipped.as) { tipped.as = 1; hint(tr('얼굴을 누르면 그 친구 그릇을 다시 볼 수 있어요!'), 5); }
  }
  const seatOf = i => i ? [cos(i * 1.047) * .19, sin(i * 1.047) * .17] : [0, 0];
  function tapTop(x, y) {
    let j = -1, d = 48; O.dish.forEach((m, i) => { const [a, b] = project(X + dishX(i), .66, Z + .98), e = hypot(a - x, (b - y) * .8); if (e < d) { d = e; j = i; } }); if (j >= 0) return add(TOPS[j]);
    const [a, b] = project(X + bowl.x, bowl.y + .28, Z + bowl.z), r = abs(project(X + bowl.x + .4, bowl.y + .28, Z + bowl.z)[0] - a); if (hypot(a - x, b - y) < r * 1.25 && bowl.top.length) { let m = null, n = 1e9; for (const p of bowl.top) { const [u, v] = project(X + bowl.x + p.dx, bowl.y + .28, Z + bowl.z + p.dz), e = hypot(u - x, v - y); if (e < n) { n = e; m = p; } } off(m); }
  }
  function add(k) { if (st !== 'top') return; idle = 0; const o = counts(); if ((o[k] || 0) >= 3 || bowl.top.length >= MOST) { sfx.no(); shake = .06; hint(tr('더는 못 올려요!'), 1.6); return; } const used = new Set(bowl.top.map(p => p.n)); let n = 0; while (used.has(n)) n++; const [dx, dz] = seatOf(n), p = { k, n, dx, dz, a: rnd(TAU), s: 1.12 }; bowl.top.push(p); const i = TOPS.indexOf(k); air.push({ p, t: 0, T: .3, h: .3, x0: dishX(i), y0: .68, z0: .98, x1: bowl.x + dx, y1: bowl.y + .285, z1: bowl.z + dz, sp: 6 }); sfx.note(67 + [0, 2, 5, 7, 9, 12][i], .16); marks(); num(); }
  function off(p) { if (st !== 'top') return; bowl.top = bowl.top.filter(q => q !== p); air = air.filter(q => q.p !== p); const i = TOPS.indexOf(p.k), g = { ...p, ghost: 1 }; pile.push(g); air.push({ p: g, t: 0, T: .3, h: .3, x0: bowl.x + p.dx, y0: bowl.y + .28, z0: bowl.z + p.dz, x1: dishX(i), y1: .66, z1: .98, sp: 6, end: () => { g.gone = 1; } }); sfx.pop(); marks(); num(); }
  function num() { const o = counts(); badge.forEach((e, i) => { const n = o[TOPS[i]] || 0; e.textContent = n || ''; e.classList.toggle('has', !!n); }); }
  function give() {
    if (st !== 'top' || air.length) return; idle = 0; const q = cur(), o = counts(), L1 = wrong(q.C, o, seen()); if (!total(o) || L1.length) { miss++; q.tries = (q.tries || 0) + 1; sfx.no(); q.shake = .8; kit.talk(q, tr(!total(o) ? '고명도 올려 줘!' : L1[0] === -1 && L1.length === 1 ? '쪽지에 없는 게 있어!' : '음, 쪽지를 다시 봐 줄래?'), 2.2); for (const i of L1) { const e = $b(`[data-q="${i}"]`); if (e) { e.classList.remove('bad'); void e.offsetWidth; e.classList.add('bad'); } } return; }
    if (!q.tries) neat++; q.ok = 1; st = 'eat'; t = 0; $b('.sgo').hidden = true; $b('.scard').hidden = true; for (const e of badge) e.remove(); badge = []; const f = $b(`[data-f="${q.i}"]`); f?.classList.remove('now'); f?.classList.add('on'); sfx.win(); hero.cheer = .9; kit.talk(q, tr(YUM[(who + lv) % YUM.length]), 2.4); burst(X + bowl.x, 1.25, Z + bowl.z, 16, 'heart', ['#ff8fb0', '#ffd0de', '#fff'], 2.8, .17);
  }
  function stepEat(dt) {
    const q = cur(); if (t < 1.75) { bowl.soup = max(.12, 1 - t / 1.9); if (floor(t / .38) !== floor((t - dt) / .38)) sfx.munch(); } else if (!q.aged) { q.aged = 1; bowl.soup = .12; jump(q.b); sfx.friend(who * 2); fly(X + q.b.x - X, 1.95, Z + q.b.z - Z, tr('한 살 더!'), '#ffe48a'); burst(q.b.x, 1.3, q.b.z, 14, 'star', undefined, 3, .17); }
    if (t > 2.5) { const n = who, spots1 = [[-3.32, -1], [-2.5, -1.02], [-1.68, -1], [-2.92, -1.72], [-2.08, -1.72]]; q.seat = spots1[n]; if (n + 1 < A.length) { walk(q, [[3.06, -1.95], [-1.2, -2.05], q.seat]); const k = bowl, to = [q.seat[0], .02]; k.pot = []; k.top = []; air.push({ p: { hide: 1 }, bowl: k, t: -.2, T: 1, h: .9, x0: k.x, y0: k.y, z0: k.z, x1: n < 3 ? to[0] : to[0], y1: TAB.y, z1: n < 3 ? -.12 : .22 }); who++; potGo(); } else { st = 'fade'; t = 0; c.flash(() => { if (st === 'fade') bowGo(); }); } }
  }

  /* ---------- 마지막: 세배 ---------- */
  function wearOld(b) { const m = b.m, bone = m.bones?.head, a = bone?.userData.at, s = SPOT.turtle; if (!bone || !a) return []; const hat = new THREE.Mesh(gatGeo(), DRY), be = new THREE.Mesh(beardGeo(), DRY); hat.position.set(0, s.top[0] - a.y - .02, s.top[1] - a.z - .02); hat.scale.setScalar(.82); hat.rotation.x = .06; be.position.set(0, .56 - a.y, .86 - a.z); be.scale.setScalar(.9); for (const o of [hat, be]) { o.castShadow = true; o.frustumCulled = false; bone.add(o); } return [hat, be]; }
  function bowGo() {
    st = 'bow'; t = 0; bow = bowT = 0; round = 0; hold = null; for (const o of bowls) o.gone = 1; bowls = []; bowl = null; P = []; air = []; pile = []; ladle = null; for (const k of ['ladle', 'tray', 'spoon', 'basket']) O[k].visible = false; for (const d of O.dish) d.visible = false; B.lid.visible = true; O.broth.visible = false; $b('.dt').hidden = true; music('home', true);
    const seats = tall() ? [[-.32, 5.1], [-1.4, 4.98], [-.58, 4.02], [-1.66, 3.9], [-.86, 3.05], [-1.92, 2.98]] : [[-.4, 5], [-1.65, 5.05], [-2.85, 4.95], [-.85, 3.75], [-2.05, 3.8], [-3.2, 3.7]], all = [null, ...A], rug = mesh(rugGeo()); rug.position.set(X - (tall() ? .05 : .45), 0, Z + 4.1); if (!tall()) rug.scale.x = 1.22; O.rug = rug; pads = all.map((q, i) => { const [x, z] = seats[i], m = mesh(padGeo(i % 5)); m.position.set(X + x, .05, Z + z); return [x, z, m]; }); A.forEach((q, i) => { q.path = []; q.b.trk?.stop?.(); [q.b.x, q.b.z] = [X + pads[i + 1][0], Z + pads[i + 1][1]]; q.b.a = PI / 2 - .25; q.say = 0; }); hero.x = X + pads[0][0]; hero.z = Z + pads[0][1]; hero.a = PI / 2 - .25; hero.cheer = 0;
    const s = mesh(screenGeo()); s.position.set(X + .1, 0, Z + 2.2); s.scale.setScalar(1.15); O.screen = s; const m = mesh(padGeo(5)); m.position.set(X + EL[0], .05, Z + EL[1]); m.scale.set(1.35, 1.5, 1.35); O.throne = m; const b = c.addAnimal('turtle', X + EL[0], Z + EL[1], { look: {} }); b.a = -PI / 2 + .55; b.y = .25; elder = { b, i: 9, say: 0, tag: kit.tag(), who: 'turtle' }; elder.worn = wearOld(b); const live = b.m.userData.live; if (live) live.act = nod; kit.bare(X, Z + 3, tall() ? 4 : 7, 22); c.lit(); c.snapCam(); cam = null; nextBow(true);
  }
  function nextBow(first) { call = 0; bowT = 0; doze = lv && round ? 1 : 0; need = doze ? rnd(3, 4.4) : rnd(1.7, 2.4); kit.talk(elder, tr(first ? '허허, 어서들 오너라!' : '한 번 더 받아 볼까?'), 2.6); kit.note(`<b>${tr('세배')}</b><span>${tr('꾹 누르고 있다가, 할아버지가 부르면 손을 떼요!')}</span>`); soon(3.4, () => { if (!bowT) kit.note(''); }); }
  function stepBow(dt) {
    const h = !!hold || c.input.fire; bow = clamp(bow + (h ? dt * 2.1 : -dt * 2.6), 0, 1);
    if (!call) { if (bow > .92) { if (!bowT) { kit.note(''); sfx.soft(48, .5); } bowT += dt; if (doze && bowT > .7 && bowT < .7 + dt * 1.5) kit.talk(elder, tr('음냐… 쿨쿨…'), need); if (bowT > need) { call = .001; sfx.friend(4); kit.talk(elder, tr(doze ? '어이쿠, 깜빡 졸았구나! 이제 일어나렴!' : '그래그래, 이제 일어나렴!'), 2.6); kit.note(`<b>${tr('지금 일어나요!')}</b>`, 'win'); } } else if (!h && bowT > .15) { bowT = 0; early++; miss++; sfx.boing(); const q = pick(A); kit.talk(q, tr('앗, 아직이야!'), 1.6); hint(tr('할아버지가 부를 때까지 꾹 눌러요!'), 2.6); } }
    else { call += dt; if (bow < .25) { if (call < 1.3) perfect += 2; round++; hero.cheer = .5; for (const q of A) if (random() < .6) jump(q.b); sfx.cheer(); kit.note(''); if (round >= (lv ? 2 : 1)) { st = 'gift'; t = 0; } else { bowT = 0; call = -1; soon(.9, () => nextBow()); } } else if (call > 3 && floor(call) !== floor(call - dt)) hint(tr('이제 손을 떼도 돼요!'), 1.6); }
    if (call < 0) call = -1;
  }
  function gifts() { gave = [...A, null].map((q, i) => { const m = mesh(pouchGeo(i)); m.visible = false; return { m, q, d: .5 + i * .22 }; }); elder.say = 0; kit.talk(elder, tr(BLESS[floor(random() * BLESS.length)]), 3.4); }
  /* 사진 찍을 자리: 할아버지를 가운데 두고 두 줄로 */
  const HAND = new THREE.Vector3(), AIM = new THREE.Vector3(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion();
  function pose() {
    st = 'photo'; t = 0; hero.cheer = 0; music('joy', true); const n = A.length, w = tall() ? 1 : 1.15, back = n === 3 ? [[-.62, 3.4], [.72, 3.4]] : [[-.62, 3.35], [.42, 3.35], [1.44, 3.35]], seats = [...back, ...(n > 4 ? [[.72, 4.72], [1.66, 4.66]] : [[1.22, 4.75]])], ex = n > 4 ? -.28 : .04, sm = mesh(stepGeo()); sm.position.set(X, .05, Z + 3.4); sm.scale.x = tall() ? 1 : 1.15; A.sort((a, b) => (HEAD[b.who] || 1.4) - (HEAD[a.who] || 1.4)); A.forEach((q, i) => { [q.b.x, q.b.z] = [X + seats[i][0] * w, Z + seats[i][1]]; q.b.a = 0; q.b.y = i < back.length ? .43 : .05; q.say = 0; }); hero.x = X - (n > 4 ? 1.5 : 1.3) * w; hero.z = Z + 4.75; hero.a = 0; const e = elder.b; e.x = X + ex; e.z = Z + 4.6; e.a = 0; e.y = .25; elder.say = 0; O.throne.position.set(X + ex, .05, Z + 4.6); for (const p of pads) p[2].visible = false; for (const g of gave) { const a = g.q ? g.q.b : hero; const i = gave.indexOf(g), k = i - (gave.length - 1) / 2; g.m.position.set(X + k * .62, .08, Z + 5.42 - abs(k) * .06); g.m.rotation.y = 0; } c.snapCam();
  }
  function finish() { st = 'card'; const n = miss + floor(bad / 4) + floor(stray / 5), n3 = starsOf(lv, n); kit.finish({ win: true, n3, lv, plus: floor(perfect / 2) + exact + neat * 2, shot, tall: tall(), title: tr(ny ? '새해 복 많이 받아요!' : '떡국 잔치 대성공!'), sub: `${tr('떡국 {0}그릇', A.length)} · ${tr('한 번에 딱 {0}번', neat)}` }, l => { leave(); if (l >= 0) go(l); }); }

  /* ---------- 친구들의 몸짓 ---------- */
  const walk = (q, L1) => { q.path = L1.map(p => [...p]); };
  const act = q => {
    const N = q.b.m.bones; if (!N) return; if (st === 'eat' && q === cur() && t < 1.8) { const k = sin(t * 16.5); N.head.rotation.x += .34 + .16 * k; } if (q.shake > 0) N.head.rotation.y += sin(q.shake * 24) * .3 * min(1, q.shake * 2);
    if (st === 'bow') { const w = ease(clamp(bow * 1.25 - q.i * .05, 0, 1)); N.head.rotation.x += .3 * w; for (const [n, d] of [['armL', 1], ['armR', -1], ['wingL', 1], ['wingR', -1]]) if (N[n]) { N[n].rotation.x -= .9 * w; N[n].rotation.z -= .2 * d * w; } if (N.eyeL) N.eyeL.scale.y = N.eyeR.scale.y = min(N.eyeL.scale.y, max(.08, 1 - w)); }
  };
  function nod() { const N = elder?.b.m.bones; if (!N) return; const w = st === 'bow' && doze && bowT > .7 && !call ? min(1, (bowT - .7) * 2) : 0, k = call > 0 && call < .5 ? sin(call * TAU * 2) * .16 : 0; N.head.rotation.x += w * (.3 + .1 * sin(T * 2.4)) + k; if (N.eyeL && w) N.eyeL.scale.y = N.eyeR.scale.y = max(.08, 1 - w); }
  function stepPals(dt) {
    for (const q of [...A, elder].filter(Boolean)) {
      const b = q.b; q.shake = max(0, (q.shake || 0) - dt); b.moving = false; if (q.path?.length) { const [x, z] = q.path[0], dx = X + x - b.x, dz = Z + z - b.z, d = hypot(dx, dz), v = 2.9 * dt; if (d <= v) { b.x = X + x; b.z = Z + z; q.path.shift(); } else { b.x += dx / d * v; b.z += dz / d * v; b.moving = true; turn(b, atan2(dx, dz), dt * 10); } } else if (st === 'bow' || st === 'gift') { if (q !== elder) turn(b, PI / 2 - .25, dt * 6); } else if (st === 'photo' || st === 'card') turn(b, clamp((X - b.x) * .12, -.2, .2), dt * 7); else if (st !== 'fade') turn(b, clamp((q === cur() && /pot|slide|top|eat/.test(st) ? bowl?.x || 0 : b.x < X ? 0 : -1) - (b.x - X), -1, 1) * .28, dt * 5);
      if (st === 'bow' && q !== elder) { const w = ease(clamp(bow * 1.25 - q.i * .05, 0, 1)); b.tilt = w * .62; b.sy = 1 - w * .16; } else { b.tilt = 0; b.sy = 1; } if (!b.hop && (/photo/.test(st) || q.aged && st !== 'bow' && !q.path?.length) && random() < dt * (st === 'photo' ? .9 : .08)) jump(b); const bk = b.tilt ? sin(b.tilt) * .52 : 0, bx = b.x, bz = b.z; b.x -= sin(b.a) * bk; b.z -= cos(b.a) * bk; c.drawAnimal(b, dt); b.x = bx; b.z = bz; kit.say(q, b.x, (HEAD[q.who] || 1.45) + (b.y || 0) + (q === elder ? .3 : 0), b.z, dt, 74);
    }
  }
  const HEAD = { rabbit: 1.75, bear: 1.5, penguin: 1.6, sheep: 1.55, duck: 1.45, hamster: 1.45, cat: 1.5, fox: 1.5, puppy: 1.4, hedgehog: 1.15, seal: 1.35, squirrel: 1.5, deer: 1.7, turtle: 1.15 };

  /* ---------- 매 순간 ---------- */
  function step(dt, now) {
    T = now; if (!yard) return; const near = hypot(hero.x - X, hero.z - Z) < 40 || alive(); if (B.glow.visible = near) B.glow.material.color.setScalar(.84 + .5 * (c.dusk?.() || 0) + (alive() ? sin(T * 9) * .02 : 0)); if (!alive()) return; t += dt; wallT = performance.now(); shake = max(0, shake - dt * .6); knife = min(1, knife + dt * 4.2);
    if (st === 'cut' && c.input.fire && !hold) { hold = { id: 'key' }; chop(); } else if (hold?.id === 'key' && !c.input.fire) hold = null;
    if (st === 'in' && t > 1.6) { st = 'cut'; t = 0; hint(tr('분홍 줄이 칼 밑에 올 때 톡! 눌러요.'), 5); } if (st === 'cut' || st === 'in') { if (st === 'cut') stepCut(dt); } if (st === 'drop' && t > 2.4 + M.length * .02) potGo(); if (/pot|slide|top|eat/.test(st) && ladle) stepPot(dt);
    if (st === 'slide') { const k = ease(min(1, t / .8)); bowl.x = mix(1.62, 2.4, k); bowl.z = mix(.12, .02, k); bowl.y = TAB.y + sin(k * PI) * .25; if (t > .85) { bowl.x = 2.4; bowl.y = TAB.y; topGo(); } } if (st === 'top') { idle += dt; if (idle > 14) { idle = 0; hint(tr('쪽지에 없는 고명은 올리지 않아요!'), 3); } } if (st === 'eat') stepEat(dt); if (st === 'bow') stepBow(dt); if (st === 'gift') { if (!gave.length) gifts(); for (const g of gave) { const u = clamp((t - g.d) / .7, 0, 1), a = g.q ? g.q.b : hero; g.m.visible = u > 0; const e = elder.b; g.m.position.set(mix(e.x - .4, a.x + .52, u), mix(.9, .62, u) + sin(u * PI) * 1, mix(e.z, a.z + .16, u)); g.m.rotation.y = u * 6.2; if (u >= 1 && !g.ok) { g.ok = 1; sfx.coin(); burst(a.x + .5, .8, a.z, 6, 'star', undefined, 2, .13); } } if (t > 3.6) { st = 'line'; t = 0; c.flash(() => { if (st === 'line') pose(); }); } }
    if (st === 'photo') { if (t > 1.1 && !shot) { const v = tall(), a = project(X, .75, Z + 4.4)[1], w = v ? SCR.w : min(SCR.w * .7, SCR.h * 1.2), h = w * (v ? 1.1 : .75); for (const q of [...A, elder]) q.tag.hidden = true; shot = kit.snap(v ? SCR.w / 2 : project(X, 1, Z + 4)[0], a - h * .06, w, v ? 1.1 : .75); } if (t > 2.2) finish(); }
    if (peek > 0 && (peek -= dt) <= 0) $b('.speek')?.remove();
    /* 나 */ if (st === 'pot' && t > .6) { const x = X + (ladle && ladle.st !== 'rest' ? clamp(ladle.x * .72 + .14, -.35, 1.12) : -.05); hero.x += (x - hero.x) * min(1, dt * 7); hero.z += (Z - 1.2 - hero.z) * min(1, dt * 5); hero.sp = 0; turn(hero, 0, dt * 9); } const at = st === 'pot' && t > .6 ? null : st === 'in' || st === 'cut' ? HERO : st === 'drop' || st === 'pot' ? [-.05, -1.2] : /slide|top|eat/.test(st) ? [1.66, -1.02] : null; if (at) { const dx = X + at[0] - hero.x, dz = Z + at[1] - hero.z, d = hypot(dx, dz), v = min(d, dt * 3.4); if (d > .02) { hero.x += dx / d * v; hero.z += dz / d * v; hero.sp = 3; turn(hero, atan2(dx, dz), dt * 10); } else { hero.sp = 0; turn(hero, st === 'eat' || st === 'top' ? .35 : 0, dt * 8); } } else if (st !== 'pot') { hero.sp = 0; if (st === 'photo' || st === 'card') turn(hero, .05, dt * 7); }
    stepPals(dt); draw(dt); glide(dt);
  }
  /* 떡과 고명을 그린다 */
  const cnt = {}; function put(k, x, y, z, s, a = 0, tilt = 0, col = '#fff', sx = s, sy = s) { const m = O[k], n = cnt[k] || 0; if (!m || n >= m.instanceMatrix.count) return; m.setMatrixAt(n, M4.compose(V3.set(X + x, y, Z + z), Q4.setFromEuler(E3.set(tilt, a, 0)), S3.set(sx, sy, s))); m.setColorAt(n, COL.set(col)); cnt[k] = n + 1; }
  const gk = p => p.k === 'rice' ? p.star ? 'star' : 'slice' : p.k === 'pink' || p.k === 'green' ? 'slice' : p.k, big = k => k === 'mandu' ? .118 : k === 'chili' ? .11 : .098;
  function draw(dt) {
    for (const k in cnt) cnt[k] = 0;
    air = air.filter(q => { q.t += dt; const u = clamp(q.t / q.T, 0, 1), o = q.bowl || q.p; if (q.t < 0) return true; q.p.fly = 1; const x = mix(q.x0, q.x1, u), y = mix(q.y0, q.y1, u) + sin(u * PI) * q.h, z = mix(q.z0, q.z1, u); air.lastX = x; if (q.bowl) { o.x = x; o.y = y; o.z = z; } else { q.p.fx = x; q.p.fy = y; q.p.fz = z; q.p.spin = u * q.sp; if (q.p.st !== 'bowl' && !q.p.ghost && q.p.dx === undefined) { q.p.x = x; q.p.z = z; if (!q.p.st) q.p.y = y; } } if (u >= 1) { q.p.fly = 0; q.p.spin = 0; q.end?.(); return false; } return true; });
    /* 가래떡: 칼 왼쪽으로 조금 나온 끝에서 통의 주둥이까지 */
    if (st === 'cut' || st === 'in') { let last = 0; M.forEach((m, i) => { if (done[i]) last = m; }); const end = M[M.length - 1], front = max(-2.5 + KX - (tc - last) * sp, -2.5 + KX - .3), tail = min(-2.5 + MOUTH, -2.5 + KX - (tc - end - L().beat * .5) * sp), len = tail - front; O.rope.visible = len > .01; if (len > .01) { O.rope.position.set(X + (front + tail) / 2, TAB.y + KY, Z - .1); O.rope.scale.set(len, .092, .092); } M.forEach((m, i) => { const x = markX(i); if (!done[i] && x < -2.5 + MOUTH - .01 && x > -2.5 + KX - .3) { const k = 1 - clamp(abs(x + 2.5 - KX) / .3, 0, 1); put('mark', x, TAB.y + KY, -.1, .098 + k * .012, 0, 0, k > .8 ? '#ff4f86' : '#ff8fb4', .15); } }); O.press.scale.set(1 + sin(tc / L().beat * TAU) * .012, 1 - sin(tc / L().beat * TAU) * .02, 1); }
    for (const p of pile) if (!p.gone) { if (p.ghost) put(p.k, p.fx, p.fy, p.fz, 1.12, p.a); else put(p.k, p.x, p.y, p.z, p.s, p.a + (p.spin || 0), p.tilt + (p.spin || 0), p.c); }
    if (/drop|pot|slide|top|eat/.test(st)) for (let i = 0; i < 9; i++) { const a = i * G5 + T * .13, r = .18 + (i * .37 % 1) * .42, k = (T * .5 + i * .31) % 1; put('foam', cos(a) * r, BY - .005, sin(a) * r, .025 + .03 * k, 0, 0, k > .92 ? '#fff' : '#fff6dc', undefined, .02 + .03 * k); } { const [a, b] = O.fog, on = /drop|pot|slide|top|eat/.test(st); a.material.uniforms.uT.value = b.material.uniforms.uT.value = T; if (a.visible = on && place() === 'pot') { a.position.set(X, BY + .04, Z - .1); a.scale.set(1.25, 1.15, 1); } if (b.visible = on && place() === 'top' && !!bowl && bowl.soup > .2) { b.position.set(X + bowl.x, bowl.y + .24, Z + bowl.z); b.scale.set(.62, .75, 1); b.material.uniforms.uA.value = .5 * bowl.soup; } }
    const l = ladle; if (O.ladle.visible = !!l && !/fade|bow/.test(st)) { O.ladle.position.set(X + l.x, l.y, Z + l.z); }
    for (const p of P) { if (p.st === 'bowl') continue; if (p.st === 'ladle') { const a = p.n * 2.1; put(gk(p), l.x + cos(a) * .06, l.y + .02 + p.n * .022, l.z + sin(a) * .06, big(p.k) * .86, p.a, .12, PAINT[p.k]); } else if (p.fly) put(gk(p), p.fx, p.fy, p.fz, big(p.k), p.a + p.spin, p.spin, PAINT[p.k]); else put(gk(p), p.x, BY + p.y + sin(T * 1.8 + p.ph) * .008 + .004, p.z, big(p.k), p.a, sin(T * 1.3 + p.ph) * .09, PAINT[p.k]); }
    O.bowls.forEach((m, i) => { const q = bowls[i]; m.visible = !!q; if (!q) return; m.position.set(X + q.x, q.y, Z + q.z); put('soups', q.x, q.y + .13 + .1 * q.soup, q.z, .3 + .055 * q.soup, 0, 0, '#ffffff', undefined, 1); const eat = q === bowl && st === 'eat' ? clamp(t / 1.7, 0, 1) : 0, L1 = q.pot.length + q.top.length; let n = 0; const gone = j => eat * L1 > j; for (const p of q.top) { if (gone(n++)) continue; if (p.fly) put(p.k, p.fx, p.fy, p.fz, 1.12, p.a + p.spin); else put(p.k, q.x + p.dx, q.y + .262 - eat * .06, q.z + p.dz, p.s, p.a); } for (const p of q.pot) { if (gone(n++)) continue; if (p.fly) put(gk(p), p.fx, p.fy, p.fz, big(p.k), p.a + p.spin, p.spin, PAINT[p.k]); else if (p.dx !== undefined) put(gk(p), q.x + p.dx, q.y + .235 - eat * .06, q.z + p.dz, big(p.k), p.a, .1, PAINT[p.k]); } });
    if (O.spoon.visible = st === 'eat' && t < 1.8) { const k = .5 + .5 * sin(t * 16.5), q = cur().b; O.spoon.position.set(mix(X + bowl.x + .12, q.x - .1, k * .8), mix(bowl.y + .3, .98, k), mix(Z + bowl.z, q.z + .5, k)); O.spoon.rotation.set(-.3 - k * .4, .5, 0); }
    if (/slide|top|cut|in|drop|pot|eat/.test(st)) O.dish.forEach((d, i) => { const k = TOPS[i]; for (let j = 0; j < 4; j++) put(k, dishX(i) + (j < 3 ? cos(j * 2.1) * .055 : 0), .635 + (j > 2 ? .035 : 0), .98 + (j < 3 ? sin(j * 2.1) * .05 : 0), .92, j * 1.3 + i); });
    badge.forEach((e, i) => c.putTag(e, X + dishX(i), .6, Z + 1.2, st === 'top' && e.textContent !== ''));
    for (const k of ['soups', 'slice', 'star', 'mandu', 'chili', 'foam', 'mark', ...TOPS]) { const m = O[k]; m.count = cnt[k] || 0; if (m.count) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
  }

  /* ---------- 카메라 ---------- */
  /* 자리마다 한 화면에 담을 점들: [점들, 내려다보는 각] */
  const VIEW = {
    cut: () => [[[-3.62, .5, .5], [-1.4, .5, .5], [-2.6, 1.66, -.86], [-2.5, .3, .6]], .46],
    pot: () => [[[-.98, .55, .8], [2.16, .55, .6], [0, 1.62, -1.28], [2, 1.5, -1]], tall() ? .68 : .62],
    top: () => [[[1.18, .5, 1.15], [3.62, .5, 1.15], [3, 1.72, -1.02], [1.7, 1.6, -1.02]], tall() ? .6 : .56],
    bow: () => /photo|card/.test(st) ? (w => [[[-w, 0, 5.2], [w, 0, 5.2], [-w, 2, 2.2], [w, 2, 2.2]], .24])(tall() ? 2.02 : 2.75) : [tall() ? [[-2.2, 0, 5.4], [2.12, 0, 5.2], [-1.9, 1.9, 2.4], [2.1, 1.9, 2.4], [0, 0, 5.7]] : [[-3.3, 0, 5.4], [2.4, 0, 5.4], [-2.6, 1.9, 2.2], [2.2, 1.9, 2.2], [0, 0, 5.8]], .4],
  };
  const place = () => st === 'in' || st === 'cut' ? 'cut' : st === 'drop' ? t < .9 ? 'cut' : 'pot' : st === 'pot' ? 'pot' : /slide|top|eat/.test(st) ? 'top' : 'bow';
  function rect(k) { const w = SCR.w, h = SCR.h, v = tall(), low = h < 460, wide = v && w > 600; if (k === 'cut') return v ? [14, h * .3, w - 14, h * .78] : [w * .16, low ? 58 : 90, w * .84, h - 26]; if (k === 'bow') return v ? [8, h * .34, w - 8, h * .9] : [w * .12, low ? 20 : 60, w * .88, h - (low ? 14 : 40)]; if (v) return k === 'pot' ? [10, wide ? 300 : 206, w - 10, h - 100] : [10, wide ? 330 : 246, w - 10, h - (wide ? 150 : 106)]; return [w * .36, low ? 24 : 70, w - 18, h - (low ? 12 : 40)]; }
  const goal = () => { const k = place(), [pts, a] = VIEW[k](); return (fits[k] ??= fitter(c))(k, pts, a, rect(k)); };
  function glide(dt) { const f = goal(), k = place(); if (!cam) cam = { l: [...f.l], e: [...f.e] }; const q = min(1, dt * (k === camT ? 5 : 4)); camT = k; for (let i = 0; i < 3; i++) { cam.l[i] += (f.l[i] - cam.l[i]) * q; cam.e[i] += (f.e[i] - cam.e[i]) * q; } }
  function view(l, e) { if (!alive()) return false; if (!cam) { const f = goal(); cam = { l: [...f.l], e: [...f.e] }; } const s = shake > 0 ? sin(T * 72) * shake * .14 : 0; l.set(X + cam.l[0], cam.l[1] + s, Z + cam.l[2]); e.set(X + cam.e[0], cam.e[1] + s, Z + cam.e[2]); return true; }

  return {
    start, stop, step, view, card, go, tap() { }, near: () => null, press: () => [], get busy() { return st !== 'off'; }, get clear() { return alive(); }, mow: () => st === 'off' || !pads.length || !/bow|gift|line|photo|card/.test(st) ? [] : [...pads.map(p => ({ x: X + p[0], z: Z + p[1] })), { x: X + EL[0], z: Z + EL[1] }], get st() { return st; }, set st(v) { st = v; t = 0; }, get t() { return t; }, set t(v) { t = v; }, get A() { return A; }, get who() { return who; }, get P() { return P; }, get bowl() { return bowl; }, get ladle() { return ladle; }, get tc() { return tc; }, set tc(v) { tc = v; }, get M() { return M; }, get done() { return done; }, get miss() { return miss; }, get bow() { return bow; }, get call() { return call; }, chop, add, give, counts, dishX: k => dishX(TOPS.indexOf(k)), BY, get X() { return X; }, get Z() { return Z; }, set year(v) { ny = v; }, set hold(v) { hold = v; }, look, scoop, air: () => air.length, get score() { return { miss, bad, stray, perfect, exact, neat }; },
    /* 밤이면 청사초롱과 아궁이가 둘레를 비춘다 */
    fires: () => yard ? [...LAMPS.filter((_, i) => i % 2 === 0).map(([x, y, z]) => ({ x: X + x, z: Z + z, y: y - .3, r: 4.2, k: .34 })), { x: X, z: Z + 1.1, y: .5, r: 3, k: .4 }] : [],
    pose(m) { if (alive() && m.b?.armR) standing(m, () => act1(m)); },
  };
  function act1(m) {
      const b = m.b, g = m.g; g.rotation.x = 0;
      if (/photo|card/.test(st)) { const w = sin(T * 7) * .12; b.armL.rotation.set(0, 0, 2.2 + w); b.armR.rotation.set(0, 0, -2.2 - w); if (st === 'photo') b.eyeL.scale.y = b.eyeR.scale.y = 1; return; }
      if (st === 'bow') { const w = ease(bow); const kn = ease(min(1, bow * 1.7)), be = ease(clamp((bow - .3) / .7, 0, 1)), th = .16 * kn + .92 * be, s = sin(hero.a), o = cos(hero.a), at = (e, f, y) => reach(m, e, hero.x + s * f + o * e * .1, y, hero.z + o * f - s * e * .1, [1, -.6, 0]); b.body.position.y -= .27 * kn; b.body.rotation.x = th; b.head.rotation.x += .16 * be; b.legL.rotation.set(1.42 * kn - th, 0, .07 * kn); b.legR.rotation.set(1.42 * kn - th, 0, -.07 * kn); b.footL.rotation.set(.5 * kn, 0, 0); b.footR.rotation.set(.5 * kn, 0, 0); b.skirt?.rotation.set(-.35 * th, 0, 0); at(1, mix(.36, .74, be), mix(mix(.98, .7, kn), .2, be)); at(-1, mix(.36, .74, be), mix(mix(.98, .7, kn), .2, be)); return; }
      if (st === 'gift') { b.armL.rotation.set(-1.1, .25, 0); b.armR.rotation.set(-1.1, -.25, 0); return; } if (hero.sp > .5) return;
      if (st === 'cut' || st === 'in') { const k = knife < .25 ? 1 : 1 - min(1, (knife - .25) / .55); b.head.rotation.x += .2; b.head.rotation.y -= .12; b.chest.rotation.x += .05 + .07 * k; const q = .36 * (1 - k), x = X - 2.5 + KX, y = TAB.y + .1 + .05 * (1 - k), hy = .18 * cos(q) + .67 * sin(q), hz = .18 * sin(q) - .67 * cos(q); if (m.m.userData.tick) m.m.userData.tick.fast = 2.6; reach(m, -1, x, y + hy, Z + .15 + hz); reach(m, 1, X - 2.16, TAB.y + KY + .09, Z - .2); g.updateMatrixWorld(true); palm(m, -1, HAND); O.knife.position.set(x, y, Z + .15); O.knife.rotation.set(atan2(HAND.y - y, Z + .15 - HAND.z) - .262, clamp(atan2(x - HAND.x, Z + .15 - HAND.z), -.3, .3), 0, 'YXZ'); O.knife.translateZ(-.25); return; }
      if ((st === 'pot' || st === 'drop') && ladle) { const l = ladle, on = st === 'pot' && l.st !== 'rest', lx = X + l.x, lz = Z + l.z; b.head.rotation.x += .22; b.head.rotation.y += clamp((lx - hero.x) * .5, -.5, .5); b.chest.rotation.x += on ? .16 : .04; reach(m, 1, hero.x + .34, 1.02, hero.z + .3); let dx = .55, dy = .78, dz = -.4; if (on) { const sx = hero.x - .19, sz = hero.z, e = hypot(sx - lx, sz - lz) || 1, k = clamp(e - .54, .4, .84); reach(m, -1, lx + (sx - lx) / e * k, min(1.12, l.y + .1 + k * .44), lz + (sz - lz) / e * k); g.updateMatrixWorld(true); palm(m, -1, HAND); dx = HAND.x - lx; dy = HAND.y - l.y; dz = HAND.z - lz; } const n = hypot(dx, dy, dz) || 1; AIM.set(dx / n, dy / n, dz / n); QA.setFromUnitVectors(V3.set(0, 0, -1), S3.set(AIM.x, 0, AIM.z).normalize()); S3.set(.06, .5, -.86).normalize().applyQuaternion(QA); QB.setFromUnitVectors(S3, AIM).multiply(QA); QA.setFromAxisAngle(AIM, (l.tip || 0) * 1.15); QB.premultiply(QA); O.ladle.quaternion.slerp(QB, l.fresh ? 1 : .35); return; }
      if (/slide|top/.test(st)) { b.armL.rotation.set(-1.05, .35, 0); b.foreL?.rotation.set(-.3, 0, 0); b.armR.rotation.set(-.4, 0, -.1); b.head.rotation.x += .14; }
  }
}
