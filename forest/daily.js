// 오늘의 사건: 마당에 나온 친구가 날마다 새 사건을 들고 온다. 풀면 도장 하나, 일곱 개마다 특별한 선물. 빠진 날이 있어도 도장은 그대로 남는다.
import { SCR } from './size.js';
import { wideOf } from './quest/kit.js';
import { CASES } from './quest/case.js';
const GIFT = ['k_lamp', 'k_board', 'k_desk', 'k_tent'], LV = [2, 1, 2, 3, 1, 2, 3], WIN = 20;
export const dayNo = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5);
export function makeDaily(c) {
  const { S, $, icon, tr, hero, sfx } = c, D = S.daily ??= { d: 0, n: 0 }; let a = null, on = 0, seen = 0, low = 1e4, lowT = 0;
  const no = () => dayNo(), done = () => D.d === no(), rnd = k => { let x = Math.imul(no() + k * 977, 0x9e3779b1) >>> 0; x ^= x >>> 15; return Math.imul(x, 0x85ebca6b) >>> 0; };
  const open = () => Object.keys(S.dex).length > 0 || Object.values(S.adv).some(q => q.s.some(Boolean)), today = () => ({ seed: rnd(1) % 1e9 + 1, n: (no() * 5 + Math.floor(no() / CASES.length)) % CASES.length }), who = () => { const L = Object.keys(S.dex).filter(k => c.names[k]); if (a?.kind) return a.kind; const i = L.length ? rnd(2) % L.length : 0, k = L[i] || 'puppy'; return k !== S.mate ? k : L[(i + 1) % L.length] !== k && L[(i + 1) % L.length] || (k === 'puppy' ? 'rabbit' : 'puppy'); }, lv = () => Math.min(LV[new Date().getDay()], S.adv.case?.lv || 1);
  const next = () => GIFT[Math.floor(D.n / 7)], row = (fresh = false) => { const n = fresh ? (D.n - 1) % 7 + 1 : D.n % 7; return `<div class="stamps">${Array.from({ length: 7 }, (_, k) => `<i class="${k < n ? 'on' : ''}${fresh && k === n - 1 ? ' new' : ''}">${icon(k === 6 ? 'star' : 'paw')}</i>`).join('')}</div>`; };
  const prize = () => next() ? `<p class="gift"><img alt="" src="${c.thumb('d', next())}">${tr('도장 일곱 개를 모으면 「{0}」 선물!', tr(c.DECOS[next()][0]))}</p>` : `<p>${tr('도장 일곱 개를 모으면 별 100개!')}</p>`;
  function card() {
    const k = who(), t = done(); sfx.pop();
    c.modal(`<h2>${tr('오늘의 사건')}</h2><div class="call"><img alt="" src="${c.thumb('a', k)}"><p>${t ? tr('오늘 사건은 풀었어! 내일 또 부탁해!') : tr(CASES[today().n][0]) + ' ' + tr('같이 찾아 줄래?')}</p></div>${row()}${prize()}<div class="row"><button class="btn soft" data-k="x">${tr('다음에 할래요')}</button><button class="btn" data-k="${t ? 'more' : 'go'}">${t ? tr('다른 사건 풀기') : tr('출발!')}</button></div>`, q => { if (q === 'go') c.play(lv(), today()); else if (q === 'more') c.play(Math.min(3, S.adv.case?.lv || 1), null); });
  }
  return {
    card, done, open, today, who, lv, get a() { return a; }, get skip() { return a?.kind; },
    // 마당: 길가에 서서 부른다. 꾸미기 물건과 겹치지 않는 자리를 고른다
    start() {
      a = null; if (!open() || done()) return; const k = who(), at = [[2.1, 5.2], [-2.1, 5.2], [2.2, 7], [-2.2, 7], [2.6, 3.4], [-2.6, 3.4]], free = at.find(([x, z]) => S.deco.every(d => Math.hypot(d.x - x, d.z - z) > 1.5)) || at[0], here = c.world(), come = () => { if (c.world() !== here) return; a = c.addAnimal(k, ...free); a.a = Math.atan2(-free[0], 6); a.tag = c.bubble(`<b>!</b>${tr('큰일 났어! 도와줘!')}`); a.tag.classList.add('sos'); a.tag.setAttribute('role', 'button'); a.tag.onclick = card; on = 0; seen = 0; };
      c.loaded([k]) ? come() : c.need([k]).then(come);
    },
    stop() { a = null; },
    near(e) { if (!a) return false; const p = c.groundAt(e), q = c.project(a.x, .8, a.z); return !!p && Math.hypot(p.x - a.x, p.z - a.z) < 1.1 || !!q && Math.hypot(q[0] - e.clientX, q[1] - e.clientY) < 44; },
    solid: () => a ? [{ x: a.x, z: a.z, r: .55 }] : [],
    step(dt, show, solo) { if (!a) return; a.m.visible = !solo; const d = Math.hypot(hero.x - a.x, hero.z - a.z); if (d < 6) c.turn(a, Math.atan2(hero.x - a.x, hero.z - a.z), dt * 5); if ((on -= dt) < 0) { on = d < 2.2 ? 2.4 : 1.5; c.jump(a); if (d < 2.2 && !seen) { seen = 1; sfx.friend(2); } } a.moving = false; c.drawAnimal(a, dt); const p = show && c.project(a.x, 1.9 + a.hop, a.z); a.tag.hidden = !(p && p[2]); if (!a.tag.hidden) { const w = wideOf(a.tag) / 2 + 8; let x = Math.max(w, Math.min(SCR.w - w, p[0])), y = Math.max(110, p[1]);
      /* 주인공 얼굴을 가리면 옆으로 비키고, 옆에 자리가 없으면 친구 발밑으로 내려간다 */
      const u = c.project(hero.x, 2.35, hero.z), v = c.project(hero.x, 1.15, hero.z), f = (v[1] - u[1]) * .5; if (Math.abs(x - u[0]) < w + f && y > u[1] && y - 44 < v[1]) { const sx = u[0] + (a.x < hero.x ? -1 : 1) * (w + f + 2); if (sx >= w && sx <= SCR.w - w) x = sx; else y = c.project(a.x, 0, a.z)[1] + 54; }
      /* 아래쪽 큰 단추 뒤로 숨지 않게 그 위에서 멈춘다 */
      if ((lowT -= dt) < 0) { lowT = .3; low = Math.min(...['bGo', 'act'].map(k => { const e = $(k); return e.offsetParent || e.offsetWidth ? e.getBoundingClientRect().top - 8 : 1e4; })); } y = Math.min(y, low);
      a.tag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } },
    // 사건을 풀고 난 화면에 붙는 도장
    solve() {
      if (done()) return ''; D.d = no(); D.n++; let more = ''; c.addStars(WIN); if (D.n % 7 === 0) { const k = GIFT[D.n / 7 - 1]; if (k) { S.store[k] = (S.store[k] || 0) + 1; S.gift[c.DECOS[k][3]] = 1; more = `<img alt="" src="${c.thumb('d', k)}"><p>${tr('도장 일곱 개! 「{0}」 선물을 받았어요!', tr(c.DECOS[k][0]))}<br>${tr('마을 꾸미기 상자에 넣어 두었어요.')}</p>`; } else { c.addStars(100); more = `<p>${tr('도장 일곱 개! 별 100개를 받았어요!')}</p>`; } } c.save(); return `<p class="day">${tr('오늘의 사건 해결! 별 {0}개 더!', WIN)}</p>${row(true)}${more}`;
    },
    book: () => open() ? `<button class="book day" data-ch="day"><img alt="" src="assets/quest_case.jpg"><span><small>${done() ? tr('내일 또 만나요') : tr('오늘의 사건')}</small>${tr('꼬마 탐정')}${row()}</span></button>` : '',
  };
}
