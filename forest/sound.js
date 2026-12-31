// 소리는 모두 코드로 만든다: 노래는 music/ 의 악단이 연주하고, 여기서는 효과음을 낸다
import { makeBand, SONGS, MINE } from './music/band.js'; import { NUM } from './music/songs.js';
let ac, out, mus, band, on = true, fast = 1, list = ['home'], turn = 0, key = 'home', now = null, timer; const been = {}, ears = new Set();
export function wakeSound() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = on ? .5 : 0; out.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .5; mus.connect(out); band = makeBand(ac, mus); timer = setInterval(tick, 90); } if (ac.state !== 'running') ac.resume(); }
export function setSound(v) { on = v; if (ac) out.gain.setTargetAtTime(v ? .5 : 0, ac.currentTime, .05); }
export const beatOf = id => now?.id === id && ac.state === 'running' ? now.now(fast) : null;      // 지금 몇째 박인가 (소리가 없으면 null)
export const pace = v => { fast = v; };      // 노래 빠르기 (끝없는 도전에서 점점 빨라진다)
// 노래 바꾸기: 이름, 이름 여럿(한 바퀴씩 돌아가며), 예전 숫자. 같은 노래면 끊지 않고 이어 간다. -1 은 조용히
const nameOf = i => SONGS[i] || MINE.has(i) ? i : NUM[i % NUM.length] || 'home', shut = d => { if (now) { been[now.id] = now.at(); now.close(ac.currentTime, d); now = null; } };
export function music(i, again) { fast = 1; const L = i === -1 ? [] : [i].flat().map(nameOf), k = L.join(); if (k === key && !again) return; key = k; list = L; turn = 0; if (again) delete been[L[0]]; shut(.5); }
export const playing = () => list[turn] || null, onHear = f => ears.add(f); export { SONGS };
/* 밴드 놀이: 음을 하나씩 바로 친다. 소리가 꺼져 있거나 아직 깨어나지 않았으면 아무것도 하지 않는다 */
export const jam = { on: () => !!ac && ac.state === 'running', now: () => ac.currentTime, open: v => ac ? band.live(v) : null }, ownSong = (id, f) => { if (f) MINE.set(id, f); else MINE.delete(id); band?.forget(id); if (!f && key.split(',').includes(id)) music(-1); }, isOwn = id => MINE.has(id);
const hz = n => 440 * 2 ** ((n - 69) / 12);
function note(n, t, len, vol, type = 'triangle', to = out, slide = 0) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(hz(n), t); if (slide) o.frequency.exponentialRampToValueAtTime(hz(n + slide), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(to); o.start(t); o.stop(t + len + .02); }
function tick() {
  if (ac.state !== 'running' || !list.length) return; const t = ac.currentTime; if (now?.round() && list.length > 1) { const old = now.id; shut(1.2); delete been[old]; turn = (turn + 1) % list.length; }
  if (!now) { const id = list[turn]; now = band.open(id, t, been[id]); ears.forEach(f => f(id)); } now.late(t); now.step(t + (document.hidden ? 1.4 : .32), fast, !on);
}
const p = f => (...a) => { if (ac && on) f(ac.currentTime, ...a); };
// 바람 소리 같은 잡음: 바스락, 푸슝, 첨벙
let hush; const hiss = () => { if (!hush) { hush = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hush.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } }, noise = (t, len, vol, f0, f1 = f0, q = 1.2) => { hiss(); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hush; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + len + .02); };
/* 비와 바람의 소리: 마을에 비가 오거나 바람이 불 때 잔잔하게 깔린다 */
let amb; export function weatherSound(rain, wind) {
  if (!ac) return; if (!amb) { if (!(rain || wind) || ac.state !== 'running') return; hiss(); amb = [[2600, .5, 'highpass'], [430, .7, 'bandpass']].map(([f, q, type]) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hush; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(); return { b, g, v: 0 }; }); }
  const t = ac.currentTime; [rain * .055, wind * .34].forEach((v, i) => { const a = amb[i]; if (Math.abs(a.v - v) > .001) a.g.gain.setTargetAtTime(a.v = v, t, .5); }); if (wind > .02) amb[1].b.frequency.setTargetAtTime(430 + 260 * wind * Math.sin(t * .9) + 120 * Math.sin(t * 2.3), t, .3);
}
const some = (a, b) => a + Math.random() * (b - a);
const seq = (t, ns, gap, len, vol, type) => ns.forEach((n, i) => note(n, t + i * gap, len, vol, type));
let cn = 0, ct = 0;
export const sfx = {
  note: p((t, n, len = .3) => { note(n, t, len + .15, .3, 'triangle'); note(n + 12, t, len, .08, 'sine'); }),
  soft: p((t, n, len = .3) => note(n, t, len, .14, 'triangle')),
  pop: p(t => note(76, t, .12, .25, 'sine', out, 7)), throw: p(t => note(84, t, .16, .13, 'triangle', out, 9)), hit: p(t => note(88 + Math.random() * 5 | 0, t, .14, .2, 'sine')), no: p(t => seq(t, [62, 58], .11, .2, .25)),
  coin: p(t => { cn = t - ct < .5 ? Math.min(cn + 1, 9) : 0; ct = t; note([79, 81, 84, 86, 88, 91, 93, 96, 98, 100][cn], t, .22, .16, 'sine'); }),
  friend: p((t, n = 1) => seq(t, [72, 76, 79].map(x => x + Math.min(n, 8)), .075, .28, .28)), bloom: p(t => seq(t, [67, 71, 74, 79, 83, 86, 91], .07, .55, .26)), cheer: p(t => seq(t, [79, 83, 86, 91], .06, .32, .25)), wet: p(t => { note(70, t, .35, .25, 'sine', out, -14); note(64, t + .08, .3, .2, 'sine', out, -12); }), thunder: p(t => { note(38, t, 1.1, .5, 'triangle', out, -7); note(33, t + .1, 1.3, .4, 'sine', out, -5); }), rush: p(t => { seq(t, [60, 64, 67, 72, 76, 79, 84, 88, 91, 96], .045, .5, .22); note(48, t, .8, .3, 'triangle', out, 12); }), crash: p(t => { note(50, t, .45, .5, 'triangle', out, -16); seq(t + .12, [70, 65, 60, 53], .1, .22, .22); }), win: p(t => seq(t, [72, 76, 79, 84, 79, 84, 88, 91], .13, .6, .3)),
  // 마을에서 무엇을 눌렀을 때 나는 작은 소리들. 누를 때마다 높이가 조금씩 다르다
  rustle: p(t => { noise(t, .22, .3, some(2600, 3600), 1800); noise(t + .13, .26, .24, some(3200, 4300), 2200); }), knock: p((t, k = 0) => { note(55 + k * 3 + some(-.5, .5), t, .09, .5, 'triangle', out, -5); noise(t, .05, .28, 900 + k * 160); }), boing: p(t => { note(some(52, 56), t, .3, .32, 'sine', out, 16); note(some(64, 67), t + .02, .24, .12, 'triangle', out, 12); }), bounce: p((t, v = 1) => note(some(50, 53), t, .14, .34 * v, 'sine', out, 6)), step: p(t => { noise(t, .1, .13, some(700, 1100)); note(some(66, 70), t, .1, .07, 'sine'); }), click: p(t => { note(96, t, .04, .12, 'square'); note(84, t + .05, .06, .1, 'square'); }),
  // 집 안의 소리
  flush: p(t => { noise(t, .9, .4, 1500, 320, .8); note(58, t + .1, .6, .16, 'sine', out, -14); }), spin: p(t => { for (let k = 0; k < 5; k++) note(60 + k % 2 * 4, t + k * .13, .16, .12, 'triangle', out, 3); }), ring: p(t => { for (const k of [0, .45]) for (let i = 0; i < 5; i++) note(i % 2 ? 91 : 88, t + k + i * .06, .07, .13, 'triangle'); }), cuckoo: p(t => { for (const k of [0, .75]) { note(79, t + k, .24, .26, 'sine'); note(75, t + k + .28, .36, .26, 'sine'); } }), bubble: p(t => { for (let k = 0; k < 3; k++) note(some(62, 74), t + k * .09, .08, .13, 'sine', out, 9); }),
  // 양 몰이: 멍멍, 메에에
  woof: p(t => { for (const k of [0, .17]) { note(some(57, 59), t + k, .1, .3, 'sawtooth', out, -9); note(some(69, 71), t + k, .08, .2, 'triangle', out, -10); noise(t + k, .07, .22, 900, 420, .9); } }), baa: p((t, hi = 0) => { const n = 62 + hi * 7 + some(-1, 1); for (let k = 0; k < 7; k++) note(n - k * .25, t + k * .062, .075, .15 - k * .012, 'sawtooth', out, k % 2 ? 1.6 : -1.6); note(n + 12, t, .42, .05, 'triangle', out, -2); }),
  // 불꽃놀이: 쉬이익 올라가고 펑
  whee: p((t, k = 1) => { note(74, t, 1.1, .07 * k, 'sine', out, 20); noise(t, .8, .12 * k, 900, 3200, 2); }), boom: p((t, k = 1) => { note(43 - k * 3, t, .5 + k * .15, .42 + k * .06, 'sine', out, -14); noise(t, .4 + k * .15, .3 + k * .08, 420, 110, .7); for (let i = 0; i < 4 + k * 4; i++) noise(t + .3 + some(0, .8), .05, .1, some(2600, 5200), 2400, 3); }),
  puff: p(t => { noise(t, .3, .3, 500, 1600, .8); note(58, t, .2, .16, 'sine', out, 9); }), squeak: p(t => { note(some(88, 91), t, .09, .2, 'sine', out, 5); note(some(91, 94), t + .11, .12, .18, 'sine', out, -4); }), chirp: p(t => { for (let k = 0; k < 4; k++) note(some(98, 103), t + k * .11, .07, .12, 'sine', out, k % 2 ? 5 : -4); }), croak: p(t => { for (let k = 0; k < 2; k++) { note(47, t + k * .2, .15, .36, 'sawtooth', out, 5); note(54, t + k * .2, .13, .16, 'square', out, 4); } }), drip: p(t => note(some(82, 94), t, .07, .07, 'sine', out, 6)), munch: p(t => { noise(t, .08, .34, 1500, 700); noise(t + .1, .07, .24, 1900, 900); }), buzz: p(t => { for (let k = 0; k < 3; k++) note(57 + k, t + k * .16, .2, .1, 'sawtooth', out, k % 2 ? -2 : 2); }), choo: p((t, one) => { noise(t, .14, .26, 1100, 700); noise(t + .2, .14, .2, 1100, 700); if (one) return; for (const k of [0, .42]) [67, 71, 74].forEach(n => note(n, t + .45 + k, k ? .6 : .26, .14, 'triangle')); }), giggle: p((t, n = 1) => { for (let k = 0; k < 3; k++) note(76 + n * 2 - k * 2, t + k * .075, .07, .16, 'triangle', out, 3); }), twinkle: p(t => seq(t, [96, 100, 103, 108], .06, .4, .1, 'sine')),
};
