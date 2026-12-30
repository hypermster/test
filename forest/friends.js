// 우정 하트: 같이 놀고, 먹이고, 부탁을 들어주면 자란다. S.love[동물] 의 수를 다섯 칸 하트로 보여 준다
export const HEARTS = [1, 3, 5, 9, 14];
export const heartsOf = n => HEARTS.filter(k => (n || 0) >= k).length;
/* 하트 다섯 칸: 가득 찬 것과, 지금 자라고 있는 것 */
export const fillOf = n => HEARTS.map((k, i) => { const a = i ? HEARTS[i - 1] : 0; return Math.max(0, Math.min(1, ((n || 0) - a) / (k - a))); });
export const heartRow = (icon, n, cls = '') => `<span class="hrt ${cls}" data-n="${n || 0}">${fillOf(n).map(v => `<i style="--v:${Math.round(v * 100)}%">${icon('heart')}<b>${icon('heart', 'heart')}</b></i>`).join('')}</span>`;
export const allHearts = (S, kinds) => kinds.reduce((v, k) => v + heartsOf(S.love?.[k]), 0);
/* 하트를 n 만큼 더하고, 새로 채운 칸(1부터 5)을 돌려준다 */
export function grow(S, k, n) { S.love ??= {}; const a = S.love[k] || 0, b = a + n; S.love[k] = b; return HEARTS.map((v, i) => a < v && b >= v ? i + 1 : 0).filter(Boolean); }
