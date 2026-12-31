// 「새해 떡국 잔치」의 규칙: 떡 써는 장단, 그릇마다 담을 것, 그림 쪽지 수수께끼. 그림이나 소리는 모른다 (따로 시험할 수 있게)
const { random, floor, max } = Math, int = n => floor(random() * n), pick = a => a[int(a.length)], shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* 고명 여섯 가지와 솥에서 뜨는 것 */
export const TOPS = ['egg', 'gim', 'pa', 'rot', 'mush', 'dae'], POTS = ['rice', 'pink', 'green', 'mandu'], MOST = 7;
/* 단계: guests = 친구 수, tops = 나오는 고명 수, beat = 한 박(초), cuts = 써는 장단 (1 = 한 박), pot = 솥에 뜨는 것, chili = 매운 고추 수 */
export const LV = [
  { guests: 3, tops: 3, beat: .62, bars: [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]], pot: ['rice'], chili: 0 },
  { guests: 4, tops: 4, beat: .6, bars: [[1, 1, .5, .5, 1], [1, 1, .5, .5, 1], [1, .5, .5, 1, 1]], pot: ['rice', 'mandu'], chili: 0 },
  { guests: 5, tops: 6, beat: .56, bars: [[1, .5, .5, 1, 1], [.5, .5, 1, .5, .5, 1], [1, .5, .5, .5, .5, 1], [.5, .5, .5, .5, 1, 1]], pot: ['rice', 'pink', 'green', 'mandu'], chili: 2 },
];
/* 떡을 써는 자리들: 앞에서부터 잰 때(박) */
export const marksOf = lv => { const L = []; let t = 0; for (const b of LV[lv].bars) for (const d of b) L.push(t += d); return L; };
/* 이번 그릇에 솥에서 떠 담을 것: { rice: 3, mandu: 1 } */
export function potWish(lv, i) {
  if (!lv) return { rice: [3, 4, 5][i] ?? 4 }; if (lv === 1) return { rice: 2 + int(3), mandu: 1 + int(2) };
  const [a, b] = shuffle(['rice', 'pink', 'green']), o = { [a]: 1 + int(3), [b]: 1 + int(3) }; if (random() < .5) o.mandu = 1; return o;
}
/* ---------- 그림 쪽지 ----------
   { k: 'n', a, v } a 는 v 개 · { k: 'no', a } a 는 빼고 · { k: 'eq', a, b } a 와 b 는 같은 수 · { k: 'up', a, b } a 가 b 보다 하나 더 · { k: 'sum', v } 모두 v 개 · { k: 'as', a, who } a 는 앞 친구 그릇과 같은 수
   쪽지에 안 나온 고명은 올리지 않는다 */
export const total = o => TOPS.reduce((s, k) => s + (o[k] || 0), 0);
export function holds(q, o, past) { const n = k => o[k] || 0; return q.k === 'n' ? n(q.a) === q.v : q.k === 'no' ? !n(q.a) : q.k === 'eq' ? n(q.a) === n(q.b) && n(q.a) > 0 : q.k === 'up' ? n(q.a) === n(q.b) + 1 && n(q.b) > 0 : q.k === 'sum' ? total(o) === q.v : n(q.a) === (past[q.who]?.[q.a] || 0); }
export const named = C => new Set(C.flatMap(q => [q.a, q.b]).filter(Boolean));
/* 답을 모두 찾는다 */
export function solve(C, past, most = 3) { const K = [...named(C)], out = []; const go = (i, o) => { if (i === K.length) { if (total(o) <= MOST && C.every(q => holds(q, o, past))) out.push({ ...o }); return; } for (let v = 0; v <= most; v++) { o[K[i]] = v; go(i + 1, o); } delete o[K[i]]; }; go(0, {}); return out; }
/* 답이 딱 하나인 쪽지를 짓는다. past = { 친구: 그 그릇의 고명 } */
export function wish(lv, i, past = {}) {
  const T = TOPS.slice(0, LV[lv].tops), kin = Object.keys(past);
  if (!lv) { const [a, b, c] = shuffle(T), C = i === 0 ? [{ k: 'n', a, v: 2 }, { k: 'n', a: b, v: 1 }] : i === 1 ? [{ k: 'n', a, v: 1 + int(2) }, { k: 'n', a: b, v: 3 }, { k: 'no', a: c }] : [{ k: 'n', a, v: 2 }, { k: 'eq', a: b, b: a }]; return { C, A: solve(C, past)[0] }; }
  for (let t = 0; t < 4000; t++) {
    const S = shuffle(T).slice(0, lv === 1 ? 2 + int(2) : 3 + int(i > 1 ? 2 : 1)), A = {}; for (const k of S) A[k] = 1 + int(3); if (total(A) > MOST) continue;
    const P = [], sum = { k: 'sum', v: total(A) }; for (const a of S) for (const b of S) if (a !== b) { if (A[a] === A[b] && a < b) P.push({ k: 'eq', a, b }); if (A[a] === A[b] + 1) P.push({ k: 'up', a, b }); }
    for (const w of kin) for (const a of S) if ((past[w][a] || 0) === A[a]) P.push({ k: 'as', a, who: w }, { k: 'as', a, who: w });
    /* 그냥 몇 개인지 알려 주는 쪽지는 하나까지. 첫 그릇은 하나 꼭 알려 준다 */
    const N = shuffle(S).slice(0, 1).map(a => ({ k: 'n', a, v: A[a] })), rest = T.filter(k => !S.includes(k)), no = rest.length && random() < .4 ? [{ k: 'no', a: pick(rest) }] : [];
    const L = shuffle([...P, sum]).slice(0, S.length - (i ? int(2) : 1)), C = [...(i === 0 || random() < .55 ? N : []), ...L]; if (C.length < 2 || C.length + no.length > (lv === 1 ? 3 : 4)) continue; if (lv === 2 && i && kin.length && !C.some(q => q.k === 'as') && random() < .7) continue;
    if (S.some(k => !named(C).has(k))) continue; const R = solve(C, past); if (R.length !== 1) continue; /* 없어도 되는 쪽지는 넣지 않는다 */ if (C.some((q, j) => { const D = C.filter((_, m) => m !== j); return S.every(k => named(D).has(k)) && solve(D, past).length === 1; })) continue;
    return { C: [...C.sort((a, b) => ORDER.indexOf(a.k) - ORDER.indexOf(b.k)), ...no], A: R[0] };
  }
  const [a, b] = T; return { C: [{ k: 'n', a, v: 2 }, { k: 'up', a: b, b: a }], A: { [a]: 2, [b]: 3 } };
}
const ORDER = ['n', 'as', 'up', 'eq', 'sum', 'no'];
/* 틀린 쪽지들 (안 나온 고명을 올렸으면 -1 도) */
export const wrong = (C, o, past) => { const K = named(C), L = C.map((q, i) => holds(q, o, past) ? -9 : i).filter(i => i >= 0); if (TOPS.some(k => o[k] && !K.has(k))) L.push(-1); return L; };
export const starsOf = (lv, miss) => miss <= (lv ? 2 : 1) ? 3 : miss <= (lv ? 6 : 4) ? 2 : 1, need = lv => marksOf(lv).length, most = max;
