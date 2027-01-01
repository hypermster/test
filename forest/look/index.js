// 그림 엔진: 결·노멀·거칠기(matter), 하늘(sky), 마지막 화면(lens), 입자(motes), 물에 비침(mirror)을 묶고, 휴대폰 힘에 맞춰 단계를 고른다.
import * as THREE from '../vendor/three.module.min.js';
import { makeGrain } from './grain.js'; import { makeSky, skyMat } from './sky.js'; import { patch, G } from './matter.js'; import { makeLens, GRADES } from './lens.js'; import { makeMotes } from './motes.js'; import { makeMirror } from './mirror.js'; import { STEPS } from '../pace.js';
const KEY = 'forest-gfx', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, write = o => { try { localStorage.setItem(KEY, JSON.stringify(bad ? { ...o, bad } : o)); } catch { } };
const grain = makeGrain(), sky = makeSky(), time = { value: 0 }; sky.set('#dff2fb', '#7cc3f2', '#cfe0b0', '#ffeccf', [13, 27, 9]);
// 3 = 모두, 2 = 물에 비침 빼고, 1 = 틈새 그늘·빛줄기·번지는 빛 없이 색 보정만, 0 = 아주 가볍게
// 아이폰과 아이패드는 코어 수를 숨기지만 그림 칩이 빠르다. 넘겨짚어 틀려도 느리면 저절로 내려간다
const apple = /Apple/.test(navigator.vendor || ''), today = Math.floor(Date.now() / 864e5), had0 = read().bad, bad = had0 && today - had0 < 30 ? had0 : 0, guess = () => { if (bad) return 0; const c = navigator.hardwareConcurrency || 4, m = navigator.deviceMemory || 4; return m <= 2 || c <= 2 ? 1 : !apple && (m <= 3 || c <= 4) ? 2 : 3; };
export function makeLook({ renderer, scene, cam, sun, hemi }) {
  /* 처음 여는 휴대폰은 가운데쯤에서 시작해, 막 뒤에서 재 보고 올리거나 내린다 (pace.js tune). 지난번에 고른 단계(v: 2부터)가 있으면 거기서 시작한다 */
  const day = today, had = read(), start = () => [STEPS.length - 1, 8, 5, 3][guess()]; let n = had.v === 2 && had.n != null ? Math.max(0, Math.min(STEPS.length - 1, had.n)) : start(), q = had.fix ? had.q : STEPS[n][0], fix = !!had.fix && !bad, still = matchMedia?.('(prefers-reduced-motion: reduce)').matches || had.still, t = 0, lod = STEPS[n][5];
  if (bad) q = 0; else patch(grain, sky.tex);
  // 이 휴대폰의 그림 칩이 새 그림을 알아듣지 못하면, 한 번만 다시 열어 예전 그림으로 논다
  renderer.debug.onShaderError = (gl, p, v, f) => { console.error('THREE.WebGLProgram: Shader Error', gl.getProgramInfoLog(p), gl.getShaderInfoLog(v), gl.getShaderInfoLog(f)); if (bad || gl.isContextLost()) return; try { localStorage.setItem(KEY, JSON.stringify({ bad: today })); } catch { return; } if (read().bad) location.reload(); };
  const lens = makeLens({ renderer, sun, grain }), motes = makeMotes({ scene, sun, renderer }), mirror = makeMirror({ renderer, scene, asScreen: lens.asScreen }), a = new THREE.Vector3(), b = new THREE.Vector3(), H = [.5, .5, .1, .1], C = new THREE.Color();
  let kept = ''; const save = () => { const o = { v: 2, q, n, fix, d: day, still, ...(had.hold && { hold: 1 }) }, k = JSON.stringify(o); if (k !== kept) write(o); kept = k; };       /* 같은 것을 또 적느라 멈칫하지 않게 */
  /* 그림 단계가 놀이 중에 바뀔 때 화면이 한 장면 만에 확 달라지면 불빛이 깜빡이는 것처럼 보인다. 그래서 단계마다 켜고 끄는 것은 모두 세기(0~1)를 두고
     FADE초에 걸쳐 스르르 넘긴다: F[0] 틈새 그늘·빛줄기·번지는 빛, F[1] 물에 비침, F[2] 가벼운 겉면(1 = 결 그림을 짚지 않는다), F[3] 겉면의 반짝임과 색 보정, F[4] 그림자.
     다 옅어진 뒤에야 가벼운 그리기로 넘어간다 (세기가 0이면 두 그림이 똑같다). 막 뒤에서 재거나 어른이 고를 때는 바로 바뀐다 */
  const FADE = .8, F = [0, 0, 0, 0, 1]; let gl = 1, lite = 0, shade = 1, soft = 0, back = null; const aim = () => [q > 1 ? 1 : 0, q > 2 ? 1 : 0, lite, q > 0 ? 1 : 0, shade];
  /* 세기를 그림에 옮긴다. 그림자는 다 옅어진 뒤에야 그리기를 멈춘다 (me.mute = 그림자 그리기를 멈추고 다시 하는 일, game.js가 넣어 준다) */
  const level = () => { G.gA.value.x = F[3]; G.gA.value.y = .5 * gl * F[3]; G.gQ.value.y = F[2]; G.gQ.value.x = F[4] > 0 ? soft : 2; sun.shadow.intensity = F[4]; me.mute?.(!(F[4] > 0)); };
  const snap = () => { const A = aim(); for (let i = 0; i < 5; i++) F[i] = A[i]; back = null; level(); };
  const on = o => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; };
  const me = {
    lens, motes, mirror, sky, grain, G, GRADES, time, dome: skyMat(sky, grain, time), pool: null, unseen: () => [], grade: 'plain', motion: 0, base: 0, sharp: 0,
    get q() { return q; }, get fix() { return fix; }, get step() { return n; }, get bad() { return !!bad; }, hold: !!had.hold, get still() { return !!still; }, /* 먼 것을 성긴 모양으로 바꾸는 거리의 배율 (느린 휴대폰일수록 작다) */ get lod() { return lod; },
    // 어른이 고른 단계 (null = 저절로)
    pick(v) { if (bad) return; fix = v != null; q = fix ? v : STEPS[n][0]; snap(); save(); }, calm(v) { still = v; save(); },
    // 느리거나 넉넉해서 저절로 바뀔 때 (어른이 고른 그림 단계는 그대로 둔다). how: 'soft' = 놀이 중에 눈앞에서 바뀐다 (지금 세기에서부터 스르르),
    // 'try' = 놀이 중에 맞는지 재 보려고 잠깐 바꾼다 (잴 때는 진짜 그 그림이어야 하므로 바로 맞추되, 보이던 세기를 적어 두었다가 'soft'에서 되돌린다), 그 밖에는 바로
    tier(v, at, far = 1, how) {
      n = at; lod = far; if (!fix && !bad && v !== q) q = v;
      if (how === 'try') { const was = back || [...F]; snap(); back = was; } else if (how === 'soft') { if (back) { for (let i = 0; i < 5; i++) F[i] = back[i]; back = null; level(); } } else snap();
      save();
    },
    /* 지금 세기 (시험에서 본다) */ get fade() { return [...F]; }, mute: null,
    /* 느린 휴대폰에서 덜어 내는 것: shadow = 그림자 (0 부드럽게, 1 네 번만 짚기, 2 없음), lite = 겉면의 결 그림을 짚지 않기 */
    /* 여기서는 바라는 값만 적어 두고, 곧이어 부르는 tier()가 바로 또는 스르르 옮긴다. 그래서 tier()보다 먼저 부른다 */
    cheap(shadow, light) { shade = shadow < 2 ? 1 : 0; if (shade) soft = shadow; lite = light ? 1 : 0; },
    snow(v) { G.gA.value.z = v ? 1 : 0; },
    /* 하늘이 비치는 세기. 해가 막 뜰 때는 물이 하얗게 뜨지 않게 줄인다 */
    glint(v) { gl = v; level(); if (me.pool) me.pool.k = v; },
    // 세상의 빛깔이 바뀔 때마다: 물건에 비치는 하늘도 새로 만든다
    light(lo, hi, at = [13, 27, 9], k = 1, band = null) { me.noon(); C.copy(hemi.groundColor); sky.set(lo, hi, C, sun.color, at, k, band); },
    // 밤의 불빛을 모두 끈다 (마을을 떠날 때, 작은 그림을 찍을 때). 돌려준 것을 부르면 다시 켜진다
    noon() { const n = G.gN.value, d = G.gDay.value, a = n.x, y = n.y, z = n.z, r = d.r, g = d.g, b = d.b; n.set(0, 0, 0, n.w); d.set('#fff'); return () => { n.x = a; n.y = y; n.z = z; d.setRGB(r, g, b); }; },
    // 모험처럼 하늘빛이 저절로 흘러가는 곳에서는 많이 달라졌을 때만 따라간다
    follow(bg) { if (!bg?.isColor || Math.abs(bg.r - sky.lo.r) + Math.abs(bg.g - sky.lo.g) + Math.abs(bg.b - sky.lo.b) < .22) return; const h = C.copy(bg).multiplyScalar(.82).clone(); sky.set(bg.clone(), h, hemi.groundColor.clone(), sun.color.clone(), sun.position.clone().sub(sun.target.position).toArray(), .8); },
    draw(dt, T, who) {
      time.value = T; if ((t += dt) > 1.2) { t = 0; if (me.free) me.follow(scene.background); }
      motes.p.visible = q > 0 && me.dust; if (motes.p.visible) motes.step(T, me.at.x, me.at.y, me.at.z);
      if (!back) { const d = Math.min(1, dt / FADE), A = aim(); let moved = false; for (let i = 0; i < 5; i++) if (F[i] !== A[i]) { F[i] += Math.max(-d, Math.min(d, A[i] - F[i])); moved = true; } if (moved) level(); }
      const P = me.pool; mirror.draw(cam, F[1] > 0 && F[3] > 0 && P && on(P.o) ? P.o : null, P?.r, P?.y, P?.hide || me.unseen(), P?.k ?? 1, P?.every ?? 1, P?.far, F[1]);
      const E = me.eye; if (E && who && me.see > 0) { cam.updateMatrixWorld(); a.copy(who); a.y += .3; a.applyMatrix4(cam.matrixWorldInverse); E.value.set(a.x, a.y, a.z, me.see); }
      try { me.shot(dt, T, who); } finally { if (E) E.value.w = 0; }
    },
    /* 비쳐 보이는 주인공 둘레: eye = 셈에 쓰는 값, see = 정도 */ eye: null, see: 0,
    shot(dt, T, who) {
      if (!(F[3] > 0)) { lens.free(); return renderer.render(scene, cam); }          /* 아주 가볍게(q 0): 색 보정까지 다 옅어진 뒤에는 화면에 바로 그린다 */
      if (who) { a.copy(who).project(cam); b.copy(who); b.y += 1.05; b.project(cam); const h = Math.max(.04, Math.abs(b.y - a.y) * .5); H[0] = a.x * .5 + .5; H[1] = a.y * .5 + .5; H[2] = h * 1.05 / cam.aspect; H[3] = h * 1.2; } else H[0] = -9;
      lens.draw(scene, cam, { q: F[0] > 0 ? Math.max(2, q) : Math.max(1, q), fx: F[0], gx: F[3], dt, grade: me.grade, time: T, hero: H, motion: still ? 0 : me.motion, base: me.base, sharp: me.sharp });
    }, dust: false, at: new THREE.Vector3(), free: false,
    room(k) { motes.set(k); me.dust = !!k; },
  };
  snap(); return me;
}
