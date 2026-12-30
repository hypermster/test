// 진짜 차처럼 반짝이는 옛날식 오픈카: 칠, 크롬, 고무, 가죽, 유리를 저마다 다르게 비치게 한다 (PBR).
import { THREE, clamp, mix } from './kit.js';
const { sin, cos, PI, abs, sign, max, min, pow, hypot } = Math, C = new THREE.Color(), V = (x, y, z) => new THREE.Vector3(x, y, z);
// 겉면: [거칠기, 쇠붙이, 투명한 칠, 스스로 빛남]
const PAINT = [.34, .22, 1, 0], CHROME = [.09, 1, 0, 0], RUBBER = [.86, 0, 0, 0], HIDE = [.55, 0, .18, 0], GLOW = [.4, 0, 0, 1], WOOD = [.42, 0, .8, 0], MATTE = [.7, 0, 0, 0];
class Body {
  constructor() { this.p = []; this.c = []; this.m = []; this.i = []; }
  // 점의 그물: rows[j][k] = [x, y, z]. col, mat은 값이거나 (j, k) => 값. 두 겹 겉면은 재질에서 처리한다
  net(rows, col, mat, flip = false, shut = false) {
    const base = this.p.length / 3, W = rows[0].length, f = typeof col === 'function' ? col : () => col, g = typeof mat[0] === 'number' ? () => mat : mat;
    rows.forEach((r, j) => r.forEach((q, k) => { this.p.push(...q); C.set(f(j, k)); this.c.push(C.r, C.g, C.b); this.m.push(...g(j, k)); }));
    for (let j = 0; j < rows.length - 1; j++) for (let k = 0; k < (shut ? W : W - 1); k++) { const a = base + j * W + k, b = base + j * W + (k + 1) % W, c = a + W, d = b + W; flip ? this.i.push(a, c, b, b, c, d) : this.i.push(a, b, c, b, d, c); }
    return this;
  }
  // 이미 있는 모양 붙이기
  add(geo, col, mat, pos = [0, 0, 0], size = 1, rot = [0, 0, 0]) {
    const s = Array.isArray(size) ? V(...size) : V(size, size, size), M = new THREE.Matrix4().compose(V(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), s), base = this.p.length / 3, P = geo.attributes.position, q = V(), odd = s.x * s.y * s.z < 0; C.set(col);
    for (let k = 0; k < P.count; k++) { q.fromBufferAttribute(P, k).applyMatrix4(M); this.p.push(q.x, q.y, q.z); this.c.push(C.r, C.g, C.b); this.m.push(...mat); }
    const I = geo.index ? geo.index.array : Array.from({ length: P.count }, (_, k) => k); for (let k = 0; k < I.length; k += 3) odd ? this.i.push(base + I[k], base + I[k + 2], base + I[k + 1]) : this.i.push(base + I[k], base + I[k + 1], base + I[k + 2]); return this;
  }
  pair(geo, col, mat, [x, y, z], size = 1, [rx, ry, rz] = [0, 0, 0]) { return this.add(geo, col, mat, [x, y, z], size, [rx, ry, rz]).add(geo, col, mat, [-x, y, z], size, [rx, -ry, -rz]); }
  tube(pts, r, col, mat, seg = 24, sides = 8) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => V(...q))), seg, r, sides); this.add(g, col, mat); g.dispose(); return this; }
  build() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.m, 4)); g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere(); g.userData.less = Object.assign([0, this.i.length], { n: this.i.length, e: 1e9 }); return g;      /* 그림자는 성긴 모양으로 (look/less.js) */
  }
}
const ball = new THREE.SphereGeometry(1, 14, 10), bit = new THREE.SphereGeometry(1, 8, 6), nub = new THREE.SphereGeometry(1, 5, 3), half = new THREE.SphereGeometry(1, 16, 5, 0, PI * 2, 0, PI / 2), ring = new THREE.TorusGeometry(1, .16, 6, 22), rod = new THREE.CylinderGeometry(1, 1, 1, 7), slab = new THREE.BoxGeometry(1, 1, 1);
const S = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// 앞뒤로 자른 면: [z, 반너비, 아래, 허리선, 꼭대기]
const CUT = [[-1.37, .1, .42, .47, .5], [-1.33, .24, .36, .5, .585], [-1.22, .37, .3, .54, .67], [-1.05, .5, .26, .59, .74], [-.86, .59, .24, .63, .785], [-.72, .625, .235, .65, .8], [-.6, .64, .23, .665, .8], [-.3, .645, .23, .675, .8], [.05, .64, .23, .68, .8], [.32, .61, .23, .68, .805], [.42, .585, .23, .68, .815], [.55, .54, .235, .67, .81], [.74, .46, .24, .65, .79], [.95, .36, .25, .61, .76], [1.12, .3, .27, .58, .72], [1.24, .235, .29, .55, .67], [1.3, .16, .33, .52, .6]];
const cutAt = z => { let k = 0; while (k < CUT.length - 2 && CUT[k + 1][0] < z) k++; const a = CUT[k], b = CUT[k + 1], t = clamp((z - a[0]) / (b[0] - a[0]), 0, 1), h = S(0, 1, t) * .4 + t * .6; return a.map((v, i) => i ? mix(v, b[i], h) : z); };
export function carBody(paint, dark, hide = '#c98d5e') {
  const b = new Body(), K = 30, Z = []; for (let z = -1.37; z < 1.3; z += .075) Z.push(z); Z.push(1.3); for (const z of [-.625, -.6, .315, .34]) Z.push(z); Z.sort((x, y) => x - y);
  /* 몸통: 배 밑에서 옆을 지나 등으로. 탈 자리는 가죽으로 움푹하다 */
  const seat = z => z > -.62 && z < .33, line = (z, k) => {
    const [, w, y0, h, t] = cutAt(z), u = k / K * 2 - 1, e = abs(u), s = sign(u);
    if (e > .62) { const q = (e - .62) / .38; return [s * w * mix(1, .8, pow(q, 2.4)), mix(h, y0, 1 - pow(1 - q, 1.3)), z]; }        /* 옆 */
    if (seat(z)) { if (e > .48) { const q = (.62 - e) / .14; return [s * mix(w, w - .035, q), h + sin(q * PI / 2) * .055, z]; } const q = (.48 - e) / .48, d = S(0, .16, q); return [s * (w - .035) * mix(1, .92, d) * (q < .16 ? 1 : 1 - (q - .16) / .84), mix(h + .055, .4, d), z]; }
    const a = e / .62 * PI / 2; return [s * w * pow(sin(a), .82), h + (t - h) * pow(cos(a), .8), z];
  };
  b.net(Z.map(z => Array.from({ length: K + 1 }, (_, k) => line(z, k))), (j, k) => { const e = abs(k / K * 2 - 1); return seat(Z[j]) && e < .475 ? hide : e > .95 ? dark : paint; }, (j, k) => seat(Z[j]) && abs(k / K * 2 - 1) < .475 ? HIDE : PAINT);
  /* 바퀴 덮개: 앞에서 불룩 솟아 발판으로 흘러내린다 */
  const arch = (pts, n = 20) => { const cv = new THREE.CatmullRomCurve3(pts.map(([z, y]) => V(0, y, z))), W = pts.map(q => q[2] ?? 1), out = []; for (let j = 0; j <= n; j++) { const t = j / n, p = cv.getPoint(t), d = cv.getTangent(t), f = t * (pts.length - 1), i = min(pts.length - 2, f | 0), w = mix(W[i], W[i + 1], f - i); out.push([p, d, w]); } return out; };
  for (const s of [1, -1]) for (const [pts, x0] of [[[[1.27, .27, .5], [1.24, .45, .86], [1.1, .64, 1], [.86, .745, 1.04], [.62, .7, 1.04], [.42, .53, 1], [.26, .37, .96], [.12, .296, .9], [.02, .284, .84]], .66], [[[-.14, .284, .84], [-.22, .3, .9], [-.33, .385, .95], [-.44, .56, 1], [-.62, .73, 1.06], [-.82, .76, 1.08], [-1.04, .67, 1.04], [-1.2, .5, .92], [-1.29, .33, .6]], .66]]) {
    const A = arch(pts), M = 10; b.net(A.map(([p, d, w], j) => Array.from({ length: M + 1 }, (_, k) => { const u = k / M * 2 - 1, e = abs(u), t = j / (A.length - 1), up = -(.075 * pow(e, 3.2) + (e > .9 ? .05 * (e - .9) / .1 : 0)) * (.12 + .88 * S(0, .16, t) * S(0, .16, 1 - t)); return [s * (x0 + u * .2 * w), p.y - d.z * up + .012, p.z + d.y * up]; })), paint, PAINT, s > 0);
  }
  /* 발판, 크롬 줄 */
  b.pair(slab, '#2b2a30', RUBBER, [.7, .262, -.06], [.24, .035, .42]).pair(rod, '#ffffff', CHROME, [.8, .262, -.06], [.02, .46, .02], [PI / 2, 0, 0]);
  /* 앞 얼굴: 그릴, 등불, 범퍼 */
  { const R = .245, g = [.175, R]; b.add(ball, '#15161b', MATTE, [0, .475, 1.27], [.165, R - .02, .05]).add(ring, '#ffffff', CHROME, [0, .475, 1.295], [g[0], g[1], .2]); for (let k = -3; k <= 3; k++) { const x = k * .043, h = R * Math.sqrt(1 - pow(x / .18, 2)); b.add(rod, '#ffffff', CHROME, [x, .475, 1.318], [.0095, h * 1.86, .0095]); } }
  b.pair(rod, '#ffffff', CHROME, [.34, .56, 1.06], [.018, .2, .018], [0, 0, .5]).pair(ball, '#ffffff', CHROME, [.4, .665, 1.06], [.118, .118, .15]).pair(ring, '#ffffff', CHROME, [.4, .665, 1.135], [.113, .113, .12]).pair(ball, '#fff1c9', GLOW, [.4, .665, 1.135], [.1, .1, .045]);
  for (const [z, s] of [[1.45, 1], [-1.47, -1]]) { b.tube([[-.8, .345, z - s * .2], [-.72, .345, z - s * .05], [-.4, .345, z], [0, .345, z + s * .02], [.4, .345, z], [.72, .345, z - s * .05], [.8, .345, z - s * .2]], .036, '#ffffff', CHROME, 22, 7); b.pair(rod, '#ffffff', CHROME, [.3, .345, z - s * .1], [.022, .2, .022], [PI / 2, 0, 0]).pair(bit, '#ffffff', CHROME, [.26, .365, z + s * .012], [.032, .085, .042]); }
  /* 뒤: 빨간 등, 배기관, 번호판 */
  b.pair(ball, '#ff2a1c', GLOW, [.66, .54, -1.235], [.062, .062, .035]).pair(ring, '#ffffff', CHROME, [.66, .54, -1.225], [.07, .07, .16]).add(rod, '#e8e6ea', CHROME, [-.3, .245, -1.34], [.036, .4, .036], [PI / 2, 0, 0]).add(slab, '#fff6dc', MATTE, [0, .5, -1.385], [.3, .13, .02], [.35, 0, 0]);
  b.tube([[0, .5, -1.37], [0, .66, -1.24], [0, .762, -1], [0, .8, -.72]], .011, '#ffffff', CHROME, 10, 5).tube([[0, .815, .44], [0, .815, .66], [0, .775, .95], [0, .7, 1.2]], .011, '#ffffff', CHROME, 10, 5);
  /* 앞유리 테, 거울, 핸들, 문 손잡이 */
  b.tube([[-.54, .74, .48], [-.53, .9, .42], [-.48, 1.04, .36], [-.27, 1.075, .345], [.27, 1.075, .345], [.48, 1.04, .36], [.53, .9, .42], [.54, .74, .48]], .017, '#ffffff', CHROME, 26, 6).pair(rod, '#ffffff', CHROME, [.61, .77, .42], [.011, .12, .011], [0, 0, -.7]).pair(half, '#ffffff', CHROME, [.665, .835, .42], [.07, .05, .058], [PI / 2, 0, 0]).pair(bit, '#ffffff', CHROME, [.65, .62, -.16], [.014, .02, .075]);
  b.add(ring, '#5b3a2c', WOOD, [0, .93, .17], [.23, .23, .13], [-.8, 0, 0]).add(rod, '#ffffff', CHROME, [0, .85, .25], [.017, .26, .017], [.77, 0, 0]).add(bit, '#ffffff', CHROME, [0, .93, .17], [.05, .05, .02], [-.8, 0, 0]).add(slab, '#5b3a2c', WOOD, [0, .7, .332], [1.06, .15, .02], [-.12, 0, 0]);
  /* 등받이: 줄무늬로 누빈 가죽 */
  for (let k = -4; k <= 4; k++) b.add(bit, hide, HIDE, [k * .115, .68, -.56], [.068, .21, .085], [-.16, 0, 0]); b.add(rod, '#ffffff', CHROME, [0, .93, .17], [.012, .42, .012], [0, 0, PI / 2]);
  /* 뱃머리의 작은 도토리 */
  b.add(bit, '#ffe2a8', CHROME, [0, .735, 1.2], [.028, .034, .046], [.35, 0, 0]).add(half, '#ffffff', CHROME, [0, .75, 1.176], [.037, .034, .037], [-1.2, 0, 0]);
  return b.build();
}
// 앞유리: 얇고 살짝 휘었다
export function carGlass() { const b = new Body(), R = []; for (let j = 0; j <= 6; j++) { const v = j / 6; R.push(Array.from({ length: 13 }, (_, k) => { const u = k / 6 - 1; return [u * mix(.53, .47, v * v), mix(.77, 1.065, v), mix(.47, .35, v)]; })); } return b.net(R, '#ffffff', MATTE).build(); }
// 바퀴: 고무(홈이 팬), 흰 테, 크롬 뚜껑
export function wheelBody() {
  const b = new Body(), T = 36, prof = [[.075, .185], [.1, .215], [.104, .262], [.092, .296], [.06, .31], [0, .313], [-.06, .31], [-.092, .296], [-.104, .262], [-.1, .215], [-.075, .185]];
  b.net(Array.from({ length: T + 1 }, (_, j) => { const a = j / T * PI * 2; return prof.map(([x, r], k) => { const g = k > 2 && k < 8 && j % 2 ? .006 : 0, rr = r - g; return [x, cos(a) * rr, sin(a) * rr]; }); }), (j, k) => k > 0 && k < 3 || k > 7 && k < 10 ? '#f4efe6' : '#25252b', (j, k) => RUBBER, true);
  for (const s of [1, -1]) { b.add(half, '#ffffff', CHROME, [s * .06, 0, 0], [.185, .05, .185], [0, 0, -s * PI / 2]).add(ring, '#ffffff', CHROME, [s * .078, 0, 0], [.18, .18, .09], [0, PI / 2, 0]).add(half, '#ff6f7a', PAINT, [s * .1, 0, 0], [.07, .03, .07], [0, 0, -s * PI / 2]); for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2; b.add(nub, '#2f2f36', MATTE, [s * .095, cos(a) * .128, sin(a) * .128], [.012, .018, .018]); } }
  return b.build();
}
// 차에 쓰는 재질 한 벌. env = 둘레 풍경
export function carPaint(env, { strong = 1, glow = 2.2 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: .05, envMap: env, envMapIntensity: strong, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec4 aMat;varying vec4 vMat;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat=aMat;');
    s.fragmentShader = 'varying vec4 vMat;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=vMat.x;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=vMat.y;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vMat.w*${glow.toFixed(2)};`).replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=vMat.z;\n#endif').replace('#include <opaque_fragment>', '/* 크롬은 은빛으로: 비친 빛깔을 옅게 */ if(vMat.y>.9)outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.3,.59,.11))),.62)*1.12;\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'car' + glow; return m;
}
export const glassMat = env => new THREE.MeshStandardMaterial({ color: '#dff0ff', roughness: .04, metalness: 0, envMap: env, envMapIntensity: 1.3, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false });
// 경주에 나올 차고: 둘레 풍경을 한 장 찍어 칠과 크롬에 비치게 하고, 여섯 대와 바퀴를 내준다
export function garage(c, { ground = '#5a5d86', wood = '#23283c', strong = 1.15 } = {}) {
  const own = [], keep = o => (own.push(o), o), fine = c.gfx.q > 0; let paint = null, glass = null;
  if (fine) {
    const es = new THREE.Scene(), dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), c.gfx.dome), flat = new THREE.Mesh(new THREE.CircleGeometry(99, 40), new THREE.MeshBasicMaterial({ color: ground })), m = new THREE.InstancedMesh(new THREE.ConeGeometry(3, 10, 6), new THREE.MeshBasicMaterial({ color: wood }), 70), o = new THREE.Object3D(); flat.rotation.x = -PI / 2; flat.position.y = -1.2;
    for (let i = 0; i < 70; i++) { const a = i / 70 * PI * 2; o.position.set(cos(a) * 44, 2.4 + (i * 7 % 5) * .5, sin(a) * 44); o.scale.setScalar(.8 + (i * 3 % 7) * .07); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } es.add(dome, flat, m);
    const env = keep(c.env(es, 0)); dome.geometry.dispose(); for (const q of [flat, m]) { q.geometry.dispose(); q.material.dispose(); } m.dispose(); paint = keep(carPaint(env.texture, { strong })); glass = keep(glassMat(env.texture));
  }
  paint ??= keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const pane = keep(carGlass()), seat = ['#c98d5e', '#f1e2c8', '#8a5a3c', '#e8d6bd', '#7d5a48', '#f3e6d2'];
  return { car(i, col, dark) { const m = new THREE.Mesh(keep(carBody(col, dark, seat[i])), paint); m.castShadow = true; if (glass) { const w = new THREE.Mesh(pane, glass); w.renderOrder = 3; m.add(w); } return m; }, wheels: [keep(wheelBody()), paint], dispose() { for (const o of own) o.dispose(); } };
}
