// 마을의 때: 아침, 낮, 노을, 밤. 시계를 따라 저절로 바뀌고, 「하늘 고르기」에서 마음대로 고를 수도 있다
export const TIMES = ['morn', 'day', 'dusk', 'night'];
const HOUR = { morn: 8, day: 13, dusk: 18, night: 21 };
export const byClock = (h = new Date().getHours()) => h < 6 || h >= 19 ? 'night' : h < 10 ? 'morn' : h < 17 ? 'day' : 'dusk';
export const timeNow = S => TIMES.includes(S?.air?.t) ? S.air.t : byClock();
// 노래, 물고기, 창밖 하늘도 마을의 때를 따른다
export const hourNow = S => TIMES.includes(S?.air?.t) ? HOUR[S.air.t] : new Date().getHours();
