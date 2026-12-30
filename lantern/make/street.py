# 등불 축제 거리: 한옥 가게, 기와, 등불 줄, 꽃나무, 큰 문, 연못 나루 → street.json/bin (빛은 bake.py 가 굽는다)
import numpy as np
from mk import nz, sm, gs, hexc, quads, prof, curve
rng = np.random.default_rng(21); pi = np.pi
# 결 번호: 0 붓결 1 나무 2 돌 3 창호 4 기와 5 천 6 회벽 7 잎 | 20 = 그림판(간판, 깃발, 무늬)
BRUSH, WOOD, STONE, PAPER, TILE, CLOTH, WALL, LEAF, ART = 0, 1, 2, 3, 4, 5, 6, 7, 20
M = []; LAMPS = []   # 조각, 등불 [(x, y, z), 색, 세기]
def add(V, F, uv, col, layer=0, glow=0., sway=None, two=False, tag=''):
    V = np.asarray(V, float).reshape(-1, 3); n = len(V); c = np.asarray(col, float); c = np.tile(c, (n, 1)) if c.ndim == 1 else c.reshape(-1, 3); g = np.broadcast_to(np.asarray(glow, float), n).copy(); s = np.zeros(n) if sway is None else np.broadcast_to(np.asarray(sway, float), n).copy()
    M.append(dict(V=V, F=np.asarray(F, int), uv=np.asarray(uv, float).reshape(-1, 2), col=c, layer=np.full(n, layer), glow=g, sway=s, two=two, tag=tag)); return M[-1]
class Fr:  # 가게마다의 자리: u 옆, y 위, d 거리 쪽으로
    def __init__(s, o, ux, dx): s.o, s.u, s.d = np.asarray(o, float), np.asarray(ux, float), np.asarray(dx, float); s.flip = np.dot(np.cross(s.u, [0, 1, 0]), s.d) < 0
    def __call__(s, p): p = np.asarray(p, float); return s.o + p[..., :1] * s.u + p[..., 1:2] * np.array([0, 1., 0]) + p[..., 2:3] * s.d
W0 = Fr((0, 0, 0), (1, 0, 0), (0, 0, 1))
def rot(a, ax): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]] if ax == 0 else [[c, 0, s], [0, 1, 0], [-s, 0, c]] if ax == 1 else [[c, -s, 0], [s, c, 0], [0, 0, 1]])
def box(f, c, s, col, layer=0, R=None, seg=.45, uvs=1., glow=0., skip='', bev=.012, var=.06, art=None, artf='z+'):
    c, s = np.asarray(c, float), np.asarray(s, float) / 2; k = 1 + var * (rng.random() - .5) * 2; bv = min(bev, s.min() * .4)
    for ax in range(3):
        for sg in (1, -1):
            nm = 'xyz'[ax] + ('+' if sg > 0 else '-')
            if nm in skip: continue
            a, b = (ax + 1) % 3, (ax + 2) % 3; na, nb = max(1, int(np.ceil(s[a] * 2 / seg))), max(1, int(np.ceil(s[b] * 2 / seg))); ga = np.r_[-s[a], np.linspace(-s[a] + bv, s[a] - bv, na + 1), s[a]]; gb = np.r_[-s[b], np.linspace(-s[b] + bv, s[b] - bv, nb + 1), s[b]]; A, B = np.meshgrid(ga, gb, indexing='ij'); P = np.zeros(A.shape + (3,)); P[..., a] = A; P[..., b] = B; P[..., ax] = sg * s[ax]
            e = (np.abs(A) >= s[a] - 1e-9) | (np.abs(B) >= s[b] - 1e-9); P[e] *= 1 - 0; P[..., ax] = np.where(e, sg * (s[ax] - bv), P[..., ax]); q = P if R is None else P @ R.T
            uv = np.stack([A, B] if a != 1 else [B, A], -1) * uvs + rng.random(2) * 3; lay = layer; cc = np.asarray(col, float) * k
            if art is not None and nm == artf: lay = ART; uu, vv = (A, B) if a != 1 else (B, A); lu, lv = np.abs(uu).max(), np.abs(vv).max(); uu = uu * (1 if (nm in ('z+', 'x-', 'y+')) else -1); uv = np.stack([art[0] + (uu / lu + 1) / 2 * (art[2] - art[0]), art[1] + (1 - (vv / lv + 1) / 2) * (art[3] - art[1])], -1); cc = np.ones(3)
            shade = np.where(e, 1.18, 1.)[..., None]; F = quads(*A.shape); V = f(q + c); fn = np.cross(V.reshape(-1, 3)[F[0, 1]] - V.reshape(-1, 3)[F[0, 0]], V.reshape(-1, 3)[F[0, 2]] - V.reshape(-1, 3)[F[0, 0]]); m = A.shape[0] * (A.shape[1] // 2) + A.shape[1] // 2
            nd = np.zeros(3); nd[ax] = sg; nd = nd if R is None else R @ nd; nd = nd[0] * f.u + nd[1] * np.array([0, 1, 0]) + nd[2] * f.d; t = F[len(F) // 2]; Vr = V.reshape(-1, 3); fn = np.cross(Vr[t[1]] - Vr[t[0]], Vr[t[2]] - Vr[t[0]]); F = F if fn @ nd > 0 else F[:, ::-1]
            add(V, F, uv, np.tile(cc, A.shape + (1,)) * shade, lay, glow)
def rev(f, c, rs, ys, col, layer=0, n=12, R=None, glow=0., uvs=(3, 1), sway=None, cap=True, sq=1.):
    a = np.linspace(0, 2 * pi, n + 1); rs, ys = np.asarray(rs, float), np.asarray(ys, float); P = np.stack([np.outer(rs, np.sin(a)), np.repeat(ys[:, None], n + 1, 1), np.outer(rs, np.cos(a)) * sq], -1); q = P if R is None else P @ np.asarray(R).T; V = f(q + np.asarray(c)); F = quads(len(rs), n + 1); Vr = V.reshape(-1, 3)
    cen = f((np.stack([0 * ys, ys, 0 * ys], -1) @ (np.eye(3) if R is None else np.asarray(R).T)) + np.asarray(c)); ce = np.repeat(cen, n + 1, 0); fn = np.cross(Vr[F[:, 1]] - Vr[F[:, 0]], Vr[F[:, 2]] - Vr[F[:, 0]])
    if np.sum(fn * (Vr[F].mean(1) - ce[F].mean(1))) < 0: F = F[:, ::-1]
    U, W = np.meshgrid(np.linspace(0, uvs[0], n + 1), (ys - ys.min()) / max(1e-6, np.ptp(ys)) * uvs[1]); cc = np.asarray(col, float); cc = cc if cc.ndim == 1 else np.repeat(cc[:, None], n + 1, 1); g = glow if np.ndim(glow) == 0 else np.repeat(np.asarray(glow)[:, None], n + 1, 1).ravel(); return add(V, F, np.stack([U, W], -1), cc, layer, g, sway)
def ball(f, c, r, col, layer=0, n=9, sq=(1, 1, 1), glow=0., sway=None):
    t = np.linspace(0, pi, max(5, n * 2 // 3)); return rev(f, c, np.sin(t) * r * sq[0], -np.cos(t) * r * sq[1], col, layer, n, None, glow, sway=sway, sq=sq[2] / sq[0])
def card(f, P4, col, layer, uv=(0, 0, 1, 1), glow=0., sway=None, nu=2, nv=2, two=True, bend=None):
    P4 = np.asarray(P4, float); u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1)); P = (P4[0] * ((1 - u) * (1 - v))[..., None] + P4[1] * (u * (1 - v))[..., None] + P4[2] * (u * v)[..., None] + P4[3] * ((1 - u) * v)[..., None]); P = P if bend is None else P + bend(u, v)
    sw = None if sway is None else (sway(u, v) if callable(sway) else np.full(u.shape, sway)).ravel(); add(f(P), quads(nv + 1, nu + 1), np.stack([uv[0] + u * (uv[2] - uv[0]), uv[1] + v * (uv[3] - uv[1])], -1), col, layer, glow, sw, two)
def rope(p0, p1, sag, r=.008, n=12, col='3a2a30'):
    t = np.linspace(0, 1, n); C = np.outer(1 - t, p0) + np.outer(t, p1); C[:, 1] -= sag * 4 * t * (1 - t); a = np.linspace(0, 2 * pi, 5); T = nz(np.gradient(C, axis=0)); N = nz(np.cross(T, [0, 1, 0])); B = np.cross(T, N); P = C[:, None] + (N[:, None] * np.cos(a)[None, :, None] + B[:, None] * np.sin(a)[None, :, None]) * r; add(P, quads(n, 5), np.zeros((n * 5, 2)), hexc(col), 0, 0, np.repeat(4 * t * (1 - t) * .25, 5)); return lambda q: np.array([np.interp(q, t, C[:, i]) for i in range(3)])

# ───────── 등불 네 가지
A_ = lambda i, j, w=1, h=1: (i / 8 + .003, j / 8 + .003, (i + w) / 8 - .003, (j + h) / 8 - .003)   # 그림판 8×8 칸
def lamp(p, col, s): LAMPS.append((tuple(float(x) for x in p), tuple(float(x) for x in col), float(s)))
WARM, RED, PINK, TEAL, GOLD, BLUE = (hexc(x) for x in ('ffcf8a', 'ff6a4a', 'ff9fb8', '7fd8d0', 'ffd35e', '7fa6ff'))
def tassel(p, col, l=.16, sw=1.): rev(W0, p - [0, l * .55, 0], [.004, .016, .013, .020], [l * .5, l * .28, l * .1, -l * .5], col, 0, 6, glow=.25, sway=sw)
def round_lantern(p, r, col, motif=None, sw=1., sq=.92, hang=.10):
    p = np.asarray(p, float); c = p - [0, hang + r * sq, 0]; n = 18; t = np.linspace(.32, pi - .32, 13); rib = 1 + .018 * np.cos(t * 26); R = np.sin(t) * r * rib; Y = np.cos(t) * r * sq; a = np.linspace(0, 2 * pi, n + 1); P = np.stack([np.outer(R, np.sin(a)), np.repeat(Y[:, None], n + 1, 1), np.outer(R, np.cos(a))], -1) + c
    g = .95 + .75 * np.exp(-((t - pi * .56) / .62) ** 2); cc = np.asarray(col)[None] * (.80 + .20 * np.sin(t))[:, None]; hot = np.clip(np.exp(-((t - pi * .55) / .5) ** 2), 0, 1)[:, None] * .42; cc = cc * (1 - hot) + np.minimum(1, np.asarray(col) * .5 + np.array([.62, .52, .36])) * hot
    U, V = np.meshgrid(np.linspace(0, 3, n + 1), np.linspace(0, 1, 13)); uv = np.stack([U, V], -1); lay = BRUSH
    if motif is not None: m = A_(motif, 0); fu = np.abs((U % 1) * 2 - 1); uv = np.stack([m[0] + (U % 1) * (m[2] - m[0]), m[1] + V * (m[3] - m[1])], -1); uv[:, -1, 0] = m[2]; lay = ART
    F = quads(13, n + 1); add(P, F[:, ::-1] if np.cross(P[1, 0] - P[0, 0], P[0, 1] - P[0, 0]) @ (P[0, 0] - c) > 0 else F, uv, np.repeat(cc[:, None], n + 1, 1), lay, np.repeat(g[:, None], n + 1, 1).ravel(), sw)
    M[-1]['wrap'] = motif is not None
    for y in (Y[0], Y[-1]): rev(W0, c + [0, y, 0], [.001, R[0] * 1.06, R[0] * 1.06, .001], [.018, .018, -.018, -.018], hexc('3a2230'), 0, 12, sway=sw)
    rev(W0, p - [0, hang / 2, 0], [.004, .004], [hang / 2, -hang / 2], hexc('3a2230'), 0, 4, sway=sw); tassel(c - [0, r * sq * .97, 0], np.asarray(col) * .9 + .05, r * 1.1, sw); lamp(c, np.asarray(col) * .6 + WARM * .4, 1.0 * (r / .2) ** 1.4)
def lotus(p, r, col, sw=1., hang=.10):
    c = np.asarray(p, float) - [0, hang + r * .75, 0]; ball(W0, c, r * .55, np.minimum(1, np.asarray(col) * .6 + .45), 0, 10, glow=1.6, sway=sw)
    for lay, (k, el, l, w) in enumerate([(8, .95, .80, .34), (8, .42, 1.02, .42), (8, -.12, 1.10, .44), (6, -.62, .95, .42)]):
        for j in range(k):
            a = (j + lay * .5) / k * 2 * pi; d = np.array([np.sin(a) * np.cos(el), np.sin(el), np.cos(a) * np.cos(el)]); s = np.array([np.cos(a), 0, -np.sin(a)]); up = np.cross(d, s) * -1; t = np.linspace(0, 1, 5); wv = np.array([.35, .85, 1, .62, .02]) * w * r; C = c + np.outer(t * l * r + r * .25, d) + np.outer((t ** 2) * .30 * r, [0, 1, 0]); P = np.stack([C - s * wv[:, None], C + d * 0 - nz(d - [0, .5, 0]) * .0 + np.cross(s, d) * -.06 * r, C + s * wv[:, None]], 1); cc = np.asarray(col) if lay < 3 else hexc('6fbf8a'); q = np.repeat((np.outer(1 - t * .25, cc) + np.outer(t ** 2 * .45, [1, .86, .9] if lay < 3 else [.2, .3, .1]))[:, None], 3, 1); add(P, quads(5, 3), np.stack(np.meshgrid([0, .5, 1], t), -1), np.clip(q, 0, 1.2), 0, np.repeat((.95 - .35 * t)[:, None], 3, 1).ravel() * (1 if lay < 3 else .45), sw, True)
    rev(W0, np.asarray(p) - [0, hang / 2, 0], [.004, .004], [hang / 2, -hang / 2], hexc('3a2230'), 0, 4, sway=sw); tassel(c - [0, r * .55, 0], GOLD, r * 1.2, sw); lamp(c, np.asarray(col) * .5 + WARM * .5, 1.0 * (r / .2) ** 1.4)
def chorong(p, r=.11, h=.34, sw=1., hang=.08):   # 청사초롱: 위는 붉고 아래는 푸른 비단
    c = np.asarray(p, float) - [0, hang + h / 2, 0]; y = np.array([.5, .47, .30, .08, .05, .04, -.25, -.47, -.5]) * h; w = np.array([.80, 1.0, 1.02, 1.03, 1.03, 1.03, 1.02, 1.0, .8]) * r; cr, cb = hexc('ff5a4e'), hexc('4a7cf0'); cc = np.array([cr * .8, cr, cr, cr * 1.05, cr, cb, cb * 1.1, cb, cb * .8]); rev(W0, c, w, y, cc, CLOTH, 14, glow=np.array([.7, .9, 1.25, 1.4, 1.4, 1.3, 1.25, .9, .7]), uvs=(4, 1), sway=sw)
    for yy in (.5, -.5): rev(W0, c + [0, yy * h, 0], [.001, r * .98, r * .98, .001], [.014, .014, -.014, -.014], hexc('5a2f28'), 0, 14, sway=sw)
    rev(W0, np.asarray(p) - [0, hang / 2, 0], [.004, .004], [hang / 2, -hang / 2], hexc('3a2230'), 0, 4, sway=sw)
    for q in (0, 2.1, 4.2): tassel(c + [np.sin(q) * r * .7, -h * .5, np.cos(q) * r * .7], GOLD, .14, sw)
    lamp(c, hexc('ffb48a'), .8)
def starl(p, r, col, sw=1., hang=.10):   # 별 등
    c = np.asarray(p, float) - [0, hang + r, 0]; a = np.linspace(0, 2 * pi, 11); q = np.where(np.arange(11) % 2 == 0, 1., .5); pts = np.stack([np.sin(a) * q, np.cos(a) * q, 0 * a], -1) * r
    for z in (1, -1): V = np.concatenate([[c + [0, 0, z * r * .34]], c + pts]); F = np.array([[0, i, i + 1] for i in range(1, 11)]); F = F if z < 0 else F[:, ::-1]; add(V, F, np.zeros((12, 2)), np.r_[[np.minimum(1, np.asarray(col) * .6 + .5)], np.tile(col, (11, 1))], 0, np.r_[1.9, np.where(np.arange(11) % 2 == 0, .8, 1.3)], sw, True)
    rev(W0, np.asarray(p) - [0, hang / 2, 0], [.004, .004], [hang / 2, -hang / 2], hexc('3a2230'), 0, 4, sway=sw); tassel(c - [0, r * .45, 0], np.asarray(col), r * 1.1, sw); lamp(c, np.asarray(col) * .6 + WARM * .4, .9 * (r / .2) ** 1.4)
LC = [hexc(x) for x in ('ff8a5c', 'ffe2ac', 'ff9db8', 'ffc861', '8fe0d6', 'b9a2ff', 'ff7468', 'fff0cf')]
def anylamp(p, i, r=.17, sw=1.):
    k = i % 7; col = LC[(i * 5 + i // 7) % len(LC)]
    if k in (0, 2, 5): round_lantern(p, r * (1 + .15 * np.sin(i * 2.3)), col, [None, 0, 1, 2][(i // 2) % 4], sw)
    elif k == 1: lotus(p, r * 1.05, [hexc('ff8fb4'), hexc('ffb0c8'), hexc('ffd0a0')][i % 3], sw)
    elif k == 3: chorong(p, r * .66, r * 2.0, sw)
    elif k == 4: starl(p, r * 1.15, [GOLD, hexc('ffa7c4'), hexc('9fd8ff')][i % 3], sw)
    else: round_lantern(p, r * 1.05, col, None, sw, 1.35)

# ───────── 한옥
WD, WD2, RED_, TEAL_, RT, PLA, STN = hexc('8a5240'), hexc('6d3f36'), hexc('b8503f'), hexc('3f8f86'), hexc('4d4a6b'), hexc('efe0cc'), hexc('9a93a8')
def roof(f, w, ye, yr, de, dr, ov=.35, lift=.28, back=True, tile=.19, col=RT, rows=9):
    """기와지붕: 처마는 양 끝이 들리고, 기왓골이 줄지어 내려온다"""
    for sd in ((1, -1) if back else (1,)):
        hw = w / 2 + ov; n = max(8, int(round(2 * hw / tile))); k = 6; u = np.linspace(-hw, hw, n * k + 1); v = np.linspace(0, 1, rows); Uu, Vv = np.meshgrid(u, v); ph = (np.arange(n * k + 1) % k) / k; prof_ = np.sqrt(np.clip(1 - ((ph - .5) / .30) ** 2, 0, 1)); e = np.abs(Uu / hw) ** 3.2; run = de - dr if sd > 0 else de - dr
        D = dr + sd * run * Vv; Y = yr + (ye - yr) * (Vv * 1.28 - .28 * Vv ** 2.2) + lift * e * (.25 + .75 * Vv) + .060 * prof_[None] + .012 * ((Vv * rows * 1.) % 1 > .5); D = D + sd * .10 * e * Vv; P = np.stack([Uu, Y, D], -1); V = f(P); F = quads(rows, n * k + 1); Vr = V.reshape(-1, 3); fn = np.cross(Vr[F[:, 1]] - Vr[F[:, 0]], Vr[F[:, 2]] - Vr[F[:, 0]]); F = F if fn[:, 1].sum() > 0 else F[:, ::-1]
        cc = np.asarray(col)[None, None] * (.86 + .26 * prof_[None, :, None]) * (1 + .10 * np.sin(np.floor(Uu / tile) * 4.1 + np.floor(Vv * rows) * 2.7)[..., None]); add(V, F, np.stack([Uu * 2, Vv * 4], -1), cc, TILE)
        if sd > 0:
            P2 = P.copy(); P2[..., 1] -= .075; V = f(P2[-3:]); F2 = quads(3, n * k + 1); Vr = V.reshape(-1, 3); fn = np.cross(Vr[F2[:, 1]] - Vr[F2[:, 0]], Vr[F2[:, 2]] - Vr[F2[:, 0]]); F2 = F2 if fn[:, 1].sum() < 0 else F2[:, ::-1]; add(V, F2, np.stack([Uu[-3:] * 2, Vv[-3:] * 2], -1), hexc('7c4a3c'), WOOD); edge = np.stack([P[-1], P2[-1]]); V = f(edge); add(V, quads(2, n * k + 1), np.zeros((2 * (n * k + 1), 2)), np.asarray(col) * .9, 0, two=True)
            for i in range(n):  # 막새: 둥근 기와 끝
                uu = -hw + (i + .5) * 2 * hw / n; y = np.interp(uu, u, P[-1][:, 1]) - .005; rev(f, (uu, y, D[-1, i * k + 3] + .012), [.001, .052, .058, .058], [.012, .012, .004, -.05], [np.asarray(col) * 1.35, np.asarray(col) * 1.35, np.asarray(col) * 1.1, np.asarray(col)], 0, 9, R=rot(pi / 2, 0))
            for i in range(int(w / .32) + 1):  # 서까래
                uu = -w / 2 + i * .32; y = np.interp(uu, u, P[-1][:, 1]); s = (yr - ye) / run; box(f, (uu, y - .13 + .22 * s, de - .26), (.07, .07, .52), WD * 1.05, WOOD, rot(np.arctan(s) * .75, 0), seg=.6, bev=.006); box(f, (uu, y - .135, de - .005), (.072, .072, .02), TEAL_ * 1.2, 0, seg=1, bev=.004)
    ys = lambda q: yr + .05 + lift * .30 * np.abs(q / hw) ** 3.2
    for i in range(int(hw * 2 / .4)):
        a, b = -hw + i * hw * 2 / int(hw * 2 / .4), -hw + (i + 1) * hw * 2 / int(hw * 2 / .4); m = (a + b) / 2; an = np.arctan2(ys(b) - ys(a), b - a); box(f, (m, ys(m) + .03, dr), (b - a + .01, .16, .15), PLA * .92, WALL, rot(an, 2), seg=.5, var=.02); box(f, (m, ys(m) + .14, dr), (b - a + .02, .07, .20), np.asarray(col) * 1.05, TILE, rot(an, 2), seg=.5, var=.02)
    for s in (1, -1): box(f, (s * (hw + .02), ys(hw) + .16, dr), (.12, .34, .22), np.asarray(col) * 1.1, TILE, rot(s * -.18, 2))
def bloom(f, c, r, col, n=26, layer=LEAF):   # 수국 한 송이
    ball(f, c, r * .86, np.asarray(col) * .72, 0, 8)
    for i in range(n): d = nz(rng.normal(size=3) * [1, 1, 1] + [0, .35, 0]); q = np.asarray(c) + d * r * (.86 + .14 * rng.random()); t = nz(np.cross(d, rng.normal(size=3))); b = np.cross(d, t); s = r * .30; k = .85 + .35 * rng.random(); card(f, [q - t * s, q + b * s, q + t * s, q - b * s], np.asarray(col) * k + .04, 0, nu=1, nv=1)
def leafs(f, c, r, n, col, s=.10, sq=(1, 1, 1), sway=.3):
    V, F, C, U = [], [], [], []
    for i in range(n):
        d = nz(rng.normal(size=3)); q = np.asarray(c) + d * np.asarray(sq) * r * (.55 + .45 * rng.random() ** .5); t = nz(np.cross(d + rng.normal(size=3) * .5, [0, 1, .3])); b = nz(np.cross(t, d + rng.normal(size=3) * .6)); z = s * (.7 + .6 * rng.random()); k = (.70 + .5 * rng.random()) * (.80 + .30 * (d[1] * .5 + .5)); j = len(V) * 1; V += [q - t * z, q + b * z * .52, q + t * z, q - b * z * .52]; F += [[j, j + 1, j + 2], [j, j + 2, j + 3]]; C += [np.asarray(col) * k * .92, np.asarray(col) * k * 1.06, np.asarray(col) * k * 1.12, np.asarray(col) * k]; U += [[0, 0], [1, 0], [1, 1], [0, 1]]
    add(f(np.array(V)), np.array(F), np.array(U), np.array(C), 0, 0, sway, True)
def pot(f, c, s, col, fl):
    c = np.asarray(c, float); rev(f, c, np.array([.6, .85, 1.0, 1.08, 1.08, .92]) * .17 * s, np.array([0, .08, .22, .27, .31, .30]) * s, col, STONE, 12, uvs=(4, 1)); leafs(f, c + [0, .42 * s, 0], .22 * s, 46, hexc('4f9a62'), .085 * s)
    for i in range(5): a = i / 5 * 2 * pi + rng.random(); bloom(f, c + np.array([np.sin(a) * .15, .46 + .10 * (i % 2), np.cos(a) * .15]) * s, .105 * s, fl[i % len(fl)], 20)
HY = [hexc(x) for x in ('8fa8ff', 'c59cf5', 'ff9cc8', '9fd0ff', 'f6b6ea')]
def tree(p, h, r, col, n=560):
    p = np.asarray(p, float); C, T, t = curve([p, p + [.12 * h * .3, h * .35, 0], p + [-.05 * h, h * .62, .04 * h]], 9); a = np.linspace(0, 2 * pi, 8); rr = np.interp(t, [0, .1, 1], [.055, .036, .018]) * h; P = C[:, None] + np.stack([np.cos(a), 0 * a, np.sin(a)], -1)[None] * rr[:, None, None]; add(P, quads(9, 8), np.stack(np.meshgrid(np.linspace(0, 2, 8), t * 3), -1), hexc('6b4a4c'), WOOD, two=True)
    for i in range(7): a = i / 7 * 2 * pi; q = p + [np.sin(a) * r * .55 * (i > 0), h * .74 + r * .22 * np.cos(i * 2.2), np.cos(a) * r * .55 * (i > 0)]; ball(W0, q, r * .46, np.asarray(col) * .60, 0, 8, sq=(1, .75, 1)); leafs(W0, q, r * .56, n // 7, col, .115 * (r / 1.6) ** .5 * 1.25, (1, .75, 1), .35)

# ───────── 가게 물건
def goods(f, kind, u0, u1, y, d):
    W = u1 - u0; n = max(3, int(W / .22))
    if kind == '꼬치':
        for i in range(n): 
            u = u0 + (i + .5) * W / n; k = i % 3; c = [hexc('ff4d5e'), hexc('ffb13d'), hexc('ff86ae')][k]; rev(f, (u, y + .16, d), [.005, .005], [-.16, .18], hexc('e8cfa0'), 0, 4)
            for j in range(4): ball(f, (u, y + .13 + j * .060, d), .033, c * (1 - .04 * j), 0, 8, glow=.10); ball(f, (u + .010, y + .145 + j * .060, d + .024), .007, np.array([1, 1, 1.]), 0, 5, glow=.5)
    elif kind == '솜사탕':
        for i in range(max(3, int(W / .34))):
            m = max(3, int(W / .34)); u = u0 + (i + .5) * W / m; c = [hexc('ffc1dc'), hexc('bfe0ff'), hexc('ffeab0'), hexc('d9c6ff')][i % 4]; rev(f, (u, y + .12, d), [.010, .024], [-.14, .10], hexc('fff4e6'), 0, 6)
            for j in range(6): a = j * 1.05; ball(f, (u + np.sin(a) * .055, y + .30 + .05 * np.cos(j * 2.1), d + np.cos(a) * .055), .082, c * (.94 + .02 * j), 0, 8, glow=.12)
    elif kind == '떡':
        for i in range(n):
            for j in range(2): u = u0 + (i + .5) * W / n; box(f, (u, y + .015, d - .12 + j * .26), (W / n * .86, .02, .22), hexc('7a4b3a'), WOOD, seg=1); [ball(f, (u + (q - 1) * .062, y + .055, d - .12 + j * .26), .034, [hexc('ffd1dc'), hexc('fffbf0'), hexc('bfe3a8'), hexc('ffd98a')][(i + j + q) % 4], 0, 7, sq=(1, .75, 1.1)) for q in range(3)]
    elif kind == '바람개비':
        for i in range(n):
            u = u0 + (i + .5) * W / n; h = .30 + .12 * (i % 2); rev(f, (u, y + h / 2, d), [.007, .007], [-h / 2, h / 2], hexc('f3e3c4'), 0, 5)
            for q in range(4): a = q * pi / 2 + i * .4; e1 = np.array([np.cos(a), np.sin(a), 0]); e2 = np.array([-np.sin(a), np.cos(a), 0]); o = np.array([u, y + h, d + .03]); s = .115; c = LC[(i + q) % 8]; card(f, [o, o + e1 * s, o + e1 * s + e2 * s * .8 + [0, 0, .03], o + e2 * s * .25 + [0, 0, .02]], c, 0, nu=1, nv=1, glow=.08)
            ball(f, (u, y + h, d + .045), .015, GOLD, 0, 6)
    elif kind == '가면' or kind == '부채':
        m = max(3, int(W / .34)); r0 = 1 if kind == '가면' else 2
        for i in range(m): u = u0 + (i + .5) * W / m; s = .13; yy = y + .19 + .03 * (i % 2); a = A_(i % 6, r0); card(f, [(u - s, yy + s, d), (u + s, yy + s, d), (u + s, yy - s, d), (u - s, yy - s, d)], np.ones(3), ART, a, nu=3, nv=3, glow=.10, bend=lambda U, V: np.stack([0 * U, 0 * U, .05 * (1 - (U * 2 - 1) ** 2)], -1)); rev(f, (u, y + .05, d - .02), [.006, .006], [-.05, .06], hexc('e8cfa0'), 0, 4)
    elif kind == '꽃':
        for i in range(max(3, int(W / .36))): m = max(3, int(W / .36)); pot(f, (u0 + (i + .5) * W / m, y, d), .62, [hexc('e9b08a'), hexc('8fc0c8'), hexc('f3dcc0')][i % 3], [HY[i % 5], HY[(i + 2) % 5]])
    elif kind == '차':
        for i in range(n): u = u0 + (i + .5) * W / n; c = [hexc('e98a7a'), hexc('7fc4bd'), hexc('f4d79a'), hexc('a7a0e0')][i % 4]; rev(f, (u, y, d - .08), [.045, .062, .066, .050, .036, .036, .001], [0, .03, .10, .15, .16, .185, .20], c, 0, 10); rev(f, (u + .02, y, d + .13), [.020, .033, .036, .030], [0, .015, .05, .046], hexc('fff6ea'), 0, 9)
NAMES = ['꼬치', '솜사탕', '떡', '바람개비', '가면', '부채', '꽃', '차']
def awning(f, w, y0, d0, y1, d1, c0, c1, ns=11):
    u = np.linspace(-w / 2, w / 2, ns * 2 + 1); v = np.linspace(0, 1, 5); U, V = np.meshgrid(u, v); sag = -.05 * np.sin(V * pi); st = (np.arange(ns * 2 + 1) // 2) % 2
    for i in range(ns): 
        a, b = -w / 2 + i * w / ns, -w / 2 + (i + 1) * w / ns; c = c0 if i % 2 == 0 else c1; P = lambda U, V: np.stack([a + (b - a) * U, y0 + (y1 - y0) * V - .05 * np.sin(V * pi) + .02 * np.sin(U * pi), d0 + (d1 - d0) * V], -1); g = np.stack(np.meshgrid(np.linspace(0, 1, 3), v), -1); add(f(P(g[..., 0], g[..., 1])), quads(5, 3), g * [1, 2], c, CLOTH, .06, None, True)
        t = np.linspace(0, 1, 7); drop = .15 * np.sqrt(np.clip(1 - (t * 2 - 1) ** 2, 0, 1)) + .03; add(f(np.stack([np.stack([a + (b - a) * t, y1 + .02 * np.sin(t * pi), d1 + 0 * t], -1), np.stack([a + (b - a) * t, y1 - drop, d1 + .02 + 0 * t], -1)])), quads(2, 7), np.zeros((14, 2)), np.asarray(c) * .96, CLOTH, .08, np.r_[np.zeros(7), np.full(7, .15)], True)
def banner(f, u, y, d, w, h, k, sw=.5): a = A_(k % 8, 3, 1, 2); card(f, [(u - w / 2, y, d), (u + w / 2, y, d), (u + w / 2, y - h, d), (u - w / 2, y - h, d)], np.ones(3), ART, a, .10, lambda U, V: V ** 1.5 * sw, 3, 8, bend=lambda U, V: np.stack([0 * U, 0 * U, .03 * np.sin(V * 5 + U * 2) * V], -1)); box(f, (u, y + .012, d), (w + .08, .03, .03), WD2, WOOD, seg=1)
def shop(side, zc, w, i, kind):
    f = Fr((side * 3.75, 0, zc), (0, 0, -side), (-side, 0, 0)); hw = w / 2; tl = .10 * (i % 3); H = 2.55 + tl; body = [RED_, WD, hexc('a4603f'), hexc('7f5a86')][i % 4]
    box(f, (0, .14, -1.45), (w + .1, .28, 3.5), STN, STONE, uvs=.8, seg=.5, skip='y-z-'); box(f, (0, .07, .46), (w * .5, .14, .40), STN * 1.08, STONE, uvs=.8, skip='y-z-')
    for u in (-hw + .1, -hw * .33, hw * .33, hw - .1): box(f, (u, (H + .28) / 2, 0), (.17, H - .28, .17), body * .92, WOOD, seg=.5, uvs=1.5); box(f, (u, H - .30, .0), (.19, .10, .19), TEAL_, 0, seg=1); box(f, (u, .33, 0), (.23, .12, .23), STN * .9, STONE, seg=1)
    box(f, (0, H - .10, .02), (w, .22, .16), np.ones(3), WOOD, art=A_(0, 5, 4, .5) if i % 2 else A_(4, 5, 4, .5), seg=.5); box(f, (0, 1.4, -1.35), (w - .1, 2.4, .08), PLA * [1, .93, .84], WALL, seg=.5, skip='z-x+x-', glow=.05)
    for s in (1, -1): box(f, (s * (hw - .04), 1.4, -.75), (.07, 2.4, 1.3), body * .8, WOOD, seg=.6, skip='y-y+'); box(f, (s * (hw - .04), 1.4, -2.2), (.07, 2.5, 1.7), PLA * .85, WALL, seg=.8, skip='y-y+')
    if i % 5 == 3:  # 창호문이 있는 찻집
        for u in (-hw * .66, 0, hw * .66): box(f, (u, 1.42, -.04), (w / 3 - .22, 1.95, .05), hexc('ffd9a0'), PAPER, seg=.4, uvs=1.15, glow=.95); [box(f, (u + q * (w / 3 - .2) / 2, 1.42, 0), (.06, 2.0, .09), body * .7, WOOD, seg=1) for q in (-1, 0, 1)]; [box(f, (u, yy, 0), (w / 3 - .2, .06, .09), body * .7, WOOD, seg=1) for yy in (.46, 1.05, 2.38)]
        lamp(f(np.array([0, 1.4, .25])), hexc('ffc98a'), 1.1)
    else:
        cl = [hexc('e4586a'), hexc('4f7fc4'), hexc('56a58e'), hexc('b06fc0'), hexc('f0a24c')][i % 5]
        box(f, (0, .58, .10), (w - .42, .62, .62), cl, CLOTH, seg=.3, uvs=1.4, art=A_((i % 4) * 2, 6, 2, 1), artf='z+'); box(f, (0, .91, .12), (w - .34, .05, .74), WD * 1.15, WOOD, seg=.4); goods(f, kind, -hw + .30, hw - .30, .935, .20)
        for j, yy in enumerate((1.30, 1.72)): box(f, (0, yy, -1.12), (w - .5, .04, .32), WD, WOOD, seg=.5); goods(f, NAMES[(NAMES.index(kind) + j * 3 + 3) % 8] if j else kind, -hw + .35, hw - .35, yy + .02, -1.10)
        lamp(f(np.array([-hw * .4, 2.0, -.55])), WARM, 1.3); lamp(f(np.array([hw * .4, 2.0, -.55])), WARM, 1.3); [ball(f, (q * hw * .4, 2.12, -.5), .07, hexc('fff0c8'), 0, 8, glow=2.2) for q in (-1, 1)]
        if i % 3 != 2: c = [(hexc('f2616e'), hexc('fff3e0')), (hexc('5d9fd8'), hexc('fff6e6')), (hexc('f7b84e'), hexc('fff3dc')), (hexc('6fbf9f'), hexc('fff7e6'))][i % 4]; awning(f, w - .1, H - .22, .10, H - .56, 1.05, *c)
        else: banner(f, -hw + .32, H - .24, .16, .36, .95, i + 1); banner(f, hw - .32, H - .24, .16, .36, .95, i + 4)
    box(f, (0, H + .16, .74), (1.35, .40, .06), WD2, WOOD, art=A_((i % 4) * 2, 7, 2, .6), seg=.5, glow=.30); roof(f, w, H + .10, H + 1.25, .92, -1.45, lift=.22 + .06 * (i % 2), col=[RT, hexc('5a4a63'), hexc('445a70')][i % 3])
    for j, u in enumerate((-hw + .25, hw - .25)): anylamp(f(np.array([u, H - .0, .84])), i * 3 + j + (0 if side > 0 else 5), .16, .7)
    for s in (1, -1):
        if (i + s) % 3 == 0: pot(f, (s * (hw - .25), .0, .62), 1.05, [hexc('d98e74'), hexc('6f9fb8'), hexc('e8d2b4')][i % 3], [HY[(i + s) % 5], HY[(i + 1) % 5]])
        elif (i + s) % 3 == 1: box(f, (s * (hw - .30), .22, .60), (.42, .44, .42), WD * 1.1, WOOD, rot(.2 * s, 1), seg=.5); box(f, (s * (hw - .30), .58, .60), (.32, .28, .32), WD * .95, WOOD, rot(-.3, 1), seg=.5); goods(f, NAMES[(i + 5) % 8], s * (hw - .30) - .14, s * (hw - .30) + .14, .72, .60) if (i % 2) else None
        else: c = f(np.array([s * (hw - .2), 0, .75])); rev(W0, c, [.09, .10, .03, .025, .025], [0, .05, .07, .5, 1.75], WD2, WOOD, 8); e = f(np.array([s * (hw - .2), 1.75, 1.05])); rope(c + [0, 1.75, 0], e, 0, .018, 4, '6d3f36'); chorong(e, .13, .38, .8)
Z = [3.1, -1.75, -6.55, -11.4, -16.2, -21.0, -25.8, -30.6]; KL = ['솜사탕', '가면', '꽃', '차', '꼬치', '부채', '바람개비', '떡']; KR = ['꼬치', '바람개비', '떡', '부채', '솜사탕', '차', '가면', '꽃']
for i, z in enumerate(Z): shop(-1, z, 4.45 + .15 * np.sin(i * 2), i, KL[i]); shop(1, z - .3, 4.5 + .12 * np.cos(i * 3), i + 2, KR[i])
# 뒤쪽 담장과 문 (처음 자리 뒤)
f = Fr((0, 0, 9.6), (-1, 0, 0), (0, 0, -1)); box(f, (0, 1.0, 0), (11, 2.0, .4), PLA * .9, WALL, seg=.5, skip='z-y-'); box(f, (0, .3, .06), (11.02, .6, .42), STN, STONE, seg=.5, uvs=.8, skip='z-y-'); roof(f, 10.4, 2.05, 2.55, .52, 0, lift=.12, rows=5); [banner(f, u, 1.95, .24, .5, 1.25, k, .3) for k, u in enumerate((-2.6, -1.3, 1.3, 2.6))]; box(f, (0, 1.05, .22), (1.5, 1.7, .10), hexc('ffd9a0'), PAPER, uvs=1.1, glow=.8, seg=.4); lamp((0, 1.2, 9.0), WARM, 1.2)
# 길을 가로지르는 등불 줄
k = 0
for i, z in enumerate(np.arange(5.6, -34, -2.45)):
    y = 3.35 + .28 * np.sin(i * 1.9); g = rope((-3.0, y + .25, z + .5 * np.sin(i)), (3.0, y + .25 + .1 * np.cos(i * 2.3), z - .5 * np.sin(i * 1.3)), .42); n = 6 if i % 2 else 5
    for j in range(n): anylamp(g((j + .75) / (n + .5)), k * 3 + j * 2 + i, .19 + .05 * ((i + j) % 3 == 0)); k += 1
for s in (1, -1):  # 처마를 따라 이어지는 작은 전구 줄
    for i in range(7):
        a, b = Z[i] - 1.2, Z[i + 1] + 1.2; g = rope((s * 2.75, 3.05, a), (s * 2.75, 3.05, b), .22, .005, 8)
        for j in range(5): p = g((j + .5) / 5); ball(W0, p - [0, .04, 0], .032, LC[(i + j) % 8], 0, 6, glow=2.0, sway=.3)
# 큰 문과 커다란 등
f = Fr((0, 0, -36.2), (1, 0, 0), (0, 0, 1))
for s in (1, -1):
    rev(f, (s * 2.45, 0, 0), [.27, .26, .25, .24], [.3, 1.5, 3., 4.1], hexc('c5483a'), WOOD, 16, uvs=(3, 3)); rev(f, (s * 2.45, 0, 0), [.42, .42, .32], [0, .22, .34], STN, STONE, 16, uvs=(5, .5)); rev(f, (s * 2.45, 3.70, 0), [.27, .27], [0, .30], TEAL_, 0, 16); box(f, (s * 3.75, 1.5, 0), (2.2, 3.0, .24), PLA * .95, WALL, seg=.45); box(f, (s * 3.75, .35, 0), (2.24, .7, .30), STN, STONE, seg=.5, uvs=.8); g = Fr((s * 3.95, 0, -36.2), (1, 0, 0), (0, 0, 1)); roof(g, 2.2, 3.05, 3.65, .62, 0, lift=.16, ov=.25, rows=6)
    banner(f, s * 2.45, 3.2, .34, .52, 1.7, 2 + s, .5); round_lantern(np.array([s * 1.45, 3.62, -36.0]), .30, hexc('ff8a5c'), 1, .5)
box(f, (0, 3.95, 0), (6.0, .34, .34), np.ones(3), WOOD, art=A_(0, 5, 4, .5), seg=.4); box(f, (0, 4.35, 0), (5.6, .16, .30), TEAL_ * .9, WOOD, seg=.5)
for u in np.linspace(-2.6, 2.6, 9): box(f, (u, 4.55, 0), (.22, .28, .52), RED_ if int(u * 10) % 2 else TEAL_, WOOD, seg=1); box(f, (u, 4.75, 0), (.34, .12, .74), hexc('e8b45a') * .8, WOOD, seg=1)
roof(f, 5.6, 4.80, 6.35, 1.45, 0, lift=.45, ov=.75, rows=11); box(f, (0, 4.42, .52), (1.7, .62, .09), WD2, WOOD, art=A_(0, 7.6 - .0, 3, .4), glow=.35, seg=.4)
round_lantern(np.array([0, 3.80, -36.2]), .50, hexc('ffb45c'), 0, .4, .95, .12); LAMPS[-1] = (LAMPS[-1][0], LAMPS[-1][1], 4.5)
# 연못 나루
D0, D1 = -38.5, -47.0
for i in range(int((D0 - D1) / .30)): box(W0, (0, .10, D0 - .15 - i * .30), (5.2, .07, .27), hexc('9a6a52'), WOOD, seg=.6, uvs=1.2, skip='y-', var=.12)
for s in (1, -1):
    for z in np.arange(D0 - .3, D1, -1.62): rev(W0, (s * 2.55, 0, z), [.07, .07, .09, .09, .001], [-.4, .95, .96, 1.02, 1.05], WD, WOOD, 8)
    for y in (.45, .86): box(W0, (s * 2.55, y, (D0 + D1) / 2), (.07, .07, D0 - D1), WD * 1.05, WOOD, seg=.7)
    for q, z in enumerate((D0 - .6, D1 + .4)): c = np.array([s * 2.55, 1.0, z]); rev(W0, c, [.025, .02], [0, 1.0], WD2, WOOD, 6); e = c + [-s * .32, 1.0, 0]; rope(c + [0, 1.0, 0], e, 0, .016, 3, '6d3f36'); chorong(e, .14, .42, .7)
box(W0, (0, .45, D1 + .03), (5.1, .07, .07), WD * 1.05, WOOD, seg=.7); box(W0, (0, .86, D1 + .03), (5.1, .07, .07), WD * 1.05, WOOD, seg=.7)
for i in range(20):  # 물에 뜬 연꽃 등
    a = rng.random(); p = np.array([(4 + 9 * rng.random()) * rng.choice([-1, 1]) * (1 if i % 3 else .55), .30, -48 - 22 * rng.random() ** 1.3]); p = p if abs(p[0]) > 3 or p[2] < -50 else p - [0, 0, 6]; lotus(p + [0, .10, 0], .30, [hexc('ff8fb4'), hexc('ffd0a0'), hexc('ffb0d0'), hexc('ffe6a8')][i % 4], .12, .02)
# 꽃나무
for x, z, h, r, c in [(-6.6, 6, 6.2, 2.2, 'ffb3cf'), (6.8, 4, 5.8, 2.0, 'f7a0c4'), (-7.0, -4.5, 6.4, 2.2, '7fae8a'), (7.0, -9, 6.6, 2.3, 'ffc0d6'), (-6.8, -14, 6.2, 2.1, 'ffb3cf'), (7.0, -18.5, 6.0, 2.1, '7fae8a'), (-7.0, -23.5, 6.5, 2.2, 'f7a0c4'), (7.0, -28, 6.3, 2.2, 'ffb3cf'), (-6.2, -34.5, 6.8, 2.4, 'ffc0d6'), (6.4, -35.5, 7.0, 2.5, 'ffb3cf'), (-5.6, -41, 5.2, 2.0, 'ffc0d6'), (5.8, -42, 5.0, 1.9, 'f7a0c4'), (0.2, 13.5, 7.0, 2.8, 'ffb3cf')]: tree((x, 0, z), h, r, hexc(c))
for s in (1, -1):  # 물가의 수국과 돌
    for z in np.arange(-38.6, -43.5, -.75): pot(W0, (s * (3.35 + .5 * rng.random()), -.1, z), 1.5, STN, [HY[int(rng.integers(5))], HY[int(rng.integers(5))]])
if __name__ == '__main__': print(len(M), '조각', sum(len(m['V']) for m in M), '점', sum(len(m['F']) for m in M), '면', len(LAMPS), '등불')
