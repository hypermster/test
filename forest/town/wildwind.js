// 바람 들판 (v117): 빨간 지붕 풍차와 바람개비 아홉 개. 달려가서 스치면 바람개비가 돈다. 처음 것이 멈추기 전에 아홉 개를 모두 돌리면 큰 바람이 분다 (「바람개비 놀이」). 민들레 홀씨는 스치면 날아간다
import * as THREE from '../vendor/three.module.min.js';
import { MAT } from '../models.js';
import { tr } from '../lang.js';
import { geoOf, HUB, MILL, SAILS, STICK, WHEEL, DSTEM, PUFF } from './wildart.js';
const { sin, cos, hypot, min, max, exp, random, PI } = Math;
/* 단계마다 바람개비가 도는 시간(초): 처음 돌린 것이 멈추기 전에 아홉 개를 다 돌려야 한다. 처음 해냈을 때 받는 별 */
const SPIN = [0, 10, 7.5, 6, 5], PRIZE = [0, 10, 14, 18, 24], N = 9, TOUCH = 1.15, H = 1.45, TOP = 4, /* 바람개비 머리와 민들레의 크기 */ WS = 1.3, DS = 1.4, /* 풍차의 크기 */ MS = 1.25;
/* 바람개비 자리: 풍차(북쪽)와 들어오는 길(남동쪽)을 비운 둥근 줄. [남쪽에서 동쪽으로 잰 각도, 거리] */
const RING = [[132, 4.4], [100, 4.9], [68, 4.5], [22, 4.7], [350, 4.4], [318, 4.8], [286, 4.5], [254, 4.9], [222, 4.4]], NOTES = [60, 62, 64, 67, 69, 72, 74, 76, 79];
const WEED = [[-2.2, -1.6], [1.6, -1.9], [-5.9, 1.9], [5.8, -1.3], [-3.6, 5.4], [1.3, 5.9], [-6.2, -2.6], [3.2, 5.3]];
/* 민들레 홀씨 머리의 높이 */ const PY = .64 * DS;
const SAY = ['바람 들판에 온 걸 환영해!', '바람개비 옆을 쌩 지나가면 빙글빙글 돌아.', '아홉 개가 한꺼번에 돌면 큰 바람이 불어. 처음 것이 멈추기 전에 다 돌려 봐!', '어디서부터 돌릴지 길을 먼저 생각해 보면 쉬워.', '민들레 홀씨도 후 하고 날려 봐!'];

export function makeField(U) {
  const { c } = U, { hero, sfx, burst, hint, icon } = c, _o = new THREE.Object3D();
  let X = 0, Z = 0, MX = 0, MZ = 0, ready = false, shown = true, W = [], D = [], wheels = null, puffs = null, sails = null, tag = null, lv = 1, won = 0, gust = 0, ang = 0, drawn = '', told = 0, dirty = true;
  /* 놀이하는 동안에는 장소 이름표가 바람개비를 가리지 않게 한다 */ const busy = () => won > 0 || W.some(o => o.t > 0);
  const level = () => min(TOP, (U.sv().wind || 0) + 1);
  const put = (m, i, x, y, z, rz, s) => { _o.position.set(x, y, z); _o.rotation.set(0, 0, rz); _o.scale.setScalar(s); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); m.instanceMatrix.needsUpdate = true; };
  function explain() { sfx.pop(); hint(tr('바람개비 아홉 개를 모두 돌려 봐요! 처음 것이 멈추기 전에요. (바람 {0}단계)', lv), 5); for (const q of W) q.hop = .4; }
  function touch(i) {
    if (won > 0) return; const q = W[i], was = q.t > 0; q.t = SPIN[lv]; q.v = 17; q.hop = .3; const n = W.filter(o => o.t > 0).length; if (!was) { sfx.note(NOTES[n - 1], .32); burst(q.x, H, q.z, 3, 'star', ['#fff6c8', '#ffffff', '#ffd24a'], 1.8, .12); }
    if (n === N) win(); else if (!told && n === 1 && !(U.sv().wind > 0)) { told = 1; hint('바람개비가 멈추기 전에 나머지도 모두 돌려 봐요!', 4); }
  }
  function win() {
    const v = U.sv(), first = lv > (v.wind || 0), stars = first ? PRIZE[lv] : 3; if (first) v.wind = lv; c.addStars(stars); won = 4.6; gust = 1; hero.cheer = 1.4; first ? sfx.win() : sfx.cheer(); sfx.whee?.(1);
    for (const q of W) { q.t = 0; burst(q.x, H, q.z, 3, 'puff', ['#ffffff', '#fffbe6'], 2.2, .07); } burst(X, 1.6, Z, 18, 'leaf', ['#9be07f', '#ffd24a', '#ff9fb4', '#8fd8f0'], 5, .17);
    U.toast(c.thumb('d', 'w_mill'), first ? tr('바람 {0}단계 성공!', lv) : tr('바람개비 놀이'), tr('바람개비 아홉 개가 모두 돌아요'), stars); c.save();
    const next = level(); if (first) U.after(next > lv ? tr('다음은 바람 {0}단계! 바람개비가 더 빨리 멈춰요.', next) : '바람 놀이를 끝까지 해냈어요! 언제든 다시 할 수 있어요.');
  }
  function start() {
    [X, Z] = c.at.wind; MX = X; MZ = Z - 4.2; ready = false; shown = true; W = []; D = []; won = 0; gust = 0; drawn = ''; told = 0; dirty = true; lv = level();
    for (const [a, r] of RING) { const t = a * PI / 180, x = X + sin(t) * r, z = Z + cos(t) * r; W.push({ x, z, t: 0, v: 0, a: random() * 6, hop: 0 }); c.hard.push({ x, z, r: .18 }); }
    for (const [x, z] of WEED) D.push({ x: X + x, z: Z + z, on: 1, t: 0, s: 1 });
    c.hard.push({ x: MX, z: MZ, r: 1.5 * MS });
    c.place({ id: 'w_wind', x: MX, z: MZ + 2.9, r: 1.6, tx: MX, tz: MZ, h: 4, name: '바람 풍차', label: '바람개비 놀이', icon: 'turn', quiet: busy, run: explain });
    U.keeper('wind', 'rabbit', { h: 'h_fix', hc: 1, n: 'scarf', nc: 2 }, X + 5.2, Z + 3.4, -.9, SAY); U.sprout('wind', X - 2.4, Z + 2.3, busy);
    const g = {}, make = (k, f) => U.job('wind', () => { g[k] = geoOf(k, f, 0); });
    make('w_mill0', MILL); make('w_sails', SAILS); make('w_stick', b => STICK(b, H)); make('w_wheel', WHEEL); make('w_dstem', DSTEM); make('w_puff', PUFF);
    U.job('wind', () => {
      const L = [[g.w_mill0, MX, MZ, 0, MS]]; for (const q of W) L.push([g.w_stick, q.x, q.z, 0, 1]); for (const q of D) L.push([g.w_dstem, q.x, q.z, q.x * 3, DS]); U.still(L);
      sails = U.put(g.w_sails, MAT.soft, MX + HUB[0] * MS, HUB[1] * MS, MZ + HUB[2] * MS); sails.scale.setScalar(MS);
      wheels = new THREE.InstancedMesh(g.w_wheel, MAT.food, N); wheels.castShadow = true; wheels.frustumCulled = false; c.add(wheels); W.forEach((q, i) => put(wheels, i, q.x, H, q.z + .04, q.a, WS));
      puffs = new THREE.InstancedMesh(g.w_puff, MAT.food, D.length); puffs.frustumCulled = false; c.add(puffs); D.forEach((q, i) => put(puffs, i, q.x, PY, q.z, 0, DS));
      tag = c.bubble(''); tag.className = 'tag wg'; ready = true;
    });
  }
  function step(dt, t, open) {
    if (!ready) return; const on = U.D.wind < 50; if (on !== shown) { shown = on; wheels.visible = puffs.visible = sails.visible = on; } if (!on) { if (W.some(q => q.t > 0)) for (const q of W) q.t = 0; tag.hidden = true; return; }
    gust = max(0, gust - dt / 5); ang += dt * (.35 + gust * 3.4); sails.rotation.z = -ang;
    const free = open && !c.others() && !c.flying(), T = SPIN[lv]; let n = 0, low = T;
    if (won > 0 && (won -= dt) <= 0) { lv = level(); drawn = ''; }
    W.forEach((q, i) => {
      if (free && hypot(hero.x - q.x, hero.z - q.z) < TOUCH) { if (!q.in) { q.in = 1; touch(i); } } else q.in = 0;
      if (won > 0) q.v = 20; else if (q.t > 0) { q.t -= dt; n++; low = min(low, q.t); q.v = 5 + 12 * max(0, q.t) / T; } else q.v *= exp(-3.2 * dt);
      if (q.v > .02 || q.hop > 0 || dirty) { q.a += q.v * dt; q.hop = max(0, q.hop - dt); put(wheels, i, q.x, H + sin(q.hop * PI / .4) * .05, q.z + .04, -q.a, WS * (1 + q.hop * .5)); }
    });
    D.forEach((q, i) => {
      if (q.on) { if (free && hypot(hero.x - q.x, hero.z - q.z) < .75) { q.on = 0; q.t = 26 + random() * 10; q.s = 0; burst(q.x, PY, q.z, 10, 'puff', ['#ffffff', '#fffdf4'], 1.5, .06); sfx.rustle(); put(puffs, i, q.x, PY, q.z, 0, 0); } else if (q.s < 1) { q.s = min(1, q.s + dt * 1.2); put(puffs, i, q.x, PY, q.z, 0, q.s * DS); } }
      else if ((q.t -= dt) < 0) q.on = 1;
    });
    dirty = false;
    const show = (n > 0 || won > 0) && U.D.wind < 14; if (show) { const s = won > 0 ? 'w' : n + '|' + lv; if (s !== drawn) { drawn = s; tag.innerHTML = won > 0 ? `${icon('star')}<span>${tr('우아, 큰 바람이다!')}</span>` : `<b></b>${icon('turn')}<span>${n}/${N}</span>`; } const b = tag.firstChild; if (b?.tagName === 'B') b.style.width = (low / T * 100).toFixed(0) + '%'; } /* 알림판은 주인공 머리 위를 따라다닌다 (달리면서도 보이게) */ U.tag(tag, hero.x, 2.2, hero.z, show);
  }
  function tap(e) {
    if (!ready || U.D.wind > 16) return false; const { origin: o, direction: d } = c.ray(e); let b = null, bk = 1e9;
    for (const q of W) { const x = q.x - o.x, y = H - o.y, z = q.z - o.z, k = x * d.x + y * d.y + z * d.z; if (k < bk && hypot(x - d.x * k, y - d.y * k, z - d.z * k) < .7) { bk = k; b = q; } }
    if (!b) return false; sfx.pop(); c.goTo(b.x, b.z + .7); return true;
  }
  function stop() { ready = false; W = []; D = []; wheels = puffs = sails = tag = null; }
  return { k: 'wind', start, step, stop, tap, explain, get wheels() { return W; }, get weeds() { return D; }, get level() { return lv; }, get won() { return won; }, get ready() { return ready; } };
}
