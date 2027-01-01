// 마을 숨바꼭질: 덤불과 나무 뒤에 숨은 친구들을 찾고, 그다음에는 내가 숨는다. 술래 눈에서 나오는 빛은 덤불과 나무에 막힌다
import * as THREE from '../vendor/three.module.min.js';
import { tr } from '../lang.js';
import { rnd, pick, clamp, shuffle } from '../quest/kit.js';
import { arrowGeo } from './askart.js';
const { hypot, atan2, sin, cos, min, max, abs, PI, ceil } = Math;
const RAYS = 30, WIDE = .56, FAR = 13.5, AREAS = ['picnic', 'camp', 'homes', 'fest', 'fash', 'nest'];
const FOUND = ['들켰다!', '어떻게 알았어?', '앗, 여기까지 찾아오다니!'], wrap = a => atan2(sin(a), cos(a));

export function makeHide(c, P) {
  const { hero, sfx, burst, jump, turn, goto } = c; let on = false, st = '', t = 0, T = 0, X = 0, Z = 0, crew = [], hid = [], spots = [], wall = [], box = null, left = 0, limit = 60, found = 0, dry = 0, arrow = null, cone = null, seek = null, lv = 0, sit = 0, quietT = 0, wasN = 0, hot = 0, caught = false, told = 0, reach = 8.5, hintT = 0, area = null;
  const R = { max: 6.4, soft: 12, far: [0, 0, FAR], edge() { if (T - told > 3) { told = T; P.note(tr('여기까지만! 숨바꼭질은 이 안에서 해요.'), '', 2); } } };
  const words = () => tr(pick(['심심해! 우리 숨바꼭질하자. 네가 먼저 술래야!', '나 진짜 잘 숨어! 어디 한번 찾아볼래?'])); 
  /* ---------- 숨을 곳 찾기 ---------- */
  function around(x, z) {
    const L = [], ok = (a, b) => c.open(a, b) && hypot(a - x, b - z) < FAR - 1 && hypot(a - x, b - z) > 3.6; for (const p of c.bushes()) if (p.head && hypot(p.x - x, p.z - z) < FAR) { const q = [p.x + .06, p.z - .66 * p.s]; if (ok(...q)) L.push({ x: q[0], z: q[1], bush: p, s: .84, y: -.36 }); }
    for (const p of c.trees()) if (hypot(p.x - x, p.z - z) < FAR) { const q = [p.x, p.z - .5 * p.s - .62]; if (ok(...q) && p.s > .7) L.push({ x: q[0], z: q[1], s: 1, tree: p }); } return L;
  }
  const spread = (L, n) => { const O = []; for (const d of [4.2, 3, 2, 1]) for (const p of L) if (O.length < n && !O.includes(p) && O.every(q => hypot(q.x - p.x, q.z - p.z) > d)) O.push(p); return O; };
  function plan() { const w = P.who, all = AREAS.filter(k => c.at[k] && !(k === 'picnic' && c.bday())).map(k => { const [x, z] = c.at[k], L = around(x, z); return { x, z, n: spread(L, 12).filter((p, i, A) => A.every((q, j) => j >= i || hypot(q.x - p.x, q.z - p.z) > 2)).length, d: hypot(x - w.x, z - w.z) }; }).filter(q => q.n > 6).sort((p, q) => p.d - q.d); area = all.length ? all[(P.my().hd || 0) % min(3, all.length)] : { x: c.at.camp[0], z: c.at.camp[1] }; }

  function begin(n) {
    on = true; st = 'wait'; t = 0; lv = n; found = 0; hot = 0; caught = false; sit = 0; dry = 0; hid = []; seek = null; told = 0; P.swap(() => {
      ({ x: X, z: Z } = area); let k = 0; while (!c.open(X, Z) && k++ < 60) { X = area.x + rnd(-.12, .12) * k; Z = area.z + rnd(-.12, .12) * k; } R.far = [X, Z, FAR]; crew = P.cast(min(5, 3 + (n > 0) + (n > 2))); P.hold(crew); P.clear(X, Z, FAR + 4, crew);
      wall = [...c.hard.filter(q => hypot(q.x - X, q.z - Z) < FAR + 10).map(q => ({ x: q.x, z: q.z, r: q.r * .92 })), ...c.bushes().filter(p => hypot(p.x - X, p.z - Z) < FAR + 8).map(p => ({ x: p.x, z: p.z, r: .56 * p.s, bush: 1 }))];
      spots = around(X, Z); const L = spread([...shuffle(spots.filter(p => p.bush)), ...shuffle(spots.filter(p => p.tree))].sort(() => Math.random() - .5), crew.length); crew = crew.slice(0, max(1, L.length)); hid = crew.map((a, i) => { P.rest(a); a.dry = 1; a.say = 0; a.tag.classList.remove('talk', 'begs'); const p = L[i] || { x: X + 3 + i, z: Z - 3, s: 1 }; a.x = a.tx = p.x; a.z = a.tz = p.z; a.a = rnd(-.5, .5); a.sy = p.s; a.y = -4; return { a, p, st: 'in', next: rnd(3, 7), pk: 0, side: i % 2 ? 1 : -1 }; });
      settle(); hero.x = X; hero.z = Z + .4; hero.a = 0; arrow = new THREE.Mesh(c.G3('ask_arrow', arrowGeo), new THREE.MeshBasicMaterial({ color: '#ff5f8f', transparent: true, opacity: .92, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide })); arrow.renderOrder = 6; arrow.userData.sky = 1; arrow.visible = false; P.add(arrow); light();
      box = P.ui('ahide', `<div class="askh"></div><div class="askt"><b></b></div><div class="apn"></div>`); faces(); st = 'count'; t = 0; wasN = 0; P.note(tr('눈을 꼭 감고 셋을 세요!'), '', 3); limit = left = max(45, 70 - n * 4);
    });
  }
  /* 술래의 눈빛: 부채꼴을 가는 줄로 나눠, 줄마다 처음 막히는 곳까지만 그린다 */
  function light() {
    const n = RAYS + 1, g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < RAYS; i++) I.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('k', new THREE.BufferAttribute(new Float32Array(n * 4), 2)); g.setIndex(I);
    cone = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { hot: { value: 0 } }, vertexShader: 'attribute vec2 k;varying vec2 v;void main(){v=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float hot;varying vec2 v;void main(){float a=abs(v.y),e=smoothstep(.9,.94,a)*(1.-smoothstep(.985,1.,a)),r=smoothstep(.955,.975,v.x);vec3 c=mix(vec3(1.,.62,.02),vec3(1.,.07,.1),hot);gl_FragColor=vec4(mix(c,vec3(1.,.93,.6),max(e,r)*.75),min(.92,.46-.2*v.x+.5*max(e,r)));\n#include <colorspace_fragment>\n}' })); cone.frustumCulled = false; cone.visible = false; cone.renderOrder = 4; cone.userData.sky = 1; cone.userData.own = true; P.add(cone);
  }
  /* (x,z)에서 e 쪽으로 처음 막히는 거리 */
  function hit(x, z, e, far) { const dx = sin(e), dz = cos(e); let d = far; for (const q of wall) { const u = q.x - x, v = q.z - z, k = u * dx + v * dz; if (k < 0 || k - q.r > d) continue; const h = abs(u * dz - v * dx); if (h >= q.r) continue; const m = k - Math.sqrt(q.r * q.r - h * h); if (m > .25 && m < d) d = m + .3; } return min(d, far); }
  function shine() { const a = seek.a, p = cone.geometry.attributes.position, k = cone.geometry.attributes.k; for (let i = 0; i <= RAYS; i++) { const u = i / RAYS * 2 - 1, e = a.a + u * WIDE, d = hit(a.x, a.z, e, reach); p.setXYZ(i * 2, a.x + sin(e) * .4, .42, a.z + cos(e) * .4); p.setXYZ(i * 2 + 1, a.x + sin(e) * d, .42, a.z + cos(e) * d); k.setXY(i * 2, 0, u); k.setXY(i * 2 + 1, d / reach, u); } p.needsUpdate = k.needsUpdate = true; cone.material.uniforms.hot.value = hot; }
  const sees = () => { const a = seek.a, dx = hero.x - a.x, dz = hero.z - a.z, d = hypot(dx, dz); if (d > reach) return false; if (d < .9) return true; const e = atan2(dx, dz); if (abs(wrap(e - a.a)) > WIDE) return false; return hit(a.x, a.z, e, d) >= d - .35; };
  function faces() { box.querySelector('.askh').innerHTML = hid.map(h => `<i class="${h.st === 'in' ? '' : 'ok'}"><img alt="" src="${c.thumb('a', h.a.kind)}"></i>`).join(''); }
  const word = (s, k = ' go') => { const e = box.querySelector('.apn'); e.className = 'apn'; e.offsetWidth; e.textContent = s; e.className = 'apn' + (s ? k : ''); };

  /* ---------- 찾기 ---------- */
  function find(h) { if (h.st !== 'in') return; h.st = 'out'; h.t = 0; found++; dry = 0; const a = h.a; a.sy = 1; a.y = 0; a.roll = 0; jump(a); a.tw = .8; if (found < hid.length) P.say(a, tr(pick(FOUND)), 2); /* 마지막 친구 때는 큰 글자가 나오므로 말풍선은 쉰다 */ sfx.friend(5); sfx.giggle(); burst(a.x, 1.4, a.z, 10, 'star', undefined, 3, .18); faces(); if (found === hid.length) { st = 'all'; t = 0; word(tr('모두 찾았다!')); sfx.cheer(); hero.cheer = 1.6; } }
  function down(x, y) { if (st !== 'seek') return false; let b = null, bd = 58; for (const h of hid) if (h.st === 'in' && hypot(h.a.x - hero.x, h.a.z - hero.z) < 8) { const p = c.project(h.a.x, .8, h.a.z), d = hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = h; } } if (!b) return false; find(b); return true; }
  /* 찾은 친구들이 모여 서는 자리: 물건과 겹치지 않는 빈 곳을 가까운 데서부터 */
  let rest = []; function settle() { rest = []; for (let r = 2.2; r < 7 && rest.length < hid.length; r += .55) for (let k = 0; k < 9 && rest.length < hid.length; k++) { const e = PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .34, x = X + sin(e) * r, z = Z + cos(e) * r; if (c.open(x, z) && rest.every(p => hypot(p[0] - x, p[1] - z) > 1.25)) rest.push([x, z]); } }
  const base = i => rest[i] || [X + (i - (hid.length - 1) / 2) * 1.25, Z - 2.6];
  function seekStep(dt) {
    left -= dt; dry += dt; bar(left / limit); for (const h of hid) if (h.st === 'in' && hypot(h.a.x - hero.x, h.a.z - hero.z) < 1.55) find(h); if (st !== 'seek') return;
    for (const h of hid) { if (h.st !== 'in') continue; const a = h.a, d = hypot(a.x - hero.x, a.z - hero.z); if ((h.next -= dt) < 0) { h.next = rnd(4.5, 8.5) - min(2, dry * .08); h.pk = 1.3; if (d < 15) { sfx.rustle(); if (h.p.bush) burst(h.p.bush.x, .8 * h.p.bush.s, h.p.bush.z, 5, 'leaf', ['#7cc668', '#c2ee8a', '#ffffff'], 1.7, .13); if (d < 9) { sfx.giggle(); P.say(a, tr(pick(['킥킥', '쉿!', '히히'])), 1.1); } } } h.pk = max(0, h.pk - dt); const k = h.pk > 0 ? sin(min(1, (1.3 - h.pk) / 1.3) * PI) : 0; a.x = h.p.x + h.side * .42 * k; a.z = h.p.z; a.sy = h.p.s + (1.04 - h.p.s) * k; a.y = (h.p.y || 0) * (1 - k); a.roll = -h.side * .16 * k; }
    /* 오래 못 찾으면 화살표가 잠깐 알려 준다 */ if (dry > 14 && hintT <= 0) { hintT = 3.4; dry = 7; } hintT -= dt; const N = hid.filter(h => h.st === 'in').map(h => [h.a, hypot(h.a.x - hero.x, h.a.z - hero.z)]).sort((p, q) => p[1] - q[1])[0]; point(hintT > 0 && N ? N[0] : null); if (left <= 0) { st = 'all'; t = 0; word(tr('못 찾겠다, 나와라!')); for (const h of hid) if (h.st === 'in') { h.st = 'out'; h.t = 0; h.a.sy = 1; h.a.y = 0; h.a.roll = 0; jump(h.a); P.say(h.a, tr('여기 있었지!'), 2.2); } sfx.giggle(); }
  }
  const bar = k => { box.querySelector('.askt b').style.width = clamp(k, 0, 1) * 100 + '%'; };
  function point(a) { arrow.visible = !!a; if (!a) return; const e = atan2(a.x - hero.x, a.z - hero.z), u = 1.5 + sin(T * 5) * .12; arrow.position.set(hero.x + sin(e) * u, .09, hero.z + cos(e) * u); arrow.rotation.y = e; }

  /* ---------- 이번엔 내가 숨기 ---------- */
  function swapRole() { st = 'turn'; t = 0; seek = { a: P.who, go: null, look: 0, w: 0, n: 0 }; reach = min(10.5, 8 + lv * .4); limit = left = min(40, 24 + lv * 3); for (const h of hid) { h.st = 'home'; } word(''); P.note(tr('이번엔 네가 숨어 봐! 덤불이나 나무 뒤가 좋아.'), '', 4.5); sfx.friend(4); bar(1); box.querySelector('.askh').hidden = true; }
  function hunt(dt) {
    left -= dt; bar(left / limit); const s = seek, a = s.a, d = hypot(hero.x - a.x, hero.z - a.z), see = sees(); hot = clamp(hot + (see ? dt * (d < 4 ? 2.2 : 1.25) : -dt * .7), 0, 1); shine(); cone.visible = true; const mv = hypot(...P.vel());
    if (see) { if (!s.saw) { s.saw = 1; sfx.squeak(); P.say(a, tr('어? 거기 누구야?'), 1.4); } a.moving = false; turn(a, atan2(hero.x - a.x, hero.z - a.z), dt * 4.5); if (hot >= 1) return end(true); } else { s.saw = hot > .1 ? s.saw : 0;
      /* 가까이서 뛰면 발소리를 듣고 돌아본다 */ if (mv > 3.4 && d < 5.4 && s.ear <= 0) { s.ear = 2.6; s.go = null; s.look = 1.5; s.at = atan2(hero.x - a.x, hero.z - a.z); sfx.no(); P.say(a, tr('발소리다!'), 1.3); } s.ear = (s.ear || 0) - dt;
      if (s.look > 0) { s.look -= dt; a.moving = false; turn(a, s.at + sin((1.7 - s.look) * 3.4) * (s.ear > 0 ? .25 : .95), dt * 5); } else if (!s.go) { const L = shuffle(spots).filter(p => hypot(p.x - a.x, p.z - a.z) > 4), near = L.slice().sort((p, q) => hypot(p.x - hero.x, p.z - hero.z) - hypot(q.x - hero.x, q.z - hero.z)); s.n++; const p = s.n % 3 === 0 ? near[min(near.length - 1, 1 + (Math.random() * 3 | 0))] : L[0]; const q = p || { x: X, z: Z }, e = atan2(q.x - X, q.z - Z), r = max(0, hypot(q.x - X, q.z - Z) - 1.9); s.go = [X + sin(e) * r, Z + cos(e) * r]; s.w = 0; }
      else { s.w += dt; const ox = a.x, oz = a.z; goto(a, s.go[0], s.go[1], 2.1 + min(.9, lv * .12), dt); for (const q of wall) { if (q.bush) continue; const u = a.x - q.x, v = a.z - q.z, l = hypot(u, v) || 1, m = q.r + .42; if (l < m) { a.x = q.x + u / l * m - v / l * dt * 1.6; a.z = q.z + v / l * m + u / l * dt * 1.6; } } if (!a.moving || s.w > 6 || hypot(a.x - s.go[0], a.z - s.go[1]) < .3) { s.go = null; s.look = 1.7; s.at = a.a; } } }
    point(d > 6.5 ? a : null); if (left <= 0) end(false); else if (left < 3.2 && ceil(left) !== wasN) { wasN = ceil(left); word(String(wasN)); sfx.note(72, .15); }
  }
  function end(got) { caught = got; st = 'end'; t = 0; cone.visible = false; arrow.visible = false; const a = seek.a; if (got) { word(tr('찾았다!')); sfx.giggle(); jump(a); P.say(a, tr('찾았다! 여기 숨어 있었구나.'), 2.6); burst(hero.x, 1.8, hero.z, 8, 'star', undefined, 2.6, .17); } else { word(tr('끝까지 숨었다!')); sfx.cheer(); hero.cheer = 2; P.say(a, tr('졌다! 어디 숨었는지 모르겠어.'), 2.8); burst(hero.x, 2, hero.z, 14, 'star', undefined, 3.4, .2); } }
  function result() { on = false; P.my().hd = (P.my().hd || 0) + 1; const all = found === hid.length, n3 = 1 + (all ? 1 : 0) + (caught ? 0 : 1), g = { [P.who.kind]: n3 }; for (const h of hid.slice(1)) g[h.a.kind] = max(1, n3 - 1); P.done({ n3, gain: g, title: tr(n3 > 2 ? '숨바꼭질 대장이에요!' : '재미있게 놀았어요!'), sub: tr('친구 {0}명 가운데 {1}명을 찾았어요.', hid.length, found) + ' ' + tr(caught ? '숨기는 다음에 더 잘해 봐요!' : '술래에게 안 들켰어요!') }); }

  function step(dt) {
    t += dt; T += dt; if (st === 'wait') return; const still = hypot(...P.vel()) < .5 && (st === 'hide' || st === 'ten'); quietT = still ? quietT + dt : 0; sit += ((quietT > .3 && st !== 'end' ? 1 : 0) - sit) * (1 - Math.exp(-dt * 11)); hero.y = -.34 * sit;
    if (st === 'count') { hero.x = X; hero.z = Z + .4; hero.a = 0; const n = Math.floor(t / .95) + 1; if (n !== wasN && n < 4) { wasN = n; word(tr(['하나', '둘', '셋!'][n - 1])); sfx.note([67, 67, 74][n - 1], .2); } if (n > 3) { st = 'seek'; t = 0; for (const h of hid) h.a.y = h.p.y || 0; word(tr('찾는다!')); P.note(tr('덤불이 흔들리거나 킥킥 소리가 나는 곳을 찾아봐!'), '', 4.5); sfx.friend(5); setTimeout(() => { if (st === 'seek') word(''); }, 900); } }
    else if (st === 'seek') seekStep(dt); else if (st === 'all') { arrow.visible = false; if (t > 2.4) swapRole(); }
    else if (st === 'turn') { if (t > 1.6 && hypot(seek.a.x - X, seek.a.z - Z) < .5 || t > 6) { st = 'ten'; t = 0; wasN = 0; } }
    else if (st === 'ten') { const n = 8 - Math.floor(t / .9); if (n !== wasN && n > 0) { wasN = n; word(String(n)); sfx.click(); } if (n < 1) { st = 'hide'; t = 0; wasN = 0; word(''); P.note(tr('들키지 마! 가만히 있으면 쪼그려 앉아요.'), '', 4); seek.look = .6; seek.at = rnd(-3, 3); sfx.friend(3); P.say(seek.a, tr('이제 찾는다!'), 1.8); } }
    else if (st === 'hide') hunt(dt); else if (st === 'end') { if (caught && t < 1.4) { const a = seek.a, e = atan2(a.x - hero.x, a.z - hero.z); if (hypot(a.x - hero.x, a.z - hero.z) > 1.5) goto(a, hero.x + sin(e) * 1.3, hero.z + cos(e) * 1.3, 6, dt); } if (t > 2.4 && on) result(); }
  }
  /* 친구들이 움직이는 차례 */
  function lead(a, dt) {
    const i = hid.findIndex(h => h.a === a); if (i < 0) return false; const h = hid[i]; if (h.st === 'in') { a.moving = false; return true; } if (seek && a === seek.a) { if (st === 'turn') { if (hypot(a.x - X, a.z - Z) > .3) goto(a, X, Z, 5, dt); else a.moving = false; } else if (st === 'ten') { a.moving = false; turn(a, PI, dt * 6); a.tilt = .12; } else if (st === 'hide') a.tilt = 0; else if (st === 'end' && !caught) { a.moving = false; turn(a, atan2(hero.x - a.x, hero.z - a.z), dt * 5); } return true; }
    h.t = (h.t || 0) + dt; if (h.st === 'out' && h.t < 1.3) { a.moving = false; turn(a, atan2(hero.x - a.x, hero.z - a.z), dt * 8); return true; } const q = base(i); if (hypot(a.x - q[0], a.z - q[1]) > .2) goto(a, q[0], q[1], 4.4, dt); else { a.moving = false; turn(a, st === 'ten' || st === 'hide' ? atan2(hero.x - a.x, hero.z - a.z) : 0, dt * 4); } return true;
  }
  function pose(m) {
    if (!on) return; const b = m.b; if (st === 'count') { const k = min(1, t * 5); b.armL.rotation.set(-2.15 * k, 0, -.42 * k); b.armR.rotation.set(-2.15 * k, 0, .42 * k); b.foreL.rotation.set(-1.15 * k, 0, 0); b.foreR.rotation.set(-1.15 * k, 0, 0); b.head.rotation.set(.16 * k, 0, 0); return; }
    if (sit > .02) { const k = sit; b.legL.rotation.set(-1.2 * k, 0, .3 * k); b.legR.rotation.set(-1.2 * k, 0, -.3 * k); b.footL.rotation.set(0, 0, 0); b.footR.rotation.set(0, 0, 0); b.armL.rotation.set(-1.05 * k, 0, -.22 * k); b.armR.rotation.set(-1.05 * k, 0, .22 * k); b.foreL.rotation.set(-.5 * k, 0, 0); b.foreR.rotation.set(-.5 * k, 0, 0); b.head.rotation.set(.1 * k, sin(T * 1.7) * .22 * k, 0); }
  }
  return {
    name: '마을 숨바꼭질', how: '숨은 친구를 모두 찾고, 다음엔 네가 숨어요.', plan, words, begin, step, lead, down, pose, get roam() { return st === 'seek' || st === 'all' || st === 'turn' || st === 'ten' || st === 'hide' ? R : null; }, get st() { return st; }, get hid() { return hid; }, get seek() { return seek; }, get spots() { return spots; }, get hot() { return hot; }, get left() { return left; }, set left(v) { left = v; }, find, sees: () => sees(), at: () => [X, Z],
    end() { on = false; st = ''; arrow?.material.dispose(); arrow = cone = box = null; for (const h of hid) P.rest(h.a); hid = []; crew = []; seek = null; hero.y = 0; hero.cheer = 0; sit = 0; },
  };
}
