// 흔들흔들 배달: 머리 위에 짐을 이고 마을을 걸어 쪽지에 적힌 친구를 찾아간다. 갑자기 돌거나 바람이 불면 휘청! 짐마다 조심할 것이 다르다
import * as THREE from '../vendor/three.module.min.js';
import { MAT } from '../models.js';
import { tr } from '../lang.js';
import { rnd, pick, clamp } from '../quest/kit.js';
import { TALL, COLS, loadGeo, baseGeo, topGeo, arrowGeo } from './askart.js';
const { hypot, atan2, sin, cos, min, max, abs, PI, round } = Math;
/* k 돌아오는 힘, d 잦아드는 힘, g 걸음에 휘청이는 정도, lim 넘어지는 기울기, max 빠르기, soft 걸음이 바뀌는 빠르기, gust 바람 */
const LOADS = {
  book: { k: 30, d: 2.8, g: .37, lim: .3, max: 5.5, soft: 6.5, gust: 5.4, again: 1, ask: '책을 돌려주러 가야 하는데, 이렇게 높이 쌓여 버렸어. 대신 가져다줄래?', tip: '갑자기 돌지 않으면 안 흔들려!' },
  jelly: { k: 21, d: 1.1, g: .3, lim: .37, max: 5.9, soft: 6, gust: 4.2, again: 1, ask: '방금 만든 탱글탱글 푸딩이야! 무너지지 않게 가져다줄래?', tip: '출렁출렁할 때는 잠깐 멈춰서 기다려!' },
  bloon: { max: 6.6, soft: 7, gust: 3.4, ask: '깜짝 선물로 풍선을 준비했어! 하나도 놓치지 말고 가져다줄래?', tip: '바람이 불면 꼭 멈춰 서야 해!' },
  scoop: { k: 27, d: 2.3, g: .33, lim: .33, max: 6.1, soft: 6.5, gust: 4.6, melt: 13, ask: '아이스크림 탑이야! 녹기 전에 가져다줄래?', tip: '너무 천천히 가면 녹아 버려!' },
};
const ORDER = ['book', 'jelly', 'bloon', 'scoop'];
/* 쪽지에 적힌 수수께끼: 가게와 자리를 지키는 친구 */
const RIDDLE = {
  dress: '빨간 모자를 쓰고 커다란 거울 옆에 서 있는 야옹이', deco: '울타리와 의자를 파는, 볼이 빵빵한 친구', post: '편지가 가득한 곳에서 뒤뚱뒤뚱 걷는 친구', dex: '삼백 살 할아버지 곁을 지키는, 등이 따가운 친구',
  lake: '등에 집을 지고 물가에 사는 친구', farm: '채소밭 옆에 있는, 꼬리가 아주 통통한 친구', fair: '커다란 바퀴가 도는 곳에서 꼬리를 흔드는 친구', shop: '날마다 새 물건을 가져오는, 귀가 뾰족한 친구',
  fest: '계절이 바뀌는 나무를 돌보는, 뿔이 있는 친구', fash: '무대 옆에 서 있는 몽실몽실한 친구', plaza: '모험이 시작되는 곳에 있는, 수염이 멋진 친구',
};
const WRONG = ['나한테 온 게 아닌 것 같은데? 쪽지를 다시 읽어 봐!', '어? 나는 기다린 게 없는걸!', '흠… 쪽지에 적힌 건 내가 아니야.'], THANK = ['우아, 고마워! 기다리고 있었어!', '하나도 안 망가졌네! 최고야!', '정말 여기까지 들고 왔구나!'], CHEER = ['우아, 조심조심!', '진짜 높다!', '힘내! 거의 다 왔어!'];
const HEAD = new THREE.Vector3(), V = new THREE.Vector3(), M = new THREE.Matrix4(), RAY = new THREE.Vector3();

export function makeBox(c, P) {
  const { S, hero, sfx, burst, jump, turn } = c; let on = false, kind = 'book', L = null, count = 4, stops = [], at = 0, stack = [], drops = [], loose = [], gone = 0, fell = 0, l = [0, 0], v = [0, 0], topY = 1.95, root = null, base = null, crown = null, strings = null, arrow = null, hint = false, t = 0, T = 0, gust = null, gustT = 9, over = 0, calm = 0, melt = 0, box = null, st = '', giving = [], wrong = 0, cheers = 0, plan0 = null, total = 0, said = 0, wob = 0, hand = new THREE.Vector3(), cheerT = 0;
  const roam = { max: 6, soft: 6, push: [0, 0], kick(dx, dz) { if (L.g) { v[0] -= dx * L.g; v[1] -= dz * L.g; } } };
  /* 무엇을 누구에게 */
  function plan(n) {
    kind = ORDER[n % 4]; L = LOADS[kind]; count = min(6, 4 + (n >> 2)) + (kind === 'bloon' ? 1 : 0); const many = n < 1 || kind === 'scoop' && n < 4 ? 1 : n < 5 || kind === 'scoop' ? 2 : 3, W = c.crew().filter(a => a.job !== P.who.job && a.kind !== P.who.kind && RIDDLE[a.job]).map(a => ({ a, d: hypot(a.x - hero.x, a.z - hero.z) })), lo = n ? 14 : 9, hi = n ? 60 : 32; stops = []; let x = hero.x, z = hero.z;
    for (let i = 0; i < many; i++) { const Q = W.filter(q => !stops.includes(q.a)).map(q => [q.a, hypot(q.a.x - x, q.a.z - z)]).filter(q => q[1] > 7), R = Q.filter(q => i ? q[1] < 34 : q[1] > lo && q[1] < hi), a = pick(R.length ? R : Q)[0]; stops.push(a); x = a.x; z = a.z; } plan0 = { n };
  }
  const words = () => tr(L.ask);
  /* 머리에서 가장 높은 곳: 모자나 귀 위에 얹는다 */
  function measure() { const g = hero.m.g, h = hero.m.b.head; g.updateMatrixWorld(true); h.getWorldPosition(HEAD); let y = HEAD.y + .5; g.traverseVisible(o => { const p = o.isMesh && o.geometry?.attributes.position; if (!p || !o.getVertexPosition) return; const s = max(1, p.count / 2600 | 0); for (let i = 0; i < p.count; i += s) { o.getVertexPosition(i, V); V.applyMatrix4(o.matrixWorld); if (abs(V.x - HEAD.x) < .2 && abs(V.z - HEAD.z) < .2 && V.y > y) y = V.y; } }); M.copy(h.matrixWorld).invert(); V.set(HEAD.x, min(y, HEAD.y + 1.5) - .03, HEAD.z).applyMatrix4(M); return V.clone(); }
  let topL = null;
  function begin(n) {
    on = true; st = 'carry'; t = 0; at = 0; stack = []; drops = []; loose = []; giving = []; gone = fell = wrong = 0; l = [0, 0]; v = [0, 0]; hint = false; gust = null; gustT = rnd(6, 9); over = calm = 0; melt = 0; cheers = 0; said = 0; total = count; roam.max = L.max; roam.soft = L.soft; roam.push = [0, 0]; topL = measure();
    root = new THREE.Group(); P.add(root); if (kind !== 'bloon') { base = mesh(c.G3('ask_base_' + kind, () => baseGeo(kind))); root.add(base); } else { base = null; strings = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 6 * 6), 3)), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9 })); strings.userData.own = true; strings.userData.sky = 1; strings.frustumCulled = false; P.add(strings); }
    for (let i = 0; i < count; i++) stack.push(item(i)); crown = null; if (kind === 'jelly' || kind === 'scoop') { crown = mesh(c.G3('ask_top_' + kind, () => topGeo(kind))); root.add(crown); }
    arrow = new THREE.Mesh(c.G3('ask_arrow', arrowGeo), new THREE.MeshBasicMaterial({ color: '#ff5f8f', transparent: true, opacity: .92, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide })); arrow.renderOrder = 6; arrow.userData.sky = 1; arrow.visible = false; P.add(arrow);
    box = P.ui('abox', `<button class="askn" aria-label="${tr('쪽지')}"><img alt="" src="${c.thumb('mk', 'mail')}"><span><small></small><b></b></span></button><div class="askd"></div><button class="btn sun askg" hidden>${tr('건네주기')}</button>`); box.querySelector('.askn').onclick = () => { hint = !hint; sfx.pop(); note(); }; box.querySelector('.askg').onclick = give; note(); tally(); P.note(tr(L.tip), '', 4.5); place(0); sfx.friend(4);
  }
  const mesh = g => { const m = new THREE.Mesh(g, MAT.soft); m.castShadow = true; return m; };
  function item(i) { const m = mesh(c.G3('ask_' + kind + (i % COLS[kind].length), () => loadGeo(kind, i % COLS[kind].length))); (kind === 'bloon' ? P : root).add(m); return { i, m, tw: rnd(-.14, .14), x: 0, y: 0, z: 0, a: i * 2.4, sw: 0 }; }
  const goal = () => stops[at], inOne = () => Math.ceil(stack.length / (stops.length - at));
  function note() { const q = box.querySelector('.askn'), a = goal(); q.querySelector('small').textContent = tr(hint ? '화살표를 따라가요!' : '누구에게 가져다줄까요? (누르면 힌트)'); q.querySelector('b').textContent = hint ? tr('{0}에 있는 {1}', tr(c.nameAt(a.job)), c.nameOf(a.kind)) : tr(RIDDLE[a.job]); q.querySelector('img').src = hint ? c.thumb('a', a.kind) : c.thumb('mk', 'mail'); q.classList.toggle('on', hint); /* 쪽지가 세 줄이 되면 짐 표시도 내려간다 */ box.querySelector('.askd').style.top = q.offsetTop + q.offsetHeight + 9 + 'px'; }
  function tally() { box.querySelector('.askd').innerHTML = Array.from({ length: total }, (_, i) => `<i class="${kind} ${i < total - gone - delivered ? '' : i < total - gone ? 'ok' : 'no'}" style="--c:${COLS[kind][i % COLS[kind].length]}"></i>`).join('') + (L.melt ? '<em><b></b></em>' : ''); }
  let delivered = 0, lastDt = 1 / 60;

  /* ---------- 짐이 흔들리는 모습 ---------- */
  function place(dt) {
    if (!root) return; const hY = i => (base ? kind === 'book' ? .1 : kind === 'jelly' ? .12 : .16 : 0) + i * TALL[kind]; root.position.copy(HEAD); if (base) base.rotation.y = hero.a;
    if (kind !== 'bloon') { stack.forEach((q, i) => { const h = (hY(i + .5)) * .92, w = h ** 1.45; q.m.position.set(l[0] * w, hY(i) - (l[0] ** 2 + l[1] ** 2) * w * .3, l[1] * w); q.m.rotation.set(l[1] * h * 1.1, hero.a + q.tw, -l[0] * h * 1.1, 'XZY'); if (kind === 'jelly') { const s = 1 + clamp(hypot(...v) * .045, 0, .09) * sin(T * 17 + i); q.m.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); } }); if (crown) { const n = stack.length, h = hY(n) * .92, w = h ** 1.45; crown.visible = n > 0; crown.position.set(l[0] * w, hY(n) - .02, l[1] * w); crown.rotation.set(l[1] * h, hero.a, -l[0] * h, 'XZY'); } return; }
    /* 풍선: 손끝에서 끈이 휘며 하늘로 */ const A = strings.geometry.attributes.position; let k = 0; const all = [...stack, ...loose]; for (const q of all) { if (!q.off) { const n = stack.length, e = q.a, r = n > 1 ? .5 : 0, wx = (roam.push[0] || 0) * .16 - (P.vel()[0]) * .09, wz = (roam.push[1] || 0) * .16 - P.vel()[1] * .09, tx = hand.x + cos(e) * r + wx + sin(T * 1.3 + e) * .07, ty = hand.y + 1.45 + (q.i % 3) * .3 + sin(T * 1.7 + e) * .05 - hypot(wx, wz) * .4, tz = hand.z + sin(e) * r * .8 + wz, u = dt ? 1 - Math.exp(-dt * 7) : 1; q.x += (tx - q.x) * u; q.y += (ty - q.y) * u; q.z += (tz - q.z) * u; }
      q.m.position.set(q.x, q.y, q.z); const lx = q.x - (q.off ? q.x : hand.x), lz = q.z - (q.off ? q.z : hand.z); q.m.rotation.set(clamp(lz * .35, -.5, .5), 0, clamp(-lx * .35, -.5, .5)); const bx = q.off ? q.x + sin(T * 3 + q.a) * .12 : hand.x, by = q.off ? q.y - 1.3 : hand.y, bz = q.off ? q.z : hand.z; for (let i = 0; i < 6; i++) for (const s of [i / 6, (i + 1) / 6]) { const o = sin(s * PI) * .1; A.setXYZ(k++, bx + (q.x - bx) * s + sin(q.a + T) * o, by + (q.y - by) * s, bz + (q.z - bz) * s + cos(q.a + T) * o); } }
    strings.geometry.setDrawRange(0, k); A.needsUpdate = true;
  }
  /* 맨 위 짐이 떨어진다 */
  function fall() {
    const q = stack.pop(); if (!q) return; fell++; q.m.getWorldPosition(V); root.remove(q.m); P.add(q.m); q.x = V.x; q.y = V.y; q.z = V.z; const n = hypot(...l) || 1; q.vx = l[0] / n * 2 + P.vel()[0] * .5; q.vz = l[1] / n * 2 + P.vel()[1] * .5; q.vy = 2.2; q.t = 0; q.st = 'air'; q.m.scale.setScalar(1); drops.push(q); l[0] *= .35; l[1] *= .35; v = [0, 0]; calm = 1.1; over = 0; sfx.squeak(); hero.sp *= .5;
    if (!L.again) { gone++; tally(); } else if (!said) { said = 1; P.note(tr('앗, 떨어졌어! 가까이 가면 다시 올릴 수 있어.'), '', 3.4); } if (!stack.length && !drops.some(d => L.again) && L.melt) sad();
  }
  function stepDrops(dt) {
    for (let i = drops.length - 1; i >= 0; i--) { const q = drops[i]; q.t += dt;
      if (q.st === 'air') { q.vy -= 15 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.m.rotation.x += dt * 5; q.m.rotation.z += dt * 3; if (q.y < .02) { q.y = .02; if (!L.again) { q.st = 'flat'; q.t = 0; q.m.rotation.set(0, q.a, 0); sfx.drip(); burst(q.x, .2, q.z, 9, 'drop', [COLS[kind][q.i % COLS[kind].length], '#ffffff'], 2.6, .16); } else if (q.vy < -2.4) { q.vy *= -.35; q.vx *= .4; q.vz *= .4; kind === 'jelly' ? sfx.boing() : sfx.knock(1); } else { q.st = 'down'; q.t = 0; q.m.rotation.set(0, q.a, 0); /* 물이나 벽 안에 떨어지면 손이 닿는 곳으로 */ const d = hypot(q.x - hero.x, q.z - hero.z); if (d > 2.4 || !c.open(q.x, q.z)) { q.x = hero.x + (q.x - hero.x) / (d || 1) * .9; q.z = hero.z + (q.z - hero.z) / (d || 1) * .9; } } } }
      else if (q.st === 'flat') { const s = min(1, q.t * 5); q.m.scale.set(1 + s * .5, max(.12, 1 - s), 1 + s * .5); if (q.t > 3) q.m.scale.multiplyScalar(max(.01, 1 - (q.t - 3) * 1.6)); if (q.t > 3.6) { q.m.removeFromParent(); drops.splice(i, 1); continue; } }
      else { q.m.rotation.y += dt * .8; q.y = .06 + abs(sin(T * 3 + q.a)) * .1; if (q.t > .3 && hypot(q.x - hero.x, q.z - hero.z) < 1.15 && st === 'carry') { drops.splice(i, 1); q.m.removeFromParent(); root.add(q.m); stack.push(q); calm = .5; sfx.pop(); burst(hero.x, 2.4, hero.z, 5, 'star', undefined, 2, .13); continue; } }
      q.m.position.set(q.x, q.y, q.z); }
  }
  /* 끈이 풀린 풍선: 날아가기 전에 톡 누르면 잡는다 */
  function slip() { const q = stack.pop(); if (!q) return; q.off = 1; q.t = 0; q.vx = (roam.push[0] || 0) * .25 + rnd(-.3, .3); q.vz = (roam.push[1] || 0) * .12; loose.push(q); sfx.squeak(); if (!said) { said = 1; P.note(tr('풍선이 풀렸어! 얼른 톡 눌러서 잡아!'), 'hot', 3); } }
  function stepLoose(dt) { for (let i = loose.length - 1; i >= 0; i--) { const q = loose[i]; q.t += dt; const u = max(0, q.t - .8); q.x += q.vx * dt; q.z += q.vz * dt; q.y += dt * (.25 + u * .7); if (q.t > 4.6) { loose.splice(i, 1); gone++; q.m.removeFromParent(); tally(); sfx.no(); if (!stack.length && !loose.length) sad(); } } }
  function down(x, y) {
    if (kind !== 'bloon' || !loose.length) return false; let b = null, bd = 72; for (const q of loose) { const p = c.project(q.x, q.y + .45, q.z), d = hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = q; } } if (!b) return false; loose.splice(loose.indexOf(b), 1); b.off = 0; stack.push(b); sfx.friend(5); burst(b.x, b.y + .4, b.z, 9, 'star', undefined, 2.6, .16); fell++; return true;
  }

  /* ---------- 건네주기 ---------- */
  const nigh = () => { let b = null, bd = 2.9; for (const a of c.crew()) { const d = hypot(a.x - hero.x, a.z - hero.z); if (a.m.visible && d < bd) { bd = d; b = a; } } return b; };
  function give() {
    if (st !== 'carry') return; const a = nigh(); if (!a) return; if (a !== goal()) { wrong++; a.say = 3.2; a.tag.textContent = tr(pick(WRONG)); turn(a, atan2(hero.x - a.x, hero.z - a.z), 1); a.tw = .8; sfx.no(); return; }
    if (drops.some(q => q.st !== 'flat')) { P.note(tr('떨어진 짐이 남아 있어! 먼저 주워 줘.'), '', 2.6); sfx.no(); return; }
    const n = max(1, inOne()); st = 'give'; t = 0; P.halt(); hero.a = atan2(a.x - hero.x, a.z - hero.z); giving = []; for (let i = 0; i < n && stack.length; i++) { const q = stack.pop(); if (kind === 'bloon') { giving.push({ q, a, x0: q.x, y0: q.y, z0: q.z, d: i * .14 }); } else { q.m.getWorldPosition(V); root.remove(q.m); P.add(q.m); giving.push({ q, a, x0: V.x, y0: V.y, z0: V.z, d: i * .16 }); } } if (!stack.length && crown) crown.visible = false; box.querySelector('.askg').hidden = true; roam.max = 0; jump(a); sfx.friend(3);
  }
  function stepGive(dt) {
    let left = 0; for (const g of giving) { const k = clamp((t - g.d) / .5, 0, 1); if (k < 1) left++; const q = g.q, a = g.a; q.x = g.x0 + (a.x - g.x0) * k; q.z = g.z0 + (a.z + .2 - g.z0) * k; q.y = kind === 'bloon' ? g.y0 + (2.3 - g.y0) * k : g.y0 + (.9 - g.y0) * k + sin(k * PI) * 1; q.off = kind === 'bloon'; q.m.position.set(q.x, q.y, q.z); if (kind !== 'bloon') q.m.scale.setScalar(1 - max(0, k - .75) * 4 * .98); if (k >= 1 && !g.ok) { g.ok = 1; delivered++; sfx.note(72 + delivered * 2, .2); burst(a.x, 1.5, a.z, 4, 'heart', ['#ff6f91', '#ffb3c6'], 2, .17); if (kind !== 'bloon') q.m.visible = false; tally(); } }
    if (!left && st === 'give') { const a = giving[0]?.a || goal(); st = 'thank'; t = 0; a.say = 3.4; a.tag.textContent = tr(pick(THANK)); jump(a); hero.cheer = 1.4; sfx.cheer(); }
  }
  function next() { for (const g of giving) if (kind !== 'bloon') g.q.m.removeFromParent(); else { g.q.fly = 1; } if (kind === 'bloon') { for (const g of giving) g.q.m.removeFromParent(); } giving = []; at++; if (at >= stops.length || !stack.length) return finish(); st = 'carry'; roam.max = L.max; hint = false; note(); P.note(tr('다음 쪽지가 있어! 남은 짐은 {0}개야.', stack.length), '', 3.2); sfx.friend(4); }
  function sad() { if (st === 'end') return; st = 'end'; t = 0; P.halt(); roam.max = 0; box.querySelector('.askg').hidden = true; P.note(tr('모두 사라져 버렸어… 그래도 괜찮아!'), '', 3); }
  function finish() { st = 'end'; t = 0; roam.max = 0; box.querySelector('.askg').hidden = true; }
  function result() {
    on = false; const lost = total - delivered, good = L.again ? fell : lost, n3 = !delivered ? 1 : good === 0 ? 3 : good < 3 && lost < total * .6 ? 2 : 1, g = { [P.who.kind]: n3 }; for (const a of stops.slice(0, at)) if (a.kind !== P.who.kind) g[a.kind] = max(1, n3 - 1);
    P.done({ n3, gain: g, title: tr(n3 > 2 ? '완벽한 배달이에요!' : delivered ? '배달 끝! 수고했어요!' : '다음에는 꼭 해낼 거예요!'), sub: tr('{0}개 가운데 {1}개를 전했어요.', total, delivered) + (L.again && fell ? ' ' + tr('떨어뜨린 건 {0}번!', fell) : '') });
  }

  function step(dt) {
    lastDt = dt; t += dt; T += dt; if (st === 'carry') {
      if (L.g) { const a = v, w = hypot(...l) > .5 * L.lim; for (let i = 0; i < 2; i++) { const h = dt / 2; for (const j of [0, 1]) { a[j] += (-L.k * l[j] - L.d * a[j] + (roam.push[j] ? L.gust * Math.sign(gust.dir[j]) * abs(gust.dir[j]) * .9 : 0) + (hero.sp > 1 ? sin(T * 9 + j * 1.6) * .32 : 0)) * h; l[j] += a[j] * h; } } const n = hypot(...l); if (n > L.lim * 1.5) { l[0] *= L.lim * 1.5 / n; l[1] *= L.lim * 1.5 / n; } calm = max(0, calm - dt); if (n > L.lim && !calm) { over += dt; if (over > .16) fall(); } else over = max(0, over - dt * 2); if (n > L.lim * .72 && T - wob > 1.1) { wob = T; sfx.boing(); burst(HEAD.x + l[0], HEAD.y + stack.length * TALL[kind] * .8, HEAD.z, 2, 'drop', ['#8fd0ff'], 1.8, .15); } }
      /* 쪽지를 읽는 동안은 녹지 않는다. 걷기 시작하면 녹는다 */ if (L.melt && stack.length && (melt || hero.sp > 1.2 && t > 1)) { melt += dt / L.melt; const b = box.querySelector('.askd em b'); if (b) b.style.width = 100 - melt * 100 + '%'; if (Math.random() < dt * 3 * melt) burst(HEAD.x + rnd(-.3, .3), HEAD.y + .2, HEAD.z + .2, 1, 'drop', [COLS.scoop[(stack.length - 1) % 6]], .6, .12); if (melt >= 1) { melt = 0; const q = stack.pop(); root.remove(q.m); gone++; tally(); sfx.drip(); burst(HEAD.x, HEAD.y + stack.length * TALL.scoop + .2, HEAD.z, 10, 'drop', [COLS.scoop[q.i % 6], '#ffffff'], 1.6, .16); if (!stack.length) sad(); else P.note(tr('한 덩이가 녹았어! 서둘러!'), 'hot', 2); } }
      windy(dt); const a = nigh(), b = box.querySelector('.askg'); if (b.hidden === !!a) { b.hidden = !a; if (a) sfx.pop(); } /* 지나가던 친구들이 응원한다 */ if ((cheerT -= dt) < 0) { cheerT = 2; const q = c.homeA().find(q => q !== P.who && q !== c.mate() && q.x < 400 && q.say <= 0 && hypot(q.x - hero.x, q.z - hero.z) < 5); if (q && cheers < 4) { cheers++; cheerT = 7; q.said = true; P.say(q, tr(pick(CHEER)), 2); jump(q); } }
      /* 떨어진 짐을 두고 멀리 왔으면 짐 쪽을, 아니면 받는 친구 쪽을 가리킨다 */ const dr = drops.find(q => q.st === 'down' && hypot(q.x - hero.x, q.z - hero.z) > 2.2); arrow.visible = hint || !!dr; if (arrow.visible) { const g = dr || goal(), e = atan2(g.x - hero.x, g.z - hero.z), u = 1.5 + sin(T * 5) * .12; arrow.position.set(hero.x + sin(e) * u, .09, hero.z + cos(e) * u); arrow.rotation.y = e; }
    } else if (st === 'give' || st === 'thank' && t < 1) { arrow.visible = false; const a = giving[0]?.a || goal(); /* 받는 친구가 가려지지 않게 옆으로 살짝 비켜 선다 */ if (a) { const s = hero.x < a.x ? -1 : 1, x = a.x + s * 1.35, z = a.z + .5; if (c.open(x, z)) { const k = 1 - Math.exp(-dt * 5); hero.x += (x - hero.x) * k; hero.z += (z - hero.z) * k; } turn(hero, atan2(a.x - hero.x, a.z - hero.z), dt * 9); } if (st === 'give') stepGive(dt); else if (t > 1.5) next(); } else if (st === 'thank') { if (t > 1.5) next(); } else if (st === 'end') { arrow.visible = false; if (t > (delivered ? .5 : 2) && on) result(); }
    if (st !== 'carry') { l[0] *= 1 - min(1, dt * 5); l[1] *= 1 - min(1, dt * 5); roam.push = [0, 0]; } stepDrops(dt); stepLoose(dt); 
  }
  /* 바람: 휘이잉 소리가 먼저 나고, 조금 뒤에 분다. 멈춰 서면 괜찮다 */
  function windy(dt) {
    if (!gust) { if (plan0.n < 1 && kind !== 'bloon') return; if ((gustT -= dt) < 0) { const e = rnd(-.5, .5) + (Math.random() < .5 ? 0 : PI); gust = { t: 0, dir: [cos(e), sin(e) * .6], n: 0 }; sfx.rustle(); P.note(`<b>${tr('바람이다! 멈춰!')}</b>`, 'hot', 2.6); } return; }
    gust.t += dt; const u = gust.t, on1 = u > .95 && u < 2.5; if (Math.random() < dt * (on1 ? 26 : 9)) burst(hero.x - gust.dir[0] * rnd(3, 6) + rnd(-1, 1), rnd(.6, 3), hero.z + rnd(-3, 3), 1, 'leaf', ['#ffffff', '#c2ee8a', '#ffc2d4'], 1.4, .16, { l: 1.1, g: .3 }); if (on1 && !gust.go) { gust.go = 1; sfx.puff?.(); }
    roam.push = on1 ? [gust.dir[0] * (kind === 'bloon' ? 1.7 : .8), gust.dir[1] * .8] : [0, 0]; if (on1 && kind === 'bloon' && P.vel && hero.sp > 2.6) { gust.n += dt; if (gust.n > .4) { gust.n = -.35; slip(); } } if (u > 3) { gust = null; gustT = rnd(5.5, 9); roam.push = [0, 0]; }
  }
  function pose(m) {
    if (!on) return; const b = m.b, R = (j, x, y, z) => b[j]?.rotation.set(x, y, z), w = clamp(l[0] * cos(hero.a) - l[1] * sin(hero.a), -.5, .5), e = sin(T * 7) * .04; if (st === 'carry' || st === 'give' && giving.length) { if (kind === 'bloon') { R('armR', -.25, 0, -2.35 + e); R('foreR', 0, 0, -.15); } else { R('armL', 0, 0, 1.25 + w * 1.2 + e); R('armR', 0, 0, -1.25 + w * 1.2 + e); R('foreL', 0, 0, .12); R('foreR', 0, 0, -.12); b.body.rotation.z += w * .35; b.head.rotation.set(0, 0, 0); } }
    m.g.updateMatrixWorld(true); HEAD.copy(topL); b.head.localToWorld(HEAD); hand.set(0, -.3, 0); b.foreR.localToWorld(hand); place(lastDt);
  }
  return {
    name: '흔들흔들 배달', how: '머리에 짐을 이고, 쪽지에 적힌 친구를 찾아가요.', plan, words, begin, step, down, pose, press: () => give(), get roam() { return roam; }, get st() { return st; }, get stack() { return stack; }, get stops() { return stops; }, get goal() { return goal(); }, get face() { return st === 'end' ? null : goal(); }, get lean() { return hypot(...l); }, get drops() { return drops; }, get loose() { return loose; }, get gust() { return gust; }, get kind() { return kind; }, give, get got() { return delivered; }, get fell() { return fell; }, get gone() { return gone; }, set load(k) { kind = k; L = LOADS[k]; }, set count(n) { count = n; },
    end() { on = false; st = ''; arrow?.material.dispose(); root = base = crown = strings = arrow = box = null; stack = []; drops = []; loose = []; giving = []; delivered = 0; hero.cheer = 0; roam.push = [0, 0]; for (const a of c.crew()) a.say = min(a.say, 2); },
  };
}
