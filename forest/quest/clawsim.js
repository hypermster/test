// 인형 뽑기의 물리 (그림과는 따로, 숫자만 다룬다)
// 인형 = 공 셋(몸·머리·발)을 묶은 말랑한 덩어리. 집게 = 줄에 매달린 종 모양 몸통 + 종 테두리에 달린 손가락 셋.
// 위치를 잘게 나눠 고쳐 가며 푼다(PBD). 집게와 인형은 서로 밀고 밀린다: 집게가 인형에 얹히면 줄이 느슨해지고, 종 안쪽이 인형을 가운데로 모으고,
// 손가락은 닿으면 멈추고, 들어 올리면 인형이 손가락에 걸려서 올라온다. 잡히고 놓치는 것은 모두 이 계산에서 나온다(운이 아니다).
// 인형은 솜이라서 인형끼리는 겉(r)으로 닿지만, 집게는 솜을 누르고 들어가 속(c = r - 솜 두께)에 닿는다. 그래서 손가락이 인형 사이로 파고들 수 있다.
const { sqrt, min, max, sin, cos, PI, hypot, floor } = Math, clamp = (v, a, b) => max(a, min(b, v));
export const DOLL = [[0, .5, 0, .45, 1], [0, 1.3, .02, .49, 1], [0, .2, .36, .2, 1.6]];      // 몸, 머리, 발: 자리 x·y·z, 반지름, 가벼운 정도 (인형 크기가 1일 때)
export const FING = [[0, 0], [.03, -.16], [-.03, -.35], [-.15, -.49], [-.28, -.55]];      // 손가락 마디: 경첩(종 테두리)에서 잰 (바깥쪽, 위쪽). 다 오므렸을 때의 모양
export const SHUT = 0, REST = .2, READY = .75, OPEN = 1.1;      // 손가락 각도: 꼭 오므림, 다닐 때, 내려갈 때, 활짝
export const BELL = { r: .34, lip: .045, deg: 55, thick: .05 };      // 종: 테두리 반지름, 테두리 굵기, 안쪽 면이 기운 정도, 두께

export function makeSim(o = {}) {
  const X = o.X ?? 2.1, Z = o.Z ?? 1.4, HOLE = o.hole ?? 1.25, CX = HOLE - X, CZ = Z - HOLE, WALL = o.wall ?? 1.2, TOP = o.top ?? 5.2, HOME = o.home ?? 3.9;      // 상자 안쪽 반 너비·반 깊이, 구멍 한 변, 구멍 둘레 유리 높이, 수레 높이, 집게가 쉬는 높이
  const S = o.scale ?? .78, K = o.claw ?? 1, G = o.g ?? 15, H = 1 / (o.hz ?? 480), R = o.rnd ?? ((a, b) => a + Math.random() * (b - a)), FL = (o.fluff ?? .1) * S / .78;
  const MU = o.mu ?? .9, MUF = o.muf ?? .8, MUC = o.muc ?? 1, MUB = o.mub ?? .25, SOFT = .7, VMAX = 3.5, E1 = o.e1 ?? .01, E2 = o.e2 ?? .03, EB = o.eb ?? .015, LIFT = o.lift ?? .6, DEEP = o.deep ?? 1.1, FUN = o.fun ?? .12, FK = o.fk ?? 40, FA = o.fa ?? 10, HEAD = o.head ?? 1, PULL = o.pull ?? 25, CARV = o.cv ?? 1.9, CARA = o.ca ?? 5, SIT = o.sit ?? .09, CEN = o.cen ?? 1.2, BEAT = 8, HOLD = o.hold ?? .3, LINE = o.line ?? 1.5, SLOW = o.slow ?? 1, SPLAY = o.splay ?? 1.2, DOWNMAX = o.downmax ?? 2.6, STEADY = o.steady ?? 1.5, SWAY = o.sway ?? 5, REL = o.rel ?? 1, TOPEASE = o.topease ?? 7, TV = o.tv ?? 2.8, TA = o.ta ?? 14, CENR = o.cenr ?? .3, LAG = o.lag ?? .1, GOOD = o.good ?? .2, NEAR2 = o.near ?? .34, WC = o.wc ?? 2.4, NEAR = .05, WAKE2 = .25 ** 2, SLEEP2 = .12 ** 2;
  const len = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), LEN = [len(DOLL[0], DOLL[1]) * S, len(DOLL[0], DOLL[2]) * S, len(DOLL[1], DOLL[2]) * S];
  const BR = BELL.r * K, BL = BELL.lip * K, TH = BELL.thick * K, SA = sin(BELL.deg * PI / 180), CA = cos(BELL.deg * PI / 180), BA = BR * CA / SA, RF = .06 * K, RT = .09 * K, REACH = .6 * K;      // BA = 종 꼭대기 높이 (테두리에서), REACH = 손끝이 가장 낮게 내려가는 깊이
  const LMIN = TOP - HOME, LMAX = TOP - .5 * K, AZ = [0, 1, 2].map(i => i * 2 * PI / 3), RS = AZ.map(sin), RC = AZ.map(cos), TURN = 2 * PI / 3, YN = 12;
  const tipAt = a => [BR + (FING[4][0] * cos(a) - FING[4][1] * sin(a)) * K, (FING[4][0] * sin(a) + FING[4][1] * cos(a)) * K], RR = tipAt(READY)[0];      // 내려갈 때 손끝이 그리는 동그라미의 반지름
  const DROP = [-X + .66, Z - .62], PARK = [o.px ?? .45, o.pz ?? 0], LX = X - .42, LZ = Z - .42;
  const P = [], D = [], EV = [], Q = [];
  const C = { tick: 0, shut: 0, off: 0, touch: 0, x: PARK[0], y: HOME, z: PARK[1], px: PARK[0], py: HOME, pz: PARK[1], vx: 0, vy: 0, vz: 0, ux: 0, uy: 1, uz: 0, cx: PARK[0], cz: PARK[1], cvx: 0, cvz: 0, tx: PARK[0], tz: PARK[1], L: LMIN, wind: 0, wt: 0, o: [REST, REST, REST], want: REST, load: [0, 0, 0], bell: 0, on: 0, rest: 0, press: [0, 0, 0], slack: 0, yaw: o.twist ?? .5, yawT: o.twist ?? .5, yaw0: null, plan: 0, w: o.w ?? .1, rel: new Float64Array(45), old: new Float64Array(45), mode: 'move', t: 0, held: [], still: 0, acc: 0, qt: 0, lx: 9, lz: 9, pen: 0 };

  /* ---------- 인형 ---------- */
  // 놓을 자리(발바닥 가운데)와 돌린 정도(오일러 x·y·z)를 받아 공 셋을 만든다
  function add(k, x, y, z, rx = 0, ry = 0, rz = 0, extra = {}) {
    const cx = cos(rx), sx = sin(rx), cy = cos(ry), sy = sin(ry), cz = cos(rz), sz = sin(rz), d = { k, p: [], out: 0, grip: 0, fing: 0, air: 0, sq: 0, fresh: 4, zz: 0, calm: 0, held: 0, mine: 0, ...extra };
    DOLL.forEach(([ax, ay, az, r, w], i) => { let u = ax * S, v = ay * S, q = az * S, t; t = u * cz - v * sz; v = u * sz + v * cz; u = t; t = v * cx - q * sx; q = v * sx + q * cx; v = t; t = u * cy + q * sy; q = -u * sy + q * cy; u = t; const p = { x: x + u, y: y + v, z: z + q, px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, r: r * S, c: i < 2 ? r * S - FL : r * S * .55, b: r * S - FL * .3, w, d }; p.px = p.x; p.py = p.y; p.pz = p.z; d.p.push(p); P.push(p); });
    D.push(d); return d;
  }
  function remove(d) { const i = D.indexOf(d); if (i < 0) return; D.splice(i, 1); for (const p of d.p) P.splice(P.indexOf(p), 1); if (!d.out) for (const e of D) wake(e); }
  // 위에서 쏟아 넣기: 차례로 하나씩, 집게와 구멍 위는 피해서 떨어뜨린다
  function pour(k, extra) { Q.push([k, extra]); }
  function spawn() {
    const [k, extra] = Q.shift(); let x = 0, z = 0, low = 1e9; for (let c = 0; c < 6; c++) { let qx, qz, n = 0; do { qx = R(-X + .5, X - .5); qz = R(-Z + .5, Z - .5); } while (++n < 40 && (qx < CX + .5 && qz > CZ - .5 || hypot(qx - C.cx, qz - C.cz) < .8 * K || hypot(qx - C.lx, qz - C.lz) < 1)); let top = 0; for (const p of P) if (!p.d.out && hypot(p.x - qx, p.z - qz) < .75 * S + p.r) top = max(top, p.y + p.r); if (top < low - .05) { low = top; x = qx; z = qz; } }
    C.lx = x; C.lz = z; const d = add(k, x, min(TOP - 1.45 * S, HOME - .2), z, R(-.9, .9), R(-PI, PI), R(-.9, .9), extra); for (const p of d.p) p.vy = -2.5; EV.push(['pour', d]); C.qt = .13;
  }
  function wake(d) { d.zz = 0; d.calm = 0; }
  // 묶음: 공 셋 사이의 거리를 지킨다 (조금 무르게: 매달리면 살짝 늘어나고 눌리면 살짝 줄어든다)
  function link(d, k) { const p = d.p; tie(p[0], p[1], LEN[0], k); tie(p[0], p[2], LEN[1], k); tie(p[1], p[2], LEN[2], k); }
  function tie(a, b, L, k) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, c = (l - L) / l * k / (a.w + b.w), u = c * a.w, v = c * b.w; a.x += dx * u; a.y += dy * u; a.z += dz * u; b.x -= dx * v; b.y -= dy * v; b.z -= dz * v; }
  // 인형끼리: 겹친 만큼 밀어내고, 옆으로 미끄러지는 것은 마찰로 붙든다. 잠든 인형은 꿈쩍하지 않다가, 움직이는 인형이 닿으면 깬다
  function pairs() {
    const n = P.length; for (let i = 0; i < n; i++) { const a = P[i], da = a.d; if (da.out) continue; for (let j = i + 1; j < n; j++) { const b = P[j], db = b.d; if (db === da || db.out) continue; const za = da.zz, zb = db.zz; if (za && zb) continue; const rs = a.r + b.r, m = za || zb ? rs + NEAR : rs, dx = b.x - a.x; if (dx > m || dx < -m) continue; const dy = b.y - a.y; if (dy > m || dy < -m) continue; const dz = b.z - a.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= m * m) continue;
      if (za || zb) { const q = za ? b : a; if (q.vx * q.vx + q.vy * q.vy + q.vz * q.vz > WAKE2) wake(za ? da : db); } if (d2 >= rs * rs) continue;
      const d = sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d, nz = dz / d, pen = rs - d, c = min(pen * SOFT, VMAX * H), wa = da.zz ? 0 : a.w, wb = db.zz ? 0 : b.w, ws = wa + wb, u = wa / ws, v = wb / ws; a.x -= nx * c * u; a.y -= ny * c * u; a.z -= nz * c * u; b.x += nx * c * v; b.y += ny * c * v; b.z += nz * c * v; if (pen > da.sq) da.sq = pen; if (pen > db.sq) db.sq = pen;
      let tx = b.x - b.px - a.x + a.px, ty = b.y - b.py - a.y + a.py, tz = b.z - b.pz - a.z + a.pz; const tn = tx * nx + ty * ny + tz * nz; tx -= nx * tn; ty -= ny * tn; tz -= nz * tn; const tl = sqrt(tx * tx + ty * ty + tz * tz); if (tl > 1e-9) { const k = min(1, MU * c / tl); a.x += tx * k * u; a.y += ty * k * u; a.z += tz * k * u; b.x -= tx * k * v; b.y -= ty * k * v; b.z -= tz * k * v; } } }
  }
  // 얇은 유리판(상자)에 공이 닿으면 밀어낸다
  function slab(p, x0, x1, y0, y1, z0, z1) { const qx = clamp(p.x, x0, x1), qy = clamp(p.y, y0, y1), qz = clamp(p.z, z0, z1), dx = p.x - qx, dy = p.y - qy, dz = p.z - qz, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= p.r * p.r) return 0; if (d2 > 1e-10) { const d = sqrt(d2), k = (p.r - d) / d; p.x += dx * k; p.y += dy * k; p.z += dz * k; return 1; } const ex = min(p.x - x0, x1 - p.x), ez = min(p.z - z0, z1 - p.z); if (ex < ez) p.x = p.x - x0 < x1 - p.x ? x0 - p.r : x1 + p.r; else p.z = p.z - z0 < z1 - p.z ? z0 - p.r : z1 + p.r; return 1; }
  const glass = p => slab(p, CX - .03, CX + .03, -3, WALL, CZ, Z + 1) + slab(p, -X - 1, CX, -3, WALL, CZ - .03, CZ + .03);
  // 인형과 상자: 옆 유리, 구멍 둘레 유리 두 장, 바닥 (구멍 위에는 바닥이 없다)
  function world(p) {
    if (p.x < -X + p.r) p.x = -X + p.r; else if (p.x > X - p.r) p.x = X - p.r; if (p.z < -Z + p.r) p.z = -Z + p.r; else if (p.z > Z - p.r) p.z = Z - p.r;
    if (p.d.fresh) slab(p, -X - 1, CX + .03, -3, 9, CZ - .03, Z + 1);      /* 갓 쏟아진 인형은 가라앉을 때까지 구멍 쪽으로 못 간다 */
    else if (p.y < WALL + p.r) glass(p);
    if (p.y < p.r && !(p.x < CX && p.z > CZ)) { const c = p.r - p.y; p.y = p.r; const tx = p.x - p.px, tz = p.z - p.pz, tl = sqrt(tx * tx + tz * tz); if (tl > 1e-9) { const k = min(1, MUF * c / tl); p.x -= tx * k; p.z -= tz * k; } }
  }

  /* ---------- 집게 ---------- */
  // 손가락 마디들의 자리를 (집게 몸통에서 잰 것으로) 다시 센다. 집게는 줄 방향으로 기운다
  function shape() {
    C.old.set(C.rel); let ex = 1 - C.ux * C.ux, ey = -C.ux * C.uy, ez = -C.ux * C.uz; const l = hypot(ex, ey, ez) || 1; ex /= l; ey /= l; ez /= l; const fx = ey * C.uz - ez * C.uy, fy = ez * C.ux - ex * C.uz, fz = ex * C.uy - ey * C.ux;
    if (C.yaw !== C.yawT) C.yaw += clamp(C.yawT - C.yaw, -3.2 * H, 3.2 * H); if (C.yaw !== C.yaw0) { C.yaw0 = C.yaw; for (let i = 0; i < 3; i++) { RS[i] = sin(AZ[i] + C.yaw); RC[i] = cos(AZ[i] + C.yaw); } }
    for (let i = 0; i < 3; i++) { const co = cos(C.o[i]), so = sin(C.o[i]), rx = ex * RS[i] + fx * RC[i], ry = ey * RS[i] + fy * RC[i], rz = ez * RS[i] + fz * RC[i]; for (let j = 0; j < 5; j++) { const q = FING[j], a = BR + (q[0] * co - q[1] * so) * K, b = (q[0] * so + q[1] * co) * K, k = (i * 5 + j) * 3; C.rel[k] = rx * a + C.ux * b; C.rel[k + 1] = ry * a + C.uy * b; C.rel[k + 2] = rz * a + C.uz * b; } }
  }
  // 공 하나를 집게의 한 곳에서 밀어낸다. n = 공이 밀려나는 쪽, pen = 겹친 깊이, q = 닿은 곳 (집게 몸통에서 잰 자리), o = 조금 전의 그곳, f = 손가락 번호 (-1 = 종), mu = 마찰
  function push(p, nx, ny, nz, pen, qx, qy, qz, ox, oy, oz, f, mu) {
    if (f < 0) { if (pen > C.bell) C.bell = pen; } else { if (pen > C.load[f]) C.load[f] = pen; p.d.fing |= 1 << f; } p.d.grip++; if (p.d.zz) wake(p.d); if (pen > p.d.sq) p.d.sq = pen; if (pen > C.pen) C.pen = pen;
    const c = min(pen, .03), ws = p.w + C.w, u = p.w / ws, v = C.w / ws; p.x += nx * c * u; p.y += ny * c * u; p.z += nz * c * u; C.x -= nx * c * v; C.y -= ny * c * v; C.z -= nz * c * v;
    let tx = p.x - p.px - (C.x - C.px) - (qx - ox), ty = p.y - p.py - (C.y - C.py) - (qy - oy), tz = p.z - p.pz - (C.z - C.pz) - (qz - oz); const tn = tx * nx + ty * ny + tz * nz; tx -= nx * tn; ty -= ny * tn; tz -= nz * tn; const tl = sqrt(tx * tx + ty * ty + tz * tz); if (tl > 1e-9) { const k = min(1, mu * c / tl); p.x -= tx * k * u; p.y -= ty * k * u; p.z -= tz * k * u; C.x += tx * k * v; C.y += ty * k * v; C.z += tz * k * v; }
  }
  // 공의 속과 집게의 둥근 한 점(반지름 r)
  function ball(p, qx, qy, qz, ox, oy, oz, r, f, mu) { const nx = p.x - C.x - qx, ny = p.y - C.y - qy, nz = p.z - C.z - qz, d2 = nx * nx + ny * ny + nz * nz, rs = r + p.c; if (d2 >= rs * rs) return; const d = sqrt(d2) || 1e-6; push(p, nx / d, ny / d, nz / d, rs - d, qx, qy, qz, ox, oy, oz, f, mu); }
  // 공의 속과 종: 안쪽 면(원뿔)은 공을 아래·가운데로 밀어서 집게와 인형이 저절로 맞춰지고, 테두리(둥근 고리)는 걸치는 공을 안이나 밖으로 민다
  function bell(p, dx, dy, dz) {
    const al = dx * C.ux + dy * C.uy + dz * C.uz; let rx = dx - al * C.ux, ry = dy - al * C.uy, rz = dz - al * C.uz; const rho = sqrt(rx * rx + ry * ry + rz * rz), ir = rho > 1e-6 ? 1 / rho : 0; rx *= ir; ry *= ir; rz *= ir;
    const dep = BA - al, dist = dep * SA - rho * CA, rc = rho + CA * dist;      /* dist = 안쪽 면에서 잰 깊이 (안쪽이 +), rc = 면 위의 가장 가까운 곳이 가운데에서 떨어진 거리 */
    if (rc < 0) return ball(p, C.ux * BA, C.uy * BA, C.uz * BA, C.ux * BA, C.uy * BA, C.uz * BA, TH + .03 * K, -1, MUB);      /* 꼭대기 위 */
    if (rc <= BR) {
      const s = dist >= 0 ? -1 : 1, e = dist >= 0 ? dist : -dist - TH; if (e >= p.b) return;      /* 안쪽이면 아래·가운데로, 바깥쪽이면 위·바깥으로 */
      const fx = dx + (CA * rx + SA * C.ux) * dist, fy = dy + (CA * ry + SA * C.uy) * dist, fz = dz + (CA * rz + SA * C.uz) * dist; let nx = s * (CA * rx + SA * C.ux), ny = s * (CA * ry + SA * C.uy), nz = s * (CA * rz + SA * C.uz); if (!ir) { nx = s * C.ux; ny = s * C.uy; nz = s * C.uz; }
      return push(p, nx, ny, nz, p.b - e, fx, fy, fz, fx, fy, fz, -1, MUB);
    }
    const wx = (rho - BR) * rx + al * C.ux, wy = (rho - BR) * ry + al * C.uy, wz = (rho - BR) * rz + al * C.uz, wl = sqrt(wx * wx + wy * wy + wz * wz) || 1e-6; if (wl >= p.b + BL) return;
    push(p, wx / wl, wy / wl, wz / wl, p.b + BL - wl, rx * BR, ry * BR, rz * BR, rx * BR, ry * BR, rz * BR, -1, MUB);
  }
  function touch(p) {
    const dx = p.x - C.x, dy = p.y - C.y, dz = p.z - C.z, R = C.rel, O = C.old;
    if (p.d.fresh && dy > -1.1 * K) { const l = hypot(dx, dz), m = .72 * K + p.r; if (l < m) { const k = min(m - l, 6 * H) / (l || 1e-6); p.x += (dx || 1e-6) * k; p.z += dz * k; } return; }      /* 갓 쏟아진 인형은 집게에 얹히지 않고 옆으로 비켜 떨어진다 */
    if (dx * dx + dy * dy + dz * dz > (1.15 * K + p.r) ** 2) return;
    bell(p, dx, dy, dz);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const a = (i * 5 + j) * 3, b = a + 3, ax = R[a], ay = R[a + 1], az = R[a + 2], bx = R[b] - ax, by = R[b + 1] - ay, bz = R[b + 2] - az, t = clamp(((p.x - C.x - ax) * bx + (p.y - C.y - ay) * by + (p.z - C.z - az) * bz) / (bx * bx + by * by + bz * bz), 0, 1);
      ball(p, ax + bx * t, ay + by * t, az + bz * t, O[a] + (O[b] - O[a]) * t, O[a + 1] + (O[b + 1] - O[a + 1]) * t, O[a + 2] + (O[b + 2] - O[a + 2]) * t, j === 3 ? RF + (RT - RF) * t : RF, i, MUC); }
  }
  // 집게와 상자: 손끝이나 종이 바닥이나 유리에 닿으면 집게 몸통이 밀려난다 (줄이 느슨하면 위로 들린다)
  const T = { x: 0, y: 0, z: 0, r: 0 };
  function bump(x, y, z, r) { let up = 0; if (x < -X + r) C.x += -X + r - x; else if (x > X - r) C.x -= x - X + r; if (z < -Z + r) C.z += -Z + r - z; else if (z > Z - r) C.z -= z - Z + r; if (y < r && !(x < CX && z > CZ)) { C.y += r - y; up = r - y; } if (y < WALL + r) { T.x = x; T.y = y; T.z = z; T.r = r; if (glass(T)) { C.x += T.x - x; C.y += T.y - y; C.z += T.z - z; if (T.y - y > up) up = T.y - y; } } return up; }
  function tips() {
    const R = C.rel;
    for (let i = 0; i < 3; i++) { let up = 0; for (let j = 1; j < 5; j++) { const k = (i * 5 + j) * 3; up = max(up, bump(C.x + R[k], C.y + R[k + 1], C.z + R[k + 2], j === 4 ? RT : RF)); if (j < 4) up = max(up, bump(C.x + (R[k] + R[k + 3]) / 2, C.y + (R[k + 1] + R[k + 4]) / 2, C.z + (R[k + 2] + R[k + 5]) / 2, RF)); } C.press[i] = up; }
    bump(C.x, C.y, C.z, BR + BL);
  }
  // 줄: 수레에서 집게까지. 팽팽하면 집게를 붙들고, 집게가 무엇에 얹히면 느슨해진다
  function rope() { const dx = C.x - C.cx, dy = C.y - TOP, dz = C.z - C.cz, d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-6; if (d > C.L) { const k = C.L / d; C.x = C.cx + dx * k; C.y = TOP + dy * k; C.z = C.cz + dz * k; C.slack = 0; } else C.slack = C.L - d; }

  function sub() {
    const h = H;
    // 수레와 줄 감개 (감개는 천천히 빨라진다: 줄이 먼저 풀려 버리지 않게)
    C.cx += C.cvx * h; C.cz += C.cvz * h; C.wind += clamp(C.wt - C.wind, -9 * h, 9 * h); if (TOPEASE && C.wind < 0) C.wind = max(C.wind, -sqrt(2 * TOPEASE * max(0, C.L - LMIN)) - .12); /* 다 감기 직전에는 천천히: 갑자기 멈추면 집게가 위로 튀어 줄이 늘어진다 */ C.L = clamp(C.L + C.wind * h, LMIN, LMAX);
    // 손가락 힘: 세게 눌리면 물러나고, 펼 때는 그냥 펴고, 오므릴 때는 닿아서 막히면 멈춘다
    let tch = 0; const soft = C.mode === 'down', give = soft || C.mode === 'grip', full = C.bell > EB, ws = C.mode === 'release' ? 2.2 : 4, omin = min(C.o[0], C.o[1], C.o[2]); for (let i = 0; i < 3; i++) { const w = C.want - C.o[i], ld = max(C.load[i], C.press[i] * 2.5); if (give && ld > E2 || soft && ld > 0) { C.o[i] = min(OPEN, C.o[i] + WC * h * (soft ? SPLAY : .5)); if (soft) tch = 1; } else if (w > 0) C.o[i] += min(w, ws * h); else if (w < 0 && ld < E1 && (!full || ld <= 0 && C.o[i] > omin + LAG)) C.o[i] -= min(-w, WC * h * (soft ? .4 : 1)); C.load[i] = 0; } C.on += ((C.bell > 0 ? 1 : 0) - C.on) * min(1, 30 * h); C.bell = 0; C.touch += (tch - C.touch) * min(1, 30 * h);
    // 집게 몸통
    C.px = C.x; C.py = C.y; C.pz = C.z; C.vy -= G * h; const free = REL && (C.mode === 'move' || C.mode === 'open'), kd = 1 - (C.mode === 'carry' || C.mode === 'lower' ? 1.3 : C.mode === 'move' || C.mode === 'open' ? SWAY : 2.2) * h, rx = free ? C.cvx : 0, rz = free ? C.cvz : 0; C.vx = rx + (C.vx - rx) * kd; C.vz = rz + (C.vz - rz) * kd; C.x += C.vx * h; C.y += C.vy * h; C.z += C.vz * h; rope(); shape();
    // 인형
    for (const p of P) { const d = p.d; if (d.out || d.zz) continue; p.px = p.x; p.py = p.y; p.pz = p.z; p.vy -= G * h; p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; }
    for (const d of D) if (!d.out && !d.zz) link(d, .9);
    pairs(); for (const p of P) if (!p.d.out) touch(p); tips(); rope();
    /* 집게는 무겁고 손가락 힘은 약하다: 닿은 것에 밀려도 줄이 감기는 빠르기보다 조금 더 빨리 솟지는 않는다. 못 솟은 만큼은 손가락이 눌려서 멈추거나 물러난다 */
    if (C.slack > 0) { const up = (max(0, -C.wind) + LIFT) * h; if (C.y - C.py > up) C.y = C.py + up; }
    for (const p of P) if (!p.d.out && !p.d.zz) world(p); for (const d of D) if (!d.out && !d.zz) link(d, .9);
    // 속도는 움직인 만큼에서 나온다. 거의 멈춘 것은 더 빨리 가라앉힌다 (더미가 끝없이 꿈틀대지 않게)
    const ih = 1 / h; for (const p of P) { if (p.d.out || p.d.zz) continue; const vx = (p.x - p.px) * ih, vy = (p.y - p.py) * ih, vz = (p.z - p.pz) * ih, v2 = vx * vx + vy * vy + vz * vz, k = v2 > 144 ? 12 / sqrt(v2) : v2 < .03 ? 1 - 14 * h : 1 - .5 * h; p.vx = vx * k; p.vy = vy * k; p.vz = vz * k; }
    C.vx = (C.x - C.px) * ih; C.vy = (C.y - C.py) * ih; C.vz = (C.z - C.pz) * ih;
    /* 내려가는 동안은 수레 바로 밑으로 곧게: 손가락이 인형 어깨에 걸려도 집게가 옆으로 미끄러져 빗나가지 않는다 (손가락이 벌어지며 비켜 간다) */
    if (LINE && C.mode === 'down' && C.on < .5) { const ox = C.cx - C.x, oz = C.cz - C.z, l = hypot(ox, oz); if (l > .004) { const v = min(LINE, l * 10), k = min(1, 18 * h); C.vx += (ox / l * v - C.vx) * k; C.vz += (oz / l * v - C.vz) * k; } }
    /* 종은 안쪽이 오목해서, 겨냥한 공에 닿으면 그 공 한가운데로 미끄러져 자리 잡는다 (비뚜로 얹힌 채 집으면 들고 가다 빠진다) */
    if (CEN && C.aim && !C.aim.d.out && (C.mode === 'grip' || C.mode === 'down' && C.on > .5)) { const q = C.aim, dx = q.x - C.x, dy = q.y - C.y, dz = q.z - C.z, al = dx * C.ux + dy * C.uy + dz * C.uz, ox = dx - al * C.ux, oz = dz - al * C.uz, l = hypot(ox, oz), can = l < CENR && al < 0 && al > -(q.r + .5 * K); C.off = can ? l : 0; if (can && l > .004) { const v = min(CEN, l * 9), k = min(1, 25 * h); C.vx += (ox / l * v - C.vx) * k; C.vz += (oz / l * v - C.vz) * k; } }
    // 집게가 기운 쪽: 줄이 팽팽하면 줄을 따라, 느슨하면 천천히 바로 선다
    let tx = 0, ty = 1, tz = 0; if (C.slack < .02) { const dx = C.cx - C.x, dy = TOP - C.y, dz = C.cz - C.z, d = hypot(dx, dy, dz) || 1; tx = dx / d; ty = dy / d; tz = dz / d; } const k = min(1, (C.slack < .02 ? 30 : 6) * h); C.ux += (tx - C.ux) * k; C.uy += (ty - C.uy) * k; C.uz += (tz - C.uz) * k; const l = hypot(C.ux, C.uy, C.uz); C.ux /= l; C.uy /= l; C.uz /= l;
  }

  /* ---------- 집게를 부리는 차례 ---------- */
  // 집게 바로 아래에 무엇이 있는지: 가장 높은 곳의 높이와, 집을 만한 공(머리나 몸 가운데 위가 트인 것)까지의 거리
  function under(x = C.cx, z = C.cz) {
    let top = x < CX && z > CZ ? -1 : 0, best = null, bd = 9; for (const p of P) { if (p.d.out || p.d.held) continue; const e = hypot(p.x - x, p.z - z); if (e < p.r) { const y = p.y + sqrt(p.r * p.r - e * e); if (y > top) top = y; } }
    for (const p of P) { if (p.d.out || p === p.d.p[2]) continue; const e = hypot(p.x - x, p.z - z); if (e >= bd || e > .7) continue; if (free(p)) { bd = e; best = p; } }
    return { top, best, e: bd };
  }
  // 위가 트였는지: 다른 공(제 머리나 몸도)이 위에서 덮고 있지 않고, 손가락이 내려갈 둘레에 더 높이 솟은 것이 없다
  function free(p) { for (const q of P) { if (q === p || q.d.out || q === q.d.p[2]) continue; const l = hypot(q.x - p.x, q.z - p.z), up = q.y - p.y; if (up > .1 && l < (p.r + q.r) * .8) return false; if (up > .3 * S && l < p.c + q.c + 2 * RT + .2 * K) return false; } return true; }
  const caught = () => D.filter(d => !d.out && d.grip);
  // 집게가 (x, z)에서 내려가면: 종이 어느 공에 얹히는지, 손가락 셋이 빈틈으로 가장 깊이 들어가려면 집게를 얼마나 돌려야 하는지 미리 센다.
  // 진짜 집게도 줄에 매달려 있어서 인형에 닿으면 빙글 돈다. 여기서는 내려가기 전에 가장 좋은 쪽으로 미리 돌려서, 같은 자리를 겨냥하면 늘 같은 결과가 나오게 한다
  const PL = { p: null, e: 9, y: 0, yaw: 0, cost: 0, block: 0 }, abs = Math.abs;
  function tipLand(x, z) { if (abs(x) > X - RT || abs(z) > Z - RT) return 9; let y = x < CX && z > CZ ? -1 : RT; if (abs(x - CX) < RT + .03 && z > CZ - RT || abs(z - CZ) < RT + .03 && x < CX + RT) y = max(y, WALL + RT); for (const q of P) { if (q.d.out) continue; const dx = q.x - x, dz = q.z - z, m = q.c + RT, d2 = dx * dx + dz * dz; if (d2 < m * m) { const h = q.y + sqrt(m * m - d2); if (h > y) y = h; } } return y; }
  const TD = -tipAt(READY)[1], FR = FING.map(q => (q[0] * cos(READY) - q[1] * sin(READY)) * K), FD = FING.map(q => -(q[0] * sin(READY) + q[1] * cos(READY)) * K), FRM = Math.max(...FR);      // 내려갈 때 손가락 마디: 경첩에서 바깥으로, 아래로
  const depthAt = r => { for (let j = 0; j < 4; j++) if ((FR[j] - r) * (FR[j + 1] - r) <= 0 && FR[j] !== FR[j + 1]) return FD[j] + (FD[j + 1] - FD[j]) * (r - FR[j]) / (FR[j + 1] - FR[j]); return 0; };
  // 손가락 자루가 구멍 둘레 유리 위를 넘어가면 유리에 걸쳐서 멈춘다: 그때의 손끝 높이 (안 넘어가면 -9)
  function shaft(x, z, a) { const sx = sin(a), sz = cos(a); let t = 9; if (sx * (CX - x) > 0) { const r = (CX - x) / sx; if (z + r * sz > CZ - RF) t = r; } if (sz * (CZ - z) > 0) { const r = (CZ - z) / sz; if (x + r * sx < CX + RF) t = min(t, r); } t -= BR + RF + .03; return t < -RF || t > FRM ? -9 : WALL + RF + depthAt(max(0, t)) - TD; }
  function plan(x = C.cx, z = C.cz) {
    let hb = x < CX && z > CZ ? -1 : BL, b = null, be = 9; for (const p of P) { if (p.d.out) continue; const l = hypot(p.x - x, p.z - z); let y = -9; if (l < BR) y = p.y - BA + (p.b + l * CA) / SA; else { const g = l - BR, m = p.b + BL; if (g < m) y = p.y + sqrt(m * m - g * g); } if (y > hb) { hb = y; b = p; be = l; } }
    const wd = x < CX && z > CZ ? 0 : min(hypot(x - CX, max(0, CZ - z)), hypot(z - CZ, max(0, x - CX))); if (wd < BR + BL + .03) { const y = WALL + sqrt(max(0, (BR + BL) ** 2 - wd * wd)); if (y > hb - .06) { hb = max(hb, y); b = null; be = 9; } }      /* 종이 구멍 둘레 유리 위에 얹힌다 */
    const want = b ? b.y - b.c * .75 : 0; let best = 1e9, by = 0, bb = 0, base = C.yawT - floor(C.yawT / TURN + .5) * TURN;      /* 손끝이 내려가야 할 높이: 얹힌 공의 가운데보다 아래 */
    for (let j = 0; j < YN; j++) { const yaw = j * TURN / YN; let cost = 0, blk = 0; for (let i = 0; i < 3; i++) { const a = AZ[i] + yaw, h = max(tipLand(x + RR * sin(a), z + RR * cos(a)), shaft(x, z, a)) - want; if (h > 0) { cost += h * h; blk++; } } let turnBy = abs(yaw - base); turnBy = min(turnBy, TURN - turnBy); cost += turnBy * .002; if (cost < best) { best = cost; by = yaw; bb = blk; } }
    PL.p = b; PL.e = be; PL.y = hb; PL.yaw = by; PL.cost = best; PL.block = bb; return PL;
  }
  function turn(yaw) { let d = yaw - C.yawT; d -= floor(d / TURN + .5) * TURN; C.yawT += d; }
  // 겨냥할 수 있는 자리: 상자 안쪽이고, 종이 구멍 둘레 유리에 얹히지 않는 곳
  const AM = BR + BL + .04;
  const AT = [0, 0];
  function spot(x, z, snap = 0) { if (snap) { const u = under(x, z); if (u.best && u.e < snap) { x = u.best.x; z = u.best.z; } } x = clamp(x, -LX, LX); z = clamp(z, -LZ, LZ); if (x < CX + AM && z > CZ - AM) { if (CX + AM - x < z - CZ + AM) x = CX + AM; else z = CZ - AM; } AT[0] = x; AT[1] = z; return AT; }
  function aimAt(x, z) { spot(x, z); C.tx = AT[0]; C.tz = AT[1]; }
  // 이 자리에서 내리면 어떻게 될지 미리 알려 준다: 2 = 딱 맞는 자리, 1 = 아슬아슬, 0 = 안 잡힌다. 운이 아니라 자리로 정해진다 (같은 자리는 늘 같은 결과)
  function rate(x = C.tx, z = C.tz, snap = 0) { spot(x, z, snap); const q = plan(AT[0], AT[1]), b = q.p; if (!b || b === b.d.p[2]) return 0; return q.e < GOOD && !q.block && (!HEAD || b === b.d.p[1]) ? 2 : q.e < NEAR2 && q.block < 3 ? 1 : 0; }
  function press(snap = 0) { if (C.mode !== 'move') return false; if (snap) { spot(C.tx, C.tz, snap); C.tx = AT[0]; C.tz = AT[1]; } go('open'); C.plan = 0; C.rest = 0; C.want = READY; EV.push(['open']); return true; }
  function go(m) { C.mode = m; C.t = 0; C.still = 0; }
  function home() { for (const d of C.held) d.held = 0; C.held = []; C.aim = null; go('move'); C.tx = PARK[0]; C.tz = PARK[1]; EV.push(['end']); }
  function control(dt) {
    C.t += dt; const m = C.mode;
    if (m === 'move') { C.want = REST; C.wt = -3; }
    else if (m === 'open') { C.wt = 0; const here = hypot(C.tx - C.cx, C.tz - C.cz) < .02 && hypot(C.cvx, C.cvz) < .3; if (here && !C.plan) { C.plan = 1; const q = plan(C.cx, C.cz); turn(q.yaw); C.aim = q.p && q.p !== q.p.d.p[2] && q.e < CENR ? q.p : null; } if (C.t > .32 && here && abs(C.yaw - C.yawT) < .02 && (hypot(C.x - C.cx, C.z - C.cz) < .025 && hypot(C.vx, C.vz) < .12 || C.t > STEADY)) go('down'); }
    else if (m === 'down') { C.wt = C.slack > .07 ? 0 : C.touch > .5 ? SLOW : 2.7; const low = C.L >= LMAX - .001, sat = C.slack > .03 && abs(C.vy) < .5; C.still = low || sat && C.on > .5 ? C.still + dt : 0; C.rest = sat ? C.rest + dt : 0; if (C.still > SIT || C.rest > .45 + SIT || C.t > DOWNMAX) { EV.push(['land', low ? 0 : C.on > .5 ? 2 : 1]); go('grip'); C.wt = 0; C.wind = 0; C.shut = 0; C.off = 9; } }
    else if (m === 'grip') { C.wt = 0; if (!C.shut) { if (C.t > HOLD || !C.aim || C.off < .035) { C.shut = 1; C.t = 0; C.want = SHUT; } } else if (C.t > .7) { go('up'); EV.push(['lift', caught().length]); } }
    else if (m === 'up') { C.wt = -2.2; if (C.L <= LMIN + .001 && C.t > .3) { const L = caught(); if (L.length) { C.held = L; for (const d of L) d.held = d.mine = 1; go('carry'); C.tx = DROP[0]; C.tz = DROP[1]; EV.push(['got', L]); } else { EV.push(['miss']); home(); } } }
    else if (m === 'carry') { lost(); if (C.mode === 'carry' && hypot(C.tx - C.cx, C.tz - C.cz) < .02 && C.t > .3 && hypot(C.cvx, C.cvz) < .05 && ((C.still += dt) > 1.1 || hypot(C.vx, C.vz) < .3 && hypot(C.x - C.cx, C.z - C.cz) < .12)) go('lower'); }
    else if (m === 'lower') { C.wt = 2.6; lost(); if (C.mode === 'lower' && (C.L >= LMIN + DEEP || C.slack > .04)) { go('release'); C.wt = 0; C.want = READY; EV.push(['release']); } }
    else if (m === 'release') { C.wt = C.t > .35 ? -3 : 0; if (C.t > .6 && C.held.every(d => d.out || d.air > .45 && (d.zz || d.p[0].y < WALL)) || C.t > 2.4) home(); }
    // 수레: 가려는 곳으로 부드럽게 (갑자기 서면 집게가 크게 흔들린다). 인형을 들고 갈 때는 더 살살
    const slow = m === 'carry', dx = C.tx - C.cx, dz = C.tz - C.cz, l = hypot(dx, dz), v = min(slow ? CARV : TV, l * (slow ? 3.2 : 7)), ax = (l > 1e-6 ? dx / l * v : 0) - C.cvx, az = (l > 1e-6 ? dz / l * v : 0) - C.cvz, al = hypot(ax, az), am = (slow ? CARA : TA) * dt; C.cvx += al > am ? ax / al * am : ax; C.cvz += al > am ? az / al * am : az;
    // 떨어뜨리는 구멍으로 빠진 인형
    for (const d of D) if (!d.out && d.p[0].y < -.55 && d.p[1].y < -.2) { d.out = 1; EV.push(['won', d, !!d.mine]); }
    // 집게가 들고 온 인형은 구멍 위에서 구멍 안쪽으로 모인다 (구멍 둘레에 비스듬한 턱이 있는 셈). 손가락에 밀려 옆으로 튀는 것도 잡아 준다
    for (const d of D) if (d.mine && !d.out && (!d.grip || m === 'release')) for (const p of d.p) { if (p.y < WALL - .05 || p.y > WALL + 2.2) continue; const ex = p.x - min(p.x, CX - p.r), ez = max(p.z, CZ + p.r) - p.z; if (ex > p.r + FUN || ez > p.r + FUN) continue; if (ex > 0) { p.vx -= min(FK * ex, FA) * dt; if (p.vx > 0) p.vx *= 1 - min(1, 9 * dt); wake(d); } if (ez > 0) { p.vz += min(FK * ez, FA) * dt; if (p.vz < 0) p.vz *= 1 - min(1, 9 * dt); wake(d); } }
    // 구멍은 아무것도 붙잡아 두지 않는다: 가운데가 구멍 위에 있고 둘레 유리 높이까지 내려온 공은 아래로 끌려 들어간다 (걸쳐서 입구를 막는 일이 없게)
    for (const d of D) if (!d.out && !d.fresh) for (const p of d.p) if (p.x < CX - .05 && p.z > CZ + .05 && p.y < WALL + p.r + .1) { p.vy -= PULL * dt; if (d.zz) wake(d); }
    // 가만히 있는 인형은 재운다 (꿈틀대지 않고, 셈도 줄어든다)
    for (const d of D) { if (d.out) continue; d.sq *= Math.exp(-dt * 14); d.air = d.grip ? 0 : d.air + dt; if (d.fresh) d.fresh = max(0, d.fresh - dt); if (d.zz) continue; let v = 0; for (const p of d.p) v = max(v, p.vx * p.vx + p.vy * p.vy + p.vz * p.vz); d.calm = v < SLEEP2 && !d.grip ? d.calm + dt : 0; if (d.calm > .35) { d.zz = 1; d.fresh = 0; d.mine = 0; for (const p of d.p) { p.vx = p.vy = p.vz = 0; p.px = p.x; p.py = p.y; p.pz = p.z; } } }
    if (Q.length && (C.qt -= dt) <= 0) spawn();
  }
  // 들고 가다가 놓친 인형: 집게에서 떨어진 지 조금 지났으면 놓친 것으로 친다
  function lost() { for (let i = C.held.length - 1; i >= 0; i--) { const d = C.held[i]; if (d.out) C.held.splice(i, 1); else if (d.air > .25) { C.held.splice(i, 1); d.held = 0; EV.push(['slip', d]); } } if (!C.held.length) { EV.push(['lost']); home(); C.tx = C.cx; C.tz = C.cz; } }

  // 한 장면만큼 나아간다. 셈의 잘게 나눈 간격은 언제나 같아서(1/480초) 빠른 휴대폰이든 느린 휴대폰이든 손맛이 같다
  function step(dt) { C.acc += min(dt, .05); const n = min(24, floor(C.acc / H)); if (n < 1) return 0; C.acc -= n * H; for (let s = 0; s < n; s++) { if (!C.tick) for (const d of D) { d.grip = 0; d.fing = 0; } sub(); if (++C.tick >= BEAT) { C.tick = 0; control(BEAT * H); } } return n; }
  // 그릴 때 쓰는 인형의 자세: 발바닥 가운데 자리, 세 축 (옆·위·앞), 위로 늘어난 정도
  function pose(d, m) {
    const [a, b, f] = d.p; let ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z; const ul = hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul; let fx = f.x - a.x, fy = f.y - a.y, fz = f.z - a.z; const fu = fx * ux + fy * uy + fz * uz; fx -= ux * fu; fy -= uy * fu; fz -= uz * fu; const fl = hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    const sx = uy * fz - uz * fy, sy = uz * fx - ux * fz, sz = ux * fy - uy * fx, st = ul / LEN[0], k = DOLL[0][1] * S; m.x = a.x - ux * k * st; m.y = a.y - uy * k * st; m.z = a.z - uz * k * st; m.sx = sx; m.sy = sy; m.sz = sz; m.ux = ux; m.uy = uy; m.uz = uz; m.fx = fx; m.fy = fy; m.fz = fz; m.st = st; return m;
  }
  shape(); C.old.set(C.rel);
  return { X, Z, CX, CZ, HOLE, WALL, S, K, TOP, HOME, LMIN, LMAX, LX, LZ, RF, RT, RR, BR, BL, BA, FL, REACH, AZ, LEN, H, P, D, C, EV, Q, DROP, PARK, PL, AT, add, remove, pour, step, press, under, free, plan, rate, spot, pose, caught, wake, aim(x, z) { if (C.mode === 'move') aimAt(x, z); } };
}
