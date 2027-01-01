// 콩알 대모험의 마당: 콩알만 한 눈으로 본 풀숲과 흙길, 키 큰 꽃, 버섯, 물웅덩이, 거인들의 물건
import { THREE, Clay, SHAPES, MAT, mesh, rnd, int, pick, clamp, mix, own, once } from './kit.js';
const C = Math.cos, S = Math.sin, PI = Math.PI, TAU = 6.28319, V2 = (x, y) => new THREE.Vector2(x, y), col = k => new THREE.Color(k);
/* ---------- 재질: 풀은 바람에 눕고, 지나가면 비켜 준다. 주인공을 가리는 것은 살짝 비쳐 보인다 ---------- */
export const YU = { uT: { value: 0 }, uMe: { value: new THREE.Vector4(0, 0, 0, 1.7) }, uH: { value: new THREE.Vector3(0, 0, -12) }, uCut: { value: 1 }, uDay: { value: new THREE.Color('#ffffff') } };
const SEE = 'uniform vec3 uH;uniform float uCut;uniform vec3 uDay;varying vec3 vV;float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n', CUT = '{float L=dot(uH,uH),s=dot(vV,uH)/L;if(s<.985&&uCut>0.){float d=length(vV-uH*s),r=mix(.4,2.5,s)*uCut,a=smoothstep(r,r*.6,d)*.94;if(ign(gl_FragCoord.xy)<a)discard;}}';
export function yardMat({ sway = 0, push = 0, flat = false, map, ...o } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: !map, map: map || null, ...o });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, YU);
    sh.vertexShader = 'uniform float uT;uniform vec4 uMe;varying vec3 vV;\n' + sh.vertexShader.replace('#include <project_vertex>', `vec4 wp=vec4(transformed,1.);float tall=1.;vec2 rt=modelMatrix[3].xz;
      #ifdef USE_INSTANCING
      tall=length(instanceMatrix[1].xyz);rt+=instanceMatrix[3].xz;wp=instanceMatrix*wp;
      #endif
      wp=modelMatrix*wp;
      ${sway ? `{float k=position.y*position.y;${flat ? 'k=position.y*.12;tall=1.;' : ''}wp.x+=(sin(uT*1.25+rt.x*.31+rt.y*.22)+.35*sin(uT*2.9+rt.x*1.7+rt.y))*${sway.toFixed(3)}*tall*k;wp.z+=cos(uT*1.05+rt.y*.33)*${(sway * .6).toFixed(3)}*tall*k;}` : ''}
      ${push ? `{vec2 d=wp.xz-uMe.xz;float q=length(d);wp.xz+=d/max(q,.05)*(1.-smoothstep(.1,uMe.w,q))*${push.toFixed(2)}*min(1.,position.y*3.)*step(uMe.y,wp.y+1.5);}` : ''}
      vec4 mvPosition=viewMatrix*wp;vV=mvPosition.xyz;gl_Position=projectionMatrix*mvPosition;`);
    sh.fragmentShader = SEE + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + CUT + 'diffuseColor.rgb*=uDay;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + (o.side === THREE.DoubleSide ? 'normal=normalize(vNormal);' : ''));
  };
  m.customProgramCacheKey = () => 'yard' + sway + push + flat + !!map + (o.side || 0); return m;
}
export const YM = { blade: yardMat({ sway: .06, push: 1.5, side: THREE.DoubleSide }), leaf: yardMat({ sway: .03, push: .5, side: THREE.DoubleSide }), tall: yardMat({ sway: .035, flat: true }), prop: yardMat(), glass: new THREE.MeshLambertMaterial({ color: '#cdeeff', emissive: '#5fb4e6', emissiveIntensity: .35, transparent: true, opacity: .74 }) };
// 여러 모양을 색까지 그대로 하나로 붙인다: [[모양, 옮길 자리(Matrix4)]]
export function fuse(L) {
  const P = [], N = [], K = [], I = [], v = new THREE.Vector3(), n3 = new THREE.Matrix3(); for (const [g, m] of L) { const a = g.attributes, at = P.length / 3; if (m) n3.getNormalMatrix(m); for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i); if (m) v.applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i); if (m) v.applyMatrix3(n3).normalize(); N.push(v.x, v.y, v.z); K.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)); } for (let i = 0; i < g.index.count; i++) I.push(at + g.index.getX(i)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g;
}
const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(...(Array.isArray(s) ? s : [s, s, s])));
// 잎 한 장: (0,0,0)에서 높이 1까지. shape(t) = 너비, bend = 앞으로 휘는 만큼, fold = 가운데가 접힌 만큼
export function leaf({ n = 5, w = .1, shape = t => Math.pow(1 - t, .8) * Math.min(1, .62 + t * 2.4), bend = .3, fold = .5, lo = '#2f6f35', hi = '#a6de62', vein = 1.12, x = 0, y = 0, z = 0, ry = 0, lean = 0, len = 1 } = {}) {
  const P = [], N = [], K = [], I = [], A = col(lo), B = col(hi), q = new THREE.Color(); for (let i = 0; i <= n; i++) { const t = i / n, hw = w * shape(t), Y = t * (1 - bend * bend * .4 * t * t), Z = bend * t * t; for (const s of [-1, 0, 1]) { P.push(s * hw, Y * len, (Z + (s ? fold * hw : 0)) * len); N.push(s * .5, .72, .55); q.copy(A).lerp(B, Math.pow(t, .75)).multiplyScalar(s ? 1 : vein); K.push(q.r, q.g, q.b); } if (i) { const a = (i - 1) * 3, b = i * 3; for (const k of [0, 1]) I.push(a + k, a + k + 1, b + k, a + k + 1, b + k + 1, b + k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); if (x || y || z || ry || lean) g.applyMatrix4(at(x, y, z, lean, ry)); return g;
}
const G = {
  blade: () => leaf(), blade2: () => leaf({ w: .075, bend: .55, hi: '#c3ea72' }),
  // 넓은 잎 포기
  plantain: () => fuse(Array.from({ length: 6 }, (_, k) => [leaf({ n: 6, w: .3, shape: t => Math.pow(S(Math.min(1, t * .94 + .06) * PI), .75) * (1 - t * .25) + .04, bend: .75, fold: .28, lo: '#3f7f3c', hi: '#8ccc58', vein: 1.3, lean: .28, ry: k * 1.047 + (k % 2) * .2, len: 1 - (k % 3) * .14 })])),
  // 짧은 풀 한 줌
  tuft: () => fuse(Array.from({ length: 5 }, (_, k) => [leaf({ n: 3, w: .13, bend: .5, lo: '#4a8a3f', hi: '#b7e476', lean: .2 + (k % 2) * .2, ry: k * 1.2566, len: 1 - (k % 3) * .2 })])),
};
const stemOf = (b, h, r, q = '#6fae4a', sway = .5) => { const n = 6; for (let i = 0; i < n; i++) { const t = (i + .5) / n; b.add('tube', q, [S(t * 2.2) * sway, h * t, 0], [r * (1.25 - t * .5), h / n * 1.08, r * (1.25 - t * .5)], [0, 0, -C(t * 2.2) * sway * 2.2 / h]); } return S(2.2) * sway; };
const HEAD = {
  daisy: (b, c) => { for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; b.add('lo', k % 2 ? c : '#fff3f6', [C(a) * 1.02, (k % 2) * .06, S(a) * 1.02], [.72, .09, .25], [0, -a, .1]); } b.add('mid', '#ffcf40', [0, .14, 0], [.52, .3, .52]); for (let k = 0; k < 12; k++) { const a = k * 2.4, r = .1 + Math.sqrt(k) * .105; b.add('bit', '#f2a72e', [C(a) * r, .4 - r * r * .5, S(a) * r], .075); } },
  tulip: (b, c, d) => { for (let k = 0; k < 6; k++) { const a = k * 1.047, i = k % 2; b.add('mid', i ? d : c, [C(a) * .42, .78 + i * .06, S(a) * .42], [.5, 1.05, .3], [S(a) * .16, -a + PI / 2, -C(a) * .16]); } b.add('lo', d, [0, .4, 0], [.62, .5, .62]); },
  cosmos: (b, c, d) => { for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; b.add('mid', c, [C(a) * .92, .04, S(a) * .92], [.72, .08, .44], [0, -a, .16]).add('lo', d, [C(a) * .5, .12, S(a) * .5], [.3, .05, .16], [0, -a, .16]); } b.add('mid', '#ffd24a', [0, .16, 0], [.36, .24, .36]); },
  puff: b => { b.add('lo', '#e9efe2', [0, .9, 0], .2); for (let k = 0; k < 60; k++) { const y = 1 - 2 * (k + .5) / 60, r = Math.sqrt(1 - y * y), a = k * 2.39996; b.add('stem', '#f2f5ea', [C(a) * r * .55, .9 + y * .55, S(a) * r * .55], [.012, .7, .012], [Math.acos(y) * S(a), 0, -Math.acos(y) * C(a), 'XYZ'].slice(0, 3)).add('bit', '#ffffff', [C(a) * r * 1.0, .9 + y * 1.0, S(a) * r * 1.0], .13); } },
  sun: (b, c) => { for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; b.add('lo', k % 2 ? c : '#ffb92e', [C(a) * 1.35, (k % 2) * .09, S(a) * 1.35], [.72, .1, .26], [0, -a, .12]); } b.add('mid', '#8a5a35', [0, .1, 0], [.95, .3, .95]); for (let k = 0; k < 34; k++) { const a = k * 2.4, r = Math.sqrt(k / 34) * .84; b.add('bit', k % 3 ? '#6b4128' : '#b27a42', [C(a) * r, .4 - r * r * .22, S(a) * r], .085); } },
};
// 키 큰 꽃 한 송이. h = 줄기 길이, tilt = 얼굴을 앞으로 숙인 만큼
export function flower(kind, h, c = '#ffffff', d = '#ff8fb0', tilt = .75, r = .17) {
  const b = new Clay(), x = stemOf(b, h, r), head = new Clay(); HEAD[kind](head, c, d); const L = [[b.build()], [head.build(), at(x, h, 0, kind === 'tulip' || kind === 'puff' ? .12 : tilt)]];
  for (let k = 0; k < 3; k++) L.push([leaf({ n: 5, w: .16, shape: t => Math.pow(S(Math.min(1, t * .92 + .08) * PI), .7) + .03, bend: .7, lo: '#4a8a3f', hi: '#94d060', vein: 1.25 }), at(S((.12 + k * .16) * 2.2) * .5, h * (.08 + k * .17), 0, .5, k * 2.3 + .6, 0, h * (.34 - k * .05))]); return fuse(L);
}
const lathe = (pts, n = 28) => new THREE.LatheGeometry(pts.map(p => V2(...p)), n);
/* ---------- 버섯 ---------- */
export const shroom = {
  // 비를 피하는 우산 버섯
  umb: (c = '#e59a5c', s = '#fff0d8') => { const b = new Clay().add(lathe([[0, 0], [.62, .02], [.5, .5], [.36, 1.4], [.34, 2.6], [.5, 3.2], [0, 3.3]], 18), '#fff3df').add('ring', '#ffe3c0', [0, 2.35, 0], [.5, .5, .5], [PI / 2, 0, 0]).add(lathe([[0, 3.05], [1.3, 3], [2.35, 2.86], [2.72, 2.82], [2.78, 2.98], [2.5, 3.55], [1.75, 4.18], [.8, 4.5], [0, 4.56]], 34), c); for (let k = 0; k < 22; k++) { const a = k / 22 * TAU; b.add('box', '#f7ddb8', [C(a) * 1.5, 2.9, S(a) * 1.5], [2.1, .14, .04], [0, -a, 0]); } for (const [a, r, q] of [[.4, 1.1, .4], [1.7, 1.75, .3], [2.6, .9, .34], [3.7, 1.8, .38], [4.7, 1.2, .3], [5.6, 1.9, .28], [0, .1, .36]]) { const y = 4.56 - Math.pow(r / 2.75, 2.2) * 1.62; b.add('lo', s, [C(a) * r, y, S(a) * r], [q, .12, q], [S(a) * r * .28, 0, -C(a) * r * .28]); } return b.build(); },
  // 밟으면 튀어 오르는 버섯
  hop: (c = '#ff6f6f') => { const b = new Clay().add(lathe([[0, 0], [.5, .02], [.4, .4], [.42, .85], [0, .9]], 16), '#fff3df').add(lathe([[0, .72], [.9, .68], [1.26, .7], [1.3, .84], [1.1, 1.14], [.6, 1.36], [0, 1.42]], 28), c); for (const [a, r, q] of [[.5, .62, .2], [1.9, .8, .16], [3, .5, .18], [4.1, .82, .19], [5.3, .66, .17]]) b.add('lo', '#ffffff', [C(a) * r, 1.42 - r * r * .43, S(a) * r], [q, .07, q], [S(a) * r * .75, 0, -C(a) * r * .75]); return b.build(); },
};
/* ---------- 흙길 그림 ---------- */
let CRUMB; const crumb = () => { if (CRUMB) return CRUMB; const N = 256, k = document.createElement('canvas'), g = k.getContext('2d'); k.width = k.height = N; g.fillStyle = '#c2c2c2'; g.fillRect(0, 0, N, N); for (let i = 0; i < 420; i++) { const x = rnd(N), y = rnd(N), r = rnd(1.5, 9), v = 150 + rnd(105) | 0; g.fillStyle = `rgba(${v},${v},${v},${rnd(.25, .7).toFixed(2)})`; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * rnd(.6, 1), 1, 0, 7); g.fill(); } } CRUMB = new THREE.CanvasTexture(k); CRUMB.wrapS = CRUMB.wrapT = THREE.RepeatWrapping; CRUMB.anisotropy = 4; CRUMB.userData.keep = 1; return CRUMB; };
export function soil(c, shapes, R) {
  const Z = 2 * (R + 30), N = 1024, k = document.createElement('canvas'), g = k.getContext('2d'), q = N / Z, u = v => (v / Z + .5) * N; k.width = k.height = N; g.fillStyle = '#4c7d3a'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 900; i++) { g.fillStyle = pick(['#5a8f43', '#42713a', '#527f3c', '#639a48']); g.globalAlpha = .35; g.beginPath(); g.ellipse(rnd(N), rnd(N), rnd(.6, 2.6) * q, rnd(.4, 1.6) * q, rnd(3), 0, 7); g.fill(); } g.globalAlpha = 1;
  const wob = shapes.map(() => [rnd(6), rnd(.05, .16)]), blob = (s, e, i) => { const r = s.r + e; if (r <= 0) return; g.beginPath(); for (let j = 0; j <= 26; j++) { const a = j / 26 * TAU, w = r * (1 + S(a * 5 + wob[i][0]) * wob[i][1] * .35); g.lineTo(u(s.x + C(a) * w), u(s.z + S(a) * w)); } g.fill(); };
  for (const [e, f, h] of [[.9, '#5f9443', 1], [.45, '#7fae52', 1], [.12, '#a9824f', 0], [-.12, '#c89f6c', 0], [-.55, '#dcb988', 0], [-1.15, '#e8cb9f', 0]]) { g.fillStyle = f; shapes.forEach((s, i) => { if (!s.hid || h) blob(s, e - (s.hid ? .5 : 0), i); }); }
  g.globalAlpha = .5; for (const s of shapes) if (!s.hid) for (let i = 0; i < s.r * 7; i++) { const a = rnd(TAU), r = Math.sqrt(Math.random()) * s.r * .96; g.fillStyle = pick(['#b98d5a', '#f3dcb6', '#cfa672', '#a67c4c']); g.beginPath(); g.ellipse(u(s.x + C(a) * r), u(s.z + S(a) * r), rnd(.05, .24) * q, rnd(.04, .16) * q, rnd(3), 0, 7); g.fill(); } g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.MeshLambertMaterial({ map: t }), D = { value: crumb() }; m.defines = { G_GROUND: '' };
  m.onBeforeCompile = sh => { sh.uniforms.uCr = D; sh.uniforms.uDay = YU.uDay; sh.vertexShader = 'varying vec2 vG;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position.xy;'); sh.fragmentShader = 'uniform sampler2D uCr;uniform vec3 uDay;varying vec2 vG;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat cr=texture2D(uCr,vG*.17).r*.6+texture2D(uCr,vG*.052+.3).r*.4;diffuseColor.rgb*=(.62+cr*.52)*uDay;'); }; m.customProgramCacheKey = () => 'yardsoil';
  const f = own(new THREE.Mesh(new THREE.PlaneGeometry(Z, Z), m)); f.rotation.x = -PI / 2; f.receiveShadow = true; c.g.add(f); return f;
}
// 잔뜩 심기: 가까운 것끼리 묶어서 화면 밖의 묶음은 그리지 않는다. list = [{x,y,z,a,s,c,rx}]
const O = new THREE.Object3D(), K = new THREE.Color(); O.rotation.order = 'YXZ';
export function field(c, geo, mat, list, cell = 15, shadow = false) {
  const B = {}, R = []; for (const p of list) (B[Math.floor(p.x / cell) + ',' + Math.floor(p.z / cell)] ??= []).push(p);
  for (const k in B) { const L = B[k], m = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((p, i) => { O.position.set(p.x, p.y || 0, p.z); O.rotation.set(p.rx || 0, p.a || 0, p.rz || 0); Array.isArray(p.s) ? O.scale.set(...p.s) : O.scale.setScalar(p.s ?? 1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, K.set(p.c || '#ffffff')); }); m.castShadow = shadow; m.receiveShadow = shadow; m.computeBoundingSphere(); m.boundingSphere.radius += 2; c.g.add(m); R.push(m); } return R;
}
// 모양은 기억해 두고, 모험이 끝나면 화면 장치에서만 내린다
const kept = {}; export const tidy = () => { for (const k in kept) kept[k].dispose(); };
export const geo = (c, k, f) => kept[k] ??= f(), leafGeo = (c, k) => geo(c, k, G[k]);
/* ---------- 물웅덩이 ---------- */
export function pond(c, x, z, r) {
  const U = { uR: { value: r }, uT: YU.uT, uDay: YU.uDay, uRip: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 9, 0)) } }, m = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = 'varying vec2 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position.xy;'); sh.fragmentShader = `uniform float uR,uT;uniform vec3 uDay;uniform vec4 uRip[10];varying vec2 vP;\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    {float a=atan(vP.y,vP.x),e=uR*(1.+sin(a*5.+1.)*.02+sin(a*3.)*.02),q=length(vP)/e;if(q>1.)discard;vec2 w=vP*.85;
    float n=sin(w.x*1.3+uT*.7+sin(w.y*1.1+uT*.5)*1.5)+sin(w.y*1.7-uT*.6+sin(w.x*.9-uT*.4)*1.3),ca=pow(1.-abs(sin(n*1.25)),7.);
    vec3 k=mix(vec3(.16,.55,.80),vec3(.44,.83,.90),smoothstep(.45,.97,q));k=mix(k,vec3(.88,.97,.98),smoothstep(.955,.985,q)*.75);k+=ca*.17;k+=vec3(.5,.45,.5)*smoothstep(.5,1.4,n)*.14;
    for(int i=0;i<10;i++){vec4 p=uRip[i];if(p.z>1.6)continue;float d=length(vP-p.xy);k+=(smoothstep(.16,0.,abs(d-p.z*1.9*p.w))+.6*smoothstep(.12,0.,abs(d-p.z*1.2*p.w)))*(1.-p.z/1.6)*.5;}
    diffuseColor.rgb=k*uDay;}`); }; m.customProgramCacheKey = () => 'yardpond';
  const f = own(new THREE.Mesh(new THREE.CircleGeometry(r * 1.05, 56), m)); f.rotation.x = -PI / 2; f.position.set(x, .07, z); c.g.add(f); let k = 0;
  return { x, z, r, m: f, rip(px, pz, w = 1) { U.uRip.value[k++ % 10].set(px - x, -(pz - z), 0, w); }, step(dt) { for (const p of U.uRip.value) p.z += dt; } };
}
// 빛기둥: 어디로 가야 하는지 멀리서도 보인다
export function beacon(c, col = '#fff2a8', h = 9, r = .9) { const g = new THREE.CylinderGeometry(r * 1.25, r, h, 20, 1, true); g.translate(0, h / 2, 0); const m = own(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { q: { value: new THREE.Color(col) }, k: { value: .55 }, h: { value: h } }, vertexShader: 'varying float y;varying vec3 n,v;uniform float h;void main(){y=position.y/h;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float y;varying vec3 n,v;uniform vec3 q;uniform float k;void main(){gl_FragColor=vec4(q*k*pow(abs(dot(normalize(n),normalize(v))),1.5)*pow(1.-y,1.4),1.);}' }))); m.renderOrder = 5; c.g.add(m); return m; }

/* ---------- 거인들의 물건: 마당 둘레에 놓인다 ---------- */
const TOY = {
  pot: () => { const b = new Clay().add(lathe([[0, 0], [4.2, 0], [4.4, .4], [5.6, 9.4], [6.6, 9.4], [6.8, 9.9], [6.8, 12], [6.5, 12.3], [5.9, 12.3], [5.7, 11.4], [0, 11.2]], 40), '#dd8a5c').add('disc', '#7a5238', [0, 11.3, 0], [5.7, .3, 5.7]).add('box', '#f3b98e', [0, 6, 0], [.01, .01, .01]); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; b.add('mid', '#fff0dc', [C(a) * 5.05, 5.2, S(a) * 5.05], [.62, .62, .16], [0, PI / 2 - a, 0]); } return fuse([[b.build()], ...[0, 1, 2, 3, 4].map(k => [flower(['daisy', 'cosmos', 'tulip'][k % 3], 7 + k % 2 * 2, ['#ffffff', '#ff9fc4', '#ffcf4a'][k % 3], '#ff7f9f', .8, .24), at(C(k * 1.4) * 2.9, 11, S(k * 1.4) * 2.9, 0, 0, 0, 1.5)])]); },
  can: () => { const b = new Clay().add(lathe([[0, 0], [5.2, 0], [5.4, .5], [5, 9], [4.6, 9.6], [0, 9.8]], 36), '#6fc3e8').add('ring', '#4fa6d2', [0, .7, 0], [5.4, 5.4, 1], [PI / 2, 0, 0]).add('ring', '#4fa6d2', [0, 8.8, 0], [5, 5, 1], [PI / 2, 0, 0]).add(new THREE.TorusGeometry(4.4, .5, 10, 30, PI), '#4fa6d2', [0, 9, 0], 1, [0, 0, 0]).add('cyl', '#6fc3e8', [7.4, 6.4, 0], [.9, 9.4, .9], [0, 0, -.78]).add('cone', '#ffd24a', [11.3, 10.3, 0], [2.6, 2.4, 2.6], [0, 0, 2.36]).add('disc', '#fff0b8', [12.1, 11.1, 0], [2.6, .3, 2.6], [0, 0, 2.36]); b.add(SHAPES.heart, '#fff4f8', [0, 5, 5], [1.7, 1.7, .5]); return b.build(); },
  ball: () => { const b = new Clay(); ['#ff7f7a', '#fff6e6', '#ffd24a', '#fff6e6', '#6fc3e8', '#fff6e6'].forEach((q, k) => b.add(new THREE.SphereGeometry(6, 10, 22, k * 1.0472, 1.0472), q, [0, 6, 0])); return b.add('disc', '#fff', [0, 11.95, 0], [1.4, .2, 1.4]).build(); },
  boot: () => { const b = new Clay(); for (const s of [0, 1]) { const x = s * 6.4; b.add('cyl', '#ffc93c', [x, 6.4, 0], [2.6, 9, 2.7]).add('ball', '#ffc93c', [x, 2.2, 2.6], [2.7, 2.3, 4]).add('ring', '#ffe08a', [x, 10.8, 0], [2.6, 2.7, 1.6], [PI / 2, 0, 0]).add('disc', '#7a5238', [x, 10.9, 0], [2.4, .1, 2.5]).add('box', '#e79a2c', [x, .4, 1.6], [4.6, .8, 8]).add('mid', '#fff3c4', [x - 1, 3.3, 4.6], [.5, .3, .8]); } return b.build(); },
  spade: () => new Clay().add('cyl', '#c98d5e', [0, 12, 0], [.75, 10, .75]).add('ball', '#ff7f7a', [0, 17.4, 0], [1.2, 1.5, 1.2]).add('cyl', '#cfd6e2', [0, 6.6, 0], [.55, 2, .55]).add('ball', '#dfe5ee', [0, 2.6, 0], [2.7, 4.4, .5]).add('ball', '#c3cbd9', [0, 2.6, .24], [.4, 3.6, .4]).build(),
  slat: () => new Clay().add('box', '#fffaf2', [0, 11, 0], [4.4, 22, .9]).add('cone', '#fffaf2', [0, 23.6, 0], [3.1, 3.4, .64], [0, PI / 4, 0]).build(),
};
export const toy = (c, k) => geo(c, 'toy_' + k, TOY[k]);
