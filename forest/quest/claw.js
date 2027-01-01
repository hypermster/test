// 말랑 인형 뽑기: 유리 상자 속 인형 더미에 진짜 집게를 내려 집는다. 인형·집게·줄이 어떻게 움직이는지는 clawsim.js 의 물리가 세고, 여기서는 그것을 그리고 놀이 규칙을 맡는다.
// 동그라미가 초록일 때(인형 머리 바로 위이고 손가락 셋이 다 들어갈 자리) 내리면 잡힌다: 운이 아니라 자리로 정해진다. 뽑은 인형은 마을에 놓을 수 있다
import { THREE, mesh, clamp, mix, ease, rnd, RAIN, plain, shout, tallNow, own, once, race, seeded, tr } from './kit.js';
import { tent, pops, crowd, make, SHAPES } from './booth.js'; import { PLUSH, plushGeo } from '../town/plush.js'; import { makeSim, FING } from './clawsim.js';
const { sin, cos, tan, PI, min, max, hypot, sqrt, exp } = Math, TAU = PI * 2, FLOOR = -2.3, KS = Object.keys(PLUSH), SNAP = .14, N0 = 10, LOW = 5, ADD = 5, KNOT = .56;      // SNAP = 머리 가까이 가면 딱 붙여 주는 거리, KNOT = 줄이 묶인 높이
const X = 2.1, Z = 1.4, TOP = 5.2, CX = -.85, CZ = .15, WALL = 1.2, OX = 2.36, OZ = 1.66, ROOF = 5.8, DX = (CX - X) / 2, DZ = (CZ + Z) / 2, STAGE = FLOOR + 1.71;      // 상자 안쪽(clawsim.js 와 같은 값), 몸통 바깥, 지붕 높이, 구멍 한가운데, 구경 발판 높이
const SCALE = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84], PINK = '#ff7fae', HOT = '#ff6f9f', POST = '#ff9cc2', GOLD = '#ffd24a', STEEL = '#e3e9f3', MILK = '#fff4fb', DARK = '#6a3557';
// 몸통: 인형이 떨어지는 구멍(앞 왼쪽)은 진짜로 뚫려 있고, 그 아래 앞면에 인형이 나오는 문이 있다
const baseGeo = tall => make(b => {
  const y0 = (FLOOR - .08) / 2, h0 = -FLOOR - .08, lx = (CX - OX) / 2, lz = (CZ + OZ) / 2;
  b.add('box', PINK, [(CX + OX) / 2, y0, 0], [OX - CX, h0, OZ * 2]).add('box', PINK, [lx, y0, (CZ - OZ) / 2], [OX + CX, h0, OZ + CZ]).add('box', PINK, [lx, (FLOOR - 1.3) / 2, lz], [OX + CX, -1.3 - FLOOR, OZ - CZ]).add('box', PINK, [-(X + OX) / 2, -.69, lz], [OX - X, 1.22, OZ - CZ]).add('box', PINK, [DX, -.69, (Z + OZ) / 2], [X + CX, 1.22, OZ - Z]);
  b.add('box', DARK, [-X + .012, -.65, DZ], [.024, 1.3, Z - CZ]).add('box', DARK, [CX - .012, -.65, DZ], [.024, 1.3, Z - CZ]).add('box', DARK, [DX, -.65, CZ + .012], [X + CX, 1.3, .024]).add('box', DARK, [DX, -.65, Z - .012], [X + CX, 1.3, .024]).add('box', '#4f2743', [DX, -1.29, DZ], [X + CX, .02, Z - CZ]);
  const XS = [-X, DX, CX, -.26, .33, .92, 1.51, X], ZS = [-Z, -.883, -.367, CZ, DZ, Z]; for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) if (i > 1 || j < 3) b.add('box', (i + j) % 2 ? '#ffc4da' : '#ffdcea', [(XS[i] + XS[i + 1]) / 2, -.04, (ZS[j] + ZS[j + 1]) / 2], [XS[i + 1] - XS[i], .08, ZS[j + 1] - ZS[j]]);
  for (const k of [-1, 1]) b.add('box', GOLD, [0, -.03, k * (Z + OZ + .06) / 2], [OX * 2 + .12, .14, OZ - Z + .06]).add('box', GOLD, [k * (X + OX + .06) / 2, -.03, 0], [OX - X + .06, .14, OZ * 2 + .12]);
  b.add('box', GOLD, [CX, WALL - .03, DZ + .02], [.08, .06, Z - CZ + .04]).add('box', GOLD, [DX - .02, WALL - .03, CZ], [X + CX + .04, .06, .08]).add('cyl', GOLD, [CX, WALL / 2, CZ], [.045, WALL, .045]).add('box', GOLD, [CX, .02, DZ], [.1, .05, Z - CZ]).add('box', GOLD, [DX, .02, CZ], [X + CX, .05, .1]);
  b.add('box', '#ffffff', [DX, -1.38, OZ + .01], [1.5, 1.12, .1]).add('box', '#5a2c4b', [DX, -1.42, OZ + .04], [1.22, .88, .08]).add('box', GOLD, [DX, -1.93, OZ + .12], [1.56, .1, .3]).add('box', GOLD, [DX, -.84, OZ + .05], [1.56, .08, .14]);
  b.add('box', '#ffe6f0', [.95, -.5, OZ + .2], [2.2, .16, .5], [.25, 0, 0]).add('cyl', '#e8eef6', [.45, -.24, OZ + .22], [.045, .46, .045], [.2, 0, 0]).add('ball', '#ff4f6f', [.45, 0, OZ + .27], .14).add('cyl', GOLD, [1.45, -.38, OZ + .24], [.2, .1, .2], [.25, 0, 0]).add(SHAPES.heart, '#ffffff', [.95, -1.3, OZ + .02], .34).add(SHAPES.heart, GOLD, [.95, -1.3, OZ + .05], .24);
  /* 화면이 가로로 길면 구경꾼들이 발판에 올라서서 들여다본다 */
  if (!tall) for (const x of [-4.25, 4.3]) { b.add('box', POST, [x, FLOOR + .8, .2], [2.7, 1.6, 2.3]).add('box', '#ffffff', [x, STAGE - .06, .2], [2.86, .12, 2.46]); for (let k = -1; k < 2; k++) b.add(SHAPES.star, k ? '#ffffff' : GOLD, [x + k * .8, FLOOR + .85, 1.37], .26); }
}, 1.1);
// 유리 상자의 뼈대: 기둥, 무늬 있는 뒷벽, 위 테두리, 수레가 다니는 길, 간판 (지붕도 유리라서 위에서 들여다보인다)
const topGeo = () => make(u => {
  for (const x of [-1, 1]) for (const z of [-1, 1]) u.add('cyl', POST, [x * (X + .13), ROOF / 2, z * (Z + .13)], [.11, ROOF, .11]).add('ball', GOLD, [x * (X + .13), ROOF + .12, z * (Z + .13)], .13);
  u.add('box', '#fff0f7', [0, ROOF / 2, -Z - .1], [X * 2 + .2, ROOF, .14]); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) u.add(j % 2 ? SHAPES.heart : SHAPES.star, ['#ffd3e4', '#ffe9b0', '#d5ecff'][(i + j * 2) % 3], [(i - 2.5) * .74, .55 + j * .9, -Z - .025], .17);
  for (const k of [-1, 1]) u.add('box', GOLD, [0, ROOF, k * (Z + .13)], [X * 2 + .3, .12, .18]).add('box', GOLD, [k * (X + .13), ROOF, 0], [.18, .12, Z * 2 + .3]).add('box', STEEL, [0, TOP + .34, k * (Z - .05)], [X * 2, .07, .1]);
  u.add('box', '#ffffff', [0, ROOF + .5, -Z - .1], [3.5, .78, .1]).add('box', PINK, [0, ROOF + .5, -Z - .13], [3.7, .94, .08]); for (let k = 0; k < 7; k++) u.add(k % 2 ? SHAPES.heart : SHAPES.star, ['#ff6f91', '#ffb52e', '#4fb0ea', '#6cc25a'][k % 4], [(k - 3) * .48, ROOF + .5, -Z - .04], .16);
}, 1.1);
// 깜빡이는 전구: 둘로 나눠 번갈아 켠다
const lampGeo = odd => make(u => { for (let k = 0; k < 17; k++) if (k % 2 === odd) u.add('mini', '#ffffff', [(k - 8) * .27, ROOF, Z + .24], .055); for (let k = 0; k < 15; k++) if (k % 2 === odd) u.add('mini', '#ffffff', [(k - 7) * .25, ROOF + 1.02, -Z - .1], .06); }, 1);
// 집게: 종 모양 몸통(안쪽이 오목해서 인형 머리에 얹힌다)과 손가락. 손가락 마디는 물리와 똑같은 자리다 (바깥쪽 = z, 위 = y)
const bellGeo = () => make(b => {
  b.add('dome', HOT, [0, 0, 0], [.385, .3, .385]).add('disc', GOLD, [0, 0, 0], [.41, .07, .41]).add('disc', '#b9446f', [0, -.03, 0], [.33, .03, .33]).add('cyl', MILK, [0, .37, 0], [.105, .2, .105]).add('ball', GOLD, [0, .5, 0], [.1, .075, .1]);
  for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3, h = a + PI / 3; b.add('box', STEEL, [sin(a) * .37, .03, cos(a) * .37], [.17, .13, .1], [0, a, 0]).add(SHAPES.heart, '#ffffff', [sin(h) * .29, .19, cos(h) * .29], .1, [-.78, h, 0]); }
}, 1.6);
const fingerGeo = () => make(b => b.limb(STEEL, FING.map(([o, u], j) => [0, u, o, j > 3 ? .082 : j > 2 ? .066 : .06]), 20, 10).add('ball', HOT, [0, FING[4][1], FING[4][0]], .096).add('ball', GOLD, [0, 0, 0], .085), 1.4);
const cartGeo = () => make(b => b.add('box', HOT, [0, .16, 0], [.52, .36, .46]).add('box', MILK, [0, .16, 0], [.56, .12, .5]).add('cyl', STEEL, [0, -.06, 0], [.1, .1, .1]).add(SHAPES.star, GOLD, [0, .16, .26], .11), 1.4);
const bridgeGeo = () => make(b => { b.add('box', STEEL, [0, .25, 0], [.13, .1, Z * 2]); for (const k of [-1, 1]) b.add('box', HOT, [0, .31, k * (Z - .05)], [.36, .2, .17]); }, 1);
// 유리: 비스듬히 볼수록 뿌옇게 빛나고, 보는 자리에 따라 흐르는 빛줄기가 비친다
const GV = 'varying vec2 vU; varying vec3 vN, vW; void main(){ vU = uv; vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz; vN = normalize( mat3( modelMatrix ) * normal ); gl_Position = projectionMatrix * viewMatrix * w; }';
const GF = `varying vec2 vU; varying vec3 vN, vW; uniform vec2 uS; uniform float uA;
  void main(){ vec3 v = normalize( cameraPosition - vW ); float fr = pow( 1. - abs( dot( v, normalize( vN ) ) ), 3. ); vec2 p = vU * uS; float e = min( min( p.x, uS.x - p.x ), min( p.y, uS.y - p.y ) ), rim = 1. - smoothstep( 0., .07, e );
    float d = fract( ( p.x * .8 + p.y * .45 + v.x * 1.7 - v.y * 1.1 ) / 2.9 ), band = smoothstep( 0., .02, d ) * ( 1. - smoothstep( .13, .16, d ) ) + .6 * smoothstep( .24, .255, d ) * ( 1. - smoothstep( .285, .3, d ) );
    gl_FragColor = vec4( 1., 1., 1., ( .03 + fr * .5 + band * ( .05 + fr * .12 ) + rim * .16 ) * uA ); }`;
export default function start(c) {
  const h = c.hero, tall = tallNow(), Q = seeded(c.seed), P = c.sfx, st = tent(c, '#ff9cc2', { sky: '#ffe3ef', pale: '#fff6fa', y: FLOOR, z: -4.6 }), pop = pops(c), show = race(c), s = makeSim({ rnd: Q.r }), C = s.C, PL = s.PL, AT = s.AT, S = s.S;
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), B = new THREE.Matrix4(), q0 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), M = {}, DOOR = [DX, -1.42, OZ + .2];
  // 기계
  const bm = once(mesh(baseGeo(tall))); bm.receiveShadow = true; c.g.add(bm); const tm = once(mesh(topGeo())); tm.castShadow = false; tm.receiveShadow = true; c.g.add(tm);
  const lamps = [0, 1].map(k => { const m = own(new THREE.Mesh(lampGeo(k), new THREE.MeshBasicMaterial({ color: k ? '#e3b274' : '#fff7c4' }))); c.g.add(m); return m; });
  const pane = (w, hh, x, y, z, ry = 0, rx = 0, a = 1) => { const m = own(new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uS: { value: new THREE.Vector2(w, hh) }, uA: { value: a } }, vertexShader: GV, fragmentShader: GF }))); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.renderOrder = 6; c.g.add(m); };
  pane(X * 2 + .1, ROOF - .1, 0, ROOF / 2, Z + .05); pane(Z * 2 + .1, ROOF - .1, -X - .05, ROOF / 2, 0, PI / 2); pane(Z * 2 + .1, ROOF - .1, X + .05, ROOF / 2, 0, PI / 2); pane(X * 2 + .1, Z * 2 + .1, 0, ROOF - .07, 0, 0, -PI / 2, .7); pane(Z - CZ, WALL, CX, WALL / 2, DZ, PI / 2, 0, 1.5); pane(X + CX, WALL, DX, WALL / 2, CZ, 0, 0, 1.5);
  // 집게와 수레와 줄: 반들반들한 쇠와 플라스틱
  const shiny = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#6a6a6a' }), part = (k, f) => { const m = new THREE.Mesh(c.G3(k, f), shiny); m.castShadow = true; return m; };
  const claw = new THREE.Group(), spin = new THREE.Group(), fingers = s.AZ.map(a => { const g = new THREE.Group(), m = part('clawN_finger', fingerGeo); g.position.set(sin(a) * s.BR, 0, cos(a) * s.BR); g.rotation.y = a; g.add(m); spin.add(g); return m; }); spin.add(part('clawN_bell', bellGeo)); claw.add(spin); c.g.add(claw);
  const cart = part('clawN_cart', cartGeo), bridge = part('clawN_bridge', bridgeGeo); c.g.add(cart, bridge);
  // 줄: 관 한 덩어리(마디 12개, 둘레 여섯 모). 장면마다 꼭짓점을 옮겨서 휘어도 꺾여 보이지 않는다
  const RN = 12, RS = 6, RR = .026, RP = Array.from({ length: RN + 1 }, () => new THREE.Vector3()), ropeP = new Float32Array((RN + 1) * RS * 3), ropeN = new Float32Array((RN + 1) * RS * 3), ropeG = new THREE.BufferGeometry();
  { const ix = []; for (let i = 0; i < RN; i++) for (let j = 0; j < RS; j++) { const q = i * RS + j, r = i * RS + (j + 1) % RS; ix.push(q, r, q + RS, r, r + RS, q + RS); } ropeG.setIndex(ix); ropeG.setAttribute('position', new THREE.BufferAttribute(ropeP, 3)); ropeG.setAttribute('normal', new THREE.BufferAttribute(ropeN, 3)); }
  const rope = own(new THREE.Mesh(ropeG, plain('#8f7a95'))); rope.frustumCulled = false; c.g.add(rope);
  // 어디에 내려갈지 알려 주는 동그라미와 기둥
  const ringM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, depthTest: false }), ring = own(new THREE.Mesh(new THREE.RingGeometry(.25, .38, 36), ringM)), beam = own(new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .3, depthWrite: false }))); ring.rotation.x = -PI / 2; ring.renderOrder = 8; beam.renderOrder = 7; c.g.add(ring, beam);
  Object.assign(h, tall ? { x: 1.05, y: FLOOR, z: 2.6, a: PI + .25 } : { x: 3.55, y: STAGE, z: .85, a: -2.2 }); const pals = crowd(c, tall ? [[2.15, 2.3, -2.7, .9]] : [[-3.6, .75, .9], [-4.75, -.25, .7], [4.8, -.1, -.8]], tall ? FLOOR : STAGE);
  const ui = document.createElement('div'); ui.className = 'plu'; ui.innerHTML = '<div class="try"></div><div class="got"></div>'; c.ui.append(ui); const tryE = ui.firstChild, gotE = ui.lastChild, tries = () => { tryE.innerHTML = c.icon('heart') + `<span>${tr('{0}번', left)}</span>`; };
  const dolls = new Map(), fly = [], pend = new Set(), stat = { shots: 0, green: 0, ghit: 0, q: 0 };      /* stat: 시험이 읽는 셈 (누른 횟수, 초록에서 누른 횟수, 그 가운데 뽑은 횟수) */ let left = 6, streak = 0, n = 0, wave = 0, tx = C.tx, tz = C.tz, fired = false, lim = 1, end = 0, bt = 0, tip = 0, hint = 0, rating = 0, pressed = 0, over = 0, bump = 0, winT = 0, slack = 0, shut = 0, goal = null, blink = 0, hot = null, tone = -1; show(0); tries();
  // 인형: 물리의 공 셋(몸·머리·발)에 맞춰 그린다
  function addDoll(d) { const m = mesh(plushGeo(d.k, 1.05)); m.receiveShadow = true; if (d.gold) { const cr = mesh(c.G3('claw_crown', () => make(b => { b.add('cyl', '#ffc933', [0, 0, 0], [.26, .14, .26]); for (let q = 0; q < 5; q++) b.add('cone', '#ffc933', [sin(q * 1.257) * .22, .15, cos(q * 1.257) * .22], [.09, .22, .09]).add('mini', '#ff6f91', [sin(q * 1.257) * .22, .27, cos(q * 1.257) * .22], .045); }, 1.4))); cr.position.set(0, 1.82, .05); m.add(cr); } c.g.add(m); c.thin(m); dolls.set(d, { m, sq: 0 }); }
  function pour(N) { const L = KS.map(k => [Q.r(0, 1), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]); for (let i = 0; i < N; i++) s.pour(L[i % L.length], { gold: i === N - 1 }); wave++; }
  const pouring = () => s.Q.length > 0 || s.D.some(d => d.fresh && !d.zz && !d.out), calm = () => s.D.every(d => d.zz || d.out);
  function press(auto) { if (C.mode !== 'move' || end || left <= 0 || !auto && pouring()) return; rating = s.rate(tx, tz, SNAP); if (!s.press(SNAP)) return; left--; tries(); lim = 1; pressed = 1; stat.q = rating; stat.shots++; if (rating > 1) stat.green++; }
  function won(d, mine) {
    const r = dolls.get(d); dolls.delete(d); s.remove(d); if (!r) return; if (!mine && (!pressed || pouring())) { s.pour(d.k, { gold: d.gold }); r.m.removeFromParent(); return; }      /* 쏟다가 저절로 빠진 인형은 다시 넣는다 */
    fly.push({ m: r.m, t: 0, v: -3, gold: d.gold }); n++; if (mine && stat.q > 1) { stat.q = 0; stat.ghit++; } show(n); c.star(3, true); P.win(); P.chirp?.(); P.tremble?.(30); h.cheer = 1.4; pals.cheer(1); st.party = 1.5; winT = 1.5; const first = c.toy(d.k), name = tr(PLUSH[d.k][0]); shout(c, first ? tr('새 인형! {0}', name) : tr('{0}을 뽑았어요!', name)); c.burst(DOOR[0], -.9, DOOR[2] + .3, 26, 'heart', RAIN, 5, .24);
    const im = new Image(); im.alt = ''; im.src = c.pic('d', 't_' + d.k); gotE.append(im); while (gotE.children.length > (tall ? 10 : 8)) gotE.firstChild.remove(); if (!mine) pop.add(DX, 1.9, Z, tr('덤으로 하나 더!'), 'gold');
    pend.delete(d); streak++; if (streak > 1) pop.add(DX, 2.6, DZ, tr('{0}번 연속!', streak), 'love');
    let g = 0; if (d.gold) g += 2; if (streak % 3 === 0) g++; if (g) { left = min(9, left + g); tries(); pop.add(DX + .6, .5, OZ + .2, tr('기회 +{0}', g), 'big'); P.friend(5); } if (!tip) { tip = 1; c.after(2.2, () => !end && c.hint(tr('뽑은 인형은 마을 꾸미기의 「말랑 인형」 칸에 있어요!'), 4)); }
  }
  // 물리에서 일어난 일을 소리와 글로 알린다
  function on(e) {
    const k = e[0];
    if (k === 'pour') addDoll(e[1]); else if (k === 'open') P.pop(); else if (k === 'land') { P.knock(e[1] ? 1 : 0); if (e[1] > 1) P.soft(55, .2); P.tremble?.(e[1] > 1 ? 14 : 8); bump = e[1] > 1 ? .09 : .05; }
    else if (k === 'lift') { if (e[1]) { if (rating === 2) { pop.add(C.x, C.y + 1.1, C.z, tr('딱 잡았어요!'), 'gold'); c.burst(C.x, C.y - .3, C.z, 14, 'star', ['#ffd24a', '#ffffff'], 4, .18); } else pop.add(C.x, C.y + 1.1, C.z, tr('아슬아슬…'), 'bad'); } }
    else if (k === 'got') { P.bloom(); P.tremble?.(20); for (const d of e[1]) pend.add(d); if (e[1].length > 1) { shout(c, tr('두 개를 한 번에!')); h.cheer = 1; } } else if (k === 'slip') { P.no(); shout(c, tr('앗, 놓쳤어요!')); h.cheer = 0; } else if (k === 'release') P.pop(); else if (k === 'won') won(e[1], e[2]);
    else if (k === 'lost') streak = 0; else if (k === 'miss') { streak = 0; P.no(); if (!hint && rating < 2 && !n) { hint = 1; c.hint(tr('초록 동그라미일 때 내리면 잘 잡혀요!'), 4); } } else if (k === 'end') { tx = C.tx; tz = C.tz; rating = 0; lim = 1; over = .01; for (const d of pend) d.late = 1.4; }
  }
  function finish() { end = .01; shout(c, n ? tr('인형 {0}개를 뽑았어요!', n) : tr('다음엔 꼭 뽑아요!')); if (n) P.cheer(); h.cheer = n ? 9 : 0; c.time(null); c.finish(n); }
  function draw(dt, T) {
    for (const [d, r] of dolls) {
      s.pose(d, M); const a = d.p[0], g = d.grip > 0, sq = r.sq = ease(r.sq, min(.14, d.sq), 16, dt), t0 = clamp(M.st, .86, 1.2), sy = S * t0 * (g ? 1 + sq * .5 : 1 - sq * .45), w = S * (g ? 1 - sq * .4 : 1 + sq * .3) / sqrt(t0) * (d === hot ? 1.03 + sin(T * 9) * .03 : 1), m = r.m;
      m.position.set(a.x - M.ux * .5 * sy, a.y - M.uy * .5 * sy, a.z - M.uz * .5 * sy); B.makeBasis(v1.set(M.sx, M.sy, M.sz), v2.set(M.ux, M.uy, M.uz), v3.set(M.fx, M.fy, M.fz)); m.quaternion.setFromRotationMatrix(B); m.scale.set(w, sy, w);
      if (d.gold && Math.random() < dt * 4) c.burst(a.x + rnd(-.3, .3), a.y + rnd(0, .7), a.z + .3, 1, 'star', ['#ffe27a', '#ffffff'], .7, .11);
    }
    // 집게는 줄 방향으로 기운다. 손가락은 저마다 닿는 만큼만 오므라든다
    const ex = 1 - C.ux * C.ux, ey = -C.ux * C.uy, ez = -C.ux * C.uz, el = hypot(ex, ey, ez) || 1; v1.set(ex / el, ey / el, ez / el); v2.set(C.ux, C.uy, C.uz); v3.crossVectors(v1, v2); B.makeBasis(v1, v2, v3); claw.quaternion.setFromRotationMatrix(B); claw.position.set(C.x, C.y, C.z); spin.rotation.y = C.yaw; for (let i = 0; i < 3; i++) fingers[i].rotation.x = -C.o[i];
    cart.position.set(C.cx, TOP, C.cz); bridge.position.set(C.cx, TOP, 0);
    // 줄: 집게가 인형에 얹혀 줄이 남으면 옆으로 휜다
    slack = ease(slack, C.slack, 18, dt); const ax = C.cx, ay = TOP - .1, az = C.cz, bx = C.x + C.ux * KNOT, by = C.y + C.uy * KNOT, bz = C.z + C.uz * KNOT, bow = sqrt(max(0, .377 * hypot(bx - ax, by - ay, bz - az) * slack));
    for (let i = 0; i <= RN; i++) { const t = i / RN, k = 28.9 * t * t * t * (1 - t) * (1 - t) * bow; RP[i].set(mix(ax, bx, t) + k * .8, mix(ay, by, t), mix(az, bz, t) - k * .6); }      /* 남은 줄은 아래쪽에 몰려 휘고, 매듭에는 곧게 들어간다 */
    for (let i = 0, o = 0; i <= RN; i++) {      /* 마디마다 줄이 가는 쪽(v1)에 수직인 두 방향(v2, v3)을 잡아 둘레를 두른다 */
      v1.subVectors(RP[min(RN, i + 1)], RP[max(0, i - 1)]).normalize(); v2.set(v1.y, -v1.x, 0); if (v2.lengthSq() < 1e-6) v2.set(1, 0, 0); v2.normalize(); v3.crossVectors(v1, v2); const at = RP[i];
      for (let j = 0; j < RS; j++, o += 3) { const q = j / RS * TAU, cq = cos(q), sq = sin(q), nx = v2.x * cq + v3.x * sq, ny = v2.y * cq + v3.y * sq, nz = v2.z * cq + v3.z * sq; ropeN[o] = nx; ropeN[o + 1] = ny; ropeN[o + 2] = nz; ropeP[o] = at.x + nx * RR; ropeP[o + 1] = at.y + ny * RR; ropeP[o + 2] = at.z + nz * RR; }
    }
    ropeG.attributes.position.needsUpdate = ropeG.attributes.normal.needsUpdate = true;
    // 동그라미: 초록 = 딱 맞는 자리, 노랑 = 아슬아슬, 흰색 = 잘 안 잡히는 자리 (손가락에 우연히 걸릴 때만)
    const aim = C.mode === 'move' && !end && left > 0; ring.visible = beam.visible = aim; hot = null;
    if (aim) { const busy = pouring(), q = busy ? 0 : s.rate(tx, tz, SNAP); if (busy) s.spot(tx, tz); const x = AT[0], z = AT[1], top = max(0, s.under(x, z).top), y1 = max(top + .2, C.y - .62); if (q) hot = PL.p.d; ringM.color.set(q === 2 ? '#3fd06a' : q ? '#ffc93a' : '#ffffff'); ringM.opacity = busy ? .4 : .95; ring.position.set(x, top + .05, z); ring.scale.setScalar(q === 2 ? 1.12 + sin(T * 12) * .1 : 1); beam.position.set(x, (top + y1) / 2, z); beam.scale.set(1, y1 - top, 1); beam.material.color.copy(ringM.color); }
    if ((blink += dt * (st.party > 0 ? 3 : 1)) > .45) { blink = 0; const m = lamps[0].material; lamps[0].material = lamps[1].material; lamps[1].material = m; }
    // 뽑은 인형: 구멍 속으로 떨어졌다가 문으로 튀어나와 주인공에게 간다
    for (let i = fly.length - 1; i >= 0; i--) {
      const q = fly[i], m = q.m; q.t += dt;
      if (q.t < .32) { q.v -= 20 * dt; m.position.y += q.v * dt; m.position.x += (DX - m.position.x) * min(1, dt * 5); m.position.z += (DZ - m.position.z) * min(1, dt * 5); if (m.position.y < -2.4) m.visible = false; }
      else { if (!q.out) { q.out = 1; m.visible = true; P.boing?.(); } const e = min(1, (q.t - .32) / .75), k = e * e * (3 - 2 * e); m.position.set(mix(DOOR[0], h.x - .45, k), mix(DOOR[1], (h.y || 0) + 1.1, k) + sin(e * PI) * 1.2, mix(DOOR[2], h.z + .15, k)); m.quaternion.slerp(q0.setFromAxisAngle(UP, sin(q.t * 5) * .3), min(1, dt * 8)); m.scale.setScalar(S * min(1, .45 + e * 1.6) * (q.t > 1.9 ? max(.001, 1 - (q.t - 1.9) * 4) : 1)); }
      if (q.gold && Math.random() < dt * 12) c.burst(m.position.x, m.position.y + .5, m.position.z, 1, 'star', ['#ffe27a', '#ffffff'], .7, .11); if (q.t > 2.15) { m.removeFromParent(); fly.splice(i, 1); }
    }
  }
  pour(N0); for (let k = 0; k < 40; k++) { s.step(1 / 60); s.EV.splice(0).forEach(on); } draw(1 / 60, 0);
  return {
    tall: 40, wide: 34, camK: 4.5, outro: 2.4,
    step(dt, T) {
      st.party = max(0, st.party - dt); st.step(dt, T); pop.step(dt); pals.step(dt); h.sp = 0; bump *= exp(-dt * 9); winT = max(0, winT - dt); if (end) end += dt; const f = c.input.fire; if (f && !fired) press(); fired = f; if (!end) c.fill(lim, lim < .3);
      if (C.mode === 'move' && !end) { if (left > 0 && !pouring()) { lim -= dt / max(3.5, 14 - n * .6); if (lim <= 0) { lim = 1; press(true); } } tx = clamp(tx + c.input.x * dt * 2.6, -s.LX, s.LX); tz = clamp(tz + c.input.y * dt * 2.6, -s.LZ, s.LZ); s.aim(tx, tz); tx = C.tx; tz = C.tz; }
      s.step(dt); for (const e of s.EV.splice(0)) on(e);
      for (const d of pend) if (d.late && (d.late -= dt) <= 0) { pend.delete(d); streak = 0; }      /* 놓았는데 구멍에 안 들어간 인형 */
      const sh = C.mode === 'grip' && C.shut; if (sh && !shut) C.on > .5 ? P.squeak() : P.knock(3); shut = sh;
      /* 내려갈 때는 음이 내려가고, 인형을 잡고 올라올 때는 음이 올라간다 */
      if (C.mode === 'down' || C.mode === 'up' && s.caught().length) { const k = clamp(Math.round((C.y - .5) * 3.2), 0, 11); if (k !== tone) { tone = k; P.soft(SCALE[k], .16); } } else tone = -1;
      if (!end && C.mode === 'move') { if (left > 0) { over = 0; if (!s.Q.length && s.D.length <= LOW) { pour(ADD); shout(c, tr('새 인형이 쏟아져요!')); P.flush?.(); } } else if (over && (calm() && !fly.length || (over += dt) > 3)) finish(); }
      draw(dt, T);
    },
    // 겨냥할 때는 상자가 다 보이게, 집게가 내려갈 때는 집게 쪽으로 다가가서, 인형이 빠지면 문 쪽을 내려다본다
    view(l, e, tl = tall, asp = c.cam.aspect) {
      const f = tan(c.cam.fov * PI / 360), m = C.mode, az = C.cx * .07; let x = C.cx * .12, y = tl ? 2.25 : 2.62, z = 0, d = tl ? max(5.5 / 2 / (f * asp), 10.6 / 2 / f) : max(9.8 / 2 / (f * asp), 6.9 / 2 / f), a = tl ? .35 : .24;
      if (end) y -= tl ? .3 : .6; else if (m === 'down' || m === 'grip' || m === 'up') { x = mix(x, C.x, .7); y = mix(y, clamp(C.y - .55, 1.1, 2.9), .8); z = C.z * .3; d *= tl ? .7 : .66; a += m === 'up' ? -.05 : tl ? .12 : .22; }      /* 내려가서 쥘 때는 위에서 내려다봐야 앞줄 인형에 덜 가린다 */
      else if (m === 'carry') { x = mix(x, (C.x + s.DROP[0]) / 2, .6); y = mix(y, 2.5, .6); d *= .82; } else if (m === 'lower' || m === 'release') { x = mix(x, DX + .2, .75); y = mix(y, 1.7, .75); z = .3; d *= .72; } else if (winT > 0) { y -= tl ? 1 : 1.5; d *= .97; }
      l.set(x, y - bump, z); e.set(x + sin(az) * cos(a) * d, y - bump + sin(a) * d, z + cos(az) * cos(a) * d);
    },
    down(px, py) { this.last = [px, py]; }, drag(px, py) { if (!this.last || C.mode !== 'move' || end) return; const a = c.project(0, 1.5, 0), b = c.project(1, 1.5, 0), u = max(20, b[0] - a[0]); tx = clamp(tx + (px - this.last[0]) / u * 1.15, -s.LX, s.LX); tz = clamp(tz + (py - this.last[1]) / u * 1.5, -s.LZ, s.LZ); this.last = [px, py]; }, up() { this.last = null; },
    peek: () => ({ n, left, mode: C.mode, dolls: s.D.length, wave, lim: +lim.toFixed(2), streak, aim: [tx, tz], ...stat }),
    // 혼자 해 보기: 초록 자리를 찾아 가서 내린다 (초록이 없으면 노랑, 그것도 없으면 아무 데나). __miss 만큼 일부러 빗나가게 겨냥한다
    bot(dt) {
      if (C.mode !== 'move' || end || left <= 0 || pouring()) { bt = 0; goal = null; return {}; } bt += dt;
      if (!goal) { const G = [], Y = [], e = window.__miss || 0; for (let x = -s.LX; x <= s.LX; x += .1) for (let z = -s.LZ; z <= s.LZ; z += .1) { const q = s.rate(x, z, SNAP); if (q > 1) G.push([x, z]); else if (q) Y.push([x, z]); } const L = G.length ? G : Y.length ? Y : [[rnd(-s.LX, s.LX), rnd(-s.LZ, s.LZ)]], p = L[rnd(L.length) | 0]; s.spot(p[0], p[1], SNAP); goal = [AT[0] + rnd(-e, e), AT[1] + rnd(-e, e)]; }      /* 집게가 실제로 설 자리 (구멍 위로는 못 간다) */
      const gx = clamp(goal[0], -s.LX, s.LX) - tx, gz = clamp(goal[1], -s.LZ, s.LZ) - tz, gl = hypot(gx, gz), gv = min(1, 2.6 * dt / (gl || 1)); tx += gx * gv; tz += gz * gv; const at = (gl < .01 || bt > 2.5) && hypot(C.tx - C.cx, C.tz - C.cz) < .03 && hypot(C.cvx, C.cvz) < .2 && bt > .7; if (at) { bt = 0; goal = null; } return { fire: at };
    },
    dispose() { pop.clear(); shiny.dispose(); },
  };
}
