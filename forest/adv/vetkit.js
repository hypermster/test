// 숲속 동물 병원의 그림들: 진찰실, 요술 엑스레이에 비치는 뼈, 돋보기와 엑스레이 판, 손에 드는 도구, 단추에 그리는 작은 그림
import { SCR } from '../size.js';
import { THREE, Clay, SHAPES, MAT, mesh, own, solid, RAIN } from './kit.js';
const { sin, cos, PI } = Math, TAU = PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- 엑스레이로만 보이는 것 (겹 2번) ---------- */
const VERT = `varying vec3 vN, vW;
#include <common>
#include <skinning_pars_vertex>
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vN = normalize( transformedNormal ); vW = normalize( - mvPosition.xyz );
}`;
const ray = (frag, col, o = {}) => new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(col) }, uE: { value: new THREE.Color(o.edge || '#2c6fb8') }, uK: { value: o.k ?? 1 } }, vertexShader: VERT, fragmentShader: `varying vec3 vN, vW; uniform vec3 uC, uE; uniform float uK; void main(){ float f = abs( dot( normalize( vN ), vW ) ); ${frag} }`, ...o.m });
export const boneMat = (col = '#f4fbff', edge) => ray('gl_FragColor = vec4( mix( uE, uC, smoothstep( .05, .8, f ) ) * uK, 1. );', col, { edge });
export const ghostMat = (col = '#58b4ff', k = 1) => ray('gl_FragColor = vec4( uC * ( .05 + .95 * pow( 1. - f, 2.4 ) ) * uK, 1. );', col, { k, m: { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } });
export const xray = m => { m.layers.set(2); m.castShadow = m.receiveShadow = false; m.frustumCulled = false; return m; };

/* 뼈 하나: 양 끝이 둥근 강아지 과자 모양 */
const stick = (b, p, q, r) => { const d = V(...q).sub(V(...p)), l = d.length(), m = V(...p).addScaledVector(d, .5), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); b.add('cyl', '#fff', [m.x, m.y, m.z], [r * .62, l * .86, r * .62], [e.x, e.y, e.z]); const s = V(1, 0, 0).applyEuler(e).multiplyScalar(r * .62); for (const c of [p, q]) for (const k of [1, -1]) b.add('bit', '#fff', [c[0] + s.x * k, c[1] + s.y * k, c[2] + s.z * k], r); return b; };
const LEGS = ['legFL', 'legFR', 'legBL', 'legBR', 'legL', 'legR', 'armL', 'armR', 'wingL', 'wingR'];
/* 동물 한 마리의 뼈대를 뼈마다 붙인다. 뼈의 처음 자리(userData.at)만 보고 지으니 어떤 동물이든 맞는다 */
/* 손에 든 도구: 그림옷이 몸보다 조금 앞에 그려지므로 깊이만 같은 만큼 당긴다 */
function near_(m) { m.defines = { G_CLAY: '' }; const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q_ = projectionMatrix * ( mvPosition + vec4( 0., 0., .24, 0. ) ); gl_Position.z = q_.z / q_.w * gl_Position.w; }'); }; m.customProgramCacheKey = () => 'vetHand'; return m; }
export function skeleton(a) {
  const B = a.m.bones, bm = boneMat(), out = [], at = n => B[n].userData.at, put = (n, b) => { const g = b.build(); g.translate(...at(n).toArray().map(v => -v)); const m = xray(new THREE.Mesh(g, bm)); B[n].add(m); out.push(m); return m; };
  const four = !!B.legFL, E = at('eyeL'), H = at('head'), Y = at('body'), hz = E.z - .3, hy = E.y + .06, legs = {};
  const sk = new Clay().add('ball', '#fff', [0, hy + .03, hz], [.3, .27, .29]).add('ball', '#fff', [0, hy - .17, hz + .12], [.2, .12, .19]);
  const holes = new Clay().pair('mid', '#fff', [E.x * .82, E.y + .01, E.z - .1], [.085, .1, .08]).add('mini', '#fff', [0, hy - .1, hz + .31], [.035, .045, .04]); holes.add(new THREE.TorusGeometry(.075, .016, 8, 20, 2.3), '#fff', [0, hy - .145, hz + .3], 1, [-.12, 0, Math.PI + .42]);
  put('head', sk); const hm = put('head', holes); hm.material = boneMat('#0d3a78', '#0a2a5c');
  const T = B.tail ? at('tail') : V(0, Y.y, Y.z - .3), sp = new Clay(), n = 8, base = V(0, H.y - .02, H.z - (four ? .06 : .1)), tail = four ? V(0, T.y, T.z + .06) : V(0, Math.max(.16, T.y - .02), T.z * .55);
  for (let k = 0; k <= n; k++) { const u = k / n, x = base.clone().lerp(tail, u); x[four ? 'y' : 'z'] += sin(u * PI) * (four ? .05 : -.05); sp.add('bit', '#fff', [x.x, x.y, x.z], [.05, .045, .05]).add('mini', '#fff', [x.x, x.y + (four ? .05 : 0), x.z - (four ? 0 : .05)], .026); }
  for (let k = 0; k < 4; k++) { const u = .12 + k * .13, x = base.clone().lerp(tail, u), r = [.13, .165, .17, .15][k] * (four ? 1.05 : 1.2); sp.add(new THREE.TorusGeometry(1, .1, 6, 26, 5.1), '#fff', four ? [x.x, x.y - r * .7, x.z] : [x.x, x.y, x.z + r * .75], [r, r * .95, r], four ? [0, 0, -1.57 - .55 + 6.283 - 5.1 + 1.18 + 1.57] : [-1.57, 0, 0]); }
  sp.pair('ball', '#fff', [.07, tail.y + (four ? -.03 : .02), tail.z + (four ? .08 : .03)], [.08, .07, .06]); put('body', sp);
  if (B.tail2) for (const [p, q] of [['tail', 'tail2'], ...(B.tail3 ? [['tail2', 'tail3']] : [])]) { const b = new Clay(), P = at(p), Q = at(q); for (let k = 0; k < 4; k++) b.add('mini', '#fff', P.clone().lerp(Q, k / 4 + .1).toArray(), .036 - k * .003); put(p, b); }
  for (const n of LEGS) if (B[n]) { const p = at(n), up = /arm|wing/.test(n), len = up ? .2 : Math.max(.05, p.y - .07), s = Math.sign(p.x), q = up ? [p.x + s * .06, p.y - len, p.z + .05] : [p.x, .07, p.z + .02], b = new Clay(), r = up ? .036 : len < .12 ? .035 : .043; stick(b, [p.x, p.y, p.z], q, r); if (!up) for (const k of [-1, 0, 1]) b.add('mini', '#fff', [p.x + k * .045, .045, p.z + .1], [.026, .024, .05]); legs[n] = { m: put(n, b), p, len, up }; }
  const gh = xray(new THREE.SkinnedMesh(a.m.geometry, ghostMat())); gh.bind(a.m.skeleton, a.m.bindMatrix); gh.renderOrder = 3; a.m.add(gh); out.push(gh);
  return { legs, bm, dispose() { for (const m of out) { m.removeFromParent(); if (m !== gh) m.geometry.dispose(); m.material.dispose(); } } };
}

/* ---------- 배 속에서 나오는 물건 ---------- */
const gem = f => () => f(new Clay()).build();
export const TOYS = {
  button: ['단추', gem(b => { b.add('cyl', '#ff7f9d', [0, 0, 0], [.13, .05, .13], [1.57, 0, 0]).add(new THREE.TorusGeometry(.115, .022, 8, 24), '#ff5f86', [0, 0, .02]); for (const [x, y] of [[.04, .04], [-.04, .04], [.04, -.04], [-.04, -.04]]) b.add('mini', '#a83458', [x, y, .03], [.018, .018, .012]); return b; })],
  key: ['열쇠', gem(b => b.add(new THREE.TorusGeometry(.07, .024, 8, 20), '#ffc23d', [0, .09, 0]).add('cyl', '#ffc23d', [0, -.06, 0], [.02, .2, .02]).add('box', '#ffc23d', [.045, -.12, 0], [.07, .03, .03]).add('box', '#ffc23d', [.04, -.07, 0], [.055, .028, .03]))],
  star: ['별', gem(b => b.add(SHAPES.star, '#ffd24a', [0, 0, 0], .15))],
  bell: ['방울', gem(b => b.add('ball', '#ffcf40', [0, 0, 0], .12).add('box', '#8a5a18', [0, -.05, .1], [.12, .014, .05]).add('mini', '#8a5a18', [0, -.09, .08], .02).add(new THREE.TorusGeometry(.03, .012, 6, 14), '#ffcf40', [0, .14, 0]))],
  shell: ['소라', gem(b => { for (let k = 0; k < 6; k++) b.add('mid', k % 2 ? '#ffd9c0' : '#ff9f86', [-.09 + k * .035, sin(k * .5) * .02 - .01, 0], [.05, .1 - k * .014, .1 - k * .014]); return b; })],
  nut: ['도토리', gem(b => b.add('ball', '#c98146', [0, -.03, 0], [.09, .12, .09]).add('dome', '#8a5632', [0, .02, 0], [.11, .085, .11]).add('cyl', '#7a4a2a', [0, .12, 0], [.014, .06, .014]))],
};

/* ---------- 먹을 것: 말로 된 수수께끼 ---------- */
export const FOODS = {
  apple: ['빨갛고 동그란 게 먹고 싶어!', gem(b => b.add('ball', '#f0525a', [0, 0, 0], [.17, .155, .17]).add('cyl', '#7a4a2a', [0, .17, 0], [.012, .09, .012], [0, 0, .2]).add('mid', '#7cc668', [.07, .19, 0], [.07, .022, .04], [0, 0, .4]))],
  banana: ['노랗고 길쭉하게 휜 게 먹고 싶어!', gem(b => b.limb('#ffd84a', [[-.2, .1, 0, .03], [-.13, -.01, 0, .055], [0, -.06, 0, .064], [.13, -.01, 0, .055], [.2, .1, 0, .026]], 18, 10).add('mini', '#8a6a2a', [.205, .115, 0], .026))],
  carrot: ['주황색이고 끝이 뾰족한 게 먹고 싶어!', gem(b => { b.add('cone', '#ff9040', [0, -.03, 0], [.085, .34, .085], [PI, 0, 0]).add('mid', '#ff9040', [0, .14, 0], [.085, .03, .085]); for (const s of [-1, 0, 1]) b.add('mid', '#6cc25a', [s * .045, .23, 0], [.026, .1, .026], [0, 0, -s * .4]); return b; })],
  berry: ['파랗고 조그만 게 여러 개 먹고 싶어!', gem(b => { for (const [x, y, z] of [[0, 0, .05], [.11, -.03, 0], [-.11, -.02, 0], [.05, .1, 0], [-.06, .1, .01]]) b.add('mid', '#5f7fe0', [x, y, z], .072).add('mini', '#33479a', [x, y + .055, z + .03], [.026, .014, .026]); return b; })],
  cheese: ['노랗고 구멍이 숭숭 난 게 먹고 싶어!', gem(b => { const g = new THREE.CylinderGeometry(.23, .23, .17, 3, 1); b.add(g, '#ffd35a', [0, 0, 0], 1, [0, PI / 6 + .5, 0]); for (const [x, y, z, r] of [[-.02, .03, .135, .035], [.09, -.03, .1, .026], [-.1, -.03, .11, .022], [.03, .086, -.02, .034], [-.06, .086, .03, .024]]) b.add('mini', '#e0a52a', [x, y, z], [r, r, r * .6]); return b; })],
  melon: ['겉은 초록색, 속은 빨간색인 게 먹고 싶어!', gem(b => { const S = new THREE.Shape(); S.absarc(0, 0, .22, PI, TAU); const X = (r, d) => { const s = new THREE.Shape(); s.absarc(0, 0, r, PI, TAU); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 20 }); }; b.add(X(.23, .1), '#4fae5a', [0, .08, -.05]).add(X(.205, .108), '#e8f7d0', [0, .081, -.054]).add(X(.185, .116), '#ff6470', [0, .082, -.058]); for (const [x, y] of [[-.1, 0], [0, -.05], [.1, 0], [.05, .03], [-.05, .03]]) b.add('mini', '#4a2a2a', [x, y, .06], [.013, .02, .008]); return b; })],
  corn: ['노란 알갱이가 다닥다닥 붙은 게 먹고 싶어!', gem(b => { b.add('ball', '#ffcf40', [0, .03, 0], [.085, .2, .085]); for (let r = 0; r < 8; r++) for (let k = 0; k < 9; k++) { const y = -.12 + r * .042, q = .086 * Math.sqrt(Math.max(.05, 1 - ((y - .03 + .03) / .2) ** 2)), a = k / 9 * TAU + r * .35; b.add('mini', '#ffe07a', [cos(a) * q, y + .03, sin(a) * q], .022); } for (const s of [1, -1]) b.add('mid', '#7cc668', [s * .08, -.1, .02], [.04, .15, .06], [0, 0, -s * .3]); return b; })],
  mush: ['하얀 점이 있는 빨간 모자를 쓴 게 먹고 싶어!', gem(b => { b.add('cyl', '#fff1dc', [0, -.07, 0], [.055, .17, .055]).add('dome', '#f0525a', [0, 0, 0], [.17, .15, .17]); for (const [x, y, z] of [[0, .13, .06], [.1, .07, .08], [-.1, .06, .08], [.02, .05, .15]]) b.add('mini', '#ffffff', [x, y, z], [.026, .02, .026]); return b; })],
};

/* ---------- 작은 것들 ---------- */
export const TINY = {
  thorn: gem(b => b.add('cone', '#6b4a2c', [0, .06, 0], [.028, .2, .028]).add('mini', '#8fcf6a', [.012, .17, 0], [.034, .022, .02], [0, 0, .5])),
  burr: gem(b => { b.add('mid', '#9a8a3e', [0, 0, 0], .05); for (let k = 0; k < 22; k++) { const y = 1 - 2 * (k + .5) / 22, r = Math.sqrt(1 - y * y), a = k * 2.4, d = V(cos(a) * r, y, sin(a) * r), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); b.add('cone', '#c2b45a', d.clone().multiplyScalar(.062).toArray(), [.011, .05, .011], [e.x, e.y, e.z]); } return b; }),
  sand: gem(b => { for (const [x, y, r] of [[0, 0, .02], [.045, .02, .016], [-.04, .025, .017], [.015, .05, .014], [-.02, -.035, .015], [.05, -.03, .013]]) b.add('mini', '#d8a955', [x, y, 0], [r, r, r * .7]); return b; }),
  bug: gem(b => { b.add('ball', '#f0525a', [0, 0, .01], [.055, .06, .035]).add('mid', '#3a2a35', [0, .062, .008], [.034, .026, .024]).add('box', '#3a2a35', [0, -.004, .042], [.006, .1, .012]); for (const [x, y] of [[.026, .018], [-.026, .018], [.028, -.022], [-.028, -.022]]) b.add('mini', '#3a2a35', [x, y, .036], [.012, .012, .008]); return b; }),
  aid: gem(b => b.add('box', '#ffb3c6', [0, 0, 0], [.2, .09, .02]).add('mid', '#ffb3c6', [.1, 0, 0], [.045, .045, .01]).add('mid', '#ffb3c6', [-.1, 0, 0], [.045, .045, .01]).add('box', '#fff4f7', [0, 0, .008], [.08, .075, .018]).add(SHAPES.heart, '#ff5f86', [0, 0, .02], [.03, .03, .02])),
};

/* ---------- 손에 드는 도구 (엑스레이 판보다 나중에 그린다) ---------- */
let held = null; export const handMat = () => held ||= near_(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true })), handTint = () => near_(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }));
export const HAND = {
  steth: gem(b => { b.add('cyl', '#dfe6f2', [0, 0, 0], [.13, .05, .13], [1.57, 0, 0]).add(new THREE.TorusGeometry(.13, .025, 8, 26), '#ff7f9d', [0, 0, 0]).add('cyl', '#b9c4d8', [0, 0, .04], [.05, .05, .05], [1.57, 0, 0]); b.limb('#ff7f9d', [[0, 0, .05, .026], [.1, -.1, .12, .026], [.34, -.2, .14, .026], [.6, -.52, .1, .026], [.72, -1.1, .05, .026]], 30, 9); return b; }),
  temp: gem(b => { b.add('ball', '#ffffff', [0, .42, 0], [.075, .09, .05]).add('cyl', '#ffffff', [0, .2, 0], [.07, .46, .045]).add('ball', '#ffffff', [0, -.05, 0], [.11, .11, .08]).add('ball', '#ff5f6d', [0, -.05, .03], [.082, .082, .062]).add('cyl', '#dbeefb', [0, .2, .03], [.03, .4, .024]); for (let k = 0; k < 6; k++) b.add('box', '#9aa8c4', [.045, .06 + k * .06, .044], [.022, .008, .006]); return b; }),
  cloth: gem(b => b.add('box', '#ffffff', [0, 0, 0], [.4, .05, .25]).pair('mid', '#ffffff', [.2, 0, 0], [.035, .032, .125]).add('box', '#f3f7fb', [0, .035, .01], [.37, .035, .21]).pair('box', '#ff9fb8', [.12, .05, .01], [.022, .014, .212]).add(SHAPES.heart, '#ff7f9d', [0, .058, .01], [.045, .045, .03], [-1.5708, 0, 0])),
  roll: gem(b => b.add('cyl', '#fff6ee', [0, 0, 0], [.13, .17, .13], [1.57, 0, 0]).add('cyl', '#ffb3c6', [0, 0, 0], [.05, .176, .05], [1.57, 0, 0]).add(new THREE.TorusGeometry(.092, .008, 6, 22), '#ecd6cc', [0, 0, .086])),
  drop: gem(b => b.add('ball', '#ff7f9d', [0, .38, 0], [.09, .12, .09]).add('cyl', '#ffffff', [0, .27, 0], [.062, .05, .062]).add('cyl', '#bfe6fb', [0, .13, 0], [.045, .26, .045]).add('cone', '#bfe6fb', [0, -.05, 0], [.045, .11, .045], [PI, 0, 0])),
};

/* ---------- 돋보기와 엑스레이 판 ---------- */
export function plate(c) {
  const RT = c.glass(), U = { uC: { value: new THREE.Vector2() }, uS: { value: new THREE.Vector2(1, 1) }, uT: { value: RT.texture }, uX: { value: 0 }, uTm: { value: 0 }, uHot: { value: 0 } }, eye = new THREE.PerspectiveCamera(), navy = new THREE.Color('#0a2a5e'); RT.setSize(640, 640);
  const m = own(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; uniform vec2 uC, uS; void main(){ v = position.xy * 1.9; gl_Position = vec4( uC + position.xy * uS * 1.9, 0., 1. ); }',
    fragmentShader: `varying vec2 v; uniform sampler2D uT; uniform float uX, uTm, uHot;
    float box( vec2 p, float b, float r ){ vec2 q = abs( p ) - b + r; return length( max( q, 0. ) ) + min( max( q.x, q.y ), 0. ) - r; }
    void main(){
      float d = mix( length( v ) - 1., box( v, 1., .22 ), uX ), px = fwidth( d ); vec4 o = vec4( 0. ); vec2 g = vec2( v.x + v.y, v.y - v.x ) * .7071;
      float sh = ( 1. - smoothstep( .06, .4, mix( length( v - vec2( .05, -.09 ) ) - 1., box( v - vec2( .04, -.08 ), 1., .24 ), uX ) ) ) * .26; o.a = sh;
      vec2 h = mix( vec2( g.x + 1.42, g.y ), vec2( v.x, v.y + 1.24 ), uX ); float hd = mix( length( vec2( max( abs( h.x ) - .3, 0. ), h.y ) ) - .12, length( vec2( max( abs( h.x ) - .3, 0. ), h.y ) ) - .1, uX ), ho = 1. - smoothstep( - px, px, hd );
      vec3 grip = mix( vec3( .93, .31, .47 ), vec3( .3, .72, .66 ), uX ) * ( .82 + .3 * smoothstep( -.12, .12, h.y ) ); o = mix( o, vec4( grip, 1. ), ho );
      if( d < .02 ){ vec2 w = v * mix( .95 + .05 * dot( v, v ), 1., uX ); vec3 t = texture2D( uT, w * .5 + .5 ).rgb;
        if( uX > .5 ){ vec2 k = abs( fract( v * 5. ) - .5 ); t += vec3( .03, .1, .16 ) * smoothstep( .46, .5, max( k.x, k.y ) ); float s = fract( v.y * .5 - uTm * .22 ); t += vec3( .05, .2, .28 ) * smoothstep( .9, 1., s ); t *= 1. - .35 * smoothstep( .5, 1.35, length( v ) ); }
        else { t += .15 * smoothstep( .2, 0., abs( length( v - vec2( .05, -.05 ) ) - .84 ) ) * smoothstep( .3, 1., dot( normalize( v + 1e-4 ), vec2( -.7, .7 ) ) ); t *= 1. - .14 * smoothstep( .78, 1., length( v ) ); }
        o = vec4( t, 1. ); }
      float rim = smoothstep( - px, px, d + .015 ) * ( 1. - smoothstep( - px, px, d - .1 ) ); vec3 rc = mix( vec3( 1., .56, .1 ), vec3( .42, .85, .78 ), uX ) * ( .84 + .4 * smoothstep( -1., 1., v.y - v.x ) ); rc = mix( rc, vec3( 1., .25, .45 ), uHot * .75 ); o = mix( o, vec4( rc, 1. ), rim );
      gl_FragColor = o;
      #include <colorspace_fragment>
    }` }))); m.frustumCulled = false; m.renderOrder = 990; m.visible = false; m.castShadow = false; c.g.add(m);
  return { m, U, hide() { m.visible = false; }, show(x, y, r, zoom, xr, T, hot = 0) {
    const w = SCR.w, h = SCR.h, z = r / zoom, bg = c.scene.background; U.uC.value.set(x / w * 2 - 1, 1 - y / h * 2); U.uS.value.set(r / w * 2, r / h * 2); U.uX.value = xr ? 1 : 0; U.uTm.value = T; U.uHot.value = hot; eye.copy(c.cam, false); eye.setViewOffset(w, h, x - z, y - z, z * 2, z * 2); if (xr) { eye.layers.set(2); c.scene.background = navy; } else { eye.layers.set(0); eye.layers.enable(1); }
    m.visible = false; c.glass(eye, RT); m.visible = true; c.scene.background = bg;
  }, dispose() { RT.dispose(); } };
}

/* ---------- 진찰실 ---------- */
export function clinic(c, loft) {
  c.sky('#fdebd8', 34, 80); c.fall(null); const add = (b, o = {}) => { const m = mesh(b.build ? b.build() : b, o.mat); m.receiveShadow = true; if (o.flat) m.castShadow = false; c.g.add(m); return m; };
  /* 벽지와 마루: 한 칸을 그려서 되풀이한다 */
  const sheet = (w, h, rx, ry, draw) => { const v = document.createElement('canvas'), g = v.getContext('2d'); v.width = w; v.height = h; draw(g, w, h); const t = new THREE.CanvasTexture(v); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; const m = new THREE.MeshLambertMaterial({ map: t }); m.defines = { G_CLAY: '' }; texs.push(t); return m; }, texs = [];
  const heart = (g, x, y, r) => { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.9, y - r * .3, x - r * .9, y - r * 1.5, x, y - r * .5); g.bezierCurveTo(x + r * .9, y - r * 1.5, x + r * 1.9, y - r * .3, x, y + r); g.fill(); }, paw = (g, x, y, r) => { g.beginPath(); g.ellipse(x, y + r * .4, r * .75, r * .58, 0, 0, 7); g.fill(); for (const [a, b] of [[-.85, -.2], [-.32, -.75], [.32, -.75], [.85, -.2]]) { g.beginPath(); g.ellipse(x + a * r, y + b * r, r * .24, r * .32, 0, 0, 7); g.fill(); } };
  const fl = own(new THREE.Mesh(new THREE.PlaneGeometry(34, 18), sheet(512, 512, 8.5, 4.5, (g, w, h) => { const C = ['#f3cd9d', '#f7d9b0', '#efc48f', '#f5d3a6']; for (let k = 0; k < 4; k++) { const x = k * w / 4; g.fillStyle = C[k]; g.fillRect(x, 0, w / 4, h); g.strokeStyle = '#d9a56a30'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); for (let y = 0; y <= h; y += 16) g.lineTo(x + 26 + i * 34 + sin(y / h * TAU + k * 2 + i) * 6, y); g.stroke(); } g.fillStyle = '#c98f5870'; g.fillRect(x, 0, 4, h); g.fillRect(x, (k * 197 + 60) % h, w / 4, 4); } }))); fl.rotation.x = -PI / 2; fl.position.set(0, 0, 2); fl.receiveShadow = true; c.g.add(fl);
  const wall = own(new THREE.Mesh(new THREE.PlaneGeometry(36, 9.6), sheet(256, 256, 22.5, 6, (g, w, h) => { g.fillStyle = '#ffeee6'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe3dc'; g.fillRect(0, 0, w / 4, h); g.fillRect(w / 2, 0, w / 4, h); g.fillStyle = '#ffc6d0'; heart(g, w * .375, h * .25, 13); heart(g, w * .875, h * .75, 13); g.fillStyle = '#bfe6d8'; paw(g, w * .875, h * .25, 14); paw(g, w * .375, h * .75, 14); }))); wall.material.color.setRGB(1.16, 1.13, 1.18); wall.position.set(0, 6.4, -4.24); wall.receiveShadow = true; c.g.add(wall); const low = solid(c, 'box', '#a9e0cf', [0, .75, -4.2], [36, 1.9, .16]); low.castShadow = false; const tr_ = new Clay().add('box', '#ffffff', [0, 1.74, -4.12], [36, .1, .16]).add('box', '#ffffff', [0, .1, -4.1], [36, .2, .16]); for (let k = 0; k < 40; k++) tr_.add('box', '#97d4c1', [(k - 19.5) * .62, .92, -4.105], [.03, 1.5, .02]); add(tr_, { flat: 1 });
  /* 둥근 창과 바깥 나무 */
  const win = new Clay().add('cyl', '#c98d55', [0, 0, 0], [1.02, .16, 1.02], [1.57, 0, 0]).add('cyl', '#aee3fb', [0, 0, .05], [.86, .14, .86], [1.57, 0, 0]).add('ball', '#8fd68a', [-.42, -.5, .1], [.4, .34, .05]).add('ball', '#7cc668', [.35, -.52, .1], [.46, .36, .05]).add('ball', '#ffffff', [.28, .34, .12], [.26, .11, .03]).add('box', '#c98d55', [0, 0, .15], [.07, 1.76, .06]).add('box', '#c98d55', [0, 0, .15], [1.76, .07, .06]); const wn = add(win, { flat: 1 }); wn.position.set(-3.5, 3.6, -4.2);
  /* 약 선반: 꿀, 말린 풀, 솜, 붕대 */
  const sh = new Clay(); for (const y of [2.5, 3.5]) sh.add('box', '#d9a066', [0, y, 0], [2.5, .12, .62]); sh.pair('box', '#c98d55', [1.2, 2.9, 0], [.12, 2.1, .62]); [['#ffb93c', '#ffffff'], ['#8fcf6a', '#ffe7b0'], ['#ffffff', '#ff9fc0'], ['#b79af0', '#ffffff'], ['#ff9f86', '#ffe27a']].forEach(([a, b], k) => { const x = -.92 + k * .46; sh.add('cyl', a, [x, 2.76, .02], [.17, .36, .17]).add('cyl', b, [x, 2.97, .02], [.18, .08, .18]).add('box', '#fffaf2', [x, 2.75, .18], [.18, .16, .03]).add(SHAPES.heart, '#ff7f9d', [x, 2.75, .2], [.05, .05, .03]); }); for (let k = 0; k < 3; k++) sh.add('cyl', ['#ffffff', '#ffd9e6', '#ffffff'][k], [-.8 + k * .36, 3.68, .02], [.15, .24, .15]); sh.add('ball', '#7cc668', [.7, 3.86, 0], [.3, .26, .24]).add('cyl', '#ff9f6a', [.7, 3.64, 0], [.17, .2, .17]); const sm = add(sh); sm.position.set(3.7, 0, -4);
  /* 대기실 다락: 차례를 기다리는 친구들이 앉아 있다 */
  const W = 4.1, lf = new Clay().add('box', '#d9a066', [0, loft - .1, -2.95], [W, .2, 1.5]).add('box', '#c98d55', [0, loft - .1, -2.18], [W + .1, .26, .1]); for (const x of [-W / 2 + .12, W / 2 - .12]) lf.add('cyl', '#c98d55', [x, loft / 2 - .1, -2.3], [.09, loft, .09]); for (let k = 0; k < 9; k++) lf.add('mid', ['#ff9fc0', '#ffe27a', '#8fd6c4'][k % 3], [(k - 4) * .46, loft - .3, -2.12], [.19, .13, .035]); add(lf);
  const sign = new Clay().add('box', '#fffaf2', [0, 0, 0], [.86, .5, .06]).add('box', '#ffb3c6', [0, 0, -.02], [.96, .6, .05]).add(SHAPES.heart, '#ff5f86', [0, 0, .05], [.17, .17, .05]); const sg = add(sign, { flat: 1 }); sg.position.set(0, loft + 2.72, -4.18);
  /* 진찰대: 위쪽이 빙글 도는 폭신한 자리 */
  const base = new Clay().add('cyl', '#ffffff', [0, .08, 0], [1.02, .16, 1.02]).add('cyl', '#ff9fc0', [0, .13, 0], [1.05, .05, 1.05]); add(base); const tb = new Clay().add('cyl', '#8fd6c4', [0, .23, 0], [.96, .14, .96]).add('disc', '#d9f5ec', [0, .302, 0], [.84, .012, .84]); for (let k = 0; k < 12; k++) tb.add('mid', k % 3 ? '#ffffff' : '#ff9fc0', [cos(k / 12 * TAU) * .955, .23, sin(k / 12 * TAU) * .955], [.05, .05, .05]); tb.add(SHAPES.heart, '#b4e8d8', [0, .31, 0], [.4, .4, .02], [-1.57, 0, 0]); const table = add(tb);
  /* 벽의 액자: 다 나은 친구들 */
  const frames = [], fg = c.G3('vetFr', () => new Clay().add('box', '#d9a066', [0, 0, 0], [.66, .66, .06]).add('box', '#fffaf2', [0, 0, .02], [.56, .56, .05]).build()), G = new THREE.PlaneGeometry(.5, .5);
  const hang = (kind, k) => { const g = new THREE.Group(), x = (k % 4 - 1.5) * .8, y = loft + 1.62 + (1 - (k >> 2)) * .02 - (k >> 2) * -.0; g.position.set(x + (k > 3 ? .02 : 0), y + (k > 3 ? 1.86 : 0) * 0 + (k > 3 ? .78 : 0), -4.18); g.rotation.z = (k * 7 % 5 - 2) * .02; g.add(mesh(fg)); const p = own(new THREE.Mesh(G, new THREE.MeshBasicMaterial({ transparent: true, visible: false }))); p.position.z = .055; g.add(p); c.g.add(g); frames.push({ g, p, kind, ok: false, t: 0 }); return g; };
  return { table, hang, frames, step(dt) { for (const q of frames) if (!q.ok && (q.t -= dt) < 0) { q.t = .8; const u = c.pic('a', q.kind); if (/png/.test(u.slice(0, 20))) { q.ok = true; const t = new THREE.TextureLoader().load(u, () => { q.p.material.visible = true; }); t.colorSpace = THREE.SRGBColorSpace; q.p.material.map = t; q.p.material.needsUpdate = true; } } }, dispose() { for (const q of frames) q.p.material.map?.dispose(); texs.forEach(t => t.dispose()); } };
}

/* ---------- 단추와 카드에 그리는 작은 그림 ---------- */
const svg = s => `<svg viewBox="0 0 64 64" aria-hidden="true">${s}</svg>`, face = (x, y, s = 1, sad) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="15" fill="#ffd9a8"/><circle cx="-11" cy="-12" r="6" fill="#ffd9a8"/><circle cx="11" cy="-12" r="6" fill="#ffd9a8"/><circle cx="-5.500" cy="-1" r="2.200" fill="#5b3246"/><circle cx="5.500" cy="-1" r="2.200" fill="#5b3246"/><path d="${sad ? 'M-4 8q4-4 8 0' : 'M-4 5q4 4 8 0'}" fill="none" stroke="#5b3246" stroke-width="2" stroke-linecap="round"/></g>`;
export const ICON = {
  lens: svg('<path d="M40 40l14 14" stroke="#ee4f78" stroke-width="9" stroke-linecap="round"/><circle cx="26" cy="26" r="19" fill="#ffb02e"/><circle cx="26" cy="26" r="14" fill="#d8f2ff"/><path d="M17 24q2-7 9-8" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>'),
  steth: svg('<path d="M16 8v13q0 12 12 12t12-12V8" fill="none" stroke="#5a6b8c" stroke-width="5" stroke-linecap="round"/><path d="M28 33v7q0 14 12 14 11 0 11-12" fill="none" stroke="#ff7f9d" stroke-width="5" stroke-linecap="round"/><circle cx="51" cy="37" r="9" fill="#ff7f9d"/><circle cx="51" cy="37" r="5" fill="#eef3fb"/>'),
  xray: svg('<rect x="7" y="7" width="50" height="50" rx="11" fill="#6fd8c8"/><rect x="13" y="13" width="38" height="38" rx="6" fill="#123a78"/><g transform="rotate(-38 32 32)" fill="#f4fbff"><rect x="21" y="28.500" width="22" height="7" rx="2"/><circle cx="20" cy="28" r="5"/><circle cx="20" cy="36" r="5"/><circle cx="44" cy="28" r="5"/><circle cx="44" cy="36" r="5"/></g>'),
  temp: svg('<path d="M25 12a7 7 0 0 1 14 0v24a13 13 0 1 1-14 0z" fill="#fff" stroke="#c9d3e6" stroke-width="3"/><circle cx="32" cy="46" r="8" fill="#ff5f6d"/><path d="M32 46V22" stroke="#ff5f6d" stroke-width="5" stroke-linecap="round"/><path d="M44 14h6M44 22h6M44 30h6" stroke="#9aa8c4" stroke-width="3" stroke-linecap="round"/>'),
  thorn: svg('<ellipse cx="30" cy="42" rx="16" ry="13" fill="#ffd9a8"/><circle cx="14" cy="26" r="6" fill="#ffd9a8"/><circle cx="26" cy="19" r="6.500" fill="#ffd9a8"/><circle cx="39" cy="21" r="6.500" fill="#ffd9a8"/><path d="M33 42L52 14l6 5z" fill="#7a4f2e"/><path d="M26 47q5 4 9 0" stroke="#ff5f6d" stroke-width="3.500" fill="none" stroke-linecap="round"/>'),
  bone: svg('<g transform="rotate(-35 32 32)"><g fill="#fff" stroke="#c9d3e6" stroke-width="2.500"><path d="M30 25l-3 5 4 4-3 5H17a7 7 0 1 1-6-7 7 7 0 1 1 6-7z"/><path d="M35 25l-3 5 4 4-3 5h14a7 7 0 1 0 6-7 7 7 0 1 0-6-7z"/></g></g><path d="M46 8l-4 8 7-1-4 8" fill="none" stroke="#ff5f6d" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>'),
  swallow: svg('<ellipse cx="32" cy="36" rx="22" ry="20" fill="#ffc4d2"/><path d="M27 6q0 12 5 14" stroke="#ffc4d2" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="33" cy="38" r="11" fill="#ffc23d"/><g fill="#b36a10"><circle cx="29.500" cy="34.500" r="2"/><circle cx="36.500" cy="34.500" r="2"/><circle cx="29.500" cy="41.500" r="2"/><circle cx="36.500" cy="41.500" r="2"/></g>'),
  overeat: svg('<path d="M27 6q0 12 5 14" stroke="#ffc4d2" stroke-width="9" fill="none" stroke-linecap="round"/><ellipse cx="32" cy="37" rx="25" ry="22" fill="#ffc4d2"/><circle cx="22" cy="32" r="8" fill="#e0a262"/><circle cx="41" cy="30" r="8" fill="#ff7f9d"/><circle cx="31" cy="46" r="8" fill="#ffe27a"/><circle cx="46" cy="44" r="6" fill="#8fd68a"/><circle cx="17" cy="45" r="5.500" fill="#b79af0"/>'),
  hungry: svg('<path d="M27 6q0 12 5 14" stroke="#ffc4d2" stroke-width="9" fill="none" stroke-linecap="round"/><ellipse cx="32" cy="38" rx="21" ry="19" fill="#fff3f6" stroke="#ff9fb8" stroke-width="4" stroke-dasharray="6 5"/><path d="M22 38q3-5 6 0t6 0 6 0" fill="none" stroke="#c98aa0" stroke-width="3.500" stroke-linecap="round"/>'),
  sand: svg('<path d="M6 34q26-28 52 0-26 28-52 0z" fill="#fff"/><circle cx="32" cy="33" r="11" fill="#8a5632"/><circle cx="32" cy="33" r="6" fill="#3a2430"/><circle cx="36" cy="29" r="3" fill="#fff"/><g fill="#d8a955"><circle cx="16" cy="30" r="3"/><circle cx="22" cy="24" r="2.500"/><circle cx="47" cy="38" r="3"/><circle cx="42" cy="44" r="2.500"/></g><path d="M18 50q-4 6 0 8t4-2z" fill="#7fc8f0"/>'),
  lonely: svg(face(24, 34, 1.15, 1) + '<path d="M50 24c-6-4-9-7-9-11 0-3 2-5 4.500-5 2 0 3.500 1 4.500 3 1-2 2.500-3 4.500-3 2.500 0 4.500 2 4.500 5 0 4-3 7-9 11z" fill="none" stroke="#ff7f9d" stroke-width="3" stroke-dasharray="4 3"/>'),
  cold: svg(face(32, 36, 1.35, 1) + '<ellipse cx="32" cy="41" rx="5" ry="4" fill="#ff6f7d"/><rect x="14" y="13" width="36" height="11" rx="5" fill="#7fc8f0"/><path d="M52 42v10" stroke="#ff5f6d" stroke-width="5" stroke-linecap="round"/><circle cx="52" cy="54" r="5" fill="#ff5f6d"/>'),
  hiccup: svg(face(26, 40, 1.15) + '<path d="M44 26l6-6M48 34h9M38 19l2-9" stroke="#ff9a3c" stroke-width="4.500" stroke-linecap="round"/><circle cx="26" cy="47" r="4" fill="#5b3246"/>'),
  burr: svg('<circle cx="32" cy="34" r="22" fill="#e8c79a"/><g stroke="#8a7a2e" stroke-width="3" stroke-linecap="round">' + [[24, 28], [41, 38], [28, 46]].map(([x, y]) => [0, 1, 2, 3].map(k => { const a = k * .785, r = 9; return `<path d="M${(x - cos(a) * r).toFixed(1)} ${(y - sin(a) * r).toFixed(1)}L${(x + cos(a) * r).toFixed(1)} ${(y + sin(a) * r).toFixed(1)}"/>`; }).join('') + `<circle cx="${x}" cy="${y}" r="4.500" fill="#a89a42" stroke="none"/>`).join('') + '</g>'),
  magnet: svg('<path d="M14 12v20a18 18 0 0 0 36 0V12H38v20a6 6 0 0 1-12 0V12z" fill="#ff5f6d"/><path d="M14 12h12v9H14zM38 12h12v9H38z" fill="#eef3fb"/>'),
};
export { RAIN };
