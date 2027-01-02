// 날개를 달면 마을에서 진짜로 난다: 지붕과 나무 위로 솟아올라 하늘 별을 모으고, 무지개 고리를 지나고, 빈 땅을 찾아 사뿐히 내려온다
import * as THREE from '../vendor/three.module.min.js';
import { Clay } from '../models.js';
import { tr } from '../lang.js';
import { dayNo } from '../daily.js';
import { WINGY, PACKY, shade } from '../backs.js';
import { rnd, clamp, mix, pick, RAIN } from '../quest/kit.js';
import { SHAPES } from '../shop/base.js';
import { hoopGeo, birdGeo, wingGeo } from './kiteart.js'; import { prizesOf } from './festkit.js';
const { sin, cos, hypot, abs, min, max, floor, PI, atan2 } = Math, TAU = PI * 2;
const LOW = 3.3, TOP = 12.5, N = 176 /* 높이 지도의 칸 수: 넓어진 땅 끝(±88 m)까지 */, H0 = N / 2, STARS = 12, PAY = 2, BONUS = 16;
/* 꾸러미 날개는 날 때 저마다 다른 반짝이가 뒤따른다 */
const ZIP = { royal: ['heart', ['#ffd24a', '#ff9fc8', '#ffffff']], floss: ['flower', ['#ff9fc8', '#a9e0f7', '#ffe27a']], mermaid: ['drop', ['#a9e6f7', '#ffffff', '#c9b2f7']], galaxy: ['star', ['#ffe27a', '#c9b2f7', '#ffffff']] };
export const FLIES = k => k === 'bee' || k === 'butterfly' || !!WINGY[k] || !!PACKY[k]?.fly;
const SAY = ['우와, 하늘을 날아!', '나도 태워 줘!', '안녕! 거기 높아?', '정말 멋지다!', '구름까지 갈 거야?'];
let geos = null; const art = () => geos ??= (() => {
  const star = new Clay().add(SHAPES.star, '#ffd24a', [0, 0, 0], [.52, .52, .52]).add(SHAPES.star, '#fff0a8', [0, 0, .045], [.3, .3, .46]).add(SHAPES.star, '#fff0a8', [0, 0, -.045], [.3, .3, .46]); for (const s of [1, -1]) star.add('ball', '#ffffff', [s * .5, .1, 0], [.2, .1, .05], [0, 0, s * .55]).add('ball', '#f1f6ff', [s * .47, -.03, 0], [.15, .075, .045], [0, 0, s * .2]);
  return { star: shade(star.build()), hoop: shade(hoopGeo().clone()), bird: shade(birdGeo().clone()), wing: shade(wingGeo().clone()) };
})();
export function makeFly(c) {
  const { S, hero, sfx, burst, hint, input, turn } = c; let st = 'off', h = 0, vh = 0, t = 0, T = 0, k = 0, to = null, then = null, base = null, area = null, G = null, job = null, stars = [], hoops = [], birds = [], blob = null, mat = null, pill = null, fast = 0, said = new Set(), hop = 0, tell = 3, bank = 0, last = 0, bob = 0, ask = 0;
  const can = () => FLIES(S.look.back), day = () => { const d = dayNo(); if (S.sky?.d !== d) S.sky = { d, g: [], n: S.sky?.n || 0 }; return S.sky; };

  /* ---------- 마을의 높이 재기: 어디에 무엇이 얼마나 높이 솟아 있는지 한 칸씩 적어 둔다 (조금씩 나누어 잰다) ---------- */
  function* measure() {
    const g = new Float32Array(N * N), w = c.world(), v = new THREE.Vector3(), M = new THREE.Matrix4(), L = []; w.updateMatrixWorld(true); w.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.userData.sky) L.push(o); }); let n = 0;
    const plot = () => { if (v.y < .6 || v.y > 15) return; const x = floor(v.x + H0), z = floor(v.z + H0); if (x >= 0 && z >= 0 && x < N && z < N && g[z * N + x] < v.y) g[z * N + x] = v.y; };
    for (const o of L) {
      const q = o.geometry, P = q?.attributes?.position; if (!P || !P.count || !o.visible) continue; q.boundingBox ?? q.computeBoundingBox(); const tall = q.boundingBox.max.y - q.boundingBox.min.y;
      if (o.isInstancedMesh) { if (tall < 1.3) continue; const s = max(1, floor(P.count / 160)); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); for (let j = 0; j < P.count; j += s) { v.fromBufferAttribute(P, j).applyMatrix4(M); plot(); } if ((n += 160) > 5000) { n = 0; yield; } } }
      else { if (tall * o.matrixWorld.getMaxScaleOnAxis() < .6) continue; const s = P.count > 30000 ? 7 : P.count > 9000 ? 3 : 1; for (let j = 0; j < P.count; j += s) { v.fromBufferAttribute(P, j).applyMatrix4(o.matrixWorld); plot(); if (++n > 5000) { n = 0; yield; } } }
    }
    G = g; job = null; settle();
  }
  const ready = () => { if (G) return; job ??= measure(); while (job) job.next(); };
  function roof(x, z, r) { if (!G) return 0; let m = 0; for (let a = floor(x - r + H0), A = floor(x + r + H0); a <= A; a++) for (let b = floor(z - r + H0), B = floor(z + r + H0); b <= B; b++) if (a >= 0 && b >= 0 && a < N && b < N && g1(a, b) > m) m = g1(a, b); return m; }
  const g1 = (a, b) => G[b * N + a], alt = (x, z) => clamp(roof(x, z, 1.1) + .55, LOW, TOP);

  /* ---------- 하늘에 떠 있는 것: 별 열둘, 무지개 고리 넷, 같이 나는 새 두 마리 ---------- */
  const SPOT = ['yard', 'lake', 'farm', 'fair', 'plaza', 'picnic', 'camp', 'fest', 'fash', 'stage', 'post', 'dex'], OFF = { yard: [0, -9.6], fair: [2.6, 2], lake: [1, 1.5], stage: [0, 1], picnic: [2, 0], camp: [-2, 1] };
  function start() {
    mat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); const { star, hoop, bird, wing } = art(), D = day(), mesh = (g, m = mat) => { const o = new THREE.Mesh(g, m); o.userData.sky = 1; o.visible = false; c.add(o); return o; }, a0 = D.d * 2.4;
    stars = SPOT.map((q, i) => { const [x, z] = c.at[q], [u, v] = OFF[q] || [0, 0], m = mesh(star), a = a0 + i * 1.7, x1 = x + u + cos(a) * 1.3, z1 = z + v + sin(a) * 1.3; return { i, m, x: x1, z: z1, y: 0, q, on: !D.g.includes(i), t: i * 1.3, got: 0 }; });
    const R = c.R + 8; hoops = [.5, 2.45, 4.55, 6.4].map(a => { const e = (a + (D.d % 3) * .16) * PI / 4; return { m: mesh(hoop), x: sin(e) * R, z: -cos(e) * R, y: 0, cool: 0, s: 0 }; });
    birds = [0, 1].map(i => { const g = new THREE.Group(); g.userData.sky = 1; const b = new THREE.Mesh(bird, mat), w1 = new THREE.Mesh(wing, mat), w2 = new THREE.Mesh(wing, mat); for (const m of [b, w1, w2]) { m.userData.sky = 1; g.add(m); } w2.scale.z = -1; g.scale.setScalar(.62); g.visible = false; c.add(g); return { g, w1, w2, x: 0, y: 0, z: 0, a: 0, s: i ? 1 : -1, p: i * 1.7 }; });
    const cv = document.createElement('canvas'), n = cv.width = cv.height = 64, q = cv.getContext('2d'), r = q.createRadialGradient(n / 2, n / 2, 2, n / 2, n / 2, n / 2); r.addColorStop(0, 'rgba(38,52,40,.5)'); r.addColorStop(.55, 'rgba(38,52,40,.3)'); r.addColorStop(1, 'rgba(38,52,40,0)'); q.fillStyle = r; q.fillRect(0, 0, n, n);
    blob = mesh(new THREE.PlaneGeometry(1.7, 1.7).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, toneMapped: false })); blob.renderOrder = 2;
    pill = document.createElement('button'); pill.id = 'bSky'; pill.className = 'pill'; pill.hidden = true; pill.setAttribute('aria-label', tr('하늘 별')); pill.innerHTML = `${c.icon('star')}<span></span>`; pill.onclick = where; document.body.append(pill); count(); st = 'off'; h = vh = 0; G = null; job = null; tell = 3; said.clear();
  }
  function stop() { ground(); G = null; job = null; mat?.dispose(); if (blob) { blob.geometry.dispose(); blob.material.map.dispose(); blob.material.dispose(); } blob = mat = null; pill?.remove(); pill = null; stars = []; hoops = []; birds = []; $f('bFly').hidden = true; }
  const $f = c.$, settle = () => { for (const s of [...stars, ...hoops]) s.y = alt(s.x, s.z) + (s.cool === undefined ? 1.15 : 1.1); };
  const count = hop => { if (!pill) return; const n = day().g.length; pill.lastChild.textContent = `${n}/${STARS}`; pill.classList.toggle('done', n >= STARS); if (hop) { pill.classList.remove('hop'); void pill.offsetWidth; pill.classList.add('hop'); } };
  function where() { if (!up()) return; const L = stars.filter(s => s.on); if (!L.length) return hint(tr('오늘의 하늘 별을 다 모았어요! 내일 또 떠요.'), 3); const s = L.sort((p, q) => hypot(p.x - hero.x, p.z - hero.z) - hypot(q.x - hero.x, q.z - hero.z))[0]; sfx.pop(); hint(tr('가까운 별은 「{0}」 위에 있어요!', tr(c.nameAt(s.q))), 3); go(s.x, s.z); }

  /* ---------- 뜨고 내리기 ---------- */
  const up = () => st !== 'off';
  function rise() { if (up() || !can()) return; ready(); c.stopWalk(); st = 'up'; t = 0; to = then = null; said.clear(); vh = 3.2; h = max(h, .01); base = null; hero.cheer = .5; sfx.puff(); sfx.whee(.8); burst(hero.x, .3, hero.z, 14, 'puff', ['#ffffff', '#eef6ff'], 2.6, .26); for (const b of birds) { b.x = hero.x + b.s * 9; b.z = hero.z - 5; b.y = 7; b.a = 0; } if (!S.sky?.tip) { day().tip = 1; hint(tr('가고 싶은 쪽으로 밀면 훨훨 날아요. 하늘 별을 모아 봐요!'), 4.4); } c.save(); c.tune(); }
  // 내릴 자리: 지붕도 나무도 물도 없는 가장 가까운 빈 땅
  function free() { const ok = (x, z) => c.open(x, z) && roof(x, z, .7) < 1 && c.yardFree(x, z); for (let r = 0; r < 14; r += .6) for (let i = 0, n = r ? 6 + floor(r * 3) : 1; i < n; i++) { const a = i / n * TAU + r, x = hero.x + sin(a) * r, z = hero.z + cos(a) * r; if (ok(x, z)) return [x, z]; } return [0, 3.4]; }
  function land(f, face) { if (!up()) return f?.(); if (st === 'down') { if (f) then = [f, face]; return; } st = 'down'; t = 0; to = null; then = f ? [f, face] : null; area = free(); }
  // 곧바로 땅에 (다른 화면으로 갈 때)
  function ground() { if (!up()) return; ready(); [hero.x, hero.z] = area && st === 'down' ? area : free(); done(true); }
  function done(quiet) { st = 'off'; h = vh = 0; hero.y = 0; to = area = null; fast = 0; for (const b of birds) b.away = 1; const f = then; then = null; if (!quiet) { sfx.pop(); burst(hero.x, .2, hero.z, 10, 'puff', ['#ffffff', '#f3efe0'], 2.2, .24); hero.hop = 0; c.tune(); if (f) { if (f[1] !== undefined) hero.a = f[1]; f[0]?.(); } } }
  const go = (x, z, f, face) => { if (st === 'down') { st = 'up'; area = then = null; } to = { x, z, f, face, t: 0 }; };

  /* 하늘에 뜬 별을 누르면: 날개가 있으면 날아오르고, 없으면 날개를 보여 준다 */
  function tap(e) {
    if (c.others() || !G) return false; const { origin: o, direction: d } = c.ray(e), s = stars.find(s => { if (!s.on || !s.m.visible) return false; const x = s.m.position.x - o.x, y = s.m.position.y - o.y, z = s.m.position.z - o.z, k = x * d.x + y * d.y + z * d.z; return hypot(x - d.x * k, y - d.y * k, z - d.z * k) < .95; }); if (!s) return false;
    if (can()) { rise(); go(s.x, s.z); return true; } sfx.pop(); burst(s.m.position.x, s.m.position.y, s.m.position.z, 8, 'star', ['#ffd24a', '#fff3b8'], 2.4, .14); c.modal(`<h2>${tr('하늘 별')}</h2><img alt="" class="wg" src="${c.thumb('w', 'back:angel:0')}"><p>${tr('하늘에 떠 있는 별이에요. 날개를 달면 훨훨 날아서 모을 수 있어요!')}</p><div class="row"><button class="btn soft" data-k="x">${tr('다음에 할래요')}</button><button class="btn" data-k="go">${tr('날개 보러 가기')}</button></div>`, k => { if (k === 'go') c.wings(); }); return true;
  }

  /* 날아가는 중이면 true: 누른 곳으로 곧장 가거나, 내려앉는다 */
  function drive(dt) {
    if (st === 'down') { const dx = area[0] - hero.x, dz = area[1] - hero.z, d = hypot(dx, dz), v = min(7.5, d / max(.25, h / 4.6)), m = min(d, v * dt); if (d > .02) { if (d > .4) turn(hero, atan2(dx, dz), dt * 8); hero.x += dx / d * m; hero.z += dz / d * m; } hero.sp += (min(4, v) - hero.sp) * min(1, dt * 6); return true; }
    if (!to) return false; if (hypot(input.x, input.y) > .15) { to = null; return false; } const dx = to.x - hero.x, dz = to.z - hero.z, d = hypot(dx, dz), v = min(11.5, 5 + to.t * 9) * min(1, .25 + d / 2.4), m = min(d, v * dt); to.t += dt; if (d < .3 || to.t > 14) { const q = to; to = null; if (q.f) land(q.f, q.face); return true; } turn(hero, atan2(dx, dz), dt * 9); hero.x += dx / d * m; hero.z += dz / d * m; hero.sp += (min(9, v) - hero.sp) * min(1, dt * 8); return true;
  }
  /* 움직인 다음: 높은 것이 앞을 막으면 그 앞에서 먼저 솟아오른다 */
  function air(px, pz, edge, dt) {
    const d = hypot(hero.x, hero.z); if (d > edge) { hero.x *= edge / d; hero.z *= edge / d; } if (st === 'up') { const bad = (x, z) => roof(x, z, .45) > h + .35; if (bad(hero.x, hero.z) && !bad(px, pz)) { if (!bad(hero.x, pz)) hero.z = pz; else if (!bad(px, hero.z)) hero.x = px; else { hero.x = px; hero.z = pz; } } }
    const vx = (hero.x - px) / max(dt, .001), vz = (hero.z - pz) / max(dt, .001); let g = 0; if (st === 'up') { g = alt(hero.x, hero.z); for (const s of [.25, .5, .8]) g = max(g, alt(hero.x + vx * s, hero.z + vz * s) - s * .5); if (input.x || input.y || to) for (const s of [.9, 1.7]) { const a = to ? atan2(to.x - hero.x, to.z - hero.z) : atan2(input.x, input.y); g = max(g, alt(hero.x + sin(a) * s, hero.z + cos(a) * s)); } }
    const want = st === 'down' ? -clamp(h * 1.9 + .7, 1.2, 5) : clamp((g - h) * (g > h ? 5 : 1.5), -2.4, 8.5); vh += (want - vh) * min(1, dt * (want > vh ? 7 : 4.5)); h = max(0, h + vh * dt); if (st === 'down' && h < .04 && hypot(area[0] - hero.x, area[1] - hero.z) < .3) return done(); bob += (min(1, h / 2) - bob) * min(1, dt * 4); hero.y = h + sin(T * 2.3) * .09 * bob;
  }

  function step(dt, t1, open) {
    T = t1; t += dt; if (job) { for (let i = 0; i < 2 && job; i++) job.next(); } else if (!G && T > .5 && c.calm() && c.intro() <= 0) job = measure(); if (up() && (c.sheet() !== null || !can() || c.others())) ground(); k = clamp(h / 2.6, 0, 1); k = k * k * (3 - 2 * k); const near = up(), solo = c.solo(), far = q => hypot(q.x - hero.x, q.z - hero.z);
    fast = max(0, fast - dt); const da = atan2(sin(hero.a - last), cos(hero.a - last)); last = hero.a; bank += (clamp(-da / max(dt, .001) * .06, -.32, .32) - bank) * min(1, dt * 5);
    for (const s of stars) { const d = far(s), on = !!G && !solo && !c.others() && (s.on || s.got > 0) && d < 34; s.m.visible = on; if (!on) continue; s.t += dt; if (s.got > 0) { s.got -= dt; const q = 1 - max(0, s.got) / .5; s.m.position.set(mix(s.x, hero.x, q), mix(s.y, hero.y + 2.4, q) + sin(q * PI) * .8, mix(s.z, hero.z, q)); s.m.scale.setScalar(1.2 * (1 - q * .75)); s.m.rotation.y += dt * 16; continue; } s.m.position.set(s.x, s.y + sin(s.t * 1.7) * .16, s.z); s.m.rotation.y = sin(s.t * .9) * .55; s.m.scale.setScalar((1.15 + sin(s.t * 3) * .05) * max(.001, up() ? 1 : clamp((s.m.position.distanceTo(c.cam.position) - 8) / 2.5, 0, 1))); /* 땅에 있을 때 카메라 코앞의 별은 비켜 준다 */ if (st === 'up' && d < 1.5 && abs(h + 1.1 - s.y) < 2.4) take(s); }
    for (const q of hoops) { const d = far(q), on = !!G && !solo && near && d < 34; q.s += ((on ? 1 : 0) - q.s) * min(1, dt * 5); q.m.visible = q.s > .03; if (!q.m.visible) continue; q.cool = max(0, q.cool - dt); q.m.position.set(q.x, q.y + sin(T * 1.1 + q.x) * .1, q.z); if (d > 2.2) { const a = atan2(hero.x - q.x, hero.z - q.z), e = atan2(sin(a - q.m.rotation.y), cos(a - q.m.rotation.y)); q.m.rotation.y += (abs(e) > PI / 2 ? e - Math.sign(e) * PI : e) * min(1, dt * 2.5); } q.m.scale.setScalar(1.75 * q.s * (1 + max(0, q.cool - 2.4) * .5)); if (st === 'up' && !q.cool && d < 1.15 && abs(h + 1 - q.y) < 2) { q.cool = 3; fast = 1.7; hero.cheer = .5; sfx.friend(6); sfx.whee(.6); for (let i = 0; i < 3; i++) burst(q.x, q.y, q.z, 9, i ? 'star' : 'heart', RAIN, 4.4, .16); } }
    for (const b of birds) { if (near) b.away = 0; const g = b.g; if (!near && !g.visible) continue; if (b.away && b.y > 11) { g.visible = false; continue; } g.visible = !solo; const a = hero.a, side = b.s * 1.75, back = .5, X = b.away ? b.x + 6 : hero.x + cos(a) * side - sin(a) * back, Z = b.away ? b.z - 5 : hero.z - sin(a) * side - cos(a) * back, Y = b.away ? b.y + 4 : h + 1.5 + sin(T * 1.4 + b.p) * .25, e = min(1, dt * (b.away ? .5 : 2.6)), dx = (X - b.x) * e, dz = (Z - b.z) * e; b.x += dx; b.z += dz; b.y += (Y - b.y) * e; const v = hypot(dx, dz) / max(dt, .001), A = v > .8 ? atan2(dx, dz) : hero.a; b.a += atan2(sin(A - b.a), cos(A - b.a)) * min(1, dt * 5); g.position.set(b.x, b.y, b.z); g.rotation.y = b.a - PI / 2; const f = sin(T * 13 + b.p) * .75; b.w1.rotation.x = f; b.w2.rotation.x = -f; }
    if (blob) { blob.visible = near && h > .25; if (blob.visible) { const r = min(roof(hero.x, hero.z, .2), h - .2); blob.position.set(hero.x, .07 + max(0, r > 1 ? r : 0), hero.z); blob.scale.setScalar(.8 + min(.5, h * .05)); blob.material.opacity = clamp(1.1 - h * .07, .45, 1) * min(1, h); } }
    if (near && open) for (const q of [...c.homeA(), ...c.crew()]) if (!said.has(q) && q.m?.visible && !(q.say > 0) && far(q) < 4.2) { said.add(q); q.say = 2.4; q.tag.textContent = tr(pick(SAY)); q.tag.classList.add('talk'); c.jump(q); sfx.friend(3); break; }
    if (near && k > .6 && hero.sp > 4 && (hop -= dt) < 0) { const z = ZIP[S.look.back]; hop = fast > 0 ? .06 : z ? .09 : .2; burst(hero.x - sin(hero.a) * .5, h + .7, hero.z - cos(hero.a) * .5, 1, z ? z[0] : fast > 0 ? 'star' : 'puff', fast > 0 ? RAIN : z ? z[1] : ['#ffffff', '#eef6ff'], .5, fast > 0 || z ? .15 : .12, { g: .5 }); }
    button(open);
    if (open && !near && can() && !day().tip && !S.flyTip && !c.others() && c.calm() && !c.tour() && (tell -= dt) < 0) { S.flyTip = 1; hint(tr('날 수 있어요! 「날기」 단추를 눌러 봐요.'), 4.5); }
  }
  function take(s) {
    const D = day(); s.on = false; s.got = .5; D.g.push(s.i); const n = D.g.length; for (let i = 0; i < 3; i++) setTimeout(() => sfx.soft(72 + n + i * 4, .16), i * 70); sfx.coin(); burst(s.x, s.y, s.z, 14, 'star', ['#ffd24a', '#fff3b8', '#ff9fd0'], 3.6, .17); c.addStars(PAY); c.did('sky'); count(true);
    if (n >= STARS) { D.n = (D.n || 0) + 1; c.addStars(BONUS); hero.cheer = 1.8; sfx.win(); for (let i = 0; i < 3; i++) setTimeout(() => burst(hero.x + rnd(-1.5, 1.5), h + 2 + rnd(-.5, 1), hero.z, 18, 'star', RAIN, 5, .18), i * 260); const q = prizesOf('sky').find(q => q[1] <= D.n && !S.gift['sky:' + q[1]]), g = q && tr(c.prize(q[0])); if (g) setTimeout(() => c.sheet() === null && !c.others() && c.modal(`<h2>${tr('선물이에요!')}</h2><img alt="" src="${c.thumb('d', q[0])}"><p>${tr('「{0}」 선물을 받았어요!', g)}<br>${tr('마을 꾸미기 상자에 넣어 두었어요.')}</p><button class="btn" data-k="x">${tr('좋아요')}</button>`, () => {}), 1500); hint(tr('하늘 별 열두 개를 다 모았어요! 별 {0}개 더!', BONUS), 5); }
    c.save();
  }

  /* ---------- 날기 단추 ---------- */
  let pressed = '', lit = '';
  function button(open) {
    const b = $f('bFly'), on = open && can() && !c.others() && !c.village.seat && !$f('mini').hidden; if (b.hidden === on) b.hidden = !on; pill.hidden = !(on && up()); if (!on) return; const id = S.look.back + ':' + (S.look.backC || 0); if (id !== pressed) { pressed = id; b.firstChild.innerHTML = WINGY[S.look.back] || PACKY[S.look.back] ? `<img alt="" src="${c.thumb('w', 'back:' + id)}">` : c.pic('back', S.look.back); } const q = (st === 'up' ? 'down' : 'up') + (S.sky?.tip ? '' : ' call'); if (q !== lit) { lit = q; b.className = 'round ' + q; b.setAttribute('aria-label', tr(st === 'up' ? '내려오기' : '날기')); b.lastChild.textContent = tr(st === 'up' ? '내려오기' : '날기'); }
  }
  $f('bFly').onclick = () => { if (c.sheet() !== null || c.others()) return; st === 'up' ? (sfx.pop(), land()) : st === 'down' ? (st = 'up', area = then = null, sfx.puff()) : rise(); };

  /* 하늘을 나는 몸짓: 몸을 앞으로 눕히고 두 팔을 벌리고 날개를 힘차게 젓는다 */
  function pose(m) {
    if (!up() || k <= 0) return; const b = m.b, v = clamp(hero.sp / 8, 0, 1.15) * k, pack = !!PACKY[S.look.back], loon = S.look.back === 'loons', climb = clamp(vh / 5, -.4, 1), e = sin(T * 2.3) * .06, E = c.cam.position, vx = hero.x - E.x, vz = hero.z - E.z, back = clamp((sin(hero.a) * vx + cos(hero.a) * vz) / (hypot(vx, vz) || 1) * 1.5 + .35, 0, 1), lie = v * mix(.62, .1, back * back * (3 - 2 * back));      // 등을 보이고 멀어질 때는 몸을 세워서, 어느 쪽에서 보아도 치마가 얌전하다
    const s = (n, x, y, z) => b[n].rotation.set(mix(b[n].rotation.x, x, k), mix(b[n].rotation.y, y, k), mix(b[n].rotation.z, z, k));
    s('body', loon ? .06 + v * .16 : .1 + lie, 0, bank * v); s('chest', 0, 0, 0); s('head', loon ? 0 : -lie * .75 + .04, 0, 0); s('legL', loon ? .12 + v * .5 + e : .16 + v * .2 + e, 0, .05); s('legR', loon ? .3 + v * .4 - e : .34 + v * .1 - e, 0, -.05); s('footL', .5 * v + .2, 0, 0); s('footR', .5 * v + .3, 0, 0);
    if (!(hero.cheer > 0)) { const w = pack && !loon ? .5 : 1.25; s('armL', loon ? -.1 : v * .3, 0, loon ? 2.5 : w + e * 2); s('armR', loon ? -.1 : v * .3, 0, loon ? -2.5 : -w - e * 2); s('foreL', 0, 0, .1); s('foreR', 0, 0, -.1); }
    const q = mix(5.5, 15, clamp(max(climb * 1.4, v * .45, fast > 0 ? 1 : 0), 0, 1)); ask += (q - ask) * .1; ph += ask * min(.05, max(0, T - pt)); pt = T; const f = sin(ph) * mix(.34, .62, clamp(climb + (fast > 0 ? .6 : 0), 0, 1)); b.wingL.rotation.set(0, mix(b.wingL.rotation.y, .16 + f, k), 0); b.wingR.rotation.set(0, mix(b.wingR.rotation.y, -.16 - f, k), 0);
  }
  let ph = 0, pt = 0;

  return { start, stop, step, pose, tap, drive, air, land, go, ground, rise, can, get up() { return up(); }, get k() { return k; }, get h() { return h; }, get fast() { return up() ? 1.35 * (1 + min(1, fast * 1.6) * .6) : 1; }, get landing() { return st === 'down'; }, stale() { if (!up()) { G = null; job = null; } }, get stars() { return stars; }, get hoops() { return hoops; }, alt, get ready() { return !!G; } };
}
