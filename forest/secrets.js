// 우리 마을의 비밀: 무엇이든 누르면 바로 움직이고 소리가 난다. 그 속에 비밀 스물네 가지가 숨어 있다
import * as THREE from './vendor/three.module.min.js';
import { SHAPES, MAT, DECOS, cloudMesh, smile, need } from './models.js';
import { META } from './shop/index.js';
import { bugMesh } from './bugs.js';
import { PETS } from './pets.js';
import { toy, toyGeo, NOTES, SONG, REST } from './toys.js';
import { darkness, over } from './quest/kit.js';
import { land } from './lush.js';
import { tr } from './lang.js';
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), { sin, cos, PI, hypot, abs } = Math;
const RAIN = ['#ff7f8f', '#ffb35a', '#ffe06a', '#8fdc7a', '#7fc4f5', '#b998f2'], LEAF = { cherry: ['#ffb0ca', '#ffd0e0', '#ff9dbd'], green: ['#7cc668', '#a4e08a', '#5faf50'], maple: ['#f58a45', '#ffb04d', '#e86a3a'], bloom: ['#ffffff', '#ffe3ee', '#ffd0e0'], fruit: ['#7cc668', '#a4e08a', '#ffa53c'], redmaple: ['#e55d48', '#f58a45', '#ff8a6a'], gold: ['#ffd24a', '#ffc04a', '#ffe58a'], pine: ['#ffffff', '#e4f0fc', '#7fae8a'] };

/* 이름: [무리, 제목, 귀띔, 찾는 법] */
export const SECRETS = {
  knock: [0, '춤추는 우리 집', '문 안쪽에 누가 있을까?', '우리 집 문을 똑똑똑, 세 번 두드려요.'],
  puff: [0, '굴뚝 속 꼬마 구름', '굴뚝이 자꾸 간질간질하대요.', '굴뚝을 콕콕콕, 세 번 눌러요.'],
  score: [0, '색깔 악보', '창문 안에 알록달록한 종이가 있어요.', '창문을 세 번 눌러요.'],
  piano: [0, '버섯 피아노', '버섯마다 다른 소리가 나요.', '창문에서 나온 색깔 악보의 차례대로 버섯을 눌러요.'],
  ball: [0, '지붕 위의 공', '지붕에 동그란 것이 끼어 있어요.', '지붕 위의 공을 세 번 눌러요.'],
  frog: [0, '우체통에 사는 친구', '우체통이 혼자서 덜컹거려요.', '우체통을 세 번 눌러요.'],
  night: [0, '반딧불이의 밤', '문 옆의 등불을 끄면 어떻게 될까?', '문 옆에 서 있는 등불을 눌러요.'],
  wish: [0, '별똥별 소원', '깜깜한 밤에는 하늘에서 뭔가 휙 지나가요.', '등불을 끄고 기다리다가, 휙 지나가는 별을 눌러요.'],
  bird: [1, '벚꽃 속 잠꾸러기', '벚꽃나무에서 코 고는 소리가 나요.', '분홍 벚꽃나무 하나를 세 번 눌러 흔들어요.'],
  bloom: [1, '커다란 꽃', '빈 화분이 씨앗을 기다려요.', '벚꽃나무에서 나온 씨앗을 화분에 심고, 물통이나 꼬마 구름을 눌러 물을 줘요.'],
  key: [1, '꽃 속의 열쇠', '커다란 꽃이 무언가를 꼭 안고 있어요.', '다 자란 커다란 꽃을 눌러요.'],
  chest: [1, '잠긴 보물 상자', '이 자물쇠에 맞는 열쇠는 어디 있을까?', '꽃에서 나온 열쇠를 가지고 보물 상자를 눌러요.'],
  rock: [1, '눈을 뜬 바위', '바위 하나가 나를 쳐다본 것 같아요.', '마당의 바위를 지켜보다가 눌러 봐요.'],
  mole: [1, '까꿍 두더지', '흙더미 속에서 누가 장난을 쳐요.', '흙더미에서 나온 두더지를 세 번 눌러요.'],
  clover: [1, '행운의 네잎클로버', '토끼풀 사이에 하나만 달라요.', '토끼풀이 모인 곳에서 잎이 네 장인 것을 눌러요.'],
  acorn: [1, '도토리 비', '주황 나무가 무거워 보여요.', '주황 단풍나무 하나를 세 번 눌러 흔들어요.'],
  apple: [2, '사과 나눠 먹기', '친구가 배고프대요. 뭘 좋아할까?', '초록 나무 하나를 세 번 흔들고, 떨어진 사과를 주워 친구를 눌러요.'],
  pass: [2, '공놀이 친구', '공은 혼자 차면 심심해요.', '지붕에서 내려온 공을 친구에게 굴려 봐요.'],
  tickle: [2, '간질간질', '나를 자꾸자꾸 누르면 어떻게 될까?', '주인공을 빠르게 다섯 번 눌러요.'],
  train: [2, '칙칙폭폭 친구 기차', '친구들은 줄지어 걷는 걸 좋아해요.', '서로 다른 친구 셋을 차례로 눌러요.'],
  bow: [2, '임금님, 안녕하세요', '왕관을 쓰면 친구들이 어떻게 할까?', '옷장에서 왕관을 쓰고 친구를 눌러요.'],
  bee: [2, '꿀벌들의 춤', '꿀벌은 꿀벌끼리 통한대요.', '꿀벌 날개를 달고, 꽃이 핀 곳을 눌러요.'],
  rainbow: [2, '비 온 뒤 무지개', '비옷은 비가 와야 신나요.', '우비를 입고, 굴뚝에서 나온 꼬마 구름을 눌러요.'],
  still: [2, '머리 위의 손님', '가만히 있으면 누가 찾아온대요.', '아무것도 누르지 말고 잠깐 가만히 서 있어요.'],
};
export const GROUPS = ['우리 집 둘레', '마당과 나무', '친구와 나'], ALL = Object.keys(SECRETS).length;
const GIFTS = Object.keys(DECOS).filter(k => /^sec:/.test(DECOS[k][3])).map(k => [k, +DECOS[k][3].slice(4)]).sort((a, b) => a[1] - b[1]);
const ICON = { knock: 'door', puff: 'cloudy', score: 'paper', frog: 'mailfrog', night: 'night', wish: 'star', bird: 'bird', bloom: 'bloomy', key: 'key', mole: 'moley', clover: 'clover4', acorn: 'acorn', apple: 'apple', ball: 'ball', tickle: 'smiley', train: 'train', bow: 'crown', rainbow: 'bow' };
export function secIcon(k) {
  const g = new THREE.Group(), add = (n, i, p = [0, 0, 0], s = 1, r = [0, 0, 0]) => { const m = toy(n, i); m.position.set(...p); m.scale.setScalar(s); m.rotation.set(...r); g.add(m); }; g.rotation.y = -.3;
  if (ICON[k]) add(ICON[k]); else if (k === 'piano') { add('shroom', 4, [.62, 0, -.1], .85); add('shroom', 2, [-.62, 0, -.1], .85); add('shroom', 0, [0, 0, .25]); } else if (k === 'chest') { add('chest'); add('loot', undefined, [0, .5, 0]); add('cover', undefined, [0, .5, -.31], 1, [-1.2, 0, 0]); } else if (k === 'rock') { add('rock'); add('eyes'); add('feet'); } else if (k === 'pass') { add('ball'); add('pal'); } else { const m = bugMesh(k === 'bee' ? 'bee' : 'blossom'), w = m.userData.w; if (w) { w[0].rotation.z = .3; w[1].rotation.z = -.3; } m.rotation.set(.5, -.2, 0); g.add(m); }
  return g;
}

export function makeSecrets(c) {
  const { S: V, $, hero, hint, sfx, burst, save, thumb, bubble, putTag, addStars, modal } = c;
  V.sec ??= {}; V.hats ??= {}; let live = false, world = null, T = 0, acts = [], fixed = [], solid = [], n = {}, bag = {}, F = [], idle = 0, lastTree = null, shakes = 0, shakeT = 0;
  const O = new THREE.Object3D(), P = new THREE.Vector3(), count = () => Object.keys(V.sec).filter(k => SECRETS[k]).length;
  /* ---------- 움직임 ---------- */
  const act = (d, f, end) => { const a = { t: 0, d, f, end }; acts.push(a); return a; }, later = (d, f) => act(d, null, f), spring = k => sin(k * 14) * (1 - k) ** 2, soft = k => k * k * (3 - 2 * k), pop = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
  function squash(m, amt = .22, d = .6) { const u = m.userData, b = u.s0 ??= m.scale.clone(); if (u.sq) u.sq.off = true; u.sq = act(d, k => { const q = spring(k) * amt; m.scale.set(b.x * (1 + q), b.y * (1 - q), b.z * (1 + q)); }, () => m.scale.copy(b)); }
  const add = (k, i, x, y, z, s = 1, a = 0, mat) => { const m = toy(k, i, mat); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = a; m.receiveShadow = true; world.add(m); return m; }, away = m => { m.removeFromParent(); };
  const own = m => { m.userData.own = true; return m; }, ding = (k = 0) => sfx.soft([72, 74, 76, 79, 81, 84, 86][k % 7], .3);
  const spot = (x, y, z, r, f, o) => { const q = { x, y, z, r, f, ...o }; fixed.push(q); return q; };

  /* ---------- 찾았다! ---------- */
  function find(id, x = hero.x, y = 2, z = hero.z) {
    if (V.sec[id]) return false; V.sec[id] = 1; const N = count(); hero.cheer = 1.8; later(.25, () => { sfx.win(); burst(x, y, z, 26, 'star', RAIN, 5.4, .22); burst(x, y, z, 10, 'heart', ['#ff6f91', '#ffb3c6'], 3.6, .2); }); addStars(10); chip(true);
    $('msg').classList.add('off'); const e = $('got'); e.innerHTML = `<img alt="" src="${thumb('x', id)}"><p><small>${tr('비밀을 찾았어요! {0}/{1}', N, ALL)}</small><b>${tr(SECRETS[id][1])}</b></p><i><svg><use href="#i-star"/></svg>10</i>`; e.hidden = false; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); clearTimeout(find.t); find.t = setTimeout(() => e.hidden = true, 3400);
    const say = [], hat = Object.keys(PETS).find(k => PETS[k][3] === id), g = GIFTS.find(q => q[1] === N); if (hat) { V.hats[hat] = 1; say.push(tr('친구에게 씌울 「{0}」도 받았어요!', tr(PETS[hat][0]))); } if (g) { V.gift[DECOS[g[0]][3]] = 1; V.store[g[0]] = (V.store[g[0]] || 0) + 1; say.push(tr('비밀 {0}가지! 선물 「{1}」, 꾸미기에서 놓아 보세요.', N, tr(DECOS[g[0]][0]))); }
    say.forEach((s, i) => later(3.3 + i * 4.6, () => hint(s, 4.4))); save(); return true;
  }
  const chip = hop => { $('nSec').textContent = count() + '/' + ALL; if (hop) { const b = $('bSec'); b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); } };

  /* ---------- 마을에 놓기 ---------- */
  function start(w) {
    world = c.world(); live = true; gone = false; acts = []; fixed = []; solid = []; n = { house: w.house }; bag = {}; idle = 0; lastTree = null; pals = []; train = null; bows = 0; laughs = 0; bees = null; song = []; walked = -1; const got = V.sec; F = w.flowers; chip();
    n.house.userData.s0 = n.house.scale.clone();
    w.trees.forEach((L, j) => L.forEach(p => spot(p.x, 2 * p.s, p.z, 1.3 * p.s, () => tree(p, w.kinds[j]), { tree: p }))); w.props.forEach((L, j) => L.forEach(p => spot(p.x, .4, p.z, .7, () => { shake(p, .5); if (j) { burst(p.x, .9, p.z, 6, 'puff', ['#fff3e0', '#ffd0d8'], 1.6, .1); ding(2); } else sfx.knock(1); })));
    // 집: 문, 창문, 지붕, 굴뚝
    spot(0, 1.15, -2.75, .8, door, { door: 1 }); for (const s of [-1, 1]) { spot(s * 1.27, 1.77, -2.7, .55, () => glass(s)); const m = n['win' + s] = own(new THREE.Mesh(new THREE.PlaneGeometry(.68, .74), new THREE.MeshBasicMaterial({ color: '#ffd76a', transparent: true, opacity: 0, depthWrite: false }))); m.position.set(s * 1.27, 1.77, -2.672); m.visible = false; world.add(m); }
    spot(1.47, 5.45, -5.05, .75, chimney); spot(0, 3.6, -3.2, 1.5, roof, { low: .35 }); spot(1.5, 3.2, -2.7, .9, roof, { low: .35 }); spot(-1.5, 3.2, -2.7, .9, roof, { low: .35 }); n.puffs = n.glass = n.doors = 0;
    // 버섯 피아노 여섯
    n.keys = [-3.15, -2.25, -1.4, 1.4, 2.25, 3.15].map((x, i) => { const z = -1.72 + (i % 5 ? i % 4 === 1 || i === 4 ? .3 : .48 : 0), m = add('shroom', i, x, 0, z, 1, -x * .1); spot(x, .4, z, .46, () => key(i)); return { m, x, z }; });
    n.score = bubble(SONG.map(i => `<i style="background:${NOTES[i][0]}"></i>`).join('')); n.score.className = 'tag tune'; n.sheet = !!got.score && !got.piano;
    // 등불, 우체통, 물통, 화분, 보물 상자
    n.lamp = add('lantern', undefined, 1.72, 0, -2.5); n.bulb = own(new THREE.Mesh(toyGeo('bulb').clone(), new THREE.MeshBasicMaterial({ color: '#ffe48a' }))); n.bulb.position.copy(n.lamp.position); world.add(n.bulb); spot(1.72, 1.5, -2.5, .5, lamp); n.dark = null; n.night = 0; n.nk = 0; n.shoot = null; n.shootT = 3;
    n.mail = add('mail', undefined, -1.85, 0, -2.42, 1, .25); n.lid = toy('lid'); n.lid.position.set(0, .84, .36); n.mail.add(n.lid); n.flag = toy('flag'); n.flag.position.set(.29, 1.05, -.05); n.mail.add(n.flag); spot(-1.85, 1.02, -2.4, .5, mail); n.mails = 0; n.rattle = 4; n.frog = null; if (got.frog) frogOut(true);
    n.barrel = add('barrel', undefined, 2.55, 0, -3.45); spot(2.55, .5, -3.45, .55, barrel); n.pot = add('pot', undefined, 3.1, 0, -2.45, .92); n.potS = 0; spot(3.1, .3, -2.4, .5, pot); if (got.bloom) plantAt(2, true); else if (got.bird) carry('seed');
    n.chest = add('chest', undefined, -2.85, 0, -3.35, 1, .3); n.cover = toy('cover'); n.cover.position.set(0, .5, -.31); n.chest.add(n.cover); n.lock = toy('lock'); n.lock.position.set(0, .42, .36); n.chest.add(n.lock); n.loot = toy('loot'); n.loot.position.y = .3; n.loot.visible = false; n.chest.add(n.loot); n.open = !!got.chest; if (n.open) { n.cover.rotation.x = -1.25; n.loot.position.y = .48; n.loot.visible = true; n.lock.visible = false; } else if (got.key) carry('key'); spot(-2.85, .4, -3.3, .6, chest);
    solid.push({ x: 2.55, z: -3.45, r: .38 }, { x: 3.1, z: -2.45, r: .34 }, { x: -2.85, z: -3.35, r: .5 }, { x: -1.85, z: -2.42, r: .2 }, { x: 1.72, z: -2.5, r: .14 });
    // 공
    n.ball = add('ball', undefined, -1.15, 4.02, -2.86); n.b = { up: true, x: -1.15, y: 4.02, z: -2.86, vx: 0, vy: 0, vz: 0, by: null, hot: 0 }; n.balls = 0; perch(); if (got.ball) { const p = yard(1, 3, 6, -1, 4); Object.assign(n.b, { up: false, x: p.x, y: .38, z: p.z }); }
    // 마당: 바위, 두더지, 토끼풀
    const R = yard(1.1, -8, -4.2, -.5, 3.4); n.rock = add('rock', undefined, R.x, 0, R.z, 1.05); n.eyes = toy('eyes'); n.eyes.visible = false; n.rock.add(n.eyes); n.feet = toy('feet'); n.feet.visible = false; n.rock.add(n.feet); n.r = { ...R, x0: R.x, z0: R.z, eye: rnd(2, 4), look: 0, walk: 0, a: 0, hop: 0 }; hole(R, .8);
    const Q = yard(1.8, 3.6, 8, -.8, 3.4); n.holes = [[-1.05, .1], [.65, -.85], [.7, .95]].map(([a, b]) => { const h = { x: Q.x + a, z: Q.z + b }; add('hill', undefined, h.x, 0, h.z, 1, rnd(6)); hole(h, .8); spot(h.x, .2, h.z, .5, () => dirt(h)); return h; }); n.mole = add('mole', undefined, 0, -1, 0, 1.3); n.m = { i: 0, t: rnd(1, 2), up: 0, y: -1, hits: 0 };
    const K = yard(1.5, -7.5, 7.5, 4.2, 8.5); n.leaves = []; for (let i = 0; i < 20; i++) { const a = i * 2.4, r = .31 * Math.sqrt(i + .3); n.leaves.push({ x: K.x + cos(a) * r * 1.15, z: K.z + sin(a) * r, s: rnd(.95, 1.2) }); } hole(K, 1.55); sow();
    n.cloud = null; n.drops = null; n.rainbow = null; n.fly = null; n.acorns = null; n.apples = []; n.bird = null;
    tipT = V.secTip > 1 || got.knock ? 1e9 : 2.5;
  }
  const hole = (p, r) => land.holes.push({ x: p.x, z: p.z, r }), used = [];
  // 꾸미기 물건과 겹치지 않는 마당 자리
  function yard(r, x0, x1, z0, z1) { used.length > 5 && (used.length = 0); let best = null, bd = -9; for (let k = 0; k < 90; k++) { const x = rnd(x0, x1), z = rnd(z0, z1), d = Math.min(...V.deco.map(d => hypot(d.x - x, d.z - z) - (META[d.k]?.r || .5)), ...Object.keys(V.path).map(p => { const [a, b] = p.split(',').map(Number); return hypot(a - x, b - z) - .4; }), ...used.map(u => hypot(u.x - x, u.z - z) - u.r), abs(x) - 1.2, 9) - r; if (d > bd) { bd = d; best = { x, z }; } if (d > .1) break; } used.push({ ...best, r }); return best; }

  /* ---------- 손에 든 것 ---------- */
  function carry(k, x, y, z) { if (bag[k]) return; const m = add(k, undefined, x ?? hero.x, y ?? 2, z ?? hero.z, k === 'apple' ? .9 : 1.05); bag[k] = m; if (x !== undefined) { m.userData.fly = 0; act(.55, q => m.userData.fly = soft(q), () => { m.userData.fly = 1; sfx.coin(); burst(m.position.x, m.position.y, m.position.z, 7, 'star', undefined, 2, .12); }); m.userData.from = { x, y, z }; } else m.userData.fly = 1; }
  function drop(k) { const m = bag[k]; delete bag[k]; if (m) away(m); return m; }

  /* ---------- 나무 ---------- */
  function shake(p, amt = 1) { if (!p.m) return; if (p.sh) p.sh.off = true; const put = (tx, tz, q) => { O.position.set(p.x, 0, p.z); O.rotation.set(tx, p.a, tz); O.scale.set((p.s || 1) * (1 + q), (p.s || 1) * (1 - q), (p.s || 1) * (1 + q)); O.updateMatrix(); p.m.setMatrixAt(p.i, O.matrix); p.m.instanceMatrix.needsUpdate = true; }; p.sh = act(.75, k => { const d = (1 - k) ** 2 * amt; put(sin(k * 31) * .05 * d, cos(k * 26) * sin(k * 9) * .13 * d, sin(k * 20) * .05 * d); }, () => { put(0, 0, 0); p.sh = null; }); }
  function tree(p, kind) {
    shake(p); sfx.rustle(); burst(p.x, 2.6 * p.s, p.z + .5, 12, 'leaf', LEAF[kind], 2.2, .13); if (lastTree !== p || T - shakeT > 6) { lastTree = p; shakes = 0; } shakeT = T; if (++shakes < 3) return; shakes = 0; burst(p.x, 2.8 * p.s, p.z + .5, 22, 'leaf', LEAF[kind], 3.6, .15);
    // 나무 앞, 걸어갈 수 있는 자리
    const lim = c.radius() - 6.5, d = hypot(p.x, p.z + 1.2), f = d > c.radius() + 1 ? 1 : Math.min(1, lim / d), at = { x: p.x * f, z: (p.z + 1.2) * f }; if (at.z < -1.4 && abs(at.x) < 3.8) at.x = (at.x < 0 ? -1 : 1) * 4.4;
    if (kind === 'cherry') birdOut(p, at); else if (kind === 'maple') acorns(p, at); else apples(p, at);
  }
  function birdOut(p, at) {
    if (n.bird) return n.bird.t = Math.min(n.bird.t, 1); const m = add('bird', undefined, p.x, 2.8 * p.s, p.z + .9, 1.15), w = [1, -1].map(s => { const q = toy('wing'); q.position.set(s * .15, .24, 0); q.scale.x = s; m.add(q); return q; }); sfx.chirp(); n.bird = { m, w, t: 0, a: rnd(6), x: p.x, z: p.z, h: 2.8 * p.s };
    const seed = !bag.seed && !n.potS && !n.seed; if (seed) { const s = n.seed = add('seed', undefined, p.x, 2.6, p.z + 1, 1.2); act(.9, k => s.position.set(p.x + (at.x - p.x) * k, 2.6 + sin(k * PI) * 1.2 - 2.6 * k, p.z + 1 + (at.z - p.z - 1) * k), () => { if (n.seed === s) { sfx.pop(); n.seedAt = at; } }); }
    find('bird', p.x, 3, p.z + 1); if (seed && V.sec.bloom) return; if (seed) later(4, () => n.seed && hint(tr('씨앗이 떨어졌어요! 어디에 심으면 좋을까요?'), 4));
  }
  function acorns(p, at) {
    if (n.acorns) world.remove(n.acorns.m), n.acorns.m.dispose(); const m = new THREE.InstancedMesh(toyGeo('acorn'), MAT.soft, 16), L = Array.from({ length: 16 }, () => ({ x: p.x + rnd(-1, 1), y: rnd(2.6, 5), z: p.z + rnd(.2, 1.1), vx: (at.x - p.x) * .5 + rnd(-1.3, 1.3), vy: rnd(0, 2), vz: (at.z - p.z) * .5 + rnd(-.8, 1), a: rnd(6), r: rnd(-6, 6) })); m.castShadow = true; m.frustumCulled = false; world.add(m); n.acorns = { m, L, t: 0 };
    find('acorn', p.x, 2.5, p.z + 1); const L2 = c.homeA(), a = L2.find(q => q.kind === 'squirrel') || L2.sort((q, r) => hypot(q.x - at.x, q.z - at.z) - hypot(r.x - at.x, r.z - at.z))[0]; if (a) { a.tx = at.x; a.tz = at.z; a.wait = 8; a.run = 6; later(3.4, () => { burst(a.x, 1.5, a.z, 8, 'heart', ['#ff6f91', '#ffb3c6'], 2.6, .17); c.jump(a); }); }
  }
  function apples(p, at) { if (n.apples.length > 5) return; sfx.pop(); for (let i = 0; i < 3; i++) { const m = add('apple', undefined, p.x, 2.4, p.z + .8, 1), x = at.x + (i - 1) * .8, z = at.z + (i % 2) * .5, q = { m, x, z, y: .1, ok: false }; n.apples.push(q); act(.7 + i * .12, k => { const e = Math.min(1, k * 1.35), b = k > .74 ? abs(sin((k - .74) / .26 * PI)) * .35 : 0; m.position.set(p.x + (x - p.x) * k, 2.4 * (1 - e * e) + b, p.z + .8 + (z - p.z - .8) * k); m.rotation.z = (1 - k) * 5; }, () => { q.ok = true; m.position.y = 0; sfx.knock(4); }); } if (!V.sec.apple) later(1.6, () => hint(tr('사과가 떨어졌어요! 주워서 친구에게 줄까요?'), 4)); }

  /* ---------- 집 ---------- */
  function door() { n.doors = T - (n.doorT || -9) < 5 ? n.doors + 1 : 1; n.doorT = T; sfx.knock(); squash(n.house, .025, .4); burst(0, 1.6, -2.4, 4, 'star', undefined, 1.8, .1); if (n.doors < 3) return; n.doors = 0; n.danceT = T + 5.2; later(.7, () => { [0, .18, .36].forEach((t, i) => later(t, () => { sfx.knock(3); squash(n.house, .03, .3); say(0, 2.9, -2.4, tr(['똑!', '똑똑!', '똑똑똑!'][i]), .9); })); }); later(1.6, dance); }
  function dance() { const h = n.house, b = h.userData.s0; find('knock', 0, 4, -2.4); if (h.userData.sq) h.userData.sq.off = true; NOTE4.forEach((x, i) => later(i * .2, () => sfx.note(x, .2))); h.userData.sq = act(3.2, (k, dt) => { const w = k * 3.2, e = Math.min(1, (1 - k) * 4); h.rotation.z = sin(w * 7.85) * .055 * e; h.rotation.y = sin(w * 3.92) * .08 * e; const q = abs(sin(w * 7.85)) * .07 * e; h.scale.set(b.x * (1 + q * .6), b.y * (1 - q), b.z * (1 + q * .6)); h.position.y = abs(cos(w * 7.85)) * .12 * e; if (Math.random() < dt * 14) burst(1.47, 5.7, -5, 1, pick(['star', 'heart', 'flower']), RAIN, 3, .2); }, () => { h.rotation.set(0, 0, 0); h.position.y = 0; h.scale.copy(b); }); }
  const NOTE4 = [72, 76, 79, 76, 77, 81, 84, 81, 79, 83, 86, 83, 84, 79, 84];
  function glass(s) { const m = n['win' + s]; m.userData.on = !m.userData.on; ding(m.userData.on ? 5 : 1); squash(n.house, .012, .3); burst(s * 1.27, 1.8, -2.4, 5, 'star', ['#ffe48a', '#fff6cf'], 1.6, .1); if (n.sheet !== true && ++n.glass % 3 === 0 || n.glass > 3 && !n.sheet) { n.sheet = true; n.sheetT = T; sfx.bloom(); find('score', 0, 3.4, -2.2); later(3.6, () => !V.sec.piano && hint(tr('악보와 같은 색 버섯을 차례대로 눌러 봐요!'), 5)); } }
  function roof() { sfx.knock(5); squash(n.house, .02, .35); const x = rnd(-1.2, 1.2); burst(x, 3.4, -2.6, 5, 'puff', ['#ffd9cc', '#fff'], 1.5, .1); }
  function chimney() { sfx.puff(); burst(1.47, 5.9, -5, 7, 'puff', ['#ffffff', '#eef4fa'], 1.1, .26, { g: -1.6 }); squash(n.house, .02, .35); if (n.cloud) return; n.puffs = T - (n.puffT || -9) < 7 ? n.puffs + 1 : 1; n.puffT = T; if (n.puffs < 3 || n.calling) return; n.calling = true; const here = world; need(['cloud_bad', 'cloud_good']).then(ok => { n.calling = false; if (world !== here || !live || !ok || n.cloud) return; const m = cloudMesh(); smile(m); m.scale.setScalar(.01); m.position.set(1.47, 5.9, -5); world.add(m); n.cloud = { m, x: 1.47, y: 5.9, z: -5, s: .01, rain: 0, t: 0, goal: null }; sfx.friend(6); find('puff', 1.47, 6, -4.4); }); }
  function mail() { squash(n.mail, .1, .5); if (V.sec.frog) { sfx.pop(); n.flag.rotation.x = n.flag.rotation.x ? 0 : -1.4; burst(-1.85, 1.5, -2, 5, 'heart', ['#ff8fb0', '#fff'], 1.8, .12); return n.frog && croak(); } sfx.knock(2); if (++n.mails < 3) return act(.4, k => n.lid.rotation.x = sin(k * PI) * .35, () => n.lid.rotation.x = 0); act(.35, k => n.lid.rotation.x = soft(k) * 2.1); later(.2, () => { frogOut(false); }); }
  function frogOut(old) { const m = n.frog = add('frog', undefined, -1.85, 1.38, -2.4, 1.05, .25), f = n.f = { x: -1.85, y: 1.38, z: -2.4, home: true, t: rnd(3, 6) }; if (old) return spotFrog(); m.position.y = 1; sfx.boing(); find('frog', -1.85, 2, -2); act(.5, k => { m.position.y = 1 + pop(k) * .38; m.scale.setScalar(1.05 * (.4 + .6 * k)); }, () => { croak(); spotFrog(); later(1.2, () => act(.4, k => n.lid.rotation.x = 2.1 * (1 - k))); }); }
  const spotFrog = () => { n.frogAt = spot(-1.85, 1.62, -2.35, .42, () => croak(), { low: -.2 }); };
  function croak() { const m = n.frog; sfx.croak(); m.userData.s0 = new THREE.Vector3(1.05, 1.05, 1.05); squash(m, .3, .5); const y = 1.38; act(.55, k => m.position.y = y + sin(k * PI) * .7, () => m.position.y = y); say(-1.85, 2.5, -2.4, tr('개굴!'), .9); }
  function say(x, y, z, text, t = 1.4) { const d = bubble(''); d.textContent = text; act(t, () => putTag(d, x, y, z, c.sheet() === null), () => d.remove()); }

  /* ---------- 등불과 밤 ---------- */
  function lamp() { squash(n.lamp, .06, .4); n.night = n.night ? 0 : 1; sfx.click(); n.bulb.material.color.set(n.night ? '#565f86' : '#ffe48a'); if (!n.night) return; if (!n.dark) { n.dark = darkness({ g: world }, '#6a74bd'); own(n.dark.mesh); n.dark.k = 0; const m = n.glow = over(own(new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 6, 5), new THREE.MeshBasicMaterial({ color: '#f4ff9a' }), 26))); m.frustumCulled = false; world.add(m); n.ff = Array.from({ length: 26 }, () => ({ x: rnd(-7, 7), y: rnd(.4, 2.6), z: rnd(-2, 7), p: rnd(6), s: rnd(.6, 1.3) })); } n.shootT = rnd(2.4, 4); later(.9, () => { sfx.twinkle(); find('night', 1.7, 2, -2); }); }
  function shooting(dt) {
    const Z = n.shoot; if (!Z) { if (n.night && n.nk > .8 && (n.shootT -= dt) < 0) { const m = own(new THREE.Mesh(toyGeo('star').clone(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false }))); m.renderOrder = 960; m.scale.setScalar(.9); world.add(m); n.shoot = { m, t: 0, y: rnd(.35, .62), w: rnd(-.3, -.15) }; sfx.twinkle(); } return; }
    if (Z.hit) return; Z.t += dt / 3.1; P.set(-1.35 + Z.t * 2.7, Z.y + Z.w * Z.t * 1.6, .5).unproject(c.cam).sub(c.cam.position).normalize().multiplyScalar(13).add(c.cam.position); Z.m.position.copy(P); Z.m.quaternion.copy(c.cam.quaternion); Z.m.rotateZ(sin(T * 3) * .08); if (Math.random() < dt * 22) burst(P.x, P.y, P.z, 1, 'star', ['#fff3b0', '#ffd0e0'], .4, .08, { g: .5 }); if (Z.t > 1) endStar();
  }
  function endStar() { const m = n.shoot.m; world.remove(m); m.geometry.dispose(); m.material.dispose(); n.shoot = null; n.shootT = rnd(4, 7); }
  function wish() { const Z = n.shoot, m = Z.m, a = m.position.clone(); Z.hit = true; sfx.rush(); act(.9, k => { const e = soft(k); m.position.set(a.x + (hero.x - a.x) * e, a.y + (2.3 - a.y) * e + sin(k * PI) * .8, a.z + (hero.z - a.z) * e); m.scale.setScalar(.9 - .4 * k); m.rotateZ(.2); }, () => { burst(hero.x, 2.2, hero.z, 40, 'star', ['#ffd24a', '#fff3b0', '#ffc1e0'], 6, .2); endStar(); hero.cheer = 2; if (!find('wish')) sfx.cheer(); }); }

  /* ---------- 버섯 피아노 ---------- */
  let song = [], walked = -1;
  function key(i, auto) {
    const q = n.keys[i]; sfx.note(NOTES[i][1], .45); squash(q.m, .32, .55); burst(q.x, .95, q.z, 5, 'star', [NOTES[i][0], '#fff'], 2, .13); if (auto) return; song.push(i); if (song.length > 7) song.shift(); let k = 0; for (let l = Math.min(7, song.length); l > 0; l--) if (song.slice(-l).every((v, j) => v === SONG[j])) { k = l; break; } n.at = k; [...n.score.children].forEach((e, j) => e.classList.toggle('on', j < k)); if (k < 7) return; song = []; n.at = 0;
    later(.55, () => { REST.forEach((v, j) => later(j * .36, () => { key(v, true); n.keys.forEach((q, w) => (w + j) % 2 && squash(q.m, .2, .4)); })); }); later(3.4, () => { n.keys.forEach((q, w) => { squash(q.m, .4, .9); burst(q.x, 1, q.z, 8, 'star', [NOTES[w][0], '#fff'], 4, .17); }); c.homeA().forEach(c.jump); if (!find('piano', 0, 2, -1)) sfx.cheer(); n.sheet = false; [...n.score.children].forEach(e => e.classList.remove('on')); });
  }

  /* ---------- 화분과 상자 ---------- */
  function pot() {
    squash(n.pot, .16, .5); if (!n.potS) { if (bag.seed) { drop('seed'); sfx.pop(); plantAt(1); later(.5, () => hint(tr('심었어요! 이제 물을 줄까요? 물통이나 꼬마 구름을 눌러 봐요.'), 5)); } else { sfx.knock(1); hint(tr('빈 화분이에요. 씨앗을 심을 수 있어요.'), 3); } return; }
    if (n.potS === 1) { if (n.cloud) return cloud(); sfx.soft(70, .2); return hint(tr('물이 필요해요. 물통이나 꼬마 구름을 눌러 봐요.'), 3.5); } bloomTap();
  }
  function plantAt(s, old) { n.potS = s; if (s === 1) { n.sprout = add('sprout', undefined, 3.1, .45, -2.45, 1); act(.5, k => n.sprout.scale.setScalar(pop(k))); return; } const g = n.plant = new THREE.Group(); g.position.set(3.1, .44, -2.45); g.scale.setScalar(.92); const st = n.stalk = toy('stalk'); g.add(st); const h = n.head = new THREE.Group(); h.position.set(.02, 1.62, .05); h.rotation.x = -.22; h.add(toy('heart')); const p = n.petals = new THREE.InstancedMesh(toyGeo('petal'), MAT.soft, 9); p.castShadow = true; p.frustumCulled = false; h.add(p); g.add(h); world.add(g); spot(3.1, 2, -2.35, .75, pot, { low: -.1 }); n.openU = old && V.sec.key ? 1 : 0; petals(n.openU); }
  function petals(u) { for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; O.position.set(-sin(a) * (.16 + .1 * u), cos(a) * (.16 + .1 * u), -.02 + .06 * (1 - u)); O.rotation.set(1.42 * (1 - u) - .1 * u, 0, a, 'ZXY'); O.scale.set(1 + .15 * (1 - u), 1.1, 1); O.updateMatrix(); n.petals.setMatrixAt(i, O.matrix); } O.rotation.order = 'XYZ'; n.petals.instanceMatrix.needsUpdate = true; }
  function grow() { if (n.potS !== 1) return; n.potS = 2; away(n.sprout); plantAt(2); const g = n.plant; g.scale.setScalar(.01); sfx.bloom(); act(1.5, k => { const e = pop(Math.min(1, k * 1.2)); g.scale.set(.92 * (.3 + .7 * e), .92 * e, .92 * (.3 + .7 * e)); }, () => { g.scale.setScalar(.92); find('bloom', 3.1, 2.4, -2); }); }
  function bloomTap() { n.head.userData.s0 ??= new THREE.Vector3(1, 1, 1); squash(n.head, .2, .6); if (n.openU) { sfx.giggle(2); burst(3.1, 2.2, -2, 10, 'flower', ['#ff8fb8', '#ffc1d8', '#fff'], 2.6, .16); return; } n.openU = .01; sfx.bloom(); act(.9, k => petals(n.openU = Math.max(.01, pop(k))), () => { petals(n.openU = 1); }); later(.55, () => { burst(3.1, 2.2, -2, 18, 'star', undefined, 3.6, .17); if (!V.sec.chest) carry('key', 3.1, 2.2, -2); find('key', 3.1, 2.4, -2); if (!V.sec.chest) later(5, () => hint(tr('반짝이는 열쇠예요! 자물쇠가 어디 있었더라?'), 4)); }); }
  function barrel() { squash(n.barrel, .1, .5); sfx.wet(); burst(2.55, .95, -3.45, 12, 'drop', ['#8fd8ff', '#c8efff'], 3, .08); if (n.potS !== 1) return; for (let i = 0; i < 9; i++) later(.1 + i * .06, () => { burst(2.55 + (3.1 - 2.55) * i / 9, 1 + sin(i / 9 * PI) * .9, -3.45 + i / 9, 2, 'drop', ['#8fd8ff', '#c8efff'], .6, .09); }); later(.8, grow); }
  function chest() {
    squash(n.chest, .1, .5); if (n.open) { burst(-2.85, 1.1, -3.2, 12, pick(['star', 'heart', 'flower']), RAIN, 3.6, .17); return sfx.cheer(); } if (!bag.key) { sfx.knock(2); act(.4, k => n.lock.rotation.z = sin(k * 24) * .35 * (1 - k), () => n.lock.rotation.z = 0); return hint(tr('자물쇠가 잠겨 있어요. 열쇠가 어딘가에 있을 거예요!'), 3.5); }
    const m = drop('key'); m.position.set(hero.x, 2, hero.z); world.add(m); const a = m.position.clone(); n.open = true; act(.6, k => { m.position.set(a.x + (-2.75 - a.x) * k, a.y + (.5 - a.y) * k + sin(k * PI) * .8, a.z + (-2.9 - a.z) * k); m.rotation.z = k * 6.28; }, () => { away(m); sfx.click(); act(.5, k => { n.lock.position.y = .42 - k * k * .5; n.lock.rotation.z = k * 2; }, () => n.lock.visible = false); later(.35, () => { sfx.rush(); n.loot.visible = true; act(.7, k => { n.cover.rotation.x = -1.25 * pop(k); n.loot.position.y = .3 + .18 * k; }); for (let i = 0; i < 5; i++) later(i * .14, () => burst(-2.85, 1, -3.1, 9, ['star', 'heart', 'flower'][i % 3], RAIN, 5.5, .2)); find('chest', -2.85, 1.6, -3); }); });
  }

  /* ---------- 마당 ---------- */
  function stone() { const r = n.r; squash(n.rock, .16, .5); if (r.walk) { sfx.giggle(1); r.hop = 1; return; } if (!r.look) { sfx.knock(1); r.look = 2.4; r.eye = 4; later(.25, () => sfx.soft(66, .3)); return; } r.walk = 7; r.a = rnd(6); sfx.boing(); find('rock', r.x, 1.6, r.z); }
  function dirt(h) { sfx.knock(1); burst(h.x, .3, h.z, 9, 'puff', ['#a5785a', '#8f6448', '#c49a78'], 2.4, .08); if (n.m.up <= 0) { n.m.i = n.holes.findIndex(q => q !== h && Math.random() < .6); if (n.m.i < 0) n.m.i = n.holes.findIndex(q => q !== h); n.m.t = .25; } }
  function mole() { const m = n.m, h = n.holes[m.i]; if (m.bonk) return; m.bonk = 1; m.hits++; sfx.squeak(); squash(n.mole, .4, .4); burst(h.x, .9, h.z, 10, 'star', undefined, 3, .15); say(h.x, 1.5, h.z, V.sec.mole ? tr('까꿍!') : tr('까꿍!') + ' ' + Math.min(3, m.hits) + '/3', .8); m.up = Math.min(m.up, .3); if (m.hits === 3 && !find('mole', h.x, 1.4, h.z)) sfx.cheer(); if (m.hits >= 3) m.hits = V.sec.mole ? 0 : m.hits; }
  function sow() { if (n.patch) { world.remove(n.patch); n.patch.dispose(); away(n.four); } const L = n.leaves, f = n.lucky = 4 + (Math.random() * 16 | 0), m = n.patch = new THREE.InstancedMesh(toyGeo('clover3'), MAT.soft, L.length); L.forEach((q, i) => { q.a = rnd(6); q.m = m; q.i = i; O.position.set(q.x, 0, q.z); O.rotation.set(0, q.a, 0); O.scale.setScalar(i === f ? 0 : q.s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.receiveShadow = true; m.frustumCulled = false; world.add(m); n.four = add('clover4', undefined, L[f].x, 0, L[f].z, 1.2, rnd(6)); }
  function clover(i) { const q = n.leaves[i]; if (i !== n.lucky) { shake(q, 2.4); ding(i); return burst(q.x, .35, q.z, 5, 'leaf', ['#7cc668', '#a4e08a'], 1.6, .08); } sfx.friend(5); const m = n.four; act(.9, k => { m.position.y = soft(k) * 1.5; m.rotation.y += .25; m.scale.setScalar(1.15 + k * 1.2); }, () => { burst(q.x, 1.7, q.z, 18, 'leaf', ['#8fe06a', '#d9ffb0', '#5faf50'], 4, .14); if (!find('clover', q.x, 1.7, q.z)) sfx.cheer(); sow(); }); n.lucky = -1; }

  /* ---------- 구름과 비 ---------- */
  function cloud() { const q = n.cloud; if (!q) return; sfx.wet(); q.rain = 3.4; q.t = 0; q.goal = n.potS === 1 ? { x: 3.1, z: -2.4 } : null; if (!n.drops) { const m = n.drops = own(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 5, 4), new THREE.MeshBasicMaterial({ color: '#8fd4ff', transparent: true, opacity: .85 }), 26)); m.frustumCulled = false; world.add(m); n.dr = Array.from({ length: 26 }, () => ({ x: rnd(-.6, .6), z: rnd(-.35, .35), p: rnd(1) })); } }
  function stepCloud(dt) {
    const q = n.cloud; if (!q) return; const g = q.goal || { x: hero.x + (q.rain > 0 ? 0 : .95), z: hero.z - (q.rain > 0 ? .1 : .5) }, k = 1 - Math.exp(-dt * (q.rain > 0 ? 4 : 1.8)), was = q.x; q.x += (g.x - q.x) * k; q.z += (g.z - q.z) * k; q.y += ((q.goal ? 3.4 : 3.15) + sin(T * 1.7) * .1 - q.y) * k; q.s += (.52 - q.s) * Math.min(1, dt * 2.5); q.m.position.set(q.x, q.y, q.z); q.m.scale.setScalar(q.s * (1 + (q.rain > 0 ? sin(T * 16) * .025 : 0))); q.m.rotation.z = clamp((was - q.x) * 2, -.2, .2);
    if (n.drops) { n.drops.visible = q.rain > 0; if (q.rain > 0) { n.dr.forEach((d, i) => { d.p = (d.p + dt * 1.7) % 1; O.position.set(q.x + d.x, (q.y - .35) * (1 - d.p), q.z + d.z); O.rotation.set(0, 0, 0); O.scale.set(.03, .1, .03); O.updateMatrix(); n.drops.setMatrixAt(i, O.matrix); }); n.drops.instanceMatrix.needsUpdate = true; } }
    if (q.rain > 0) { q.rain -= dt; q.t += dt; if (Math.random() < dt * 9) sfx.drip(); if (q.goal && q.t > 1.3 && hypot(q.x - 3.1, q.z + 2.4) < .6) { grow(); q.goal = null; q.rain = Math.min(q.rain, .8); } else if (!q.goal && q.t > 1.4 && V.look.outfit === 'rain' && !n.rainbow) arc(); }
  }
  function arc() { const m = n.rainbow = own(new THREE.Mesh(toyGeo('arcs').clone(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false }))); m.position.set(0, .4, -7.6); m.scale.set(5.4, 6.8, 1); world.add(m); sfx.bloom(); act(1.6, k => { m.material.opacity = .82 * k; m.scale.set(5.4 * (.6 + .4 * soft(k)), 6.8 * soft(k), 1); }, () => find('rainbow', 0, 3, -2)); }

  /* ---------- 친구와 나 ---------- */
  let pals = [], train = null, bows = 0, laughs = 0, laughT = 0, bees = null, tipT = 0;
  function friend(a) {
    a.wait = Math.max(a.wait, 3.4); a.tx = a.x; a.tz = a.z; a.face = 2.4; if (bag.apple || V.look.hat === 'crown' || !c.trick(a)) c.jump(a); sfx.friend(1 + a.kind.length % 7); burst(a.x, 1.5, a.z, 6, 'heart', ['#ff6f91', '#ffb3c6'], 2.4, .16); c.petBtn(a); if (bag.apple) return feed(a); if (V.look.hat === 'crown') return bow();
    pals = pals.filter(p => T - p.t < 14 && p.a !== a); pals.push({ a, t: T }); if (pals.length >= 3 && !train) { const L = pals.map(p => p.a); pals = []; later(.5, () => { train = { L, t: 22, path: [] }; sfx.choo(); find('train'); }); }
  }
  function feed(a) { const m = drop('apple'); world.add(m); const p = { x: hero.x, y: 1.6, z: hero.z }; sfx.throw(); a.face = 4; act(.5, k => m.position.set(p.x + (a.x + sin(a.a) * .6 - p.x) * k, p.y + (.35 - p.y) * k + sin(k * PI), p.z + (a.z + cos(a.a) * .6 - p.z) * k), () => { [1, 2, 3].forEach(i => later(i * .34, () => { sfx.munch(); m.scale.setScalar(.9 - i * .24); burst(m.position.x, .5, m.position.z, 5, 'drop', ['#f2475a', '#fff0c8'], 1.6, .06); })); later(1.35, () => { away(m); c.jump(a); burst(a.x, 1.5, a.z, 14, 'heart', ['#ff6f91', '#ffb3c6', '#ffd24a'], 3.4, .2); if (!find('apple', a.x, 1.7, a.z)) sfx.cheer(); }); }); }
  function bow() { if (bows > 0) return; bows = 2.6; [72, 72, 72, 76, 79, 76, 79].forEach((x, i) => later(i * .13, () => sfx.note(x, .16))); find('bow'); }
  function me() { laughs = T - laughT < 1.5 ? laughs + 1 : 1; laughT = T; sfx.giggle(laughs); hero.hop = Math.max(hero.hop || 0, .6); burst(hero.x, 1.7, hero.z, 4, pick(['heart', 'star', 'flower']), RAIN, 2.2, .14); if (laughs < 5) return; laughs = 0; hero.hop = 1; act(1.1, (k, dt) => hero.a += dt * 11.42, () => hero.cheer = 1.4); if (!find('tickle')) sfx.cheer(); }
  // 친구를 비밀이 이끌고 있으면 참 (마을 산책을 잠깐 멈춘다)
  function lead(a, dt) {
    a.tilt = bows > 0 ? sin(clamp((2.6 - bows) / 2.2, 0, 1) * PI) * .5 : 0; if (bows > 0) { a.moving = false; c.turn(a, Math.atan2(hero.x - a.x, hero.z - a.z), dt * 8); return true; }
    const i = train ? train.L.indexOf(a) : -1; if (i >= 0) { const Z = train.path, p = Z[Math.min(Z.length - 1, 5 + i * 5)]; if (p && hypot(p.x - a.x, p.z - a.z) > .3) c.goto(a, p.x, p.z, 7.5, dt); else a.moving = false; return true; }
    if (a.face > 0) { a.face -= dt; a.moving = false; c.turn(a, Math.atan2(hero.x - a.x, hero.z - a.z), dt * 9); return true; } if (a.run > 0) { a.run -= dt; c.goto(a, a.tx, a.tz, 6, dt); return true; } return false;
  }
  function beeDance() { if (bees) return; bees = { t: 12, L: Array.from({ length: 5 }, () => { const m = bugMesh('bee'); m.scale.setScalar(1.1); world.add(m); return m; }) }; sfx.buzz(); find('bee'); }
  function ground(p) {
    if (hypot(p.x, p.z - 1) > c.radius() + 4) return; let f = null, d = .8; for (const q of F) { const e = hypot(q.x - p.x, q.z - p.z - .25); if (e < d) { d = e; f = q; } }
    if (f) { ding(Math.random() * 7 | 0); burst(f.x, .55, f.z, 8, 'flower', [f.c, '#fff'], 2, .11); if (V.look.back === 'bee') beeDance(); return; } sfx.step(); const path = abs(p.x) < 1.3 || hypot(p.x, p.z - 3) < 3; burst(p.x, .1, p.z, 6, path ? 'puff' : 'leaf', path ? ['#f7e6bd', '#fff6df'] : ['#8fd070', '#b8ec98', '#6fb858'], 1.5, path ? .09 : .08);
  }
  const KIND = { tree: ['leaf', LEAF.green, 'rustle'], flower: ['flower', ['#ff8fb0', '#fff', '#ffd24a'], 'ding'], grass: ['leaf', LEAF.green, 'rustle'], home: ['star', ['#ffd24a', '#fff'], 'knock'], play: ['star', RAIN, 'boing'], water: ['drop', ['#8fd8ff', '#d4f3ff'], 'wet'], food: ['heart', ['#ff8fb0', '#ffd24a'], 'munch'], deco: ['star', RAIN, 'twinkle'], build: ['puff', ['#fff', '#ffe9d6'], 'knock'], gift: ['star', RAIN, 'cheer'] };
  function thing(d, i) { const [s, cols, snd] = KIND[META[d.k]?.t] || KIND.deco, h = c.village.poke(i); snd === 'ding' ? ding(Math.random() * 7 | 0) : sfx[snd](); burst(d.x, Math.min(2.6, h * .8), d.z, s === 'puff' ? 7 : 11, s, cols, 2.6, s === 'drop' ? .08 : s === 'leaf' ? .11 : .14); if (d.k === 'x_shroom') [0, 2, 4].forEach((k, j) => later(j * .16, () => sfx.note(NOTES[k][1], .5))); if (d.k === 'x_bubble') foam(d, 14); if (d.k === 'd_mypot' && c.village.nextPot(i)) sfx.friend(4); if (/^m_/.test(d.k)) { c.radio(); burst(d.x, 2, d.z, 12, 'heart', RAIN, 3, .13); } if (d.k === 'g_piano' || d.k === 'h_harp' || d.k === 'd_music') [0, 4, 7, 12].forEach((k, j) => later(j * .12, () => sfx.note(72 + k, .4))); }
  const foam = (d, k) => { for (let i = 0; i < k; i++) burst(d.x + rnd(-.2, .2), 1.35, d.z, 1, 'drop', ['#d8f4ff', '#ffe0f0', '#fff3c8', '#e2dcff'], 1.3, rnd(.07, .16), { g: -.5, l: rnd(1.6, 3) }); };

  /* ---------- 누르기 ---------- */
  function around() {
    const L = [{ x: hero.x, y: 1 + (hero.y || 0), z: hero.z, r: .78, f: me }]; for (const a of c.homeA()) L.push({ x: a.x, y: .7 + a.hop, z: a.z, r: .72, f: () => friend(a) }); V.deco.forEach((d, i) => { if (!DECOS[d.k] || d.ghost) return; const m = c.village.mesh(i), s = m?.geometry?.boundingSphere; if (s) L.push({ x: d.x, y: s.center.y, z: d.z, r: Math.min(1.7, s.radius * .8), f: () => thing(d, i), low: .06 }); });
    const b = n.b; L.push({ x: b.x, y: b.y, z: b.z, r: .55, f: kick, low: -.15 }, { x: n.r.x, y: .35, z: n.r.z, r: .8, f: stone }); if (n.m.up > 0 && n.m.y > -.5) { const h = n.holes[n.m.i]; L.push({ x: h.x, y: .45, z: h.z, r: .6, f: mole, low: -.3 }); } n.leaves.forEach((q, i) => L.push({ x: q.x, y: .18, z: q.z, r: .36, f: () => clover(i), low: -.1 })); if (n.cloud) L.push({ x: n.cloud.x, y: n.cloud.y + .1, z: n.cloud.z, r: .75, f: cloud, low: -.1 });
    if (n.seedAt) L.push({ x: n.seedAt.x, y: .3, z: n.seedAt.z, r: .7, f: grab, low: -.2 }); for (const q of n.apples) if (q.ok) L.push({ x: q.x, y: .2, z: q.z, r: .55, f: () => take(q), low: -.2 }); if (n.bird) { const q = n.bird.m.position; L.push({ x: q.x, y: q.y, z: q.z, r: .6, f: () => { sfx.chirp(); n.bird.t = Math.min(n.bird.t, 1); }, low: -.2 }); } return L;
  }
  // 누른 자리에 가장 가까운 것
  function aim(ray) {
    let best = null, bs = 99; for (const q of [...fixed, ...around()]) { P.set(q.x, q.y, q.z); const k = ray.distanceToPoint(P) / q.r; if (k < 1) { const s = k * .5 + P.distanceTo(ray.origin) * .035 + (q.low || 0); if (s < bs) { bs = s; best = q; } } }
    return best;
  }
  function tap(e) {
    if (!live) return; idle = 0; const ray = c.ray(e), Z = n.shoot; if (Z && !Z.hit) { const s = c.project(Z.m.position.x, Z.m.position.y, Z.m.position.z); if (hypot(s[0] - e.clientX, s[1] - e.clientY) < 76) return wish(); }
    const best = aim(ray);
    const g = best || c.groundAt(e); if (!g) return; if (best) best.f(); else ground(g); if (hero.sp < .3 && hypot(g.x - hero.x, g.z - hero.z) > .8 && best?.f !== me) { const to = Math.atan2(g.x - hero.x, g.z - hero.z); act(.35, (k, dt) => hero.sp < .6 && c.turn(hero, to, dt * 14)); }
  }
  function grab() { if (!n.seedAt) return; const m = n.seed, p = m.position; n.seed = n.seedAt = null; away(m); carry('seed', p.x, .4, p.z); }
  function take(q) { if (bag.apple) return sfx.pop(); n.apples.splice(n.apples.indexOf(q), 1); away(q.m); carry('apple', q.x, .3, q.z); }

  /* ---------- 공 ---------- */
  /* 집 모양이 바뀌면 공이 앉을 자리를 새 지붕에서 다시 찾는다 */
  function perch() { n.geo = n.house.geometry; if (!n.b.up) return; const q = new THREE.Raycaster(new THREE.Vector3(n.b.x, 9, n.b.z), new THREE.Vector3(0, -1, 0)); n.house.updateMatrixWorld(true); const hit = q.intersectObject(n.house, false)[0]; n.b.y = n.ball.position.y = (hit ? Math.max(2.6, hit.point.y) : 3.64) + .38; }
  function kick() { const b = n.b; sfx.boing(); if (b.up) { if (++n.balls < 3) return act(.5, k => { n.ball.position.x = b.x + sin(k * 22) * .1 * (1 - k); n.ball.rotation.z = sin(k * 22) * .3 * (1 - k); }); b.up = false; b.vx = -.9; b.vy = 1.6; b.vz = 2.6; find('ball', b.x, 4.4, -2); return; } const dx = b.x - hero.x, dz = b.z - hero.z, d = hypot(dx, dz) || 1; b.vx += dx / d * 3.4; b.vz += dz / d * 3.4; b.vy = 4.4; b.by = 'me'; }
  function stepBall(dt) {
    const b = n.b, m = n.ball; if (n.house.geometry !== n.geo) perch(); if (b.up) return; b.vy -= 15 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.hot -= dt;
    if (b.y < .38) { b.y = .38; if (b.vy < -1.6) { sfx.bounce(Math.min(1, -b.vy / 8)); b.vy *= -.62; } else b.vy = 0; const f = Math.exp(-dt * 1.1); b.vx *= f; b.vz *= f; }
    const h = hypot(b.x, b.z + 4.6); if (b.y < 2.4 && h < 3 && b.z < -1.9) { const q = 3 / h; b.x *= q; b.z = (b.z + 4.6) * q - 4.6; b.vz = abs(b.vz) * .6; } const R = c.radius() - 5.4, d = hypot(b.x, b.z); if (d > R) { const nx = b.x / d, nz = b.z / d, v = b.vx * nx + b.vz * nz; b.x = nx * R; b.z = nz * R; if (v > 0) { b.vx -= 1.7 * v * nx; b.vz -= 1.7 * v * nz; } }
    const hx = b.x - hero.x, hz = b.z - hero.z, hd = hypot(hx, hz); if (hd < .72 && b.y < 1.3 && b.hot < 0 && !c.village.seat) { const v = 2.2 + hero.sp * 1.15; b.vx = hx / (hd || 1) * v; b.vz = hz / (hd || 1) * v; b.vy = 1.6 + hero.sp * .32; b.hot = .25; b.by = 'me'; sfx.bounce(.9); }
    if (b.hot < 0 && b.y < 1.2) for (const a of c.homeA()) { const dx = b.x - a.x, dz = b.z - a.z; if (hypot(dx, dz) < .85 && hypot(b.vx, b.vz) > .5) { const ux = hero.x - a.x, uz = hero.z - a.z, u = hypot(ux, uz) || 1, v = clamp(u * .85, 2.4, 6.5); b.vx = ux / u * v; b.vz = uz / u * v; b.vy = 3.2; b.hot = .5; a.face = 1.2; c.jump(a); sfx.bounce(1); burst(a.x, 1.3, a.z, 6, 'star', undefined, 2.4, .14); if (b.by === 'me') find('pass', a.x, 1.6, a.z); b.by = a; break; } }
    const v = hypot(b.vx, b.vz); if (v > .02) { P.set(b.vz / v, 0, -b.vx / v); m.quaternion.premultiply(Q1.setFromAxisAngle(P, v * dt / .38)); } m.position.set(b.x, b.y, b.z);
  }
  const Q1 = new THREE.Quaternion();

  /* ---------- 한 걸음 ---------- */
  function step(dt, t, hide) {
    if (!live) return; T = t; for (const a of [...acts]) { if (a.off) continue; a.t += dt; const k = Math.min(1, a.t / a.d); a.f?.(k, dt); if (k >= 1) { a.off = true; a.end?.(); } } acts = acts.filter(a => !a.off);
    if (hide) { for (const d of ['score']) n[d].hidden = true; return; } if (bows > 0) bows -= dt; if (hero.sp > .2) idle = 0; else idle += dt; stepBall(dt); stepCloud(dt); shooting(dt);
    // 버섯 위를 걸어가면 소리가 난다
    const w = n.keys.findIndex(q => hypot(q.x - hero.x, q.z - hero.z) < .5); if (w !== walked) { walked = w; if (w >= 0) key(w); } putTag(n.score, 0, 2.95, -2.3, n.sheet && c.sheet() === null);
    for (const s of [-1, 1]) { const m = n['win' + s], to = m.userData.on || n.night ? .8 : 0; m.material.opacity += (to - m.material.opacity) * Math.min(1, dt * 7); m.visible = m.material.opacity > .02; }
    // 우체통은 가끔 혼자 덜컹거린다
    if (!V.sec.frog && (n.rattle -= dt) < 0) { n.rattle = rnd(5, 9); squash(n.mail, .07, .6); act(.5, k => n.lid.rotation.x = abs(sin(k * 12)) * .22 * (1 - k), () => n.lid.rotation.x = 0); } if (n.potS === 2) { n.head.rotation.z = sin(T * 1.3) * .07; }
    // 손에 든 것
    let j = 0; for (const k in bag) { const m = bag[k], x = hero.x + .62 + j * .5, y = 1.95 + (hero.y || 0) + sin(T * 2.4 + j) * .08, z = hero.z + .1, f = m.userData.fly, q = m.userData.from; j++; m.position.set(q ? q.x + (x - q.x) * f : x, q ? q.y + (y - q.y) * f + sin(f * PI) * .7 : y, q ? q.z + (z - q.z) * f : z); m.rotation.y = T * 1.6; } if (n.seedAt) { n.seed.position.y = .06 + abs(sin(T * 3)) * .14; n.seed.rotation.y = T; if (hypot(n.seedAt.x - hero.x, n.seedAt.z - hero.z) < 1) grab(); else if (Math.random() < dt * 3) burst(n.seedAt.x, .5, n.seedAt.z, 1, 'star', ['#fff3b0'], .8, .1); } if (!bag.apple) { const q = n.apples.find(q => q.ok && hypot(q.x - hero.x, q.z - hero.z) < .8); if (q) take(q); }
    // 새
    if (n.bird) { const q = n.bird; q.t += dt; const e = Math.min(1, q.t / 1.4), a = q.a + q.t * 1.5, X = hero.x * .5 + cos(a) * 4.2, Z = 1.5 + sin(a) * 2.6, Y = 3.5 + sin(q.t * 2) * .5, r = q.t > 7 ? (q.t - 7) * 3 : 0; q.m.position.set(q.x + (X - q.x) * soft(e), q.h + (Y - q.h) * soft(e) + r, q.z + .9 + (Z - q.z - .9) * soft(e)); q.m.rotation.y = -a; const f = sin(T * 26) * .9; q.w[0].rotation.z = f; q.w[1].rotation.z = -f; if (q.t > 9) { away(q.m); n.bird = null; } }
    // 도토리
    if (n.acorns) { const A = n.acorns; A.t += dt; const s = clamp(12 - A.t, 0, 1); A.L.forEach((q, i) => { q.vy -= 14 * dt; q.y += q.vy * dt; if (q.y < 0) { q.y = 0; if (q.vy < -1.5) { q.vy *= -.45; q.r *= .5; if (Math.random() < .4) sfx.knock(4); } else { q.vy = 0; q.r = 0; } q.vx *= .6; q.vz *= .6; } q.x += q.vx * dt; q.z += q.vz * dt; q.a += q.r * dt; O.position.set(q.x, q.y, q.z); O.rotation.set(q.a, i, q.y > .02 ? q.a : 1.2); O.scale.setScalar(1.15 * s); O.updateMatrix(); A.m.setMatrixAt(i, O.matrix); }); A.m.instanceMatrix.needsUpdate = true; if (s <= 0) { world.remove(A.m); A.m.dispose(); n.acorns = null; } }
    // 바위
    { const r = n.r, on = r.look > 0 || r.walk > 0; if (r.look > 0) r.look = Math.max(0, r.look - dt); else if ((r.eye -= dt) < 0) { r.eye = rnd(3, 5.5); r.look = 1.8; } n.eyes.visible = on && !(r.walk <= 0 && sin(T * 9) > .96); n.feet.visible = r.walk > 0; r.hop = Math.max(0, r.hop - dt * 1.6); let y = sin(r.hop * PI) * .9;
      if (r.walk > 0) { r.walk = Math.max(0, r.walk - dt); const home = r.walk < 3, tx = home ? r.x0 : r.x + sin(r.a), tz = home ? r.z0 : r.z + cos(r.a); if (Math.random() < dt) r.a += rnd(-1.5, 1.5); if (hypot(r.x - r.x0, r.z - r.z0) > 2.4 && !home) r.a = Math.atan2(r.x0 - r.x, r.z0 - r.z); const dx = tx - r.x, dz = tz - r.z, d = hypot(dx, dz); if (d > .06) { const v = Math.min(d, dt * 1.6); r.x += dx / d * v; r.z += dz / d * v; n.rock.rotation.y += Math.atan2(sin(Math.atan2(dx, dz) - n.rock.rotation.y), cos(Math.atan2(dx, dz) - n.rock.rotation.y)) * Math.min(1, dt * 6); y += abs(sin(T * 9)) * .16; } if (!r.walk) { r.look = 1.2; } } else n.rock.rotation.y *= Math.exp(-dt * 4); n.rock.position.set(r.x, y + (r.walk > 0 ? .06 : 0), r.z); }
    // 두더지
    { const m = n.m; if ((m.t -= dt) < 0) { if (m.up > 0) { m.up -= dt; if (m.up <= 0) { m.t = rnd(.9, 2.2); m.bonk = 0; m.i = Math.random() * 3 | 0; } } else { m.up = rnd(1.7, 2.5); m.bonk = 0; if (hypot(n.holes[m.i].x - hero.x, n.holes[m.i].z - hero.z) < 7) sfx.soft(60, .12); } } const h = n.holes[m.i], to = m.up > .12 ? .1 : -.95; m.y += (to - m.y) * Math.min(1, dt * 11); n.mole.position.set(h.x, m.y, h.z + .02); n.mole.visible = m.y > -.75; n.mole.rotation.y = sin(T * 2) * .5; }
    // 밤
    if (n.dark) { n.nk += (n.night - n.nk) * Math.min(1, dt * 2.2); const D = n.dark; D.mesh.visible = n.glow.visible = n.nk > .02; D.k = n.nk * c.dim(); if (D.mesh.visible) { D.light([{ x: hero.x, y: 1, z: hero.z, r: 3.2 }, { x: -1.27, y: 1.7, z: -2.6, r: 1.7 }, { x: 1.27, y: 1.7, z: -2.6, r: 1.7 }, ...n.ff.slice(0, 11).map(f => ({ x: f.x, y: f.y, z: f.z, r: .9, k: .55 }))], c.cam); n.ff.forEach((f, i) => { f.x += sin(T * .7 + f.p) * dt * .6; f.z += cos(T * .55 + f.p * 2) * dt * .6; O.position.set(f.x, f.y + sin(T + f.p) * .25, f.z); O.rotation.set(0, 0, 0); O.scale.setScalar(f.s * n.nk * (.55 + .45 * sin(T * 2.4 + f.p * 3))); O.updateMatrix(); n.glow.setMatrixAt(i, O.matrix); }); n.glow.instanceMatrix.needsUpdate = true; } }
    if (train) { const Z = train.path, q = Z[0]; if (!q || hypot(q.x - hero.x, q.z - hero.z) > .25) { Z.unshift({ x: hero.x, z: hero.z }); if (Z.length > 60) Z.pop(); } if ((train.t -= dt) < 0) { train.L.forEach(a => a.wait = 0); train = null; } else if (Math.random() < dt * .5) sfx.choo(1); }
    if (bees) { bees.t -= dt; bees.L.forEach((m, i) => { const a = T * 2.6 + i * 1.257, r = 1.15 + sin(T * 1.7 + i) * .25 + Math.max(0, 1 - bees.t) * 6; m.position.set(hero.x + cos(a) * r, 1.3 + sin(T * 3 + i * 2) * .4, hero.z + sin(a) * r); m.rotation.y = -a; const f = sin(T * 38 + i) * .8, w = m.userData.w; if (w) { w[0].rotation.z = f; w[1].rotation.z = -f; } }); if (bees.t < 0) { bees.L.forEach(away); bees = null; } }
    // 가만히 있으면 나비가 머리에 앉는다
    if (!n.fly && idle > 8 && !hide && !c.sit()) { const m = bugMesh('blossom'); m.scale.setScalar(1.15); world.add(m); n.fly = { m, t: 0, x: hero.x + 5, y: 4, z: hero.z - 2, on: 0 }; } if (n.fly) { const f = n.fly, go = (idle < .1 || c.sit()) && f.t > .1;      /* 탈것을 타면 날아간다 */ f.t += dt; if (go && !f.gone) { f.gone = .01; } if (f.gone) f.gone += dt; const tx = f.gone ? hero.x - 6 : hero.x, ty = f.gone ? 6 : 2.24 + (hero.y || 0), tz = f.gone ? hero.z - 4 : hero.z + .05, d = hypot(tx - f.x, ty - f.y, tz - f.z), v = Math.min(d, dt * (f.gone ? 4 : 2.4)); if (d > .01) { f.x += (tx - f.x) / d * v; f.y += (ty - f.y) / d * v; f.z += (tz - f.z) / d * v; } if (!f.gone && d < .05 && !f.on) { f.on = 1; sfx.twinkle(); find('still'); } f.m.position.set(f.x, f.y + (f.on && !f.gone ? 0 : sin(T * 5) * .12), f.z); f.m.rotation.set(.1, f.on ? .4 : Math.atan2(tx - f.x, tz - f.z), 0); const a = f.on && !f.gone ? .95 + sin(T * 2.6) * .32 : sin(T * 17) * .75 + .3, w = f.m.userData.w; if (w) { w[0].rotation.z = a; w[1].rotation.z = -a; } if (f.gone > 2.5) { away(f.m); n.fly = null; } }
    for (const d of V.deco) if (d.k === 'x_bubble' && !d.ghost && Math.random() < dt * 2.2) foam(d, 1);
    if (!c.hush() && !c.sit() && (tipT -= dt) < 0 && $('modal').hidden && $('fade').classList.contains('off')) { tipT = 1e9; V.secTip = (V.secTip || 0) + 1; hint(tr('무엇이든 톡톡 눌러 봐요! 마을에 비밀이 {0}가지 숨어 있어요.', ALL), 6); save(); }
  }
  // 친구가 들려주는 귀띔: 아직 못 찾았고, 지금 찾을 수 있는 것
  function whisper() { const g = V.sec, wait = { piano: 'score', wish: 'night', bloom: 'bird', key: 'bloom', chest: 'key', pass: 'ball', rainbow: 'puff' }, L = Object.keys(SECRETS).filter(k => !g[k] && !(wait[k] && !g[wait[k]])); return L.length ? tr(SECRETS[pick(L)][2]) : ''; }
  function page() { const N = count(), next = GIFTS.find(q => q[1] > N); return [tr('비밀 수첩 {0}/{1}', N, ALL), `<div class="rank">${next ? `<img alt="" data-th="${next[0]}"><b>${tr(DECOS[next[0]][0])}</b><div class="bar"><i style="width:${N / next[1] * 100}%"></i><span>${tr('{0}가지 더 찾으면 선물', next[1] - N)}</span></div>` : `<b>${tr('마을의 비밀을 모두 알아냈어요!')}</b>`}</div>` + GROUPS.map((g, i) => { const L = Object.keys(SECRETS).filter(k => SECRETS[k][0] === i); return `<h3>${tr(g)} <small>${L.filter(k => V.sec[k]).length}/${L.length}</small></h3>` + L.map(k => `<button class="item sec ${V.sec[k] ? '' : 'lock'}" data-sec="${k}"><img alt="" data-th="${k}|x"><span>${tr(SECRETS[k][V.sec[k] ? 1 : 2])}</span></button>`).join(''); }).join('')]; }
  function card(k, more) { const D = SECRETS[k], on = V.sec[k]; if (on) sfx.friend(3); modal(`<img alt="" class="${on ? '' : 'dark'}" src="${thumb('x', k)}"><h2>${on ? tr(D[1]) : '?'}</h2><p>${on || more ? tr(D[3]) : tr(D[2])}</p><div class="row">${on || more ? '' : `<button class="btn soft" data-k="more">${tr('더 알려 주세요')}</button>`}<button class="btn" data-k="ok">${tr('좋아요')}</button></div>`, q => q === 'more' && card(k, true)); }
  // 옷장과 친구 꾸미기에서는 비밀 물건을 잠깐 치워 둔다
  let gone = false; const mine = () => [...(n.keys || []).map(q => q.m), n.lamp, n.bulb, n.mail, n.frog, n.barrel, n.pot, n.sprout, n.plant, n.chest, n.ball, n.rock, n.mole, n.patch, n.four, n.cloud?.m, n.seed, n.bird?.m, n.acorns?.m, n.fly?.m, ...(n.apples || []).map(q => q.m), ...Object.values(bag), ...(bees?.L || [])].filter(Boolean);
  function hide(on) { if (on === gone) return; gone = on; for (const m of mine()) { if (on) { m.userData.was = m.visible; m.visible = false; } else m.visible = m.userData.was ?? true; } if (on && n.dark) n.dark.mesh.visible = n.glow.visible = false; }
  return { start, step, tap, aim: e => aim(c.ray(e)), /* 문을 막 두드렸다 / 집이 춤추는 중이다 */ get knocking() { return T - (n.doorT ?? -9) < 1.1; }, get dancing() { return T < (n.danceT || 0); }, lead, hide, whisper, page, card, chip, count, find, hits: () => [...fixed, ...around()], get n() { return n; }, get bag() { return bag; }, get solid() { return solid; }, stop() { live = false; acts = []; }, get live() { return live; } };
}
