// 「숲속 밴드」의 규칙: 노래 칸, 관객의 바람 열여덟 가지, 풀 수 있는 문제 만들기, 노래를 글자로 적기, 반주 붙이기
// 노래 한 줄 = { n: 여섯 소리 × 여덟 칸 (0 빈칸, 1~4 친구), d: 쿵·짝 × 여덟 칸 }. 0번 줄이 가장 낮은 「도」
import { chord, backing } from '../music/band.js';
const { max, min, floor, random } = Math, pick = a => a[random() * a.length | 0], shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const ROWS = 6, COLS = 8, BEATS = 4, PITCH = [72, 74, 76, 79, 81, 84], COLOR = ['#ff7a86', '#ffa556', '#ffd24a', '#7fd48a', '#6fbdf2', '#b593f0'];
export const blank = () => ({ n: new Uint8Array(48), d: new Uint8Array(16) }), copy = L => ({ n: L.n.slice(), d: L.d.slice() });
/* 친구마다 맡는 악기: [악단의 악기, 이름] */
export const PLAYS = {
  rabbit: ['mar', '당근 실로폰'], deer: ['harp', '나뭇가지 하프'], fox: ['uke', '노을 우쿨렐레'], cat: ['fid', '털실 바이올린'], turtle: ['steel', '등딱지 북'], duck: ['clar', '꽥꽥 피리'], squirrel: ['box', '도토리 오르골'], hedgehog: ['pizz', '고무줄 기타'],
  bear: ['brass', '꿀단지 나팔'], penguin: ['cel', '얼음 종'], puppy: ['acc', '뼈다귀 아코디언'], seal: ['whis', '물방울 휘파람'], sheep: ['choir', '메에 마이크'], unicorn: ['vib', '별똥별 종'], hamster: ['pno', '치즈 피아노'],
};
/* 노래의 기분: 반주 꼴, 반주 악기, 빠르기, 줄마다 바뀌는 화음 */
export const MOODS = [
  { name: '통통 튀는', pic: 'uke', style: 'uke', acc: 'uke', bpm: 104, ch: ['C', 'Am7', 'F', 'G7'], beat: '..x...x.' },
  { name: '살랑살랑', pic: 'harp', style: 'harp', acc: 'harp', pad: 1, bpm: 88, ch: ['C', 'Em7', 'F', 'G7'], beat: '' },
  { name: '씩씩한', pic: 'march', style: 'march', acc: 'pizz', bpm: 114, ch: ['C', 'F', 'G7', 'C'], beat: 'h.h.h.h.' },
  { name: '파도 타는', pic: 'steel', style: 'calyp', acc: 'steel', bpm: 110, ch: ['C', 'F', 'C', 'G7'], beat: 'x.xxx.xx' },
  { name: '꿈나라', pic: 'vib', style: 'lofi', acc: 'vib', pad: 1, bpm: 78, ch: ['Fmaj7', 'Em7', 'Dm7', 'Cmaj7'], beat: '..n...n.' },
];
export const SPEEDS = [['turtle', .82], ['puppy', 1], ['rabbit', 1.2]];
export const TITLES = ['구름이 달리기하는 날', '바삭바삭 간식 시간', '비 오는 날의 춤', '꿈꾸는 고래', '모두 모여라!', '별을 따러 가자', '씩씩한 개미들', '집에 가는 길', '첫눈이 온다!', '바람의 간지럼', '졸린 오후', '내일 또 만나'];

/* ---------- 줄 읽기 ---------- */
const at = (L, r, c) => L.n[r * 8 + c], kick = (L, c) => L.d[c], clap = (L, c) => L.d[8 + c];
const col = (L, c) => { const o = []; for (let r = 0; r < ROWS; r++) if (at(L, r, c)) o.push([r, at(L, r, c)]); return o; };
const tops = L => Array.from({ length: COLS }, (_, c) => col(L, c).reduce((m, q) => max(m, q[0]), -1));
const sung = L => [...Array(COLS).keys()].filter(c => col(L, c).length), cells = L => sung(L).flatMap(c => col(L, c).map(([r, k]) => [r, c, k]));
export const count = L => L.n.reduce((s, v) => s + (v > 0), 0), empty = L => !L.n.some(Boolean) && !L.d.some(Boolean);
const run = (L, ok) => { const t = tops(L); for (let c = 0; c < COLS - 2; c++) if (t[c] >= 0 && t[c + 1] >= 0 && t[c + 2] >= 0 && ok(t[c], t[c + 1], t[c + 2])) return c; return -1; };
const topAt = (L, c0, n = 3) => { const t = tops(L); return Array.from({ length: n }, (_, i) => [t[c0 + i], c0 + i, at(L, t[c0 + i], c0 + i)]); };
const DR = 6;      // 쿵은 6번, 짝은 7번 줄로 센다
const kc = L => { const o = []; for (let c = 0; c < COLS - 1; c++) if (kick(L, c)) for (const e of [1, 2]) if (c + e < COLS && clap(L, c + e) && !(e === 2 && (kick(L, c + 1) || clap(L, c + 1)))) { o.push([DR, c, 1], [DR + 1, c + e, 1]); break; } return o; };
const still = L => { const S = [...Array(COLS).keys()].filter(c => col(L, c).length || kick(L, c) || clap(L, c)); if (S.length < 2) return -1; for (let c = S[0] + 1; c < S[S.length - 1]; c++) if (!S.includes(c)) return c; return -1; };
const solo = (L, k) => { for (let c = 0; c < COLS - 2; c++) if ([0, 1, 2].every(i => { const q = col(L, c + i); return q.length && q.every(e => e[1] === k); })) return c; return -1; };
const both = L => sung(L).filter(c => new Set(col(L, c).map(q => q[1])).size > 1), share = (L, k) => cells(L).filter(q => q[2] === k).length;
const leap = L => { const t = tops(L); for (let c = 0; c < COLS - 1; c++) if (t[c] >= 0 && t[c] < 2 && t[c + 1] > 3) return c; return -1; };
const zone = (L, k, rows) => { const q = cells(L).filter(e => rows.includes(e[0])); return q.length > 1 && q.every(e => e[2] === k); };
const same = L => { for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS - 2; c++) if (at(L, r, c) && at(L, r, c + 1) && at(L, r, c + 2)) return [r, c]; return null; };
const half = L => { let n = 0; for (let r = 0; r < ROWS; r++) for (let c = 0; c < 4; c++) { if (at(L, r, c) !== at(L, r, c + 4)) return false; n += at(L, r, c) > 0; } return n > 1; };

/* ---------- 관객의 바람 ----------
   lv 쉬움 0~2, a 누구 이야기인지(친구 번호나 수) 고르기, ok 이루어졌나, tip 정답에서 보여 줄 칸, say 말 */
export const WISH = {
  start: { lv: 0, a: L => { const q = sung(L).length ? col(L, sung(L)[0]) : []; return q.length === 1 ? q[0][1] : 0; }, ok: (L, k) => { const s = sung(L); return s.length > 0 && col(L, s[0]).every(q => q[1] === k); }, tip: L => col(L, sung(L)[0]).map(([r, k]) => [r, sung(L)[0], k]), say: '첫 소리는 {0}에게 맡겨 줘!', who: 1 },
  home: { lv: 0, ok: L => { const s = sung(L); return s.length > 1 && col(L, s[s.length - 1]).every(q => q[0] === 0 || q[0] === 5); }, tip: L => { const c = sung(L).at(-1); return col(L, c).map(([r, k]) => [r, c, k]); }, say: '마지막 소리가 「도」면 집에 온 것처럼 편안해.' },
  up: { lv: 0, ok: L => run(L, (a, b, c) => a < b && b < c) >= 0, tip: L => topAt(L, run(L, (a, b, c) => a < b && b < c)), say: '계단을 오르듯 점점 높아지는 소리가 좋아!' },
  down: { lv: 0, ok: L => run(L, (a, b, c) => a > b && b > c) >= 0, tip: L => topAt(L, run(L, (a, b, c) => a > b && b > c)), say: '미끄럼틀처럼 점점 낮아지는 소리가 좋아!' },
  kick: { lv: 0, ok: L => L.d.slice(0, 8).reduce((s, v) => s + v, 0) > 3, tip: L => [...Array(COLS).keys()].filter(c => kick(L, c)).map(c => [DR, c, 1]), say: '쿵 소리가 네 번 나면 발을 구를 거야!' },
  same: { lv: 0, ok: L => !!same(L), tip: L => { const [r, c] = same(L); return [0, 1, 2].map(i => [r, c + i, at(L, r, c + i)]); }, say: '똑같은 소리가 세 번 이어지면 따라 부르기 쉬워!' },
  clap: { lv: 0, ok: L => !!clap(L, 7), tip: () => [[DR + 1, 7, 1]], say: '맨 끝 칸에서 짝! 하고 끝내 줘.' },
  all: { lv: 0, a: (L, n) => new Set(cells(L).map(q => q[2])).size === n ? n : 0, ok: (L, n) => new Set(cells(L).map(q => q[2])).size >= n, tip: L => { const o = {}; for (const q of cells(L)) o[q[2]] ??= q; return Object.values(o); }, say: '모두 한 번씩은 연주했으면 좋겠어!' },
  most: { lv: 1, a: L => { const N = [1, 2, 3, 4].map(k => share(L, k)), m = max(...N); return m > 2 && N.filter(v => v === m).length === 1 ? N.indexOf(m) + 1 : 0; }, ok: (L, k) => { const m = share(L, k); return m > 1 && [1, 2, 3, 4].every(j => j === k || share(L, j) < m); }, tip: (L, k) => cells(L).filter(q => q[2] === k), say: '{0} 소리가 제일 많이 들렸으면 좋겠어.', who: 1 },
  rest: { lv: 1, ok: L => still(L) >= 0, tip: L => { const c = still(L); return Array.from({ length: 8 }, (_, r) => [r, c, 0]); }, say: '가운데에 아무 소리도 안 나는 칸이 있으면 두근두근해!' },
  both: { lv: 1, ok: L => both(L).length > 1, tip: L => both(L).slice(0, 2).flatMap(c => col(L, c).map(([r, k]) => [r, c, k])), say: '둘이 한꺼번에 내는 소리를 두 번 듣고 싶어!' },
  kc: { lv: 1, ok: L => kc(L).length > 3, tip: L => kc(L).slice(0, 4), say: '쿵 다음에 짝! 쿵짝 쿵짝이 최고야.' },
  leap: { lv: 1, ok: L => leap(L) >= 0, tip: L => topAt(L, leap(L), 2), say: '낮은 소리 바로 다음에 아주 높은 소리! 폴짝 뛰는 게 재밌어.' },
  num: { lv: 1, a: L => { const n = count(L); return n > 3 && n < 11 ? n : 0; }, ok: (L, n) => count(L) === n, tip: L => cells(L), say: '소리가 딱 {0}개인 노래가 듣고 싶어.' },
  high: { lv: 2, a: L => [1, 2, 3, 4].find(k => zone(L, k, [4, 5])) || 0, ok: (L, k) => zone(L, k, [4, 5]), tip: L => cells(L).filter(q => q[0] > 3), say: '높은 소리 두 줄은 {0}만 연주해 줘!', who: 1 },
  low: { lv: 2, a: L => [1, 2, 3, 4].find(k => zone(L, k, [0, 1])) || 0, ok: (L, k) => zone(L, k, [0, 1]), tip: L => cells(L).filter(q => q[0] < 2), say: '낮은 소리 두 줄은 {0}만 연주해 줘!', who: 1 },
  half: { lv: 2, ok: half, tip: L => cells(L), say: '앞의 네 칸과 뒤의 네 칸이 똑같으면 외우기 쉬워!' },
  solo: { lv: 2, a: L => [1, 2, 3, 4].find(k => solo(L, k) >= 0) || 0, ok: (L, k) => solo(L, k) >= 0, tip: (L, k) => { const c = solo(L, k); return [0, 1, 2].flatMap(i => col(L, c + i).map(([r, q]) => [r, c + i, q])); }, say: '{0} 혼자 세 칸을 이어서 연주하는 걸 듣고 싶어!', who: 1 },
};

/* ---------- 듣기 좋은 가락 짓기 ---------- */
const BEATS2 = ['k...c...k...c...', 'k.......c.......k', 'k.k.c...k.k.c...', 'k.c.k.c.k.c.k.c.', 'k.kkc...k.k.c.c.', 'k.......k...c.c.'];
export function tune(n) {
  const L = blank(), twin = random() < .25, last = twin ? 4 : COLS; let r = pick([0, 0, 2, 3, 5]), who = 1 + (random() * n | 0), left = 0;
  for (let c = 0; c < last; c++) {
    if (left-- <= 0) { who = 1 + (random() * n | 0); left = 1 + (random() * 3 | 0); } if (c && random() < .24) continue;
    L.n[r * 8 + c] = who; if (n > 1 && random() < .22) { const q = pick([r - 2, r + 2, r - 3].filter(v => v >= 0 && v < ROWS)); L.n[q * 8 + c] = 1 + (who - 1 + 1 + (random() * (n - 1) | 0)) % n; }
    r = max(0, min(5, r + pick(random() < .16 ? [-4, 4] : random() < .2 ? [0] : [-2, -1, -1, 1, 1, 2])));
  }
  if (twin) for (let i = 0; i < 48; i++) if (i % 8 < 4) L.n[i + 4] = L.n[i]; else; else if (random() < .6) { for (let q = 0; q < ROWS; q++) if (L.n[q * 8 + 7]) { L.n[q * 8 + 7] = 0; } L.n[(r > 3 ? 5 : 0) * 8 + 7] = who; }
  const B = pick(BEATS2); for (let c = 0; c < COLS; c++) { const x = B[c * 2]; if (x === 'k') L.d[c] = 1; if (x === 'c') L.d[8 + c] = 1; } if (random() < .3) L.d[15] = 1; if (random() < .3) { const c = 1 + (random() * 6 | 0); for (let q = 0; q < ROWS; q++) L.n[q * 8 + c] = 0; L.d[c] = L.d[8 + c] = 0; }
  return L;
}
/* 문제: 정답 노래를 먼저 짓고, 그 노래에서 참인 바람만 고른다. 그래서 언제나 모두를 춤추게 할 수 있다 */
export function puzzle(n, want, lv, seen = []) {
  let best = null; for (let g = 0; g < 80; g++) {
    const L = tune(n), C = []; for (const k in WISH) { const W = WISH[k]; if (W.lv > lv) continue; const a = W.a ? W.a(L, n) : 1; if (!a || !W.ok(L, a) || k === 'all' && n < 2) continue; C.push({ k, a }); }
    /* 어려운 단계일수록 어려운 바람을, 그리고 요즘 안 나온 바람을 먼저 */ const S = shuffle(C).sort((p, q) => (seen.includes(p.k) - seen.includes(q.k)) * 2 + (WISH[q.k].lv - WISH[p.k].lv) * (lv > 1 ? .8 : lv ? .3 : 0)), out = []; for (const q of S) { if (out.length >= want) break; if (/high|low|solo|most|start/.test(q.k) && out.filter(o => /high|low|solo|most|start/.test(o.k)).length > 1) continue; if (q.k === 'half' && out.some(o => o.k === 'num') || q.k === 'num' && out.some(o => o.k === 'half')) continue; out.push(q); }
    const v = out.length * 10 - out.filter(q => seen.includes(q.k)).length * 3; if (!best || v > best.v) best = { L, W: out, v }; if (out.length >= want && v >= want * 10 - 1) break;
  } return best;
}
export const met = (L, q) => WISH[q.k].ok(L, q.a), tips = (L, q) => WISH[q.k].tip(L, q.a);

/* ---------- 글자로 적기: 한 칸이 세 글자, 한 줄이 스물네 글자 ---------- */
const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const write = ls => ls.map(L => { let s = ''; for (let c = 0; c < COLS; c++) { let v = 0; for (let r = 0; r < ROWS; r++) v = v * 5 + at(L, r, c); v = v * 4 + kick(L, c) * 2 + clap(L, c); s += AB[v >> 12] + AB[v >> 6 & 63] + AB[v & 63]; } return s; }).join('');
export function readSong(s) { const out = []; if (!/^(?:[\w-]{24}){1,4}$/.test(s || '')) return null; for (let i = 0; i < s.length; i += 24) { const L = blank(); for (let c = 0; c < COLS; c++) { const q = s.substr(i + c * 3, 3); let v = AB.indexOf(q[0]) * 4096 + AB.indexOf(q[1]) * 64 + AB.indexOf(q[2]); L.d[8 + c] = v & 1; L.d[c] = v >> 1 & 1; v >>= 2; for (let r = ROWS - 1; r >= 0; r--) { L.n[r * 8 + c] = v % 5; v = floor(v / 5); } if (v) return null; } out.push(L); } return out; }

/* ---------- 연주할 음 펼치기 ---------- */
/* 한 마디(네 박): 가락, 북, 반주. f = 0~3 친구, 4 나(북), -1 반주 */
export function bar(L, kinds, mood, ci, o = {}) {
  const M = MOODS[mood] || MOODS[0], ev = [], ch = chord(M.ch[ci % 4]), put = (t, n, d, v, i, f = -1, r = 0) => ev.push({ t, n, d, v, i, f, r });
  if (L && !o.mute) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const k = at(L, r, c); if (!k || !kinds[k - 1]) continue; let g = 1; while (c + g < COLS && g < 3 && !Array.from({ length: ROWS }, (_, q) => at(L, q, c + g)).includes(k)) g++; const I = PLAYS[kinds[k - 1]][0], p = PITCH[r] + (o.up || 0); put(c / 2, p, g / 2, 1.45, I, k - 1, r); if (o.harm && c % 2 === 0) { let n = p - 3; while (!ch.pc.includes((n % 12 + 12) % 12)) n--; put(c / 2, n, g / 2, .55, I); } }
  if (L && !o.hush) for (let c = 0; c < COLS; c++) { if (kick(L, c)) put(c / 2, 0, 0, 1.5, 'k', 4, 0); if (clap(L, c)) put(c / 2, 0, 0, 1.15, 'c', 4, 1); }
  if (!o.bare) { for (const e of backing(M.style, M.ch[ci % 4], BEATS)) put(e.t, e.n, e.d, e.v * (o.soft ? .55 : .8), e.w === 'b' ? 'bass' : M.acc); if (M.pad) for (const n of ch.v.slice(0, 3)) put(0, n, BEATS, .7, 'pad'); if (!o.quiet) [...M.beat].forEach((x, i) => { if (x !== '.') put(i / 2, 0, 0, o.soft ? .4 : .7, x); }); if (o.full) for (let i = 0; i < 4; i++) put(i + .5, 0, 0, .5, 'j'); }
  return ev;
}
/* 노래 한 곡. show = 공연(짧게), 아니면 마을에 틀 긴 노래. 언제나 줄을 차례로 돌며 화음이 바뀐다 */
export function compose(s, show) {
  const ls = typeof s.g === 'string' ? readSong(s.g) || [blank()] : s.g, M = MOODS[s.m] || MOODS[0], ev = [], N = ls.length === 3 ? 6 : 8; let at = 0; const add = (L, ci, o) => { for (const e of bar(L, s.k, s.m, ci, o)) ev.push({ ...e, t: e.t + at }); at += BEATS; };
  add(null, 0, { soft: 1 }); const cuts = [0, BEATS]; for (let b = 0; b < N; b++) add(ls[b % ls.length], b, { harm: b >= N / 2, full: b >= N / 2, soft: b < 2 });
  if (!show) { cuts.push(at); for (let b = 0; b < 4; b++) add(ls[b % ls.length], b, { hush: 1, soft: 1, up: b % 2 ? 0 : -12 }); cuts.push(at); for (let b = 0; b < N; b++) add(ls[b % ls.length], b, { harm: 1, full: 1 }); }
  /* 마지막: 모두 함께 「도」 */ const end = at; s.k.forEach((k, i) => ev.push({ t: end, n: PITCH[0] + (i % 2 ? 0 : i ? 7 : 12), d: 2, v: 1.3, i: PLAYS[k][0], f: i, r: i % 2 ? 0 : 5 })); for (const [i, n] of [['bass', 48], [M.acc, 60], [M.acc, 64], [M.acc, 67]]) ev.push({ t: end, n, d: 2, v: 1, i, f: -1, r: 0 }); for (const i of ['k', 'o', 't']) ev.push({ t: end, n: 0, d: 0, v: 1, i, f: i === 'k' ? 4 : -1, r: 0 }); at += BEATS;
  return { ev: ev.sort((a, b) => a.t - b.t), len: at, bpm: M.bpm * (SPEEDS[s.s]?.[1] || 1), cuts, end };
}
/* 노래 그림: 별이 빛나는 밤하늘에 음표가 줄지어 간다 */
export function cover(s, cls = 'disc') {
  const ls = readSong(s.g) || [], h = [330, 205, 28, 175, 262][s.m] ?? 330; let d = ''; ls.forEach((L, i) => { const w = 48 / ls.length / 8; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (at(L, r, c)) d += `<circle cx="${(8 + (i * 8 + c + .5) * w).toFixed(1)}" cy="${(45 - r * 5.6).toFixed(1)}" r="${ls.length > 2 ? 2 : 2.7}" fill="${COLOR[r]}"/>`; });
  return `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true"><rect x="2" y="2" width="60" height="60" rx="14" fill="hsl(${h} 62% 88%)"/><rect x="6" y="6" width="52" height="52" rx="11" fill="hsl(${h} 45% 40%)"/><g stroke="#fff" stroke-opacity=".16">${[0, 1, 2, 3, 4, 5].map(r => `<path d="M9 ${(45 - r * 5.6).toFixed(1)}h46"/>`).join('')}</g>${d}</svg>`;
}
