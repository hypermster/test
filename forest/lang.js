// 여러 나라 말: 한국어 글을 그대로 열쇠로 쓰고, 다른 말은 lang/*.js 사전에서 찾는다. 사전에 없으면 한국어가 나온다.
// 사전 글의 {0}은 끼워 넣을 자리, {0|star|stars}는 그 수가 하나일 때와 여럿일 때 다른 낱말이다.
export const LANGS = { en: 'English', ko: '한국어', es: 'Español', ja: '日本語', pt: 'Português', de: 'Deutsch', fr: 'Français' };
// 주아체에는 한글과 영어 글자만 있어서, 다른 말은 그 말을 고를 때 어울리는 글꼴을 따로 받는다
const LATIN = 'Fredoka:wght@500', FONT = { es: LATIN, pt: LATIN, de: LATIN, fr: LATIN, ja: 'M+PLUS+Rounded+1c:wght@700' };
export const MISS = new Set();                 // 사전에 빠진 글 (시험에서 확인)
const KO = /[가-힣]/, KEY = 'forest-rescue-lang', SRC = [];
let D = {}, cur = 'ko';
export const lang = () => cur;
export const tr = (s, ...a) => { if (cur !== 'ko' && !(s in D) && KO.test(s)) MISS.add(s); return (D[s] ?? s).replace(/\{(\d)(?:\|([^|}]*)\|([^}]*))?\}/g, (_, i, one, many) => one === undefined ? a[i] : +a[i] === 1 ? one : many); };
// tt`별이 ${n}개 더 필요해요` → '별이 {0}개 더 필요해요'를 사전에서 찾는다
export const tt = (s, ...a) => tr(s.reduce((o, x, i) => `${o}{${i - 1}}${x}`), ...a);
// 받침에 맞는 조사는 한국어일 때만 붙인다
export const has = (w, a, b) => { if (cur !== 'ko') return w; const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
// 이름표처럼 표에 적힌 글은 원래 글을 기억해 두었다가 말이 바뀔 때마다 통째로 갈아 끼운다
export function keep(...tables) { const go = o => { for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'string') { if (KO.test(v)) SRC.push([o, k, v]); } else if (v && (Array.isArray(v) || Object.getPrototypeOf(v) === Object.prototype)) go(v); } }; tables.forEach(go); }
export function keepPage(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (KO.test(w.currentNode.data) && w.currentNode.parentNode.tagName !== 'SCRIPT') SRC.push([w.currentNode, 'data', w.currentNode.data.trim()]);
  for (const e of root.querySelectorAll('[aria-label]')) if (KO.test(e.ariaLabel ?? e.getAttribute('aria-label'))) SRC.push([e, 'ariaLabel', e.getAttribute('aria-label')]);
}
export async function setLang(l) {
  if (!LANGS[l]) l = 'en'; try { D = l === 'ko' ? {} : (await import(`./lang/${l}.js`)).default; cur = l; } catch (e) { console.warn(e.message); return; }
  if (FONT[l] && !document.getElementById(FONT[l])) document.head.append(Object.assign(document.createElement('link'), { id: FONT[l], rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=${FONT[l]}&display=swap` }));
  document.documentElement.lang = l; for (const [o, k, s] of SRC) o[k] = tr(s); document.title = tr('숲속 마을 구조대');
}
export const pickLang = l => { try { localStorage.setItem(KEY, l); } catch { /* 저장소를 못 쓰면 이번만 */ } return setLang(l); };
// 고른 적이 있으면 그 말, 예전부터 하던 사람은 한국어, 처음이면 기기에서 쓰는 말
export const firstLang = played => { try { const l = localStorage.getItem(KEY); if (l) return l; } catch { /* 무시 */ } return played ? 'ko' : (navigator.languages || [navigator.language || 'en']).map(l => l.slice(0, 2).toLowerCase()).find(l => LANGS[l]) || 'en'; };
