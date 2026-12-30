# 등불지기 소녀: 모양, 색, 뼈대, 무게를 모두 셈으로 만들어 hero.bin 하나로 묶는다.  python hero.py
import numpy as np, json, sys
from mk import *
H = .1165; HC = np.array([0, 1.238, 0.]); K = H / .15           # 머리 단위 → 미터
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
BR = [(0, -.62, -.74), (0, -1.12, -1.06), (0, -1.75, -1.30), (0, -2.45, -1.46), (0, -3.1, -1.66), (0, -3.65, -1.90)]   # 땋은 머리는 부푼 치마 위에 얹힌다
BOW = (0, -3.82, -1.99)
for i, p in enumerate(BR): J[f'br{i}'] = ('head' if i == 0 else f'br{i-1}', tuple(hu(p)))
for s, k in ((1, 'L'), (-1, 'R')):
    J['rb' + k] = ('br5', tuple(hu((.12 * s, BOW[1] - .10, BOW[2])))); J['rb2' + k] = ('rb' + k, tuple(hu((.2 * s, BOW[1] - .98, BOW[2] - .28))))
    J['sl' + k] = ('head', tuple(hu((.70 * s, .1, .42)))); J['sl2' + k] = ('sl' + k, tuple(hu((.74 * s, -.75, .5))))
J['ah'] = ('head', tuple(hu((.07, 1.14, -.02)))); J['go'] = ('chest', (-.034, .972, .092)); J['go2'] = ('go', (-.036, .84, .115)); J['pin'] = ('head', tuple(hu((-.94, .42, .28))))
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
SKIN = hexc('fde6de'); HAIR = hexc('dfb9a8'); HTIP = hexc('fbd6ca'); IVORY = hexc('fdf6ee'); CORAL = hexc('f0667a'); GOLD = hexc('f4c25e'); LILAC = hexc('b9a4e6'); NAVY = hexc('4b4a8c'); WHITE = hexc('fffdfa'); MINT = hexc('8fd4cf')

# ───────── 얼굴
# 본보기에서 잰 비례(눈 사이 거리 = 1): 눈에서 턱끝 .99, 눈에서 입 .56, 코 .31, 눈높이 얼굴폭 1.63, 입높이 얼굴폭 1.24
fW = prof({-.93: 0, -.927: .026, -.916: .058, -.89: .108, -.84: .196, -.77: .305, -.69: .392, -.584: .480, -.45: .556, -.30: .606, -.13: .648, .05: .692, .25: .725, .45: .712, .62: .640, .8: .485, .93: .285, .985: .125, 1: 0})
fF = prof({-.93: .560, -.918: .636, -.89: .696, -.84: .728, -.79: .734, -.73: .716, -.685: .706, -.63: .738, -.584: .738, -.54: .752, -.47: .748, -.40: .766, -.30: .770, -.12: .762, .02: .786, .16: .808, .32: .800, .5: .728, .7: .575, .85: .36, .95: .12, 1: -.12})
fB = prof({-.93: .555, -.905: .50, -.87: .41, -.82: .29, -.74: .13, -.6: -.12, -.4: -.44, -.2: -.70, 0: -.86, .2: -.93, .4: -.92, .6: -.82, .8: -.60, .93: -.36, 1: -.12})
def headgrid(nv, nu, dn=1.):
    v = np.linspace(0, 1, nv); y = -np.cos(np.pi * v); y = .035 + .965 * y
    a = np.linspace(-np.pi, np.pi, nu); a = a - .32 * np.sin(a)  # 앞쪽을 촘촘히
    Y, A = np.meshgrid(y, a, indexing='ij'); W, F, B = fW(Y), fF(Y), fB(Y); zc = B + (F - B) * .5; s, c = np.sin(A), np.cos(A)
    e = np.where(c > 0, 2 / 2.42, 2 / 2.12); X = W * np.sign(s) * np.abs(s) ** e; Z = zc + np.where(c > 0, F - zc, zc - B) * np.sign(c) * np.abs(c) ** e
    f = np.clip(c * 1.4, 0, 1)
    d = f * (-.046 * (gs(X - .395, .18) + gs(X + .395, .18)) * gs(Y + .13, .12)                 # 눈자리
             + .044 * (gs(X - .37, .17) + gs(X + .37, .17)) * gs(Y + .44, .15)                    # 도톰한 볼
             + .128 * np.exp(-np.abs(X / (.034 + .034 * sm(-.12, -.36, Y))) ** 1.6) * sm(-.02, -.350, Y) * sm(-.430, -.366, Y)   # 작고 오똑한 코
             - .016 * gs(X, .16) * gs(Y + .47, .045)
             + .022 * gs(X, .085) * gs(Y + .553, .022) + .022 * gs(X, .070) * gs(Y + .626, .026) - .012 * gs(X, .11) * gs(Y + .584, .010) - .016 * gs(X, .11) * gs(Y + .70, .035) + .022 * gs(X, .11) * gs(Y + .80, .07))
    return np.stack([X, Y, Z + d], -1), Y, A
G, Y, A = headgrid(84, 105)
FUV = lambda x, y: ((x + .95) / 1.9, (y + 1.1) / 1.9)
p = shell('face', 'face', hu(G), col=np.ones(G.shape), out=HC); U, V = FUV(G[..., 0], G[..., 1])
bk = sm(.12, -.12, np.cos(A)).ravel(); p.uv = np.stack([U.ravel() * (1 - bk) + .02 * bk, V.ravel() * (1 - bk) + .98 * bk], 1); p.W = weights({'head': 1}, len(p.V))
# 얼굴 그늘이 깔끔하게 지도록 매끈한 공 모양의 방향과 섞는다
n0 = p.normals(); g = G.reshape(-1, 3); n1 = nz(np.stack([g[:, 0] / .74 ** 2, (g[:, 1] - .05) / 1.15 ** 2, (g[:, 2] + .25) / .98 ** 2], 1)); fr = (sm(-.1, .5, np.cos(A)) * sm(-.915, -.80, Y)).ravel()
p.N = nz(n0 * (1 - .72 * fr[:, None]) + n1 * .72 * fr[:, None]); p.line = (.9 * sm(-.2, .1, np.abs(G[..., 0]) + .4 * (Y < -.7) + (np.cos(A) < .5))).ravel() * .9 + .1; add(p)
for s in (1, -1):  # 귀
    f = np.linspace(0, 2 * np.pi, 19); r = np.linspace(0, 1, 7); R, Q = np.meshgrid(r, f, indexing='ij')
    ex = (np.sin(R * np.pi) ** .7) * .045 + .02 * np.cos(R * np.pi / 2); pr = R ** .8
    P = np.stack([s * (.668 + ex * .9 + .055 * pr * np.maximum(0, -np.cos(Q - .3))), -.20 + .20 * pr * np.sin(Q) * (1 + .12 * np.sin(Q)), -.02 - .115 * pr * np.cos(Q) + .03 * np.sin(Q) * pr], -1)
    q = shell('ear', 'skin', hu(P), col=mix(SKIN * [1, .86, .84], SKIN, sm(.15, .7, R)), line=.7, out=hu((s * .45, -.15, 0))); q.W = weights({'head': 1}, len(q.V)); add(q)
q = tube('neck', 'skin', [(0, 1.055, -.012), (0, 1.10, -.008), (0, 1.17, -.004), (0, 1.205, .0)], lambda t: .0300 - .0025 * np.sin(t * np.pi), SKIN, 8, 16, line=.8); q.W = weights({'neck': sm(1.18, 1.13, q.V[:, 1]), 'head': sm(1.13, 1.18, q.V[:, 1])}, len(q.V)); add(q)

# ───────── 머리카락
EC, ER = np.array([0, .15, -.07]), np.array([.735, .925, .915])
def dome(x, y, p=2.55): x, y = abs(x), max(0., y); r = np.hypot(x, y); return 1. if r < 1e-6 else 1 + (r / (x ** p + y ** p) ** (1 / p) - 1) * min(1., r * 1.2)
def S(az, el, lift=.08):
    a, e = np.radians(az), np.radians(el); d = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); return EC + d * ER * (1 + lift) * dome(d[0], d[1])
def hw(names, piv):  # 머리에 붙은 부분에서 늘어진 부분으로
    def f(p):
        y = (p.V[:, 1] - HC[1]) / H; t = np.zeros(len(y)); W = np.zeros((len(y), len(BN)))
        a = sm(piv[0], piv[0] - .55, y); b = sm(piv[1], piv[1] - .55, y); W[:, BI['head']] = 1 - a; W[:, BI[names[0]]] = a * (1 - b); W[:, BI[names[1]]] = a * b; return W
    return f
def hl(name, pts, w, k=0., W=None, hubz=None, tip=.8, **o):
    c = HAIR * (1 + k); hub = np.array([[0, min(q[1], .1), -.12 if hubz is None else hubz] for q in pts]); n = o.pop('n', 16)
    C, _, _ = curve([hu(q) for q in pts], n); hb = np.stack([np.zeros(n), np.minimum(C[:, 1], HC[1] + .1 * H), np.full(n, HC[2] + (-.12 if hubz is None else hubz) * H)], 1)
    p = lock(name, [hu(q) for q in pts], w * H, c, hb, n=n, tipcol=HTIP * (1 + k) * tip + c * (1 - tip), R=.85 * H, **o); p.W = weights({'head': 1}, len(p.V)) if W is None else W(p); p.kind = 'hair'; add(p); return p
# 바탕 머리: 얼굴을 비운 매끈한 껍질 (가닥 사이로만 보인다)
az = np.linspace(-180, 180, 73); el = np.linspace(90, -58, 42); AZ, EL = np.meshgrid(az, el)
line = np.where(np.abs(AZ) < 100, 40 - 56 * sm(36, 62, np.abs(AZ)), -12 - 46 * sm(95, 135, np.abs(AZ))); EL2 = np.maximum(EL, line); D = np.stack([np.sin(np.radians(AZ)) * np.cos(np.radians(EL2)), np.sin(np.radians(EL2)), np.cos(np.radians(AZ)) * np.cos(np.radians(EL2))], -1)
P = EC + D * ER * (1.055 + .105 * sm(15, 78, EL2) - .06 * sm(0, -40, EL2))[..., None]
p = shell('cap', 'hair', hu(P), col=np.tile(HAIR * .92, P.shape[:2] + (1,)), out=hu(EC), uvr=(0, 0, 12, 1)); p.W = weights({'head': 1}, len(p.V)); p.kind = 'hair'; add(p)
WX = .07   # 가마는 살짝 왼쪽. 모든 머리카락이 여기서 솟아 둥글게 넘어간다
def crown(a, l=.150): q = S(a, 86.5, l); return q + np.array([WX, 0, .02])
def fr(x, y, l=.05): R = ER * (1 + l) * dome(x / ER[0], (y - EC[1]) / ER[1]); return (x, y, EC[2] + R[2] * np.sqrt(max(.03, 1 - (x / R[0]) ** 2 - ((y - EC[1]) / R[1]) ** 2)))
# 뒤통수: 큼직한 가닥이 둥글게 넘어가 목덜미에 모인다
for i, a in enumerate(np.linspace(74, 286, 15)):
    s = np.sin(np.radians(a)); c = np.cos(np.radians(a)); side = np.sign(s) if abs(s) > .05 else 0; back = (1 - c) / 2; q = .018 * rng.normal(); up = .02 * (i % 2)
    end = np.array([.15 * s, -.76 + .05 * rng.normal(), -.62 - .1 * back]); mid = S(a + (180 - a) * .28, -44, .05); pts = [crown(a), S(a, 77, .195 + q), S(a, 62, .235 + q + up), S(a, 46, .255 + q + up), S(a, 24, .265 + q + up), S(a, -4, .245 + q), S(a - side * 4, -28, .165), mid * .75 + end * .25, end]
    hl('back', pts, .225 + .02 * rng.normal(), rng.normal() * .025, h=.40, n=24, m=10, peak=.40, root=.52, tip=.2, line=.85)
for i, a in enumerate(np.linspace(80, 280, 12)):   # 그 위의 가는 결
    a += rng.normal() * 6; l = .320 + .02 * rng.random(); pts = [crown(a), S(a, 68, l - .05), S(a, 46, l + .005), S(a, 14, l + .01), S(a + (180 - a) * .1, -16, l - .02), S(a + (180 - a) * .25, -40, l - .10)]
    hl('wisp', pts, .034 + .026 * rng.random(), .05 + rng.normal() * .04, h=.45, n=18, m=8, tip=.5, line=.55)
for s in (1, -1):   # 귀 뒤에서 목덜미로 모이는 아래쪽 결과 목 옆 잔머리
    hl('under', [S(s * 86, 24, .06), S(s * 96, -6, .09), (s * .64, -.52, -.16), (s * .42, -.80, -.40), (s * .10, -.84, -.66)], .15, -.04, h=.34, n=18, tip=.3); hl('under', [S(s * 104, 10, .08), S(s * 112, -16, .10), (s * .56, -.62, -.36), (s * .32, -.88, -.56), (s * .02, -.90, -.72)], .15, .0, h=.34, n=18, tip=.3)
# 앞머리: 큰 다발 아홉이 가마에서 솟아 눈썹까지 둥글게 내려온다
def bang(x1, y1, w, k=0., xm=None, l=.10, bend=0., **o):
    xm = x1 * .90 if xm is None else xm; a = np.degrees(np.arctan2((xm - WX) * 1.15, .62)); q1 = crown(a); q2 = S(a * .9, 75, l + .110); x2 = WX + (xm - WX) * .62
    return hl('bang', [q1, q2 + np.array([WX * .5, 0, 0]), fr(x2, .87, l + .140), fr(WX + (xm - WX) * .90, .56, l + .145), fr(xm + bend * .5, .5 * (.56 + y1), l + .085), fr(x1, y1, l - .005)], w, k, n=o.pop('n', 24), h=o.pop('h', .44), peak=o.pop('peak', .46), root=o.pop('root', .58), **o)
# 가운데 다발은 미간으로 모이고, 양옆은 커튼처럼 갈라져 눈썹과 눈이 드러난다
for x1, y1, w, k, xm, l, bd in [(-.668, -.46, .112, -.03, -.665, .085, .0), (.676, -.48, .110, -.03, .67, .085, .0), (-.655, -.25, .120, -.01, -.535, .105, -.02), (.665, -.27, .118, -.01, .55, .105, .02), (-.628, -.06, .128, .01, -.375, .118, -.16), (.640, -.08, .126, .01, .40, .118, .15), (-.215, .13, .100, -.02, -.205, .095, -.03), (-.090, .02, .116, .01, -.090, .122, -.03), (.040, .05, .102, -.01, .055, .098, -.02), (.170, .15, .100, .01, .205, .118, .01)]: bang(x1, y1, w, k, xm, l=l, bend=bd)
for x1, y1, w, k, xm, bd in [(-.585, .06, .030, .05, -.33, -.14), (-.315, .24, .022, .05, -.25, -.05), (-.145, -.05, .022, .05, -.14, -.04), (-.01, -.03, .020, .05, -.01, -.04), (.262, .25, .022, .05, .25, .02), (.595, .05, .028, .05, .355, .14), (.655, -.34, .024, .05, .62, .0), (-.645, -.33, .024, .05, -.61, .0)]: bang(x1, y1, w, k, xm, l=.165, bend=bd, m=8, line=.5, h=.50)
# 얼굴 옆으로 길게 내려오는 앞가닥
for s, k in ((1, 'L'), (-1, 'R')):
    W = hw(['sl' + k, 'sl2' + k], (.05, -.75))
    hl('side', [crown(s * 66), S(s * 62, 72, .21), S(s * 62, 46, .250), (s * .93, .22, .36), (s * .92, -.26, .46), (s * .79, -.76, .55), (s * .82, -1.26, .63), (s * .67, -1.74, .63), (s * .73, -2.02, .55)], .150, .0, W, n=34, h=.46, peak=.46, root=.40)
    hl('side', [crown(s * 56), S(s * 54, 72, .15), S(s * 55, 50, .165), S(s * 57, 26, .150), S(s * 60, 4, .10), (s * .75, -.34, .37), (s * .68, -.74, .43)], .180, -.02, W, n=24, h=.34, peak=.42, root=.5)
    hl('side', [crown(s * 50), S(s * 46, 73, .19), S(s * 46, 50, .215), S(s * 49, 26, .195), (s * .79, -.02, .42), (s * .735, -.40, .47)], .150, -.01, W, n=22, h=.38, peak=.42, root=.5)
    hl('side', [crown(s * 78), S(s * 78, 70, .21), S(s * 78, 40, .255), (s * .99, .10, .08), (s * .98, -.40, .15), (s * .85, -.80, .30), (s * .93, -1.10, .42), (s * .85, -1.38, .50)], .155, .02, W, n=30, h=.46, peak=.46, root=.40)
    hl('side', [S(s * 98, 34, .20), (s * 1.0, .02, -.14), (s * .93, -.46, -.14), (s * .80, -.80, -.12), (s * .87, -1.05, -.08), (s * .78, -1.24, -.02)], .140, -.03, W, n=28, h=.46, peak=.44, root=.45)
    hl('side', [S(s * 58, 50, .20), (s * .95, .18, .46), (s * .91, -.30, .58), (s * .76, -.72, .66), (s * .80, -1.10, .72), (s * .70, -1.38, .70)], .042, .05, W, n=24, m=8, h=.45, line=.4)
# 살짝 뜬 잔머리
for a, e0, e1, l, w in ((-62, 70, 6, .33, .012), (78, 68, 2, .33, .012), (140, 70, 10, .345, .013), (-128, 72, 0, .34, .012)): hl('fly', [S(a, e0, .09), S(a * 1.03, (e0 * 2 + e1) / 3, l), S(a * 1.06, (e0 + e1 * 2) / 3, l + .02), S(a * 1.08, e1, l - .03)], w, .08, h=.6, n=14, m=6, tip=.6, line=.4, root=.5)
W = lambda p: weights({'head': sm(1.24, 1.10, (p.V[:, 1] - HC[1]) / H), 'ah': sm(1.10, 1.24, (p.V[:, 1] - HC[1]) / H)}, len(p.V))
hl('ah', [(.07, 1.12, -.02), (.09, 1.30, .0), (.22, 1.42, .05), (.42, 1.40, .11), (.58, 1.27, .16), (.64, 1.12, .19)], .024, .05, W, n=22, m=8, h=.50, peak=.45, root=.6, line=.5)
# 땋은 머리
cp = np.array(BR); f = CS(np.linspace(0, 1, 6), hu(cp)); n = 150; t = np.linspace(-.02, 1.02, n); C = f(t); T = nz(np.gradient(C, axis=0)); X = np.tile([1., 0, 0], (n, 1)); N = nz(np.cross(X, T)); N *= -np.sign(N[:, 2:3] + 1e-9); fat = prof({0: 1.05, .1: 1.36, .5: 1.26, 1: .86})(t)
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
tW = prof({.872: .112, .90: .113, .94: .106, .98: .102, 1.02: .101, 1.045: .093, 1.065: .078, 1.082: .057, 1.095: .042, 1.108: .036}); tD = prof({.872: .102, .90: .104, .94: .097, .98: .091, 1.02: .083, 1.045: .078, 1.065: .068, 1.082: .053, 1.095: .041, 1.108: .036}); tZ = lambda y: .004 * gs(y - .97, .04) - .008 * sm(1.03, 1.1, y)
def torso(a, y, off=0.):
    e = 2 / 2.15; s, c = np.sin(a), np.cos(a); return np.stack([(tW(y) + off) * np.sign(s) * np.abs(s) ** e, y, tZ(y) + (tD(y) + off) * np.sign(c) * np.abs(c) ** e], -1)
def tw(V):
    y = V[:, 1]; a = sm(.88, .97, y); b = sm(1.06, 1.12, y); sL = sm(.05, .10, V[:, 0]) * sm(.96, 1.03, y) * .75; sR = sm(-.05, -.10, V[:, 0]) * sm(.96, 1.03, y) * .75; c = a * (1 - b)
    return weights({'spine': 1 - a, 'chest': c * (1 - sL - sR), 'shL': c * sL * .6, 'armL': c * sL * .4, 'shR': c * sR * .6, 'armR': c * sR * .4, 'neck': b}, len(V))
y = np.r_[.880, .874, .872, np.linspace(.877, 1.10, 30)]; a = np.linspace(-np.pi, np.pi, 65); Yg, Ag = np.meshgrid(y, a, indexing='ij'); P = torso(Ag, Yg); P[0] = torso(Ag[0], Yg[0], -.01)
fold = .0040 * np.sin(Ag * 7 + 34 * Yg + 1.5 * np.sin(Ag * 2)) * sm(.985, .91, Yg) + .0022 * np.sin(Ag * 5 + 40 * Yg) * sm(1.03, .95, Yg) + .003 * gs(np.abs(Ag) - 1.4, .25) * np.sin(Yg * 160) * sm(1.04, .98, Yg); P = P + nz(P * [1, 0, 1]) * fold[..., None]
vy = np.interp(Ag, [-1.1, -.85, -.3, 0, .35, .85, 1.1], [1.2, 1.077, 1.056, 1.030, 1.058, 1.078, 1.2]); inn = Yg > vy; cj = np.where(inn[..., None], SKIN, 1.)
p = shell('jeogori', 'cloth', P, (.0, .5, .5, .75), cj, vs=np.clip((1.10 - Yg[:, 0]) / .23, 0, 1), out=(0, .98, 0)); p.uv[inn.ravel()] = .97; p.F = p.F[~inn.ravel()[p.F].all(1)]; p.W = tw(p.V); add(p)
yn = np.linspace(1.150, 1.020, 26); an = np.linspace(-1.5, 1.5, 33); Yn, An = np.meshgrid(yn, an, indexing='ij'); f = sm(1.140, 1.098, Yn); rn = .0290
Pn = np.stack([np.sin(An) * rn, Yn, -.0075 + np.cos(An) * rn], -1); Pt = torso(An, np.minimum(Yn, 1.106), .0004 + .0016 * sm(1.06, 1.09, Yn)); Pt[..., 1] = Yn; Pn = Pn * (1 - f[..., None]) + Pt * f[..., None]
cs = np.tile(SKIN, An.shape + (1,)) * (1 - .10 * (gs(np.abs(An) - .62, .30) * gs(Yn - 1.074 - .010 * np.abs(An), .0035)))[..., None]   # 쇄골은 옅은 음영으로만
p = shell('neckline', 'skin', Pn, (0, 0, 0, 0), cs, 0, out=(0, 1.08, -.02)); p.F = p.F[(Yn > np.interp(An, [-1.1, -.85, -.3, 0, .35, .85, 1.1], [1.085, 1.070, 1.049, 1.022, 1.051, 1.071, 1.085])).ravel()[p.F].all(1)]; p.W = tw(p.V); add(p)
# 깃과 동정: 왼쪽이 위로 오게 오른쪽 가슴에서 여민다
def surf(path, off, n):
    c, _, _ = curve(path, n); P = torso(c[:, 0], c[:, 1], off); e = 1e-3; dA = torso(c[:, 0] + e, c[:, 1], off) - P; dY = torso(c[:, 0], c[:, 1] + e, off) - P; N = nz(np.cross(dA, -dY)); N *= np.sign(np.sum(N * (P * [1, 0, 1]), 1, keepdims=True) + 1e-9)
    N[:, 1] = np.maximum(N[:, 1], -.2); N = nz(N); T = nz(np.gradient(P, axis=0)); return P, T, N, nz(np.cross(T, N))
def strip(name, path, off, w, th, col, n=30, uv=(0, 0, 0, 0), shift=0., W=None, line=.7):
    P, T, N, B = surf(path, off, n); p = band(name, 'cloth', P + B * shift, B, N, w, th, col, uv, None, line); p.W = tw(p.V) if W is None else W(p); add(p); return p
pi = np.pi
under = [(-pi, 1.099), (-2.3, 1.097), (-1.5, 1.090), (-.85, 1.077), (-.30, 1.058), (.12, 1.034)]; over = [(pi, 1.099), (2.3, 1.097), (1.5, 1.090), (.85, 1.078), (.35, 1.060), (-.08, 1.026), (-.42, .950)]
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
ribbon('go', [K + [.004, .002, -.004], K + [.05, .022, .012], K + [.088, .012, .006], K + [.078, -.012, .010], K + [.030, -.012, .014], K + [.002, -.002, .006]], .0135, .0055, CORAL, wg, up=(0, .75, .65), n=26, taper=[.5, 1, .5])
ribbon('go', [K, K + [-.012, -.05, .016], K + [-.022, -.13, .030], K + [-.016, -.215, .052]], .0145, .0036, CORAL, wg); ribbon('go', [K, K + [.012, -.05, .017], K + [.016, -.12, .032], K + [.030, -.175, .044]], .0145, .0036, CORAL * [1, .93, .95], wg)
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
sT = prof({-.05: .006, -.02: .022, 0: .036, .08: .049, .2: .050, .30: .044, .36: .036}); sB = prof({-.05: .040, 0: .058, .08: .070, .18: .090, .26: .104, .32: .092, .36: .066}); sZ = prof({-.05: .044, 0: .056, .1: .064, .2: .068, .28: .066, .335: .052, .36: .042})
for s in (1, -1):
    x = np.r_[np.linspace(-.05, .352, 40), .356, .354, .340, .30]; k = np.r_[np.ones(41), .93, .86, .80]; f = np.linspace(-np.pi, np.pi, 41); Xg, Fg = np.meshgrid(x, f, indexing='ij'); u = np.cos(Fg); w = np.sin(Fg)
    R1 = np.where(u > 0, sT(Xg), sB(Xg)) * k[:, None]; R2 = sZ(Xg) * k[:, None]
    wr = .0045 * np.sin(Xg * 46 + 2.6 * u + 1.2 * w) * sm(.03, .12, Xg) * sm(.34, .26, Xg) * (.35 + .65 * np.abs(w)) + .0015 * np.sin(Xg * 95 + 2.2 * u) * sm(.02, .1, Xg) * sm(.35, .28, Xg) * (.4 + .6 * np.abs(w)) + .0025 * gs(Xg - LU, .035) * np.sin(Xg * 230) * sm(.2, -.6, u)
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
R0 = prof({.905: .090, .885: .104, .84: .136, .76: .176, .66: .208, .55: .230, .42: .247, .32: .255, .245: .260, .2: .262}); Rz = lambda y: .93 + .04 * sm(.8, .4, y)
def skw(p):
    v = p.V; a = np.arctan2(v[:, 0], v[:, 2]) % (2 * np.pi) / (2 * np.pi) * SK; i = np.floor(a).astype(int) % SK; f = a - np.floor(a); j = (i + 1) % SK; y = v[:, 1]; h = sm(.80, .90, y); b = sm(.66, .46, y); W = np.zeros((len(v), len(BN))); r = np.arange(len(v)); W[:, BI['hip']] = h * .45; W[:, BI['spine']] = h * .55
    for q, w in ((i, 1 - f), (j, f)):
        W[r, [BI[f'sk{x}a'] for x in q]] += (1 - h) * (1 - b) * w; W[r, [BI[f'sk{x}b'] for x in q]] += (1 - h) * b * w
    return W
NP = 18
def pleat(a, y, amp=1.):
    ph = a * NP + .35 * np.sin(a * 3) + .25 * np.sin(y * 9 + a * 5); w = np.sin(ph) + .22 * np.sin(2 * ph + .6); return amp * w * (.0030 + .0205 * sm(.89, .45, y)) + .009 * np.sin(a * 5 + 1) * sm(.7, .25, y)
def skirt(name, ys, col, uvr, off=0., amp=1., inner=False, nu=241, ruf=0., vs=None, W=skw):
    a = np.linspace(-np.pi, np.pi, nu); Yg, Ag = np.meshgrid(ys, a, indexing='ij'); r = R0(Yg) + off + pleat(Ag, Yg, amp) + ruf * np.sin(Ag * 46 + 2 * np.sin(Ag * 7)) * sm(ys.max(), ys.min(), Yg); lift = .014 * np.sin(Ag * NP + .35 * np.sin(Ag * 3)) * sm(.35, .24, Yg) * amp
    P = np.stack([r * np.sin(Ag), Yg + lift, r * np.cos(Ag) * Rz(Yg)], -1); p = shell(name, 'cloth', P, uvr, col, out=(0, .5, 0), vs=vs); p.W = W(p); p.ag = Ag; add(p); return p, P
ys = np.r_[np.linspace(.905, .245, 34)]; p, P = skirt('skirt', ys, None, (0, 0, 1, .5), vs=(.905 - ys) / .66)
# 안쪽 면과 하얀 속치마 레이스
q = Part('skirtin', 'cloth', p.V - np.stack([np.sin(p.ag.ravel()), 0 * p.ag.ravel(), np.cos(p.ag.ravel())], 1) * .003, p.F[:, ::-1], np.zeros_like(p.uv), LILAC * [.62, .55, .66], p.tan, 0., p.W); q.V[-241:] = p.V[-241:]; add(q)
ys = np.linspace(.32, .208, 12); lc = np.tile(WHITE, (12, 241, 1)); p, _ = skirt('lace', ys, lc, (0, .75, 1, .8125), off=-.012, amp=.80, ruf=.0085, vs=(.32 - ys) / .112); q = Part('lacein', 'cloth', p.V - np.stack([np.sin(p.ag.ravel()), 0 * p.ag.ravel(), np.cos(p.ag.ravel())], 1) * .0025, p.F[:, ::-1], np.zeros_like(p.uv), WHITE * [.72, .68, .80], p.tan, 0., p.W); q.V[-241:] = p.V[-241:]; add(q)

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
e = np.array(BOW); CR2 = CORAL
wr_ = lambda p: weights({'br5': 1}, len(p.V))
for s, k in ((1, 'L'), (-1, 'R')):
    b = lambda *q: hu(e + np.array(q) * [s, 1, 1])
    ribbon('dg', [b(.02, .0, -.02), b(.30, .26, -.10), b(.66, .30, -.10), b(.74, .0, -.08), b(.42, -.16, -.16), b(.03, -.02, -.10)], .0265, .0075, CR2, wr_, up=(0, .35, -1), n=26, taper=[.55, 1, .5])
    yb = lambda p: (p.V[:, 1] - HC[1]) / H - BOW[1]
    wt = lambda p, k=k: weights({'br5': sm(-.28, -.10, yb(p)), 'rb' + k: sm(-.10, -.28, yb(p)) * sm(-1.18, -.68, yb(p)), 'rb2' + k: sm(-.68, -1.18, yb(p))}, len(p.V))
    ribbon('dg', [b(.02, -.02, -.06), b(.14, -.35, -.18), b(.24, -.85, -.30), b(.38, -1.50, -.46)], .0215, .0042, CR2 * (1 if s > 0 else .95), wt, up=(0, 0, -1), taper=[.5, .85, 1.15])
q = tube('dgk', 'cloth', [hu(e + [-.12, 0, -.05]), hu(e + [0, .01, -.10]), hu(e + [.12, 0, -.05])], .0145, CR2 * .96, 9, 12, line=.7); q.W = wr_(q); add(q); starp('dgs', hu(e + [0, .01, -.24]), .0125, .005, GOLD, wr_, nrm=(0, 0, -1))
pc = np.array([-1.035, .46, .36]); pn = nz(np.array([-.86, .22, .46])); wp = lambda p: weights({'head': 1}, len(p.V)); pu = nz(np.cross([0, 1, 0], pn)); pv = np.cross(pn, pu)
def flower(pc, pn, k, c0, c1, spin=0.):
    pu = nz(np.cross([0, 1, 0], pn)); pv = np.cross(pn, pu); pu, pv = pu * np.cos(spin) + pv * np.sin(spin), pv * np.cos(spin) - pu * np.sin(spin)
    for lay, (r, sz, col, z) in enumerate([(.155 * k, .125 * k, c0, .0), (.085 * k, .085 * k, c1,  .035 * k)]):
        for j in range(5):
            a = j / 5 * 2 * np.pi + lay * .63; d = pu * np.sin(a) + pv * np.cos(a); c = pc + d * r + pn * z; q_ = np.linspace(0, 2 * np.pi, 15); rr = np.linspace(0, 1, 6); Rg, Qg = np.meshgrid(rr, q_, indexing='ij'); sd = np.cross(pn, d)
            notch = 1 - .16 * np.exp(-(np.mod(Qg + np.pi, 2 * np.pi) - np.pi) ** 2 * 14); P = c + (d * (np.cos(Qg) * notch * Rg * sz)[..., None] + sd * (np.sin(Qg) * Rg * sz * .86)[..., None]) + pn * k * (.035 * (1 - Rg ** 2) + .05 * Rg * np.cos(Qg) * (1 if lay == 0 else 1.6))[..., None]; P2 = P[::-1] - pn * (.02 * (1 - Rg[::-1] ** 2))[..., None]
            PP = np.concatenate([P, P2]); cc = mix(np.tile(col * [1, .84, .88], PP.shape[:2] + (1,)), np.tile(col, PP.shape[:2] + (1,)), np.concatenate([Rg, Rg[::-1]])); q = shell('flower', 'cloth', hu(PP), (0, 0, 0, 0), cc, .6, out=hu(c - pn * .001)); q.W = wp(q); add(q)
    starp('pin', hu(pc + pn * .085 * k), .0085 * k, .006 * k, GOLD, wp, nrm=pn)
def leaf(c, d, n, l, w, col):   # 가운데가 접힌 잎
    d = nz(np.asarray(d, float)); s_ = nz(np.cross(n, d)); t = np.linspace(0, 1, 10); f = np.linspace(-1, 1, 7); Tg, Fg = np.meshgrid(t, f, indexing='ij'); ww = w * np.sin(np.pi * Tg ** .8) ** .9
    P = c + d * (Tg * l)[..., None] + s_ * (Fg * ww)[..., None] + n * (.10 * l * np.sin(np.pi * Tg) + .5 * np.abs(Fg) * ww * .6 - .22 * l * Tg ** 2)[..., None]; P2 = P[::-1] - n * .012
    q = shell('leaf', 'cloth', hu(np.concatenate([P, P2])), (0, 0, 0, 0), np.concatenate([mix(np.tile(col * .78, P.shape[:2] + (1,)), np.tile(col, P.shape[:2] + (1,)), np.abs(Fg) ** .5)] * 2), .55, out=hu(c - n * .4)); q.W = wp(q); add(q)
LEAF = hexc('6fae8c')
for d, l in (((-.25, .75, .35), .26), ((-.3, -.05, -.85), .28), ((.05, .55, .75), .20)): leaf(pc - pn * .03 + np.array(d) * .10, d, pn, l, .062, LEAF)
flower(pc + pu * .02 + [0, .02, 0], pn, 1.0, hexc('ffeef2'), hexc('ffb9cb')); flower(pc + pn * -.035 + [.09, .215, .10], nz(np.array([-.74, .46, .50])), .62, hexc('ffc3d2'), hexc('ff9db6'), .4); flower(pc + pn * -.03 + [.0, -.02, -.26], nz(np.array([-.92, .18, -.14])), .70, hexc('ffd2dc'), hexc('ff9db6'), .9)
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
def bangshade(path, n=1024):   # 앞머리가 얼굴에 드리우는 그늘을 앞에서 비춰 그림으로 굽는다
    from PIL import Image, ImageDraw, ImageFilter
    im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im)
    for p in parts:
        if p.name not in ('bang', 'side'): continue
        q = (p.V - HC) / H; f = q[p.F]; f = f[(f[..., 2].min(1) > .12)]; k = .045 + .30 * np.clip(f[..., 2] - fF(np.clip(f[..., 1], -.9, .9)) * np.sqrt(np.clip(1 - (f[..., 0] / .74) ** 2, .1, 1)), 0, .16)
        for t, s in zip(f, k): d.polygon([((x + .95) / 1.9 * n, (.8 - (y - w)) / 1.9 * n) for (x, y, _), w in zip(t, s)], fill=255)
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(3)).resize((512, 512), 3)).astype(float) / 255; y = .8 - np.arange(512) / 512 * 1.9; a = np.maximum(a, sm(.50, .72, y)[:, None]) * (.50 + .22 * sm(.0, .4, y))[:, None]
    o = np.zeros((512, 512, 4), np.uint8); o[..., :3] = (232, 142, 148); o[..., 3] = np.round(a * 255); Image.fromarray(o).save(path, quality=92, method=6); print(path)
def cavity(n=30, seed=3):
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    ps = parts; off = np.cumsum([0] + [len(p.V) for p in ps]); V = np.concatenate([p.V for p in ps]); F = np.concatenate([p.F + o for p, o in zip(ps, off)]); F = F[(np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1) > 1e-10)]; T = BVHTree.FromPolygons(V.tolist(), F.tolist()); g = np.random.default_rng(seed)
    z = (np.arange(n) + .5) / n; ph = np.arange(n) * 2.399963; r = np.sqrt(1 - z ** 2 * .96); base = np.stack([r * np.cos(ph), r * np.sin(ph), .15 + .85 * z], 1); base /= np.linalg.norm(base, axis=1)[:, None]
    tint = {'hair': np.array([.62, .42, .46]), 'cloth': np.array([.56, .44, .66]), 'skin': np.array([.90, .56, .56])}
    for p in ps:
        if p.mat == 'face' or p.name in ('skirtin', 'lacein', 'cap'): continue
        far = .055 if p.mat == 'hair' else .085; N = p.normals(); o = np.zeros(len(p.V))
        for i, (v, m) in enumerate(zip(p.V, N)):
            a = np.cross(m, [0, 1, 0] if abs(m[1]) < .9 else [1, 0, 0]); a /= np.linalg.norm(a) + 1e-9; b = np.cross(m, a); D = base @ np.stack([a, b, m]); s = Vector(v + m * .0016); k = 0.
            for d in D:
                q = T.ray_cast(s, Vector(d), far)[3]
                if q is not None: k += 1 - (q / far) ** .8
            o[i] = k / n
        o = np.clip(o * 1.35, 0, 1); o = np.clip(o - .06, 0, 1); p.col = p.col * (1 - o[:, None] * (1 - tint['skin' if p.name in ('flower', 'leaf', 'pin') else p.mat]))
if __name__ == '__main__':
    if '--quick' not in sys.argv: cavity()
    bangshade('../bang.webp'); pack('../hero.bin')
