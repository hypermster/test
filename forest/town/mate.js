// 단짝 친구와 보물 산책: 친구 하나를 골라 같이 걷는다. 친구가 킁킁 냄새를 맡아 뜨거운지 차가운지 알려 주고, 찾으면 흙을 쓱쓱 문질러 파낸다
import * as THREE from '../vendor/three.module.min.js';
import { Clay, SHAPES, MAT } from '../models.js';
import { tr } from '../lang.js';
import { dayNo } from '../daily.js';
import { rnd, clamp, mix, pick, RAIN } from '../quest/kit.js';
import { GEMS, SETS, GEMPRIZE, gemGeo } from './gems.js';
const { sin, cos, hypot, atan2, PI, min, max } = Math, TAU = PI * 2, COUNT = 5, PAY = [0, 6, 12, 25], RATE = [0, 10, 5, 2], HEAT = [26, 15, 8.5, 4.6, 2.1], BROWN = ['#b98a5c', '#a87848', '#c59a6c', '#96683c'];
// 친구마다 잘하는 것이 하나씩 있다
const SKILL = { puppy: 'nose', fox: 'nose', bear: 'nose', rabbit: 'feet', deer: 'feet', unicorn: 'feet', squirrel: 'luck', hamster: 'luck', hedgehog: 'luck' };
const CAN = { nose: '코가 좋아서 멀리서도 냄새를 맡아요!', feet: '같이 걸으면 발걸음이 빨라져요!', luck: '귀한 보물을 더 잘 찾아요!', rich: '별을 더 많이 주워 와요!' };
const skill = k => SKILL[k] || 'rich', RISE = ['', '', '킁킁… 무슨 냄새가 나요!', '점점 따뜻해져요!', '뜨거워요! 이 근처예요!', '여기예요, 여기!'];

export function makeMate(c) {
  const { S, hero, sfx, burst, turn, hint, goto, jump, $ } = c; if (!S.dig?.n) S.dig = { d: -1, f: [], n: {} };
  let a = null, pits = [], path = [], lv = 0, pit = null, st = 'off', t = 0, T = 0, poke = null, pokeT = 0, tag = null, ping = 0, still = 0, trail = 0, askT = 12, clods = [], heap, soil, gem = null, kind = '', gone = 0, last = null, idle = 0, rubT = 0, worm = null, host = null, card = null, fresh = false, next = [];
  const O = new THREE.Object3D(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0), left = () => pits.filter(p => !p.done).length, found = () => Object.keys(S.dig.n).filter(k => GEMS[k]).length;

  /* ---------- 보물이 숨는 자리: 날마다 다섯 군데 ---------- */
  const fits = (x, z, k) => { const A = c.at, near = (q, r) => hypot(q[0] - x, q[1] - z) < r; if (!c.open(x, z) || near(A.plaza, 8.6) || near(A.fair, 10.6) || near(A.farm, 7.4) || near(A.lake, 9.4) || near(A.stage, 5.2) || near(A.shop, 4.2) || near(A.picnic, 4) || near(A.camp, 4)) return false; const e = c.road(x, z); if (e < 1.9 || e > (k ? 9 : 6.5)) return false; return c.hard.every(q => hypot(q.x - x, q.z - z) > q.r + 1.5 && !(Math.abs(q.x - x) < q.r + 1.7 && q.z > z && q.z - z < 6.4)) && c.spots.every(s => hypot(s.x - x, s.z - z) > 2.8) && c.trees().every(p => hypot(p.x - x, p.z - z) > (k ? 3 : 3.8) && !(Math.abs(p.x - x) < 2.8 && p.z > z && p.z - z < 5.6)); };
  function place() {
    const d = dayNo(); if (S.dig.d !== d) { S.dig.d = d; S.dig.f = Array(COUNT).fill(0); } let x = Math.imul(d + 31, 0x9e3779b1) >>> 0 || 7; const r = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; pits = [];
    for (let i = 0; i < COUNT; i++) { let b = null; for (let n = 0; n < 900 && (!b || !i && n < 300); n++) { const q = r() * TAU, l = c.R + 1.5 + r() * (c.L - c.R - 9), u = sin(q) * l, v = cos(q) * l; if (pits.some(o => hypot(o.x - u, o.z - v) < (n < 300 ? 12 : n < 600 ? 7 : 4)) || !fits(u, v, n > 600)) continue; const k = i ? 0 : hypot(u, v - 14); if (!b || k < b.k) b = { x: u, z: v, k }; } if (b) pits.push({ x: b.x, z: b.z, i, done: !!S.dig.f[i] }); }
  }
  const bloom = p => { const m = new THREE.Mesh(c.G3('tw_bloom', () => { const b = new Clay().add('ball', '#b98a5c', [0, .02, 0], [.62, .09, .54]); for (const [x, z, h, q] of [[0, .05, .5, '#ff8fb8'], [.27, -.05, .36, '#ffd24a'], [-.25, -.08, .4, '#b79af0']]) { b.add('stem', '#5cae5a', [x, h / 2, z], [.022, h, .022]).add('mid', '#7cc668', [x + .07, h * .4, z], [.08, .025, .04], [0, 0, .5]); for (let k = 0; k < 5; k++) { const e = k / 5 * TAU; b.add('mid', q, [x + cos(e) * .085, h + .02, z + sin(e) * .085], [.065, .035, .065]); } b.add('mini', '#fff3b8', [x, h + .05, z], [.045, .035, .045]); } return b.build(); }), MAT.soft); m.position.set(p.x, 0, p.z); c.add(m); p.m = m; return m; };
  function start() {
    st = 'off'; a = null; path = []; lv = 0; poke = null; still = 0; askT = T + 9; place(); for (const p of pits) if (p.done) bloom(p);
    heap = new THREE.InstancedMesh(c.G3('tw_clod', () => new Clay().add('mid', '#ffffff', [0, 0, 0], [1, .82, .94]).add('mid', '#f6f0ea', [.3, .22, .2], .72).add('mid', '#ffffff', [-.34, .1, -.22], .74).add('mid', '#f0e8e0', [-.08, -.08, .36], .7).build()), MAT.soft, 60); heap.castShadow = true; heap.frustumCulled = false; heap.visible = false; const col = new THREE.Color(); for (let i = 0; i < 60; i++) { heap.setColorAt(i, col.set(BROWN[i % 4])); heap.setMatrixAt(i, HIDE); } c.add(heap);
    soil = new THREE.Mesh(c.G3('tw_soil', () => { const b = new Clay().add('ball', '#a87848', [0, .01, 0], [1.42, .1, 1.3]).add('ball', '#7f5632', [0, .075, 0], [1.06, .06, .96]).add('ball', '#6a4527', [0, .1, 0], [.8, .05, .72]); for (let k = 0; k < 20; k++) { const e = k / 20 * TAU; b.add('lo', BROWN[k % 4], [cos(e) * (1.22 + sin(k * 5) * .08), .07, sin(e) * (1.12 + sin(k * 5) * .08)], [.16 + sin(k * 3) * .04, .1, .15]); } return b.build(); }), MAT.soft); soil.receiveShadow = true; soil.visible = false; c.add(soil);
    worm = new THREE.Mesh(c.G3('tw_worm', () => new Clay().limb('#ff9fae', [[0, -.2, 0, .07], [.02, .04, 0, .072], [-.02, .22, 0, .07], [.03, .38, .02, .078]], 18, 10).add('ring', '#f07f95', [0, .06, 0], [.075, .075, .3], [1.57, 0, 0]).pair('mini', '#3a2a33', [.035, .42, .085], .016).add('smile', '#3a2a33', [.03, .375, .085], [.03, .022, .03], [0, 0, PI]).build()), MAT.soft); worm.visible = false; c.add(worm);
    tag = c.bubble(Array(5).fill(c.icon('paw')).join('')); tag.classList.add('sniff');
  }
  function stop() { if (st !== 'off') { st = 'off'; hideCard(); } heap?.dispose(); a = null; tag = null; gem = null; }

  /* ---------- 같이 걷기 ---------- */
  function join(q) {
    if (a) part(true); S.mate = q.kind; a = q; path = []; lv = 0; still = 0; jump(q); hero.cheer = 1; sfx.friend(5); burst(q.x, 1.6, q.z, 16, 'heart', ['#ff6f91', '#ffb3c6', '#ffd24a'], 3.4, .18); poke = null; c.save();
    say(q, tr('좋아요, 같이 가요!')); hint(tr('{0} 짝꿍이 되었어요. {1}', c.nameOf(q.kind), tr(CAN[skill(q.kind)])), 4.6); if (left()) setTimeout(() => { if (a === q && st === 'off' && !c.busy() && c.calm()) hint(tr('발바닥이 많이 켜질수록 보물이 가까워요!'), 5); }, 5200);
  }
  function part(quiet) { const q = a; S.mate = ''; a = null; poke = null; if (!q) return; q.tilt = 0; q.wait = 2; q.tx = q.x; q.tz = q.z; q.at = c.far > .5 ? [q.x, q.z, 1.8] : null; if (quiet) return; say(q, tr('재미있었어요! 또 같이 걸어요.')); jump(q); sfx.friend(2); burst(q.x, 1.6, q.z, 8, 'heart', ['#ff6f91', '#ffb3c6'], 2.4, .16); c.save(); }
  function say(q, s, n = 3.2) { q.say = n; q.tag.textContent = s; q.tag.classList.add('talk'); }
  const beside = q => { q.x = hero.x - 1.1; q.z = hero.z + .5; q.a = hero.a; path = []; };
  // 짝꿍의 걸음. 짝꿍이 아니면 false
  function lead(q, dt) {
    if (q !== a) return false; q.tilt = 0; const d = hypot(q.x - hero.x, q.z - hero.z);
    if (st !== 'off') { const x = pit.x + .95, z = pit.z - 1.15; if (hypot(q.x - x, q.z - z) > .12) goto(q, x, z, 5, dt); else { q.moving = false; turn(q, st === 'got' ? .1 : atan2(pit.x - x, pit.z - z), dt * 8); if (st === 'dig') { q.tilt = .22 + (rubT > 0 ? sin(T * 20) * .1 : sin(T * 4) * .04); if (rubT > 0 && Math.random() < dt * 5) burst(q.x - .3, .25, q.z + .3, 2, 'drop', BROWN, 2, .08); } else if (t > .5 && !q.hop && Math.random() < dt * 1.6) jump(q); } return true; }
    const w0 = c.perch?.(); if (w0) { if (hypot(q.x - w0[0], q.z - w0[1]) > .12) goto(q, w0[0], w0[1], 4, dt); else { q.moving = false; turn(q, w0[2], dt * 6); } return true; }
    if (d > 26) { beside(q); return true; } if (q.face > 0) { q.face -= dt; q.moving = false; turn(q, atan2(hero.x - q.x, hero.z - q.z), dt * 9); return true; }
    if (lv === 5 && pit) { const x = pit.x + .8, z = pit.z - .35; if (hypot(q.x - x, q.z - z) > .25) goto(q, x, z, 7, dt); else { q.moving = false; turn(q, atan2(pit.x - x, pit.z - z), dt * 9); q.tilt = .24 + sin(T * 17) * .1; if (Math.random() < dt * 6) burst(pit.x + rnd(-.3, .3), .1, pit.z + rnd(-.3, .3), 2, 'drop', BROWN, 1.8, .08); } return true; }
    if (!path.length || hypot(hero.x - path[0].x, hero.z - path[0].z) > .3) { path.unshift({ x: hero.x, z: hero.z }); if (path.length > 60) path.pop(); }
    if (still < .25) { const far = (c.big() - 1) * 4, p = path[min(path.length - 1, 5 + Math.round(far / .3))], e = hypot(p.x - q.x, p.z - q.z); if (e > .35 && d > 1.05 + far * .5) goto(q, p.x, p.z, clamp(d * 3.2, 3, 14), dt); else { q.moving = false; turn(q, hero.a, dt * 6); } return true; }
    const room = (c.big() - 1) * 2.2; if (d > 1.9 + room) { goto(q, hero.x, hero.z, clamp(d * 3, 3, 9), dt); return true; } if (d < .95 + room) { goto(q, q.x + (q.x - hero.x || .1), q.z + (q.z - hero.z || .1), 2.4, dt); return true; }
    // 가만히 서면 보물 쪽을 보며 킁킁거린다
    q.moving = false; if (pit && lv && still > .5) { const w = atan2(pit.x - q.x, pit.z - q.z); turn(q, w + sin(T * 1.3) * .16, dt * 5); q.tilt = .1 + max(0, sin(T * 9)) * .1; if ((trail -= dt) < 0) { trail = 1.5; for (let k = 1; k <= 4; k++) setTimeout(() => { if (a === q && st === 'off' && tag) burst(q.x + sin(w) * (.5 + k * .55), .55 + k * .05, q.z + cos(w) * (.5 + k * .55), 1, 'heart', [['#7fb8f0', '#7cc668', '#ffb52e', '#ff8a3a', '#ff4f72'][lv - 1]], .25, .15 + k * .012); }, k * 110); } } else turn(q, atan2(hero.x - q.x, hero.z - q.z), dt * 5); return true;
  }

  /* ---------- 매 순간 ---------- */
  function step(dt, now, open) {
    T = now; t += dt; pokeT -= dt; const H = c.homeA(); if (a && !H.includes(a)) a = null; if (!a && S.mate) { a = H.find(q => q.kind === S.mate && !q.guest) || null; if (a) beside(a); }
    still = hero.sp > .6 || c.walking() ? 0 : still + dt; for (const p of pits) if (p.m) p.m.scale.setScalar(p.grow = min(1, (p.grow ?? 1) + dt * 1.6)); if (worm.visible) stepWorm(dt); if (st !== 'off') { tag.hidden = true; return stepDig(dt, open); }
    if (heap.visible) stepHeap(dt); if (!a) { lv = 0; pit = null; tag.hidden = true; soil.visible = false; if (open && !c.busy() && H.length && (S.tipMate || 0) < 3 && T > askT && c.calm()) { const q = H.filter(q => !q.crown && q.m.visible && !(q.say > 0)).sort((p, q) => hypot(p.x - hero.x, p.z - hero.z) - hypot(q.x - hero.x, q.z - hero.z))[0]; askT = T + 40; if (q && hypot(q.x - hero.x, q.z - hero.z) < 9) { S.tipMate = (S.tipMate || 0) + 1; q.wait = 5; q.tx = q.x; q.tz = q.z; jump(q); sfx.friend(3); say(q, tr('같이 산책할래요? 나를 눌러 봐요!'), 5); } } return; }
    let b = 1e9; pit = null; for (const p of pits) if (!p.done) { const d = hypot(p.x - hero.x, p.z - hero.z); if (d < b) { b = d; pit = p; } } const m = skill(a.kind) === 'nose' ? 1.4 : 1, was = lv; lv = pit ? HEAT.reduce((n, h, i) => b < h * (i < 4 ? m : 1) * (i < was ? 1.08 : 1) ? i + 1 : n, 0) : 0;
    if (lv !== was) { tag.dataset.h = lv; [...tag.children].forEach((e, i) => e.classList.toggle('on', i < lv)); if (lv > was && open && !c.busy()) { if (RISE[lv]) say(a, tr(RISE[lv]), lv === 5 ? 3 : 2); sfx.friend(lv); ping = 1; if (lv === 5) { jump(a); sfx.cheer(); hero.cheer = .8; if (!S.tipDig) { S.tipDig = 1; hint(tr('찾았어요! 「파 보기」를 눌러 봐요.'), 4); } } } else if (was > 2 && lv < was && lv < 3 && open && !c.busy()) say(a, tr('앗, 멀어졌어요.'), 1.6); }
    if (lv > 1 && open && !c.busy() && (ping -= dt) < 0) { ping = [0, 0, 2.6, 1.5, .8, .5][lv]; sfx.soft(62 + lv * 4, .05); tag.classList.remove('beat'); void tag.offsetWidth; tag.classList.add('beat'); }
    soil.visible = lv === 5; if (soil.visible) { soil.position.set(pit.x, -.03, pit.z); const k = .34 + sin(T * 6) * .012; soil.scale.set(k, k, k); } c.putTag(tag, a.x, 2.08 + a.hop, a.z, open && lv > 0 && !(a.say > 0) && !(poke === a && pokeT > 1.4) && !c.busy());
  }

  /* ---------- 흙 파기: 손가락으로 쓱쓱 문지른다 ---------- */
  const choose = () => { const L = Object.keys(GEMS), w = L.map(k => { const r = GEMS[k][2]; return !found() ? +(r === 2) : RATE[r] * (S.dig.n[k] ? 1 : 2.6) * (r > 1 && skill(a.kind) === 'luck' ? 1.8 : 1); }); let r = Math.random() * w.reduce((p, q) => p + q, 0); for (let i = 0; i < L.length; i++) if ((r -= w[i]) < 0) return L[i]; return L[0]; };
  function begin() {
    if (st !== 'off' || !pit || !a) return; c.stopWalk(); st = 'dig'; t = 0; idle = 0; gone = 0; last = null; hero.sp = 0; a.say = min(a.say || 0, .01); kind = choose(); sfx.friend(4); clods = []; const put = (l, r, n, o) => { for (let k = 0; k < n; k++) { const e = k / n * TAU + o; clods.push({ l, x: cos(e) * r + rnd(-.05, .05), z: sin(e) * r * .92 + rnd(-.05, .05), y: .15 + l * .17, r: rnd(.2, .255), a: rnd(TAU), on: 1, v: 0 }); } };
    put(0, 0, 1, 0); put(0, .38, 6, .3); put(0, .76, 12, .1); put(0, 1.04, 13, 0); put(1, 0, 1, 0); put(1, .4, 6, 0); put(1, .78, 11, .2); put(2, .12, 2, 1); put(2, .46, 7, .4); clods.length = min(60, clods.length); weed(pit); host = Math.random() < .4 ? pick(clods.filter(q => !q.l && hypot(q.x, q.z) > .6)) : null;
    heap.position.set(pit.x, 0, pit.z); heap.visible = true; soil.visible = true; soil.position.set(pit.x, 0, pit.z); soil.scale.setScalar(1); gem?.removeFromParent(); gem = new THREE.Mesh(gemGeo(kind), MAT.soft); gem.castShadow = true; gem.position.set(pit.x, .2, pit.z); gem.rotation.set(-.62, .1, .16); gem.scale.setScalar(.92); gem.visible = false; c.add(gem); hint(tr('손가락으로 흙을 쓱쓱 문질러요!'), 3.2); stepHeap(0);
  }
  // 구덩이 자리의 꽃과 풀포기는 뽑아 둔다
  const V = new THREE.Vector3(), M = new THREE.Matrix4(); function weed(p) { c.world().traverse(o => { if (!o.isInstancedMesh || o === heap || o.material !== MAT.flower && o.material !== MAT.sway) return; let n = 0; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); V.setFromMatrixPosition(M).applyMatrix4(o.matrixWorld); if (hypot(V.x - p.x, V.z - p.z) < 1.55 && V.y < 1) { o.setMatrixAt(i, HIDE); n++; } } if (n) o.instanceMatrix.needsUpdate = true; }); }
  function rub(x, z, big) {
    const L = clods.filter(q => q.on && hypot(q.x - x, q.z - z) < (big ? .5 : .4) && !clods.some(o => o.on && o.l > q.l && hypot(o.x - q.x, o.z - q.z) < .27)).sort((p, q) => q.l - p.l).slice(0, big ? 6 : 4); rubT = .3; if (!L.length) return; idle = 0; if (Math.random() < .5) sfx.rustle(); else sfx.soft(48 + Math.random() * 6 | 0, .08);
    for (const q of L) { q.on = 0; gone++; const e = atan2(q.z, q.x) + rnd(-.5, .5), v = rnd(1.5, 2.8); q.vx = cos(e) * v; q.vz = sin(e) * v; q.v = rnd(2, 3.4); q.life = 1; if (q === host) { host = null; worm.visible = true; worm.userData.t = 0; worm.position.set(pit.x + q.x, 0, pit.z + q.z); sfx.giggle(2); hint(tr('지렁이다! 꿈틀꿈틀 인사해요.'), 2.6); } } burst(pit.x + x, .4, pit.z + z, 4, 'drop', BROWN, 2, .08); gem.visible = true;
    if (gone / clods.length > .8) reveal();
  }
  function hit(e, drag) { if (st === 'got') { if (!drag && t > 1) close(); return; } if (st !== 'dig' || t < .35) return; if (!e) { const q = pick(clods.filter(q => q.on)); return q && rub(q.x, q.z, 1); } const o = c.ray(e), k = (.3 - o.origin.y) / o.direction.y, x = o.origin.x + o.direction.x * k - pit.x, z = o.origin.z + o.direction.z * k - pit.z; if (drag && last) { const d = hypot(x - last[0], z - last[1]); if (d < .1) return; for (let i = 1, n = min(4, Math.ceil(d / .3)); i < n; i++) rub(mix(last[0], x, i / n), mix(last[1], z, i / n)); if (st !== 'dig') return; } last = [x, z]; rub(x, z, !drag); }
  function stepHeap(dt) {
    let any = 0; clods.forEach((q, i) => { if (!q.on) { if (q.life <= 0) return heap.setMatrixAt(i, HIDE); q.v -= 11 * dt; q.x += q.vx * dt; q.z += q.vz * dt; q.y += q.v * dt; q.a += dt * 6; if (q.y < .08) { q.y = .08; q.v = 0; q.vx *= .7; q.vz *= .7; q.life -= dt * 2.4; } } any++; const s = q.r * (q.on ? 1 : clamp(q.life * 1.6, .001, 1)); O.position.set(q.x, q.y, q.z); O.rotation.set(q.a * .4, q.a, 0); O.scale.setScalar(s); O.updateMatrix(); heap.setMatrixAt(i, O.matrix); }); for (let i = clods.length; i < 60; i++) heap.setMatrixAt(i, HIDE); heap.instanceMatrix.needsUpdate = true; if (!any) heap.visible = false;
  }
  function stepWorm(dt) { const w = worm.userData.t += dt; worm.position.y = -.35 + .45 * clamp(w * 3, 0, 1) - .6 * clamp((w - 2.2) * 2.5, 0, 1); worm.rotation.set(sin(w * 7) * .12, .2, sin(w * 9) * .22); worm.scale.setScalar(1.15); if (w > 2.7) worm.visible = false; }
  function reveal() {
    const r = GEMS[kind][2], w = skill(a?.kind || 'cat') === 'rich' ? 5 : 0; fresh = !S.dig.n[kind]; st = 'got'; t = 0; for (const q of clods) if (q.on) { q.on = 0; const e = atan2(q.z, q.x); q.vx = cos(e) * 3; q.vz = sin(e) * 3; q.v = rnd(3, 4.6); q.life = 1; } S.dig.n[kind] = (S.dig.n[kind] || 0) + 1; S.dig.f[pit.i] = 1; pit.done = true; if (a) { const n = S.love[a.kind] || 0; if (n !== 4 && n !== 13) S.love[a.kind] = n + 1; a.x = pit.x + .95; }
    $('msg').classList.add('off'); sfx.win(); hero.cheer = 1.8; burst(pit.x, .6, pit.z, 26, 'star', RAIN, 4.6, .18); const n = PAY[r] + w + (fresh ? 10 : 0), set = GEMS[kind][1], full = fresh && Object.keys(GEMS).every(k => GEMS[k][1] !== set || S.dig.n[k]); c.addStars(n + (full ? 40 : 0)); c.did('dig'); next = []; if (full) next.push({ em: tr(SETS[set]), img: null, set, p: tr('「{0}」 네 가지를 다 모았어요! 별 {1}개 더!', tr(SETS[set]), 40), pay: 40 }); const q = fresh && GEMPRIZE.find(q => q[1] === found()); if (q) next.push({ em: tr('선물이에요!'), img: c.thumb('d', q[0]), b: tr(c.prize(q[0])), p: tr('보물 {0}가지! 선물 「{1}」, 꾸미기에서 놓아 보세요.', q[1], tr(c.prize(q[0]))) }); const [name, , , line] = GEMS[kind]; show({ em: tr(fresh ? '처음 찾았어요!' : r > 2 ? '아주 귀한 보물!' : '보물 발견!'), img: c.thumb('ge', kind), b: tr(name), p: tr(line), pay: n }, 700); c.save();
  }
  function show(q, wait) {
    hideCard(); const own = !q.b && q.set !== undefined ? `<div class="gift">${Object.keys(GEMS).filter(k => GEMS[k][1] === q.set).map(k => `<img alt="" src="${c.thumb('ge', k)}">`).join('')}</div>` : '', last = !next.length;
    card = document.createElement('div'); card.id = 'catch'; card.className = 'gem' + (own ? ' set' : ''); card.innerHTML = `<em>${q.em}</em>${q.img ? `<img alt="" src="${q.img}">` : ''}<div>${q.b ? `<b>${q.b}</b>` : ''}${own}<p>${q.p}</p>${q.pay ? `<p class="pay">${c.icon('star', 'star')}+${q.pay}</p>` : ''}</div><div class="row"><button class="btn" data-k="ok">${tr('좋아요')}${last && left() ? ` <small>${pits.length - left()}/${pits.length}</small>` : ''}</button></div>`;
    card.onclick = e => { if (e.target.closest('[data-k]')) close(); }; const f = card; setTimeout(() => { if (st === 'got' && card === f && !f.isConnected) document.body.append(f); }, wait || 60);
  }
  const hideCard = () => { card?.remove(); card = null; };
  function close() { if (st !== 'got') return; if (!card?.isConnected && card) return; if (next.length) { sfx.win(); burst(pit.x, 2.2, pit.z, 20, 'star', RAIN, 4, .16); hero.cheer = 1.2; return show(next.shift()); } hideCard(); st = 'off'; sfx.pop(); const p = pit; p.grow = .01; bloom(p); soil.visible = false; gem?.removeFromParent(); gem = null; burst(p.x, .4, p.z, 10, 'flower', ['#ff8fb8', '#ffd24a', '#b79af0'], 2.4, .15); lv = 0; hero.y = 0; if (a) { path = []; say(a, tr(left() ? pick(['또 찾으러 가요!', '킁킁, 다음 보물은 어디 있을까?', '우리 정말 잘 찾는다!']) : '우리가 다 찾았어요!'), 3); } if (!left()) setTimeout(() => hint(tr('오늘 숨은 보물을 다 찾았어요! 내일 또 새로 숨어요.'), 5), 900); }
  function stepDig(dt, open) {
    rubT -= dt; idle += dt; stepHeap(dt); if (!open && st === 'dig') idle = 0; const x = pit.x - .95, z = pit.z - 1.15, k = min(1, dt * 7); hero.x += (x - hero.x) * k; hero.z += (z - hero.z) * k; turn(hero, st === 'got' ? 0 : atan2(pit.x - x, pit.z - z), dt * 8); hero.sp = 0;
    if (st === 'dig') { gem.position.y = .2 + gone / clods.length * .1; if (idle > 7) { idle = 6.2; const q = pick(clods.filter(q => q.on)); if (q) { rub(q.x, q.z, 1); idle = 6.2; } } }
    else if (gem) { const k = min(1, t * 1.8), q = k * k * (3 - 2 * k); gem.position.set(pit.x, mix(.3, 2.28, q) + sin(k * PI) * .4 + sin(T * 2.6) * .05, mix(pit.z, pit.z - .5, q)); gem.rotation.set(-.62 * (1 - q) - .1 * q, sin(T * 1.5) * .5 * q - .1, 0); gem.scale.setScalar(.92 + .2 * q); if (Math.random() < dt * 5) burst(pit.x + rnd(-.7, .7), gem.position.y + rnd(-.5, .5), pit.z, 1, 'star', ['#fff3b8', '#ffd24a'], .6, .13); }
  }
  return {
    start, stop, step, lead, begin, replace: place, join, part, close, get busy() { return st !== 'off'; }, get st() { return st; }, get a() { return a; }, get lv() { return lv; }, get pit() { return pit; }, pits: () => pits, get heat() { return st === 'off' && lv > 0 && tag && !tag.hidden; }, get gone() { return clods.length ? gone / clods.length : 0; }, left,
    get fast() { return a && skill(a.kind) === 'feet' ? 1.18 : 1; }, press: () => st !== 'off' || lv === 5 && a && pit ? [{ x: pit.x, z: pit.z, r: st !== 'off' ? 2.3 : 1.1 }] : [], isMate: q => q === a,
    touch(q) { poke = q; pokeT = 6; }, rub: e => hit(e, true), tap(e) { if (st === 'off') return false; hit(e); return true; },
    near() {
      if (st !== 'off') return null; if (a && lv === 5) return { id: 'dig', label: '파 보기', icon: 'paw', run: begin }; const H = c.homeA(); if (poke && pokeT > 0 && H.includes(poke) && !poke.crown && !poke.extra) return poke === a ? { id: 'part', label: '그만 걷기', icon: 'paw', run: () => part() } : { id: 'join', label: '같이 걷기', icon: 'paw', run: () => join(poke) };
      if (a || c.far < .2) return null; let b = null, d = 2.2; for (const q of H) { const e = hypot(q.x - hero.x, q.z - hero.z); if (e < d && !q.crown && !q.pal && !q.extra && q.m.visible) { d = e; b = q; } } return b ? { id: 'join', label: '같이 걷기', icon: 'paw', run: () => join(b) } : null;
    },
    pose(m) { if (st !== 'dig') return; const k = rubT > 0 ? sin(T * 22) * .45 : sin(T * 3) * .06; m.b.armR.rotation.set(-1.05 + k, 0, .15); m.b.armL.rotation.set(-1.05 - k, 0, -.15); },
    // 구덩이를 위에서 들여다보고, 찾으면 보물과 둘의 얼굴을 앞에서 본다
    view(l, e, tall, asp) { if (st === 'off') return false; const g = st === 'got', w = max(g ? tall ? 6.2 : 7.4 : tall ? 5.2 : 6.3, (g ? 1.95 : 1.75) / (Math.tan(17 * PI / 180) * asp)); if (g) { l.set(pit.x + (tall ? 0 : .5), tall ? .95 : 1.3, pit.z - .7); e.set(pit.x + (tall ? 0 : .5), 1.1 + w * .3, pit.z - .7 + w * .96); } else { const y = tall ? 1.3 : .72; l.set(pit.x, y, pit.z - .5); e.set(pit.x, y + w * .72, pit.z - .5 + w * .7); } return true; },
  };
}
