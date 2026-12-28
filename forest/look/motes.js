// 입자: 햇살 속에서만 반짝이는 작은 먼지와 꽃가루, 눈가루, 반딧불. 자리는 그림 장치가 셈하므로 휴대폰에서도 가볍다.
import * as THREE from '../vendor/three.module.min.js';
// [빛깔 둘, 크기, 흔들림, 오르내림, 밝기, 깜빡임, 그늘에서도 보이는 정도]
export const MOTES = { sp: ['#fff7cf', '#ffd9e6', 5.5, .8, .06, .75, .5, .15], su: ['#fffbe0', '#e9ffc4', 5, 1, .1, .7, .8, .2], au: ['#ffdf9a', '#ffc070', 6, .7, -.1, .85, .5, .12], wi: ['#ffffff', '#cfeaff', 5, .5, -.22, 1, 3.2, .1], room: ['#fff3d8', '#ffffff', 3.6, .3, .02, .45, .3, .1], night: ['#e8ff9a', '#fff3a8', 9, 1.6, .05, 1, 1.6, 1] };
export function makeMotes({ scene, sun, renderer }) {
  const n = 220, g = new THREE.BufferGeometry(), A = new Float32Array(n * 4); let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n * 4; i++) A[i] = r();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(A, 4));
  const U = { uT: { value: 0 }, uAt: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(26, 6.5, 22) }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uK: { value: new THREE.Vector4() }, uZ: { value: new THREE.Vector3() }, uS: { value: new THREE.Matrix4() }, tS: { value: null }, uPx: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
    vertexShader: `#include <packing>
    attribute vec4 seed;uniform float uT,uPx;uniform vec3 uAt,uBox,uA,uB,uZ;uniform vec4 uK;uniform mat4 uS;uniform sampler2D tS;varying vec4 vC;
    void main(){vec3 p=seed.xyz*uBox+vec3(sin(uT*.31+seed.w*40.)*uK.y,uT*uK.z*(.5+seed.w)+sin(uT*.5+seed.x*30.)*.25*uK.y,cos(uT*.27+seed.y*50.)*uK.y);
      p=mod(p-uAt+uBox*.5,uBox)-uBox*.5+uAt;p.y=mod(p.y-uAt.y,uBox.y)+uAt.y;vec3 e=abs(p-uAt)/uBox;float edge=smoothstep(.5,.38,max(e.x,e.z))*smoothstep(0.,.08,e.y)*smoothstep(1.,.75,e.y);
      vec4 q=uS*vec4(p,1.);float lit=1.;if(uZ.y>.5&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)lit=step(q.z-.003,unpackRGBAToDepth(textureLod(tS,q.xy,0.)));
      float tw=.5+.5*sin(uT*(1.+seed.w*2.)*uZ.x+seed.x*80.);tw=mix(1.,uZ.x>2.?pow(tw,10.)*1.6:tw,.85);
      vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(uK.x*(.5+seed.w)*uPx*18./-v.z,1.,26.*uPx);vC=vec4(mix(uA,uB,seed.z),edge*uK.w*tw*mix(uZ.z,1.,lit)*smoothstep(3.,7.,-v.z));}`,
    fragmentShader: `varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.,a=smoothstep(1.,0.,d);gl_FragColor=vec4(vC.rgb,vC.a*(a*a*.55+smoothstep(.34,.1,d)*.6));
      #include <colorspace_fragment>
    }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 7; p.visible = false; scene.add(p); let kind = '';
  return { p, set(k) { if (k === kind) return; kind = k; const c = MOTES[k]; p.visible = !!c; if (!c) return; U.uA.value.set(c[0]); U.uB.value.set(c[1]); U.uK.value.set(c[2], c[3], c[4], c[5]); U.uZ.value.set(c[6], 0, c[7]); }, step(t, x, y, z) { if (!p.visible) return; U.uT.value = t; U.uAt.value.set(x, y, z); U.uPx.value = renderer.getPixelRatio(); const M = sun.shadow.map?.texture; U.tS.value = M || null; U.uZ.value.y = M && renderer.shadowMap.enabled ? 1 : 0; U.uS.value.copy(sun.shadow.matrix); } };
}
