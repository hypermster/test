// 그림자 아끼기: 집과 나무처럼 가만히 있는 것의 그림자는 한 번만 그려 두고, 장면마다 그 위에 움직이는 것의 그림자만 더 그린다.
// 가만히 있는지는 물건마다 자리와 모양을 견주어 스스로 알아낸다. 하나라도 움직이거나 사라지면 그 장면에서 바로 다시 그리므로 보이는 그림자는 언제나 똑같다.
import * as THREE from '../vendor/three.module.min.js';

export function saveShadows(renderer, sun) {
  const SM = renderer.shadowMap, draw = SM.render, wipe = renderer.clear, gl = renderer.getContext(), notes = new WeakMap(), C = sun.shadow.camera;
  const REST = 24, still = [], alive = [], box = new Float64Array(11), at = new Float64Array(11);
  let keep = null, gen = 1, tick = 0, held = 0, last = -99, moved = false, off = false; const me = { on: true, still: 0, alive: 0, fresh: 0, draws: 0 };
  const kinds = [1, 2, 3].map(() => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));      // 꼴이 다른 물건이 한 재질을 번갈아 쓰면 매번 다시 계산하므로 따로 준다
  function changed(o, n) {
    const e = o.matrixWorld.elements, m = n.m, g = o.geometry, p = g.attributes.position, v = o.isInstancedMesh ? o.instanceMatrix.version : 0, c = o.isInstancedMesh ? o.count : 0; let d = n.g !== g || n.q !== o.material || n.v !== v || n.c !== c || n.p !== p.version;
    for (let i = 0; i < 16; i++) if (m[i] !== e[i]) { m[i] = e[i]; d = true; } if (d) { n.g = g; n.q = o.material; n.v = v; n.c = c; n.p = p.version; } return d;
  }
  function sort(o) {
    if (!o.visible) return; if (o.castShadow && (o.isMesh || o.isLine || o.isPoints) && o.material.visible !== false) {
      let n = notes.get(o); if (!n) { notes.set(o, n = { m: new Float64Array(16), t: tick, hard: 0, fix: 0, g: null, q: null, v: 0, c: 0, p: 0 }); const q = o.material; if (!o.customDepthMaterial && !(q.alphaTest > 0) && !q.displacementMap && !Array.isArray(q)) { if (o.isInstancedMesh) o.customDepthMaterial = o.instanceColor ? kinds[1] : kinds[0]; else if (o.isSkinnedMesh) o.customDepthMaterial = kinds[2]; } }
      if (o.isSkinnedMesh || o.morphTargetInfluences) alive.push(o); else { if (changed(o, n)) { n.t = tick; if (n.fix === gen) n.hard = Math.min(5, n.hard + 1); n.fix = 0; } const on = n.fix === gen; if (on) held++; (on || tick - n.t > REST << n.hard ? still : alive).push(o); }
    }
    const L = o.children; for (let i = 0, l = L.length; i < l; i++) sort(L[i]);
  }
  const cast = (L, v) => { for (let i = 0; i < L.length; i++) L[i].castShadow = v; };
  const fb = t => renderer.properties.get(t).__webglFramebuffer;
  function copy(from, to) { const S = renderer.state, w = from.width, h = from.height; S.bindFramebuffer(gl.READ_FRAMEBUFFER, null); S.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(from)); S.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb(to)); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); S.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(to)); }
  const pasted = () => copy(keep, sun.shadow.map), none = () => { };
  let count = 0;                       // 지금 받아 둔 그림에 들어 있는 물건 수
  SM.render = function (lights, scene, cam) {
    if (!SM.enabled || !SM.autoUpdate && !SM.needsUpdate || !lights.length) return draw.call(SM, lights, scene, cam);
    if (off || !me.on || lights.length !== 1 || lights[0] !== sun || SM.type === THREE.VSMShadowMap) { count = -1; return draw.call(SM, lights, scene, cam); }
    tick++; held = 0; still.length = alive.length = 0; sort(scene);
    const p = sun.matrixWorld.elements, q = sun.target.matrixWorld.elements, k = sun.shadow.mapSize; at[0] = p[12]; at[1] = p[13]; at[2] = p[14]; at[3] = q[12]; at[4] = q[13]; at[5] = q[14]; at[6] = C.left; at[7] = C.right; at[8] = C.top; at[9] = C.bottom; at[10] = k.x;
    let shift = false; for (let i = 0; i < 11; i++) if (box[i] !== at[i]) { box[i] = at[i]; shift = true; }
    const map = sun.shadow.map, first = !map || !keep || keep.width !== map.width || keep.height !== map.height, again = shift && moved; moved = shift; me.still = still.length; me.alive = alive.length;
    if (again || !map) { count = -1; return draw.call(SM, lights, scene, cam); }                              // 해가 장면마다 움직이는 곳에서는 늘 하던 대로
    if (first) { keep?.dispose(); keep = new THREE.WebGLRenderTarget(map.width, map.height, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); keep.texture.name = 'keep'; renderer.initRenderTarget(keep); count = -1; }
    const fresh = shift || held !== count || still.length !== held && tick - last > REST;
    if (!fresh) { let j = 0; for (let i = 0; i < still.length; i++) { const o = still[i]; if (notes.get(o).fix === gen) still[j++] = o; else alive.push(o); } still.length = j; }
    try {
      if (fresh) { me.fresh++; last = tick; gen++; for (const o of still) notes.get(o).fix = gen; count = still.length; cast(alive, false); draw.call(SM, lights, scene, cam); cast(alive, true); const to = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel(); copy(sun.shadow.map, keep); renderer.setRenderTarget(null); renderer.setRenderTarget(to, face, mip); }
      cast(still, false); renderer.clear = fresh ? none : pasted; const was = SM.needsUpdate; if (fresh) SM.needsUpdate = true; draw.call(SM, lights, scene, cam); if (fresh && !was) SM.needsUpdate = false;
    } finally { renderer.clear = wipe; cast(still, true); }
  };
  me.stop = () => { off = true; };
  return me;
}
// 같은 재질이라도 여러 개를 한 번에 그리는 것과 하나씩 그리는 것이 섞이면 재질을 매번 다시 계산한다. 같은 꼴끼리 이어서 그린다
const kind = o => o.isInstancedMesh ? o.instanceColor ? 2 : 1 : o.isSkinnedMesh ? 3 : 0;
export const byKind = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.material.id - b.material.id || kind(a.object) - kind(b.object) || a.z - b.z || a.id - b.id;
