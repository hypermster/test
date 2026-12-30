# 한복 천 그림: 치마 물들임과 자수, 저고리 결, 끝동, 레이스 → cloth.webp
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from mk import sm, hexc, gs
N = 2048; im = np.ones((N, N, 3)); rng = np.random.default_rng(5)
def put(m, c, r): x0, y0, x1, y1 = r; im[y0:y1, x0:x1] = im[y0:y1, x0:x1] * (1 - m[..., None]) + np.asarray(c) * m[..., None]
def patch(cx, cy, r, ax, wrap):
    R = int(r * max(1, ax) + 3); X, Y = np.meshgrid(np.arange(int(cx) - R, int(cx) + R + 1), np.arange(int(cy) - R, int(cy) + R + 1)); return X, Y, (X - cx) / ax, Y - cy
def blend(X, Y, m, c, box):
    ok = (Y >= box[1]) & (Y < box[3]); XX = (X - box[0]) % (box[2] - box[0]) + box[0]; x, y, m = XX[ok], Y[ok], m[ok][:, None]; c = np.asarray(c); c = c[ok] if c.ndim == 3 else c; im[y, x] = im[y, x] * (1 - m) + c * m
def flower(cx, cy, r, rot, c0, c1, cen, box, ax=1., k=5, sh=None):
    X, Y, dx, dy = patch(cx, cy, r, ax, 1); d = np.hypot(dx, dy); a = np.arctan2(dy, dx) + rot; q = np.abs(np.cos(a * k / 2)); R = r * (.44 + .56 * q ** .75) * (1 - .09 * np.exp(-((np.mod(a * k / (2 * np.pi) + .5, 1) - .5) * 9) ** 2))
    m = np.clip(R - d + .5, 0, 1); t = np.clip(d / r, 0, 1)[..., None]; col = np.asarray(c0) * (1 - t) + np.asarray(c1) * t; vein = np.exp(-((np.mod(a * k / (2 * np.pi) + .5, 1) - .5) * 16) ** 2) * (d < r * .72) * .22; col = col * (1 - vein[..., None] * .5); edge = np.clip(1 - np.abs(R - d) / max(1.6, r * .035), 0, 1); col = col * (1 - .16 * edge[..., None]); blend(X, Y, m * (1 if sh is None else sh), col, box)
    m = np.clip(r * .17 - d + .5, 0, 1); blend(X, Y, m, cen, box)
    for i in range(k * 2): b = i / (k * 2) * 6.283 + rot; m = np.clip(r * .045 - np.hypot(dx - np.cos(b) * r * .30, dy - np.sin(b) * r * .30) + .7, 0, 1); blend(X, Y, m, cen, box)
def star(cx, cy, r, rot, c, box, ax=1., k=5, inn=.45, al=1.):
    X, Y, dx, dy = patch(cx, cy, r, ax, 1); d = np.hypot(dx, dy); a = np.mod(np.arctan2(dx, -dy) + rot, 2 * np.pi / k); a = np.abs(a - np.pi / k); a = np.pi / k - a; p1 = np.array([r, 0]); p2 = r * inn * np.array([np.cos(np.pi / k), np.sin(np.pi / k)]); px, py = d * np.cos(a), d * np.sin(a); e = p2 - p1; n = np.array([e[1], -e[0]]) / np.hypot(*e); s = -((px - p1[0]) * n[0] + (py - p1[1]) * n[1]); s = s if (n @ (-p1)) < 0 else s; ins = ((0 - p1[0]) * n[0]) ; s = ((px - p1[0]) * n[0] + (py - p1[1]) * n[1]) * np.sign(ins); blend(X, Y, np.clip(s + .5, 0, 1) * al, c, box)
def lines(draw, box, col, al=1., soft=0):
    w, h = box[2] - box[0], box[3] - box[1]; L = Image.new('L', (w * 2, h * 2), 0); draw(ImageDraw.Draw(L)); L = L.resize((w, h), Image.LANCZOS); L = L.filter(ImageFilter.GaussianBlur(soft)) if soft else L; put(np.asarray(L) / 255 * al, col, box)
GOLD, WHITE, CORAL, VIO = hexc('f7cf6d'), hexc('fffdf8'), hexc('f2687e'), hexc('7a6fd0')

# ── 치마
B = (0, 0, N, 1024); v, u = np.meshgrid((np.arange(1024) + .5) / 1024, (np.arange(N) + .5) / N, indexing='ij'); y = .905 - .66 * v; a = -np.pi + 2 * np.pi * u
st = [(0, '8a86e2'), (.32, 'a694ea'), (.62, 'd3a3e6'), (.86, 'f3aed0'), (1, 'ffbdc6')]; c = np.stack([np.interp(v, [s[0] for s in st], [hexc(s[1])[i] for s in st]) for i in range(3)], -1); im[0:1024] = c
def bough(cx, cy, s, flip, col):  # 꽃가지 자수
    pts = [(cx + flip * s * t * 1.0, cy - s * (1.15 * t - .55 * t * t) + 14 * np.sin(t * 7)) for t in np.linspace(0, 1, 24)]
    def d(D):
        for x0 in (0, -N, N): D.line([((x + x0) * 2, yy * 2) for x, yy in pts], fill=255, width=7, joint='curve')
        for i in range(3, 22, 3):
            x, yy = pts[i]; dr = np.array(pts[i + 1]) - pts[i - 1]; dr /= np.hypot(*dr); n = np.array([-dr[1], dr[0]]) * (1 if i % 2 else -1); e = np.array([x, yy]) + (n * .8 + dr * .5) * s * .13; mid = (np.array([x, yy]) + e) / 2; pp = np.array([-(e - [x, yy])[1], (e - [x, yy])[0]]) * .28
            for x0 in (0, -N, N): D.polygon([((x + x0) * 2, yy * 2), ((mid + pp)[0] * 2 + x0 * 2, (mid + pp)[1] * 2), ((e[0] + x0) * 2, e[1] * 2), ((mid - pp)[0] * 2 + x0 * 2, (mid - pp)[1] * 2)], fill=255)
    lines(d, B, col, .85); return pts
for i, (cx, cy, s, f) in enumerate([(90, 960, 300, 1), (560, 965, 250, -1), (760, 955, 340, 1), (1300, 965, 270, -1), (1480, 955, 330, 1), (1980, 965, 250, -1)]):
    P = bough(cx, cy, s, f, hexc('8f7fd8') * .98)
    for t, r in ((23, .155), (15, .125), (9, .165), (4, .105)):
        x, yy = P[t]; q = rng.random() * 6; r = r * s * (.95 + .2 * rng.random()); flower(x, yy, r, q, WHITE, hexc(['ffe3ee', 'fff1d8', 'f3e6ff'][(i + t) % 3]), GOLD, B, ax=1. + .25 * (1024 - yy) / 1024)
for i in range(120):
    x, yy = rng.random() * N, 60 + 820 * rng.random() ** .8; ax = 1 + 1.5 * (1 - yy / 1024) ** 1.5; r = 3.5 + 5 * rng.random(); star(x, yy, r * (1.5 if i % 4 == 0 else 1), 0, GOLD if i % 3 else WHITE, B, ax=ax, k=4 if i % 4 else 5, inn=.32 if i % 4 else .5, al=.9)
for k, (y0, y1, c) in enumerate([(968, 1024, hexc('6b62c6')), (961, 966, GOLD), (1008, 1012, GOLD)]): im[y0:y1] = c
for i in range(64): star((i + .5) / 64 * N, 987, 8.5 if i % 2 else 5, 0, GOLD if i % 2 else hexc('ffd9e4'), B, k=5 if i % 2 else 4, inn=.5 if i % 2 else .35)
ph = a * 20 + .35 * np.sin(a * 3) + .25 * np.sin(y * 9 + a * 5); w = (np.sin(ph) + .22 * np.sin(2 * ph + .6)); dp = sm(0, .55, v)
sh = np.clip(-w, 0, 1.2) ** 1.5 * (.10 + .24 * dp); hi = np.clip(w - .55, 0, 1) * (.05 + .08 * dp); im[0:1024] *= (1 - sh[..., None] * np.array([.80, 1.05, .62])); im[0:1024] += hi[..., None] * np.array([1, .92, .96]); im[0:1024] *= (1 - (.26 * sm(.10, .0, v))[..., None] * np.array([.7, 1, .6]))

# ── 저고리 몸판과 소매
def silk(box):
    w, h = box[2] - box[0], box[3] - box[1]; Y, X = np.mgrid[0:h, 0:w]; b = hexc('fdf5ea') * np.ones((h, w, 3)); im[box[1]:box[3], box[0]:box[2]] = b
    for j in range(-1, h // 58 + 2):
        for i in range(-1, w // 76 + 2): flower(box[0] + i * 76 + (j % 2) * 38 + 14, box[1] + j * 58 + 18, 12.5, rng.random(), hexc('fffaf0'), hexc('f4e3dc'), hexc('f6e6c4'), box, k=5, sh=.75)
def folds(box, F, amt=1.):
    h, w = box[3] - box[1], box[2] - box[0]; V, U = np.meshgrid((np.arange(h) + .5) / h, (np.arange(w) + .5) / w, indexing='ij'); s = np.clip(F(U, V), 0, 1) * amt; im[box[1]:box[3], box[0]:box[2]] *= 1 - s[..., None] * np.array([.17, .24, .10])
B = (0, 1024, 1024, 1536); silk(B)
def F(u, v):
    x = (u - .5) * 2; s = 0
    for d in (1, -1): s = s + gs(x - d * (.50 - .10 * v), .030) * sm(.25, .55, v) * .8 + gs(x - d * (.40 - .22 * v), .016) * sm(.35, .6, v) * sm(1, .7, v) * .8 + gs(x - d * .22 + .05 * v, .012) * sm(.62, .85, v) * .6
    return s + .55 * sm(.93, 1., v) + .45 * gs(v - .20, .06) * gs(x, .5) + .6 * sm(.12, .0, v)
folds(B, F); im[1524:1529, 0:1024] = GOLD
for i in range(26): star((i + .5) / 26 * 1024, 1508, 5.5, 0, hexc('f3a7b8') if i % 2 else GOLD, B, k=5, inn=.5)
B = (1024, 1024, 2048, 1536); silk(B)
def F(u, v):  # u=.5 가 소매 위
    lo = np.abs(u - .5) * 2; s = 0
    for v0, k, w in ((.46, .10, .016), (.53, -.05, .020), (.60, .08, .014), (.40, -.08, .014)): s = s + gs(v - v0 - k * (lo - .5), w) * sm(.25, .8, lo) * .85
    return s + .6 * gs(lo - 1, .12) * sm(.1, .5, v) + .5 * sm(.10, 0, v)
folds(B, F)
c0 = 1024 + int(512 * .845); im[c0:1536, 1024:2048] = hexc('f58aa0'); im[c0 - 7:c0 - 2, 1024:2048] = GOLD; im[c0 + 3:c0 + 5, 1024:2048] = hexc('ffd2d8'); im[1524:1528, 1024:2048] = GOLD
for i in range(13): x = 1024 + (i + .5) / 13 * 1024; flower(x, c0 + 42, 19, i * .7, WHITE, hexc('ffeaf0'), GOLD, B, ax=1.55); star(x + 39, c0 + 42, 6, 0, GOLD, B, ax=1.55, k=4, inn=.35)
for x, y0, r in ((1290, 1385, 40), (1385, 1340, 26), (1235, 1318, 22), (1790, 1385, 40), (1690, 1345, 26), (1845, 1318, 22), (1330, 1290, 14), (1745, 1292, 14)): flower(x, y0, r, x * .1, hexc('ffd3df'), hexc('f7a3ba'), GOLD, B, ax=1.5)
for x, y0 in ((1330, 1412), (1210, 1362), (1430, 1390), (1750, 1415), (1880, 1366), (1640, 1392)): star(x, y0, 7, 0, GOLD, B, ax=1.5)

# ── 레이스
B = (0, 1536, N, 1664); im[1536:1664] = WHITE; X = np.arange(N); Y = np.arange(128); YY, XX = np.meshgrid(Y, X, indexing='ij'); q = (XX % 32) / 32 - .5; s = np.abs(YY - 100 - 9 * np.cos(q * 2 * np.pi)); put(np.clip(3 - s, 0, 1) * .5, hexc('cdbfe6'), B); d = np.hypot(q * 32, YY - 88); put(np.clip(6 - d, 0, 1) * .55, hexc('c9b8e6'), B); d = np.hypot(((XX + 16) % 32) - 16, YY - 70); put(np.clip(3.4 - d, 0, 1) * .5, hexc('c9b8e6'), B); im[1536 + 50:1536 + 53] = hexc('f3b9cf')
im[1700:] = 1
Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).save('../cloth.webp', quality=90, method=6); Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).resize((1024, 1024)).save('/tmp/claude-0/s/540824112828/scratchpad/shots/cloth.png')
