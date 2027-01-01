// 겨울 축제 눈싸움: 요새 뒤에 숨은 동물 친구들과 눈덩이를 주고받는다. 다 맞은 친구는 하하 웃는 눈사람이 된다. 세 판을 이기고 기념사진을 찍는다
import { SCR } from '../size.js';
import * as THREE from '../vendor/three.module.min.js';
import { MAT, ANIMALS, DECOS } from '../models.js';
import { tr } from '../lang.js';
import { music, pace } from '../sound.js';
import { SPOT } from '../neck.js';
import { worn } from '../coat.js'; import { speak } from '../mouth.js';
import { rnd, clamp, mix, pick, shuffle, RAIN } from '../quest/kit.js';
import { layered } from './art.js';
import { byDate, seasonNow } from './season.js';
import { fortGeo, ballGeo, capGeo, blobGeo, bucketGeo, suitGeo, spotGeo, dotGeo, laneGeo, decoyGeo, sleighGeo, boxGeo, signGeo, SNOWPRIZE } from './seasonart.js';
const { sin, cos, hypot, atan2, min, max, abs, PI, random } = Math, T17 = Math.tan(17 * PI / 180), WHITE = ['#ffffff', '#e4f0fc', '#cfe2f6'], LIFE = 5, HID = -.74;
export const FIELDS = ['포근한 눈밭', '꽁꽁 언덕', '눈보라 봉우리'];
/* 눈밭마다: 판마다 나오는 친구 수, 맞아야 하는 횟수, 던질 준비 시간, 눈덩이가 나는 시간, 숨어 있는 시간, 내가 갈 곳을 미리 아는 정도 */
const LV = [{ n: [2, 2, 3], hp: [2, 3, 3], wind: 1.15, fly: 1.35, rest: [1.1, 2.4], lead: 0, cap: 1 }, { n: [2, 3, 3], hp: [3, 3, 3], wind: .9, fly: 1.15, rest: [.8, 1.9], lead: .35, cap: 2 }, { n: [3, 3, 3], hp: [3, 4, 4], wind: .7, fly: 1, rest: [.5, 1.4], lead: .65, cap: 2 }];
/* 친구마다 던지는 버릇이 다르다: [첫인사, 요새를 옮기는 정도, 눈덩이 크기, 나는 시간] */
const FOES = { bear: ['내 눈덩이는 아주 커다래!', .15, 1.15, 1.25], cat: ['나는 번개처럼 던져! 야옹!', .45, .72, .8], rabbit: ['깡충! 나를 맞힐 수 있을까?', .85, .72, 1], fox: ['히히, 진짜 나를 찾아봐!', .5, .72, 1], penguin: ['배로 쭈르르 미끄러질 거야!', .9, .72, 1], squirrel: ['한 번에 세 개씩 던질 거야!', .35, .55, 1.05], duck: ['꽥! 눈싸움은 내가 최고야!', .4, .8, 1] };
const OUCH = ['앗, 차가워!', '으아, 눈이다!', '히히, 맞았다!', '에취!'], MAN = ['하하하, 눈사람이 됐어!', '우아, 폭신폭신해!', '으하하, 졌다 졌어!'];
const LAY = [[[-2.5, -1.9], [0, -2.9], [2.5, -1.9]], [[-2.9, -2.7], [-1.02, -1.7], [1.02, -1.7], [2.9, -2.7]], [[-2.8, -1.6], [-1.35, -3.1], [1.35, -3.1], [2.8, -1.6]], [[0, -1.6], [-2.6, -2.2], [2.6, -2.2], [0, -3.6]]], PAY = [30, 38, 48];

export function makeSnow(c) {
  const { S, $, hero, sfx, burst, hint, modal, icon, jump, turn, project, input } = c; S.snowy ??= { n: 0, w: 0, open: 0, m: {} };
  let X = 0, Z = 0, W = null, on = false, st = 'off', t = 0, T = 0, lv = 0, round = 0, kx = 1, kz = 1, PZ = 0, F = [], Q = [], N = [], P = null, B = [], life = LIFE, inv = 0, cool = 0, next = null, tx = 0, vx = 0, drag = false, trip = 0, sled = null, sledT = 0, roll = null, rollT = 0, gift = null, sent = [], box = null, shot = '', win = false, tip = 0, idle = 0, me = {}, mats = null, streak = 0, lay = 0, from = [0, 0], own = [];
  const mesh = (g, m = MAT.soft, shade = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shade; return o; }, name = k => c.nameOf(k);
  const flat = () => mats ??= [new THREE.MeshBasicMaterial({ color: '#ff5f86', transparent: true, opacity: .95, depthWrite: false }), new THREE.MeshBasicMaterial({ color: '#ff7f9f', transparent: true, opacity: .42, depthWrite: false })];

  /* ---------- 겨울에만 서는 눈밭 ---------- */
  function start() {
    st = 'off'; on = seasonNow(S) === 'wi'; F = []; if (!on) return; [X, Z] = c.at.fest; W = c.world(); kx = kz = 1; build(0, true); for (const f of F) for (const e of [-.55, 0, .55]) c.hard.push({ x: f.x + e, z: f.z, r: .5 });
    const x = X - 4.75, z = Z + 1.3, m = layered(mesh(signGeo()), .1); m.receiveShadow = true; m.position.set(x, 0, z); m.rotation.y = .22; W.add(m); for (const e of [-1, 0, 1]) c.hard.push({ x: x + e, z, r: .4 });
    c.place({ id: 'snowy', x: x + .3, z: z + 1.6, r: 1.9, y: 2.5, tx: x, tz: z, h: 2, name: '눈싸움', label: '눈싸움 하기', icon: 'medal', run: card });
  }
  function build(i, now) { lay = i; for (const f of F) f.m.removeFromParent(); F = LAY[i].map(([a, b], k) => { const m = mesh(fortGeo(k + i)); m.receiveShadow = true; const f = { x: X + a * kx, z: Z + b * kz, hp: 5, m, up: now ? 1 : -k * .12, wob: 0 }; m.position.set(f.x, 0, f.z); m.scale.set(1, now ? 1 : .01, 1); W.add(m); return f; }); }
  const stars = n => `<div class="st3">${[1, 2, 3].map(k => `<i class="${k <= n ? 'on' : ''}">${icon('star')}</i>`).join('')}</div>`;
  function card() {
    if (st !== 'off') return; sfx.pop(); const D = S.snowy, q = SNOWPRIZE.find(q => q[1] > D.w);
    modal(`<h2>${tr('겨울 축제 눈싸움')}</h2><p class="rl">${tr('요새 뒤의 친구가 고개를 내밀면 눌러서 던져요!')}</p><div class="cups">${FIELDS.map((n, i) => `<button data-k="${i <= D.open ? 'c' + i : 'no'}" class="${i <= D.open ? '' : 'lock'}"><img alt="" src="${c.thumb('d', ['d_sduck', 'd_sfort', 'd_sking'][i])}"><span>${tr(n)}</span><em>${i > D.open ? icon('lock') : stars(D.m[i] || 0)}</em></button>`).join('')}</div>${q ? `<p class="sit2">${tr('{0}번 더 이기면 선물 「{1}」!', q[1] - D.w, tr(DECOS[q[0]][0]))}</p>` : ''}<button class="btn soft" data-k="x">${tr('닫기')}</button>`, k => { if (k === 'no') { sfx.no(); hint(tr('앞의 눈밭에서 이기면 열려요!'), 3); setTimeout(card, 0); } else if (/^c\d/.test(k)) go(+k[1]); });
  }

  /* ---------- 시작과 끝 ---------- */
  async function go(level) {
    if (st !== 'off' || !on) return; c.stopWalk(); st = 'wait'; t = 0; lv = level; const w = W = c.world(); document.body.classList.add('inderby', 'insnow'); const M = S.mate && ANIMALS[S.mate] ? S.mate : pick(['puppy', 'hamster', 'sheep']); N = shuffle(Object.keys(FOES).filter(k => k !== M)).slice(0, 3); await c.need([...N, M]); if (c.world() !== w || st !== 'wait') return;
    const tall = SCR.w < SCR.h; kx = tall ? .84 : 1; kz = tall ? 1.2 : 1; PZ = Z + 3.3 * (tall ? 1.12 : 1); life = LIFE; inv = cool = trip = streak = idle = 0; next = null; tip = 0; drag = false; round = 0; shot = ''; win = false; B = []; sled = roll = gift = null; tx = 0; vx = 0; me = {};
    from = [hero.x, hero.z]; if (hypot(hero.x - X, hero.z - PZ) > 9) from = [X - 3, PZ + 2]; hero.y = 0; hero.sp = 0;
    P = { who: M, b: c.addAnimal(M, X + 3.75 * kx, PZ + .15), size: .2, ready: 0, go: null, say: 0, m: mesh(ballGeo()) }; P.b.a = PI; W.add(P.m); P.tag = tag();
    ui(); music('jingle', true); build(0); foes(); st = 'in'; t = 0; sfx.boing(); c.save(); note(`<b>${tr(FIELDS[lv])}</b><span>${tr('친구들을 모두 눈사람으로 만들어요!')}</span>`, 'win');
  }
  const tag = () => { const d = c.bubble(''); d.classList.add('talk', 'dtag'); return d; };
  function foes() {
    for (const q of Q) drop(q); const n = LV[lv].n[round], at = shuffle(F.map((_, i) => i)).slice(0, n); Q = N.slice(0, n).map((who, i) => { const f = F[at[i]], q = { i, who, f, s: 'hide', t: 0, w: rnd(.4, 1.2) + i * .5, hp: LV[lv].hp[round], max: LV[lv].hp[round], say: 0, b: c.addAnimal(who, f.x, f.z - .62) }; q.b.a = 0; q.b.y = HID; q.tag = tag(); q.ball = mesh(ballGeo()); q.ball.visible = false; W.add(q.ball); q.w += 1.2; return q; }); faces();
  }
  const drop = q => { for (const o of [q.ball, q.suit, q.cap, q.blob, q.pail, q.fake]) o?.removeFromParent(); q.tag?.remove(); if (q.b) { q.b.m.removeFromParent(); c.free(q.b.m); } };
  function clean() {
    for (const q of Q) drop(q); Q = []; if (P) { P.m.removeFromParent(); drop(P); } P = null; for (const p of B) kill(p); B = []; for (const o of [sled?.m, roll?.m, roll?.lane, gift?.m]) o?.removeFromParent(); sled = roll = gift = null; for (const k in me) me[k].removeFromParent(); me = {}; if (mats) for (const m of mats) m.dispose(); mats = null; for (const M of own) M.dispose(); own = []; box?.remove(); box = null; pace(1); document.body.classList.remove('inderby', 'insnow'); hero.y = 0; hero.throwT = 0; hero.cheer = 0;
  }
  const recall = () => { for (const [q, x, z] of sent) { q.x = q.tx = x; q.z = q.tz = z; q.said = true; } sent = []; }, away = () => { for (const q of c.homeA()) if (q.x < 400 && (N.includes(q.kind) || q.kind === P?.who || hypot(q.x - X, q.z - Z) < 7)) { sent.push([q, q.x, q.z]); q.x = q.tx = 900; q.z = q.tz = 900; } };
  function leave() { clean(); st = 'off'; recall(); kx = kz = 1; build(0, true); hero.x = X - 3.2; hero.z = Z + 3.7; hero.a = 0; hero.sp = 0; music(-1); c.tune(); }
  function stop() { if (st !== 'off') clean(); sent = []; F = []; st = 'off'; }

  /* ---------- 위쪽 표시 ---------- */
  function ui() { box?.remove(); box = document.createElement('div'); box.id = 'derby'; box.className = 'snowui'; box.innerHTML = `<button class="round" data-p="x" aria-label="${tr('그만하기')}">${icon('x')}</button><div class="sh"></div><div class="sf"></div><div class="spl"></div>`; box.onclick = e => { if (e.target.closest('[data-p]')) { sfx.pop(); leave(); } }; document.body.append(box); hearts(); }
  const hearts = () => { box.querySelector('.sh').innerHTML = Array.from({ length: LIFE }, (_, i) => `<i class="${i < life ? 'on' : ''}">${icon('heart')}</i>`).join('') + `<b>${tr('{0}판', round + 1)}</b>`; };
  const faces = () => { box.querySelector('.sf').innerHTML = Q.map(q => `<div><img alt="" src="${c.thumb('a', q.who)}"><i></i></div>`).join(''); }, face = q => { const e = box.querySelectorAll('.sf div')[q.i]; if (e) { e.firstChild.nextSibling.style.height = (1 - max(0, q.hp) / q.max) * 100 + '%'; e.classList.toggle('man', q.hp <= 0); } };
  function note(html, cls = '') { box?.querySelector('.dn')?.remove(); if (!html || !box) return; const d = document.createElement('div'); d.className = 'dn ' + cls; d.innerHTML = html; box.append(d); }
  const puff = (x, y, z, n = 14, p = 2.6) => burst(x, y, z, Math.ceil(n * .8), 'puff', WHITE, p, .115), talk = (q, s, l = 1.3) => { q.tag.textContent = s; q.say = l; speak(q.b, l); };

  /* ---------- 눈덩이 ---------- */
  function fling(o) { const m = mesh(ballGeo()); m.scale.setScalar(o.s || .17); W.add(m); const p = { t: 0, h: 1.5, ...o, m }; m.position.set(p.x, p.y, p.z); if (!p.me) { const [a, b] = flat(); p.ring = mesh(spotGeo(), a, false); p.dot = mesh(dotGeo(), b, false); for (const g of [p.ring, p.dot]) { g.position.set(p.tx, .07, PZ); g.renderOrder = 3; W.add(g); } p.ring.scale.setScalar(p.r); } B.push(p); return p; }
  const kill = p => { p.m.removeFromParent(); p.ring?.removeFromParent(); p.dot?.removeFromParent(); };
  const bare = q => q.s !== 'man' && (q.s !== 'hide' || q.f.hp <= 0);
  function stepBalls(dt) {
    for (const p of [...B]) { p.t += dt; const k = min(1, p.t / p.T); if (p.q && bare(p.q)) { p.tx = p.q.b.x; p.tz = p.q.b.z; p.ty = .75; } if (p.aim === 'sled' && sled) p.tx = sled.x; if (p.aim === 'roll' && roll) p.tz = roll.z; p.m.position.set(mix(p.x, p.tx, k), mix(p.y, p.ty, k) + sin(k * PI) * p.h, mix(p.z, p.tz, k)); p.m.rotation.set(p.t * 9, p.t * 4, 0); if (p.dot) { p.dot.scale.setScalar(max(.01, p.r * k)); p.ring.scale.setScalar(p.r * (1 + sin(T * 14) * .04)); } if (k >= 1) { B.splice(B.indexOf(p), 1); kill(p); p.me ? landMe(p) : landFoe(p); } }
  }
  function landMe(p) {
    const y = p.ty; if (p.aim === 'sled' && sled && !sled.hit) { sled.hit = 1; sled.t0 = T; puff(sled.x, 1, sled.z, 16); burst(sled.x, 1.4, sled.z, 14, 'star', RAIN, 3.4, .18); sfx.coin(); sfx.friend(5); gift = { m: mesh(boxGeo()), x: sled.x, z: sled.z, t: 0 }; W.add(gift.m); return; }
    if (p.aim === 'roll' && roll) { puff(roll.x, 1.1, roll.z + .5, 12); sfx.hit(); if (--roll.hp <= 0) { puff(roll.x, .8, roll.z, 34, 4.4); sfx.crash(); burst(roll.x, 1, roll.z, 10, 'star', RAIN, 3.4, .17); c.addStars(1); endRoll(); } return; }
    if (p.q) { if (bare(p.q)) return hitFoe(p.q, 1); if (p.q.s !== 'man') return chip(p.q.f); } if (p.f) return chip(p.f); puff(p.tx, y + .1, p.tz, 9, 1.8); sfx.soft(50, .08);
  }
  function chip(f, n = 1) { if (f.hp <= 0) return puff(f.x, .3, f.z + .3, 8, 1.8); f.hp -= n; f.wob = 1; puff(f.x + rnd(-.3, .3), .8, f.z + .3, n > 1 ? 34 : 12, n > 1 ? 4.4 : 2.2); n > 1 ? sfx.crash() : sfx.puff(); if (f.hp <= 0) { for (const q of Q) if (q.f === f && q.s === 'hide') q.w = min(q.w, .5); } }
  function hitFoe(q, n) {
    q.hp -= n; streak++; sfx.hit(); puff(q.b.x, 1, q.b.z + .3, 16); burst(q.b.x, 1.5, q.b.z, 5, 'star', ['#ffe27a', '#ffffff'], 2.6, .16); q.ball.visible = false; q.fake?.removeFromParent(); q.fake = null; wear(q); face(q); if (streak === 3 || streak === 6) hint(tr('{0}번 이어서 맞혔어요!', streak), 1.4);
    if (q.hp <= 0) { q.s = 'man'; q.t = 0; q.b.tilt = 0; sfx.giggle(3); jump(q.b); talk(q, tr(pick(MAN)), 1.8); q.suit = mesh(suitGeo()); W.add(q.suit); q.cap?.removeFromParent(); q.cap = null; q.pail = top(q, bucketGeo()); if (!Q.some(k => k.s !== 'man')) { st = 'gap'; t = 0; $('msg').classList.add('off'); } }
    else { q.s = 'hit'; q.t = 0; jump(q.b); talk(q, tr(pick(OUCH)), 1); }
  }
  // 머리 위에 얹기: 친구마다 정수리 자리가 다르다
  // 친구와 주인공은 보는 쪽으로 살짝 눕혀 그리므로, 얹는 것도 똑같이 눕힌다
  function stick(m, fit, near = .07) { if (!fit) return m; const M = m.material = worn(fit, near); m.frustumCulled = false; m.onBeforeRender = (r, s, cam) => M.userData.aim(cam); own.push(M); return m; }
  function top(q, g) { const m = stick(mesh(g), q.b.m.userData.coat?.fit), P0 = SPOT[q.who].top, h = q.b.m.bones?.head, a = h?.userData.at; m.position.set(0, P0[0] - (a?.y || 0) + (g === bucketGeo() ? -.03 : .02), P0[1] - (a?.z || 0)); m.scale.setScalar(P0[2] * 1.05); (h || q.b.m).add(m); return m; }
  function wear(q) { if (!q.cap && q.hp > 0) q.cap = top(q, capGeo()); if (!q.blob && q.max - q.hp > 1 && q.hp > 0) { q.blob = mesh(blobGeo()); W.add(q.blob); } }
  function landFoe(p) {
    const d = abs(hero.x - p.tx); if (d < p.r + .12 && inv <= 0) return hurt(); puff(p.tx, .15, PZ, p.r > 1 ? 22 : 10, p.r > 1 ? 3 : 2); sfx.soft(46, .1); if (d < p.r + .6 && inv <= 0) { dodged = (dodged + 1) % 3; if (!dodged) burst(hero.x, 2.4, hero.z, 4, 'star', ['#bfe6ff', '#ffffff'], 2, .13); }
  }
  let dodged = 0;
  function hurt() {
    life--; inv = 1.5; streak = 0; hearts(); puff(hero.x, 1.3, hero.z, 24, 3.4); sfx.puff(); sfx.no(); hero.vh = 1; box.querySelector('.sh').classList.remove('sk'); void box.offsetWidth; box.querySelector('.sh').classList.add('sk'); const e = box.querySelector('.spl'); e.innerHTML = Array.from({ length: 5 }, () => `<i style="left:${rnd(6, 88).toFixed(0)}%;top:${rnd(16, 78).toFixed(0)}%;--s:${rnd(46, 104).toFixed(0)}px"></i>`).join('');
    if (life <= LIFE - 2 && !me.cap) { me.cap = stick(mesh(capGeo()), hero.m.m.userData.coat?.fit, .3); me.cap.scale.set(1.08, 1.3, 1.08); me.cap.position.set(0, -.03, -.02); hero.m.b.hat.add(me.cap); } if (life <= 0) { st = 'lost'; t = 0; for (const p of B) kill(p); B = []; me.suit = mesh(suitGeo()); W.add(me.suit); $('msg').classList.add('off'); note(`<b>${tr('눈사람이 됐어요!')}</b>`, 'win'); music(-1); sfx.giggle(2); for (const q of Q) q.ball.visible = false; }
  }

  /* ---------- 내가 던지기 ---------- */
  function shoot(o) {
    if (cool > 0) { next = o; return; } next = null; cool = .36; idle = 0; hero.throwT = 1; hero.cheer = 0; const one = (o, d = 0) => { const x = hero.x + .25 + d * .2, L = hypot(o.x - x, o.z - PZ); fling({ me: 1, x, y: 1.55, z: PZ - .5, tx: o.x, ty: o.y ?? .75, tz: o.z, T: .3 + L * .028, h: .55 + L * .1, q: o.q, f: o.f, aim: o.aim, s: .18 }); };
    hero.a = atan2(o.x - hero.x, o.z - PZ); one(o); if (trip > 0) { const L = Q.filter(q => q !== o.q && bare(q)); for (const d of [-1, 1]) { const q = L.shift(); one(q ? { q, x: q.b.x, z: q.b.z } : { x: o.x + d * 1.1, z: o.z, y: .2 }, d); } } sfx.throw();
  }
  const aimQ = q => ({ q, x: q.b.x, z: q.b.z, y: bare(q) ? .75 : .6 });
  function tap(e) {
    if (st === 'off') return false; if (st === 'in' && S.snowy.n && t > .9 && t < 3.6) { t = 3.6; for (const q of Q) q.hi = 1; } if (st !== 'play') return true; idle = 0;
    if (!e) { if (P.ready) return launch(), true; const q = Q.filter(q => q.s !== 'man').sort((a, b) => bare(b) - bare(a) || abs(a.b.x - hero.x) - abs(b.b.x - hero.x))[0]; if (roll && roll.z > Z - 2.4) shoot({ aim: 'roll', x: roll.x, z: roll.z, y: .8 }); else if (q) shoot(aimQ(q)); return true; }
    const x = e.clientX, y = e.clientY, a = project(X, 0, Z), b = project(X + 1, 0, Z), u = abs(b[0] - a[0]); let g = null, gd = 1; const see = (px, py, pz, r, f) => { const s = project(px, py, pz), d = hypot(s[0] - x, s[1] - y) / max(38, r * u); if (d < gd) { gd = d; g = f; } };
    if (P.ready) see(P.m.position.x, .6, P.m.position.z, 1.1, launch); if (roll) see(roll.x, .8, roll.z, .95, () => shoot({ aim: 'roll', x: roll.x, z: roll.z, y: .8 })); if (sled && !sled.hit) see(sled.x, .7, sled.z, 1.05, () => shoot({ aim: 'sled', x: sled.x, z: sled.z, y: .8 }));
    for (const q of Q) if (q.s !== 'man') see(q.b.x, q.b.y + .75, q.b.z, bare(q) ? 1 : .8, () => shoot(aimQ(q))); if (g) { g(); return true; }
    const p = c.groundAt(e); if (!p) return true; if (p.z > Z + 1.5 * kz) { drag = true; move(p.x); return true; } const f = F.find(f => hypot(f.x - p.x, f.z - p.z) < 1.1 && f.hp > 0); shoot(f ? { f, x: f.x, z: f.z + .2, y: .5 } : { x: clamp(p.x, X - 5, X + 5), z: max(p.z, Z - 4.6 * kz), y: .1 }); return true;
  }
  const lim = v => clamp(v, -3.3 * kx, 2.55 * kx), move = x => { tx = lim(x - X); idle = 0; if (tip < 2) tip = 2; };
  function rub(e) { if (st !== 'play' || !drag) return; const p = c.groundAt(e); if (p) move(p.x); }

  /* ---------- 상대 친구들 ---------- */
  const aiming = () => Q.filter(q => q.s === 'up' || q.s === 'aim').length, home = q => { q.s = 'hide'; q.t = 0; q.w = rnd(...LV[lv].rest); q.b.tilt = 0; q.ball.visible = false; };
  function shift(q) { const L = F.filter(f => f.hp > 0 && f !== q.f && !Q.some(o => o !== q && o.f === f && o.s !== 'man')); if (!L.length) return home(q); q.f = pick(L); q.s = 'run'; q.t = 0; q.ball.visible = false; }
  const after = q => q.f.hp <= 0 || random() < FOES[q.who][1] * (round ? 1 : .5) ? shift(q) : home(q);
  function fire(q) {
    const O = FOES[q.who], L = LV[lv], T0 = L.fly * O[3], to = lim(hero.x - X + vx * T0 * L.lead * rnd(.3, 1) + rnd(-.5, .5) * (1 - L.lead)), P0 = { x: q.b.x, y: 1.6, z: q.b.z + .2, ty: .2, tz: PZ, T: T0, r: O[2], h: 2.5, s: O[2] > 1 ? .42 : O[2] < .6 ? .14 : .2 }; q.ball.visible = false; q.b.tilt = .22; sfx.throw();
    if (q.who === 'squirrel') for (const d of [-1, 0, 1]) fling({ ...P0, tx: X + to + d * 1.25, T: T0 + abs(d) * .12 }); else fling({ ...P0, tx: X + to });
  }
  function stepFoe(q, dt) {
    q.t += dt; const b = q.b; let ty = 0, face0 = 0; b.moving = false;
    if (q.s === 'hide') { ty = q.f.hp > 0 ? HID : 0; b.x += (q.f.x - b.x) * min(1, dt * 9); b.z += (q.f.z - .62 - b.z) * min(1, dt * 9); if (st === 'play' && (q.w -= dt) < 0 && aiming() < LV[lv].cap) { if (q.who === 'fox' && !q.fake && random() < .55) { const L = F.filter(f => f !== q.f && f.hp > 0); if (L.length) { const f = pick(L); q.fake = mesh(decoyGeo()); q.fake.position.set(f.x, -.9, f.z - .5); q.fake.userData.t = 0; W.add(q.fake); q.w = .9; } else q.s = 'up'; } else q.s = 'up'; q.t = 0; } }
    else if (q.s === 'up') { if (q.t > .2) { q.s = 'aim'; q.t = 0; } }
    else if (q.s === 'aim') { const w = LV[lv].wind * (q.who === 'cat' ? .75 : q.who === 'bear' ? 1.25 : 1), k = min(1, q.t / w), s = FOES[q.who][2] > 1 ? .42 : .2; b.tilt = -.2 * k; q.ball.visible = true; q.ball.scale.setScalar(s * (.3 + .7 * min(1, k * 1.6))); face0 = atan2(hero.x - b.x, PZ - b.z); if (q.t > w && st === 'play') { fire(q); q.s = 'stay'; q.t = 0; } }
    else if (q.s === 'stay') { b.tilt = mix(.22, 0, min(1, q.t * 4)); if (q.t > .5) after(q); }
    else if (q.s === 'run') { const d = c.goto(b, q.f.x, q.f.z - .62, q.who === 'penguin' ? 5.2 : q.who === 'rabbit' ? 4.2 : 3.3, dt); if (q.who === 'penguin') { b.tilt = d > .5 ? 1.15 : 0; ty = d > .5 ? .22 : 0; if (random() < dt * 20) puff(b.x, .1, b.z, 1, 1); } if (q.who === 'rabbit' && !b.hop && d > .6) jump(b); if (d < .1 || q.t > 4) { b.tilt = 0; home(q); } }
    else if (q.s === 'hit') { b.tilt = sin(q.t * 26) * .12; if (q.t > .85) { b.tilt = 0; after(q); } }
    else if (q.s === 'man') { const k = min(1, q.t * 2.4), e = 1 + sin(k * PI) * .18; if (q.suit) { const s = max(.01, k * e) * (/bear|penguin/.test(q.who) ? 1.2 : 1.1); q.suit.scale.set(s, s * (q.who === 'bear' ? .72 : .84), s); } if (random() < dt * .35 && q.t > 1) jump(b); b.tilt = sin(q.t * 3 + q.i) * .04; }
    b.y = (b.y || 0) + (ty - (b.y || 0)) * min(1, dt * 13); if (q.s !== 'run' || !b.moving) turn(b, face0, dt * 8); c.drawAnimal(b, dt); if (q.ball.visible) q.ball.position.set(b.x, b.y + SPOT[q.who].top[0] + .42, b.z - .05);
    if (q.fake) { const u = q.fake.userData; u.t += dt; q.fake.position.y = -.9 + .95 * sin(min(1, u.t / 1.1) * PI); q.fake.rotation.z = sin(u.t * 14) * .1; if (u.t > 1.1) { q.fake.removeFromParent(); q.fake = null; } }
    if (q.suit) { q.suit.position.set(b.x, b.y + b.hop, b.z); q.suit.rotation.set(b.tilt, b.a, 0, 'YXZ'); } if (q.blob) { q.blob.position.set(b.x, b.y + b.hop, b.z); q.blob.rotation.set(b.tilt, b.a, 0, 'YXZ'); q.blob.visible = !q.suit; }
    q.say = max(0, q.say - dt); c.putTag(q.tag, b.x, 2 + (b.y || 0) * .5, b.z, q.say > 0); if (!q.tag.hidden) keep(q.tag, b.x, 2, b.z);
  }
  const keep = (d, x, y, z) => { const k = d.offsetWidth / 2 + 6, p = project(x, y, z); d.style.transform = `translate(${clamp(p[0], k, SCR.w - k).toFixed(1)}px,${max(d.offsetHeight + 60, p[1]).toFixed(1)}px) translate(-50%,-100%)`; };

  /* ---------- 내 친구가 굴리는 큰 눈덩이 ---------- */
  function launch() { if (!P?.ready || P.go) return; const L = Q.filter(q => q.s !== 'man'); if (!L.length) return; const f = L.map(q => q.f).sort((a, b) => L.filter(q => q.f === b).length - L.filter(q => q.f === a).length)[0], q = L.find(q => q.f === f); P.ready = 0; P.go = { t: 0, f, q, x: P.m.position.x, z: P.m.position.z }; jump(P.b); talk(P, tr('데굴데굴, 간다!'), 1.2); sfx.rush(); hero.cheer = .6; tip = 9; }
  function stepPal(dt) {
    const b = P.b, hx = X + 3.75 * kx, hz = PZ + .15; P.say = max(0, P.say - dt); b.moving = false; b.tilt = 0; if (P.go) {
      const g = P.go; g.t += dt / 1.05; const k = min(1, g.t), tx = g.q.s === 'man' ? g.f.x : g.q.b.x, tz = g.q.s === 'man' ? g.f.z : g.q.b.z; P.m.position.set(mix(g.x, tx, k), .68 + abs(sin(k * PI * 2.5)) * .35 * (1 - k * .5), mix(g.z, tz, k)); P.m.rotation.x -= dt * 9; if (random() < dt * 30) puff(P.m.position.x, .1, P.m.position.z, 1, 1.4);
      if (k >= 1) { const x = P.m.position.x, z = P.m.position.z; puff(x, .8, z, 40, 5); for (const f of F) if (hypot(f.x - x, f.z - z) < 1.5) chip(f, 9); for (const q of [...Q]) if (q.s !== 'man' && hypot(q.b.x - x, q.b.z - z) < 1.7) hitFoe(q, 2); sfx.crash(); P.go = null; P.size = .15; }
    } else { const was = P.size; if (st === 'play') P.size = min(1, P.size + dt / [9, 11, 13][lv]); const r = .16 + P.size * .52, w = P.size < 1 ? sin(T * 1.9) * .32 : 0; P.m.position.set(hx + w - .1, r, hz - .55 - r); P.m.scale.setScalar(r * (P.size >= 1 ? 1 + sin(T * 7) * .05 : 1)); if (P.size < 1 && st === 'play') { P.m.rotation.x -= dt * 3; P.m.rotation.z += cos(T * 1.9) * dt * 2; b.moving = true; b.tilt = .16; } b.x = hx + w; b.z = hz; if (P.size >= 1 && was < 1) { P.ready = 1; sfx.friend(6); jump(b); if (tip < 9) hint(tr('커다란 눈덩이가 다 됐어요! 눈덩이를 눌러요!'), 3); } if (P.ready) { talk(P, tr('눌러 줘!'), .3); if (!b.hop && random() < dt * 2) jump(b); } }
    turn(b, st === 'photo' || st === 'card' ? 0 : PI, dt * 8); c.drawAnimal(b, dt); c.putTag(P.tag, b.x, 1.95, b.z, P.say > 0); if (!P.tag.hidden) keep(P.tag, b.x, 1.95, b.z);
  }

  /* ---------- 선물 썰매와 굴러오는 눈덩이 ---------- */
  function stepSled(dt) {
    if (!sled) { if (st === 'play' && round !== 1 && sledT > 0 && (sledT -= dt) <= 0) { const d = random() < .5 ? 1 : -1; sled = { m: mesh(sleighGeo()), d, x: X - d * 6, z: Z - 4.35 * kz, hit: 0 }; sled.m.rotation.y = d > 0 ? 0 : PI; W.add(sled.m); sfx.ring(); hint(tr('선물 썰매가 지나가요! 맞혀 봐요!'), 2.4); } }
    else { sled.x += sled.d * dt * (sled.hit ? 4.6 : [2, 2.4, 2.8][lv]); sled.m.position.set(sled.x, abs(sin(T * 6)) * .06, sled.z); sled.m.rotation.z = sin(T * 5) * .04 + (sled.hit && T - sled.t0 < .5 ? sin(T * 30) * .12 : 0); if (random() < dt * 14) burst(sled.x - sled.d, .2, sled.z, 1, 'star', ['#ffffff', '#ffe9a3'], 1.2, .12); if ((sled.x - X) * sled.d > 6.4) { sled.m.removeFromParent(); sled = null; } }
    if (gift) { gift.t += dt / .95; const k = min(1, gift.t); gift.m.position.set(mix(gift.x, hero.x, k), 1 + sin(k * PI) * 2.6 + k * .5, mix(gift.z, PZ, k)); gift.m.rotation.set(k * 6, k * 9, 0); if (k >= 1) { gift.m.removeFromParent(); gift = null; burst(hero.x, 2, hero.z, 20, 'star', RAIN, 3.6, .17); sfx.win(); hero.cheer = 1; if (life < LIFE) { life++; hearts(); hint(tr('따끈한 코코아! 하트가 하나 돌아왔어요.'), 2.6); if (life > LIFE - 2 && me.cap) { me.cap.removeFromParent(); me.cap = null; delete me.cap; } } else { trip = 9; hint(tr('마법 장갑! 한 번에 세 개씩 던져요.'), 2.6); } } }
  }
  const endRoll = () => { roll.m.removeFromParent(); roll.lane.removeFromParent(); roll = null; rollT = rnd(6, 9); };
  function stepRoll(dt) {
    if (!roll) { if (st === 'play' && rollT > 0 && (rollT -= dt) <= 0) { const z = Z - 5 * kz, m = mesh(ballGeo()), lane = mesh(laneGeo(), flat()[1], false), x = X + lim(hero.x - X); lane.position.set(x, .06, (Z - 1 + PZ + 1.4) / 2); lane.scale.set(1.5, 1, PZ + 2.4 - Z); lane.renderOrder = 2; W.add(m, lane); roll = { m, lane, x, z, hp: 3, t: 0 }; sfx.thunder(); hint(tr('큰 눈덩이가 굴러와요! 비키거나 세 번 맞혀요!'), 2.8); } return; }
    roll.t += dt; roll.z += dt * [2.7, 3, 3.4][lv] * min(1, .3 + roll.t); const f = F.find(f => f.hp > 0 && abs(f.x - roll.x) < 1.3 && abs(f.z - roll.z) < 1.3), up = f ? 1.05 * cos(clamp((f.z - roll.z) / 1.3, -1, 1) * PI / 2) : 0; roll.m.position.set(roll.x, .78 + up + abs(sin(roll.t * 5)) * .08, roll.z); roll.m.scale.setScalar(.78 * (.7 + roll.hp * .1)); roll.m.rotation.x = roll.t * 4.4; roll.lane.visible = sin(T * 12) > -.4 && roll.z < PZ; if (random() < dt * 18) puff(roll.x + rnd(-.5, .5), .1, roll.z, 1, 1.2);
    if (abs(roll.z - PZ) < .75 && abs(hero.x - roll.x) < 1.08 && inv <= 0) { hurt(); if (roll) { puff(roll.x, .8, roll.z, 26, 4); endRoll(); } return; } if (roll.z > PZ + 3.4) { puff(roll.x, .6, roll.z, 18, 3); endRoll(); }
  }

  /* ---------- 판과 판 사이, 기념사진 ---------- */
  function begin() { st = 'play'; t = 0; sledT = rnd(6, 10); rollT = round === 2 || lv && round ? rnd(5, 8) : 0; note(`<b>${tr('시작!')}</b>`, 'dcnt'); sfx.friend(7); setTimeout(() => { if (box && st === 'play') note(''); }, 750); if (!round && tip < 1) { tip = 1; hint(tr('고개를 내민 친구를 눌러서 눈덩이를 던져요!'), 4); } }
  function photo(w) { st = 'photo'; t = 0; win = w; note(''); trip = 0; for (const p of B) kill(p); B = []; if (roll) endRoll(); if (sled) { sled.m.removeFromParent(); sled = null; } gift?.m.removeFromParent(); gift = null; $('msg').classList.add('off'); for (const f of F) f.hp = max(f.hp, 3); for (const q of Q) { q.b.tilt = 0; q.ball.visible = false; q.fake?.removeFromParent(); q.fake = null; q.say = 0; } for (const q of [...Q, P]) q.tag.hidden = true; P.go = null; P.ready = P.say = 0; music(w ? 'joy' : -1, true); w ? sfx.win() : 0; hero.cheer = 0; }
  const PAT = [[-1.42, 1.15], [-2.5, 1.5], [2.5, 1.5]];
  function stepPhoto(dt) {
    const all = [...Q.map((q, i) => [q.b, ...PAT[i], q]), [P.b, 1.42, 1.15, P]]; for (const [b, x, z, q] of all) { b.y = (b.y || 0) * (1 - min(1, dt * 9)); const d = c.goto(b, X + x, Z + z, 4.4, dt); if (d < .1) { b.moving = false; turn(b, 0, dt * 9); if (!b.hop && random() < dt * 1.5) jump(b); } c.drawAnimal(b, dt); if (q.suit) { q.suit.position.set(b.x, b.y + b.hop, b.z); q.suit.rotation.set(0, b.a, 0); } if (q.blob) q.blob.visible = false; }
    P.m.position.set(X, .5, Z - .6); P.m.scale.setScalar(.01); const d = hypot(X - hero.x, Z + 1.75 - hero.z), k = min(1, dt * 4.5); hero.x += (X - hero.x) * k; hero.z += (Z + 1.75 - hero.z) * k; hero.sp = d > .3 ? 4 : 0; turn(hero, d > .3 ? atan2(X - hero.x, Z + 1.75 - hero.z) : 0, dt * 10);
    if (st === 'photo') { if (t > 1.5 && tip !== 20) { tip = 20; note(`<b>${tr('하나, 둘, 셋!')}</b>`, 'win'); sfx.friend(5); } if (t > 2.9 && !shot) { snap(); note(''); const e = document.createElement('div'); e.className = 'flash'; box.append(e); sfx.click(); hero.cheer = win ? 9 : 0; } if (t > 3.7) result(); }
  }
  function snap() {
    try { const r = c.renderer, d = r.domElement, k = d.width / SCR.w; r.render(c.scene, c.cam); const a = project(X - 3.35, 1, Z + 1.3), b = project(X + 3.35, 1, Z + 1.3), w = min(b[0] - a[0], SCR.w, SCR.h * 4 / 3), h = w * .75, x = clamp((a[0] + b[0]) / 2 - w / 2, 0, SCR.w - w), y = clamp(a[1] - h * .56, 0, SCR.h - h), cv = document.createElement('canvas'); cv.width = 480; cv.height = 360; cv.getContext('2d').drawImage(d, x * k, y * k, w * k, h * k, 0, 0, 480, 360); shot = cv.toDataURL('image/jpeg', .85); } catch { shot = 'x'; }
  }
  function result() {
    st = 'card'; c.did('snowy'); const D = S.snowy, was = D.open, n3 = !win ? 0 : life >= 4 ? 3 : life >= 2 ? 2 : 1, real = byDate() === 'wi', n = Math.round((win ? PAY[lv] + life * 2 : 10) * (real ? 1.5 : 1)); let more = null; D.n++; if (win) { D.w++; D.open = min(2, max(D.open, lv + 1)); D.m[lv] = max(D.m[lv] || 0, n3); const q = SNOWPRIZE.find(q => q[1] === D.w); if (q) more = [q[0], tr(c.prize(q[0]))]; } c.addStars(n); c.save();
    modal(`<h2>${win ? tr('눈싸움에서 이겼어요!') : tr('아까워요! 다음엔 꼭 이겨요.')}</h2>${shot.length > 9 ? `<div class="polar"><img alt="" src="${shot}"></div>` : ''}${win ? stars(n3) : ''}${D.open > was ? `<p class="sit2">${tr('「{0}」이 열렸어요!', tr(FIELDS[D.open]))}</p>` : real ? `<p class="sit2">${tr('진짜 겨울이라 별을 더 받았어요!')}</p>` : ''}<p class="pay">${icon('star', 'star')}+${n}</p><div class="row"><button class="btn soft" data-k="x">${tr('그만하기')}</button><button class="btn" data-k="go">${tr('한 번 더')}</button></div>`, q => {
      const next = () => { const l = win && lv < D.open ? lv + 1 : lv; leave(); if (q === 'go') go(l); }; if (more) modal(`<h2>${tr('선물이에요!')}</h2><img alt="" src="${c.thumb('d', more[0])}"><p>${tr('눈싸움을 {0}번 이겼어요! 선물 「{1}」, 꾸미기에서 놓아 보세요.', D.w, more[1])}</p><button class="btn" data-k="x">${tr('좋아요')}</button>`, next); else next();
    });
  }

  /* ---------- 매 순간 ---------- */
  function step(dt, now, open) {
    T = now; if (!on || st === 'off') return; if (hero.throwT > 0) hero.throwT = max(0, hero.throwT - dt * 3.4); away(); if (st === 'wait' || !P) return; if (!open && st !== 'card') return; t += dt; inv = max(0, inv - dt); cool = max(0, cool - dt); trip = max(0, trip - dt);
    for (const f of F) { f.up = min(1, f.up + dt * 2.4); f.wob = max(0, f.wob - dt * 4); const h = f.hp <= 0 ? .16 : .5 + f.hp * .1, k = max(.01, f.up); f.sy = (f.sy ?? .01) + (h * k - (f.sy ?? .01)) * min(1, dt * 12); f.m.scale.set(1 + (1 - f.sy) * .12, f.sy, 1); f.m.position.x = f.x + sin(T * 50) * f.wob * .05; }
    if (st === 'photo' || st === 'card') { stepPhoto(dt); dressMe(); return; }
    if (st === 'in') { const k = min(1, t / 1.1); hero.x = mix(from[0], X, k); hero.z = mix(from[1], PZ, k); hero.sp = k < 1 ? 6 : 0; turn(hero, k < 1 ? atan2(X - from[0], PZ - from[1]) : PI, dt * 9); Q.forEach((q, i) => { if (t > 1.2 + i * .95 && !q.hi) { q.hi = 1; jump(q.b); talk(q, tr(FOES[q.who][0]), 1.25); sfx.pop(); } if (q.hi) q.b.y += (0 - q.b.y) * min(1, dt * 24) * (q.say > 0 ? 1 : 0); }); if (t > 3.9) begin(); else if (t > 2.4) note(''); }
    else if (st === 'play') {
      if (abs(input.x) > .15) { tx = lim(hero.x - X + input.x * 1.2); idle = 0; } const d = tx - (hero.x - X), v = 6.4 * dt, m = clamp(d, -v, v), x0 = hero.x; if (abs(d) > .04) hero.x += m; vx += ((hero.x - x0) / max(dt, .001) - vx) * min(1, dt * 9); hero.z += (PZ - hero.z) * min(1, dt * 8); hero.sp = abs(d) > .06 ? 6.5 : 0; if (!(hero.throwT > .3)) turn(hero, abs(d) > .1 ? PI - Math.sign(d) * 1.05 : PI, dt * 12); if (next && cool <= 0) shoot(next.q ? aimQ(next.q) : next);
      if (tip === 1 && B.some(p => !p.me)) { tip = 2; hint(tr('분홍 동그라미에 눈이 떨어져요! 바닥을 눌러서 피해요.'), 3.6); } if ((idle += dt) > 9) { idle = 0; hint(tr('고개를 내민 친구를 눌러서 눈덩이를 던져요!'), 3); }
    } else if (st === 'gap') { hero.sp = 0; if (t > 1 && t - dt <= 1) { if (round === 2) return photo(true); $('msg').classList.add('off'); note(`<b>${tr('{0}판 이겼어요!', round + 1)}</b>`, 'win'); sfx.cheer(); hero.cheer = 1.4; for (const p of B) kill(p); B = []; } turn(hero, t > 1 && t < 2.4 ? 0 : PI, dt * 9); if (t > 2.6 && t - dt <= 2.6) { note(''); round++; if (life < LIFE) life++; hearts(); if (roll) endRoll(); build(1 + (round + S.snowy.n) % 3); foes(); sfx.puff(); } if (t > 3.3 && Q.length && Q[0].s === 'hide' && Q[0].hp === Q[0].max) begin(); }
    else if (st === 'lost') { hero.sp = 0; turn(hero, 0, dt * 6); if (t > 2.2) return photo(false); }
    for (const q of Q) stepFoe(q, dt); stepPal(dt); stepBalls(dt); if (!P || st === 'photo') return; stepSled(dt); stepRoll(dt); dressMe(); if (tall0 !== SCR.w < SCR.h) tall0 = SCR.w < SCR.h;
  }
  let tall0 = false;
  const dressMe = () => { const k = st === 'lost' ? min(1, t * 2.4) : 1; if (me.suit) { me.suit.position.set(hero.x, hero.y || 0, hero.z); me.suit.rotation.y = hero.a; const s = max(.01, k * (1 + sin(k * PI) * .15)) * 1.28; me.suit.scale.set(s, s * .87, s); } };

  /* ---------- 카메라 ---------- */
  function view(l, e, tall, asp) {
    if (st === 'off' || st === 'wait' || !P) return false; const Hh = SCR.h, set = (w, h, up, x, y, z, padT, padB) => { const D = max(w / (T17 * asp), h / (T17 * (1 - (padT + padB) / Hh))), dy = (padT - padB) / 2 * (2 * D * T17 / Hh); l.set(x, y + dy * cos(up), z - dy * sin(up)); e.set(x, l.y + sin(up) * D, l.z + cos(up) * D); };
    if (st === 'photo' || st === 'card') set(3.45, 1.9, tall ? .46 : .2, X, 1.15, Z + 1.3, tall ? 60 : 8, 8); else set(4.15 * kx + .25, tall ? 5 : 3.3, tall ? .8 : .6, X + .12, .6, Z + .15 * kz, tall ? 150 : 44, tall ? 76 : 50); return true;
  }
  return {
    start, stop, step, tap, rub, view, go, card, near: () => null, get busy() { return st !== 'off'; }, get st() { return st; }, get Q() { return Q; }, get P() { return P; }, get F() { return F; }, get life() { return life; }, set life(v) { life = v; }, get round() { return round; }, get sled() { return sled; }, get roll() { return roll; }, get balls() { return B; }, set sledT(v) { sledT = v; }, set rollT(v) { rollT = v; }, get trip() { return trip; }, bare, move, shoot, aimQ, launch, press: () => [],
    pose(m) { if (st === 'off') return; const b = m.b; if (st === 'photo' || st === 'card') { if (win && b.armL) { b.armL.rotation.set(0, 0, 2.5); b.armR.rotation.set(0, 0, -2.5); } } else if (st === 'play' && !(hero.throwT > 0) && b.armR && !(hero.sp > 1)) b.armR.rotation.set(-1.1, 0, .15); },
  };
}
