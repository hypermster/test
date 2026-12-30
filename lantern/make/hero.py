# 등불지기 소녀: 모양, 색, 뼈대, 무게를 모두 셈으로 만들어 hero.bin 하나로 묶는다.  python hero.py
import numpy as np, json, sys
from mk import *
H = .1165; HC = np.array([0, 1.252, 0.]); K = H / .15           # 머리 단위 → 미터
hu = lambda p: HC + np.asarray(p, float) * H
rng = np.random.default_rng(7)

# ───────── 뼈대
J = {'root': (None, (0, 0, 0)), 'hip': ('root', (0, .76, 0)), 'spine': ('hip', (0, .86, 0)), 'chest': ('spine', (0, .96, 0)), 'neck': ('chest', (0, 1.095, -.008)), 'head': ('neck', (0, 1.145, 0))}
A0 = np.array([.090, 1.046, -.004]); AD = nz(np.array([.707, -.707, 0])); LU, LF = .195, .18
def arm(s):
    m = np.array([s, 1, 1]); k = 'L' if s > 0 else 'R'
    J['sh' + k] = ('chest', (.03 * s, 1.05, -.004)); J['arm' + k] = ('sh' + k, tuple(A0 * m)); J['fore' + k] = ('arm' + k, tuple((A0 + AD * LU) * m)); J['hand' + k] = ('fore' + k, tuple((A0 + AD * (LU + LF)) * m))
    J['leg' + k] = ('hip', (.05 * s, .735, 0)); J['shin' + k] = ('leg' + k, (.052 * s, .405, .006)); J['foot' + k] = ('shin' + k, (.053 * s, .07, -.008))
arm(1); arm(-1)
SK = 10
for i in range(SK):
    a = i / SK * 2 * np.pi; J[f'sk{i}a'] = ('hip', (.09 * np.sin(a), .88, .08 * np.cos(a))); J[f'sk{i}b'] = (f'sk{i}a', (.155 * np.sin(a), .58, .145 * np.cos(a)))
BR = [(0, -.62, -.70), (0, -1.15, -.95), (0, -1.95, -1.12), (0, -2.8, -1.18), (0, -3.6, -1.18), (0, -4.35, -1.14)]
for i, p in enumerate(BR): J[f'br{i}'] = ('head' if i == 0 else f'br{i-1}', tuple(hu(p)))
for s, k in ((1, 'L'), (-1, 'R')):
    J['rb' + k] = ('br5', tuple(hu((.12 * s, -4.62, -1.14)))); J['rb2' + k] = ('rb' + k, tuple(hu((.2 * s, -5.5, -1.10))))
    J['sl' + k] = ('head', tuple(hu((.70 * s, .1, .42)))); J['sl2' + k] = ('sl' + k, tuple(hu((.74 * s, -.75, .5))))
J['ah'] = ('head', tuple(hu((.07, 1.14, -.02)))); J['go'] = ('chest', (-.034, .972, .092)); J['go2'] = ('go', (-.036, .84, .115)); J['pin'] = ('head', tuple(hu((-.80, .42, .22))))
BN = list(J); BI = {k: i for i, k in enumerate(BN)}; JP = np.array([J[k][1] for k in BN], float)
def weights(d, n):  # {뼈: (n,)}
    W = np.zeros((n, len(BN)));
    for k, v in d.items(): W[:, BI[k]] += np.broadcast_to(v, n)
    return W
def chain(names, t, n):  # t: 0..len-1 사이를 이어지게
    W = np.zeros((n, len(BN))); t = np.clip(t, 0, len(names) - 1); i = np.minimum(t.astype(int), len(names) - 2); f = sm(0, 1, t - i)
    W[np.arange(n), [BI[names[a]] for a in i]] += 1 - f; W[np.arange(n), [BI[names[a + 1]] for a in i]] += f; return W
parts = []; add = parts.append

# ───────── 색
SKIN = hexc('fdeae0'); HAIR = hexc('965f68'); HTIP = hexc('e6a596'); IVORY = hexc('fdf6ee'); CORAL = hexc('f0667a'); GOLD = hexc('f4c25e'); LILAC = hexc('b9a4e6'); NAVY = hexc('4b4a8c'); WHITE = hexc('fffdfa'); MINT = hexc('8fd4cf')

# ───────── 얼굴
fW = prof({-1: 0, -.99: .055, -.965: .112, -.92: .200, -.84: .315, -.72: .448, -.58: .560, -.4: .655, -.2: .712, 0: .745, .2: .772, .4: .76, .6: .68, .8: .51, .93: .30, .985: .13, 1: 0})
fF = prof({-1: .60, -.985: .655, -.95: .685, -.88: .70, -.78: .69, -.66: .70, -.55: .715, -.42: .735, -.3: .752, -.1: .772, .1: .795, .3: .79, .5: .72, .7: .57, .85: .36, .95: .12, 1: -.12})
fB = prof({-1: .60, -.97: .53, -.92: .43, -.85: .30, -.75: .14, -.6: -.10, -.4: -.42, -.2: -.70, 0: -.86, .2: -.93, .4: -.92, .6: -.82, .8: -.60, .93: -.36, 1: -.12})
def headgrid(nv, nu, dn=1.):
    v = np.linspace(0, 1, nv); y = -np.cos(np.pi * v); y = np.sign(y) * np.abs(y) ** 1.0
    a = np.linspace(-np.pi, np.pi, nu); a = a - .32 * np.sin(a)  # 앞쪽을 촘촘히
    Y, A = np.meshgrid(y, a, indexing='ij'); W, F, B = fW(Y), fF(Y), fB(Y); zc = B + (F - B) * .5; s, c = np.sin(A), np.cos(A)
    e = np.where(c > 0, 2 / 2.42, 2 / 2.12); X = W * np.sign(s) * np.abs(s) ** e; Z = zc + np.where(c > 0, F - zc, zc - B) * np.sign(c) * np.abs(c) ** e
    f = np.clip(c * 1.4, 0, 1)
    d = f * (-.035 * (gs(X - .42, .19) + gs(X + .42, .19)) * gs(Y + .13, .12)      # 눈자리
             + .016 * (gs(X - .42, .16) + gs(X + .40, .16)) * gs(Y + .46, .14)     # 볼
             + .030 * gs(X, .060) * sm(.0, -.40, Y) * sm(-.54, -.44, Y)           # 콧대
             + .050 * gs(X, .048) * gs(Y + .445, .048)                             # 코끝
             - .012 * gs(X, .16) * gs(Y + .56, .05)
             + .010 * gs(X, .07) * gs(Y + .635, .022) + .012 * gs(X, .06) * gs(Y + .715, .03) + .014 * gs(X, .09) * gs(Y + .87, .06))
    return np.stack([X, Y, Z + d], -1), Y, A
G, Y, A = headgrid(84, 105); G[..., 1] = np.where(G[..., 1] < -.1, -.1 + (G[..., 1] + .1) * .885, G[..., 1])   # 눈 아래를 짧게
FUV = lambda x, y: ((x + .95) / 1.9, (y + 1.1) / 1.9)
p = shell('face', 'face', hu(G), col=np.ones(G.shape), out=HC); U, V = FUV(G[..., 0], G[..., 1])
bk = sm(.12, -.12, np.cos(A)).ravel(); p.uv = np.stack([U.ravel() * (1 - bk) + .02 * bk, V.ravel() * (1 - bk) + .98 * bk], 1); p.W = weights({'head': 1}, len(p.V))
# 얼굴 그늘이 깔끔하게 지도록 매끈한 공 모양의 방향과 섞는다
n0 = p.normals(); g = G.reshape(-1, 3); n1 = nz(np.stack([g[:, 0] / .74 ** 2, (g[:, 1] - .05) / 1.15 ** 2, (g[:, 2] + .25) / .98 ** 2], 1)); fr = (sm(-.1, .5, np.cos(A)) * sm(-.98, -.86, Y)).ravel()
p.N = nz(n0 * (1 - .82 * fr[:, None]) + n1 * .82 * fr[:, None]); p.line = (.9 * sm(-.2, .1, np.abs(G[..., 0]) + .4 * (Y < -.7) + (np.cos(A) < .5))).ravel() * .9 + .1; add(p)
for s in (1, -1):  # 귀
    f = np.linspace(0, 2 * np.pi, 19); r = np.linspace(0, 1, 7); R, Q = np.meshgrid(r, f, indexing='ij')
    ex = (np.sin(R * np.pi) ** .7) * .045 + .02 * np.cos(R * np.pi / 2); pr = R ** .8
    P = np.stack([s * (.735 + ex * .9 + .055 * pr * np.maximum(0, -np.cos(Q - .3))), -.13 + .20 * pr * np.sin(Q) * (1 + .12 * np.sin(Q)), -.02 - .115 * pr * np.cos(Q) + .03 * np.sin(Q) * pr], -1)
    q = shell('ear', 'skin', hu(P), col=mix(SKIN * [1, .86, .84], SKIN, sm(.15, .7, R)), line=.7, out=hu((s * .5, -.1, 0))); q.W = weights({'head': 1}, len(q.V)); add(q)
q = tube('neck', 'skin', [(0, 1.055, -.012), (0, 1.10, -.008), (0, 1.17, -.004), (0, 1.205, .0)], lambda t: .0300 - .0025 * np.sin(t * np.pi), SKIN, 8, 16, line=.8); q.W = weights({'neck': sm(1.18, 1.13, q.V[:, 1]), 'head': sm(1.13, 1.18, q.V[:, 1])}, len(q.V)); add(q)

# ───────── 머리카락
EC, ER = np.array([0, .15, -.07]), np.array([.785, .985, .925])
def S(az, el, lift=.08):
    a, e = np.radians(az), np.radians(el); d = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); return EC + d * ER * (1 + lift)
def hw(names, piv):  # 머리에 붙은 부분에서 늘어진 부분으로
    def f(p):
        y = (p.V[:, 1] - HC[1]) / H; t = np.zeros(len(y)); W = np.zeros((len(y), len(BN)))
        a = sm(piv[0], piv[0] - .55, y); b = sm(piv[1], piv[1] - .55, y); W[:, BI['head']] = 1 - a; W[:, BI[names[0]]] = a * (1 - b); W[:, BI[names[1]]] = a * b; return W
    return f
def hl(name, pts, w, k=0., W=None, hubz=None, tip=.8, **o):
    c = HAIR * (1 + k); hub = np.array([[0, min(q[1], .1), -.12 if hubz is None else hubz] for q in pts]); n = o.pop('n', 16)
    C, _, _ = curve([hu(q) for q in pts], n); hb = np.stack([np.zeros(n), np.minimum(C[:, 1], HC[1] + .1 * H), np.full(n, HC[2] + (-.12 if hubz is None else hubz) * H)], 1)
    p = lock(name, [hu(q) for q in pts], w * H, c, hb, n=n, tipcol=HTIP * (1 + k) * tip + c * (1 - tip), R=.85 * H, **o); p.W = weights({'head': 1}, len(p.V)) if W is None else W(p); p.kind = 'hair'; add(p); return p
# 바탕 머리: 얼굴을 비운 매끈한 껍질
az = np.linspace(-180, 180, 73); el = np.linspace(90, -58, 42); AZ, EL = np.meshgrid(az, el)
line = np.where(np.abs(AZ) < 100, 36 - 54 * sm(44, 86, np.abs(AZ)), -18 - 40 * sm(95, 135, np.abs(AZ))); EL2 = np.maximum(EL, line); D = np.stack([np.sin(np.radians(AZ)) * np.cos(np.radians(EL2)), np.sin(np.radians(EL2)), np.cos(np.radians(AZ)) * np.cos(np.radians(EL2))], -1)
P = EC + D * ER * (1.035 + .010 * np.cos(np.radians(AZ) * 26) * np.cos(np.radians(EL2)) ** .5 - .05 * sm(0, -40, EL2))[..., None]
p = shell('cap', 'hair', hu(P), col=np.tile(HAIR * .84, P.shape[:2] + (1,)), out=hu(EC), uvr=(0, 0, 12, 1)); p.W = weights({'head': 1}, len(p.V)); p.kind = 'hair'; add(p)
PZ = .26
def top(x, z=PZ): return EC + nz(np.array([x / .785, np.sqrt(max(0, 1 - (x / .785) ** 2 - (z / .925) ** 2)), z / .925])) * ER * 1.0
def fr(x, y, l=.05): R = ER * (1 + l); return (x, y, EC[2] + R[2] * np.sqrt(max(.03, 1 - (x / R[0]) ** 2 - ((y - EC[1]) / R[1]) ** 2)))
# 정수리에서 뒤로 넘어가 목덜미에 모이는 가닥
for i, a in enumerate(np.linspace(80, 280, 21)):
    s = np.sin(np.radians(a)); c = np.cos(np.radians(a)); side = np.sign(s) if abs(s) > .05 else 0; back = (1 - c) / 2; q = .012 * rng.normal()
    end = np.array([.16 * s, -.74 + .06 * rng.normal(), -.62 - .1 * back]); mid = S(a + (180 - a) * .28, -44, .03); pts = [S(a, 86, -.01), S(a, 68, .048 + q), S(a, 42, .080 + q), S(a, 8, .095 + q), S(a - side * 4, -24, .06), mid * .75 + end * .25, end]
    hl('back', pts, .165 + .025 * rng.normal(), rng.normal() * .035, h=.34, n=20, m=10, peak=.42, root=.5, tip=.25, line=.85)
for i, a in enumerate(np.linspace(84, 276, 13)):   # 그 위의 얇은 결
    a += rng.normal() * 5; l = .10 + .03 * rng.random(); pts = [S(a, 84, .0), S(a, 66, l - .025), S(a, 42, l + .02), S(a, 10, l + .025), S(a + (180 - a) * .1, -20, l), S(a + (180 - a) * .25, -40, l - .02)]
    hl('wisp', pts, .042 + .025 * rng.random(), .06 + rng.normal() * .05, h=.5, n=18, m=8, tip=.5, line=.6)
for s in (1, -1):   # 귀 뒤에서 목덜미로 모이는 아래쪽 결과 목 옆 잔머리
    hl('under', [S(s * 86, 24, .04), S(s * 96, -6, .07), (s * .68, -.52, -.16), (s * .44, -.80, -.40), (s * .10, -.84, -.66)], .15, -.05, h=.34, n=18, tip=.3); hl('under', [S(s * 104, 10, .06), S(s * 112, -16, .08), (s * .58, -.62, -.36), (s * .32, -.88, -.56), (s * .02, -.90, -.72)], .15, .0, h=.34, n=18, tip=.3)
    hl('under', [S(s * 98, -4, .04), (s * .72, -.46, -.16), (s * .58, -.88, -.26), (s * .54, -1.26, -.26), (s * .64, -1.52, -.16)], .050, .04, h=.45, n=18, m=8, tip=.9, line=.7); hl('under', [S(s * 118, -10, .04), (s * .54, -.60, -.42), (s * .40, -1.0, -.46), (s * .34, -1.40, -.40)], .040, .02, h=.45, n=14, m=8, tip=.9, line=.7)
# 앞머리: 가르마에서 갈라져 눈썹까지, 가닥 사이로 이마가 비친다
def bang(x0, x1, y1, w, k=0, l=.05, bend=0., **o):
    p1 = fr(x0 + (x1 - x0) * .42, .92, l + .035); p2 = fr(x0 + (x1 - x0) * .80 + bend, .56, l + .045); p3 = fr(x1 + bend * .8 + (x1 - .18) * .02, (.56 + y1) / 2, l + .025); return hl('bang', [top(x0), p1, p2, p3, fr(x1 - bend * .3, y1, l - .01)], w, k, n=o.pop('n', 20), h=.36, peak=.40, root=.45, **o)
for x0, x1, y1, w, k, bd in [(.12, -.06, .02, .078, .0, -.03), (.08, -.20, .15, .092, .03, -.04), (.04, -.34, .03, .100, -.02, -.05), (.0, -.48, .12, .092, .03, -.05), (-.05, -.60, -.10, .105, -.03, -.05), (-.10, -.71, -.30, .100, .02, -.04),
                             (.20, .24, .12, .080, .02, .03), (.24, .38, .02, .092, -.02, .04), (.27, .52, .10, .095, .03, .05), (.30, .66, -.16, .105, -.02, .05)]: bang(x0, x1, y1, w, k, bend=bd)
for x0, x1, y1, w, k, bd in [(.10, -.13, -.13, .026, .09, -.05), (.06, -.28, .24, .032, .10, -.06), (.02, -.42, -.03, .028, .07, -.06), (-.03, -.55, .20, .030, .1, -.05), (.21, .31, -.06, .026, .08, .05), (.25, .46, .22, .030, .1, .05), (.17, .06, .10, .026, .07, .0)]: bang(x0, x1, y1, w, k, l=.085, bend=bd, m=8, line=.55)
# 얼굴 옆으로 구불구불 내려오는 가닥
for s, k in ((1, 'L'), (-1, 'R')):
    W = hw(['sl' + k, 'sl2' + k], (.05, -.75)); x0 = .30 if s > 0 else -.12
    hl('side', [top(x0, .24), S(s * 50, 44, .08), (s * .83, .06, .44), (s * .82, -.42, .52), (s * .69, -.86, .60), (s * .75, -1.26, .62), (s * .68, -1.52, .60)], .098, .0, W, n=26, h=.42, peak=.42)
    hl('side', [top(x0 * .9, .14), S(s * 66, 40, .085), (s * .87, .04, .22), (s * .88, -.46, .30), (s * .80, -.90, .36), (s * .90, -1.28, .32)], .098, .03, W, n=22, h=.42, peak=.42)
    hl('side', [S(s * 66, 56, .02), S(s * 72, 26, .085), (s * .87, -.16, .10), (s * .84, -.60, .08), (s * .93, -.96, .0)], .095, -.03, W, n=18, h=.42)
    hl('side', [top(x0, .22), S(s * 56, 42, .11), (s * .92, .02, .40), (s * .95, -.40, .48), (s * .84, -.78, .54), (s * .97, -1.12, .54)], .030, .10, W, n=20, m=8, h=.5, line=.55)
    hl('side', [top(x0, .26), S(s * 44, 40, .10), (s * .78, .0, .58), (s * .73, -.36, .66), (s * .62, -.72, .68), (s * .67, -1.04, .68)], .028, .09, W, n=20, m=8, h=.5, line=.55)
# 살짝 뜬 잔머리와 위로 삐친 가닥
for a, e0, e1, l, w in ((-58, 72, 8, .20, .013), (74, 70, 4, .20, .013), (140, 70, 10, .21, .014), (-128, 72, 0, .20, .013), (20, 66, 26, .20, .012)): hl('fly', [S(a, e0, .02), S(a * 1.03, (e0 * 2 + e1) / 3, l), S(a * 1.06, (e0 + e1 * 2) / 3, l + .02), S(a * 1.08, e1, l - .05)], w, .10, h=.6, n=14, m=6, tip=.6, line=.4, root=.5)
W = lambda p: weights({'head': sm(1.24, 1.10, (p.V[:, 1] - HC[1]) / H), 'ah': sm(1.10, 1.24, (p.V[:, 1] - HC[1]) / H)}, len(p.V))
hl('ah', [(.10, 1.02, -.02), (.06, 1.24, .02), (.14, 1.40, .10), (.36, 1.40, .18), (.52, 1.26, .22)], .024, .08, W, n=20, m=8, h=.55, peak=.45, root=.6, line=.6); hl('ah', [(.08, 1.02, -.06), (.02, 1.20, -.06), (-.08, 1.30, -.02), (-.22, 1.29, .04)], .014, .08, W, n=12, m=6, h=.55, peak=.45, root=.6, line=.5)
# 땋은 머리
cp = np.array(BR); f = CS(np.linspace(0, 1, 6), hu(cp)); n = 150; t = np.linspace(-.02, 1.02, n); C = f(t); T = nz(np.gradient(C, axis=0)); X = np.tile([1., 0, 0], (n, 1)); N = nz(np.cross(X, T)); N *= -np.sign(N[:, 2:3] + 1e-9); fat = prof({0: .8, .1: 1.05, .5: 1.0, 1: .70})(t)
for j in range(3):
    s = t * 17.5 + j * 2 * np.pi / 3; c = C + X * (np.sin(s) * .024 * K * fat)[:, None] + N * (np.sin(2 * s) * .0125 * K * fat)[:, None]; tt = nz(np.gradient(c, axis=0)); b = nz(np.cross(tt, N)); nn = np.cross(b, tt)
    q = np.linspace(0, 2 * np.pi, 11); r = .0215 * K * fat * np.clip(np.minimum(np.arange(n) / 3, (n - 1 - np.arange(n)) / 3), 0, 1) ** .5
    P = c[:, None] + (b[:, None] * np.cos(q)[None, :, None] * 1.12 + nn[:, None] * np.sin(q)[None, :, None] * .92) * r[:, None, None]; k = HAIR * (1 + (j - 1) * .035)
    p = shell('braid', 'hair', P, (0, 0, 2, 5), mix(k[None], (HTIP * (1 + (j - 1) * .035))[None], sm(.35, 1.1, t))[:, None].repeat(11, 1), .8, tan=np.repeat(tt[:, None], 11, 1).reshape(-1, 3)); cen = np.repeat(c, 11, 0); F = p.F
    if np.sum(np.cross(p.V[F[:, 1]] - p.V[F[:, 0]], p.V[F[:, 2]] - p.V[F[:, 0]]) * (p.V[F].mean(1) - cen[F].mean(1))) < 0: p.F = F[:, ::-1]
    p.W = chain([f'br{i}' for i in range(6)], np.repeat(t * 5, 11), len(p.V)); p.kind = 'hair'; add(p)
e = BR[-1]; WB = lambda *a: (lambda p: weights({'br5': 1}, len(p.V)))
for i, (x, z, l) in enumerate([(-.12, .0, .62), (.10, .05, .70), (0, -.10, .78), (-.05, .1, .6), (.16, -.06, .55)]): hl('tuft', [(x * .4, e[1] - .02, e[2] + z * .4), (x * 1.3, e[1] - .3, e[2] + z * 1.2), (x * .8, e[1] - l, e[2] + z * .4)], .085, rng.normal() * .05, WB(), n=12, m=8, h=.6, peak=.4, root=.6, hubz=e[2] + .3, tip=1.)

# ───────── 저고리
tW = prof({.872: .108, .90: .101, .94: .095, .98: .097, 1.02: .099, 1.045: .093, 1.065: .078, 1.082: .057, 1.095: .042, 1.108: .036}); tD = prof({.872: .098, .90: .092, .94: .086, .98: .086, 1.02: .083, 1.045: .078, 1.065: .068, 1.082: .053, 1.095: .041, 1.108: .036}); tZ = lambda y: .004 * gs(y - .97, .04) - .008 * sm(1.03, 1.1, y)
def torso(a, y, off=0.):
    e = 2 / 2.15; s, c = np.sin(a), np.cos(a); return np.stack([(tW(y) + off) * np.sign(s) * np.abs(s) ** e, y, tZ(y) + (tD(y) + off) * np.sign(c) * np.abs(c) ** e], -1)
def tw(V):
    y = V[:, 1]; a = sm(.88, .97, y); b = sm(1.06, 1.12, y); sL = sm(.05, .10, V[:, 0]) * sm(.96, 1.03, y) * .75; sR = sm(-.05, -.10, V[:, 0]) * sm(.96, 1.03, y) * .75; c = a * (1 - b)
    return weights({'spine': 1 - a, 'chest': c * (1 - sL - sR), 'shL': c * sL * .6, 'armL': c * sL * .4, 'shR': c * sR * .6, 'armR': c * sR * .4, 'neck': b}, len(V))
y = np.r_[.880, .874, .872, np.linspace(.877, 1.10, 30)]; a = np.linspace(-np.pi, np.pi, 65); Yg, Ag = np.meshgrid(y, a, indexing='ij'); P = torso(Ag, Yg); P[0] = torso(Ag[0], Yg[0], -.01)
fold = .0022 * np.sin(Ag * 5 + 40 * Yg) * sm(1.03, .95, Yg) + .003 * gs(np.abs(Ag) - 1.4, .25) * np.sin(Yg * 160) * sm(1.04, .98, Yg); P = P + nz(P * [1, 0, 1]) * fold[..., None]
vy = np.interp(Ag, [-1.1, -.85, -.3, 0, .35, .85, 1.1], [1.2, 1.074, 1.044, 1.010, 1.048, 1.075, 1.2]); inn = Yg > vy; cj = np.where(inn[..., None], SKIN, 1.)
p = shell('jeogori', 'cloth', P, (.0, .5, .5, .75), cj, vs=np.clip((1.10 - Yg[:, 0]) / .23, 0, 1), out=(0, .98, 0)); p.uv[inn.ravel()] = .97; p.W = tw(p.V); add(p)
# 깃과 동정: 왼쪽이 위로 오게 오른쪽 가슴에서 여민다
def surf(path, off, n):
    c, _, _ = curve(path, n); P = torso(c[:, 0], c[:, 1], off); e = 1e-3; dA = torso(c[:, 0] + e, c[:, 1], off) - P; dY = torso(c[:, 0], c[:, 1] + e, off) - P; N = nz(np.cross(dA, -dY)); N *= np.sign(np.sum(N * (P * [1, 0, 1]), 1, keepdims=True) + 1e-9)
    N[:, 1] = np.maximum(N[:, 1], -.2); N = nz(N); T = nz(np.gradient(P, axis=0)); return P, T, N, nz(np.cross(T, N))
def strip(name, path, off, w, th, col, n=30, uv=(0, 0, 0, 0), shift=0., W=None, line=.7):
    P, T, N, B = surf(path, off, n); p = band(name, 'cloth', P + B * shift, B, N, w, th, col, uv, None, line); p.W = tw(p.V) if W is None else W(p); add(p); return p
pi = np.pi
under = [(-pi, 1.099), (-2.3, 1.097), (-1.5, 1.090), (-.85, 1.074), (-.30, 1.046), (.12, 1.015)]; over = [(pi, 1.099), (2.3, 1.097), (1.5, 1.090), (.85, 1.075), (.35, 1.050), (-.08, 1.008), (-.42, .945)]
for nm, path, o in (('git0', under, .003), ('git1', over, .007)):
    s = 1 if nm == 'git1' else -1
    strip(nm, path, o, .0125, .0042, CORAL); strip(nm + 'd', path[:-1] + [tuple(np.array(path[-1]) * .5 + np.array(path[-2]) * .5)], o + .0035, .0052, .0035, WHITE, shift=.0105 * s, line=.5)
# 고름: 고리 하나와 두 가닥
K = np.array([-.036, .958, .100])
def ribbon(name, pts, w, th, col, W, up=(0, 0, 1), n=22, taper=None, mat='cloth', tw_=0., line=.7):
    C, T, t = curve(pts, n); N = np.tile(np.asarray(up, float), (n, 1)); N = nz(N - np.sum(N * T, 1, keepdims=True) * T); B = np.cross(T, N); a = tw_ * np.sin(t * 5) ; N, B = N * np.cos(a)[:, None] + B * np.sin(a)[:, None], B * np.cos(a)[:, None] - N * np.sin(a)[:, None]
    ww = w * np.interp(t, [0, .12, 1], [.45, .9, 1.1] if taper is None else taper); sh = (1 - .22 * np.exp(-np.linspace(-1.4, 1.4, 9) ** 2 * 3)) ; cc = mix(np.asarray(col) * .9, np.asarray(col) * 1.0, sm(0, .25, t)); p = band(name, mat, C, B, N, ww, th, cc, line=line); p.W = W(p); add(p); return p
wg = lambda p: weights({'chest': sm(.94, .975, p.V[:, 1]), 'go': sm(.975, .94, p.V[:, 1]) * sm(.78, .88, p.V[:, 1]), 'go2': sm(.88, .78, p.V[:, 1]) * (p.V[:, 1] < .94)}, len(p.V))
def norm_w(W): return W / np.maximum(W.sum(1, keepdims=True), 1e-9)
ribbon('go', [K + [.004, .002, -.004], K + [.05, .022, .012], K + [.088, .012, .006], K + [.078, -.012, .010], K + [.030, -.012, .014], K + [.002, -.002, .006]], .0105, .0022, CORAL, wg, up=(0, .75, .65), n=26, taper=[.5, 1, .5])
ribbon('go', [K, K + [-.012, -.05, .016], K + [-.022, -.13, .030], K + [-.016, -.215, .052]], .0125, .0020, CORAL, wg); ribbon('go', [K, K + [.012, -.05, .017], K + [.016, -.12, .032], K + [.030, -.175, .044]], .0125, .0020, CORAL * [1, .93, .95], wg)
q = tube('knot', 'cloth', [K + [-.010, .003, .004], K + [.0, .0, .009], K + [.011, -.003, .004]], .0105, CORAL * .97, 9, 10, line=.7); q.W = wg(q); add(q)
# 노리개: 작은 별과 술
star = []; f = np.linspace(0, 2 * np.pi, 21); rr = np.where(np.arange(21) % 2 == 0, 1., .56); sc = K + [.0, -.050, .026]
def starp(name, c, r, th, col, W, tiltz=0., mat='cloth', pts=5, inner=.56, nrm=(0, 0, 1)):
    f = np.linspace(0, 2 * np.pi, pts * 2 + 1) + tiltz; q = np.where(np.arange(pts * 2 + 1) % 2 == 0, 1., inner); nn = nz(np.asarray(nrm, float)); ux = nz(np.cross([0, 1, 0], nn)); uy = np.cross(nn, ux)
    ring = lambda k, z: np.asarray(c) + (ux * np.sin(f)[:, None] + uy * np.cos(f)[:, None]) * (q * r * k)[:, None] + nn * z
    P = np.stack([ring(0, th), ring(.55, th * .92), ring(.9, th * .45), ring(1, 0), ring(.9, -th * .45), ring(0, -th)]); p = shell(name, mat, P, (0, 0, 0, 0), np.tile(np.asarray(col, float), P.shape[:2] + (1,)), .7, out=c); p.W = W(p); add(p); return p
g2 = lambda p: weights({'go': 1}, len(p.V)); starp('nori', sc, .0165, .006, GOLD, g2)
for i in range(5):
    x = (i - 2) * .0042; q = tube('tassel', 'cloth', [sc + [x * .4, -.018, .001], sc + [x, -.045, .004], sc + [x * 1.5, -.082, .008]], lambda t: .0030 + .0012 * t, MINT * (1 - .05 * (i % 2)), 7, 6, line=.5); q.W = weights({'go': sm(.84, .90, q.V[:, 1]), 'go2': sm(.90, .84, q.V[:, 1])}, len(q.V)); add(q)

# ───────── 소매 (배래가 둥글게 늘어진 소매)
def armw(s):
    k = 'L' if s > 0 else 'R'
    def f(p, d=None):
        x = ((p.V * [s, 1, 1] - A0) @ AD) if d is None else d; e = sm(LU - .045, LU + .045, x); a = sm(-.06, .035, x); h = sm(LU + LF - .012, LU + LF + .012, x) * (1 if p.mat == 'skin' else 0)
        return weights({'sh' + k: (1 - a) * .6, 'chest': (1 - a) * .4, 'arm' + k: a * (1 - e), 'fore' + k: a * e * (1 - h), 'hand' + k: a * e * h}, len(p.V))
    return f
UP = np.array([.707, .707, 0]); Zz = np.array([0, 0, 1.])
sT = prof({-.05: .006, -.02: .020, 0: .031, .08: .040, .2: .038, .36: .034}); sB = prof({-.05: .040, 0: .054, .08: .057, .18: .064, .28: .072, .335: .064, .36: .054}); sZ = prof({-.05: .044, 0: .052, .1: .050, .2: .046, .30: .043, .36: .038})
for s in (1, -1):
    x = np.r_[np.linspace(-.05, .352, 40), .356, .354, .340, .30]; k = np.r_[np.ones(41), .93, .86, .80]; f = np.linspace(-np.pi, np.pi, 41); Xg, Fg = np.meshgrid(x, f, indexing='ij'); u = np.cos(Fg); w = np.sin(Fg)
    R1 = np.where(u > 0, sT(Xg), sB(Xg)) * k[:, None]; R2 = sZ(Xg) * k[:, None]
    wr = .0015 * np.sin(Xg * 95 + 2.2 * u) * sm(.02, .1, Xg) * sm(.35, .28, Xg) * (.4 + .6 * np.abs(w)) + .0025 * gs(Xg - LU, .035) * np.sin(Xg * 230) * sm(.2, -.6, u)
    P = A0 + AD * Xg[..., None] + UP * ((R1 + wr) * u)[..., None] + Zz * ((R2 + wr) * w * (1 - .12 * np.maximum(0, -u)))[..., None]; P[..., 2] += 0; d = Xg.ravel().copy(); P = P * [s, 1, 1]
    cin = np.ones(P.shape); cin[42:] = [.45, .36, .42]
    p = shell('sleeve', 'cloth', P, (.5, .5, 1, .75), cin, vs=np.clip((x + .05) / .406, 0, 1), us=np.linspace(0, 1, 41)); cen = (A0 + AD * d[:, None]) * [s, 1, 1]; F = p.F; m = F.max(1) < 41 * 41
    g = np.sum((np.cross(p.V[F[:, 1]] - p.V[F[:, 0]], p.V[F[:, 2]] - p.V[F[:, 0]]) * (p.V[F].mean(1) - cen[F].mean(1)))[m]); p.F = F if g > 0 else F[:, ::-1]; p.W = armw(s)(p, d); add(p)
    # 손목과 손
    WR = (A0 + AD * (LU + LF)); q = tube('wrist', 'skin', [WR - AD * .11, WR - AD * .04, WR + AD * .008], lambda t: .0205 - .004 * t, SKIN, 8, 12, line=.7); q.V *= [s, 1, 1]; q.F = q.F if s > 0 else q.F[:, ::-1]; q.W = armw(s)(q); add(q)
    grip = s < 0
    def hand(Q, grip=grip):
        L = np.stack([(Q - WR) @ AD, (Q - WR) @ UP, Q[..., 2]], -1)
        pz = lambda a, b, r1, r2: cap(L, a, b, r1, r2)
        d = smin(smin(pz((.004, 0, 0), (.040, .001, .010), .0135, .0125), pz((.004, 0, 0), (.040, .001, -.010), .0135, .0118), .008), pz((.012, .001, .0), (.046, .002, .0), .0135, .0118), .008)
        for i, (z, l, b) in enumerate([(.0170, .040, .047), (.0062, .044, .050), (-.0046, .041, .049), (-.0148, .032, .045)]):
            a = np.array([b, .001 - .001 * i, z]); an = (-.55 if grip else -.16) - .04 * i; dz = (.0 if grip else (.10 - .075 * i)); r = .0066 - .0004 * (i == 3); fd = 1e9
            for j, (q_, cu) in enumerate([(.44, -1.25 if grip else -.20), (.31, -1.35 if grip else -.18), (.25, 0)]):
                b_ = a + np.array([np.cos(an), np.sin(an), dz]) * l * q_ * (1.05 if grip else 1); fd = np.minimum(fd, pz(a, b_, r, r - .0005)); a = b_; an += cu; r -= .0005
            d = smin(d, fd, .0042)
        th = [(.012, -.002, .012), (.030, -.010, .026), (.046, -.022, .022), (.056, -.028, .010)] if grip else [(.012, -.002, .010), (.030, -.006, .0265), (.048, -.010, .034), (.062, -.014, .036)]
        for i in range(3): d = smin(d, pz(th[i], th[i + 1], .0092 - .001 * i, .0085 - .001 * i), .006)
        return d
    m = WR + AD * .045; q = blob('hand', 'skin', hand, m - [.066, .066, .046], m + [.066, .066, .056], .0021, SKIN, .30, line=.6); q.V *= [s, 1, 1]; q.N *= [s, 1, 1]
    if s < 0: q.F = q.F[:, ::-1]
    q.W = weights({'hand' + ('L' if s > 0 else 'R'): 1}, len(q.V)); add(q)

# ───────── 치마
R0 = prof({.905: .088, .88: .092, .82: .106, .70: .128, .55: .149, .40: .168, .30: .181, .245: .189, .2: .195}); Rz = lambda y: .93 + .04 * sm(.8, .4, y)
def skw(p):
    v = p.V; a = np.arctan2(v[:, 0], v[:, 2]) % (2 * np.pi) / (2 * np.pi) * SK; i = np.floor(a).astype(int) % SK; f = a - np.floor(a); j = (i + 1) % SK; y = v[:, 1]; h = sm(.80, .90, y); b = sm(.66, .46, y); W = np.zeros((len(v), len(BN))); r = np.arange(len(v)); W[:, BI['hip']] = h * .45; W[:, BI['spine']] = h * .55
    for q, w in ((i, 1 - f), (j, f)):
        W[r, [BI[f'sk{x}a'] for x in q]] += (1 - h) * (1 - b) * w; W[r, [BI[f'sk{x}b'] for x in q]] += (1 - h) * b * w
    return W
NP = 20
def pleat(a, y, amp=1.):
    ph = a * NP + .35 * np.sin(a * 3) + .25 * np.sin(y * 9 + a * 5); w = np.sin(ph) + .22 * np.sin(2 * ph + .6); return amp * w * (.0022 + .0135 * sm(.88, .30, y)) + .006 * np.sin(a * 5 + 1) * sm(.7, .25, y)
def skirt(name, ys, col, uvr, off=0., amp=1., inner=False, nu=241, ruf=0., vs=None, W=skw):
    a = np.linspace(-np.pi, np.pi, nu); Yg, Ag = np.meshgrid(ys, a, indexing='ij'); r = R0(Yg) + off + pleat(Ag, Yg, amp) + ruf * np.sin(Ag * 46 + 2 * np.sin(Ag * 7)) * sm(ys.max(), ys.min(), Yg); lift = .010 * np.sin(Ag * NP + .35 * np.sin(Ag * 3)) * sm(.35, .24, Yg) * amp
    P = np.stack([r * np.sin(Ag), Yg + lift, r * np.cos(Ag) * Rz(Yg)], -1); p = shell(name, 'cloth', P, uvr, col, out=(0, .5, 0), vs=vs); p.W = W(p); p.ag = Ag; add(p); return p, P
ys = np.r_[np.linspace(.905, .245, 34)]; p, P = skirt('skirt', ys, None, (0, 0, 1, .5), vs=(.905 - ys) / .66)
# 안쪽 면과 하얀 속치마 레이스
q = Part('skirtin', 'cloth', p.V - np.stack([np.sin(p.ag.ravel()), 0 * p.ag.ravel(), np.cos(p.ag.ravel())], 1) * .003, p.F[:, ::-1], np.zeros_like(p.uv), LILAC * [.62, .55, .66], p.tan, 0., p.W); q.V[-241:] = p.V[-241:]; add(q)
ys = np.linspace(.32, .208, 12); lc = np.tile(WHITE, (12, 241, 1)); p, _ = skirt('lace', ys, lc, (0, .75, 1, .8125), off=-.012, amp=.75, ruf=.0055, vs=(.32 - ys) / .112); q = Part('lacein', 'cloth', p.V - np.stack([np.sin(p.ag.ravel()), 0 * p.ag.ravel(), np.cos(p.ag.ravel())], 1) * .0025, p.F[:, ::-1], np.zeros_like(p.uv), WHITE * [.72, .68, .80], p.tan, 0., p.W); q.V[-241:] = p.V[-241:]; add(q)

# ───────── 다리: 속바지, 버선, 꽃신
for s, k in ((1, 'L'), (-1, 'R')):
    m = np.array([s, 1, 1]); q = tube('leg', 'cloth', [(.045, .80, 0), (.050, .60, .002), (.052, .405, .006), (.054, .25, -.002), (.053, .12, -.008), (.053, .030, -.008)], lambda t: float(prof({0: .062, .3: .054, .5: .042, .72: .038, .88: .0275, 1: .028})(t)), WHITE, 26, 16, line=.8, caps=False); q.V *= m; q.F = q.F if s > 0 else q.F[:, ::-1]
    y = q.V[:, 1]; q.W = weights({'leg' + k: sm(.36, .45, y), 'shin' + k: sm(.45, .36, y) * sm(.055, .10, y), 'foot' + k: sm(.10, .055, y)}, len(y)); add(q)
    z = np.linspace(-.062, .125, 30); hw_ = prof({-.062: .004, -.058: .017, -.045: .026, -.02: .0285, .02: .029, .055: .034, .08: .0315, .10: .022, .115: .011, .125: .003}); bt = prof({-.062: .012, -.05: .003, 0: .002, .06: .002, .09: .006, .11: .018, .125: .034}); tp = prof({-.062: .040, -.05: .047, -.02: .040, .02: .036, .055: .040, .08: .036, .10: .034, .115: .036, .125: .042})
    f = np.linspace(-np.pi, np.pi, 21); Zg, Fg = np.meshgrid(z, f, indexing='ij'); e = 2 / 2.6; sx, cy = np.sin(Fg), np.cos(Fg); mid = (tp(Zg) + bt(Zg)) / 2; hh = (tp(Zg) - bt(Zg)) / 2
    P = np.stack([.053 + hw_(Zg) * np.sign(sx) * np.abs(sx) ** e + .004 * sm(0, .1, Zg), mid + hh * np.sign(cy) * np.abs(cy) ** e, Zg + .004], -1) * m
    top_ = sm(.25, .6, cy) * sm(.052, .040, Zg) * sm(-.058, -.050, Zg); cc = mix(np.tile(hexc('f58ea6'), P.shape[:2] + (1,)), np.tile(WHITE, P.shape[:2] + (1,)), (top_ > .5) * 1.); cc = mix(cc, np.tile(GOLD, P.shape[:2] + (1,)), ((top_ > .12) & (top_ <= .5)) * 1.); cc = mix(cc, np.tile(hexc('fff3e2'), P.shape[:2] + (1,)), (cy < -.72) * 1.)
    q = shell('shoe', 'cloth', P, (0, 0, 0, 0), cc, .8, out=(.053 * s, .02, .02)); q.W = weights({'foot' + k: 1}, len(q.V)); add(q)
    ff = lambda p, k=k: weights({'foot' + k: 1}, len(p.V))
    for j in range(5): a = j / 5 * 2 * np.pi; starp('shoef', np.array([.057 + .0075 * np.sin(a), .0405 + .0012 * np.cos(a), .074 + .0075 * np.cos(a)]) * m, .0062, .0022, WHITE, ff, pts=6, inner=.9, nrm=(0, 1, .12))
    starp('shoef', np.array([.057, .043, .0745]) * m, .0040, .002, GOLD, ff, pts=6, inner=.9, nrm=(0, 1, .12))

# ───────── 댕기와 머리꽂이
e = np.array([0, -4.52, -1.14]); CR2 = CORAL
wr_ = lambda p: weights({'br5': 1}, len(p.V))
for s, k in ((1, 'L'), (-1, 'R')):
    b = lambda *q: hu(e + np.array(q) * [s, 1, 1])
    ribbon('dg', [b(.02, .0, -.02), b(.30, .26, -.10), b(.66, .30, -.10), b(.74, .0, -.08), b(.42, -.16, -.16), b(.03, -.02, -.10)], .0185, .0028, CR2, wr_, up=(0, .35, -1), n=26, taper=[.55, 1, .5])
    wt = lambda p, k=k: weights({'br5': sm(-4.80, -4.62, (p.V[:, 1] - HC[1]) / H), 'rb' + k: sm(-4.62, -4.80, (p.V[:, 1] - HC[1]) / H) * sm(-5.7, -5.2, (p.V[:, 1] - HC[1]) / H), 'rb2' + k: sm(-5.2, -5.7, (p.V[:, 1] - HC[1]) / H)}, len(p.V))
    ribbon('dg', [b(.02, -.02, -.06), b(.14, -.35, -.10), b(.22, -.85, -.04), b(.34, -1.62, .0)], .0170, .0024, CR2 * (1 if s > 0 else .95), wt, up=(0, 0, -1), taper=[.5, .85, 1.15])
q = tube('dgk', 'cloth', [hu(e + [-.12, 0, -.05]), hu(e + [0, .01, -.10]), hu(e + [.12, 0, -.05])], .0145, CR2 * .96, 9, 12, line=.7); q.W = wr_(q); add(q); starp('dgs', hu(e + [0, .01, -.24]), .0125, .005, GOLD, wr_, nrm=(0, 0, -1))
pc = np.array([-.905, .44, .30]); pn = nz(np.array([-.86, .22, .46])); wp = lambda p: weights({'head': 1}, len(p.V)); pu = nz(np.cross([0, 1, 0], pn)); pv = np.cross(pn, pu)
for lay, (r, sz, col, z) in enumerate([(.155, .125, hexc('fff4f6'), .0), (.085, .085, hexc('ffd3de'), .035)]):
    for j in range(5):
        a = j / 5 * 2 * np.pi + lay * .63; d = pu * np.sin(a) + pv * np.cos(a); c = pc + d * r + pn * z; q_ = np.linspace(0, 2 * np.pi, 15); rr = np.linspace(0, 1, 6); Rg, Qg = np.meshgrid(rr, q_, indexing='ij'); sd = np.cross(pn, d)
        notch = 1 - .16 * np.exp(-(np.mod(Qg + np.pi, 2 * np.pi) - np.pi) ** 2 * 14); P = c + (d * (np.cos(Qg) * notch * Rg * sz)[..., None] + sd * (np.sin(Qg) * Rg * sz * .86)[..., None]) + pn * (.035 * (1 - Rg ** 2) + .05 * Rg * np.cos(Qg) * (1 if lay == 0 else 1.6))[..., None]; P2 = P[::-1] - pn * (.02 * (1 - Rg[::-1] ** 2))[..., None]
        PP = np.concatenate([P, P2]); cc = mix(np.tile(col * [1, .84, .88], PP.shape[:2] + (1,)), np.tile(col, PP.shape[:2] + (1,)), np.concatenate([Rg, Rg[::-1]])); q = shell('flower', 'cloth', hu(PP), (0, 0, 0, 0), cc, .6, out=hu(c - pn * .001)); q.W = wp(q); add(q)
starp('pin', hu(pc + pn * .085), .0085, .006, GOLD, wp, nrm=pn)
for i, (dx, l, c) in enumerate([(-.05, .62, GOLD), (.05, .78, CORAL), (.0, .95, MINT)]):
    b0 = pc + pu * dx + pn * .02 - [0, .12, 0]; W = lambda p: weights({'head': sm(.18, .30, (p.V[:, 1] - HC[1]) / H), 'pin': sm(.30, .18, (p.V[:, 1] - HC[1]) / H)}, len(p.V))
    q = tube('string', 'cloth', [hu(b0), hu(b0 + [-.02, -l * .5, .01]), hu(b0 + [-.02, -l, .02])], .0011, GOLD, 6, 6, line=.3); q.W = W(q); add(q)
    for j in range(3): starp('bead', hu(b0 + [-.02, -l * (.45 + .25 * j), .015]), .0052 if j == 2 else .0036, .0030, c if j == 2 else WHITE, W, pts=5 if j == 2 else 6, inner=.55 if j == 2 else .9, nrm=pn)

# ───────── 묶어서 저장
LEG = 1.15; ST = lambda y: np.where(y < .07, y, np.where(y < .86, .07 + (y - .07) * LEG, y + .79 * (LEG - 1)))
def pack(path):
    for p in parts: p.V = p.V.copy(); p.V[:, 1] = ST(p.V[:, 1])
    for k in BN: a = J[k]; J[k] = (a[0], (a[1][0], float(ST(a[1][1])), a[1][2]))
    out = {'bones': [[k, BN.index(J[k][0]) if J[k][0] else -1, [round(float(c), 5) for c in J[k][1]]] for k in BN], 'meshes': []}; blob_ = b''
    def put(a):
        nonlocal blob_
        while len(blob_) % 4: blob_ += b'\0'
        o = len(blob_); blob_ += a.tobytes(); return [o, int(a.size), a.dtype.name]
    for mat in ('face', 'skin', 'hair', 'cloth'):
        ps = [p for p in parts if p.mat == mat]; V, N, UV, C, T, L, Wt, F, SE = [], [], [], [], [], [], [], [], []; base = 0
        for si, p in enumerate(ps):
            n = len(p.V); p.uv = np.where(np.all(np.abs(p.uv) < 1e-9), .97, 1.) * 0 + (p.uv if np.abs(p.uv).max() > 1e-6 else np.full_like(p.uv, .97)); V.append(p.V); N.append(p.normals()); UV.append(p.uv); C.append(p.col); T.append(p.tan); L.append(p.line); Wt.append(p.W); F.append(p.F + base); SE.append(np.full(n, (si * 37) % 251)); base += n
        V, N, UV, C, T, L, Wt, F, SE = (np.concatenate(x) for x in (V, N, UV, C, T, L, Wt, F, SE)); ix = np.argsort(-Wt, 1)[:, :4]; w = np.take_along_axis(Wt, ix, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-9); wi = np.round(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); assert w.sum(1).min() > .99, mat
        lo, hi = V.min(0), V.max(0); q = np.round((V - lo) / (hi - lo) * 65535).astype(np.uint16); i8 = lambda a: np.clip(np.round(a * 127), -127, 127).astype(np.int8)
        ck = np.clip(C, 0, 1.6) / 1.6
        out['meshes'].append({'name': mat, 'n': len(V), 'lo': [float(x) for x in lo], 'hi': [float(x) for x in hi], 'pos': put(q), 'nrm': put(i8(N)), 'uv': put(UV.astype(np.float32)), 'col': put(np.round(ck * 255).astype(np.uint8)), 'tan': put(i8(nz(T))), 'line': put(np.round(np.clip(L, 0, 1.5) / 1.5 * 255).astype(np.uint8)), 'seed': put(SE.astype(np.uint8)), 'si': put(ix.astype(np.uint8)), 'sw': put(wi.astype(np.uint8)), 'idx': put(F.astype(np.uint32 if len(V) > 65535 else np.uint16))}); print(mat, len(ps), '조각', len(V), '점', len(F), '면')
    h = json.dumps(out).encode(); h += b' ' * (-len(h) % 4); open(path, 'wb').write(len(h).to_bytes(4, 'little') + h + blob_); print(path, len(h) + len(blob_))
if __name__ == '__main__': pack(sys.argv[1] if len(sys.argv) > 1 else '../hero.bin')
