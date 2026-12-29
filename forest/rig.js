// 뼈대가 든 캐릭터: chars.js(주인공)와 bodies/*.js(동물·옷)를 풀어 SkinnedMesh로 만들고, 움직임에 맞춰 스스로 걷고 깜빡이고 귀와 꼬리를 흔든다.
import * as THREE from './vendor/three.module.min.js';
import { CHARS, COATS, TURNS, DATA, SIZE } from './chars.js';

/* 작은 압축 풀기 (deflate) */
function inflate(src, size) {
  const out = new Uint8Array(size); let p = 0, b = 0, n = 0, o = 0; const need = k => { while (n < k) { b |= (src[p++] | 0) << n; n += 8; } }, bits = k => { need(k); const v = b & ((1 << k) - 1); b >>>= k; n -= k; return v; };
  const table = L => { const c = new Uint16Array(17), x = new Uint16Array(17), T = new Uint16Array(32768); for (const l of L) c[l]++; c[0] = 0; for (let i = 1; i < 16; i++) x[i] = (x[i - 1] + c[i - 1]) << 1; L.forEach((l, s) => { if (!l) return; let k = x[l]++, r = 0; for (let i = 0; i < l; i++) { r = (r << 1) | (k & 1); k >>= 1; } for (; r < 32768; r += 1 << l) T[r] = (s << 4) | l; }); return T; };
  const sym = T => { need(15); const v = T[b & 32767]; b >>>= v & 15; n -= v & 15; return v >> 4; }, LB = [], LX = [], DB = [], DX = []; for (let i = 0, v = 3; i < 28; i++) { LX[i] = i < 8 ? 0 : (i >> 2) - 1; LB[i] = v; v += 1 << LX[i]; } LB[28] = 258; LX[28] = 0; for (let i = 0, v = 1; i < 30; i++) { DX[i] = i < 4 ? 0 : (i >> 1) - 1; DB[i] = v; v += 1 << DX[i]; }
  for (let last = 0; !last;) {
    last = bits(1); const type = bits(2); if (!type) { bits(n & 7); const l = bits(16); bits(16); for (let i = 0; i < l; i++) out[o++] = bits(8); continue; }
    let A, B; if (type === 1) { A = table(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)); B = table(Array(30).fill(5)); }
    else { const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, cl = Array(19).fill(0); for (let i = 0; i < nc; i++) cl[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3); const T = table(cl), L = []; while (L.length < nl + nd) { const s = sym(T); if (s < 16) L.push(s); else { const v = s === 16 ? L.at(-1) : 0; for (let k = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); k--;) L.push(v); } } A = table(L.slice(0, nl)); B = table(L.slice(nl)); }
    for (;;) { const s = sym(A); if (s < 256) out[o++] = s; else if (s === 256) break; else { let l = LB[s - 257] + bits(LX[s - 257]); const q = sym(B), d = DB[q] + bits(DX[q]); for (; l--; o++) out[o] = out[o - d]; } }
  }
  return out;
}
const bytes = d => { const s = atob(d), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return b; };
export const unpack = (d, n) => inflate(bytes(d), n);
// 노는 중에 받아 온 것은 브라우저가 뒤에서 풀게 한다. 못 하는 브라우저에서는 여기서 푼다
export async function unzip(d, n) { const b = bytes(d); try { const r = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); if (r.length === n) return r; } catch { } return inflate(b, n); }
 const RAW = unpack(DATA, SIZE), cache = {}, _v = new THREE.Vector3(), own = (T, r) => { for (const k in T) if (!Array.isArray(T[k])) T[k].raw = r; };
[CHARS, COATS, TURNS].forEach(T => own(T, RAW));
/* 동물과 옷의 모양은 하나씩 따로 받아 온다. 받아 온 것은 다시 받지 않고, 못 받으면 false. 한 번 못 받은 주소를 기억하는 브라우저가 있어 다시 할 때는 주소를 조금 바꾼다 */
const got = {}, tries = {}; export const waits = [];
export const grab = p => import(`./${p}.js${tries[p] ? '?' + tries[p] : ''}`).catch(e => { tries[p] = (tries[p] || 0) + 1; throw e; });
export const loaded = L => L.every(k => got[k]?.ok);
export function need(L) { return Promise.all(L.map(k => { if (got[k]) return got[k].wait; const q = got[k] = {}; q.wait = grab('bodies/' + k).then(async ({ C, V, SIZE, DATA }) => { const r = await unzip(DATA, SIZE); own(C, r); own(V, r); Object.assign(CHARS, C); Object.assign(COATS, V); return q.ok = true; }).catch(() => { delete got[k]; return false; }); waits.push(q.wait); return q.wait; })).then(r => r.every(Boolean)); }
// 눌러 담은 숫자를 풀기: 위치, 방향, 색(제곱해서 1.3배), 뼈 번호와 힘, 바꿀 수 있는 색 번호. 모두 앞 꼭짓점과의 차이로 적혀 있다.
export function raw(k) {
  if (cache[k]) return cache[k]; const d = CHARS[k], RAW = d.raw, n = d.n, t = d.t * 3; let o = d.o; const p = new Float32Array(n * 3), nn = new Float32Array(n * 3), c = new Float32Array(n * 3), w = new Float32Array(n * 4), si = new Uint8Array(n * 4), cls = new Uint8Array(n), f = new Uint16Array(t);
  for (let a = 0; a < 3; a++) for (let i = 0, v = 0, q = o + a * n; i < n; i++) { const z = RAW[q + i] | RAW[q + n * 3 + i] << 8; v += (z >> 1) ^ -(z & 1); p[i * 3 + a] = v * d.s; } o += n * 6;
  const row = (out, m, fn) => { for (let a = 0; a < m; a++) for (let i = 0, v = 0; i < n; i++) { v = (v + RAW[o++]) & 255; out[i * m + a] = fn(v); } };
  row(nn, 3, v => (v > 127 ? v - 256 : v) / 60); row(c, 3, v => (v / 127) ** 2 * 1.3); row(si, 4, v => v); row(w, 4, v => v / 30); row(cls, 1, v => v); for (let i = 0, h = 0; i < t; i++) { const v = h - (RAW[o + i] | RAW[o + t + i] << 8); f[i] = v; if (v === h) h++; }
  return cache[k] = { p, n: nn, c, si, w, cls, f, b: d.b };
}
// 여러 조각을 한 몸으로. pal[번호] = 바꿀 색
export function geo(keys, pal, cut) {
  const R = keys.map(k => { const q = raw(k), y = cut?.(k); if (!y) return q; const f = []; for (let i = 0; i < q.f.length; i += 3) if (Math.max(q.p[q.f[i] * 3 + 1], q.p[q.f[i + 1] * 3 + 1], q.p[q.f[i + 2] * 3 + 1]) < y) f.push(q.f[i], q.f[i + 1], q.f[i + 2]); return { ...q, f }; }), n = R.reduce((a, r) => a + r.p.length / 3, 0), t = R.reduce((a, r) => a + r.f.length, 0), g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), nn = new Float32Array(n * 3), c = new Float32Array(n * 3), si = new Uint8Array(n * 4), w = new Float32Array(n * 4), f = new (n > 65535 ? Uint32Array : Uint16Array)(t); let a = 0, b = 0;
  R.forEach((r, k) => { p.set(r.p, a * 3); nn.set(r.n, a * 3); c.set(r.c, a * 3); si.set(r.si, a * 4); w.set(r.w, a * 4); for (let i = 0; i < r.f.length; i++) f[b + i] = r.f[i] + a; const m = r.p.length / 3; if (pal) for (let i = 0; i < m; i++) { const q = pal(keys[k], r.cls[i]); if (q) for (let x = 0; x < 3; x++) c[(a + i) * 3 + x] *= q[x]; } a += m; b += r.f.length; });
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); g.setIndex(new THREE.BufferAttribute(f, 1)); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.25; return g;
}
export function rigged(g, bones, mat) {
  const B = bones.map(([name, , x, y, z]) => { const b = new THREE.Bone(); b.name = name; b.userData.at = new THREE.Vector3(x, y, z); return b; }); bones.forEach(([, pi], i) => { B[i].position.copy(B[i].userData.at); if (pi >= 0) { B[i].position.sub(B[pi].userData.at); B[pi].add(B[i]); } B[i].userData.p0 = B[i].position.clone(); });
  const m = new THREE.SkinnedMesh(g, mat); m.add(B[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B)); m.boundingSphere = g.boundingSphere; m.castShadow = true; m.bones = Object.fromEntries(B.map(b => [b.name, b])); return m;
}

/* 스스로 움직이기: 그려질 때마다 지난번 자리와 견줘 얼마나 빨리 가는지 알아낸다 */
export const clock = { t: 0 };
const GAIT = { duck: 'waddle', penguin: 'waddle', hamster: 'waddle', squirrel: 'waddle', bear: 'waddle', seal: 'flop', rabbit: 'hop' };
export function live(m, kind) {
  const s = { x: 0, y: 0, z: 0, t: -1, ph: Math.random() * 6, sp: 0, up: 0, blink: 1 + Math.random() * 4, o: Math.random() * 9, tw: 0 }; m.userData.live = s;
  m.onBeforeRender = () => { const t = clock.t; if (s.off || t === s.t) return; const dt = Math.min(.1, Math.max(.001, t - s.t)); m.getWorldPosition(_v); if (s.t < 0) { s.x = _v.x; s.y = _v.y; s.z = _v.z; } let v = Math.hypot(_v.x - s.x, _v.z - s.z) / dt; if (v > 25) v = 0; const vy = (_v.y - s.y) / dt; s.x = _v.x; s.y = _v.y; s.z = _v.z; const q = Math.min(1, dt * 10); s.sp += (v - s.sp) * q; s.up += (Math.max(-3, Math.min(3, vy)) - s.up) * q; s.t = t; s.ph += dt * (4 + Math.min(4.6, s.sp) * 3.4); s.still = s.sp < .25 && Math.abs(s.up) < .4 ? (s.still || 0) + dt : 0; const rest = (o, on) => Math.max(0, Math.min(1, (o || 0) + (on ? dt * 2.2 : -dt * 5))); if (kind === 'cat') s.wave = rest(s.wave, s.still > .6 && Math.sin((t + s.o) * .8) > -.1); m.userData.coat?.move(s.sp > .25); pose(m.bones, kind, t + s.o, s.ph, Math.min(1, s.sp / 2.2), s.up, s, dt); };
  return m;
}
export function blink(b, s, dt) { s.blink -= dt; if (s.blink < 0) s.blink = 2 + Math.random() * 4; const k = s.blink < .16 ? Math.max(.08, Math.abs(s.blink - .08) / .08) : 1; if (b.eyeL) b.eyeL.scale.y = b.eyeR.scale.y = k; }
/* 다리 하나: 앞뒤로 조금 흔들고, 앞으로 나갈 때는 들어 올린다 */
const step = (b, ph, w, sw, up) => { if (!b) return; const p = b.userData.p0; b.rotation.set(-Math.sin(ph) * sw * w, 0, 0); b.position.set(p.x, p.y + Math.max(0, Math.cos(ph)) * up * w, p.z + Math.sin(ph) * .03 * w); };
export function pose(b, kind, t, ph, w, up, s, dt) {
  const S = Math.sin, C = Math.cos, g = GAIT[kind], idle = 1 - w, br = S(t * 2.1); blink(b, s, dt); s.tw -= dt; if (s.tw < -.5) s.tw = 2 + Math.random() * 5; const tw = s.tw < 0 ? S(s.tw * 25) * .35 : 0;
  const set = (n, x, y, z) => b[n]?.rotation.set(x, y, z), body = b.body, y0 = body.userData.p0.y;
  if (kind === 'cloud') { body.scale.set(1 + br * .02, 1 - br * .025, 1); set('puffL', 0, 0, S(t * 1.7) * .08); set('puffR', 0, 0, -S(t * 1.7 + .6) * .08); b.top.position.y = b.top.userData.p0.y + S(t * 1.7 + 1) * .025; return; }
  if (kind === 'tree') { set('top', S(t * .7) * .012, 0, S(t * .9) * .02); set('puffL', 0, 0, S(t * 1.1) * .03); set('puffR', 0, 0, S(t * 1.1 + 1) * .03); return; }
  body.scale.set(1 - br * .008 * idle, 1 + br * .016 * idle, 1 - br * .008 * idle);
  if (g === 'waddle') { body.position.y = y0 + Math.abs(S(ph)) * .035 * w; set('body', w * .06, 0, S(ph) * .13 * w); step(b.legL, ph, w, .4, .05); step(b.legR, ph + Math.PI, w, .4, .05); const f = Math.max(0, Math.abs(up) - .5) * .4, wb = kind === 'duck' ? -.02 : .1; set('wingL', 0, 0, wb + Math.abs(S(t * 3)) * .1 * idle + (.25 + .2 * S(ph * 2)) * w + f * (1 + S(t * 30) * .5)); set('wingR', 0, 0, -wb - Math.abs(S(t * 3)) * .1 * idle - (.25 + .2 * S(ph * 2)) * w - f * (1 + S(t * 30) * .5)); const aw = kind === 'bear' ? .4 : .13, ai = kind === 'bear' ? .08 : .05; /* 다람쥐와 햄스터는 두 손을 배에 모으고 있어서 조금만 흔든다 */ set('armL', S(ph) * aw * w + S(t * 5) * ai * idle, 0, 0); set('armR', -S(ph) * aw * w + S(t * 5 + 1) * ai * idle, 0, 0); }
  else if (g === 'flop') { const q = S(ph * .9); body.position.y = y0 + Math.max(0, q) * .07 * w; set('body', -q * .13 * w, 0, 0); set('wingL', 0, q * .5 * w, .1 * br * idle - .2 * w * q); set('wingR', 0, -q * .5 * w, -.1 * br * idle + .2 * w * q); }
  else if (g === 'hop') { const q = S(ph); body.position.y = y0 + Math.max(0, q) * .13 * w; set('body', -C(ph) * .16 * w, 0, 0); step(b.legFL, ph, w, .3, .03); step(b.legFR, ph + .25, w, .3, .03); step(b.legBL, ph + Math.PI, w, .34, .02); step(b.legBR, ph + Math.PI + .25, w, .34, .02); }
  else { body.position.y = y0 + Math.abs(S(ph)) * .04 * w; set('body', S(ph * 2) * .025 * w, 0, S(ph) * .04 * w); step(b.legFL, ph + Math.PI, w, .31, .05); step(b.legBR, ph + Math.PI, w, .31, .05); step(b.legFR, ph, w, .31, .05); step(b.legBL, ph, w, .31, .05); }
  const nod = kind === 'cat' ? Math.max(0, Math.min(1, s.wave ?? 0)) : 0;      /* 고양이는 가만히 있으면 고개를 갸우뚱한다 */
  const tall = kind === 'rabbit' ? 1.7 : kind === 'puppy' ? 1.5 : 1, lift = Math.max(-1, Math.min(1, up * .35)), fl = (kind === 'puppy' ? .45 : .2) * -lift;
  set('head', S(ph * 2 + 1) * .05 * w + S(t * 1.3) * .025 * idle - lift * .12, S(t * .57) * S(t * .31) * .28 * idle, S(t * .8) * .045 * idle + nod * nod * (3 - 2 * nod) * .13); set('earL', (S(ph * 2) * .1 * w + .02 * br) * tall, 0, -fl * 0 + (kind === 'puppy' ? lift * -.5 : 0) + tw); set('earR', (S(ph * 2 + .4) * .1 * w + .02 * br) * tall, 0, (kind === 'puppy' ? lift * .5 : 0) - (s.tw < -.2 ? tw : 0));
  const wag = kind === 'puppy' ? 9 : kind === 'cat' ? 1.6 : 3.5, wa = kind === 'puppy' ? .55 : kind === 'squirrel' ? .07 : .28; set('tail', 0, S(t * wag) * wa, kind === 'squirrel' ? S(t * 1.8) * .05 : 0); set('tail2', kind === 'squirrel' ? S(t * 1.8 + .7) * .05 : 0, S(t * wag - .8) * wa, 0); set('tail3', S(t * 1.8 + 1.4) * .06, 0, 0); set('tuft', S(t * 4) * .15, 0, S(ph) * .2 * w);
}

/* 주인공: 걷기, 던지기, 만세, 머리카락과 치마와 날개의 출렁임 */
export function poseHero(m, t, speed, throwT = 0, cheer = 0) {
  const S = Math.sin, b = m.b, q = m.s, dt = Math.min(.1, Math.max(.001, t - (q.t ?? t))); q.t = t; const go = Math.min(8, Math.abs(speed)), ph = q.ph = (q.ph || 0) + dt * (3.5 + 1.8 * go), run = .62 + .035 * go; q.w += (Math.min(1, speed / 5) - q.w) * Math.min(1, dt * 12); m.m.userData.coat?.move(q.w > .06 || throwT > 0 || cheer); const w = q.w, i = 1 - w, s = S(ph), hop = cheer ? Math.abs(S(t * 6)) * .28 : Math.abs(s) * .06 * w, set = (n, x, y, z) => b[n].rotation.set(x, y, z);
  const v = (hop - q.y) / dt; q.y = hop; q.v += (Math.max(-2, Math.min(2, v)) - q.v) * Math.min(1, dt * 9); const lift = q.v * -.16; blink(b, q, dt);
  b.body.position.y = b.body.userData.p0.y + hop; set('body', w * .07, 0, S(ph) * .035 * w + S(t * 1.6) * .008 * i); set('chest', 0, s * .09 * w, 0); b.chest.scale.set(1, 1, 1); b.chest.position.y = b.chest.userData.p0.y + S(t * 2.2) * .0035;
  set('head', -w * .04 + S(t * 1.7) * .02 * i, S(t * .5) * S(t * .23) * .22 * i - s * .06 * w, S(t * (w > .3 ? 5.5 : 1.3)) * .035);
  set('legL', s * run * w, 0, 0); set('legR', -s * run * w, 0, 0); set('footL', Math.max(0, S(ph - .9)) * .6 * w, 0, 0); set('footR', Math.max(0, -S(ph - .9)) * .6 * w, 0, 0); const air = Math.cos(ph) * .07 * w; b.legL.position.y = b.legL.userData.p0.y + Math.max(0, -air); b.legR.position.y = b.legR.userData.p0.y + Math.max(0, air);
  const sw = S(t * 2) * .035 * i; set('armL', -s * .75 * w, 0, sw + w * .08); set('armR', s * .75 * w, 0, -sw - w * .08); set('foreL', -.35 * w, 0, 0); set('foreR', -.35 * w, 0, 0);
  if (throwT > 0) { set('armL', -2.5 + (1 - throwT) * 2, 0, -.1); set('foreL', -.5 * throwT, 0, 0); b.chest.rotation.y = -.25 * throwT; }
  if (cheer) { const c = S(t * 9) * .16; set('armL', 0, 0, 1.95 + c); set('armR', 0, 0, -1.95 - c); set('foreL', 0, 0, .25); set('foreR', 0, 0, -.25); }
  const h = S(ph + .9) * .1 * w, id = S(t * 2.1) * .025; set('hairL', w * .22, 0, id + h + lift); set('hairR', w * .22, 0, -id + h - lift); set('hairB', w * .3 + lift * .6 + id, 0, h * 1.2); set('hat', S(ph * 2) * .012 * w, 0, 0);
  set('skirt', w * .05 + id * .3, s * .05 * w, S(ph + .5) * .035 * w); set('cape', .04 + w * (.42 + S(t * 13) * .08) + Math.max(0, -lift) + id, 0, h * .5); const f = S(t * (w > .3 || cheer ? 14 : 5)) * (w > .3 || cheer ? .35 : .16); set('wingL', 0, .22 + f, 0); set('wingR', 0, -.22 - f, 0);
}

/* 서 있으면 발바닥이 땅에 닿게 올린다. 앉거나 눕거나 탈 때는 엉덩이 높이로 맞춰 두었으니 그대로 둔다 */
export function soles(m) { const b = m.b, sit = Math.max(Math.min(1, Math.max(0, Math.min(-b.legL.rotation.x, -b.legR.rotation.x) / .85)), Math.min(1, Math.abs(m.g.rotation.x) / .5)); m.g.position.y += .138 * m.g.scale.y * (1 - sit); }

/* 주인공이 입을 그림 고르기: 그려 준 그림과 똑같이 입었으면 그 그림을 통째로, 섞어 입었으면 그림마다 필요한 조각만 가져온다 */
export const PIC = { bag: 'h_bag', cape: 'h_cape', bee: 'h_bee', butterfly: 'h_butterfly', long: 'h_long', pony: 'h_pony', bob: 'h_bob', bun: 'h_bun', curl: 'h_curl', ribbon: 'h_ribbon', straw: 'h_straw', beret: 'h_beret', bunny: 'h_bunny', wreath: 'h_wreath', wizard: 'h_wizard', crown: 'h_crown', fairy: 'h_fairy', gown: 'h_gown', overall: 'h_overall', hanbok: 'h_hanbok', rain: 'h_rain' };
/* 섞어 입기: 몸은 그림 하나(main)를 통째로 쓰고, 머리·모자·등에 멘 것은 다른 그림에서 빌려 와 그 몸에 맞춘다.
   FIT = 그림마다 [얼굴, 머리 위, 몸통]을 기본 소녀에 맞추는 크기(옆, 위, 앞)와 옮기기(위, 앞) */
const FIT = { bag: [[.964, .989, .978, .04, -.051], [.881, .967, .955, .064, -.04], [1.048, 1.009, .904, .025, .006]], bee: [[.85, .971, .94, .055, -.018], [.88, .981, .927, .025, -.01], [.962, 1.009, .9, -.01, .007]], beret: [[.914, .968, .992, .068, -.031], [.887, 1.026, .943, -.013, -.021], [.973, .989, .905, .002, .003]], bob: [[.939, .987, .914, .04, -.033], [.877, 1.008, .906, .009, -.031], [1.055, 1.025, .941, .007, .009]], bun: [[.982, .978, 1, .064, -.029], [.904, .996, .912, .018, -.007], [1.059, 1.008, .941, .009, .004]], bunny: [[.963, .978, .993, .076, .006], [.955, 1.044, .988, -.008, .007], [1.008, 1.02, .934, -.009, .005]], butterfly: [[.93, .973, .961, .079, -.029], [.923, .992, .956, .047, -.024], [.995, 1.011, .9, .003, -.006]], cape: [[.894, .989, .955, .057, -.049], [.868, .974, .941, .059, -.044], [1.041, .994, .874, .024, -.02]], crown: [[.876, .962, .945, .045, -.009], [.846, .97, .943, .031, -.006], [1.023, .996, .902, -.004, .032]], curl: [[1.023, .98, .929, .068, -.027], [.993, .951, .903, .095, -.015], [1.057, 1.015, .917, .016, .019]], fairy: [[1.003, .98, .987, .071, -.005], [.93, .972, .98, .075, -0], [1, 1, 1, 0, .005]], gown: [[.982, .99, 1.001, .04, .01], [.937, 1.018, .982, .004, .012], [1, 1, 1, 0, .026]], hanbok: [[.985, .978, .995, .065, .039], [.988, 1.005, 1.069, .019, .017], [1, 1, 1, 0, .037]], long: [[1.014, .968, .942, .05, -.013], [.945, .977, .94, .036, -.006], [1.019, 1.05, .906, .028, -.012]], overall: [[.92, .986, .965, .055, .002], [.875, .961, .91, .052, .014], [1, 1, 1, 0, .02]], pony: [[.95, .993, .971, .036, -.047], [.886, .965, .923, .07, -.034], [1.081, 1.006, .949, .017, .012]], rain: [[1.028, 1.023, 1.011, .04, -.019], [1.041, .989, .997, .07, -.013], [1, 1, 1, 0, .009]], ribbon: [[.955, 1.019, .944, .035, -.016], [.95, 1.008, .934, .04, -.011], [1.043, 1.028, .926, .017, .01]], straw: [[.866, .966, .958, .058, -.015], [.861, 1.011, .948, -.003, -.016], [.998, .986, .924, .005, .033]], wizard: [[.885, .986, .964, .038, -.013], [.882, 1.028, 1.003, -.02, -.03], [.949, .963, .9, .008, .007]], wreath: [[.913, .957, .969, .081, -.006], [.891, .983, .961, .028, -.003], [1.02, 1.011, .917, -.007, .014]] };
const then = (a, b) => [a[0] * b[0], a[1] * b[1], a[2] * b[2], a[3] * b[1] + b[3], a[4] * b[2] + b[4]], undo = a => [1 / a[0], 1 / a[1], 1 / a[2], -a[3] / a[1], -a[4] / a[2]], fitTo = (src, to, g) => then(FIT[src.slice(2)]?.[g] || [1, 1, 1, 0, 0], undo(FIT[to.slice(2)]?.[g] || [1, 1, 1, 0, 0]));
/* 얼굴 하나를 그 그림의 머리에 맞추기 (how = 그 머리를 다른 몸에 얹을 때) */
export const faceFit = (k, how) => { const f = undo(FIT[k.split(':')[0].slice(2)]?.[0] || [1, 1, 1, 0, 0]); return how ? then(f, how) : f; };
/* 머리띠처럼 머리에 딱 얹히는 것: [무엇]: { 머리: 그 머리 겉면에 얹히는 크기와 자리 } (gown = 작은 왕관, bee = 더듬이) */
const BAND = { ribbon: { bob: [1.09, 1.013, 1.003, .08, .028], long: [1.065, 1.005, 1.002, .057, .021], pony: [1.041, 1.006, 1.001, .065, .022], bun: [1.066, 1.002, 1.001, .067, .021], curl: [1.004, 1.015, 1.003, .011, .015], overall: [1.09, .999, 1, .079, .017] },
  bunny: { bob: [1.183, 1.009, 1, .095, -.004], long: [1.102, .992, .999, .091, .007], pony: [1.11, .998, 1.001, .089, .004], bun: [1.127, .996, 1, .091, .004], curl: [1.053, 1.014, 1.001, .035, 0], overall: [1.21, 1, 1, .094, -.004] },
  wreath: { bob: [1.038, 1.003, 1.031, .027, .02], long: [1.025, .996, .987, .006, -.003], pony: [1.025, .993, .985, .027, .026], bun: [.987, .993, .979, .012, .024], curl: [.921, .992, .996, .001, .017], overall: [1.071, .999, 1.001, .009, -.025] },
  gown: { bob: [.981, 1.02, 1.006, .067, .031], long: [.956, 1.011, 1.004, .045, .023], pony: [.925, 1.008, 1.002, .06, .026], bun: [.96, 1.007, 1.002, .053, .023], curl: [.884, 1.014, 1.006, .009, .013] },
  bee: { bob: [1.005, 1.008, 1.001, .038, .009], long: [.965, 1.005, 1.001, .009, .009], pony: [.967, 1.006, 1.001, .017, .008], bun: [.972, 1.004, 1.001, .019, .008], curl: [.872, 1.011, 1.001, -.023, .005], overall: [1.042, 1.002, 1.001, .028, .005], hanbok: [.991, .997, 1, -.013, .001], gown: [1.012, .993, 1, -.023, -.002], fairy: [.985, .993, 1, -.005, .001], hero: [.909, 1.002, 1, .011, .008] } };
const BRIM = { straw: [1.293, .25], wizard: [1.31, .218], beret: [1.487, .226] };
/* 날개는 몸 그림에 넣지 않고 따로 단다 (wings.js). 꿀벌은 더듬이만 그림에서 가져온다 */
const WING = /^(bee|butterfly)$/, OLD = /^(bag|cape|bee|butterfly)$/;      // 그림에 있던 네 가지. 나머지 등 장식은 backs.js가 몸에 따로 단다
export function mixOf(L) {
  const hat = L.hat || 'none', back = OLD.test(L.back) ? L.back : 'none', out = L.outfit || 'dress', hair = L.hair || 'twin', fly = WING.test(back), own = out === 'overall' && hair === 'bob', O = out !== 'dress' && PIC[out], H = hair !== 'twin' && !own && PIC[hair], A = hat !== 'none' && PIC[hat], B = back !== 'none' && !fly && PIC[back], main = O || H || A || 'hero';
  const hood = out === 'rain' && !A && hair === 'twin', S = H || (own || hood ? O : A || (out === 'overall' ? 'hero' : main)), feel = back === 'bee' && !A && !hood && PIC.bee, src = [...new Set([main, S, A, B, feel].filter(Boolean))];      // S = 머리카락을 가져올 그림
  return { main, base: S === 'hero', src: src.filter(k => k !== 'hero'), parts() {
    const R = [], all = l => Object.keys(TURNS).filter(k => l === 'hero' ? /^hero_/.test(k) : k.startsWith(l + ':')), nm = k => k.replace(/^hero_|^.*:/, ''), seat = l => BAND[l.slice(2)]?.[S.replace('h_', '')] || fitTo(l, S, 1), top = l => l === S ? head : head ? then(seat(l), head) : seat(l), head = S === main ? null : fitTo(S, main, 0), brim = A && S !== A && (hat !== 'beret' || hair === 'bun') && BRIM[hat], q = brim && top(A), hide = brim && [q[1] * (brim[0] - brim[1] * q[4] / q[2]) + q[3], brim[1] * q[1] / q[2]], take = (l, re, how, near, cut, bare) => { for (const k of all(l)) if (re.test(nm(k))) R.push([k, (how || cut || bare) && { how, near, cut, bare }]); };      // near = 깊이를 앞으로 당기는 정도 [뒤에서 볼 때, 앞에서 볼 때, 늘], cut = 모자 챙이 이루는 면 [높이, 기울기]. 그 위의 머리는 모자 속이라 그리지 않는다 ('head'·'body' = 머리만·몸만), bare = 머리핀을 뺐으니 핀이 그려진 겹은 쓰지 않는다
    take(main, /^base$/, null, 0, S !== main && 'body'); if (S !== main) take(S, /^base$/, head, 0, 'head'); take(main, /^(dress|gown|hanbok|fairy|overall|rain|shoe_.*)$/); if (hood) take(O, /^hood$/); const pins = /bun|curl/.test(hair) || (hair === 'twin' || !A) && !(hood && H); take(S, /^hair_/, head, 0, hide, !pins);
    if (pins) take(S, /^tie_/, head, 0, hide);
    const over = l => l !== S && (/straw|wizard|beret/.test(hat) ? [.55, .2, 0] : [.02, .02, .05]); if (A) take(A, /^hat_/, top(A), over(A)); else if (out === 'gown') take(O, /^hat_/, top(O), over(O)); if (B) { take(B, /^back_/, B === main ? null : fitTo(B, main, 2), B === 'h_cape' ? [.22, 0, .08] : [.3, .07, 0]); } if (feel) take(feel, /^antenna$/, top(feel), over(feel)); return R;
  } };
}
export const files = L => { const P = heroParts(L); return P.look ? [P.look] : [...new Set(P.base.map(k => COATS[k]).filter(Array.isArray).map(c => c[0].split(':')[0]))]; };      // 이 차림에 필요한 파일
export function heroParts(L) {
  const hat = L.hat || 'none', back = OLD.test(L.back) ? L.back : 'none', out = L.outfit || 'dress', hair = L.hair || 'twin', fly = WING.test(back), odd = [hat, back].filter(x => x !== 'none' && x !== 'butterfly'); if (out !== 'dress') odd.push(out); if (hair !== 'twin' && !(out === 'overall' && hair === 'bob')) odd.push(hair);
  if (!(out === 'overall' && hair === 'twin')) { if (!odd.length) return { plain: true, base: ['hero_base', 'hero_dress', 'hero_shoe_red', 'hero_hair_twin', 'hero_tie_bow'] }; if (odd.length === 1 && !/bee|bag|cape/.test(odd[0])) return { look: PIC[odd[0]] }; }
  const big = /straw|wizard|beret/.test(hat), hood = out === 'rain' && hat === 'none' && /twin|bob|long/.test(hair), K = ['base', out, 'hair_' + hair]; if (out === 'dress') K.push(/long|pony|bob|bun/.test(hair) || /ribbon|crown|wizard|straw/.test(hat) ? 'shoe_brown' : 'shoe_red');
  if (hair === 'twin') K.push(hood ? 'tie_knot' : 'tie_bow'); if (!hood && hat === 'none') { if (hair === 'pony') K.push('tie_pony'); if (hair === 'long') K.push('tie_side'); if (hair === 'bob') K.push('tie_one'); } if (hood) K.push('hood');
  if (hat !== 'none') K.push('hat_' + hat); else if (out === 'gown') K.push('hat_tiara'); if (back !== 'none' && !fly) K.push('back_' + back); if (back === 'bee' && hat === 'none' && !hood) K.push('antenna'); return { base: K.map(k => 'hero_' + k), cut: big && /bun|pony/.test(hair) ? 'hero_hair_' + hair : 0 };
}
