// 친구들의 벌린 입: 그려진 작은 입 위에 덧대어, 말할 때는 오물오물 웃을 때는 활짝 벌어진다. 부리가 있는 친구(오리, 펭귄)는 없다
import * as THREE from './vendor/three.module.min.js';
import { worn } from './coat.js';
const { sin, cos, min, max, abs, PI, random } = Math;
/* 눈에서 아래로 얼마나 내려온 곳인지 */
const AT = { rabbit: .098, deer: .155, fox: .112, cat: .102, turtle: .1, squirrel: .14, hedgehog: .104, bear: .135, puppy: .166, seal: .152, sheep: .13, unicorn: .168, hamster: .135 };
let G = null;
function shape() {
  if (G) return G; const P = [], C = [], c = new THREE.Color(), lip = (w, h, dy, z, col, cut = -9) => { c.set(col); const L = [], N = 26; for (let i = 0; i <= N; i++) { const x = -1 + 2 * i / N; L.push([x * w, .014 * x * x + dy, 0]); } for (let i = 1; i < N; i++) { const a = i / N * PI; L.push([cos(a) * w, dy + .014 * (1 - sin(a)) - sin(a) * h, 0]); } for (const q of L) q[1] = min(q[1], cut > -9 ? cut + .008 * (1 - (q[0] / w) ** 2) : 9); const m = [0, dy - h * .45]; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; P.push(m[0], m[1], z, b[0], b[1], z, a[0], a[1], z); for (let k = 0; k < 3; k++) C.push(c.r, c.g, c.b); } };
  lip(.076, .088, .005, 0, '#4b2322'); lip(.069, .079, .001, .002, '#a2414d'); lip(.056, .073, -.003, .004, '#ff9dad', -.046);
  G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.computeVertexNormals(); return G;
}
export const hasMouth = k => !!AT[k];
/* 친구의 몸 m 에 입을 단다. 처음 벌릴 때 한 번만 만들고, 몸을 치울 때(coat.dispose) 같이 치운다 */
export function mouthOf(m, kind) {
  const u = m.userData; if (u.mouth !== undefined) return u.mouth; const e = m.bones?.eyeL?.userData.at, h = m.bones?.head, coat = u.coat; if (!AT[kind] || !e || !h || !coat?.fit) return u.mouth = null;
  const q = u.mouth = new THREE.Mesh(shape(), worn(coat.fit, .1, new THREE.MeshBasicMaterial({ vertexColors: true }))), y = h.userData.at.y, z = h.userData.at.z; q.position.set(0, e.y - AT[kind] - y, e.z + .09 - z); q.visible = false; q.frustumCulled = false; q.castShadow = q.receiveShadow = false; q.onBeforeRender = (r, sc, cam) => q.material.userData.aim(cam); h.add(q);
  const off = coat.dispose; coat.dispose = () => { q.material.dispose(); off(); }; return q;
}
/* 얼마나 벌렸는지 (0 다문 입, 1 활짝) */
export function gape(m, kind, k) { if (k <= .05 && !m.userData.mouth) return; const q = mouthOf(m, kind); if (!q) return; q.visible = k > .05; if (q.visible) q.scale.set(.78 + .3 * k, .12 + .95 * k, 1); }
export const speak = (a, sec) => { if (a) { a.gab = min(1.9, sec * .7); a.gabP = random() * 9; } };
/* 마을 친구의 입: 말풍선이 뜨면 잠깐 오물오물, 폴짝 뛰거나 신나면(a.joy) 활짝. a.lips = 놀이가 직접 움직이는 입 */
export function chat(a, dt) {
  if (a.lips || !AT[a.kind]) return; const s = a.say || 0; if (s > (a.said0 || 0) + .05) speak(a, s); a.said0 = s; a.gab = max(0, (a.gab || 0) - dt); a.joy = max(0, (a.joy || 0) - dt);
  const to = a.joy > 0 || a.hop > .1 ? .85 : a.gab > 0 ? .18 + .62 * abs(sin(a.t * 8.5 + a.gabP) * cos(a.t * 3.1 + a.gabP)) : 0; if (!to && !a.gape) return; a.gape = (a.gape || 0) + (to - (a.gape || 0)) * min(1, dt * 17); if (!to && a.gape < .05) a.gape = 0; gape(a.m, a.kind, a.gape);
}
