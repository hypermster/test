// 호수 낚시 대회: 통통배를 타고 동물 셋과 겨룬다. 그림자를 눌러 줄을 던지고, 찌가 들어가면 톡! 대회마다 규칙이 바뀌고, 컵은 세 가지, 1등을 하면 시상대에서 컵을 받는다
import * as THREE from '../vendor/three.module.min.js';
import { MAT, ANIMALS, DECOS } from '../models.js';
import { tr } from '../lang.js';
import { music, pace } from '../sound.js';
import { rnd, clamp, mix, pick, shuffle, RAIN } from '../adv/kit.js';
import { layered } from './art.js';
import { POND, JUNK, pondGeo, outNow } from './fish.js';
import { tubGeo, podGeo, cupGeo, boardGeo, STEP, TUBF, TUBR, TUBC, CUPPRIZE } from './derbyart.js';
const { sin, cos, hypot, atan2, min, max, abs, PI, sqrt, random } = Math, TAU = PI * 2, T17 = Math.tan(17 * PI / 180), UP = new THREE.Vector3(0, 1, 0), LONG = 70;
export const CUPS = ['연못 컵', '호수 컵', '왕 컵'];
// 규칙: [이름, 하는 말, 점수가 cm 인가]
const RULES = [['많이 잡기', '작은 물고기도 한 마리! 얼른얼른 잡아요.', 0], ['가장 큰 한 마리', '딱 한 마리! 제일 큰 그림자를 노려요.', 1], ['여러 가지 잡기', '그림자 색이 다르면 다른 물고기예요!', 0], ['큰 물고기 셋', '제일 큰 세 마리의 길이를 더해요.', 1]];
// 겨루는 동물: 저마다 노리는 것이 다르다 [빠르기, 하는 말]
const FOES = { bear: [1.12, '나는 큰 것만 노려!'], cat: [.8, '잽싸게 잡을 거야. 야옹!'], duck: [.95, '꽥! 뭐가 나올까?'], penguin: [.92, '물고기라면 내가 박사지!'], fox: [.95, '네 옆이 명당이네? 히히.'], squirrel: [1, '반짝이는 건 내 거야!'] };
const SMART = [.15, .6, .9], SLOW = [2.75, 1.3, .82], PAY = [40, 28, 20, 14], RICH = [1, 1.25, 1.5], HOME = [[0, 3.75], [-3.4, .15], [.1, -3.95], [3.3, -.2]], ASIDE = [[-4.2, 2.6], [-4.5, -2], [3.4, -3.9], [5.3, -1]], RX = 2.45, RZ = 2.7;

export function makeDerby(c) {
  const { S, $, hero, sfx, burst, hint, modal, icon, jump, turn, project } = c; S.derby ??= { n: 0, w: 0, open: 0, m: {}, big: 0 };
  let X = 0, Z = 0, PX = 0, PZ = 0, W = null, st = 'off', t = 0, T = 0, left = 0, cup = 0, rule = 0, A = [], H = null, fish = [], due = [], drops = [], fan = null, raft = null, prize = null, box = null, bang = null, tip = 0, idle = 0, beat = 0, said = 0, hush1 = 0, ev = [], order = [], fresh = [], sent = [], lead = -1, mats = {}, tint = null; const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), col = new THREE.Color();
  const isCm = () => RULES[rule][2], text = v => isCm() ? v.toFixed(1) : String(v), full = v => isCm() ? `${v.toFixed(1)} cm` : rule ? tr('{0}가지', v) : tr('{0}마리', v);
  const name = q => q.who === 'hero' ? tr('나') : c.nameOf(q.who), score = q => { const L = q.L; if (rule === 0) return L.reduce((a, f) => a + f.n, 0); if (rule === 2) return new Set(L.map(f => f.k)).size; const B = L.map(f => f.cm).sort((a, b) => b - a); return rule === 1 ? B[0] || 0 : B.slice(0, 3).reduce((a, b) => a + b, 0); };

  /* ---------- 물가의 안내판 ---------- */
  function start() {
    [X, Z] = c.at.lake; PX = X - .6; PZ = Z - .1; W = c.world(); st = 'off'; const x = X - 3.2, z = Z + 9, m = layered(new THREE.Mesh(boardGeo(), MAT.soft), .1); m.castShadow = m.receiveShadow = true; m.position.set(x, 0, z); m.rotation.y = .12; W.add(m);
    for (const e of [-1, 0, 1]) c.hard.push({ x: x + e, z, r: .4 }); c.place({ id: 'derby', x, z: z + 1.5, r: 1.9, y: 2.5, tx: x, tz: z, h: 2, name: '낚시 대회', label: '낚시 대회 나가기', icon: 'medal', run: card });
  }
  const best = k => S.derby.m[k] || 0, medal = n => n ? icon('medal', 'm' + n) : '';
  function card() {
    if (st !== 'off') return; sfx.pop(); const D = S.derby, R = RULES[D.n % 4], q = CUPPRIZE.find(q => q[1] > D.w);
    modal(`<h2>${tr('호수 낚시 대회')}</h2><p class="rl">${tr('이번 규칙: {0}', `<b>${tr(R[0])}</b>`)}</p><div class="cups">${CUPS.map((n, i) => `<button data-k="${i <= D.open ? 'c' + i : 'no'}" class="${i <= D.open ? '' : 'lock'}"><img alt="" src="${c.thumb('cu', i)}"><span>${tr(n)}</span><em>${i > D.open ? icon('lock') : medal(best(i)) || '&nbsp;'}</em></button>`).join('')}</div>${q ? `<p class="sit2">${tr('1등 {0}번 더 하면 선물 「{1}」!', q[1] - D.w, tr(DECOS[q[0]][0]))}</p>` : ''}<button class="btn soft" data-k="x">${tr('닫기')}</button>`, k => { if (k === 'no') { sfx.no(); hint(tr('앞의 컵에서 1등을 하면 열려요!'), 3); setTimeout(card, 0); } else if (/^c\d/.test(k)) go(+k[1]); });
  }

  /* ---------- 시작과 끝 ---------- */
  const mesh = (g, shade = true) => { const m = new THREE.Mesh(g, MAT.soft); m.castShadow = shade; return m; };
  function gear(q) { q.rod = mesh(c.G3('tw_rod')); q.bob = mesh(c.G3('tw_bob')); q.cord = new THREE.Mesh(q.line = c.G3('tw_line', () => new THREE.CylinderGeometry(.013, .013, 1, 5)), tint ||= new THREE.MeshBasicMaterial({ color: '#ffffff' })); for (const o of [q.rod, q.bob, q.cord]) { o.visible = false; W.add(o); } q.rod.scale.setScalar(q.who === 'hero' ? 1 : .86); q.tag = c.bubble(''); q.tag.classList.add('talk', 'dtag'); }
  async function go(level) {
    if (st !== 'off') return; c.stopWalk(); st = 'wait'; t = 0; cup = level; rule = S.derby.n % 4; const w = W = c.world(); document.body.classList.add('inderby'); const N = shuffle(Object.keys(FOES)).slice(0, 3), M = S.mate && !N.includes(S.mate) && ANIMALS[S.mate] ? S.mate : ''; await c.need(M ? [...N, M] : N); if (c.world() !== w || st !== 'wait') return;
    c.lake.hush(true); left = LONG; tip = idle = beat = 0; lead = -1; said = hush1 = 0; fresh = []; order = []; due = []; drops = []; fish = [];
    A = ['hero', ...N].map((who, i) => { const [x, z] = HOME[i], q = { i, who, hx: PX + x, hz: PZ + z, L: [], v: 0, s: 'idle', t: 0, w: rnd(.3, 1.2) * (i ? 1 : 0), F: null, bx: 0, by: 0, bz: 0, ang: .4, rock: rnd(9), say: 0, y: 0 }; q.a0 = atan2(PX - q.hx, PZ - q.hz); q.x = q.hx + x * .62; q.z = q.hz + z * .55; if (!i) { q.x = q.hx; q.z = q.hz + .5; } q.tub = mesh(tubGeo(i)); q.tub.receiveShadow = true; q.tub.rotation.y = q.a0; W.add(q.tub); if (i) { q.b = c.addAnimal(who, q.x, q.z); q.b.a = q.a0; } else q.b = hero; gear(q); return q; });
    H = A[0]; H.from = [hero.x, hero.y || 0, hero.z]; if (hypot(hero.x - H.x, hero.z - H.z) > 9) { H.from = [X + 1.6, .26, Z + 5]; hero.x = H.from[0]; hero.z = H.from[2]; } if (M) { fan = c.addAnimal(M, X + 2.4, Z + 3.7); fan.y = .26; fan.a = atan2(H.hx - fan.x, H.hz - fan.z); fan.tag = c.bubble(''); fan.tag.classList.add('talk', 'dtag'); fan.say = 0; }
    ev = rule === 1 || rule === 3 ? [[.68, 'big'], [.36, 'gold']] : [[.74, 'many'], [.48, 'gold'], [.24, 'many']]; for (let i = 0; i < 10; i++) spawn(); ui(); music('jig', true); st = 'in'; t = 0; sfx.boing(); hero.sp = 0; c.save();
    const R = RULES[rule]; note(`<b>${tr(R[0])}</b><span>${tr(R[1])}</span>`);
  }
  const send0 = K => { for (const q of c.homeA()) if (q.x < 400 && (K.includes(q.kind) || q.kind === S.mate || hypot(q.x - X, q.z - Z) < 7.4)) { sent.push([q, q.x, q.z]); q.x = q.tx = 900; q.z = q.tz = 900; } }, recall = () => { for (const [q, x, z] of sent) { q.x = q.tx = x; q.z = q.tz = z; q.said = true; } sent = []; };
  const gone = a => { W?.remove(a.m); c.free(a.m); a.tag?.remove(); };
  function clean() {
    for (const q of A) { for (const o of [q.tub, q.rod, q.bob, q.cord, q.got]) o?.removeFromParent(); q.tag?.remove(); if (q.i) gone(q.b); } A = []; H = null; for (const f of fish) f.m.removeFromParent(); fish = []; due = []; for (const d of drops) d.m.removeFromParent(); drops = []; if (fan) gone(fan); fan = null; raft?.removeFromParent(); prize?.removeFromParent(); raft = prize = null; bang?.remove(); bang = null; for (const k in mats) mats[k].dispose(); mats = {}; tint?.dispose(); tint = null; box?.remove(); box = null; $('tug').hidden = true; pace(1); document.body.classList.remove('inderby'); hero.y = 0; hero.throwT = 0;
  }
  function leave() { clean(); c.lake.hush(false); st = 'off'; recall(); hero.x = X - 1.6; hero.z = Z + 9.9; hero.a = 0; hero.sp = 0; music(-1); c.tune(); }
  function stop() { if (st !== 'off') { clean(); c.lake.hush(false); } sent = []; st = 'off'; }

  /* ---------- 위쪽 점수판 ---------- */
  function ui() { box?.remove(); box = document.createElement('div'); box.id = 'derby'; box.innerHTML = `<button class="round" data-p="x" aria-label="${tr('그만하기')}">${icon('x')}</button><p class="dt"><b>${LONG}</b><span>${tr(RULES[rule][0])}</span></p><div class="dc">${A.map((q, i) => `<div class="c${i}" style="--k:${i};--c:${TUBC[i][0]}"><img alt="" src="${q.i ? c.thumb('a', q.who) : face()}">${icon('crown')}<b>0</b>${isCm() ? '<small>cm</small>' : ''}</div>`).join('')}</div>`; box.onclick = e => { if (e.target.closest('[data-p]')) { sfx.pop(); leave(); } }; document.body.append(box); board(); }
  // 내 얼굴 사진: 배에 타기 전에 나만 보이는 카메라로 한 장 찍는다
  function face() {
    const g = hero.m.g, r = c.renderer, k = r.getPixelRatio(), d = r.domElement, n = min(d.width, d.height, 160 * k) | 0, cam = new THREE.PerspectiveCamera(20, 1, .1, 30), a = g.rotation.y, bg = c.scene.background, cv = document.createElement('canvas'); g.rotation.y = .12; g.updateMatrixWorld(true); const [x, y, z] = g.position; cam.position.set(x + .2, y + 1.72, z + 4.3); cam.lookAt(x, y + 1.5, z); cam.layers.set(7); g.traverse(o => o.layers.enable(7)); c.scene.traverse(o => { if (o.isLight) o.layers.enable(7); });
    c.scene.background = new THREE.Color('#ffe3ec'); r.setViewport(0, 0, n / k, n / k); r.render(c.scene, cam); cv.width = cv.height = 96; cv.getContext('2d').drawImage(d, 0, d.height - n, n, n, 0, 0, 96, 96); r.setViewport(0, 0, d.width / k, d.height / k); c.scene.background = bg; g.rotation.y = a; try { return cv.toDataURL(); } catch { return c.thumb('mk', 'star'); }
  }
  function board() { for (const q of A) q.v = score(q); const L = [...A].sort((a, b) => b.v - a.v || a.i - b.i); L.forEach((q, k) => { const e = box.querySelector('.c' + q.i); e.style.setProperty('--k', k); e.querySelector('b').textContent = text(q.v); e.classList.toggle('ld', !k && q.v > 0); }); if (L[0].v > 0 && L[0].i !== lead) { if (!L[0].i && lead >= 0) { hint(tr('지금 1등이에요!'), 1.6); sfx.friend(6); } lead = L[0].i; } return L; }
  function note(html, cls = '') { box.querySelector('.dn')?.remove(); if (!html) return; const d = document.createElement('div'); d.className = 'dn ' + cls; d.innerHTML = html; box.append(d); }

  /* ---------- 물고기 그림자: 크기는 진짜 크기대로, 색은 물고기 색으로 ---------- */
  const shade = (k, gold) => mats[gold ? '*' : k] ??= new THREE.MeshBasicMaterial({ color: gold ? '#ffd23c' : col.set('#174f6b').lerp(v3(k), .34).getHex(), transparent: true, opacity: gold ? .95 : .62, depthWrite: false }), v3 = k => new THREE.Color(POND[k]?.[6].a || '#8a7a6a');
  const spot = () => { const a = rnd(TAU), d = sqrt(random()); return [PX + sin(a) * d * RX, PZ + cos(a) * d * RZ]; };
  function choose() { if (random() < .045) return random() < .7 ? 'boot' : 'chest'; const L = Object.keys(POND).filter(outNow), r = rule === 2 ? [0, 6, 6, 5, .8] : [0, 9, 6, 3, .6], n = {}; for (const f of fish) n[f.k] = (n[f.k] || 0) + 1; const w = L.map(k => r[POND[k][1]] / (1 + (n[k] || 0) * 1.6)); let q = random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < L.length; i++) if ((q -= w[i]) <= 0) return L[i]; return L[0]; }
  function spawn(k = choose(), o = {}) { const P = POND[k], cm = P ? Math.round((P[2] + (P[3] - P[2]) * (o.q ?? Math.pow(random(), 1.25))) * 10) / 10 : 24, m = new THREE.Mesh(c.G3('tw_shade'), shade(k, o.gold)), [x, z] = o.at || spot(), [tx, tz] = spot(), s = clamp(.42 + cm / 72, .46, 1.9); m.renderOrder = 2; W.add(m); const f = { k, cm, s, m, x, z, tx, tz, a: rnd(TAU), v: rnd(.45, .85), w: rnd(9), st: 'swim', scare: 0, by: null, up: 0, life: 1e9, n: 1, r: random(), ...o }; if (f.dir) f.a = f.dir > 0 ? PI / 2 : -PI / 2; f.m.position.set(x, .062, z); fish.push(f); return f; }
  const drop = f => { f.m.removeFromParent(); fish.splice(fish.indexOf(f), 1); if (f.by) f.by.F = null; };
  const flee = f => { f.by = null; f.st = 'swim'; f.scare = 1.6; [f.tx, f.tz] = spot(); };
  function swim(dt) {
    for (const f of [...fish]) {
      f.scare = max(0, f.scare - dt); f.life -= dt; const q = f.by; let tx = f.tx, tz = f.tz, sp = f.scare > 0 ? 2.4 : f.v; if (f.st === 'come' && q) { tx = q.bx; tz = q.bz; sp = 2.6; } else if (f.st !== 'swim') sp = 0;
      if (f.life < 0 && !q) { f.up -= dt * 2; if (f.up <= 0) { drop(f); continue; } } else f.up = min(1, f.up + dt * 1.8);
      if (f.st === 'swim' && f.dir && !q) { f.x += f.dir * f.v * dt; f.z += sin(T * 1.6 + f.w) * .25 * dt; f.a = f.dir * PI / 2; if (abs(f.x - PX) > RX + .5 && (f.x - PX) * f.dir > 0) f.life = 0; }
      else if (sp) { const dx = tx - f.x, dz = tz - f.z, d = hypot(dx, dz); if (d < (f.st === 'come' ? .3 + f.s * .42 : .35)) { if (f.st === 'come') { f.st = 'nib'; f.w = q === H ? rnd(.2, .5) : rnd(.25, .8); } else [f.tx, f.tz] = spot(); } else { turn(f, atan2(dx, dz), dt * (f.st === 'come' ? 9 : 3)); f.x += sin(f.a) * sp * dt; f.z += cos(f.a) * sp * dt; } }
      if (q && f.st !== 'swim' && f.st !== 'come') { f.a = atan2(q.bx - f.x, q.bz - f.z); if (f.st === 'hook') { const d = f.s * .5; f.x = q.bx - sin(f.a) * d; f.z = q.bz - cos(f.a) * d; } }
      f.m.position.set(f.x, .062, f.z); f.m.rotation.y = f.a + sin(T * (5 + sp * 3) + f.w) * .2; const s = f.s * (.2 + .8 * f.up); f.m.scale.set(s, .3, s); if (f.gold && random() < dt * 9) burst(f.x + rnd(-.4, .4), .25, f.z + rnd(-.4, .4), 1, 'star', ['#fff3b8', '#ffd24a'], 1, .13);
    }
    if (st !== 'pod' && st !== 'card' && fish.filter(f => !f.dir && !f.gold).length + due.length < 10) due.push({ t: rnd(.9, 1.9) }); for (const q of [...due]) if ((q.t -= dt) < 0) { due.splice(due.indexOf(q), 1); spawn(); }
  }
  function happen(k) {
    const L = Object.keys(POND).filter(outNow); if (k === 'gold') { const R = L.filter(q => POND[q][1] === 4); spawn(pick(R), { gold: 1, q: rnd(.62, 1), v: 1.25, life: 15, n: rule ? 1 : 3 }); hint(rule ? tr('황금 그림자가 나타났어요!') : tr('황금 그림자! 잡으면 세 마리로 쳐요!'), 3); sfx.twinkle(); return; }
    const d = random() < .5 ? 1 : -1; if (k === 'big') { const B = L.filter(q => POND[q][3] > 40 && POND[q][1] < 4); for (let i = 0; i < 4; i++) spawn(pick(B), { q: rnd(.5, 1), dir: d, v: .62, at: [PX - d * (RX + i * .5), PZ + (i - 1.5) * 1.15], life: 11 }); hint(tr('큰 물고기 떼가 지나가요!'), 3); } else { const Q = rule === 2 ? shuffle(L.filter(q => POND[q][1] < 4)).slice(0, 7) : [pick(L.filter(q => POND[q][3] < 21 && POND[q][1] < 3))]; for (let i = 0; i < 9; i++) spawn(Q[i % Q.length], { dir: d, v: .85, at: [PX - d * (RX + (i % 3) * .55), PZ + ((i * 5) % 9 - 4) * .5], life: 9 }); hint(tr('물고기 떼가 왔어요! 얼른 던져요!'), 3); } sfx.bubble();
  }

  /* ---------- 던지고 잡기 (나와 동물이 똑같이 한다) ---------- */
  function cast(q, x, z, f = null) {
    if (q.F) flee(q.F); q.F = null; if (f && !f.by && f.up > .2) { q.F = f; f.by = q; f.life = max(f.life, 6); x = f.x + sin(f.a) * f.v * .4; z = f.z + cos(f.a) * f.v * .4; }
    const e = hypot((x - PX) / (RX + .5), (z - PZ) / (RZ + .5)); if (e > 1) { x = PX + (x - PX) / e; z = PZ + (z - PZ) / e; } q.fx = x; q.fz = z; q.s = 'fly'; q.t = 0; q.bx = q.x; q.by = 1.4; q.bz = q.z; off(q); if (q === H) { hero.throwT = 1; hero.cheer = 0; sfx.throw(); bang?.remove(); bang = null; idle = 0; $('tug').hidden = true; } else q.kick = 1;
  }
  const off = q => { if (!q.got) return; const m = q.got; q.got = null; drops.push({ m, x: m.position.x, y: m.position.y, z: m.position.z, tx: mix(q.x, PX, .42), tz: mix(q.z, PZ, .42), t: 0 }); };
  const splash = (x, z, n = 8) => { burst(x, .15, z, n, 'drop', ['#bfe6ff', '#ffffff'], 2.8, .12); if (n > 6) c.lake.splash(x, z); };
  const tugs = f => !JUNK[f.k] && (f.cm > 27 || f.gold);
  function bite(q) { q.s = 'bite'; q.t = 0; q.F.st = 'hook'; splash(q.bx, q.bz, q === H ? 10 : 4); if (q === H) { sfx.friend(6); bang?.remove(); bang = c.bubble('<b>!</b>'); bang.classList.add('bang'); if (tip < 2) { tip = 2; if ((S.derby.n || 0) < 2) hint(tr('찌가 들어갔어요! 지금 톡!'), 2.2); } } else q.react = rnd(.25, .75) * [1.3, 1, .7][cup]; }
  function hook(q) { if (!tugs(q.F)) return land(q); q.s = 'tug'; q.t = 0; q.pull = .3; splash(q.bx, q.bz, 12); if (q === H) { sfx.cheer(); $('tug').hidden = false; $('tug').firstElementChild.style.width = '30%'; if (tip < 3) { tip = 3; hint(tr('큰 물고기예요! 빨리빨리 눌러요!'), 2.2); } } else q.need = .5 + q.F.cm / [48, 64, 90][cup] + (q.F.gold ? .8 : 0); }
  function yank() { H.pull += clamp(.185 - H.F.cm * .0006, .085, .185) * (H.F.gold ? .85 : 1); sfx.soft(64 + H.pull * 20 | 0, .06); splash(H.bx + rnd(-.3, .3), H.bz + rnd(-.3, .3), 3); }
  function lose(q) { if (q.F) flee(q.F); q.F = null; splash(q.bx, q.bz, 5); if (q === H) { bang?.remove(); bang = null; $('tug').hidden = true; sfx.no(); q.s = 'idle'; idle = .8; hint(tr('앗, 놓쳤어요!'), 1.2); } else rest(q); q.t = 0; }
  const rest = q => { const F = FOES[q.who], d = H.v > 0 ? q.v / H.v : 1; q.s = 'idle'; q.w = rnd(1.2, 2.6) * F[0] * SLOW[cup] * (d > 1.12 ? [1.9, 1.35, 1.1][cup] : d < .6 ? .8 : 1); };
  function land(q) {
    const f = q.F, k = f.k; q.F = null; f.by = null; drop(f); q.s = 'got'; q.t = 0; const m = q.got = mesh(pondGeo(k)); m.userData.s = JUNK[k] ? .72 : clamp(.42 + f.cm / 95, .5, 1.4); W.add(m); splash(q.bx, q.bz, 9); let line = JUNK[k] ? tr(JUNK[k][0]) : `${f.cm.toFixed(1)} cm`, cls = f.gold ? 'gd' : '';
    if (!JUNK[k]) q.L.push({ k, cm: f.cm, n: f.n }); if (q === H) {
      bang?.remove(); bang = null; $('tug').hidden = true; hero.cheer = 1.1; burst(q.x, 2.8, q.z, f.gold ? 26 : 9, 'star', RAIN, 3.4, .16); f.gold || f.cm > 60 ? sfx.win() : sfx.friend(min(8, H.L.length)); if (JUNK[k]) c.addStars(k === 'chest' ? 25 : 5); else { const P = POND[k], o = S.fish[k]; S.fish[k] = [(o?.[0] || 0) + 1, max(f.cm, o?.[1] || 0)]; if (!o) { fresh.push(k); cls = 'gd'; } S.derby.big = max(S.derby.big || 0, f.cm); line = `${tr(P[0])} ${line}`; c.did('fish'); } if (fan) { jump(fan); if (H.L.length % 3 === 1) { fan.tag.textContent = tr(pick(['잘한다!', '우아, 멋져!', '힘내!'])); fan.say = 1.6; } }
    } else { jump(q.b); sfx.drip(); if (f.gold) hint(tr('앗, 황금 물고기를 빼앗겼어요!'), 2.2); }
    q.tag.textContent = line; q.tag.classList.toggle('gd', !!cls); q.say = 1.25; board();
  }
  // 동물이 노리는 그림자. 쉬운 컵일수록 아주 큰 것과 황금 그림자는 아이 몫으로 남겨 둔다
  const shy = f => f.gold ? f.r < [.95, .5, .15][cup] : f.cm > [38, 62, 95][cup] && f.r < [.94, .7, .55][cup];
  function aim(q) {
    const L = fish.filter(f => !f.by && f.scare <= 0 && f.up > .6 && f.life > 1.5); if (!L.length) return null; const near = f => -hypot(f.x - q.x, f.z - q.z), has = new Set(q.L.map(f => f.k)); let w;
    if (random() < SMART[cup]) w = [f => near(f) - (tugs(f) ? 2 : 0) + (f.gold ? 4 : 0), f => f.cm + (f.gold ? 20 : 0), f => (has.has(f.k) ? -30 : 0) + near(f) - (tugs(f) ? 1 : 0), f => f.cm][rule];
    else w = { bear: f => f.cm, cat: near, duck: () => random(), penguin: f => (has.has(f.k) ? -9 : 0) + near(f), fox: f => H.s === 'wait' || H.s === 'fly' ? -hypot(f.x - H.fx, f.z - H.fz) : near(f), squirrel: f => (f.gold ? 99 : 0) + random() * 3 }[q.who];
    const Q = L.filter(f => !shy(f)); return Q.sort((a, b) => w(b) - w(a))[0];
  }
  function angler(q, dt) {
    q.t += dt; const { b } = q;
    if (q.s === 'idle') { if (q === H) { if (st === 'race' && (idle += dt) > (tip ? 3 : 4.5)) { const f = near(H.x, H.z - 1.6, 9); f ? cast(H, f.x, f.z, f) : idle = 2; } } else if (st === 'race' && (q.w -= dt) < 0) { const f = aim(q); if (f) { const m = [.7, .45, .2][cup]; cast(q, f.x + rnd(-m, m), f.z + rnd(-m, m), random() < [.5, .75, .95][cup] ? f : null); } else q.w = .4; } }
    else if (q.s === 'fly') { const k = min(1, max(0, q.t - .08) / .4), sx = q.x + sin(b.a) * .5, sz = q.z + cos(b.a) * .5; q.bx = mix(sx, q.fx, k); q.bz = mix(sz, q.fz, k); q.by = sin(k * PI) * 1.9 + (1 - k) * 1.4 + .06; if (k >= 1) { q.s = 'wait'; q.t = 0; splash(q.bx, q.bz, q === H ? 8 : 4); if (q === H) sfx.wet(); if (q.F) q.F.st = 'come'; } }
    else if (q.s === 'wait') { q.by = .06 + sin(T * 2.6 + q.i) * .03; if (!q.F) { let g = null; for (const f of fish) { if (f.by || f.scare > 0 || f.up < .5 || q !== H && shy(f)) continue; const e = hypot(f.x - q.bx, f.z - q.bz); if (e < 1.75 && (!g || e < g[1])) g = [f, e]; } if (g) { q.F = g[0]; q.F.by = q; q.F.st = 'come'; } else if (q.t > (q === H ? 3.4 : 2.4)) { if (q === H) { q.s = 'idle'; idle = 2; } else rest(q); } } else if (q.F.st === 'nib') { q.by -= max(0, sin(T * 16)) * .06; if ((q.F.w -= dt) < 0) bite(q); } }
    else if (q.s === 'bite') { q.by = -.1 + sin(T * 30) * .03; if (q === H) { if (q.t > (S.derby.n < 1 ? 2.3 : [1.8, 1.55, 1.35][cup])) lose(q); } else if (q.t > q.react) random() < .06 ? lose(q) : hook(q); }
    else if (q.s === 'tug') { const a = T * 5 + q.i; q.by = sin(T * 24) * .05; q.bx = q.fx + sin(a) * .4; q.bz = q.fz + cos(a * .7) * .32; if (random() < dt * 8) burst(q.bx, .1, q.bz, 2, 'drop', ['#dff4ff'], 2.2, .1); if (q === H) { q.pull -= dt * .36; $('tug').firstElementChild.style.width = clamp(q.pull, 0, 1) * 100 + '%'; if (q.pull >= 1) land(q); else if (q.pull <= 0) lose(q); } else if (q.t > q.need) random() < .1 ? lose(q) : land(q); }
    else if (q.s === 'got') { if (q.t > (q === H ? 1.3 : 1.05)) { off(q); if (q === H) { q.s = 'idle'; idle = 1.4; } else rest(q); } }
  }
  const near = (x, z, r) => { let g = null; for (const f of fish) { if (f.by || f.scare > 0 || f.up < .3) continue; const d = hypot(f.x - x, f.z - z) - f.s * .25; if (d < r && (!g || d < g[1])) g = [f, d]; } return g?.[0] || null; };

  /* ---------- 화면 누르기 ---------- */
  const near1 = e => { const p = c.groundAt(e); return !p || hypot(p.x - H.fx, p.z - H.fz) < 1.4; };
  function tap(e) {
    if (st === 'off') return false; if (st === 'pod') { if (t > 4.6 && t < 90) t = 90; return true; } if (st === 'in' && S.derby.n && t > .9 && t < 3.05) { t = 3.05; for (const q of A) { q.hi = 1; q.say = 0; } } if (st !== 'race' && st !== 'last') return true; const s = H.s; if (s === 'bite') { hook(H); return true; } if (s === 'tug') { yank(); return true; } if (st === 'last' || s === 'got' && H.t < .25) return true;
    if (s === 'wait' && cup && H.F?.st === 'nib' && (!e || near1(e))) { H.F.w = min(.8, H.F.w + .3); sfx.soft(60, .05); if (!hush1) { hush1 = 1; hint(tr('쉿! 찌가 쏙 들어갈 때까지 기다려요.'), 2.4); } return true; }   // 호수 컵부터는 마구 누르면 물고기가 머뭇거린다
    if (!e) { if (s === 'idle' || s === 'got') { const f = near(H.x, H.z - 1.6, 9); if (f) cast(H, f.x, f.z, f); } return true; }
    const p = c.groundAt(e); if (!p) return true; if ((s === 'wait' || s === 'fly') && hypot(p.x - H.fx, p.z - H.fz) < 1) return true; if (abs(p.x - PX) > RX + 2.6 || abs(p.z - PZ) > RZ + 2.6) return true; const f = near(p.x, p.z, 1.15); if ((s === 'wait' || s === 'fly') && H.F && !f) return true; cast(H, p.x, p.z, f); tip = max(tip, 1); return true;
  }

  /* ---------- 시상식 ---------- */
  function finish() {
    st = 'pod'; t = 0; order = board(); note(''); for (const q of A) { if (q.F) flee(q.F); q.F = null; off(q); q.s = 'done'; q.rod.visible = q.bob.visible = q.cord.visible = false; q.hop = null; q.place = order.indexOf(q); } bang?.remove(); bang = null; $('tug').hidden = true; $('msg').classList.add('off'); box.querySelector('.dt').hidden = true; pace(1); music(-1); sfx.ring(); for (const f of fish) f.life = 0; due = [];
    raft = mesh(podGeo()); raft.receiveShadow = true; raft.position.set(PX, -2.2, PZ - .2); W.add(raft);
  }
  const HOPS = [3.3, 2.1, 1.2];
  function stepPod(dt) {
    const k = min(1, max(0, t - .35) / .8), y = -2.2 * (1 - k) ** 2 * (1 - k) + (k >= 1 ? sin(T * 1.4) * .02 : 0); if (raft.position.y < -1 && y >= -1) { for (let i = 0; i < 5; i++) splash(PX + (i - 2) * .9, PZ + .9, 9); sfx.wet(); } raft.position.y = y;
    order.forEach((q, p) => { const b = q.b; if (p > 2) return; const [sx, sh] = STEP[p], tx = PX + sx, tz = PZ - .2; if (!q.hop && t > HOPS[p]) { q.hop = { x: b.x, y: b.y || 0, z: b.z, t: 0 }; sfx.boing(); } if (!q.hop) return; const h = q.hop; h.t = min(1, h.t + dt * 1.7); b.x = mix(h.x, tx, h.t); b.z = mix(h.z, tz, h.t); b.y = mix(h.y, sh + y, h.t) + sin(h.t * PI) * 1.5; turn(b, h.t < .6 ? atan2(tx - h.x, tz - h.z) : 0, dt * 12); if (h.t >= 1 && !h.on) { h.on = 1; burst(tx, sh + .3, tz + .4, 10, 'puff', ['#ffffff'], 1.6, .08); if (p) sfx.friend(5 - p); else crown(q); } });
    if (!prize) return; const q = order[0], u = prize.userData; u.t += dt; const e = min(1, u.t * 1.6), hb = q === H ? 2.16 : 1.55; prize.position.set(q.b.x, q.b.y + hb + (1 - e) * (1 - e) * 3 + sin(u.t * 3) * .05 + (q.b.hop || 0), q.b.z + .05); prize.rotation.y = u.t * 1.6; if (random() < dt * 14) burst(PX + rnd(-2.4, 2.4), 4.2, PZ + rnd(-.6, 1), 1, pick(['star', 'heart']), RAIN, 1.2, .17); if (random() < dt * 1.2) { const o = pick(order.slice(0, 3)); if (o !== H) jump(o.b); }
    if (t > 7.6 && st === 'pod') result();
  }
  function crown(q) { prize = mesh(cupGeo(cup)); prize.userData.t = 0; W.add(prize); sfx.win(); music('joy', true); burst(q.b.x, 2.6, q.b.z, 40, 'star', RAIN, 5, .2); if (q === H) { hero.cheer = 9; note(`<b>${tr('1등!')}</b><span>${tr(CUPS[cup])}</span>`, 'win'); } else note(`<b>${tr('{0} 1등!', name(q))}</b><span>${full(q.v)}</span>`, 'win'); if (fan) jump(fan); }
  function result() {
    st = 'card'; c.did('derby'); const D = S.derby, p = H.place, k = p + 1, n = Math.round(PAY[p] * RICH[cup]) + fresh.length * 10, was = D.open; let more = null; D.n++; if (!best(cup) || k < best(cup)) if (k < 4) D.m[cup] = k; if (!p) { D.w++; D.open = min(2, max(D.open, cup + 1)); const q = CUPPRIZE.find(q => q[1] === D.w); if (q) more = [q[0], tr(c.prize(q[0]))]; }
    let fishy = ''; if (fresh.length) { const m = Object.keys(S.fish).length; for (let i = m - fresh.length + 1; i <= m; i++) fishy += c.fishGift(i); } c.addStars(n); c.save(); const B = [...H.L].sort((a, b) => b.cm - a.cm).filter((f, i, L) => rule !== 2 || L.findIndex(o => o.k === f.k) === i).slice(0, 4);
    modal(`<h2>${p ? tr('{0}등!', k) : tr('1등!')}</h2>${p ? '' : `<img alt="" src="${c.thumb('cu', cup)}">`}<p>${tr('{0}: {1}', tr(RULES[rule][0]), full(H.v))}${p ? `<br>${tr('1등은 {0}, {1}!', name(order[0]), full(order[0].v))}` : ''}</p>${B.length ? `<div class="cakes dfi">${B.map(f => `<span><img alt="" src="${c.thumb('fi', f.k)}"><small>${f.cm.toFixed(1)} cm</small>${fresh.includes(f.k) && B.find(o => o.k === f.k) === f ? `<i>${tr('처음!')}</i>` : ''}</span>`).join('')}</div>` : ''}${D.open > was ? `<p class="sit2">${tr('「{0}」 대회가 열렸어요!', tr(CUPS[D.open]))}</p>` : ''}<p class="pay">${icon('star', 'star')}+${n}</p><div class="row"><button class="btn soft" data-k="x">${tr('그만하기')}</button><button class="btn" data-k="go">${tr('한 번 더')}</button></div>`, q => {
      const next = () => { if (q === 'go') { const l = !p && cup < D.open ? cup + 1 : cup; leave(); go(l); } else { leave(); hint(tr('다음 대회 규칙: {0}', tr(RULES[D.n % 4][0])), 3.6); } }, two = () => fishy ? modal(`<h2>${tr('물고기 도감')}</h2>${fishy}<button class="btn" data-k="x">${tr('좋아요')}</button>`, next) : next();
      if (more) modal(`<h2>${tr('선물이에요!')}</h2><img alt="" src="${c.thumb('d', more[0])}"><p>${tr('낚시 대회 1등 {0}번! 선물 「{1}」, 꾸미기에서 놓아 보세요.', D.w, more[1])}</p><button class="btn" data-k="x">${tr('좋아요')}</button>`, two); else two();
    });
  }

  /* ---------- 매 순간 ---------- */
  function step(dt, now, open) {
    T = now; if (st === 'off') return; if (hero.throwT > 0) hero.throwT = max(0, hero.throwT - dt * 3.2); send0(A.slice(1).map(q => q.who)); if (st === 'wait' || !A.length) return; if (!open && st !== 'card') return; t += dt;
    if (st === 'in') { const k = t; if (k > 1.8 && !said) { said = 1; note(''); } if (k > 3.1 && beat < 1) { beat = 1; note('<b>3</b>', 'dcnt'); sfx.soft(72, .2); } if (k > 3.75 && beat < 2) { beat = 2; note('<b>2</b>', 'dcnt'); sfx.soft(72, .2); } if (k > 4.4 && beat < 3) { beat = 3; note('<b>1</b>', 'dcnt'); sfx.soft(72, .2); } if (k > 5.05) { st = 'race'; t = 0; beat = 0; note(`<b>${tr('시작!')}</b>`, 'dcnt'); sfx.friend(7); setTimeout(() => { if (box && st === 'race') note(''); }, 800); hint(S.derby.n < 2 ? tr('물고기 그림자를 톡 눌러 낚싯줄을 던져요!') : tr(RULES[rule][1]), 4); } }
    else if (st === 'race') { left = max(0, left - dt); while (ev.length && left < ev[0][0] * LONG) happen(ev.shift()[1]); const s = Math.ceil(left), e = box.querySelector('.dt b'); if (e.textContent !== String(s)) { e.textContent = s; if (s === 10) { pace(1.22); e.parentNode.classList.add('hurry'); hint(tr('10초 남았어요!'), 1.8); } if (s <= 5) sfx.soft(80, .1); } if (!left) { st = 'last'; t = 0; } }
    else if (st === 'last') { if (!(H.s === 'bite' || H.s === 'tug') || t > 5) { if (H.s === 'got' && H.t < .9) return pose(dt); finish(); } }
    pose(dt); if (st === 'pod' || st === 'card') stepPod(dt);
  }
  function pose(dt) {
    swim(dt); for (const d of [...drops]) { d.t += dt * 2.2; const k = min(1, d.t); d.m.position.set(mix(d.x, d.tx, k), mix(d.y, -.1, k * k) + sin(k * PI) * .7, mix(d.z, d.tz, k)); d.m.rotation.x = k * 2; if (k >= 1) { d.m.removeFromParent(); drops.splice(drops.indexOf(d), 1); splash(d.tx, d.tz, 5); } }
    for (const q of A) {
      const b = q.b, e = q.place > 2 || q.hop; if (st !== 'in') angler(q, dt); const out = (st === 'pod' || st === 'card') && t > 1; let tx = q.hx, tz = q.hz; if (out && q.place > 2) { tx = PX + 3.55; tz = PZ + .75; } else if (out && q.hop) { tx = PX + ASIDE[q.i][0]; tz = PZ + ASIDE[q.i][1]; } const g = min(1, dt * (st === 'in' ? 1.7 : 1.4)); q.x += (tx - q.x) * g; q.z += (tz - q.z) * g; q.rock += dt; const wob = q.s === 'tug' ? .07 : q.s === 'got' ? .045 : .022; q.y = sin(q.rock * 1.7) * .025; q.tub.position.set(q.x, q.y, q.z); q.tub.rotation.set(sin(q.rock * (q.s === 'tug' ? 13 : 1.9)) * wob, q.a0, cos(q.rock * (q.s === 'tug' ? 11 : 1.5)) * wob);
      if (!q.hop) { let x = q.x, y = q.y + TUBF, z = q.z; if (!q.i && st === 'in' && t < .95) { const k = t / .95; x = mix(H.from[0], q.x, k); z = mix(H.from[2], q.z, k); y = mix(H.from[1], y, k) + sin(k * PI) * 2.1; } else if (!q.i && !q.in) { q.in = 1; if (st === 'in') { splash(q.x, q.z + .9, 14); sfx.wet(); } } b.x = x; b.z = z; b.y = y; const to = st === 'pod' || st === 'card' ? 0 : q.s === 'got' ? q.i ? q.a0 * .5 : 0 : /fly|wait|bite|tug/.test(q.s) ? atan2(q.fx - q.x, q.fz - q.z) : st === 'in' && q.i ? 0 : q.a0; turn(b, to, dt * 8); }
      if (q.i) { b.moving = false; q.kick = max(0, (q.kick || 0) - dt * 3); b.tilt = q.s === 'tug' ? -.1 + sin(T * 18) * .04 : -q.kick * .16; c.drawAnimal(b, dt); if (st === 'in') { const w = t - .85 - q.i * 1.05; if (w > 0 && !q.hi) { q.hi = 1; q.tag.textContent = tr(FOES[q.who][1]); q.say = 1; jump(b); } } } else hero.sp = 0;
      const ty = b.y + (q.got ? q.i ? 2.45 : 3.5 : q.i ? 1.62 : 2.15), tz2 = b.z - (q.got ? q.i ? .5 : .95 : 0); q.say = max(0, q.say - dt); c.putTag(q.tag, b.x, ty, tz2, q.say > 0); if (!q.tag.hidden) keep(q.tag, b.x, ty, tz2); hold(q, dt);
    }
    if (fan) { fan.moving = false; turn(fan, st === 'pod' ? atan2(PX - fan.x, PZ - fan.z) : atan2(H.x - fan.x, H.z - fan.z), dt * 4); c.drawAnimal(fan, dt); fan.say = max(0, fan.say - dt); c.putTag(fan.tag, fan.x, 2, fan.z, fan.say > 0); if (!fan.tag.hidden) keep(fan.tag, fan.x, 2, fan.z); } if (bang) c.putTag(bang, H.b.x, 2.55, H.b.z, true);
  }
  // 잡은 물고기는 머리 위로, 낚싯대와 줄은 손에서 찌까지
  function hold(q, dt) {
    const b = q.b, tall = q.i ? 1.9 : 2.85; if (q.got) { const k = min(1, q.t * 3), s = q.got.userData.s; q.got.position.set(mix(q.bx, b.x, k), mix(.1, b.y + tall, k) + sin(k * PI) * .8, mix(q.bz, b.z - (q.i ? .5 : .95), k)); q.got.rotation.set(0, PI / 2 + sin(T * 2.4) * .3, sin(T * 9) * .08); q.got.scale.setScalar(s * (.4 + .6 * k)); }
    const on = /fly|wait|bite|tug|idle/.test(q.s) && (st === 'race' || st === 'last'), line = on && q.s !== 'idle'; q.rod.visible = on; q.bob.visible = q.cord.visible = line; if (!on) return; const to = q.s === 'tug' ? .3 + sin(T * 22) * .05 : q.s === 'fly' && q.t < .16 ? -.6 : q.s === 'bite' ? .5 : q.s === 'idle' ? .25 : .74; q.ang += (to - q.ang) * min(1, dt * 12); const ca = cos(b.a), sa = sin(b.a), fw = q.i ? .4 : .42, sd = q.i ? .2 : .22, rod = q.rod; rod.position.set(b.x + sa * fw - ca * sd, b.y + (q.i ? .62 : 1), b.z + ca * fw + sa * sd);
    const ya = line ? atan2(q.bx - rod.position.x, q.bz - rod.position.z) : b.a; rod.rotation.set(0, 0, 0); rod.rotateY(ya); rod.rotateX(q.ang); rod.updateMatrix(); if (!line) return; v1.set(0, 2.08, 0).applyMatrix4(rod.matrix); q.bob.position.set(q.bx, q.by, q.bz); v2.copy(q.bob.position); v2.y += .3; v2.sub(v1); q.cord.position.copy(v1).addScaledVector(v2, .5); q.cord.scale.set(1, v2.length(), 1); q.cord.quaternion.setFromUnitVectors(UP, v2.normalize());
  }
  const keep = (d, x, y, z) => { const k = d.offsetWidth / 2 + 6, p = project(x, y, z), r = innerWidth < innerHeight ? 0 : box?.querySelector('.dc')?.offsetWidth + 14 || 0; d.style.transform = `translate(${clamp(p[0], k + r, innerWidth - k).toFixed(1)}px,${max(d.offsetHeight + (r && abs(p[0] - innerWidth / 2) < 150 ? 60 : 8), p[1]).toFixed(1)}px) translate(-50%,-100%)`; };

  /* ---------- 카메라 ---------- */
  function view(l, e, tall, asp) {
    if (st === 'off' || st === 'wait') return false; const Hh = innerHeight, set = (w, h, up, x, y, z, padT, padB, padL = 0) => { const D = max(w / (T17 * asp * (1 - padL / innerWidth)), h / (T17 * (1 - (padT + padB) / Hh))), u = 2 * D * T17 / Hh; const dy = (padT - padB) / 2 * u, dx = -padL / 2 * u; l.set(x + dx, y + dy * cos(up), z - dy * sin(up)); e.set(l.x, l.y + sin(up) * D, l.z + cos(up) * D); };
    if (st === 'pod' || st === 'card') { const me = H?.place > 2, k = me ? 0 : clamp((t - 3.4) / 1.4, 0, 1); set(mix(4.5, 2.75, k * k * (3 - 2 * k)), 2.6, tall ? .34 : .26, PX, tall ? 1.7 : 2.05, PZ, tall ? 84 : 14, tall ? 30 : 6); return true; }
    set(4.72, tall ? 5 : 4.15, tall ? .86 : .8, PX, .7, PZ + .1, tall ? innerWidth > 699 ? 200 : 150 : 34, tall ? 74 : 18, tall ? 0 : 124); return true;
  }
  return {
    start, stop, step, tap, view, go, card, near: () => null, get busy() { return st !== 'off'; }, get st() { return st; }, get H() { return H; }, get A() { return A; }, get fish() { return fish; }, get left() { return left; }, set left(v) { left = v; }, get order() { return order; }, get rule() { return rule; }, get cup() { return cup; }, press: () => [], seek: near, cast,
    pose(m) { if (st === 'off' || !H) return; const b = m.b; if (/fly|wait|bite|tug|idle/.test(H.s) && (st === 'race' || st === 'last') && !(hero.throwT > 0)) { b.armR.rotation.set(-1.15, 0, .2); b.armL.rotation.set(-1.15, 0, -.2); } else if (H.s === 'got' || (st === 'pod' || st === 'card') && !H.place && H.hop?.on) { b.armL.rotation.set(0, 0, 2.55); b.armR.rotation.set(0, 0, -2.55); } },
  };
}
