// 노을 눈길: 해 질 녘의 눈 덮인 길. 길에 눈이 쌓이고, 바퀴 자국이 찍히고, 녹은 자리에는 풍경이 비치고, 전조등이 길게 뻗는다.
import { THREE, Clay, MAT, mesh, rnd, int, clamp, mix, ease, many } from './kit.js';
const { sin, cos, PI, abs, sign, max, min, pow, hypot, floor, round, sqrt, exp } = Math, TAU = PI * 2, S = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const DUSK = { sky: '#ffb870', high: '#3c4f9e', band: '#e99bb0', haze: '#c79bb4' };
const HW = 4.4, WID = 11;                                 // 길 반너비, 바퀴 자국 그림판이 담는 너비(미터)
const lamp = (n, w) => { let s = 0, a = .5, q = 1; for (let i = 0; i < 3; i++) { const x = n * q, k = floor(x), f = x - k, h = v => { const z = sin((v % w) * 127.1 + i * 31.7) * 43758.5453; return z - floor(z); }, e = f * f * (3 - 2 * f); s += a * mix(h(k), h(k + 1), e); a *= .5; q *= 2; w *= 2; } return s / .875; };

/* ---------- 나무: 진짜 껍질과 바늘잎 그림 ---------- */
function treeArt() {
  const c = document.createElement('canvas'), W = 1024, H = 512, g = c.getContext('2d'); c.width = W; c.height = H; let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  /* 왼쪽 192점: 세로로 갈라진 껍질. 위아래로 이어진다 */
  { const w = 192, D = g.createImageData(w, H), P = Array.from({ length: 4096 }, r), v2 = (x, y, a, b) => { const i = floor(x), j = floor(y), f = x - i, e = y - j, u = f * f * (3 - 2 * f), t = e * e * (3 - 2 * e), q = (m, n) => P[((m % a + a) % a) * 61 + ((n % b + b) % b) * 13 & 4095]; return mix(mix(q(i, j), q(i + 1, j), u), mix(q(i, j + 1), q(i + 1, j + 1), u), t); };
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const u = x / w, v = y / H, b = v2(u * 6, v * 8, 6, 8) * 1.6, f = abs(sin((u * 7 + b * .55) * PI)), k = pow(f, .55), n = v2(u * 48, v * 40, 48, 40), m = v2(u * 14, v * 60, 14, 60), l = .16 + k * .5 + (n - .5) * .2 + (m > .74 ? -.16 : 0), i = (y * w + x) * 4, z = v2(u * 5, v * 5, 5, 5); D.data[i] = 255 * min(1, l * (.92 + z * .16)); D.data[i + 1] = 255 * min(1, l * (.7 + z * .12)); D.data[i + 2] = 255 * min(1, l * (.55 + z * .1)); D.data[i + 3] = 255; }
    g.putImageData(D, 0, 0); }
  /* 오른쪽: 바늘잎이 빽빽한 가지 하나. 왼쪽이 줄기, 오른쪽이 끝 */
  const X0 = 212, L = W - X0 - 14, my = H / 2, twig = (x, y, a, len, n0) => { const n = floor(len / 3.1); g.lineCap = 'round'; for (let pass = 0; pass < 2; pass++) for (let k = 0; k < n; k++) { const t = k / n, px = x + cos(a) * len * t, py = y + sin(a) * len * t, nl = (n0 + r() * 7) * (1 - t * .45); for (const q of [1, -1]) { const b = a + q * (.62 + r() * .5) * (pass ? .8 : 1.1), e = r(), d = pass ? 30 + e * 26 : 14 + e * 18; g.strokeStyle = `rgb(${d * .7 + t * 18 | 0},${d * 1.75 + 30 + t * 22 | 0},${d * .95 + 14 | 0})`; g.lineWidth = 1.5 + r() * 1.1; g.beginPath(); g.moveTo(px, py); g.lineTo(px + cos(b) * nl, py + sin(b) * nl); g.stroke(); } } g.strokeStyle = '#4b3a2c'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * len * .94, y + sin(a) * len * .94); g.stroke(); };
  const side = []; for (let k = 0; k < 15; k++) { const t = .05 + k / 15 * .9; for (const q of [1, -1]) side.push([X0 + L * t, my, q * (1.02 - t * .34 + r() * .12), L * .36 * pow(1 - t, .62) + 26]); } side.sort((a, b) => b[0] - a[0]); for (const [x, y, a, len] of side) twig(x, y, a, len, 15); twig(X0, my, 0, L - 8, 16);
  /* 가지 위에 얹힌 눈: 뭉게뭉게 */
  const dab = (x, y, q) => { g.fillStyle = `rgba(${206 + r() * 14 | 0},${216 + r() * 12 | 0},236,.9)`; g.beginPath(); g.ellipse(x, y + q * .16, q * 1.25, q * .8, r() * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(252,253,255,.97)'; g.beginPath(); g.ellipse(x - q * .1, y - q * .1, q * 1.05, q * .62, r() * 3, 0, 7); g.fill(); };
  for (const [x, y, a, len] of side) for (let k = 0; k < len / 13; k++) if (r() < .72) { const t = .1 + k * 13 / len * .85; dab(x + cos(a) * len * t + (r() - .5) * 5, y + sin(a) * len * t + (r() - .5) * 5, 6 + r() * 9 * (1 - t * .5)); } for (let k = 0; k < 46; k++) if (r() < .8) dab(X0 + 20 + k / 46 * (L - 60), my + (r() - .5) * 8, 7 + r() * 9);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// 전나무 한 그루: 줄기 + 층층이 늘어진 가지
function pineGeo(k, tall = 6.4) {
  let s = 17 + k * 101; const r = () => (s = s * 16807 % 2147483647) / 2147483647, p = [], n = [], u = [], I = [], sides = 7, base = .17 + tall * .012;
  for (let j = 0; j <= 4; j++) for (let i = 0; i <= sides; i++) { const a = i / sides * TAU, t = j / 4, q = base * (1 - t * .86) * (j ? 1 : 1.45); p.push(cos(a) * q + sin(t * 5 + k) * .03, t * tall * .97, sin(a) * q); n.push(cos(a), .1, sin(a)); u.push(.004 + i / sides * .18, t * tall * .42); if (j < 4 && i < sides) { const b = j * (sides + 1) + i; I.push(b, b + sides + 1, b + 1, b + 1, b + sides + 1, b + sides + 2); } }
  const W = 11, card = (a, y, len, wide, dip, roll) => { const b = p.length / 3, c = cos(a), z = sin(a); for (let j = 0; j <= 3; j++) { const t = j / 3, d = t * len, h = y - dip * len * t * t + .06 * len * sin(t * PI); for (const q of [-1, 1]) { const o = q * wide * .5, lo = q * roll * wide * .5; p.push(c * d - z * o, h + lo - abs(q) * .05 * len * t, z * d + c * o); const e = .62; n.push(c * e - z * q * .3, .74, z * e + c * q * .3); u.push(.207 + t * .782, .5 + q * .49); } if (j < 3) { const i = b + j * 2; I.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); } } };
  for (let w = 0; w < W; w++) { const t = w / (W - 1), y = mix(tall * .2, tall * .93, pow(t, .9)), len = mix(tall * .34, .34, pow(t, .82)) * (.92 + r() * .16), m = w > W - 3 ? 4 : w < 5 ? 7 : 6, a0 = r() * TAU; for (let i = 0; i < m; i++) { const a = a0 + (i + r() * .3) / m * TAU, L = len * (.88 + r() * .24); card(a, y + r() * .12, L, L * .66, mix(.42, .1, t) + r() * .08, 0); if (i % 2) card(a + .25, y - .07, L * .8, L * .46, mix(.5, .16, t), r() < .5 ? .85 : -.85); } }
  for (const a of [0, 1.05, 2.1]) { const b = p.length / 3, h0 = tall * .86, h1 = tall * 1.06; for (const [q, h, uu] of [[-.2, h0, .3], [.2, h0, .3], [0, h1, .985]]) { p.push(cos(a) * q, h, sin(a) * q); n.push(0, 1, 0); u.push(uu, .5 + q * 1.6); } I.push(b, b + 1, b + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(I); return g;
}

/* ---------- 등불 자리 (길과 눈 더미에 비치는 빛) ---------- */
const LAMPS = `uniform vec4 uCar[6];uniform float uCarK[6];
vec3 headlight(vec3 P,vec3 n){float s=0.;for(int i=0;i<6;i++){if(uCarK[i]<=0.)continue;vec2 d=P.xz-uCar[i].xy;float t=dot(d,uCar[i].zw);if(t<.2||t>34.)continue;float r=abs(dot(d,vec2(-uCar[i].w,uCar[i].z))),w=.3+t*.115,q=(r-.4)/w;float f=exp(-q*q*1.6)*smoothstep(.2,2.4,t)*(1.-smoothstep(16.,34.,t))/(1.+t*.055+t*t*.0035);vec3 l=normalize(vec3(-uCar[i].z*t,.75,-uCar[i].w*t));s+=f*uCarK[i]*(.3+2.2*max(0.,dot(n,l)));}return s*vec3(1.,.83,.55);}
`;
export function dusk(c, R) {
  const { N, LEN, at, dir, near, TX, TZ, wetAt, sun } = R, q = c.gfx.q, G = c.gfx.G, own = [], g = c.g, fine = q > 1, keep = o => (own.push(o), o), time = c.gfx.time, sky = c.gfx.sky;
  /* 색과 빛 */
  c.haze(46, 142); c.film('dusk', '', 1.1); c.scene.fog.color.set(DUSK.haze);
  /* ---- 바퀴 자국 그림판: 길을 곧게 편 긴 띠에 바퀴가 지나간 자리를 찍는다 ---- */
  const rt = keep(new THREE.WebGLRenderTarget(fine ? 4096 : 2048, fine ? 256 : 128, { depthBuffer: false })); rt.texture.wrapS = THREE.RepeatWrapping; rt.texture.generateMipmaps = false; rt.texture.anisotropy = 4;
  const Q = 6 * 4 * 2, sp = new Float32Array(Q * 4 * 4), sg = keep(new THREE.BufferGeometry()), si = []; for (let i = 0; i < Q; i++) si.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); const sb = new THREE.BufferAttribute(sp, 4); sb.usage = THREE.DynamicDrawUsage; sg.setAttribute('position', sb); sg.setIndex(si);
  const over = { transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }, stampM = keep(new THREE.ShaderMaterial({ ...over, vertexShader: 'attribute vec4 position4;varying vec2 vL;void main(){vL=position.zw;gl_Position=vec4(position.x*2.-1.,position.y*2.-1.,0.,1.);}'.replace('attribute vec4 position4;', '').replace('position.zw', 'vec2(position.z,uv.x)').replace('void main', 'void main'), fragmentShader: 'varying vec2 vL;void main(){float e=abs(vL.x),a=smoothstep(1.,.8,e),b=smoothstep(1.62,1.25,e)*(1.-a);gl_FragColor=vec4(a,vL.x*.5+.5,b,max(a,b*.75)*vL.y);}' }));
  const uvb = new THREE.BufferAttribute(new Float32Array(Q * 4 * 2), 2); uvb.usage = THREE.DynamicDrawUsage; const p3 = new THREE.BufferAttribute(new Float32Array(Q * 4 * 3), 3); p3.usage = THREE.DynamicDrawUsage; sg.setAttribute('position', p3); sg.setAttribute('uv', uvb);
  const stampS = new THREE.Scene(), stampC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), stamp = new THREE.Mesh(sg, stampM); stamp.frustumCulled = false; stampS.add(stamp);
  const washM = keep(new THREE.ShaderMaterial({ ...over, uniforms: { k: { value: 1 } }, vertexShader: 'void main(){gl_Position=vec4(position.xy*2.,0.,1.);}', fragmentShader: 'uniform float k;void main(){gl_FragColor=vec4(0.,.5,0.,k);}' })), washS = new THREE.Scene(), washG = keep(new THREE.PlaneGeometry(1, 1)), wash = new THREE.Mesh(washG, washM); wash.frustumCulled = false; washS.add(wash); c.paint(washS, stampC, rt);
  const last = Array.from({ length: 6 }, () => [null, null, null, null]), WH = [[.66, .78], [-.66, .78], [.66, -.74], [-.66, -.74]]; let nq = 0, washT = 0, shine = 1;
  const quad = (s0, o0, s1, o1, k) => { if (nq >= Q) return; const i = nq++, w = .2; [[s0, o0, -1], [s0, o0, 1], [s1, o1, -1], [s1, o1, 1]].forEach(([s, o, e], j) => { const v = i * 4 + j; p3.setXYZ(v, s / LEN, (o + e * w) / WID + .5, e * 1.7); uvb.setXY(v, k, 0); }); };

  /* ---- 길과 눈 더미의 겉면 ---- */
  const U = { tTrk: { value: rt.texture }, uFall: { value: .1 }, uCar: { value: Array.from({ length: 6 }, () => new THREE.Vector4(1e4, 0, 0, 1)) }, uCarK: { value: new Array(6).fill(0) }, uNow: time };
  /* 눈 더미는 비친 그림을 그릴 때도 나오므로 그 그림을 쓰지 않는 재질을 따로 둔다 */
  const skin = wetness => { const snowMat = keep(new THREE.MeshLambertMaterial({ color: '#ffffff' })); snowMat.defines = { G_BLADE: '' };
  snowMat.onBeforeCompile = s => {
    if (!s.fragmentShader.includes('gGloss')) return; Object.assign(s.uniforms, U, wetness ? c.gfx.mirror.U : { uMir: { value: new THREE.Matrix4() } });
    s.vertexShader = 'uniform mat4 uMir;attribute vec4 road;attribute vec3 way;varying vec4 vMir,vR;varying vec3 vTn,vW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq=modelMatrix*vec4(position,1.);vW=wq.xyz;vMir=uMir*wq;vR=road;vTn=way;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform sampler2D tTrk,tMir;uniform float uMk,uFall,uNow;varying vec4 vMir,vR;varying vec3 vTn,vW;${LAMPS}
    float gCv,gPr,gPud;
    float nH(vec2 p,float k){return texture(gGrain,vec3(p,k)).a;}
    /* 눈이 쌓인 높이(미터). 노이즈로 군데군데 두껍고, 녹은 길과 바퀴가 자주 지나는 자리는 얇다 */
    float field(vec2 r,vec2 w){float a=abs(r.y)/${HW.toFixed(1)},n=nH(w*.021,5.)*.5+nH(w*.067+.37,5.)*.32+nH(w*.23,6.)*.18,rut=exp(-pow((abs(r.y)-1.75)/.8,2.)),t=(n-.5)*2.1+uFall+smoothstep(.74,1.04,a)*1.7-vR.z*(.55+.6*rut);
      gCv=smoothstep(-.12,.17,t);vec4 k=texture(tTrk,vec2(r.x*${(1 / LEN).toFixed(8)},r.y*${(1 / WID).toFixed(6)}+.5));gPr=smoothstep(.12,.7,k.r)*step(a,1.13);float ph=r.x*5.2+abs(k.g*2.-1.)*1.5,td=smoothstep(.25,.75,abs(fract(ph)-.5)*2.)*(1.-smoothstep(.2,.5,fwidth(ph)));
      return gCv*(.075+.05*n+.02*smoothstep(0.,1.2,t))-gPr*gCv*(.05+.03*td)+k.b*gCv*.035;}
    void main() {`).replace('#include <lights_lambert_fragment>', `
    float dist=length(vViewPosition),far=smoothstep(10.,40.,dist);vec2 T2=vTn.xy,B2=vec2(-vTn.y,vTn.x);float e=mix(.045,.16,far);
    float hs=field(vR.xy+vec2(e,0.),vW.xz+T2*e),ho=field(vR.xy+vec2(0.,e),vW.xz+B2*e),h0=field(vR.xy,vW.xz);
    vec3 gb;vec4 gg=gTap(vW*.8,vec3(0.,1.,0.),6.,gb);float an=nH(vW.xz*1.7,2.);
    gPud=(1.-gCv)*smoothstep(.36,.6,nH(vW.xz*.052+.11,0.)*.6+vR.z*.42);
    vec3 up=vec3(T2.x,0.,T2.y)*(hs-h0)/e+vec3(B2.x,0.,B2.y)*(ho-h0)/e;normal=normalize(normal-mat3(viewMatrix)*up*1.15+mat3(viewMatrix)*(gb*(.5*gCv)+vec3(dFdx(an),0.,0.)*0.));
    vec3 road_=vec3(.05,.052,.066)*(.6+.8*an);float ln=smoothstep(.13,.1,abs(vR.y))*step(fract(vR.x*.125),.5)+smoothstep(.08,.05,abs(abs(vR.y)-${(HW - .3).toFixed(1)}));road_=mix(road_,vec3(.62,.6,.55),ln*.75*smoothstep(.2,.45,an));road_*=1.-.45*gPud;
    vec3 sn=mix(vec3(.84,.89,.98),vec3(.42,.5,.7),gPr*.72);sn*=.94+.12*(gg.a-.5)*2.;sn=mix(vec3(.4,.43,.52),sn,smoothstep(.12,.7,gCv));
    diffuseColor.rgb=mix(road_,sn,smoothstep(.06,.5,gCv));gThin=0.;gRo=mix(mix(.46,.1,gPud),.72,gCv);gSp=mix(.05,.04,gCv);gWax=1.5*gCv;gInk=vec3(.07,.045,.13);gCav=1.-.35*gPr*gCv;
    if(gCv>.6){vec2 f=floor(vW.xz*24.);float hh=fract(sin(dot(f,vec2(12.99,78.23)))*43758.5),ee=fract(hh*17.+dot(normalize(vViewPosition),vec3(3.1,5.7,1.9))*2.3);gGloss+=vec3(1.,.86,.8)*step(.94,hh)*smoothstep(.9,1.,ee)*.8*(1.-smoothstep(9.,24.,dist));}
    #include <lights_lambert_fragment>`).replace('#include <opaque_fragment>', `{
    vec3 v=normalize(vViewPosition),nW=inverseTransformDirection(normal,viewMatrix);float nv=saturate(dot(normal,v)),F=.06+.94*pow(1.-nv,2.),wet=(1.-smoothstep(.05,.5,gCv))*mix(.34,1.,gPud);
    vec3 r=inverseTransformDirection(reflect(-v,normal),viewMatrix),m=textureLod(gSky,vec2(atan(r.z,r.x)*.1591549+.5,acos(clamp(r.y,-1.,1.))*.3183099),1.4).rgb;
    ${wetness ? '' : '#if 0'}
    if(uMk>0.){vec2 u=vMir.xy/vMir.w+(nW.xz*vec2(1.,1.))*vec2(.03,.05)*(1.-far*.6);float b=mix(.022,.006,gPud);vec3 k=texture2D(tMir,u).rgb*.3;k+=texture2D(tMir,u+vec2(.0015,b)).rgb*.2+texture2D(tMir,u-vec2(.0015,b)).rgb*.2+texture2D(tMir,u+vec2(-.001,b*2.1)).rgb*.15+texture2D(tMir,u-vec2(-.001,b*2.1)).rgb*.15;m=mix(m,k*k,uMk*.92);}
    ${wetness ? '' : '#endif'}
    outgoingLight=mix(outgoingLight,m,min(.86,F*1.25)*wet);
    /* 눈 속으로 스며든 빛: 해를 마주 볼 때 얇은 눈마루가 살굿빛으로 비친다 */
    #if NUM_DIR_LIGHTS>0
    vec3 sl=directionalLights[0].direction;float bk=pow(saturate(.5-.5*dot(v,sl)),2.),ed=pow(1.-nv,2.);outgoingLight+=directionalLights[0].color*vec3(1.,.36,.22)*gCv*(.006+vTn.z*.24+ed*.035)*(.2+bk)*(.6+.8*gg.a);
    #endif
    outgoingLight+=diffuseColor.rgb*(headlight(vW,nW)*.5*(1.-.35*wet)+vec3(1.,.56,.24)*vR.w*(.35+.75*max(0.,nW.y)));}
    #include <opaque_fragment>`);
  }; snowMat.customProgramCacheKey = () => 'dusk' + wetness; return snowMat; }, roadM = skin(true), bankM = skin(false); if (c.gfx.bad) roadM.color.set('#b7bccf');
  const strip = (cols, wetK, height) => { const P = [], A = [], W = [], Nn = [], I = [], M = cols.length; for (let i = 0; i <= N; i++) { const j = i % N; cols.forEach((o, k) => { const y = height ? height(j, o, k) : 0, p = at(j, o); P.push(p[0], y + .05, p[2]); A.push(i * LEN / N, o, wetK ? wetAt(j) : 0, light(p[0], p[2])); W.push(TX[j], TZ[j], height ? S(.1, .62, y) : 0); }); if (i < N) for (let k = 0; k < M - 1; k++) { const a = i * M + k, b = a + M; I.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('road', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('way', new THREE.Float32BufferAttribute(W, 3)); g.setIndex(I); g.computeVertexNormals(); const n = g.attributes.normal; for (let k = 0; k < M; k++) { const a = k, b = N * M + k; for (const z of ['X', 'Y', 'Z']) { const v = (n['get' + z](a) + n['get' + z](b)) / 2; n['set' + z](a, v); n['set' + z](b, v); } } const m = new THREE.Mesh(g, wetK ? roadM : bankM); m.receiveShadow = true; c.g.add(m); return m; };
  /* 가로등: 스물몇 걸음마다 번갈아 선다 */
  const posts = []; for (let i = 14; i < N - 8; i += 24) { const o = (round(i / 24) % 2 ? 1 : -1) * (HW + 1.5), p = at(i, o); if (near(p[0], p[2]) > HW + 1.1) posts.push({ x: p[0], z: p[2], a: dir(i) + (o > 0 ? 0 : PI), hx: at(i, o * .72)[0], hz: at(i, o * .72)[2] }); }
  const light = (x, z) => { let s = 0; for (const p of posts) { const d = (p.hx - x) ** 2 + (p.hz - z) ** 2; if (d < 90) s += 1.25 / (1 + d * .16) * S(90, 30, d); } return s; };
  const road = strip([-HW - .7, -HW, -2.2, 0, 2.2, HW, HW + .7], true), bank = o => (j, off, k) => { const e = abs(off) - HW, w = lamp(j * .16 + (o > 0 ? 40 : 0), 1e6), p = at(j, off), d = near(p[0], p[2]), h = e < .9 ? .62 * S(0, .9, e) : .62 * (1 - S(.9, 5.6, e)) - .06 * S(4.6, 6.6, e); return min(1, S(HW + .02, HW + .55, d)) * h * (.55 + .95 * w) + (lamp(p[0] * .9 + 500, 1e6) + lamp(p[2] * .9 + 900, 1e6) - 1) * .1 * S(.2, .8, e) * S(6.4, 4, e) - (e < .08 ? .015 : 0); };
  const E = [.04, .22, .42, .66, .95, 1.35, 1.9, 2.7, 3.7, 5, 6.6], bankL = strip(E.map(e => -HW - e).reverse(), false, bank(-1)), bankR = strip(E.map(e => HW + e), false, bank(1)); for (const b of [bankL, bankR]) b.castShadow = false;
  /* 젖은 길에 비친 풍경 */
  c.gfx.pool = { o: road, r: 90, y: .05, k: 1, every: 2, far: 170, hide: [] };

  /* ---- 나무, 산, 오두막, 가로등 ---- */
  const art = keep(treeArt()), pm = keep(new THREE.MeshLambertMaterial({ map: art, alphaTest: .42, side: THREE.DoubleSide })); pm.alphaToCoverage = fine; pm.defines = { G_BLADE: '' };
  const kinds = [0, 1, 2].map(k => keep(pineGeo(k, 5.6 + k * .9))), spot = [], free = (x, z, r) => near(x, z) > HW + 1.9 + r && spot.every(p => hypot(p.x - x, p.z - z) > r + p.r) && posts.every(p => hypot(p.x - x, p.z - z) > r + .8);
  const huts = []; for (let k = 0, t = 0; k < 900 && huts.length < 4; k++) { const i = int(N), o = (k % 2 ? 1 : -1) * rnd(HW + 5.4, HW + 7.5), p = at(i, o); if (near(p[0], p[2]) > HW + 4.9 && huts.every(h => hypot(h.x - p[0], h.z - p[2]) > 34)) { huts.push({ x: p[0], z: p[2], a: dir(i) + (o > 0 ? -PI / 2 : PI / 2), i, o }); spot.push({ x: p[0], z: p[2], r: 3.6 }); t++; } }
  const L = [[], [], []]; for (let k = 0; k < 2600 && spot.length < 128; k++) { const rim = k % 3, i = int(N), p = rim ? at(i, (k % 2 ? 1 : -1) * (HW + rnd(2.6, rim > 1 ? 7 : 16))) : (() => { const a = rnd(TAU), d = rnd(44, 74); return [cos(a) * d, 0, sin(a) * d]; })(), r = rnd(1.1, 1.7); if (hypot(p[0], p[2]) > 78 || !free(p[0], p[2], r)) continue; spot.push({ x: p[0], z: p[2], r }); L[k % 3].push({ x: p[0], z: p[2], a: rnd(TAU), s: rnd(.78, 1.35), y: -.05 }); }
  L.forEach((l, k) => { const cells = {}; for (const p of l) (cells[floor(p.x / 34) + ',' + floor(p.z / 34)] ??= []).push(p); for (const z of Object.values(cells)) { const m = many(c, kinds[k], pm, z, true); m.receiveShadow = true; m.userData.keep = 1; } });
  /* 먼 산: 노을을 받아 봉우리가 분홍으로 빛난다 */
  { const P = [], C = [], I = [], M = 150, lo = new THREE.Color(DUSK.haze), sh = new THREE.Color('#6a5f92'), hot = new THREE.Color('#ffc2a6'), cool = new THREE.Color('#a996c6'), q = new THREE.Color(), rows = 6; for (let i = 0; i <= M; i++) { const a = i / M * TAU, u = i % M, h = 5 + 19 * pow(lamp(u * .16, 24), 1.5) + 5 * lamp(u * .62 + 9, 93), face = .5 + .5 * cos(a - Math.atan2(sun[2], sun[0]) + PI); for (let j = 0; j <= rows; j++) { const t = j / rows, d = 128 - t * 5 + (lamp(u * 1.3 + j * 17, 195) - .5) * 4; P.push(cos(a) * d, -2 + h * t, sin(a) * d); const lit = lamp(u * 1.9 + j * 7.3, 285); q.copy(lo).lerp(sh, S(0, .45, t)).lerp(q.clone().copy(cool).lerp(hot, face * (.35 + .65 * lit)), S(.42, .8, t + (lit - .5) * .35)); C.push(q.r, q.g, q.b); if (i < M && j < rows) { const k = i * (rows + 1) + j; I.push(k, k + 1, k + rows + 1, k + 1, k + rows + 2, k + rows + 1); } } }
    const g0 = keep(new THREE.BufferGeometry()); g0.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g0.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g0.setIndex(I); const m = new THREE.Mesh(g0, keep(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }))); m.frustumCulled = false; m.renderOrder = -7; g.add(m); }
  /* 들판이 끝나는 곳에서 산 밑까지 */
  { const m = new THREE.Mesh(keep(new THREE.RingGeometry(70, 134, 72, 2).rotateX(-PI / 2)), keep(new THREE.MeshLambertMaterial({ color: '#e2e8f6' }))); m.position.y = -.12; g.add(m); }
  const warm = keep(new THREE.MeshBasicMaterial({ color: '#ffdca4', fog: false }));
  { const b = new Clay(), w = new Clay(); for (let k = 0; k < 6; k++) { const col = k % 2 ? '#7a4f38' : '#6b4431', y = .3 + k * .42; for (const z of [1.5, -1.5]) b.add('cyl', col, [0, y, z], [.23, 4.6, .23], [0, 0, PI / 2]); b.pair('cyl', '#73492f', [2.05, y + .2, 0], [.23, 3.5, .23], [PI / 2, 0, 0]); }
    /* 박공지붕: 처마가 벽보다 넉넉히 나오고 눈이 두툼하게 얹혔다 */
    for (let k = 0; k < 4; k++) b.pair('cyl', '#6b4431', [2.05, 2.85 + k * .36, 0], [.2, 2.9 - k * .78, .2], [PI / 2, 0, 0]); for (const s of [1, -1]) b.add('box', '#5a3a2a', [0, 3.42, s * 1.05], [5.1, .12, 2.75], [s * .74, 0, 0]).add('box', '#f4f7ff', [0, 3.6, s * 1.03], [5.2, .26, 2.8], [s * .74, 0, 0]); b.add('cyl', '#f4f7ff', [0, 4.42, 0], [.26, 5.2, .26], [0, 0, PI / 2]).add('box', '#8b8791', [1.25, 4.35, -.75], [.62, 1.9, .62]).add('box', '#f4f7ff', [1.25, 5.36, -.75], [.8, .18, .8]);
    b.add('box', '#4c2f22', [0, .98, 1.76], [.96, 1.8, .1]).add('box', '#8a5a3c', [0, .95, 1.82], [.78, 1.6, .06]).add('mini', '#ffd24a', [.26, .95, 1.88], .06); for (const x of [-1.35, 1.35]) { b.add('box', '#4c2f22', [x, 1.45, 1.74], [1.02, 1, .1]).add('box', '#f4f7ff', [x, .96, 1.84], [1.1, .12, .26]); for (const p of [-.22, .22]) for (const y of [-.2, .2]) w.add('box', '#ffffff', [x + p, 1.45 + y, 1.8], [.38, .34, .04]); }
    const at0 = huts.map(h => ({ ...h, s: 1 })); many(c, keep(b.build()), MAT.soft, at0); many(c, keep(w.build()), warm, at0, false); }
  const poleG = keep(new Clay().add('cyl', '#2f3040', [0, .22, 0], [.13, .5, .13]).add('cyl', '#2f3040', [0, 1.75, 0], [.055, 3.4, .055]).limb('#2f3040', [[0, 3.3, 0, .045], [.12, 3.72, 0, .042], [.55, 3.86, 0, .038], [.98, 3.66, 0, .034]], 12, 6).add('cone', '#2f3040', [.98, 3.56, 0], [.27, .22, .27]).add('ball', '#f7f9ff', [.96, 3.66, 0], [.23, .09, .23]).build()), bulbG = keep(new THREE.SphereGeometry(.15, 12, 9).translate(.98, 3.4, 0));
  const pl = posts.map(p => ({ x: p.x, z: p.z, a: p.a, s: 1 })); many(c, poleG, MAT.soft, pl); many(c, bulbG, warm, pl, false);

  /* ---- 빛 무리: 가로등, 전조등, 뒷등 ---- */
  const HN = posts.length + 6 * 4, hp = new THREE.BufferAttribute(new Float32Array(HN * 3), 3), hc = new THREE.BufferAttribute(new Float32Array(HN * 4), 4), hg = keep(new THREE.BufferGeometry()); hp.usage = hc.usage = THREE.DynamicDrawUsage; hg.setAttribute('position', hp); hg.setAttribute('tone', hc);
  posts.forEach((p, i) => { hp.setXYZ(24 + i, p.x + cos(p.a) * .98, 3.4, p.z - sin(p.a) * .98); hc.setXYZW(24 + i, 1, .62, .26, 2.6); });
  const px = { value: 1 }, add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }, halo = new THREE.Points(hg, keep(new THREE.ShaderMaterial({ ...add, uniforms: { uPx: px }, vertexShader: 'attribute vec4 tone;uniform float uPx;varying vec3 vC;void main(){vec4 v=viewMatrix*vec4(position,1.);v.z+=.5;gl_Position=projectionMatrix*v;float d=-v.z;gl_PointSize=min(260.,abs(tone.w)*uPx/d);vC=tone.rgb*smoothstep(95.,30.,d)*(tone.w>0.?1.:0.);}', fragmentShader: 'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.4)*.55+pow(max(0.,1.-d),9.)*.8;gl_FragColor=vec4(vC*a,1.);\n#include <colorspace_fragment>\n}' }))); halo.frustumCulled = false; halo.renderOrder = 6; g.add(halo);
  /* 전조등 빛줄기: 눈발 사이로 길게 뻗는다 */
  const beamG = keep(new THREE.CylinderGeometry(1, .055, 1, 20, 8, true).translate(0, .5, 0).rotateX(PI / 2)), beam = new THREE.InstancedMesh(beamG, keep(new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, uniforms: { uT: time, uG: G.gGrain, uK: { value: 1 } }, vertexShader: 'varying vec3 vN,vV,vP,vX;varying float vZ;void main(){vZ=position.z;mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vP=w.xyz;vec4 v=viewMatrix*w;vV=-v.xyz;vN=mat3(viewMatrix)*mat3(m)*normalize(vec3(position.x,position.y,0.));vX=mat3(viewMatrix)*mat3(m)*vec3(0.,0.,1.);gl_Position=projectionMatrix*v;}', fragmentShader: 'precision highp sampler2DArray;uniform sampler2DArray uG;uniform float uT,uK;varying vec3 vN,vV,vP,vX;varying float vZ;void main(){vec3 V=normalize(vV);float f=min(1.,abs(dot(normalize(vN),V))/max(.06,length(cross(V,normalize(vX)))));float n=texture(uG,vec3(vP.xz*.11+vec2(uT*.05,vP.y*.2),0.)).a*.7+texture(uG,vec3(vP.xy*.23-uT*.07,5.)).a*.3;float a=pow(f,1.5)*pow(1.-vZ,1.35)*smoothstep(0.,.1,vZ)*mix(1.,.22,max(0.,dot(normalize(vX),V)))*(.3+1.4*n)*uK*smoothstep(1.,5.,length(vV));gl_FragColor=vec4(vec3(1.,.77,.46)*a*.125,1.);\n#include <colorspace_fragment>\n}' })), 12); beam.frustumCulled = false; beam.renderOrder = 5; beam.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(beam);
  /* 바퀴 뒤로 튀는 눈 */
  const SN = fine ? 620 : 300, X = new Float32Array(SN * 3), VX = new Float32Array(SN * 3), A = new Float32Array(SN * 4), sx = new THREE.BufferAttribute(X, 3), sa = new THREE.BufferAttribute(A, 4), pg = keep(new THREE.BufferGeometry()); sx.usage = sa.usage = THREE.DynamicDrawUsage; pg.setAttribute('position', sx); pg.setAttribute('look', sa); let head = 0;      // look = 나이, 수명, 크기, 짙기
  const spray = new THREE.Points(pg, keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPx: px, uSun: { value: new THREE.Vector3(...sun).normalize() }, uC: { value: c.gfx.sky.sun } }, vertexShader: 'attribute vec4 look;uniform float uPx;varying float vA,vS;varying vec3 vU;uniform vec3 uSun;void main(){float t=look.x/max(look.y,.001);vec4 v=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=t<1.?min(220.,look.z*(.55+1.5*sqrt(t))*uPx/-v.z):0.;vA=look.w*(1.-t)*smoothstep(0.,.06,t)*smoothstep(1.2,3.5,-v.z);vS=look.z;vU=mat3(viewMatrix)*uSun;}', fragmentShader: 'varying float vA,vS;varying vec3 vU;uniform vec3 uC;void main(){vec2 p=(gl_PointCoord-.5)*vec2(2.,-2.);float d=dot(p,p);if(d>1.)discard;vec3 n=vec3(p,sqrt(1.-d));float l=saturate(dot(n,vU)*.6+.4),e=vS>.2?pow(1.-d,1.4):smoothstep(1.,.3,d);vec3 c=mix(vec3(.5,.54,.78),vec3(1.,.93,.9),l)+uC*pow(1.-n.z,1.5)*.35*saturate(-vU.z+.3);gl_FragColor=vec4(c,vA*e);\n#include <colorspace_fragment>\n}'.replace('varying float vA,vS;varying vec3 vU;uniform vec3 uC;', '#define saturate(a) clamp(a,0.,1.)\nvarying float vA,vS;varying vec3 vU;uniform vec3 uC;') }))); spray.frustumCulled = false; spray.renderOrder = 4; g.add(spray);
  const fling = (x, y, z, vx, vy, vz, life, size, k) => { const i = head; head = (head + 1) % SN; X[i * 3] = x; X[i * 3 + 1] = y; X[i * 3 + 2] = z; VX[i * 3] = vx; VX[i * 3 + 1] = vy; VX[i * 3 + 2] = vz; A[i * 4] = 0; A[i * 4 + 1] = life; A[i * 4 + 2] = size; A[i * 4 + 3] = k; };
  /* 내리는 눈 */
  const FN = fine ? 900 : 420, fs = new Float32Array(FN * 4); for (let i = 0; i < fs.length; i++) fs[i] = Math.random(); const fg = keep(new THREE.BufferGeometry()); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FN * 3), 3)); fg.setAttribute('seed', new THREE.BufferAttribute(fs, 4));
  const fu = { uT: time, uAt: { value: new THREE.Vector3() }, uPx: px }, flakes = new THREE.Points(fg, keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: fu, vertexShader: 'attribute vec4 seed;uniform float uT,uPx;uniform vec3 uAt;varying float vA;void main(){vec3 B=vec3(34.,13.,34.),p=seed.xyz*B+vec3(uT*1.1+sin(uT*.9+seed.w*40.)*.5,-uT*(1.1+seed.w*1.1),uT*.5+cos(uT*.7+seed.x*50.)*.5);p=mod(p-uAt+B*.5,B)-B*.5+uAt;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((.05+seed.w*.06)*uPx/-v.z,1.5,16.);vec3 e=abs(p-uAt)/B;vA=(.55+.45*seed.z)*smoothstep(.5,.4,max(e.x,e.z))*smoothstep(.9,2.6,-v.z);}', fragmentShader: 'varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.95,.94,vA*smoothstep(1.,.35,d));\n#include <colorspace_fragment>\n}' }))); flakes.frustumCulled = false; flakes.renderOrder = 7; g.add(flakes);
  c.gfx.pool.hide = [halo, spray, flakes].slice(1);

  const O = new THREE.Object3D(), F = new THREE.Vector3();
  return {
    /* 그늘에서도 눈에 띄는 선물 상자와 화살표 */
    shiny: keep(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffb7a0', emissiveIntensity: .22 })),
    /* 눈이 쌓인 두께(0~1): 바퀴가 튀기는 눈의 양과 미끄러짐에 쓴다 */
    deep: s => clamp(.35 + U.uFall.value - wetAt(((round(s) % N) + N) % N) * .8, 0, 1),
    step(dt, T, cars, t, me) {
      px.value = c.dots() / (2 * Math.tan(c.cam.fov * PI / 360)); fu.uAt.value.set(me.x, 5.4, me.z); U.uFall.value = .02 + .34 * S(0, 1, t); nq = 0;
      /* 젖은 길이 가까이 있을 때만 비친 풍경을 그린다 */
      let near0 = 0; for (let d = -4; d < 64; d += 4) if (wetAt((((me.s + d) % N) + N) % N) > .1) near0 = 1; shine = clamp(shine + (near0 ? dt : -dt) * 1.6, 0, 1); c.gfx.pool.o = shine > 0 ? road : null; c.gfx.pool.k = shine;
      cars.forEach((q, i) => {
        const cy = cos(q.yaw), sy = sin(q.yaw), down = q.y <= .05 && q.trap <= 0, a = q.ang, fx = sin(a), fz = cos(a), z = q.size;
        U.uCar.value[i].set(q.x + fx * 1.1 * z, q.z + fz * 1.1 * z, fx, fz); U.uCarK.value[i] = q.trap > 0 ? 0 : i ? .4 : 1.15;
        WH.forEach(([x, w], j) => { const s = q.s + (w * cy + x * sy) * z, o = q.o + (w * sy - x * cy) * z, p = last[i][j]; if (!down || q.spin > 0) { last[i][j] = null; return; } if (!p) { last[i][j] = [s, o]; return; } if (s - p[0] < .05) return; if (s - p[0] < 6 && (j > 1 || abs(q.yaw) > .12)) { const m = floor(p[0] / LEN) * LEN; quad(p[0] - m, p[1], s - m, o, 1); if (s - m > LEN) quad(p[0] - m - LEN, p[1], s - m - LEN, o, 1); if (p[0] - m < 0) quad(p[0] - m + LEN, p[1], s - m + LEN, o, 1); } p[0] = s; p[1] = o; });
        /* 튀는 눈 */
        const far = hypot(q.x - me.x, q.z - me.z); if (down && q.v > 5 && far < 34) { const dp = this.deep(q.s), slip = abs(q.vo) * .06 + (q.dr > 0 ? .6 : 0) + (q.boost > 0 ? .4 : 0), n = (i ? 34 : 120) * (.25 + dp) * (q.v / 20) * (1 + slip) * dt; for (let k = floor(n + Math.random()); k > 0; k--) { const e = Math.random() < .5 ? 1 : -1, bx = q.x - fx * .95 * z + fz * e * .68 * z, bz = q.z - fz * .95 * z - fx * e * .68 * z, big = Math.random() < .62, v = q.v * (big ? .45 : .28), out = e * rnd(.2, 1.5) * (1 + slip); fling(bx, .1 + rnd(.12), bz, fx * v + fz * out + rnd(-.4, .4), rnd(.9, 2.6) * (.6 + dp * .7 + slip * .4), fz * v - fx * out + rnd(-.4, .4), big ? rnd(.55, 1.05) : rnd(.4, .75), big ? rnd(.42, .85) : rnd(.05, .11), big ? .3 + .4 * dp : .95); } }
        /* 등과 빛줄기 */
        [[.4, .665, 1.16, 1], [-.4, .665, 1.16, 1], [.66, .54, -1.27, 0], [-.66, .54, -1.27, 0]].forEach(([x, y, w, f], j) => { F.set(x, y, w).applyMatrix4(q.m.matrixWorld); const k = i * 4 + j, vx = c.cam.position.x - F.x, vz = c.cam.position.z - F.z, face = (vx * fx + vz * fz) / hypot(vx, vz) * (f ? 1 : -1); hp.setXYZ(k, F.x, F.y, F.z); f ? hc.setXYZW(k, .95, .78, .5, 1.0 * max(0, face)) : hc.setXYZW(k, 1, .12, .05, (q.stick > 0 || q.v < 3 ? 1.1 : .55) * (.3 + .7 * max(0, face)));
          if (f) { O.position.copy(F); O.rotation.set(.045, a + (x > 0 ? .02 : -.02), 0, 'YXZ'); const len = (i ? 9 : 19) * (q.trap > 0 || i && q.s < me.s + 1.5 ? .001 : 1); O.scale.set(len * .125, len * .1, len); O.updateMatrix(); beam.setMatrixAt(i * 2 + j, O.matrix); } });
      });
      hp.needsUpdate = hc.needsUpdate = true; beam.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < SN; i++) { if (A[i * 4] >= A[i * 4 + 1]) continue; A[i * 4] += dt; const big = A[i * 4 + 2] > .3, dr = exp(-dt * (big ? 2.6 : .7)); VX[i * 3] *= dr; VX[i * 3 + 2] *= dr; VX[i * 3 + 1] = VX[i * 3 + 1] * (big ? dr : 1) - dt * (big ? .8 : 7.5); X[i * 3] += VX[i * 3] * dt; X[i * 3 + 1] = max(.03, X[i * 3 + 1] + VX[i * 3 + 1] * dt); X[i * 3 + 2] += VX[i * 3 + 2] * dt; }
      sx.needsUpdate = sa.needsUpdate = true;
      if (nq) { sg.setDrawRange(0, nq * 6); p3.needsUpdate = uvb.needsUpdate = true; c.paint(stampS, stampC, rt); } if ((washT += dt) > .9) { washT = 0; washM.uniforms.k.value = .018; c.paint(washS, stampC, rt); }
    },
    dispose() { for (const o of own) o.dispose?.(); c.gfx.pool = null; },
  };
}
