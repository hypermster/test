// 여름 축제 불꽃놀이: 가루를 섞어 색을 만들고 손가락으로 그리면, 그 그림이 밤하늘에서 그대로 터진다. 마지막엔 올라오는 불꽃을 톡톡 이어서 터뜨리는 불꽃 잔치
import * as THREE from '../vendor/three.module.min.js';
import { MAT } from '../models.js';
import { tr } from '../lang.js';
import { music } from '../sound.js';
import { rnd, clamp, mix, pick, shuffle, darkness } from '../adv/kit.js';
import { layered } from './art.js';
import { seasonNow } from './season.js';
import { festKit } from './festkit.js';
import { DUST, MIX, ART, tint, paint, pack, unpack, rgb, css, walk, artDots, artPic, sparks, starGeo, moonGeo, lampGeo, poleGeo, lampAt, potGeo, fireSign } from './fireart.js';
const { sin, cos, hypot, atan, atan2, min, max, abs, PI, random, sqrt, ceil, round } = Math, T17 = Math.tan(17 * PI / 180), TOL = .15, FULL = 300, PARTY = 15;
export const NIGHTS = ['반딧불 언덕', '달빛 마을', '은하수 하늘'];
/* n = 친구 수, wish = 소원 수, up = 고리까지 올라가는 시간, ring = 고리 크기, sway = 흔들림, every = 잔치에서 불꽃이 올라오는 틈, goal = 잔치에서 다 채우는 불꽃 수 */
const LV = [{ n: 2, wish: 2, up: 2.1, ring: .8, sway: 0, every: .62, goal: 26 }, { n: 3, wish: 2, up: 1.75, ring: .7, sway: .5, every: .52, goal: 38 }, { n: 3, wish: 3, up: 1.45, ring: .6, sway: 1, every: .44, goal: 50 }];
const EASY = ['heart', 'star', 'moon', 'flower', 'fish', 'smile', 'melon', 'ice'], DEAR = { rabbit: ['rabbit', 'heart', 'flower'], bear: ['bear', 'melon', 'ice'], cat: ['cat', 'fish', 'fly'], fox: ['fly', 'cat', 'smile'], duck: ['fish', 'melon', 'smile'], penguin: ['fish', 'ice', 'bear'], squirrel: ['flower', 'fly', 'rabbit'] };
const HI = { rabbit: '깡충! 불꽃이 정말 보고 싶어!', bear: '수박도 먹고 불꽃도 보자!', cat: '밤에는 내 눈이 더 반짝여! 야옹!', fox: '히히, 제일 큰 불꽃을 쏘자!', duck: '꽥! 하늘까지 꽥!', penguin: '두근두근, 언제 터질까?', squirrel: '도토리 모양은 안 될까?' };

export function makeFire(c) {
  const { S, hero, sfx, hint, icon, jump, turn, project } = c, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color();
  const near = () => (c.lamps || []).map(p => [hypot(p.x - hero.x, p.z - hero.z), p]).filter(q => q[0] < 17).sort((a, b) => a[0] - b[0]).slice(0, 7).map(q => q[1]);
  const kit = festKit(c, { key: 'fires', season: 'su', title: '여름 축제 불꽃놀이', how: '내가 그린 그림이 밤하늘에서 터져요!', fields: NIGHTS, pics: [['d', 'd_flamp'], ['d', 'd_fmat'], ['d', 'd_ftree']], lock: '앞의 밤에서 불꽃놀이에 성공하면 열려요!', real: '진짜 여름이라 별을 더 받았어요!', gift: '불꽃놀이에 {0}번 성공했어요! 선물 「{1}」, 꾸미기에서 놓아 보세요.', pay: [28, 36, 46] }), me = () => { const D = kit.D; D.art ??= []; return D; };
  let X = 0, Z = 0, W = null, on = false, sign = null, st = 'off', t = 0, T = 0, lv = 0, A = [], H = null, act = null, from = [0, 0], fx = null, glow = null, sky = null, NT = null, size = '', night = 0, flash = 0, fcol = [1, 1, 1], tip = 0;
  let bag = '', parts = [], pi = 0, dots = [], free = false, wish = [], wi = 0, pen = false, last = null, run = 0, err = 0, bad = 0, still = 0, tick = 0, art = null, won = [], mine = null;      /* 그리기 */
  let rk = null, ringM = null, K = [], stars = null, left = 0, born = 0, count = 0, best = 0, shot = '', beat = 0, nth = 0;      /* 쏘기 */
  const PL = { x: 0, w: 4, y0: 1, h: 6, z: 0 }, L = () => LV[lv], tall = () => innerWidth < innerHeight, $b = q => kit.box?.querySelector(q);
  const mesh = (g, m = MAT.soft) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o; };

  /* ---------- 여름에만 서는 안내판 ---------- */
  function start() {
    st = 'off'; on = seasonNow(S) === 'su'; if (!on) return; [X, Z] = c.at.fest; W = c.world(); const x = X - 4.75, z = Z + 1.3; sign = layered(new THREE.Mesh(fireSign(), MAT.soft), .1); sign.castShadow = sign.receiveShadow = true; sign.position.set(x, 0, z); sign.rotation.y = .22; W.add(sign); for (const e of [-1, 0, 1]) c.hard.push({ x: x + e, z, r: .4 });
    c.place({ id: 'fires', x: x + .3, z: z + 1.6, r: 1.9, y: 2.5, tx: x, tz: z, h: 2, name: '불꽃놀이', label: '불꽃놀이 하기', icon: 'medal', run: card });
  }
  /* 내가 그린 불꽃들: 눌러 두면 마지막 큰 불꽃으로 쏜다 */
  const thaw = a => { const D = []; for (let i = 0; i < a.length; i += 3) D.push([a[i] / 100, a[i + 1] / 100, a[i + 2]]); return D; }, freeze = D => D.flatMap(([x, y, k]) => [round(x * 100), round(y * 100), k]);
  const arts = () => me().art.length ? `<small class="fcap">${tr('내가 그린 불꽃')}</small><div class="kpick fpick">${me().art.map((a, i) => `<button data-k="a:${i}" class="${(me().k ?? 0) === i ? 'on' : ''}" aria-label="${tr('내가 그린 불꽃')} ${i + 1}"><img alt="" src="${artPic(thaw(a), 88)}"></button>`).join('')}</div>` : '';
  function card() { if (st !== 'off') return; kit.card(go, arts, k => { if (!/^a:\d/.test(k)) return false; me().k = +k.slice(2); sfx.pop(); c.save(); return true; }); }

  /* ---------- 하늘 놀이판 ---------- */
  const eye = () => tall() ? { x: X, y: 1.45, z: Z + 10.2, up: .215 } : { x: X - 3.3, y: 1.5, z: Z + 8.6, up: .235 };
  const see = (px, py, zp = PL.z) => { const E = eye(), a = (px / innerWidth * 2 - 1) * T17 * innerWidth / innerHeight, b = (1 - py / innerHeight * 2) * T17, dy = b * cos(E.up) + sin(E.up), dz = b * sin(E.up) - cos(E.up), k = (zp - E.z) / dz; return [E.x + a * k, E.y + dy * k]; };
  function area() {
    const w = innerWidth, h = innerHeight, id = w + 'x' + h; if (size === id) return; size = id; const v = tall(), l = v ? 14 : 24, r = v ? 14 : 24, tp = v ? 74 : 20, b = h * (v ? .3 : .26); PL.z = Z - 7.4; const P = [see(l, tp), see(w - r, tp), see(l, h - b), see(w - r, h - b)], x0 = max(P[0][0], P[2][0]), x1 = min(P[1][0], P[3][0]); Object.assign(PL, { x: (x0 + x1) / 2, w: x1 - x0, y0: P[2][1], h: P[0][1] - P[2][1] });
    if (sky) { const q = see(w * (v ? .84 : .8), h * (v ? .215 : .25), Z - 48); sky.moon.position.set(q[0], q[1], Z - 48); } if (A.length) homes(true); board(true);
  }
  const spots = () => tall() ? { me: [-.95, -3.4], on: [.95, -3.5], off: [[.1, -5.4], [2.3, -6.4]] } : /fly|boom|party|last/.test(st) ? { me: [-5, .7], on: [-3.5, .4], off: [[-6.5, .3], [-2.1, .1]] } : { me: [-4.35, -3.3], on: [-2.45, -3.4], off: [[-6.2, -4], [-.4, -4]] };
  function homes(now) { const P = spots(); let k = 0; for (const q of A) { const p = q === H ? P.me : q === act ? P.on : P.off[k++]; q.hx = X + p[0]; q.hz = Z + p[1]; if (now && q.b) { q.b.x = q.hx; q.b.z = q.hz; } } }
  const big = () => min(PL.w * .49, PL.h * .46);

  /* ---------- 밤 만들기: 어둠, 별, 달, 등불 ---------- */
  function dusk() {
    const G = new THREE.Group(), basic = o => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false, ...o }), put = (g, m, o) => { const q = mesh(g, m); q.renderOrder = o; G.add(q); return q; }; W.add(G); NT = darkness({ g: G }, '#1b1f4d'); NT.k = 0; const lit = basic(), pots = put(potGeo(), MAT.soft, 0); pots.position.set(X + (tall() ? 0 : -3.3), 0, Z - 6.6); pots.castShadow = true;
    const cv = document.createElement('canvas'), cg = cv.getContext('2d'), gr = cg.createRadialGradient(16, 16, 0, 16, 16, 16); cv.width = cv.height = 32; gr.addColorStop(0, '#fff'); gr.addColorStop(.4, '#fff'); gr.addColorStop(.55, '#ffffff66'); gr.addColorStop(1, '#fff0'); cg.fillStyle = gr; cg.fillRect(0, 0, 32, 32); const map = new THREE.CanvasTexture(cv);
    const dust = (n, k, color, at) => { const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(at(i), i * 3); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map, size: k * c.renderer.getPixelRatio(), sizeAttenuation: false, color, transparent: true, opacity: 0, depthWrite: false, fog: false })); p.renderOrder = 905; p.frustumCulled = false; G.add(p); return p; }, any = () => [X + rnd(-44, 44), 3 + random() ** .8 * 40, Z - 54];
    const moon = put(moonGeo(), basic(), 910), poles = put(poleGeo(), basic({ color: '#6f6a9a' }), 930), lamps = put(lampGeo(), lit, 940); moon.scale.setScalar((tall() ? 1.9 : 2.2) * (lv === 1 ? 1.35 : 1)); moon.rotation.z = -.12; poles.position.set(X - (tall() ? 0 : 3.3), 0, Z - 5.9); lamps.position.copy(poles.position); sky = { G, moon, lamps, poles, at: lampAt(), dots: [dust(150, 2.6, '#dfe8ff', any), dust(110, 4, '#fff3c4', any)] }; if (lv > 1) for (const [n, k, q] of [[900, 2, '#b9c6ff'], [380, 2.8, '#ffd9f2']]) sky.dots.push(dust(n, k, q, () => { const u = rnd(-46, 46), w = (random() + random() + random() - 1.5) * 7; return [X + u, 24 + u * .42 + w, Z - 54]; })); if (!lv) { sky.bugs = Array.from({ length: 18 }, () => [X + rnd(-6, 6), rnd(.5, 2.6), Z + rnd(-6.2, -4.6), rnd(0, 6)]); sky.fly = dust(18, 9, '#dcff7a', i => sky.bugs[i].slice(0, 3)); sky.fly.renderOrder = 945; }
    glow = sparks(24); glow.m.renderOrder = 935; for (const [x, y] of sky.at) glow.put(lamps.position.x + x, y, lamps.position.z, 0, 0, 0, [.34, .2, .1], 0, 1e6, 2.1, 0); W.add(glow.m); fx = sparks(9000); W.add(fx.m);
    stars = new THREE.InstancedMesh(starGeo(), new THREE.MeshBasicMaterial({ transparent: true, fog: false }), 40); stars.frustumCulled = false; stars.renderOrder = 950; stars.count = 0; stars.setColorAt(0, col.set('#fff')); W.add(stars); ringM = mesh(new THREE.TorusGeometry(1, .05, 8, 48), new THREE.MeshBasicMaterial({ color: '#fff3b8', transparent: true, opacity: .9, fog: false })); ringM.renderOrder = 948; ringM.visible = false; W.add(ringM);
  }

  /* ---------- 시작과 끝 ---------- */
  async function go(level) {
    if (st !== 'off' || !on) return; c.stopWalk(); st = 'wait'; t = 0; lv = level; const w = W = c.world(); document.body.classList.add('inderby', 'infire'); let N = shuffle(Object.keys(DEAR)).slice(0, L().n); if (S.mate && DEAR[S.mate] && !N.includes(S.mate)) N[0] = S.mate; await c.need(N); if (c.world() !== w || st !== 'wait') return;
    size = ''; tip = night = flash = wi = count = best = beat = nth = 0; shot = ''; bag = ''; won = []; mine = null; art = null; K = []; rk = null; parts = []; dots = []; free = false; pen = false; act = null; A = []; dusk(); wish = wishes(N);
    from = [hero.x, hero.z]; if (hypot(hero.x - X, hero.z - Z) > 9) from = [X - 3, Z + 1]; hero.y = 0; hero.sp = 0; A = ['hero', ...N].map((who, i) => { const q = { i, who, say: 0, hx: 0, hz: 0 }; if (i) { q.b = c.addAnimal(who, X, Z); q.b.a = 0; q.tag = kit.tag(); } return q; }); H = A[0]; act = A[1]; homes(true); area();
    const jar = k => `<button class="jar" data-j="${k}" style="--c:${DUST[k][1]}"><i></i><span>${tr(DUST[k][0])}</span></button>`;
    kit.ui('fireui', `<p class="dt"><b>${icon('star')}</b><span>${tr(NIGHTS[lv])}</span></p><div class="fwb off"><div class="bd"><canvas></canvas><canvas></canvas></div><div class="jr"><div class="sw"><i></i><span></span></div>${[...'rybw'].map(jar).join('')}</div><div class="fb"><button class="btn soft" data-f="wipe">${tr('지우기')}</button><button class="btn" data-f="go">${tr('쏘아 올리기!')}</button></div></div>`, leave);
    kit.box.addEventListener('click', e => { const j = e.target.closest('[data-j]'), f = e.target.closest('[data-f]'); if (j) pour(j.dataset.j); else if (f) f.dataset.f === 'wipe' ? wipe() : ready(); });
    const cv = $b('canvas:last-child'), at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; }; cv.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); try { cv.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } pen = true; last = null; ink(at(e), true); }; cv.onpointermove = e => { if (pen) for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) ink(at(q)); }; cv.onpointerup = cv.onpointercancel = () => { pen = false; last = null; };
    music('moon', true); st = 'in'; t = 0; sfx.twinkle(); if (sign) sign.visible = false; if (c.flags) c.flags.visible = false; c.save(); kit.note(`<b>${tr(NIGHTS[lv])}</b><span>${tr('내가 그린 그림이 밤하늘에서 터져요!')}</span>`);
  }
  function clean() {
    for (const q of A) { q.tag?.remove(); if (q.b) { q.b.m.removeFromParent(); c.free(q.b.m); } } A = []; H = act = null; if (sky) { sky.G.traverse(o => { if (o.material && o.material !== MAT.soft) { o.material.map?.dispose(); o.material.dispose(); } if (o.isPoints || o === NT.mesh) o.geometry.dispose(); }); sky.G.removeFromParent(); } for (const f of [fx, glow]) if (f) { f.m.removeFromParent(); f.free(); } if (stars) { stars.removeFromParent(); stars.material.dispose(); stars.dispose(); } if (ringM) { ringM.removeFromParent(); ringM.geometry.dispose(); ringM.material.dispose(); }
    sky = NT = fx = glow = stars = ringM = null; K = []; rk = null; kit.shut(); document.body.classList.remove('inderby', 'infire', 'insky'); hero.y = 0; hero.cheer = 0; if (sign) sign.visible = true; if (c.flags) c.flags.visible = true;
  }
  function leave() { clean(); st = 'off'; kit.recall(); hero.x = X - 3.2; hero.z = Z + 3.7; hero.a = 0; hero.sp = 0; music(-1); c.tune(); }
  function stop() { if (st !== 'off') clean(); kit.forget(); st = 'off'; sign = null; }

  /* ---------- 소원: 그림과 색 ---------- */
  function wishes(N) {
    const used = new Set(), out = []; for (let i = 0; i < L().wish; i++) {
      const who = i % N.length, pool = (lv ? DEAR[N[who]] : EASY).filter(k => !used.has(k)), k = pick(pool.length ? pool : Object.keys(ART).filter(k => !used.has(k))); used.add(k);
      const a = lv === 0 ? pick(i ? ['ry', 'by', 'br'] : ['r', 'y', 'b']) : lv === 1 ? pick(['ry', 'by', 'br', 'rw', 'bw']) : pick(['brw', 'bwy', 'rwy', 'bry']), b = lv === 0 ? a : pick((lv === 1 ? ['r', 'y', 'b', 'w'] : ['ry', 'by', 'br', 'rw', 'bw', 'y']).filter(q => q !== a)); out.push({ who: who + 1, k, cols: ART[k][1].length > 1 ? [a, b] : [a] });
    } return out;
  }
  function ask() {
    const w = wish[wi]; free = wi >= wish.length; if (free) act = A[A.length - 1]; else act = A[w.who]; st = 'draw'; homes(); document.body.classList.remove('insky'); t = 0; pi = 0; dots = []; last = null; pen = false; run = err = bad = still = 0; bag = '';
    parts = []; if (!free) ART[w.k][1].forEach((lines, i) => { const k = w.cols[min(i, w.cols.length - 1)], pts = lines.flatMap((l, j) => walk(l, .075).map(p => [...p, j])), old = parts.at(-1); if (old && old.k === k) { const o = old.lines; old.pts.push(...pts.map(p => [p[0], p[1], p[2] + o])); old.lines += lines.length; } else parts.push({ k, pts, lines: lines.length }); }); for (const p of parts) p.hit = new Uint8Array(p.pts.length);
    const B = kit.box; B.classList.toggle('free', free); $b('.fwb').className = 'fwb'; $b('.dt b').textContent = `${wi + 1}/${wish.length + 1}`; $b('.dt span').textContent = free ? tr('내 마음대로!') : tr(ART[w.k][0]); kit.note(''); size = ''; area(); jars(); sfx.pop(); jump(act.b);
    if (free) { kit.talk(act, tr(pick(['이번엔 네 마음대로 그려 봐!', '네 이름을 써 볼까?', '아무도 본 적 없는 불꽃을 그려 줘!'])), 7); if (!tip || tip < 4) { tip = 4; hint(tr('색을 바꿔 가며 마음껏 그려요!'), 4); } } else { want(); if (!tip) { tip = 1; hint(parts[0].k.length > 1 ? tr('가루 두 가지를 섞으면 새로운 색이 돼요!') : tr('가루를 고르고, 반짝이는 점을 따라 그려요!'), 5); } else if (tip < 2 && parts[0].k.length > 1) { tip = 2; hint(tr('가루 두 가지를 섞으면 새로운 색이 돼요!'), 4); } else if (tip < 3 && parts[0].k.length > 2) { tip = 3; hint(tr('이번엔 가루 세 가지를 섞어요!'), 4); } }
  }
  const part = () => parts[pi], want = () => { const c1 = tr(MIX[part().k][0]); kit.talk(act, pi ? tr('이제 {0}으로!', c1) : `${tr(ART[wish[wi].k][0])} ${tr('{0}으로 그려 줘!', c1)}`, 99); };

  /* ---------- 가루 섞기 ---------- */
  function jars() { const w = !free && bad && part() ? part().k : bag, miss = [...w].filter(k => !bag.includes(k)), need = miss.length ? miss : [...bag].filter(k => !w.includes(k)); for (const e of kit.box.querySelectorAll('.jar')) { const k = e.dataset.j, o = bag.includes(k); e.classList.toggle('on', o); e.classList.toggle('need', need.includes(k)); e.setAttribute('aria-pressed', o); } const s = $b('.sw'); s.style.setProperty('--c', paint(bag)); s.querySelector('span').textContent = bag ? tr(MIX[bag][0]) : tr('색 만들기'); s.classList.toggle('ok', !free && !!part() && bag === part().k); }
  function pour(k) {
    if (st !== 'draw') return; still = 0; bag = [...(bag.includes(k) ? bag.replace(k, '') : bag + k)].sort().join(''); run = random() * 3; bag.includes(k) ? sfx.munch() : sfx.pop(); jars(); const s = $b('.sw'); s.classList.remove('hop'); void s.offsetWidth; s.classList.add('hop');
    if (!free && bag === part().k) { sfx.friend(3); if (bad) kit.talk(act, tr('맞아, 바로 그 색이야!'), 1.6); bad = 0; jars(); later = 1.7; } else if (bag === 'bry' && !me().rain) { me().rain = 1; hint(tr('우아! 셋을 다 섞으면 무지개색이에요!'), 3); sfx.win(); c.save(); }
  }
  let later = 0;
  function wrong() { bad++; sfx.no(); const e = $b('.bd'); e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); const c1 = tr(MIX[part().k][0]); kit.talk(act, bag ? tr('음, {0}이 필요해!', c1) : tr('먼저 가루를 골라 줘!'), 2.4); later = 2.5; jars(); }

  /* ---------- 그리기 ---------- */
  function board(re) {
    const e = $b('.bd'); if (!e) return; const n = e.clientWidth, k = min(2, devicePixelRatio || 1); if (!n) return; for (const v of e.children) if (v.width !== round(n * k)) { v.width = v.height = round(n * k); re = true; } if (re) { const g = e.lastChild.getContext('2d'); g.clearRect(0, 0, g.canvas.width, g.canvas.height); let a = null; for (const d of dots) { stroke(g, d[3] ? null : a, d); a = d; } }
  }
  function stroke(g, a, b) { const R = g.canvas.width / 2, x = b[0] * R + R, y = R - b[1] * R, cc = unpack(b[2]); g.lineCap = 'round'; for (const [w, q, al] of [[.19, 0, .16], [.1, 0, .5], [.04, .65, .95]]) { g.strokeStyle = css(cc.map(v => v + (1 - v) * q)); g.globalAlpha = al; g.lineWidth = w * R; g.beginPath(); g.moveTo(a ? a[0] * R + R : x, a ? R - a[1] * R : y + .01); g.lineTo(x, y); g.stroke(); } g.globalAlpha = 1; g.fillStyle = '#ffffff'; for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(x + rnd(-.09, .09) * R, y + rnd(-.09, .09) * R, rnd(.004, .014) * R, 0, 7); g.fill(); } }
  function guide() {
    const g = $b('canvas')?.getContext('2d'); if (!g) return; const n = g.canvas.width, R = n / 2, q = g.createRadialGradient(R, R * .8, R * .1, R, R, R); q.addColorStop(0, '#35418a'); q.addColorStop(1, '#1b2152'); g.fillStyle = q; g.beginPath(); g.arc(R, R, R, 0, 7); g.fill(); parts.forEach((p, i) => { if (i < pi) return; const now = i === pi; g.fillStyle = now ? css(tint(p.k, T * 2)) : '#ffffff'; p.pts.forEach(([x, y], j) => { if (p.hit[j]) return; if (now && p.k.length > 2) g.fillStyle = css(tint(p.k, j * .075)); g.globalAlpha = now ? .62 + .3 * sin(T * 6 - j * .45) : .2; g.beginPath(); g.arc(R + x * R, R - y * R, R * (now ? .026 : .016), 0, 7); g.fill(); }); if (now && !pen) { const a = p.hit.findIndex(v => !v), k = a < 0 ? 0 : a + (T * 13 | 0) % max(1, min(26, p.pts.length - a)), [x, y] = p.pts[k]; g.globalAlpha = 1; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(R + x * R, R - y * R, R * .05, 0, 7); g.fill(); } }); g.globalAlpha = 1;
  }
  function ink([u, v], first) {
    if (first) last = null;
    if (st !== 'draw' || hypot(u, v) > .99) { last = null; return; } still = 0; const p = part(); if (free ? !bag : bag !== p.k) { if (first) free ? (sfx.no(), hint(tr('먼저 가루를 골라요!'), 2)) : wrong(); last = null; return; }
    if (dots.length >= FULL + (free ? 0 : 60)) { if (free && first) hint(tr('가루를 다 썼어요! 쏘아 올려 볼까요?'), 2.4); return; } const d = last ? hypot(u - last[0], v - last[1]) : 0; if (last && d < .03) return; const n = last ? ceil(d / .055) : 1, g = $b('canvas:last-child').getContext('2d'), a = last || [u, v];
    for (let i = 1; i <= n; i++) { const x = mix(a[0], u, i / n), y = mix(a[1], v, i / n), q = [x, y, pack(tint(bag, run)), last || i > 1 ? 0 : 1]; run += d / n; stroke(g, q[3] ? null : dots.at(-1), q); dots.push(q); if (p) { let e = 9; p.pts.forEach(([gx, gy], j) => { const f = hypot(gx - x, gy - y); if (f < e) e = f; if (f < TOL) p.hit[j] = 1; }); err += min(e, .4); } }
    last = [u, v]; const got = p ? p.hit.reduce((s, h) => s + h, 0) / p.pts.length : dots.length / FULL; if (dots.length % 4 === 0) sfx.soft([67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91][min(10, got * 11 | 0)], .12); if (p && got > .88 && whole(p)) next();
  }
  const whole = p => { const a = Array(p.lines).fill(0), n = Array(p.lines).fill(0); p.pts.forEach(([, , j], i) => { n[j]++; a[j] += p.hit[i]; }); return a.every((v, j) => v >= n[j] * .6); };
  function next() { p1(); pi++; last = null; pen = false; if (pi < parts.length) { bad = 0; still = 0; sfx.friend(5); want(); jars(); } else ready(); }
  const p1 = () => { const p = part(); p.hit.fill(1); $b('.bd').classList.remove('yay'); void $b('.bd').offsetWidth; $b('.bd').classList.add('yay'); };
  function wipe() { if (st !== 'draw') return; dots = []; last = null; run = 0; sfx.puff(); board(true); }
  function ready() {
    if (st !== 'draw') return; if (free && dots.length < 10) { sfx.no(); hint(tr('조금만 더 그려 볼까요?'), 2); return; } art = dots.map(d => d.slice(0, 3)); if (free) { mine = art; const D = me(); D.art.unshift(freeze(art)); D.art.length = min(6, D.art.length); D.k = 0; c.save(); } st = 'done'; t = 0; sfx.bloom(); act.say = 0; $b('.fwb').classList.add('up');
  }

  /* ---------- 쏘기: 불꽃이 고리에 들어갔을 때 톡 ---------- */
  function launch() { st = 'fly'; t = 0; homes(); document.body.classList.add('insky'); $b('.fwb').className = 'fwb off'; rk = { t: -1, rx: PL.x + (lv ? rnd(-.22, .22) * PL.w : 0), ry: PL.y0 + PL.h * .56, sy: .8, w: rnd(0, 6), c: unpack(art[art.length >> 1][2]), x: 0, y: 0 }; $b('.dt b').innerHTML = icon('star'); $b('.dt span').textContent = tr('고리에서 톡!'); if (tip < 5) { tip = 5; hint(tr('불꽃이 고리 안에 들어가면 화면을 톡 눌러요!'), 4); } }
  function fly(dt) { const u = L(), was = rk.t; rk.t += dt; if (was < 0 && rk.t >= 0) { sfx.whee(); sfx.puff(); } if (rk.t < 0) return; const k = rk.t / u.up; rk.y = rk.sy + (rk.ry - rk.sy) * (1 - (1 - min(k, 1)) ** 1.25) + max(0, k - 1) * (rk.ry - rk.sy) * .5; rk.x = rk.rx + sin(rk.t * 3.2 + rk.w) * u.sway * .3 * min(1, abs(1 - k) * 3); fx.trail(rk.x, rk.y - .1, PL.z, rk.c, 1.4); if (k > 1.38) bang(); }
  function bang() {
    const R = L().ring * PL.h / 6.2, d = abs(rk.y - rk.ry), q = d < R * .45 ? 2 : d < R * 1.05 ? 1 : 0, s = big() * [.55, .92, 1.08][q], x = clamp(rk.x, PL.x - max(0, PL.w / 2 - s), PL.x + max(0, PL.w / 2 - s)), y = q ? PL.y0 + PL.h * .56 : clamp(rk.y, PL.y0 + s, PL.y0 + PL.h - s); st = 'boom'; t = 0; ringM.visible = false; c.$('msg').classList.add('off'); fx.art(x, y, PL.z, s, art); lightUp(rk.c, [.6, 1, 1.25][q]); sfx.boom(q); if (q) fx.crackle(x, y, PL.z, s * 1.1, [1, .95, .7], .5, 20); if (q > 1) { fx.art(x, y, PL.z - .3, s * 1.22, art.filter((_, i) => i % 2).map(p => [p[0], p[1], 0xffe6a0]), .22, 2.2); for (const e of [-1, 1]) fx.ball(x + e * PL.w * .34, y - PL.h * .2, PL.z, big() * .36, rk.c, [1, .85, .4], .35, 22); }
    const p = clamp(1.15 - err / max(1, dots.length) / .09 * .5, 0, 1); if (!free) won.push(p * 10 + [6, 14, 20][q]); rk = null; kit.note(`<b>${tr(['조금 아쉬워요!', '좋아요!', '완벽해요!'][q])}</b>`, 'win'); act.word = tr(free ? '너만의 불꽃이야! 정말 멋져!' : ['히히, 조그맣지만 귀여워!', '정말 예쁘다! 고마워!', '우아! 최고로 멋진 불꽃이야!'][q]); if (q) sfx.cheer(); for (const a of A) if (a.b && random() < .4 + q * .3) jump(a.b);
  }
  function lightUp(k, v = 1) { flash = min(1.3, flash * .5 + v); fcol = k; }

  /* ---------- 불꽃 잔치: 올라오는 불꽃을 누르면 옆의 불꽃까지 이어서 터진다 ---------- */
  function party() { st = 'party'; t = 0; $b('.fwb').className = 'fwb off'; document.body.classList.add('insky'); homes(); left = PARTY; born = .4; K = []; count = best = nth = 0; music('danube', true); $b('.dt b').textContent = PARTY; $b('.dt span').textContent = tr('불꽃 {0}개', 0); kit.note(`<b>${tr('불꽃 잔치!')}</b>`, 'dcnt'); sfx.win(); hint(tr('올라오는 불꽃을 톡톡! 가까이 모였을 때 누르면 이어서 터져요.'), 4.5); setTimeout(() => { if (kit.box && st === 'party') kit.note(''); }, 1100); }
  const GLOW = ['#ff7f8f', '#ffb04a', '#ffe35a', '#7fe08a', '#7fc8ff', '#c08aff', '#ff9fd0'];
  function rise() { nth++; const n = min(1 + (random() < .55 ? 1 : 0) + (random() < .3 + lv * .1 ? 1 : 0), 36 - K.length), x = PL.x + rnd(-.42, .42) * PL.w, top = PL.y0 + PL.h * rnd(.45, .92), gold = nth % 7 === 0; for (let i = 0; i < n; i++) K.push({ x: clamp(x + (i ? rnd(-.2, .2) * PL.w : 0), PL.x - PL.w * .47, PL.x + PL.w * .47), y: .8, top: clamp(top + (i ? rnd(-.16, .16) * PL.h : 0), PL.y0 + PL.h * .3, PL.y0 + PL.h * .95), t: -i * .12, up: rnd(1, 1.35), life: rnd(2.5, 3), c: rgb(pick(GLOW)), gold: gold && !i, fuse: 0, n: 0, w: rnd(0, 6) }); if (random() < .5) sfx.whee(.5); }
  function pop(q, n = 1) {
    K.splice(K.indexOf(q), 1); count++; best = max(best, n); const s = big() * (q.gold ? .95 : rnd(.42, .6)), w = [1, .95, .8], f = q.gold ? 5 : random() * 5 | 0; if (f === 5) fx.art(q.x, clamp(q.y, PL.y0 + s * .8, PL.y0 + PL.h), PL.z, s, pool()); else if (f === 4) fx.ring(q.x, q.y, PL.z, s, rgb(pick(GLOW)), q.c); else if (f === 3) fx.willow(q.x, q.y, PL.z, s, [1, .82, .4]); else if (f === 2) fx.art(q.x, q.y, PL.z, s, artDots(pick(['heart', 'star', 'flower']), [pick(['r', 'y', 'bw', 'rw', 'by'])], .1), 0, 2.2); else fx.ball(q.x, q.y, PL.z, s, q.c, f ? w : rgb(pick(GLOW)), 0, 38);
    lightUp(q.c, q.gold ? 1.1 : .5); sfx.boom(q.gold ? 2 : 0); sfx.hit(); const r = PL.h * (q.gold ? .34 : .2); for (const o of K) if (!o.fuse && o.t > .15 && hypot(o.x - q.x, o.y - q.y) < r) { o.fuse = rnd(.12, .22); o.n = n + 1; } if (n > 2) float(q.x, q.y, tr('{0}연속!', n)); if (n === 5) sfx.cheer(); $b('.dt span').textContent = tr('불꽃 {0}개', count); if (random() < .3) { const a = pick(A); if (a.b) jump(a.b); }
  }
  const pool = () => { const D = me().art, a = [mine, ...won.length ? wish.map(w => artDots(w.k, w.cols, .08)) : []].filter(Boolean); return pick(a.length ? a : [thaw(D[0] || [])]); };
  function float(x, y, s) { const p = project(x, y, PL.z), e = document.createElement('div'); e.className = 'fpop'; e.textContent = s; e.style.left = clamp(p[0], 60, innerWidth - 60) + 'px'; e.style.top = max(110, p[1]) + 'px'; kit.box.append(e); setTimeout(() => e.remove(), 800); }
  function stepParty(dt) {
    const was = left; left = max(0, left - dt); if (left > .8 && (born -= dt) < 0) { rise(); born = L().every * rnd(.8, 1.2) * (left < 5 ? .7 : 1.25); }
    for (const q of [...K]) { q.t += dt; if (q.t < 0) continue; if (q.fuse > 0 && (q.fuse -= dt) <= 0) { pop(q, q.n); continue; } const k = min(1, q.t / q.up); q.y = .8 + (q.top - .8) * (1 - (1 - k) ** 1.7) + sin(q.t * 3 + q.w) * .06 * k; if (k < .96) fx.trail(q.x, q.y - .12, PL.z, q.c); if (q.t > q.life) { K.splice(K.indexOf(q), 1); fx.crackle(q.x, q.y, PL.z, .25, q.c, 0, 5); } }
    const s = ceil(left), b = $b('.dt b'); if (b.textContent !== String(s)) { b.textContent = s; if (s <= 3 && s) sfx.click(); } if (was >= 5 && left < 5) $b('.dt').classList.add('hurry'); if (left <= 0) finale();
  }
  /* 마지막 한 발: 내가 고른 그림이 가장 크게 */
  function finale() { st = 'last'; t = 0; $b('.dt').hidden = true; for (const q of [...K]) { q.fuse = q.fuse || rnd(.05, .6); q.n = 1; } rk = { t: 0, x: PL.x, y: .8 }; sfx.whee(); hint(tr('마지막 한 발! 내 불꽃이 올라가요!'), 3); art = thaw(me().art[me().k ?? 0] || me().art[0] || freeze(mine || artDots('heart', ['rw']))); }
  function stepLast(dt) {
    for (const q of [...K]) if ((q.fuse -= dt) <= 0) pop(q, 1); if (rk) { rk.t += dt; const k = min(1, rk.t / 1.5); rk.x = PL.x; rk.y = .8 + (PL.y0 + PL.h * .56 - .8) * (1 - (1 - k) ** 1.6); fx.trail(rk.x, rk.y, PL.z, [1, .9, .5], 2); fx.trail(rk.x, rk.y - .15, PL.z, [1, .7, .8], 1.6); if (k >= 1) { const y = PL.y0 + PL.h * .56, R = big(); fx.art(rk.x, y, PL.z, R * 1.12, art, 0, 3.6); fx.art(rk.x, y, PL.z - .3, R * 1.26, art.filter((_, i) => i % 2).map(p => [p[0], p[1], 0xfff0c0]), .3, 2.6); for (const e of [-1, 1]) { fx.willow(rk.x + e * PL.w * .3, y + PL.h * .1, PL.z - .4, R * .8, [1, .8, .38], .5); fx.ball(rk.x + e * PL.w * .36, y - PL.h * .24, PL.z, R * .4, rgb(pick(GLOW)), [1, 1, .9], .9, 26); } lightUp([1, .9, .7], 1.4); sfx.boom(2); sfx.cheer(); hero.cheer = 3; for (const a of A) if (a.b) jump(a.b); rk = null; } } if (t > 5.2) toPhoto();
  }

  /* ---------- 기념사진과 결과 ---------- */
  function toPhoto() { st = 'photo'; document.body.classList.remove('insky'); t = 0; c.$('msg').classList.add('off'); kit.note(''); stars.count = 0; K = []; const at = A.length > 3 ? [-.8, .8, -2.4, 2.4] : [0, -1.65, 1.65]; A.forEach((q, i) => { q.px = X + at[i]; q.pz = Z + (abs(at[i]) > 2 ? .5 : .9); q.say = 0; }); music('joy', true); }
  function stepPhoto(dt) {
    for (const q of A) if (q.b) { const d = c.goto(q.b, q.px, q.pz, 6, dt); if (d < .1) { q.b.moving = false; turn(q.b, 0, dt * 9); if (!q.b.hop && random() < dt * 1.3) jump(q.b); } } const d = hypot(H.px - hero.x, H.pz - hero.z), k = min(1, dt * 4.5); hero.x += (H.px - hero.x) * k; hero.z += (H.pz - hero.z) * k; hero.sp = d > .3 ? 4 : 0; turn(hero, d > .3 ? atan2(H.px - hero.x, H.pz - hero.z) : 0, dt * 10); if (st !== 'photo') return; const at = s => t > s && t - dt <= s;
    if (at(1.5)) { kit.note(`<b>${tr('하나, 둘, 셋!')}</b>`, 'win'); sfx.whee(); } if (at(2.2)) { fx.art(X, 3.75, Z - 1.2, 1.2, art, 0, 4.5); const o = won.length ? wish : []; o.slice(0, 2).forEach((w, i) => fx.art(X + (i ? 2.4 : -2.4), 3.6, Z - 1.3, .85, artDots(w.k, w.cols, .08), .12 + i * .1, 4.5)); lightUp([1, .9, .8], 1.2); sfx.boom(2); }
    if (t > 3.05 && !shot) { kit.note(''); const a = project(X - 3.3, 2.4, Z + .9), b = project(X + 3.3, 2.4, Z + .9); shot = kit.snap((a[0] + b[0]) / 2, a[1], b[0] - a[0]); hero.cheer = 9; } if (t > 4) result();
  }
  function result() {
    st = 'card'; const w = won.reduce((s, v) => s + v, 0) / (30 * wish.length) * 55 + min(1, count / L().goal) * 45, n3 = w >= 76 ? 3 : w >= 50 ? 2 : w >= 24 ? 1 : 0, old = me().best || 0; me().best = max(old, count); kit.finish({ win: n3 > 0, n3, lv, plus: min(20, count >> 1), shot, title: n3 > 2 ? tr('밤하늘에 꽃이 활짝 피었어요!') : n3 ? tr('불꽃놀이 성공!') : tr('조금만 더 쏘아 볼까요?'), sub: count > old && old ? tr('불꽃 {0}개! 새 기록이에요.', count) : tr('불꽃 {0}개를 터뜨렸어요!', count) }, l => { leave(); if (l >= 0) go(l); });
  }

  /* ---------- 손가락 ---------- */
  function tap(e) {
    if (st === 'off') return false; if (st === 'in' && me().n && t > .8) t = max(t, 9); if (st === 'fly' && rk?.t > .25) bang(); else if (st === 'boom' && t > 1.5) t = 9;
    else if (st === 'party') { const p = e ? see(e.clientX, e.clientY) : K.length ? [K[0].x, K[0].y] : [PL.x, PL.y0]; let b = null, bd = PL.h * .15; for (const q of K) if (q.t > .1 && !q.fuse) { const d = hypot(q.x - p[0], q.y - p[1]); if (d < bd) { bd = d; b = q; } } if (b) pop(b); else { fx.crackle(p[0], p[1], PL.z, .3, [1, .9, .6], 0, 7); sfx.soft(84, .1); } } return true;
  }

  /* ---------- 매 순간 ---------- */
  function step(dt, now, open) {
    T = now; if (!on || st === 'off') return; kit.away(A.slice(1).map(q => q.who), X, Z, 9); if (st === 'wait' || !H) return; if (!open && st !== 'card') return; t += dt; area(); night = min(1, night + dt / 1.6); flash = max(0, flash - dt * 1.5); const E = night * night * (3 - 2 * night);
    NT.k = E; const f = min(1, flash), D = NT.mesh.material.uniforms.uD.value; D.setRGB(mix(.17, .36 + fcol[0] * .4, f), mix(.2, .36 + fcol[1] * .4, f), mix(.42, .5 + fcol[2] * .4, f)); NT.light([...A.map(q => ({ x: q.b ? q.b.x : hero.x, y: 1.1, z: q.b ? q.b.z : hero.z, r: 1.7, k: .62 })), ...sky.at.map(p => ({ x: sky.lamps.position.x + p[0], y: p[1], z: sky.lamps.position.z, r: 1.25, k: .5 })), ...near().map(p => ({ x: p.x, y: 2.58, z: p.z, r: .6, k: .85 }))], c.cam); sky.dots.forEach((p, i) => { p.material.opacity = E * (.75 + .25 * sin(T * (1.3 + i) + i * 2)); }); if (sky.fly) { const p = sky.fly.geometry.attributes.position; sky.bugs.forEach((b, i) => p.setXYZ(i, b[0] + sin(T * .5 + b[3]) * .8, b[1] + sin(T * .9 + b[3] * 2) * .3, b[2])); p.needsUpdate = true; sky.fly.material.opacity = E * (.62 + .38 * sin(T * 2.2)); } sky.moon.material.opacity = E; sky.lamps.material.opacity = E; sky.poles.material.opacity = E; glow.m.visible = night > .5; const hh = c.renderer.domElement.height; fx.step(dt, hh); glow.step(dt, hh);
    if (st === 'in') { const k = min(1, t / 1.2); hero.x = mix(from[0], H.hx, k); hero.z = mix(from[1], H.hz, k); hero.sp = k < 1 ? 6 : 0; turn(hero, k < 1 ? atan2(H.hx - from[0], H.hz - from[1]) : 0, dt * 9); A.forEach((q, i) => { if (i && t > 1.3 + (i - 1) * 1.1 && !q.hi) { q.hi = 1; jump(q.b); kit.talk(q, tr(HI[q.who]), 1.1); sfx.pop(); } }); if (t > 1.5 + (A.length - 1) * 1.1) ask(); }
    else if (st === 'draw') { still += dt; if ((tick -= dt) < 0) { tick = .05; guide(); } board(); if (later > 0 && (later -= dt) <= 0 && !free && part()) want(); if (!free && still > 7 && bag !== part().k && !bad) { bad = 1; jars(); } }
    else if (st === 'done') { if (t > .75) launch(); } else if (st === 'fly') fly(dt); else if (st === 'boom') { if (act.word && t > .7) { kit.talk(act, act.word, 2.2); act.word = ''; } if (t > 3.3) { kit.note(''); act.say = 0; wi++; if (free) party(); else ask(); } } else if (st === 'party') stepParty(dt); else if (st === 'last') stepLast(dt); else stepPhoto(dt);
    if (st === 'off' || !H) return; draw(dt);
  }
  function draw(dt) {
    const front = /in|draw|done/.test(st), back = /fly|boom|party|last/.test(st); if (front || back) { if (st !== 'in') { hero.sp = 0; hero.x += (H.hx - hero.x) * min(1, dt * 6); hero.z += (H.hz - hero.z) * min(1, dt * 6); turn(hero, back ? PI : act ? .22 : 0, dt * 8); } for (const q of A) if (q.b) { const d = c.goto(q.b, q.hx, q.hz, 6, dt); if (d < .12) { q.b.moving = false; turn(q.b, back ? PI + sin(T * .8 + q.i) * .12 : q === act ? -.25 : 0, dt * 8); if (/party|last/.test(st) && !q.b.hop && random() < dt * .8) jump(q.b); } } }
    const m = c.$('msg'), top = st === 'draw' && tall() && !m.classList.contains('off') ? m.getBoundingClientRect().bottom + 5 : 64, edge = /draw|done/.test(st) && !tall() ? ($b('.bd')?.getBoundingClientRect().left || innerWidth) - 14 : innerWidth; for (const q of A) if (q.b) { c.drawAnimal(q.b, dt); kit.say(q, q.b.x, 1.95, q.b.z, dt, top, edge); }
    let n = 0; const put = (x, y, s, a, k) => { m4.compose(v3.set(x, y, PL.z + .1), q4.setFromEuler(e3.set(0, 0, a)), s3.setScalar(s)); stars.setMatrixAt(n, m4); stars.setColorAt(n++, col.setRGB(...k, THREE.SRGBColorSpace)); }; if (rk && rk.t >= 0) put(rk.x, rk.y, PL.h * .1, T * 5, [1, .95, .7]); for (const q of K) if (q.t > 0 && n < 40) put(q.x, q.y, PL.h * (q.gold ? .15 : .1) * (1 + sin(T * 9 + q.w) * .1) * (q.t > q.life - .5 ? .6 : 1), T * 2 + q.w, q.gold ? [1, .85, .3] : q.c); stars.count = n; stars.instanceMatrix.needsUpdate = true; stars.instanceColor.needsUpdate = true;
    ringM.visible = st === 'fly'; if (ringM.visible) { const R = L().ring * PL.h / 6.2, near = rk && rk.t > 0 && abs(rk.y - rk.ry) < R; ringM.position.set(rk.rx, rk.ry, PL.z); ringM.scale.setScalar(R * (1 + sin(T * 6) * .04) * (near ? 1.12 : 1)); ringM.material.color.set(near ? '#7dffa0' : '#fff3b8'); }
  }

  /* ---------- 카메라 ---------- */
  function view(l, e, v, asp) {
    if (st === 'off' || st === 'wait' || !H) return false; if (/photo|card/.test(st)) { const h = 2.75, w = 3.4, P = (v ? 130 : 20) / innerHeight, Dd = max(w / (T17 * asp), h / (T17 * (1 - P))); l.set(X, 2.5, Z + .6); e.set(X, 2.5 + sin(.04) * Dd, Z + .6 + cos(.04) * Dd); return true; }
    if (!/in|draw|done/.test(st)) { const E = eye(); e.set(E.x, E.y, E.z); l.set(E.x, E.y + sin(E.up) * 10, E.z - cos(E.up) * 10); return true; }
    /* 그리는 동안: 그림판이 가리지 않는 빈자리에 나와 친구가 보이게 */
    const b = $b('.bd')?.getBoundingClientRect(), P = spots(), w = innerWidth, h = innerHeight, r = v ? { l: 0, r: w, t: 60, b: (b?.top || h * .45) - 2 } : { l: 0, r: (b?.left || w * .5) - 4, t: 50, b: h }, low = r.b - r.t < 215, cx = X + (P.me[0] + P.on[0]) / 2, cz = Z + P.me[1], cy = low ? 1.75 : 1.32, m = min((r.r - r.l) / (P.on[0] - P.me[0] + 1.75), (r.b - r.t) / (low ? 1.95 : 2.85)), nx = (r.l + r.r) / w - 1, ny = 1 - (r.t + r.b) / h, yaw = atan(-nx * T17 * asp), D = min(17, h / m / (2 * T17) * (1 + (nx * T17 * asp) ** 2)), p = .06 + atan(ny * T17);
    e.set(cx, cy + sin(.06) * D, cz + cos(.06) * D); l.set(e.x + sin(yaw) * cos(p) * 10, e.y - sin(p) * 10, e.z - cos(yaw) * cos(p) * 10); return true;
  }
  return {
    start, stop, step, tap, view, go, card, near: () => null, press: () => [], get busy() { return st !== 'off'; }, get st() { return st; }, get A() { return A; }, get PL() { return PL; }, get K() { return K; }, get rk() { return rk; }, get left() { return left; }, set left(v) { left = v; }, get count() { return count; }, get wish() { return wish; }, get wi() { return wi; }, set wi(v) { wi = v; }, get free() { return free; }, get part() { return parts[pi]; }, get dots() { return dots; }, get bag() { return bag; }, get won() { return won; }, ring: () => L().ring * PL.h / 6.2, toParty: party, pour, ink, ready, lift: () => { last = null; },
    pose(m) { if (st === 'off' || !H) return; const b = m.b; if (!b.armR) return; if (st === 'draw') { b.armR.rotation.set(-1.05 + (pen ? sin(T * 13) * .16 : sin(T * 2) * .04), 0, -.35 + (pen ? cos(T * 10) * .2 : 0)); b.foreR?.rotation.set(-.5, 0, 0); } else if (/photo/.test(st) && !(hero.sp > 1)) { b.armL.rotation.set(0, 0, 2.3); b.armR.rotation.set(0, 0, -2.3); } else if (/fly|boom|party|last/.test(st) && !hero.cheer) { b.head?.rotation.set(-.3, 0, 0); if (st !== 'fly' && t < 2.2) { b.armL.rotation.set(0, 0, 2.2 + sin(T * 8) * .15); b.armR.rotation.set(0, 0, -2.2 - sin(T * 8) * .15); } } },
  };
}
