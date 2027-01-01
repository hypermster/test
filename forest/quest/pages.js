// 요술 크레파스의 그림책: 쪽마다 땅의 모양과 물건, 그리고 푸는 법 하나(힌트로 보여 준다)
// land = 땅 덩어리들, wet = 젖은 종이라서 못 그리는 곳 [x, y, 반지름], star = [x, y, 둘레가 젖었는지], ink = 쓸 수 있는 길이 [뚝딱, 통통, 둥둥]
const up = (T, b = -16) => [[T[0][0], b], [T.at(-1)[0], b], ...[...T].reverse()];          // 윗선 → 땅 덩어리
const slab = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const W = 8.6, L = -14, E = W + 14;
export const ring = (x, y, r, n = 18) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(i / n * 6.2832 + 1.57) * r, y + Math.sin(i / n * 6.2832 + 1.57) * r]);
export const PAGES = {
  // 끊어진 길: 긴 줄을 그어 다리를 놓는다
  gap(r, lv) { const g = r.r(2.3, 2.9) + lv * .35, a = r.r(2.5, 3.1), b = a + g, m = a + g / 2; return { w: W, start: [-.5, 0], end: 0, land: [up([[L, 0], [a, 0], [a + .08, -2.3], [b - .08, -2.3], [b, 0], [E, 0]])], water: { x0: a, x1: b, y: -1.15 }, star: [m, lv ? 2.35 : 1.5, lv > 0], sol: [[0, [[a - .9, .3], [b + .9, .3]]]], say: '긴 줄을 그어 다리를 놓아 봐요!' }; },
  // 높은 언덕: 비탈이나 디딤돌
  step(r, lv) { const h = r.r(1.5, 1.85) + lv * .3, a = r.r(4.7, 5.2); return { w: W, start: [-.5, 0], end: h, land: [up([[L, 0], [a, 0], [a, h], [E, h]])], star: [a - 1.6, h + .75, lv > 0], sol: [[0, [[a - h * 1.75, .22], [a + .5, h + .42]]]], say: '비스듬한 줄을 그으면 올라갈 수 있어요!' }; },
  // 단추와 문: 통 속의 단추를 누를 것을 떨어뜨린다
  button(r, lv) { const a = r.r(3.7, 4.2), t = 1.75, x = a + 1.55, roof = lv > 0; const land = [up([[L, 0], [E, 0]]), [[a, t], [a + 3.1, t], [a + 3.1, t + 1.5], [x + .62, t + 1.5], [x + .5, t + .45], [x - .5, t + .45], [x - .62, t + 1.5], [a, t + 1.5]]]; if (roof) { land[1] = [[a, t], [a + 3.1, t], [a + 3.1, t + 3.1], [x - .3, t + 3.1], [x - .3, t + 2.7], [x + .62, t + 2.7], [x + .5, t + .45], [x - .5, t + .45], [x - .62, t + 1.2], [a, t + 1.62]]; }
    return { w: W, start: [-.5, 0], end: 0, land, wet: [[x, t + (roof ? 1.2 : .85), roof ? 1.08 : .95]], props: [{ k: 'button', x, y: t + .45 }, { k: 'gate', x: a + .4, y: 0, h: t }], star: [x, t + (roof ? 2.1 : 2.4), false], sol: [[0, roof ? ring(a + .12, t + 2.35, .3) : ring(x, t + 2.35, .3)]], say: '빨간 단추 위에 무언가 떨어뜨리면 문이 열려요!' }; },
  // 상자 탑: 비탈에서 공을 굴려 넘어뜨린다
  crates(r, lv) { const a = r.r(4.3, 4.7), n = 3, s = .82; return { w: W, start: [-.6, 2.1], end: -1.2, land: [up([[L, 2.1], [.1, 2.1], [3.1, 0], [a + .7, 0], [a + 2.6, -1.2], [E, -1.2]])], props: Array.from({ length: n }, (_, i) => ({ k: 'crate', id: i, x: a, y: s * (i + .5) + .01, w: s, h: s, c: i })), star: [a, s * 3 + .55, false], sol: [[0, ring(1.6, 2.35, .72)]], say: '언덕에서 커다란 공을 굴리면 상자가 와르르!' }; },
  // 비 오는 길: 못 두 개 위에 지붕을 얹는다
  rain(r, lv) { const a = r.r(2.6, 3), g = 2.5 + lv * .3, b = a + g; return { w: W, start: [-.5, 0], end: 0, land: [up([[L, 0], [E, 0]]), slab(a - .62, 1.78, a - .3, 2), slab(b + .3, 1.78, b + .62, 2)], props: [{ k: 'rain', x0: a, x1: b, y: 4.7 }], star: [(a + b) / 2, 2.75, false], sol: [[0, [[a - .75, 2.35], [b + .75, 2.35]]]], say: '못 위에 줄을 얹으면 지붕이 돼요!' }; },
  // 잠꾸러기 곰: 종을 울려 깨운다
  bell(r, lv) { const a = r.r(4.9, 5.3), x = r.r(2.6, 3.2), y = 2.7 + lv * .25; return { w: W, start: [-.5, 0], end: 0, land: [up([[L, 0], [E, 0]]), ...(lv ? [slab(x - .75, y + 1.05, x + .75, y + 1.27)] : [])], wet: [[x, y + .1, lv ? 1.15 : .95]], props: [{ k: 'bell', x, y }, { k: 'bear', x: a, y: 0 }], star: [a + .1, 2.9, false], sol: [[0, lv ? [[x - 1.95, .2], [x - 1.62, 3.4]] : ring(x, y + 1.6, .34)]], say: '종을 울리면 곰이 잠에서 깰 거예요!' }; },
  // 넓은 물: 배를 띄운다
  boat(r, lv) { const a = r.r(1.75, 2), b = a + 5; return { w: W, start: [-.5, 0], end: 0, land: [up([[L, 0], [a, 0], [a + .1, -2.2], [b - .1, -2.2], [b, 0], [E, 0]])], water: { x0: a, x1: b, y: -.32 }, ink: [4.4, 0, 0], star: [(a + b) / 2, .95, false], sol: [[0, [[a + .2, .1], [a + 2.3, .1]]]], say: '물에 뜨는 것을 그리면 배가 돼요!' }; },
  // 저울 승강기: 바구니를 무겁게 하면 발판이 올라간다
  lift(r, lv) { const h = 2.5 + lv * .25, x = 3.2, w = 1.7; return { w: W, start: [-.5, 0], end: h, land: [up([[L, 0], [x - w / 2 - .02, 0], [x - w / 2 - .02, -.7], [x + w / 2 + .02, -.7], [x + w / 2 + .02, h], [E, h]])], props: [{ k: 'lift', x, y: 0, w, h, bx: .9, by: 3.1, bw: 1.7, k2: .5, need: 1.9 + lv * .3 }], ink: [11, 0, 0], star: [6.4, h + 1.95, lv > 0], sol: [[0, ring(.9, 4.6, .72)], [0, ring(.9, 5.5, .5)]], say: '바구니에 무거운 것을 담으면 발판이 올라가요!' }; },
  // 높은 벽: 통통 크레파스로 방방이를 그린다
  hop(r, lv) { const h = 2.7 + lv * .12, a = r.r(4.8, 5.3); return { w: W, start: [-.5, 0], end: h, land: [up([[L, 0], [a, 0], [a, h], [E, h]])], ink: [2.4, 5, 0], star: [a - .5, h + .95, false], sol: [[1, [[a - 1.7, .25], [a - .2, .25]]]], say: '분홍 크레파스로 그리면 통통 튀어요!' }; },
  // 물 위의 작은 섬: 섬에 방방이를 놓거나 다리를 두 번 놓는다
  isle(r, lv) { const a = 1.7, b = a + r.r(1.7, 2) + lv * .1, d = b + 1.7, e = d + 1.15, h = 1; return { w: W, start: [-.5, 0], end: h, land: [up([[L, 0], [a, 0], [a + .06, -2.3], [b - .06, -2.3], [b, 0], [d, 0], [d + .06, -2.3], [e - .06, -2.3], [e, h], [E, h]])], water: { x0: a, x1: e, y: -1.15 }, ink: [3.2, 3, 0], star: [(d + e) / 2 - .2, 2.5, false], sol: [[0, [[a - .45, .25], [b + .45, .25]]], [1, [[d - .85, .25], [d - .1, .25]]]], say: '섬까지 다리를 놓고, 섬에서는 통통 뛰어 봐요!' }; },
  // 까마득한 절벽: 둥둥 크레파스로 구름을 그린다
  cloud(r, lv) { const h = r.r(3.7, 4.3), a = r.r(4.6, 5.1); return { w: W, start: [-.5, 0], end: h, land: [up([[L, 0], [a, 0], [a, h], [E, h]])], ink: [4, 2, 4], star: [a - .9, h * .55, false], sol: [[2, [[a - 2, .3], [a - .25, .3]]]], say: '하늘색 크레파스로 그리면 둥둥 떠올라요!' }; },
  // 구름 징검다리: 넓은 낭떠러지를 구름으로 건넌다
  sky(r, lv) { const a = 1.9, b = 7, h = 1.5; return { w: W, start: [-.5, 0], end: h, land: [up([[L, 0], [a, 0], [a + .06, -2.3], [b - .06, -2.3], [b, h], [E, h]])], water: { x0: a, x1: b, y: -1.15 }, ink: [3, 0, 5.6], star: [4.4, 1.9, false], sol: [[2, [[a - .1, .28], [b - .3, .28]]]], say: '구름은 물 위에도 떠 있어요!' }; },
};
export const BOOK = [['gap', ['step', 'bell', 'button', 'rain', 'crates'], 4], ['hop', ['boat', 'lift', 'button', 'isle', 'crates', 'step', 'bell'], 5], ['cloud', ['sky', 'boat', 'lift', 'isle', 'bell', 'gap', 'hop', 'button'], 5]];
// 단계와 씨앗으로 그림책 한 권을 만든다. 첫 쪽에서는 그 단계의 새 크레파스를 배운다
// 책이 끝난 뒤에도 이어지는 쪽: 앞의 두 쪽과는 다른 것이 나온다
export function more(r, i, last) { const lv = i < 7 ? 1 : 2, P = [...new Set([...BOOK[lv][1], BOOK[lv][0]])].filter(k => !last.includes(k)), k = r.pick(P); return { k, ...PAGES[k](r, lv) }; }
export function book(r, lv) { const [first, pool, n] = BOOK[lv], L = [first], P = [...pool]; while (L.length < n) L.push(P.splice(r.r(0, P.length) | 0, 1)[0]); return L.map((k, i) => ({ k, ...PAGES[k](r, k === first && i === 0 ? 0 : lv) })); }
