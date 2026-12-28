// 친구 생일잔치: 친구마다 돌아가며 생일이 온다. 케이크를 꾸미고, 숨었다가 짠! 하고 놀래고, 촛불을 끄고, 선물을 맞히고, 놀이를 하고, 다 같이 사진을 찍는다
import * as THREE from '../vendor/three.module.min.js';
import { MAT, ANIMALS, DECOS, decoMesh } from '../models.js';
import { tr } from '../lang.js';
import { dayNo } from '../daily.js';
import { music } from '../sound.js';
import { rnd, clamp, mix, pick, shuffle, RAIN, ride as sitting, darkness } from '../adv/kit.js';
import { layered } from './art.js';
import { TOP, ARCH, GOURD, FLAV, TOPK, topGeo, topAt, spotOf, pack, unpack, baseGeo, cakeGeo, candleGeo, flameGeo, tableGeo, archGeo, flagGeo, heapGeo, boxGeo, signGeo, halfGeo, bagGeo, candyGeo, seat2, DAYPRIZE } from './partyart.js';
const { sin, cos, hypot, atan2, min, max, abs, PI } = Math, TAU = PI * 2, T17 = Math.tan(17 * PI / 180), CAKEY = TOP + .145, FULL = 60, PINK = ['#ff6f91', '#ffb3c6', '#ffd24a'], TUNES = ['cancan', 'susan', 'bounce', 'turk', 'rag', 'candy', 'jingle'];
// 친구마다 좋아하는 토핑 둘
const FAV = { rabbit: ['berry', 'flower'], deer: ['flower', 'blue'], fox: ['heart', 'maca'], cat: ['star', 'cream'], turtle: ['blue', 'maca'], duck: ['cream', 'berry'], squirrel: ['star', 'bear'], hedgehog: ['berry', 'bear'], bear: ['bear', 'heart'], penguin: ['blue', 'cream'], puppy: ['bear', 'star'], seal: ['maca', 'blue'], sheep: ['cream', 'flower'], unicorn: ['heart', 'star'], hamster: ['maca', 'berry'] };
const GIFTS = ['d_bear', 'd_robot', 'd_pin', 'd_ballo', 'd_music', 'd_scope', 'd_trophy', 'd_note', 'd_star', 'd_heartb', 't_bunny', 't_dino', 't_elephant', 't_penguin'], NEED = [3, 2], TIDY = 2;

export function makeParty(c) {
  const { S, $, hero, sfx, burst, hint, modal, icon, jump, turn, project } = c; if (!S.party?.k) S.party = { d: 0, who: '', n: 0, k: {} };
  let X = 0, Z = 0, st = 'off', ph = '', t = 0, T = 0, W = null, fest = null, calm = null, spot = null, bars = [], crew = [], crewTag = null, told = -1, L = [], B = null, who = '', prac = false, box = null, bub = null, own = [], add = [], pan = [0, 0], panT = 0;
  let K = null, fl = 0, tops = [], cr = 0, last = null, brush = 0, wish = [], cake = '', camD = 0, got = 0, perfect = false, tries = 0, place = 0, shot = '', dark = null, flames = [], idle = 0, tapT = 0;
  const name = k => c.nameOf(k), kin = () => c.kin(), due = () => !!S.party.who && dayNo() >= S.party.d, at = (x, z) => [X + x, Z + z];

  /* ---------- 누구의 생일일까 ---------- */
  function roll() { const P = S.party, K = kin(), d = dayNo(); if (P.who && K.includes(P.who)) return; P.who = ''; if (K.length < 3) return; const no = K.filter(k => !P.k[k]), Q = no.length ? no : K.filter(k => k !== P.last) || K; P.who = Q[(Math.imul(d + P.n * 13 + 5, 0x9e3779b1) >>> 8) % Q.length]; if (!P.n) P.d = d; }

  /* ---------- 잔치 마당 ---------- */
  const put = (g, x, z, a = 0, far = .13, s = 1) => { const m = layered(new THREE.Mesh(g, MAT.soft), far); m.castShadow = m.receiveShadow = true; m.position.set(X + x, 0, Z + z); m.rotation.y = a; m.scale.setScalar(s); return m; };
  function start() {
    [X, Z] = c.at.picnic; W = c.world(); st = 'off'; own = []; add = []; crew = []; B = null; L = []; roll(); const d = k => decoMesh(k).geometry; calm = new THREE.Group(); fest = new THREE.Group(); W.add(calm, fest, put(signGeo(), -3.5, -1.5, .32));
    calm.add(put(d('picnic'), 0, 0, .3, .13, 1.3)); W.add(put(d('bench'), 3.2, -2.1, -.7, .13, 1.1), put(d('mushroom'), 3.9, .2, 0, .13, 1.1), put(d('mushroom'), 3.4, 1.3, 1, .13, .9));
    fest.add(put(tableGeo(), 0, 0, 0, .1), put(archGeo(), 0, -2.2, 0, .16), put(flagGeo(), 0, -2.5), put(heapGeo(), -2.5, .9, .3)); fest.add(K = new THREE.Group()); K.position.set(X, CAKEY, Z);
    c.hard.push({ x: X - 4, z: Z - 1.5, r: .5 }, { x: X - 3, z: Z - 1.5, r: .5 }, { x: X + 3.2, z: Z - 2.1, r: .8 }, { x: X + 3.9, z: Z + .2, r: .4 }); bars = [[-1.1, 0, .8], [0, 0, .8], [1.1, 0, .8], [-2.14, -2.2, .5], [2.14, -2.2, .5], [-2.5, 1, .7]].map(([x, z, r]) => { const q = { x: X + x, z: Z + z, r, on: [X + x, Z + z] }; c.hard.push(q); return q; });
    spot = c.place({ id: 'picnic', x: X, z: Z + 2.5, r: 2.4, y: 2.5, tx: X, tz: Z, h: 2.7, name: '소풍 숲', label: '생일 달력 보기', icon: 'gift', run: () => due() ? go(S.party.who) : book() }); show(due()); if (due()) wait();
  }
  function show(on) { fest.visible = on; calm.visible = !on; for (const q of bars) [q.x, q.z] = on ? q.on : [999, 999]; spot.label = due() ? '깜짝 잔치 열기' : '생일 달력 보기'; }
  // 잔치를 준비하며 기다리는 친구 둘
  const crowd = (k, n, calm) => { const M = S.mate && S.mate !== k && !calm ? [S.mate] : [], A = shuffle(kin().filter(q => q !== k && q !== S.mate)), R = shuffle(Object.keys(ANIMALS).filter(q => q !== k && !kin().includes(q))); return [...M, ...A, ...R].slice(0, n); };
  function wait() { const w = W, N = crowd(S.party.who, 2, 1); c.need(N).then(() => { if (c.world() !== w || st !== 'off' || crew.length) return; crew = N.map((k, i) => { const a = c.addAnimal(k, X + (i ? 2.1 : -1.9), Z + (i ? .9 : 2), { look: { h: 'party', hc: i * 2, n: i ? 'tie' : 'scarf', nc: i } }); a.a = 0; a.wait = 2 + i; return a; }); crewTag ??= c.bubble(''); crewTag.classList.add('talk'); crewTag.textContent = tr('쉿! 깜짝 잔치를 준비해요.'); }); }
  const gone = L => { for (const a of L) { W?.remove(a.m); c.free(a.m); } L.length = 0; };

  /* ---------- 생일 달력 ---------- */
  function book() {
    roll(); sfx.pop(); const P = S.party, K = Object.keys(P.k).filter(k => ANIMALS[k]), n = P.who ? max(0, P.d - dayNo()) : 0, q = DAYPRIZE.find(q => q[1] > P.n);
    modal(`<h2>${tr('생일 달력')}</h2>${P.who ? `<img alt="" src="${c.thumb('a', P.who)}"><p>${n ? tr('다음 생일은 {0}! {1}일만 기다려요.', name(P.who), n) : tr('오늘은 {0} 생일!', name(P.who))}</p>` : `<p>${tr('친구를 셋 만나면 첫 생일잔치가 열려요!')}</p>`}${K.length ? `<div class="cakes">${K.map(k => `<span><img alt="" src="${c.thumb('ck', P.k[k])}"><small>${name(k)}</small></span>`).join('')}</div>` : ''}${q ? `<p class="sit2">${tr('생일잔치 {0}번 더 열면 선물 「{1}」!', q[1] - P.n, tr(DECOS[q[0]][0]))}</p>` : ''}<div class="row"><button class="btn soft" data-k="x">${tr('닫기')}</button><button class="btn" data-k="play">${tr('연습 잔치 하기')}</button></div>`, k => { if (k === 'play') go(pick(kin().filter(k => k !== P.who)) || 'rabbit', true); });
  }

  /* ---------- 시작과 끝 ---------- */
  async function go(kind, practice) {
    if (st !== 'off') return; c.stopWalk(); sfx.friend(4); st = 'wait'; ph = ''; t = 0; const w = W = c.world(); who = kind; prac = !!practice; got = tries = place = 0; perfect = false; shot = ''; cake = ''; gone(crew); if (crewTag) crewTag.hidden = true; show(true); document.body.classList.add('inparty'); const N = crowd(who, 3); await c.need([who, ...N]); if (c.world() !== w || st !== 'wait') return;
    L = N.map((k, i) => { const a = c.addAnimal(k, ...at([-1.9, 1.9, 2.6][i], [.9, .9, -.4][i]), { look: { h: 'party', hc: i, n: i % 2 ? 'tie' : 'scarf', nc: i } }); a.a = 0; return a; }); B = c.addAnimal(who, ...at(4.2, -7), {}); B.m.visible = false; bub = c.bubble(''); bub.classList.add('talk', 'pbub'); if (hypot(hero.x - X, hero.z - Z) < 1.2) hero.z = Z + 1.5; c.save(); toCake();
  }
  // 말풍선은 위쪽 안내 글 아래에 둔다
  const under = () => { const m = $('msg'); return innerHeight > innerWidth && innerHeight > 680 && !m.classList.contains('off') ? m.offsetTop + m.offsetHeight + 6 : 14; };
  const keep = (d, x, y, z) => { const k = d.offsetWidth / 2 + 8, p = project(x, y, z); d.style.transform = `translate(${clamp(p[0], k, innerWidth - k).toFixed(1)}px,${max(d.offsetHeight + under(), p[1]).toFixed(1)}px) translate(-50%,-100%)`; };
  // 잔치에 온 친구가 마을에 또 있으면 안 되니까, 그동안 멀리 보내 두었다가 돌려놓는다
  let sent = []; const send0 = kinds => { for (const q of c.homeA()) if (q.x < 400 && (kinds.includes(q.kind) || st !== 'off' && hypot(q.x - X, q.z - Z) < 12)) { sent.push([q, q.x, q.z]); q.x = q.tx = 900; q.z = q.tz = 900; } }, recall = () => { for (const [q, x, z] of sent) { q.x = q.tx = x; q.z = q.tz = z; q.said = true; } sent = []; };
  const temp = o => { W.add(o); add.push(o); return o; };
  const free = () => { hero.y = hero.up = hero.stroll = 0; hero.go = hero.seat = null; hero.face1 = undefined; };
  function clean() { for (const o of add) o.removeFromParent(); add = []; for (const g of own) g.dispose(); own = []; if (dark) { dark.mesh.removeFromParent(); dark.mesh.geometry.dispose(); dark.mesh.material.dispose(); dark = null; } }
  function leave() { ui(''); clean(); gone(L); if (B) gone([B]); B = null; bub?.remove(); bub = null; $('clap').hidden = true; document.body.classList.remove('inparty', 'inshow'); st = 'off'; free(); recall(); hero.x = X + .3; hero.z = Z + 2.9; hero.a = 0; music(-1); c.tune(); if (due()) { K.clear(); wait(); } show(fest.visible); }
  function ui(html, cls = '') { box?.remove(); box = null; document.body.dataset.party = cls; if (!html) return; box = document.createElement('div'); box.id = 'party'; box.className = cls; box.innerHTML = `<button class="round" data-p="x" aria-label="${tr('그만하기')}">${icon('x')}</button>` + (html === true ? '' : html); box.onclick = e => { const b = e.target.closest('[data-p],[data-f],[data-t]'); if (b) press(b); }; document.body.append(box); panT = 0; }
  function press(b) {
    const { p, f, t: q } = b.dataset; if (p === 'x') { sfx.pop(); return modal(`<h2>${tr('잔치를 그만할까요?')}</h2><div class="row"><button class="btn soft" data-k="x">${tr('그만하기')}</button><button class="btn" data-k="stay">${tr('계속 놀기')}</button></div>`, k => { if (k === 'x') leave(); }); }
    if (f !== undefined) { sfx.pop(); fl = +f; base(); jumpCake(); return mark(); } if (q !== undefined) { sfx.pop(); brush = +q; return mark(); }
    if (p === 'undo') { const m = tops.pop(); if (m) { m.m.removeFromParent(); sfx.no(); mark(); } } if (p === 'ok') { if (tops.length < 5) { sfx.no(); return hint(tr('토핑을 다섯 개는 올려 주세요!'), 2.4); } toHush(); } if (p === 'boo') boo();
  }

  /* ---------- 움직이기 ---------- */
  // [x, z, 볼 곳, 빠르기]. 상을 가로지르게 되면 옆으로 돌아간다
  function send(q, x, z, a = 0, v = 5) { const [gx, gz] = at(x, z), side = (q.x - X || x || 1) > 0 ? 1 : -1, zs = q.z - Z, cross = zs * z < 0 && abs(x + q.x - X) < 4 || abs(zs) < .9 && abs(q.x - X) < 2; q.go = [...cross ? [[X + side * 2.45, q.z], [X + side * 2.45, gz]] : [], [gx, gz]]; q.face1 = a; q.v = v; }
  function move(q, dt) {
    const me = q === hero, g = q.go?.[0]; if (g) { const dx = g[0] - q.x, dz = g[1] - q.z, d = hypot(dx, dz); if (d < .06) { q.go.shift(); if (!q.go.length) q.go = null; } else { const m = min(d, q.v * dt); q.x += dx / d * m; q.z += dz / d * m; turn(q, atan2(dx, dz), dt * 11); } q.moving = true; if (me) hero.sp = min(9, q.v); } else { q.moving = false; if (me) hero.sp = 0; if (q.face1 !== undefined) turn(q, q.face1, dt * 9); }
    const y = q.up || 0; q.y = abs((q.y || 0) - y) < .004 ? y : mix(q.y || 0, y, min(1, dt * 11)); if (!me) { q.tilt = mix(q.tilt || 0, q.lean || 0, min(1, dt * 9)); c.drawAnimal(q, dt); }
  }
  const all = () => [hero, ...L], say = (s, n = 3) => { bub.textContent = s; bub.say = n; }, party = (n = 20) => { for (const x of [-2, 0, 2]) burst(X + x, 2.6, Z - .4, n, ['star', 'heart', 'flower'][(x + 2) / 2], RAIN, 4.4, .19); };

  /* ---------- 하나: 케이크 꾸미기 ---------- */
  function base() { let m = K.children.find(o => o.userData.base); if (!m) { m = new THREE.Mesh(baseGeo(fl), MAT.food); m.userData.base = 1; m.castShadow = true; K.add(m); } m.geometry = baseGeo(fl); }
  const jumpCake = () => { K.userData.t = .35; };
  function toCake() {
    st = 'cake'; t = 0; idle = 0; K.clear(); K.scale.setScalar(1); tops = []; cr = 0; K.rotation.y = 0; fl = Math.random() * FLAV.length | 0; brush = 0; wish = FAV[who].map((k, i) => [TOPK.indexOf(k), NEED[i], 0]); base(); send(hero, 0, -1.3, 0); hero.up = .36; L.forEach((a, i) => send(a, [-1.45, 1.45, 2.4][i], [-1.15, -1.15, -.7][i], [.7, -.7, -1][i])); music(['candy', 'bounce', 'susan'][S.party.n % 3], true);
    ui(`<div class="ptk"><p class="pw">${tr('생일 친구가 좋아하는 토핑')} ${wish.map((q, i) => `<span data-w="${i}"><img alt="" src="${c.thumb('tp', TOPK[q[0]])}"><em></em></span>`).join('')}</p><div class="fl">${FLAV.map((q, i) => `<button data-f="${i}" aria-label="${tr(q[0])}" style="--a:${q[1]};--b:${q[3]}"></button>`).join('')}</div><div class="tp">${TOPK.map((k, i) => `<button data-t="${i}"><img alt="" src="${c.thumb('tp', k)}"></button>`).join('')}</div><div class="row"><button class="btn soft" data-p="undo">${tr('되돌리기')}</button><button class="btn" data-p="ok">${tr('다 됐어요!')}</button></div></div>`, 'cake'); mark(); hint(tr('케이크를 톡톡! 토핑을 올려요. 옆을 밀면 빙글 돌아요.'), 5);
  }
  function mark() { if (!box) return; for (const b of box.querySelectorAll('[data-f]')) b.classList.toggle('on', +b.dataset.f === fl); for (const b of box.querySelectorAll('[data-t]')) b.classList.toggle('on', +b.dataset.t === brush); wish.forEach((q, i) => { q[2] = tops.filter(m => m.q[0] === q[0]).length; const e = box.querySelector(`[data-w="${i}"]`); if (!e) return; const ok = q[2] >= q[1]; if (ok && !e.classList.contains('ok')) { sfx.friend(5); burst(X, 1.9, Z, 10, 'heart', PINK, 3, .16); } e.classList.toggle('ok', ok); e.lastChild.innerHTML = ok ? icon('heart') : `${q[2]}/${q[1]}`; }); box.querySelector('[data-p=ok]').classList.toggle('dim', tops.length < 5); }
  function aim(e) { const { origin: o, direction: d } = c.ray(e), k = cos(-K.rotation.y), s = sin(-K.rotation.y), r = (x, z) => [x * k + z * s, z * k - x * s], [a, b] = r(o.x - X, o.z - Z), [u, w] = r(d.x, d.z); return spotOf([a, o.y - CAKEY, b], [u, d.y, w]); }
  const M4 = new THREE.Matrix4(), V3 = new THREE.Vector3(); function dab(q) {
    if (tops.length >= FULL) { hint(tr('케이크가 꽉 찼어요!'), 2); return; } const m = new THREE.Mesh(topGeo(TOPK[brush]), MAT.food); m.castShadow = true; topAt(...q, M4); M4.decompose(m.position, m.quaternion, m.scale); m.scale.setScalar(.01); K.add(m); tops.push({ m, q: [brush, ...q], t: 0 }); sfx.note([72, 74, 76, 79, 81, 84, 86, 88][tops.length % 8], .16); V3.copy(m.position).applyMatrix4(K.matrixWorld); burst(V3.x, V3.y, V3.z, 2, 'star', RAIN, 1.2, .07); hero.throwT = .5; idle = 0; last.p = V3.clone(); mark();
  }

  /* ---------- 둘: 숨었다가 짠! ---------- */
  const NEAR = .74; let way = 0, stopT = 0, goT = 0, disc = null, slip = 0, fails = 0;
  const PATH = [[4.8, -8.4], [1.7, -6.3], [0, -4.6], [0, -2.3]], LEN = PATH.map((p, i) => i ? hypot(p[0] - PATH[i - 1][0], p[1] - PATH[i - 1][1]) : 0), SUM = LEN.reduce((a, b) => a + b), RING = SUM - 1.05, along = s => { for (let i = 1; i < PATH.length; i++) { if (s <= LEN[i] || i === PATH.length - 1) { const k = clamp(s / LEN[i], 0, 1); return [mix(PATH[i - 1][0], PATH[i][0], k), mix(PATH[i - 1][1], PATH[i][1], k)]; } s -= LEN[i]; } };
  function toHush() {
    cake = pack(fl, tops.map(q => q.q)); st = 'hush'; ph = 'in'; t = 0; sfx.win(); burst(X, 2, Z, 24, 'star', RAIN, 4, .18); hero.cheer = 1; way = 0; goT = 1; stopT = 0; slip = 0; fails = 0; tapT = 0; K.rotation.y = 0; K.clear(); const g = cakeGeo(cake), m = new THREE.Mesh(g, MAT.food); m.castShadow = true; m.userData.done = 1; K.add(m); K.userData.g?.dispose(); K.userData.g = g;
    ui(`<button class="btn boo" data-p="boo">${tr('짠!')}</button>`, 'hush'); hint(tr('쉿! 저기 와요. 모두 숨어요!'), 3); send(hero, 0, 1.35, PI, 7); L.forEach((a, i) => send(a, [-1.15, 1.15, 2.15][i], [1.35, 1.35, .95][i], PI, 7)); music(-1); disc = temp(new THREE.Mesh(new THREE.RingGeometry(.74, 1, 44), new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: .9, depthWrite: false }))); own.push(disc.geometry, disc.material); disc.rotation.x = -PI / 2; const [x, z] = along(RING); disc.position.set(X + x, .06, Z + z);
  }
  const duck = on => { for (const q of L) { q.up = on ? -.34 : 0; q.lean = on ? .3 : 0; } hero.up = on ? -.3 : 0; };
  function boo() {
    if (st !== 'hush' || ph !== 'come' || slip > 0) return; const d = abs(way - RING); if (d < NEAR + fails * .15) { perfect = !fails; return toPop(); }
    fails++; slip = 1.5; duck(false); all().forEach(q => q === hero ? 0 : jump(q)); sfx.no(); say(tr('응? 누구 있어요?'), 1.7); jump(B); hint(tr('조금만 더 기다려요! 노란 동그라미에 왔을 때 눌러요.'), 3.4);
  }
  function stepHush(dt) {
    if (ph === 'in') { if (all().every(q => !q.go) || t > 4) { ph = 'come'; t = 0; duck(true); B.m.visible = true; [B.x, B.z] = at(...PATH[0]); } return; }
    disc.scale.setScalar(1 + sin(T * 6) * .07); const near = abs(way - RING) < NEAR; disc.material.color.set(near ? '#7be06a' : '#ffd24a'); box?.querySelector('.boo')?.classList.toggle('now', near); if (slip > 0) { slip -= dt; B.moving = false; if (slip < .9) { duck(true); way = max(0, way - dt * 1.6); } const [x, z] = at(...along(way)); B.x = x; B.z = z; B.face1 = 0; return; }
    if (goT > 0) { goT -= dt; way += dt * (1.55 + S.party.n % 3 * .12); const [x, z] = at(...along(way)), dx = x - B.x, dz = z - B.z; if (hypot(dx, dz) > .001) turn(B, atan2(dx, dz), dt * 9); B.x = x; B.z = z; B.moving = true; if (Math.random() < dt * 7) sfx.soft(70 + Math.random() * 3 | 0, .05); if (goT <= 0) stopT = rnd(.35, .8); } else { B.moving = false; stopT -= dt; turn(B, sin(T * 3.4) * .7, dt * 6); if (stopT <= 0) goT = rnd(.6, 1.25); }
    if (way >= SUM - .02) { say(tr('어? 이게 다 뭐예요?'), 2); perfect = false; toPop(); }
  }
  function toPop() { st = 'pop'; t = 0; disc.visible = false; duck(false); ui(true); for (const q of L) jump(q); jump(B); hero.cheer = 2.4; hero.face1 = PI; sfx.cheer(); setTimeout(() => st === 'pop' && sfx.win(), 260); party(26); B.go = null; B.face1 = 0; hint(perfect ? tr('짠! 깜짝 놀래기 대성공!') : tr('짠! 생일 축하해!'), 2.8); say(tr('우아! 내 생일을 기억했군요!'), 3); }

  /* ---------- 셋: 노래와 촛불 ---------- */
  function toSing() {
    st = 'sing'; ph = 'song'; t = 0; idle = 0; perch(); send(hero, -1.32, -.95, .35); L.forEach((a, i) => send(a, [1.35, 2.35, -2.35][i], [-.95, -.55, -.55][i], [-.35, -.6, .6][i])); music('birthday', true); hint(tr('다 같이 노래해요! 화면을 톡톡 치면 박수를 쳐요.'), 4);
    dark = darkness({ g: W }, '#4a3f86'); dark.k = 0; flames = [0, 1, 2, 3, 4].map(i => { const a = PI * (.12 + i * .19), g = temp(new THREE.Group()), s = new THREE.Mesh(candleGeo(i), MAT.food), mt = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }), f = new THREE.Mesh(flameGeo(), mt); own.push(mt); s.castShadow = true; g.position.set(X + cos(a) * .29, CAKEY + .8, Z + sin(a) * .2 + .04); f.position.y = .285; f.renderOrder = 950; g.add(s, f); g.visible = false; return { g, f, on: 0, hp: 1, k: 0 }; });
  }
  const perch = () => { const m = temp(new THREE.Mesh(boxGeo(2), MAT.soft)); m.castShadow = true; m.position.set(X, 0, Z - 1.34); m.scale.setScalar(1.72); B.up = 1; if (hypot(B.x - X, B.z - Z + 1.34) > .2) send(B, 0, -1.34, 0); };
  function blow() { ph = 'blow'; t = 0; idle = 0; last = null; music('lull', true); hint(tr('후~ 촛불을 손가락으로 쓱 쓸어서 꺼요!'), 5); say(tr('소원을 빌었어요!'), 2.6); }
  const lit = () => flames.filter(q => q.on), px = q => project(q.g.position.x, q.g.position.y + .36, q.g.position.z);
  function puff(q) { q.on = 0; sfx.puff(); const p = q.g.position; for (let i = 0; i < 3; i++) burst(p.x, p.y + .4, p.z, 1, 'puff', ['#e9e6f5', '#cfc9e6'], .5, .1); idle = 0; if (!lit().length) { if (!q.again && flames.every(q => !q.again)) { ph = 'trick'; t = 0; q.again = 1; } else { ph = 'out'; t = 0; sfx.cheer(); hero.cheer = 2; party(18); for (const a of [B, ...L]) jump(a); hint(tr('와! 촛불을 다 껐어요!'), 2.4); music('joy', true); } } }
  function wind(x, y, u, v) { const d = hypot(u - x, v - y); for (const q of lit()) { const p = px(q), k = d ? clamp(((p[0] - x) * (u - x) + (p[1] - y) * (v - y)) / d / d, 0, 1) : 0, e = hypot(x + (u - x) * k - p[0], y + (v - y) * k - p[1]), R = max(30, innerHeight * .045); if (e < R) { q.k = sign(u - x || 1); if ((q.hp -= d ? min(1, d / 26) : .6) <= 0) puff(q); } } }
  const sign = v => v < 0 ? -1 : 1;
  function stepSing(dt) {
    const want = ph === 'out' ? 0 : t > .8 || ph !== 'song' ? .82 : 0; dark.k = mix(dark.k, want, min(1, dt * 2.4)); dark.mesh.visible = dark.k > .02; flames.forEach((q, i) => { if (ph === 'song' && !q.g.visible && t > .9 + i * .28) { q.g.visible = true; q.on = 1; sfx.note(76 + i * 2, .2); burst(q.g.position.x, q.g.position.y + .4, q.g.position.z, 3, 'star', ['#ffd24a', '#fff3b8'], 1.2, .08); } q.k *= 1 - min(1, dt * 5); const s = q.on ? 1 + sin(T * 17 + i * 2.1) * .1 : 0; q.f.scale.set(q.f.scale.x + (s - q.f.scale.x) * min(1, dt * 16), max(.001, s * (1.15 + sin(T * 23 + i) * .12)), max(.001, s)); q.f.rotation.z = -q.k * .8 + sin(T * 9 + i) * .08; });
    const n = lit().length; dark.light([{ x: X, y: 1.75, z: Z, r: n ? 1.7 + n * .24 + sin(T * 11) * .04 : .01, k: 1 }], c.cam); if (ph === 'song') { for (const a of [...L, B]) { if (!a.go) a.lean = 0; a.face1 = (a.face1 || 0); } if (Math.random() < dt * 3) burst(X + rnd(-2, 2), 2.3, Z - .8, 1, 'star', RAIN, .9, .13); L.concat(B).forEach((a, i) => { if (!a.go && !a.hop && Math.random() < dt * .9) { a.vh = 2.6; a.hop = .01; } }); if (t > 11.6) blow(); }
    else if (ph === 'blow') { if ((idle += dt) > 9) { idle = 5; const q = lit()[0]; if (q) { jump(B); puff(q); } } } else if (ph === 'trick') { if (t > 1) { for (const q of flames.filter((q, i) => i % 2 === 0)) { q.on = 1; q.hp = 1; } sfx.bloom(); ph = 'blow'; t = 0; hint(tr('앗, 요술 초예요! 다시 켜졌어요. 한 번 더!'), 3.4); jump(B); } } else if (t > 2.2) toGift();
  }

  /* ---------- 넷: 그림자를 보고 선물 맞히기 ---------- */
  let gifts = [], want = 0, gt = 0;
  function toGift() {
    clean(); flames = []; st = 'gift'; ph = 'pick'; t = 0; idle = 0; const Q = shuffle(GIFTS).slice(0, 3); want = Math.random() * 3 | 0; gifts = Q.map((k, i) => { const m = decoMesh(k), g = temp(new THREE.Group()), s = new THREE.Box3().setFromObject(m), b = s.getBoundingSphere(new THREE.Sphere()), e = .46 / b.radius, o = new THREE.Mesh(boxGeo(i), MAT.food); o.castShadow = true; o.position.set(X + (i - 1) * 1.12, 0, Z + 1.95); temp(o); m.scale.setScalar(e); m.position.copy(b.center).multiplyScalar(-e); g.add(m); g.position.set(X + (i - 1) * 1.12, .3, Z + 1.95); return { k, g, o, i, on: 1, sh: 0 }; });
    bub.say = 0; bub.innerHTML = `<img class="sil" alt="" src="${c.thumb('d', gifts[want].k)}">`; bub.sil = 1; hint(tr('무엇을 받고 싶을까요? 그림자와 똑같은 선물을 눌러요!'), 5); hero.face1 = .5; perch(); music('rag', true);
  }
  function choose(i) {
    const q = gifts[i]; if (ph !== 'pick' || !q?.on || t < .6) return; idle = 0; if (i !== want) { tries++; q.on = 0; q.sh = .6; sfx.no(); jump(q === gifts[0] ? L[0] : B); const h = bub.innerHTML; bub.sil = 0; say(tr('음… 그림자가 조금 달라요.'), 1.6); setTimeout(() => { if (st === 'gift' && ph === 'pick' && bub) { bub.innerHTML = h; bub.sil = 1; } }, 1650); return; }
    ph = 'got'; t = 0; bub.sil = 0; sfx.win(); say(tr('딱 갖고 싶던 거예요! 고마워요!'), 3); hero.cheer = 2; jump(B); burst(q.g.position.x, 1.2, q.g.position.z, 22, 'heart', PINK, 4, .19); hint(tr(tries ? '선물을 찾았어요!' : '한 번에 맞혔어요! 최고예요!'), 2.6);
  }
  function stepGift(dt) {
    for (const q of gifts) { q.sh = max(0, q.sh - dt); const p = q.g.position, y = q.on ? .98 + sin(T * 2.2 + q.i * 2) * .05 : .28; if (ph === 'got' && q.i === want) { const k = min(1, dt * 4); p.x += (X + .62 - p.x) * k; p.y += (1.75 - p.y) * k; p.z += (Z - .75 - p.z) * k; q.g.rotation.y += dt * 4; } else { p.y += (y - p.y) * min(1, dt * 6); q.g.rotation.y = sin(T * .9 + q.i) * .8; q.g.scale.setScalar(max(.01, q.g.scale.x + ((q.on && ph === 'pick' ? 1 : .01) - q.g.scale.x) * min(1, dt * 7))); } q.o.rotation.z = q.sh ? sin(T * 40) * .08 : 0; }
    if (ph === 'pick' && (idle += dt) > 12) { idle = 6; gifts[want].sh = .8; jump(B); } if (ph === 'got' && t > 2.8) toGame();
  }

  /* ---------- 다섯: 잔치 놀이 ---------- */
  function toGame() { clean(); gifts = []; t = 0; got = 0; B.up = 0; (prac ? Math.random() < .5 : S.party.n % 2) ? toSeats() : toGourd(); }
  // 박 터뜨리기
  let G = null, bags = [], candy = null, sw = 0, sv = 0, hp = 0, ban = null, op = 0, thr = [];
  const HP = 13, gAt = () => [X + sin(sw) * 1.36, ARCH - .28 - cos(sw) * 1.36, Z - 1.75], O = new THREE.Object3D();
  function toGourd() {
    st = 'game'; ph = 'gourd'; hp = HP; sw = .5; sv = 0; op = 0; bags = []; idle = 0; send(hero, -.75, 2.5, PI); send(B, .75, 2.5, PI); L.forEach((a, i) => send(a, [-1.7, 1.75, 0][i], [1.95, 1.95, 3.2][i], PI)); thr = [B, ...L].map(() => rnd(1, 2.5)); music('cancan', true); hint(tr('박을 겨누고 톡톡! 콩주머니를 던져서 터뜨려요!'), 4.4); $('clap').hidden = false; document.body.classList.add('inshow');
    G = temp(new THREE.Group()); G.position.set(X, ARCH - .28, Z - 1.75); const rope = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .72, 6), new THREE.MeshLambertMaterial({ color: '#ffffff' })); own.push(rope.geometry, rope.material); rope.position.y = -.36; G.add(rope); G.H = [1, -1].map(s => { const h = new THREE.Mesh(halfGeo(s), MAT.soft); h.castShadow = true; h.position.y = -.7; G.add(h); return h; });
    { const cv = document.createElement('canvas'); cv.width = 768; cv.height = 192; const g = cv.getContext('2d'); g.fillStyle = '#ff6f91'; g.beginPath(); g.roundRect ? g.roundRect(0, 0, 768, 192, 40) : g.rect(0, 0, 768, 192); g.fill(); g.lineWidth = 10; g.strokeStyle = '#fff3b8'; g.beginPath(); g.roundRect ? g.roundRect(14, 14, 740, 164, 30) : g.rect(14, 14, 740, 164); g.stroke(); let f = 112; const s = tr('생일 축하해!'); do g.font = `${f}px ${getComputedStyle(document.body).fontFamily}`; while (g.measureText(s).width > 660 && (f -= 4) > 30); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 384, 100); const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map: x, transparent: true, side: THREE.DoubleSide }); ban = temp(new THREE.Mesh(new THREE.PlaneGeometry(2.7, .675), m)); own.push(x, m, ban.geometry); ban.visible = false; }
    const pool = [0, 1, 2].map(i => { const m = new THREE.InstancedMesh(candyGeo(i), new THREE.MeshLambertMaterial({ vertexColors: true }), 10); own.push(m.material, m); m.frustumCulled = false; m.castShadow = true; for (let k = 0; k < 10; k++) { m.setColorAt(k, new THREE.Color(RAIN[(k + i * 2) % 6])); O.scale.setScalar(0); O.updateMatrix(); m.setMatrixAt(k, O.matrix); } m.visible = false; return temp(m); }); candy = { pool, L: [] };
  }
  function toss(q, x, y, z) { if (bags.length > 7) return; const m = temp(new THREE.Mesh(bagGeo(), MAT.food)); m.castShadow = true; bags.push({ m, t: 0, a: [q.x + .3, 1.3 + (q.y || 0), q.z], b: [x, y, z], mine: q === hero }); if (q === hero) { hero.throwT = 1; sfx.throw(); } else { q.vh = 2.4; q.hop = .01; } }
  function smack(q) {
    const [x, y, z] = gAt(), hit = ph === 'gourd' && hypot(q.b[0] - x, q.b[1] - y) < .95; q.done = 1; q.v = [rnd(-1.5, 1.5), 2, rnd(1.5, 3)]; q.life = .9; if (!hit) return; hp -= q.mine ? 1 : .5; sv += (q.b[0] < x ? 1 : -1) * rnd(.5, 1.1); G.k = .3; sfx.hit(); burst(q.b[0], q.b[1], z + .5, q.mine ? 7 : 3, 'star', RAIN, 3, .14);
    if (hp <= 0) { ph = 'open'; t = 0; sfx.crash(); setTimeout(() => st === 'game' && sfx.win(), 200); hero.cheer = 3; for (const a of [B, ...L]) jump(a); burst(x, y, z + .3, 60, 'star', RAIN, 6, .22); burst(x, y, z + .3, 24, 'heart', PINK, 5, .2); ban.visible = true; ban.scale.x = .01; $('clap').hidden = true; document.body.classList.remove('inshow'); candy.L = Array.from({ length: 27 }, (_, i) => ({ i, x: x + rnd(-.4, .4), y: y + rnd(-.3, .3), z: z + .2, vx: rnd(-1.6, 1.6), vy: rnd(1, 4.5), vz: rnd(.8, 5.2), a: rnd(TAU), on: 1 })); for (const m of candy.pool) m.visible = true; }
  }
  function grab(x, y) { let n = 0; for (const q of candy.L) if (q.on && q.y < 1.4) { const p = project(q.x, q.y, q.z); if (hypot(p[0] - x, p[1] - y) < max(34, innerHeight * .05)) { q.on = 0; q.fly = 0; n++; got++; idle = 0; burst(q.x, q.y + .1, q.z, 4, 'star', RAIN, 2, .1); } } if (n) { sfx.coin(); box && (box.querySelector('.cnt2').textContent = got); } }
  function stepGourd(dt) {
    sv += (-5.2 * sin(sw) - sv * .12) * dt; sw += sv * dt; if (ph === 'gourd' && abs(sw) < .05 && abs(sv) < .9) sv = 1 * (sv < 0 ? -1 : 1); sw = clamp(sw, -.62, .62); G.rotation.z = sw; G.k = max(0, (G.k || 0) - dt); const w = 1 + sin(G.k * 40) * G.k * .35; G.H.forEach((h, i) => { h.scale.set(w, 2 - w, w); if (ph !== 'gourd') { op = min(1, op + dt * 1.5); h.rotation.z = (i ? -1 : 1) * op * (2 - op) * 1.05; } });
    if (ph === 'gourd') { [B, ...L].forEach((a, i) => { if (!a.go && (thr[i] -= dt) < 0) { thr[i] = rnd(1.6, 3.2); const [x, y, z] = gAt(), miss = Math.random() < .35; toss(a, x + (miss ? pick([-1.3, 1.3]) : rnd(-.3, .3)), y + rnd(-.3, .3), z); } }); $('clap').lastChild.firstChild.style.width = min(100, (1 - hp / HP) * 100) + '%'; } else { ban.scale.x += (1 - ban.scale.x) * min(1, dt * 6); ban.position.set(X, mix(ban.position.y || 3, 2.62, min(1, dt * 5)) + sin(T * 2) * .003, Z - .92); ban.rotation.z = sin(T * 2.2) * .03; }
    bags = bags.filter(q => { q.t += dt; const m = q.m; if (!q.done) { const k = min(1, q.t / .42); m.position.set(mix(q.a[0], q.b[0], k), mix(q.a[1], q.b[1], k) + sin(k * PI) * .7, mix(q.a[2], q.b[2], k)); m.rotation.set(q.t * 9, q.t * 7, 0); if (k >= 1) smack(q); return true; } q.v[1] -= 13 * dt; m.position.x += q.v[0] * dt; m.position.y = max(.1, m.position.y + q.v[1] * dt); m.position.z += q.v[2] * dt; if ((q.life -= dt) > 0) return true; m.removeFromParent(); return false; });
    if (ph === 'open' && t > 1.5) { ph = 'candy'; t = 0; idle = 0; ui(`<p class="cnt3">${icon('snack')}<b class="cnt2">0</b></p>`, 'candy'); hint(tr('사탕을 쓱쓱 주워요!'), 3); send(hero, -.6, 2.9, 0); send(B, .6, 2.9, 0); }
    if (ph === 'open' || ph === 'candy') { for (const q of candy.L) { if (!q.on) { q.fly = min(1, q.fly + dt * 3); q.x += (hero.x - q.x) * min(1, dt * 10); q.z += (hero.z - q.z) * min(1, dt * 10); q.y += (1.2 - q.y) * min(1, dt * 10); } else if (q.y > .14 || q.vy > 0) { q.vy -= 12 * dt; q.x = clamp(q.x + q.vx * dt, X - 1.9, X + 1.9); q.y += q.vy * dt; q.z = min(Z + 3.9, q.z + q.vz * dt); q.a += dt * 5; if (q.y < .14) { q.y = .14; q.vy *= -.36; q.vx *= .5; q.vz *= .45; if (q.vy < .8) q.vy = 0; else sfx.soft(80 + Math.random() * 8 | 0, .03); if (abs(q.z - Z) < .75 && abs(q.x - X) < 1.75) q.vz = 2.4, q.vy = 1.6; } } O.position.set(q.x, q.y, q.z); O.rotation.set(q.vy ? q.a : -.9, q.a, 0); O.scale.setScalar(q.on ? 1.25 : 1.25 * (1 - q.fly)); O.updateMatrix(); candy.pool[q.i % 3].setMatrixAt(q.i / 3 | 0, O.matrix); } for (const m of candy.pool) m.instanceMatrix.needsUpdate = true; }
    if (ph === 'candy') { idle += dt; const n = candy.L.filter(q => q.on).length; if (!n || t > 11 || idle > 6 && t > 6) { ph = 'end'; t = 0; hint(got ? tr('사탕 {0}개를 주웠어요!', got) : tr('친구들과 사탕을 나눠 먹어요!'), 2.4); sfx.cheer(); hero.cheer = 1.6; } } else if (ph === 'end' && t > 1.8) toPhoto();
  }
  // 의자 뺏기
  let seats = [], live = [], spin = 0, stopAt = 0, aimAt = null, round = 0; const CZ = 2.75;
  function toSeats() { st = 'game'; ph = 'ready'; round = 0; live = [hero, ...L]; send(B, -2.1, .95, 1); hint(tr('노래가 멈추면 빈 의자를 얼른 눌러요!'), 4.4); ringUp(); live.forEach((q, i) => { const a = i / live.length * TAU; send(q, sin(a) * 1.85, CZ + cos(a) * 1.85, 0, 6); }); spin = 0; }
  function ringUp() { for (const q of seats) q.m.removeFromParent(); const n = live.length - 1; seats = Array.from({ length: n }, (_, k) => { const a = k / n * TAU + .5, r = n < 2 ? 0 : .42 + n * .12, m = temp(new THREE.Mesh(seat2(k + round), MAT.soft)); m.castShadow = true; m.position.set(X + sin(a) * r, 0, Z + CZ + cos(a) * r); m.rotation.y = a; return { m, x: m.position.x, z: m.position.z, a, who: null }; }); aimAt = null; }
  function sit(q, s) { s.who = q; q.go = null; q.x = s.x; q.z = s.z; q.face1 = s.a; q.up = q === hero ? .02 : .5; q.seat = s; sfx.pop(); burst(s.x, 1, s.z, 6, 'star', RAIN, 2.4, .12); if (q !== hero) jump(q); }
  const run = (q, s, v) => { q.go = [[s.x, s.z]]; q.face1 = s.a; q.v = v; };
  function stepSeats(dt) {
    if (ph === 'ready') { if ((live.every(q => !q.go) && t > 1.6) || t > 4) { ph = 'walk'; t = 0; stopAt = rnd(2.4, 5); music(TUNES[(S.party.n + round * 3 + (Math.random() * 3 | 0)) % TUNES.length], true); for (const q of live) q.go = null; } return; }
    if (ph === 'walk') { const v = min(1, t * 1.5) * (1.15 + round * .2); spin += v * dt; live.forEach((q, i) => { const a = i / live.length * TAU + spin, x = X + sin(a) * 1.85, z = Z + CZ + cos(a) * 1.85; q.x += (x - q.x) * min(1, dt * 9); q.z += (z - q.z) * min(1, dt * 9); q.face1 = undefined; turn(q, a + PI / 2, dt * 9); q.stroll = 1; }); if (Math.random() < dt * 4) burst(X + rnd(-2, 2), 2, Z + CZ, 1, 'star', RAIN, 1, .13); if (t > stopAt) { ph = 'rush'; t = 0; music(-1); sfx.ring?.(); hint(tr('멈췄어요! 의자를 눌러요!'), 2.2); live.forEach(q => { q.stroll = 0; q.w = rnd(1.35, 2) - round * .22; q.go = null; }); } return; }
    if (ph === 'rush') {
      for (const q of live) { if (q.seat || q === hero) continue; if ((q.w -= dt) > 0) continue; const f = seats.filter(s => !s.who).sort((a, b) => hypot(a.x - q.x, a.z - q.z) - hypot(b.x - q.x, b.z - q.z))[0]; if (!f) { q.go = null; continue; } if (hypot(f.x - q.x, f.z - q.z) < .3) sit(q, f); else run(q, f, 3.6); }
      if (!hero.seat && aimAt) { if (aimAt.who) { aimAt = null; hero.go = null; if (seats.some(s => !s.who)) hint(tr('앗, 먼저 앉았어요! 다른 의자로!'), 1.8); } else if (hypot(aimAt.x - hero.x, aimAt.z - hero.z) < .32) sit(hero, aimAt); } if (seats.every(s => s.who)) { ph = 'over'; t = 0; const o = live.find(q => !q.seat); if (o === hero) { place = live.length; hint(tr('아슬아슬했어요! {0}등이에요.', place), 3); sfx.no(); } else { sfx.cheer(); hero.cheer = 1.4; hint(live.length > 2 ? tr('앉았다! 다음은 의자가 하나 줄어요.') : tr('마지막 의자까지! 의자 왕이에요!'), 2.8); if (live.length === 2) { place = 1; sfx.win(); party(24); hero.cheer = 3; } } o.out = 1; } return;
    }
    if (ph === 'over' && t > 2.2) { const o = live.find(q => q.out); o.out = 0; live = live.filter(q => q !== o); for (const q of [...live, o]) { q.seat = null; q.up = 0; } if (place) { got = [0, 12, 9, 7, 5][place]; for (const s of seats) s.m.removeFromParent(); seats = []; return toPhoto(); } send(o, round ? 2.35 : 2.1, round ? 1.7 : .9, -.6); round++; ringUp(); ph = 'ready'; t = .4; live.forEach((q, i) => { const a = i / live.length * TAU + spin; q.go = [[X + sin(a) * 1.85, Z + CZ + cos(a) * 1.85]]; q.v = 6; q.face1 = 0; }); }
  }

  /* ---------- 여섯: 다 같이 찰칵 ---------- */
  function toPhoto() { st = 'photo'; ph = 'pose'; t = 0; ui(true); $('clap').hidden = true; document.body.classList.remove('inshow'); hero.up = 0; send(hero, -.78, 1.35, .12, 6); send(B, .72, 1.4, -.12, 6); L.forEach((a, i) => { a.up = 0; send(a, [-1.72, 1.7, 2.45][i], [.98, 1.02, .2][i], [.25, -.25, -.4][i], 6); }); music('joy', true); hint(tr('다 같이 사진을 찍어요! 하나, 둘, 셋!'), 3); }
  function snapIt() {
    const r = c.renderer, d = r.domElement; r.render(c.scene, c.cam); const cv = document.createElement('canvas'), g = cv.getContext('2d'), p = d.width / innerWidth, a = project(X, 1.15, Z + .9), l = project(X - 2.25, 0, Z + .9), w = min(d.width, (a[0] - l[0]) * 2 * p), h = min(d.height, w * .8), x = clamp(a[0] * p - w / 2, 0, d.width - w), y = clamp(a[1] * p - h * .56, 0, d.height - h); cv.width = 480; cv.height = 384; g.drawImage(d, x, y, w, h, 0, 0, 480, 384); try { shot = cv.toDataURL('image/jpeg', .86); } catch { shot = ''; }
    const f = document.createElement('div'); f.className = 'pflash'; document.body.append(f); setTimeout(() => f.remove(), 700); sfx.click();
  }
  function stepPhoto() { if (ph === 'pose' && t > 2.6 && [hero, B, ...L].every(q => !q.go) || ph === 'pose' && t > 5) { ph = 'cheese'; t = 0; hero.cheer = 1.4; for (const a of [B, ...L]) jump(a); party(10); } else if (ph === 'cheese' && t > .34 && !shot) { snapIt(); shot ||= ' '; } else if (ph === 'cheese' && t > 1.3) { ph = 'card'; done(); } }
  function done() {
    const P = S.party, good = wish.filter(q => q[2] >= q[1]).length, n = (prac ? 3 : 20) + good * (prac ? 1 : 5) + (perfect ? prac ? 1 : 5 : 0) + (tries ? 0 : prac ? 1 : 3) + min(12, got); P.k[who] = cake; let gift = null; if (!prac) { P.n++; P.last = who; P.who = ''; roll(); P.d = dayNo() + TIDY; for (let i = 0; i < 3; i++) { const v = S.love[who] || 0; if (v !== 4 && v !== 13) S.love[who] = v + 1; } const q = DAYPRIZE.find(q => q[1] === P.n); if (q) gift = [q[0], tr(c.prize(q[0]))]; }
    c.addStars(n); c.save(); sfx.win(); modal(`<h2>${tr('{0} 생일잔치', name(who))}</h2>${shot.length > 9 ? `<div class="ppic"><img alt="" src="${shot}"></div>` : ''}<p>${perfect ? tr('깜짝 놀래기까지 대성공! 최고의 생일이래요.') : tr('정말 행복한 생일이래요. 고마워요!')}</p><p class="pay">${icon('star', 'star')}+${n}</p><button class="btn" data-k="x">${tr('좋아요')}</button>`, () => { leave(); if (gift) modal(`<h2>${tr('선물이에요!')}</h2><img alt="" src="${c.thumb('d', gift[0])}"><p>${tr('생일잔치 {0}번! 선물 「{1}」, 꾸미기에서 놓아 보세요.', P.n, gift[1])}</p><button class="btn" data-k="x">${tr('좋아요')}</button>`, () => {}); else hint(prac ? tr('즐거운 연습 잔치였어요!') : tr('다음 생일은 {0}! 생일 달력에서 볼 수 있어요.', name(P.who || who)), 4); });
  }

  /* ---------- 매 순간 ---------- */
  function step(dt, now, open) {
    T = now; clip(); if (hero.throwT > 0 && st !== 'off') hero.throwT = max(0, hero.throwT - dt * 3.6); if (st !== 'off') send0([who, ...L.map(q => q.kind)]); else if (crew.length) send0(crew.map(q => q.kind)); if (st === 'off') { for (const a of crew) { if ((a.wait -= dt) < 0) { a.wait = rnd(3, 6); jump(a); } if (hypot(a.x - hero.x, a.z - hero.z) < 5) turn(a, atan2(hero.x - a.x, hero.z - a.z), dt * 5); a.moving = false; c.drawAnimal(a, dt); } if (crewTag) c.putTag(crewTag, crew[0]?.x || 0, 1.95, crew[0]?.z || 0, open && crew.length && !c.busy() && hypot(hero.x - X, hero.z - Z) < 8); if (open && !c.busy() && told !== dayNo() && T > 6 && due() && c.calm() && c.far < .5) { told = dayNo(); hint(tr('오늘은 {0} 생일! 깜짝 잔치를 준비해요.', name(S.party.who)), 5); } return; }
    if (!open && !$('modal').hidden && ph !== 'card') return; t += dt; if (st === 'wait') return; for (const q of [hero, ...L]) { if (q.stroll) { q.moving = true; if (q === hero) hero.sp = 4; else c.drawAnimal(q, dt); } else move(q, dt); } if (B.m.visible) { if (st === 'hush') { c.drawAnimal(B, dt); } else move(B, dt); }
    if (st === 'cake') { const u = K.userData; u.t = max(0, (u.t || 0) - dt); const k = 1 + sin(u.t * 26) * u.t * .16; K.scale.set(k, 2 - k, k); K.rotation.y += (cr - K.rotation.y) * min(1, dt * 14); for (const q of tops) if (q.t < 1) { q.t = min(1, q.t + dt * 4.5); q.m.scale.setScalar(max(.01, q.t < .7 ? q.t / .7 * 1.25 : mix(1.25, 1, (q.t - .7) / .3))); } if ((idle += dt) > 8 && tops.length < 5) { idle = 0; hint(tr('아래에서 토핑을 고르고 케이크를 눌러요!'), 3.4); } }
    else if (st === 'hush') stepHush(dt); else if (st === 'pop') { if (t > 3) toSing(); } else if (st === 'sing') stepSing(dt); else if (st === 'gift') stepGift(dt); else if (st === 'game') G && /gourd|open|candy|end/.test(ph) ? stepGourd(dt) : stepSeats(dt); else if (st === 'photo') stepPhoto();
    if (bub && B) { bub.say = max(0, (bub.say || 0) - dt); c.putTag(bub, B.x, 1.98 + (B.y || 0) + B.hop, B.z, bub.say > 0 || !!bub.sil && ph === 'pick'); if (!bub.hidden) keep(bub, B.x, 1.98 + (B.y || 0), B.z); }
  }
  // 손가락: 누르기와 끌기
  function tap(e) {
    if (st === 'off') return false; const x = e?.clientX ?? innerWidth / 2, y = e?.clientY ?? innerHeight / 2; last = { x, y }; if (st === 'cake') { if (!e) { dab([1, Math.random() * 120 | 0, 18]); return true; } const q = aim(e); last.on = !!q; if (q) dab(q); } else if (st === 'hush') boo(); else if (st === 'sing') { if (ph === 'song') { sfx.click(); hero.cheer = .5; burst(X + rnd(-1.6, 1.6), 2.2, Z - .6, 3, 'heart', PINK, 1.8, .14); } else if (ph === 'blow') e ? wind(x, y, x, y) : lit()[0] && puff(lit()[0]); }
    else if (st === 'gift') { let b = -1, d = 1e9; if (!e) b = want; else gifts.forEach((q, i) => { const p = project(q.g.position.x, .8, q.g.position.z), k = hypot((p[0] - x), (p[1] - y) * .7); if (k < d) { d = k; b = i; } }); if (!e || d < max(60, innerWidth * .15)) choose(b); }
    else if (st === 'game') { if (ph === 'gourd') { const g = gAt(); if (!e) toss(hero, g[0], g[1], g[2]); else { const { origin: o, direction: d } = c.ray(e), k = (g[2] - o.z) / d.z; toss(hero, o.x + d.x * k, clamp(o.y + d.y * k, .4, 4.6), g[2]); } } else if (ph === 'candy' || ph === 'open') e && ph === 'candy' ? grab(x, y) : 0; else if (ph === 'walk') { hero.cheer = .4; hint(tr('아직 노래가 나와요! 멈추면 눌러요.'), 1.8); } else if (ph === 'rush' && !hero.seat) { let b = null, d = 1e9; for (const s of seats) if (!s.who) { const p = project(s.x, .45, s.z), k = e ? hypot(p[0] - x, p[1] - y) : hypot(s.x - hero.x, s.z - hero.z); if (k < d) { d = k; b = s; } } if (b) { aimAt = b; run(hero, b, 7); sfx.pop(); } } }
    return true;
  }
  function rub(e) {
    if (st === 'off' || !last) return; const x = e.clientX, y = e.clientY; if (st === 'cake') { if (!last.on) { cr += (x - last.x) * .012; last.x = x; return; } const q = aim(e); if (!q) return; topAt(...q, M4); V3.setFromMatrixPosition(M4).applyMatrix4(K.matrixWorld); if (last.p && V3.distanceTo(last.p) < .2) return; dab(q); } else if (st === 'sing' && ph === 'blow') { wind(last.x, last.y, x, y); last = { x, y }; } else if (st === 'game' && ph === 'candy') { grab(x, y); last = { x, y }; }
  }
  /* ---------- 카메라 ---------- */
  function view(l, e, tall, asp) {
    if (st === 'off') return false; const W = innerWidth, H = innerHeight, set = (y, z, w, d, up, x = 0) => { const D = max(d, w / (T17 * asp)); l.set(X + x, y, Z + z); e.set(X + x, y + sin(up) * D, Z + z + cos(up) * D); };
    if (st === 'cake' || st === 'wait') { if (box && --panT < 0) { panT = 20; const k = box.querySelector('.ptk'); pan = k ? tall ? [0, H - k.offsetTop] : [W - k.offsetLeft, 0] : [0, 0]; } const top = tall ? 118 : 76, w = W - pan[0], h = H - pan[1] - top, u = max(1.86 / w, 1.55 / h), D = u * H / 2 / T17, up = .36; l.set(X + pan[0] / 2 * u, 1.2 - (H / 2 - top - h / 2) * u, Z); e.set(l.x, l.y + sin(up) * D, Z + cos(up) * D); return true; }
    if (st === 'hush') set(1, -1.7, 2.4, tall ? 13 : 12, .52); else if (st === 'pop') set(1.3, -1.6, 2.2, tall ? 12 : 10.5, .42); else if (st === 'sing') { const k = ph === 'song' ? 0 : min(1, t); set(mix(1.5, 1.72, k), -.5, ph === 'blow' || ph === 'trick' ? 1.35 : 2.1, ph === 'song' ? 9 : 7, .24); } else if (st === 'gift') set(tall ? 1.4 : 1.5, .2, 1.95, tall ? 10 : 9.6, .3);
    else if (st === 'game') { if (G && /gourd|open/.test(ph)) set(2.25, -.6, 2.15, tall ? 14 : 12.5, .1); else if (G) set(tall ? 1 : .8, 1.1, 2.3, tall ? 14 : 10.5, .5); else set(.75, CZ - .4, 2.55, tall ? 14 : 10.5, .56); } else if (st === 'photo') set(1.2, .7, 2.5, tall ? 12 : 8.2, .15); return true;
  }
  // 카메라와 잔치 마당 사이에 선 나무는 그리지 않는다
  let near0 = 0; function clip() { const m = c.cam, on = st !== 'off' && st !== 'wait' && st !== 'cake', p = m.position; near0 ||= m.near; let n = near0; if (on) { const e = atan2(p.y - 1.2, hypot(p.x - X, p.z - Z)), D = hypot(p.x - X, p.y - 1.2, p.z - Z); n = max(near0, min(D - 10, p.y / sin(e + .32) * .9)); } if (abs(m.near - n) > .02) { m.near = n; m.updateProjectionMatrix(); } }
  function stop() { if (st !== 'off') { ui(''); $('clap').hidden = true; document.body.classList.remove('inparty', 'inshow'); free(); } sent = []; clean(); st = 'off'; if (near0) clip(); L = []; B = null; crew = []; crewTag = null; bub = null; G = null; }
  return {
    start, stop, step, tap, rub, view, go, book, due, near: () => null, get busy() { return st !== 'off'; }, get st() { return st; }, get ph() { return ph; }, get tops() { return tops; }, get who() { return who; }, get B() { return B; }, get L() { return L; }, get gifts() { return gifts; }, get want() { return want; }, get seats() { return seats; }, get got() { return got; }, get lit() { return lit().length; }, get ring() { return abs(way - RING); }, get candy() { return candy?.L; }, press: () => [],
    pose(m) { const b = m.b; if (st === 'off') return; if (hero.seat) sitting(m, .1); else if (st === 'hush' && ph === 'come' && slip < .9) sitting(m, .3); else if (st === 'sing' && ph === 'song') { const k = abs(sin(T * 6.3)) * .35; b.armL?.rotation.set(-1.25, 0, .1 + k); b.armR?.rotation.set(-1.25, 0, -.1 - k); } else if (st === 'cake' && !hero.go) { b.armL?.rotation.set(-1.1, 0, .25); if (!(hero.throwT > 0)) b.armR?.rotation.set(-1.1, 0, -.25); } else if (st === 'photo' && ph !== 'pose') { b.armL?.rotation.set(0, 0, 2.5); b.armR?.rotation.set(0, 0, -2.5); } },
  };
}
