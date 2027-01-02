// 조개 바닷가 (v117): 파도가 젖은 모래에 두고 간 조개를 줍는다. 열여섯 가지를 모으면 조개 도감이 찬다. 공은 차면 데굴데굴 굴러간다
import { MAT } from '../models.js';
import { tr } from '../lang.js';
import { geoOf, PALM, PARASOL, TOWEL, BALL, BUCKET, CASTLE, CONCH } from './wildart.js';
import { SHELLS, shellGeo, shellKinds, shellPrize } from './shells.js';
const { sin, cos, hypot, min, max, exp, random } = Math, Q = Math.SQRT1_2;
/* 드문 정도(1~3)마다: 처음 찾은 값, 다시 주운 값, 나올 몫 */
const FIRST = [0, 5, 10, 25], AGAIN = [0, 1, 1, 3], ODDS = [0, 6, 3, 1], SLOTS = 7, SIZE = .85, TILT = -1.02, BR = .3;
const SAY = ['조개 바닷가에 온 걸 환영해!', '파도가 지나간 젖은 모래를 잘 봐. 조개가 숨어 있어!', '조개는 모두 열여섯 가지야. 다 모아 볼래?', '반짝이는 조개는 아주 드물어. 찾으면 행운이야!', '커다란 소라를 누르면 조개 도감이 열려.', '공을 뻥 차 봐! 데굴데굴 굴러가.'];
const lifts = {}, liftOf = k => lifts[k] ??= (() => { const g = shellGeo(k, 0); g.boundingBox ?? g.computeBoundingBox(); const b = g.boundingBox, c0 = cos(TILT), s0 = sin(TILT); let lo = 1e9; for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) lo = min(lo, y * c0 - z * s0); return -lo * SIZE * .8 - .02; })();

export function makeShore(U) {
  const { c } = U, { hero, sfx, burst, hint } = c;
  let X = 0, Z = 0, sea = null, ready = false, shown = true, slots = [], solid = [], ball = null, told = false, kickT = 0;
  /* 바닷가 자리: a = 바다 쪽으로, b = 물가를 따라 (남동쪽이 +) */
  const P = (a, b) => [X + (a + b) * Q, Z + (b - a) * Q];
  /* 물가에서 d만큼 뭍으로 올라온 자리 (물가는 구불구불하다) */
  const shore = (b, d) => { let a = 4.5 - d; for (let i = 0; i < 3; i++) { const [x, z] = P(a, b); a += sea.at(x, z) - d; } return P(a, b); };
  const book = () => { sfx.soft(79, .3); c.shells(); };

  function start() {
    [X, Z] = c.at.sea; sea = c.sea; ready = false; shown = true; slots = []; solid = []; ball = null; told = false; kickT = 0;
    const p1 = shore(-8.6, 1.3), p2 = shore(-10.9, 2.7), p3 = shore(9.2, 1.2), co = P(-.4, -5.9), pa = P(-3, -3.2), ca = P(-.6, 5), bk = [pa[0] - 1.1, pa[1] + .9];
    solid = [[...p1, .42], [...p2, .38], [...p3, .44], [...co, 1.25], [...pa, .26], [...bk, .3], [...ca, 1]]; for (const [x, z, r] of solid) c.hard.push({ x, z, r });
    c.place({ id: 'w_sea', x: co[0] + .5, z: co[1] + 2.1, r: 2.2, tx: co[0], tz: co[1], h: 2.1, name: '조개 도감', label: '조개 도감 보기', icon: 'find', run: book });
    U.keeper('sea', 'penguin', { h: 'h_sail', hc: 0, n: 'scarf', nc: 1 }, ...P(-1.4, 2.6), -.45, SAY); U.sprout('sea', ...P(-3, 1.7));
    /* 모양은 하나씩 나눠 짓고, 마지막에 한 덩어리로 세운다 */
    const G = {}, make = (k, f) => U.job('sea', () => { G[k] = geoOf(k, f, 0); });
    make('palm', b => PALM(b, 1, 0)); make('palm2', b => PALM(b, -1, 2.1)); make('conch', CONCH); make('castle', CASTLE); make('parasol', PARASOL); make('towel', TOWEL); make('bucket', BUCKET); make('ball', BALL);
    for (let i = 0; i < shellKinds.length; i += 4) U.job('sea', () => { for (const k of shellKinds.slice(i, i + 4)) liftOf(k); });
    U.job('sea', () => {
      U.still([[G.palm, ...p1, .4, 1], [G.palm2, ...p2, 1.3, .88], [G.palm, ...p3, 2.2, 1.05], [G.conch, ...co, .55, 1.45], [G.parasol, ...pa, 0, 1], [G.towel, pa[0] + .55, pa[1] + .75, .35, 1], [G.bucket, ...bk, 1, 1], [G.castle, ...ca, -.3, .85]], .13, MAT.food);
      for (let i = 0; i < SLOTS; i++) { const m = U.put(shellGeo(shellKinds[0], 0), MAT.food); m.rotation.order = 'YXZ'; m.visible = false; slots.push({ m, k: '', x: 0, z: 0, t: .2 + i * .18, s: 0, tw: 1 + random() * 3 }); }
      const g = G.ball.clone(); g.translate(0, -BR, 0); const m = U.put(g, MAT.food, pa[0] + 2.1, BR, pa[1] - .3); ball = { m, x: m.position.x, z: m.position.z, y: 0, vx: 0, vz: 0, vy: 0 };
      ready = true;
    });
  }
  /* 무엇이 밀려올까: 아직 못 찾은 흔한 조개는 조금 더 잘 나온다. 드문 조개는 끝까지 드물지만, 많이 주울수록 못 찾은 것이 조금씩 잘 나온다 */
  const kind = () => { const v = U.sv(), H = v.sh, w = k => { const r = SHELLS[k][2]; return r < 3 ? ODDS[r] : H[k] ? 1 : 1 + min(2, (v.n || 0) / 40 | 0); }, fresh = shellKinds.filter(k => !H[k] && SHELLS[k][2] < 3), L = fresh.length && random() < .35 ? fresh : shellKinds; let n = 0; for (const k of L) n += w(k); let r = random() * n; for (const k of L) if ((r -= w(k)) < 0) return k; return L[0]; };
  function spawn(q) {
    for (let n = 0; n < 10; n++) {
      const [x, z] = shore((random() * 2 - 1) * 11, .55 + random() * 2.1); if (hypot(hero.x - x, hero.z - z) < 2.2 || slots.some(o => o !== q && o.k && hypot(o.x - x, o.z - z) < 1.7) || solid.some(o => hypot(o[0] - x, o[1] - z) < o[2] + .55)) continue;
      q.k = kind(); q.x = x; q.z = z; q.s = 0; q.m.geometry = shellGeo(q.k, 0); q.m.position.set(x, liftOf(q.k), z); q.m.rotation.set(TILT, (random() - .5) * 1.2, 0); q.m.scale.setScalar(.01); q.m.visible = true; return;
    }
    q.t = 1.5;
  }
  function take(q) {
    const v = U.sv(), k = q.k, K = SHELLS[k], first = !v.sh[k], n = (first ? FIRST : AGAIN)[K[2]]; v.sh[k] = (v.sh[k] || 0) + 1; v.n = (v.n || 0) + 1; c.addStars(n); q.k = ''; q.m.visible = false; q.t = 18 + random() * 12;
    if (first) hero.cheer = 1.2; burst(q.x, .5, q.z, first ? 18 : 7, 'star', undefined, 3.2, .17); first ? sfx.win() : sfx.coin();
    U.toast(c.thumb('sl', k), first ? tr('새 조개를 찾았어요!') : tr('{0}개째 주웠어요', v.sh[k]), tr(K[0]), n);
    const G = first && shellPrize().find(p => p[1] === Object.keys(v.sh).length); if (G) U.after(tr('조개 {0}가지를 모았어요! 선물 「{1}」, 꾸미기에서 놓아 보세요.', G[1], tr(c.prize(G[0]))), 5);
    c.save();
  }
  const AX = { x: 1, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
  /* 공: 달려가 부딪히면 통통 튀며 굴러간다. 모래밭 밖으로는 나가지 않는다 */
  /* 공은 모래밭 띠 안, 놀이 자리에서 15 m 안, 단단한 것 밖에 머문다: 차서 날아가도, 발로 살살 밀어도 */
  function hold(B) {
    /* 세 가지를 차례로 맞추면 뒤의 것이 앞의 것을 조금 어길 수 있어 두 번 돈다 (튕김은 밖으로 나가던 속도에만 걸리므로 두 번 튕기지 않는다) */
    for (let pass = 0; pass < 2; pass++) {
      const sd = sea.at(B.x, B.z), l = hypot(B.x - sea.x, B.z - sea.z) || 1, nx = (B.x - sea.x) / l, nz = (B.z - sea.z) / l, s = sd < .35 ? .35 - sd : sd > sea.sand - .4 ? sea.sand - .4 - sd : 0;
      if (s) { const vn = B.vx * nx + B.vz * nz; if (vn * s < 0) { B.vx -= 1.55 * vn * nx; B.vz -= 1.55 * vn * nz; } B.x += nx * s; B.z += nz * s; }
      const ex = B.x - X, ez = B.z - Z, e = hypot(ex, ez); if (e > 15) { const k = (B.vx * ex + B.vz * ez) / (e * e); if (k > 0) { B.vx -= 1.6 * k * ex; B.vz -= 1.6 * k * ez; } B.x = X + ex / e * 15; B.z = Z + ez / e * 15; }
      for (const o of solid) { const ox = B.x - o[0], oz = B.z - o[1], od = hypot(ox, oz) || .01; if (od < o[2] + BR) { const k = (B.vx * ox + B.vz * oz) / od; if (k < 0) { B.vx -= 1.6 * k * ox / od; B.vz -= 1.6 * k * oz / od; } B.x = o[0] + ox / od * (o[2] + BR); B.z = o[1] + oz / od * (o[2] + BR); } }
    }
  }
  function roll(dt) {
    const B = ball, dx = B.x - hero.x, dz = B.z - hero.z, d = hypot(dx, dz) || .01; kickT -= dt;
    if (d < .6 && B.y < .5) { if (hero.sp > .8 && kickT < 0) { const k = max(3.6, hero.sp * 1.3); B.vx = dx / d * k; B.vz = dz / d * k; B.vy = 2 + hero.sp * .22; kickT = .25; sfx.bounce(.8); } else if (hypot(B.vx, B.vz) < .6) { B.x = hero.x + dx / d * .6; B.z = hero.z + dz / d * .6; hold(B); } }
    const v = hypot(B.vx, B.vz); if (v < .04 && B.y <= 0 && B.vy === 0) { B.m.position.set(B.x, BR, B.z); return; }
    B.x += B.vx * dt; B.z += B.vz * dt; B.vy -= 13 * dt; B.y += B.vy * dt; if (B.y < 0) { B.y = 0; if (B.vy < -1.6) { B.vy *= -.48; sfx.bounce(.35); } else B.vy = 0; }
    const f = exp(-(B.y > 0 ? .25 : 1.25) * dt); B.vx *= f; B.vz *= f;
    /* 바다 쪽, 풀밭 쪽, 너무 먼 쪽, 단단한 것에서는 되돌아온다 */
    hold(B);
    B.m.position.set(B.x, BR + B.y, B.z); if (v > .04) { AX.set(B.vz / v, 0, -B.vx / v); B.m.rotateOnWorldAxis(AX, v * dt / BR); }
  }
  function step(dt, t, open) {
    if (!ready) return; const on = U.D.sea < 50; if (on !== shown) { shown = on; for (const q of slots) { q.m.visible = on && !!q.k; if (on && !q.k) q.t = min(q.t, random() * 1.2); } ball.m.visible = on; } if (!on) return;
    const free = open && !c.others() && !c.flying();
    for (const q of slots) {
      if (!q.k) { if ((q.t -= dt) < 0) spawn(q); continue; }
      if (q.s < 1) { q.s = min(1, q.s + dt * 2.4); const e = q.s; q.m.scale.setScalar(SIZE * (e < .7 ? e / .7 * 1.2 : 1.2 - (e - .7) / .3 * .2)); }
      const d = hypot(hero.x - q.x, hero.z - q.z); if (d < .85 && free) { take(q); continue; }
      if (d < 7 && free && !told && !U.sv().n) { told = true; hint('젖은 모래 위의 조개에 다가가면 주울 수 있어요!', 5); }
      if ((q.tw -= dt) < 0) { q.tw = 2.4 + random() * 4; if (d < 18) burst(q.x, .5, q.z, 1, 'star', ['#fff6c8', '#ffffff'], .8, .13); }
    }
    roll(dt);
  }
  function near() { if (!ready || U.D.sea > 30) return null; let b = null, bd = 1.8; for (const q of slots) { if (!q.k) continue; const d = hypot(hero.x - q.x, hero.z - q.z); if (d < bd) { bd = d; b = q; } } return b && { label: '조개 줍기', icon: 'find', run: () => c.goTo(b.x, b.z) }; }
  function tap(e) {
    if (!ready || U.D.sea > 34) return false; const { origin: o, direction: d } = c.ray(e); let b = null, bk = 1e9;
    for (const q of slots) { if (!q.k) continue; const x = q.x - o.x, y = .22 - o.y, z = q.z - o.z, k = x * d.x + y * d.y + z * d.z; if (k < bk && hypot(x - d.x * k, y - d.y * k, z - d.z * k) < .55) { bk = k; b = q; } }
    if (!b) return false; sfx.pop(); c.goTo(b.x, b.z); return true;
  }
  function stop() { ready = false; slots = []; ball = null; sea = null; }
  return { k: 'sea', start, step, stop, near, tap, get slots() { return slots; }, get ball() { return ball; }, get ready() { return ready; }, take, shore: (b, d) => shore(b, d), at: (a, b) => P(a, b) };
}
