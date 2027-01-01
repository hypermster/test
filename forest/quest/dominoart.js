// 도르르 도미노의 모양: 도미노, 잠자리와 종, 바위와 꽃밭, 냇물과 다리, 두더지 굴, 구슬, 마당 둘레
import { THREE, Clay, SHAPES, MAT, mesh, rnd, own, RAIN, TREES, PROPS } from './kit.js';
import { DIRS } from './dominorule.js';
import { lawn, mow, grove } from './nature.js';
const { sin, cos, PI, min, max, abs, hypot, round } = Math, TAU = PI * 2, HP = PI / 2;
export const DW = .56, DH = .84, DT = .15;          // 도미노 너비, 높이, 두께
/* 모서리를 둥글린 판 */
export function slab(w, h, d, r = .05, y0 = 0) { const s = new THREE.Shape(), x = w / 2 - r, y = h - r; s.absarc(x, y0 + r, r, -HP, 0, false); s.absarc(x, y0 + y, r, 0, HP, false); s.absarc(-x, y0 + y, r, HP, PI, false); s.absarc(-x, y0 + r, r, PI, PI * 1.5, false); /* 이음 줄은 저절로 생긴다: 같은 점을 두 번 찍으면 모서리에 뾰족한 조각이 난다 */ const b = r * .5, g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 3 }); g.translate(0, 0, -d / 2 + b); return g; }
const O = new THREE.Object3D(), Y = new THREE.Vector3(0, 1, 0), K = new THREE.Color();
/* 도미노 무리: 몸통과 앞뒤의 하얀 무늬가 같은 자리를 나눠 쓴다 */
export function pile(c, n, face = true) {
  const G = new THREE.Group(), body = own(new THREE.InstancedMesh(slab(DW, DH, DT, .06), new THREE.MeshLambertMaterial(), n)); body.castShadow = body.receiveShadow = true; body.frustumCulled = false; G.add(body); let mark = null;
  if (face) { const b = new Clay(); for (const s of [-1, 1]) { b.add('box', '#ffffff', [0, DH * .5, s * (DT / 2 + .004)], [DW * .7, .028, .012]); for (const [y, L] of [[.72, [[-.12, .07], [.12, .07], [0, -.07]]], [.27, [[-.12, .08], [.12, .08], [-.12, -.08], [.12, -.08], [0, 0]]]]) for (const [x, v] of L) b.add(new THREE.CylinderGeometry(.042, .042, .016, 10), '#ffffff', [x, DH * y + v, s * (DT / 2 + .003)], 1, [HP, 0, 0]); } mark = own(new THREE.InstancedMesh(b.build(), new THREE.MeshLambertMaterial({ color: '#fffdf6', vertexColors: true }), n)); mark.frustumCulled = false; mark.instanceMatrix = body.instanceMatrix; G.add(mark); }
  body.instanceMatrix.setUsage(THREE.DynamicDrawUsage); c.g.add(G); const q = new THREE.Quaternion();
  return {
    g: G, body, n, set count(v) { body.count = v; if (mark) mark.count = v; }, col(i, v) { body.setColorAt(i, K.set(v)); body.instanceColor.needsUpdate = true; },
    /* (x,y,z)에 a쪽을 보고 선 도미노가 th만큼 기운다. th < 0 이면 뒤로 */
    set(i, x, z, a, th = 0, s = 1, y = 0) { const p = Math.sign(th) * DT / 2; O.position.set(0, 0, 0); O.quaternion.setFromAxisAngle(Y, a); O.quaternion.multiply(q.setFromAxisAngle(O.position.set(1, 0, 0), th)); /* 아래 모서리를 짚고 돈다 */ const oz = p * (1 - cos(th)), oy = p * sin(th); O.position.set(x + sin(a) * oz, y + oy, z + cos(a) * oz); O.scale.setScalar(s); O.updateMatrix(); body.setMatrixAt(i, O.matrix); },
    flush() { body.instanceMatrix.needsUpdate = true; },
  };
}
/* 무지개 순서로 부드럽게 바뀌는 사탕 색 */
const HUE = ['#ff7d92', '#ffa66b', '#ffd45e', '#a5dc72', '#6fd6bd', '#77c3f5', '#a79df2', '#f29bd8'].map(q => new THREE.Color(q));
export const candy = i => { const v = i / 3.6 % HUE.length, k = v | 0; return K.copy(HUE[k]).lerp(HUE[(k + 1) % HUE.length], v - k).getStyle(); };

/* ---------- 마당 ---------- */
const round4 = (w, d, r) => { const s = new THREE.Shape(), x = w / 2 - r, y = d / 2 - r; s.absarc(x, y, r, 0, HP); s.absarc(-x, y, r, HP, PI); s.absarc(-x, -y, r, PI, PI * 1.5); s.absarc(x, -y, r, PI * 1.5, TAU); return s; };
/* 네모난 놀이 마당을 둘러싼 진짜 풀밭과 나무. front = 앞쪽에 비워 두는 만큼 */
export function around(c, W, D, low, back = 3, tint) {
  const P = c.stages[0], x1 = W / 2 + .5, z1 = D / 2 + .5; lawn(c, P, { r: 27, low, tall: .9 });
  grove(c, P, { r0: 5, r1: 26, n: 46, b: 30, p: 12, low, skip: (x, z) => z > -z1 && abs(x) < x1 + 2.4 || abs(x) < x1 + 1.2 && z > -z1 - back || z > z1 - 1, squash: 1, tint });
  const H = []; for (let x = -x1 + .5; x <= x1; x += .9) for (let z = -z1 + .5; z <= z1; z += .9) H.push({ x, z, r: .95 }); mow(H);
}
/* 마당 바닥: 둥근 돌을 깐 크림빛 놀이터 */
const paving = () => { const q = document.createElement('canvas'), g = q.getContext('2d'); q.width = q.height = 512; g.fillStyle = '#fbeed6'; g.fillRect(0, 0, 512, 512); let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = j * 64 + (i % 2 ? 32 : 0), y = i * 64, k = R(); g.fillStyle = k < .33 ? '#fdf3e0' : k < .66 ? '#f7e6c9' : '#fae9d2'; for (const o of [0, -512]) { g.beginPath(); g.roundRect(x + o + 3, y + 3, 58, 58, 16); g.fill(); } } const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(1 / 5.6, 1 / 5.6); return t; };
export function yard(c, W, D) {
  const G = new THREE.Group(); c.g.add(G);
  around(c, W, D, .14, 4.6);
  const floor = own(new THREE.Mesh(new THREE.ShapeGeometry(round4(W, D, 1.2), 10).rotateX(-HP), new THREE.MeshLambertMaterial({ map: paving() }))); floor.receiveShadow = true; G.add(floor);
  const rim = round4(W + .7, D + .7, 1.5), hole = round4(W, D, 1.2); rim.holes.push(hole); const edge = own(new THREE.Mesh(new THREE.ExtrudeGeometry(rim, { depth: .2, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 2, curveSegments: 8 }).rotateX(-HP), new THREE.MeshLambertMaterial({ color: '#f4b9c4' }))); edge.position.y = -.12; edge.castShadow = edge.receiveShadow = true; G.add(edge);
  /* 둘레의 나무와 꽃: 앞쪽(카메라 쪽)은 낮은 것만 */
  const b = new Clay(), T = [], x1 = W / 2 + .9, z1 = D / 2 + .9; const tuft = (x, z, k) => { const col = ['#ff9fb4', '#ffd25e', '#ffffff', '#b9a4f5'][k % 4]; b.add('ball', '#7cc65a', [x, .02, z], [.34, .2, .3]); for (let i = 0; i < 4; i++) { const a = i * HP + k; b.add('ball', col, [x + sin(a) * .2, .24 + (i % 2) * .06, z + cos(a) * .16], [.1, .09, .1]).add('ball', '#ffc93c', [x + sin(a) * .2, .31 + (i % 2) * .06, z + cos(a) * .16], .04); } };
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, u = (i / 26 * 2 - 1) * D / 2; tuft(s * (x1 + rnd(0, .9)), u, i); } for (let i = 0; i < 14; i++) tuft((i / 13 * 2 - 1) * W / 2, z1 + rnd(.1, .6), i + 2);
  /* 뒤쪽 울타리와 깃발 줄 */
  const fz = -z1 - 1.5, n = Math.ceil((W + 6) / .62); for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * (W / 2 + 3); b.add('box', '#fffaf2', [x, .5, fz], [.26, 1, .12]).add('ball', '#fffaf2', [x, 1.02, fz], [.17, .16, .09]); } for (const y of [.32, .72]) b.add('box', '#fff1de', [0, y, fz - .08], [W + 6.4, .13, .08]);
  const deco = own(new THREE.Mesh(b.build(), MAT.soft)); deco.material = new THREE.MeshLambertMaterial({ vertexColors: true }); deco.castShadow = true; deco.receiveShadow = true; G.add(deco);
  return { g: G, W, D };
}

/* ---------- 놓이는 것들 ---------- */
const BED = ['#ff9fb8', '#8fc9f2', '#b7a2ee', '#8fd6b4', '#ffc27a'];
/* 잠자리와 종: 이불 속에 누가 자고 있을까? */
export function bed(c, i, a) {
  const g = new THREE.Group(), col = BED[i % 5], base = mesh(c.G3('dmBed' + i % 5, () => { const b = new Clay(); b.add(new THREE.CylinderGeometry(.74, .8, .2, 28), '#fff4e2', [0, .1, 0]).add(new THREE.TorusGeometry(.74, .1, 10, 32), col, [0, .2, 0], 1, [HP, 0, 0]).add('ball', '#ffffff', [0, .3, -.32], [.46, .17, .28]); return b.build(); })), lid = mesh(c.G3('dmQuilt' + i % 5, () => { const b = new Clay().add('ball', col, [0, 0, 0], [.6, .5, .6]); b.add(new THREE.TorusGeometry(.585, .075, 8, 28), '#fffaf2', [0, .04, 0], 1, [HP, 0, 0]); for (let k = 0; k < 7; k++) { const t = k * TAU / 7, y = .24 + (k % 2) * .1, r = Math.sqrt(1 - (y / .5) ** 2) * .6; b.add(SHAPES[k % 2 ? 'star' : 'heart'], '#fffaf2', [sin(t) * r, y, cos(t) * r], [.085, .085, .05], [-.6, t, 0]); } return b.build(); }));
  lid.position.y = .28; g.add(base, lid);
  /* 종은 옆 기둥에 매달려 있다 */
  const post = mesh(c.G3('dmPost', () => new Clay().add('cyl', '#c98f5f', [.86, .75, 0], [.075, 1.5, .075]).add('ball', '#ffc93c', [.86, 1.54, 0], .11).add('cyl', '#c98f5f', [.52, 1.42, 0], [.05, .7, .05], [0, 0, HP]).build())), swing = new THREE.Group(), bell = mesh(c.G3('dmBell', () => new Clay().add('bell', '#ffcf4a', [0, -.3, 0], [.27, .34, .27]).add(new THREE.TorusGeometry(.25, .035, 8, 24), '#f0a92e', [0, -.45, 0], 1, [HP, 0, 0]).add('ball', '#c9743a', [0, -.5, 0], .075).build())); swing.position.set(.26, 1.42, 0); swing.add(bell); g.add(post, swing); g.rotation.y = a; return { g, base, lid, swing, bell };
}
/* 차례를 알려 주는 번호 깃발 */
export function badge(c, n) { const q = document.createElement('canvas'), k = q.getContext('2d'); q.width = q.height = 128; k.fillStyle = '#ffffff'; k.beginPath(); k.arc(64, 64, 62, 0, TAU); k.fill(); k.fillStyle = ['#ff6f91', '#5aa9ee', '#58b368', '#a07ae0'][n % 4]; k.beginPath(); k.arc(64, 64, 52, 0, TAU); k.fill(); k.fillStyle = '#fff'; k.font = `400 82px ${getComputedStyle(document.body).fontFamily}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(n + 1, 64, 70); const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; const m = own(new THREE.Sprite(new THREE.SpriteMaterial({ map: t }))); m.scale.setScalar(.82); return m; }
/* 비켜 가야 하는 것 다섯 가지. 반지름 1로 만들어 크기만 바꾼다 */
export const rock = (c, k) => mesh(c.G3('dmRock' + k, () => {
  const b = new Clay();
  if (k === 0) b.add('ball', '#c8c4d6', [0, .24, 0], [.86, .62, .78]).add('ball', '#d8d5e2', [.42, .16, .3], [.46, .36, .42]).add('ball', '#bdb8cc', [-.5, .12, .28], [.36, .28, .34]).add('ball', '#9fd473', [-.12, .74, -.05], [.46, .16, .4]);
  else if (k === 1) { b.add(new THREE.CylinderGeometry(.66, .8, .62, 24), '#b98258', [0, .3, 0]).add(new THREE.CylinderGeometry(.6, .6, .05, 24), '#f0cf9c', [0, .62, 0]).add(new THREE.TorusGeometry(.36, .025, 6, 24), '#c99a66', [0, .65, 0], 1, [HP, 0, 0]).add(new THREE.TorusGeometry(.17, .025, 6, 20), '#c99a66', [0, .65, 0], 1, [HP, 0, 0]); for (let i = 0; i < 4; i++) b.add('ball', '#a9734a', [sin(i * 1.7 + .4) * .78, .08, cos(i * 1.7 + .4) * .78], [.24, .16, .24]); }
  else if (k === 2) for (const [x, z, s, q] of [[0, -.05, 1, '#ff7f8e'], [.52, .32, .62, '#ffa66b'], [-.5, .3, .56, '#ff9fc0']]) { b.add('cyl', '#fff3df', [x, .28 * s, z], [.2 * s, .56 * s, .2 * s]).add('ball', q, [x, .62 * s, z], [.54 * s, .34 * s, .54 * s]); for (let i = 0; i < 5; i++) b.add('ball', '#ffffff', [x + sin(i * TAU / 5) * .34 * s, .82 * s, z + cos(i * TAU / 5) * .34 * s], [.09 * s, .05 * s, .09 * s]); }
  else if (k === 3) { b.add('ball', '#7cc65a', [0, .04, 0], [.92, .26, .92]); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = Math.sqrt(i / 11) * .72, q = ['#ff8fb4', '#ffd25e', '#ffffff', '#b9a4f5'][i % 4], x = sin(a) * r, z = cos(a) * r, y = .36 + (i % 3) * .08; for (let j = 0; j < 5; j++) b.add('ball', q, [x + sin(j * TAU / 5) * .1, y, z + cos(j * TAU / 5) * .1], [.075, .045, .075]); b.add('ball', '#ffb03c', [x, y + .03, z], .055); } }
  else { const C = [['#ff8fa8', -.36, .3, .16], ['#7fc8f0', .38, .3, .06], ['#ffd25e', 0, .3, -.44], ['#8fd68a', .02, .88, .02]]; C.forEach(([q, x, y, z], i) => b.add(slab(.58, .58, .58, .07, -.29), q, [x, y, z], 1, [0, i * .5, 0]).add(SHAPES[['heart', 'star', 'flower', 'star'][i]], '#fffaf2', [x + sin(i * .5) * .3, y, z + cos(i * .5) * .3], [.16, .16, .06], [0, i * .5, 0])); }
  return b.build();
}));
/* 시작 자리: 여기를 톡 밀면 도르르 */
export const pad = c => mesh(c.G3('dmPad', () => { const b = new Clay().add(new THREE.CylinderGeometry(.92, .98, .1, 36), '#ff8fa8', [0, .02, 0]).add(new THREE.CylinderGeometry(.76, .76, .06, 36), '#fff6ec', [0, .06, 0]); for (let k = 0; k < 8; k++) b.add('ball', RAIN[k % 6], [sin(k * TAU / 8) * .85, .09, cos(k * TAU / 8) * .85], [.06, .04, .06]); return b.build(); }));

/* ---------- 냇물과 다리 ---------- */
export function brook(c, M) {
  const s = M.stream, G = new THREE.Group(), L = (s.up ? M.W : M.D) + .02, n = 40, P = [], U = [], I = []; const mid = u => s.at + sin(u * s.f + s.p) * s.amp;
  const strip = (r, y) => { P.length = U.length = I.length = 0; for (let i = 0; i <= n; i++) { const u = (i / n - .5) * L, v = mid(u); for (const k of [-1, 1]) { P.push(...(s.up ? [u, y, v + k * r] : [v + k * r, y, u])); U.push(u, k); } if (i < n) { const a = i * 2; s.up ? I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const bank = own(new THREE.Mesh(strip(s.r + .2, .012), new THREE.MeshLambertMaterial({ color: '#8fd06a' }))), mat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform float t;
    void main(){float e=abs(v.y),a=sin(v.x*3.1-t*2.2+sin(v.y*2.6+v.x)*1.2),b=sin(v.x*5.3-t*3.1+v.y*3.4);vec3 c=mix(vec3(.44,.8,.95),vec3(.6,.9,.98),smoothstep(.2,.95,e));c=mix(c,vec3(.92,.99,1.),smoothstep(.86,1.,a*.62+b*.42)*.75);c=mix(c,vec3(.95,1.,1.),smoothstep(.86,.97,e+a*.03)*.8);gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` }), water = own(new THREE.Mesh(strip(s.r, .024), mat)); bank.receiveShadow = true; G.add(bank, water);
  if (s.bridge != null) { const m = mesh(c.G3('dmBridge', () => { const b = new Clay(), w = 1.9, l = 2.1; for (let k = 0; k < 9; k++) b.add('box', k % 2 ? '#e0a877' : '#d2976a', [0, .02, (k / 8 - .5) * l], [w, .07, l / 9 - .025]); for (const x of [-1, 1]) { b.add('box', '#b97f55', [x * w / 2, .1, 0], [.13, .2, l + .1]); for (const z of [-1, 1]) b.add('cyl', '#b97f55', [x * w / 2, .28, z * l / 2], [.085, .56, .085]).add('ball', '#ff8fa8', [x * w / 2, .6, z * l / 2], .12); } return b.build(); })); const v = mid(s.bridge); m.position.set(...(s.up ? [s.bridge, .01, v] : [v, .01, s.bridge])); if (!s.up) m.rotation.y = HP; G.add(m); }
  G.userData.step = T => { mat.uniforms.t.value = T; }; return G;
}

/* ---------- 두더지 굴과 구슬 ---------- */
export const burrow = c => mesh(c.G3('dmHole', () => { const b = new Clay(); for (let k = 0; k < 9; k++) b.add('ball', k % 2 ? '#a9734a' : '#b98258', [sin(k * TAU / 9) * .5, .08, cos(k * TAU / 9) * .5], [.22, .17, .22]); return b.add(new THREE.CylinderGeometry(.42, .42, .05, 24), '#4a2f26', [0, .1, 0]).build(); }));
export const mole = c => mesh(c.G3('dmMole', () => { const b = new Clay().add('ball', '#8b6b5c', [0, .3, 0], [.34, .44, .32]).add('ball', '#f2dcc6', [0, .24, .16], [.23, .28, .2]).add('ball', '#a8877a', [0, .43, .27], [.17, .12, .13]).add('ball', '#ff8fa0', [0, .48, .39], [.07, .055, .05]); b.pair('ball', '#33221f', [.13, .57, .235], [.036, .045, .03]).pair('ball', '#ffb3c0', [.21, .43, .24], [.05, .035, .03]).pair('ball', '#ffc8b0', [.3, .3, .22], [.11, .09, .1]); b.add(new THREE.SphereGeometry(.31, 18, 9, 0, TAU, 0, HP), '#ffc93c', [0, .56, -.02]).add(new THREE.CylinderGeometry(.36, .36, .035, 20), '#ffb52e', [0, .57, 0]).add('ball', '#fff8d8', [0, .72, .26], [.08, .08, .05]); return b.build(); }));
export function marble(c) { const g = new THREE.Group(), plate = mesh(c.G3('dmPlate', () => { const b = new Clay().add(new THREE.CylinderGeometry(.5, .56, .12, 28), '#8f7be0', [0, .05, 0]).add(new THREE.TorusGeometry(.45, .05, 8, 28), '#ffd25e', [0, .12, 0], 1, [HP, 0, 0]); return b.build(); })), arrow = mesh(c.G3('dmArrow', () => { const s = new THREE.Shape([[-.14, .56], [.14, .56], [.14, .92], [.34, .92], [0, 1.36], [-.34, .92], [-.14, .92]].map(p => new THREE.Vector2(p[0], -p[1]))); return new Clay().add(new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: false }), '#ff6f91', [0, .1, 0], 1, [HP * -1, 0, 0]).build(); })), ball = mesh(c.G3('dmMarble', () => { const b = new Clay().add(new THREE.SphereGeometry(.34, 28, 20), '#6fc3f0', [0, 0, 0]); for (let k = 0; k < 3; k++) b.add(new THREE.TorusGeometry(.335, .035, 6, 32), ['#ffffff', '#ffd25e', '#ff8fa8'][k], [0, 0, 0], 1, [k * 1.05, k * .7, 0]); return b.build(); })); arrow.castShadow = false; ball.position.y = .44; g.add(plate, arrow, ball); return { g, arrow, ball, aim(d) { arrow.rotation.y = d * TAU / DIRS; } }; }
export { TREES, PROPS };
