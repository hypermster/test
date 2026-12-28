// 숲속 패션쇼: 주제를 고르고, 심사위원의 바람을 풀어 옷을 입고, 박자에 맞춰 무대를 걷고, 내 잡지 표지를 만든다
import * as THREE from '../vendor/three.module.min.js';
import { ANIMALS, DECOS, LOOKS, CLOTH_COLORS, MAT } from '../models.js';
import { WEAR } from '../wear.js';
import { land } from '../lush.js';
import { music, beatOf, pace } from '../sound.js';
import { tr } from '../lang.js';
import { buildRoom, buildShow, SCENE, RUN, JURY, SEATS, FRAME, glow, rainOf, paint } from './fashionart.js';
const { sin, cos, abs, min, max, PI, hypot, round, floor } = Math, T17 = Math.tan(17 * PI / 180), clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const WALKPRIZE = () => Object.keys(DECOS).filter(k => /^walk:/.test(DECOS[k][3])).map(k => [k, +DECOS[k][3].slice(5)]).sort((a, b) => a[1] - b[1]);

/* ---------- 주제: 이름, 심사위원장의 말, 어울리는 갈래, 그림 ---------- */
export const THEMES = {
  picnic: ['꽃밭 소풍', '꽃밭으로 소풍 가는 날에 어울리게 입어 줘!', ['flower', 'trip', 'bug'], 'p_bear'], sweet: ['달콤한 디저트', '사탕 나라에 온 것처럼 달콤하게 입어 줘!', ['food', 'heart'], 's_donut'],
  night: ['별 헤는 밤', '별을 보러 가는 밤에 어울리게 입어 줘!', ['star', 'night'], 'd_moon'], rain: ['비 오는 날', '비 오는 날 첨벙첨벙 놀기 좋게 입어 줘!', ['rain', 'sea'], 'mushroom'],
  sea: ['바닷속 잔치', '인어들의 잔치에 가는 것처럼 입어 줘!', ['sea', 'shiny'], 'w_shell'], snow: ['눈꽃 나라', '눈이 펑펑 오는 나라에 어울리게 입어 줘!', ['winter', 'shiny'], 'd_snow'],
  magic: ['마법 학교', '마법 학교에 처음 가는 날처럼 입어 줘!', ['magic', 'star'], 'b_wiz'], ball: ['임금님의 무도회', '성에서 춤추는 날에 어울리게 입어 줘!', ['royal', 'party'], 'h_throne'],
  bug: ['곤충 탐험대', '작은 곤충들과 친해질 수 있게 입어 줘!', ['bug', 'garden'], 'b_lady'], detect: ['꼬마 탐정', '어떤 수수께끼도 풀 것처럼 입어 줘!', ['smart', 'trip'], 'g_case'],
  party: ['신나는 생일', '생일잔치의 주인공처럼 입어 줘!', ['party', 'ribbon', 'food'], 'cake'], farm: ['텃밭의 하루', '텃밭에서 신나게 일할 수 있게 입어 줘!', ['garden', 'food'], 'v_carrot'],
};
/* 갈래: [그림, 바로 알 수 있는 말, 수수께끼] */
const TAG = {
  flower: ['d:f_daisy', '꽃이 활짝 핀 걸 보고 싶어!', '나비가 쫓아올 만큼 향기로운 걸 보여 줘!'], star: ['d:d_star', '반짝이는 별이 보고 싶어!', '밤하늘에서 따 온 것 같은 걸 보여 줘!'], heart: ['d:d_heartb', '하트가 있으면 좋겠어!', '사랑을 듬뿍 담은 모양을 보여 줘!'],
  food: ['d:s_cup', '맛있어 보이는 게 좋아!', '보기만 해도 배에서 꼬르륵 소리가 나는 걸 보여 줘!'], animal: ['d:t_bear', '동물을 닮은 걸 보고 싶어!', '귀가 쫑긋하거나 수염이 난 걸 보여 줘!'], bug: ['d:b_lady', '곤충이 떠오르는 게 좋아!', '작고 붕붕 나는 친구가 생각나는 걸 보여 줘!'],
  sea: ['d:w_shell', '바다가 떠오르는 게 좋아!', '파도 소리가 들릴 것 같은 걸 보여 줘!'], night: ['d:d_moon', '달밤에 어울리는 게 좋아!', '해가 지면 더 예뻐지는 걸 보여 줘!'], winter: ['d:d_snow', '추운 겨울이 떠오르는 게 좋아!', '호호, 입김이 나올 때 생각나는 걸 보여 줘!'],
  rain: ['w:hand:umb', '비가 와도 끄떡없으면 좋겠어!', '물웅덩이를 밟아도 괜찮은 걸 보여 줘!'], magic: ['w:hand:wand', '마법을 부릴 것 같은 게 좋아!', '수리수리 얍! 하고 외치고 싶은 걸 보여 줘!'], royal: ['d:castle', '임금님처럼 멋진 게 좋아!', '높은 성에 사는 사람이 쓸 것 같은 걸 보여 줘!'],
  ribbon: ['d:d_gift', '리본이 묶인 게 좋아!', '선물 상자가 생각나는 걸 보여 줘!'], sound: ['d:d_note', '소리가 날 것 같은 게 좋아!', '귀를 기울이면 딸랑딸랑, 둥둥 들리는 걸 보여 줘!'], trip: ['d:balloon', '모험을 떠나는 모습이 좋아!', '먼 길을 나설 때 꼭 챙기는 걸 보여 줘!'],
  garden: ['d:v_carrot', '텃밭에 어울리는 게 좋아!', '새싹을 돌보러 갈 때 생각나는 걸 보여 줘!'], shiny: ['d:d_crys', '반짝반짝 빛나는 게 좋아!', '햇빛을 받으면 눈이 부신 걸 보여 줘!'], smart: ['d:g_case', '똑똑해 보이는 게 좋아!', '수수께끼를 척척 풀 것 같은 걸 보여 줘!'], party: ['d:d_ballo', '잔치에 온 것처럼 신나는 게 좋아!', '후! 하고 촛불을 끄고 싶어지는 걸 보여 줘!'],
};
/* 옷과 장식마다 어떤 갈래인지 */
export const OF = {
  outfit: { overall: 'garden trip', rain: 'rain', hanbok: 'party ribbon', fairy: 'flower magic', gown: 'royal party' }, hat: { ribbon: 'ribbon', straw: 'garden sea trip', beret: 'smart', bunny: 'animal', wreath: 'flower', wizard: 'magic star', crown: 'royal shiny' }, back: { bag: 'trip', cape: 'magic trip', bee: 'bug', butterfly: 'bug magic', leafy: 'garden', fairy: 'flower magic', hearty: 'heart', angel: 'royal magic', dfly: 'bug', dragon: 'animal magic', icy: 'winter shiny', rainy: 'rain magic', shell: 'sea animal', teddy: 'animal', loons: 'party', rocket: 'trip star', royal: 'royal magic', floss: 'food', mermaid: 'sea', galaxy: 'star night' },
  face: { round: 'smart', blush: 'heart', square: 'smart', stars: 'star', nose: 'winter party', heart: 'heart', sun: 'sea', star: 'star party', whisk: 'animal', gog: 'sea rain', mono: 'smart', mask: 'party royal', snow: 'winter' },
  pin: { flower: 'flower', bow: 'ribbon', star: 'star', heart: 'heart', berry: 'food garden', daisy: 'flower', cherry: 'food', clover: 'garden', moon: 'night', candy: 'food', fly: 'bug', lady: 'bug', snow: 'winter', shell: 'sea', rose: 'flower royal', crown: 'royal', gem: 'shiny', tiara: 'royal', donut: 'food', starfish: 'sea' },
  neck: { bead: 'shiny', bow: 'ribbon party', scarf: 'winter', acorn: 'garden', bell: 'sound', pearl: 'sea shiny', heart: 'heart', tie: 'smart', lei: 'flower sea', cam: 'trip', phone: 'sound', key: 'smart', medal: 'shiny', star: 'star night', orbit: 'star' },
  hand: { net: 'bug trip', lolli: 'food', ballon: 'party', posy: 'flower', wand: 'magic star', spin: 'trip', ice: 'food', flag: 'trip', basket: 'food trip', lamp: 'night star', teddy: 'animal', umb: 'rain', can: 'garden rain', book: 'smart', moon: 'night magic', rain: 'magic rain', scepter: 'royal', cotton: 'food', trident: 'sea', scope: 'star' },
};
const SLOTS = Object.keys(OF), tagsOf = (s, id) => OF[s]?.[id]?.split(' ') || [], COLORSAY = ['빨간 옷을 입은 모습이 보고 싶어!', '노란 옷을 입은 모습이 보고 싶어!', '초록 옷을 입은 모습이 보고 싶어!', '하늘색 옷을 입은 모습이 보고 싶어!', '보라색 옷을 입은 모습이 보고 싶어!', '분홍 옷을 입은 모습이 보고 싶어!', '하얀 옷을 입은 모습이 보고 싶어!', '남색 옷을 입은 모습이 보고 싶어!'];
const HAIRSAY = { bob: '찰랑찰랑 단발머리가 좋아!', twin: '양쪽으로 묶은 머리가 좋아!', pony: '하나로 높이 묶은 머리가 좋아!', long: '길게 늘어뜨린 머리가 좋아!', bun: '동그랗게 말아 올린 머리가 좋아!', curl: '뽀글뽀글한 머리가 좋아!' }, NOSAY = { hat: '머리 모양이 잘 보이게 모자는 쓰지 말아 줘!', face: '얼굴이 잘 보이게 얼굴에는 아무것도 하지 말아 줘!', hand: '두 손을 흔들 수 있게 손에는 아무것도 들지 말아 줘!' };
const FANS = ['rabbit', 'fox', 'deer', 'panda', 'sheep', 'penguin', 'squirrel', 'puppy', 'bear', 'hamster', 'duck', 'pig', 'koala', 'mouse', 'raccoon', 'hedgehog'], PETHATS = [{ h: 'beret', hc: 1 }, { h: 'pin', hc: 0 }, { n: 'tie', nc: 0 }, { h: 'beret', hc: 0, n: 'tie', nc: 2 }, { h: 'pin', hc: 2 }, {}];
const LOVE = ['우아, 바로 이거야!', '너무 멋져! 반했어!', '내 마음에 쏙 들어!', '최고야! 박수!'], ALMOST = ['멋지지만 조금 달라.', '다음엔 내 말도 들어줘!', '음, 조금 아쉬워.'], CATSAY = ['어서 와! 오늘은 어떤 옷을 입을까?', '빌려 입는 건 공짜야. 마음껏 골라 봐!', '심사위원의 말을 잘 들어 봐!', '거울 속 네 모습, 정말 멋져!'];

/* ---------- 자세 ---------- */
export const POSES = { wave: '손 흔들기', spin: '빙글 돌기', heart: '손 하트', jump: '폴짝 뛰기', cheek: '꽃받침', point: '하늘 콕' }, PK = Object.keys(POSES);
const PIC = {
  wave: '<path d="M24 22v12M24 25l-9 7M24 25l10-9M24 34l-5 10M24 34l5 10"/><path class="z" d="M39 9q3 3 1 7M43 6q4 5 1 11"/>', spin: '<path d="M24 22v12M24 25H12M24 25h12M24 34l-3 10M24 34l5 8"/><path class="z" d="M8 36q3 9 16 9t16-9M40 36l1 6M40 36l-6 1"/>',
  heart: '<path d="M24 22v12M24 24L13 30M24 24l11 6M24 34l-5 10M24 34l5 10"/><path class="h" d="M24 37.500c-9-5-9-13-4.500-13 2.500 0 4 1.500 4.500 3.500.5-2 2-3.500 4.500-3.500 4.500 0 4.500 8-4.500 13z"/>', jump: '<path d="M24 19v11M24 22l-10-8M24 22l10-8M24 30l-9 6-1 5M24 30l9 6 1 5"/><path class="z" d="M15 47h18M8 43l3 2M40 43l-3 2"/>',
  cheek: '<path d="M24 24v11M24 27l-9 2 3-11M24 27l9 2-3-11M24 35l-4 9M24 35l4 9"/>', point: '<path d="M24 22v12M24 25l11-13M24 25l-8 4 7 4M24 34l-7 10M24 34l5 10"/><path class="z" d="M39 3v5M43 10h-4M36 5l2 3"/>' };
export const poseIcon = k => `<svg viewBox="0 0 48 48" class="fpi"><g>${PIC[k]}</g><circle cx="24" cy="${k === 'jump' ? 11 : k === 'cheek' ? 16 : 14}" r="6.2"/></svg>`;

const KEY = 'forest-cover-1'; let ALB; const album = () => { if (!ALB) { try { ALB = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { ALB = {}; } for (const k in ALB) if (!THEMES[k] || typeof ALB[k]?.j !== 'string' || !ALB[k].j.startsWith('data:image/jpeg')) delete ALB[k]; } return ALB; }, keepAlb = () => { try { localStorage.setItem(KEY, JSON.stringify(ALB)); } catch { /* 자리가 없으면 이번에만 보인다 */ } };

export function makeFashion(c) {
  const { S, $, hero, sfx, burst, hint, save, icon, thumb, modal, project, turn, jump } = c;
  let G = null, room = null, show = null, live = false, T = 0, st = 'lobby', box = null, ui = {}, W = null, Q = null, tab = 'rack', cat = null, later = [], spin = { a: 0, t: 0, on: -1, px: 0 }, free = [0, 0], bt = 0, seg = 0, sg = null, pz = null, fans = [], jury = [], rain = null, rl = [], pics = [], wasSh = null, cutT = 0, sway = 0, wowT = 0, dirty = true, orb = 0, zoom = 1, open = 0, pressed = 0, says = 0, mm = [];
  const M = () => S.runway, quiet = () => c.sheet() !== null || !$('modal').hidden, after = (t, f) => later.push({ t, f }), nameOf = k => S.names[k] || ANIMALS[k].name, lvl = () => min(3, floor((M().n || 0) / 3)), say = (a, s, n = 3) => { if (a?.tag) { a.tag.textContent = s; a.say = n; } };
  const pal = (kind, x, z, o = {}) => { const a = c.addAnimal(kind, x, z, o); a.tag = c.bubble(''); a.tag.classList.add('talk'); a.say = 0; a.a = o.a ?? 0; return a; };
  const apart = L => {
    const P = L.map(t => t.hidden ? null : t.style.transform.match(/-?[\d.]+/g).slice(0, 2).map(Number)), W2 = L.map(t => t.offsetWidth / 2), c0 = P[1]?.[0] ?? innerWidth / 2, put = (i, x, y) => { L[i].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; };
    if (P[0]) put(0, max(W2[0] + 6, min(P[0][0], c0 - W2[0] - 3)), P[0][1]); if (P[2]) put(2, min(innerWidth - W2[2] - 6, max(P[2][0], c0 + W2[2] + 3)), P[2][1]);
    if (P[1]) { let y = P[1][1]; for (const i of [0, 2]) if (P[i]) y = min(y, P[i][1] - L[i].offsetHeight - 5); put(1, P[1][0], y); }
  };
  const drawPal = (a, dt, h = 2) => { c.drawAnimal(a, dt); if (a.say > 0) a.say -= dt; c.putTag(a.tag, a.x, (a.y || 0) + h, a.z, a.say > 0 && !quiet()); if (!a.tag.hidden) { const r = a.tag.offsetWidth / 2 + 8, x = +a.tag.style.transform.match(/-?[\d.]+/)[0], k = clamp(x, r, innerWidth - r); if (k !== x) a.tag.style.transform = a.tag.style.transform.replace(/-?[\d.]+/, k.toFixed(1)); } };
  const drop = L => { for (const a of L) { a.tag?.remove(); c.free(a.m); a.m.traverse(o => { if (o.userData.worn) o.material.dispose(); }); a.m.removeFromParent(); } L.length = 0; };
  const wipe = g => { g.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.userData.own) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } else { if (o.userData.geo) o.geometry.dispose(); if (o.userData.mat) o.material.dispose(); } }); g.removeFromParent(); };

  /* ---------- 들어가고 나오기 ---------- */
  function start() {
    c.fall.visible = false; S.runway ??= { n: 0, r: {}, tip: 0 }; land.m = null; G = c.world(); live = true; T = 0; later = []; spin = { a: 0, t: 0, on: -1, px: 0 }; Q = W = show = null; fans = []; jury = []; pz = null; mm = [];
    room = buildRoom(c); G.add(room.g); frames(); const s = c.sun.shadow.camera; wasSh ??= [s.left, s.right, s.top, s.bottom]; [s.left, s.right, s.top, s.bottom] = [-11, 11, 13, -9]; s.updateProjectionMatrix();
    page(); lobby(true); const L = ['cat', ...shuffle(FANS.filter(k => ANIMALS[k]))].slice(0, 11), here = G, come = () => { if (c.world() !== here || !live || cat) return; cat = pal('cat', 1.78, .5, { look: { h: 'beret', hc: 0, n: 'tie', nc: 0 }, a: -.6 }); cat.m.visible = st === 'lobby'; cat.tag.style.maxWidth = '156px'; after(.9, () => say(cat, tr(CATSAY[M().n ? 1 + (Math.random() * 3 | 0) : 0]), 4)); };
    cat = null; mm = L.slice(1); c.loaded(['cat']) ? come() : c.need(['cat']).then(come); c.need(L); if (!M().tip) { M().tip = 1; hint(tr('패션쇼에 온 걸 환영해요! 주제에 맞게 꾸미고 무대를 걸어 봐요.'), 5); }
  }
  function leave() {
    if (!live) return; live = false; $('msg').classList.add('off'); c.costume(null); box?.remove(); box = null; document.body.classList.remove('infash', 'fdress', 'fwalk', 'fsix', 'fjury'); const s = c.sun.shadow.camera; if (wasSh) { [s.left, s.right, s.top, s.bottom] = wasSh; s.updateProjectionMatrix(); }
    endShow(); wipe(room.g); room = null; cat = null; if (hero.m) hero.m.g.rotation.set(0, hero.a, 0); hero.y = 0; hero.sp = 0; hero.up = 0; Q = W = G = null; api.arms = false; pace(1); save();
  }
  function endShow() { if (!show) return; drop(fans); drop(jury); rain?.dispose(); rain?.material.dispose(); rain = null; wipe(show.g); show = null; }
  // 벽의 액자에 가장 새 표지 다섯 장을 건다
  function frames() {
    const L = Object.entries(album()).sort((a, b) => b[1].n - a[1].n).slice(0, 5); L.forEach(async ([k, q], i) => { const g = room; try { const cv = await cover(k, q, .5); if (!live || room !== g) return; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(...FRAME), new THREE.MeshBasicMaterial({ map: t })); m.userData.own = 1; m.userData.cover = k; m.position.set(...g.frames[[2, 1, 3, 0, 4][i]]); g.g.children.filter(o => o.userData.slot === i).forEach(o => { o.geometry.dispose(); o.material.map.dispose(); o.material.dispose(); o.removeFromParent(); }); m.userData.slot = i; g.g.add(m); } catch { /* 그림이 상했으면 빈 액자로 둔다 */ } });
  }

  /* ---------- 화면의 단추 ---------- */
  function page() {
    box = document.createElement('div'); box.id = 'fashbox'; box.innerHTML = `<div class="fhead" hidden><div class="fth"></div><div class="fju"></div><p class="fsay"></p></div><div class="ftray" hidden><div class="tabs"></div><div class="list"></div><div class="fgo"><button class="btn soft" data-f="back">${icon('door')}${tr('그만하기')}</button><button class="btn sun" data-f="go">${tr('무대로!')}${icon('arrow')}</button></div></div><div class="fbar" hidden><i class="bar"><b></b></i>${icon('heart', 'heart')}</div><div class="fcards" hidden></div><div class="fposes" hidden></div><div class="fwow" hidden></div><div class="fpops"></div><div class="mmenu"><button class="btn soft" data-f="out">${icon('door')}${tr('나가기')}</button><button class="btn soft" data-f="book">${icon('cam')}${tr('내 잡지')}</button><button class="btn sun" data-f="start">${icon('dress')}${tr('패션쇼 시작!')}</button></div><div class="fdark" hidden></div>`;
    document.body.append(box); document.body.classList.add('infash'); const f = s => box.querySelector(s); ui = { head: f('.fhead'), th: f('.fth'), ju: f('.fju'), say: f('.fsay'), tray: f('.ftray'), tabs: f('.ftray .tabs'), list: f('.ftray .list'), bar: f('.fbar'), cards: f('.fcards'), poses: f('.fposes'), wow: f('.fwow'), pops: f('.fpops'), menu: f('.mmenu'), dark: f('.fdark') };
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || quiet()) return; const d = b.dataset; if (d.f) act(d.f); else if (d.t) { sfx.pop(); tab = d.t; tray(); ui.list.scrollTop = ui.list.scrollLeft = 0; } else if (d.i !== undefined) wearIt(d.s, d.i); else if (d.c) { const [k, i] = d.c.split(':'); W[k] = +i; sfx.pop(); dressed(); } else if (d.j) { sfx.pop(); says = +d.j; heads(); } });
    ui.poses.addEventListener('pointerdown', e => { const b = e.target.closest('[data-p]'); if (b) { e.preventDefault(); press(b.dataset.p); } }); ui.pops.addEventListener('pointerdown', e => { const b = e.target.closest('b'); if (b) popIt(b); });
  }
  function act(k) {
    if (k === 'out') return c.exit(); sfx.pop(); if (k === 'start') themes(); else if (k === 'book') book(); else if (k === 'back') { lobby(); hint(tr('언제든 다시 할 수 있어요!'), 2.5); } else if (k === 'go') toStage();
  }
  const only = (...L) => { for (const k of ['head', 'tray', 'bar', 'cards', 'poses', 'wow', 'menu', 'dark']) ui[k].hidden = !L.includes(k); dirty = true; };
  function lobby(first) { st = 'lobby'; if (cat) cat.m.visible = true; c.costume(null); only('menu'); document.body.classList.remove('fdress', 'fwalk', 'fsix', 'fjury'); Object.assign(hero, { x: 0, y: .3, z: 0, a: 0, sp: 0, throwT: 0, cheer: first ? 1 : 0, sit: null, eff: null, up: 0 }); music('mirror'); pace(1); box.querySelector('[data-f=start]').classList.toggle('hop', !M().n); }

  /* ---------- 주제 고르기 ---------- */
  const small = {}, mini = k => small[k] ??= (() => { const v = document.createElement('canvas'); v.width = 320; v.height = 188; v.getContext('2d').drawImage(paint(k), 0, 0, 320, 188); return v.toDataURL('image/jpeg', .82); })();
  function themes() {
    const all = Object.keys(THEMES), no = shuffle(all.filter(k => !M().r[k])), L = [...no, ...shuffle(all.filter(k => M().r[k]))].slice(0, 3); if (!M().n) L.splice(0, 3, 'sweet', 'picnic', 'night');
    modal(`<h2>${tr('어떤 패션쇼를 할까요?')}</h2><div class="fthemes">${L.map(k => `<button data-k="${k}"><img alt="" src="${mini(k)}"><b>${tr(THEMES[k][0])}</b><span>${[1, 2, 3].map(i => icon('star', i <= (M().r[k] || 0) ? 'on' : '')).join('')}</span></button>`).join('')}</div><button class="btn soft" data-k="no">${tr('닫기')}</button>`, k => { if (k !== 'no') begin(k); });
  }

  /* ---------- 심사위원의 바람: 먼저 답이 되는 차림을 하나 정하고, 거기에서 바람을 만든다 ---------- */
  const priced = s => Object.keys(OF[s]).filter(id => { const q = c.slotOf(s, id); return q && !q[4]; });
  function begin(k, seed) {
    const n = M().n || 0, L = lvl(), tags = THEMES[k][2], use = {}, wish = [], need = L > 1 ? 3 : 2, fit = (s, id) => tagsOf(s, id).some(t => tags.includes(t));
    for (const s of shuffle(SLOTS.filter(s => priced(s).some(id => fit(s, id)))).slice(0, need)) use[s] = pick(priced(s).filter(id => fit(s, id))); wish.push({ k: 'theme', n: min(need, Object.keys(use).length) });
    const kinds = shuffle(['tag', 'tag', 'color', ...(n > 0 ? ['hair'] : []), ...(L > 0 ? ['tag', 'no'] : [])]), extra = {}; if (!n) kinds.splice(0, 9, 'color', 'tag');
    for (const q of kinds) {
      if (wish.length > 2) break; if (wish.some(w => w.k === q && q !== 'tag')) continue;
      if (q === 'color') { const now = S.look.outfitColor || 0; wish.push({ k: 'color', c: pick(CLOTH_COLORS.map((_, i) => i).filter(i => i !== now)) }); }
      else if (q === 'hair') { const h = pick(LOOKS.hair.filter(x => !x[4] && x[0] !== S.look.hair && HAIRSAY[x[0]]).map(x => x[0])); extra.hair = h; wish.push({ k: 'hair', h }); }
      else if (q === 'no') { const s = pick(['hat', 'face', 'hand'].filter(s => !use[s])); if (!s) continue; extra.no = s; wish.push({ k: 'no', s }); }
      else { const s = pick(SLOTS.filter(s => !use[s] && extra.no !== s && priced(s).some(id => !fit(s, id)))); if (!s) continue; const id = pick(priced(s).filter(id => !fit(s, id))), t = pick(tagsOf(s, id)); if (wish.some(w => w.t === t)) continue; use[s] = id; wish.push({ k: 'tag', t, hard: L > 0 && Math.random() < .35 + L * .15 }); }
    }
    while (wish.length < 3) { const i = pick([0, 1, 2, 3, 4, 5, 6, 7].filter(i => i !== (S.look.outfitColor || 0))); if (!wish.some(w => w.k === 'color')) wish.push({ k: 'color', c: i }); else { const h = pick(['bob', 'pony', 'long', 'bun'].filter(h => h !== S.look.hair)); extra.hair = h; wish.push({ k: 'hair', h }); } }
    const rack = [...Object.entries(use)], has = (s, id) => rack.some(q => q[0] === s && q[1] === id); if (extra.hair) rack.push(['hair', extra.hair]);
    for (const s of shuffle([...SLOTS, ...SLOTS])) { if (rack.length >= 12) break; const id = pick(priced(s).filter(id => !has(s, id))); if (id) rack.push([s, id]); } const ready = shuffle(mm.length ? mm.filter(k => c.loaded([k])) : []), J = (ready.length > 2 ? ready : ['cat', 'rabbit', 'puppy'].filter(k => c.loaded([k]))).slice(0, 3); while (J.length < 3) J.push('cat');
    Q = { th: k, wish: [wish[0], ...shuffle(wish.slice(1))], rack: shuffle(rack), use, J, ok: [0, 0, 0], pts: 0, all: 0, bonus: 0, L }; W = { ...S.look, hat: 'none', back: 'none', face: 'none', pin: 'none', neck: 'none', hand: 'none', outfit: 'dress', spark: 'star' }; tab = 'rack'; says = 0; st = 'dress'; spin.a = 0;
    c.costume(W); only('head', 'tray'); document.body.classList.add('fdress'); Q.ok = Q.wish.map(met); tray(); heads(); for (const [s, id] of Q.rack) c.need(c.files({ ...W, [s]: id })); if (cat) { cat.m.visible = false; cat.say = 0; } if (!M().n) hint(tr('심사위원의 바람에 맞춰 입혀 봐요!'), 4);
  }
  const worn = () => SLOTS.filter(s => W[s] && W[s] !== 'none'), count = L => worn().filter(s => tagsOf(s, W[s]).some(t => L.includes(t))).length;
  const met = w => +(w.k === 'theme' ? count(THEMES[Q.th][2]) >= w.n : w.k === 'tag' ? count([w.t]) > 0 : w.k === 'color' ? (W.outfitColor || 0) === w.c : w.k === 'hair' ? W.hair === w.h : W[w.s] === 'none' || !W[w.s]);
  const words = w => tr(w.k === 'theme' ? THEMES[Q.th][1] : w.k === 'tag' ? TAG[w.t][w.hard ? 2 : 1] : w.k === 'color' ? COLORSAY[w.c] : w.k === 'hair' ? HAIRSAY[w.h] : NOSAY[w.s]);
  const cue = (w, ok) => { if (w.k === 'theme') return `<em>${min(w.n, count(THEMES[Q.th][2]))}/${w.n}</em>`; if (w.k === 'color') return `<i class="sw1" style="background:${CLOTH_COLORS[w.c]}"></i>`; if (w.k === 'hair') return c.pic('hair', w.h); if (w.k === 'no') return `<span class="fno">${c.pic(w.s, { hat: 'straw', face: 'round', hand: 'lolli' }[w.s])}${icon('x')}</span>`; if (w.hard && !ok) return '<em>?</em>'; const [t, a, b] = TAG[w.t][0].split(':'); return t === 'd' ? `<img alt="" src="${thumb('d', a)}">` : c.pic(a, b); };
  function heads() {
    const k = Q.th; ui.th.innerHTML = `<img alt="" src="${thumb('d', THEMES[k][3])}"><b>${tr(THEMES[k][0])}</b>`; ui.ju.innerHTML = Q.wish.map((w, i) => `<button data-j="${i}" class="${Q.ok[i] ? 'ok' : ''} ${says === i ? 'on' : ''}" aria-label="${words(w)}"><img class="who" alt="" src="${thumb('a', Q.J[i])}"><span class="cue">${cue(w, Q.ok[i])}</span>${Q.ok[i] ? icon('heart', 'heart') : ''}</button>`).join(''); c.lazy(ui.ju); const done = Q.ok.every(Boolean); ui.say.textContent = done ? tr('완벽해! 이제 무대로 나가자!') : words(Q.wish[says]); ui.say.dataset.at = says; ui.say.classList.toggle('ok', !!Q.ok[says]); dirty = true;
  }
  const tile = (s, id) => { const q = c.slotOf(s, id), on = W[s] === id, mine = c.owned(s, id); return `<button class="item ${on ? 'on' : ''}" data-s="${s}" data-i="${id}">${mine ? '' : `<em>${tr('빌림')}</em>`}${c.pic(s, id)}<span>${tr(q[1])}</span></button>`; };
  function tray() {
    const at = ui.list.scrollTop, ax = ui.list.scrollLeft, T1 = ['rack', 'outfit', 'hair', ...SLOTS.filter(s => s !== 'outfit')]; ui.tabs.innerHTML = T1.map(k => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${k === 'rack' ? tr('오늘의 옷걸이') : tr(c.TABS[k])}</button>`).join('');
    let h = '', L = tab === 'rack' ? Q.rack : [...new Set([...Q.rack.filter(q => q[0] === tab).map(q => q[1]), ...LOOKS[tab].map(q => q[0]).filter(id => id !== 'none' && c.owned(tab, id))])].map(id => [tab, id]);
    const sw = (key, cols, i) => `<div class="sw">${tr('색')}${cols.map((q, k) => `<button data-c="${key}:${k}" class="${i === k ? 'on' : ''}" style="background:${Array.isArray(q) ? `linear-gradient(135deg,${q.join(',')})` : q}" aria-label="${tr('색')} ${k + 1}"></button>`).join('')}</div>`;
    if (tab === 'outfit' || tab === 'rack') h += sw('outfitColor', CLOTH_COLORS, W.outfitColor || 0); else if (tab !== 'hair' && c.colsOf(tab, W[tab])?.length > 1) h += sw(tab + 'C', c.colsOf(tab, W[tab]), W[tab + 'C'] || 0); ui.list.innerHTML = h + L.map(q => tile(...q)).join(''); ui.list.scrollTop = at; ui.list.scrollLeft = ax; c.lazy(ui.list); ui.tabs.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); box.querySelector('[data-f=go]').classList.toggle('hop', Q.ok.every(Boolean)); dirty = true;
  }
  function wearIt(s, id) { sfx.pop(); W[s] = W[s] === id ? (s === 'outfit' ? 'dress' : s === 'hair' ? S.look.hair : 'none') : id; spin.a = s === 'back' && W[s] !== 'none' ? 2.6 : 0; spin.t = s === 'back' ? 2 : 0; dressed(); burst(hero.x, 1.6, hero.z + .3, 7, 'star', undefined, 2, .12); }
  function dressed() {
    c.costume(W); const was = Q.ok; Q.ok = Q.wish.map(met); Q.ok.forEach((v, i) => { if (v && !was[i]) { says = i; sfx.friend(3 + i * 2); burst(hero.x, 2.3, hero.z, 12, 'heart', ['#ff6f91', '#ffb3c6'], 3, .16); hero.cheer = .7; } else if (!v && was[i]) says = i; }); if (Q.ok.every(Boolean) && !was.every(Boolean)) { sfx.bloom(); } else if (Q.ok[says] && !Q.ok.every(Boolean)) { const n = Q.ok.findIndex(v => !v); after(1.6, () => { if (st === 'dress' && Q.ok[says] && !Q.ok[n]) { says = n; heads(); } }); } tray(); heads();
  }

  /* ---------- 무대 ---------- */
  const STEPS = L => { const n = [[2, 2, 3], [2, 3, 3], [3, 3, 4], [3, 4, 5]][L]; return [{ k: 'open', b: 7 }, { k: 'walk', to: RUN.stops[0], b: 7 }, { k: 'pose', n: n[0], z: RUN.stops[0] }, { k: 'walk', to: RUN.stops[1], b: 6 }, { k: 'pose', n: n[1], z: RUN.stops[1], hide: L > 1 }, { k: 'walk', to: RUN.stops[2], b: 12, ev: pick(['bubble', 'dark', 'fly']) }, { k: 'pose', n: n[2], z: RUN.stops[2], hide: L > 0 }, { k: 'free', b: 9 }, { k: 'jury' }]; };
  function toStage() {
    c.flash(() => {
      if (!live || st !== 'dress') return; const th = Q.th; st = 'walk'; room.g.visible = false; if (cat) { cat.m.visible = false; cat.tag.hidden = true; } show = buildShow(c, th); G.add(show.g); if (c.look) { const s = new THREE.Shape(), w = RUN.half - .03, r = 1.6, e = RUN.end - RUN.back - 2.86, d = Math.sqrt(r * r - w * w); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, e - d); s.absarc(0, e, r, -Math.asin(d / r), PI + Math.asin(d / r), false); s.lineTo(-w, 0); const m = c.look.mirror.floor(new THREE.ShapeGeometry(s, 20).rotateX(-PI / 2).scale(1, 1, -1)); m.material.side = THREE.DoubleSide; m.position.set(0, RUN.y + .034, RUN.back + 2.86); show.g.add(m); c.look.pool = { o: m, r: 14, y: RUN.y + .02, k: 1, every: 1 }; } rain = rainOf(th); G.add(rain); rl = Array.from({ length: rain.count }, () => ({ x: rnd(-5, 5), y: rnd(0, 9), z: rnd(-8, 9), v: rnd(.5, 1), a: rnd(0, 6), s: rnd(.07, .15) }));
      const ready = mm.filter(k => c.loaded([k])); jury = Q.J.map((k, i) => { const [x, z, a] = JURY, u = (i - 1) * 1.15; return pal(k, x + u * cos(a) - .1 * sin(a), z - u * sin(a) - .1 * cos(a), { y: .28, a, look: PETHATS[i * 2 % 6] }); }); const crowd = ready.filter(k => !Q.J.includes(k)); if (crowd.length) fans = SEATS.slice(0, innerWidth < 700 ? 10 : 14).map(([x, z], i) => Object.assign(pal(crowd[i % crowd.length], x, z, { y: .26, a: x > 0 ? -PI / 2 + .5 : PI / 2 - .5, look: PETHATS[i * 5 % 6] }), { fan: 1 })); Q.steps = STEPS(Q.L); Q.set = shuffle(PK).slice(0, 4); seg = -1; bt = 0; pics = []; open = 0; hero.z = RUN.from; hero.x = 0; hero.y = RUN.y; hero.a = 0; hero.sp = 0; orb = 0;
      document.body.classList.remove('fdress'); document.body.classList.add('fwalk'); only('bar'); ui.poses.innerHTML = Q.set.map(k => `<button data-p="${k}" aria-label="${tr(POSES[k])}">${poseIcon(k)}<span>${tr(POSES[k])}</span></button>`).join(''); music('runway', true); pace(1 + Q.L * .05); clap(); next(); c.snapCam();
    });
  }
  const BPM = 116, clap = () => { const b = ui.bar.querySelector('b'); if (b) b.style.width = min(100, 100 * rate()) + '%'; }, rate = () => { const all = Q.steps.filter(s => s.k === 'pose').reduce((a, s) => a + s.n * 2, 0); return min(1, (Q.pts + Q.bonus * .5) / all); };
  function next() {
    sg = Q.steps[++seg]; if (!sg) return; sg.at = bt; sg.z0 = hero.z; const nice = bt - floor(bt); if (sg.k === 'open') { hint(tr('오늘의 주제는 「{0}」!', tr(THEMES[Q.th][0])), 3.4); sfx.whee(.6); after(1.2, () => cheers(1)); }
    else if (sg.k === 'walk') { ui.cards.hidden = ui.poses.hidden = true; if (sg.ev) after(1, () => surprise(sg.ev)); }
    else if (sg.k === 'pose') { sg.L = []; for (let i = 0; i < sg.n; i++) sg.L.push(pick(Q.set.filter(k => k !== sg.L[i - 1]))); sg.i = 0; sg.gap = M().n ? 2 : 4; sg.lead = (sg.hide ? 4 + sg.n : 4) + (1 - nice); sg.res = []; cards(); ui.cards.hidden = ui.poses.hidden = false; dirty = true; if (sg.hide) hint(tr('잘 보고 외워요! 곧 카드가 뒤집혀요.'), 2.6); else if (seg === 2) hint(tr('동그라미가 딱 맞을 때 같은 자세를 눌러요!'), 2.8); }
    else if (sg.k === 'free') { ui.cards.hidden = true; ui.poses.hidden = false; Q.set = shuffle(PK).slice(0, 4); ui.poses.innerHTML = PK.map(k => `<button data-p="${k}" aria-label="${tr(POSES[k])}">${poseIcon(k)}<span>${tr(POSES[k])}</span></button>`).join(''); ui.poses.classList.add('six'); document.body.classList.add('fsix'); hint(tr('마지막 자세! 마음에 드는 걸 골라요.'), 3); pressed = 0; dirty = true; }
    else if (sg.k === 'jury') judge();
  }
  const hit = i => sg.at + sg.lead + i * sg.gap;
  function cards() { ui.cards.innerHTML = sg.L.map((k, i) => { const r = sg.res[i]; return `<div class="${r === undefined ? i === sg.i ? 'now' : '' : r ? 'ok' : 'bad'}"><i></i><u>${sg.hide && sg.shut && r === undefined ? '<em>?</em>' : poseIcon(k)}</u>${r === undefined ? '' : icon(r ? 'heart' : 'x', r ? 'heart' : '')}</div>`; }).join(''); }
  const wow = (s, c1) => { ui.wow.textContent = s; ui.wow.style.color = c1; ui.wow.hidden = false; ui.wow.classList.remove('in'); void ui.wow.offsetWidth; ui.wow.classList.add('in'); wowT = .9; };
  function press(k) {
    if (!sg || quiet()) return; if (sg.k === 'free') { if (pressed) return; pressed = 1; pose(k, 3.2); sfx.cheer(); cheers(3); confetti(); after(.62, () => shoot(true)); sg.at = bt - sg.b + 5.5; return; } if (sg.k !== 'pose' || sg.i >= sg.n) return; const d = bt - hit(sg.i); if (d < -1.05) return; judgeCard(k, d);
  }
  function judgeCard(k, d) {
    const ok = k === sg.L[sg.i], best = ok && abs(d) < .5, i = sg.i; sg.res[i] = ok ? 1 : 0; sg.i++; if (k) pose(k, 1.05); if (ok) { Q.pts += best ? 2 : 1; sfx.note([60, 64, 67, 72, 76][i] + 7, .25); wow(tr(best ? '딱 맞아요!' : '좋아요!'), best ? '#ff4f82' : '#ff9a2e'); burst(hero.x, hero.y + 1.7, hero.z, best ? 16 : 8, best ? 'heart' : 'star', undefined, best ? 4 : 3, .17); cheers(best ? 2 : 1); if (i === sg.n - 1) after(.5, () => shoot()); } else { sfx.no(); wow(tr(k ? '앗, 다른 자세!' : '놓쳤어요!'), '#7a6aa8'); if (i === sg.n - 1) after(.5, () => shoot()); } clap(); cards(); if (sg.i >= sg.n) after(.9, () => { if (sg?.k === 'pose') next(); });
  }
  function cheers(n) { for (const a of fans) if (Math.random() < .28 * n) { a.wait = rnd(0, .4); a.go = 1; } if (n > 1) for (let i = 0; i < n + 1; i++) spark1(rnd(0, .6)); }
  const spark1 = t => { const h = show?.flash.find(h => !h.visible && !h.userData.t); if (h) h.userData.t = t + .001; };
  function confetti() { for (let k = 0; k < 6; k++) after(k * .16, () => burst(rnd(-1.6, 1.6), hero.y + 3, hero.z - .6, 10, pick(['star', 'heart', 'flower']), ['#ff8fb8', '#ffd24a', '#8fd8f0', '#9adf92', '#c3a8f5'], 3.4, .17)); }
  function pose(k, sec = 1.1) { pz = { k, t: 0, sec, a0: hero.a }; if (k === 'spin') sfx.spin?.(); if (k === 'jump') sfx.hop?.(); }

  const FLY = '<svg viewBox="0 0 48 48"><path fill="currentColor" d="M24 26C18 8 3 8 5 19c1 7 9 9 15 8-7 2-11 8-7 13 4 4 10-2 11-12 1 10 7 16 11 12 4-5 0-11-7-13 6 1 14-1 15-8 2-11-13-11-19 7z"/><path d="M24 19v16" stroke="#5b3246" stroke-width="4" stroke-linecap="round"/></svg>';
  const SPOTS = [[.2, .25], [.78, .23], [.5, .36], [.17, .47], [.83, .46], [.3, .67], [.7, .66]];
  /* 가다가 생기는 깜짝 일: 비눗방울, 정전, 나비 떼 */
  function surprise(ev) {
    if (!show || st !== 'walk') return; const n = 7; ui.pops.innerHTML = ''; ui.pops.dataset.ev = ev; hint(tr(ev === 'bubble' ? '비눗방울이다! 톡톡 터뜨려요!' : ev === 'dark' ? '앗, 불이 꺼졌어요! 전구를 눌러 켜 줘요!' : '나비들이 놀러 왔어요! 톡톡 불러 봐요!'), 3); if (ev === 'dark') { ui.dark.hidden = false; ui.dark.style.opacity = .82; sfx.thunder?.(); } const w = innerWidth, h = innerHeight, cols = ['#ff8fb8', '#ffb04d', '#8fd8f0', '#a98bf0', '#9adf92'], sz = clamp(min(w, h) * .17, 58, 92);
    for (let i = 0; i < n; i++) { const b = document.createElement('b'), [u, v] = SPOTS[i]; b.style.cssText = `left:${clamp(w * (u + rnd(-.03, .03)), sz * .6, w - sz * .6)}px;top:${h * (v + rnd(-.025, .025))}px;--c:${cols[i % 5]};--s:${sz}px;animation-delay:${i * -.7}s`; b.innerHTML = ev === 'dark' ? icon('lamp') : ev === 'fly' ? FLY : ''; ui.pops.append(b); } Q.ev = { n, got: 0, ev };
  }
  function popIt(b) { if (b.classList.contains('x')) return; b.classList.add('x'); setTimeout(() => b.remove(), 380); Q.ev.got++; Q.bonus++; sfx.note([72, 74, 76, 79, 81, 84, 88][min(6, Q.ev.got - 1)], .2); if (Q.ev.ev === 'dark') ui.dark.style.opacity = .82 * (1 - Q.ev.got / Q.ev.n); cheers(1); clap(); if (Q.ev.got >= Q.ev.n) { wow(tr('최고예요!'), '#ff4f82'); cheers(3); sfx.friend(5); endEv(); } }
  function endEv() { ui.pops.querySelectorAll('b').forEach(b => b.classList.add('x')); setTimeout(() => box && Q?.ev?.done && (ui.pops.innerHTML = ''), 420); if (Q?.ev) Q.ev.done = 1; ui.dark.style.opacity = 0; setTimeout(() => { if (box) ui.dark.hidden = true; }, 420); }

  /* ---------- 사진 ---------- */
  const pc = new THREE.PerspectiveCamera(28, .75, .1, 80);
  function shoot(last) {
    if (!show || !box) return; const f = document.createElement('div'); f.className = 'flash'; box.append(f); setTimeout(() => f.remove(), 700); sfx.shutter?.() ?? sfx.pop();
    try {
      const R = c.renderer, d = R.domElement, k = d.width / innerWidth, h = min(innerHeight, innerWidth / .75), w = h * .75, a = [.16, -.2, 0][pics.length % 3], D = W.hand === 'ballon' || W.hand === 'umb' ? 7.2 : 6.1, cy = hero.y + (D > 7 ? 1.55 : 1.3); pc.position.set(hero.x + sin(a) * D, cy + .15, hero.z + cos(a) * D); pc.lookAt(hero.x, cy, hero.z); pc.updateMatrixWorld(); const hc = hero.m?.m.userData.coat; hero.m?.g.updateMatrixWorld(true); if (hc?.spin) hc.snap(pc); const pl = c.look?.pool?.o; if (pl) pl.visible = false; R.setViewport(0, 0, w, h); R.render(c.scene, pc); if (pl) pl.visible = true; const cv = document.createElement('canvas'); cv.width = 420; cv.height = 560; cv.getContext('2d').drawImage(d, 0, d.height - h * k, w * k, h * k, 0, 0, 420, 560); R.setViewport(0, 0, innerWidth, innerHeight); const j = cv.toDataURL('image/jpeg', .84); if (last) pics[2] = j; else pics.push(j);
    } catch { /* 사진기가 없는 기기 */ }
  }

  /* ---------- 심사 ---------- */
  function judge() {
    ui.poses.hidden = ui.cards.hidden = true; ui.poses.classList.remove('six'); document.body.classList.add('fjury'); Q.jt = 0; api.jury = true; hint(tr('두근두근, 심사위원의 마음은?'), 2.4);
    jury.forEach((a, i) => after(1.5 + i * 1.25, () => { if (!show) return; const ok = Q.ok[i]; say(a, tr(ok ? pick(LOVE) : pick(ALMOST)), 5); jump(a); if (ok) { sfx.friend(3 + i * 2); burst(a.x, 2.4, a.z, 16, 'heart', ['#ff6f91', '#ffb3c6', '#ff4f82'], 3.6, .2); } else sfx.pop(); })); after(6, () => { if (st === 'walk') result(); });
  }
  function result() {
    const all = Q.ok.every(Boolean), r = rate(), stars = 1 + (all ? 1 : 0) + (r >= .8 ? 1 : 0), hearts = Q.ok.reduce((a, b) => a + b, 0), had = M().r[Q.th] || 0; Q.stars = stars; Q.pay = 4 + hearts * 2 + round(r * 6) + (had ? 0 : 5); M().n++; M().r[Q.th] = max(had, stars); c.addStars(Q.pay); c.did('walk'); save(); sfx.win(); Q.lent = SLOTS.concat('hair').filter(s => W[s] && W[s] !== 'none' && !c.owned(s, W[s])).map(s => [s, W[s]]); const L = pics.filter(Boolean);
    if (!L.length) return done(null); modal(`<h2>${tr('어떤 사진을 표지로 할까요?')}</h2><div class="fpicks">${L.map((j, i) => `<button data-k="${i}"><img alt="" src="${j}"></button>`).join('')}</div>`, k => { const q = { j: L[+k], s: stars, n: M().n, d: Date.now(), a: Q.J.filter((_, i) => Q.ok[i]) }; album()[Q.th] = q; keepAlb(); done(q); });
  }
  const off = (s, id) => max(1, round(c.cost(s, id) * .8));
  async function done(q, note = '') {
    const src = q ? (await cover(Q.th, q)).toDataURL('image/jpeg', .86) : ''; if (!live || !Q) return; const lent = Q.lent.filter(([s, id]) => !c.owned(s, id)).slice(0, 3);
    modal(`<h2>${tr(['', '멋진 무대였어요!', '정말 잘했어요!', '오늘의 스타예요!'][Q.stars])}</h2><div class="fres">${src ? `<img class="fcover" alt="" src="${src}">` : ''}<div class="fcol"><div class="tri">${[1, 2, 3].map(i => icon('star', i <= Q.stars ? 'on' : '')).join('')}</div><div class="fgoal"><span class="${Q.ok.every(Boolean) ? 'on' : ''}">${icon('heart', 'heart')}${tr('심사위원의 마음 {0}/3', Q.ok.reduce((a, b) => a + b, 0))}</span><span class="${rate() >= .8 ? 'on' : ''}">${icon('note')}${tr('박수 {0}점', round(rate() * 100))}</span></div><div class="big">${icon('star', 'star')}${Q.pay}</div></div>${lent.length ? `<div class="flend"><p class="flent">${tr('빌려 입은 것이 마음에 들어요? 오늘만 20% 싸요!')}</p><div class="fbuy">${lent.map(([s, id]) => `<button class="item" data-k="b:${s}:${id}">${c.pic(s, id)}<span>${tr(c.slotOf(s, id)[1])}</span><small><s>${c.cost(s, id)}</s>${icon('star', 'star')}${off(s, id)}</small></button>`).join('')}</div></div>` : ''}</div>${note ? `<p class="note">${note}</p>` : ''}<div class="row"><button class="btn soft" data-k="ok">${tr('옷방으로')}</button>${src ? `<button class="btn send" data-k="send">${icon('share')}${tr('표지 보내기')}</button>` : ''}</div>`, k => {
      if (k === 'send') return send(Q.th, q).then(n => done(q, n)); if (k[0] === 'b') { const [, s, id] = k.split(':'), p = off(s, id); if (c.pay(p)) { S.own[s + ':' + id] = 1; save(); sfx.cheer(); done(q, tr('내 것이 되었어요! 옷장에서 입을 수 있어요.')); } else done(q, tr('별이 {0}개 더 필요해요.', p - S.stars)); return; } home();
    }); c.lazy($('modal'));
  }
  function home() { c.flash(() => { if (!live) return; endShow(); api.jury = false; room.g.visible = true; if (cat) cat.m.visible = true; Q = null; sg = null; later = []; lobby(); hero.cheer = 1.2; frames(); c.snapCam(); after(.7, prize); }); }
  function prize() { const k = WALKPRIZE().find(([k, n]) => (M().n || 0) >= n && !S.gift[DECOS[k][3]]); if (!k || quiet()) return; c.prize(k[0]); save(); sfx.win(); burst(0, 2.4, 0, 26, 'star', undefined, 5); modal(`<h2>${tr('선물이에요!')}</h2><img alt="" src="${thumb('d', k[0])}"><p>${tr('「{0}」 선물을 받았어요!', tr(DECOS[k[0]][0]))}<br>${tr('마을 꾸미기 상자에 넣어 두었어요.')}</p><button class="btn wide" data-k="ok">${tr('좋아요')}</button>`, () => { }); }

  /* ---------- 잡지 ---------- */
  async function cover(k, q, s = 1) {
    const im = new Image(); im.src = q.j; await im.decode(); try { await document.fonts.ready; } catch { /* 글꼴 없이 */ } const w = 600 * s, h = 800 * s, cv = document.createElement('canvas'), g = cv.getContext('2d'), F = getComputedStyle(document.body).fontFamily, [c1, c2] = SCENE[k].lit; cv.width = w; cv.height = h; g.scale(s, s); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 600, 800); g.drawImage(im, 16, 16, 568, 768);
    const L = g.createLinearGradient(0, 0, 0, 190); L.addColorStop(0, '#3a1f4ab0'); L.addColorStop(1, '#3a1f4a00'); g.fillStyle = L; g.fillRect(16, 16, 568, 174); const fit = (t, z, m) => { do g.font = `${z}px ${F}`; while (g.measureText(t).width > m && (z -= 2) > 12); return z; }, text = (t, x, y, z, m, col, ed, lw, al = 'center') => { fit(t, z, m); g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (ed) { g.strokeStyle = ed; g.lineWidth = lw; g.strokeText(t, x, y); } g.fillStyle = col; g.fillText(t, x, y); };
    text(tr('숲속 패션'), 300, 82, 96, 520, '#ffffff', '#ff5f8f', 17); text(tr('제{0}호', q.n), 40, 146, 27, 150, '#ffffff', '#3a1f4a88', 6, 'left'); const D = new Date(q.d); text(`${D.getFullYear()}.${D.getMonth() + 1}.${D.getDate()}`, 560, 146, 27, 180, '#ffffff', '#3a1f4a88', 6, 'right');
    g.save(); g.translate(300, 686); g.rotate(-.025); const z = fit(tr(THEMES[k][0]), 50, 430), tw = g.measureText(tr(THEMES[k][0])).width + 76; g.fillStyle = '#ff5f8f'; g.beginPath(); g.moveTo(-tw / 2 - 34, -22); g.lineTo(-tw / 2 + 8, -22); g.lineTo(-tw / 2 + 8, 44); g.lineTo(-tw / 2 - 34, 44); g.lineTo(-tw / 2 - 16, 11); g.fill(); g.beginPath(); g.moveTo(tw / 2 + 34, -22); g.lineTo(tw / 2 - 8, -22); g.lineTo(tw / 2 - 8, 44); g.lineTo(tw / 2 + 34, 44); g.lineTo(tw / 2 + 16, 11); g.fill(); g.fillStyle = '#ff86aa'; g.beginPath(); g.roundRect(-tw / 2, -37, tw, 72, 18); g.fill(); text(tr(THEMES[k][0]), 0, 1, z, 430, '#ffffff'); g.restore();
    const star = (x, y, r, col) => { g.fillStyle = col; g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, u = i % 2 ? r * .5 : r; g.lineTo(x + cos(a) * u, y + sin(a) * u); } g.closePath(); g.stroke(); g.fill(); }; for (let i = 0; i < 3; i++) star(246 + i * 54, 750, 21, i < q.s ? '#ffc22e' : '#d9cfe0'); for (const [x, y, r, col] of [[52, 210, 15, c1], [84, 252, 9, c2], [548, 214, 12, c2], [522, 256, 17, c1]]) star(x, y, r, col);
    g.strokeStyle = '#ffffff'; g.lineWidth = 16; g.strokeRect(8, 8, 584, 784); return cv;
  }
  async function send(k, q) {
    const cv = await cover(k, q, 1.8), blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .9)), f = new File([blob], 'forest-fashion.jpg', { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f], title: tr('숲속 마을 구조대'), text: tr('내가 표지에 나온 잡지야!') }); return ''; } catch (e) { if (e.name === 'AbortError') return ''; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); return tr('사진을 내려받았어요! 친구에게 보내 보세요.');
  }
  async function book(note = '') {
    const A = album(), all = Object.keys(THEMES), n = all.filter(k => A[k]).length, src = {}; for (const k of all) if (A[k]) try { src[k] = (await cover(k, A[k], .5)).toDataURL('image/jpeg', .84); } catch { delete A[k]; } if (!live) return; const nx = WALKPRIZE().find(q => !S.gift[DECOS[q[0]][3]] && q[1] > M().n);
    modal(`<h2>${tr('내 잡지 {0}/{1}', n, all.length)}</h2>${nx ? `<div class="rank mrank"><img alt="" src="${thumb('d', nx[0])}"><b>${tr(DECOS[nx[0]][0])}</b><div class="bar"><i style="width:${M().n / nx[1] * 100}%"></i><span>${tr('패션쇼 {0}/{1}', M().n, nx[1])}</span></div></div>` : ''}<div class="fbook">${all.map(k => src[k] ? `<button data-k="${k}"><img alt="${tr(THEMES[k][0])}" src="${src[k]}"></button>` : `<div class="no"><img alt="" src="${thumb('d', THEMES[k][3])}"><span>${tr(THEMES[k][0])}</span></div>`).join('')}</div><button class="btn wide" data-k="ok">${tr('좋아요')}</button>`, k => { if (k !== 'ok') page1(k); });
  }
  async function page1(k, note = '') { const q = album()[k], s = (await cover(k, q)).toDataURL('image/jpeg', .88); if (!live) return; modal(`<img class="fcover big1" alt="" src="${s}">${note ? `<p class="note">${note}</p>` : ''}<div class="row"><button class="btn soft" data-k="ok">${tr('돌아가기')}</button><button class="btn send" data-k="send">${icon('share')}${tr('표지 보내기')}</button></div>`, b => b === 'send' ? send(k, q).then(n => page1(k, n)) : book()); }

  /* ---------- 한 걸음 ---------- */
  function step(dt, T1) {
    T = T1; box.hidden = c.sheet() !== null; for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) < 0) { const f = later[i].f; later.splice(i, 1); f(); if (!live) return; }
    if (wowT > 0 && (wowT -= dt) <= 0) ui.wow.hidden = true; if (pz && (pz.t += dt) > pz.sec) { pz = null; hero.y = show ? RUN.y : .3; } api.arms = !!pz;
    if (room.g.visible) { if (spin.on < 0 && (spin.t -= dt) < 0) { spin.a = Math.atan2(sin(spin.a), cos(spin.a)); spin.a *= 1 - min(1, dt * 4); } hero.a = spin.a + (spin.t > 0 || spin.on >= 0 ? 0 : sin(T * .7) * .22); glow(room.b1, (k, i) => k.setHSL(.12, 1, sin(T * 3 - i * .7) > 0 ? .86 : .7)); glow(room.b2, (k, i) => k.setHSL((i / 28 + T * .06) % 1, .9, .78)); if (cat) { turn(cat, st === 'dress' ? -.55 : -.7, dt * 4); drawPal(cat, dt); } hero.sp = 0; return; }
    if (show) stage(dt);
  }
  function stage(dt) {
    const stop = quiet(); if (!stop) bt += dt * BPM * (1 + Q.L * .05) / 60; { const b = beatOf('runway'); if (b != null && !stop) { let e = b - bt; e -= round(e); bt += clamp(e, -.4, .4) * min(1, dt * 2.5); } } const u = bt - sg.at, B = bt - floor(bt), kick = max(0, 1 - B * 2.4);
    if (sg.k === 'open') { open = clamp((u - 1.6) / 3, 0, 1); hero.sp *= .8; if (u > sg.b) next(); }
    else if (sg.k === 'walk') { const f = clamp(u / sg.b, 0, 1), z = mix(sg.z0, sg.to, f), v = (z - hero.z) / max(dt, .001); hero.z = z; hero.sp += (clamp(v, 0, 3.4) * .95 - hero.sp) * min(1, dt * 9); if (!pz) { const k = Math.atan2(sin(hero.a), cos(hero.a)); hero.a = k * (1 - min(1, dt * 8)); } if (sg.ev && u > sg.b - 1.2 && Q.ev && !Q.ev.done) endEv(); if (f >= 1) next(); }
    else { hero.sp *= 1 - min(1, dt * 10); if (!pz) { const k = Math.atan2(sin(hero.a), cos(hero.a)); hero.a = k * (1 - min(1, dt * 8)); } }
    if (sg.k === 'pose') { const h = hit(0); if (sg.hide && !sg.shut && u > sg.n + 2.2) { sg.shut = 1; cards(); sfx.rustle?.(); } const now = floor(u - 1); if (now >= 0 && now < sg.n && sg.beep !== now && bt < h - 1) { sg.beep = now; const e = ui.cards.children[now]; e?.classList.remove('hey'); void e?.offsetWidth; e?.classList.add('hey'); } if (sg.i < sg.n) { const d = bt - hit(sg.i), e = ui.cards.children[sg.i]?.firstChild; if (e) { const r = clamp(-d / 2, 0, 1); e.style.transform = `scale(${1 + r * .72})`; e.style.opacity = d < -2 ? 0 : .95; } for (const b of ui.poses.children) b.classList.toggle('hot', Q.L === 0 && d > -1.4 && b.dataset.p === sg.L[sg.i]); if (d > .98) judgeCard(null, d); } }
    else if (sg.k === 'free' && u > sg.b) { if (!pressed) press(pick(PK)); else next(); }
    if (pz?.k === 'jump') hero.y = RUN.y + abs(sin(clamp(pz.t / .5, 0, pz.sec > 2 ? 4 : 1) * PI)) * .55; if (pz?.k === 'spin') { const f = clamp(pz.t / .72, 0, 1); hero.a = pz.a0 + (1 - (1 - f) ** 2) * PI * 2; if (f >= 1) hero.a = 0; }
    const o = 1 - (1 - open) ** 3; show.cur.forEach(m => { m.scale.x = mix(.978, .2, o); m.rotation.z = 0; }); glow(show.b1, (k, i) => k.setHSL((i * .03 - bt * .1 + 9) % 1, .95, .66 + .2 * kick)); glow(show.b2, (k, i) => k.setHSL(.12, 1, (i + floor(bt * 2)) % 2 ? .88 : .66));
    show.cones.forEach((m, i) => { const a = Math.atan2(hero.x - m.position.x, 8), b = Math.atan2(hero.z - m.position.z, 8.4), w = sin(bt * PI / 4 + i * 1.7) * .1; m.rotation.set(-b * .9 + w, 0, a * .92 + w * .6); m.material.uniforms.a.value = .26 + kick * .14; }); show.pool.position.x = hero.x; show.pool.position.z = hero.z; show.pool.material.opacity = .3 + kick * .2;
    for (const h of show.flash) if (h.userData.t) { h.userData.t -= dt; if (h.userData.t <= 0 && !h.visible) { const [x, z] = pick(SEATS); h.position.set(x, 1.5, z); h.visible = true; h.userData.t = .13; h.material.opacity = 1; } else if (h.visible && h.userData.t <= 0) { h.visible = false; h.userData.t = 0; } }
    const m4 = stage.m ??= new THREE.Matrix4(), e4 = stage.e ??= new THREE.Euler(), q4 = stage.q ??= new THREE.Quaternion(), p4 = stage.p ??= new THREE.Vector3(), s4 = stage.s ??= new THREE.Vector3(), up = SCENE[Q.th].fall[0] === 'ball'; rl.forEach((p, i) => { p.y += (up ? 1 : -1) * p.v * dt * (SCENE[Q.th].fall[0] === 'drop' ? 5 : 1); if (p.y < .4) p.y += 8.4; while (p.z > hero.z + 1.2) p.z -= 12; while (p.z < hero.z - 10.8) p.z += 12; if (p.y > 8.8) p.y -= 8.4; e4.set(up ? 0 : T * p.v + p.a, T * p.v * 1.3, 0); m4.compose(p4.set(p.x + sin(T * p.v + p.a) * .4, p.y, p.z), q4.setFromEuler(e4), s4.setScalar(p.s)); rain.setMatrixAt(i, m4); }); rain.instanceMatrix.needsUpdate = true;
    for (const a of fans) { const near = hypot(a.x - c.cam.position.x, a.z - c.cam.position.z) < 5.4; a.m.visible = !near; if (near) { a.tag.hidden = true; continue; } if (a.go && (a.wait -= dt) < 0) { a.go = 0; jump(a); a.vh = rnd(2.4, 3.6); } const to = Math.atan2(hero.x - a.x, hero.z - a.z); turn(a, to, dt * 3); a.tilt = sin(bt * PI + a.x) * .05; drawPal(a, dt); } jury.forEach((a, i) => { turn(a, sg.k !== 'jury' ? Math.atan2(hero.x - a.x, hero.z - a.z) : JURY[2], dt * 3); drawPal(a, dt, i === 1 ? 2.3 : 1.75); }); if (sg.k === 'jury') apart(jury.map(a => a.tag)); if (sg.k === 'jury') for (const a of fans) if (a.x > 0) { a.m.visible = false; a.tag.hidden = true; }
  }
  // 자세는 뼈대가 잡은 걸음 위에 얹는다
  const PO = {
    wave: t => ({ armR: [0, 0, -2.5 + sin(t * 12) * .3], foreR: [0, 0, -.25 + sin(t * 12) * .2], armL: [0, 0, .5], foreL: [-.6, 0, -1.1], head: [0, 0, -.16], body: [0, 0, .05] }), heart: t => ({ armL: [-1 + sin(t * 9) * .05, 0, -.5], armR: [-1 + sin(t * 9) * .05, 0, .5], foreL: [-.9, 0, -.75], foreR: [-.9, 0, .75], body: [0, 0, sin(t * 6) * .07], head: [0, 0, sin(t * 6) * .1] }),
    spin: () => ({ armL: [0, 0, 1.35], armR: [0, 0, -1.35], foreL: [0, 0, .2], foreR: [0, 0, -.2], legR: [.5, 0, 0], footR: [.5, 0, 0] }), jump: t => ({ armL: [-.3, 0, 1.9], armR: [-.3, 0, -1.9], foreL: [0, 0, .35], foreR: [0, 0, -.35], legL: [-.25, 0, .34], legR: [-.25, 0, -.34], footL: [.6, 0, 0], footR: [.6, 0, 0], head: [-.12, 0, 0] }),
    cheek: t => ({ armL: [-1.75, 0, -.5], armR: [-1.75, 0, .5], foreL: [-1.55, 0, -.1], foreR: [-1.55, 0, .1], head: [.02, 0, sin(t * 5) * .14], body: [.03, 0, sin(t * 5) * .04] }), point: t => ({ armR: [-.12, 0, -1.74], foreR: [0, 0, .06], armL: [0, 0, .85], foreL: [-.3, 0, -1.7], body: [0, 0, .11], chest: [0, -.18, 0], head: [-.08, 0, -.12], legL: [0, 0, .16], legR: [-.1, 0, -.06] }),
  };
  function poseMe(m) {
    const b = m.b; if (show && !pz && hero.sp > .5) { const p = m.s.ph || 0, k = min(1, hero.sp / 1.6); b.body.rotation.z += sin(p) * .055 * k; b.chest.rotation.y += sin(p) * .1 * k; b.head.rotation.z -= sin(p) * .05 * k; } if (!pz) return; const q = PO[pz.k](pz.t), w = min(1, pz.t * 7, (pz.sec - pz.t) * 7), s = w * w * (3 - 2 * w); for (const n in q) { const r = b[n].rotation, [x, y, z] = q[n]; r.set(mix(r.x, x, s), mix(r.y, y, s), mix(r.z, z, s)); }
  }
  // 화면에서 비어 있는 자리에 주인공이 꽉 차 보이게 한다
  function measure() { dirty = false; const w = innerWidth, h = innerHeight, tall = w < h, tr1 = ui.tray.hidden ? null : ui.tray.getBoundingClientRect(), hd = ui.head.hidden ? null : ui.head.getBoundingClientRect(), po = ui.poses.hidden ? null : ui.poses.getBoundingClientRect(), cd = ui.cards.hidden ? null : ui.cards.getBoundingClientRect(); free = st === 'dress' && tr1 ? tall ? [0, w, hd.bottom + 4, tr1.top - 6] : [0, tr1.left, hd.bottom + 2, h - 6] : po && po.left > w * .5 ? [0, po.left, cd ? cd.bottom : 50, h - 10] : [0, w, cd ? cd.bottom : 60, po ? po.top : h - 8]; box.style.setProperty('--ft', (cd || hd)?.bottom + 8 + 'px'); }
  function view(l, e, tall, asp) {
    if (!box) return; if (dirty || free[4] !== innerWidth + innerHeight * 9999) { measure(); free[4] = innerWidth + innerHeight * 9999; } const h = innerHeight, w = innerWidth;
    if (st === 'lobby') { const d = tall ? clamp(2.62 / (T17 * asp), 12, 21) : clamp(3.55 / T17, 9, 13), y = tall ? 3 : 2.6; l.set(0, y, 0); e.set(0, y + d * .08, d); return; }
    if (st === 'dress') { const [x0, x1, y0, y1] = free, big = (W?.hand === 'ballon' ? 2.9 : W?.hat === 'wizard' || W?.hand === 'umb' ? 2.75 : W?.hat === 'bunny' || W?.hat === 'crown' ? 2.6 : 2.42), ph = max(90, y1 - y0), d = clamp(h * big / (ph * 2 * T17), 5.4, 26), px = 2 * d * T17 / h, cy = .2 + big / 2, x = ((w / 2) - (x0 + x1) / 2) * px, y = cy - (h / 2 - (y0 + y1) / 2) * px; l.set(x, y, 0); e.set(x, y + .25, d); return; }
    const k = sg?.k; if (k === 'jury') { const [x, z, a] = JURY, d = tall ? clamp(2.15 / (T17 * asp), 9, 15) : 8, el = .16, y = tall ? 2 : 1.75; l.set(x, y, z); e.set(x + sin(a) * cos(el) * d, y + sin(el) * d, z + cos(a) * cos(el) * d); return; }
    if (k === 'open') { const d = tall ? 11.5 : 12.5; l.set(0, 2.9, RUN.back); e.set(0, 2.5, RUN.back + d + 3); return; } const po = k === 'pose' || k === 'free', [x0, x1, y0, y1] = free, want = po ? .66 : .46, to = po ? [.2, -.2, 0][RUN.stops.indexOf(sg.z)] ?? 0 : 0; orb += (to - orb) * .05; const d = clamp(h * 2.2 / (max(120, y1 - y0) * want * 2 * T17), 6, 17), px = 2 * d * T17 / h, y = hero.y + 1.05 - (h / 2 - (y0 + y1) / 2) * px; { const s = (w / 2 - (x0 + x1) / 2) * px, up = po ? .35 : tall ? .6 : 1.7; l.set(hero.x + s * cos(orb), y, hero.z - s * sin(orb)); e.set(l.x + sin(orb) * d, max(.7, y + up), l.z + cos(orb) * d); }
  }
  function down1(e) { if (st === 'walk' || !live) return false; spin.on = e.pointerId; spin.px = e.clientX; spin.m = 0; api.grab = { id: e.pointerId }; return true; }
  function move1(e) { if (spin.on !== e.pointerId) return; const d = e.clientX - spin.px; spin.px = e.clientX; spin.a += d * .013; spin.m += abs(d); spin.t = 3; }
  function up1(e, ok) { api.grab = null; if (spin.on < 0) return; spin.on = -1; if (ok && spin.m < 10 && !quiet()) tap(e); }
  const ray = new THREE.Raycaster();
  function tap(e) { if (!live || !room?.g.visible || quiet()) return; ray.ray.copy(c.ray(e)); const p = cat && project(cat.x, .9, cat.z); if (p && hypot(p[0] - e.clientX, p[1] - e.clientY) < 52) { jump(cat); sfx.friend(2); return say(cat, tr(pick(CATSAY.slice(1))), 3); } const f = ray.intersectObjects(room.g.children.filter(o => o.userData.cover), false)[0]; if (f && st === 'lobby') { sfx.pop(); return page1(f.object.userData.cover); } const q = project(0, 1.4, 0); if (hypot(q[0] - e.clientX, (q[1] - e.clientY) * .6) < 80) { pose(pick(PK.filter(k => k !== 'jump')), 1.3); sfx.friend(3); burst(0, 2, .2, 8, 'heart', undefined, 2.6, .14); } }
  const api = { start, leave, step, pose: poseMe, view, tap, down1, move1, up1, grab: null, arms: false, jury: false, get live() { return live; }, opened() { if (box) box.hidden = true; }, closed() { if (box) box.hidden = false; }, hide() { }, dDown() { }, dMove() { }, dUp() { }, stirDown() { }, stirMove() { }, stirUp() { }, begin, toStage, press, act: pose, wearIt, setColor(i) { W.outfitColor = i; dressed(); }, cover, album, get st() { return st; }, get Q() { return Q; }, get W() { return W; }, get sg() { return sg; }, get beat() { return bt; }, hit, get pics() { return pics; }, get show() { return show; }, PO, get room() { return room; } };
  return api;
}
