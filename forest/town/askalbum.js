// 친구들과 찍은 단체 사진: 이 기기에 열두 장까지 간직하고, 사진첩에서 보고, 친구에게 보내고, 마을 액자에 건다
import * as THREE from '../vendor/three.module.min.js';
import { tr } from '../lang.js';
import { G } from '../look/matter.js';
const KEY = 'forest-group-1', MAX = 12, PAPER = ['#ffffff', '#ffd3e0', '#cfeaff', '#fff0b8', '#d6f3d2', '#e4d8ff']; let A;
/* 한 장 = { j: 사진, n: 별, w: [같이 찍은 친구], t: 때, f: 종이 색, top: 액자에 건 사진 } */
export function group() { if (!A) { try { A = JSON.parse(localStorage.getItem(KEY)); } catch { A = null; } A = Array.isArray(A) ? A.filter(p => p && typeof p.j === 'string' && p.j.startsWith('data:image/jpeg') && Array.isArray(p.w)) : []; } return A; }
function keep() { for (let k = 0; k < 6; k++) { try { localStorage.setItem(KEY, JSON.stringify(A)); return; } catch { /* 자리가 모자라면 오래된 사진부터 비운다 */ if (A.length < 2) return; drop(); } } }
const drop = () => { const i = A.findIndex(p => !p.top); A.splice(max0(i), 1); }, max0 = i => i < 0 ? 0 : i;
export function addGroup(j, n, w) { group(); if (!j?.startsWith?.('data:image/jpeg')) return; A.push({ j, n, w, t: Date.now(), f: 0 }); while (A.length > MAX) drop(); keep(); }
const top = () => { const G = group(); return G.find(p => p.top) || G[G.length - 1]; };

/* 마을에 세우는 액자: 고른 사진(없으면 가장 새 사진)이 걸린다 */
let tex = null, plane = null;
export function framePic(m) { const p = top(); if (!p) return m; if (tex?.id !== p.t) { tex?.m.map.dispose(); tex?.m.dispose(); const t = new THREE.TextureLoader().load(p.j); t.colorSpace = THREE.SRGBColorSpace; tex = { id: p.t, m: new THREE.MeshBasicMaterial({ map: t }) }; tex.m.color = G.gDay.value; /* 밤에는 사진도 어두워진다 */ } const q = new THREE.Mesh(plane ??= new THREE.PlaneGeometry(1.42, 1.065), tex.m); q.position.set(0, 1.62, .122); m.add(q); return m; }

export function makeGroup({ icon, modal, sfx, draw, names }) {
  const three = n => [1, 2, 3].map(i => icon('star', i <= n ? 'on' : '')).join(''), who = p => p.w.map(names).join(', ');
  const page = () => { const G = group(), T = top(); return G.length ? `<h3>${tr('친구들과 찍은 사진')} <small>${G.length}/${MAX}</small></h3>` + G.map((p, i) => [p, i]).reverse().map(([p, i]) => `<button class="item pho" data-grp="${i}" style="--f:${PAPER[p.f || 0]}"><img alt="" src="${p.j}"><u>${three(p.n)}</u><span${p === T ? ' style="color:var(--pink)"' : ''}>${icon('heart')}</span></button>`).join('') : ''; };
  function card(i, note = '') {
    const p = group()[i]; if (!p) return; sfx.pop(); const T = top();
    modal(`<div class="shotc" style="--f:${PAPER[p.f || 0]}"><img alt="" src="${p.j}"><u>${three(p.n)}</u><b>${tr('우리들의 사진')}</b><small>${who(p)}</small></div>${note ? `<p>${note}</p>` : ''}<div class="papers">${PAPER.map((c, k) => `<button data-k="f${k}" class="${k === (p.f || 0) ? 'on' : ''}" style="background:${c}" aria-label="${tr('종이 색')} ${k + 1}"></button>`).join('')}</div><div class="row"><button class="btn soft" data-k="ok">${tr('좋아요')}</button>${p === T ? '' : `<button class="btn soft" data-k="top">${tr('액자에 걸기')}</button>`}<button class="btn wide send" data-k="send">${icon('share')}${tr('사진 보내기')}</button></div>`,
      q => { if (q[0] === 'f') { p.f = +q[1]; keep(); draw(); card(i); } else if (q === 'top') { for (const o of A) delete o.top; p.top = 1; keep(); draw(); card(i, tr('마을의 「우리들의 사진 액자」에 걸려요!')); } else if (q === 'send') send(p).then(r => r && card(i, r)); });
  }
  async function send(p) {
    const cv = await poster(p), blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .9)), f = new File([blob], 'forest-friends.jpg', { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f], title: tr('숲속 마을 구조대'), text: tr('친구들과 찍은 사진이야!') }); return ''; } catch (e) { if (e.name === 'AbortError') return ''; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); return tr('사진을 내려받았어요! 친구에게 보내 보세요.');
  }
  async function poster(p) {
    const im = new Image(); im.src = p.j; await im.decode(); const W = 1080, H = 1350, cv = document.createElement('canvas'), g = cv.getContext('2d'), F = getComputedStyle(document.body).fontFamily, L = g.createLinearGradient(0, 0, 0, H); cv.width = W; cv.height = H; L.addColorStop(0, '#ffd9e6'); L.addColorStop(.55, '#ffe9b8'); L.addColorStop(1, '#9fe0a8'); g.fillStyle = L; g.fillRect(0, 0, W, H);
    const heart = (x, y, r, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(r, r); g.beginPath(); g.moveTo(0, .9); g.bezierCurveTo(-1.5, -.1, -.8, -1.1, 0, -.4); g.bezierCurveTo(.8, -1.1, 1.5, -.1, 0, .9); g.fillStyle = c; g.fill(); g.restore(); }; for (let i = 0; i < 24; i++) { g.globalAlpha = .55; heart((i * 397) % W, (i * 611) % H, 16 + (i * 7) % 26, (i % 7 - 3) * .16, ['#ffffff', '#ff9fb8', '#ffd24a'][i % 3]); } g.globalAlpha = 1;
    const fit = (t, y, s, c, w = 860) => { do g.font = `${s}px ${F}`; while (g.measureText(t).width > w && --s > 20); g.fillStyle = c; g.textAlign = 'center'; g.fillText(t, 0, y); };
    g.save(); g.translate(W / 2, 600); g.rotate(.03); g.shadowColor = 'rgba(120,60,60,.32)'; g.shadowBlur = 44; g.shadowOffsetY = 20; g.fillStyle = PAPER[p.f || 0]; g.beginPath(); g.roundRect ? g.roundRect(-480, -500, 960, 1010, 34) : g.rect(-480, -500, 960, 1010); g.fill(); g.shadowColor = 'transparent'; g.imageSmoothingQuality = 'high'; g.drawImage(im, -440, -460, 880, 660); for (const i of [0, 1, 2]) heart((i - 1) * 100, 262, 36, 0, i < p.n ? '#ff6f91' : '#e3d3d9'); fit(tr('우리들의 사진'), 380, 84, '#f0527c'); fit(who(p), 456, 46, '#6b3f55'); g.restore();
    g.save(); g.translate(W / 2, 0); fit(tr('숲속 마을 구조대'), 1236, 66, '#5a3145'); g.globalAlpha = .85; fit('hypermster.github.io/test/forest', 1300, 38, '#5a3145'); g.restore(); return cv;
  }
  return { page, card, send };
}
