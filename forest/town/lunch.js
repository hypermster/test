// 뒤바뀐 도시락: 바구니가 굴러서 도시락이 다 섞였다. 친구들이 기억하는 것을 듣고 누구 것인지 추리해서 앞에 놓아 준다
import { SCR } from '../size.js';
import * as THREE from '../vendor/three.module.min.js';
import { MAT } from '../models.js';
import { tr } from '../lang.js';
import { foodGeo, DISHES } from '../shop/food.js';
import { rnd, clamp, pick, shuffle } from '../quest/kit.js';
import { block } from './art.js';
import { matGeo, trayGeo, dishGeo, hamperGeo } from './palart.js';
const { sin, cos, hypot, min, max, abs, PI, random, floor } = Math, T17 = Math.tan(17 * PI / 180), RAY = new THREE.Raycaster(), V2 = new THREE.Vector2(), HIT = new THREE.Vector3(), PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
/* 도시락마다 사실: s 달콤, p 매콤, h 따끈, c 차가움, d 마실 것, b 딸기, k 초콜릿, r 밥, n 국수, z 치즈. 막대 뒤는 헷갈릴 수 있어서 단서로 쓰지 않는 것 */
const FOOD = { berrycake: 'sb', chococake: 'sk', cookie: 'sk', donut: 'sb', pancake: 'sh', cocoa: 'shdk', honeytea: 'hd|s', berrymilk: 'sdb|c', slush: 'cd|s', berryice: 'scb', spaceice: 'sc', pudding: 's|c', chocobanana: 'sk', tteok: 'ph|rs', fireramen: 'phn', noodle: 'hn', omurice: 'hr', curry: 'hr|p', eggrice: 'hr', sushi: 'r|c', pizza: 'hz', cheesepotato: 'hz', omelet: 'hz', potatosoup: 'h|d', salad: 'b|sc' };
/* 단서 한 가지마다: 내 것이 그렇다, 내 것은 아니다, 다른 친구 것이 그렇다 */
const CLUE = {
  s: ['내 도시락은 달콤해!', '내 도시락은 달콤하지 않아.', '{0} 도시락이 달콤한 거야.'], p: ['내 도시락은 매콤해!', '난 매운 건 못 먹어.', '{0} 도시락이 매콤한 거야.'], h: ['내 도시락은 따끈따끈해!', '내 도시락은 따끈하지 않아.', '{0} 도시락이 따끈한 거야.'], c: ['내 도시락은 아주 차가워!', '내 도시락은 차갑지 않아.', '{0} 도시락이 차가운 거야.'], d: ['내 도시락은 마시는 거야!', '내 도시락은 마시는 게 아니야.', '{0} 도시락이 마시는 거야.'],
  b: ['내 도시락에는 딸기가 있어!', '내 도시락에는 딸기가 없어.', '{0} 도시락에 딸기가 있어.'], k: ['내 도시락에는 초콜릿이 있어!', '내 도시락에는 초콜릿이 없어.', '{0} 도시락에 초콜릿이 있어.'], r: ['내 도시락은 밥이야!', '내 도시락은 밥이 아니야.', '{0} 도시락이 밥이야.'], n: ['내 도시락은 후루룩 국수야!', '내 도시락은 국수가 아니야.', '{0} 도시락이 국수야.'], z: ['내 도시락에는 치즈가 있어!', '내 도시락에는 치즈가 없어.', '{0} 도시락에 치즈가 있어.'],
};
const LOST = '기억이 안 나… 친구들 말을 듣고 찾아 줘!', TAGS = Object.keys(CLUE), has = (f, t) => { const [y, m = ''] = FOOD[f].split('|'); return m.includes(t) ? null : y.includes(t); };
/* [친구 수, 도시락 수, 다른 친구 이야기, 잊어버린 친구, 바로 알 수 있는 친구의 최대 수] */
const PLAN = [[[3, 3, 0, 0, 3], [3, 4, 0, 0, 2], [3, 5, 1, 0, 2]], [[3, 4, 1, 0, 2], [4, 5, 1, 0, 2], [4, 5, 2, 1, 2]], [[4, 5, 1, 0, 2], [4, 6, 2, 1, 2], [4, 6, 2, 1, 1]]];
const LINES = ['소풍은 도시락 먹는 재미지!', '호수가 반짝반짝해!', '나눠 먹으면 더 맛있어.', '배가 꼬르륵했어.', '돗자리에 누우면 구름이 보여.', '간식은 아직 남아 있지?'];
/* 순서대로 나눠 줄 수 있는 모든 방법 */
function ways(foods, n) { const out = [], go = (a, left) => { if (a.length === n) return out.push(a); for (const f of left) go([...a, f], left.filter(q => q !== f)); }; go([], foods); return out; }
const fits = (w, q) => has(w[q.of], q.tag) === q.yes;
/* 답이 꼭 하나뿐인 단서 묶음을 만든다 */
export function puzzle([n, m, far, lost, direct]) {
  let best = null; for (let tryN = 0; tryN < (best ? 50 : 400); tryN++) {
    const foods = shuffle(Object.keys(FOOD)).slice(0, m), ans = foods.slice(0, n), all = ways(foods, n), tags = TAGS.filter(t => foods.every(f => has(f, t) !== null) && foods.some(f => has(f, t)) && foods.some(f => !has(f, t))); if (tags.length < 3) continue;
    const C = []; for (let i = 0; i < n; i++) for (const tag of tags) { const y = has(ans[i], tag); C.push({ by: i, of: i, tag, yes: y }); if (y && far) for (let j = 0; j < n; j++) if (j !== i) C.push({ by: j, of: i, tag, yes: true }); }
    const forget = lost ? floor(random() * n) : -1, L = []; let left = all, nf = 0; const per = Array(n).fill(0); for (const q of shuffle(C)) { if (left.length === 1) break; if (q.by === forget || per[q.by] > (n > 3 || m > 4 || far ? 1 : 0) || q.by !== q.of && nf >= far || L.some(p => p.of === q.of && p.tag === q.tag)) continue; const k = left.filter(w => fits(w, q)); if (k.length < left.length) { L.push(q); left = k; per[q.by]++; if (q.by !== q.of) nf++; } }
    if (left.length !== 1) continue; /* 없어도 되는 단서는 뺀다 */ for (let i = L.length - 1; i >= 0; i--) { const K = L.filter((_, j) => j !== i); if (per[L[i].by] > 1 && all.filter(w => K.every(q => fits(w, q))).length === 1) { per[L[i].by]--; L.splice(i, 1); } }
    if (per.some((v, i) => !v && i !== forget) || far && !L.some(q => q.by !== q.of)) continue; const sure = ans.filter((_, i) => { const own = L.filter(q => q.of === i); return own.length && foods.filter(f => own.every(q => has(f, q.tag) === q.yes)).length === 1; }).length, r = { foods: shuffle(foods), ans, clues: L, forget, sure }; if (sure <= direct && sure > 0) return r; best ??= r;
  } return best || puzzle([n, max(n, m - 1), 0, 0, 9]); /* 못 만들면 쉬운 문제로: 빈손으로 돌아가지 않는다 */
}

export function makeLunch(c, P) {
  const { hero, sfx, burst, jump, turn } = c; let F = [0, 0], T = 0, on = false, st = '', t = 0, crew = [], lv = 0, at = 0, plan = [], Q = null, food = [], held = null, box = null, miss = 0, told = 0, G = null, plates = null, idleF = [], show = 0, order = [], nod = {}, hot = 0, own = null, chew = 1;
  function build(g, spot) { G = g; F = spot; idleF = []; g.add(block([[matGeo(5, 3.3), F[0], F[1]], [hamperGeo(), F[0] - 2.05, F[1] + 1.05, .4]], .1)); plates = block([[trayGeo(), F[0] + .1, F[1] + .92]], .1); g.add(plates); for (const [k, x, z] of [['sushi', -.45, .8], ['donut', .5, .95], ['berrymilk', 1.15, .7], ['eggrice', -1.05, 1.05]]) { const m = dish(k); m.position.set(F[0] + x, .1, F[1] + z); idleF.push(m); g.add(m); } P.solid({ x: F[0] - 2.05, z: F[1] + 1.05, r: .5 }); P.solid({ x: F[0] + .1, z: F[1] + .92, r: .7 }); }
  const dish = k => { const m = new THREE.Mesh(foodGeo('d', k), MAT.food); m.scale.setScalar(.86); m.castShadow = m.receiveShadow = true; m.userData.k = k; return m; };
  const XS = n => n > 3 ? [-1.68, -.56, .56, 1.68] : [-1.35, 0, 1.35], seats = () => [[-1.68, -1.02], [-.56, -1.18], [.56, -1.18], [1.68, -1.02]].map(([x, z]) => ({ x: F[0] + x, z: F[1] + z, a: 0 }));
  function idle(a, i, dt) { turn(a, sin(T * .3 + i * 2) > .6 ? (i < 2 ? .8 : -.8) : 0, dt * 4); a.moving = false; const k = (T * .9 + i * .37) % 4; a.tilt = k < 1.2 ? .12 * abs(sin(k * PI * 2.5)) : 0; a.sy = 1; }

  /* ---------- 놀이 ---------- */
  const seat = i => { const X = XS(crew.length); return [F[0] + X[i], F[1] + (abs(X[i]) > 1 ? -1.02 : -1.18)]; }, mat = i => { const [x, z] = seat(i); return [x, z + .86]; };
  const tray = (i, m) => { const w = min(.76, 3 / m); return [F[0] + .1 + (i - (m - 1) / 2) * w, F[1] + .92 + (m > 4 ? (i % 2 ? .2 : -.2) : 0)]; };
  function begin(L) {
    on = true; crew = L; lv = min(2, P.my().n.lunch || 0); at = -1; miss = 0; held = null; plan = PLAN[lv].map(q => [min(q[0], L.length), ...q.slice(1)]); for (const m of idleF) m.visible = false; crew.forEach((_, i) => { const s = P.seats[i]; [s.x, s.z] = seat(i); }); hero.x = F[0]; hero.z = F[1] - 2.35; hero.a = 0;
    box = P.ui('lun', `<div class="lcl"></div><button class="btn sun lok" hidden>${tr('잘 먹겠습니다!')}</button>`); box.querySelector('.lok').onclick = () => check(); box.querySelector('.lcl').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b && st === 'play') again(+b.dataset.i); }); next();
  }
  function wipe() { for (const f of food) { G.remove(f.m); if (f.p) G.remove(f.p); } food = []; if (own) G.remove(own); own = null; }
  function next() {
    at++; if (at >= plan.length) return finale(); wipe(); Q = puzzle(plan[at]); const m = Q.foods.length; food = Q.foods.map((k, i) => { const M = dish(k), [x, z] = tray(i, m); G.add(M); return { k, i, m: M, on: -1, x, z, y: .1, tx: x, tz: z, ty: .1, d: i * .09 }; }); for (const f of food) { f.x = F[0] - 2.05; f.z = F[1] + 1.05; f.y = .5; f.fly = 0; f.m.visible = false; }
    if (!G.plates) { G.plates = Array.from({ length: 4 }, () => { const p = block([[dishGeo(), 0, 0]], .1); G.add(p); return p; }); } G.plates.forEach((p, i) => { p.visible = i < crew.length; if (p.visible) { const [x, z] = mat(i); p.position.set(x, .04, z); } });
    /* 이번 판에 남는 친구는 벌써 제 도시락을 먹고 있다 */ if (crew.length > Q.ans.length) { const [x, z] = mat(crew.length - 1); own = dish(pick(Object.keys(FOOD).filter(k => !Q.foods.includes(k)))); own.position.set(x, .09, z); G.add(own); }
    st = 'open'; t = 0; told = -1; box.querySelector('.lok').hidden = true; box.querySelector('.lcl').innerHTML = ''; P.note(`<b>${tr(at ? '한 바구니 더! 또 데굴데굴 굴렀어!' : '앗, 바구니가 굴러서 도시락이 다 섞였어!')}</b>`, '', 2.4); sfx.crash?.(); crew.forEach((a, i) => { if (i < Q.ans.length) { [a.x, a.z] = seat(i); jump(a); } });
  }
  const words = i => { const L = Q.clues.filter(q => q.by === i); return L.length ? L.map(q => q.of === q.by ? tr(CLUE[q.tag][q.yes ? 0 : 1]) : tr(CLUE[q.tag][2], c.nameOf(crew[q.of].kind))).join(' ') : tr(LOST); };
  function tell(i) { const s = words(i), e = document.createElement('button'); e.dataset.i = i; e.innerHTML = `<img alt="" src="${c.thumb('a', crew[i].kind, !!crew[i].crown)}"><span></span>`; e.querySelector('span').textContent = s; box.querySelector('.lcl').append(e); nod[i] = .5; sfx.friend(i + 1); jump(crew[i]); }
  function again(i) { nod[i] = .5; sfx.friend(i + 1); jump(crew[i]); }
  const ready = () => food.filter(f => f.on >= 0).length === Q.ans.length;
  const place = f => { if (f.on >= 0) { const [x, z] = mat(f.on); f.tx = x; f.tz = z; f.ty = .09; } else { const [x, z] = tray(f.i, food.length); f.tx = x; f.tz = z; f.ty = .1; } };
  const spotAt = (x, y, h = .35) => { V2.set(x / SCR.w * 2 - 1, 1 - y / SCR.h * 2); RAY.setFromCamera(V2, c.cam); PLANE.constant = -h; return RAY.ray.intersectPlane(PLANE, HIT); };
  function down(x, y, id) { if (st !== 'play' || held) return; const p = spotAt(x, y, .25); if (!p) return; let b = null, bd = .62; for (const f of food) { const d = hypot(f.x - p.x, f.z - p.z); if (!f.done && d < bd) { bd = d; b = f; } } if (!b) { for (let i = 0; i < Q.ans.length; i++) { const [sx, sz] = seat(i); if (hypot(sx - p.x, sz + .1 - p.z) < .7) { again(i); return; } } return; } held = { f: b, id, was: b.on }; b.on = -1; b.ty = .55; sfx.pop(); P.note(`<b>${tr(DISHES[b.k][0])}</b>`, 'lname'); }
  function move(x, y, id) { if (!held || held.id !== id) return; const p = spotAt(x, y - 26, .45); if (p) { held.f.tx = clamp(p.x, F[0] - 2.4, F[0] + 2.4); held.f.tz = clamp(p.z, F[1] - 1.5, F[1] + 1.6); } }
  function up(x, y, id) {
    if (!held || held.id !== id) return; const f = held.f; let b = -1, bd = .78; for (let i = 0; i < Q.ans.length; i++) { const [mx, mz] = mat(i), d = hypot(f.tx - mx, (f.tz - mz) * .75); if (d < bd && !food.some(q => q.done && q.on === i)) { bd = d; b = i; } } const other = food.find(q => q !== f && q.on === b && b >= 0); if (other) { other.on = held.was; place(other); } f.on = b; place(f); held = null; b >= 0 ? sfx.coin() : sfx.soft(60, .1); if (b >= 0) { nod[b] = .35; } P.note(''); box.querySelector('.lok').hidden = !ready();
  }
  function check() { if (st !== 'play' || !ready()) return; st = 'check'; t = 0; show = -1; order = food.filter(f => f.on >= 0 && !f.done).sort((a, b) => a.on - b.on); held = null; box.querySelector('.lok').hidden = true; P.note(`<b>${tr('잘 먹겠습니다!')}</b>`, '', 1); sfx.cheer(); }
  function finale() { st = 'end'; t = 0; sfx.win(); box.querySelector('.lcl').hidden = true; hero.cheer = 9; crew.forEach(jump); burst(F[0], 2.4, F[1], 30, 'heart', undefined, 5, .2); }
  function step(dt) {
    t += dt; hero.x = F[0] + (crew.length === 3 ? .68 : 0); if (own && (chew -= dt) < 0) { chew = rnd(1.6, 3.4); const a = crew[crew.length - 1]; a.sq = 1; nod[crew.length - 1] = .3; burst(a.x, .8, a.z + .5, 3, 'puff', ['#fff6e4', '#f2c47a'], 1.1, .06); } hero.z = F[1] - 2.35; hero.a = 0; for (const f of food) { if (f.d > 0) { f.d -= dt; continue; } f.m.visible = !f.gone; if (f.fly < 1) { f.fly = min(1, f.fly + dt * 2.2); const u = f.fly, e = u * u * (3 - 2 * u); f.m.position.set(F[0] - 2.05 + (f.tx - F[0] + 2.05) * e, .4 + sin(u * PI) * 1.1 - .3 * e, F[1] + 1.05 + (f.tz - F[1] - 1.05) * e); if (u >= 1) { f.x = f.tx; f.z = f.tz; f.y = f.ty; sfx.soft(60 + f.i * 2, .1); } continue; } const k = 1 - Math.exp(-dt * (held?.f === f ? 26 : 13)); f.x += (f.tx - f.x) * k; f.y += (f.ty - f.y) * k; f.z += (f.tz - f.z) * k; if (f.eat != null) { f.eat += dt * 1.6; const u = min(1, f.eat), [sx, sz] = seat(f.on); f.m.position.set(f.x + (sx - f.x) * u, .09 + sin(u * PI * .6) * .8, f.z + (sz + .3 - f.z) * u); f.m.scale.setScalar(max(.001, .86 * (1 - u))); if (u >= 1) f.gone = true; } else { f.m.position.set(f.x, f.y, f.z); f.m.rotation.z = held?.f === f ? sin(T * 9) * .05 : 0; } }
    /* 따끈한 것에서는 김이 오르고, 차가운 것 둘레에는 하얀 김이 가라앉는다 */ if ((hot -= dt) < 0 && st !== 'end') { hot = .32; const f = pick(food); if (f && f.fly >= 1 && !f.gone) { if (has(f.k, 'h')) burst(f.x + rnd(-.1, .1), f.y + .42, f.z, 1, 'puff', ['#ffffff'], .25, .04, { g: -.5, l: .5 }); else if (has(f.k, 'c')) burst(f.x, f.y + .5, f.z, 1, 'star', ['#c9efff'], .6, .1); } }
    crew.forEach((a, i) => { a.moving = false; a.a = 0; nod[i] = max(0, (nod[i] || 0) - dt); a.tilt = sin(nod[i] * 16) * .1 * min(1, nod[i] * 4); a.sy = 1; a.roll = a.no > 0 ? sin((a.no -= dt) * 24) * .13 * min(1, a.no * 3) : 0; });
    if (st === 'open') { const n = floor((t - 1.5) / 1.15); if (n > told && told < Q.ans.length - 1 && t > 1.5) tell(++told); if (told >= Q.ans.length - 1 && t > 1.6 + 1.15 * Q.ans.length) { st = 'play'; t = 0; P.note(tr('이야기를 잘 듣고, 도시락을 친구 앞으로 끌어다 놓아 줘!'), '', at ? 3 : 6); } }
    else if (st === 'check') { const i = floor((t - .7) / .75); if (i > show && show < order.length - 1 && t > .7) { show++; const f = order[show], a = crew[f.on]; f.ok = f.k === Q.ans[f.on]; if (f.ok) { f.eat = 0; sfx.munch?.(); sfx.note(72 + show * 3, .3); jump(a); burst(a.x, 1.6, a.z, 8, 'heart', ['#ff6f91', '#ffb3c6'], 3, .19); P.say(a, tr(pick(['바로 이거야! 냠냠!', '내 도시락이다!', '맛있다! 고마워!'])), 1.6); } else { a.no = .9; sfx.boing(); P.say(a, tr(pick(['어? 내 거 아닌데…', '이건 내 도시락이 아니야.'])), 1.8); } } if (t > .7 + .75 * order.length + .8) { const bad = food.filter(f => f.on >= 0 && !f.ok); if (!bad.length) { st = 'yes'; t = 0; hero.cheer = 1.4; sfx.win(); P.note(`<b>${tr('모두 제 도시락을 찾았어!')}</b>`, '', 1.6); } else { miss++; for (const f of bad) { again(f.on); f.on = -1; place(f); } for (const f of food) if (f.ok) { f.done = 1; } st = 'play'; P.note(tr('다시 잘 들어 보자!'), '', 2.4); } } }
    else if (st === 'yes') { if (t > 1.7) next(); }
    else if (st === 'end') { crew.forEach((a, i) => { if (!a.hop && random() < dt * 1.5) jump(a); }); if (t > 1.8 && on) { on = false; hero.cheer = 0; const n3 = miss === 0 ? 3 : miss < 3 ? 2 : 1; P.done({ n3, gain: Object.fromEntries(crew.slice(0, 4).map(a => [a.kind, n3])), title: tr(n3 > 2 ? '도시락 명탐정이에요!' : '모두 배불리 먹었어요!'), sub: miss ? tr('{0}번 헷갈렸지만 끝까지 찾아 줬어요.', miss) : tr('한 번도 안 틀리고 다 찾아 줬어요!') }); } }
  }
  function view(l, e, tall, asp) { const w = tall ? 2.4 : 3.6, D = max(tall ? 10 : 8.6, w / (T17 * asp)), upA = tall ? .6 : .56, off = tall ? 0 : asp < 1.6 ? -.35 : asp < 2 ? -1.65 : -1.35, y = tall ? 1.15 : .52, z = F[1] - .25; l.set(F[0] + off, y, z); e.set(F[0] + off, y + sin(upA) * D, z + cos(upA) * D); return true; }
  return {
    key: 'lunch', name: '뒤바뀐 도시락', label: '도시락 찾아 주기', icon: 'paw', call: '호숫가에서 친구들이 도시락 소풍을 해요!', lines: LINES, spot: () => c.at.lunch, build, seats, idle, begin, step, view, tick(dt, t0) { T = t0; }, down, move, up, left: () => SCR.w > SCR.h ? 296 : 0,
    end() { on = false; st = ''; box = null; held = null; wipe(); seats().forEach((s, i) => P.seats[i] && Object.assign(P.seats[i], s)); if (G?.plates) { for (const p of G.plates) p.visible = false; } for (const m of idleF) m.visible = true; for (const a of crew) a.no = 0; hero.cheer = 0; Q = null; },
    get st() { return st; }, get Q() { return Q; }, get food() { return food; }, get miss() { return miss; }, check, mat,
  };
}
