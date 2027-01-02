// 꿀벌 꽃밭 (v117): 잠든 꽃봉오리를 깨워 같은 꽃 두 송이를 찾는 「꽃 짝 맞추기」. 짝을 찾으면 꿀벌이 날아와 앉는다. 단계가 오를수록 꽃이 많아진다
import * as THREE from '../vendor/three.module.min.js';
import { MAT } from '../models.js';
import { tr } from '../lang.js';
import { geoOf, STEM, BUD, BLOOM, KINDS, HIVE, HONEY, BEE, MOUND } from './wildart.js';
const { sin, cos, hypot, min, max, random, PI, atan2 } = Math;
/* 단계마다 꽃 수 [뒷줄, 앞줄]. 뒷줄은 키가 커서 앞줄에 가리지 않는다 */
const ROWS = [0, [3, 3], [4, 4], [5, 5], [7, 5]], RB = 4.7, RF = 2.8, SB = 24 * PI / 180, SF = 33 * PI / 180, HB = 1.5, HF = 1.0, MAXN = 12, TOP = 4, BEES = 6, /* 꽃 머리와 봉오리의 크기 */ HS = 1.35, BS = 1.12;
/* 꽃밭 뒤를 두르는 꽃 덤불: [각도(북쪽에서), 거리, 크기, 빛깔 번호] */
const HEDGE = [[-78, 6.2, 1, 0], [-52, 6.4, 1.15, 1], [-26, 6.3, .95, 2], [0, 6.5, 1.2, 3], [26, 6.3, 1, 0], [52, 6.4, 1.1, 2], [78, 6.1, .9, 1]], HUE = [['#ff8fb8', '#ffd0e0'], ['#ffd84a', '#fff3b0'], ['#b084f5', '#e4d6ff'], ['#ffffff', '#ffe9f0']];
const TONE = { sun: 72, tulip: 74, daisy: 76, rose: 79, bell: 81, star: 84 }, TINT = { sun: '#ffd84a', tulip: '#ff5c6c', daisy: '#ffffff', rose: '#ff8fb8', bell: '#6fa8ff', star: '#b084f5' };
const SAY = ['꿀벌 꽃밭에 온 걸 환영해!', '꽃봉오리를 톡 건드리면 꽃이 잠에서 깨.', '같은 꽃 두 송이를 찾아 줘. 짝을 찾으면 꿀벌들이 좋아해!', '어떤 꽃이 어디 있었는지 잘 기억해 둬.', '꽃을 다 깨우면 꽃밭이 더 넓어져.'];

export function makeGarden(U) {
  const { c } = U, { hero, sfx, burst, hint, icon } = c, _o = new THREE.Object3D();
  let X = 0, Z = 0, HX = 0, HZ = 0, ready = false, shown = true, F = [], solid = [], stems = null, bees = null, B = [], tag = null, lv = 1, n = 0, pend = [], shut = 0, tries = 0, pairs = 0, won = 0, drawn = '', told = 0, G = {};
  const level = () => min(TOP, (U.sv().bee || 0) + 1), /* 놀이하는 동안에는 장소 이름표가 꽃을 가리지 않게 한다 */ busy = () => tries > 0 || pend.length > 0;
  const spots = l => { const [nb, nf] = ROWS[l], L = []; for (let i = 0; i < nb; i++) { const a = (i - (nb - 1) / 2) * SB; L.push([X + sin(a) * RB, Z - cos(a) * RB, HB]); } for (let i = 0; i < nf; i++) { const a = (i - (nf - 1) / 2) * SF; L.push([X + sin(a) * RF, Z - cos(a) * RF, HF]); } return L; };
  const face = (q, k) => { q.m.geometry = k ? G['b_' + q.kind] : G.b_bud; q.m.rotation.x = k ? -.32 : 0; q.s = k ? HS : BS; q.m.scale.setScalar(q.s); };
  /* 꽃을 새로 심는다: 단계에 맞는 수만큼, 짝을 지어 아무 자리에나 */
  function deal() {
    lv = level(); const P = spots(lv); n = P.length; const kinds = [...KINDS].sort(() => random() - .5).slice(0, n / 2), bag = [...kinds, ...kinds].sort(() => random() - .5);
    pend = []; shut = 0; tries = 0; pairs = 0; won = 0; drawn = '';
    for (let i = 0; i < MAXN; i++) {
      const q = F[i], s = solid[i]; if (i < n) { [q.x, q.z, q.h] = P[i]; q.kind = bag[i]; q.st = 0; q.pop = .7; q.hop = 0; q.m.position.set(q.x, q.h, q.z); q.m.visible = shown; face(q, 0); s.x = q.x; s.z = q.z; s.r = .22; _o.position.set(q.x, 0, q.z); _o.rotation.set(0, i * 2.4, 0); _o.scale.set(1, q.h, 1); }
      else { q.st = -1; q.m.visible = false; s.x = X; s.z = Z - 400; s.r = 0; _o.position.set(X, -9, Z); _o.scale.setScalar(0); }
      _o.updateMatrix(); stems.setMatrixAt(i, _o.matrix);
    }
    stems.instanceMatrix.needsUpdate = true;
  }
  function wake(i) {
    const q = F[i]; if (!q || q.st !== 0 || won > 0) return false; if (pend.length === 2) close();
    q.st = 1; q.pop = 1; face(q, 1); sfx.note(TONE[q.kind], .45); burst(q.x, q.h + .6, q.z, 5, 'flower', [TINT[q.kind], '#ffffff'], 2.2, .13); pend.push(i);
    if (!told && !(U.sv().bee > 0)) { told = 1; hint('같은 꽃 두 송이를 찾아 깨워 봐요!', 4); }
    if (pend.length < 2) return true; tries++; const a = F[pend[0]];
    if (a.kind === q.kind) { a.st = q.st = 2; a.hop = q.hop = .6; pairs++; pend = []; sfx.friend(2); burst(q.x, q.h + .7, q.z, 6, 'heart', ['#ff8fb8', '#ffd24a'], 2.4, .14); burst(a.x, a.h + .7, a.z, 6, 'heart', ['#ff8fb8', '#ffd24a'], 2.4, .14); if (pairs === n / 2) won = .01; }
    else shut = 1.05;
    return true;
  }
  function close() { for (const i of pend) { const q = F[i]; q.st = 0; q.pop = .5; face(q, 0); } if (pend.length) sfx.soft(60, .25); pend = []; shut = 0; }
  function win() {
    const v = U.sv(), first = lv > (v.bee || 0), stars = 2 + pairs + (tries <= pairs + 2 ? 4 : tries <= pairs * 2 ? 2 : 0) + (first ? 10 : 0); if (first) v.bee = lv; c.addStars(stars); hero.cheer = 1.4; first ? sfx.win() : sfx.cheer();
    for (let i = 0; i < n; i++) F[i].hop = .6 + i * .07; burst(X, 2, Z - 3, 18, 'flower', Object.values(TINT), 4.5, .16);
    U.toast(c.thumb('d', 'w_hive'), first ? tr('꽃 짝 맞추기 {0}단계 성공!', lv) : tr('꽃 짝 맞추기'), tr('{0}번 만에 모두 찾았어요', tries), stars); c.save();
    const next = level(); if (first) U.after(next > lv ? tr('다음은 {0}단계! 꽃이 더 많아져요.', next) : '꽃 짝 맞추기를 끝까지 해냈어요! 언제든 다시 할 수 있어요.');
  }
  function explain() { sfx.pop(); hint(tr('꽃봉오리를 깨워 같은 꽃 두 송이를 찾아 봐요! ({0}단계)', lv), 5); for (let i = 0; i < n; i++) if (!F[i].st) F[i].hop = .4; }
  function start() {
    [X, Z] = c.at.bee; HX = X + 4.4; HZ = Z + 1.5; ready = false; shown = true; F = []; solid = []; B = []; pend = []; won = 0; told = 0; G = {};
    for (let i = 0; i < MAXN; i++) { const s = { x: X, z: Z - 400, r: 0 }; solid.push(s); c.hard.push(s); } c.hard.push({ x: HX, z: HZ, r: .78 });
    const hedge = HEDGE.map(([a, r, sc, k]) => [X + sin(a * PI / 180) * r, Z - cos(a * PI / 180) * r, sc, k]); for (const [x, z, sc] of hedge) c.hard.push({ x, z, r: .55 * sc });
    c.place({ id: 'w_bee', x: HX - 1.3, z: HZ + 1.2, r: 1.5, tx: HX, tz: HZ, h: 1.75, name: '꿀벌 집', label: '꽃 짝 맞추기', icon: 'flower', quiet: busy, run: explain });
    U.keeper('bee', 'bear', { h: 'straw', hc: 1, n: 'bell', nc: 0 }, X - 2.8, Z + 4.6, .55, SAY); U.sprout('bee', X + 2.2, Z + 3, busy);
    const make = (k, f) => U.job('bee', () => { G[k] = geoOf(k, f, 0); });
    make('b_stem', b => STEM(b, 1)); make('b_bud', BUD); for (const k of KINDS) make('b_' + k, BLOOM[k]); make('b_hive', HIVE); make('b_honey', HONEY); make('b_bee', BEE); HUE.forEach((q, i) => make('b_mound' + i, b => MOUND(b, ...q)));
    U.job('bee', () => {
      U.still([[G.b_hive, HX, HZ, -.45, 1], [G.b_honey, HX - 1, HZ + .5, .3, 1], [G.b_honey, HX - .55, HZ + .95, 1.4, .72], ...hedge.map(([x, z, sc, k], i) => [G['b_mound' + k], x, z, i * 1.7, sc])]);
      stems = new THREE.InstancedMesh(G.b_stem, MAT.food, MAXN); stems.castShadow = true; stems.frustumCulled = false; c.add(stems);
      for (let i = 0; i < MAXN; i++) { const m = U.put(G.b_bud, MAT.food); F.push({ m, x: 0, z: 0, h: 1, kind: '', st: -1, pop: 0, hop: 0, s: BS }); }
      bees = new THREE.InstancedMesh(G.b_bee, MAT.food, BEES); bees.frustumCulled = false; c.add(bees); for (let i = 0; i < BEES; i++) B.push({ x: HX, y: 1.3, z: HZ, tx: HX, ty: 1.4, tz: HZ, w: random() * 2, ph: random() * 6, a: 0 });
      tag = c.bubble(''); tag.className = 'tag wg'; deal(); ready = true;
    });
  }
  function step(dt, t, open) {
    if (!ready) return; const on = U.D.bee < 46; if (on !== shown) { shown = on; stems.visible = bees.visible = on; for (const q of F) q.m.visible = on && q.st >= 0; } if (!on) { if (pend.length) close(); tag.hidden = true; return; }
    if (shut > 0 && (shut -= dt) <= 0) close();
    if (won > 0) { const w0 = won; won += dt; if (w0 < .5 && won >= .5) win(); if (won > 6.2) deal(); }
    for (let i = 0; i < n; i++) { const q = F[i]; if (q.pop > 0 || q.hop > 0) { q.pop = max(0, q.pop - dt * 2.6); q.hop = max(0, q.hop - dt); const p = sin(q.pop * PI), h = q.hop > 0 && q.hop < .6 ? sin(q.hop / .6 * PI) : 0; q.m.scale.set(q.s * (1 + p * .22), q.s * (1 + p * .3), q.s * (1 + p * .22)); q.m.position.y = q.h + h * .22; q.m.rotation.z = sin(q.hop * 20) * q.hop * .12; } }
    /* 꿀벌: 벌집과 깨어난 꽃 사이를 오간다 */
    B.forEach((b, i) => {
      if ((b.w -= dt) < 0) { b.w = 1.6 + random() * 2.6; const L = F.filter(q => q.st > 0), q = L.length && random() < .75 ? L[random() * L.length | 0] : null; if (q) { b.tx = q.x + (random() - .5) * .5; b.ty = q.h + .75 + random() * .4; b.tz = q.z + .45; } else { b.tx = HX + (random() - .5) * .8; b.ty = 1.2 + random() * .7; b.tz = HZ + .5; } }
      const dx = b.tx - b.x, dy = b.ty - b.y, dz = b.tz - b.z, d = hypot(dx, dy, dz), v = min(d, 2.6 * dt); if (d > .02) { b.x += dx / d * v; b.y += dy / d * v; b.z += dz / d * v; if (d > .15) b.a = atan2(-dz, dx); }
      _o.position.set(b.x + sin(t * 5 + b.ph) * .07, b.y + sin(t * 7.3 + b.ph) * .05, b.z + cos(t * 4.1 + b.ph) * .07); _o.rotation.set(0, b.a, sin(t * 9 + b.ph) * .15); _o.scale.setScalar(1.9); _o.updateMatrix(); bees.setMatrixAt(i, _o.matrix);
    });
    bees.instanceMatrix.needsUpdate = true;
    const show = (tries > 0 || won > 0) && U.D.bee < 13; if (show) { const s = won > .5 ? 'w' : pairs + '|' + tries + '|' + n; if (s !== drawn) { drawn = s; tag.innerHTML = won > .5 ? `${icon('heart')}<span>${tr('모두 찾았어요!')}</span>` : icon('flower') + Array.from({ length: n / 2 }, (_, k) => `<i ${k < pairs ? 'class="on"' : ''}></i>`).join(''); } } U.tag(tag, X, 3.45, Z - RB, show);
  }
  /* 꽃봉오리 곁에 서면 「꽃 깨우기」 단추가 뜬다 (지나가다 저절로 깨지는 않는다) */
  function near() { if (!ready || won > 0 || U.D.bee > 12) return null; let b = -1, bd = 1.9; for (let i = 0; i < n; i++) { const q = F[i]; if (q.st) continue; const d = hypot(hero.x - q.x, hero.z - q.z); if (d < bd) { bd = d; b = i; } } return b < 0 ? null : { label: '꽃 깨우기', icon: 'flower', run: () => wake(b) }; }
  function tap(e) {
    if (!ready || U.D.bee > 13) return false; const { origin: o, direction: d } = c.ray(e); let b = -1, bk = 1e9;
    for (let i = 0; i < n; i++) { const q = F[i], x = q.x - o.x, y = q.h + .5 - o.y, z = q.z - o.z, k = x * d.x + y * d.y + z * d.z, e = hypot(x - d.x * k, y - d.y * k, z - d.z * k); if (e < .72 && e < bk) { bk = e; b = i; } }
    if (b < 0) return false; const q = F[b]; /* 멀리 있는 꽃을 누르면 달려가서 깨운다 */ if (q.st || won > 0) sfx.pop(); else if (hypot(hero.x - q.x, hero.z - q.z) < 2.6) wake(b); else { sfx.pop(); c.goTo(q.x, q.z + .95, () => wake(b)); } return true;
  }
  function stop() { ready = false; F = []; B = []; solid = []; pend = []; stems = bees = tag = null; }
  return { k: 'bee', start, step, stop, near, tap, wake, explain, get flowers() { return F.slice(0, n); }, get level() { return lv; }, get tries() { return tries; }, get pairs() { return pairs; }, get won() { return won; }, get ready() { return ready; } };
}
