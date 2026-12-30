// 큰 마을: 마당 밖으로 이어지는 길, 가게 거리, 호수, 텃밭, 놀이동산, 모험 광장, 친구네 골목. 어디든 걸어가거나 지도를 눌러 간다
import { SCR } from '../size.js';
import * as THREE from '../vendor/three.module.min.js';
import { MAT, decoMesh } from '../models.js';
import { land } from '../lush.js';
import { tr } from '../lang.js';
import { wideOf, rnd, clamp, mix, pick } from '../adv/kit.js';
import { makeHead, bodyGeo, hullGeo, NECK } from './tort.js';
import { hillGeo, hillMat, fuse, block, half, thinFlower, lightShade, mark, shopGeo, homeGeo, nameGeo, postGeo, bigSign, padStone } from './art.js';
import { makeShrubs } from './shrub.js'; import { makeLake } from './lake.js'; import { FISHPRIZE } from './fish.js';
import { makeFarm } from './farm.js'; import { boardGeo } from './nestart.js'; import { standGeo, rugGeo, rugMat } from './fashionart.js';
import { makeStage } from './stage.js'; import { cartGeo } from '../style/stand.js'; import { makeFair } from './fair.js';
import { makeTodo } from './todo.js'; import { makeMate } from './mate.js'; import { makeParty } from './party.js'; import { makeDerby } from './derby.js'; import { makeFest, FESTSAY } from './fest.js'; import { makeSnow } from './snow.js'; import { makeKite } from './kite.js'; import { makeFire } from './fire.js'; import { makeLeaf } from './leaf.js'; import { makeHello } from './hello.js'; import { makeFly } from './fly.js';
const { sin, cos, hypot, abs, min, max, PI, atan2 } = Math, TAU = PI * 2;
// 모험 광장에 서 있는 모험들. 기념품 모양이 그대로 커다란 조형물이 된다: [모험, 기념품, 크기]
const RIDES = [['sled', 'g_sled', 1.5], ['balloon', 'g_balloon', 1.55], ['coaster', 'g_coaster', 1.25], ['kart', 'g_kart', 1.3], ['whale', 'g_whale', 1.5], ['sea', 'g_sea', 1.4], ['bean', 'g_bean', 1.5], ['show', 'g_show', 1.35], ['crayon', 'g_crayon', 1.6]];
// 가게와 자리를 지키는 친구: [친구, 모자와 목도리, 할 말들]
const STAFF = {
  dress: ['cat', { h: 'beret', hc: 0, n: 'tie', nc: 0 }, ['어서 와! 새 옷이 가득 들어왔어.', '거울 앞에서 빙글 돌아 봐!', '오늘 날씨엔 어떤 옷이 어울릴까?', '안 사도 괜찮아. 마음껏 입어 봐!']],
  deco: ['hamster', { h: 'straw', hc: 3 }, ['마당에 무엇을 놓을까?', '꽃 한 송이만 놓아도 기분이 달라져.', '새 물건은 마을 등급이 오르면 들어와!', '나는 울타리 고르는 게 제일 재밌어.']],
  post: ['duck', { n: 'scarf', nc: 0 }, ['편지 왔어요, 편지!', '친구들이 네 답장을 기다려.', '부탁을 들어주면 선물이 와!', '오늘도 편지가 한 가방이야.']],
  dex: ['hedgehog', { n: 'tie', nc: 4 }, ['거북 박물관에 온 걸 환영해!', '방울을 탔던 물고기들이 큰 수조에 놀러 와 있어.', '공룡 뼈를 맞춰 볼래? 아주 커다래!', '손님들이 너를 기다리고 있어!']],
  lake: ['turtle', { h: 'straw', hc: 1 }, ['천천히, 노란 띠에 닿을 때까지 불면 돼.', '밤에만 나오는 물고기도 있단다.', '큰 물고기는 방울을 여러 겹 불어야 해.', '물고기들은 하늘 구경을 아주 좋아한단다.', '방울 대회에 나가 볼래? 안내판을 눌러 봐!', '저 커다란 박물관 말이지, 사실은 우리 할아버지란다!']],
  farm: ['squirrel', { h: 'straw', hc: 0 }, ['씨앗을 심고 물을 주면 쑥쑥 자라!', '게임을 꺼도 채소는 계속 자라.', '다 자라면 반짝반짝 빛이 나.', '친구가 좋아하는 채소를 선물해 봐!']],
  fair: ['puppy', { h: 'party', hc: 2 }, ['놀이동산에 온 걸 환영해!', '관람차에 타면 온 마을이 보여!', '인형 뽑기, 자신 있어?', '오늘은 무슨 놀이부터 할까?']],
  shop: ['fox', { h: 'beret', hc: 3, n: 'scarf', nc: 2 }, ['반짝반짝 새 물건이 왔어요!', '오늘의 물건은 별을 조금만 받아요!', '사기 전에 꼭 해 보고 골라요.', '내일은 또 다른 물건이 와요.']],
  fest: ['deer', { n: 'scarf', nc: 0 }, FESTSAY],
  fash: ['sheep', { h: 'flower', hc: 0, n: 'tie', nc: 2 }, ['패션쇼를 보러 왔니?', '심사위원의 바람을 잘 들어 봐!', '네 사진이 잡지 표지가 된대!', '빌려 입는 옷은 공짜야. 마음껏 골라 봐!']],
  plaza: ['seal', { h: 'party', hc: 1, n: 'tie', nc: 2 }, ['모험을 떠날 준비 됐니?', '커다란 조형물마다 모험이 숨어 있어!', '별 셋을 다 모으면 최고야!', '모험을 끝내면 기념품을 받을 수 있어.']],
};
export const NAMES = { yard: '우리 집', dress: '옷 가게', deco: '꾸미기 가게', post: '우체국', dex: '거북 박물관', lake: '방울 호수', farm: '텃밭', fair: '놀이동산', plaza: '모험 광장', homes: '친구네 골목', picnic: '소풍 숲', camp: '별빛 야영장', shop: '반짝 가게', stage: '선물 극장', fest: '계절 광장', fash: '패션쇼 무대', nest: '친구 부탁판' };

export function makeTown(c) {
  const { S, $, hero, hint, sfx, burst, icon, modal, input, turn, goto, jump, addAnimal, drawAnimal, bubble, putTag, project } = c;
  let crewIn = null, viewT = 0, lift = 0, R = 17, L = 44, Q = 25, live = false, roads = [], samp = [], hard = [], spots = [], staff = [], tags = [], walk = null, w = 0, zone = '', act = null, back = null, intro = 0, seen = 0, wide = 0, pic = null, picCam = null, T = 0, own = [], far = [], farT = 0, zoom = 1, lean = [0, 0, 0], woods = [], moved = 0, stuck = 0, lastTag = 0;
  const at = {}, parts = {};
  const shrubs = makeShrubs(c, { at, hero, sfx, burst });
  const ctx = { ...c, at, others: () => busy(), crew: () => staff, nameAt: k => NAMES[k], yardFree: (x, z) => c.village.solidList().every(s => hypot(s.x - x, s.z - z) > s.r + .5), flyable: () => fly.can(), flyUp: () => fly.rise(), front: [], get R() { return R; }, get L() { return L; }, get far() { return w; }, trees: () => woods, spots: { every: f => spots.every(f), find: id => spots.find(q => q.id === id) }, open: (x, z) => open(x, z), road: (x, z) => { let d = 1e9; for (const P of samp) for (const [a, b] of P) { const e = hypot(a - x, b - z); if (e < d) d = e; } return d; }, busy: () => busy(), get time() { return T; }, get hard() { return hard; }, add: o => (c.world().add(o), o), did: (t, n) => { todo.did(t, n); hello.did(t); if (/^(fish|crop|ride|talk)$/.test(t)) c.quest(t, n || 1); }, staffOf: k => staff.find(q => q.job === k), intro: () => intro, ride: () => fair.board('wheel'), riding: () => fair.ride, rideLead: (q, dt) => fair.lead(q, dt), guide: () => hello.guide(), tour: () => hello.left, resume: () => hello.resume(), todoUi: () => todo.ui(true), keepIn: (d, x, z, y) => keepIn(d, x, z, y), walking: () => !!walk, stopWalk: () => { walk = null; }, place: s => { spots.push(s); return s; }, goTo: (...a) => goTo(...a), goFarm: (x, z, f) => goTo(x, z, f, PI / 2), visit: k => visit(k), get lake() { return parts.lake; }, get farm() { return parts.farm; }, get flags() { return parts.fest.flags; }, booths: () => ['claw', 'cans', 'mole'].filter(k => c.END[k]).length, bday: () => party.due() ? S.party.who : '', fishGift: n => { const q = FISHPRIZE.find(q => q[1] === n); return q ? `<p>${tr('물고기 {0}가지! 선물 「{1}」, 꾸미기에서 놓아 보세요.', n, tr(c.prize(q[0])))}</p>` : ''; } };
  ctx.perch = () => derby.busy || party.busy ? null : lake.perch();
  const lake = parts.lake = makeLake(ctx), farm = parts.farm = makeFarm(ctx), fair = parts.fair = makeFair(ctx), stage = parts.stage = makeStage(ctx), mate = parts.mate = makeMate(ctx), party = parts.party = makeParty(ctx), derby = parts.derby = makeDerby(ctx), fest = parts.fest = makeFest(ctx), snow = parts.snow = makeSnow(ctx), kite = parts.kite = makeKite(ctx), fire = parts.fire = makeFire(ctx), leaf = parts.leaf = makeLeaf(ctx), hello = parts.hello = makeHello(ctx), fly = parts.fly = makeFly(ctx), todo = makeTodo(ctx), mods = [fly, hello, snow, kite, fire, leaf, fest, derby, lake, farm, fair, stage, party, mate];

  /* ---------- 자리 잡기 ---------- */
  const p8 = (k, d = Q) => [sin(k * PI / 4) * d, -cos(k * PI / 4) * d];
  function plan(r) {
    R = r; Q = R + 8; L = R + 27; const curve = k => { const a = p8(k), b = p8(k + 1), m = p8(k + .5, Q / cos(PI / 8)); return [...a, ...m, ...b]; };
    Object.assign(at, { lake: [-(R + 17.8), 1], farm: [R + 17.6, .5], fair: [0, -(R + 16)], plaza: [0, R + 15], dress: [-(R - 3.2), -4.8], post: [-(R + 2.6), -4.8], deco: [R - 3.2, -4.8], dex: [R + 2.6, -4.8], picnic: p8(5, Q + 5), camp: p8(3, Q + 5), homes: p8(1, Q + 1), yard: [0, 4.5], shop: p8(3.5, R + 2.6), stage: p8(4.5, R + 1.6), fest: p8(7.25, R + .8), fash: p8(.75, R + .8), nest: p8(1.12, Q - 2.9) });
    roads = [...Array(8).keys()].map(curve); roads.push([0, -2, 0, 4, 0, Q], [-1.5, 3, -R * .55, 3.4, -Q, 0], [1.5, 3, R * .55, 3.4, Q, 0], [1.5, 3.4, 9.6, -6.5, 0, -Q], [0, -Q, 0, -Q - 4, 0, -(R + 15)], [0, Q, 0, Q + 3, 0, R + 15], [Q, 0, Q + 3, 0, R + 17, .5], [-Q, 0, -Q - 2, 1, -(R + 11), 1], [...p8(5), ...p8(5, Q + 2), ...p8(5, Q + 4)], [...p8(3), ...p8(3, Q + 2), ...p8(3, Q + 4)], [...p8(7.25), ...p8(7.25, Q - 2), ...p8(7.25, R + 4)], [-2.2, 3, -7, .5, at.fest[0] + .8, at.fest[1] + 4.4], [2.2, 3, 8.6, .5, at.fash[0], at.fash[1] + 4.6], [...p8(.75), ...p8(.75, Q - 2), at.fash[0] + 4, at.fash[1] + .6]);
    samp = roads.map(p => Array.from({ length: 25 }, (_, i) => { const t = i / 24, s = 1 - t; return [s * s * p[0] + 2 * s * t * p[2] + t * t * p[4], s * s * p[1] + 2 * s * t * p[3] + t * t * p[5]]; }));
    const circles = [[at.lake, 8.8], [at.farm, 6.6], [at.fair, 8.6], [at.plaza, 7.4], [at.picnic, 5.6], [at.camp, 3.2], [at.fest, 5.6], [at.fash, 4.9]];
    const big = [...circles.map(([[x, z], r], i) => ({ x, z, r: r + (i === 2 ? 2.6 : 1) })), ...['dress', 'post', 'deco', 'dex'].map(k => ({ x: at[k][0], z: at[k][1] + .4, r: 3 })), ...homeAt().map(h => ({ x: h[0], z: h[1] + .4, r: 3.4 })), ...ridesAt().map(q => ({ x: q[0], z: q[1], r: 2.4 })), { x: at.shop[0], z: at.shop[1] + .4, r: 3 }, { x: at.stage[0], z: at.stage[1] + 1.2, r: 4 }, { x: at.nest[0], z: at.nest[1] + .4, r: 1.9 }, { x: at.fair[0] - 2.4, z: at.fair[1] - 9.6, r: 6 }];
    return { L, paths: roads, spots: [{ x: 0, z: 3, r: 3 }, { x: at.fair[0], z: at.fair[1], r: 8 }, { x: at.fair[0] - 2.4, z: at.fair[1] - 9.4, r: 5.4 }, { x: at.plaza[0], z: at.plaza[1], r: 5.6 }, { x: at.lake[0], z: at.lake[1], r: 8.2 }, { x: at.farm[0], z: at.farm[1], r: 5.8 }, { x: at.picnic[0], z: at.picnic[1] + .8, r: 4.4 }, { x: at.camp[0], z: at.camp[1], r: 2.6 }, { x: at.fest[0], z: at.fest[1], r: 4.8 }, { x: at.shop[0], z: at.shop[1] + 1.6, r: 2.8 }, { x: at.stage[0], z: at.stage[1] + 2.6, r: 3.6 }],
      // 나무와 돌이 서도 되는 자리. 길과 놀 곳은 비우고, 그 앞(카메라 쪽)도 나무를 비워 가리지 않게 한다
      ok(x, z, r) {
        const tree = r >= 1.7; if (hypot(x, z - 2) < R - 4 + r || hypot(x, z) > L - 1) return false; if (tree && abs(x) < 8.5 && z < 0 && z > -Q - 3) return false; if (z > R * .45 && tree && abs(x) < 7) return false;
        for (const q of big) { const dx = x - q.x, dz = z - q.z; if (hypot(dx, dz) < q.r + r || (tree && abs(dx) < q.r && dz > 0 && dz < q.r + 5)) return false; }
        for (const P of samp) for (const [a, b] of P) { const dx = x - a, dz = z - b; if (dx * dx + dz * dz < (1.7 + r) ** 2 || (tree && abs(dx) < 1.9 && dz > 0 && dz < 6)) return false; } return true;
      },
      taken: [...samp.flat().filter((_, i) => i % 2 === 0).map(([x, z]) => ({ x, z, r: 1.95 })), ...circles.map(([[x, z], r]) => ({ x, z, r: r + .3, big: 1 })), ...['dress', 'post', 'deco', 'dex'].map(k => ({ x: at[k][0], z: at[k][1], r: 2.6 })), ...homeAt().map(h => ({ x: h[0], z: h[1], r: 2.8 })), ...ridesAt().map(q => ({ x: q[0], z: q[1], r: 2.4 })), { x: at.shop[0], z: at.shop[1] + .8, r: 3.2 }, { x: at.stage[0], z: at.stage[1] + 1.6, r: 4.6 }, { x: at.nest[0], z: at.nest[1] + .5, r: 2 }, { x: at.lake[0] + 2.4, z: at.lake[1] + 9.2, r: 1.5 }, { x: at.fair[0] - 2.4, z: at.fair[1] - 9.4, r: 5.6, big: 1 }],
      // 집과 가게 아래의 그늘
      shade: [...['dress', 'post', 'deco', 'dex'].map(k => [at[k][0], at[k][1], 3.6, 1.9, .46]), ...homeAt().map(h => [h[0], h[1], 3.6, 1.9, .46]), [at.shop[0], at.shop[1], 2.6, 1.5, .4], [at.stage[0], at.stage[1], 4.4, 2.4, .42], [at.fash[0], at.fash[1] - 2.3, 4.2, 2, .4], [at.nest[0], at.nest[1], 1.7, .8, .36]] };
  }
  // 친구네 집 여섯: 북동쪽 셋, 북서쪽 셋
  function homeAt() { return [-1.5, -1.02, -.55, .55, 1.02, 1.5].map(k => [...p8(k, Q + (abs(k) === 1.02 ? 6.2 : 5.6)), -k * .18]); }
  function ridesAt() { return RIDES.map((q, i) => { const a = (40 + i * 35) * PI / 180, d = 8.6; return [at.plaza[0] + sin(a) * d, at.plaza[1] - cos(a) * d, ...q, -sin(a) * .5]; }); }

  /* ---------- 시작 ---------- */
  function start(wood) {
    live = true; hard = []; spots = []; staff = []; old = null; tags = []; own = []; walk = null; zone = ''; act = null; pic = null; worn = 0; w = 0; woods = wood.trees.flat(); const W0 = c.world(), S1 = 1.35;
    hard.push(...wood.trees.flat().map(p => ({ x: p.x, z: p.z, r: .5 * p.s })), ...wood.props[0].map(p => ({ x: p.x, z: p.z, r: .55 })));
    // 가게 넷
    for (const [k, [x, z]] of ['dress', 'post', 'deco', 'dex'].map(k => [k, at[k]])) { const m = block([[shopGeo(k), x, z, 0, S1]], .16); W0.add(m); if (k === 'dex') gramps(x, z, S1); for (const [a, b, r] of k === 'dex' ? [[-1.45, -.6, 2], [1.45, -.6, 2], [0, -.95, 2.5], [-2.2, 1.7, .6], [-1.05, 1.9, .5], [1.05, 1.9, .5], [0, 2.85, .5], [2, 1.7, .6], [2.9, 1, .85], [3.5, 1.5, .7]] : [[-1, -.3, 1.35], [1, -.3, 1.35], [0, -.3, 1.5], [-1.35, 2.55, .42], [1.35, 2.55, .42]]) hard.push({ x: x + a, z: z + b, r }); spots.push({ id: k, x, z: z + (k === 'dex' ? 4.2 : 3.1), r: 2.1, y: 2.5, m, tx: x, tz: z, h: 3.4, label: { dress: '옷 보기', deco: '꾸미기 물건 보기', post: '편지 보기', dex: '들어가기' }[k], icon: { dress: 'dress', deco: 'house', post: 'mail', dex: 'door' }[k], name: NAMES[k], run: () => { sfx.knock(2); k === 'dex' ? c.museum() : c.openSheet({ dress: 'closet', deco: 'deco', post: 'mail' }[k]); } }); }
    // 패션쇼 야외 무대
    { const [x, z] = at.fash, m = block([[standGeo(), x, z, 0, 1]], .14), rug = new THREE.Mesh(rugGeo(), rugMat()); rug.position.set(x, 0, z); rug.receiveShadow = true; W0.add(m, rug); for (const q of [-2.4, -1.2, 0, 1.2, 2.4]) hard.push({ x: x + q, z: z - 2.3, r: 1.15 }); for (const s of [1, -1]) for (const q of [-.1, 1.5]) hard.push({ x: x + s * 2.5, z: z + q, r: .42 }); spots.push({ id: 'fash', x, z: z + 1.6, r: 2.4, y: 3, m, tx: x, tz: z - 2, h: 4.4, label: '패션쇼 하기', icon: 'dress', name: NAMES.fash, run: () => { sfx.friend(3); c.fashion(); } }); }
    // 친구 방 꾸며 주기 부탁판
    { const [x, z] = at.nest, m = block([[boardGeo(), x, z, 0, 1.08]], .14); W0.add(m); for (const q of [-1.1, 0, 1.1]) hard.push({ x: x + q, z, r: .42 }); spots.push({ id: 'nest', x, z: z + 1.7, r: 1.9, y: 2.6, m, tx: x, tz: z, h: 3.2, label: '부탁 보기', icon: 'heart', name: NAMES.nest, run: () => c.nest.card() }); }
    // 친구네 집: 만난 친구가 이사 온다
    { const [x, z] = at.shop, m = block([[cartGeo(), x, z, .06, 1.12]], .13); W0.add(m); for (const q of [-1.1, 0, 1.1, 2.2]) hard.push({ x: x + q, z: z + (q > 2 ? .5 : 0), r: q > 2 ? .6 : 1.2 }); spots.push({ id: 'shop', x, z: z + 2.7, r: 2.1, y: 2.5, m, tx: x, tz: z, h: 3.5, label: '구경하기', icon: 'gift', name: NAMES.shop, run: () => { sfx.friend(3); c.openSheet('shop'); } }); }
    const kin = c.kin(), bits = []; homeAt().forEach(([x, z, a], i) => { const k = kin[i], g = homeGeo(i); bits.push([g, x, z, a, S1]); bits.push([nameGeo(), x + cos(a) * 1.9 + sin(a) * 2.6, z + 2.6, a, 1]); for (const q of [-1, 0, 1]) hard.push({ x: x + q * cos(a), z: z - q * sin(a) - .3, r: 1.4 }); spots.push({ id: 'home' + i, x: x + sin(a) * 3, z: z + 3, r: 1.9, y: 2.3, tx: x, tz: z, h: 3.2, label: '문 두드리기', icon: 'door', name: k ? c.nameOf(k) : tr('빈집'), raw: 1, run: () => knock(i, k, x + sin(a) * 2.2, z + 2.3) }); });
    for (let i = 0; i < bits.length; i += 4) W0.add(block(bits.slice(i, i + 4), .17));
    // 모험 광장
    const stone = padStone(); own.push(stone); const P1 = [], P2 = [], P3 = [], seen = (x, z) => abs(x - at.stage[0]) < 6 && z > at.stage[1]; ctx.front.length = 0; ridesAt().forEach(([x, z, id, g, s, a], i) => { const m = decoMesh(g), P = seen(x, z) ? P3 : i % 2 ? P1 : P2; P.push([stone, x, z, a, 1.02]); P.push([m.geometry, x, z, a, s, .14]); hard.push({ x, z, r: 1.55 }); spots.push({ id, x: x - sin(a * 2) * 1.2, z: z < at.plaza[1] - 4 ? z + 2 : z + (at.plaza[1] > z ? 1.4 : -1.6), r: 2, y: 3, tx: x, tz: z, h: 2.6, name: c.ADV[id].name, raw: 1, label: '모험 하기', icon: 'star', run: () => { c.adv(id); } }); });
    for (const P of [P1, P2, P3]) if (P.length) { const m = block(P); W0.add(m); if (P === P3) ctx.front.push(m); } { const [x, z] = [at.plaza[0] - 3.6, at.plaza[1] - 5]; const sg = block([[bigSign(), x, z, .25, 1.1]]); W0.add(sg); if (seen(x, z)) ctx.front.push(sg); hard.push({ x: x - 1, z, r: .5 }, { x: x + 1, z, r: .5 }, { x, z, r: .5 }); spots.push({ id: 'signs', x, z: z + 1.5, r: 1.8, y: 2.8, tx: x, tz: z, h: 1.6, name: tr('모험 안내판'), raw: 1, label: '모든 모험 보기', icon: 'star', run: () => { c.openSheet('map'); } }); }
    // 갈림길 표지판
    const arms = { 0: [['star', 1, '#ff9fc0'], ['paw', -1, '#a9c6f5']], 2: [['crop', 1, '#9bdc8f'], ['star', -1, '#ffd98a']], 4: [['star', 1, '#ff9fc0'], ['map', -1, '#ffd98a']], 6: [['fish', -1, '#8fd0f5'], ['map', 1, '#ffd98a']] }; for (const k in arms) { const [x0, z] = p8(+k, Q - 2.3), x = x0 + (k === '2' ? .7 : 0), o = k === '2' ? -2.7 : k % 4 ? 2.6 : 0; W0.add(block([[postGeo(arms[k]), x + (o ? 0 : 2.6), z - o * 1.1, 0, 1]])); hard.push({ x: x + (o ? 0 : 2.6), z: z - o * 1.1, r: .3 }); }
    // 길가의 등불과 쉼터
    const lamps = [], lamp = decoMesh('lamp').geometry; for (let k = 0; k < 16; k++) { const a = k + .5, [x, z] = p8(a / 2, Q + (k % 2 ? 2 : -2)); lamps.push({ x, z, s: 1.1, a: 0 }); hard.push({ x, z, r: .22 }); } ctx.lamps = lamps; c.scatter(lamp, MAT.soft, lamps, true);
    { const [u, v] = at.camp, d = k => decoMesh(k).geometry; W0.add(block([[d('tent'), u - .6, v - 1.4, .25, 1.55], [d('mushroom'), u + 1.9, v + .4, 0, 1], [d('mushroom'), u - 1.9, v + 1.3, 1, .9], [d('lamp'), u + 2.6, v - 1.6, 0, 1.1]])); hard.push({ x: u - .6, z: v - 1.4, r: 1.6 }, { x: u + 1.9, z: v + .4, r: .4 }); }
    for (const m of mods) m.start();
    shrubs.start(R, L, (x, z, r) => open(x, z) && ctx.road(x, z) > r && spots.every(q => hypot(q.x - x, q.z - z) > 2.4) && hypot(x - at.shop[0], z - at.shop[1]) > 4);
    // 멀어지면 가볍게 그릴 것들: 덩어리와 나무 묶음
    far = []; W0.updateMatrixWorld(true); W0.traverse(o => { const add = (lim, f, b = o.boundingSphere) => far.push({ x: b.center.x, z: b.center.z, r: b.radius, lim, f, on: 1 }), swap = lo => { const hi = o.geometry; return v => { o.geometry = v ? hi : lo; }; }; if (o.userData.near) add(28, o.userData.near, o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld)); else if (o.isInstancedMesh && o.material === MAT.flower) add(20, swap(thinFlower(o.geometry))); else if (o.isInstancedMesh && o.geometry.userData.core) { if (o.castShadow) lightShade(o); const hi = o.geometry, mid = half(hi), low = half(hi, 2); let a = 1, b = 1; const put = () => { o.geometry = a ? hi : b ? mid : low; }; add(18, v => { a = v; put(); }); add(38, v => { b = v; put(); }); } else if (o.isInstancedMesh && o.geometry.index?.count > 1500 && o.count) { o.boundingSphere ?? o.computeBoundingSphere(); add(24, swap(thinFlower(o.geometry, .13))); } }); farT = 0;
    { const m = new THREE.Mesh(hillGeo(L, R + 2, ...c.hills()), hillMat()); own.push(m.geometry); m.receiveShadow = false; W0.add(m); const K = c.treeKinds(); K.forEach((g, i) => c.scatter(half(g, 2), MAT.sway, m.geometry.userData.tree.filter((p, j) => j % K.length === i), false)); }
    // 자리를 지키는 친구들
    const here = W0, seat = { dress: [2.3, 3.2], deco: [-2.3, 3.2], post: [2.3, 3.2], dex: [-2.3, 3.2], lake: [6.6, 7.2], farm: [-6.3, 3.2], fair: [-2.9, 9.6], shop: [-2.9, 1.5], plaza: [3.4, -4.6], fest: [4.5, 2.1], fash: [-2.9, 3.2] }, need = Object.values(STAFF).map(q => q[0]); const come = () => { if (c.world() !== here) return; for (const k in STAFF) { const [kind, , say] = STAFF[k], [x, z] = [at[k][0] + seat[k][0], at[k][1] + seat[k][1]], a = addAnimal(kind, x, z, { look: STAFF[k][1] }); a.a = a.face = atan2(-seat[k][0] * .4, 3); a.tag = bubble(''); a.tag.classList.add('talk'); a.say = 0; a.L = say[c.season()] || say; a.line = Math.random() * a.L.length | 0; a.job = k; staff.push(a); hard.push({ x, z, r: .5 }); } }; crewIn = c.loaded(need) ? come() : c.need(need).then(come);
    for (const s of spots) { s.tag = bubble(''); s.tag.className = 'tag spot'; s.tag.textContent = s.raw ? s.name : tr(s.name); }
    if (back) { hero.x = back.x; hero.z = back.z; hero.a = back.a; back = null; wide = 0; settleW(); } else { wide = 1; if (!seen) { seen = 1; intro = 2.9; } }
    todo.start(); hud();
  }
  function stop() { if (!live) return; fly.ground(); back = w > .5 ? fair.ride ? { x: fair.ride.back[0], z: fair.ride.back[1], a: 0 } : { x: hero.x, z: hero.z, a: hero.a } : null; live = false; for (const m of mods) m.stop?.(); $('act').hidden = $('mini').hidden = $('bTodo').hidden = true; document.body.classList.remove('stroll', 'fishing', 'title', 'acting', 'town'); own.forEach(g => g.dispose()); own = []; }
  function knock(i, k, x, z) { sfx.knock(); setTimeout(() => sfx.knock(2), 220); if (!k) return hint(tr('빈집이에요. 모험에서 새 친구를 만나면 이사 와요!'), 4); const a = c.homeA().find(q => q.kind === k); todo.did('talk'); if (a && mate.isMate(a)) { a.face = 2; a.say = 3; jump(a); a.tag.textContent = tr('여기 우리 집이에요!'); a.tag.classList.add('talk'); sfx.friend(4); } else if (a) { a.x = x; a.z = z; a.tx = x; a.tz = z + .6; a.wait = 5; jump(a); a.say = 5; a.tag.textContent = tr(pick(['똑똑! 누구세요? 아, 너구나!', '놀러 와 줘서 고마워!', '마침 심심했는데 잘 왔어!'])); a.tag.classList.add('talk'); burst(x, 1.6, z, 10, 'heart', ['#ff6f91', '#ffb3c6'], 2.8, .18); sfx.friend(4); } setTimeout(() => { if (live && !busy() && $('modal').hidden && c.sheet() === null) c.nest.door(k); }, 620); }

  /* ---------- 거북 할아버지: 자다가 가까이 가면 눈을 뜨고 바라본다 ---------- */
  let old = null;
  const OLDSAY = ['허허, 어서 오렴. 내 등딱지 안이 박물관이란다.', '드르렁… 응? 안 잤단다!', '나는 삼백 살이란다. 그래도 아직 튼튼하지!', '등 위의 꽃밭은 바람이 심어 주었단다.', '네가 만난 친구들 덕분에 옛일이 새록새록 떠오르는구나.'];
  function gramps(x, z, S1) {
    c.world().add(block([[bodyGeo(), x, z, 0, S1], [hullGeo(), x, z, 0, S1]], .16, MAT.hide)); const h = makeHead(MAT.hide), [a, b, d, r, s] = NECK; h.g.position.set(x + a * S1, b * S1, z + d * S1); h.g.rotation.y = r; h.g.scale.setScalar(S1 * s); c.world().add(h.g);
    const tag = bubble(''); tag.classList.add('talk'); old = { h, tag, x: x + (a + sin(r) * s) * S1, z: z + (d + cos(r) * s) * S1, r, say: 0, nod: 0, line: -1, met: 0, pop: 0, t: 0 };
  }
  function oldTalk() { const q = old; q.line = (q.line + 1) % OLDSAY.length; q.say = 4.6; q.nod = 1; q.tag.textContent = tr(OLDSAY[q.line]); q.h.say(2.2); sfx.friend(-7); }
  function stepOld(dt, t, open, b) {
    const q = old, d = hypot(q.x - hero.x, q.z - hero.z); q.h.g.visible = d < 46; if (!q.h.g.visible) { q.tag.hidden = true; return; } const up = q.say > 0 || d < 6.4 && !fly.up; q.say = max(0, q.say - dt); q.nod = max(0, q.nod - dt * 1.6); if (up !== q.up) { q.up = up; if (up && q.h.puff > .3 && d < 9) { sfx.pop(); burst(q.x, 2.1, q.z + .6, 7, 'puff', ['#ffffff', '#dff4ff'], 1.6, .14); } }
    let look = atan2(hero.x - q.x, hero.z - q.z) - q.r; look = atan2(sin(look), cos(look)); q.h.step(dt, t, up, clamp(look, -.75, .75), sin(q.nod * PI * 2) * q.nod);
    if (up && d < 3.6 && open && !b && !walk && !q.met && performance.now() > named) { q.met = 1; oldTalk(); } if (d > 9) q.met = 0; const Y = 3.35; putTag(q.tag, q.x, Y, q.z, q.say > 0 && open && !fly.up); if (!q.tag.hidden) keepIn(q.tag, q.x, q.z, Y - 1.95);
  }
  /* ---------- 걸어가기: 길을 따라 가장 짧게 ---------- */
  function route(x, z) {
    const N = [], id = []; samp.forEach((P, r) => { id[r] = P.map(p => (N.push({ p, e: [], d: 1e9, from: -1 }), N.length - 1)); id[r].forEach((n, i) => { if (i) { const m = id[r][i - 1], d = hypot(N[n].p[0] - N[m].p[0], N[n].p[1] - N[m].p[1]); N[n].e.push([m, d]); N[m].e.push([n, d]); } }); });
    const ends = id.flatMap(I => [I[0], I[24]]); for (const a of ends) N.forEach((q, b) => { if (b === a || N[a].e.some(e => e[0] === b)) return; const d = hypot(q.p[0] - N[a].p[0], q.p[1] - N[a].p[1]); if (d < 1.7) { N[a].e.push([b, d]); q.e.push([a, d]); } });
    const nigh = (x, z) => N.reduce((b, q, i) => { const d = hypot(q.p[0] - x, q.p[1] - z); return d < b[1] ? [i, d] : b; }, [0, 1e9])[0], from = nigh(hero.x, hero.z), to = nigh(x, z), open = new Set([from]); N[from].d = 0;
    while (open.size) { let u = -1; for (const i of open) if (u < 0 || N[i].d < N[u].d) u = i; open.delete(u); if (u === to) break; for (const [v, d] of N[u].e) if (N[u].d + d < N[v].d) { N[v].d = N[u].d + d; N[v].from = u; open.add(v); } }
    const out = [[x, z]]; for (let i = to; i >= 0; i = N[i].from) out.unshift(N[i].p); while (out.length > 2 && hypot(out[1][0] - hero.x, out[1][1] - hero.z) < hypot(out[1][0] - out[0][0], out[1][1] - out[0][1]) + .4) out.shift(); return out;
  }
  function goTo(x, z, then, face, soft) { if (fly.up) return fly.go(x, z, then, face); if (hypot(x - hero.x, z - hero.z) < .5) return then?.(); const inY = (x, z) => hypot(x, z - 1) < R - 4; walk = { L: lake.skirt(hero.x, hero.z, hypot(x - hero.x, z - hero.z) < 7 || lake.by(x, z) && lake.by(hero.x, hero.z) || inY(x, z) && inY(hero.x, hero.z) ? [[x, z]] : route(x, z)), then, face, soft, t: 0 }; stuck = 0; moved = 0; yard = null; }
  // 지도에서 고른 곳으로 달려간다
  function visit(k) { const [x, z] = at[k], s = spots.find(q => q.id === k), d = { yard: [0, 4.5], lake: lake.stand(), farm: [x - 4.2, z - 1.5], fair: [x, z + .4], plaza: [x, z - 1], homes: [...p8(1)], picnic: [x + .3, z + 2.6], camp: [x + .8, z + 1.6] }[k] || [s.x, s.z]; sfx.pop(); goTo(...d, null, s ? PI : 0); }
  // 앞을 막은 물건은 옆으로 비켜 돌아간다
  const HOUSE3 = [{ x: 0, z: -5.6, r: 1.9 }, { x: 1.4, z: -4.2, r: 1.5 }, { x: -1.4, z: -4.2, r: 1.5 }]; let yard = null, yardT = 0;
  const bars = () => { if (!yard || (yardT += 1) > 20) { yard = [...HOUSE3, ...c.village.solidList()]; yardT = 0; } return yard; };
  /* 옷장 카메라: (x, z)에 선 주인공을 어느 쪽에서 보면 가리는 것이 없을까. 앞에서 보는 것이 먼저이고, 막히면 조금씩 옆으로 돈다 */
  function sight(x, z, d) {
    const B = [...hard, ...HOUSE3, ...woods.map(t => ({ x: t.x, z: t.z, r: .8 }))]; let best = 0, least = 1e9;
    for (const a of [0, .3, -.3, .6, -.6, .9, -.9, 1.25, -1.25, 1.65, -1.65, 2.1, -2.1, 2.6, -2.6, PI]) {
      const p = sin(a), q = cos(a); let n = abs(a) * .1; for (const s of B) { const u = (s.x - x) * p + (s.z - z) * q; if (u > .15 && u < d + s.r && abs((s.x - x) * q - (s.z - z) * p) < s.r + .85 * max(0, 1 - u / d) + .15) n += 2 + s.r; } if (n < least) { least = n; best = a; } if (n < 1) break;
    }
    return best;
  }
  function around(x, z, d) {
    const h = atan2(x - hero.x, z - hero.z); if (w > .98 || walk.ghost) return h; bars(); let b = null, bd = 1e9;
    for (const s of yard) { const e = hypot(s.x - hero.x, s.z - hero.z), m = s.r + .5; if (e > m + 2.2 || hypot(s.x - x, s.z - z) < m || e - m > d) continue; const f = atan2(s.x - hero.x, s.z - hero.z), t = atan2(sin(h - f), cos(h - f)), al = e > m ? Math.asin(m / e) : PI / 2 + min(.5, (m - e) * 2); if (abs(t) < al && e < bd) { bd = e; b = [s, f, al, t]; } }
    if (!b) { walk.dodge = null; return h; } const [s, f, al, t] = b; if (walk.dodge?.[0] !== s.x || walk.dodge?.[1] !== s.z) walk.dodge = [s.x, s.z, t >= 0 ? 1 : -1]; return f + walk.dodge[2] * (al + .04);
  }
  // 저절로 걷는 중이면 true
  function drive(dt) {
    if (busy()) { hero.sp *= .8; return true; } if (fly.up) return fly.drive(dt); if (!walk) return false; if (hypot(input.x, input.y) > .15) { walk = null; return false; } while (w < .98 && walk.L.length > 1 && bars().some(s => hypot(s.x - walk.L[0][0], s.z - walk.L[0][1]) < s.r + 1)) walk.L.shift(); const [x, z] = walk.L[0], dx = x - hero.x, dz = z - hero.z, d = hypot(dx, dz), v = min(10.5, 6.5 + walk.t * 6) * c.fast() * mate.fast, last = walk.L.length === 1; walk.t += dt;
    if (d < (last ? .25 : .9)) { walk.L.shift(); if (!walk.L.length) { const q = walk; walk = null; if (q.face !== undefined) hero.a = q.face; q.then?.(); } return true; } const q = around(x, z, d), m = min(d, v * dt); turn(hero, q, dt * 11); hero.x += sin(q) * m; hero.z += cos(q) * m; hero.sp += (min(9, v) - hero.sp) * min(1, dt * 10); return true;
  }
  const settleW = () => { const d = hypot(hero.x, hero.z - 2); w = clamp((d - (R - 8.5)) / 6, 0, 1); w = max(w * w * (3 - 2 * w), fly.k); };
  const busy = () => mods.some(m => m.busy);

  /* ---------- 매 순간 ---------- */
  function step(dt, t, open) {
    if (!live) return; T = t; if (hypot(input.x, input.y) > .2 || walk || fly.up || c.sheet() !== null) wide = 0; else if (w < .05 && hypot(hero.x, hero.z - 4.5) < .3 && !c.village.seat && wide > 0) wide = 1; if (intro > 0) { intro = max(0, intro - dt); if (hypot(input.x, input.y) > .2) intro = min(intro, .5); } settleW(); const b = busy();
    if (walk) { const s = hypot(hero.x - (walk.px ?? 1e9), hero.z - (walk.pz ?? 1e9)); stuck = s < .02 ? stuck + dt : 0; walk.px = hero.x; walk.pz = hero.z; if (stuck > .25) { if (walk.soft) { walk = null; stuck = 0; } else walk.ghost = 1; } if (walk) { const d = hypot(walk.L[0][0] - hero.x, walk.L[0][1] - hero.z), k = walk.L.length; if (walk.bk !== k || d < walk.bd - .05) { walk.bk = k; walk.bd = d; walk.bt = 0; } else if ((walk.bt += dt) > (walk.ghost ? 5 : 1.3) || stuck > 1.5) { if (walk.soft || walk.ghost) walk = null; else { walk.ghost = 1; walk.bt = 0; } stuck = 0; } } }
    if ((farT -= dt) < 0) { farT = .25; const e = c.cam.position, lod = (SCR.h > SCR.w ? 1.3 : 1) * (c.look.q > 1 ? 1 : .75); for (const q of far) { const on = hypot(q.x - e.x, q.z - e.z, e.y) - q.r * .7 < q.lim * lod; if (on !== q.on) { q.on = on; q.f(on); } } }
    for (const m of mods) m.step(dt, t, open); shrubs.step(dt);
    if (old) stepOld(dt, t, open, b);
    for (const a of staff) { const d = hypot(a.x - hero.x, a.z - hero.z); a.m.visible = d < 42 && !c.solo() && !((snow.busy || kite.busy || fire.busy || leaf.busy) && a.job === 'fest'); if (!a.m.visible) { a.tag.hidden = true; continue; } if (d < 5) turn(a, atan2(hero.x - a.x, hero.z - a.z), dt * 5); else turn(a, a.face, dt * 2); if (d < 3.3 && open && !b && !walk && !a.met && performance.now() > named) { a.met = 1; a.say = 4.2; a.line = (a.line + 1) % a.L.length; a.tag.textContent = tr(a.L[a.line]); jump(a); sfx.friend(3); todo.did('talk'); } if (d > 9) a.met = 0; a.say = max(0, a.say - dt); a.moving = false; drawAnimal(a, dt); putTag(a.tag, a.x, 1.95, a.z, a.say > 0 && open && !(fly.up && project(a.x, 1.95, a.z)[1] > SCR.h - 104)); if (!a.tag.hidden) keepIn(a.tag, a.x, a.z); }
    // 가까운 곳의 이름표와 단추
    let best = null; const L1 = []; if (open && !b) for (const s of spots) { const d = hypot(s.x - hero.x, s.z - hero.z); s.d = d; if (d < s.r && (!best || d < best.d)) best = s; if (d < 9 && s.id !== 'lake' && !masks(s) && project(s.tx, s.h * 1.18 + .4, s.tz)[1] > (SCR.h > SCR.w ? 190 : 122)) L1.push(s); } L1.sort((p, q) => p.d - q.d); const show = new Set(w > .2 && !best ? L1.slice(0, 3) : []); for (const s of spots) { if (s.on || show.has(s)) { s.on = show.has(s); putTag(s.tag, s.tx, s.h * 1.18 + .4, s.tz, s.on); } }
    let q = null; if (open && !b && !walk) q = fly.up ? !fly.landing && hero.sp < 5 && best : mods.map(m => m.near?.()).find(Boolean) || best || hello.far(); button(q); const Z = zoneOf(); if (Z !== zone) { zone = Z; if (Z && Z !== 'yard' && open) banner(Z); } document.body.classList.add('town'); document.body.classList.toggle('stroll', w > .5 || b || !!walk); document.body.classList.toggle('title', !!wide); document.body.classList.toggle('acting', !!q); document.body.classList.toggle('fishing', b); todo.step(dt, open && !b);
    mini();
  }
  const keepIn = (d, x, z, y = 0) => { const W = SCR.w, k = wideOf(d) / 2 + 8, p = project(x, 1.95 + y, z); d.style.transform = `translate(${clamp(p[0], k, W - k).toFixed(1)}px,${max(104, p[1]).toFixed(1)}px) translate(-50%,-100%)`; };
  function zoneOf() { if (w < .3) return 'yard'; let b = '', bd = 9.5; for (const k in at) { if (k === 'yard' || k === 'dress' || k === 'deco' || k === 'post' || k === 'dex' || k === 'shop' || k === 'stage') continue; const d = hypot(at[k][0] - hero.x, at[k][1] - hero.z) - (k === 'fair' ? 2 : k === 'homes' ? -2 : 0); if (d < bd) { bd = d; b = k; } } return b || zone && 'road'; }
  let named = 0;   // 곳 이름이 크게 떠 있는 동안에는 말풍선을 미룬다
  function banner(k) { if (!NAMES[k]) return; named = performance.now() + 1900; const e = $('place'); e.textContent = tr(NAMES[k]); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); sfx.soft(76, .3); }
  function button(q) { const e = $('act'); act = q; if (!q) { e.hidden = true; return; } const h = icon(q.icon || 'star') + `<span>${q.text || tr(q.label)}</span>`; if (e.dataset.h !== h) { e.innerHTML = h; e.dataset.h = h; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } e.classList.toggle('call', q.id === 'tour' || hello.on); if (e.hidden) { e.hidden = false; actAt(); } else if (actW !== SCR.w + e.dataset.h + SCR.h) actAt(); }
  // 단추가 아래 차림표와 겹치지 않게 놓는다
  let actW = ''; function actAt() { const e = $('act'), m = document.querySelector('#menu .row'); actW = SCR.w + e.dataset.h + SCR.h; e.style.bottom = ''; document.body.classList.add('acting'); const r = m?.getBoundingClientRect(); if (r?.width && e.offsetLeft < r.right + 8 && e.offsetTop + e.offsetHeight > r.top - 8) e.style.bottom = SCR.h - r.top + 10 + 'px'; }
  $('act').onclick = () => { if (!act || c.sheet() !== null) return; const f = act.run; fly.up ? fly.land(f) : f?.(); };
  // 톡 누르기: 가까우면 바로, 멀면 걸어가서 한다
  function tap(e) {
    if (!live) return false; for (const m of mods) if (m.tap?.(e)) return true; const y = c.ray(e), hit = s => { const o = y.origin, d = y.direction, px = s.tx - o.x, py = s.h * .5 - o.y, pz = s.tz - o.z, k = px * d.x + py * d.y + pz * d.z; return hypot(px - d.x * k, py - d.y * k, pz - d.z * k) < (s.hit || s.h * .55) ? k : 1e9; };
    if (old?.h.g.visible && hypot(old.x - hero.x, old.z - hero.z) < 14 && hit({ tx: old.x, tz: old.z, h: 3.8, hit: 1 }) < 1e9) { oldTalk(); burst(old.x, 2.9, old.z, 6, 'heart', ['#ff6f91', '#ffb3c6'], 2.4, .17); return true; }
    for (const a of staff) if (a.m.visible && hit({ tx: a.x, tz: a.z, h: 1.7 }) < 1e9) { jump(a); a.say = 4.2; a.line = (a.line + 1) % a.L.length; a.tag.textContent = tr(a.L[a.line]); sfx.friend(3); burst(a.x, 1.6, a.z, 5, 'heart', ['#ff6f91', '#ffb3c6'], 2.4, .17); return true; }
    let b = null, bk = 1e9; for (const s of spots) { const k = hit(s); if (k < bk) { bk = k; b = s; } } if (b) { sfx.pop(); if (!fly.up && hypot(b.x - hero.x, b.z - hero.z) < b.r + .4) b.run(); else goTo(b.x, b.z, b.run, PI); return true; }
    return false;
  }
  function walkTo(e) { const p = c.groundAt(e); if (!live || !p || hypot(p.x, p.z) > L - 3) return; if (w > .5) burst(p.x, .1, p.z, 5, 'star', undefined, 1.6, .1); goTo(p.x, p.z, null, undefined, true); }
  function press(e) { for (const m of mods) if (m.busy) return m.tap?.(e); }
  /* 주인공 앞에 선 것의 이름표가 얼굴을 가리면 띄우지 않는다 */
  const masks = s => { if (s.tz < hero.z - .3) return false; const a = project(hero.x, 1.5, hero.z), b = project(s.tx, s.h * 1.18 + .4, s.tz); return abs(a[0] - b[0]) < 92 && b[1] > a[1] - 70 && b[1] < a[1] + 90; };
  const open = (x, z) => hypot(x, z + 4.5) > 3.8 && hypot(x - at.lake[0], z - at.lake[1]) > 8.6 && hypot(x, z) < L - 4 && hard.every(q => hypot(q.x - x, q.z - z) > q.r + .5);
  // 마당에 놀러 오는 친구: 가게를 보는 친구와 같은 동물은 뒤로 미룬다
  const guests = L => { const job = new Set(Object.values(STAFF).map(q => q[0])), M = L.filter(k => k === S.mate), A = L.filter(k => !job.has(k) && k !== S.mate), B = L.filter(k => job.has(k) && k !== S.mate); return [...M, ...A, ...B.slice(0, max(0, 5 - A.length - M.length))].slice(0, 11); };

  /* ---------- 카메라 ---------- */
  function view(l, e, tall, asp, u) {
    for (const m of mods) if (m.view?.(l, e, tall, asp)) return true;
    const d = (tall ? 1.35 : .95) * (wide ? 1.36 : 1), lim = max(1.2, 3.6 * d * asp), x0 = hero.x - clamp(hero.x * .45, -lim, lim), G = zone && at[zone] && zone !== 'yard' ? at[zone] : null, far = (zone === 'fair' ? 1.2 : zone === 'plaza' ? 1.15 : 1) * (tall && G ? 1.12 : 1); /* 1초에 60장이든 120장이든 카메라가 똑같이 움직이게 */ const n = clamp(T - viewT, 0, .1) * 60, k3 = 1 - .97 ** n, k4 = 1 - .96 ** n; viewT = T; lean[2] += ((G ? 1 : 0) - lean[2]) * k3; if (G) { lean[0] += (clamp(G[0] - hero.x, -4, 4) - lean[0]) * k4; lean[1] += (clamp(G[1] - hero.z, -3, 3) - lean[1]) * k4; } zoom += (far - zoom) * k4; const f = d * zoom, hx = hero.x + lean[0] * lean[2] * (tall ? .5 : .55), hz = hero.z + lean[1] * lean[2] * .4;
    /* 하늘과 먼 언덕이 보이게 낮은 눈높이에서 따라간다. 뒤에서 가리는 것이 있으면 스르르 위로 올라간다 */
    let up = 0; for (const q of hard) { const z = q.z - hero.z, x = abs(q.x - hero.x); if (z > .8 && z < 13 && x < q.r + 2.4) up = max(up, clamp((q.r + 2.4 - x) / 1.5, 0, 1) * clamp((13 - z) / 3, 0, 1)); } lift += (up - lift) * (1 - (up > lift ? .955 : .985) ** n); const K = globalThis.__low ?? 1, h = 1 - K * (1 - lift), y0 = mix(5.6 + u * .1, 8.6 + u * .16, h), y1 = mix(5.1, 10.6, h), z1 = mix(12.6, 15, h);
    l.set(mix(x0, hx, w), mix(2.15, 1.5, h), mix(hero.z * .5 - 1.2, hz - 2.4, w)); e.set(mix(x0, hx, w), mix(y0 * d, y1 * f, w), mix(hero.z * .5 + (mix(16, 17, h) - u * .1) * d, hz + z1 * f, w)); if (fly.k > 0) { const q = fly.h; l.y += q * .92; e.y += q * .84; e.z += q * .1; }
    if (intro > 0) { const k = intro / 2.9, q = k * k * (3 - 2 * k); l.set(mix(l.x, 0, q), mix(l.y, 0, q), mix(l.z, -9, q)); e.set(mix(e.x, tall ? 6 : 16, q), mix(e.y, tall ? 62 : 40, q), mix(e.z, tall ? 74 : 52, q)); } return true;
  }

  /* ---------- 지도 ---------- */
  /* 화면이 아닌 곳에 그려 두고, 다 그려지면 뒤에서 받아 온다. 노는 화면은 멈추지 않는다 */
  let pics = null, worn = 0, ran = 0; async function shoot() {
    const n = min(900, c.renderer.capabilities.maxTextureSize), half = L + 2, here = c.world(), rt = c.look.lens.asScreen(new THREE.WebGLRenderTarget(n, n, { samples: 4 })); rt.texture.generateMipmaps = false; picCam = new THREE.OrthographicCamera(-half, half, half, -half, 1, 260); picCam.position.set(0, 100, 78); picCam.lookAt(0, 0, 0); picCam.updateMatrixWorld();
    const f = c.scene.fog, F = [f.near, f.far], sc = c.sun.shadow.camera, B = [sc.left, sc.right, sc.top, sc.bottom], tp = c.sun.target.position.clone(), sp = c.sun.position.clone(), hid = [land.m, ...c.homeA().map(a => a.m), ...staff.map(a => a.m), hero.m?.g].filter(o => o?.visible); f.near = 900; f.far = 1000; hid.forEach(o => o.visible = false); Object.assign(sc, { left: -half, right: half, top: half, bottom: -half }); sc.updateProjectionMatrix(); c.sun.target.position.set(0, 0, 0); c.sun.position.set(...c.sunAt()); c.sun.target.updateMatrixWorld(); const bg = c.scene.background; c.scene.background = new THREE.Color(c.out());
    c.renderer.setRenderTarget(rt); c.renderer.render(c.scene, picCam); c.renderer.setRenderTarget(null);
    f.near = F[0]; f.far = F[1]; hid.forEach(o => o.visible = true); Object.assign(sc, { left: B[0], right: B[1], top: B[2], bottom: B[3] }); sc.updateProjectionMatrix(); c.sun.target.position.copy(tp); c.sun.position.copy(sp); c.sun.target.updateMatrixWorld(); c.scene.background = bg;
    const px = new Uint8Array(n * n * 4); try { await c.renderer.readRenderTargetPixelsAsync(rt, 0, 0, n, n, px); } finally { rt.dispose(); } if (c.world() !== here) return null;
    const cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'), im = g.createImageData(n, n), row = n * 4; for (let y = 0; y < n; y++) im.data.set(px.subarray((n - 1 - y) * row, (n - y) * row), y * row); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; g.putImageData(im, 0, 0);
    const b = await new Promise(k => cv.toBlob(k, 'image/jpeg', .86)), u = b && await new Promise(k => { const q = new FileReader(); q.onload = () => k(q.result); q.onerror = () => k(null); q.readAsDataURL(b); }); if (u && c.world() === here) pic = u; return u;
  }
  const picture = () => pics ??= shoot().catch(e => (console.error(e), null)).finally(() => pics = null);
  const spotXY = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(picCam); return [(v.x * .5 + .5) * 100, (-v.y * .5 + .5) * 100]; };
  async function map() {
    if (busy()) return; sfx.pop(); const W0 = c.world(), P = pic || await picture(); if (W0 !== c.world() || busy() || !P) return; const [mx, my] = spotXY(hero.x, 0, hero.z), pin = k => { const y = { fair: 3, dress: 2, deco: 2, post: 2, dex: 2, yard: 3, shop: 2, stage: 2, fest: 1, fash: 2 }[k] || 0, [x, q] = spotXY(at[k][0] + (k === 'homes' ? 5 : 0), y, at[k][1] + (k === 'yard' ? -9 : k === 'homes' ? -4 : 0)); const [ox, oy] = { dress: [2, -6], fest: [-1, -11], fash: [1.5, -15], post: [-1, 7], lake: [0, -7], deco: [-3, -10], dex: [0, 6], farm: [2, 1], yard: [0, 7], homes: [5, -6], fair: [0, -5], shop: [9, 5], stage: [-7, 5], picnic: [-9, 8], plaza: [0, 6] }[k] || [0, 0]; return `<button data-k="${k}" class="pin p_${k}${k === 'picnic' && ctx.bday() ? ' bd' : ''}" style="left:${(x + ox).toFixed(1)}%;top:${(q + oy).toFixed(1)}%"><img alt="" src="${c.thumb('mk', { yard: 'home', dress: 'dress', deco: 'sofa', post: 'mail', dex: 'paw', lake: 'fish', farm: 'crop', fair: 'wheel', plaza: 'star', homes: 'paws', shop: 'gift', stage: 'mask', picnic: 'cake', fest: 'four', fash: 'dress' }[k])}"><span>${tr((k === 'dex' ? '박물관' : NAMES[k]))}</span></button>`; };
    modal(`<h2>${tr('우리 마을 지도')}</h2><div class="tmap"><div><img class="big" alt="" src="${P}">${['fair', 'homes', 'fest', 'fash', 'dress', 'post', 'deco', 'dex', 'yard', 'lake', 'farm', 'shop', 'stage', 'picnic', 'plaza'].map(pin).join('')}<i class="me" style="left:${mx.toFixed(1)}%;top:${my.toFixed(1)}%"></i></div></div><button class="btn soft" data-k="x">${tr('닫기')}</button>`, k => { if (at[k]) visit(k); }); $('modal').classList.add('wide');
  }
  function mini() { const e = $('mini'), hide = c.sheet() !== null || busy() || !!wide; if (e.hidden !== hide) { e.hidden = hide; e.style.background = c.out(); } if (hide || T - lastTag < .12) return; lastTag = T; if ((!pic || worn) && !pics && T > 1.5 && intro <= 0 && hero.sp < .3 && T - ran > .8 && c.calm()) { worn = 0; picture(); } if (hero.sp >= .3) ran = T; if (!pic) return; const im = e.querySelector('img'); if (im.src !== pic) im.src = pic; const [x, y] = spotXY(hero.x, 0, hero.z); e.style.setProperty('--x', x.toFixed(1) + '%'); e.style.setProperty('--y', y.toFixed(1) + '%'); e.style.setProperty('--a', (-hero.a * 180 / PI + 180).toFixed(0) + 'deg'); }
  $('mini').onclick = map;
  function hud() { $('mini').querySelector('img').src = pic || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; }
  // 친구들이 놀러 다니는 자리: 마당에 반, 나머지는 여기저기
  const HAUNT = ['yard', 'yard', 'lake', 'yard', 'plaza', 'yard', 'fair', 'homes', 'farm', 'picnic', 'camp']; const haunt = i => { const k = HAUNT[i % HAUNT.length]; if (k === 'yard') return null; const [x, z] = at[k]; return k === 'lake' ? [x + 7.5, z + 6.8, 1.6] : k === 'farm' ? [x - 7.6, z - 2, 1.3] : k === 'homes' ? [...p8(-1), 2] : k === 'picnic' ? [x + 1, z + 4.6, 1.3] : k === 'camp' ? [x + .6, z + 2, 1.6] : [x, z + (k === 'fair' ? 2 : 0), 3.4]; };
  return { get zone() { return zone; }, plan, start, stop, step, drive, view, tap, walkTo, press, open, guests, actAt, map, pose: m => mods.forEach(q => q.pose?.(m)), get walking() { return !!walk; }, get ghost() { return !!walk?.ghost; }, visit, goTo, busy, haunt, keepIn, did: todo.did, sight, solid: () => walk?.ghost ? [] : hard, fix: () => { if (!walk?.ghost) for (const m of mods) m.fix?.(); }, get far() { return w; }, get edge() { return L - 3; }, get intro() { return intro; }, get at() { return at; }, get spots() { return spots; }, get zone() { return zone; }, lake, farm, fair, stage, party, derby, fest, snow, kite, fire, leaf, hello, get game() { return derby.busy || snow.busy || kite.busy || fire.busy || leaf.busy; }, todo, mate, lead: (q, dt) => { if (fair.lead(q, dt)) return true; if (!mate.lead(q, dt)) { if (q.dock) { q.dock = 0; q.y = 0; } return false; } if (!derby.busy && !party.busy) lake.dry(q); return true; }, get rubs() { return mate.busy || party.busy || snow.busy || kite.busy || fire.busy || leaf.busy; }, rub(e) { if (!fire.busy && !leaf.busy) (kite.busy ? kite : snow.busy ? snow : party.busy ? party : mate).rub(e); }, wake() { seen = 1; intro = 0; }, set stale(v) { worn = 1; fly.stale(); }, ready: () => crewIn, /* 지도 사진은 막 뒤에서 찍어만 두고, 읽어 오는 것은 노는 동안 뒤에서 */ photo() { if (!pic) picture(); }, lods(v) { for (const a of staff) a.m.visible = true; for (const q of far) { q.on = v; q.f(v); } farT = 0; }, fly };
}
