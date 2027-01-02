// 마을마다 다른 땅: 바닷가(모래, 파도, 나무 판자 길), 눈 마을(눈밭, 얼음, 눈 둔덕), 사탕 나라(크림 땅, 딸기 우유 못, 쿠키 길)
import * as THREE from './vendor/three.module.min.js';
import { Clay, lifeMat, MAT } from './models.js';
import { land } from './lush.js';
const TAU = 6.28319, rnd = (a, b) => a + Math.random() * (b - a), clay = () => new Clay();

/* ---------- 땅의 결: 그림 위에 화면 크기와 상관없이 또렷하게 그린다 ---------- */
const NOISE = `uniform sampler2D uMask;uniform float uLand;vec2 slope=vec2(0.);
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 nd(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=h1(i),b=h1(i+vec2(1.,0.)),c=h1(i+vec2(0.,1.)),e=h1(i+vec2(1.,1.));return vec3(mix(mix(a,b,u.x),mix(c,e,u.x),u.y),d*(vec2(b-a,c-a)+(a-b-c+e)*u.yx));}\n`;
const TOP = 'vec2 p=vLW.xz;float px=max(length(dFdx(p)),length(dFdy(p))),wild=smoothstep(.55,.95,texture2D(uMask,vec2(p.x,-p.y)/uLand+.5).g);';
const BUMP = 'normal=normalize(normal+mat3(viewMatrix)*vec3(-slope.x,0.,-slope.y));';
const SKINS = {
  sand: `${TOP}vec3 a=nd(p*.42);float w=p.x*2.1+p.y*6.6+a.x*7.,on=smoothstep(.36,.7,nd(p*.2+9.).x)*(.3+.7*wild);slope=on*cos(w)*vec2(2.1,6.6)*.028;
    diffuseColor.rgb*=.93+.12*a.x+on*sin(w)*.028;diffuseColor.rgb*=1.+(h1(floor(p*30.))-.5)*.13*clamp(1.4-px*30.,0.,1.);`,
  snow: `${TOP}vec3 a=nd(p*.5),b=nd(p*1.7+4.);slope=(a.yz*.5*.62+b.yz*1.7*.1)*(.25+.75*wild);diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.86,.93,1.),diffuseColor.rgb*1.03,smoothstep(.15,.75,a.x));
    {vec2 c=floor(p*5.),f=fract(p*5.)-.5;float h=h1(c);if(h>.93){float s=pow(.5+.5*sin(uTime*2.2+h*900.),6.);diffuseColor.rgb+=s*.55*smoothstep(.17+px*3.,.02,length(f-(vec2(h1(c+3.),h1(c+7.))-.5)*.5));}}`,
  candy: `${TOP}vec3 a=nd(p*.62),b=nd(p*vec2(1.6,1.1)+a.x*2.);slope=(a.yz*.34+b.yz*.13)*(.2+.8*wild);diffuseColor.rgb*=.95+.09*a.x;
    for(int k=0;k<2;k++){vec2 q=p*(k==0?1.55:1.9)+float(k)*17.3,c=floor(q),f=fract(q)-.5;float h=h1(c+float(k)*41.);if(h<.62&&wild>.5){float t=h1(c+5.)*6.283;vec2 o=(vec2(h1(c+11.),h1(c+19.))-.5)*.42,d=vec2(cos(t),sin(t)),e=f-o;float L=clamp(dot(e,d),-.15,.15),r=length(e-d*L),sh=length(e+vec2(-.035,-.045)-d*clamp(dot(e+vec2(-.035,-.045),d),-.15,.15)),aa=px*1.6;
      diffuseColor.rgb*=1.-.22*(1.-smoothstep(.05,.105+aa,sh));int n=int(h*8.06);vec3 s=n==0?vec3(1.,.36,.5):n==1?vec3(1.,.78,.25):n==2?vec3(.42,.78,.95):n==3?vec3(.62,.86,.5):vec3(.74,.56,.97);s*=s;float z=1.-smoothstep(.062-aa*.5,.062+aa*.5,r);diffuseColor.rgb=mix(diffuseColor.rgb,s*(1.12-r*4.)+.25*smoothstep(.03,.0,length(e-d*L+vec2(.018,.022))),z);}}`,
};
export const skin = k => SKINS[k] && { key: k, pre: NOISE, color: SKINS[k], bump: BUMP, u: { uMask: { get value() { return land.mask; } }, uLand: { get value() { return land.size; } } } };

/* ---------- 물: 바다, 물웅덩이, 얼음, 딸기 우유 ---------- */
const wet = (key, body) => ({ key, vert: 'attribute float shore;varying float vS;\n', put: 'vS=shore;', pre: NOISE + 'varying float vS;uniform vec3 uA,uB,uF;\n', color: `vec2 p=vLW.xz;${body}`, bump: BUMP });
const WATER = {
  sea: wet('sea', `float t=uTime,s=vS+.32*sin(t*.9+p.x*.33+p.y*.27)+.1*sin(t*1.7+p.x*1.1);vec3 a=nd(p*.9+vec2(t*.22,-t*.13)),b=nd(p*2.1-vec2(t*.3,t*.2));vec3 c=mix(uA,uB,smoothstep(.3,4.2,s+a.x*.7));
    float f=smoothstep(.34,.12,s+b.x*.16),l=smoothstep(.09,.0,abs(fract(s*.42-t*.12+a.x*.22)-.5)-.015)*smoothstep(5.5,1.,s)*step(.3,b.x+.16);c=mix(c,uF,clamp(f+l*.6,0.,1.));c+=.5*smoothstep(.8,.93,a.x*b.x*1.45)*uF;
    float g=1.-smoothstep(.0,.05,abs(a.x+b.x*.45-.72));c+=.07*g;slope=a.yz*.16;diffuseColor.rgb=c;diffuseColor.a*=smoothstep(-.05,.16,s);`),
  ice: wet('ice', `vec3 a=nd(p*.7),b=nd(p*2.3+a.yz*.6);vec3 c=mix(uA,uB,smoothstep(.1,1.6,vS+a.x*.5));float k=smoothstep(.03,.0,abs(b.x-.5))*.5*smoothstep(.2,.8,vS),r=smoothstep(.62,.72,sin((p.x+p.y)*1.3+a.x*2.)*.5+.5);c=mix(c,uF,k+r*.28);c=mix(uF,c,smoothstep(.02,.3,vS));diffuseColor.rgb=c;`),
  /* 작은 못과 물놀이장: 밀물 썰물 없이 잔물결과 빛 그물만 일렁인다 */
  pond: wet('pond', `float t=uTime;vec2 e=mat2(.8,.6,-.6,.8)*p;vec3 a=nd(e*.85+vec2(t*.17,-t*.1)+.35*sin(p.yx*1.3+t*.3)),b=nd(p*2.2-vec2(t*.27,t*.19)+a.yz*.4),w=nd(vec2(e.x*1.1,e.y*3.4)+b.yz*.35+vec2(t*.1,t*.22));float s=vS+(b.x-.5)*.14+.025*sin(t*1.3+p.x*1.7+p.y*1.3);vec3 c=mix(uA,uB,smoothstep(.05,1.5,s+(a.x-.5)*.7));
    float g=1.-smoothstep(.0,.085,abs(a.x*.8+b.x*.5-.65)),g2=1.-smoothstep(.0,.05,abs(b.x*.7+a.x*.35-.5));c+=(.13*g+.09*g2)*mix(vec3(1.),uA,.35);
    float f=smoothstep(.15,.07,s),r=smoothstep(.045,.0,abs(s-.36-.06*sin(t*.8+p.x*1.1)))*smoothstep(.42,.56,b.x)*.5;c=mix(c,uF,clamp(f*.85+r,0.,1.));c+=.42*smoothstep(.7,.84,w.x*.74+a.x*.3)*uF;slope=a.yz*.12+b.yz*.05;diffuseColor.rgb=c;`),
  milk: wet('milk', `float t=uTime*.35;vec3 a=nd(p*.8+vec2(t*.4,t*.2)),b=nd(p*1.6+a.yz*1.1-t*.3);vec3 c=mix(uA,uB,smoothstep(.0,1.5,vS));c=mix(c,uF,smoothstep(.06,.0,abs(b.x-.52))*.55+smoothstep(.26,.1,vS+a.x*.12));slope=a.yz*.22;diffuseColor.rgb=c;`),
};
export function water(kind, cols) { const [A, B, F] = cols.map(c => ({ value: new THREE.Color(c) })); return lifeMat({ transparent: kind === 'sea', depthWrite: kind !== 'sea', skin: { ...WATER[kind], u: { uA: A, uB: B, uF: F, uMask: { value: null }, uLand: { value: 1 } } } }); }
export const coast = (a, r) => r + 4.2 + Math.sin(a * 5) * 1.3 + Math.sin(a * 9 + 2) * .8;      // 바닷가 물가의 굴곡 (땅 그림과 같은 식)
export function ringSea(P, r) {
  const n = 120, S = [-.9, 0, .6, 1.6, 4, 12, 60], p = [], s = [], I = [], N = []; for (let i = 0; i <= n; i++) { const a = -i / n * TAU, q = coast(-a, r); for (const k of S) { p.push(Math.cos(a) * (q + k), .035, -Math.sin(a) * (q + k)); s.push(k); N.push(0, 1, 0); } }
  const m = S.length; for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; I.push(a, b, a + 1, b, b + 1, a + 1); }
  return shape(p, s, N, I);
}
export const sheet = (p, s, N, I) => shape(p, s, N, I);
const shape = (p, s, N, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('shore', new THREE.Float32BufferAttribute(s, 1)); g.setIndex(I); return g; };
const wob = (a, q) => 1 + .1 * Math.sin(a * 2 + q) + .07 * Math.sin(a * 3 + q * 2.3) + .03 * Math.sin(a * 5 + q);
function pool(L) {      // 못을 모두 한 덩어리로
  const p = [], s = [], N = [], I = [], n = 32, S = [0, .45, .75, .9, 1]; for (const o of L) { const b = p.length / 3, m = S.length; for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = o.r * wob(a, o.q); for (const k of S) { p.push(o.x + Math.cos(a) * q * k, .04, o.z + Math.sin(a) * q * k); s.push(o.r * (1 - k)); N.push(0, 1, 0); } } for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = b + i * m + j, c = a + m; I.push(a, c, a + 1, c, c + 1, a + 1); } }
  return shape(p, s, N, I);
}

/* ---------- 길 위에 놓는 것 ---------- */
// 길(굽은 선)을 따라 일정한 거리마다: [x, z, 나아가는 방향]
function along(paths, step, off = () => false) { const out = []; for (const p of paths) { const at = t => { const u = 1 - t; return [u * u * p[0] + 2 * u * t * p[2] + t * t * p[4], u * u * p[1] + 2 * u * t * p[3] + t * t * p[5]]; }; let q = at(0), d = step, mine = []; for (let i = 1; i <= 240; i++) { const n = at(i / 240), l = Math.hypot(n[0] - q[0], n[1] - q[1]); d += l; if (d >= step) { d = 0; if (!off(n[0], n[1]) && !out.some(o => Math.hypot(o[0] - n[0], o[1] - n[1]) < 1.9)) mine.push([n[0], n[1], Math.atan2(n[0] - q[0], n[1] - q[1])]); } q = n; } out.push(...mine); } return out; }
const _o = new THREE.Object3D(), _c = new THREE.Color();
// 같은 모양 여러 개. 색을 하나하나 조금씩 다르게 할 수 있다. 구역마다 따로 묶어 안 보이는 쪽은 그리지 않는다
function many(world, geo, L, { cast = false, cols, mat = MAT.life } = {}) { const cells = {}; for (const q of L) (cells[Math.floor(q.x / 26) + ',' + Math.floor(q.z / 26)] ??= []).push(q); for (const C of Object.values(cells)) { const m = new THREE.InstancedMesh(geo, mat, C.length); C.forEach((q, i) => { _o.position.set(q.x, q.y || 0, q.z); _o.rotation.set(q.rx || 0, q.a || 0, q.rz || 0, 'YXZ'); Array.isArray(q.s) ? _o.scale.set(...q.s) : _o.scale.setScalar(q.s || 1); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); if (cols) m.setColorAt(i, _c.set(cols[i % cols.length]).multiplyScalar(rnd(.92, 1.05))); }); m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); m.matrixAutoUpdate = false; world.add(m); } }
const G = {}, geo = (k, f) => G[k] ??= f();
const plank = () => geo('plank', () => { const b = clay(); b.add('box', '#ffffff', [0, .03, 0], [2.5, .07, .31]); for (const x of [-1.08, 1.08]) b.add('bit', '#8d7355', [x, .068, 0], [.035, .012, .035]); return b.build(); });
const cookie = () => geo('cookie', () => { const b = clay().add('disc', '#d89a55', [0, .03, 0], [.6, .09, .6]).add('disc', '#eab673', [0, .075, 0], [.52, .05, .52]); [[.1, .2], [-.24, .12], [.28, -.1], [-.08, -.27], [-.3, -.18], [.2, -.33], [.02, -.03], [.36, .16], [-.14, .36]].forEach(([x, z], i) => b.add('bit', i % 4 === 3 ? '#ff8fb0' : '#6e4129', [x, .1, z], [.07, .04, .06])); return b.build(); });
/* 눈 둔덕: 땅에 묻혀 보이지 않는 아래쪽은 만들지 않는다 */
const mound = (n = 13, h = 4) => geo('mound' + n, () => { const g = clay().add(new THREE.SphereGeometry(1, n, h, 0, TAU, 0, 1.75), '#ffffff', [0, 0, 0], [1, 1, 1]).build(), P = g.attributes.position, C = g.attributes.color; for (let i = 0; i < P.count; i++) { const k = Math.min(1, Math.max(0, P.getY(i) * 1.5)); C.setXYZ(i, .85 + .15 * k, .91 + .09 * k, .98 + .02 * k); } return g; });
const COVER = {      // 땅에 흩어 놓는 작은 것들
  starfish: () => { const b = clay(); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; for (let i = 0; i < 3; i++) b.add('bit', i ? '#ff9170' : '#ffa686', [Math.cos(a) * (.05 + i * .075), .04 - i * .008, Math.sin(a) * (.05 + i * .075)], [.075 - i * .016, .045 - i * .009, .075 - i * .016]); for (let i = 0; i < 2; i++) b.add('bit', '#ffd9c4', [Math.cos(a) * (.07 + i * .07), .078 - i * .014, Math.sin(a) * (.07 + i * .07)], .014); } return b.build(); },
  scallop: () => { const b = clay(); for (let k = -3; k <= 3; k++) b.add('bit', k % 2 ? '#fff4ea' : '#ffc2ae', [Math.sin(k * .36) * .15, .05, -Math.cos(k * .36) * .15 + .1], [.042, .045, .14], [.25, -k * .36, 0]); return b.add('bit', '#ffb39c', [0, .04, .12], [.08, .035, .035]).build(); },
  conch: () => { const b = clay(); for (let k = 0; k < 6; k++) b.add('mini', k % 2 ? '#f7d9bb' : '#e9b98f', [k * .058 - .12, .07 - k * .006, 0], [.05, .085 - k * .012, .085 - k * .012]); return b.add('bit', '#ff9f8a', [-.16, .055, .035], [.04, .05, .05]).build(); },
  pebbles: () => { const b = clay(); [[0, 0, .1, '#cfc4b8'], [.17, .06, .075, '#e6ddd2'], [-.12, .13, .065, '#b9aca2'], [.05, -.15, .06, '#dccfbf']].forEach(([x, z, r, c]) => b.add('bit', c, [x, r * .4, z], [r, r * .62, r * .85])); return b.build(); },
  coral: () => { const b = clay(); for (let k = 0; k < 7; k++) { const a = k * .9, l = .22 + (k % 3) * .09; b.add('tube', '#ff8d86', [Math.cos(a) * .07, l * .5, Math.sin(a) * .07], [.034, l, .034], [Math.sin(a) * .45, 0, -Math.cos(a) * .45]).add('bit', '#ffc4bd', [Math.cos(a) * (.07 + l * .22), l * .98, Math.sin(a) * (.07 + l * .22)], .046); } return b.build(); },
  snowtuft: () => { const b = clay(), c = new THREE.Color('#7fb4ae'), e = new THREE.Color('#f4fcff'); for (let k = 0; k < 9; k++) { const a = k * 2.4, x = Math.cos(a) * .05, z = Math.sin(a) * .05, l = .1 + (k % 3) * .06, h = .3 + (k * 5 % 4) * .07, P = [[x - .034, 0, z], [x + .034, 0, z], [x + Math.cos(a) * l, h, z + Math.sin(a) * l]]; b.poly(P, [0, 1, 0], [c, c, e]).poly([P[1], P[0], P[2]], [0, 1, 0], [c, c, e]); } return b.build(); },
  berry: () => { const b = clay().add('mini', '#ffffff', [0, .06, 0], [.34, .1, .3]); for (let k = 0; k < 6; k++) { const a = k * 1.05; b.add('stem', '#7a5a48', [Math.cos(a) * .07, .22, Math.sin(a) * .07], [.014, .34, .014], [Math.sin(a) * .5, 0, -Math.cos(a) * .5]).add('bit', '#f2475a', [Math.cos(a) * .16, .38 + (k % 2) * .05, Math.sin(a) * .16], .052); } return b.build(); },
  crystal: () => { const b = clay(); [[0, 0, .42, 0], [.13, .05, .26, .35], [-.12, .04, .3, -.3], [.02, -.12, .22, .1]].forEach(([x, z, h, t], i) => b.add('hex', i % 2 ? '#bfe4ff' : '#8fccf7', [x, h * .5, z], [.075, h, .075], [0, 0, -t]).add('bit', '#ffffff', [x + t * h * .5, h * .9, z], .022)); return b.build(); },
  marsh: () => { const b = clay(); [[0, 0, '#ffffff', 0], [.2, .1, '#ffd3e2', .6], [-.13, .17, '#d8f3ee', 1.2]].forEach(([x, z, c, a]) => b.add('tube', c, [x, .075, z], [.085, .15, .085], [0, a, 0]).add('bit', c, [x, .15, z], [.084, .03, .084])); return b.build(); },
  sweet: () => { const b = clay().add('mini', '#8fd8f0', [0, .1, 0], [.12, .095, .1]).add('mini', '#ffffff', [0, .1, 0], [.05, .1, .105]); for (const s of [-1, 1]) b.add('hex', '#c9f0fb', [s * .19, .1, 0], [.085, .12, .03], [0, 0, s * 1.57]); return b.build(); },
  sweet2: () => { const b = clay().add('mini', '#ff8fb0', [0, .1, 0], [.12, .095, .1]).add('mini', '#ffe9a8', [0, .1, 0], [.05, .1, .105]); for (const s of [-1, 1]) b.add('hex', '#ffd0de', [s * .19, .1, 0], [.085, .12, .03], [0, 0, s * 1.57]); return b.build(); },
  drops: () => { const b = clay(); [[0, 0, .13, '#ffd24a'], [.2, .08, .1, '#8fe0a0'], [-.1, .18, .09, '#ff8fb8']].forEach(([x, z, r, c]) => b.add('dome', c, [x, 0, z], [r, r * 1.25, r])); return b.build(); },
};
/* 땅을 꾸민다. P.land = { path: 길에 놓을 것, pool: 못, cover: 흩어 놓을 것 }, ok(x, z, 넉넉함) = 빈자리인지 */
export function furnish(world, P, { paths, spots, r, ok, taken, hard, clear = () => true }) {
  const D = P.land; if (!D) return; const own = m => { m.userData.own = true; m.receiveShadow = true; world.add(m); return m; }, open = (x, z) => spots.some(s => Math.hypot(s.x - x, s.z - z) < s.r + .1), by = nearby(paths);
  if (P.sea) own(new THREE.Mesh(ringSea(P, r), water('sea', D.sea))).renderOrder = 1;
  if (D.pool) { const L = []; for (let k = 0; k < 500 && L.length < D.pool.n; k++) { const a = rnd(0, TAU), d = rnd(11, r - 5), x = Math.cos(a) * d, z = Math.sin(a) * d, q = rnd(...D.pool.r); if (!ok(x, z, q + 1)) continue; L.push({ x, z, r: q, q: rnd(0, 6) }); taken.push({ x, z, r: q + .7 }); if (D.pool.wall) hard.push({ x, z, r: q * .92 }); land.holes.push({ x, z, r: q + .7 }); }
    const { g, k, u } = land; for (const o of L) for (const [e, c] of D.pool.rim) { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, q = o.r * wob(a, o.q) + e; g.lineTo(u(o.x + Math.cos(a) * q), u(o.z + Math.sin(a) * q)); } g.fill(); } land.map.needsUpdate = true;
    if (L.length) own(new THREE.Mesh(pool(L), water(D.pool.k, D.pool.cols)));
    if (D.pool.k === 'ice') many(world, mound(), L.flatMap(o => Array.from({ length: 13 }, (_, i) => { const a = i / 13 * TAU + rnd(-.1, .1), q = o.r * wob(a, o.q) + .2; return { x: o.x + Math.cos(a) * q, z: o.z + Math.sin(a) * q, s: [rnd(.4, .62), rnd(.13, .24), rnd(.32, .5)], a: -a }; }))); }
  if (D.path === 'plank') many(world, plank(), along(paths, .37, open).map(([x, z, a]) => ({ x, z, a: a + rnd(-.045, .045), y: rnd(-.012, .012), s: [rnd(.94, 1.05), 1, 1] })), { cols: ['#e8c48e', '#dcb27a', '#f0d2a2', '#d5a970'] });
  if (D.path === 'bank') { const L = []; for (const [x, z, a] of along(paths, P.frost ? 1.05 : .8, open)) for (const s of [-1, 1]) { const q = (P.frost ? 2.05 : 1.7) + rnd(-.12, .2), X = x + Math.cos(a) * q * s, Z = z - Math.sin(a) * q * s; if (open(X, Z) || !clear(X, Z) || by(X, Z, P.frost ? 1.75 : 1.4)) continue; const f = P.frost, w = f ? rnd(.5, .95) : rnd(.34, .62); L.push({ x: X, z: Z, a: a + rnd(-.35, .35), s: [w, f ? rnd(.12, .26) : w * rnd(.3, .52), f ? rnd(.95, 1.7) : rnd(.7, 1.15)] }); if (Math.random() < .4) L.push({ x: X + Math.cos(a) * s * rnd(.4, .8), z: Z - Math.sin(a) * s * rnd(.4, .8), a: rnd(0, 6), s: [rnd(.4, .8), rnd(.12, .2), rnd(.5, .9)] }); } many(world, mound(), L, { mat: MAT.heap }); }
  if (D.path === 'cookie') many(world, cookie(), along(paths, .98, open).flatMap(([x, z, a], i) => { const s = i % 2 ? .52 : -.52; return [{ x: x + Math.cos(a) * s, z: z - Math.sin(a) * s, a: rnd(0, 6), s: rnd(.88, 1.12) }, ...(i % 3 ? [] : [{ x: x - Math.cos(a) * s * 1.35, z: z + Math.sin(a) * s * 1.35, a: rnd(0, 6), s: rnd(.5, .66) }])]; }), { cast: false });
  for (const s of spots) if (D.ring) many(world, geo('c' + D.ring, COVER[D.ring] || (() => mound())), Array.from({ length: Math.round(s.r * 3.1) }, (_, i, A) => { const a = i / (s.r * 3.1) * TAU + rnd(-.05, .05), q = s.r + .28 + rnd(-.1, .1); return { x: s.x + Math.cos(a) * q, z: s.z + Math.sin(a) * q, a: rnd(0, 6), s: D.ring === 'mound' ? [rnd(.4, .7), rnd(.14, .28), rnd(.5, .85)] : rnd(1, 1.5) }; }).filter(q => !by(q.x, q.z, 1.5)));
}
/* 길들의 점(near 와 같은 스물다섯 점)과 테두리 상자를 한 번 셈해 두고, (x, z) 에서 T 안에 길이 있는지 알려 주는 함수를 돌려준다. paths.some(p => near(p, x, z) < T) 와 같은 답 */
export const nearby = paths => { const S = paths.map(p => { const s = new Float64Array(54); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t, X = u * u * p[0] + 2 * u * t * p[2] + t * t * p[4], Z = u * u * p[1] + 2 * u * t * p[3] + t * t * p[5]; s[i * 2] = X; s[i * 2 + 1] = Z; if (X < a) a = X; if (Z < b) b = Z; if (X > c) c = X; if (Z > d) d = Z; } s[50] = a; s[51] = b; s[52] = c; s[53] = d; return s; }); return (x, z, T) => { const TT = T * T; for (const s of S) { if (x < s[50] - T || x > s[52] + T || z < s[51] - T || z > s[53] + T) continue; for (let i = 0; i < 50; i += 2) { const dx = s[i] - x, dz = s[i + 1] - z; if (dx * dx + dz * dz < TT) return true; } } return false; }; };
export const near = (p, x, z) => { let b = 99; for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; b = Math.min(b, Math.hypot(u * u * p[0] + 2 * u * t * p[2] + t * t * p[4] - x, u * u * p[1] + 2 * u * t * p[3] + t * t * p[5] - z)); } return b; };
export function litter(world, P, r, clear, trees) {      // 나무를 심은 다음에: 작은 것들, 나무 발치의 눈 더미
  const D = P.land; if (!D) return; for (const [k, n, lo, hi] of D.cover) { const L = []; for (let i = 0; i < n * 3 && L.length < n; i++) { const a = rnd(0, TAU), d = Math.sqrt(Math.random()) * (r + 2), x = Math.cos(a) * d, z = Math.sin(a) * d; if (clear(x, z)) L.push({ x, z, a: rnd(0, 6), s: rnd(lo, hi) }); } many(world, geo('c' + k, COVER[k]), L); }
  if (D.heap) many(world, mound(9, 3), trees.flatMap(t => Array.from({ length: 3 }, (_, i) => { const a = i * 2.1 + t.x; return { x: t.x + Math.cos(a) * .45, z: t.z + Math.sin(a) * .45, a, s: [rnd(.6, .85) * t.s, rnd(.22, .34), rnd(.55, .75) * t.s] }; })), { mat: MAT.heap });
}

/* ---------- 발자국 ---------- */
export function prints(world, col, op = .5, ok = () => true) {
  const N = 46, m = new THREE.InstancedMesh(geo('print', () => clay().add('bit', '#ffffff', [0, 0, .03], [.075, .004, .105]).add('bit', '#ffffff', [0, 0, -.1], [.055, .004, .055]).build()), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false }), N); m.frustumCulled = false; m.userData.own = false; const L = []; let i = 0, side = 1, lx = 1e9, lz = 0;
  _o.scale.setScalar(0); _o.updateMatrix(); for (let k = 0; k < N; k++) m.setMatrixAt(k, _o.matrix); world.add(m); m.renderOrder = 2;
  return (h, dt) => { if (Math.hypot(h.x - lx, h.z - lz) > .52) { if (lx < 1e8 && ok(h.x, h.z)) { side = -side; L[i] = { x: h.x - Math.cos(h.a) * .13 * side, z: h.z + Math.sin(h.a) * .13 * side, a: h.a, t: 0 }; i = (i + 1) % N; } lx = h.x; lz = h.z; }
    L.forEach((q, k) => { q.t += dt; const s = 1.25 * Math.max(0, Math.min(1, (13 - q.t) / 4)); _o.position.set(q.x, .055, q.z); _o.rotation.set(0, q.a, 0); _o.scale.set(s, 1, s); _o.updateMatrix(); m.setMatrixAt(k, _o.matrix); }); m.instanceMatrix.needsUpdate = true; };
}
