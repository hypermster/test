// 노을 물수제비: 던질 곳을 가리키고, 돌이 물에 닿는 순간마다 톡 눌러 더 멀리 통통 튕긴다. 물결이 닿은 꽃 등불에 불이 켜진다
import { SCR } from '../size.js';
import * as THREE from '../vendor/three.module.min.js';
import { MAT } from '../models.js';
import { tr } from '../lang.js';
import { rnd, clamp, pick } from '../quest/kit.js';
import { flatGeo, lotusGeo } from './palart.js';
const { sin, cos, hypot, atan2, min, max, abs, PI, random, floor } = Math, T17 = Math.tan(17 * PI / 180), RAY = new THREE.Raycaster(), V2 = new THREE.Vector2(), HIT = new THREE.Vector3(), PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.06), O = new THREE.Object3D(), COL = new THREE.Color();
const STONES = 5, RINGS = 12, PLAN = [[6, 0], [8, 0], [9, .12], [9, .2]];
const LINES = ['하나, 둘, 통통통!', '납작한 돌이 제일 잘 튕겨.', '노을이 물에 빠졌어!', '난 세 번 튕겼다!', '물고기야, 놀라지 마!', '해가 지면 등불을 띄우자.'];
export const hopTime = v => .34 + .03 * v;

export function makeSkip(c, P) {
  const { hero, sfx, burst, jump, turn } = c; let S0 = [0, 0], X = 0, Z = 0, T = 0, on = false, st = '', t = 0, crew = [], lv = 0, G = null, stone = null, lamps = [], left = 0, best = 0, rings = null, R = [], aim = null, dots = null, mark = null, fly = null, box = null, drift = 0, wind = 0, idleT = 2, geo = {}, mats = null, halo = null, told = false, tapAt = -9;
  function build(g, spot) {
    G = g; S0 = spot; X = c.at.lake[0]; Z = c.at.lake[1]; geo = { off: lotusGeo(0), on: lotusGeo(1), stone: flatGeo() }; mats = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); stone = new THREE.Mesh(geo.stone, MAT.soft); stone.castShadow = true; stone.visible = false; g.add(stone);
    /* 물결 고리들 */ rings = new THREE.InstancedMesh(new THREE.RingGeometry(.86, 1, 44).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }), RINGS); rings.userData.own = true; rings.userData.sky = 1; rings.frustumCulled = false; rings.renderOrder = 4; R = Array.from({ length: RINGS }, () => ({ t: 9, x: 0, z: 0, s: 1 })); g.add(rings);
    /* 던질 길을 보여 주는 점과, 톡 누를 때를 알려 주는 고리 */ dots = new THREE.InstancedMesh(new THREE.CircleGeometry(.17, 20).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .92, depthWrite: false, fog: false, toneMapped: false }), 14); dots.userData.own = true; dots.userData.sky = 1; dots.frustumCulled = false; dots.renderOrder = 5; dots.visible = false; g.add(dots);
    mark = new THREE.Group(); for (const [a, b, col] of [[.8, 1, '#ffffff'], [.9, 1, '#ffd24a']]) { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 44).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); m.userData.own = true; m.userData.sky = 1; m.renderOrder = 6; mark.add(m); } mark.visible = false; g.add(mark);
    halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v;varying float k;void main(){v=position.xy/1.3;k=length(instanceMatrix[0].xyz);vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);p.xy+=position.xy*k;/* 물에 잘리지 않게 카메라 쪽으로 당기되 크기는 그대로 */float q=(p.z+1.6)/p.z;p.xyz*=q;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 v;varying float k;void main(){float a=max(0.,1.-length(v));gl_FragColor=vec4(vec3(1.,.36,.1)*a*a*(1.-.55*a)*.42*k,1.);\n#include <colorspace_fragment>\n}' }), 9); halo.userData.own = true; halo.userData.sky = 1; halo.frustumCulled = false; halo.renderOrder = 7; halo.count = 0; g.add(halo);
  }
  const seats = () => [[-1.55, .15], [1.5, .25], [-2.6, 1], [2.55, 1.05]].map(([x, z]) => ({ x: S0[0] + x, z: S0[1] + z, a: PI }));
  const wet = (x, z) => { const dx = x - X, dz = z - Z, a = atan2(dx, dz); return hypot(dx, dz) < 7.1 * (1 + .07 * sin(3 * a + .6) + .045 * sin(5 * a + 2)) - .25 && !(abs(dx - 2.4) < 1 && dz > 2); }, boat = (x, z) => hypot(x - X + 2.6, z - Z + 1.6) < 1;
  const ring = (x, z, s = 1) => { const r = R.reduce((p, q) => q.t > p.t ? q : p); r.t = 0; r.x = x; r.z = z; r.s = s; };
  function water(dt) { R.forEach((r, i) => { r.t += dt * 1.25; const k = min(1, r.t); O.position.set(r.x, .085, r.z); O.rotation.set(0, 0, 0); O.scale.setScalar(k < 1 ? r.s * (.18 + 1.05 * Math.sqrt(k)) : .0001); O.updateMatrix(); rings.setMatrixAt(i, O.matrix); rings.setColorAt(i, COL.setScalar(.62 * (1 - k) ** 1.4)); }); rings.instanceMatrix.needsUpdate = true; rings.instanceColor.needsUpdate = true; }

  /* ---------- 돌이 날아가는 길 ---------- */
  function launch(x, z, dx, dz, v, who) { fly = { x, z, dx, dz, v, who, n: 0, k: 0, d: .34, sx: x, sz: z, l: 1.75 + v * .16, h0: 1, h: .55, tap: null, spin: 0, hit: [] }; stone.visible = true; }
  function hopTo(f) { const u = clamp(f.k / f.d, 0, 1); f.x = f.sx + f.dx * f.l * u; f.z = f.sz + f.dz * f.l * u; f.y = f.n ? .1 + sin(PI * u) * f.h : f.h0 * (1 - u * u) + .1 + sin(PI * u) * .12; stone.position.set(f.x, f.y, f.z); stone.rotation.set(.12, f.spin, .1); }
  /* 닿는 순간: 얼마나 딱 맞게 눌렀는지에 따라 속도가 남는다 */
  function touch(f, off) { const q = off < .075 ? 2 : off < .16 ? 1 : 0; f.v *= [.63, .87, .95][q]; f.n++; f.k = 0; f.sx = f.x; f.sz = f.z; f.d = hopTime(f.v); f.l = f.v * f.d; f.h = .22 + f.v * .075; f.tap = null; return q; }
  const over = f => !wet(f.x, f.z) || boat(f.x, f.z) || f.v < 1.75;
  function sink(f) { const land = !wet(f.x, f.z), b = boat(f.x, f.z); if (land || b) { sfx.knock?.(1); burst(f.x, .4, f.z, 6, 'puff', ['#ffffff', '#ece4dc'], 2, .2); } else { sfx.drip?.(); burst(f.x, .15, f.z, 9, 'drop', ['#bfe6ff', '#ffffff'], 3, .14); ring(f.x, f.z, 1); } stone.visible = false; }
  function idle(a, i, dt) {
    turn(a, a.a = a.a + 0 || PI, 0); a.moving = false; turn(a, PI, dt * 4); a.tilt = 0; a.sy = 1; if (i || on) return;
    if (fly) { const f = fly; f.k += dt; f.spin += dt * 16; hopTo(f); if (f.k >= f.d) { if (f.n >= f.goal || over(f)) { sink(f); fly = null; idleT = rnd(1.6, 3.4); const w = f.who; if (f.n > 3) jump(w); } else { touch(f, random() < .7 ? .02 : .1); ring(f.x, f.z, .7); burst(f.x, .12, f.z, 3, 'drop', ['#bfe6ff', '#ffffff'], 1.8, .1); } } } else if ((idleT -= dt) < 0) { const L = P.crew(), w = pick(L); if (!w || !L.length) return; const q = rnd(-.16, .16); jump(w); launch(w.x, w.z - .3, sin(q), -cos(q), rnd(3.4, 4.8), w); fly.goal = 2 + floor(random() * 4); }
  }

  /* ---------- 놀이 ---------- */
  function setLamps(n) { for (const l of lamps) G.remove(l.m); lamps = []; for (let k = 0; k < 500 && lamps.length < n; k++) { const d = rnd(3.6, 13), z = S0[1] - d, w = .4 + d * .185, x = S0[0] + rnd(-w, w); if (!wet(x, z - .5) || !wet(x + .6, z) || !wet(x - .6, z) || hypot(x - X + 2.6, z - Z + 1.6) < 1.7 || lamps.some(l => hypot(l.x - x, l.z - z) < 1.75)) continue; const m = new THREE.Mesh(geo.off, mats); m.castShadow = true; G.add(m); lamps.push({ x, z, x0: x, w: rnd(0, 6), m, lit: 0, g: 0 }); } }
  function begin(L) {
    on = true; crew = L; lv = min(PLAN.length - 1, P.my().n.skip || 0); const [n, dr] = PLAN[lv]; drift = dr; fly = null; stone.visible = false; c.lake?.hush(1, 0); setLamps(n); left = STONES; best = 0; aim = null; told = false; hero.x = S0[0]; hero.z = S0[1]; hero.a = PI; wind = 0;
    box = P.ui('skp', `<div class="skt"><b></b><span class="sks"></span></div><div class="skn" hidden></div>`); tally(); ready(1); P.note(tr('던질 곳을 가리켜 봐! 물결이 닿은 등불에 불이 켜져요.')); sfx.friend(3);
  }
  const lit = () => lamps.filter(l => l.lit).length;
  function tally() { box.querySelector('.skt b').innerHTML = `${c.icon('lamp')}${lit()}/${lamps.length}`; box.querySelector('.sks').innerHTML = Array.from({ length: STONES }, (_, i) => `<i class="${i < left ? '' : 'no'}"></i>`).join(''); }
  function ready() { st = 'aim'; t = 0; fly = null; mark.visible = false; stone.visible = true; }
  const point = (x, y) => { V2.set(x / SCR.w * 2 - 1, 1 - y / SCR.h * 2); RAY.setFromCamera(V2, c.cam); return RAY.ray.intersectPlane(PLANE, HIT); };
  function setAim(x, y) { const p = point(x, y - 14); if (!p) return; const dx = p.x - S0[0], dz = min(-.8, p.z - S0[1]), l = hypot(dx, dz), a = clamp(atan2(dx, -dz), -.5, .5); aim.a = a; aim.v = clamp(1.7 + (l - 2) * .52, 3, 5.6); hero.a = PI - a; }
  function trail() { const f = { v: aim.v, l: 1.75 + aim.v * .16, d: .34 }; let x = S0[0], z = S0[1] - .35, i = 0, dx = sin(aim.a), dz = -cos(aim.a); for (let k = 0; k < 6; k++) { const x1 = x + dx * f.l, z1 = z + dz * f.l; if (!wet(x1, z1) || boat(x1, z1)) break; for (const u of k < 5 ? [.5, 1] : [1]) { const big = u === 1; O.position.set(x + dx * f.l * u, .1, z + dz * f.l * u); O.rotation.set(0, 0, 0); O.scale.setScalar(big ? 1.45 - k * .14 : .5); O.updateMatrix(); if (i < 14) dots.setMatrixAt(i++, O.matrix); } x = x1; z = z1; f.v *= .95; f.d = hopTime(f.v); f.l = f.v * f.d; } dots.count = i; dots.instanceMatrix.needsUpdate = true; dots.visible = true; }
  function down(x, y, id) { if (!on) return; if (st === 'aim') { aim = { id, a: 0, v: 4 }; setAim(x, y); trail(); } else if (st === 'fly') tap(); }
  function move(x, y, id) { if (aim && aim.id === id && st === 'aim') { setAim(x, y); trail(); } }
  function up(x, y, id) { if (!aim || aim.id !== id || st !== 'aim') return; throwIt(); }
  function throwIt() { left--; st = 'wind'; t = 0; dots.visible = false; tally(); P.note(''); }
  function press() { if (st === 'aim') { aim ??= { id: -1, a: 0, v: 4.6 }; throwIt(); } else if (st === 'fly') tap(); }
  function tap() { const f = fly; if (!f || f.tap != null || !f.n && f.k < f.d * .35) return; f.tap = f.k; tapAt = T; }
  function light(x, z, r) { for (const l of lamps) if (!l.lit && hypot(l.x - x, l.z - z) < r) { l.lit = 1; l.m.geometry = geo.on; sfx.note(70 + lit() * 2, .4); burst(l.x, .5, l.z, 9, 'star', ['#ffe08a', '#fff4c8', '#ffb86a'], 2.6, .17); fly && fly.hit.push(l); tally(); } }
  function count(n, q) { const e = box.querySelector('.skn'); e.hidden = false; e.className = 'skn q' + q; e.innerHTML = `<b>${n}</b><small>${tr(['통!', '좋아!', '딱!'][q])}</small>`; e.style.animation = 'none'; e.offsetWidth; e.style.animation = ''; }
  function step(dt) {
    t += dt; hero.x = S0[0]; hero.z = S0[1]; crew.forEach((a, i) => { a.moving = false; turn(a, PI, dt * 5); a.sy = 1; a.tilt = 0; });
    if (st === 'aim') { stone.position.set(hero.x + .52 * cos(aim?.a || 0), .98, hero.z + .1); stone.rotation.set(0, T, 0); if (aim) trail(); }
    else if (st === 'wind') { stone.position.set(hero.x + .55, 1, hero.z + .15 - t); if (t > .2) { const a = aim.a; launch(S0[0] + .3 * cos(a), S0[1] - .35, sin(a), -cos(a), aim.v, 0); fly.sx = S0[0]; st = 'fly'; t = 0; sfx.throw(); aim = null; } }
    else if (st === 'fly') {
      const f = fly; f.k += dt; f.spin += dt * 18; hopTo(f); const rest = f.d - f.k, ex = f.sx + f.dx * f.l, ez = f.sz + f.dz * f.l; mark.visible = wet(ex, ez); mark.position.set(ex, .1, ez); mark.children[0].scale.setScalar(.42); mark.children[1].scale.setScalar(.42 + max(0, rest) * 2.7); mark.children[1].material.opacity = clamp(1.3 - rest * 1.6, .2, 1); mark.children[1].material.color.set(f.tap == null ? '#ffd24a' : '#ffffff'); if (f.y < .55) light(f.x, f.z, .6);
      /* 닿은 뒤 아주 잠깐까지 눌러도 받아 준다 */ if (f.k >= f.d + (f.tap == null && !f.over ? .1 : 0)) {
        const off = f.tap == null ? 9 : abs(f.d - f.tap); f.k = f.d; hopTo(f); if (over(f)) { finish(); return; } const extra = f.tap == null ? .1 : 0; const q = touch(f, off); f.k = min(extra, f.d * .3); ring(f.x, f.z, q > 1 ? 1.25 : 1); burst(f.x, .12, f.z, q > 1 ? 8 : 4, 'drop', ['#bfe6ff', '#ffffff', '#ffe0b0'], 2.4, .12); light(f.x, f.z, q > 1 ? 1.35 : 1.1); sfx.soft([57, 60, 62, 65, 67, 69, 72, 74, 77, 79][min(9, f.n)], .16); sfx.boing?.(); if (q > 1) sfx.note(76 + f.n, .12); count(f.n, q); if (f.v < 1.75) { f.end = 1; }
      } }
    else if (st === 'sank') { if (t > (lit() === lamps.length || !left ? .9 : .75)) { box.querySelector('.skn').hidden = true; if (lit() === lamps.length || !left) finale(); else { ready(); if (left === 1) P.note(tr('마지막 돌이야!'), '', 2); } } }
    else if (st === 'end') { crew.forEach(a => { if (!a.hop && random() < dt * 1.4) jump(a); }); if (t > 2.3 && on) { on = false; hero.cheer = 0; const n = lit(), n3 = n === lamps.length ? 3 : n >= lamps.length * .6 ? 2 : 1, D = P.my(), rec = best > (D.skip || 0); D.skip = max(best, D.skip || 0); P.done({ n3, gain: Object.fromEntries(crew.slice(0, 3).map(a => [a.kind, n3])), title: tr(n3 > 2 ? '호수가 등불로 가득해요!' : '노을 물수제비, 재미있었어요!'), sub: tr('등불 {0}개를 켰고, 가장 많이 튕긴 건 {1}번이에요.', n, best) + (rec && best > 3 ? ' ' + tr('새 기록!') : '') }); } }
  }
  function finish() { const f = fly; sink(f); best = max(best, f.n); mark.visible = false; st = 'sank'; t = 0; fly = null; const a = pick(crew); if (f.hit.length > 1) { P.say(a, tr('우아, 등불 {0}개가 한꺼번에!', f.hit.length), 1.6); sfx.cheer(); crew.forEach(jump); } else if (f.n > 6) { P.say(a, tr('{0}번이나 튕겼어!', f.n), 1.6); sfx.cheer(); jump(a); } else if (!told && f.n < 4) { told = true; P.note(tr('노란 고리가 하얀 고리와 만나는 순간에 톡 눌러 봐!'), '', 4.5); } }
  function finale() { st = 'end'; t = 0; P.note(''); hero.cheer = 9; stone.visible = false; lit() === lamps.length ? sfx.win() : sfx.cheer(); burst(S0[0], 2.4, S0[1] - 1, 26, 'star', undefined, 5, .2); }
  function tick(dt, t0) {
    T = t0; water(dt); let n = 0; lamps.forEach(l => { l.x = l.x0 + (l.lit ? 0 : sin(T * .5 + l.w) * drift * 4); l.m.position.set(l.x, .03 + sin(T * 1.4 + l.w) * .025, l.z); l.m.rotation.set(sin(T * 1.1 + l.w) * .05, l.w + T * .08, cos(T * .9 + l.w) * .05); l.g += ((l.lit ? 1 : 0) - l.g) * min(1, dt * 4); if (l.g > .02) { O.position.set(l.x, .42, l.z); O.rotation.set(0, 0, 0); O.scale.setScalar(l.g * (1 + .06 * sin(T * 6 + l.w * 3))); O.updateMatrix(); halo.setMatrixAt(n++, O.matrix); } }); halo.count = n; halo.instanceMatrix.needsUpdate = true;
  }
  function view(l, e, tall) { const x = S0[0], up = tall ? 9.8 : 7.6, back = tall ? 11.4 : 9.6; l.set(x, 0, S0[1] - (tall ? 5.4 : 4.6)); e.set(x, up, S0[1] + back); return true; }
  return {
    key: 'skip', name: '노을 물수제비', label: '물수제비 뜨기', icon: 'fish', call: '노을 진 호숫가에서 친구들이 물수제비를 떠요!', lines: LINES, reach: 3.1, spot: () => [c.at.lake[0] - .7, c.at.lake[1] + 8.8], stand: () => [c.at.lake[0] - .7, c.at.lake[1] + 10.9], build, seats, idle, begin, step, view, tick, down, move, up, press,
    pose(m) { if (!on) return; const b = m.b, R = (j, x, y, z) => b[j]?.rotation.set(x, y, z); if (st === 'aim' || st === 'wind') { const k = st === 'wind' ? clamp(t / .2, 0, 1) : 0, a = aim || st === 'wind' ? 1 : .35; b.chest.rotation.y += (-.55 * a) * (1 - k * 2); R('armR', .5 * a - 1.5 * k, 0, -1.25 * a + .5 * k); R('foreR', -.5, 0, 0); R('armL', -.5 * a, 0, .55 * a); b.head.rotation.y += .4 * a * (1 - k * 2); } else if (st === 'fly' && t < .35) { const k = 1 - t / .35; b.chest.rotation.y += .55 * k; R('armR', -1.2 * k, 0, -.6 * k); } },
    end() { c.lake?.hush(0); on = false; st = ''; box = null; fly = null; aim = null; for (const l of lamps) G?.remove(l.m); lamps = []; if (stone) stone.visible = false; if (dots) dots.visible = false; if (mark) mark.visible = false; hero.cheer = 0; },
    free() { geo.off?.dispose(); geo.on?.dispose(); geo.stone?.dispose(); mats?.dispose(); }, get st() { return st; }, get fly() { return fly; }, get lamps() { return lamps; }, get rest() { return left; }, get best() { return best; }, tap,
  };
}
