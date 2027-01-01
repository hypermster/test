// 그림자 아끼기: 집과 나무처럼 가만히 있는 것의 그림자는 한 번만 그려 두고, 장면마다 그 위에 움직이는 것의 그림자만 더 그린다.
// 가만히 있는지는 물건마다 자리와 모양을 견주어 스스로 알아낸다.
// 그려 둔 것을 새로 그려야 할 때(해가 비추는 자리를 몇 걸음 옮길 때, 멈춘 것이 생겼을 때, 그려 둔 것이 사라지거나 움직이기 시작했을 때)는 한 장면에 몰아서 그리지 않는다.
// 보이지 않는 그림판에 여러 장면에 걸쳐 조금씩 그린 다음 한 번에 바꿔 끼운다. 달리는 동안 몇 걸음마다 한 장면이 길어져 뚝 끊기던 까닭이 이것이었다.
import * as THREE from '../vendor/three.module.min.js';

export function saveShadows(renderer, sun) {
  const SM = renderer.shadowMap, draw = SM.render, wipe = renderer.clear, gl = renderer.getContext(), notes = new WeakMap(), C = sun.shadow.camera;
  const REST = 24, PART = 45000 /* 한 장면에 나눠 그리는 삼각형 수 */, still = [], alive = [], hid = [], box = new Float64Array(11), at = new Float64Array(11);
  const F = new THREE.Frustum(), PM = new THREE.Matrix4(), ball = new THREE.Sphere();
  let keep = null, gen = 1, tick = 0, held = 0, last = -99, moved = false, off = false, mute = false, count = 0 /* 지금 받아 둔 그림에 들어 있는 물건 수 (-1 = 받아 둔 것이 없다) */;
  const me = { on: true, still: 0, alive: 0, fresh: 0, swaps: 0, why: '' };
  const kinds = [1, 2, 3].map(() => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));      // 꼴이 다른 물건이 한 재질을 번갈아 쓰면 매번 다시 계산하므로 따로 준다
  /* 멀어져서 성긴 모양으로 바꾼 것(userData.kin = 본디 모양)과 주인공을 가려서 비쳐 보이는 재질로 바꾼 것(그림자는 똑같다)은 달라진 것으로 치지 않는다. 안 그러면 달리는 내내 그림자를 새로 그린다 */
  /* 뼈에 붙은 것(모자, 손에 든 것)은 몸과 같이 늘 움직이는 것으로 본다. 잠깐 가만히 있다고 그려 두면 움직일 때마다 새로 그려야 한다 */
  const boned = o => { for (o = o.parent; o; o = o.parent) if (o.isBone) return true; return false; };
  const kin = g => g.userData.kin || g, kinQ = q => q.userData?.kin || q;
  /* 뼈로 움직이는 것(친구들과 그 모자)은 그림자가 화면에 닿을 만할 때만 그린다. 마을 친구 열두 마리가 화면 밖에서도 장면마다 그림자를 그리고 있었다.
     그림자는 제 키의 두 배쯤까지 늘어지므로 둘레를 넉넉히 잡는다. 뼈로 휘는 것 가운데 테두리를 믿을 수 없다고 표시한 것(frustumCulled = false)은 늘 그린다 */
  function near(o) {
    if (o.isSkinnedMesh && !o.frustumCulled) return true; const g = o.geometry, b = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere);
    ball.center.copy(b.center).applyMatrix4(o.matrixWorld); ball.radius = b.radius * o.matrixWorld.getMaxScaleOnAxis() * 1.5 + 3; return F.intersectsSphere(ball);
  }
  function changed(o, n) {
    const e = o.matrixWorld.elements, m = n.m, g = kin(o.geometry), p = g.attributes.position, v = o.isInstancedMesh ? o.instanceMatrix.version : 0, c = o.isInstancedMesh ? o.count : 0; const q = kinQ(o.material); let d = n.g !== g || n.q !== q || n.v !== v || n.c !== c || n.p !== p.version;
    for (let i = 0; i < 16; i++) if (m[i] !== e[i]) { m[i] = e[i]; d = true; } if (d) { n.g = g; n.q = q; n.v = v; n.c = c; n.p = p.version; n.ok = 0; } return d;
  }
  function sort(o) {
    if (!o.visible) return; if (o.castShadow && (o.isMesh || o.isLine || o.isPoints) && o.material.visible !== false) {
      let n = notes.get(o); if (!n) { notes.set(o, n = { m: new Float64Array(16), t: tick, hard: 0, fix: 0, ok: 0, in: 0, here: 0, g: null, q: null, v: 0, c: 0, p: 0, live: o.isSkinnedMesh || !!o.morphTargetInfluences || boned(o) }); const q = o.material; if (!o.customDepthMaterial && !(q.alphaTest > 0) && !q.displacementMap && !Array.isArray(q)) { if (o.isInstancedMesh) o.customDepthMaterial = o.instanceColor ? kinds[1] : kinds[0]; else if (o.isSkinnedMesh) o.customDepthMaterial = kinds[2]; } }
      if (n.live) (near(o) ? alive : hid).push(o); else { if (changed(o, n)) { n.t = tick; if (n.fix === gen) n.hard = Math.min(5, n.hard + 1); n.fix = 0; } const on = n.fix === gen; if (on) held++; if (on || tick - n.t > REST << n.hard) { n.here = tick; still.push(o); } else alive.push(o); }
    }
    const L = o.children; for (let i = 0, l = L.length; i < l; i++) sort(L[i]);
  }
  const cast = (L, v) => { for (let i = 0; i < L.length; i++) L[i].castShadow = v; };
  const fb = t => renderer.properties.get(t).__webglFramebuffer;
  function copy(from, to) { const S = renderer.state, w = from.width, h = from.height; S.bindFramebuffer(gl.READ_FRAMEBUFFER, null); S.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(from)); S.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb(to)); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); S.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(to)); }
  const pasted = () => copy(keep, sun.shadow.map), none = () => { };
  const read = () => { const p = sun.matrixWorld.elements, q = sun.target.matrixWorld.elements, k = sun.shadow.mapSize; at[0] = p[12]; at[1] = p[13]; at[2] = p[14]; at[3] = q[12]; at[4] = q[13]; at[5] = q[14]; at[6] = C.left; at[7] = C.right; at[8] = C.top; at[9] = C.bottom; at[10] = k.x; };

  /* ---------- 여러 장면에 나눠 새로 그리기 ---------- */
  /* 보이지 않는 해: 다음에 쓸 그림자 지도를 제 그림판에 그린다. 진짜 해와 지금 쓰는 지도는 다 그릴 때까지 그대로 둔다 */
  const ghost = new THREE.DirectionalLight(), GC = ghost.shadow.camera, ONE = [ghost]; ghost.castShadow = true;
  let next = null, want = null, id = 0, idle = 0, aimed = -1, late = false;
  const tris = o => { const g = o.geometry, u = g.userData, n = u.three ? u.three[2][1] : u.core ? u.core + (g.index.count - u.core) / 2 : g.index ? g.index.count : g.attributes.position.count; return n / 3 * (o.isInstancedMesh ? o.count : 1); };
  function begin(p, t) {
    const L = still.slice(), parts = []; let all = 0; id++; late = false; for (const o of L) { notes.get(o).ok = id; all += tris(o); }
    const lim = Math.max(PART, all / 8); let cur = [], w = 0; for (const o of L) { const s = tris(o); if (w + s > lim && cur.length) { parts.push(cur); cur = []; w = 0; } cur.push(o); w += s; } parts.push(cur);
    const k = sun.shadow.mapSize, m = ghost.shadow.map; if (m && (m.width !== k.x || m.height !== k.y)) { m.dispose(); ghost.shadow.map = null; } ghost.shadow.mapSize.copy(k);
    GC.left = C.left; GC.right = C.right; GC.top = C.top; GC.bottom = C.bottom; GC.near = C.near; GC.far = C.far; GC.updateProjectionMatrix();
    ghost.position.copy(p); ghost.target.position.copy(t); ghost.updateMatrixWorld(); ghost.target.updateMatrixWorld(); next = { p: p.clone(), t: t.clone(), L, parts, i: 0, id };
  }
  /* 한 장면에 한 묶음: 이번 묶음의 물건만 그림자를 드리우게 해 놓고 그린다. 첫 묶음만 그림판을 지운다 */
  function part(scene, cam) {
    const P = next.parts[next.i], was = SM.needsUpdate; cast(alive, false); cast(still, false); for (let i = 0; i < P.length; i++) { const n = notes.get(P[i]); if (n.here === tick && n.ok === next.id) { P[i].castShadow = true; n.in = next.id; } }
    renderer.clear = next.i ? none : wipe; try { draw.call(SM, ONE, scene, cam); } finally { renderer.clear = wipe; SM.needsUpdate = was; cast(still, true); cast(alive, true); } next.i++;
  }
  /* 다 그렸다: 해를 옮기고 그림판을 바꿔 끼운다. 제 차례에 보이지 않아 못 그린 것은 그려 둔 것으로 치지 않는다 (움직이는 것으로 그리다가 다음에 담는다).
     그린 뒤에 움직이거나 사라진 것이 있으면 새 그림에 옛 그림자가 남았으니 곧바로 한 번 더 그린다 */
  function apply() {
    const N = next, old = keep; next = null; sun.position.copy(N.p); sun.target.position.copy(N.t); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); keep = ghost.shadow.map; ghost.shadow.map = old;
    gen++; count = 0; for (const o of N.L) { const n = notes.get(o); if (n.in !== N.id) continue; if (n.ok === N.id && n.here === tick) { n.fix = gen; count++; } else late = true; } held = 0; for (const o of still) if (notes.get(o).fix === gen) held++;
    last = tick; me.swaps++; read(); box.set(at); if (want && want.p.equals(N.p) && want.t.equals(N.t)) want = null;
  }

  SM.render = function (lights, scene, cam) {
    if (mute) { if (!sun.shadow.map && lights.length) blank(); return; }
    if (!SM.enabled || !SM.autoUpdate && !SM.needsUpdate || !lights.length) return draw.call(SM, lights, scene, cam);
    if (off || !me.on || lights.length !== 1 || lights[0] !== sun || SM.type === THREE.VSMShadowMap) { count = -1; next = null; return draw.call(SM, lights, scene, cam); }
    tick++; held = 0; still.length = alive.length = hid.length = 0; F.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); sort(scene); read();
    cast(hid, false); try { return paint(lights, scene, cam); } finally { cast(hid, true); }
  };
  function paint(lights, scene, cam) {
    let shift = false; for (let i = 0; i < 11; i++) if (box[i] !== at[i]) { box[i] = at[i]; shift = true; }
    const map = sun.shadow.map, first = !map || !keep || keep.width !== map.width || keep.height !== map.height, again = shift && moved; moved = shift; me.still = still.length; me.alive = alive.length;
    if (again || !map) { count = -1; next = null; return draw.call(SM, lights, scene, cam); }                 // 해가 장면마다 움직이는 곳에서는 늘 하던 대로
    if (first) { keep?.dispose(); keep = new THREE.WebGLRenderTarget(map.width, map.height, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); keep.texture.name = 'keep'; renderer.initRenderTarget(keep); count = -1; }
    const fresh = shift || count < 0;                           // 처음이거나 해가 갑자기 옮겨졌다: 이 장면에 통째로 그린다
    if (fresh) { next = null; late = false; }
    else {
      if (!next && (want || late || held !== count || still.length !== held && tick - last > REST)) { me.why = want ? 'move' : late ? 'late' : held !== count ? 'gone' : 'rest'; begin(want ? want.p : sun.position, want ? want.t : sun.target.position); }
      if (next) { part(scene, cam); if (next.i >= next.parts.length) apply(); }
      let j = 0; for (let i = 0; i < still.length; i++) { const o = still[i]; if (notes.get(o).fix === gen) still[j++] = o; else alive.push(o); } still.length = j;
    }
    try {
      if (fresh) { me.fresh++; me.why = 'jump'; last = tick; gen++; for (const o of still) notes.get(o).fix = gen; count = still.length; cast(alive, false); draw.call(SM, lights, scene, cam); cast(alive, true); const to = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel(); copy(sun.shadow.map, keep); renderer.setRenderTarget(null); renderer.setRenderTarget(to, face, mip); }
      cast(still, false); renderer.clear = fresh ? none : pasted; const was = SM.needsUpdate; if (fresh) SM.needsUpdate = true; draw.call(SM, lights, scene, cam); if (fresh && !was) SM.needsUpdate = false;
    } finally { renderer.clear = wipe; cast(still, true); }
  }
  /* 해가 비추는 자리를 옮겨 달라는 부탁 (p = 해, t = 해가 보는 곳). 참을 돌려주면 새 그림자 지도를 다 그렸을 때 여기서 옮긴다.
     거짓이면 부른 쪽이 바로 옮긴다: 받아 둔 그림이 없을 때, 멀리 건너뛸 때, 해의 방향이 바뀔 때, 그리지 않고 있을 때 */
  const d1 = new THREE.Vector3(), d2 = new THREE.Vector3();
  me.aim = (p, t) => {
    if (aimed === tick) idle++; else idle = 0; aimed = tick;
    let ok = !!p && !!keep && count >= 0 && !off && !mute && me.on && SM.enabled && SM.autoUpdate && idle < 3;
    if (ok) { d1.subVectors(p, t); d2.subVectors(sun.position, sun.target.position); ok = d1.distanceToSquared(d2) < 1e-6 && t.distanceToSquared(sun.target.position) < 144; }
    if (!ok) { want = null; return false; }
    if (p.equals(sun.position) && t.equals(sun.target.position)) { want = null; return true; }
    want ??= { p: new THREE.Vector3(), t: new THREE.Vector3() }; want.p.copy(p); want.t.copy(t); return true;
  };
  me.stop = () => { off = true; };
  /* 아주 느린 휴대폰: 그림자를 그리지 않는다. 켜고 끌 때 셰이더를 새로 만들지 않도록 해는 그대로 두고, 재질이 값(gQ.x)을 보고 그림자를 건너뛴다 */
  const white = new THREE.Color(1, 1, 1), was = new THREE.Color();
  const drop = () => { sun.shadow.map?.dispose(); sun.shadow.map = null; count = -1; next = want = null; };
  /* 그림자 없이 그릴 때 해의 그림판: 하얀(= 아무것도 가리지 않는) 한 칸. 값(gQ.x)을 보지 않는 재질이 있어도 그늘지지 않는다 */
  function blank() {
    const m = sun.shadow.map = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); m.texture.name = 'blank.shadow';
    const to = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel(), a = renderer.getClearAlpha(); renderer.getClearColor(was); renderer.setClearColor(white, 1); renderer.setRenderTarget(m); wipe.call(renderer); renderer.setClearColor(was, a); renderer.setRenderTarget(to, face, mip);
  }
  me.none = v => { v = !!v; if (v === mute) return; mute = v; drop(); if (v) { keep?.dispose(); keep = null; ghost.shadow.map?.dispose(); ghost.shadow.map = null; } };
  /* 그림판 한 변의 칸 수. 가벼운 단계는 작게: 장면마다 그려 둔 것을 통째로 옮겨 붙이는 일이 칸 수만큼 든다 */
  me.size = n => { const k = sun.shadow.mapSize; if (k.x === n && k.y === n) return; k.set(n, n); if (!mute) drop(); };
  return me;
}
// 같은 재질이라도 여러 개를 한 번에 그리는 것과 하나씩 그리는 것이 섞이면 재질을 매번 다시 계산한다. 같은 꼴끼리 이어서 그린다
const kind = o => o.isInstancedMesh ? o.instanceColor ? 2 : 1 : o.isSkinnedMesh ? 3 : 0;
export const byKind = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.material.id - b.material.id || kind(a.object) - kind(b.object) || a.z - b.z || a.id - b.id;
