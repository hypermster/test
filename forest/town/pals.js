// 「친구들의 하루」: 아침에는 체조, 낮에는 도시락 소풍, 노을에는 물수제비, 밤에는 모닥불. 친구들이 때마다 모여서 놀고, 같이 놀면 우정 하트가 자란다
import * as THREE from '../vendor/three.module.min.js';
import { DECOS, ANIMALS } from '../models.js';
import { tr, has as josa } from '../lang.js';
import { dayNo } from '../daily.js';
import { rnd } from '../quest/kit.js';
import { LOVES, ITEMS } from '../shop/food.js';
import { HEARTS, heartsOf, heartRow, allHearts, grow } from '../friends.js';
import { timeNow } from './hours.js';
import { festKit, prizesOf } from './festkit.js';
import { makeRoast } from './roast.js';
import { makeGym } from './gym.js';
import { makeLunch } from './lunch.js';
import { makeSkip } from './skip.js';
const { hypot, atan2, sin, max, min } = Math;
/* 친구가 아직 적을 때 놀러 오는 이웃들 */
const NEIGHBOR = ['bear', 'penguin', 'rabbit', 'unicorn'], CREW = 4, NEAR = 7.5;

export function makePals(c) {
  const { S, $, hero, sfx, burst, hint, icon, jump, turn, goto, modal } = c, $$ = document.body.classList;
  const my = () => { const P = S.pals ??= {}; P.n ??= {}; P.d ??= {}; return P; };
  let live = false, W = null, G = null, T = 0, now = '', act = null, spot = [0, 0], seats = [], crew = [], out = [], solids = [], game = null, wait = 0, sayT = 0, who = 0, told = '', seen = 0, pops = [], fill = 0, turnNo = 0, gone = [];
  const kit = festKit(c, { key: 'pals', season: '', fields: [], pics: [], pay: [] });
  const P = {
    my, get seats() { return seats; }, crew: () => crew, solid(q) { solids.push(q); c.hard.push(q); }, wet: () => c.wet(),
    ui(cls, html) { return kit.ui('pals ' + cls, html, quit); }, note(html, cls = '', sec = 0) { kit.note(html, cls); noteT = sec; }, get box() { return kit.box; },
    say(a, s, sec = 2) { for (const q of crew) if (q !== a && q.say > 0) { q.say = 0; q.tag.classList.remove('talk'); q.tag.textContent = c.nameOf(q.kind); } a.say = sec; a.tag.textContent = s; a.tag.classList.add('talk'); },
    pop(a, n) { pops.push({ a, n, t: 0 }); }, done, snap: (...a) => kit.snap(...a), add: o => (G.add(o), o),
  };
  let noteT = 0;
  const ACTS = { morn: makeGym(c, P), day: makeLunch(c, P), dusk: makeSkip(c, P), night: makeRoast(c, P) };

  /* ---------- 때마다 자리를 편다 ---------- */
  function lay(k) {
    clear(); now = k; act = ACTS[k] || null; if (!act) return; G = new THREE.Group(); W.add(G); spot = act.spot(); act.build(G, spot); seats = act.seats(); wait = 0; seen = 0; c.lit();
  }
  function clear() { if (G) { W?.remove(G); G.traverse(o => { if (o.userData.own || o.userData.geo) o.geometry?.dispose(); if (o.userData.own) o.material?.dispose(); }); } G = null; for (const q of solids) { const i = c.hard.indexOf(q); if (i >= 0) c.hard.splice(i, 1); } solids = []; for (const a of crew) if (!out.includes(a)) out.push(a); crew = []; if (act) { act.end?.(); act.free?.(); } act = null; }
  /* 모일 친구 고르기: 짝꿍과 손님은 빼고, 때마다 다른 친구가 앞에 온다 */
  const free = a => !a.guest && a.x < 400 && a !== c.mate() && a !== c.asker();
  /* 마을에 친구가 모자라면 이웃 친구가 놀러 온다 */
  function more(n) {
    if (W.userData.more) return; const w = W, X = NEIGHBOR.filter(k => !c.homeA().some(a => a.kind === k)).slice(0, n); if (!X.length) return; w.userData.more = 1;
    Promise.resolve(c.arrived()).then(() => c.need(X)).then(() => { if (c.world() !== w || !live) return; for (const k of X) { if (c.homeA().some(a => a.kind === k)) continue; const at = c.haunt(0), a = c.addAnimal(k, at[0] + rnd(-2, 2), at[1] + rnd(-2, 2), { at }); a.extra = 1; a.tag = c.bubble(''); a.tag.textContent = c.nameOf(k); c.homeA().push(a); } w.userData.more = 0; }, () => { w.userData.more = 0; });
  }
  function gather() {
    /* 한 친구는 남겨서 부탁하러 오게 한다 */ const H = c.homeA().filter(free); if (H.length < (c.asker() ? 3 : 4)) more(5 - H.length);
    if (H.length < 3) return; const can = H.filter(a => a.kind !== c.bday()), keep = c.asker() || H.length < 4 ? null : can[turnNo % (can.length || 1)], L = H.filter(a => a !== keep), n = L.length, s = (turnNo++ * 3) % n; crew = Array.from({ length: min(CREW, n) }, (_, i) => L[(s + i) % n]); out = out.filter(a => !crew.includes(a)); for (const a of crew) { a.pal = 1; a.met = 0; }
  }
  const rest = a => { a.dry = 0; a.roll = a.tilt = 0; a.sy = 1; a.y = 0; a.joy = 0; };
  /* 집 마당의 친구들이 움직이는 차례에 여기서 먼저 데려간다 */
  function lead(a, dt) {
    if (!live) return false; if (game && gone.some(q => q[0] === a)) return true; const i = crew.indexOf(a), f = hypot(a.x - hero.x, a.z - hero.z);
    if (i < 0) { const j = out.indexOf(a); if (j < 0) return false; if (!a.at || f > 19) { if (a.at) { a.x = a.at[0] + rnd(-1, 1) * a.at[2]; a.z = a.at[1] + rnd(-1, 1) * a.at[2]; } a.pal = 0; a.tx = a.x; a.tz = a.z; rest(a); out.splice(j, 1); return false; } rest(a); goto(a, a.at[0], a.at[1], 3.4, dt); if (!a.moving) { a.pal = 0; out.splice(j, 1); } return true; }
    if (a === c.mate()) { crew.splice(i, 1); rest(a); a.pal = 0; return false; }
    const q = seats[i], d = hypot(a.x - q.x, a.z - q.z); if (game) { a.x = q.x; a.z = q.z; return true; }
    if (d > .12) { rest(a); if (f > 21) { const e = hypot(q.x - hero.x, q.z - hero.z); if (e > 19 || a.cut) { a.x = q.x; a.z = q.z; a.a = q.a; } else { a.x = q.x + (i % 2 ? 9 : -9); a.z = q.z - 2; a.cut = 1; } } else goto(a, q.x, q.z, 3.6, dt); return true; }
    a.cut = 0; a.dry = act.roof ? 1 : 0; act.idle(a, i, dt); return true;
  }

  /* ---------- 같이 놀기 ---------- */
  function go() {
    if (game || !act || crew.length < 3) return; c.stopWalk(); hero.sp = 0; sfx.friend(4); game = act; c.close(1); $$.add('inderby', 'inpals'); /* 같이 놀지 않는 친구는 화면을 가리지 않게 잠깐 멀리 보낸다 */ gone = c.homeA().filter(a => !crew.includes(a) && a.x < 400 && hypot(a.x - spot[0], a.z - spot[1]) < 24).map(a => [a, a.x, a.z]); for (const [a] of gone) a.x = a.z = 900; for (const a of c.homeA()) { a.say = 0; a.tag.classList.remove('talk'); a.tag.textContent = c.nameOf(a.kind); } crew.forEach((a, i) => { rest(a); a.dry = 1; a.x = seats[i].x; a.z = seats[i].z; a.a = seats[i].a; }); game.begin(crew.slice());
  }
  const back = () => { for (const [a, x, z] of gone) { a.x = a.tx = x; a.z = a.tz = z; } gone = []; };
  function leave() { const g = game; if (!g) return; game = null; back(); pops = []; kit.shut(); g.end(); $$.remove('inderby', 'inpals'); c.close(0); crew.forEach(rest); hero.y = 0; hero.cheer = 0; seen = 4; $('msg').classList.add('off'); const e = g.stand?.() || [spot[0], spot[1] + 3.1]; hero.x = e[0]; hero.z = e[1]; hero.a = Math.PI; }
  const quit = () => { if (game) leave(); };
  /* r = { n3: 별, gain: { 동물: 하트 }, title, sub, shot, line } */
  function done(r) {
    const g = game, D = my(), today = dayNo(), first = D.d[g.key] !== today, pay = [8, 16, 26][r.n3 - 1] + (first ? 14 : 0); D.d[g.key] = today; if (r.n3 > 1) D.n[g.key] = (D.n[g.key] || 0) + 1; D.t = (D.t || 0) + 1; kit.note(''); c.did('pals'); c.addStars(pay);
    const K = Object.keys(r.gain), was = {}, up = []; for (const k of K) { was[k] = S.love[k] || 0; const n = first ? r.gain[k] : min(1, r.gain[k] - 1); for (const h of n > 0 ? grow(S, k, n) : []) up.push([k, h]); } c.save();
    modal(`<h2>${r.title}</h2>${r.shot?.length > 9 ? `<div class="polar"><img alt="" src="${r.shot}"></div>` : ''}${kit.stars(r.n3)}${r.sub ? `<p>${r.sub}</p>` : ''}<div class="pfr">${K.map(k => `<span><img alt="" src="${c.thumb('a', k)}">${heartRow(icon, S.love[k], S.love[k] > was[k] ? 'up' : '')}<small>${c.nameOf(k)}</small></span>`).join('')}</div>${first ? '' : `<p class="sit2">${tr('하트는 놀이마다 하루에 한 번 크게 자라요.')}</p>`}<p class="pay">${icon('star', 'star')}+${pay}</p><div class="row"><button class="btn soft" data-k="x">${tr('그만하기')}</button><button class="btn" data-k="go">${tr('한 번 더')}</button></div>`, q => gifts(up, () => { if (q === 'go' && game) { const L = crew.slice(); g.end(); crew.forEach(rest); for (const a of crew) a.dry = 1; g.begin(L); } else leave(); }));
  }
  const bond = (k, h, n) => h === 2 ? [tr('{0} 더 친해졌어요!', josa(n, '과', '와')), tr('비밀을 알려 줬어요. {0}의 제일 좋아하는 음식은 「{1}」이래요!', n, tr(ITEMS[LOVES[k]][0]))] : h === 3 ? (c.den(), S.room.box['photo:' + k] = 1, [tr('{0} 친한 친구가 되었어요!', josa(n, '과', '와')), tr('함께 찍은 사진을 받았어요. 「꾸미기」의 벽 칸에서 걸어 보세요.')]) : h === 4 ? [tr('{0} 비밀 인사를 만들었어요!', josa(n, '과', '와')), tr('이제 마을에서 만나면 빙글 돌며 반겨 줄 거예요.')] : [tr('{0} 단짝이 되었어요!', josa(n, '과', '와')), tr('고마운 마음을 별로 담아 주었어요.')];
  /* 새로 채운 하트마다 생기는 일: 3 = 좋아하는 음식, 5 = 함께 찍은 사진, 9 = 비밀 인사, 14 = 단짝 */
  function gifts(up, then) {
    /* 여럿이 한꺼번에 친해지면 한 장에 모아 보여 준다 */ const two = up.filter(([, h]) => h === 2).map(([k]) => k), many = two.length > 1, L = up.filter(([, h]) => h > (many ? 2 : 1)).map(([k, h]) => () => tell(k, h)), n = allHearts(S, Object.keys(ANIMALS)), q = prizesOf('pal').find(q => q[1] <= n && !S.gift[DECOS[q[0]][3]]); if (q) L.push(() => { const s = tr(c.prize(q[0])); sfx.win(); modal(`<h2>${tr('선물이에요!')}</h2><img alt="" src="${c.thumb('d', q[0])}"><p>${tr('우정 하트를 {0}개 모았어요! 선물 「{1}」, 꾸미기에서 놓아 보세요.', q[1], s)}</p><button class="btn" data-k="x">${tr('좋아요')}</button>`, run); });
    if (many) L.unshift(() => { sfx.win(); modal(`<h2>${tr('친구들과 더 친해졌어요!')}</h2><p>${tr('제일 좋아하는 음식을 몰래 알려 줬어요.')}</p><div class="pfr">${two.map(k => `<span class="lov"><i><img alt="" src="${c.thumb('a', k)}"><img class="lf" alt="" src="${c.thumb('f', 'i:' + LOVES[k])}"></i><small>${tr(ITEMS[LOVES[k]][0])}</small></span>`).join('')}</div><button class="btn" data-k="x">${tr('좋아요')}</button>`, run); });
    const run = () => { const f = L.shift(); f ? setTimeout(f, 0) : then(); }, tell = (k, h) => { const name = c.nameOf(k), [t, s] = bond(k, h, name); sfx.win(); modal(`<img alt="" src="${c.thumb('a', k)}"><h2>${t}</h2>${heartRow(icon, S.love[k], 'big')}<p>${s}</p><button class="btn" data-k="x">${tr('좋아요')}</button>`, run); if (h === 5) c.addStars(50); c.save(); }; run();
  }

  /* ---------- 날마다 ---------- */
  function start() { live = true; W = c.world(); now = ''; act = null; G = null; crew = []; out = []; solids = []; game = null; pops = []; told = ''; lay(timeNow(S)); }
  function stop() { if (!live) return; if (game) { game.end(); game = null; back(); kit.shut(); c.close(0); $$.remove('inderby', 'inpals'); } clear(); live = false; out = []; W = null; now = ''; }
  function step(dt, t, open) {
    if (!live) return; T = t; const k = timeNow(S); if (k !== now && !game && !c.busy()) { if (act && hypot(spot[0] - hero.x, spot[1] - hero.z) < 16) burst(spot[0], .8, spot[1], 14, 'puff', ['#ffffff', '#fff3dc'], 3, .3); lay(k); } if (!act) return;
    const d = hypot(spot[0] - hero.x, spot[1] - hero.z); G.visible = d < 46; if (G.visible) act.tick(dt, t);
    if (!crew.length && (wait -= dt) < 0) { wait = 1; gather(); }
    /* 생일잔치나 대회에 불려 간 친구가 있으면 다른 친구를 부른다. 아주 멀리 있는 친구도 잊지 않고 데려온다 */
    if (!game) { if (crew.some(a => a.x > 400)) { const L = c.homeA().filter(a => free(a) && !crew.includes(a)); crew = crew.map(a => a.x > 400 ? (a.pal = 0, L.shift()) : a).filter(Boolean); for (const a of crew) a.pal = 1; out = out.filter(a => !crew.includes(a)); if (crew.length < 3) { out.push(...crew); crew = []; wait = .3; } } for (const a of crew) if (hypot(a.x - hero.x, a.z - hero.z) > 40) lead(a, dt); }
    if (game) { if (noteT > 0 && (noteT -= dt) <= 0) kit.note(''); if (!c.quiet()) game.step(dt); show(dt); return; }
    /* 가까이 가면 한 친구씩 말을 건다 */
    if (open && d < NEAR && crew.length && !c.title()) { if (!seen) { seen = 1; const a = crew.reduce((p, q) => hypot(p.x - hero.x, p.z - hero.z) < hypot(q.x - hero.x, q.z - hero.z) ? p : q); jump(a); sfx.friend(3); burst(a.x, 1.6, a.z, 5, 'heart', ['#ff6f91', '#ffb3c6'], 2.4, .17); P.say(a, tr('어서 와! 우리랑 같이 놀자!'), 3); sayT = 5; } else if ((sayT -= dt) < 0) { sayT = rnd(5, 8); const a = crew[who++ % crew.length]; P.say(a, tr(act.lines[Math.random() * act.lines.length | 0]), 3); } } else if (d > 15) seen = 0;
    if (open && told !== k && !c.title() && T > 5 && c.calm() && !c.touring() && crew.length > 2 && !c.busy()) { told = k; if (d > 12) hint(tr(act.call), 4.2); }
    show(dt);
  }
  /* 머리 위로 떠오르는 하트 */
  function show(dt) { for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += dt; if (p.n > 0 && p.t > .22) { p.t = 0; p.n--; burst(p.a.x, 1.9, p.a.z, 2, 'heart', ['#ff6f91'], 2, .24); } if (p.n <= 0) pops.splice(i, 1); } }
  return {
    start, stop, step, lead, go, quit, gifts, get act() { return act; }, get crew() { return crew; }, get spot() { return spot; }, get game() { return game; }, get busy() { return !!game; }, get left() { return game?.left?.() || 0; }, ACTS,
    near() { if (!act || game || crew.length < 3 || hypot(spot[0] - hero.x, spot[1] - hero.z) > (act.reach || NEAR - 2.6) || !crew.every((a, i) => hypot(a.x - seats[i].x, a.z - seats[i].z) < 1.5)) return null; return { id: 'pals', label: act.label, icon: act.icon, run: go }; },
    tap(e) { if (game) { if (!e) game.press?.(); else game.down?.(e.clientX, e.clientY, e.pointerId); return true; } return false; }, rub(e) { game?.move?.(e.clientX, e.clientY, e.pointerId); }, lift(e) { game?.up?.(e.clientX, e.clientY, e.pointerId); },
    view(l, e, tall, asp) { return game ? game.view(l, e, tall, asp) : false; }, pose(m) { game?.pose?.(m, T); }, fires: () => act?.fires?.() || [], visit() { if (act) c.goTo(...(act.stand?.() || [spot[0], spot[1] + 3.4]), () => { }, Math.PI); },
    /* 부탁하러 갈 친구가 하나도 없으면 모인 친구 하나를 보내 준다 */ spare(ok) { if (game || out.some(ok)) return; if (crew.length < 4) return more(1); const i = crew.map(ok).lastIndexOf(true); if (i > 0) out.push(...crew.splice(i, 1)); },
    /* 오늘 할 일 표에 보일 한 줄 */ row: () => act && crew.length > 2 && my().d[act.key] !== dayNo() ? [crew[0].kind, act.name] : null,
  };
}
