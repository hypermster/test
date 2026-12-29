// 마을 박물관: 낚은 물고기가 헤엄치는 수족관, 곤충 온실, 보물 방, 뼈를 하나씩 맞추는 공룡. 손님이 오면 보고 싶어 하는 전시물로 데려간다
import { SCR } from '../size.js';
import { wideOf } from '../adv/kit.js';
import * as THREE from '../vendor/three.module.min.js';
import { MAT, ANIMALS, DECOS } from '../models.js';
import { land } from '../lush.js';
import { music } from '../sound.js';
import { tr, has as josa } from '../lang.js';
import { dayNo } from '../daily.js';
import { POND, pondGeo } from './fish.js';
import { GEMS, SETS, gemGeo } from './gems.js';
import { PLUSH, plushGeo } from './plush.js';
import { BUGS, bugMesh } from '../bugs.js';
import { INDOOR } from '../shop/indoor.js';
import { build, HALLS, hallAt, TANK, DINO, DOOR, DESK, CRATE, POOL, TREE, WALLS, SETC, slotAt, plushAt, CASES, LO, HI, HW, H, B, F, TIDE, SWIM, BONES, boneGeo, jawGeo, BONEM, GHOSTM, GLOWM, newStar, chest } from './museart.js';
import { doorGeo, blob } from '../rooms.js';
const { sin, cos, abs, hypot, min, max, PI, atan2 } = Math, T17 = Math.tan(17 * PI / 180), clamp = (v, a, b) => max(a, min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const RAIN = ['#ff7f7a', '#ffb04d', '#ffe27a', '#8fd68a', '#7fc8f0', '#b79af0'], SETP = { fish: POND, bug: BUGS, gem: GEMS }, TH = { fish: 'fi', bug: 'b', gem: 'ge' }, HALL = { fish: 0, bug: 2, gem: 3 }, LANE = .15, YAW = -.42, SIZE = 1.12;
export const NEED = [0, 2, 5, 9, 14, 20, 28, 38, 50], MUSEPRIZE = () => Object.keys(DECOS).filter(k => /^muse:/.test(DECOS[k][3])).map(k => [k, +DECOS[k][3].slice(5)]).sort((a, b) => a[1] - b[1]);
const LOAN = { fish: ['minnow', 'goldfish', 'carp', 'puffer', 'berry'], bug: ['white', 'lady', 'bee', 'tiger', 'snail'], gem: ['acorn', 'marble', 'conch', 'tooth', 'spoon', 'rock'] };
const SHADE = new THREE.MeshLambertMaterial({ color: '#8d7fa6' }), PARENT = [-1, -1, -1, 2, 2, 4, 2, 2, 7];
/* 손님이 하는 말 */
const ASK = { photo: '공룡 앞에서 사진을 찍고 싶어요!', feed: '물고기에게 밥을 주고 싶어요!', land: '머리에 나비가 앉으면 좋겠어요!', lost: '엄마를 잃어버렸어요. 나랑 똑같이 생겼어요!', thief: '앗! 강아지가 공룡 뼈를 물고 갔어요!' };
const WOW = ['우아, 바로 이거예요!', '와, 정말 보고 싶었어요!', '예쁘다! 고마워요!', '찾았다! 최고예요!'], NOPE = ['음, 이게 아니에요.', '어? 조금 달라요.', '비슷한데 아니에요.'];
const CHAT = { fish: ['물고기가 나를 봤어!', '물속이 반짝반짝해.', '나도 헤엄치고 싶다.'], hall: ['공룡이 진짜 크다!', '이빨 좀 봐!', '박물관은 정말 재미있어.'], bug: ['쉿, 나비가 날아왔어.', '꽃향기가 나!', '무당벌레 점을 세어 볼까?'], gem: ['반짝반짝 눈부셔!', '나도 보물 찾고 싶어.', '이건 누가 찾았을까?'] };

export function makeMuseum(c) {
  const { S, $, hero, sfx, burst, hint, save, icon, thumb, modal, input, project, turn, jump } = c;
  let G = null, out = null, live = false, T = 0, day = 0, walk = null, box = null, ui = {}, fish = [], bugs = [], gems = [], E = [], food = [], pals = [], boss = null, door = null, D = null, bn = null, crate = null, run = null, run1 = null, cx = 0, half = 6, wasSh = null, finger = null, plateT = 0, still = 0, perch = null, dance = 0, showT = 0, plateX = 0, tallN = false, glowT = 0, chatT = 0, marks = [], bub = 0, waitB = 0, thief = null, mom = null, shot = '', later = [];
  const v = new THREE.Vector3(), q3 = new THREE.Quaternion(), M = () => S.muse, own = (t, k) => !!(t === 'fish' ? S.fish[k] : t === 'bug' ? S.bug[k] : S.dig?.n?.[k]), count = t => Object.keys(SETP[t]).filter(k => own(t, k)).length, total = () => count('fish') + count('bug') + count('gem'), ready = () => NEED.filter(n => n <= total()).length, quiet = () => c.sheet() !== null || !$('modal').hidden, nameOf = k => S.names[k] || ANIMALS[k].name, exName = e => tr(SETP[e.t][e.k][0]), fact = e => tr(SETP[e.t][e.k][e.t === 'fish' ? 5 : e.t === 'bug' ? 6 : 3]);
  const say = (a, s, n = 3) => { if (!a?.tag) return; a.tag.textContent = s; a.say = n; }, after = (t, f) => later.push({ t, f }), hallX = i => HALLS[i].x, hereHall = () => hallAt(hero.x);

  /* ---------- 들어가고 나오기 ---------- */
  function start() {
    c.fall.visible = false; S.muse ??= { b: 0, v: {}, g: 0, d: 0, n: 0, tip: 0 }; land.m = null; G = c.world(); live = true; T = 0; const h = new Date().getHours(); day = h >= 21 || h < 5 ? 2 : h >= 18 || h < 6 ? 1 : 0; walk = run = run1 = finger = perch = bn = crate = thief = mom = null; fish = []; bugs = []; gems = []; E = []; food = []; pals = []; marks = []; later = []; still = dance = showT = 0; shot = ''; waitB = 2.4; chatT = 5;
    out = build(c, day); G.add(out.g); if (c.look) { const sh = new THREE.Group(); for (const x of [LO + HW * .5, LO + HW * 1.5, LO + HW * 3.5]) { const m = c.look.mirror.floor(new THREE.PlaneGeometry(HW, F - B).rotateX(-Math.PI / 2)); m.position.set(x - LO - HW * 2, .012, (F + B) / 2); sh.add(m); } sh.position.x = LO + HW * 2; G.add(sh); c.look.pool = { o: sh, r: 32, y: 0, k: .55, every: 2 }; } door = new THREE.Mesh(c.G3('hdoor', doorGeo), MAT.soft); door.position.set(DOOR[0], 0, DOOR[1]); door.receiveShadow = true; out.halls[1].add(door);
    fillTank(); fillGreen(); fillCases(); buildDino();
    Object.assign(hero, { x: DOOR[0] + 1.25, y: 0, z: .9, a: .5, sp: 0, throwT: 0, cheer: 1, sit: null, eff: null, up: 0 }); hero.tag = c.bubble(''); hero.tag.classList.add('talk'); hero.say = 0;
    const s = c.sun.shadow.camera; wasSh ??= [s.left, s.right, s.top, s.bottom]; [s.left, s.right, s.top, s.bottom] = [-14, 14, 13, -11]; s.updateProjectionMatrix();
    page(); folk(); music('muse'); const n = total(), fresh = E.filter(e => e.own && !M().v[e.t + e.k]).length;
    if (!(M().tip & 1)) { M().tip |= 1; save(); hint(tr('마을 박물관이에요! 낚은 물고기와 만난 곤충, 찾은 보물이 여기 다 모여 있어요.'), 6); } else if (fresh) hint(tr('새로 온 전시물이 {0}개 있어요! 금색 별을 찾아 눌러 봐요.', fresh), 5); return n;
  }
  function leave() {
    if (!live) return; live = false; stopRun(true); box?.remove(); box = null; document.body.classList.remove('inmuse', 'museask'); const s = c.sun.shadow.camera; if (wasSh) { [s.left, s.right, s.top, s.bottom] = wasSh; s.updateProjectionMatrix(); } G.traverse(o => { if (o.userData.mat) o.material.dispose(); }); if (hero.m) hero.m.g.rotation.set(0, hero.a, 0); hero.y = 0; hero.up = 0; pals = []; boss = null; fish = []; bugs = []; gems = []; E = []; D = G = out = null; save();
  }

  /* ---------- 전시물 ---------- */
  function shown(t) { const all = Object.keys(SETP[t]), mine = all.filter(k => own(t, k)), loan = mine.length < 7 ? LOAN[t].filter(k => !own(t, k)).slice(0, max(4, 7 - mine.length)) : []; return [mine, loan]; }
  const item = (t, k, o) => { const e = { t, k, own: own(t, k), ...o }; E.push(e); if (e.own && !M().v[t + k]) { const m = newStar(); m.scale.setScalar(.17); m.userData.e = e; out.halls[HALL[t]].add(m); marks.push(m); } return e; };
  function fillTank() {
    const [mine, loan] = shown('fish'); [...mine, ...loan].forEach((k, i) => { const P = POND[k], cm = (S.fish[k]?.[1] || (P[2] + P[3]) / 2), s = clamp(.5 + cm / 105, .56, 1.45), m = new THREE.Mesh(pondGeo(k), SWIM); m.castShadow = false; out.halls[0].add(m); const f = item('fish', k, { m, s, len: P[6].l * s, x: rnd(TANK.x0 + 1.4, TANK.x1 - 1.4), y: rnd(TANK.y0 + .9, TANK.y1 - .8), z: rnd(TANK.z0 + .8, TANK.z1 - .5), a: pick([-1, 1]) * PI / 2, sp: .6, v: rnd(.55, 1) * (k === 'minnow' ? 1.6 : k === 'king' ? .6 : 1), tm: rnd(0, 3), lean: 0, eat: 0 }); m.scale.setScalar(s); aim(f); fish.push(f); });
  }
  const aim = f => { const w = 1 + f.len; f.tx = clamp(f.x + pick([-1, 1]) * rnd(2.5, 8), TANK.x0 + w, TANK.x1 - w); f.ty = rnd(TANK.y0 + .55 + f.len * .35, TANK.y1 - .55 - f.len * .25); f.tz = rnd(TANK.z0 + .6, TANK.z1 - .42); f.tm = rnd(3, 8); };
  // 곤충이 기어 다니는 자리 [x, y, z, 반지름]
  const PERCH = [[8.5, 0, 1.6, .8], [12.8, 0, 1.9, .9], [15.6, 0, .6, 1], [9.6, .66, B + 1.18, .5], [14.4, .66, B + 1.2, .7], [16.4, .66, B + 1.18, .5], [18.9, .66, B + 1.2, .6], [20.2, 0, 2.7, .4], [10.4, 0, .1, .8], [17, 0, 2.6, .6], [13.4, 0, -1.4, .7], [16.8, 0, -1.3, .8], [8, 0, -1.7, .5], [19.8, 0, -1.6, .5]];
  function fillGreen() {
    let [mine, loan] = shown('bug'); mine = [...mine].sort((a, b) => !!M().v['bug' + a] - !!M().v['bug' + b] || Math.random() - .5).slice(0, 26); let w = 0; shuffle([...mine, ...loan]).forEach(k => { const g = bugMesh(k), mv = BUGS[k][4], P = PERCH[w % PERCH.length], s = 1.15 + BUGS[k][2] * .08; out.halls[2].add(g); g.scale.setScalar(s); const e = item('bug', k, { m: g, s, len: .6 * s, fly: mv === 'fly', hop: mv === 'hop', flap: g.userData.flap || 14, w: g.userData.w, x: rnd(8.2, 19.8), y: 1.4, z: rnd(-2, 1.4), a: rnd(0, 6), tm: rnd(0, 9), p: rnd(0, 6.28), rest: 0, P }); if (!e.fly) { w++; if (/stride|dive/.test(k)) e.P = [POOL[0], .13, POOL[1], .55]; e.x = e.P[0]; e.z = e.P[2]; e.y = e.P[1]; } bugs.push(e); });
  }
  function fillCases() {
    const [, loan] = shown('gem'); Object.keys(GEMS).forEach((k, i) => { const set = GEMS[k][1], n = i % 4, p = slotAt(set, n), on = own('gem', k) || loan.includes(k), m = new THREE.Mesh(gemGeo(k), on ? MAT.soft : SHADE); m.position.set(...p); m.scale.setScalar(.72); out.halls[3].add(m); const e = on ? item('gem', k, { m, s: .72, len: .9, x: p[0], y: p[1], z: p[2], t0: i, spin: 0 }) : { t: 'gem', k, m, hid: true, x: p[0], y: p[1], z: p[2], t0: i, spin: 0, len: .9 }; if (!on) E.push(e); gems.push(e); });
    SETS.forEach((_, i) => { out.lamps[i].visible = Object.keys(GEMS).filter(k => GEMS[k][1] === i).every(k => own('gem', k)); });
    Object.keys(PLUSH).forEach((k, i) => { const on = !!S.gift['toy:' + k], m = new THREE.Mesh(plushGeo(k), on ? MAT.soft : SHADE), p = plushAt(i); m.position.set(p[0], p[1] - .05, p[2]); m.scale.setScalar(.6); m.rotation.y = sin(i * 3) * .2; m.castShadow = on; out.halls[3].add(m); E.push({ t: 'toy', k, m, hid: !on, x: p[0], y: p[1] + .55, z: p[2], len: 1, spin: 0, base: m.rotation.y }); });
  }

  /* ---------- 공룡 ---------- */
  function buildDino() {
    const root = new THREE.Group(), N = []; root.position.set(...DINO); root.rotation.y = YAW; root.scale.setScalar(SIZE); out.halls[1].add(root); D = { root, N, S: [], O: [], jaw: null, wake: 0, roar: 0, look: 0, tap: 0 };
    BONES.forEach((b, i) => { const g = new THREE.Group(), p = PARENT[i], P = p < 0 ? [0, 0, 0] : BONES[p].at; g.position.set(b.at[0] - P[0], b.at[1] - P[1], b.at[2] - P[2]); g.userData.y = g.position.y; (p < 0 ? root : N[p]).add(g); N.push(g); const parts = [[boneGeo(i), g]]; if (b.jaw) { const j = new THREE.Group(); j.position.set(b.jaw[0] - b.at[0], b.jaw[1] - b.at[1], b.jaw[2] - b.at[2]); g.add(j); D.jaw = j; parts.push([jawGeo(), j]); } const S1 = [], O1 = []; for (const [q, o] of parts) { const m = new THREE.Mesh(q, BONEM), n = new THREE.Mesh(q, GHOSTM); m.castShadow = m.receiveShadow = true; n.renderOrder = 3; o.add(m, n); S1.push(m); O1.push(n); } D.S.push(S1); D.O.push(O1); });
    bones();
  }
  const bones = () => BONES.forEach((_, i) => { for (const m of D.S[i]) m.visible = i < M().b; for (const m of D.O[i]) { m.visible = i >= M().b; m.material = GHOSTM; } });
  const centre = i => { D.root.updateWorldMatrix(true, true); return v.copy(boneGeo(i).boundingSphere.center).applyMatrix4(D.N[i].matrixWorld).clone(); };
  function dropCrate() { if (crate || bn || M().b >= ready() || M().b > 8) return; const g = new THREE.Group(), m = new THREE.Mesh(c.G3('mu_box', chest), MAT.soft), b = blob(1.1, .8); m.castShadow = true; g.add(m, b); g.position.set(CRATE[0], 3.6, CRATE[1]); g.scale.setScalar(1.15); out.halls[1].add(g); crate = { g, y: 3.6, vy: 0, on: false, tag: c.bubble(''), t: 0 }; crate.tag.className = 'tag mbang'; crate.tag.innerHTML = '<b>!</b>'; }
  function openCrate() {
    if (!crate || bn) return; const i = M().b, k = crate; crate = null; k.tag.remove(); sfx.cheer(); burst(CRATE[0], 1, CRATE[1], 18, 'star', RAIN, 4); k.g.removeFromParent(); walk = null; const g = new THREE.Group(), S1 = boneGeo(i).boundingSphere, m = new THREE.Mesh(boneGeo(i), BONEM); m.castShadow = true; m.position.copy(S1.center).negate(); g.add(m); if (BONES[i].jaw) { const j = new THREE.Mesh(jawGeo(), BONEM), a = BONES[i]; j.position.set(a.jaw[0] - a.at[0], a.jaw[1] - a.at[1], a.jaw[2] - a.at[2]).sub(S1.center); g.add(j); } g.rotation.y = YAW; g.scale.setScalar(SIZE); g.position.set(CRATE[0], 1, CRATE[1]); G.add(g); bn = { i, g, r: S1.radius * SIZE, home: new THREE.Vector3(tallN ? .3 : -2.9, tallN ? -.05 : 1.5, tallN ? 3.9 : 2), st: 'idle', t: 0, to: centre(i), miss: 0 }; for (const n of D.O[i]) n.material = GLOWM;
    hint(tr('「{0}」 조각을 끌어서 반짝이는 자리에 놓아 봐요!', tr(BONES[i].name)), 6); hero.x = tallN ? -2.7 : -4.6; hero.z = 1.1; face(DINO[0], DINO[2]); hero.sp = 0; hush(); aside(); refresh();
  }
  function snapBone() {
    const b = bn, i = b.i; bn = null; b.g.removeFromParent(); M().b = i + 1; bones(); D.tap = .9; showT = 2.6; sfx.knock(2); after(.12, () => sfx.bloom()); burst(b.to.x, b.to.y, b.to.z + .5, 26, 'star', RAIN, 5); burst(b.to.x, b.to.y, b.to.z + .4, 12, 'puff', ['#fff4dc', '#ffffff'], 2.6, .22); hero.cheer = 1.2; pals.forEach(a => abs(a.x) < 7 && jump(a)); c.addStars(5); save(); waitB = 2.2; refresh(); signs();
    if (M().b === 9) after(1.3, awake); else hint(tr('딱 맞았어요! 공룡 뼈 {0}/9', M().b), 3);
  }
  function awake() { D.wake = 7.5; dance = 7.5; sfx.thunder(); sfx.boom(2); D.roar = 1.6; hint(tr('크아앙! 공룡이 깨어났어요!'), 4); pals.forEach(jump); for (let k = 0; k < 6; k++) after(.5 + k * .8, () => { burst(DINO[0] + rnd(-3, 3), rnd(2, 5), -.8, 18, pick(['star', 'heart']), RAIN, 4.6); sfx.note([60, 64, 67, 72, 76, 79][k], .3); }); after(7.6, () => { if (S.gift['bones:9']) return; const k = Object.keys(DECOS).find(k => DECOS[k][3] === 'bones:9'); if (k) gift(k, tr('공룡 뼈를 모두 맞췄어요!')); }); }
  function tapDino() { D.tap = 1.2; if (M().b < 1) return hint(tr('여기에 커다란 공룡이 설 거예요!'), 3); if (M().b === 9) { dance = 5; D.roar = 1.3; sfx.thunder(); hero.cheer = .8; for (let k = 0; k < 8; k++) after(.3 + k * .28, () => sfx.note([60, 67, 64, 72, 67, 76, 72, 79][k], .22)); burst(DINO[0] + 1.4, 4.4, -1.2, 14, 'heart', undefined, 3.4); return; } for (let k = 0; k < M().b; k++) after(k * .11, () => sfx.note(60 + [0, 2, 4, 7, 9, 12, 14, 16, 19][k], .2)); if (!crate && !bn) hint(tr('전시물을 {0}개 더 모으면 다음 뼈가 와요!', max(1, NEED[M().b] - total())), 3); }
  function stepDino(dt) {
    const n = D.N, lively = M().b === 9, k = dance > 0 ? min(1, dance) : 0; dance = max(0, dance - dt); D.tap = max(0, D.tap - dt); showT = max(0, showT - dt); D.roar = max(0, D.roar - dt); const w = D.tap * sin(T * 26) * .05, b = lively ? sin(T * 1.7) * .02 : 0, dn = k * sin(T * 7.4), up = k * abs(sin(T * 7.4)); D.look += ((lively ? clamp(-atan2(hero.x - DINO[0], hero.z - DINO[2]) * .5, -.55, .55) : 0) - D.look) * min(1, dt * 2);
    D.root.position.y = DINO[1] + up * .16; n[0].rotation.z = w + dn * .22; n[1].rotation.z = -w - dn * .22; n[2].rotation.set(0, dn * .1, w * .6 + b); n[3].scale.set(1, 1 + b * 1.6, 1 + b * 2.4); n[4].rotation.set(0, sin(T * 1.6) * (lively ? .16 : 0) + dn * .4, w); n[5].rotation.set(0, sin(T * 1.6 - .8) * (lively ? .26 : 0) + dn * .6, w); n[6].rotation.z = w + k * sin(T * 14.8) * .4 + b * 3; n[7].rotation.set(0, -D.look * .4, b + dn * .1); n[8].rotation.set(dn * .12, -D.look, w + (D.roar > 0 ? .3 * sin(min(1, D.roar) * PI) : 0) + b); D.jaw.rotation.z = D.roar > 0 ? -.55 * sin(min(1, D.roar / 1.2) * PI) : k ? -.14 * up : lively ? -.03 - b : 0;
    if (crate) { crate.t += dt; if (!crate.on) { crate.vy -= 14 * dt; crate.y += crate.vy * dt; if (crate.y <= 0) { crate.y = 0; if (crate.vy < -3) { crate.vy *= -.32; sfx.knock(); burst(CRATE[0], .1, CRATE[1], 10, 'puff', ['#fff4dc'], 2, .2); } else crate.on = true; } } crate.g.position.y = crate.y; const q = crate.on ? sin(crate.t * 5) * max(0, sin(crate.t * 1.5)) : 0; crate.g.rotation.z = q * .07; crate.g.scale.set(1.15 - q * .03, 1.15 + q * .05, 1.15); c.putTag(crate.tag, CRATE[0], 1.75 + abs(sin(T * 3)) * .15, CRATE[1], crate.on && !quiet()); if (crate.on && !run && hypot(hero.x - CRATE[0], hero.z - CRATE[1]) < 1.25) openCrate(); }
    else if (!bn && !run && !quiet() && dance <= 0 && (waitB -= dt) < 0) { waitB = 3; dropCrate(); }
    if (bn) { const b = bn, p = b.g.position; b.t += dt; if (b.st === 'idle') { trail(b, dt); v.copy(b.home); v.y += sin(T * 2.4) * .07; p.lerp(v, 1 - Math.exp(-dt * 5)); b.g.rotation.z = sin(T * 2) * .05; } else if (b.st === 'drag') { p.lerp(b.at, 1 - Math.exp(-dt * 22)); b.g.rotation.z *= .9; if (near2(b)) { b.st = 'fly'; b.t = 0; } } else { p.lerp(b.to, 1 - Math.exp(-dt * 12)); b.g.rotation.z *= .8; if (b.t > .24) snapBone(); } }
  }
  // 어디로 끌면 되는지 별이 길을 보여 준다
  function trail(b, dt) { if ((b.tr = (b.tr || 0) - dt) > 0 || b.t < .8) return; b.tr = .07; const u = (b.t * .62) % 1.25; if (u > 1) return; const p = b.home; burst(p.x + (b.to.x - p.x) * u, p.y + (b.to.y - p.y) * u + sin(u * PI) * .5, p.z + (b.to.z + .5 - p.z) * u, 1, 'star', ['#ffe27a', '#ffffff'], .3, .13); }
  const aside = () => { for (const a of pals) if (a !== run?.a && abs(a.x - .5) < 4.5) { a.tx = a.x < .4 ? -5.6 : 4.4; a.tz = .3; a.wait = 9; } };
  const hush = () => { for (const a of [boss, ...pals]) if (a) a.say = 0; };
  const near2 = b => { const a = project(b.g.position.x, b.g.position.y, b.g.position.z), t = project(b.to.x, b.to.y, b.to.z); return hypot(a[0] - t[0], a[1] - t[1]) < max(34, min(SCR.w, SCR.h) * .085); };

  /* ---------- 사람들 ---------- */
  const pal = (k, x, z, o) => { const a = c.addAnimal(k, x, z, { state: 'muse', ...o }); a.y = 0; a.tag = c.bubble(''); a.tag.classList.add('talk'); a.say = 0; a.wait = rnd(1, 4); a.sc = 1; return a; };
  function folk() {
    const here = G, kin = shuffle(Object.keys(S.dex).filter(k => ANIMALS[k] && k !== 'hedgehog')).slice(0, 3), L = ['hedgehog', ...kin]; const come = () => { if (c.world() !== here || !live) return; if (c.loaded(['hedgehog'])) { boss = pal('hedgehog', DESK[0], DESK[1] - .95, { look: { n: 'tie', nc: 4 }, a: 0 }); boss.boss = 1; after(1.4, () => greet()); } kin.filter(k => c.loaded([k])).forEach((k, i) => pals.push(Object.assign(pal(k, hallX([1, 0, 2][i]) + rnd(-3, 3), rnd(.6, 2.2)), { hall: [1, 0, 2][i] }))); }; c.loaded(L) ? come() : c.need(L).then(come);
  }
  function greet(tap) { if (!boss || run) return; const n = M().b < 9 ? NEED[M().b] - total() : 0, L = [tr('어서 와! 나는 박물관 관장이야.'), tr('전시물이 모두 {0}개야. 대단하지?', total()), tr('손님을 맞아 줄래? 다들 기다리고 있어!')]; if (n > 0) L.push(tr('전시물이 {0}개 더 오면 공룡 뼈도 한 조각 온대!', n)); say(boss, tap ? pick(L) : L[M().g ? 1 + (Math.random() * (L.length - 1) | 0) : 0], 4); jump(boss); }
  function wander(a, dt) {
    if ((a.wait -= dt) < 0) { a.wait = rnd(4, 9); if (Math.random() < .28) a.hall = clamp((a.hall ?? 1) + pick([-1, 1]), 0, 3); a.tx = hallX(a.hall ?? 1) + rnd(-5, 5); a.tz = rnd(.1, 2.9); if (a.hall === 2 && a.tx > 16.6) a.tx = 16; }
    if (goTo(a, a.tx, a.tz, 2, dt) < .15) turn(a, PI, dt * 4); if (hypot(hero.x - a.x, hero.z - a.z) < 1.3 && !a.moving) turn(a, atan2(hero.x - a.x, hero.z - a.z), dt * 7);
  }
  // 멀리 갈 때는 가운데 길로 돌아간다
  const via = (a, x, z) => abs(x - a.x) > 1.8 ? [x, abs(a.z - LANE) > .25 && abs(x - a.x) > 2.4 ? LANE : LANE] : [x, z];
  function goTo(a, x, z, sp, dt) { const [u, w] = via(a, x, z); c.goto(a, a.x + (u - a.x), abs(u - a.x) > 1.8 ? a.z + clamp(w - a.z, -1.2, 1.2) + (abs(u - a.x) > 6 ? 0 : 0) : w, sp, dt); slip(a, dt); return hypot(x - a.x, z - a.z); }
  // 화분이나 연못에 걸려 못 가면 잠깐 그대로 지나가게 한다
  function slip(a, dt) { if (a.ghost > 0) { a.ghost -= dt; return; } push(a, .34); if (hypot(a.x - (a.px ?? 99), a.z - (a.pz ?? 99)) < dt * .8 && a.moving) { if ((a.stuck = (a.stuck || 0) + dt) > .5) { a.ghost = 1.1; a.stuck = 0; } } else a.stuck = 0; a.px = a.x; a.pz = a.z; }
  function push(p, r) { for (const [x, z, w, h] of WALLS) { const dx = p.x - x, dz = p.z - z, a = w + r - abs(dx), b = h + r - abs(dz); if (a > 0 && b > 0) { if (a < b) p.x += dx < 0 ? -a : a; else p.z += dz < 0 ? -b : b; } } if (crate && p === hero) { /* 상자는 다가가면 열린다 */ } p.x = clamp(p.x, LO + .6, HI - .6); p.z = clamp(p.z, B + .6, F - .35); }
  const face = (x, z) => { hero.a = atan2(x - hero.x, z - hero.z); };

  /* ---------- 손님 맞이하기 ---------- */
  const KIDS = ['rabbit', 'cat', 'puppy', 'squirrel', 'fox', 'deer', 'panda', 'duck', 'pig', 'sheep', 'penguin', 'turtle', 'koala', 'bear', 'mouse', 'raccoon'].filter(k => ANIMALS[k]);
  function open5(force) {
    if (run || bn || quiet()) return; sfx.friend(5); const exh = shuffle(E.filter(e => SETP[e.t] && !e.hid)), types = shuffle(['fish', 'bug', 'gem']), used = [], ask = (t, pic) => { const L = exh.filter(e => e.t === t && !used.includes(e)), e = pick(L.length ? L.slice(0, 12) : exh.filter(e => !used.includes(e))); used.push(e); return { k: 'find', e, pic }; }, sp = shuffle(['photo', 'feed', 'land', 'lost', ...(M().b > 1 ? ['thief'] : [])]).slice(0, 2); if (force) sp.splice(0, 2, ...force);
    const kin = shuffle(KIDS.filter(k => !pals.some(p => p.kind === k))).slice(0, 5); while (kin.length < 5) kin.push(pick(KIDS)); if (sp.includes('thief')) { const i = kin.indexOf('puppy'); if (i >= 0) kin[i] = kin.find((k, j) => j !== i) || 'cat'; }
    const L = [ask(types[0], true), { k: sp[0] }, ask(types[1], !M().n), { k: sp[1] }, ask(types[2])]; run = { i: -1, L, kin, n: 0, st: 'wait', t: .4, a: null, stars: 0, path: [], faces: [], first: M().d !== dayNo() }; const here = G; c.need([...new Set([...kin, 'puppy'])]).then(() => { if (G === here && run) run.ok = true; }); if (c.loaded([...new Set([...kin, 'puppy'])])) run.ok = true; if (crate) { crate.g.removeFromParent(); crate.tag.remove(); crate = null; } plate(null); refresh(); if (!M().n) hint(tr('손님이 와요! 보고 싶은 것을 찾아 데려가 주세요.'), 4);
  }
  function stopRun(quick) { if (!run) return; const a = run.a; if (a && live && !quick) join(a); thief?.b?.removeFromParent(); if (mom && !quick) join(mom); thief = mom = null; run = null; waitB = 2; if (!quick) refresh(); }
  function join(a) { a.path = 0; a.hall = hallAt(a.x); a.wait = rnd(1, 3); a.tx = a.x; a.tz = a.z; pals.push(a); while (pals.length > 7) { const o = pals.find(p => abs(p.x - cx) > half + 1.5) || pals[0]; pals.splice(pals.indexOf(o), 1); o.tag.remove(); o.m.visible = false; o.m.removeFromParent(); c.free?.(o.m); } }
  function nextGuest() {
    const r = run; r.i++; if (r.i >= r.L.length) return finish(); r.q = r.L[r.i]; r.q.miss = 0; const k = r.kin[r.i], baby = r.q.k === 'lost', side = hero.x > 1 ? -1 : 1, x = clamp(hero.x + side * (half + 1.4), LO + 1, HI - 1); r.a = pal(k, x, LANE + rnd(0, .8)); r.a.sc = baby ? .62 : 1; r.st = 'come'; r.t = 0; r.path = []; sfx.ring();
    if (r.q.k === 'thief') { const far = clamp(hereHall() + (hereHall() > 1 ? -1 : 1), 0, 3); thief = { a: pal('puppy', hallX(far), 1.4), t: 0, tire: 0 }; const b = new THREE.Mesh(c.G3('mu_bite', () => { const g = boneGeo(6).clone(); return g; }), BONEM); b.scale.setScalar(.5); G.add(b); thief.b = b; }
    if (baby) { const far = clamp(hereHall() + pick(hereHall() < 2 ? [1, 2] : [-1, -2]), 0, 3); mom = pal(k, hallX(far) + rnd(-3.4, 3.4), 2.2); mom.wait = 99; }
  }
  function asked() { if (SCR.h < 600) $('msg').classList.add('off'); const r = run; r.st = 'lead'; r.t = 0; sfx.friend(3); jump(r.a); say(r.a, tr(r.q.k === 'find' ? '이걸 보고 싶어요!' : r.q.k === 'thief' ? '도와주세요!' : '부탁이 있어요!'), 2.4); refresh(); }
  function answer(e) {
    const r = run, q = r.q; if (r.st !== 'lead' || q.k !== 'find') return false; face(e.x, e.z); if (e.t === q.e.t && e.k === q.e.k) { good(e); return true; }
    if (e.hid) { hint(tr('아직 못 찾은 전시물이에요.'), 2.4); return true; } q.miss++; sfx.no(); r.a.shake = .7; say(r.a, tr(pick(NOPE)) + ' ' + tr('이건 {0}!', exName(e)), 3); if (q.miss === 1) hint(tr('{0}에 있을 것 같아요!', tr(HALLS[HALL[q.e.t]].name)), 4); if (q.miss > 1) hint(tr('반짝이는 것을 눌러 봐요!'), 4); refresh(); return true;
  }
  function good(e) { $('msg').classList.add('off'); const r = run, q = r.q, n = q.miss ? 2 : 4; r.st = 'yay'; r.t = 0; r.n++; r.stars += n; r.faces.push(r.a.kind); M().g++; const x = e?.x ?? r.a.x, y = e?.y ?? 2, z = e?.z ?? r.a.z; sfx.win(); burst(x, y, z + .4, 24, 'heart', undefined, 4.2); burst(r.a.x, 2.2, r.a.z, 12, 'star', RAIN, 3.6); if (e) e.spin = 1.4; jump(r.a); hero.cheer = 1.2; say(r.a, q.k === 'lost' ? tr('엄마!') : q.k === 'thief' ? tr('와, 뼈를 찾았어요!') : tr(pick(WOW)), 2.6); c.addStars(n); burst(hero.x, 2.6, hero.z, n, 'star', undefined, 3); refresh(); save(); }
  function look(e) { plate(e, 6); }
  function finish() {
    const r = run, bonus = r.first ? 10 : 0; M().n++; if (r.first) M().d = dayNo(); run = null; waitB = 3; refresh(); if (bonus) c.addStars(bonus); c.did('guest'); sfx.win(); for (let k = -2; k < 3; k++) burst(hero.x + k * 1.2, 2.4, hero.z, 10, k % 2 ? 'heart' : 'star', RAIN, 4.6); hero.cheer = 2; pals.forEach(a => abs(a.x - hero.x) < 9 && jump(a)); save(); const next = MUSEPRIZE().find(q => q[1] > M().g);
    after(1.2, () => modal(`<h2>${tr('손님이 모두 즐거웠대요!')}</h2><div class="mfaces">${r.faces.map(k => `<span><img alt="" src="${thumb('a', k)}">${icon('heart', 'heart')}</span>`).join('')}</div>${shot && shot !== 'x' ? `<img class="mshotp" alt="" src="${shot}">` : ''}<p class="pay">${icon('star', 'star')}+${r.stars + bonus}${bonus ? ` <small>${tr('오늘 첫 손님 선물 {0}', '+' + bonus)}</small>` : ''}</p>${next ? `<div class="rank mrank"><img alt="" src="${thumb('d', next[0])}"><b>${tr(DECOS[next[0]][0])}</b><div class="bar"><i style="width:${M().g / next[1] * 100}%"></i><span>${tr('손님 {0}/{1}', M().g, next[1])}</span></div></div>` : ''}<div class="row"><button class="btn soft" data-k="ok">${tr('좋아요')}</button><button class="btn" data-k="more">${tr('손님 더 맞이하기')}</button></div>`, k => { shot = ''; if (!live) return; if (prize()) return; if (k === 'more') open5(); }));
  }
  function prize() { const q = MUSEPRIZE().find(q => q[1] <= M().g && !S.gift['muse:' + q[1]]); if (!q) return false; gift(q[0], tr('손님 {0}명을 기쁘게 했어요!', M().g)); return true; }
  function gift(k, text) { const name = c.prize(k); sfx.win(); burst(hero.x, 2.4, hero.z, 26, 'star', undefined, 5); hero.cheer = 1.8; save(); modal(`<h2>${tr('선물이에요!')}</h2><img alt="" src="${thumb('d', k)}"><p>${text}<br>${tr('「{0}」 선물을 받았어요!', tr(name))}<br>${tr('마을 꾸미기 상자에 넣어 두었어요.')}</p><button class="btn" data-k="ok">${tr('좋아요')}</button>`, () => { prize(); }); }
  function stepRun(dt) {
    const r = run, a = r.a; r.t += dt; if (r.st === 'wait') { if (r.t > .8 && r.ok) nextGuest(); return; } if (!a) return; const q = r.q, d = hypot(hero.x - a.x, hero.z - a.z);
    if (r.st === 'come') { if (goTo(a, hero.x + (a.x < hero.x ? -1.15 : 1.15), hero.z + .1, 6.6, dt) < .3 || d < 1.35 || r.t > 9) asked(); }
    else if (r.st === 'lead') { follow(a, dt); special(q, a, dt); }
    else if (r.st === 'yay') { a.moving = false; if (r.t > 1 && !(a.hop > 0) && r.t < 2) jump(a); if (r.t > 2.3) { r.a = null; join(a); if (mom) { join(mom); mom = null; } if (thief) { thief.b.removeFromParent(); join(thief.a); thief = null; } r.st = 'wait'; r.t = 0; refresh(); } }
    if (a.shake > 0) a.shake -= dt; draw(a, dt);
    if (mom && r.st !== 'wait') { mom.moving = false; if (r.st === 'yay') { goTo(mom, a.x + .9, a.z, 5, dt); if (!(mom.hop > 0)) jump(mom); } else { turn(mom, sin(T * .8) * 1.2, dt * 3); if (!(mom.say > 0) && abs(mom.x - cx) < half + 1) say(mom, tr('우리 아기가 어디 갔지?'), 3.4); } draw(mom, dt); }
    if (thief) stepThief(dt, r.st === 'yay');
  }
  function follow(a, dt) { const P = run.path, h = P[0]; if (!h || hypot(h[0] - hero.x, h[1] - hero.z) > .3) { P.unshift([hero.x, hero.z]); if (P.length > 60) P.pop(); } const d = hypot(hero.x - a.x, hero.z - a.z); while (P.length && hypot(P.at(-1)[0] - a.x, P.at(-1)[1] - a.z) < .6) P.pop(); if (P.length && hypot(P.at(-1)[0] - a.x, P.at(-1)[1] - a.z) > d + 1) P.length = 0; const p = P.at(-1) || [hero.x, hero.z]; a.moving = false; if (d > 1.35) { c.goto(a, p[0], p[1], clamp(d * 2.4, 2.4, 7.4), dt); slip(a, dt); } else turn(a, atan2(hero.x - a.x, hero.z - a.z), dt * 6); if (d > 9) { a.x = clamp(hero.x + (a.x < hero.x ? -7 : 7), LO + 1, HI - 1); P.length = 0; } }
  function special(q, a, dt) {
    if (q.k === 'photo') { const on = abs(hero.x - DINO[0]) < 3.6 && hero.z < 2.6 && hypot(a.x - hero.x, a.z - hero.z) < 2.6; if (ui.cam.hidden === on) { ui.cam.hidden = !on; if (on) { ui.cam.classList.remove('hop'); void ui.cam.offsetWidth; ui.cam.classList.add('hop'); sfx.pop(); } } }
    if (q.k === 'feed' && q.ate >= 3) good({ x: a.x, y: 2.4, z: a.z - 1, spin: 0, t: 'x' });
    if (q.k === 'land') { const b = perch; if (b && b.who === a && b.on > .8) { good(null); } }
    if (q.k === 'lost' && mom && (hypot(mom.x - a.x, mom.z - a.z) < 2.3 || hypot(mom.x - hero.x, mom.z - hero.z) < 2 && hypot(hero.x - a.x, hero.z - a.z) < 3)) { good({ x: (mom.x + a.x) / 2, y: 1.8, z: a.z }); }
  }
  function photo() {
    const r = run; if (!r || r.st !== 'lead' || r.q.k !== 'photo') return; ui.cam.hidden = true; walk = null; aside(); const a = r.a; r.st = 'pose'; hero.x = DINO[0] - .75; hero.z = -.1; hero.a = 0; a.x = DINO[0] + .6; a.z = -.05; a.a = 0; hero.sp = 0; hero.cheer = 2; a.moving = false; jump(a); hint(tr('하나, 둘, 셋, 찰칵!'), 2); D.roar = 1.6; let n = 0; const tick = () => { sfx.click(); if (++n < 3) after(.45, tick); else after(.45, () => { shot = snap(); const e = document.createElement('div'); e.className = 'flash'; box.append(e); setTimeout(() => e.remove(), 700); if (run === r) { r.st = 'lead'; good({ x: DINO[0], y: 3, z: -1 }); } }); }; after(.5, tick);
  }
  function snap() { try { const R = c.renderer, d = R.domElement, k = d.width / SCR.w; R.render(c.scene, c.cam); const p = project(DINO[0] - .1, 2.5, -.6), l = project(DINO[0] - 3.7, 2.5, -.6), w = min(SCR.w, (p[0] - l[0]) * 2), h = w * .82, cv = document.createElement('canvas'); cv.width = 440; cv.height = 361; cv.getContext('2d').drawImage(d, clamp(p[0] - w / 2, 0, SCR.w - w) * k, clamp(p[1] - h * .5, 0, max(0, SCR.h - h)) * k, w * k, h * k, 0, 0, 440, 361); return cv.toDataURL('image/jpeg', .85); } catch { return 'x'; } }
  function stepThief(dt, got) {
    const t = thief, a = t.a, d = hypot(hero.x - a.x, hero.z - a.z); t.t += dt; a.moving = false; if (!got) { if (t.tire > 0) { t.tire -= dt; turn(a, atan2(hero.x - a.x, hero.z - a.z), dt * 5); if (!(a.say > 0)) say(a, tr('헥헥…'), 1); } else { if (t.tx === undefined || abs(a.x - t.tx) < .6 || t.n < 0) { const away = hero.x < a.x ? 1 : -1; let x = a.x + away * rnd(5, 9); if (x > HI - 1.5 || x < LO + 1.5) x = a.x - away * rnd(6, 9); t.tx = clamp(x, LO + 1.5, HI - 1.5); t.tz = rnd(.2, 2.6); t.n = rnd(1.4, 2.6); t.legs = (t.legs || 0) + 1; if (t.legs > 1 && t.legs % 2) { t.tire = 1.7; } } t.n -= d < 6 ? dt : 0; if (d < 7 || t.go) { t.go = d < 10; goTo(a, t.tx, t.tz, 4.7, dt); } else turn(a, sin(T) * 2, dt * 2); }
      if (d < 1.15 && t.t > .5) { sfx.squeak(); say(a, tr('헤헤, 맛있어 보여서 그랬어. 미안!'), 3.4); good({ x: a.x, y: 1.6, z: a.z }); D.tap = 1; } }
    draw(a, dt); t.b.position.set(a.x + sin(a.a) * .52, .78 + (a.hop || 0), a.z + cos(a.a) * .52); t.b.rotation.set(0, a.a, PI / 2 + sin(T * 9) * .12); t.b.visible = !got || run.t < .4;
  }
  const seat = (d, x, y, z, on) => { c.putTag(d, x, y, z, on); if (d.hidden) return; const p = project(x, y, z), w = wideOf(d) / 2 + 8, s = clamp(p[0], w, SCR.w - w) - p[0]; if (s) d.style.transform += ` translateX(${s.toFixed(1)}px)`; };
  const draw = (a, dt) => { if (a.say > 0) a.say -= dt; c.drawAnimal(a, dt); if (a.sc !== 1) a.m.scale.multiplyScalar(a.sc); if (a.shake > 0) a.m.rotation.y += sin(T * 26) * .3 * min(1, a.shake * 2); a.m.visible = abs(a.x - cx) < half + 2; seat(a.tag, a.x, max(2.05 * a.sc, abs(a.x - hero.x) < 2.6 && hero.z > a.z - 1.6 ? 2.5 : 0) + (a.hop || 0) * .5, a.z, a.say > 0 && !quiet() && abs(a.x - cx) < half - .7); };

  /* ---------- 물고기와 곤충의 움직임 ---------- */
  function feed(x, z) { sfx.bubble(); for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(c.G3('mu_food', () => new THREE.SphereGeometry(.07, 7, 5)), pick(FOODM)); out.halls[0].add(m); food.push({ m, x: clamp(x + rnd(-.55, .55), TANK.x0 + .5, TANK.x1 - .5), y: TANK.y1 - .28 - rnd(0, .2), z: rnd(TANK.z1 - 1.1, TANK.z1 - .35), v: rnd(.35, .6), t: 0 }); } burst(x, TANK.y1 - .2, TANK.z1 - .4, 8, 'drop', ['#dff6ff', '#ffffff'], 2, .12); if (food.length > 40) for (const f of food.splice(0, food.length - 40)) f.m.removeFromParent(); }
  const FOODM = ['#ff9f5a', '#ffd24a', '#ff7f8f'].map(q => new THREE.MeshLambertMaterial({ color: q }));
  function stepFish(dt) {
    out.surf.position.y = TANK.y1 - .22 + sin(T * 1.4) * .02; if ((bub -= dt) < 0) { bub = rnd(.25, .8); const x = Math.random() < .5 ? TANK.x0 + 1 + rnd(0, 11) : out.chest.position.x; burst(x, TANK.y0 + .5, TANK.z0 + 1, 2, 'puff', ['#c8f0ff', '#e8fbff'], .3, .045, { g: -2.2, l: 1.7 }); }
    for (let i = food.length - 1; i >= 0; i--) { const f = food[i]; f.t += dt; f.y = max(TANK.y0 + .16, f.y - f.v * dt); f.x += sin(T * 2 + i) * .12 * dt; f.m.position.set(f.x, f.y, f.z); if (f.t > 14) { f.m.removeFromParent(); food.splice(i, 1); } }
    for (const f of fish) {
      f.tm -= dt; f.spin = max(0, (f.spin || 0) - dt); let sp = f.v; const w = .55 + f.len * .55; let best = null, bd = 6.5; for (const p of food) { const d = hypot(p.x - f.x, p.y - f.y); if (d < bd) { bd = d; best = p; } }
      if (best) { f.tx = best.x; f.ty = best.y; f.tz = best.z; sp = 2.7 * (f.k === 'king' ? .8 : 1); if (hypot(best.x - f.x, (best.y - f.y) * 1.2) < .34 + f.len * .32) { best.m.removeFromParent(); food.splice(food.indexOf(best), 1); f.eat = .5; if (Math.random() < .5) sfx.munch(); burst(f.x, f.y + .5, TANK.z1 + .1, 1, 'heart', undefined, 1, .13); if (run?.q?.k === 'feed' && run.st === 'lead') run.q.ate = (run.q.ate || 0) + 1; aim(f); f.tm = .3; } }
      else if (finger?.glass && finger.t > .15) { const d = hypot(finger.x - f.x, finger.y - f.y); if (d < 6 && d > .8 + f.len * .5) { f.tx = finger.x; f.ty = finger.y; f.tz = TANK.z1 - .5; sp = 1.7; } else if (d <= .8 + f.len * .5) { f.tx = finger.x + sin(T * 1.3 + f.p0) * 1.4; f.ty = finger.y + cos(T * 1.1 + f.p0) * .7; } }
      else if (f.tm < 0 || abs(f.tx - f.x) < .5) aim(f); f.p0 ??= rnd(0, 6);
      const dx = f.tx - f.x, dz = clamp(f.tz - f.z, -abs(dx) * .3 - .12, abs(dx) * .3 + .12), to = atan2(dx, dz); let da = (to - f.a) % 6.2832; if (da > PI) da -= 6.2832; if (da < -PI) da += 6.2832; f.a += clamp(da, -3.2 * dt, 3.2 * dt); f.sp += (sp * (abs(da) > 1.2 ? .45 : 1) - f.sp) * min(1, dt * 3); f.x = clamp(f.x + sin(f.a) * f.sp * dt, TANK.x0 + w, TANK.x1 - w); f.z = clamp(f.z + cos(f.a) * f.sp * dt, TANK.z0 + .42 + abs(cos(f.a)) * f.len * .4, TANK.z1 - .24 - abs(cos(f.a)) * f.len * .5); const vy = clamp((f.ty - f.y) * 1.2, -.9, .9) * min(1.4, f.sp); f.y += vy * dt; f.lean += (clamp(-vy * .5, -.5, .5) - f.lean) * min(1, dt * 4); f.eat = max(0, f.eat - dt); const m = f.m; m.position.set(f.x, f.y + sin(T * 1.6 + f.p0) * .05, f.z); m.rotation.set(f.lean, f.a, f.spin > 0 ? sin(f.spin / 1.4 * 6.283 * 2) * .5 : 0, 'YXZ'); const q = f.s * (1 + sin(f.eat * 12) * .06); m.scale.set(q, q, q);
    }
  }
  function stepBugs(dt) {
    const calm = hero.sp < .25 && !walk && hereHall() === 2; still = calm ? still + dt : 0; if (!calm && perch && !perch.off) { perch.off = 1; } const guest = run?.st === 'lead' && run.q.k === 'land' ? run.a : null, wait = guest ? 1.1 : 3;
    if (!perch && still > wait) { const who = guest || hero, L = bugs.filter(b => b.fly && b.w); let b = null, bd = 99; for (const q of L) { const d = hypot(q.x - who.x, q.z - who.z); if (d < bd) { bd = d; b = q; } } if (b) perch = { b, who, t: 0, on: 0 }; }
    if (perch && guest && perch.who !== guest) perch = null; if (perch) { const p = perch, b = p.b, w = p.who, top = w === hero ? 2.36 : 1.72 * w.sc + (w.hop || 0); p.t += dt; if (p.off) { perch = null; b.y += .1; } else { const k = 1 - Math.exp(-dt * 2.6), ox = b.x, oz = b.z; b.x += (w.x - b.x) * k; b.y += (top + (p.on ? 0 : .5) - b.y) * k; b.z += (w.z + .05 - b.z) * k; if (hypot(b.x - w.x, b.z - w.z) < .3) { if (!p.on) { sfx.twinkle(); burst(w.x, top + .3, w.z, 8, 'heart', undefined, 1.8, .13); if (w === hero && !(M().tip & 2)) { M().tip |= 2; hint(tr('쉿! 가만히 있으니 나비가 머리에 앉았어요.'), 4); } } p.on += dt; } else b.a = atan2(w.x - ox, w.z - oz); } }
    for (const b of bugs) {
      b.tm += dt; b.spin = max(0, (b.spin || 0) - dt); const sits = perch?.b === b;
      if (b.fly) { if (!sits) { const u = b.tm * (.24 + b.p * .015), x = 14 + sin(u + b.p * 3) * 5.7 + sin(u * 2.3 + b.p) * .5, z = -1.1 + sin(u * 1.7 + b.p * 2) * 1.5, y = 2.5 + sin(u * 2.1 + b.p * 5) * 1.05 + sin(T * 3 + b.p) * .1, k = 1 - Math.exp(-dt * 1.6), ox = b.x, oz = b.z; b.x += (x - b.x) * k; b.y += (y - b.y) * k; b.z += (z - b.z) * k; if (hypot(b.x - ox, b.z - oz) > .0005) { let d = (atan2(b.x - ox, b.z - oz) - b.a) % 6.2832; if (d > PI) d -= 6.2832; if (d < -PI) d += 6.2832; b.a += d * min(1, dt * 5); } } }
      else { b.rest -= dt; if (b.rest < 0) { if (b.gx === undefined || hypot(b.gx - b.x, b.gz - b.z) < .08) { const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * b.P[3]; b.gx = b.P[0] + cos(a) * r; b.gz = b.P[2] + sin(a) * r * .7; b.rest = rnd(.6, 3); } else { const dx = b.gx - b.x, dz = b.gz - b.z, d = hypot(dx, dz), s = min(d, dt * (b.hop ? .9 : .32)); b.x += dx / d * s; b.z += dz / d * s; let q = (atan2(dx, dz) - b.a) % 6.2832; if (q > PI) q -= 6.2832; if (q < -PI) q += 6.2832; b.a += q * min(1, dt * 6); } } b.y = b.P[1] + (b.hop && b.rest < 0 ? abs(sin(b.tm * 6)) * .3 : 0); }
      const m = b.m; m.position.set(b.x, b.y, b.z); m.rotation.set(b.fly && !sits ? .15 : 0, b.a + (b.spin > 0 ? (1.4 - b.spin) * 9 : 0), 0); if (b.w) { const f = sits && perch.on ? sin(T * 2.6) * .45 + .6 : sin(b.tm * b.flap) * .85 + .25; b.w[0].rotation.z = f; b.w[1].rotation.z = -f; }
    }
  }
  function stepGems(dt) { for (const e of gems) { e.spin = max(0, e.spin - dt); e.m.rotation.y = -.25 + sin(T * .8 + (e.t0 ?? 0) + e.x) * .22 + (e.spin > 0 ? (1.4 - e.spin) * 9 : 0); e.m.position.y = e.y + (e.spin > 0 ? sin(e.spin / 1.4 * PI) * .14 : 0); } for (const e of E) if (e.t === 'toy') { e.spin = max(0, e.spin - dt); e.m.rotation.y = e.base + sin(e.spin * 14) * .3 * e.spin; e.m.position.y = 3.93 + abs(sin(e.spin * 9)) * .25 * min(1, e.spin); } out.lamps.forEach((h, i) => { if (h.visible) h.material.opacity = .24 + sin(T * 1.8 + i) * .08; }); }

  /* ---------- 화면 위의 글과 단추 ---------- */
  function page() {
    box = document.createElement('div'); box.id = 'musebox'; box.innerHTML = `<div class="mask" hidden></div><button class="mcam round" hidden aria-label="${tr('사진 찍기')}">${icon('cam')}</button><button class="mplate" hidden></button><button class="mgo l" hidden></button><button class="mgo r" hidden></button><div class="mmenu"><button class="btn soft" data-m="out">${icon('door')}${tr('나가기')}</button><button class="btn soft" data-m="dex">${icon('paw')}${tr('도감')}</button><button class="btn sun" data-m="run"></button></div>`; document.body.append(box); document.body.classList.add('inmuse'); const f = s => box.querySelector(s); ui = { ask: f('.mask'), cam: f('.mcam'), plate: f('.mplate'), l: f('.mgo.l'), r: f('.mgo.r'), menu: f('.mmenu'), run: f('[data-m=run]'), out: f('[data-m=out]'), dex: f('[data-m=dex]') };
    f('[data-m=out]').onclick = () => { if (!quiet()) c.exit(); }; ui.dex.onclick = () => { if (!quiet()) c.dex(['fish', 'fish', 'bug', 'gem'][hereHall()]); }; ui.run.onclick = () => { if (quiet()) return; if (run) { sfx.pop(); stopRun(); hint(tr('손님들이 다음에 또 온대요!'), 3); } else open5(); }; ui.cam.onclick = photo; ui.plate.onclick = () => plate(null); ui.l.onclick = () => hop(-1); ui.r.onclick = () => hop(1);
    out.signs = HALLS.map((h, i) => { const b = document.createElement('button'); b.className = 'btn plot msign'; b.hidden = true; b.style.setProperty('--c', h.col); b.onclick = () => { if (quiet() || run) return; i === 1 ? tapDino() : c.dex(h.k); }; $('tags').append(b); return b; }); signs(); refresh();
  }
  const signs = () => { const t = ['fish', 0, 'bug', 'gem']; out.signs.forEach((b, i) => { b.innerHTML = `<span>${tr(HALLS[i].name)}</span><em>${t[i] ? `${count(t[i])}/${Object.keys(SETP[t[i]]).length}` : tr('공룡 뼈 {0}/9', M().b)}</em>`; }); };
  function hop(k) { sfx.pop(); const i = clamp(hereHall() + k, 0, 3); walk = { x: hallX(i) + (i === 1 ? -.3 : 0), z: 1.1, t: 0 }; }
  function refresh() {
    if (!box) return; const r = run; ui.run.innerHTML = r ? icon('x') + tr('그만하기') : icon('heart', 'heart') + tr('손님 맞이하기'); ui.run.classList.toggle('sun', !r); ui.run.classList.toggle('soft', !!r); ui.menu.classList.toggle('drag', !!bn); ui.menu.classList.toggle('two', !!r); ui.out.hidden = !!r; if (!r || r.q?.k !== 'photo') ui.cam.hidden = true; const on = r && r.st === 'lead'; document.body.classList.toggle('museask', !!r); ui.ask.hidden = !r; if (!r) return;
    const dots = `<i class="mdots">${r.L.map((_, i) => `<b class="${i < r.n ? 'ok' : i === r.i ? 'now' : ''}">${i < r.n ? icon('heart', 'heart') : ''}</b>`).join('')}</i>`, q = r.q; if (!on && r.st !== 'yay') { ui.ask.innerHTML = `<div><p>${tr('손님이 오고 있어요')}</p>${dots}</div>`; return; } const pic = q.k === 'find' && (q.pic || q.miss || r.st === 'yay'), txt = q.k === 'find' ? (r.st === 'yay' ? `<b>${exName(q.e)}</b>` : '') + fact(q.e) : tr(ASK[q.k]);
    ui.ask.innerHTML = `<img class="who" alt="" src="${thumb('a', r.kin[r.i])}"><div><p>${txt}</p>${dots}</div>${pic ? `<span class="what ${r.st === 'yay' ? '' : 'dark'}"><img alt="" src="${thumb(TH[q.e.t], q.e.k)}"></span>` : ''}`; document.body.style.setProperty('--mm', ui.ask.offsetTop + ui.ask.offsetHeight + 12 + 'px');
  }
  function plate(e, sec = 6) {
    if (!box) return; if (!e || !SETP[e.t]) { ui.plate.hidden = true; plateT = 0; return; } plateT = sec; plateX = hero.x; const f = S.fish[e.k], sub = !e.own ? tr('다른 마을에서 빌려 왔어요. 직접 찾으면 우리 것이 돼요!') : e.t === 'fish' ? tr('가장 큰 것 {0} cm', f[1]).replace(' cm', '\u00a0cm') : e.t === 'gem' ? tr(SETS[GEMS[e.k][1]]) : ''; ui.plate.innerHTML = `<img alt="" src="${thumb(TH[e.t], e.k)}"><span><b>${exName(e)}</b><em>${fact(e)}</em>${sub ? `<small>${sub}</small>` : ''}</span>`; ui.plate.hidden = false; ui.plate.classList.remove('in'); void ui.plate.offsetWidth; ui.plate.classList.add('in');
  }
  // 전시물을 눌렀을 때
  function view1(e) {
    if (run?.st === 'lead' && run.q.k === 'find' && e.t !== 'toy') return answer(e); if (e.t === 'toy') { sfx.squeak(); e.spin = 1; return hint(tr(e.hid ? '인형 뽑기에서 뽑으면 여기 앉아요.' : PLUSH[e.k][0]), 2.6); } if (e.hid) { sfx.pop(); e.spin = .6; return hint(tr('아직 못 찾은 보물이에요. 친구와 산책하며 찾아봐요!'), 3); }
    sfx.friend(4); e.spin = 1.4; burst(e.x, e.y + .3, e.z + .4, 6, 'star', undefined, 2, .13); look(e); const id = e.t + e.k; if (e.own && !M().v[id]) { M().v[id] = 1; c.addStars(1); sfx.coin(); const i = marks.findIndex(m => m.userData.e === e); if (i >= 0) { burst(e.x, e.y + .8, e.z + .4, 12, 'star', undefined, 3.4); marks[i].removeFromParent(); marks.splice(i, 1); } save(); }
  }

  /* ---------- 손가락 ---------- */
  const ray = new THREE.Raycaster(), pln = new THREE.Plane(), onGlass = e => { if (hallAt(cx - half) > 0) return null; ray.ray.copy(c.ray(e)); pln.set(v.set(0, 0, 1), -TANK.z1); const p = ray.ray.intersectPlane(pln, new THREE.Vector3()); return p && p.x > TANK.x0 && p.x < TANK.x1 && p.y > TANK.y0 && p.y < TANK.y1 ? p : null; }, px = () => { const a = project(cx, 1, 0), b = project(cx + 1, 1, 0); return b[0] - a[0]; };
  function down1(e) {
    if (quiet()) return false; if (bn) { const p = project(bn.g.position.x, bn.g.position.y, bn.g.position.z); if (hypot(p[0] - e.clientX, p[1] - e.clientY) < max(62, bn.r * px() * 1.15)) { bn.st = 'drag'; bn.off = [p[0] - e.clientX, p[1] - e.clientY - 8]; api.grab = { id: e.pointerId }; bn.at = bn.g.position.clone(); sfx.pop(); drag(e); return true; } return false; }
    const g = onGlass(e); if (g) { finger = { glass: 1, x: g.x, y: g.y, t: 0, sx: e.clientX, sy: e.clientY, m: 0 }; api.grab = { id: e.pointerId }; return true; } return false;
  }
  function drag(e) { ray.ray.copy(c.ray({ clientX: e.clientX + bn.off[0], clientY: e.clientY + bn.off[1] })); pln.setFromNormalAndCoplanarPoint(v.set(0, 0, 1), bn.to); const p = ray.ray.intersectPlane(pln, new THREE.Vector3()); if (p) { bn.at.set(clamp(p.x, -5, 6), clamp(p.y, .3, 6), bn.to.z + .35); } }
  function move1(e) { if (bn?.st === 'drag') return drag(e); if (finger) { finger.m = max(finger.m, hypot(e.clientX - finger.sx, e.clientY - finger.sy)); const g = onGlass(e); if (g) { finger.x = g.x; finger.y = g.y; } } }
  function up1(e, ok) { api.grab = null; if (bn?.st === 'drag') { bn.st = 'idle'; bn.miss++; if (bn.miss > 1) hint(tr('노랗게 반짝이는 자리 가까이로 끌어 봐요.'), 3); return; } if (finger) { const f = finger; finger = null; if (ok && f.m < 12 && f.t < .7) tap(e, true); } }
  function pickAt(e) { const k = px(); let best = null, bd = 1e9; for (const q of E) { if (hallAt(q.x) !== hallAt(cx) && abs(q.x - cx) > half + .5) continue; const p = project(q.x, q.y + (q.t === 'bug' ? .2 : 0), q.z), r = max(q.t === 'bug' ? 34 : 26, (q.len || .8) * k * .5), d = hypot(p[0] - e.clientX, (p[1] - e.clientY) * 1.15) / r; if (p[2] && d < 1 && d < bd) { bd = d; best = q; } } return best; }
  const nearPal = e => { const k = px(); return [boss, run?.a, thief?.a, mom, ...pals].find(a => { if (!a || !a.m.visible) return false; const p = project(a.x, .85 * a.sc, a.z); return hypot(p[0] - e.clientX, (p[1] - e.clientY) * .7) < max(30, .62 * k); }); };
  function tap(e, glass) {
    if (quiet() || !live) return; if (bn) return void hint(tr('뼈를 꾹 누른 채 끌어 봐요.'), 2.6); ray.ray.copy(c.ray(e)); const lead = run?.st === 'lead', k = run?.q?.k, x = pickAt(e);
    if (lead && k === 'feed') { const g = onGlass(e); if (g) { face(g.x, TANK.z1); return feed(g.x); } } if (x && (glass || x.t !== 'fish')) { if (hypot(x.x - hero.x) > 4.2) walk = { x: x.x, z: x.t === 'gem' || x.t === 'toy' ? -.6 : x.t === 'fish' ? .2 : clamp(x.z + 1.2, .2, 2.6), t: 0 }; else if (hero.sp < .3) face(x.x, x.z); return view1(x); }
    if (!run && door.visible && hereHall() === 1 && ray.intersectObject(door).length) { sfx.knock(); return void setTimeout(() => live && c.exit(), 160); } if (crate?.on && ray.intersectObject(crate.g, true).length) return void openCrate(); const a = nearPal(e); if (a) { jump(a); sfx.friend(2); if (a === boss) return greet(true); return void say(a, run?.a === a ? tr('어서 보여 주세요!') : tr(pick(CHAT[HALLS[hallAt(a.x)].k])), 3); }
    if (glass) { const g = onGlass(e); if (g) return feed(g.x); } if (abs(cx) < 9 && ray.intersectObjects(D.S.flat().concat(D.O.flat()), false).length) { if (lead && k === 'photo') { walk = { x: DINO[0] - .4, z: .1, t: 0 }; return; } return tapDino(); }
    const p = c.groundAt(e); if (!p || p.z < B - 3 || p.z > F + 3) return; walk = { x: clamp(p.x, LO + .7, HI - .7), z: clamp(p.z, B + .7, F - .4), t: 0 }; burst(walk.x, .08, walk.z, 3, 'puff', ['#ffffff'], 1, .08);
  }

  /* ---------- 한 걸음 ---------- */
  function step(dt, T1) {
    T = T1; TIDE.uT.value = T; const q = quiet(); box.hidden = c.sheet() !== null; for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) < 0) { const f = later[i].f; later.splice(i, 1); f(); if (!live) return; }
    if (finger) finger.t += dt; if (plateT > 0 && ((plateT -= dt) <= 0 || abs(hero.x - plateX) > 5)) ui.plate.hidden = true; c.putTag(hero.tag, hero.x, 2.6, hero.z, hero.say > 0);
    out.halls.forEach((h, i) => { h.visible = abs(hallX(i) - cx) < HW / 2 + half + 1.2; });
    if (!q && !bn && run?.st !== 'pose') { if (hypot(input.x, input.y) > .15) walk = null; if (walk) { const dx = walk.x - hero.x, far = abs(dx) > 1.8, tz = far ? LANE : walk.z, dz = tz - hero.z, d = hypot(dx, walk.z - hero.z); walk.t += dt; if (d < .16 || walk.t > 14) walk = null; else { const u = far ? Math.sign(dx) : dx, w = far ? clamp(dz * .7, -.8, .8) : dz, l = hypot(u, w) || 1, s = far ? 1 : min(1, d * 1.6 + .25); input.x = u / l * s; input.y = w / l * s; } } const ox = hero.x, oz = hero.z; c.moveHero(dt, 5.8); push(hero, .36); if (walk && hypot(hero.x - ox, hero.z - oz) < dt * .6 && walk.t > .5) walk = null; } else hero.sp *= .8;
    if (out.halls[0].visible) stepFish(dt); if (out.halls[2].visible || perch) stepBugs(dt); else still = 0; if (out.halls[3].visible) stepGems(dt); if (out.halls[1].visible) stepDino(dt); else if (waitB > 0) waitB -= dt;
    for (const m of marks) { const e = m.userData.e; m.position.set(e.x, e.y + (e.t === 'fish' ? .5 + e.len * .3 : e.t === 'gem' ? .5 : .55) + sin(T * 3 + e.x) * .05, e.z + .12); m.rotation.y = T * 2.4; }
    if (run) { stepRun(dt); if (run && run.st === 'lead' && run.q.k === 'find' && run.q.miss > 1 && (glowT -= dt) < 0) { glowT = .28; const e = run.q.e; burst(e.x + rnd(-.3, .3), e.y + rnd(-.2, .4), e.z + .3, 2, 'star', ['#ffe27a', '#ffffff'], 1.2, .16); } }
    if (boss) { boss.moving = false; if (abs(hero.x - boss.x) < 5) turn(boss, atan2(hero.x - boss.x, hero.z - boss.z), dt * 4); draw(boss, dt); } if ((chatT -= dt) < 0 && !run && !bn) { chatT = rnd(7, 13); const a = pick(pals.filter(p => abs(p.x - cx) < half)); if (a) say(a, tr(pick(CHAT[HALLS[hallAt(a.x)].k])), 3); }
    for (const a of pals) { wander(a, dt); for (const b of [run?.a, boss, ...pals]) if (b && a !== b) { const dx = a.x - b.x, dz = a.z - b.z, d = hypot(dx, dz); if (d < .95 && d > .01) { a.x += dx / d * dt * 1.4; a.z += dz / d * dt * 1.4; } } draw(a, dt); }
    const i = hereHall(); [[ui.l, i > 0 && i - 1, '‹'], [ui.r, i < 3 && i + 1, '›']].forEach(([b, k]) => { const on = k !== false && !q && !bn && ui.cam.hidden, id = on ? String(k) : ''; if (b.dataset.k !== id) { b.dataset.k = id; b.hidden = !on; if (on) { b.innerHTML = b === ui.l ? `<i>‹</i><span>${tr(HALLS[k].name)}</span>` : `<span>${tr(HALLS[k].name)}</span><i>›</i>`; b.style.setProperty('--c', HALLS[k].col); } } });
    out.signs.forEach((b, k) => { const p = project(hallX(k), H + .02, B), on = !q && !run && !bn && (tallN || ui.plate.hidden) && p[2] && p[0] > (tallN ? 60 : 210) && p[0] < SCR.w - (tallN ? 60 : 260); b.hidden = !on; if (on) { b.style.left = p[0] + 'px'; b.style.top = max(tallN ? 112 : 40, p[1]) + 'px'; } });
  }
  function pose() { /* 걷는 모습은 뼈대가 맡는다 */ }
  function view(l, e, tall, asp) {
    tallN = tall; const s = c.sheet(); const show = bn || showT > 0 || dance > 0 && D && abs(hero.x - DINO[0]) < 5 || run?.st === 'pose'; const d = tall ? clamp((show ? 4.55 : 3.45) / (T17 * asp), 16.5, show ? 34 : 25.5) : clamp(6.4 / (T17 * asp), 15.6, 19), hw = d * T17 * asp; half = hw; const x = clamp(show ? (tall ? .5 : -.2) : hero.x, LO - .9 + hw, HI + .9 - hw), el = tall ? .4 : .42, y = tall ? 2.6 : 2.35; cx = x; l.set(x, y, -.6); e.set(x, y + sin(el) * d, -.6 + cos(el) * d); return s;
  }
  const api = { start, leave, step, pose, view, tap, down1, move1, up1, grab: null, get live() { return live; }, opened() { walk = null; if (box) box.hidden = true; }, closed() { if (box) box.hidden = false; signs(); }, hide() { }, dDown() { }, dMove() { }, dUp() { }, stirDown() { }, stirMove() { }, stirUp() { }, get exhibits() { return E; }, get run() { return run; }, get bone() { return bn; }, get crate() { return crate; }, get dino() { return D; }, get food() { return food; }, get mom() { return mom; }, get thief() { return thief; }, get perch() { return perch; }, get pals() { return pals; }, open5, openCrate, answer, photo, feed, hop, centre, total, ready };
  return api;
}
