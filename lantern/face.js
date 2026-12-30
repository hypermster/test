// 얼굴 그리기: 눈, 눈썹, 코, 입, 볼. 표정은 숫자 몇 개로 이어지게 바뀐다
const L = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const LOOKS = {
  calm: { open: 1, happy: 0, smile: .45, mouth: 0, brow: 0, tilt: 0, blush: .55 },
  smile: { open: .92, happy: 0, smile: 1, mouth: .55, brow: .3, tilt: 0, blush: .9 },
  joy: { open: 0, happy: 1, smile: 1, mouth: 1, brow: .6, tilt: 0, blush: 1.1 },
  wow: { open: 1.12, happy: 0, smile: .1, mouth: .7, brow: 1, tilt: .2, blush: .8, round: 1 },
  shy: { open: .72, happy: 0, smile: .7, mouth: 0, brow: .1, tilt: .5, blush: 1.4 },
  sad: { open: .8, happy: 0, smile: -.7, mouth: .1, brow: -.1, tilt: 1, blush: .5 },
  think: { open: .85, happy: 0, smile: -.1, mouth: .0, brow: .35, tilt: -.4, blush: .5, skew: 1 },
  proud: { open: .8, happy: 0, smile: .9, mouth: .1, brow: .5, tilt: -.6, blush: .7, skew: .6 },
  sleepy: { open: .3, happy: 0, smile: .1, mouth: .25, brow: .2, tilt: .4, blush: .6, round: 1 },
};
const C = { lash: '#3a2132', lash2: '#7d4350', lid: '#c98a84', brow: '#7d5262', line: '#b06a68', iris0: '#2c2458', iris1: '#5a49a6', iris2: '#a58be8', iris3: '#ffd3e6', ring: '#2a1f4a', pupil: '#1d1638', white: '#fffafa', wsh: '#cdbfe0' };

export class Face {
  constructor(size = 1024) { this.n = size; this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = size; this.g = this.cv.getContext('2d', { alpha: false }); this.key = ''; }
  // 바뀐 게 있을 때만 다시 그림
  draw(s, skin = '#fdeae0') {
    const k = ['open', 'happy', 'smile', 'mouth', 'brow', 'tilt', 'blush', 'lx', 'ly', 'round', 'skew', 'talk'].map(q => (s[q] || 0).toFixed(2)).join(); if (k === this.key) return false; this.key = k;
    const g = this.g, n = this.n, U = n / 1.9; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = skin; g.fillRect(0, 0, n, n);
    g.setTransform(U, 0, 0, -U, .95 * U, n - 1.1 * U);  // 머리 단위, 위가 +y
    g.lineCap = g.lineJoin = 'round'; this.skin(s); for (const d of [1, -1]) this.eye(s, d); for (const d of [1, -1]) this.brow(s, d); this.nose(s); this.mouth(s); return true;
  }
  soft(x, y, rx, ry, c, a) { const g = this.g; g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c + a + ')'); q.addColorStop(.55, c + a * .45 + ')'); q.addColorStop(1, c + '0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
  skin(s) {
    const b = s.blush ?? .6; for (const d of [1, -1]) { this.soft(d * .45, -.385, .22, .10, 'rgba(255,120,118,', .34 * b); this.soft(d * .43, -.04, .34, .20, 'rgba(240,150,140,', .13);
      const g = this.g; g.strokeStyle = `rgba(232,96,100,${.42 * cl(b - .35)})`; g.lineWidth = .0085; for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(d * .46 + i * .045 + .014, -.360); g.lineTo(d * .46 + i * .045 - .014, -.406); g.stroke(); } }
    this.soft(0, -.78, .20, .07, 'rgba(255,150,140,', .13); this.soft(0, -.455, .10, .045, 'rgba(235,140,125,', .12);
  }
  eye(s, d) {
    const g = this.g, op = cl(s.open, 0, 1.15), hp = s.happy || 0, sk = (s.skew || 0) * (d < 0 ? 1 : 0), o = cl(op * (1 - .22 * sk) * (s.blinkL ?? 1), 0, 1.15), tl = (s.tilt || 0) * .018, sml = cl((s.smile || 0) - .4) * .026;
    g.save(); g.translate(d * .430, -.125); g.scale(d, 1);
    // 가로로 긴 눈: 안쪽 끝, 위 두 점, 바깥 끝. 뜬 모습과 감은 모습 사이를 오간다
    const cy = hp > .5 ? [-.070, .062, .070, -.058] : [-.062, -.135, -.142, -.040], up = [L(cy[0], -.048, o), L(cy[1], .150, o), L(cy[2], .212, o), L(cy[3], .012, o)], x0 = -.212, x1 = .224;
    const top = q => { g.moveTo(x0, up[0] - tl); g.bezierCurveTo(-.150, up[1] + q, .085, up[2] + q, x1, up[3] + tl); }, dn = () => { g.bezierCurveTo(.196, -.105 + sml, .090, -.150 + sml, -.010, -.150 + sml); g.bezierCurveTo(-.105, -.150 + sml, -.172, -.118 + sml * .7, x0, up[0] - tl); };
    if (o > .06) {
      g.save(); g.beginPath(); top(.004); dn(); g.closePath(); let q = g.createLinearGradient(0, .14, 0, -.14); q.addColorStop(0, '#d9cbe6'); q.addColorStop(.38, '#fff6f4'); q.addColorStop(1, '#fffdfc'); g.fillStyle = q; g.fill(); g.clip();
      const wow = 1 - .10 * (s.round || 0) * (op > 1 ? 1 : 0), ix = -.006 + (s.lx || 0) * .055 * d, iy = -.006 + (s.ly || 0) * .03, rx = .1360 * wow, ry = .1560 * wow;
      g.save(); g.translate(ix, iy); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); q = g.createLinearGradient(0, ry, 0, -ry); q.addColorStop(0, '#3a2a78'); q.addColorStop(.34, '#6a4fc4'); q.addColorStop(.66, '#a884f2'); q.addColorStop(1, '#ffc4ea'); g.fillStyle = q; g.fill(); g.clip();
      g.lineWidth = .0045; for (let i = 0; i < 22; i++) { const a = Math.PI + (i + .5) / 22 * Math.PI, r = .52 + .10 * Math.sin(i * 7.3); g.strokeStyle = `rgba(255,232,252,${.20 + .12 * Math.sin(i * 3.1)})`; g.beginPath(); g.moveTo(Math.cos(a) * rx * r, Math.sin(a) * ry * r); g.lineTo(Math.cos(a) * rx * .88, Math.sin(a) * ry * .88); g.stroke(); }
      q = g.createRadialGradient(0, -ry * .66, .004, 0, -ry * .66, rx * .92); q.addColorStop(0, 'rgba(255,246,226,.98)'); q.addColorStop(.45, 'rgba(255,200,222,.50)'); q.addColorStop(1, 'rgba(255,170,220,0)'); g.fillStyle = q; g.fillRect(-rx, -ry, rx * 2, ry * 2);
      g.beginPath(); g.ellipse(0, .014, rx * .40, ry * .42, 0, 0, 7); g.fillStyle = '#21153f'; g.fill();
      q = g.createLinearGradient(0, ry, 0, .0); q.addColorStop(0, 'rgba(24,12,56,.88)'); q.addColorStop(.45, 'rgba(24,12,56,.45)'); q.addColorStop(1, 'rgba(24,12,56,0)'); g.fillStyle = q; g.fillRect(-rx, 0, rx * 2, ry + .02);
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.lineWidth = .016; g.strokeStyle = '#2f2160'; g.stroke(); g.restore();
      g.save(); g.translate(ix, iy); g.scale(d, 1); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-.052, .056, .037, .044, -.4, 0, 7); g.fill(); g.beginPath(); g.ellipse(.058, -.062, .017, .021, 0, 0, 7); g.fill(); g.globalAlpha = .92; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i * Math.PI / 4, r = i % 2 ? .0058 : .0215; g.lineTo(.052 + Math.sin(a) * r, .040 + Math.cos(a) * r); } g.fill(); g.restore();
      g.beginPath(); top(.01); g.lineTo(x1, up[3] - .03); g.bezierCurveTo(.085, up[2] - .052, -.150, up[1] - .048, x0, up[0] - .02); g.closePath(); g.fillStyle = 'rgba(58,28,84,.34)'; g.fill(); g.restore();
    }
    // 위 속눈썹: 가운데가 도톰하고 바깥으로 살짝 날아가는 붓질
    const th = L(.032, .066, cl(o)), dy = o < .3 ? -.010 : 0, q = g.createLinearGradient(x0, 0, x1 + .06, 0); q.addColorStop(0, '#8a4c58'); q.addColorStop(.20, '#3b1f33'); q.addColorStop(.86, '#351b30'); q.addColorStop(1, '#6d3a4a'); g.fillStyle = q;
    g.beginPath(); g.moveTo(x0 - .010, up[0] - .012 - tl + dy); g.bezierCurveTo(-.158, up[1] + th * .62 + dy, .078, up[2] + th * 1.10 + dy, x1 + .010, up[3] + th * .62 + tl + dy); g.quadraticCurveTo(x1 + .030, up[3] + th * .62 + tl, x1 + .058, up[3] + th * .92 + tl); g.quadraticCurveTo(x1 + .036, up[3] - .002 + tl, x1 - .004, up[3] - .026 + tl); g.bezierCurveTo(.078, up[2] - .010 + dy, -.146, up[1] - .010 + dy, x0 - .010, up[0] - .012 - tl + dy); g.fill();
    for (const [a, b, l] of [[.196, .42, .052], [.160, .80, .046]]) { const y = up[3] + (up[2] - up[3]) * (1 - (a - .02) / .204) * .60 + th * .50 + dy; g.beginPath(); g.moveTo(a - .018, y + .004); g.quadraticCurveTo(a + .016, y + .010, a + Math.cos(b) * l + .008, y + Math.sin(b) * l); g.quadraticCurveTo(a + .024, y - .004, a + .010, y - .016); g.fill(); }
    if (o > .35) { g.strokeStyle = '#cf8f88'; g.lineWidth = .0075; g.globalAlpha = .9 * cl(o * 1.6 - .5); g.beginPath(); g.moveTo(-.140, up[1] * .55 + .062); g.bezierCurveTo(-.080, up[1] + .058, .080, up[2] + .060, .196, up[3] + .084 + tl); g.stroke(); g.globalAlpha = 1; }
    // 아래 선은 가늘게
    if (o > .2) { g.strokeStyle = '#8d4f58'; g.lineWidth = .0085; g.globalAlpha = .9; g.beginPath(); g.moveTo(.212, -.030 + tl); g.bezierCurveTo(.186, -.108 + sml, .092, -.153 + sml, .010, -.153 + sml); g.stroke(); g.lineWidth = .0055; g.globalAlpha = .45; g.beginPath(); g.moveTo(.010, -.153 + sml); g.bezierCurveTo(-.09, -.153 + sml, -.160, -.122 + sml, -.196, -.078); g.stroke(); g.globalAlpha = 1; }
    g.restore();
  }
  brow(s, d) {
    const g = this.g, y = .232 + (s.brow || 0) * .05 + (s.skew || 0) * (d > 0 ? .035 : -.02), t = (s.tilt || 0) * .045; g.save(); g.translate(d * .425, y); g.scale(d, 1); g.fillStyle = '#8a5a66'; g.beginPath(); g.moveTo(-.185, -.004 + t); g.bezierCurveTo(-.08, .052 + t * .5, .07, .058 - t * .3, .205, -.022 - t); g.bezierCurveTo(.07, .040 - t * .3, -.07, .030 + t * .5, -.182, -.022 + t); g.closePath(); g.globalAlpha = .9; g.fill(); g.restore();
  }
  nose() { const g = this.g; g.strokeStyle = 'rgba(196,104,98,.75)'; g.lineWidth = .0085; g.beginPath(); g.moveTo(-.012, -.438); g.quadraticCurveTo(.004, -.446, .018, -.436); g.stroke(); this.soft(0, -.392, .035, .028, 'rgba(255,255,250,', .75); }
  mouth(s) {
    const g = this.g, y = -.595, sm = s.smile || 0, o = cl((s.mouth || 0) + (s.talk || 0)), r = s.round || 0, w = L(L(.062, .100, cl(sm)), .050, r), up = .026 * sm, x = (s.skew || 0) * .012;
    if (o > .04) {
      const h = L(.015, L(.098, .09, r), o), p = () => { g.beginPath(); g.moveTo(x - w, y + up); if (r > .5) { g.bezierCurveTo(x - w, y + up + .045 * o, x + w, y + up + .045 * o, x + w, y + up); g.bezierCurveTo(x + w, y - h, x - w, y - h, x - w, y + up); } else { g.quadraticCurveTo(x - w * .4, y + up * .1 + .006, x, y + .010); g.quadraticCurveTo(x + w * .4, y + up * .1 + .006, x + w, y + up); g.bezierCurveTo(x + w * .82, y - h * 1.12, x - w * .82, y - h * 1.12, x - w, y + up); } g.closePath(); };
      g.save(); p(); g.fillStyle = '#a53e50'; g.fill(); g.clip(); g.fillStyle = '#f58a92'; g.beginPath(); g.ellipse(x, y - h * .92, w * .72, h * .48, 0, 0, 7); g.fill(); if (r < .5) { g.fillStyle = '#fff8f4'; g.beginPath(); g.ellipse(x, y + .020, w * .78, .030, 0, 0, 7); g.fill(); } g.restore(); p(); g.lineWidth = .0105; g.strokeStyle = '#9b4650'; g.stroke();
    } else { g.lineWidth = .0125; g.strokeStyle = '#a9504f'; g.beginPath(); g.moveTo(x - w, y + up); g.bezierCurveTo(x - w * .45, y - up * .55 - .002, x - w * .16, y - up * .42, x, y - up * .30); g.bezierCurveTo(x + w * .16, y - up * .42, x + w * .45, y - up * .55 - .002, x + w, y + up); g.stroke(); for (const d of [1, -1]) { g.lineWidth = .011; g.beginPath(); g.moveTo(x + d * w, y + up); g.lineTo(x + d * (w + .010), y + up + .010 * Math.sign(sm)); g.stroke(); } }
    this.soft(x, y - .062 - .06 * o, .055, .016, 'rgba(226,120,112,', .30 * (1 - o * .5));
  }
}
