// 구름 위 빵집의 모습: 하늘, 폭신한 구름 섬, 날아다니는 빵집, 해님 화덕, 살아난 빵의 얼굴, 하늘 물건들
import { THREE, Clay, SHAPES, MAT, mesh, rnd, pick, clamp, mix, ease, own, RAIN } from './kit.js';
const C = Math.cos, S = Math.sin, PI = Math.PI, TAU = PI * 2, INK = '#3a2a33';
/* ---------- 하늘: 아침에서 밤까지 천천히 바뀐다 ---------- */
export const SKY = [['#dff3ff', '#6fb9f2', 0], ['#e9f8ff', '#58a8ee', 0], ['#fff0cf', '#86b6ee', 0], ['#ffd2bd', '#a48be0', .12], ['#8f86d8', '#2c3478', 1]].map(([a, b, n]) => [new THREE.Color(a), new THREE.Color(b), n]);
export function sky(c) {
  const U = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, n: { value: 0 }, t: { value: 0 } }, m = own(new THREE.Mesh(new THREE.SphereGeometry(118, 28, 18), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 a,b;uniform float n,t;varying vec3 d;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    void main(){vec3 q=normalize(d);float y=q.y;vec3 k=mix(a,b,smoothstep(-.12,.42,y));k+=vec3(1.,.93,.75)*.22*(1.-n)*pow(max(0.,dot(q,normalize(vec3(-.35,.3,-1.)))),14.);
    if(n>.02&&y>-.1){vec2 g=vec2(atan(q.x,-q.z)*22.,y*26.),i=floor(g),f=fract(g)-.5;float r=h(i);vec2 o=vec2(h(i+7.)-.5,h(i+3.)-.5)*.6;float s=smoothstep(.09,.0,length(f-o))*step(.62,r)*(.6+.4*sin(t*2.+r*40.));k+=s*n*vec3(1.,.97,.85);}
    gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}` })));
  m.renderOrder = -10; m.frustumCulled = false; c.g.add(m);
  return { m, set(p, T, x) { const f = clamp(p, 0, 1) * 3.999, i = f | 0, k = f - i; U.a.value.lerpColors(SKY[i][0], SKY[i + 1][0], k); U.b.value.lerpColors(SKY[i][1], SKY[i + 1][1], k); U.n.value = mix(SKY[i][2], SKY[i + 1][2], k); U.t.value = T; m.position.x = x; c.scene.fog.color.lerpColors(U.a.value, U.b.value, .12); return U.n.value; } };
}
/* ---------- 폭신한 구름 ---------- */
export const CM = (() => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#8fa6d8', emissiveIntensity: .16 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=vec3(.95,.97,1.)*pow(1.-clamp(normalize(vNormal).z,0.,1.),2.2)*.3;\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'bakecloud'; return m; })();
const seeded = n => () => (n = n * 16807 % 2147483647) / 2147483647;
// x0에서 x1까지 걸어 다닐 수 있는 구름 섬. 윗면은 높이 0
export function isle(x0, x1, seed = 5, deep = 2.6, col = ['#ffffff', '#f2f6ff', '#dbe6fb', '#c5d3f3']) {
  const b = new Clay(), R = seeded(seed * 7919 + 3), w = x1 - x0, n = Math.max(2, Math.round(w / 1.05));
  for (let i = 0; i <= n; i++) { const x = x0 + .55 + (w - 1.1) * i / n, e = i === 0 || i === n ? .82 : 1; b.add('ball', col[0], [x, -.66 * e, .1], [1.02 * e, .7 * e, 1.25]); b.add('mid', col[0], [x + R() * .3, -.62 - R() * .1, -1.35], [.95, .66, .9]); b.add('mid', col[1], [x + R() * .4 - .2, -.95, 1.15 + R() * .3], [.8 * e, .62, .7]); }
  for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + .8 + (w - 1.6) * t, d = S(t * PI) ** .6 * deep; if (i % 2 === 0 || n < 4) b.add('mid', col[2], [x, -1.3 - d * .28, .2], [1.35, .8 + d * .2, 1.25]); if (i % 3 === 1) b.add('mid', col[3], [x, -1.5 - d * .62, 0], [1.25, .65 + d * .24, 1.05]); }
  return b.build();
}
export const puffG = (col = '#ffffff', low = '#dbe6fb') => { const b = new Clay(); for (const [x, y, z, r] of [[0, -.3, 0, .72], [.75, -.34, .1, .5], [-.75, -.34, .1, .52], [.38, -.4, .42, .45], [-.38, -.4, .42, .46], [0, -.62, 0, .6], [1.2, -.42, 0, .3], [-1.2, -.42, 0, .32]]) b.add('mid', y < -.5 ? low : col, [x, y, z], [r, r * .62, r]); return b.build(); };
export function far(c, x0, x1) {
  const n = Math.round((x1 - x0) / 2.6), m = own(new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, vertexShader: 'varying vec2 q;varying float r;void main(){q=position.xy;r=fract(instanceMatrix[3].x*.37+instanceMatrix[3].y*.71);gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 q;varying float r;float s(float a,float b){float h=clamp(.5+.5*(b-a)/.07,0.,1.);return mix(b,a,h)-.07*h*(1.-h);}
    void main(){vec2 p=q;float d=length(p-vec2(-.05+r*.1,.02))-.27;d=s(d,length(p-vec2(-.42,-.1+r*.08))-.19);d=s(d,length(p-vec2(.4,-.08-r*.06))-.2);d=s(d,length(p-vec2(-.7,-.2))-.1);d=s(d,length(p-vec2(.68,-.2))-.11);d=s(d,length(p-vec2(.2,.1+r*.08))-.2);d=max(d,-(p.y+.3)*.9);float a=smoothstep(.0,-.09,d);gl_FragColor=vec4(1.,1.,1.,a*(.42+.3*r)*smoothstep(-.34,.12,p.y));}` }), n)), O = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const z = rnd(-70, -26), s = rnd(2.4, 6.4) * (1 - z / 90); O.position.set(rnd(x0, x1) * (1 - z / 60), rnd(-20, 30) - z * .05, z); O.scale.set(s * 1.25, s, 1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); } m.frustumCulled = false; m.renderOrder = -5; c.g.add(m); return m;
}
/* ---------- 하늘 물건들 ---------- */
export const PROP = {
  cotton: () => { const b = new Clay().add('taper', '#fff6ea', [0, .7, 0], [.16, 1.4, .16]); for (let k = 0; k < 4; k++) b.add('ring', '#ff9fc0', [0, .22 + k * .32, 0], [.155 - k * .012, .155 - k * .012, .12], [1.35, 0, 0]); for (const [x, y, z, r, k] of [[0, 1.95, 0, .72, 0], [.52, 1.72, .1, .5, 1], [-.52, 1.75, .08, .52, 1], [.24, 2.42, .05, .46, 2], [-.26, 2.36, -.05, .44, 0], [0, 1.62, .42, .44, 2]]) b.add('ball', ['#ffc4dc', '#ffb0d0', '#ffd8e8'][k], [x, y, z], [r, r * .86, r]); return b; },
  lolli: () => new Clay().add('cyl', '#ffffff', [0, .75, 0], [.07, 1.5, .07]).add('ball', '#ff8fb0', [0, 1.75, 0], [.56, .56, .2]).add('ring', '#ffffff', [0, 1.75, .1], [.36, .36, .4]).add('ring', '#ffffff', [0, 1.75, .14], [.15, .15, .36]).add('ball', '#7fd0ee', [0, 1.05, .08], [.12, .1, .08]).pair('ball', '#7fd0ee', [.16, 1.05, .04], [.16, .11, .07], [0, 0, .3]),
  lamp: () => new Clay().add('cyl', '#b98a5a', [0, .8, 0], [.07, 1.6, .07]).add('ball', '#b98a5a', [0, .06, 0], [.24, .1, .24]).add('cyl', '#b98a5a', [.22, 1.6, 0], [.05, .5, .05], [0, 0, 1.57]).add('dome', '#e58a5a', [.44, 1.42, 0], [.24, .16, .24]).add('ball', '#fff0a8', [.44, 1.32, 0], [.17, .19, .17]),
  bloom: () => { const b = new Clay(); [['#ff9fc0', -.4, .5], ['#ffd24a', .05, .72], ['#b79af0', .42, .46]].forEach(([k, x, h]) => { b.add('tube', '#8fcf8a', [x, h / 2, 0], [.035, h, .035]).add('lo', '#8fcf8a', [x + .1, h * .4, 0], [.13, .05, .07], [0, 0, .5]); for (let i = 0; i < 5; i++) b.add('lo', k, [x + C(i * 1.257) * .13, h + S(i * 1.257) * .13, .02], [.1, .1, .05]); b.add('lo', '#fff6c8', [x, h, .06], .075); }); return b; },
  post: () => new Clay().add('cyl', '#c98d55', [0, 1.4, 0], [.13, 2.8, .13]).add('ball', '#ffd24a', [0, 2.9, 0], .2).add('ball', '#c98d55', [0, .06, 0], [.34, .14, .34]),
  star: () => new Clay().add(SHAPES.star, '#ffd24a', [0, 0, 0], .5),
};
export const prop = (c, k) => mesh(c.G3('bk' + k, () => PROP[k]().build()));
/* ---------- 빵집: 구름을 타고 다닌다 ---------- */
export function shopClay() {
  const b = new Clay().add('box', '#fff1da', [0, 1.05, 0], [3, 2.1, 2.2]).add('box', '#e9b77c', [0, .1, 0], [3.24, .22, 2.44]).pair('cyl', '#fff1da', [1.5, 1.05, 1.1], [.14, 2.1, .14]).pair('cyl', '#fff1da', [1.5, 1.05, -1.1], [.14, 2.1, .14]);
  // 지붕은 커다란 식빵
  b.add('ball', '#d98f45', [0, 2.35, 0], [2, .92, 1.6]).add('ball', '#e9a557', [0, 2.55, 0], [1.86, .86, 1.46]); for (let k = -1; k < 2; k++) b.add('mid', '#ffe0a6', [k * .82, 3.12 - Math.abs(k) * .13, .52], [.17, .22, .8], [.42, 0, k * -.28]);
  b.add('box', '#7a4f38', [.82, .82, 1.1], [.82, 1.5, .1]).add('box', '#c98050', [.82, .8, 1.14], [.68, 1.36, .08]).add('ball', '#ffd24a', [1.05, .8, 1.22], .06).add('ball', '#bfe9ff', [.82, 1.15, 1.17], [.2, .22, .05]);
  b.add('box', '#7a4f38', [-.55, 1.05, 1.1], [1.5, .92, .1]).add('box', '#ffe9b0', [-.55, 1.05, 1.13], [1.36, .78, .08]).add('box', '#c98050', [-.55, .56, 1.3], [1.64, .1, .5]);
  [['#e59a4a', -1, .24], ['#ff9fbb', -.55, .2], ['#d98f45', -.1, .24]].forEach(([k, x, r]) => b.add('ball', k, [x, .74, 1.34], [r, .17, .2]));
  for (let k = 0; k < 7; k++) b.add('box', k % 2 ? '#ffffff' : '#ff8fa8', [-1.32 + k * .44, 1.88, 1.42], [.44, .08, .74], [.5, 0, 0]).add('cyl', k % 2 ? '#ffffff' : '#ff8fa8', [-1.32 + k * .44, 1.7, 1.75], [.22, .06, .1], [1.57 + .3, 0, 0]);
  b.add('cyl', '#c9785a', [1.1, 3.25, -.5], [.26, 1.1, .26]).add('cyl', '#fff1da', [1.1, 3.8, -.5], [.32, .16, .32]);
  // 간판은 도넛
  b.add('ring', '#ff9fbb', [-.2, 3.62, .75], [.4, .4, .62]).add('ring', '#e9a557', [-.2, 3.62, .66], [.42, .42, .58]); for (let k = 0; k < 8; k++) b.add('mini', RAIN[k % 6], [-.2 + C(k * .785) * .4, 3.62 + S(k * .785) * .4, .9], [.05, .05, .03]); b.add('cyl', '#b98a5a', [-.2, 3.2, .6], [.05, .4, .05]); return b;
}
export function shopShip(c) {
  const g = new THREE.Group(), cl = mesh(c.G3('bkship', () => isle(-3.3, 3.3, 11, 1.6)), CM), house = mesh(c.G3('bkshop', () => shopClay().build())); house.position.set(.5, -.02, -.55); g.add(cl, house); for (const [k, x, z, s] of [['cotton', -2.45, -.6, .9], ['bloom', 2.6, .5, .9], ['lamp', -1.6, 1.0, .8]]) { const m = prop(c, k); m.position.set(x, 0, z); m.scale.setScalar(s); g.add(m); } c.g.add(g); return g;
}
/* ---------- 해님 화덕 ---------- */
export function sunny(c) {
  const g = new THREE.Group(), glow = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ff9a1f', emissiveIntensity: .42 }), rays = own(new THREE.Mesh(c.G3('bkrays', () => { const b = new Clay(); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, r = k % 2 ? 1.42 : 1.5; b.add('cone', k % 2 ? '#ffc23a' : '#ffdf6a', [C(a) * r, S(a) * r, 0], [.24, k % 2 ? .42 : .62, .16], [0, 0, a - PI / 2]); } return b.build(); }), glow));
  const face = mesh(c.G3('bksun', () => new Clay().add('ball', '#ffd552', [0, 0, 0], [1.12, 1.08, .72]).pair('ball', INK, [.34, .1, .63], [.11, .16, .07]).pair('lo', '#ffffff', [.31, .17, .69], [.04, .05, .03]).pair('ball', '#ff9a7a', [.62, -.14, .5], [.16, .1, .07]).add('smile', '#a04a2a', [0, -.12, .68], [.17, .15, .12], [0, 0, PI]).add('cyl', '#ffffff', [0, 1.08, 0], [.6, .42, .46]).add('ball', '#ffffff', [0, 1.5, 0], [.62, .42, .5]).pair('ball', '#ffffff', [.42, 1.42, 0], [.4, .36, .42]).add('cyl', '#ff8fa8', [0, .95, 0], [.63, .12, .49]).build()), glow);
  // 따뜻한 빛줄기
  const beam = own(new THREE.Mesh(new THREE.CylinderGeometry(.7, 3.4, 1, 28, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;uniform float k,t;void main(){float s=.6+.4*sin(q.x*37.7+t*2.);gl_FragColor=vec4(vec3(1.,.74,.3)*k*.34*s*smoothstep(0.,.5,q.y)*smoothstep(1.,.86,q.y),1.);}' }))); beam.renderOrder = 7; g.add(rays, face); c.g.add(g, beam); g.visible = beam.visible = false; let k = 0;
  return { g, step(dt, T, on, x, y, tx, ty) { k = ease(k, on ? 1 : 0, on ? 5 : 7, dt); g.visible = beam.visible = k > .02; if (!g.visible) return; const X = mix(x + 6, x, k), Y = mix(y + 7, y, k); g.position.set(X, Y + S(T * 3) * .1, -.6); g.scale.setScalar(1 + .04 * S(T * 9) * k); rays.rotation.z = T * .7; face.rotation.set(.25, 0, S(T * 2.4) * .06); const dx = tx - X, dy = ty - Y, d = Math.hypot(dx, dy) || 1; beam.position.set(X + dx / 2, Y + dy / 2, -.2); beam.scale.set(1, d, .8); beam.rotation.z = Math.atan2(dy, dx) + PI / 2; beam.material.uniforms.k.value = clamp(k * 1.6 - .6, 0, 1); beam.material.uniforms.t.value = T; } };
}
/* ---------- 살아난 빵의 얼굴 ---------- */
export function faceOf(c) {
  const g = new THREE.Group(), E = c.G3('bkeye', () => new Clay().add('ball', INK, [0, 0, 0], [.135, .185, .08]).add('lo', '#ffffff', [-.04, .07, .06], [.055, .065, .035]).add('lo', '#ffffff', [.05, -.06, .066], [.025, .03, .02]).build()), ch = mesh(c.G3('bkcheek', () => new Clay().pair('ball', '#ff8f9f', [.56, -.2, -.02], [.13, .085, .04]).build())), sm = mesh(c.G3('bksmile', () => new Clay().add('smile', '#7a3a2a', [0, -.13, .02], [.12, .11, .14], [0, 0, PI]).build())), op = mesh(c.G3('bkopen', () => new Clay().add('ball', '#8a3a35', [0, -.2, .0], [.14, .13, .05]).add('lo', '#ff8f9f', [0, -.25, .035], [.085, .055, .03]).build())), eyes = [mesh(E), mesh(E)]; eyes[0].position.x = -.32; eyes[1].position.x = .32; g.add(ch, sm, op, ...eyes); g.traverse(o => { o.castShadow = false; }); g.visible = false; let bl = 2, o = 0;
  return { g, wide: 0, sad: 0, step(dt, T) { bl -= dt; const b = bl < .12 ? Math.max(.08, Math.abs(bl - .06) / .06) : 1; if (bl < 0) bl = rnd(1.4, 3.6); o = ease(o, this.wide > 0 ? 1 : 0, 14, dt); this.wide = Math.max(0, this.wide - dt); for (const e of eyes) e.scale.set(1 + o * .1, b * (1 + o * .12), 1); op.scale.set(o + .001, o + .001, 1); op.visible = o > .05; sm.visible = o < .5; sm.rotation.z = this.sad ? PI : 0; sm.position.y = this.sad ? -.34 : 0; } };
}
// 요리사 모자
export const toque = c => mesh(c.G3('bkhat', () => new Clay().add('cyl', '#ffffff', [0, .12, 0], [.3, .26, .3]).add('ball', '#ffffff', [0, .36, 0], [.36, .24, .36]).pair('ball', '#ffffff', [.2, .33, .08], [.24, .2, .24]).add('ball', '#ffffff', [0, .33, .2], [.24, .2, .2]).add('cyl', '#ffd9e2', [0, .02, 0], [.31, .08, .31]).build()));
// 과일 알갱이와 별사탕 뿌리기
export const sprinkG = c => c.G3('bksprink', () => new THREE.CapsuleGeometry(.035, .09, 3, 7).rotateZ(PI / 2));
export { ease, pick, rnd, MAT };
