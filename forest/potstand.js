// 마당의 「내 도자기 자리」: 내가 구운 그릇을 올려놓는다. 입이 열린 그릇에는 꽃이 꽂힌다. 누르면 다음 그릇으로 바뀐다
import * as THREE from './vendor/three.module.min.js';
import { MAT } from './models.js';
import { pots, good, potMesh, sizeOf, posy } from './pottery.js';
/* 한 번 만든 그릇은 마을을 다시 지어도 그대로 쓴다 */
const made = new Map(), TOP = .38, key = o => JSON.stringify(o);
const mesh = o => { const k = key(o); if (!made.has(k)) made.set(k, potMesh(o, 384, 40)); return made.get(k); };
/* 아무 데도 놓이지 않은 그릇은 치운다 */
function tidy(S) { const on = new Set(S.deco.filter(d => d.p).map(d => key(d.p))); for (const [k, m] of made) if (!on.has(k)) { m.removeFromParent(); m.userData.pot.dispose(); made.delete(k); } }
const open = o => o.p !== 6 && o.p !== 7 && o.r[15] >= 7;
export function potStand(m, d, S, i = 0) {
  const L = pots(S); if (!good(d.p)) { if (!L.length) return m; const on = S.deco.filter(q => q !== d && q.k === d.k && q.p).map(q => key(q.p)); const p = L.find(o => !on.includes(key(o))) || L[i % L.length]; if (d.ghost) m.userData.p = p; else d.p = p; }
  const o = d.p || m.userData.p, src = mesh(o), z = sizeOf(o), s = Math.min(.95, .8 / z.h, .95 / (z.l + z.r)); for (const q of [...m.children]) q.removeFromParent();
  /* 같은 그릇을 두 자리에 놓을 수도 있으니, 겉모습은 나눠 쓰고 놓는 것은 따로 */
  const g = new THREE.Group(), a = new THREE.Mesh(src.geometry, src.material); a.castShadow = a.receiveShadow = true; g.add(a); if (open(o)) { const f = new THREE.Mesh(posy(z.h * 100 + o.c | 0), MAT.soft), k = Math.max(.5, z.top * 1.5); f.scale.setScalar(k); f.position.y = z.h - .04; f.castShadow = true; g.add(f); } g.position.y = TOP; g.scale.setScalar(s); g.rotation.y = -.25; m.add(g); tidy(S); return m;
}
/* 다음 그릇으로 바꾸기. 바꿀 것이 없으면 거짓 */
export function nextPot(m, d, S) { const L = pots(S); if (!L.length || (L.length === 1 && d.p && key(d.p) === key(L[0]))) return false; const i = d.p ? L.findIndex(o => key(o) === key(d.p)) : -1; d.p = L[(i + 1) % L.length]; potStand(m, d, S); return true; }
