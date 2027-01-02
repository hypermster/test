// 놀이동산: 관람차와 회전목마를 타고, 노점에서 놀이 한 판
import * as THREE from '../vendor/three.module.min.js';
import { Clay, MAT, finely } from '../models.js';
import { tr } from '../lang.js';
import { flat } from '../coat.js';
import { rnd, clamp, mix, ride as sitting } from '../quest/kit.js';
import { plushGeo } from './plush.js';
import { rideOf } from '../style/rides.js';
import { block, layered, gateGeo, boothGeo, STALL, wheelLegs, wheelTurn, cabinGeo, CABS, WR, WY, WN, caroGeo, cupGeo, HR, HF, flagGeo, buntGeo } from './art.js';
const { sin, cos, hypot, PI, min, max, abs } = Math, TAU = PI * 2, soft = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
// 노점: [놀이, 천막 색, 자리 x, z, 도는 각, 이름]
const BOOTH = [['claw', '#ff6f91', -8.7, -4.2, .8], ['cans', '#6fc3f0', 9.5, -.4, -1.05], ['mole', '#7cc668', -8.6, 4.2, .8], ['snack', '#ffb457', 8.6, 4.4, -.8]];
const CARO = [4.9, -5.2], WHEEL = [-2.4, -9.9], SEAT = -1.26, LAP = TAU / .27, HIP = .6, PALS = [['bunny', 1], ['bear', 4], ['panda', 6]];
export function makeFair(c) {
  const { S, hero, sfx, burst, hint, input } = c; let X = 0, Z = 0, gate = null, turn, cabs = [], caro, horses = [], dolls = {}, spin = 0, ride = null, t = 0, zoom = 0; const O = new THREE.Object3D();
  function start() {
    [X, Z] = c.at.fair; ride = null; cabs = []; const at = (x, z) => [X + x, Z + z], stall = k => c.G3('tw_st_' + k, () => finely(() => { const b = new Clay(); STALL[k](b); return b.build(); }, 1)), P = [], g = Object.fromEntries(['#ff6f91', '#ffd24a', '#6fc3f0', '#7cc668'].map((q, i) => [i, q]));
    gate = block([[c.G3('tw_gate', gateGeo), ...at(0, 8.4), 0, 1.05]], undefined, MAT.fade); MAT.fade.opacity = 1; c.add(gate); for (const [k, col, x, z, a] of BOOTH) { P.push([c.G3('tw_bo_' + col, () => boothGeo(col)), ...at(x, z), a, 1.12], [stall(k), ...at(x, z), a, 1.12]); for (const [u, v] of [[-1.1, 0], [0, 0], [1.1, 0]]) c.hard.push({ x: X + x + u * cos(a), z: Z + z - u * sin(a), r: 1.25 }); }
    c.add(block(P.slice(0, 4))); c.add(block(P.slice(4))); const F = [[-10.6, 7.6], [-3.2, 8.8], [3.2, 8.8], [10.6, 7.6]].map(p => at(...p)), Q = F.map(([x, z]) => [c.G3('tw_flag', flagGeo), x, z, 0, 1.15]); for (const [a, b] of [[0, 1], [2, 3]]) { const [p, q] = [F[a], F[b]], d = hypot(p[0] - q[0], p[1] - q[1]); Q.push([c.G3('tw_bunt', () => buntGeo(12)), (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -Math.atan2(q[1] - p[1], q[0] - p[0]), d / 6, 3.75]); } c.add(block(Q)); F.forEach(([x, z]) => c.hard.push({ x, z, r: .25 })); for (const s of [1, -1]) c.hard.push({ x: X + s * 2.62, z: Z + 8.4, r: .6 });
    const [wx, wz] = at(...WHEEL); c.add(block([[c.G3('tw_legs', wheelLegs), wx, wz, 0, 1]])); turn = layered(new THREE.Mesh(c.G3('tw_turn', wheelTurn), MAT.soft), .1); turn.castShadow = true; turn.userData.roam = 1; /* 도는 바퀴와 곤돌라는 풀이 자랄 자리를 정하지 않는다 (eco.js) */ turn.position.set(wx, WY, wz); c.add(turn); for (let k = 0; k < WN; k++) { const m = layered(new THREE.Mesh(c.G3('tw_cab' + k, () => cabinGeo(CABS[k], k)), MAT.soft), .1); m.castShadow = m.receiveShadow = true; m.userData.roam = 1; m.position.set(wx, WY, wz); c.add(m); cabs.push(m); } dolls = {}; for (const [q, k] of PALS) { const m = dolls[k] = new THREE.Mesh(plushGeo(q, 1), MAT.soft); m.position.set(0, -.92, -.1); m.scale.setScalar(.82); cabs[k].add(m); } for (const s of [-4.2, -2.1, 0, 2.1, 4.2]) c.hard.push({ x: wx + s, z: wz, r: abs(s) > 4 ? 1.2 : 1.7 }); for (const s of [-3.5, 3.5]) c.hard.push({ x: wx + s, z: wz - 3, r: .7 });
    const [cx, cz] = at(CARO[0], CARO[1]); caro = layered(new THREE.Mesh(c.G3('tw_caro', caroGeo), MAT.soft), .1); caro.castShadow = caro.receiveShadow = true; caro.position.set(cx, 0, cz); c.add(caro); horses = [0, 1, 2, 3, 4, 5].map(k => { const m = new THREE.Mesh(k % 3 === 1 ? c.G3('tw_cup' + k, () => cupGeo(k === 1 ? '#8fd0f5' : '#ffc45e')) : rideOf('pony', [0, 0, 1, 2, 0, 3][k]), MAT.soft), a = k / 6 * TAU; m.castShadow = m.receiveShadow = true; m.position.set(sin(a) * HR, HF, cos(a) * HR); m.rotation.y = a + PI / 2; caro.add(m); return m; }); c.hard.push({ x: cx, z: cz, r: 3.5 });
    c.place({ id: 'wheel', x: wx, z: wz + 4.3, r: 1.7, tx: wx, tz: wz, h: 8, name: '관람차', label: '관람차 타기', icon: 'star', run: () => board('wheel') }); c.place({ id: 'caro', x: cx, z: cz + 4.4, r: 1.6, tx: cx, tz: cz, h: 4.6, name: '회전목마', label: '회전목마 타기', icon: 'star', run: () => board('caro') });
    for (const [k, , x, z, a] of BOOTH) { const E = c.END[k], q = { id: k, x: X + x + sin(a) * 2.7, z: Z + z + cos(a) * 2.7, r: 1.9, tx: X + x, tz: Z + z, h: 3.4 }; if (k === 'snack') c.place({ ...q, name: '솜사탕 가게', label: '솜사탕 먹기', icon: 'heart', run: snack }); else if (E) c.place({ ...q, name: E.name, raw: 1, label: '놀이 하기', icon: 'star', run: () => { if (k === 'mole' || k === 'cans' || k === 'claw') c.end(k); } }); }
  }
  // 관람차는 친구와 함께 탄다: 같이 걷던 짝꿍, 없으면 가장 가까이 있던 친구
  function board(k) {
    c.stopWalk(); t = 0; ride = { k, back: [hero.x, hero.z], from: [hero.x, hero.z] }; sfx.friend(5); c.did('ride');
    if (k === 'wheel') {
      const a = k => { const q = (-PI / 2 - spin - k / WN * TAU) % TAU; return q < 0 ? q + TAU : q; }; ride.i = cabs.reduce((b, m, i) => a(i) < a(b) ? i : b, 0); ride.s0 = spin; ride.turn = a(ride.i); for (const q in dolls) dolls[q].visible = +q !== ride.i;
    } else { const a = k => { const q = (caro.rotation.y + k / 6 * TAU) % TAU; return cos(q + .15); }; ride.i = a(0) > a(3) ? 0 : 3; }
    const H = c.homeA().filter(q => q.m && !q.lost), d = q => hypot(q.x - hero.x, q.z - hero.z), p = k === 'wheel' && c.guide() || H.find(q => q.kind === S.mate) || H.sort((p, q) => d(p) - d(q))[0]; if (p) { ride.pal = p; ride.home = [p.x, p.z, d(p) > 14]; p.x = hero.x + .9; p.z = hero.z - .3; p.a = PI; ride.p0 = [p.x, p.z]; }
    if (!S.tipRide) { S.tipRide = 1; hint(tr('내리고 싶으면 화면을 톡 눌러요.'), 3); }
  }
  const palHome = () => { const p = ride?.pal; if (!p) return; flat(p.m, 1); p.y = 0; p.tilt = 0; if (ride.home[2]) [p.x, p.z] = ride.home; else { p.x = ride.back[0] + 1.1; p.z = ride.back[1] + .2; } p.tx = p.x; p.tz = p.z; p.wait = 2; };
  function leave() { palHome(); [hero.x, hero.z] = ride.back; for (const q in dolls) dolls[q].visible = true; hero.y = 0; hero.a = PI; ride = null; sfx.pop(); hero.cheer = 1.2; burst(hero.x, 1.8, hero.z, 12, 'heart', ['#ff6f91', '#ffd24a', '#8fd0f5'], 3, .17); if (dayGift()) { c.addStars(5); hint(tr('재미있었어요! 별 5개'), 2.4); } }
  const dayGift = () => { const d = new Date().toDateString(); if (S.rideDay === d) return false; S.rideDay = d; c.save(); return true; };
  let candy = 0; function snack() { candy = 40; sfx.cheer(); hero.cheer = 1.4; burst(hero.x, 2, hero.z, 20, 'heart', ['#ffb3c9', '#bfe6ff', '#fff3b8', '#d9c4f7'], 3.6, .2); hint(tr('달콤해요! 발이 가벼워져서 더 빨리 달려요!'), 3); }
  /* 지붕 있는 칸 안에서는 앞으로 당겨 그리지 않는다: 모자와 귀가 지붕을 뚫고 비쳐 보이지 않게 */
  function step(dt, T, open) {
    candy = max(0, candy - dt); if (candy > 0 && hero.sp > 5 && Math.random() < dt * 9) burst(hero.x, .5, hero.z, 1, 'heart', ['#ffb3c9', '#bfe6ff', '#fff3b8'], .8, .14); const d = hypot(hero.x - X, hero.z - Z); if (d > 62) return; /* 문을 지나 안으로 들어오면 카메라 앞에 남는 문은 스르르 비켜 준다 */ if (gate) { const w = !ride && Z + 8.4 - hero.z > 4.6 && abs(hero.x - X) < 16 ? 0 : 1; MAT.fade.opacity += (w - MAT.fade.opacity) * min(1, dt * 7); if (abs(w - MAT.fade.opacity) < .01) MAT.fade.opacity = w; } if (ride?.k === 'wheel') { const q = min(1, (t + dt) / .8), z = ride.s0 + ride.turn; spin = q < 1 ? ride.s0 + ride.turn * (1 - (1 - q) ** 2) : max(spin, z) + dt * TAU / LAP * soft(.8, 2.6, t); ride.p = (spin - z) / TAU; } else spin += dt * .14; turn.rotation.z = spin; const [wx, wz] = [X + WHEEL[0], Z + WHEEL[1]]; cabs.forEach((m, k) => { const a = spin + k / WN * TAU; m.position.set(wx + cos(a) * WR, WY + sin(a) * WR, wz); m.rotation.z = sin(T * 1.6 + k) * .025; }); caro.rotation.y += dt * (ride?.k === 'caro' ? .18 + .52 * soft(.8, 2.4, t) * (1 - soft(15.5, 17, t)) : .3); horses.forEach((m, k) => { m.position.y = HF + (k % 3 === 1 ? 0 : .14 + sin(T * 2.6 + k * 2.1) * .15); if (k % 3 === 1) m.rotation.y = k / 6 * TAU + PI / 2 + sin(T * .9 + k) * .25; }); zoom += ((ride ? 1 : 0) - zoom) * min(1, dt * 3); if (!ride) return; t += dt;
    if (!open || t > .8 && hypot(input.x, input.y) > .5) return leave(); hero.sp = 0;
    if (ride.k === 'wheel') {
      // 폴짝 뛰어올라 자리에 앉고, 한 바퀴 돌면 내린다
      const m = ride.at = cabs[ride.i].position, q = min(1, t / .75), u = q * q * (3 - 2 * q), side = ride.pal ? -.52 : 0; hero.x = mix(ride.from[0], m.x + side, u); hero.z = mix(ride.from[1], m.z - .12, u); hero.y = mix(0, m.y + SEAT, u) + sin(u * PI) * 1.1; hero.a = q < .5 ? PI : hero.a * (1 - min(1, dt * 10)); if (q === 1 && !ride.shut) { ride.shut = 1; flat(ride.pal?.m, 0); sfx.pop(); burst(m.x, m.y + .4, m.z + 1.3, 8, 'star', undefined, 2, .14); }
      if (ride.p >= 1) leave(); else if (m.y > WY + 3 && Math.random() < dt * 1.6) burst(m.x + rnd(-3, 3), m.y + rnd(0, 2), wz + rnd(-1, 2), 2, 'star', undefined, 1.2, .14);
    }
    else { const a = caro.rotation.y + ride.i / 6 * TAU, q = min(1, t / .75), u = q * q * (3 - 2 * q), f = -.1; hero.x = mix(ride.from[0], caro.position.x + sin(a) * HR + cos(a) * f, u); hero.z = mix(ride.from[1], caro.position.z + cos(a) * HR - sin(a) * f, u); hero.y = mix(0, horses[ride.i].position.y + 1.12 - HIP, u) + sin(u * PI) * .8; hero.a = q < .4 ? PI : a + PI / 2; if (t > 17.5) leave(); }
  }
  // 같이 탄 친구는 옆자리에 앉아 창밖을 두리번거린다
  function lead(q, dt) {
    if (ride?.pal !== q) return false; if (ride.k === 'caro') { const k = ride.i + 1, a = caro.rotation.y + k / 6 * TAU, w = min(1, max(0, t - .2) / .75), u = w * w * (3 - 2 * w); q.moving = false; q.x = mix(ride.p0[0], caro.position.x + sin(a) * HR, u); q.z = mix(ride.p0[1], caro.position.z + cos(a) * HR, u); q.y = mix(0, HF + .24, u) + sin(u * PI) * 1.1; q.a = caro.rotation.y + horses[k].rotation.y; q.tilt = 0; if (w === 1 && !q.hop && Math.random() < dt * .4) { q.vh = 1.8; q.hop = .01; } return true; }
    const m = cabs[ride.i].position, k = clamp((t - .25) / .75, 0, 1), u = k * k * (3 - 2 * k), v = soft(.4, .55, ride.p || 0) * (1 - soft(.72, .84, ride.p || 0));
    q.moving = false; q.x = mix(ride.p0[0], m.x + .6, u); q.z = mix(ride.p0[1], m.z - .05, u); q.y = mix(0, m.y - 1.08, u) + sin(u * PI) * 1.1; q.a = mix(PI, -.12 + sin(t * .8) * .3 * (1 - v), k); q.tilt = 0; if (k === 1 && !q.hop && Math.random() < dt * .22) { q.vh = 1.6; q.hop = .01; } return true;
  }
  return {
    start, step, get busy() { return !!ride; }, get ride() { return ride; }, near: () => null, lead, get fast() { return candy > 0 ? 1.35 : 1; }, stop() { if (ride) { palHome(); [hero.x, hero.z] = ride.back; hero.y = 0; ride = null; } }, board,
    tap() { if (!ride) return false; if (t > .8) leave(); return true; }, pose(m) { const v = ride?.k === 'wheel' && ride.shut ? 0 : 1; if ((m.lift ?? 1) !== v) flat(m.g, m.lift = v); if (!ride) return; for (const k of ['legL', 'legR']) m.b[k]?.rotation.set(-1.35, 0, 0); if (ride.k === 'wheel') { const h = t < 5 ? 1 - soft(4.4, 5, t) : soft(.86, .9, ride.p || 0); m.b.armL.rotation.set(-.75, 0, .12); m.b.armR.rotation.set(-.75 + h * .6, 0, -.12 - h * (2.5 + sin(t * 9) * .3)); } if (ride.k === 'caro') sitting(m, .34); },
    // 관람차에서는 온 마을이 내려다보인다
    view(l, e, tall) { if (!ride) return false; if (ride.k === 'wheel') {
      // 칸 앞에서 시작해 물러나며 큰 바퀴를 보여 주고, 꼭대기에서는 뒤로 돌아가 마을을 내려다보고, 내려올 때 다시 앞으로 온다
      const m = cabs[ride.i].position, p = ride.p || 0, dd = tall ? 1.6 : 1, wide = soft(.07, .24, p) * (1 - soft(.3, .42, p)), back = soft(.36, .5, p), home = soft(.72, .88, p), aim = tall ? 3.12 : 2.8, a = back * aim + home * (TAU - aim) - (.12 + soft(.02, .12, p) * .42) * (1 - back), v = back * (1 - home), r = mix(mix(6.4, tall ? 6.8 : 5.8, v) * dd, tall ? 24 : 16, wide), rise = sin(back * PI) * 3.4 + sin(home * PI) * 3, q = max(0, -cos(a)) ** 2;      // 옆으로 돌아가는 동안에는 칸을 바라보고, 등 뒤에 다 와서야 마을 쪽을 내다본다
      l.set(mix(m.x, X + WHEEL[0], wide * (tall ? .62 : .8)), mix(m.y + .1, WY + .4, wide * .85) - q * 1.1, m.z + q * 4.2); e.set(mix(m.x, X + WHEEL[0], wide * (tall ? .62 : .8)) + sin(a) * r, max(1.7, m.y + mix(.7, 1.9, v) * dd + wide * 1.5) + rise, m.z + cos(a) * r); return true;
    } const p = caro.position, dd = tall ? 1.55 : 1, a = sin(caro.rotation.y + ride.i / 6 * TAU) * .5 - .26, f = soft(0, 1.4, t); l.set(p.x + sin(a) * .5, mix(1.6, 2.15, f), p.z + cos(a) * .5); e.set(p.x + sin(a) * 9 * dd, 2.8 + (dd - 1) * 1.6, p.z + cos(a) * 9 * dd); return true; },
  };
}
