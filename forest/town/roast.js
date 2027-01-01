// 밤 모닥불 마시멜로: 꼬치를 돌리며 네 면을 고루, 또는 친구가 바라는 무늬대로 굽는다. 불꽃이 커지면 들어 올리고, 불이 붙으면 후 불어 끈다
import { SCR } from '../size.js';
import * as THREE from '../vendor/three.module.min.js';
import { MAT } from '../models.js';
import { tr } from '../lang.js';
import { rnd, clamp, mix, pick, shuffle, ride as sitting } from '../quest/kit.js';
import { block } from './art.js';
import { pitGeo, benchGeo, pileGeo, leafRoof, stickGeo, mellow, flameMat, flameGeo } from './palart.js';
const { sin, cos, hypot, atan2, min, max, abs, PI, random, round, floor } = Math, TAU = PI * 2, T17 = Math.tan(17 * PI / 180), N = 8;
/* 익은 정도마다 빛깔: 하얗다, 살짝, 노릇노릇, 바삭바삭, 까맣다 */
const TONE = [[0, '#fffaf2'], [.22, '#fff0d8'], [.34, '#ffe0ae'], [.5, '#f8c878'], [.6, '#eeaa50'], [.74, '#cf7f36'], [.88, '#9a5427'], [1.02, '#4e2f24'], [1.3, '#2b2022']].map(([k, c]) => [k, new THREE.Color(c)]);
const tone = (v, o) => { let i = 0; while (i < TONE.length - 2 && v > TONE[i + 1][0]) i++; const [a, p] = TONE[i], [b, q] = TONE[i + 1]; return o.copy(p).lerp(q, clamp((v - a) / (b - a), 0, 1)); }, hex = v => '#' + tone(v, new THREE.Color()).getHexString();
const G0 = .02, G1 = .33, G2 = .58, G3 = .85, NEAR = .135;
/* 친구가 바라는 무늬: 둘레 여덟 조각의 익은 정도 */
const WISH = {
  soft: [Array(8).fill(G1), '살짝만 따뜻하게 구워 줘!'], gold: [Array(8).fill(G2), '노릇노릇하게 구워 줘!'], crisp: [Array(8).fill(G3), '겉이 바삭바삭하게 구워 줘!'],
  half: [[G0, G0, G0, G0, G3, G3, G3, G3], '한쪽은 하얗게, 한쪽은 바삭하게!'], two: [[G1, G1, G1, G1, G3, G3, G3, G3], '한쪽은 살짝, 한쪽은 바삭하게!'], spot: [[G1, G1, G1, G3, G3, G1, G1, G1], '살짝 굽고 한 줄만 바삭하게!'], stripe: [[G2, G2, G0, G0, G2, G2, G0, G0], '얼룩말처럼 줄무늬로 구워 줘!'], bee: [[G3, G3, G1, G1, G3, G3, G1, G1], '꿀벌처럼 진한 줄무늬로!'],
};
const PLAN = [['soft', 'gold', 'crisp'], ['gold', 'half', 'crisp'], ['two', 'soft', 'stripe'], ['spot', 'gold', 'bee'], null];
const YUM = [['앗, 까맣게 탔어! 그래도 속은 달콤해!', '조금 이상하지만 고마워!'], ['맛있다! 조금만 더 맞추면 딱이야!', '음, 달콤해!'], ['우아, 바로 이거야!', '세상에서 제일 맛있어!', '딱 내가 바라던 대로야!']];
const IDLE = ['타닥타닥, 불소리가 좋아.', '마시멜로 냄새가 나!', '별이 정말 많다!', '따뜻해서 졸려…', '모닥불 앞에서는 비밀 이야기를 하는 거야.', '하나만 더 먹고 잘래!'];
const M4 = new THREE.Matrix4(), V = new THREE.Vector3(), W1 = new THREE.Vector3(), Q = new THREE.Quaternion(), X1 = new THREE.Vector3(1, 0, 0), E = new THREE.Object3D(), COL = new THREE.Color();

export function makeRoast(c, P) {
  const { hero, sfx, burst, icon, jump, turn, input, hint } = c;
  let G = null, F = [0, 0], fire = null, glow = null, sparks = null, flame = { h: 1, to: 1, lean: 0, lt: 0, ev: 6, warn: 0, up: 0 }, dress = null, T = 0;
  let on = false, st = '', pid = null, t = 0, crew = [], at = 0, wishes = [], want = null, got = [], box = null, stick = null, mm = null, seg = [], roll = 0, vr = 0, h = 1.6, hv = 1.6, px = 0, py = 0, lit = 0, puffs = 0, fly = null, tip = [0, 0, 0], uiT = 0, dirty = 1, lv = 0, best = 0, told = {}, kick = 0;
  const base = () => [F[0] + 1.02, .94, F[1] + .34], TX = () => F[0] + .06;

  /* ---------- 모닥불 자리 ---------- */
  function build(g, spot) {
    G = g; F = spot; g.add(block([[pitGeo(), F[0], F[1]], [benchGeo(1.05), F[0] + 1.62, F[1] + .52, 1.32], [pileGeo(), F[0] - 2.75, F[1] + 1.2, .35]], .1));
    dress = block([[leafRoof(), F[0], F[1] - .1, .12, 1.18]], .1); dress.visible = false; g.add(dress);
    /* 불꽃 셋을 겹쳐 한 덩어리로 보이게 한다 */
    const geo = flameGeo(); fire = [[0, 0, 1.25, 1.25], [-.2, .1, .8, .82], [.24, .06, .72, .7]].map(([x, z, w, k], i) => { const m = new THREE.Mesh(geo, flameMat()); m.position.set(F[0] + x, .1, F[1] + z); m.scale.setScalar(w); m.material.uniforms.uS.value = i * 7.3; m.material.uniforms.uH.value = k; m.userData.k = k; m.frustumCulled = false; m.renderOrder = 5 + i * .1; m.userData.sky = 1; m.userData.own = true; g.add(m); return m; });
    glow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: .3 } }, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k;varying vec2 v;void main(){float d=length(v);if(d>1.)discard;float a=(1.-d);gl_FragColor=vec4(vec3(1.,.27,.05)*a*a*k,1.);\n#include <colorspace_fragment>\n}' })); glow.rotation.x = -PI / 2; glow.position.set(F[0], .05, F[1]); glow.scale.setScalar(3.2); glow.userData.sky = 1; glow.userData.own = true; glow.renderOrder = 1; g.add(glow);
    sparks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.032, 0), new THREE.MeshBasicMaterial({ color: '#ffb84a', toneMapped: false, fog: false }), 26); sparks.userData.own = true; sparks.userData.sky = 1; sparks.frustumCulled = false; sparks.L = Array.from({ length: 26 }, () => ({ t: rnd(0, 2), x: 0, z: 0, v: 1, w: 0 })); g.add(sparks);
    flame = { h: 1, to: 1, lean: 0, lt: 0, ev: 6, warn: 0, up: 0 }; for (const s of [{ x: F[0], z: F[1], r: .95 }, { x: F[0] + 1.62, z: F[1] + .52, r: .5 }, { x: F[0] - 2.75, z: F[1] + 1.2, r: .6 }]) P.solid(s);
  }
  /* 친구들이 앉는 자리: 왼쪽, 뒤의 왼쪽, 뒤의 오른쪽, 오른쪽 */
  const seats = () => [[-1.62, .18], [-.98, -1.5], [.92, -1.58], [2.35, -.85]].map(([x, z]) => ({ x: F[0] + x, z: F[1] + z, a: atan2(-x, -z + .8) }));
  function burn(dt) {
    const f = flame; f.h += (f.to * (1 + .07 * sin(T * 3.1) + .05 * sin(T * 7.7)) - f.h) * min(1, dt * 5); f.lean += (f.lt - f.lean) * min(1, dt * 3);
    fire.forEach((m, i) => { const u = m.material.uniforms; u.uT.value = T; u.uH.value = m.userData.k * (i ? .75 + .25 * f.h : f.h); u.uL.value = f.lean + .08 * sin(T * 1.7 + i); }); glow.material.uniforms.k.value = (.2 + .035 * sin(T * 9) + .03 * sin(T * 13.3)) * (.7 + .3 * f.h);
    sparks.L.forEach((q, i) => { q.t += dt * q.v; if (q.t > 1) { q.t = 0; q.v = rnd(.45, .9) * (.6 + .5 * f.h); q.x = rnd(-.3, .3); q.z = rnd(-.2, .2); q.w = rnd(0, 6); } const k = 1 - q.t; E.position.set(F[0] + q.x + sin(q.w + q.t * 7) * .16 + f.lean * q.t, .5 + q.t * 2.5 * (.7 + .3 * f.h), F[1] + q.z); E.rotation.set(q.t * 5, q.w, 0); E.scale.setScalar(max(.001, k * min(1, q.t * 8))); E.updateMatrix(); sparks.setMatrixAt(i, E.matrix); }); sparks.instanceMatrix.needsUpdate = true;
  }
  /* 놀지 않을 때: 불을 쬐며 흔들흔들, 가끔 폴짝 */
  function idle(a, i, dt) { const s = P.seats[i]; a.moving = false; turn(a, s.a, dt * 4); a.roll = sin(T * 1.5 + i * .9) * .05; a.sy = 1 + .012 * sin(T * 3 + i); if (!a.hop && random() < dt * .05) jump(a); }

  /* ---------- 놀이 ---------- */
  function begin(L) {
    on = true; crew = L; lv = min(PLAN.length - 1, floor((P.my().n.roast || 0) / 1)); const W = PLAN[lv] || shuffle(['half', 'two', 'spot', 'stripe', 'bee', 'gold']).slice(0, 3); wishes = W.map((k, i) => ({ k, a: crew[i % crew.length], L: WISH[k][0], s: WISH[k][1] })); at = -1; got = []; best = 0; told = {};
    stick = new THREE.Mesh(stickGeo(), MAT.soft); stick.castShadow = true; stick.userData.geo = 1; G.add(stick); hero.x = F[0] + 1.62; hero.z = F[1] + .52; hero.a = -1.25; roll = 0; vr = 0; h = hv = 1.72;
    box = P.ui('rst', `<div class="rwish"><img alt=""><div class="rring">${ring()}</div><p></p></div><button class="btn sun rdone" data-r="ok">${tr('다 구웠어!')}</button><button class="btn rblow" data-r="blow" hidden>${tr('후 불기!')}</button>`); box.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; b.dataset.r === 'ok' ? serve() : blow(); }); next();
  }
  /* 바라는 무늬(바깥)와 지금 내 마시멜로(안쪽)를 견주어 보는 동그라미. 아래쪽이 불에 닿는 쪽이다 */
  function ring() { const arc = (i, r0, r1) => { const a = (i - .5) / N * TAU + .03, b = (i + .5) / N * TAU - .03, p = (q, r) => (50 + sin(q) * r).toFixed(1) + ' ' + (50 + cos(q) * r).toFixed(1); return `M${p(a, r1)}A${r1} ${r1} 0 0 0 ${p(b, r1)}L${p(b, r0)}A${r0} ${r0} 0 0 1 ${p(a, r0)}z`; }, L = [...Array(N).keys()]; return `<svg viewBox="0 0 100 112"><circle cx="50" cy="50" r="49" fill="#fff"/><g class="rot"><g class="wt">${L.map(i => `<path d="${arc(i, 35, 47)}" stroke="#e9d3c4" stroke-width=".6"/>`).join('')}</g><g class="now">${L.map(i => `<path d="${arc(i, 7, 32)}" stroke="#e9d3c4" stroke-width=".6"/>`).join('')}</g></g><path class="fl" d="M50 90c7 8 11 10 9 16-1 5-5 6-9 6s-8-1-9-6c-1-4 3-5 4-9 3 2 5-2 5-7z" fill="#ff8a3a"/></svg>`; }
  function fresh() { if (mm) { G.remove(mm); mm.geometry.dispose(); } mm = new THREE.Mesh(mellow(), new THREE.MeshLambertMaterial({ vertexColors: true })); mm.castShadow = true; mm.userData.own = true; mm.scale.setScalar(.001); G.add(mm); seg = Array(N).fill(0); lit = 0; dirty = 1; kick = 0; }
  function next() {
    at++; if (at >= wishes.length) return finale(); want = wishes[at]; st = 'ask'; t = 0; fly = null; fresh(); h = hv = 1.72; roll = vr = 0; flame.to = 1; flame.lt = 0; flame.ev = at || lv ? 4.5 : 7; box.querySelector('.rwish img').src = c.thumb('a', want.a.kind, !!want.a.crown); box.querySelector('.rwish p').textContent = tr(want.s); [...box.querySelectorAll('.wt path')].forEach((p, i) => p.setAttribute('fill', hex(want.L[i]))); box.classList.remove('in'); void box.offsetWidth; box.classList.add('in'); jump(want.a); sfx.friend(at * 2 + 1); /* 가로 화면에서는 부탁 쪽지가 말풍선 자리에 있으니 쪽지만 보인다 */ if (innerHeight > innerWidth) P.say(want.a, tr(want.s), 3.4);
    if (!at) P.note(tr('위아래로 밀면 높이가 바뀌고, 옆으로 밀면 빙글 돌아요!'));
  }
  const shift = () => { let b = 0, bv = 1e9; for (let s = 0; s < N; s++) { let v = 0; for (let i = 0; i < N; i++) v += abs(seg[i] - want.L[(i + s) % N]); if (v < bv - .02) { bv = v; b = s; } } return b; }, score = () => { const s = shift(); return seg.filter((v, i) => abs(v - want.L[(i + s) % N]) <= NEAR).length; };
  /* 여덟 조각이 차례로 불 쪽을 지나간다. 조각 k 는 roll 이 -k/8 바퀴일 때 아래를 본다 */
  const down = i => { const a = (i / N) * TAU + roll - flame.lean * 1.3; return max(0, cos(a)); };
  function cook(dt) {
    const top = .42 + .98 * flame.h, u = clamp((top + .62 - h) / .95, 0, 1.25), rate = u ** 1.7 * .4 * (1 + flame.up * .9); let hot = 0;
    for (let i = 0; i < N; i++) { const v = down(i) ** 1.4 * rate + (lit > 0 ? .34 : 0); seg[i] = min(1.35, seg[i] + v * dt); hot = max(hot, seg[i]); } if (rate > .02 || lit > 0) dirty = 1;
    if (!lit && hot > 1.04) { lit = 1; puffs = 0; sfx.puff(); sfx.no(); box.querySelector('.rblow').hidden = false; box.querySelector('.rdone').hidden = true; P.note(tr('불이 붙었어! 어서 후 불어!'), 'hot'); }
    if (lit) { if (random() < dt * 14) burst(tip[0], tip[1] + .2, tip[2], 1, 'drop', ['#ff8a3a', '#ffc24a', '#ff5a3a'], 1.4, .14); lit += dt; if (lit > 7) blow(9); }
    return u;
  }
  function blow(n = 1) { if (!lit) return; puffs += n; sfx.puff(); burst(hero.x - .5, 1.15, hero.z - .1, 5, 'puff', ['#ffffff', '#eef4ff'], 2.4, .16); if (puffs >= 3) { lit = 0; box.querySelector('.rblow').hidden = true; box.querySelector('.rdone').hidden = false; P.note(''); burst(tip[0], tip[1] + .2, tip[2], 7, 'puff', ['#cfc6cc', '#e6e0e4'], 1.8, .2); hero.cheer = .5; } }
  function events(dt) {
    const f = flame; if (f.gust > 0 && (f.gust -= dt) <= 0) f.lt = 0; f.up = max(0, f.up - dt); if (f.warn > 0) { f.warn -= dt; if (random() < dt * 20) burst(F[0] + rnd(-.3, .3), .7, F[1], 1, 'star', ['#ffd24a', '#ff9a3a'], 3.4, .09); if (f.warn <= 0) { f.to = 1.72; f.up = 1.8; sfx.rush(); } } else if (f.up <= 0 && f.to > 1.2) f.to = 1;
    if ((f.ev -= dt) > 0) return; f.ev = rnd(5.5, 8.5) - min(2, lv * .5); if (lv && random() < .42) { f.lt = pick([-1, 1]) * rnd(.45, .7); f.gust = 2.6; sfx.wind?.(); sfx.rustle(); if (!told.wind) { told.wind = 1; P.note(tr('바람이 불어요! 불꽃이 옆으로 누워요.'), '', 3); } } else { f.warn = .75; sfx.knock(2); sfx.knock(4); if (!told.up) { told.up = 1; P.note(tr('타닥! 불꽃이 커져요. 얼른 들어 올려요!'), 'hot', 3); } }
  }
  function paint() {
    const A = mm.geometry.attributes.color, n = mm.geometry.N, r = mm.geometry.n; for (let j = 0; j <= n; j++) { const k = j / n * N, a = floor(k) % N, b = (a + 1) % N, u = k - floor(k), v = mix(seg[a], seg[b], u * u * (3 - 2 * u)); for (let i = 0; i < r; i++) { const e = i / (r - 1), rim = clamp((abs(e - .5) * 2 - .55) / .45, 0, 1), w = v * (1 - .55 * rim * rim) + (v > .1 ? .05 * sin(j * 1.9 + i * 2.7) * min(1, v * 2) : 0); tone(max(0, w), COL); A.setXYZ(i * (n + 1) + j, COL.r, COL.g, COL.b); } } A.needsUpdate = true;
  }
  function panel(dt, u) {
    if ((uiT -= dt) > 0) return; uiT = .08; const s = shift(), q = box.querySelectorAll('.now path'), w = box.querySelectorAll('.wt path'); seg.forEach((v, i) => { q[i].setAttribute('fill', hex(v)); w[i].setAttribute('fill', hex(want.L[(i + s) % N])); w[i].setAttribute('class', abs(v - want.L[(i + s) % N]) <= NEAR ? 'ok' : ''); }); box.querySelector('.rot').setAttribute('transform', `rotate(${(-roll * 180 / PI).toFixed(1)} 50 50)`); box.querySelector('.fl').style.opacity = (.25 + .75 * min(1, u)).toFixed(2); const n = score(); if (n > best) { best = n; if (n === N && st === 'cook') { sfx.twinkle(); box.querySelector('.rdone').classList.add('hop'); } } if (n < N) box.querySelector('.rdone').classList.remove('hop'); if (n < best) best = n;
  }
  function serve() {
    if (st !== 'cook' || lit) return; const n = score(), dark = seg.filter(v => v > 1).length; st = 'serve'; t = 0; P.note(''); const n3 = dark > 1 ? 1 : n >= N ? 3 : n >= 5 ? 2 : 1; got.push(n3); want.n3 = n3; want.dark = dark; fly = { x: tip[0], y: tip[1], z: tip[2] }; sfx.throw(); hero.throwT = .4;
  }
  function finale() { st = 'end'; t = 0; box.querySelector('.rwish').hidden = true; box.querySelector('.rdone').hidden = true; if (mm) mm.visible = false; hero.cheer = 9; for (const a of crew) { jump(a); a.joy = 1; } sfx.cheer(); burst(F[0], 2.2, F[1], 26, 'star', ['#ffd24a', '#ff9a3a', '#ff6f91', '#fff0c8'], 5, .2); }
  function step(dt) {
    t += dt; hero.x = F[0] + 1.62; hero.z = F[1] + .52; hero.a = -1.25; let u = 0;
    for (const a of crew) { const i = crew.indexOf(a), s = P.seats[i]; a.moving = false; if (st === 'serve' && a === want.a) turn(a, atan2(TX() - a.x, F[1] + .3 - a.z), dt * 6); else turn(a, s.a, dt * 5); a.roll = sin(T * (a.joy ? 6 : 1.8) + i) * (a.joy ? .1 : .045); if (a.joy && !a.hop && random() < dt * 1.6) jump(a); }
    if (st === 'ask' || st === 'cook') {
      if (st === 'ask' && t > .7) st = 'cook'; if (st === 'cook') { vr += clamp(input.x, -1, 1) * dt * 9; hv = clamp(hv + clamp(input.y, -1, 1) * dt * -1.1, .82, 1.78); } roll += vr * dt; vr *= Math.exp(-3.2 * dt); h += (hv - h) * min(1, dt * 9); if (st === 'cook') { events(dt); u = cook(dt); }
    } else if (st === 'serve') {
      const a = want.a, k = min(1, t / .75), e = k * k * (3 - 2 * k), mx = a.x + sin(a.a) * .52, mz = a.z + cos(a.a) * .52; if (t < .75) mm.position.set(mix(fly.x, mx, e), mix(fly.y, .98, e) + sin(k * PI) * .9, mix(fly.z, mz, e)); else { const n = floor((t - .75) / .3); if (n !== want.b) { want.b = n; if (n < 3) { sfx.munch(); a.sq = 1; burst(mx, .95, mz, 3, 'puff', ['#fffaf2', '#f2c47a'], 1.3, .07); } if (n === 3) { mm.visible = false; const g = want.n3; P.say(a, tr(pick(YUM[want.dark > 1 ? 0 : g - 1])), 2.2); g > 1 ? sfx.friend(g * 3) : sfx.bubble(); burst(a.x, 1.6, a.z, g * 5, 'heart', ['#ff6f91', '#ffb3c6', '#ffd24a'], 3, .18); jump(a); if (g > 2) { hero.cheer = 1.2; P.pop(a, 3); } } } mm.scale.setScalar(max(.001, 1.2 * (1 - max(0, n) / 3))); }
      if (t > 3.3) next();
    } else if (st === 'end' && t > 2.6 && on) { const sum = got.reduce((a, b) => a + b, 0); on = false; hero.cheer = 0; P.done({ n3: sum >= 8 ? 3 : sum >= 6 ? 2 : 1, gain: Object.fromEntries(wishes.map(w => [w.a.kind, w.n3])), title: sum >= 8 ? tr('마시멜로 박사님!') : tr('달콤한 밤이었어요!'), look: [F[0], F[1]] }); return; }
    hold(dt, u); if (dirty && mm) { dirty = 0; paint(); } if (want && box && (st === 'cook' || st === 'ask')) panel(dt, u);
  }
  /* 꼬치와 마시멜로를 손끝에 맞춰 놓는다 */
  function hold(dt, u) {
    const B = base(), tx = TX(), tz = F[1] + .66, dx = tx - B[0], dy = h - B[1], dz = tz - B[2], l = hypot(dx, dy, dz); V.set(dx / l, dy / l, dz / l); Q.setFromUnitVectors(X1, V); stick.position.set(...B); stick.quaternion.copy(Q); stick.visible = st !== 'end'; stick.scale.set(l / 1.36, 1, 1); if (st === 'serve' || !mm) return; tip = [B[0] + dx * .985, B[1] + dy * .985, B[2] + dz * .985]; mm.position.set(...tip); mm.quaternion.copy(Q); mm.rotateX(roll); const g = min(1, t * 3 + (st === 'cook' ? 1 : 0)), s = 1.2 * (st === 'ask' ? g * (1 + .25 * sin(g * PI)) : 1) * (1 + .1 * max(...seg)); mm.scale.setScalar(max(.001, s)); if (u > .75 && random() < dt * 5) burst(tip[0], tip[1] + .3, tip[2], 1, 'puff', ['#ffffff'], .9, .07);
  }
  function view(l, e, tall, asp) { const w = tall ? 2.1 : 3, D = max(tall ? 9.6 : 7.3, w / (T17 * asp)), up = .27, y = tall ? 1.6 : 1.12, x = F[0] + (tall ? .24 : .1); l.set(x, y, F[1] - .35); e.set(x, y + sin(up) * D, F[1] - .35 + cos(up) * D); return true; }
  return {
    left: () => SCR.w > SCR.h ? 206 : 0, key: 'roast', roof: 1, name: '모닥불 마시멜로', label: '마시멜로 굽기', icon: 'heart', call: '별빛 야영장에서 모닥불을 피웠어요!', lines: IDLE, spot: () => [c.at.camp[0] + .25, c.at.camp[1] + 2.75], build, seats, idle, begin, step, view,
    tick(dt, t0) { T = t0; burn(dt); const wet = P.wet(); if (dress.visible !== wet) dress.visible = wet; },
    fires: () => [{ x: F[0], z: F[1], y: .7, r: 6.2, k: .52 }],
    down(x, y, id) { if (pid !== null) return; pid = id; px = x; py = y; }, up(x, y, id) { if (pid === id) pid = null; }, move(x, y, id) { if (pid !== id) return; if (st === 'cook') { vr = clamp(vr * .5 + (x - px) * -.42, -9, 9); hv = clamp(hv - (y - py) * (SCR.h > 600 ? .0042 : .006), .82, 1.78); } px = x; py = y; }, press() { if (lit) blow(); else if (st === 'cook') serve(); },
    pose(m) { if (!on && st !== 'end') return; const b = m.b; sitting(m, .1); if (st === 'end') return; b.armR?.rotation.set(-1.05 - (h - 1.2) * .25, 0, .28); b.armL?.rotation.set(-1.2 - (h - 1.2) * .25, 0, -.34); },
    end() { on = false; st = ''; pid = null; box = null; for (const m of [stick, mm]) if (m) { G?.remove(m); m.geometry.dispose(); } stick = mm = null; for (const a of crew) a.joy = 0; flame.to = 1; flame.lt = 0; hero.cheer = 0; },
    get st() { return st; }, get seg() { return seg; }, set seg(v) { seg = v; dirty = 1; }, get want() { return want; }, score: () => score(), get h() { return hv; }, set h(v) { hv = v; }, get roll() { return roll; }, set vr(v) { vr = v; }, serve, get lit() { return lit; }, blow, flame: () => flame,
  };
}
