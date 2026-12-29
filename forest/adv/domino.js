// 도르르 도미노: 손가락으로 길을 그리면 도미노가 줄줄이 선다. 톡 밀면 도르르 쓰러지며 종을 울려 잠꾸러기 친구들을 깨운다.
// 규칙은 dominorule.js, 모양은 dominoart.js, 여기는 그리기·밀기·카메라·놀이의 흐름.
import { SCR } from '../size.js';
import { THREE, Clay, SHAPES, MAT, mesh, rnd, pick, clamp, ease, mix, shuffle, RAIN, shout, own, tallNow, tr } from './kit.js';
import { SP, DIRS, COURSE, PN, PICS, paint, make, fresh, begin, stroke, finish, undo, wave, wrap } from './dominorule.js';
import { DW, DH, DT, slab, pile, candy, yard, bed, badge, rock, pad, brook, burrow, mole, marble } from './dominoart.js';
const { sin, cos, PI, min, max, abs, hypot, atan2, floor } = Math, HP = PI / 2, TAU = PI * 2;
const FRIENDS = ['rabbit', 'hamster', 'puppy', 'cat', 'bear', 'duck', 'penguin', 'fox', 'squirrel', 'sheep', 'hedgehog', 'deer'];
/* 도르르 쓰러질 때 나오는 옛 노래들 (모두 주인이 없는 노래) */
const TUNE = [
  [72, 72, 79, 79, 81, 81, 79, 0, 77, 77, 76, 76, 74, 74, 72, 0, 79, 79, 77, 77, 76, 76, 74, 0, 79, 79, 77, 77, 76, 76, 74],
  [76, 76, 77, 79, 79, 77, 76, 74, 72, 72, 74, 76, 76, 0, 74, 74, 0, 0, 76, 76, 77, 79, 79, 77, 76, 74, 72, 72, 74, 76, 74, 0, 72, 72],
  [74, 77, 76, 74, 79, 0, 79, 0, 79, 81, 76, 77, 74, 0, 74, 0, 74, 77, 76, 74, 72, 84, 83, 81, 79, 77, 76, 74, 72],
  [79, 76, 76, 0, 77, 74, 74, 0, 72, 74, 76, 77, 79, 79, 79, 0, 79, 76, 76, 0, 77, 74, 74, 0, 72, 76, 79, 79, 72],
];
const TIP = { first: '손가락으로 길을 그리면 도미노가 서요! 종까지 이어 봐요.', two: '길은 나뉘어도 돼요! 도미노 옆에서 새 길을 그려 봐요.', bridge: '냇물은 다리로 건너요!', hole: '두더지 굴에 넣으면 다른 굴에서 쏙 나와요!', ball: '구슬은 냇물을 넘어가요! 톡톡 눌러서 방향을 돌려요.', order: '1번부터 차례대로 깨워 줘요!' };
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:1.05em;height:1.05em;vertical-align:-.16em"><g transform="rotate(14 12 12)"><rect x="6" y="2" width="12" height="20" rx="3" fill="#ff7d92"/><path d="M7.5 12h9" stroke="#fff" stroke-width="1.4"/><g fill="#fff"><circle cx="9.4" cy="6" r="1.3"/><circle cx="14.6" cy="8.6" r="1.3"/><circle cx="9.4" cy="15" r="1.3"/><circle cx="14.6" cy="15" r="1.3"/><circle cx="9.4" cy="19" r="1.3"/><circle cx="14.6" cy="19" r="1.3"/></g></g></svg>';
/* 쓰러지는 모습: 점점 빨라지다가 톡 닿고 조금 튄다 */
const tip = (u, rest) => u <= 0 ? 0 : u < 1 ? rest * u * u : rest * (1 - .09 * Math.exp(-(u - 1) * 3.4) * abs(sin((u - 1) * 4.6)));
const FALL = .3;
export default function start(c) {
  const L = c.lv - 1, h = c.hero, list = globalThis.__domino || COURSE[L], N = list.length, tall0 = tallNow(), asp0 = SCR.w / SCR.h, W = tall0 ? 9.6 : clamp(9.2 * asp0 * .9, 12.4, 17.6), D = tall0 ? clamp(7.1 / asp0, 11.6, 15.4) : asp0 < 1.6 ? 9.6 : 8.8, WHO = shuffle(FRIENDS);
  c.look(c.stages[0]); c.sky('#ffe3d3', 60, 130); c.fall(null); c.life(1e5); const YD = yard(c, W, D), P = pile(c, 170), awake = []; let total = 0, got = 0, no = 0, ph = 'in', pt = 0, B = null, S = null, R = null, tau = 0, idle = 0, told = {}, held = null, hintT = 0, lastN = 0, song = 0, pic = null, clack = 0, tuneI = 0, press = 0, keyPen = null, used = 0;
  list.forEach(o => { total += o.stars; });
  /* ---------- 한 마당 ---------- */
  const grow = (m, d = 0, s = 1) => { m.scale.setScalar(.001); B.grow.push({ m, d, s }); return m; };
  function build(i) {
    const o = list[i]; let M = null; for (let k = 0; k < 3 && !M; k++) M = make(Math.random, W, D, o); M ||= make(Math.random, W, D, { n: 1, rocks: 1, stars: o.stars, slack: 1.6 }); B = { M, G: new THREE.Group(), grow: [], beds: [], stars: [], t: 0 }; c.g.add(B.G); S = fresh(M); R = null;
    const put = (m, p, y = 0) => { m.position.set(p.x, y, p.z); B.G.add(m); return m; };
    if (M.stream) { B.brook = brook(c, M); B.G.add(B.brook); }
    grow(put(pad(c), { x: M.start.x - sin(M.start.a) * 1.05, z: M.start.z - cos(M.start.a) * 1.05 }));
    M.blocks.forEach((b, j) => { const m = rock(c, b.k); m.rotation.y = b.x * 3; grow(put(m, b), .1 + j * .06, b.r); });
    M.goals.forEach((g, j) => { const q = bed(c, awake.length + j, g.x > W * .22 ? PI : 0), a = c.animal(WHO[(awake.length + j) % WHO.length], g.x, g.z); q.a = a; q.g0 = g; q.f = g.x > W * .22 ? -1 : 1; a.m.visible = false; a.a = 0; q.up = 0; q.sw = 0; grow(put(q.g, g), .2 + j * .1); if (M.order) { q.no = badge(c, j); q.no.position.set(0, 1.62, 0); q.g.add(q.no); } q.z = [0, 1].map(k => { const m = zed(); m.userData.k = k; B.G.add(m); return m; }); B.beds.push(q); });
    M.stars.forEach((s, j) => { const m = mesh(SHAPES.star, MAT.gold); B.stars.push(m); grow(put(m, s, .55), .3 + j * .08, .36); });
    M.holes.forEach((q, j) => grow(put(burrow(c), q), .15 + j * .1)); if (M.holes.length) { B.mole = mole(c); B.mole.visible = false; B.G.add(B.mole); }
    if (M.ball) { B.ball = marble(c); B.ball.aim(M.ball.d); grow(put(B.ball.g, M.ball), .2); }
    show();
  }
  const zTex = (() => { const q = document.createElement('canvas'), g = q.getContext('2d'); q.width = q.height = 64; g.font = `400 54px ${getComputedStyle(document.body).fontFamily}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#ffffff'; g.fillStyle = '#7d6bd6'; g.strokeText('z', 32, 32); g.fillText('z', 32, 32); const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const zed = () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false })); m.userData.z = 1; return m; };
  const show = () => c.num(ph === 'end' ? '' : `<span>${c.icon('list')}${min(no + 1, N)}/${N}</span><span>${c.icon('star')}${got}/${total}</span><span>${ICON}${B ? B.M.max - S.n.length : 0}</span>`);
  /* ---------- 단추 ---------- */
  const bar = document.createElement('div'); bar.className = 'dmbar'; bar.innerHTML = `<button class="btn soft">${c.icon('turn')}<span>${tr('지우기')}</span></button><button class="btn sun">${tr('도르르!')}</button>`; c.ui.append(bar); const [bU, bG] = bar.children;
  const wipe = () => { if (ph !== 'draw' || !S.n.length) return; undo(S); c.sfx.puff(); lastN = S.n.length; show(); idle = 0; }, go = () => { if (ph === 'draw') push(); else if (ph === 'pic') topple(); };
  bU.addEventListener('click', wipe); bG.addEventListener('click', go);
  /* ---------- 흐름 ---------- */
  const to = p => { ph = p; pt = 0; }, say = (k, sec = 4.5) => c.hint(tr(TIP[k]), sec);
  function ready() { to('draw'); idle = 0; const o = list[no], k = !no && !L ? 'first' : o.order ? 'order' : o.ball ? 'ball' : o.hole ? 'hole' : o.stream === 'bridge' ? 'bridge' : o.n > 1 ? 'two' : 'first'; if (!told[k]) { told[k] = 1; say(k, 5); } }
  /* 톡 밀기 */
  function push() {
    finish(S, B.M); held = null; R = wave(S, B.M); if (R.t.every(v => v === Infinity)) { R = null; c.sfx.no(); c.hint(S.n.length ? tr('분홍 동그라미에서 길을 시작해요!') : tr(TIP.first), 3.5); idle = max(idle, 5); return; }
    /* 카메라가 따라갈 길: 마지막에 쓰러지는 도미노에서 거꾸로 */
    let e = 0; R.t.forEach((v, i) => { if (v < Infinity && v > R.t[e] || R.t[e] === Infinity) e = i; }); const T = []; for (let i = e; i >= 0; i = R.par[i]) T.unshift([R.t[i], S.n[i].x, S.n[i].z]); const last = R.ev[R.ev.length - 1]; if (last && last.k === 'goal' && last.at > R.t[e]) { const g = B.M.goals[last.i]; T.push([last.at, g.x, g.z]); } R.trail = T; R.rest = S.n.map((q, i) => { const s = cos(wrap(R.dir[i] - q.a)) < -.2 ? -1 : 1, on = q.to.some(j => R.par[j] === i); const near = B.M.goals.some(g => hypot(g.x - q.x, g.z - q.z) < 1.3); return s * (on ? 1.14 : near ? 1.22 : HP - .03); });
    R.k = 0; R.hit = []; R.star = []; tau = -.45; to('run'); h.throwT = 1; c.sfx.throw(); c.song(-1); tuneI = -1; clack = 0; R.fin = R.ok ? Math.max(...R.ev.filter(q => q.k === 'goal').map(q => q.at)) : 1e9; document.getElementById('msg').classList.add('off');
  }
  const EV = {
    goal(i) { const q = B.beds[i], g = q.g0; q.sw = 1; R.hit.push(i); c.sfx.ring(); c.burst(g.x, 1.7, g.z, 12, 'star', ['#ffd25e', '#ffffff', '#ff9fb4'], 3.2, .16); c.after(.18, () => { if (ph !== 'run' && ph !== 'wake') return; q.open = 1; q.a.m.visible = true; q.a.y = .3; q.a.a = 0; c.jump(q.a); c.sfx.friend(2 + i); c.burst(g.x, 1.1, g.z, 8, 'heart', ['#ff6f91', '#ffb3c6'], 2.8, .17); }); h.cheer = max(h.cheer, .9); },
    star(i) { const m = B.stars[i], p = m.position; m.visible = false; R.star.push(i); c.sfx.coin(); c.burst(p.x, .7, p.z, 10, 'star', ['#ffd25e', '#ffffff'], 2.8, .15); },
    dive(i) { const p = B.M.holes[i]; c.sfx.boing(); c.burst(p.x, .3, p.z, 6, 'puff', ['#c99a78'], 1.6, .16); }, pop(i) { const p = B.M.holes[i]; B.mole.visible = true; B.mole.position.set(p.x, 0, p.z); B.moleT = 0; c.sfx.pop(); c.sfx.squeak(); c.burst(p.x, .4, p.z, 8, 'puff', ['#c99a78'], 2, .18); },
    roll(_, e) { B.roll = { a: e.a.a, len: e.a.len, t: 0, to: e.a.len / 5.4 }; c.sfx.whee(.6); }, stop() { c.sfx.knock(1); },
  };
  function judge() {
    if (R.ok) { to('wake'); const n = R.star.length; got += n; used += S.n.length; show(); if (n) c.star(2 * n, true); c.star(3 * B.beds.length, true); c.sfx.cheer(); h.cheer = 1.8; shout(c, n === B.M.stars.length && n ? tr('별까지 모두!') : tr('일어났다!')); c.song(['joy', 'cancan', 'susan', 'jig'][no % 4]); return; }
    to('oops'); c.sfx.no(); const miss = R.all ? null : B.beds.findIndex((_, i) => !R.bells.includes(i)); B.miss = miss ?? 0; if (R.all) say('order', 4); else c.hint(tr('아직 자는 친구가 있어요. 길을 더 이어 봐요!'), 4);
  }
  /* 다시 일으켜 세우기: 거꾸로 도르르 */
  function rise() { to('back'); c.sfx.spin(); B.beds.forEach(q => { q.open = 0; }); B.stars.forEach(m => { m.visible = true; }); if (B.mole) B.mole.visible = false; B.roll = null; if (B.ball) B.ball.ball.position.set(0, .44, 0); R.from = tau; }
  function next() { for (const q of B.beds) { awake.push(q.a); q.a.y = 0; seat(q.a, awake.length - 1); } B.gone = 1; to('next'); c.sfx.rustle(); }
  /* 깨어난 친구들은 뒤쪽 울타리 앞에 나란히 서서 구경한다 */
  const NA = list.reduce((s, o) => s + o.n, 0), seat = (a, i) => { const k = (i % 2 ? 1 : -1) * Math.ceil(i / 2), w = min(1.35, (W - .6) / max(1, NA - 1)); a.gx = k * w; a.gz = -D / 2 - 1.05 - (i % 2) * .15; };
  /* ---------- 마지막 그림 도미노 ---------- */
  function finale() {
    const land = !tallNow(), s = land ? .54 : .68, px = land ? .34 : .39, pz = land ? .312 : .46, kind = globalThis.__pic || pick([['heart', 'star'], ['rabbit', 'flower'], ['rainbow', 'cake']][L]), col = paint(kind), n = PN * PN, Q = pile(c, n, false); const back = own(new THREE.InstancedMesh(slab(DW * .98, DH * .98, .05, .05), new THREE.MeshLambertMaterial(), n)); back.geometry.translate(0, 0, -DT / 2 - .012); back.instanceMatrix = Q.body.instanceMatrix; back.frustumCulled = false; const C = new THREE.Color(); for (let i = 0; i < n; i++) { back.setColorAt(i, C.set(col[i])); Q.col(i, ['#ffd9e3', '#fff0cd', '#dff3d8', '#d8ecfb', '#e8e0fa'][floor((i % PN + floor(i / PN)) / 3) % 5]); } Q.g.add(back);
    pic = { Q, s, L: Array.from({ length: n }, (_, i) => { const x = (i % PN - (PN - 1) / 2) * px, z = (floor(i / PN) - (PN - 1) / 2) * pz + (land ? .08 : .5); return { x, z, t: (z + PN * pz / 2) / (land ? 3 : 4.4) + abs(x) * .22 + rnd(.02), b: rnd(.1) + hypot(x, z) * .09 }; }), px, pz, end: 0, W: PN * px, D: PN * pz }; pic.end = max(...pic.L.map(q => q.t)) + FALL;
    h.x = 0; h.z = pic.L[0].z - 1.15; h.a = 0; h.sp = 0; awake.forEach((a, i) => { const s = i % 2 ? 1 : -1, w = min(1.3, (PN * px / 2 - .9) / Math.ceil(awake.length / 2)); a.gx = s * (.55 + (floor(i / 2) + .75) * w); a.gz = h.z - .25 - (floor(i / 2) % 2) * .3; }); to('pic'); show(); c.hint(tr('마지막은 커다란 그림 도미노! 톡 밀어 봐요!'), 5); c.sfx.twinkle(); bU.hidden = true;
  }
  function topple() { if (ph !== 'pic' || pt < 1) return; to('fall'); tau = -.4; h.throwT = 1; c.sfx.throw(); c.song(-1); tuneI = -1; clack = 0; bar.hidden = true; document.getElementById('msg').classList.add('off'); }
  function done() { to('end'); show(); shout(c, tr('와, 멋진 그림이에요!')); c.sfx.cheer(); c.sfx.bloom(); h.cheer = 2.6; c.song('joy'); c.star(5); const k = total ? got / total : 1; c.after(2.6, () => c.finish(k > .8 ? 3 : k > .45 ? 2 : 1, k >= 1 ? tr('반짝이는 별을 모두 모았어요!') : tr('별 {0}개를 모았어요. 길을 별 위로 그리면 더 모을 수 있어요!', got))); }
  /* ---------- 손가락 자리 ---------- */
  const V = new THREE.Vector3(), O = new THREE.Vector3(); const floorAt = (x, y) => { c.cam.updateMatrixWorld(); V.set(x / SCR.w * 2 - 1, 1 - y / SCR.h * 2, .5).unproject(c.cam); O.copy(c.cam.position); V.sub(O); const t = -(O.y - .3) / V.y; return { x: O.x + V.x * t, z: O.z + V.z * t }; };
  function pen(x, z) { if (!held) return; const n = stroke(S, B.M, held.at, { x, z }); held.at = { x, z }; idle = 0; if (n) show(); why(); return n; }
  function why() { const w = S.why; if (!w || hintT > 0) return; if (w === 'max') { hintT = 5; c.sfx.no(); c.hint(tr('도미노를 다 썼어요! 조금 지우고 더 짧은 길을 찾아봐요.'), 4); } else if (w === 'wet' && !told.wet) { told.wet = 1; hintT = 5; say(B.M.ball ? 'ball' : B.M.holes.length ? 'hole' : 'bridge', 4); } }
  const turnBall = () => { const b = B.M.ball; b.d = (b.d + 1) % DIRS; B.ball.aim(b.d); c.sfx.click(); c.sfx.soft(72 + b.d * 2, .1); idle = 0; };
  /* ---------- 카메라 ---------- */
  let fitK = '', fitV = null; const box = (w, d, z0 = 0, y = 0) => [[-w / 2, 0, z0 - d / 2], [w / 2, 0, z0 - d / 2], [-w / 2, 0, z0 + d / 2], [w / 2, 0, z0 + d / 2], [0, y, z0 - d / 2]];
  function fit(key, P0, a, r, yw = 0) {
    const k0 = [key, SCR.w, SCR.h, c.cam.fov, yw, ...r].join(); if (k0 === fitK) return fitV; const cy = cos(yw), sy = sin(yw), pts = P0.map(([x, y, z]) => [x * cy - z * sy, y, x * sy + z * cy]); const w = SCR.w, hh = SCR.h, f = Math.tan(c.cam.fov * PI / 360), asp = w / hh, sa = sin(a), ca = cos(a), X0 = r[0] / w * 2 - 1, X1 = r[2] / w * 2 - 1, Y0 = 1 - r[3] / hh * 2, Y1 = 1 - r[1] / hh * 2; let k = 26, lx = 0, lz = 0;
    for (let n = 0; n < 50; n++) { let u0 = 9, u1 = -9, v0 = 9, v1 = -9; for (const [x, y, z] of pts) { const dz = z - lz, dep = k - y * sa - dz * ca, u = (x - lx) / (dep * f * asp), v = (y * ca - dz * sa) / (dep * f); u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v); } const q = max((u1 - u0) / (X1 - X0), (v1 - v0) / (Y1 - Y0)); k *= 1 + (q - 1) * .8; lx += ((u0 + u1) / 2 - (X0 + X1) / 2) * k * f * asp * .8; lz -= ((v0 + v1) / 2 - (Y0 + Y1) / 2) * k * f / sa * .8; }
    const bk = (x, z) => [x * cy + z * sy, z * cy - x * sy], p = bk(lx, lz), q = bk(lx, lz + ca * k); fitK = k0; return fitV = { l: [p[0], 0, p[1]], e: [q[0], sa * k, q[1]] };
  }
  const area = () => { const t = tallNow(), p = document.getElementById('bPause').getBoundingClientRect(), up = (p.width ? p.bottom : 60) + 6, q = bar.getBoundingClientRect(); return t ? [8, up, SCR.w - 8, (q.width ? q.top : SCR.h - 80) - 8] : [8, up, (q.width ? q.left : SCR.w - 130) - 8, SCR.h - 8]; };
  const side = () => tallNow() === tall0 ? 0 : HP, front = { x: 0, z: 0 }; let yaw = 0;
  /* ---------- 그리기 ---------- */
  function dominoes(dt, T) {
    const run = R && (ph === 'run' || ph === 'wake' || ph === 'oops' || ph === 'back' || ph === 'next'), out = ph === 'next' ? pt : 0; P.count = S.n.length;
    S.n.forEach((q, i) => { q.b = (q.b ?? 0) + dt; const u = min(1, q.b / .22), pop = u < 1 ? u * (1 + sin(u * PI) * .45) : 1, s = out ? max(0, 1 - max(0, out * 2.6 - i * .012)) : pop; P.set(i, q.x, q.z, q.a, run ? tip((tau - R.t[i]) / FALL, R.rest[i]) : 0, s); if (q.c !== i) { q.c = i; P.col(i, candy(i)); } }); P.flush();
  }
  function tune(dt) { const k = floor(tau / .19); if (tau < 0 || k === tuneI) return; tuneI = k; const Q = TUNE[(L + no) % TUNE.length], n = Q[k % Q.length]; if (n) { c.sfx.note(n, .16); if (k % 4 === 0) c.sfx.soft(n - 24, .3); } }
  document.body.classList.add('indom'); build(0); awake.length = 0; h.x = B.M.start.x - sin(B.M.start.a) * 1.1; h.z = B.M.start.z - cos(B.M.start.a) * 1.1; h.a = B.M.start.a;
  const stand = dt => { const M = B.M; h.y = 0; h.sp = 0; h.x = ease(h.x, M.start.x - sin(M.start.a) * 1.1, 6, dt); h.z = ease(h.z, M.start.z - cos(M.start.a) * 1.1, 6, dt); }; const ghost = c.tag(''); ghost.hidden = true; ghost.style.cssText = 'width:46px;height:46px;padding:0;border-radius:50%;background:rgba(255,255,255,.6);border:4px solid #ff6f91'; let gT = 0;
  const cur = { get ph() { return ph; }, get B() { return B; }, get S() { return S; }, get R() { return R; }, get no() { return no; }, get got() { return got; }, pen, floorAt }; let auto = null, autoT = 0;
  return {
    tall: 34, wide: 30, camK: 4.5, outro: 3, st: cur, peek: () => ({ ph, no, n: S.n.length, max: B.M.max, got, total, ok: R?.ok, bells: R?.bells.length, awake: awake.length, tau: +tau.toFixed(2) }),
    down(x, y) { if (ph === 'pic') { topple(); return; } if (ph !== 'draw') return; const p = floorAt(x, y); press = { x, y, p, on: 0 }; idle = 0; },
    drag(x, y) { if (!press || ph !== 'draw') return; if (!press.on) { if (hypot(x - press.x, y - press.y) < 9) return; press.on = 1; begin(S, B.M, press.p.x, press.p.z); held = { at: { ...press.p } }; lastN = S.n.length; } const p = floorAt(x, y); pen(p.x, p.z); },
    up() { const q = press; press = null; if (ph !== 'draw' || !q) return; if (q.on) { finish(S, B.M); held = null; show(); return; } const b = B.M.ball, s = B.M.start; if (b && hypot(b.x - q.p.x, b.z - q.p.z) < 1.1) turnBall(); else if (S.n.length && hypot(h.x - q.p.x, h.z - q.p.z) < 1.2) push(); },
    key(k) { if (k === 'Enter' || k === ' ' || k === 'Space') { go(); return true; } if (k === 'Backspace') { wipe(); return true; } },
    step(dt, T) {
      pt += dt; hintT = max(0, hintT - dt); const M = B.M, i0 = c.input.x || 0, i1 = c.input.y || 0, IX = side() ? i1 : i0, IY = side() ? -i0 : i1;
      for (const g of B.grow) { g.d -= dt; const u = clamp(-g.d / .4, 0, 1), k = B.gone ? max(0, 1 - pt * 2.4) : u < 1 ? u * (1 + sin(u * PI) * .35) : 1; g.m.scale.setScalar(max(.001, k * g.s)); } if (B.brook) B.brook.userData.step(T);
      B.stars.forEach((m, i) => { m.rotation.y = T * 1.6 + i; m.position.y = .58 + sin(T * 2.4 + i * 2) * .09; });
      /* 잠꾸러기: 이불이 숨 쉬고, z가 올라간다. 종이 울리면 이불이 날아간다 */
      B.beds.forEach((q, i) => { q.up = ease(q.up, q.open ? 1 : 0, q.open ? 5 : 9, dt); const br = sin(T * 1.9 + i * 1.3), u = q.up; q.lid.position.set(-u * .5 * q.f, .28 + sin(min(1, u * 1.02) * PI) * 1.5 * (q.open ? 1 : .4) + u * .02, -u * .78 * q.f); q.lid.rotation.set(-u * 1.1 * q.f, 0, u * TAU * (q.open ? 1 : 0)); q.lid.scale.set(1 + br * .018, (1 + br * .06) * (1 - u * .62), 1 + br * .018); q.sw = max(0, q.sw - dt * .45); q.swing.rotation.x = sin(T * 15) * q.sw * .9; q.z.forEach((m, k) => { const v = (T * .42 + k * .5 + i * .3) % 1, on = !q.open && !B.gone && ph !== 'end' && B.grow.every(g => g.d < 0); m.visible = on && u < .1; m.position.set(q.g0.x + .3 + v * .5, .95 + v * 1.1, q.g0.z + .1); m.scale.setScalar(.26 + v * .26); m.material.opacity = sin(v * PI) * .95; }); const a = q.a; if (ph !== 'next' && a.m.visible) { if (q.open) { a.y = ease(a.y, .26, 6, dt); a.a = ease(a.a, 0, 6, dt); a.moving = false; a.sp = 0; if ((ph === 'wake') && !(a.hop > 0) && Math.random() < dt * 1.6) c.jump(a); c.draw(a, dt); a.m.scale.multiplyScalar(clamp(u * 1.3, .1, 1)); } else { a.m.scale.multiplyScalar(max(.01, 1 - dt * 14)); if (u < .25) a.m.visible = false; } } });
      if (B.mole) { B.moleT = (B.moleT ?? 9) + dt; const u = B.moleT; B.mole.position.y = -.85 + min(1, u * 5) * .95 - max(0, u - 1.3) * 1.4; if (u > 2.1) B.mole.visible = false; B.mole.rotation.y = sin(u * 5) * .3; }
      if (B.ball) { const b = B.ball, r = B.roll; if (r) { r.t += dt; const s = min(r.len, r.t * 5.4) , w = M.stream ? 1 : 0; let y = .44; const px = M.ball.x + sin(r.a) * s, pz = M.ball.z + cos(r.a) * s; y = .36 + (w ? abs(sin(min(1, s / 3) * PI)) * .5 : 0); b.ball.position.set(px - M.ball.x, y, pz - M.ball.z); b.ball.rotation.set(cos(r.a) * s / .34, 0, -sin(r.a) * s / .34); } b.arrow.visible = !r; b.arrow.position.y = sin(T * 4) * .03; b.arrow.scale.setScalar(1 + sin(T * 4) * .05); }
      /* 깨어난 친구들 */
      for (const a of awake) { if (hypot(a.gx - a.x, a.gz - a.z) > .15) c.goto(a, a.gx, a.gz, 5.5, dt); else { a.moving = false; c.turn(a, 0, dt * 6); if ((ph === 'end' || ph === 'wake') && !(a.hop > 0) && Math.random() < dt * 1.8) c.jump(a); } a.y = 0; c.draw(a, dt); }
      if (ph === 'in') { stand(dt); c.turn(h, B.M.start.a, dt * 6); if (pt > (no ? .9 : 1.5)) ready(); }
      else if (ph === 'draw') {
        stand(dt); idle += held ? 0 : dt; const e = S.n[S.n.length - 1]; c.turn(h, S.n.length && pt > .5 ? atan2((held ? held.at.x : e.x) - h.x, (held ? held.at.z : e.z) - h.z) : M.start.a, dt * 5);
        /* 화살표 단추로도 그린다 */
        if (hypot(IX, IY) > .2) { if (!keyPen) { const q = S.n.length ? S.n[S.n.length - 1] : { x: M.start.x + sin(M.start.a) * SP, z: M.start.z + cos(M.start.a) * SP }; begin(S, M, q.x, q.z); held = { at: { x: q.x, z: q.z } }; keyPen = 1; } const t = S.tip >= 0 ? S.n[S.tip] : held.at, p = { x: held.at.x + IX * dt * 4.6, z: held.at.z + IY * dt * 4.6 }, d = hypot(p.x - t.x, p.z - t.z), k = d > .9 ? .9 / d : 1; pen(t.x + (p.x - t.x) * k, t.z + (p.z - t.z) * k); } else if (keyPen) { keyPen = null; finish(S, M); held = null; show(); }
        if (S.n.length !== lastN) { if (S.n.length > lastN) c.sfx.soft([60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88][S.n.length % 13], .07); else c.sfx.soft(55, .05); lastN = S.n.length; }
        /* 한참 가만히 있으면 손가락 모양이 길을 보여 준다 */
        const wait = !L && !no ? 1.2 : 9 + L * 5; if (idle > wait && !press && !(S.n.length > 5 && idle < 12)) { const w = M.way[S.n.length > 5 ? 1 % M.way.length : 0].way; gT = (gT + dt / max(1.6, w.length * .05)) % 1.25; const f = min(1, gT) * (w.length - 1), i = min(w.length - 2, floor(f)), k = f - i, x = mix(w[i].x, w[i + 1].x, k), z = mix(w[i].z, w[i + 1].z, k), q = c.project(x, .2, z); ghost.hidden = gT > 1.12; ghost.style.transform = `translate(${q[0]}px,${q[1]}px) translate(-50%,-50%)`; if (gT < 1 && Math.random() < dt * 22) c.spark({ k: 'star', x: x + rnd(-.1, .1), y: .3, z: z + rnd(-.1, .1), vy: .5, s: .14, l: .8, c: pick(['#ffd24a', '#ff9fb4', '#ffffff']) }); } else { ghost.hidden = true; gT = 0; }
        const ok = S.n.some(q => hypot(q.x - M.start.x, q.z - M.start.z) < SP * 1.7) && B.beds.every(q => S.n.some(e => hypot(e.x - q.g0.x, e.z - q.g0.z) < 1.3)); bG.classList.toggle('beat', !held && (ok || M.stream && S.n.length > 6 && idle > 2));
      } else if (ph === 'run') {
        stand(dt); const slow = abs(tau - R.fin + .1) < .24 ? .42 : 1; tau += dt * slow; while (R.k < R.ev.length && R.ev[R.k].at <= tau) { const e = R.ev[R.k++]; EV[e.k](e.i, e); } tune(dt); if (tau - clack > .085 && tau < R.end) { clack = tau; c.sfx.soft(90 + (tau * 40 | 0) % 5, .025); } if (tau > R.end + (R.ok ? .75 : .9)) judge();
      } else if (ph === 'wake') { stand(dt); tau += dt; c.turn(h, 0, dt * 5); if (pt > 2.1) next(); }
      else if (ph === 'oops') { stand(dt); tau += dt; if (pt > 1.7) rise(); }
      else if (ph === 'back') { stand(dt); tau = R.from * (1 - pt / .9) - pt * .4; if (tau < -.02) { R = null; ready(); lastN = S.n.length; } }
      else if (ph === 'next') { tau += dt; if (pt > 1) { const old = B, on = S; c.clear([old.G]); old.beds.forEach(q => q.z.forEach(m => m.material.dispose())); no++; if (no < N) { const n0 = awake.length; build(no); B.beds.forEach((q, i) => { q.i = n0 + i; }); to('in'); lastN = 0; } else { S = { n: [] }; P.count = 0; B = { ...old, G: new THREE.Group(), grow: [], beds: [], stars: [], brook: null, ball: null, mole: null }; finale(); } } }
      if (ph === 'pic' || ph === 'fall' || ph === 'end') {
        const f = ph !== 'pic'; if (ph === 'fall') { tau += dt; tune(dt); if (tau - clack > .05 && tau < pic.end) { clack = tau; c.sfx.soft(84 + (Math.random() * 12 | 0), .03); } if (tau > pic.end + .5) done(); } else if (ph === 'end') tau += dt; h.sp = 0; c.turn(h, 0, dt * 6); if (ph === 'end' && Math.random() < dt * 5) c.burst(rnd(-W / 2, W / 2) * .9, rnd(2, 4), rnd(-D / 3, D / 3), 6, pick(['star', 'heart', 'flower']), RAIN, 2.4, .18);
        if (ph === 'pic' && pt < 1.6 || f && tau < pic.end + 2) { pic.L.forEach((q, i) => { const u = ph === 'pic' ? clamp((pt - q.b) / .3, 0, 1) : 1; pic.Q.set(i, q.x, q.z, 0, f ? tip((tau - q.t) / FALL, i >= PN * (PN - 1) ? HP - .02 : 1.2) : 0, pic.s * (u < 1 ? u * (1 + sin(u * PI) * .4) : 1)); }); pic.Q.flush(); if (ph === 'pic' && pt < 1.1 && Math.random() < dt * 24) c.sfx.soft(70 + (pt * 18 | 0), .04); }
      } else dominoes(dt, T);
      const on = ph === 'draw' || ph === 'pic'; bar.classList.toggle('off', !on && ph !== 'in'); bU.disabled = ph !== 'draw' || !S.n.length;
      /* 물결의 맨 앞 */
      if (R && R.trail && ph === 'run') { const Q = R.trail; let i = 0; while (i < Q.length - 2 && Q[i + 1][0] <= tau) i++; const a = Q[i], b = Q[i + 1] || a, u = b[0] > a[0] ? clamp((tau - a[0]) / (b[0] - a[0]), 0, 1) : 1; front.x = mix(a[1], b[1], u); front.z = mix(a[2], b[2], u); yaw = ease(yaw, clamp((front.x) / W * -.9, -.45, .45), 2, dt); }
    },
    view(l, e) {
      const close = (x, z, k, a = .62, w = 0, y = .5) => { const s = SCR.w < SCR.h ? 1 : .8; w += side(); l.set(x, y, z); e.set(x + sin(w) * cos(a) * k * s, y + sin(a) * k * s, z + cos(w) * cos(a) * k * s); };
      if (ph === 'in' && !no && pt < 1.1) { const g = B.M.goals[0]; close(g.x, g.z, 10, .7); }
      else if (ph === 'run' && tau > -.1) close(front.x, front.z, 13, .66, yaw); else if (ph === 'wake') { const x = B.beds.reduce((s, q) => s + q.g0.x, 0) / B.beds.length, z = B.beds.reduce((s, q) => s + q.g0.z, 0) / B.beds.length; close(x, z, B.beds.length > 1 ? 17 : 11.5, .74); }
      else if (ph === 'oops') { const g = B.beds[B.miss].g0; close(g.x, g.z, 13, .74); }
      else if (pic && (ph === 'pic' || ph === 'fall' || ph === 'end')) { const t = SCR.w < SCR.h, r = [12, t ? 120 : 58, SCR.w - 12, SCR.h - (t ? 110 : 12)], q = fit('p' + (ph === 'end'), [...box(pic.W + .3, pic.D + .2, pic.L[0].z + pic.D / 2), [-pic.W / 2, 1.75, h.z - .5], [pic.W / 2, 1.75, h.z - .5]], ph === 'end' ? 1.2 : .92, r); l.set(...q.l); e.set(...q.e); }
      else { const q = fit('f', [...box(W, D, .1), [-W * .4, 1.5, -D / 2 - 1.1], [W * .4, 1.5, -D / 2 - 1.1], [B.M.start.x - sin(B.M.start.a) * 1.6, 0, B.M.start.z - cos(B.M.start.a) * 1.5]], tallNow() ? 1.02 : .92, area(), side()); l.set(...q.l); e.set(...q.e); }
    },
    bot(dt) {
      if (ph === 'pic' && pt > 1.8) topple(); if (ph !== 'draw' || pt < .4) { auto = null; return {}; } autoT -= dt; if (autoT > 0) return {}; autoT = .03;
      if (!auto) { while (S.n.length) undo(S); if (B.M.ball) { if (B.M.ball.d !== B.M.ball.sol) { turnBall(); autoT = .25; return {}; } } auto = { k: 0, i: 0 }; } const w = B.M.way[auto.k]; if (!w) { if ((auto.w = (auto.w || 0) + 1) > 14) { auto = null; push(); } return {}; } if (!auto.i) { begin(S, B.M, w.way[0].x, w.way[0].z); held = { at: { ...w.way[0] } }; auto.i = 1; } for (let n = 0; n < 2 && auto.i < w.way.length; n++) { const p = w.way[auto.i++]; pen(p.x, p.z); } if (auto.i >= w.way.length) { finish(S, B.M); held = null; show(); auto.k++; auto.i = 0; } return {};
    },
    dispose() { document.body.classList.remove('indom'); bar.remove(); c.clear([B.G, YD.g, P.g, ...(pic ? [pic.Q.g] : []), ...awake.map(a => a.m), ...B.beds.map(q => q.a.m)]); zTex.dispose(); },
  };
}
