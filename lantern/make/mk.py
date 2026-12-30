# 만화풍 주인공을 빚는 연장: 곡선, 껍질, 머리카락 가닥, 리본, 무게 나누기
import numpy as np
from scipy.interpolate import PchipInterpolator as PC, CubicSpline as CS

def prof(d):
    k = sorted(d); f = PC(k, [d[x] for x in k]); return lambda x: f(np.clip(x, k[0], k[-1]))
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def nz(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def gs(x, s): return np.exp(-.5 * (x / s) ** 2)
def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def mix(a, b, t): t = np.asarray(t)[..., None]; return a * (1 - t) + b * t

class Part:
    def __init__(s, name, mat, V, F, uv=None, col=None, tan=None, line=1., W=None, seg=0):
        s.name, s.mat, s.V, s.F = name, mat, np.asarray(V, float), np.asarray(F, int)
        n = len(s.V); s.uv = np.zeros((n, 2)) if uv is None else np.asarray(uv, float)
        s.col = np.ones((n, 3)) if col is None else (np.tile(np.asarray(col, float), (n, 1)) if np.ndim(col) == 1 else np.asarray(col, float))
        s.tan = np.tile([0., -1, 0], (n, 1)) if tan is None else tan
        s.line = np.full(n, float(line)) if np.ndim(line) == 0 else np.asarray(line, float)
        s.W = W; s.seg = seg; s.N = None
    def normals(s, weld=True):
        if s.N is not None: return s.N
        a, b, c = (s.V[s.F[:, i]] for i in range(3)); fn = np.cross(b - a, c - a)
        N = np.zeros_like(s.V)
        for i in range(3): np.add.at(N, s.F[:, i], fn)
        if weld:
            key = np.round(s.V * 2e5).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
            A = np.zeros((inv.max() + 1, 3)); np.add.at(A, inv, N); N = A[inv]
        s.N = nz(N); return s.N
    def out(s, c):  # 겉이 바깥을 보게
        a, b, d = (s.V[s.F[:, i]] for i in range(3)); fn = np.cross(b - a, d - a)
        if np.sum(fn * ((a + b + d) / 3 - np.asarray(c))) < 0: s.F = s.F[:, ::-1]
        return s

def quads(nv, nu):
    i, j = np.meshgrid(np.arange(nv - 1), np.arange(nu - 1), indexing='ij'); a = (i * nu + j).ravel(); b = a + 1; c = a + nu; d = c + 1
    return np.concatenate([np.stack([a, b, d], 1), np.stack([a, d, c], 1)])

def shell(name, mat, P, uvr=(0, 0, 1, 1), col=None, line=1., W=None, out=None, tan=None, us=None, vs=None):
    """P: (nv, nu, 3) 격자. nu의 처음과 끝이 같은 자리면 통처럼 이어짐"""
    nv, nu = P.shape[:2]; u = np.linspace(0, 1, nu) if us is None else us; v = np.linspace(0, 1, nv) if vs is None else vs
    U, VV = np.meshgrid(u, v); uv = np.stack([uvr[0] + U * (uvr[2] - uvr[0]), uvr[1] + VV * (uvr[3] - uvr[1])], -1).reshape(-1, 2)
    if tan is None:
        T = np.gradient(P, axis=0); tan = nz(T.reshape(-1, 3))
    if col is not None and np.ndim(col) == 3: col = col.reshape(-1, 3)
    F = quads(nv, nu); V = P.reshape(-1, 3)
    ar = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1); F = F[ar > 1e-12]
    p = Part(name, mat, V, F, uv, col, tan, line if np.ndim(line) == 0 else np.asarray(line).reshape(-1), W)
    if out is None: out = V.mean(0)
    return p.out(out)

def curve(pts, n, dens=None):
    pts = np.asarray(pts, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1) ** .75)]; d /= d[-1]
    f = CS(d, pts, bc_type='natural') if len(pts) > 2 else (lambda t: pts[0] + (pts[1] - pts[0]) * np.asarray(t)[..., None])
    t = np.linspace(0, 1, n) if dens is None else dens
    C = f(t); T = nz(np.gradient(C, axis=0)); return C, T, t

def lock(name, pts, w, col, hub, h=.42, n=16, m=10, twist=0., curv=.6, tipcol=None, uvr=(0, 0, 1, 1), W=None, mat='hair', line=1., under=.45, ridge=0., root=.55, peak=.38, R=.85):
    """머리카락 한 가닥: 납작한 물방울 단면을 곡선 따라 밀고 끝을 뾰족하게"""
    t = np.linspace(0, 1, n) ** .92; t = 1 - (1 - t) ** 1.12; t[0], t[-1] = 0, 1
    C, T, t = curve(pts, n, t)
    prf = np.where(t < peak, root + (1 - root) * np.sin(np.clip(t / peak, 0, 1) * np.pi / 2), np.cos(np.clip((t - peak) / (1 - peak), 0, 1) * np.pi / 2) ** .8)
    ww = np.asarray(w if np.ndim(w) else w) * prf
    hub = np.asarray(hub, float); N = C - (hub if hub.ndim == 2 else hub[None]); N = nz(N - np.sum(N * T, 1, keepdims=True) * T); B = nz(np.cross(T, N))
    if np.ndim(twist) or twist:
        a = np.asarray(twist) * t; ca, sa = np.cos(a)[:, None], np.sin(a)[:, None]; N, B = N * ca + B * sa, B * ca - N * sa
    f = np.linspace(0, 2 * np.pi, m + 1); cx, sy = np.cos(f), np.sin(f); up = np.where(sy > 0, np.abs(sy) ** .9, 0) * (1 + ridge * np.cos(f * 3)); dn = np.where(sy < 0, sy, 0) * under
    X = ww[:, None] * cx[None]; Y = ww[:, None] * h * (up + dn)[None] - curv * X ** 2 / R
    P = C[:, None] + B[:, None] * X[..., None] + N[:, None] * Y[..., None]
    u = (1 - cx) / 2; c0 = np.asarray(col, float); c1 = c0 if tipcol is None else np.asarray(tipcol, float)
    cc = mix(c0[None], c1[None], sm(.35, 1, t))[:, None].repeat(m + 1, 1)
    cc = cc * np.where(sy < -.05, .72, 1.)[None, :, None]
    tan = np.repeat(T[:, None], m + 1, 1).reshape(-1, 3)
    p = shell(name, mat, P, uvr, cc, line * np.clip(np.sin(np.clip(t, 0.02, 1) * np.pi) ** .4 * 1.05, .25, 1)[:, None].repeat(m + 1, 1), W, tan=tan, us=u, vs=t)
    a = P.mean(1)[:, None]; F = p.F; q = p.V  # 겉면 방향은 가운데 줄에서 바깥으로
    cen = np.repeat(C, m + 1, 0); fn = np.cross(q[F[:, 1]] - q[F[:, 0]], q[F[:, 2]] - q[F[:, 0]])
    g = np.sum(fn * (q[F].mean(1) - cen[F].mean(1)))
    if g < 0: p.F = F[:, ::-1]
    p.path = (C, T, t); return p

def tube(name, mat, pts, r, col, n=12, m=10, W=None, line=1., flat=1., up=(0, 0, 1), caps=True, uvr=(0, 0, 0, 0)):
    C, T, t = curve(pts, n); r = np.asarray([r(x) for x in t]) if callable(r) else np.full(n, r)
    if caps: r = r * np.sqrt(np.clip(1 - np.clip(1 - t / .04, 0, 1) ** 2, 0, 1)) * np.sqrt(np.clip(1 - np.clip(1 - (1 - t) / .04, 0, 1) ** 2, 0, 1))
    N = np.asarray(up, float)[None] - np.sum(np.asarray(up)[None] * T, 1, keepdims=True) * T; N = nz(N); B = np.cross(T, N)
    f = np.linspace(0, 2 * np.pi, m + 1)
    P = C[:, None] + (B[:, None] * np.cos(f)[None, :, None] + N[:, None] * np.sin(f)[None, :, None] * flat) * r[:, None, None]
    p = shell(name, mat, P, uvr, None if col is None else np.tile(np.asarray(col, float), (n * (m + 1), 1)), line, W)
    fn = np.cross(p.V[p.F[:, 1]] - p.V[p.F[:, 0]], p.V[p.F[:, 2]] - p.V[p.F[:, 0]]); cen = np.repeat(C, m + 1, 0)
    if np.sum(fn * (p.V[p.F].mean(1) - cen[p.F].mean(1))) < 0: p.F = p.F[:, ::-1]
    return p

def band(name, mat, C, side, nor, w, th, col, uvr=(0, 0, 0, 0), W=None, line=.7, m=8, us=None):
    """얇은 띠(리본, 깃): 가운데 줄 C, 옆 방향 side, 위 방향 nor"""
    n = len(C); w = np.broadcast_to(w, n); th = np.broadcast_to(th, n); f = np.linspace(0, 2 * np.pi, m + 1)
    cx = np.sign(np.cos(f)) * np.abs(np.cos(f)) ** .55; sy = np.sin(f)
    P = C[:, None] + side[:, None] * (w[:, None] * cx[None])[..., None] + nor[:, None] * (th[:, None] * sy[None])[..., None]
    u = (1 - cx) / 2; cc = np.asarray(col, float)
    cc = np.tile(cc, (n * (m + 1), 1)) if cc.ndim == 1 else cc[:, None].repeat(m + 1, 1).reshape(-1, 3)
    p = shell(name, mat, P, uvr, cc, line, W, us=u); cen = np.repeat(C, m + 1, 0); F = p.F
    if np.sum(np.cross(p.V[F[:, 1]] - p.V[F[:, 0]], p.V[F[:, 2]] - p.V[F[:, 0]]) * (p.V[F].mean(1) - cen[F].mean(1))) < 0: p.F = F[:, ::-1]
    return p

def blob(name, mat, sdf, lo, hi, step, col, keep=.35, W=None, line=1.):
    """부드럽게 이어 붙인 덩어리(손)를 껍질로"""
    from skimage.measure import marching_cubes; import fast_simplification as fs
    ax = [np.arange(lo[i], hi[i], step) for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1)
    V, F, _, _ = marching_cubes(sdf(G), 0.); V = V * step + np.asarray(lo)
    V, F = fs.simplify(V.astype(np.float32), F.astype(np.uint32), target_reduction=1 - keep); V = V.astype(float); e = step * .5
    p = Part(name, mat, V, F, None, col, None, line, W)
    N = np.stack([sdf(V + np.eye(3)[i] * e) - sdf(V - np.eye(3)[i] * e) for i in range(3)], -1); p.N = nz(N)
    a, b, c = (V[p.F[:, i]] for i in range(3))
    if np.sum(np.cross(b - a, c - a) * p.N[p.F[:, 0]]) < 0: p.F = p.F[:, ::-1]
    return p
def cap(P, a, b, ra, rb=None):
    rb = ra if rb is None else rb; a, b = np.asarray(a, float), np.asarray(b, float); ab = b - a; h = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(P - a - h[..., None] * ab, axis=-1) - (ra + (rb - ra) * h)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
