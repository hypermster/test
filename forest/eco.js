// 풀이 자랄 자리 (에코토프). 땅을 칸으로 나누고 칸마다 세 가지를 따진다.
//   햇빛: 하루 동안 해가 지나는 길을 따라, 집·나무에 가리지 않고 볕이 드는 몫
//   물  : 진짜 물(호수)에서 얼마나 가까운가
//   밟힘: 길과 마당, 길가, 사람들이 가로질러 다니는 자리
// 이 셋으로 풀이 얼마나 빽빽하게·길게 자랄지, 어떤 꽃이 필지를 정한다 (lush.js가 읽는다).
// 높이는 장면을 위에서 그대로 찍어서 얻는다. 그래서 집을 새로 놓으면 그 그늘도 따라온다.
import * as THREE from './vendor/three.module.min.js';
import { land, habitat } from './lush.js';

const LAYER = 9, TOP = 40, DEEP = 2, HM = 20;      /* 찍는 층 (look/bounce.js와 같은 층을 번갈아 쓴다), 찍는 높이, 담는 높이의 끝(m) */
export const ECO = { N: 256, FINE: 4, LEAF: .45, SOFT: .5, REACH: 8, VERGE: 1.9, ROOF: .6, LOW: .05 };      /* 칸 수, 한 칸을 가로세로 몇으로 잘게 찍나, 잎이 통과시키는 볕, 그늘 가장자리(m), 물기가 닿는 거리(m), 길가의 너비(m), 이보다 높은 것이 덮으면 지붕(m), 이보다 높은 것이 덮으면 마루·평상 같은 낮은 덮개(m) */
const has = (q, k) => !!q.defines && k in q.defines;
/* 살아 움직이는 것은 자리를 정하지 않는다: 뼈로 움직이는 친구들, 풀밭을 돌아다니는 곤충(bugs.js가 날갯짓 빠르기를 적는 자리가 있는 것. 날개 없는 곤충은 그 값이 비어 있다),
   그리고 한자리에 머물지 않는 것(roam: 관람차의 바퀴와 곤돌라처럼 같은 땅 위를 잠깐씩만 지나가는 것) */
const boned = o => { for (let q = o; q; q = q.parent) if (q.isBone || 'flap' in q.userData || q.userData.roam) return true; return false; };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* 해가 지나는 길: 아침·낮·저녁 해의 자리를 이어서 아홉 군데. [동쪽, 위, 남쪽] 단위 벡터와 무게(높이 뜬 해일수록 볕이 세다) */
export function sunPath(arc) {
  const U = arc.map(a => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; }), out = [];
  const put = (a, b, t) => { const v = [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t), l = Math.hypot(v[0], v[1], v[2]); if (v[1] / l > .08) out.push([v[0] / l, v[1] / l, v[2] / l]); };
  if (U.length === 1) { const [x, y, z] = U[0], h = Math.hypot(x, z), az = Math.atan2(x, z); for (const d of [-1.05, -.55, 0, .55, 1.05]) { const e = Math.atan2(y, h) * Math.cos(d * .75); out.push([Math.sin(az + d) * Math.cos(e), Math.sin(e), Math.cos(az + d) * Math.cos(e)]); } return out; }
  for (let k = 0; k < U.length - 1; k++) for (let i = 0; i < 4; i++) put(U[k], U[k + 1], i / 4); put(U[U.length - 1], U[U.length - 1], 0); return out;
}
/* 한 방향의 그늘: H = 칸마다 솟은 높이. out = 그 칸의 땅 위로 그늘이 덮고 있는 높이(0이면 볕이 든다).
   해 쪽 이웃의 값에서 한 칸 가는 동안 해가 비껴 내려오는 만큼을 빼면 되므로, 해 쪽 끝에서부터 한 줄씩 훑으면 한 번에 끝난다.
   비스듬한 해는 줄마다 옆으로 0칸 또는 1칸씩 옮겨 가며 따라간다 (옮긴 칸 수를 모으면 해의 방향과 같다).
   이웃 두 칸을 섞어 쓰면 줄을 지날 때마다 값이 옆으로 번져서, 기둥처럼 가는 것의 그림자가 절반 길이로 줄어든다 */
export function shade(H, N, ux, uz, drop, out) {
  const ax = Math.abs(ux), az = Math.abs(uz), big = Math.max(ax, az), d = drop / big;
  if (ax >= az) {
    const si = ux > 0 ? 1 : -1, f = -uz / ax;
    for (let n = 0, i = si > 0 ? N - 1 : 0; n < N; n++, i -= si) {
      const p = i + si; if (p < 0 || p >= N) { for (let j = 0; j < N; j++) out[j * N + i] = 0; continue; }
      const sh = Math.round(n * f) - Math.round((n - 1) * f);
      for (let j = 0; j < N; j++) { const q = j + sh; let v = 0; if (q >= 0 && q < N) { const k = q * N + p; v = (H[k] > out[k] ? H[k] : out[k]) - d; } out[j * N + i] = v > 0 ? v : 0; }
    }
  } else {
    const sj = uz < 0 ? 1 : -1, f = ux / az;
    for (let n = 0, j = sj > 0 ? N - 1 : 0; n < N; n++, j -= sj) {
      const p = j + sj; if (p < 0 || p >= N) { for (let i = 0; i < N; i++) out[j * N + i] = 0; continue; }
      const sh = Math.round(n * f) - Math.round((n - 1) * f);
      for (let i = 0; i < N; i++) { const q = i + sh; let v = 0; if (q >= 0 && q < N) { const k = p * N + q; v = (H[k] > out[k] ? H[k] : out[k]) - d; } out[j * N + i] = v > 0 ? v : 0; }
    }
  }
  return out;
}
/* 하루 동안 볕이 드는 몫 (0~1). S = 단단한 것의 높이 (또는 { x, z }: 해가 동서로 지날 때와 남북으로 지날 때 막는 것을 따로), L = 잎의 높이, cell = 한 칸의 길이(m).
   잎 바로 밑의 칸은 제 잎에도 가린다 (덤불 속, 나무 밑).
   sunSteps는 해의 자리를 하나씩 나눠서 셈한다 (노는 중에 다시 살필 때 한 장면에 하나씩) */
export function sunSteps(S, L, N, cell, suns, o = ECO) {
  const out = new Float32Array(N * N), a = new Float32Array(N * N), b = new Float32Array(N * N), Sx = S.x || S, Sz = S.z || S; let W = 0, k = 0, done = false;
  return {
    out, step() {
      if (done) return true;
      if (k < suns.length) {
        const [x, y, z] = suns[k++], h = Math.hypot(x, z); W += y;
        if (h < 1e-4) for (let i = 0; i < N * N; i++) out[i] += y;
        else { const ux = x / h, uz = z / h, drop = cell * y / h; shade(Math.abs(ux) >= Math.abs(uz) ? Sx : Sz, N, ux, uz, drop, a); shade(L, N, ux, uz, drop, b); for (let i = 0; i < N * N; i++) out[i] += y * (1 - ss(0, o.SOFT, a[i])) * (1 - (1 - o.LEAF) * ss(0, o.SOFT, b[i] > L[i] ? b[i] : L[i])); }
      }
      if (k < suns.length) return false;
      if (W > 0) for (let i = 0; i < N * N; i++) out[i] /= W; else out.fill(1);
      return done = true;
    },
  };
}
export function sunShare(S, L, N, cell, suns, o = ECO) { const q = sunSteps(S, L, N, cell, suns, o); while (!q.step()); return q.out; }
/* 가장 가까운 '그런 칸'까지의 거리 (칸 수). 두 번 훑는다 */
export function reach(on, N) {
  const D = new Float32Array(N * N), A = 1, B = Math.SQRT2; for (let i = 0; i < N * N; i++) D[i] = on[i] ? 0 : 1e6;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; let v = D[k]; if (i > 0) v = Math.min(v, D[k - 1] + A); if (j > 0) { v = Math.min(v, D[k - N] + A); if (i > 0) v = Math.min(v, D[k - N - 1] + B); if (i < N - 1) v = Math.min(v, D[k - N + 1] + B); } D[k] = v; }
  for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) { const k = j * N + i; let v = D[k]; if (i < N - 1) v = Math.min(v, D[k + 1] + A); if (j < N - 1) { v = Math.min(v, D[k + N] + A); if (i < N - 1) v = Math.min(v, D[k + N + 1] + B); if (i > 0) v = Math.min(v, D[k + N - 1] + B); } D[k] = v; }
  return D;
}
/* 풀이 덮는 몫: 볕이 하루의 열에 하나도 안 들면 못 자라고, 반쯤 들면 다 자란다. 많이 밟힐수록 성기다 */
export const cover = (sun, tread) => ss(.1, .5, sun) * (1 - ss(.35, .95, tread));
/* 꽃이 좋아하는 자리 (0 = 못 핀다, 1 = 보통, 1보다 크면 더 많이). lush.js의 들꽃 셰이더와 같은 셈 */
export const LIKES = [
  (s, w, t) => ss(.45, .75, s) * (1 - ss(.5, .85, t)) * (1 + .8 * ss(.15, .5, t)),      /* 흰 데이지: 볕. 밟혀도 잘 버텨서 길가에 더 많다 */
  (s, w, t) => ss(.45, .75, s) * (1 - ss(.12, .4, t)) * (.5 + 1.4 * w),      /* 노랑: 볕과 물기 */
  (s, w, t) => (1 - ss(.12, .4, t)) * Math.max(.3, 1.7 * (ss(.2, .4, s) - ss(.55, .8, s)), 1.6 * w),      /* 파랑: 반그늘과 물가 */
  (s, w, t) => ss(.45, .75, s) * (1 - ss(.12, .4, t)) * (1 - .75 * w),      /* 분홍: 탁 트인 볕 */
];

export function makeEco({ renderer, scene }) {
  const N = ECO.N, cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, .1 + TOP + DEEP); cam.layers.set(LAYER); cam.userData.mirror = 1;      /* 가까운 모양 대신 성긴 모양으로 찍는다 (town/art.js) */
  /* 한 칸을 가로세로 넷으로 잘게 찍는다: 칸 가운데만 보면 울타리·간판처럼 얇은 것은 빠지기 때문 */
  const K = ECO.FINE, board = () => { const r = new THREE.WebGLRenderTarget(N * K, N * K, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, format: THREE.RedFormat }); r.texture.generateMipmaps = false; r.depthTexture = new THREE.DepthTexture(N * K, N * K, THREE.UnsignedShortType); return r; };
  /* 높이만 알면 되므로 깊이만 그린다: 제 재질로 그리는 것보다 훨씬 가볍고, 바람에 흔들리는 잎에도 늘 같은 답이 나온다 */
  const deep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), col = new THREE.Color(), px = new Uint8Array(N * N * 4), px2 = new Uint8Array(N * N * 4);
  /* 잘게 찍은 것을 칸으로 모은다. uMode 0 = [단단한 것의 가장 높은 곳, 잎의 가장 높은 곳(칸의 절반 넘게 덮었을 때), 물이 덮은 몫],
     1 = [지붕이 덮은 몫, 낮은 것까지 덮은 몫, 동서로 지나는 빛을 막는 몫(단단한 것이 있는 줄의 몫), 남북으로 지나는 빛을 막는 몫] */
  const packScene = new THREE.Scene(), packCam = new THREE.Camera(), packMat = new THREE.ShaderMaterial({
    uniforms: { tS: { value: null }, tL: { value: null }, tW: { value: null }, uMode: { value: 0 } }, depthTest: false, depthWrite: false,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `precision highp float;uniform highp sampler2D tS,tL,tW;uniform int uMode;
      void main(){ivec2 p=ivec2(gl_FragCoord.xy)*${K};float ds=1.,dl=1.,roof=0.,low=0.,wet=0.,lf=0.,rows=0.;vec4 cl=vec4(0.);
        for(int j=0;j<${K};j++){float rw=0.;for(int i=0;i<${K};i++){ivec2 q=p+ivec2(i,j);float a=texelFetch(tS,q,0).x,b=texelFetch(tL,q,0).x,h=${TOP.toFixed(1)}-a*${(TOP + DEEP).toFixed(1)},on=step(${ECO.LOW.toFixed(2)},h);
          ds=min(ds,a);dl=min(dl,b);lf+=1.-step(.9999,b);roof+=step(${ECO.ROOF.toFixed(2)},h);low+=on;rw=max(rw,on);cl[i]=max(cl[i],on);wet+=1.-step(.9999,texelFetch(tW,q,0).x);}rows+=rw;}
        float s=${TOP.toFixed(1)}-ds*${(TOP + DEEP).toFixed(1)},l=(${TOP.toFixed(1)}-dl*${(TOP + DEEP).toFixed(1)})*step(${(K * K / 2 - .5).toFixed(1)},lf);
        gl_FragColor=uMode==0?vec4(clamp(s/${HM.toFixed(1)},0.,1.),clamp(l/${HM.toFixed(1)},0.,1.),wet/${(K * K).toFixed(1)},1.):vec4(roof/${(K * K).toFixed(1)},low/${(K * K).toFixed(1)},rows/${K.toFixed(1)},(cl.x+cl.y+cl.z+cl.w)/${K.toFixed(1)});}`,
  });
  { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), packMat); q.frustumCulled = false; packScene.add(q); }
  let job = null, tex = null, F = null, sig = '';
  const me = { info: null, off: false, get due() { return !!job && !job.done; }, get field() { return F; } };      /* off = 살피지 않고 예전처럼 어디나 똑같이 심는다 (견주어 보는 시험용) */
  const b1 = new THREE.Box3();
  function bounds(o) { const g = o.geometry; if (o.isInstancedMesh) { if (!o.boundingBox) o.computeBoundingBox(); b1.copy(o.boundingBox); } else { if (!g.boundingBox) g.computeBoundingBox(); b1.copy(g.boundingBox); } return b1.applyMatrix4(o.matrixWorld); }
  /* 솟은 것(그림자를 드리우는 것)을 단단한 것과 잎으로 가르고, 진짜 물을 따로 모은다. 뼈로 움직이는 친구들과 하늘에 뜬 것은 뺀다 */
  function collect() {
    const solid = [], leafy = [], water = []; let key = 0;
    scene.updateMatrixWorld();
    scene.traverseVisible(o => {
      if (!o.isMesh) return; const q = o.material; if (!q || Array.isArray(q) || q.visible === false || !o.geometry || !o.geometry.attributes.position) return;
      if (has(q, 'G_WATER')) { water.push(o); return; }
      if (!o.castShadow || o.isSkinnedMesh || o.morphTargetInfluences || boned(o) || has(q, 'G_BLADE')) return;
      const b = bounds(o); if (!isFinite(b.min.y) || !isFinite(b.max.y) || b.min.y > 6 || b.max.y < .05) return;
      (has(q, 'G_THIN') ? leafy : solid).push(o); key += o.isInstancedMesh ? o.count : 1;      /* 몇 개가 서 있나만 센다. 자리까지 세면 제자리에서 돌거나 흔들리는 것(회전목마, 배) 때문에 늘 달라 보인다 */
    });
    return { solid, leafy, water, key: solid.length + ':' + leafy.length + ':' + water.length + ':' + key };
  }
  /* 화면 밖 그림판에 고른 것만, 깊이만 그린다. 그림자 지도와 다른 재질은 건드리지 않는다 */
  function shoot(list, to) {
    const rt = renderer.getRenderTarget(), ac = renderer.autoClear, bg = scene.background, SM = renderer.shadowMap, au = SM.autoUpdate, nu = SM.needsUpdate, ca = renderer.getClearAlpha(), om = scene.overrideMaterial; renderer.getClearColor(col);
    for (const o of list) o.layers.enable(LAYER);
    scene.background = null; SM.autoUpdate = false; SM.needsUpdate = false; renderer.setClearColor(0, 0); renderer.autoClear = true; scene.overrideMaterial = deep;
    try { renderer.setRenderTarget(to); renderer.render(scene, cam); }
    finally { renderer.setRenderTarget(rt); renderer.autoClear = ac; renderer.setClearColor(col, ca); scene.background = bg; scene.overrideMaterial = om; SM.autoUpdate = au; SM.needsUpdate = nu; for (const o of list) o.layers.disable(LAYER); }
  }
  /* 위에서 찍어 칸마다 [단단한 것의 높이, 잎의 높이, 물인가, 지붕이 덮은 몫, 낮은 것까지 덮은 몫]을 읽어 온다 */
  function heights(C, Z) {
    const S = board(), L = board(), Wt = board(), P = new THREE.WebGLRenderTarget(N, N, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    cam.left = cam.bottom = -Z / 2; cam.right = cam.top = Z / 2; cam.updateProjectionMatrix(); cam.position.set(0, TOP + .1, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    const rt = renderer.getRenderTarget(), gl = renderer.getContext(), U = packMat.uniforms;
    try {
      shoot(C.solid, S); shoot(C.leafy, L); shoot(C.water, Wt);
      U.tS.value = S.depthTexture; U.tL.value = L.depthTexture; U.tW.value = Wt.depthTexture;
      /* 지도 사진을 뒤에서 읽는 중이면 (town.js) 읽기 그릇이 물려 있어서 바로 읽기가 막힌다 */
      for (const [m, to] of [[0, px], [1, px2]]) { U.uMode.value = m; renderer.setRenderTarget(P); renderer.render(packScene, packCam); if (gl.PIXEL_PACK_BUFFER) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); renderer.readRenderTargetPixels(P, 0, 0, N, N, to); }
    } finally { renderer.setRenderTarget(rt); for (const b of [S, L, Wt]) { b.depthTexture.dispose(); b.dispose(); } P.dispose(); U.tS.value = U.tL.value = U.tW.value = null; }
    const hs = new Float32Array(N * N), hl = new Float32Array(N * N), hx = new Float32Array(N * N), hz = new Float32Array(N * N), wa = new Uint8Array(N * N), lid = new Uint8Array(N * N);
    /* 덮개: 칸의 절반 넘게 덮였을 때만. 1 = 지붕(처마·바위처럼 높은 것), 2 = 낮은 덮개(마루·평상·밭두둑). 가로등이나 울타리처럼 가는 것 밑동에는 풀이 그대로 자란다 */
    /* 그늘: 빛이 지나는 쪽에서 볼 때 칸의 넷에 셋 넘게 막은 것만 드리운다. 담이나 무대 뒷벽처럼 얇아도 긴 것은 가로지르는 빛을 다 막고,
       가로등이나 가는 줄기는 거의 못 막는다 (가는 것을 칸 하나로 부풀리면 둘레가 온통 그늘이 된다) */
    for (let i = 0; i < N * N; i++) { const h = px[i * 4] / 255 * HM; hs[i] = h; hl[i] = px[i * 4 + 1] / 255 * HM; wa[i] = px[i * 4 + 2] > 127 ? 1 : 0; lid[i] = px2[i * 4] > 127 ? 1 : px2[i * 4 + 1] > 127 ? 2 : 0; hx[i] = px2[i * 4 + 2] > 170 ? h : 0; hz[i] = px2[i * 4 + 3] > 170 ? h : 0; }
    return { hs, hl, hx, hz, wa, lid };
  }
  /* 길과 마당: 풀 자리 그림(길만 그린 것)을 칸 크기로 줄여서 읽는다. 0 = 풀밭, 1 = 길 한가운데. 줄은 아래(남쪽)부터. 땅 바깥(그림의 까만 테두리)은 길이 아니다 */
  function trodden(Z) {
    const out = new Float32Array(N * N), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); if (!land.base || !g) return out;
    g.drawImage(land.base, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data, rim = (Z / 2 - 5 - Z / N * 2) ** 2;
    for (let r = 0; r < N; r++) for (let i = 0; i < N; i++) { const x = ((i + .5) / N - .5) * Z, z = ((r + .5) / N - .5) * Z; out[(N - 1 - r) * N + i] = x * x + z * z > rim ? 0 : 1 - d[(r * N + i) * 4] / 255; }
    return out;
  }
  /* 가로질러 다니는 자리: 선을 따라 칸에 세기를 적는다 */
  function trails(worn, Z) {
    const out = new Float32Array(N * N), cell = Z / N;
    for (const [x0, z0, x1, z1, w = 1, k = .55] of worn || []) { if (Math.max(Math.abs(x0), Math.abs(z0), Math.abs(x1), Math.abs(z1)) > Z / 2) continue;      /* 땅 밖에 비켜 서 있는 친구에게 가는 줄은 없는 것 */
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (cell * .5))), rr = Math.ceil(w / cell) + 1; for (let s = 0; s <= n; s++) { const x = x0 + (x1 - x0) * s / n, z = z0 + (z1 - z0) * s / n, ci = (x / Z + .5) * N - .5, cj = (.5 - z / Z) * N - .5; for (let j = Math.max(0, Math.floor(cj - rr)); j <= Math.min(N - 1, Math.ceil(cj + rr)); j++) for (let i = Math.max(0, Math.floor(ci - rr)); i <= Math.min(N - 1, Math.ceil(ci + rr)); i++) { const d = Math.hypot(i - ci, j - cj) * cell, v = k * (1 - ss(w * .45, w, d)); if (v > out[j * N + i]) out[j * N + i] = v; } } }
    return out;
  }
  /* 살펴 달라고 맡긴다. o = { pose: 살피는 동안 장면을 늘 같은 모습(모두 가까운 모양)으로 두고 되돌리는 함수를 돌려주는 함수, arc: 해의 자리들, worn: 사람들이 가로질러 다니는 자리 [[x0,z0,x1,z1,너비,세기]…] 또는 그것을 돌려주는 함수(살필 때 묻는다), snow: 눈밭(땅 그림은 물들이지 않는다), soil: 맨땅의 빛깔, sow: 꽃을 심는 함수 } */
  me.want = o => { me.drop(); job = { ...o, done: false, redo: false, st: null }; };
  me.drop = () => { job = null; F = null; sig = ''; me.info = null; habitat(null); };
  /* 지을 것이 나중에 더 섰으면 (늦게 오는 큰 나무 등) 다시 살핀다. 이때는 노는 중이므로 여러 장면에 나눠서 한다 (tick) */
  const wornOf = o => (typeof o.worn === 'function' ? o.worn() : o.worn) || [], wornKey = L => L.length + ':' + Math.round(L.reduce((a, q) => a + q[0] * 3 + q[1] * 5 + q[2] * 7 + q[3] * 11, 0));
  /* 먼 것을 가볍게 바꿔 둔 채로 찍으면 어디에 서 있느냐에 따라 답이 달라진다. 찍는 동안만 모두 가까운 모양으로 두었다가 되돌린다 */
  const posed = (o, f) => { const un = o.pose?.(); try { return f(); } finally { un?.(); } };
  /* force = 놓인 자리만 바뀐 것처럼 세어서는 알 수 없는 때 (물건을 옮겼을 때) */
  me.again = force => { if (!job || !job.done || !F) return; const w = wornKey(wornOf(job)) !== job.wk; if (force || w || posed(job, collect).key !== sig) { if (w) job.desire = null; job.done = false; job.redo = true; job.st = null; } };
  /* 1단계: 위에서 찍어 높이를 얻는다 */
  function begin(o) { const Z = land.size, t = performance.now(); let C, H; posed(o, () => { C = collect(); H = heights(C, Z); }); sig = C.key; return { Z, C, ...H, gpu: performance.now() - t, t0: t, sun: sunSteps({ x: H.hx, z: H.hz }, H.hl, N, Z / N, sunPath(o.arc)) }; }
  /* 3단계: 볕·물·밟힘을 모아 칸마다 풀이 자랄 몫을 정한다 */
  function finish(o, st) {
    const { Z, C, hs, hl, wa, lid } = st, cell = Z / N, sun = st.sun.out, road = o.road ||= trodden(Z); if (!o.desire) { const L = wornOf(o); o.wk = wornKey(L); o.desire = trails(L, Z); } const desire = o.desire, wet = new Float32Array(N * N), tread = new Float32Array(N * N), grow = new Float32Array(N * N);
    if (!o.dr) { const hard = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) hard[i] = road[i] > .5 ? 1 : 0; o.dr = reach(hard, N); }
    const dw = C.water.length ? reach(wa, N) : null, dr = o.dr, R2 = (Z / 2 - 5) ** 2;
    let nSun = 0, nHalf = 0, nDeep = 0, nWet = 0, nVerge = 0, nPath = 0, nRoof = 0, nFloor = 0, nAll = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, x = ((i + .5) / N - .5) * Z, z = (.5 - (j + .5) / N) * Z;
      const w = dw ? (wa[k] ? 1 : Math.max(0, 1 - dw[k] * cell / ECO.REACH) ** 2) : 0, t = Math.max(road[k], .62 * (1 - ss(0, ECO.VERGE, dr[k] * cell)), desire[k]);
      const roof = lid[k] === 1, g = lid[k] || wa[k] ? 0 : cover(sun[k], t);
      wet[k] = w; tread[k] = t; grow[k] = g;
      if (x * x + z * z < R2) { nAll++; if (roof) nRoof++; else if (road[k] > .5) nPath++; else if (lid[k]) nFloor++; else if (t > .3) nVerge++; else if (sun[k] < .2) nDeep++; else if (sun[k] < .6) nHalf++; else if (w > .25) nWet++; else nSun++; }
    }
    me.info = { ms: 0, gpu: +st.gpu.toFixed(1), solid: C.solid.length, leafy: C.leafy.length, water: C.water.length, suns: sunPath(o.arc).length, share: { sun: nSun / nAll, half: nHalf / nAll, deep: nDeep / nAll, wet: nWet / nAll, verge: nVerge / nAll, path: nPath / nAll, roof: nRoof / nAll, floor: nFloor / nAll }, redo: !!o.redo };
    return { N, Z, cell, sun, wet, tread, grow, hs, hl, wa, lid, suns: sunPath(o.arc) };
  }
  /* 셈한 것을 풀 셰이더와 땅 그림에 넘기고 꽃을 심는다. 다시 살핀 것이면 풀만 고친다 (땅 그림과 꽃은 그대로) */
  function apply(o, f, t0) {
    if (f) { F = f; upload(f); if (!o.redo && !o.snow) paint(f, o.soil); } else if (!o.redo) { F = null; habitat(null); }
    if (!o.redo) try { o.sow?.(f ? me.at : null); } catch (e) { console.error(e); }
    if (me.info) me.info.ms = +(performance.now() - t0).toFixed(1);
  }
  /* 한 번에 끝까지 (막 뒤에서) */
  me.survey = () => {
    if (!job || job.done) return false; const o = job, t0 = performance.now(); o.done = true; let f = null;
    if (!me.off) try { const st = o.st || begin(o); o.st = null; while (!st.sun.step()); f = finish(o, st); } catch (e) { console.error(e); f = null; }
    apply(o, f, t0); return true;
  };
  /* 장면마다: 처음이면 한 번에, 다시 살피는 것이면 한 장면에 한 단계씩 */
  me.tick = () => {
    if (!job || job.done) return; const o = job; if (!o.redo || me.off) return void me.survey();
    try { if (!o.st) o.st = begin(o); else if (o.st.sun.step()) { const st = o.st; o.st = null; o.done = true; apply(o, finish(o, st), st.t0); } } catch (e) { console.error(e); o.st = null; o.done = true; }
  };
  /* (x, z)의 [볕, 물기, 밟힘, 풀이 덮는 몫] — 칸 사이는 부드럽게 잇는다 */
  const at4 = [1, 0, 0, 1];
  me.at = (x, z) => {
    if (!F) { at4[0] = 1; at4[1] = 0; at4[2] = 0; at4[3] = 1; return at4; }
    const { Z } = F, fi = Math.min(N - 1.001, Math.max(0, (x / Z + .5) * N - .5)), fj = Math.min(N - 1.001, Math.max(0, (.5 - z / Z) * N - .5)), i = fi | 0, j = fj | 0, a = fi - i, b = fj - j, k = j * N + i;
    const mix = A => (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + N] * (1 - a) + A[k + N + 1] * a) * b;
    at4[0] = mix(F.sun); at4[1] = mix(F.wet); at4[2] = mix(F.tread); at4[3] = mix(F.grow); return at4;
  };
  function upload(f) {
    const d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { d[i * 4] = Math.round(f.sun[i] * 255); d[i * 4 + 1] = Math.round(f.wet[i] * 255); d[i * 4 + 2] = Math.round(Math.min(1, f.tread[i]) * 255); d[i * 4 + 3] = Math.round(f.grow[i] * 255); }
    tex?.dispose(); tex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true; habitat(tex);
  }
  /* 땅 그림에도 자리의 빛깔을 살짝 입힌다. 그늘과 물가는 땅의 제 빛깔을 짙게 하고 (철마다 땅빛이 달라도 어울린다), 밟힌 자리와 처마 밑은 맨땅의 빛깔을 덮는다.
     풀잎은 땅의 빛깔을 따라가므로 풀도 같이 물든다 */
  function paint(f, soil = '#c9ad78') {
    const g = land.g; if (!g || !land.map) return; const mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); return [c, x, x.createImageData(N, N)]; }, [c0, x0, i0] = mk(), [c1, x1, i1] = mk(), d0 = i0.data, d1 = i1.data;
    /* 맨땅은 볕에 바랜 길보다 조금 어둡고 덜 노랗다. 빛깔 이름을 그대로 0~255로 (땅 그림은 sRGB 그대로 그린다) */
    const so = new THREE.Color(soil), dim = [154, 132, 104], sr = Math.round(so.r * 255 * .6 + dim[0] * .4), sg = Math.round(so.g * 255 * .6 + dim[1] * .4), sb = Math.round(so.b * 255 * .6 + dim[2] * .4);
    const speck = (i, j) => (((i * 73856093) ^ (j * 19349663)) >>> 0) % 1024 / 1023;      /* 칸마다 다른 값: 가장자리가 자로 잰 듯 곧지 않게 */
    for (let r = 0; r < N; r++) for (let i = 0; i < N; i++) {
      const k = (N - 1 - r) * N + i, p = (r * N + i) * 4, s = f.sun[k], w = f.wet[k], t = f.tread[k], lawn = 1 - ss(.55, .9, t);
      const a0 = .7 * (1 - ss(.2, .7, s)) * lawn, a1 = .55 * w * lawn * (f.wa[k] ? 0 : 1), a2 = (f.lid[k] === 1 ? .74 : .42 * ss(.15, .62, t)) * lawn * (.62 + .38 * speck(i, r));
      d0[p] = 255 * (1 - .45 * a0) * (1 - .42 * a1); d0[p + 1] = 255 * (1 - .2 * a0) * (1 - .14 * a1); d0[p + 2] = 255 * (1 - .27 * a0) * (1 - .32 * a1); d0[p + 3] = 255;
      d1[p] = sr; d1[p + 1] = sg; d1[p + 2] = sb; d1[p + 3] = 255 * a2;
    }
    x0.putImageData(i0, 0, 0); x1.putImageData(i1, 0, 0); const W = land.map.image.width;
    g.save(); g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.globalCompositeOperation = 'multiply'; g.drawImage(c0, 0, 0, N, N, 0, 0, W, W); g.globalCompositeOperation = 'source-over'; g.drawImage(c1, 0, 0, N, N, 0, 0, W, W); g.restore(); land.map.needsUpdate = true;
  }
  return me;
}
