// 노래 도감: 놀면서 들은 노래가 음반으로 꽂힌다. 다시 듣고, 마음에 드는 노래를 우리 마을 노래로 정한다
import { SONGS } from './songs.js';
import { DECOS } from '../models.js'; import '../decos.js';
import { tr } from '../lang.js'; import { isOwn } from '../sound.js';
const ALL = Object.keys(SONGS);
export const SONGPRIZE = Object.keys(DECOS).filter(k => /^song:/.test(DECOS[k][3])).map(k => [k, +DECOS[k][3].slice(5)]).sort((a, b) => a[1] - b[1]);
export const disc = id => { const h = ALL.indexOf(id) * 137.5 % 360 | 0; return `<svg class="disc" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#4a3262"/><g fill="none" stroke="#fff" stroke-opacity=".17" stroke-width="1.4"><circle cx="32" cy="32" r="26"/><circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="18"/></g><path d="M9 20A26 26 0 0 1 20 9M55 44A26 26 0 0 1 44 55" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="32" cy="32" r="14" fill="hsl(${h} 82% 72%)"/><path d="M29 38.5V25.5L39 23v12.5" stroke="#4a3262" stroke-width="2.6" fill="none" stroke-linejoin="round"/><ellipse cx="26.4" cy="38.6" rx="3.4" ry="2.7" fill="#4a3262"/><ellipse cx="36.4" cy="35.6" rx="3.4" ry="2.7" fill="#4a3262"/></svg>`; };
// 마을에서 때와 곳에 맞는 노래
const DAY = { fair: ['danube', 'cancan'], lake: ['lake', 'row'], farm: ['farm', 'susan'], plaza: ['forest', 'joy'], homes: ['bounce', 'turk'], picnic: ['minuet', 'spring'], camp: ['star', 'lull'], shop: ['shop'] }, NIGHT = { lake: ['lake', 'moon'], homes: ['moon', 'cozy'], farm: ['farm', 'dusk'], picnic: ['dusk', 'minuet'] };
export function tuneAt(zone, h, mine) { const dark = h >= 18 || h < 5; return dark && NIGHT[zone] || DAY[zone] || (mine ? [mine] : h < 5 || h >= 21 ? ['moon', 'lull', 'star'] : h < 10 ? ['home', 'morn', 'spring'] : h < 18 ? ['home', 'bounce', 'susan'] : ['dusk', 'minuet', 'home']); }
export function makeShelf({ S, modal, sfx, hint, music, playing, thumb, ADV, END, stages, prize, eul, draw, back, save, mine }) {
  const own = () => mine?.()?.songs() || [], got = () => ALL.filter(id => S.songs[id]).length, use = (M, id) => [M.song].flat().includes(id);
  function where(id) { const a = Object.keys(ADV).find(k => use(ADV[k], id)) , e = Object.keys(END).find(k => use(END[k], id)), s = stages.find(q => use(q, id)); return a ? tr('모험 「{0}」에서 들을 수 있어요.', ADV[a].name) : s ? tr('「{0}」에서 들을 수 있어요.', s.name) : e ? tr('「{0}」에서 들을 수 있어요.', END[e].name) : tr({ cozy: '우리 집 안이나 밤의 친구네 골목에서 들려요.', castle: '대장 먹구름을 만나면 들려요.', birthday: '친구 생일잔치에서 들려요.', jig: '호수 방울 대회에서 들려요.', muse: '거북 박물관에서 들려요.', mirror: '숲속 패션쇼에서 들려요.', runway: '숲속 패션쇼에서 들려요.' }[id] || (['moon', 'lull', 'star'].includes(id) ? '밤에 우리 마을에서 들려요.' : id === 'dusk' ? '저녁에 우리 마을에서 들려요.' : '우리 마을을 돌아다니면 들려요.')); }
  function page() {
    const n = got(), next = SONGPRIZE.find(q => q[1] > n), cell = id => `<button class="item ${S.songs[id] ? S.tune === id ? 'on' : '' : 'lock'}" data-song="${id}">${disc(id)}<span>${S.songs[id] ? tr(SONGS[id].name) : '?'}</span></button>`, row = (t, L) => `<h3>${tr(t)} <small>${L.filter(k => S.songs[k]).length}/${L.length}</small></h3>` + L.map(cell).join('');
    return [tr('노래 도감 {0}', `${n}/${ALL.length}`), `<div class="rank">${next ? `<img alt="" data-th="${next[0]}"><b>${DECOS[next[0]][0]}</b><div class="bar"><i style="width:${n / next[1] * 100}%"></i><span>${tr('{0}곡 더 들으면 선물', next[1] - n)}</span></div>` : `<b>${tr('노래 박사가 되었어요!')}</b>`}</div>` + (own().length ? `<h3>${tr('내가 지은 노래')} <small>${own().length}</small></h3>` + own().map(q => `<button class="item ${S.tune === q.id ? 'on' : ''}" data-song="${q.id}">${mine().cover(q.id)}<span>${mine().title(q.id)}</span></button>`).join('') : '') + row('우리 마을 노래', ALL.filter(k => !SONGS[k].by)) + row('오래오래 사랑받은 노래', ALL.filter(k => SONGS[k].by))];
  }
  function card(id) {
    if (isOwn(id)) { sfx.pop(); return mine().card(id, false, () => { back(); draw(); }); }
    if (!S.songs[id]) { sfx.pop(); return hint(where(id), 4); } const q = SONGS[id], mine = S.tune === id; music(id, true);
    modal(`<div class="spin">${disc(id)}</div><h2>${tr(q.name)}</h2><p>${q.by ? tr('지은이: {0}', q.by === 'American folk song' ? tr('미국의 옛 노래') : q.by === 'Irish folk song' ? tr('아일랜드의 옛 노래') : q.by) : tr('숲속 마을 악단이 지었어요.')}</p><div class="row"><button class="btn soft" data-k="${mine ? 'off' : 'mine'}">${tr(mine ? '마을 노래 그만하기' : '우리 마을 노래로')}</button><button class="btn" data-k="ok">${tr('좋아요')}</button></div>`, k => { if (k === 'mine') { S.tune = id; hint(tr('이제 우리 마을에 이 노래가 흘러요!'), 4); } if (k === 'off') S.tune = ''; back(); save(); draw(); });
  }
  // 여러 곡을 들으면 받는 물건
  function gifts() { const q = SONGPRIZE.find(q => q[1] <= got() && !S.gift['song:' + q[1]]); if (!q) return; const name = prize(q[0]); sfx.win(); modal(`<h2>${tr('선물이 왔어요!')}</h2><img alt="" src="${thumb('d', q[0])}"><p>${eul(tr('노래 {0}곡! 선물 「{1}」을 받았어요!', q[1], tr(name)))}</p><p>${tr('마을 꾸미기 상자에 넣어 두었어요.')}</p><button class="btn" data-k="ok">${tr('좋아요')}</button>`, () => { save(); draw(); gifts(); }); }
  // 전축과 축음기는 들어 본 노래를 차례로 튼다
  let at = -1; const nextSong = () => { const L = [...own().map(q => q.id), ...ALL.filter(id => S.songs[id])]; if (!L.length) L.push('home'); at = (at + 1) % L.length; if (L[at] === playing() && L.length > 1) at = (at + 1) % L.length; const id = L[at]; music(id, true); return id; };
  return { page, card, gifts, nextSong, title: id => isOwn(id) ? mine().title(id) : tr(SONGS[id].name) };
}
