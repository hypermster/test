// 「마음 나무의 아기 친구」의 규칙: 열매의 수수께끼, 똑똑 장단, 죽 섞기, 까꿍 차례, 걸음마의 흔들림. 그림 없이도 시험해 볼 수 있다
const { min, max, abs, random, round, exp } = Math, pick = a => a[random() * a.length | 0], shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* 열매 속 아기가 내는 수수께끼. 이름은 말하지 않는다 */
export const RIDDLE = {
  rabbit: '귀가 길쭉하고, 깡충깡충 뛰는 걸 좋아해. 나는 누굴까?', deer: '다리가 길고, 숲길을 사뿐사뿐 걸어. 나는 누굴까?', fox: '꼬리가 풍성하고 끝이 하얘. 나는 누굴까?', cat: '살금살금 걷고, 햇볕에서 낮잠 자는 게 좋아. 나는 누굴까?', turtle: '등에 집을 지고 느릿느릿 걸어. 나는 누굴까?',
  duck: '입이 넓적하고, 물 위에 둥둥 떠다녀. 나는 누굴까?', squirrel: '볼록한 꼬리가 있고, 도토리를 모아. 나는 누굴까?', hedgehog: '등이 뾰족뾰족! 놀라면 동그랗게 말아. 나는 누굴까?', bear: '덩치가 크고, 꿀이라면 자다가도 일어나. 나는 누굴까?', penguin: '뒤뚱뒤뚱 걷고, 얼음 나라가 좋아. 나는 누굴까?',
  puppy: '반가우면 꼬리를 살랑살랑, 공놀이가 좋아. 나는 누굴까?', seal: '물속에서는 날쌔고, 배로 미끄럼을 타. 나는 누굴까?', sheep: '온몸이 곱슬곱슬, 구름처럼 폭신해. 나는 누굴까?', unicorn: '이마에 반짝이는 뿔이 하나 있어. 나는 누굴까?', hamster: '볼주머니에 간식을 가득 넣어 둬. 나는 누굴까?',
};
export const NAMES = ['콩이', '보리', '솜이', '동글이', '별이', '하루', '두부', '모찌', '구름', '토리', '봄이', '꼬미', '초코', '방울이', '달이', '해님'];
export const levelOf = n => n < 2 ? 0 : n < 6 ? 1 : 2, starsOf = m => m <= 1 ? 3 : m <= 3 ? 2 : 1;
export const offer = done => { const A = Object.keys(RIDDLE), L = A.filter(k => !done[k]); return [...shuffle(L), ...shuffle(A.filter(k => done[k]))].slice(0, 3); };

/* ---------- 똑똑 장단: 사이의 길이 (1 짧게, 2 길게) ---------- */
const KNOCK = [[[[1], [2]], [[1, 1], [2, 1], [1, 2]], [[1, 1, 2], [2, 1, 1], [1, 2, 1]]], [[[2, 1], [1, 2]], [[1, 1, 2], [2, 1, 1], [1, 2, 1]], [[1, 2, 1, 1], [1, 1, 2, 1], [2, 1, 1, 1]]], [[[1, 2, 1], [2, 1, 1]], [[1, 1, 2, 1], [1, 2, 1, 2]], [[2, 1, 1, 2, 1], [1, 1, 2, 1, 1], [1, 2, 1, 2, 1]]]];
export const knocks = lv => KNOCK[lv].map(pick), BEAT = [.44, .4, .36];
/* 따라 두드린 것이 맞는지: 빠르기는 달라도 길고 짧은 차례만 같으면 된다. T = 누른 때들 */
export function same(P, T) {
  if (T.length !== P.length + 1) return false; const g = T.slice(1).map((t, i) => t - T[i]); if (min(...g) < .06) return false; const S = g.filter((_, i) => P[i] === 1), L = g.filter((_, i) => P[i] === 2);
  if (!S.length || !L.length) return max(...g) / min(...g) < 2.3; return min(...L) > max(...S) * 1.16;
}

/* ---------- 죽 섞기: r 딸기, y 바나나, b 블루베리, w 우유 ---------- */
export const MIX = { r: '#ff8496', y: '#ffe07a', b: '#86a8f2', w: '#fffdf8', ry: '#ffab55', by: '#9ed670', br: '#b384ee', rw: '#ffc6d2', wy: '#fff2c4', bw: '#c6daff', brw: '#dcc6fa', rwy: '#ffd7a8', bwy: '#cfecb6', rry: '#ff9360', ryy: '#ffc35e', byy: '#c6dd66', bby: '#76c39c', brr: '#d879c8', bbr: '#9486ee', bry: '#b9957a' };
export const mixKey = L => [...L].sort().join(''), mixCol = L => MIX[mixKey(L)] || MIX[mixKey([...new Set(L)])] || '#e9d3c0';
const WANT = [[['r', 'y', 'b'], ['ry', 'by', 'br'], ['ry', 'by', 'br']], [['ry', 'by', 'br'], ['rw', 'bw'], ['ry', 'by', 'br', 'rw', 'bw']], [['rw', 'bw', 'ry', 'by'], ['brw', 'rwy', 'bwy'], ['brw', 'rwy', 'bwy']]];
export const wants = lv => { const o = []; for (const L of WANT[lv]) o.push(pick(L.filter(k => !o.includes(k)))); return o; };

/* ---------- 까꿍: 나오는 차례 ---------- */
const PEEK = [[[0, 1], [0, 1, 2], [0, 0, 1]], [[0, 0, 1], [0, 1, 2, 1], [0, 1, 1]], [[0, 1, 0, 2], [0, 1, 2, 3], [0, 0, 1, 2]]];
export const BOXES = [3, 4, 5], peeks = lv => PEEK[lv].map(P => { const at = shuffle([...Array(BOXES[lv]).keys()]); return { P: P.map(v => at[v]), show: P.length < 3 ? 4 : P.length < 4 ? 6 : 7, ask: lv ? 3 : 2 }; });

/* ---------- 걸음마: 기우는 몸을 반대쪽으로 받쳐 준다 ---------- */
export const TIP = .6, WALK = { k: [1.6, 2.4, 3.1], kick: [.7, .9, 1.15], v: [.27, .29, .31], push: 2, drag: 3.6 };
/* 걸음새: [흔들림, 빠르기, 폴짝] */
export const GAIT = { rabbit: [1.05, 1.1, 1], deer: [1.1, 1.08, 0], fox: [1, 1.08, 0], cat: [.86, 1, 0], turtle: [.7, .8, 0], duck: [1.12, 1, 0], squirrel: [1.05, 1.1, 1], hedgehog: [.9, .92, 0], bear: [1, .95, 0], penguin: [1.15, .98, 0], puppy: [1.05, 1.1, 0], seal: [.85, .88, 1], sheep: [.95, .95, 0], unicorn: [1.05, 1.05, 0], hamster: [1, 1, 0] };
export const newWalk = () => ({ a: 0, w: 0, n: .8, gust: 0 });
/* s 의 기울기를 dt 만큼 움직인다. push = -1 왼쪽으로, 1 오른쪽으로 */
export function sway(s, dt, push, lv, wob) {
  if ((s.n -= dt) <= 0) { s.n = .8 + random() * .9; s.w += (random() < .5 ? -1 : 1) * WALK.kick[lv] * wob * (.5 + random() * .5); } s.w += (s.a * WALK.k[lv] * wob + push * WALK.push + s.gust) * dt; s.w *= exp(-WALK.drag * dt); s.a += s.w * dt; return abs(s.a) > TIP;
}
export const grade = Q => round(Q.reduce((a, b) => a + b, 0) / max(1, Q.length));
