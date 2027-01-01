// 우리 마을에서 뽐내는 것 셋: 집 모양, 탈것, 발자국
import * as THREE from '../vendor/three.module.min.js';
import { MAT } from '../models.js';
import { layered } from '../town/art.js';
import { ride as sitting } from '../quest/kit.js';
import { HOUSES, houseOf, dropHouse } from './houses.js';
import { RIDES, rideOf } from './rides.js';
import { TRAILS, makeTrail, trailSample } from './trails.js';
export { HOUSES, RIDES, TRAILS };
export const EXTRA = { ride: RIDES, trail: TRAILS };
const S = Math.sin, C = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), HIP = .5;
const SHOWN = { star: ['#ffd24a', '#fff3b8', '#ff9fd0'], heart: ['#ff8fb0', '#ffd3e0', '#ffffff'], puff: ['#ffffff', '#eef6ff'], drop: ['#8fdcf5', '#d9f4ff'] };
// 고르는 그림: 집, 탈것, 발자국
export function sample(k) { const [t, id, ci] = k.split(':'); if (t === 'trail') return trailSample(id, +ci || 0); const m = new THREE.Mesh(t === 'house' ? HOUSES[id].make(HOUSES[id].cols[+ci || 0]) : rideOf(id, +ci || 0), MAT.soft); if (t === 'house') m.userData.geo = 1; m.rotation.y = t === 'house' ? -.42 : -.7; return m; }

export function makeStyle(c) {
  const { S: G, hero, sfx, burst, scene } = c; let M = null, key = '', on = false, tr = null, trKey = '', bob = 0, tilt = 0, lean = 0, last = 0, tail = 0, orbit = 0, house = null, shown = '', drawn = false;
  /* ---------- 탈것 ---------- */
  const shell = new THREE.Group(); shell.visible = false; scene.add(shell);
  const pick = () => { const L = c.look(); return L.ride && RIDES[L.ride] && L.ride !== 'none' ? L.ride : ''; };
  function put(k, ci) { const q = k + ':' + ci; if (q === key) return; key = q; if (M) shell.remove(M); M = new THREE.Mesh(rideOf(k, ci), MAT.soft); M.castShadow = M.receiveShadow = true; shell.add(M); }
  function step(dt, T, m) {
    const k = pick(), L = c.look(), solo = c.solo(), want = !!k && !m.stop && (solo ? c.tab() === 'ride' : !G.walk); drawn = false;
    if (k) put(k, L.rideC || 0);
    if (want !== on) { on = want; shell.visible = on; if (!solo && m.home) { burst(hero.x, .6, hero.z, 8, 'puff', SHOWN.puff, 1.6, .22); } if (!on && hero.m) { hero.m.g.rotation.x = 0; hero.m.g.rotation.z = 0; } last = hero.a; }
    if (on) {
      const R = RIDES[k], z1 = R.big || 1, v = clamp(solo ? .35 : hero.sp / 8, 0, 1.2), a = hero.m?.g.rotation.y ?? hero.a, da = Math.atan2(S(a - last), C(a - last)); last = a; lean += (clamp(-da / Math.max(dt, .001) * .035, -.22, .22) * (solo ? 0 : 1) - lean) * Math.min(1, dt * 7);
      let y = R.h || 0, p = 0; if (R.go === 'roll') { y += Math.abs(S(T * 15)) * .025 * v; p = -v * .03; } else if (R.go === 'hop') { y += Math.abs(S(T * 5.6)) * (.05 + .42 * v); p = S(T * 5.6) * .05 * v; } else if (R.go === 'fly') { y += S(T * 2.1) * .07; p = v * .1; } else if (R.go === 'wave') { y += S(T * 4) * (.03 + .07 * v); p = C(T * 4) * .09 * (.3 + v); } else if (R.go === 'gallop') { y += Math.abs(S(T * 6.4)) * (.02 + .2 * v); p = C(T * 6.4) * .12 * v; }
      const q = R.go === 'hop' ? 1 - Math.max(0, .3 - Math.abs(S(T * 5.6))) * .5 * v : 1; bob = y; tilt = p; shell.position.set(hero.x, (hero.y || 0) + y, hero.z); shell.rotation.set(0, a, 0); M.rotation.set(p, 0, lean); M.scale.set(z1 / Math.sqrt(q), z1 * q, z1 / Math.sqrt(q)); if (R.turn) M.rotation.y = T * R.turn;
      const g = hero.m?.g; if (g) { const up = R.pose === 'stand' ? R.up * q : R.up * z1 * q - HIP, z = R.at * z1; g.position.set(hero.x + S(a) * (z * C(p) + up * S(p)), (hero.y || 0) + y + up * C(p) - z * S(p), hero.z + C(a) * (z * C(p) + up * S(p))); g.rotation.order = 'YXZ'; g.rotation.x = p * .8; g.rotation.z = lean * .8; }
      if (R.tail && !solo && hero.sp > 3 && (tail -= dt) < 0) { tail = .16; burst(hero.x - S(a) * 1.3, .5 + y, hero.z - C(a) * 1.3, 1, R.tail, SHOWN[R.tail], .7, .13, { g: .4 }); }
      drawn = true;
    }
    /* ---------- 발자국 ---------- */
    const f = TRAILS[L.trail] && L.trail !== 'none' ? L.trail + ':' + (L.trailC || 0) : ''; if (f !== trKey) { tr?.dispose(); tr = null; trKey = f; if (f) { const [id, i] = f.split(':'); tr = makeTrail(scene, id, +i); } }
    if (tr) { const mine = solo && c.tab() === 'trail'; if (mine) for (let n = Math.ceil(dt / .02), i = 0; i < n; i++) { orbit += dt / n * 1.9; tr.move(hero.x + S(orbit) * 1.35, 0, hero.z + C(orbit) * 1.35, orbit + Math.PI / 2); } else if (!solo && hero.sp > .8 && !m.off) tr.move(hero.x, hero.y || 0, hero.z, hero.a); tr.step(dt, T, m.home || m.room ? !solo || mine : false, m.room ? .05 : .22); }
  }
  const pose = m => { if (!on) return; const R = RIDES[key.split(':')[0]]; if (!R) return; if (R.pose === 'stand') { const b = m.b; b.legL.rotation.set(.16, 0, .04); b.legR.rotation.set(-.2, 0, -.04); b.footL.rotation.set(0, 0, 0); b.footR.rotation.set(0, 0, 0); b.armL.rotation.set(-1.05, 0, -.12); b.armR.rotation.set(-1.05, 0, .12); b.foreL.rotation.set(-.35, 0, 0); b.foreR.rotation.set(-.35, 0, 0); } else sitting(m, R.wide ?? .34); };
  /* ---------- 집 모양 ---------- */
  const mine = () => G.home?.k && HOUSES[G.home.k] ? G.home : { k: 'tile', c: 0 };
  function dress(h, k, ci) { const q = k + ':' + ci; if (shown === q && house === h) return; shown = q; house = h; h.geometry = houseOf(k, ci); layered(h, .13, true); setTimeout(() => dropHouse(q), 0); }
  return { step, pose, get on() { return on; }, get big() { const k = on && pick(); return k ? RIDES[k].big || 1 : 1; }, get fast() { return on ? RIDES[key.split(':')[0]].fast : 1; }, get bob() { return bob; }, clear() { tr?.clear(); }, mine, homeMesh() { const { k, c: i } = mine(), m = new THREE.Mesh(houseOf(k, i), MAT.soft); m.castShadow = m.receiveShadow = true; layered(m, .13, true); house = m; shown = k + ':' + i; return m; }, dress: (k, i) => house && dress(house, k, i), get house() { return house; } };
}
