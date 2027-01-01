// 팝업 그림책: 종이 탭을 밀고, 날씨를 돌리고, 길을 접어서 주인공이 건너갈 길을 이어 준다. 종이 카드에 갇힌 친구를 깨우고, 책장을 넘긴다.
// 문제는 poprule.js, 쪽마다의 모양은 poppage.js, 여기는 걷기·책장 넘기기·카메라·놀이의 흐름.
import { SCR } from '../size.js';
import { THREE, Clay, SHAPES, MAT, mesh, rnd, pick, clamp, ease, shuffle, RAIN, shout, own, tr } from './kit.js';
import { bind, solve, BOOKS } from './poprule.js';
import { page, W, D, H, EX, EZ } from './poppage.js';
import { Sheet, box, print, lay, line, puffy, starry, petal, face } from './popart.js';
const { sin, cos, PI, min, max, abs, hypot, atan2 } = Math, HP = PI / 2, TILT = .72, S0 = .92, TB = -.64, FY = -.45;   // TB = 책상 바닥, FY = 표지 위
const FRIENDS = ['rabbit', 'hamster', 'puppy', 'cat', 'bear', 'duck', 'penguin', 'fox', 'squirrel', 'sheep'], PEEP = { mole: 'squeak', chick: 'chirp', frog: 'croak', bear: 'giggle', candy: 'pop', bug: 'buzz', star: 'bloom' };
const umbG = () => { const b = new Clay(); b.add(new THREE.CylinderGeometry(.03, .03, 1.5, 8), '#fff6e6', [0, -.75, 0]).add('ball', '#ffd25e', [0, .1, 0], [.07, .07, .07]); for (let k = 0; k < 8; k++) { const G = new THREE.SphereGeometry(1, 5, 5, k * PI / 4, PI / 4, 0, 1.12); G.scale(1, .62, 1); b.add(G, k % 2 ? '#ffffff' : '#ff7f9d', [0, -.56, 0]); } return b.build(); };
let bt = 0;
const slab = (w, h, d, col, x, y, z) => { const m = own(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: col }))); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
// 책상보: 옅은 체크무늬
const cloth = () => { const q = document.createElement('canvas'), g = q.getContext('2d'); q.width = q.height = 128; g.fillStyle = '#fdf0da'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f6c9a166'; g.fillRect(0, 0, 64, 128); g.fillRect(0, 0, 128, 64); g.strokeStyle = '#ffffff66'; g.lineWidth = 2; for (let k = 4; k < 128; k += 8) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 128); g.moveTo(0, k); g.lineTo(128, k); g.stroke(); } const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(46, 36); t.anisotropy = 4; return t; };
export default function start(c) {
  const L = c.lv - 1, h = c.hero, deck = { x: 0, z: 0 }, Rnd = () => Math.random(), Q = globalThis.__pop ? globalThis.__pop() : bind(Rnd, L), N = Q.length, who = shuffle(FRIENDS).slice(0, N), px = min(SCR.w, SCR.h) * min(devicePixelRatio || 1, 3) > 760 ? 2048 : 1600;
  const kids = who.map(k => { const i = new Image(); i.src = c.pic('a', k); return i; }), kid = k => kids[k];
  c.look(c.stages[0]); c.sky('#f3d9bd', 60, 130); c.fall(null); c.life(1e5);
  /* ---------- 책상과 책 ---------- */
  const desk = own(new THREE.Mesh(new THREE.PlaneGeometry(90, 70).rotateX(-HP), new THREE.MeshLambertMaterial({ map: cloth() }))); desk.position.set(0, TB, 6); desk.receiveShadow = true; c.g.add(desk);
  const book = new THREE.Group(), low = new THREE.Group(), bk = new THREE.Group(); c.g.add(book); book.add(low, bk); for (let k = 0; k < 3; k++) bk.add(slab(W + .1, H + .06, .06, k % 2 ? '#fff8ea' : '#f1e2cb', 0, H / 2, -.45 - k * .065)); bk.add(slab(W + .5, H + .3, .1, '#e8607f', 0, H / 2 - .02, -.68));
  // 앞표지: 처음에 앞으로 넘어온다. 주인공이 지나갈 창문이 뚫려 있다
  const win = (r = 0) => box(1.3 + r, 1.46 + r, .5, -EX, EZ - .73 - r / 2), plate = (w, d, t, col, y) => { const S = new THREE.Shape(box(w, d, .2, 0, 0).map(p => new THREE.Vector2(...p))); S.holes.push(new THREE.Path(win(.04).map(p => new THREE.Vector2(...p)))); const m = own(new THREE.Mesh(new THREE.ExtrudeGeometry(S, { depth: t, bevelEnabled: false, curveSegments: 1 }).rotateX(HP), new THREE.MeshLambertMaterial({ color: col }))); m.position.y = y; m.castShadow = m.receiveShadow = true; low.add(m); };
  plate(W + .08, D + .06, .08, '#fff8ea', -.19); plate(W + .02, D, .08, '#f1e2cb', -.27); plate(W + .08, D + .06, .09, '#fff8ea', -.35); plate(W + .5, H + .15, .1, '#e8607f', -.45);
  const CS = new Sheet(1024, 122), cover = CS.card(box(W + .5, H + .15, .3), q => {
    print(q, box(W + 1, H + 1, 0, 0, -.2), '#ee6d8a', 'dot', '#f58aa2', .42, 0); line(q, [[-3.6, .2], [-3.6, 8]], .16, '#ffd25e'); lay(q, box(6.2, 7, .5, .15, .55), '#fff3df', 1.4); const n = [...box(5.9, 6.7, .42, .15, .7)]; line(q, [...n, n[0]], .05, '#ffb9c8', [.16, .13]);
    lay(q, puffy(5.2, 1.5, 9, .2, 1, true), '#a9d98a', 1); lay(q, petal(.8, 14, .84, 1.6, 6.1), '#ffd25e', 1); face(q, 1.6, 6.1, .7); for (const [x, y, w] of [[.3, 6.4, 1.1], [2.4, 5, .9]]) lay(q, puffy(w, w * .5, 6, x, y), '#ffffff', 1); for (let k = 0; k < 9; k++) lay(q, starry(.13, .5, 5, -2.3 + k * .62, 2.75 + sin(k * 2.1) * .16), ['#ff9fc4', '#ffd25e', '#8fd6f2'][k % 3], .4);
    q.save(); q.translate(.2, 3.95); q.scale(1, -1); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#5b3246'; const t = tr('팝업 그림책'); let z = 1.15; q.font = `400 100px ${getComputedStyle(document.body).fontFamily}`; z = min(z, 5.3 / (q.measureText(t).width / 100)); q.scale(z / 100, z / 100); q.lineWidth = 16; q.lineJoin = 'round'; q.strokeStyle = '#ffffff'; q.strokeText(t, 0, 0); q.fillText(t, 0, 0); q.restore();
  }, { holes: [win()], d: .03, edge: 0, later: 1 }); cover.rotation.x = HP; cover.position.y = -.585; low.add(cover); CS.done();
  kids.forEach((i, k) => { const put = () => cover.userData.again?.(q => { q.translate((k - (N - 1) / 2) * (N > 3 ? 1.25 : 1.55) + .2, 2.15); q.scale(1, -1); q.drawImage(i, -.75, -.75, 1.5, 1.5); }); i.complete && i.naturalWidth ? put() : i.addEventListener('load', put); });
  const junk = new THREE.Group(); c.g.add(junk); [['#ffb52e', -5.4, 5.2, .5], ['#4fa8f0', -6.1, 3.6, .25], ['#6cc07c', 5.6, 4.4, -.45], ['#ff7f9d', 6.4, 6.2, -.2]].forEach(([q, x, z, a], i) => { const m = mesh(c.G3('popPen' + i, () => new Clay().add(new THREE.CylinderGeometry(.16, .16, 2.6, 6), q).add(new THREE.ConeGeometry(.16, .42, 6), '#ffe3c0', [0, 1.51, 0]).add(new THREE.ConeGeometry(.06, .16, 6), q, [0, 1.66, 0]).add(new THREE.CylinderGeometry(.165, .165, .22, 12), '#ff9fb4', [0, -1.38, 0]).build())); m.position.set(x, -.26, z); m.rotation.set(HP, 0, a); junk.add(m); });
  /* ---------- 흐름 ---------- */
  let no = 0, ph = 'cover', pt = 0, P = null, old = null, at = -1, way = [], leg = null, stars = 0, moves = 0, idle = 0, held = false, tapAt = null, pend = null, swing = 0, grabF = null, told = {}, friend = null, away = [], lead = 0, cheered = false, seen = 0, best = 0, wobble = 0, waitB = 0;
  const pos = new THREE.Vector3(0, 0, 0), friends = [], umb = [0, 1].map(() => { const m = mesh(c.G3('popUmb', umbG)); m.visible = false; c.g.add(m); return m; });
  const make = i => { const last = i === N, q = last ? { kind: 'party', go: null, won: () => false } : Q[i]; return page(c, q, Rnd, i % 2 ? -1 : 1, { first: i === 0, last, party: last, px, kid: last ? null : kid(i)}); };
  const btn = document.createElement('button'); btn.className = 'btn sun'; btn.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(26px + var(--b));pointer-events:auto;font-size:22px;padding:13px 26px;white-space:nowrap'; btn.innerHTML = `${tr('책장 넘기기')} <span style="display:inline-flex;transform:rotate(180deg)">${c.icon('arrow')}</span>`; btn.hidden = true; c.ui.append(btn); btn.onclick = () => turn();
  const show = () => c.num(ph === 'end' ? '' : `<span>${c.icon('list')}${min(no + 1, N)}/${N}</span><span>${c.icon('star')}${stars}/${N}</span>`), arrow = c.tag(c.icon('arrow')); arrow.hidden = true; arrow.style.cssText = 'padding:9px;border-radius:50%;background:#ffc93c;color:#5b3246;font-size:26px';
  const flying = [];
  P = make(0); P.g.visible = true; P.place('open', 0); P.desk(0); h.x = -EX; h.z = EZ; h.y = TB; h.a = 0; show();
  const TIP = { forest: '탭을 옆으로 밀면 다리가 움직여요!', garden: '날씨를 돌려 봐요. 꽃마다 좋아하는 날씨가 달라요!', sea: '탭으로 물 높이와 배를 움직여요!', castle: '탭을 위아래로 밀어 승강기 높이를 맞춰요!', snow: '화살표를 눌러 길을 접어요. 구덩이를 숨겨요!' };
  // 다음 책장으로
  function turn() { if (ph !== 'wait' && ph !== 'drag') return; ph = 'turn'; pt = 0; btn.hidden = true; P.desk(0); c.sfx.rustle(); document.getElementById('msg').classList.add('off'); }
  function landed() {
    old.free(); old = null; no++; P.g.position.set(0, 0, 0); P.plug.visible = true; P.place('open', HP); P.after?.(); swing = 0; at = -1; way = []; leg = null; idle = 0; c.sfx.knock(); wobble = 1; for (const x of [-3, -1, 1, 3]) c.spark({ k: 'star', x, y: .3, z: D, vx: x * .4, vy: 1.4, vz: 1, s: .14, l: .7, c: pick(RAIN) });
    if (no === N) finale(); else begin();
  }
  function begin() { ph = 'play'; pt = 0; moves = 0; way = P.enter.map(p => P.world(p).concat(p[3] || 0)); show(); const k = P.kind; c.after(.7, () => { if (ph === 'play') c.hint(tr(TIP[k]), 4.5); }); if (!no) c.after(9, () => { if (ph === 'play' && !stars) c.hint(tr('덮개도 톡톡 눌러 봐요! 별 스티커가 숨어 있어요.'), 4); }); if (friend) { away.push(friend); friend.go = 1; friend = null; } }
  function finale() {
    ph = 'end'; pt = 0; show(); way = [[0, 0, 3.7, 1]]; if (friend) { friend = null; } away = []; c.sfx.whee(); friends.forEach((a, i) => { a.m.visible = true; a.x = (i - (N - 1) / 2) * 1.75; a.z = i % 2 ? 4.9 : 5.3; if (N === 3 && i === 1 || N === 4 && (i === 1 || i === 2)) a.z = 5.75; a.y = 0; a.a = 0; a.hopT = i * .12; a.go = 0; c.mood(a.m, false); a.m.scale?.setScalar?.(1); });
    c.after(.9, () => { cheered = true; shout(c, tr('짜잔!')); c.sfx.cheer(); }); c.after(2.6, () => c.finish(stars >= N ? 3 : stars >= N - 1 ? 2 : 1, stars >= N ? tr('숨은 별 스티커를 모두 찾았어요!') : tr('별 스티커를 {0}개 찾았어요. 덮개를 열면 {1}개가 숨어 있어요!', stars, N)));
  }
  function freed() {
    ph = 'free'; pt = 0; held = false; document.getElementById('msg').classList.add('off'); P.held = false; P.done = true; const [x, y, z] = P.world(P.friend); friend = c.animal(who[no], x, z); friend.y = y; friend.a = 0; friend.m.visible = false; friend.s = 0; friends.push(friend); c.sfx.twinkle(); arrow.hidden = true;
  }
  /* ---------- 걷기 ---------- */
  function walk(dt) {
    if (!leg && way.length) { const b = way.shift(), a = [h.x, h.y, h.z], d = hypot(b[0] - a[0], b[2] - a[2]); leg = { a, b, t: 0, n: b[3] ? max(.42, d * .17 + abs(b[1] - a[1]) * .1) : max(.05, d / 3.1), up: b[3] ? max(.45, (b[1] - a[1]) * .35 + .45) : 0 }; if (b[3]) c.sfx.boing(); if (d > .06) h.to = atan2(b[0] - a[0], b[2] - a[2]); }
    if (leg) { const { a, b } = leg; leg.t = min(1, leg.t + dt / leg.n); const t = leg.t; h.x = a[0] + (b[0] - a[0]) * t; h.z = a[2] + (b[2] - a[2]) * t; h.y = a[1] + (b[1] - a[1]) * t + (leg.up ? 4 * t * (1 - t) * leg.up : 0); h.sp = leg.up ? 0 : 3.1; h.air = leg.up ? sin(t * PI) : 0; if (t >= 1) { if (leg.up) { c.sfx.step?.(); } leg.done?.(); leg = null; } c.turn(h, h.to ?? PI, dt * 12); return true; }
    h.sp = 0; h.air = 0; return false;
  }
  function play(dt) {
    const s = P.state.s, i = P.idx(s); const busy = walk(dt);
    if (at >= 0 && !busy && P.moving?.(at)) { const q = P.world(P.kind === 'sea' ? P.boat.concat(2.05) : [P.stop(at)[0], P.top(at - 1), P.stop(at)[2]]); deck.x += q[0] - h.x; deck.z += q[2] - h.z; /* 움직이는 종이 조각에 실려 간 만큼은 바닥이 옮겨 간 것 */ h.x = q[0]; h.y = q[1]; h.z = q[2]; }
    if (!busy) {
      if (at < 0) at = 0;
      else if (i < at && P.kind === 'garden') { way.push(P.world(P.stop(i)).concat(1)); at = i; c.sfx.puff(); }
      else if (i > at && P.calm) { const L = P.way(at, at + 1).map(p => P.world(p).concat(p[3] || 0)); way.push(...L); at++; idle = 0; if (P.q.won(s) && at >= i) way.end = 1; }
      else if (P.q.won(s) && at >= i && i > 0) freed(); else c.turn(h, idle < .6 ? h.a : 0, dt * 5);
      if (pend && !held && !way.length && !leg && ph === 'play') { const p = pend; pend = null; hold(p[0], p[1]); }
    }
    idle += dt;
  }
    const slow = () => (P.kind === 'forest' || P.kind === 'castle') && (leg || way.length);
  function hold(x, y) { if (ph !== 'play') return false; if (slow()) { pend = [x, y]; return true; } if (!P.grab(x, y)) return false; held = P.held = true; idle = 0; return true; }
  /* ---------- 카메라 ---------- 책의 모서리가 위 알림판과 화면 아래 사이에 꼭 들어오게 */
  let fitK = null, layKey = ''; const layout = () => {
    const key = [SCR.w, SCR.h, ph === 'end', c.cam.fov].join(); if (key === layKey) return fitK; const { w, h: hh } = SCR, p = document.getElementById('bPause').getBoundingClientRect(), f = Math.tan(c.cam.fov * PI / 360), asp = w / hh, tall = w < hh, tilt = tall ? TILT : .56, sa = sin(tilt), ca = cos(tilt), topY = 1 - ((p.width ? p.bottom : 64) + 6) / hh * 2, low = -1 + 10 / hh * 2, X = 1 - 8 / w * 2, hi = tall ? H + .1 : 7.2, fr = D + 2.05;
    const T = [[W / 2 + .12, hi, 0], [W / 2 + .12, 0, D], [3.35, -.2, fr], [W / 2 + .12, 4, 0]]; let k = 26, ly = 3, B; const see = () => { B = [0, 9, -9]; for (const [x, y, z] of T) { const yy = y - ly, zz = z - 3, dep = k - yy * sa - zz * ca, u = x / (dep * f * asp), v = (yy * ca - zz * sa) / (dep * f); B = [max(B[0], u), min(B[1], v), max(B[2], v)]; } };
    for (let n = 0; n < 60; n++) { see(); k *= max(B[0] / X, (B[2] - B[1]) / (topY - low)); see(); ly += ((B[1] + B[2]) / 2 - (topY + low) / 2) * f * k / ca * .8; } fitK = { k, ly, sa, ca, tilt }; if (p.width || ph === 'end') layKey = key; return fitK;
  };
  const cur = { get ph() { return ph; }, get no() { return no; }, get P() { return P; }, get stars() { return stars; }, get h() { return h; }, layout };
  /* ---------- 길을 못 찾을 때: 다음에 움직일 곳을 살짝 알려 준다 ---------- */
  let clue = null; function help() { const q = P.q, s = P.state.s, a = solve(s, q.key, q.next, q.won, 60000); clue = a?.[0] ? { m: a[0], s: q.key(s) } : null; }
  function clueStep(T) { if (!clue || ph !== 'play' || P.q.key(P.state.s) !== clue.s) { clue = null; arrow.hidden = true; return; } const m = clue.m, mx = P.mx, H_ = P.handles(); let p = H_[0], a = 0; if (P.kind === 'forest') a = m.to > P.state.s.x ? 0 : PI; else if (P.kind === 'castle') { p = H_[m.tab]; a = m.by > 0 ? -HP : HP; } else if (P.kind === 'snow') { p = H_[P.q.J.indexOf(m.fold)]; a = HP; } else if (P.kind === 'sea') { p = H_[m.dy ? 1 : 0]; a = m.dy ? (m.dy > 0 ? -HP : HP) : m.dx > 0 ? 0 : PI; } else a = P.spin(m.wheel) > 0 ? 0 : PI; if (mx < 0 && (a === 0 || a === PI)) a = PI - a; if (!p) return; const o = sin(T * 6) * 7, up = P.kind === 'snow' ? -52 : -46; arrow.hidden = false; arrow.style.transform = `translate(${p[0] + cos(a) * o}px,${p[1] + up + sin(a) * o}px) translate(-50%,-50%) rotate(${a + HP}rad)`; }
  return {
    tall: 34, wide: 30, camK: 5, outro: 2.6, st: cur, peek: () => ({ ph, no, at, stars, kind: P.kind, s: P.state.s && P.q.key?.(P.state.s), f: +swing.toFixed(2) }), page: () => P,
    down(x, y) {
      tapAt = [x, y, 0]; if (ph === 'cover') return; const f = P.flapAt(x, y); grabF = f && !f.used ? f : null; if (ph === 'play' && !grabF && hold(x, y)) return;
      if (ph === 'wait') { const q = c.project(P.mx * (W / 2 - .5), H - .5, .1); if (hypot(q[0] - x, q[1] - y) < 74) { ph = 'drag'; P.desk(0); btn.hidden = true; tapAt[3] = 1; } }
    },
    drag(x, y) { if (!tapAt) return; if (hypot(x - tapAt[0], y - tapAt[1]) > 12) tapAt[2] = 1; if (pend) pend = [x, y]; if (ph === 'drag') { const L = layout(), a = c.project(0, H, 0), b = c.project(0, 0, D); swing = clamp((y - tapAt[1]) / max(80, b[1] - a[1]), 0, .96) * HP; } else if (held) { P.drag(x, y); idle = 0; } else if (grabF && tapAt[2] && ph === 'play') { grabF = null; hold(x, y); } },
    up(x, y) { pend = null; const tap = tapAt && !tapAt[2]; if (held) { held = false; P.drop(x, y); P.held = false; idle = 0; } else if (ph === 'drag') { if (tap || swing > .42) turn(); else ph = 'back'; } else if (grabF && tap) peekIn(grabF, x, y); else if (ph === 'cover' && tap) pt = max(pt, .9); grabF = tapAt = null; },
    step(dt, T) {
      pt += dt; wobble = max(0, wobble - dt * 2.4);
      if (ph === 'cover') {
        /* 표지가 앞으로 넘어오며 첫 쪽이 벌떡 일어선다. 주인공은 책상 앞에서 기다렸다가 폴짝 올라온다 */
        const f = clamp((pt - 1.5) / 1.25, 0, 1), e = f * f * (3 - 2 * f); swing = e * HP; if (f > 0 && !told.open) { told.open = 1; c.sfx.rustle(); } if (f > .55 && !told.pop) { told.pop = 1; c.sfx.pop(); c.after(.18, () => c.sfx.boing()); } P.g.position.z = -.12 * (1 - e); low.rotation.x = swing - HP; P.place('open', swing); P.after?.(); P.step(dt, T); h.y = TB; h.x = -EX; h.z = EZ; h.sp = 0; c.turn(h, 0, dt * 8); if (f >= 1) { P.g.position.z = 0; P.plug.visible = true; wobble = 1; swing = 0; c.sfx.knock(); begin(); way.unshift([-EX, 0, EZ, 1]); }
      } else if (ph === 'play') play(dt);
      else if (ph === 'free') {
        /* 종이 카드가 빙글 돌며 진짜 친구가 된다 */
        const f = clamp(pt / .8, 0, 1), j = P.jail; j.a = f * PI * 3; j.s = f < .5 ? 1 : max(0, 1 - (f - .5) * 2); friend.m.visible = f > .5; friend.s = clamp((f - .5) * 2, 0, 1); h.sp = 0; c.turn(h, atan2(friend.x - h.x, friend.z - h.z + .001), dt * 8);
        if (f >= 1 && !friend.ok) { friend.ok = 1; j.s = 0; c.sfx.bloom(); c.sfx.friend(3); c.star(4); c.jump(friend); h.cheer = 1.1; const [x, y, z] = P.world(P.friend); c.burst(x, y + 1, z + .2, 16, 'heart', ['#ff6f91', '#ffb3c6'], 3.4, .18); c.burst(x, y + .8, z + .2, 12, 'star', RAIN, 2.8, .14); }
        if (pt > 2) { ph = 'glide'; pt = 0; leg = { a: [h.x, h.y, h.z], f: [friend.x, friend.y, friend.z] }; c.sfx.whee(); }
      } else if (ph === 'glide') {
        /* 종이 우산을 타고 나가는 자리로 */
        const t = clamp(pt / 2.1, 0, 1), e = t * t * (3 - 2 * t), go = (o, a, b, s) => { o.x = a[0] + (b[0] - a[0]) * e + sin(t * PI * 2) * .3 * s; o.z = a[2] + (b[2] - a[2]) * min(1, e * 1.25); o.y = a[1] + (b[1] - a[1]) * t * t + sin(t * PI) * .9; }; go(h, leg.a, [EX * P.mx, 0, EZ], 1); go(friend, leg.f, [(EX - 1.45) * P.mx, 0, EZ + .35], -1); h.sp = 0; c.turn(h, 0, dt * 5); c.turn(friend, 0, dt * 5);
        umb[0].visible = umb[1].visible = t < 1; umb[0].position.set(h.x + .18, h.y + 2.35, h.z); umb[1].position.set(friend.x + .1, friend.y + 1.95, friend.z); umb[1].scale.setScalar(.85); for (const m of umb) { m.rotation.set(sin(T * 3) * .08, T * .6, sin(T * 2.4) * .1); }
        if (t >= 1) { leg = null; h.y = friend.y = 0; ph = 'land'; pt = 0; c.sfx.step?.(); }
      } else if (ph === 'land') {
        const t = clamp((pt - .15) / .8, 0, 1); /* 친구는 책 앞 반대쪽으로 폴짝: 단추와 겹치지 않게 */ friend.x = (EX - 1.45 - 3.75 * t) * P.mx; friend.z = EZ + .35 + (D + 1.05 - EZ - .35) * t; friend.y = FY * t + sin(t * PI) * 1.3; P.desk(1 - t); h.sp = 0; c.turn(h, 0, dt * 5); if (t >= 1 && !waitB) waitB = 2; if (waitB && !--waitB) { old = P; P = make(no + 1); P.g.position.z = -.3; P.place('open', 0); P.desk(0); [old, P] = [P, old]; ph = 'wait'; pt = 0; btn.hidden = false; const lowY = c.project(friend.x, FY, D + 1.4)[1], tight = SCR.h - lowY < 84; btn.style.fontSize = tight ? '19px' : '22px'; Object.assign(btn.style, tight ? P.mx > 0 ? { left: 'auto', right: 'calc(12px + var(--r))', transform: 'none' } : { left: 'calc(12px + var(--l))', right: 'auto', transform: 'none' } : { left: '50%', right: 'auto', transform: 'translateX(-50%)' }); if (P.flaps.some(f => f.what === 'star' && !f.open)) c.hint(tr('아직 숨은 별 스티커가 있어요. 덮개를 톡톡 눌러 봐요!'), 4); }
      } else if (ph === 'wait' || ph === 'back') { if (ph === 'back') { swing = max(0, swing - dt * 5); if (!swing) { ph = 'wait'; btn.hidden = false; } } h.sp = 0; c.turn(h, 0, dt * 5); P.curl(ph === 'wait' ? 1 : 0, T); }
      else if (ph === 'turn') {
        /* 책장이 앞으로 넘어온다: 창문 구멍이 주인공을 쏙 지나간다 */
        const v0 = swing; swing = min(HP, swing + dt * (.4 + 1.9 * sin(clamp(swing / HP, .06, .94) * PI))); if (v0 < .8 && swing >= .8) { c.sfx.pop(); } if (v0 < 1.15 && swing >= 1.15) c.sfx.boing(); if (swing >= HP) { [old, P] = [P, old]; landed(); }
      } else if (ph === 'end') { walk(dt); if (!leg && !way.length) { c.turn(h, 0, dt * 6); if (cheered) h.cheer = max(h.cheer, .3); } for (const a of friends) { if (a.hopT > -1) { a.hopT -= dt; } if (cheered && !(a.hop > 0) && Math.random() < dt * 2) c.jump(a); } if (cheered && Math.random() < dt * 4) c.burst(rnd(-3.4, 3.4), rnd(3, 6), rnd(1, 5), 6, pick(['star', 'heart', 'flower']), RAIN, 2.2, .16); }
      /* 책장이 넘어가는 동안의 두 쪽: P = 닫히는 쪽, old = 열리는 쪽 */
      if (ph === 'drag' || ph === 'back' || ph === 'turn') { if (old) { P.curl(0, T); P.place('close', swing); P.after?.(); const s = sin(swing); P.g.position.y = -.1 * s * s; old.g.position.z = -.3 * (1 - swing / HP); old.place('open', swing); old.after?.(); old.step(dt, T); } }
      else if (ph !== 'cover') { P.step(dt, T); P.place('open', HP); P.after?.(); if (ph === 'play') P.desk(min(1, pt * 2.4)); }
      P.flapStep(dt); if (P.click) { P.click = 0; moves++; idle = 0; c.sfx.click(); } if (P.bump) { P.bump = 0; c.sfx.knock(); if (P.say === 'clip') { P.say = ''; c.hint(tr('집게를 다 썼어요. 접은 곳을 다시 눌러 펴 봐요!'), 3); } } if (P.sky !== undefined) { [c.sfx.drip, c.sfx.twinkle, c.sfx.soft && (() => c.sfx.soft(72, 1)), c.sfx.whee][P.sky]?.(); P.sky = undefined; }
      if (ph === 'play' && P.full?.() && P.calm && !told['f' + no + P.q.key(P.state.s)]) { told['f' + no + P.q.key(P.state.s)] = 1; if (!P.q.won(P.state.s)) c.hint(tr('구덩이가 아직 보여요. 다른 곳을 접어 봐요!'), 3); }
      for (const a of friends) { if (a.go) { a.goT = (a.goT || 0) + dt; const t = a.goT; a.x += dt * 3.4 * Math.sign(a.x || 1); a.a = ease(a.a, HP * Math.sign(a.x || 1), 9, dt); a.sp = 3.4; if (abs(a.x) > 9) { a.go = 0; a.sp = 0; a.m.visible = false; } } if (a.m.visible) { const v = c.draw; v(a, dt); if (a.s !== undefined && a.s < 1) a.m.scale.multiplyScalar(max(.01, a.s)); else a.m.scale.multiplyScalar(.82); } }
      if (ph === 'play' && idle > (moves > 14 ? 9 : L ? 22 : 15) && !clue && at >= 0 && !held) { help(); idle = 0; } clueStep(T);
      for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i]; f.t += dt; if (f.t > .9) { flying.splice(i, 1); f.m.removeFromParent(); stars++; show(); c.sfx.coin(); } else { const e = f.t / .9; f.m.position.set(f.x + (0 - f.x) * e * e, f.y + e * 3.2, f.z + e * 3); f.m.scale.setScalar(.5 + sin(e * PI) * .5); f.m.rotation.y = e * 9; } }
    },
    view(l, e) { const q = layout(); l.set(0, q.ly, 3); e.set(0, q.ly + q.sa * q.k, 3 + q.ca * q.k); },
    ground: deck,      /* 주인공이 딛고 선 바닥의 자리: 걸음은 이 바닥을 기준으로 잰다 */
    pose(m, T) { m.g.scale.setScalar(S0 * (P.small && at === 0 && ph === 'play' && !leg ? P.small : 1)); const b = m.b; if (h.air > 0 || ph === 'glide') { b.armL.rotation.set(-.4, 0, ph === 'glide' ? .5 : 1.7); b.armR.rotation.set(ph === 'glide' ? -2.9 : -.4, 0, ph === 'glide' ? -.1 : -1.7); b.legL.rotation.x = -.5; b.legR.rotation.x = .35; } },
    key(k) { if (ph === 'play' && !slow()) P.keyd(k); else if (ph === 'wait' && /Enter|Space|ArrowRight/.test(k)) turn(); },
    bot(dt) { bt -= dt; if (bt > 0) return {}; bt = .35; if (ph === 'play' && at >= 0 && !leg && !way.length && P.calm) { const f = P.flaps.find(f => f.what === 'star' && !f.open); if (f) { peekIn(f); return {}; } const a = solve(P.state.s, P.q.key, P.q.next, P.q.won); if (a?.[0]) P.does(a[0]); } else if (ph === 'wait' && pt > .6) turn(); return {}; },
    dispose() { P?.free(); old?.free(); c.clear([cover]); CS.free(); c.clear(friends.map(a => a.m)); if (h.m) h.m.g.scale.setScalar(1.2); },
  };
  function peekIn(f) {
    f.open = f.open ? 0 : 1; c.sfx.rustle(); if (!f.open) return; const [x, y, z] = [f.x * P.mx, f.y, f.z + .3]; c.after(.16, () => c.sfx[PEEP[f.what]]?.()); if (f.what === 'star' && !f.got) { f.got = 1; c.star(3); c.burst(x, y, z, 14, 'star', ['#ffd25e', '#ffffff', '#ffb3c6'], 3, .16); const G = new THREE.Group(), m = mesh(SHAPES.star, MAT.gold); m.scale.setScalar(.6); G.add(m); c.g.add(G); flying.push({ m: G, x, y, z, t: 0 }); } else c.burst(x, y, z, 5, 'star', RAIN, 1.8, .11);
  }
}
