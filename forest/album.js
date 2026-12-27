// 바닷속 사진첩: 누구를 찍었는지, 가장 멋진 사진, 별을 이 기기에 간직한다. 사진은 크기 때문에 따로 담아 둔다
import * as THREE from './vendor/three.module.min.js';
import { tr } from './lang.js';
import { DECOS } from './models.js';
import { BOARD } from './decos.js';
// 이름, 최고의 순간에 붙는 말, 힌트 두 가지
export const SEAFOLK = {
  crab: ['수줍은 소라게', '집게 만세!', ['움직이면 무서워… 살살!', '가만히 있어 주면 인사할게.']],
  puff: ['깜짝 복어', '빵빵해졌다!', ['바짝 다가오면 깜짝 놀랄 거야!']],
  horse: ['단짝 해마', '몸으로 만든 하트!', ['춤추고 싶은데 노래가 없네…']],
  octo: ['항아리 문어', '무지개 변신!', ['꼬르륵… 배고파서 못 나가겠어.']],
  trio: ['말미잘 삼형제', '셋이 다 모였다!', ['어두워서 안 보여. 거기 누구야?']],
  turtle: ['거북 할아버지', '빙글 한 바퀴!', ['쿨쿨… 맛있는 냄새가 나면 깰지도…']],
  eel: ['멋쟁이 장어', '리본 완성!', ['간식 주면 멋진 묘기 보여 줄게!']],
  ray: ['모래 이불 가오리', '날개 활짝!', ['불빛이 닿으면 간지러워!']],
  garden: ['정원장어 합창단', '다 함께 랄랄라!', ['환하고 시끄러우면 부끄러워…', '우리랑 같이 노래할래?']],
  dolphin: ['거품 고리 돌고래', '고리 통과!', ['노랫소리가 들리면 달려갈게!']],
  jelly: ['해파리 가족', '무지개 불꽃!', ['깜깜해지면 우리가 반짝일 텐데.']],
  angler: ['초롱아귀', '초롱초롱 콘서트!', ['앗, 눈부셔! 불 좀 꺼 줄래?', '초롱불은 노래를 좋아해.']],
  squid: ['묘기 오징어', '공 셋 던지기!', ['던지고 받을 간식 없을까?', '하나 더! 하나 더 던져 줘!']],
  dumbo: ['귀펄럭 문어', '꼭 안아 줄게!', ['밝은 건 무서워…', '깜깜하고 조용하면 놀러 갈게.']],
  whale: ['잠꾸러기 고래', '고래의 노래!', ['음냐… 어디서 노래가 들리나?', '한 번만 더 불러 줘!']],
  gold: ['황금 물고기', '행운이 온다!', ['']],
};
export const KINDS = Object.keys(SEAFOLK), nameOf = k => tr(SEAFOLK[k][0]), capOf = (k, s) => tr(s > 2 ? SEAFOLK[k][1] : s > 1 ? '조금만 더 기다려 볼까요?' : '무엇을 좋아할까요?');
const KEY = 'forest-photo-1'; let A;
export function album() { if (!A) { try { A = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { A = {}; } for (const k in A) if (!SEAFOLK[k] || !(A[k]?.s > 0) || typeof A[k].j !== 'string' || !A[k].j.startsWith('data:image/jpeg')) delete A[k]; } return A; }
export const starOf = k => album()[k]?.s || 0, totalStars = () => KINDS.reduce((s, k) => s + starOf(k), 0), shotCount = () => KINDS.filter(starOf).length;
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(A)); } catch { /* 저장할 자리가 없으면 이번에만 보인다 */ } };
// 별이 같거나 더 많을 때만 바꿔 끼운다. 자리가 모자라면 별만이라도 남긴다. 새로 만난 친구면 'new', 더 멋지면 'up'
export function keepPhoto(k, s, j) { const B = album(), was = starOf(k); if (s < was) return ''; B[k] = { s, j, t: Date.now(), f: B[k]?.f || 0 }; keep(); return !was ? 'new' : s > was ? 'up' : ''; }
// 단계마다 만나는 바다와 친구들
const SEAS = [['햇살 산호밭', ['crab', 'puff', 'horse', 'octo', 'trio']], ['가라앉은 배', ['turtle', 'eel', 'ray', 'garden', 'dolphin']], ['반짝이는 깊은 바다', ['jelly', 'angler', 'squid', 'dumbo', 'whale']], ['어디선가 가끔', ['gold']]];
const PRIZES = Object.keys(DECOS).filter(k => /^pho:/.test(DECOS[k][3])).map(k => [k, +DECOS[k][3].slice(4)]).sort((a, b) => a[1] - b[1]);   // 별을 모으면 받는 물건
const PAPER = ['#ffffff', '#ffd3e0', '#cfeaff', '#fff0b8', '#d6f3d2', '#e4d8ff'], best = () => { const B = album(); return Object.keys(B).sort((a, b) => B[b].s - B[a].s || B[b].t - B[a].t); };

/* ---------- 마을에 세우는 사진 게시판: 가장 멋진 사진 넉 장이 걸린다 ---------- */
const mats = {}; let plane;
export function boardPics(m) { const now = best().slice(0, 4).map(k => k + album()[k].t); for (const id in mats) if (!now.includes(id)) { mats[id].map.dispose(); mats[id].dispose(); delete mats[id]; } best().slice(0, 4).forEach((k, i) => { const p = album()[k], id = k + p.t, [x, y, a] = BOARD[i]; mats[id] ??= (() => { const t = new THREE.TextureLoader().load(p.j); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t }); })(); const q = new THREE.Mesh(plane ??= new THREE.PlaneGeometry(.72, .54), mats[id]); q.position.set(x, y + .02, .175); q.rotation.z = a; m.add(q); }); return m; }

export function makeAlbum({ S, $, icon, modal, sfx, hint, thumb, draw }) {
  const three = n => [1, 2, 3].map(i => icon('star', i <= n ? 'on' : '')).join('');
  const page = () => {
    const n = totalStars(), next = PRIZES.find(q => q[1] > n), B = album();
    return [tr('바다 사진첩 {0}/{1}', shotCount(), KINDS.length), `<div class="rank">${next ? `<img alt="" data-th="${next[0]}"><b>${tr(DECOS[next[0]][0])}</b><div class="bar"><i style="width:${n / next[1] * 100}%"></i><span>${tr('별 {0}개 더 모으면 선물', next[1] - n)}</span></div>` : `<b>${tr('최고의 바다 사진가가 되었어요!')}</b>`}</div>` + SEAS.map(([name, L]) => `<h3>${tr(name)} <small>${L.filter(starOf).length}/${L.length}</small></h3>` + L.map(k => `<button class="item pho ${B[k] ? '' : 'lock'}" data-pho="${k}" style="--f:${PAPER[B[k]?.f || 0]}">${B[k] ? `<img alt="" src="${B[k].j}"><u>${three(B[k].s)}</u>` : `<i>${icon('cam')}</i>`}<span>${B[k] ? nameOf(k) : '?'}</span></button>`).join('')).join('')];
  };
  function card(k, note = '') {
    const p = album()[k]; if (!p) { sfx.pop(); return hint(k === 'gold' ? tr('바닷속에서 아주 가끔 지나가요. 반짝이는 소리가 나면 얼른 찾아봐요!') : tr('깜짝 모험 「바닷속 사진 탐험」 {0}에서 만날 수 있어요.', tr(['쉬움', '보통', '어려움'][SEAS.findIndex(q => q[1].includes(k))])), 4); }
    modal(`<div class="shotc" style="--f:${PAPER[p.f || 0]}"><img alt="" src="${p.j}"><u>${three(p.s)}</u><b>${p.s > 2 ? capOf(k, 3) : nameOf(k)}</b><small>${p.s > 2 ? nameOf(k) : capOf(k, p.s)}</small></div>${note ? `<p>${note}</p>` : p.s < 3 ? `<p class="say2">“${SEAFOLK[k][2].map(q => tr(q)).join(' ')}”</p>` : ''}<div class="papers">${PAPER.map((c, i) => `<button data-k="f${i}" class="${i === (p.f || 0) ? 'on' : ''}" style="background:${c}" aria-label="${tr('종이 색')} ${i + 1}"></button>`).join('')}</div><div class="row"><button class="btn soft" data-k="ok">${tr('좋아요')}</button><button class="btn wide send" data-k="send">${icon('share')}${tr('사진 보내기')}</button></div>`,
      q => { if (q[0] === 'f') { p.f = +q[1]; keep(); draw(); card(k); } else if (q === 'send') send(k).then(r => r && card(k, r)); });
  }
  // 사진 한 장을 예쁜 종이에 담아 친구에게 보낸다. 보내기가 없는 기기에서는 사진 파일로 내려받는다
  async function send(k) {
    const cv = await poster(k), blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .9)), f = new File([blob], 'forest-sea-photo.jpg', { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f], title: tr('숲속 마을 구조대'), text: tr('내가 찍은 바다 친구, {0}!', nameOf(k)) }); return ''; } catch (e) { if (e.name === 'AbortError') return ''; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); return tr('사진을 내려받았어요! 친구에게 보내 보세요.');
  }
  async function poster(k) {
    const p = album()[k], im = new Image(); im.src = p.j; await im.decode(); const W = 1080, H = 1350, cv = document.createElement('canvas'), g = cv.getContext('2d'), F = getComputedStyle(document.body).fontFamily, L = g.createLinearGradient(0, 0, 0, H); cv.width = W; cv.height = H; L.addColorStop(0, '#9fe6f5'); L.addColorStop(1, '#3f8fdc'); g.fillStyle = L; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const x = (i * 397) % W, y = (i * 611) % H, r = 10 + (i * 7) % 34; g.globalAlpha = .28; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = .6; g.beginPath(); g.arc(x - r * .3, y - r * .3, r * .22, 0, 7); g.fill(); } g.globalAlpha = 1;
    const star = (x, y, r, c) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .52 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = '#ffffff'; g.stroke(); g.lineWidth = 12; g.strokeStyle = g.fillStyle = c; g.stroke(); g.fill(); }, fit = (t, y, s, c, w = 860) => { do g.font = `${s}px ${F}`; while (g.measureText(t).width > w && --s > 20); g.fillStyle = c; g.textAlign = 'center'; g.fillText(t, 0, y); };
    g.save(); g.translate(W / 2, 600); g.rotate(-.035); g.shadowColor = 'rgba(20,50,100,.35)'; g.shadowBlur = 44; g.shadowOffsetY = 20; g.fillStyle = PAPER[p.f || 0]; g.beginPath(); g.roundRect ? g.roundRect(-480, -500, 960, 1010, 34) : g.rect(-480, -500, 960, 1010); g.fill(); g.shadowColor = 'transparent'; g.imageSmoothingQuality = 'high'; g.drawImage(im, -440, -460, 880, 660); for (const i of [0, 1, 2]) star((i - 1) * 118, 214, 44, i < p.s ? '#ffc93c' : '#d9ccd3'); fit(p.s > 2 ? capOf(k, 3) : nameOf(k), 356, 88, '#f0527c'); fit(p.s > 2 ? nameOf(k) : tr('내가 찍은 바다 친구'), 440, 52, '#6b3f55'); g.restore();
    g.save(); g.translate(W / 2, 0); fit(tr('숲속 마을 구조대'), 1236, 66, '#ffffff'); g.globalAlpha = .9; fit('hypermster.github.io/test/forest', 1300, 38, '#ffffff'); g.restore(); return cv;
  }
  // 별이 모이면 선물이 온다. 사진첩을 펼치면 하나씩 열어 본다
  const waiting = () => PRIZES.find(q => q[1] <= totalStars() && !S.gift[DECOS[q[0]][3]]);
  function prize(eul) {
    const q = waiting(); if (!q || !$('modal').hidden) return; const [k, n] = q, D = DECOS[k]; S.gift[D[3]] = 1; S.store[k] = (S.store[k] || 0) + 1; sfx.win();
    modal(`<h2>${tr('선물이 왔어요!')}</h2><img alt="" src="${thumb('d', k)}"><p>${eul(tr('사진첩 별 {0}개! 선물 「{1}」을 받았어요!', n, tr(D[0])))}</p><p>${tr('마을 꾸미기 상자에 넣어 두었어요.')}</p><button class="btn" data-k="ok">${tr('좋아요')}</button>`, () => { draw(); prize(eul); });
  }
  const teaser = () => { const k = best().sort((a, b) => album()[b].t - album()[a].t)[0]; return k ? `<button class="next${waiting() ? ' got' : ''}" data-k="pho"><img alt="" src="${album()[k].j}"><span><small>${waiting() ? tr('선물이 왔어요!') : tr('모은 사진 {0}/{1}', shotCount(), KINDS.length)}</small>${tr('바다 사진첩 보기')}</span></button>` : ''; };
  return { page, card, prize, teaser, poster };
}
