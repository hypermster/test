// 「해맞이 종」: 통나무를 당겼다 놓으면 종소리가 빛 고리가 되어 퍼진다. 고리가 딱 멈춘 곳의 친구가 깨어나고, 깨어날 때마다 하늘이 밝아진다. 마지막엔 다 같이 해를 보고 소원 등불을 띄운다
import { SCR } from '../size.js';
import * as THREE from '../vendor/three.module.min.js';
import { MAT, SHAPES, DECOS } from '../models.js';
import { tr } from '../lang.js';
import { music } from '../sound.js';
import { rnd, clamp, mix, pick, shuffle, fitter } from '../quest/kit.js';
import { layered, boatGeo } from './art.js';
import { festKit } from './festkit.js';
import { pavilionGeo, eaveGeo, bellGeo, logGeo, ropeGeo, quiltGeo, matGeo, lotusGeo, tubeGeo, wishLamp, PIV, ROPE } from './dawnart.js';
const { sin, cos, hypot, atan2, asin, min, max, abs, PI, random, sqrt } = Math, TAU = PI * 2, T17 = Math.tan(17 * PI / 180), ease = u => u * u * (3 - 2 * u);
export const DAWNS = ['별빛 새벽', '물안개 새벽', '별똥별 새벽'];
/* n = 친구 수, rings = 종을 칠 수 있는 만큼, dew = 물 위의 별, sway = 떠다니는 폭, aim = 길잡이 고리가 보이는 시간, deep = 두 번 울려야 깨는 잠꾸러기 */
const LV = [{ n: 3, rings: 6, dew: 2, sway: 0, aim: 99 }, { n: 4, rings: 7, dew: 3, sway: 1, aim: 99 }, { n: 5, rings: 9, dew: 3, sway: 1.35, aim: 1.3, deep: 1 }];
const NEAR = 2.6, FAR = 11.6, FULL = .42, OK = .95, LOGX = -1.52, LOGY = PIV - 1.9 + .52;
/* 친구마다 잠에서 깨어 하는 말, 이불 모양 [옆, 높이, 앞뒤, 뒤로 밀기] */
const PALS = {
  rabbit: ['깡충! 벌써 아침이야?', 1, 1, 1.2, -.24], bear: ['흐아암, 겨울잠인 줄 알았네!', 1.05, 1.02, .9, -.06], cat: ['야옹, 조금만 더 자려고 했는데!', 1, 1, 1.24, -.26], puppy: ['멍! 해 보러 가자!', 1, 1, 1.18, -.24], hamster: ['볼에 해바라기씨 물고 잤네!', 1, .98, .94, -.1], duck: ['꽥! 물 위라 더 푹 잤어!', .98, 1, .98, -.12], sheep: ['메에, 양을 세다 잠들었어.', 1.12, 1.12, 1.24, -.24], penguin: ['두근두근, 해는 언제 떠?', 1.08, 1.08, .98, -.02], fox: ['히히, 자는 척한 거야!', 1, 1, 1.24, -.28], hedgehog: ['가시까지 따끈따끈해!', 1.05, 1, 1.12, -.16],
};
const HUSH = ['쿨쿨…', '음냐음냐…', '조금만 더 잘래…', '드르렁…'], SHY = ['조금만 더 세게!', '소리가 닿을락 말락…'], PAST = ['아이, 간지러워…', '바람이 지나갔나…'], HEAVY = ['으음… 한 번만 더…', '반쯤 깼는데… 쿨…'], FINE = ['딱 맞았어!', '좋은 아침!', '우아, 종소리다!'], WISH = [['heart', '모두 건강하게', '우리 모두 튼튼하고 건강하자!', '#ff6577', 'heart'], ['flower', '모두 사이좋게', '우리 오래오래 사이좋게 지내자!', '#c08cf5', 'flower'], ['star', '신나는 모험', '더 신나는 모험을 떠나자!', '#ffc93c', 'star']];
const LAMP = [['#ff5268', '#ffb01f'], ['#ff7fc0', '#a884f5'], ['#ffb01f', '#ff8a3a']];
/* 설날 (음력 1월 1일)의 양력 날짜. 앞뒤로 이틀까지 새해 잔치를 한다 */
const LUNAR = ['2027-02-07', '2028-01-27', '2029-02-13', '2030-02-03', '2031-01-23', '2032-02-11', '2033-01-31', '2034-02-19', '2035-02-08'];
export function newYear(d = new Date()) { const m = d.getMonth(), q = d.getDate(), y = d.getFullYear(); if (m === 11 && q === 31) return { y: y + 1 }; if (!m && q < 8) return { y }; for (const s of LUNAR) { const [a, b, e] = s.split('-').map(Number); if (abs(new Date(a, b - 1, e) - new Date(y, m, q)) < 2.2 * 864e5) return { y: a, moon: 1 }; } return null; }
const ZOO = { 0: 'hamster', 3: 'rabbit', 7: 'sheep', 10: 'puppy' }, zodiac = y => ZOO[(y - 2020) % 12];
/* 등불로 그리는 그림: 점들의 자리 (가로 -1..1, 세로 -1..1) */
const DOT = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71122', '75757', '75717'];
function shapeOf(k) {
  if (/^\d+$/.test(k)) { const P = [], n = k.length * 4 - 1, w = 2 / (n - 1); [...k].forEach((q, i) => { [...DOT[+q]].forEach((v, y) => { for (let x = 0; x < 3; x++) if (+v & 4 >> x) P.push([-1 + (i * 4 + x) * w, (2 - y) * w * 1.12, i]); }); }); return P; }
  const n = k === 'heart' ? 30 : 34, P = [], f = k === 'heart' ? a => [sin(a) ** 3, (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 16.5] : k === 'flower' ? a => { const r = .74 + .26 * cos(a * 5); return [sin(a) * r, cos(a) * r]; } : a => { const u = (a / TAU * 5) % 1, v = abs(u - .5) * 2, r = 1 / (1 + (1 - v) * 1.35); return [sin(a) * r, cos(a) * r]; };
  const L = []; let len = 0; for (let i = 0; i <= 400; i++) { const q = f(i / 400 * TAU); if (i) len += hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]); L.push([...q, len]); } for (let i = 0, j = 0; i < n; i++) { while (L[j][2] < len * i / n) j++; P.push([L[j][0], L[j][1]]); } return P;
}

export function makeDawn(c) {
  const { S, hero, sfx, burst, hint, icon, jump, turn, project } = c, fit = fitter(c), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E3 = new THREE.Euler(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), COL = new THREE.Color();
  const kit = festKit(c, { key: 'dawn', title: '해맞이 종', how: '종소리 고리가 딱 멈춘 곳의 친구가 깨어나요!', fields: DAWNS, pics: [['d', 'd_dlamp'], ['d', 'd_dnap'], ['d', 'd_dsun']], next: '{0}번 더 성공하면 선물 「{1}」!', lock: '앞의 새벽에서 친구들을 깨우면 열려요!', on: () => !!newYear(), real: '새해 해맞이라 별을 더 받았어요!', gift: '해맞이 종 놀이에 {0}번 성공했어요! 선물 「{1}」, 꾸미기에서 놓아 보세요.', pay: [26, 34, 44] });
  let X = 0, Z = 0, W = null, G = null, bell = null, log = null, ropes = [], eave = null, st = 'off', t = 0, T = 0, lv = 0, A = [], D = [], left = 0, pull = 0, grab = null, wave = null, ringM = null, wall = null, lamps = null, stars = null, swing = 0, swingV = 0, hitV = 0, logX = 0, logV = 0, up = 0, score = 0, perfect = 0, combo = 0, gold = 0, tip = 0, from = null, ny = null, wish = -1, shot = '', falls = null, plan = [], aimT = 0, said = 0, shake = 0, idle = 0, boat = null, sun = null, band = 0;
  const L = () => LV[lv], tall = () => SCR.w < SCR.h, $b = q => kit.box?.querySelector(q), alive = () => st !== 'off' && st !== 'wait', still = () => A.filter(q => !q.up), powR = p => NEAR + p * (FAR - NEAR + 1.6);

  /* ---------- 늘 서 있는 종각 ---------- */
  function start() {
    st = 'off'; [X, Z] = c.at.bell; W = c.world(); const put = (g, m, far) => { const o = far ? layered(new THREE.Mesh(g, m), far) : new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = m === MAT.soft; o.position.set(X, 0, Z); W.add(o); return o; };
    put(pavilionGeo(), MAT.soft, .13); eave = put(eaveGeo(), new THREE.MeshBasicMaterial({ vertexColors: true })); eave.userData.own = true; bell = put(bellGeo(), MAT.soft, .16); bell.position.y = PIV; log = put(logGeo(), MAT.soft, .2); ropes = [-.45, .45].map(x => { const r = put(ropeGeo(), MAT.soft); r.userData.x = x; r.receiveShadow = false; return r; }); logX = logV = swing = swingV = 0; hang();
    for (const [x, z, r] of [[-1.1, -.9, 1.1], [1.1, -.9, 1.1], [-1.1, .8, 1.1], [1.1, .8, 1.1], [0, 1.7, .8], [-2.6, 0, .8]]) c.hard.push({ x: X + x, z: Z + z, r });
    c.place({ id: 'bell', x: X + 1.2, z: Z + 3.2, r: 2.2, y: 3.4, tx: X, tz: Z, h: 4.6, name: '새벽 종', label: '새벽 종 치기', icon: 'bell', run: card });
  }
  /* 통나무와 종이 매달린 모습 */
  function hang() { const a = asin(clamp(logX / ROPE, -.9, .9)), y = LOGY + ROPE * (1 - cos(a)); log.position.set(X + LOGX + logX, y, Z); for (const r of ropes) { r.position.set(X + LOGX + r.userData.x, LOGY + ROPE, Z); r.rotation.z = a; } bell.rotation.z = swing; }
  function card() { if (st !== 'off') return; ny = newYear(); kit.card(go, () => ny ? `<p class="sit2 ny">${tr(ny.moon ? '설날이에요! 새해 복 많이 받아요!' : '{0}년 첫 해를 같이 봐요!', ny.y)}</p>` : ''); }

  /* ---------- 자리 잡기 ---------- */
  /* 종에서 r 만큼 떨어진 곳. 세로 화면은 앞으로 길게, 가로 화면은 옆으로 넓게 앉는다 */
  function seat(q) {
    const r = q.r, s = q.s; if (r < 5.6) { const x = tall() ? 1.72 : 3; return [X + s * x, Z + sqrt(r * r - x * x)]; } let x = tall() ? min(1.85, r * .24) : min(3.5, r * .42); const ok = x => { const u = s * x - .6, v = sqrt(r * r - x * x) - 12; return hypot(u, v) < 5.5; }; while (x > .2 && !ok(x)) x -= .1; return [X + s * x, Z + sqrt(r * r - x * x)];
  }
  function bands(n) { const L1 = [rnd(4.2, 4.7)], a = 7.2, b = FAR - .5; for (let i = 1; i < n; i++) L1.push(a + (b - a) * (n === 2 ? .5 : (i - 1) / (n - 2)) + rnd(-.35, .35)); return L1; }

  /* ---------- 시작과 끝 ---------- */
  async function go(level) {
    if (st !== 'off') return; c.stopWalk(); st = 'wait'; t = 0; lv = level; ny = newYear(); const w = W = c.world(); document.body.classList.add('inderby', 'indawn'); const n = L().n, zoo = ny && zodiac(ny.y); let N = shuffle(Object.keys(PALS)); if (S.mate && PALS[S.mate]) N = [S.mate, ...N.filter(k => k !== S.mate)]; if (zoo) N = [zoo, ...N.filter(k => k !== zoo)]; if (L().deep) N = ['bear', ...N.filter(k => k !== 'bear')]; N = shuffle(N.slice(0, n)); await c.need(N); if (c.world() !== w || st !== 'wait') return;
    from = [hero.x, hero.z]; left = L().rings; pull = 0; grab = null; wave = null; up = score = perfect = combo = gold = tip = 0; wish = -1; shot = ''; falls = null; aimT = 0; said = 3; shake = 0; idle = 0;
    G = new THREE.Group(); W.add(G); const R = bands(n), beds = ['mat', 'lotus', 'boat', 'tube', 'lotus']; let s = random() < .5 ? 1 : -1; A = N.map((who, i) => { const q = { i, who, say: 0, r: R[i], r0: R[i], s: s = -s, bed: beds[i], up: 0, w: 0, half: 0, wob: 0, ph: rnd(TAU), v: rnd(.42, .56), amp: i > 1 && L().sway ? L().sway * rnd(.8, 1.05) : 0, rest: rnd(.5, 5), zoo: who === zoo }; q.deep = L().deep && who === 'bear' ? 2 : 1; const b = q.b = c.addAnimal(who, X, Z); b.a = 0; q.tag = kit.tag(); const live = b.m.userData.live; if (live) live.act = () => nap(q); const [, sx, sy, sz, z] = PALS[who]; q.fit = [sx, sy, sz, z]; q.bm = mesh(q.bed === 'mat' ? matGeo(i) : q.bed === 'lotus' ? lotusGeo() : q.bed === 'boat' ? c.G3('tw_boat', boatGeo) : tubeGeo()); q.qm = mesh(quiltGeo(i)); q.z = document.createElement('div'); q.z.className = 'tag dzz'; q.z.innerHTML = '<i>z</i><i>z</i><i>z</i>'; q.z.hidden = true; c.$('tags').append(q.z); return q; });
    /* 같은 쪽 친구들은 사이를 지키며 발맞춰 떠다닌다. 다른 쪽 친구와 같은 고리에 들어오는 때를 노리면 한 번에 둘을 깨운다 */
    for (const s of [1, -1]) { const g = A.filter(q => q.i && q.s === s); if (!L().sway || !g.length || lv === 1 && g[0].i === 1) { g.forEach(q => q.amp = 0); continue; } const a = g[0].r0, b = g[g.length - 1].r0, lo = 7, hi = FAR + .3, w = b - a, amp = min(L().sway * (g.some(q => q.deep > 1) ? .5 : 1), (hi - lo - w) / 2), mid = clamp((a + b) / 2, lo + w / 2 + amp, hi - w / 2 - amp), ph = rnd(TAU), v = rnd(.42, .56); for (const q of g) { q.r0 += mid - (a + b) / 2; q.r = q.r0; q.amp = amp; q.ph = ph; q.v = v; } }
    { const used = R.slice(1); D = []; for (let i = 0; i < L().dew; i++) { let r = 0; for (let k = 0; k < 30; k++) { r = lv && !i ? pick(used) : rnd(7.4, FAR); if (lv && !i || used.every(v => abs(v - r) > .8)) break; } D.push({ r, s: 0, w: 0, on: 1, ph: rnd(TAU), x: 0, z: 0 }); used.push(r); } }
    fxMake(); for (const q of A) place(q, 0); hero.x = X - 2.8; hero.z = Z; hero.a = PI / 2; hero.y = .14; hero.sp = 0; kit.away(N, X, Z + 6, 13); kit.bare(X, Z, tall() ? 5 : 10, 26); boat = c.lake.boat; if (boat) boat.visible = false;
    kit.ui('dawnui', `<div class="lpad" data-pad></div><p class="dt"><b>${icon('bell')}<u>${left}</u></b><span class="dfs">${A.map(q => `<i data-f="${q.i}"><img alt="" src="${c.thumb('a', q.who)}"></i>`).join('')}</span></p><div class="dpw" hidden><i></i></div><div class="dhand" hidden><i></i></div>`, leave);
    const pad = $b('[data-pad]'); pad.onpointerdown = e => { e.preventDefault(); if (grab || !ready()) return; try { pad.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } grab = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0, t: 0, far: 0 }; const h = $b('.dhand'); if (h) h.hidden = true; sfx.step(); }; pad.onpointermove = e => { if (grab?.id === e.pointerId) { grab.d = hypot(e.clientX - grab.x, e.clientY - grab.y); grab.far = max(grab.far, grab.d); } }; pad.onpointerup = pad.onpointercancel = e => { if (grab?.id === e.pointerId) loose(); };
    c.sky.dawn(0, 1.2); music('moon', true); st = 'in'; t = 0; c.save(); c.lit(); sfx.twinkle(); kit.note(`<b>${tr(DAWNS[lv])}</b><span>${tr(ny ? '새해 첫 해가 뜨기 전에 친구들을 깨워요!' : '해가 뜨기 전에 친구들을 깨워요!')}</span>`); c.snapCam();
  }
  const mesh = (g, m = MAT.soft) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = m === MAT.soft; o.frustumCulled = false; G.add(o); return o; };
  /* 해가 뜨는 동안: 호수에 비치는 하늘을 줄이고 물고기는 쉬게 한다 */
  const dull = v => { c.look?.glint?.(v ? .22 : 1); for (const f of c.lake?.pond?.() || []) f.m.visible = !v; };
  function clean() {
    dull(0);
    for (const q of A) { q.tag?.remove(); q.z?.remove(); const live = q.b.m.userData.live; if (live) live.act = null; q.b.m.removeFromParent(); c.free(q.b.m); } A = []; D = []; grab = null; if (G) { for (const o of [ringM, wall, sun]) if (o) { o.geometry.dispose(); o.material.dispose(); } for (const o of [lamps, stars]) if (o) { o.material.dispose(); o.dispose(); } G.removeFromParent(); } G = ringM = wall = sun = lamps = stars = null; plan = []; band = 0; wave = null; kit.shut(); kit.bare(); document.body.classList.remove('inderby', 'indawn'); hero.y = 0; hero.cheer = 0; if (hero.m) { hero.m.g.rotation.x = hero.m.g.rotation.z = 0; hero.m.g.visible = true; } if (boat) boat.visible = true; pull = logX = logV = swing = swingV = 0; if (bell) hang();
  }
  function leave() { clean(); st = 'off'; kit.recall(); hero.x = X + 1.2; hero.z = Z + 3.4; hero.a = 0; hero.sp = 0; c.sky.dawn(null); music(-1); c.tune(); c.lit(); c.snapCam(); }
  function stop() { if (st !== 'off') { clean(); kit.lose(); } kit.forget(); st = 'off'; bell = log = eave = null; ropes = []; }

  /* ---------- 빛 고리 ---------- */
  function fxMake() {
    const u = { uR: { value: 0 }, uA: { value: 0 }, uG: { value: 0 }, uK: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color('#ffe08a') } }, o = { transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u };
    ringM = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShaderMaterial({ ...o, vertexShader: 'varying vec2 vQ;void main(){vQ=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vQ;uniform float uR,uA,uG,uK,uT;uniform vec3 uC;void main(){float r=length(vQ),a=atan(vQ.y,vQ.x),d=r-uR,v=0.,k=0.;vec3 c=vec3(0.);if(uA>0.){float e=exp(-d*d*11.),g=exp(-d*d*1.1);float tail=d<0.?exp(d*.6)*(.7+.3*sin(r*9.-uT*14.)):0.;v=min(1.,e)*uA;k=min(.92,v*.95+(g*.3+tail*.16)*uA);c=mix(uC*vec3(.95,.62,.3),mix(uC,vec3(1.),.55),v)*(v*.95+(g*.34+tail*.2)*uA);}if(uK>0.){float w=.085+.0045*uG,q=smoothstep(w,w*.45,abs(r-uG)),dash=smoothstep(.17,.23,abs(fract(a/6.28318*floor(uG*4.4)-uT*.5)-.5));float s=(q*dash*.96+exp(-(r-uG)*(r-uG)*1.6)*.16)*uK;c=mix(c,vec3(1.,.93,.62),0.)*(1.-s)+vec3(1.,.95,.72)*s;k=k+s*(1.-k);}if(k<.004)discard;gl_FragColor=vec4(c,k);\n#include <colorspace_fragment>\n}' }));
    ringM.rotation.x = -PI / 2; ringM.position.set(X, .2, Z); ringM.renderOrder = 7;
    wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 120, 1, true), new THREE.ShaderMaterial({ ...o, side: THREE.DoubleSide, vertexShader: 'varying vec3 vQ;void main(){vQ=vec3(uv,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 vQ;uniform float uR,uA,uT;uniform vec3 uC;void main(){float a=vQ.x*6.28318*uR,h=vQ.y,f=.55+.45*sin(a*2.3+uT*6.)*sin(a*1.1-uT*4.);float v=uA*(1.-h)*(1.-h)*(.16+.3*f);gl_FragColor=vec4(mix(uC,vec3(1.),.3)*v,v*.8);\n#include <colorspace_fragment>\n}' })); wall.position.set(X, .55, Z); wall.renderOrder = 8;
    for (const m of [ringM, wall]) { m.frustumCulled = false; m.userData.sky = 1; m.visible = false; G.add(m); }
    sun = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...o, uniforms: { uA: { value: 0 }, uT: u.uT }, vertexShader: 'varying vec2 vQ;void main(){vQ=position.xy*6.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vQ;uniform float uA,uT;void main(){float r=length(vQ),a=atan(vQ.y,vQ.x),d=smoothstep(1.03,.97,r),f=smoothstep(6.,1.,r);float ray=(.5+.5*sin(a*12.+uT*.22))*.6+(.5+.5*sin(a*7.-uT*.16+1.))*.4;ray=smoothstep(.45,.95,ray)*f*f*.2;float h=exp(-max(r-1.,0.)*1.7)*.5*f;vec3 c=mix(vec3(1.,.99,.9),vec3(1.,.8,.36),smoothstep(.1,1.,r)*.9);float k=d+(1.-d)*(h+ray);vec3 g=mix(vec3(1.,.66,.3),vec3(1.,.9,.62),clamp(ray*2.,0.,1.));gl_FragColor=vec4(mix(g*(h+ray),c,d),k*.9)*uA;\n#include <colorspace_fragment>\n}' })); sun.frustumCulled = false; sun.userData.sky = 1; sun.visible = false; sun.renderOrder = 3; G.add(sun);
    lamps = new THREE.InstancedMesh(wishLamp(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), 90); stars = new THREE.InstancedMesh(SHAPES.star, new THREE.MeshBasicMaterial({ fog: false }), 6); for (const m of [lamps, stars]) { m.frustumCulled = false; m.count = 0; m.userData.sky = 1; m.setColorAt(0, COL.set('#fff')); G.add(m); }
  }
  const put = (m, i, x, y, z, s, a = 0, tilt = 0, sy = s) => m.setMatrixAt(i, M4.compose(V3.set(x, y, z), Q4.setFromEuler(E3.set(tilt, a, 0)), S3.set(s, sy, s)));

  /* ---------- 잠든 친구 ---------- */
  /* 걷는 모습을 그린 다음, 고개를 떨구고 눈을 감긴다 */
  function nap(q) { const B = q.b.m.bones; if (!B) return; const w = 1 - q.w, br = sin(T * 1.7 + q.ph); if (w > .01) { B.head.rotation.x += (.3 + .05 * br) * w; B.head.rotation.z += .13 * q.s * w; if (B.eyeL) B.eyeL.scale.y = B.eyeR.scale.y = min(B.eyeL.scale.y, max(.08, 1 - w + (q.half ? .4 : 0))); for (const n of ['earL', 'earR']) if (B[n]) B[n].rotation.x -= .18 * w; } if (q.w > 0 && q.up && q.yawn > 0) { const y = sin(min(1, q.yawn / 1.1) * PI); B.head.rotation.x -= .45 * y; if (B.eyeL) B.eyeL.scale.y = B.eyeR.scale.y = max(.08, 1 - y); for (const [n, d] of [['armL', 1], ['armR', -1], ['wingL', 1], ['wingR', -1]]) if (B[n]) B[n].rotation.z += 1.3 * y * d; } }
  const wet = q => q.bed !== 'mat';
  function place(q, dt) {
    if (q.amp) q.r = q.r0 + q.amp * sin(T * q.v + q.ph); const [x, z] = seat(q), b = q.b, k = wet(q) ? sin(T * 1.25 + q.ph) * .035 : 0, base = q.bed === 'mat' ? .13 : q.bed === 'boat' ? .3 : q.bed === 'lotus' ? .16 : .2; q.x = x; q.zz = z; q.bm.position.set(x, wet(q) ? .04 + k : 0, z); q.bm.rotation.set(wet(q) ? sin(T * .9 + q.ph) * .03 : 0, q.bed === 'boat' ? .25 * q.s : q.bed === 'mat' ? -.14 * q.s : 0, wet(q) ? cos(T * 1.05 + q.ph) * .035 : 0);
    if (dt) b.x += (x - b.x) * min(1, dt * 12), b.z += (z - b.z) * min(1, dt * 12); else { b.x = x; b.z = z; } b.y = base + k - .1 * (1 - q.w); if (dt) q.wob = max(0, q.wob - dt * 1.6); const br = sin(T * 1.7 + q.ph), w = q.wob, [sx, sy, sz, oz] = q.fit, o = ease(q.w); q.qm.visible = q.w < .98; q.qm.position.set(x + o * q.s * -.5, base + k - .04 + sin(o * PI) * .8, z + oz * (1 + o)); q.qm.rotation.set(-o * 1.2, sin(T * 17) * .12 * w, sin(T * 23) * .1 * w); { const e = 1 - o; q.qm.scale.set(sx * (1 - .012 * br) * max(.01, e), sy * (1 + .03 * br + .1 * w * sin(T * 26)) * max(.01, e), sz * (1 - .012 * br) * max(.01, e)); }
  }
  const HEAD = q => q.b.y + (q.who === 'rabbit' ? 1.75 : 1.5);

  /* ---------- 당겼다 놓기 ---------- */
  const ready = () => (st === 'play' || st === 'last') && !(st === 'play' && left < 1);
  /* 손가락을 끌면 끈 만큼, 가만히 누르고 있으면 저절로 천천히 당겨졌다 풀렸다 한다 */
  const want = () => { if (!grab) return 0; if (grab.far > 16) return clamp((grab.d - 10) / (min(SCR.w, SCR.h) * FULL), 0, 1); const u = (grab.t / 1.9) % 2; return grab.t < .12 ? 0 : clamp(u < 1 ? u : 2 - u, 0, 1); };
  function loose() { if (!grab) return; const p = want(); grab = null; aimT = 0; const e = $b('.dpw'); if (e) e.hidden = true; if (!ready()) return; if (p < .05) { sfx.no(); pull = 0; return; } strike(p); }
  function strike(p) { pull = 0; hitV = p; $b('.dhand')?.remove(); if (st === 'play') { left--; $b('.dt u').textContent = left; st = 'swing'; } else st = 'lift'; t = 0; logV = 0; sfx.throw(); idle = 0; }
  /* 통나무가 종에 닿은 순간 */
  function bong() {
    const p = hitV, last = st === 'lift'; swingV += .5 + p * 1.5; shake = .12 + p * .25; sfx.gong(last ? 1.25 : .45 + p * .7, last ? 45 : 48 + [0, 2, 4, 7, 9, 12][min(5, up)]); burst(X - .66, LOGY, Z, 10 + p * 10 | 0, 'star', ['#ffe48a', '#fff6cf', '#ffc93c'], 2.4 + p * 2, .14); wave = { t: 0, R: last ? 44 : powR(p), T: last ? 2.2 : .38 + powR(p) / 9.5, r: .6, hit: new Set(), gold: gold > 0, last, end: 0, rip: 0 }; if (gold > 0) gold--; ringM.material.uniforms.uC.value.set(wave.gold ? '#ffd24a' : last ? '#ffdf9a' : '#ffe39a'); st = last ? 'bloom' : 'ring'; t = 0;
  }
  function stepWave(dt) {
    const w = wave, U = ringM.material.uniforms; U.uT.value = T; if (!w) { U.uA.value = max(0, U.uA.value - dt * 3); return; } w.t += dt; const k = min(1, w.t / w.T); w.r = w.last ? .6 + (w.R - .6) * k : .6 + (w.R - .6) * (1 - (1 - k) ** 1.8); U.uR.value = w.r; U.uA.value = w.end ? max(0, 1.7 * (1 - w.end / .75)) : min(1, w.t * 8) * (w.last ? 1.2 : 1); wall.scale.set(w.r, w.end ? 1 + w.end * 1.6 : 1, w.r); wall.position.y = .05 + wall.scale.y / 2;
    if ((w.rip -= dt) < 0 && w.r > 5.5 && w.r < 17) { w.rip = .11; const a = rnd(-.55, .55); c.ripple(X + sin(a) * w.r, Z + cos(a) * w.r); if (random() < .4) burst(X + sin(a) * w.r, .1, Z + cos(a) * w.r, 3, 'drop', ['#cfeeff', '#fff'], 1.8, .08); }
    for (const q of A) if (!w.hit.has(q) && w.r > q.r) { w.hit.add(q); if (w.last && !q.up) rouse(q, 0, 1); else if (q.up) jump(q.b); else { q.wob = .55; q.gone = w.R - q.r; } }
    if (k >= 1 && !w.end) { w.end = .001; if (!w.last) land(w); } if (w.end) { w.end += dt; if (w.end > .75) { wave = null; if (st === 'ring') after(); } }
  }
  /* 고리가 멈췄다: 누가 깨어날까 */
  function land(w) {
    let n = 0, best = 9, close = null; const tol = OK * (w.gold ? 1.75 : 1); for (let i = 0; i < 14; i++) { const a = (i / 13 - .5) * 1.7; burst(X + sin(a) * w.R, .3, Z + cos(a) * w.R, 1, 'star', ['#fff6cf', '#ffe48a'], 1.4, .13); }
    for (const q of A) { if (q.up) continue; const d = w.R - q.r; if (abs(d) <= tol) { const f = abs(d) <= .42; if (q.deep > 1 && !q.half) { q.half = 2.2; q.wob = 1; kit.talk(q, tr(pick(HEAVY)), 2.4); sfx.baa(-1); n += .5; continue; } rouse(q, f ? 2 : 1); n++; if (f) perfect++; } else if (abs(d) < abs(best)) { best = d; close = q; } }
    for (const q of D) if (q.on && abs(w.R - q.r) <= max(.75, tol * .85)) { q.on = 0; n++; score += 3; if (q.fall) { gold = 1; hint(tr('별똥별을 얻었어요! 다음 고리는 두 배로 넓어요.'), 3); sfx.rush(); } else sfx.coin(); burst(q.x, .5, q.z, 12, 'star', undefined, 3, .18); flyText(q.x, 1, q.z, '+3'); }
    for (const q of A) if (q.half > 0 && !q.up && abs(w.R - q.r) > tol && (q.half -= 1.1) <= 0) { q.half = 0; kit.talk(q, tr('쿨쿨…'), 1.6); }
    if (n >= 2) { combo++; score += 4 * (floor2(n) - 1); kit.note(`<b>${tr('한 번에 {0}군데 딱!', floor2(n))}</b>`, 'win'); setTimeout(() => { if (st === 'play' || st === 'ring') kit.note(''); }, 1100); sfx.cheer(); } else if (!n && close) { if (abs(best) < 2.6) kit.talk(close, tr(pick(best < 0 ? SHY : PAST)), 1.8); sfx.soft(best < 0 ? 55 : 62, .4); }
  }
  const floor2 = n => Math.floor(n + .01);
  function flyText(x, y, z, s) { const e = document.createElement('div'); e.className = 'tag dfly'; e.textContent = s; c.$('tags').append(e); c.putTag(e, x, y, z, true); setTimeout(() => e.remove(), 1000); }
  function rouse(q, pts, sun) { q.up = 1; q.yawn = 0; q.half = 0; up++; q.z.hidden = true; score += pts * 2; kit.talk(q, tr(q.zoo && !sun ? '올해는 내 해야! 새해 복 많이 받아!' : sun ? '우아, 눈부셔! 나도 일어났어!' : pts > 1 && random() < .4 ? FINE[0] : PALS[q.who][0]), 3); $b(`[data-f="${q.i}"]`)?.classList.add('on'); if (sun && q.i % 3) q.say = 0; sfx.friend(up * 2); burst(q.b.x, 1, q.b.z, 12, 'heart', ['#ff8fb0', '#ffd0de', '#fff'], 2.8, .17); if (!sun) c.sky.dawn(up / A.length * .96, .9); c.lit(); }
  function after() { const all = !still().length; if (all || left < 1) { st = 'last'; t = 0; said = 0; const last = A.reduce((m, q) => q.r > m.r ? q : m); for (const q of A) if (!all || q !== last) q.say = 0; if (!all && up < A.length) kit.note(`<b>${tr('이제 해가 떠올라요!')}</b><span>${tr('마지막 종으로 다 같이 깨워요!')}</span>`); else kit.note(`<b>${tr('모두 깨어났어요!')}</b><span>${tr('마지막 종을 힘껏 쳐서 해를 불러요!')}</span>`); sfx.win(); hero.cheer = .8; } else { st = 'play'; t = 0; if (lv === 2 && !falls && random() < .55) shoot(); } }
  /* 별똥별이 호수에 떨어져 잠깐 떠 있는다 */
  function shoot() { let r = 0; for (let i = 0; i < 20; i++) { r = rnd(7.4, FAR); if (D.every(d => !d.on || abs(d.r - r) > .9)) break; } const q = { r, s: 0, w: 0, on: 1, ph: 0, fall: 1, life: 13 }; D = D.filter(d => d.on && !d.fall); D.push(q); falls = q; sfx.whee(.7); hint(tr('별똥별이 떨어졌어요! 고리를 맞춰 봐요.'), 3); }

  /* ---------- 해가 뜬다 ---------- */
  /* 하얀 막이 지나가면 모두 종각 앞에 나란히 서서 해를 기다린다 */
  function rise() {
    st = 'fade'; t = 0; kit.note(''); c.flash(() => {
      if (st !== 'fade') return; st = 'rise'; t = 0; band = 1; c.sky.dawn(2, .5); music('morn', true); $b('.dt').hidden = true; for (const p of c.lake.reeds()) if (p.m && abs(p.x - X) < 5 && p.z < Z + 9) kit.wipe(p); if (boat) boat.visible = !tall(); dull(1); const n = A.length, low = [...A].sort((a, b) => TALL(a) - TALL(b)), front = low.slice(0, 3), back = low.slice(3); const u = tall() ? 1 : 1.22; band = u; [-1.76, .58, 1.76].forEach((x, i) => { const q = front[i]; if (q) q.at = [x * u, 4.05, 0]; }); back.forEach((q, i) => q.at = [n === 4 ? .02 : i ? 1.18 * u : -1.2 * u, 1.55, .32]);
      for (const q of A) { q.bm.visible = q.qm.visible = false; q.w = 1; q.yawn = 9; q.say = 0; const b = q.b; b.x = X + q.at[0]; b.z = Z + q.at[1]; b.a = PI; } hero.a = PI; hero.cheer = 0; c.lit(); c.snapCam();
    });
  }
  const TALL = q => ({ rabbit: 1.6, bear: 1.35, penguin: 1.45, sheep: 1.42, duck: 1.3, hamster: 1.3, cat: 1.32, fox: 1.3, puppy: 1.2, hedgehog: 1 })[q.who] || 1.3;
  function ask() { st = 'wish'; t = 0; const e = document.createElement('div'); e.className = 'dws'; e.innerHTML = `<b>${tr('어떤 소원을 띄울까요?')}</b><div>${WISH.map((w, i) => `<button data-w="${i}" style="--c:${w[3]}">${icon(w[0])}<span>${tr(w[1])}</span></button>`).join('')}</div>`; e.onclick = v => { const b = v.target.closest('[data-w]'); if (b && st === 'wish') { wish = +b.dataset.w; e.remove(); fly(); } }; kit.box.append(e); sfx.pop(); }
  function fly() { st = 'lamps'; t = 0; sfx.bloom(); const P = shapeOf(ny ? String(ny.y) : WISH[wish][4]), E = wishAt(), s = E.s, big = ny ? s * .072 / .25 * 1.05 : s * .1 / .25 * .92; plan = P.map((p, i) => { const a = i % (A.length + 1) ? A[i % (A.length + 1) - 1].b : hero; return { x0: a.x + rnd(-.3, .3), z0: a.z + rnd(-.2, .2), y0: 1.2, x: E.x + p[0] * s, y: E.y + p[1] * s, z: E.z, d: .15 + i * .045 + rnd(0, .25), w: rnd(TAU), k: big, c: LAMP[wish][ny ? p[2] % 2 : wish === 1 ? i % 2 : 0] }; }); for (let i = 0; i < 24; i++) plan.push({ x0: X + rnd(-6, 6), z0: Z + rnd(2, 12), y0: .5, x: E.x + (i % 2 ? 1 : -1) * rnd(1.35, tall() ? 1.6 : 4.4) * s, y: E.y + rnd(-1.4, 2.4) * s, z: E.z - rnd(2, 10), d: rnd(.6, 3), w: rnd(TAU), k: big * rnd(.55, .8), loose: 1 }); kit.talk(A[0], tr(WISH[wish][2]), 3.4); kit.D.wish = wish; }
  /* 해를 보는 카메라와, 해가 있는 쪽. 등불 그림은 해를 가운데 두고 그려진다 */
  const cam2 = () => { const v = tall(), k = 1 - ease(clamp(band && st === 'rise' ? t / 5 : 1, 0, 1)); return { e: v ? [X, 2.75, Z + 22.4 + k * 1.6] : [X + 1.3, 2.7, Z + 15.4 + k * 1.4], up: v ? .064 : .036 }; };
  const AT = () => { const s = c.sky.cur.sk, l = hypot(...s); return s.map(v => v / l); };
  function wishAt() { const v = tall(), e = cam2().e, d = AT(), D = e[2] - (Z - 7), q = D / -d[2]; return { x: e[0] + d[0] * q, y: e[1] + d[1] * q, z: Z - 7, s: D * (ny ? v ? .106 : .15 : v ? .1 : .115) }; }
  function photo() { st = 'photo'; t = 0; }
  function finish() {
    st = 'card'; const all = A.length, woke = up0, win = woke >= Math.ceil(all / 2), n3 = !win ? 0 : woke < all ? 1 : left >= (lv ? 2 : 1) || perfect >= all - 1 ? 3 : 2; const luck = ny && !S.gift[DECOS.d_luck[3]] && win; let bag = null; if (luck) bag = ['d_luck', tr('새해 복 많이 받아요! 선물 「{0}」, 꾸미기에서 놓아 보세요.', tr(c.prize('d_luck')))];
    kit.finish({ win, n3, lv, plus: score, shot, tall: tall(), bag, title: ny ? tr('새해 복 많이 받아요!') : win ? tr('좋은 아침이에요!') : tr('해님이 대신 깨워 줬어요!'), sub: `${tr('종소리로 깨운 친구 {0}/{1}', woke, all)}${perfect ? ` · ${tr('딱 맞게 {0}번', perfect)}` : ''}` }, l => { leave(); if (l >= 0) go(l); });
  }
  let up0 = 0;

  /* ---------- 매 순간 ---------- */
  function step(dt, now, open) {
    T = now; if (!bell) return; const near = hypot(hero.x - X, hero.z - Z) < 40 || alive();
    if (eave.visible = near) { const k = .8 + .5 * (c.dusk?.() || 0); eave.material.color.setScalar(k); }
    /* 종과 통나무의 흔들림 */
    if (near) { swingV += (-swing * 26 - swingV * 1.1) * dt; swing = clamp(swing + swingV * dt * .16, -.2, .2); if (st === 'swing' || st === 'lift') { logV += (30 + 60 * hitV) * dt; logX += logV * dt; if (logX >= .13) { logX = .13; logV = -1.1 - hitV; bong(); } } else if (alive() && (pull > 0 || grab)) { logX += (-pull * .92 - logX) * min(1, dt * 14); logV = 0; } else { logV += (-logX * 30 - logV * 2.2) * dt; logX += logV * dt; if (logX > .1) { logX = .1; logV *= -.3; } } hang(); }
    if (!alive()) { if (st === 'off' && near && !c.busy() && abs(swing) < .002 && abs(logX) < .002) swingV = logV = 0; return; } t += dt; shake = max(0, shake - dt * .8);
    if (grab) { grab.t += dt; const p = want(), was = pull; pull += (p - pull) * min(1, dt * 16); aimT += dt; if (Math.floor(was * 9) !== Math.floor(pull * 9)) sfx.soft(50 + pull * 20, .07); const e = $b('.dpw'); if (e) { e.hidden = false; e.style.setProperty('--p', (pull * 100).toFixed(0) + '%'); } idle = 0; }
    /* 자판의 스페이스도 누르고 있으면 당긴다 */
    if (ready()) { if (c.input.fire && !grab) grab = { id: 'key', d: 0, t: 0, far: 0 }; else if (grab?.id === 'key' && !c.input.fire) loose(); }
    if (band) { hero.x = X - .6 * band; hero.z = Z + 4.15; hero.y = 0; } else { hero.x = X - 2.72 - max(0, -logX) * .8; hero.z = Z; hero.y = .14; } hero.sp = 0; const see = /rise|wish|lamps/.test(st) || band; turn(hero, st === 'photo' || st === 'card' ? 0 : see ? PI * .94 : PI / 2, dt * 6);
    const U = ringM.material.uniforms, show = grab && aimT < L().aim && st === 'play' ? 1 : 0; U.uK.value += (show * (L().aim < 9 ? clamp((L().aim - aimT) * 3, 0, 1) : 1) - U.uK.value) * min(1, dt * 14); U.uG.value = powR(pull); stepWave(dt); ringM.visible = U.uA.value > .002 || U.uK.value > .01; wall.visible = !!wave;
    if (st === 'in' && t > 2.1) { st = 'play'; t = 0; kit.note(''); }
    if (st === 'play') { idle += dt; if (!tip && t > .3) { tip = 1; hint(tr('화면을 쭉 당겼다 놓아요! 고리가 친구에게 딱 멈추면 깨어나요.'), 6); $b('.dhand').hidden = false; } else if (idle > 9 && !grab) { idle = 0; hint(tr('멀리 당길수록 고리가 멀리 퍼져요!'), 3.4); } if ((said -= dt) < 0) { said = rnd(3.5, 6); const q = pick(still()); if (q && !(q.say > 0)) kit.talk(q, tr(pick(HUSH)), 1.7); } }
    if (st === 'last' && t > 6 && !grab && t % 5 < dt) hint(tr('화면을 쭉 당겼다 놓아요!'), 3);
    if (st === 'bloom') { if (t < dt * 1.5) { up0 = up; kit.note(''); } if (t > 1.9) rise(); }
    if (st === 'rise' && t > 5.6) ask(); if (st === 'lamps' && t > (tall() ? 6 : 6)) photo(); if (st === 'photo') { if (t > .9 && !shot) { const v = tall(), a = project(X, 0, Z + 4.6)[1] + (v ? 14 : 6), w = v ? SCR.w : min(SCR.h, 760) * 1.18, h = w * (v ? 1.5 : .75); for (const q of A) q.tag.hidden = true; shot = kit.snap(v ? SCR.w / 2 : project(X + .3, 2, Z + 4)[0], a - h / 2, w, v ? 1.5 : .75); } if (t > 1.9) finish(); }
    /* 친구들 */
    A.forEach((q, i) => {
      q.w = clamp(q.w + (q.up ? dt * 1.5 : -dt * 2), 0, 1); if (q.up) q.yawn += dt; const b = q.b; if (band) { b.x = X + q.at[0]; b.z = Z + q.at[1]; b.y = q.at[2]; q.w = 1; } else place(q, dt); b.moving = false; if (/rise|wish|lamps/.test(st) && t > .3 + i * .15) turn(b, PI + clamp((b.x - X) * .12, -.25, .25), dt * 5); else if (/in|photo|card|play|ring|last/.test(st)) turn(b, (tall() || /photo|card/.test(st) ? 0 : YAW * .75) + (q.up ? clamp(atan2(X - 1 - b.x, 9), -.3, .3) : 0), dt * 6); if (q.up && !b.hop && random() < dt * (st === 'last' || /lamps|photo/.test(st) ? .7 : .12)) jump(b); c.drawAnimal(b, dt); kit.say(q, b.x, HEAD(q), b.z, dt, 74);
      const z = !q.up && st !== 'bloom' && !(q.say > 0); c.putTag(q.z, b.x + .45, HEAD(q) - .1, b.z, z); if (q.half) q.z.classList.add('half'); else q.z.classList.remove('half');
    });
    /* 물 위의 별 */
    let n = 0; for (const q of D) { q.w = clamp(q.w + (q.on ? dt * 2 : -dt * 4), 0, 1); if (q.fall && q.on && (q.life -= dt) < 0) { q.on = 0; falls = null; } if (q.w <= 0 || band || st === 'in') continue; [q.x, q.z] = seat({ r: q.r, s: q.s }); if (!q.off) { q.off = 1; } const f = q.fall ? 1 - ease(q.w) : 0; put(stars, n, q.x - f * 9, .42 + sin(T * 2 + q.ph) * .07 + f * 9, q.z - f * 5, (q.fall ? .42 : .3) * (/play|ring|swing/.test(st) ? 1 : max(0, 1 - t * 2)) * (q.fall ? 1 : ease(q.w)) * (q.fall && q.life < 3 ? .75 + .25 * sin(T * 16) : 1), sin(T * 1.7 + q.ph) * .75 + (tall() ? 0 : YAW * .8), -.25); stars.setColorAt(n++, COL.set(q.fall ? '#ffd23a' : '#fff0b0')); if (q.fall && f > .05) burst(q.x - f * 9, .5 + f * 9, q.z - f * 5, 1, 'star', ['#fff6cf', '#ffe48a'], .6, .12); } stars.count = n; stars.instanceMatrix.needsUpdate = true; if (stars.instanceColor) stars.instanceColor.needsUpdate = true;
    lanterns(dt);
  }
  /* 깨어난 친구가 든 등불, 그리고 하늘로 떠오르는 소원 등불 */
  function lanterns(dt) {
    let n = 0; if (sun.visible = band > 0) { const e = c.cam.position, d = AT(); sun.position.set(e.x + d[0] * 118, e.y + d[1] * 118, e.z + d[2] * 118); sun.quaternion.copy(c.cam.quaternion); sun.scale.setScalar(118 * .047 * 6); sun.material.uniforms.uA.value = clamp((c.sky.dawnK - 1.05) * 5, 0, 1); }
    const day = /rise|wish|lamps|photo|card/.test(st), hold = st !== 'photo' && st !== 'card' && st !== 'lamps'; if (hold) for (const q of A) if (q.w > .3) { const a = q.b.a, s = (q.w - .3) / .7; put(lamps, n, q.b.x + cos(a) * q.s * .72 + sin(a) * .1, q.b.y + .95 + sin(T * 2 + q.ph) * .05, q.b.z - sin(a) * q.s * .72 + cos(a) * .12, .62 * s, T * .5 + q.ph); lamps.setColorAt(n++, COL.set('#ffc56a')); } if (st === 'wish' || day && hold) { put(lamps, n, hero.x + (band ? -.5 : .3), 1.5 + sin(T * 2) * .05, hero.z + (band ? -.1 : .5), .62, T * .5); lamps.setColorAt(n++, COL.set('#ffc56a')); }
    if (plan.length && /lamps|photo|card/.test(st)) { const tt = st === 'lamps' ? t : 9; for (const q of plan) { const u = clamp((tt - q.d) / 3.4, 0, 1); if (u <= 0) continue; const e = 1 - (1 - u) ** 2.2, y = mix(q.y0, q.y, e) + sin(T * 1.1 + q.w) * (q.loose ? .12 : .03), x = mix(q.x0, q.x, ease(u)) + sin(T * .9 + q.w) * (q.loose ? .1 : .025) + sin(u * PI) * sin(q.w) * .8; put(lamps, n, x, y, mix(q.z0, q.z, ease(u)), mix(.62, q.k, e), q.w + T * .3); lamps.setColorAt(n++, COL.set(q.loose ? '#ffc278' : q.c)); } }
    lamps.count = n; lamps.instanceMatrix.needsUpdate = true; if (lamps.instanceColor) lamps.instanceColor.needsUpdate = true;
  }

  /* ---------- 카메라 ---------- */
  const YAW = -.95, box = () => { const v = tall(), P = v ? [[-3.5, 0, 0], [2.4, 0, 0], [-2.3, 3.6, -2.3], [2.3, 3.6, -2.3], [0, 4.95, 0], [-2.4, 3.6, 2.3], [2.4, 3.6, 2.3], [0, 0, FAR + 1.5]] : [[-3.4, 0, 0], [-3.4, 1.9, 0], [2, 2.6, -2], [-2, 3, -2], [0, 3.6, 0], [0, 0, FAR + 1]]; for (const s of [1, -1]) for (const r of [4.4, 8, FAR + .4]) { const [x, z] = seat({ r, s }); P.push([x - X + s * (v ? .65 : .9), 0, z - Z + .5]); } return P; };
  function view(l, e, tall1, asp) {
    if (!alive()) return false; const v = tall(), w = SCR.w, h = SCR.h, sh = shake > 0 ? sin(T * 70) * shake * .12 : 0;
    if (st === 'in') { const k = ease(clamp(t / 2.2, 0, 1)); l.set(X - .4, 2.1, Z); e.set(X - .6 - A[0].s * (v ? .8 : 1.8) * (1.6 - k), (v ? 4.4 : 3.3) + k * .5, Z + (v ? 10.6 : 8.2) + k * 1.2); return true; }
    if (/rise|wish|lamps|photo|card/.test(st) ) { const q = cam2(); e.set(...q.e); l.set(e.x, e.y + 10 * q.up, e.z - 10); return true; }
    const f = fit(v ? 'v' : 'h', box(), v ? .66 : .5, v ? [10, 104, w - 10, h - 96] : [max(16, w * .07), h < 460 ? 54 : 84, w - max(16, w * .07), h - (h < 460 ? 16 : 50)], v ? 0 : YAW); l.set(X + f.l[0], f.l[1] + sh, Z + f.l[2]); e.set(X + f.e[0], f.e[1] + sh, Z + f.e[2]); return true;
  }
  return {
    start, stop, step, view, card, go, tap() { }, near: () => null, press: () => [], mow: () => alive() ? A.filter(q => q.bed === 'mat').map(q => ({ x: q.x, z: q.zz })) : [], get busy() { return st !== 'off'; }, get clear() { return band > 0; }, get st() { return st; }, set st(v) { st = v; t = 0; }, get t() { return t; }, set t(v) { t = v; }, get A() { return A; }, get D() { return D; }, get left() { return left; }, set left(v) { left = v; }, get up() { return up; }, get wave() { return wave; }, powR, strike(p) { if (ready()) strike(p); }, wishFor(i) { const b = $b(`[data-w="${i}"]`); b?.click(); }, get pull() { return pull; }, set year(v) { ny = v; }, get perfect() { return perfect; },
    /* 밤이면 처마의 등불이 둘레를 비춘다. 놀이할 때는 깨어난 친구의 등불도 */
    fires: () => bell ? [{ x: X - 1.75, z: Z + 1.72, y: 1.95, r: 4.4, k: .42 }, { x: X + 1.75, z: Z + 1.72, y: 1.95, r: 4.4, k: .42 }, ...A.filter(q => q.up && !band).map(q => ({ x: q.x, z: q.zz, y: 1.1, r: 3, k: .2 }))] : [],
    pose(m) {
      if (!alive() || !m.b?.armR) return; const b = m.b, g = m.g; if (/photo|card/.test(st) || st === 'lamps' && t < 1.6 || st === 'last' && hero.cheer > 0) { const w = sin(T * 7) * .12; b.armL.rotation.set(0, 0, 2.2 + w); b.armR.rotation.set(0, 0, -2.2 - w); return; } if (/rise|wish|lamps/.test(st) && band) { b.armL.rotation.set(-.35, 0, .12); b.armR.rotation.set(-.35, 0, -.12); return; }
      const k = clamp(-logX / .92, 0, 1), go1 = /swing|lift/.test(st) ? 1 : 0; g.rotation.x = -.2 * k + .12 * go1; b.armL.rotation.set(-1.62 - .12 * k, .18, 0); b.armR.rotation.set(-1.62 - .12 * k, -.18, 0); b.foreL?.rotation.set(-.18 + .1 * k, 0, 0); b.foreR?.rotation.set(-.18 + .1 * k, 0, 0); b.legL.rotation.x = -.42 * k; b.legR.rotation.x = .3 * k; b.head.rotation.x += .16 * k;
    },
  };
}
