// 나무나 집 뒤로 가도 주인공이 보이게: 가리는 잎과 벽에서 주인공 둘레만 스르르 비쳐 보인다
import * as THREE from '../vendor/three.module.min.js';
import { MAT } from '../models.js';
const { min, max, abs } = Math, WIDE = 2.4;
export function makeSee(c) {
  const V = new THREE.Vector3(); let list = [], look = 0, turn = 0, k = 0, here = null;
  /* 벽이 되는 덩어리만 고른다. 물건이 새로 놓이기도 하니 가끔 다시 고른다 */
  function gather() {
    const was = new Set(list); list = []; here = c.world();
    here.traverse(o => {
      if (!o.isMesh || o.material !== MAT.soft && o.material !== MAT.peek) return; if (o.isInstancedMesh && !o.count) return;
      const g = o.isInstancedMesh ? o : o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = o.userData.see ??= new THREE.Box3(); b.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
      if (b.max.y > 1.3) { list.push(o); was.delete(o); }
    });
    for (const o of was) if (o.material === MAT.peek) o.material = MAT.soft;
  }
  /* 눈에서 주인공까지 그은 선이 둘레를 넉넉히 잡은 상자를 지나는지 */
  function cross(b, p, q) {
    let lo = 0, hi = 1; for (const a of ['x', 'y', 'z']) { const m = b.min[a] - WIDE, n = b.max[a] + WIDE, d = q[a] - p[a]; if (abs(d) < 1e-5) { if (p[a] < m || p[a] > n) return false; continue; } const s = (m - p[a]) / d, t = (n - p[a]) / d; lo = max(lo, min(s, t)); hi = min(hi, max(s, t)); if (lo > hi) return false; } return true;
  }
  return {
    get k() { return k; },
    step(dt, on) {
      k += ((on ? 1 : 0) - k) * min(1, dt * 6); if (k < .01 && !on) k = 0; if (!on && !k) { if (here) this.all(0); return; }
      if ((look -= dt) < 0 || here !== c.world()) { look = 1.7; gather(); } if ((turn -= dt) > 0) return; turn = .07;
      V.set(c.hero.x, 1.1 + (c.hero.y || 0), c.hero.z); const p = c.cam.position; for (const o of list) o.material = cross(o.userData.see, p, V) ? MAT.peek : MAT.soft;
    },
    /* 미리 준비할 때: 모두 바꾸어 한 번 그려 둔다 */
    all(v) { if (v) gather(); for (const o of list) o.material = v ? MAT.peek : MAT.soft; if (!v) { list = []; here = null; look = 0; } },
  };
}
