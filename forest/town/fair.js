// 놀이동산: 관람차와 회전목마를 타고, 노점에서 놀이 한 판
import * as THREE from '../vendor/three.module.min.js';
import { Clay, MAT, decoMesh, finely } from '../models.js';
import { tr } from '../lang.js';
import { rnd, clamp, mix } from '../adv/kit.js';
import { block, layered, gateGeo, boothGeo, STALL, wheelLegs, wheelTurn, cabinGeo, CABS, WR, WY, flagGeo, buntGeo } from './art.js';
const { sin, cos, hypot, PI, min, max } = Math, TAU = PI * 2, spin0 = TAU + .1;
// 노점: [놀이, 천막 색, 자리 x, z, 도는 각, 이름]
const BOOTH = [['claw', '#ff6f91', -8.7, -4.2, .8], ['cans', '#6fc3f0', 9, -3.2, -.75], ['mole', '#7cc668', -8.6, 4.2, .8], ['snack', '#ffb457', 8.6, 4.4, -.8]];
const CARO = [4.6, -7.2, 1.35], WHEEL = [-3.4, -7.4];
export function makeFair(c) {
  const { S, hero, sfx, burst, hint, input } = c; let X = 0, Z = 0, turn, cabs = [], caro, spin = 0, ride = null, t = 0, zoom = 0; const O = new THREE.Object3D();
  function start() {
    [X, Z] = c.at.fair; ride = null; cabs = []; const at = (x, z) => [X + x, Z + z], stall = k => c.G3('tw_st_' + k, () => finely(() => { const b = new Clay(); STALL[k](b); return b.build(); }, 1)), P = [], g = Object.fromEntries(['#ff6f91', '#ffd24a', '#6fc3f0', '#7cc668'].map((q, i) => [i, q]));
    P.push([c.G3('tw_gate', gateGeo), ...at(0, 8.4), 0, 1.05]); for (const [k, col, x, z, a] of BOOTH) { P.push([c.G3('tw_bo_' + col, () => boothGeo(col)), ...at(x, z), a, 1.12], [stall(k), ...at(x, z), a, 1.12]); for (const [u, v] of [[-1.1, 0], [0, 0], [1.1, 0]]) c.hard.push({ x: X + x + u * cos(a), z: Z + z - u * sin(a), r: 1.25 }); }
    c.add(block(P.slice(0, 5))); c.add(block(P.slice(5))); const F = [[-10.6, 7.6], [-3.2, 8.8], [3.2, 8.8], [10.6, 7.6]].map(p => at(...p)), Q = F.map(([x, z]) => [c.G3('tw_flag', flagGeo), x, z, 0, 1.15]); for (const [a, b] of [[0, 1], [2, 3]]) { const [p, q] = [F[a], F[b]], d = hypot(p[0] - q[0], p[1] - q[1]); Q.push([c.G3('tw_bunt', () => buntGeo(12)), (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -Math.atan2(q[1] - p[1], q[0] - p[0]), d / 6, 3.75]); } c.add(block(Q)); F.forEach(([x, z]) => c.hard.push({ x, z, r: .25 })); for (const s of [1, -1]) c.hard.push({ x: X + s * 2.62, z: Z + 8.4, r: .6 });
    const [wx, wz] = at(...WHEEL); c.add(block([[c.G3('tw_legs', wheelLegs), wx, wz, 0, 1]])); turn = layered(new THREE.Mesh(c.G3('tw_turn', wheelTurn), MAT.soft), .1); turn.castShadow = true; turn.position.set(wx, WY, wz); c.add(turn); for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(c.G3('tw_cab' + k, () => cabinGeo(CABS[k])), MAT.soft); m.castShadow = true; c.add(m); cabs.push(m); } for (const s of [-2, 0, 2]) c.hard.push({ x: wx + s, z: wz, r: 1.3 });
    const [cx, cz] = at(CARO[0], CARO[1]); caro = block([[decoMesh('carousel').geometry, 0, 0]], .1); caro.position.set(cx, 0, cz); caro.scale.setScalar(CARO[2]); c.add(caro); c.hard.push({ x: cx, z: cz, r: 2.75 });
    c.place({ id: 'wheel', x: wx, z: wz + 3, r: 1.7, tx: wx, tz: wz, h: 8, name: '관람차', label: '관람차 타기', icon: 'star', run: () => board('wheel') }); c.place({ id: 'caro', x: cx, z: cz + 3.5, r: 1.6, tx: cx, tz: cz, h: 3.6, name: '회전목마', label: '회전목마 타기', icon: 'star', run: () => board('caro') });
    for (const [k, , x, z, a] of BOOTH) { const E = c.END[k], q = { id: k, x: X + x + sin(a) * 2.7, z: Z + z + cos(a) * 2.7, r: 1.9, tx: X + x, tz: Z + z, h: 3.4 }; if (k === 'snack') c.place({ ...q, name: '솜사탕 가게', label: '솜사탕 먹기', icon: 'heart', run: snack }); else if (E) c.place({ ...q, name: E.name, raw: 1, label: '놀이 하기', icon: 'star', run: () => { if (k === 'mole' || k === 'cans' || k === 'claw') c.end(k); } }); }
  }
  function board(k) { c.stopWalk(); t = 0; ride = { k, back: [hero.x, hero.z] }; sfx.friend(5); if (k === 'wheel') { ride.i = cabs.reduce((b, m, i) => m.position.y < cabs[b].position.y ? i : b, 0); ride.s0 = spin; } c.did('ride'); if (!S.tipRide) { S.tipRide = 1; hint(tr('내리고 싶으면 화면을 톡 눌러요.'), 3); } }
  function leave() { [hero.x, hero.z] = ride.back; hero.y = 0; hero.a = PI; ride = null; sfx.pop(); hero.cheer = 1.2; burst(hero.x, 1.8, hero.z, 12, 'heart', ['#ff6f91', '#ffd24a', '#8fd0f5'], 3, .17); if (dayGift()) { c.addStars(5); hint(tr('재미있었어요! 별 5개'), 2.4); } }
  const dayGift = () => { const d = new Date().toDateString(); if (S.rideDay === d) return false; S.rideDay = d; c.save(); return true; };
  let candy = 0; function snack() { candy = 40; sfx.cheer(); hero.cheer = 1.4; burst(hero.x, 2, hero.z, 20, 'heart', ['#ffb3c9', '#bfe6ff', '#fff3b8', '#d9c4f7'], 3.6, .2); hint(tr('달콤해요! 발이 가벼워져서 더 빨리 달려요!'), 3); }
  function step(dt, T, open) {
    candy = max(0, candy - dt); if (candy > 0 && hero.sp > 5 && Math.random() < dt * 9) burst(hero.x, .5, hero.z, 1, 'heart', ['#ffb3c9', '#bfe6ff', '#fff3b8'], .8, .14); const d = hypot(hero.x - X, hero.z - Z); if (d > 62) return; const v = ride?.k === 'wheel' ? .26 : .16; spin += dt * v; turn.rotation.z = spin; const [wx, wz] = [X + WHEEL[0], Z + WHEEL[1]]; cabs.forEach((m, k) => { const a = spin + k / 10 * TAU; m.position.set(wx + cos(a) * WR, WY + sin(a) * WR, wz); m.rotation.z = sin(T * 1.6 + k) * .05; }); caro.rotation.y = T * (ride?.k === 'caro' ? .8 : .45); zoom += ((ride ? 1 : 0) - zoom) * min(1, dt * 3); if (!ride) return; t += dt;
    if (!open || t > .8 && hypot(input.x, input.y) > .5) return leave(); hero.sp = 0;
    if (ride.k === 'wheel') { const m = cabs[ride.i]; hero.x = m.position.x; hero.z = m.position.z + .02; hero.y = m.position.y - 1.32; hero.a = 0; if (spin - ride.s0 > TAU + .1) leave(); else if (Math.random() < dt * 1.5 && m.position.y > WY + 3) burst(m.position.x + rnd(-3, 3), m.position.y + rnd(0, 2), wz + rnd(-1, 2), 2, 'star', undefined, 1.2, .14); }
    else { const a = caro.rotation.y + .3, r = 1.32 * CARO[2]; hero.x = caro.position.x + sin(a) * r; hero.z = caro.position.z + cos(a) * r; hero.y = (.95 + sin(T * 3) * .14) * CARO[2] - .3; hero.a = a + PI / 2; if (t > 15) leave(); }
  }
  return {
    start, step, get busy() { return !!ride; }, get ride() { return ride; }, near: () => null, get fast() { return candy > 0 ? 1.35 : 1; }, stop() { if (ride) { [hero.x, hero.z] = ride.back; hero.y = 0; ride = null; } }, board,
    tap() { if (!ride) return false; if (t > .8) leave(); return true; }, pose(m) { if (!ride) return; for (const k of ['legL', 'legR']) m.b[k]?.rotation.set(-1.35, 0, 0); if (ride.k === 'caro') { m.b.armR.rotation.set(-1, 0, .1); m.b.armL.rotation.set(-1, 0, -.1); } },
    // 관람차에서는 온 마을이 내려다보인다
    view(l, e, tall) { if (!ride) return false; if (ride.k === 'wheel') { const k = clamp((hero.y - .5) / (WR * 2), 0, 1), q = k * k * (3 - 2 * k), dd = tall ? 1.35 : 1; const v = clamp((t - 2.9) / 3, 0, 1), up = sin(v * PI) * 4.6, u = v * v * (3 - 2 * v) * clamp((spin0 - (spin - ride.s0)) / .5, 0, 1), a = u * 2.62, r = mix(mix(9, 11, q), 7.6, u) * dd; l.set(tall ? hero.x - u * 1.5 : hero.x * (1 - u * .35), hero.y + mix(1, .1, u), hero.z + u * 5); e.set(mix(hero.x, X + 2, q * (1 - u)) + sin(a) * r, max(hero.y + mix(2.6, 3.1, u) * dd, 3.4 + u * 4.2) + up, hero.z + cos(a) * r); return true; } const p = caro.position, dd = tall ? 1.4 : 1; l.set(p.x, 1.6, p.z); e.set(p.x, 5.4 * dd, p.z + 10.5 * dd); return true; },
  };
}
