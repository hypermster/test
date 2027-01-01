// 마을의 날씨: 비, 함박눈, 바람, 무지개. 빗줄기와 웅덩이, 꽃우산을 쓴 친구들, 바람에 날리는 잎, 마을 위에 걸리는 무지개를 그린다
import * as THREE from '../vendor/three.module.min.js';
import { Clay, MAT, life } from '../models.js';
import { weatherSound } from '../sound.js';
import { clamp, mix } from '../quest/kit.js';
import { skyNow } from './hours.js';
const { sin, cos, hypot, abs, min, max, PI, atan2 } = Math, TAU = PI * 2, C = v => new THREE.Color(v), O = new THREE.Object3D(), V = new THREE.Vector3(), ease = u => u * u * (3 - 2 * u), END = '\n#include <colorspace_fragment>\n}';
export const WNAME = { clear: '맑음', rain: '비', snow: '함박눈', wind: '바람', bow: '무지개' };
/* 무지개의 일곱 빛깔: 바깥쪽부터 */
export const BANDS = ['#ff5a5f', '#ff9a3c', '#ffd93b', '#57cf6b', '#3fb4ff', '#5a6cf0', '#b46cf0'];
const seeded = n => () => (n = n * 16807 % 2147483647) / 2147483647;
const BOX = 'const vec3 B=vec3(26.,15.,26.);', LUM = c => .3 * c.r + .59 * c.g + .11 * c.b, X = new THREE.Color();
/* 하늘빛을 구름 낀 빛으로: 밝기는 지키고 빛깔만 옮긴다 */
const dull = (c, to, k, dim = 1) => { const l = LUM(c); X.set(to); return c.lerp(X.multiplyScalar(l / LUM(X) * dim), k); };
/* 날씨마다 하늘과 빛을 바꾼다. d = 때의 하늘 */
const PAINT = {
  clear: d => d,
  rain(d, day) { dull(d.lo, '#aebcd8', .78, day ? .62 : 1); dull(d.hi, '#7f92c0', .8, day ? .82 : 1.25); dull(d.mid, '#b9c6de', .7, day ? .8 : 1); dull(d.fog, '#b2c0da', .8, day ? .66 : 1); d.veil.lerp(X.set('#d5dfee'), .7); d.sun.lerp(X.set('#dfe8ff'), .6); dull(d.skyc, '#cfdcf4', .6); d.sunI *= .34; d.hemI *= day ? .92 : 1.12; dull(d.day, '#dfe8fb', .8, .95); d.stars *= .12; d.moon *= .25; d.wisp = max(d.wisp, .6); d.near *= .74; d.far *= .92; if (day) d.win = max(d.win, .55); return d; },
  snow(d, day) { dull(d.lo, '#d3dcf0', .7, day ? .95 : 1.1); dull(d.hi, '#a9b7dc', .7, day ? 1.1 : 1.3); dull(d.mid, '#d3dcf0', .7, day ? .95 : 1); dull(d.fog, '#d6def0', .7, day ? .95 : 1.1); d.veil.lerp(X.set('#eef2fb'), .7); d.sunI *= .66; d.hemI *= 1.1; d.stars *= .2; d.moon *= .4; d.near *= .72; d.far *= .92; if (day) d.win = max(d.win, .4); return d; },
  wind(d) { d.hi.lerp(X.set('#4f9fe6'), d.stars ? 0 : .28); d.hemI *= 1.03; d.near = min(1.05, d.near * 1.08); return d; },
  bow(d) { d.hi.lerp(X.set('#5aa8f0'), .5); d.lo.lerp(X.set('#e6f4ff'), .5); d.sunI *= 1.04; d.hemI *= 1.04; return d; },
};
/* 꽃우산: 꽃잎 여덟 장이 지붕이 된다. 빛깔은 친구마다 다르다 */
const brolly = () => {
  const b = new Clay(), N = 8, K = 4, p = (a, r, y) => [sin(a) * r, y, cos(a) * r], w = C('#ffffff'), e = C('#ececf2'), s = C('#cfcfdb'), u = C('#b9b9c8');
  for (let k = 0; k < N; k++) for (let j = 0; j < K; j++) { const f = i => { const t = (k + i / K) / N * TAU, q = abs(i / K - .5) * 2; return { t, r: .86 - .15 * q * q, y: .02 + .045 * q, m: .52, q }; }, A = f(j), D = f(j + 1), c = v => v.q > .9 ? s : e, m = (A.t + D.t) / 2, up = (r, y) => [sin(m) * r, y, cos(m) * r]; b.poly([[0, .44, 0], p(A.t, .3, .37), p(D.t, .3, .37)], [0, 1, 0], [w, w, w]); b.poly([p(A.t, .3, .37), p(A.t, .6, .24 - .02 * A.q), p(D.t, .6, .24 - .02 * D.q), p(D.t, .3, .37)], up(.45, .9), [w, c(A), c(D), w]); b.poly([p(A.t, .6, .24 - .02 * A.q), p(A.t, A.r, A.y), p(D.t, D.r, D.y), p(D.t, .6, .24 - .02 * D.q)], up(.8, .6), [c(A), e, e, c(D)]); b.poly([p(D.t, D.r, D.y), p(A.t, A.r, A.y), [0, .33, 0]], [0, -1, 0], [u, u, u]); }
  return b.add('ball', '#fff2b8', [0, .46, 0], [.09, .06, .09]).add('cyl', '#e4e4ee', [0, -.18, 0], [.026, 1.1, .026]).add('ball', '#e4e4ee', [0, -.75, 0], [.045, .05, .045]).build();
};
const puffGeo = () => { const b = new Clay(); for (const [x, y, z, r] of [[-1.15, .42, 0, .62], [-.35, .72, -.1, .86], [.55, .62, 0, .76], [1.25, .38, .05, .55], [-.75, .3, .45, .56], [.1, .32, .55, .66], [.85, .28, .45, .5]]) b.add('ball', '#ffffff', [x, y, z], [r, r * .86, r]); return b.build(); };

export function makeWeather(c) {
  const { S, hero, look } = c, G = look.G, sky = look.sky, K = { rain: 0, snow: 0, wind: 0, bow: 0 }, off = { rain: new THREE.Vector3(), snow: new THREE.Vector3(), wind: new THREE.Vector3() }, eye = new THREE.Vector3(8, 6.5, 8);
  let live = false, kind = 'clear', wet = 0, T = 0, M = null, dry = -999, sunny0 = -999, P = [], gust = 0, hum = 0, arch = [17, 9.4, -15];
  const winter = () => c.season() === 'wi', sunny = t => t === 'day' || t === 'morn';
  /* 지금의 날씨. 축제와 첫날 구경 때는 맑다. 해가 없으면 무지개도 없다. 비를 그치게 하면 잠깐 무지개가 뜬다 */
  function want(time) { if (c.hold() || c.touring() || !S.hello) return 'clear'; const k = skyNow(S); if (T < sunny0 && k === 'rain') return sunny(time) ? 'bow' : 'clear'; if (k === 'rain') return winter() ? 'snow' : 'rain'; if (k === 'bow') return sunny(time) ? 'bow' : 'clear'; return k === 'clear' && sunny(time) && T - dry < 150 ? 'bow' : k; }
  function turn(k) { if (/^(rain|snow)$/.test(kind) && !/^(rain|snow)$/.test(k)) dry = T; kind = k; }
  const paint = (d, time, k = kind) => PAINT[k](d, sunny(time));

  /* ---------- 하늘에서 내리는 것: 네모 여러 장이 카메라 둘레의 상자 안에서 돌고 돈다 ---------- */
  function many(n, uniforms, vert, frag, order = 7) {
    const g = new THREE.InstancedBufferGeometry(), R = seeded(n * 7 + 3), A = new Float32Array(n * 4); for (let i = 0; i < n; i++) { A[i * 4] = R(); A[i * 4 + 1] = R(); A[i * 4 + 2] = R(); A[i * 4 + 3] = (i + .5) / n; }
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('seed', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = n;
    const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, uniforms, vertexShader: vert, fragmentShader: frag + END })); o.frustumCulled = false; o.renderOrder = order; o.userData.sky = 1; o.userData.own = 1; o.visible = false; return c.add(o);
  }
  const HEAD = 'uniform vec3 uO,uE;uniform float uK,uT;attribute vec4 seed;varying vec4 vP;' + BOX, WRAP = 'vec3 p=mod(seed.xyz*B+uO-uE+B*.5,B)-B*.5+uE;', u = (k, more) => ({ uO: { value: off[k] }, uE: { value: eye }, uK: { value: 0 }, uT: look.time, ...more });
  const tint = C('#fff');
  function build() {
    M = {};
    M.rain = many(760, u('rain', { uV: { value: new THREE.Vector3(.16, -1, .05).normalize() }, uC: { value: tint } }), HEAD + `uniform vec3 uV;void main(){${WRAP}vec4 a=viewMatrix*vec4(p,1.),b=viewMatrix*vec4(p-uV*(.42+.4*fract(seed.w*37.)),1.);vec2 d=normalize(b.xy-a.xy+1e-5);vec4 v=mix(a,b,position.y*.5+.5);v.xy+=vec2(-d.y,d.x)*position.x*(.0052-.0009*a.z);vP=vec4(position.xy,step(seed.w,uK)*smoothstep(1.5,5.5,-a.z)*(1.-smoothstep(20.,28.,-a.z)*.6)*smoothstep(-.1,.3,p.y),0.);gl_Position=vP.z<.01?vec4(2.,2.,2.,1.):projectionMatrix*v;}`, 'uniform vec3 uC;varying vec4 vP;void main(){float a=(1.-abs(vP.x))*smoothstep(-1.,-.5,vP.y)*(1.-smoothstep(-.1,1.,vP.y))*vP.z;gl_FragColor=vec4(uC,a*.8);');
    M.snow = many(330, u('snow', { uC: { value: tint } }), HEAD + `void main(){${WRAP}float q=fract(seed.w*53.),s=mix(.045,.115,q*q);p.xz+=vec2(sin(uT*(.7+q)+seed.x*40.),cos(uT*(.6+q*.7)+seed.z*40.))*.42;vec4 v=viewMatrix*vec4(p,1.);vP=vec4(position.xy,step(seed.w,uK)*smoothstep(1.4,4.5,-v.z)*smoothstep(-.05,.3,p.y),q);v.xy+=position.xy*s;gl_Position=vP.z<.01?vec4(2.,2.,2.,1.):projectionMatrix*v;}`, 'uniform vec3 uC;varying vec4 vP;void main(){float d=length(vP.xy);if(d>1.)discard;gl_FragColor=vec4(uC,(1.-smoothstep(.35,1.,d))*vP.z*.95);');
    const pal = { sp: ['#ffb3cf', '#ffd6e4', '#a8dc7c'], su: ['#8fd06a', '#6fbf58', '#c4e88a'], au: ['#f08a3c', '#e2603a', '#f5bd48'], wi: ['#ffffff', '#dcebff', '#c3d3f2'] }[c.season()] || ['#8fd06a', '#6fbf58', '#c4e88a'];
    M.wind = many(110, u('wind', { uC: { value: pal.map(C) }, uD: G.gDay }), HEAD + `varying vec3 vC;uniform vec3 uC[3];void main(){${WRAP}float q=fract(seed.w*53.),t=uT*(2.2+q*2.)+seed.x*50.;p.y+=sin(uT*1.4+seed.z*30.)*.7;p.xz+=vec2(-.5,.86)*sin(uT*.9+seed.y*30.)*.9;float ca=cos(t),sa=sin(t),cb=cos(t*.63),sb=sin(t*.63);vec2 q2=position.xy*vec2(.095,.19)*(.8+q*.5);vec3 l=vec3(q2.x*ca-q2.y*sa,(q2.x*sa+q2.y*ca)*cb,(q2.x*sa+q2.y*ca)*sb);vec4 v=viewMatrix*vec4(p+l,1.);vC=uC[int(seed.w*110.)%3]*(.86+.2*ca);vP=vec4(position.xy,step(seed.w,uK)*smoothstep(2.,5.,-v.z)*step(.1,p.y),0.);gl_Position=vP.z<.01?vec4(2.,2.,2.,1.):projectionMatrix*v;}`, 'varying vec4 vP;varying vec3 vC;uniform vec3 uD;void main(){float w=1.-vP.y*vP.y;if(abs(vP.x)>w)discard;float r=smoothstep(.12,.04,abs(vP.x));gl_FragColor=vec4(vC*uD*(1.-.16*r),vP.z*smoothstep(0.,.25,w-abs(vP.x)));');
    /* 땅과 물에 번지는 동그라미 */
    M.ring = many(130, { uE: { value: eye }, uK: { value: 0 }, uT: look.time, uC: { value: tint } }, 'uniform vec3 uE;uniform float uK,uT;attribute vec4 seed;varying vec4 vP;void main(){float n=uT*1.5+seed.z*17.,k=floor(n),f=fract(n);vec2 h=fract(sin(vec2(dot(vec2(seed.x,k),vec2(12.9898,.7823)),dot(vec2(seed.y,k),vec2(39.3467,.1113))))*4375.5453);vec2 q=uE.xz+(h-.5)*24.;float r=.04+.27*f;vec4 v=viewMatrix*vec4(q.x+position.x*r,.085,q.y+position.y*r,1.);vP=vec4(position.xy,step(seed.w,uK)*(1.-f),f);gl_Position=vP.z<.01?vec4(2.,2.,2.,1.):projectionMatrix*v;}', 'uniform vec3 uC;varying vec4 vP;void main(){float d=length(vP.xy),w=mix(.3,.13,vP.w),a=smoothstep(w,0.,abs(d-.8));if(d>1.)discard;gl_FragColor=vec4(uC,a*vP.z*.85);', 5);
    puddles(); hats(); bow();
  }

  /* ---------- 웅덩이: 하늘이 비치고, 빗방울과 발걸음에 물결이 인다. 비가 그치면 천천히 마른다 ---------- */
  function puddles() {
    P = []; const R = seeded(1207); for (let i = 0; i < 4000 && P.length < 8; i++) { const a = R() * TAU, r = 3.4 + R() * 12, x = sin(a) * r, z = 4.5 + cos(a) * r; if (c.road(x, z) < .55 && c.open(x, z) && c.yardFree(x, z) && P.every(q => hypot(q.x - x, q.z - z) > 3.6)) P.push({ x, z, r: .95 + R() * .38, i: P.length }); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(P.flatMap(q => [q.x, q.z, q.r, q.i * 2.7 + .4])), 4)); const H = new THREE.InstancedBufferAttribute(new Float32Array(max(1, P.length)).fill(-99), 1); H.setUsage(THREE.DynamicDrawUsage); g.setAttribute('hit', H); g.instanceCount = P.length;
    M.pud = c.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uT: look.time, uW: { value: 0 }, uR: { value: 0 }, uLo: { value: sky.lo }, uHi: { value: sky.hi }, uD: G.gDay }, vertexShader: 'attribute vec4 at;attribute float hit;varying vec3 vW;varying vec4 vA;void main(){vec3 p=vec3(at.x+position.x*at.z*1.35,.03,at.y+position.z*at.z*1.35);vW=p;vA=vec4(position.xz*1.35,at.w,hit);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: `uniform float uT,uW,uR;uniform vec3 uLo,uHi,uD;varying vec3 vW;varying vec4 vA;
      vec2 ring(vec2 p,vec2 c,float f,float w){vec2 d=p-c;float l=length(d),x=(l-f)/w;return d/(l+.001)*x*exp(-x*x);}
      void main(){vec2 p=vA.xy;float s=vA.z,a=atan(p.y,p.x),e=1.+.12*sin(a*2.+s)+.08*sin(a*3.+s*2.3)+.05*sin(a*5.+s*1.7),d=length(p)/e/(.45+.55*uW),m=1.-smoothstep(.93,1.,d);if(uW<.02||d>1.16)discard;vec2 n=vec2(sin(vW.x*3.+uT*1.3),cos(vW.z*3.4+uT*1.1))*.016;
      if(uR>.02)for(int i=0;i<4;i++){float q=float(i)*.27+s,k=uT*1.15+q,f=fract(k),z=floor(k)+q*9.;vec2 h=fract(sin(vec2(z*12.9898,z*78.233))*437.5453)-.5;n+=ring(p,h*1.5,f*.55,.075)*(1.-f)*1.05*uR;}
      float t=uT-vA.w;if(t<3.){for(int i=0;i<3;i++){float f=t*1.1-float(i)*.2;if(f>0.)n+=ring(p,vec2(0.),f,.11)*exp(-t*1.5)*1.5;}}
      vec3 v=normalize(cameraPosition-vW),N=normalize(vec3(n.x,1.,n.y)),r=reflect(-v,N);float fr=.34+.66*pow(1.-max(0.,dot(v,N)),2.2),h=smoothstep(-.15,.62,r.y+n.x*.9+n.y*.5);vec3 k=mix(uLo,uHi,h)*.96;k+=uD*(smoothstep(.75,.97,sin(vW.x*1.3+n.x*9.+s)*sin(vW.z*1.7+n.y*9.+1.))*.18+max(0.,n.x+n.y)*.75);float rim=smoothstep(.84,.95,d)*m;gl_FragColor=vec4(mix(k,uD,rim*.28),m*mix(.6,.95,fr)*smoothstep(0.,.2,uW));gl_FragColor=mix(vec4(vec3(.13,.09,.06)*uD,(1.-smoothstep(1.,1.16,d))*.3*uW),gl_FragColor,m);${END}` }))); M.pud.frustumCulled = false; M.pud.renderOrder = 2; M.pud.userData.sky = 1; M.pud.userData.own = 1; M.pud.visible = false;
  }
  function splash(q, big = 1) { const H = M.pud.geometry.attributes.hit; H.setX(q.i, look.time.value); H.needsUpdate = true; if (big) { c.burst(q.x, .12, q.z, 16, 'drop', ['#dff2ff', '#ffffff', '#a9d8ff'], 4.4, .15); c.burst(q.x, .1, q.z, 5, 'puff', ['#eaf6ff'], 1.6, .16); } }

  /* ---------- 친구들의 꽃우산 ---------- */
  const TINT = ['#ff9cc0', '#ffd35c', '#8fd4ff', '#b9a2ff', '#ffb27a', '#8fdcae', '#ff8f8f'];
  function hats() { const n = 24, m = M.hat = new THREE.InstancedMesh(c.G3('wx_brolly', brolly), MAT.food, n); m.frustumCulled = false; m.userData.sky = 1; m.userData.own = 'mesh'; m.count = 0; for (let i = 0; i < n; i++) m.setColorAt(i, C(TINT[i % 7])); m.visible = false; c.add(m); }
  function hatStep() {
    const m = M.hat, on = K.rain > .15; if (m.visible !== on) m.visible = on; if (!on) return; const k = ease(clamp((K.rain - .15) / .5, 0, 1)); let n = 0;
    for (const a of [...c.homeA(), ...c.crew(), ...c.caller()]) { if (n > 23 || a.dry || !a.m.visible || a.x !== undefined && hypot(a.x - hero.x, a.z - hero.z) > 38) continue; const p = a.m.position, r = a.m.rotation.y, s = a.m.scale.x, x = -.07 * s, z = .1, w = sin(T * 1.7 + n * 2.1) * .035; O.position.set(p.x + cos(r) * x + sin(r) * z, p.y + 1.56 * s + sin(T * 2 + n) * .012, p.z - sin(r) * x + cos(r) * z); O.rotation.set(w + .06, r, -.34 + w, 'YXZ'); O.scale.setScalar(max(.001, k * .86)); O.updateMatrix(); m.setMatrixAt(n++, O.matrix); } O.rotation.order = 'XYZ'; m.count = n; m.instanceMatrix.needsUpdate = true;
  }

  /* ---------- 무지개: 마을 안에 두 발을 딛고 서 있다. 일곱 띠마다 진하기가 따로 있다 ---------- */
  const arc = u => { const t = PI * (1 - u); return [cos(t) * arch[0], sin(t) * arch[1], arch[2]]; };
  function bow() {
    const g = new THREE.PlaneGeometry(1, 1, 72, 1).translate(.5, .5, 0); M.bow = c.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, uniforms: { uT: look.time, uA: { value: V.clone().set(...arch) }, uG: { value: 0 }, uN: { value: 1 }, uC: { value: BANDS.map(C) }, uK: { value: BANDS.map(() => 1) } }, vertexShader: 'uniform vec3 uA;varying vec2 vU;void main(){float t=3.14159265*(1.-position.x);vec2 q=vec2(cos(t)*uA.x,sin(t)*uA.y),n=normalize(vec2(cos(t)*uA.y,sin(t)*uA.x));q+=n*position.y*(uA.x*.052+1.45);vU=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(q.x,q.y,uA.z,1.);}', fragmentShader: `uniform float uT,uG,uN,uK[7];uniform vec3 uC[7];varying vec2 vU;void main(){float x=(1.-vU.y)*7.,f=x-.5;int i=int(clamp(floor(f),0.,6.)),j=min(i+1,6);float w=smoothstep(.3,.7,clamp(f-float(i),0.,1.)),k=mix(uK[i],uK[j],w);vec3 q=mix(uC[i],uC[j],w);float e=smoothstep(0.,.07,vU.y)*(1.-smoothstep(.93,1.,vU.y)),g=1.-smoothstep(uG-.05,uG,vU.x),s=pow(max(0.,sin(vU.x*46.-uT*1.4)*sin(vU.x*17.+vU.y*21.+uT*.9)),6.),y=sin(vU.x*3.14159265);q=mix(vec3(.93,.97,1.),mix(q,vec3(1.),.1+.35*s),k);gl_FragColor=vec4(q,e*g*uN*mix(.5+.12*cos(f*6.2832)+.3*s,mix(.62,.74,y),k)*smoothstep(0.,.1,y));${END}` }))); M.bow.frustumCulled = false; M.bow.renderOrder = 4; M.bow.userData.sky = 1; M.bow.userData.own = 1; M.bow.visible = false;
    M.feet = new THREE.InstancedMesh(c.G3('wx_puff', puffGeo), MAT.food, 2); M.feet.frustumCulled = false; M.feet.userData.sky = 1; M.feet.userData.own = 'mesh'; M.feet.visible = false; c.add(M.feet);
  }
  function bowStep(dt) {
    const v = K.bow, on = v > .003; if (M.bow.visible !== on) M.bow.visible = M.feet.visible = on; if (!on) return; const tall = c.cam.aspect < 1; arch = tall ? [8.6, 9.6, -15] : [17, 9.4, -15]; const q = M.bow.material.uniforms; q.uA.value.set(...arch); q.uG.value = kind === 'bow' ? ease(min(1, v * 1.02)) * 1.08 : 1.08; q.uN.value = kind === 'bow' ? 1 : ease(v);
    [0, 1].forEach(i => { const u = i ? 1 : 0, s = (tall ? .8 : 1.15) * ease(clamp(kind === 'bow' ? v * 3 - i * 2 : v, .0001, 1)); O.position.set((u * 2 - 1) * (arch[0] + .8), .1 + sin(T * .9 + i * 2) * .07, arch[2]); O.rotation.set(0, i * PI, 0); O.scale.setScalar(s); O.updateMatrix(); M.feet.setMatrixAt(i, O.matrix); }); M.feet.instanceMatrix.needsUpdate = true;
  }

  /* ---------- 흐르는 시간 ---------- */
  const flow = (o, x, y, z, dt) => { o.set((o.x + x * dt) % 26, (o.y + y * dt) % 15, (o.z + z * dt) % 26); }, DENSE = [.3, .55, .8, 1];
  function step(dt, t) {
    if (!live) return; T = t; const go = (k, up, down) => { K[k] = kind === k ? min(1, K[k] + dt / up) : max(0, K[k] - dt / down); }; go('rain', 3.6, 3); go('snow', 4.5, 4); go('wind', 2.4, 2.6); go('bow', 3.4, 1.6); wet = K.rain > .3 ? min(1, wet + dt / 16) : max(0, wet - dt / 38); gust = max(0, gust - dt * .7);
    G.gN.value.y = wet * .85; life.uGale.value = 1 + K.wind * .85 + K.rain * .2 + gust * .5; const cam = c.cam; cam.getWorldDirection(V); eye.set(cam.position.x + V.x * 13, max(6.6, cam.position.y - 3), cam.position.z + V.z * 13); tint.set('#eef5ff').multiply(G.gDay.value).multiplyScalar(1.04);
    const D = DENSE[clamp(look.q, 0, 3)], show = (k, v) => { const o = M[k], on = v > .01; if (o.visible !== on) o.visible = on; if (on) o.material.uniforms.uK.value = v; }; show('rain', K.rain * D); show('snow', K.snow * D); show('wind', K.wind * (.5 + D * .5)); show('ring', K.rain * D);
    if (K.rain > 0) flow(off.rain, 2.6, -16, .8, dt); if (K.snow > 0) flow(off.snow, .5, -1.7, .25, dt); if (K.wind > 0) { const s = 6.4 + gust * 5; flow(off.wind, .86 * s, -.35, .5 * s, dt); }
    const pud = wet > .02 && P.length > 0; if (M.pud.visible !== pud) M.pud.visible = pud; if (pud) { M.pud.material.uniforms.uW.value = min(1, wet * 1.6); M.pud.material.uniforms.uR.value = K.rain; } hatStep(); bowStep(dt);
    if ((hum -= dt) < 0) { hum = .2; const near = c.quiet() ? .5 : 1; weatherSound(K.rain * near, K.wind * near * (.55 + .45 * sin(t * .7) + gust * .5)); }
  }
  function start() { live = true; wet = 0; dry = sunny0 = -999; for (const k in K) K[k] = 0; build(); }
  /* 마을에 들어올 때는 이미 내리고 있다 */
  function ready(k) { kind = k; for (const q in K) K[q] = q === k ? 1 : 0; wet = k === 'rain' ? 1 : k === 'bow' ? .7 : 0; }
  function stop() { live = false; M = null; P = []; kind = 'clear'; life.uGale.value = 1; weatherSound(0, 0); }
  return { who(f) { c.homeA().forEach(a => f('home', a)); c.crew().forEach(a => f('crew', a)); c.caller().forEach(a => f('call', a)); }, start, stop, step, want, clearUp() { sunny0 = T + 300; }, turn, ready, paint, splash, arc, K, blow(v = 1) { gust = max(gust, v); }, get kind() { return kind; }, get wet() { return wet; }, get puddles() { return P; }, get arch() { return arch; }, get bands() { return M?.bow.material.uniforms.uK.value; }, get winter() { return winter(); } };
}
