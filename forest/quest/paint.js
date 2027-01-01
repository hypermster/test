// 물감 놀이터: 뛰어다니면 지나간 자리가 내 색이 된다. 시간이 끝났을 때 가장 넓게 칠한 친구가 이긴다.
import { THREE, Clay, MAT, mesh, rnd, pick, clamp, ease, shuffle, RAIN, many, own, tallNow, tr } from './kit.js';
import { lawn, grove } from './nature.js';
import { seat, toWorld, player, pads, call, ready, board, bump, pushTo } from './duo.js';
const THEME = [
  { ground: '#74d058', ground2: '#42b45a', path: '#f3e2bb', out: '#4fb858', sky: '#d3f0fb', trees: ['cherry', 'green'], fl: ['#ff9fc4', '#ffffff', '#ffd24a'], paper: '#fffdf6', line: '#f0e6d6' },
  { ground: '#e9cf8f', ground2: '#e2c57f', path: '#f4e3bd', out: '#d8b873', sky: '#ffe6cc', trees: ['maple', 'redmaple'], fl: ['#ff9f5a', '#ffffff', '#e55d48'], paper: '#fffaf0', line: '#f2e2c8' },
  { ground: '#ffe0ec', ground2: '#ffd0e2', path: '#fff4f8', out: '#fbc6da', sky: '#e9dcff', trees: ['lolly', 'cotton'], fl: ['#b79af0', '#ffffff', '#ffe27a'], paper: '#fffafd', line: '#f6e2ee' },
];
const W = 5, D = 7.6, K = 34, G = .5, NX = 2 * W / G, NZ = Math.round(2 * D / G), TIME = 45;
export default function start(c) {
  const L = c.lv - 1, two = c.two, h = c.hero, Q = THEME[L];
  const B0 = c.stages[[0, 2, 4][L]]; c.look(B0); c.haze(46, 100); c.fall(null); lawn(c, B0, { r: 24, spots: [{ x: 0, z: -3.4, r: 7.6 }, { x: 0, z: 3.4, r: 7.6 }] });
  grove(c, { ...B0, trees: Q.trees, props: L > 1 ? B0.props : ['mushroom', 'rock', 'stump'] }, { r0: 11.5, r1: 29, n: 66, b: L > 1 ? 0 : 40, p: 16, key: L ? 'au' : 'sp', skip: (x, z) => Math.abs(x) < 9 && Math.abs(z) < 12.4 || z > 14 || x > 17 });
  // 도화지
  const cv = document.createElement('canvas'); cv.width = 2 * W * K; cv.height = 2 * D * K; const g = cv.getContext('2d'); g.fillStyle = Q.paper; g.fillRect(0, 0, cv.width, cv.height); g.strokeStyle = Q.line; g.lineWidth = 3; for (let x = 0; x <= 2 * W; x++) { g.beginPath(); g.moveTo(x * K, 0); g.lineTo(x * K, cv.height); g.stroke(); } for (let z = 0; z <= 2 * D; z++) { g.beginPath(); g.moveTo(0, z * K); g.lineTo(cv.width, z * K); g.stroke(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; const paper = own(new THREE.Mesh(new THREE.PlaneGeometry(2 * W, 2 * D).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex }))); paper.position.y = .05; paper.receiveShadow = true; c.g.add(paper);
  // 크레용 울타리
  { const B = RAIN.map(() => []), post = (x, z, k) => B[k % 6].push({ x, z, s: [1, .85 + (k * 7 % 5) * .07, 1] }); let k = 0; for (let x = -W - .2; x <= W + .21; x += .52) { post(x, -D - .25, k); post(x, D + .25, k++ + 3); } for (let z = -D + .2; z <= D; z += .52) { post(-W - .25, z, k); post(W + .25, z, k++ + 3); } B.forEach((l, j) => many(c, c.G3('crayon' + j, () => new Clay().add('cyl', RAIN[j], [0, .3, 0], [.2, .6, .2]).add('cyl', '#ffffff', [0, .42, 0], [.205, .1, .205]).add('cone', RAIN[j], [0, .74, 0], [.17, .32, .17]).build()), MAT.soft, l)); }
  const own8 = new Uint8Array(NX * NZ), n = [0, 0, 0, 0, 0]; let dirty = true;
  function dab(p, x, z, r) {
    g.fillStyle = p.col; g.beginPath(); g.arc((x + W) * K, (z + D) * K, r * K, 0, 7); g.fill(); dirty = true;
    const x0 = Math.max(0, Math.floor((x - r + W) / G)), x1 = Math.min(NX - 1, Math.floor((x + r + W) / G)), z0 = Math.max(0, Math.floor((z - r + D) / G)), z1 = Math.min(NZ - 1, Math.floor((z + r + D) / G));
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) if (Math.hypot((i + .5) * G - W - x, (j + .5) * G - D - z) < r) { const q = j * NX + i, o = own8[q]; if (o !== p.i + 1) { n[o]--; n[p.i + 1]++; own8[q] = p.i + 1; p.fresh = (p.fresh || 0) + 1; } }
  }
  function splat(p, x, z, r) { dab(p, x, z, r); for (let k = 0; k < 11; k++) { const a = k * .571 + rnd(.3), d = r * rnd(.85, 1.35); dab(p, x + Math.cos(a) * d, z + Math.sin(a) * d, r * rnd(.1, .26)); } c.burst(x, .4, z, 16, 'drop', [p.col, '#ffffff'], 4, .16); }
  const at = (x, z) => { const i = Math.floor((x + W) / G), j = Math.floor((z + D) / G); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : own8[j * NX + i]; }, share = i => Math.round(n[i + 1] / (NX * NZ) * 100);
  const KIND = shuffle(['rabbit', 'fox', 'hamster', 'bear', 'cat', 'puppy']), SPOT = [[0, 6], [0, -6], [-3.6, 0], [3.6, 0]], P = SPOT.slice(0, two ? 2 : L + 2).map(([x, z], i) => player(c, i, two && i ? two.kind : KIND[i], x, z));
  for (const p of P) { p.wide = 0; p.stun = 0; splat(p, p.x, p.z, 1); }
  const pd = two ? pads(c) : null, put = board(c), wait = ready(c), items = [], IT = ['balloon', 'shoes', 'rain'], V = [4, 4.4, 4.8][L], IM = {};
  const itemM = k => mesh(c.G3('pi' + k, () => { const b = new Clay(); if (k === 'balloon') b.add('ball', '#ff8fb0', [0, .62, 0], [.42, .48, .42]).add('cone', '#ff8fb0', [0, .1, 0], [.13, .16, .13]).add('mid', '#ffffff', [-.15, .8, .32], [.09, .13, .06]).add('mini', '#ffd24a', [.12, .52, .37], .1).add('mini', '#7fc8f0', [-.14, .48, .37], .09).add('mini', '#8fd68a', [.02, .72, .38], .08); else if (k === 'shoes') for (const s of [1, -1]) b.add('mid', '#ffd24a', [s * .22, .22, .06], [.17, .16, .32]).add('cyl', '#ffd24a', [s * .22, .42, -.12], [.13, .3, .13]).add('box', '#ffffff', [s * .22, .07, .06], [.32, .08, .62]).add('mid', '#ffffff', [s * .4, .46, -.18], [.05, .14, .18], [.5, 0, 0]); else { b.add('ball', '#ffffff', [0, .7, 0], [.44, .27, .3]).add('ball', '#ffffff', [.3, .62, 0], [.26, .2, .24]).add('ball', '#ffffff', [-.3, .62, 0], [.26, .2, .24]); RAIN.slice(0, 5).forEach((q, j) => b.add('mid', q, [-.36 + j * .18, .22 + j % 2 * .12, .05], [.06, .11, .06])); } return b.build(); }));
  let t = TIME, done = 0, next = 2.5, up = 0, last = 11, tell = 0, low = false;
  function take(p, q) {
    c.sfx.bloom(); c.burst(q.x, .9, q.z, 14, 'star', RAIN, 4, .18); const say = s => call(c, p.me ? s : two ? '' : '', p.me ? '' : two ? s : '');
    if (q.k === 'balloon') { splat(p, p.x, p.z, 2.5); c.sfx.puff(); say(tr('물감 풍선 펑!')); } else if (q.k === 'shoes') { p.wide = 6; say(tr('씽씽 신발!')); }
    else { say(tr('물감 비가 내려요!')); for (let k = 0; k < 9; k++) c.after(.15 + k * .12, () => { if (done) return; const x = rnd(-W + .8, W - .8), z = rnd(-D + .8, D - .8); c.spark({ k: 'drop', x, y: 5, z, vx: 0, vy: -9, g: 9, s: .28, l: .5, c: p.col }); c.after(.38, () => { if (!done) { splat(p, x, z, 1); c.sfx.note(60 + k * 2, .08); } }); }); }
  }
  // 동물 친구의 생각: 가까운 곳 가운데 내 색이 가장 적은 곳으로 간다
  function think(p, dt) { p.re = (p.re || 0) - dt; if (!p.to || p.re < 0 || Math.hypot(p.to.x - p.x, p.to.z - p.z) < .5) { let best = null; for (const q of items) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 5) best = { x: q.x, z: q.z, v: 14 - d }; } for (let k = 0; k < 16; k++) { const x = rnd(-W + .6, W - .6), z = rnd(-D + .6, D - .6), d = Math.hypot(x - p.x, z - p.z); let v = -d * .8 + rnd(3); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const o = at(x + i * .55, z + j * .55); v += o < 0 || o === p.i + 1 ? 0 : o ? .55 : .42; } if (!best || v > best.v) best = { x, z, v }; } p.to = best; p.re = rnd(1.2, 2.4); } const dx = p.to.x - p.x, dz = p.to.z - p.z, d = Math.hypot(dx, dz) || 1; return [dx / d, dz / d]; }
  function end() {
    done = .01; c.sfx.ring(); call(c, tr('그만!')); c.hint('', 0); const S = P.map(p => share(p.i)), top = Math.max(...S), me = S[0], win = me === top && S.filter(s => s === top).length === 1, W0 = P[S.indexOf(top)]; P.forEach(p => { p.fin = share(p.i); }); c.after(2.1, () => { c.sfx.cheer(); for (const p of P) if (p.fin === top) { p.joy = 9; c.burst(p.x, 2, p.z, 20, 'star', RAIN, 5, .22); } });
    const sec = Math.max(...S.slice(1)), place = S.filter(s => s > me).length; c.after(3, () => two ? c.finish(1, '', S) : c.finish(win ? me - sec >= 8 ? 3 : 2 : place < P.length - 1 || sec - me < 8 ? 1 : 0, win ? me - sec >= 8 ? tr('바닥의 {0}%를 내 색으로 칠했어요!', me) : tr('{0}%로 이겼어요! 더 넓게 앞서면 별이 셋이에요.', me) : tr('{0}%를 칠했어요. 친구 색 위를 다시 칠하면 앞지를 수 있어요!', me)));
  }
  return {
    tall: 40, wide: 32, camK: 9, outro: .2, P, get st() { return { t, sh: P.map(p => share(p.i)) }; },
    ...(pd ? { down: pd.down, drag: pd.drag, up: pd.up } : {}),
    step(dt, T) {
      const go = !wait(dt) && !done, tall = tallNow(); if (go) { t -= dt; const s = Math.ceil(t); if (s < last && s <= 10 && s > 0) { last = s; c.sfx.note(s > 3 ? 72 : 79, .14); if (s <= 3) call(c, '' + s); if (s === 10) { c.pace(1.3); call(c, tr('10초 남았어요!')); } } if (t <= 0) end(); }
      for (const p of P) {
        p.wide = Math.max(0, p.wide - dt); p.stun = Math.max(0, p.stun - dt); p.joy = Math.max(0, (p.joy || 0) - dt); let X = 0, Z = 0, v = 5.3;
        if (go && p.stun <= 0) { if (p.me && !window.__bot || two && !window.__bot) { const q = two ? pd.at(p.i) : c.input; [X, Z] = toWorld(q.x, q.y, tall); const l = Math.hypot(X, Z); if (l > 1) { X /= l; Z /= l; } } else { [X, Z] = think(p, dt); v = p.me ? 5.3 * (window.__bot || 1) : V; } }
        const o = at(p.x, p.z); v *= (p.wide > 0 ? 1.45 : 1) * (o > 0 && o !== p.i + 1 ? .78 : 1); if (p.stun <= 0) pushTo(p, X * v, Z * v, 10, dt); else { const f = Math.exp(-3 * dt); p.vx *= f; p.vz *= f; } p.x += p.vx * dt; p.z += p.vz * dt; if (Math.abs(p.x) > W - .45) { p.x = Math.sign(p.x) * (W - .45); p.vx *= p.stun > 0 ? -.6 : 0; } if (Math.abs(p.z) > D - .45) { p.z = Math.sign(p.z) * (D - .45); p.vz *= p.stun > 0 ? -.6 : 0; }
        p.sp = Math.hypot(p.vx, p.vz); if (go && p.sp > .4) { dab(p, p.x - p.vx * .03, p.z - p.vz * .03, p.wide > 0 ? 1.15 : .72); if (Math.random() < dt * 7) { const a = rnd(6.28), d = rnd(.8, 1.15) * (p.wide > 0 ? 1.4 : 1); dab(p, p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, rnd(.1, .2)); } if (Math.random() < dt * 9) c.spark({ k: 'drop', x: p.x, y: .2, z: p.z, vx: rnd(-1.4, 1.4), vy: 2, vz: rnd(-1, 1), g: 9, s: .1, l: .4, c: p.col }); }
        if (Math.hypot(X, Z) > .1) { let d = (Math.atan2(X, Z) - p.a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; p.a += d * Math.min(1, dt * 12); } if (p.stun > 0) p.a += dt * 12; if (done) p.a = ease(p.a % 6.2832, 0, 5, dt);
        if (p.me && !two && (p.fresh || 0) > 14) { p.fresh = 0; if ((tell = (tell + 1) % 5) === 0) c.star(1, true); c.sfx.note([67, 69, 71, 74, 76][tell], .05); }
        p.y = p.joy > 0 ? Math.abs(Math.sin(T * 8 + p.i)) * .5 : 0;
      }
      if (go) for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const v = bump(P[i], P[j], 1, .9); if (v > 2.5) { const a = P[i], b = P[j]; for (const p of [a, b]) { p.stun = .28; p.vx *= 1.5; p.vz *= 1.5; } c.sfx.boing(); c.burst((a.x + b.x) / 2, .8, (a.z + b.z) / 2, 10, 'drop', [a.col, b.col, '#ffffff'], 3.4, .14); } }
      if (go && (next -= dt) < 0 && items.length < 3) { next = rnd(3.2, 5); let x, z, k = 0; do { x = rnd(-W + 1, W - 1); z = rnd(-D + 1, D - 1); } while (++k < 30 && P.some(p => Math.hypot(p.x - x, p.z - z) < 2.4)); const q = { k: pick(IT), x, z, t: 0 }; q.m = itemM(q.k); q.m.position.set(x, 0, z); c.g.add(q.m); items.push(q); c.sfx.bubble(); }
      for (const q of [...items]) { q.t += dt; q.m.scale.setScalar(Math.min(1, q.t * 3) * 1.15); q.m.position.y = .12 + Math.abs(Math.sin(T * 3 + q.x)) * .22; q.m.rotation.y = T * 1.4; const p = go && P.find(p => Math.hypot(p.x - q.x, p.z - q.z) < .95); if (p) { items.splice(items.indexOf(q), 1); c.g.remove(q.m); take(p, q); } }
      if (dirty && (up -= dt) < 0) { up = .045; dirty = false; tex.needsUpdate = true; }
      for (const p of P) p.show(dt, tallNow() ? 2.6 : 2.1); if (done) { done += dt; const u = clamp(done / 1.9, 0, 1); put(Math.round(P[0].fin * u), Math.round(Math.max(...P.slice(1).map(p => p.fin)) * u), '%'); if (u < 1 && Math.floor(done * 14) !== low) { low = Math.floor(done * 14); c.sfx.note(60 + u * 20, .05); } } else put(share(0), Math.max(...P.slice(1).map(p => share(p.i))), '%');
      c.time(done ? 0 : clamp(t / TIME, 0, 1));
    },
    view(l, e, tall) { seat(c, l, e, tall, 2 * W + (tall ? 1.2 : 3.2), 2 * D + 2.4, tall ? 1.12 : 1.05, tall ? two ? 0 : .03 : .05, 1); },
    dispose() { pd?.dispose(); },
    bot() { return {}; },
  };
}
