// 숲속 마을 구조대 — 모든 모형을 코드로 빚는다. 한 모형 = 정점 색이 들어간 합쳐진 메시 하나.
import * as THREE from './vendor/three.module.min.js';
import { CHARS, COATS, TURNS } from './chars.js';
import { geo, rigged, live, pose, heroParts, mixOf, poseHero } from './rig.js';
import { wear, snap, ready, tex, turning, bring } from './coat.js';
export { poseHero, snap, ready, tex }; export { clock, PIC, loaded, need, files } from './rig.js';

/* ---------- 모양 합치기 ---------- */
const prim = {
  ball: new THREE.SphereGeometry(1, 18, 13), lo: new THREE.SphereGeometry(1, 10, 7),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 14), cone: new THREE.ConeGeometry(1, 1, 16),
  box: new THREE.BoxGeometry(1, 1, 1), ring: new THREE.TorusGeometry(1, .22, 8, 22),
  smile: new THREE.TorusGeometry(1, .2, 6, 10, Math.PI), taper: new THREE.CylinderGeometry(.62, 1, 1, 16),
  bell: new THREE.CylinderGeometry(.36, 1, 1, 20), dome: new THREE.SphereGeometry(1, 18, 9, 0, 6.2832, 0, 1.62),
  disc: new THREE.CylinderGeometry(1, 1, 1, 24), roof: new THREE.ConeGeometry(1, 1, 4), mid: new THREE.SphereGeometry(1, 13, 9), mini: new THREE.SphereGeometry(1, 7, 5), bit: new THREE.SphereGeometry(1, 6, 3), tube: new THREE.CylinderGeometry(1, 1, 1, 7), stem: new THREE.CylinderGeometry(1, 1, 1, 5, 1, true),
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
const FADE = `{vec2 q=vLW.xz+vec2(sin(vLW.z*.9),cos(vLW.x*.9))*.5;float l=lifeAt(q);float g=dot(diffuseColor.rgb,vec3(.3,.5,.2));
      diffuseColor.rgb=mix(mix(vec3(g),uWither*(.35+g),.6),diffuseColor.rgb,l);
      diffuseColor.rgb+=l*(1.-l)*1.5*vec3(1.,.8,.4);}`;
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
      ${FADE}`);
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
// 모양과 뼈대는 chars.js, 각도마다의 그림은 skins/ 에 있다
export const ANIMALS = {
  rabbit: { name: '토끼', say: '깡충깡충 뛰는 걸 제일 좋아해요.' },
  deer: { name: '아기 사슴', say: '수줍지만 한번 친해지면 꼭 붙어 다녀요.' },
  fox: { name: '여우', say: '꼬리가 폭신폭신해서 낮잠 베개로 최고예요.' },
  cat: { name: '고양이', say: '햇볕 드는 모래밭을 찾는 데 천재예요.' },
  turtle: { name: '거북이', say: '느려 보여도 절대 포기하지 않아요.' },
  duck: { name: '아기 오리', say: '물웅덩이만 보면 첨벙 뛰어들어요.' },
  squirrel: { name: '다람쥐', say: '도토리를 어디에 숨겼는지 자꾸 잊어버려요.' },
  hedgehog: { name: '고슴도치', say: '가시가 뾰족해 보여도 마음은 말랑해요.' },
  bear: { name: '아기 곰', say: '꿀 냄새는 백 걸음 밖에서도 맡아요.' },
  penguin: { name: '아기 펭귄', say: '뒤뚱뒤뚱 걷다가 배로 쭉 미끄러져요.' },
  puppy: { name: '강아지', say: '눈이 오면 제일 먼저 뛰어나가요.' },
  seal: { name: '아기 물범', say: '박수 치기 대회에서 늘 일등이에요.' },
  sheep: { name: '솜사탕 양', say: '털에서 달콤한 딸기 냄새가 나요.' },
  unicorn: { name: '유니콘', say: '뿔을 만지면 하루 종일 기분이 좋아져요.' },
  hamster: { name: '햄스터', say: '볼 안에 젤리를 열두 개나 넣을 수 있어요.' },
};
const geoCache = {};
const cgeo = k => geoCache[k] ??= geo(k.endsWith('*') ? [k.slice(0, -1), k] : [k]);
export const CAST = [...Object.keys(ANIMALS), 'cloud_bad', 'cloud_good', 'tree'];      // 집 밖으로 나가려면 있어야 하는 모양들
export function animalMesh(kind, special) { return wear(live(rigged(cgeo(kind), CHARS[kind].b), kind), [kind], { crown: special }); }
// 도감 그림처럼 한 장면만 그릴 때: 고양이는 손을 흔든다
export function posed(m, kind) { m.userData.live.off = true; pose(m.bones, kind, 1, 0, 0, 0, { blink: 9, tw: 2, sit: 1, wave: 1 }, .01); return m; }
function crown(b, y, z, r, x = 0) {
  b.add('cyl', '#ffcf40', [x, y, z], [r, r * .5, r]);
  for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832 + 1.5708; b.add('cone', '#ffcf40', [x + Math.cos(a) * r * .85, y + r * .5, z + Math.sin(a) * r * .85], [r * .3, r * .8, r * .3]).add('lo', '#ff7f9d', [x + Math.cos(a) * r * .85, y + r * .95, z + Math.sin(a) * r * .85], r * .16); }
}

/* ---------- 먹구름 ---------- */
export function cloudMesh() { tex('cloud_good'); return wear(live(rigged(cgeo('cloud_bad'), CHARS.cloud_bad.b), 'cloud'), ['cloud_bad'], { pull: 0 }); }
export function smile(m) { m.geometry = cgeo('cloud_good'); m.userData.coat.swapTo('cloud_good'); }
export const mood = (m, sad) => m.userData.coat.tint(sad ? '#8f9bb5' : '#ffffff');      // 시무룩하면 푸르스름하게

/* ---------- 주인공 ---------- */
export const HAIR_COLORS = ['#6b4334', '#2f2a35', '#c4703c', '#f2c25c', '#f08aa8', '#8c6fd0', '#5fa8d8', '#7fc49a'];
export const CLOTH_COLORS = ['#ff837d', '#ffc247', '#7ccf7a', '#5fb8e8', '#a98be8', '#ff9fc4', '#ffffff', '#4d5f96'];
export const SKINS = ['#ffdac8', '#f6c9a2', '#d89f74', '#a06a48'];
export const LOOKS = {
  hair: [['bob', '단발', 0], ['twin', '양갈래', 0], ['pony', '높이 묶기', 30], ['long', '긴 머리', 40], ['bun', '똥머리', 40], ['curl', '뽀글머리', 60]],
  outfit: [['dress', '원피스', 0], ['overall', '멜빵바지', 0], ['rain', '우비', 40], ['hanbok', '한복', 70], ['fairy', '요정 옷', 90], ['gown', '공주 드레스', 120]],
  hat: [['none', '없음', 0], ['ribbon', '리본', 20], ['straw', '밀짚모자', 35], ['beret', '베레모', 45], ['bunny', '토끼 귀', 55], ['wreath', '꽃관', 60], ['wizard', '마법사 모자', 80], ['crown', '왕관', 150]],
  back: [['none', '없음', 0], ['bag', '가방', 25], ['cape', '망토', 50], ['bee', '꿀벌 날개', 70], ['butterfly', '나비 날개', 110]],
  spark: [['star', '별', 0], ['heart', '하트', 30], ['flower', '꽃', 45], ['snow', '눈송이', 60]],
};
const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const tint = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color('#fff'), k).getHexString();
const BIG = /straw|wizard|beret/, lin = c => new THREE.Color(c), CUT = { straw: 1.42, wizard: 1.42, beret: 1.42 };   // 큰 모자 속으로 들어가는 머리는 이 높이에서 자른다
export function heroModel(L) {
  const P = heroParts(L), X = !P.look && !P.plain && mixOf(L), need3 = P.look ? [P.look] : X ? X.src : [], skin = X?.base && tex(TURNS.hero_base.i).userData, lack = need3.filter(k => !turning(k)), late = lack.length || skin && !skin.ok, wait = late && Promise.all([...lack.map(bring), skin && skin.wait]).then(r => r.slice(0, -1).every(Boolean) && (!skin || skin.ok));
  const parts = X && !late && X.parts(), put = parts && Object.fromEntries(parts), keys = P.look ? [P.look] : P.base, coats = parts ? parts.map(q => q[0]) : P.look ? turning(P.look) || Object.keys(COATS).filter(k => k.startsWith(P.look + ':')) : P.base, up = P.cut ? CUT[L.hat] : 0, cut = k => up && k.replace(/^hero_|^.*:/, '') === P.cut.slice(5) && up;
  // 고른 색이 그림의 색과 다를 때만 물들인다
  const on = [0, L.skin ? 1 : 0, L.hairColor ? 1 : 0, L.outfitColor ? 1 : 0], to = [lin('#fff'), lin(SKINS[L.skin]), lin(HAIR_COLORS[L.hairColor]), lin(CLOTH_COLORS[L.outfitColor])], dyed = on.some(Boolean), main = k => { const q = CHARS[P.look || parts && X.main || (CHARS[k]?.m?.[3] ? k : '')]?.m?.[3]; return q ? new THREE.Color(...q) : lin(CLOTH_COLORS[0]); };
  const ref = k => [lin('#fff'), lin(SKINS[0]), lin(HAIR_COLORS[0]), main(k)], pal = dyed && ((k, c) => { if (c === 4 || c === 5) c = 3; if (!on[c]) return null; const r = ref(k)[c], t = to[c]; return [t.r / r.r, t.g / r.g, t.b / r.b].map(x => Math.min(8, x)); });
  const g = new THREE.Group(), m = rigged(geo(keys, pal || undefined, up ? cut : undefined), CHARS.hero_base.b); wear(m, coats, { dye: k => dyed && { ref: ref(k), to, on }, cut: parts ? k => put[k]?.cut : cut, put, low: parts && BIG.test(L.hat) }); g.add(m); return { g, m, wait, b: m.bones, s: { blink: 2, hop: 0, v: 0, y: 0, w: 0 } };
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
export function heartTree() { return wear(live(rigged(cgeo('tree'), CHARS.tree.b), 'tree'), ['tree'], { life: ['uniform vec3 uWither;' + LIFE, FADE, life] }); }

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
export const decoMesh = (k, c = '') => mesh(decoCache[k + c] ??= DECOS[k][2](c).build());   // c = 고른 색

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
