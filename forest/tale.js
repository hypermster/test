// 이야기책 「꼬마 별 콩이」: 장 목록과 콩이의 모양. 말하는 장면은 quest/tale.js에 있다.
import * as THREE from './vendor/three.module.min.js';
import { Clay, prim, MAT } from './models.js';
// adv = 그 장에서 하는 모험, tip = 이야기 속에서 할 일
export const CHAPTERS = [
  { name: '쿵! 떨어진 별', adv: 'night', tip: '숨은 친구들이 빛 조각을 봤대요. 모두 찾아봐요!', line: '밤하늘에서 이상한 게 떨어졌어요' },
  { name: '구름 위의 낮잠', adv: 'jump', tip: '구름 계단 꼭대기에 빛 조각이 있어요!', line: '빛 조각을 베고 자는 건 누구?' },
  { name: '번쩍번쩍 우승컵', adv: 'kart', tip: '빛 조각이 걸린 경주예요. 신나게 달려요!', line: '저건 우승컵이 아니라 내 다리야!' },
  { name: '비밀의 방에 갇힌 빛', adv: 'room', tip: '자물쇠를 모두 풀고 빛 조각을 꺼내요!', line: '너무 꽁꽁 잠가 버린 고슴도치' },
  { name: '먹구름의 눈물', adv: 'still', tip: '먹구름이 돌아볼 때는 꼼짝 말아요!', line: '마지막 빛이 울고 있어요' },
  { name: '하늘 고래를 타고', adv: 'whale', tip: '고래를 타고 폭풍 너머 콩이네 집으로!', line: '다 같이 노래하면 고래가 온대요' },
];
// 결말 셋. deco = 처음 보면 받는 선물
export const ENDS = {
  sky: { name: '밤하늘의 콩이', line: '그날부터 마을의 밤은 조금 더 환해졌답니다.', deco: 'g_tale1' },
  stay: { name: '우리 마을의 별', line: '그날부터 콩이는 우리 마을에서 함께 살아요.', deco: 'g_tale2' },
  both: { name: '구름 타고 놀러 와', line: '그날부터 콩이는 날마다 구름을 타고 놀러 온답니다.', deco: 'g_tale3' },
};
const G = {}, geo = (k, f) => G[k] ??= f();
// 뾰족한 끝 하나: 밑은 넓고 끝은 동그랗다
const spike = () => geo('spike', () => new Clay().add(new THREE.LatheGeometry([[.27, -.12], [.27, 0], [.215, .13], [.15, .26], [.095, .35], [.05, .395], [0, .41]].map(p => new THREE.Vector2(...p)), 18), '#ffdc62', [0, 0, 0], [1, 1, .84]).build());
// 떨어져 있는 빛 조각: 밑이 동그란 물방울
export const pieceGeo = () => geo('piece', () => new Clay().add(new THREE.LatheGeometry(new THREE.SplineCurve([[0, -.24], [.12, -.215], [.2, -.14], [.23, -.03], [.2, .1], [.14, .22], [.085, .32], [.045, .37], [0, .385]].map(p => new THREE.Vector2(...p))).getPoints(26), 30), '#ffe27a', [0, 0, 0], [1, 1, .84]).build());
let glowT = null; const glow = () => { if (!glowT) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,244,190,1)'); q.addColorStop(.35, 'rgba(255,230,140,.5)'); q.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); const f = g.createLinearGradient(0, 62, 0, 90); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = f; g.fillRect(0, 0, 128, 128); glowT = new THREE.CanvasTexture(c); } return glowT; };
export function halo(s, op = .7) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.scale.setScalar(s); return m; }
// 빛 조각을 찾는 차례: 오른팔, 왼팔, 오른다리, 왼다리, 머리 끝
const AT = [[1, .1, -1.32], [-1, .1, 1.32], [.62, -.72, -2.53], [-.62, -.72, 2.53], [0, 1, 0]];
// 엄마 구름의 꽃 장식
const PIN = [-.33, .6, .56]; const pinGeo = () => geo('pin', () => { const q = new Clay(); for (const [x, y, z, s, a] of [[0, 0, .05, 1, '#ff8fb0'], [-.21, -.06, 0, .78, '#fff3c0'], [.2, -.02, .16, .74, '#c9a8f5']]) { for (let i = 0; i < 5; i++) { const t = i * 1.2566 + x; q.add('ball', a, [x + Math.cos(t) * .1 * s, y + Math.sin(t) * .1 * s, z], [.078 * s, .078 * s, .04 * s]); } q.add('ball', a === '#fff3c0' ? '#ffb04d' : '#ffd24a', [x, y, z + .035 * s], [.05 * s, .05 * s, .035 * s]); } q.add('ball', '#8fcf7a', [-.36, -.1, -.03], [.1, .05, .025], [0, 0, .4]).add('ball', '#8fcf7a', [.34, -.07, .15], [.1, .05, .025], [0, 0, -.5]); return q.build(); });
export const wearPin = m => { const q = new THREE.Mesh(pinGeo(), MAT.soft); q.position.set(...PIN); q.rotation.set(-.35, 0, .3); q.name = 'pin'; m.add(q); };
export function pipMesh(n = 0, wear = '') {
  const g = new THREE.Group(), b = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#a07c2c' }), dull = new THREE.Color('#f0e6cf'), full = new THREE.Color('#ffffff'), Y0 = .46; g.add(b); b.position.y = Y0; mat.userData.pip = true;
  const add = (q, p) => { const m = new THREE.Mesh(q, mat); m.castShadow = true; (p || b).add(m); return m; };
  add(geo('pipB', () => new Clay().add(new THREE.SphereGeometry(1, 28, 20), '#ffe88a', [0, 0, 0], [.46, .45, .4]).build()));
  const face = new THREE.Group(); face.position.y = wear === 'hat' ? .01 : .045; b.add(face);
  const eyes = add(geo('pipE', () => new Clay().pair('ball', '#3a2a33', [.155, 0, .362], [.05, .072, .035]).pair('mini', '#ffffff', [.142, .026, .392], [.018, .022, .012]).build()), face); eyes.position.y = .045; add(geo('pipC', () => new Clay().pair('ball', '#ff9fb4', [.255, -.065, .3], [.07, .045, .04], [0, .6, 0]).build()), face);
  const grin = add(geo('pipM', () => new Clay().add('smile', '#9a4a48', [0, 0, .402], [.078, .07, .07], [0, 0, Math.PI]).build()), face), oh = add(geo('pipO', () => new Clay().add('ball', '#9a4a48', [0, -.025, .384], [.052, .062, .034]).build()), face); grin.position.y = oh.position.y = -.075;
  const limb = AT.map(([x, y, a]) => { const q = new THREE.Group(); q.position.set(x * .31, y * .31, 0); q.rotation.z = a; q.userData.a = a; add(spike(), q); b.add(q); return q; });
  if (wear === 'scarf') add(geo('pipS', () => new Clay().add(new THREE.TorusGeometry(.385, .075, 9, 26), '#ff7f9c', [0, -.22, .01], [1, .9, 1.1], [1.5708, 0, 0]).add('ball', '#ff9db3', [.2, -.24, .36], [.085, .085, .06]).add('box', '#ff7f9c', [.235, -.4, .385], [.13, .26, .05], [-.12, 0, .18]).add('box', '#fff0f3', [.255, -.48, .4], [.135, .05, .055], [-.12, 0, .18]).build()));
  if (wear === 'hat') add(geo('pipH', () => new Clay().add('dome', '#6fa8e8', [0, .235, -.045], [.4, .36, .38], [-.2, 0, 0]).add(new THREE.TorusGeometry(.362, .078, 10, 32), '#ffffff', [0, .262, -.035], [1, .97, .9], [1.3708, 0, 0]).add('ball', '#ffffff', [.23, .53, -.09], [.105, .105, .105]).build()));
  // 엄마 별: 속눈썹, 리본, 진주 목걸이
  if (wear === 'mom') { add(geo('pipL', () => { const q = new Clay(); for (const e of [-1, 1]) for (const [x, y, a] of [[.212, .022, -1.35], [.206, .052, -1]]) q.add('lo', '#3a2a33', [x * e, y, .37], [.012, .034, .012], [0, 0, a * e]); return q.build(); }), face).position.y = .045; add(geo('pipR', () => { const q = new Clay().pair('ball', '#ff8fb0', [.09, 0, 0], [.095, .07, .04], [0, 0, .35]).add('ball', '#ff6f98', [0, 0, .015], [.04, .045, .04]); return q.build(); })).position.set(.17, .36, .27); add(geo('pipN', () => { const q = new Clay(); for (let i = 0; i < 11; i++) { const a = (i - 5) * .21; q.add('lo', i === 5 ? '#ff9fc0' : '#ffffff', [Math.sin(a) * .4, -.25 - Math.cos(a) * .05 + .02, Math.cos(a) * .36], i === 5 ? .042 : .03); } return q.build(); })); }
  const hl = halo(2.6); hl.position.y = Y0; g.add(hl); const P = { g, b, limb, n: 0, t: 0, walk: 0, wave: 0, talk: 0, cry: 0, spin: 0, sq: 0, vh: 0, hop: 0, mat };
  P.set = k => { P.n = k; limb.forEach((q, i) => { q.visible = i < k; }); mat.color.copy(dull).lerp(full, k / 5); mat.emissiveIntensity = .5 + k * .05; hl.material.opacity = .2 + k * .11; hl.scale.setScalar(1.7 + k * .28); }; P.set(n);
  P.jump = (v = 4.4) => { P.vh = v; P.hop = .01; };
  P.step = (dt, mv = 0) => {
    P.t += dt; const t = P.t, S = Math.sin; P.walk += (mv - P.walk) * Math.min(1, dt * 8); P.wave = Math.max(0, P.wave - dt); P.talk = Math.max(0, P.talk - dt); P.spin = Math.max(0, P.spin - dt); if (P.hop > 0) { P.vh -= 15 * dt; P.hop = Math.max(0, P.hop + P.vh * dt); if (!P.hop) { P.vh = 0; P.sq = 1; } } P.sq = Math.max(0, P.sq - dt * 5);
    const legs = P.n > 2 ? .3 : 0, q = 1 - S(P.sq * 3.14) * .14 + S(t * 2.6) * .012 + (P.talk > 0 ? S(t * 19) * .03 : 0); b.position.y = Y0 + legs + P.hop + Math.abs(S(t * 9)) * .1 * P.walk; b.scale.set(2 - q, q, 2 - q); b.rotation.z = P.n < 3 && P.walk > .1 ? b.rotation.z - dt * 7 * P.walk : S(t * 9) * .12 * P.walk + S(t * 1.7) * .03; if (P.n < 3 && P.walk <= .1) b.rotation.z *= .8; b.rotation.y = P.spin > 0 ? b.rotation.y + dt * 12 : b.rotation.y * .86; hl.position.y = b.position.y;
    const w = Math.min(1, P.wave * 3); limb[0].rotation.z = limb[0].userData.a + w * (1.1 + S(t * 16) * .4) + S(t * 2.2) * .06 * (1 - w); limb[1].rotation.z = limb[1].userData.a - (P.clap ? w * (1.1 + S(t * 16) * .4) : 0) - S(t * 2.2 + 1) * .06; const lg = S(t * 9) * .5 * P.walk; limb[2].rotation.x = lg; limb[3].rotation.x = -lg;
    const bl = t % 3.4 < .13 ? .12 : P.cry > 0 ? .3 : 1; eyes.scale.y += (bl - eyes.scale.y) * Math.min(1, dt * 30); oh.visible = P.talk > 0 && S(t * 22) > 0; grin.visible = !oh.visible; grin.rotation.z = P.cry > 0 ? Math.PI : 0; grin.position.y = P.cry > 0 ? -.13 : -.075; P.cry = Math.max(0, P.cry - dt);
  };
  P.free = () => { mat.dispose(); hl.material.dispose(); };
  P.step(.001); return P;
}
