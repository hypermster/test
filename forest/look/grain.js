// 결: 노이즈를 셈으로 만들어 여덟 가지 겉면을 그린다. 한 장에 노멀(R,G) + 거칠기(B) + 높낮이와 틈새 그늘(A)을 같이 담는다.
import * as THREE from '../vendor/three.module.min.js';
const N = 128, KINDS = 8, TAU = 6.28318530718, { floor, sin, cos, abs, min, max, sqrt } = Math;
const P = new Uint8Array(512); { let s = 7; const p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { s = s * 16807 % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const at = (x, y, w, h, k) => P[P[(x % w + w) % w + k & 255] + (y % h + h) % h & 255] / 255, S = t => t * t * (3 - 2 * t), step = (a, b, x) => S(min(1, max(0, (x - a) / (b - a))));
// 이어 붙여도 금이 안 가는 노이즈: 칸 수(w, h)만큼 가면 처음으로 돌아온다
function noise(u, v, w, h = w, k = 0) { u *= w; v *= h; const x = floor(u), y = floor(v), a = S(u - x), b = S(v - y), t = at(x, y, w, h, k), r = at(x + 1, y, w, h, k), c = at(x, y + 1, w, h, k), d = at(x + 1, y + 1, w, h, k); return t + (r - t) * a + (c - t) * b + (t - r - c + d) * a * b; }
function fbm(u, v, w, h = w, o = 4, k = 0) { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * noise(u, v, w << i, h << i, k + i * 31); t += a; a *= .5; } return s / t; }
function cell(u, v, w, k = 0) { u *= w; v *= w; const x = floor(u), y = floor(v); let a = 9, b = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const dx = x + i + at(x + i, y + j, w, w, k) - u, dy = y + j + at(x + i, y + j, w, w, k + 91) - v, d = sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b]; }
// [높이, 거칠기, 얼마나 울퉁불퉁한가]
const KIND = [
  /* 0 말랑한 점토 */ (u, v) => { const n = fbm(u, v, 4, 4, 3), f = noise(u, v, 24, 24, 9), d = step(.5, .08, cell(u, v, 5, 3)[0]) * .16; return [n * .8 + f * .1 - d, .46 + n * .22, 2.2]; },
  /* 1 나뭇결 */ (u, v) => { const w = fbm(u, v, 4, 1, 3, 5) * 2.4, r = abs(sin((u * 7 + w) * TAU / 2)), s = fbm(u, v, 32, 2, 2, 17); return [r * .5 + s * .6, .74 - r * .26 + s * .12, 2.6]; },
  /* 2 돌 */ (u, v) => { const n = fbm(u, v, 6, 6, 4, 2), c = cell(u, v, 9, 6), p = step(.26, .05, c[0]); return [n * 1.1 - p * .3 + step(0, .12, c[1] - c[0]) * .12, .72 + n * .25, 3.2]; },
  /* 3 옷감 */ (u, v) => { const a = sin(u * 20 * TAU), b = sin(v * 20 * TAU), o = sin(u * 10 * TAU) * sin(v * 10 * TAU); return [.5 + (o > 0 ? abs(a) : abs(b)) * .32 + noise(u, v, 8) * .2, .86, 1.5]; },
  /* 4 잎 */ (u, v) => { const c = cell(u, v, 8, 12), n = fbm(u, v, 10, 10, 2, 4); return [(1 - c[0]) * .75 + n * .3, .42 + c[0] * .4, 2.6]; },
  /* 5 흙과 잔디 */ (u, v) => { const n = fbm(u, v, 8, 8, 4, 8), c = cell(u, v, 22, 14), g = step(.42, .16, c[0]) * (at(floor(u * 22), floor(v * 22), 22, 22, 40) > .55 ? 1 : .2); return [n * .75 + g * .28, .97 - g * .2, 2.8]; },
  /* 6 눈과 크림 */ (u, v) => { const n = fbm(u, v, 5, 5, 3, 11), f = fbm(u, v, 40, 40, 1, 21); return [n * .8 + f * .22, .5 + f * .35, 2]; },
  /* 7 반들반들 */ (u, v) => { const n = fbm(u, v, 5, 5, 2, 15); return [n * .3, .2 + n * .14, 1.2]; },
];
export function makeGrain() {
  const D = new Uint8Array(N * N * 4 * KINDS), H = new Float32Array(N * N), R = new Float32Array(N * N), rough = [];
  KIND.forEach((f, k) => {
    let lo = 9, hi = -9, amp = 1; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [h, r, a] = f(x / N, y / N), i = y * N + x; H[i] = h; R[i] = r; amp = a; lo = min(lo, h); hi = max(hi, h); }
    let mid = 0; for (const h of H) mid += h; mid /= N * N; const span = max(hi - mid, mid - lo) || 1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, o = (k * N * N + i) * 4, e = 1, dx = (H[y * N + (x + e) % N] - H[y * N + (x - e + N) % N]) * amp * 3, dy = (H[(y + e) % N * N + x] - H[(y - e + N) % N * N + x]) * amp * 3, l = 1 / sqrt(1 + dx * dx + dy * dy); D[o] = (-dx * l * .5 + .5) * 255; D[o + 1] = (-dy * l * .5 + .5) * 255; D[o + 2] = min(1, R[i]) * 255; D[o + 3] = ((H[i] - mid) / span * .5 + .5) * 255; }
    let r = 0; for (const v of R) r += min(1, v); rough.push(r / (N * N));        /* 결을 짚지 않는 가벼운 단계에서 쓰는 평균 거칠기 */
  });
  const t = new THREE.DataArrayTexture(D, N, N, KINDS); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; t.userData.rough = rough; return t;
}
