// 「친구들의 부탁」: 마을 친구 하나가 "부탁이 있어!" 하고 부른다. 흔들흔들 배달, 찰칵 단체 사진, 마을 숨바꼭질을 돌아가며 부탁하고, 들어주면 우정 하트가 자란다
import * as THREE from '../vendor/three.module.min.js';
import { DECOS } from '../models.js';
import { tr, has } from '../lang.js';
import { dayNo } from '../daily.js';
import { rnd, pick, clamp } from '../quest/kit.js';
import { heartRow, grow } from '../friends.js';
import { festKit, prizesOf } from './festkit.js';
import { makeBox } from './askbox.js';
import { makePhoto } from './askphoto.js';
import { makeHide } from './askhide.js';
const { hypot, atan2, sin, cos, min, max, PI } = Math;
const ORDER = ['box', 'photo', 'hide'], NEAR = 3.1;

export function makeAsks(c) {
  const { S, $, hero, sfx, burst, icon, jump, turn, goto, modal, input } = c, $$ = document.body.classList;
  const my = () => { const A = S.asks ??= {}; A.n ??= {}; return A; };
  let live = false, W = null, G = null, T = 0, who = null, spot = null, kind = '', wait = 5, beg = 0, last = '', game = null, home = [], pops = [], noteT = 0, seen = 0, goal = null, still = 0, down = null, vel = [0, 0], told = 0;
  const kit = festKit(c, { key: 'asks', season: '', fields: [], pics: [], pay: [] });
  const P = {
    my, kit, get who() { return who; }, get T() { return T; }, vel: () => vel, ui(cls, html) { return kit.ui('pals asks ' + cls, html, quit); }, note(html, cls = '', sec = 0) { kit.note(html, cls); noteT = sec; }, get box() { return kit.box; },
    say(a, s, sec = 2) { a.say = sec; a.tag.textContent = s; a.tag.classList.add('talk'); }, pop(a, n) { pops.push({ a, n, t: 0 }); }, done, snap: (...a) => kit.snap(...a), add: o => (G.add(o), o),
    /* 장면을 바꿀 때: 하얀 막이 잠깐 내려왔다 올라간다 */ swap(f) { c.flash(() => { if (live && game) { f(); c.snapCam(); } }); }, halt() { goal = null; vel = [0, 0]; hero.sp = 0; hero.vx = hero.vz = 0; },
    /* 같이 놀 친구: 부탁한 친구가 맨 앞 */ cast(n) { const L = c.homeA().filter(a => a !== who && !a.guest && a.x < 400), s = Math.random() * 9 | 0; return [who, ...L.map((a, i) => [a, (i + s) % L.length]).sort((p, q) => p[1] - q[1]).map(p => p[0])].slice(0, n); },
    hold(L) { for (const a of L) if (!home.some(h => h[0] === a)) home.push([a, a.x, a.z]); }, /* 놀이터를 가리는 친구는 잠깐 멀리 */ clear(x, z, r, L) { for (const a of c.homeA()) if (!L.includes(a) && a.x < 400 && hypot(a.x - x, a.z - z) < r) { P.hold([a]); a.x = a.tx = a.z = a.tz = 900; } },
    rest(a) { a.dry = 0; a.roll = a.tilt = 0; a.sy = 1; a.y = 0; a.tw = 0; },
  };
  const GAMES = { box: makeBox(c, P), photo: makePhoto(c, P), hide: makeHide(c, P) };

  /* ---------- 부탁하는 친구 ---------- */
  const free = a => !a.guest && !a.pal && a.x < 400 && a !== c.mate() && a.kind !== c.bday();
  const nextKind = () => { const k = ORDER[(my().k || 0) % 3]; return k !== 'box' && c.homeA().filter(a => !a.guest && a.x < 400).length < 3 ? 'box' : k; };
  function choose() {
    const F = c.homeA().filter(free), Q = F.filter(a => !c.caller().some(q => q.kind === a.kind)), L = Q.length ? Q : F; /* 「큰일 났어」 친구와 똑같은 친구가 나란히 서 있지 않게 */ if (!L.length) { c.spare(a => !a.guest && a.x < 400 && a !== c.mate() && a.kind !== c.bday()); wait = 2; return; } const yard = L.filter(a => !a.at), pool = my().t && Math.random() < .6 ? L : yard.length ? yard : L, M = pool.filter(a => a.kind !== last); who = pick(M.length ? M : pool); kind = nextKind(); spot = place(who); if (!spot) { who = null; wait = 2; return; }
    beg = 0; seen = 0; c.todoUi?.();
  }
  /* 서 있을 자리: 길을 막지 않고 앞이 트인 곳 */
  function place(a) { const C = a.at || [0, 7, 0]; for (let k = 0; k < 160; k++) { const e = rnd(0, 6.283), r = a.at ? rnd(0, 4 + k * .03) : rnd(4.6, 8.6), x = C[0] + sin(e) * r, z = C[1] + cos(e) * r * (a.at ? 1 : .75); if (!c.open(x, z) || !c.yardFree(x, z) || !a.at && (Math.abs(x) < 2.4 || Math.abs(x) > 5 || z < 1.5) || !c.spots.every(s => hypot(s.x - x, s.z - z) > 3.4) || c.caller().some(q => hypot(q.x - x, q.z - z) < 4.5 && Math.abs(q.x - x) < 4) && k < 140 || hypot(x - hero.x, z - hero.z) < 2 && k < 80) continue; return [x, z]; } return null; }
  const off = () => { if (who) { who.ask = 0; who.tilt = 0; who.wait = 1.5; who.tx = who.x; who.tz = who.z; who.tag.classList.remove('begs'); } who = null; spot = null; };
  /* 마당 친구가 움직이는 차례: 놀이 중이면 놀이가, 아니면 부탁하는 친구만 제자리로 */
  function lead(a, dt) {
    if (!live) return false; if (game) { if (home.some(h => h[0] === a && a.x > 400)) return true; return !!game.lead?.(a, dt); }
    if (!spot) return false; /* 부탁하는 친구 앞을 가로막은 친구는 조금 비켜 준다 */ if (a !== who) { const u = a.x - spot[0], v = a.z - spot[1], d = hypot(u, v); if (d > 1.9 || !who || a.pal || a.guest || hypot(who.x - spot[0], who.z - spot[1]) > .5) return false; const e = d > .1 ? atan2(u, v) : 1.6; a.tx = spot[0] + sin(e) * 2.8; a.tz = spot[1] + cos(e) * 2.8; goto(a, a.tx, a.tz, 2.2, dt); return true; } const f = hypot(a.x - hero.x, a.z - hero.z), d = hypot(a.x - spot[0], a.z - spot[1]);
    if (d > .15) { if (f > 22 && hypot(spot[0] - hero.x, spot[1] - hero.z) > 19) { a.x = spot[0]; a.z = spot[1]; } else goto(a, spot[0], spot[1], 3.4, dt); return true; }
    a.moving = false; turn(a, f < 14 ? atan2(hero.x - a.x, hero.z - a.z) : 0, dt * 5); return true;
  }

  /* ---------- 부탁 듣기 ---------- */
  function talk() {
    if (!who || game) return; c.stopWalk(); hero.sp = 0; const g = GAMES[kind], a = who, n = my().n[kind] || 0; g.plan(n); jump(a); sfx.friend(4);
    modal(`<img alt="" src="${c.thumb('a', a.kind)}"><h2>${tr(g.name)}</h2><p class="say2">${tr('“{0}”', g.words())}</p><p>${tr(g.how)}</p><div class="row snug"><button class="btn soft" data-k="x">${tr('다음에 할래요')}</button><button class="btn" data-k="go">${icon('heart')}${tr('들어줄게!')}</button></div>`, k => { if (k === 'go' && who === a && live) go(); else if (who === a) { P.say(a, tr('괜찮아! 기다릴게.'), 2.4); beg = -8; } });
  }
  function go() { if (!who || game) return; game = GAMES[kind]; P.halt(); c.stopWalk(); who.say = 0; who.tag.classList.remove('talk', 'begs'); G = new THREE.Group(); W.add(G); $$.add('inderby', 'inpals', 'inask'); goal = null; down = null; game.begin(my().n[kind] || 0); }
  function clear() { if (!G) return; W?.remove(G); G.traverse(o => { if (o.userData.own || o.userData.geo) o.geometry?.dispose(); if (o.userData.own) o.material?.dispose(); if (o.isInstancedMesh) o.dispose(); }); G = null; }
  function leave(end) { const g = game; if (!g) return; g.end(); game = null; pops = []; kit.shut(); clear(); c.close(0); $$.remove('inderby', 'inpals', 'inask'); for (const [a, x, z] of home) { P.rest(a); a.x = a.tx = x; a.z = a.tz = z; a.say = 0; } home = []; hero.y = 0; hero.cheer = 0; $('msg').classList.add('off'); if (end) { const a = who; last = a?.kind || ''; off(); wait = 40; if (a) { a.said = true; P.say(a, tr(pick(['정말 고마워! 네가 최고야.', '덕분에 살았어!', '다음에도 부탁할게!'])), 4); } } else { beg = -6; seen = 1; } }
  const quit = () => { if (game) leave(false); };

  /* r = { n3: 별, gain: { 동물: 하트 }, title, sub, shot } */
  function done(r) {
    const D = my(), g = game, today = dayNo(); if (D.d !== today) { D.d = today; D.c = 0; } const full = D.c < 4; D.c++; const pay = [10, 20, 32][r.n3 - 1]; if (r.n3 > 1) D.n[kind] = (D.n[kind] || 0) + 1; D.t = (D.t || 0) + 1; D.k = (ORDER.indexOf(kind) + 1) % 3; kit.note(''); c.did('ask'); c.addStars(pay); sfx.win();
    const K = Object.keys(r.gain), was = {}, up = []; for (const k of K) { was[k] = S.love[k] || 0; const n = full ? r.gain[k] : min(1, r.gain[k] - 1); for (const h of n > 0 ? grow(S, k, n) : []) up.push([k, h]); } const q = prizesOf('ask').find(q => q[1] <= D.t && !S.gift[DECOS[q[0]][3]]), won = q && [q[0], tr(c.prize(q[0]))]; c.save();
    const then = f => won ? (sfx.win(), modal(`<h2>${tr('선물이에요!')}</h2><img alt="" src="${c.thumb('d', won[0])}"><p>${tr('부탁을 {0}번 들어줬어요! 선물 「{1}」, 꾸미기에서 놓아 보세요.', q[1], won[1])}</p><button class="btn" data-k="x">${tr('좋아요')}</button>`, f)) : f();
    modal(`<h2>${r.title}</h2>${r.shot?.length > 9 ? `<div class="polar"><img alt="" src="${r.shot}"></div>` : ''}${kit.stars(r.n3)}${r.sub ? `<p>${r.sub}</p>` : ''}<div class="pfr">${K.map(k => `<span><img alt="" src="${c.thumb('a', k)}">${heartRow(icon, S.love[k], S.love[k] > was[k] ? 'up' : '')}<small>${c.nameOf(k)}</small></span>`).join('')}</div><p class="pay">${icon('star', 'star')}+${pay}</p><div class="row snug"><button class="btn soft" data-k="x">${tr('그만하기')}</button><button class="btn" data-k="go">${tr('한 번 더')}</button></div>`, k => c.friendGifts(up, () => then(() => { if (!live || game !== g) return; if (k === 'go') { const a = who; g.end(); kit.shut(); clear(); for (const h of home) P.rest(h[0]); G = new THREE.Group(); W.add(G); if (a) { g.plan(my().n[kind] || 0, true); P.halt(); g.begin(my().n[kind] || 0); } } else leave(true); })));
  }

  /* ---------- 걸어 다니며 하는 놀이의 걸음 ---------- */
  /* o = { max: 빠르기, soft: 얼마나 스르르 움직이는지(클수록 바로), far: [x, z, r] 벗어나지 않을 곳, push: [x, z] 떠미는 바람 } */
  function drive(dt) {
    const o = game?.roam; if (!o) { hero.sp *= .8; return true; } let x = input.x, z = input.y; const l = hypot(x, z); if (l > 1) { x /= l; z /= l; } if (l > .15) goal = null;
    if (goal) { const dx = goal[0] - hero.x, dz = goal[1] - hero.z, d = hypot(dx, dz), m = min(1, .35 + d * .42); if (d < .3) goal = null; else { x = dx / d * m; z = dz / d * m; } still = hypot(hero.x - (goal?.[2] ?? 1e9), hero.z - (goal?.[3] ?? 1e9)) < dt * .5 ? still + dt : 0; if (goal) { goal[2] = hero.x; goal[3] = hero.z; } if (still > .35) goal = null; }
    if (o.far) { const dx = hero.x + x * .6 - o.far[0], dz = hero.z + z * .6 - o.far[1], d = hypot(dx, dz); if (d > o.far[2]) { const k = max(0, (x * dx + z * dz) / d); x -= dx / d * k * 1.02; z -= dz / d * k * 1.02; o.edge?.(); } }
    const k = 1 - Math.exp(-dt * o.soft), vx = vel[0], vz = vel[1]; vel[0] += (x * o.max + (o.push?.[0] || 0) - vx) * k; vel[1] += (z * o.max + (o.push?.[1] || 0) - vz) * k; o.kick?.(vel[0] - vx, vel[1] - vz); hero.x += vel[0] * dt; hero.z += vel[1] * dt; const m = hypot(x, z); if (m > .08) turn(hero, atan2(x, z), dt * o.soft * 1.5); hero.sp += ((m > .05 ? min(9, hypot(...vel)) : 0) - hero.sp) * min(1, dt * 12); return true;
  }

  /* ---------- 날마다 ---------- */
  function start() { live = true; W = c.world(); who = null; spot = null; wait = 4; game = null; home = []; pops = []; G = null; told = 0; }
  function stop() { if (!live) return; if (game) leave(false); off(); live = false; W = null; }
  function step(dt, t, open) {
    if (!live) return; T = t; if (game) { if (noteT > 0 && (noteT -= dt) <= 0) kit.note(''); if (!c.quiet()) game.step(dt); for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += dt; if (p.n > 0 && p.t > .22) { p.t = 0; p.n--; burst(p.a.x, 1.9, p.a.z, 2, 'heart', ['#ff6f91'], 2, .24); } if (p.n <= 0) pops.splice(i, 1); } return; }
    if (c.tour() || c.touring()) return; if (!who) { if ((wait -= dt) < 0 && !c.busy()) choose(); return; } if (!free(who) || !c.homeA().includes(who)) { off(); wait = 2; return; }
    const d = hypot(who.x - hero.x, who.z - hero.z), at = hypot(who.x - spot[0], who.z - spot[1]) < .4; beg += dt; if (!at || c.title()) return; if (beg > 0 && d < 17 && open && !c.busy()) { if (!who.tag.classList.contains('begs')) { who.tag.classList.add('begs', 'talk'); who.tag.innerHTML = `${icon('heart')}<span>${tr('부탁이 있어!')}</span>`; if (!seen) { seen = 1; sfx.friend(3); } } who.say = .5; if ((who.askT = (who.askT || 0) - dt) < 0) { who.askT = 2.8; jump(who); if (d < 11) burst(who.x, 1.9, who.z, 2, 'heart', ['#ff6f91', '#ffd24a'], 1.8, .16); } } else if (who.tag.classList.contains('begs')) { who.tag.classList.remove('begs', 'talk'); who.tag.textContent = c.nameOf(who.kind); who.say = 0; }
    /* 마당 밖에서 부르면 어디인지 한 번 알려 준다 */ if (!told && open && d > 22 && T > 9 && c.calm() && !c.busy()) { told = 1; c.hint(tr('{0} 부탁이 있대요. 지도에서 찾아보세요!', has(c.nameOf(who.kind), '이', '가')), 4); }
  }
  return {
    start, stop, step, lead, go, quit, talk, choose, drive, GAMES, get who() { return who; }, get spot() { return spot; }, get kind() { return kind; }, set kind(k) { kind = k; }, get game() { return game; }, get busy() { return !!game; }, get roam() { return !!game?.roam; }, /* 카메라가 나와 이 친구를 같이 담는다 */ get face() { const a = game ? game.face : spot && who; return a && hypot(a.x - hero.x, a.z - hero.z) < 5 ? a : null; }, get rubs() { return !!game && !game.roam; }, set wait(v) { wait = v; },
    near() { if (!who || game || c.title() || hypot(who.x - hero.x, who.z - hero.z) > NEAR || hypot(who.x - spot[0], who.z - spot[1]) > .4) return null; return { id: 'ask', text: tr('{0}의 부탁 듣기', c.nameOf(who.kind)), icon: 'heart', run: talk }; },
    tap(e) { if (game) { if (!e) game.press?.(); else if (game.roam) { if (!game.down?.(e.clientX, e.clientY, e.pointerId)) down = [e.clientX, e.clientY, e.timeStamp, e.pointerId]; } else game.down?.(e.clientX, e.clientY, e.pointerId); return true; } if (!who || !e || c.title()) return false; const y = c.ray(e), o = y.origin, d = y.direction, px = who.x - o.x, py = 1 - o.y, pz = who.z - o.z, k = px * d.x + py * d.y + pz * d.z; if (hypot(px - d.x * k, py - d.y * k, pz - d.z * k) > 1) return false; if (hypot(who.x - hero.x, who.z - hero.z) < NEAR) talk(); else visit(); return true; },
    rub(e) { game?.move?.(e.clientX, e.clientY, e.pointerId); },
    lift(e) { if (!game) return; if (game.roam) { if (down && down[3] === e.pointerId && e.timeStamp - down[2] < 420 && hypot(e.clientX - down[0], e.clientY - down[1]) < 14) { const p = c.groundAt(e); if (p) { goal = [clamp(p.x, -c.L, c.L), clamp(p.z, -c.L, c.L)]; still = 0; burst(p.x, .1, p.z, 5, 'star', undefined, 1.6, .1); } } down = null; } game.up?.(e.clientX, e.clientY, e.pointerId); },
    view(l, e, tall, asp) { return game?.view?.(l, e, tall, asp) || false; }, pose(m) { game?.pose?.(m, T); }, visit, goal(x, z) { goal = [x, z]; }, row: () => who && !game ? [who.kind] : null,
  };
  function visit() { if (!who || !spot) return; /* 친구 얼굴을 가리지 않게 옆으로 비켜 선다 */ const s = spot[0] < 0 ? 1 : -1, [x, z] = [[s, 1.5, .9], [-s, 1.5, .9], [s, 1.7, .1], [-s, 1.7, .1], [0, 0, 1.9]].map(([k, a, b]) => [spot[0] + k * a, spot[1] + b]).find(p => c.open(...p) && c.yardFree(...p)) || [spot[0], spot[1] + 1.9]; c.goTo(x, z, () => { if (who && !c.busy()) hero.a = atan2(who.x - hero.x, who.z - hero.z); }); }
}
