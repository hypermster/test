// 봄 축제 연날리기: 손가락을 따라 나는 연으로 바람에 날리는 리본을 모아 꼬리를 길게 만든다. 친구 연의 꼬리를 톡 치면 리본이 떨어진다
import * as THREE from '../vendor/three.module.min.js';
import { MAT, ANIMALS } from '../models.js';
import { tr } from '../lang.js';
import { music, pace } from '../sound.js';
import { rnd, clamp, mix, pick, shuffle, RAIN } from '../adv/kit.js';
import { layered } from './art.js';
import { seasonNow } from './season.js';
import { festKit, heroFace } from './festkit.js';
import { kiteGeo, myKite, bowGeo, goldGeo, stormGeo, dropGeo, hoopGeo, birdGeo, wingGeo, kiteSign } from './kiteart.js';
const { sin, cos, hypot, atan2, min, max, abs, PI, random, sqrt } = Math, T17 = Math.tan(17 * PI / 180), LONG = 60, TAIL = 60, LOOSE = 60;
export const FIELDS = ['살랑바람 언덕', '솔솔바람 들판', '쌩쌩바람 하늘'];
/* n = 친구 수, sp = 친구 연의 빠르기, hunt = 꼬리를 노리는 정도, gust = 돌풍, storm = 먹구름 수, goal = 별 셋을 받는 꼬리 길이 */
const LV = [{ n: 2, sp: 4.3, hunt: 0, gust: 0, storm: 1, goal: 15 }, { n: 3, sp: 5.1, hunt: .22, gust: 1, storm: 1, goal: 19 }, { n: 3, sp: 5.9, hunt: .42, gust: 1, storm: 2, goal: 23 }];
/* 친구마다: [연 모양, 색, 색, 빠르기, 꼬리를 노리는 마음, 제비를 좋아하는 마음, 크기, 첫인사] */
const FOES = {
  rabbit: ['butter', '#6fc3f2', '#ffffff', 1.12, .3, .6, 1, '깡충! 내 연은 아주 빨라!'], fox: ['ray', '#ff9438', '#ffd76a', .94, 2, .3, 1, '히히, 꼬리를 조심해!'], bear: ['shield', '#b07a4c', '#ffd24a', .84, .4, .2, 1.12, '내 연은 커다래서 튼튼해!'],
  cat: ['star', '#b08cf0', '#ffe27a', 1.04, .8, 2.4, 1, '제비는 내가 잡을 거야! 야옹!'], penguin: ['fish', '#4f72e0', '#cfe2ff', .96, .3, .4, 1, '하늘에서도 헤엄칠 거야!'], squirrel: ['ray', '#7cc668', '#fff0a8', 1.05, .5, .5, .94, '리본을 잔뜩 모아 둘 거야!'], duck: ['fish', '#ffcf3f', '#ff8a4a', .94, .5, .6, 1, '꽥! 높이높이 날아라!'],
};
/* 내가 고르는 연: [모양, 몇 번 이기면 열리는지, 이름] */
const MINE = [['ray', 0, '가오리연'], ['butter', 0, '나비연'], ['fish', 1, '물고기연'], ['star', 2, '별연'], ['whale', 4, '고래연'], ['shield', 7, '방패연'], ['dragon', 10, '용연']];

export function makeKite(c) {
  const { S, $, hero, sfx, burst, hint, icon, jump, turn, project, input } = c, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color();
  const kit = festKit(c, { key: 'kites', season: 'sp', title: '봄 축제 연날리기', how: '리본을 모아 꼬리를 길게 만들어요!', fields: FIELDS, pics: [['d', 'd_kpin'], ['d', 'd_kstand'], ['d', 'd_kdragon']], lock: '앞의 하늘에서 1등을 하면 열려요!', real: '진짜 봄이라 별을 더 받았어요!', gift: '연날리기에서 {0}번 1등을 했어요! 선물 「{1}」, 꾸미기에서 놓아 보세요.', pay: [28, 36, 46] }), me = () => { const D = kit.D; D.k ??= 'ray'; return D; };
  let X = 0, Z = 0, W = null, on = false, sign = null, st = 'off', t = 0, T = 0, lv = 0, left = 0, A = [], H = null, R = [], N = [], O = [], drag = false, tip = 0, wind = 1, gust = 0, gustT = 0, gustD = 1, lead = -1, size = '', mats = null, bows = null, golds = null, drops = null, rain = [], shot = '', due = [], beat = 0, from = [0, 0], fresh = 0, big = 0, bump = 0;
  const PL = { cx: 0, y0: 0, s: .4, z: 0, U: 8, V: 7, x0: 0, x1: 0, y1: 0 }, wx = u => PL.cx + u * PL.s, wy = v => PL.y0 + v * PL.s, L = () => LV[lv], playing = () => st === 'play';
  const mesh = (g, m = MAT.soft) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o; };

  /* ---------- 봄에만 서는 안내판 ---------- */
  function start() {
    st = 'off'; on = seasonNow(S) === 'sp'; if (!on) return; [X, Z] = c.at.fest; W = c.world(); const x = X - 4.75, z = Z + 1.3; sign = layered(new THREE.Mesh(kiteSign(), MAT.soft), .1); sign.castShadow = sign.receiveShadow = true; sign.position.set(x, 0, z); sign.rotation.y = .22; W.add(sign); for (const e of [-1, 0, 1]) c.hard.push({ x: x + e, z, r: .4 });
    c.place({ id: 'kites', x: x + .3, z: z + 1.6, r: 1.9, y: 2.5, tx: x, tz: z, h: 2, name: '연날리기', label: '연날리기 하기', icon: 'medal', run: card });
  }
  const pickHtml = () => `<div class="kpick">${MINE.map(([k, n, name]) => `<button data-k="${me().w >= n ? 'k:' : 'n:'}${k}" class="${me().k === k ? 'on' : ''} ${me().w >= n ? '' : 'lock'}" aria-label="${tr(name)}"><img alt="" src="${c.thumb('ki', k)}">${me().w >= n ? '' : icon('lock')}</button>`).join('')}</div>`;
  function card() { if (st !== 'off') return; kit.card(go, pickHtml, k => { const q = MINE.find(q => q[0] === k.slice(2)); if (!q || k === 'x') return false; if (k[0] === 'n') { sfx.no(); hint(tr('{0}번 1등을 하면 「{1}」을 날릴 수 있어요!', q[1], tr(q[2])), 3); } else { me().k = q[0]; sfx.pop(); c.save(); } return true; }); }

  /* ---------- 하늘 놀이판: 카메라 앞에 세운 한 장의 하늘. 화면 크기에 맞춰 넓이를 정한다 ---------- */
  const eye = () => innerWidth < innerHeight ? { x: X, y: 1.45, z: Z + 10.2, up: .2 } : { x: X - 3.3, y: 1.5, z: Z + 8.6, up: .225 };
  const see = (px, py) => { const E = eye(), a = (px / innerWidth * 2 - 1) * T17 * innerWidth / innerHeight, b = (1 - py / innerHeight * 2) * T17, dy = b * cos(E.up) + sin(E.up), dz = b * sin(E.up) - cos(E.up), k = (Z + 1 - E.z) / dz; return [E.x + a * k, E.y + dy * k]; };
  function area() {
    const w = innerWidth, h = innerHeight, tall = w < h, id = w + 'x' + h; if (size === id) return; size = id; const l = tall ? 26 : 148, r = tall ? 26 : 34, tp = tall ? 170 : 56, b = h * (tall ? .29 : .24), P = [see(l, tp), see(w - r, tp), see(l, h - b), see(w - r, h - b)], x0 = max(P[0][0], P[2][0]), x1 = min(P[1][0], P[3][0]), y1 = P[0][1], y0 = P[2][1], s0 = PL.s;
    Object.assign(PL, { cx: (x0 + x1) / 2, y0, z: Z + 1, s: sqrt((x1 - x0) * (y1 - y0)) / 11 }); PL.U = (x1 - x0) / 2 / PL.s; PL.V = (y1 - y0) / PL.s; for (const q of A) { q.u = clamp(q.u, -PL.U, PL.U); q.v = clamp(q.v, 0, PL.V); q.tu = q.u; q.tv = q.v; } return s0;
  }

  /* ---------- 시작과 끝 ---------- */
  async function go(level) {
    if (st !== 'off' || !on) return; c.stopWalk(); st = 'wait'; t = 0; lv = level; const w = W = c.world(); document.body.classList.add('inderby', 'inkite'); N = shuffle(Object.keys(FOES)).slice(0, L().n); if (lv && !N.includes('fox') && random() < .6) N[0] = 'fox'; if (S.mate && FOES[S.mate] && !N.includes(S.mate)) N[N.length - 1] = S.mate; await c.need(N); if (c.world() !== w || st !== 'wait') return;
    size = ''; A = []; area(); left = LONG; tip = beat = gust = fresh = big = bump = 0; lead = -1; shot = ''; R = []; O = []; rain = []; drag = false; wind = random() < .5 ? 1 : -1; gustT = rnd(11, 14);
    mats = { line: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false }) }; bows = new THREE.InstancedMesh(bowGeo(), MAT.soft, TAIL * 4 + LOOSE); golds = new THREE.InstancedMesh(goldGeo(), MAT.soft, 12); drops = new THREE.InstancedMesh(dropGeo(), MAT.soft, 40); for (const o of [bows, golds, drops]) { o.frustumCulled = false; o.count = 0; W.add(o); } bows.setColorAt(0, col.set('#fff'));
    from = [hero.x, hero.z]; if (hypot(hero.x - X, hero.z - Z) > 9) from = [X - 3, Z + 1]; hero.y = 0; hero.sp = 0; const tall = innerWidth < innerHeight, HOME = tall ? [[-.62, -3.4], [1.5, -5.7], [-1.95, -6.6], [.55, -7.6]] : [[-4.2, -3.1], [-1.7, -3.5], [.4, -3.2], [-6.4, -3.4]];
    A = ['hero', ...N].map((who, i) => { const F = FOES[who], k = i ? kiteGeo(F[0], F[1], F[2]) : myKite(MINE.some(q => q[0] === me().k && me().w >= q[1]) ? me().k : 'ray'), q = { i, who, F, L: [], P: [], u: mix(-.6, .6, (i + .5) / (N.length + 1)) * PL.U, v: -3 - i, vu: 0, vv: 0, tu: 0, tv: 0, r: 0, inv: 0, cool: 0, slow: 0, boost: 0, sz: i ? F[6] : 1.08, cols: i ? [F[1], F[2]] : RAIN, hx: X + HOME[i][0], hz: Z + HOME[i][1], think: 0, say: 0, wet: 0, best: 0, hue: i ? F[1] : '#ff7fa8' }; q.tu = q.u; q.tv = PL.V * rnd(.45, .75); q.m = layered(mesh(k), .05); q.m.renderOrder = 2; W.add(q.m); q.str = strip(16); q.tl = strip(TAIL + 1); if (i) { q.b = c.addAnimal(who, q.hx, q.hz); q.b.a = PI; q.tag = kit.tag(); } return q; }); H = A[0];
    kit.ui('kiteui n' + A.length, `<p class="dt"><b>${LONG}</b><span>${tr(FIELDS[lv])}</span></p><div class="dc">${A.map((q, i) => `<div class="c${i}" style="--k:${i};--c:${q.hue}"><img alt="" src="${i ? c.thumb('a', q.who) : heroFace(c)}">${icon('crown')}<b>0</b></div>`).join('')}</div>`, leave);
    music('spring', true); st = 'in'; t = 0; sfx.rush(); if (sign) sign.visible = false; if (c.flags) c.flags.visible = false; c.save(); kit.note(`<b>${tr(FIELDS[lv])}</b><span>${tr('리본을 모아 꼬리를 길게 만들어요!')}</span>`);
  }
  function clean() {
    for (const q of A) { for (const o of [q.m, q.str.m, q.tl.m]) o.removeFromParent(); q.str.m.geometry.dispose(); q.tl.m.geometry.dispose(); q.tag?.remove(); if (q.b) { q.b.m.removeFromParent(); c.free(q.b.m); } } A = []; H = null; for (const o of O) o.m.removeFromParent(); O = []; R = []; rain = []; for (const o of [bows, golds, drops]) if (o) { o.removeFromParent(); o.dispose(); } bows = golds = drops = null; if (mats) for (const k in mats) mats[k].dispose(); mats = null; kit.shut(); pace(1); document.body.classList.remove('inderby', 'inkite'); hero.y = 0; hero.cheer = 0; if (sign) sign.visible = true; if (c.flags) c.flags.visible = true;
  }
  function leave() { clean(); st = 'off'; kit.recall(); hero.x = X - 3.2; hero.z = Z + 3.7; hero.a = 0; hero.sp = 0; music(-1); c.tune(); }
  function stop() { if (st !== 'off') clean(); kit.forget(); st = 'off'; sign = null; }

  /* ---------- 줄: 여러 점을 잇는 얇은 띠 ---------- */
  function strip(n) { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 6), I = []; for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(I); const m = mesh(g, mats.line); m.renderOrder = 1; W.add(m); return { m, n, p }; }
  function thread(s, at, k, w) { let ax, ay, az, bx, by; for (let i = 0; i < s.n; i++) { const a = at(min(i, k - 1)), b = at(min(i + 1, k - 1)); [ax, ay, az] = a; if (i < k - 1) { bx = b[0] - ax; by = b[1] - ay; } const d = hypot(bx, by) || 1, nx = -by / d * w, ny = bx / d * w; s.p.set([ax + nx, ay + ny, az, ax - nx, ay - ny, az], i * 6); } s.m.geometry.attributes.position.needsUpdate = true; }

  /* ---------- 리본: 바람에 떠다니다가 연에 닿으면 꼬리가 된다 ---------- */
  const put = (o, i, x, y, z, a, s, tw = 0) => { m4.compose(v3.set(x, y, z), q4.setFromEuler(e3.set(tw, 0, a)), s3.setScalar(s)); o.setMatrixAt(i, m4); };
  const loose = (o = {}) => { const d = wind; R.push({ u: -d * (PL.U + rnd(.6, 2.4)), v: rnd(.4, PL.V - .1), vu: d * rnd(.6, 1.25), vv: 0, c: pick(RAIN), w: rnd(9), t: 0, wait: 0, life: 1e9, gold: 0, ...o }); };
  const pop = (u, v, n, cols, shape = 'star') => burst(wx(u), wy(v), PL.z + .1, n, shape, cols, 3.4 * PL.s, .2 * PL.s, { g: 1.2, l: .7 });
  function eat(q, r) {
    const n = r.gold ? 3 : 1; for (let i = 0; i < n && q.L.length < TAIL; i++) { q.L.push(r.gold ? '#ffd24a' : q.cols[q.L.length % q.cols.length]); const e = q.P[q.P.length - 1]; q.P.push([e[0], e[1], 0]); } q.best = max(q.best, q.L.length); pop(r.u, r.v, r.gold ? 12 : 3, r.gold ? ['#ffd24a', '#fff3b8'] : [r.c, '#ffffff']); q.puff = 1;
    if (q === H) { r.gold ? sfx.friend(7) : sfx.coin(); fresh++; if (fresh === 5 && tip < 2) { tip = 2; hint(tr('잘하고 있어요! 꼬리가 길수록 이겨요.'), 2.4); } } else if (r.gold) kit.talk(q, tr('야호! 금빛 리본이다!'));
  }
  function spill(q, k, a) { const cut = q.L.splice(k), P = q.P.splice(k + 1); cut.forEach((c1, i) => { const [u, v] = P[i] || [q.u, q.v]; R.push({ u, v, vu: rnd(-2.6, 2.6) + (a?.vu || 0) * .25, vv: rnd(.6, 3), c: q.i ? c1 : c1 === '#ffd24a' ? '#ffb04d' : c1, w: rnd(9), t: 0, wait: .55, life: 8, gold: 0, hurt: 1 }); }); return cut.length; }
  function snip(q, i, a) {
    const n = q.L.length, at = q.P[i], lost = spill(q, clamp(i - 1, n - 5, n - 2), a); q.inv = q.i ? 3.2 : 2.2; a.cool = .9; pop(at[0], at[1], 10, RAIN); sfx.click(); sfx.throw();
    if (a === H) { sfx.friend(4); kit.talk(q, tr(pick(['앗, 내 꼬리!', '어어, 리본이 날아간다!', '히잉, 다시 모아야지!'])), 1.5); hint(tr('톡! 리본 {0}개가 떨어졌어요. 얼른 모아요!', lost), 1.8); if (tip < 5) tip = 5; } else if (q === H) { sfx.no(); hint(tr('앗, 꼬리가 잘렸어요! 얼른 다시 모아요.'), 1.8); kit.talk(a, tr('히히, 톡!'), 1.2); }
  }

  /* ---------- 하늘에 나타나는 것들: 먹구름, 무지개 고리, 금빛 별을 문 제비 ---------- */
  function add(k, o) { const m = layered(mesh({ storm: stormGeo, hoop: hoopGeo, bird: birdGeo }[k]()), .05); m.renderOrder = k === 'hoop' ? 0 : 3; W.add(m); const q = { k, m, t: 0, w: rnd(9), ...o }; if (k === 'bird') { q.wing = mesh(wingGeo()); q.wing.position.set(-.02, .06, .08); q.star = mesh(goldGeo()); q.star.position.set(.62, -.22, .06); q.star.scale.setScalar(.8); m.add(q.wing, q.star); } O.push(q); return q; }
  const gone = o => { o.m.removeFromParent(); O.splice(O.indexOf(o), 1); };
  function stepSky(dt) {
    while (due.length && LONG - left > due[0][0]) { const [, k] = due.shift(), d = random() < .5 ? 1 : -1;
      if (k === 'storm') add('storm', { u: -d * (PL.U + 2.2), v: rnd(.35, .8) * PL.V, vu: d * rnd(.75, 1.05) }); else if (k === 'hoop') { add('hoop', { u: rnd(-.6, .6) * PL.U, v: rnd(.35, .8) * PL.V, vu: 0, life: 9 }); sfx.twinkle(); hint(tr('무지개 고리를 통과하면 쌩쌩 빨라져요!'), 2.4); } else { add('bird', { u: -d * (PL.U + 1.5), v: rnd(.4, .85) * PL.V, vu: d * (2.6 + lv * .4) }); sfx.chirp(); hint(tr('제비가 금빛 별을 물고 가요! 연으로 톡!'), 2.4); } }
    for (const o of [...O]) {
      o.t += dt; o.u += (o.vu || 0) * dt; if (o.k === 'bird') o.v0 ??= o.v, o.v = o.v0 + sin(o.t * 1.7 + o.w) * 1.1; const s = PL.s; if (abs(o.u) > PL.U + 3 && o.u * o.vu > 0) { gone(o); continue; }
      if (o.k === 'storm') { o.m.position.set(wx(o.u), wy(o.v) + sin(o.t * 2) * .1 * s, PL.z + .05); o.m.scale.setScalar(s * 1.02); if (random() < dt * 16) rain.push({ u: o.u + rnd(-.9, .9), v: o.v - .6, t: 0 }); for (const q of A) if (q.wet <= 0 && q.boost <= 0 && hypot(q.u - o.u, (q.v - o.v) * 1.2) < 1.35) { q.wet = 2.6; q.slow = 1.1; const n = q.L.length ? spill(q, max(0, q.L.length - 3)) : 0; sfx.thunder(); pop(q.u, q.v, 10, ['#8fd0f5', '#cfeaff'], 'puff'); if (q === H) hint(n ? tr('먹구름이에요! 리본 {0}개가 젖어서 떨어졌어요.', n) : tr('먹구름을 피해서 날아요!'), 2); } }
      else if (o.k === 'hoop') { o.life -= dt; const k = min(1, o.t * 3, o.life * 3); if (o.life <= 0) { gone(o); continue; } o.m.position.set(wx(o.u), wy(o.v + sin(o.t * 1.6) * .25), PL.z - .02); o.m.scale.setScalar(max(.01, s * 1.15 * k)); o.m.rotation.set(0, sin(o.t * 1.3) * .5, o.t * .5); for (const q of A) if (hypot(q.u - o.u, q.v - o.v) < .85 && o.t > .4) { q.boost = 5; pop(o.u, o.v, 18, RAIN); sfx.win(); if (q === H) hint(tr('쌩쌩! 꼬리가 잘리지 않아요!'), 2); else kit.talk(q, tr('우아, 쌩쌩이다!')); gone(o); break; } }
      else { const d = Math.sign(o.vu); o.m.position.set(wx(o.u), wy(o.v), PL.z + .04); o.m.scale.set(d * s * 1.15, s * 1.15, s * 1.15); o.m.rotation.z = cos(o.t * 1.7 + o.w) * .22 * d; o.wing.rotation.x = sin(o.t * 16) * .9; for (const q of A) if (hypot(q.u - o.u - d * .5, q.v - o.v) < (q === H ? 1.15 : .85)) { eat(q, { u: o.u, v: o.v, gold: 1 }); sfx.chirp(); if (q === H) hint(tr('금빛 별 리본이 세 개 생겼어요!'), 1.8); gone(o); break; } }
    }
    for (const p of rain) { p.t += dt; p.v -= dt * 5; } rain = rain.filter(p => p.t < 1).slice(-40);
  }

  /* ---------- 친구 연의 생각 ---------- */
  function think(q, dt) {
    if ((q.think -= dt) > 0 && !(q.aim?.r && !R.includes(q.aim.r)) && !(q.aim?.o && !O.includes(q.aim.o))) return follow(q); q.think = rnd(.5, 1.1) - lv * .12; const F = q.F, best = { s: -1e9 }, tryit = (s, a) => { if (s > best.s) Object.assign(best, { s, a }); };
    for (const r of R) if (abs(r.u) < PL.U && r.wait <= 0) { const d = hypot(r.u - q.u, r.v - q.v), h = hypot(r.u - H.u, r.v - H.v); tryit((r.gold ? 6 : 3) - d * .62 - (h < d ? 1.2 : 0) + rnd(1.5) - (r.v < .3 ? 1 : 0) - (A.some(p => p !== q && p.i && p.aim?.r === r) ? 2.2 : 0), { r }); }
    for (const o of O) if (o.k === 'bird') tryit(2 + F[5] * 2.2 - hypot(o.u - q.u, o.v - q.v) * .5, { o }); else if (o.k === 'hoop') tryit(.6 + rnd(2) - hypot(o.u - q.u, o.v - q.v) * .6, { o });
    if (L().hunt && q.cool <= 0) for (const p of A) if (p !== q && p.inv <= 0 && p.boost <= 0 && p.L.length > 5 && random() < L().hunt * F[4]) tryit(2.4 + p.L.length * .12 - hypot(p.P[p.L.length][0] - q.u, p.P[p.L.length][1] - q.v) * .4, { p }); q.aim = best.a; follow(q);
  }
  function follow(q) { const a = q.aim; if (a?.r) { q.tu = a.r.u + a.r.vu * .35; q.tv = a.r.v; } else if (a?.o) { q.tu = a.o.u + (a.o.vu || 0) * .6; q.tv = a.o.v; } else if (a?.p && a.p.L.length > 2 && a.p.inv <= 0) { const n = a.p.P[max(2, a.p.L.length - 2)]; q.tu = n[0]; q.tv = n[1]; } else if (!a || a.p) { q.tu = sin(T * .7 + q.i * 2) * PL.U * .7; q.tv = PL.V * (.55 + sin(T * .9 + q.i) * .3); } for (const o of O) if (o.k === 'storm') { const du = q.u - o.u, dv = q.v - o.v, d = hypot(du, dv); if (d < 2.6) { q.tu += du / d * 3; q.tv += dv / d * 3; } } }

  /* ---------- 연 움직이기 ---------- */
  function fly(q, dt) {
    const mine = q === H, top = (mine ? 6.4 : L().sp * q.F[3] * (left < 10 ? 1.08 : 1) * (H.L.length > q.L.length + 7 ? 1.14 : H.L.length < q.L.length - 7 ? .82 : 1)) * (1 - min(40, q.L.length) * .008) * (q.boost > 0 ? 1.45 : 1) * (q.slow > 0 ? .4 : 1), k = mine ? 24 : 14, d = mine ? 8.4 : 6; let au = (q.tu - q.u) * k - q.vu * d, av = (q.tv - q.v) * k - q.vv * d; if (gust > 0 && playing()) au += gustD * (mine ? 15 : 11) * sin(min(1, gust / 1.9) * PI); q.vu += au * dt; q.vv += av * dt; const sp = hypot(q.vu, q.vv); if (sp > top) { q.vu *= top / sp; q.vv *= top / sp; } q.u += q.vu * dt; q.v += q.vv * dt;
    if (st === 'play') { q.u = clamp(q.u, -PL.U, PL.U); q.v = clamp(q.v, 0, PL.V); } for (const n of ['inv', 'cool', 'slow', 'boost', 'wet']) q[n] = max(0, q[n] - dt); q.puff = max(0, (q.puff || 0) - dt * 4); const to = clamp(-q.vu * .1, -.75, .75) + sin(T * 2.3 + q.i * 2) * .07 + (q.slow > 0 ? sin(T * 30) * .12 : 0); q.r += (to - q.r) * min(1, dt * 9);
    // 꼬리: 앞 마디를 따라가며 바람에 살랑인다
    const n = q.L.length, S1 = q.sz * .94, gap = n > 14 ? max(.25, 5.6 / n) : .4; if (!q.P.length) q.P.push([q.u, q.v, 0]); q.P[0][0] = q.u + sin(q.r) * .72 * S1; q.P[0][1] = q.v - cos(q.r) * .72 * S1; const wu = photo() ? .9 : sin(T * 1.1 + q.i) * .5 + wind * .35 + (gust > 0 ? gustD * 3 : 0), wv = photo() ? -1.1 : -1.7; for (let i = 1; i <= n; i++) { const a = q.P[i - 1], p = q.P[i]; p[0] += wu * dt; p[1] += wv * dt; const x = p[0] - a[0], y = p[1] - a[1], e = hypot(x, y) || 1, g = i === 1 ? .34 : gap; if (e > g) { p[0] = a[0] + x / e * g; p[1] = a[1] + y / e * g; } }
  }
  const photo = () => st === 'photo' || st === 'card';
  function meet() {
    for (const q of A) for (const r of [...R]) { if (r.wait > 0) continue; const d = hypot(r.u - q.u, r.v - q.v); if (d < (q === H ? .88 : .86) * q.sz) { R.splice(R.indexOf(r), 1); eat(q, r); } else if (q === H && d < 2 + (H.boost > 0 ? 1.2 : 0)) { const k = (H.boost > 0 ? .13 : .03) * (2.4 - d * .6); r.u += (q.u - r.u) * max(0, k); r.v += (q.v - r.v) * max(0, k); } }
    for (const a of A) for (const b of A) if (a !== b) {
      if (a.i < b.i) { const x = b.u - a.u, y = b.v - a.v, d = hypot(x, y) || 1, r = .62 * (a.sz + b.sz); if (d < r) { const k = (r - d) * 9; a.vu -= x / d * k * .55; a.vv -= y / d * k * .55; b.vu += x / d * k; b.vv += y / d * k; if (a === H && bump <= 0) { bump = .8; sfx.boing(); pop((a.u + b.u) / 2, (a.v + b.v) / 2, 6, ['#ffffff', '#ffe27a']); } } }
      if (b.inv > 0 || b.boost > 0 || a.cool > 0 || b.L.length < 3 || (b === H && !L().hunt) || (a === H && hypot(a.vu, a.vv) < 1.6)) continue; for (let i = 3; i <= b.L.length; i++) if (hypot(a.u - b.P[i][0], a.v - b.P[i][1]) < (a === H ? .58 : .42)) { snip(b, i, a); break; }
    }
  }

  /* ---------- 손가락 ---------- */
  function aim(e) { const [x, y] = see(e.clientX, e.clientY); H.tu = clamp((x - PL.cx) / PL.s, -PL.U, PL.U); H.tv = clamp((y - PL.y0) / PL.s + (e.pointerType === 'mouse' ? 0 : .95), 0, PL.V); }
  function tap(e) { if (st === 'off') return false; if (st === 'in' && me().n && t > .8 && t < 9) t = 9; if (st === 'play' && e) { drag = true; aim(e); } return true; }
  function rub(e) { if (st === 'play' && e && (drag || e.buttons)) aim(e); }

  /* ---------- 매 순간 ---------- */
  function board() { const L1 = [...A].sort((a, b) => b.L.length - a.L.length || a.i - b.i); L1.forEach((q, k) => { q.rank = k; const e = kit.box?.querySelector('.c' + q.i); if (!e) return; e.style.setProperty('--k', k); const b = e.querySelector('b'); if (b.textContent !== String(q.L.length)) b.textContent = q.L.length; e.classList.toggle('ld', !k && q.L.length > 0); }); if (L1[0].L.length && L1[0].i !== lead) { if (!L1[0].i && lead > 0 && playing()) { hint(tr('지금 1등이에요!'), 1.4); sfx.friend(6); } lead = L1[0].i; } return L1; }
  function begin() { st = 'play'; t = 0; const g = [rnd(6, 9), rnd(26, 30), rnd(44, 47)].map(s => [s, 'bird']), h = [rnd(14, 18), rnd(35, 39)].map(s => [s, 'hoop']), k = Array.from({ length: L().storm * 2 }, (_, i) => [11 + i * 40 / (L().storm * 2) + rnd(4), 'storm']); due = [...g, ...h, ...k].sort((a, b) => a[0] - b[0]); for (let i = 0; i < 9; i++) loose({ u: rnd(-.95, .95) * PL.U, v: rnd(.1, 1) * PL.V }); kit.note(`<b>${tr('시작!')}</b>`, 'dcnt'); sfx.friend(7); setTimeout(() => { if (kit.box && st === 'play') kit.note(''); }, 750); if (!tip) { tip = 1; hint(tr('하늘을 손가락으로 끌면 연이 따라가요!'), 4); } }
  function step(dt, now, open) {
    T = now; if (!on || st === 'off') return; kit.away(N, X, Z, 9); if (st === 'wait' || !H) return; if (!open && st !== 'card') return; t += dt; area(); bump = max(0, bump - dt);
    if (st === 'in') {
      const k = min(1, t / 1.2); hero.x = mix(from[0], H.hx, k); hero.z = mix(from[1], H.hz, k); hero.sp = k < 1 ? 6 : 0; turn(hero, k < 1 ? atan2(H.hx - from[0], H.hz - from[1]) : PI, dt * 9); A.forEach((q, i) => { if (t < .9 + i * .3) { q.u = q.tu; q.v = -3; q.P = []; } else fly(q, dt); if (i && t > 1.2 + (i - 1) * 1.05 && !q.hi) { q.hi = 1; jump(q.b); kit.talk(q, tr(q.F[7]), 1.05); sfx.pop(); } }); if (t > 1.3 + N.length * 1.05) begin();
    } else if (st === 'play') {
      const was = left; left = max(0, left - dt); hero.sp = 0; hero.x += (H.hx - hero.x) * min(1, dt * 6); hero.z += (H.hz - hero.z) * min(1, dt * 6); turn(hero, PI, dt * 9); if (abs(input.x) + abs(input.y) > .15) { H.tu = clamp(H.u + input.x * 2.4, -PL.U, PL.U); H.tv = clamp(H.v - input.y * 2.4, 0, PL.V); }
      const want = left < 10 ? 16 : 7 + lv * 1.5, seen = R.length; if (seen < want && random() < dt * (left < 10 ? 5 : [1.05, 1.6, 1.75][lv])) loose({ gold: random() < .035 ? 1 : 0, ...(left < 10 ? { u: rnd(-1, 1) * PL.U, v: PL.V + .8, vv: -rnd(1.2, 2), vu: rnd(-.4, .4), life: 9 } : {}) });
      for (const r of [...R]) { r.t += dt; r.wait -= dt; r.life -= dt; r.vu += ((r.hurt ? wind * .7 : r.vu) - r.vu) * min(1, dt * 1.6) + (gust > 0 ? gustD * dt * 3 : 0); if (!(left < 10 && r.vv < -1)) r.vv += ((r.v < .3 ? .5 : 0) - r.vv) * min(1, dt * 1.6); r.u += r.vu * dt; r.v += (r.vv + sin(r.t * 1.9 + r.w) * .45) * dt; if (r.life < 0 || abs(r.u) > PL.U + 2.6 || r.v < -1.4) R.splice(R.indexOf(r), 1); }
      if (L().gust) { if (gust > 0) { gust -= dt; if (random() < dt * 40) { const v = rnd(0, PL.V); burst(wx(-gustD * PL.U * rnd(.2, 1)), wy(v), PL.z - .2, 1, 'leaf', ['#ffc4d8', '#ffffff'], .5, .15 * PL.s, { g: 0 }); } } else if ((gustT -= dt) < 0) { gustT = rnd(12, 16); gust = 1.9; gustD = random() < .5 ? 1 : -1; sfx.rush(); hint(gustD > 0 ? tr('바람이 휘이잉! 오른쪽으로 불어요.') : tr('바람이 휘이잉! 왼쪽으로 불어요.'), 1.8); for (let i = 0; i < 5; i++) loose({ u: -gustD * (PL.U + rnd(2)), vu: gustD * rnd(1.5, 2.6) }); } }
      for (const q of A) { if (q.i) think(q, dt); fly(q, dt); } meet(); stepSky(dt); if (H.boost > 0 && random() < dt * 26) pop(H.u + rnd(-.5, .5), H.v + rnd(-.5, .5), 1, RAIN); if (!drag && H.u === H.tu) H.tv += sin(T) * dt * .2;
      if (tip >= 2 && tip < 4 && left < 44 && A.some(q => q.i && q.L.length > 5)) { tip = 4; hint(tr('친구 연의 꼬리를 연으로 톡 치면 리본이 떨어져요!'), 3.4); }
      const s = Math.ceil(left), b = kit.box.querySelector('.dt b'); if (b.textContent !== String(s)) { b.textContent = s; if (s <= 5 && s > 0) sfx.click(); } if (was >= 10 && left < 10) { kit.box.querySelector('.dt').classList.add('hurry'); pace(1.2); hint(tr('마지막 10초! 리본이 쏟아져요!'), 2.2); sfx.ring(); } if ((beat -= dt) < 0) { beat = .2; board(); }
      if (left <= 0) { st = 'end'; t = 0; board(); $('msg').classList.add('off'); kit.note(`<b>${tr('끝!')}</b>`, 'dcnt'); sfx.win(); pace(1); gust = 0; for (const r of R) pop(r.u, r.v, 2, [r.c]); R = []; }
    } else if (st === 'end') { for (const q of A) { q.tu = q.u; q.tv = min(PL.V, q.v + .4); fly(q, dt); } stepSky(dt); if (t > 1.5) toPhoto(); } else stepPhoto(dt);
    if (st === 'off' || !H) return; draw(dt);
  }
  function draw(dt) {
    let n = 0, g = 0; const s = PL.s, z = PL.z; big += ((photo() ? 1 : 0) - big) * min(1, dt * 4); const K = mix(s * .8, max(s * .8, .6), big);
    for (const q of A) {
      const k = K * 1.18 * q.sz * (1 + sin(q.puff * PI) * .16), blinky = q.inv > 0 && playing() && sin(T * 26) > .35; q.m.position.set(wx(q.u), wy(q.v), z + .02 + q.i * .012); q.m.rotation.set(-.12, clamp(q.vu * .05, -.4, .4), q.r); q.m.scale.set(k, k * (1 + sin(T * 7 + q.i) * .02), k); q.m.visible = !blinky;
      const f = K / (s * .8), at = i => { const p = q.P[i], w = i ? sin(T * 6 - i * .75) * .07 : 0, a = q.P[max(0, i - 1)], b = q.P[min(q.P.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], d = hypot(x, y) || 1, X0 = wx(q.u), Y0 = wy(q.v); return [X0 + (wx(p[0] - y / d * w) - X0) * f, Y0 + (wy(p[1] + x / d * w) - Y0) * f, z]; };
      if (q.P.length > 1) { q.tl.m.visible = true; thread(q.tl, at, q.P.length, .014 * s); for (let i = 1; i < q.P.length; i++) { const [x, y] = at(i), [a, b] = at(i - 1), an = atan2(y - b, x - a) + PI / 2, gd = q.L[i - 1] === '#ffd24a' && q.i === 0 || q.L[i - 1] === '#ffd24a' && q.cols[0] !== '#ffcf3f' && q.cols[1] !== '#ffd24a'; put(bows, n, x, y, z + .01 + q.i * .012, an + sin(T * 5 + i) * .16, K * .92 * (blinky ? .8 : 1) * (gd ? 1.15 : 1), sin(T * 4 + i * .8) * .4); bows.setColorAt(n++, col.set(q.L[i - 1])); } } else q.tl.m.visible = false;
      const b = q.b, ht = b ? { duck: .95, penguin: 1.05 }[q.who] || 1 : 0, h = b ? [b.x + (photo() ? .3 : 0), (b.hop || 0) + (photo() ? .9 : ht), b.z + (photo() ? .2 : -.2)] : hand(), e = [wx(q.u), wy(q.v), z], sag = photo() ? .1 : .34; thread(q.str, i => { const k = i / 15; return [mix(h[0], e[0], k), mix(h[1], e[1], k) - sin(k * PI) * sag, mix(h[2], e[2], k)]; }, 16, .008);
      if (b) { if (!photo()) { b.moving = false; b.tilt = -.1 + sin(T * 2 + q.i) * .02; turn(b, PI + clamp((wx(q.u) - b.x) * -.16, -.5, .5), dt * 5); if (q.puff > .9 && !b.hop && random() < .3) jump(b); } c.drawAnimal(b, dt); kit.say(q, b.x, photo() ? 1.9 : 1.75, b.z, dt); }
    }
    for (const r of R) { if (r.gold) { if (g < 12) put(golds, g++, wx(r.u), wy(r.v), z - .01, sin(r.t * 2) * .3, s * .95); } else if (n < TAIL * 4 + LOOSE) { put(bows, n, wx(r.u), wy(r.v), z - .01, sin(r.t * 1.7 + r.w) * .6, s * 1.02 * min(1, r.t * 5 + .2) * (r.life < 1.5 && sin(T * 24) > 0 ? .6 : 1), sin(r.t * 2.2 + r.w) * .5); bows.setColorAt(n++, col.set(r.c)); } }
    rain.forEach((p, i) => put(drops, i, wx(p.u), wy(p.v), z, 0, s * 1.2)); drops.count = rain.length; bows.count = n; golds.count = g; for (const o of [bows, golds, drops]) o.instanceMatrix.needsUpdate = true; bows.instanceColor.needsUpdate = true;
  }
  const hv = new THREE.Vector3(), hand = () => { const b = hero.m.b.foreR; if (!b) return [hero.x + .4, 1.7, hero.z]; b.localToWorld(hv.set(0, -.17, .02)); return [hv.x, hv.y, hv.z]; };

  /* ---------- 기념사진과 결과 ---------- */
  function toPhoto() {
    st = 'photo'; t = 0; $('msg').classList.add('off'); kit.note(''); for (const o of [...O]) gone(o); rain = []; const L1 = board(), win = !H.rank; for (const q of A) { q.score = q.L.length; q.say = 0; if (q.tag) q.tag.hidden = true; q.L.splice(6); q.P.splice(7); } const at = A.length > 3 ? [-.8, .8, -2.4, 2.4] : [0, -1.65, 1.65]; A.forEach((q, i) => { q.px = X + at[i]; q.pz = Z + (abs(at[i]) > 2 ? .5 : .9); q.tu = (q.px + (i % 2 ? .18 : -.12) - PL.cx) / PL.s; q.tv = (3.05 + (q.rank === 0 ? .55 : i % 2 ? .1 : .3) - PL.y0) / PL.s; }); music(win ? 'joy' : -1, true); if (win) sfx.cheer(); return L1;
  }
  function stepPhoto(dt) {
    PL.z += (Z - .5 - PL.z) * min(1, dt * 5); for (const q of A) { fly(q, dt); if (q.b) { const b = q.b; b.tilt = 0; const d = c.goto(b, q.px, q.pz, 6, dt); if (d < .1) { b.moving = false; turn(b, 0, dt * 9); if (!b.hop && random() < dt * 1.3) jump(b); } } } const d = hypot(H.px - hero.x, H.pz - hero.z), k = min(1, dt * 4.5); hero.x += (H.px - hero.x) * k; hero.z += (H.pz - hero.z) * k; hero.sp = d > .3 ? 4 : 0; turn(hero, d > .3 ? atan2(H.px - hero.x, H.pz - hero.z) : 0, dt * 10);
    if (st === 'photo') { if (t > 1.6 && t - dt <= 1.6) { kit.note(`<b>${tr('하나, 둘, 셋!')}</b>`, 'win'); sfx.friend(5); } if (t > 3 && !shot) { kit.note(''); const a = project(X - 3.3, 1.9, Z + .9), b = project(X + 3.3, 1.9, Z + .9); shot = kit.snap((a[0] + b[0]) / 2, a[1], b[0] - a[0]); hero.cheer = H.rank ? 0 : 9; } if (t > 3.8) result(); }
  }
  function result() {
    st = 'card'; const n = H.score, r = H.rank, best = me().best || 0; me().best = max(best, n); kit.finish({ win: !r, n3: !r ? n >= L().goal ? 3 : 2 : r === 1 ? 1 : 0, lv, plus: min(20, n), shot, title: r ? tr('{0}등이에요! 다음엔 더 길게 날려요.', r + 1) : tr('연날리기 1등이에요!'), sub: n > best && best ? tr('꼬리 리본 {0}개! 새 기록이에요.', n) : tr('꼬리 리본 {0}개', n), open: MINE.find(q => q[1] && !r && q[1] === me().w + 1) ? tr('새 연 「{0}」을 날릴 수 있어요!', tr(MINE.find(q => q[1] === me().w + 1)[2])) : '' }, l => { leave(); if (l >= 0) go(l); });
  }

  /* ---------- 카메라 ---------- */
  function view(l, e, tall, asp) {
    if (st === 'off' || st === 'wait' || !H) return false; if (photo()) { const h = 2.1, w = 3.4, P = (tall ? 130 : 20) / innerHeight, Dd = max(w / (T17 * asp), h / (T17 * (1 - P))); l.set(X, 2.05, Z + .6); e.set(X, 2.05 + sin(.09) * Dd, Z + .6 + cos(.09) * Dd); return true; }
    const E = eye(); e.set(E.x, E.y, E.z); l.set(E.x, E.y + sin(E.up) * 10, E.z - cos(E.up) * 10); return true;
  }
  return {
    start, stop, step, tap, rub, view, go, card, near: () => null, press: () => [], get busy() { return st !== 'off'; }, get st() { return st; }, get A() { return A; }, get R() { return R; }, get O() { return O; }, get PL() { return PL; }, get left() { return left; }, set left(v) { left = v; }, set gustT(v) { gustT = v; }, due: (...k) => { for (const q of k) due.unshift([0, q]); }, begin,
    pose(m) { if (st === 'off' || !H) return; const b = m.b; if (!b.armR) return; if (photo()) { if (!H.rank && !hero.cheer) { b.armL.rotation.set(0, 0, 2.3); } b.armR.rotation.set(0, 0, -2.4); } else if (!(hero.sp > 1)) { b.armR.rotation.set(-.15, 0, -1.95 + clamp(H.vu * .03, -.25, .25)); b.armL.rotation.set(-.5, 0, .25); b.head?.rotation.set(-.24, clamp((wx(H.u) - hero.x) * -.18, -.5, .5), 0); } },
  };
}
