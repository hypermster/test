// 메아리 시계탑의 방과 규칙 (그림은 echo.js). 모든 것은 시계 t 하나로 움직인다: 종을 울리면 t가 0으로 되감기고, 조금 전의 내가 메아리로 남아 똑같이 움직인다.
/* 방 그림: 일곱 칸 × 아홉 칸. # 벽, _ 허공, S 시작, G 멈춘 친구, a~d 발판과 A~D 문, w 둘이 밟는 발판과 W 문, t·u 태엽과 T·U 문 (잠깐만 열린다), - 톱니가 굴러다니는 길, o 별
   뒤의 글 = 푸는 차례. | 는 종, 숫자는 기다리는 초. 셋째 = 메아리 수 (안 적으면 종 치는 횟수 + 1, 많아야 셋) */
export const MAPS = [
  [[['...G...|.......|###A###|.......|.......|.a...o.|.......|.......|...S...', 'a|G', 1], ['G......|.......|A######|.......|.o.....|....###|....#a.|.......|S......', 'a|G', 1], ['......G|.o.....|####A##|...#...|a..#...|...#...|.......|.......|.S.....', 'a|G', 1]],
    [['...G...|.......|###B###|.......|.b...o.|###A###|.......|.....a.|.S.....', 'a|b|G', 2], ['...G...|###B###|...o...|###A###|.......|.......|a.....b|.......|...S...', 'a|b|G', 2], ['.b.#.G.|...#...|...#.o.|#A###B#|.......|.......|..a....|.......|...S...', 'a|b|G', 2]],
    [['...G...|.o...o.|###W###|.......|.......|..ww...|.......|.......|...S...', 'w|w|G', 2], ['G.o.o..|.......|W######|.......|...ww..|.......|####...|.......|..S....', 'w|w|G', 2], ['...G...|.......|.......|#####W#|.......|.......|.ww....|.....o.|.S.....', 'w|w|G', 2]]],
  [[['...G...|.......|###A###|.......|.o.....|###T###|.......|t.....a|...S...', 'ta|G'], ['G......|A######|.......|....o..|######T|.......|a......|.......|t..S...', 'ta|G'], ['......G|.......|######T|.......|.o.....|A######|.......|..t...a|...S...', 'a4t|G']],
    [['...G...|.......|###B###|.......|-------|###A###|.......|a.....b|...S...', 'a5b|G'], ['.G.#.b.|.o.#...|...#...|#B###A#|.......|-------|.......|a......|...S...', 'a|b|G'], ['G......|A######|......a|-------|...o...|-------|.......|.......|...S...', 'a|G']],
    [['.ww.#.G|....#..|....#.o|#T###W#|.......|.......|.t.....|.......|...S...', 'tw|w|G'], ['...G...|.......|___W___|..ww...|.......|___T___|.......|t......|...S...', 'tw|w|G'], ['.c.#.G.|...##C#|...#...|#A###B#|.......|-------|a.....b|.......|...S...', 'a6b|c|G']]],
  [[['.b.#.G.|...#...|...##B#|...#...|#T###A#|-------|t.....a|..o....|...S...', 'tb|a|G'], ['..G....|.......|##W####|.......|ww...o.|####A##|.......|a..#..S|...#...', 'a|w|w|G'], ['...G...|###C###|.......|###B###|.......|###A###|.......|a..b..c|...S...', 'a4b2c|G', 3]],
    [['.G.#.ww|.o.#...|...#...|#W###A#|.......|-------|.......|a......|...S...', 'a|w|w|G'], ['...G...|###U###|.......|-------|.......|___T___|.......|t..S..u|...o...', 'tu|G'], ['b.#G#.c|..#.#..|..#o#..|A##C##B|.......|-------|.......|a......|...S...', 'a|b|c|G']],
    [['ww#G#.b|..#B#..|..#.#..|A##W##T|.......|-------|.......|a.....t|...S...', 'a7tb|w|w|G', 4], ['...G...|###C###|.......|-------|___B___|.......|-------|###A###|a.b.c.S', 'a5b4c|G', 3], ['...G...|.......|___W___|.......|-------|.......|###A###|a.....w|...S..w', 'a6w|w|G', 3]]],
];
export const ST = .05, SP = 2.75, R = .3, WIND = 5, LAP = 6, RW = .3 + .44;          // 적는 간격, 빠르기(칸/초), 몸 크기, 태엽이 버티는 초, 톱니가 한 바퀴 도는 초
const { hypot, abs, round, min, max, cos, sin, PI } = Math, DIR = [[0, -1], [-1, 0], [1, 0], [0, 1]];
/* flip = 왼쪽 오른쪽 바꾸기, wide = 가로로 긴 화면이면 눕힌다 (시작이 왼쪽, 친구가 오른쪽) */
export function read([text, sol, n], flip, wide) {
  let M = text.split('|').map(r => [...r]); if (flip) M = M.map(r => r.reverse()); if (wide) M = M[0].map((_, i) => M.map(r => r[i]).reverse()); const W = M[0].length, H = M.length, at = {}, loops = sol.split('|');
  M.forEach((r, j) => r.forEach((k, i) => { if (/[a-zSG]/.test(k)) (at[k] ??= []).push([i, j]); })); return { M, W, H, at, loops, par: loops.length - 1, n: n ?? min(3, loops.length) };
}
export function room(q) {
  const { M, W, H, at } = q, S = at.S[0], G = at.G[0], cell = (i, j) => M[j]?.[i] ?? '#', key = (i, j) => j * W + i;
  const pads = [], gates = [], gears = []; M.forEach((r, j) => r.forEach((k, i) => { if (/[A-FTUW]/.test(k)) gates.push({ k, i, j, open: 0 }); }));
  for (const k in at) if (/[a-dtuw]/.test(k)) pads.push({ k, cells: at[k], need: k === 'w' ? 2 : 1, wind: /[tu]/.test(k), n: 0, on: false, left: 0 });
  const seen = {}; M.forEach((r, j) => r.forEach((k, i) => { if (k !== '-' || seen[key(i, j)]) return; const d = cell(i + 1, j) === '-' ? [1, 0] : [0, 1], L = []; for (let x = i, z = j; cell(x, z) === '-'; x += d[0], z += d[1]) { L.push([x, z]); seen[key(x, z)] = 1; } gears.push({ a: L[0], d, n: L.length - 1, ph: gears.length % 2, x: 0, z: 0 }); }));
  const E = [], me = { x: S[0], z: S[1], a: 0, sp: 0, hurt: 0, sx: S[0], sz: S[1] }; let t = 0, rec = [S[0], S[1]], still = 0, back = null, rings = 0;
  const gate = (i, j) => gates.find(g => g.i === i && g.j === j), shut = (i, j) => { const k = cell(i, j); if (k === '#' || k === '_') return true; const g = gate(i, j); return !!g && g.open < .55; };
  const roll = (g, T) => { const p = (1 - cos((T / LAP + g.ph / 2) * 2 * PI)) / 2 * g.n; return [g.a[0] + g.d[0] * p, g.a[1] + g.d[1] * p]; };
  for (const g of gears) [g.x, g.z] = roll(g, 0);
  const spot = (e, T) => { const n = e.length / 2 - 1, f = min(n, T / ST), i = min(n - 1, f | 0), k = f - i; return n < 1 ? [e[0], e[1]] : [e[i * 2] + (e[i * 2 + 2] - e[i * 2]) * k, e[i * 2 + 1] + (e[i * 2 + 3] - e[i * 2 + 1]) * k]; };
  function push(o) { for (let k = 0; k < 2; k++) { const ci = round(o.x), cj = round(o.z); for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { if (i === ci && j === cj || i < 0 || j < 0 || i >= W || j >= H || !shut(i, j)) continue; const px = max(i - .5, min(i + .5, o.x)), pz = max(j - .5, min(j + .5, o.z)), dx = o.x - px, dz = o.z - pz, d = hypot(dx, dz); if (d < R && d > 1e-6) { o.x = px + dx / d * R; o.z = pz + dz / d * R; } } o.x = max(R - .5, min(W - .5 - R, o.x)); o.z = max(R - .5, min(H - .5 - R, o.z)); } }
  const D = {
    q, S, G, pads, gates, gears, echoes: E, me, get t() { return t; }, get back() { return back; }, get rings() { return rings; }, cell, shut, spot, on: {}, hit: 0,
    /** 종을 울린다: 되감기를 시작하고, 끝나면 메아리가 하나 늘어난다 */
    ring() { if (back || me.hurt > 0 || t < .5) return false; rec.push(me.x, me.z); back = { from: t, t: 0, d: .75 + min(.75, t * .04), rec, old: E.length >= q.n ? E[0] : null }; rings++; return true; },
    /** 메아리를 모두 지우고 처음부터 */
    wipe() { E.length = 0; back = null; t = 0; rec = [S[0], S[1]]; still = 0; Object.assign(me, { x: S[0], z: S[1], sp: 0, hurt: 0, sx: S[0], sz: S[1] }); for (const p of pads) p.left = 0; for (const g of gates) g.open = 0; },
    step(dt, ix, iz) {
      D.hit = 0;
      if (back) {
        back.t += dt; const f = min(1, back.t / back.d), e = f * f * (3 - 2 * f); t = back.from * (1 - e); [me.x, me.z] = spot(back.rec, t); me.sp = 0;
        if (f >= 1) { if (back.old) E.shift(); E.push({ rec: back.rec, x: S[0], z: S[1], sp: 0, a: 0, no: rings }); back = null; t = 0; rec = [S[0], S[1]]; still = 0; Object.assign(me, { x: S[0], z: S[1], sx: S[0], sz: S[1] }); for (const p of pads) p.left = 0; D.fresh = true; }
      } else {
        const ox = me.x, oz = me.z, l = hypot(ix, iz);
        if (me.hurt > 0) { me.hurt -= dt; const k = min(1, dt * 9); me.x += (me.sx - me.x) * k; me.z += (me.sz - me.z) * k; }
        else if (l > .12) { const k = min(1, l) / l * SP * dt; me.x += ix * k; me.z += iz * k; push(me); } else push(me);
        const dx = me.x - ox, dz = me.z - oz, mv = hypot(dx, dz) / dt; me.sp += (mv - me.sp) * min(1, dt * 14); if (l > .12 && me.hurt <= 0) me.a = Math.atan2(ix, iz); still = l > .12 || me.hurt > 0 ? 0 : still + dt;
        /* 가만히 서 있고 메아리들도 다 멈췄으면 시계도 쉰다. 톱니가 있는 방은 한 바퀴만큼 건너뛴다: 기다린 시간이 메아리에 쌓이지 않게 */
        const calm = still > 1.2 && E.every(e => t > e.rec.length / 2 * ST) && pads.every(p => !p.wind || p.on || p.left <= 0); let go = dt;
        if (calm && !gears.length) go = 0; else if (calm && still > LAP + 1.2 && rec.length / 2 > LAP / ST + 2) { t -= LAP; rec.length -= LAP / ST * 2; still -= LAP; }
        t += go; while (rec.length / 2 * ST <= t) rec.push(me.x, me.z);
      }
      for (const e of E) { const [x, z] = spot(e.rec, t), v = hypot(x - e.x, z - e.z) / dt; if (v > .3) e.a = Math.atan2(x - e.x, z - e.z); e.sp += (v - e.sp) * min(1, dt * 14); e.x = x; e.z = z; }
      const B = [me, ...E]; for (const p of pads) { p.n = 0; for (const b of B) if (p.cells.some(([i, j]) => abs(b.x - i) < .55 && abs(b.z - j) < .55)) p.n++; const was = p.on; p.on = p.n >= p.need; if (p.on && !was) p.hit = true; if (p.wind) p.left = back ? 0 : p.on ? min(WIND, p.left + dt * WIND / 1.1) : max(0, p.left - dt); }
      for (const g of gates) { const k = g.k.toLowerCase(), p = pads.find(p => p.k === k), want = p && (p.wind ? p.left > .35 : p.on) || B.some(b => abs(b.x - g.i) < .5 + R * .8 && abs(b.z - g.j) < .5 + R * .8 && g.open > .5); g.want = !!want; g.open = max(0, min(1, g.open + (want ? dt * 3.4 : -dt * 3.4))); }
      let lane = false; for (const g of gears) { [g.x, g.z] = roll(g, t); if (!back && me.hurt <= 0 && hypot(me.x - g.x, me.z - g.z) < RW) { me.hurt = .55; D.hit = 1; } if (abs((me.x - g.a[0]) * g.d[1]) + abs((me.z - g.a[1]) * g.d[0]) < 1.05) lane = true; } if (!lane && !back && me.hurt <= 0) { me.sx = me.x; me.sz = me.z; }
      D.won = !back && hypot(me.x - G[0], me.z - G[1]) < .95;
    },
    /** 칸에서 칸으로 가는 길. thru = 닫힌 문도 지나는 길로 친다 */
    path(x, z, i, j, thru) { const s = [round(x), round(z)], P = { [key(...s)]: null }, Q = [s]; for (const [a, b] of Q) { if (a === i && b === j) { const L = []; let c = [a, b]; while (c) { L.unshift(c); c = P[key(...c)]; } return L; } for (const [dx, dz] of DIR) { const m = a + dx, n = b + dz, k = cell(m, n); if (m < 0 || n < 0 || m >= W || n >= H || k === '#' || k === '_' || key(m, n) in P || !thru && shut(m, n)) continue; P[key(m, n)] = [a, b]; Q.push([m, n]); } } return null; },
    /** 톱니가 있는 칸에 지금 들어가도 되는지 */
    safe(i, j, from) { for (const g of gears) for (let k = 0, s = max(abs(i - from.x), abs(j - from.z)) / SP; k < 9; k++) { const [x, z] = roll(g, t + max(0, s - .35) + k * .09); if (hypot(x - i, z - j) < RW + .22) return false; } return true; },
    /** 이 칸까지 걸어가는 방향 (저절로 걷기) */
    toward(i, j, care) { const L = D.path(me.x, me.z, i, j) || D.path(me.x, me.z, i, j, true); if (!L) return [0, 0]; let n = L[0]; if (L.length > 1) { const [a, b] = L[1], c = L[0], along = (me.x - c[0]) * (a - c[0]) + (me.z - c[1]) * (b - c[1]), off = abs((me.x - c[0]) * (b - c[1])) + abs((me.z - c[1]) * (a - c[0])); n = along > -.05 && off < .16 || off < .05 ? L[1] : L[0]; } if (care && n !== L[0] && cell(...n) === '-' && cell(...L[0]) !== '-' && !D.safe(n[0], n[1], me)) return [0, 0]; const dx = n[0] - me.x, dz = n[1] - me.z, d = hypot(dx, dz); return d < .06 ? [0, 0] : [dx / d * min(1, d * 4), dz / d * min(1, d * 4)]; },
  };
  return D;
}
/** 푸는 차례대로 걷는다 (시험, 막혔을 때 길 알려 주기). { x, y, fire } */
export function guide(D) {
  let no = -1, k = 0, wait = 0; return dt => {
    if (D.back) return { x: 0, y: 0 }; const L = D.q.loops, i = min(D.echoes.length, L.length - 1); if (i !== no || D.t < .1 && k > 0 && D.fresh) { no = i; k = 0; wait = 0; D.fresh = false; }
    const c = L[i][k]; if (c === undefined) return { x: 0, y: 0, fire: true }; if (/\d/.test(c)) { if ((wait += dt) >= +c) { wait = 0; k++; } return { x: 0, y: 0 }; }
    const P = D.q.at[c], p = c === 'w' ? P[min(P.length - 1, D.echoes.filter(e => e.w).length + D.echoes.length) % P.length] : P[0]; if (hypot(D.me.x - p[0], D.me.z - p[1]) < .12) { const pad = D.pads.find(q => q.k === c); if (pad?.wind && pad.left < WIND - .1) return { x: 0, y: 0 }; k++; return { x: 0, y: 0 }; }
    const [x, y] = D.toward(p[0], p[1], true); return { x, y };
  };
}
