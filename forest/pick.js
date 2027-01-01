// 모험 고르는 화면: 오늘의 모험, "뭐 하고 놀까?" 방울 셋, 종류별로 보기, 좋아하는 모험, 여러 모험을 하면 받는 선물
import { DECOS } from './models.js';
// 종류: [단추 글, 제목, 단추 그림, 들어 있는 모험]
export const SORTS = {
  run: ['달리기', '씽씽 달리고 날아요', 'sled', 'sled jump fly kart coaster whale still'],
  think: ['생각', '곰곰이 생각해요', 'globe', 'train room case echo popup globe domino yut flow crayon show'],
  hand: ['솜씨', '내 솜씨를 보여 줘요', 'bake', 'bake cake shop song snow star pop golf'],
  quest: ['탐험', '두근두근 탐험해요', 'sea', 'dig sea bean balloon maze'],
  help: ['도와주기', '친구를 도와줘요', 'vet', 'vet herd bath fish night'],
};
/* 단추 그림에서 크게 보여 줄 곳 */
const EYE = { sled: '52% 73%', globe: '76% 38%', bake: '97% 85%', sea: '97% 3%', vet: '41% 45%', splash: '100% 15%', doodle: '87% 0', puppet: '70% 38%', fly: '18% 22%' };
for (const k in SORTS) SORTS[k][3] = SORTS[k][3].split(' ');
export const TRIPS = Object.keys(DECOS).filter(k => /^trip:/.test(DECOS[k][3])).map(k => [k, +DECOS[k][3].slice(5)]).sort((a, b) => a[1] - b[1]);
export function makePick(c) {
  const { S, $, ADV, tr, icon, sfx } = c, all = Object.keys(ADV), mix = L => L.map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]), body = $('sBody');
  let at = 'now', shown = [];
  const best = k => Math.max(0, ...(S.adv[k]?.s || [0])), sum = k => (S.adv[k]?.s || []).reduce((a, b) => a + b, 0), done = k => best(k) > 0, trips = () => all.filter(done).length, fav = () => all.filter(k => S.fav?.[k]), sort = k => Object.keys(SORTS).find(q => SORTS[q][3].includes(k)) || 'duo', duos = () => all.filter(k => ADV[k].duo);
  // 새로 받을 선물. 한꺼번에 여러 개가 밀려 있어도 하나씩 준다
  const due = () => TRIPS.find(q => q[1] <= trips() && !S.gift['trip:' + q[1]]), next = () => TRIPS.find(q => !S.gift['trip:' + q[1]]);
  const card = k => { const M = ADV[k], b = best(k), t = c.isToday(k); return `<button class="card adv" data-a="${k}" style="background:${M.card}"><img alt="" loading="lazy" src="assets/quest_${k}.jpg">${t && !c.dayDone() ? `<em>${tr('오늘은 별 두 배')}</em>` : S.adv[k] ? '' : `<em>${tr('새 모험')}</em>`}${S.fav?.[k] ? `<i class="fv">${icon('heart')}</i>` : ''}<span>${M.name}<small>${M.line}</small><div class="badges">${[1, 2, 3].map(q => icon('star', q <= b ? 'on' : '')).join('')}</div></span></button>`; };
  const head = (t, n) => `<h3>${tr(t)}${n ? `<small>${n}</small>` : ''}</h3>`, group = k => { const L = SORTS[k][3]; return head(SORTS[k][1], `${L.filter(done).length}/${L.length}`) + L.map(card).join(''); };
  const duoRow = () => head('둘이 한 화면에서', tr('휴대폰 하나로 같이 놀아요')) + `<div class="trio${duos().length === 4 ? ' four' : ''}">${duos().map(k => `<button class="card adv end two" data-w="${k}" style="background:${ADV[k].card}"><img alt="" loading="lazy" src="assets/quest_${k}.jpg"><span>${ADV[k].name}<small>${tr('둘이서!')}</small></span></button>`).join('')}</div>`;
  const endRow = () => head('끝없는 도전', tr('어디까지 갈 수 있을까요?')) + `<div class="trio four">${c.ends(false)}</div>`, makeRow = () => head('내 마음대로 만들기') + `<div class="trio two"><button class="card adv end big" data-a="flow" data-lv="4" style="background:${ADV.flow.card}"><img alt="" src="assets/quest_flow_4.jpg"><span>${ADV.flow.plus.name}<small>${tr('파고, 쌓고, 물을 흘려요')}</small></span></button>${c.ends(true)}</div>`;
  const three = () => { const left = L => L.filter(k => !shown.includes(k)); if (left(all).length < 3) shown = shown.slice(-6); const out = [], add = L => { const k = mix(left(L)).find(k => !out.some(o => sort(o) === sort(k))); if (k) out.push(k); }; add(all.filter(k => !done(k))); add(all.filter(k => done(k) && sum(k) < 9)); for (let n = 0; out.length < 3 && n < 9; n++) add(all.filter(k => !out.includes(k))); for (const k of mix(all)) if (out.length < 3 && !out.includes(k)) out.push(k); shown.push(...out); return mix(out); };
  const trip = () => { const n = trips(), q = next(); return `<div class="rank trip">${q ? `<img alt="" data-th="${q[0]}"><b>${tr(DECOS[q[0]][0])}</b><u>${icon('flower')}${n}/${all.length}</u><div class="bar"><i style="width:${Math.min(100, n / q[1] * 100)}%"></i><span>${tr('모험 {0}가지 더 하면 선물', Math.max(1, q[1] - n))}</span></div>` : `<b>${tr('모든 모험을 해낸 모험왕!')}</b><u>${icon('flower')}${n}/${all.length}</u>`}</div>`; };
  function nowPage() {
    const t = c.today(), M = ADV[t], d = c.dayDone(), fresh = all.filter(k => !done(k)), L = fresh.length ? fresh.slice(0, 4) : all.filter(k => sum(k) < 9).sort((a, b) => sum(a) - sum(b)).slice(0, 4), pic = ['whale', 'popup', 'bath', 'fly'].filter(k => k !== t).slice(0, 3);
    return `<div class="duet"><button class="card adv tday" data-a="${t}" style="background:${M.card}"><img alt="" src="assets/quest_${t}.jpg"><em>${tr(d ? '내일 또 만나요' : '오늘은 별 두 배')}</em><span><small>${tr('오늘의 모험')}</small>${M.name}</span></button><button class="card wht" data-pk="what"><i class="bubs">${pic.map(k => `<u><img alt="" src="assets/quest_${k}.jpg"></u>`).join('')}</i><span><small>${tr('방울을 톡!')}</small>${tr('뭐 하고 놀까?')}</span></button></div>${trip()}<div class="books">${c.books()}</div>${L.length ? head(fresh.length ? '아직 안 해 본 모험' : '별을 더 모아 봐요') + L.map(card).join('') : ''}`;
  }
  const page = () => at === 'now' ? nowPage() : at === 'fav' ? head('내가 좋아하는 모험') + fav().map(card).join('') : at === 'duo' ? duoRow() : at === 'end' ? endRow() : at === 'make' ? makeRow() : at === 'all' ? Object.keys(SORTS).map(group).join('') + head('둘이 한 화면에서', `${duos().filter(done).length}/${duos().length}`) + duos().map(card).join('') : group(at);
  const chips = () => [['now', '오늘', `quest_${c.today()}`], ...Object.keys(SORTS).map(k => [k, SORTS[k][0], 'quest_' + SORTS[k][2], SORTS[k][3].some(q => !done(q))]), ['duo', '둘이서', 'quest_splash', duos().some(q => !done(q))], ['end', '끝없이', 'quest_doodle'], ['make', '만들기', 'quest_puppet'], ...(fav().length ? [['fav', '내 하트', '']] : []), ['all', '모두', 'quest_fly']];
  const row = () => `<div class="kinds" role="tablist">${chips().map(([k, n, p, dot]) => `<button data-pk="${k}" role="tab" aria-selected="${k === at}" class="${k === at ? 'on' : ''}"><i>${p ? `<img alt="" src="assets/${p}.jpg" style="${EYE[p.slice(4)] ? 'transform-origin:' + EYE[p.slice(4)] : 'transform:scale(1.2)'}">` : icon('heart')}</i>${dot ? '<b></b>' : ''}<span>${tr(n)}</span></button>`).join('')}</div>`;
  const center = (soft = true) => { const r = body.querySelector('.kinds'), b = r?.querySelector('.on'); if (b) r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: soft ? 'smooth' : 'auto' }); };
  // 방울 셋: 해 볼 만한 것 셋을 골라 띄우고, 하나를 톡 터뜨리면 그 모험이 열린다
  function what() {
    const L = three(); sfx.puff(); c.modal(`<h2>${tr('뭐 하고 놀까?')}</h2><p>${tr('마음에 드는 방울을 톡 터뜨려요!')}</p><div class="blow">${L.map((k, i) => `<button class="bb b${i}" data-go="${k}" aria-label="${ADV[k].name}"><i><img alt="" src="assets/quest_${k}.jpg"></i><span>${ADV[k].name}</span></button>`).join('')}</div><div class="row"><button class="btn soft" data-k="x">${tr('다음에 할래요')}</button><button class="btn sun" data-k="more">${tr('다른 방울 불기')}</button></div>`, k => k === 'more' && what());
    const m = $('modal'), old = m.onclick; let hit = 0; m.onclick = e => { const b = e.target.closest('[data-go]'); if (hit) return; if (!b) return old(e); hit = 1; b.classList.add('pop'); sfx.pop(); setTimeout(() => { if (!m.hidden && m.contains(b)) c.open(b.dataset.go); }, 330); };
  }
  return {
    SORTS, sort, trips, get at() { return at; },
    html: () => row() + page(),
    // 화면을 그린 다음: 밀린 선물을 준다
    ready(x) { const r = body.querySelector('.kinds'); if (x === undefined) center(false); else r.scrollLeft = x; if ($('modal').hidden) this.gifts(); },
    show(k = 'now') { at = k === 'fav' && !fav().length ? 'now' : k; },
    click(k) { if (k === 'what') return what(); if (k === at) return; this.show(k); sfx.pop(); const r = body.querySelector('.kinds'); r.querySelectorAll('button').forEach(b => { const on = b.dataset.pk === at; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); while (r.nextSibling) r.nextSibling.remove(); r.insertAdjacentHTML('afterend', page()); c.lazy(body); center(); body.scrollTop = 0; },
    gifts() { const q = due(); if (!q) return; const name = c.prize(q[0]); sfx.win(); c.modal(`<h2>${tr('선물이 왔어요!')}</h2><img alt="" src="${c.thumb('d', q[0])}"><p>${c.eul(tr('모험 {0}가지! 「{1}」을 받았어요!', q[1], tr(name)))}</p><p>${tr('마을 꾸미기 상자에 넣어 두었어요.')}</p><button class="btn" data-k="ok">${tr('좋아요')}</button>`, () => { c.save(); c.draw(); }); c.save(); },
    // 모험이 끝난 화면에 붙는 선물 한 줄
    solve() { const q = due(); if (!q) return ''; const name = c.prize(q[0]); c.save(); return `<div class="next gotp"><img alt="" src="${c.thumb('d', q[0])}"><span><small>${tr('모험 {0}가지 선물!', q[1])}</small>${tr(name)}</span></div>`; },
    // 좋아하는 모험 표시: 모험 카드 오른쪽 위의 하트
    heart: id => `<button class="hb ${S.fav?.[id] ? 'on' : ''}" type="button" data-h="${id}" aria-pressed="${!!S.fav?.[id]}" aria-label="${tr('좋아하는 모험')}">${icon('heart')}</button>`,
    wire() { const b = $('modal').querySelector('.hb'); if (!b) return; b.onclick = e => { e.stopPropagation(); const id = b.dataset.h, f = S.fav ??= {}; if (f[id]) delete f[id]; else f[id] = 1; const on = !!f[id]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (on) sfx.friend(3); else sfx.pop(); c.save(); if (at === 'fav' && !fav().length) at = 'now'; if (body.querySelector('.kinds')) c.draw(true); }; },
  };
}
