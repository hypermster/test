// 「친구들의 하루」의 모양들: 모닥불, 통나무 의자, 마시멜로, 체조 그루터기, 소풍 돗자리, 물수제비 돌
import * as THREE from '../vendor/three.module.min.js';
import { Clay, SHAPES, finely } from '../models.js';
import { soft } from '../shop/indoor.js';
const { sin, cos, PI, max, min, abs, sqrt } = Math, TAU = PI * 2, C = v => new THREE.Color(v);
const make = (f, k = 2) => finely(() => { const b = new Clay(); f(b); return b.build(); }, k), STONE = ['#a99fb0', '#bcb2bd', '#978ea6', '#c9bfc4'], BARK = '#8a5a3c', WOOD = '#f0cfa0';
/* 통나무 하나: 두 끝에 나이테가 보인다 */
const log = (b, p, q, r, bark = BARK) => { const u = new THREE.Vector3(...p), v = new THREE.Vector3(...q), d = v.clone().sub(u), l = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())), o = [e.x, e.y, e.z], at = k => u.clone().lerp(v, k).toArray(); b.add('cyl', bark, at(.5), [r, l, r], o); for (const k of [-.004, 1.004]) b.add('cyl', '#d9a86f', at(k), [r * .93, .02, r * .93], o).add('cyl', WOOD, at(k), [r * .78, .03, r * .78], o).add('cyl', '#d9a86f', at(k), [r * .46, .036, r * .46], o).add('cyl', WOOD, at(k), [r * .32, .042, r * .32], o); };

/* 모닥불 자리: 동그란 돌 울타리 안에 장작이 기대어 서 있다 */
export const pitGeo = () => make(b => {
  b.add('ball', '#5a4a4e', [0, .01, 0], [.82, .07, .82]).add('ball', '#7a5b52', [0, .04, 0], [.5, .07, .5]);
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, s = .17 + .05 * sin(k * 5.1); b.add('ball', STONE[k % 4], [sin(a) * .88, .1, cos(a) * .88], [s * 1.12, s * .86, s], [0, a, .2 * sin(k * 3)]); }
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + .35; log(b, [sin(a) * .56, .08, cos(a) * .56], [-sin(a) * .1, .62 + .04 * (k % 2), -cos(a) * .1], .085); }
  for (let k = 0; k < 7; k++) { const a = k * 2.4, r = .16 + .2 * (k % 3) / 2; b.add('ball', k % 2 ? '#ff8a3c' : '#ff5a3a', [sin(a) * r, .1, cos(a) * r], [.09, .06, .08]); }
});
/* 앉는 통나무: 위가 평평하고 이끼와 버섯이 났다 */
export const benchGeo = (w = 1.3) => make(b => { log(b, [-w / 2, .2, 0], [w / 2, .2, 0], .2); b.add('ball', '#7cc668', [-w * .2, .37, -.02], [.24, .05, .13]).add('ball', '#8fd47a', [-w * .08, .385, .05], [.13, .04, .09]); for (const [x, s] of [[w * .34, 1], [w * .42, .7]]) b.add('cyl', '#fff3e0', [x, .4, -.08], [.03 * s, .1 * s, .03 * s]).add('dome', '#ff7f7a', [x, .42 + .02 * s, -.08], [.085 * s, .07 * s, .085 * s]).add('ball', '#ffffff', [x + .03 * s, .47 + .02 * s, -.02], .014 * s); });
/* 장작더미 */
export const pileGeo = () => make(b => { for (const [x, y] of [[-.34, .14], [0, .14], [.34, .14], [-.17, .4], [.17, .4], [0, .66]]) log(b, [x, y, -.42], [x, y, .42], .135); });
/* 비 오는 날 모닥불을 지켜 주는 커다란 잎 지붕 */
export const leafRoof = () => make(b => {
  const N = 14, M = 9, P = (u, v) => { const w = 1.5 * sin(PI * min(1, u * .96 + .03)) ** .7, x = (v - .5) * 2 * w; return [x, 2.62 - .42 * (x / 1.5) ** 2 - .3 * (u - .45) ** 2 * 2 + .06 * abs(sin(v * PI * 5)), (u - .5) * 3.6]; };
  for (const d of [1, -1]) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = [P(i / N, j / M), P((i + 1) / N, j / M), P((i + 1) / N, (j + 1) / M), P(i / N, (j + 1) / M)], f = d > 0 ? q : q.reverse(), a = new THREE.Vector3(...f[1]).sub(new THREE.Vector3(...f[0])), e = new THREE.Vector3(...f[2]).sub(new THREE.Vector3(...f[0])), n = a.cross(e).normalize(); b.poly(f, n.toArray(), [C(j === 4 ? '#b6ea9c' : (i + j) % 2 ? '#6cc25f' : '#78cc68')]); }
  for (const [x, z] of [[-1.25, -.95], [1.25, -.95], [-1.25, 1], [1.25, 1]]) b.limb('#a8703f', [[x * 1.08, 0, z * 1.08, .06], [x, 1.2, z, .05], [x * .82, 2.4, z * .9, .045]], 14, 9);
});
/* 꼬치 막대: 손잡이가 원점, +x 쪽으로 뻗는다 */
export const stickGeo = () => make(b => { b.limb('#a8703f', [[-.15, 0, 0, .034], [.4, .012, 0, .03], [1, -.008, .008, .024], [1.62, 0, 0, .012]], 26, 9); b.add('ball', '#ff8fb5', [-.17, 0, 0], .05); });
/* 마시멜로: 네 면이 따로 익도록 둘레에 물감 자리를 넉넉히 둔다. 축은 x */
export function mellow() {
  const N = 48, L = [[-.5, 0], [-.5, .35], [-.485, .62], [-.43, .82], [-.33, .945], [-.18, 1], [0, 1.01], [.18, 1], [.33, .945], [.43, .82], [.485, .62], [.5, .35], [.5, 0]], P = [], I = [], n = L.length;
  for (let i = 0; i < n; i++) for (let j = 0; j <= N; j++) { const a = j / N * TAU, [x, r] = L[i]; P.push(x * .62, cos(a) * r * .27, sin(a) * r * .27); }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const V = g.attributes.normal; for (let i = 0; i < n; i++) { const a = i * (N + 1), b = a + N, x = V.getX(a) + V.getX(b), y = V.getY(a) + V.getY(b), z = V.getZ(a) + V.getZ(b), l = Math.hypot(x, y, z) || 1; V.setXYZ(a, x / l, y / l, z / l); V.setXYZ(b, x / l, y / l, z / l); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3)); g.N = N; g.n = n; return g;
}

/* ---------- 불꽃 ---------- */
/* 만화 같은 세 겹 불꽃. 늘 카메라를 보고 서며, uH 는 키, uL 은 바람에 기우는 정도 */
export const flameMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { uT: { value: 0 }, uH: { value: 1 }, uL: { value: 0 }, uS: { value: 0 }, uA: { value: 1 } },
  vertexShader: 'uniform float uH,uL;varying vec2 vQ;void main(){vQ=vec2(position.x*2.,position.y);vec4 o=modelMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);vec3 f=cameraPosition-o.xyz;f.y=0.;f=normalize(f);vec3 r=vec3(f.z,0.,-f.x);float y=position.y*uH*s;vec3 p=o.xyz+r*(position.x*s+uL*position.y*position.y*.7*s)+vec3(0.,y,0.)+f*.12*s;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
  fragmentShader: `uniform float uT,uS,uA;varying vec2 vQ;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float tongue(vec2 q,float w,float t){float y=q.y,b=(n(vec2(q.x*1.7+uS,y*2.3-t*2.4))-.5)*1.1+(n(vec2(q.x*3.9-uS,y*4.6-t*4.1))-.5)*.5;float x=q.x+b*y*.95;float g=w*pow(max(0.,1.-y),.62)*(.62+.6*sin(min(1.,y*2.1+.42)*2.2));return g-abs(x);}
void main(){vec2 q=vQ;float t=uT;
float a=tongue(q,.82,t),b=tongue(vec2(q.x,q.y*1.24),.62,t*1.13+4.),c=tongue(vec2(q.x,q.y*1.75),.4,t*1.27+9.);
float e=fwidth(a)+.02,A=smoothstep(-e,e,a);
vec3 k=mix(vec3(1.,.36,.2),vec3(1.,.5,.18),smoothstep(0.,.3,a));k=mix(k,vec3(1.,.64,.17),smoothstep(-.03,.05,b));k=mix(k,vec3(1.,.84,.46),smoothstep(-.03,.06,c));
float halo=exp(-4.2*max(0.,-a))*.2*smoothstep(1.02,.55,q.y)*smoothstep(1.,.6,abs(q.x));
float o=max(A*.97,halo)*uA*smoothstep(0.,.05,q.y+.03);if(o<.01)discard;k=pow(k,vec3(2.2));gl_FragColor=vec4(mix(vec3(1.,.24,.05),k,A),o);
#include <colorspace_fragment>
}` });
export const flameGeo = () => { const g = new THREE.PlaneGeometry(1, 1, 1, 10); g.translate(0, .5, 0); return g; };

/* ---------- 아침 체조 ---------- */
/* 체조 선생님이 올라서는 그루터기 */
export const stepGeo = () => make(b => { b.add('cyl', '#9a6a44', [0, .2, 0], [.72, .4, .72]).add('taper', '#86583a', [0, .06, 0], [.86, .14, .86]); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + .3; b.add('ball', '#86583a', [sin(a) * .74, .06, cos(a) * .74], [.2, .1, .26], [0, a, 0]); } for (const [r, y, c] of [[.7, .405, '#d9a86f'], [.6, .41, WOOD], [.42, .415, '#e0b27c'], [.33, .42, WOOD], [.17, .425, '#e0b27c'], [.09, .43, WOOD]]) b.add('disc', c, [0, y, 0], [r, .012, r]); b.add('ball', '#7cc668', [-.5, .4, .32], [.2, .05, .14]).add('ball', '#8fd47a', [-.62, .36, .12], [.13, .05, .12]); });
/* 체조 마당의 깃발 줄: 두 기둥 사이에 알록달록 삼각 깃발 */
export const buntGeo = () => make(b => { const W = 3.5, H = 3, col = ['#ff8fb5', '#ffd24a', '#7cd0a8', '#7cb8ff', '#c79bff']; for (const s of [-1, 1]) { b.add('cyl', '#fff6ea', [s * W, H / 2, 0], [.07, H, .07]).add('ball', '#ffd24a', [s * W, H + .06, 0], .14).add('taper', '#c9b0a0', [s * W, .08, 0], [.24, .16, .24]); for (let k = 0; k < 4; k++) b.add('cyl', '#ff9fc0', [s * W, .55 + k * .65, 0], [.074, .16, .074]); } const y = u => H - .1 - .62 * (1 - (2 * u - 1) ** 2), P = Array.from({ length: 9 }, (_, i) => [-W + W * 2 * i / 8, y(i / 8), 0, .02]); b.limb('#fff6ea', P, 40, 6); for (let k = 0; k < 13; k++) { const u = (k + .5) / 13, x = -W + W * 2 * u, t = y(u), c = C(col[k % 5]), d = c.clone().multiplyScalar(.86); for (const s of [1, -1]) { const q = [[x - .21, t, 0], [x, t - .44, .03 * s], [x + .21, t, 0]]; b.poly(s > 0 ? q : q.reverse(), [0, .1, s], [c, d, c]); } } });

/* ---------- 낮 도시락 소풍 ---------- */
/* 체크무늬 돗자리: 가장자리가 살짝 울퉁불퉁하고 술이 달렸다 */
export const matGeo = (w = 5, d = 3.4) => make(b => {
  const nx = 20, nz = 14, h = (x, z) => .035 + .014 * sin(x * 2.3 + z) + .01 * cos(z * 3.1 - x), A = C('#ff9aa8'), B = C('#fff7ee'), M = C('#ffc9cd'), col = (i, k) => (i >> 1 & 1) + (k >> 1 & 1) === 2 ? A : (i >> 1 & 1) + (k >> 1 & 1) === 1 ? M : B;
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const x0 = -w / 2 + w * i / nx, x1 = x0 + w / nx, z0 = -d / 2 + d * k / nz, z1 = z0 + d / nz, c = col(i, k); b.poly([[x0, h(x0, z0), z0], [x0, h(x0, z1), z1], [x1, h(x1, z1), z1], [x1, h(x1, z0), z0]], [0, 1, 0], [c, c, c, c]); }
  for (let k = 0; k < 24; k++) for (const s of [-1, 1]) { const z = -d / 2 + d * (k + .5) / 24; b.add('cyl', '#fff3e6', [s * (w / 2 + .05), .022, z], [.018, .13, .018], [0, 0, PI / 2]); }
}, 1);
/* 나무 쟁반과 접시, 바구니 */
export const trayGeo = (w = 3.3, d = 1.35) => make(b => { b.add(soft(w, .07, d, .03, 3), '#d8a46c', [0, .05, 0]); for (const s of [-1, 1]) { b.limb('#b87f4c', [[-w / 2, .1, s * d / 2, .045], [w / 2, .1, s * d / 2, .045]], 2, 8); b.limb('#b87f4c', [[s * w / 2, .1, -d / 2, .045], [s * (w / 2 + .03), .16, 0, .05], [s * w / 2, .1, d / 2, .045]], 8, 8); } for (let k = -2; k < 3; k++) b.add(soft(w * .96, .012, .03, .005, 1), '#c08a54', [0, .083, k * d / 6]); }, 1);
export const dishGeo = () => make(b => b.add('disc', '#ffffff', [0, .02, 0], [.42, .035, .42]).add('disc', '#8fcdf0', [0, .04, 0], [.37, .012, .37]).add('disc', '#fffdf8', [0, .046, 0], [.32, .012, .32]));
export const hamperGeo = () => make(b => { b.add('taper', '#c98f55', [0, .24, 0], [.5, .48, .36], [PI, 0, 0]); for (let k = 0; k < 4; k++) for (let i = 0; i < 16; i++) { const a = (i + (k % 2) * .5) / 16 * TAU, r = .4 + k * .026; b.add('ball', k % 2 ? '#d9a469' : '#b87c45', [sin(a) * r, .08 + k * .115, cos(a) * r * .72], [.075, .055, .05], [0, a, 0]); } b.limb('#b87c45', Array.from({ length: 13 }, (_, i) => { const a = PI * i / 12; return [cos(a) * .48, .46 + sin(a) * .42, 0, .035]; }), 24, 8); b.add('ball', '#ff9aa8', [.12, .5, .1], [.3, .07, .2]).add('ball', '#fff7ee', [-.16, .49, -.04], [.26, .07, .2]); });

/* ---------- 노을 물수제비 ---------- */
/* 납작한 조약돌 */
export const flatGeo = () => make(b => b.add('ball', '#b9b3c6', [0, 0, 0], [.17, .055, .13]).add('ball', '#d3cfdc', [.02, .022, .01], [.12, .038, .09]));
/* 물에 뜨는 꽃 등불: 꽃잎 두 겹과 가운데 촛불. lit 이면 안에서 빛이 비친다 */
export const lotusGeo = lit => make(b => { const P = lit ? ['#ff8fb0', '#ffa978', '#ffcf6e'] : ['#cfc6d8', '#e6e0ea', '#ffffff']; b.add('ball', lit ? '#8fd08a' : '#7d9a94', [0, .03, 0], [.46, .035, .46]); for (const [n, r, y, l, w, tilt, c, o] of [[9, .3, .1, .2, .115, .95, P[0], 0], [8, .21, .15, .18, .1, .6, P[1], .35]]) for (let k = 0; k < n; k++) { const a = k / n * TAU + o; b.add('ball', c, [sin(a) * r, y, cos(a) * r], [w, l, .035], [tilt, a, 0]); } b.add('cyl', P[2], [0, .16, 0], [.075, .18, .075]); if (lit) b.add('ball', '#ffb93a', [0, .31, 0], [.055, .07, .055]).add('cone', '#ffd86a', [0, .39, 0], [.045, .13, .045]); else b.add('cyl', '#8a7a72', [0, .27, 0], [.012, .05, .012]); });
