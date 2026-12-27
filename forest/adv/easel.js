// 요술 크레파스의 그림: 종이 그림책 무대, 크레파스 결, 살아나는 그림들
import { THREE, Clay, SHAPES, MAT, mesh, TREES, PROPS, many, own, once, mix, clamp } from './kit.js';
import { life } from '../models.js';
import { triangles, WOOD, JELLY, CLOUD } from './doodle.js';
const C = Math.cos, S = Math.sin, PI = Math.PI, TAU = 6.28319, col = h => new THREE.Color(h);
const EDGE = '#75607f';
export const HUES = ['#ff6f6a', '#ff9f3d', '#f5c32c', '#66c35e', '#4fa9ee', '#9a7cf0'], JAM = '#ff86bd', SKYB = '#9fdcff', LINE = '#5d4a66';

/* ---------- 크레파스 결 ---------- */
// uFront 왼쪽은 색이 칠해진 곳, 오른쪽은 아직 연필 그림. uDab = 그림을 그린 자리마다 번지는 색
export const INK = { uFront: { value: -99 }, uWipe: { value: -99 }, uDab: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) } };
const NOISE = `float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}
float waxy(vec2 p){float s=n1(vec2(dot(p,vec2(.82,.57))*1.1,dot(p,vec2(-.57,.82))*13.)),t=n1(p*30.);return smoothstep(.12,.7,s*.62+t*.5);}\n`;
const DAB = `uniform float uFront,uWipe;uniform vec3 uDab[8];
float inked(vec2 p){float z=abs(fract(p.y*1.15)-.5)*1.1+n1(p*2.3)*.7,l=smoothstep(.0,.12,uFront-p.x-z);for(int i=0;i<8;i++){vec3 d=uDab[i];if(d.z>0.)l=max(l,1.-smoothstep(d.z-.12,d.z,distance(p,d.xy)+n1(p*3.)*.6+z*.25));}return l;}
float kept(vec2 p){return smoothstep(-.06,.06,p.x-uWipe+(abs(fract(p.y*.9)-.5)-.25)*.9+n1(p*2.6)*.35);}\n`;
export function wax({ local = false, top, pebbles = false, keep = false, ...o } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, INK, top ? { uTop: { value: col(top) } } : {});
    s.vertexShader = 'varying vec3 vWp,vWn;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      ${local ? 'vWp=position;vWn=normal;' : `mat4 wm=modelMatrix;
      #ifdef USE_INSTANCING
      wm=modelMatrix*instanceMatrix;
      #endif
      vWp=(wm*vec4(transformed,1.)).xyz;vWn=mat3(wm)*objectNormal;`}`);
    s.fragmentShader = 'varying vec3 vWp,vWn;\n' + NOISE + (local ? '' : DAB) + (top ? 'uniform vec3 uTop;\n' : '') + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {vec3 wn=normalize(vWn);vec2 wp=wn.y>.6?vWp.xz:vWp.xy;${top ? 'diffuseColor.rgb=mix(diffuseColor.rgb,uTop,step(.55,wn.y));' : ''}
      ${pebbles ? 'if(wn.y<.5){float k=n1(vWp.xy*1.7);diffuseColor.rgb*=.93+.1*step(.62,k)+.05*step(.8,k);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.8,smoothstep(-.4,-7.,vWp.y));}' : ''}
      float w=waxy(wp);vec3 q=mix(mix(vec3(1.,.985,.95),diffuseColor.rgb,.7),diffuseColor.rgb,w);
      ${local || keep ? `diffuseColor.rgb=${local ? 'q' : 'mix(vec3(1.,.99,.965),diffuseColor.rgb,kept(vWp.xy))'};` : `float l=inked(vWp.xy),g=dot(diffuseColor.rgb,vec3(.3,.55,.15));vec3 e=mix(vec3(1.,.985,.95),vec3(.86,.84,.9),clamp(1.15-g*1.1,0.,1.)*(.35+.65*w));
      diffuseColor.rgb=mix(vec3(1.,.99,.965),mix(e,q,l)+l*(1.-l)*vec3(.9,.7,.3),kept(vWp.xy));`}}`);
  };
  m.customProgramCacheKey = () => 'wax' + local + !!top + pebbles + keep; return m;
}
export const WAX = wax({ local: true }), PAINT = wax(), JELLO = wax({ local: true, transparent: true, opacity: .92, emissive: '#5a1838' }), PUFF = wax({ local: true, emissive: '#33506a' });

/* ---------- 그림책의 다섯 가지 그림 ---------- */
export const THEMES = [
  { sky: ['#a9defa', '#fdf6d8'], hills: ['#bfe3a6', '#9ed48b', '#85c779'], top: '#8fd672', soil: '#d9a36a', buried: ['#eec491', '#c48a55', '#f7dcae'], edge: '#6fbf57', trees: ['green', 'cherry'], props: ['mushroom', 'rock'], sun: '#ffd24a', petals: ['#ff9fc4', '#fff3a8', '#ffffff'], fog: '#dff1f6' },
  { sky: ['#ffd9a8', '#fff3d6'], hills: ['#f6c98a', '#eeb06a', '#e29a5a'], top: '#e9b44c', soil: '#b9774c', buried: ['#d39a6c', '#9c603c', '#f0c48a'], edge: '#d1903a', trees: ['maple', 'redmaple'], props: ['pumpkin', 'leaves', 'mushroom'], sun: '#ff9a4a', petals: ['#ff8f5a', '#ffd24a', '#e8604a'], fog: '#fdebd0' },
  { sky: ['#7f86d8', '#d8c8f6'], hills: ['#9a9be0', '#8286d0', '#6f74c0'], top: '#86c3b4', soil: '#8a78b8', buried: ['#a998d6', '#74639f', '#d8c6f6'], edge: '#5fa798', trees: ['pine', 'green'], props: ['mushroom', 'rock'], sun: '#fff0a8', moon: true, petals: ['#fff3a8', '#bfe8ff', '#ffc4ea'], fog: '#c3b9ec' },
  { sky: ['#bfe6fb', '#f4fbff'], hills: ['#dcecf8', '#c6dff2', '#b3d2ec'], top: '#f6fbff', soil: '#a9c3e2', buried: ['#c9dcf2', '#8fadd2', '#ffffff'], edge: '#ffffff', trees: ['pine'], props: ['snowman', 'rock'], sun: '#ffe28a', petals: ['#ffffff', '#bfe0ff', '#ffd9ea'], fog: '#e6f3fb' },
  { sky: ['#ffc7de', '#fff0f4'], hills: ['#ffd8c2', '#ffc4d8', '#e6c4f6'], top: '#ffb3cf', soil: '#d99a78', buried: ['#f2c0a2', '#c07f60', '#ffdcc8'], edge: '#ff8fb8', trees: ['lolly', 'lolly2', 'cotton'], props: ['cupcake', 'gumdrop', 'cane'], sun: '#ffe06a', petals: ['#ffffff', '#ffe27a', '#a7e0f5'], fog: '#ffe2ec' },
];
// 뒤에 세우는 큰 그림: 크레파스로 쓱쓱 칠한 하늘과 언덕
const BW = 44, BH = 34, PX = 28;
export function backdrop(c, T, R) {
  const q = document.createElement('canvas'), g = q.getContext('2d'); q.width = BW * PX; q.height = BH * PX; g.scale(PX, PX); g.lineCap = g.lineJoin = 'round'; const Y = y => BH - 14 - y, X = x => x + BW / 2 - 4.3;   // 땅의 높이 0이 아래에서 14
  const s = g.createLinearGradient(0, 0, 0, Y(-1)); s.addColorStop(.15, T.sky[0]); s.addColorStop(1, T.sky[1]); g.fillStyle = s; g.fillRect(0, 0, BW, BH); g.globalAlpha = .16; g.strokeStyle = '#ffffff'; for (let i = 0; i < 150; i++) { g.lineWidth = R.r(.05, .16); const x = R.r(-2, BW), y = R.r(0, BH - 12), l = R.r(1.5, 5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * .5); g.stroke(); } g.globalAlpha = 1;
  const ink = (w = .07) => { g.strokeStyle = LINE; g.lineWidth = w; g.globalAlpha = .55; g.stroke(); g.globalAlpha = 1; }, blob = (x, y, r, k = 1) => { g.moveTo(X(x) + r, Y(y)); g.ellipse(X(x), Y(y), r, r * k, 0, 0, TAU); };
  const sx = R.r(.6, 2.2), sy = R.r(5.7, 6.3); g.beginPath(); blob(sx, sy, .95); g.fillStyle = T.sun; g.fill(); ink();
  if (T.moon) { for (let i = 0; i < 46; i++) { const x = R.r(-14, 22), y = R.r(4.6, 17), r = R.r(.06, .17); g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * PI / 5 - PI / 2, z = k % 2 ? r * .45 : r; g.lineTo(X(x) + C(a) * z, Y(y) + S(a) * z); } g.closePath(); g.fillStyle = '#fff6c0'; g.fill(); } }
  else for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, r = k % 2 ? 1.6 : 1.4; g.beginPath(); g.moveTo(X(sx) + C(a) * 1.16, Y(sy) + S(a) * 1.16); g.lineTo(X(sx) + C(a) * r, Y(sy) + S(a) * r); g.strokeStyle = T.sun; g.lineWidth = .15; g.stroke(); }
  g.fillStyle = LINE; for (const k of [-.3, .3]) { g.beginPath(); g.ellipse(X(sx) + k, Y(sy) - .1, .075, .11, 0, 0, TAU); g.fill(); } g.beginPath(); g.arc(X(sx), Y(sy) + .08, .24, .25, PI - .25); g.strokeStyle = LINE; g.lineWidth = .07; g.stroke(); g.fillStyle = '#ff8f8f88'; for (const k of [-.55, .55]) { g.beginPath(); g.ellipse(X(sx) + k, Y(sy) + .14, .15, .1, 0, 0, TAU); g.fill(); }
  for (let i = 0; i < 9; i++) { const x = -14 + i * 4.2 + R.r(-1, 1), y = R.r(5.2, 13), r = R.r(.45, .85); if (Math.abs(x - sx) < 2.4 && Math.abs(y - sy) < 1.7) continue; g.beginPath(); blob(x, y, r, .8); blob(x + r, y - .12, r * .75, .8); blob(x - r, y - .1, r * .7, .8); g.save(); g.lineWidth = .14; g.strokeStyle = LINE; g.globalAlpha = .4; g.stroke(); g.restore(); g.fillStyle = T.moon ? '#c9c4f4' : '#ffffff'; g.fill(); }
  T.hills.forEach((h, i) => { const y0 = 2.9 - i * .85, a = R.r(.9, 1.4), p = R.r(0, 6), f = R.r(.3, .42), top = x => y0 + S(x * f + p) * a + S(x * f * 2.1 + p) * .22; g.beginPath(); g.moveTo(0, BH); for (let x = 0; x <= BW; x += .5) g.lineTo(x, Y(top(x))); g.lineTo(BW, BH); g.closePath(); g.fillStyle = h; g.fill(); ink();
    for (let k = 0; k < 13; k++) { const x = R.r(0, BW), y = Y(top(x)) + .1, s1 = R.r(.26, .5); g.beginPath(); if (T.trees[0] === 'pine') { g.moveTo(x, y - s1 * 3); g.lineTo(x + s1, y); g.lineTo(x - s1, y); g.closePath(); } else g.ellipse(x, y - s1 * 1.2, s1, s1 * 1.1, 0, 0, TAU); g.fillStyle = [T.edge, T.top, h][k % 3]; g.fill(); ink(.05); } });
  const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.ShaderMaterial({ uniforms: { ...INK, m: { value: t } }, vertexShader: 'varying vec2 u;varying vec3 vWp;void main(){u=uv;vWp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWp,1.);}', fragmentShader: `varying vec2 u;varying vec3 vWp;uniform sampler2D m;\n${NOISE}${DAB}void main(){vec3 c=texture2D(m,u).rgb,p=vec3(1.,.985,.95);float w=waxy(vWp.xy*.8),g=dot(c,vec3(.3,.55,.15)),l=inked(vWp.xy);vec3 q=mix(mix(p,c,.72),c,w),e=mix(p,vec3(.74,.71,.79),smoothstep(.62,.2,g)*.9);e=mix(e,vec3(.93,.92,.95),smoothstep(.95,.55,g)*.35);gl_FragColor=vec4(mix(p,mix(e,q,l)+l*(1.-l)*vec3(.7,.55,.2),kept(vWp.xy)),1.);\n#include <colorspace_fragment>\n}` });
  const o = own(new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), m)); o.position.set(4.3, BH / 2 - 14, -2.7); c.add(o); o.userData.free = () => t.dispose(); return o;
}

/* ---------- 땅 ---------- */
const Z0 = -1.6, Z1 = .85;
export function ground(P, T) {
  const g = new THREE.Group(), s = new THREE.Shape(P.map(p => new THREE.Vector2(...p))), e = new THREE.ExtrudeGeometry(s, { depth: Z1 - Z0 - .1, bevelEnabled: true, bevelSize: 0, bevelThickness: .05, bevelSegments: 1, curveSegments: 1 }); e.translate(0, 0, Z0 + .05);
  const b = new Clay().add(e, T.soil, [0, 0, 0], 1), m = own(new THREE.Mesh(b.build(), wax({ top: T.top, pebbles: true }))); m.receiveShadow = true; m.castShadow = true; g.add(m); e.dispose();
  // 풀 가장자리: 윗면을 따라 톱니처럼 늘어진 잔디
  const t = new Clay(), l = new Clay(); for (let i = 0; i < P.length; i++) {
    const a = P[i], q = P[(i + 1) % P.length], dx = q[0] - a[0], dy = q[1] - a[1], L = Math.hypot(dx, dy); if (L < .01) continue; const nx = dy / L, ny = -dx / L, ux = dx / L, uy = dy / L;
    if (ny > .5) { const n = Math.max(1, Math.round(L / .34)), Q = [[0, .035]]; for (let k = 0; k < n; k++) Q.push([L * k / n, -.12], [L * (k + .5) / n, k % 2 ? -.34 : -.25]); Q.push([L, -.12], [L, .035]); const sh = new THREE.Shape(Q.map(([u, v]) => new THREE.Vector2(a[0] + ux * u + nx * v, a[1] + uy * u + ny * v))), x = new THREE.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: false }); x.translate(0, 0, Z1 - .03); t.add(x, T.edge); x.dispose(); }
    if (a[1] > -15 || q[1] > -15) { const n = Math.max(1, Math.round(L / .5)); for (let k = 0; k < n; k++) { const u = L * (k + .5) / n, r = L / n * .56; l.add('box', EDGE, [a[0] + ux * u, a[1] + uy * u, Z1 + .075], [r * 2, .042 + .014 * S(k * 2.3 + i), .02], [0, 0, Math.atan2(dy, dx) + S(k * 1.7 + i) * .012]); } }
  }
  // 땅속에 묻힌 것들: 조약돌, 별, 하트
  if (P[0][1] < -5) { const x = new Clay(), inn = (u, v) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > v !== P[j][1] > v && u < (P[j][0] - P[i][0]) * (v - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) k = !k; return k; }; for (let i = 0; i < 46; i++) { const u = -4.5 + (i * 7.31 + P.length * 1.7) % 18, v = 1.2 - (i * 3.77 + P.length) % 8.6, r = .1 + .07 * (i * 5 % 4); if ([[.5, 0], [-.5, 0], [0, .62], [0, -.5]].every(([a, b]) => inn(u + a, v + b))) { const h = T.buried[i % 3]; i % 5 === 0 ? x.add(SHAPES[['star', 'heart', 'flower', 'snow'][i / 5 % 4]], h, [u, v, Z1 + .01], [r * 1.25, r * 1.25, .12], [0, 0, i]) : x.add('mid', h, [u, v, Z1 - .02], [r * 1.3, r * .9, .07], [0, 0, i]); } } if (x.p.length) g.add(once(new THREE.Mesh(x.build(), PAINT))); }
  for (const [k, mt] of [[t, PAINT], [l, wax({ keep: true })]]) if (k.p.length) { const o = once(new THREE.Mesh(k.build(), mt)); o.receiveShadow = true; g.add(o); } return g;
}
// 땅 위의 나무와 꽃: 뒤쪽에만 심는다
export function garden(c, pg, T, R) {
  const tops = []; for (const P of pg.land) for (let i = 0; i < P.length; i++) { const a = P[(i + 1) % P.length], b = P[i]; if (b[0] - a[0] > .9 && Math.abs(b[1] - a[1]) < .02 && P[0][1] < -5 && !(pg.water && a[1] < pg.water.y)) tops.push([a[0], b[0], a[1]]); }
  const at = {}, put = (k, m, p) => (at[k] ??= { m, l: [] }).l.push(p), busy = (pg.props || []).map(p => p.x), ok = (x, w) => busy.every(b => Math.abs(b - x) > w);
  for (const [a, b, y] of tops) {
    for (let x = a + .7; x < b - .7; x += R.r(1.5, 2.6)) { const k = R.pick(T.trees), inn = x > .2 && x < pg.w - .2; if (inn && (!ok(x, 1.4) || R.hit(.45))) continue; put('t' + k, () => TREES[k]().build(), { x, y: y - .03, z: -1.05 - R.r(0, .35), s: inn ? R.r(.5, .66) : R.r(.7, 1.05), a: R.r(0, 6) }); }
    for (let x = a + .3; x < b - .3; x += R.r(.7, 1.5)) { if (R.hit(.4)) { const k = R.pick(T.props); if (ok(x, .8)) put('p' + k, () => PROPS[k]().build(), { x, y: y - .02, z: -.75 - R.r(0, .5), s: R.r(.4, .6), a: R.r(0, 6) }); } else put('f', () => SHAPES.flower.clone(), { x, y: y + .13, z: R.hit(.5) ? .62 : -.6, s: R.r(.1, .15), rz: R.r(0, 6), c: R.pick(T.petals) }); }
  }
  for (const k in at) { const q = at[k]; if (k === 'f') { const m = many(c, SHAPES.flower, FLOWER, q.l, false); m.receiveShadow = true; } else many(c, c.G3(k, q.m), PAINT, q.l); }
}
const FLOWER = wax({ vertexColors: false });

/* ---------- 물 ---------- */
export function pond(w) {
  const L = w.x1 - w.x0 + .3, g = new THREE.PlaneGeometry(L, 1, Math.ceil(L * 6), 1), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...INK, uTime: life.uTime, uD: { value: 1.6 }, uZ: { value: 0 } }, vertexShader: 'uniform float uTime,uD,uZ;varying vec2 v;varying vec3 vWp;void main(){vec3 p=position;float up=step(0.,p.y),w=sin(p.x*3.1+uTime*2.)*.045+sin(p.x*1.7-uTime*1.4)*.04;p.y=up>.5?w:-uD;v=vec2(p.x,p.y-w);p.z+=uZ*(1.-up);vWp=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWp,1.);}', fragmentShader: `uniform float uTime;varying vec2 v;varying vec3 vWp;\n${NOISE}${DAB}void main(){float l=inked(vWp.xy),w=waxy(vWp.xy*vec2(.8,1.4)),e=smoothstep(-.13,-.05,v.y);float r=smoothstep(.75,.95,sin(v.x*3.+sin(v.y*9.+uTime)*.7+uTime*.7)*.5+.5)*smoothstep(-.05,-.5,v.y);vec3 c=mix(vec3(.24,.62,.93),vec3(.45,.8,.98),w);c=mix(c,vec3(1.),max(e,r*.45));c=mix(vec3(.93,.94,.98)-.12*e,c,l);float k=kept(vWp.xy);gl_FragColor=vec4(mix(vec3(1.,.99,.965),c,k),mix(.55,.72+.2*e,l));\n#include <colorspace_fragment>\n}` });
  const f = own(new THREE.Mesh(g, m)); f.position.set((w.x0 + w.x1) / 2, w.y, Z1 - .02); f.renderOrder = 3; const o = new THREE.Group(); o.add(f);
  const t = own(new THREE.Mesh(new THREE.PlaneGeometry(L, Z1 - Z0), wax({ transparent: true, opacity: .8 }))); t.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(4).fill([.32, .72, .95]).flat(), 3)); t.rotation.x = -PI / 2; t.position.set((w.x0 + w.x1) / 2, w.y, (Z0 + Z1) / 2); t.renderOrder = 2; o.add(t); return o;
}

/* ---------- 그린 물건 ---------- */
const D = .4, sg = (v, p) => Math.sign(v) * Math.abs(v) ** p, RINGS = 12;
function sweep(b, P, r, hue) {
  const n = P.length, base = b.p.length / 3, dirs = []; for (let i = 0; i < n - 1; i++) { const dx = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1], l = Math.hypot(dx, dy) || 1; dirs.push([dx / l, dy / l]); } let rows = 0;
  const ring = (x, y, ux, uy, k, tip = 0) => { for (let j = 0; j < RINGS; j++) { const a = j / RINGS * TAU, cs = C(a), sn = S(a), u = sg(cs, .75) * r * k, z = sg(sn, .55) * D * (.55 + .45 * k), sh = .92 + .12 * cs; b.p.push(x - uy * u, y + ux * u, z); const N = [-uy * cs * 1.2 + ux * tip, ux * cs * 1.2 + uy * tip, sn], l = Math.hypot(...N) || 1; b.n.push(N[0] / l, N[1] / l, N[2] / l); b.c.push(hue.r * sh, hue.g * sh, hue.b * sh); } rows++; };
  const [ax, ay] = dirs[0], [ex, ey] = dirs.at(-1); for (const q of [1, .72, .4]) ring(P[0][0] - ax * r * S(q * PI / 2), P[0][1] - ay * r * S(q * PI / 2), ax, ay, Math.max(.02, C(q * PI / 2)), -q * 1.6);
  for (let i = 0; i < n; i++) { const a = dirs[Math.max(0, i - 1)], c = dirs[Math.min(n - 2, i)]; let ux = a[0] + c[0], uy = a[1] + c[1]; const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l; ring(P[i][0], P[i][1], ux, uy, Math.min(1.45, 1 / Math.max(.3, ux * a[0] + uy * a[1]))); }
  for (const q of [.4, .72, 1]) ring(P[n - 1][0] + ex * r * S(q * PI / 2), P[n - 1][1] + ey * r * S(q * PI / 2), ex, ey, Math.max(.02, C(q * PI / 2)), q * 1.6);
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < RINGS; j++) { const a = base + i * RINGS + j, c = base + i * RINGS + (j + 1) % RINGS; b.i.push(a, a + RINGS, c, c, a + RINGS, c + RINGS); }
}
// 눈과 웃는 입: 눈은 따로 두어 깜빡인다
function face(g, x, y, z, s, a, gap = 1, mouth = true) {
  const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.z = a; f.scale.setScalar(s); const e = once(new THREE.Mesh(new Clay().pair('ball', '#ffffff', [.3 * gap, 0, 0], [.26, .3, .16]).pair('mini', '#3a2a33', [.27 * gap, -.01, .14], [.14, .18, .06]).pair('mini', '#ffffff', [.22 * gap, .07, .2], .05).build(), MAT.soft)); f.add(e);
  if (mouth) f.add(once(new THREE.Mesh(new Clay().add('smile', '#a03a55', [0, -.27, .08], [.14, .13, .12], [0, 0, PI]).pair('mini', '#ff9fae', [.5, -.24, .02], [.12, .08, .04]).build(), MAT.soft))); g.add(f); return e;
}
export function doodle(o, hue) {
  const g = new THREE.Group(), body = new THREE.Group(), R = .15, h = col(o.kind === JELLY ? JAM : hue); g.add(body); const b = new Clay(); let eyes;
  const mid = () => { let k = 0, m = 0; for (let i = 0; i < o.pts.length - 1; i++) { const l = Math.hypot(o.pts[i + 1][0] - o.pts[i][0], o.pts[i + 1][1] - o.pts[i][1]); if (l > m) { m = l; k = i; } } const a = o.pts[k], q = o.pts[k + 1]; let t = Math.atan2(q[1] - a[1], q[0] - a[0]); if (C(t) < 0) t += PI; return [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2, t, m]; };
  if (o.kind === CLOUD) { const P = []; const add = (x, y, i) => P.push([x, y, i]); if (o.shape === 'ball') { for (let i = 0; i < 9; i++) add(C(i * .7) * o.r * .7, S(i * .7) * o.r * .7, i); add(0, 0, 9); b.add('ball', '#e4f4ff', [0, 0, 0], [o.r, o.r, .5]); } else { let i = 0; const Q = o.shape === 'shape' ? [...o.pts, o.pts[0]] : o.pts; for (let k = 0; k < Q.length - 1; k++) { const l = Math.hypot(Q[k + 1][0] - Q[k][0], Q[k + 1][1] - Q[k][1]), n = Math.max(1, Math.ceil(l / .3)); for (let j = 0; j < n + (k === Q.length - 2 ? 1 : 0); j++) add(mix(Q[k][0], Q[k + 1][0], j / n), mix(Q[k][1], Q[k + 1][1], j / n), i++); } } for (const [x, y, i] of P) { const r = .24 + .07 * S(i * 2.1), low = i % 3 === 0; b.add('mid', low ? '#cfeaff' : '#ffffff', [x, y - .1 + .03 * S(i * 1.3), .02 + .2 * S(i * 2.4)], [r * 1.12, r * .82, r * 1.15]); b.add('mid', '#bfe2fb', [x + .1, y - .2, -.05 + .15 * S(i)], [r * .9, r * .6, r]); } }
  else if (o.shape === 'ball') { const r = o.r + R * .4; b.add(BALL, '#' + h.getHexString(), [0, 0, 0], [r, r, Math.min(r, .72)]); }
  else if (o.shape === 'shape') { const s = new THREE.Shape(o.pts.map(p => new THREE.Vector2(...p))), e = new THREE.ExtrudeGeometry(s, { depth: D * 1.3, bevelEnabled: true, bevelSize: R, bevelThickness: .14, bevelSegments: 3, curveSegments: 1 }); e.translate(0, 0, -D * .65); b.add(e, '#' + h.getHexString()); e.dispose(); }
  else sweep(b, o.pts, R, h);
  const m = once(mesh(b.build(), o.kind === JELLY ? JELLO : o.kind === CLOUD ? PUFF : WAX)); m.receiveShadow = o.kind !== CLOUD; body.add(m);
  if (o.shape === 'ball') eyes = face(body, 0, o.r * .12, Math.min(o.r + .06, .72) * .9, clamp(o.r * .85, .3, .9), 0);
  else if (o.shape === 'shape') { let q = [0, 0], big = 0; for (const t of triangles(o.pts)) { const k = Math.abs((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0])); if (k > big) { big = k; q = [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3]; } } eyes = face(body, q[0] * .8, q[1] * .8 + .05, D * .65 + .13, clamp(Math.sqrt(big) * .55, .3, .8), 0); }
  else { const [x, y, a, l] = mid(), s = clamp(l * .22, .32, .5); eyes = face(body, x - S(a) * (R + .06), y + C(a) * (R + .06), D * .72, s, a, 1, false); body.add(once(new THREE.Mesh(new Clay().add('smile', '#7a3050', [x + S(a) * .02, y - C(a) * .02, D + .01], [.1 * s * 2.4, .075 * s * 2.4, .05], [0, 0, a + PI]).build(), MAT.soft))); }
  return { g, body, eyes, o, t: 0, b: 1 + Math.random() * 3, w: 0 };
}
const BALL = new THREE.SphereGeometry(1, 26, 18);
// 톡 튀어나오고, 눈을 깜빡이고, 말랑거린다
export function alive(v, dt) { const o = v.o; v.t += dt; v.g.position.set(o.x, o.y, 0); v.g.rotation.z = o.a; const p = Math.min(1, v.t * 3.4), k = 1 + 2.6 * (p - 1) ** 3 + 1.6 * (p - 1) ** 2; v.w = Math.max(0, v.w - dt * 1.8); const q = S(v.w * 22) * v.w * (o.kind === JELLY ? .22 : .08); v.body.scale.set(k * (1 - q * .4), k * (1 + q), k); if (v.eyes) { v.b -= dt; if (v.b < 0) v.b = 2 + Math.random() * 3.5; v.eyes.scale.y = v.b < .16 ? Math.max(.1, Math.abs(v.b - .08) / .08) : 1; } }

/* ---------- 크레파스 ---------- */
export function crayon(k) {
  const g = new THREE.Group(), b = new Clay(), hue = [null, JAM, SKYB][k], wrap = [null, '#ffd3e8', '#e3f5ff'][k]; // 끝이 원점, 몸통은 +x로 뻗는다
  const R = .34, seg = (x0, x1, c, r = R) => b.add('disc', c, [(x0 + x1) / 2, 0, 0], [r, x1 - x0, r], [0, 0, PI / 2]);
  b.add('cone', hue || HUES[0], [.36, 0, 0], [.25, .72, .25], [0, 0, PI / 2]); if (hue) seg(.7, 3.5, hue); else HUES.forEach((h, i) => seg(.7 + i * .4667, .7 + (i + 1) * .4667, h));
  seg(1.05, 3.15, wrap || '#fff6e4', R + .03); for (const x of [1.12, 1.24, 3.0, 3.12]) seg(x, x + .06, '#5d4a66', R + .04); b.add(SHAPES[k === 1 ? 'heart' : k === 2 ? 'snow' : 'star'], hue || '#ffb52e', [2.1, .02, R + .05], [.2, .2, .12]); const m = once(mesh(b.build(), MAT.soft)); g.add(m); return g;
}

/* ---------- 물건들 ---------- */
export const PART = {
  button(c, q) { const g = new THREE.Group(), b = new Clay().add('disc', '#7a6a88', [0, .03, 0], [.36, .08, .36]); g.add(once(mesh(b.build()))); const d = once(mesh(new Clay().add('dome', '#ff5a5f', [0, 0, 0], [.27, .24, .27]).add('mini', '#ffb8b8', [-.08, .17, .12], .05).build())); d.position.y = .06; g.add(d); g.position.set(q.x, q.y, 0); c.add(g); return dt => { const t = q.on ? .25 : 1; d.scale.y += (t - d.scale.y) * Math.min(1, dt * 14); }; },
  gate(c, q) { const g = new THREE.Group(), b = new Clay(), n = 7; for (let i = 0; i < n; i++) b.add('box', i % 2 ? '#fff6e4' : '#ff8f6a', [0, -q.h / 2 + q.h * (i + .5) / n, 0], [.42, q.h / n, 1.7]); b.add(SHAPES.star, '#ffd24a', [0, 0, .9], [.2, .2, .1]); g.add(once(mesh(b.build(), PAINT))); c.add(g); return () => { const p = q.b.getPosition(); g.position.set(p.x, p.y, -.05); }; },
  bell(c, q) { const g = new THREE.Group(), b = new Clay().add('bell', '#ffcf3f', [0, -.02, 0], [.36, .5, .36]).add('ring', '#e8a92a', [0, -.25, 0], [.35, .35, .25], [PI / 2, 0, 0]).add('ball', '#c98a1c', [0, -.32, 0], .09).add('ball', '#ff8fb0', [0, .28, 0], .1); g.add(once(mesh(b.build()))); const lo = q.y + .42, hi = q.roof ? q.y + 1.06 : 14, r = once(mesh(new Clay().add('tube', '#8a6a55', [0, 0, 0], [.035, hi - lo, .035]).build())); r.position.set(q.x, (lo + hi) / 2, -.02); c.add(r); g.position.set(q.x, q.y + .2, 0); c.add(g); let t = 0; return (dt, T) => { if (q.on) t += dt; g.rotation.z = q.on ? S(t * 13) * .6 * Math.exp(-t * .8) : S(T * 1.6) * .05; }; },
  crate(c, q) { const b = new Clay(), h = ['#ff8f8a', '#ffd35a', '#7fc8f0'][q.c % 3], s = q.w; b.add('box', h, [0, 0, 0], [s * .94, s * .94, s * .94]); for (const x of [-1, 1]) { b.add('box', '#fff6e4', [x * s * .43, 0, s * .44], [s * .1, s * .98, s * .1]).add('box', '#fff6e4', [0, x * s * .43, s * .44], [s * .98, s * .1, s * .1]); } b.add(SHAPES[['star', 'heart', 'flower'][q.c % 3]], '#ffffff', [0, 0, s * .49], [s * .22, s * .22, s * .1]); const m = once(mesh(b.build(), WAX)); m.receiveShadow = true; c.add(m); return () => { m.position.set(q.x, q.y, 0); m.rotation.z = q.a || 0; }; },
  lift(c, q) { const b = new Clay().add('box', '#c98d5e', [0, -.13, 0], [q.w, .26, 1.7]); for (let i = 0; i < 5; i++) b.add('box', i % 2 ? '#e8b27c' : '#f5cd9a', [-q.w / 2 + q.w * (i + .5) / 5, .005, 0], [q.w / 5 - .03, .03, 1.7]); const m = once(mesh(b.build(), PAINT)); m.receiveShadow = true; c.add(m); const w = q.bw, k = new Clay().add('box', '#d79a5c', [0, -.1, 0], [w + .3, .2, 1.3]); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.add('box', i % 2 ? '#e8b27c' : '#c98a4e', [s * (w / 2 + .08), .09 + i * .18, 0], [.17, .17, 1.3]); for (let i = 0; i < 3; i++) k.add('box', i % 2 ? '#e8b27c' : '#d2945a', [0, .02 + i * .1, -.6], [w, .1, .08]); k.add(SHAPES.heart, '#ff8fb0', [0, -.1, .68], [.14, .14, .08]); const n = once(mesh(k.build(), PAINT)); n.receiveShadow = true; c.add(n);
    const top = 7.4, wheel = once(mesh(new Clay().add('ring', '#ff9f5a', [0, 0, 0], [.34, .34, .5]).add('ball', '#fff6e4', [0, 0, 0], [.12, .12, .16]).add('box', '#c98d5e', [0, 0, 0], [.6, .07, .07]).add('box', '#c98d5e', [0, 0, 0], [.07, .6, .07]).build())), wh = [q.bx, q.x].map(x => { const o = wheel.clone(); o.position.set(x, top, -.5); c.add(o); return o; }), rg = new THREE.BoxGeometry(1, 1, 1), rm = new THREE.MeshLambertMaterial({ color: '#8a6a55' }), rope = [0, 1, 2].map(() => { const o = own(new THREE.Mesh(rg, rm)); c.add(o); return o; }); rope[2].position.set((q.bx + q.x) / 2, top + .34, -.5); rope[2].scale.set(q.x - q.bx, .05, .05); let v0 = 0; return () => { const p = q.b.getPosition(), e = q.c.getPosition(); m.position.set(p.x, p.y, -.02); n.position.set(e.x, e.y, 0); for (const [o, x, y, s] of [[rope[0], q.bx, e.y + .2, -1], [rope[1], q.x, p.y, 1]]) { o.position.set(x + s * .34, (y + top) / 2, -.5); o.scale.set(.05, top - y, .05); } const d = q.v - v0; v0 = q.v; wh.forEach(o => { o.rotation.z += d * 2.4; }); }; },
  rain(c, q, sim) { const w = q.x1 - q.x0, k = new Clay(); for (let i = 0; i < 7; i++) k.add('ball', i % 2 ? '#aeb6cf' : '#c3cade', [(i / 6 - .5) * w * .95, .2 + .22 * S(i * 2.2), .1 * S(i * 3)], [.62, .46, .6]); const m = once(mesh(k.build(), PAINT)); m.position.set((q.x0 + q.x1) / 2, q.y + .15, -.15); c.add(m); const f = face(m, 0, .12, .62, .62, 0, 1.1, false); const n = 90, d = own(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: '#62b4f2', transparent: true, opacity: .85 }), n)), L = Array.from({ length: n }, () => ({ x: q.x0 + Math.random() * w, z: Math.random() * 1.5 - .7, y: Math.random() * q.y, v: 6 + Math.random() * 2, to: 0 })), O = new THREE.Object3D(); d.frustumCulled = false; c.add(d); const floor = p => { const r = sim.cast(p.x, q.y, p.x, -3); p.to = r ? r.y : -3; }; L.forEach(floor); let t = 0, s = 0; const SP = Array.from({ length: 12 }, () => ({ t: 9, x: 0, y: 0, z: 0 })), sp = own(new THREE.InstancedMesh(new THREE.TorusGeometry(1, .16, 4, 10), new THREE.MeshBasicMaterial({ color: '#d6eeff', transparent: true, opacity: .8 }), 12)); sp.frustumCulled = false; c.add(sp);
    return dt => { t += dt; m.position.x = (q.x0 + q.x1) / 2 + S(t * .8) * .08; f.scale.y = t % 3.4 < .14 ? .15 : 1; for (let i = 0; i < n; i++) { const p = L[i]; p.y -= p.v * dt; if (p.y < p.to) { const e = SP[s++ % 12]; e.t = 0; e.x = p.x; e.y = p.to + .02; e.z = p.z; p.x = q.x0 + Math.random() * w; p.y = q.y; floor(p); } O.position.set(p.x, p.y, p.z); O.rotation.set(0, 0, 0); O.scale.set(.022, .14, .022); O.updateMatrix(); d.setMatrixAt(i, O.matrix); } d.instanceMatrix.needsUpdate = true; SP.forEach((e, i) => { e.t += dt * 4; O.position.set(e.x, e.y, e.z); O.rotation.set(PI / 2, 0, 0); O.scale.setScalar(e.t < 1 ? .05 + e.t * .1 : 0); O.updateMatrix(); sp.setMatrixAt(i, O.matrix); }); sp.instanceMatrix.needsUpdate = true; }; },
};
// 젖은 종이: 그릴 수 없는 자리
export function wetSpot(c, [x, y, r]) { const m = own(new THREE.Mesh(new THREE.PlaneGeometry(r * 2.3, r * 2.3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: life.uTime, uHit: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform float uTime,uHit;\n${NOISE}void main(){float a=atan(v.y,v.x),r=length(v)*1.15+sin(a*5.+uTime*.6)*.025+sin(a*3.-uTime*.4)*.03;float i=1.-smoothstep(.96,1.,r),e=smoothstep(.84,.95,r)*i,d=step(.5,fract(a*3.8197+uTime*.12));vec3 c=mix(vec3(.45,.72,.98),vec3(1.,.45,.45),uHit);gl_FragColor=vec4(c,i*(.13+.08*n1(v*6.+uTime*.1))+e*(.25+.45*d)+i*uHit*.18);\n#include <colorspace_fragment>\n}` }))); m.position.set(x, y, .5); m.renderOrder = 4; c.add(m); return m; }
// 책장 넘기기: 화면 앞을 커다란 종이가 지나간다. k: 0 → 1 덮기 → 2 걷기
export function sheet(c) { const m = own(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { k: { value: 0 }, a: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 v;uniform float k,a;\n${NOISE}void main(){float bow=(1.-v.y*v.y)*.1,l=mix(1.25,-1.45,clamp(k,0.,1.))-bow,r=mix(1.35,-1.35,clamp(k-1.,0.,1.))-bow*1.4;float in_=smoothstep(l,l+.006,v.x)*(1.-smoothstep(r-.006,r,v.x));float s=smoothstep(l-.35,l,v.x)*.28*(1.-in_)*step(v.x,l+.01)+(1.-smoothstep(r,r+.35,v.x))*.28*(1.-in_)*step(r-.01,v.x);float f=1.-.22*(1.-smoothstep(0.,.35,v.x-l))-.26*(1.-smoothstep(0.,.5,r-v.x))+.05*smoothstep(.3,.6,v.x-l)*(1.-smoothstep(.6,.9,v.x-l));vec2 q=v*vec2(a,1.)*7.;float g=waxy(q*.5);vec3 p=vec3(1.,.985,.945)*f*(.97+.03*g);gl_FragColor=vec4(mix(vec3(.25,.18,.3),p,in_),max(in_,s));\n#include <colorspace_fragment>\n}` }))); m.frustumCulled = false; m.renderOrder = 990; m.visible = false; c.add(m); return m; }

// 지우개 대장: 뒤에서 그림책을 쓱싹쓱싹 지우며 온다
export function eraser() {
  const g = new THREE.Group(), box = (w, h, d, r) => { const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; s.absarc(x, y, r, 0, PI / 2); s.absarc(-x, y, r, PI / 2, PI); s.absarc(-x, -y, r, PI, PI * 1.5); s.absarc(x, -y, r, PI * 1.5, TAU); const e = new THREE.ExtrudeGeometry(s, { depth: d - .3, bevelEnabled: true, bevelSize: .12, bevelThickness: .15, bevelSegments: 4, curveSegments: 6 }); e.translate(0, 0, -(d - .3) / 2); return e; };
  const a = box(1.5, 2.5, 1.35, .3), c = box(1.62, 1.15, 1.45, .12), b = new Clay().add(a, '#ff9db8', [0, 1.45, 0]).add(c, '#5f8fe8', [0, 2.15, 0]).add('box', '#ffffff', [0, 2.52, 0], [1.9, .12, 1.8]).add('box', '#ffffff', [0, 1.78, 0], [1.9, .12, 1.8]).add(SHAPES.star, '#ffe06a', [0, 2.15, .92], [.24, .24, .1]).pair('ball', '#ff86a8', [.42, .12, .1], [.28, .16, .36]).pair('ball', '#ff86a8', [.95, 1.15, .3], [.2, .2, .2]); a.dispose(); c.dispose();
  const m = once(mesh(b.build(), WAX)); g.add(m); const e = once(new THREE.Mesh(new Clay().pair('ball', '#ffffff', [.27, 0, 0], [.21, .24, .12]).pair('mini', '#3a2a33', [.22, -.02, .1], [.11, .14, .05]).pair('box', '#7a3a55', [.28, .25, .08], [.3, .07, .08], [0, 0, .32]).build(), MAT.soft)); e.position.set(0, 1.3, .86); g.add(e); g.add(once(new THREE.Mesh(new Clay().add('smile', '#7a3a55', [0, .98, .86], [.24, .16, .1], [0, 0, PI]).add('mini', '#ffffff', [-.12, .92, .88], [.07, .08, .04]).pair('mini', '#ff6f96', [.52, 1.05, .82], [.13, .09, .05]).build(), MAT.soft))); g.scale.setScalar(.86); return { g, e };
}
