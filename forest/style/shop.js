// 반짝 가게: 날마다 바뀌는 오늘의 물건, 꾸러미, 어른 확인, 부모님 방
import { tr } from '../lang.js';
import { dayNo } from '../daily.js';
import { DECOS } from '../models.js';
import { META } from '../shop/index.js';
import { WEAR } from '../wear.js';
import { HOUSES, EXTRA } from './index.js';
import { PACKS } from './packs.js';
import { PAY, priceOf, buy, restore, ADS } from './pay.js';
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
export function makeShop(c) {
  const { S, $, icon, sfx, hint, burst, hero, LOOKS, modal } = c; let tab = 'day', played = 0;
  const show = () => S.adult.shop !== 0 && PAY.mode !== 'off', big = html => { $('modal').classList.add('wide'); c.lazy($('modal').firstChild); return html; };
  const nameOf = (t, id) => t === 'house' ? HOUSES[id].name : EXTRA[t] ? EXTRA[t][id].name : t === 'deco' ? tr(DECOS[id][0]) : LOOKS[t].find(q => q[0] === id)[1];
  const img = (t, id) => t === 'house' || EXTRA[t] ? `<img alt="" data-th="${t}:${id}:0|y" src="${BLANK}">` : t === 'deco' ? `<img alt="" data-th="${id}" src="${BLANK}">` : c.pic(t, id);

  /* ---------- 오늘의 물건: 날마다 네 가지가 싸진다 ---------- */
  function deals() {
    const d = dayNo(); if (S.deal?.d === d) return S.deal.L; let x = Math.imul(d + 313, 0x9e3779b1) >>> 0; const r = n => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; }, L = [], lv = Math.max(2, S.rank);
    const add = P => { P = P.filter(q => !L.some(l => l[1] === q[1])); if (!P.length) return; const [t, id, p] = P[r(P.length)]; L.push([t, id, Math.max(1, Math.ceil(p * [.5, .6, .7, .7][r(4)]))]); };
    const looks = keys => keys.flatMap(t => LOOKS[t].filter(q => q[2] > 0 && !q[4] && (q[3] || 1) <= lv && !S.own[t + ':' + q[0]]).map(q => [t, q[0], q[2]])), big = Object.keys(HOUSES).filter(k => HOUSES[k].price && HOUSES[k].lv <= lv && !S.homes[k]).map(k => ['house', k, HOUSES[k].price]), decos = f => Object.keys(DECOS).filter(k => DECOS[k][1] > 0 && !DECOS[k][3] && META[k].lv <= lv && f(DECOS[k][1])).map(k => ['deco', k, DECOS[k][1]]);
    add([...looks(['ride', 'trail']), ...big]); add(looks(Object.keys(LOOKS).filter(t => !EXTRA[t]))); add(decos(p => p >= 40)); add(decos(p => p >= 12 && p < 60)); while (L.length < 4) add(decos(() => true)); S.deal = { d, L }; return L;
  }
  // 어디서 사든 오늘은 싸게: 옷장과 꾸미기 화면도 이 값을 쓴다
  const cost = (t, id, p) => { const q = deals().find(l => l[0] === t && l[1] === id); return q ? Math.min(p, q[2]) : p; }, full = (t, id) => t === 'house' ? HOUSES[id].price : t === 'deco' ? DECOS[id][1] : LOOKS[t].find(q => q[0] === id)[2];
  const mine = (t, id) => t === 'house' ? c.ownHouse(id) : t === 'deco' ? false : c.owned(t, id), tag = (p, q) => p < q ? `<s>${q}</s>${icon('star', 'star')}${p}` : `${icon('star', 'star')}${q}`;
  function deal(i) {
    const [t, id] = deals()[i], p = cost(t, id, full(t, id)), have = mine(t, id), less = p - S.stars; sfx.pop();
    modal(`<h2>${nameOf(t, id)}</h2><div class="see">${img(t, id)}</div>${have ? `<p>${tr('벌써 가지고 있어요!')}</p>` : `<p class="pay">${tag(p, full(t, id))}</p>`}<div class="row"><button class="btn soft" data-k="x">${tr('닫기')}</button><button class="btn soft" data-k="try">${tr('해 보기')}</button>${have ? '' : `<button class="btn ${less > 0 ? 'sun' : ''}" data-k="buy">${less > 0 ? icon('star') + tr('{0}개 부족', less) : tr('살래요')}</button>`}</div>`, k => { if (k === 'try') return c.tryItem(t, id); if (k !== 'buy' || !c.pay(p)) return; c.get(t, id); sfx.cheer(); hint(t === 'deco' ? tr('「{0}」 상자에 넣어 두었어요. 꾸미기에서 놓아 보세요!', nameOf(t, id)) : tr('「{0}」 이제 내 것이에요!', nameOf(t, id)), 3); c.save(); c.draw(); }); c.lazy($('modal').firstChild);
  }

  /* ---------- 꾸러미 ---------- */
  function card(id) {
    const P = PACKS[id], own = !!S.pack[id]; sfx.pop();
    modal(`<h2>${tr(P.name)}</h2><p>${tr(P.line)}</p><div class="pk8">${P.items.map(([t, k], i) => `<button data-k="i${i}"${t === 'back' ? ' class="best"' : ''}>${img(t, k)}<span>${nameOf(t, k)}</span></button>`).join('')}</div><p class="sit2">${tr('그림을 누르면 먼저 해 볼 수 있어요!')}</p><div class="row"><button class="btn soft" data-k="x">${tr('닫기')}</button>${own ? `<button class="btn" data-k="all">${tr('한꺼번에 쓰기')}</button>` : `<button class="btn" data-k="ask">${icon('gift')}${tr('어른에게 보여 주기')}</button>`}</div>`, k => { if (k[0] === 'i') return c.tryItem(...P.items[+k.slice(1)]); if (k === 'all') c.equip(P.items); else if (k === 'ask') gate(() => offer(id), () => card(id)); }); big();
  }
  function offer(id) {
    const P = PACKS[id], live = PAY.mode === 'live', p = priceOf(id);
    modal(`<h2>${tr(P.name)}</h2><p>${tr('아홉 가지가 한꺼번에 들어 있고, 한 번 받으면 계속 쓸 수 있어요. 게임을 하는 데 꼭 필요한 물건은 아니에요.')}</p><p class="note">${live ? tr('값은 앱 가게에서 한 번만 내요. 다달이 내는 돈은 없어요.') : tr('지금은 시험 기간이라 돈을 받지 않아요. 카드나 계정도 묻지 않아요.')}</p><div class="row"><button class="btn soft" data-k="x">${tr('안 받을래요')}</button><button class="btn" data-k="yes">${live && p ? tr('{0}에 사기', p) : live ? tr('사기') : tr('그냥 받기')}</button></div>`, async k => { if (k !== 'yes') return card(id); if (await buy(id)) give(id); else hint(tr('사지 못했어요. 돈은 나가지 않았어요.'), 4); });
  }
  function give(id) {
    const P = PACKS[id]; S.pack[id] = PAY.mode === 'trial' ? 2 : 1; c.save(); c.draw(); sfx.win(); burst(hero.x, 2.2, hero.z, 34, 'heart', undefined, 5); hero.cheer = 1.8;
    modal(`<h2>${tr('꾸러미를 받았어요!')}</h2><div class="pk8">${P.items.map(([t, k]) => `<div${t === 'back' ? ' class="best"' : ''}>${img(t, k)}</div>`).join('')}</div><p>${tr('옷장과 마을 꾸미기에서 언제든 쓸 수 있어요.')}</p><div class="row"><button class="btn soft" data-k="x">${tr('나중에')}</button><button class="btn" data-k="all">${tr('한꺼번에 쓰기')}</button></div>`, k => { if (k === 'all') c.equip(P.items); }); big();
  }

  /* ---------- 어른 확인: 두 자리 수 곱하기 ---------- */
  function gate(ok, no) {
    const R = n => Math.random() * n | 0; let a = 13 + R(77), b = 4 + R(6), v = '', miss = 0; if (a % 10 < 2) a += 3; const ask = (bad) => modal(`<h2>${tr('어른 확인')}</h2><p>${bad ? tr('답이 달라요. 어른에게 부탁해 주세요.') : tr('여기부터는 어른만 할 수 있어요. 답을 눌러 주세요.')}</p><div class="sum">${a} × ${b} = <b>${v || '?'}</b></div><div class="num">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')}<button data-k="del" aria-label="${tr('지우기')}">${icon('arrow')}</button><button data-k="0">0</button><button class="ok" data-k="go">${tr('확인')}</button></div><button class="btn soft" data-k="x">${tr('닫기')}</button>`, k => {
      if (k === 'x') return no?.(); if (k === 'del') v = v.slice(0, -1); else if (k === 'go') { if (+v === a * b) return ok(); v = ''; if (++miss > 2) { sfx.no(); return no?.(); } a = 13 + R(77); b = 4 + R(6); if (a % 10 < 2) a += 3; sfx.no(); return ask(true); } else if (v.length < 3) v += k; ask(); }); ask();
  }

  /* ---------- 부모님 방 ---------- */
  const parents = () => gate(room);
  function room() {
    const A = S.adult, sw = (k, on, name, line) => `<button class="set" data-k="${k}" role="switch" aria-checked="${!!on}"><span>${tr(name)}<small>${tr(line)}</small></span><i class="${on ? 'on' : ''}"></i></button>`;
    modal(`<h2>${tr('부모님 방')}</h2><div class="sets">${PAY.mode === 'off' ? '' : sw('shop', A.shop !== 0, '꾸러미 보이기', '끄면 아이 화면에 꾸러미가 나오지 않아요.')}${ADS.ads ? sw('ads', A.ads, '선물 극장 광고', '켜면 공연 앞에 어린이용 광고가 한 편 나와요.') : ''}<div class="set"><span>${tr('쉬는 시간 알려 주기')}</span><div class="seg">${[0, 20, 40].map(n => `<button data-k="r${n}" class="${(A.rest || 0) === n ? 'on' : ''}">${n ? tr('{0}분', n) : tr('끄기')}</button>`).join('')}</div></div>${c.gfx ? `<div class="set"><span>${tr('그림 곱기')}<small>${tr('게임이 느리면 가볍게로 바꿔 보세요.')}</small></span><div class="seg">${[['a', '자동'], [3, '곱게'], [1, '가볍게']].map(([v, n]) => `<button data-k="q${v}" class="${(c.gfx.fix ? (c.gfx.q > 1 ? 3 : 1) : 'a') === v ? 'on' : ''}">${tr(n)}</button>`).join('')}</div></div>${sw('still', c.gfx.still, '화면 번짐 끄기', '빨리 움직일 때 화면이 흐려지지 않아요.')}` : ''}</div><p class="note">${tr('이 게임은 이름, 사진, 있는 곳을 묻지 않아요. 놀이 기록은 이 기기에만 남고, 「친구에게 보내기」를 누를 때만 그 놀이가 링크에 담겨요.')}<br>${tr('무엇이 나올지 모르는 뽑기는 팔지 않아요. 꾸러미에 든 것은 사기 전에 모두 볼 수 있어요.')}</p><div class="row">${PAY.mode === 'live' ? `<button class="btn soft" data-k="back">${tr('산 꾸러미 다시 받기')}</button>` : ''}<button class="btn" data-k="ok">${tr('다 했어요')}</button></div>`, async k => {
      if (k === 'shop') A.shop = A.shop === 0 ? 1 : 0; else if (k === 'ads') A.ads = A.ads ? 0 : 1; else if (k === 'still') c.gfx.calm(!c.gfx.still); else if (k[0] === 'q') c.gfx.pick(k === 'qa' ? null : +k[1]); else if (k[0] === 'r') { A.rest = +k.slice(1); played = 0; } else if (k === 'back') { const L = (await restore()).filter(q => PACKS[q]); L.forEach(q => S.pack[q] = 1); hint(L.length ? tr('꾸러미 {0}개를 다시 받았어요.', L.length) : tr('다시 받을 꾸러미가 없어요.'), 3); } else { c.save(); return c.draw(); } c.save(); room(); });
  }

  /* ---------- 가게 화면 ---------- */
  function page() {
    if (!show()) tab = 'day'; $('sTabs').hidden = !show(); $('sTabs').innerHTML = [['day', '오늘의 물건'], ['pack', '꾸러미']].map(([k, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${tr(n)}</button>`).join('');
    const foot = `<button class="btn soft adult" data-sp="adult">${tr('부모님 방')}</button>`;
    if (tab === 'day') return `<h3>${tr('오늘은 별을 조금만 받아요')}<small>${tr('내일은 다른 물건이 와요')}</small></h3><div class="deals">${deals().map(([t, id], i) => { const q = full(t, id), p = cost(t, id, q); return `<button class="item" data-sp="d${i}">${mine(t, id) ? '' : `<em>-${Math.round((1 - p / q) * 100)}%</em>`}${img(t, id)}<span>${nameOf(t, id)}</span><small>${mine(t, id) ? tr('내 것') : tag(p, q)}</small></button>`; }).join('')}</div>${foot}`;
    return `<div class="packs">${Object.entries(PACKS).map(([k, P]) => { const H = P.items; return `<button class="pack" data-sp="${k}" style="--c:${P.card}"><div>${img(...H[0])}${img(...H[1])}</div><span>${tr(P.name)}<small>${S.pack[k] ? tr('내 것') : tr('아홉 가지')}</small></span></button>`; }).join('')}</div>${foot}`;
  }
  return {
    card, page, cost, parents, gate, show, deals, get tab() { return tab; }, set tab(v) { tab = v; }, click(k) { if (k === 'adult') { sfx.pop(); parents(); } else if (k[0] === 'd' && !PACKS[k]) deal(+k.slice(1)); else card(k); },
    // 어른이 정한 만큼 놀면 한 번 쉬자고 한다
    step(dt, open) { if (!S.adult.rest) return; played += dt; if (played > S.adult.rest * 60 && open) { played = 0; sfx.friend(2); modal(`<h2>${tr('조금 쉬었다 할까요?')}</h2><p>${tr('오래 놀았어요. 먼 곳을 보고 기지개를 쭉 켜 봐요!')}</p><button class="btn" data-k="ok">${tr('좋아요')}</button>`, () => { }); } },
  };
}
