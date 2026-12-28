// 구름 위 빵집: 구름 반죽을 손가락으로 빚어 구우면, 만든 모양 그대로 빵이 살아나 하늘 손님을 돕는다.
// 날아가기(fly) → 빚기(shape) → 굽기(bake) → 눈뜨기(wake) → 해 보기(use) → 기뻐하기(joy) 또는 앗(oops) → … → 빵 잔치(party)
import { THREE, Clay, SHAPES, MAT, mesh, rnd, pick, clamp, mix, ease, shuffle, RAIN, shout, ride, own, stars, tr } from './kit.js';
import { Dough, Loaf, breadMat, sized } from './dough.js';
import { sky, isle, puffG, far, CM, prop, shopShip, sunny, faceOf, sprinkG } from './bakeart.js';
import { SITES, KINDS } from './bakefolk.js';
import { TASTE, packLoaf, keepLoaf, loafRow } from '../bread.js';
const PI = Math.PI, S = Math.sin, C = Math.cos, hyp = Math.hypot, AMOUNT = 8, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, PETS = ['rabbit', 'fox', 'hedgehog', 'puppy', 'hamster', 'penguin', 'sheep', 'squirrel', 'cat', 'bear'];
const HAND = '<svg viewBox="0 0 24 24" width="54" height="54"><path d="M9 12.2V4.6a2 2 0 0 1 4 0v5.2l5.2 1.3a2.6 2.6 0 0 1 1.9 2.9l-.7 4.4a3.2 3.2 0 0 1-3.2 2.7h-4.9a3.2 3.2 0 0 1-2.6-1.3L4.9 15.300a1.700 1.700 0 0 1 2.600-2.200z" fill="#fff" stroke="#4a3540" stroke-width="1.500" stroke-linejoin="round"/></svg>';

export default function start(c) {
  const h = c.hero, L = c.lv - 1, N = [3, 4, 5][L], met = c.keep('yum') || {}, fresh = !L && !Object.keys(met).length, $ = id => document.getElementById(id), bag = shuffle(KINDS).sort((a, b) => (met[a] || 0) - (met[b] || 0)).slice(0, N), order = fresh ? ['bridge', 'swing', 'wings'] : shuffle(bag);
  const XS = [0]; order.forEach((k, i) => XS.push(XS[i] + (k === 'wings' ? 62 : 32)));
  c.look({ ...c.stages[0], light: { hemi: ['#ffffff', '#cfd6f2', 2], sun: ['#fff6e6', 1.85], at: [-6, 13, 12] } }); c.sky('#dff3ff', 70, 220); c.fall(null); c.life(1e5); document.body.classList.add('inbake');
  const el = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; c.ui.append(d); return d; };
  const tools = el('tools dab', `<button data-k="taste" aria-label="${tr('맛 바꾸기')}"><i class="tst"></i><small></small></button><button data-k="new" aria-label="${tr('동글동글')}"><i>${c.icon('turn')}</i><small>${tr('동글동글')}</small></button>`), hand = el('bhand', HAND), oven = el('oven', '<i></i><b></b>'), say = c.tag(''), btn = $('throw'), lab = $('tThrow'); say.classList.add('talk'); say.hidden = true; hand.hidden = oven.hidden = true;
  tools.addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (!b || ph !== 'shape') return; e.preventDefault(); b.dataset.k === 'new' ? again() : flavour(); });

  /* ---------- 하늘과 빵집 ---------- */
  const dome = sky(c), LEN = XS[N]; far(c, -30, LEN + 40); const ship = shopShip(c), sun = sunny(c), face = faceOf(c), ST = stars(c, 120, .4), skiff = mesh(c.G3('bkskiff', () => puffG('#fff6fb', '#f3d5e6')), CM); c.g.add(skiff);
  const LON = new THREE.MeshLambertMaterial({ color: '#ffd23f', emissive: '#ff9d00', emissiveIntensity: .55 }), LOFF = new THREE.MeshLambertMaterial({ color: '#dfe6f5', transparent: true, opacity: .82 }), crew = [];
  const dotG = c.G3('bkghost', () => new THREE.SphereGeometry(.07, 8, 6)), dotM = new THREE.MeshBasicMaterial({ color: '#ff6f9d', transparent: true, opacity: .9, depthTest: false }), spr = sprinkG(c);
  const cutL = own(new THREE.Mesh(new THREE.PlaneGeometry(1, .09), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, depthTest: false }))); cutL.renderOrder = 9; cutL.visible = false; c.g.add(cutL);

  /* ---------- 지금의 손님 ---------- */
  let w = null, site = null, old = null, ph = 'fly', t = 0, k = 0, taste = 0, tries = 0, fails = 0, gold = 0, done = 0, touched = 0, idle = 0, soft = 0, dirty = false, lit = [], ready = false, fire = false, late = 0, bv = 0, res = '', spin = 0, told = {}, tick = 0, gl = null, lead = 0, stretch = 0; const P = new Map(), F = [], dim = { hw: 5, hh: 8, tall: true }, cam = { x: -9, y: 3, w: 11, h: 8 };
  const show = (d, on) => { if (d.hidden === on) d.hidden = !on; }, label = s => { btn.classList.toggle('off', !s); if (s && lab.dataset.s !== s) { lab.dataset.s = s; lab.textContent = tr(s); } if (!s) btn.classList.remove('pulse'); };
  function make(i) {
    const g = new THREE.Group(), kids = shuffle(PETS), kind = order[i]; g.position.x = XS[i]; c.g.add(g); F.length = 0;
    const q = w = { c, L, g, h, X: XS[i], k: kind, Clay, face, ph: '', tap: false, ride: 0, sq: 0, me: [0, 0, 0], b: { x: 0, y: 0, a: 0 }, m0: { x: 0, y: 0 }, G: (n, f) => c.G3('bk' + n, f), list: [],
      pal(x, y = 0, a = 0, s = 1) { const p = c.animal(kids.pop(), x, 0); g.add(p.m); Object.assign(p, { x, y, z: 0, a, size: s, home: [x, y, 0, a] }); q.list.push(p); return p; },
      isle(a, b, seed, deep = 2.6) { const m = mesh(c.G3(`bki${a}_${b}_${seed}`, () => isle(a, b, seed, deep)), CM); g.add(m); return m; },
      put(n, x, z, s, y = 0) { const m = prop(c, n); m.position.set(x, y, z); m.scale.setScalar(s); g.add(m); return m; },
      squash(v) { q.sq = v; }, dust(x, y, small) { c.burst(q.X + x, y, .4, small ? 2 : 7, 'puff', ['#ffffff', '#ffe9cf'], small ? 1 : 2.4, small ? .12 : .24); },
      love(a) { c.jump(a); c.burst(q.X + a.x, a.y + 1.6, .4, 9, 'heart', ['#ff6f91', '#ffb3c6', '#ffffff'], 3, .2); c.sfx.friend(3); },
      star(x, y, z = 0) { ST.add(q.X + x, y, z); }, stars(p) { q.at = p; }, star3(x, y, s) { const m = mesh(SHAPES.star, MAT.gold); m.position.set(x, y, 0); m.scale.setScalar(s); g.add(m); return m; },
      rainbow(x, y, z) { const m = own(new THREE.Mesh(new THREE.RingGeometry(3.4, 5.2, 48, 1, 0, PI), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform float k;void main(){float r=(length(p.xy)-3.4)/1.8,a=atan(p.y,-p.x)/3.1416;vec3 c=clamp(abs(fract(vec3(.78-r*.8)+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);gl_FragColor=vec4(mix(vec3(1.),c,.62),.62*smoothstep(0.,.16,r)*smoothstep(1.,.84,r)*smoothstep(k,k-.1,a));}' }))); m.position.set(x, y - 3, z); m.scale.setScalar(1.25); g.add(m); q.bow = m; } };
    q.wallMat = breadMat('#ffffff'); site = SITES[kind](q); q.site = site; q.D = null; lamps(); tries = 0; setup();
  }
  // 반죽 한 덩이를 놓는다 (처음부터 다시 빚을 때도)
  function setup() {
    if (w.B) { w.g.remove(w.B); w.loaf.g.dispose(); } const D = w.D = new Dough(...site.board, .1, AMOUNT); if (site.solid) D.solid(site.solid); D.set(site.start); w.mat ||= breadMat(TASTE[taste][1]); w.loaf = new Loaf(D, w.mat); w.B = new THREE.Group(); w.B.rotation.order = 'YXZ'; w.B.add(w.loaf.mesh); w.g.add(w.B); w.mat.userData.uBake.value = site.cut ? 1 : 0; w.mat.userData.uGold.value = w.mat.userData.uHot.value = 0; bv = 0; place(); w.loaf.draw(1.5, .8); dirty = true; soft = 0; w.drop = 1; lit = []; ready = false; P.clear(); face.g.visible = false; w.gh?.removeFromParent(); w.gh = null; if (site.exact === undefined && site.goal) w.goal = null;
  }
  function place() { const m = w.m0 = w.D.mid(); Object.assign(w.b, { x: m.x, y: m.y, z: 0, a: 0, pitch: 0, yaw: 0, bob: 0 }); w.loaf.mesh.position.set(-m.x, -m.y, 0); }
  const goalOf = () => w.goal ||= site.exact || sized(site.goal, w.D, AMOUNT);
  function lamps() {
    const L3 = site.lamps || (site.gauge ? [-1, 0, 1].map(i => [site.gauge[0] + i * .95, site.gauge[1] - Math.abs(i) * .22]) : []), sc = (site.lampS || 1) * .4; w.lamps = L3.map(([x, y]) => { const m = mesh(SHAPES.star, LOFF); m.position.set(x, y, .5); m.scale.setScalar(sc); m.castShadow = false; w.g.add(m); return { m, sc, on: false, p: 0 }; });
  }
  function ghost() { if (w.gh || !site.goal) return; const G = goalOf(), D = new Dough(...site.board, .1, AMOUNT); for (let i = 0; i < D.n; i++) D.f[i] = G(D.X(i), D.Y(i)); const pts = []; for (const { L } of D.loops()) { let d = .3; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; d += hyp(b[0] - a[0], b[1] - a[1]); if (d > .28) { d = 0; pts.push(a); } } } const m = w.gh = new THREE.InstancedMesh(dotG, dotM, pts.length), O = new THREE.Object3D(); pts.forEach((p, i) => { O.position.set(p[0], p[1], .5); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.frustumCulled = false; m.renderOrder = 8; w.g.add(m); }
  const to = (n, s = 0) => { ph = n; t = s; if (w) w.ph = n; fire = false; };
  function again() { if (site.cut) return; setup(); touched = 1; c.sfx.boing(); w.sq = 1; }
  function flavour() { taste = (taste + 1) % TASTE.length; paint(); w.mat.userData.uTint.value.set(TASTE[taste][1]); c.sfx.pop(); w.sq = .6; const m = w.D.mid(); c.burst(w.X + m.x, m.y, .8, 12, 'puff', [TASTE[taste][1], '#ffffff'], 3, .2); }
  function paint() { const [a, b] = tools.children; a.firstChild.style.background = TASTE[taste][1]; a.lastChild.textContent = tr(TASTE[taste][0]); for (const e of [a, b]) e.lastChild.classList.toggle('long', e.lastChild.textContent.length > 7); } paint();

  /* ---------- 손가락 ---------- */
  const _v = new THREE.Vector3(), under = (x, y) => { _v.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(c.cam).sub(c.cam.position); const s = -c.cam.position.z / _v.z; return [c.cam.position.x + _v.x * s - (w?.X || 0), c.cam.position.y + _v.y * s]; };
  function down(x, y, id) { if (ph === 'use' || ph === 'bake') { fire = true; return; } if (ph === 'glide') { P.set(id, { gx: x, gy: y, o: gl.want }); return; } if (ph !== 'shape' || w.drop > .3) return; const [a, b] = under(x, y); P.set(id, { x: a, y: b, nx: a, ny: b, sx: a, sy: b, t: 0, far: 0, out: w.D.at(a, b) <= 0 }); idle = 0; if (!site.cut && w.D.at(a, b) > 0) { w.poked = [a, b]; c.sfx.click(); } }
  function drag(x, y, id) { const p = P.get(id); if (!p) return; if (ph === 'glide') { gl.want = clamp(p.o - (y - p.gy) / innerHeight * dim.hh * 2.6, -1.5, 7.500); return; } if (ph !== 'shape') return; const [a, b] = under(x, y); p.nx = a; p.ny = b; p.far = Math.max(p.far, hyp(a - p.sx, b - p.sy)); }
  function up(id) {
    const p = P.get(id); P.delete(id); if (!p || ph !== 'shape' || p.sx === undefined) return; if (site.cut) { cutL.visible = false; if (p.far > 1) slice(p.sx, p.sy, p.nx, p.ny); return; } move(p); if (p.far < .22 && p.t < .4) poke(p.sx, p.sy);
  }
  function move(p) { const d = hyp(p.nx - p.x, p.ny - p.y); if (d < .03) return; w.D.pull(p.x, p.y, p.nx, p.ny, p.out ? .95 : site.r || 1.15, p.out); stretch += d; if (stretch > .5) { stretch = 0; const b = w.D.box(); c.sfx.soft([60, 62, 64, 67, 69, 72, 74, 76, 79, 81][clamp(Math.round((b.w + b.h - 6) * 1.6), 0, 9)], .16); } p.x = p.nx; p.y = p.ny; dirty = true; touched = Math.max(touched, 1); idle = 0; }
  function poke(x, y) {
    const D = w.D, q = D.holes.find(q => hyp(q.x - x, q.y - y) < q.r + .12); if (q) { const R = q.r + .5; for (let i = 0; i < D.n; i++) { const d = R - hyp(D.X(i) - q.x, D.Y(i) - q.y); if (d > 0 && D.lab[i] === 3) D.f[i] = .2; } c.sfx.boing(); } else if (D.at(x, y) > .28) { D.poke(x, y, .36); c.sfx.pop(); c.burst(w.X + x, y, .9, 8, 'puff', ['#ffffff', TASTE[taste][1]], 2.6, .18); } else return; dirty = true; soft = 26; touched = 2; w.sq = .5;
  }
  function slice(ax, ay, bx, by) { const l = hyp(bx - ax, by - ay), dx = (bx - ax) / l * 9, dy = (by - ay) / l * 9; if (!site.slice(ax - dx, ay - dy, bx + dx, by + dy)) return; touched = 1; c.sfx.hit(); c.sfx.rustle(); const m = w.D.mid(); c.burst(w.X + m.x, m.y, .8, 12, 'puff', ['#ffe0a6', '#ffffff'], 3, .16); show(say, false); to('use'); }

  /* ---------- 되는지 보기 ---------- */
  function judge() { const v = site.lit?.(w.D) || []; w.lamps.forEach((q, i) => { if (!!v[i] !== q.on) { q.on = !!v[i]; q.m.material = q.on ? LON : LOFF; q.p = q.on ? 1 : 0; if (q.on && touched) { c.sfx.note([76, 79, 83, 86][i % 4], .16); c.burst(w.X + q.m.position.x, q.m.position.y, .6, 6, 'star', ['#ffd24a', '#ffffff'], 2.4, .15); } } }); lit = v; const r = v.length > 0 && v.every(Boolean); if (r && !ready && touched) { c.sfx.bloom(); c.jump(site.who); face.wide = .4; if (!told.bake) { told.bake = 1; c.hint(tr('모양이 됐어요! 이제 구워요.'), 3); } } ready = r; }

  /* ---------- 흐름 ---------- */
  function begin() { to('shape'); touched = 0; idle = 0; say.innerHTML = tr(site.ask); say.classList.toggle('dn', !site.over); late = 0; if (site.how && !told[w.k]) { told[w.k] = 1; c.after(1.6, () => { if (ph === 'shape') c.hint(tr(site.how), 3.4); }); } }
  function bake() { if (site.cut) return; if (touched || tries) { P.clear(); place(); to('bake'); w.v = 0; c.sfx.twinkle(); h.throwT = 1; show(say, false); if (!told.oven) { told.oven = 1; c.hint(tr('노릇노릇해지면 톡 눌러 꺼내요!'), 3); } } else { c.sfx.no(); c.hint(tr('먼저 반죽을 빚어 봐요!'), 2); } }
  function take() { const v = w.v; if (v < .5) { c.hint(tr('조금만 더 구워요!'), 1.4); w.sq = .5; c.sfx.no(); return; } bv = v; const g = v > .82 && v < 1.24; w.gold = g; if (g) { gold++; c.star(4); c.sfx.cheer(); shout(c, tr('황금빵!')); c.burst(w.X + w.b.x, w.b.y, .8, 26, 'star', ['#ffd24a', '#fff2a0', '#ffffff'], 5, .2); } else { c.sfx.pop(); if (v > 1.24) c.hint(tr('조금 탔지만 맛있어요!'), 2); } to('wake'); }
  function wake() { const f = w.D.fat(), s = clamp(f.r * 1.02, .34, 1); w.B.add(face.g); face.g.position.set(f.x - w.m0.x, f.y - w.m0.y, f.z * 1.5 + .015); face.g.scale.setScalar(.01); w.fs = s; face.g.visible = true; face.sad = 0; face.wide = .7; w.sq = 1; c.sfx.squeak(); }
  function oops(why) { ph = 'oops'; w.ph = ph; t = 0; tries++; fails++; face.sad = 1; c.sfx.no(); label(''); c.hint(tr(site.tips[why] || ''), 3.6); }
  function joy() {
    to('joy'); label(''); face.sad = 0; face.wide = 1.2; c.sfx.win(); c.star(6); h.cheer = 1.6; met[w.k] = (met[w.k] || 0) + 1; c.keep('yum', met); shout(c, tr(['고마워!', '맛있는 빵이야!', '최고야!'][k % 3])); num();
    if (!site.cut) { c.burst(w.X + w.b.x, w.b.y + .5, .8, 20, 'heart', RAIN, 5, .2); crew.push(small()); save(); }
  }
  // 다 쓴 빵은 작아져서 빵집 배에 오른다
  function small() { const G = w.loaf.g, v = w.loaf.v, n = G.drawRange.count, q = new THREE.BufferGeometry(), m = w.m0, b = w.D.box(), s = 1.25 / Math.max(b.w, b.h); for (const [a, z] of [['position', 3], ['normal', 3], ['aE', 1]]) q.setAttribute(a, new THREE.BufferAttribute(G.attributes[a].array.slice(0, v * z), z)); q.setIndex(new THREE.BufferAttribute(G.index.array.slice(0, n), 1)); const mat = breadMat(TASTE[taste][1]); mat.userData.uBake.value = Math.min(bv, 1.3); mat.userData.uGold.value = w.gold ? .4 : 0; const me = own(new THREE.Mesh(q, mat)); me.position.set(-m.x, -b.y0, 0); me.castShadow = true; const g = new THREE.Group(), f = faceOf(c); g.add(me, f.g); f.g.visible = true; f.g.position.copy(face.g.position); f.g.position.y += m.y - b.y0; f.g.scale.copy(face.g.scale); g.scale.setScalar(.001); ship.add(g); return { g, f, s, t: 0, i: crew.length }; }
  const mine = []; function save() { const o = packLoaf(w.D, taste, bv, w.gold); mine.push(o); c.keep('loaves', keepLoaf(c.keep('loaves'), o)); }
  const num = () => c.num(`${c.icon('snack')}<b>${done + (ph === 'joy' ? 1 : 0)}</b>/${N}`);
  function next() {
    done++; site.end?.(); old?.g && c.clear([old.g]); old = w; k++; label(''); show(say, false); face.g.visible = false; c.g.add(face.g); w.ride = 0; if (site.glide) { wingUp(); return; } if (k < N) make(k); else w = site = null; to('fly');
  }
  function fin() { const s = fails <= Math.max(1, N - 3) ? 3 : fails <= N ? 2 : 1; c.finish(s, tr('빵 {0}개를 구웠어요!', N) + (gold ? '<br>' + tr('황금빵은 {0}개!', gold) : '') + loafRow(mine)); }

  /* ---------- 빵 날개를 타고 날기 ---------- */
  function wingUp() { gl = { x: 0, y: w.b.y, v: 0, want: 3, T: 0, w: old, n: 0 }; const len = XS[k] - XS[k - 1] - 9; for (let i = 0; i < 26; i++) { const u = i / 25, x = 5 + u * (len - 8); ST.add(old.X + x, 3 + S(x * .32 + 1) * 2.7, 0); } gl.puffs = Array.from({ length: 6 }, (_, i) => { const x = 9 + i * (len - 14) / 5, m = mesh(c.G3('bkskiff'), CM); m.position.set(x, 3 + S(x * .32 + 1 + PI) * 2.4, 0); m.scale.setScalar(.8); old.g.add(m); return { m, on: true }; }); w.B.add(face.g); face.g.visible = true; to('glide'); c.hint(tr('위아래로 끌어서 별을 모아요!'), 3); }
  function glide(dt, T) {
    const q = gl.w, b = q.b, end = XS[k] - q.X; gl.T += dt; gl.v = ease(gl.v, gl.x > end - 7 ? 3.4 : 8.4, 1.6, dt); gl.x += gl.v * dt; if (key.u || key.d) gl.want = clamp(gl.want + (key.u - key.d) * 7 * dt, -1.5, 7.500); const y0 = gl.y; gl.y = ease(gl.y, gl.want, 3.2, dt); const vy = (gl.y - y0) / Math.max(dt, .001); b.x = gl.x; b.y = gl.y + S(T * 3) * .08; b.yaw = -PI / 2; b.pitch = -1.45 + clamp(vy * .05, -.5, .5); q.B.scale.y = 1; h.x = q.X + b.x; h.y = b.y + .42; h.z = 0; h.a = PI / 2; w.ride = q.ride = 1; q.at = { x: h.x, y: h.y + .6, z: 0 };
    for (const p of gl.puffs) if (p.on && hyp(p.m.position.x - b.x, p.m.position.y - b.y) < 1.5) { p.on = false; p.m.visible = false; c.star(1); c.sfx.puff(); gl.v = 11; c.burst(q.X + p.m.position.x, p.m.position.y, .4, 16, 'puff', ['#ffffff', '#ffd9ec', '#d9ecff'], 5, .3); } if (Math.random() < dt * 14) c.spark({ k: 'star', x: h.x - 1.4, y: b.y + rnd(-.3, .3), z: rnd(-2, 2), vx: -1, s: .15, l: .8, c: pick(RAIN) });
    if (gl.x > end - 4) { q.ride = 0; if (k < N) make(k); else w = site = null; to('fly', 1.2); lead = 1; }
  }

  /* ---------- 저절로 빚기 (시험할 때) ---------- */
  function sculpt() {
    const D = w.D, G = goalOf(); if (site.poke) { const q = D.holes[0]; if (!q) { poke(...site.poke); return; } if (!lit[2]) { const a = ret.turn = (ret.turn || 0) + 2.4, r = q.r * .8; D.pull(q.x + C(a) * r, q.y + S(a) * r, q.x + C(a) * (r + .3), q.y + S(a) * (r + .3), .95, true); dirty = true; touched = 1; return; } } let m = .1, p = -1; for (let i = 0; i < D.n; i++) if (D.f[i] <= 0) { const v = Math.min(G(D.X(i), D.Y(i)), -D.f[i] + .06); if (v > .1 && v * rnd(.4, 1) > m) { m = v * rnd(.4, 1); p = i; } }
    if (p < 0) { let q = -1; m = .12; for (let i = 0; i < D.n; i++) if (D.f[i] > 0) { const v = Math.min(D.f[i] + .05, -G(D.X(i), D.Y(i))); if (v > m) { m = v; q = i; } } if (q < 0) return; const x = D.X(q), y = D.Y(q), e = .2, gx = G(x + e, y) - G(x - e, y), gy = G(x, y + e) - G(x, y - e), l = hyp(gx, gy) || 1; D.pull(x - gx / l * .8, y - gy / l * .8, x + gx / l * .4, y + gy / l * .4, .9); dirty = true; return; }
    const x = D.X(p), y = D.Y(p); let b = 1e9, a = -1; for (let i = 0; i < D.n; i++) if (D.f[i] > .16) { const d = hyp(D.X(i) - x, D.Y(i) - y); if (d < b) { b = d; a = i; } } if (a < 0) return; const ax = D.X(a), ay = D.Y(a), l = Math.max(b, .2); D.pull(ax, ay, x + (x - ax) / l * .12, y + (y - ay) / l * .12, site.r || 1); dirty = true; touched = 1;
  }
  const key = { u: 0, d: 0 }; h.y = 0; make(0); num(); label('');
  const enter = -12;
  const ret = {
    tall: 40, wide: 34, camK: 5, outro: 3.4, st: { get ph() { return ph; }, get k() { return k; }, get kind() { return w?.k; }, get w() { return w; }, get fails() { return fails; }, get tries() { return tries; }, get lit() { return lit; }, get site() { return site; }, order, sculpt: () => sculpt(), set: f => { w.D.set(f); dirty = true; touched = 1; }, bake: () => { ph === 'shape' && bake(); } },
    down, drag, up, key(code) { if (code === 'Space' || code === 'Enter') return; },
    step(dt, T) {
      t += dt; key.u = c.input.y < -.3 ? 1 : 0; key.d = c.input.y > .3 ? 1 : 0; if (c.input.fire && !spin) { spin = 1; fire = true; } if (!c.input.fire) spin = 0; const tall = dim.tall;
      /* 날아가기: 주인공 구름과 빵집 배가 다음 손님에게 */
      const X1 = XS[Math.min(k, N)], X0 = k ? XS[k - 1] : enter, V = site?.view || [0, 2.8, 8.6, 7.6]; let want = { x: X1 + V[0], y: V[1], w: V[2], h: V[3] };
      const u = ph === 'fly' ? smooth(t / 2.3) : 1, hx = tall ? -dim.hw * .52 : -dim.hw * .66, hy = V[1] - dim.hh * (tall ? .56 : .5); if (w) w.me = [V[0] + hx, hy + .1, 1.7];
      if (ph === 'fly') { const x = lead ? X1 : mix(X0, X1, u); want.x = x + V[0]; want.w = V[2] + S(u * PI) * 3; if (!done && t < .1) num(); if (t > 2.35) { lead = 0; w ? begin() : to('party'); } }
      if (ph === 'glide') { glide(dt, T); want = { x: gl.w.X + gl.x + 1.8, y: 3, w: tall ? 9.4 : 12, h: 9.6 }; }
      if (ph === 'use' && site?.cam) { const q = site.cam(); if (q) want = { x: w.X + q[0], y: q[1], w: q[2], h: q[3] }; }
      const ck = ph === 'fly' || ph === 'glide' ? 9 : 3.4; for (const q of ['x', 'y', 'w', 'h']) cam[q] = ease(cam[q], want[q], q === 'x' || ph === 'use' ? ck : 2.6, dt);
      const gx = ph === 'glide' ? gl.w.X + gl.x : want.x, gy = V[1]; ship.position.set(ease(ship.position.x, w || ph === 'glide' ? cam.x + dim.hw * (tall ? .56 : .84) : X1 + .4, 4, dt), ease(ship.position.y, w || ph === 'glide' ? cam.y + dim.hh * (tall ? .74 : .5) + S(T * .9) * .2 : .1 + S(T * 1.2) * .06, 3, dt), ease(ship.position.z, w || ph === 'glide' ? -14 : -1.2, 2.4, dt)); ship.rotation.y = S(T * .5) * .12 - (w ? .3 : 0);
      const nt = done / N; dome.set(clamp((k - 1 + (ph === 'fly' || ph === 'glide' ? u : 1)) / (N) + (w ? 0 : .02), 0, 1), T, cam.x);
      /* 주인공 */
      if (!(w?.ride || ph === 'glide' || (ph === 'use' && w?.k === 'wings') || (ph === 'joy' && w?.k === 'wings'))) { const hop = ph === 'party', tx = hop ? X1 - 2.5 : want.x + hx, ty = hop ? ship.position.y : hy; h.x = ph === 'fly' && !lead ? cam.x + hx : ease(h.x, tx, 6, dt); h.y = ease(h.y, ty + S(T * 1.5) * .1, 5, dt); h.z = ease(h.z, hop ? .2 : 1.7, 5, dt); h.sp = 0; const lx = w && ph !== 'fly' ? w.b.x - (h.x - w.X) : 3; h.a = ease(h.a, ph === 'fly' ? 1.1 : hop ? .2 : clamp(Math.atan2(lx, 4), -.9, .9), 6, dt); }
      { const on = ph !== 'glide' && ph !== 'party' && !w?.ride && !(w?.k === 'wings' && /use|joy/.test(ph)); skiff.scale.setScalar(ease(skiff.scale.x, on ? 1.05 : .001, 6, dt)); if (on) skiff.position.set(h.x, h.y + .02, h.z - .1); }
      if (w) site_(dt, T); if (old) { old.g.visible = Math.abs(old.X - cam.x) < 40 || ph === 'glide'; for (const a of old.list) pal(a, dt); if (ph === 'glide') body(gl.w, dt, T); }
      ST.step(dt, T, (ph === 'glide' ? gl.w.at : ph === 'use' && w?.at) || { x: 1e4, y: 0, z: 0 }, 1.05, 2.1);
      for (const q of crew) { q.t += dt; const p = clamp((q.t - .5) * 1.6, 0, 1), e = 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2, hop = Math.abs(S(T * (w ? 2.6 : 5) + q.i * 1.3)); q.g.scale.setScalar(Math.max(.001, q.s * e)); q.g.scale.y *= .94 + hop * .1; q.g.position.set((q.i - (N - 1) / 2) * 1.28, hop * (w ? .16 : .5), 1.9); q.g.rotation.z = S(T * 2 + q.i) * .08; if (!w && Math.random() < dt * .8) q.f.wide = .4; q.f.step(dt, T); }
      if (ph === 'party') { if (t > .5 && !told.party) { told.party = 1; c.sfx.cheer(); h.cheer = 3; shout(c, tr('빵 잔치!')); c.star(5); } if (Math.random() < dt * 5) c.burst(X1 + rnd(-4, 4), rnd(3, 6.5), rnd(-1, 1), 12, pick(['star', 'heart']), RAIN, 4, .2); if (t > 1.6) fin(); }
      const sx = w ? w.X + clamp(w.b.x, -2, 2) : 0, sb = w && ph === 'bake' ? Math.min(w.top + 2.6, V[1] + dim.hh * .7) : 6; sun.step(dt, T, ph === 'bake' || (ph === 'wake' && t < .25), sx, sb, w ? w.X + w.b.x : 0, w ? w.b.y : 0); fire = false;
    },
    view(l, e, tall, asp) { const f = Math.tan(c.cam.fov * PI / 360), W = cam.w / 2, H = cam.h / 2, d = tall ? Math.max(W / (f * asp), H / (f * .64)) : Math.max(W / (f * asp * .72), H / (f * .87)); dim.tall = tall; dim.hh = f * d; dim.hw = f * d * asp; const cy = cam.y + (tall ? -.1 : .03) * dim.hh * (tall ? .3 : 1); l.set(cam.x, cy, 0); e.set(cam.x, cy + d * .085, d); },
    pose(m, T) { if (w?.ride || ph === 'glide' || (gl && ph === 'glide')) { if (ph === 'glide' || w?.k === 'wings') { ride(m, .15, h.cheer > 0); } } else if (w?.k === 'wings' && /use|joy/.test(ph) && t > 1) ride(m, .15, 1); },
    peek: () => `${order.join(' ')} · ${k} ${ph} 실패 ${fails}`,
    bot(dt) { tick -= dt; if (ph === 'glide') { const x = gl.x + 2.2; gl.want = 3 + S(x * .32 + 1) * 2.7; return {}; } if (ph === 'shape' && t > .7) { if (site.cut) { const m = cutAt(); slice(m, 8, m, 0); return {}; } if (tick > 0) return {}; tick = .05; if (ready && (ret.sure = (ret.sure || 0) + 1) > 2 || ret.n > 260) { ret.n = ret.sure = 0; return { fire: true }; } ret.n = (ret.n || 0) + 1; sculpt(); return {}; } if (ph === 'bake') return { fire: w.v > .95 }; if (ph === 'use' && site.bot) return { fire: site.bot() && (ret.f = !ret.f) }; return {}; },
    dispose() { document.body.classList.remove('inbake'); btn.classList.remove('pulse'); delete lab.dataset.s; LON.dispose(); LOFF.dispose(); dotM.dispose(); h.m && h.m.g.rotation.set(0, 0, 0); },
  };
  const cutAt = () => { const K = w.D.columns(); let s = 0; const a = K.reduce((q, z) => q + z.hi - z.lo, 0); for (const z of K) { s += z.hi - z.lo; if (s >= a / 2) return z.x; } return 0; };
  function pal(a, dt) { c.draw(a, dt); a.m.scale.multiplyScalar(a.size); a.m.rotation.z = a.roll || 0; }
  // 빵 덩어리의 움직임: 말랑말랑 눌렸다 펴진다
  function body(q, dt, T) { const { b, B } = q; q.sq = Math.max(0, (q.sq || 0) - dt * 2.2); b.bob = Math.max(0, (b.bob || 0) - dt * .5); const s = S(q.sq * 15) * q.sq * .13; q.drop = Math.max(0, (q.drop || 0) - dt * 2.4); const f = q.drop * q.drop * 9; B.position.set(b.x, b.y + f - (b.bob ? S(T * 22) * b.bob * .5 : 0), b.z || 0); B.rotation.set(b.pitch || 0, b.yaw || 0, b.a); B.scale.set(1 + s, 1 - s, 1 + s); if (face.g.visible && face.g.parent === B) { const k = ease(face.g.scale.x, q.fs, 9, dt); face.g.scale.set(k, k, k); face.step(dt, T); } if (q.bow) q.bow.material.uniforms.k.value = Math.min(1.1, q.bow.material.uniforms.k.value + dt * .9); }
  function site_(dt, T) {
    const U = w.mat.userData, D = w.D; site.live?.(dt, T); for (const a of w.list) pal(a, dt); for (const q of w.lamps) { q.p = Math.max(0, q.p - dt * 2); const s = q.sc * (1 + S(q.p * 3.14) * .7 + (q.on ? S(T * 4) * .05 : 0)); q.m.scale.setScalar(ph === 'use' || ph === 'joy' ? ease(q.m.scale.x, .001, 8, dt) : s); q.m.rotation.z = S(T * 1.4 + q.m.position.x) * .12; q.m.rotation.y = q.p * 6; } if (w.gh) w.gh.visible = ph === 'shape';
    show(tools, ph === 'shape' && !site.cut); const F0 = w.drop > 0;
    if (ph === 'shape') {
      idle += dt; for (const p of P.values()) { p.t += dt; if (site.cut) { if (p.far > .3) { const dx = p.nx - p.sx, dy = p.ny - p.sy; cutL.visible = true; cutL.position.set(w.X + (p.sx + p.nx) / 2, (p.sy + p.ny) / 2, 1.4); cutL.scale.set(hyp(dx, dy), 1, 1); cutL.rotation.z = Math.atan2(dy, dx); } } else if (p.far > .1) move(p); }
      if (dirty) { dirty = false; D.settle(); soft = Math.max(soft, 14); const m = D.mid(); w.b.x = w.m0.x = m.x; w.b.y = w.m0.y = m.y; w.loaf.mesh.position.set(-m.x, -m.y, 0); judge(); } if (soft > 0) { soft--; D.puff(8); w.loaf.draw(1.5, .8); }
      label(site.cut || F0 ? '' : '굽기'); btn.classList.toggle('pulse', ready); if (fire) bake(); if (F0 && w.drop < dt * 3 && !w.land) { w.land = 1; w.sq = 1; c.sfx.boing(); } if (!F0) w.land = 0;
      // 부탁 말풍선과 따라 하기 손
      const a = site.who, p = c.project(w.X + a.x, a.y + 1.75 * a.size, a.z), on = t > .3 && (touched === 0 || idle > 7); show(say, on); if (on) { const W = innerWidth, bw = say.offsetWidth / 2, bh = say.offsetHeight, H = innerHeight, tl = tallNow_(), x = clamp(p[0], bw + 8, W - bw - (tl ? 8 : 128)), y = site.over ? Math.max(p[1], bh + 74) : Math.min(c.project(w.X + a.x, a.y, a.z + .6)[1] + 14 + bh, H - (tl ? 118 : 8)); say.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }
      const need = !F0 && site.demo && (touched === 0 && t > (L ? 3.5 : 1.3) || idle > 9 && !ready); show(hand, !!need); if (need) { const d = site.demo, u = t % 2.1 / 2.1, k = smooth((u - .2) / .5), tap = d.length < 3, q = c.project(w.X + (tap ? d[0] : mix(d[0], d[2], k)), tap ? d[1] : mix(d[1], d[3], k), .8); hand.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) scale(${tap ? 1 - .2 * smooth(1 - Math.abs(u - .5) * 6) : 1 - .12 * smooth(u * 6)})`; hand.style.opacity = Math.min(1, u * 6, (1 - u) * 6).toFixed(2); }
    } else { show(hand, false); show(say, false); cutL.visible = false; }
    if (ph === 'bake') {
      w.top = w.D.box().y1; w.v += dt * (tries ? .62 : .44) * (w.v > .78 && w.v < 1.24 ? .8 : 1); const v = w.v; U.uBake.value = v; U.uHot.value = .4 * Math.min(1, t * 2); w.b.a = S(T * 3) * .02; w.sq = Math.max(w.sq, .06); label('꺼내기'); btn.classList.toggle('pulse', v > .82 && v < 1.24); show(oven, t > .2); const p = c.project(w.X + w.b.x, w.top + .2, .4); oven.style.transform = `translate(${clamp(p[0], 96, innerWidth - 96).toFixed(1)}px,${Math.max(120, p[1]).toFixed(1)}px) translate(-50%,-100%)`; oven.firstChild.style.left = clamp(v / 1.5, 0, 1) * 100 + '%'; oven.classList.toggle('hot', v > .82 && v < 1.24);
      if (Math.random() < dt * 9) c.spark({ k: 'puff', x: w.X + w.b.x + rnd(-1.4, 1.4), y: w.top, z: .3, vy: 1.1, s: .13, l: 1, c: v > 1.24 ? '#8d8078' : '#fff4dc' }); if (v > .82 && Math.random() < dt * 12) c.spark({ k: 'star', x: w.X + w.b.x + rnd(-1.8, 1.8), y: w.b.y + rnd(-1, 1), z: 1, vy: .8, s: .16, l: .7, c: '#fff2a0' }); if (fire || v > 1.42) take();
    } else show(oven, false);
    if (ph === 'wake') { U.uBake.value = ease(U.uBake.value, clamp(bv, .72, 1.3), 6, dt); U.uHot.value = ease(U.uHot.value, 0, 4, dt); U.uGold.value = ease(U.uGold.value, w.gold ? .7 : 0, 5, dt); label(''); if (t > .3 && !face.g.visible) wake(); if (t > .3) w.b.y = w.m0.y + Math.abs(S((t - .3) * 7)) * .35 * Math.max(0, 1.2 - t); if (t > 1.35) { Object.assign(w.b, { x: w.m0.x, y: w.m0.y, a: 0 }); site.use(); to('use'); } }
    if (ph === 'use') { U.uGold.value = ease(U.uGold.value, w.gold ? .25 : 0, 1, dt); label(site.btn && t > .4 ? site.btn : ''); if (fire) { w.tap = true; h.throwT = Math.max(h.throwT, .6); } const r = site.run(dt, T); if (r && ph === 'use') { if (r[0] === 'win') joy(); else if (r[0] === 'more') { setup(); begin(); touched = 1; } else if (site.cut) { fails++; tries++; c.hint(tr(site.tips[r[1]]), 3); begin(); touched = 1; } else oops(r[1]); } }
    if (ph === 'oops') { w.b.y -= t > .5 ? 0 : 0; if (t > 1.1) { site.end?.(); w.ride = 0; face.g.visible = false; for (const a of w.list) { [a.x, a.y, a.z, a.a] = a.home; a.roll = 0; a.moving = false; a.ok = 0; } c.sfx.puff(); place(); c.burst(w.X + w.b.x, w.b.y, .6, 18, 'puff', ['#ffffff', TASTE[taste][1]], 4, .3); w.drop = .6; w.sq = 1; bv = 0; dirty = true; if (tries >= (L ? 2 : 1)) ghost(); to('shape'); touched = 1; idle = 0; say.innerHTML = tr(site.ask); } }
    if (/shape|oops/.test(ph)) { U.uBake.value = ease(U.uBake.value, site.cut ? 1 : 0, ph === 'oops' ? 0 : 7, dt); U.uHot.value = U.uGold.value = 0; }
    if (ph === 'joy') { if (w.k !== 'wings') w.b.bob = 0; if (t > 1.9) { next(); return; } }
    if (w) body(w, dt, T);
  }
  const tallNow_ = () => innerWidth < innerHeight; return ret;
}
