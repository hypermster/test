// 방울 막대: 꾹 누르면 비눗방울이 커지고, 노란 띠에 닿을 때 손을 떼면 물고기에게 날아가 살포시 감싼다. 호수와 방울 대회가 함께 쓴다
import * as THREE from '../vendor/three.module.min.js';
import { MAT, Clay, SHAPES } from '../models.js';
import { POND, JUNK, pondGeo } from './fish.js';
const { sin, cos, min, max, abs, PI } = Math;
/* 방울은 물고기 몸이 쏙 들어갈 만큼. 띠의 아래와 위가 「딱 맞는 크기」이고, POP을 넘으면 저절로 터진다 */
export const POP = 1.62, LAY = [0, 1, 1, 2, 3], SPEED = [0, 1.25, 1.2, 1.08, .95];
/* 물고기의 진짜 한가운데와 꼬리 끝까지의 거리: 방울 속에 쏙 들어가 가운데에 떠 있게 */
const CORE = {}, core = k => CORE[k] ||= (() => { const g = pondGeo(k), P = g.attributes.position, c = new THREE.Vector3(); let r = 0; g.boundingBox || g.computeBoundingBox(); g.boundingBox.getCenter(c); for (let i = 0; i < P.count; i++) r = max(r, Math.hypot(P.getX(i) - c.x, P.getY(i) - c.y, P.getZ(i) - c.z)); return { r, c }; })(), O = new THREE.Vector3();
export const needOf = (k, s) => min(1.4, max(.38, core(k).r * s * 1.06)), fit = (m, k, x, y, z) => { O.copy(core(k).c).multiplyScalar(m.scale.x).applyEuler(m.rotation); m.position.set(x - O.x, y - O.y, z - O.z); };
export const sizeAt = (t, sp) => .16 + .84 * t / sp, band = ease => [.86 - .06 * ease, 1.2 + .14 * ease], judge = (q, ease) => { const [a, b] = band(ease); return q < a ? -1 : q > b ? 1 : 0; };
const TIME = { value: 0 }; export const tick = T => { TIME.value = T; };

export const wandGeo = () => { const b = new Clay(); b.add('cyl', '#ff8fb5', [0, .3, 0], [.036, .62, .036]).add('cyl', '#ffffff', [0, .14, 0], [.042, .05, .042]).add('cyl', '#ffffff', [0, .3, 0], [.042, .05, .042]).add('ball', '#ffd24a', [0, -.02, 0], .062); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.add('mid', i % 3 ? '#ffd24a' : '#ffe78a', [sin(a) * .15, .77 + cos(a) * .15, 0], [.052, .052, .045]); } b.add(SHAPES.star, '#ff6f91', [0, .59, .03], .085); return b.build(); };
const ballGeo = () => new THREE.SphereGeometry(1, 40, 28), VERT = 'uniform float uT,uW;varying vec3 vN,vV;varying float vY;void main(){vec3 p=position;float w=sin(p.y*3.1+uT*5.)*.5+sin(p.x*4.3-uT*4.1)*.3+sin(p.z*3.7+uT*3.3)*.3;p*=1.+w*uW;vec4 m=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);vY=normal.y;gl_Position=projectionMatrix*m;}';
/* 비눗방울: 가장자리로 갈수록 무지갯빛이 짙어지고, 창문 모양으로 빛이 맺힌다 */
const FRAG = 'uniform float uT,uG,uA;varying vec3 vN,vV;varying float vY;void main(){vec3 n=normalize(vN),v=normalize(vV);float d=abs(dot(n,v)),f=pow(1.-d,2.1);vec3 c=.5+.5*cos(6.283*(f*1.15+vY*.32+uT*.05+vec3(0.,.33,.67)));c=mix(vec3(.86,.97,1.),c,.62);c=mix(c,vec3(1.,.83,.3),uG*.7);float a=.07+uG*.09+f*.82;vec2 q=n.xy-vec2(-.42,.5);float s=smoothstep(.2,.14,length(q*vec2(1.,1.25)))*step(.02,abs(q.x*.8+q.y*.6))*.9;s+=smoothstep(.09,.05,length(n.xy-vec2(.5,-.52)))*.7;s+=smoothstep(.93,.99,1.-d)*.25;gl_FragColor=vec4(mix(c,vec3(1.),min(1.,s)),min(1.,max(a,s))*uA);}';
export function ball(c) {
  const U = { uT: TIME, uW: { value: .02 }, uG: { value: 0 }, uA: { value: 1 } }, m = new THREE.Mesh(c.G3('tw_ball', ballGeo), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = 5; m.visible = false;
  return Object.assign(m, { set(x, y, z, r, gold = 0, wob = .02, a = 1) { m.visible = r > .01; m.position.set(x, y, z); m.scale.setScalar(max(.01, r)); U.uG.value = gold; U.uW.value = wob; U.uA.value = a; }, free() { m.removeFromParent(); m.material.dispose(); } });
}
/* 노란 띠: 방울 가장자리가 이 안에 들어오면 딱 맞는 크기 */
export function ringOf(c) {
  const U = { uT: TIME, uB: { value: new THREE.Vector2(.86, 1.2) }, uOn: { value: 0 }, uA: { value: 1 } }, m = new THREE.Mesh(c.G3('tw_band', () => new THREE.PlaneGeometry(3, 3)), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uT,uOn,uA;uniform vec2 uB;varying vec2 v;void main(){float r=length(v),e=fwidth(r)*1.2,a=atan(v.y,v.x);float b=smoothstep(uB.x-e,uB.x+e,r)*smoothstep(uB.y+e,uB.y-e,r);float l=max(smoothstep(.022+e,.022,abs(r-uB.x)),smoothstep(.022+e,.022,abs(r-uB.y)))*step(.4,fract(a*2.8648+uT*.35));vec3 c=mix(vec3(1.,.8,.2),vec3(.46,.93,.42),uOn);gl_FragColor=vec4(mix(c,vec3(1.),l),max(b*(.36+.24*uOn),l*.95)*uA);if(gl_FragColor.a<.01)discard;}' })); m.renderOrder = 6; m.visible = false; m.frustumCulled = false;
  return Object.assign(m, { set(p, need, ease, on, cam, a = 1) { m.visible = a > .01; m.position.copy(p); m.quaternion.copy(cam.quaternion); m.scale.setScalar(need); U.uB.value.set(...band(ease)); U.uOn.value = on ? 1 : 0; U.uA.value = a; }, free() { m.removeFromParent(); m.material.dispose(); } });
}
/* 손에 든 막대. q = { x, y, z, a }, 막대 끝(방울이 달리는 곳)의 자리를 out에, 방울이 자라는 쪽을 up에 적는다 */
const E = new THREE.Euler(0, 0, 0, 'YXZ');
export function hold(m, q, big, out, up, tilt = 0) {
  const ca = cos(q.a), sa = sin(q.a), rx = -ca, rz = sa, fw = big ? .4 : .34, sd = big ? .46 : .34, y = q.y + (big ? 1.3 : .72), s = big ? 1 : .8; m.position.set(q.x + sa * fw + rx * sd, y, q.z + ca * fw + rz * sd); E.set(.26 + tilt, q.a, .2); m.quaternion.setFromEuler(E); m.scale.setScalar(s); m.updateMatrix(); out.set(0, .92, 0).applyMatrix4(m.matrix); up.set(0, 1, 0).applyQuaternion(m.quaternion).normalize(); return out;
}
/* 물에 떠 있는 물고기: 등이 물 위로 나오고, 꼬리를 흔들고, 이따금 폴짝 뛴다 */
export const deep = (k, s) => JUNK[k] ? (k === 'boot' ? -.02 : .06) * s : .05 - .36 * POND[k][6].h * s * .12;
export const popAt = (burst, p, r, gold) => { burst(p.x, p.y, p.z, 10 + r * 10 | 0, 'drop', gold ? ['#fff3b8', '#ffd24a', '#ffffff'] : ['#dff4ff', '#ffffff', '#ffd9ec', '#d9f7e4'], 2 + r * 1.6, .1); };
