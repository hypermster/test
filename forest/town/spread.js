// 지도의 핀이 서로 겹치지 않게 제자리에서 조금씩 비켜 앉힌다. box = 지도, dot = 내가 있는 자리
const { abs, min, max, hypot } = Math, GAP = 3;
export function spread(box, dot) {
  const W = box.offsetWidth, H = box.offsetHeight, P = [...box.querySelectorAll('.pin')]; if (!W || !P.length) return 0;
  const size = () => P.map(e => { const a = e.querySelector('img'), b = e.querySelector('span'), bw = b.offsetWidth, aw = a.offsetWidth, h = b.offsetTop + b.offsetHeight - a.offsetTop; const x = parseFloat(e.style.left) / 100 * W, y = parseFloat(e.style.top) / 100 * H; return { e, x0: x, y0: y, x, y, w: max(aw, bw) / 2 + GAP / 2, h: h / 2 + GAP / 2, aw: aw / 2, bw: bw / 2 + GAP / 2, ah: a.offsetHeight }; });
  /* 그림은 좁고 이름은 넓으니 두 네모로 나누어 견준다 */
  const parts = p => [[p.x, p.y - p.h + p.ah / 2, p.aw + GAP / 2, p.ah / 2], [p.x, p.y + p.h - (p.h - p.ah / 2 + 3), p.bw, p.h - p.ah / 2 + 3]];
  const over = (p, q) => { let bx = 0, by = 0, any = false; for (const a of parts(p)) for (const b of parts(q)) { const dx = a[2] + b[2] - abs(a[0] - b[0]), dy = a[3] + b[3] - abs(a[1] - b[1]); if (dx > 0 && dy > 0) { any = true; if (dx > bx) bx = dx; if (dy > by) by = dy; } } return any && [bx, by]; };
  const me = dot && { x: dot[0] / 100 * W, y: dot[1] / 100 * H, fix: 1, r: 12 };
  function run(L) {
    let bad = 0; for (let k = 0; k < 420; k++) {
      bad = 0; const pull = k < 300 ? .035 * (1 - k / 300) : 0; for (const p of L) { p.x += (p.x0 - p.x) * pull; p.y += (p.y0 - p.y) * pull; }
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const p = L[i], q = L[j], o = over(p, q); if (!o) continue; if (min(o[0], o[1]) > 1.5) bad++; const [dx, dy] = o, sx = p.x - q.x || (i % 2 ? .1 : -.1), sy = p.y - q.y || .1; if (dx < dy * 1.15) { const s = min(dx, 9) * .52 * (sx > 0 ? 1 : -1); p.x += s; q.x -= s; } else { const s = min(dy, 9) * .52 * (sy > 0 ? 1 : -1); p.y += s; q.y -= s; } }
      if (me && k < 330) for (const p of L) { const dx = p.w + me.r - abs(p.x - me.x), dy = p.h + me.r - abs(p.y - me.y); if (dx > 0 && dy > 0) { if (dx < dy) p.x += dx * .5 * (p.x > me.x ? 1 : -1); else p.y += dy * .5 * (p.y >= me.y ? 1 : -1); } }
      for (const p of L) { p.x = min(max(p.x, p.w + 2), W - p.w - 2); p.y = min(max(p.y, p.h + 2), H - p.h - 2); }
      if (!bad && !pull) break;
    } return bad;
  }
  let L = size(), left = run(L); if (left) { box.classList.add('tight'); L = size(); left = run(L); }
  for (const p of L) { p.e.style.left = p.x.toFixed(1) + 'px'; p.e.style.top = p.y.toFixed(1) + 'px'; p.far = hypot(p.x - p.x0, p.y - p.y0); }
  return left;
}
