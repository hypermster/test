// 풀밭: 카메라 앞 네모 안에만 풀잎을 심고, 걸어가면 앞쪽으로 옮겨 심는다. 그래서 마을이 아무리 넓어도 그리는 양이 같다.
import * as THREE from './vendor/three.module.min.js';
import { life, LIFE } from './models.js';

const CELL = 2, PUSH = 6;
export const land = { map: null, mask: null, size: 1, g: null, m: null };              // 지금 땅의 그림과 풀 자리 (흰 곳에만 풀이 난다)
const U = { uMask: { value: null }, uMap: { value: null }, uLand: { value: 1 }, uAt: { value: new THREE.Vector2() }, uField: { value: new THREE.Vector2(1, 1) }, uPush: { value: Array.from({ length: PUSH }, () => new THREE.Vector3(0, 0, -1)) }, uTall: { value: 1 } };

let seed = 5; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function blades(nx, nz, per) {
  const g = new THREE.InstancedBufferGeometry(), P = [], B = [], C = [], I = [];
  for (let k = 0; k < per; k++) {
    const gx = (k * .7548777 % 1) * 2 - 1, gz = (k * .5698403 % 1) * 2 - 1, h = .24 + R() * .2, a = (R() - .5) * 2.1, w = .034 + R() * .02, l = (R() - .5) * 1.3, b = P.length / 3;
    for (const [s, y] of [[-1, 0], [1, 0], [0, 1]]) { P.push(Math.cos(a) * w * s, y, Math.sin(a) * w * s); B.push(gx * CELL / 2, gz * CELL / 2, h, l); C.push(R.v ??= 0, 0); C[C.length - 2] = k / per; C[C.length - 1] = R.k = s < 0 ? R() : R.k; }
    I.push(b, b + 1, b + 2);
  }
  const cells = []; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) cells.push((i + .5) * CELL, (j + .5) * CELL);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('blade', new THREE.Float32BufferAttribute(B, 4)); g.setAttribute('luck', new THREE.Float32BufferAttribute(C, 2));
  g.setAttribute('cell', new THREE.InstancedBufferAttribute(new Float32Array(cells), 2)); g.setIndex(I); g.instanceCount = nx * nz; return g;
}
const mat = new THREE.MeshLambertMaterial(); mat.defines = { G_BLADE: '' };
mat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, life, U);
  sh.vertexShader = LIFE + `attribute vec4 blade;attribute vec2 cell;attribute vec2 luck;uniform sampler2D uMask;uniform sampler2D uMap;uniform float uLand;uniform float uTall;uniform vec2 uAt;uniform vec2 uField;uniform vec3 uPush[${PUSH}];uniform vec3 uWither;varying vec3 vTone;\n` + sh.vertexShader.replace('#include <begin_vertex>', `
    vec2 o=cell+uField*floor((uAt-cell)/uField+.5);
    float turnA=floor(fract(sin(dot(mod(o,97.),vec2(12.9898,78.233)))*4375.5453)*4.)*1.5708,ca=cos(turnA),sa=sin(turnA);
    vec2 q=o+mat2(ca,sa,-sa,ca)*blade.xy,uvq=vec2(q.x,-q.y)/uLand+.5,far=abs(q-uAt)/uField;
    float room=texture2D(uMask,uvq).r*(1.-smoothstep(.4,.5,max(far.x,far.y)))*step(.0,.5-max(abs(uvq.x-.5),abs(uvq.y-.5)));
    float y=position.y,alive=lifeAt(q+vec2(sin(q.y*.9),cos(q.x*.9))*.5),wave=sin(uTime*1.4-q.x*.38-q.y*.24)*.5+sin(uTime*2.6+q.x*.9-q.y*.7+luck.y*3.)*.3,big=.5+.5*sin(q.x*.83+sin(q.y*.61)*2.)*sin(q.y*.77+1.);
    float hh=blade.z*uTall*(.7+.55*big)*(.35+.65*room)*mix(.5,1.,alive);vec2 lean=vec2(blade.w*.6+.22*wave+.12,.1*wave+.12);
    for(int i=0;i<${PUSH};i++){vec3 u=uPush[i];if(u.z>0.){vec2 d=q-u.xy;float k=1.-smoothstep(0.,u.z,length(d));lean+=normalize(d+.001)*k*1.5;hh*=1.-.6*k;if(u.z>1.5)hh*=smoothstep(u.z*.66,u.z,length(d));}}
    vec3 transformed=step(luck.x+.12,room)*vec3(position.x*(1.-y),y*hh,position.z*(1.-y));transformed+=vec3(q.x+lean.x*y*hh,0.,q.y+lean.y*y*hh);
    vTone=texture2D(uMap,uvq).rgb*(mix(.62,1.2,y)+(luck.y-.5)*.2+wave*.05*y);vTone.r*=1.+y*.06;float gray=dot(vTone,vec3(.3,.5,.2));vTone=mix(mix(vec3(gray),uWither*(.35+gray),.6),vTone,alive)+alive*(1.-alive)*1.5*vec3(1.,.8,.4);
    vLW=transformed;`);
  sh.fragmentShader = 'varying vec3 vTone;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=vTone;');
};
const kept = {}; let thick = 1;
// 땅을 새로 만들 때 부른다: 풀잎을 심을 네모의 크기(m)와 1칸(2m×2m)에 심을 잎 수
export function turf(world, { w = 34, d = 32, per = 150, tall = 1 } = {}) {
  const nx = Math.round(w / CELL), nz = Math.round(d / CELL), m = land.m = new THREE.Mesh(kept[[nx, nz, per]] ??= blades(nx, nz, per), mat); m.frustumCulled = false; m.receiveShadow = true; m.geometry.setDrawRange(0, Math.round(per * thick) * 3);
  U.uMask.value = land.mask; U.uMap.value = land.map; U.uLand.value = land.size; U.uField.value.set(nx * CELL, nz * CELL); U.uTall.value = tall; world.add(m); return m;
}
export const thin = k => { if (k === thick) return; thick = k; land.m?.geometry.setDrawRange(0, Math.round(land.m.geometry.index.count / 3 * thick) * 3); };      // 느린 휴대폰에서는 풀을 줄인다
export function graze(x, z, who) { U.uAt.value.set(x, z); U.uPush.value.forEach((u, i) => { const a = who[i]; a ? u.set(a.x, a.z, a.r || .75) : u.z = -1; }); }
