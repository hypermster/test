// 풀밭: 화면에 보이는 네모 안에만 풀잎을 심는다. 가까운 곳은 휘어지는 긴 잎, 먼 곳은 넓은 잎이라 마을이 아무리 넓어도 그리는 양이 비슷하다.
// 들꽃도 같은 방법으로 점점이 심는다. 바람이 지나가면 물결처럼 눕고 반짝인다.
import * as THREE from './vendor/three.module.min.js';
import { life, LIFE } from './models.js';

const PUSH = 6;
export const land = { map: null, mask: null, size: 1, g: null, m: null };              // 지금 땅의 그림과 풀 자리 (흰 곳에만 풀이 난다)
const U = { uMask: { value: null }, uMap: { value: null }, uLand: { value: 1 }, uEye: { value: new THREE.Vector2() }, uPush: { value: Array.from({ length: PUSH }, () => new THREE.Vector3(0, 0, -1)) }, uTall: { value: 1 }, uTip: { value: new THREE.Color(1.3, 1.22, .72) }, uRoot: { value: new THREE.Color(.42, .6, .56) }, uBloom: { value: Array.from({ length: 4 }, () => new THREE.Color('#fff')) }, uSheen: { value: new THREE.Vector3(1.5, 1, .5) }, uDrift: { value: 0 }, uEco: { value: null }, uEcoK: { value: 0 }, uLens: { value: 1 } };
/* 자리 지도 (eco.js): 칸마다 [볕, 물기, 밟힘, 풀이 덮는 몫]. 없으면 어디나 볕 잘 드는 풀밭으로 본다 */
export const habitat = t => { U.uEco.value = t; U.uEcoK.value = t ? 1 : 0; };
// 고리마다 [네모의 크기, 네모 하나의 잎 수, 잎의 마디, 잎의 반 너비, 나타나는 거리 둘, 사라지는 거리 둘]
const RINGS = [[2, 200, 3, .026, -2, -1, 17, 23], [4, 230, 2, .054, 17, 23, 36, 46], [8, 280, 1, .125, 36, 46, 78, 92]], BLOOM = [4, 24, 50, 64];

let seed = 5; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, TAU = 6.28319;
const pack = (at, I, sizes) => { const g = new THREE.InstancedBufferGeometry(); for (const k in at) g.setAttribute(k, new THREE.Float32BufferAttribute(at[k], sizes[k])); g.setIndex(I); g.setAttribute('cell', new THREE.InstancedBufferAttribute(new Float32Array(1), 2)); return g; };
// 잎은 포기마다 모여 나고, 포기 가운데에서 바깥으로 휘어진다
function blades([size, per, joint, half]) {
  const P = [], N = [], B = [], C = [], I = [], tuft = Math.max(6, Math.round(per / 7)), rows = joint === 3 ? [0, .38, .74] : joint === 2 ? [0, .5] : [0], wide = [1, .86, .5];
  for (let k = 0; k < per; k++) {
    const t = k % tuft, cx = (t * .7548777 % 1) * 2 - 1, cz = (t * .5698403 % 1) * 2 - 1, a = R() * TAU, r = Math.sqrt(R()) * .3 * Math.min(1.6, size / 2.4), x = cx * size / 2 + Math.cos(a) * r, z = cz * size / 2 + Math.sin(a) * r, h = (.3 + R() * .24) * (1.12 - r * .4), f = a + (R() - .5) * 1.7, bend = .16 + R() * .34 + r * .3, w = half * (.75 + R() * .5), s = R(), b = P.length / 3, put = (e, y) => { P.push(-Math.sin(f) * w * e, y, Math.cos(f) * w * e); N.push(0, 1, 0); B.push(x, z, h, bend); C.push(k / per, s, f); };
    rows.forEach((y, i) => { put(-wide[i], y); put(wide[i], y); }); put(0, 1);
    for (let i = 0; i < rows.length - 1; i++) { const q = b + i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } const e = b + rows.length * 2 - 2; I.push(e, e + 1, e + 2);
  }
  const g = pack({ position: P, normal: N, blade: B, luck: C }, I, { position: 3, normal: 3, blade: 4, luck: 3 }); g.userData = { n: I.length / per, per }; return g;
}
// 들꽃: 꽃잎 다섯이나 여덟 장이 난 작은 얼굴. 멀리서는 빛깔 점으로 보인다
function blooms([size, per]) {
  const P = [], N = [], B = [], C = [], I = [];
  for (let k = 0; k < per; k++) {
    const x = ((k * .7548777 + .13) % 1 - .5) * size, z = ((k * .5698403 + .37) % 1 - .5) * size, kind = R() < .46 ? 0 : R() < .5 ? 1 : R() < .5 ? 2 : 3, m = kind ? 5 : 8, r = (kind ? .088 : .108) * (.8 + R() * .4), h = .52 + R() * .12, s = R(), tilt = R() * TAU, b = P.length / 3, n = m * 2, put = (px, pz, y, mid) => { P.push(px, y, pz); N.push(0, 1, 0); B.push(x, z, h, tilt); C.push(k / per, s, kind + mid); };
    put(0, 0, .012, .5); for (let i = 0; i < n; i++) { const a = i / n * TAU, q = i % 2 ? r * (kind ? .62 : .66) : r; put(Math.cos(a) * q, Math.sin(a) * q, i % 2 ? 0 : .02, 0); } for (let i = 0; i < n; i++) I.push(b, b + 1 + (i + 1) % n, b + 1 + i);
    const c = P.length / 3; put(0, 0, .036, .5); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; put(Math.cos(a) * r * .3, Math.sin(a) * r * .3, .026, .5); } for (let i = 0; i < 5; i++) I.push(c, c + 1 + (i + 1) % 5, c + 1 + i);
  }
  const g = pack({ position: P, normal: N, blade: B, luck: C }, I, { position: 3, normal: 3, blade: 4, luck: 3 }); g.userData = { n: I.length / per, per }; return g;
}
const HEAD = `attribute vec4 blade;attribute vec2 cell;attribute vec3 luck;uniform sampler2D uMask;uniform sampler2D uMap;uniform float uLand;uniform float uTall;uniform vec2 uEye;uniform float uLens;uniform vec3 uPush[${PUSH}];uniform vec3 uWither;uniform vec3 uTip;uniform vec3 uRoot;uniform vec3 uBloom[4];uniform vec3 uSheen;uniform float uDrift;uniform sampler2D uEco;uniform float uEcoK;varying vec3 vTone;
float gust(vec2 q){float a=dot(q,vec2(.86,.5));return .5+.5*sin(a*.42-uTime*1.5+sin(dot(q,vec2(-.5,.86))*.23+uTime*.31)*2.1);}
`;
const SPOT = `
    float turnA=floor(fract(sin(dot(mod(cell,97.),vec2(12.9898,78.233)))*4375.5453)*4.)*1.5708,ca=cos(turnA),sa=sin(turnA);mat2 tm=mat2(ca,sa,-sa,ca);
    vec2 q=cell+tm*blade.xy,uvq=vec2(q.x,-q.y)/uLand+.5;float dE=distance(q,uEye)*uLens,room=texture2D(uMask,uvq).r*step(.0,.5-max(abs(uvq.x-.5),abs(uvq.y-.5)));/* 겨울: 눈이 쌓인 데는 풀이 묻히고, 군데군데 서리 풀이 올라온다 */ if(uDrift>0.)room*=mix(1.,smoothstep(-.3,.55,sin(q.x*.41+sin(q.y*.31)*1.6)*sin(q.y*.37+.7)+.4*sin(q.x*.93-q.y*.71)),uDrift);
    /* 자리: 볕(r)·물기(g)·밟힘(b)과 풀이 덮는 몫(a). bare = 길과 구멍만 따진 자리 */ vec4 eco=mix(vec4(1.,0.,0.,1.),texture2D(uEco,uvq),uEcoK);float bare=room;room*=eco.a;
    float gu=gust(q),wave=(gu*gu)*(.55+.45*sin(uTime*3.1+q.x*1.3+luck.y*5.)),big=.5+.5*sin(q.x*.43+sin(q.y*.31)*2.)*sin(q.y*.37+1.);`;
const PRESS = `float mow=1.;for(int i=0;i<${PUSH};i++){vec3 u=uPush[i];if(u.z>0.){vec2 d=q-u.xy;float k=1.-smoothstep(0.,u.z,length(d));lean+=normalize(d+.001)*k*.9;hh*=1.-.55*k;if(u.z>1.5)mow*=smoothstep(u.z*.66,u.z,length(d));}}hh*=mow;`;
const GRAY = flat => `vTone*=mix(vec3(1.),DIM,cloudy(q));float gray=mix(${flat},dot(vTone,vec3(.3,.5,.2)),.4);vTone=mix(mix(vec3(gray),uWither*(.35+gray),.6),vTone,alive)+alive*(1.-alive)*1.5*vec3(1.,.8,.4);`;
const made = (key, body, defs) => {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.defines = { G_BLADE: '', ...defs };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, life, U); sh.vertexShader = LIFE + HEAD + sh.vertexShader.replace('#include <begin_vertex>', SPOT + body + '\n    vLW=transformed;');
    sh.fragmentShader = 'varying vec3 vTone;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=vTone;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
  };
  m.customProgramCacheKey = () => 'lush' + key; return m;
};
const grassMat = i => { const q = RINGS[i], f = v => v.toFixed(1); return made('g' + i, `
    float y=position.y,alive=lifeAt(q+vec2(sin(q.y*.9),cos(q.x*.9))*.5),fade=smoothstep(${f(q[4])},${f(q[5])},dE)*(1.-smoothstep(${f(q[6])},${f(q[7])},dE));
    float hh=blade.z*uTall*(.72+.56*big)*(.3+.7*room)*mix(.5,1.,alive)*fade;/* 물가에서는 길게, 그늘과 밟히는 자리에서는 짧게 */ hh*=(1.+.5*eco.g)*mix(.6,1.,smoothstep(.25,.7,eco.r))*(1.-.5*smoothstep(.1,.6,eco.b));float fa=1.3*sin(q.x*.31+sin(q.y*.23)*1.7)+.9*sin(q.y*.37-q.x*.11);vec2 dir=normalize(tm*vec2(cos(luck.z),sin(luck.z))*.75+vec2(cos(fa),sin(fa))),lean=dir*(blade.w+.12)+vec2(.86,.5)*(.06+.5*wave)*uGale;${PRESS}
    float on=step(luck.x*.9+.1,room);vec2 side=tm*position.xz*(1.+.35*big);
    vec3 transformed=on*vec3(side.x,y*hh*(1.-.22*dot(lean,lean)),side.y);transformed+=vec3(q.x+lean.x*y*y*hh,0.,q.y+lean.y*y*y*hh);
    vec3 base=texture2D(uMap,uvq).rgb;vTone=base*mix(uRoot,uTip,y*(.55+.45*y))*(1.+(luck.y-.5)*.16);vTone+=base*uSheen*y*y*(gu*gu*gu*.34+big*.12);${GRAY('dot(base,vec3(.3,.5,.2))')}vTone*=mix(mix(.92,1.42,y*y),1.,alive);`); };
const GM = RINGS.map((_, i) => grassMat(i));
const BM = made('b', `
    int kd=int(luck.z+.01);float eo=smoothstep(.45,.75,eco.r),ef=1.-smoothstep(.12,.4,eco.b);
    /* 꽃마다 좋아하는 자리 (eco.js LIKES와 같은 셈): 흰 데이지는 볕과 길가, 노랑은 볕과 물기, 파랑은 반그늘과 물가, 분홍은 탁 트인 볕 */
    float hab=kd==0?eo*(1.-smoothstep(.5,.85,eco.b))*(1.+.8*smoothstep(.15,.5,eco.b)):kd==1?eo*ef*(.5+1.4*eco.g):kd==2?ef*max(.3,max(1.7*(smoothstep(.2,.4,eco.r)-smoothstep(.55,.8,eco.r)),1.6*eco.g)):eo*ef*(1.-.75*eco.g);hab=mix(1.,hab*step(.12,eco.a)*1.12,uEcoK);
    float alive=lifeAt(q),patchy=sin(q.x*.21+sin(q.y*.17)*1.7)*sin(q.y*.23+.6)+sin(q.x*.47-q.y*.39)*.45,on=step(.82,bare)*step(luck.x,(.36+.6*patchy)*hab*(1.-.45*smoothstep(18.,48.,dE)))*(1.-smoothstep(${BLOOM[2].toFixed(1)},${BLOOM[3].toFixed(1)},dE))*alive*(1.+.35*sin(alive*3.1416));
    float hh=blade.z*uTall*(.8+.56*big);vec2 lean=vec2(.86,.5)*(.05+.32*wave)*uGale;${PRESS}float s=on*smoothstep(.3,.7,mow)*(1.+smoothstep(12.,46.,dE)*.5);
    vec3 p0=position*vec3(s,s,s);float tl=.55+.5*luck.y;p0=vec3(p0.x,p0.y*cos(tl)-p0.z*sin(tl),p0.z*cos(tl)+p0.y*sin(tl));
    vec3 transformed=vec3(q.x+p0.x+lean.x*hh,(hh+p0.y)*step(.01,s),q.y+p0.z+lean.y*hh);
    bool mid=fract(luck.z)>.3;vTone=mid?(kd==1?vec3(.95,.42,.05):vec3(1.,.66,.06)):uBloom[kd];vTone*=.92+.16*luck.y;${GRAY('dot(vTone,vec3(.3,.5,.2))')}`, {});
// 바람결: 풀밭 위로 하얀 실 같은 바람이 휘리릭 돌며 지나간다
const WINDS = 5, uWind = { value: Array.from({ length: WINDS }, () => new THREE.Vector4(0, 0, -99, 0)) }; let breeze = null;
function winds() {
  const n = 44, P = [], I = []; for (let k = 0; k < WINDS; k++) for (let i = 0; i <= n; i++) { P.push(i / n, -1, k, i / n, 1, k); if (i < n) { const b = (k * (n + 1) + i) * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: life.uTime, uWind, uPx: { value: 1 } }, vertexShader: `uniform float uTime;uniform vec4 uWind[${WINDS}];varying float vA;
    vec3 way(float u,vec4 w){float a=smoothstep(7.,11.,u)*6.2832*step(.35,fract(w.w*7.3)),h=.75+fract(w.w*3.7)*1.5+.32*sin(u*.5+w.w*9.);vec2 d=vec2(.86,.5),s=vec2(-.5,.86),q=w.xy+d*(u-9.+sin(a)*.75)+s*(sin(u*.33+w.w*5.)*1.1+a*.1);return vec3(q.x,h+(1.-cos(a))*.62,q.y);}
    void main(){int k=int(position.z+.5);vec4 w=uWind[k];float t=(uTime-w.z)/4.6,s=position.x,u=t*20.-s*(4.+3.*fract(w.w*5.1));vec4 a=viewMatrix*vec4(way(u,w),1.),b=viewMatrix*vec4(way(u+.08,w),1.);vec2 d=normalize(b.xy-a.xy+1e-5);a.xy+=vec2(-d.y,d.x)*position.y*(.006-.00062*a.z)*sin(s*3.1416);vA=sin(s*3.1416)*smoothstep(0.,.16,t)*(1.-smoothstep(.78,1.,t))*.62;gl_Position=t>1.||t<0.?vec4(2.,2.,2.,1.):projectionMatrix*a;}`,
    fragmentShader: 'varying float vA;void main(){gl_FragColor=vec4(1.,1.,1.,vA);}' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.matrixAutoUpdate = false; return o;
}
function blow(cam) {
  const T = life.uTime.value, G = life.uGale.value; for (const w of uWind.value) { if (T > w.z && T - w.z < Math.max(4.7, (6 + w.w * 7) / (G * G))) continue; cam.getWorldDirection(aim); const d = Math.min(24, cam.position.y / Math.max(.18, -aim.y)); w.set(cam.position.x + aim.x * d + (Math.random() - .5) * 22, cam.position.z + aim.z * d + (Math.random() - .5) * 16, w.z < -90 ? T - Math.random() * 9 : T + Math.random() * 1.5, Math.random()); }
}
const aim = new THREE.Vector3(), kept = {}, box = new THREE.Frustum(), ball = new THREE.Sphere(), mx = new THREE.Matrix4(); let thick = 1;
// 땅을 새로 만들 때 부른다: tall = 풀의 키, bloom = 들꽃 빛깔 넷(없으면 들꽃을 심지 않는다)
export function turf(world, { tall = 1, tip, root, bloom = ['#ffffff', '#ffd23c', '#7fa4ff', '#ff9ec4'], sheen = [1.5, 1, .5], drift = 0 } = {}) {
  const G = land.m = new THREE.Group(); G.matrixAutoUpdate = false; G.userData.rings = [];
  const add = (g, mat, size, far) => { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m); G.userData.rings.push({ m, size, far, near: far.near, got: 0 }); };
  RINGS.forEach((q, i) => add(kept[i] ??= blades(q), GM[i], q[0], { near: q[4], far: q[7] })); if (bloom) add(kept.b ??= blooms(BLOOM), BM, BLOOM[0], { near: -9, far: BLOOM[3] });
  U.uMask.value = land.mask; U.uMap.value = land.map; U.uLand.value = land.size; U.uTall.value = tall; U.uSheen.value.set(...sheen); U.uDrift.value = drift; U.uTip.value.setRGB(...(tip || [1.3, 1.22, .72])); U.uRoot.value.setRGB(...(root || [.42, .6, .56])); bloom?.forEach((c, i) => U.uBloom.value[i].set(c)); G.add(breeze ??= winds()); breeze.visible = bloom !== null; world.add(G); thin(thick, true); return G;
}
/* 느린 휴대폰에서는 풀을 줄인다. how: 'soft' = 놀이 중에 눈앞에서 바뀐다. 한 번에 줄이면 풀밭이 확 달라져 보이므로 0.8초에 걸쳐 조금씩 바꾼다 (장면마다 pickCells가 잇는다).
   'try' = 맞는지 재 보려고 잠깐 바꾼다 (바로 바꾸되 보이던 양을 적어 두었다가 'soft'에서 거기서부터 잇는다). 그 밖에는 바로 */
let lawn = 1, lawnWas = null, lawnFrom = 1, lawnT = 0; const sow = k => { lawn = k; for (const { m } of land.m?.userData.rings || []) { const { n, per } = m.geometry.userData; m.geometry.setDrawRange(0, Math.round(per * (m.material === BM ? .5 + k / 2 : k * (U.uDrift.value ? .74 : 1))) * n); } };
const grow = () => { if (!lawnT) return; const u = Math.min(1, (performance.now() - lawnT) / 800); sow(lawnFrom + (thick - lawnFrom) * u); if (u >= 1) lawnT = 0; };
export const thin = (k, force, how) => {
  if (how === 'try') { lawnWas ??= lawn; lawnT = 0; thick = k; return sow(k); }
  if (how === 'soft' && land.m) { const from = lawnWas ?? lawn; lawnWas = null; thick = k; if (from === k) { lawnT = 0; return sow(k); } lawnFrom = from; lawnT = performance.now(); return sow(from); }
  lawnWas = null; if (k === thick && !force && !lawnT && lawn === k) return; thick = k; lawnT = 0; sow(k);
};
// 화면에 들어오는 네모만 고른다
function pickCells(cam) {
  grow(); const G = land.m; if (!G?.visible || !cam) return; box.setFromProjectionMatrix(mx.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert())); const ex = cam.position.x, ez = cam.position.z, half = land.size / 2, L = U.uLens.value; U.uEye.value.set(ex, ez);
  for (const o of G.userData.rings) {
    const s = o.size, r = s * .72 + .6, far = Math.min(o.far.far, 95) / L, n = Math.ceil(far / s), cx = Math.round(ex / s), cz = Math.round(ez / s), g = o.m.geometry; let a = g.attributes.cell, A = a.array, k = 0;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const x = (cx + i) * s, z = (cz + j) * s, d = Math.hypot(x - ex, z - ez); if (d > far + r || d < o.near / L - r || Math.abs(x) > half || Math.abs(z) > half) continue; ball.center.set(x, .25, z); ball.radius = r; if (!box.intersectsSphere(ball)) continue; if (k * 2 + 2 > A.length) { const B = new Float32Array(Math.max(256, A.length * 2)); B.set(A); g.setAttribute('cell', a = new THREE.InstancedBufferAttribute(B, 2)); a.setUsage(THREE.DynamicDrawUsage); g._maxInstanceCount = undefined; A = B; } A[k * 2] = x; A[k * 2 + 1] = z; k++; }
    g.instanceCount = k; o.m.visible = k > 0; a.clearUpdateRanges(); a.addUpdateRange(0, k * 2); a.needsUpdate = true;
  }
}
/* 넓은 렌즈로 보면 같은 거리의 풀잎이 화면에서 더 작다. 그만큼 고리들을 눈 쪽으로 당겨 잎 수를 줄인다 (34도일 때 1) */
export const lens = fov => { U.uLens.value = Math.max(1, Math.tan(fov * Math.PI / 360) / .3057); };
export function graze(who, cam) { U.uPush.value.forEach((u, i) => { const a = who[i]; a ? u.set(a.x, a.z, a.r || .75) : u.z = -1; }); pickCells(cam); if (breeze?.visible) blow(cam); }
export const grassLoad = () => (land.m?.userData.rings || []).map(o => [o.m.geometry.instanceCount, o.m.geometry.instanceCount * o.m.geometry.attributes.position.count]);
