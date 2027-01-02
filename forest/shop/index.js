// 꾸미기 물건 모두와 마을 등급
import { DECOS, META, PAL, PALN, old, up, dn } from './base.js';
import '../decos.js'; import '../lost.js'; import '../town/plush.js'; import '../town/partyart.js'; import '../town/derbyart.js'; import '../town/seasonart.js'; import '../town/kiteart.js'; import '../town/fireart.js'; import '../town/nestart.js'; import '../town/leafart.js'; import '../town/museart.js'; import '../town/fashionart.js'; import '../town/skyart.js'; import '../town/wildart.js'; import './plants.js'; import './things.js'; import './town.js'; import '../style/gear.js'; import './big.js';
export { SURF, lay } from './ground.js'; export { META, PAL, PALN };
old('flower', 1, .6, ['flowers']); old('deco', 1, .3, ['lamp']); old('home', 1, .7, ['bench']); old('home', 2, .6, ['mushroom']); old('home', 2, 0, ['picnic']); old('build', 2, 1.1, ['tent']); old('play', 2, 1.1, ['tramp']);
old('food', 3, .8, ['cake']); old('water', 3, 1.1, ['fountain']); old('build', 4, 1.1, ['mill']); old('build', 5, 1.1, ['house']); old('deco', 5, 0, ['rainbow']); old('water', 6, 1.1, ['swanboat']); old('play', 6, 1.1, ['snail']); old('play', 8, 1, ['balloon']); old('play', 10, 2.35, ['carousel']); old('build', 12, 1.8, ['castle']);
const prize = k => ({ t: /^toy:/.test(DECOS[k][3]) ? 'toy' : 'gift', lv: 1, r: /m_band/.test(k) ? 2 : /d_ndoll|d_ncart|d_sking|d_kdragon|d_flamp|d_lgold|d_mslide|d_mgold|d_mdino|d_fstage|d_ygate|d_ycas|d_ssun|t_camp/.test(k) ? 1.5 : /d_dino|d_bmoon|d_pkiln/.test(k) ? 1.35 : /castle|gate|piano|m_box|d_chest|d_spade|d_dpod|d_dking|d_dtub|d_sduck|d_sfort|d_kpin|d_kstand|d_fjar|d_fmat|d_ftree|d_lbask|d_lcart|d_lhome|d_mtank|d_frack|d_yswing|d_npaint|d_nkey|d_dbell|d_dnap|d_dsun|d_bnest|d_dtab|d_dbag|d_dscr|d_drat|d_pwheel|d_pjars|d_bmob|d_blamp|d_wcart|d_sjar|t_tower|t_king|w_conch|w_mill|w_parasol|w_hive/.test(k) ? 1.1 : .8, cols: null });
for (const k in DECOS) if (DECOS[k][3] && META[k]?.t !== 'pack') META[k] = prize(k);
/* 놀이마다 주는 선물은 놀이 파일에서 나중에 더해지기도 한다. 목록을 쓰기 전에 빠진 것이 없게 채운다 */
export const enroll = () => { for (const k in DECOS) META[k] ??= DECOS[k][3] ? prize(k) : { t: 'deco', lv: 1, r: .6, cols: null }; }; enroll();
// 끝 등급까지 새 물건이 나오도록, 적어 둔 등급과 값의 차례대로 고르게 나눈다 (뒤로 갈수록 적고 귀하다)
const SHARE = [22, 22, 20, 18, 16, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 5, 4, 3, 2, 2], line = Object.keys(DECOS).filter(k => !DECOS[k][3]).sort((a, b) => META[a].lv - META[b].lv || DECOS[a][1] - DECOS[b][1]);
SHARE.forEach((n, i) => { for (const k of i < 19 ? line.splice(0, n) : line) META[k].lv = i + 1; });
export const KINDS = { pack: '꾸러미', tree: '나무', flower: '꽃', grass: '풀·텃밭', path: '길', fence: '울타리', home: '가구', play: '놀이터', water: '물가', food: '먹거리', deco: '장식', build: '집', toy: '말랑 인형', gift: '기념품' };
export const byKind = t => (enroll(), Object.keys(DECOS)).filter(k => META[k].t === t).sort((a, b) => META[a].lv - META[b].lv || DECOS[a][1] - DECOS[b][1]);
// 마을 등급: 모험 점수가 이만큼 모이면 한 등급씩 오른다
export const RANKS = [0, 4, 9, 15, 22, 30, 39, 49, 60, 72, 85, 99, 114, 130, 147, 165, 184, 204, 225, 250];
export const rankOf = p => RANKS.filter(n => p >= n).length;
export const newAt = r => (enroll(), Object.keys(DECOS)).filter(k => META[k].lv === r && !DECOS[k][3]);
// 처음 보이는 색: 가게가 알록달록해 보이게 물건마다 다르게
export const defCol = k => { const m = META[k]; if (m?.cols !== PAL || m.t === 'pack') return 0; let h = 7; for (const c of k) h = (h * 31 + c.charCodeAt(0)) % 9973; return h % 7; };
