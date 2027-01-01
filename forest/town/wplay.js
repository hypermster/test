// 날씨마다 하는 놀이: 비 오는 날의 웅덩이 첨벙, 눈 오는 날의 커다란 눈송이, 바람 부는 날의 날아간 모자, 무지개 뜬 날의 색 찾기
import * as THREE from '../vendor/three.module.min.js';
import { Clay, MAT } from '../models.js';
import { tr } from '../lang.js';
import { toyGeo } from '../toys.js';
import { petItem } from '../pets.js';
import { rnd, clamp, mix, RAIN, SHAPES } from '../quest/kit.js';
import { BANDS } from './weather.js';
const { sin, cos, hypot, abs, min, max, PI, atan2, floor } = Math, TAU = PI * 2, O = new THREE.Object3D(), V = new THREE.Vector3(), ease = u => u * u * (3 - 2 * u), C = h => new THREE.Color(h);
/* 독일에서 온 옛 돌림노래 「개구리 노래」를 여덟 도막으로. 웅덩이마다 한 도막씩 부른다 */
const CROAK = [[60, 62, 64, 65], [64, 62, 60], [64, 65, 67, 69], [67, 65, 64], [60, 60], [60, 60], [60, 60, 62, 62, 64, 64, 65, 65], [64, 62, 60]], ROUND = [60, 62, 64, 65, 64, 62, 60, 0, 64, 65, 67, 69, 67, 65, 64, 0, 60, 0, 60, 0, 60, 0, 60, 0];
const SCALE = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76], NAMES = ['빨강', '주황', '노랑', '초록', '파랑', '남색', '보라'], ICE = ['#7cc8ff', '#a99bff', '#ff9fd0', '#6fdcc6', '#86a6ff', '#ffd05a'];
/* 화면에서 읽은 빛깔이 무지개의 어느 띠인가. 아이에게 너그럽게 */
export function hueOf(r, g, b) {
  const M = max(r, g, b), m = min(r, g, b), d = M - m, L = []; if (M < 52 || d < 26 || d / M < .24) return L; const h = (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60, s = d / M;
  if (h >= 334 || h < 15) L.push(0); if (h >= 13 && h < 43 && s > .4) L.push(1); if (h >= 40 && h < 69 && s > .34) L.push(2); if (h >= 67 && h < 168) L.push(3); if (h >= 166 && h < 226) L.push(4); if (h >= 208 && h < 258 && s > .3) L.push(5); if (h >= 250 && h < 336) L.push(6); return L;
}
const capGeo = () => { const b = new Clay(); b.add('dome', '#ffffff', [0, .44, 0], [.46, .38, .46]); return b.build(); }, stemGeo = () => { const b = new Clay().add('taper', '#fff3e0', [0, .25, 0], [.17, .52, .17]).add('ball', '#f3dfc8', [0, .45, 0], [.4, .05, .4]); for (const [x, y, z, r] of [[.2, .7, .19, .085], [-.2, .68, .2, .075], [.01, .8, .1, .06], [.3, .56, -.1, .06], [-.3, .56, -.08, .06]]) b.add('ball', '#ffffff', [x, y, z], [r, r * .6, r]); return b.build(); };
/* 타고 가는 구름: 앞이 +z */
const rideGeo = () => { const b = new Clay(); for (const [x, y, z, r] of [[-.62, 0, 0, .4], [0, -.06, -.12, .56], [.62, 0, 0, .4], [-.3, .03, .36, .36], [.34, .03, .34, .36], [0, -.12, .1, .5], [-.95, -.05, -.05, .26], [.95, -.05, -.05, .26]]) b.add('ball', '#ffffff', [x, y, z], [r, r * .66, r]); return b.build(); };

const LIT = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });

export function makeWplay(c, air, hub) {
  const { S, hero, sfx, burst, hint, input, icon } = c, wx = air.wx; let live = false, T = 0, kind = 'clear', show = null, pill = null, orbs = [];
  const near = (x, z) => hypot(hero.x - x, hero.z - z), inst = (key, make, mat, n, own = 'mesh') => { const m = new THREE.InstancedMesh(c.G3(key, make), mat, n); m.frustumCulled = false; m.userData.sky = 1; m.userData.own = own; m.visible = false; c.add(m); return m; }, put = (m, i, x, y, z, s, rx = 0, ry = 0, rz = 0, sy = s) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.set(max(.0001, s), max(.0001, sy), max(.0001, s)); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };
  const later = (f, ms) => setTimeout(() => live && f(), ms), free = open => open && !show && !c.busy() && !c.title() && !c.flying() && !c.touring() && !c.riding();
  /* 무대를 잡고 바라본다 */
  function play(k, len, d = 8) { c.stopWalk(); hero.sp = 0; const a = c.sight(hero.x, hero.z, d * (tall ? 1.4 : 1), 1.2); show = { k, len, t: 0, x: hero.x, z: hero.z, a, d }; hero.a = a; }
  let tall = false;

  /* ---------- 위쪽의 셈판 ---------- */
  function badge() {
    const k = kind === 'rain' && pud.on ? 'drop' : kind === 'bow' && hue.on ? 'hue' : kind === 'snow' && ice.on ? 'ice' : ''; if (pill.dataset.k !== k) { pill.dataset.k = k; pill.innerHTML = k === 'drop' ? `${icon('drop')}<span></span>` : k ? `<b class="dots">${(k === 'hue' ? BANDS : ICE).map(q => `<i style="--c:${q}"></i>`).join('')}</b>` : ''; pill.setAttribute('aria-label', tr(k === 'hue' ? '무지개 색 찾기' : k === 'ice' ? '커다란 눈송이' : '웅덩이 첨벙')); }
    if (k === 'drop') pill.lastChild.textContent = `${pud.n}/${wx.puddles.length}`; else if (k) [...pill.firstChild.children].forEach((q, i) => q.classList.toggle('on', k === 'hue' ? !!hue.got[i] : i < ice.n));
  }
  const hop = () => { badge(); pill.classList.remove('hop'); void pill.offsetWidth; pill.classList.add('hop'); };
  function poke() {
    sfx.pop(); if (kind === 'rain') { const q = wx.puddles.filter((q, i) => !pud.L[i]?.got).sort((a, b) => near(a.x, a.z) - near(b.x, b.z))[0]; if (q) { hint(tr('가까운 웅덩이로 가 볼게요!'), 2.2); c.goTo(q.x, q.z); } }
    else if (kind === 'bow') sprout(1); else if (kind === 'snow') { const q = ice.F.filter(q => q.st === 'fall').sort((a, b) => a.y - b.y)[0]; if (q) c.goTo(q.x, q.z); }
  }

  /* ---------- 비: 웅덩이에 뛰어들기 ---------- */
  const pud = { on: 0, n: 0, L: [], m: null, was: 0 };
  function pudReset() { pud.L = wx.puddles.map(q => ({ q, got: 0, t: 0, in: 0, s: q.x > hero.x ? -1 : 1 })); pud.n = 0; pud.on = pud.L.length ? 1 : 0; if (pud.on) badge(); }
  function sing(L, gap = 170, up = 12) { L.forEach((n, i) => later(() => sfx.note(n + up, .34), i * gap)); }
  function pudStep(dt, open) {
    const wet = wx.wet > .25, m = pud.m; if (!wet && !pud.on && !pud.L.some(q => q.t)) { if (m.visible) m.visible = false; return; } if (!pud.L.length && kind === 'rain' && !hub.done('pud')) pudReset();
    const ok = open && !c.flying() && !c.riding() && !c.others() && !c.village.seat; let land = 0; if (pud.was && !(hero.hop > 0)) land = 1; pud.was = hero.hop > 0 ? 1 : 0;
    if (wet) (pud.L.length ? pud.L.map(q => q.q) : wx.puddles).forEach((q, i) => {
      const d = near(q.x, q.z), s = pud.L[i]; if (land && d < q.r * 1.25) { wx.splash(q); sfx.wet(); sfx.drip(); hero.cheer = max(hero.cheer || 0, .5); if (s && !s.got && pud.on && kind === 'rain') dunk(s, i); else if (pud.on === 0) sfx.note(SCALE[i % 8] + 12, .3); }
      else if (ok && d < q.r * .8 && !(hero.hop > 0) && hero.sp > 1.2 && T > (q.w || 0)) { hero.hop = 1; pud.was = 1; q.w = T + 1.1; sfx.hop?.(); }
    });
    m.visible = pud.L.some(q => q.t) || show?.k === 'frog'; if (!m.visible) return; const f = show?.k === 'frog' ? show : null;
    pud.L.forEach((q, i) => {
      if (q.t) q.t += dt; let k = q.t ? min(1, q.t * 2.2) : 0; const bob = abs(sin(T * 3.1 + i)) * .03, r = q.q.r * 1.02; let x = q.q.x + q.s * r, z = q.q.z - .15, y = .02 + sin(k * PI) * 1.1, s = .92 * ease(k), a = atan2(hero.x - x, hero.z - z); if (abs(a) > 1.3) a = 1.3 * Math.sign(a); if (k < 1) { x = mix(q.q.x, x, k); }
      let sq = 1 + (q.hop > 0 ? sin(q.hop * PI) * .22 : bob); if (q.hop > 0) { q.hop = max(0, q.hop - dt * 4); y += sin(q.hop * PI) * .24; }
      if (f) { const e = ease(clamp(f.t * 1.5 - i * .08, 0, 1)), u = min(1, f.t * 1.5 - i * .08), [sx, sf] = f.L[i], p = sin(f.a), g = cos(f.a), tx = f.x + sx * g + sf * p, tz = f.z - sx * p + sf * g; x = mix(q.fx ??= x, tx, e); z = mix(q.fz ??= z, tz, e); if (u > 0 && u < 1) y += sin(u * PI) * 1.7; a = f.a - sx * .12; s = .92; if (f.t > f.len - 1) s *= clamp((f.len - f.t) * 1.4, 0, 1); }
      put(m, i, x, y, z, s * (2 - sq), 0, a, 0, s * sq);
    }); m.instanceMatrix.needsUpdate = true;
  }
  function dunk(s, i) {
    s.got = 1; s.t = .001; s.q.s = s.s; const k = CROAK[pud.n % 8]; pud.n++; sing(k, k.length > 5 ? 105 : 170); s.hop = 1; later(() => sfx.croak?.(), k.length * 150 + 60); burst(s.q.x, .5, s.q.z, 7, 'flower', ['#ff9fc4', '#ffe27a', '#ffffff', '#a9d8ff'], 3.4, .17); hop();
    if (pud.n === 1) hint(tr('첨벙! 개구리가 노래를 시작했어요. 웅덩이마다 뛰어들어 볼까요?'), 4.4); else if (pud.n === pud.L.length - 1) hint(tr('이제 하나만 남았어요!'), 2.4);
    if (pud.n >= pud.L.length) { pud.on = 0; later(choir, 1500); }
  }
  /* 마지막 웅덩이까지 뛰어들면 개구리들이 모여 돌림노래를 부르고, 비가 그친다 */
  function choir() {
    if (c.busy() || c.flying() || c.riding() || c.sheet() !== null) { later(choir, 1200); return; } play('frog', 9.4, tall ? 10.6 : 7.4); const n = pud.L.length, F = tall ? [[-.42, 1.75], [.42, 1.75], [-1.2, 1.4], [1.2, 1.4], [-.86, .75], [.86, .75], [-1.5, .3], [1.5, .3]] : [[-.6, 1.7], [.6, 1.7], [-1.75, 1.35], [1.75, 1.35], [-1.35, .3], [1.35, .3], [-2.6, .7], [2.6, .7]]; show.L = pud.L.map((q, i) => { q.t = max(q.t, 1); q.fx = q.fz = undefined; return F[i % 8]; }); hint(tr('개구리 합창단이에요! 다 같이 노래해요!'), 3.6);
    ROUND.forEach((p, i) => { if (p) { later(() => { sfx.note(p + 12, .36); for (let j = 0; j < n; j += 2) pud.L[j].hop = 1; }, 1100 + i * 235); later(() => { sfx.soft(p + 24, .3); for (let j = 1; j < n; j += 2) pud.L[j].hop = 1; }, 1100 + (i + 8) * 235); } });
  }
  function choirEnd() { pud.L.forEach(q => { q.t = 0; }); wx.clearUp(); hub.award('pud'); }

  /* ---------- 눈: 손바닥만 한 눈송이 받기 ---------- */
  const ice = { on: 0, n: 0, m: null, F: [], wait: 0, spots: null };
  function iceMake() {
    const g = new THREE.InstancedBufferGeometry(), N = 8, A = ice.A = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), B = ice.B = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', A); g.setAttribute('how', B); g.instanceCount = N;
    /* 여섯 갈래로 접어서 한 갈래만 그린다. how = 모양, 돌기, 진하기, 땅에 비친 자리인가 */
    ice.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { uC: { value: ICE.map(C) }, uT: c.look.time }, vertexShader: 'attribute vec4 at,how;varying vec2 vP;varying vec4 vH;void main(){vP=position.xy;vH=how;vec4 v;if(how.w>.5)v=viewMatrix*vec4(at.x+position.x*at.w,at.y,at.z-position.y*at.w,1.);else{float s=sin(how.y),k=cos(how.y);v=viewMatrix*vec4(at.xyz,1.);v.xy+=mat2(k,s,-s,k)*position.xy*at.w;}gl_Position=how.z<.01?vec4(2.,2.,2.,1.):projectionMatrix*v;}', fragmentShader: `uniform vec3 uC[6];uniform float uT;varying vec2 vP;varying vec4 vH;
      float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
      void main(){float r=length(vP);if(r>1.)discard;vec3 k=uC[int(vH.x+.5)];if(vH.w>.5){float w=smoothstep(.13,.0,abs(r-.82))*.9+smoothstep(.09,.0,abs(r-.82*fract(uT*.8)))*.5*(1.-fract(uT*.8))+(1.-r)*.22;gl_FragColor=vec4(mix(k*k,vec3(.3,.55,1.),.4),w*vH.z);}
      else{float a=atan(vP.x,vP.y),s=1.04719755;a=abs(mod(a+s*.5,s)-s*.5);vec2 p=vec2(sin(a),cos(a))*r;float n=vH.x,b=.035,d=seg(p,vec2(0.),vec2(0.,.86))-b;
      if(n<.5){d=min(d,seg(p,vec2(0.,.42),vec2(.2,.64))-b);d=min(d,seg(p,vec2(0.,.62),vec2(.14,.78))-b);}
      else if(n<1.5){d=min(d,length(p-vec2(0.,.84))-.1);d=min(d,seg(p,vec2(0.,.3),vec2(.24,.44))-b*1.2);d=min(d,abs(length(p-vec2(0.,.56))-.12)-.026);}
      else if(n<2.5){d=min(d,seg(p,vec2(0.,.5),vec2(.29,.5))-b);d=min(d,seg(p,vec2(0.,.86),vec2(.16,.7))-b);d=min(d,seg(p,vec2(.16,.7),vec2(0.,.56))-b);}
      else if(n<3.5){d=min(d,seg(p,vec2(0.,.34),vec2(.19,.34))-b*1.5);d=min(d,seg(p,vec2(0.,.55),vec2(.26,.7))-b);d=min(d,length(p-vec2(.26,.7))-.06);d=min(d,length(p-vec2(0.,.86))-.07);}
      else if(n<4.5){float h=length((p-vec2(.0,.62))*vec2(1.5,.85))-.24;d=min(d,abs(h)-.03);d=min(d,seg(p,vec2(0.,.2),vec2(.13,.3))-b);}
      else{d=min(d,seg(p,vec2(0.,.4),vec2(.17,.5))-b);d=min(d,seg(p,vec2(0.,.55),vec2(.21,.68))-b);d=min(d,seg(p,vec2(0.,.7),vec2(.15,.83))-b);}
      d=min(d,abs(r*cos(a-.5235988)-.2)-.03);float e=smoothstep(.022,-.01,d),h=smoothstep(.34,.0,d)*.6,q=.72+.28*sin(vP.x*9.+vP.y*7.+uT*3.+n*2.);gl_FragColor=vec4(mix(k*k*.92,vec3(1.),e*q),max(e,h*(1.-r))*vH.z);}
      #include <colorspace_fragment>\n}` })); ice.m.frustumCulled = false; ice.m.renderOrder = 8; ice.m.userData.sky = 1; ice.m.userData.own = 1; ice.m.visible = false; c.add(ice.m);
  }
  function iceReset() { ice.on = 1; ice.n = 0; ice.F = []; ice.wait = 1.2; badge(); }
  function drop() {
    let x = 0, z = 0, ok = 0; for (let i = 0; i < 40 && !ok; i++) { const a = rnd(TAU), r = rnd(2.6, 5.2 + i * .06) * (tall ? .72 : 1); x = hero.x + sin(a) * r; z = hero.z + cos(a) * r * .8; ok = c.open(x, z) && c.yardFree(x, z) && hypot(x, z) < c.L - 8; } if (!ok) return; const used = ice.F.map(q => q.i); let i = ice.n; while (used.includes(i % 6)) i++; ice.F.push({ st: 'fall', i: i % 6, x, z, y: 8.4, r: rnd(TAU), v: rnd(1.25, 1.55), t: 0 });
  }
  function iceStep(dt, open) {
    const on = ice.on && kind === 'snow', f = show?.k === 'ice' ? show : null, m = ice.m; if (!on && !f && !ice.F.length) { if (m.visible) m.visible = false; return; } m.visible = true; let n = 0; const set = (x, y, z, s, k, r, a, g) => { if (n < 8) { ice.A.setXYZW(n, x, y, z, s); ice.B.setXYZW(n++, k, r, a, g); } };
    if (f) { for (let i = 0; i < 6; i++) { const u = clamp(f.t * .8 - i * .12, 0, 1), a = f.t * 1.5 + i / 6 * TAU, q = ease(clamp((f.t - 3) / 1.4, 0, 1)), R = 1.75 * (1 - q), y = mix(1.1 + .35 * sin(f.t * 2 + i), 3.6, q); if (q < 1) set(f.x + sin(a) * R, y, f.z + cos(a) * R, .46 * ease(u) * (1 - q * .6), i, f.t * .8 + i, 1, 0); } const g = ease(clamp((f.t - 4.1) / .8, 0, 1)), o = clamp((f.len - f.t) / 1.1, 0, 1); if (g) { if (!f.hit) { f.hit = 1; sfx.bloom(); sfx.twinkle(); burst(f.x, 3.6, f.z, 34, 'star', ['#ffffff', '#cfeaff', '#d9d2ff'], 6, .2); hero.cheer = 2.4; } set(f.x, 3.75 + (1 - o) * 2, f.z, 1.55 * g * (1 + .03 * sin(f.t * 4)), 2, f.t * .35, o, 0); } }
    if (on && free(open) && (ice.wait -= dt) < 0 && ice.F.length < 2 && ice.n + ice.F.filter(q => q.st === 'got').length < 6) { ice.wait = 2.2; drop(); }
    ice.F = ice.F.filter(q => {
      q.t += dt; if (q.st === 'fall') { if (!open || show) { set(q.x, q.y, q.z, .5, q.i, q.r, 1, 0); return on; } const k = clamp((8.4 - q.y) / 7, 0, 1), sway = .5 * (1 - k); q.y -= q.v * dt; const x = q.x + sin(q.t * 1.5 + q.r) * sway, z = q.z + cos(q.t * 1.2 + q.r) * sway * .5, d = near(q.x, q.z); set(x, q.y, z, .5, q.i, q.r + q.t * .5, min(1, q.t * 2), 0); set(q.x, .07, q.z, mix(1.15, .75, k), q.i, 0, .35 + .5 * k, 1);
        if (Math.random() < dt * 5) burst(x + rnd(-.3, .3), q.y, z, 1, 'star', ['#ffffff'], .5, .07); if (d < 1.05 && q.y < 2.5 + (hero.y || 0) && !c.flying()) { q.st = 'got'; q.t = 0; q.at = [x, q.y, z]; const j = ice.n++; sfx.note(SCALE[j] + 17, .7); sfx.twinkle(); hero.cheer = max(hero.cheer || 0, 1); burst(x, q.y, z, 14, 'star', ['#ffffff', ICE[q.i]], 3, .15); hop(); if (j === 0) hint(tr('받았다! 모양이 다른 눈송이 여섯 개를 모아 봐요.'), 4); if (ice.n >= 6) { ice.on = 0; later(iceEnd, 1500); } return true; }
        if (q.y < .2) { burst(q.x, .2, q.z, 8, 'star', ['#ffffff', ICE[q.i]], 2, .1); sfx.soft(88, .2); if (!ice.said) { ice.said = 1; hint(tr('땅에 동그라미가 보이면 그 위에 서서 기다려요.'), 3.6); } return false; } return on; }
      const u = min(1, q.t / 1.2); set(mix(q.at[0], hero.x, u), mix(q.at[1], 2.9, ease(u)), mix(q.at[2], hero.z + .2, u), .5 + sin(u * PI) * .32, q.i, q.r + q.t * 2, clamp((1.4 - q.t) * 4, 0, 1), 0); return q.t < 1.4;
    }); for (let i = n; i < 8; i++) ice.B.setXYZW(i, 0, 0, 0, 0); ice.A.needsUpdate = ice.B.needsUpdate = true;
  }
  function iceEnd() { if (c.busy() || c.flying() || c.riding() || c.sheet() !== null) return later(iceEnd, 1200); play('ice', 7.4, 7.6); hint(tr('눈송이들이 모여 커다란 눈꽃이 돼요!'), 3.4); [72, 76, 79, 84, 88].forEach((n, i) => later(() => sfx.soft(n, .5), 500 + i * 420)); }

  /* ---------- 바람: 날아간 모자 ---------- */
  const hat = { st: 'off', want: 0, a: null, m: null, x: 0, y: 0, z: 0, t: 0, n: 0, i: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), wait: 0, spin: 0 };
  const bare = a => { const q = { ...(c.petLook(a.kind, a.crown) || {}) }; delete q.h; return q; }, wearHat = (a, on) => c.dressPet(a.m, a.kind, on ? { ...bare(a), h: 'straw', hc: hat.i } : c.petLook(a.kind, a.crown));
  function hatReset() { hatOff(); hat.want = 1; hat.t = 0; const all = c.homeA().filter(a => !a.guest && !a.crown && a.kind !== S.mate && hypot(a.x, a.z) < 60), a = all.filter(a => near(a.x, a.z) < 18).sort((p, q) => near(p.x, p.z) - near(q.x, q.z))[0]; if (!a) return; hat.want = 0; hat.a = a; hat.i = (S.air.d || 0) % 5; hat.st = 'worn'; hat.wait = 0; hat.n = 0; wearHat(a, true); }
  function hatOff() { if (hat.a && hat.st !== 'off' && c.homeA().includes(hat.a)) wearHat(hat.a, false); hat.st = 'off'; hat.a = null; if (hat.m) hat.m.visible = false; }
  function say(a, t, sec = 4) { a.say = sec; a.tag.textContent = tr(t); a.tag.classList.add('talk'); }
  /* 바람이 부는 쪽으로, 아무것도 없는 자리에 내려앉는다 */
  function fly(r0, r1, sec) { let at = null; const d0 = atan2(.86, .5); for (let i = 0; i < 140 && !at; i++) { const a = d0 + rnd(-.5, .5) * (1 + i * .06), r = rnd(r0, r1), x = hat.x + sin(a) * r, z = hat.z + cos(a) * r; if (c.open(x, z) && c.yardFree(x, z) && hypot(x, z) < 24 && z > -9 && hypot(x - hero.x, z - hero.z) > 3.2) at = [x, z]; } at ??= [hero.x + (hero.x > 0 ? -5 : 5), clamp(hero.z, -2, 10)]; hat.from.set(hat.x, hat.y, hat.z); hat.to.set(at[0], .12, at[1]); hat.st = 'fly'; hat.t = 0; hat.len = sec; wx.blow(1.6); sfx.puff(); c.sfx.whee?.(.4); }
  function hatStep(dt, open) {
    const h = hat; if (h.st === 'off') { if (h.want && kind === 'wind' && (h.t += dt) > 1.5) hatReset(); return; } if (h.a && !c.homeA().includes(h.a)) { h.st = 'off'; h.a = null; h.m.visible = false; return; } h.t += dt; const a = h.a, ok = free(open) && c.world() === a.m.parent;
    if (h.st === 'worn') { /* 잔치에 가느라 자리를 비운 친구 대신 다른 친구를 고른다 */ if (a.x > 400 || near(a.x, a.z) > 26) { hatReset(); return; } if (ok && near(a.x, a.z) < 12) h.wait += dt; if (h.wait > 5.5) { h.x = a.x; h.z = a.z; h.y = 1.5; wearHat(a, false); h.m.visible = true; c.jump(a); say(a, '앗, 내 모자!', 4); a.wait = 4; fly(6, 9.5, 3.2); hint(tr('바람에 모자가 날아갔어요! 모자를 잡아 줘요.'), 4.4); } return; }
    h.m.visible = true; let ry = h.spin, rx = 0, rz = 0, s = 1;
    if (h.st === 'fly') { const u = min(1, h.t / h.len), e = 1 - (1 - u) ** 1.7; h.x = mix(h.from.x, h.to.x, e) + sin(u * 9) * (1 - u) * .7; h.z = mix(h.from.z, h.to.z, e) + cos(u * 7) * (1 - u) * .5; h.y = mix(h.from.y, h.to.y, u) + sin(u * PI) * (h.len > 2 ? 2.7 : 1.7) + sin(u * 14) * .16 * (1 - u); h.spin += dt * 7 * (1 - u * .8); rx = sin(h.t * 5) * .5 * (1 - u); rz = cos(h.t * 4.3) * .5 * (1 - u); if (Math.random() < dt * 9) burst(h.x, h.y, h.z, 1, 'leaf', ['#8fd06a', '#ffd35c', '#ffb3cf'], 1.2, .14); if (u >= 1) { h.st = 'rest'; h.t = 0; sfx.soft(64, .2); burst(h.x, .1, h.z, 5, 'puff', ['#fff6e0'], 1.2, .14); } }
    else if (h.st === 'rest') { const w = max(0, sin(h.t * 1.7)) ** 3; rz = sin(h.t * 22) * .09 * w; h.y = .12 + w * .05; const d = near(h.x, h.z); if (ok && d < 1.45) { if (h.n < 2) { h.n++; hint(tr(h.n === 1 ? '앗, 또 날아가요!' : '이번엔 꼭 잡아요!'), 2.2); sfx.boing(); hero.hop = hero.hop > 0 ? hero.hop : 1; fly(4.2, 6.4, 1.5); } else { h.st = 'hold'; h.t = 0; sfx.friend(6); hero.cheer = 1.2; burst(h.x, 1, h.z, 14, 'star', RAIN, 3.6, .16); hint(tr('잡았다! {0}에게 돌려줘요.', c.nameOf(a.kind)), 4); say(a, '여기예요, 여기!', 5); } } }
    else if (h.st === 'hold') { const b = hero.a + PI / 2, k = 1 - Math.exp(-dt * 9); h.x += (hero.x + sin(b) * .78 - h.x) * k; h.z += (hero.z + cos(b) * .78 - h.z) * k; h.y += ((hero.y || 0) + 1.42 + sin(T * 2.6) * .05 - h.y) * k; h.spin = hero.a; rz = -.12; s = .9; if (h.t % 9 > 4 && h.t % 9 < 4 + dt * 1.5) { say(a, '여기예요, 여기!', 3); c.jump(a); } a.wait = max(a.wait, 1); if (ok && near(a.x, a.z) < 2.3) { h.st = 'give'; h.t = 0; h.from.set(h.x, h.y, h.z); sfx.whee?.(.5); } }
    else if (h.st === 'give') { const u = min(1, h.t / .7); h.x = mix(h.from.x, a.x, u); h.z = mix(h.from.z, a.z, u); h.y = mix(h.from.y, 1.35, u) + sin(u * PI) * .9; h.spin += dt * 9 * (1 - u); a.wait = 3; if (u >= 1) { h.m.visible = false; h.st = 'done'; h.t = 0; wearHat(a, true); say(a, '고마워요! 이제 꼭 쓰고 있을게요.', 5); a.cheer = 2; c.jump(a); sfx.friend(7); burst(a.x, 1.8, a.z, 16, 'heart', ['#ff6f91', '#ffb3c6', '#ffd24a'], 3.4, .18); later(() => hub.award('hat'), 1100); } return; } else { h.m.visible = false; return; }
    h.m.position.set(h.x, h.y, h.z); h.m.rotation.set(rx, ry, rz); h.m.scale.setScalar(s);
  }

  /* ---------- 무지개: 잃어버린 일곱 빛깔 찾기 ---------- */
  const hue = { on: 0, got: [], n: 0, dab: null, idle: 0, m: null, stem: null, M: [], fill: [], wait: 0, fall: 0 };
  function hueReset() { hue.got = []; hue.n = 0; hue.on = 0; hue.wait = 12; hue.fall = 0; hue.want = 0; hue.idle = 0; hue.M = []; hue.fill = BANDS.map(() => 1); paintBands(); badge(); }
  /* 환하게 떠 있던 무지개에서 빛깔이 마을로 흩어진다 */
  function hueFall() { hue.wait = 0; hue.on = 1; hue.fall = 2.2; badge(); sfx.twinkle(); BANDS.forEach((b, i) => later(() => { const [x, y, z] = wx.arc(.14 + i * .12); burst(x, y, z, 9, 'star', [b, '#ffffff'], 4.5, .42, { up: 1 }); sfx.note(SCALE[6 - i] + 5, .35); }, i * 170)); }
  function paintBands() { const b = wx.bands; if (b) for (let i = 0; i < 7; i++) b[i] = hue.on || hue.all || hue.wait ? hue.fill[i] : 1; }
  /* 누른 자리의 빛깔을 다음 그림에서 읽는다 */
  function dab(e) { if (!hue.on || kind !== 'bow' || e.dabbed || show || c.flying() || c.riding() || c.others() || c.title() || c.touring()) return false; hue.dab = { x: e.clientX, y: e.clientY }; return true; }
  const buf = new Uint8Array(4 * 81);
  function peek(renderer, again) {
    const q = hue.dab; if (!q) return; hue.dab = null; const gl = renderer.getContext(), k = gl.drawingBufferWidth / innerWidth, w = min(9, max(3, Math.round(3 * k))) | 1, x = clamp(Math.round(q.x * k) - (w >> 1), 0, gl.drawingBufferWidth - w), y = clamp(gl.drawingBufferHeight - Math.round(q.y * k) - (w >> 1), 0, gl.drawingBufferHeight - w); let L = [];
    renderer.setRenderTarget(null); if (gl.PIXEL_PACK_BUFFER) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.readPixels(x, y, w, w, gl.RGBA, gl.UNSIGNED_BYTE, buf); const vote = [0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < w * w; i++) for (const j of hueOf(buf[i * 4], buf[i * 4 + 1], buf[i * 4 + 2])) vote[j]++; L = vote.map((v, i) => [v, i]).filter(v => v[0] >= w * w * .3 && !hue.got[v[1]]).sort((a, b) => b[0] - a[0]); hue.last = vote; if (!L.length) return again({ clientX: q.x, clientY: q.y, dabbed: 1 }); found(L[0][1], q.x, q.y);
  }
  function found(i, x, y) {
    if (hue.got[i] || !hue.on) return; hue.got[i] = 1; hue.n++; hue.idle = 0; sfx.pop(); sfx.note(SCALE[6 - i] + 12, .6); const o = document.createElement('i'); o.className = 'hueorb'; o.style.setProperty('--c', BANDS[i]); o.style.transform = `translate(${x}px,${y}px) scale(.4)`; document.body.append(o); orbs.push(o); void o.offsetWidth; o.style.transform = `translate(${x}px,${y - 46}px) scale(1.25)`;
    const n = hue.n; later(() => { const p = c.project(...wx.arc(tall ? .5 : clamp(.5 + (x / innerWidth - .5) * .8, .2, .8))); o.style.transition = 'transform .75s cubic-bezier(.5,-.2,.6,1),opacity .25s .6s'; o.style.transform = `translate(${p[0]}px,${max(-20, p[1])}px) scale(.7)`; o.style.opacity = 0; }, 330); later(() => { o.remove(); orbs = orbs.filter(q => q !== o); hue.lit = i; hue.fill[i] = max(hue.fill[i], .11); hue.want = (hue.want || 0) | 1 << i; sfx.twinkle(); hop(); if (n === 7) { hue.on = 0; hue.all = 1; badge(); later(rideStart, 1500); } }, 1080);
    hint(n === 7 ? tr('일곱 빛깔을 모두 찾았어요!') : tr('{0} 빛깔을 찾았어요! {1}/7', tr(NAMES[i]), n), 2.4);
  }
  /* 못 찾은 빛깔의 버섯이 곁에 돋아난다 */
  function sprout(asked) {
    const L = BANDS.map((_, i) => i).filter(i => !hue.got[i] && !hue.M.some(q => q.i === i)); hue.idle = 0; if (!L.length) { hint(tr('일곱 빛깔 버섯이 곁에 있어요. 톡 눌러 봐요!'), 3); return; } const take = asked ? L : L.slice(0, 2);
    take.forEach((i, n) => { let at = null; for (let j = 0; j < 60 && !at; j++) { const a = (n - (take.length - 1) / 2) * (tall ? .42 : .5) + rnd(-.1, .1) + (j > 20 ? rnd(-1.5, 1.5) : 0), r = rnd(2.2, 3.4) + j * .03, x = hero.x + sin(a) * r, z = hero.z + cos(a) * r * .55 + .3; if (c.yardFree(x, z) && c.open(x, z) && hue.M.every(q => hypot(q.x - x, q.z - z) > .75)) at = [x, z]; } if (at) { hue.M.push({ i, x: at[0], z: at[1], t: -n * .12, a: rnd(TAU) }); later(() => { sfx.boing(); burst(at[0], .3, at[1], 5, 'leaf', ['#8fd06a', BANDS[i]], 2.2, .13); }, n * 120); } }); hint(tr('빛깔 버섯이 돋아났어요! 톡 눌러 봐요.'), 3);
  }
  function hueStep(dt, open) {
    const up = hue.m; if (hue.want) { let k = 0; for (let i = 0; i < 7; i++) if (hue.want >> i & 1) { hue.fill[i] = min(1, hue.fill[i] + dt * 1.3); if (hue.fill[i] >= 1) hue.want &= ~(1 << i); k = 1; } if (k) paintBands(); } if (hue.wait && kind === 'bow' && free(open) && (hue.wait -= dt) <= 0) hueFall(); if (hue.fall > 0) { hue.fall -= dt; for (let i = 0; i < 7; i++) if (!hue.got[i]) hue.fill[i] = clamp((hue.fall - .2 - (6 - i) * .17) / .8, 0, 1); paintBands(); } if (hue.on && kind === 'bow' && free(open)) { hue.idle += dt; if (hue.idle > 24) sprout(0); }
    const on = hue.M.length > 0; if (up.visible !== on) up.visible = hue.stem.visible = on; if (!on) return; hue.M.forEach((q, j) => { q.t += dt; const gone = hue.got[q.i] || kind !== 'bow'; q.g = clamp((q.g || 0) + (gone ? -dt * 2.2 : q.t > 0 ? dt * 2.6 : 0), 0, 1); const k = q.g, s = (k < 1 && !gone ? k * (1 + sin(k * PI) * .35) : k) * 1.05, w = sin(T * 1.8 + j * 2) * .05; put(up, j, q.x, 0, q.z, s, w, q.a, w); put(hue.stem, j, q.x, 0, q.z, s, w, q.a, w); up.setColorAt(j, C(BANDS[q.i])); }); hue.M = hue.M.filter(q => !((hue.got[q.i] || kind !== 'bow') && q.g <= 0)); up.count = hue.stem.count = hue.M.length; up.instanceMatrix.needsUpdate = hue.stem.instanceMatrix.needsUpdate = true; if (up.instanceColor) up.instanceColor.needsUpdate = true;
  }

  /* ---------- 무지개가 다 칠해지면 구름을 타고 건너간다 ---------- */
  const ride = { m: null, g: null, S: [], y: 0, vy: 0, n: 0 }, A1 = 1.3, A2 = 3.3, A3 = 10.4;
  function rideStart() {
    if (kind !== 'bow') { hue.n = 0; hub.award('hue'); return; } if (c.busy() || c.flying() || c.riding() || c.sheet() !== null) return later(rideStart, 1200); if (c.village.seat) return later(rideStart, 1500); c.stopWalk(); hero.sp = 0; let at = null; const e = wx.arc(1); for (let i = 0; i < 200 && !at; i++) { const a = i * 2.4, r = i * .05, x = e[0] - 1.5 + sin(a) * r, z = e[2] + 3 + cos(a) * r; if (c.open(x, z) && c.yardFree(x, z)) at = [x, z]; } at ??= [2, 8];
    show = { k: 'bow', len: A3 + 1.7, t: 0, x: hero.x, z: hero.z, at, a: 0 }; ride.y = ride.vy = 0; ride.n = 0; ride.m.visible = true; ride.S = Array.from({ length: 11 }, (_, i) => ({ u: .1 + i * .08, up: i % 3 === 1 ? 2.75 : 1.5, got: 0 })); ride.g.visible = true; hint(tr('무지개가 다리가 됐어요! 톡 누르면 폴짝 뛰어요.'), 4); sfx.whee(.8); c.hush?.(true);
  }
  function hopRide() { if (show?.k === 'bow' && ride.y < .05 && show.t > A2 - .4 && show.t < A3) { ride.vy = 7.4; sfx.hop?.(); sfx.boing(); } }
  function rideAt(t) {
    const s = show, up = 1.05, p = wx.arc(0); if (t < A1) { const u = ease(t / A1); return [s.x, .62 * u, s.z, 0]; } if (t < A2) { const u = ease((t - A1) / (A2 - A1)); return [mix(s.x, p[0], u), mix(.62, up, u) + sin(u * PI) * 1.6, mix(s.z, p[2], u) , -PI / 2 * (p[0] < s.x ? 1 : -1)]; }
    if (t < A3) { const u = (t - A2) / (A3 - A2), v = u < .5 ? u * u * .6 + u * .7 : 1 - ((1 - u) ** 2 * .6 + (1 - u) * .7), q = wx.arc(v), r = wx.arc(min(1, v + .01)), o = wx.arc(max(0, v - .01)), dx = r[0] - o[0], dy = r[1] - o[1], l = hypot(dx, dy) || 1; return [q[0] - dy / l * 1.9, q[1] + dx / l * 1.9 + .35, q[2], PI / 2, v, atan2(dy, dx)]; }
    const q = rideAt(A3 - .001), u = ease(clamp((t - A3) / 1.4, 0, 1)); return [mix(q[0], s.at[0], u), mix(q[1], 0, u), mix(q[2], s.at[1], u), mix(PI / 2, 0, u)];
  }
  function rideStep(dt) {
    const s = show; if (s?.k !== 'bow') { if (ride.m.visible) ride.m.visible = ride.g.visible = false; return; } const p = rideAt(s.t), on = s.t < A3; ride.y += ride.vy * dt; ride.vy -= 17 * dt; if (ride.y <= 0) { ride.y = 0; ride.vy = 0; } hero.x = p[0]; hero.y = p[1] + ride.y; hero.z = p[2]; hero.sp = 0; c.turn(hero, p[4] !== undefined ? .55 : p[3] * .6, dt * 6); if (ride.y > .1) hero.cheer = .4;
    const come = clamp(s.t / .7, 0, 1), off = clamp((s.t - A3 - .5) / 1.1, 0, 1), k = ease(come) * (1 - off); O.position.set(p[0] - (1 - ease(come)) * 3, p[1] - .2 - off * .1 + (1 - come) * 2, p[2] + .02); O.rotation.set(0, 0, (p[5] || 0) * .35); O.scale.setScalar(max(.001, k)); O.updateMatrix(); ride.m.setMatrixAt(0, O.matrix); ride.m.instanceMatrix.needsUpdate = true; if (on && Math.random() < dt * 16) burst(p[0] - .6, p[1], p[2], 1, 'star', RAIN, 1.2, .13);
    ride.S.forEach((q, i) => { if (!q.at) { const a = wx.arc(q.u), r = wx.arc(q.u + .01), o = wx.arc(q.u - .01), dx = r[0] - o[0], dy = r[1] - o[1], l = hypot(dx, dy); q.at = [a[0] - dy / l * (1.9 + q.up), a[1] + dx / l * (1.9 + q.up) + .35, a[2]]; } if (!q.got && hypot(q.at[0] - hero.x, q.at[1] - hero.y - 1) < 1.05) { q.got = 1; const n = ride.n++; sfx.note(SCALE[n % 10] + 12, .4); burst(...q.at, 9, 'star', ['#ffe27a', '#ffffff', RAIN[n % RAIN.length]], 3.2, .16); } put(ride.g, i, ...q.at, q.got ? 0 : .3 * ease(clamp(s.t - A1 - i * .06, 0, 1)), 0, T * 2.4 + i, 0); }); ride.g.instanceMatrix.needsUpdate = true;
  }
  function rideEnd() { hero.y = 0; hero.x = show?.at?.[0] ?? hero.x; ride.m.visible = ride.g.visible = false; hue.all = 0; c.hush?.(false); }

  /* ---------- 흐름 ---------- */
  function showEnd() { const q = show; if (q.k === 'bow') rideEnd(); show = null; if (q.k === 'frog') choirEnd(); else if (q.k === 'ice') hub.award('flake'); else if (q.k === 'bow') { hue.n = 0; paintBands(); hub.award('hue'); } }
  function sky(k) {
    if (!live) return; const was = kind; kind = k; if (k === 'rain') { if (!hub.done('pud') && !(pud.on && pud.n)) pudReset(); } else if (was === 'rain' && !show) pud.on = 0; if (k === 'snow') { if (!hub.done('flake') && !ice.on) iceReset(); } else if (ice.on) ice.on = 0; if (k === 'wind') { if (!hub.done('hat') && hat.st === 'off') hatReset(); } else { hat.want = 0; if (hat.st === 'worn') hatOff(); } if (k === 'bow') { if (!hub.done('hue') && !hue.on && !hue.all && !hue.wait) hue.n && hue.n < 7 ? (hue.on = 1) : hueReset(); } else hue.on = hue.wait = 0; paintBands(); badge();
  }
  function start() {
    live = true; kind = 'clear'; show = null; orbs = []; pud.m = inst('wx_frog', () => toyGeo('frog'), MAT.soft, 8); pud.m.castShadow = true; pud.L = []; pud.on = 0; pud.n = 0; iceMake(); ice.on = 0; ice.F = []; hue.m = inst('wx_cap', capGeo, MAT.soft, 7); hue.stem = inst('wx_stem', stemGeo, MAT.soft, 7); for (let i = 0; i < 7; i++) hue.m.setColorAt(i, C(BANDS[i])); hue.M = []; hue.on = hue.wait = hue.fall = 0; hue.n = 0; hue.got = []; hue.want = 0; hue.all = 0; hue.dab = null; hat.st = 'off'; hat.want = 0; hat.a = null; const h = petItem('straw', (S.air?.d || 0) % 5); h.userData.sky = 1; h.castShadow = true; h.visible = false; hat.m = c.add(h);
    ride.m = inst('wx_ride', rideGeo, MAT.food, 1); ride.g = inst('wx_star', () => new Clay().add(SHAPES.star, '#ffd84a', [0, 0, 0], [1, 1, 1]).add(SHAPES.star, '#fff0a0', [0, 0, .08], [.7, .7, .9]).build(), LIT, 11); pill = document.createElement('button'); pill.id = 'bWx'; pill.className = 'pill'; pill.hidden = true; pill.onclick = poke; document.body.append(pill);
  }
  function stop() { if (!live) return; live = false; if (show?.k === 'bow') { hero.y = 0; c.hush?.(false); } show = null; pill?.remove(); pill = null; orbs.forEach(o => o.remove()); orbs = []; hat.a = null; hat.st = 'off'; pud.L = []; ice.F = []; hue.M = []; hue.dab = null; }
  function step(dt, t, open) {
    if (!live) return; T = t; if (show) { show.t += dt; if (show.t > show.len) showEnd(); } const k = pill.dataset.k, hide = !(k && open && !show && !c.busy() && !c.flying() && !c.title() && !c.touring()); if (pill.hidden !== hide) pill.hidden = hide; pudStep(dt, open); iceStep(dt, open); hatStep(dt, open); hueStep(dt, open); rideStep(dt);
  }
  return {
    start, stop, step, sky, dab, peek, found, sprout, hopRide, rideStart, /* 말풍선이 나올 때 맞춰 흩어진다 */ hueFall() { if (hue.wait) hue.wait = min(hue.wait, wx.K.bow > .97 ? .05 : 2.4); }, get dabbing() { return !!hue.dab; }, get busy() { return !!show; }, get st() { return { kind, show: show?.k, pud: pud.n, pudOn: pud.on, ice: ice.n, F: ice.F.map(q => [q.st, q.x, q.y, q.z]), hat: hat.st, hx: hat.x, hz: hat.z, hn: hat.n, friend: hat.a && [hat.a.kind, hat.a.x, hat.a.z], hue: hue.n, got: hue.got, M: hue.M.map(q => [q.i, q.x, q.z]), vote: hue.last, stars: ride.n }; },
    redo: { pud: () => { pud.n = 0; pudReset(); }, flake: iceReset, hat: hatReset, hue: hueReset },
    tap() { if (!show) return false; if (show.k === 'bow') hopRide(); else if (show.t > 2.4 && show.k === 'frog') pud.L.forEach(q => { q.hop = 1; }); return true; },
    pose(m) { if (show?.k === 'bow' && show.t > A1 * .6) { m.b.armL.rotation.set(-.25, 0, .75 + .2 * sin(T * 4)); m.b.armR.rotation.set(-.25, 0, -.75 - .2 * sin(T * 4 + 1)); } else if (hat.st === 'hold' && !c.riding() && hero.sp < 1) m.b.armR.rotation.set(-1.2, 0, -.5); },
    view(l, e, tl) {
      tall = tl; if (!show) return false; const f = tl ? 1.4 : 1; if (show.k === 'bow') { /* 카메라가 뒤처지지 않게 조금 앞을 본다 */ const k = ease(clamp(show.t / 1.6, 0, 1)), [x, y, z] = rideAt(min(show.t + .3, A3 + 1.3)), d = tl ? 14 : 8.8; l.set(x + (show.t > A2 && show.t < A3 ? .5 : 0), y + 1.15 + ride.y * .3, z); e.set(x * .96, y + mix(5, 2.1, k), z + d); return true; }
      const p = sin(show.a), q = cos(show.a), d = show.d * f, hi = show.k === 'ice' ? clamp((show.t - 2.6) / 1.6, 0, 1) : 0; l.set(show.x + p * (show.k === 'frog' ? .8 : 0), mix(show.k === 'frog' ? .75 : 1.5, 2.6, hi), show.z + q * (show.k === 'frog' ? .8 : 0)); e.set(show.x + p * d, mix(show.k === 'frog' ? 3 : 2.6, 2.4, hi), show.z + q * d); return true;
    },
  };
}
