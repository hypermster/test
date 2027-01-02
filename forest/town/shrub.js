// 풀밭의 동글동글한 덤불: 길가에 두세 그루씩 모여 있고, 곁을 스치면 바스락 흔들리며 잎이 날린다
import * as THREE from '../vendor/three.module.min.js';
import { Clay, MAT } from '../models.js';

const { sin, cos, hypot, max, min, PI } = Math;
/* [윗잎, 아랫잎, 날리는 잎] */
const LOOKS = {
  sp: [['#7ddc4c', '#4cc468'], ['#a5de54', '#5cc659'], ['#7cc668', '#c2ee8a', '#ffffff']],
  su: [['#66d244', '#2fb35a'], ['#93d944', '#45bd52'], ['#6fcf52', '#b4ea6e', '#ffffff']],
  au: [['#f0a53c', '#c98a34'], ['#e8763a', '#c4563a'], ['#f58a45', '#ffc04a', '#e55d48']],
  wi: [['#7fc49a', '#4f9f7c'], ['#8fcf9f', '#5aa884'], ['#ffffff', '#e3f1ff', '#bfe3d0']],
};
const PUFFS = [[[0, .62, 0, .74], [.72, .42, .12, .5], [-.7, .46, -.06, .54], [.1, .38, .56, .46]], [[0, .5, 0, .58], [.52, .34, -.14, .4], [-.46, .36, .16, .42]]];
const made = {}, shape = (s, k) => made[s + k] ??= (() => { const [up, low] = LOOKS[s][k], b = new Clay(); b.crown(PUFFS[k].map(([x, y, z, r], i) => [x, y, z, r, i % 2 ? low : up, .9]), k ? 90 : 150, .62, 5 + k * 6, [.5, 1.3]); return b.build(); })();
/* 모험에서도 같은 덤불을 쓴다. s = 철, k = 0 큰 것, 1 작은 것 */
export const bushOf = (s, k) => shape(s, k);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

export function makeShrubs(c, { at, hero, sfx, burst }) {
  let all = [], moving = [];
  // 씨앗이 같은 난수: 언제 와도 같은 자리에 있다
  function places(R, L, free) {
    let n = 7; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647, out = [];
    const keep = [[at.lake, 9.6], [at.farm, 8], [at.fair, 10], [at.plaza, 6.5], [at.fest, 6], [at.camp, 5.6], [at.camp && [at.camp[0] + .3, at.camp[1] + 8.4], 5.4], [at.lunch, 5.6], [at.lunch && [at.lunch[0], at.lunch[1] + 5], 5], [at.lake && [at.lake[0] - .7, at.lake[1] + 13], 5], [at.nest, 3], [at.fash, 5], [at.shop, 4], [at.dress, 4], [at.post, 4], [at.deco, 4], [at.dex, 5], /* 바깥 땅 셋: 놀이 자리(꽃·바람개비·수정)와 둘레 장식까지 비운다 */ [at.wind, 7.8], [at.bee, 7.8], [at.gem, 7.8]].filter(q => q[0]);
    const ok = (x, z, r) => hypot(x, z) > R + 1.6 && keep.every(([p, d]) => hypot(x - p[0], z - p[1]) > d) && free(x, z, r) && out.every(o => hypot(o.x - x, o.z - z) > .95);
    for (let i = 0; i < 1400 && out.length < 112; i++) {
      const a = rnd() * 2 * PI, d = R + 1.6 + rnd() * (L - R - 7), x = sin(a) * d, z = cos(a) * d; if (!ok(x, z, 1.9) || out.some(o => o.head && hypot(o.x - x, o.z - z) < 5.4)) continue;
      out.push({ x, z, s: 1 + rnd() * .35, k: 0, head: 1 }); const b = rnd() * 2 * PI, m = 1 + (rnd() * 2.4 | 0); for (let j = 0; j < m; j++) { const e = b + j * 2.1 + rnd() * .5, u = x + sin(e) * 1.25, v = z + cos(e) * 1.1; if (ok(u, v, 1.7)) out.push({ x: u, z: v, s: .75 + rnd() * .45, k: 1 }); }
    } return out;
  }
  function start(R, L, free) { const s = c.season(); all = places(R, L, free); moving = []; for (const k of [0, 1]) c.scatter(shape(s, k), MAT.sway, all.filter(p => p.k === k), true); }
  function step(dt) {
    if (hero.sp > 1 && !hero.y) for (const p of all) if (!p.t && !p.in && hypot(p.x - hero.x, p.z - hero.z) < .62 * p.s + .28) { p.t = .7; p.in = 1; p.w = hero.a; moving.push(p); sfx.rustle(); burst(p.x, .75 * p.s, p.z, 6, 'leaf', LOOKS[c.season()][2], 1.8, .13); }
    for (const p of all) if (p.in && hypot(p.x - hero.x, p.z - hero.z) > .9 * p.s + .5) p.in = 0;
    for (const p of moving) { p.t = max(0, p.t - dt); const e = p.t / .7, w = sin(p.t * 26) * e * .16, u = 1 + sin(p.t * 21) * e * .07; _e.set(cos(p.w) * w, p.a, -sin(p.w) * w); _m.compose(_p.set(p.x, 0, p.z), _q.setFromEuler(_e), _s.set(p.s * u, p.s * (2 - u), p.s * u)); p.m.setMatrixAt(p.i, _m); p.m.instanceMatrix.needsUpdate = true; }
    moving = moving.filter(p => p.t > 0);
  }
  return { start, step, get list() { return all; } };
}
