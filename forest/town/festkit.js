// 계절 축제 놀이들이 함께 쓰는 것: 고르는 화면, 위쪽 표시, 말풍선, 기념사진, 결과와 선물
import { SCR } from '../size.js';
import * as THREE from '../vendor/three.module.min.js';
import { DECOS } from '../models.js';
import { tr } from '../lang.js';
import { clamp } from '../quest/kit.js';
import { byDate } from './season.js';
import { speak } from '../mouth.js';
const { min, max, abs, hypot, sin, cos, PI } = Math;
const NIL = new THREE.Matrix4().makeScale(0, 0, 0);
export const prizesOf = key => Object.keys(DECOS).filter(k => DECOS[k][3]?.startsWith(key + ':')).map(k => [k, +DECOS[k][3].slice(key.length + 1)]).sort((a, b) => a[1] - b[1]);
/* 점들이 화면의 네모 안에 꼭 들어오는 카메라 자리: 낮은 각도에서도 되게 바라보는 높이를 맞춘다 */
export function fitView(cam, P0, a, r) { const f = Math.tan(cam.fov * PI / 360), asp = SCR.w / SCR.h, sa = sin(a), ca = cos(a), x0 = r[0] / SCR.w * 2 - 1, x1 = r[2] / SCR.w * 2 - 1, y0 = 1 - r[3] / SCR.h * 2, y1 = 1 - r[1] / SCR.h * 2, lz = P0.reduce((s, p) => s + p[2], 0) / P0.length; let k = 9, lx = 0, ly = .8; for (let n = 0; n < 60; n++) { let u0 = 9, u1 = -9, v0 = 9, v1 = -9; for (const [x, y, z] of P0) { const dep = max(.4, k - (y - ly) * sa - (z - lz) * ca), u = (x - lx) / (dep * f * asp), v = ((y - ly) * ca - (z - lz) * sa) / (dep * f); u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v); } const q = max((u1 - u0) / (x1 - x0), (v1 - v0) / (y1 - y0)); k = max(2, k * (1 + (q - 1) * .7)); lx += ((u0 + u1) / 2 - (x0 + x1) / 2) * k * f * asp * .7; ly += ((v0 + v1) / 2 - (y0 + y1) / 2) * k * f / ca * .7; } return { l: [lx, ly, lz], e: [lx, max(.35, ly + sa * k), lz + ca * k] }; }
// 내 얼굴 사진: 나만 보이는 카메라로 한 장 찍는다
export function heroFace(c) {
  const g = c.hero.m.g, r = c.renderer, k = r.getPixelRatio(), d = r.domElement, n = min(d.width, d.height, 160 * k) | 0, cam = new THREE.PerspectiveCamera(20, 1, .1, 30), a = g.rotation.y, bg = c.scene.background, cv = document.createElement('canvas'); g.rotation.y = .12; g.updateMatrixWorld(true); const [x, y, z] = g.position; cam.position.set(x + .2, y + 1.72, z + 4.3); cam.lookAt(x, y + 1.5, z); cam.layers.set(7); g.traverse(o => o.layers.enable(7)); c.scene.traverse(o => { if (o.isLight) o.layers.enable(7); });
  c.scene.background = new THREE.Color('#ffe3ec'); r.setViewport(0, 0, n / k, n / k); r.render(c.scene, cam); cv.width = cv.height = 96; cv.getContext('2d').drawImage(d, 0, d.height - n, n, n, 0, 0, 96, 96); r.setViewport(0, 0, d.width / k, d.height / k); c.scene.background = bg; g.rotation.y = a; try { return cv.toDataURL(); } catch { return c.thumb('mk', 'star'); }
}
/* o = { key: 저장 이름, season, title, how, fields: [세 곳], pics: [그림 셋], next: 'n번 더…' 글, lock, won, lost, real, gift: 선물 글, pay: [별 셋], again } */
export function festKit(c, o) {
  const { S, $, sfx, hint, modal, icon, project } = c, my = () => S[o.key] ??= { n: 0, w: 0, open: 0, m: {} }, prizes = prizesOf(o.key); let box = null, sent = [], cut = []; const said = new Map();
  const stars = n => `<div class="st3">${[1, 2, 3].map(k => `<i class="${k <= n ? 'on' : ''}">${icon('star')}</i>`).join('')}</div>`;
  const wipe = p => { const M = new THREE.Matrix4(); p.m.getMatrixAt(p.i, M); cut.push([p.m, p.i, M]); p.m.setMatrixAt(p.i, NIL); p.m.instanceMatrix.needsUpdate = true; };
  const kit = {
    get D() { return my(); }, prizes, stars, get box() { return box; },
    // 어디서 할지 고르기. extra = 사이에 넣을 것, pick = 그 단추를 눌렀을 때
    card(go, extra, pick) {
      sfx.pop(); const D = my(), q = prizes.find(q => q[1] > D.w);
      modal(`<h2>${tr(o.title)}</h2><p class="rl">${tr(o.how)}</p>${extra?.() || ''}<div class="cups">${o.fields.map((n, i) => `<button data-k="${i <= D.open ? 'c' + i : 'no'}" class="${i <= D.open ? '' : 'lock'}"><img alt="" src="${c.thumb(...o.pics[i])}"><span>${tr(n)}</span><em>${i > D.open ? icon('lock') : stars(D.m[i] || 0)}</em></button>`).join('')}</div>${q ? `<p class="sit2">${tr(o.next || '{0}번 더 이기면 선물 「{1}」!', q[1] - D.w, tr(DECOS[q[0]][0]))}</p>` : ''}<button class="btn soft" data-k="x">${tr('닫기')}</button>`, k => { const again = () => setTimeout(() => kit.card(go, extra, pick), 0); if (k === 'no') { sfx.no(); hint(tr(o.lock), 3); again(); } else if (/^c\d/.test(k)) go(+k[1]); else if (pick?.(k)) again(); });
    },
    ui(cls, html, leave) { box?.remove(); said.clear(); box = document.createElement('div'); box.id = 'derby'; box.className = cls; box.innerHTML = `<button class="round" data-p="x" aria-label="${tr('그만하기')}">${icon('x')}</button>${html}`; box.onclick = e => { if (e.target.closest('[data-p]')) { sfx.pop(); leave(); } }; document.body.append(box); return box; },
    shut() { box?.remove(); box = null; },
    note(html, cls = '') { box?.querySelector('.dn')?.remove(); if (!html || !box) return; const d = document.createElement('div'); d.className = 'dn ' + cls; d.innerHTML = html; box.append(d); },
    // 말풍선
    tag() { const d = c.bubble(''); d.classList.add('talk', 'dtag'); return d; }, talk(q, s, l = 1.4) { q.tag.textContent = s; q.say = l; speak(q.b, l); },
    say(q, x, y, z, dt, top = 60, right = SCR.w, spot = null) { q.say = max(0, (q.say || 0) - dt); c.putTag(q.tag, x, y, z, q.say > 0); if (q.tag.hidden) { said.delete(q); return; } const h = q.tag.offsetHeight, k = q.tag.offsetWidth / 2 + 6, p = spot || project(x, y, z), u = max(k, min(p[0], right - k)); let v = max(h + top, p[1]), low = false;
      /* 먼저 말한 친구의 말풍선과 겹치면 위로(자리가 없으면 아래로) 비켜 선다 */
      for (const [o, r] of said) { if (o === q) break; if (abs(r.u - u) < r.k + k - 6 && v > r.v - r.h - 4 && v - h < r.v + 4) { low ||= r.v - r.h - 5 - h < top; v = low ? r.v + h + 5 : r.v - r.h - 5; } }
      said.set(q, { u, v, h, k }); q.tag.style.transform = `translate(${u.toFixed(1)}px,${v.toFixed(1)}px) translate(-50%,-100%)`; },
    // 마당 친구들이 놀이터를 가리지 않게 잠깐 비켜 준다
    away(kinds, x, z, r) { for (const q of c.homeA()) if (q.x < 400 && (kinds.includes(q.kind) || hypot(q.x - x, q.z - z) < r)) { sent.push([q, q.x, q.z]); q.x = q.tx = 900; q.z = q.tz = 900; } }, recall() { for (const [q, x, z] of sent) { q.x = q.tx = x; q.z = q.tz = z; q.said = true; } sent = []; }, forget() { sent = []; },
    /* 카메라와 무대 사이를 가리는 나무와 덤불을 잠깐 치운다. bare(X, Z, 폭의 반, 앞으로 얼마나) … bare() 로 되돌린다 */
    bare(X, Z, W, D = 20) { for (const [m, i, M] of cut) { m.setMatrixAt(i, M); m.instanceMatrix.needsUpdate = true; } cut = []; if (X === undefined) return; for (const [L, r] of [[c.trees(), 1.9], [c.bushes(), 1.1]]) for (const p of L) { const u = (p.z - Z) / D; if (!p.m || u < .05 || u > 1.15 || abs(p.x - X) > (W + .5) * max(0, 1 - u * .7) + 1 + r * p.s) continue; wipe(p); } /* 무대 바로 앞의 꽃은 방석을 뚫고 나오므로 치운다 */ for (const p of c.flowers?.() || []) if (p.m && p.z > Z && p.z < Z + 7 && abs(p.x - X) < W * .8) wipe(p); }, wipe, lose() { cut = []; },
    // 찰칵: 화면의 (x, y) 를 가운데로 폭 w 만큼 4:3 사진으로
    snap(x, y, w, asp = .75) {
      try { const r = c.renderer, d = r.domElement, k = d.width / SCR.w; /* 멀리 비켜 있는 친구들의 몸은 아직 옛 자리에 있으니 사진에서 뺀다 */ for (const q of [...c.homeA(), ...c.caller()]) if (q.x > 400) q.m.visible = false; r.render(c.scene, c.cam); w = min(w, SCR.w, SCR.h / asp); const h = w * asp, cv = document.createElement('canvas'); cv.width = asp > 1 ? 420 : 480; cv.height = Math.round(cv.width * asp); cv.getContext('2d').drawImage(d, clamp(x - w / 2, 0, SCR.w - w) * k, clamp(y - h / 2, 0, SCR.h - h) * k, w * k, h * k, 0, 0, cv.width, cv.height); if (box) { const e = document.createElement('div'); e.className = 'flash'; box.append(e); } sfx.click(); return cv.toDataURL('image/jpeg', .85); } catch { return 'x'; }
    },
    // 결과와 선물. r = { win, n3, lv, plus, shot, title, sub }, done(다시 할 단계 또는 -1)
    finish(r, done) {
      c.did(o.key); const D = my(), was = D.open, real = o.on ? o.on() : byDate() === o.season, n = Math.round(((r.win ? o.pay[r.lv] : 10) + (r.plus || 0)) * (real ? 1.5 : 1)); let more = null; D.n++; if (r.win) { D.w++; D.open = min(o.fields.length - 1, max(D.open, r.lv + 1)); const q = prizes.find(q => q[1] <= D.w && !S.gift[DECOS[q[0]][3]]); if (q) more = [q[0], tr(c.prize(q[0]))]; } D.m[r.lv] = max(D.m[r.lv] || 0, r.n3); c.addStars(n); c.save();
      modal(`<h2>${r.title}</h2>${r.shot?.length > 9 ? `<div class="polar${r.tall ? ' tall' : ''}"><img alt="" src="${r.shot}"></div>` : ''}${r.n3 ? stars(r.n3) : ''}${r.sub ? `<p>${r.sub}</p>` : ''}${D.open > was ? `<p class="sit2">${tr('「{0}」이 열렸어요!', tr(o.fields[D.open]))}</p>` : r.open ? `<p class="sit2">${r.open}</p>` : real ? `<p class="sit2">${tr(o.real)}</p>` : ''}<p class="pay">${icon('star', 'star')}+${n}</p><div class="row"><button class="btn soft" data-k="x">${tr('그만하기')}</button><button class="btn" data-k="go">${tr('한 번 더')}</button></div>`, q => {
        const next = () => done(q === 'go' ? r.win && r.lv < D.open ? r.lv + 1 : r.lv : -1); const bag = r.bag; if (bag && !more) { r.bag = 0; return modal(`<h2>${tr('선물이에요!')}</h2><img alt="" src="${c.thumb('d', bag[0])}"><p>${bag[1]}</p><button class="btn" data-k="x">${tr('좋아요')}</button>`, next); } if (more) modal(`<h2>${tr('선물이에요!')}</h2><img alt="" src="${c.thumb('d', more[0])}"><p>${tr(o.gift, D.w, more[1])}</p><button class="btn" data-k="x">${tr('좋아요')}</button>`, next); else next();
      });
    },
  };
  return kit;
}
