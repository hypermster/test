// 계절 광장: 네 가지 색 계절 나무를 누르면 우리 마을의 계절을 고를 수 있다. 아무것도 고르지 않으면 달력을 따라간다
import * as THREE from '../vendor/three.module.min.js';
import { MAT, light } from '../models.js';
import { tr } from '../lang.js';
import { rnd, pick } from '../quest/kit.js';
import { block } from './art.js';
import { ORDER, THEME, byDate, seasonNow } from './season.js';
import { treeGeo, flagGeo } from './seasonart.js';
const { sin, cos, PI } = Math;
export const SNAME = { sp: '봄', su: '여름', au: '가을', wi: '겨울' };
const HELLO = { sp: '봄이 왔어요! 계절 광장에서 연을 날려 봐요.', su: '여름이 왔어요! 계절 광장에서 불꽃놀이를 해 봐요.', au: '가을이 왔어요! 계절 광장에서 낙엽 산에 뛰어들어 봐요.', wi: '겨울이 왔어요! 계절 광장에서 눈싸움을 해 봐요.' };
const FALL = { sp: ['leaf', ['#ffb0ca', '#ffd9e6', '#ffffff']], su: ['leaf', ['#7cc668', '#a4e08a', '#ffd24a']], au: ['leaf', ['#f58a45', '#ffc04a', '#e55d48']], wi: ['puff', ['#ffffff', '#dcecfa', '#c3dcf4']] };
const FLAG = { sp: ['#ff9ec4', '#fff0f6'], su: ['#4fc3e8', '#fff6c9'], au: ['#ff9a3c', '#ffe3a8'], wi: ['#7fb0f0', '#ffffff'] };
// 계절마다 다른 안내 친구의 말
export const FESTSAY = { sp: ['연날리기 한 판 어때?', '계절 나무를 누르면 계절이 바뀌어!', '봄에는 바람이 간질간질해.', '친구 연의 꼬리를 톡 치면 리본이 떨어져!', '꽃향기가 솔솔 나지?'], su: ['불꽃놀이 하러 왔니?', '계절 나무를 누르면 계절이 바뀌어!', '여름에는 수박이 최고야.', '가루 셋을 다 섞으면 어떤 색이 될까?', '네가 그린 그림이 하늘에서 터진대!'], au: ['낙엽 산에 뛰어들어 볼래?', '계절 나무를 누르면 계절이 바뀌어!', '도토리를 많이 모아 두었어.', '낙엽 더미에서 쿨쿨 소리가 나면 깨워 봐!', '낙엽 밟는 소리 들어 봤니?'], wi: ['눈싸움 한 판 어때?', '계절 나무를 누르면 계절이 바뀌어!', '요새 뒤에 귀가 보이면 거기 숨은 거야!', '친구가 굴리는 큰 눈덩이를 눌러 봐!'] };

export function makeFest(c) {
  const { S, hero, sfx, burst, hint, modal, icon } = c; let flags = null, TX = 0, TZ = 0, turnT = 0, to = null, was = '', hello = 0, T = 0;
  function start() {
    const [X, Z] = c.at.fest, W = c.world(), k = seasonNow(S); TX = X + 5.15; TZ = Z - 2.05; turnT = 0; to = null; T = 0;
    const m = light(new THREE.Mesh(treeGeo(), MAT.sway)); m.castShadow = m.receiveShadow = true; m.position.set(TX, 0, TZ); W.add(m); c.hard.push({ x: TX, z: TZ, r: .75 });
    const L = [], g = flagGeo(...FLAG[k]); for (const a of [-2.75, -2.2, -1.62, 1.12, 2.75]) { const x = X + sin(a) * 5.15, z = Z + cos(a) * 5.15; L.push([g, x, z, 0, 1]); c.hard.push({ x, z, r: .25 }); } flags = block(L); W.add(flags);
    c.place({ id: 'season', x: TX, z: TZ + 2.1, r: 2, y: 3, tx: TX, tz: TZ, h: 4.1, hit: 1.75, name: '계절 나무', label: '계절 바꾸기', icon: 'flower', run: choose });
    hello = S.saw && S.saw !== k || !S.saw && Object.keys(S.dex).length ? 6.5 : 0; if (!hello) S.saw = k;
  }
  function choose() {
    if (to) return; sfx.pop(); const now = seasonNow(S), real = byDate(), auto = !THEME[S.season];
    modal(`<h2>${tr('계절 나무')}</h2><p>${tr('우리 마을을 어떤 계절로 할까요?')}</p><div class="four">${ORDER.map(k => `<button data-k="${k}" class="${k === now ? 'on' : ''}"><img alt="" src="${c.thumb('se', k)}"><span>${tr(SNAME[k])}</span>${k === real ? `<i>${tr('지금 계절')}</i>` : ''}</button>`).join('')}</div>${auto ? `<p class="sit2">${tr('지금은 달력을 따라 저절로 바뀌고 있어요.')}</p>` : ''}<div class="row"><button class="btn soft" data-k="x">${tr('닫기')}</button>${auto ? '' : `<button class="btn" data-k="auto">${tr('달력 따라가기')}</button>`}</div>`, k => { if (k === 'auto') set(''); else if (THEME[k]) set(k); });
  }
  function set(k) {
    const old = seasonNow(S), next = k || byDate(); S.season = k === byDate() ? '' : k; S.saw = next; c.save(); if (next === old) { sfx.soft(76); if (!k) hint(tr('이제 달력을 따라 계절이 바뀌어요.'), 3); return; }
    was = old; to = next; turnT = 0; c.stopWalk(); hero.cheer = 1.4; hero.a = PI; sfx.bloom();
  }
  function step(dt, now, open) {
    T += dt; if (hello > 0 && open && !c.busy() && (hello -= dt) <= 0) { hello = 0; S.saw = seasonNow(S); hint(tr(HELLO[S.saw]), 5); sfx.twinkle(); c.save(); }
    if (to) { turnT += dt; const [s, col] = FALL[to]; if (Math.random() < dt * 40) { const a = rnd(6.28), r = rnd(1, 3.2 + turnT * 4); burst(TX + sin(a) * r, rnd(2.4, 5), TZ + cos(a) * r, 3, s, col, 2.4, .2); } if (turnT > 1.15) { to = null; c.reseason(); } }
  }
  return { skip: () => { hello = 0; }, start, step, choose, set, near: () => null, get flags() { return flags; }, get busy() { return !!to; }, tap: () => !!to, press: () => [], stop() { to = null; flags = null; } };
}
