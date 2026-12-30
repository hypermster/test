// 마을의 때: 아침, 낮, 노을, 밤. 시계를 따라 저절로 바뀌고, 「하늘 고르기」에서 마음대로 고를 수도 있다
export const TIMES = ['morn', 'day', 'dusk', 'night'];
const HOUR = { morn: 8, day: 13, dusk: 18, night: 21 };
export const byClock = (h = new Date().getHours()) => h < 6 || h >= 19 ? 'night' : h < 10 ? 'morn' : h < 17 ? 'day' : 'dusk';
export const timeNow = S => TIMES.includes(S?.air?.t) ? S.air.t : byClock();
// 마을의 날씨: 맑음, 비(겨울에는 함박눈), 바람, 무지개. 두 시간마다 바뀌고, 비가 그친 다음에는 무지개가 뜬다
export const SKIES = ['clear', 'rain', 'wind', 'bow'];
const dice = n => { let h = Math.imul(n + 0x9e37, 0x9e3779b1) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; return ((h ^ h >>> 16) >>> 0) % 100; }, kind = n => { const r = dice(n); return r < 22 ? 'rain' : r < 46 ? 'wind' : 'clear'; };
export const bySky = (d = new Date()) => { const n = Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 72e5), k = kind(n); return k === 'clear' && kind(n - 1) === 'rain' ? 'bow' : k; };
/* 고른 날씨는 그날 하루만 이어진다 */
export const dayNow = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5);
export const skyNow = S => SKIES.includes(S?.air?.w) && (S.air.wd == null || S.air.wd === dayNow()) ? S.air.w : bySky();
// 노래, 물고기, 창밖 하늘도 마을의 때를 따른다
export const hourNow = S => TIMES.includes(S?.air?.t) ? HOUR[S.air.t] : new Date().getHours();
