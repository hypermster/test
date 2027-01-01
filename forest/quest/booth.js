// 놀이동산 천막 안: 두더지 잡기, 깡통 맞히기, 인형 뽑기가 함께 쓰는 무대와 도구
import { SCR } from '../size.js';
import { THREE, Clay, SHAPES, MAT, mesh, many, own, once, tr } from './kit.js';
import { finely } from '../models.js';
const { sin, cos, PI, abs, min, max } = Math, TAU = PI * 2;
export const make = (f, k = 1.4) => finely(() => { const b = new Clay(); f(b); return b.build(); }, k);
export const LAMP = ['#ff6f91', '#ffd24a', '#6fc3f0', '#7cc668', '#a98bf0', '#ff9f45'];
// 줄무늬 벽, 지붕 술, 양옆 커튼, 나무 바닥, 깜빡이는 전구 줄
export function tent(c, col, o = {}) {
  const { w = 12, h = 9, z = -5, y = -1.3, pale = '#fff4e4', sky = '#ffe9d6' } = o; c.look(c.stages[0]); c.sky(sky, 60, 140); c.life(1e5); c.scene.fog.color.set(sky);
  const B = new Clay(), S = .92, n = Math.ceil(w * 2 / S), dark = '#' + new THREE.Color(col).multiplyScalar(.72).getHexString();
  for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * S; B.add('box', k % 2 ? col : pale, [x, y + h / 2, z - abs(x) * .02], [S + .01, h, .2]).add('box', k % 2 ? dark : '#f1dfc6', [x + S / 2, y + h / 2, z + .11], [.035, h, .02]); }
  B.add('box', '#c98d5e', [0, y + .16, z + .16], [w * 2, .32, .12]).add('box', '#e5b27c', [0, y + .34, z + .18], [w * 2, .06, .16]);
  B.add('box', '#b98150', [0, y - .14, z + 7.5], [w * 2, .14, 15]);
  for (let k = 0; k < w * 2 / 1.1; k++) B.add('box', k % 2 ? '#dba56c' : '#e6b680', [(k - (w * 2 / 1.1 - 1) / 2) * 1.1, y - .06, z + 7.5], [1.08, .12, 15]);
  // 지붕 앞쪽 술
  const T = y + h - .7; B.add('box', col, [0, T + .75, z + 1.5], [w * 2, 1.5, .24]); for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * S; B.add('mid', k % 2 ? pale : col, [x, T, z + 1.56], [S * .54, .52, .16]).add('mini', '#ffd24a', [x + S / 2, T + .02, z + 1.7], .1); } B.add('box', '#ffd24a', [0, T + .1, z + 1.66], [w * 2, .1, .08]);
  const m = once(mesh(B.build())); m.castShadow = false; m.receiveShadow = true; c.g.add(m);
  // 전구 줄 두 가닥
  const L = [], N = 13, wire = new Clay(); for (const [yy, zz, sag, q] of [[T - .75, z + 1.3, 1.15, 0], [T - .55, z + .5, .8, .5]]) { const P = []; for (let k = 0; k <= N * 2; k++) { const x = (k / (N * 2) - .5) * w * 2, u = ((x / w + 1) * 1.5 + q) % 1, d = 4 * u * (1 - u) * sag; P.push([x, yy - d, zz, .018]); if (k % 2 === 0 || 1) L.push({ x, y: yy - d - .16, z: zz + .02, s: [.115, .15, .115], c: LAMP[(k + (q ? 3 : 0)) % 6] }); } for (let k = 0; k < P.length - 1; k++) wire.limb('#7a5a4a', [P[k], P[k + 1]], 2, 5); }
  const wm = once(mesh(wire.build())); wm.castShadow = false; c.g.add(wm); const lamps = own(many(c, new THREE.SphereGeometry(1, 9, 7), new THREE.MeshBasicMaterial({ color: '#ffffff' }), L, false)), base = L.map(q => new THREE.Color(q.c)), C = new THREE.Color(), WHITE = new THREE.Color('#fffbe6');
  return { top: T, party: 0, step(dt, Tm) { const p = this.party; for (let i = 0; i < L.length; i++) { const f = p ? sin(Tm * 9 + i * 1.1) : sin(Tm * 2.2 + i * 2.1); C.copy(base[i]).lerp(WHITE, f > 0 ? f * (p ? .85 : .45) : 0).multiplyScalar(f < 0 ? 1 + f * .22 : 1); lamps.setColorAt(i, C); } lamps.instanceColor.needsUpdate = true; } };
}
// 점수가 떠오르는 글자
export function pops(c) {
  const L = []; return {
    add(x, y, z, text, cls = '') { const d = c.tag(`<b>${text}</b>`); d.className = 'tag plus ' + cls; L.push({ d, x, y, z, t: 0 }); if (L.length > 9) L.shift().d.remove(); },
    step(dt) { for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t += dt; if (q.t > .8) { q.d.remove(); L.splice(i, 1); continue; } const k = min(1, q.t * 5); q.d.hidden = false; const p = c.project(q.x, q.y + (1 - (1 - q.t / .8) ** 2) * 1.1, q.z), hw = (q.w ||= q.d.offsetWidth * .57 + 8), top = (q.top ||= (document.getElementById('questT').getBoundingClientRect().bottom || 56) + q.d.offsetHeight + 6);      /* 보이게 한 다음에 너비를 잰다 (숨은 채로 재면 0 이라 화면 밖으로 잘렸다). 위로는 시간 막대 밑까지만 올라간다 */ q.d.style.transform = `translate(${c.clamp(p[0], hw, SCR.w - hw).toFixed(1)}px,${max(p[1], top).toFixed(1)}px) translate(-50%,-100%)`; q.d.firstChild.style.opacity = q.t > .55 ? (.8 - q.t) * 4 : 1; q.d.firstChild.style.scale = .5 + k * .5 + sin(k * PI) * .35; } },
    clear() { L.forEach(q => q.d.remove()); L.length = 0; } };
}
// 구경하는 친구들: 잘하면 뛰어오르고 손뼉을 친다
export function crowd(c, spots, y = -1.3) {
  const ks = Object.keys(c.names).filter(k => !/unicorn|whale/.test(k)), used = new Set(), Q = []; for (const [x, z, a = 0, s = 1] of spots) { let k; do k = ks[Math.random() * ks.length | 0]; while (used.has(k)); used.add(k); const m = c.animal(k, x, z); m.y = y; m.a = a; m.s0 = s; Q.push(m); }
  return { list: Q, cheer(all) { for (const a of Q) if (all || Math.random() < .5) c.jump(a); }, step(dt) { for (const a of Q) { a.moving = false; c.draw(a, dt); } } };
}
export { SHAPES, MAT, tr };
