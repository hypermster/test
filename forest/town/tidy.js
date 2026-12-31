// 마을의 말풍선과 이름표 자리 잡기: 서로 겹치거나 주인공 얼굴과 단추를 가리면 가장 가까운 빈자리로 스르르 비켜 준다
import { SCR } from '../size.js';
const { abs, max, min, exp } = Math, GAP = 5, EDGE = 6, SPR = 13;
/* 자리가 늘 같은 것들. 자주 바뀌지 않으므로 가끔만 잰다 */
const FIXED = '#act,#sit,#bIn,#msg,#got,#tune,#place,#mini,#bAir,#bTodo,#bRide,#bFly,#bPet,#menu button,#bar>*';
const rank = d => { const c = d.classList; return c.contains('spot') ? 3 : c.contains('sniff') ? 2 : c.contains('sos') ? 1 : 0; };
export function makeTidy(c) {
  const box = c.$('tags'), was = new Set(); let late = 0, fixed = [], els = null, seen = '';
  const size = d => { const k = SCR.w + d.className + d.textContent; if (d.tdK !== k || !d.tdW) { d.tdK = k; d.tdW = d.offsetWidth; d.tdH = d.offsetHeight; } };
  const hits = (R, x, y, w, h) => { for (const r of R) if (x - w / 2 < r[2] + GAP && x + w / 2 > r[0] - GAP && y - h < r[3] + GAP && y > r[1] - GAP) return true; return false; };
  function measure() {
    els ??= [...document.querySelectorAll(FIXED)]; fixed = [];
    for (const e of els) { if (e.hidden || e.id === 'msg' && e.classList.contains('off') || e.id === 'tune' && getComputedStyle(e).visibility === 'hidden' || e.id === 'place' && !e.classList.contains('on')) continue; const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < SCR.h) fixed.push([r.left, r.top, r.right, r.bottom]); }
  }
  /* 머리 하나만큼의 네모 */
  function face(R, a, y, k) { const p = c.project(a.x, y + (a.y || 0), a.z), q = c.project(a.x, y + (a.y || 0) - k, a.z), s = q[1] - p[1]; if (p[2] && s > 4) R.push([p[0] - s * .46, p[1], p[0] + s * .46, q[1]]); }
  function step(dt, on, play) {
    const L = []; if (on) for (const d of box.children) { if (d.hidden || d.classList.contains('clue') || play && !d.classList.contains('dtag')) continue; const m = /translate\((-?[\d.]+)px, ?(-?[\d.]+)px\)/.exec(d.style.transform); if (m) L.push([d, +m[1], +m[2], rank(d)]); }
    for (const d of was) if (!L.some(q => q[0] === d)) { d.style.translate = d.tdS = ''; d.style.visibility = d.tdO = ''; d.tdX = undefined; was.delete(d); }
    if (!L.length) return; const key = SCR.w + ' ' + SCR.h; if ((late -= dt) < 0 || key !== seen) { late = .22; seen = key; play ? fixed = [] : measure(); }
    const R = fixed.slice(); if (!play) { face(R, c.hero, 2.08, 1.02); }
    L.sort((p, q) => p[3] - q[3] || q[2] - p[2]);
    for (const [d, bx, by, k] of L) {
      size(d); const w = d.tdW, h = d.tdH, x0 = min(max(bx, w / 2 + EDGE), SCR.w - w / 2 - EDGE), y0 = max(by, h + EDGE); let x = x0, y = y0, lost = k === 3 && abs(bx - x0) > w * .3;
      if (!lost && hits(R, x0, y0, w, h)) {
        /* 가리는 것의 위, 아래, 왼쪽, 오른쪽을 모두 견주어 가장 적게 움직이는 곳 */
        const X = [x0], Y = [y0]; for (const r of R) { if (r[2] < x0 - w * 1.6 - 60 || r[0] > x0 + w * 1.6 + 60 || r[3] < y0 - h - 170 || r[1] > y0 + 130) continue; X.push(r[0] - w / 2 - GAP - 1, r[2] + w / 2 + GAP + 1); Y.push(r[1] - GAP - 1, r[3] + h + GAP + 1); }
        let best = 1e9; const ux = d.tdX, uy = d.tdY; for (const u of X) { if (u < w / 2 + 1 || u > SCR.w - w / 2 - 1) continue; for (const v of Y) { if (v < h + 1 || v > SCR.h - 2) continue; let q = abs(u - x0) * 1.15 + abs(v - y0) * (v > y0 ? 1.5 : 1); if (ux !== undefined && abs(u - x0 - ux) + abs(v - y0 - uy) < 26) q -= 16; if (q < best && !hits(R, u, v, w, h)) { best = q; x = u; y = v; } } }
        if (best > (k === 3 ? 90 : k ? 130 : 210)) { x = x0; y = y0; lost = k > 1; }
      }
      const gx = x - x0, gy = y - y0; if (d.tdX === undefined) { d.tdX = gx; d.tdY = gy; d.tdU = d.tdV = 0; } else { /* 용수철처럼 부드럽게 떠나서 부드럽게 선다 */ const s = min(dt, .034), e = exp(-2 * SPR * s); d.tdU = d.tdU * e + (gx - d.tdX) * SPR * SPR * s; d.tdV = d.tdV * e + (gy - d.tdY) * SPR * SPR * s; d.tdX += d.tdU * s; d.tdY += d.tdV * s; }
      const tx = x0 - bx + d.tdX, ty = y0 - by + d.tdY, s = abs(tx) + abs(ty) < .3 ? '' : `${tx.toFixed(1)}px ${ty.toFixed(1)}px`; if (d.tdS !== s) d.style.translate = d.tdS = s; const o = lost ? 'hidden' : ''; if (d.tdO !== o) d.style.visibility = d.tdO = o; was.add(d);
      if (!lost) R.push([x - w / 2, y - h, x + w / 2, y]);
    }
  }
  return { step };
}
