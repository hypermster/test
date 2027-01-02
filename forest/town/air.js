// 마을의 하늘: 아침 안개, 맑은 낮, 노을, 달밤. 하늘과 빛이 천천히 바뀌고, 저녁이 되면 창문과 가로등에 하나씩 불이 들어온다
import * as THREE from '../vendor/three.module.min.js';
import { tr } from '../lang.js';
import { clamp, mix } from '../quest/kit.js';
import { POOL, FIELD } from '../look/matter.js';
import { TIMES, SKIES, timeNow, skyNow, hourNow, dayNow } from './hours.js'; import { makeWeather, WNAME } from './weather.js'; import { pondClock } from './fish.js';
const { min, max, hypot, floor, ceil, sin } = Math, C = v => new THREE.Color(v), ease = u => u * u * (3 - 2 * u);
const COL = ['lo', 'hi', 'mid', 'sun', 'skyc', 'gnd', 'fog', 'veil', 'day'], NUM = ['band', 'sunI', 'hemI', 'stars', 'moon', 'hide', 'cloud', 'wisp', 'lamp', 'win', 'near', 'far'];
const blank = () => ({ ...Object.fromEntries(COL.map(k => [k, C('#fff')])), ...Object.fromEntries(NUM.map(k => [k, 0])), at: [13, 27, 9] });
const copy = (a, b) => { for (const k of COL) a[k].copy(b[k]); for (const k of NUM) a[k] = b[k]; a.at = b.at; a.sk = b.sk; return a; };
/* 아침과 노을의 해 자리 (낮은 철마다 다르다). 풀이 자랄 자리를 따질 때도 이 길을 쓴다 (eco.js) */
export const SUNS = { morn: [20, 12, 5], dusk: [-21, 9.5, -7] };
export const TNAME = { morn: '아침', day: '낮', dusk: '노을', night: '밤' };
/* 때마다 다른 하늘과 빛. P = 계절의 낮 모습. 나머지 때는 계절의 빛깔에 섞어서 만든다 */
const LOOKS = {
  day: () => ({}),
  morn: P => ({ lo: C('#ffd6c6'), hi: C(P.high).lerp(C('#8cb8f6'), .7), mid: C('#ffd0c0'), sun: C('#ffd0a0'), sunI: 2.75, skyc: C('#dfe9ff'), gnd: C(P.light.hemi[1]).lerp(C('#ffd2cc'), .45), hemI: P.light.hemi[2] * 1.06, fog: C('#ffe0d8'), veil: C('#fff0ea'), day: C('#fffaf3'), near: .68, far: .96, at: SUNS.morn, sk: [5.6, 2.3, -20] }),
  dusk: P => ({ lo: C('#ffb870'), hi: C('#3c4f9e'), mid: C('#e99bb0'), band: 1, sun: C('#ffa45e'), sunI: 2.5, skyc: C('#a9b6f4'), gnd: C('#a08cb0'), hemI: 1.5, fog: C('#d49fae'), veil: C('#ffc9b0'), wisp: 0, day: C('#ffe9dc'), lamp: .75, win: .95, near: .8, far: 1, at: SUNS.dusk, sk: [-5.4, 1.75, -20] }),
  night: P => { const w = P.snow ? 1 : 0; return { lo: C(w ? '#4a5fae' : '#3a4a98'), hi: C('#111a54'), mid: C('#3a4a98'), sun: C('#a9c0ff'), sunI: w ? .95 : 1.15, skyc: C('#8c9ef0'), gnd: C(w ? '#5a6bb4' : '#4a5aa0'), hemI: w ? .92 : 1.12, fog: C(w ? '#4457a4' : '#34438c'), veil: C('#5e6cb0'), stars: 1, moon: 1, hide: 1, cloud: .5, day: C('#b8c2f2'), lamp: 1, win: 1, near: .75, far: 1, at: [-13, 21, 9], sk: [-4, 4, -20] }; },
};
// 불을 켜는 꾸미기: [불이 있는 높이, 비추는 넓이, 세기]
const GLOWS = { moon_lamp: [2.2, 6, 1], lamp: [2.6, 6, 1], g_lamp: [2.05, 5, .9], k_lamp: [2.4, 6, 1], t_camp: [.5, 5, 1], pal_fire: [.7, 5.5, 1], trk_tent: [1.7, 6, 1], d_dlamp: [1.3, 6, 1], d_dnap: [1.55, 4.5, .8] };
export function makeAir(c) {
  const { S, hero, sfx, modal, icon, hint } = c, G = c.look.G, sky = c.look.sky, cur = blank(), from = blank(), to = blank(), D = G.gPool.value.image.data;
  const wx = makeWeather(c); let play = null, still = false, shine = 0, live = false, now = 'day', u = 1, len = 1, swung = 0, T = 0, W = null, houses = [], lamps = [], more = [], dirty = 0, sign = '', signT = 0, halo = null, held = false, job = null, dk = null, dt0 = 0, dw = 0, D4 = null;
  function spec(k, o = blank()) {
    const P = c.home(), L = P.light, q = LOOKS[k](P), d = { lo: C(P.sky), hi: C(P.high || '#7cc3f2'), mid: C(P.sky), sun: C(L.sun[0]), skyc: C(L.hemi[0]), gnd: C(L.hemi[1]), fog: C(P.sky), veil: C('#fff'), day: C('#fff'), band: 0, sunI: L.sun[1], hemI: L.hemi[2], stars: 0, moon: 0, hide: 0, cloud: 1, wisp: 1, lamp: 0, win: 0, near: 1, far: 1, at: L.at, ...q };
    return copy(o, wx.paint(d, k));
  }
  function put(q = cur) {
    sky.lo.copy(q.lo); sky.hi.copy(q.hi); sky.mid.copy(q.mid); sky.sun.copy(q.sun); sky.ground.copy(q.gnd); sky.veil.copy(q.veil); sky.band.value = q.band; sky.wisp.value = q.wisp; sky.night.value.set(q.stars, q.moon, q.hide, q.cloud);
    c.hemi.color.copy(q.skyc); c.hemi.groundColor.copy(q.gnd); c.hemi.intensity = q.hemI; c.sun.color.copy(q.sun); c.sun.intensity = q.sunI; c.scene.background?.isColor && c.scene.background.copy(q.lo); c.scene.fog.color.copy(q.fog);
    G.gN.value.x = q.lamp; G.gN.value.z = q.win; G.gDay.value.copy(q.day); c.puffs(q.wisp > .02);
  }
  /* 빛이 오는 쪽과 하늘에 보이는 해의 자리. 낮은 해는 마을 앞쪽 하늘에 걸려 있어야 보인다 */
  const face = q => { c.aim(q.at); sky.at.set(...q.sk || q.at).normalize(); };
  /* ---------- 불빛 지도 ---------- */
  function dab(ch, x, z, r, v) {
    const k = POOL / FIELD, cx = (x + FIELD / 2) * k - .5, cz = (z + FIELD / 2) * k - .5, R = r * k; for (let j = max(0, ceil(cz - R)); j <= min(POOL - 1, floor(cz + R)); j++) for (let i = max(0, ceil(cx - R)); i <= min(POOL - 1, floor(cx + R)); i++) { const d = ((i - cx) ** 2 + (j - cz) ** 2) / (R * R); if (d >= 1) continue; const o = (j * POOL + i) * 2 + ch, w = ch ? min(1, (1 - d) * 4) : (1 - d) ** 2; D[o] = min(255, D[o] + v * 255 * w); }
  }
  function relight() {
    D.fill(0); for (const q of lamps) if (q.v > 0) dab(0, q.x, q.z, 7.5, q.v); for (const q of more) dab(0, q.x, q.z, q.r, q.k); for (const h of houses) if (h.v > 0) { dab(1, h.x, h.z, h.r, h.v); if (h.door) dab(0, h.x, h.z + h.door, 3.4, .5 * h.v); } G.gPool.value.needsUpdate = true; beads();
  }
  /* ---------- 등불 둘레의 뽀얀 빛 ---------- */
  /* 가까이서 볼 때는 등불 둘레의 빛을 줄인다 */ const soft = { value: 1 };
  /* 낮은 등불의 둥근 빛은 땅에 닿기 전에 옅어진다 (땅에 잘려 곧은 금이 보이지 않게) */
  function halos() {
    const n = 48, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); A.setUsage(THREE.DynamicDrawUsage); g.setAttribute('spot', A); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending, uniforms: { gN: G.gN, uT: c.look.time, uC: soft }, vertexShader: 'uniform vec4 gN;uniform float uT,uC;attribute vec4 spot;varying vec3 vP;varying float vH;void main(){vec4 v=viewMatrix*vec4(spot.xyz,1.);float r=1.7*min(1.,.5+.3*spot.y)*(.97+.03*sin(uT*2.3+spot.x*7.)),h=spot.y+position.y*r*viewMatrix[1][1]+.5*viewMatrix[1][2];vP=vec3(position.xy,spot.w*gN.x*uC*smoothstep(3.,15.,-v.z));vH=h;v.xy+=position.xy*r;v.z+=.5;gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec3 vP;varying float vH;void main(){float d=length(vP.xy);if(d>1.)discard;float a=(1.-d)*(1.-d)*smoothstep(0.,.5,vH);gl_FragColor=vec4(vec3(1.,.66,.3)*(a*.42+a*a*a*.5)*vP.z,1.);\n#include <colorspace_fragment>\n}' });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.userData.sky = 1; o.userData.own = 1; return o;
  }
  function beads() { if (!halo) return; const A = halo.geometry.attributes.spot; let n = 0; const add = (x, y, z, v) => { if (v > .01 && n < 48) A.setXYZW(n++, x, y, z, v); }; for (const q of lamps) add(q.x, 2.6, q.z, q.v); for (const q of more) add(q.x, q.y, q.z, q.k); halo.geometry.instanceCount = n; A.needsUpdate = true; halo.visible = n > 0; }
  const decos = () => S.deco.filter(d => GLOWS[d.k]);
  /* ---------- 때를 바꾼다 ---------- */
  function go(k, sec, w = 'clear') { if (k === now && w === wx.kind && u >= 1) return; /* 날씨만 바뀔 때는 해가 제자리에 있다 */ still = k === now; const wet = w !== wx.kind; now = k; if (wet) wx.turn(w); play?.time(k); if (wet) play?.sky(w); copy(from, cur); spec(k, to); u = sec ? 0 : 1; len = sec || 1; swung = 0; if (!sec) { copy(cur, to); face(to); put(); sky.soon(); while (sky.busy) sky.some(50); for (const h of houses) h.v = to.win > 0 ? 1 : 0; for (const q of lamps) q.v = to.lamp > 0 && !q.off ? 1 : 0; relight(); } }
  function step(dt, t) {
    if (!live) return; T = t; if (c.world() !== W) return; if (dk !== null) return sunrise(dt, t); const hold = !!c.hold(), want = hold ? 'day' : timeNow(S), w = wx.want(want); held = hold; if (want !== now || w !== wx.kind) go(want, hold ? 1.1 : want === now ? 3.6 : 5, w); wx.step(dt, t);
    if (u < 1) {
      u = min(1, u + dt / len); const e = ease(u); for (const k of COL) cur[k].lerpColors(from[k], to[k], e); for (const k of NUM) cur[k] = mix(from[k], to[k], e);
      /* 그림자가 휙 돌지 않게: 해가 어두워진 사이에 자리를 옮긴다 */
      if (still && !swung) { swung = 1; cur.at = to.at; cur.sk = to.sk; } if (!still) cur.sunI = u < .5 ? from.sunI * (1 - ease(min(1, u / .46))) : to.sunI * ease(clamp((u - .54) / .46, 0, 1)); if (!swung && u >= .5) { swung = 1; cur.at = to.at; cur.sk = to.sk; face(to); sky.soon(); } put(); if (u >= 1) sky.soon();
    }
    if (sky.busy) sky.some(1.6); if (shine > 0 || G.shone) { shine = max(0, shine - dt * .5); G.shone = shine > 0; sky.night.value.x = cur.stars * (1 + shine * 1.6 * (.6 + .4 * sin(t * 9))); }
    /* 저녁에는 집과 가로등이 하나씩 켜지고, 아침에는 하나씩 꺼진다 */
    if (to.win > 0 || u < 1 || dirty) { let ch = dirty; dirty = 0; const on = to.win > 0 && u > .35; houses.forEach((h, i) => { const v = clamp(h.v + (on && (u >= 1 || u * len > len * .35 + i * .16) ? 1 : -1) * dt * 1.8, 0, 1); if (v !== h.v) { h.v = v; ch = 1; } }); lamps.forEach((q, i) => { const v = clamp(q.v + (on && !q.off && (u >= 1 || u > .4 + i * .03) ? 1 : -1) * dt * 2.4, 0, 1); if (v !== q.v) { q.v = v; ch = 1; } }); if (ch) relight(); }
    if (to.lamp > 0 && (signT -= dt) < 0) { const L = decos(); signT = L.some(d => d.ghost) ? .12 : 1; const s = L.map(d => d.k + d.x.toFixed(1) + d.z.toFixed(1)).join(); if (s !== sign) { sign = s; glows(); dirty = 1; } }
  }
  /* ---------- 해돋이: 「해맞이 종」을 치는 동안 밤에서 해가 뜰 때까지 k 만큼 하늘을 움직인다. 0 = 밤, 1 = 동트기 전, 2 = 해가 뜬 하늘 ---------- */
  function dawnLooks() {
    const w = c.home().snow ? 1 : 0, n = spec('night'), f = o => { const q = copy(blank(), n); for (const k in o) q[k] = COL.includes(k) ? C(o[k]) : o[k]; return q; }, moon = [-5.2, 4.6, -20], E = [15, 13, 12];
    n.at = [-13, 21, 9]; n.sk = moon; n.hemI *= 1.12; const at = [-13, 21, 9];
    return [n, f({ lo: '#c98ab4', hi: '#26327e', mid: '#7f6db8', band: 1, sun: '#b6b4f6', sunI: .95, skyc: '#9aa2f0', gnd: '#7d7cc0', hemI: w ? 1.02 : 1.22, fog: '#6f6bb0', veil: '#9a86c4', stars: .62, moon: .7, cloud: .6, day: '#c9c8f2', lamp: 1, win: .9, at, sk: moon }),
      f({ lo: '#ffb286', hi: '#5870c4', mid: '#ee9ab0', band: 1, sun: '#ffc3a4', sunI: .5, skyc: '#bcc0f8', gnd: '#b596b4', hemI: w ? 1.3 : 1.55, fog: '#cf9db6', veil: '#ffc9c0', stars: .08, moon: 0, cloud: .9, day: '#eadcf0', lamp: .7, win: .5, at: E, sk: [.12, -.9, -20] }),
      f({ lo: '#ffb27a', hi: '#78a8ea', mid: '#ff9f96', band: 1, sun: '#ffc083', sunI: 2.5, skyc: '#dbe4ff', gnd: '#dcb4a4', hemI: w ? 1.4 : 1.7, fog: '#ffd6bc', veil: '#fff2dc', stars: 0, moon: 0, hide: 0, cloud: 1, wisp: .6, day: '#fff4e4', lamp: 0, win: 0, at: E, sk: [.12, 3.72, -20] })];
  }
  /* 밤, 새벽빛, 동트기 직전, 해돋이 네 하늘 사이를 잇는다 */
  function sunrise(dt, t) {
    wx.step(dt, t); if (u < 1) u = min(1, u + dt / 1.2); const was = dt0; dt0 += (dk - dt0) * min(1, dt * dw); if (Math.abs(dk - dt0) < .002) dt0 = dk; if (was !== dt0 || u < 1) { const x = dt0 <= 1 ? dt0 * 2 : 1 + dt0, i = min(2, floor(x)), e = x - i, a = D4[i], b = D4[i + 1]; for (const k of COL) cur[k].lerpColors(a[k], b[k], e); for (const k of NUM) cur[k] = mix(a[k], b[k], e); if (i === 2) cur.hide = 1 - min(1, e * 12); cur.at = i < 1 || i === 1 && e < .5 ? a.at : b.at; if (i === 1) cur.sunI = e < .5 ? mix(a.sunI, 0, e * 2) : mix(0, b.sunI, e * 2 - 1); cur.sk = i < 1 ? a.sk : i === 1 ? e > .72 ? b.sk : a.sk : [.12, mix(-.9, b.sk[1], 1 - (1 - e) ** 1.7), -20]; if (u < 1) { const g = ease(u); for (const k of COL) cur[k].lerpColors(from[k], cur[k], g); for (const k of NUM) cur[k] = mix(from[k], cur[k], g); } face(cur); put(); if (!sky.busy && (Math.abs(dt0 - swung) > .12 || dt0 === dk && swung !== dk)) { swung = dt0; sky.soon(); } }
    if (sky.busy) sky.some(1.6); const lit = cur.lamp > .3; let ch = dirty; dirty = 0; for (const q of [...houses, ...lamps]) { const v = clamp(q.v + (lit && !q.off ? 1 : -1) * dt * 1.4, 0, 1); if (v !== q.v) { q.v = v; ch = 1; } } if (ch) relight();
  }
  /* k = null 이면 제때의 하늘로 천천히 돌아간다. sp = 얼마나 빨리 */
  function dawn(k, sp = 1.4) { if (!live) return; if (k === null) { if (dk === null) return; dk = null; D4 = null; copy(from, cur); now = ''; swung = 0; u = 1; still = false; const t = timeNow(S); go(t, 1.6, wx.want(t)); return; } if (dk === null) { if (wx.kind !== 'clear') { wx.turn('clear'); play?.sky('clear'); } D4 = dawnLooks(); copy(from, cur); dt0 = k; u = 0; swung = -9; now = 'night'; copy(to, D4[0]); } dk = k; dw = sp; }
  function glows() { more = decos().map(d => ({ x: d.x, z: d.z, y: GLOWS[d.k][0], r: GLOWS[d.k][1], k: GLOWS[d.k][2] })); more.push(...c.fires()); }
  pondClock.hour = () => hourNow(S);
  function start() {
    live = true; W = c.world(); S.air ??= {}; houses = c.houses(); houses.forEach(h => h.v = 0); lamps = c.lamps; for (const q of lamps) { q.v = 0; q.off = 0; } sign = decos().map(d => d.k + d.x.toFixed(1) + d.z.toFixed(1)).join(); glows(); halo = halos(); c.add(halo); held = false; now = ''; wx.start(); const k = timeNow(S), w = wx.want(k); wx.ready(w); go(k, 0, w); u = 1; play?.sky(w); badge();
  }
  function stop() { if (!live) return; live = false; dk = D4 = null; /* 모험은 늘 낮의 빛에서 시작한다 */ const dirt = wx.kind !== 'clear'; wx.stop(); if (dirt || cur.lamp || cur.win || now !== 'day' || u < 1) { spec('day', cur); face(cur); put(); } c.look.noon(); halo = null; W = null; sky.wisp.value = 1; $b().hidden = true; }
  /* ---------- 하늘 고르기 ---------- */
  const $b = () => c.$('bAir'), PIC = { morn: '<i class="airp a_morn"></i>', day: '<i class="airp a_day"></i>', dusk: '<i class="airp a_dusk"></i>', night: '<i class="airp a_night"></i>' }, WPIC = k => `<i class="airp a_${k === 'rain' && wx.winter ? 'snow' : k === 'wind' ? 'gale' : k}"></i>`;
  const ICON = { rain: 'rain', snow: 'snow', wind: 'gale', bow: 'bow' };
  function badge() { const b = $b(), t = timeNow(S), k = ICON[wx.kind] || t, n = !!play?.todo(t); if (b.dataset.k !== k) { b.dataset.k = k; b.className = 'airp a_' + k; b.setAttribute('aria-label', tr('하늘 고르기')); } if (b.classList.contains('new') !== n) b.classList.toggle('new', n); }
  function choose() {
    if (c.busy()) return; sfx.pop(); const k0 = timeNow(S), w0 = skyNow(S), auto = !S.air.t && !SKIES.includes(S.air.w);
    modal(`<h2>${tr('하늘 고르기')}</h2><div class="four sky">${TIMES.map(k => `<button data-k="${k}" class="${k === k0 ? 'on' : ''}">${PIC[k]}<span>${tr(TNAME[k])}</span></button>`).join('')}${SKIES.map(k => `<button data-k="${k}" class="wx ${k === w0 ? 'on' : ''}">${WPIC(k)}<span>${tr(WNAME[k === 'rain' && wx.winter ? 'snow' : k])}</span></button>`).join('')}</div>${auto ? `<p class="sit2">${tr('지금은 시계를 따라 저절로 바뀌고 있어요.')}</p>` : ''}<button class="btn sun bk" data-k="book">${icon('star')}${tr('하늘 수첩')} ${play.have}/${play.all}</button><div class="row"><button class="btn soft" data-k="x">${tr('닫기')}</button>${auto ? '' : `<button class="btn" data-k="auto">${tr('시계 따라가기')}</button>`}</div>`, k => { if (k === 'book') play.book(); else if (k === 'auto') set(''); else if (TIMES.includes(k)) set(k); else if (SKIES.includes(k)) setSky(k); });
  }
  /* 날씨 고르기. 무지개는 해가 있어야 뜨니까 밤에 고르면 낮으로 바꿔 준다 */
  function setSky(k, quiet) { const same = k === skyNow(S), dark = k === 'bow' && !/^(day|morn)$/.test(timeNow(S)); S.air.w = k; S.air.wd = dayNow(); if (dark) { S.air.t = 'day'; c.tune(); hint(tr('무지개는 해가 있어야 떠요. 낮으로 바꿀게요!'), 3.4); } c.save(); badge(); if (quiet) return; same && !dark ? sfx.soft(76) : k === 'rain' ? sfx.drip() : k === 'wind' ? sfx.puff() : sfx.bloom(); }
  function set(k) { const was = timeNow(S); if (!k) S.air.w = ''; S.air.t = k; c.save(); badge(); c.tune(); if (timeNow(S) === was) { sfx.soft(76); if (!k) hint(tr('이제 시계를 따라 하늘이 바뀌어요.'), 3); return; } sfx.bloom(); }
  return { link: p => { play = p; }, wx, setSky, dawn, get dawnK() { return dk === null ? -1 : dt0; }, set shine(v) { if (v > shine) shine = v; }, start, stop, step, choose, set, put, relight, set close(v) { soft.value = v ? .22 : 1; }, get close() { return soft.value < 1; }, refresh() { if (live) { glows(); dirty = 1; } }, get now() { return now; }, get u() { return u; }, get cur() { return cur; }, get lamps() { return lamps; }, get live() { return live; }, get dim() { return !live ? 1 : 1 - .72 * cur.lamp; }, get near() { return live ? cur.near : 1; }, get far() { return live ? cur.far : 1; },
    /* 화면의 색과 떠다니는 것 */
    grade: k => !live ? k : dk !== null ? dt0 < .55 ? 'moon' : 'dawn' : now === 'night' ? 'moon' : now === 'dusk' ? 'eve' : wx.kind === 'rain' ? 'rainy' : now === 'morn' ? 'dawn' : k, motes: k => !live || now === 'day' || now === 'morn' || k === 'wi' ? k : 'night',
    hud(hide) { const b = $b(); if (b.hidden !== hide) b.hidden = hide; if (!hide) badge(); },
    /* 지도 사진은 언제나 환한 낮에 찍는다 */
    noon(f) { if (!live || now === 'day' && u >= 1) return f(); const w = c.look.noon(), d = spec('day'); put(d); face(d); try { f(); } finally { w(); put(); face(cur); } } };
}
