// 뭉게구름: 붓으로 그린 구름 네 장을 하늘 둘레에 세워 두고 아주 천천히 흘려보낸다. 그늘과 빛은 그때그때의 하늘빛으로 물들인다
import * as THREE from '../vendor/three.module.min.js';
export function makeClouds(sky, time) {
  let s = 29; const R = () => (s = s * 16807 % 2147483647) / 2147483647, n = 19, g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), A = new Float32Array(n * 4), B = new Float32Array(n * 2);
  for (let k = 0; k < n; k++) { const far = k < 11, c = far ? k % 2 ? 2 : [0, 1, 0][k % 3] : k % 4, w = far ? 44 + R() * 34 : 26 + R() * 20; A.set([(far ? k / 11 : (k - 11) / 8 + .06) * 6.2832 + R() * .3, far ? 1 + w * .17 + R() * 5 : 27 + R() * 24, w, c], k * 4); B.set([far ? .0011 : .0022 + R() * .001, R() < .5 ? -1 : 1], k * 2); }
  g.setAttribute('at', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('go', new THREE.InstancedBufferAttribute(B, 2)); g.instanceCount = n;
  const tex = { value: null }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { tC: tex, uT: time, uLo: { value: sky.lo }, uHi: { value: sky.hi }, uSun: { value: sky.sun }, uVeil: { value: sky.veil }, uK: sky.wisp },
    vertexShader: `attribute vec4 at;attribute vec2 go;uniform float uT;varying vec2 vU;varying float vY;
    void main(){float a=at.x+uT*go.x,cx=mod(at.w,2.),cy=floor(at.w*.5);vec2 u=uv;if(go.y<0.)u.x=1.-u.x;vU=(vec2(cx,cy)+.004+u*.992)*.5;vec3 o=vec3(sin(a),0.,cos(a)),r=vec3(o.z,0.,-o.x);vec3 p=o*126.+r*position.x*at.z+vec3(0.,at.y+position.y*at.z*.584,0.);vY=p.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);/* 맨 뒤에 붙여서 집과 나무 뒤로 지나가게 */gl_Position.z=gl_Position.w*.99995;}`,
    fragmentShader: `uniform sampler2D tC;uniform vec3 uLo,uHi,uSun,uVeil;uniform float uK;varying vec2 vU;varying float vY;
    void main(){vec4 t=texture2D(tC,vU);if(t.a<.01)discard;float l=smoothstep(.3,1.,t.g);vec3 lo=mix(uHi,uLo,.62)*.98,c=mix(lo*mix(vec3(1.),uVeil,.6),mix(vec3(1.),uSun,.22)*uVeil*1.04,l);float h=smoothstep(-4.,16.,vY);c=mix(uLo,c,.45+.55*h);gl_FragColor=vec4(c,t.a*smoothstep(-6.,5.,vY)*.97*uK);
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -8; o.visible = false; let want = true;
  new THREE.TextureLoader().load('assets/sky/clouds.webp', t => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 2; t.flipY = true; tex.value = t; o.visible = want; });
  return { o, get on() { return want; }, show(v) { if (v === want && (!tex.value || o.visible === v)) return; want = v; o.visible = v && !!tex.value; } };
}
