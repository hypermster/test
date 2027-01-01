// 하늘 수첩: 때마다 다른 놀이. 아침에는 연잎 위의 이슬을 연주하고, 노을에는 가로등을 켜고, 밤에는 반딧불이를 부르고 길 잃은 아기 별을 하늘로 돌려보낸다
import * as THREE from '../vendor/three.module.min.js';
import { Clay, MAT } from '../models.js';
import { tr } from '../lang.js';
import { dayNo } from '../daily.js';
import { SHAPES } from '../shop/base.js';
import { shade } from '../backs.js';
import { rnd, clamp, mix, RAIN } from '../quest/kit.js';
import { prizesOf } from './festkit.js'; import { makeWplay } from './wplay.js';
const { sin, cos, hypot, abs, min, max, PI, atan2, floor } = Math, TAU = PI * 2, O = new THREE.Object3D(), V = new THREE.Vector3(), ease = u => u * u * (3 - 2 * u);
/* 수첩에 적힌 놀이: [이름, 하는 때, 하는 법, 가는 곳, 하는 날씨] */
export const BOOK = {
  dew: ['아침 이슬 연주', 'morn', '호숫가 연잎에 맺힌 이슬을 톡톡 눌러 노래해요.', 'lake'],
  lamp: ['노을 가로등', 'dusk', '가로등 곁을 지나가면 노래하며 불이 켜져요.', null],
  glow: ['쉿, 반딧불이', 'night', '반딧불이 곁에 가만히 서 있으면 놀러 와요.', null],
  star: ['길 잃은 아기 별', 'night', '하늘에서 떨어진 아기 별을 집에 데려다줘요.', null],
  pud: ['웅덩이 첨벙', '', '비 오는 날 웅덩이에 뛰어들면 개구리가 노래해요.', null, 'rain'],
  flake: ['커다란 눈송이', '', '눈 오는 날 하늘에서 내려오는 눈송이를 받아요.', null, 'snow'],
  hat: ['날아간 모자', '', '바람 부는 날 날아간 친구 모자를 잡아 줘요.', null, 'wind'],
  hue: ['무지개 색 찾기', '', '무지개가 잃어버린 일곱 빛깔을 마을에서 찾아요.', null, 'bow'],
};
const KEYS = Object.keys(BOOK), FIRST = [...KEYS.filter(k => BOOK[k][4]), ...KEYS.filter(k => !BOOK[k][4])], TUNE = [60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60, 64, 72], SCALE = [60, 62, 64, 65, 67, 69, 71, 72];
const SONGS = [['아침의 기분', [4, 2, 1, 0, 1, 2, 4, 2, 1, 0, 1, 2, 1, 2]], ['기쁨의 노래', [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1]], ['작은 미뉴에트', [4, 0, 1, 2, 3, 4, 0, 0, 5, 3, 4, 5, 6, 7, 0, 0]]];
const BEAD = ['#ff8fa8', '#ffb066', '#ffe066', '#8fe08a', '#74d2f5', '#8fa4ff', '#c79bff', '#ff9fe0'], LEAF = [[-5.6, 2.9], [-4.35, 3.75], [-2.95, 4.2], [-1.5, 4.3], [-4.9, 1.35], [-3.55, 2.1], [-2.15, 2.55], [-.7, 2.65]], STAND = [-6.5, 7.1], TALL = [[-4.5, 4.7], [-2.8, 5.1], [-4.7, 3.3], [-3, 3.7], [-4.9, 1.9], [-3.2, 2.3], [-5.1, .5], [-3.4, .9]];
/* 스물한 마리 반딧불이가 밤하늘에 그리는 그림 */
const DRAW = [
  k => { const a = k / 21 * TAU; return [sin(a) ** 3 * 2.1, (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 7.6 + .2]; },
  k => { const q = k / 21 * 10, i = floor(q), f = q - i, p = i => { const a = i / 10 * TAU, r = i % 2 ? .95 : 2.2; return [sin(a) * r, cos(a) * r]; }, a = p(i), b = p(i + 1); return [mix(a[0], b[0], f), mix(a[1], b[1], f)]; },
  k => { if (k < 13) { const a = k / 13 * TAU; return [sin(a) * 2.1, cos(a) * 2.1]; } if (k < 15) return [k === 13 ? -.72 : .72, .55]; const a = (k - 17.5) / 5 * 1.7; return [sin(a) * 1.15, -cos(a) * 1.05]; },
];
const starGeo = () => shade(new Clay().add(SHAPES.star, '#ffd24a', [0, 0, 0], [.62, .62, .62]).add(SHAPES.star, '#ffe88c', [0, 0, .06], [.46, .46, .56]).add(SHAPES.star, '#ffe88c', [0, 0, -.06], [.46, .46, .56]).add('ball', '#5b3a30', [-.13, .02, .19], [.042, .056, .02]).add('ball', '#5b3a30', [.13, .02, .19], [.042, .056, .02]).add('ball', '#ffffff', [-.118, .042, .205], [.015, .018, .01]).add('ball', '#ffffff', [.142, .042, .205], [.015, .018, .01]).add('ball', '#ff9f8a', [-.21, -.06, .175], [.05, .032, .015]).add('ball', '#ff9f8a', [.21, -.06, .175], [.05, .032, .015]).add('ball', '#c8553f', [0, -.075, .195], [.035, .02, .015]).add('cone', '#8f7fe0', [.05, .6, 0], [.24, .36, .24], [0, 0, -.28]).add('ball', '#fff6e0', [.125, .84, 0], [.07, .07, .07]).add('ball', '#fff6e0', [-.13, .44, .06], [.1, .06, .1]).add('ball', '#fff6e0', [.0, .42, .12], [.11, .06, .09]).add('ball', '#fff6e0', [.13, .45, .06], [.1, .06, .1]).build());
const K = h => new THREE.Color(h);
const leafGeo = () => { const b = new Clay(), N = 18, hi = K('#c2ea94'), A = K('#74c764'), B = K('#5fb658'), rim = K('#93d97c'), dk = K('#4a9648'); b.add('cyl', '#5fa84e', [0, -.42, 0], [.045, .84, .045]); for (let k = 0; k < N; k++) { const a = k / N * TAU, e = (k + 1) / N * TAU, p = (t, r, y) => [sin(t) * r, y, cos(t) * r], q = k % 2 ? A : B, up = t => [-sin(t) * .22, .97, -cos(t) * .22]; b.poly([[0, .0, 0], p(a, .36, .015), p(e, .36, .015)], [0, 1, 0], [hi, q, q]); b.poly([p(a, .36, .015), p(a, .66, .1), p(e, .66, .1), p(e, .36, .015)], up((a + e) / 2), [q, rim, rim, q]); b.poly([p(a, .66, .1), p(a, .7, .07), p(e, .7, .07), p(e, .66, .1)], [sin(a) * .6, .7, cos(a) * .6], [rim]); b.poly([p(a, .7, .07), [0, -.05, 0], p(e, .7, .07)], [0, -1, 0], [dk]); } return b.add('ball', '#dcf5b4', [0, .006, 0], [.075, .02, .075]).build(); };
const lotusGeo = () => { const b = new Clay(); for (let r = 0; r < 3; r++) for (let k = 0; k < 8 - r; k++) { const a = (k + r * .5) / (8 - r) * TAU, q = [.24, .17, .09][r]; b.add('ball', ['#ff8fbb', '#ffb3d0', '#ffd9e8'][r], [sin(a) * q, .07 + r * .055, cos(a) * q], [.085, .035, .15 - r * .02], [[-.35, -.75, -1.15][r], a, 0]); } return b.add('ball', '#ffd24a', [0, .16, 0], [.065, .06, .065]).build(); };
const lanternGeo = () => { const b = new Clay(), N = 10, c0 = K('#fff0b0'), c1 = K('#ffb35c'), c2 = K('#f5824a'), c3 = K('#e8683e'), p = (i, r, y) => [sin(i / N * TAU) * r, y, cos(i / N * TAU) * r]; for (let k = 0; k < N; k++) { const m = (k + .5) / N * TAU, n = [sin(m), 0, cos(m)]; b.poly([p(k, .26, -.38), p(k + 1, .26, -.38), p(k + 1, .37, .08), p(k, .37, .08)], n, [c0, c0, c1, c1]); b.poly([p(k, .37, .08), p(k + 1, .37, .08), p(k + 1, .3, .36), p(k, .3, .36)], n, [c1, c1, c2, c2]); b.poly([p(k, .3, .36), p(k + 1, .3, .36), [0, .47, 0]], [0, 1, 0], [c2, c2, c3]); b.poly([p(k + 1, .26, -.38), p(k, .26, -.38), [0, -.3, 0]], [0, -1, 0], [c0]); } return b.add('ring', '#c85a30', [0, -.38, 0], [.27, .27, .2], [PI / 2, 0, 0]).build(); };

export function makePlay(c, air) {
  const { S, hero, sfx, burst, hint, input, modal, icon } = c; let live = false, now = '', T = 0, show = null, G = null, tag = null, pill = null, quietT = 0, told = '';
  const day = () => { const A = S.air ??= {}, d = dayNo(); if (A.d !== d) { A.d = d; A.did = {}; } A.did ??= {}; A.book ??= {}; return A; }, done = k => !!day().did[k], near = (x, z) => hypot(hero.x - x, hero.z - z), flying = () => c.flying(), W = makeWplay(c, air, { award: k => award(k), done }), on = (k, t = now) => BOOK[k][4] ? BOOK[k][4] === air.wx.kind : BOOK[k][1] === t;
  /* ---------- 반짝이는 점 여러 개를 한 번에 그린다 ---------- */
  function sparks(n, col, size, top) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); A.setUsage(THREE.DynamicDrawUsage); g.setAttribute('spot', A); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !top, fog: false, toneMapped: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(col) }, uS: { value: size } }, vertexShader: 'uniform float uS;attribute vec4 spot;varying vec3 vP;void main(){vec4 v=viewMatrix*vec4(spot.xyz,1.);vP=vec3(position.xy,spot.w);v.xy+=position.xy*uS*(.6+.4*spot.w);gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform vec3 uC;varying vec3 vP;void main(){float d=length(vP.xy);if(d>1.)discard;float a=(1.-d)*(1.-d),k=smoothstep(.3,.1,d);gl_FragColor=vec4((uC*a*.55+mix(uC,vec3(1.,1.,.75),.6)*k)*vP.z,1.);\n#include <colorspace_fragment>\n}' });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = top ? 960 : 7; o.userData.sky = 1; o.userData.own = 1; o.visible = false; c.add(o); return { o, set(i, x, y, z, v) { A.setXYZW(i, x, y, z, v); }, up() { A.needsUpdate = true; } };
  }
  const inst = (key, make, mat, n) => { const m = new THREE.InstancedMesh(c.G3(key, make), mat, n); m.frustumCulled = false; m.userData.sky = 1; m.userData.own = 'mesh'; c.add(m); return m; }, put = (m, i, x, y, z, s, rx = 0, ry = 0, rz = 0) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.setScalar(max(.0001, s)); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };

  /* ---------- 다 했을 때: 별과 스티커 ---------- */
  function award(k) {
    const A = day(), first = !A.book[k], again = A.did[k], n = again ? 3 : first ? 20 : 10; A.did[k] = 1; A.book[k] = (A.book[k] || 0) + 1; c.addStars(n); hero.cheer = 1.8; sfx.win(); burst(hero.x, 2.2, hero.z, 18, 'star', RAIN, 4.6, .17); const have = Object.keys(A.book).length, g = first && prizesOf('air').find(q => q[1] <= have && !S.gift['air:' + q[1]]), name = g && c.prize(g[0]); c.save();
    if (!first) return hint(again ? tr('참 잘했어요! 별 {0}개', n) : tr('오늘의 하늘 놀이를 해냈어요! 별 {0}개', n), 3.4);
    setTimeout(() => { if (!live || c.sheet() !== null) return; modal(`<h2>${tr('하늘 수첩 스티커!')}</h2><i class="airp sk a_${k} got"></i><p><b>${tr(BOOK[k][0])}</b><br>${tr('하늘 수첩에 붙였어요.')} (${have}/${KEYS.length})</p>${name ? `<img alt="" src="${c.thumb('d', g[0])}"><p>${tr('「{0}」 선물을 받았어요!', tr(name))}<br>${tr('마을 꾸미기 상자에 넣어 두었어요.')}</p>` : `<div class="big">${icon('star', 'star')}${n}</div>`}<div class="row"><button class="btn soft" data-k="b">${tr('하늘 수첩 보기')}</button><button class="btn" data-k="x">${tr('좋아요')}</button></div>`, q => { if (q === 'b') book(); }); }, 900);
  }
  function book() {
    if (c.busy()) return; sfx.pop(); const A = day(), have = Object.keys(A.book).length, g = prizesOf('air').find(q => !S.gift['air:' + q[1]]);
    modal(`<h2>${tr('하늘 수첩')}</h2><p>${tr('때마다 다른 놀이가 숨어 있어요. 누르면 바로 해 볼 수 있어요!')}</p><div class="four skb">${KEYS.map(k => `<button data-k="${k}" class="${A.book[k] ? 'got' : ''}"><i class="airp sk a_${k} ${A.book[k] ? 'got' : ''}"></i><span>${tr(BOOK[k][0])}</span><small>${tr(BOOK[k][2])}</small>${A.did[k] ? `<em>${tr('오늘 했어요')}</em>` : ''}</button>`).join('')}</div>${g ? `<p class="sit2">${tr('스티커를 {0}가지 모으면 선물을 드려요.', g[1])} ${have}/${KEYS.length}</p>` : ''}<button class="btn soft" data-k="x">${tr('닫기')}</button>`, k => { if (BOOK[k]) go(k); }); c.$('modal').classList.add('wide');
  }
  /* 수첩에서 고르면 그때로 바꾸고 다시 할 수 있게 해 준다 */
  function go(k) { const [, t, , at, w] = BOOK[k]; if (w) return goSky(k, w); const own = redo[k]?.(); c.wake(); if (air.now !== t) { air.set(t); quietT = 5.4; } told = ''; if (!own) tell(k); if (at === 'lake') c.goTo(...shore(), null, PI); }
  function goSky(k, w) { const wi = c.season() === 'wi'; c.wake(); if (/^(rain|snow)$/.test(w) && wi !== (w === 'snow')) { hint(tr(w === 'snow' ? '눈송이는 겨울에만 내려요. 계절 나무에서 겨울을 골라 봐요!' : '겨울에는 비 대신 눈이 와요. 계절 나무에서 다른 계절을 골라 봐요!'), 5); const q = c.spots.find('season'); if (q) c.goTo(q.x, q.z); return; } W.redo[k](); air.setSky(w === 'snow' ? 'rain' : w, 1); quietT = 1e9; told = ''; tell(k); }
  const HOW = { pud: '비가 와요! 웅덩이에 첨벙 뛰어들어 봐요.', flake: '커다란 눈송이가 내려와요. 땅의 동그라미 위에서 받아 봐요!', hat: '바람이 세게 불어요. 친구 모자가 날아갈 것 같아요!', hue: '무지개가 빛깔을 잃어버렸어요! 마을에서 일곱 빛깔을 찾아 톡 눌러 봐요.', dew: '연잎에 이슬이 맺혔어요! 호숫가로 가 봐요.', lamp: '가로등 곁을 지나가면 불이 켜져요!', glow: '반딧불이가 놀러 왔어요. 살금살금 다가가 봐요.', star: '하늘에서 무언가 반짝여요. 잠깐 기다려 볼까요?' };
  function tell(k) { if (told === k) return; told = k; if (k === 'hue') W.hueFall(); hint(tr(HOW[k]), 4.6); }

  /* ---------- 아침: 연잎 위의 이슬 연주 ---------- */
  const dew = { m: null, b: null, f: null, L: [], on: 0, at: 0, song: 0, box: null, spot: null, idle: 0, win: 0, bloom: 0 };
  const shore = () => [c.at.lake[0] + STAND[0], c.at.lake[1] + STAND[1]];
  function dewStart() {
    const [X, Z] = c.at.lake; dew.L = LEAF.map(([x, z], i) => ({ x: X + x, z: Z + z, y: i < 4 ? .5 : .72, v: 0, tip: 0, drop: 0, i })); dew.m = new THREE.InstancedMesh(c.G3('air_leaf', leafGeo), MAT.soft, 8); dew.m.castShadow = true; dew.m.frustumCulled = false; dew.m.userData.sky = 1; c.add(dew.m); dew.f = inst('air_lotus', lotusGeo, MAT.soft, 8);
    dew.b = inst('air_bead', () => new THREE.SphereGeometry(1, 14, 10), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'varying vec3 vN,vC,vE;void main(){vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);vC=instanceColor;vE=normalize(-v.xyz);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec3 vN,vC,vE;void main(){vec3 n=normalize(vN);float f=1.-max(0.,dot(n,vE)),s=smoothstep(.93,.985,dot(n,normalize(vec3(-.45,.75,.5)))),b=smoothstep(.2,1.,dot(n,normalize(vec3(.5,-.8,.4))));vec3 k=mix(vC*vC*.95,vC,.35+f*.5)+vec3(.55)*f*f*f+b*.28+s;gl_FragColor=vec4(k,mix(.8,.98,f)+s);\n#include <colorspace_fragment>\n}' }), 8);
    dew.b.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BEAD.flatMap(h => new THREE.Color(h).toArray())), 3); dew.b.renderOrder = 3; dew.on = 0; dew.bloom = 0; const [x, z] = shore(); dew.spot = c.place({ id: 'dew', x: 900, z: 900, r: 1.9, tx: 900, tz: 900, h: 1.2, hit: 2.6, name: '연잎 이슬', label: '이슬 연주하기', icon: 'note', run: dewOpen }); for (const q of dew.L) if (now === 'morn') q.v = 1;
  }
  function dewOpen() {
    if (dew.on || show) return; c.stopWalk(); hero.sp = 0; dew.on = 1; dew.at = 0; dew.win = 0; dew.idle = 0; dew.song = (dayNo() + (day().book.dew || 0)) % SONGS.length; sfx.pop(); const b = dew.box = document.createElement('div'); b.id = 'blow'; b.className = 'dew'; b.innerHTML = `<div class="bpad"></div><button class="round" data-k="x" aria-label="${tr('그만하기')}">${icon('x')}</button>`; b.firstChild.onpointerdown = e => { e.preventDefault(); dewTap(e); }; b.lastChild.onclick = () => { sfx.pop(); dewQuit(); }; document.body.append(b); hint(tr('반짝이는 이슬을 차례로 눌러 봐요! 오늘의 노래는 「{0}」', tr(SONGS[dew.song][0])), 5); c.hush?.(true);
  }
  function dewQuit() { if (!dew.on) return; dew.on = 0; dew.box?.remove(); dew.box = null; c.hush?.(false); }
  const want = () => dew.win ? -1 : SONGS[dew.song][1][dew.at] ?? -1;
  function dewTap(e) { if (!dew.on || dew.win) return; let b = null, d = 74; for (const q of dew.L) { const [x, y] = c.project(q.x, q.y + .12, q.z), e1 = hypot(e.clientX - x, (e.clientY - y) * 1.1); if (e1 < d) { d = e1; b = q; } } if (b) dewHit(b); }
  function dewHit(q) {
    q.tip = 1; const ok = q.i === want(); if (q.v > .25) { q.v = 0; q.drop = .001; } sfx.note(SCALE[q.i] + 5, .5); sfx.drip?.(); hero.cheer = max(hero.cheer || 0, .25); turnTo(q.x, q.z); burst(q.x, q.y + .3, q.z, ok ? 6 : 2, 'drop', [BEAD[q.i], '#ffffff'], 2, .1); dew.idle = 0; if (!ok) return; dew.at++; const L = SONGS[dew.song][1]; dew.bloom = max(dew.bloom, dew.at / L.length); burst(q.x, q.y + .4, q.z, 4, 'star', ['#fff3b8', BEAD[q.i]], 2.2, .13);
    if (dew.at >= L.length) { dew.win = .01; sfx.bloom(); for (let i = 0; i < 8; i++) setTimeout(() => { if (!live) return; const q = dew.L[i]; q.tip = 1; sfx.soft(SCALE[i] + 17, .4); burst(q.x, q.y + .5, q.z, 7, 'flower', ['#ff9fc4', '#ffd3e4', '#ffffff'], 3, .16); }, 420 + i * 110); }
  }
  const turnTo = (x, z) => { hero.a = atan2(x - hero.x, z - hero.z); };
  function dewStep(dt, open) {
    const on = now === 'morn', [X, Z] = c.at.lake, close = near(X, Z) < 40; dew.m.visible = close; dew.b.visible = close && dew.L.some(q => q.v > .01 || q.drop); dew.f.visible = close && dew.bloom > .01; const s = dew.spot, [sx, sz] = shore(); if (on !== s.x < 800) { s.x = on ? sx : 900; s.z = on ? sz : 900; s.tx = on ? X - 4.2 : 900; s.tz = on ? Z + 4 : 900; } if (!close) return;
    const w = want(), P = dew.tall ? TALL : LEAF; dew.L.forEach((q, i) => {
      q.x = X + P[i][0]; q.z = Z + P[i][1]; q.y = dew.tall ? .5 + (i >> 1) * .11 : i < 4 ? .5 : .72;
      q.tip = max(0, q.tip - dt * 1.9); const k = sin(q.tip * PI) * .75, wob = sin(T * 1.3 + i * 1.9) * .035, a = i * 2.1; put(dew.m, i, q.x, q.y - k * .06, q.z, 1, k + wob, 0, wob); if (q.drop) { q.drop += dt * 2.3; if (q.drop > 1) { q.drop = 0; c.ripple?.(q.x, q.z + .62); sfx.wet?.(); burst(q.x, .12, q.z + .62, 4, 'drop', ['#dff4ff', '#ffffff'], 1.8, .09); } } else if (on) q.v = min(1, q.v + dt * (dew.on ? 1.5 : .8)); else q.v = max(0, q.v - dt);
      const hot = dew.on && i === w, r = q.drop ? .13 : (.155 + (hot ? .055 + .035 * sin(T * 6) : 0)) * q.v, d = q.drop; put(dew.b, i, q.x + (d ? 0 : wob * 1.4), d ? mix(q.y + .12, -.05, d * d) : q.y + .04 + r * .86, q.z + (d ? min(1, d * 2) * .62 : k * .4), r); const f = clamp(dew.bloom * 9 - i, 0, 1); put(dew.f, i, X + (dew.tall ? (i % 2 ? -2.15 : -5.5) + sin(a) * .2 : LEAF[i][0] + .55 + (i > 3 ? .1 : 0)), .07, Z + (dew.tall ? TALL[i][1] + .5 : LEAF[i][1] + (i > 3 ? .5 : .78)), ease(f) * 1.25, 0, a, 0); if (hot && Math.random() < dt * 7) burst(q.x + rnd(-.3, .3), q.y + .4, q.z, 1, 'star', ['#ffffff', BEAD[i]], 1, .1);
    }); dew.m.instanceMatrix.needsUpdate = dew.b.instanceMatrix.needsUpdate = dew.f.instanceMatrix.needsUpdate = true;
    if (!dew.on) return; if (!open && !dew.win || hypot(input.x, input.y) > .3 || !on && !dew.win) return dewQuit(); if (dew.win) { dew.win += dt; if (dew.win > 2.4) { dewQuit(); award('dew'); } } else if ((dew.idle += dt) > 9) { dew.idle = 0; hint(tr('가장 크게 반짝이는 이슬을 눌러요!'), 3); }
  }

  /* ---------- 노을: 가로등 켜기 ---------- */
  const LIT = new Set(), lamp = { n: 0, left: 0, m: null, L: [], t: 0, on: 0, next: 0 };
  function lampReset() { LIT.clear(); lampOn(); }
  function lampOn() { lamp.on = 1; lamp.n = 0; c.lamps.forEach((q, i) => { q.off = LIT.has(i) ? 0 : 1; }); lamp.n = LIT.size; count(); }
  function count(hop) { if (!pill) return; pill.lastChild.textContent = `${lamp.n}/${c.lamps.length}`; if (hop) { pill.classList.remove('hop'); void pill.offsetWidth; pill.classList.add('hop'); } }
  function lampStep(dt, open) {
    const hide = !(lamp.on && now === 'dusk' && open && !c.busy() && !flying() && !c.title()); if (pill.hidden !== hide) pill.hidden = hide; if (lamp.on && now === 'dusk' && open && !flying()) for (const q of c.lamps) if (q.off && near(q.x, q.z) < 2.9) {
      q.off = 0; LIT.add(c.lamps.indexOf(q)); const i = lamp.n++; sfx.note(TUNE[i % 16], .55); burst(q.x, 2.6, q.z, 12, 'star', ['#ffe27a', '#fff6c9', '#ffb85a'], 2.8, .15); hero.cheer = max(hero.cheer || 0, .4); count(1); if (i === 0) hint(tr('불이 켜졌어요! 마을의 가로등을 모두 켜 볼까요?'), 4); if (lamp.n === 8) hint(tr('벌써 절반이나 켰어요!'), 2.6);
      if (lamp.n >= c.lamps.length) { lamp.on = 0; setTimeout(() => live && party(), 700); } break; }
    if (!lamp.t) return; lamp.t += dt; const m = lamp.m; lamp.L.forEach((q, i) => { const a = max(0, lamp.t - q.d), y = q.y + a * q.v, s = min(1, a * 1.4) * (1 - clamp((y - 24) / 12, 0, 1)); put(m, i, q.x + sin(T * .5 + q.p) * .5 + a * .22, y, q.z + cos(T * .4 + q.p) * .4 - a * .1, s * q.s, sin(T * .9 + q.p) * .07, q.p, cos(T * .8 + q.p) * .07); }); m.instanceMatrix.needsUpdate = true; if (lamp.t > 40) { lamp.t = 0; m.visible = false; }
  }
  /* 마지막 등이 켜지면 종이 등불이 하늘로 떠오른다 */
  function party() {
    play('lamp', 7); const A = show.a + PI;
    lamp.m ??= inst('air_lantern', lanternGeo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }), 46); lamp.m.visible = true; lamp.t = .001; lamp.L = Array.from({ length: 46 }, (_, i) => { const r = i < 16 ? rnd(4, 10) : rnd(9, 26), a = i < 16 ? A + rnd(-1, 1) : rnd(TAU); return { x: hero.x + sin(a) * r, z: hero.z + cos(a) * r - 1, y: rnd(.2, 1), d: rnd(0, i < 16 ? 2.4 : 7), v: rnd(.95, 1.6), p: rnd(TAU), s: rnd(.8, 1.25) }; }); sfx.cheer(); hint(tr('마을이 환해졌어요! 등불 축제가 시작돼요!'), 4.4);
    [72, 76, 79, 84].forEach((n, i) => setTimeout(() => sfx.soft(n, .6), 300 + i * 190));
  }
  /* ---------- 잠깐 하늘을 올려다보는 장면 ---------- */
  /* 나무에 가리지 않는 쪽에서 올려다본다 */
  function play(k, len, o = {}) { c.stopWalk(); hero.sp = 0; const a = c.sight(hero.x, hero.z, dew.tall ? 12.6 : 9, 1.5); show = { k, len, t: 0, x: hero.x, z: hero.z, a, ...o }; if (o.a === undefined) hero.a = a + PI; }
  function showEnd() { const q = show; show = null; if (q.k === 'fall') return land(); if (q.k === 'lamp' || q.k === 'glow') { if (q.k === 'glow') glowOff(); award(q.k); } }

  /* ---------- 밤: 가만히 서 있으면 다가오는 반딧불이 ---------- */
  const glow = { p: null, L: [], S: [], n: 0, still: 0, on: 0, say: 0, near: 0, wait: 0 };
  function glowReset() { const D = day().d, P = [['lake', 7.6, 7.2], ['camp', .6, 2.4], ['picnic', 1, 4.8], ['farm', -7.4, -2.4], ['plaza', 0, 1.6]]; glow.S = [0, 1, 2].map(i => { const [k, u, v] = P[(D + i * 2) % 5]; return { x: c.at[k][0] + u, z: c.at[k][1] + v, calm: 0, fear: 0 }; }); glow.L = Array.from({ length: 21 }, (_, i) => { const s = glow.S[i / 7 | 0]; return { s, x: s.x, y: 1, z: s.z, p: i * 2.4, got: 0, r: .5 + (i % 7) * .13, b: 0 }; }); glow.n = 0; glow.d = D; glow.on = 1; glow.p.o.visible = true; }
  function glowOff() { glow.on = 0; if (glow.p) glow.p.o.visible = false; }
  function glowStep(dt, open) {
    const on = glow.on && now === 'night' && !air.close; if (!on) { if (glow.p.o.visible) glow.p.o.visible = false; return; } glow.p.o.visible = true; glow.p.o.material.depthTest = show?.k !== 'glow'; const quiet = hero.sp < 1.2 && !flying(), draw = show?.k === 'glow'; glow.still = quiet ? glow.still + dt : 0; let close = 9;
    for (const s of glow.S) { if (s.end) continue; const d = near(s.x, s.z); close = min(close, d); if (d < 5 && !quiet && hero.sp > 2.5) { if (s.fear < .2) sfx.squeak?.(); s.fear = min(1, s.fear + dt * 3); s.calm = 0; } else s.fear = max(0, s.fear - dt * .55); if (d < 5.4 && quiet && glow.still > .7 && s.fear < .5 && open) s.calm += dt; }
    if (close < 5 && open && !show && T > glow.say) { glow.say = T + 9; if (glow.still < .3) hint(tr('쉿! 가만히 서 있으면 반딧불이가 다가와요.'), 3); }
    glow.L.forEach((q, i) => {
      const s = q.s; if (!q.got && s.calm > .4 + (i % 7) * .32) { q.got = .001; glow.n++; sfx.soft(SCALE[(glow.n - 1) % 7] + 12, .35); burst(q.x, q.y, q.z, 3, 'star', ['#f0ff9a', '#ffffff'], 1.4, .1); if (i % 7 === 6) { s.end = 1; if (glow.n < 21) { hint(tr('일곱 마리가 놀러 왔어요! 저 빛나는 곳에도 가 볼까요? {0}/{1}', glow.n / 7, 3), 4); hero.cheer = 1; sfx.friend(5); } } }
      let x, y, z, sp = 2.2; if (draw) { const k = clamp(show.t * .9 - .1 - i * .035, 0, 1), [a0, b0] = DRAW[show.pic](i), f = show.tall ? .74 : 1, a = a0 * f, b = b0 * f + (show.tall ? .7 : 0); x = show.x + a * cos(show.a) - 4.4 * sin(show.a); y = 4.9 + b; z = show.z - a * sin(show.a) - 4.4 * cos(show.a); sp = 1.5 + k * 4; if (show.t > 6) { y += (show.t - 6) * 3 + sin(q.p) * .8; x += sin(q.p) * (show.t - 6) * 2 * cos(show.a); } } else if (q.got) { q.got += dt; const a = T * (1.1 + (i % 3) * .22) + q.p, r = .85 + (i % 5) * .13; x = hero.x + sin(a) * r; z = hero.z + cos(a) * r; y = (c.riding()?.at ? c.riding().at.y - .9 : hero.y || 0) + .7 + (i % 7) * .24 + sin(T * 1.7 + q.p) * .14; sp = 6; } else { const f = s.fear * 3.4, a = T * (.35 + (i % 3) * .1) + q.p; x = s.x + sin(a) * (q.r + f) + sin(T * .9 + q.p) * .25; z = s.z + cos(a * 1.1) * (q.r + f); y = 1.1 + f * .7 + sin(T * .8 + q.p * 2) * .5; }
      const k = 1 - Math.exp(-dt * sp); q.x += (x - q.x) * k; q.y += (y - q.y) * k; q.z += (z - q.z) * k; const v = draw ? .95 + .05 * sin(T * 5 + q.p) : q.got ? .7 + .3 * sin(T * 2.6 + q.p) : (.45 + .55 * max(0, sin(T * 1.5 + q.p))) * (1 - s.fear * .75); glow.p.set(i, q.x, q.y, q.z, v);
    }); glow.p.up(); if (glow.n >= 21 && !show && !glow.wait) glow.wait = T + 1.3; if (glow.wait && T > glow.wait && open && !c.busy() && !flying()) { glow.wait = 0; hint(tr('반딧불이가 고마워서 하늘에 그림을 그려요!'), 2.8); sfx.twinkle(); play('glow', 7.6, { pic: (day().d + (day().book.glow || 0)) % 3 }); }
  }

  /* ---------- 밤: 길 잃은 아기 별 ---------- */
  const baby = { m: null, st: 'off', t: 0, x: 0, y: 0, z: 0, wait: 0, ray: null, g: null, from: new THREE.Vector3(), to: new THREE.Vector3(), dir: new THREE.Vector3(), said: 0, pay: 0 };
  function babyStart() {
    baby.m = new THREE.Mesh(c.G3('air_star', starGeo), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false })); baby.m.userData.sky = 1; baby.m.visible = false; c.add(baby.m); baby.g = sparks(26, '#ffc85a', 1.5); baby.L = Array.from({ length: 25 }, () => [0, 0, 0, 0]); baby.n = 0; baby.e = 0;
    const g = new THREE.CylinderGeometry(.55, 1.15, 26, 20, 1, true).translate(0, 13, 0); baby.ray = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 } }, vertexShader: 'varying vec2 vU;varying float vF;void main(){vU=uv;vec4 v=modelViewMatrix*vec4(position,1.);vF=abs(dot(normalize(normalMatrix*normal),normalize(v.xyz)));gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform float uK;varying vec2 vU;varying float vF;void main(){gl_FragColor=vec4(vec3(1.,.82,.42)*(vF*vF*.42*(1.-vU.y)*smoothstep(0.,.03,vU.y))*uK,1.);\n#include <colorspace_fragment>\n}' })); baby.ray.userData.sky = 1; baby.ray.userData.own = 1; baby.ray.visible = false; baby.ray.renderOrder = 8; c.add(baby.ray);
  }
  function babyReset() { baby.st = 'soon'; baby.wait = 0; baby.m.visible = baby.g.o.visible = baby.ray.visible = false; }
  function fall() {
    const P = ['picnic', 'camp', 'farm', 'lake', 'fest', 'plaza', 'homes'].map(k => c.at[k]).filter(q => { const d = near(q[0], q[1]); return d > 13 && d < 46; }), q = P.length ? P[(day().d + (day().book.star || 0)) % P.length] : [hero.x, hero.z - 16]; let at = null; for (let i = 0; i < 160 && !at; i++) { const a = i * 2.4, r = 2.5 + i * .09, x = q[0] + sin(a) * r, z = q[1] + cos(a) * r; if (c.open(x, z) && c.yardFree(x, z) && c.road(x, z) > .3 && z > q[1] - 1) at = [x, z]; } at ??= [0, 9]; baby.x = at[0]; baby.z = at[1]; baby.st = 'fall'; baby.t = 0;
    const a = atan2(at[0] - hero.x, at[1] - hero.z); baby.to.set(at[0], .55, at[1]); baby.from.set(at[0] + sin(a) * 26 + cos(a) * 16, 34, at[1] + cos(a) * 26 - sin(a) * 16); baby.m.visible = baby.g.o.visible = true; hero.a = a; sfx.twinkle(); play('fall', 3.7, { a });
  }
  function land() { baby.st = 'wait'; baby.t = 0; baby.y = .5; baby.ray.visible = true; hint(tr('별똥별이 떨어졌어요! 빛기둥이 있는 곳으로 가 봐요.'), 5); }
  function hug() { if (baby.st !== 'wait') return; baby.st = 'carry'; baby.t = 0; hero.cheer = 1.2; sfx.friend(7); burst(baby.x, 1.2, baby.z, 14, 'heart', ['#ffd24a', '#ff9fb8', '#ffffff'], 3, .16); hint(tr('아기 별이 집에 가고 싶대요. 관람차를 타고 가장 높은 곳에서 보내 줘요!'), 5.4); }
  const SAY = ['훌쩍… 반짝이다가 미끄러졌어요.', '하늘 집에 가고 싶어요.', '높은 곳에 가면 날 수 있어요!', '나를 톡 누르면 관람차로 갈게요!'];
  function babyStep(dt, open) {
    const b = baby; b.t += dt; if (b.st === 'off') return; const ride = c.riding();
    if (b.st === 'soon') { if (now !== 'night' || !open || show || c.busy() || flying() || c.title() || c.touring()) { b.wait = min(b.wait, 6); return; } b.wait += dt * (hero.sp < 1 ? 1.4 : .6); if (b.wait > (glow.on && glow.n < 21 && !b.ask ? 26 : 5)) fall(); return; }
    let x = b.x, y = b.y, z = b.z, s = .85, spin = 0, trail = 0; if (b.st === 'fall') { const k = clamp((b.t - .7) / 1.9, 0, 1); V.lerpVectors(b.from, b.to, k * k * .35 + k * .65); x = V.x; y = V.y; z = V.z; s = mix(1.7, .85, k); spin = b.t * 7; if (k > 0 && k < 1) trail = 1; if (k === 1 && !b.hit) { b.hit = 1; sfx.boing(); burst(x, .6, z, 22, 'star', ['#fff3b8', '#ffd24a'], 5, .2); } }
    else if (b.st === 'wait') { y = .62 + abs(sin(T * 2.4)) * .1; spin = atan2(hero.x - x, hero.z - z); b.ray.position.set(x, 0, z); b.ray.material.uniforms.uK.value = min(1, b.t) * (.85 + .15 * sin(T * 2)) * clamp((near(x, z) - 2) / 5, .15, 1); if (near(x, z) < 9 && Math.random() < dt * .8) sfx.squeak?.(); }
    else if (b.st === 'carry') { const W = c.wheelAt(), far = near(...W); b.ray.visible = !ride && far > 3; b.ray.position.set(W[0], 0, W[1]); b.ray.material.uniforms.uK.value = (.8 + .15 * sin(T * 2)) * clamp((far - 3) / 6, 0, 1); const lap = ride?.k === 'wheel' && ride.shut, u = 1 - Math.exp(-dt * (lap ? 12 : 7)), a = hero.a + PI / 2, m = ride?.at; x = lap ? m.x + .05 : hero.x + sin(a) * .85; z = lap ? m.z + .95 : hero.z + cos(a) * .85; y = lap ? m.y - .12 + abs(sin(T * 3)) * .08 : (hero.y || 0) + 1.55 + sin(T * 2.6) * .1; b.x += (x - b.x) * u; b.y += (y - b.y) * u; b.z += (z - b.z) * u; x = b.x; y = b.y; z = b.z; s = .8; spin = lap ? (ride.p > .4 ? PI : 0) : hero.a + sin(T * 1.4) * .3; if (Math.random() < dt * 4) burst(x, y, z, 1, 'star', ['#fff3b8', '#ffd24a'], .8, .1); if (lap && ride.p > .47) { b.st = 'home'; b.t = 0; b.ray.visible = false; b.from.set(x, y, z); c.cam.getWorldDirection(V); V.y = 0; V.normalize(); b.dir.copy(V); b.to.copy(c.cam.position).addScaledVector(V, 64).add(O.position.set(-V.z * 5, 12.5, V.x * 5)); sfx.whee(.7); sfx.twinkle(); hint(tr('고마워요! 이제 매일 밤 반짝일게요!'), 5); } }
    else if (b.st === 'home') { const k = clamp(b.t / 4.2, 0, 1), e = k * k * (3 - 2 * k); V.lerpVectors(b.from, b.to, e); x = V.x + sin(k * 9) * (1 - k) * 1.6; y = V.y + sin(k * PI) * 3; z = V.z; s = mix(.8, 1.7, k); spin = T * 5; trail = k < 1 ? 1 : 0; air.shine = k > .9 ? 1 : 0; if (k === 1 && !b.pay) { b.pay = 1; sfx.bloom(); burst(x, y, z, 26, 'star', ['#ffffff', '#fff3b8', '#ffd24a'], 9, .5); } if (k === 1) { s = 1.1 + sin(T * 5) * .3; if (!ride) { b.st = 'off'; b.pay = 0; b.m.visible = b.g.o.visible = false; air.shine = 0; award('star'); return; } } }
    b.m.position.set(x, y, z); b.m.scale.setScalar(s); b.m.rotation.set(0, spin, b.st === 'fall' ? b.t * 5 : sin(T * 3) * .08); b.g.set(0, x, y + .05, z, .7 + .3 * sin(T * 3));
    /* 날아온 길에 남는 빛 꼬리 */
    if (trail && T > b.e) { b.e = T + .055; b.L[b.n = (b.n + 1) % 25] = [x + rnd(-.25, .25), y + rnd(-.2, .2), z + rnd(-.2, .2), 1]; } b.L.forEach((q, i) => { q[3] = max(0, q[3] - dt * .75); b.g.set(i + 1, q[0], q[1] - (1 - q[3]) * .5, q[2], q[3] ? q[3] * (.55 + .2 * sin(T * 11 + i * 2)) : 0); }); b.g.up();
    const talk = open && !show && (b.st === 'wait' && near(b.x, b.z) < 8 || b.st === 'carry' && !ride && b.t % 9 < 4 && b.t > 3); if (talk) { const i = b.st === 'wait' ? floor(b.t / 4) % 2 : 2 + floor(b.t / 9) % 2; if (tag.dataset.i !== '' + i) { tag.dataset.i = i; tag.textContent = tr(SAY[i]); } } c.putTag(tag, x, y + 1.25, z, talk); if (!tag.hidden) c.keepIn(tag, x, z, y - 1);
  }
  const redo = { dew: () => { dew.bloom = 0; }, lamp: lampReset, glow: glowReset, star: () => { if (baby.st === 'off' || baby.st === 'soon') { babyReset(); baby.ask = 1; baby.wait = -4; } else { hint(tr(baby.st === 'wait' ? '별똥별이 떨어졌어요! 빛기둥이 있는 곳으로 가 봐요.' : '아기 별이 집에 가고 싶대요. 관람차를 타고 가장 높은 곳에서 보내 줘요!'), 5); return true; } } };

  /* ---------- 때가 바뀌면 ---------- */
  function time(k) {
    if (!live || k === now) return; now = k; if (k !== 'dusk') { lamp.on = 0; for (const q of c.lamps) q.off = 0; } else if (!done('lamp') && !lamp.on) lampOn(); if (k !== 'night') { if (glow.on && !show) glowOff(); if (baby.st === 'soon') baby.st = 'off'; } else { if (!done('glow') && !glow.on) glow.n > 0 && glow.n < 21 && glow.d === day().d ? (glow.on = 1) : glowReset(); if (!done('star') && baby.st === 'off') babyReset(); } if (k !== 'morn' && dew.on) dewQuit(); quietT = max(quietT, 2.6);
  }
  function start() {
    W.start(); live = true; now = ''; show = null; told = ''; quietT = 4; glow.p = sparks(21, '#b4f23c', .3, false); glowOff(); dewStart(); babyStart(); baby.st = 'off'; lamp.m = null; lamp.t = 0; lamp.on = 0; tag = c.bubble(''); tag.classList.add('talk'); pill = document.createElement('button'); pill.id = 'bLamp'; pill.className = 'pill'; pill.hidden = true; pill.setAttribute('aria-label', tr('노을 가로등')); pill.innerHTML = `${icon('lamp')}<span></span>`; document.body.append(pill);
    pill.onclick = () => { const L = c.lamps.filter(q => q.off).sort((a, b) => near(a.x, a.z) - near(b.x, b.z)); if (L[0]) { sfx.pop(); hint(tr('가장 가까운 가로등으로 가 볼게요!'), 2.4); const q = L[0], d = hypot(q.x, q.z) || 1, k = d < c.R + 8 ? 1.4 : -1.4; c.goTo(q.x + q.x / d * k, q.z + q.z / d * k); } };
  }
  function stop() { if (!live) return; W.stop(); dewQuit(); live = false; pill?.remove(); pill = null; tag?.remove(); tag = null; show = null; baby.st = 'off'; baby.hit = 0; air.shine = 0; glow.on = 0; dew.L = []; }
  function step(dt, t, open) {
    if (!live) return; T = t; if (show) { show.t += dt; if (show.t > show.len) showEnd(); } const free = open && !c.busy() && !c.title() && !flying();
    if (quietT > 0) { if (free) quietT -= dt; } else if (free && !c.touring()) { const k = FIRST.find(k => on(k) && !done(k)); if (k && k !== 'star') tell(k); else told = ''; quietT = 1e9; }
    dewStep(dt, open); lampStep(dt, open); glowStep(dt, open); babyStep(dt, open); W.step(dt, t, open);
  }
  return {
    start, stop, step, time, sky: k => { if (!live) return; W.sky(k); quietT = max(quietT > 1e8 ? 0 : quietT, 3); }, dab: W.dab, peek: W.peek, get dabbing() { return W.dabbing; }, w: W, book, go, award, done, todo: k => KEYS.some(q => on(q, k) && !done(q)), near: () => baby.st === 'wait' && !show && near(baby.x, baby.z) < 2.6 ? { id: 'baby', label: '안아 주기', icon: 'heart', run: hug } : null, get busy() { return !!show || !!dew.on || W.busy; }, get st() { return { now, show: show?.k, dew: dew.at, lamp: lamp.n, glow: glow.n, baby: baby.st, bx: baby.x, bz: baby.z, S: glow.S, want: want() }; }, get have() { return Object.keys(day().book).length; }, get all() { return KEYS.length; }, hit: i => dewHit(dew.L[i]), shore,
    tap(e) { if (W.tap(e)) return true; if (c.riding()?.k === 'wheel' && (baby.st === 'carry' || baby.st === 'home' && baby.t < 4.4)) { if (baby.st === 'carry') hint(tr('조금만 더 올라가면 아기 별이 날아갈 수 있어요!'), 2.6); return true; }
      if (show) { if (show.t > 1.6 && show.k !== 'fall') show.t = max(show.t, show.len - .4); return true; } if (dew.on) { if (e) dewTap(e); else if (want() >= 0) dewHit(dew.L[want()]); return true; } if (/^(wait|carry)$/.test(baby.st) && !c.others() && e) { const { origin: o, direction: d } = c.ray(e), x = baby.x - o.x, y = baby.y + .1 - o.y, z = baby.z - o.z, k = x * d.x + y * d.y + z * d.z; if (hypot(x - d.x * k, y - d.y * k, z - d.z * k) < .95) { sfx.pop(); if (baby.st === 'carry') { const W = c.wheelAt(); hint(tr('관람차로 가요!'), 2.4); c.goTo(W[0], W[1], c.ride, PI); } else if (near(baby.x, baby.z) < 2.6) hug(); else c.goTo(baby.x + 1.15, baby.z + .6, hug, -PI * .6); return true; } } return false; },
    pose(m) { W.pose(m); if (show && show.k !== 'fall') { const k = min(1, show.t * 1.4) * min(1, (show.len - show.t) * 2); m.b.head.rotation.x -= .3 * k; } if (baby.st === 'carry' && !c.riding() && hero.sp < 1) m.b.armR.rotation.set(-1.2, 0, -.5); },
    view(l, e, tall) {
      if (W.view(l, e, tall)) return true;
      const f = tall ? 1.45 : 1; dew.tall = tall; if (show?.k === 'fall') { const p = baby.m.position, k = ease(clamp(show.t / .7, 0, 1)), x = sin(show.a), z = cos(show.a); e.set(show.x - x * 7.5 * f, 3.4 + f, show.z - z * 7.5 * f); l.set(mix(show.x, mix(show.x + x * 14, p.x, .75), k), mix(1.6, clamp(p.y * .42 + 1.2, 1.4, 8.5), k), mix(show.z, mix(show.z + z * 14, p.z, .75), k)); return true; }
      if (show) { const g = show.k === 'glow'; show.tall = tall; const p = sin(show.a), q = cos(show.a), d = (g ? 8.4 : 8) * f; l.set(show.x - p * 5, g ? 4.1 : 6.2, show.z - q * 5); e.set(show.x + p * d, g ? 2.7 : 2.3, show.z + q * d); return true; }
      if (dew.on) { const [X, Z] = c.at.lake; l.set(X - (tall ? 4 : 3.5), .3, Z + (tall ? 4.1 : 4.2)); e.set(X - (tall ? 4.6 : 6), tall ? 10.6 : 5.8, Z + (tall ? 14.6 : 12)); return true; }
      if (baby.st === 'home' && c.riding()?.k === 'wheel') { if (!c.lookout(l, e, tall)) return false; const k = ease(clamp(baby.t / 1.1, 0, 1)) * (1 - ease(clamp((baby.t - 5) / 1.2, 0, 1))), p = V.copy(baby.m.position).sub(e).normalize(); l.x = mix(l.x, e.x + p.x * 10, k); l.y = mix(l.y, e.y + p.y * 10 - (tall ? .9 : .5) * clamp(baby.t / 3, 0, 1), k); l.z = mix(l.z, e.z + p.z * 10, k); return true; } return false;
    },
  };
}
