// 전역 조명 — 바닥에 튕긴 빛.
// 해와 하늘의 빛이 땅에 닿았다가 되튀어 집 벽과 처마 밑, 바위와 소품의 아랫면을 비추는 것을 셈한다.
//  1) 장면을 바로 위에서 내려다보며 석 장을 찍는다: 땅의 제 빛깔(A), 집·바위처럼 단단한 것의 높이(S), 나뭇잎처럼 성긴 것의 높이(L).
//     한 장면에 몰아서 찍지 않고 여러 장면에 걸쳐 조금씩 찍는다 (놀다가 멈칫하지 않게). 이미 쓰고 있는 재질 그대로 찍으므로 셰이더를 새로 만들지 않는다.
//  2) 작은 지도(M)의 칸마다: 해 쪽으로 높이를 더듬어 가며 그늘인지 보고(해 가림), 둘레의 높이로 하늘이 얼마나 트였는지 본다(하늘 가림).
//     칸이 내보내는 빛 = 땅 빛깔 × (해의 빛 × 해의 높이 × 해 가림 + 하늘의 빛 × 하늘 가림).
//     지도에는 이 값을 온 지도의 평균으로 나눈 몫을 적는다 (1 = 이 장면의 보통 땅, 볕 드는 모래 위는 1보다 크고, 그늘진 풀밭은 작다).
//     집 밑에 깔린 칸은 밖에서 보이지 않으니 「모르는 칸」으로 두고(무게를 아주 작게), 나무 밑의 칸은 그늘진 땅으로 셈에 넣는다.
//     해와 하늘의 빛깔이 바뀌면(아침·노을·밤·날씨) 이 셈만 다시 한다. 찍어 둔 석 장은 그대로 쓴다.
//  3) 단단한 물건의 꼭짓점이 제 발밑 둘레의 지도를 짚는다 (look/matter.js). 땅에서 높이 있을수록 넓게 뭉갠 칸을 짚고, 아래를 보는 면일수록 많이 받는다.
//     점마다 짚지 않고 꼭짓점에서 짚는 것은 빠르기 때문이다 (재 보니 점마다 짚으면 한 장면이 20~60% 느려진다). 잎·풀·땅·물과 처마보다 높은 곳은 받지 않는다.
//     지금까지 어디에나 똑같이 넣던 「땅에서 올라오는 빛」(hemi.groundColor)에 그 자리의 몫을 곱한다.
//     그래서 때와 날씨마다 골라 둔 그늘의 빛깔(노을의 보랏빛 등)은 그대로이고, 자리마다 밝기와 빛깔이 달라진다.
import * as THREE from '../vendor/three.module.min.js';
export const BN = 256 /* 위에서 찍는 그림의 칸 수 */, MN = 128 /* 빛 지도의 칸 수: 넓게 뭉개서 쓰므로 성겨도 된다 */, BMAX = 4 /* 지도에 적는 몫의 가장 큰 값 */, TINT = .55 /* 땅 빛깔이 묻어나는 정도 (1 = 그대로) */;
const TOP = 40, DEEP = 4, LAYER = 9, PART = 60000, WAIT = 3, FADE = .7, LOOKS = 1.5, REST = 5, MAXSIZE = 184;
const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
/* uL = 지도 위에서 해가 있는 쪽(x, y), 해의 기울기(tan), 해의 높이(sin). uK = 찍은 그림 한 칸의 길이(m), 지도 한 변의 길이(m) */
const FRAG = `precision highp float;uniform sampler2D tA;uniform highp sampler2D tG,tS,tL;uniform vec3 uSun,uSky;uniform vec4 uL,uK;varying vec2 vUv;
const vec3 LUM=vec3(.2126,.7152,.0722);
const float HI=${TOP.toFixed(1)},RANGE=${(TOP + DEEP).toFixed(1)};
float hS(vec2 u){return HI-texture2D(tS,u).x*RANGE;}
float hL(vec2 u){return HI-texture2D(tL,u).x*RANGE;}
void main(){
  vec4 a=texture2D(tA,vUv);if(a.a<.5){gl_FragColor=vec4(0.);return;}
  vec3 alb=pow(a.rgb/a.a,vec3(2.2));float px=uK.x,inv=1./uK.y,g=HI-texture2D(tG,vUv).x*RANGE,solid=0.,leaf=0.,sky=0.;
  /* 해 가림: 단단한 것은 다 가리고, 잎은 성겨서 빛이 조금 샌다 */
  for(int i=0;i<16;i++){float f=float(i),s=px*(.7+f*(1.+f*.16)),ray=g+.12+s*uL.z,e=.3+s*.08;vec2 u=vUv+uL.xy*(s*inv);solid=max(solid,smoothstep(0.,e,hS(u)-ray));leaf=max(leaf,smoothstep(0.,e,hL(u)-ray));}
  float lit=(1.-solid)*(1.-.82*leaf);
  /* 하늘 가림: 여덟 쪽의 지평선이 얼마나 솟았는가 */
  for(int k=0;k<8;k++){float an=float(k)*.7853982+.39,t=0.;vec2 dir=vec2(cos(an),sin(an));for(int j=0;j<2;j++){float r=px*(1.6+float(j)*5.);vec2 u=vUv+dir*(r*inv);t=max(t,(max(hS(u),hL(u))-g-.1)/r);}sky+=1./(1.+t*t);}
  /* 탁 트인 곳에 견준 빛의 몫 (그늘에서는 해의 빛깔이 빠지고 하늘의 빛깔만 남는다) × 땅 빛깔 */
  vec3 b=mix(vec3(dot(alb,LUM)),alb,uK.z)*(uSun*(uL.w*lit)+uSky*(sky*.125))/max(uSun*uL.w+uSky,vec3(.001));
  float w=mix(1.,.03,smoothstep(.3,.9,hS(vUv)-g));
  gl_FragColor=vec4(sqrt(min(b*.5,vec3(1.)))*w,w);}`;
/* 둘째 셈: 온 지도의 평균 밝기로 나눈다 (가장 작은 밉맵 = 평균). 그래서 장면 전체의 밝기와 분위기는 그대로이고 자리마다의 차이만 남는다 */
const FRAG2 = `precision highp float;uniform sampler2D tM;varying vec2 vUv;
void main(){vec4 c=texture2D(tM,vUv),m=textureLod(tM,vec2(.5),20.);vec3 mm=m.rgb/max(m.a,.01),b=c.rgb/max(c.a,.001);
  gl_FragColor=vec4(sqrt(min(b*b/max(dot(mm*mm,vec3(.2126,.7152,.0722)),.01)*${(1 / BMAX).toFixed(5)},vec3(1.)))*c.a,c.a);}`;
const boned = o => { for (o = o.parent; o; o = o.parent) if (o.isBone) return true; return false; };
const kin = g => g.userData.kin || g;
/* 그림자에 쓰는 성긴 모양의 삼각형 수 (look/cast.js와 같은 셈) */
const tris = o => { const g = o.geometry, u = g.userData, n = u.three ? u.three[2][1] : u.core ? u.core + (g.index.count - u.core) / 2 : g.index ? g.index.count : g.attributes.position.count; return n / 3 * (o.isInstancedMesh ? o.count : 1); };
const has = (q, k) => !!q.defines && k in q.defines;

export function makeBounce({ renderer, scene, sun, hemi, G, asScreen }) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, .1 + TOP + DEEP); cam.layers.set(LAYER); cam.userData.mirror = 1;      /* 가까운 모양 대신 성긴 모양으로 찍는다 (town/art.js layered) */
  /* 화면과 똑같은 빛깔로 담는 그림판이라야 재질을 새로 만들지 않는다 (look/lens.js asScreen) */
  const board = f => { const r = asScreen(new THREE.WebGLRenderTarget(BN, BN, { minFilter: f, magFilter: f, depthBuffer: true })); r.texture.generateMipmaps = false; r.depthTexture = new THREE.DepthTexture(BN, BN, THREE.UnsignedIntType); return r; };
  const A = board(THREE.LinearFilter), S = board(THREE.NearestFilter), L = board(THREE.NearestFilter);
  const soft = () => new THREE.WebGLRenderTarget(MN, MN, { depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }), M0 = soft(), M = soft();
  /* 모든 재질이 이 한 장을 같이 쓴다 (재질마다 베끼지 않게) */
  /* 그림판의 그림이므로 올려 보낼 것이 없다 (version 0). 다른 그리개(작은 그림을 찍는 것)에서는 빈 그림으로 보인다 */
  M.texture.isRenderTargetTexture = false; M.texture.version = 0; M.texture.clone = () => M.texture; renderer.initRenderTarget(M); G.gBounce.value = M.texture;
  const U = { tA: { value: A.texture }, tG: { value: A.depthTexture }, tS: { value: S.depthTexture }, tL: { value: L.depthTexture }, uSun: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uL: { value: new THREE.Vector4() }, uK: { value: new THREE.Vector4() } };
  const S2 = new THREE.Scene(), C2 = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false })); quad.frustumCulled = false; S2.add(quad);
  const first = quad.material, second = new THREE.ShaderMaterial({ uniforms: { tM: { value: M0.texture } }, vertexShader: VERT, fragmentShader: FRAG2, depthTest: false, depthWrite: false });
  const flat = [], solid = [], leafy = [], box = new THREE.Box3(), b1 = new THREE.Box3(), b2 = new THREE.Box3(), dir = new THREE.Vector3(), col = new THREE.Color(), c1 = new THREE.Color(), c2 = new THREE.Color(), lit = new Float32Array(9), was = new Float32Array(9);
  let st = 'off', wait = 0, parts = [], pi = 0, size = 128, cx = 0, cz = 0, y0 = 0, k = 1, f3 = 0, fade = 0, ready = false, seen = 0, sig = 0, sig0 = 0, since = 0, relit = 0;
  const me = {
    A, S, L, M, cam, shots: 0, lights: 0, /* 찍는 동안 잠깐 0으로 두는 값들 (구름 그림자의 세기) */ still: [], /* 깨어난 자리 (models.js life.uSpots): 달라지면 땅 빛깔이 달라진다 */ wake: null,
    get state() { return st; }, get ready() { return ready; }, get info() { return { size, cx, cz, y0, texel: size / MN, flat: flat.length, solid: solid.length, leafy: leafy.length, parts: parts.length, k, fade, gain: G.gB.value.x }; },
  };
  const put = () => { G.gB.value.x = ready ? k * fade * f3 : 0; };
  /* 그림 단계마다 켜고 끄는 세기 (0~1, look/index.js). 0인 동안에는 찍지도 않는다 */
  me.level = v => { f3 = v; put(); };
  /* 새 장면: 지금 지도는 버리고, 장면이 자리 잡으면 새로 찍는다. v = 이 장면에서의 세기 (0 = 쓰지 않는다) */
  me.want = (v = 1) => { k = v; ready = false; fade = 0; st = v > 0 ? 'wait' : 'off'; wait = WAIT; sig0 = 0; put(); };
  /* 장면이 달라졌다고 알려 줄 때 (지금 지도는 새것이 다 될 때까지 그대로 쓴다) */
  me.again = () => { if (st === 'idle') { st = 'wait'; wait = 1; } };

  function bounds(o, to) { const g = o.geometry; if (o.isInstancedMesh) { if (!o.boundingBox) o.computeBoundingBox(); to.copy(o.boundingBox); } else { if (!g.boundingBox) g.computeBoundingBox(); to.copy(g.boundingBox); } return to.applyMatrix4(o.matrixWorld); }
  const sound = b => isFinite(b.min.x) && isFinite(b.max.x) && isFinite(b.min.z) && isFinite(b.max.z) && isFinite(b.min.y) && isFinite(b.max.y);
  /* 땅처럼 깔린 것(그림자를 받기만 하는 것)과 솟은 것(그림자를 드리우는 것)을 가른다. 솟은 것은 단단한 것과 잎으로 또 가른다. 뼈로 움직이는 친구들은 뺀다 */
  function collect() {
    flat.length = solid.length = leafy.length = 0; box.makeEmpty(); b2.makeEmpty();
    scene.traverseVisible(o => {
      if (!o.isMesh) return; const q = o.material; if (!q || Array.isArray(q) || q.visible === false || !o.geometry || !o.geometry.attributes.position) return;
      if (o.castShadow) { if (o.isSkinnedMesh || o.morphTargetInfluences || boned(o)) return; (has(q, 'G_THIN') ? leafy : solid).push(o); if (sound(bounds(o, b1))) b2.union(b1); }
      else if (o.receiveShadow && q.isMeshLambertMaterial && !q.transparent && !has(q, 'G_BLADE') && !has(q, 'G_WATER')) { if (sound(bounds(o, b1))) { flat.push(o); box.union(b1); } }
    });
    if (!flat.length) return false;
    /* 솟은 것들이 있는 곳까지만 담는다 (넓은 땅의 빈 가장자리에 칸을 쓰지 않는다) */
    if (!b2.isEmpty()) { b2.expandByScalar(8); box.min.x = Math.max(box.min.x, b2.min.x); box.max.x = Math.min(box.max.x, b2.max.x); box.min.z = Math.max(box.min.z, b2.min.z); box.max.z = Math.min(box.max.z, b2.max.z); }
    if (!(box.max.x > box.min.x) || !(box.max.z > box.min.z)) return false;
    cx = (box.min.x + box.max.x) / 2; cz = (box.min.z + box.max.z) / 2; size = Math.min(MAXSIZE, Math.max(24, box.max.x - box.min.x, box.max.z - box.min.z)); y0 = box.min.y <= .3 && box.max.y >= -.3 ? 0 : box.min.y;
    cam.left = cam.bottom = -size / 2; cam.right = cam.top = size / 2; cam.updateProjectionMatrix(); cam.position.set(cx, y0 + TOP + .1, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, y0, cz); cam.updateMatrixWorld();
    /* 묶음: [그림판, 물건들, 이 그림판의 첫 묶음인가(그때만 지운다)]. 물건이 없어도 한 번은 지워야 한다 */
    parts = [];
    for (const [to, list] of [[S, solid], [L, leafy]]) {
      let all = 0; for (const o of list) all += tris(o); const lim = Math.max(PART, all / 8); let cur = [], w = 0, first = true;
      for (const o of list) { const n = tris(o); if (w + n > lim && cur.length) { parts.push([to, cur, first]); first = false; cur = []; w = 0; } cur.push(o); w += n; }
      if (cur.length || first) parts.push([to, cur, first]);
    }
    pi = 0; return true;
  }
  /* 화면 밖 그림판에 고른 것만 그린다. 그림자 지도는 건드리지 않는다. coarse = 그림자에 쓰는 성긴 모양으로 */
  function shoot(list, to, clear, coarse) {
    const rt = renderer.getRenderTarget(), ac = renderer.autoClear, bg = scene.background, SM = renderer.shadowMap, au = SM.autoUpdate, nu = SM.needsUpdate, ca = renderer.getClearAlpha(); renderer.getClearColor(col);
    /* 빛의 수가 달라지면 재질을 새로 만들므로, 빛은 모두 이 찍기에도 넣는다 */
    scene.traverse(o => { if (o.isLight) o.layers.enable(LAYER); });
    for (const o of list) { o.layers.enable(LAYER); if (coarse) o.onBeforeShadow?.(renderer, o, cam, cam, o.geometry, o.material, null); }
    scene.background = null; SM.autoUpdate = false; SM.needsUpdate = false; renderer.setClearColor(0, 0); renderer.autoClear = clear;
    try { renderer.setRenderTarget(to); renderer.render(scene, cam); }
    finally { renderer.setRenderTarget(rt); renderer.autoClear = ac; renderer.setClearColor(col, ca); scene.background = bg; SM.autoUpdate = au; SM.needsUpdate = nu; for (const o of list) { o.layers.disable(LAYER); if (coarse) o.onAfterShadow?.(renderer, o, cam, cam, o.geometry, o.material, null); } }
  }
  /* 땅의 제 빛깔: 해를 끄고 온 하늘을 흰빛으로 채우면 빛깔만 남는다. 결·반짝임·등불·젖은 빛·구름 그림자·안개도 잠깐 끈다 */
  function albedo() {
    const a = G.gA.value, n = G.gN.value, b = G.gB.value, fog = scene.fog, keep = [sun.intensity, hemi.intensity, a.x, a.y, n.x, n.y, n.z, b.x, fog ? fog.near : 0, fog ? fog.far : 0], calm = me.still.map(u => u.value); c1.copy(hemi.color); c2.copy(hemi.groundColor);
    sun.intensity = 0; hemi.intensity = Math.PI; hemi.color.setRGB(1, 1, 1); hemi.groundColor.setRGB(1, 1, 1); a.x = a.y = 0; n.x = n.y = n.z = 0; b.x = 0; if (fog) { fog.near = 1e6; fog.far = 2e6; } for (const u of me.still) u.value = 0;
    try { shoot(flat, A, true, false); }
    finally { sun.intensity = keep[0]; hemi.intensity = keep[1]; hemi.color.copy(c1); hemi.groundColor.copy(c2); a.x = keep[2]; a.y = keep[3]; n.x = keep[4]; n.y = keep[5]; n.z = keep[6]; b.x = keep[7]; if (fog) { fog.near = keep[8]; fog.far = keep[9]; } me.still.forEach((u, i) => { u.value = calm[i]; }); }
  }
  /* 지금의 해와 하늘 */
  function read(o) { dir.copy(sun.position).sub(sun.target.position).normalize(); o[0] = dir.x; o[1] = dir.y; o[2] = dir.z; o[3] = sun.color.r * sun.intensity; o[4] = sun.color.g * sun.intensity; o[5] = sun.color.b * sun.intensity; o[6] = hemi.color.r * hemi.intensity; o[7] = hemi.color.g * hemi.intensity; o[8] = hemi.color.b * hemi.intensity; }
  /* 지도를 셈한다: 찍어 둔 석 장과 지금의 해·하늘로 */
  function relight() {
    read(lit); was.set(lit); const h = Math.hypot(lit[0], lit[2]) || 1e-4, up = Math.max(lit[1], 0);
    U.uL.value.set(lit[0] / h, -lit[2] / h, Math.max(lit[1], .02) / h, up); U.uSun.value.setRGB(lit[3], lit[4], lit[5]); U.uSky.value.setRGB(lit[6], lit[7], lit[8]); U.uK.value.set(size / BN, size, TINT, 0);
    const rt = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = true; try { quad.material = first; renderer.setRenderTarget(M0); renderer.render(S2, C2); quad.material = second; renderer.setRenderTarget(M); renderer.render(S2, C2); } finally { quad.material = first; renderer.setRenderTarget(rt); renderer.autoClear = ac; }
    G.gB.value.set(G.gB.value.x, 1 / size, cx, cz); G.gB2.value.set(y0, BMAX, /* 높이 1m마다 뭉개는 단계를 얼마나 올리는가: 처마 높이(3m쯤)에서 지도 여덟 칸쯤을 뭉갠다 */ Math.min(1.2, 1.1 * MN / size), 1 /* 땅에 붙은 꼭짓점도 두 칸쯤은 뭉개서 짚는다 (집 밑의 모르는 칸을 비켜 가게) */); me.lights++; relit = 0;
  }
  /* 장면이 달라졌는지: 솟은 것과 깔린 것의 수와 꼴, 깨어난 자리. 새로 놓이거나 치워진 것만 센다.
     - 자리만 옮겨 다니는 것은 세지 않는다 (배, 관람차).
     - 보였다 안 보였다 하는 것도 세지 않는다: 마을에는 멀어지면 숨는 것이 여럿 있어서, 보이는 것만 세면 돌아다닐 때마다 지도를 다시 찍는다 (재 보니 42초 걷는 동안 세 번).
     - 지도 한 칸 반보다 작은 것도 세지 않는다: 주인공을 따라다니는 나비 한 마리가 생겼다고 다시 찍을 일은 없다 (재 보니 그래서 멈춰 설 때 다시 찍었다).
     크기는 돌려도 달라지지 않게 둘레 공으로 재고, 차례가 바뀌어도 값이 같게 더하기만 한다 */
  function look() {
    const lim = Math.max(.6, 1.5 * size / MN); let s = 7;
    scene.traverse(o => {
      if (!o.isMesh || !(o.castShadow || o.receiveShadow) || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
      const g = o.geometry, many = o.isInstancedMesh; let r; if (many) { if (!o.boundingSphere) o.computeBoundingSphere(); r = o.boundingSphere.radius; } else { if (!g.boundingSphere) g.computeBoundingSphere(); r = g.boundingSphere.radius; }
      if (!(r * o.matrixWorld.getMaxScaleOnAxis() * 2 >= lim)) return;
      s = (s + ((Math.imul(kin(g).id + 1, 0x9E3779B1) ^ Math.imul((many ? o.count : 1) + 7, 0x85EBCA6B) ^ (o.castShadow ? 0x5BD1E995 : 0)) >>> 0)) % 4294967296;
    });
    if (me.wake) for (const p of me.wake.value) s = (s * 31 + Math.round(p.x * 2) * 5 + Math.round(p.y * 2) * 3 + Math.round(Math.min(p.z, 999) * 2) + 4000) % 1000000007; return s;
  }
  /* 장면마다 한 번 (그리기 바로 앞) */
  me.step = dt => {
    if (st === 'off' || !(f3 > 0)) return;
    if (ready && fade < 1) { fade = Math.min(1, fade + dt / FADE); put(); }
    if (st === 'wait') { if (--wait > 0) return; sig0 = look(); seen = 0; since = 0; st = collect() ? 'flat' : 'idle'; return; }
    if (st === 'flat') { albedo(); st = 'tall'; pi = 0; return; }
    if (st === 'tall') { const p = parts[pi++]; shoot(p[1], p[0], p[2], true); if (pi >= parts.length) { relight(); ready = true; me.shots++; st = 'idle'; seen = 0; since = 0; put(); } return; }
    /* 가만히 있을 때: 해와 하늘이 달라졌으면 셈만 다시, 장면이 달라졌으면(잠잠해진 뒤에) 다시 찍는다 */
    since += dt; relit += dt;
    if (ready && relit > .15) { read(lit); let d = 0; for (let i = 0; i < 9; i++) d = Math.max(d, Math.abs(lit[i] - was[i])); if (d > .012) relight(); else relit = 0; }
    if ((seen += dt) > LOOKS) { seen = 0; const s = look(); if (s !== sig0) { if (s === sig && since > REST) { st = 'wait'; wait = 1; } sig = s; } }
  };
  /* 시험에서 셈만 다시 해 볼 때 */ me.relight = () => { if (ready) relight(); };
  /* 막 뒤에서: 지도를 셈하는 셰이더를 미리 만들어 둔다 */
  me.warm = () => { const rt = renderer.getRenderTarget(); try { renderer.setRenderTarget(M); quad.material = second; renderer.compile(S2, C2); quad.material = first; renderer.compile(S2, C2); } catch (e) { console.error(e); } quad.material = first; renderer.setRenderTarget(rt); };
  return me;
}
