// 「아기와 첫나들이」: 다 키운 아기 하나가 마을을 아장아장 따라다닌다. 처음 보는 것 앞에서 "저건 뭐예요?" 하고 물으면, 그림을 골라 낱말을 가르쳐 주고 한 글자씩 같이 말해 본다
import { kidLook } from '../pets.js';
import { SCR } from '../size.js';
import { DECOS } from '../models.js';
import { gape } from '../mouth.js';
import { tr } from '../lang.js';
import { rnd, clamp, pick, shuffle, RAIN } from '../quest/kit.js';
import { timeNow } from './hours.js';
import { festKit, fitView, prizesOf } from './festkit.js';
import { standing } from './hand.js';
import { DREAM } from './dolrule.js';
const { sin, cos, hypot, atan2, min, max, abs, PI, random } = Math, K0 = .7, PAY = 5, FULL = 40, PINKS = ['#ff8fb0', '#ffd0de', '#ffd24a'];
const HEAD = { rabbit: 1.75, bear: 1.5, penguin: 1.6, sheep: 1.55, duck: 1.45, hamster: 1.45, cat: 1.5, fox: 1.5, puppy: 1.4, hedgehog: 1.15, seal: 1.35, squirrel: 1.5, deer: 1.7, turtle: 1.15, unicorn: 1.7 };
/* 낱말 열둘. pic: 그림, word: 낱말(· 은 끊어 말하는 자리), ask: 아기가 묻는 말, yes: 배운 다음에 하는 말
   s: 서는 자리, r: 묻기 시작하는 거리, see: 사진에 같이 담을 것 [x, 높이, z] (서는 자리에서) */
export const WORDS = {
  lake: { pic: ['mk', 'fish'], word: '호·수', ask: '반짝반짝 물이 아주 많아요! 저건 뭐예요?', yes: '물고기야, 안녕!', at: A => [A.lake[0] + 3.4, A.lake[1] + 11.6], r: 6, see: [-2, 1, -7], up: .2 },
  farm: { pic: ['mk', 'crop'], word: '텃·밭', ask: '흙에서 초록 잎이 쏙쏙 나왔어요! 저긴 어디예요?', yes: '당근아, 쑥쑥 자라!', at: A => [A.farm[0], A.farm[1] + 7.6], r: 5, see: [0, .3, -9.5], up: .36 },
  wheel: { pic: ['mk', 'wheel'], word: '관·람·차', ask: '커다란 바퀴가 빙글빙글 돌아요! 저건 뭐예요?', yes: '나도 빙글빙글!', at: (A, c) => { const [x, z] = c.wheelAt(); return [x + 1.7, z + 4.5]; }, r: 5, see: [-1, 5.6, -5.2] },
  stage: { pic: ['mk', 'mask'], word: '극·장', ask: '커튼이 달린 커다란 곳이에요! 저긴 어디예요?', yes: '나도 춤출래요!', at: A => [A.stage[0], A.stage[1] + 5.4], r: 3.4, see: [0, 3.4, -5] },
  bell: { pic: ['mk', 'bell'], word: '종·', ask: '크고 동그란 게 매달려 있어요! 저건 뭐예요?', yes: '댕, 댕, 댕!', at: A => [A.bell[0] + 1.5, A.bell[1] + 3.5], r: 4, see: [-1.2, 3.6, -4.4] },
  soup: { pic: ['mk', 'pot'], word: '가·마·솥', ask: '김이 모락모락 나요! 저건 뭐예요?', yes: '맛있는 냄새가 나요!', at: A => [A.soup[0], A.soup[1] + 4.6], r: 3.4, see: [0, 3, -4.6] },
  post: { pic: ['mk', 'mail'], word: '우·체·국', ask: '편지 그림이 있는 집이에요! 저긴 어디예요?', yes: '나도 편지 쓸래요!', at: A => [A.post[0], A.post[1] + 4.4], r: 3, see: [0, 3.2, -4] },
  camp: { pic: ['d', 'tent'], word: '텐·트', ask: '세모난 작은 집이에요! 저건 뭐예요?', yes: '같이 코 자요!', at: A => [A.camp[0] + .3, A.camp[1] + 4.2], r: 3.6, see: [-1, 2.4, -5] },
  rain: { sky: 'rain', word: '비·', ask: '하늘에서 물방울이 톡톡 떨어져요! 이건 뭐예요?', yes: '톡톡톡, 간지러워요!', see: [0, 3.2, -3] },
  wind: { sky: 'gale', word: '바·람', ask: '귀가 살랑살랑해요! 누가 후 불었어요?', yes: '후우, 시원해요!', see: [0, 3.2, -3] },
  bow: { sky: 'bow', word: '무·지·개', ask: '하늘에 알록달록 다리가 생겼어요! 저건 뭐예요?', yes: '일곱 가지 색이에요!', at: () => [0, 7.4], r: 8, see: [0, 7.6, -16] },
  star: { sky: 'night', word: '별·', ask: '까만 하늘이 반짝반짝해요! 저건 뭐예요?', yes: '별아, 잘 자!', see: [0, 5, -4] },
};
/* 겨울에는 비 대신 함박눈이 온다 */
const SNOW = { sky: 'snow', word: '함·박·눈', ask: '하늘에서 하얀 솜이 내려와요! 이건 뭐예요?', yes: '앗, 차가워요! 헤헤.', see: [0, 3.2, -3] };
export const ALLW = Object.keys(WORDS), parts = s => { const L = s.split('·').filter(Boolean); return L.length > 1 ? L : [L[0], L[0]]; }, plain = s => s.replace(/·/g, /[a-z]/i.test(s) ? '\u00ad' : /[ぁ-ヿ]/.test(s) ? '\u200b' : '').replace(/\u00ad /g, ' ');
export const wordsOf = S => Object.values(S.baby?.done || {}).reduce((n, q) => n + Object.keys(q.w || {}).length, 0);

export function makeOuting(c) {
  const { S, hero, sfx, burst, hint, icon, turn, project, jump } = c, kit = festKit(c, { key: 'outing', title: '', fields: [], pics: [], pay: [0] });
  let Q = null, ask = 0, live = false, T = 0, t = 0, st = 'off', path = [], still = 0, cur = '', until = 0, next = 0, look = 0, heard = {}, p = null, at = [0, 0], cards = [], syl = [], si = 0, open = 0, idle = 0, cam = null, far = 0, spot = null, spotT = 0, chatT = 40, ran = 0, wrong = 0, one = false;
  const D = () => { const d = S.baby ??= { n: 0, w: 0, open: 0, m: {} }; d.done ??= {}; return d; }, my = k => D().done[k]?.w || {}, tall = () => SCR.w < SCR.h, $b = q => kit.box?.querySelector(q), alive = () => st !== 'off', bodyName = k => tr(D().done[k]?.name || '아기');
  const W1 = k => k === 'rain' && c.sky?.wx?.kind === 'snow' ? SNOW : WORDS[k], wordOf = (k, v) => tr((v === 2 ? SNOW : WORDS[k]).word), pic = (q, v) => { const o = v === 2 ? SNOW : q; return o.sky ? `<i class="airp a_${o.sky}"></i>` : `<img alt="" src="${c.thumb(...o.pic)}">`; };
  const say = (s, l = 2.4) => { if (Q) kit.talk(Q, s, l); };

  /* ---------- 데리고 나오기, 데려다주기 ---------- */
  function start() { live = true; Q = null; ask = 0; st = 'off'; cur = ''; path = []; next = T + 5; heard = {}; chatT = T + 40; }
  function drop() { if (!Q) return; Q.tag.remove(); Q.b.m.removeFromParent(); c.free(Q.b.m); Q = null; cur = ''; }
  function stop() { if (alive()) { shutUi(); kit.lose(); } kit.forget(); drop(); live = false; st = 'off'; }
  const beside = () => { const b = Q.b, s = hero.a; b.x = hero.x + cos(s) * .95 - sin(s) * .3; b.z = hero.z - sin(s) * .95 - cos(s) * .3; b.a = hero.a; b.roll = 0; path = []; spot = null; };
  function load(k) {
    ask = k; const w0 = c.world(); c.need([k]).then(() => { if (ask !== k) return; ask = 0; if (!live || c.world() !== w0 || D().out !== k || Q) return; const b = c.addAnimal(k, hero.x, hero.z, { look: kidLook(D().done[k], k.length % 5) }); b.k = .01; Q = { b, k, tag: kit.tag(), say: 0, on: 0, v: 0 }; beside(); }).catch(() => { ask = 0; next = T + 20; });
  }
  function join(k) { if (!D().done[k]) return; const d = D(); d.out = k; drop(); ask = 0; heard = {}; next = T + 6; c.baby().again(); c.save(); sfx.cheer(); hero.cheer = 1; hint(tr('{0} 나들이를 따라와요! 처음 보는 곳에 가면 이름을 가르쳐 주세요.', bodyName(k)), 5); }
  function part() { const k = D().out; D().out = ''; if (Q) { burst(Q.b.x, .7, Q.b.z, 9, 'heart', PINKS, 2.2, .13); sfx.friend(2); } drop(); c.baby().again(); c.save(); if (k) hint(tr('{0} 마음 나무 아래로 돌아갔어요.', bodyName(k)), 3.4); }

  /* ---------- 낱말 수첩 ---------- */
  function page(k) {
    const q = D().done[k]; if (!q) return; const w = my(k), n = Object.keys(w).length, out = D().out === k, g = prizesOf('word').find(g => !S.gift[DECOS[g[0]][3]]);
    c.modal(`<h2>${bodyName(k)}</h2><div class="bnow"><img alt="" src="${c.thumb('a', k, 0, kidLook(q, k.length % 5))}"><div><b>${tr('배운 낱말 {0}/{1}', n, ALLW.length)}</b>${kit.stars(q.n3 || 1)}</div></div><button class="dban" data-k="dol"><img alt="" src="${c.thumb('d', 'd_dtab')}"><b>${q.dream ? tr('꿈: {0}', tr(DREAM[q.dream][0]).replace(/\u00ad/g, '')) : tr('첫 생일 돌잔치')}</b><span>${tr(q.dream ? '다시 열기' : '열기')}</span></button><div class="wbook">${ALLW.map(j => w[j] ? `<i>${pic(WORDS[j], w[j])}<span>${plain(wordOf(j, w[j]))}</span></i>` : `<i class="no">${pic(WORDS[j])}<span>?</span></i>`).join('')}</div>${g ? `<p class="sit2">${tr('낱말을 {0}개 더 가르쳐 주면 선물 「{1}」!', max(1, g[1] - wordsOf(S)), tr(DECOS[g[0]][0]))}</p>` : ''}<div class="row"><button class="btn soft" data-k="x">${tr('닫기')}</button><button class="btn soft" data-k="wear">${icon('dress')}${tr('옷')}</button><button class="btn" data-k="${out ? 'home' : 'out'}">${tr(out ? '집에 데려다주기' : '같이 나들이 가기')}</button></div>`, a => { if (a === 'out') join(k); else if (a === 'wear') c.dressKid(k, bodyName(k), () => { if (Q?.k === k) c.dressPet(Q.b.m, k, kidLook(q, k.length % 5)); c.baby().again(); }); else if (a === 'home') part(); else if (a === 'dol') c.dol().card(k); });
  }

  /* ---------- 처음 보는 것을 알아보기 ---------- */
  const sees = k => { const q = WORDS[k], kind = c.sky?.wx?.kind; if (k === 'rain') return kind === 'rain' || kind === 'snow'; if (k === 'wind') return kind === 'wind'; if (k === 'star') return timeNow(S) === 'night' && kind !== 'rain' && kind !== 'snow'; if (k === 'bow' && kind !== 'bow') return false; const [x, z] = q.at(c.at, c); return hypot(hero.x - x, hero.z - z) < q.r; };
  /* 하늘을 볼 때는 앞(카메라 쪽)이 트여 있어야 한다 */
  const clear = () => c.hard.every(q => q.r < .7 || !(abs(q.x - hero.x) < q.r + 1.5 && q.z > hero.z - 2 && q.z - hero.z < 8.5)) && c.spots.every(q => hypot(q.x - hero.x, q.z - hero.z) > 3.4);
  function watch(dt) {
    if ((look -= dt) > 0) return; look = .25; const w = my(Q.k); let k = ''; for (const j of ALLW) if (!w[j] && sees(j) && (WORDS[j].at || still > 1 && clear())) { k = j; break; }
    /* 이미 배운 곳을 지나면 신나서 이름을 외친다 */
    if (!k && !(Q.say > 0)) for (const j of ALLW) if (w[j] && WORDS[j].at && (heard[j] || 0) < T && sees(j)) { heard[j] = T + 90; say(tr('{0}!', plain(wordOf(j, w[j]))), 2); Q.b.joy = 1; jump(Q.b); sfx.giggle(random() * 6 | 0); break; }
    if (cur && !sees(cur)) cur = ''; if (!k) return; if (k === cur && T < next) { if (!(Q.say > 0)) { Q.tag.innerHTML = '?'; Q.say = 1.2; } return; } if (k !== cur && T < next - 36) return; cur = k; until = T + 9; next = T + 48; const b = Q.b; say(tr(W1(k).ask), 5); jump(b); b.joy = .5; sfx.friend(3); burst(b.x, 1.3, b.z, 4, 'star', ['#ffd24a', '#fff3b8'], 1.8, .13);
  }

  /* ---------- 졸졸 따라오기 ---------- */
  function follow(dt) {
    const b = Q.b, d = hypot(b.x - hero.x, b.z - hero.z), pal = c.mate?.(), wet = hypot(hero.x - c.at.lake[0], hero.z - c.at.lake[1]) < 9.4; if (d > 20) beside(); b.moving = false;
    if (!path.length || hypot(hero.x - path[0][0], hero.z - path[0][1]) > .25) { path.unshift([hero.x, hero.z]); if (path.length > 50) path.pop(); }
    if (cur && T < until && still > .2) { const q = W1(cur), g = q.at?.(c.at, c); if (g && d < 3.4) { turn(b, atan2(g[0] + q.see[0] - b.x, g[1] + q.see[2] - b.z), dt * 6); return; } if (!g) { turn(b, atan2(hero.x - b.x, hero.z - b.z), dt * 6); return; } }
    if (still < .3) {
      spot = null; ran += dt; const big = (c.big() - 1) * 3, i = min(path.length - 1, (wet ? 5 : 3) + Math.round(big / .25)), q = path[i], o = path[max(0, i - 2)], l = hypot(o[0] - q[0], o[1] - q[1]) || 1, s = wet ? 0 : pal ? 1 : .8, gx = q[0] - (o[1] - q[1]) / l * s, gz = q[1] + (o[0] - q[0]) / l * s, e = hypot(gx - b.x, gz - b.z);
      if (e > .2 && d > .75) c.goto(b, gx, gz, clamp(e * 3.6, 2, 14), dt); else turn(b, hero.a, dt * 6);
    } else {
      if (ran > 6 && !(Q.say > 0) && random() < .5) say(tr(pick(['헤헤, 달리기 재밌어요!', '아장아장, 다 왔다!', '나 잘 따라왔죠?'])), 2); ran = 0;
      if (wet || Q.say > 0 && d < 2) { turn(b, atan2(hero.x - b.x, hero.z - b.z), dt * 6); if (wet && d > 1.5) c.goto(b, hero.x, hero.z, 3, dt); }
      else { if (!spot || (spotT -= dt) < 0) { const s = spot ? (random() < .3 ? -1 : 1) * (b.x < hero.x ? -1 : 1) : b.x < hero.x ? -1 : 1; spot = [hero.x + s * rnd(.95, 1.5), hero.z + rnd(-.15, .6)]; spotT = rnd(3, 6); if (random() < .3) jump(b); } if (hypot(spot[0] - b.x, spot[1] - b.z) > .15) { c.goto(b, spot[0], spot[1], d > 2.6 ? 4 : 1.5, dt); } else { b.moving = false; turn(b, spotT % 3 < 1.2 ? atan2(hero.x - b.x, hero.z - b.z) * .7 : (hero.x - b.x) * .25, dt * 4); } }
    }
    for (const q of c.hard) { const dx = b.x - q.x, dz = b.z - q.z; if (abs(dx) > 3 || abs(dz) > 3) continue; const e = hypot(dx, dz) || .01, r = q.r + .2; if (e < r) { b.x = q.x + dx / e * r; b.z = q.z + dz / e * r; } } if (pal) { const e = hypot(b.x - pal.x, b.z - pal.z) || .01; if (e < .8) { b.x += (b.x - pal.x) / e * min(.8 - e, dt * 5); b.z += (b.z - pal.z) / e * min(.8 - e, dt * 5); } } const e = hypot(b.x - hero.x, b.z - hero.z) || .01; if (e < .62) { b.x = hero.x + (b.x - hero.x) / e * .62; b.z = hero.z + (b.z - hero.z) / e * .62; }
  }
  /* 누르면 까르르 */
  function poke() { const b = Q.b, w = Object.entries(my(Q.k)); if (Q.busy > 0) return; Q.busy = .8; jump(b); b.joy = 1.1; if (random() < .35) b.tw = .8; sfx.giggle(random() * 6 | 0); burst(b.x, 1, b.z, 6, 'heart', PINKS, 2, .13); const o = w.length && random() < .6 ? pick(w) : null; say(o ? tr('{0}!', plain(wordOf(...o))) : tr(pick(['헤헤헤!', '또 놀러 가요!', '손잡고 가요!', '같이 있어서 좋아요!'])), 2); }

  /* ---------- 가르쳐 주기 ---------- */
  const free = () => st === 'off' && Q && !c.busy() && c.sheet() === null && !c.flying();
  function begin(k = cur) {
    if (!free() || !k) return; c.stopWalk(); p = { k, ...W1(k), v: W1(k) === SNOW ? 2 : 1 }; at = p.at ? p.at(c.at, c) : [hero.x, hero.z]; st = 'go'; t = 0; cam = null; wrong = 0; Q.say = 0; cur = ''; c.$('msg').classList.add('off'); sfx.pop(); document.body.classList.add('inderby', 'insoup', 'inbaby'); kit.away([], at[0], at[1] - 1, 5.4); kit.bare(at[0], at[1], tall() ? 3 : 6, 13); for (const q of c.lake.reeds()) if (q.m && q.z > at[1] - .3 && q.z < at[1] + 8 && abs(q.x - at[0]) < 5) kit.wipe(q);
    kit.ui('dawnui soupui babyui walkui', '<div class="bpan" hidden></div>', leave);
  }
  function shutUi() { kit.shut(); kit.bare(); document.body.classList.remove('inderby', 'insoup', 'inbaby'); if (Q) { Q.b.lips = 0; Q.b.roll = 0; gape(Q.b.m, Q.k, 0); Q.b.gape = 0; } hero.y = 0; hero.sp = 0; }
  function leave() { if (!alive()) return; shutUi(); st = 'off'; kit.recall(); path = []; still = 1; next = T + 12; hero.cheer = 0; }
  const pan = html => { const e = $b('.bpan'); if (!e) return; e.hidden = !html; e.innerHTML = html || ''; cam = null; };
  function askGo() {
    st = 'ask'; t = idle = 0; hero.a = -.35; const o = shuffle(ALLW.filter(k => k !== p.k && !(p.sky && WORDS[k].sky && k === 'star'))).slice(0, 2); cards = shuffle([p.k, ...o]); say(tr(p.ask), 9);
    pan(`<p>${tr('무엇일까요? 아기에게 알려 주세요!')}</p><div class="wcards">${cards.map(k => { const v = k === p.k ? p.v : 1; return `<button data-w="${k}">${pic(WORDS[k], v)}<span>${plain(wordOf(k, v))}</span></button>`; }).join('')}</div>`); $b('.wcards').onclick = e => { const b = e.target.closest('[data-w]'); if (b) choose(b.dataset.w); };
  }
  function choose(k) {
    if (st !== 'ask' || t < .25) return; const e = $b(`[data-w="${k}"]`); if (!e || e.disabled) return; idle = 0;
    if (k !== p.k) { e.disabled = true; wrong++; sfx.no(); Q.b.roll = .2; Q.tilt = 1.1; say(tr(pick(['음… 정말요?', '음… 그건 아닌 것 같아요!'])), 1.8); return; }
    sfx.win(); e.classList.add('yes'); burst(Q.b.x, 1.3, Q.b.z, 8, 'star', ['#ffd24a', '#fff3b8'], 2.4, .13); st = 'ok'; t = 0; Q.b.joy = .6; Q.say = 0;
  }
  function sayGo() {
    st = 'say'; t = idle = 0; si = 0; open = 0; Q.b.lips = 1; syl = parts(tr(p.word)); one = syl.length === 2 && syl[0] === syl[1]; hero.a = .55;
    pan(`<p>${tr('한 글자씩 눌러서 같이 말해 봐요!')}</p><div class="wsyl">${syl.map((s, i) => `<button data-s="${i}">${s.trim()}</button>`).join('')}</div>`); $b('.wsyl').onclick = e => { const b = e.target.closest('[data-s]'); if (b) tapSyl(+b.dataset.s); }; mark();
  }
  const mark = () => $b('.wsyl')?.querySelectorAll('button').forEach((e, i) => { e.classList.toggle('on', i < si); e.classList.toggle('me', i === si); });
  function tapSyl(i) { if (st !== 'say' || i < si) return; idle = 0; if (i > si) { const e = $b(`[data-s="${si}"]`); sfx.soft(60); e.classList.remove('hey'); void e.offsetWidth; e.classList.add('hey'); return; } si++; open = 1; Q.b.sq = 1; sfx.friend(min(8, i + 2)); say(si < syl.length ? syl.slice(0, si).join('').trim() + '…' : tr('{0}!', one ? syl.join(', ') : syl.join('')), 2.4); burst(Q.b.x, 1.25, Q.b.z + .3, 2, 'note', PINKS, 1.6, .13); mark(); if (si >= syl.length) { st = 'said'; t = 0; } }
  const FX = { lake: b => { sfx.drip(); burst(b.x, .9, b.z, 18, 'drop', ['#9fdcff', '#ffffff'], 3.2, .12); }, farm: b => { sfx.rustle(); burst(b.x, .9, b.z, 14, 'leaf', ['#8fd47c', '#ff9f4a'], 3, .14); }, wheel: b => { b.tw = .8; sfx.spin(); burst(b.x, 1, b.z, 14, 'star', RAIN, 3, .13); }, stage: b => { b.tw = .8; sfx.twinkle(); burst(b.x, 1, b.z, 10, 'note', RAIN, 2.6, .16); }, bell: b => { sfx.gong(.5); burst(b.x, 1, b.z, 10, 'note', ['#ffd24a', '#ffe9a8'], 2.6, .16); }, soup: b => { sfx.bubble(); burst(b.x, .9, b.z - .4, 7, 'puff', ['#ffffff'], 1.6, .07); }, post: b => { sfx.friend(6); burst(b.x, 1, b.z, 14, 'heart', PINKS, 2.8, .14); }, camp: b => { sfx.friend(6); burst(b.x, 1, b.z, 12, 'star', ['#ffd24a', '#fff3b8'], 2.6, .14); }, rain: b => { sfx.drip(); burst(b.x, 1, b.z, 16, p.v === 2 ? 'snow' : 'drop', ['#ffffff', '#bfe6ff'], 2.8, .12); }, wind: b => { sfx.puff(); burst(b.x, 1, b.z, 14, 'leaf', ['#9bdc7e', '#ffd24a', '#ffb3c7'], 3.4, .14); }, bow: b => { sfx.twinkle(); burst(b.x, 1, b.z, 22, 'star', RAIN, 3.6, .14); }, star: b => { sfx.twinkle(); burst(b.x, 1.1, b.z, 20, 'star', ['#ffe48a', '#ffffff'], 3, .13); } };
  function yay() {
    st = 'yay'; t = 0; const b = Q.b, d = D().done[Q.k]; d.w ??= {}; d.w[p.k] = p.v; heard[p.k] = T + 90; const n = Object.keys(d.w).length, all = n >= ALLW.length; far = all ? 1 : 0; pan(''); b.lips = 0; gape(b.m, Q.k, 0); b.gape = 0; b.joy = 2; jump(b); hero.cheer = 1.5; hero.a = .3; FX[p.k](b); sfx.cheer(); c.addStars(PAY + (all ? FULL : 0)); c.did('word'); c.save(); say(tr(p.yes), 2.6); kit.note(`<b>${plain(tr(p.word))}</b><span>${tr('배운 낱말 {0}/{1}', n, ALLW.length)}</span><span class="wpay">${icon('star', 'star')}+${PAY}</span>`, 'win');
  }
  function done() {
    const k = Q.k, all = far, g = prizesOf('word').find(g => g[1] <= wordsOf(S) && !S.gift[DECOS[g[0]][3]]), L = []; leave();
    if (all) L.push(() => [`<h2>${tr('낱말 박사 {0}!', bodyName(k))}</h2><img alt="" src="${c.thumb('a', k)}"><p>${tr('열두 가지 낱말을 모두 배웠어요! 이제 마을을 다 알아요.')}</p><p class="pay">${icon('star', 'star')}+${FULL}</p>`]); if (g) { const n = tr(c.prize(g[0])); c.save(); L.push(() => [`<h2>${tr('선물이에요!')}</h2><img alt="" src="${c.thumb('d', g[0])}"><p>${tr('아기에게 낱말을 {0}개 가르쳐 줬어요! 선물 「{1}」, 꾸미기에서 놓아 보세요.', g[1], n)}</p>`]); }
    const go = () => { const f = L.shift(); if (!f) return; sfx.win(); c.modal(`${f()[0]}<button class="btn" data-k="x">${tr('좋아요')}</button>`, () => setTimeout(go, 0)); }; go();
  }

  /* ---------- 매 순간 ---------- */
  function step(dt, now, open1) {
    T = now; t += dt; if (!live) return; const k = D().out; if (Q && Q.k !== k) drop(); if (!Q) { if (k && D().done[k] && !ask && !c.touring() && !alive() && next < T + 60) load(k); return; }
    const b = Q.b, hide = c.solo() || c.flying() || c.touring() || !alive() && c.others() && !c.digs(); still = hero.sp > .6 || c.walking() ? 0 : still + dt; Q.busy = max(0, (Q.busy || 0) - dt);
    if (hide) { Q.v = 0; b.m.visible = false; Q.tag.hidden = true; cur = ''; return; } if (!Q.v) { beside(); Q.v = .01; } Q.v = min(1, Q.v + dt * 3.4); b.k = K0 * (1 - (1 - Q.v) ** 3 * (1 - Q.v * .6)); b.m.visible = true;
    if (alive()) act(dt); else { follow(dt); b.roll = b.moving ? sin(T * 13) * .055 : 0; if (open1 && !c.busy() && Q.v >= 1) watch(dt); if ((chatT -= dt) < 0) { chatT = rnd(50, 90); if (open1 && still > 1 && !(Q.say > 0) && !cur) say(tr(pick(['저기 가 볼래요!', '세상에는 신기한 게 많아요!', '같이 있어서 좋아요!'])), 2.6); } }
    c.drawAnimal(b, dt); if (open1 || alive()) kit.say(Q, b.x, st === 'ask' ? 1.78 : (HEAD[Q.k] || 1.5) * K0 + .22 + (b.hop || 0), b.z, dt, tall() ? 70 : 20); else Q.tag.hidden = true;
  }
  function act(dt) {
    const b = Q.b, hx = at[0] - .62, hz = at[1], bx = at[0] + .5, bz = at[1] + .2; idle += dt; Q.tilt = max(0, (Q.tilt || 0) - dt); if (!Q.tilt) b.roll *= 1 - min(1, dt * 8);
    if (st === 'go') { const d = hypot(hx - hero.x, hz - hero.z), v = 5.5 * dt; if (d > .08 && t < 2.2) { const m = min(d, v); hero.x += (hx - hero.x) / d * m; hero.z += (hz - hero.z) / d * m; turn(hero, atan2(hx - hero.x, hz - hero.z), dt * 10); hero.sp = 5; } else { hero.x = hx; hero.z = hz; hero.sp = 0; } const e = c.goto(b, bx, bz, 5, dt); if (hero.sp === 0 && (e < .12 || t > 2.4)) { b.x = bx; b.z = bz; b.moving = false; askGo(); } return; }
    hero.sp = 0; b.moving = false; hero.x = hx; hero.z = hz; turn(b, st === 'ask' && (t % 5 < 1.5) ? atan2(p.see[0], p.see[2]) : st === 'say' ? -.25 : -.1, dt * 6);
    if (st === 'ask') { if (idle > 7) { idle = 3; const e = $b(`[data-w="${p.k}"]`); if (wrong || t > 12) { e?.classList.remove('hey'); void e?.offsetWidth; e?.classList.add('hey'); } } } if (st === 'ok' && t > .75) sayGo();
    if (st === 'say' || st === 'said') { open = max(0, open - dt * 3.1); gape(b.m, Q.k, sin(min(1, open) * PI * .8) * .95); if (st === 'say' && idle > 5) { idle = 3; const e = $b(`[data-s="${si}"]`); e?.classList.remove('hey'); void e?.offsetWidth; e?.classList.add('hey'); } if (st === 'said' && t > .8) yay(); } if (st === 'yay') { if (t > .9 && t - dt <= .9) jump(b); if (t > 3) done(); }
  }

  /* ---------- 카메라 ---------- */
  function goal() {
    const w = SCR.w, h = SCR.h, v = tall(), e = $b('.bpan'), ph = e && !e.hidden ? e.offsetHeight : 0, near = /say|said|yay/.test(st), low = h < 460, r = v ? [14, h * (near ? .24 : .2), w - 14, h - ph - (ph ? 34 : h * .2)] : [ph ? max(w * .36, 14 + (e?.offsetWidth || 0) + 24) : w * .2, low ? 46 : 96, w - (ph ? 20 : w * .2), h - (low ? 12 : 40)], P = [[-1.15, 0, .3], [1.05, 0, .5], [-.62, st === 'yay' ? 2.12 : 1.64, 0], [.5, 1.3, .2]]; if (!near) P.push(p.see[1] > 5 && !v ? [p.see[0], 5, p.see[2]] : p.see); return fitView(c.cam, P, near ? .14 : p.up || (p.see[1] > 4 ? .05 : .12), r);
  }
  function view(l, e) { if (!alive() || st === 'go' && t < .15) return false; if (!cam || cam.w !== SCR.w || cam.h !== SCR.h || cam.s !== st) cam = { ...goal(), w: SCR.w, h: SCR.h, s: st }; l.set(at[0] + cam.l[0], cam.l[1], at[1] + cam.l[2]); e.set(at[0] + cam.e[0], cam.e[1], at[1] + cam.e[2]); return true; }
  /* 아기 옆에 앉아 눈높이를 맞춘다 */
  function pose(m) {
    if (!alive() || st === 'go' || !m.b?.armR) return; standing(m, () => { const b = m.b, lean = .12; if (st === 'yay') return; b.body.position.y -= .27; b.body.rotation.x = lean; b.legL.rotation.set(1.42 - lean, 0, .07); b.legR.rotation.set(1.42 - lean, 0, -.07); b.footL.rotation.set(.5, 0, 0); b.footR.rotation.set(.5, 0, 0); b.skirt?.rotation.set(-.35 * lean, 0, 0); b.head.rotation.x += .08; if (st === 'say' || st === 'said') { const k = .5 + .5 * max(0, open); b.armL.rotation.set(-.95 - k * .2, .25, 0); b.armR.rotation.set(-.95 - k * .2, -.25, 0); b.foreL?.rotation.set(-.7 * k, 0, 0); b.foreR?.rotation.set(-.7 * k, 0, 0); } else { b.armR.rotation.set(-.55, -.1, 0); b.armL.rotation.set(-.75, .3, 0); } });
  }
  const hit = e => { const o = c.ray(e), b = Q.b, q = o.origin, d = o.direction, x = b.x - q.x, y = .55 + b.hop - q.y, z = b.z - q.z, k = x * d.x + y * d.y + z * d.z; return hypot(x - d.x * k, y - d.y * k, z - d.z * k) < .62; };
  return {
    start, stop, step, view, pose, page, join, part, begin, choose, tapSyl, leave, press: () => alive() && st !== 'go' ? [{ x: at[0], z: at[1] + .3, r: 1.7 }] : Q?.b.m.visible ? [{ x: Q.b.x, z: Q.b.z, r: .5 }] : [], get busy() { return alive(); }, get out() { return Q?.b || null; }, get st() { return st; }, get cur() { return cur; }, get p() { return p; }, get si() { return si; }, get Q() { return Q; }, get t() { return t; },
    near: () => free() && cur && T < until && !c.walking() ? { id: 'word', label: '이름 가르쳐 주기', icon: 'heart', run: () => begin() } : null,
    tap(e) { if (alive()) return true; if (!Q || !Q.b.m.visible || c.flying() || !hit(e)) return false; if (cur && free()) begin(); else poke(); return true; },
  };
}
