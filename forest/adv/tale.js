// 이야기 장면: 친구들이 나와 말을 주고받고, 고르는 말에 따라 뒷이야기가 달라진다. 장마다 앞(a)과 뒤(b) 두 장면이 있고 그 사이에 모험을 한다.
import { THREE, Clay, SHAPES, MAT, mesh, rnd, pick, clamp, mix, RAIN, many, solid, decoMesh, TREES, tr } from './kit.js';
import { houseGeo } from '../models.js';
import { lang } from '../lang.js';
import { CHAPTERS, pipMesh, pieceGeo, wearPin, halo } from '../tale.js';
import { whaleMesh } from './whale.js';

/* ---------- 이야기 ---------- */
// ['누가', '말', '몸짓'] | { ask, key, opts: [[고르는 말, 값, 이어지는 줄]] } | { act, wait } | 함수(그때까지 고른 것에 따라 줄을 만든다)
const gain = from => ({ act: s => s.gain(from), wait: 2.5 });
const STORY = {
  '1a': p => ({ set: 'night', cast: [['rabbit', 1.25, .5, -.7], ['pip', 0, .1]], hide: ['pip'], run: [
    { act: s => s.meteor(), wait: 2.7 },
    ['rabbit', '방금 봤어? 하늘에서 뭐가 떨어졌어!', 'jump'],
    { act: s => s.show('pip'), wait: .7 },
    ['rabbit', '저기 반짝이는 건 뭐지? 감자인가?'],
    ['pip', '감자 아니야! 나는 별이야. 이름은 콩이!', 'jump'],
    ['rabbit', '별은 뾰족뾰족하잖아. 넌 동글동글한데?'],
    ['pip', '떨어질 때 빛 조각 다섯 개가 다 날아갔어. 팔도 다리도 없어졌어…', 'cry'],
    ['pip', '으으, 땅은 춥구나. 덜덜덜.', 'shake'],
    { ask: '콩이에게 무엇을 줄까요?', key: 'wear', opts: [['목도리', 'scarf', [{ act: s => s.wear('scarf'), wait: .9 }, ['pip', '와, 따뜻해! 나 이거 평생 하고 다닐래!', 'heart']]], ['털모자', 'hat', [{ act: s => s.wear('hat'), wait: .9 }, ['pip', '폭신폭신해! 나 지금 멋있지?', 'heart']]]] },
    ['rabbit', '어? 밤숲에서 뭐가 반짝거려! 빛 조각인가 봐!', 'jump'],
    ['pip', '나도 데려가 줘. 데굴데굴 굴러가면 어지럽거든.', 'spin'],
  ] }),
  '1b': p => ({ set: 'night', cast: [['rabbit', 1.25, .5, -.7], ['pip', 0, .3]], run: [
    ['rabbit', '찾았다! 덤불 속에 숨어 있었어!', 'jump'], gain('rabbit'),
    ['pip', '앗, 간질간질… 팔이다! 내 오른팔!', 'wave'],
    ['pip', '안녕? 안녕? 안녕? 나 이제 인사할 수 있어!', 'wave'],
    ['rabbit', '알았어, 알았어. 벌써 열 번째야.', 'laugh'],
    ['pip', '다음 조각은 저 위 구름에서 느껴져. 그런데… 누가 코를 고는데?'],
  ] }),
  '2a': p => ({ set: 'cloud', cast: [['sheep', .95, -.2, -.35, 'sleep'], ['pip', -.35, .7]], run: [
    ['sheep', '음냐… 폭신폭신… 드르렁…'],
    ['pip', '저 양이 내 빛 조각을 베고 자고 있어!', 'jump'],
    { ask: '양을 어떻게 깨울까요?', key: 'wake', opts: [['간지럼 태우기', 'tickle', [{ act: s => s.wake('sheep'), wait: .5 }, ['sheep', '푸하하! 누구야? 배꼽 빠지겠네!', 'laugh']]], ['“딸기 케이크!” 하고 속삭이기', 'cake', [{ act: s => s.wake('sheep'), wait: .5 }, ['sheep', '딸기 케이크? 어디? 어디 있어?', 'jump']]]] },
    ['sheep', '이 빛이 네 거야? 미안. 깜깜하면 잠이 안 와서 주웠어.'],
    { act: s => s.lose(), wait: 1.6 },
    ['sheep', '앗! 하품하다가 저 위로 날려 버렸다!', 'jump'],
    ['pip', '구름 계단을 올라가자! 나는 팔이 하나니까 꼭 붙잡아 줘.', 'wave'],
  ] }),
  '2b': p => ({ set: 'cloud', cast: [['sheep', 1.05, -.1, -.5], ['pip', -.3, .6]], run: [
    gain(), ['pip', '이번엔 왼팔이다! 짝짝짝! 나한테 박수!', 'clap'],
    ['sheep', '잘됐다! 그런데 난 이제 어떻게 자지…? 깜깜한 건 무서운데.'],
    { ask: '양에게 무엇을 해 줄까요?', key: 'lamp', opts: [['자장가 불러 주기', 'song', [{ act: s => s.lull(), wait: 2 }, ['sheep', '좋은 노래다… 나도 외워 둘래. 드르렁…', 'heart']]], ['반딧불이 등 만들어 주기', 'lamp', [{ act: s => s.lamp(), wait: 1.4 }, ['sheep', '우아, 별보다 예뻐! 앗, 미안해 콩이야.', 'heart']]]] },
    ['pip', '쉿! 아래에서 부릉부릉 소리가 나!', 'jump'],
  ] }),
  '3a': p => ({ set: 'race', cast: [['squirrel', 1.05, .1, -.45], ['pip', -.35, .8]], run: [
    ['squirrel', '오늘의 우승컵은 이거야! 번쩍번쩍 특별한 우승컵!', 'jump'],
    ['pip', '저건 우승컵이 아니라 내 다리야!', 'jump'],
    ['squirrel', '다리라고? 하하하! 다리로 만든 우승컵은 처음 봐.', 'laugh'],
    { ask: '다람쥐에게 뭐라고 할까요?', key: 'dare', opts: [['“콩이한테 꼭 필요한 거야.”', 'ask', [['squirrel', '흠… 그럼 이렇게 하자. 경주를 같이 해 주면 줄게!']]], ['“그럼 경주로 정하자!”', 'race', [['squirrel', '좋아! 그 말을 기다렸어! 부릉부릉!', 'jump']]]] },
    ['pip', '나는 이제 손이 두 개니까 응원도 두 배로 할게!', 'clap'],
  ] }),
  '3b': p => ({ set: 'race', cast: [['squirrel', 1.05, .1, -.45], ['pip', -.35, .8]], run: [
    ['squirrel', '헉헉, 정말 재미있었어! 약속대로 이건 네 거야.', 'jump'], gain('cup'),
    ['pip', '다리다! 하나뿐이지만 깡충깡충!', 'hops'],
    ['squirrel', '우아, 한 발로 나보다 높이 뛰잖아?', 'laugh'],
    { ask: '다람쥐와 무엇을 할까요?', key: 'pal', opts: [['같이 모험 떠나기', 'squirrel', [['squirrel', '정말? 나도 갈래! 도토리 싸 올게!', 'heart']]], ['다음에 또 경주하기', 'later', [['squirrel', '약속이야! 그때는 절대 안 져!', 'jump']]]] },
    ['pip', '다음 빛은 저 시계탑에 있어. 그런데 왜 문이 자물쇠투성이지?'],
  ] }),
  '4a': p => ({ set: 'tower', cast: [['hedgehog', .95, .3, -.45], ['pip', -.4, .8]], run: [
    ['hedgehog', '어서 와! 반짝이는 조각을 주워서 안전하게 잠가 놨어.'],
    ['pip', '고마워! 그럼 얼른 열어 줘!', 'hops'],
    ['hedgehog', '그게 말이야… 자물쇠를 너무 많이 채웠더니 여는 법을 잊어버렸어.', 'shake'],
    ['pip', '…몇 개나 채웠는데?'],
    ['hedgehog', '음, 다섯 개까지는 셌어.'],
    { ask: '고슴도치에게 뭐라고 할까요?', key: 'lock', opts: [['“괜찮아, 우리가 풀어 볼게!”', 'kind', [['hedgehog', '정말? 너희는 최고야! 단서는 방 안에 다 있을 거야.', 'heart']]], ['“다음엔 하나만 채우자.”', 'joke', [['hedgehog', '맞아. 사실 열쇠도 방 안에 두고 잠갔거든. 헤헤.', 'laugh']]]] },
  ] }),
  '4b': p => ({ set: 'tower', cast: [['hedgehog', .95, .3, -.45], ['pip', -.4, .8]], run: [
    ['hedgehog', '열렸다! 너희는 천재야!', 'jump'], gain('door'),
    ['pip', '두 다리다! 걷는다! 뛴다! 춤춘다!', 'spin'],
    ['hedgehog', '축하해! 선물로 자물쇠 하나 줄까?'],
    ['pip', '…마음만 받을게.', 'shake'],
    ['pip', '이제 하나 남았어. 그런데 마지막 빛이… 울고 있어.'],
  ] }),
  '5a': p => ({ set: 'dusk', cast: [['rumble', 1, -.3, -.4], ['pip', -.75, .8], ['rabbit', -1.7, .2, .8]], run: [
    ['rumble', '훌쩍… 오지 마! 가까이 오면 우르릉할 거야!', 'thunder'],
    ['pip', '저 아기 먹구름이 내 마지막 조각을 꼭 안고 있어.'],
    ['rabbit', '깜짝 놀라게 하면 비를 뿌리면서 도망갈 거야.'],
    { ask: '어떻게 다가갈까요?', key: 'near', opts: [['살금살금 다가가기', 'soft', [['pip', '좋아. 구름이 돌아보면 꼼짝하지 말자.']]], ['“얘!” 하고 크게 부르기', 'loud', [['rumble', '으앙! 깜짝이야!', 'thunder'], ['pip', '…역시 살금살금 가자.', 'shake']]]] },
  ] }),
  '5b': p => ({ set: 'dusk', cast: [['rumble', .85, .2, -.4], ['pip', -.6, .8], ['rabbit', -1.7, .2, .8]], run: [
    ['rumble', '엄마인 줄 알았는데… 아니네. 훌쩍.', 'cry'],
    ['rumble', '바람이 세게 불던 날 엄마를 놓쳤어. 깜깜한데 이 빛이 있어서 덜 무서웠어.', 'cry'],
    { ask: '아기 먹구름에게 뭐라고 할까요?', key: 'cloud', opts: [['“같이 엄마를 찾자!”', 'friend', [['rumble', '정말? 같이 가도 돼? 그럼 이 빛은 돌려줄게!', 'heart']]], ['“그 빛은 콩이 거야.”', 'cold', [['rumble', '…응. 미안해. 여기 있어.', 'cry'], ['pip', '저기… 너도 같이 갈래? 혼자는 무섭잖아.', 'wave'], ['rumble', '…정말 그래도 돼?']]]] },
    gain('rumble'), ['pip', '다섯 개! 나 이제 다시 뾰족한 별이야!', 'spin'],
    ['pip', '이제 하늘 집으로 가자! 그런데… 하늘에는 어떻게 올라가지?'],
    ['rabbit', '할머니가 그랬어. 다 같이 노래하면 하늘 고래가 온대!', 'jump'],
  ] }),
  '6a': p => ({ set: 'night', far: true, cast: [['rabbit', 1.1, .6, -.5], ['sheep', 1.9, -.5, -.5], ['squirrel', -1.75, -.5, .5], ['pip', -.05, .8], ['rumble', -1.15, .5, .4]], run: [
    ['rabbit', '다 모였지? 하나, 둘, 셋!', 'jump'],
    { act: s => s.choir(), wait: 2.2 },
    ...(p.lamp === 'lamp' ? [['sheep', '반딧불이 등을 흔들게! 고래야, 여기야!', 'jump']] : [['sheep', '자장가라면 내가 자신 있어! 음메에!', 'jump']]),
    { act: s => s.whale(), wait: 2.8 },
    ['whale', '누가 이렇게 예쁜 노래를 부르니?'],
    ['pip', '고래다! 진짜 하늘 고래야!', 'hops'],
    ['whale', '꼬마 별이 집에 가는구나. 내 등에 타렴. 그런데 하늘에 큰 폭풍이 왔단다.'],
    ['rumble', '저 폭풍… 우리 엄마 냄새가 나!', 'jump'],
    { ask: '준비됐나요?', key: 'pack', opts: [['출발!', 'go', [['pip', '꽉 잡아! 간다!', 'spin']]], ['간식 먼저 챙기기', 'snack', [['squirrel', p.pal === 'squirrel' ? '역시 뭘 아는구나! 도토리는 벌써 싸 왔지.' : '도토리 열 개면 되겠지? 경주하다 말고 달려왔어!', 'laugh']]]] },
  ] }),
  '6b': p => ({ set: 'sky', cast: [['pip', -.35, .7], ['rumble', .75, .55, -.4], ['mum', 3.1, -2.6, -.4], ['star', -2.7, -3.2, .4]], run: [
    ['mum', '우리 아기를 데려다줘서 고마워. 걱정돼서 그만 폭풍이 되어 버렸단다.'],
    ['rumble', '엄마, 얘네는 내 친구들이야!', 'jump'],
    ['star', '콩이야! 밤마다 너를 찾았단다.', 'heart'],
    ['pip', '엄마! 나 땅에서 친구를 엄청 많이 사귀었어!', 'hops'],
    ['pip', '그런데… 집에 가면 이제 너를 못 보는 거야?', 'cry'],
    { ask: '콩이에게 뭐라고 할까요?', key: 'end', opts: [
      ['“밤하늘에서 반짝여 줘!”', 'sky', [['pip', '좋아! 제일 크게 반짝일게. 그러면 그게 나야!', 'wave'], { act: s => s.fly(), wait: 2.6 }]],
      ['“우리 마을에서 같이 살자!”', 'stay', [['star', '그래, 엄마가 밤마다 지켜볼게. 잘 놀다 오렴.', 'heart'], ['pip', '야호! 내 침대는 창문 옆이야!', 'spin']]],
      ['“구름 타고 날마다 놀러 와!”', 'both', [['rumble', '내가 태워 줄게! 번개처럼 빨라!', 'jump'], { act: s => s.mount(), wait: 1.6 }, ['pip', '낮에는 마을에서, 밤에는 하늘에서! 최고다!', 'wave']], p.cloud === 'friend' ? '' : '먹구름의 마음을 열면 보여요'],
    ] },
  ] }),
};
const NAMES = { pip: '콩이', rumble: '아기 먹구름', whale: '하늘 고래', mum: '엄마 구름', star: '엄마 별' }, PITCH = { pip: 86, rabbit: 79, sheep: 70, squirrel: 82, hedgehog: 75, rumble: 77, whale: 50, mum: 58, star: 72 };

/* ---------- 곳 ---------- */
const NIGHT = { name: 'taleN', ground: '#7fae86', ground2: '#6f9f7c', path: '#cfc2a8', path2: '#b9aa90', edge: '#94876f', out: '#5f8a78', sky: '#56609f', high: '#2b2f6b', trees: ['cherry', 'green', 'maple'], props: ['rock', 'mushroom'], flowers: ['#c9b5ff', '#fff3b0', '#9fe0ff'], fall: '#ffe9a0', grass: '#5f9c70', wither: '#8a86a8', turf: { w: 32, d: 26, per: 130 }, light: { hemi: ['#dfe4ff', '#8f8ad0', 1.75], sun: ['#ffe6c0', 1.15], at: [-9, 20, 12] } };
const DUSK = { ...NIGHT, name: 'taleD', ground: '#a79bb8', ground2: '#978aab', path: '#d6c8d8', path2: '#c0afc6', edge: '#9c8aa6', out: '#8576a0', sky: '#b48fb6', high: '#5b4d86', trees: ['maple', 'cherry', 'pine'], grass: '#8a7da6', flowers: ['#e6c8ff', '#ffd0e4', '#ffffff'], light: { hemi: ['#ffe9f6', '#9d84c0', 1.7], sun: ['#ffcfa8', 1.5], at: [-14, 14, 9] } };
function land(c, P, open = false, R = 13) {      // open = 뒤쪽 하늘이 트인 풀밭
  c.look(P); const taken = [{ x: 0, z: 0, r: 4.2 }, { x: 0, z: 6, r: 5 }], keep = open ? [{ x: 0, z: -9, r: 7 }, { x: 0, z: -20, r: 10 }, { x: 0, z: -32, r: 13 }] : []; c.ground(P, [[-R, 1, 0, 2.4, R, .4]], [{ x: 0, z: .4, r: 2.6 }], R);
  c.plant(P, (x, z, r) => z < 2.5 && [...taken, ...keep].every(q => Math.hypot(q.x - x, q.z - z) > q.r + r), taken, R, [], { nt: 26, ring: 40, nf: 420 });
}
const dots = (c, n = 200) => { const p = []; for (let i = 0; i < n; i++) { const a = rnd(-1.7, 1.7), r = 118; p.push(Math.sin(a) * r, rnd(4, 95), -Math.cos(a) * r); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff6d8', size: 2.6, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false })); m.frustumCulled = false; m.renderOrder = -7; m.userData.own = true; c.g.add(m); return m; };
const cloudFloor = (c, col, low) => { const L = [[0, 0, 5.4], [4.6, -.6, 3.4], [-4.6, -.4, 3.5], [2.6, 2.4, 3], [-2.4, 2.6, 3], [2.8, -3.2, 3.2], [-3, -3, 3.3], [7.8, -1.5, 2.4], [-7.8, -1.2, 2.4]]; c.g.add(mesh(c.G3('taleF' + low, () => new Clay().add('disc', low, [0, -2.4, 0], [6, .2, 5]).build()))); const m = mesh(c.G3('taleC' + col + low, () => { const b = new Clay(); for (const [x, z, r] of L) b.add(new THREE.SphereGeometry(1, 28, 18), col, [x, -r * .36 + (r > 5 ? .02 : -.12), z], [r, r * .36, r * .86]).add('ball', low, [x, -r * .5 - .3, z], [r * .86, r * .34, r * .74]); return b.build(); })); m.castShadow = false; m.receiveShadow = true; c.g.add(m); };
const drift = (c, n, col) => { const l = []; for (let i = 0; i < n; i++) { const a = rnd(6.28), r = rnd(14, 60); l.push({ x: Math.cos(a) * r, y: rnd(-9, -3), z: Math.sin(a) * r - 10, s: rnd(2, 6) }); } many(c, c.G3('driftT', () => new Clay().add('ball', '#ffffff', [0, 0, 0], [1, .5, 1]).add('ball', '#ffffff', [.85, -.08, .2], [.62, .36, .6]).add('ball', '#ffffff', [-.8, -.1, -.1], [.66, .34, .66]).build()), new THREE.MeshLambertMaterial({ vertexColors: true, color: col }), l, false).frustumCulled = false; };
const SETS = {
  night(c, s) { land(c, NIGHT, s.def.far); dots(c); c.fall(null); if (!s.def.far) { const h = mesh(c.G3('house', () => houseGeo('#fff3df', '#ff8f7a'))); h.scale.setScalar(1.35); h.position.set(-3.6, 0, -5.2); h.rotation.y = .4; c.g.add(h); } const moon = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff3c9', fog: false })); moon.position.set(22, 40, -95); moon.userData.own = true; c.g.add(moon); const l = decoMesh('g_lamp'); l.position.set(3.1, 0, -1.6); c.g.add(l); const q = halo(5, .5); q.position.set(3.1, 1.6, -1.3); c.g.add(q); },
  cloud(c) { c.look({ sky: '#cdeafc', high: '#6fb6ee', fall: '#ffffff', wither: '#b7a9b8', light: { hemi: ['#ffffff', '#c9d8f6', 2], sun: ['#fff0d2', 1.7], at: [9, 22, 14] } }); c.fall(null); cloudFloor(c, '#ffffff', '#dbe8fb'); drift(c, 40, '#ffffff'); for (const [x, z, k, y] of [[-3.8, -3, 'cherry', -.35], [4.4, -3.4, 'lolly2', -.5]]) { const t = mesh(c.G3('t' + k, () => TREES[k]().build())); t.position.set(x, y, z); t.scale.setScalar(.95); c.g.add(t); } const r = [0, 1, 2, 3, 4, 5]; r.forEach(k => { const m = new THREE.Mesh(new THREE.TorusGeometry(17 - k * .9, .46, 6, 44, Math.PI), new THREE.MeshBasicMaterial({ color: RAIN[k], transparent: true, opacity: .6, fog: false })); m.position.set(3, -5, -34); m.userData.own = true; c.g.add(m); }); },
  race(c, s) { land(c, c.stages[0]); const b = new Clay().add('disc', '#ff9fb8', [0, .16, 0], [.62, .32, .62]).add('disc', '#ffffff', [0, .34, 0], [.52, .06, .52]); const p = mesh(b.build()); p.userData.geo = true; p.position.set(2.15, 0, -.5); c.g.add(p); const k = decoMesh('g_kart'); k.position.set(-3, 0, -1.8); k.rotation.y = .9; k.scale.setScalar(1.15); c.g.add(k); const f = new Clay(); for (const x of [-1, 1]) f.add('cyl', '#ffffff', [x * 3, 1.7, 0], [.09, 3.4, .09]).add('ball', '#ffd24a', [x * 3, 3.5, 0], .17); for (let i = 0; i < 24; i++) for (let j = 0; j < 3; j++) f.add('box', (i + j) % 2 ? '#3a2a33' : '#ffffff', [-2.875 + i * .25, 2.75 + j * .25, 0], [.25, .25, .06]); const m = mesh(f.build()); m.userData.geo = true; m.position.set(0, 0, -3.4); c.g.add(m); s.spot = { cup: [2.15, .75, -.5] }; },
  tower(c, s) { land(c, c.stages[2]); const b = new Clay(); for (let k = 0; k < 6; k++) b.add('cyl', k % 2 ? '#e9d9c4' : '#f4e8d6', [0, .55 + k * 1.1, 0], [1.7 - k * .05, 1.1, 1.7 - k * .05]); b.add('disc', '#b98b6a', [0, 6.7, 0], [1.75, .25, 1.75]).add('cone', '#e8743c', [0, 8, 0], [1.95, 2.5, 1.95]).add('ball', '#ffd24a', [0, 9.3, 0], .22).add('cyl', '#ffffff', [0, 5.1, 1.42], [.95, .2, .95], [1.5708, 0, 0]).add('ring', '#b98b6a', [0, 5.1, 1.52], [.95, .95, .5]); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; b.add('mini', '#8a5a44', [Math.sin(a) * .74, 5.1 + Math.cos(a) * .74, 1.54], k % 3 ? .05 : .09); } b.add('box', '#5a3a44', [.13, 5.28, 1.56], [.07, .5, .04], [0, 0, -.7]).add('box', '#5a3a44', [-.22, 5.18, 1.56], [.06, .62, .04], [0, 0, 1.2]);
    b.add('box', '#a8683f', [0, 1.05, 1.62], [1.25, 2.1, .16]).add('cyl', '#a8683f', [0, 2.1, 1.62], [.625, .16, .625], [1.5708, 0, 0]); for (let k = 0; k < 7; k++) { const x = (k % 2 ? .26 : -.24) + Math.sin(k * 5) * .08, y = .42 + k * .27; b.add('ring', '#c9ccd8', [x, y + .13, 1.76], [.085, .1, .1]).add('box', ['#ffd24a', '#ff8fb0', '#7fc8f0'][k % 3], [x, y, 1.77], [.25, .2, .1]).add('mini', '#5a3a44', [x, y, 1.83], .035); }
    const m = mesh(b.build()); m.userData.geo = true; m.position.set(1.9, 0, -4.6); m.rotation.y = -.22; c.g.add(m); s.spot = { door: [1.6, 1.2, -2.8] }; },
  dusk(c) { land(c, DUSK); c.fall(null); const l = []; for (let k = 0; k < 9; k++) l.push({ x: rnd(-22, 22), y: rnd(8, 14), z: rnd(-30, -12), s: rnd(2, 4) }); many(c, c.G3('driftT', () => new Clay().add('ball', '#ffffff', [0, 0, 0], [1, .5, 1]).add('ball', '#ffffff', [.85, -.08, .2], [.62, .36, .6]).add('ball', '#ffffff', [-.8, -.1, -.1], [.66, .34, .66]).build()), new THREE.MeshLambertMaterial({ vertexColors: true, color: '#8d7ba8' }), l, false); },
  sky(c) { c.look({ sky: '#8a7fd0', high: '#2f2f78', fall: '#ffffff', wither: '#b7a9b8', light: { hemi: ['#f3eeff', '#a58fe0', 2.05], sun: ['#fff0d6', 1.4], at: [-8, 22, 14] } }); c.fall(null); dots(c, 320); cloudFloor(c, '#f3ecff', '#c9b8f0'); drift(c, 46, '#d8caf8'); const k = decoMesh('g_castle'); k.scale.setScalar(2.4); k.position.set(-1.2, -1.2, -9); c.g.add(k); const h = halo(16, .4); h.position.set(-1.2, 4, -11); c.g.add(h); const l = []; for (let i = 0; i < 26; i++) { const a = rnd(6.28), r = rnd(3.6, 9); l.push({ x: Math.cos(a) * r, y: rnd(1, 7), z: -5 - Math.abs(Math.sin(a)) * r * .8, s: rnd(.1, .26), a: rnd(6) }); } many(c, SHAPES.star, MAT.gold, l, false); },
};

/* ---------- 무대 ---------- */
export default function start(c) {
  const Q = c.tale, ch = +Q.id[0] - 1, second = Q.id[1] === 'b', p = Q.pick, def = STORY[Q.id](p), h = c.hero, L = lang(), CPS = /ko|ja|zh/.test(L) ? 17 : 36, act = {}, bits = [], pips = [];
  const s = { def, spot: {} }; SETS[def.set](c, s); Object.assign(h, { x: -1.8, z: 1.35, a: 2.4, y: 0, sp: 0 }); if (def.far) h.x = -.95, h.z = 2; if (Q.id === '6b') h.x = -1.5; const hx = h.x; let hTo = hx;
  for (const [k, x, z, a = 0, how] of def.cast) {
    const q = act[k] = { k, x, z, a, y: 0, h: .95, size: 1, talk: 0, hop: 0 };
    if (k === 'pip' || k === 'star') { const P = q.P = pipMesh(k === 'star' ? 5 : Q.pts, k === 'pip' ? p.wear : 'mom'); q.m = P.g; pips.push(P); if (k === 'star') { q.scale = 2.5; q.size = 1.9; q.h = 2; P.mat.color.set('#ffe9f2'); } else q.h = .75; c.g.add(P.g); }
    else if (k === 'rumble' || k === 'mum') { q.cloud = true; q.scale = k === 'mum' ? 3 : .72; q.m = c.cloud(0, 0, 0, q.scale); if (k === 'mum') wearPin(q.m); q.y = k === 'mum' ? 2.6 : 1.05; q.h = 0; q.size = k === 'mum' ? 2 : 1; if (Q.id[0] === '5') c.mood(q.m, true); else c.smile(q.m); if (Q.id[0] === '5') { q.held = lightBit(q); } }
    else { q.an = c.animal(k, x, z); q.an.a = a; q.m = q.an.m; if (how === 'sleep') { q.sleep = true; q.an.tilt = .16; q.held = lightBit(q); } }
    if (def.hide?.includes(k)) q.m.visible = false;
  }
  if (Q.id === '3a' || Q.id === '3b') act.cup = { k: 'cup', still: true, held: lightBit(null, s.spot.cup) };
  function lightBit(q, at) { const g = new THREE.Group(), m = new THREE.Mesh(pieceGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#a07a1c' })), o = halo(1.7, .75); m.userData.tint = true; g.add(m, o); g.q = q; g.at = at; g.t = rnd(5); c.g.add(g); bits.push(g); return g; }
  const U = c.ui, el = (cls, tag = 'div') => { const e = document.createElement(tag); e.className = cls; U.append(e); return e; };
  const bg = el('saybg', 'button'), box = el('say'), pickB = el('picks'), top = el('talktop'), chap = second ? null : el('chap'); bg.setAttribute('aria-label', tr('다음')); box.innerHTML = '<b></b><p><span></span><i></i></p><em></em>'; const [bN, bP, bE] = box.children, [sA, sB] = bP.children; bE.innerHTML = c.icon('arrow');
  if (chap) { chap.innerHTML = `<small>${tr('{0}장', ch + 1)}</small><span>${CHAPTERS[ch].name}</span>`; }
  // 읽어 주기: 휴대폰에 그 말의 목소리가 있을 때만
  const LV = { ko: 'ko', en: 'en', es: 'es', ja: 'ja', pt: 'pt', de: 'de', fr: 'fr', zh: 'zh' }[L], voice = () => { try { return speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(LV)); } catch { return null; } };
  top.innerHTML = `<button class="btn soft" data-b="read" hidden>${c.icon('on')}${tr('읽어 주기')}</button><button class="btn soft" data-b="skip">${tr('건너뛰기')}</button>`; const [bRead, bSkip] = top.children, showRead = () => { bRead.hidden = !voice(); bRead.classList.toggle('on', !!Q.read()); }; showRead(); try { speechSynthesis.addEventListener('voiceschanged', showRead); } catch { /* 목소리가 없는 브라우저 */ }
  const hush = () => { try { speechSynthesis.cancel(); } catch { /* 무시 */ } }, speak = (t, k) => { if (!Q.read()) return false; const v = voice(); if (!v) return false; hush(); const u = new SpeechSynthesisUtterance(t.replace(/[“”…]/g, ' ')); u.voice = v; u.lang = v.lang; u.pitch = clamp(1 + (PITCH[k] - 72) / 26, .5, 1.8); u.rate = .95; speechSynthesis.speak(u); return true; };
  bRead.onclick = () => { Q.read(!Q.read()); showRead(); if (!Q.read()) hush(); else if (cur) speak(cur.t, cur.k); };
  let run = [...def.run], cur = null, typed = 0, hold = chap ? 2.4 : .7, asking = null, end = false, focus = null, zoom = 0, T0 = 0, beep = 0, flashT = 0, botT = 0, meteor = null, fast = false; const cam = { x: 0, y: .9, z: 0, d: 1.25 };
  box.hidden = pickB.hidden = true; bg.onclick = () => next();
  const jump = q => { if (q.P) q.P.jump(); else if (q.an) c.jump(q.an); else q.vh = 4; };
  const FX = {
    jump, hops: q => [0, .55, 1.1].forEach(t => c.after(t, () => jump(q))), laugh: q => { c.sfx.giggle(); [0, .4, .8].forEach(t => c.after(t, () => jump(q))); }, heart: q => { c.sfx.friend(3); c.burst(q.x, q.y + q.h * 1.7, q.z + .2, 9, 'heart', ['#ff6f91', '#ffb3c6'], 2.6, .17); jump(q); },
    cry: q => { q.cry = 2.4; if (q.P) q.P.cry = 2.4; }, shake: q => { q.shake = 1.1; }, wave: q => { if (q.P) { q.P.clap = false; q.P.wave = 2.4; } else jump(q); }, clap: q => { q.P.clap = true; q.P.wave = 2.4; }, spin: q => { if (q.P) q.P.spin = 1.1; jump(q); }, thunder: q => { flashT = .5; c.sfx.thunder(); q.shake = .8; },
  };
  Object.assign(s, {
    show(k) { const q = act[k]; q.m.visible = true; jump(q); c.sfx.pop(); c.burst(q.x, .5, q.z, 14, 'star', ['#ffd24a', '#fff2b0'], 3.4, .17); focus = q; },
    meteor() { const g = new THREE.Group(), m = new THREE.Mesh(SHAPES.star, MAT.gold), o = halo(4, .9); g.add(m, o); c.g.add(g); meteor = { g, t: 0 }; c.sfx.throw(); focus = null; },
    wear(k) { const q = act.pip, was = q.P; Q.pick.wear = k; q.P = pipMesh(was.n, k); q.P.wave = 0; was.g.removeFromParent(); was.free(); pips.splice(pips.indexOf(was), 1, q.P); q.m = q.P.g; c.g.add(q.m); jump(q); c.sfx.bloom(); c.burst(q.x, .9, q.z + .3, 12, 'heart', ['#ff9fb8', '#ffffff'], 3, .17); },
    wake(k) { const q = act[k]; q.sleep = false; q.an.tilt = 0; jump(q); c.sfx.boing(); }, lose() { const b = act.sheep.held; b.rise = .01; act.sheep.held = null; c.sfx.puff(); },
    lull() { [67, 71, 74, 71, 67, 64, 62].forEach((n, i) => c.after(i * .26, () => { c.sfx.soft(n, .5); c.burst(h.x + .2, 1.7, h.z, 2, 'heart', RAIN, 1.6, .13); })); h.cheer = 2; }, lamp() { const l = decoMesh('g_lamp'); l.position.set(1.95, 0, .35); l.scale.setScalar(.75); c.g.add(l); const o = halo(3, .7); o.position.set(1.95, 1.15, .6); c.g.add(o); c.sfx.bloom(); c.burst(1.95, 1.3, .5, 14, 'star', ['#ffe27a', '#ffffff'], 3, .16); },
    choir() { [60, 64, 67, 72, 71, 67, 72, 76].forEach((n, i) => c.after(i * .24, () => { c.sfx.note(n, .5); const q = Object.values(act).filter(q => !q.whale)[i % 5]; if (q) { jump(q); c.burst(q.x, 1.7, q.z, 3, 'star', RAIN, 2, .15); } })); h.cheer = 2.2; focus = null; },
    whale() { const w = whaleMesh(c.G3), q = act.whale = { k: 'whale', whale: w, m: w.g, x: 0, z: -17, y: -9, a: 0, t: 0 }; w.g.scale.setScalar(.62); c.g.add(w.g); focus = q; c.sfx.rush(); [43, 50, 55].forEach((n, i) => c.after(.3 + i * .3, () => c.sfx.note(n, 1.2))); },
    fly() { act.pip.up = .01; c.sfx.bloom(); act.pip.P.wave = 9; focus = act.pip; }, mount() { act.pip.ride = act.rumble; c.sfx.boing(); jump(act.rumble); focus = act.rumble; },
    gain(from) { const P = act.pip, src = from && act[from], b = src?.held || lightBit(null, from ? s.spot[from] || [src.x, src.y + 1, src.z + .5] : [2, 6, 1]); if (src) src.held = null; b.q = null; b.go = .01; b.from = b.position.clone(); if (!b.from.lengthSq()) b.from.set(...(b.at || [src.x, 1.4, src.z + .5])); focus = P; c.sfx.ring(); },
  });
  const nameOf = k => tr(NAMES[k] || c.names[k].name);
  function line([k, t, fx]) { const q = act[k]; cur = { k, q, t: tr(t) }; typed = 0; beep = 0; bN.textContent = nameOf(k); sA.textContent = ''; sB.textContent = cur.t; box.hidden = false; box.classList.remove('done', 'in'); void box.offsetWidth; box.classList.add('in'); focus = q; if (fx) FX[fx](q); cur.read = speak(cur.t, k); }
  function ask(o) { cur = null; asking = o; box.hidden = true; focus = act.pip || null; pickB.innerHTML = `<h2>${tr(o.ask)}</h2>` + o.opts.map(([t, , , no], i) => `<button class="btn ${no ? 'soft' : i % 2 ? 'sun' : ''}" data-n="${i}" ${no ? 'disabled' : ''}>${no ? `?<small>${tr(no)}</small>` : tr(t)}</button>`).join(''); pickB.hidden = false; c.sfx.pop(); speak(tr(o.ask), 'star'); }
  pickB.onclick = e => { const b = e.target.closest('[data-n]'); if (b && !b.disabled) choose(+b.dataset.n); };
  function choose(i) { const o = asking, [, v, steps] = o.opts[i]; asking = null; pickB.hidden = true; Q.set(o.key, v); c.sfx.cheer(); run.unshift(...steps); go(); }
  function next() { if (asking || end || hold > 0) return; if (cur && typed < cur.t.length) { typed = cur.t.length; paint(); return; } c.sfx.click(); go(); }
  function go() { cur = null; const x = run.shift(); if (!x) { end = true; box.hidden = true; hush(); return Q.done(); } if (typeof x === 'function') { run.unshift(...x()); return go(); } if (Array.isArray(x)) return line(x); if (x.ask) return ask(x); box.hidden = true; x.act(s); hold = fast ? .05 : x.wait || .05; }
  // 건너뛰기: 다음 고르기까지 말은 넘기고, 일어난 일만 보여 준다
  bSkip.onclick = () => { if (asking || end) return; c.sfx.pop(); hush(); let met = false; run = run.filter(x => { const keep = met || !Array.isArray(x); met ||= !!x.ask; return keep; }); fast = true; if (hold <= 0) go(); };
  function paint() { const n = Math.min(cur.t.length, Math.floor(typed)); sA.textContent = cur.t.slice(0, n); sB.textContent = cur.t.slice(n); if (n >= cur.t.length) box.classList.add('done'); }
  const V = new THREE.Vector3();
  return {
    tall: 46, wide: 34, camK: 3.4, outro: 0, get st() { return { cur: cur?.t, ask: asking?.ask, left: run.length, end }; }, next, choose, act,
    step(dt, T) {
      T0 += dt; if (chap) { chap.classList.toggle('off', T0 > 2.1); }
      if (hold > 0 && (hold -= dt) <= 0) { hold = 0; if (!cur && !asking) { if (run[0]?.ask) fast = false; go(); } }
      if (cur && typed < cur.t.length) { typed += dt * CPS; paint(); if (!cur.read && (beep -= dt) <= 0) { beep = .085; c.sfx.soft(PITCH[cur.k] + [0, 2, -1, 3, 1][Math.floor(rnd(5))], .07); } if (cur.q) cur.q.talk = .12; if (cur.q?.P) cur.q.P.talk = .12; }
      if (window.__bot && !end && (botT += dt) > .3) { botT = 0; if (asking) { const w = window.__pick?.[asking.key], i = asking.opts.findIndex(o => o[1] === w && !o[3]); choose(Math.max(0, i)); } else next(); }
      h.x += (hTo - h.x) * (1 - Math.exp(-dt * 6));
      const spk = cur?.q || focus; c.turn(h, spk && spk !== act.whale ? Math.atan2(spk.x - h.x, spk.z - h.z) : 2.6, dt * 5);
      for (const k in act) {
        const q = act[k]; if (q.still) continue; q.talk = Math.max(0, (q.talk || 0) - dt); q.shake = Math.max(0, (q.shake || 0) - dt); q.cry = Math.max(0, (q.cry || 0) - dt); const sh = q.shake > 0 ? Math.sin(T * 60) * .05 : 0;
        if (q.cry > 0 && Math.random() < dt * 9) c.spark({ k: 'drop', x: q.x + rnd(-.3, .3), y: q.y + q.h + (q.cloud ? .12 : 0), z: q.z + (q.cloud ? 1.35 : .45), vx: rnd(-.6, .6), vy: 1, g: 6, s: .12, l: .7, c: q.cloud ? '#5aa8e8' : '#8fd0f5' });
        if (q.whale) { q.t += dt; q.whale.move(T); const e = 1 - Math.exp(-q.t * 1.3); q.m.position.set(Math.sin(T * .3) * .8, mix(-9, 5.6, e) + Math.sin(T * .9) * .3, q.z); q.m.rotation.set(.1, Math.PI - .42 + Math.sin(T * .4) * .06, 0, 'YXZ'); continue; }
        if (q.P) { let x = q.x, y = q.y, z = q.z; if (q.up) { q.up += dt; const e = q.up * q.up; y += e * 1.2; z -= e * 1.4; q.P.spin = .2; if (Math.random() < dt * 22) c.spark({ x: x + rnd(-.3, .3), y: y + .3, z, vy: -1, s: .16, l: .9, c: pick(RAIN) }); } if (q.ride) { const r = q.ride; x = r.x; y = r.m.position.y + .32; z = r.z; } q.P.step(dt); q.m.position.set(x + sh, y + (k === 'star' ? .5 + Math.sin(T * 1.1) * .12 : 0), z); q.m.rotation.y = q.a; q.m.scale.setScalar(q.scale || 1); q.top = y; continue; }
        if (q.cloud) { if (q.vh) { q.vh -= 13 * dt; q.hop = Math.max(0, q.hop + q.vh * dt); if (!q.hop) q.vh = 0; } const w = 1 + (q.talk > 0 ? Math.sin(T * 18) * .035 : 0); q.m.position.set(q.x + sh, q.y + q.hop + Math.sin(T * 1.6 + q.x) * .08, q.z); q.m.rotation.y = q.a; q.m.scale.set(q.scale * (2 - w), q.scale * w, q.scale); continue; }
        const a = q.an; a.x = q.x + sh; if (!q.sleep) { a.tilt = q.talk > 0 ? Math.sin(T * 16) * .045 : 0; } c.draw(a, dt); if (q.sleep) { a.m.userData.live.blink = .08 + dt; q.zz = (q.zz || 0) - dt; if (q.zz <= 0) { q.zz = .7; c.spark({ k: 'star', x: q.x - .2, y: 1.5, z: q.z + .3, vx: -.4, vy: 1, s: .14, l: 1.4, c: '#b9d6ff' }); } a.m.scale.y *= 1 + Math.sin(T * 2) * .035; }
      }
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]; b.t += dt; b.rotation.y = b.t * 2;
        if (b.go) { b.go += dt; const P = act.pip, k = Math.min(1, b.go / 1.5), e = k * k * (3 - 2 * k), r = (1 - e) * 1.1, a = k * 9; V.set(P.x, P.y + .6, P.z + .2); b.position.lerpVectors(b.from, V, e); b.position.x += Math.cos(a) * r * k; b.position.y += Math.sin(k * 3.14) * .9; b.position.z += Math.sin(a) * r * k; if (Math.random() < dt * 30) c.spark({ x: b.position.x, y: b.position.y, z: b.position.z, vy: -.6, s: .13, l: .7, c: pick(['#ffd24a', '#fff2b0']) }); if (k === 1) { bits.splice(i, 1); drop(b); const n = P.P.n + 1; P.P.set(n); jump(P); P.P.wave = 1.2; c.sfx.bloom(); c.sfx.cheer(); c.burst(P.x, .9, P.z + .2, 28, 'star', ['#ffd24a', '#fff2b0', '#ffffff'], 5, .22); h.cheer = 1.6; } continue; }
        if (b.rise) { b.rise += dt; b.position.y += b.rise * dt * 9; b.position.x -= dt * 2; if (b.rise > 2) { bits.splice(i, 1); drop(b); } continue; }
        const q = b.q; if (q) b.position.set(q.x - (q.sleep ? .35 : .05), q.sleep ? .28 : q.cloud ? q.m.position.y - .5 : .5, q.z + (q.cloud ? 1.2 : .72)); else if (b.at) b.position.set(b.at[0], b.at[1] + Math.sin(b.t * 2) * .06, b.at[2]);
      }
      if (meteor) { const M = meteor; M.t += dt; const k = Math.min(1, M.t / 1.35); M.g.position.set(mix(-11, 0, k), mix(17, .3, k * k), mix(-26, .1, k)); M.g.rotation.z = T * 14; M.g.children[0].scale.setScalar(.5); c.spark({ x: M.g.position.x, y: M.g.position.y, z: M.g.position.z, s: .3, l: .9, c: pick(['#ffd24a', '#fff2b0', '#ffffff']) }); if (k === 1) { c.g.remove(M.g); M.g.children[1].material.dispose(); meteor = null; c.sfx.crash(); flashT = .35; zoom = 1; c.burst(0, .4, .1, 30, 'star', ['#ffd24a', '#fff2b0'], 6, .24); } }
      flashT = Math.max(0, flashT - dt); zoom = Math.max(0, zoom - dt * 1.4); bg.style.background = flashT > 0 ? `rgba(255,255,240,${(flashT * 1.5).toFixed(2)})` : '';
      if (h.m) h.m.g.visible = true;
    },
    view(l, e, tall, asp) {
      if (!asking && focus?.whale) { l.set(0, tall ? 2.6 : 3.1, -12); e.set(.4, 1.9, tall ? 7.6 : 5.4); return; }
      const f = asking ? null : focus, near = f ? 1 : 0, sz = f ? f.size : 1.2, d = (tall ? (f ? 5.8 : 8.2) : (f ? 5.4 : 7.4)) * (f ? sz : 1), vis = 2 * d * Math.tan((tall ? 46 : 34) * Math.PI / 360), x = f ? mix(f.x, 0, (tall ? .5 : .28) / sz) : 0, y = f ? f.y + f.h + (f.up ? f.up * f.up * .9 : 0) : .95, z = f ? f.z : 0;
      // 세로 화면: 말하는 친구 곁의 친구들이 반쯤 잘리지 않게, 들어가는 만큼 함께 담는다
      hTo = hx + (tall && !f && hx < -1.6 ? .5 : 0);
      if (tall && sz < 1.5) {
        const K = .849 * asp, W2 = q => q.cloud ? .85 : q.an ? .56 : q.me ? .62 : .52, C = [...Object.values(act).filter(q => q.m?.visible && q.size < 1.5), ...(f ? [] : [{ x: hTo, me: true }])].filter(q => q !== f), o = f || C[0], max = (f ? 7.7 : 10.4) * K - .2; let lo = o.x - W2(o), hi = o.x + W2(o);
        for (const q of C.sort((a, b) => Math.abs(a.x - o.x) - Math.abs(b.x - o.x))) { const a = Math.min(lo, q.x - W2(q)), b = Math.max(hi, q.x + W2(q)); if (b - a > max) break; lo = a; hi = b; }
        if (f) hTo = Math.min(hx, lo - 1.35); // 가까이 볼 때는 주인공이 앞을 가리지 않게 비켜선다
        const D = clamp((hi - lo + .2) / K, f ? 5.8 : 8.2, 10.4), X = (lo + hi) / 2, V2 = 2 * D * Math.tan(23 * Math.PI / 180); l.set(X, y - V2 * .09, z); e.set(X + (f ? (f.x > 0 ? -.5 : .5) : 0), y + 1.5 - near * .3 + Math.sin(T0 * 50) * zoom * .12, z + D); return;
      }
      l.set(x, y - vis * (tall ? .09 : asking ? .17 : .15), z); e.set(x + (f ? (f.x > 0 ? -.9 : .9) * sz : 0), y + (tall ? 1.5 : 1.05) * sz - near * .3 + Math.sin(T0 * 50) * zoom * .12, z + d);
    },
    key(code) { if (code === 'Enter' || code === 'Space') next(); },
    dispose() { hush(); try { speechSynthesis.removeEventListener('voiceschanged', showRead); } catch { /* 무시 */ } pips.forEach(P => P.free()); bits.forEach(drop); },
    bot() { return {}; },
  };
  function drop(b) { c.g.remove(b); b.children.forEach(m => m.material.dispose()); }
}
