// 숲속 마을 구조대 — 모든 모형을 코드로 빚는다. 한 모형 = 정점 색이 들어간 합쳐진 메시 하나.
import * as THREE from './vendor/three.module.min.js';

/* ---------- 모양 합치기 ---------- */
const prim = {
  ball: new THREE.SphereGeometry(1, 18, 13), lo: new THREE.SphereGeometry(1, 10, 7),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 14), cone: new THREE.ConeGeometry(1, 1, 16),
  box: new THREE.BoxGeometry(1, 1, 1), ring: new THREE.TorusGeometry(1, .22, 8, 22),
  smile: new THREE.TorusGeometry(1, .2, 6, 10, Math.PI), taper: new THREE.CylinderGeometry(.62, 1, 1, 16),
  bell: new THREE.CylinderGeometry(.36, 1, 1, 20), dome: new THREE.SphereGeometry(1, 18, 9, 0, 6.2832, 0, 1.62),
  disc: new THREE.CylinderGeometry(1, 1, 1, 24), roof: new THREE.ConeGeometry(1, 1, 4), mid: new THREE.SphereGeometry(1, 13, 9), mini: new THREE.SphereGeometry(1, 7, 5), stem: new THREE.CylinderGeometry(1, 1, 1, 5, 1, true),
};
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3(), _v = new THREE.Vector3();
export class Clay {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  // add('ball', 색, [위치], [크기] 또는 숫자, [회전])
  add(g, col, pos = [0, 0, 0], size = 1, rot = [0, 0, 0]) {
    const geo = typeof g === 'string' ? prim[g] : g, s = Array.isArray(size) ? size : [size, size, size];
    _m.compose(_p.set(...pos), _q.setFromEuler(_e.set(...rot)), _s.set(...s)); _n.getNormalMatrix(_m); _c.set(col);
    const P = geo.attributes.position, N = geo.attributes.normal, base = this.p.length / 3;
    for (let k = 0; k < P.count; k++) {
      _v.fromBufferAttribute(P, k).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, k).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z);
      const sh = .9 + .1 * _v.y; this.c.push(_c.r * sh, _c.g * sh, _c.b * sh);   // 아래쪽을 살짝 어둡게
    }
    if (geo.index) for (let k = 0; k < geo.index.count; k++) this.i.push(base + geo.index.getX(k));
    else for (let k = 0; k < P.count; k++) this.i.push(base + k);
    return this;
  }
  // 좌우 대칭으로 둘
  pair(g, col, [x, y, z], size, [rx, ry, rz] = [0, 0, 0]) { return this.add(g, col, [x, y, z], size, [rx, ry, rz]).add(g, col, [-x, y, z], size, [rx, -ry, -rz]); }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
const clay = () => new Clay();

/* ---------- 납작한 모양: 별·하트·꽃·눈송이 ---------- */
function flat(shape, d = .22) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 2, curveSegments: 8 });
  g.translate(0, 0, -d / 2); return g;
}
function polar(fn, n) { const s = new THREE.Shape(); for (let i = 0; i <= n; i++) { const a = i / n * 6.2832 + 1.5708, r = fn(i, a); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return s; }
const heartShape = new THREE.Shape(); heartShape.moveTo(0, -.95); heartShape.bezierCurveTo(-1.5, .1, -.85, 1.15, 0, .45); heartShape.bezierCurveTo(.85, 1.15, 1.5, .1, 0, -.95);
export const SHAPES = {
  star: flat(polar(i => i % 2 ? .5 : 1, 10)), heart: flat(heartShape),
  flower: flat(polar((i, a) => .72 + .3 * Math.cos(5 * (a - 1.5708)), 50)), snow: flat(polar(i => i % 2 ? .28 : 1, 12), .12),
};

/* ---------- 재질 ---------- */
// '생기' 셰이더: 꽃밭이 피어난 원 안만 제 색으로 보이고, 바깥은 시든 색으로 보인다.
export const life = {
  uSpots: { value: Array.from({ length: 12 }, () => new THREE.Vector3()) },
  uTime: { value: 0 }, uWither: { value: new THREE.Color('#b3a6b5') },
};
const LIFE = `uniform vec3 uSpots[12];uniform float uTime;varying vec3 vLW;
float lifeAt(vec2 p){float l=0.;for(int i=0;i<12;i++){vec3 s=uSpots[i];if(s.z>0.)l=max(l,1.-smoothstep(s.z-2.2,s.z,distance(p,s.xy)));}return l;}\n`;
export function lifeMat({ grow = false, sway = 0, ...o } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: !o.map, ...o });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, life);
    sh.vertexShader = LIFE + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      mat4 lm=modelMatrix;
      #ifdef USE_INSTANCING
      lm=modelMatrix*instanceMatrix;
      #endif
      vec2 lc=(lm*vec4(0.,0.,0.,1.)).xz;
      ${grow ? 'float lg=lifeAt(lc);transformed*=lg*(1.+.35*sin(lg*3.1416));' : ''}
      ${sway ? `transformed.x+=sin(uTime*1.7+lc.x*.6+lc.y*.4)*${sway.toFixed(3)}*transformed.y;` : ''}
      vLW=(lm*vec4(transformed,1.)).xyz;`);
    sh.fragmentShader = LIFE + 'uniform vec3 uWither;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {vec2 q=vLW.xz+vec2(sin(vLW.z*.9),cos(vLW.x*.9))*.5;float l=lifeAt(q);float g=dot(diffuseColor.rgb,vec3(.3,.5,.2));
      diffuseColor.rgb=mix(mix(vec3(g),uWither*(.35+g),.6),diffuseColor.rgb,l);
      diffuseColor.rgb+=l*(1.-l)*1.5*vec3(1.,.8,.4);}`);
  };
  m.customProgramCacheKey = () => 'life' + grow + sway + !!o.map;
  return m;
}
export const MAT = {
  soft: new THREE.MeshLambertMaterial({ vertexColors: true }),
  sad: new THREE.MeshLambertMaterial({ vertexColors: true, color: '#8f9bb5' }),
  life: lifeMat(), sway: lifeMat({ sway: .035 }), flower: lifeMat({ grow: true, sway: .12 }), grass: lifeMat({ sway: .14 }),
  gold: new THREE.MeshLambertMaterial({ color: '#ffd24a', emissive: '#a86a00', emissiveIntensity: .55 }),
};
const mesh = (g, m = MAT.soft) => { const o = new THREE.Mesh(g, m); o.castShadow = true; return o; };

/* ---------- 동물 ---------- */
const INK = '#3a2a33', PINK = '#ff9fae';
function face(b, y, z, k = 1, { gap = .19, nose = INK, muzzle, blush = PINK, mouth = true } = {}) {
  if (muzzle) b.add('ball', muzzle, [0, y - .11 * k, z - .05], [.17 * k, .12 * k, .12 * k]);
  b.pair('ball', INK, [gap * k, y, z - .02], [.052 * k, .072 * k, .035 * k]);
  b.pair('lo', '#ffffff', [(gap - .015) * k, y + .03 * k, z + .008], .019 * k);
  b.pair('ball', blush, [(gap + .12) * k, y - .1 * k, z - .07], [.065 * k, .038 * k, .03]);
  if (nose) b.add('ball', nose, [0, y - .06 * k, z + (muzzle ? .06 : .01)], [.038 * k, .028 * k, .025]);
  if (mouth) b.pair('smile', INK, [.028 * k, y - .105 * k, z + (muzzle ? .055 : .005)], [.028 * k, .024 * k, .03], [0, 0, Math.PI]);
}
// 앉은뱅이 네발 몸통: 큰 머리 + 짧은 다리
function pal(col, belly, opt = {}) {
  const b = clay(), { fat = 1, legs = col } = opt;
  b.add('ball', col, [0, .38, -.1], [.34 * fat, .31, .42]).add('ball', belly, [0, .33, .06], [.24 * fat, .24, .3]);
  b.pair('ball', legs, [.17 * fat, .11, .16], [.095, .12, .11]).pair('ball', legs, [.19 * fat, .11, -.32], [.1, .12, .12]);
  b.add('ball', col, [0, .78, .2], [.4, .36, .35]);
  return b;
}
const Z = .53;
export const ANIMALS = {
  rabbit: { name: '토끼', say: '깡충깡충 뛰는 걸 제일 좋아해요.', make() {
    const b = pal('#fff4ea', '#ffffff'); face(b, .78, Z, 1, { nose: '#ff8fa3' });
    b.pair('ball', '#fff4ea', [.14, 1.28, .12], [.095, .31, .065], [-.12, 0, -.16]).pair('ball', '#ffb9c4', [.145, 1.28, .175], [.05, .22, .03], [-.12, 0, -.16]);
    return b.add('ball', '#ffffff', [0, .42, -.54], .13); } },
  deer: { name: '아기 사슴', say: '수줍지만 한번 친해지면 꼭 붙어 다녀요.', make() {
    const b = pal('#d9995c', '#fbe6c8'); face(b, .78, Z, 1, { muzzle: '#fbe6c8' });
    b.pair('ball', '#d9995c', [.42, .95, .14], [.17, .075, .06], [0, 0, .35]).pair('cyl', '#8a5a34', [.13, 1.17, .12], [.024, .2, .024], [0, 0, -.2]).pair('cyl', '#8a5a34', [.2, 1.22, .12], [.02, .12, .02], [0, 0, -.95]);
    for (const [x, z] of [[.15, -.2], [-.12, -.3], [.02, -.08], [-.2, -.1], [.2, -.36]]) b.add('lo', '#fff6e4', [x, .66 - Math.abs(x) * .25, z], [.04, .02, .04]);
    return b.add('ball', '#fff6e4', [0, .46, -.52], .09); } },
  fox: { name: '여우', say: '꼬리가 폭신폭신해서 낮잠 베개로 최고예요.', make() {
    const b = pal('#f58b45', '#fff3e2', { legs: '#5a3a35' }); face(b, .78, Z, 1, { muzzle: '#fff3e2' });
    b.pair('cone', '#f58b45', [.23, 1.14, .16], [.13, .27, .09], [0, 0, -.2]).pair('cone', '#5a3a35', [.25, 1.21, .165], [.065, .14, .055], [0, 0, -.2]);
    return b.add('ball', '#f58b45', [0, .52, -.62], [.17, .17, .32], [.7, 0, 0]).add('ball', '#fff3e2', [0, .7, -.82], [.12, .12, .16], [.7, 0, 0]); } },
  cat: { name: '고양이', say: '햇볕 드는 모래밭을 찾는 데 천재예요.', make() {
    const b = pal('#ffd08a', '#fff7ea'); face(b, .78, Z, 1, { muzzle: '#fff7ea', nose: '#ff8fa3' });
    b.pair('cone', '#ffd08a', [.24, 1.11, .17], [.13, .23, .09], [0, 0, -.22]).pair('cone', '#ffb0b8', [.24, 1.1, .205], [.07, .14, .06], [0, 0, -.22]);
    for (const x of [-.1, 0, .1]) b.add('ball', '#e89a4c', [x, 1.1 - Math.abs(x) * .3, .27], [.03, .03, .11], [.5, 0, 0]);
    return b.add('ball', '#ffd08a', [0, .62, -.58], [.065, .3, .065], [-.35, 0, 0]).add('ball', '#e89a4c', [0, .87, -.68], .08); } },
  turtle: { name: '거북이', say: '느려 보여도 절대 포기하지 않아요.', make() {
    const b = clay().add('dome', '#5aa873', [0, .28, -.12], [.5, .42, .55]).add('disc', '#f3dda4', [0, .26, -.12], [.5, .1, .55]);
    for (const [x, z] of [[0, -.12], [.26, .1], [-.26, .1], [.27, -.35], [-.27, -.35]]) b.add('ball', '#86cf90', [x, .7 - (x * x + (z + .12) ** 2) * 1.3, z], [.13, .05, .13], [-(z + .12) * -.8, 0, -x]);
    b.pair('ball', '#9ddb93', [.36, .12, .22], [.12, .11, .15]).pair('ball', '#9ddb93', [.36, .12, -.45], [.12, .11, .14]).add('ball', '#9ddb93', [0, .62, .46], [.33, .31, .3]);
    face(b, .64, .75, .9, { nose: null }); return b; } },
  duck: { name: '아기 오리', say: '물웅덩이만 보면 첨벙 뛰어들어요.', make() {
    const b = clay().add('ball', '#ffe173', [0, .38, -.08], [.36, .33, .42]).add('ball', '#ffe173', [0, .84, .12], [.35, .33, .33]);
    b.pair('ball', '#ffd04d', [.34, .42, -.1], [.09, .19, .27], [.3, 0, .2]).pair('ball', '#ff9a3c', [.14, .05, .08], [.11, .045, .17]);
    b.add('ball', '#ff9a3c', [0, .78, .48], [.14, .05, .14]).add('cone', '#ffe173', [0, .56, -.52], [.12, .24, .1], [-1, 0, 0]).add('ball', '#ffd04d', [.02, 1.2, .08], [.04, .11, .04], [0, 0, -.4]);
    face(b, .88, .42, .95, { nose: null, mouth: false }); return b; } },
  squirrel: { name: '다람쥐', say: '도토리를 어디에 숨겼는지 자꾸 잊어버려요.', make() {
    const b = pal('#c67a48', '#ffeacb'); face(b, .78, Z, 1, { muzzle: '#ffeacb' });
    b.pair('ball', '#c67a48', [.24, 1.12, .15], [.09, .13, .06]).pair('ball', '#8a4c2c', [.08, .67, -.2], [.035, .05, .28]);
    return b.add('ball', '#b0643a', [0, .62, -.62], [.2, .4, .2], [-.25, 0, 0]).add('ball', '#c67a48', [0, 1.02, -.62], [.19, .2, .22]).add('ball', '#ffeacb', [0, .75, -.8], [.09, .3, .06], [-.25, 0, 0]); } },
  hedgehog: { name: '고슴도치', say: '가시가 뾰족해 보여도 마음은 말랑해요.', make() {
    const b = clay().add('ball', '#8a6552', [0, .44, -.12], [.44, .42, .48]).add('ball', '#ffe5c9', [0, .42, .2], [.35, .33, .33]);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) { const a = r * .42 + .1, t = k / 8 * 2.5 - 1.25, x = Math.sin(t) * .45, y = .46 + Math.cos(t) * .4 * Math.cos(a - .5), z = -.02 - Math.sin(a) * .5; b.add('cone', r % 2 ? '#6e4d3f' : '#a07a63', [x, y, z], [.06, .2, .06], [-a - .3, 0, -t]); }
    b.pair('ball', '#ffe5c9', [.17, .08, .25], [.08, .08, .11]).pair('ball', '#8a6552', [.29, .76, .16], [.09, .09, .05]);
    face(b, .5, .51, .95); return b; } },
  bear: { name: '아기 곰', say: '꿀 냄새는 백 걸음 밖에서도 맡아요.', make() {
    const b = pal('#a56e4a', '#e8c39a', { fat: 1.14 }); face(b, .78, Z, 1, { muzzle: '#f0d3ae' });
    b.pair('ball', '#a56e4a', [.28, 1.08, .13], [.13, .13, .08]).pair('ball', '#f0b9a0', [.28, 1.08, .19], [.07, .07, .04]);
    return b.add('ball', '#a56e4a', [0, .45, -.54], .09); } },
  penguin: { name: '아기 펭귄', say: '뒤뚱뒤뚱 걷다가 배로 쭉 미끄러져요.', make() {
    const b = clay().add('ball', '#47587a', [0, .45, 0], [.38, .44, .35]).add('ball', '#ffffff', [0, .42, .09], [.3, .37, .29]).add('ball', '#47587a', [0, .95, .04], [.37, .34, .34]).pair('ball', '#ffffff', [.13, .93, .2], [.18, .21, .18]);
    b.pair('ball', '#47587a', [.38, .48, .02], [.07, .24, .13], [0, 0, .35]).pair('ball', '#ffab45', [.15, .04, .1], [.12, .045, .16]).add('cone', '#ffab45', [0, .87, .43], [.07, .14, .05], [1.57, 0, 0]);
    face(b, .96, .385, .95, { nose: null, mouth: false }); return b; } },
  puppy: { name: '강아지', say: '눈이 오면 제일 먼저 뛰어나가요.', make() {
    const b = pal('#f7efe6', '#ffffff'); face(b, .78, Z, 1, { muzzle: '#ffffff' });
    b.add('ball', '#b98a62', [.2, .86, .3], [.17, .17, .22]).pair('ball', INK, [.19, .78, .515], [.052, .072, .035]).add('lo', '#ffffff', [.175, .81, .54], .019);
    b.pair('ball', '#b98a62', [.37, .86, .14], [.09, .24, .13], [0, 0, .25]).add('ring', '#f0584f', [0, .55, .08], [.27, .27, .2], [1.35, 0, 0]).add('ball', '#ffcf40', [0, .47, .36], .06);
    return b.add('ball', '#f7efe6', [0, .62, -.52], [.08, .2, .08], [-.6, 0, 0]); } },
  seal: { name: '아기 물범', say: '박수 치기 대회에서 늘 일등이에요.', make() {
    const b = clay().add('ball', '#e4eaf2', [0, .33, -.15], [.42, .32, .6]).add('ball', '#e4eaf2', [0, .62, .25], [.4, .37, .36]).pair('ball', '#cdd7e4', [.42, .14, .05], [.21, .06, .14], [0, .5, -.25]).pair('ball', '#cdd7e4', [.15, .17, -.75], [.13, .05, .2], [.25, -.4, 0]);
    for (const [x, z] of [[.2, -.3], [-.15, -.45], [-.22, -.15], [.1, -.55]]) b.add('lo', '#b9c6d6', [x, .6 - Math.abs(z) * .1, z], [.06, .03, .05]);
    face(b, .64, .58, 1.1, { muzzle: '#ffffff', gap: .2 }); return b; } },
  sheep: { name: '솜사탕 양', say: '털에서 달콤한 딸기 냄새가 나요.', make() {
    const b = clay(); for (const [x, y, z, r] of [[0, .45, -.15, .36], [.22, .5, -.02, .23], [-.22, .5, -.02, .23], [.2, .45, -.36, .24], [-.2, .45, -.36, .24], [0, .66, -.2, .25], [0, 1.08, .12, .2], [.17, 1.03, .1, .16], [-.17, 1.03, .1, .16]]) b.add('ball', '#ffc4dc', [x, y, z], r);
    b.add('ball', '#fff1e6', [0, .8, .2], [.32, .31, .3]).pair('ball', '#fff1e6', [.36, .84, .14], [.13, .06, .07], [0, 0, -.35]).pair('ball', '#c98fa8', [.17, .1, .1], [.08, .12, .09]).pair('ball', '#c98fa8', [.18, .1, -.35], [.08, .12, .09]);
    face(b, .8, .49, .95); return b; } },
  unicorn: { name: '유니콘', say: '뿔을 만지면 하루 종일 기분이 좋아져요.', make() {
    const b = pal('#fdf7ff', '#ffffff', { legs: '#e6d5fa' }); face(b, .78, Z, 1, { muzzle: '#ffe3ee' });
    b.add('cone', '#ffcf40', [0, 1.28, .32], [.065, .34, .065], [.25, 0, 0]).pair('cone', '#fdf7ff', [.22, 1.12, .12], [.08, .18, .06], [0, 0, -.2]);
    ['#ff9fb8', '#ffd070', '#9fdcb0', '#8fc8f5', '#c3a5f0'].forEach((c, i) => { b.add('ball', c, [0, 1.12 - i * .13, .02 - i * .075], [.13, .12, .13]); b.add('ball', c, [(i - 2) * .06, .5 - Math.abs(i - 2) * .02, -.58], [.05, .2, .09], [.5, 0, 0]); });
    return b; } },
  hamster: { name: '햄스터', say: '볼 안에 젤리를 열두 개나 넣을 수 있어요.', make() {
    const b = clay().add('ball', '#f2b66b', [0, .42, -.02], [.42, .4, .4]).add('ball', '#fffaf0', [0, .32, .1], [.33, .28, .33]).add('ball', '#f2b66b', [0, .72, .12], [.4, .34, .35]).pair('ball', '#fffaf0', [.2, .62, .28], [.18, .16, .17]);
    b.pair('ball', '#f2b66b', [.27, 1.0, .08], [.11, .12, .06]).pair('ball', '#ffb0b8', [.27, 1.0, .125], [.06, .07, .035]).pair('ball', '#ffc9b8', [.12, .36, .42], .06).pair('ball', '#ffc9b8', [.17, .05, .15], [.1, .05, .13]);
    face(b, .75, .455, 1, { nose: '#ff8fa3' }); return b; } },
};
const geoCache = {};
export function animalMesh(kind, special) {
  const key = kind + (special ? '*' : '');
  if (!geoCache[key]) {
    const b = ANIMALS[kind].make();
    if (special) { const y = { turtle: 1, hedgehog: .95, duck: 1.2, seal: 1.0, penguin: 1.3, hamster: 1.08 }[kind] ?? 1.18, z = { turtle: .45, seal: .25, penguin: .04 }[kind] ?? .14; crown(b, y, z, .17); }
    geoCache[key] = b.build();
  }
  return mesh(geoCache[key]);
}
function crown(b, y, z, r, x = 0) {
  b.add('cyl', '#ffcf40', [x, y, z], [r, r * .5, r]);
  for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832 + 1.5708; b.add('cone', '#ffcf40', [x + Math.cos(a) * r * .85, y + r * .5, z + Math.sin(a) * r * .85], [r * .3, r * .8, r * .3]).add('lo', '#ff7f9d', [x + Math.cos(a) * r * .85, y + r * .95, z + Math.sin(a) * r * .85], r * .16); }
}

/* ---------- 먹구름 ---------- */
export function cloudGeo(col, dark, mood) {
  const b = clay(); for (const [x, y, z, r] of [[0, 0, 0, .62], [.55, -.08, 0, .45], [-.55, -.08, 0, .45], [.28, .3, -.05, .42], [-.25, .34, -.05, .4], [.9, -.18, 0, .27], [-.9, -.18, 0, .27]]) b.add('ball', y < 0 ? dark : col, [x, y, z], [r, r * .88, r * .85]);
  b.pair('ball', INK, [.2, .04, .57], [.07, .1, .05]).pair('lo', '#fff', [.18, .08, .615], .026).pair('ball', '#ff9fae', [.38, -.1, .5], [.09, .055, .05]);
  if (mood) b.add('smile', INK, [0, -.06, .59], [.1, .09, .09], [0, 0, Math.PI]);
  else b.add('smile', INK, [0, -.2, .57], [.09, .07, .09]).pair('ball', INK, [.21, .2, .56], [.09, .022, .03], [0, 0, -.35]);
  return b.build();
}

/* ---------- 주인공 ---------- */
export const HAIR_COLORS = ['#5a3527', '#2f2a35', '#c4703c', '#f2c25c', '#f08aa8', '#8c6fd0', '#5fa8d8', '#7fc49a'];
export const CLOTH_COLORS = ['#ff7f7a', '#ffc247', '#7ccf7a', '#5fb8e8', '#a98be8', '#ff9fc4', '#ffffff', '#4d5f96'];
export const SKINS = ['#ffe0c7', '#f6c9a2', '#d89f74', '#a06a48'];
export const LOOKS = {
  hair: [['bob', '단발', 0], ['twin', '양갈래', 0], ['pony', '높이 묶기', 30], ['long', '긴 머리', 40], ['bun', '똥머리', 40], ['curl', '뽀글머리', 60]],
  outfit: [['dress', '원피스', 0], ['overall', '멜빵바지', 0], ['rain', '우비', 40], ['hanbok', '한복', 70], ['fairy', '요정 옷', 90], ['gown', '공주 드레스', 120]],
  hat: [['none', '없음', 0], ['ribbon', '리본', 20], ['straw', '밀짚모자', 35], ['beret', '베레모', 45], ['bunny', '토끼 귀', 55], ['wreath', '꽃관', 60], ['wizard', '마법사 모자', 80], ['crown', '왕관', 150]],
  back: [['none', '없음', 0], ['bag', '가방', 25], ['cape', '망토', 50], ['bee', '꿀벌 날개', 70], ['butterfly', '나비 날개', 110]],
  spark: [['star', '별', 0], ['heart', '하트', 30], ['flower', '꽃', 45], ['snow', '눈송이', 60]],
};
const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const tint = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color('#fff'), k).getHexString();
export function heroModel(L) {
  const g = new THREE.Group(), skin = SKINS[L.skin], hair = HAIR_COLORS[L.hairColor], main = CLOTH_COLORS[L.outfitColor], soft = tint(main, .6), deep = shade(main, .72);
  const part = (b, x, y, z) => { const m = mesh(b.build()); m.position.set(x, y, z); g.add(m); return m; };
  // 몸 + 옷
  const b = clay(); let sleeve = main, legCol = skin, shoe = '#8a5140';
  if (L.outfit === 'dress') { b.add('bell', main, [0, .3, 0], [.37, .52, .33]).add('ring', '#fff', [0, .06, 0], [.355, .315, .09], [1.57, 0, 0]).add('ball', '#fff', [0, .53, .07], [.17, .07, .13]); for (const y of [.4, .28]) b.add('lo', '#fff', [0, y, .19 + (.4 - y) * .55], .028); }
  else if (L.outfit === 'overall') { b.add('ball', '#fff', [0, .4, 0], [.2, .24, .17]).add('taper', main, [0, .2, 0], [.25, .36, .21]).add('box', main, [0, .41, .15], [.22, .18, .06]).pair('box', main, [.09, .52, .1], [.05, .16, .16], [-.5, 0, 0]).pair('lo', '#ffcf40', [.08, .47, .185], .026).add('ball', soft, [0, .38, .185], [.06, .05, .02]); sleeve = '#ffffff'; legCol = main; shoe = '#f0584f'; }
  else if (L.outfit === 'rain') { b.add('bell', main, [0, .29, 0], [.36, .54, .33]).add('ring', deep, [0, .05, 0], [.35, .32, .07], [1.57, 0, 0]).add('ring', main, [0, .55, -.02], [.16, .15, .3], [1.4, 0, 0]); for (const y of [.42, .3, .18]) b.add('lo', '#fff', [0, y, .165 + (.42 - y) * .55], .032); shoe = deep; }
  else if (L.outfit === 'hanbok') { b.add('bell', main, [0, .2, 0], [.44, .56, .4]).add('ball', soft, [0, .45, 0], [.21, .15, .18]).pair('box', '#fff', [.05, .52, .15], [.035, .17, .05], [-.45, 0, .5]).add('box', deep, [.05, .33, .22], [.05, .26, .025], [-.35, 0, .1]).pair('ball', deep, [.05, .44, .2], [.06, .03, .025], [0, 0, .4]); sleeve = soft; shoe = '#ffd9e2'; }
  else if (L.outfit === 'fairy') { b.add('ball', main, [0, .4, 0], [.19, .22, .16]); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.2832; b.add('ball', k % 2 ? main : soft, [Math.sin(a) * .22, .19, Math.cos(a) * .2], [.1, .2, .05], [-.6, a, 0]); } b.add('ball', '#ffcf40', [0, .45, .16], .045); sleeve = skin; shoe = main; }
  else { b.add('bell', main, [0, .16, 0], [.48, .5, .44]).add('ball', main, [0, .42, 0], [.19, .2, .16]); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832; b.add('ball', soft, [Math.sin(a) * .42, .0, Math.cos(a) * .385], [.13, .08, .11]); if (k % 2) b.add('lo', '#ffcf40', [Math.sin(a) * .34, .13, Math.cos(a) * .31], .035); } b.pair('ball', soft, [.2, .5, 0], [.1, .09, .1]).add('ball', '#ffcf40', [0, .46, .16], .04); sleeve = skin; shoe = '#ffcf40'; }
  b.add('cyl', skin, [0, .6, 0], [.08, .1, .08]);
  if (L.back === 'bag') b.add('ball', '#c98652', [0, .38, -.22], [.18, .19, .11]).add('box', '#a5653a', [0, .42, -.31], [.2, .1, .04]).add('lo', '#ffcf40', [0, .38, -.335], .03).pair('box', '#a5653a', [.12, .45, .06], [.04, .3, .26]);
  if (L.back === 'cape') b.add('taper', deep, [0, .28, -.15], [.36, .62, .12], [.12, 0, 0]).add('ball', '#ffcf40', [0, .56, .14], .04);
  const body = part(b, 0, .34, 0);
  // 날개
  let wings = [];
  if (L.back === 'butterfly' || L.back === 'bee') for (const sgn of [1, -1]) {
    const w = clay(), bee = L.back === 'bee', c1 = bee ? '#e9f7ff' : '#ff9fc4', c2 = bee ? '#cfeaf7' : '#8fd0f5';
    w.add('ball', c1, [sgn * .32, .2, 0], [.32, .23, .025], [0, 0, sgn * .5]).add('ball', c2, [sgn * .25, -.12, 0], [.22, .17, .025], [0, 0, -sgn * .4]);
    if (!bee) w.add('ball', '#fff2b8', [sgn * .42, .27, .02], [.09, .07, .02]).add('ball', '#fff', [sgn * .3, -.14, .02], [.06, .05, .02]);
    const m = part(w, 0, .82, -.2); m.scale.setScalar(1.45); wings.push([m, sgn]);
  }
  // 팔다리
  const limb = (x, y, make) => { const c = clay(); make(c); return part(c, x, y, 0); };
  const arms = [1, -1].map(s => limb(s * .2, .84, c => { const wide = L.outfit === 'hanbok' ? 1.55 : 1; c.add('ball', sleeve, [s * .05, -.09, 0], [.075 * wide, .16, .075 * wide], [0, 0, s * .35]).add('ball', skin, [s * .1, -.24, 0], .062); }));
  const legs = [1, -1].map(s => limb(s * .1, .36, c => c.add('cyl', legCol, [0, -.14, 0], [.065, .24, .065]).add('ball', shoe, [0, -.29, .03], [.085, .065, .12])));
  // 머리
  const h = clay().add('ball', skin, [0, .3, 0], [.4, .37, .37]);
  face(h, .27, .365, 1.12, { gap: .15, nose: null, mouth: false }); h.add('smile', '#b04a4a', [0, .15, .345], [.05, .04, .04], [0, 0, Math.PI]).add('lo', shade(skin, .9), [0, .21, .375], .02).pair('smile', INK, [.17, .375, .35], [.05, .025, .05]);
  h.pair('ball', skin, [.39, .27, 0], [.06, .08, .05]);
  // 앞머리와 뒷머리
  h.add('dome', hair, [0, .33, -.03], [.435, .4, .41], [-.32, 0, 0]).add('ball', hair, [0, .33, -.11], [.42, .37, .35]);
  for (const [x, r] of [[-.24, .15], [-.08, .16], [.1, .16], [.26, .14]]) h.add('ball', hair, [x, .55, .25 - Math.abs(x) * .3], [r, .12, .12], [.35, 0, x]);
  if (L.hair === 'bob') h.pair('ball', hair, [.35, .22, -.04], [.12, .26, .19]).add('ball', hair, [0, .17, -.2], [.36, .26, .22]);
  if (L.hair === 'twin') h.pair('ball', hair, [.47, .34, -.06], [.13, .13, .13]).pair('ball', hair, [.54, .1, -.05], [.12, .25, .12], [0, 0, .15]).pair('ring', '#ffcf40', [.42, .36, -.06], [.07, .07, .1], [0, 1.4, 0]);
  if (L.hair === 'pony') h.add('ball', hair, [0, .72, -.28], [.13, .13, .13]).add('ball', hair, [0, .5, -.5], [.15, .32, .15], [.35, 0, 0]).add('ring', '#ff7f7a', [0, .68, -.27], [.09, .09, .12], [.9, 0, 0]);
  if (L.hair === 'long') h.add('ball', hair, [0, -.02, -.22], [.38, .5, .2]).pair('ball', hair, [.36, .08, .0], [.1, .36, .15]);
  if (L.hair === 'bun') h.pair('ball', hair, [.27, .74, -.06], .17).pair('ball', hair, [.35, .28, .0], [.09, .16, .15]);
  if (L.hair === 'curl') for (let k = 0; k < 15; k++) { const a = k / 14 * 4.3 - 2.15, y = .1 + (k % 3) * .2; h.add('ball', hair, [Math.sin(a) * .42, y, -Math.cos(a) * .34 - .03], .17); }
  // 모자
  const T = .7;
  if (L.hat === 'ribbon') h.pair('ball', '#ff5f77', [.14, T + .06, .06], [.15, .11, .07], [0, 0, .35]).add('ball', '#d93f5c', [0, T + .05, .08], .06);
  if (L.hat === 'straw') h.add('disc', '#f3d384', [0, T - .1, -.05], [.66, .04, .62], [-.12, 0, 0]).add('dome', '#f3d384', [0, T - .1, -.05], [.38, .28, .36], [-.12, 0, 0]).add('cyl', '#ff7f7a', [0, T - .04, -.055], [.385, .08, .365], [-.12, 0, 0]);
  if (L.hat === 'beret') h.add('ball', '#e0483f', [.06, T - .02, -.06], [.42, .15, .38], [-.1, 0, -.18]).add('cyl', '#b5342d', [.09, T + .15, -.07], [.02, .08, .02]);
  if (L.hat === 'bunny') h.add('ring', '#fff', [0, .4, -.03], [.42, .42, .16]).pair('ball', '#fff', [.17, T + .32, -.03], [.09, .3, .06], [0, 0, -.15]).pair('ball', '#ffb0c0', [.17, T + .32, .015], [.05, .21, .035], [0, 0, -.15]);
  if (L.hat === 'wreath') for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832, x = Math.sin(a) * .39, z = Math.cos(a) * .37 - .04; h.add('ball', ['#ff8fa8', '#fff', '#ffd24a', '#a98be8'][k % 4], [x, T - .1 + Math.cos(a) * .03, z], .085).add('lo', k % 4 === 2 ? '#ff8a3c' : '#ffd24a', [x * 1.16, T - .08 + Math.cos(a) * .03, z * 1.16 + .005], .035).add('ball', '#6cba63', [Math.sin(a + .26) * .38, T - .14, Math.cos(a + .26) * .36 - .04], [.06, .03, .06]); }
  if (L.hat === 'wizard') h.add('disc', '#6a55b8', [0, T - .1, -.05], [.58, .04, .54], [-.12, 0, 0]).add('cone', '#6a55b8', [0, T + .22, -.09], [.35, .66, .33], [-.12, 0, 0]).add('ball', '#6a55b8', [.06, T + .56, -.16], [.09, .1, .09]).add('cyl', '#ffcf40', [0, T - .04, -.055], [.355, .07, .33], [-.12, 0, 0]).add(SHAPES.star, '#ffe27a', [0, T + .17, .16], .1, [-.55, 0, 0]);
  if (L.hat === 'crown') crown(h, T + .06, -.03, .25);
  const head = part(h, 0, .98, 0);
  return { g, body, head, arms, legs, wings };
}
// 걷기·서기·던지기 동작
export function poseHero(m, t, speed, throwT = 0, cheer = 0) {
  const w = Math.min(1, speed / 5), s = Math.sin(t * 11);
  m.legs[0].rotation.x = s * .9 * w; m.legs[1].rotation.x = -s * .9 * w;
  m.arms[0].rotation.set(-s * .8 * w, 0, .1 + Math.sin(t * 2) * .05 * (1 - w)); m.arms[1].rotation.set(s * .8 * w, 0, -.1 - Math.sin(t * 2) * .05 * (1 - w));
  if (throwT > 0) m.arms[0].rotation.set(-2.6 + (1 - throwT) * 2, 0, .2);
  if (cheer) { const c = Math.sin(t * 9) * .25; m.arms[0].rotation.set(0, 0, 2.6 + c); m.arms[1].rotation.set(0, 0, -2.6 - c); }
  const hop = cheer ? Math.abs(Math.sin(t * 6)) * .3 : Math.abs(s) * .07 * w;
  m.g.children.forEach(c => { c.userData.y ??= c.position.y; c.position.y = c.userData.y + hop; });
  m.head.rotation.z = Math.sin(t * (w ? 5.5 : 1.3)) * .04; m.head.position.y += Math.sin(t * 2.2) * .008; m.body.rotation.x = w * .08;
  for (const [x, sg] of m.wings) x.rotation.y = sg * (.35 + Math.sin(t * 8) * .4);
}

/* ---------- 나무와 소품 (마을마다 다름) ---------- */
const blobs = (b, col, col2, y, s) => { [[0, 0, 0, 1], [.75, -.25, .1, .7], [-.72, -.2, .15, .72], [.1, -.2, .75, .7], [-.05, -.15, -.75, .7], [.3, .55, .1, .62], [-.35, .5, -.1, .55]].forEach(([x, yy, z, r], i) => b.add('mid', i % 2 ? col2 : col, [x * s, y + yy * s, z * s], r * s)); return b; };
export const TREES = {
  cherry: () => blobs(clay().add('taper', '#9a6a55', [0, .9, 0], [.24, 1.9, .24]).add('taper', '#9a6a55', [.35, 1.5, 0], [.1, .9, .1], [0, 0, -.7]), '#ffb3cb', '#ffcadb', 2.8, 1.15),
  green: () => blobs(clay().add('taper', '#8a6248', [0, .8, 0], [.26, 1.7, .26]), '#7cc668', '#93d67a', 2.6, 1.15),
  palm: () => { const b = clay(); for (let k = 0; k < 6; k++) b.add('taper', k % 2 ? '#c99a63' : '#b98650', [k * k * .022, .28 + k * .52, 0], [.23 - k * .014, .56, .23 - k * .014], [0, 0, -.04 * k]); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832; b.add('ball', k % 2 ? '#58b868' : '#74cc74', [.66 + Math.cos(a) * .85, 3.2 + (k % 2) * .1, Math.sin(a) * .85], [1.02, .07, .27], [0, -a, -.35]); } for (const [x, z] of [[.15, .1], [-.12, .14], [0, -.18]]) b.add('ball', '#8a5a3a', [.66 + x, 2.98, z], .16); return b; },
  maple: () => blobs(clay().add('taper', '#7d5140', [0, .85, 0], [.25, 1.8, .25]), '#f58a45', '#ffb04d', 2.7, 1.15),
  redmaple: () => blobs(clay().add('taper', '#7d5140', [0, .85, 0], [.23, 1.8, .23]), '#e55d48', '#f27a55', 2.6, 1.05),
  pine: () => { const b = clay().add('cyl', '#7d5a48', [0, .4, 0], [.22, .9, .22]); [[1.35, 1.35], [1.08, 2.25], [.76, 3.1]].forEach(([r, y]) => b.add('cone', '#5fa58c', [0, y, 0], [r, 1.35, r]).add('cone', '#ffffff', [0, y + .3, 0], [r * .66, .85, r * .66])); return b; },
  lolly: () => { const b = clay().add('cyl', '#fff', [0, 1.1, 0], [.11, 2.3, .11]); ['#ff8fb0', '#fff', '#ff8fb0', '#fff'].forEach((c, k) => b.add('ball', c, [0, 2.9, 0], [1.05 - k * .25, 1.05 - k * .25, .26 + k * .035])); return b; },
  lolly2: () => { const b = clay().add('cyl', '#fff', [0, .9, 0], [.11, 1.9, .11]); ['#8fd8d0', '#fff', '#8fd8d0', '#fff'].forEach((c, k) => b.add('ball', c, [0, 2.4, 0], [.88 - k * .21, .88 - k * .21, .24 + k * .035])); return b; },
};
export const PROPS = {
  rock: () => clay().add('lo', '#b9b4bd', [0, .25, 0], [.6, .42, .5]).add('lo', '#a7a2ad', [.45, .15, .2], [.32, .25, .3]),
  mushroom: () => clay().add('taper', '#fff3e0', [0, .25, 0], [.17, .5, .17]).add('dome', '#f0604f', [0, .42, 0], [.46, .36, .46]).add('lo', '#fff', [.2, .7, .15], [.09, .05, .09]).add('lo', '#fff', [-.2, .67, .18], [.08, .05, .08]).add('lo', '#fff', [0, .77, -.1], [.1, .04, .1]),
  stump: () => clay().add('taper', '#9a6a4c', [0, .2, 0], [.5, .45, .5]).add('disc', '#eac893', [0, .43, 0], [.31, .04, .31]).add('disc', '#d1a56c', [0, .455, 0], [.17, .02, .17]),
  shell: () => { const b = clay(); for (let k = -3; k <= 3; k++) b.add('ball', k % 2 ? '#ffd1c2' : '#ff9f94', [Math.sin(k * .35) * .3, .1, -Math.cos(k * .35) * .3 + .2], [.08, .1, .28], [0, -k * .35, 0]); return b; },
  sandcastle: () => { const b = clay().add('taper', '#ecc887', [0, .4, 0], [.75, .8, .75]).add('taper', '#f6d99b', [0, 1.05, 0], [.42, .6, .42]); for (let k = 0; k < 4; k++) { const a = k * 1.57 + .78; b.add('taper', '#f6d99b', [Math.cos(a) * .72, .5, Math.sin(a) * .72], [.25, 1, .25]).add('cone', '#ff9f94', [Math.cos(a) * .72, 1.15, Math.sin(a) * .72], [.24, .35, .24]); } return b.add('cyl', '#8a6248', [0, 1.6, 0], [.02, .55, .02]).add('box', '#5fb8e8', [.17, 1.75, 0], [.32, .2, .03]); },
  parasol: () => { const b = clay().add('cyl', '#fff', [0, 1, 0], [.05, 2.1, .05]); for (let k = 0; k < 8; k++) b.add(new THREE.ConeGeometry(1.3, .55, 5, 1, false, k * .7854, .7854), k % 2 ? '#fff' : '#ff7f7a', [0, 2.1, 0]); return b.add('box', '#7fd0e8', [.9, .05, .6], [.9, .06, 1.7], [0, .3, 0]); },
  pumpkin: () => { const b = clay(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.2832; b.add('ball', '#f7923a', [Math.cos(a) * .2, .32, Math.sin(a) * .2], [.27, .33, .27]); } return b.add('cyl', '#5f8f4a', [0, .7, 0], [.06, .2, .06], [.2, 0, .2]); },
  leaves: () => { const b = clay(); for (let k = 0; k < 9; k++) b.add('lo', ['#f58a45', '#ffb04d', '#e55d48'][k % 3], [Math.cos(k * 2.4) * .12 * k, .06, Math.sin(k * 2.4) * .1 * k], [.17, .03, .12], [0, k, .2]); return b; },
  snowman: () => clay().add('ball', '#fff', [0, .5, 0], .56).add('ball', '#fff', [0, 1.25, 0], .4).add('cone', '#ff9a3c', [0, 1.25, .47], [.06, .26, .06], [1.57, 0, 0]).pair('lo', INK, [.14, 1.36, .36], .045).add('ring', '#f0604f', [0, .95, 0], [.32, .32, .4], [1.57, 0, 0]).add('box', '#f0604f', [.2, .75, .4], [.13, .4, .07], [-.2, 0, .1]).add('cyl', '#5f6b98', [0, 1.72, 0], [.24, .3, .24]).add('disc', '#5f6b98', [0, 1.58, 0], [.38, .05, .38]).pair('cyl', '#8a6248', [.68, .8, 0], [.03, .55, .03], [0, 0, -1]),
  igloo: () => clay().add('dome', '#f4faff', [0, 0, 0], [1.5, 1.25, 1.5]).add('cyl', '#dcecf8', [0, .35, 1.4], [.62, .7, .7], [1.57, 0, 0]).add('cyl', '#54678c', [0, .3, 1.7], [.45, .15, .45], [1.57, 0, 0]).add('ring', '#cfe2f2', [0, .5, 0], [1.38, 1.38, .12], [1.57, 0, 0]),
  gift: () => clay().add('box', '#ff7f7a', [0, .35, 0], [.75, .7, .75]).add('box', '#ffe27a', [0, .36, 0], [.17, .72, .78]).add('box', '#ffe27a', [0, .36, 0], [.78, .72, .17]).pair('ball', '#ffe27a', [.16, .82, 0], [.17, .11, .08], [0, 0, .4]),
  cane: () => { const b = clay(); for (let k = 0; k < 8; k++) b.add('cyl', k % 2 ? '#fff' : '#f0584f', [0, .15 + k * .28, 0], [.13, .3, .13]); for (let k = 0; k < 7; k++) { const a = k / 6 * 3.3; b.add('ball', k % 2 ? '#fff' : '#f0584f', [.42 - Math.cos(a) * .42, 2.35 + Math.sin(a) * .42, 0], .155); } return b; },
  cupcake: () => { const b = clay().add(new THREE.CylinderGeometry(1, .72, 1, 12), '#c98fd8', [0, .35, 0], [.6, .7, .6]); [[.62, .75], [.46, 1.0], [.28, 1.22]].forEach(([r, y]) => b.add('ball', '#fff3df', [0, y, 0], [r, .2, r])); for (let k = 0; k < 9; k++) b.add('lo', ['#ff7f9d', '#ffd24a', '#7fd0e8'][k % 3], [Math.cos(k * 2.4) * .42, .95 + (k % 2) * .1, Math.sin(k * 2.4) * .42], .05); return b.add('ball', '#f0384f', [0, 1.48, 0], .15); },
  gumdrop: () => clay().add('dome', '#a7e08a', [0, 0, 0], [.42, .55, .42]).add('dome', '#ffc247', [.65, 0, .25], [.32, .42, .32]).add('dome', '#ff8fb0', [-.4, 0, .5], [.28, .36, .28]),
};
export function houseGeo(wall, roof, door = '#a5653a') {
  const b = clay().add('box', wall, [0, .95, 0], [2.5, 1.9, 2.2]).add('roof', roof, [0, 2.65, 0], [2.35, 1.6, 2.15], [0, .7854, 0]).add('box', shade(wall, .85), [0, .1, 0], [2.7, .2, 2.4]);
  b.add('box', door, [0, .62, 1.1], [.62, 1.15, .1]).add('cyl', door, [0, 1.19, 1.1], [.31, .1, .31], [1.57, 0, 0]).add('lo', '#ffd24a', [.2, .65, 1.17], .05);
  for (const x of [-.8, .8]) b.add('box', '#fff', [x, 1.1, 1.1], [.56, .56, .08]).add('box', '#9fdcf2', [x, 1.1, 1.13], [.42, .42, .06]).add('box', '#fff', [x, 1.1, 1.16], [.05, .42, .04]).add('box', '#8a6248', [x, .72, 1.2], [.62, .15, .2]).add('ball', '#ff8fa8', [x - .16, .86, 1.22], .1).add('ball', '#ffd24a', [x + .02, .87, 1.24], .1).add('ball', '#ff8fa8', [x + .19, .86, 1.22], .1);
  return b.add('box', '#d98f7a', [.75, 2.75, -.3], [.35, 1.1, .35]).add('box', '#fff', [.75, 3.3, -.3], [.45, .12, .45]).build();
}
export const grassGeo = col => { const b = clay(); for (const [x, z, h, r] of [[0, 0, .42, 0], [.13, .05, .3, -.35], [-.12, .06, .32, .35]]) b.add('roof', col, [x, h / 2, z], [.055, h, .055], [0, 0, r]); return b.build(); };
export const flowerGeo = (col, mid = '#ffd24a') => { const b = clay().add('stem', '#63b35c', [0, .2, 0], [.025, .42, .025]).add('mini', '#6fc265', [.09, .13, 0], [.1, .025, .05], [0, 0, .5]); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832; b.add('mini', col, [Math.cos(a) * .115, .44, Math.sin(a) * .115], [.095, .04, .095]); } return b.add('mini', mid, [0, .46, 0], [.075, .05, .075]).build(); };

/* ---------- 꽃밭 (꽃봉오리 → 큰 꽃) ---------- */
export function bedModel(col) {
  const g = new THREE.Group(), base = clay();
  for (let k = 0; k < 18; k++) { const a = k / 18 * 6.2832; base.add('lo', k % 2 ? '#e2d3c4' : '#cbbcae', [Math.cos(a) * 2.1, .12, Math.sin(a) * 2.1], [.36, .24, .28], [0, -a, 0]); }
  base.add('disc', '#8d6a55', [0, .05, 0], [2, .14, 2]).add('taper', '#6cb865', [0, .75, 0], [.13, 1.5, .13]).pair('ball', '#7fcb72', [.5, .5, 0], [.5, .06, .22], [0, .3, .45]);
  g.add(mesh(base.build(), MAT.life));
  const bud = mesh(clay().add('ball', '#8fbf7a', [0, 0, 0], [.36, .5, .36]).add('ball', col, [0, .28, 0], [.2, .34, .2]).build(), MAT.life); bud.position.y = 1.75; g.add(bud);
  const f = clay(); for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) { const a = (k + r * .5) / 7 * 6.2832; f.add('ball', r ? tint(col, .35) : col, [Math.cos(a) * (.85 - r * .3), r * .16, Math.sin(a) * (.85 - r * .3)], [.52 - r * .12, .1, .34 - r * .06], [0, -a, .22 + r * .2]); }
  f.add('ball', '#ffd24a', [0, .16, 0], [.42, .26, .42]); f.pair('ball', INK, [.13, .385, .13], [.045, .03, .062]).add('smile', INK, [0, .385, .2], [.07, .06, .05], [-1.3, 0, Math.PI]).pair('ball', '#ff9a5c', [.245, .31, .21], [.06, .025, .04]);
  const bloom = mesh(f.build(), MAT.soft); bloom.position.y = 1.75; bloom.rotation.x = .55; bloom.scale.setScalar(.001); g.add(bloom);
  return { g, bud, bloom, col };
}
export function heartTree() {
  const g = new THREE.Group(), b = clay().add('taper', '#a87355', [0, 1.6, 0], [.85, 3.6, .85]).pair('ball', '#a87355', [.8, .15, .3], [.75, .3, .35], [0, -.4, -.2]).add('ball', '#a87355', [0, .15, -.7], [.4, .3, .7]).pair('taper', '#a87355', [.95, 3.2, 0], [.3, 1.9, .3], [0, 0, -.8]);
  b.pair('ball', INK, [.25, 1.85, .72], [.09, .13, .06]).add('smile', INK, [0, 1.55, .78], [.16, .13, .1], [0, 0, Math.PI]).pair('ball', '#ff9fae', [.44, 1.6, .64], [.13, .08, .06]);
  g.add(mesh(b.build(), MAT.life)); const c = blobs(clay(), '#ff9cb8', '#ffbfd0', 5.4, 2.35);
  for (let k = 0; k < 16; k++) { const a = k * 2.4, y = 4.2 + (k % 5) * .75, r = 2.2 - Math.abs(y - 5.2) * .2; c.add(SHAPES.heart, k % 2 ? '#fff' : '#ff5f85', [Math.cos(a) * r * 1.1, y, Math.abs(Math.sin(a)) * r * 1.05 + .35], .2, [-.3, Math.cos(a) * .8, 0]); }
  g.add(mesh(c.build(), MAT.life)); return g;
}

/* ---------- 내 마을에 놓는 물건 ---------- */
export const DECOS = {
  flowers: ['꽃 화단', 15, () => { const b = clay().add('box', '#c98652', [0, .15, 0], [1.6, .3, .8]).add('box', '#7a5542', [0, .28, 0], [1.45, .08, .65]); for (let k = 0; k < 8; k++) { const x = -.6 + (k % 4) * .4, z = k < 4 ? -.15 : .15; b.add('cyl', '#63b35c', [x, .42, z], [.03, .3, .03]).add('ball', ['#ff8fa8', '#fff', '#ffd24a', '#a98be8'][k % 4], [x, .62, z], [.15, .1, .15]).add('lo', '#ff9a3c', [x, .69, z], .05); } return b; }],
  lamp: ['꽃 가로등', 20, () => clay().add('cyl', '#5a7a6a', [0, 1.1, 0], [.07, 2.2, .07]).add('ball', '#5a7a6a', [0, .08, 0], [.28, .12, .28]).add('ball', '#fff2b0', [0, 2.35, 0], .3).add('cone', '#ff8fa8', [0, 2.7, 0], [.4, .3, .4])],
  bench: ['벤치', 25, () => clay().add('box', '#e8b27a', [0, .45, 0], [1.6, .1, .55]).add('box', '#e8b27a', [0, .85, -.25], [1.6, .3, .08]).pair('box', '#8a6248', [.65, .22, 0], [.1, .45, .5]).pair('box', '#8a6248', [.65, .65, -.27], [.09, .5, .07])],
  mushroom: ['버섯 의자', 25, () => clay().add('taper', '#fff3e0', [0, .25, 0], [.35, .5, .35]).add('dome', '#f0604f', [0, .4, 0], [.8, .4, .8]).add('lo', '#fff', [.35, .7, .2], [.14, .06, .14]).add('lo', '#fff', [-.3, .72, .25], [.12, .06, .12]).add('lo', '#fff', [0, .77, -.3], [.14, .05, .14])],
  picnic: ['소풍 자리', 35, () => { const b = clay(); for (let x = 0; x < 4; x++) for (let z = 0; z < 4; z++) b.add('box', (x + z) % 2 ? '#fff' : '#ff8f8a', [x * .5 - .75, .03, z * .5 - .75], [.5, .05, .5]); return b.add('box', '#c98652', [-.3, .25, -.3], [.6, .36, .4]).add('ring', '#c98652', [-.3, .45, -.3], [.26, .3, .14]).add('ball', '#ffe0a8', [.4, .12, .3], [.24, .1, .24]).add('ball', '#f0384f', [.4, .24, .3], .1); }],
  tent: ['별 텐트', 50, () => { const b = clay(); for (let k = 0; k < 8; k++) b.add(new THREE.ConeGeometry(1.15, 2.2, 3, 1, false, k * .7854, .7854), k % 2 ? '#fff6e6' : '#8fd0e8', [0, 1.1, 0]); return b.add('cone', '#5a4a58', [0, .6, .62], [.42, 1.2, .3]).add(SHAPES.star, '#ffd24a', [0, 2.35, 0], .2); }],
  tramp: ['방방이', 60, () => { const b = clay().add('disc', '#5f6b98', [0, .45, 0], [1.05, .05, 1.05]).add('ring', '#ffc247', [0, .47, 0], [1.1, 1.1, .55], [1.57, 0, 0]); for (let k = 0; k < 6; k++) { const a = k * 1.047; b.add('cyl', '#b9c3d8', [Math.cos(a) * 1.05, .22, Math.sin(a) * 1.05], [.05, .45, .05]); } return b; }],
  cake: ['생일 케이크', 70, () => { const b = clay().add('disc', '#fff', [0, .5, 0], [1.1, .08, 1.1]).add('cyl', '#e8b27a', [0, .25, 0], [.14, .5, .14]).add('cyl', '#ffb8cc', [0, .8, 0], [.75, .5, .75]).add('cyl', '#fff6e6', [0, 1.25, 0], [.5, .42, .5]); for (let k = 0; k < 10; k++) { const a = k * .628; b.add('ball', '#fff', [Math.cos(a) * .72, 1.05, Math.sin(a) * .72], .11); if (k % 2) b.add('ball', '#f0384f', [Math.cos(a) * .4, 1.5, Math.sin(a) * .4], .09); } return b.add('cyl', '#8fd0f5', [0, 1.65, 0], [.04, .35, .04]).add('ball', '#ffc247', [0, 1.88, 0], [.05, .08, .05]); }],
  fountain: ['분수', 90, () => clay().add('cyl', '#e6ddea', [0, .25, 0], [1.4, .5, 1.4]).add('cyl', '#7fd4ee', [0, .47, 0], [1.22, .1, 1.22]).add('taper', '#e6ddea', [0, .8, 0], [.25, 1, .25]).add('cyl', '#e6ddea', [0, 1.3, 0], [.65, .16, .65]).add('cyl', '#7fd4ee', [0, 1.38, 0], [.54, .05, .54]).add('ball', '#c8f0fb', [0, 1.6, 0], [.13, .35, .13]).add(SHAPES.heart, '#ff8fa8', [0, 2.05, 0], .22)],
  mill: ['풍차', 120, () => { const b = clay().add('taper', '#fff1dd', [0, 1.3, 0], [.95, 2.6, .95]).add('cone', '#ff8f7a', [0, 2.95, 0], [.85, .8, .85]).add('box', '#a5653a', [0, .5, .87], [.5, .95, .15], [-.14, 0, 0]).add('cyl', '#8a6248', [0, 2.3, .85], [.1, .5, .1], [1.57, 0, 0]); for (let k = 0; k < 4; k++) { const a = k * 1.5708 + .5; b.add('box', k % 2 ? '#8fd0f5' : '#ffd24a', [Math.cos(a) * .85, 2.3 + Math.sin(a) * .85, 1.05], [1.4, .36, .05], [0, 0, a]); } return b; }],
  house: ['버섯 집', 150, () => clay().add('taper', '#fff3e0', [0, .95, 0], [1.15, 1.9, 1.15]).add('dome', '#ff7f7a', [0, 1.6, 0], [1.95, 1.35, 1.95]).add('lo', '#fff', [.8, 2.5, .8], [.32, .16, .32]).add('lo', '#fff', [-.9, 2.45, .7], [.28, .16, .28]).add('lo', '#fff', [0, 2.93, .1], [.33, .1, .33]).add('box', '#a5653a', [0, .6, 1.05], [.6, 1.15, .15], [-.15, 0, 0]).add('ball', '#9fdcf2', [.62, 1.15, .72], [.2, .2, .1], [0, .7, 0]).add('ball', '#9fdcf2', [-.62, 1.15, .72], [.2, .2, .1], [0, -.7, 0])],
  rainbow: ['무지개 문', 180, () => { const b = clay(); ['#ff7f7a', '#ffb04d', '#ffe27a', '#8fd68a', '#7fc8f0', '#b79af0'].forEach((c, k) => b.add(new THREE.TorusGeometry(1.9 - k * .16, .085, 8, 30, Math.PI), c, [0, .2, 0], [1, 1, 1.8])); for (const s of [1, -1]) for (const [x, y, r] of [[1.5, .25, .4], [1.1, .2, .3], [1.9, .2, .32]]) b.add('ball', '#fff', [s * x, y, .05], r); return b; }],
};
Object.assign(DECOS, {
  swanboat: ['백조 배', 200, () => { const b = clay().add('disc', '#7fd4ee', [0, .05, 0], [2, .1, 1.45]).add('ring', '#c8f0fb', [0, .1, 0], [1.9, 1.35, .25], [1.57, 0, 0]);
    b.add('ball', '#fff', [0, .55, 0], [1.35, .55, .8]).add('ball', '#e8a9bd', [.1, .92, 0], [.85, .22, .5]).add('ball', '#fff', [-1.25, .95, 0], [.3, .5, .3], [0, 0, .5]);
    for (const z of [.72, -.72]) for (let k = 0; k < 3; k++) b.add('ball', k % 2 ? '#f2ecf5' : '#fff', [-.15 - k * .32, .75 + k * .1, z], [.55, .3, .13], [0, 0, -.35]);
    for (let k = 0; k < 20; k++) { const t = k / 19; b.add('mid', '#fff', [1.15 + Math.sin(t * 3.4) * .32, .75 + t * 1.45, 0], [.27 - t * .06, .25, .27 - t * .06]); }
    b.add('ball', '#fff', [1.2, 2.3, 0], [.36, .32, .31]).add('cone', '#ff9a3c', [1.62, 2.22, 0], [.13, .4, .13], [0, 0, -1.65]); for (const z of [.25, -.25]) b.add('ball', INK, [1.36, 2.36, z], [.06, .08, .05]).add('ball', '#ffb0c4', [1.34, 2.2, z], [.08, .05, .05]);
    crown(b, 2.66, 0, .2, 1.18); return b; }],
  snail: ['달팽이 놀이집', 220, () => { const b = clay().add('ball', '#ffe3bd', [.1, .32, 0], [1.6, .34, .62]).add('ball', '#ffe3bd', [1.25, .85, 0], [.42, .75, .4], [0, 0, -.15]).add('ball', '#ffe3bd', [1.42, 1.5, 0], [.48, .44, .44]);
    ['#ff9fc4', '#fff3df', '#8fd8d0', '#fff3df', '#ffb04d', '#fff3df', '#ff7f9f'].forEach((c, k) => { const r = 1.18 - k * .165; b.add('ball', c, [-.25 + k * .012, 1.25 - k * .02, 0], [r, r, .42 + k * .075]); });
    for (const z of [.22, -.22]) b.add('cyl', '#ffe3bd', [1.55, 2.05, z], [.05, .5, .05], [z * .8, 0, -.15]).add('ball', '#ff9fc4', [1.59, 2.32, z * 1.5], .12);
    for (const z of [.2, -.2]) b.add('ball', INK, [1.84, 1.56, z], [.05, .09, .06]).add('ball', '#ff9fae', [1.78, 1.38, z * 1.6], [.05, .05, .08]); b.add('smile', INK, [1.9, 1.38, 0], [.07, .06, .05], [0, 1.57, Math.PI]);
    return b.add('ball', '#a5653a', [-.25, .72, .78], [.3, .42, .12]).add('lo', '#ffd24a', [-.1, .72, .91], .04); }],
  balloon: ['열기구', 260, () => { const b = clay(), C = ['#ff7f7a', '#ffd24a', '#8fd68a', '#7fc8f0', '#b79af0', '#fff3df']; for (let k = 0; k < 12; k++) { const g = new THREE.SphereGeometry(1, 5, 14, k * .5236, .5236); b.add(g, C[k % 6], [0, 3.1, 0], [1.3, 1.42, 1.3]); }
    b.add('taper', '#fff3df', [0, 1.72, 0], [.52, .35, .52], [3.14, 0, 0]).add('ring', '#ff8fa8', [0, 2.15, 0], [.88, .88, .2], [1.57, 0, 0]); for (let k = 0; k < 4; k++) { const a = k * 1.571 + .785; b.add('cyl', '#8a6248', [Math.cos(a) * .5, 1.2, Math.sin(a) * .5], [.025, 1.3, .025]); }
    return b.add('taper', '#d99e5f', [0, .42, 0], [.58, .72, .58], [3.14, 0, 0]).add('cyl', '#7a5542', [0, .77, 0], [.5, .04, .5]).add('ring', '#b97b45', [0, .8, 0], [.56, .56, .35], [1.57, 0, 0]).add(SHAPES.heart, '#ff6f91', [0, .45, .5], .2).add('ball', '#fff', [0, 4.5, 0], .1); }],
  carousel: ['회전목마', 320, () => { const b = clay().add('disc', '#ff9fb8', [0, .15, 0], [2, .3, 2]).add('disc', '#fff3df', [0, .34, 0], [1.8, .12, 1.8]).add('cyl', '#ffe3a8', [0, 1.5, 0], [.42, 2.3, .42]);
    for (let k = 0; k < 12; k++) { b.add(new THREE.ConeGeometry(1.95, 1.05, 3, 1, false, k * .5236, .5236), k % 2 ? '#fff' : '#ff8fa8', [0, 3.3, 0]); const a = k * .5236; b.add('ball', k % 2 ? '#8fd0f5' : '#ffd24a', [Math.cos(a) * 1.88, 2.72, Math.sin(a) * 1.88], [.24, .2, .24]); }
    b.add('ring', '#ffd24a', [0, 2.8, 0], [1.8, 1.8, .45], [1.57, 0, 0]).add(SHAPES.star, '#ffd24a', [0, 4.05, 0], .3);
    for (let k = 0; k < 6; k++) { const a = k * 1.0472, ca = Math.cos(a), sa = Math.sin(a), y = 1.1 + (k % 2) * .28, c = ['#fff', '#ffd9e6', '#d8ecff'][k % 3], at = (f, u, r = 1.3) => [ca * r - sa * f, y + u, sa * r + ca * f]; b.add('cyl', '#ffd24a', [ca * 1.3, 1.6, sa * 1.3], [.035, 2.4, .035]);
      b.add('ball', c, at(0, 0), [.2, .2, .36], [0, -a, 0]).add('ball', c, at(.32, .27), [.12, .24, .14], [.3, -a, 0]).add('ball', c, at(.45, .42), [.11, .12, .2], [.3, -a, 0]).add('ball', '#ff8fa8', at(0, .17), [.19, .07, .17], [0, -a, 0]); for (const q of [[.24, .08], [.24, -.08], [-.22, .08], [-.22, -.08]]) b.add('ball', c, at(q[0], -.25, 1.3 + q[1]), [.055, .17, .055]);
      b.add('ball', ['#ff9f5a', '#b79af0', '#7fc8f0'][k % 3], at(.22, .4), [.05, .2, .1], [.3, -a, 0]).add('ball', ['#ff9f5a', '#b79af0', '#7fc8f0'][k % 3], at(-.4, .02), [.06, .2, .08], [-.5, -a, 0]).add('lo', INK, at(.5, .46, 1.4), .025); } return b; }],
  castle: ['공주 성', 400, () => { const b = clay().add('disc', '#8fd68a', [0, .08, 0], [2.3, .16, 2]).add('box', '#fff1e4', [0, .95, 0], [2.6, 1.7, 1.7]);
    const tw = (x, z, r, h, col) => { b.add('cyl', '#fff6ec', [x, h / 2, z], [r, h, r]).add('ring', '#ffd9e4', [x, h, z], [r, r, .35], [1.57, 0, 0]).add('cone', col, [x, h + r * 1.5, z], [r * 1.35, r * 3, r * 1.35]).add('lo', '#ffd24a', [x, h + r * 3.05, z], r * .2).add('ball', '#8fd0f5', [x, h * .74, z + r * .93], [r * .28, r * .42, .06]); };
    tw(-1.35, .75, .5, 2.5, '#ff8fb0'); tw(1.35, .75, .5, 2.5, '#ff8fb0'); tw(-1.3, -.7, .45, 3, '#b79af0'); tw(1.3, -.7, .45, 3, '#b79af0'); tw(0, -.2, .72, 3.3, '#ff7fa4');
    for (let k = 0; k < 5; k++) b.add('box', '#ffd9e4', [-.8 + k * .4, 1.9, .82], [.24, .26, .16]); b.add('box', '#c98652', [0, .55, .87], [.7, .95, .1]).add('cyl', '#c98652', [0, 1.02, .87], [.35, .1, .35], [1.57, 0, 0]).add('ring', '#ffd24a', [0, 1.02, .9], [.38, .38, .2]).add(SHAPES.heart, '#ff6f91', [0, 1.62, .88], .15).add('box', '#f7e6bd', [0, .17, 1.4], [.8, .06, 1.1]);
    for (const x of [-.7, .7]) b.add('ball', '#7cc668', [x, .4, 1.2], [.28, .3, .28]).add('lo', '#ff8fa8', [x, .62, 1.35], .08).add('lo', '#ffd24a', [x + .15, .5, 1.42], .07); return b; }],
});
const decoCache = {};
export const decoMesh = k => mesh(decoCache[k] ??= DECOS[k][2]().build());

/* ---------- 간식 ---------- */
export const SNACKS = {
  carrot: ['당근', () => clay().add('cone', '#ff8f3c', [0, .3, 0], [.2, .75, .2], [3.14, 0, 0]).add('ball', '#6cba63', [0, .8, 0], [.06, .2, .06]).pair('ball', '#6cba63', [.1, .76, 0], [.05, .18, .05], [0, 0, -.5])],
  fish: ['생선', () => clay().add('ball', '#6fb7e6', [0, .35, 0], [.42, .24, .14]).add('cone', '#6fb7e6', [-.5, .35, 0], [.2, .3, .08], [0, 0, -1.57]).pair('lo', INK, [.24, .4, .12], .035).add('ball', '#cfeaf7', [.02, .24, 0], [.28, .12, .13])],
  acorn: ['도토리', () => clay().add('ball', '#d9924c', [0, .3, 0], [.24, .32, .24]).add('dome', '#8a5a34', [0, .42, 0], [.29, .22, .29]).add('cyl', '#8a5a34', [0, .68, 0], [.03, .12, .03])],
  soup: ['따뜻한 우유', () => clay().add('taper', '#ff8f8a', [0, .28, 0], [.32, .5, .32], [3.14, 0, 0]).add('cyl', '#fffaf0', [0, .5, 0], [.27, .06, .27]).add('ring', '#ff8f8a', [.33, .3, 0], [.13, .15, .13]).add(SHAPES.heart, '#fff', [0, .3, .28], .1)],
  jelly: ['별 젤리', () => clay().add(SHAPES.star, '#ffd24a', [0, .4, 0], [.42, .42, .8])],
};
export const snackMesh = k => mesh(geoCache['s' + k] ??= SNACKS[k][1]().build(), MAT.soft);
export { mesh, prim };
