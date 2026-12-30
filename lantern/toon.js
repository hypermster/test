// 만화 그림처럼 칠하는 붓: 두 톤 그늘, 테두리 빛, 머릿결 빛띠, 겉선, 장면의 빛을 받는 그늘
import * as T from '../forest/vendor/three.module.min.js';
const N = 3;
export const LIT = {
  uKey: { value: new T.Vector3(.4, .7, .6).normalize() }, uKeyC: { value: new T.Color(1, .93, .84) }, uSh: { value: new T.Color(.62, .56, .82) }, uSky: { value: new T.Color(.10, .12, .24) }, uGnd: { value: new T.Color(.20, .10, .06) },
  uRimD: { value: new T.Vector3(-.6, .3, -.7).normalize() }, uRimC: { value: new T.Color(.5, .6, 1.2) }, uPP: { value: Array.from({ length: N }, () => new T.Vector3()) }, uPC: { value: Array.from({ length: N }, () => new T.Color(0, 0, 0)) },
  uSM: { value: null }, uSMat: { value: new T.Matrix4() }, uSOn: { value: 0 }, uPx: { value: new T.Vector2(1 / 400, 1 / 400) }, uT: { value: 0 }, uLine: { value: 1 }, uFlash: { value: new T.Color(0, 0, 0) },
};
const VS = `
#include <common>
#include <skinning_pars_vertex>
attribute vec3 aCol;attribute vec3 aTan;attribute float aLine;attribute float aSeed;
varying vec3 vN,vT,vP,vC;varying vec2 vU;varying float vS;varying vec4 vL;uniform mat4 uSMat;
void main(){vU=uv;vC=pow(aCol,vec3(2.2));vS=aSeed;
#include <skinbase_vertex>
#include <beginnormal_vertex>
#ifdef USE_SKINNING
mat4 sk=mat4(0.);sk+=skinWeight.x*boneMatX;sk+=skinWeight.y*boneMatY;sk+=skinWeight.z*boneMatZ;sk+=skinWeight.w*boneMatW;sk=bindMatrixInverse*sk*bindMatrix;objectNormal=(sk*vec4(objectNormal,0.)).xyz;vec3 tg=(sk*vec4(aTan,0.)).xyz;
#else
vec3 tg=aTan;
#endif
#include <begin_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*objectNormal);vT=normalize(mat3(modelMatrix)*tg);vL=uSMat*(w+vec4(vN*.004,0.));
#ifdef LINE
vec4 p=projectionMatrix*viewMatrix*w;vec3 n=normalize(mat3(viewMatrix)*vN);float d=clamp(p.w,.5,9.);vec2 o=normalize(n.xy+1e-5)*length(n.xy)*uPx*uLine*aLine*mix(2.6,1.,clamp((p.w-.9)/3.4,0.,1.));p.xy+=o*p.w;p.z+=.0006*p.w*(1.-aLine*.4);gl_Position=p;
#else
gl_Position=projectionMatrix*viewMatrix*w;
#endif
}`;
const FS = `
#include <common>
varying vec3 vN,vT,vP,vC;varying vec2 vU;varying float vS;varying vec4 vL;
uniform vec3 uKey,uKeyC,uSh,uSky,uGnd,uRimD,uRimC,uFlash;uniform vec3 uPP[${N}],uPC[${N}];uniform sampler2D map;uniform float uSOn,uT;uniform highp sampler2D uSM;
float hsh(float n){return fract(sin(n*12.9898)*43758.5453);}
float ns(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hsh(i),hsh(i+1.),f);}
float shadow(){if(uSOn<.5)return 1.;vec3 p=vL.xyz/vL.w*.5+.5;if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)return 1.;float s=0.;for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*.0011;s+=step(p.z-.0022,texture2D(uSM,p.xy+o).r);}return smoothstep(.25,.75,s/9.);}
void main(){
 vec3 V=normalize(cameraPosition-vP),n=normalize(vN);
#ifdef TWO
 n*=gl_FrontFacing?1.:-1.;
#endif
 vec4 tx=texture2D(map,vU);vec3 base=tx.rgb*vC;
#ifdef LINE
 vec3 lc=pow(base,vec3(1.35))*vec3(.30,.20,.27);
#ifdef HAIR
 lc=base*vec3(.24,.13,.15);
#endif
#ifdef SKIN
 lc=base*vec3(.46,.19,.17);
#endif
 float ll=dot(n,uKey)*.5+.5;gl_FragColor=vec4(lc*(uSky*1.6+uKeyC*(.35+.65*ll)+uGnd*.6),1.);
#include <colorspace_fragment>
return;
#endif
 float sh=1.,nl=dot(n,uKey);
#ifndef FACE
 sh=shadow();
#endif
#ifdef HAIR
 float k=ns(vU.x*9.+vS*3.7),k2=ns(vU.x*26.+vS*1.3+vU.y*.8);base*=.95+.05*k+.05*k2;float eg=smoothstep(.0,.20,vU.x)*smoothstep(1.,.80,vU.x);base*=mix(vec3(.66,.52,.58),vec3(1.),eg)*mix(vec3(.86,.78,.80),vec3(1.),smoothstep(.0,.22,vU.y));
#endif
 float w=
#ifdef SKIN
 .07;float lit=smoothstep(-w,w,nl+
#ifdef FACE
 .22
#else
 .12
#endif
 )*sh;
#elif defined(HAIR)
 .16;float lit=smoothstep(-w,w,nl+.04+(k-.5)*.26)*mix(.25,1.,sh);
#else
 .10;float lit=smoothstep(-w,w,nl-.02)*sh;
#endif
 vec3 amb=mix(uGnd,uSky,n.y*.5+.5);
 vec3 shc=uSh;
#ifdef SKIN
 shc=mix(uSh,vec3(1.,.66,.64),.55);
#endif
#ifdef HAIR
 shc=mix(uSh,vec3(.88,.60,.64),.50);
#endif
 float band=exp(-pow((nl+.02)/.16,2.))*sh; /* 그늘 가장자리에 붉은 기운 */
 float mid=smoothstep(.02,.62,nl+.10*n.y); /* 밝은 곳 안에서도 둥글게 한 번 더 */
 vec3 c=base*(uKeyC*mix(shc,vec3(1.),lit)*mix(mix(shc,vec3(1.),
#ifdef FACE
 .80
#elif defined(SKIN)
 .72
#elif defined(HAIR)
 .50
#else
 .62
#endif
 ),vec3(1.03),mid)+amb);
#ifdef SKIN
 c+=base*uKeyC*band*vec3(.10,.0,-.02);
#endif
 for(int i=0;i<${N};i++){vec3 d=uPP[i]-vP;float r2=dot(d,d);d*=inversesqrt(r2);float q=dot(n,d);float a=1./(1.+r2*1.4);c+=base*uPC[i]*a*(smoothstep(-.12,.22,q)*.75+.25*(q*.5+.5));}
#ifdef HAIR
 float hy=n.y*.82+dot(n,V)*.24,jg=(k-.5)*.20+(k2-.5)*.10,ring=smoothstep(.56+jg,.62+jg,hy)*(1.-smoothstep(.80,.97,hy+jg*.4))*eg*smoothstep(.05,.4,dot(n,V));c=mix(c,(vec3(1.,.93,.90)*.86+base*.22)*uKeyC*(.50+.50*lit),ring*.80);c+=base*vec3(.16,.09,.08)*uKeyC*smoothstep(.40,.60,hy+jg)*(1.-ring)*lit;
#endif
#ifdef SHEEN
 vec3 h=normalize(V+uKey);c+=vC*uKeyC*smoothstep(.86,.93,dot(n,h))*.10*lit;
#endif
 float fr=1.-max(0.,dot(n,V)),rm=smoothstep(.58,.78,fr)*smoothstep(-.1,.45,dot(n,uRimD));c+=(base*.75+.12)*uRimC*rm*mix(.6,1.,sh);
 c+=(base*.8+.03)*uFlash*(.35+.65*smoothstep(-.3,.5,n.y))*(1.+fr);
 gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`;
export const white = (() => { const t = new T.DataTexture(new Uint8Array([255, 255, 255, 128]), 1, 1); t.needsUpdate = true; return t; })();
export function toon(kind, map, def = {}) {
  const mk = line => new T.ShaderMaterial({ uniforms: { ...LIT, map: { value: map || white } }, vertexShader: 'uniform vec2 uPx;uniform float uLine;\n' + VS, fragmentShader: FS, defines: { ...(kind === 'face' ? { SKIN: '', FACE: '' } : kind === 'skin' ? { SKIN: '' } : kind === 'hair' ? { HAIR: '' } : {}), ...(line ? { LINE: '' } : {}), ...def }, side: line ? T.BackSide : T.FrontSide });
  return [mk(false), mk(true)];
}
// 주인공만의 그림자 판
export class SelfShadow {
  constructor(n = 1024) { this.rt = new T.WebGLRenderTarget(n, n, { depthTexture: new T.DepthTexture(n, n, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter }); this.cam = new T.OrthographicCamera(-.85, .85, .85, -.85, .1, 6); this.mat = new T.MeshBasicMaterial({ colorWrite: false }); LIT.uSM.value = this.rt.depthTexture; }
  render(r, scene, at, meshes) {
    const c = this.cam; c.position.copy(LIT.uKey.value).multiplyScalar(3).add(at); c.lookAt(at); c.updateMatrixWorld(); LIT.uSMat.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); LIT.uSOn.value = 1;
    c.layers.set(5); const o = scene.overrideMaterial, b = scene.background, a = r.autoClear; scene.overrideMaterial = this.mat; scene.background = null; r.autoClear = true; r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); r.setRenderTarget(null); scene.overrideMaterial = o; scene.background = b; r.autoClear = a;
  }
}
