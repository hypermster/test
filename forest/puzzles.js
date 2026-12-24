// 꽃의 꿈속 수수께끼 열 가지. 모두 그때그때 새로 만들어지고, 풀 수 있는 문제만 나온다.
// 한 수수께끼 = { title, say, w, h, items | grid | walk, step(dt), next() }.  next()는 지금 해야 할 올바른 한 수(도움말과 시험에 쓴다).
import { tr, tt } from './lang.js';
import * as THREE from './vendor/three.module.min.js';
import { Clay, SHAPES, ANIMALS, animalMesh, PROPS, mesh, prim, MAT } from './models.js';

const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), int = n => Math.random() * n | 0, pick = a => a[int(a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), eq = (a, b) => a[0] === b[0] && a[1] === b[1];
export const COL = ['#ff6f91', '#ffc93c', '#5fb8f0', '#7ccf6a', '#b48cf0'];
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
function solid(geo, col, x, y, z, s) { const m = new THREE.Mesh(typeof geo === 'string' ? prim[geo] : geo, new THREE.MeshLambertMaterial({ color: col })); m.position.set(x, y, z); Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; m.userData.tint = true; return m; }
const glow = (m, k) => m.material.emissive.copy(m.material.color).multiplyScalar(k);

/* 1. 물길 잇기 */
function pipes(c) {
  const C = c.d < 2 ? 3 : c.d < 4 ? 4 : 5, Rw = c.d < 3 ? 3 : 4, S = 1.75, px = k => (k - (C - 1) / 2) * S, pz = r => (r - (Rw - 1) / 2) * S;
  let path; for (let t = 0; t < 400 && !path; t++) { const p = [[0, int(Rw)]], seen = new Set([p[0] + '']); while (p.length < 14) { const [x, y] = p.at(-1); if (x === C - 1 && p.length >= C + 1 + (c.d > 1) && Math.random() < .6) { path = p; break; } const n = shuffle(DIR).map(([a, b]) => [x + a, y + b]).find(q => q[0] >= 0 && q[0] < C && q[1] >= 0 && q[1] < Rw && !seen.has(q + '')); if (!n) break; seen.add(n + ''); p.push(n); } }
  path ??= Array.from({ length: C }, (_, i) => [i, 0]);
  const open = t => (t.bend ? [0, 1] : [0, 2]).map(k => (k + t.r) % 4), at = (x, y) => tiles.find(t => t.x === x && t.y === y), tiles = [];
  for (let y = 0; y < Rw; y++) for (let x = 0; x < C; x++) {
    const i = path.findIndex(p => p[0] === x && p[1] === y), t = { x, y, bend: Math.random() < .5, r: int(4), on: false };
    if (i >= 0) { const dirTo = q => DIR.findIndex(d => d[0] === q[0] - x && d[1] === q[1] - y), a = i ? dirTo(path[i - 1]) : 3, b = i < path.length - 1 ? dirTo(path[i + 1]) : 1; t.bend = (a - b + 4) % 2 === 1; t.need = [0, 1, 2, 3].filter(r => { t.r = r; const o = open(t); return o.includes(a) && o.includes(b); }); do t.r = int(4); while (t.need.includes(t.r) && Math.random() < .85); }
    const g = new THREE.Group(); g.position.set(px(x), 0, pz(y)); g.add(solid('box', '#f3dfb6', 0, .12, 0, [S * .94, .24, S * .94])); t.arms = [0, t.bend ? 1 : 2].map(k => { const v = k === 1; const m = solid('box', '#a98f78', v ? S * .24 : 0, .25, v ? 0 : (k ? 1 : -1) * S * .24, v ? [S * .47, .06, .5] : [.5, .06, S * .47]); g.add(m); return m; }); t.arms.push(solid('cyl', '#a98f78', 0, .25, 0, [.27, .065, .27])); g.add(t.arms[2]); g.rotation.y = -t.r * Math.PI / 2; t.g = g; t.ang = g.rotation.y; c.g.add(g); tiles.push(t);
  }
  const end = path.at(-1), pool = (x, z, col) => { const m = mesh(new Clay().add('disc', '#d9cfe0', [0, .15, 0], [.75, .3, .75]).add('disc', col, [0, .29, 0], [.6, .06, .6]).build()); m.position.set(x, 0, z); c.g.add(m); }; pool(px(0) - S * 1.02, pz(path[0][1]), '#5fc8f0'); const fl = c.wilt(px(C - 1) + S * 1.02, pz(end[1]));
  function flow() { tiles.forEach(t => t.on = false); let x = 0, y = path[0][1], from = 3; for (let n = 0; n < 40; n++) { const t = at(x, y); if (!t || t.on) break; const o = open(t); if (!o.includes(from)) break; t.on = true; const out = o.find(k => k !== from); if (x === end[0] && y === end[1] && out === 1) return true; x += DIR[out][0]; y += DIR[out][1]; from = (out + 2) % 4; } return false; }
  const paint = () => tiles.forEach(t => t.arms.forEach(a => { a.material.color.set(t.on ? '#4fc3f0' : '#a98f78'); glow(a, t.on ? .25 : 0); }));
  if (flow()) { const t = at(0, path[0][1]); t.r = (t.r + 1) % 4; t.g.rotation.y = -(t.ang = t.r * Math.PI / 2); t.ang = -t.r * Math.PI / 2; flow(); } paint();
  const items = tiles.map(t => ({ x: px(t.x), z: pz(t.y), y: .3, t, use() { t.r = (t.r + 1) % 4; t.ang -= Math.PI / 2; const n = tiles.filter(q => q.on).length, w = flow(); c.note(64 + tiles.filter(q => q.on).length * 2); if (tiles.filter(q => q.on).length > n) c.burst(px(t.x), .6, pz(t.y), 5, 'drop', ['#4fc3f0', '#c8f0fb']); paint(); if (w) { fl.bloom(); c.win(); } } }));
  return { title: '물길 잇기', say: '판을 돌려서 샘물이 시든 꽃까지 흐르게 해 주세요.', btn: '돌리기', w: C * S / 2 + 1.5, h: Rw * S / 2 + .4, items, step(dt) { tiles.forEach(t => t.g.rotation.y += (t.ang - t.g.rotation.y) * Math.min(1, dt * 14)); }, next: () => { for (const p of path) { const t = at(...p); if (!t.need.includes(t.r)) return items.find(i => i.t === t); } } };
}

/* 2. 꽃들의 노래 */
function song(c) {
  const n = c.d < 3 ? 4 : 5, len = Math.min(7, 3 + (c.d >> 1) + (c.d > 3)), N = [60, 64, 67, 72, 76], seq = Array.from({ length: len }, () => int(n)); for (let i = 1; i < len; i++) if (seq[i] === seq[i - 1]) seq[i] = (seq[i] + 1 + int(n - 1)) % n;
  let i = 0, busy = true, stage = Math.min(2, len); const pads = Array.from({ length: n }, (_, k) => { const a = Math.PI * (.12 + .76 * k / (n - 1)), x = -Math.cos(a) * 3.6, z = -Math.sin(a) * 2.6 + 1.2, m = solid(SHAPES.flower, COL[k], x, .9, z, 1); m.rotation.x = -.65; c.g.add(m); const stem = solid('cyl', '#63b35c', x, .4, z, [.1, .8, .1]); c.g.add(stem); const f = mesh(new Clay().add('ball', '#fff3c9', [0, 0, .2], [.36, .36, .14]).pair('ball', '#3a2a33', [.13, .06, .33], [.045, .07, .03]).add('smile', '#3a2a33', [0, -.08, .33], [.08, .07, .05], [0, 0, Math.PI]).build()); m.add(f); return { m, t: 0 }; });
  const ping = k => { pads[k].t = 1; c.note(N[k], .55); const p = pads[k].m.position; c.burst(p.x, 1.6, p.z, 3, 'heart', [COL[k]]); };
  const play = () => { busy = true; i = 0; seq.slice(0, stage).forEach((k, j) => c.wait(.7 + j * .62, () => ping(k))); c.wait(.7 + stage * .62, () => { busy = false; c.say('이제 같은 순서로 눌러 보세요!'); }); }; play();
  const items = pads.map((p, k) => ({ x: p.m.position.x, z: p.m.position.z, y: 1, r: 1.9, use() { if (busy) return; ping(k); if (seq[i] !== k) { c.err('앗, 순서가 달라요. 다시 들어 볼까요?'); return play(); } if (++i === stage) { if (stage === len) return c.win(); stage++; busy = true; c.say('잘했어요! 하나 더 늘어나요.'); c.wait(.5, play); } } }));
  return { title: '꽃들의 노래', say: '꽃들이 부르는 순서를 잘 듣고 따라 해 주세요.', btn: '누르기', w: 4.6, h: 3, items, step(dt) { pads.forEach(p => { p.t = Math.max(0, p.t - dt * 2.4); p.m.scale.setScalar(1 + p.t * .3); glow(p.m, p.t * .6); }); }, next: () => busy ? null : items[seq[i]] };
}

/* 3. 시소 맞추기 */
function scale(c) {
  const n = c.d < 3 ? 4 : 5, k = c.d < 3 ? 2 : 3, max = 4 + Math.min(5, c.d); let ws, sol, sum;
  do { ws = shuffle(Array.from({ length: max }, (_, i) => i + 1)).slice(0, n); sol = shuffle(ws.map((_, i) => i)).slice(0, k); sum = sol.reduce((a, i) => a + ws[i], 0); } while (ws.includes(sum) || sum < 4);
  const beam = new THREE.Group(); beam.position.set(0, 1.25, -1); beam.add(solid('box', '#e8a96a', 0, 0, 0, [6.2, .2, .5])); c.g.add(beam); const base = mesh(new Clay().add('roof', '#c98652', [0, .55, -1], [.8, 1.2, .8], [0, .78, 0]).build()); c.g.add(base);
  const plate = x => { const p = solid('disc', '#ffd9e4', x, .16, 0, [1.35, .12, 1]); beam.add(p); }; plate(-2.5); plate(2.5); const rock = mesh(PROPS.rock().build()); rock.position.set(-2.6, .22, 0); rock.scale.setScalar(1.3); beam.add(rock);
  const tagN = c.tag(`${tr('돌')} <b class="n">${sum}</b>`), tagS = c.tag(''); const A = ws.map((w, i) => { const m = animalMesh(c.kinds[i % c.kinds.length]); m.scale.setScalar(.95); c.g.add(m); const x = (i - (n - 1) / 2) * 1.9; m.position.set(x, 0, 2.3); return { m, w, x, on: false, tag: c.tag(`<b class="n">${w}</b>`) }; });
  const total = () => A.reduce((a, q) => a + (q.on ? q.w : 0), 0); let ang = .22;
  const items = A.map((a, i) => ({ get x() { return a.m.position.x; }, get z() { return a.m.position.z; }, y: .7, use() { a.on = !a.on; c.note(a.on ? 72 : 67); if (total() === sum) { c.say('딱 맞았어요!'); c.wait(.7, () => c.win()); } else c.say(total() > sum ? '너무 무거워요. 누가 내려올까요?' : total() ? tt`지금 ${total()}, 돌은 ${sum}이에요.` : ''); } }));
  return { title: '시소 맞추기', say: '동물 친구를 태워서 돌과 무게를 똑같이 맞춰 주세요.', btn: '태우기', w: Math.max(4.4, n), h: 3, items, step(dt) {
    ang += (clamp((sum - total()) * .06, -.26, .26) - ang) * Math.min(1, dt * 5); beam.rotation.z = ang; let s = 0; const cnt = A.filter(a => a.on).length;
    A.forEach(a => { const on = a.on, lx = 2.5 + (s++ * 0) + (on ? (A.filter(q => q.on).indexOf(a) - (cnt - 1) / 2) * .8 : 0), tx = on ? Math.cos(ang) * lx : a.x, ty = on ? 1.25 + Math.sin(ang) * lx + .25 : 0, tz = on ? -1 : 2.3, q = Math.min(1, dt * 9), p = a.m.position; const far = Math.hypot(p.x - tx, p.z - tz); p.x += (tx - p.x) * q; p.z += (tz - p.z) * q; p.y += (ty + Math.min(1, far) * .9 - p.y) * q; c.put(a.tag, p.x, p.y + 1.55, p.z); });
    c.put(tagN, -2.6, 2.7, -1); tagS.textContent = tt`합 ${total()}`; c.put(tagS, 2.5, 3.6, -1); }, next: () => { const i = A.findIndex((a, k) => a.on !== sol.includes(k)); return total() === sum ? null : items[i]; } };
}

/* 4. 나는 누구일까요 */
const TR = [
  ['귀가 아주 길어요', '귀가 길지 않아요', 'rabbit'], ['꼬리가 크고 폭신해요', '꼬리가 크고 폭신하지는 않아요', 'fox squirrel'], ['머리에 뿔이 있어요', '머리에 뿔이 없어요', 'deer unicorn'], ['부리가 있어요', '부리가 없어요', 'duck penguin'],
  ['알에서 태어나요', '알에서 태어나지 않아요', 'turtle duck penguin'], ['등에 단단한 껍데기가 있어요', '등에 껍데기가 없어요', 'turtle'], ['뾰족뾰족한 가시가 있어요', '가시가 없어요', 'hedgehog'], ['나무를 아주 잘 타고 도토리를 모아요', null, 'squirrel'], ['물속에서 헤엄을 잘 쳐요', null, 'turtle duck penguin seal'],
  ['야옹 하고 울어요', '야옹 하고 울지 않아요', 'cat'], ['멍멍 하고 짖어요', '멍멍 짖지 않아요', 'puppy'], ['털이 몽실몽실 곱슬해요', null, 'sheep'], ['볼에 먹이를 잔뜩 넣어요', null, 'hamster squirrel'], ['꿀을 좋아해요', null, 'bear'], ['발 대신 지느러미가 있어요', '지느러미가 없어요', 'seal'], ['날개가 있어요', '날개가 없어요', 'duck penguin'], ['다리가 넷이에요', '다리가 넷이 아니에요', 'rabbit deer fox cat turtle squirrel hedgehog bear puppy sheep unicorn hamster'],
].map(([y, n, s]) => ({ y, n, s: s.split(' ') }));
function riddle(c) {
  const rounds = c.d < 3 ? 2 : 3, n = Math.min(6, 4 + (c.d >> 1)); let round = 0, A = [], ans, clues = [], items = [];
  function deal() {
    A.forEach(a => c.g.remove(a.m)); let kinds;
    for (let t = 0; t < 300; t++) { kinds = shuffle(Object.keys(ANIMALS)).slice(0, n); ans = pick(kinds); let left = kinds; clues = []; const pool = shuffle(TR); // 아니라는 단서부터 줘서 하나씩 지워 나가게 한다
      for (const neg of [true, false]) for (const q of pool) { const yes = q.s.includes(ans); if (yes === neg || (!yes && !q.n)) continue; const r = left.filter(k => q.s.includes(k) === yes); if (r.length < left.length && (r.length > 1 || clues.length)) { left = r; clues.push(yes ? q.y : q.n); } if (left.length === 1) break; } if (left.length === 1 && clues.length >= 2 && clues.length <= 3) break; }
    A = kinds.map((k, i) => { const m = animalMesh(k), row = n > 4 ? i % 3 : i, cols = n > 4 ? 3 : 2, x = n > 4 ? (row - 1) * 2.3 : (i % 2 - .5) * 3, z = (n > 4 ? i / 3 | 0 : i / 2 | 0) * 2.5 - 1; m.position.set(x, 0, z); m.scale.setScalar(1.2); c.g.add(m); return { m, k, no: 0, x }; });
    items.length = 0; A.forEach(a => items.push({ x: a.m.position.x, z: a.m.position.z, y: .8, a, use() { if (a.out || a.win) return; if (a.k === ans) { a.win = true; c.note(79); c.burst(a.x, 1.6, a.m.position.z, 12, 'heart'); if (++round === rounds) c.win(); else { c.say(tt`맞아요, ${ANIMALS[a.k].name}! 다음 문제예요.`); c.wait(1.3, deal); } } else { a.no = 1; a.out = true; c.err(tt`${ANIMALS[a.k].name}? 단서를 다시 읽어 보세요.`, true); } } })); c.clue(clues);
  } deal();
  return { title: '나는 누구일까요?', say: '단서에 모두 맞는 동물을 찾아 주세요.', btn: '너구나!', w: 3.7, h: 2.8, items, step(dt, T) { A.forEach(a => { a.no = Math.max(0, a.no - dt); a.m.rotation.y = Math.sin(T * 22) * a.no * .7; a.m.position.y = a.win ? Math.abs(Math.sin(T * 8)) * .5 : 0; if (a.out) a.m.scale.setScalar(Math.max(.75, a.m.scale.x - dt)); }); }, next: () => items.find(i => i.a.k === ans && !i.a.win) };
}

/* 5. 도토리 숨바꼭질 (잘 보고 따라가기) */
function cups(c) {
  const n = c.d < 4 ? 3 : 4, rounds = 3; let round = 0, busy = true, seed = int(n); const X = k => (k - (n - 1) / 2) * 2.4, pots = Array.from({ length: n }, (_, k) => { const g = new Clay().add('taper', COL[k % 5], [0, .62, 0], [.82, 1.15, .82]).add('ring', '#fff', [0, .14, 0], [.8, .8, .3], [1.57, 0, 0]).add(SHAPES.star, '#ffe27a', [0, .62, .72], .2, [-.32, 0, 0]).build(), m = mesh(g); m.position.set(X(k), 0, 0); c.g.add(m); return { m, slot: k, lift: 0, want: 0 }; });
  const nut = solid(SHAPES.heart, '#ff5f85', 0, .45, 0, .36); c.g.add(nut);
  function go() {
    busy = true; pots.forEach(p => p.want = 0); pots[seed].want = 1.5; c.say(tt`하트가 어디 숨는지 잘 보세요! (${round + 1}/${rounds})`); c.wait(1.2, () => pots[seed].want = 0); let t = 1.8; const sp = Math.max(.26, .56 - c.d * .05 - round * .06), k = 3 + round + c.d;
    for (let j = 0; j < k; j++) { c.wait(t, () => { const a = int(n); let b = int(n - 1); if (b >= a) b++; const p = pots.find(q => q.slot === a), q = pots.find(r => r.slot === b); p.slot = b; q.slot = a; p.mv = q.mv = { t: 0, d: sp }; p.from = X(a); q.from = X(b); p.sg = 1; q.sg = -1; c.note(62 + j % 5 * 2, .15); }); t += sp + .07; }
    c.wait(t + .1, () => { busy = false; c.say('하트는 어디 있을까요?'); });
  } go();
  const items = pots.map((p, k) => ({ get x() { return p.m.position.x; }, z: 0, y: .7, use() { if (busy) return; busy = true; p.want = 1.5; if (k === seed) { c.note(79); c.burst(p.m.position.x, 1, 0, 12, 'heart'); if (++round === rounds) return c.win(); c.wait(1.1, () => { p.want = 0; }); c.wait(1.5, go); } else { pots[seed].want = 1.5; c.err('아깝다! 저기 있었네요.'); c.wait(1.6, go); } } }));
  return { title: '하트 숨바꼭질', say: '하트가 숨은 화분을 끝까지 눈으로 따라가 주세요.', btn: '열기', w: n * 1.2 + .5, h: 2.6, items, step(dt, T) { pots.forEach(p => { p.lift += (p.want - p.lift) * Math.min(1, dt * 9); let x = X(p.slot), z = 0; if (p.mv) { p.mv.t += dt / p.mv.d; const e = Math.min(1, p.mv.t), s = e * e * (3 - 2 * e); x = p.from + (x - p.from) * s; z = Math.sin(s * Math.PI) * 1.1 * p.sg; if (e === 1) p.mv = null; } p.m.position.set(x, p.lift, z); }); const s = pots[seed]; nut.position.set(s.m.position.x, .45, s.m.position.z); nut.rotation.y = T * 2; nut.visible = s.lift > .1; }, next: () => busy ? null : items[seed] };
}

/* 6. 무늬 잇기 */
function pattern(c) {
  const rules = [[0, 1], [0, 0, 1], [0, 1, 1], [0, 1, 2]].concat(c.d > 1 ? [[0, 0, 1, 1], [0, 1, 2, 1], [0, 1, 0, 2]] : [], c.d > 2 ? ['grow', [0, 1, 1, 2], [0, 1, 2, 2]] : []), order = shuffle(rules), rounds = 3, NN = 8; let round = 0, objs = [], items = [], ans = [], i = 0, holes, row, busy;
  const sh = Object.keys(SHAPES), obj = (e, x, y, z, s) => { const m = solid(SHAPES[e.s], e.c, x, y, z, s); m.rotation.x = -.6; c.g.add(m); objs.push(m); return m; };
  function deal() {
    busy = false; objs.forEach(m => c.g.remove(m)); objs = []; items.length = 0; i = 0; const shs = shuffle(sh), cs = shuffle(COL), E = [0, 1, 2].map(k => ({ s: shs[c.d > 2 && k === 2 ? 0 : k], c: cs[k] })), r = order[round]; row = r === 'grow' ? [0, 1, 0, 0, 1, 0, 0, 0] : Array.from({ length: NN }, (_, k) => r[k % r.length]);
    const nh = round && c.d > 1 ? 2 : 1; holes = nh === 1 ? [NN - 1 - (c.d > 1 ? int(2) : 0)] : [NN - 3, NN - 1]; ans = holes.map(k => row[k]); const pos = k => [(k % 4 - 1.5) * 1.75, k < 4 ? -2 : -.35];
    row.forEach((e, k) => { const [x, z] = pos(k); const b = solid('disc', '#fff6e6', x, .1, z, [.76, .2, .76]); c.g.add(b); objs.push(b); if (!holes.includes(k)) obj(E[e], x, .75, z, .5); else b.material.color.set('#c9b4f0'); });
    const opt = shuffle([...new Set(row)].map(e => ({ ...E[e], e })).concat({ s: shs[0], c: cs[3], e: 8 }, { s: shs[3], c: cs[0], e: 9 }).slice(0, 4)); opt.forEach((o, k) => { const x = (k - (opt.length - 1) / 2) * 1.75, z = 2.4; const p = solid('disc', '#ffe3a8', x, .12, z, [.8, .24, .8]); c.g.add(p); objs.push(p); const m = obj(o, x, .85, z, .55); items.push({ x, z, y: .8, o, use() { if (busy) return; if (o.e !== ans[i]) { m.userData.no = 1; return c.err('무늬를 처음부터 소리 내어 읽어 보세요.'); } const [hx, hz] = pos(holes[i]); obj(o, hx, .75, hz, .5); c.note(72 + i * 4); c.burst(hx, 1, hz, 8, 'star'); if (++i === ans.length) { busy = true; if (++round === rounds) c.wait(.4, () => c.win()); else { c.say(tt`잘했어요! (${round}/${rounds})`); c.wait(1, deal); } } } }); });
  } deal();
  return { title: '무늬 잇기', say: '보라색 빈칸에 들어갈 모양을 아래에서 골라 주세요.', btn: '고르기', w: 4, h: 3.3, items, step() {}, next: () => busy ? null : items.find(q => q.o.e === ans[i]) };
}

/* 7. 짝 찾기 */
function memory(c) {
  const [C, Rw] = c.d < 2 ? [4, 2] : c.d < 4 ? [4, 3] : [4, 4], ks = shuffle(Object.keys(ANIMALS)).slice(0, C * Rw / 2), deck = shuffle([...ks, ...ks]); let open = [], busy = false, left = ks.length; const known = new Set();
  const cards = deck.map((k, i) => { const x = (i % C - (C - 1) / 2) * 1.8, z = ((i / C | 0) - (Rw - 1) / 2) * 1.8, g = new THREE.Group(); g.position.set(x, .12, z); const b = solid('box', '#ff9fc4', 0, 0, 0, [1.55, .2, 1.55]), s = solid(SHAPES.flower, '#fff', 0, .13, 0, [.42, .42, .3]); s.rotation.x = -Math.PI / 2; g.add(b, s); const m = animalMesh(k); m.scale.setScalar(.001); g.add(m); c.g.add(g); return { k, x, z, m, s, b, up: 0, on: false }; });
  const items = cards.map((q, i) => ({ x: q.x, z: q.z, y: .3, q, use() { if (busy || q.on) return; q.on = true; known.add(i); c.note(67 + open.length * 5); open.push(q); if (open.length < 2) return; const [a, b] = open; open = []; if (a.k === b.k) { c.note(79); a.got = b.got = true; c.burst(a.x, 1, a.z, 7, 'heart'); c.burst(b.x, 1, b.z, 7, 'heart'); if (!--left) c.wait(.6, () => c.win()); } else { busy = true; c.wait(.95, () => { a.on = b.on = false; busy = false; }); } } }));
  return { title: '짝 찾기', say: '카드를 두 장씩 뒤집어 같은 동물끼리 만나게 해 주세요.', btn: '뒤집기', w: 4, h: Rw * .9 + .5, items, step(dt, T) { cards.forEach(q => { q.up += ((q.on ? 1 : 0) - q.up) * Math.min(1, dt * 12); q.m.scale.setScalar(Math.max(.001, q.up * .78)); q.m.position.y = .1 + (q.got ? Math.abs(Math.sin(T * 5 + q.x)) * .25 : 0); q.s.visible = q.up < .3; q.b.material.color.set(q.got ? '#ffe27a' : q.on ? '#fff3df' : '#ff9fc4'); }); }, next: () => { if (busy) return null; if (open.length) return items.find(i => !i.q.on && i.q.k === open[0].k); return items.find(i => !i.q.on); } };
}

/* 8. 아기 오리 몰기 */
function herd(c) {
  const n = Math.min(6, 2 + c.d), AR = 5.6, inPen = q => Math.abs(q.x) < 1.75 && q.z < -2.5; const f = new Clay(); for (const s of [1, -1]) for (let k = 0; k < 5; k++) f.add('box', '#fff', [s * 2.05, .4, -2.4 - k * .65], [.16, .85, .2]); for (const s of [1, -1]) for (const y of [.28, .58]) f.add('box', '#ffe3ee', [s * 2.05, y, -3.7], [.1, .12, 2.8]); for (let k = 0; k < 7; k++) f.add('box', '#fff', [-1.95 + k * .65, .4, -5.05], [.2, .85, .16]); f.add('box', '#ffe3ee', [0, .5, -5.05], [4.1, .12, .1]).add('disc', '#7fd4ee', [0, .03, -3.9], [1.5, .06, 1]); c.g.add(mesh(f.build()));
  const D = Array.from({ length: n }, (_, k) => { const m = animalMesh('duck'); m.scale.setScalar(.72); c.g.add(m); const a = .3 + k / n * 2.6; return { m, x: Math.cos(a) * 3.4, z: Math.sin(a) * 2.8 + .5, a: rnd(6), in: false, t: rnd(6), v: 0 }; }); let count = 0;
  function enter(d) { d.in = true; count++; c.note(72 + count * 2); c.burst(d.x, 1, d.z, 6, 'heart'); c.say(count < n ? tt`${count}마리 들어갔어요. ${n - count}마리 남았어요!` : ''); if (count === n) c.wait(.5, () => c.win()); }
  return { title: '아기 오리 몰기', say: '오리는 무서우면 반대쪽으로 달아나요. 뒤에서 살살 몰아 울타리 안 연못에 넣어 주세요.', w: 5.4, h: 5, walk: true, start: [0, 3.4], bound(p) { const r = Math.hypot(p.x, p.z), m = AR + .2; if (r > m) { p.x *= m / r; p.z *= m / r; } if (Math.abs(p.x) < 2.4 && p.z < -2.1) { if (Math.abs(p.x) > 2 && p.z < -2.5) p.x = Math.sign(p.x) * 2.4; else p.z = -2.1; } },
    step(dt, T, p) { D.forEach(d => { d.t += dt * 9; let vx = 0, vz = 0; if (d.in) { const tx = Math.sin(d.a + T * .5) * 1, tz = -3.9 + Math.cos(d.a + T * .5) * .6; vx = (tx - d.x) * 1.6; vz = (tz - d.z) * 1.6; } else {
      const dx = d.x - p.x, dz = d.z - p.z, q = Math.hypot(dx, dz) || 1; if (q < 3) { const s = 5 * (1 - q / 3) + 1.6; vx = dx / q * s; vz = dz / q * s; } else { vx = Math.cos(d.a) * .5; vz = Math.sin(d.a) * .5; if (Math.random() < dt * .6) d.a = rnd(6.28); }
      for (const o of D) if (o !== d && !o.in) { const ex = d.x - o.x, ez = d.z - o.z, e = Math.hypot(ex, ez); if (e < .8 && e > .01) { vx += ex / e * 1.5; vz += ez / e * 1.5; } }
      if (d.z < -.4 && Math.abs(d.x) < 2.3 && q < 3) { vx -= d.x * 1.2; } const r = Math.hypot(d.x, d.z); if (r > AR - .7) { vx -= d.x / r * 3; vz -= d.z / r * 3; if (q < 2) { vx += -d.z / r * 3 * (d.x * dz - d.z * dx > 0 ? 1 : -1); vz += d.x / r * 3 * (d.x * dz - d.z * dx > 0 ? 1 : -1); } } }
      const ox = d.x, oz = d.z; d.x += vx * dt; d.z += vz * dt; if (!d.in) { if (Math.abs(d.x) < 2.35 && d.z < -2.3) { if (Math.abs(ox) >= 1.8 && oz < -2.3) d.x = Math.sign(ox) * 2.4; else if (Math.abs(d.x) > 1.8) d.x = Math.sign(d.x) * 1.8; } if (inPen(d)) enter(d); }
      const sp = Math.hypot(vx, vz); d.m.position.set(d.x, Math.abs(Math.sin(d.t)) * Math.min(.18, sp * .06), d.z); if (sp > .3) d.m.rotation.y = Math.atan2(vx, vz); }); },
    help() { const d = D.find(q => !q.in); if (d) { d.x = 0; d.z = -3; enter(d); } }, ducks: D, next: () => null };
}

/* 9. 얼음 미끄럼 길 */
function ice(c) {
  const N = c.d < 4 ? 6 : 7, S = 1.3, P = k => (k - (N - 1) / 2) * S, want = 3 + Math.min(4, c.d); let rocks, start, goal, best;
  const slide = (p, k) => { let [x, y] = p; for (;;) { const a = x + DIR[k][0], b = y + DIR[k][1]; if (a < 0 || b < 0 || a >= N || b >= N || rocks.has(a + ',' + b)) return [x, y]; x = a; y = b; if (goal && x === goal[0] && y === goal[1]) return [x, y]; } };
  const solve = from => { const q = [[from, null, null]], seen = new Set([from + '']); for (let i = 0; i < q.length; i++) { const [p] = q[i]; if (goal && eq(p, goal)) { const w = []; for (let e = q[i]; e[1] !== null; e = e[2]) w.unshift(e[1]); return w; } for (let k = 0; k < 4; k++) { const n = slide(p, k); if (!seen.has(n + '')) { seen.add(n + ''); q.push([n, k, q[i]]); } } } return null; };
  for (let t = 0; t < 1500; t++) { rocks = new Set(); for (let k = 0; k < N + int(4); k++) rocks.add(int(N) + ',' + int(N)); start = [int(N), N - 1]; goal = [int(N), int(N - 2)]; if (rocks.has(start + '') || rocks.has(goal + '')) continue; const w = solve(start); if (!w) continue; if (!best || Math.abs(w.length - want) < Math.abs(best.w.length - want)) best = { rocks, start, goal, w }; if (w.length === want) break; } ({ rocks, start, goal } = best);
  const plate = solid('box', '#bfe6fb', 0, .02, 0, [N * S + .1, .12, N * S + .1]); c.g.add(plate); for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if ((x + y) % 2) { const t = solid('box', '#d8f2ff', P(x), .06, P(y), [S, .08, S]); t.castShadow = false; c.g.add(t); }
  const rk = PROPS.rock().add('lo', '#fff', [0, .55, 0], [.48, .18, .4]).build(); for (const r of rocks) { const [x, y] = r.split(',').map(Number), m = mesh(rk); m.position.set(P(x) - .08, .06, P(y)); m.rotation.y = rnd(-.3, .3); c.g.add(m); }
  const edge = new Clay(); for (let k = -1; k <= N; k++) for (const [x, z] of [[P(k), P(-1) + .2], [P(k), P(N) - .2], [P(-1) + .2, P(k)], [P(N) - .2, P(k)]]) edge.add('lo', '#fff', [x, .15, z], [.62, .38, .45]); c.g.add(mesh(edge.build())); c.g.add(solid('disc', '#ffd24a', P(goal[0]), .1, P(goal[1]), [.56, .1, .56])); const fl = c.wilt(P(goal[0]), P(goal[1]), .6);
  let pos = [...start], mv = null; const o = { title: '얼음 미끄럼 길', say: '한번 밀면 부딪힐 때까지 미끄러져요. 꽃까지 가는 길을 찾아 주세요.', w: N * S / 2 + .7, h: N * S / 2 + .5, grid: true, start: [P(start[0]), P(start[1])],
    move(k) { if (mv) return; const n = slide(pos, k); if (eq(n, pos)) return c.note(52, .1); mv = { a: pos, b: n, t: 0, d: Math.abs(n[0] - pos[0]) + Math.abs(n[1] - pos[1]) }; pos = n; c.note(76, .3); return true; },
    step(dt, T, p) { if (!mv) return; mv.t += dt * 11 / mv.d; const e = Math.min(1, mv.t); p.x = P(mv.a[0]) + (P(mv.b[0]) - P(mv.a[0])) * e; p.z = P(mv.a[1]) + (P(mv.b[1]) - P(mv.a[1])) * e; if (e < 1) return; mv = null; if (eq(pos, goal)) { fl.bloom(); return c.win(); } if (!solve(pos)) { c.err('길이 막혔어요. 처음 자리로 돌아갈게요.'); c.wait(.5, () => { pos = [...start]; p.x = P(pos[0]); p.z = P(pos[1]); }); } },
    busy: () => !!mv, next: () => { const w = !mv && solve(pos); return w && w.length ? { dir: w[0] } : null; } }; return o;
}

/* 10. 한 번에 모두 밟기 */
function stroke(c) {
  const C = c.d < 3 ? 4 : 5, Rw = c.d < 5 ? 4 : 5, S = 1.55, len = Math.min(C * Rw - 2, 8 + c.d * 2), P = (p) => [(p[0] - (C - 1) / 2) * S, (p[1] - (Rw - 1) / 2) * S]; let path;
  for (let t = 0; t < 4000; t++) { const p = [[int(C), int(Rw)]], seen = new Set([p[0] + '']); while (p.length < len) { const [x, y] = p.at(-1), n = shuffle(DIR).map(([a, b]) => [x + a, y + b]).filter(q => q[0] >= 0 && q[0] < C && q[1] >= 0 && q[1] < Rw && !seen.has(q + '')); if (!n.length) break; const deg = q => DIR.filter(([a, b]) => { const r = [q[0] + a, q[1] + b]; return r[0] >= 0 && r[0] < C && r[1] >= 0 && r[1] < Rw && !seen.has(r + ''); }).length; const z = Math.random() < .5 ? n[0] : n.sort((a, b) => deg(a) - deg(b))[0]; seen.add(z + ''); p.push(z); } if (!path || p.length > path.length) path = p; if (path.length === len) break; }
  const tiles = new Map(path.map((p, i) => { const [x, z] = P(p), m = solid('box', '#ffffff', x, .14, z, [S * .9, .28, S * .9]); c.g.add(m); return [p + '', { m, i, on: false }]; })); const walk = [path[0]]; tiles.get(path[0] + '').on = true; let mv = null;
  const paint = () => tiles.forEach(t => { const k = walk.findIndex(q => tiles.get(q + '') === t); t.m.material.color.set(k >= 0 ? COL[k % 5] : '#ffffff'); t.on = k >= 0; }); paint();
  const solve = () => { // 지금 자리에서 이어서 풀 수 있는지
    let n = 0; const seen = new Set(walk.map(String)), go = (p, l) => { if (seen.size === tiles.size) return l; if (++n > 60000) return null; for (let k = 0; k < 4; k++) { const q = [p[0] + DIR[k][0], p[1] + DIR[k][1]], s = q + ''; if (!tiles.has(s) || seen.has(s)) continue; seen.add(s); const r = go(q, [...l, k]); if (r) return r; seen.delete(s); } return null; }; return go(walk.at(-1), []); };
  return { title: '무지개 징검다리', say: '모든 칸을 딱 한 번씩 밟아 주세요. 막히면 온 길로 되돌아가면 돼요.', w: C * S / 2 + .7, h: Rw * S / 2 + .6, grid: true, start: P(path[0]), y: .28,
    move(k) { if (mv) return; const p = walk.at(-1), q = [p[0] + DIR[k][0], p[1] + DIR[k][1]], t = tiles.get(q + ''); if (!t) return c.note(52, .1); if (walk.length > 1 && eq(walk.at(-2), q)) walk.pop(); else if (t.on) return c.say('이미 밟은 칸이에요. 되돌아가려면 온 길로 가요.'), c.note(52, .1); else walk.push(q); mv = { a: P(p), b: P(q), t: 0 }; c.note([60, 62, 64, 67, 69, 72, 74, 76, 79, 81][walk.length % 10], .3); paint(); return true; },
    step(dt, T, p) { if (mv) { mv.t += dt * 7; const e = Math.min(1, mv.t); p.x = mv.a[0] + (mv.b[0] - mv.a[0]) * e; p.z = mv.a[1] + (mv.b[1] - mv.a[1]) * e; if (e === 1) { mv = null; if (walk.length === tiles.size) c.win(); } } }, busy: () => !!mv,
    next: () => { if (mv) return null; const w = solve(); if (w && w.length) return { dir: w[0] }; const a = walk.at(-1), b = walk.at(-2); return b ? { dir: DIR.findIndex(d => d[0] === b[0] - a[0] && d[1] === b[1] - a[1]) } : null; } };
}

export const PUZZLES = { pipes, song, scale, riddle, cups, pattern, memory, herd, ice, stroke };
export const PNAME = { pipes: '물길 잇기', song: '꽃들의 노래', scale: '시소 맞추기', riddle: '나는 누구일까요', cups: '하트 숨바꼭질', pattern: '무늬 잇기', memory: '짝 찾기', herd: '아기 오리 몰기', ice: '얼음 미끄럼 길', stroke: '무지개 징검다리' };
export const SIGN = ['pipes', 'herd', 'cups', 'ice', 'stroke'];   // 마을마다 대표 수수께끼
// 대장 먹구름이 먹고 싶은 것
export const CRAVE = { carrot: ['땅속에서 자라요', '주황색이에요', '아삭아삭 씹혀요'], fish: ['물에서 왔어요', '비늘이 있어요', '고양이가 아주 좋아해요'], acorn: ['나무에서 떨어져요', '모자를 쓰고 있어요', '다람쥐가 숨겨 둬요'], soup: ['마시는 거예요', '따뜻해요', '컵에 담겨 있어요'], jelly: ['말랑말랑해요', '아주 달콤해요', '밤하늘에 있는 모양이에요'] };
