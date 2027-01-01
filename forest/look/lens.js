// 마지막 화면: 그린 그림과 깊이로 틈새 그늘(AO), 빛줄기, 번지는 빛, 모션 블러, 색 보정을 한다.
import * as THREE from '../vendor/three.module.min.js'; import { SHY } from '../size.js';
const V2 = (x = 0, y = 0) => new THREE.Vector2(x, y), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), V4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w), { min, max, abs, round, hypot } = Math;
const VERT = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const AIR = `#include <packing>
precision highp float;uniform sampler2D tD,tS;uniform vec4 uPj,uK;uniform vec2 uNF,uPx;uniform mat4 uCw,uS;uniform vec3 uTop;uniform float uT,uSh;uniform highp sampler2DArray tG;varying vec2 v;
vec3 V(vec2 u){ivec2 s=textureSize(tD,0),p=clamp(ivec2(u*vec2(s)+.25),ivec2(0),s-1);u=(vec2(p)+.5)/vec2(s);float d=texelFetch(tD,p,0).r,z=uNF.x*uNF.y/((uNF.y-uNF.x)*d-uNF.y);return vec3(-z*(u*2.-1.+uPj.zw)/uPj.xy,z);}
void main(){
  float d=textureLod(tD,v,0.).r;vec3 c=V(v);vec2 g=floor(mod(gl_FragCoord.xy,4.));float ph=(mod(g.x*4.+g.y*7.+floor(g.y*.5)*2.+g.x*g.y*3.,16.)+.5)/16.,ao=1.;
  if(d<1.&&uK.x>0.){
    vec3 r=V(v+vec2(uPx.x,0.))-c,l=c-V(v-vec2(uPx.x,0.)),u=V(v+vec2(0.,uPx.y))-c,b=c-V(v-vec2(0.,uPx.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(b.z)?u:b));
    float R=uK.y,rs=clamp(R*uPj.y*.5/(-c.z),.004,.16),s=0.;vec2 asp=vec2(uPx.x/uPx.y,1.);
    for(int i=0;i<10;i++){float a=(float(i)+ph)/10.,t=a*18.85+ph*6.283;vec3 w=V(v+vec2(cos(t),sin(t))*asp*rs*a)-c;float vv=dot(w,w),vn=dot(w,n)-.012-.0016*-c.z,f=max(R*R-vv,0.);s+=f*f*f*max(vn/(.012+vv),0.);}
    ao=max(0.,1.-s*uK.x*.5/(R*R*R*R*R*R));ao=mix(ao,1.,smoothstep(38.,70.,-c.z));
  }
  float sh=0.,de=0.;
  if(uK.z>0.){vec3 A=uCw[3].xyz,B=(uCw*vec4(c,1.)).xyz,D=B-A;float L=length(D);if(L>46.){D*=46./L;L=46.;B=A+D;}
    float t0=A.y>uTop.x&&D.y<0.?clamp((uTop.x-A.y)/D.y,0.,1.):0.;
    for(int i=0;i<9;i++){vec3 X=A+D*mix(t0,1.,(float(i)+ph)/9.);vec3 q=(uS*vec4(X,1.)).xyz;float lit=q.x>.0&&q.x<1.&&q.y>0.&&q.y<1.?step(q.z-.004,unpackRGBAToDepth(textureLod(tS,q.xy,0.))):1.;float m=textureLod(tG,vec3(X.xz*.045+vec2(uT*.012,uT*.005)+X.y*.03,0.),1.).a;float e=smoothstep(.2,.85,m)*exp(-max(X.y-uTop.y,0.)*.24);sh+=lit*e;de+=e;}
    sh=(sh-de*.8)/9.*(1.-t0)*L*uK.z;}
  gl_FragColor=vec4(ao,clamp(.5+sh,0.,1.),sqrt(min(1.,-c.z/120.)),1.);}`;
// 점무늬(4x4)로 나눠 계산한 그늘을 같은 깊이끼리 꼭 한 무늬만큼 섞는다. 화면에는 이 값을 부드럽게 이어 입혀서 바둑판 자국이 남지 않는다
const SOFT = 'precision highp float;uniform sampler2D t;varying vec2 v;void main(){ivec2 s=textureSize(t,0)-1,p=ivec2(gl_FragCoord.xy);float z=texelFetch(t,p,0).b,w=0.;vec2 a=vec2(0.);for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec3 c=texelFetch(t,clamp(p+ivec2(x,y),ivec2(0),s),0).rgb;float e=1./(1.+2600.*(c.b-z)*(c.b-z));a+=c.rg*e;w+=e;}gl_FragColor=vec4(a/w,z,1.);}';
const DOWN = 'uniform sampler2D t;uniform vec2 uPx;uniform float uCut;varying vec2 v;vec3 S(vec2 o){vec3 c=texture2D(t,v+o*uPx).rgb;return c;}void main(){vec3 c=(S(vec2(-1.,-1.))+S(vec2(1.,-1.))+S(vec2(-1.,1.))+S(vec2(1.,1.)))*.25;if(uCut>0.){float l=max(c.r,max(c.g,c.b)),m=min(c.r,min(c.g,c.b)),y=mix(l,dot(c,vec3(.3,.59,.11)),smoothstep(.7,.9,uCut)*.65);c*=c*smoothstep(uCut,1.,y)*(.35+.65*smoothstep(.05,.4,l-m));}gl_FragColor=vec4(c,1.);}';
const UP = 'uniform sampler2D t,t2;uniform vec2 uPx;varying vec2 v;void main(){vec3 c=texture2D(t2,v).rgb;for(int i=0;i<8;i++){float a=float(i)*.7854;c+=texture2D(t,v+vec2(cos(a),sin(a))*uPx*1.6).rgb*.125;}gl_FragColor=vec4(c*.62,1.);}';
const LAST = `precision highp float;uniform sampler2D tC,tA,tB,tD;uniform vec2 uPx,uNF;uniform vec4 uK,uHero,uTone,uM;uniform vec3 uSun,uLift,uGain,uShade;uniform mat4 uRe;varying vec2 v;
void main(){
  vec4 c4=textureLod(tC,v,0.);vec3 c=c4.rgb;float d=textureLod(tD,v,0.).r;
  if(uK.z>0.){vec2 h=1./vec2(textureSize(tC,0));vec3 n=textureLod(tC,v+vec2(0.,h.y),0.).rgb,s=textureLod(tC,v-vec2(0.,h.y),0.).rgb,e=textureLod(tC,v+vec2(h.x,0.),0.).rgb,w=textureLod(tC,v-vec2(h.x,0.),0.).rgb,lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w)));c=clamp(c+(c*4.-n-s-e-w)*uK.z,lo-.02,hi+.02);}
  if(uM.x>0.){vec4 p=uRe*vec4(vec3(v,min(d,.99995))*2.-1.,1.);vec2 m=(v-(p.xy/p.w*.5+.5))*uM.x;float l=length(m*vec2(uM.z,1.));m*=min(1.,uM.y/max(l,1e-5));l=min(l,uM.y);
    float far=smoothstep(1.,1.9,length((v-uHero.xy)/uHero.zw)),k=smoothstep(.0015,.006,l)*far;
    if(k>0.){float j=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),w=1.;vec3 s=c;for(int i=0;i<8;i++){vec2 q=v+m*((float(i)+j)/8.-.5);float o=smoothstep(.9,1.25,length((q-uHero.xy)/uHero.zw));s+=textureLod(tC,q,0.).rgb*o;w+=o;}c=mix(c,s/w,k);}}
  c*=c;
  if(uK.x>0.){float z=sqrt(min(1.,uNF.x*uNF.y/(uNF.y-(uNF.y-uNF.x)*d)/120.)),w=0.;vec2 a=vec2(0.),o=v/uPx,f=fract(o);ivec2 i0=ivec2(floor(o)),sz=textureSize(tA,0)-1;for(int i=0;i<4;i++){ivec2 k=ivec2(i&1,i>>1);vec4 t=texelFetch(tA,clamp(i0+k,ivec2(0),sz),0);float e=(k.x==1?f.x:1.-f.x)*(k.y==1?f.y:1.-f.y)/(1.+2600.*(t.b-z)*(t.b-z));a+=t.rg*e;w+=e;}a/=w+1e-5;a.x=mix(1.,a.x,c4.a);
    float l=max(c.r,max(c.g,c.b)),gr=smoothstep(.02,.12,c.g-max(c.r,c.b));a.x=mix(a.x,1.,gr*.4);c*=mix(mix(mix(uShade,uShade*c/(l+.001)*1.45,.7),vec3(1.),a.x),vec3(1.),smoothstep(.55,1.,l)*.35);
    c=max(vec3(0.),c+uSun*(a.y-.5)*(.3+1.6*c)*(1.-c*.6));}
  c+=textureLod(tB,v,0.).rgb*uK.y*(1.-c*.6);
  c=c*uGain+uLift*(1.-c);c*=1.-.09*c*c;float y=dot(c,vec3(.2126,.7152,.0722));c=max(vec3(0.),mix(vec3(y),c,uTone.x));
  c=sqrt(c);c=mix(c,c*c*(3.-2.*c),uTone.y);vec2 e=v-.5;c*=1.-dot(e,e)*uTone.z;
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(mix(c4.rgb,c,uK.w),1.);}`;
// 느린 휴대폰의 마지막 그림: 틈새 그늘·빛줄기·번지는 빛은 빼고 색 보정과 또렷하게만 (LAST와 같은 셈, 같은 차례). uK.w = 색 보정의 세기: 0이면 그린 그림 그대로다 (화면에 바로 그리는 단계와 스르르 오간다)
const LITE = `precision highp float;uniform sampler2D tC;uniform vec4 uK,uTone;uniform vec3 uLift,uGain;varying vec2 v;
void main(){
  vec3 c0=textureLod(tC,v,0.).rgb,c=c0;
  if(uK.z>0.){vec2 h=1./vec2(textureSize(tC,0));vec3 n=textureLod(tC,v+vec2(0.,h.y),0.).rgb,s=textureLod(tC,v-vec2(0.,h.y),0.).rgb,e=textureLod(tC,v+vec2(h.x,0.),0.).rgb,w=textureLod(tC,v-vec2(h.x,0.),0.).rgb,lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w)));c=clamp(c+(c*4.-n-s-e-w)*uK.z,lo-.02,hi+.02);}
  c*=c;c=c*uGain+uLift*(1.-c);c*=1.-.09*c*c;float y=dot(c,vec3(.2126,.7152,.0722));c=max(vec3(0.),mix(vec3(y),c,uTone.x));
  c=sqrt(c);c=mix(c,c*c*(3.-2.*c),uTone.y);vec2 e=v-.5;c*=1.-dot(e,e)*uTone.z;
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(mix(c0,c,uK.w),1.);}`;
// 색 보정: [어두운 곳에 더할 빛, 밝은 곳에 곱할 빛, 진하기, 또렷함, 가장자리, 그늘 빛깔, 빛줄기, 번지는 빛, 번지기 시작하는 밝기]
export const GRADES = {
  plain: { lift: [0, 0, 0], gain: [1, 1, 1], sat: 1.04, con: .04, vig: .12, shade: [.42, .34, .44], ray: .5, glow: .3, cut: .93 },
  sp: { lift: [.0015, .0005, .002], gain: [1.02, 1, 1], sat: 1.07, con: .08, vig: .16, shade: [.4, .34, .42], ray: .8, glow: .32, cut: .93 },
  su: { lift: [0, .0008, .002], gain: [.985, .955, .95], sat: 1.0, con: .10, vig: .15, shade: [.32, .4, .44], ray: .9, glow: .32, cut: .94 },
  au: { lift: [.0015, .0005, .001], gain: [1.015, .985, .97], sat: 1.04, con: .12, vig: .24, shade: [.44, .32, .34], ray: 1.05, glow: .34, cut: .92 },
  wi: { lift: [0, .0008, .003], gain: [.985, 1, 1.03], sat: 1.05, con: .08, vig: .16, shade: [.42, .5, .72], ray: .7, glow: .16, cut: .96 },
  room: { lift: [.002, .0008, 0], gain: [1.02, 1, .975], sat: 1.05, con: .06, vig: .2, shade: [.46, .32, .32], ray: 0, glow: .28, cut: .92 },
  night: { lift: [0, .0005, .003], gain: [1, 1, 1.03], sat: 1.06, con: .06, vig: .28, shade: [.3, .3, .5], ray: .4, glow: .6, cut: .6 },
  dusk: { lift: [0, .001, .006], gain: [1.03, .995, .97], sat: 1.05, con: .16, vig: .28, shade: [.32, .36, .66], ray: 1.3, glow: .5, cut: .8 },
  /* 마을의 아침, 노을, 달밤 */
  dawn: { lift: [.001, .001, .003], gain: [1.02, 1.005, 1.01], sat: 1.08, con: .08, vig: .12, shade: [.4, .36, .54], ray: 1.2, glow: .4, cut: .9 },
  eve: { lift: [.001, .0005, .004], gain: [1.02, .99, .98], sat: 1.08, con: .12, vig: .22, shade: [.36, .32, .6], ray: 1.1, glow: .5, cut: .82 },
  moon: { lift: [0, .0008, .004], gain: [1.02, 1, 1.02], sat: 1.12, con: .08, vig: .24, shade: [.3, .3, .55], ray: 0, glow: .75, cut: .62 },
  rainy: { lift: [0, .0014, .0045], gain: [.93, .985, 1.05], sat: .95, con: .07, vig: .24, shade: [.34, .42, .62], ray: 0, glow: .36, cut: .88 },
  sea: { lift: [0, .001, .0025], gain: [1, 1, 1], sat: 1.05, con: .06, vig: .26, shade: [.3, .42, .55], ray: 0, glow: .5, cut: .7 },
};
export function makeLens({ renderer, sun, grain }) {
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const S = new THREE.Scene(), O = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(tri); quad.frustumCulled = false; S.add(quad); S.matrixAutoUpdate = false;
  const mk = (f, u) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
  const M = {
    air: mk(AIR, { tD: null, tS: null, tG: grain, uPj: V4(), uK: V4(), uNF: V2(), uPx: V2(), uCw: new THREE.Matrix4(), uS: new THREE.Matrix4(), uTop: V3(6.5, 0, 0), uT: 0, uSh: 1 }),
    soft: mk(SOFT, { t: null }), down: mk(DOWN, { t: null, uPx: V2(), uCut: 0 }), up: mk(UP, { t: null, t2: null, uPx: V2() }),
    last: mk(LAST, { tC: null, tA: null, tB: null, tD: null, uPx: V2(), uNF: V2(), uK: V4(), uHero: V4(.5, .5, .1, .1), uTone: V4(), uM: V4(), uSun: V3(), uLift: V3(), uGain: V3(1, 1, 1), uShade: V3(), uRe: new THREE.Matrix4() }),
    lite: mk(LITE, { tC: null, uK: V4(), uTone: V4(), uLift: V3(), uGain: V3(1, 1, 1) }),
  };
  const rt = (w, h, o = {}) => { const r = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, ...o }); r.texture.generateMipmaps = false; return r; };
  // 화면에 바로 그릴 때와 똑같은 빛깔로 담는다 (재질을 두 벌 만들지 않아도 된다)
  const asScreen = r => { r.isXRRenderTarget = true; r.texture.colorSpace = THREE.SRGBColorSpace; r.texture.internalFormat = 'RGBA8'; return r; };
  let T = null, w0 = 0, h0 = 0, q0 = -1; const now = { ...structuredClone(GRADES.plain) }, prev = new THREE.Matrix4(), vp = new THREE.Matrix4(), inv = new THREE.Matrix4(), eye = V3(), was = V3(), dir = V3(), dir0 = V3(), size = V2(); let fresh = true, skip = false, hot = false;
  function free() { if (!T) return; T.main.depthTexture?.dispose(); for (const r of [T.main, T.air, T.soft, ...T.b, ...T.u]) r?.dispose(); T = null; }
  function fit(w, h, q) {
    if (T && w === w0 && h === h0 && q === q0) return; free(); w0 = w; h0 = h; q0 = q; fresh = true;
    /* 가벼운 단계(q 1)는 색 보정만 하므로 그림 한 장이면 된다. 깊이도 따로 꺼내 두지 않는다 */
    if (q < 2) { T = { main: asScreen(rt(w, h, { depthBuffer: true, samples: 4, resolveDepthBuffer: false })), air: null, soft: null, b: [], u: [] }; return; }
    const main = asScreen(rt(w, h, { depthBuffer: true, samples: 4 })); main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    const a = q > 2 ? 2 : 2.6, dim = k => [max(8, round(w / k)), max(8, round(h / k))]; T = { main, air: rt(...dim(a)), soft: rt(...dim(a)), b: [4, 8, 16, 32].map(k => rt(...dim(k))), u: [4, 8, 16].map(k => rt(...dim(k))) };
  }
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(S, O); };
  const lerp = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
  return {
    M, now, free,
    /* 막 뒤에서: 아직 안 쓴 쪽의 마지막 그림 셰이더도 미리 만들어 둔다 (놀다가 단계가 바뀌어도 멈칫하지 않게) */
    warm() { if (hot) return; hot = true; const was = renderer.getRenderTarget(), tiny = rt(8, 8); try { for (const k in M) { quad.material = M[k]; renderer.setRenderTarget(k === 'last' || k === 'lite' ? null : tiny); renderer.compile(S, O); } } catch (e) { console.error(e); } renderer.setRenderTarget(was); tiny.dispose(); },
    cut() { fresh = true; }, /* 카메라가 뚝 옮겨 가면 그 한 장은 번지지 않게 */ hop() { skip = true; }, get main() { return T?.main; }, asScreen,
    // hero = 화면에서 주인공이 있는 자리 [x, y, 너비, 높이] (0~1), motion = 빠를 때 번지는 정도
    /* fx = 틈새 그늘·빛줄기·번지는 빛·모션 블러의 세기 (0~1). 0이면 가벼운 그리기(q 1)와 똑같은 그림이 나온다 (단계가 바뀔 때 스르르 넘어가는 데 쓴다) */
    draw(scene, cam, { q, dt, grade, time, hero, motion = 0, base = 0, sharp = 0, fx = 1, gx = 1 }) {
      renderer.getDrawingBufferSize(size); fit(size.x, size.y, q);
      const g = GRADES[grade] || GRADES.plain, k = fresh ? 1 : 1 - Math.exp(-dt * 2.5); for (const e in now) now[e] = lerp(now[e], g[e], k);
      renderer.setRenderTarget(T.main); SHY.value = .42; renderer.render(scene, cam); SHY.value = 1;
      const clear = renderer.autoClear; renderer.autoClear = false; const P = cam.projectionMatrix.elements;
      if (q < 2) {        /* 색 보정, 가장자리 어둡게, 또렷하게만 */
        const L = M.lite.uniforms; L.tC.value = T.main.texture; L.uK.value.set(0, 0, sharp, gx); L.uTone.value.set(now.sat, now.con, now.vig, 0); L.uLift.value.set(...now.lift); L.uGain.value.set(...now.gain); fresh = skip = false; pass(M.lite, null); renderer.autoClear = clear; return;
      }
      const A = M.air.uniforms, map = sun.shadow.map?.texture, rays = map && renderer.shadowMap.enabled && sun.castShadow ? now.ray * .013 : 0;
      A.tD.value = T.main.depthTexture; A.tS.value = map || null; A.uPj.value.set(P[0], P[5], P[8], P[9]); A.uNF.value.set(cam.near, cam.far); A.uPx.value.set(1 / T.air.width, 1 / T.air.height); A.uCw.value.copy(cam.matrixWorld); A.uS.value.copy(sun.shadow.matrix); A.uK.value.set(1.15 * fx, .62, rays * fx, 0); A.uTop.value.set(base + 6.5, base, 0); A.uT.value = time; pass(M.air, T.air); M.soft.uniforms.t.value = T.air.texture; pass(M.soft, T.soft);
      const D = M.down.uniforms, U = M.up.uniforms; let src = T.main; T.b.forEach((r, i) => { D.t.value = src.texture; D.uPx.value.set(1 / src.width, 1 / src.height); D.uCut.value = i ? 0 : now.cut; pass(M.down, r); src = r; });
      for (let i = 2; i >= 0; i--) { U.t.value = src.texture; U.t2.value = T.b[i].texture; U.uPx.value.set(1 / src.width, 1 / src.height); pass(M.up, T.u[i]); src = T.u[i]; }
      const L = M.last.uniforms; vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); inv.copy(vp).invert(); eye.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(dir);
      const jump = fresh || skip || eye.distanceTo(was) > 3.2 || dir.dot(dir0) < .9; L.uRe.value.multiplyMatrices(prev, inv); L.uM.value.set(jump || !motion ? 0 : motion * fx * min(1.6, .0167 / max(dt, .004)), .045, size.x / size.y, 0); prev.copy(vp); was.copy(eye); dir0.copy(dir); fresh = skip = false;
      L.tC.value = T.main.texture; L.tA.value = T.soft.texture; L.tB.value = src.texture; L.tD.value = T.main.depthTexture; L.uPx.value.set(1 / T.air.width, 1 / T.air.height); L.uNF.value.set(cam.near, cam.far); L.uK.value.set(1, now.glow * fx, sharp, gx); if (hero) L.uHero.value.set(...hero); L.uTone.value.set(now.sat, now.con, now.vig, 0); L.uSun.value.set(sun.color.r, sun.color.g, sun.color.b); L.uLift.value.set(...now.lift); L.uGain.value.set(...now.gain); L.uShade.value.set(...now.shade); pass(M.last, null);
      renderer.autoClear = clear;
    },
  };
}
