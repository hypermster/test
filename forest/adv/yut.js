// 데굴데굴 윷놀이: 친구들이 말이 되어 멍석 윷판을 달린다. 하늘로 던진 윷은 천천히 내려오고, 떠 있는 동안 톡 쳐서 뒤집을 수 있다.
// 규칙과 셈은 yutrule.js, 모양은 yutart.js, 여기는 손가락·카메라·놀이의 흐름.
import { SCR } from '../size.js';
import { THREE, SHAPES, MAT, mesh, rnd, pick, clamp, ease, mix, shout, tallNow, tr, fitter, RAIN, shuffle, wideOf } from './kit.js';
import { TEAM } from './duo.js';
import { HOME, DONE, LEVEL, NAME, fresh, home, won, groups, look, apply, count, best, wish } from './yutrule.js';
import { HALF, MAT_W, LEN, RAD, TOP, HI, at, yard, board, stick, rugs, marks } from './yutart.js';
const { sin, cos, PI, min, max, abs, hypot, floor, tan } = Math, TAU = PI * 2, HP = PI / 2, LZ = 8.95, DZ = LZ + 3.1;
const TIP = { flip: '윷이 떠 있을 때 톡! 치면 뒤집혀요. 꽃이 보이는 만큼 갈 수 있어요!', pick: '누가 갈까요? 달려갈 친구를 톡 눌러요!', cut: '모퉁이 큰 방석에 딱 멈추면 지름길로 갈 수 있어요!', up: '업었다! 이제 둘이 같이 달려요.', hit: '잡았다! 한 번 더 던져요!', safe: '꽃방석에서는 아무도 못 잡아요!', spring: '퐁퐁이를 밟으면 몇 칸 더 튀어 가요!', wind: '휘잉! 바람이 윷을 하나 뒤집었어요.', none: '꽃이 하나도 안 보이면 모! 다섯 칸을 가고 한 번 더 던져요.', back: '파란 꽃만 보이면 뒷도! 뒤로 한 칸 가요.' };
const CAST = [['bear', 'cat', 'duck'], ['fox', 'squirrel', 'hedgehog', 'cat'], ['penguin', 'seal', 'deer', 'fox']], MINE = ['rabbit', 'puppy', 'hamster'];
const HAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 21c-1.6-1.5-3.7-4.2-4.8-6.1-.7-1.2.8-2.4 1.9-1.4l1.9 1.8V5.4c0-1.9 2.7-1.9 2.7 0v5.2c.3-1.5 2.5-1.3 2.6.1.5-1.1 2.4-.8 2.4.6.7-.9 2.2-.5 2.2.8v3.6c0 2.2-1 3.9-2.2 5.3z" fill="#fff" stroke="#5b3f49" stroke-width="1.5" stroke-linejoin="round"/></svg>';
export default function start(c) {
  const L = c.lv - 1, O = LEVEL[L], two = c.two, h = c.hero, S = fresh(O), tall0 = tallNow(), A = yard(c, L), B = board(c, O), SG = tall0 ? 1 : -1; rugs(c, ['#ffa3b1', '#8cc8f5'], LZ, SG); const M = marks(c);
  const foe = two ? [two.kind, ...shuffle(['cat', 'fox', 'duck', 'squirrel', 'penguin', 'seal', 'deer'].filter(k => k !== two.kind))] : CAST[L], mine = MINE.map(k => k === foe[0] || foe.slice(1, 1 + O.n).includes(k) ? 'bear' : k);
  const cap = c.animal(foe[0], -4.1 * SG, DZ + .2); cap.a = .3; const fans = shuffle(['sheep', 'unicorn', 'turtle', 'hedgehog', 'deer'].filter(k => !foe.includes(k) && !mine.includes(k))).slice(0, 2).map((k, i) => { const a = c.animal(k, i ? 3.5 : -3.5, -7.35); a.a = 0; return a; });
  const rest = (t, i) => [(t ? -SG : SG) * (2.02 + i * 1.28), .11, LZ - .72], T = [0, 1].map(t => Array.from({ length: O.n }, (_, i) => { const [x, y, z] = rest(t, i), a = c.animal(t ? foe[i + 1] : mine[i], x, z); a.y = y; a.a = 0; return { a, t, i, x, y, z, k: 0, tw: null, s: 1 }; }));
  const Y = [0, 1, 2, 3].map(i => { const m = stick(c, O.back && !i); c.g.add(m); m.visible = false; return { m, f: true, th: 0, to: 0, pop: 0, i }; }), stars = {}; for (const n of S.stars) { const m = mesh(SHAPES.star, MAT.gold), [x, z] = at(n); m.position.set(x, 1, z); m.castShadow = true; c.g.add(m); stars[n] = m; }
  let ph = 'in', pt = 0, turn = 0, flips = 0, n = 0, opts = [], sel = null, mv = null, idle = 0, seen = {}, told = {}, ai = null, gust = 0, hang = 0, round = 0, wins = 0, focus = null, over = 0, first = !L && !c.best('yut')?.some(Boolean) && !two, sw = 0;
  const human = t => !t || !!two, bot = () => !!window.__bot, to = p => { ph = p; pt = 0; idle = 0; document.body.classList.toggle('ythang', p === 'up' || p === 'hang' || p === 'fall'); }, tip = (k, sec = 4.5) => { if (told[k]) return false; told[k] = 1; c.hint(tr(TIP[k]), sec); return true; };
  Object.assign(h, { x: 4.1 * SG, z: DZ + .2, a: 0 });
  /* ---------- 글자와 단추 ---------- */
  const el = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; c.ui.append(d); return d; }, FACE = O.back ? [-1, 1, 2, 3, 4, 5] : [1, 2, 3, 4, 5];
  const chips = el('ytc off', FACE.map(k => `<span data-n="${k}"><b>${k < 0 ? '-1' : k}</b><small>${tr(NAME[k]).trim()}</small></span>`).join('')), bar = el('ytb off', `<span class="ytf"></span><button class="btn sun"></button>`), [pill, btn] = bar.children, ghost = el('ytg', HAND); ghost.hidden = true;
  btn.addEventListener('click', () => { if (ph === 'wait') toss(); else if (ph === 'hang') drop(); });
  const label = () => { const w = ph === 'wait'; bar.classList.toggle('off', !(human(turn) && !bot() && (w || ph === 'hang'))); btn.textContent = w ? tr('던져요!') : tr('착!'); pill.hidden = w; pill.innerHTML = `${tr('톡')} ${[0, 1].map(k => `<i class="${k < flips ? 'on' : ''}">${HAND}</i>`).join('')}`; };
  const chip = v => { chips.classList.toggle('off', !v); if (v) for (const q of chips.children) q.className = +q.dataset.n === v ? 'on' : ''; };
  const who = t => two ? two.names[t] : t ? c.names[foe[0]].name : tr('나'), show = () => c.num([0, 1].map(t => `<span class="duo d${t}${t === turn && ph !== 'in' ? ' now' : ''}">${c.icon('house')}${home(S, t)}/${O.n}</span>`).join('<span class="vsep">:</span>'));
  if (two) document.body.classList.add('inyut2');
  const tags = M.map(() => { const d = c.tag(''); d.classList.add('ytt'); return d; }), names = two ? [0, 1].map(t => { const d = c.tag(''); d.classList.add('duo', 'd' + t); d.textContent = two.names[t]; return d; }) : [];
  /* 이름표가 화면 끝에서 잘리거나 위쪽 단추 뒤로 숨지 않게 안쪽으로 민다 */
  let pinK = '', pinY = 0; const pin = (d, x, y, z, show) => { c.put(d, x, y, z, show); if (d.hidden) return; const k = SCR.w + 'x' + SCR.h; if (k !== pinK) { pinK = k; const b = document.getElementById('bPause').getBoundingClientRect(); pinY = (b.width ? b.bottom : 58) + 42; } const p = c.project(x, y, z), w = wideOf(d) / 2 + 8; d.style.translate = `${(clamp(p[0], w, SCR.w - w) - p[0]).toFixed(1)}px ${max(0, pinY - p[1]).toFixed(1)}px`; };
  /* 상대 팀이 이기면 대장도 작은 동물이라, 뒤에 가리지 않게 한 줄로 선다 */ const mid = (O.n + 1) >> 1, slot = i => { const u = i - O.n / 2; return [u * (O.n > 2 ? 1.25 : 1.5), .8 - abs(u) * .4]; };
  const say = [0, 1].map(() => ({ d: c.tag(''), t: 0, q: null })); say.forEach(q => { q.d.hidden = true; }); const talk = (text, q, sec = 1.2) => { const s = say.reduce((a, b) => a.t < b.t ? a : b); s.d.textContent = text; s.t = sec; s.q = q; };
  /* ---------- 자리 ---------- */
  const band = () => { const H = SCR.h, W = SCR.w, sb = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--b')) || 0; if (tallNow()) { const b = H - 84 - sb, d = clamp(H * .27, 128, 250); return { x0: W * .5 - min(W * .46, 260), x1: W * .5 + min(W * .46, 260), y0: b - d, y1: b }; } const w = clamp(W * .36, 230, 430); return { x0: W - w - 14, x1: W - 14, y0: max(100, H * .3), y1: H - 74 }; };
  const fit = fitter(c), fit2 = fitter(c), side = () => tallNow() ? 0 : -HP, FRONT = [[-MAT_W / 2 + .4, 0, -MAT_W / 2], [MAT_W / 2 - .4, 0, -MAT_W / 2], [-HALF, 1.4, -HALF], [-HALF - .95, 0, HALF], [HALF + .95, 0, HALF], [-4.9, 0, DZ + 2.2], [4.9, 0, DZ + 2.2]], PTS = [[-MAT_W / 2, 0, -MAT_W / 2], [MAT_W / 2, 0, -MAT_W / 2], [-MAT_W / 2, 0, MAT_W / 2], [MAT_W / 2, 0, MAT_W / 2], [-HALF, 1.7, -HALF], [HALF, 1.7, -HALF], [HALF, 1.7, HALF]];
  const base = () => { const Z = band(), tall = tallNow(), p = document.getElementById('bPause').getBoundingClientRect(), up = (p.width ? p.bottom : 58) + 4; return fit('b', PTS, tall ? 1.02 : 1.0, tall ? [5, up + clamp(SCR.h - SCR.w * 1.75, 0, 64), SCR.w - 5, Z.y0 - 46] : [8, up - 8, Z.x0 - 10, SCR.h - 8], side()); }, wide = () => { const tall = tallNow(), p = document.getElementById('bPause').getBoundingClientRect(), up = (p.width ? p.bottom : 58) + 4; return fit2('w', FRONT, tall ? .86 : .9, tall ? [5, up, SCR.w - 5, SCR.h - 92] : [8, up - 8, SCR.w - 8, SCR.h - 12], side()); };
  const spot = (n, t, k = 0) => { const [x, z] = at(n), both = n !== DONE && S.safe.has(n) && S.T[1 - t].some(p => p.at === n); return [x + (both ? (t ? -.46 : .46) : 0), TOP + (O.spring[n] ? .18 : HI) + k * .95, z - k * .04]; };
  const pal = (t, i) => T[t][i], glide = (q, p, d, arc = 1, o = {}) => { q.tw = { a: [q.x, q.y, q.z], b: p, d, arc, t: 0, ...o }; };
  /* 같은 밭의 친구들을 차곡차곡 업힌 모습으로 */
  const settle = (t, n) => { let k = 0; S.T[t].forEach((p, i) => { if (p.at !== n) return; const q = pal(t, i); q.k = k; glide(q, spot(n, t, k), .22, .35); k++; }); };
  /* ---------- 흐름 ---------- */
  function call() { flips = human(turn) ? O.flip : O.foe; round++; to('call'); show(); shout(c, two || turn ? tr('{0} 차례!', who(turn)) : tr('내 차례!')); turn ? c.sfx.note(60, .14) : c.sfx.friend(2); c.jump(turn ? cap : pal(0, 0).a); }
  function wait() { to('wait'); label(); if (!turn && !two && L === 1 && round < 3) tip('spring'); if (!turn && !two && L === 2 && round < 3) tip('back'); }
  function toss() {
    to('up'); label(); opts = []; ai = null; gust = 0; const f = first && !told.flip ? [true, false, false, false] : Y.map(() => Math.random() < .5); if (first && !told.flip) flips = 2;
    Y.forEach((q, i) => { q.f = f[i]; q.th = q.to = f[i] ? 0 : PI; q.spin = rnd(2.2, 3.4) * (i % 2 ? 1 : -1); q.pop = 0; q.sway = rnd(TAU); q.m.visible = true; q.lx = (i - 1.5) * .74 + rnd(-.08, .08); q.lz = rnd(-.32, .32); q.la = rnd(-.22, .22) + (i - 1.5) * .07; });
    h.throwT = turn ? 0 : 1; if (turn) { c.jump(cap); if (two) c.sfx.friend(3); } else h.cheer = .6; c.sfx.throw(); c.sfx.whee?.(.5); if (O.wind && human(turn) && !two) gust = rnd(1.4, O.sec * .55);
  }
  const now = () => count(Y.map(q => q.f), O.back);
  /** 지금 윷이면 저마다 어디로 갈 수 있는지 */
  function plan() { n = now(); opts = groups(S, turn, n).map(g => look(S, turn, g, n)); chip(n); aim(opts); }
  function flip(i, free) { const q = Y[i]; q.f = !q.f; q.to += PI; q.pop = 1; if (!free) flips--; c.sfx.knock(1 + i * .15); c.sfx.soft([67, 71, 74, 79][i], .12); const p = q.m.position; c.burst(p.x, p.y, p.z, 5, 'star', ['#ffe27a', '#ffffff'], 1.6, .1); plan(); label(); idle = 0; if (n === 5) tip('none'); if (!flips && !free && !bot() && human(turn)) hang = min(hang, .85); }
  function drop() { if (ph !== 'hang') return; to('fall'); document.getElementById('msg').classList.add('off'); label(); aim([]); Y.forEach(q => { q.th = q.to = q.f ? 0 : PI; q.a = q.m.position.clone(); q.b = q.m.quaternion.clone(); q.hit = 0; }); }
  function landed() { to('show'); n = now(); chip(n); shout(c, tr(NAME[n]).trim() + '!'); n >= 4 ? (c.sfx.cheer(), c.burst(0, 1, DZ, 16, 'star', RAIN, 4, .2)) : c.sfx.friend(max(0, n)); if (n >= 4 && !turn) h.cheer = 1.2; }
  function choose() {
    opts = groups(S, turn, n).map(g => look(S, turn, g, n)); if (!opts.length) { c.hint(tr('뒤로 갈 친구가 없어요. 다음에 또 던져요!'), 3); c.sfx.no(); return next(null); }
    if (human(turn) && !bot()) { if (opts.length === 1) return go(opts[0]); to('pick'); aim(opts); if (!told.pick) tip('pick', 6); return; }
    const m = Math.random() < (human(turn) ? 1 : O.wise) ? best(S, turn, n).m : pick(opts); go(m);
  }
  function go(m) {
    aim([]); chip(0); Y.forEach(q => { q.away = 1; }); const t = turn, L0 = m.way.slice(0, m.way.length - m.up), hops = L0.map(k => ({ to: k, d: .3, arc: .62 })); if (m.up) hops.push({ to: m.at, d: .75, arc: 3.1, big: 1 });
    mv = { t, m, hops, k: -1, who: m.who.map(i => pal(t, i)) }; focus = { x: mv.who[0].x, z: mv.who[0].z }; to('go'); hop();
  }
  function hop() {
    const v = mv, b = v.hops[v.k]; if (b) { v.who.forEach((q, k) => { q.k = k; }); const [x, z] = at(b.to), st = stars[b.to]; c.sfx.bounce(); c.sfx.soft([60, 62, 64, 67, 69, 72, 74, 76][v.k % 8], .14); c.burst(x, .35, z, 3, 'puff', ['#fff6e6', '#ffe9c4'], 1, .13);
      if (st?.visible && human(v.t)) { st.visible = false; c.star(2); c.burst(x, 1, z, 10, 'star', ['#ffd25e', '#ffffff'], 3, .16); } const sp = B.spring[b.to]; if (sp && (v.k === v.hops.length - 1 || v.hops[v.k + 1].big)) { sp.t = 0; c.sfx.boing(); } }
    v.k++; const q = v.hops[v.k]; if (!q) return arrive(); v.who.forEach((p, k) => { const e = q.to === DONE ? [at(0)[0], TOP + HI + k * .95, at(0)[1]] : spot(q.to, v.t, k); glide(p, e, q.d, q.arc, { mv: k ? 0 : 1, spin: q.big ? 1 : 0 }); }); if (q.big) c.sfx.whee?.(.5);
  }
  function arrive() {
    const { t, m } = mv, mineT = human(t); let wt = .35; apply(S, t, m); mv = null;
    if (m.done) { m.who.forEach((i, k) => { const q = pal(t, i); q.k = 0; q.home = 1; c.after(.12 + k * .18, () => { glide(q, rest(t, i), .8, 3.2, { spin: 1 }); c.sfx.friend(4 + k); }); }); const [x, z] = at(0); c.burst(x, 1.2, z, 24, 'star', RAIN, 5, .2); t && !two ? c.sfx.ring() : c.sfx.win(); shout(c, tr('골인!')); if (mineT) { c.star(4 * m.who.length, true); if (!t) h.cheer = 1.6; } wt = 1.15; }
    if (m.join.length) { settle(t, m.at); talk(tr('어부바!'), pal(t, m.who[0])); c.sfx.pop(); const [x, z] = at(m.at); c.burst(x, 1.6, z, 12, 'heart', ['#ff6f91', '#ffb3c6'], 2.8, .17); shout(c, tr('업었다!')); if (!t && !two) tip('up'); wt = max(wt, .8); }
    if (m.hit.length) { const [x, z] = at(m.at); m.hit.forEach((i, k) => { const q = pal(1 - t, i); q.k = 0; c.after(k * .12, () => glide(q, rest(1 - t, i), 1.05, 4.6, { spin: 2 })); if (!k) talk(pick([tr('앗!'), tr('어어!')]), q, 1.1); }); c.sfx.boing(); c.sfx.squeak(); c.burst(x, 1, z, 14, 'star', ['#ffd25e', '#ffffff', TEAM[t]], 4, .18); shout(c, t && !two ? tr('앗, 잡혔다!') : tr('잡았다!')); c.pace?.(1); if (!t && !two) { tip('hit'); h.cheer = 1.2; flips = min(O.flip, flips + 1); } else if (human(t)) flips = min(O.flip, flips + 1); wt = max(wt, 1.25); fans.forEach(a => c.jump(a)); }
    if (!t && !two && [5, 10, 20].includes(m.at) && !m.done) { tip('cut'); c.sfx.twinkle(); } if (!t && !two && S.safe.has(m.at)) tip('safe'); show(); to('rest'); mvWait = wt; again = m.again;
  }
  let mvWait = 0, again = false;
  function next() { if (won(S, turn)) return finish(); if (again) { again = false; round++; Y.forEach(q => { q.away = 1; }); wait(); if (human(turn)) shout(c, tr('한 번 더!')); return; } turn = 1 - turn; call(); }
  /* 화면에서 볼 때 오른쪽 u, 앞쪽 v 자리 */
  const front = (u, v) => { const w = side(); return [u * cos(w) + v * sin(w), DZ - u * sin(w) + v * cos(w)]; };
  function finish() {
    to('end'); over = 1; show(); const w = turn, my = home(S, 0); aim([]); chip(0); T[w].forEach((q, i) => { const [x, z] = w ? front(...slot(i < mid ? i : i + 1)) : front((i - (O.n - 1) / 2) * 1.5, .7 - abs(i - (O.n - 1) / 2) * .3); glide(q, [x, .1, z], .9, 3, { spin: 1 }); }); T[1 - w].forEach((q, i) => { const tl = tallNow(), [x, z] = front(tl ? (w ? 1 : -1) * (1.7 - i * 1.25) : [2.75, 3.75, 4.7][i], tl ? 3.5 : [1.9, 1.5, .6][i]); glide(q, [x, 0, z], .9, 1.2); }); c.sfx.win(); c.song(w && !two ? 'home' : 'joy'); shout(c, two ? tr('{0} 승리!', who(w)) : w ? tr('아슬아슬했어요!') : tr('이겼다!')); if (!w) h.cheer = 3;
    c.after(2.7, () => two ? c.finish(1, '', [home(S, 0), home(S, 1)]) : c.finish(w ? my * 2 >= O.n ? 2 : 1 : 3, w ? tr('이번엔 {0} 팀이 먼저 도착했어요. 지름길과 업기를 써 봐요!', who(1)) : tr('친구들이 모두 도착했어요! 윷놀이 왕이에요.')));
  }
  /* ---------- 갈 곳 보여 주기 ---------- */
  function aim(L) {
    M.forEach((m, i) => { const o = human(turn) && !bot() ? L[i] : null; m.o = o; m.g.visible = m.dots.visible = !!o; if (!o) { tags[i].hidden = true; return; } const e = at(o.done ? 0 : o.at), top = o.done ? TOP + .3 : TOP + .27, D = o.way.slice(0, -1); m.g.position.set(e[0], top, e[1]); const big = o.done || o.at % 5 === 0 && o.at < 21 ? 1.16 : .92; m.big = big; const Q = new THREE.Object3D(); D.forEach((k, j) => { const [x, z] = at(k); Q.position.set(x + (i - 1) * .16, TOP + .31, z + (i - 1) * .16); Q.updateMatrix(); m.dots.setMatrixAt(j, Q.matrix); }); m.dots.count = D.length; m.dots.instanceMatrix.needsUpdate = true;
      const st = stars[o.at]?.visible, w = o.hit.length ? tr('잡기!') : o.done ? tr('골인!') : o.join.length ? tr('업기!') : o.up ? tr('퐁퐁!') : [5, 10, 20].includes(o.at) ? tr('지름길') : S.safe.has(o.at) ? tr('꽃방석') : ''; m.txt = w; tags[i].innerHTML = (st ? c.icon('star', 'on') : '') + (w ? `<span>${w}</span>` : ''); tags[i].style.setProperty('--c', m.col); tags[i].classList.toggle('hot', !!o.hit.length); });
  }
  const take = i => { const o = M[i]?.o; if (ph !== 'pick' || !o) return; c.sfx.pop(); c.jump(pal(turn, o.who[0]).a); go(o); };
  /* ---------- 윷가락 ---------- */
  const CQ = new THREE.Quaternion(), F = new THREE.Vector3(), R = new THREE.Vector3(), U = new THREE.Vector3(), P = new THREE.Vector3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), X1 = new THREE.Vector3(1, 0, 0), Y1 = new THREE.Vector3(0, 1, 0), Z1 = new THREE.Vector3(0, 0, 1), hold = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  /* 화면의 자리에 맞춰 카메라 앞에 띄운다 */
  function hover(q, T) {
    const k = c.cam, Z = band(), H = SCR.h, w = (Z.x1 - Z.x0) / 4, len = min(Z.y1 - Z.y0, w * 3.1), f = tan(k.fov * PI / 360), d = LEN * H / (2 * f * len); q.sx = Z.x0 + w * (q.i + .5) + sin(T * 1.1 + q.sway) * w * .05; q.sy = (Z.y0 + Z.y1) / 2 + sin(T * 1.7 + q.sway * 2) * 6 + (ph === 'hang' ? (1 - clamp(hang / O.sec, 0, 1)) * 10 : 0); q.w = w; q.len = len;
    k.updateMatrixWorld(); CQ.setFromRotationMatrix(k.matrixWorld); R.set(1, 0, 0).applyQuaternion(CQ); U.set(0, 1, 0).applyQuaternion(CQ); F.set(0, 0, -1).applyQuaternion(CQ); const x = (q.sx / SCR.w * 2 - 1) * f * d * k.aspect, face = -Math.atan2(x, d), y = (1 - q.sy / H * 2) * f * d; hold.p.setFromMatrixPosition(k.matrixWorld).addScaledVector(F, d).addScaledVector(R, x).addScaledVector(U, y);
    hold.q.copy(CQ).multiply(Q1.setFromAxisAngle(Z1, sin(T * 1.3 + q.sway) * .07 + (q.i - 1.5) * -.035)).multiply(Q1.setFromAxisAngle(Y1, q.th + face + sin(T * 2.1 + q.sway) * .16)); return hold;
  }
  const lie = q => { const w = side(); P.set(q.lx * cos(w) + q.lz * sin(w), .1 + (q.f ? RAD * .92 : .02), DZ - q.lx * sin(w) + q.lz * cos(w)); Q2.setFromAxisAngle(Y1, w + q.la).multiply(Q1.setFromAxisAngle(X1, -HP)).multiply(Q1.setFromAxisAngle(Y1, q.f ? 0 : PI)); };
  function sticks(dt, T) {
    for (const q of Y) { const m = q.m; if (!m.visible) continue; q.th = ease(q.th, q.to, 11, dt); q.pop = max(0, q.pop - dt * 3.4); const s = 1 + sin(q.pop * PI) * .16; m.scale.setScalar(s);
      if (ph === 'up') { const u = clamp((pt - q.i * .04) / .72, 0, 1), e = 1 - (1 - u) ** 2.4, a = turn ? cap : h, H = hover(q, T); P.set(a.x - (turn ? -.5 : .5), 1.5, a.z - .4); m.position.lerpVectors(P, H.p, e); m.position.y += sin(u * PI) * 1.6; m.quaternion.copy(H.q).multiply(Q1.setFromAxisAngle(X1, (1 - e) * q.spin * TAU)); m.scale.setScalar(.7 + .3 * e); }
      else if (ph === 'hang') { const H = hover(q, T); m.position.copy(H.p); m.quaternion.copy(H.q); }
      else if (ph === 'fall') { const u = clamp((pt - q.i * .05) / .5, 0, 1); lie(q); m.position.lerpVectors(q.a, P, u); m.position.y = mix(q.a.y, P.y, u * u); m.quaternion.copy(q.b).slerp(Q2, u).multiply(Q1.setFromAxisAngle(X1, (1 - u) * u * q.spin * 5)); if (u >= 1) { const v = pt - q.i * .05 - .5; if (!q.hit) { q.hit = 1; c.sfx.knock(.8 + q.i * .13); c.burst(P.x, .2, P.z, 3, 'puff', ['#fff6e6'], 1.2, .14); } m.position.y = P.y + abs(sin(min(1, v / .32) * PI)) * .55; } }
      else { lie(q); m.position.copy(P); m.quaternion.copy(Q2); if (q.away) { q.out = (q.out || 0) + dt * 3; m.scale.setScalar(max(.001, 1 - q.out)); if (q.out >= 1) { m.visible = false; q.away = q.out = 0; } } } }
  }
  /* ---------- 놀이 ---------- */
  document.body.classList.add('inyut'); show();
  const near = (x, y, L, r) => { let b = -1, bd = r; L.forEach(([u, v, ok], i) => { const d = hypot(u - x, v - y); if (ok && d < bd) { bd = d; b = i; } }); return b; }; let press = null;
  return {
    tall: 34, wide: 30, camK: 4, outro: .6, peek: () => ({ ph, turn, n, flips, home: [home(S, 0), home(S, 1)], at: S.T.map(L => L.map(p => p.at)), opts: opts.length, round, got: c.got() }), st: { S, Y, get opts() { return opts; }, get M() { return M; }, flip, drop, toss, take, set(f) { f(S, T); for (const t of [0, 1]) S.T[t].forEach((p, i) => { const q = T[t][i]; q.home = p.at === DONE; if (p.at === HOME || p.at === DONE) [q.x, q.y, q.z] = rest(t, i); else settle(t, p.at); }); show(); }, turn(t) { turn = t; call(); } },
    down(x, y) { press = { x, y }; if (ph === 'hang' && human(turn) && flips > 0) { const i = Y.findIndex(q => abs(q.sx - x) < q.w * .5 && abs(q.sy - y) < q.len * .56); if (i >= 0) { flip(i); return; } } if (ph === 'pick') { const V = M.flatMap(m => { const o = m.o; if (!o) return [[0, 0, 0], [0, 0, 0]]; const q = pal(turn, o.who[0]), a = c.project(q.x, q.y + .7, q.z), e = c.project(m.g.position.x, .3, m.g.position.z); return [[...a.slice(0, 2), 1], [...e.slice(0, 2), 1]]; }), i = near(x, y, V, 58); if (i >= 0) { press = null; take(i >> 1); } } },
    drag(x, y) { if (press && ph === 'wait' && human(turn) && press.y - y > 40) { press = null; toss(); } }, up() { if (press && ph === 'wait' && human(turn) && pt > .3) { const Z = band(); if (press.y > Z.y0 && (tallNow() || press.x > Z.x0)) toss(); } press = null; },
    key(k) { if (!human(turn)) return; if (k === 'Enter' || k === ' ' || k === 'Space') { if (ph === 'wait') toss(); else if (ph === 'hang') drop(); else return; return true; } const i = +String(k).replace(/\D/g, '') - 1; if (i >= 0 && i < 4) { if (ph === 'hang' && flips > 0) flip(i); else if (ph === 'pick') take(i); else return; return true; } },
    step(dt, T0) {
      pt += dt; idle += dt; sw += dt; for (const m of A.lamps) m.sw.rotation.z = sin(sw * 1.4 + m.position.x) * .07;
      for (const k in B.spring) { const q = B.spring[k]; q.t += dt; q.top.position.y = .2 - sin(min(1, q.t / .5) * PI * 3) * .14 * max(0, 1 - q.t * 1.6); }
      for (const k in stars) { const m = stars[k]; m.rotation.set(-.55, side() + sin(T0 * 1.9 + +k) * .7, 0, 'YXZ'); m.position.y = .82 + sin(T0 * 2.3 + +k) * .07; m.scale.setScalar(.38); }
      B.up.rotation.set(sin(sw * 1.3) * .05, 0, sin(sw * .9) * .08);
      /* 말 */
      for (const L of T) for (const q of L) { const w = q.tw, a = q.a; if (w) { w.t += dt; const u = min(1, w.t / w.d); q.x = mix(w.a[0], w.b[0], u); q.z = mix(w.a[2], w.b[2], u); q.y = mix(w.a[1], w.b[1], u) + sin(u * PI) * w.arc; if (ph !== 'end' && hypot(w.b[0] - w.a[0], w.b[2] - w.a[2]) > .3) c.turn(a, Math.atan2(w.b[0] - w.a[0], w.b[2] - w.a[2]), dt * 12); a.spin = w.spin ? (1 - u) * TAU * w.spin : 0; if (u >= 1) { q.tw = null; a.spin = 0; if (!w.mv) c.sfx.soft(55, .04); else hop(); } } if (!w || ph === 'end') c.turn(a, side(), dt * (ph === 'end' ? 9 : 4));
        const act = ph === 'pick' && q.t === turn && opts.some(o => o.who.includes(q.i)), joy = ph === 'end' && q.t === turn || q.home && ph === 'end'; if ((act && Math.random() < dt * 1.5 || joy && Math.random() < dt * 2.4) && !q.k && !(a.hop > 0)) c.jump(a); a.x = q.x; a.z = q.z; a.y = q.y; a.moving = !!w && !w.spin; a.sp = 0; const y0 = a.a; a.a += a.spin || 0; c.draw(a, dt); a.a = y0; q.s = ease(q.s, q.k ? .84 : 1, 6, dt); a.m.scale.multiplyScalar(q.s); }
      cap.moving = false; if (!cap.hop && Math.random() < dt * (turn && ph === 'wait' ? 1.4 : .1)) c.jump(cap); c.turn(cap, side() + (ph === 'end' ? 0 : .25), dt * 3); c.draw(cap, dt); for (const a of fans) { a.moving = false; c.turn(a, side(), dt * 3); if (!(a.hop > 0) && Math.random() < dt * (ph === 'end' ? 2 : .08)) c.jump(a); c.draw(a, dt); }
      h.sp = 0; if (ph === 'end') { const q = turn ? cap : h, [x, z] = turn ? front(...slot(mid)) : front(0, -.95), d = hypot(q.x - x, q.z - z); q.x = ease(q.x, x, 5, dt); q.z = ease(q.z, z, 5, dt); if (d > .25) { q.sp = 3; q.moving = true; } const l = turn ? h : cap, [u, v] = front((turn || !tallNow() ? 1 : -1) * (tallNow() ? 2.2 : 3.4), tallNow() ? -2 : -1.5); l.x = ease(l.x, u, 5, dt); l.z = ease(l.z, v, 5, dt); }
      c.turn(h, side() + (ph === 'end' || ph === 'call' ? 0 : ph === 'go' ? PI + .3 : -.25), dt * 5);
      /* 차례의 흐름 */
      if (ph === 'in') { if (pt > 1.9) call(); }
      else if (ph === 'call') { if (pt > (turn && !two ? .75 : .95)) wait(); }
      else if (ph === 'wait') { if (!human(turn) || bot()) { if (pt > .35) toss(); } else if (idle > 4) btn.classList.add('beat'); }
      else if (ph === 'up') { if (pt > .9) { to('hang'); hang = human(turn) ? O.sec : 9; plan(); label(); if (human(turn) && !bot()) { if (tip('flip', 7)) hang = 99; } } }
      else if (ph === 'hang') {
        if (!human(turn) || bot()) { if (!ai) { ai = human(turn) || Math.random() < O.wise ? wish(S, turn, Y.map(q => q.f), flips, O.back).L.slice() : []; ai.at = .55; } if (pt > ai.at) { if (ai.length) { flip(ai.shift()); ai.at = pt + .5; } else if (pt > ai.at + .15) drop(); } }
        else { hang -= dt; if (gust && pt > gust && hang > 1.3) { gust = 0; const i = floor(rnd(4)); c.sfx.rustle(); c.sfx.whee?.(.4); for (let k = 0; k < 14; k++) { const p = Y[i].m.position; c.spark({ k: 'leaf', x: p.x - 3 + rnd(-1, 1), y: p.y + rnd(-1, 1), z: p.z + rnd(-1, 1), vx: rnd(6, 9), vy: rnd(-.5, .5), s: .16, l: .9, c: pick(['#ffffff', '#cfe6ff']) }); } flip(i, true); if (!tip('wind', 3.5)) shout(c, tr('휘잉!')); hang = max(hang, 2.4); } if (hang <= 0) drop(); }
        btn.style.setProperty('--u', hang < 50 ? clamp(hang / O.sec, 0, 1) : 1);
      } else if (ph === 'fall') { if (pt > 1.05) landed(); }
      else if (ph === 'show') { if (pt > (turn && !two ? .75 : .9)) choose(); }
      else if (ph === 'go') { if (pt > 9 && mv) return arrive(); const q = mv?.who[0]; if (q) { focus.x = ease(focus.x, q.x, 6, dt); focus.z = ease(focus.z, q.z, 6, dt); } }
      else if (ph === 'rest') { if (pt > mvWait) next(); }
      else if (ph === 'end' && Math.random() < dt * 5) c.burst(rnd(-4, 4), rnd(2, 4), DZ + rnd(-4, 1), 6, pick(['star', 'heart', 'flower']), RAIN, 2.4, .18);
      if (ph !== 'wait') btn.classList.remove('beat'); if (ph !== 'hang' && ph !== 'fall' && ph !== 'show' && ph !== 'pick') chip(0);
      sticks(dt, T0);
      /* 가만히 있으면 손가락이 알려 준다 */
      const Z = band(), lead = ph === 'hang' && human(turn) && !bot() && flips > 0 && (first && round < 3 && pt > .6 && flips === 2) || ph === 'pick' && idle > 4 && !bot(); ghost.hidden = !lead; if (lead) { let x, y; if (ph === 'hang') { const w = wish(S, turn, Y.map(q => q.f), flips, O.back).L[0] ?? 1; x = Y[w].sx; y = Y[w].sy; } else { const q = pal(turn, opts[0].who[0]), a = c.project(q.x, q.y + .6, q.z); [x, y] = a; } const u = T0 * 1.6 % 1; ghost.style.transform = `translate(${x}px,${y + 26 + sin(u * PI) * -14}px) scale(${1 - sin(u * PI) * .12})`; }
      chips.style.left = (Z.x0 + Z.x1) / 2 + 'px'; chips.style.top = Z.y0 - 44 + 'px'; bar.style.left = (Z.x0 + Z.x1) / 2 + 'px';
      M.forEach((m, i) => { if (!m.o) return; const u = 1 + sin(T0 * 5 + i) * .07; m.g.scale.set(m.big * u, 1, m.big * u); const p = m.g.position; pin(tags[i], p.x, p.y + 1.2, p.z, !!tags[i].innerHTML && (ph === 'pick' || ph === 'hang')); });
      say.forEach(s => { s.t -= dt; const q = s.q; q ? pin(s.d, q.x, q.y + 1.75, q.z, s.t > 0) : 0; }); if (two) { pin(names[0], h.x, 2.95, h.z, ph !== 'hang' && ph !== 'end'); pin(names[1], cap.x, 2.62, cap.z, ph !== 'hang' && ph !== 'end'); }
    },
    view(l, e) {
      const b = ph === 'up' || ph === 'hang' ? base() : wide(), D = [b.e[0] - b.l[0], b.e[1] - b.l[1], b.e[2] - b.l[2]], close = (x, z, k, y = .4, a = 0) => { const s = cos(a), r = sin(a), H = hypot(D[0], D[2]), V = D[1], hh = H * s + V * r, v = V * s - H * r; l.set(x, y, z); e.set(x + D[0] / H * hh * k, y + v * k, z + D[2] / H * hh * k); };
      if (ph === 'in' && pt < 1.2) close(0, LZ - .4, .5, .7, .5); else if (ph === 'go' && focus) close(b.l[0] * .35 + focus.x * .55, b.l[2] * .35 + focus.z * .55, .74); else if (ph === 'rest' && mvWait > 1 && focus) close(focus.x * .6, focus.z * .6, .7); else if (ph === 'end') close(0, DZ - .2, tallNow() ? .43 : .44, 1, .5); else { l.set(...b.l); e.set(...b.e); }
    },
    dispose() { document.body.classList.remove('inyut', 'inyut2', 'ythang'); },
    bot() { return {}; },
  };
}
