// 찰칵 단체 사진: 친구마다 서고 싶은 자리가 다르다. 말을 듣고 자리를 바꿔 주고, 모두 뛰어오른 순간에 찰칵! 찍은 사진은 진짜로 남는다
import * as THREE from '../vendor/three.module.min.js';
import { MAT } from '../models.js';
import { tr } from '../lang.js';
import { SCR } from '../size.js';
import { rnd, pick, clamp, shuffle } from '../quest/kit.js';
import { benchGeo, markGeo } from './askart.js';
import { addGroup } from './askalbum.js';
const { hypot, atan2, sin, cos, min, max, abs, PI } = Math, ME = 'me', GAP = 1.2, SHOTS = 3, BEAT = 2.9;
/* 사진 찍는 곳: 마을에서 뒤가 예쁜 자리 [장소, 옆으로, 앞으로] */
const PLACES = [['fash', 0, 5.7], ['dex', .1, 5.7], ['fair', 0, 9.4]];
/* 단계마다 [뒷줄, 앞줄] 사람 수 */
const ROWS = [[2, 2], [2, 3], [3, 3]];

export function makePhoto(c, P) {
  const { S, hero, sfx, burst, jump, turn, icon } = c; let on = false, st = '', t = 0, T = 0, X = 0, Z = 0, crew = [], all = [], slots = [], wish = {}, box = null, bench = null, marks = [], held = null, cam = null, shots = [], beat = 0, went = 0, flash = 0, place = PLACES[0], W = 5, told = 0, air = {}, lastN = 0;
  const words = () => tr(pick(['다 같이 사진을 찍고 싶은데, 서고 싶은 자리가 다 달라! 자리를 정해 줄래?', '우리 모두 나온 사진이 갖고 싶어. 네가 찍어 줄래?'])), nm = k => k === ME ? tr('너') : c.nameOf(k);
  function plan(n) { place = PLACES[(n + (P.my().ph || 0)) % PLACES.length]; }
  /* ---------- 자리와 바람 ---------- */
  function lay(rows) { slots = []; const q = rows[0] === rows[1] ? GAP * .2 : 0; rows.forEach((n, r) => { for (let i = 0; i < n; i++) slots.push({ r, i, n, x: X + (i - (n - 1) / 2) * GAP + (r ? -q : q), z: r ? Z + .55 : Z - .95, y: r ? 0 : .455 }); }); }
  const at = k => slots.findIndex(s => s.k === k), by = (a, b) => { const p = slots[at(a)], q = slots[at(b)]; return p && q && p.r === q.r && abs(p.i - q.i) === 1; };
  const RULE = { next: (a, b) => by(a, b), away: (a, b) => !by(a, b), front: a => slots[at(a)].r === 1, back: a => slots[at(a)].r === 0, edge: a => { const s = slots[at(a)]; return s.i === 0 || s.i === s.n - 1; }, mid: a => { const s = slots[at(a)]; return s.n > 2 && s.i > 0 && s.i < s.n - 1; }, left: (a, b) => slots[at(a)].x < slots[at(b)].x - .2, right: (a, b) => slots[at(a)].x > slots[at(b)].x + .2 };
  const SAY = { next: b => tr('나는 {0} 바로 옆에 설래!', nm(b)), away: b => tr('{0} 옆은 부끄러워. 떨어져 설래.', nm(b)), front: () => tr('나는 앞줄이 좋아!'), back: () => tr('나는 뒷줄에 서고 싶어.'), edge: () => tr('나는 줄 끝이 편해.'), mid: () => tr('나는 줄 가운데에 설래!'), left: b => tr('{0}보다 왼쪽에 설래.', nm(b)), right: b => tr('{0}보다 오른쪽에 설래.', nm(b)) };
  const happy = k => { const w = wish[k]; return !w || RULE[w[0]](k, w[1]); }, count = () => crew.filter(a => happy(a.kind)).length;
  /* 정답을 먼저 정해 두고, 그때 참인 말만 하게 한다. 처음에는 적어도 셋이 불편한 자리에서 시작한다 */
  function puzzle(n) {
    const K = [ME, ...crew.map(a => a.kind)]; for (let k = 0; k < 60; k++) {
      const A = shuffle(K); slots.forEach((s, i) => s.k = A[i]); wish = {}; const used = {}; for (const a of shuffle(crew.map(a => a.kind))) { const O = K.filter(b => b !== a), C = []; for (const b of O) for (const r of ['next', 'left', 'right', ...(n ? ['away'] : [])]) if (RULE[r](a, b)) C.push([r, b]); for (const r of ['front', 'back', 'edge', 'mid']) if ((r !== 'edge' || slots.some(s => s.n > 2)) && RULE[r](a)) C.push([r]); const D = C.filter(q => !used[q[0]] && !(q[1] && wish[q[1]]?.[1] === a && q[0] === 'next')), L = (D.length ? D : C).filter(q => q[0] === 'next' ? Math.random() < .9 : q[0] === 'away' ? Math.random() < .45 : Math.random() < .7), q = pick(L.length ? L : C); wish[a] = q; used[q[0]] = 1; }
      for (let j = 0; j < 40; j++) { const B = shuffle(K); slots.forEach((s, i) => s.k = B[i]); if (crew.length - count() >= min(3, crew.length - (n ? 0 : 1))) return; } }
  }
  const who = k => k === ME ? hero : crew.find(a => a.kind === k);

  /* ---------- 시작 ---------- */
  function begin(n) {
    on = true; st = 'wait'; t = 0; shots = []; held = null; told = 0; P.swap(() => {
      const a = c.at[place[0]]; X = a[0] + place[1]; Z = a[1] + place[2]; crew = P.cast(ROWS[min(2, n)][0] + ROWS[min(2, n)][1] - 1); const m = crew.length + 1, rows = m > 5 ? [3, 3] : m > 4 ? [2, 3] : m > 3 ? [2, 2] : [1, 2]; P.hold(crew); P.clear(X, Z, 15, crew); W = GAP * (max(...rows) + (rows[0] === rows[1] ? .4 : 0)) + .5; clear(true); lay(rows); puzzle(n); crew.forEach(a => { P.rest(a); a.dry = 1; a.say = 0; a.a = 0; a.tag.textContent = c.nameOf(a.kind); a.tag.classList.remove('talk'); }); for (const s of slots) { const q = who(s.k); q.x = s.x; q.z = s.z; q.a = 0; if (q !== hero) q.y = s.y; } hero.a = 0;
      bench = new THREE.Mesh(c.G3('ask_bench' + rows[0], () => benchGeo(rows[0] * GAP + .5)), MAT.soft); bench.position.set(X + (rows[0] === rows[1] ? GAP * .2 : 0), 0, Z - .95); bench.castShadow = bench.receiveShadow = true; P.add(bench); marks = slots.map(s => { const m = new THREE.Mesh(c.G3('ask_mark', markGeo), MAT.soft); m.position.set(s.x, s.y + .01, s.z); m.receiveShadow = true; P.add(m); return m; });
      c.close(1); st = 'pose'; t = 0; box = P.ui('aphot', `<div class="lcl"></div><button class="btn sun apgo" hidden>${icon('cam')}${tr('찰칵 준비!')}</button><button class="apsh" hidden aria-label="${tr('찍기')}">${icon('cam')}</button><div class="apfr" hidden><i></i><i></i><i></i><i></i></div><div class="apn" hidden></div>`); box.querySelector('.apgo').onclick = ready; box.querySelector('.apsh').addEventListener('pointerdown', e => { e.preventDefault(); snap(); }); list(); P.note(tr('친구를 끌어서 자리를 바꿔 봐!'), '', 4); sfx.friend(4);
    });
  }
  /* 카메라와 친구들 사이를 가리는 나무와 덤불은 사진을 찍는 동안만 치워 둔다 */
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0); let hidden = [];
  function clear(on) { for (const [m, i, M] of hidden) { m.setMatrixAt(i, M); m.instanceMatrix.needsUpdate = true; } hidden = []; if (!on) return; for (const [L, r] of [[c.trees(), 1.9], [c.bushes(), 1.1]]) for (const p of L) { const u = (p.z - Z) / 20; if (!p.m || u < .05 || u > 1.15 || abs(p.x - X) > (W / 2 + 1) * max(0, 1 - u) + 1.2 + r * p.s) continue; const M = new THREE.Matrix4(); p.m.getMatrixAt(p.i, M); hidden.push([p.m, p.i, M]); p.m.setMatrixAt(p.i, ZERO); p.m.instanceMatrix.needsUpdate = true; } }
  function list() { const L = box.querySelector('.lcl'); L.innerHTML = crew.map(a => `<button data-i="${a.kind}" class="${happy(a.kind) ? 'ok' : ''}"><img alt="" src="${c.thumb('a', a.kind)}"><span>${SAY[wish[a.kind][0]](wish[a.kind][1])}</span><em>${icon('heart', happy(a.kind) ? 'heart' : '')}</em></button>`).join(''); L.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { const a = who(b.dataset.i); jump(a); sfx.friend(3); burst(a.x, 1.9 + (a.y || 0), a.z, 3, 'heart', ['#ff6f91'], 2, .18); } }; const n = count(); if (n > lastN && n < crew.length) sfx.note(70 + n * 2, .3); lastN = n; const go = box.querySelector('.apgo'), full = n === crew.length; if (go.hidden === full) { go.hidden = !full; if (full) { sfx.cheer(); crew.forEach(jump); P.note(tr('모두 마음에 드는 자리야!'), '', 3); } } }
  /* ---------- 끌어서 자리 바꾸기 ---------- */
  const V = new THREE.Vector3(), PL = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  function ray(x, y, z) { const r = c.ray({ clientX: x, clientY: y }); PL.constant = -z; return r.intersectPlane(PL, V); }
  function down(x, y, id) { if (st !== 'pose' || held) return; let b = null, bd = 1.15; for (const s of slots) { const p = ray(x, y, s.z); if (!p) continue; const d = hypot(p.x - s.x, (p.y - s.y - .85) * .62); if (d < bd - (s.r ? .12 : 0)) { bd = d - (s.r ? .12 : 0); b = s; } } if (!b) return; held = { id, s: b, k: b.k, to: b, x: b.x, y: b.y + .3 }; sfx.pop(); const q = who(b.k); if (q !== hero) P.say(q, SAY[wish[b.k][0]](wish[b.k][1]), 30); }
  function move(x, y, id) { if (!held || held.id !== id) return; const p = ray(x, y, Z); if (!p) return; held.x = clamp(p.x, X - W / 2 - .4, X + W / 2 + .4); held.y = clamp(p.y - .85, .1, 2.2); let b = held.s, bd = 1e9; for (const s of slots) { const d = hypot(s.x - held.x, (s.y + (s.r ? 0 : .5)) - held.y + .1); if (d < bd) { bd = d; b = s; } } held.to = b; }
  function up(x, y, id) { if (!held || held.id !== id) return; const { s, to, k } = held, q = who(k); held = null; if (q !== hero) { q.say = 0; q.tag.classList.remove('talk'); q.tag.textContent = c.nameOf(q.kind); q.tag.hidden = true; } if (to !== s) { const o = to.k; to.k = k; s.k = o; sfx.boing(); told = 1; const w = who(o); if (w !== hero) jump(w); burst(to.x, to.y + .2, to.z, 6, 'puff', ['#ffffff', '#fff3dc'], 1.6, .2); list(); } else sfx.pop(); }

  /* ---------- 하나, 둘, 셋, 찰칵 ---------- */
  function ready() { if (st !== 'pose') return; st = 'shoot'; t = 0; beat = 0; went = 0; held = null; for (const s of ['.lcl', '.apgo']) box.querySelector(s).hidden = true; for (const s of ['.apsh', '.apfr', '.apn']) box.querySelector(s).hidden = false; for (const m of marks) m.visible = false; P.note(tr('모두 뛰어오른 순간에 찰칵!'), '', 3); film(); }
  function film() { box.querySelector('.apsh').innerHTML = `${icon('cam')}<b>${SHOTS - shots.length}</b>`; }
  const high = q => q === hero ? hero.y || 0 : (q.hop || 0);
  function snap() {
    if (st !== 'shoot' || flash > 0 || shots.length >= SHOTS) return; const L = slots.map(s => who(s.k)), n = L.filter(q => high(q) > .22).length / L.length, a = c.project(X - W / 2, .2, Z), b = c.project(X + W / 2, .2, Z), m = c.project(X, 1.45, Z - .3), w = abs(b[0] - a[0]) * 1.12, hid = [...document.querySelectorAll('.tag')].filter(e => !e.hidden); for (const e of hid) e.hidden = true;
    const j = P.snap(m[0], m[1], w); shots.push({ j, n, s: n >= .8 ? 3 : n >= .4 ? 2 : 1 }); flash = .5; film(); const e = box.querySelector('.apn'); e.textContent = tr(n >= .99 ? '모두 하늘에 떴다!' : n >= .8 ? '멋져!' : n >= .4 ? '몇 명만 떴어!' : '아직 안 뛰었어!'); e.className = 'apn yell'; if (n >= .8) sfx.cheer(); else sfx.friend(2); if (shots.length >= SHOTS) { st = 'look'; t = 0; box.querySelector('.apsh').hidden = true; }
  }
  function choose() {
    st = 'pick'; const best = shots.reduce((b, s, i) => s.s > shots[b].s ? i : b, 0); c.modal(`<h2>${tr('어떤 사진이 제일 좋아?')}</h2><div class="appk">${shots.map((s, i) => `<button data-k="p${i}" class="${i === best ? 'on' : ''}"><img alt="" src="${s.j}">${P.kit.stars(s.s)}</button>`).join('')}</div><p>${tr('고른 사진은 도감의 「사진」에 남아요.')}</p>`, k => {
      const s = shots[+k?.[1]] || shots[best], n3 = s.s, K = crew.map(a => a.kind); if (!on) return; on = false; addGroup(s.j, n3, K); P.my().ph = (P.my().ph || 0) + 1; const g = { [P.who.kind]: n3 }; for (const q of K.slice(1, 4)) g[q] = max(1, n3 - 1); setTimeout(() => P.done({ n3, gain: g, shot: s.j, title: tr(n3 > 2 ? '최고의 단체 사진이에요!' : '우리들의 사진이 생겼어요!'), sub: tr('벽에 걸어 두고 싶은 사진이야. 고마워!') }), 0); });
  }

  function step(dt) {
    t += dt; T += dt; flash = max(0, flash - dt); if (st === 'wait') return; if (st === 'pose') { for (const s of slots) { const q = who(s.k), h = held?.k === s.k, k = 1 - Math.exp(-dt * (h ? 18 : 10)), tx = h ? held.x : s.x, tz = h ? Z + .2 : s.z, ty = h ? held.y : s.y; q.x += (tx - q.x) * k; q.z += (tz - q.z) * k; q.y = (q.y || 0) + (ty - (q.y || 0)) * k; if (q !== hero) { q.moving = false; q.tilt = 0; q.roll = h ? sin(T * 9) * .1 : 0; turn(q, 0, dt * 6); } else hero.a = 0; } marks.forEach((m, i) => { const s = slots[i], o = held && held.to === s; m.scale.setScalar(o ? 1.18 + sin(T * 10) * .06 : 1); }); if (!held && Math.random() < dt * .5) { const a = pick(crew.filter(a => happy(a.kind))); if (a && !a.hop) jump(a); } hero.cheer = 0; return; }
    for (const s of slots) { const q = who(s.k); q.x = s.x; q.z = s.z; if (q !== hero) { q.y = s.y; q.moving = false; turn(q, 0, dt * 6); } }
    if (st === 'shoot') {
      beat += dt; const n = Math.floor(beat / BEAT), u = beat - n * BEAT, e = box.querySelector('.apn'), w = u < .6 ? 0 : u < 1.2 ? 1 : u < 1.8 ? 2 : 3; if (went !== n * 4 + w + 1) { went = n * 4 + w + 1; if (flash <= 0 || w < 3) { e.className = 'apn'; e.offsetWidth; e.textContent = w < 3 ? tr(['하나', '둘', '셋!'][w]) : ''; e.className = 'apn' + (w < 3 ? ' go' : ''); if (w < 3) sfx.note([67, 67, 74][w], .18); } if (w === 0) { air = {}; for (const s of slots) air[s.k] = { d: 1.72 + rnd(0, n % 3 === 1 ? .34 : .2), up: 0 }; } }
      for (const s of slots) { const q = who(s.k), a = air[s.k]; if (!a) continue; if (q !== hero) { if (u > a.d && !a.up) { a.up = 1; q.vh = 5.6; q.hop = .01; if (n % 3 === 1) q.tw = .8; } q.roll = q.hop > 0 && n % 3 === 2 ? (s.i % 2 ? .22 : -.22) : 0; q.sy = u > 1.35 && u < a.d ? .9 : 1; } else { const h = u - a.d, y = h > 0 ? 5.6 * h - 8 * h * h : 0; hero.y = s.y + max(0, y); hero.cheer = u > 1.2 && u < 2.6 ? 1 : 0; } }
    } else if (st === 'look') { const h = slots.find(s => s.k === ME); hero.y = max(h.y, hero.y - dt * 3); if (t > .9) choose(); } else if (st === 'pick') { const h = slots.find(s => s.k === ME); hero.y = h.y; }
  }
  function lead(a, dt) { return on && crew.includes(a) || st === 'pick'; }
  function view(l, e, tall, asp) { if (st === 'wait' || !on && st !== 'pick') return false; const sh = st !== 'pose', half = Math.tan(17 * PI / 180), w = W / 2 + (sh ? .15 : .3), D = max(w / (half * asp), sh ? 6.8 : 8.4), D1 = min(D, 22); if (tall) { l.set(X, sh ? 1.35 : 1.05 + D1 * half * .16, Z - .3); e.set(X, (sh ? 2.1 : 3) + D1 * .03, Z + D1); } else { const s = sh ? 0 : D1 * half * asp * .3; l.set(X - s, sh ? 1.4 : 1.25, Z - .3); e.set(X - s, sh ? 2 : 2.7, Z + D1); } return true; }
  return {
    name: '찰칵 단체 사진', how: '서고 싶은 자리에 세워 주고, 모두 뛰어오를 때 찰칵!', plan, words, begin, step, lead, view, down, move, up, press() { st === 'pose' && count() === crew.length ? ready() : snap(); }, get st() { return st; }, get slots() { return slots; }, get crew() { return crew; }, get wish() { return wish; }, get shots() { return shots; }, happy, swap(a, b) { const p = slots.find(s => s.k === a), q = slots.find(s => s.k === b); p.k = b; q.k = a; list(); }, ready, snap, get airborne() { return slots.filter(s => high(who(s.k)) > .22).length / (slots.length || 1); },
    end() { clear(false); on = false; st = ''; box = bench = null; marks = []; held = null; crew = []; slots = []; hero.y = 0; hero.cheer = 0; hero.x = X || hero.x; hero.z = Z ? Z + 1 : hero.z; X = Z = 0; },
  };
}
