// 「숲속 밴드」: 친구들에게 악기를 맡기고 여덟 칸에 소리를 놓아 노래를 짓는다. 관객의 바람을 풀어 공연하거나, 내 노래를 지어 마을에 튼다
import * as THREE from '../vendor/three.module.min.js';
import { MAT, ANIMALS, DECOS } from '../models.js';
import { tr } from '../lang.js';
import { SCR } from '../size.js';
import { dayNo } from '../daily.js';
import { jam, ownSong, music } from '../sound.js';
import { rnd, pick, shuffle, clamp } from '../quest/kit.js';
import { heartRow, grow } from '../friends.js';
import { festKit, prizesOf } from './festkit.js';
import { toolGeo, drumGeo, boxGeo, BOXTOP, SET } from './bandart.js';
import { WISH, PLAYS, MOODS, SPEEDS, TITLES, COLOR, PITCH, ROWS, COLS, blank, copy, empty, count, puzzle, met, tips, tune, bar, compose, write, readSong, cover } from './bandrule.js';
const { min, max, abs, sin, cos, PI, floor, ceil, round } = Math, TAN = Math.tan(17 * PI / 180), FLOOR = .45, KEEP = 12, AHEAD = .17;
/* 단계: 친구 수, 관객 수, 바람의 어려움 */
const LV = [{ n: 2, w: 2, lv: 0 }, { n: 3, w: 3, lv: 1 }, { n: 4, w: 4, lv: 2 }], PAY = [16, 24, 34];
/* 서는 자리 [옆, 앞, 단 위인가]: 앞줄 둘, 뒷줄 둘. 가운데는 북 치는 나 */
const SPOT = [[-1.72, .42, 0], [1.72, .42, 0], [-.98, -.92, 1], [.98, -.92, 1]];
const NAMES = ['도', '레', '미', '솔', '라', '도'];

export function makeGig(c) {
  const { S, $, hero, sfx, burst, icon, modal, jump, addAnimal, drawAnimal, hint, turn } = c;
  const kit = festKit(c, { key: 'band', season: 'none', title: '관객의 바람', how: '관객마다 듣고 싶은 노래가 달라요. 바람에 꼭 맞는 노래를 지어 주세요!', fields: ['둘이서', '셋이서', '넷이서'], pics: [['a', 'rabbit'], ['a', 'bear'], ['a', 'unicorn']], lock: '앞 단계의 공연을 먼저 해 봐요!', next: '{0}번 더 공연하면 선물 「{1}」!' });
  let st = 'off', mode = '', lit = 0, t = 0, T = 0, X = 0, Z = 0, W = null, G = null, box = null, song = null, cur = 0, sel = 1, band = [], crowd = [], P = null, lv = 0, area = null, areaT = 0, shot = 0, shotT = 0, help = 0, idle = 0, edits = 0, asked = 0, ghosts = 0, cheer = 0, beats = 0, clapped = -1, snap = '', kickP = 0, clapP = 0, home = null, hid = false, wasOk = [], editing = null;
  const my = () => { const D = kit.D; D.songs ??= []; return D; }, line = () => song.g[cur], find = id => my().songs.find(q => q.id === id);

  /* ---------- 내가 지은 노래를 마을 악단에 알려 준다 ---------- */
  const reg = q => { let m = null; ownSong(q.id, () => m ||= compose(q)); };
  for (const q of S.band?.songs || []) if (readSong(q.g)) reg(q);
  const title = q => q.w ? q.w : tr(TITLES[q.t] || TITLES[0]);

  /* ---------- 박자 시계: 소리가 나면 소리의 시계를, 안 나면 화면의 시계를 따른다 ---------- */
  let V = null, base = 0, VT = 0, real = false, run = '', at = 0, spb = .55, ev = [], due = [], cols = [];
  const now = () => real ? jam.now() : VT;
  function clock(dt) { const a = now(); VT += dt; if (jam.on() !== real) { const o = now(); real = !real; const d = now() - o; base += d; for (const q of due) q.at += d; for (const q of cols) q.at += d; } if (!V && real) V = jam.open(1); return a; }
  const hit = (e, when) => { if (real && V) V.hit(e, when, spb); if (e.f >= 0) due.push({ at: when, e }); };
  function loop() { run = 'loop'; at = 0; due = []; cols = []; spb = 60 / (MOODS[song.m].bpm * SPEEDS[song.s][1]); base = now() + .12; }
  function halt() { run = ''; due = []; cols = []; mark(-1); }
  const lines = () => song.g.filter(L => !empty(L));
  function pump() {
    const n = now();
    if (run === 'loop') {
      const len = spb / 2; if (n - base > (at + 3) * len) at = ceil((n - base) / len);      /* 다른 앱에 다녀오면 밀린 칸은 건너뛴다 */
      while (base + at * len < n + AHEAD) { const k = at % COLS, w = base + at * len; for (const e of bar(line(), song.k, song.m, (at / COLS | 0) % 4, { soft: 1, quiet: mode === 'wish' })) if (e.t >= k / 2 - .01 && e.t < k / 2 + .49) hit(e, w + (e.t - k / 2) * spb); cols.push({ at: w, k }); at++; }
    } else if (run === 'song') { if (at < ev.length && n - base > ev[at].t * spb + .5) while (at < ev.length && ev[at].t * spb < n - base) at++; while (at < ev.length && base + ev[at].t * spb < n + AHEAD) { hit(ev[at], base + ev[at].t * spb); at++; } }
    while (cols[0] && cols[0].at <= n) mark(cols.shift().k); due.sort((a, b) => a.at - b.at); while (due[0] && due[0].at <= n) sound(due.shift().e);
  }
  /* 소리가 나는 순간 무대에서 일어나는 일 */
  function sound(e) {
    if (e.f === 4) { if (e.r) clapP = 1; else kickP = 1; return; } const a = band[e.f]; if (!a) return; a.beat = 1; if (a.tool) burst(a.x + (a.x < X ? -1 : 1) * rnd(.62, .92), a.y + 1.15, a.z + .3, 1, Math.random() < .3 ? 'notes' : 'note', [COLOR[e.r]], .5, .2, { g: -1.1, l: 1.25 });
  }
  const tap1 = e => { if (!real || !V) return; V.hit({ d: .5, v: 1.5, ...e }, now(), spb); };

  /* ---------- 고르는 화면 ---------- */
  function menu() {
    if (st !== 'off' || c.stage?.busy) return; sfx.pop(); const D = my(), left = c.showLeft(), n3 = [0, 1, 2].reduce((s, i) => s + (D.m[i] || 0), 0);
    modal(`<h2>${tr('선물 극장')}</h2><div class="cups"><button data-k="show"><img alt="" src="${c.thumb('mk', 'mask')}"><span>${tr('공연 보기')}</span><em class="gcnt">${left ? `${icon('gift')}${left}` : icon('heart')}</em></button><button data-k="wish"><img alt="" src="${c.thumb('a', 'rabbit')}"><span>${tr('관객의 바람')}</span><em class="gcnt">${icon('star', 'star')}${n3}/9</em></button><button data-k="mine"><img alt="" src="${c.thumb('d', 'band_piano')}"><span>${tr('내 노래 짓기')}</span><em class="gcnt">${icon('note')}${D.songs.length}</em></button></div><p>${tr('친구들과 밴드를 만들고, 나만의 노래로 공연해 보세요!')}</p><button class="btn soft" data-k="x">${tr('닫기')}</button>`, k => { if (k === 'show') c.showGo(); else if (k === 'wish') setTimeout(() => kit.card(i => begin('wish', i)), 0); else if (k === 'mine') my().songs.length ? setTimeout(list, 0) : begin('free'); });
  }
  function list() {
    const L = my().songs; modal(`<h2>${tr('내 노래')}</h2><div class="gsl"><button data-k="new" class="new">${icon('note')}<span>${tr('새 노래 짓기')}</span></button>${L.map((q, i) => `<button data-k="s${i}">${cover(q)}<span>${title(q)}</span>${S.tune === q.id ? icon('house') : ''}</button>`).join('')}</div><button class="btn soft" data-k="x">${tr('닫기')}</button>`, k => { if (k === 'new') { if (L.length >= KEEP) { sfx.no(); hint(tr('노래는 {0}곡까지 꽂을 수 있어요. 하나를 지우면 새로 지을 수 있어요.', KEEP), 4); return setTimeout(list, 0); } begin('free'); } else if (/^s\d/.test(k)) setTimeout(() => card(L[+k.slice(1)].id, true), 0); });
  }
  /* 노래 한 곡: 듣고, 고치고, 마을에 틀고, 지운다. stage = 무대에서 열었나 */
  function card(id, stage, back = () => {}) {
    const q = find(id); if (!q) return back(); const on = S.tune === id; music(id, true); const quit = () => { c.tune(); back(); };
    modal(`<div class="gcov">${cover(q)}</div><h2>${title(q)}</h2><div class="pfr gfr">${q.k.map(k => `<span><img alt="" src="${c.thumb('a', k)}"><small>${tr(PLAYS[k][1])}</small></span>`).join('')}</div>${stage ? `<div class="row"><button class="btn" data-k="show">${tr('공연하기')}</button><button class="btn soft" data-k="edit">${tr('고치기')}</button></div>` : ''}<div class="row"><button class="btn soft" data-k="${on ? 'off' : 'on'}">${tr(on ? '마을 노래 그만하기' : '우리 마을 노래로')}</button><button class="btn soft gdel" data-k="del" aria-label="${tr('지우기')}">${tr('지우기')}</button></div><button class="btn soft" data-k="x">${tr('닫기')}</button>`, k => {
      if (k === 'on') { S.tune = id; hint(tr('이제 우리 마을에 이 노래가 흘러요!'), 4); } if (k === 'off') S.tune = ''; if (k === 'on' || k === 'off') c.save();
      if (k === 'del') return setTimeout(() => modal(`<div class="gcov">${cover(q)}</div><h2>${tr('이 노래를 지울까요?')}</h2><p>${title(q)}</p><div class="row"><button class="btn soft" data-k="no">${tr('그대로 둘래요')}</button><button class="btn" data-k="yes">${tr('지우기')}</button></div>`, y => { if (y === 'yes') { const D = my(); D.songs = D.songs.filter(s => s !== q); ownSong(id); if (S.tune === id) S.tune = ''; c.save(); quit(); if (stage && D.songs.length) setTimeout(list, 0); } else setTimeout(() => card(id, stage, back), 0); }), 0);
      quit(); if (k === 'show' || k === 'edit') begin('free', 0, q, k === 'show'); else if (stage && k !== 'x') setTimeout(() => list(), 0);
    });
  }

  /* ---------- 무대 차리기 ---------- */
  const alive = () => c.world() === W;
  async function begin(md, i = 0, q = null, straight = false) {
    if (st !== 'off') return; c.stopWalk(); st = 'wait'; mode = md; W = c.world(); lv = i; [X, Z] = c.stage.at; const all = Object.keys(ANIMALS); let kinds, fans; P = null; help = 0; asked = 0; edits = 0; idle = 0; cur = 0; sel = 1; snap = ''; wasOk = []; editing = null;
    if (md === 'wish') { const L = LV[i], K = shuffle(all).sort((a, b) => (my().last?.includes(a) || 0) - (my().last?.includes(b) || 0)); kinds = K.slice(0, L.n); fans = K.slice(L.n, L.n + L.w); my().last = [...kinds, ...fans]; P = puzzle(L.n, L.w, L.lv, my().seen || []); my().seen = [...P.W.map(w => w.k), ...(my().seen || [])].slice(0, 8); song = { g: [blank()], k: kinds, m: Math.random() * MOODS.length | 0, s: 1 }; }
    else { song = q ? { g: readSong(q.g), k: [...q.k], m: q.m, s: q.s } : { g: [blank()], k: [], m: 0, s: 1 }; editing = q; fans = shuffle(all.filter(k => !song.k.includes(k))).slice(0, 3); kinds = song.k; }
    await c.need([...kinds, ...fans]); if (!alive() || st !== 'wait') return;
    c.flash(() => {
      if (!alive() || st !== 'wait') return; document.body.classList.add('inderby', 'inpals', 'ingig'); music(-1); home = [hero.x, hero.z]; hero.sp = 0; hero.x = X; hero.z = Z + .3; hero.y = FLOOR; hero.a = 0; c.stage.lend(1); c.close(1); lit = 1; c.lit(); kit.away([...kinds, ...fans], X, Z + 2, 13); kit.bare(X, Z, 2.7, 21);
      G = new THREE.Group(); W.add(G); put(c.G3('gig_drum', drumGeo), X, FLOOR, Z + 1.02); seat(kinds); const S4 = c.stage.cush(fans.length, 1.9); crowd = fans.map((k, j) => { const a = addAnimal(k, S4[j][0], S4[j][1]); a.y = .27; a.a = PI; a.ph = rnd(6); a.tag = kit.tag(); return a; });
      box = kit.ui('gig', '', leave); T = 0; t = 0; if (md === 'free' && !song.k.length) choose(); else if (straight) show(); else edit(); c.snapCam();
    });
  }
  function put(g, x, y, z, s = 1, r = 0) { const m = new THREE.Mesh(g, MAT.soft); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = r; m.castShadow = m.receiveShadow = true; G.add(m); return m; }
  const drop = a => { c.world().remove(a.m); if (a.tool) G?.remove(a.tool); if (a.riser) G?.remove(a.riser); a.tag?.remove(); c.free(a.m); };
  function seat(kinds) { for (const a of band) if (!kinds.includes(a.kind)) drop(a); const old = band; band = kinds.map((k, i) => { const [sx, sz, up] = SPOT[i]; let a = old.find(q => q.kind === k); if (!a) { a = addAnimal(k, X + sx, Z + sz); a.a = 0; a.beat = 0; a.hop = .01; a.vh = 4; a.tag = kit.tag(); a.tool = put(c.G3('gig_' + k, () => toolGeo(k)), 0, 0, 0); } a.i = i; a.x = X + sx; a.z = Z + sz; a.y = FLOOR + (up ? BOXTOP : 0); if (!!a.riser !== !!up) { if (a.riser) { G.remove(a.riser); a.riser = null; } else a.riser = put(c.G3('gig_box', boxGeo), 0, 0, 0); } a.riser?.position.set(X + sx, FLOOR, Z + sz + .34); const [ox, oz] = SET[k] || [0, .62]; a.tool.position.set(a.x - Math.sign(sx) * ox, a.y, a.z + oz * (up ? .86 : 1)); return a; }); }

  /* ---------- 친구 고르기 (내 노래) ---------- */
  function choose() {
    st = 'pick'; halt(); const all = Object.keys(ANIMALS); box.querySelector('.gpan')?.remove(); const d = document.createElement('div'); d.className = 'gpan gpk'; d.innerHTML = `<p>${tr('누구와 연주할까요? 넷까지 고를 수 있어요.')}</p><div class="gpf">${all.map(k => `<button data-f="${k}"><img alt="" src="${c.thumb('a', k)}"><small>${tr(PLAYS[k][1])}</small><b></b></button>`).join('')}</div><button class="btn sun gok" disabled>${tr('노래 짓기')}</button>`; box.append(d); area = null;
    const draw = () => { d.querySelectorAll('[data-f]').forEach(b => { const i = song.k.indexOf(b.dataset.f); b.classList.toggle('on', i >= 0); b.lastChild.textContent = i >= 0 ? i + 1 : ''; }); d.querySelector('.gok').disabled = !song.k.length; }; draw();
    d.onclick = async e => { const b = e.target.closest('[data-f]'); if (e.target.closest('.gok')) { sfx.pop(); return edit(); } if (!b || st !== 'pick') return; const k = b.dataset.f, i = song.k.indexOf(k); if (i >= 0) { sfx.pop(); song.k.splice(i, 1); /* 떠난 친구의 소리는 지우고, 뒤 친구들의 번호를 당긴다 */ for (const L of song.g) for (let j = 0; j < 48; j++) if (L.n[j] === i + 1) L.n[j] = 0; else if (L.n[j] > i + 1) L.n[j]--; seat(song.k); return draw(); } if (song.k.length > 3) { sfx.no(); return kit.note(tr('무대에는 넷까지 설 수 있어요!')); } song.k.push(k); draw(); const w = c.world(); await c.need([k]); if (w !== c.world() || st !== 'pick' || !song.k.includes(k)) return; seat(song.k); riff(k); swap(k); };
  }
  /* 무대에 오른 친구가 관객석에도 있으면 다른 친구와 바꾼다 */
  async function swap(k) {
    const j = crowd.findIndex(q => q.kind === k); if (j < 0) return; const o = crowd[j], n = shuffle(Object.keys(ANIMALS).filter(x => !song.k.includes(x) && !crowd.some(q => q.kind === x)))[0], w = c.world(); if (!hid) burst(o.x, .8, o.z, 8, 'puff', ['#ffffff', '#fff1f5'], 1.4, .13); o.m.visible = false;
    await c.need([n]); if (w !== c.world() || !alive() || crowd[j] !== o || st === 'off') return; const a = addAnimal(n, o.x, o.z); a.y = .27; a.a = PI; a.ph = o.ph; a.tag = kit.tag(); a.hop = .01; a.vh = 4; crowd[j] = a; drop(o);
  }
  /* 악기 소리 들려주기: 도 미 솔 도 */
  const riff = k => { const a = band.find(q => q.kind === k), t0 = now() + .02; spb = .5; [0, 2, 3, 5].forEach((r, i) => hit({ n: PITCH[r], d: .5, v: 1.4, i: PLAYS[k][0], f: a ? a.i : -1, r }, t0 + i * .15)); };

  /* ---------- 노래 짓기 ---------- */
  function edit() {
    st = 'edit'; t = 0; box.querySelector('.gpan')?.remove(); box.querySelector('.lcl')?.remove(); kit.note(''); sel = min(sel, song.k.length); const free = mode === 'free', d = document.createElement('div'); d.className = 'gpan' + (free ? ' gfree' : '');
    d.innerHTML = `<div class="gtop"><div class="gwho">${song.k.map((k, i) => `<button data-w="${i + 1}" style="--c:${COLOR[i]}"><img alt="${c.nameOf(k)}" src="${c.thumb('a', k)}"></button>`).join('')}${free ? `<button data-g="who" class="gadd" aria-label="${tr('친구 바꾸기')}">${icon('turn')}</button>` : ''}</div><button class="gb gpl" data-g="play" aria-label="${tr('듣기')}"></button><button class="gb gwipe" data-g="wipe" aria-label="${tr('모두 지우기')}">${icon('wipe')}</button></div><button class="btn sun gshow" data-g="show" hidden>${tr('공연하기!')}</button>${free ? `<div class="glin"><span></span><button class="gb2" data-g="mood"></button><button class="gb2" data-g="speed" aria-label="${tr('빠르기')}"></button><button class="gb2" data-g="dice">${icon('box')}<i>${tr('가락 빌리기')}</i></button></div>` : ''}<div class="ggrid"><div class="glab">${[...NAMES].reverse().map((s, i) => `<b style="--c:${COLOR[5 - i]}">${tr(s)}</b>`).join('')}<b class="gd" aria-label="${tr('쿵')}"><u></u></b><b class="gd" aria-label="${tr('짝')}"><u class="gs">${icon('star')}</u></b></div><div class="gcel"><u></u>${[5, 4, 3, 2, 1, 0, 6, 7].map(r => Array.from({ length: COLS }, (_, k) => `<i data-r="${r}" data-c="${k}" class="${r > 5 ? 'gd' : ''}${k % 4 < 2 ? ' ev' : ''}" style="--c:${r > 6 ? '#ff8fb0' : r > 5 ? '#9a83dd' : COLOR[r]}">${r > 6 ? icon('star') : ''}</i>`).join('')).join('')}</div></div>`;
    box.append(d); area = null; song.k.forEach((k, i) => d.style.setProperty('--f' + (i + 1), `url("${c.thumb('a', k)}")`)); d.onclick = press; const cel = d.querySelector('.gcel'); cel.addEventListener('pointerdown', down); cel.addEventListener('pointermove', move); for (const s of ['pointerup', 'pointercancel']) cel.addEventListener(s, () => { held = null; });
    if (P) { const l = document.createElement('div'); l.className = 'lcl gwl'; box.append(l); l.onclick = e => { const b = e.target.closest('[data-i]'); if (b) ask(+b.dataset.i); }; asked = 0; } paint(); if (P) judge(true); lab(); loop(); if (P) kit.note(tr('친구를 고르고 칸을 눌러 소리를 놓아 봐!'), 'gn'); else if (empty(line())) kit.note(tr('친구를 고르고 칸을 눌러 소리를 놓아 봐!'), 'gn');
  }
  const $$ = s => box?.querySelector(s);
  function lab() { if (!$$('.gpl')) return; $$('.gpl').innerHTML = run ? '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="5" height="16" rx="2"/><rect x="14" y="4" width="5" height="16" rx="2"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 4.5v15a1.4 1.4 0 0 0 2.1 1.2l12-7.5a1.4 1.4 0 0 0 0-2.4l-12-7.5A1.4 1.4 0 0 0 7 4.5z"/></svg>'; box.querySelectorAll('[data-w]').forEach(b => b.classList.toggle('on', +b.dataset.w === sel)); if (mode === 'free') { $$('.glin span').innerHTML = song.g.map((_, i) => `<button data-l="${i}" class="${i === cur ? 'on' : ''}">${i + 1}</button>`).join('') + (song.g.length < 4 ? `<button data-g="line" aria-label="${tr('새 줄')}">+</button>` : ''); $$('[data-g=mood]').innerHTML = `${icon('note')}<i>${tr(MOODS[song.m].name)}</i>`; $$('[data-g=speed]').innerHTML = `<img alt="" src="${c.thumb('a', SPEEDS[song.s][0])}">`; } const go = P ? wasOk.every(Boolean) : lines().length > 0; if ($$('.gshow').hidden === go) { $$('.gshow').hidden = !go; area = null; areaT = 0; } }
  /* 칸 그리기 */
  function paint() { const L = line(); for (const e of box.querySelectorAll('.gcel i')) { const r = +e.dataset.r, k = +e.dataset.c, v = r > 5 ? L.d[(r - 6) * 8 + k] : L.n[r * 8 + k]; e.classList.toggle('on', v > 0); e.classList.remove('gh', 'g0'); if (r < 6) e.style.setProperty('--f', v ? `var(--f${v})` : 'none'); } ghosts = 0; }
  const mark = k => { const u = box?.querySelector('.gcel u'); if (!u) return; u.style.opacity = k < 0 ? 0 : 1; if (k >= 0) { u.style.transform = `translateX(${k * 100}%)`; for (const e of box.querySelectorAll(`.gcel i.on[data-c="${k}"]`)) { e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } } };
  let held = null;
  function cell(e) { const b = $$('.gcel').getBoundingClientRect(), k = floor((e.clientX - b.left) / b.width * COLS), q = floor((e.clientY - b.top) / b.height * 8); return k < 0 || k >= COLS || q < 0 || q > 7 ? null : [q > 5 ? q : 5 - q, k]; }
  function set(r, k, v) { const L = line(); if (r > 5) L.d[(r - 6) * 8 + k] = v ? 1 : 0; else L.n[r * 8 + k] = v; }
  function down(e) { e.preventDefault(); const q = cell(e); if (!q || st !== 'edit') return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} const [r, k] = q, L = line(), had = r > 5 ? L.d[(r - 6) * 8 + k] : L.n[r * 8 + k]; held = { id: e.pointerId, v: r > 5 ? !had : had === sel ? 0 : sel, dr: r > 5, last: '' }; dab(q); }
  function move(e) { if (!held || held.id !== e.pointerId) return; const q = cell(e); if (q && q[0] > 5 === held.dr) dab(q); }
  function dab([r, k]) { const key = r + '-' + k; if (held.last === key) return; held.last = key; const L = line(), was = r > 5 ? L.d[(r - 6) * 8 + k] : L.n[r * 8 + k], v = held.v ? r > 5 ? 1 : sel : 0; if (was === v) return; set(r, k, v); edits++; idle = 0; if (v) { if (r > 5) { tap1({ n: 0, i: r > 6 ? 'c' : 'k' }); sound({ f: 4, r: r - 6 }); } else { tap1({ n: PITCH[r], i: PLAYS[song.k[sel - 1]][0] }); sound({ f: sel - 1, r }); } } else sfx.pop(); kit.note(''); paint(); if (P) judge(); lab(); }
  function press(e) {
    const w = e.target.closest('[data-w]'), l = e.target.closest('[data-l]'), g = e.target.closest('[data-g]')?.dataset.g; if (w) { sel = +w.dataset.w; const k = song.k[sel - 1]; tap1({ n: 76, i: PLAYS[k][0] }); const a = band[sel - 1]; if (a) { jump(a); a.beat = 1; } kit.note(`${c.nameOf(k)} · ${tr(PLAYS[k][1])}`, 'gn'); noteT = 1.8; return lab(); } if (l) { sfx.pop(); cur = +l.dataset.l; paint(); return lab(); }
    if (g === 'play') { sfx.pop(); run ? halt() : loop(); lab(); } else if (g === 'wipe') { if (empty(line())) return; sfx.throw?.(); song.g[cur] = blank(); if (mode === 'free' && song.g.length > 1) { song.g.splice(cur, 1); cur = min(cur, song.g.length - 1); } paint(); if (P) judge(); lab(); } else if (g === 'show') { if (P ? wasOk.every(Boolean) : lines().length) show(); } else if (g === 'who') { sfx.pop(); choose(); } else if (g === 'line') { sfx.pop(); song.g.push(copy(line())); cur = song.g.length - 1; paint(); lab(); } else if (g === 'speed') { sfx.pop(); song.s = (song.s + 1) % 3; loop(); lab(); } else if (g === 'dice') { sfx.boing(); song.g[cur] = tune(song.k.length); paint(); lab(); } else if (g === 'mood') { sfx.pop(); moods(); }
  }
  function moods() { modal(`<h2>${tr('어떤 기분의 노래인가요?')}</h2><div class="cups gmo">${MOODS.map((m, i) => `<button data-k="m${i}" class="${i === song.m ? 'on' : ''}">${cover({ g: write([line()]), m: i })}<span>${tr(m.name)}</span></button>`).join('')}</div><button class="btn soft" data-k="x">${tr('닫기')}</button>`, k => { if (/^m\d/.test(k) && st === 'edit') { song.m = +k[1]; loop(); lab(); } }); }

  /* ---------- 관객의 바람 ---------- */
  let noteT = 0;
  const words = q => tr(WISH[q.k].say, WISH[q.k].who ? c.nameOf(song.k[q.a - 1]) : q.a);
  function judge(first) {
    const ok = P.W.map(q => met(line(), q)), L = $$('.gwl'); let up = 0; ok.forEach((v, i) => { const a = crowd[i]; if (v && !wasOk[i] && !first) { up = 1; if (a) { jump(a); a.tw = .8; burst(hid ? X + (i - 1.5) * .9 : a.x, hid ? 2.5 : 1.7, hid ? Z : a.z, 6, 'heart', ['#ff6f91', '#ffb0c4'], 2.6, .2); } } });
    if (up) { idle = 0; edits = 0; if (ok.every(Boolean)) { sfx.cheer(); kit.note(tr('관객 모두가 춤을 춰요! 이제 공연해 볼까?'), 'gn'); noteT = 4; } else sfx.note(74, .3); } wasOk = ok; if (ok[asked]) { const i = ok.findIndex(v => !v); if (i >= 0) asked = i; } L.innerHTML = P.W.map((q, i) => `<button data-i="${i}" class="${ok[i] ? 'ok' : ''}${i === asked ? ' sel' : ''}"><img alt="" src="${c.thumb('a', crowd[i].kind)}"><span>${words(q)}</span><em>${icon('heart', ok[i] ? 'heart' : '')}</em></button>`).join(''); area = null;
  }
  function ask(i) { asked = i; const a = crowd[i]; if (!a) return; jump(a); sfx.friend(3); judge(); if (help && !wasOk[i]) { paint(); for (const [r, k, v] of tips(P.L, P.W[i])) { const e = $$(`.gcel i[data-r="${r}"][data-c="${k}"]`); e?.classList.add('gh'); if (e && v && r < 6) e.style.setProperty('--f', `var(--f${v})`); if (!v) e?.classList.add('g0'); } ghosts = 4.5; help = 2; } }

  /* ---------- 공연 ---------- */
  function show() {
    const L = P ? [line()] : lines(), q = compose({ ...song, g: L }, true); st = 'show'; t = 0; shot = -1; cheer = 0; beats = 0; clapped = -1; kit.note(''); halt(); ev = q.ev; spb = 60 / q.bpm; run = 'song'; at = 0; song.len = q.len; song.end = q.end; base = now() + .9; for (const s of ['.gpan', '.gwl']) $$(s)?.remove(); area = null; const d = document.createElement('button'); d.className = 'gclap'; d.innerHTML = `<i></i><b>${tr('짝!')}</b>`; d.setAttribute('aria-label', tr('짝!')); d.addEventListener('pointerdown', e => { e.preventDefault(); clapNow(); }); box.append(d); $('clap').hidden = false; $('clap').lastChild.firstChild.style.width = '0%'; kit.note(tr('동그라미가 꼭 맞을 때 짝! 하고 박수 쳐 줘!'), 'gn gupn'); noteT = 4; c.snapCam();
  }
  /* 둘째, 넷째 박에 박수 */
  const pos = () => (now() - base) / spb, TOTAL = () => (song.end - 4) / 2;
  function clapNow() { if (st !== 'show') return; const p = pos(), n = round((p - 1) / 2), d = abs(p - (n * 2 + 1)) * spb, ok = p > 3.4 && p < song.end + .3 && n !== clapped && d < .25; tap1({ n: 0, i: 'c', v: 1.6 }); clapP = 1; const e = $$('.gclap'); e.classList.remove('ok', 'mi'); void e.offsetWidth; e.classList.add(ok ? 'ok' : 'mi'); if (ok) { clapped = n; cheer++; for (const a of crowd) if (!a.hop) jump(a); burst(X + rnd(-2, 2), 2.6, Z + 1.6, 3, ['star', 'heart', 'flower'][cheer % 3], COLOR, 2, .17); $('clap').lastChild.firstChild.style.width = min(100, cheer / TOTAL() * 100) + '%'; } }
  function bow() { for (const q of crowd) q.m.visible = true; c.stage.hide(hid = false); st = 'bow'; t = 0; run = ''; $$('.gclap')?.remove(); $('clap').hidden = true; sfx.cheer(); hero.cheer = 2.4; for (const a of [...band, ...crowd]) { jump(a); a.a = 0; } for (const x of [-2, 0, 2]) burst(X + x, 2.8, Z + 1, 14, 'flower', COLOR, 4, .2); }
  const n3of = () => { const k = cheer / max(1, TOTAL()); return k >= .75 ? 3 : k >= .4 ? 2 : 1; };
  function finish() {
    st = 'end'; const D = my(), n3 = n3of(), today = dayNo(), alone = P && help < 2, pay = P ? PAY[lv] + n3 * 2 + (alone ? 6 : 0) : 10 + n3 * 3; D.n = (D.n || 0) + 1; D.w++; let opened = ''; if (P) { const was = D.open; D.open = min(2, max(D.open, lv + 1)); if (D.open > was) opened = tr(['둘이서', '셋이서', '넷이서'][D.open]); D.m[lv] = max(D.m[lv] || 0, n3); }
    c.did('band'); c.addStars(pay); if (D.d !== today) { D.d = today; D.l = {}; } const K = song.k, was = {}, up = []; for (const k of K) { was[k] = S.love[k] || 0; if (!D.l[k]) { D.l[k] = 1; for (const h of grow(S, k, 1)) up.push([k, h]); } } const q = prizesOf('band').find(q => q[1] <= D.w && !S.gift[DECOS[q[0]][3]]), won = q && [q[0], tr(c.prize(q[0]))]; c.save(); sfx.win();
    const gift = f => won ? (sfx.win(), modal(`<h2>${tr('선물이에요!')}</h2><img alt="" src="${c.thumb('d', won[0])}"><p>${tr('공연을 {0}번 했어요! 선물 「{1}」, 꾸미기에서 놓아 보세요.', D.w, won[1])}</p><button class="btn" data-k="x">${tr('좋아요')}</button>`, () => setTimeout(f, 0))) : f(), mine = !P, W0 = W;
    modal(`<h2>${tr(n3 > 2 ? '최고의 공연이었어요!' : '멋진 공연이었어요!')}</h2>${snap.length > 9 ? `<div class="polar"><img alt="" src="${snap}"></div>` : ''}${kit.stars(n3)}${alone ? `<p>${tr('도움 없이 관객의 바람을 다 들어줬어요!')}</p>` : ''}${opened ? `<p class="sit2">${tr('「{0}」 공연이 열렸어요!', opened)}</p>` : ''}<div class="pfr">${K.map(k => `<span><img alt="" src="${c.thumb('a', k)}">${heartRow(icon, S.love[k], S.love[k] > was[k] ? 'up' : '')}<small>${c.nameOf(k)}</small></span>`).join('')}</div><p class="pay">${icon('star', 'star')}+${pay}</p><div class="row snug">${mine ? `<button class="btn soft" data-k="edit">${tr('더 고치기')}</button><button class="btn" data-k="keep">${tr('노래 간직하기')}</button>` : `<button class="btn soft" data-k="x">${tr('그만하기')}</button><button class="btn" data-k="go">${tr('다음 관객')}</button>`}</div>`, k => c.friendGifts(up, () => gift(() => { if (c.world() !== W0) return; if (k === 'edit') { tidy(); return edit(); } if (k === 'keep') return keep(TITLES.length * Math.random() | 0); if (k === 'go') { const n = P && lv < my().open && n3 > 1 ? lv + 1 : lv; off(); return begin('wish', n); } leave(); })));
  }
  function tidy() { for (const a of band) { a.a = 0; a.tilt = a.roll = 0; } hero.cheer = 0; c.snapCam(); }
  /* 제목을 붙여 노래 도감에 꽂는다 */
  function keep(i) {
    const D = my(), g = write(lines()), q = { g, k: song.k, m: song.m, s: song.s, t: editing ? editing.t : i }; modal(`<div class="gcov">${cover(q)}</div><h2>${title(q)}</h2><p>${tr('노래 도감에 꽂아 두면 언제든 다시 들을 수 있어요.')}</p><button class="btn soft" data-k="next">${tr('다른 제목')}</button><div class="row"><button class="btn soft" data-k="tune">${tr('우리 마을 노래로')}</button><button class="btn" data-k="ok">${tr('꽂아 두기')}</button></div>`, k => { if (k === 'next') { const n = (q.t + 1) % TITLES.length; if (editing) editing = { ...editing, t: n }; return setTimeout(() => keep(n), 0); }
      if (k === 'ok' || k === 'tune') { const old = editing && D.songs.find(s => s.id === editing.id); if (old) Object.assign(old, q); else { D.id = (D.id || 0) + 1; q.id = 'my' + D.id; q.k = [...song.k]; D.songs.push(q); if (D.songs.length > KEEP) { const [z] = D.songs.splice(0, 1); ownSong(z.id); if (S.tune === z.id) S.tune = ''; } } const s = old || q; reg(s); if (k === 'tune') { S.tune = s.id; setTimeout(() => hint(tr('이제 우리 마을에 이 노래가 흘러요!'), 4), 2400); } c.save(); sfx.coin(); } leave(); });
  }

  /* ---------- 끝내기 ---------- */
  function off() { c.stage.hide(hid = false); halt(); V?.close(.25); V = null; real = false; for (const a of [...band, ...crowd]) drop(a); band = []; crowd = []; if (G) W?.remove(G); G = null; kit.shut(); box = null; $('clap').hidden = true; kit.recall(); kit.bare(); c.stage.cush(3); c.stage.lend(null); c.close(0); if (lit) { lit = 0; c.lit(); } document.body.classList.remove('inderby', 'inpals', 'ingig'); st = 'off'; hero.cheer = 0; }
  function leave() { if (st === 'off' || st === 'gone') return; st = 'gone'; c.flash(() => { if (st !== 'gone') return; off(); hero.x = X; hero.z = Z + 5; hero.y = 0; hero.a = PI; c.tune(); c.snapCam(); }); }

  /* ---------- 날마다 ---------- */
  function step(dt) {
    if (st === 'off') return; hero.sp = 0; if (st === 'wait' || !box) return; clock(dt); t += dt; T += dt; hero.x = X; hero.z = Z + .3; hero.y = FLOOR; hero.a = 0; if ((areaT -= dt) < 0) { areaT = .5; area = null; } pump(); if (noteT > 0 && (noteT -= dt) <= 0) kit.note(''); if (ghosts > 0 && (ghosts -= dt) <= 0) paint(); kickP = max(0, kickP - dt * 5); clapP = max(0, clapP - dt * 5);
    const k = 1 - Math.exp(-dt * 9), b = run ? pos() : T * 1.6, sway = sin(b * PI);
    for (const a of band) { a.beat = max(0, a.beat - dt * 4.5); a.moving = false; a.sy = 1 - sin(a.beat * PI) * .11; a.tilt = a.beat * .12; a.roll = run ? sway * .05 : 0; a.a += ((st === 'show' ? sin(b * PI / 4 + a.i) * .16 : 0) - a.a) * k; if (a.tool) { const v = 1 + sin(a.beat * PI) * .07; a.tool.scale.set(2 - v, v, 2 - v); } drawAnimal(a, dt); }
    crowd.forEach((a, i) => { const ok = st === 'show' || st === 'bow' || st === 'end' ? 1 : P ? wasOk[i] : run && !empty(line()); a.moving = false; turn(a, ok && (st === 'edit' || st === 'bow' || st === 'end') ? 0 : PI, dt * 6); a.roll = ok ? sway * .13 : sin(T * 1.3 + a.ph) * .025; a.sy = ok ? 1 - abs(cos(b * PI)) * .06 : 1; if (ok && run && !a.hop && Math.random() < dt * .35) jump(a); drawAnimal(a, dt); });
    if (st === 'edit') { if (P && !wasOk.every(Boolean)) { idle += dt; if (!help && (idle > 28 || edits > 16)) { help = 1; kit.note(tr('어려우면 관객을 눌러 봐! 어디에 놓을지 살짝 보여 줄게.'), 'gn'); noteT = 6; } } }
    if (st === 'show') { const p = pos(), e = $$('.gclap'), n = ceil((p - 1.12) / 2), left = n * 2 + 1 - p; if (e) { e.firstChild.style.transform = `scale(${(1 + clamp(left / 2, 0, 1) * 1.15).toFixed(3)})`; e.classList.toggle('go', p > 3 && p < song.end); } if (p > song.end && !snap && p > song.end + .7) { const a = c.project(X - 2.6, 1.6, Z), z = c.project(X + 2.6, 1.6, Z), m = c.project(X, 1.75, Z); snap = kit.snap(m[0], m[1], abs(z[0] - a[0]) * 1.05); } if (p > song.end + 2.4) bow(); } else if (st === 'bow') { if (t > 2) finish(); }
  }
  /* 놀이 화면에서 비어 있는 곳에 무대가 꽉 차게 */
  function free() { const w = SCR.w, h = SCR.h, q = $$('.gpan'), p = q && { width: q.offsetWidth, height: q.offsetHeight, left: q.offsetLeft, top: q.offsetTop }, l = $$('.gwl')?.getBoundingClientRect(); let x0 = 0, x1 = w, y0 = 8, y1 = h - 8; if (p) { if (p.width < w * .7 && p.height > h * .6) x1 = p.left; else y1 = p.top; } if (l && l.bottom < h * .4) y0 = max(y0, l.bottom - 14); if (p) { const wide = x1 < w, go = $$('.gshow'); box.style.setProperty('--ph', ((wide ? 14 : h - p.top + 10) + (go && !go.hidden ? go.offsetHeight + 16 : 0)).toFixed(0) + 'px'); box.style.setProperty('--px', (wide ? x1 / 2 : w / 2).toFixed(0) + 'px'); box.style.setProperty('--pw', (wide ? x1 - 24 : w - 24).toFixed(0) + 'px'); } if (st === 'show') { y0 = 60; y1 = h - 120; } return [x0, y0, x1, y1]; }
  function view(l, e, tall, asp) {
    if (st === 'off' || st === 'wait' || !box) return false; area ||= free(); const [x0, y0, x1, y1] = area, w = SCR.w, h = SCR.h;
    const fit = (cx, cy, cz, sw, sh, up, yaw = 0, far = 0) => { const ppm = min((x1 - x0) / sw, (y1 - y0) / sh, far ? h / (2 * TAN * far) : 1e9), D = h / (2 * TAN * ppm), ox = (w / 2 - (x0 + x1) / 2) / ppm, oy = (h / 2 - (y0 + y1) / 2) / ppm; l.set(cx + ox, cy - oy, cz); e.set(cx + ox + sin(yaw) * D, max(.7, cy - oy + D * up), cz + cos(yaw) * D * Math.sqrt(1 - up * up)); return D; };
    if (st === 'show') {
      const p = pos(), b = p < 0 ? 0 : floor(p / 4), n = band.length, K = b < 1 ? 'in' : p >= song.end ? 'all' : ['all', 0, 1, 'low', 2, 'me', 3, 'all'][(b - 1) % 8], s = K === 0 || K === 1 || K === 2 || K === 3 ? K % n : K, now2 = b + ':' + (p >= song.end); if (shot !== now2) { shot = now2; shotT = 0; c.snapCam(); /* 가까이 볼 때는 관객이 앞을 가리지 않게 */ const near = typeof s === 'number' || s === 'me'; for (const q of crowd) q.m.visible = !near; c.stage.hide(near); } shotT += 1 / 60; const u = p / 4 - b, a = band[s];
      if (K === 'in') fit(X, 1.7, Z, 6.6 - max(0, p) * .35, 4.6, .3, 0, 11.5); else if (a && typeof s === 'number') fit(a.x + (a.x > X ? -.18 : .18), a.y + .75, a.z + .3, 2.7 - u * .3, 2.5, .16, (a.x > X ? -.34 : .34) * (1 - u * .4)); else if (s === 'me') fit(X, 1.35, Z + .6, 2.9 - u * .3, 2.7, .12, -.22 + u * .44); else if (s === 'low') fit(X, 1.6, Z, 4.7, 3.5, .15, -.2 + u * .4, 11.5); else fit(X, 1.62, Z + .3, 5.5 - (p >= song.end ? 0 : u * .3), 3.9, .2, 0, 11.5); return true;
    }
    if (st === 'bow' || st === 'end') fit(X, 1.45, Z + 1.5, 5.4, 4.3, .22, 0, 11.5); else { const D = st === 'pick' ? fit(X, 1.5, Z + .6, 4.9, 3.5, .22) : fit(X, 1.28, Z + .4, 4.9, 3.75, .29), near = D < 13.5; /* 납작한 화면에서는 카메라가 가까워서 관객이 앞을 가린다 */ for (const q of crowd) q.m.visible = !near; if (near !== hid) { hid = near; c.stage.hide(near); } } return true;
  }
  /* 무대의 친구를 누르면 그 친구가 악기를 고른다 */
  function tap(e) { if (st === 'off') return false; if (st === 'show') { return true; } const q = e && c.ray(e); if (q && (st === 'edit' || st === 'pick')) { const o = q.origin, d = q.direction, f = a => { const p = [a.x - o.x, a.y + .7 - o.y, a.z - o.z], k = p[0] * d.x + p[1] * d.y + p[2] * d.z; return Math.hypot(p[0] - d.x * k, p[1] - d.y * k, p[2] - d.z * k); }, L = [...band.map((a, i) => [f(a), 'b', i]), ...crowd.map((a, i) => [f(a), 'c', i])].sort((a, b) => a[0] - b[0])[0]; if (L && L[0] < .75) { if (L[1] === 'c') { if (P && st === 'edit') ask(L[2]); else { jump(crowd[L[2]]); sfx.friend(2); } } else if (st === 'edit') { sel = L[2] + 1; riffOne(L[2]); lab(); } else riff(band[L[2]].kind); } } return true; }
  const riffOne = i => { const a = band[i]; jump(a); tap1({ n: 76, i: PLAYS[a.kind][0] }); sound({ f: i, r: 2 }); };
  function stop() { if (st !== 'off') { halt(); V?.close(.1); V = null; real = false; band.concat(crowd).forEach(a => a.tag?.remove()); band = []; crowd = []; kit.lose(); kit.forget(); G = null; kit.shut(); box = null; $('clap').hidden = true; document.body.classList.remove('inderby', 'inpals', 'ingig', 'inshow'); hero.y = 0; hero.cheer = 0; c.close(0); } st = 'off'; }
  return {
    /* 밤에는 무대 조명이 켜진다 */ fires: () => lit ? [{ x: X, z: Z + .6, y: -9, r: 5.6, k: .95 }, { x: X, z: Z + 3.2, y: -9, r: 4.6, k: .3 }] : [],
    start() { st = 'off'; hid = false; lit = 0; }, step, view, tap, stop, menu, begin, leave, card, near: () => null, press: () => { if (st === 'show') clapNow(); else if (st === 'edit') { run ? halt() : loop(); lab(); } return true; }, get busy() { return st !== 'off'; },
    pose(m) { if (st === 'off' || st === 'wait' || hero.cheer > 0) return; const b = m.b; b.armR?.rotation.set(-1.02 - sin(kickP * PI) * .55, 0, -.2); b.armL?.rotation.set(-1.02 - sin(clapP * PI) * .55, 0, .2); },
    songs: () => my().songs, title: id => { const q = find(id); return q ? title(q) : ''; }, cover: id => { const q = find(id); return q ? cover(q) : ''; }, songT: title,
    get st() { return st; }, get song() { return song; }, get puzzle() { return P; }, get band() { return band; }, get crowd() { return crowd; }, get ok() { return wasOk; }, get cur() { return cur; }, pos: () => pos(), clap: () => clapNow(), solve() { if (P && st === 'edit') { song.g[0] = copy(P.L); paint(); judge(); lab(); } }, redraw() { paint(); if (P) judge(); lab(); }, showNow: () => show(), get cheer() { return cheer; }, get total() { return TOTAL(); }, get area() { return area; },
  };
}
