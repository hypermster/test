// 오늘 할 일: 날마다 새로 나오는 작은 부탁 셋. 다 하면 선물 상자
import { tr } from '../lang.js';
import { dayNo } from '../daily.js';
import { DECOS } from '../models.js';
import { META } from '../shop/index.js';
/* 갈래: [몇 번, 하는 말, 그림, 어디] */
const JOBS = { fish: [[2, 3], '물고기 {0}마리 낚기', 'fish', 'lake'], crop: [[2, 3], '채소 {0}번 거두기', 'crop', 'farm'], plant: [[3, 4], '씨앗 {0}번 심기', 'crop', 'farm'], water: [[3, 4], '물 {0}번 주기', 'crop', 'farm'], talk: [[3, 4], '마을 친구 {0}명과 인사하기', 'paws', 'post'], bug: [[1, 2], '곤충 {0}마리 만나기', 'paw', 'picnic'], ride: [[1, 1], '관람차 타기', 'wheel', 'fair'], play: [[1, 2], '놀이동산 놀이 {0}번 하기', 'wheel', 'fair'], dig: [[1, 2], '숨은 보물 {0}개 찾기', 'paws', 'yard'], show: [[1, 1], '선물 극장 공연 보기', 'mask', 'stage'], adv: [[1, 1], '모험 {0}번 다녀오기', 'star', 'plaza'] };
const PAY = 10, BOX = 30;
export function makeTodo(c) {
  const { S, sfx, burst, hero, hint, modal, icon } = c, $ = c.$; let due = null, wait = 0;
  const roll = () => { const d = dayNo(); if (S.todo?.d === d) return; let x = Math.imul(d + 77, 0x9e3779b1) >>> 0; const r = n => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; }, L = [], pool = Object.keys(JOBS).filter(k => (k !== 'play' || c.booths()) && (k !== 'dig' || Object.keys(S.dex).length)); const groups = [['fish', 'talk'], ['crop', 'plant', 'water'], ['bug', 'ride', 'play', 'show', 'adv', 'dig']].map(g => g.filter(k => pool.includes(k))); for (const g of groups) { const k = g[r(g.length)], q = JOBS[k][0]; L.push({ k, n: q[r(q.length)], h: 0 }); } S.todo = { d, L, box: 0 }; };
  const text = q => tr(JOBS[q.k][1], q.n), left = () => S.todo.L.filter(q => q.h < q.n).length;
  function did(k, n = 1) { if (!S.todo) return; roll(); for (const q of S.todo.L) if (q.k === k && q.h < q.n) { q.h = Math.min(q.n, q.h + n); if (q.h >= q.n) { due = q; wait = 1.6; } ui(true); } }
  function gift() { const L = Object.keys(DECOS).filter(k => META[k] && META[k].lv <= Math.max(3, S.rank) && DECOS[k][1] > 0 && DECOS[k][1] <= 90), no = L.filter(k => !S.store[k] && !S.deco.some(d => d.k === k)), P = no.length ? no : L; return P[Math.random() * P.length | 0]; }
  function card() {
    roll(); sfx.pop(); const T = S.todo, all = !left(); modal(`<h2>${tr('오늘 할 일')}</h2><div class="todo">${T.L.map((q, i) => `<button data-k="${q.h < q.n ? 'go' + i : 'stay'}" class="${q.h >= q.n ? 'ok' : ''}"><img alt="" src="${c.thumb('mk', JOBS[q.k][2])}"><span>${text(q)}<i class="bar"><b style="width:${q.h / q.n * 100}%"></b></i></span><em>${q.h >= q.n ? icon('heart', 'heart') : q.h + '/' + q.n}</em></button>`).join('')}</div>${T.box ? `<p>${tr('오늘 선물은 받았어요. 내일 또 만나요!')}</p>` : all ? `<button class="btn sun hop" data-k="box">${tr('선물 상자 열기')}</button>` : `<p>${tr('셋을 다 하면 선물 상자를 열 수 있어요!')}</p>`}<button class="btn soft" data-k="x">${tr('닫기')}</button>`, k => { if (k === 'box') return open(); if (k === 'stay') return card(); if (/^go/.test(k)) c.visit(JOBS[T.L[+k.slice(2)].k][3]); });
  }
  function open() { if (S.todo.box || left()) return; S.todo.box = 1; const k = gift(); S.store[k] = (S.store[k] || 0) + 1; c.addStars(BOX); sfx.win(); burst(hero.x, 2.4, hero.z, 26, 'star', undefined, 5); hero.cheer = 1.6; c.save(); ui(); modal(`<h2>${tr('선물이에요!')}</h2><img alt="" src="${c.thumb('d', k)}"><p>${tr('「{0}」 선물을 받았어요!', tr(DECOS[k][0]))}<br>${tr('마을 꾸미기 상자에 넣어 두었어요.')}</p><p class="pay">${icon('star', 'star')}+${BOX}</p><div class="row"><button class="btn soft" data-k="x">${tr('좋아요')}</button><button class="btn" data-k="deco">${tr('꾸미러 가기')}</button></div>`, q => { if (q === 'deco') c.openSheet('deco'); }); }
  function ui(hop) { const b = $('bTodo'), n = left(); b.querySelector('span').textContent = S.todo.box ? '' : `${3 - n}/3`; b.classList.toggle('done', !n && !S.todo.box); b.classList.toggle('off', !!S.todo.box); if (hop) { b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); } }
  $('bTodo').onclick = () => { if (c.sheet() === null && !c.quiet()) card(); };
  return { start() { roll(); ui(); }, did, card, step(dt, open) { $('bTodo').hidden = !open; if (due && open && (wait -= dt) < 0) { const q = due; due = null; c.addStars(PAY); sfx.friend(5); burst(hero.x, 2.2, hero.z, 12, 'heart', undefined, 3, .16); hint(left() ? tr('할 일 끝! 「{0}」 별 {1}개', text(q), PAY) : tr('오늘 할 일을 다 했어요! 선물 상자를 열어 봐요.'), 3.6); c.save(); } } };
}
