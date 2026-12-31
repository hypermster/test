// 손으로 잡기: 잡을 곳만 알려 주면 어깨와 팔꿈치가 알아서 굽는다. 사람 팔처럼 팔꿈치는 바깥쪽 아래로 빠진다.
import * as THREE from '../vendor/three.module.min.js';
import { soles } from '../rig.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), v = V(), u = V(), f = V(), p = V(), r = V(), A = Q(), W = Q(), I = Q();
const UP = [.095, -.2, .01], LOW = [.16, -.24, -.03], L1 = .2217, L2 = .29;
/* side: 왼손 1, 오른손 -1. (x, y, z)는 화면 속 자리, bend는 팔꿈치가 빠지는 쪽 */
export function reach(m, side, x, y, z, bend = [.8, -1, -.35]) {
  const b = m.b, arm = b[side > 0 ? 'armL' : 'armR'], fore = b[side > 0 ? 'foreL' : 'foreR']; if (!arm || !fore) return; b.chest.updateWorldMatrix(true, false); b.chest.worldToLocal(v.set(x, y, z)).sub(arm.position); const d = Math.min(L1 + L2 - .012, Math.max(.13, v.length())); v.normalize();
  const c = Math.min(1, Math.max(-1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))); p.set(bend[0] * side, bend[1], bend[2]); p.addScaledVector(v, -p.dot(v)); if (p.lengthSq() < 1e-6) p.set(side, 0, 0); p.normalize(); u.copy(v).multiplyScalar(c).addScaledVector(p, Math.sqrt(1 - c * c)); f.copy(v).multiplyScalar(d).addScaledVector(u, -L1).normalize();
  A.setFromUnitVectors(r.set(UP[0] * side, UP[1], UP[2]).normalize(), u); r.set(LOW[0] * side, LOW[1], LOW[2]).normalize().applyQuaternion(A); W.setFromUnitVectors(r, f); arm.quaternion.copy(A); fore.quaternion.copy(I.copy(A).invert().multiply(W).multiply(A));
}
/* 서 있을 때는 발바닥 두께만큼 몸이 올라가 그려진다: 잡는 셈은 그 높이에서 한다 */
export function standing(m, f) { const p = m.g.position, y = p.y; soles(m); f(); p.y = y; }
/* 그려질 때의 진짜 손 자리 (팔은 조금 늦게 따라오므로 물건은 이 자리에 맞춘다) */
export const palm = (m, side, out) => (side > 0 ? m.b.foreL : m.b.foreR).localToWorld(out.set(LOW[0] * side, LOW[1], LOW[2]));
