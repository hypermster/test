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
  draw(s, skin = '#fde6de') {
    const k = ['open', 'happy', 'smile', 'mouth', 'brow', 'tilt', 'blush', 'lx', 'ly', 'round', 'skew', 'talk'].map(q => (s[q] || 0).toFixed(2)).join(); if (k === this.key) return false; this.key = k;
    const g = this.g, n = this.n, U = n / 1.9; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = skin; g.fillRect(0, 0, n, n);
    g.setTransform(U, 0, 0, -U, .95 * U, n - 1.1 * U);  // 머리 단위, 위가 +y
    g.lineCap = g.lineJoin = 'round'; this.skin(s); for (const d of [1, -1]) this.eye(s, d); for (const d of [1, -1]) this.brow(s, d); this.nose(s); this.mouth(s); return true;
  }
  soft(x, y, rx, ry, c, a) { const g = this.g; g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c + a + ')'); q.addColorStop(.55, c + a * .45 + ')'); q.addColorStop(1, c + '0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
  skin(s) {
    const g = this.g, b = s.blush ?? .6;
    // 앞머리가 이마에 드리운 그늘은 그림으로 붙여 둔다 (움직여도 지저분해지지 않게)
    if (this.bang) { g.save(); g.scale(1, -1); g.drawImage(this.bang, -.95, -.8, 1.9, 1.9); g.restore(); }
    for (const d of [1, -1]) { this.soft(d * .44, -.365, .24, .115, 'rgba(255,112,116,', .36 * b); this.soft(d * .388, -.06, .33, .20, 'rgba(238,140,140,', .16); this.soft(d * .60, -.13, .10, .10, 'rgba(226,96,96,', .30);
      if (b > .8) { g.strokeStyle = `rgba(232,96,100,${.5 * cl((b - .8) * 3)})`; g.lineWidth = .0075; for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(d * .45 + i * .042 + .012, -.345); g.lineTo(d * .45 + i * .042 - .012, -.388); g.stroke(); } } }
    for (const d of [1, -1]) { this.soft(d * .66, -.44, .17, .36, 'rgba(238,132,136,', .40); this.soft(d * .36, -.300, .13, .055, 'rgba(255,255,252,', .55); this.soft(d * .062, -.30, .040, .11, 'rgba(232,140,130,', .22); this.soft(d * .10, -.12, .07, .13, 'rgba(236,146,140,', .20); }
    this.soft(0, -.17, .030, .17, 'rgba(255,255,252,', .50); this.soft(0, -.770, .10, .050, 'rgba(255,255,252,', .60); this.soft(0, -.672, .085, .022, 'rgba(226,116,108,', .30); this.soft(0, -.895, .30, .05, 'rgba(236,128,126,', .34); this.soft(0, -.610, .042, .013, 'rgba(255,255,255,', .55);
    this.soft(0, -.80, .20, .07, 'rgba(255,150,140,', .10); this.soft(0, -.41, .09, .040, 'rgba(235,140,125,', .14);
  }
  eye(s, d) {
    const g = this.g, op = cl(s.open, 0, 1.15), hp = s.happy || 0, sk = (s.skew || 0) * (d < 0 ? 1 : 0), o = cl(op * (1 - .22 * sk) * (s.blinkL ?? 1), 0, 1.15), tl = (s.tilt || 0) * .018, sml = cl((s.smile || 0) - .4) * .022;
    g.save(); g.translate(d * .374, -.136); g.scale(d * 1.11, 1.18);
    // 가로로 긴 순한 눈: 안쪽 끝, 위 두 점, 바깥 끝. 뜬 모습과 감은 모습 사이를 오간다
    const cy = hp > .5 ? [-.066, .058, .064, -.052] : [-.058, -.122, -.128, -.036], up = [L(cy[0], -.046, o), L(cy[1], .098, o), L(cy[2], .160, o), L(cy[3], .008, o)], x0 = -.186, x1 = .212;
    const top = q => { g.moveTo(x0, up[0] - tl); g.bezierCurveTo(-.142, up[1] + q, .072, up[2] + q, x1, up[3] + tl); }, dn = () => { g.bezierCurveTo(.192, -.092 + sml, .110, -.128 + sml, .012, -.128 + sml); g.bezierCurveTo(-.086, -.128 + sml, -.158, -.100 + sml * .7, x0, up[0] - tl); };
    if (o > .06) {
      g.save(); g.beginPath(); top(.004); dn(); g.closePath(); let q = g.createLinearGradient(0, .12, 0, -.12); q.addColorStop(0, '#cdbcdc'); q.addColorStop(.42, '#f7eef4'); q.addColorStop(1, '#fffcfb'); g.fillStyle = q; g.fill(); g.clip();
      const wow = 1 - .10 * (s.round || 0) * (op > 1 ? 1 : 0), ix = -.002 + (s.lx || 0) * .055 * d, iy = .002 + (s.ly || 0) * .03, rx = .1390 * wow, ry = .1500 * wow;
      g.save(); g.translate(ix, iy); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fillStyle = '#8f6fe0'; g.fill(); g.clip();
      q = g.createLinearGradient(0, ry, 0, -ry); q.addColorStop(0, '#4a3a9c'); q.addColorStop(.30, '#6b54cf'); q.addColorStop(.58, '#a679ee'); q.addColorStop(.82, '#ee9bea'); q.addColorStop(1, '#ffc9ea'); g.fillStyle = q; g.fillRect(-rx, -ry, rx * 2, ry * 2);
      q = g.createRadialGradient(0, -ry * .62, .004, 0, -ry * .62, rx * .95); q.addColorStop(0, 'rgba(255,226,240,.95)'); q.addColorStop(.5, 'rgba(255,176,226,.45)'); q.addColorStop(1, 'rgba(255,160,220,0)'); g.fillStyle = q; g.fillRect(-rx, -ry, rx * 2, ry * 2);
      g.lineWidth = .0040; for (let i = 0; i < 26; i++) { const a = Math.PI * .96 + (i + .5) / 26 * Math.PI * 1.08, r = .50 + .12 * Math.sin(i * 7.3); g.strokeStyle = `rgba(255,236,252,${.24 + .16 * Math.sin(i * 3.1)})`; g.beginPath(); g.moveTo(Math.cos(a) * rx * r, Math.sin(a) * ry * r); g.lineTo(Math.cos(a) * rx * .86, Math.sin(a) * ry * .86); g.stroke(); }
      g.beginPath(); g.ellipse(0, -.004, rx * .33, ry * .40, 0, 0, 7); g.fillStyle = '#5a35a8'; g.fill(); g.beginPath(); g.ellipse(0, .004, rx * .20, ry * .27, 0, 0, 7); g.fillStyle = '#3a2182'; g.fill(); g.lineWidth = .0055; g.strokeStyle = 'rgba(255,190,240,.55)'; g.beginPath(); g.ellipse(0, -.004, rx * .47, ry * .53, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      q = g.createLinearGradient(0, ry, 0, ry * .05); q.addColorStop(0, 'rgba(36,20,84,.80)'); q.addColorStop(.55, 'rgba(36,20,84,.34)'); q.addColorStop(1, 'rgba(36,20,84,0)'); g.fillStyle = q; g.fillRect(-rx, 0, rx * 2, ry + .02);
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); q = g.createLinearGradient(0, ry, 0, -ry); q.addColorStop(0, '#352368'); q.addColorStop(.6, '#4f3a96'); q.addColorStop(1, '#9a62c4'); g.lineWidth = .0125; g.strokeStyle = q; g.stroke(); g.restore();
      g.save(); g.translate(ix, iy); g.scale(d, 1); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-.042, .050, .030, .036, -.35, 0, 7); g.fill(); g.beginPath(); g.ellipse(.066, -.058, .0165, .020, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(-.062, -.018, .0075, .0095, 0, 0, 7); g.globalAlpha = .85; g.fill(); g.restore();
      g.beginPath(); top(.01); g.lineTo(x1, up[3] - .03); g.bezierCurveTo(.072, up[2] - .056, -.142, up[1] - .050, x0, up[0] - .02); g.closePath(); g.fillStyle = 'rgba(84,48,112,.36)'; g.fill(); g.restore();
    }
    // 위 속눈썹: 안쪽은 가늘고 바깥으로 갈수록 도톰한 붓질, 끝에 가느다란 속눈썹 셋
    const th = L(.030, .064, cl(o)), dy = o < .3 ? -.008 : 0, q = g.createLinearGradient(x0, 0, x1 + .05, 0); q.addColorStop(0, '#a4606a'); q.addColorStop(.22, '#4c2a40'); q.addColorStop(.86, '#432439'); q.addColorStop(1, '#8a4a58'); g.fillStyle = q;
    g.beginPath(); g.moveTo(x0 - .012, up[0] - .016 - tl + dy); g.bezierCurveTo(-.146, up[1] + th * .20 + dy, .066, up[2] + th * 1.10 + dy, x1 + .006, up[3] + th * .78 + tl + dy); g.quadraticCurveTo(x1 + .026, up[3] + th * .62 + tl, x1 + .054, up[3] + th * .86 + tl); g.quadraticCurveTo(x1 + .024, up[3] - .004 + tl, x1 - .006, up[3] - .030 + tl); g.bezierCurveTo(.070, up[2] - .010 + dy, -.138, up[1] - .008 + dy, x0 - .012, up[0] - .016 - tl + dy); g.fill();
    for (const [a, b, l] of [[.208, .30, .078], [.192, .62, .074], [.160, .92, .060], [.118, 1.14, .040]]) { const y = up[3] + (up[2] - up[3]) * (1 - (a - .01) / .204) * .62 + th * .60 + dy + tl; g.beginPath(); g.moveTo(a - .014, y + .002); g.quadraticCurveTo(a + .010, y + .010, a + Math.cos(b) * l + .006, y + Math.sin(b) * l); g.quadraticCurveTo(a + .018, y - .002, a + .008, y - .014); g.fill(); }
    if (o > .35) { g.strokeStyle = '#d79a92'; g.lineWidth = .0065; g.globalAlpha = .85 * cl(o * 1.6 - .5); g.beginPath(); g.moveTo(-.110, up[1] * .62 + .066); g.bezierCurveTo(-.056, up[1] + .044, .084, up[2] + .046, .186, up[3] + .074 + tl); g.stroke(); g.globalAlpha = 1; }
    // 아래 선은 가늘게, 짧은 속눈썹 몇 올
    if (o > .2) { g.strokeStyle = '#a05c64'; g.lineWidth = .0070; g.globalAlpha = .85; g.beginPath(); g.moveTo(.205, -.030 + tl); g.bezierCurveTo(.182, -.094 + sml, .112, -.130 + sml, .030, -.131 + sml); g.stroke(); g.lineWidth = .0045; g.globalAlpha = .4; g.beginPath(); g.moveTo(.030, -.131 + sml); g.bezierCurveTo(-.076, -.131 + sml, -.146, -.104 + sml, -.180, -.066); g.stroke(); g.globalAlpha = .5; g.lineWidth = .0045; for (const [x, y, a] of [[.180, -.078, -.65], [.150, -.099, -.9]]) { g.beginPath(); g.moveTo(x, y + sml); g.lineTo(x + Math.cos(a) * .020, y + sml + Math.sin(a) * .020); g.stroke(); } g.globalAlpha = 1; }
    g.restore();
  }
  brow(s, d) {
    const g = this.g, y = .190 + (s.brow || 0) * .05 + (s.skew || 0) * (d > 0 ? .035 : -.02), t = (s.tilt || 0) * .045; g.save(); g.translate(d * .384, y); g.scale(d, 1); g.fillStyle = '#8f6a68'; g.beginPath(); g.moveTo(-.165, -.006 + t); g.bezierCurveTo(-.07, .036 + t * .5, .06, .044 - t * .3, .185, -.030 - t); g.bezierCurveTo(.06, .028 - t * .3, -.06, .014 + t * .5, -.163, -.022 + t); g.closePath(); g.globalAlpha = .95; g.fill(); g.restore();
  }
  nose() { const g = this.g; g.strokeStyle = 'rgba(206,116,108,.80)'; g.lineWidth = .0070; g.beginPath(); g.moveTo(-.006, -.392); g.quadraticCurveTo(.004, -.398, .013, -.390); g.stroke(); this.soft(.0, -.330, .052, .034, 'rgba(255,255,250,', .75); }
  mouth(s) {
    const g = this.g, y = -.580, sm = s.smile || 0, o = cl((s.mouth || 0) + (s.talk || 0)), r = s.round || 0, w = L(L(.060, .088, cl(sm)), .048, r), up = .022 * sm, x = (s.skew || 0) * .012;
    if (o > .04) {
      const h = L(.015, L(.084, .08, r), o), p = () => { g.beginPath(); g.moveTo(x - w, y + up); if (r > .5) { g.bezierCurveTo(x - w, y + up + .045 * o, x + w, y + up + .045 * o, x + w, y + up); g.bezierCurveTo(x + w, y - h, x - w, y - h, x - w, y + up); } else { g.quadraticCurveTo(x - w * .4, y + up * .1 + .006, x, y + .010); g.quadraticCurveTo(x + w * .4, y + up * .1 + .006, x + w, y + up); g.bezierCurveTo(x + w * .82, y - h * 1.12, x - w * .82, y - h * 1.12, x - w, y + up); } g.closePath(); };
      g.save(); p(); g.fillStyle = '#a53e50'; g.fill(); g.clip(); g.fillStyle = '#f58a92'; g.beginPath(); g.ellipse(x, y - h * .92, w * .72, h * .48, 0, 0, 7); g.fill(); if (r < .5) { g.fillStyle = '#fff8f4'; g.beginPath(); g.ellipse(x, y + .020, w * .78, .030, 0, 0, 7); g.fill(); } g.restore(); p(); g.lineWidth = .0105; g.strokeStyle = '#9b4650'; g.stroke();
    } else { g.lineWidth = .0090; g.strokeStyle = '#b8625f'; g.beginPath(); g.moveTo(x - w, y + up); g.bezierCurveTo(x - w * .45, y - up * .55 - .002, x - w * .16, y - up * .42, x, y - up * .30); g.bezierCurveTo(x + w * .16, y - up * .42, x + w * .45, y - up * .55 - .002, x + w, y + up); g.stroke(); for (const d of [1, -1]) { g.lineWidth = .0085; g.beginPath(); g.moveTo(x + d * w, y + up); g.lineTo(x + d * (w + .010), y + up + .010 * Math.sign(sm)); g.stroke(); } }
    this.soft(x, y - .062 - .06 * o, .055, .016, 'rgba(226,120,112,', .30 * (1 - o * .5));
  }
}
