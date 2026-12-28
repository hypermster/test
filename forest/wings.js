// 등에 다는 날개: 그려 준 그림의 무늬를 날개 모양 얇은 판에 입혀 날개 뼈에 단다. 몸과 따로 돌고 팔랑거려서 머리카락이나 옷에 겹쳐 보이지 않는다.
import * as THREE from './vendor/three.module.min.js';
import { tex, worn } from './coat.js';

/* at = 그림판에서의 자리, box = 몸에서의 자리 [안쪽, 바깥쪽, 위, 아래], back = 뒤로 젖힌 정도, twist = 위아래 날개가 벌어진 정도, bow = 볼록한 정도, thick = 도톰한 정도 (fat = 자리마다의 두께), z = 등에서 떨어진 거리 */
export const WINGS = {
  butterfly: { fat: '000000000000000000000000000000000001356400000000000000468999720000000000157999999610000000025799999998500000000589999999997200000026999999999984000000269999999999961000000699999999999960000004899999999999850000016999999999999730000048999999999998500000059999999999974000000069999999965300000000069999999852000000000048999999998500000000005899999999720000000000589999999610000000000279999998500000000000058999995000000000000037999984000000000000003565447300000000000000000002630000000000000000000000000000000000000000000000000', at: [2, 8, 372, 750], box: [.019, .607, 1.336, .1505], back: .42, bow: .08, twist: .34, thick: .02, z: -.03 },
  bee: { fat: '000000000000000000000000000000000000000000000000000000234555300000000000146778999610000000004689999999730000000047999999999830000000579999999999830000005799999999999720000047999999999998500000269999999999996200000589999999999863000003799999999998620000005899999999975200000006999999987530000000005899999962000000000000589999965400000000000058999998740000000000026999999961000000000004799999973000000000000589999972000000000000169999960000000000000036887630000000000000002443100000000000000000000000000000000000000000000000000', at: [378, 8, 388, 438], box: [.019, .695, 1.097, .333], back: .24, bow: .07, twist: .3, thick: .018, z: -.03 },
};
const geos = {};
function geo(k, s) {
  return geos[k + s] ??= (() => {
    const w = WINGS[k], [x0, y0, W, H] = w.at, [a, b, t, d] = w.box, N = 20, M = 24, P = [], U = [], I = [];
    for (const f of [1, -1]) for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {      // 앞뒤 두 장이 가장자리에서 만나는 도톰한 날개
      const u = i / N, v = j / M, x = (a + (b - a) * u - .05) / Math.cos(w.back * .8), y = t + (d - t) * v - .74, r = w.back + w.twist * (.5 - v), z = w.bow * (Math.sin(u * 2.6) - .6 * u * u) - f * w.thick * w.fat[j * (N + 1) + i] / 9;
      P.push(s * (x * Math.cos(r) + z * Math.sin(r)), y, w.z - x * Math.sin(r) + z * Math.cos(r)); U.push((x0 + W * u) / 768, (y0 + H * v) / 768);
    }
    for (const f of [0, 1]) for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const o = f * (N + 1) * (M + 1) + j * (N + 1) + i, r = o + N + 1; I.push(o, r, o + 1, o + 1, r, r + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  })();
}
const trunk = Clay => geos.trunk ??= new Clay().add('ball', '#b7a7e0', [0, 0, 0], [.036, .125, .034]).add('ball', '#b7a7e0', [0, .115, -.004], [.034, .036, .034]).add('ball', '#cdbff0', [0, .02, -.012], [.024, .1, .028]).add('ball', '#d6caf5', [0, .12, -.014], [.022, .024, .026]).build();
/* 새로 만든 등 장식은 backs.js가 여기에 넣어 둔다 (서로 부르며 꼬이지 않게) */
export const MORE = {};
export function wings(m, L, Clay) {
  const k = L.back, fit = m.userData.coat?.fit; if (!(WINGS[k] || MORE[k]) || !fit) return; const pull = L.hair === 'long' ? .62 : .42, B = m.bones, eye = new THREE.Vector3(), inv = new THREE.Matrix4(), mats = [];
  const paint = (o, near = 0) => { const M = worn(fit, near, new THREE.MeshBasicMaterial({ toneMapped: false, ...o })); mats.push(M); return M; };
  const on = (g, mat, bone, tick) => { const o = new THREE.Mesh(g, mat); o.userData.worn = true; o.frustumCulled = false; o.castShadow = true; o.onBeforeRender = (r, s, cam) => { eye.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv.copy(m.matrixWorld).invert()); mat.userData.near(Math.max(0, -eye.z / Math.hypot(eye.x, eye.z)) * pull); mat.userData.aim(cam); tick?.(o); };      // 뒤에서 볼 때는 그림처럼 머리카락과 치마보다 앞에 보인다
    B[bone].add(o); return o; }, off = (o, x, y, z, bone = 'chest') => { const a = B[bone].userData.at; o.position.set(x - a.x, y - a.y, z - a.z); return o; };
  if (MORE[k]) MORE[k]({ L, on, off, paint, B }); else {
    const M = paint({ map: tex('wings'), side: THREE.DoubleSide, alphaTest: .5, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }); on(geo(k, 1), M, 'wingL'); on(geo(k, -1), M, 'wingR');
    if (k === 'butterfly') off(on(trunk(Clay), paint({ vertexColors: true }, .01), 'chest'), 0, .725, -.19);
  }
  const C = m.userData.coat, t0 = C.tint; C.tint = c => { t0(c); for (const M of mats) M.color.set(c); };
}
