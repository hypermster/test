// 소리는 모두 코드로 만든다: 오르골 같은 노래와 효과음
let ac, out, mus, on = true, fast = 1, song = 0, step = 0, next = 0, timer;
export function wakeSound() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = on ? .5 : 0; out.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .34; mus.connect(out); next = ac.currentTime + .1; timer = setInterval(tick, 60); } if (ac.state === 'suspended') ac.resume(); }
export function setSound(v) { on = v; if (ac) out.gain.setTargetAtTime(v ? .5 : 0, ac.currentTime, .05); }
export const pace = v => { fast = v; };      // 노래 빠르기 (끝없는 도전에서 점점 빨라진다)
export function music(i) { fast = 1; song = i < 0 ? -1 : i % SONGS.length; step = 0; }
const hz = n => 440 * 2 ** ((n - 69) / 12);
function note(n, t, len, vol, type = 'triangle', to = out, slide = 0) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(hz(n), t); if (slide) o.frequency.exponentialRampToValueAtTime(hz(n + slide), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(to); o.start(t); o.stop(t + len + .02); }
// 화음(근음, 장3도/단3도)과 가락. 0은 쉼
const SONGS = [
  { bpm: 92, root: 60, ch: [[0, 4], [9, 3], [5, 4], [7, 4]], mel: [7, 0, 4, 7, 12, 0, 9, 0, 7, 0, 4, 0, 2, 4, 0, 0, 5, 0, 9, 12, 14, 0, 12, 9, 7, 0, 11, 0, 14, 0, 0, 0] },
  { bpm: 112, root: 62, ch: [[0, 4], [7, 4], [9, 3], [5, 4]], mel: [4, 0, 7, 0, 9, 7, 4, 0, 2, 0, 7, 0, 11, 0, 7, 0, 12, 0, 9, 7, 4, 0, 7, 0, 5, 9, 0, 12, 9, 0, 7, 0] },
  { bpm: 104, root: 65, ch: [[0, 4], [5, 4], [2, 3], [7, 4]], mel: [12, 0, 0, 7, 9, 0, 7, 0, 5, 0, 9, 0, 12, 0, 0, 0, 14, 0, 12, 0, 9, 0, 5, 0, 7, 0, 11, 7, 14, 0, 0, 0] },
  { bpm: 98, root: 57, ch: [[0, 3], [8, 4], [3, 4], [10, 4]], mel: [12, 0, 15, 0, 19, 0, 15, 12, 15, 0, 12, 0, 8, 0, 0, 0, 10, 0, 15, 0, 19, 0, 22, 0, 19, 0, 17, 0, 14, 0, 0, 0] },
  { bpm: 96, root: 67, ch: [[0, 4], [4, 3], [5, 4], [7, 4]], mel: [12, 7, 4, 7, 12, 0, 16, 0, 11, 7, 4, 7, 11, 0, 0, 0, 12, 9, 5, 9, 14, 0, 12, 0, 11, 0, 7, 0, 14, 0, 0, 0] },
  { bpm: 124, root: 60, ch: [[0, 4], [5, 4], [9, 3], [7, 4]], mel: [12, 12, 0, 7, 0, 9, 7, 0, 5, 0, 9, 0, 12, 14, 0, 0, 16, 0, 14, 12, 0, 9, 12, 0, 11, 0, 14, 0, 7, 7, 0, 0] },
];
function tick() {
  if (ac.state !== 'running') return; if (next < ac.currentTime - .3) next = ac.currentTime + .05;
  if (song < 0) { next = ac.currentTime + .1; return; } while (next < ac.currentTime + .2) { const s = SONGS[song], c = s.ch[(step >> 3) % 4], b = step % 8, e = 30 / s.bpm / fast; if (b === 0) note(s.root + c[0] - 24, next, e * 6, .5, 'sine', mus); if (b % 2) note(s.root + c[0] - 12 + [0, c[1], 7, 12][b >> 1], next, e * 2.4, .16, 'triangle', mus); const m = s.mel[step % 32]; if (m && (step >> 5) % 3 !== 2) { note(s.root + m + 12, next, e * 3.2, .3, 'sine', mus); note(s.root + m + 24, next, e * 1.4, .07, 'sine', mus); } next += e; step++; }
}
const p = f => (...a) => { if (ac && on) f(ac.currentTime, ...a); };
// 바람 소리 같은 잡음: 바스락, 푸슝, 첨벙
let hush; const noise = (t, len, vol, f0, f1 = f0, q = 1.2) => { if (!hush) { hush = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hush.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hush; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + len + .02); };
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
  puff: p(t => { noise(t, .3, .3, 500, 1600, .8); note(58, t, .2, .16, 'sine', out, 9); }), squeak: p(t => { note(some(88, 91), t, .09, .2, 'sine', out, 5); note(some(91, 94), t + .11, .12, .18, 'sine', out, -4); }), chirp: p(t => { for (let k = 0; k < 4; k++) note(some(98, 103), t + k * .11, .07, .12, 'sine', out, k % 2 ? 5 : -4); }), croak: p(t => { for (let k = 0; k < 2; k++) { note(47, t + k * .2, .15, .36, 'sawtooth', out, 5); note(54, t + k * .2, .13, .16, 'square', out, 4); } }), drip: p(t => note(some(82, 94), t, .07, .07, 'sine', out, 6)), munch: p(t => { noise(t, .08, .34, 1500, 700); noise(t + .1, .07, .24, 1900, 900); }), buzz: p(t => { for (let k = 0; k < 3; k++) note(57 + k, t + k * .16, .2, .1, 'sawtooth', out, k % 2 ? -2 : 2); }), choo: p((t, one) => { noise(t, .14, .26, 1100, 700); noise(t + .2, .14, .2, 1100, 700); if (one) return; for (const k of [0, .42]) [67, 71, 74].forEach(n => note(n, t + .45 + k, k ? .6 : .26, .14, 'triangle')); }), giggle: p((t, n = 1) => { for (let k = 0; k < 3; k++) note(76 + n * 2 - k * 2, t + k * .075, .07, .16, 'triangle', out, 3); }), twinkle: p(t => seq(t, [96, 100, 103, 108], .06, .4, .1, 'sine')),
};
