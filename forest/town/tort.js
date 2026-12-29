// 거북 할아버지: 박물관을 등딱지 속에 품고 삼백 년째 엎드려 있는 커다란 거북. 겉모습, 얼굴, 등딱지 무늬
import * as THREE from '../vendor/three.module.min.js';
import { Clay, SHAPES, finely } from '../models.js';
const { sin: S, cos: C, PI, min, max, abs, hypot } = Math, TAU = PI * 2, X = PI / 2, GOLD = '#ffd24a', INK = '#3a2a33', CREAM = '#fff6ec', WOOD = '#c98f5e', WOOD2 = '#a8703f', G1 = '#5fb356', G2 = '#7cc668';
const ring = (n, f, o = 0) => { for (let k = 0; k < n; k++) f(k / n * TAU + o, k); }, make = (f, k = 1) => finely(() => { const b = new Clay(); f(b); return b.build(); }, k);
export const SKIN = '#b9c787', SKIN2 = '#a3b56f', SKIN3 = '#d3dca6';

/* ---------- 등딱지: 판 한 장 한 장이 볼록하고 나이테가 있다 ---------- */
const PLATE = (() => { const L = []; for (const [z, w] of [[-.86, 1], [-.46, 1], [0, 1], [.46, 1], [.86, 1]]) L.push([0, z * .96, w]); for (const s of [-1, 1]) for (const z of [-.62, -.2, .23, .64]) L.push([s * .56, z, 1]); ring(18, a => L.push([C(a) * .955, S(a) * .955, .74]), .17); return L.map(([x, z, w]) => { const q = min(.999, hypot(x, z)), y = Math.sqrt(max(0, 1 - q * q)); return [x, y, z, w]; }); })();
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, smooth = (a, b, v) => { v = min(1, max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const TONE = [['#d2965a', '#f3cb94', '#a06a3e'], ['#a9b56c', '#d6e0a6', '#75823f'], ['#cf8560', '#f0b896', '#9a5a3e']].map(t => t.map(rgb)), GROOVE = rgb('#7a5236'), MOSS = rgb('#86bf5c');
// 방향 [x,y,z]에서 가장 가까운 판과, 판 가장자리까지의 거리
function plate(x, y, z) { let a = 9, b = 9, k = 0; for (let i = 0; i < PLATE.length; i++) { const [u, v, w, s] = PLATE[i], d = hypot(x - u, y - v, z - w) / s; if (d < a) { b = a; a = d; k = i; } else if (d < b) b = d; } return [k, a, b - a]; }
const plateTint = (k, dome, band, g, edge) => { const T = TONE[(k * 7) % 3]; return mix3(GROOVE, mix3(T[2], mix3(T[0], T[1], dome * .75 + band * .16), smooth(.04, .2, g)), edge); };
export const shellGeo = (rx, ry, rz, nu = 150, nv = 58, moss = 1) => {
  const P = [], K = [], I = [], at = (u, v) => { const a = u / nu * TAU, e = v / nv * X, x = C(a) * C(e), y = S(e), z = S(a) * C(e), [k, d, g] = plate(x, y, z), rim = k >= 13, edge = smooth(0, .15, g), dome = 1 - smooth(0, .42, d), band = .5 + .5 * C(d * 46), h = 1 + edge * (.035 + dome * (rim ? .012 : .05)) + band * .006 * edge; let c = plateTint(k, dome, band, g, edge); const m = moss * smooth(.86, .97, y + .05 * S(a * 5) + .03 * S(a * 11)); c = mix3(c, MOSS, m * .9); const sh = .86 + .14 * y; P.push(x * rx * h, y * ry * h, z * rz * h); K.push(c[0] * sh, c[1] * sh, c[2] * sh); };
  for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) at(u, v); for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const a = v * (nu + 1) + u, b = a + nu + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; for (let v = 0; v <= nv; v++) { const a = v * (nu + 1), b = a + nu, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } return g;
};

// 박물관 안에서 보이는 지붕: 길게 이어진 등딱지. x0~x1, 앞 아래가 [y0, z0]이고 뒤로 둥글게 넘어간다
export const roofGeo = (x0, x1, y0, z0, d = 2.7) => {
  const w = x1 - x0, nu = Math.round(w * 9), nv = 40, P = [], K = [], I = [], A = 3.6, SEED = []; for (let k = 0; k * 1.5 < w + 1.5; k++) SEED.push([x0 + k * 1.5, .2, .62]); for (let k = 0; k * 3 < w + 3; k++) SEED.push([x0 + k * 3, 1.42, 1]); for (let k = 0; k * 3 < w + 3; k++) SEED.push([x0 + 1.5 + k * 3, 2.95, 1]);
  for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) { const x = x0 + u / nu * w, e = v / nv * X, t = v / nv * A, H = 2.3 + 1.1 * S((x - x0) / w * PI); let a = 9, b = 9, k = 0; for (let i = 0; i < SEED.length; i++) { const q = SEED[i]; if (abs(q[0] - x) > 3.4) continue; const D = hypot(q[0] - x, q[1] - t) / q[2]; if (D < a) { b = a; a = D; k = i; } else if (D < b) b = D; } const g = (b - a) / 3, rim = SEED[k][2] < 1, edge = smooth(0, .15, g), dome = 1 - smooth(0, .42, a / 3.2), band = .5 + .5 * C(a * 15), n = edge * (.16 + dome * (rim ? .05 : .22)) + band * .02 * edge, c = plateTint(k, dome, band, g, edge), sh = .84 + .16 * S(e); P.push(x, y0 + H * S(e) + n * S(e), z0 - d * (1 - C(e)) + n * C(e)); K.push(c[0] * sh, c[1] * sh, c[2] * sh); }
  for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const a = v * (nu + 1) + u, b = a + nu + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
};

/* ---------- 얼굴 ---------- */
// 고개의 뿌리가 [0,0,0]. 목이 앞으로 나와 얼굴은 [0, .62, .95] 둘레에 있다
const F = [0, .7, 1.02];
const WIRE = new THREE.TorusGeometry(1, .095, 10, 36);
const headB = b => {
  const [x, y, z] = F;
  b.limb(SKIN2, [[0, -.12, -.35, .4], [0, .08, .22, .36], [0, .38, .62, .34], [0, .6, .86, .4]], 22, 16); for (const [v, w, r] of [[.02, .1, .375], [.18, .36, .36], [.36, .58, .35]]) b.add('ring', SKIN3, [0, v, w], [r, r, .5], [.75, 0, 0]);
  b.add('ball', SKIN, [x, y, z], [.66, .6, .6]).add('ball', SKIN, [x, y - .16, z + .22], [.52, .38, .48]).add('ball', SKIN3, [x, y - .3, z + .2], [.44, .24, .42]);
  b.pair('ball', '#f0a58e', [.43, y - .1, z + .44], [.115, .08, .05], [.1, .95, 0]);
  b.pair('bit', '#7d8a52', [.07, y - .02, z + .7], [.028, .022, .02]);
  // 흰 눈썹과 콧수염, 수염
  for (const e of [1, -1]) { b.limb('#fffdf8', [[e * .1, y + .4, z + .46, .05], [e * .27, y + .43, z + .45, .085], [e * .47, y + .27, z + .39, .035]], 12, 9); b.limb('#fffdf8', [[e * .02, y - .17, z + .7, .06], [e * .2, y - .22, z + .65, .085], [e * .42, y - .15, z + .5, .03]], 12, 9); }
  for (const [u, v, r] of [[0, -.5, .16], [-.16, -.43, .13], [.16, -.43, .13], [0, -.65, .11], [-.08, -.58, .1], [.08, -.58, .1]]) b.add('mid', '#fffdf8', [u, y + v, z + .46 + v * .2], [r, r * 1.15, r * .8]);
  // 머리 위에 자란 이끼와 꽃 한 송이
  b.add('mid', '#8fc764', [0, y + .55, z - .1], [.36, .12, .32]).add('mid', '#7ab852', [-.16, y + .55, z], [.18, .1, .16]).add('tube', G1, [.08, y + .72, z - .08], [.022, .26, .022]); ring(6, a => b.add('bit', '#ffffff', [.08 + C(a) * .1, y + .88 + S(a) * .1, z - .05], [.062, .062, .03])); b.add('bit', GOLD, [.08, y + .88, z - .02], .055).add('mid', G2, [.18, y + .7, z - .08], [.08, .025, .045], [0, 0, .5]);
};
// 동그란 안경 (얼굴에 점무늬 그림자가 지지 않게 따로 둔다)
const glassB = b => {
  const [, y, z] = F;
  for (const e of [1, -1]) b.add(WIRE, GOLD, [e * .245, y + .1, z + .585], [.205, .205, .205], [-.08, e * .3, 0]).limb(GOLD, [[e * .435, y + .12, z + .53, .017], [e * .62, y + .14, z + .22, .017], [e * .655, y + .1, z - .06, .017]], 8, 6); b.limb(GOLD, [[-.05, y + .12, z + .645, .018], [0, y + .15, z + .665, .018], [.05, y + .12, z + .645, .018]], 8, 6);
};
const eyeB = shut => b => { const [, y, z] = F; for (const e of [1, -1]) shut ? b.limb('#5c4a3a', [0, 1, 2, 3, 4, 5, 6].map(k => { const q = PI * (k / 6); return [e * .24 + C(q) * .1, y + .115 - S(q) * .062, z + .6 - e * C(q) * .028 + S(q) * .012, .013 + S(q) * .011]; }), 20, 8) : b.add('ball', INK, [e * .235, y + .1, z + .55], [.104, .122, .062], [0, e * .3, 0]).add('bit', '#ffffff', [e * .235 + .03, y + .145, z + .612], [.032, .036, .015]).add('bit', '#ffffff', [e * .235 - .032, y + .06, z + .606], .014); };
const mouthB = b => { const [, y, z] = F; b.add('ball', '#8a3f45', [0, y - .31, z + .62], [.13, .09, .06]).add('mid', '#f08a92', [0, y - .345, z + .655], [.08, .04, .03]); };
const memo = {}, once = (k, f) => memo[k] ??= f();
export const headGeo = () => once('head', () => make(headB, 1.3)), openGeo = () => once('open', () => make(eyeB(0), 1)), shutGeo = () => once('shut', () => make(eyeB(1), 1)), mouthGeo = () => once('mouth', () => make(mouthB, 1)), glassGeo = () => once('glass', () => make(glassB, 1));
/* 움직이는 얼굴: wake 0(쿨쿨)~1(깸). 눈을 깜빡이고, 말하면 입이 움직이고, 보는 쪽으로 고개를 돌린다 */
const AIRB = new THREE.MeshLambertMaterial({ color: '#e6f7ff', emissive: '#8fc4e6', emissiveIntensity: .35, transparent: true, opacity: .5, depthWrite: false });
export function makeHead(mat) {
  const g = new THREE.Group(), n = new THREE.Group(), add = (q, sh) => { const m = new THREE.Mesh(q, mat); m.castShadow = !!sh; n.add(m); return m; }, h = add(headGeo(), 1), o = (add(glassGeo()), add(openGeo())), s = add(shutGeo()), m = add(mouthGeo()), z = new THREE.Mesh(once('nose', () => new THREE.SphereGeometry(1, 20, 14)), AIRB); h.receiveShadow = true; n.add(z); g.add(n); let blink = 2, k = 0, yaw = 0, talk = 0, a = Math.random() * 6;
  return { g, n, puff: 0, say(t) { talk = t; }, step(dt, T, wake, look = 0, nod = 0) {
    k += ((wake ? 1 : 0) - k) * min(1, dt * 3); yaw += (look * k - yaw) * min(1, dt * 2.4); if ((blink -= dt) < 0) blink = 2 + Math.random() * 3.4; const open = k > .5 && blink > .13; o.visible = open; s.visible = !open; talk = max(0, talk - dt); const j = talk > 0 ? abs(S(T * 11)) : 0; m.visible = talk > 0 && j > .25;
    // 잘 때는 숨을 따라 콧방울이 커졌다 작아진다
    a += dt * 1.5; const p = this.puff = wake ? 0 : max(0, .5 - .5 * C(a)) * (1 - k); z.visible = p > .04; const r = .05 + p * .24; z.scale.setScalar(r); z.position.set(-.07 - r * .35, F[1] - .06, F[2] + .72 + r * .7);
    const br = S(wake ? T * 1.6 : a) * .02; n.rotation.set((1 - k) * .3 + br + nod * .22 - j * .03, yaw, S(T * .9) * .02 * k + (1 - k) * .1); n.position.set(0, (1 - k) * -.2 + br * .8, 0);
  } };
}

/* ---------- 마을에서 보이는 박물관 ---------- */
export const R0 = { x: 2.2, y: 2.35, z: 1.85, h: .62, c: -.35 };
const { x: RX, y: RY, z: RZ, h: H0, c: C0 } = R0, RIB = new THREE.TorusGeometry(1, .035, 6, 24, PI);
// 거북의 몸: 배, 등딱지 테두리, 발, 꼬리, 창문, 등 위의 온실과 꽃밭
const bodyB = b => {
  b.add('ball', '#ead9a6', [0, H0 - .06, C0], [RX * .93, .5, RZ * .93]).add('ball', '#d9c488', [0, H0 - .3, C0], [RX * .8, .34, RZ * .8]); ring(26, (a, k) => b.add('mid', k % 2 ? '#e0a868' : '#cc8d52', [C(a) * RX * 1.035, H0 + .03, C0 + S(a) * RZ * 1.035], [.3, .17, .3], [0, -a, 0]));
  for (const [x, z, a] of [[1.5, 1.24, .35], [-1.62, 1.22, -.5], [1.7, -1.6, .8], [-1.7, -1.6, -.8]]) { b.limb(SKIN2, [[x * .8, .62, C0 + (z - C0) * .72, .36], [x, .36, z, .37], [x * 1.06, .16, z + .08, .36]], 12, 14); for (const q of [-.2, 0, .2]) b.add('mini', CREAM, [x * 1.06 + S(a + q * 2) * .34, .1, z + .08 + C(a + q * 2) * .34], [.085, .075, .075]); }
  b.limb(SKIN2, [[-1.75, .5, -1.1, .2], [-2.2, .4, -1.45, .13], [-2.5, .52, -1.6, .04]], 12, 10);
  // 등딱지에 난 동그란 창 둘: 물고기와 별
  for (const [e, col, rim] of [[-1, '#7fd4f5', '#4f9fd8'], [1, '#6b4fa8', '#b08cf0']]) { const p = [e * 1.36, 1.55, 1.12], r = [-.34, e * .66, 0]; b.add('ring', GOLD, p, [.4, .4, .9], r).add('ball', rim, p, [.39, .39, .07], r).add('ball', col, p, [.33, .33, .13], r); const q = [p[0] + e * .1, p[1] + .05, p[2] + .11]; if (e < 0) b.add('ball', '#ff8a4c', q, [.13, .085, .05], r).add('cone', '#ff8a4c', [q[0] - .17, q[1], q[2] - .06], [.075, .11, .04], [0, 0, -1.57]).add('bit', INK, [q[0] + .06, q[1] + .02, q[2] + .055], .018); else b.add(SHAPES.star, '#ffe27a', q, [.16, .16, .16], r); }
  const t = H0 + RY; b.add('cyl', '#e8c79a', [0, t + .06, C0], [.62, .2, .62]).add('disc', GOLD, [0, t + .17, C0], [.64, .05, .64]).add('dome', '#b5ecec', [0, t + .18, C0], [.56, .62, .56]); for (let k = 0; k < 4; k++) b.add(RIB, '#ffffff', [0, t + .18, C0], [.565, .625, .565], [0, k * PI / 4, 0]); b.add('ball', GOLD, [0, t + .84, C0], .075);
  for (const [a, r, col, s] of [[.3, .95, '#ff8fb0', 1], [1.35, 1.02, '#ffffff', .9], [2.3, .92, '#ffd24a', 1.05], [3.3, 1, '#bba4f2', .95], [4.2, .96, '#ff9f6b', 1], [5.3, 1.02, '#ffffff', 1.05]]) { const x = C(a) * r, z = S(a) * r * .84, y = H0 + RY * Math.sqrt(max(0, 1 - (x / RX) ** 2 - (z / RZ) ** 2)) * 1.05; b.add('mid', '#7ab852', [x, y + .02, C0 + z], [.2, .1, .18]).add('tube', G1, [x, y + .16, C0 + z], [.02, .24, .02]); ring(5, q => b.add('bit', col, [x + C(q) * .085 * s, y + .3 + S(q) * .085 * s, C0 + z + .02], [.06 * s, .06 * s, .03])); b.add('bit', col === '#ffd24a' ? '#ff9f45' : GOLD, [x, y + .3, C0 + z + .045], .045); }
};
// 등딱지에 난 둥근 나무 문, 문 위의 책 간판, 디딤돌
const gateB = b => {
  const z0 = 1.62; b.add('disc', WOOD2, [0, 1.2, z0 - .42], [.98, 1.1, .98], [X, 0, 0]).add('box', WOOD2, [0, .62, z0 - .42], [1.96, 1.15, 1.1]).add('disc', '#e0a970', [0, 1.2, z0 + .13], [.94, .12, .94], [X, 0, 0]).add('box', '#e0a970', [0, .62, z0 + .13], [1.88, 1.16, .12]);
  b.add('disc', CREAM, [0, 1.16, z0 + .19], [.74, .09, .74], [X, 0, 0]).add('box', CREAM, [0, .6, z0 + .19], [1.48, 1.12, .09]).add('disc', '#5fae86', [0, 1.14, z0 + .23], [.62, .1, .62], [X, 0, 0]).add('box', '#5fae86', [0, .6, z0 + .23], [1.24, 1.08, .1]).add('box', '#4b9672', [0, .86, z0 + .285], [.035, 1.7, .02]);
  for (const e of [1, -1]) b.add('disc', GOLD, [e * .29, 1.18, z0 + .285], [.17, .04, .17], [X, 0, 0]).add('disc', '#fff1b8', [e * .29, 1.18, z0 + .305], [.125, .04, .125], [X, 0, 0]).add('ball', GOLD, [e * .09, .78, z0 + .32], .05).add('box', '#6fbd95', [e * .3, .52, z0 + .285], [.36, .5, .03]);
  for (let k = 0; k < 9; k++) { const a = (k + .5) / 9 * PI; b.add('mid', k % 2 ? '#f7e3bd' : '#f2cf94', [C(a) * .87, 1.2 + S(a) * .87, z0 + .16], [.15, .15, .13]); }
  // 펼친 책 간판이 문 위 지붕에 비스듬히 앉아 있다
  b.add('box', '#e8637a', [0, 2.3, z0 - .02], [.96, .08, .56], [.62, 0, 0]); for (const e of [1, -1]) b.add('box', '#fffdf6', [e * .22, 2.36, z0 + .02], [.42, .1, .5], [.62, 0, e * .13]).add('box', '#e0cfb4', [e * .22, 2.45, z0 - .03], [.26, .02, .035], [.62, 0, e * .13]).add('box', '#e0cfb4', [e * .22, 2.39, z0 + .055], [.26, .02, .035], [.62, 0, e * .13]);
  b.add('disc', '#d8cbb8', [0, .08, z0 + .62], [.86, .16, .5]).add('disc', '#ebe0cf', [0, .15, z0 + .56], [.7, .12, .36]);
};
export const doorGeo = () => once('gate', () => make(gateB, 1)), bodyGeo = () => once('body', () => make(bodyB, 1)), hullGeo = () => once('hull', () => { const g = shellGeo(RX, RY, RZ); g.translate(0, H0, C0); return g; });
// 고개가 나오는 자리와 바라보는 쪽 [x, y, z, 각도, 크기]
export const NECK = [1.72, .72, .3, .82, .98];
