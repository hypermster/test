// 「돌잔치」의 규칙: 돌상 놓기 수수께끼(답은 언제나 하나), 돌잡이 물건 놓기, 아기가 흔들이를 따라가는 법
const { min, max, abs, hypot, atan2, sin, cos, PI, random, floor } = Math;
export const DISH = ['baek', 'muji', 'susu', 'berry', 'melon', 'gyul', 'song'];
/* 꿈 열둘: [꿈, 아기의 말, 모자] */
export const DREAM = {
  paint: ['화가', '마을을 알록달록 그릴래요!', 'beret'], sing: ['가수', '내 노래 들어 볼래요?', 'h_sing'], cook: ['요리사', '맛있는 걸 많이 만들래요!', 'chef'],
  doc: ['의사', '아픈 친구를 낫게 해 줄래요!', 'h_doc'], space: ['우주 비행사', '별까지 슝 날아갈래요!', 'h_space'], ball: ['운동선수', '누구보다 빨리 달릴래요!', 'h_cap'],
  book: ['박사', '궁금한 건 다 알아낼래요!', 'h_grad'], garden: ['정원사', '온 마을에 꽃을 심을래요!', 'straw'], sail: ['선장', '넓은 바다로 떠날래요!', 'h_sail'],
  rescue: ['구조대원', '누구든 도와주러 갈래요!', 'h_resc'], fix: ['발명가', '뚝딱! 신기한 걸 만들래요!', 'h_fix'], thread: ['건강 대장', '오래오래 튼튼하게 지낼래요!', 'knit'],
};
export const SPOTS = [4, 5, 6], CLUES = [3, 4, 5], CALLERS = [1, 2, 3], levelOf = w => w < 1 ? 0 : w < 3 ? 1 : 2;
const mix = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = floor(random() * i--);[a[i], a[j]] = [a[j], a[i]]; } return a; };
const perms = L => L.length < 2 ? [L] : L.flatMap((v, i) => perms([...L.slice(0, i), ...L.slice(i + 1)]).map(p => [v, ...p]));

/* ---------- 돌상 놓기. 쪽지 = [종류, 물건, (다른 물건)] ---------- */
export const holds = ([k, a, b], T) => { const i = T.indexOf(a), j = T.indexOf(b), n = T.length; return k === 'first' ? i === 0 : k === 'last' ? i === n - 1 : k === 'mid' ? i * 2 === n - 1 : k === 'side' ? abs(i - j) === 1 : k === 'left' ? i < j : abs(i - j) > 1; };
export function puzzle(lv) {
  const n = SPOTS[lv], most = CLUES[lv];
  for (let go = 0; go < 400; go++) {
    const T = mix(DISH).slice(0, n), all = [], kinds = {}; let left = perms(T); all.push(['first', T[0]], ['last', T[n - 1]]); if (n % 2) all.push(['mid', T[(n - 1) / 2]]);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (i === j) continue; if (j === i + 1) all.push(random() < .5 ? ['side', T[i], T[j]] : ['side', T[j], T[i]]); if (i < j) all.push(['left', T[i], T[j]]); if (j > i + 1) all.push(['far', T[i], T[j]]); }
    const pool = mix(all), C = [], cap = { first: 1, last: 1, mid: 1, side: 2, left: 2, far: lv ? 1 : 0 };
    while (left.length > 1 && C.length < most) { let best = null, bn = left.length; const seen = {}; for (const q of pool) { if ((kinds[q[0]] || 0) >= cap[q[0]] || (seen[q[0]] = (seen[q[0]] || 0) + 1) > 3 || C.some(o => o[1] === q[1] && o[2] === q[2] || o[1] === q[2] && o[2] === q[1])) continue; const m = left.filter(p => holds(q, p)).length; if (m < bn) { bn = m; best = q; } } if (!best) break; C.push(best); kinds[best[0]] = (kinds[best[0]] || 0) + 1; left = left.filter(p => holds(best, p)); }
    /* 끝자리 쪽지가 셋이면 너무 쉽다 */
    if (left.length === 1 && C.length === most && Object.keys(kinds).length >= 2 && !(lv && kinds.first && kinds.last && kinds.mid)) return { T, C: mix(C) };
  }
  return { T: DISH.slice(0, n), C: DISH.slice(0, n - 1).map((a, i) => i ? ['side', DISH[i - 1], a] : ['first', a]) };
}

/* ---------- 돌잡이 ---------- */
export const MAT = { x: 2.55, z0: 3.35, z1: 7.55 }, GRAB = .5, NEAR = .5, FAR = 2.35, SNACK = 1.25;
/* 물건 여섯: 아직 못 본 꿈이 먼저. 앞줄 셋, 뒷줄 셋을 엇갈려 놓는다 */
export function toys(seen = {}) { const L = mix(Object.keys(DREAM)), S = [...L.filter(k => !seen[k]), ...L.filter(k => seen[k])].slice(0, 6), P = mix([[-1.95, 5.55], [0, 5.3], [1.95, 5.5], [-1.7, 7.05], [.1, 7.25], [1.8, 7.05]]); return S.map((k, i) => ({ k, x: P[i][0] + (random() - .5) * .3, z: P[i][1] + (random() - .5) * .2, off: 0 })); }
/* 하트를 다 모으면 보따리가 풀린다. 하트는 보따리에서 떨어진 자리에 */
export const HEARTS = [5, 6, 7];
export function hearts(L, n) { const H = []; for (let g = 0; g < 600 && H.length < n; g++) { const x = (random() * 2 - 1) * 2.2, z = 4.1 + random() * 3.2; if (L.every(q => hypot(q.x - x, q.z - z) > .85) && H.every(q => hypot(q.x - x, q.z - z) > (g < 400 ? 1.15 : .75))) H.push({ x, z, on: 1 }); } return H; }
export const CALLAT = [[2.95, 4.5], [-2.95, 6.2], [2.95, 6.5]];
export const newBaby = () => ({ x: 0, z: 3.7, a: 0, v: 0, sit: 0, lost: 0, mood: '', to: null });
/* 흔들이 L = {x,z}, 부르는 친구 C = [{x,z,on}]. 돌려주는 말: '', 'got'(흔들이를 잡음), 'lost'(못 봄), 'snack'(친구에게 감) */
export function crawl(b, L, C, dt) {
  let say = ''; if (b.sit > 0) { b.sit -= dt; b.v = 0; b.mood = 'sit'; return say; }
  const d = hypot(L.x - b.x, L.z - b.z), call = C.find(q => q.on && hypot(q.x - b.x, q.z - b.z) < SNACK + .6 && d > 1.15); let gx = L.x, gz = L.z, v = 0;
  if (call) { gx = call.x; gz = call.z; v = .8; b.mood = 'snack'; if (hypot(gx - b.x, gz - b.z) < .85) { b.sit = 1.9; b.lost = 0; call.on = 0; call.t = 7; return 'snack'; } }
  else if (d < NEAR) { b.sit = 1.1; b.lost = 0; b.mood = 'got'; return 'got'; }
  else if (d > FAR) { if (b.lost === 0) say = 'lost'; b.lost += dt; b.mood = 'lost'; v = 0; }
  else { b.lost = 0; b.mood = 'go'; v = .36 + .66 * min(1, max(0, (d - NEAR) / 1.05)); }
  b.v += (v - b.v) * min(1, dt * 5); if (v || b.v > .05) { const a = atan2(gx - b.x, gz - b.z); let e = atan2(sin(a - b.a), cos(a - b.a)); b.a += max(-4.6 * dt, min(4.6 * dt, e)); const s = b.v * max(0, cos(e)) * dt; b.x = max(-MAT.x, min(MAT.x, b.x + sin(b.a) * s)); b.z = max(MAT.z0, min(MAT.z1, b.z + cos(b.a) * s)); }
  return say;
}
/* 틀린 쪽지와 간식 먹으러 간 횟수로 별을 센다 */
export const starsOf = (miss, snack) => max(1, 3 - (miss > 1 ? 1 : 0) - (miss > 4 ? 1 : 0) - (snack > 2 ? 1 : 0));
