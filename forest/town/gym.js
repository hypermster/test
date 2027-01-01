// 아침 체조: 그루터기 위의 선생님을 보고 박자에 맞춰 따라 한다. 외워서 하기, 청개구리처럼 반대로, 한 친구만 보고, 거꾸로, 쉿 멈추기
import { SCR } from '../size.js';
import { tr, has as josa } from '../lang.js';
import { rnd, clamp, pick, shuffle } from '../quest/kit.js';
import { block } from './art.js';
import { stepGeo, buntGeo } from './palart.js';
const { sin, cos, min, max, abs, PI, random, floor, sign } = Math, TAU = PI * 2, T17 = Math.tan(17 * PI / 180), ease = u => u * u * (3 - 2 * u);
export const MOVES = { up: ['만세', 79], down: ['쪼그려', 60], left: ['왼쪽', 67], right: ['오른쪽', 71], spin: ['빙글', 76], clap: ['짝짝', 74] };
const KEYS = Object.keys(MOVES), OPP = { up: 'down', down: 'up', left: 'right', right: 'left' }, ARROW = { u: 'up', d: 'down', l: 'left', r: 'right' };
/* 몸짓 그림 */
const man = (h, p) => `<circle cx="${h[0]}" cy="${h[1]}" r="5.6" fill="currentColor" stroke="none"/><path d="${p}"/>`, FIG = {
  up: man([24, 14], 'M24 20V31M24 23L12 9M24 23L36 9M24 31L17 43M24 31L31 43'), down: man([24, 17], 'M24 23V32M24 26L12 23M24 26L36 23M24 32L13 34L15 43M24 32L35 34L33 43'), left: man([14, 15], 'M18 20Q23 25 25 32M19 22Q26 12 13 5M20 24L30 27M25 32L18 43M25 32L33 43'),
  spin: man([24, 12], 'M24 18V30M24 21L13 19M24 21L35 19M24 30L22 40M24 30L28 39M7 31C7 41 41 41 41 31M41 31l-5 3M41 31l3 5'), clap: man([24, 13], 'M24 19V31M24 22L14 25L22 27M24 22L34 25L26 27M24 31L17 43M24 31L31 43M12 14l-4-3M36 14l4-3M9 21H4M39 21h5'), shh: man([24, 13], 'M24 19V31M24 22L16 27M24 22L31 21L26 15M24 31L18 43M24 31L30 43'), q: '<path d="M16 16c0-11 17-11 17 0 0 8-9 7-9 15"/><circle cx="24" cy="40" r="3.4" fill="currentColor" stroke="none"/>',
};
FIG.right = `<g transform="translate(48 0) scale(-1 1)">${FIG.left}</g>`;
const fig = k => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round">${FIG[k]}</svg>`;
const SAY = { plain: '잘 보고 그대로 따라 해!', hide: '이번엔 그림이 숨어! 순서를 외워 봐!', shh: '「쉿」이 나오면 꼼짝하지 마!', opp: '청개구리 체조! 위는 아래로, 왼쪽은 오른쪽으로!', back: '이번엔 순서를 거꾸로!', who: '{0}만 보고 따라 해!', long: '마지막! 여섯 동작을 이어서!' };
const PLAN = [['plain', 'plain', 'shh', 'hide', 'long'], ['plain', 'shh', 'hide', 'opp', 'long'], ['shh', 'who', 'hide', 'opp', 'long'], null];
const LINES = ['하나, 둘! 하나, 둘!', '아침 공기가 참 상쾌해!', '기지개를 쭉 켜 봐!', '체조를 하면 밥맛이 좋아져!', '흔들흔들, 쭉쭉!', '오늘은 무슨 재미난 일이 있을까?'];

export function makeGym(c, P) {
  const { hero, sfx, burst, icon, jump, turn, input } = c; let F = [0, 0], T = 0, on = false, crew = [], st = '', t = 0, beat = .62, at = 0, plan = [], seq = [], alt = [], ans = [], hits = [], kind = '', star = null, box = null, lv = 0, sum = [0, 0, 0], me = null, sub = -1, hold = {}, bar = 0, lean = 0, combo = 0;
  const lead0 = () => crew[0];
  function build(g, spot) { F = spot; g.add(block([[stepGeo(), F[0] - 1.05, F[1] - .75], [buntGeo(), F[0], F[1] - 3.5]], .1)); for (const [x, z, r] of [[-1.05, -.75, .8], [-3.5, -3.5, .3], [3.5, -3.5, .3]]) P.solid({ x: F[0] + x, z: F[1] + z, r }); }
  const seats = () => [[-1.05, -.75, .43], [.25, -2.45, 0], [2, -2.05, 0], [-2.15, -2.45, 0]].map(([x, z, y]) => ({ x: F[0] + x, z: F[1] + z, y, a: 0 }));
  /* 몸짓 하나를 동물의 몸으로. f 는 한 박자 안의 자리(0..1) */
  function act(a, k, f, y0 = 0) { const e = f < 0 || f > 1 ? 0 : sin(PI * min(1, f * 1.12)) ** .7; a.moving = false; a.y = y0; a.roll = 0; a.sy = 1; a.tilt = 0; if (k === 'up') { a.y = y0 + e * .5; a.sy = 1 + .1 * e; } else if (k === 'down') a.sy = 1 - .3 * e; else if (k === 'left') a.roll = .4 * e; else if (k === 'right') a.roll = -.4 * e; else if (k === 'clap') { a.sy = 1 - .1 * abs(sin(f * TAU)); a.tilt = .1 * e; } else if (k === 'shh') a.sy = 1; a.spin = k === 'spin' ? ease(clamp(f * 1.15, 0, 1)) * TAU : 0; }
  function idle(a, i, dt) { const n = floor(T / 1.15), k = KEYS[(n * 7 + (n >> 2)) % 6], q = P.seats[i]; act(a, n % 4 === 3 ? 'shh' : k, T / 1.15 % 1 - i * .04, q.y); a.a = a.spin; if (n !== bar && !i) { bar = n; } }

  /* ---------- 놀이 ---------- */
  const word = k => tr(MOVES[k][0]);
  function begin(L) {
    on = true; crew = L; lv = min(3, P.my().n.gym || 0); at = -1; sum = [0, 0, 0]; me = null; combo = 0; plan = PLAN[lv] || [...shuffle(['hide', 'opp', 'who', 'back', 'shh']).slice(0, 4), 'long']; hero.x = F[0] + 1.05; hero.z = F[1] + .25; hero.a = 0; c.hush(true); /* 앞을 가리는 조형물은 잠깐 비켜 둔다 */ for (const m of c.south) m.visible = false;
    box = P.ui('gym', `<div class="gbar"></div><div class="gpad">${KEYS.map(k => `<button class="g_${k}" data-g="${k}" aria-label="${word(k)}">${fig(k)}</button>`).join('')}</div>`); box.querySelector('.gpad').addEventListener('pointerdown', e => { const b = e.target.closest('[data-g]'); if (b) { e.preventDefault(); hit(b.dataset.g); } }); next();
  }
  function next() {
    at++; if (at >= plan.length) return finale(); kind = plan[at]; const n = kind === 'long' ? 6 : 4, M = kind === 'opp' ? Object.keys(OPP) : !lv && !at ? ['up', 'down', 'clap'] : KEYS; seq = []; while (seq.length < n) { const k = pick(M); if (k !== seq.at(-1)) seq.push(k); } if (kind === 'shh') { const i = 1 + floor(random() * 2); seq[i] = 'shh'; if (lv > 1) seq[3] = 'shh'; }
    star = kind === 'who' ? crew[1 + floor(random() * (crew.length - 1))] : lead0(); alt = kind === 'who' ? seq.map(k => pick(KEYS.filter(q => q !== k))) : seq; ans = kind === 'opp' ? seq.map(k => OPP[k]) : kind === 'back' ? seq.slice().reverse() : seq.slice(); hits = []; sub = -1; beat = [.66, .62, .58, .55][lv] - at * .012; st = 'tell'; t = 0;
    const s = kind === 'who' ? tr(SAY.who, c.nameOf(star.kind)) : tr(SAY[kind]); P.note(`<b>${s}</b>`, 'gsay'); P.say(kind === 'who' ? star : lead0(), kind === 'who' ? tr('나야, 나! 나를 봐!') : tr('자, 준비!'), 2); jump(star); sfx.friend(at + 1); slots();
  }
  const secret = () => kind === 'hide' || kind === 'who' || kind === 'back' && lv > 2;
  function slots() { box.querySelector('.gbar').innerHTML = seq.map((_, i) => `<i data-i="${i}"></i>`).join(''); }
  function slot(i, k, cls = '') { const e = box?.querySelector(`.gbar [data-i="${i}"]`); if (e) { e.innerHTML = k ? fig(k) : ''; e.className = (k ? 'g_' + k : '') + ' ' + cls; } }
  function hit(k) {
    if (!on) return; me = { k, t: 0 }; if (k === 'spin') sfx.throw(); else if (k === 'clap') sfx.click(); if (st !== 'go') { sfx.soft(MOVES[k][1], .12); return; }
    const u = t / beat, i = clamp(floor(u + .5), 0, seq.length - 1); if (u < -.5 || hits[i]) { sfx.soft(MOVES[k][1], .12); return; } const off = abs(u - i) * beat, ok = ans[i] === k; hits[i] = ok ? off < .17 ? 3 : 2 : 1; mark(i);
  }
  /* 한 박자의 결과를 보여 준다: 3 딱 맞음, 2 맞음, 1 틀림 */
  function mark(i) {
    const v = hits[i], k = ans[i]; slot(i, k, v > 1 ? 'ok' : 'no'); if (v > 1) { sum[0]++; if (v > 2) sum[1]++; combo++; sfx.note(MOVES[k]?.[1] || 84, .18); burst(hero.x, 1.9, hero.z + .3, v > 2 ? 8 : 4, v > 2 ? 'star' : 'heart', v > 2 ? ['#ffd24a', '#fff0a0', '#ffb14a'] : ['#ff8fb5', '#ffc3d6'], 3, .17); if (combo && combo % 4 === 0) { sfx.cheer(); for (const a of crew) burst(a.x, 1.7, a.z, 2, 'heart', undefined, 2, .16); } } else { combo = 0; sfx.boing(); lean = .5; const a = pick(crew.slice(1)); P.say(a, tr(pick(['히히, 헷갈렸어?', '괜찮아, 다시!', '앗, 그거 말고!'])), 1.3); }
  }
  function tickBeat(n, show) { sfx.soft([48, 55, 52, 55][n & 3], .1); if (show) sfx.soft([64, 67, 72, 67][n & 3], .06); }
  function finale() { st = 'end'; t = 0; sfx.win(); P.note(''); box.querySelector('.gpad').hidden = true; box.querySelector('.gbar').hidden = true; hero.cheer = 9; burst(F[0], 2.6, F[1], 30, 'star', undefined, 5, .2); }
  function step(dt) {
    t += dt; hero.x = F[0] + 1.05; hero.z = F[1] + .25; lean = max(0, lean - dt * 1.6); if (me && (me.t += dt) > .62) me = null; hero.a = me?.k === 'spin' ? ease(clamp(me.t / .56, 0, 1)) * TAU : 0;
    /* 자판의 화살표로도 할 수 있다 */ const X = input.x, Y = input.y, K = { u: Y < -.5, d: Y > .5, l: X < -.5, r: X > .5 }; for (const k in K) { if (K[k] && !hold[k] && !SCR.stick) hit(ARROW[k]); hold[k] = K[k]; }
    const n = seq.length, y = i => P.seats[i].y; let u = -1;
    if (st === 'tell') { crew.forEach((a, i) => { act(a, 'clap', (T * 1.6) % 1, y(i)); a.a = 0; }); if (t > (at ? 1.9 : 2.3)) { st = 'show'; t = -beat * .6; P.note(''); sub = -1; } }
    else if (st === 'show' || st === 'go') {
      u = t / beat; const i = floor(u); if (i > sub && i < n) { sub = i; tickBeat(i, 1); if (i >= 0) { if (st === 'show') { if (seq[i] !== 'shh') sfx.note(MOVES[seq[i]][1], .22); else sfx.puff(); slot(i, kind === 'who' ? 'q' : seq[i], 'pop'); } else box.querySelectorAll('.gbar i').forEach((e, j) => e.classList.toggle('now', j === i)); } }
      crew.forEach((a, j) => { const f = u - i, L = st === 'go' ? ans : a === star ? seq : kind === 'who' ? alt : null; if (!L || i < 0 || i >= n) { act(a, 'shh', 0, y(j)); if (!L) a.sy = 1 + .02 * sin(u * TAU); } else act(a, L[i], f, y(j)); a.a = a.spin; if (st === 'show' && a !== star && kind !== 'who') turn(a, a === star ? 0 : Math.atan2(star.x - a.x, star.z - a.z + 1.6) * .6, 1); });
      if (st === 'go') { for (let j = 0; j < n; j++) if (!hits[j] && u > j + .52) { const q = ans[j] === 'shh'; hits[j] = q ? 3 : 1; mark(j); } }
      if (u > n + (st === 'go' ? .6 : 0)) { if (st === 'show') { st = 'cue'; t = 0; sub = -1; } else { st = 'rate'; t = 0; } }
    } else if (st === 'cue') { crew.forEach((a, j) => { act(a, 'shh', 0, y(j)); a.a = 0; }); if (sub < 0) { sub = 0; if (secret()) seq.forEach((_, i) => slot(i, 'q')); P.note(`<b>${tr(kind === 'opp' ? '반대로!' : kind === 'back' ? '거꾸로!' : '이제 같이!')}</b>`, 'gsay go'); sfx.coin(); tickBeat(0, 1); } if (t > beat && sub < 1) { sub = 1; tickBeat(2, 1); } if (t > beat * 2) { st = 'go'; t = 0; sub = -1; P.note(''); } if (t > beat * 1.55 && t - dt <= beat * 1.55) { /* 첫 박자보다 살짝 먼저 눌러도 된다 */ st = 'go'; t = -beat * .45; sub = -1; P.note(''); } }
    else if (st === 'rate') { if (t < dt * 1.5) { const g = hits.filter(v => v > 1).length; sum[2] += n; if (g === n) { sfx.cheer(); hero.cheer = 1; P.note(`<b>${tr(hits.every(v => v > 2) ? '딱딱 맞았어!' : '완벽해!')}</b>`, 'gsay go'); crew.forEach(jump); } else P.note(`<b>${g}/${n}</b>`, 'gsay'); } crew.forEach((a, j) => { act(a, 'shh', 0, y(j)); a.a = 0; }); if (t > 1.5) next(); }
    else if (st === 'end') { crew.forEach((a, j) => { act(a, pick2(j), (t * 1.5 + j * .1) % 1, y(j)); a.a = a.spin; }); if (t > 2.4 && on) { on = false; hero.cheer = 0; const r = sum[0] / max(1, sum[2]), n3 = r > .86 ? 3 : r > .55 ? 2 : 1; c.hush(false); P.done({ n3, gain: Object.fromEntries(crew.slice(0, 3).map(a => [a.kind, n3])), title: tr(n3 > 2 ? '체조 선생님 해도 되겠어요!' : '몸이 가벼워졌어요!'), sub: tr('{0}번 가운데 {1}번 맞았어요. 딱 맞은 박자 {2}번!', sum[2], sum[0], sum[1]) }); } }
  }
  const pick2 = j => ['up', 'left', 'right', 'up'][(floor(t * 1.5) + j) % 4];
  function view(l, e, tall, asp) { const w = tall ? 2.55 : 3.5, D = max(tall ? 10 : 9.2, w / (T17 * asp)), up = .24, y = tall ? .95 : 1.2, z = F[1] - .8; l.set(F[0], y, z); e.set(F[0], y + sin(up) * D, z + cos(up) * D); return true; }
  return {
    key: 'gym', name: '아침 체조', label: '같이 체조하기', icon: 'star', call: '모험 광장에서 아침 체조를 해요!', lines: LINES, spot: () => [c.at.plaza[0], c.at.plaza[1] - .5], build, seats, idle, begin, step, view, tick(dt, t0) { T = t0; },
    pose(m) {
      if (!on && st !== 'end') return; const b = m.b, k = me?.k, f = me ? me.t / .6 : 0, e = me ? sin(PI * clamp(f * 1.05, 0, 1)) ** .6 : 0, R = (j, x, y, z) => { const r = b[j]?.rotation; if (r) r.set(r.x + (x - r.x) * e, r.y + (y - r.y) * e, r.z + (z - r.z) * e); }; hero.y = 0; if (st === 'end') return;
      if (k === 'up') { hero.y = .42 * e; R('armL', -.2, 0, 2.5); R('armR', -.2, 0, -2.5); R('legL', -.2, 0, .25); R('legR', -.2, 0, -.25); } else if (k === 'down') { hero.y = -.2 * e; R('legL', -1.02, 0, .3); R('legR', -1.02, 0, -.3); R('armL', -1.2, 0, .3); R('armR', -1.2, 0, -.3); R('head', -.1, 0, 0); } else if (k === 'left' || k === 'right') { const s = k === 'left' ? 1 : -1; R('body', 0, 0, .16 * s); R('chest', 0, 0, .26 * s); R('head', 0, 0, .1 * s); R(s > 0 ? 'armL' : 'armR', -.2, 0, 2.75 * s); R(s > 0 ? 'armR' : 'armL', .1, 0, -.75 * s); } else if (k === 'spin') { R('armL', 0, 0, 1.35); R('armR', 0, 0, -1.35); } else if (k === 'clap') { const q = .34 * cos(f * TAU * 2); R('armL', -1.35, 0, q); R('armR', -1.35, 0, -q); }
      if (lean > 0) { b.head.rotation.z += sin(T * 18) * .12 * lean * 2; }
    },
    end() { if (on) c.hush(false); for (const m of c.south) m.visible = true; on = false; st = ''; box = null; me = null; for (const a of crew) a.spin = 0; hero.y = 0; hero.cheer = 0; }, get st() { return st; }, get ans() { return ans; }, get t() { return t; }, get beat() { return beat; }, get kind() { return kind; }, get hits() { return hits; }, hit, get sum() { return sum; },
  };
}
