// 숲속 동물 병원: 손으로 직접 낫게 해 주는 놀이 열 가지. v = 병원이 빌려 주는 것들 (vet.js의 CTX)
import { SCR } from '../size.js';
import { THREE, Clay, SHAPES, MAT, mesh, own, rnd, int, pick, clamp, mix, ease, shuffle, shout, tr } from './kit.js';
import { TOYS, FOODS, TINY, HAND, ICON, handMat, xray, ghostMat, boneMat } from './vetkit.js';
const { sin, cos, abs, hypot, atan2, min, max, PI } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), glow = (col, o = {}) => new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, ...o });
const near = (v, p, x, y, r) => { const q = v.scr(p); return hypot(q[0] - x, q[1] - y) < r; }, reach = () => clamp(min(SCR.w, SCR.h) * .16, 56, 110);
/* 어느 쪽으로 당기면 되는지 알려 주는 화살표 셋 */
function chevrons(v) {
  const g = new THREE.Group(), G = new THREE.ConeGeometry(.06, .085, 14), L = [0, 1, 2].map(k => { const m = own(new THREE.Mesh(G, glow('#ffb52e', { depthTest: false }))), o = own(new THREE.Mesh(G, glow('#ffffff', { depthTest: false }))); m.renderOrder = 997; o.renderOrder = 996; o.scale.setScalar(1.35); o.position.y = -.004; m.castShadow = o.castShadow = false; m.position.y = .3 + k * .11; m.add(o); m.o = o; g.add(m); return m; }), q = new THREE.Quaternion(); v.add(g);
  return { g, step(T, p, d, on) { g.visible = on; if (!on) return; g.position.copy(p); g.quaternion.copy(q.setFromUnitVectors(V(0, 1, 0), d)); L.forEach((m, k) => { m.material.opacity = .55 + .45 * max(0, sin(T * 6 - k * 1.1)); m.o.material.opacity = m.material.opacity; }); } };
}
/* 동그라미를 그리며 문지르기: 한 바퀴에 얼마나 돌았는지 */
function spinner(v, at) {
  let a0 = null, sum = 0; const R0 = 16;
  return { get sum() { return sum; }, down(x, y) { const p = v.scr(at()); a0 = atan2(y - p[1], x - p[0]); }, up() { a0 = null; }, get on() { return a0 !== null; }, drag(x, y) { if (a0 === null) return 0; const p = v.scr(at()), dx = x - p[0], dy = y - p[1], r = hypot(dx, dy); if (r < R0 || r > min(SCR.w, SCR.h) * .62) return 0; const a = atan2(dy, dx); let d = a - a0; d = atan2(sin(d), cos(d)); a0 = a; if (abs(d) > 1.4) return 0; sum += abs(d); return d; } };
}
/* 빙글빙글 화살표 */
function circle(v, r) { const g = new THREE.Group(), m = own(new THREE.Mesh(new THREE.TorusGeometry(r, .022, 8, 40, 4.6), glow('#ffb52e', { depthTest: false, opacity: .85 }))), k = own(new THREE.Mesh(new THREE.ConeGeometry(.07, .13, 14), m.material)); k.position.set(r, -.03, 0); k.rotation.z = PI; m.renderOrder = k.renderOrder = 996; m.castShadow = k.castShadow = false; g.add(m, k); v.add(g); return g; }

export const CURES = {
  /* 가시: 가시가 난 쪽으로 곧게 당긴다 */
  thorn(v) {
    const L = v.P.items.filter(q => q.k === 'thorn'), ar = chevrons(v); let i = -1, g = null, k = 0, sh = 0;
    const next = () => { i++; k = 0; g = null; if (i >= L.length) { v.heal(); return; } const q = L[i]; v.yaw((q.az >= 0 ? .85 : -.85) - q.az); v.focus(() => v.pos(q.m), 1.25, 1.05); }, dir = q => V(0, 1, 0).transformDirection(q.m.matrixWorld), dir2 = q => { const p = v.pos(q.m), a = v.scr(p), b = v.scr(p.clone().addScaledVector(dir(q), .3)), l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    v.say(tr('가시를 잡고, 화살표 쪽으로 곧게 쭉 당겨요.')); next();
    const o = {
      step(dt, T) { const q = L[i]; if (!q) return ar.step(T, V(), V(0, 1, 0), false); sh = max(0, sh - dt * 3); if (!g) k = ease(k, 0, 9, dt); q.m.position.copy(q.base).addScaledVector(q.dl, k * .13 + (g ? sin(T * 40) * .003 : 0)); ar.step(T, v.pos(q.m), dir(q), !g && v.calm()); },
      down(x, y) { const q = L[i]; if (q && near(v, v.pos(q.m), x, y, reach())) { g = { x, y, d: dir2(q) }; v.c.sfx.click(); } },
      drag(x, y) { if (!g) return; const q = L[i], dx = x - g.x, dy = y - g.y, al = dx * g.d[0] + dy * g.d[1], sd = abs(dx * g.d[1] - dy * g.d[0]), R = reach() * 1.15; if (sd > max(26, al * .85) || al < -30) { g = null; v.slip(tr('아야! 옆으로 말고 곧게 당겨 줘.')); return; } k = clamp(al / R, 0, 1); if (k >= 1) { const p = v.pos(q.m); g = null; v.c.sfx.pop(); v.c.sfx.friend(i); v.c.burst(p.x, p.y, p.z + .1, 12, 'star', ['#ffd24a', '#ffffff'], 3, .06); v.fling(TINY.thorn, 'thorn', p, dir(q), 1); q.m.removeFromParent(); v.patch(q); v.c.star(1, true); v.prog((i + 1) / L.length); next(); } },
      up() { g = null; },
      bot() { const q = L[i]; if (!q || !v.calm()) return; const p = v.scr(v.pos(q.m)); if (!g) { o.down(p[0], p[1]); o.w = 0; } else { o.w = (o.w || 0) + 14; o.drag(g.x + g.d[0] * o.w, g.y + g.d[1] * o.w); } },
    }; return o;
  },
  /* 도깨비풀: 하나씩 잡아 휙 튕겨 낸다 */
  burr(v) {
    const L = v.P.items.filter(q => q.k === 'burr'), n = L.length; let left = [...L], g = null; v.say(tr('도깨비풀을 하나씩 잡아서 휙 튕겨 내요!')); v.focus(() => v.at('mid'), 1.75, 1.45);
    const seen = q => v.facing(q) > .3, turn = () => { if (left.length && !left.some(seen)) { const q = left[0]; v.yaw(-q.az + rnd(-.25, .25)); } };
    const o = {
      step(dt) { if (v.calm()) turn(); },
      down(x, y) { let b = null, d = reach(); for (const q of left) { if (v.facing(q) < .1) continue; const p = v.scr(v.pos(q.m)), e = hypot(p[0] - x, p[1] - y); if (e < d) { d = e; b = q; } } if (b) { g = { q: b, x, y }; v.c.sfx.click(); b.m.scale.setScalar(b.s * 1.25); } },
      drag(x, y) { if (!g) return; const dx = x - g.x, dy = y - g.y, l = hypot(dx, dy); if (l < 42) return; const { q } = g, p = v.pos(q.m); g = null; left = left.filter(e => e !== q); q.m.removeFromParent(); v.fling(TINY.burr, 'burr', p, V(dx / l, -dy / l, .5).normalize(), q.s); v.c.sfx.throw(); v.c.sfx.soft(74 + (n - left.length) * 2, .1); v.c.burst(p.x, p.y, p.z + .1, 5, 'flower', ['#c2b45a', '#e8dca0'], 2, .055); v.prog(1 - left.length / n); if (!left.length) { v.c.star(2, true); v.heal(); } },
      up() { if (g) g.q.m.scale.setScalar(g.q.s); g = null; },
      bot() { const q = left.find(seen); if (!q || !v.calm()) return; const p = v.scr(v.pos(q.m)); o.down(p[0], p[1]); if (g) o.drag(p[0] + 60, p[1] - 40); },
    }; return o;
  },
  /* 뼈에 금: 다리 둘레로 붕대를 빙글빙글 감는다 */
  bone(v) {
    const { p, x: ox, z: oz, rx, rz, n, top } = v.P.leg, gap = (top - .06) / 6, B = v.a.m.bones[n], N = 7, bands = [], turns = [2.4, 3, 3.4][v.L], roll = v.hold(HAND.roll, 'roll', .9); let shown = 0, tail = 0;
    for (let k = 0; k < N; k++) { const m = v.stick(v.c.G3('vetBand' + (k % 2), () => new Clay().add('cyl', k % 2 ? '#fff6ee' : '#ffffff', [0, 0, 0], [1, 1, 1]).add('cyl', '#f0dcd2', [0, .45, 0], [1.012, .12, 1.012]).build())); m.position.set(ox, .065 + k * gap - p.y, oz); m.scale.set(rx * (1.05 + (k % 2) * .04), gap * 1.2, rz * (1.05 + (k % 2) * .04)); m.rotation.set((k % 2 ? .05 : -.04), 0, (k % 3 - 1) * .06); m.visible = false; B.add(m); bands.push(m); v.P.worn.push(m); }
    const at = () => v.seen(B.localToWorld(V(ox, .17 - p.y, oz))), S = spinner(v, at), ar = circle(v, .34); v.yaw(p.x > 0 ? -.42 : .42); v.focus(at, 1.15, 1); v.say(tr('다리 둘레로 빙글빙글 원을 그려서 붕대를 감아요.'));
    const o = {
      step(dt, T) { const q = at(); ar.visible = !S.on && v.calm(); ar.position.copy(q); ar.quaternion.copy(v.c.cam.quaternion); ar.rotateZ(-T * 2.2); const k = min(N, S.sum / (turns * TAU) * N | 0); while (shown < k) { bands[shown++].visible = true; v.c.sfx.soft(62 + shown * 2, .1); v.c.sfx.rustle(); v.prog(shown / N); if (shown === N) { const w = v.stick(v.c.G3('vetBow', () => new Clay().pair('ball', '#ff7f9d', [.075, 0, 0], [.075, .055, .035], [0, 0, .35]).add('ball', '#e2446a', [0, 0, .012], .035).build())); w.position.set(ox, top * .72 - p.y, oz + rz * 1.12); B.add(w); v.P.worn.push(w); v.c.burst(q.x, q.y + .1, q.z + .3, 14, 'heart', ['#ff6f91', '#ffb3c6'], 3, .07); v.c.star(2, true); v.heal(); } }
        const h = v.ptr.on ? v.ray(v.ptr.x, v.ptr.y, q.clone().add(V(0, 0, .5))) : q.clone().add(V(cos(T * 2) * .3, sin(T * 2) * .1 + .2, .1)); roll.move(h, dt); roll.m.rotation.z = -S.sum * 1.4; },
      down(x, y) { S.down(x, y); }, drag(x, y) { S.drag(x, y); }, up() { S.up(); },
      bot() { if (!v.calm()) return; const q = v.scr(at()); o.k = (o.k || 0) + .5; const x = q[0] + cos(o.k) * 70, y = q[1] + sin(o.k) * 70; v.ptr.x = x; v.ptr.y = y; S.on ? S.drag(x, y) : S.down(x, y); },
    }; return o;
  },
  /* 삼킨 물건: 엑스레이를 보며 요술 자석으로 꼬불꼬불한 길을 따라 입까지 끌어 올린다 */
  swallow(v) {
    const L = v.L, P = v.P, a = v.a; v.still(true); v.yaw(P.four ? 1.2 : .55); v.focus(() => v.at('mid'), 1.75, 1.6); v.say(tr('요술 자석으로 삼킨 물건을 입까지 살살 끌어 올려요. 길 밖으로 나가면 놓쳐요!'));
    let C = null, u = 0, g = false, tube = null, dots = null, big = 0, out = 0, lost = 0; const toy = P.toy, mag = v.cursor(ICON.magnet);
    const make = () => { const A = v.at('tummy'), Z = v.at('mouth'), n = 48, W = [2, 3, 4][L], R = V(1, 0, 0).applyQuaternion(v.c.cam.quaternion), U = V(0, 1, 0).applyQuaternion(v.c.cam.quaternion), F = V(0, 0, 1).applyQuaternion(v.c.cam.quaternion), d = Z.clone().sub(A), dx = d.dot(R), dy = d.dot(U), l = hypot(dx, dy), S = R.clone().multiplyScalar(-dy / l).addScaledVector(U, dx / l), f = pick([1, -1]), pts = []; for (let k = 0; k <= n; k++) { const t = k / n; pts.push(A.clone().addScaledVector(R, dx * t).addScaledVector(U, dy * t).addScaledVector(S, f * sin(t * PI * W) * min(.24, l * .3) * min(1, t * 5, (1 - t) * 5)).addScaledVector(F, .5)); } C = new THREE.CatmullRomCurve3(pts); C.arcLengthDivisions = 300; const th = min(.062, l * .075);
      tube = new THREE.Group(); const T0 = xray(own(new THREE.Mesh(new THREE.TubeGeometry(C, 150, th, 14), glow('#ff8fb4', { depthTest: false, opacity: .5 })))), T1 = xray(own(new THREE.Mesh(new THREE.TubeGeometry(C, 150, th * 1.05, 14), ghostMat('#ffc4d8', 1.3)))); T0.renderOrder = 6; T1.renderOrder = 6; T1.material.depthTest = false; tube.add(T0, T1); for (let k = 1; k < 16; k++) { const d = xray(own(new THREE.Mesh(SHAPES.dot ??= new THREE.SphereGeometry(1, 10, 8), glow('#ffffff', { depthTest: false, opacity: .8 })))); d.renderOrder = 7; d.position.copy(C.getPoint(k / 16)); d.scale.setScalar(.009 + .008 * (k / 16)); tube.add(d); } v.add(tube); toy.removeFromParent(); toy.material.depthTest = false; toy.renderOrder = 8; v.add(toy); toy.scale.setScalar(.55); };
    const o = {
      plate: () => C ? { r: big } : null,
      step(dt, T) {
        if (!C) { if (v.calm(.7)) make(); return; } big = ease(big, 1, 6, dt); lost = max(0, lost - dt); if (out) return; if (!g) u = max(0, u - dt * (lost ? .05 : .12)); else { const p = C.getPoint(u), q = v.scr(p), w = reach() * .95; if (hypot(q[0] - v.ptr.x, q[1] - v.ptr.y) > w * 1.25) { g = false; lost = .5; v.c.sfx.no(); v.slip(tr('앗, 놓쳤어요! 길을 따라 천천히 가요.')); } else { let b = u, m = 1e9; for (let k = -2; k <= 14; k++) { const t = clamp(u + k * .0065, 0, 1), e = v.scr(C.getPoint(t)), h = hypot(e[0] - v.ptr.x, e[1] - v.ptr.y); if (h < m) { m = h; b = t; } } if (b > u + .001 && (o.tk = (o.tk || 0) + dt) > .09) { o.tk = 0; v.c.sfx.soft(60 + u * 26 | 0, .05); } u = min(b, u + dt * 1.1); } }
        toy.position.copy(C.getPoint(u)); toy.quaternion.copy(v.c.cam.quaternion); toy.rotateZ(sin(T * 5) * .2); v.prog(u); mag.move(v.ptr.on ? v.ptr.x : v.scr(toy.position)[0] + 34 + sin(T * 3) * 5, v.ptr.on ? v.ptr.y : v.scr(toy.position)[1] - 40);
        if (u > .985) { out = 1; g = false; mag.off(); const p = v.at('mouth'); C = null; tube.visible = false; toy.visible = false; v.still(false); v.c.sfx.pop(); v.c.sfx.cheer(); v.fling(TOYS[P.what][1], 'toy' + P.what, p, V(.45, 1, .7).normalize(), 1.5, true); v.c.burst(p.x, p.y, p.z + .2, 18, 'star', ['#ffd24a', '#ffffff', '#ffb3c6'], 4, .08); v.c.star(3, true); v.talk(tr('어? 내가 찾던 {0}!', tr(TOYS[P.what][0]))); v.heal(1.6); }
      },
      down(x, y) { if (C && !out && near(v, C.getPoint(u), x, y, reach() * 1.2)) { g = true; v.c.sfx.click(); } }, up() { g = false; },
      bot() { if (!C || out || big < .9) return; const p = v.scr(C.getPoint(min(1, u + .03))); v.ptr.x = p[0]; v.ptr.y = p[1]; v.ptr.on = true; g = true; },
    }; return o;
  },
  /* 너무 많이 먹었어요: 배를 살살 동글동글 문질러 준다 */
  overeat(v) {
    const at = () => v.at('belly'), S = spinner(v, at), n = [3, 4, 5][v.L], ar = circle(v, .3); let done = 0, fast = 0, acc = 0, sq = 0; v.yaw(v.P.four ? 1.35 : .3); v.focus(() => at().lerp(v.at('mid'), .6), v.P.four ? 2.15 : 1.6, 1.5); v.say(tr('배 위에 동그라미를 그리며 살살 문질러 줘요.'));
    const o = {
      step(dt, T) { ar.visible = !S.on && v.calm(); ar.position.copy(at()); ar.quaternion.copy(v.c.cam.quaternion); ar.rotateZ(-T * 1.8); fast = max(0, fast - dt); sq = ease(sq, S.on ? 1 : 0, 6, dt); v.a.m.rotation.z += sin(T * 5) * .02 * sq; },
      down(x, y) { S.down(x, y); }, up() { S.up(); acc = 0; },
      drag(x, y) { const d = abs(S.drag(x, y)); if (!d) return; const t = performance.now() / 1000, dt = clamp(t - (o.t || t - .016), .004, .2); o.t = t; o.v = mix(o.v || 0, d / dt, .12); if (o.v > 15 && !o.auto) { if (!fast) { fast = 1.6; v.slip(tr('간지러워! 조금만 천천히~')); } return; } acc += d; v.prog((done + min(1, acc / TAU)) / n); if (acc >= TAU) { acc -= TAU; done++; toot(); if (done >= n) { v.c.star(2, true); S.up(); v.heal(.8); } } },
      bot() { if (!v.calm() || done >= n) return; o.auto = 1; const q = v.scr(at()); o.k = (o.k || 0) + .45; const x = q[0] + cos(o.k) * 60, y = q[1] + sin(o.k) * 60; S.on ? o.drag(x, y) : o.down(x, y); },
    };
    const toot = () => { const p = v.at('back'); v.c.sfx.croak(); v.c.sfx.puff(); for (let k = 0; k < 9; k++) v.c.spark({ k: 'drop', x: p.x, y: p.y + rnd(-.05, .05), z: p.z, vx: v.away() * rnd(.6, 2.2), vy: rnd(.1, 1.1), vz: rnd(-.3, .3), g: -.4, s: rnd(.1, .22), l: rnd(.7, 1.2), c: pick(['#d8f0b8', '#eef7d8', '#fff6c8']) }); v.pop(tr(pick(['뿡!', '뽀옹~', '꺼억!'])), p); v.c.jump(v.a); };
    return o;
  },
  /* 배고파요: 수수께끼 말을 듣고 먹고 싶은 것을 골라 먹여 준다 */
  hungry(v) {
    const N = [2, 2, 3][v.L], keys = shuffle(Object.keys(FOODS)); let round = -1, want = '', list = [], g = null, eat = 0; v.yaw(.12); v.focus(() => v.at('mid').add(V(0, -.12, .35)), 2.05, 1.75); v.say(tr('무엇이 먹고 싶은지 듣고, 맞는 것을 입에 넣어 줘요.'));
    const lay = () => { eat = 0; list.forEach(q => q.m.removeFromParent()); round++; if (round >= N) { list = []; v.talk(''); v.heal(.5); return; } const f = shuffle(keys.slice(round * 2, round * 2 + 2).concat(keys[7 - round])); want = f[int(3)]; list = f.map((k, i) => { const m = mesh(v.c.G3('vetF' + k, FOODS[k][1])); m.scale.setScalar(.001); const at = V((i - 1) * .62, .52, 1.18 - abs(i - 1) * .08); m.position.copy(at); v.add(m); return { k, m, at, s: 0 }; }); v.talk(tr(FOODS[want][0]), true); };
    const tray = mesh(v.c.G3('vetTray', () => { const b = new Clay(); for (const x of [-.62, 0, .62]) b.add('cyl', '#ffffff', [x, .335, x ? 1.1 : 1.18], [.25, .04, .25]).add('cyl', '#ffd9e6', [x, .355, x ? 1.1 : 1.18], [.2, .02, .2]); return b.add('box', '#d9a066', [0, .27, 1.14], [1.95, .09, .56]).add('cyl', '#c98d55', [-.7, .12, 1.14], [.05, .24, .05]).add('cyl', '#c98d55', [.7, .12, 1.14], [.05, .24, .05]).build(); })); v.add(tray); v.c.after(.9, lay);
    const o = {
      step(dt, T) { for (const q of list) { const on = g?.q === q, p = on ? v.ray(v.ptr.x, v.ptr.y - (v.ptr.auto ? 0 : 26), v.at('mouth').add(V(0, 0, .22))) : q.at; q.s = ease(q.s, q.gone ? 0 : on ? 1.35 : 1.12, 9, dt); q.m.scale.setScalar(max(.001, q.s)); q.m.position.lerp(p, 1 - Math.exp(-(on ? 26 : 8) * dt)); q.m.rotation.y = on ? 0 : sin(T * 1.3 + q.at.x * 3) * .35; if (on) { const n = near(v, v.at('mouth'), v.ptr.x, v.ptr.y - 26, reach()); v.a.vb = n ? 1 : 0; } } if (eat > 0 && (eat -= dt) <= 0) lay(); },
      down(x, y) { if (eat || g) return; let b = null, d = reach(); for (const q of list) { const p = v.scr(q.m.position), e = hypot(p[0] - x, p[1] - y); if (e < d) { d = e; b = q; } } if (b) { g = { q: b }; v.c.sfx.click(); } },
      up() { if (!g) return; const { q } = g; g = null; if (!near(v, v.at('mouth'), v.ptr.x, v.ptr.y - (v.ptr.auto ? 0 : 26), reach() * 1.35)) return; if (q.k !== want) { v.slip(tr('그거 말고! 다시 잘 들어 봐.')); v.shake(); return; } q.gone = 1; const p = v.at('mouth'); v.c.sfx.munch(); v.c.after(.28, () => v.c.sfx.munch()); v.c.burst(p.x, p.y, p.z + .2, 12, 'heart', ['#ff6f91', '#ffb3c6'], 3, .08); v.c.star(1, true); v.c.jump(v.a); v.prog((round + 1) / N); eat = 1; },
      bot() { if (eat || !list.length || !v.calm()) return; const q = list.find(q => q.k === want), p = v.scr(q.m.position), m = v.scr(v.at('mouth')); if (!g) { if (q.s > .9) { v.ptr.x = p[0]; v.ptr.y = p[1]; o.down(p[0], p[1]); o.w = 0; } } else { v.ptr.on = v.ptr.auto = true; o.w = min(1, (o.w || 0) + .12); v.ptr.x = mix(p[0], m[0], o.w); v.ptr.y = mix(p[1], m[1], o.w); if (o.w >= 1) { o.up(); v.ptr.on = v.ptr.auto = false; } } },
    }; return o;
  },
  /* 눈에 모래: 흔들리는 물방울 병이 눈 위에 왔을 때 톡 */
  sand(v) {
    const it = v.P.items.find(q => q.k === 'sand'), N = [3, 3, 4][v.L], A = .3, W = [2.1, 2.7, 3.1][v.L], b = v.hold(HAND.drop, 'drop', .8), eye = () => v.at(it.eye), D = own(new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), glow('#6fc3f5', { opacity: .95 }))); let n = 0, d = null, wt = 0, miss = 0; D.visible = false; D.castShadow = false; v.add(D);
    v.yaw(it.eye === 'eyeL' ? -.3 : .3); v.focus(() => eye().add(V(0, .16, 0)), 1.12, 1.05); v.say(tr('물방울 병이 눈 바로 위에 왔을 때 톡 눌러요!'));
    const o = {
      step(dt, T) { const e = eye(); wt += dt * W; const x = e.x + sin(wt) * A, y = e.y + .36; b.move(V(x, y, e.z + .16), dt, 60); if (d) { d.vy -= 6 * dt; d.y += d.vy * dt; D.position.set(d.x, d.y, e.z + .16); D.scale.set(.034, .046, .034); if (d.y < e.y + .02) { const hit = abs(d.x - e.x) < .085; D.visible = false; if (hit) { n++; v.c.sfx.wet(); v.c.star(1, true); v.c.burst(d.x, e.y, e.z + .18, 12, 'drop', ['#8fd3f7', '#cfeafc', '#ffffff'], 1.8, .04); it.m.scale.setScalar(it.s * max(.001, 1 - n / N)); v.prog(n / N); if (n >= N) { it.m.removeFromParent(); v.heal(.6); } } else { v.c.sfx.drip(); v.slip(tr('앗, 차가워! 눈 바로 위에서 눌러 줘.'), true); } d = null; } } },
      down() { if (d || n >= N || !v.calm()) return; const e = eye(); d = { x: e.x + sin(wt) * A, y: e.y + .3, vy: -.4 }; D.position.set(d.x, d.y, e.z + .16); D.visible = true; v.c.sfx.bubble(); },
      bot() { if (!d && n < N && v.calm() && abs(sin(wt)) < .2) o.down(); },
    }; return o;
  },
  /* 열: 물수건을 물에 적셔 이마에 대고, 따뜻해지면 다시 적신다 */
  cold(v) {
    const m = v.hold(HAND.cloth, 'cloth', 1, true), at = () => v.at('fore'), bowl = V(-.72, .3, .92), bw = mesh(v.c.G3('vetBowl', () => new Clay().add('taper', '#ffffff', [0, .1, 0], [.34, .2, .34], [PI, 0, 0]).add(new THREE.TorusGeometry(.335, .03, 8, 30), '#ffb3c6', [0, .2, 0], 1, [1.57, 0, 0]).add('disc', '#8fd3f7', [0, .185, 0], [.31, .02, .31]).add('mid', '#ffffff', [.1, .205, .05], [.05, .012, .03]).build())); bw.position.copy(bowl); v.add(bw);
    let hot = 1, wet = 0, was = '', sizz = 0, tilt = .75; const C0 = new THREE.Color('#ffd0c0'), C1 = new THREE.Color('#7cc9f5'), col = new THREE.Color(); v.yaw(.1); v.focus(() => v.at('mid').add(V(-.08, .06, .2)), 1.95, 1.6); v.say(tr('수건을 물에 적셔서 이마에 올려요. 따뜻해지면 다시 적셔요!')); const speed = [.34, .3, .27][v.L];
    const o = {
      step(dt, T) { const f = at(), P = v.ptr, onB = P.on && near(v, bowl.clone().add(V(0, .16, 0)), P.x, P.y, reach() * 1.1), onF = P.on && !onB && near(v, f, P.x, P.y, reach() * 1.15); if (onB) { if (was !== 'b') { v.c.sfx.wet(); v.c.burst(bowl.x, .55, bowl.z, 10, 'drop', ['#8fd3f7', '#ffffff'], 2, .045); } wet = 1; } if (onF && hot > 0) { if (was !== 'f') v.c.sfx.soft(70, .2); hot = max(0, hot - dt * speed * wet); wet = max(0, wet - dt * .42); if ((sizz += dt) > .16 && wet > .25) { sizz = 0; v.c.spark({ k: 'drop', x: f.x + rnd(-.2, .2), y: f.y + .1, z: f.z + .2, vx: rnd(-.2, .2), vy: rnd(.5, 1), s: rnd(.035, .07), l: .9, c: '#ffffff' }); } if (wet <= .12 && was === 'f' && !o.told) { o.told = 1; v.say(tr('수건이 따뜻해졌어요! 다시 물에 적셔요.')); } } else if (!onF && hot > 0) hot = min(1, hot + dt * .012); if (onB) o.told = 0; was = onB ? 'b' : onF ? 'f' : '';
        tilt = ease(tilt, onF ? 1.15 : .75, 9, dt); m.m.rotation.set(tilt, 0, onF ? 0 : -.12); const p = P.on ? onF ? f.clone().add(V(-.02, .03, .12)) : v.ray(P.x, P.y - (P.auto ? 0 : 18), f.clone().add(V(0, 0, .24))) : bowl.clone().add(V(.02, .34 + sin(T * 2.4) * .03, .05)); m.move(p, dt, 22); m.m.material.color.copy(col.copy(C0).lerp(C1, wet)); v.a.m.userData.coat.tint('#' + col.set('#ffffff').lerp(C0, hot * .55).getHexString()); v.prog(1 - hot); v.gauge(hot); if (hot <= 0 && !o.end) { o.end = 1; v.a.m.userData.coat.tint('#ffffff'); v.c.star(3, true); v.heal(.6); } },
      bot() { if (o.end || !v.calm()) return; const P = v.ptr; P.on = P.auto = true; const q = v.scr(wet < .15 || (was === 'b' && wet < .99) ? bowl.clone().add(V(0, .16, 0)) : at()); P.x = q[0]; P.y = q[1]; },
    }; return o;
  },
  /* 딸꾹질: 줄어드는 고리가 딱 맞을 때 까꿍! */
  hiccup(v) {
    const N = [3, 4, 5][v.L], per = [1.7, 1.45, 1.25][v.L], at = () => v.at('mid'), G = new THREE.TorusGeometry(1, .028, 8, 60), t0 = own(new THREE.Mesh(G, glow('#ffffff', { opacity: .75, depthTest: false }))), r0 = own(new THREE.Mesh(G, glow('#ff6f91', { opacity: .95, depthTest: false }))); let ph = 0, n = 0, got = 0, wait = 1, cool = 0; for (const m of [t0, r0]) { m.renderOrder = 995; m.castShadow = false; v.add(m); } v.yaw(.2); v.focus(at, 2.15, 1.8); v.say(tr('분홍 고리가 하얀 고리에 딱 닿을 때 눌러서 놀래켜요!')); const R = .74;
    const o = {
      step(dt) { const q = at(); q.z += .5; cool = max(0, cool - dt); for (const m of [t0, r0]) { m.position.copy(q); m.quaternion.copy(v.c.cam.quaternion); m.visible = n < N && wait <= 0; } t0.scale.setScalar(R); if (n >= N) return; if (wait > 0) { wait -= dt; ph = 0; return; } ph += dt / per; r0.scale.setScalar(R * (1 + (1 - ph) * .8)); r0.material.color.set(abs(1 - ph) * per < .2 ? '#ffc93c' : '#ff6f91'); if (ph > 1 + .2 / per) { ph = 0; wait = .25; v.c.jump(v.a); v.c.sfx.squeak(); v.pop(tr('딸꾹!'), v.at('mouth')); } },
      down() { if (n >= N || wait > 0 || cool > 0) return; const e = (ph - 1) * per; if (abs(e) < .22) { n++; wait = .75; v.boo(); v.c.star(1, true); v.prog(n / N); if (n >= N) v.heal(.9); } else { cool = .45; v.c.sfx.no(); v.slip(e < 0 ? tr('조금 빨랐어요. 고리가 딱 닿을 때!') : tr('조금 늦었어요. 고리가 딱 닿을 때!'), true); } },
      bot() { if (wait <= 0 && n < N && v.calm() && abs(ph - 1) * per < .08) o.down(); },
    }; return o;
  },
  /* 외로워요: 꾹 누르고 있으면 다가가서 꼭 안아 준다 */
  lonely(v) {
    const H = own(new THREE.Mesh(SHAPES.heart, new THREE.MeshBasicMaterial({ color: '#ff6f91' }))); let k = 0, end = 0, tk = 0; H.castShadow = false; v.add(H); v.yaw(.35); v.focus(() => v.at('mid').add(V(.1, .14, 0)), 2.5, 2.1); v.say(tr('아픈 데는 없어요. 꾹 누르고 꼭 안아 주세요.'));
    return {
      step(dt, T) { const on = v.ptr.on && !end; k = clamp(k + (on ? dt / 2.8 : -dt * .25), 0, 1); v.hug(on || end ? 1 : 0); if (on && (tk += dt) > .5 - k * .22) { tk = 0; v.c.sfx.soft(48 + k * 12 | 0, .14); const p = v.at('top'); v.c.spark({ k: 'heart', x: p.x + rnd(-.4, .4), y: p.y, z: p.z + .3, vx: rnd(-.3, .3), vy: rnd(.8, 1.5), s: rnd(.07, .13), l: 1.2, c: pick(['#ff6f91', '#ffb3c6', '#ffd24a']) }); } const p = v.at('top'); H.position.set(p.x, p.y + .32 + sin(T * 2) * .03, p.z + .2); H.scale.setScalar(.06 + k * .24 + (on ? sin(T * 9) * .012 : 0)); H.rotation.y = sin(T * 1.4) * .4; v.prog(k); if (k >= 1 && !end) { end = 1; H.visible = false; v.c.sfx.bloom(); v.c.burst(p.x, p.y + .2, p.z + .3, 26, 'heart', ['#ff6f91', '#ffb3c6', '#ffd24a'], 4.5, .11); v.c.star(3, true); v.heal(1.2); } },
      down() { }, bot() { v.ptr.on = !end && v.calm(); },
    };
  },
};
