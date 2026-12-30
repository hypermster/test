// 등불지기 소녀를 불러와 뼈대에 입힌다
import * as T from '../forest/vendor/three.module.min.js';
import { toon, white } from './toon.js'; import { Face, LOOKS } from './face.js';
const A = { uint8: Uint8Array, int8: Int8Array, uint16: Uint16Array, uint32: Uint32Array, float32: Float32Array };
export async function loadHero(url, { face = 1024, cloth = null } = {}) {
  const shade = new Image(); shade.src = new URL('./bang.webp', import.meta.url).href; await shade.decode().catch(() => {});
  const b = await (await fetch(url)).arrayBuffer(), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), base = 4 + n, arr = ([o, l, t]) => new A[t](b.slice(base + o, base + o + l * A[t].BYTES_PER_ELEMENT));
  const bones = h.bones.map(([k, p, at]) => { const q = new T.Bone(); q.name = k; q.userData.at = new T.Vector3(...at); return q; }), B = {}; h.bones.forEach(([k, p, at], i) => { const q = bones[i]; B[k] = q; q.position.set(...at); if (p >= 0) { bones[p].add(q); q.position.sub(bones[p].userData.at); } q.userData.rest = q.position.clone(); });
  const g = new T.Group(); g.add(bones[0]); g.updateMatrixWorld(true); const sk = new T.Skeleton(bones), F = new Face(face), ft = new T.CanvasTexture(F.cv); ft.colorSpace = T.SRGBColorSpace; ft.anisotropy = 4; ft.generateMipmaps = true; ft.minFilter = T.LinearMipmapLinearFilter; F.bang = shade.naturalWidth ? shade : null; F.draw(LOOKS.calm);
  const maps = { face: ft, cloth }, meshes = [], lines = [];
  for (const m of h.meshes) {
    const G = new T.BufferGeometry(), q = arr(m.pos), P = new Float32Array(q.length); for (let i = 0; i < q.length; i++) P[i] = m.lo[i % 3] + q[i] / 65535 * (m.hi[i % 3] - m.lo[i % 3]);
    const at = (k, d, s, nn, id) => G.setAttribute(k, id ? new T.Uint8BufferAttribute(d, s) : new T.BufferAttribute(d, s, nn)); at('position', P, 3); at('normal', arr(m.nrm), 3, true); at('uv', arr(m.uv), 2); const c = arr(m.col), C = new Float32Array(c.length); for (let i = 0; i < c.length; i++) C[i] = c[i] / 255 * 1.6; at('aCol', C, 3); at('aTan', arr(m.tan), 3, true); const l = arr(m.line), Ln = new Float32Array(l.length); for (let i = 0; i < l.length; i++) Ln[i] = l[i] / 255 * 1.5; at('aLine', Ln, 1); at('aSeed', new Float32Array(arr(m.seed)), 1); at('skinIndex', arr(m.si), 4, false, 1); at('skinWeight', arr(m.sw), 4, true); G.setIndex(new T.BufferAttribute(arr(m.idx), 1));
    const [a, b2] = toon(m.name, maps[m.name] || white, m.name === 'cloth' ? { SHEEN: '' } : {}); for (const [mt, list, o] of [[a, meshes, 1], [b2, lines, 2]]) { const s = new T.SkinnedMesh(G, mt); s.name = m.name + (o === 2 ? '-선' : ''); s.frustumCulled = false; s.renderOrder = o; s.bind(sk, new T.Matrix4()); g.add(s); list.push(s); if (o === 1) s.layers.enable(5); }
  }
  return { g, B, bones, F, ft, meshes, lines, setCloth(t) { for (const m of [...meshes, ...lines]) if (m.name.startsWith('cloth')) m.material.uniforms.map.value = t; }, look(s) { if (F.draw(s)) ft.needsUpdate = true; } };
}
