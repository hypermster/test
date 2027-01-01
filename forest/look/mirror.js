// 물에 비친 모습(평면 반사): 물 밑에서 올려다보는 눈으로 한 번 더 작게 그려서 물결로 흔들어 입힌다
import * as THREE from '../vendor/three.module.min.js';
const n = new THREE.Vector3(0, 1, 0), fr = new THREE.Frustum(), vp = new THREE.Matrix4(), ball = new THREE.Sphere(), pl = new THREE.Plane(), c4 = new THREE.Vector4(), q4 = new THREE.Vector4(), p = new THREE.Vector3(), t = new THREE.Vector3();
export function makeMirror({ renderer, scene, asScreen }) {
  const cam = Object.assign(new THREE.PerspectiveCamera(), { userData: { mirror: 1 } }), rt = asScreen(new THREE.WebGLRenderTarget(512, 512, { samples: 0 })); rt.texture.generateMipmaps = false;
  const U = { tMir: { value: rt.texture }, uMir: { value: new THREE.Matrix4() }, uMk: { value: 0 }, uMf: { value: 1 } }; let turn = 0;
  // 물 재질에 비친 그림을 넣는다. at = 물 빛깔을 정한 뒤의 자리
  const wet = (s, wave) => { Object.assign(s.uniforms, U); s.vertexShader = 'uniform mat4 uMir;varying vec4 vMir;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvMir=uMir*modelMatrix*vec4(position,1.);'); s.fragmentShader = 'uniform sampler2D tMir;uniform float uMk,uMf;varying vec4 vMir;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `if(uMk>0.){vec2 w=${wave};vec2 u=vMir.xy/vMir.w+w;vec3 m=texture2D(tMir,u).rgb;m*=m*vec3(.62,.86,1.);float nv=saturate(dot(vec3(0.,1.,0.),normalize((vec4(vViewPosition,0.)*viewMatrix).xyz))),f=.1+.8*pow(1.-nv,2.4);outgoingLight=mix(outgoingLight*(1.-f*.35*uMf),m,min(.7,f)*uMk);}\n#include <opaque_fragment>`); };
  // 반들반들한 바닥: 바닥 위에 얇게 덮는 비침 한 겹. 멀리 비스듬히 볼수록 또렷하다
  const shine = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'uniform mat4 uMir;varying vec4 vMir;varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vMir=uMir*w;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'uniform sampler2D tMir;uniform float uMk;varying vec4 vMir;varying vec3 vW;void main(){if(uMk<=0.)discard;vec2 u=vMir.xy/vMir.w,e=vec2(.0022,.0034);vec3 m=(texture2D(tMir,u).rgb*2.+texture2D(tMir,u+e).rgb+texture2D(tMir,u-e).rgb+texture2D(tMir,u+e*vec2(-1.,1.)).rgb+texture2D(tMir,u+e*vec2(1.,-1.)).rgb)/6.;float nv=abs(normalize(cameraPosition-vW).y);gl_FragColor=vec4(m,min(.62,.16+.6*pow(1.-nv,2.))*uMk);}' });
  const floor = g => { const m = new THREE.Mesh(g, shine); m.userData.geo = 1; m.renderOrder = -1; return m; };
  return {
    U, wet, rt, floor,
    // o = 물(보이는지 알아볼 물건), y = 물 높이, hide = 비추지 않을 것들, fade = 켜고 끌 때 스르르 바뀌는 세기 (0~1)
    draw(main, o, r, y, hide, k = 1, every = 1, far = 70, fade = 1) {
      U.uMk.value = 0; U.uMf.value = fade; if (!o) return false; ball.center.setFromMatrixPosition(o.matrixWorld); ball.radius = r; vp.multiplyMatrices(main.projectionMatrix, main.matrixWorldInverse); if (!fr.setFromProjectionMatrix(vp).intersectsSphere(ball)) return false; p.setFromMatrixPosition(main.matrixWorld); if (p.y < y + .2) return false; U.uMk.value = k * fade; if (turn++ % every) return true;
      cam.fov = main.fov; cam.near = main.near; cam.far = far; cam.aspect = main.aspect; cam.projectionMatrix.copy(main.projectionMatrix); main.getWorldDirection(t).add(p); cam.position.set(p.x, 2 * y - p.y, p.z); cam.up.set(0, -1, 0); t.y = 2 * y - t.y; cam.up.set(0, 1, 0); cam.lookAt(t); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      U.uMir.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      pl.setFromNormalAndCoplanarPoint(n, t.set(0, y + .01, 0)).applyMatrix4(cam.matrixWorldInverse); c4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const P = cam.projectionMatrix, e = P.elements; q4.set((Math.sign(c4.x) + e[8]) / e[0], (Math.sign(c4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c4.multiplyScalar(2 / c4.dot(q4)); e[2] = c4.x; e[6] = c4.y; e[10] = c4.z + 1; e[14] = c4.w; cam.projectionMatrixInverse.copy(P).invert();
      const h = hide.filter(q => q?.visible), s = renderer.shadowMap; o.visible = false; h.forEach(q => q.visible = false); s.autoUpdate = false; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); s.autoUpdate = true; o.visible = true; h.forEach(q => q.visible = true); return true;
    },
    dispose: () => rt.dispose(),
  };
}
