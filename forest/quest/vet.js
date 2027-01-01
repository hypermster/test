// 숲속 동물 병원: 아픈 친구의 말을 듣고, 네 가지 도구로 살펴서 왜 아픈지 알아낸 다음, 손으로 직접 낫게 해 준다.
import { SCR } from '../size.js';
import { THREE, Clay, SHAPES, mesh, own, rnd, int, pick, clamp, ease, shuffle, shout, tr } from './kit.js';
import { worn } from '../coat.js';
import { clinic, plate, skeleton, xray, ghostMat, boneMat, TOYS, TINY, HAND, ICON, handMat, handTint } from './vetkit.js';
import { CURES } from './vetcure.js';
const { sin, cos, abs, hypot, atan2, min, max, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), LOFT = 1.95;

/* 왜 아플까: [이름, 확실히 알 수 있는 도구] */
export const WHY = { thorn: ['가시가 박혔어요', 'lens'], burr: ['도깨비풀이 붙었어요', 'lens'], sand: ['눈에 모래가 들어갔어요', 'lens'], bone: ['뼈에 금이 갔어요', 'xray'], swallow: ['물건을 삼켰어요', 'xray'], overeat: ['너무 많이 먹었어요', 'steth'], hungry: ['배가 고파요', 'steth'], hiccup: ['딸꾹질이 나요', 'steth'], lonely: ['마음이 외로워요', 'steth'], cold: ['열이 나요', 'temp'] };
/* 친구가 하는 말: 같은 말이라도 까닭은 여러 가지다 */
const SAY = [[['thorn', 'bone'], ['걸을 때마다 발이 아파…', '폴짝 뛰려고 하면 아야야!']], [['swallow', 'overeat', 'hungry'], ['배가 이상해…', '배에서 자꾸 소리가 나!']], [['cold', 'hungry', 'lonely'], ['힘이 하나도 없어…', '오늘은 놀고 싶지 않아…']], [['hiccup', 'burr'], ['가만히 있을 수가 없어!', '몸이 자꾸 움찔움찔해!']], [['sand', 'cold', 'lonely'], ['눈물이 자꾸 나…', '눈을 뜨고 있기가 힘들어…']]];
const TOOLS = { lens: ['돋보기', '돋보기를 끌어서 작은 것을 찾아봐요.'], steth: ['청진기', '반짝이는 곳에 대고 소리를 들어요.'], xray: ['엑스레이', '판을 끌어서 다리뼈와 배 속을 봐요.'], temp: ['온도계', '이마에 대고 잠깐 기다려요.'] };
/* 도구가 알려 주는 것 */
const NOTE = { lens: { thorn: '발에 가시가 콕!', burr: '도깨비풀이 잔뜩!', sand: '눈에 모래알!', ok: '깨끗해요' }, steth: { cold: '콩콩콩! 빨라요', lonely: '콩… 힘이 없어요', hungry: '꼬르륵~', overeat: '부글부글', swallow: '달그락달그락', hiccup: '딸꾹! 딸꾹!', ok: '튼튼해요' }, xray: { bone: '뼈에 금이 갔어요', swallow: '배 속에 물건이!', overeat: '배가 빵빵해요', hungry: '배가 텅 비었어요', ok: '튼튼해요' }, temp: { cold: '뜨끈뜨끈!', ok: '딱 좋아요' } };
const THANKS = ['이제 하나도 안 아파! 고마워!', '와, 몸이 가벼워졌어!', '너는 최고의 의사 선생님이야!', '다음에 놀러 올게!', '고마워! 나 이제 뛰어놀 수 있어!'];
const FOUR = ['rabbit', 'deer', 'fox', 'cat', 'puppy', 'sheep', 'unicorn', 'turtle'];

export default function start(c) {
  const L = c.lv - 1, h = c.hero, N = [2, 3, 4][L], room = clinic(c, LOFT), glass = plate(c), book = c.keep('vet') || { n: 0, l: [], u: [] }; book.l.slice(-8).forEach((k, i) => room.hang(k, i));
  /* ---------- 오늘의 환자 ---------- */
  const used = book.u || [], pool = L ? Object.keys(WHY) : ['thorn', 'burr', 'swallow', 'hungry', 'hiccup', 'cold'], order = shuffle(pool).sort((a, b) => used.lastIndexOf(a) - used.lastIndexOf(b)), kinds = window.__vet?.slice() || shuffle(Object.keys(c.names)), Q = [];
  for (let i = 0; i < N; i++) {
    let ill = order[i]; if (!book.n && !i) ill = 'thorn'; else if (Q.some(q => q.ills.includes(ill))) ill = order.find(k => !Q.some(q => q.ills.includes(k))); const ills = [ill]; if (L === 2 && i === N - 1) ills.push(order.find((k, j) => j > i && k !== 'lonely' && k !== 'swallow') || 'burr');
    const ok = k => ills.includes('bone') ? FOUR.includes(k) : ills.includes('thorn') ? k !== 'seal' && k !== 'duck' : ills.includes('burr') ? !/hedgehog|turtle/.test(k) : true, k = kinds.splice(max(0, kinds.findIndex(ok)), 1)[0], a = c.animal(k, (i - (N - 1) / 2) * (N > 3 ? .98 : 1.15), -2.95); a.y = LOFT; a.a = 0; Q.push({ kind: k, a, ills, sx: a.x, worn: [], items: [] });
  }
  /* ---------- 화면 아래(가로는 오른쪽) 진찰 수첩 ---------- */
  const box = document.createElement('div'), talk = document.createElement('div'); box.className = 'vt'; talk.className = 'vy'; talk.hidden = true; c.ui.append(talk, box);
  box.innerHTML = `<p class="vp"></p><div class="vm" hidden><i></i></div><div class="vl">${Object.entries(TOOLS).map(([k, t]) => `<button class="vb" data-t="${k}">${ICON[k]}<b>${tr(t[0])}</b><i></i></button>`).join('')}</div><div class="vc" hidden></div><div class="vg"><button class="vr" data-r="-1" aria-label="${tr('왼쪽으로 돌리기')}">${c.icon('turn')}</button><button class="btn sun" data-ok>${tr('알았어요!')}</button><button class="vr" data-r="1" aria-label="${tr('오른쪽으로 돌리기')}">${c.icon('turn')}</button></div><canvas class="vw" width="300" height="60" hidden></canvas>`;
  const E = s => box.querySelector(s), P1 = E('.vp'), bar = E('.vm'), tools = E('.vl'), cards = E('.vc'), feet = E('.vg'), wave = E('.vw'), wx = wave.getContext('2d'); let pb = 0, pr = 0, pk = '';
  const measure = () => { const no_ = box.classList.contains('off'), k = SCR.w + 'x' + SCR.h + ph + (tool || '') + P1.textContent.length + no_; if (k !== pk) { pk = k; if (no_) { pb = pr = 0; return; } if (SCR.w > SCR.h) { pr = box.offsetWidth; pb = 0; } else { pb = box.offsetHeight; pr = 0; } } };
  const say = t => { P1.textContent = t; }, prog = k => { bar.firstChild.style.width = clamp(k, 0, 1) * 100 + '%'; };
  /* ---------- 상태 ---------- */
  let ph = 'wait', t = 0, no = -1, P = null, a = null, tool = null, ptr = { x: 0, y: 0, on: false, id: -1 }, yaw = 0, foc = null, set_ = 0, cure = null, wrong = 0, quiet = 0, sk = null, slipT = 0, line = '', turnN = 0, big = 0, boo = 0, hug = 0, over = 0, healed = 0, nag = 0;
  const made = [], flying = [], pops = [], cursors = [], heldM = {}, _v = V(); Object.assign(h, { x: 1.2, z: -.95, a: -.7, y: 0 });
  const scr = p => c.project(p.x, p.y, p.z), pos = m => { const p = m.getWorldPosition(V()); return m.userData.worn ? seen(p) : p; };
  /* 그림옷은 몸을 조금 돌리고 눕혀서 그린다: 몸의 한 점이 화면에 실제로 보이는 자리 */
  const inv_ = new THREE.Matrix4(), ax_ = V(), o_ = V(), Y_ = V(0, 1, 0), seen = p => { const f = a?.m.userData.coat?.fit; if (!f) return p; p.applyMatrix4(inv_.copy(a.m.matrixWorld).invert()).applyAxisAngle(Y_, f.uYaw.value).applyMatrix4(a.m.matrixWorld); o_.setFromMatrixPosition(a.m.matrixWorld); return p.sub(o_).applyAxisAngle(ax_.set(1, 0, 0).applyQuaternion(c.cam.quaternion), -f.uTilt.value).add(o_); };
  const skins = [], stick = g => { const fit = a.m.userData.coat?.fit; let M = a.pin_; if (!M) { M = new THREE.MeshLambertMaterial({ vertexColors: true }); M.defines = { G_CLAY: '' }; if (fit) worn(fit, .09, M); a.pin_ = M; skins.push([a, M]); } const m = mesh(g, M); m.castShadow = false; m.frustumCulled = false; if (fit) { m.userData.worn = true; m.onBeforeRender = (r, s, cam) => M.userData.aim(cam); } return m; };
  const ray = (x, y, p) => { const d = V(x / SCR.w * 2 - 1, 1 - y / SCR.h * 2, .5).unproject(c.cam).sub(c.cam.position).normalize(), n = V(0, 0, 1).applyQuaternion(c.cam.quaternion), k = p.clone().sub(c.cam.position).dot(n) / d.dot(n); return d.multiplyScalar(k).add(c.cam.position); };
  /* 몸의 자리들 */
  const REST = {};
  function body(P) { const B = P.a.m.bones, at = n => B[n].userData.at, E = at('eyeL'), H = at('head'), Y = at('body'), g = P.a.m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const top = min(g.boundingBox.max.y, E.y + .62); P.four = !!B.legFL || P.kind === 'seal'; P.h = top;
    return P.at = { eyeL: ['head', [E.x, E.y, E.z + .03]], eyeR: ['head', [-E.x, E.y, E.z + .03]], fore: ['head', [0, E.y + .2, E.z - .03]], mouth: ['head', [0, E.y - .14, E.z + .04]], top: ['head', [0, top, H.z]], mid: ['body', [0, top * .5, P.four ? -.05 : 0]], chest: ['body', P.four ? [0, Y.y - .02, Y.z + .32] : [0, (Y.y + H.y) / 2, Y.z + .22]], tummy: ['body', P.four ? [0, Y.y - .06, Y.z - .1] : [0, Y.y - .05, Y.z + .1]], belly: ['body', P.four ? [.2, Y.y - .04, Y.z - .08] : [0, Y.y - .05, Y.z + .26]], back: ['body', [0, Y.y - .05, (B.tail ? at('tail').z : -.35) - .05]] }; }
  const at = n => { const [b, p] = P.at[n], B = a.m.bones[b]; const w = B.localToWorld(V(...p).sub(B.userData.at)); return ph === 'exam' && tool === 'xray' || cure?.plate ? w : seen(w); };
  /* 털 위의 한 점에 작은 것을 붙인다 */
  function pin(geo, key, test, dirOf, s = 1, bone) {
    const g = a.m.geometry, p = g.attributes.position, n = g.attributes.normal, si = g.attributes.skinIndex, w = g.attributes.skinWeight; let best = -1, bs = -1e9; for (let k = 0; k < 1500; k++) { const i = int(p.count); if (bone) { let j = 0; for (let k = 1; k < 4; k++) if (w.getComponent(i, k) > w.getComponent(i, j)) j = k; if (!bone.test(a.m.skeleton.bones[si.getComponent(i, j)].name)) continue; } const v = test([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)]); if (v > bs) { bs = v; best = i; } } if (bs < -900) return null;
    let j = 0; for (let k = 1; k < 4; k++) if (w.getComponent(best, k) > w.getComponent(best, j)) j = k; const B = a.m.skeleton.bones[si.getComponent(best, j)], N = V(n.getX(best), n.getY(best), n.getZ(best)).normalize(), q = { p: V(p.getX(best), p.getY(best), p.getZ(best)), n: N, bone: B, az: atan2(N.x, N.z), s }, d = dirOf(N), m = stick(c.G3('vet_' + key, geo)); m.position.copy(q.p).addScaledVector(N, .015).sub(B.userData.at); m.quaternion.setFromUnitVectors(d.up ? V(0, 1, 0) : V(0, 0, 1), d.v); m.scale.setScalar(s); m.layers.set(1); B.add(m); return Object.assign(q, { m, base: m.position.clone(), dl: d.v.clone(), on: false, t: 0 });
  }
  const facing = q => cos(q.az + a.a);
  function items(ill) {
    const L_ = P.items, g = a.m.geometry; if (ill === 'thorn') for (let i = 0; i < 1 + L; i++) { const leg = /^leg/, prick = low => pin(TINY.thorn, 'thorn', (p, n) => { const f = hypot(n[0], n[2]); return p[1] > (low ? .17 : .24) || p[1] < .05 || f < (low ? .3 : .6) || (P.four && !L && p[2] < 0) || L_.some(e => hypot(e.p.x - p[0], e.p.z - p[2]) < .2) ? -999 : f * 2 + (P.four && p[2] > 0 ? .6 : 0) + rnd(); }, n => ({ up: 1, v: n.clone().multiplyScalar(.8).add(V(rnd(-.35, .35), rnd(.25, .6), rnd(-.2, .2))).normalize() }), 1.3, low ? null : leg), q = prick() || prick(1); if (q) L_.push({ ...q, k: ill }); }
    if (ill === 'burr') for (let i = 0; i < [5, 7, 9][L]; i++) { const q = pin(TINY.burr, 'burr', (p, n) => p[1] < .24 || (p[2] > .28 && p[1] > .42 && p[1] < P.h * .8) || n[1] < -.2 || L_.some(e => hypot(e.p.x - p[0], e.p.y - p[1], e.p.z - p[2]) < .2) ? -999 : rnd() + (hypot(n[0], n[2]) > .7 ? .5 : 0), n => ({ v: n }), rnd(1, 1.35)); if (q) L_.push({ ...q, k: ill }); }
    if (ill === 'sand') { const eye = pick(['eyeL', 'eyeR']), [b, p] = P.at[eye], B = a.m.bones[b], m = stick(c.G3('vet_sand', TINY.sand)), n = V(p[0] * .8, 0, 1).normalize(); m.castShadow = false; m.position.set(...p).sub(B.userData.at).addScaledVector(n, .02).add(V(0, -.045, 0)); m.quaternion.setFromUnitVectors(V(0, 0, 1), n); m.layers.set(1); B.add(m); L_.push({ k: ill, eye, m, n, s: 1, az: atan2(n.x, n.z), t: 0, base: m.position.clone(), dl: n }); }
    if (L && ill !== 'burr' && Math.random() < .55) { const q = pin(TINY.bug, 'bug', (p, n) => p[1] < .3 || p[2] > .25 || hypot(n[0], n[2]) < .5 ? -999 : rnd(), n => ({ v: n }), 1); if (q) L_.push({ ...q, k: 'bug' }); }
  }
  /* 배 속과 뼈: 엑스레이로만 보인다 */
  function inside(ill) {
    const B = a.m.bones.body, y = B.userData.at, T = V(...P.at.tummy[1]).sub(y), put = (m, p) => { xray(m); m.position.copy(T).add(p || V()); B.add(m); P.in.push(m); return m; }, st = put(new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), ghostMat('#ff9fc0', .8))); st.scale.set(...(P.four ? [.17, .15, .22] : [.2, .19, .15])); st.renderOrder = 4; P.in.push(st);
    const gold = () => boneMat('#ffe9a0', '#c98a1c'), bit = (x, y, z, s, col) => { const m = put(new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), boneMat(...col)), V(x, y, z)); m.scale.setScalar(s); };
    if (ill === 'swallow') { P.what = pick(Object.keys(TOYS)); P.toy = put(new THREE.Mesh(TOYS[P.what][1](), gold())); P.toy.scale.setScalar(.82); P.toy.renderOrder = 5; }
    else if (ill === 'overeat') { st.scale.multiplyScalar(1.25); const C = [['#ffb3c6', '#c9466e'], ['#ffe9a0', '#c98a1c'], ['#c8f0b8', '#3f9a5a'], ['#cfc0ff', '#6a52c8']]; for (let k = 0; k < 13; k++) { const u = 1 - 2 * (k + .5) / 13, r = Math.sqrt(1 - u * u), q = k * 2.4; bit(cos(q) * r * .13, u * .12, sin(q) * r * (P.four ? .17 : .1), .056, C[k % 4]); } }
    else if (ill !== 'hungry') for (let k = 0; k < 4; k++) bit((k % 2 - .5) * .1, -.07 + (k >> 1) * .03, (k - 1.5) * .05, .034, ['#ffe9a0', '#c98a1c']);
    if (ill === 'bone') { const n = pick(Object.keys(sk.legs).filter(n => !sk.legs[n].up && (L || /F/.test(n)))), q = sk.legs[n], G = a.m.geometry.attributes, g = G.position, bi = a.m.skeleton.bones.indexOf(a.m.bones[n]), X = [], Z = [], top = clamp(q.p.y, .14, .28); for (let i = 0; i < g.count; i++) { const y = g.getY(i); let w = 0; for (let j = 0; j < 4; j++) if (G.skinIndex.getComponent(i, j) === bi) w += G.skinWeight.getComponent(i, j); if (w > .5 && y > .05 && y < top) { X.push(g.getX(i)); Z.push(g.getZ(i)); } } const mid_ = (A, d) => A.length > 5 ? [(Math.min(...A) + Math.max(...A)) / 2, (Math.max(...A) - Math.min(...A)) / 2] : [d, .1], [mx, rx] = mid_(X, q.p.x), [mz, rz] = mid_(Z, q.p.z); P.leg = { n, p: q.p, x: mx - q.p.x, z: mz - q.p.z, rx, rz: min(rz, rx * 1.35), top };
      const z = new Clay(), y0 = .19 - q.p.y; for (const [x, y, r] of [[-.035, .03, -.7], [0, .005, .75], [.035, -.022, -.7]]) z.add('box', '#ffffff', [x, y0 + y, .05], [.052, .016, .02], [0, 0, r]); const m = xray(new THREE.Mesh(z.build(), new THREE.MeshBasicMaterial({ color: '#ff4f62', depthTest: false, transparent: true }))); m.renderOrder = 9; a.m.bones[n].add(m); P.crack = m; P.in.push(m); }
  }
  /* 소리가 나는 두 곳 */
  const HEAR = ill => ({ chest: /cold|lonely|hiccup/.test(ill) ? ill : 'ok', tummy: /hungry|overeat|swallow/.test(ill) ? ill : 'ok' });
  const rings = ['chest', 'tummy', 'fore'].map(k => { const m = own(new THREE.Mesh(new THREE.TorusGeometry(.11, .016, 8, 32), new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, depthTest: false }))); m.renderOrder = 960; m.castShadow = false; m.visible = false; m.k = k; c.g.add(m); return m; });

  /* ---------- 손에 든 도구, 튕겨 나가는 것, 떠오르는 말 ---------- */
  function hold(geo, key, s = 1, tint) { const m = heldM[key] ??= (() => { const q = new THREE.Mesh(c.G3('vetH_' + key, geo), tint ? handTint() : handMat()); if (tint) own(q); q.renderOrder = 994; q.castShadow = false; c.g.add(q); return q; })(); m.scale.setScalar(s); m.visible = false; let first = true; return { m, on: true, move(p, dt, k = 24) { m.visible = true; if (first) { m.position.copy(p); first = false; } else m.position.lerp(p, 1 - Math.exp(-k * dt)); }, off() { m.visible = false; } }; }
  const steth = hold(HAND.steth, 'steth', .92), temp = hold(HAND.temp, 'temp', .95), red = own(new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1, 10), new THREE.MeshBasicMaterial({ color: '#ff5f6d', transparent: true }))); red.renderOrder = 995; red.castShadow = false; red.visible = false; heldM.temp.add(red);
  const pop = (text, p) => { const d = document.createElement('div'); d.className = 'vu'; d.textContent = text; c.ui.append(d); pops.push({ d, p: p.clone(), t: 0 }); };
  const CTX = {
    c, L, scr, pos, ray, at, stick, seen, facing, hold, pop, say, prog, get P() { return P; }, get a() { return a; }, ptr, yaw: v => { yaw = v; set_ = 0; }, focus: (p, w, hh) => { foc = { p, w, h: hh }; set_ = 0; }, calm: (k = .45) => set_ > k && abs(wrap(yaw - a.a)) < .07 && healed <= 0,
    add: m => { c.g.add(m); made.push(m); }, away: () => sin(yaw) > 0 ? -1 : 1, still: v => { a.m.userData.live.off = v; }, talk: (s, keep) => speak(s, keep ? 1e9 : 3), slip: (s, mute) => { slipT = 1.5; speak(s, 1.6); if (!mute) { c.sfx.squeak(); shakeT = .35; } }, shake: () => { shakeT = .5; c.sfx.no(); },
    fling: (geo, key, p, d, s = 1, toy) => { const m = mesh(c.G3((toy ? 'vetT_' : 'vet_') + key, geo)); m.position.copy(p); m.scale.setScalar(s); c.g.add(m); flying.push({ m, v: d.clone().multiplyScalar(toy ? 1.6 : 3).add(V(0, toy ? 2.4 : 1.2, 0)), t: 0, toy, s }); },
    patch: q => { const m = stick(c.G3('vet_aid', TINY.aid)); m.position.copy(q.base); m.quaternion.setFromUnitVectors(V(0, 0, 1), q.n); m.rotateZ(rnd(-.5, .5)); m.castShadow = false; q.bone.add(m); P.worn.push(m); },
    cursor: svg => { const d = document.createElement('div'); d.className = 'vk'; d.innerHTML = svg; c.ui.append(d); cursors.push(d); return { move(x, y) { d.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }, off() { d.remove(); } }; },
    gauge: k => { bar.classList.toggle('hot', k > .02); }, hug: v => { hug = v; }, boo: () => { boo = .9; h.cheer = .9; c.sfx.boing(); c.sfx.giggle(); shout(c, tr('까꿍!')); c.jump(a); const p = at('mid'); c.burst(p.x, p.y + .4, p.z + .4, 12, 'star', ['#ffd24a', '#ff9fc0'], 4, .1); },
    heal(d = .9) { if (healed) return; healed = .01; prog(1); c.after(d, joy); },
  }; let shakeT = 0, tm = 0, words = 0;
  const wrap = x => atan2(sin(x), cos(x));
  function speak(s, dur = 3) { line = s; words = s ? dur : 0; talk.textContent = s; talk.hidden = !s; talk.classList.remove('in'); void talk.offsetWidth; talk.classList.add('in'); }
  /* ---------- 차례 ---------- */
  function next() {
    no++; if (no >= N) return end(); P = Q[no]; a = P.a; P.in = []; P.at = body(P); REST.on = 1; ph = 'down'; t = 0; P.step = 0; tool = null; speak(''); c.jump(a); c.sfx.chirp(); foc = { p: () => V(.12, .92, 0), w: 2.75, h: 2.3 }; yaw = P.four ? .8 : .35;
  }
  function begin() {      // 진찰 시작
    ph = 'exam'; t = 0; quiet = 0; P.ill = P.ills[P.step]; P.note = {}; P.heard = {}; P.seen = {}; P.items = []; P.in = []; healed = 0; cure = null; turnN = 0; yaw = P.four ? .8 : .35; sk = skeleton(a); inside(P.ill); items(P.ill); foc = { p: () => V(P.four ? .02 : .1, .3 + P.h * .44, 0), w: 2.3, h: P.h + .95 }; set_ = 0;
    const g = pick(SAY.filter(q => q[0].includes(P.ill))); P.ask = g; P.line = tr(P.step ? '어? 아직 이상한 데가 있어…' : pick(g[1])); speak(P.line, 1e9); tools.hidden = feet.hidden = false; cards.hidden = bar.hidden = wave.hidden = true; tools.querySelectorAll('.vb').forEach(b => { b.className = 'vb'; b.lastChild.textContent = ''; }); say(tr('도구를 골라 어디가 아픈지 살펴봐요.')); box.classList.remove('off'); document.getElementById('msg').classList.add('off'); ok_();
  }
  const ok_ = () => { const L_ = Object.values(P.note), can = L_.some(q => q !== 'ok') || L_.length >= 3; feet.children[1].classList.toggle('no', !can); feet.children[1].classList.toggle('go', L_.some(q => q !== 'ok')); return can; };
  function use(k) { if (ph !== 'exam') return; tool = tool === k ? null : k; if (tool) { c.sfx.click(); say(tr(TOOLS[k][1])); big = 0; tm = 0; const p = scr(at('mid')); ptr.x = p[0] + min(SCR.w, SCR.h) * .2; ptr.y = p[1] + min(SCR.w, SCR.h) * .1; } tools.querySelectorAll('.vb').forEach(b => b.classList.toggle('on', b.dataset.t === tool)); wave.hidden = tool !== 'steth'; steth.off(); temp.off(); red.visible = false; glass.hide(); }
  function note(k, v) { if (P.note[k] && P.note[k] !== 'ok') return; if (P.note[k] === v) return; P.note[k] = v; const b = tools.querySelector(`[data-t="${k}"]`); b.classList.add(v === 'ok' ? 'ok' : 'bad'); b.lastChild.textContent = tr(NOTE[k][v]); quiet = 0; if (v === 'ok') { c.sfx.friend(1); say(tr('{0}: {1}', tr(TOOLS[k][0]), tr(NOTE[k][v]))); } else { c.sfx.twinkle(); c.star(1, true); say(tr('찾았어요! 왜 아픈지 알 것 같으면 「알았어요!」를 눌러요.')); } ok_(); }
  function ask() {
    if (!ok_()) { c.sfx.no(); say(tr('아직 잘 모르겠어요. 도구로 더 살펴봐요.')); return; } if (tool) use(tool); ph = 'ask'; c.sfx.pop(); const n = [3, 4, 5][L], same = P.ask[0].filter(k => k !== P.ill), rest = shuffle(Object.keys(WHY).filter(k => k !== P.ill && !same.includes(k) && (P.step || !P.ills.includes(k)))), list = shuffle([P.ill, ...shuffle(same), ...rest].slice(0, n)); if (!list.includes(P.ill)) list[0] = P.ill;
    cards.innerHTML = list.map(k => `<button class="vd" data-w="${k}">${ICON[k]}<b>${tr(WHY[k][0])}</b></button>`).join(''); cards.dataset.n = n; cards.hidden = false; tools.hidden = feet.hidden = true; say(tr('왜 아플까요? 수첩에 적힌 것과 맞는 것을 골라요.')); notes();
  }
  const notes = () => { const L_ = Object.entries(P.note); const d = document.createElement('p'); d.className = 'vn'; d.innerHTML = L_.map(([k, v]) => `<span class="${v === 'ok' ? 'ok' : 'bad'}">${ICON[k]}${tr(NOTE[k][v])}</span>`).join(''); cards.prepend(d); };
  function choose(k, b) {
    if (ph !== 'ask' || b?.classList.contains('x')) return; if (k !== P.ill) { wrong++; b?.classList.add('x'); shakeT = .6; c.sfx.no(); const w = WHY[P.ill][1]; speak(tr(P.note[w] && P.note[w] !== 'ok' ? '음, 그건 아닌 것 같아. 수첩을 다시 봐 줘.' : '음, 그건 아닌 것 같아. {0}도 써 봐 줘!', tr(TOOLS[w][0])), 3.2); if (!P.note[w] || P.note[w] === 'ok') c.after(1.1, () => { if (ph === 'ask') { ph = 'exam'; cards.hidden = true; tools.hidden = feet.hidden = false; say(tr('도구를 골라 어디가 아픈지 살펴봐요.')); } }); return; }
    b?.classList.add('o'); ph = 'yes'; c.sfx.win(); c.star(3, true); c.jump(a); speak(tr('맞아, 바로 그거야!'), 1.6); h.cheer = 1; c.after(1.05, () => treat());
  }
  function treat() {
    ph = 'cure'; t = 0; box.classList.remove('off'); cards.hidden = true; bar.hidden = false; bar.classList.remove('hot'); prog(0); speak(''); for (const q of P.items) if (q.k === P.ill) q.m.layers.set(0); else if (q.k === 'bug') q.m.visible = false; if (P.toy) P.toy.visible = true; cure = CURES[P.ill](CTX); ptr.on = false;
  }
  function joy() {
    ph = 'joy'; t = 0; tidy(); bar.hidden = true; box.classList.add('off'); a.m.userData.live.off = false; a.m.userData.coat.tint('#ffffff'); hug = 0; P.step++; yaw = .2; c.jump(a); c.sfx.bloom(); if (P.step < P.ills.length) { say(''); speak(tr('휴, 하나는 나았어!'), 1.8); c.after(1.7, begin); return; }
    foc = { p: () => V(.12, .92, 0), w: 2.75, h: 2.3 }; h.cheer = 1.4; speak(tr(THANKS[(book.n + no) % THANKS.length]), 2.4); say(''); const p = at('top'); c.burst(p.x, p.y, p.z + .5, 20, 'heart', ['#ff6f91', '#ffb3c6', '#ffd24a'], 4, .11); c.star(4, true);
    book.n++; book.l = [...book.l, P.kind].slice(-24); book.u = [...(book.u || []), ...P.ills].slice(-14); c.keep('vet', book); c.after(2.1, () => { ph = 'up'; t = 0; c.jump(a); c.sfx.chirp(); });
  }
  function tidy() { made.splice(0).forEach(m => m.removeFromParent()); cursors.splice(0).forEach(d => d.remove()); for (const k in heldM) heldM[k].visible = false; glass.hide(); cure = null; for (const q of P.items) q.m.removeFromParent(); for (const m of P.in) { m.removeFromParent(); if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } } P.items = []; P.in = []; P.crack = P.toy = null; sk?.dispose(); sk = null; }
  function end() {
    ph = 'end'; P = null; a = null; box.classList.add('off'); speak(''); foc = { p: () => V(0, 2.35, -1.6), w: 4.2, h: 3.4 }; h.cheer = 9; Object.assign(h, { x: 0, z: -.3, a: 0, y: .3 }); Q.forEach((q, i) => { c.after(.15 * i, () => c.jump(q.a)); const f = room.hang(q.kind, (book.l.length - N + i) % 8); f.scale.setScalar(.01); q.f = f; c.after(.5 + i * .3, () => { f.big = 1; c.sfx.pop(); }); }); c.star(4); const s = wrong <= 0 ? 3 : wrong <= [1, 2, 2][L] ? 2 : 1; c.finish(s, s === 3 ? tr('한 번도 틀리지 않고 {0}명을 모두 낫게 했어요!', N) : tr('모두 다 나았어요! 도구를 골고루 쓰면 더 잘 알 수 있어요.'));
  }
  /* ---------- 살펴보기 ---------- */
  const RP = () => clamp(min(SCR.w, SCR.h) * .2, 58, 130), XP = () => clamp(min(SCR.w, SCR.h) * .25, 76, 170); const up = (y, r) => y - r * .5 * clamp((SCR.h - pb - 6 - y) / (r * .55), 0, 1); let beat = 0, ht = 0, wv = [], amp = 0;
  function tellSound(k, dt) {      // 소리에 맞춰 들려주고, 물결 그림의 높이를 돌려준다
    beat += dt; const f = (per, fn) => { if (beat > per) { beat -= per; fn(); amp = 1; } }; const s = c.sfx;
    if (k === 'cold') f(.36, () => { s.soft(43, .1); c.after(.1, () => s.soft(39, .1)); }); else if (k === 'lonely') f(1.5, () => { s.soft(33, .22); }); else if (k === 'hiccup') f(.85, () => { s.squeak(); s.soft(41, .08); }); else if (k === 'hungry') f(.95, () => { for (let i = 0; i < 5; i++) c.after(i * .07, () => s.soft(50 - i * 2 + int(3), .09)); }); else if (k === 'overeat') f(.3, () => s.bubble()); else if (k === 'swallow') f(.42, () => { s.click(); c.after(.09, () => s.knock(2)); }); else if (k === 'ok') f(.85, () => { s.soft(41, .12); c.after(.17, () => s.soft(37, .12)); });
  }
  function look(dt, T) {
    big = ease(big, 1, 10, dt); const x = ptr.x, y = ptr.y; for (const m of rings) { const on = tool === 'steth' ? m.k !== 'fore' && !P.heard[m.k] : tool === 'temp' && m.k === 'fore' && !P.note.temp; m.visible = on; if (on) { m.position.copy(at(m.k)).add(_v.set(0, 0, .12)); m.quaternion.copy(c.cam.quaternion); const s = 1 + .16 * sin(T * 5); m.scale.setScalar(s); m.material.opacity = .65 + .35 * sin(T * 5); } }
    if (tool === 'lens') {
      const r = RP() * big, cy = up(y, r), Z = 2.1, use_ = ptr.on; let hot = 0; for (const q of P.items) { if (q.on) continue; const p = scr(pos(q.m)), d = hypot(p[0] - x, p[1] - cy) / (r / Z); if (facing(q) < .12) continue; if (d < 2.4) hot = 1; if (use_ && d < .85 && (q.t += dt) > .3) { q.on = true; q.m.layers.set(0); const w = pos(q.m); c.burst(w.x, w.y, w.z + .15, 7, 'star', ['#ffd24a', '#ffffff'], 1.7, .035); if (q.k === 'bug') { pop(tr('무당벌레가 놀러 왔네!'), w); c.sfx.giggle(); c.after(.9, () => { if (q.m.parent) { q.m.removeFromParent(); CTX.fling(TINY.bug, 'bug', w, V(.5, 1, .5), 1); } }); } else note('lens', q.k); } }
      if (use_) for (const [k, n] of [['a', 'fore'], ['b', 'tummy'], ['c', 'chest']]) { const p = scr(at(n)); if (hypot(p[0] - x, p[1] - cy) < r * 1.05) P.seen[k] = (P.seen[k] || 0) + dt; } const all = P.seen.a > .4 && P.seen.b > .4 && P.seen.c > .4, ill = P.items.filter(q => q.k !== 'bug'); if (all && !P.note.lens) { if (!ill.length) note('lens', 'ok'); else if (!ill.some(q => facing(q) > .2) && !P.told) { P.told = 1; say(tr('이쪽은 깨끗해요. 빙글 돌려서 다른 쪽도 봐요!')); feet.classList.add('hey'); } }
      glass.show(x, cy, r, Z, false, T, hot ? .5 + .5 * sin(T * 12) : 0);
    } else if (tool === 'xray') {
      const r = XP() * big, cy = up(y, r); if (P.crack) P.crack.material.opacity = .6 + .4 * sin(T * 8); if (ptr.on) { const see = (p, k) => { if (hypot(p[0] - x, p[1] - cy) < r * .8) P.seen[k] = (P.seen[k] || 0) + dt; }; see(scr(at('tummy')), 'in'); if (P.leg) see(scr(pos(P.crack)), 'cr'); else for (const n in sk.legs) if (!sk.legs[n].up) see(scr(pos(sk.legs[n].m)), 'leg'); if (P.leg && P.seen.cr > .45) note('xray', 'bone'); else if (P.seen.in > .55 && /swallow|overeat|hungry/.test(P.ill)) note('xray', P.ill); else if (P.seen.in > .5 && (P.seen.leg > .5 || P.kind === 'seal')) note('xray', 'ok'); }
      glass.show(x, cy, r, 1.2, true, T);
    } else glass.hide();
    if (tool === 'steth') {
      const H = HEAR(P.ill); let z = null, d0 = clamp(min(SCR.w, SCR.h) * .13, 44, 84); if (ptr.on) for (const k of ['chest', 'tummy']) { const p = scr(at(k)), d = hypot(p[0] - x, p[1] - y); if (d < d0) { d0 = d; z = k; } }
      const p = z ? at(z).add(V(0, 0, .16)) : ray(x, y, at('chest').add(V(0, 0, .4))); steth.move(p, dt); if (z) { if (z !== P.zone) { P.zone = z; ht = 0; beat = .3; } tellSound(H[z], dt); ht += dt; if (ht > 1.5 && !P.heard[z]) { P.heard[z] = H[z]; pop(tr(NOTE.steth[H[z]]), at('top')); if (H[z] !== 'ok') note('steth', H[z]); else if (P.heard.chest && P.heard.tummy) note('steth', 'ok'); else { c.sfx.friend(1); say(tr(z === 'chest' ? '가슴 소리는 튼튼해요. 배 소리도 들어 봐요.' : '배 소리는 튼튼해요. 가슴 소리도 들어 봐요.')); } } } else P.zone = null;
      draw(dt, z ? H[z] : null);
    } else if (tool === 'temp') {
      const f = at('fore'), p = scr(f), on = ptr.on && hypot(p[0] - x, p[1] - y) < clamp(min(SCR.w, SCR.h) * .15, 50, 96), hot = P.ill === 'cold'; temp.move(on ? f.clone().add(V(.02, .04, .16)) : ray(x, y, f.clone().add(V(0, 0, .3))), dt); heldM.temp.rotation.z = -.5; if (on && !P.note.temp) { const was = tm * 6 | 0; tm = min(1, tm + dt / 1.5); if ((tm * 6 | 0) > was) c.sfx.soft(66 + (tm * 6 | 0) * 2, .08); if (tm >= 1) { note('temp', hot ? 'cold' : 'ok'); pop(tr(NOTE.temp[hot ? 'cold' : 'ok']), at('top')); } } red.visible = true; const k = .1 + (P.note.temp ? 1 : tm) * (hot ? .88 : .42); red.scale.y = .36 * k; red.position.set(0, .01 + .18 * k, .045); red.material.color.set(hot && tm > .7 ? '#ff3f55' : '#ff7f7a');
    }
    if (!ptr.on && (quiet += dt) > 7) { quiet = 0; if (!tool) { say(tr('도구를 골라 어디가 아픈지 살펴봐요.')); tools.classList.remove('hey'); void tools.offsetWidth; tools.classList.add('hey'); } else if (P.note[tool]) { const n = Object.keys(TOOLS).find(k => !P.note[k]); if (n && !Object.values(P.note).some(q => q !== 'ok')) say(tr('이번에는 {0}도 써 볼까요?', tr(TOOLS[n][0]))); } }
  }
  function draw(dt, k) {      // 소리 물결
    amp = max(0, amp - dt * (k === 'cold' ? 5 : 3)); const W = 300, H = 60; wv.push(k ? amp * (k === 'lonely' ? .3 : k === 'ok' ? .65 : 1) * (wv.length % 2 ? 1 : -1) * (k === 'overeat' || k === 'hungry' ? rnd(.5, 1) : 1) : 0); if (wv.length > 75) wv.shift(); wx.clearRect(0, 0, W, H); wx.lineWidth = 4; wx.lineJoin = wx.lineCap = 'round'; wx.strokeStyle = !k ? '#d9c3cc' : k === 'ok' ? '#3fb48c' : '#ff5f86'; wx.beginPath(); wv.forEach((v, i) => wx.lineTo(i * 4 + 2, 30 - v * 24)); wx.stroke();
  }
  /* ---------- 누르기 ---------- */
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t) use(b.dataset.t); else if (b.dataset.r && ph === 'exam') { yaw -= b.dataset.r * PI / 3; set_ = 0; c.sfx.spin(); feet.classList.remove('hey'); } else if ('ok' in b.dataset && ph === 'exam') ask(); else if (b.dataset.w) choose(b.dataset.w, b); });
  box.classList.add('off'); say(''); tools.hidden = feet.hidden = cards.hidden = true; c.after(.7, next); let hopT = 0;
  return {
    tall: 34, wide: 30, camK: 5, outro: 3,
    st: { get ph() { return ph; }, get P() { return P; }, get a() { return a; }, get tool() { return tool; }, get cure() { return cure; }, get wrong() { return wrong; }, Q, use, ask, choose, ptr, at: n => scr(at(n)), scr, pos, begin, set yaw(v) { yaw = v; }, set ills(L) { Q.forEach((q, i) => { if (L[i]) q.ills = [L[i]].flat(); }); } },
    step(dt, T) {
      t += dt; set_ += dt; measure(); room.step(dt); boo = max(0, boo - dt); shakeT = max(0, shakeT - dt); slipT = max(0, slipT - dt); if (words && words < 1e8 && (words -= dt) <= 0) { words = 0; ph === 'exam' || ph === 'ask' ? speak(P.line, 1e9) : speak(''); }
      for (const q of Q) { const b = q.a; if (b === a) continue; b.moving = false; if (ph !== 'end' && Math.random() < dt * .12) c.jump(b); c.turn(b, ph === 'end' ? 0 : clamp(-b.x * .25, -.4, .4), dt * 5); c.draw(b, dt); }
      if (a) {
        if (ph === 'down' || ph === 'up') { const k = clamp(t / .95, 0, 1), u = ph === 'down' ? k : 1 - k; a.x = P.sx * (1 - u); a.z = -2.95 * (1 - u); a.y = LOFT + (.3 - LOFT) * u + sin(k * PI) * .9; a.a = ease(a.a, ph === 'down' ? yaw : 0, 5, dt); if (k >= 1) { c.sfx.bounce(); if (ph === 'down') { a.y = .3; begin(); } else { ph = 'gap'; a = null; c.after(.35, next); } } }
        else { a.x = 0; a.z = 0; a.y = .3; a.a += wrap(yaw - a.a) * (1 - Math.exp(-7 * dt)); room.table.rotation.y = a.a; }
        if (a) { if (ph === 'exam' && P.ill === 'hiccup' && (hopT += dt) > 2.6) { hopT = 0; c.jump(a); } c.draw(a, dt); if (shakeT > 0) a.m.rotation.y += sin(shakeT * 34) * .12; if ((ph === 'exam' || ph === 'ask') && P.ill === 'cold') a.m.position.x += sin(T * 38) * .006; if (ph === 'exam' && /sand|lonely/.test(P.ill) && Math.random() < dt * 1.6) { const p = at(pick(['eyeL', 'eyeR'])); c.spark({ k: 'drop', x: p.x, y: p.y - .05, z: p.z + .06, vx: rnd(-.2, .2), vy: .2, g: 4, s: .06, l: .7, c: '#8fd3f7' }); } a.m.updateMatrixWorld(true); }
      }
      if (ph === 'exam') look(dt, T); else for (const m of rings) m.visible = false; if (ph === 'cure' && cure) { cure.step(dt, T); const q = cure?.plate?.(); if (q) { const p = scr(at('mid')), f = free(); glass.show(p[0], p[1], min(f.w, f.h) * .47 * q.r, 1, true, T); } else if (cure?.plate) glass.hide(); if ((nag += dt) > 9) nag = 0; }
      /* 의사 선생님(주인공) */
      const HG = ease(h.hg || 0, hug, 4, dt); h.hg = HG; if (ph !== 'end') { const tall = SCR.w < SCR.h, X = tall ? 1.12 : 1.45; h.x = X + (.52 - X) * HG; h.z = -.95 + (.42 + .95) * HG; h.y = .02 + .28 * HG + (boo > 0 ? sin((.9 - boo) / .9 * PI) * .5 : 0); h.a = -.65 - .35 * HG; h.sp = 0; }
      for (let i = flying.length - 1; i >= 0; i--) { const q = flying[i]; q.t += dt; q.v.y -= 7 * dt; q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += dt * 5; q.m.rotation.z += dt * 6; if (q.toy && q.m.position.y < .5 && q.v.y < 0) { q.v.y *= -.45; q.v.x *= .6; q.v.z *= .6; q.m.position.y = .5; if (abs(q.v.y) > .4) c.sfx.bounce(); } if (q.t > (q.toy ? 2.6 : 1.1)) { q.m.scale.multiplyScalar(.8); if (q.m.scale.x < .05) { q.m.removeFromParent(); flying.splice(i, 1); } } }
      for (let i = pops.length - 1; i >= 0; i--) { const q = pops[i]; q.t += dt; const p = scr(q.p); q.d.style.transform = `translate(${clamp(p[0], 90, SCR.w - pr - 90).toFixed(1)}px,${(p[1] - 20 - q.t * 34).toFixed(1)}px) translate(-50%,-100%)`; q.d.style.opacity = clamp((1.7 - q.t) * 3, 0, 1); if (q.t > 1.7) { q.d.remove(); pops.splice(i, 1); } }
      for (const q of Q) if (q.f?.big) q.f.scale.setScalar(ease(q.f.scale.x, 1, 9, dt));
      talk.classList.toggle('dim', ph === 'exam' && !!tool && ptr.on); if (!talk.hidden && a) { const p = scr(at('top')), w = talk.offsetWidth / 2, x = clamp(p[0], w + 10, max(w + 10, SCR.w - pr - w - 10)), y = max(talk.offsetHeight + (SCR.w < SCR.h ? 112 : 62), p[1] - 14); talk.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; talk.style.setProperty('--n', clamp(p[0] - x, -w + 22, w - 22).toFixed(0) + 'px'); }
      c.num(`<span>${c.icon('paw')}${min(max(no, 0) + (ph === 'joy' || ph === 'up' ? 1 : 0), N)}/${N}</span>`); c.time(null);
    },
    pose(m, T) { if (h.hg > .05) { const k = h.hg, b = m.b; b.armL.rotation.set(-1.35 * k, .5 * k, .25 * k); b.armR.rotation.set(-1.35 * k, -.5 * k, -.25 * k); b.foreL.rotation.set(-.35 * k, 0, 0); b.foreR.rotation.set(-.35 * k, 0, 0); b.head.rotation.set(.12 * k, 0, .14 * k); } },
    view(l, e, tall, asp) {
      if (!foc) foc = { p: () => V(.12, 1.7, -.6), w: 3.3, h: 3.6 }; const f = free(), p = foc.p(), s = min(f.w * .95 / foc.w, f.h * .95 / foc.h), tn = Math.tan(c.cam.fov * PI / 360), d = SCR.h / 2 / tn / s, cx = f.x + f.w / 2, cy = f.y + f.h / 2; l.set(p.x + (SCR.w / 2 - cx) / s, p.y - (SCR.h / 2 - cy) / s, p.z); e.set(l.x, l.y + d * .13, l.z + d * .99);
    },
    down(x, y, id) { if (ptr.on) return; ptr.x = x; ptr.y = y; ptr.on = true; ptr.id = id; quiet = 0; if (ph === 'cure') cure?.down?.(x, y); else if (ph === 'exam' && !tool) { say(tr('도구를 골라 어디가 아픈지 살펴봐요.')); tools.classList.remove('hey'); void tools.offsetWidth; tools.classList.add('hey'); c.sfx.pop(); } },
    drag(x, y, id) { if (!ptr.on || id !== ptr.id) return; ptr.x = x; ptr.y = y; if (ph === 'cure') cure?.drag?.(x, y); }, up(x, y, id) { if (id !== undefined && id !== ptr.id) return; if (ph === 'cure') cure?.up?.(); ptr.on = false; },
    bot(dt) {
      if (ph === 'exam') { bt += dt; const w = WHY[P.ill][1], k = window.__all ? Object.keys(TOOLS).find(k => !P.note[k]) : P.note[w] && P.note[w] !== 'ok' ? null : w; if (!k) { ptr.on = false; ask(); return {}; } if (tool !== k) use(k); const spot = k === 'lens' ? P.items.filter(q => !q.on && facing(q) > .15).map(q => scr(pos(q.m)))[0] || [scr(at('fore')), scr(at('tummy')), scr(at('chest'))][bt * 1.4 % 3 | 0] : k === 'xray' ? P.crack && !P.note.xray ? scr(pos(P.crack)) : [scr(at('tummy')), scr(pos(Object.values(sk.legs)[0]?.m || a.m))][bt % 2 | 0] : k === 'steth' ? scr(at(P.heard.chest ? 'tummy' : 'chest')) : scr(at('fore')); ptr.on = true; ptr.x = spot[0]; ptr.y = spot[1] + (k === 'lens' ? RP() * .5 : k === 'xray' ? XP() * .5 : 0); if (k === 'lens' && P.items.length && !P.items.some(q => facing(q) > .15) && bt > 3) { bt = 0; yaw += PI / 3; } }
      else if (ph === 'ask') { const b = window.__miss && [...cards.querySelectorAll('.vd')].find(b => b.dataset.w !== P.ill && !b.classList.contains('x')); if (b) { window.__miss--; choose(b.dataset.w, b); } else choose(P.ill, cards.querySelector(`[data-w="${P.ill}"]`)); } else if (ph === 'cure') cure?.bot?.(dt); else ptr.on = false; return {};
    },
    dispose() { box.remove(); talk.remove(); pops.forEach(q => q.d.remove()); cursors.forEach(d => d.remove()); glass.dispose(); room.dispose(); skins.splice(0).forEach(([q, M]) => { M.dispose(); delete q.pin_; }); sk?.dispose(); },
  };
  function free() { const tall = SCR.w < SCR.h, top = tall ? 112 : 56; return { x: 0, y: top, w: SCR.w - pr, h: max(90, SCR.h - pb - top) }; }
}
let bt = 0;
