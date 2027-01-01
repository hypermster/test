// 「간질간질 놀이」: 친구를 아주 가까이에서 본다. 어디를 어떻게 만져 달라는지 듣고 (또는 수수께끼로 풀고) 손가락으로 만져 준다. 다 맞히면 새 재롱을 배운다
import { SCR } from '../size.js';
import * as THREE from '../vendor/three.module.min.js';
import { DECOS, Clay, MAT } from '../models.js';
import { tr, has as josa } from '../lang.js';
import { dayNo } from '../daily.js';
import { heartRow, grow } from '../friends.js';
import { rnd, clamp, pick, shuffle } from '../quest/kit.js';
import { festKit, prizesOf } from './festkit.js';
import { TRICKS, ALL, seen } from './tricks.js';
const { sin, cos, abs, min, max, PI, hypot, floor, random, atan2 } = Math, T17 = Math.tan(17 * PI / 180);
const V = new THREE.Vector3(), N = new THREE.Vector3(), PINK = ['#ff6f91', '#ffb3c6'], RAIN = ['#ff7f7a', '#ffb04d', '#ffe27a', '#8fd68a', '#7fc8f0', '#b79af0'];
/* 만질 곳: [이름, 수수께끼 둘] */
const PLACE = {
  head: ['머리 위', '모자를 쓰는 곳', '곰곰이 생각할 때 쓰는 곳'], ear: ['귀', '소리를 듣는 곳', '비밀 이야기를 듣는 곳'], nose: ['코', '킁킁 냄새를 맡는 곳', '에취! 재채기가 나오는 곳'], cheek: ['볼', '부끄러우면 빨개지는 곳', '뽀뽀를 받는 곳'],
  back: ['등', '혼자서는 손이 안 닿는 곳', '가방을 메는 곳'], shell: ['등딱지', '비가 와도 끄떡없는 우리 집', '두드리면 똑똑 소리가 나는 곳'], quill: ['가시', '뾰족뾰족 작은 숲', '밤송이를 닮은 곳'], wool: ['털', '폭신폭신 구름 같은 곳', '겨울에도 따뜻한 곳'],
  tum: ['배', '꼬르륵 소리가 나는 곳', '밥을 먹으면 볼록해지는 곳'], tail: ['꼬리', '기분이 좋으면 흔들리는 곳', '제일 뒤에서 따라오는 곳'], paw: ['발', '땅에 도장을 찍는 곳', '달릴 때 제일 바쁜 곳'], wing: ['날개', '파닥파닥 움직이는 곳', '활짝 펼 수 있는 곳'], fin: ['지느러미', '물에서 노를 젓는 곳', '짝짝 박수를 치는 곳'], horn: ['뿔', '이마에서 반짝이는 곳', '별빛이 나오는 곳'],
};
/* 만지는 법 */
/* 재롱의 어느 때를 찍을지 (처음 0, 끝 1) */
const CLICK = { rabbit: .36, deer: .69, fox: .24, cat: .27, turtle: .93, duck: .4, bear: .3, puppy: .19 };
const WAY = { tap: ['톡톡', '빗방울처럼', '노크하는 것처럼'], stroke: ['살살 쓰담쓰담', '깃털처럼', '봄바람처럼'], tick: ['간질간질', '춤추는 개미처럼', '꼬물꼬물 벌레처럼'], hold: ['꾸욱', '찰흙을 누르는 것처럼', '초인종을 길게 누르는 것처럼'] }, NEED = { tap: 3, stroke: 1, tick: 7, hold: 2 };
const YES = ['히히, 좋아!', '꺄르르!', '바로 거기야!', '아이, 시원해!'], NO = ['거기 말고!', '음… 거기는 아니야.', '조금 더 생각해 봐!'], BACK = /^(back|shell|quill|wool|tail)$/;
const rugGeo = () => { const b = new Clay(), disc = (r, y) => new THREE.CylinderGeometry(r, r, .04, 56).translate(0, y, 0); b.add(disc(1.16, .02), '#ffd9e4').add(disc(.98, .03), '#fff6ee').add(disc(.8, .036), '#ffc3d4').add(disc(.72, .04), '#ffd0dd'); for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; b.add('ball', '#ffd9e4', [cos(a) * 1.16, .02, sin(a) * 1.16], [.17, .035, .17]); } return b.build(); };
const lampGeo = () => { const b = new Clay().add('cyl', '#8a5a34', [0, .05, 0], [.15, .05, .15]).add('cyl', '#ffe9a8', [0, .24, 0], [.115, .15, .115]).add('cone', '#8a5a34', [0, .47, 0], [.18, .09, .18]).add('ring', '#8a5a34', [0, .6, 0], [.07, .07, .03]); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .78; b.add('tube', '#8a5a34', [cos(a) * .125, .24, sin(a) * .125], [.014, .34, .014]); } return b.build(); };
const HAND = '<svg viewBox="0 0 48 48"><path d="M19 7a4 4 0 0 1 8 0v14l9 2.400c3 .8 4.600 3.200 4.200 6.200l-1.300 9C38.400 42 35.800 44 32.500 44H25c-2.600 0-4.600-1-6.100-3l-8-10.600c-2.300-3.200 1.500-6.800 4.600-4.500L19 28.500z" fill="#ffe3cf" stroke="#7a4a3a" stroke-width="2.600" stroke-linejoin="round"/></svg>';

export function makeCuddle(c) {
  const { S, $, hero, sfx, burst, hint, icon, jump, turn, modal } = c, $$ = document.body.classList, kit = festKit(c, { key: 'cud', season: '', fields: [], pics: [], pay: [] });
  let live = false, a = null, st = '', t = 0, T = 0, at = [0, 0], home = null, gone = [], G = null, glow = null, pts = [], lv = 0, Q = [], n = 0, again = 0, miss = 0, near = 0, prog = 0, joy = 0, bad = 0, yaw = 0, spin = 0, to = null, lead = 0, idle = 0, dull = 0, shot = '', D = 6, zoom = 1, box = null, F = null, wrong = 0, press = 0, area = '', soft = 0;
  const my = () => { const q = S.cud ??= {}; q.n ??= {}; q.d ??= {}; return q; }, name = () => c.nameOf(a.kind);

  /* ---------- 친구 몸의 자리: 몸 겉의 점 몇백 개에 이름을 붙여 둔다 ---------- */
  function label(kind, bone, p, u, E) {
    if (/^ear/.test(bone)) return 'ear'; if (/^tail/.test(bone)) return 'tail'; if (/^wing/.test(bone)) return kind === 'seal' ? 'fin' : 'wing'; if (/^(leg|foot|arm)/.test(bone)) return 'paw';
    if (/^(head|eye|tuft)/.test(bone)) { const x = abs(p.x), y = p.y - E.y, z = p.z - E.z; if (kind === 'unicorn' && x < .13 && y > .26 && z > -.42) return 'horn'; if (kind === 'hedgehog' && (z < -.42 || y > .2 && z < -.2)) return 'quill'; if (kind === 'sheep' && (z < -.3 || y > .24)) return 'wool'; if (x < .13 && y < .02 && y > -.26 && z > -.1) return 'nose'; if (x >= .13 && y < .03 && y > -.32 && z > -.34) return 'cheek'; return y > .06 || z < -.3 ? 'head' : 'face'; }
    const two = /^(bear|hamster|squirrel|duck|penguin|seal)$/.test(kind); if (two && u.z > .25) return 'tum'; if (u.z < -.25 || u.y > .1 && p.z < E.z - .4) return kind === 'turtle' ? 'shell' : kind === 'hedgehog' ? 'quill' : kind === 'sheep' ? 'wool' : 'back'; return kind === 'turtle' ? 'shell' : kind === 'sheep' ? 'wool' : kind === 'hedgehog' && p.y > .3 ? 'quill' : 'side';
  }
  function learn() {
    const m = a.m, g = m.geometry.attributes, k = max(1, floor(g.position.count / 620)), B = m.skeleton.bones, E = new THREE.Vector3(.2, .8, .5); pts = []; if (m.bones.eyeL) { E.set(0, 0, 0); for (let b = m.bones.eyeL; b?.isBone; b = b.parent) E.add(b.userData.p0 || b.position); }
    for (let i = 0; i < g.position.count; i += k) { let w = -1, b = 0; for (let j = 0; j < 4; j++) { const q = g.skinWeight.getComponent(i, j); if (q > w) { w = q; b = g.skinIndex.getComponent(i, j); } } V.fromBufferAttribute(g.position, i); N.fromBufferAttribute(g.normal, i); pts.push({ i, k: label(a.kind, B[b].name, V, N, E), x: 0, y: 0, z: 0 }); }
  }
  const can = () => { const L = {}; for (const p of pts) L[p.k] = (L[p.k] || 0) + 1; return Object.keys(PLACE).filter(k => L[k] > (k === 'horn' ? 1 : 3)); };
  /* 지금 화면에서 점들이 있는 자리 */
  function cast() { const m = a.m, C = c.cam; m.updateWorldMatrix(true, true); m.skeleton.update(); for (const p of pts) { V.fromBufferAttribute(m.geometry.attributes.position, p.i); m.applyBoneTransform(p.i, V); V.applyMatrix4(m.matrixWorld); p.w ??= new THREE.Vector3(); p.w.copy(V); p.z = V.distanceTo(C.position); V.project(C); p.x = (V.x + 1) / 2 * SCR.w; p.y = (1 - V.y) / 2 * SCR.h; } }
  const unit = () => SCR.h / (2 * T17 * D * zoom);   /* 1미터가 화면에서 몇 픽셀인지 */
  /* 손가락 아래에 있는 곳. want 가 바로 옆에 보이면 그곳으로 쳐 준다 */
  function touch(x, y, want) {
    cast(); const R = max(34, unit() * .2); let z = 1e9, best = null, s = 1e9; for (const p of pts) { p.d = hypot(p.x - x, p.y - y); if (p.d < R && p.z < z) z = p.z; } if (z > 1e8) return null; let w = null, ws = 1e9;
    for (const p of pts) { const own = p.k === want; if (p.d > (own ? R * 1.3 : R) || p.z > z + (own ? .45 : .34)) continue; const q = p.d / R + (p.z - z) * 1.6; if (q < s) { s = q; best = p; } if (p.k === want && q < ws) { ws = q; w = p; } } return w && ws < s + .75 ? w : best;
  }
  const faceUp = k => !BACK.test(k) || cos(a.a) < -.05;

  /* ---------- 바람 만들기 ---------- */
  function plan() {
    const L = can(), front = shuffle(L.filter(k => !BACK.test(k))), back = shuffle(L.filter(k => BACK.test(k))), m = lv > 1 ? 4 : 3, nb = lv ? min(back.length, 1 + (lv > 1 ? 1 : 0)) : random() < .6 ? min(1, back.length) : 0, P = shuffle([...back.slice(0, nb), ...front.slice(0, m - nb)]); if (BACK.test(P[0])) P.reverse();
    const W = shuffle(lv ? ['tap', 'stroke', 'tick', 'hold'] : ['tap', 'stroke', 'tick']); return P.map((k, i) => ({ k, w: W[i % W.length], ps: lv ? pick([1, 2]) : 0, ws: lv > 1 ? pick([1, 2]) : 0 }));
  }

  /* ---------- 시작과 끝 ---------- */
  /* 카메라와 친구 사이에 가리는 것이 없는 가까운 자리 */
  function room(b) {
    const solid = [...c.picnic(), ...c.hard.filter(q => !c.trees().some(p => abs(p.x - q.x) < .02 && abs(p.z - q.z) < .02)), ...c.village.solidList()], cost = (x, z) => { let k = 0; for (const q of solid) { const e = q.z - z; if (e > -1.6 - q.r && e < 7.5 && abs(q.x - x) < q.r + (e < .2 ? 1.25 : 1.3 - e * .11)) k += e < .2 ? 1.5 : 1; } return k; };
    let best = [b.x, b.z], s = cost(b.x, b.z) * 10; for (let r = 1.5; r < 11 && s > 1; r += 1.5) for (let i = 0; i < 12; i++) { const x = b.x + cos(i * PI / 6) * r, z = b.z + sin(i * PI / 6) * r; if (!c.open(x, z)) continue; const q = cost(x, z) * 10 + r * .4; if (q < s) { s = q; best = [x, z]; } } return best;
  }
  function go(b) { if (st || !b || !live || c.busy()) return; st = 'wait'; c.stopWalk(); sfx.friend(4); c.flash(() => { if (st !== 'wait') return; if (!live || !c.homeA().includes(b)) { st = ''; return; } begin(b); }); }
  function begin(b) {
    a = b; b.trk?.stop(); if (hypot(b.x - hero.x, b.z - hero.z) > 14) { b.x = b.tx = hero.x - 1.4; b.z = b.tz = hero.z + .2; } /* 단추를 누르는 틈에 다른 곳으로 떠난 친구도 곁으로 온다 */ home = { x: b.x, z: b.z, a: b.a, hx: hero.x, hz: hero.z, ha: hero.a }; at = room(b); lv = min(2, my().n[b.kind] || 0); st = 'hi'; t = 0; n = 0; again = 0; miss = 0; yaw = 0; spin = 0; to = 0; joy = bad = prog = 0; F = null; shot = ''; zoom = 1; near = 0; idle = 0;
    a.x = a.tx = at[0]; a.z = a.tz = at[1]; a.a = 0; a.hop = a.vh = 0; a.tilt = a.roll = a.y = a.tw = 0; a.sy = 1; a.dry = 1; a.say = 0; a.tag.classList.remove('talk'); a.tag.textContent = name(); a.moving = false; hero.sp = 0; hero.x = at[0] - 1.9; hero.z = at[1] - 1.4; hero.y = 0;
    gone = []; clear();
    G = new THREE.Group(); const rug = new THREE.Mesh(c.G3('cud_rug', rugGeo), MAT.food /* 겨울에도 눈에 덮이지 않게 */), lamp = new THREE.Mesh(c.G3('cud_lamp', lampGeo), MAT.soft); rug.receiveShadow = true; lamp.castShadow = lamp.receiveShadow = true; lamp.position.set(-1.05, 0, -.62); lamp.scale.setScalar(1.15); /* 어두울 때 켜지는 불빛 */ glow = new THREE.Mesh(c.G3('cud_glow', () => new THREE.CylinderGeometry(.122, .122, .285, 20).translate(0, .24, 0)), new THREE.MeshBasicMaterial({ color: '#ffdb8c', transparent: true, opacity: 0, toneMapped: false })); glow.visible = false; lamp.add(glow); G.add(rug, lamp); G.position.set(at[0], 0, at[1]); c.world().add(G); kit.bare(at[0], at[1], 1.6, 8);
    a.m.userData.live.act = react; learn(); Q = plan(); c.close(1); $$.add('inderby', 'inpals'); c.lit(); screen(); c.snapCam(); say(tr('간질간질 놀이하자!')); sfx.giggle(1);
  }
  /* 다른 친구들은 잠깐 비켜 있는다 (놀이 가운데에 찾아온 친구도) */
  function clear() { for (const q of [...c.homeA(), ...c.caller()]) if (q !== a && q.x < 400 && hypot(q.x - at[0], q.z - at[1]) < 26) { if (!gone.some(g => g[0] === q)) gone.push([q, q.x, q.z]); q.x = q.tx = q.z = q.tz = 900; q.say = 0; } }
  function screen() {
    box = kit.ui('cud', `<div class="cwish off"></div><div class="cdot">${Q.map(() => `<i>${icon('heart')}</i>`).join('')}</div><button class="round crl" data-r="-1" aria-label="${tr('왼쪽으로 돌리기')}">${icon('turn')}</button><button class="round crr" data-r="1" aria-label="${tr('오른쪽으로 돌리기')}">${icon('turn')}</button><div class="cring" hidden></div>`, quit);
    for (const b of box.querySelectorAll('[data-r]')) b.onpointerdown = e => { e.stopPropagation(); to = null; spin = +b.dataset.r * 3.4; lead = 0; idle = 0; sfx.step(); };
  }
  function leave() {
    if (!st) return; if (!a) { st = ''; return; } /* 막 켜지는 틈에 나갈 때 */ const b = a, h = home; st = ''; kit.shut(); box = null; kit.bare(); G?.removeFromParent(); glow?.material.dispose(); G = glow = null; for (const [q, x, z] of gone) { q.x = q.tx = x; q.z = q.tz = z; q.said = true; } gone = []; if (b) { b.trk?.stop(); if (b.m.userData.live.act === react) b.m.userData.live.act = null; unreact(b); b.x = b.tx = h.x; b.z = b.tz = h.z; b.a = 0; b.sy = 1; b.dry = 0; b.wait = 3; b.said = true; b.face = 0; }
    hero.x = h.hx; hero.z = h.hz; hero.a = h.ha; $$.remove('inderby', 'inpals'); c.close(0); c.lit(); a = null; pts = []; $('msg').classList.add('off');
  }
  const quit = () => { if (st) c.flash(() => { leave(); c.snapCam(); }); };

  /* ---------- 말하기 ---------- */
  const chip = (p, w, cls = '') => `<b class="cp ${cls}">${p}</b><i class="cw">${HAND}</i>`;
  /* 바람 카드: 어디를 + 어떻게 */
  function show() {
    const q = Q[n], e = box?.querySelector('.cwish'); if (!e) return; const blind = again && !q.open; e.className = 'cwish w_' + (blind || q.ws ? 'no' : q.w); e.innerHTML = blind ? `<b class="cp big">${'<u>?</u>'.repeat(1)}</b><span>${tr('{0}번째는 뭐였지?', n + 1)}</span>` : `<b class="cp">${tr(PLACE[q.k][again ? 0 : q.ps])}</b><span class="cwy">${q.ws && !again ? '' : `<i class="cw">${HAND}</i>`}${tr(WAY[q.w][again ? 0 : q.ws])}</span>`; dots();
  }
  const dots = () => box?.querySelectorAll('.cdot i').forEach((e, i) => { e.className = i < n ? 'on' : i === n ? 'now' : ''; });
  function say(s, sec = 1.7) { const e = box?.querySelector('.cwish'); if (!e) return; e.className = 'cwish talk'; e.textContent = s; near = sec; }
  const help = (s, sec = 3.4) => { kit.note(s); soft = sec; };

  /* ---------- 만지기 ---------- */
  function down(x, y, id) { if (F || !/^(wish|hi|ok)$/.test(st)) return; const w = Q[n]?.k; let p = touch(x, y, w); /* 조금 전에 맞게 짚은 자리는 몸이 움직여 비켜났어도 다시 쳐 준다 */ const e = Q[n]?.hit; if (p?.k !== w && e && abs(e[2] - yaw) < .3 && hypot(e[0] - x, e[1] - y) < max(44, unit() * .26)) p = pts.filter(q => q.k === w).sort((q, r) => q.d - r.d)[0] || p; F = { id, x, y, x0: x, y0: y, px: x, py: y, t: 0, mv: 0, k: p?.k || '', p, dir: 0, last: 0, v: 0, held: 0, way: 0, turn: !p, run: 0, w, at: p?.k === w ? [x, y] : null }; if (p) { ring(x, y); if (st === 'wish') { sfx.soft(76, .05); } } else { to = null; lead = 0; } }
  function move(x, y, id) { if (!F || F.id !== id) return; F.x = x; F.y = y; }
  function up(x, y, id) {
    if (!F || F.id !== id) return; const f = F; F = null; ring(); if (f.turn) return; if (st !== 'wish') return; const mv = max(f.mv, hypot(x - f.x0, y - f.y0)); if (f.t < .42 && mv < 18 && !f.held) did('tap', 1, f);
  }
  const ring = (x, y) => { const e = box?.querySelector('.cring'); if (!e) return; e.hidden = x === undefined; if (x !== undefined) { e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.setProperty('--p', Math.round(clamp(prog / NEED[Q[n]?.w || 'tap'], 0, 1) * 360) + 'deg'); } };
  /* 어떤 손짓을 얼마나 했는지 */
  function did(way, k, f) {
    const q = Q[n]; if (st !== 'wish' || wrong > 0 || f.old) return; /* 앞 바람 때 대고 있던 손가락은 떼었다가 다시 */ idle = 0; if (f.k !== q.k) { if (way === 'tap' || way === 'hold') return no(f); f.run += k / NEED[way]; if (f.run > .42) { f.run = -.4; no(f); } return; }
    if (way !== q.w) { dull += k / NEED[way] * (way === 'stroke' || way === 'tick' ? .6 : 1); if (dull > .7) { dull = 0; wrong = .9; q.slip = (q.slip || 0) + 1; if (q.slip > 1) miss++; if (again && q.slip > 1) q.open = 1; near = 0; say(again && !q.open ? tr('거기 맞아! 그런데 다르게 만져 줘.') : tr('거기 맞아! 「{0}」 만져 줘.', tr(WAY[q.w][again ? 0 : q.slip > 1 ? 0 : q.ws])), 2); if (q.slip > 1) q.ws = 0; sfx.pop(); } return; }
    q.hit = [f.x0, f.y0, yaw]; prog += k; area = q.k; joy = min(1, joy + .35); const p = f.p?.w; if (way === 'tap') { a.sq = 1; sfx.note(72 + prog * 4, .25); if (p) burst(p.x, p.y, p.z + .1, 3, 'star', RAIN, 1.6, .1); } else if (way === 'hold') { sfx.boing(); if (p) burst(p.x, p.y, p.z + .1, 6, 'heart', PINK, 1.8, .12); }
    if (prog >= NEED[q.w] - .001) good(p);
  }
  function no(f) { wrong = 1; bad = 1; miss++; dull = 0; const q = Q[n]; q.no = (q.no || 0) + 1; sfx.no(); near = 0; if (q.no > 1 && q.ps && !again) { q.ps = 0; } if (again) q.open = 1; say(tr(q.no > 1 && BACK.test(q.k) && !faceUp(q.k) ? '빙글 돌려 보면 보일 거야!' : NO[miss % 3]), 1.5); if (q.no > 1) point(); }
  /* 만질 곳을 반짝여서 알려 준다 */
  function point() { const q = Q[n], L = pts.filter(p => p.k === q.k && p.w); if (!L.length) return; if (!faceUp(q.k)) { to = PI * .86; return; } cast(); L.sort((p, r) => p.z - r.z); for (const p of L.slice(0, 3)) burst(p.w.x, p.w.y, p.w.z + .12, 2, 'star', ['#ffe27a', '#fff'], .7, .15, { g: -.2, l: 1.4 }); sfx.twinkle(); }
  function good(p) {
    st = 'ok'; t = 0; prog = 0; joy = 1; const last = n + 1 >= Q.length; F && (F.held = 1); ring(); jump(a); sfx.giggle(1 + n % 3); sfx.coin(); burst(a.x, 1.2, a.z + .3, 9, 'heart', PINK, 2.6, .18); if (p) burst(p.x, p.y, p.z, 5, 'star', RAIN, 2.2, .13); say(tr(YES[(n + again * 2) % 4]), 1.2); n++; dots(); soft = 0; kit.note(''); if (last && lv && !again) t = -.7;
  }
  function next() {
    if (F) F.old = 1; prog = 0; dull = 0; idle = 0; lead = 0; to = 0; if (n < Q.length) { st = 'wish'; t = 0; near = 0; show(); sfx.friend(2 + n); return; }
    if (lv && !again) { again = 1; n = 0; for (const q of Q) { q.no = q.slip = 0; } st = 'wish'; t = 0; near = 0; show(); help(tr('이번엔 처음부터 순서대로 만져 줘!'), 4); sfx.friend(6); return; } big();
  }

  /* ---------- 마무리: 새 재롱 ---------- */
  function big() { st = 'show'; t = 0; to = 0; joy = 0; F = null; ring(); box.classList.add('cend'); near = 0; const e = box.querySelector('.cwish'); e.className = 'cwish off'; kit.note(''); }
  function play() { st = 'trick'; t = 0; unreact(a); a.m.userData.live.act = null; const [, sec] = TRICKS[a.kind][1]; shot = ''; a.half = sec * (CLICK[a.kind] || .5); if (!c.tricks.play(a, 1, { say: s => say(s, 1), then: end })) end(); }
  function end() {
    if (st !== 'trick') return; st = 'end'; a.m.userData.live.act = react; const D = my(), k = a.kind, today = dayNo(), first = D.d[k] !== today, fresh = !(seen1(k) & 2), n3 = miss < 2 ? 3 : miss < 5 ? 2 : 1, pay = [6, 12, 18][n3 - 1] + (first ? 8 : 0) + (fresh ? 10 : 0), was = S.love[k] || 0; D.n[k] = (D.n[k] || 0) + 1; D.d[k] = today; S.trk ??= {}; S.trk[k] = seen1(k) | 2; const up = (first ? grow(S, k, n3 > 1 ? 2 : 1) : []).map(h => [k, h]); c.did('cud'); c.addStars(pay); c.save(); sfx.win();
    const trick = tr(TRICKS[k][1][0]); modal(`<h2>${fresh ? tr('새 재롱을 보여 줬어요!') : tr('{0} 기분이 최고예요!', josa(name(), '이', '가'))}</h2>${shot?.length > 9 ? `<div class="polar"><img alt="" src="${shot}"></div>` : `<img alt="" src="${c.thumb('a', k)}">`}${kit.stars(n3)}<p><b>${trick}</b></p><div class="pfr">${`<span>${heartRow(icon, S.love[k], S.love[k] > was ? 'up' : '')}<small>${name()}</small></span>`}</div>${lv < 2 && D.n[k] < 3 ? `<p class="sit2">${tr('다음에는 더 재미있는 수수께끼를 낼게요!')}</p>` : ''}<p class="pay">${icon('star', 'star')}+${pay}</p><div class="row"><button class="btn soft" data-k="x">${tr('그만하기')}</button><button class="btn" data-k="go">${tr('한 번 더')}</button></div>`, q => c.friendGifts(up, () => gift(() => { if (!st) return; if (q === 'go') { const b = a; leave(); begin(b); } else quit(); })));
  }
  const seen1 = k => S.trk?.[k] || 0;
  /* 재롱을 많이 알게 되면 꾸미기 선물 */
  function gift(then) { const q = prizesOf('trk').find(q => q[1] <= seen(S) && !S.gift[DECOS[q[0]][3]]); if (!q) return then?.(); const s = tr(c.prize(q[0])); c.save(); sfx.win(); modal(`<h2>${tr('선물이에요!')}</h2><img alt="" src="${c.thumb('d', q[0])}"><p>${tr('재롱을 {0}가지나 알게 됐어요! 선물 「{1}」, 꾸미기에서 놓아 보세요.', q[1], s)}</p><button class="btn" data-k="x">${tr('좋아요')}</button>`, () => then?.()); }

  /* ---------- 친구의 몸짓 ---------- */
  let sway = 0, look = 0, tilt = 0; const touched = new Set();
  function unreact(b) { const B = b?.m.bones; if (!B) return; for (const k of touched) B[k]?.scale.setScalar(1); touched.clear(); }
  function react() {
    if (!a) return; const B = a.m.bones, j = joy, add = (k, x, y, z) => { if (B[k]) { B[k].rotation.x += x; B[k].rotation.y += y; B[k].rotation.z += z; } }, w = Q[min(n, Q.length - 1)]?.w, q = w === 'tick' ? 1 : .35;
    add('head', .07 * j, look * .3, -tilt * .22 * j + sin(T * 26) * .05 * j * q); add('body', 0, 0, sin(T * 28) * .04 * j * q); if (bad > 0) add('head', 0, sin(bad * 22) * .3 * min(1, bad * 2), 0); if (B.eyeL && j > .05) { const s = max(.1, 1 - 1.1 * j); B.eyeL.scale.y = min(B.eyeL.scale.y, s); B.eyeR.scale.y = B.eyeL.scale.y; }
    if (area === 'ear') { add('earL', 0, 0, sin(T * 30) * .2 * j); add('earR', 0, 0, -sin(T * 30 + 1) * .2 * j); } if (area === 'paw') { add('legFL', -.45 * j * (.6 + .4 * sin(T * 16)), 0, 0); add('armL', 0, 0, .3 * j * sin(T * 16)); add('armR', 0, 0, -.3 * j * sin(T * 16)); } if (/wing|fin/.test(area)) { add('wingL', 0, 0, abs(sin(T * 13)) * .6 * j); add('wingR', 0, 0, -abs(sin(T * 13)) * .6 * j); } add('tail', 0, sin(T * (9 + 9 * j)) * (.1 + .4 * j), 0);
  }

  /* ---------- 매 순간 ---------- */
  function step(dt, t0) {
    if (!live) return; T = t0; if (!a || !st || st === 'wait') return; if (!c.homeA().includes(a) || a.x > 400) { leave(); c.snapCam(); return; } clear(); const lit = c.dusk(); if (glow) { glow.visible = lit > .02; glow.material.opacity = lit * (.9 + .06 * sin(T * 7) * sin(T * 3.1)); } t += dt; if (soft > 0 && (soft -= dt) <= 0) kit.note(''); if (c.quiet()) { F = null; ring(); return; }
    bad = max(0, bad - dt * 1.3); wrong = max(0, wrong - dt); if (near > 0 && (near -= dt) <= 0 && st === 'wish') show(); hero.x = at[0] - 1.9; hero.z = at[1] - 1.4; hero.sp = 0;
    let on = 0; if (F) { F.t += dt; const dx = F.x - F.px, dy = F.y - F.py, d = hypot(dx, dy); F.px = F.x; F.py = F.y; F.mv = max(F.mv, hypot(F.x - F.x0, F.y - F.y0)); if (F.turn) { yaw += dx / unit() * 1.5; spin = spin * .6 + dx / unit() * 1.5 / max(dt, .008) * .4; lead = 0; idle = 0; }
      else { const u = unit(), p = d > .5 || !F.p ? touch(F.x, F.y, Q[n]?.k) : F.p; const w0 = Q[n]?.k; if (p) { F.p = p; F.k = p.k; } else F.k = ''; /* 한번 맞게 짚은 곳은 조금 벗어나도 그대로 쳐 준다 */ if (F.k === w0) F.at = F.at && hypot(F.at[0] - F.x, F.at[1] - F.y) < u * .3 ? F.at : [F.x, F.y]; else if (F.at && F.w === w0 && hypot(F.at[0] - F.x, F.at[1] - F.y) < max(44, u * .3)) F.k = w0; F.w = w0; const v = d / u / max(dt, .004); F.v += (v - F.v) * min(1, dt * 9); F.last += dt; const m = abs(dx) > abs(dy) ? Math.sign(dx) : Math.sign(dy) * 2; if (d > u * .008 && m) { const big = abs(m) === abs(F.dir) ? m === -F.dir : F.dir && F.way > .06; if (big && F.way > .035) { F.rate = F.rate ? F.rate * .5 + F.last * .5 : min(.4, F.last); F.last = 0; F.way = 0; if (F.rate < .42 && F.k) { on = 1; did('tick', 1, F); if (F && Q[n]?.w === 'tick' && F.k === Q[n].k) sfx.note(76 + random() * 12, .08); } } F.dir = m; F.way += d / u; }
        /* 천천히 쓰다듬기: 한쪽으로 길게, 너무 빠르지 않게 */ if (F && F.k && d > 0 && F.v < 2.6 && !(F.rate < .3 && F.last < .4)) { const e = d / u / 1.15; on = on || F.k === Q[n]?.k; F.tick = (F.tick || 0) + e; did('stroke', e, F); if (F && F.tick > .14) { F.tick = 0; if (F.k === Q[n]?.k && Q[n].w === 'stroke') { sfx.soft(67 + prog * 12, .16); const w = F.p?.w; if (w) burst(w.x, w.y, w.z + .1, 1, 'heart', PINK, 1, .1); } } }
        /* 꾸욱 */ if (F && F.k && F.mv < 16 && F.t > .45) { press = min(1, (F.t - .45) / .5); if (press >= 1 && !F.held) { F.held = 1; did('hold', 1, F); } } if (F) ring(F.x, F.y); } }
    if (!F || F.mv >= 16 || F.held) press = max(0, press - dt * 4); a.sy = 1 - .12 * press; if (F && !F.turn) { const cx = SCR.w / 2; look += (clamp((F.x - cx) / (SCR.w * .4), -1, 1) - look) * min(1, dt * 6); tilt = look; if (on && F.k === Q[n]?.k) joy = min(1, joy + dt * 4); } else look *= 1 - min(1, dt * 3); joy = max(0, joy - dt * (st === 'ok' ? .6 : 1)); if (joy > .18 && st !== 'trick') a.joy = .12;
    /* 돌리기 */ if (!F?.turn) { if (to !== null) { let d = to - yaw; d = atan2(sin(d), cos(d)); yaw += d * min(1, dt * 5); } else { yaw += spin * dt; spin *= Math.exp(-dt * 2.6); } } a.a = yaw;
    if (st === 'hi' && t > 1.5) { st = 'wish'; t = 0; near = 0; show(); if (!Object.keys(my().n).length) help(tr('손가락으로 친구를 만져 주세요.'), 4); }
    else if (st === 'ok' && t > 1.25) next();
    else if (st === 'wish') { idle += dt; const q = Q[n]; if (!again && !lv && !faceUp(q.k) && t > 1.1 && lead === 0 && !F) { lead = 1; to = PI * .86; } if (lv && !faceUp(q.k) && idle > 5 && lead === 0 && !again) { lead = 1; help(tr('빙글 돌려 보면 보일 거야!')); idle = 0; } else if (idle > 9) { idle = 2; if (again) { q.open = 1; near = 0; show(); } else if (q.ps || q.ws) { q.ps = q.ws = 0; near = 0; show(); } point(); } }
    else if (st === 'show') { zoom += (1.42 - zoom) * min(1, dt * 3); if (t > .75) play(); } else if (st === 'trick') { if (!shot && a.trk && a.trk.t > a.half) { const g = a.m.position, p = c.project(g.x, .75 + max(0, g.y) * .9, g.z); shot = kit.snap(p[0], p[1], unit() * (a.kind === 'sheep' ? 3.7 : 3)) || 'x'; } }
  }
  function view(l, e, tall, asp) { if (!a || !st || st === 'wait') return false; const wide = tall ? .8 : 1.25; D = max(4.6, wide / (T17 * asp)); const d = D * zoom, up = .19, y = tall ? .8 : asp > 1.5 ? .66 : .74; l.set(at[0], y + (zoom - 1) * .5, at[1]); e.set(at[0], y + (zoom - 1) * .5 + sin(up) * d, at[1] + cos(up) * d); return true; }

  return {
    start() { live = true; st = ''; a = null; G = null; gone = []; }, stop() { if (st) { leave(); } live = false; }, step, go, leave, gift, view, get busy() { return !!st; }, get who() { return a; }, get st() { return st; }, get q() { return Q[n]; }, get plan() { return Q; }, get again() { return again; }, get yaw() { return yaw; }, set yaw(v) { to = null; yaw = v; spin = 0; }, get miss() { return miss; }, get pts() { return pts; }, cast, touch,
    lead(q) { if (!st || st === 'wait') return false; if (q === a) { a.x = at[0]; a.z = at[1]; a.moving = false; return true; } return gone.some(g => g[0] === q); },
    tap(e) { if (!st) return false; if (e) down(e.clientX, e.clientY, e.pointerId); return true; }, rub(e) { move(e.clientX, e.clientY, e.pointerId); }, lift(e) { up(e.clientX, e.clientY, e.pointerId); },
    /* 깔개 둘레와 카메라 앞의 긴 풀을 눕힌다 */ mow: () => st && st !== 'wait' ? [{ x: at[0], z: at[1], r: 3 }, { x: at[0], z: at[1] + 2.5, r: 3.2 }, { x: at[0], z: at[1] + 4.9, r: 2.8 }] : [],
    pose() { if (st && st !== 'wait' && hero.m) hero.m.g.visible = false; }, fires: () => st && st !== 'wait' ? [{ x: at[0] - .6, z: at[1] + .5, y: 1, r: 5.4, k: .6 }] : [],
  };
}
