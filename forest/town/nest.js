// 친구 방 꾸며 주기: 텅 빈 방에서 친구의 바람을 하나씩 듣고, 알맞은 가구를 골라 놓고, 「짠!」 하고 보여 준다
import { DECOS, ANIMALS } from '../models.js';
import { INDOOR, PAL } from '../shop/indoor.js';
import { tr } from '../lang.js';
import { dayNo } from '../daily.js';
import { prizesOf } from './festkit.js';
const { sin, cos, abs, hypot, min, max } = Math, X = Math.PI / 2, clamp = (v, a, b) => max(a, min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], mix = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(q => q[1]);
const BED = ['bed', 'bunk', 'canopy', 'cloudbed', 'cradle'], SEAT = ['sofa', 'catchair', 'chair', 'bean', 'egg', 'throne'], TABLE = ['table', 'low'], LAMP = ['shroomlamp', 'floorlamp', 'moonlamp', 'candle'], DOLL = ['teddy', 'bunny'], GREEN = ['plant', 'vase', 'cactus'], BOOK = ['books', 'bookpile'], SNACK = ['fruit', 'teaset'], RUG = Object.keys(INDOOR).filter(k => INDOOR[k].rug);

/* ---------- 바람: [알맞은 가구, 하는 말]. 벽과 바닥은 w: f:, 색은 c:, 놓는 자리 수수께끼는 아래 PUT ---------- */
const WANT = {
  sleep: [BED, '밤에 코 자고 싶어요. 이불을 덮고 누울 곳이 필요해요.'], sit: [SEAT, '다리가 아파요. 편하게 앉을 곳이 있으면 좋겠어요.'], table: [TABLE, '간식을 올려놓고 먹을 곳이 있으면 좋겠어요.'], lamp: [LAMP, '깜깜하면 무서워요. 밤에 방을 환하게 해 주는 것이 필요해요.'],
  read: [BOOK, '재미있는 이야기가 가득 들어 있는 것이 갖고 싶어요.'], song: [['piano', 'gram', 'radio'], '방 안에 노래가 흘러나오면 좋겠어요.'], wash: [['tub', 'shower'], '흙장난을 했더니 온몸이 끈적끈적해요. 씻을 곳이 필요해요.'], cook: [['stove'], '보글보글 따뜻한 수프를 끓이고 싶어요.'],
  cold: [['fridge'], '문을 열면 시원하고, 맛있는 것이 가득 든 것이 갖고 싶어요.'], clothes: [['ward', 'drawer'], '옷을 차곡차곡 넣어 둘 곳이 필요해요.'], toys: [['toybox'], '장난감이 여기저기 굴러다녀요. 담아 둘 상자가 필요해요.'], green: [GREEN, '방 안에서도 꽃이나 초록 잎을 보고 싶어요.'],
  rug: [RUG, '바닥이 차가워요. 발밑에 폭신한 것을 깔아 주세요.'], window: [['window'], '방 안에서도 하늘을 보고 싶어요.'], mirror: [['mirror', 'vanity', 'basin'], '내가 웃으면 똑같이 따라 웃는 것이 있으면 좋겠어요.'], doll: [DOLL, '꼭 안고 잘 수 있는 친구가 있으면 좋겠어요.'],
  fish: [['tank'], '물고기가 헤엄치는 모습을 보고 싶어요.'], clock: [['cuckoo'], '시간이 되면 새가 나와서 뻐꾹 우는 것이 갖고 싶어요.'], jump: [['tramp'], '올라가면 몸이 퐁퐁 튀어 오르는 것이 갖고 싶어요!'], slide: [['slide'], '높은 데서 쭉 미끄러져 내려오고 싶어요!'],
  train: [['train'], '칙칙폭폭 빙글빙글 도는 것을 보고 싶어요.'], ball: [['pool'], '알록달록한 공 속에 풍덩 빠지고 싶어요!'], horse: [['horse'], '따그닥따그닥 말을 타고 흔들흔들 놀고 싶어요.'], tent: [['tent'], '나만 쏙 들어가는 비밀 장소가 갖고 싶어요.'],
  globe: [['globe'], '온 세상이 그려진 동그란 것을 빙글 돌려 보고 싶어요.'], snow: [['snowball'], '흔들면 눈이 펑펑 내리는 작은 것이 갖고 싶어요.'], phone: [['phone'], '멀리 있는 할머니와 이야기하고 싶어요. 따르릉!'], warm: [['fire'], '추운 날 손을 녹일 따뜻한 것이 있으면 좋겠어요.'],
  tea: [['teaset'], '친구가 놀러 오면 따뜻한 차를 따라 주고 싶어요.'], juice: [['juice'], '단추를 누르면 달콤한 것이 졸졸 나오는 것이 갖고 싶어요.'], flags: [['garland'], '날마다 잔칫날이면 좋겠어요. 벽에 알록달록한 깃발을 달아 주세요.'], star: [['starlight'], '벽에 별이 줄줄이 매달려 반짝이면 좋겠어요.'],
  sweep: [['robot'], '나 대신 바닥을 쓸어 주는 것이 있으면 좋겠어요.'], crown: [['throne'], '임금님처럼 멋진 의자에 앉아 보고 싶어요.'], swing: [['egg'], '앉으면 흔들흔들 움직이는 의자가 갖고 싶어요.'],
  'w:stars': [['stars', 'space'], '누워서 별을 보고 싶어요. 벽을 별로 채워 주세요.'], 'w:cloud': [['cloud'], '구름 위에 사는 기분이면 좋겠어요. 벽지를 바꿔 주세요.'], 'w:flower': [['flower'], '벽에 꽃이 활짝 피면 좋겠어요. 벽지를 바꿔 주세요.'], 'w:berry': [['berry'], '벽에 빨간 딸기가 잔뜩 있으면 좋겠어요.'], 'w:wave': [['wave'], '벽에 무지개가 뜨면 좋겠어요. 벽지를 바꿔 주세요.'], 'w:hearts': [['hearts'], '벽에 하트가 가득하면 좋겠어요.'],
  'f:grass': [['grass'], '맨발로 풀밭을 걷고 싶어요. 바닥을 바꿔 주세요.'], 'f:tile': [['tile'], '물을 흘려도 괜찮은 반짝반짝한 바닥이면 좋겠어요.'], 'f:carpet': [['carpet'], '방바닥이 온통 폭신폭신하면 좋겠어요.'], 'f:cloud': [['cloud'], '바닥까지 구름이면 좋겠어요. 둥실둥실!'],
  'c:0': [3, '저는 분홍색이 제일 좋아요. 분홍색 물건이 세 개 있으면 좋겠어요.'], 'c:3': [3, '저는 노란색이 제일 좋아요. 노란색 물건이 세 개 있으면 좋겠어요.'], 'c:4': [3, '저는 초록색이 제일 좋아요. 초록색 물건이 세 개 있으면 좋겠어요.'], 'c:5': [3, '저는 하늘색이 제일 좋아요. 하늘색 물건이 세 개 있으면 좋겠어요.'], 'c:6': [3, '저는 보라색이 제일 좋아요. 보라색 물건이 세 개 있으면 좋겠어요.'],
  lampbed: [[...BED, ...LAMP], '자기 전에 책을 읽을래요. 침대 바로 옆에 등불을 놓아 주세요.'], dollbed: [[...BED, ...DOLL], '혼자 자면 무서워요. 침대 바로 옆에 인형을 놓아 주세요.'], bedwin: [[...BED, 'window'], '아침 햇살에 잠을 깨고 싶어요. 침대를 창문 바로 아래에 놓아 주세요.'], tvsee: [['tv', ...SEAT], '앉아서 텔레비전을 보고 싶어요. 의자가 텔레비전을 바라보게 돌려 주세요.'],
  snacktop: [[...TABLE, ...SNACK], '탁자 위에 과일 바구니나 찻잔을 올려 주세요.'], twosit: [[...TABLE, ...SEAT], '친구랑 같이 앉아서 먹고 싶어요. 탁자 옆에 의자를 두 개 놓아 주세요.'], rugsit: [[...RUG, ...SEAT], '깔개 위에 앉아서 뒹굴고 싶어요. 깔개 위에 의자나 방석을 놓아 주세요.'], sunleaf: [['window', ...GREEN], '꽃도 햇볕을 좋아해요. 창문 바로 아래에 화분을 놓아 주세요.'],
  booksit: [['books', ...SEAT], '책장 바로 옆에 앉아서 책을 읽고 싶어요.'], firesit: [['fire', ...SEAT], '벽난로 가까이에 앉아서 몸을 녹이고 싶어요.'], ducktub: [['tub', 'ducky'], '혼자 목욕하면 심심해요. 욕조 옆에 고무 오리를 놓아 주세요.'], green3: [GREEN, '숲속처럼 화분이나 꽃이 세 개 있으면 좋겠어요.'], dance: [[], '가운데에서 빙글빙글 춤추고 싶어요. 방 한가운데를 넓게 비워 주세요.'],
};
/* 친구마다 꿈꾸는 방: [첫인사, 노래, 바람들, 자리 수수께끼들] */
const DREAM = {
  rabbit: ['깡충깡충 마음껏 뛰어노는 방이면 좋겠어요!', 'bounce', ['jump', 'f:grass', 'toys', 'ball', 'rug'], ['dance', 'dollbed', 'c:0']], deer: ['숲속에 있는 것 같은 방에서 살고 싶어요.', 'forest', ['f:grass', 'green', 'w:flower', 'window', 'clock'], ['sunleaf', 'green3', 'c:4']], fox: ['낮잠 자기 딱 좋은 포근한 방이 좋아요.', 'cozy', ['sleep', 'f:carpet', 'doll', 'lamp', 'sweep'], ['lampbed', 'dollbed', 'firesit']],
  cat: ['햇볕이 잘 드는 방이 좋아요. 창밖도 구경할래요.', 'cozy', ['window', 'fish', 'sit', 'swing', 'mirror'], ['bedwin', 'sunleaf', 'c:3']], turtle: ['느긋하게 책을 읽는 조용한 방이 좋아요.', 'lake', ['read', 'lamp', 'globe', 'warm', 'clock'], ['booksit', 'firesit', 'c:4']], duck: ['첨벙첨벙 물놀이하는 방이 좋아요!', 'lake', ['wash', 'f:tile', 'fish', 'mirror', 'slide'], ['ducktub', 'c:5', 'c:3']],
  squirrel: ['간식을 숨겨 놓고 냠냠 먹는 방이 좋아요.', 'farm', ['table', 'cold', 'clothes', 'toys', 'juice'], ['snacktop', 'twosit', 'tvsee']], hedgehog: ['말랑말랑하고 포근한 방이면 좋겠어요.', 'cozy', ['sit', 'w:hearts', 'rug', 'f:carpet', 'doll'], ['rugsit', 'dollbed', 'c:0']], bear: ['맛있는 냄새가 솔솔 나는 방이 제일 좋아요.', 'shop', ['cook', 'w:berry', 'cold', 'table', 'juice'], ['twosit', 'snacktop', 'firesit']],
  penguin: ['눈 나라처럼 시원한 방이 좋아요.', 'snow', ['cold', 'snow', 'slide', 'fish', 'w:cloud'], ['c:5', 'dance', 'ducktub']], puppy: ['하루 종일 신나게 노는 방이 좋아요. 멍멍!', 'bounce', ['ball', 'train', 'horse', 'jump', 'slide'], ['c:3', 'dance', 'tvsee']], seal: ['노래하고 박수 치는 무대 같은 방이 좋아요!', 'runway', ['song', 'star', 'flags', 'mirror', 'w:wave'], ['dance', 'c:5', 'rugsit']],
  sheep: ['구름 위에서 자는 것 같은 방이 꿈이에요.', 'lull', ['w:cloud', 'sleep', 'lamp', 'f:cloud', 'doll'], ['lampbed', 'dollbed', 'c:6']], unicorn: ['별과 무지개가 가득한 방에서 살고 싶어요.', 'star', ['w:stars', 'star', 'crown', 'tent', 'w:wave'], ['c:6', 'rugsit', 'bedwin']], hamster: ['아늑한 비밀 장소가 있는 방이 좋아요.', 'cozy', ['tent', 'tea', 'swing', 'phone', 'train'], ['snacktop', 'rugsit', 'tvsee']],
};
const FULL = 9, KEEP = 'forest-rooms-1', PAY = [14, 20, 28], LOUD = /^(toybox|tv|cuckoo|train|globe|snowball|juice|phone|tank|robot)$/;
let shots = null; const album = () => { if (!shots) { try { shots = JSON.parse(localStorage.getItem(KEEP)) || {}; } catch { shots = {}; } if (typeof shots !== 'object') shots = {}; } return shots; }, keepShot = (k, u) => { album()[k] = u; try { localStorage.setItem(KEEP, JSON.stringify(shots)); } catch { /* 자리가 없으면 이번에만 보여 준다 */ } };

export function makeNest(c) {
  const { S, $, hero, sfx, burst, hint, icon, modal } = c, M = () => { const q = S.nest; if (!q || typeof q !== 'object' || !q.h || typeof q.h !== 'object') S.nest = { n: 0, h: {} }; return S.nest; }, prizes = prizesOf('nest');
  let h = null, kind = 'rabbit', phase = '', pal = null, T = 0, later = [], box = null, menu = null, curt = null, act = null, tip = false, idle = 0, hold = 0, before = '', topY = 0, topT = 0, used = [], cheers = 0, skip = false;
  const lvl = () => { const n = M().n; return n < 1 ? 0 : n < 3 ? 1 : 2; }, room = k => { const H = M().h, r = H[k]; if (r && Array.isArray(r.it)) { r.it = r.it.filter(d => d && INDOOR[d.k] && isFinite(d.x) && isFinite(d.z)); return r; } return H[k] = { it: [], wall: { live: 'plain:7' }, floor: { live: 'wood:2' }, tip: 7, box: {}, own: {}, has: {}, n: 0 }; }, me = () => room(kind), name = k => c.nameOf(k), after = (t, f) => later.push({ t, f });

  /* ---------- 바람이 이루어졌을까 ---------- */
  const L = () => h.items, half = o => { const s = o.D.size, q = o.d.r % 2; return [s[q ? 2 : 0] / 2, s[q ? 0 : 2] / 2]; }, of = ids => L().filter(o => ids.includes(o.d.k));
  const gap = (a, b) => { const [w, d] = half(a), [u, v] = half(b); return hypot(max(0, abs(a.d.x - b.d.x) - w - u), max(0, abs(a.d.z - b.d.z) - d - v)); };
  const pair = (A, B, f) => { for (const a of of(A)) for (const b of of(B)) if (a !== b && f(a, b)) return [a, b]; return null; }, under = (a, w) => abs(a.d.x - w.d.x) < 1.35 && a.d.z - half(a)[1] < h.top() + 1.5, some = q => q.length ? q : null;
  const PUT = {
    lampbed: () => pair(LAMP, BED, (a, b) => gap(a, b) < .95), dollbed: () => pair(DOLL, BED, (a, b) => gap(a, b) < .95), bedwin: () => pair(BED, ['window'], under), sunleaf: () => pair(GREEN, ['window'], under), ducktub: () => pair(['ducky'], ['tub'], (a, b) => gap(a, b) < 1.05), booksit: () => pair(SEAT, ['books'], (a, b) => gap(a, b) < 1.3), firesit: () => pair(SEAT, ['fire'], (a, b) => gap(a, b) < 1.7),
    rugsit: () => pair(SEAT, RUG, (a, r) => { const [w, d] = half(r); return abs(a.d.x - r.d.x) < w && abs(a.d.z - r.d.z) < d; }), snacktop: () => pair(SNACK, TABLE, (a, t) => { const [w, d] = half(t); return a.d.y > .2 && abs(a.d.x - t.d.x) < w && abs(a.d.z - t.d.z) < d; }), green3: () => { const q = of(GREEN); return q.length > 2 ? q : null; },
    twosit: () => { for (const t of of(TABLE)) { const q = of(SEAT).filter(s => gap(s, t) < 1 || s.d.k === 'sofa' && gap(s, t) < 1.4), n = q.reduce((a, s) => a + s.D.seat.length, 0); if (n > 1) return [...q, t]; } return null; },
    tvsee: () => pair(SEAT, ['tv'], (s, t) => { const x = t.d.x - s.d.x, z = t.d.z - s.d.z, n = hypot(x, z) || 1; return n < 5.4 && (sin(s.d.r * X) * x + cos(s.d.r * X) * z) / n > .72 && (sin(t.d.r * X) * -x + cos(t.d.r * X) * -z) / n > .3; }),
    dance: () => { const q = L().filter(o => !o.D.rug && !o.D.wall); return !q.length ? [{}] : q.every(o => { const [w, d] = half(o); return hypot(max(0, abs(o.d.x) - w), max(0, abs(o.d.z - .9) - d)) > 1.35; }) ? [q[0]] : null; },
  };
  const test = w => { const [t, id] = w.split(':'), W = WANT[w]; if (!W) return [{}]; if (id !== undefined) { if (t === 'c') { const q = L().filter(o => o.D.cols === PAL && (o.d.c | 0) === +id); return q.length >= W[0] ? q : null; } return W[0].includes((t === 'w' ? me().wall : me().floor).live.split(':')[0]) ? [{}] : null; } return PUT[w] ? PUT[w]() : some(of(W[0])); };
  const isPut = w => !!PUT[w], fine = () => (me().q || []).filter(w => met(w)).length;
  // 한 번 이루어진 자리 부탁은 그 가구가 방에 있는 동안 이루어진 것으로 친다 (다른 부탁 때문에 옮겨도 깨지지 않게)
  const met = w => test(w) || (isPut(w) && me().ok?.includes(w) && (!NEED[w] || test2(w)) ? some(of(NEED[w]?.[0] || GREEN)) || [{}] : null);
  const NEED = { lampbed: [LAMP, BED], dollbed: [DOLL, BED], bedwin: [BED, ['window']], sunleaf: [GREEN, ['window']], ducktub: [['ducky'], ['tub']], booksit: [SEAT, ['books']], firesit: [SEAT, ['fire']], rugsit: [SEAT, RUG], snacktop: [SNACK, TABLE], twosit: [SEAT, TABLE], tvsee: [SEAT, ['tv']] };
  // 아늑함: 물건 수, 벽지와 바닥, 벽에 건 것, 깔개와 등불을 고루 본다
  function cosy() { const q = L(), r = me(), has = f => q.some(o => f(o.D)) ? 1 : 0; return min(1, (min(FULL, q.length) / FULL) * .55 + (r.wall.live.startsWith('plain') ? 0 : .12) + (r.floor.live === 'wood:2' ? 0 : .09) + has(D => D.wall) * .08 + has(D => D.rug) * .08 + has(D => D.lamp) * .08); }

  /* ---------- 위쪽 띠: 친구 얼굴, 바람, 이루어진 것 ---------- */
  const face = k => `<img alt="" src="${c.thumb('a', k)}">`, stars = n => `<div class="st3">${[1, 2, 3].map(k => `<i class="${k <= n ? 'on' : ''}">${icon('star')}</i>`).join('')}</div>`;
  function mark(w, i) { const r = me(), ok = i < r.at || phase === 'free' ? met(w) : hold > 0 && i === r.at ? test(w) : null; if (ok) { const [t, id] = w.split(':'), k = ok[0]?.d?.k; return `<i class="ok">${id !== undefined && t !== 'c' ? `<img alt="" src="${h.chip(t, (t === 'w' ? r.wall : r.floor).live.split(':')[0])}">` : k ? `<img alt="" src="${c.thumb('i', k)}">` : icon('heart')}</i>`; } return `<i class="${i === now() ? 'now' : i < r.at ? 'bad' : ''}">${i <= r.at || phase === 'free' ? icon('heart') : '?'}</i>`; }
  const now = () => { const r = me(), q = r.q || []; for (let i = 0; i <= min(r.at, q.length - 1); i++) if (!met(q[i])) return i; return min(r.at, q.length - 1); };
  function draw() {
    if (!box) return; const r = me(), q = r.q || [], i = now(), done = phase === 'free' && fine() === q.length, w = q[i], more = tip && !done ? w[1] === ':' && w[0] === 'c' ? '가구를 누르고 아래에서 색을 골라 봐요.' : isPut(w) && (w === 'dance' || test2(w)) ? w === 'tvsee' ? '의자를 누르고 돌리기 단추를 눌러 봐요.' : '가구를 손가락으로 끌면 옮길 수 있어요.' : '반짝이는 칸에서 골라 봐요!' : '';
    const say = done ? tr('바람을 다 들어주었어요! 마음대로 더 꾸미고 「짠!」을 눌러요.') : tr(WANT[w][1]), k = cosy();
    box.innerHTML = `<button class="nf" data-n="ask" aria-label="${tr('다시 듣기')}">${face(kind)}</button><p>${say}${more ? `<small>${tr(more)}</small>` : ''}</p><div class="nc">${q.map(mark).join('')}<span class="nb ${k > .995 ? 'full' : ''}" title="${tr('아늑함')}">${icon('house')}<b><u style="width:${k * 100}%"></u></b></span></div><button class="btn ${done ? 'sun hop' : 'soft'}" data-n="show">${tr('짠!')}</button>`; topT = 0;
  }
  // 놓을 물건은 다 있는데 자리만 안 맞을 때
  const test2 = w => !!NEED[w]?.every(q => of(q).length);
  function strip() { box?.remove(); box = document.createElement('div'); box.id = 'nest'; box.onclick = e => { const k = e.target.closest('[data-n]')?.dataset.n; if (k === 'show') return finish(); if (e.target.closest('.nf,p')) J.ask(); }; document.body.append(box); draw(); }
  function below() { menu?.remove(); menu = null; if (!/^(visit|wish|free)$/.test(phase)) return; menu = document.createElement('div'); menu.id = 'nmenu'; menu.innerHTML = `<button class="btn soft" data-n="out">${icon('door')}${tr('밖으로')}</button><button class="btn ${phase === 'visit' ? 'soft' : ''}" data-n="${phase === 'visit' ? 'again' : 'deco'}">${icon('house')}${tr(phase === 'visit' ? '다시 꾸미기' : '계속 꾸미기')}</button>`; menu.onclick = e => { const k = e.target.closest('[data-n]')?.dataset.n; if (!k || c.sheet() !== null || !$('modal').hidden) return; sfx.pop(); if (k === 'out') c.exit(); else if (k === 'deco') openUp(); else again(); }; document.body.append(menu); }
  const clear = () => { box?.remove(); menu?.remove(); curt?.remove(); box = menu = curt = null; };

  /* ---------- 이야기의 흐름 ---------- */
  function ask(k) {      // 새 바람: 아직 이루어지지 않은 것 가운데 고른다. 단계가 오르면 자리 수수께끼가 늘어난다
    const D = DREAM[k], n = [[2, 1], [3, 1], [3, 2]][lvl()], r = room(k), have = w => { const [t, id] = w.split(':'); if (t === 'c') return false; if (id !== undefined) return WANT[w][0].includes((t === 'w' ? r.wall : r.floor).live.split(':')[0]); return !isPut(w) && r.it.some(d => WANT[w][0].includes(d.k)); };
    const all = Object.keys(WANT), extra = mix(all.filter(w => !D[2].includes(w) && !isPut(w) && w[1] !== ':')), L1 = [...(r.n ? mix(D[2]) : [D[2][0], ...mix(D[2].slice(1))]), ...extra].filter(w => !have(w)), L2 = [...mix(D[3]), ...mix(Object.keys(PUT))], A = [], B = []; let wall = 0;
    for (const w of L1) { if (A.length >= n[0]) break; if (w[1] === ':') { if (wall && w[0] === wall) continue; wall = w[0]; } A.push(w); } for (const w of L2) { if (B.length >= n[1]) break; if (!B.includes(w)) B.push(w); } return [...A, ...B];
  }
  function tell(i) { const r = me(), q = r.q; r.at = i; tip = false; idle = 0; hold = 0; if (i >= q.length) return free(); phase = 'wish'; draw(); c.draw(); if (pal && !pal.sit) c.jump(pal); sfx.friend(2); const ok = test(q[i]); if (ok) { hold = 9; after(1.5, () => win(ok, '어, 벌써 되어 있네요! 고마워요!')); } }
  function free() { const r = me(); r.at = r.q.length; phase = 'free'; tip = false; hold = 0; draw(); c.draw(); if (!cheers) { cheers = 1; sfx.win(); for (const x of [-2.5, 0, 2.5]) burst(x, 2.4, .6, 12, 'star', undefined, 4.4); } h.say(pal, tr('우아, 제 꿈이 다 이루어졌어요!'), 3.4); }
  function win(ok, line) { hold = 1; idle = 0; const r = me(); r.ok = [...(r.ok || []), r.q[r.at]]; const o = ok.find(q => q.d); if (o && !used.includes(o.d.k)) used.push(o.d.k); sfx.friend(5); draw(); c.draw(); h.say(pal, tr(line || pick(['바로 이거예요! 고마워요!', '우아, 딱 제 마음이에요!', '정말 마음에 들어요!', '어떻게 알았어요? 최고예요!'])), 2.6); burst(pal.x, 1.7, pal.z, 12, 'heart', ['#ff6f91', '#ffb3c6', '#ffd24a'], 3, .18); if (o) use(o); else c.jump(pal); c.save(); after(2.3, () => { if (phase === 'wish') tell(me().at + 1); }); }
  function look() { if (phase === 'wish' && hold <= 0) { const r = me(), i = now(); if (i < r.at) return draw(); const ok = test(r.q[r.at]); if (ok) return win(ok); } draw(); }
  // 친구가 달려가서 새 물건을 써 본다
  function use(o) { if (!pal) return; if (pal.sit) h.up(pal); const r = o.d.r * X, [w, d] = half(o), k = (o.D.wall ? 0 : (o.d.r % 2 ? w : d)) + .6; act = { o, t: 0, x: clamp(o.d.x + (o.D.wall ? 0 : sin(r) * k), -3.7, 3.7), z: o.D.wall ? h.top() + 1.1 : clamp(o.d.z + cos(r) * k, h.top() + .7, 2.7) }; }
  function tryOut() { const { o } = act; act = null; pal.dash = 0; if (!h.items.includes(o)) return; const i = h.free(o, pal); if (o.D.seat && i >= 0) h.down(pal, o, i); else { h.react(o, !LOUD.test(o.d.k)); o.t = 0; c.jump(pal); } }

  function openUp() { menu?.remove(); menu = null; if (!box) strip(); c.openSheet('room'); draw(); }
  function again() { const r = me(); if (!r.q) { r.q = ask(kind); r.at = 0; cheers = 0; used = []; } c.save(); openUp(); tell(r.at); }
  function finish() {
    if (phase !== 'wish' && phase !== 'free') return; const n = me().q.length - fine(); sfx.pop(); if (n > 0) return modal(`${face(kind)}<h2>${tr('벌써 보여 줄까요?')}</h2><p>${tr('아직 못 들어준 바람이 {0}개 있어요.', n)}</p><div class="row"><button class="btn soft" data-k="yes">${tr('보여 줄래요')}</button><button class="btn" data-k="no">${tr('더 꾸미기')}</button></div>`, k => { if (k === 'yes' && h.live) reveal(); }); reveal();
  }
  function reveal() {      // 막이 내려오고, 셋 둘 하나, 짠!
    const good = fine(), all = me().q.length, k = cosy(), lv = clamp(all - 3, 0, 2), seen = me().q.flatMap(w => (met(w) || []).slice(0, 1)).filter(o => o.d); phase = 'show'; later = []; act = null; skip = false; if (c.sheet() !== null) c.closeSheet(); clear(); h.stopDance(); curt = document.createElement('div'); curt.id = 'ncurt'; curt.innerHTML = '<i></i><i></i><b></b>'; curt.onclick = () => { if (skip) { skip = false; later = []; act = null; shot(); } }; document.body.append(curt); requestAnimationFrame(() => curt?.classList.add('on')); sfx.rush();
    const num = s => { const b = curt?.querySelector('b'); if (!b) return; b.textContent = s; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }; ['셋', '둘', '하나'].forEach((s, i) => after(1 + i * .75, () => { num(tr(s)); sfx.click(); }));
    after(1, () => { if (pal.sit) h.up(pal, false); if (hero.sit) h.up(hero, false); Object.assign(pal, { x: -.75, z: 2.35, y: 0, a: 0, air: false, tx: -.75, tz: 2.35, wait: 60, dash: 0, tilt: 0 }); Object.assign(hero, { x: .75, z: 2.35, y: 0, a: 0, sp: 0, air: false, tilt: 0 }); });
    after(3.3, () => { num(tr('짠!')); curt.classList.remove('on'); curt.classList.add('gone'); sfx.win(); hero.cheer = 3; c.jump(pal); h.say(pal, tr('우아! 여기가 정말 제 방이에요?'), 2.6); for (const x of [-3, -1, 1, 3]) burst(x, 3, 1.4, 14, 'star', PAL, 5); skip = true; });
    const tour = mix(seen.filter((o, i) => seen.indexOf(o) === i)).slice(0, 3); tour.forEach((o, i) => after(5.6 + i * 2.5, () => { if (!h.items.includes(o)) return; use(o); h.say(pal, tr(['이것 좀 봐요! 너무 좋아요!', '이것도 제 거예요? 신난다!', '매일매일 쓸 거예요!'][i]), 2.2); })); after(6 + tour.length * 2.5, () => shot());
    function shot() { if (phase !== 'show') return; phase = 'snap'; if (pal.sit) h.up(pal, false); pal.dash = 0; Object.assign(pal, { x: -.7, z: 2.3, y: 0, a: 0, air: false, tilt: 0, tx: -.7, tz: 2.3, wait: 60, say: 0 }); if (hero.sit) h.up(hero, false); Object.assign(hero, { x: .7, z: 2.3, y: 0, a: 0, sp: 0, air: false, tilt: 0 }); hero.cheer = 2; after(.45, () => { const u = snap(); if (u) keepShot(kind, u); result(good, all, k, lv); }); }
  }
  // 방 전체를 사진 한 장으로
  function snap() { try { const r = c.renderer, d = r.domElement, k = d.width / innerWidth; r.render(c.scene, c.cam); const a = c.project(-4.6, 1.7, 0), b = c.project(4.6, 1.7, 0), w = min(innerWidth, (b[0] - a[0]) * 1.04), hh = w * .75, cx = (a[0] + b[0]) / 2, e = document.createElement('canvas'); e.width = 360; e.height = 270; e.getContext('2d').drawImage(d, clamp(cx - w / 2, 0, innerWidth - w) * k, clamp(a[1] - hh * .5, 0, max(0, innerHeight - hh)) * k, w * k, min(hh, innerHeight) * k, 0, 0, 360, 270); if (curt) { curt.classList.add('flash'); sfx.click(); } return e.toDataURL('image/jpeg', .8); } catch { return ''; } }
  function result(good, all, k, lv) {
    const r = me(), D = M(), full = good === all, n3 = full ? k > .995 ? 3 : 2 : 1, first = !r.n && full, pay = Math.round(PAY[lv] * (n3 === 1 ? .5 : n3 === 2 ? 1 : 1.3)) + (first ? 10 : 0); let gift = '', deco = null; r.best = max(r.best || 0, n3); delete r.q; delete r.at; delete r.ok; if (full) { r.n = (r.n || 0) + 1; D.n++; const q = prizes.find(q => q[1] <= D.n && !S.gift[DECOS[q[0]][3]]); if (q) deco = [q[0], tr(c.prize(q[0]))]; if (first) { const L = (used.length ? used : r.it.map(d => d.k)).filter(k => INDOOR[k] && !INDOOR[k].gift); if (L.length) { gift = pick(L); c.home(); S.room.box[gift] = (S.room.box[gift] || 0) + 1; } } }
    curt?.remove(); curt = null; S.love[kind] = (S.love[kind] || 0) + 1; c.did('nest'); c.addStars(pay); c.save(); sfx.cheer(); const u = album()[kind];
    modal(`<h2>${tr('{0}의 새 방', name(kind))}</h2>${u ? `<div class="polar nestpic"><img alt="" src="${u}">${before ? `<img class="bef" alt="" src="${before}">` : ''}</div>` : ''}${stars(n3)}<p>${tr(n3 === 3 ? '바람도 다 들어주고, 방도 아주 아늑해요!' : n3 === 2 ? '바람을 다 들어주었어요. 더 많이 꾸미면 별이 셋이에요!' : '방이 예뻐졌어요! 다음에는 바람도 모두 들어주세요.')}</p>${gift ? `<p class="sit2 ngift"><img alt="" src="${c.thumb('i', gift)}">${tr('고마워서 「{0}」 하나를 우리 집 상자에 넣어 주었어요!', tr(INDOOR[gift].name))}</p>` : ''}<p class="pay">${icon('star', 'star')}+${pay}</p><div class="row"><button class="btn soft" data-k="out">${tr('밖으로')}</button><button class="btn" data-k="stay">${tr('방에서 놀기')}</button></div>`, q => {
      const next = () => { if (!h.live) return; if (q === 'out') return c.exit(); clear(); phase = 'visit'; pal.wait = 1; below(); hint(tr('무엇이든 눌러 보고, 친구를 끌어서 앉혀 보세요.'), 4); }; if (deco) modal(`<h2>${tr('선물이에요!')}</h2><img alt="" src="${c.thumb('d', deco[0])}"><p>${tr('방을 {0}번 꾸며 준 기념으로 「{1}」 선물을 받았어요!', D.n, deco[1])}</p><button class="btn" data-k="x">${tr('좋아요')}</button>`, next); else next();
    });
  }

  // 방 앞쪽 바닥부터 지붕 아래까지, 그리고 양옆 벽이 빈 자리(가로 fw, 세로 fh, 위쪽 띠 up)에 다 들어오는 가장 가까운 거리
  let fitK = '', fitV = [30, 2]; function fitRoom(fw, fh, up, H) {
    const s = sin(.5), k = cos(.5), F = H / 2 / Math.tan(17 * Math.PI / 180), at = (y, z, d, ly) => { const a = y - ly, b = z + .2; return [(a * k - b * s) / (d - a * s - b * k) * F, F / (d - a * s - b * k)]; }; let y = 1.8, d = 9;
    for (; d < 70; d *= 1.03) { let lo, hi; for (let i = 0; i < 4; i++) { [lo] = at(-.12, 3.35, d, y); [hi] = at(4.25, -3.1, d, y); y += ((lo + hi) / 2 + up / 2) / F * d / k; } if (hi - lo < fh - up - 10 && 9.1 * at(0, 3.2, d, y)[1] < fw) break; } return [d, y];
  }

  /* ---------- 집(house.js)이 부르는 것 ---------- */
  const J = {
    get room() { return me(); }, get kind() { return kind; }, get song() { return DREAM[kind]?.[1] || 'cozy'; }, get phase() { return phase; }, get pal() { return pal; }, get now() { return me().q?.[me().at]; }, test: w => test(w), want: WANT, cosy: () => cosy(),
    begin() { clear(); later = []; act = null; pal = null; T = 0; before = ''; used = []; cheers = 0; tip = false; idle = 0; hold = 0; phase = me().q ? 'hello' : 'visit'; if (phase === 'visit') below(); },
    end() { clear(); later = []; act = null; pal = null; phase = ''; },
    ready(a) { pal = a; a.wish.hidden = true; const r = me(); if (phase === 'visit') { h.say(a, tr(pick(['놀러 와 줘서 고마워요!', '제 방이에요. 마음껏 놀아요!', '이 방에서 매일 좋은 꿈을 꿔요.'])), 3.2); c.jump(a); return; } a.wait = 30; const first = !r.it.length && !r.at; h.say(a, tr(first ? '여기가 제 방이에요. 텅 비었죠?' : '기다렸어요! 이어서 꾸며 줘요.'), 2.6); after(.5, () => { if (first) before = snap(); }); if (first) after(2.8, () => h.say(a, tr(DREAM[kind][0]), 3)); after(first ? 5.8 : 2.6, () => { a.wait = 1; openUp(); tell(min(r.at || 0, r.q.length)); }); },
    step(dt) {
      T += dt; if (hold > 0 && hold < 5) hold -= dt * .35; for (const q of [...later]) if ((q.t -= dt) <= 0 && later.includes(q)) { later.splice(later.indexOf(q), 1); if ($('modal').hidden || phase === 'show' || phase === 'snap') q.f(); else later.push({ t: .3, f: q.f }); }
      if (act && pal) { act.t += dt; pal.dash = 1; pal.tx = act.x; pal.tz = act.z; pal.wait = 3; if (hypot(pal.x - act.x, pal.z - act.z) < .5 || act.t > 2.2) tryOut(); }
      if (phase === 'wish' && hold <= 0 && c.sheet() === 'room' && (idle += dt) > 26 && !tip) { tip = true; draw(); c.draw(); }
    },
    changed(o, neu) { if (phase !== 'wish' && phase !== 'free') return; idle = min(idle, 12); const was = hold; look(); if (neu && o && hold <= 0 && was <= 0 && phase === 'wish' && Math.random() < .6) h.say(pal, tr(pick(['이것도 예뻐요!', '방이 점점 멋져져요!', '우아, 신기해요!'])), 1.8); },
    ask() { if (phase !== 'wish' && phase !== 'free') return; sfx.friend(2); if (pal && !pal.sit) c.jump(pal); tip = true; draw(); c.draw(); },
    glow(id, t) { if (!tip || phase !== 'wish') return false; const w = me().q[now()], [a, b] = w.split(':'); if (b !== undefined) return a === t && WANT[w][0].includes(id); return !t && w !== 'dance' && WANT[w][0].includes(id) && !(isPut(w) && test2(w)); },
    tab(t) { if (!tip || phase !== 'wish') return false; const w = me().q[now()], [a, b] = w.split(':'); if (b !== undefined) return a === t; return w !== 'dance' && !(isPut(w) && test2(w)) && WANT[w][0].some(k => INDOOR[k].t === t && !(isPut(w) && of([k]).length)); },
    closed() { if (phase === 'wish' || phase === 'free') { box?.remove(); box = null; below(); } },
    // 방 전체가 다 보이게: 위쪽 띠와 아래(옆) 꾸미기 창 사이에 딱 맞춘다
    view(l, e, tall) {
      const on = c.sheet() === 'room'; if (!on && phase === 'visit' || !on && /^(wish|free)$/.test(phase)) return false; const w = innerWidth, H = innerHeight, q = $('sheet'); if (topT <= 0) { topT = 9; topY = box ? box.getBoundingClientRect().bottom : 0; } topT--;
      const sh = on && tall ? q.offsetHeight : 0, sw = on && !tall ? q.offsetWidth : 0, up = on ? topY : 0, key = [w, H, sh, sw, up | 0].join(); if (key !== fitK) { fitK = key; fitV = fitRoom(w - sw, H - sh, up, H); } const [d, y] = fitV; l.set(0, y, -.2); e.set(0, y + sin(.5) * d, -.2 + cos(.5) * d); return true;
    },
  };

  /* ---------- 마을에서: 문 두드리기와 부탁 안내판 ---------- */
  const go = (k, fresh) => { kind = k; const r = room(k); if (fresh && !r.q) { r.q = ask(k); r.at = 0; } c.save(); c.enter(); }, state = k => { const r = M().h[k]; return r?.q ? r.n || r.at || r.it.length ? 'half' : 'new' : r?.n ? 'done' : r?.it?.length ? 'done' : 'new'; };
  function door(k) { const s = state(k), u = album()[k], n = M().h[k]?.best || 0; modal(`${s === 'done' && u ? `<div class="polar nestpic"><img alt="" src="${u}"></div>${stars(n)}` : `<img alt="" src="${c.thumb('a', k)}">`}<h2>${tr('{0}의 집', name(k))}</h2><p>${tr(s === 'done' ? '덕분에 방이 정말 멋져졌어요! 놀러 올래요?' : s === 'half' ? '방을 꾸미다 말았어요. 이어서 해 줄래요?' : '새집으로 이사 왔는데 방이 텅 비었어요. 같이 꾸며 줄래요?')}</p><div class="row"><button class="btn soft" data-k="x">${tr('다음에')}</button>${s === 'done' ? `<button class="btn soft" data-k="new">${tr('다시 꾸미기')}</button>` : ''}<button class="btn" data-k="${s === 'done' ? 'see' : 'new'}">${tr(s === 'done' ? '놀러 가기' : '방 꾸며 주기')}</button></div>`, q => { if (q === 'new') go(k, true); else if (q === 'see') go(k); }); }
  function todays() { const kin = c.kin().filter(k => DREAM[k]), L = kin.length ? kin : ['rabbit'], d = dayNo(), key = k => { let x = d * 131 + 7; for (const q of k) x = Math.imul(x ^ q.charCodeAt(0), 0x5bd1e995) >>> 0; return (state(k) === 'half' ? 0 : state(k) === 'new' ? 1 : 2) + x / 4294967296 * .99; }; return [...L].sort((a, b) => key(a) - key(b)).slice(0, 3); }
  function card() {
    sfx.pop(); const L = todays(), D = M(), q = prizes.find(q => q[1] > D.n), done = Object.keys(D.h).filter(k => ANIMALS[k] && album()[k]);
    const show = () => modal(`<h2>${tr('친구 방 꾸며 주기')}</h2><p class="rl">${tr('친구의 바람을 듣고 가구를 골라 방을 꾸며 줘요. 가구는 모두 공짜예요!')}</p><div class="todo nestl">${L.map(k => `<button data-k="k:${k}" class="${state(k) === 'done' ? 'ok' : ''}"><img alt="" src="${c.thumb('a', k)}"><span>${name(k)}<small>${tr(DREAM[k][0])}</small></span><em>${state(k) === 'done' ? icon('heart', 'heart') : icon('house')}</em></button>`).join('')}</div>${done.length ? `<div class="nalb">${done.map(k => `<button data-k="k:${k}" aria-label="${tr('{0}의 집', name(k))}"><img alt="" src="${album()[k]}"></button>`).join('')}</div>` : ''}${q ? `<p class="sit2">${tr('방을 {0}번 더 꾸며 주면 선물 「{1}」!', q[1] - D.n, tr(DECOS[q[0]][0]))}</p>` : ''}<button class="btn soft" data-k="x">${tr('닫기')}</button>`, k => { if (k?.startsWith('k:')) setTimeout(() => door(k.slice(2)), 0); });
    if (c.loaded(L)) show(); else c.need(L).then(show);
  }
  return { J, card, door, state, todays, go, set house(q) { h = q; }, get kind() { return kind; }, get album() { return album(); } };
}
