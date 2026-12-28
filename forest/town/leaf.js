// 가을 축제 낙엽 산: 갈퀴로 낙엽을 가운데로 쓸어 산을 쌓는다. 바람과 꼬마 회오리와 못 참는 친구를 달래고, 잠든 고슴도치를 깨우면 도와준다. 다 쌓으면 그루터기에서 뛰어올라 재주를 넘고, 마지막에는 다 같이 풍덩
import * as THREE from '../vendor/three.module.min.js';
import { MAT } from '../models.js';
import { tr } from '../lang.js';
import { music } from '../sound.js';
import { rnd, clamp, mix, pick, shuffle } from '../adv/kit.js';
import { layered } from './art.js';
import { seasonNow } from './season.js';
import { festKit } from './festkit.js';
import { RAKES, rakeGeo, leafGeo, goldLeaf, moundGeo, heap, acornGeo, whirlGeo, faceGeo, streakGeo, stumpGeo, leafSign } from './leafart.js';
const { sin, cos, hypot, atan2, atan, min, max, abs, PI, random, sqrt, round, ceil } = Math, TAU = PI * 2, T17 = Math.tan(17 * PI / 180), N0 = 400, FALLEN = 24, GRAV = 8.2, TOPY = 1.28, WAVE = 70, WAVES = 4;
export const YARDS = ['단풍 마당', '은행나무 언덕', '회오리 골짜기'];
/* 곳마다: 낙엽 수, 시간, 친구 수, 회오리를 몇 번 쓸어야 하는지, 바람 세기, 친구가 도와주는 정도, 잎 색, 일어나는 일들 */
const LV = [
  { n: 380, time: 45, pals: 2, hit: 1, blow: 5, help: 7, kinds: [0, 0, 1], cols: ['#f58a45', '#ffb04d', '#e55d48', '#ffc93a', '#f27a55'], ev: [[9, 'sly'], [18, 'wind'], [28, 'whirl'], [36, 'sly']] },
  { n: 420, time: 45, pals: 3, hit: 1, blow: 7, help: 9, kinds: [2, 2, 1], cols: ['#ffd23a', '#ffc02e', '#ffe06a', '#f5a53a', '#e9c84a'], ev: [[7, 'wind'], [14, 'sly'], [20, 'whirl'], [27, 'wind'], [33, 'sly'], [39, 'whirl']] },
  { n: 460, time: 45, pals: 3, hit: 2, blow: 8.5, help: 11, kinds: [0, 1, 0], cols: ['#d9463f', '#f0673f', '#b84a6a', '#ff9a45', '#e0803a'], ev: [[6, 'whirl'], [12, 'sly'], [17, 'wind'], [23, 'whirl'], [27, 'sly'], [32, 'wind'], [36, 'whirl'], [40, 'sly']] },
];
const PALS = { squirrel: '도토리도 숨어 있을걸?', rabbit: '깡충! 빨리 뛰어들고 싶어!', fox: '나 못 기다리겠는데? 히히', bear: '아주 커다란 산을 만들자!', duck: '꽥! 낙엽 수영장이다!', puppy: '멍! 낙엽 냄새 좋다!', cat: '폭신폭신하겠다, 야옹!', hamster: '내 볼만큼 빵빵하게 쌓자!' };
const WANT = ['못 참겠다! 먼저 뛸래!', '딱 한 번만 먼저 뛸게!', '저기 폭신해 보여!'], CAUGHT = ['헤헤, 기다릴게!', '앗, 들켰다!', '조금만 더 참아 볼게!'], DIVED = ['푸하! 미안, 너무 신나서!', '풍덩! 아이 재밌어!'], CHEER = [['히히, 엉덩방아!', '괜찮아, 폭신하잖아!'], ['잘했어!', '폴짝 잘 뛰었어!'], ['우아, 최고야!', '하늘까지 날았어!']];
const M4 = new THREE.Matrix4(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E3 = new THREE.Euler(), COL = new THREE.Color();

export function makeLeaf(c) {
  const { S, $, hero, sfx, burst, hint, icon, jump, turn, project, input } = c;
  const kit = festKit(c, { key: 'leafy', season: 'au', title: '가을 축제 낙엽 산', how: '낙엽을 모아 산을 쌓고, 풍덩 뛰어들어요!', fields: YARDS, pics: [['d', 'd_lbask'], ['d', 'd_lgold'], ['d', 'd_lhome']], lock: '앞의 곳에서 낙엽 산 놀이에 성공하면 열려요!', real: '진짜 가을이라 별을 더 받았어요!', gift: '낙엽 산 놀이에 {0}번 성공했어요! 선물 「{1}」, 꾸미기에서 놓아 보세요.', pay: [28, 36, 46] }), me = () => { const D = kit.D; D.k = RAKES[D.k] ? D.k : 'wood'; return D; };
  let X = 0, Z = 0, W = null, on = false, sign = null, G = null, st = 'off', t = 0, T = 0, lv = 0, A = [], hog = null, left = 0, ev = [], size = '', tip = 0, idle = 0, from = [0, 0], shot = '', acorns = 0, shook = 0;
  let N = 0, F = null, ims = null, n = 0, heapL = [], R = 1, H = .3, mound = null, sway = 0;      /* 낙엽과 산 */
  let rk = null, rakeM = null, hid = [], wind = null, streaks = [], whirl = null, tick = 0;      /* 쓸기 */
  let stump = null, up = null, turnN = 0, marks = [], hat = [];      /* 뛰어들기 */
  const L = () => LV[lv], tall = () => innerWidth < innerHeight, $b = q => kit.box?.querySelector(q), RX = () => tall() ? 4.15 : 5.7, RZ = () => tall() ? 5.7 : 4, cm = () => round(H * 62);
  const mesh = (g, m = MAT.soft, shade = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shade; o.frustumCulled = false; G.add(o); return o; };

  /* ---------- 가을에만 서는 안내판 ---------- */
  function start() {
    st = 'off'; on = seasonNow(S) === 'au'; if (!on) return; [X, Z] = c.at.fest; W = c.world(); const x = X - 4.75, z = Z + 1.3; sign = layered(new THREE.Mesh(leafSign(), MAT.soft), .1); sign.castShadow = sign.receiveShadow = true; sign.position.set(x, 0, z); sign.rotation.y = .22; W.add(sign); for (const e of [-1, 0, 1]) c.hard.push({ x: x + e, z, r: .4 });
    c.place({ id: 'leafy', x: x + .3, z: z + 1.6, r: 1.9, y: 2.5, tx: x, tz: z, h: 2, name: '낙엽 산', label: '낙엽 산 놀이 하기', icon: 'medal', run: card });
  }
  const pickHtml = () => `<div class="kpick lpick">${Object.entries(RAKES).map(([k, [name, w]]) => { const ok = me().w >= w; return `<button data-k="${ok ? 'k:' : 'n:'}${k}" class="${me().k === k ? 'on' : ''} ${ok ? '' : 'lock'}" aria-label="${tr(name)}"><img alt="" src="${c.thumb('rk', k)}">${ok ? '' : icon('lock')}</button>`; }).join('')}</div>`;
  function card() { if (st !== 'off') return; kit.card(go, pickHtml, k => { const q = RAKES[k.slice(2)]; if (!q || k[1] !== ':') return false; if (k[0] === 'n') { sfx.no(); hint(tr('「{1}」: {0}번 성공하면 쓸 수 있어요!', q[1], tr(q[0])), 3); } else { me().k = k.slice(2); sfx.pop(); c.save(); } return true; }); }

  /* ---------- 낙엽 ---------- */
  // st: 0 땅에 놓임, 1 날아다님, 2 산에 쌓임, 3 산으로 날아가는 중, 4 회오리나 고슴도치가 데려감, 5 아직 숨어 있음
  function rain() {
    N = L().n + 45 + WAVE * WAVES; const f = () => new Float32Array(N); F = { x: f(), y: f(), z: f(), vx: f(), vy: f(), vz: f(), a: f(), q: f(), w: f(), s: f(), f: f(), b: f(), t: f(), sx: f(), sy: f(), sz: f(), st: new Uint8Array(N), k: new Uint8Array(N), id: new Uint16Array(N), by: new Uint8Array(N) }; const cnt = [0, 0, 0], kinds = L().kinds; heapL = []; n = 0;
    for (let i = 0; i < N; i++) { const a = random() * TAU, r = sqrt(mix(.12, 1, random())); F.x[i] = X + sin(a) * r * RX(); F.z[i] = Z + cos(a) * r * RZ(); F.y[i] = .03 + random() * .05; F.a[i] = random() * TAU; F.w[i] = rnd(.7, 1.3) * (random() < .5 ? 1 : -1); F.q[i] = 0; F.s[i] = rnd(.62, .92); F.f[i] = sqrt(random()) * .985; F.b[i] = random() * TAU; F.k[i] = kinds[i % kinds.length]; F.id[i] = cnt[F.k[i]]++; F.st[i] = i < L().n ? 0 : 5; }
    ims = cnt.map((m, k) => { if (!m) return null; const o = new THREE.InstancedMesh(leafGeo(k), MAT.soft, m); o.frustumCulled = false; o.receiveShadow = true; G.add(o); return o; }); for (let i = 0; i < N; i++) ims[F.k[i]].setColorAt(F.id[i], COL.set(i < L().n || i >= L().n + 45 ? pick(L().cols) : pick(['#ffd83a', '#ffe98a', '#ffb93a'])).multiplyScalar(rnd(.92, 1.06)));
    mound = mesh(moundGeo()); mound.receiveShadow = true; for (let i = 0; i < FALLEN; i++) join(i); R = 1; H = .3; ease(9);
  }
  function join(i) { F.st[i] = 2; heapL.push(i); n = heapL.length; }
  const aim = () => { const q = sqrt(n / N0); return [.78 + 1.42 * q, .14 + 1.72 * q]; }, ease = dt => { const [r, h] = aim(), k = min(1, dt * 5); R += (r - R) * k; H += (h - H) * k; };
  const slot = i => { const f = F.f[i], a = F.b[i]; return [X + sin(a) * f * R, heap(f) * H + .05, Z + cos(a) * f * R]; };
  // 산에서 m 장을 흩뿌린다. 위로 u, 옆으로 v 만큼
  function spill(m, u, v, x = X, z = Z, fz = 1) { m = min(m, heapL.length - 12); for (let j = 0; j < m; j++) { const k = random() * heapL.length | 0, i = heapL[k]; heapL[k] = heapL.at(-1); heapL.pop(); const [px, py, pz] = slot(i), a = atan2(px - x, pz - z) + rnd(-.5, .5), w = rnd(.35, 1) * v; F.x[i] = px; F.y[i] = py; F.z[i] = pz; F.vx[i] = sin(a) * w; F.vz[i] = cos(a) * w * (cos(a) > 0 ? fz : 1); F.vy[i] = rnd(.45, 1) * u; F.st[i] = 1; F.w[i] = rnd(3, 8) * (random() < .5 ? 1 : -1); } n = heapL.length; }
  function fetch(i, wait = 0) { F.st[i] = 3; F.t[i] = -wait; F.sx[i] = F.x[i]; F.sy[i] = F.y[i]; F.sz[i] = F.z[i]; }
  // 흩어진 잎을 모두 산으로 돌려보낸다
  const gather = (w = .8, r = 99) => { for (let i = 0; i < N; i++) if (F.st[i] < 2 && hypot(F.x[i] - X, F.z[i] - Z) < r) fetch(i, random() * w); };
  function toss(i, x, z, v, u) { const a = atan2(x - F.x[i], z - F.z[i]); F.st[i] = 1; F.vx[i] = sin(a) * v; F.vz[i] = cos(a) * v; F.vy[i] = u; F.w[i] = rnd(3, 7); }
  // 땅이 깨끗해지면 새 낙엽이 하늘에서 우수수 내린다
  function shower() { const a = L().n + 45 + WAVE * wave++; for (let i = a; i < a + WAVE; i++) { const b = random() * TAU, r = sqrt(mix(.42, 1, random())); F.st[i] = 1; F.x[i] = X + sin(b) * r * RX(); F.z[i] = Z + cos(b) * r * RZ(); F.y[i] = rnd(5, 9.5); F.vx[i] = F.vz[i] = 0; F.vy[i] = -1.6; F.w[i] = rnd(3, 6) * (random() < .5 ? 1 : -1); } sfx.rustle(); sfx.twinkle(); hint(tr('새 낙엽이 우수수 떨어져요!'), 2.4); }
  let landed = 0, pitch = 0, wave = 0;
  function leaves(dt) {
    const rake = st === 'rake', fr = Math.exp(-6.5 * dt), lx = RX(), lz = RZ(); landed = 0;
    for (let i = 0; i < N; i++) {
      const s = F.st[i];
      if (s < 2) {
        if (s) { F.vy[i] = max(F.vy[i] - 7 * dt, -1.75); F.vx[i] = F.vx[i] * (1 - 1.5 * dt) + sin(T * 4 + i) * 1.6 * dt; F.vz[i] = F.vz[i] * (1 - 1.5 * dt) + cos(T * 3.4 + i * 2) * 1.2 * dt; F.y[i] += F.vy[i] * dt; F.a[i] += F.w[i] * dt * .5; F.q[i] += F.w[i] * dt; if (F.y[i] < .06) { F.y[i] = .03 + (i % 9) * .006; F.st[i] = 0; F.vx[i] *= .35; F.vz[i] *= .35; F.q[i] = 0; } }
        else if (F.vx[i] || F.vz[i]) { F.vx[i] *= fr; F.vz[i] *= fr; const v = abs(F.vx[i]) + abs(F.vz[i]); F.a[i] += v * dt * F.w[i]; F.y[i] = .03 + (i % 9) * .006 + min(.3, v * .035) * abs(sin(T * 17 + i)); if (v < .04) F.vx[i] = F.vz[i] = 0; }
        F.x[i] += F.vx[i] * dt; F.z[i] += F.vz[i] * dt; const u = (F.x[i] - X) / lx, w = (F.z[i] - Z) / lz, e = hypot(u, w); if (e > 1.02 && rake) { F.x[i] = X + u / e * lx * 1.02; F.z[i] = Z + w / e * lz * 1.02; F.vx[i] *= .5; F.vz[i] *= .5; }
        if (rake && F.y[i] < H && hypot(F.x[i] - X, F.z[i] - Z) < R * .97) { fetch(i); landed++; }
      } else if (s === 3) { F.t[i] += dt / .34; if (F.t[i] >= 1) join(i); }
    }
    if (landed && (tick -= dt) < 0) { tick = .07; const o = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; sfx.soft(60 + o[min(10, n / L().n * 11 | 0)], .13); }
  }
  function paint() {
    const wob = 1 + sway * .06 * sin(T * 26); mound.scale.set(R * .97 * wob, H, R * .97 * wob); for (let i = 0; i < N; i++) {
      const s = F.st[i]; let x = F.x[i], y = F.y[i], z = F.z[i], sc = F.s[i]; if (s === 5) sc = 0;
      if (s === 2 || s === 3) { const [px, py, pz] = slot(i), a = F.b[i], f = F.f[i]; Q1.setFromEuler(E3.set(atan((heap(max(0, f - .06)) - heap(min(1, f + .06))) / .12 * H / R) * .85, 0, 0)); Q2.setFromAxisAngle(V3.set(0, 1, 0), a); Q1.premultiply(Q2); Q1.multiply(Q2.setFromEuler(E3.set(.16 * sin(i * 3), F.a[i], .16 * cos(i * 5)))); if (s === 2) { x = px; y = py; z = pz; } else { const k = clamp(F.t[i], 0, 1), q = k * k * (3 - 2 * k); x = mix(F.sx[i], px, q); z = mix(F.sz[i], pz, q); y = mix(F.sy[i], py, q) + sin(k * PI) * .55; } F.x[i] = x; F.y[i] = y; F.z[i] = z; }
      else Q1.setFromEuler(E3.set(s ? F.q[i] : .12 * sin(i * 3 + F.a[i]), F.a[i], s ? sin(F.q[i] * .7) * .6 : .12 * cos(i * 5)));
      M4.compose(V3.set(x, y, z), Q1, S3.set(sc, sc, sc)); ims[F.k[i]].setMatrixAt(F.id[i], M4);
    } for (const m of ims) if (m) m.instanceMatrix.needsUpdate = true;
  }
  // (x, z) 둘레 r 안의 잎을 (dx, dz) 쪽으로 v 로 민다. 밀린 잎의 수를 돌려준다
  function sweep(x, z, r, dx, dz, v) {
    let m = 0; for (let i = 0; i < N; i++) { if (F.st[i] > 1 || F.y[i] > 1.1) continue; const px = F.x[i] - x, pz = F.z[i] - z; if (abs(px) > r || abs(pz) > r) continue; const al = px * dx + pz * dz, lx = px - al * dx, lz = pz - al * dz; if (al < -.3 || al * al + lx * lx + lz * lz > r * r) continue; F.vx[i] = dx * v * 1.1 - lx * 1.6 + rnd(-.3, .3); F.vz[i] = dz * v * 1.1 - lz * 1.6 + rnd(-.3, .3); m++; } return m;
  }

  /* ---------- 시작과 끝 ---------- */
  async function go(level) {
    if (st !== 'off' || !on) return; c.stopWalk(); st = 'wait'; t = 0; lv = level; const w = W = c.world(); document.body.classList.add('inderby', 'inleaf'); let P = shuffle(Object.keys(PALS)).slice(0, L().pals); if (S.mate && PALS[S.mate] && !P.includes(S.mate)) P[0] = S.mate; await c.need([...P, 'hedgehog']); if (c.world() !== w || st !== 'wait') return;
    size = ''; tip = idle = acorns = turnN = shook = sway = pitch = wave = 0; shot = ''; marks = []; wind = whirl = up = null; hid = []; left = L().time; G = new THREE.Group(); W.add(G); rain(); from = [hero.x, hero.z]; if (hypot(hero.x - X, hero.z - Z) > 9) from = [X - 3, Z + 3]; hero.y = 0; hero.sp = 0;
    rakeM = mesh(rakeGeo(me().k)); rk = { x: X - 1.2, z: Z + RZ() * (tall() ? .74 : .52), y: 0, vx: 0, vz: 0, r: RAKES[me().k][2] / 2, gx: 0, gz: 0, go: false, up: 0 }; rk.gx = rk.x; rk.gz = rk.z;
    A = P.map((who, i) => { const q = { i, who, say: 0, m: 'idle', w: rnd(3, L().help) }; spot(q); q.b = c.addAnimal(who, q.hx, q.hz); q.b.a = 0; q.tag = kit.tag(); return q; });
    { const a = rnd(-.5, .5) + (random() < .5 ? 1.1 : -1.1), x = X + sin(a) * RX() * .8, z = Z - cos(a) * RZ() * .72; hog = { who: 'hedgehog', say: 0, m: 'nap', hx: x, hz: z, t: 0, bag: [], b: c.addAnimal('hedgehog', x, z), tag: kit.tag() }; hog.b.a = .4; hog.b.y = -.2; let k = 26; for (let i = FALLEN; i < L().n && k > 0; i++, k--) { const b = rnd(0, TAU), r = sqrt(random()) * .75; F.x[i] = x + sin(b) * r; F.z[i] = z + cos(b) * r; F.y[i] = .1 + (1 - r / .75) * .72; } }
    for (let i = 0; i < 6 + (lv > 0); i++) { const gold = i > 4; let x, z, k = 0; do { const a = rnd(0, TAU), r = sqrt(rnd(.32, .92)); x = X + sin(a) * r * RX(); z = Z + cos(a) * r * RZ(); } while (++k < 30 && (hid.some(h => hypot(h.x - x, h.z - z) < 1.5) || hypot(hog.hx - x, hog.hz - z) < 1.5)); const m = mesh(gold ? goldLeaf() : acornGeo()); m.visible = false; hid.push({ x, z, gold, m, t: 0, s: 0 }); }
    ev = L().ev.map(([s, k]) => [s + rnd(-1.2, 1.2), k]); streaks = Array.from({ length: 6 }, () => { const m = mesh(streakGeo(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }), false); m.visible = false; return m; });
    kit.ui('leafui', `<div class="lpad"></div><p class="dt"><b>${left}</b><span></span></p><div class="lgz" hidden><i></i><u></u></div>`, leave); pill(); const pad = $b('.lpad'); pad.onpointerdown = e => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } down(e); }; pad.onpointermove = e => { if (e.buttons || e.pointerType !== 'mouse') move(e); }; pad.onpointerup = pad.onpointercancel = () => lift();
    music('skip', true); st = 'in'; t = 0; sfx.rustle(); if (sign) sign.visible = false; if (c.flags) c.flags.visible = false; c.save(); kit.note(`<b>${tr(YARDS[lv])}</b><span>${tr('낙엽을 모아 산을 쌓고, 풍덩 뛰어들어요!')}</span>`);
  }
  // 친구들이 서는 자리: 놀이터 가장자리
  function spot(q) { const a = [2.35, -2.3, .55][q.i] + rnd(-.15, .15); q.hx = X + sin(a) * RX() * 1.02; q.hz = Z + cos(a) * RZ() * 1.02; }
  function clean() {
    for (const q of [...A, hog]) if (q) { q.tag?.remove(); q.b.m.removeFromParent(); c.free(q.b.m); } A = []; hog = null; if (G) { for (const m of ims) m?.dispose(); for (const s of streaks) s.material.dispose(); G.removeFromParent(); } G = ims = F = mound = rakeM = stump = whirl = wind = up = rk = null; streaks = []; hid = []; heapL = []; hat = []; kit.shut(); document.body.classList.remove('inderby', 'inleaf', 'lside'); hero.y = 0; hero.cheer = 0; if (hero.m) { hero.m.g.rotation.x = hero.m.g.rotation.z = 0; hero.m.g.scale.setScalar(1.2); hero.m.g.visible = true; } if (sign) sign.visible = true; if (c.flags) c.flags.visible = true;
  }
  function leave() { clean(); st = 'off'; kit.recall(); hero.x = X - 3.2; hero.z = Z + 3.7; hero.a = 0; hero.sp = 0; music(-1); c.tune(); }
  function stop() { if (st !== 'off') clean(); kit.forget(); st = 'off'; sign = null; }
  function pill() { const b = $b('.dt b'), s = $b('.dt span'); if (!b) return; const v = String(ceil(left)); if (b.textContent !== v) { b.textContent = v; if (left <= 3 && left > 0) sfx.click(); if (left < 9 && st === 'rake') $b('.dt').classList.add('hurry'); } const h = tr('낙엽 산 {0}cm', cm()); if (s.textContent !== h) s.textContent = h; }

  /* ---------- 갈퀴 ---------- */
  const ground = e => c.groundAt({ clientX: e.clientX, clientY: e.clientY - (e.pointerType === 'mouse' ? 0 : 26) });
  function down(e) {
    idle = 0; if (st === 'in' && me().n && t > .7) { t = 9; return; } if (st === 'rake') { const near = (x, y, z, r) => { const p = project(x, y, z), q = project(x + 1, y, z); return hypot(p[0] - e.clientX, p[1] - e.clientY) < max(34, r * hypot(q[0] - p[0], q[1] - p[1])); }; for (const q of A) if (/warn|run/.test(q.m) && near(q.b.x, .7, q.b.z, 1)) return caught(q); if (whirl && whirl.hp > 0 && near(whirl.x, 1, whirl.z, 1.1)) { slap(); } rk.go = true; move(e); }
    else if (st === 'ready' && up) { if (!up.on) { up.on = true; up.t = 0; up.d = T; sfx.boing(); } else jumpOff(); } else if (st === 'fly') flip(); else if (st === 'all') { together(); } else if (st === 'splash' && t > 1.7) t = max(t, 9);
  }
  function move(e) { if (st !== 'rake' || !rk.go) return; idle = 0; const p = ground(e); if (!p) return; const u = (p.x - X) / RX(), w = (p.z - Z) / RZ(), k = hypot(u, w); rk.gx = k > 1 ? X + u / k * RX() : p.x; rk.gz = k > 1 ? Z + w / k * RZ() : p.z; }
  function lift() { if (rk) rk.go = false; if (st === 'ready' && up?.on && T - up.d > .22) jumpOff(); }
  function raking(dt) {
    if (hypot(input.x, input.y) > .15) { idle = 0; const u = rk.x + input.x * 1.6 - X, w = rk.z + input.y * 1.6 - Z, k = max(1, hypot(u / RX(), w / RZ())); rk.gx = X + u / k; rk.gz = Z + w / k; }
    let dx = rk.gx - rk.x, dz = rk.gz - rk.z; const d = hypot(dx, dz), v = min(7.6, d * 11); if (d > .02) { dx /= d; dz /= d; rk.x += dx * min(d, v * dt); rk.z += dz * min(d, v * dt); } const e = hypot(rk.x - X, rk.z - Z), lim = R * .94 + .2; if (e < lim) { const k = lim / max(.01, e); rk.x = X + (rk.x - X) * k; rk.z = Z + (rk.z - Z) * k; }
    /* 산에서 멀어질 때는 갈퀴를 들고 간다. 그래서 왔다 갔다 문질러도 낙엽은 산으로만 모인다 */
    const toward = -(dx * (rk.x - X) + dz * (rk.z - Z)) / max(.01, e), push = d > .02 && v > .6 && (toward > -.3 || e < lim + .1); rk.up += ((push || v < .6 ? 0 : .42) - rk.up) * min(1, dt * 14); if (push) { const m = sweep(rk.x, rk.z, rk.r + .12, dx, dz, v); if (m > 2 && (pitch -= dt) < 0) { pitch = .16; sfx.rustle(); } if (m > 6 && random() < dt * 9) burst(rk.x, .2, rk.z, 2, 'leaf', L().cols, 1.8, .17); }
    for (const h of hid) if (!h.s && v > .6 && hypot(h.x - rk.x, h.z - rk.z) < rk.r + .25) found(h); if (whirl && whirl.hp > 0 && hypot(whirl.x - rk.x, whirl.z - rk.z) < rk.r + .5 && !(whirl.safe > 0)) slap(); for (const q of A) if (/warn|run/.test(q.m) && hypot(q.b.x - rk.x, q.b.z - rk.z) < rk.r + .55) caught(q); if (hog.m === 'nap' && hypot(hog.hx - rk.x, hog.hz - rk.z) < rk.r + .5) wake();
    /* 나는 갈퀴 자루에 이끌려 간다 */
    let hx = hero.x - rk.x, hz = hero.z - rk.z, l = hypot(hx, hz) || 1; const ox = hero.x, oz = hero.z; hero.x = rk.x + hx / l * 1.42; hero.z = rk.z + hz / l * 1.42; const g = hypot(hero.x - X, hero.z - Z), q = R + .42; if (g < q) { hero.x = X + (hero.x - X) / max(.01, g) * q; hero.z = Z + (hero.z - Z) / max(.01, g) * q; } const s = hypot(hero.x - ox, hero.z - oz) / max(.001, dt); hero.sp += (min(9, s) - hero.sp) * min(1, dt * 12); hero.a = atan2(rk.x - hero.x, rk.z - hero.z);
  }
  function found(h) { h.s = 1; h.t = 0; h.m.visible = true; if (h.gold) { sfx.win(); hint(tr('황금 잎이다! 낙엽이 우수수 쏟아져요!'), 2.6); burst(h.x, .6, h.z, 14, 'star', ['#ffd83a', '#fff3a8'], 4, .2); for (let i = L().n, k = 0; i < L().n + 45 && k < 22; i++) if (F.st[i] === 5) { const a = rnd(0, TAU); F.x[i] = h.x + sin(a) * .4; F.z[i] = h.z + cos(a) * .4; F.y[i] = .4; fetch(i, .1 + k++ * .022); } } else { acorns++; sfx.coin(); burst(h.x, .5, h.z, 6, 'leaf', L().cols, 2.6, .18); pop(h.x, 1.4, h.z, tr('도토리 {0}개', acorns)); } }
  function pop(x, y, z, s) { const p = project(x, y, z), e = document.createElement('div'); e.className = 'fpop'; e.textContent = s; e.style.left = clamp(p[0], 60, innerWidth - 60) + 'px'; e.style.top = max(110, p[1]) + 'px'; kit.box?.append(e); setTimeout(() => e.remove(), 800); }

  /* ---------- 바람 ---------- */
  function gust() { const s = random() < .5 ? 1 : -1, a = rnd(-.3, .3); wind = { t: 0, x: s * cos(a), z: sin(a) }; sfx.whee(.6); streaks.forEach((m, i) => { m.userData.o = [rnd(-1, 1), rnd(.6, 2.6), (i / 5 * 2 - 1) * RZ(), i * .13]; m.rotation.y = -atan2(wind.z, wind.x); m.scale.setScalar(rnd(.8, 1.2)); }); if (tip < 3) { tip = 3; hint(tr('바람이 분다! 바람이 가는 쪽으로 쓸면 쉬워요.'), 3.5); } }
  function blowing(dt) {
    if (!wind) return; wind.t += dt; const w = wind.t, k = w < .7 ? 0 : w < 2.3 ? sin((w - .7) / 1.6 * PI) : 0; streaks.forEach(m => { const [o, y, z, d] = m.userData.o, u = (w - d) / 1.9; m.visible = u > 0 && u < 1; if (!m.visible) return; const r = (u * 2 - 1) * (RX() + 3) + o; m.position.set(X + wind.x * r - wind.z * z, y, Z + wind.z * r + wind.x * z); m.material.opacity = sin(u * PI) * .75; });
    if (k > 0) { const f = L().blow * k; for (let i = 0; i < N; i++) if (F.st[i] < 2) { if (!F.st[i] && random() < dt * 2.2 * k) { F.st[i] = 1; F.vy[i] = rnd(1.2, 2.6); F.w[i] = rnd(3, 7); } F.vx[i] += wind.x * f * dt * rnd(.6, 1.4); F.vz[i] += wind.z * f * dt * rnd(.6, 1.4); } } if (w > 2.7) { wind = null; for (const m of streaks) m.visible = false; }
  }

  /* ---------- 꼬마 회오리 ---------- */
  function twist() { const a = rnd(0, TAU), m = new THREE.Group(), s = mesh(whirlGeo()), f = mesh(faceGeo(), MAT.soft, false); m.add(s, f); f.position.set(0, 1.2, .02); G.add(m); whirl = { m, f, s, x: X + sin(a) * RX(), z: Z + cos(a) * RZ(), a, t: 0, hp: L().hit, bag: [], k: 0, w: random() < .5 ? 1 : -1, safe: 0 }; sfx.whee(.8); if (tip < 4) { tip = 4; hint(tr('회오리를 톡 누르거나 갈퀴로 쓸면 낙엽을 돌려줘요!'), 4); } }
  function slap() { const q = whirl; if (q.safe > 0) return; q.hp--; q.safe = .5; sfx.squeak(); burst(q.x, 1.2, q.z, 9, 'star', ['#ffffff', '#bfe4ff', '#ffe98a'], 3.4, .17); if (q.hp > 0) { q.dz = .7; return; } q.k = 9; sfx.giggle(); pop(q.x, 2.2, q.z, q.bag.length ? tr('낙엽 {0}장!', q.bag.length) : tr('잡았다!')); for (const i of q.bag) toss(i, X, Z, hypot(F.x[i] - X, F.z[i] - Z) * rnd(.85, 1.1), rnd(4, 5.5)); q.bag = []; }
  function twisting(dt) {
    const q = whirl; if (!q) return; q.t += dt; q.safe = max(0, q.safe - dt); q.dz = max(0, (q.dz || 0) - dt); if (q.k >= 9) { q.k += dt * 3; const s = max(0, 1 - (q.k - 9)); q.m.scale.setScalar(s * (1 + (q.k - 9) * .5) + .001); q.s.rotation.y += dt * 20; if (q.k > 10) { q.m.removeFromParent(); whirl = null; } return; }
    const d = hypot(q.x - X, q.z - Z), v = (1.15 + lv * .12) * (q.dz ? .2 : 1); if (q.gone) { q.x += sin(q.a) * 4 * dt; q.z += cos(q.a) * 4 * dt; if (d > RX() + 3.5) { q.m.removeFromParent(); for (const i of q.bag) F.st[i] = 1; whirl = null; return; } } else { const in0 = atan2(X - q.x, Z - q.z), a = in0 + q.w * (.95 + .4 * sin(q.t * 1.3)) * min(1, (d - R) / 2.4); q.x += sin(a) * v * dt; q.z += cos(a) * v * dt; if (d < R + .35) { q.gone = 1; q.a = atan2(q.x - X, q.z - Z); spill(38 + lv * 8, 6, 3.6, q.x, q.z); sfx.puff(); sfx.giggle(); sway = 1; } }
    for (let i = 0; i < N && q.bag.length < 30; i++) if (F.st[i] < 2 && hypot(F.x[i] - q.x, F.z[i] - q.z) < .95) { F.st[i] = 4; F.t[i] = rnd(0, TAU); q.bag.push(i); }
    q.bag.forEach((i, j) => { const y = .15 + (j * .137 % 1) * 1.7, r = .3 + y * .52, a = F.t[i] + T * 7 * q.w; F.x[i] = q.x + sin(a) * r; F.z[i] = q.z + cos(a) * r; F.y[i] = y; F.a[i] = a; }); const s = min(1, q.t * 2.5); q.m.scale.set(s, s * (1 + sin(T * 9) * .05), s); q.m.position.set(q.x + sin(T * 5) * .06, 0, q.z); q.m.rotation.set(-.62, 0, sin(T * 4) * .1); q.s.rotation.y = -T * 8 * q.w; q.f.rotation.set(0, sin(T * 2) * .3, q.dz ? sin(T * 30) * .2 : 0);
  }

  /* ---------- 친구들: 조금씩 돕다가, 가끔 못 참고 먼저 뛰어들려고 한다 ---------- */
  function sly() { const q = pick(A.filter(q => /idle|help/.test(q.m))); if (!q) return; q.m = 'warn'; q.t = 0; kit.talk(q, tr(pick(WANT)), 2.6); sfx.boing(); jump(q.b); if (tip < 2) { tip = 2; hint(tr('친구가 먼저 뛰어들려고 해요! 톡 눌러서 말려요.'), 4); } }
  function caught(q) { q.m = 'back'; q.t = 0; kit.talk(q, tr(pick(CAUGHT)), 1.7); sfx.giggle(); jump(q.b); burst(q.b.x, 1.5, q.b.z, 6, 'heart', ['#ff6f91', '#ffb3c6'], 2.4, .17); }
  function pals(dt) {
    for (const q of A) {
      const b = q.b; q.t = (q.t || 0) + dt; if (q.m === 'idle') { const d = c.goto(b, q.hx, q.hz, 4, dt); if (d < .1) { b.moving = false; turn(b, atan2(X - b.x, Z - b.z) * .6, dt * 6); } if ((q.w -= dt) < 0) { let k = -1; for (let j = 0; j < 14; j++) { const i = random() * L().n | 0; if (F.st[i] === 0 && hypot(F.x[i] - b.x, F.z[i] - b.z) < 4.5 && hypot(F.x[i] - X, F.z[i] - Z) > R + 1) { k = i; break; } } if (k >= 0) { q.m = 'help'; q.t = 0; const a = atan2(F.x[k] - X, F.z[k] - Z), r = hypot(F.x[k] - X, F.z[k] - Z) + .9; q.px = X + sin(a) * r; q.pz = Z + cos(a) * r; q.g = 0; } q.w = rnd(.7, 1.3) * L().help; } }
      else if (q.m === 'help') { if (!q.g) { if (c.goto(b, q.px, q.pz, 4.2, dt) < .15 || q.t > 3) { q.g = 1; q.t = 0; } } else { const dx = X - b.x, dz = Z - b.z, d = hypot(dx, dz); c.goto(b, X, Z, 2.6, dt); sweep(b.x + dx / d * .4, b.z + dz / d * .4, .55, dx / d, dz / d, 2.8); if (d < R + .5 || q.t > 4) { q.m = 'idle'; jump(b); } } }
      else if (q.m === 'warn') { b.moving = false; turn(b, atan2(X - b.x, Z - b.z), dt * 9); if (!b.hop && random() < dt * 5) jump(b); if (q.t > 1.25) { q.m = 'run'; q.t = 0; } } else if (q.m === 'run') { c.goto(b, X, Z, 3.4, dt); if (hypot(b.x - X, b.z - Z) < R + .75) { q.m = 'dive'; q.t = 0; q.fx = b.x; q.fz = b.z; sfx.whee(.7); } }
      else if (q.m === 'dive') { const k = min(1, q.t / .55); b.x = mix(q.fx, X, k); b.z = mix(q.fz, Z, k); b.y = sin(k * PI) * 1.5 + H * .4 * k; if (k >= 1) { q.m = 'in'; q.t = 0; shook++; spill(n * .24, 7.5, 4.6); sfx.flush(); sfx.puff(); sway = 1; kit.talk(q, tr(pick(DIVED)), 2); } } else if (q.m === 'in') { b.moving = false; b.y = H * .62 - .5 + abs(sin(q.t * 7)) * .16; turn(b, 0, dt * 9); if (q.t > 1.5) { q.m = 'back'; q.t = 0; } }
      else if (q.m === 'back') { b.y = max(0, (b.y || 0) - dt * 3); if (c.goto(b, q.hx, q.hz, 4.4, dt) < .15) { q.m = 'idle'; b.y = 0; } }
    }
  }
  /* 잠든 고슴도치: 낙엽 더미에서 쿨쿨 자다가, 깨우면 등에 낙엽을 잔뜩 붙여 산으로 나른다 */
  function wake() { hog.m = 'up'; hog.t = 0; sfx.friend(4); jump(hog.b); kit.talk(hog, tr('하암, 잘 잤다! 내가 도와줄게!'), 2.2); burst(hog.b.x, .5, hog.b.z, 12, 'leaf', L().cols, 4, .22); }
  function hogging(dt) {
    const q = hog, b = q.b; q.t += dt; if (q.m === 'nap') { b.moving = false; b.tilt = 0; if (q.say <= 0 && random() < dt * .5) kit.talk(q, tr('쿨쿨…'), 1.6); } else if (q.m === 'up') { b.y = min(0, b.y + dt * 1.4); turn(b, 0, dt * 6); if (q.t > 1.3) { q.m = 'roll'; q.t = 0; q.r = 0; } }
    else if (q.m === 'roll') { b.y = 0; if (!q.go || q.gt > 1.6 || hypot(b.x - q.go[0], b.z - q.go[1]) < .3) { q.gt = 0; let k = null; for (let j = 0; j < 40; j++) { const i = random() * N | 0; if (F.st[i] === 0 && hypot(F.x[i] - X, F.z[i] - Z) > R + .6) { k = i; break; } } if (k === null || q.t > 4.2 || q.bag.length > 35) { q.m = 'home'; q.t = 0; } else q.go = [F.x[k], F.z[k]]; } if (q.m === 'roll') { q.gt += dt; const d = hypot(q.go[0] - b.x, q.go[1] - b.z) || 1, e = hypot(b.x - X, b.z - Z); c.goto(b, q.go[0], q.go[1], 5.4, dt); if (e < R + .5) { b.x = X + (b.x - X) / e * (R + .5); b.z = Z + (b.z - Z) / e * (R + .5); } if (d > 0) for (let i = 0; i < N && q.bag.length < 36; i++) if (F.st[i] === 0 && hypot(F.x[i] - b.x, F.z[i] - b.z) < .85) { F.st[i] = 4; q.bag.push(i); if (q.bag.length % 6 === 0) sfx.pop(); } } }
    else if (q.m === 'home') { const d = c.goto(b, X, Z, 5, dt); if (d < R + .7) { for (const i of q.bag) fetch(i, random() * .4); if (q.bag.length) { pop(b.x, 1.9, b.z, tr('낙엽 {0}장!', q.bag.length)); sfx.friend(5); } q.bag = []; jump(b); q.r++; q.go = null; q.t = 0; q.m = q.r < 2 ? 'roll' : 'rest'; if (q.r === 1) kit.talk(q, tr('등에 잔뜩 붙었지?'), 1.7); } } else if (q.m === 'rest') { if (c.goto(b, q.hx, q.hz, 3, dt) < .12) { b.moving = false; turn(b, atan2(X - b.x, Z - b.z) * .6, dt * 5); } }
    const fx = sin(b.a), fz = cos(b.a); q.bag.forEach((i, j) => { const u = (j * .618 % 1) * 2 - 1, v = (j * .377 % 1) * PI, s = .42; F.x[i] = b.x - fx * (.12 + sin(v) * s * .6) + fz * u * s; F.z[i] = b.z - fz * (.12 + sin(v) * s * .6) - fx * u * s; F.y[i] = .5 + cos(u) * sin(v) * .42 + (b.hop || 0); F.a[i] = j * 2; });
  }

  /* ---------- 그루터기에서 풍덩 ---------- */
  const SX = () => X - R - (tall() ? 1.35 : 1.7), SPOTS = () => [[R + .8, .5], [R * .66, R + 1.15], [-R * .75, R + 1.35]];
  function stand() { st = 'stand'; t = 0; left = 0; if (whirl) { for (const i of whirl.bag) F.st[i] = 1; whirl.m.removeFromParent(); whirl = null; } for (const i of hog.bag) F.st[i] = 1; hog.bag = []; wind = null; for (const m of streaks) m.visible = false; rk.go = false; $b('.dt').classList.remove('hurry'); me().hi = cm(); sfx.win(); $('msg').classList.add('off'); kit.note(`<b>${tr('낙엽 산 {0}cm!', cm())}</b>`, 'win'); $b('.dt b').innerHTML = icon('star'); $b('.dt span').textContent = tr('낙엽 산 {0}cm', cm()); for (const q of [...A, hog]) { q.b.y = 0; q.say = 0; jump(q.b); } }
  function place() { st = 'walk'; t = 0; document.body.classList.add('lside'); kit.note(''); const P = SPOTS(); A.forEach((q, i) => { q.px = X + P[i][0]; q.pz = Z + P[i][1]; }); hog.px = X - (A.length > 2 ? 0 : R * .6); hog.pz = Z + R + 1.7; hog.b.y = 0; rakeM.visible = false; for (const h of hid) h.m.visible = false; stump = mesh(stumpGeo()); stump.receiveShadow = true; stump.position.set(SX(), 0, Z + .1); stump.scale.setScalar(.001); sfx.bloom(); from = [hero.x, hero.z]; gather(1.1); }
  function ready() { st = 'ready'; t = 0; up = { on: false, t: 0, d: 0, p: 0 }; hero.x = SX(); hero.z = Z + .1; hero.y = TOPY; hero.sp = 0; $b('.lgz').hidden = false; if (!turnN) hint(tr('꾹 눌렀다가, 막대가 끝까지 찼을 때 떼요!'), 5); $b('.dt b').textContent = `${turnN + 1}/3`; $b('.dt span').textContent = tr('높이 뛰기'); music('bounce', true); }
  const power = () => { const u = up.t / .95 % 2; return u < 1 ? u : 2 - u; };
  function jumpOff() { up.on = false; const p = up.p = power(), h = 1.15 + 3.1 * p, v = sqrt(2 * GRAV * h), y1 = H * .55, T1 = (v + sqrt(v * v + 2 * GRAV * (TOPY - y1))) / GRAV; Object.assign(up, { v, y1, T1, a: 0, to: 0, k: 0 }); st = 'fly'; t = 0; $b('.lgz').hidden = true; sfx.whee(1 + p * .4); if (p > .86) { pop(hero.x, 3.8, hero.z, tr('최고로 높이!')); sfx.cheer(); } if (tip < 6) { tip = 6; hint(tr('하늘에서 톡 누르면 빙글! 다 돌고 내려와요.'), 3.5); } }
  function flip() { if (up.to - up.a < 1.3 && t < up.T1 - .12) { up.to += TAU; up.k++; sfx.whee(.5 + up.k * .2); burst(hero.x, hero.y + 1.2, hero.z, 5, 'star', undefined, 3, .17); } }
  function flying(dt) { up.a = min(up.to, up.a + dt * TAU / .44); const k = min(1, t / up.T1); hero.x = mix(SX(), X, k); hero.z = Z + .1 * (1 - k); hero.y = TOPY + up.v * t - GRAV * t * t / 2; if (t >= up.T1) land(); }
  function splash(big) { const m = big ? .5 : .42; spill(n * m, big ? 12.5 : 6.5 + up.p * 3.5, big ? 5 : 3.6, X, Z, big ? .12 : .5); if (big) burst(X, H, Z, 20, 'star', ['#ffd83a', '#ffb04d', '#fff3a8'], 7, .2); sfx.flush(); sfx.boom(big ? 1 : 0); sfx.rustle(); sway = 1; }
  function land() {
    const mess = up.to - up.a > 1, ok = up.k - (mess ? 1 : 0), s = clamp(3 + 3.2 * up.p + (up.p > .86 ? .8 : 0) + ok * 1.5 - (mess ? 1.6 : 0), 1, 10); marks.push(s); up.mess = mess; $('msg').classList.add('off'); up.s = s; st = 'splash'; t = 0; splash(false); up.said = 0;
  }
  function splashing(dt) {
    hero.x = X; hero.z = Z; const k = clamp((t - .75) / .3, 0, 1); hero.y = mix(-2.6, up.mess ? H * .74 + .35 : H * .9 - .78, k) + (k >= 1 ? abs(sin((t - 1.05) * 6)) * .1 * max(0, 1.6 - t) : 0); if (t > .75 && !up.said) { up.said = 1; sfx.pop(); up.mess ? sfx.giggle() : sfx.cheer(); if (up.s >= 9.5) burst(X, H + 1, Z, 24, 'star', undefined, 6, .24); kit.note(`<b>${tr('{0}점!', round(up.s))}</b>`, 'lpt'); const q = A[turnN % 2]; kit.talk(q, tr(pick(CHEER[up.s < 4.5 ? 0 : up.s < 8 ? 1 : 2])), 2); for (const a of A) jump(a.b); }
    if (t > .9 && !up.got) { up.got = 1; gather(1, 9); } if (t > 2.9) { turnN++; kit.note(''); for (const q of A) q.say = 0; from = [X, Z]; st = 'hop'; t = 0; }
  }
  function hopping() { const k = min(1, t / .8), q = k * k * (3 - 2 * k); hero.x = mix(from[0], SX(), q); hero.z = mix(from[1], Z + .1, q); hero.y = mix(H * .9 - .78, TOPY, q) + sin(k * PI) * 1.7; hero.sp = 0; turn(hero, -1.1, .2); if (k >= 1) { if (turnN < 2) ready(); else count(); } }
  /* 마지막: 하나, 둘, 셋에 맞춰 다 같이 */
  function count() { st = 'all'; t = 0; up = { p: 1, beat: 0, hit: -1 }; $b('.dt b').textContent = '3/3'; $b('.dt span').textContent = tr('다 같이 풍덩!'); hint(tr('「셋!」에 맞춰 톡! 다 같이 뛰어요.'), 3.6); music('cancan', true); }
  const BEAT = [1.1, 2, 2.9];
  function counting() { BEAT.forEach((b, i) => { if (t >= b && up.beat === i) { up.beat = i + 1; kit.note(`<b>${tr(['하나', '둘', '셋!'][i])}</b>`, 'dcnt'); sfx.note(i < 2 ? 67 : 79); if (i < 2) for (const q of A) jump(q.b); } }); if (t > BEAT[2] + .75) together(true); }
  function together(late) { if (up.beat < 1 && !late) return; if (up.beat < 3 && t < BEAT[2] - .4 && !late) { sfx.no(); return; } const d = abs(t - BEAT[2]); up.hit = late ? 0 : d < .16 ? 2 : d < .42 ? 1 : 0; marks.push([4, 7.5, 10][up.hit]); st = 'dive'; t = 0; kit.note(''); sfx.whee(1.4); if (up.hit > 1) sfx.cheer(); for (const q of [...A, hog]) { q.fx = q.b.x; q.fz = q.b.z; q.say = 0; } $('msg').classList.add('off'); }
  const SEAT = () => { const L1 = [[-.84, .36], [.88, .42], [1.5, -.3]]; return [...A, hog].map((q, i) => { const p = q === hog ? [.02, 1.08] : L1[i]; return [q, X + p[0] * R * .62, Z + p[1] * R * .62, p]; }); };
  function diving(dt) {
    const k = min(1, t / 1.25), u = k * TAU * 2; hero.x = mix(SX(), X, k); hero.z = Z; hero.y = TOPY * (1 - k) + H * .5 * k + sin(k * PI) * 3.1; up.a = u; up.to = u; for (const [q, x, z] of SEAT()) { const b = q.b, h = .75; b.x = mix(q.fx, x, k); b.z = mix(q.fz, z, k); b.a = atan2(x - q.fx, z - q.fz); b.tilt = k * TAU; b.y = H * .4 * k + sin(k * PI) * 2.5 + h * (1 - cos(b.tilt)); b.x -= sin(b.a) * h * sin(b.tilt); b.z -= cos(b.a) * h * sin(b.tilt); b.moving = false; }
    if (k >= 1) { st = 'splash2'; t = 0; splash(true); stump.visible = false; hero.y = -3; for (const q of [...A, hog]) { q.b.tilt = 0; q.b.y = -3; } kit.note(`<b>${tr('풍덩!')}</b>`, 'win'); if (up.hit > 1) burst(X, H + 1.6, Z, 40, 'star', undefined, 8, .26); }
  }
  /* 낙엽 비가 내리는 동안 머리가 하나씩 쏙쏙 나온다 */
  function peek(dt) {
    hero.x = X; hero.z = Z + .12; const k = clamp((t - .8) / .28, 0, 1); hero.y = mix(-3, H * .92 - .86, k); hero.sp = 0; turn(hero, 0, dt * 12); if (k > 0 && !up.o) { up.o = 1; sfx.pop(); } SEAT().forEach(([q, x, z, [u, w]], i) => { const b = q.b, s = 1.1 + i * .26, e = clamp((t - s) / .25, 0, 1), f = min(.95, hypot(u, w) * .62), low = q === hog ? .22 : .55; b.x = x; b.z = z; b.y = mix(-3, heap(f) * H - low, e); b.moving = false; turn(b, 0, 1); if (e > 0 && !q.o) { q.o = 1; sfx.pop(); b.sq = .8; } }); if (t > 1 && !up.rain) { up.rain = 1; } sway = max(0, sway - dt);
  }

  /* ---------- 결과 ---------- */
  function result() {
    st = 'card'; const D = me(), a = clamp((D.hi - 34) / ([118, 126, 134][lv] - 34), 0, 1), w = a * 48 + marks.reduce((s, v) => s + v, 0) / 30 * 44 + min(5, acorns) * 1.6, n3 = w >= 80 ? 3 : w >= 58 ? 2 : w >= 32 ? 1 : 0, old = D.best || 0; D.best = max(old, D.hi);
    kit.finish({ win: n3 > 0, n3, lv, plus: acorns * 2 + round(a * 8), shot, title: n3 > 2 ? tr('하늘까지 닿을 낙엽 산이에요!') : n3 ? tr('풍덩! 낙엽 산 성공!') : tr('조금만 더 모아 볼까요?'), sub: D.hi > old && old ? tr('낙엽 산 {0}cm! 새 기록이에요.', D.hi) : tr('낙엽 산 {0}cm, 도토리 {1}개를 찾았어요!', D.hi, acorns) }, l => { leave(); if (l >= 0) go(l); });
  }

  /* ---------- 매 순간 ---------- */
  function step(dt, now, open) {
    T = now; if (!on || st === 'off') return; kit.away([...A.map(q => q.who), 'hedgehog'], X, Z, 9); if (st === 'wait' || !G) return; if (!open && st !== 'card') return; t += dt; sway = max(0, sway - dt * 1.6);
    if (st === 'in') { const k = min(1, t / 1.1), hx = rk.x - .2, hz = rk.z + 1.42; hero.x = mix(from[0], hx, k); hero.z = mix(from[1], hz, k); hero.sp = k < 1 ? 6 : 0; turn(hero, k < 1 ? atan2(hx - from[0], hz - from[1]) : PI, dt * 9); A.forEach((q, i) => { if (t > 1.1 + i * 1.25 && !q.hi) { q.hi = 1; jump(q.b); kit.talk(q, tr(PALS[q.who]), 1.1); sfx.pop(); } }); if (t > 1.2 + A.length * 1.25) { st = 'rake'; t = 0; kit.note(''); for (const q of A) q.say = 0; hint(tr('화면을 누른 채 움직여서 낙엽을 가운데로 쓸어요!'), 5); sfx.win(); } }
    else if (st === 'rake') { left = max(0, left - dt); idle += dt; if (idle > 6) { idle = 0; hint(tr('화면을 누른 채 움직여서 낙엽을 가운데로 쓸어요!'), 3); } raking(dt); while (ev.length && ev[0][0] < t) { const k = ev.shift()[1]; k === 'sly' ? sly() : k === 'wind' ? gust() : whirl || twist(); } blowing(dt); twisting(dt); pals(dt); hogging(dt); let m = 0; for (let i = 0; i < N; i++) if (F.st[i] < 2) m++; if (m < 80 && wave < WAVES && left > 6) shower(); if (left <= 0) stand(); }
    else if (st === 'stand') { hero.sp = 0; hero.cheer = .2; if (t > 1.9) place(); }
    else if (st === 'walk') { const s = min(1, t * 1.6); stump.scale.setScalar(s * (1 + sin(min(1, t * 1.2) * PI) * .16) + .001); const k = clamp((t - .2) / 1.2, 0, 1), tx = SX() - .2, dx = tx - from[0], dz = Z + .1 - from[1]; hero.cheer = 0; hero.x = mix(from[0], tx, k); hero.z = mix(from[1], Z + .1, k); { const g = hypot(hero.x - X, hero.z - Z); if (g < R + .4) { hero.x = X + (hero.x - X) / g * (R + .4); hero.z = Z + (hero.z - Z) / g * (R + .4); } } hero.sp = k > 0 && k < 1 ? 7 : 0; turn(hero, atan2(dx, dz), dt * 10); hero.y = k > .8 ? mix(0, TOPY, (k - .8) / .2) + sin((k - .8) / .2 * PI) * .5 : 0; if (t > 1.7) ready(); }
    else if (st === 'ready') { if (up.on) up.t += dt; hero.y = TOPY; turn(hero, up.on ? .75 : .45, dt * 8); const g = $b('.lgz'), p = up.on ? power() : 0; g.style.setProperty('--p', p.toFixed(3)); g.classList.toggle('hot', p > .86); if (up.on && up.t > 9) jumpOff(); if (!up.on && t > 6 && t - dt <= 6) hint(tr('꾹 눌렀다가, 막대가 끝까지 찼을 때 떼요!'), 4); }
    else if (st === 'fly') { hero.a = .7; flying(dt); } else if (st === 'splash') splashing(dt); else if (st === 'hop') hopping(); else if (st === 'all') { hero.y = TOPY; turn(hero, .6, dt * 8); counting(); } else if (st === 'dive') diving(dt); else if (st === 'splash2' || st === 'photo' || st === 'card') peek(dt);
    if (st === 'splash2' && t > 2.6) { st = 'photo'; kit.note(`<b>${tr('하나, 둘, 셋!')}</b>`, 'win'); music('joy', true); up.f = t; } if (st === 'photo') { if (t > up.f + 1.1 && !shot) { kit.note(''); const a = project(X - R - 1.1, 1.7, Z), b = project(X + R + 1.1, 1.7, Z); shot = kit.snap((a[0] + b[0]) / 2, a[1], b[0] - a[0]); hero.cheer = 9; } if (t > up.f + 2.2) result(); }
    if (st === 'off' || !G) return; leaves(dt); ease(dt); if (/rake/.test(st)) pill(); paint(); draw(dt);
  }
  function draw(dt) {
    rakeM.position.set(rk.x, rk.up + (rk.go || hero.sp > 1 ? .02 : 0), rk.z); rakeM.rotation.set(-rk.up * .3, atan2(rk.x - hero.x, rk.z - hero.z), 0); if (st === 'stand') { rakeM.position.y = 0; }
    for (const h of hid) if (h.s === 1) { h.t += dt; const k = h.t; h.m.position.set(h.x, .3 + sin(min(1, k / .8) * PI * .5) * 1.7, h.z); h.m.rotation.set(0, k * 7, 0); h.m.scale.setScalar((h.gold ? 1.3 : 1.5) * min(1, k * 6) * clamp((1.25 - k) * 5, 0.001, 1)); if (k > 1.25) { h.s = 2; h.m.visible = false; } }
    const side = /stand|walk|ready|fly|splash$|hop|all/.test(st); if (side && st !== 'stand') for (const q of [...A, hog]) { const d = c.goto(q.b, q.px, q.pz, 5, dt), g = hypot(q.b.x - X, q.b.z - Z); if (g < R + .5) { q.b.x = X + (q.b.x - X) / g * (R + .5); q.b.z = Z + (q.b.z - Z) / g * (R + .5); } if (d < .12) { q.b.moving = false; turn(q.b, st === 'fly' ? -1 : -.5, dt * 7); if (!q.b.hop && random() < dt * (st === 'all' ? 1.6 : .35)) jump(q.b); } }
    for (const q of [...A, hog]) { c.drawAnimal(q.b, dt); kit.say(q, q.b.x, q === hog ? 1.35 : 1.95, q.b.z, dt, 66); }
  }

  /* ---------- 카메라 ---------- */
  // 점들이 화면의 빈 네모에 꽉 차도록 카메라를 놓는다. pit = 내려다보는 각
  function frame(P, pit, r, low, yaw = 0) {
    const w = innerWidth, h = innerHeight, sp = sin(pit), cp = cos(pit); let D = 20, x = P.reduce((s, p) => s + p[0], 0) / P.length, y = P.reduce((s, p) => s + p[1], 0) / P.length, z = P.reduce((s, p) => s + p[2], 0) / P.length;
    for (let k = 0; k < 16; k++) { let a = 1e9, b = -1e9, u = 1e9, v = -1e9; for (const [px, py, pz] of P) { const dx = px - x, dy = py - y, dz = pz - z, f = max(.5, D - dy * sp - dz * cp), sx = dx / f / T17 * h / 2, sy = -(dy * cp - dz * sp) / f / T17 * h / 2; a = min(a, sx); b = max(b, sx); u = min(u, sy); v = max(v, sy); } const s = max((b - a) / (r.r - r.l), (v - u) / (r.b - r.t)), m = D * T17 * 2 / h; x += ((a + b) / 2 - ((r.l + r.r) / 2 - w / 2)) * m; const e = (low ? v - (r.b - h / 2) : (u + v) / 2 - ((r.t + r.b) / 2 - h / 2)) * m; y -= e * cp; z += e * sp; D = clamp(D * mix(1, s, .8), 6, 60); }
    return { l: [x, y, z], e: [x + yaw * D, y + sp * D, z + cp * D] };
  }
  let camK = '', cam = null;
  function view(l, e) {
    if (st === 'off' || st === 'wait' || !G) return false; const v = tall(), w = innerWidth, h = innerHeight, s = /splash2|photo|card/.test(st) ? 'p' : /walk|ready|fly|splash|hop|all|dive/.test(st) ? 's' : 'r', id = s + w + 'x' + h + (s === 'r' ? '' : round(R * 4) / 4); if (id !== camK) {
      camK = id; const P = []; if (s === 'r') { for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; P.push([X + sin(a) * (RX() + .35), 0, Z + cos(a) * (RZ() + .3)]); if (cos(a) < -.3) P.push([X + sin(a) * RX(), 1.6, Z + cos(a) * RZ()]); } cam = frame(P, v ? .92 : .86, { l: v ? 6 : clamp(w * .19, 164, 240) + 18, r: w - (v ? 6 : 66), t: v ? 82 : 46, b: h - (v ? 104 : 8) }); }
      else if (s === 's') { const x0 = SX() - .85, x1 = X + R + 1.5, top = v ? 7 : 6.4; for (const x of [x0, x1]) P.push([x, 0, Z + R + 1.6], [x, top, Z]); cam = frame(P, .17, { l: 6, r: w - (v ? 6 : min(250, w * .3)), t: v ? 84 : 10, b: h - (v ? 104 : 14) }, true, v ? .13 : 0); } else { for (const x of [X - R - .7, X + R + .7]) P.push([x, .1, Z + 1], [x, 4.1, Z]); cam = frame(P, .13, { l: 8, r: w - 8, t: v ? 110 : 12, b: h - (v ? 130 : 58) }, true, v ? .13 : 0); }
    } l.set(...cam.l); e.set(...cam.e); return true;
  }
  function tap(e) { if (st === 'off') return false; if (!e) { if (st === 'ready') { if (!up.on) { up.on = true; up.t = 0; up.d = T; sfx.boing(); } else jumpOff(); } else if (st === 'fly') flip(); else if (st === 'all') together(); else if (st === 'rake') { for (const q of A) if (/warn|run/.test(q.m)) { caught(q); break; } } } return true; }
  return {
    start, stop, step, tap, view, go, card, near: () => null, press: () => [], get busy() { return st !== 'off'; }, get st() { return st; }, set st(v) { st = v; t = 0; }, get t() { return t; }, set t(v) { t = v; }, get A() { return A; }, get hog() { return hog; }, get rk() { return rk; }, get F() { return F; }, get N() { return N; }, get n() { return n; }, get R() { return R; }, get H() { return H; }, get whirl() { return whirl; }, get left() { return left; }, set left(v) { left = v; }, get up() { return up; }, get marks() { return marks; }, get acorns() { return acorns; }, get hid() { return hid; }, cm, power, sly, gust, twist, wake, caught, slap, jumpOff, flip, together, down, lift, go2(x, z) { rk.gx = x; rk.gz = z; idle = 0; },
    pose(m) {
      if (st === 'off' || !G) return; const b = m.b, g = m.g; let r = 0, sq = 1; if (/fly|dive/.test(st) && up) r = -up.a; if (st === 'splash' && up.mess) r = PI; if (st === 'ready' && up?.on) sq = 1 - .16 * min(1, up.t * 5) * (.55 + .45 * power()); g.rotation.z = r; if (r) { const h = 1.12; g.position.x += h * sin(r) * 1; g.position.y += h * (1 - cos(r)); } g.scale.set(1.2 * (2 - sq), 1.2 * sq, 1.2 * (2 - sq));
      if (/splash$/.test(st) && t < .75 || st === 'splash2' && t < .8) g.visible = false; if (!b.armR) return;
      if (st === 'rake' || st === 'in') { b.armR.rotation.set(-.95, 0, .22); b.armL.rotation.set(-.8, 0, -.22); b.foreR?.rotation.set(-.35, 0, 0); b.foreL?.rotation.set(-.5, 0, 0); } else if (/fly|dive/.test(st)) { const o = up.to - up.a > .05; b.armL.rotation.set(o ? -1.5 : 0, 0, o ? .3 : 2.4); b.armR.rotation.set(o ? -1.5 : 0, 0, o ? -.3 : -2.4); b.legL.rotation.set(o ? -1.2 : .3, 0, o ? 0 : .25); b.legR.rotation.set(o ? -1.2 : -.2, 0, o ? 0 : -.25); } else if (st === 'ready') { const q = up.on ? .9 : 0; b.armL.rotation.set(q, 0, .2); b.armR.rotation.set(q, 0, -.2); } else if (st === 'splash' && up.mess) { b.legL.rotation.set(sin(T * 11) * .5, 0, .3); b.legR.rotation.set(-sin(T * 11) * .5, 0, -.3); } else if (/splash|photo|card/.test(st)) { const w = sin(T * 8) * .15; b.armL.rotation.set(0, 0, 2.3 + w); b.armR.rotation.set(0, 0, -2.3 - w); }
    },
  };
}
