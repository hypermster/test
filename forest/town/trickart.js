// 재롱을 여러 가지 알게 되면 받는 꾸미기 선물: 별별 재롱 공, 발바닥 방석, 고슴도치 꽃 화분, 꼬마 재롱 극장
import * as THREE from '../vendor/three.module.min.js';
import { SHAPES } from '../models.js';
const { sin, cos, PI, sqrt, acos } = Math, TAU = PI * 2, PETAL = ['#ff8fb0', '#ffd24a', '#ffffff', '#b79af0', '#ff9a6b', '#8fd4f5'];
/* 수박처럼 쪼갠 공과 부챗살 지붕: 조각마다 빛깔이 다르다 */
const wedges = (b, n, cols, geo, pos, rot, s = 1) => { for (let k = 0; k < n; k++) b.add(geo(k / n * TAU, TAU / n), cols[k % cols.length], pos, [s, s, s], rot); };
const bloom = (b, x, y, z, nx, ny, nz, r, col) => {
  const N = new THREE.Vector3(nx, ny, nz).normalize(), U = new THREE.Vector3(0, 1, 0).cross(N); if (U.lengthSq() < .01) U.set(1, 0, 0); U.normalize(); const W = N.clone().cross(U), E = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(U, W, N));
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + x * 9; b.add('mini', col, [x + (U.x * cos(a) + W.x * sin(a)) * r * .62, y + (U.y * cos(a) + W.y * sin(a)) * r * .62, z + (U.z * cos(a) + W.z * sin(a)) * r * .62], [r * .46, r * .46, r * .24], [E.x, E.y, E.z]); }
  b.add('mini', col === '#ffd24a' ? '#ff9a4d' : '#ffd24a', [x + N.x * r * .16, y + N.y * r * .16, z + N.z * r * .16], [r * .32, r * .32, r * .24], [E.x, E.y, E.z]);
};
export const GIFTS = {
  ball: b => {
    b.add(new THREE.CylinderGeometry(.56, .7, .46, 40), '#ff7f9f', [0, .27, 0]).add('ring', '#ffd24a', [0, .05, 0], [.7, .7, .42], [PI / 2, 0, 0]).add('ring', '#ffd24a', [0, .5, 0], [.56, .56, .4], [PI / 2, 0, 0]).add(new THREE.CylinderGeometry(.54, .54, .05, 40), '#fff6ea', [0, .51, 0]);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; b.add(SHAPES.star, k % 2 ? '#fff6ea' : '#ffe27a', [sin(a) * .64, .27, cos(a) * .64], [.13, .13, .07], [-.29 * cos(a), a, .29 * sin(a) * 0]); }
    wedges(b, 6, ['#ff6f7d', '#fffaf2', '#ffc93b', '#fffaf2', '#5fb8f0', '#fffaf2'], (s, l) => new THREE.SphereGeometry(.5, 6, 20, s, l), [0, 1.0, 0], [.38, .3, -.3]);
    const T = new THREE.Vector3(0, .5, 0).applyEuler(new THREE.Euler(.38, .3, -.3)); b.add('mid', '#ff8fb0', [T.x * .98, 1 + T.y * .98, T.z * .98], [.1, .035, .1], [.38, .3, -.3]);
  },
  paw: b => {
    b.add('ball', '#ffd9e4', [0, .2, .2], [.86, .25, .7]).add('ring', '#ff9fb9', [0, .17, .2], [.86, .7, .32], [PI / 2, 0, 0]);
    for (const [x, z, a] of [[-.68, -.42, .5], [-.25, -.7, .16], [.25, -.7, -.16], [.68, -.42, -.5]]) b.add('ball', '#ffd9e4', [x, .19, z], [.29, .2, .34], [0, a, 0]).add('ring', '#ff9fb9', [x, .16, z], [.29, .34, .26], [PI / 2, 0, -a]).add('mid', '#ff8fae', [x, .345, z + .02], [.155, .06, .19], [0, a, 0]);
    b.add('ball', '#ff8fae', [0, .405, .26], [.42, .075, .3]).pair('mid', '#ff8fae', [.24, .4, .38], [.22, .075, .2]).add('mid', '#ff8fae', [0, .41, .1], [.24, .07, .18]);
    b.add(SHAPES.heart, '#ffffff', [0, .482, .27], [.15, .15, .04], [-PI / 2, 0, 0]);
  },
  hog: b => {
    b.add('disc', '#c98f5a', [0, .06, 0], [1.02, .12, 1.02]).add('ring', '#ffe0b0', [0, .12, 0], [1, 1, .45], [PI / 2, 0, 0]).add('disc', '#8fce63', [0, .125, 0], [.94, .04, .94]);
    b.add('ball', '#6fb552', [0, .68, -.12], [.72, .6, .74]).add('ball', '#ffe9cf', [0, .56, .36], [.5, .43, .42]).add('ball', '#ffe9cf', [0, .32, .2], [.5, .24, .46]).add('mid', '#ffe0bd', [0, .5, .7], [.2, .15, .17]).add('mid', '#4a2f2a', [0, .55, .87], [.085, .07, .06]).pair('mid', '#33232a', [.23, .66, .7], [.062, .085, .045]).pair('mini', '#ffffff', [.215, .69, .74], .024).pair('mid', '#ffb3b8', [.36, .52, .63], [.095, .06, .05]).pair('mid', '#e8bd96', [.4, .92, .26], [.14, .14, .08], [0, .4, 0]).pair('mid', '#ffc9bf', [.41, .915, .325], [.085, .085, .04], [0, .4, 0]).add('smile', '#6a4038', [0, .435, .85], [.075, .06, .06], [0, 0, PI]).pair('mid', '#f2cfa6', [.27, .17, .56], [.15, .09, .18]);
    /* 가시 대신 잎과 꽃 */
    const n = 92; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 1.35, r = sqrt(1 - y * y), a = i * 2.39996, x = cos(a) * r, z = sin(a) * r; if (z > .42 && y < .86 || z > .2 && y < .25 || y < -.25) continue; const px = x * .72, py = .68 + y * .6, pz = -.12 + z * .74, big = i % 3 === 0; if (big) bloom(b, px * 1.16, py + y * .11, pz + z * .12, x, y + .15, z, .17, PETAL[i / 3 % 6 | 0]); else { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, z - .25).normalize())); b.add('cone', i % 2 ? '#8fd45f' : '#57a548', [px * 1.1, py + y * .07, pz + z * .07], [.075, .26, .05], [e.x, e.y, e.z]); } }
  },
  tent: b => {
    b.add('disc', '#d99a5c', [0, .09, 0], [1.42, .18, 1.2]).add('disc', '#f4cf9a', [0, .19, 0], [1.34, .05, 1.12]).add('disc', '#ff9fb4', [0, .22, .06], [.86, .03, .68]).add('disc', '#fff3dc', [0, .235, .06], [.7, .02, .53]).add(SHAPES.star, '#ffd24a', [0, .245, .06], [.3, .3, .02], [-PI / 2, 0, 0]);
    for (let k = 0; k < 11; k++) { const a = PI * 1.12 + (k / 10) * PI * .76 + PI, x = -cos(a) * 1.12, z = -.02 - Math.abs(sin(a)) * .86; b.limb(k % 2 ? '#7d6be0' : '#9384ee', [[x, .2, z, .155, .075], [x, 1.1, z, .14, .06], [x, 1.95, z, .15, .07]], 8, 9); }
    b.add(new THREE.CylinderGeometry(1.1, 1.1, 1.8, 26, 1, true, PI * .53, PI * .94).scale(1, 1, .79), '#6a58cc', [0, 1.1, -.03]).add(new THREE.CylinderGeometry(1.08, 1.08, 1.8, 26, 1, true, PI * .53, PI * .94).scale(-1, 1, .79), '#6a58cc', [0, 1.1, -.03]);
    for (const s of [1, -1]) { b.limb('#fff6ea', [[s * 1.2, .16, .36, .062], [s * 1.2, 1.1, .36, .055], [s * 1.2, 2.0, .36, .062]], 10, 10).add('mid', '#ffd24a', [s * 1.2, .26, .36], [.1, .08, .1]); for (let k = 0; k < 4; k++) b.limb(k % 2 ? '#ff6f8d' : '#ff8fa6', [[s * (1.08 - k * .1), 1.95, .3, .07, .06], [s * (1.1 - k * .055), 1.35, .32, .06, .05], [s * (1.12 - k * .012), 1.0, .33, .035, .035], [s * (1.12 - k * .035), .6, .32, .055, .045], [s * (1.12 - k * .055), .26, .31, .07, .05]], 14, 8); b.add('ring', '#ffd24a', [s * 1.11, 1.0, .33], [.09, .07, .3], [PI / 2, 0, 0]); }
    wedges(b, 14, ['#ff7f9f', '#fff6ea'], (s, l) => new THREE.CylinderGeometry(.07, 1.5, .82, 5, 5, true, s, l).scale(1, 1, .86), [0, 2.44, -.12]);
    b.add(new THREE.CylinderGeometry(1.47, 1.47, .03, 42).scale(1, 1, .86), '#ffe3ea', [0, 2.05, -.12]);
    for (let k = 0; k < 28; k++) { const a = (k + .5) / 28 * TAU; b.add('mid', (k >> 1) % 2 ? '#fff6ea' : '#ff7f9f', [sin(a) * 1.49, 2.0, -.12 + cos(a) * 1.28], [.165, .13, .05], [0, a, 0]); if (k % 2) b.add('mini', '#fff0a0', [sin(a) * 1.55, 2.09, -.12 + cos(a) * 1.34], [.062, .062, .062]); }
    b.add('cyl', '#ffd24a', [0, 2.94, -.12], [.03, .22, .03]).add(SHAPES.star, '#ffd24a', [0, 3.2, -.12], [.26, .26, .12]);
    b.add('ring', '#ffb04d', [-.42, .74, -.16], [.42, .42, .42]).add('cyl', '#fff6ea', [-.42, .29, -.16], [.04, .14, .04]); wedges(b, 6, ['#5fb8f0', '#fffaf2', '#ffc93b', '#fffaf2', '#ff6f7d', '#fffaf2'], (s, l) => new THREE.SphereGeometry(.24, 5, 12, s, l), [.46, .47, -.02], [.4, 0, -.4]);
  },
};
