// 주인공의 얼굴: 어느 쪽에서 봐도 모양이 바뀌지 않는 입체 하나. 앞모습과 옆모습 그림의 윤곽을 높이마다 이어서 만들고, 눈·코·입은 또렷한 그림 한 장(skins/face.webp)으로 입힌다.
/* 높이마다 [y, 옆너비, 앞, 뒤]: 앞모습·옆모습 그림에서 잰 윤곽 */
const PROF = [[.846, 0, .03, .03], [.851, .088, .118, -.055], [.866, .158, .184, -.09], [.89, .213, .23, -.125], [.92, .256, .264, -.165], [.95, .285, .283, -.2], [.98, .305, .294, -.221], [1.01, .316, .299, -.232], [1.04, .321, .3, -.239], [1.07, .323, .299, -.243], [1.1, .3225, .297, -.246], [1.13, .322, .295, -.247], [1.16, .32, .293, -.247], [1.19, .316, .2915, -.245], [1.22, .31, .29, -.24], [1.25, .3, .286, -.231], [1.28, .284, .277, -.217], [1.31, .26, .258, -.196], [1.34, .224, .226, -.165], [1.365, .178, .183, -.125], [1.385, .12, .126, -.075], [1.396, .055, .065, -.02], [1.398, 0, .02, .02]];
const RAD = Math.PI / 180, clamp = v => Math.max(0, Math.min(1, v));
export const SPAN = 110, TOP = .735, ROW = 640 / 832, NOSE = [1.043, .043, .021], EAR = [1.092, .084, .062];      // 그림이 덮는 옆 각도, 위쪽 끝, 얼굴 그림이 차지하는 몫, 코 [높이, 크기, 나온 정도], 귀 [높이, 위아래, 앞뒤]
/* 매끈하게 이은 값 (단조 3차) */
const slope = PROF.map((_, i, a) => [1, 2, 3].map(k => { const d = (p, q) => (a[q][k] - a[p][k]) / (a[q][0] - a[p][0]); if (!i) return d(0, 1); if (i === a.length - 1) return d(i - 1, i); const u = d(i - 1, i), v = d(i, i + 1); return u * v <= 0 ? 0 : 2 * u * v / (u + v); }));
export function ring(y) { let i = 0; while (i < PROF.length - 2 && PROF[i + 1][0] < y) i++; const A = PROF[i], B = PROF[i + 1], h = B[0] - A[0], t = clamp((y - A[0]) / h), t2 = t * t, t3 = t2 * t; return [1, 2, 3].map((k, j) => A[k] * (2 * t3 - 3 * t2 + 1) + B[k] * (3 * t2 - 2 * t3) + h * (slope[i][j] * (t3 - 2 * t2 + t) + slope[i + 1][j] * (t3 - t2))); }
/* 앞 윤곽선을 따라 잰 길이로 줄을 나눈다: 턱 밑과 정수리에서도 촘촘하게 */
const PATH = (() => { const L = [[0, PROF[0][0]]]; let p = null, s = 0; for (let k = 0; k <= 600; k++) { const y = PROF[0][0] + (PROF.at(-1)[0] - PROF[0][0]) * (.5 - .5 * Math.cos(Math.PI * k / 600)), [w, f] = ring(y), q = [y, (w + f) / 2]; if (p) { s += Math.hypot(q[0] - p[0], q[1] - p[1]); L.push([s, y]); } p = q; } return L.map(([a, y]) => [a / s, y]); })();
export const yAt = t => { let i = 0; while (i < PATH.length - 2 && PATH[i + 1][0] < t) i++; const [a, y] = PATH[i], [b, z] = PATH[i + 1]; return y + (z - y) * clamp((t - a) / (b - a)); };
/* 얼굴 겉면의 한 점: t = 턱 밑(0)에서 정수리(1), a = 앞(0)에서 옆(±90)을 지나 뒤(±180) */
export function skin(t, a) {
  const y = yAt(t), [w, f, b] = ring(y), s = Math.sin(a * RAD), c = Math.cos(a * RAD), z0 = Math.min(-.012, (f + b) / 2), k = .45 * clamp((y - .84) / .12) * clamp((1.4 - y) / .1), z = c > 0 ? z0 + (f - z0) * c * (1 - k * s * s) : z0 + (z0 - b) * c, x = w * s;
  const d = Math.hypot(x, (y - NOSE[0]) * 1.08) / NOSE[1], n = c > 0 && d < 2.2 ? NOSE[2] * Math.exp(-d * d * 1.25) : 0; return [x, y, z + n];
}
/* 귀: 앞쪽이 머리에 붙고 뒤로 벌어진 둥근 접시 */
export function ear(r, a, back) {
  const u = Math.cos(a * RAD) * r, v = Math.sin(a * RAD) * r, z = u * EAR[2] * (1 + .12 * v), h = back ? -.024 * (1 - r * r) : r > .72 ? .012 * (1 - ((r - .72) / .28) ** 2) : .012 - .016 * (1 - (r / .72) ** 2); const T = 33 * RAD;      // z = 앞쪽이 +
  return [.343 - z * Math.sin(T) + h * Math.cos(T), EAR[0] + v * EAR[1] + .012 * u, -.07 + z * Math.cos(T) + h * Math.sin(T)];
}
export function shape() {
  const P = [], UV = [], I = [], NA = 64, NT = 44, at = (p, u, v) => { P.push(...p); UV.push(u, v); return P.length / 3 - 1; };
  for (let j = 0; j <= NT; j++) for (let i = 0; i <= NA; i++) { const a = -180 + 360 * i / NA, q = a / 180, A = 180 * (Math.abs(q) < 1 ? q * (.72 + .28 * q * q) : q), t = j / NT; at(skin(t, A), .5 + Math.max(-1, Math.min(1, A / SPAN)) / 2, Math.min(1, t / TOP) * ROW); }
  for (let j = 0; j < NT; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; I.push(a, b, d, a, d, c); }
  /* 관자놀이 뒤의 머리카락 속: 얼굴과 머리카락 사이로 하늘이 비치지 않게 */
  for (const s of [1, -1]) { const n0 = P.length / 3, N = 8, M = 7; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = 74 + 86 * i / N, low = a < 80 ? 1.227 : a < 92 ? 1.215 - (a - 80) * .00375 : a < 99 ? 1.17 - (a - 92) * .0057 : Math.max(1.1, 1.13 - (a - 99) * .004), y = low + (1.335 - low) * j / M, [w, f, b] = ring(y), k = 1 + .075 * Math.min(1, j / 2.5) * Math.min(1, i / 3); at([w * k * Math.sin(a * RAD) * s, y, a < 90 ? f * .2 * Math.cos(a * RAD) : -b * k * Math.cos(a * RAD)], .01, ROW - .012); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = n0 + j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; if (s > 0) I.push(a, b, d, a, d, c); else I.push(a, d, b, a, c, d); } } const bald = I.length;
  for (const s of [1, -1]) for (const back of [0, 1]) { const n0 = P.length / 3, R = [0, .3, .5, .66, .8, .92, 1], N = 24; for (const r of R) for (let i = 0; i <= N; i++) { const a = i / N * 360, p = ear(r, a, back); at([p[0] * s, p[1], p[2]], (.5 + Math.cos(a * RAD) * r * .47) * 150 / 1024, ROW + (.5 + Math.sin(a * RAD) * r * .47) * 190 / 832); } for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const a = n0 + j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; if ((s > 0) !== !!back) I.push(a, b, d, a, d, c); else I.push(a, d, b, a, c, d); } }
  const n = P.length / 3, B = new Float32Array(n); for (let i = 0; i < n; i++) B[i] = UV[i * 2 + 1] > ROW ? 0 : P[i * 3 + 1] > 1.255 || Math.abs(UV[i * 2] - .5) * 2 * SPAN > 58 ? 1 : 0;      // 머리카락 밑: 머리색을 바꾸면 같이 바뀌는 곳
  return { P: new Float32Array(P), UV: new Float32Array(UV), I: new Uint16Array(I), B, bald };      // bald = 귀 앞까지의 삼각형 (머리카락이나 두건이 귀를 덮은 차림)
}

/* 얼굴 재질: 그림 색 그대로에, 가장자리만 살짝 어두워져 둥글게 보인다. 눈은 눈꺼풀이 내려와 감긴다 */
const EYE_ = [[384, 424], [640, 424]].map(([x, y]) => `vec2( ${(x / 1024).toFixed(5)}, ${(y / 832).toFixed(5)} )`);
export const VERT = 'attribute vec2 uv2_; attribute float brown; uniform vec3 uSize, uPut, uOff; uniform vec4 uLug[ 2 ]; varying vec2 vF; varying float vBrown, vEdge;\n';
export const LIDS = `
  uniform float uLid; varying vec2 vF; varying float vBrown, vEdge;
  vec3 lids( vec3 c ) { if ( uLid < .01 ) return c; for ( int k = 0; k < 2; k ++ ) { vec2 o = k == 0 ? ${EYE_[0]} : ${EYE_[1]}, d = ( vF - o ) * vec2( 1024. / 66., 832. / 80. ); if ( dot( d, d ) > 1. ) continue;
    float x = ( vF.x - o.x ) * 1024. / 56., b = sqrt( max( 0., 1. - x * x ) ), shut = -.42 + .34 * x * x, up = mix( b * 1.02, shut, uLid ), low = mix( -b, shut, smoothstep( .55, 1., uLid ) ), y = ( vF.y - o.y ) * 832. / 72., e = .035;
    vec3 lid = texture2D( map, vec2( vF.x, o.y + 87. / 832. ) ).rgb * mix( .93, 1., smoothstep( 0., 1.1, y - up ) ), under = texture2D( map, vec2( vF.x, o.y - 78. / 832. ) ).rgb; float in_ = 1. - smoothstep( .8, 1., dot( d, d ) );
    c = mix( c, lid, smoothstep( up - e, up + e, y ) * max( in_, step( .0, y ) * ( 1. - smoothstep( .9, 1., dot( d, d ) ) ) ) ); c = mix( c, under, ( 1. - smoothstep( low - e, low + e, y ) ) * in_ * step( .55, uLid ) );
    c = mix( c, vec3( .045, .02, .014 ), ( 1. - smoothstep( .045, .085, abs( y - up ) ) ) * ( 1. - smoothstep( .93, 1.02, abs( x ) ) ) * smoothstep( .02, .2, uLid ) ); } return c; }
`;
