// 선물 극장: 날마다 친구 셋이 춤을 춘다. 무대를 톡톡 눌러 응원하면 선물이 커진다. 하루 세 번까지 선물이 있다
// 광고가 이어져 있고 어른이 부모님 방에서 켜 두었을 때만, 막이 오르기 전에 한 편 나온다
import * as THREE from '../vendor/three.module.min.js';
import { MAT, ANIMALS } from '../models.js';
import { tr } from '../lang.js';
import { dayNo } from '../daily.js';
import { ride as sitting } from '../quest/kit.js';
import { music } from '../sound.js';
import { layered } from './art.js';
import { stageGeo, drapeGeo, seatGeo } from '../style/stand.js';
import { adReady, showAd } from '../style/pay.js';
const { sin, cos, min, max, abs, PI } = Math, TAU = PI * 2, LONG = 17, MAX = 3, FULL = 24;
const TUNES = ['cancan', 'susan', 'bounce', 'turk', 'rag', 'candy', 'tell', 'jingle', 'beach', 'joy'], COL = ['#ff6f91', '#ffd24a', '#6fc3f0', '#9be0a8', '#c39bea'];
export function makeStage(c) {
  const { S, $, hero, sfx, burst, hint, modal, icon, jump, addAnimal, drawAnimal } = c; let X = 0, Z = 0, st = 'off', t = 0, open = 0, L = [], drapes = [], heart = 0, gave = 0, camK = 0, beat = 0, own = [], seats = [], hold = null;
  const seen = () => { const d = dayNo(); if (S.show?.d !== d) S.show = { d, n: 0 }; return S.show; };
  function start() {
    [X, Z] = c.at.stage; st = 'off'; open = 0; L = []; own = []; const g = stageGeo(), m = layered(new THREE.Mesh(g, MAT.soft), .12); own.push(g); m.castShadow = m.receiveShadow = true; m.position.set(X, 0, Z); c.add(m);
    drapes = [1, -1].map(s => { const q = drapeGeo(s), d = new THREE.Mesh(q, MAT.soft); own.push(q); d.position.set(X + s * 2.62, 0, Z + .2); d.castShadow = true; c.add(d); return d; }); hold = null; seats = ['#ff9fc0', '#ffd98a', '#a9d8f5', '#b9e6b0'].map(col => { const q = seatGeo(col), d = new THREE.Mesh(q, MAT.soft); own.push(q); d.castShadow = d.receiveShadow = true; c.add(d); return d; }); cush(3);
    for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) c.hard.push({ x: X + x, z: Z + .1, r: 1.55 }); c.place({ id: 'stage', x: X, z: Z + 4.3, r: 2.3, y: 2.5, tx: X, tz: Z, h: 3.6, name: '선물 극장', label: '무대로', icon: 'note', run: () => c.gig ? c.gig.menu() : go() });
  }
  /* 방석 놓기: 앉을 손님 수만큼 나란히. 놓인 자리 [x, z] 를 돌려준다 */
  function cush(n, far = 0) { return seats.map((d, i) => { const x = (i - (n - 1) / 2) * 1.35, z = Z + 4.1 + far - (abs(x) > .7 ? .25 : 0); d.visible = i < n; d.position.set(X + x, 0, z); return [X + x, z]; }).slice(0, n); }
  const stageOn = v => { document.body.classList.toggle('inshow', v); for (const m of c.front) m.visible = !v; };   /* 앞을 가리는 놀이기구는 공연 동안 비켜 둔다 */
  async function go() {
    if (st !== 'off') return; c.stopWalk(); sfx.pop(); const W = c.world(); st = 'wait'; stageOn(true); t = 0; heart = 0; gave = 0; camK = 0; hero.x = X; hero.z = Z + 4.1; hero.a = PI; hero.sp = 0; hint(seen().n < MAX ? tr('막이 곧 올라가요! 무대를 톡톡 눌러 응원해 주세요.') : tr('오늘 선물은 다 받았어요. 공연은 또 볼 수 있어요!'), 3.4);
    let x = Math.imul(dayNo() * 7 + S.show.n + (Math.random() * 90 | 0), 0x9e3779b1) >>> 0; const r = n => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; }, all = Object.keys(ANIMALS), kinds = []; while (kinds.length < 3) { const k = all[r(all.length)]; if (!kinds.includes(k)) kinds.push(k); }
    if (S.adult.ads && adReady()) { music(-1); await showAd(); } if (c.world() !== W || st !== 'wait') return; await c.need(kinds); if (c.world() !== W || st !== 'wait') return;
    L = kinds.map((k, i) => { const a = addAnimal(k, X + (i - 1) * 1.45, Z - .55, { look: { h: ['party', 'beret', 'straw'][r(3)], hc: r(4), n: r(2) ? 'tie' : 'scarf', nc: r(4) } }); a.y = .45; a.a = 0; a.i = i; a.boost = 0; return a; }); music(TUNES[r(TUNES.length)], true); st = 'open'; t = 0; sfx.friend(5); $('clap').hidden = false;
  }
  function away() { for (const a of L) { c.world().remove(a.m); c.free(a.m); } L = []; st = 'off'; $('clap').hidden = true; stageOn(false); c.tune(); hero.z = Z + 5; hero.a = 0; hero.y = 0; }
  function prize() { const q = seen(); if (q.n >= MAX) { hint(tr('짝짝짝! 멋진 공연이었어요!'), 3); return away(); } q.n++; const n = 8 + Math.round(min(FULL, heart) / FULL * 12), left = MAX - q.n; c.addStars(n); c.did('show'); c.save(); sfx.win(); burst(hero.x, 2, hero.z, 26, 'star', undefined, 5); const k = L[0].kind; modal(`<h2>${tr('응원 고마워요!')}</h2><img alt="" src="${c.thumb('a', k)}"><p>${heart >= FULL ? tr('응원이 정말 최고였어요! 선물도 가장 커요!') : tr('응원을 많이 할수록 선물이 커져요.')}</p><p class="pay">${icon('star', 'star')}+${n}</p><p class="sit2">${left ? tr('오늘 선물 공연이 {0}번 더 있어요.', left) : tr('오늘 선물은 다 받았어요. 내일 또 만나요!')}</p><div class="row"><button class="btn soft" data-k="x">${tr('좋아요')}</button>${left ? `<button class="btn" data-k="more">${tr('한 번 더 보기')}</button>` : ''}</div>`, q => { away(); if (q === 'more') { hero.z = Z + 4.1; go(); } }); }
  // 춤: 넷까지 세면 다른 몸짓으로 바뀐다
  function dance(a, dt, T) {
    const b = t * 2.1, bar = Math.floor(b / 4), k = b % 1, up = sin(k * PI), i = a.i - 1, mv = (bar + (bar > 5 ? a.i : 0)) % 5; a.boost = max(0, a.boost - dt); let x = i * 1.45, z = .55, y = up * .22, ang = 0, lean = 0; if (mv === 0) { x += sin(b * PI / 2) * .35; lean = sin(b * PI / 2) * .16; } else if (mv === 1) ang = b / 4 * TAU; else if (mv === 2) { const w = b / 4 * TAU + a.i * TAU / 3; x = sin(w) * 1.5; z = .35 + cos(w) * .72; ang = w + PI / 2; } else if (mv === 3) { y = max(0, sin((b + a.i * .5) * PI)) * .62; lean = sin(b * PI) * .1; } else { z = .55 + sin(b * PI / 2) * .45; ang = sin(b * PI) * .5; }
    if (a.boost > 0) { y += sin((1 - a.boost / .7) * PI) * .7; ang += (1 - a.boost / .7) * TAU; } const e = min(1, dt * 8); a.x += (X + x - a.x) * e; a.z += (Z + z - a.z) * e; a.y = .45 + y; a.a = ang; a.tilt = lean;
  }
  function step(dt, T) {
    const want = hold ?? (st === 'open' || st === 'dance' || st === 'bow' ? 1 : 0); if (abs(open - want) > .002 || want) { open += (want - open) * min(1, dt * 2.6); const k = 1 - open * .8; drapes.forEach(d => { d.scale.x = k; }); } if (st === 'off') return; t += dt; camK = min(1, camK + dt * .9); hero.sp = 0; hero.x = X; hero.z = Z + 4.1; hero.a = PI; hero.y = .3 - .2;
    for (const a of L) { if (st === 'dance') dance(a, dt, T); else if (st === 'bow') { a.a += (0 - a.a) * min(1, dt * 8); a.y += (.45 - a.y) * min(1, dt * 9); a.tilt = sin(min(1, t / 1.1) * PI) * .55; } else { a.z += (Z + .55 - a.z) * min(1, dt * 1.6); a.y = .45 + abs(sin(t * 7)) * .07; } a.moving = st === 'open'; drawAnimal(a, dt); }
    if (st === 'open' && t > 1.5) { st = 'dance'; t = 0; } else if (st === 'dance') { if ((beat -= dt) < 0) { beat = 1.4; burst(X + (Math.random() - .5) * 4, 3.4, Z + .6, 3, ['star', 'heart', 'flower'][Math.random() * 3 | 0], COL, 1.4, .15); } if (t > LONG) { st = 'bow'; t = 0; sfx.cheer(); hero.cheer = 2; for (const x of [-2, 0, 2]) burst(X + x, 2.6, Z + 1, 16, 'flower', COL, 4, .2); } } else if (st === 'bow' && t > 2.2 && !gave) { gave = 1; prize(); }
    $('clap').lastChild.firstChild.style.width = min(100, heart / FULL * 100) + '%';
  }
  // 무대를 누르면 꽃을 던져 응원한다
  function tap(e) {
    if (st === 'off') return false; if (st !== 'dance') return true; const q = e && c.ray(e), hit = q && L.map(a => { const o = q.origin, d = q.direction, p = [a.x - o.x, a.y + .7 - o.y, a.z - o.z], k = p[0] * d.x + p[1] * d.y + p[2] * d.z; return [Math.hypot(p[0] - d.x * k, p[1] - d.y * k, p[2] - d.z * k), a]; }).sort((a, b) => a[0] - b[0])[0], a = hit && hit[0] < 1 ? hit[1] : L[Math.random() * 3 | 0]; heart++; sfx.pop(); if (!a.boost && hit && hit[0] < 1) { a.boost = .7; heart++; sfx.friend(2); } burst(a.x, a.y + 1.1, a.z + .3, 5, ['heart', 'flower'][heart % 2], COL, 2.6, .18); if (heart === FULL || heart === FULL + 1) { heart = FULL + 2; sfx.cheer(); L.forEach(q => q.boost = .7); hint(tr('와! 응원 최고!'), 2); } return true;
  }
  return {
    start, step, tap, go, near: () => null, /* 숲속 밴드가 무대를 빌려 쓴다 */ cush, hide: v => { seats.forEach((d, i) => { if (v) { d.was ??= d.visible; d.visible = false; } else if (d.was !== undefined) { d.visible = d.was; d.was = undefined; } }); }, lend: v => { hold = v; stageOn(v !== null); }, get at() { return [X, Z]; }, get open() { return open; }, get busy() { return st !== 'off'; }, get st() { return st; }, get heart() { return heart; }, get cast() { return L; }, left: () => MAX - seen().n,
    pose(m) { if (st !== 'off') { sitting(m, .1); if (st === 'dance') { const w = sin(t * 13) * .25; m.b.armL?.rotation.set(-1.3, 0, .35 + w); m.b.armR?.rotation.set(-1.3, 0, -.35 - w); } } },
    stop() { if (st !== 'off') { hero.y = 0; hero.z = Z + 5; $('clap').hidden = true; stageOn(false); c.tune(); } st = 'off'; L = []; own.forEach(g => g.dispose()); own = []; },
    view(l, e, tall, asp) { if (st === 'off') return false; const k = camK * camK * (3 - 2 * camK), d = tall ? max(1, .62 / asp) : 1; l.set(X, 1.85, Z + .6); e.set(X + (1 - k) * 2.5, (tall ? 5.5 : 5.2) * d + (1 - k), Z + (tall ? 11.8 : 10.4) * d); return true; },
  };
}
