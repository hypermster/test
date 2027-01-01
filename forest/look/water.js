// 물: (1) 비스듬히 볼수록 강해지는 비침(프레넬), (2) 바닥에 일렁이는 빛 그물, (3) 물방울이 떨어진 자리에서 퍼져 나가는 물결 고리.
// 물마다 따로 만들지 않고 여기 한 벌을 같이 쓴다. 세기는 값만 바꾸므로 놀이 중에 셰이더를 새로 만들지 않는다.
import * as THREE from '../vendor/three.module.min.js';
const { sin, floor, sqrt, pow, max, min, PI } = Math, TAU = PI * 2, RINGS = 8, LIFE = '2.6', SPEED = '1.35', DEPTH = '1.6';
// wK = 세기: 비침, 바닥의 빛, 물결 고리, 잔물결(바람). wQ = 섬세함 (1 = 모두, 0 = 느린 휴대폰: 바닥의 자갈과 빛 그물의 얼룩을 짚지 않는다)
// RING = 고리의 장부: 고리마다 자리 x·z, 생긴 때, 크기 q (= 세기의 제곱근)
// 고리는 크기에 맞춰 닮은꼴로 퍼진다: 반지름 = q × (0.12 + 1.35 × 나이 ÷ √q) 미터, 수명 = 2.6 × √q 초. 그래서 빗방울 고리는 작고 금방 사라지고, 풍덩은 크고 오래 간다
// 셰이더에는 장부를 그대로 주지 않는다. 장면마다 tick()이 살아 있는 고리만 앞에서부터 채우고 고리마다 한 번이면 되는 셈을 해서 넘긴다:
// wRing = 자리 x·z, 1 ÷ q, 지금 반지름.  wRamp = 물결의 높이, 떨어진 자리의 거품, 고리가 닿는 테두리의 안쪽·바깥쪽 (거리의 제곱).  wN = 살아 있는 고리의 수
const RING = Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -99, 0)), four = () => Array.from({ length: RINGS }, () => new THREE.Vector4());
const U = { uT: { value: 0 }, wK: { value: new THREE.Vector4(1, 1, 1, 1) }, wQ: { value: 0 }, wRing: { value: four() }, wRamp: { value: four() }, wN: { value: 0 }, wCa: { value: null }, wSky: { value: null } };
const on = [1, 1, 1]; let gl = 1;
const swap = (a, b, c) => { if (!a.includes(b)) throw Error('물을 고칠 자리가 없어요: ' + b); return a.replace(b, () => c); };

/* 빛 그물 그림 한 장: 칸마다 점을 하나씩 찍고, 가장 가까운 두 점까지의 거리가 같은 곳(칸의 가장자리)을 밝은 줄로 삼는다.
   이어 붙여도 티가 나지 않게 칸을 감아서 센다. 붉은·초록·푸른 칸에는 굵기가 조금씩 다른 줄을 담아 줄 가장자리에 무지갯빛이 살짝 돈다.
   알파 칸에는 칸 가운데로 갈수록 밝아지는 둥근 무늬를 담는다 (바닥의 자갈, 빛이 모였다 흩어지는 얼룩) */
function caustic() {
  const N = 6, S = 256, D = new Uint8Array(S * S * 4), P = []; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < N * N * 2; i++) P.push(.1 + .8 * rnd());
  const R = new Uint8Array(1024), G = new Uint8Array(1024), B = new Uint8Array(1024); for (let i = 0; i < 1024; i++) { const e = i / 1023 * .32; R[i] = 255 * pow(max(0, 1 - e / .3), 2.2); G[i] = 255 * pow(max(0, 1 - e / .24), 2.6); B[i] = 255 * pow(max(0, 1 - e / .19), 3); }
  for (let y = 0, o = 0; y < S; y++) for (let x = 0; x < S; x++, o += 4) {
    const gx = (x + .5) / S * N, gy = (y + .5) / S * N, u = gx + .16 * sin(gy / N * TAU * 2 + 1) + .08 * sin(gy / N * TAU * 5), v = gy + .16 * sin(gx / N * TAU * 2 + 2) + .08 * sin(gx / N * TAU * 4 + 1), ix = floor(u), iy = floor(v), fx = u - ix, fy = v - iy; let a = 9, b = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = (((iy + j) % N + N) % N * N + ((ix + i) % N + N) % N) * 2, dx = i + P[k] - fx, dy = j + P[k + 1] - fy, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    const e = sqrt(b) - sqrt(a), q = min(1023, e / .32 * 1023 | 0); D[o] = R[q]; D[o + 1] = G[q]; D[o + 2] = B[q]; D[o + 3] = 255 * min(1, e * 1.6);
  }
  const t = new THREE.DataTexture(D, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t;
}

// 물결의 기울기: 방향과 빠르기가 다른 잔물결 다섯 겹 (멀수록 잔 것부터 눕혀서 자글거리지 않게), 그리고 물방울이 떨어진 자리에서 퍼지는 고리.
// 고리는 살아 있는 것만 셈하고, 점이 그 고리의 테두리(물결이 있는 띠) 안에 있을 때만 셈한다: 띠 밖에서는 높이가 만분의 이도 안 된다.
// 돌림(for) 대신 번호를 박아 하나씩 겹쳐 적는다 (EACH): 고리가 없으면 첫 물음 하나로 끝나고, 값을 번호로 찾아 읽는 느린 길을 타지 않는다
const EACH = Array.from({ length: RINGS }, (_, i) => i).reduceRight((s, i) => `if(wN>${i}){aqOne(wRing[${i}],wRamp[${i}],p,s,foam);${s}}`, '');
const PRE = `uniform float uT,wQ;uniform vec4 wK,wRing[${RINGS}],wRamp[${RINGS}];uniform int wN;uniform sampler2D wCa,wSky;varying vec3 vWp,vSky;
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
#endif
vec2 wS=vec2(0.),wBp=vec2(0.);vec3 wV=vec3(0.,1.,0.),wNn=vec3(0.,1.,0.),wCau=vec3(0.);float wF=0.,wDep=0.,wFar=1.;
vec2 aqWave(vec2 p,float t,float f){return vec2(.74,.67)*(.05*cos(dot(p,vec2(.74,.67))*1.9+t*1.05))+vec2(-.42,.91)*(.045*cos(dot(p,vec2(-.42,.91))*2.7-t*1.3+1.7))+(vec2(.95,-.31)*(.034*cos(dot(p,vec2(.95,-.31))*4.3+t*1.9+.6))+vec2(-.81,-.59)*(.028*cos(dot(p,vec2(-.81,-.59))*6.1-t*2.4+4.1)))*f+vec2(.28,.96)*(.022*cos(dot(p,vec2(.28,.96))*9.7+t*3.1+2.3))*f*f;}
void aqOne(vec4 r,vec4 c,vec2 p,inout vec2 s,inout float foam){vec2 d=(p-r.xy)*r.z;float l2=dot(d,d);if(l2>c.z&&l2<c.w){float l=sqrt(l2)+1e-3,x=l-r.w,e=c.x*exp(-x*x*7.),u=x*13.;s+=d*(cos(u)*e*.55/l);foam+=e*max(0.,cos(u+1.));if(c.y>0.)foam+=c.y*exp(-l*l*14.);}}
vec2 aqRing(vec2 p,inout float foam){vec2 s=vec2(0.);${EACH}return s;}
`;
/* 물빛을 정하는 곳. d0 = 물가에서 1, 가운데에서 0인 깊이 자리. ramp = 깊이 d1로 물빛 w를 정하는 셈, top = 그 위에 얹는 것(물가의 거품 줄).
   눈길이 물속으로 꺾여 들어가 바닥에 닿는 자리(wBp)를 구하고, 거기에 자갈과 빛 그물을 그린다: 눈을 옮기면 물낯의 잔물결과 어긋나게 움직여서 바닥에 깔린 것으로 보인다.
   무늬 그림은 세 번 읽는다: 자갈(ta), 빛 그물, 그물이 모였다 흩어지는 얼룩(tb). 느린 휴대폰(wQ = 0)에서는 자갈과 얼룩을 읽지 않는다: 자갈은 평균값(0.45)으로 두고, 얼룩은 이미 셈해 둔 물결의 기울기로 대신한다 (물결이 모아 준 곳이 밝아진다, 평균은 같다). 빛 그물의 잔 일렁임도 뺀다 (큰 일렁임은 그대로). 사이는 그만큼 섞어 스르르 넘어간다 */
const body = o => `#include <color_fragment>
{vec2 p=vWp.xz;vec3 V=cameraPosition-vWp;float ds=length(V);V/=ds;wV=V;wFar=1./(1.+ds*.03);float foam=0.;
wS=aqWave(p,uT,wFar)*wK.w+aqRing(p,foam)*wK.z;wNn=normalize(vec3(-wS.x,1.,-wS.y));
float c=max(dot(wNn,V),0.),f1=1.-c;wF=(.03+.97*f1*f1*f1*sqrt(f1))*wK.x;
float d0=${o.d0};wDep=${DEPTH}*clamp(1.-d0,0.,1.);vec3 Tr=refract(-V,wNn,.752);float od=wDep/max(-Tr.y,.5);
wBp=p+(Tr.xz*od+wS*(wDep*.7))*wK.y;float d1=mix(d0,1.-od/${DEPTH},wK.y),vis=exp(-od*.95)*smoothstep(0.,.08,wDep)*wK.y;
vec3 w;${o.ramp}
vec2 cu=wBp*.27+vec2(uT*.013,-uT*.009)+vec2(sin(wBp.y*1.3+uT*.9),sin(wBp.x*1.1-uT*.8))*.022;
float ta=.45,tb=clamp(.45+5.5*wS.y,0.,1.);if(wQ>0.){ta=mix(ta,texture2D(wCa,wBp*.93).a,wQ);tb=mix(tb,texture2D(wCa,wBp*.061+vec2(-uT*.011,uT*.007)).a,wQ);cu+=vec2(sin(wBp.y*3.1-uT*1.7),sin(wBp.x*2.7+uT*1.4))*(.008*wQ);}
w*=1.+(ta-.55)*.34*vis;
wCau=texture2D(wCa,cu).rgb*(.45+1.3*tb)*(vis*1.55*smoothstep(0.,.3,wDep));
${o.top || ''}
w=mix(w,vec3(.95,1.,1.),clamp(foam*.5,0.,.8)*wK.z);diffuseColor.rgb=w;}`;
/* 그림자도 바닥에 진다: 눈에 보이는 바닥 자리를 비추는 햇살이 물낯의 어디로 들어왔는지(햇살도 물에서 꺾인다) 찾아, 거기의 그림자를 짚는다.
   그래서 물에 뜬 배와 연잎의 그림자가 깊을수록 제자리에서 멀리 떨어져 보인다. 해(첫째 빛)의 그림자만 옮긴다. 느린 휴대폰(wQ = 0)에서는 옮기지 않고 물낯의 그림자를 그대로 쓴다 */
const SHIFT = `
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
vec4 wSh[NUM_DIR_LIGHT_SHADOWS];wSh[0]=vDirectionalShadowCoord[0];
#if NUM_DIR_LIGHT_SHADOWS>1
for(int i=1;i<NUM_DIR_LIGHT_SHADOWS;i++)wSh[i]=vDirectionalShadowCoord[i];
#endif
if(wQ>0.){vec3 L=inverseTransformDirection(directionalLights[0].direction,viewMatrix);vec2 to=(wBp-vWp.xz+L.xz*(wDep*wK.y*.752/sqrt(max(.2,1.-.5655*dot(L.xz,L.xz)))))*wQ;
wSh[0].xyz+=directionalShadowMatrix[0][0].xyz*to.x+directionalShadowMatrix[0][2].xyz*to.y;}
#define vDirectionalShadowCoord wSh
#endif
`;
/* 물에 비친 그림(평면 반사)은 작게 그린 것이라 그대로 읽으면 가장자리가 계단처럼 보인다: 네 군데를 읽어 고르게 해서, 물결에 살짝 번진 것처럼 보이게 한다 */
/* 마지막: 물속 빛깔과 물낯에 비친 하늘을 비침의 세기(프레넬)만큼 섞는다. 똑바로 내려다보면 3 %, 비스듬할수록 가파르게 커진다.
   (진짜 물은 5제곱으로 커지는데, 놀이의 눈은 높이 떠 있어서 그대로는 먼 물가도 14 %밖에 비치지 않는다. 같은 꼴을 3.5제곱으로 조금 눕혀, 한 화면 안에서 가까운 물은 맑고 먼 물은 비치게 했다)
   빛 그물은 해가 직접 비추는 곳에만 진다 (그늘에서는 사라진다). 해의 반짝임(gGloss)은 물낯의 것이라 비침에 가려지지 않는다.
   비치는 하늘빛은 꼭짓점에서 잔잔한 물로 쳐서 읽어 둔 것(vSky)을 쓰고, 섬세한 물(wQ > 0)에서만 점마다 물결에 흔들린 쪽을 다시 읽는다. 비침의 세기(wF)는 언제나 점마다 물결을 따른다 */
const SKY = R => `min(textureLod(wSky,vec2(atan(${R}.z,${R}.x)*.1591549+.5,acos(clamp(${R}.y,-1.,1.))*.3183099),1.5).rgb,vec3(3.))`;
const mixIn = m => `{vec3 rf=vSky;if(wQ>0.){vec3 R=reflect(-wV,wNn);R.y=abs(R.y);rf=mix(rf,${SKY('R')},wQ);}
${m ? 'if(uMk>0.){vec2 mu=vMir.xy/vMir.w+wS*vec2(.1,.16)*wFar,me=vec2(.0023,.0031);vec3 m=(texture2D(tMir,mu+me).rgb+texture2D(tMir,mu-me).rgb+texture2D(tMir,mu+me*vec2(1.,-1.)).rgb+texture2D(tMir,mu+me*vec2(-1.,1.)).rgb)*.25;m*=m;rf=mix(rf,m*vec3(.8,.93,1.),uMk);}' : ''}
vec3 b=outgoingLight-gGloss+reflectedLight.directDiffuse*wCau;outgoingLight=mix(b,rf,wF)+gGloss;}
`;
export const aqua = {
  U, RINGS, LIFE: +LIFE, SPEED: +SPEED, clock: U.uT, on, rings: RING,
  /* 하늘이 비치는 세기 (해가 막 뜰 때는 물이 하얗게 뜨지 않게 줄인다) */
  glint(v) { gl = v; U.wK.value.x = on[0] * gl; },
  /* 겹을 하나씩 켜고 끈다 (앞뒤 사진과 시험에 쓴다): 비침, 바닥의 빛, 물결 고리 */
  layer(a = 1, b = 1, c = 1) { on[0] = a; on[1] = b; on[2] = c; U.wK.value.set(a * gl, b, c, U.wK.value.w); },
  /* 잔물결의 세기 (1 = 보통) */
  wind(v) { U.wK.value.w = v; },
  /* 섬세함 (그림 단계를 따라 스르르 바뀐다, look/index.js) */
  fine(v) { U.wQ.value = v; },
  /* 물방울이 떨어진 자리에 고리를 하나 퍼뜨린다. k = 세기. 자리가 모자라면 가장 잦아든 고리를 갈아 치운다. 다만 그 고리에 남은 힘이 새 고리의 절반보다 크면 새 고리를 그리지 않는다 (갓 퍼지기 시작한 고리가 뚝 끊겨 사라지지 않게).
     small = 튄 물방울이 떨어진 자리의 작은 고리: 느린 휴대폰에서는 그리지 않는다 (퐁당 한 번에 대여섯 개씩 생겨서, 점마다 셈할 고리가 갑절로 는다) */
  ring(x, z, k = 1, small = false) { if (small && U.wQ.value < .5) return false; const t = U.uT.value, q = sqrt(max(.02, min(k, 1.6))); let b = 0, low = 9; for (let i = 0; i < RINGS; i++) { const r = RING[i], a = r.w > 0 ? (t - r.z) / sqrt(r.w) : -1, left = a < 0 || a >= +LIFE ? 0 : r.w * (1 - a / +LIFE); if (left < low) { low = left; b = i; } } if (low > q * .5) return false; RING[b].set(x, z, t, q); return true; },
  calm() { for (const r of RING) r.set(0, 0, -99, 0); U.wN.value = 0; },
  /* 장면마다 한 번 (그리기 바로 앞, 시계를 맞춘 뒤): 살아 있는 고리만 앞에서부터 채우고, 고리마다 한 번이면 되는 셈(나이 → 반지름, 높이, 거품, 닿는 테두리)을 해 둔다 */
  tick() { const t = U.uT.value, A = U.wRing.value, B = U.wRamp.value; let n = 0; for (const r of RING) { if (!(r.w > 0)) continue; const a = (t - r.z) / sqrt(r.w); if (a < 0 || a >= +LIFE) continue; const k = 1 - a / +LIFE, rad = .12 + a * +SPEED, lo = max(0, rad - 1.1), hi = rad + 1.1; A[n].set(r.x, r.y, 1 / r.w, rad); B[n++].set(r.w * k * k / (1 + a * 1.2), r.w * max(0, 1 - a * 2.2), lo * lo, hi * hi); } U.wN.value = n; },
  get tile() { return U.wCa.value ??= caustic(); },
  /* Lambert 재질의 셰이더 s를 물로 바꾼다 (재질에는 G_WATER를 적어 둔다). o.mirror = 물에 비친 그림(평면 반사), o.head·o.put = 꼭짓점에서 넘길 것, o.pre = 조각 셰이더 머리말 */
  dress(s, o) {
    const M = o.mirror; U.wCa.value ??= caustic(); Object.assign(s.uniforms, U, M?.U);
    s.vertexShader = (o.head || '') + 'uniform sampler2D wSky;varying vec3 vWp,vSky;' + (M ? 'uniform mat4 uMir;varying vec4 vMir;' : '') + '\n' + swap(s.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>\n${o.put || ''}vWp=(modelMatrix*vec4(position,1.)).xyz;{vec3 aV=normalize(cameraPosition-vWp),aR=vec3(1e-5-aV.x,abs(aV.y),-aV.z);vSky=${SKY('aR')};}${M ? 'vMir=uMir*vec4(vWp,1.);' : ''}`);
    s.fragmentShader = PRE + (o.pre || '') + (M ? 'uniform sampler2D tMir;uniform float uMk;varying vec4 vMir;' : '') + '\n' + [
      ['#include <color_fragment>', body(o)],
      ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mat3(viewMatrix)*wNn);'],
      ['#include <lights_fragment_begin>', SHIFT + '#include <lights_fragment_begin>'],
      ['#include <opaque_fragment>', mixIn(M) + '#include <opaque_fragment>'],
      /* 시험에서 셈을 그대로 꺼내 본다. AQ_PROBE: 비침의 세기, 바닥 자리가 물낯에서 밀린 거리, 빛 그물의 밝기. AQ_LIT: 해에게 바로 받은 빛, 그 빛에 얹힌 빛 그물, 고리가 만든 물낯의 기울기 */
      ['#include <dithering_fragment>', '#include <dithering_fragment>\n#ifdef AQ_PROBE\ngl_FragColor=vec4(wF,length(wBp-vWp.xz)*.5,wCau.g*.5,1.);\n#endif\n#ifdef AQ_LIT\n{float rf=0.;gl_FragColor=vec4(reflectedLight.directDiffuse.g*2.,(reflectedLight.directDiffuse*wCau).g*2.,length(aqRing(vWp.xz,rf))*2.,1.);}\n#endif'],
    ].reduce((f, [a, b]) => swap(f, a, b), s.fragmentShader);
  },
};
