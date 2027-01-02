// 겉모습: 모든 물건의 재질(Lambert)에 한꺼번에 결, 노멀, 거칠기, 하늘 비침, 살결에 스미는 빛, 부드러운 그림자를 넣는다.
// 모양을 만드는 곳은 하나도 고치지 않아도 된다: 빛깔을 보고 나무인지 돌인지 잎인지 알아챈다.
import * as THREE from '../vendor/three.module.min.js';
const same = v => (v.clone = () => v, v);               // 재질마다 베끼지 않고 하나를 같이 쓴다
export const G = { gA: { value: same(new THREE.Vector4(1, 1, 0, 0)) }, gGrain: { value: null }, gSky: { value: null }, gN: { value: same(new THREE.Vector4(0, 0, 0, 0)) }, gQ: { value: same(new THREE.Vector4(0, 0, 0, 0)) }, gPool: { value: null }, gDay: { value: same(new THREE.Color('#fff')) }, gBounce: { value: null }, gB: { value: same(new THREE.Vector4(0, 1 / 128, 0, 0)) }, gB2: { value: same(new THREE.Vector4(0, 4, 4, 1)) } };        // gA = 결의 세기, 하늘 비침, 눈, 때
// gDay = 빛을 받지 않는 캐릭터 그림에 씌우는 때의 빛깔 (밤에는 달빛). gN = 등불의 세기, 젖은 정도, 창문 불빛. gQ = 느린 휴대폰에서 덜어 내는 것: 그림자(0 부드럽게, 1 네 번만 짚기, 2 없음), 겉면(1 = 결 그림을 짚지 않기). 값만 바꾸므로 셰이더를 새로 만들지 않는다. gPool = 위에서 내려다본 불빛 지도 (붉은 칸: 등불이 비추는 자리, 초록 칸: 불 켜진 집). 등불이 몇 개든 한 번만 짚으면 된다
// gBounce = 바닥에 튕긴 빛의 지도 (look/bounce.js). gB = 세기, 1/지도 한 변, 지도 한가운데(x, z). gB2 = 땅의 높이, 가장 밝은 값, 높이마다 뭉개는 정도, 벽에서 떼어 짚는 거리
export const POOL = 256, FIELD = 128; const pool = same(new THREE.DataTexture(new Uint8Array(POOL * POOL * 2), POOL, POOL, THREE.RGFormat)); pool.minFilter = pool.magFilter = THREE.LinearFilter; G.gPool.value = pool;
const TOP = `precision highp sampler2DArray;
#define G_TOP 1
uniform mat3 normalMatrix;uniform vec4 gA,gN,gQ;const float GM[8]=float[8](GM_TABLE);uniform sampler2DArray gGrain;uniform sampler2D gSky,gPool;varying vec3 vGp,vGn,vGw,vGb;
float gRo=.6,gSp=.04,gThin=0.,gWax=.4,gCav=1.;vec3 gGloss=vec3(0.),gInk=vec3(.085,.03,.022);
vec4 gTap(vec3 p,vec3 n,float k,out vec3 b){
  vec3 w=abs(n)+1e-4;w*=w;w*=w;w/=w.x+w.y+w.z;vec3 dx=dFdx(p),dy=dFdy(p);vec4 s=vec4(0.),t;b=vec3(0.);
  if(w.x>.04){t=textureGrad(gGrain,vec3(p.zy,k),dx.zy,dy.zy);s+=t*w.x;b+=vec3(0.,t.y-.5,t.x-.5)*w.x;}
  if(w.y>.04){t=textureGrad(gGrain,vec3(p.zx,k),dx.zx,dy.zx);s+=t*w.y;b+=vec3(t.y-.5,0.,t.x-.5)*w.y;}
  if(w.z>.04){t=textureGrad(gGrain,vec3(p.xy,k),dx.xy,dy.xy);s+=t*w.z;b+=vec3(t.x-.5,t.y-.5,0.)*w.z;}
  return s/max(.05,step(.04,w.x)*w.x+step(.04,w.y)*w.y+step(.04,w.z)*w.z);}
`;
// 빛깔 → 겉면. k = 결, a = 울퉁불퉁, c = 얼룩, z = 결의 크기
const FEEL = `if(gN.y>0.)diffuseColor.rgb*=1.-.24*gN.y;
if(gA.x>0.){
  #if defined(G_BLADE)
  gRo=.6;gThin=.8;gWax=.2;
  #elif defined(G_LEAF)
  gRo=.62;gThin=float(G_THIN);gWax=.5;gSp=.028;
  #elif defined(G_WET)
  gRo=.13;gSp=.05;gWax=0.;
  #elif defined(G_WATER)
  /* 호수 같은 진짜 물 (look/water.js): 하늘은 거기서 비침의 세기만큼 섞으므로 여기서는 해의 반짝임만 낸다 */
  gRo=.1;gSp=.08;gWax=0.;
  #elif defined(G_HEAP)
  /* 눈 둔덕: 아주 많이 겹쳐 놓으므로 결은 위에서 한 번만 짚고, 하늘은 비추지 않는다 */
  gRo=.7;gSp=.02;gWax=1.1;gInk=vec3(.016,.045,.095);
  {if(gQ.y<1.){float lq=1.-gQ.y;vec3 p=vGp*.55;vec4 t=textureGrad(gGrain,vec3(p.zx,6.),dFdx(p).zx,dFdy(p).zx);normal=normalize(normal+normalMatrix*vec3(t.y-.5,0.,t.x-.5)*(.63*lq*gA.x/(length(normalMatrix[1])+1e-4)));gCav=1.+min(t.a-.5,0.)*.1*lq;}
  if(gA.z>.5){vec3 f=floor(vGp*26.);float h=fract(sin(dot(f,vec3(12.99,78.23,37.72)))*43758.5),e=fract(h*17.+dot(normalize(vViewPosition),vec3(3.1,5.7,1.9))*2.3);gGloss+=vec3(.85,.93,1.)*step(.93,h)*smoothstep(.9,1.,e)*.9*(1.-smoothstep(12.,30.,length(vViewPosition)));}}
  #else
  /* 구름 그림자나 아직 안 깨어난 잿빛이 섞이기 전의 제 빛깔로 알아본다. 안 그러면 하얀 것이 그늘에서 돌처럼 바뀐다 */
  #if !defined(G_GROUND)&&!defined(USE_MAP)&&(defined(USE_COLOR)||defined(USE_COLOR_ALPHA)||defined(USE_INSTANCING_COLOR)||defined(USE_BATCHING_COLOR))
  vec3 q=sqrt(max(diffuse*vColor.rgb,0.));
  #else
  vec3 q=sqrt(max(diffuseColor.rgb,0.));
  #endif
  float mx=max(q.r,max(q.g,q.b)),mn=min(q.r,min(q.g,q.b)),sat=(mx-mn)/(mx+.001),hue=(q.g-q.b)/(q.r-q.b+.001),k=0.,a=.5,c=.1,z=1.1,ro=1.;
  #ifdef G_GROUND
    k=5.;a=.55;c=.13;z=.55;gSp=.02;gWax=0.;
    if(gA.z>.5||(sat<.12&&mx>.86)){k=6.;a=.5;c=.07;z=.24;gSp=.05;gWax=1.1;}
  #else
    if(mx<.36){k=7.;a=.1;c=0.;gSp=.05;gWax=0.;}
    else if(gA.z>.5&&sat<.17&&mx>.84){k=6.;a=.42;c=.05;z=.55;gWax=1.1;}
    else if(sat<.13){if(mx<.83){k=2.;a=1.;c=.3;z=.8;gWax=.1;}else{a=.35;c=.05;gWax=.7;}}
    else if(q.g>q.r*1.03&&q.g>q.b*1.12){a=.5;c=.09;gThin=.25;gWax=.5;}
    else if(q.r>q.g&&q.g>q.b&&hue>.2&&hue<.61&&sat>.24&&sat<(mx<.8?.66:.55)&&mx<.95){k=1.;a=.9;c=.42;z=.85;gWax=.15;}
    else if(sat>.52){k=7.;a=.6;c=.03;gSp=.05;gWax=.6;}
    else{gWax=1.;}
  #endif
  #ifdef USE_MAP
    if(k!=1.){k=3.;c=.05;z=1.2;}a=min(a*.5,.3);c*=.4;
  #endif
  #ifdef G_CLAY
    k=0.;a=.4;c=.05;gSp=.045;gWax=1.;
  #endif
  #ifdef G_THIN
    if(k!=1.&&k!=2.&&k!=6.){k=4.;a=.55;c=.14;z=1.5;ro=1.3;gThin=float(G_THIN);gWax=.5;gSp=.028;}
  #endif
  if(k==6.)gInk=vec3(.016,.045,.095);
  /* 가벼운 겉면(gQ.y = 1): 결 그림을 짚지 않고 겉면마다의 평균 거칠기만 쓴다. 반짝임과 빛깔의 결은 그대로다.
     0과 1 사이는 두 겉면을 그만큼 섞는다: 놀이 중에 단계가 바뀔 때 한 장면 만에 달라지지 않고 스르르 넘어간다 (lq = 결이 남은 정도) */
  if(gQ.y>=1.){gRo=clamp(GM[int(k)]*ro,.16,1.);gThin*=.75;}
  else{float lq=1.-gQ.y;vec3 b;vec4 t=gTap(vGp*z,vGn,k,b);float g=(t.a-.5)*2.*lq;
  normal=normalize(normal+normalMatrix*b*(a*lq*gA.x*1.5/(length(normalMatrix[1])+1e-4)));
  gRo=clamp(mix(GM[int(k)],t.b,lq)*ro,.16,1.);gCav=1.+min(g,0.)*c;diffuseColor.rgb*=1.+g*c*.55*gA.x;gThin*=mix(.75,.5+.5*t.a,lq);}
  #ifndef G_GROUND
  {float cv=length(fwidth(vGn))/(length(fwidth(vGp))+1e-4);gRo=mix(max(gRo,.52),gRo,smoothstep(.15,1.6,cv));}
  #endif
  /* 비에 젖으면 매끈해져서 하늘이 비친다 */
  if(gN.y>0.){gRo=mix(gRo,gRo*.5,gN.y);gSp+=.03*gN.y;}
  if(gA.z>.5&&k==6.){vec3 f=floor(vGp*26.);float h=fract(sin(dot(f,vec3(12.99,78.23,37.72)))*43758.5),e=fract(h*17.+dot(normalize(vViewPosition),vec3(3.1,5.7,1.9))*2.3);gGloss+=vec3(.85,.93,1.)*step(.93,h)*smoothstep(.9,1.,e)*.9*(1.-smoothstep(12.,30.,length(vViewPosition)));}
  #endif
  /* gA.x가 0과 1 사이일 때 (아주 가벼운 단계와 스르르 오갈 때): 결의 그늘과 반짝임을 그만큼만 입힌다 */
  gCav=mix(1.,gCav,gA.x);gGloss*=gA.x;
}
`;
const LIT = `varying vec3 vViewPosition;
struct LambertMaterial{vec3 diffuseColor;float specularStrength;};
void RE_Direct_Lambert(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight){
  float nl=dot(geometryNormal,directLight.direction);vec3 irr=saturate(nl)*directLight.color;reflectedLight.directDiffuse+=irr*BRDF_Lambert(material.diffuseColor);
  if(gA.x>0.){vec3 h=normalize(directLight.direction+geometryViewDir);float nh=saturate(dot(geometryNormal,h)),lh=saturate(dot(directLight.direction,h)),a=gRo*gRo,q=nh*nh*(a*a-1.)+1.;
    gGloss+=irr*min(a*a/(max(.1,lh*lh)*(gRo*4.+2.)*q*q),16.)*gSp*RECIPROCAL_PI*gA.x;
    float band=smoothstep(-.45,.1,nl)*(1.-smoothstep(.1,.62,nl));reflectedLight.directDiffuse+=directLight.color*band*gWax*material.diffuseColor*gInk*gA.x;}
}
void RE_IndirectDiffuse_Lambert(const in vec3 irradiance,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight){vec3 irr=irradiance;
  /* 바닥에 튕긴 빛 (look/bounce.js): 어디에나 똑같이 넣던 「땅에서 올라오는 빛」에, 이 자리 아래와 앞의 땅이 실제로 내보내는 빛의 몫(보통 땅 = 1)을 곱한다.
     몫은 꼭짓점에서 짚어 온다 (vGb = 몫 - 1, 아래의 꼭짓점 셰이더). 아래를 보는 면일수록 많이 받는다 (하늘빛과 같은 셈) */
  #if NUM_HEMI_LIGHTS>0
  irr+=hemisphereLights[0].groundColor*vGb*(.5-.5*dot(geometryNormal,hemisphereLights[0].direction));
  #endif
  reflectedLight.indirectDiffuse+=irr*gCav*BRDF_Lambert(material.diffuseColor);}
#define RE_Direct RE_Direct_Lambert
#define RE_IndirectDiffuse RE_IndirectDiffuse_Lambert
`;
const OUT = `if(gA.x>0.){vec3 v=normalize(vViewPosition),r=inverseTransformDirection(reflect(-v,normal),viewMatrix);float nv=saturate(dot(normal,v)),f=gSp+max(0.,1.-gRo-gSp)*pow(1.-nv,5.)*.75;
  #if !defined(G_BLADE)&&!defined(G_LEAF)&&!defined(G_HEAP)&&!defined(G_WATER)
  /* 가벼운 겉면에서는 반들반들한 것(물, 젖은 땅, 사탕)에만 하늘을 비춘다 */
  if(gQ.y<1.||gRo<.3)gGloss+=textureLod(gSky,vec2(atan(r.z,r.x)*.1591549+.5,acos(clamp(r.y,-1.,1.))*.3183099),gRo*5.5).rgb*f*gA.y*gCav*(gRo<.3?1.:1.-gQ.y);
  #endif
  #if NUM_DIR_LIGHTS>0
  if(gThin>0.){vec3 l=directionalLights[0].direction;float t=saturate(.35-dot(normal,l)*.65)*(.45+.55*pow(saturate(dot(-l,v)),3.));gGloss+=directionalLights[0].color*diffuseColor.rgb*vec3(.95,1.,.55)*t*gThin*.075*gA.x;}
  #endif
}
/* 밤: 등불 둘레는 따뜻하게 밝아지고, 유리창과 등불은 스스로 빛난다. 유리와 등불은 정해 둔 빛깔로 알아본다 */
vec4 gGlow=vec4(0.);if(gN.x>0.){vec2 gl=texture2D(gPool,vGw.xz*${(1 / FIELD).toFixed(7)}+.5).rg;gGloss+=diffuseColor.rgb*vec3(1.,.6,.27)*gl.r*gN.x*(1.-smoothstep(1.6,5.4,vGw.y));
  #if !defined(G_GROUND)&&!defined(USE_MAP)&&(defined(USE_COLOR)||defined(USE_COLOR_ALPHA))
  {vec3 v=vColor.rgb;float a=abs(v.r-v.b*.3152)+abs(v.g-v.b*.7558),b=abs(v.r-v.b*.5209)+abs(v.g-v.b*.8228),w=step(min(a,b),.004)*step(.5,v.b)*gl.g*gN.z,h=step(abs(v.g-v.r*.8880)+abs(v.b-v.r*.4342),.004)*step(.6,v.r)*smoothstep(.55,.8,gl.r)*gN.x+step(abs(v.g-v.r*.9216)+abs(v.b-v.r*.5841),.004)*step(.6,v.r)*step(.5,gl.g)*gN.z*.8;
  gGlow=vec4(vec3(1.,.5,.14)*(a<b?1.15:1.75)*w+vec3(1.,.7,.3)*1.6*h,max(w,h));}
  #endif
}
vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance + gGloss;outgoingLight=mix(outgoingLight,gGlow.rgb/max(gGlow.a,.001),min(1.,gGlow.a));`;
// 부드러운 그림자: 가린 물건이 바닥에서 멀수록 넓게 번진다
const FOUR = '{vec2 gt=1./shadowMapSize;float gr=6.2831853*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));vec2 u=vec2(cos(gr),sin(gr))*gt*1.7,v=vec2(-u.y,u.x)*.6;shadow=.25*(texture2DCompare(shadowMap,shadowCoord.xy+u,shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy-u,shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+v,shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy-v,shadowCoord.z));}';
const SOFT = `
  #ifdef G_TOP
  /* 느린 휴대폰: gQ.x 2 = 그림자 없음, 1 = 모든 그림자를 네 번만 짚기 */
  if(gQ.x>1.5){}else
  #endif
  #if defined(G_BLADE)||defined(G_LEAF)||defined(G_HEAP)
  /* 풀잎과 나뭇잎, 눈 둔덕은 아주 많이 겹치므로 그림자를 네 번만 짚어 본다 */
  ${FOUR}
  #else
  #ifdef G_TOP
  if(gQ.x>.5)${FOUR}else
  #endif
  {vec2 gt=1./shadowMapSize;float gr=6.2831853*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),zb=0.,nb=0.;mat2 gm=mat2(cos(gr),sin(gr),-sin(gr),cos(gr));
  for(int i=0;i<5;i++){float f=float(i),s=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+gm*vec2(cos(f*2.39996),sin(f*2.39996))*sqrt(f*.25)*gt*8.6));if(s<shadowCoord.z){zb+=s;nb+=1.;}}
  if(nb>0.){float w=clamp((shadowCoord.z-zb/nb)*150.,1.3,9.);shadow=0.;for(int i=0;i<10;i++){float f=float(i);shadow+=texture2DCompare(shadowMap,shadowCoord.xy+gm*vec2(cos(f*2.39996),sin(f*2.39996))*sqrt((f+.5)/10.)*gt*w,shadowCoord.z-w*.00012);}shadow*=.1;}}
  #endif
`;
let done = false;
export function patch(grain, sky) {
  G.gGrain.value = same(grain); G.gSky.value = same(sky); if (done) return; done = true;
  const s = THREE.ShaderLib.lambert, C = THREE.ShaderChunk, swap = (a, b, c) => { if (!a.includes(b)) throw Error('재질을 고칠 자리가 없어요: ' + b); return a.replace(b, () => c); };
  Object.assign(s.uniforms, G);
  s.vertexShader = swap(swap(s.vertexShader, 'varying vec3 vViewPosition;', 'varying vec3 vViewPosition,vGp,vGn,vGw,vGb;uniform vec4 gB,gB2;uniform sampler2D gBounce;'), 'vViewPosition = - mvPosition.xyz;', `vViewPosition = - mvPosition.xyz;
  {mat4 gm=modelMatrix;
  #ifdef USE_INSTANCING
  gm=modelMatrix*instanceMatrix;
  #endif
  vec3 gs=vec3(length(gm[0].xyz),length(gm[1].xyz),length(gm[2].xyz));vGp=position*gs;vGn=normal/max(gs,vec3(1e-4));vGw=(gm*vec4(transformed,1.)).xyz;
  #ifdef USE_INSTANCING
  vGp+=fract(instanceMatrix[3].xyz*.371)*3.;
  #endif
  /* 바닥에 튕긴 빛: 제 발밑 둘레의 지도를 꼭짓점에서 짚는다 (점마다 짚으면 화면이 크게 느려진다: 재 보니 20~60%).
     땅에서 높을수록 넓게 뭉갠 칸을 짚는다. 지도 밖과 집 안쪽(모르는 칸)은 0 = 예전 값 그대로.
     땅·풀·물과 잎은 받지 않는다 (꼭짓점이 아주 많다). 처마보다 높은 곳(지붕, 굴뚝)도 짚지 않는다: 높을수록 넓은 땅의 평균을 받으므로
     몫이 1에 가까워진다 (꼭짓점의 절반이 지붕에 있다) */
  vGb=vec3(0.);
  #if NUM_HEMI_LIGHTS>0&&!defined(G_GROUND)&&!defined(G_BLADE)&&!defined(G_HEAP)&&!defined(G_WATER)&&!defined(G_WET)&&!defined(G_THIN)
  if(gB.x>0.){float bh=max(vGw.y-gB2.x,0.);if(bh<3.6){vec2 bu=(vGw.xz-gB.zw)*vec2(gB.y,-gB.y)+.5,be=abs(bu-.5);
    vec4 bt=textureLod(gBounce,bu,gB2.w+bh*gB2.z);vec3 bb=bt.rgb/max(bt.a,.02);
    vGb=(bb*bb*gB2.y-1.)*(gB.x*clamp(bt.a*3.6-.07,0.,1.)*clamp((.5-max(be.x,be.y))*16.,0.,1.)*clamp(3.6-bh,0.,1.));}}
  #endif
  }`);
  s.fragmentShader = swap(swap(swap(swap(s.fragmentShader, '#include <common>', '#include <common>\n' + TOP.replace('GM_TABLE', (grain.userData.rough || Array(8).fill(.6)).map(v => v.toFixed(3)).join(','))), '#include <lights_lambert_pars_fragment>', LIT), '#include <lights_lambert_fragment>', FEEL + '#include <lights_lambert_fragment>'), 'vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', OUT);
  const p = C.shadowmap_pars_fragment, a = p.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = p.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a); if (a < 0 || b < 0) throw Error('그림자를 고칠 자리가 없어요');
  /* 그림자 지도가 끝나는 곳에서 그림자가 칼로 자른 듯 끊기지 않게, 가장자리로 갈수록 옅어진다 */
  C.shadowmap_pars_fragment = swap(p.slice(0, a) + '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )' + SOFT + p.slice(b), 'return mix( 1.0, shadow, shadowIntensity );', 'vec2 rim = min( shadowCoord.xy, 1.0 - shadowCoord.xy ); return mix( 1.0, shadow, shadowIntensity * smoothstep( 0.0, 0.09, min( rim.x, rim.y ) ) );');
}
