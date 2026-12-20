// 철기 공성전 — 3D 화면 (Three.js). 게임 규칙·상태(G)는 index.html 의 원래 코드가 그대로 맡고,
// 여기서는 매 프레임 G 를 읽어 3D 로 그리기만 한다.
// 좌표: 게임 (x, y) → three (x, 높이, y). 카메라는 기울어진 정사영(pitch PITCH)이라
// 화면 = 아핀 변환이 되어 2D 오버레이(체력바·글자·효과)를 그대로 겹쳐 그릴 수 있다.
import * as THREE from './vendor/three.module.min.js';
// GLTFLoader: 같이 들어 있는 파일을 먼저 쓰고, 없으면(claude.ai 공개 링크) CDN 에서 받는다
const { GLTFLoader } = await import('./vendor/GLTFLoader.js')
  .catch(() => import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js'));

const PITCH = 52 * Math.PI / 180;            // 내려다보는 각도
const S = Math.sin(PITCH), C = Math.cos(PITCH);
const MAXU = 900, MAXK = 260;                 // 병사·기병 최대 수
const MOBILE = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);

let renderer, scene, cam, sun, hemi, groundMesh, groundTex, outer, water = [];
let lastG = null, lastS = null, statics = null, glb = {}, glbWanted = false;
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpE = new THREE.Euler();
const tmpC = new THREE.Color(), white = new THREE.Color('#ffffff');

/* ---------------- materials ---------------- */
const M = {
  iron: new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.45, roughness: 0.5 }),
  cloth: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }),
  skin: new THREE.MeshStandardMaterial({ color: '#d6ad86', roughness: 0.8 }),
  dark: new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.9 }),
  wood: new THREE.MeshStandardMaterial({ color: '#5a3d22', roughness: 0.85 }),
  steel: new THREE.MeshStandardMaterial({ color: '#dfe4e8', metalness: 0.85, roughness: 0.25 }),
  horse: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75 }),
  stone: new THREE.MeshStandardMaterial({ color: '#9b8f73', roughness: 0.95 }),
  ring: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false }),
  water: new THREE.MeshStandardMaterial({ color: '#2f6f9a', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.88 }),
};

/* ---------------- unit part geometry (model faces +X, feet at y=0) ---------------- */
function G_(geo, x, y, z) { geo.translate(x || 0, y || 0, z || 0); return geo; }
const GEO = {
  leg: G_(new THREE.BoxGeometry(2.8, 13, 2.8), 0, -6.5, 0),            // pivot at hip
  skirt: G_(new THREE.CylinderGeometry(4.8, 6.6, 9.5, 10), 0, 11, 0),
  torso: G_(new THREE.BoxGeometry(7.2, 11.5, 9.4), 0, 21, 0),
  belt: G_(new THREE.BoxGeometry(7.8, 1.8, 10), 0, 15.6, 0),
  sash: G_(new THREE.BoxGeometry(7.5, 3.2, 9.7), 0, 23.5, 0),
  pauld: G_(new THREE.SphereGeometry(2.9, 8, 6), 0, 25, 0),
  head: G_(new THREE.SphereGeometry(3.3, 12, 10), 0.4, 30.2, 0),
  helmCone: G_(new THREE.ConeGeometry(4.1, 5.5, 10), 0, 34, 0),
  helmRound: G_(new THREE.SphereGeometry(4.0, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0, 31.2, 0),
  helmFur: G_(new THREE.CylinderGeometry(4.2, 4.4, 4.5, 10), 0, 33.2, 0),
  helmWide: G_(new THREE.CylinderGeometry(6.2, 6.2, 1.2, 3), 0, 33, 0),
  plume: G_(new THREE.ConeGeometry(1.3, 5, 6), 0, 39, 0),
  horn: G_(new THREE.ConeGeometry(0.9, 4.5, 6), 0, 2.2, 0),
  shield: G_(new THREE.CylinderGeometry(5.4, 5.4, 1.4, 14).rotateX(Math.PI / 2), 0, 0, 0),
  sword: G_(new THREE.BoxGeometry(15, 1.3, 0.6), 8.5, 0, 0),          // pivot at hand, blade along +X
  hilt: G_(new THREE.BoxGeometry(1.2, 1.2, 4.2), 1.2, 0, 0),
  spear: G_(new THREE.CylinderGeometry(0.55, 0.55, 46, 5).rotateZ(Math.PI / 2), 14, 0, 0),
  spearTip: G_(new THREE.ConeGeometry(1.3, 6, 5).rotateZ(-Math.PI / 2), 39, 0, 0),
  bow: G_(new THREE.TorusGeometry(10, 0.7, 4, 14, Math.PI * 0.95).rotateZ(-Math.PI * 0.475).rotateY(Math.PI / 2), 0, 0, 0),
  cape: G_(new THREE.PlaneGeometry(1, 1), 0, -0.5, 0),
  banner: G_(new THREE.PlaneGeometry(12, 13), -6, -6.5, 0),
  pole: G_(new THREE.CylinderGeometry(0.5, 0.5, 34, 5), 0, 17, 0),
  hBody: G_(new THREE.BoxGeometry(27, 11, 9), 0, 16, 0),
  hNeck: G_(new THREE.BoxGeometry(6, 13, 6).rotateZ(-0.55), 14, 23, 0),
  hHead: G_(new THREE.BoxGeometry(10, 5, 5), 19, 29, 0),
  hLeg: G_(new THREE.BoxGeometry(2.6, 12, 2.6), 0, -6, 0),
  hTail: G_(new THREE.BoxGeometry(2, 11, 2).rotateZ(0.5), -15, 15, 0),
  ring: new THREE.RingGeometry(0.85, 1, 40).rotateX(-Math.PI / 2),
};

function inst(geo, mat, n, shadow = true) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.castShadow = shadow; m.receiveShadow = false; m.frustumCulled = false; m.count = 0;
  if (mat === M.cloth || mat === M.horse || mat === M.iron || mat === M.ring) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); }
  scene.add(m); return m;
}
let P = null;   // instanced parts
function makeParts() {
  P = {
    legL: inst(GEO.leg, M.dark, MAXU), legR: inst(GEO.leg, M.dark, MAXU),
    skirt: inst(GEO.skirt, M.cloth, MAXU), torso: inst(GEO.torso, M.iron, MAXU), belt: inst(GEO.belt, M.cloth, MAXU),
    sash: inst(GEO.sash, M.cloth, MAXU), pauld: inst(GEO.pauld, M.iron, MAXU), head: inst(GEO.head, M.skin, MAXU),
    hCone: inst(GEO.helmCone, M.iron, MAXU), hRound: inst(GEO.helmRound, M.iron, MAXU), hFur: inst(GEO.helmFur, M.cloth, MAXU), hWide: inst(GEO.helmWide, M.cloth, MAXU),
    plume: inst(GEO.plume, M.cloth, MAXU), horn: inst(GEO.horn, M.cloth, MAXU * 2),
    shield: inst(GEO.shield, M.cloth, MAXU), sword: inst(GEO.sword, M.steel, MAXU), hilt: inst(GEO.hilt, M.cloth, MAXU),
    spear: inst(GEO.spear, M.wood, MAXU), tip: inst(GEO.spearTip, M.steel, MAXU), bow: inst(GEO.bow, M.wood, MAXU),
    cape: inst(GEO.cape, M.cloth, MAXK + 8), banner: inst(GEO.banner, M.cloth, MAXU), pole: inst(GEO.pole, M.wood, MAXU),
    hBody: inst(GEO.hBody, M.horse, MAXK), hNeck: inst(GEO.hNeck, M.horse, MAXK), hHead: inst(GEO.hHead, M.horse, MAXK),
    hTail: inst(GEO.hTail, M.dark, MAXK), hLeg: inst(GEO.hLeg, M.horse, MAXK * 4),
    uring: inst(GEO.ring, M.ring, MAXU, false),
  };
  M.cloth.side = THREE.DoubleSide;
}

/* ---------------- setup ---------------- */
function init(canvas) {
  // 휴대폰에서 잘 안 켜지는 설정부터 차례로 낮춰 가며 시도한다
  const tries = MOBILE ? [{ antialias: false }, { antialias: false, powerPreference: 'default', precision: 'mediump' }]
    : [{ antialias: true, powerPreference: 'high-performance' }, { antialias: false }, { antialias: false, powerPreference: 'default', precision: 'mediump' }];
  let err = null;
  for (const o of tries) { try { renderer = new THREE.WebGLRenderer(Object.assign({ canvas }, o)); break; } catch (e) { err = e; renderer = null; } }
  if (!renderer) throw err || new Error('WebGL 없음');
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); window.dispatchEvent(new Event('r3d-lost')); }, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = MOBILE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#18200f');
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 6000);
  hemi = new THREE.HemisphereLight('#fff4dc', '#3a3a28', 1.15); scene.add(hemi);
  sun = new THREE.DirectionalLight('#ffe6bf', 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6;
  scene.add(sun); scene.add(sun.target);
  outer = new THREE.Mesh(new THREE.PlaneGeometry(MAPW * 4, MAPH * 4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1d2414', roughness: 1 }));
  outer.position.set(MAPW / 2, -1, MAPH / 2); outer.receiveShadow = true; scene.add(outer);
  groundTex = new THREE.CanvasTexture(document.createElement('canvas'));
  groundTex.colorSpace = THREE.SRGBColorSpace; groundTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(MAPW, MAPH).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95 }));
  groundMesh.position.set(MAPW / 2, 0, MAPH / 2); groundMesh.receiveShadow = true; scene.add(groundMesh);
  makeParts();
  loadModels();
}

const MODEL_FILES = { castle_east: 'm_castle_east_o', castle_west: 'm_castle_west_o', tower: 'm_tower', tree_broadleaf: 'm_tree_pine', tree_pine: 'm_tree_pine', tree_palm: 'm_tree_palm', rock_1: 'm_rock_1', rock_2: 'm_rock_1' };
async function loadAsGLB(url) {
  const j = await (await fetch(url)).json();
  const bins = j.buffers.map(b => { const d = atob(b.uri.slice(b.uri.indexOf(',') + 1)); const u = new Uint8Array(d.length); for (let i = 0; i < d.length; i++) u[i] = d.charCodeAt(i); return u; });
  if (bins.length !== 1) throw new Error('buffer 여러 개');
  j.buffers = [{ byteLength: bins[0].length }];
  const js = new TextEncoder().encode(JSON.stringify(j)), jl = (js.length + 3) & ~3, bl = (bins[0].length + 3) & ~3;
  const out = new Uint8Array(12 + 8 + jl + 8 + bl), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true);
  dv.setUint32(12, jl, true); dv.setUint32(16, 0x4E4F534A, true); out.set(js, 20); out.fill(0x20, 20 + js.length, 20 + jl);
  const o = 20 + jl; dv.setUint32(o, bl, true); dv.setUint32(o + 4, 0x004E4942, true); out.set(bins[0], o + 8);
  return out.buffer;
}
let loadedN = 0, readyRes; const ready = new Promise(r => readyRes = r);
function doneOne() { if (++loadedN >= Object.keys(MODEL_FILES).length) readyRes(); }
function loadModels() {
  const L = new GLTFLoader();
  for (const [k, f] of Object.entries(MODEL_FILES)) {
    // claude.ai 페이지는 data: 주소를 fetch 로 못 읽게 막는다 → 파일을 직접 받아 GLB 로 바꿔 파싱
    loadAsGLB(`assets/${f}.json`).then(buf => new Promise((res, rej) => L.parse(buf, 'assets/', res, rej))).then(g => {
      const root = g.scene;
      root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) { o.material.side = THREE.DoubleSide; o.material.metalness = 0; o.material.roughness = 0.85; o.material.metalnessMap = null; if (k.startsWith('tree')) o.material.color.setScalar(1.3); if (k.startsWith('castle') || k === 'tower') { o.receiveShadow = false; o.material.color.setScalar(1.25); } if (o.material.map) o.material.map.colorSpace = THREE.SRGBColorSpace; o.material.needsUpdate = true; } } });
      // 나무·바위 그림에 같이 딸려 나온 바닥 풀/모래 판을 잘라낸다 (아래 7% 높이에 있는 삼각형 제거)
      if (k.startsWith('tree') || k.startsWith('rock')) {
        root.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(root), cut = bb.min.y + (bb.max.y - bb.min.y) * (k.startsWith('rock') ? 0.04 : 0.07);
        root.traverse(o => {
          if (!o.isMesh) return;
          const geo = o.geometry, pos = geo.attributes.position, v = new THREE.Vector3();
          const wy = i => v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).y;
          const idx = geo.index ? geo.index.array : Array.from({ length: pos.count }, (_, i) => i), keep = [];
          for (let t = 0; t < idx.length; t += 3) if (Math.max(wy(idx[t]), wy(idx[t + 1]), wy(idx[t + 2])) > cut) keep.push(idx[t], idx[t + 1], idx[t + 2]);
          geo.setIndex(keep); o.geometry = geo.toNonIndexed();
        });
      }
      if (k === 'castle_east') { root.rotation.y = Math.PI / 2; root.updateMatrixWorld(true); }   // 성문 그림 모델은 옆으로 누워 나옴
      // 바닥 중심을 원점에, 정면(+Y 로 나온 TRELLIS 모델)을 카메라 쪽(+Z)으로
      const box = new THREE.Box3().setFromObject(root, true), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
      const wrap = new THREE.Group(); root.position.set(-ctr.x, -box.min.y, -ctr.z); wrap.add(root);
      glb[k] = { obj: wrap, size };
      if (lastG) clearStatics();   // 다시 배치
      doneOne();
    }).catch(e => { console.warn('모델 실패', k, e); glb[k] = null; doneOne(); });
  }
}

/* ---------------- static world (rebuilt per battle) ---------------- */
function clearStatics() {
  if (!statics) return;
  const keep = new Set(Object.values(M));
  for (const o of statics.objs) {
    scene.remove(o);
    if (o.userData.shared) continue;   // 3D 모델에서 빌려 쓴 것은 지우지 않는다
    o.traverse(m => {
      if (m.geometry) m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const t of mats) if (!keep.has(t)) { if (t.map) t.map.dispose(); t.dispose(); }
      if (m.isInstancedMesh) m.dispose();
    });
  }
  statics = null;
}
function modelInstance(key, width) {
  const m = glb[key]; if (!m) return null;
  const o = m.obj.clone(true); o.userData.shared = true; const k = width / Math.max(m.size.x, m.size.z); o.scale.setScalar(k); return o;
}
function instancedFromModel(key, list, widthOf) {
  const m = glb[key]; if (!m || !list.length) return null;
  const meshes = []; m.obj.traverse(o => { if (o.isMesh) meshes.push(o); });
  const group = new THREE.Group(); group.userData.shared = true;
  for (const src of meshes) {
    const im = new THREE.InstancedMesh(src.geometry, src.material, list.length);
    im.castShadow = true; im.receiveShadow = false;   // 나뭇잎이 자기 그림자로 새까매지는 것 방지
    src.updateWorldMatrix(true, false);
    const base = src.matrixWorld.clone();
    list.forEach((o, i) => {
      const k = widthOf(o) / Math.max(m.size.x, m.size.z);
      tmpM.compose(tmpV.set(o.x, 0, o.y), tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (o.s || 0) * 0.6 - 0.3), tmpS.setScalar(k));
      im.setMatrixAt(i, tmpM.multiply(base));
    });
    group.add(im);
  }
  return group;
}
function proceduralTree(list, snow) {
  // 층층이 쌓은 침엽수 (원뿔 3단, 단마다 색을 조금씩 다르게)
  const g = new THREE.Group();
  const trunk = new THREE.InstancedMesh(G_(new THREE.CylinderGeometry(2, 3, 16, 6), 0, 8, 0), M.wood, list.length);
  trunk.castShadow = true; g.add(trunk);
  const tiers = [[17, 22, 20, snow ? '#3d6152' : '#2c5a2c'], [13, 19, 32, snow ? '#4a6e5e' : '#356b33'], [8.5, 15, 43, snow ? '#e8eef0' : '#43803c']];
  const meshes = tiers.map(([r, h, y, c]) => { const m = new THREE.InstancedMesh(G_(new THREE.ConeGeometry(r, h, 9), 0, y, 0), new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true }), list.length); m.castShadow = true; g.add(m); return m; });
  list.forEach((o, i) => { const k = o.r / 16 * (0.85 + (o.s || 0.5) * 0.3); tmpM.compose(tmpV.set(o.x, 0, o.y), tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (o.s || 0) * 6), tmpS.setScalar(k)); trunk.setMatrixAt(i, tmpM); meshes.forEach(m => m.setMatrixAt(i, tmpM)); });
  return g;
}
function proceduralRock(list) {
  const im = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#8a867b', roughness: 0.95, flatShading: true }), list.length);
  list.forEach((o, i) => { tmpM.compose(tmpV.set(o.x, o.r * 0.35, o.y), tmpQ.setFromEuler(tmpE.set(o.s * 3, o.s * 7, 0)), tmpS.set(o.r * 1.1, o.r * 0.75, o.r)); im.setMatrixAt(i, tmpM); });
  im.castShadow = im.receiveShadow = true; return im;
}
function flagMesh(team, mark) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 96;
  const g = c.getContext('2d'); g.fillStyle = team === 0 ? COL.blue : team === 1 ? COL.red : COL.neutral; g.fillRect(0, 0, 128, 96);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 84, 128, 12);
  if (mark) { g.fillStyle = '#f3e6c8'; g.font = '900 64px "Noto Serif KR",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(mark, 64, 46); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(1, 0.75, 8, 1); geo.translate(0.5, 0, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 }));
  m.castShadow = true; m.userData.base = geo.attributes.position.array.slice(); return m;
}
function waveFlag(m, t, amp) {
  const p = m.geometry.attributes.position, b = m.userData.base;
  for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.array[i * 3 + 2] = Math.sin(t * 5 + x * 5) * amp * x; }
  p.needsUpdate = true;
}
function buildStatics() {
  clearStatics();
  const objs = [], add = o => { if (o) { scene.add(o); objs.push(o); } return o; };
  const region = enemyFaction(G.stage).region;
  const trees = G.obst.filter(o => o.kind === 'tree'), rocks = G.obst.filter(o => o.kind === 'rock');
  const treeKey = o => region === 'desert' ? 'tree_palm' : (region === 'north' || (region === 'europe' && o.s > 0.5)) ? 'tree_pine' : 'tree_broadleaf';
  const byKey = {}; for (const o of trees) (byKey[treeKey(o)] = byKey[treeKey(o)] || []).push(o);
  for (const [k, list] of Object.entries(byKey)) add(instancedFromModel(k, list, o => o.r * 3.4) || proceduralTree(list, region === 'north'));
  const r1 = rocks.filter(o => o.s <= 0.5), r2 = rocks.filter(o => o.s > 0.5);
  add(instancedFromModel('rock_1', r1, o => o.r * 2.6) || (r1.length && proceduralRock(r1)));
  add(instancedFromModel('rock_2', r2, o => o.r * 2.6) || (r2.length && proceduralRock(r2)));
  // lakes
  for (const o of G.obst) if (o.kind === 'lake') {
    const w = add(new THREE.Mesh(new THREE.CircleGeometry(o.r, 40).rotateX(-Math.PI / 2), M.water));
    w.position.set(o.x, 0.8, o.y); w.receiveShadow = true;
  }
  M.water.color.set((REGIONS[region] || REGIONS.korea).lake);
  // structures
  const sobj = new Map();
  for (const s of G.structs) {
    const rec = {};
    if (s.kind === 'castle') {
      const west = s.team === 1 && WEST.has(CAMPAIGN.find(k => FACTIONS[k] === FAC_THEM));
      const fk = s.team === 0 ? 'silla' : Object.keys(FACTIONS).find(k => FACTIONS[k] === FAC_THEM);
      rec.model = add(castleBillboard(ASSETS['castle_' + fk], 250) || modelInstance(west ? 'castle_west' : 'castle_east', 250) || proceduralCastle());
      rec.model.position.set(s.x, 0, s.y);
      rec.flag = add(flagMesh(s.team, s.team === 0 ? PLAYER_FACTION.mark : enemyFaction(G.stage).mark)); rec.flag.scale.setScalar(34);
      rec.pole = add(new THREE.Mesh(G_(new THREE.CylinderGeometry(1, 1, 120, 6), 0, 60, 0), M.wood)); rec.pole.position.set(s.x + 70, 0, s.y + 30); rec.pole.castShadow = true;
      rec.flag.position.set(s.x + 70, 112, s.y + 30);
    } else if (s.kind === 'tower') {
      rec.model = add(modelInstance('tower', 70) || proceduralTower()); rec.model.position.set(s.x, 0, s.y);
    } else {
      rec.base = add(new THREE.Mesh(new THREE.CylinderGeometry(26, 28, 3, 24), M.stone)); rec.base.position.set(s.x, 1.5, s.y); rec.base.receiveShadow = true;
      rec.pole = add(new THREE.Mesh(G_(new THREE.CylinderGeometry(1.2, 1.2, 60, 6), 0, 30, 0), M.wood)); rec.pole.position.set(s.x, 0, s.y); rec.pole.castShadow = true;
      rec.team = null;
      rec.zone = add(new THREE.Mesh(new THREE.CircleGeometry(s.capR, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f0e6c8', transparent: true, opacity: 0.08, depthWrite: false })));
      rec.zone.position.set(s.x, 0.4, s.y);
      rec.edge = add(new THREE.Mesh(new THREE.RingGeometry(s.capR - 2.5, s.capR, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f0e6c8', transparent: true, opacity: 0.35, depthWrite: false })));
      rec.edge.position.set(s.x, 0.5, s.y);
      rec.prog = add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })));
      rec.prog.position.set(s.x, 0.7, s.y); rec.capq = -9;
    }
    rec.rubble = null; sobj.set(s, rec);
  }
  statics = { objs, sobj, add, G };
}
// 나라별 성 그림(AI로 그린 3/4 시점 그림)을 카메라를 정면으로 보는 판으로 세운다.
// 기울어진 정사영이라 판을 시선과 수직으로 눕히면 그림이 찌그러지지 않고 그대로 보인다.
const boardTex = new Map();
function castleBillboard(img, width) {
  if (!img || !img.complete || !img.naturalWidth) return null;
  let tex = boardTex.get(img);
  if (!tex) { tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); tex.needsUpdate = true; boardTex.set(img, tex); }
  const h = width * img.naturalHeight / img.naturalWidth;
  const geo = new THREE.PlaneGeometry(width, h); geo.translate(0, h / 2 - h * 0.06, 0);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 1, side: THREE.DoubleSide }));
  mesh.material.color.setScalar(1.15);
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  mesh.castShadow = true; mesh.rotation.x = -PITCH;
  const g = new THREE.Group(); g.add(mesh); return g;
}
// 성 그림이 늦게 도착하면 다시 배치
addEventListener('castle-art', () => { if (lastG) clearStatics(); });
function proceduralCastle() {
  const g = new THREE.Group(), st = new THREE.MeshStandardMaterial({ color: '#8b8478', roughness: 0.95 });
  const wall = new THREE.Mesh(G_(new THREE.BoxGeometry(150, 46, 110), 0, 23, 0), st); g.add(wall);
  for (const [x, z] of [[-75, -55], [75, -55], [-75, 55], [75, 55]]) { const t = new THREE.Mesh(G_(new THREE.CylinderGeometry(16, 18, 64, 12), 0, 32, 0), st); t.position.set(x, 0, z); g.add(t); }
  const roof = new THREE.Mesh(G_(new THREE.ConeGeometry(60, 30, 4).rotateY(Math.PI / 4), 0, 61, 0), new THREE.MeshStandardMaterial({ color: '#34302c' })); g.add(roof);
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); return g;
}
function proceduralTower() {
  const g = new THREE.Group();
  for (const [x, z] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) { const l = new THREE.Mesh(G_(new THREE.CylinderGeometry(1.6, 2, 50, 5), 0, 25, 0), M.wood); l.position.set(x, 0, z); g.add(l); }
  const p = new THREE.Mesh(G_(new THREE.BoxGeometry(30, 6, 30), 0, 52, 0), M.wood); g.add(p);
  const r = new THREE.Mesh(G_(new THREE.ConeGeometry(24, 16, 4).rotateY(Math.PI / 4), 0, 66, 0), new THREE.MeshStandardMaterial({ color: '#34302c' })); g.add(r);
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); return g;
}

/* ---------------- per-frame structures ---------------- */
function updateStructs(t) {
  for (const [s, rec] of statics.sobj) {
    if (s.kind === 'outpost') {
      if (rec.team !== s.team) { if (rec.flag) { scene.remove(rec.flag); } rec.flag = statics.add(flagMesh(s.team, s.team === 0 ? PLAYER_FACTION.mark : s.team === 1 ? enemyFaction(G.stage).mark : '')); rec.flag.scale.setScalar(28); rec.flag.position.set(s.x, 50, s.y); rec.team = s.team; }
      waveFlag(rec.flag, t + s.x, 0.12);
      rec.zone.material.color.set(s.team === 0 ? COL.blue : s.team === 1 ? COL.red : '#f0e6c8'); rec.zone.material.opacity = s.team === -1 ? 0.07 : 0.16;
      rec.edge.material.color.set(s.team === 0 ? COL.blueL : s.team === 1 ? COL.redL : '#f0e6c8');
      const q = Math.round(s.cap * 50);
      if (q !== rec.capq) {
        rec.capq = q; rec.prog.geometry.dispose();
        rec.prog.geometry = Math.abs(q) < 1 ? new THREE.BufferGeometry() : new THREE.RingGeometry(30, 36, 48, 1, Math.PI / 2, -Math.sign(q) * Math.PI * 2 * Math.abs(q) / 50).rotateX(-Math.PI / 2);
        rec.prog.material.color.set(q > 0 ? COL.blueL : COL.redL);
      }
      continue;
    }
    const dead = s.hp <= 0;
    if (rec.model) rec.model.visible = !dead;
    if (rec.flag) { rec.flag.visible = !dead; waveFlag(rec.flag, t, 0.12); }
    if (rec.pole) rec.pole.visible = !dead;
    if (dead && !rec.rubble) {
      const n = s.kind === 'castle' ? 22 : 7, rr = s.kind === 'castle' ? 80 : 20;
      const list = Array.from({ length: n }, (_, i) => ({ x: s.x + Math.cos(i * 2.4) * ((i * 13) % rr), y: s.y + Math.sin(i * 2.4) * ((i * 13) % rr), r: 8 + (i % 4) * 4, s: (i * 0.37) % 1 }));
      rec.rubble = statics.add(proceduralRock(list));
    }
    // hit flash: brighten
    if (rec.model && !dead) { const f = s.flash > 0 ? 1.6 : 1; if (rec.model.userData.f !== f) { rec.model.userData.f = f; rec.model.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { o.material = o.material.clone(); o.material.emissive.setRGB(f > 1 ? 0.35 : 0, f > 1 ? 0.3 : 0, f > 1 ? 0.25 : 0); } }); } }
  }
}

/* ---------------- units ---------------- */
const cache = new Map();
function col(hex) { let c = cache.get(hex); if (!c) { c = new THREE.Color(hex); cache.set(hex, c); } return c; }
const UP = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1);
const base = new THREE.Matrix4(), local = new THREE.Matrix4(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
let cnt = {};
function put(part, m, color) {
  const i = cnt[part] = (cnt[part] || 0); if (i >= P[part].instanceMatrix.count) return;
  P[part].setMatrixAt(i, m); if (color && P[part].instanceColor) P[part].setColorAt(i, color); cnt[part] = i + 1;
}
// local transform: translate (x,y,z) then rotate about Z (side axis) by a, then about X by b
function L(x, y, z, a, b, sx, sy, sz) {
  q2.setFromAxisAngle(AZ, a || 0); if (b) q2.multiply(q3.setFromAxisAngle(AX, b));
  local.compose(tmpV.set(x, y, z), q2, tmpS.set(sx || 1, sy || 1, sz || 1));
  return tmpM.multiplyMatrices(base, local);
}
const ease = x => x * x * (3 - 2 * x), seg = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
function drawUnit3D(u, fall, fade) {
  const F = u.team === 0 ? FAC_US : FAC_THEM;
  const sc = u.hero ? 1.3 : 1, knight = u.type === 'knight';
  const moving = Math.hypot(u.vx, u.vy) > 8;
  const wk = (u.walk || 0) * 0.16, ph = moving ? Math.sin(wk) : 0;
  const bob = moving ? Math.abs(Math.cos(wk)) * 0.9 : 0;
  const smax = u.hero ? HSWT : SWT, sw = u.swing > 0 ? 1 - u.swing / smax : 0;
  const myHero = u.hero && u.team === 0;
  let ox = 0, oz = 0, tilt = 0;
  if (u.hurtT > 0) { const k = u.hurtT / 0.2; ox += Math.cos(u.hurtDir) * 3 * k; oz += Math.sin(u.hurtDir) * 3 * k; tilt = 0.3 * k; }
  if (u.swing > 0 && !u.ranged) { const l = Math.sin(seg(sw, 0.3, 0.8) * Math.PI) * 4; ox += Math.cos(u.face) * l; oz += Math.sin(u.face) * l; }
  // base: position, facing, fall-over, scale
  q2.setFromAxisAngle(UP, -u.face);
  if (fall) q2.multiply(q3.setFromAxisAngle(AX, fall));
  else if (tilt) q2.multiply(q3.setFromAxisAngle(AZ, -tilt));
  base.compose(tmpV.set(u.x + ox, -(fade || 0) * 14, u.y + oz), q2, tmpS.setScalar(sc));
  const flash = u.hitFlash > 0 || (u.inv > 0 && Math.sin(G.t * 30) > 0);
  const cloth = flash ? white : col(u.general ? '#151210' : F.cloth);
  const ironC = flash ? white : col(myHero ? '#b8994f' : u.general ? '#2b2826' : '#5d6168');
  const trim = col(F.trim);
  let ry = 0;
  if (knight) {
    const hk = moving ? (u.walk || 0) * 0.2 : 0, hc = col(u.team === 0 ? '#6b4a2e' : '#3e3a36');
    put('hBody', L(0, bob * 0.5, 0), flash ? white : hc); put('hNeck', L(0, bob * 0.5, 0), hc); put('hHead', L(0, bob * 0.5, 0), hc); put('hTail', L(0, 0, 0));
    for (const [x, z, p] of [[9, 3, 0], [9, -3, Math.PI], [-9, 3, Math.PI], [-9, -3, 0]]) put('hLeg', L(x, 12, z, moving ? Math.sin(hk + p) * 0.55 : 0), hc);
    ry = 12;
  }
  if (!fall) {
    const rr = (r, c) => { local.compose(tmpV.set(u.x, 0.6, u.y), tmpQ.identity(), tmpS.set(r, 1, r)); put('uring', local, c); };
    if (u.hero) rr(22, col(myHero ? '#e2ad3b' : '#120806'));
    else if (u.following) rr(knight ? 17 : 10, col(F.clothL));
    if (u.rage > 0) rr(knight ? 19 : 14, col('#e2ad3b'));
  }
  const y0 = ry + bob;
  if (!knight) {
    put('legL', L(0, 13 + bob, 2, ph * 0.6));
    put('legR', L(0, 13 + bob, -2, -ph * 0.6));
  }
  put('skirt', L(0, y0, 0), cloth); put('torso', L(0, y0, 0), ironC); put('belt', L(0, y0, 0), trim);
  put('sash', L(0, y0, 0), cloth);
  put('pauld', L(0, y0, 4.6), ironC); put('pauld', L(0, y0, -4.6), ironC);
  put('head', L(0, y0, 0));
  const h = F.helm;
  if (h === 'round' || h === 'turban') put('hRound', L(0, y0, 0, 0, 0, 1, h === 'turban' ? 1.2 : 1, 1), h === 'turban' ? col('#efe6cc') : ironC);
  else if (h === 'fur') put('hFur', L(0, y0, 0), col('#6b4a2a'));
  else if (h === 'tricorne') put('hWide', L(0, y0, 0), col('#1c1a18'));
  else put('hCone', L(0, y0, 0), ironC);
  if (h === 'viking') { put('horn', L(0, y0 + 32, 3.6, 0, -0.7), col('#e9dcbc')); put('horn', L(0, y0 + 32, -3.6, 0, 0.7), col('#e9dcbc')); }
  if (h === 'plume' || h === 'crest' || h === 'feathers' || h === 'tassel' || u.hero) put('plume', L(0, y0, 0, 0, 0, 1, u.hero ? 1.6 : 1, 1), u.hero ? col(myHero ? '#d4302a' : '#151210') : trim);
  const bearer = u.type === 'sword' && !u.hero && u.id % 7 === 0;
  if (u.type === 'sword' && !bearer) put('shield', L(2, y0 + 19, -6.2, 0, 0), cloth);
  // weapon from right hand (z = +6)
  const hx = 3, hy = y0 + 19, hz = 6;
  if (bearer) {
    put('pole', L(hx, hy - 6, hz)); put('pole', L(hx, hy + 22, hz));
    put('banner', L(hx, hy + 48, hz, 0, 0, 1, 1, 1), cloth);
  } else if (u.type === 'spear' || knight) {
    const th = sw <= 0 ? 0 : sw < 0.42 ? -7 * ease(seg(sw, 0, 0.42)) : sw < 0.56 ? -7 + 22 * seg(sw, 0.42, 0.56) : 15 * (1 - ease(seg(sw, 0.56, 1)));
    put('spear', L(hx + th, hy, hz, -0.08)); put('tip', L(hx + th, hy, hz, -0.08));
  } else if (u.type === 'archer') {
    put('bow', L(hx + 4, hy + 2, hz - 2));
  } else {
    let a;
    if (u.hero) a = u.swing > 0 ? (u.spin ? -1.0 + ease(sw) * Math.PI * 2 : (u.swingDir || 1) * (1.4 - ease(sw) * 2.8)) : -1.0;
    else a = sw <= 0 ? -1.0 : sw < 0.4 ? -1.0 - 1.4 * ease(seg(sw, 0, 0.4)) : sw < 0.58 ? -2.4 + 3.4 * seg(sw, 0.4, 0.58) : 1.0 - 2.0 * ease(seg(sw, 0.58, 1));
    // side swing for hero, overhead chop for soldiers
    if (u.hero) { q2.setFromAxisAngle(UP, -a * 0.9); q2.multiply(q3.setFromAxisAngle(AZ, 0.35)); local.compose(tmpV.set(hx, hy, hz * 0.6), q2, tmpS.set(u.hero ? 1.35 : 1, 1, 1)); tmpM.multiplyMatrices(base, local); }
    else L(hx, hy, hz, -a + 0.4);
    const mm = tmpM.clone(); put('sword', mm); put('hilt', mm, trim);
  }
  if (u.hero || knight) {
    const wv = Math.sin(G.t * 6 + u.id) * 0.15 + (moving ? 0.5 : 0.1);
    q2.setFromAxisAngle(UP, Math.PI / 2); q2.multiply(q3.setFromAxisAngle(AX, -wv));
    local.compose(tmpV.set(-4.2, y0 + 26, 0), q2, tmpS.set(10, 18, 1)); put('cape', tmpM.multiplyMatrices(base, local), cloth);
  }
  if (u.hero) { put('pole', L(-4, y0 + 18, -3)); put('banner', L(-4.5, y0 + 50, -3, 0, 0, 1, 1, 1), cloth); }
}

/* ---------------- frame ---------------- */
function frame(cx, cy, zoom, VW, VH, DPR) {
  if (!renderer) return;
  if (G !== lastG || G.structs !== lastS) { lastG = G; lastS = G.structs; clearStatics(); }
  if (!statics) buildStatics();
  const w = Math.round(VW * DPR), h = Math.round(VH * DPR);
  if (MOBILE && DPR > 1.5) DPR = 1.5;
  const w2 = Math.round(VW * DPR), h2 = Math.round(VH * DPR);
  if (renderer.domElement.width !== w2 || renderer.domElement.height !== h2) { renderer.setPixelRatio(DPR); renderer.setSize(VW, VH, false); }
  const hw = VW / 2 / zoom, hh = VH / 2 / zoom;
  cam.left = -hw; cam.right = hw; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
  const D = 2000;
  cam.position.set(cx, D * S, cy + D * C); cam.lookAt(cx, 0, cy);
  // 그림자 영역을 화면에 맞춤
  const sr = Math.max(hw, hh / S) * 1.15;
  sun.position.set(cx - 700, 1100, cy - 500); sun.target.position.set(cx, 0, cy);
  const sc = sun.shadow.camera; sc.left = -sr; sc.right = sr; sc.top = sr; sc.bottom = -sr; sc.near = 10; sc.far = 3500; sc.updateProjectionMatrix();
  // units
  cnt = {};
  const x0 = cx - hw - 80, x1 = cx + hw + 80, y0 = cy - hh / S - 140, y1 = cy + hh / S + 60;
  for (const u of G.units) if (u.alive && u.x > x0 && u.x < x1 && u.y > y0 && u.y < y1) drawUnit3D(u);
  for (const d of G.dying) {
    if (d.u.x < x0 || d.u.x > x1 || d.u.y < y0 || d.u.y > y1) continue;
    const p = Math.min(1, d.t / 0.32), fall = (1 - Math.pow(1 - p, 3)) * (Math.PI / 2) * 0.92 * d.dir;
    drawUnit3D(Object.assign({}, d.u, { swing: 0, vx: 0, vy: 0, hitFlash: 0, inv: 0, hurtT: 0 }), fall || 0.001, Math.max(0, (d.t - 0.8) / 0.8));
  }
  for (const k in P) { const m = P[k]; m.count = cnt[k] || 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  updateStructs(G.t);
  renderer.render(scene, cam);
}
function groundChanged(canvas) {
  if (!groundTex) return;
  groundTex.image = canvas; groundTex.needsUpdate = true;
}

window.R3D = { init, frame, groundChanged, S, C, PITCH, ready, MOBILE, get scene() { return scene; } };
window.dispatchEvent(new Event('r3d-ready'));
