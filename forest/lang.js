// 여러 나라 말: 한국어 글을 그대로 열쇠로 쓰고, 다른 말은 lang/*.js 사전에서 찾는다. 사전에 없으면 한국어가 나온다.
export const LANGS = { ko: '한국어', en: 'English' };
let D = {}, cur = 'ko';
export const lang = () => cur;
export const tr = (s, ...a) => (D[s] ?? s).replace(/\{(\d)\}/g, (_, i) => a[i]);
export async function setLang(l) { if (!LANGS[l]) l = 'en'; D = l === 'ko' ? {} : (await import(`./lang/${l}.js`)).default; cur = l; document.documentElement.lang = l; }
export const firstLang = () => { const l = (navigator.language || 'ko').slice(0, 2).toLowerCase(); return LANGS[l] ? l : 'en'; };
