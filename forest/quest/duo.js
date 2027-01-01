// 둘이 한 화면에서 함께 노는 놀이의 도구. 세로로 들면 마주 앉고(아래 = 나, 위 = 친구), 가로로 들면 나란히 앉는다(왼쪽 = 나).
import { SCR } from '../size.js';
import { THREE, clamp, ease, shout, count, tr, frame, tallNow, bigFit, own } from './kit.js';
export const TEAM = ['#ff7486', '#4fa9ee', '#ffc23d', '#8f74e6'];

// 세로면 앞쪽(+z)에서, 가로면 옆(+x)에서 판을 내려다본다: 어느 쪽이든 내 자리는 +z 쪽
export function seat(c, l, e, tall, w, d, a = 1.05, up = 0, hh = 1.5) { if (tall) return frame(c, l, e, 0, 0, w, d, hh, a, up); frame(c, l, e, 0, 0, d, w, hh, a, up); const lz = l.z, ez = e.z; l.x = lz; l.z = 0; e.x = ez; e.z = 0; }
export const toWorld = (x, y, tall) => tall ? [x, y] : [y, -x];

// 선수: 0번은 주인공, 나머지는 동물 친구
export function player(c, i, kind, x, z) {
  const h = c.hero, p = { i, kind, x, z, y: 0, vx: 0, vz: 0, a: z > 0 ? Math.PI : 0, sp: 0, col: TEAM[i], me: !i, big: 1, tilt: 0, name: c.two ? c.two.names[i] : '' };
  if (i) { p.o = c.animal(kind, x, z); p.o.a = p.a; } else { p.o = h; Object.assign(h, { x, z, y: 0, a: p.a }); }
  const mark = own(new THREE.Mesh(new THREE.RingGeometry(.52, .7, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: p.col, transparent: true, opacity: .95, depthWrite: false }))); mark.renderOrder = 2; c.g.add(mark); p.mark = mark;
  if (c.two) { p.tag = c.tag(''); p.tag.classList.add('duo', 'd' + i); p.tag.textContent = p.name; }
  p.heart = on => { if (p.on === on) return; p.on = on; if (!p.tag) { p.tag = c.tag(''); p.tag.classList.add('duo', 'hp'); } p.tag.innerHTML = (c.two ? '<span></span>' : '') + (on ? c.icon('heart') : ''); if (c.two) p.tag.firstChild.textContent = p.name; };
  p.show = (dt, up = 2.1) => {
    const o = p.o; o.x = p.x; o.z = p.z; o.y = p.y; if (i) { o.a = p.a; o.moving = p.sp > .5; o.tilt = p.tilt; c.draw(o, dt); o.m.scale.multiplyScalar(p.big * 1.12); } else { o.a = p.a; o.sp = p.sp; o.m && o.m.g.scale.setScalar(1.2 * p.big); }
    mark.position.set(p.x, .09, p.z); mark.scale.setScalar(p.big); if (p.tag) c.put(p.tag, p.x, p.y + (up + (i || tallNow() ? 0 : .6)) * p.big, p.z - (tallNow() ? i ? .5 : 1.15 : 0) * p.big, !p.hush && (c.two || p.on));
  };
  return p;
}

// 두 사람의 조종간: 화면을 반으로 나눠 저마다 자기 쪽을 밀면 움직인다. 컴퓨터에서는 WASD와 화살표
export function pads(c) {
  const S = [null, null], K = [{}, {}], el = [0, 1].map(i => { const d = document.createElement('div'); d.className = 'pad d' + i; d.innerHTML = '<i></i>'; d.hidden = true; c.ui.append(d); return d; });
  const MAP = { KeyA: [0, 'l'], KeyD: [0, 'r'], KeyW: [0, 'u'], KeyS: [0, 'd'], ArrowLeft: [1, 'l'], ArrowRight: [1, 'r'], ArrowUp: [1, 'u'], ArrowDown: [1, 'd'] }, key = v => e => { const q = MAP[e.code]; if (q) K[q[0]][q[1]] = v; }, kd = key(1), ku = key(0); addEventListener('keydown', kd); addEventListener('keyup', ku);
  const side = (x, y) => tallNow() ? +(y < SCR.h / 2) : +(x > SCR.w / 2);
  return {
    down(x, y, id) { const i = side(x, y); if (S[i]) return; S[i] = { id, x, y, dx: 0, dy: 0 }; el[i].hidden = false; el[i].style.left = x + 'px'; el[i].style.top = y + 'px'; el[i].firstChild.style.transform = ''; },
    drag(x, y, id) { const i = S.findIndex(q => q?.id === id); if (i < 0) return; const q = S[i]; let dx = (x - q.x) / 46, dy = (y - q.y) / 46; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } q.dx = dx; q.dy = dy; el[i].firstChild.style.transform = `translate(${dx * 34}px,${dy * 34}px)`; },
    up(id) { const i = S.findIndex(q => q?.id === id); if (i >= 0) { S[i] = null; el[i].hidden = true; } },
    at(i) { const q = S[i], k = K[i]; return { x: (q?.dx || 0) + (k.r || 0) - (k.l || 0), y: (q?.dy || 0) + (k.d || 0) - (k.u || 0) }; },
    dispose() { removeEventListener('keydown', kd); removeEventListener('keyup', ku); },
  };
}

// 두 사람에게 저마다 바로 보이게 외치기. b가 없으면 같은 말
export function call(c, a, b = a) {
  if (!c.two || !tallNow()) return a && shout(c, a); c.ui.querySelectorAll('.half').forEach(e => e.remove());
  [a, b].forEach((t, i) => { if (!t) return; const w = document.createElement('div'); w.className = 'half h' + i; const d = document.createElement('div'); d.className = 'cnt small pop'; d.textContent = t; bigFit(d, t); w.append(d); c.ui.append(w); setTimeout(() => w.remove(), 950); });
}
// 셋 둘 하나: 마주 앉았을 때는 두 사람에게 저마다 바로 보이게
export function ready(c) {
  if (!c.two || !tallNow()) return count(c, tr('시작!')); let t = 3.2, n = 4;
  return dt => { if (t <= 0) return false; t -= dt; const k = Math.max(0, Math.ceil(t)); if (k < n) { n = k; call(c, k ? '' + k : tr('시작!')); k ? c.sfx.note(72, .15) : c.sfx.cheer(); } return t > 0; };
}
// 점수판: 둘이 할 때는 저마다 자기 앞에, 혼자 할 때는 위쪽 알약에
export function board(c) {
  if (!c.two) return (a, b, unit = '') => c.num(`<span class="duo d0">${a}${unit}</span><span class="vsep">:</span><span class="duo d1">${b}${unit}</span>`);
  const el = [0, 1].map(i => { const d = document.createElement('div'); d.className = 'dsc d' + i; d.innerHTML = `<span></span><b></b>`; d.firstChild.textContent = c.two.names[i]; c.ui.append(d); return d; }), was = [];
  return (a, b, unit = '') => [a, b].forEach((v, i) => { const t = v + unit; if (was[i] === t) return; const up = was[i] !== undefined && !unit; was[i] = t; const n = el[i].lastChild; n.textContent = t; if (up) { n.classList.remove('hit'); void n.offsetWidth; n.classList.add('hit'); } });
}
// 서로 부딪혔을 때 밀어내기: 부딪힌 세기를 돌려준다
export function bump(p, q, r, e = .8, mp = 1, mq = 1) {
  let dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d >= r) return 0; if (d < 1e-3) { dx = 1; dz = 0; d = 1; } dx /= d; dz /= d; const o = r - Math.min(d, r), s = mp + mq; p.x -= dx * o * mq / s; p.z -= dz * o * mq / s; q.x += dx * o * mp / s; q.z += dz * o * mp / s;
  const vn = (p.vx - q.vx) * dx + (p.vz - q.vz) * dz; if (vn <= 0) return 0; const j = (1 + e) * vn / s; p.vx -= dx * j * mq; p.vz -= dz * j * mq; q.vx += dx * j * mp; q.vz += dz * j * mp; return vn;
}
export const away = (x, z, l, r) => l.every(q => Math.hypot(q.x - x, q.z - z) > r);
export const pushTo = (p, vx, vz, k, dt) => { p.vx = ease(p.vx, vx, k, dt); p.vz = ease(p.vz, vz, k, dt); };
export { clamp };
