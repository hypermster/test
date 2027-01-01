// 첫날 마을 구경: 처음 온 아이에게 토끼가 마중 나온다. 옷 가게, 호수, 놀이동산, 텃밭, 우리 집을 같이 돌며 하나씩 해 보고 여권에 도장을 받는다
import { SCR } from '../size.js';
import { DECOS, LOOKS } from '../models.js';
import { tr } from '../lang.js';
import { rnd, clamp, mix, RAIN } from '../quest/kit.js';
import { CROPS } from './farm.js';
const { sin, cos, hypot, atan2, PI, min, max } = Math, T17 = Math.tan(17 * PI / 180), CPS = 34, STAR = 10, END = 50;
/* 들르는 곳: 자리 이름, 지킴이, 여권 그림, 아이가 설 자리, 토끼가 설 자리 (자리 가운데에서 잰 거리) */
const STOPS = [
  { k: 'dress', name: '옷 가게', who: 'dress', pic: 'dress', at: [.45, 3.75], by: [-.75, 3.95], say: '먼저 옷 가게로 가자!' },
  { k: 'lake', name: '방울 호수', who: 'lake', pic: 'fish', at: [5, 8.7], by: [3.85, 9.2], say: '다음은 호수야. 물고기가 잔뜩 살아!' },
  { k: 'fair', name: '놀이동산', who: 'fair', pic: 'wheel', at: [-1, 10.7], by: [.35, 10], yaw: .26, say: '이제 놀이동산! 나는 관람차가 제일 좋아!' },
  { k: 'farm', name: '텃밭', who: 'farm', pic: 'crop', at: [-8.1, 2.9], by: [-9.2, 3.3], say: '텃밭에도 가 보자. 당근 냄새가 나!' },
  { k: 'yard', name: '우리 집', who: '', pic: 'home', at: [0, 0], by: [1.3, .35], say: '이제 우리 집으로 가자. 깜짝 선물이 있어!' },
];
const WEARS = [['hat', 'ribbon'], ['hat', 'straw'], ['back', 'bag']], THINGS = ['y_swing', 'd_bear', 'w_well'], SPOT = [3.7, 2.4], LOOK = { n: 'scarf', nc: 0 };
// 마지막에 축하하러 달려오는 친구들과 설 자리
const CREW = [['cat', { h: 'beret', hc: 0, n: 'tie', nc: 0 }, -1.35, -1.15], ['puppy', { h: 'party', hc: 2 }, 1.35, -1.15], ['turtle', { h: 'straw', hc: 1 }, -1.6, .75], ['squirrel', { h: 'straw', hc: 0 }, 1.65, .7]];
const WAIT = [-3.7, 6.8], PITCH = { rabbit: 76, cat: 74, turtle: 58, puppy: 70, squirrel: 78 };

export function makeHello(c) {
  const { S, $, hero, sfx, burst, hint, turn, goto, jump, icon, modal } = c;
  let a = null, st = 'off', t = 0, T = 0, ui = null, lines = [], cur = null, typed = 0, beep = 0, then = null, npc = null, still = 0, nag = 0, hit = {}, bed = -1, ph = '', crew = [], shot = '', eye = null, gone = [], pace = 0;
  const talking = () => /talk|pick|show|party|pass/.test(st), stop = () => STOPS[S.hello.at], here = (i, k = 'at') => { const s = STOPS[i], [x, z] = c.at[s.k], q = s[k]; return [x + q[0], z + q[1]]; };
  const newbie = () => S.open < 2 && !S.dex.rabbit && Object.keys(S.dex).length < 2 && !S.deco.length && Object.keys(S.end).length < 3 && Object.values(S.adv).filter(a => a.s?.some(Boolean)).length < 3;

  /* ---------- 시작 ---------- */
  function start() {
    shut(); veil = []; open1 = false; st = 'off'; a = npc = eye = null; crew = []; gone = []; S.hello ??= { at: 0, done: newbie() ? 0 : 1 }; if (S.hello.done) return; const W = c.world();
    const come = () => { if (c.world() !== W || S.hello.done) return; const first = !S.hello.at && !S.hello.no; a = c.addAnimal('rabbit', ...(first ? [13, 5.6] : WAIT), { look: LOOK }); a.a = first ? -PI / 2 : .4; a.say = 0; a.tag = c.bubble(''); a.tag.classList.add('talk'); st = first ? 'come' : 'idle'; t = 0; nag = 4; };
    c.loaded(['rabbit']) ? come() : c.need(['rabbit']).then(come);
  }
  function say(q, s, n = 3) { q.tag.textContent = tr(s); q.say = n; }

  /* ---------- 이야기 상자 ---------- */
  function open() { if (ui) return; ui = document.createElement('div'); ui.id = 'tour'; ui.innerHTML = `<button class="saybg" aria-label="${tr('다음')}"></button><div class="say" hidden><b></b><p><span></span><i></i></p><em>${icon('arrow')}</em></div><div class="picks" hidden></div>`; ui.firstChild.onclick = next; document.body.append(ui); document.body.classList.add('hello'); }
  function shut() { ui?.remove(); ui = null; cur = null; lines = []; document.body.classList.remove('hello'); }
  function talk(L, f) { c.stopWalk(); hero.sp = 0; $('msg').classList.add('off'); st = 'talk'; t = 0; lines = [...L]; then = f; open(); go1(); }
  function go1() {
    const [q, s] = lines.shift(), b = ui.children[1]; cur = { q, s: tr(s) }; typed = 0; beep = 0; b.hidden = false; ui.children[2].hidden = true; b.children[0].textContent = c.nameOf(q.kind); paint(); b.classList.remove('done', 'in'); void b.offsetWidth; b.classList.add('in'); if (!q.hop) jump(q); if (q.tag) { q.say = 0; q.tag.hidden = true; } q.met = 1;
  }
  function paint() { const n = min(cur.s.length, Math.floor(typed)), p = ui.children[1].children[1]; p.children[0].textContent = cur.s.slice(0, n); p.children[1].textContent = cur.s.slice(n); if (n >= cur.s.length) ui.children[1].classList.add('done'); }
  function next() { if (st !== 'talk' || !cur || t < .25) return; if (typed < cur.s.length) { typed = 1e4; return paint(); } sfx.click(); if (lines.length) return go1(); const f = then; then = null; cur = null; f(); }
  // 고르기: [열쇠, 글, 그림]
  function choose(L, f) { st = 'pick'; t = 0; open(); const p = ui.children[2]; ui.children[1].hidden = true; p.className = 'picks' + (L[0][2] ? ' pics' : ''); p.innerHTML = L.map(([k, s, m], i) => `<button class="btn ${m || !i ? '' : 'soft'}" data-k="${k}">${m || ''}<span>${s}</span></button>`).join(''); p.hidden = false; c.lazy?.(p); p.onclick = e => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k || t < .3) return; sfx.pop(); p.hidden = true; f(k); }; }

  /* ---------- 앞을 가리는 나무 ---------- */
  // 이야기하는 동안 카메라와 아이 사이의 나무는 쏙 들어갔다가 다시 나온다
  let veil = [], open1 = false;
  function part(l, e, asp) {
    open1 = true; for (const o of c.world().children) {
      if (!o.isInstancedMesh || !o.count) continue; const g = o.geometry; g.boundingBox ?? g.computeBoundingBox(); const h = g.boundingBox.max.y, A = o.instanceMatrix.array; if (h < 1.3) continue;
      for (let i = 0; i < o.count; i++) { const n = i * 16, s = A[n + 5], x = A[n + 12], z = A[n + 14], q = (z - l.z) / (e.z - l.z); if (!s || h * s < 1.5 || q < .06 || q > 1.3 || Math.abs(x - mix(l.x, e.x, q)) > max(.8, (e.z - z) * T17 * asp) + 2.1) continue; const v = veil.find(v => v.o === o && v.i === i); if (v) v.to = 0; else veil.push({ o, i, m: A.slice(n, n + 11), k: 1, to: 0 }); }
    }
  }
  function unveil() { open1 = false; for (const v of veil) v.to = 1; }
  function veilStep(dt) { if (!veil.length) return; veil = veil.filter(v => { if (v.k === v.to) return v.to < 1; v.k += Math.sign(v.to - v.k) * min(Math.abs(v.to - v.k), dt * 3.4); const A = v.o.instanceMatrix.array, n = v.i * 16, u = v.k * v.k * (3 - 2 * v.k); for (let j = 0; j < 11; j++) A[n + j] = v.m[j] * u; v.o.instanceMatrix.needsUpdate = true; return true; }); }

  /* ---------- 여권 ---------- */
  const marks = (n, hot = -1, cls = '') => `<div class="pstamp ${cls}">${STOPS.map((s, i) => `<div class="${i < n ? 'on' : ''} ${i === hot ? 'new' : ''}"><i><img alt="" src="${c.thumb('mk', s.pic)}"></i><span>${tr(s.name)}</span></div>`).join('')}</div>`;
  function pass(hot = -1) {
    st = 'pass'; shut(); const n = S.hello.at, W = c.world(); if (hot >= 0) setTimeout(() => { if (c.world() !== W || $('modal').hidden) return; sfx.knock(1); sfx.coin(); }, 420);
    modal(`<h2>${tr('마을 여권')}</h2>${marks(n, hot)}<p>${hot < 0 ? tr('도장 다섯 개를 모으면 깜짝 선물이 있어요!') : `<span class="pay">${icon('star', 'star')}+${STAR}</span>`}</p><div class="prow2"><button class="btn soft" data-k="x">${tr('쉬었다 하기')}</button><button class="btn" data-k="go">${tr('다음은 {0}!', tr(stop().name))}</button></div>`, k => k === 'go' ? lead() : rest());
  }
  function stamp() { const i = S.hello.at; S.hello.at = i + 1; S.hello.no = 0; c.addStars(STAR); c.save(); if (S.hello.at >= STOPS.length) return; pass(i); }
  function rest() { shut(); unveil(); S.hello.no = 1; c.save(); st = 'idle'; t = 0; nag = 14; say(a, '구경하고 싶으면 나를 눌러 줘!', 4); }

  /* ---------- 데리고 가기 ---------- */
  function lead() {
    shut(); unveil(); st = 'go'; t = 0; still = 0; nag = 3; ph = ''; hit = {}; const i = S.hello.at; if (hypot(a.x - hero.x, a.z - hero.z) > 13) { a.x = hero.x + 1.4; a.z = hero.z + .4; } npc = c.staffOf(STOPS[i].who); if (!i) for (const [s, k] of WEARS) c.wear({ [s]: k }); jump(a); say(a, STOPS[i].say, 3.4); sfx.friend(3); walk();
  }
  const walk = () => { const [x, z] = here(S.hello.at); c.goTo(x, z); };
  const there = (x, z) => { const d = hypot(hero.x - x, hero.z - z); return d < .45 || d < 1.5 && !c.walking(); };
  function arrive() {
    c.stopWalk(); const i = S.hello.at; npc = c.staffOf(STOPS[i].who) || a; if (npc !== a) c.did('talk');
    if (i === 0) talk([[npc, '어서 와, 새 이웃! 반가워서 선물을 준비했어. 하나 골라 봐!']], () => choose(WEARS.map(([s, k]) => [s + ':' + k, tr(LOOKS[s].find(q => q[0] === k)[1]), c.pic(s, k)]), wear));
    else if (i === 1) talk([[npc, '잘 왔단다. 물고기들이 하늘 구경을 하고 싶다는구나. 꾹 눌러 방울을 불어 보렴.']], () => act('fish'));
    else if (i === 2) talk([[npc, '놀이동산에 온 걸 환영해!'], [npc, '관람차에 타면 온 마을이 보여!']], () => act('wheel'));
    else if (i === 3) talk([[npc, '안녕! 여기 빈 밭에 당근을 심어 볼래?']], () => act('farm'));
    else talk([[a, '마지막으로 네 마당을 꾸며 보자! 하나 골라 봐.']], () => choose(THINGS.map(k => [k, tr(DECOS[k][0]), `<img alt="" src="${c.thumb('d', k)}">`]), put));
  }
  // 고른 옷을 바로 입는다
  function wear(q) { const [s, k] = q.split(':'); S.own[q] = 1; S.look[s] = k; c.dress(); c.save(); show(1.9, null, () => talk([[npc, '우아, 정말 잘 어울려!']], stamp)); hero.cheer = 1.5; sfx.win(); burst(hero.x, 1.9, hero.z, 22, 'star', undefined, 4); }
  // 고른 물건이 마당에 뿅 나타난다
  function put(k) { const d = c.village.put(k, SPOT[0], SPOT[1], -.35); c.save(); show(2.1, d, () => talk([[a, '마당이 벌써 예뻐졌어! 「꾸미기」를 누르면 더 많이 놓을 수 있어.'], [a, '앗, 친구들이 달려온다!']], party)); hero.cheer = 1.5; sfx.bloom(); burst(d.x, 1.4, d.z, 26, 'star', RAIN, 4.4, .18); }
  function show(n, at, f) { st = 'show'; t = 0; pace = n; eye = at; then = f; ui && (ui.children[1].hidden = ui.children[2].hidden = true); }

  /* ---------- 직접 해 보기 ---------- */
  function act(k) {
    shut(); unveil(); st = 'do'; ph = k; t = 0; still = 0; nag = 0; hit = {};
    if (k === 'fish') c.goTo(...c.lake.stand(), () => { if (st === 'do') { hit.on = 1; c.lake.begin(); } }, PI);
    else if (k === 'wheel') { const s = c.spots.find('wheel'); c.goTo(s.x, s.z, () => { if (st === 'do') c.ride(); }, PI); }
    else { S.seed ||= 'carrot'; const B = c.farm.beds; bed = [3, 0, 6, 4, 1, 7, 5, 2, 8].find(i => !S.farm[i]) ?? -1; if (bed < 0) return told(true); ph = 'plant'; toBed(); }
  }
  const toBed = () => { const b = c.farm.beds[bed]; c.goFarm(b.x - 1.38, b.z + .1); };
  function told(ok) {
    const i = S.hello.at; npc = c.staffOf(STOPS[i].who) || a;
    if (i === 1) back(() => talk([[npc, ok ? '허허, 솜씨가 아주 좋구나!' : '괜찮단다. 물고기는 언제나 여기 있으니까.']], stamp));
    else if (i === 2) { npc = a; talk([[a, '높은 데서 보니까 정말 멋지지? 인형 뽑기랑 회전목마도 나중에 꼭 해 봐!']], stamp); }
    else back(() => talk([[npc, '잘했어! 거둔 채소는 집에 있는 부엌에서 요리할 수 있어.']], stamp));
  }
  // 지킴이 앞으로 돌아온 뒤에 이야기한다
  function back(f) { st = 'back'; t = 0; then = f; const [x, z] = here(S.hello.at); c.goTo(x, z); }
  // 다른 놀이에서 무엇을 했는지 듣는다
  function did(k) { if (st !== 'do') return; if (k === 'fish') hit.got = 1; else if (k === 'ride') hit.ride = 1; else if (k === 'plant' && ph === 'plant') { let b = -1; S.farm.forEach((q, i) => { if (q && (b < 0 || q.t > S.farm[b].t)) b = i; }); bed = b; ph = 'water'; t = 0; nag = .9; } else if (k === 'water' && ph === 'water') { ph = 'grow'; t = 0; } else if (k === 'crop') { ph = 'done'; t = 0; } }
  function doing(dt) {
    if (ph === 'fish') { if (hit.on && c.lake.st === 'off' && (hit.off = (hit.off || 0) + dt) > .5) told(hit.got); }
    else if (ph === 'wheel') { if (hit.ride && !c.riding()) return told(true); if (hit.ride && !hit.top && c.riding()?.p > .47) { hit.top = 1; say(a, '저기 봐, 우리 집이야!', 4); jump(a); sfx.friend(5); } }
    else if (ph === 'plant') tip('「{0}」 단추를 눌러 봐요!', tr('{0} 심기', tr(CROPS[S.seed][0])));
    else if (ph === 'water') { tip('「{0}」 단추를 눌러 봐요!', tr('물 주기')); if (t > 25) { ph = 'grow'; t = 0; } }
    else if (ph === 'grow') { if (t > 1.6 && S.farm[bed]) { S.farm[bed].t = 0; S.farm[bed].w = 2; ph = 'pick'; t = 0; nag = 1.2; const b = c.farm.beds[bed]; burst(b.x, .8, b.z, 26, 'star', RAIN, 3.6, .17); sfx.bloom(); if (npc !== a) { npc.say = 3.4; npc.tag.textContent = tr('요술 물이라서 쑥쑥 자라!'); jump(npc); } } }
    else if (ph === 'pick') tip('다 자랐어요! 「{0}」 단추를 눌러 봐요!', tr('거두기'));
    else if (ph === 'done' && t > 1.5) told(true);
  }
  function tip(s, w) { if (nag > 0 || c.walking()) return; nag = 7; hint(tr(s, w), 5); }

  /* ---------- 환영 잔치 ---------- */
  function party() {
    st = 'party'; t = 0; shut(); open(); ui.firstChild.hidden = true; shot = ''; const W = c.world(); hero.x = 0; hero.z = 4.5; crew = CREW.map(([k, look, x, z], i) => { const s = x < 0 ? -1 : 1, q = c.addAnimal(k, s * (8 + i * .7), z + 4.8, { look }); q.a = -s * PI / 2; q.sx = x; q.sz = z + 4.5; return q; }).filter(q => q.m); sfx.friend(5); if (c.world() !== W) crew = [];
  }
  function partying(dt) {
    turn(hero, 0, dt * 6); for (const q of crew) { if (hypot(q.x - q.sx, q.z - q.sz) > .12) goto(q, q.sx, q.sz, 6.5, dt); else { q.moving = false; turn(q, -q.sx * .12, dt * 8); if (!q.hop && t > 1.6 && Math.random() < dt * 2.4) jump(q); } }
    if (hypot(a.x - .72, a.z - 5.75) > .12) goto(a, .72, 5.75, 5, dt); else { a.moving = false; turn(a, -.1, dt * 8); if (!a.hop && t > 1.6 && Math.random() < dt * 2.4) jump(a); }
    if (!hit.hi && t > 1.7) { hit.hi = 1; const d = document.createElement('div'); d.className = 'hail'; d.innerHTML = `<b>${tr('새 이웃을 환영해요!')}</b>`; ui?.append(d); sfx.win(); hero.cheer = 3.4; } if (t > 1.7 && t < 4.4 && Math.random() < dt * 12) burst(rnd(-2.6, 2.6), rnd(2.6, 3.6), 4.2 + rnd(-1, 1), 3, 'star', RAIN, 2.6, .16); if (!hit.pop && t > 2.6) { hit.pop = 1; sfx.cheer(); burst(0, 2.6, 4.4, 40, 'heart', RAIN, 5, .2); }
    if (!shot && t > 3.15) { shot = snap(); } if (t > 4.6) finish();
  }
  // 찰칵: 다 같이 찍은 첫날 사진
  function snap() { try { const r = c.renderer, d = r.domElement, k = d.width / SCR.w; r.render(c.scene, c.cam); const [x, y] = c.project(0, 1.05, 4.7), w = min(SCR.w, SCR.h * 4 / 3, max(260, (c.project(2.7, 1, 4.7)[0] - x) * 2)), h = w * .75, v = document.createElement('canvas'); v.width = 480; v.height = 360; v.getContext('2d').drawImage(d, clamp(x - w / 2, 0, SCR.w - w) * k, clamp(y - h * .5, 0, SCR.h - h) * k, w * k, h * k, 0, 0, 480, 360); if (ui) { const e = document.createElement('div'); e.className = 'flash'; ui.append(e); } sfx.click(); return v.toDataURL('image/jpeg', .85); } catch { return 'x'; } }
  function finish() {
    st = 'pass'; shut(); S.hello.at = STOPS.length; S.hello.done = 1; S.dex.rabbit = 1; c.addStars(END + STAR); c.save(); c.todoUi(); const W = c.world();
    modal(`<h2>${tr('오늘부터 우리 이웃!')}</h2>${shot.length > 9 ? `<div class="polar"><img alt="" src="${shot}"></div>` : ''}${marks(5, 4, 'sm')}<p>${tr('도장 다섯 개를 다 모았어요! 토끼가 이웃이 되었어요.')}</p><p class="pay">${icon('star', 'star')}+${END + STAR}</p><button class="btn" data-k="x">${tr('좋아요')}</button>`, () => {
      if (c.world() !== W) return; st = 'off'; const q = a; a = null; q.tag.classList.remove('talk'); q.tag.textContent = c.nameOf('rabbit'); q.tag.hidden = true; q.say = 0; q.hx = q.tx = q.x; q.hz = q.tz = q.z; q.wait = 2; q.said = true; c.homeA().push(q); unveil(); gone = crew; crew = []; for (const p of gone) p.out = 0; setTimeout(() => { if (c.world() === W && c.calm()) hint(tr('이제 「모험 떠나기」를 눌러 신나는 모험을 떠나 봐요!'), 6); }, 1400);
    });
  }

  /* ---------- 매 순간 ---------- */
  function step(dt, now, ok) {
    T = now; veilStep(dt); if (gone.length) { gone = gone.filter(q => { q.out += dt; goto(q, q.sx < 0 ? -20 : 20, 5.4, 6, dt); c.drawAnimal(q, dt); if (q.out < 3.4) return true; c.world().remove(q.m); c.free(q.m); q.m.traverse(o => { if (o.userData.worn) o.material.dispose(); }); return false; }); }
    if (!a || st === 'off') return; if (st !== 'pass' && !ok && !talking()) { drawA(dt, ok); return; } t += dt; nag -= dt;
    if (cur) { if (typed < cur.s.length) { typed += dt * CPS; paint(); if ((beep -= dt) <= 0) { beep = .085; sfx.soft((PITCH[cur.q.kind] || 70) + [0, 2, -1, 3, 1][Math.random() * 5 | 0], .07); } } }
    if (st === 'come') { if (c.intro() > 0 || !c.calm() || t < 1.5 || c.far > .6) { t = min(t, 1.5); } else { if (hypot(a.x - hero.x, a.z - hero.z) > 12 && a.x < 12) { a.x = hero.x + 9; a.z = hero.z + 1; } if (goto(a, hero.x + 1.4, hero.z + .3, 7.5, dt) < .3) { npc = a; talk([[a, '안녕! 새로 온 이웃이구나? 나는 토끼야!'], [a, '우리 마을에는 재미있는 곳이 아주 많아. 내가 구경시켜 줄게!']], () => choose([['go', tr('좋아, 가자!')], ['no', tr('나중에 갈래')]], k => k === 'go' ? pass() : rest())); } } }
    else if (st === 'idle') { const d = hypot(a.x - hero.x, a.z - hero.z), far = hypot(a.x - WAIT[0], a.z - WAIT[1]); if (far > 14 && d > 15) { a.x = WAIT[0]; a.z = WAIT[1]; } if (far > .2 && far < 14 && c.far < .5) goto(a, ...WAIT, 4.5, dt); else a.moving = false; if (a.moving) { /* 기다릴 자리로 간다 */ } else if (d < 5) turn(a, atan2(hero.x - a.x, hero.z - a.z), dt * 5); if (d < 7 && nag < 0) { nag = 26; jump(a); say(a, '마을 구경 갈래?', 4); } }
    else if (st === 'go') { const [x, z] = here(S.hello.at); if (there(x, z)) { arrive(); } else beside(dt); }
    else if (st === 'back') { const [x, z] = here(S.hello.at), f = then; if (there(x, z) || t > 9) { then = null; c.stopWalk(); if (hypot(npc.x - hero.x, npc.z - hero.z) > 6) npc = a; f(); } else beside(dt); }
    else if (st === 'do') { if (!c.rideLead(a, dt)) stand(dt); doing(dt); }
    else if (st === 'party') partying(dt);
    else if (talking() && st !== 'pass') { stand(dt); hero.sp = 0; const q = npc && npc !== a ? npc : a; if (q !== a) turn(q, atan2(hero.x - q.x, hero.z - q.z + .8), dt * 9); turn(hero, st === 'show' || st === 'pick' && !S.hello.at ? 0 : atan2(q.x - hero.x, q.z - hero.z + 1.3), dt * 8); if (st === 'show' && t > pace) { const f = then; then = eye = null; f(); } }
    drawA(dt, ok);
  }
  function drawA(dt, ok) { const d = hypot(a.x - hero.x, a.z - hero.z); a.m.visible = d < 42 && !c.solo(); a.say = max(0, a.say - dt); if (!S.hello.done) c.lake.dry(a); if (a.m.visible) c.drawAnimal(a, dt); c.putTag(a.tag, a.x, 1.95 + (a.y || 0), a.z, a.say > 0 && ok && a.m.visible && !cur); if (!a.tag.hidden) c.keepIn(a.tag, a.x, a.z, a.y); for (const q of crew) c.drawAnimal(q, dt); }
  // 이야기하거나 해 보는 동안 토끼가 서 있는 자리
  function stand(dt) { let x, z; if (st === 'do' && ph === 'fish') [x, z] = [c.lake.stand()[0] + .6, c.lake.stand()[1] + 1.5]; else if (st === 'do' && ph === 'wheel') [x, z] = [hero.x + 1.2, hero.z + .5]; else if (npc === a && S.hello.at !== 4) [x, z] = [hero.x + 1.4, hero.z + .3]; else [x, z] = here(S.hello.at, 'by'); const d = hypot(a.x - x, a.z - z); if (d > .22) goto(a, x, z, clamp(d * 4, 3, 9), dt); else { a.moving = false; const q = st === 'do' && bed >= 0 && /plant|water|grow|pick/.test(ph) ? c.farm.beds[bed] : npc && npc !== a && cur ? npc : hero; turn(a, atan2(q.x - a.x, q.z - a.z + .5), dt * 7); } }
  // 앞장서서 달리고, 아이가 멈추면 기다린다
  function beside(dt) {
    const d = hypot(a.x - hero.x, a.z - hero.z); if (c.walking() || hero.sp > 1) { still = 0; const x = hero.x + sin(hero.a) * 2.3 + cos(hero.a) * .7, z = hero.z + cos(hero.a) * 2.3 - sin(hero.a) * .7, e = hypot(a.x - x, a.z - z); if (d > 15) { a.x = x; a.z = z; } else if (e > .3) goto(a, x, z, clamp(e * 4, 3, 14), dt); return; }
    still += dt; if (d > 2) goto(a, hero.x + (a.x - hero.x) / d * 1.5, hero.z + (a.z - hero.z) / d * 1.5, 7, dt); else { a.moving = false; turn(a, atan2(hero.x - a.x, hero.z - a.z), dt * 7); } if (still > 2.2 && nag < 0) { nag = 9; jump(a); say(a, '이쪽이야! 나를 따라와!', 3.4); sfx.friend(3); }
  }
  // 이어서 가기: 토끼나 오늘 할 일을 누르면
  function resume() { if (!a || S.hello.done || talking()) return; if (st === 'do') { if (/plant|water|pick/.test(ph)) return toBed(); return act(ph === 'fish' || ph === 'wheel' ? ph : 'farm'); } if (hypot(a.x - hero.x, a.z - hero.z) > 13) { a.x = hero.x + 1.6; a.z = hero.z + .5; } S.hello.at || !S.hello.no ? lead() : pass(); }
  function frame(l, e, tall, asp) {
      if (!talking() || st === 'pass' && !eye && S.hello.at >= STOPS.length && !crew.length) return false; if (st === 'party' || crew.length) { const d = max(tall ? 11 : 8.4, 2.55 / (T17 * asp)); l.set(0, tall ? 1.2 : 1.15, 4.6); e.set(0, 1.5 + d * .17, 4.6 + d); return true; }
      if (eye) { const d = max(9, 3.1 / (T17 * asp)), x = (hero.x + eye.x) / 2; l.set(x, 1, 3.4); e.set(x, 1.6 + d * .22, 3.4 + d); return true; }
      if (st === 'show' || st === 'pick' && !S.hello.at && S.look) { if (st === 'show') { const d = max(6, 1.5 / (T17 * asp)); l.set(hero.x, 1.15, hero.z); e.set(hero.x + .3, 1.5 + d * .12, hero.z + d); return true; } }
      const q = npc && npc !== a ? npc : a, x0 = min(hero.x, q.x, a.x) - .75, x1 = max(hero.x, q.x, a.x) + .75, d = max(tall ? 9.5 : 7, (x1 - x0) / 2 / (T17 * asp)), x = (x0 + x1) / 2, z = mix(hero.z, q.z, .5); l.set(x, tall ? .2 : .45, z); { const w = STOPS[S.hello.at]?.yaw || 0; e.set(x + Math.sin(w) * d, 1.5 + d * .2, z + Math.cos(w) * d); } return true;
  }
  return {
    start, step, did, resume, get st() { return st; }, get ph() { return ph; }, get a() { return a; }, get busy() { return talking(); }, get on() { return st !== 'off' && st !== 'idle'; }, get left() { return S.hello && !S.hello.done && a ? [S.hello.at, STOPS.length] : null; }, guide: () => st === 'do' ? a : null, press: next, next,
    stop() { shut(); if (a) st = 'off'; a = null; crew = []; gone = []; },
    near() { return st === 'idle' && !a.moving && hypot(a.x - hero.x, a.z - hero.z) < 2.5 ? { id: 'tour', label: '마을 구경 하기', icon: 'paw', run: resume } : null; },
    // 하던 일에서 멀어졌을 때
    far() { if (st === 'go') return still > .3 ? { id: 'tour', label: '따라가기', icon: 'paw', run: walk } : null; if (st !== 'do' || c.walking() || ph === 'grow' || ph === 'done') return null; const q = /plant|water|pick/.test(ph) ? c.farm.beds[bed] : null; if (q ? hypot(q.x - hero.x, q.z - hero.z) < 2.2 : hit.ride) return null; return { id: 'tour', label: '따라가기', icon: 'paw', run: resume }; },
    tap(e) { if (st === 'off' || !a) return false; if (talking()) { next(); return true; } if (c.riding() || c.lake.busy) return false; if (!e || !a.m.visible) return false; const { origin: o, direction: d } = c.ray(e), px = a.x - o.x, py = .75 - o.y, pz = a.z - o.z, k = px * d.x + py * d.y + pz * d.z; if (hypot(px - d.x * k, py - d.y * k, pz - d.z * k) > .85) return false; jump(a); sfx.friend(3); resume(); return true; },
    view(l, e, tall, asp) { if (!frame(l, e, tall, asp)) return false; if (!open1 && st !== 'pass') part(l, e, asp); return true; },
  };
}
