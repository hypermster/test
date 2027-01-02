import { wideOf } from './quest/kit.js'; import { sizeUp } from './size.js';
import * as THREE from './vendor/three.module.min.js';
import { sharpen, bigAim, bigLand, inStudio } from './coat.js'; import { chat, mouthOf } from './mouth.js';
import { light as lightly, flush, Clay, SHAPES, life, lifeMat, leafMat, MAT, ANIMALS, animalMesh, posed, cloudMesh, smile, mood, snap, ready, tex, PIC, clock, CAST, loaded, need, files, HAIR_COLORS, CLOTH_COLORS, SKINS, LOOKS, heroModel, poseHero, soles, TREES, PROPS, houseGeo, grassGeo, flowerGeo, bedModel, heartTree, DECOS, decoMesh, SNACKS, snackMesh, mesh } from './models.js';
import { PUZZLES, PNAME, SIGN, CRAVE } from './puzzles.js';
import { sfx, music, pace, setSound, wakeSound, onHear, playing, isOwn } from './sound.js'; import { noteGeo } from './town/bandart.js'; import { makeShelf, tuneAt } from './music/shelf.js';
import { ADV, END, MEDAL, load, today } from './quest.js';
import { link, here as inLink, qrSvg } from './dare.js';
import { CHAPTERS, ENDS, pipMesh } from './tale.js';
import { makeVillage } from './village.js';
import { META, KINDS, PALN, defCol, enroll } from './shop/index.js';
import { skin, furnish, litter, prints, near } from './lands.js'; import { THEME, FROST, seasonNow } from './town/season.js'; import { hourNow } from './town/hours.js';
import { WEAR, adorn, holdPose, wearMesh } from './wear.js'; import { backThumb } from './backs.js';
import { makeAlbum } from './album.js'; import { makeGroup } from './town/askalbum.js'; import { makeLook } from './look/index.js'; import { lighten, restore } from './look/less.js';
import { loaves, loafRow } from './bread.js';
import { BUGS, PLACES, PRIZES, bugMesh, found, makeBugs } from './bugs.js';
import { makeClouds } from './look/clouds.js'; import { land, turf, graze, thin, lens } from './lush.js'; import { makeEco, LIKES } from './eco.js'; import { SUNS } from './town/air.js'; import { makePace } from './pace.js'; import { saveShadows, byKind } from './look/cast.js';
import { PETS, petIds, petItem, hasPet, dressPet, goodsOf, kidLook } from './pets.js';
import { SEW, sewn, clothe } from './cloth.js';
import { SECRETS, GROUPS, makeSecrets, secIcon } from './secrets.js'; import { makeDaily } from './daily.js'; import { makePick } from './pick.js';
import { makeHouse, indoorMesh, foodMesh, INDOOR, ROOMKINDS, ITEMS, DISHES, PAPERS, FLOORS, ROOMS } from './house.js';
import { makeTown } from './town/town.js'; import { TRICKS } from './town/tricks.js'; import { heartsOf, heartRow } from './friends.js'; import { LOVES, ITEMS as FOODS } from './shop/food.js'; import { FLIES } from './town/fly.js'; import { makeMuseum } from './town/museum.js'; import { makeFashion } from './town/fashion.js'; import { makeNest } from './town/nest.js'; import { mark, layered } from './town/art.js'; import { POND, JUNK, pondGeo, FISHPRIZE } from './town/fish.js'; import { GEMS, SETS, GEMPRIZE, gemGeo } from './town/gems.js'; import { SHELLS, SHELLSETS, shellGeo, shellPrize, shellKinds } from './town/shells.js'; import { myKite } from './town/kiteart.js'; import { rakeGeo } from './town/leafart.js'; import { cakeGeo, topGeo } from './town/partyart.js'; import { cupGeo } from './town/derbyart.js'; import { CROPS, cropGeo, vegGeo } from './town/farm.js';
import { makeStyle, sample, HOUSES, RIDES, TRAILS, EXTRA } from './style/index.js'; import { PACKS } from './style/packs.js'; import { makeShop } from './style/shop.js';
import { tr, tt, has, lang, LANGS, NOTE, MISS, keep, keepPage, setLang, pickLang, firstLang, chosen } from './lang.js';

const $ = id => document.getElementById(id), rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const icon = (n, c = '') => `<svg class="${c}"><use href="#i-${n}"/></svg>`;

/* ---------- 마을 ---------- */
const SUNNY = { hemi: ['#f0f6ff', '#eddfb6', 1.75], sun: ['#ffe2b0', 2.4], at: [15, 21, 13] };      // 낮은 오후 햇살
export const STAGES = [
  { name: '벚꽃 숲', song: ['forest', 'spring'], animals: ['rabbit', 'deer', 'fox'], snack: 'carrot', trees: ['cherry', 'cherry', 'green'], props: ['rock', 'mushroom', 'stump'], ground: '#6bcd52', ground2: '#38b05a', path: '#f3dba6', out: '#4ab456', sky: '#d6e9fb', high: '#58a8f0', clouds: .8, flowers: ['#ff8fb0', '#ffffff', '#ffd24a'], fall: '#ffc0d4', grass: '#5cbf52', turf: {}, path2: '#e3c287', edge: '#c4ab7a', light: SUNNY, card: '#ff7f9f', beds: ['#ff7f9f', '#ffb347', '#b78cf0'], wither: '#b7a9b8' },
  { name: '여름 바닷가', song: ['beach', 'row'], sea: true, animals: ['cat', 'turtle', 'duck'], snack: 'fish', trees: ['palm', 'palm', 'green'], props: ['shell', 'sandcastle', 'parasol', 'rock'], ground: '#fcecc4', ground2: '#f7e0ab', path: '#f8e4b6', path2: '#efd6a2', edge: '#e3c78f', out: '#2f9fd0', sky: '#bdeafd', high: '#2f9cf0', light: { ...SUNNY, hemi: ['#f4fbff', '#f3d9a4', 1.75] }, shade: '150,108,48', skin: 'sand', isle: ['#6ccb4e', '#3fb055'], turf: { tall: 1.05 }, clouds: .7, step: ['#c79a58', .55], land: { path: 'plank', ring: 'scallop', sea: ['#7fe8d4', '#0f9fc8', '#ffffff'], pool: { k: 'sea', n: 6, r: [1.6, 2.7], wall: true, cols: ['#a6efe2', '#4dbfe0', '#ffffff'], rim: [[.6, '#e6c88c'], [.28, '#d3ae6c']] }, cover: [['scallop', 70, 1, 1.7], ['starfish', 44, 1, 1.5], ['conch', 40, 1, 1.6], ['pebbles', 60, 1, 1.7], ['coral', 26, 1, 1.5]] }, flowers: ['#ff7f7a', '#ffffff', '#ff9fd0'], fall: '#ffffff', grass: '#9ccf6c', card: '#2fa9cc', beds: ['#ff7f7a', '#ffd24a', '#5fc4f0'], wither: '#b5ada6' },
  { name: '단풍 언덕', song: ['dusk', 'susan'], animals: ['squirrel', 'hedgehog', 'bear'], snack: 'acorn', trees: ['maple', 'redmaple', 'maple'], props: ['pumpkin', 'leaves', 'stump', 'mushroom'], ground: '#e6bb44', ground2: '#b3a83c', path: '#f7e0ae', out: '#cf9f3c', sky: '#ffe6c2', high: '#6fb4ee', clouds: .7, flowers: ['#ff8a3c', '#fff1c9', '#e5554f'], fall: '#f58a45', grass: '#d0a83c', turf: {}, path2: '#e8c68a', edge: '#bf9a55', light: { ...SUNNY, hemi: ['#fff3e4', '#ecd9a0', 1.7] }, card: '#e07a2f', beds: ['#ff8a3c', '#e5554f', '#ffd24a'], wither: '#ab9f9d' },
  { name: '눈 마을', song: ['snow', 'jingle'], animals: ['penguin', 'puppy', 'seal'], snack: 'soup', trees: ['pine', 'pine', 'pine'], props: ['snowman', 'igloo', 'gift', 'rock'], ground: '#f4f8fe', ground2: '#dbe8f7', path: '#f6e6cc', path2: '#e2cfb2', edge: '#b9d0ea', out: '#e9f1fb', frost: 1, turf: FROST, sky: '#cfe6fd', high: '#3f93ee', clouds: .6, light: { hemi: ['#eef4ff', '#b8ccee', 1.5], sun: ['#ffe2b8', 2.3], at: [16, 20, 12] }, shade: '84,118,176', skin: 'snow', step: ['#a89a8c', .4], land: { path: 'bank', ring: 'mound', heap: 1, pool: { k: 'ice', n: 5, r: [2, 3.2], cols: ['#d6effc', '#8ec8ee', '#ffffff'], rim: [[.35, '#ffffff']] }, cover: [['berry', 36, 1, 1.5], ['crystal', 34, 1, 1.9], ['snowtuft', 70, .9, 1.5]] }, flowers: ['#7fc8f0', '#ff9fb8', '#c3a5f0'], fall: '#ffffff', grass: '#a5d8d8', card: '#5a8fd6', beds: ['#7fb8f0', '#ff8fb0', '#b79af0'], wither: '#a3a4b3' },
  { name: '사탕 나라', song: ['candy', 'turk'], animals: ['sheep', 'unicorn', 'hamster'], snack: 'jelly', trees: ['cotton', 'lolly', 'cotton2', 'lolly2'], props: ['cane', 'cupcake', 'gumdrop', 'gumdrop'], ground: '#ffcbdf', ground2: '#ffbad4', path: '#fff0d2', path2: '#ffdfb4', edge: '#f5a3c1', out: '#d9c4f7', sky: '#ffe3f3', high: '#b7a6f7', light: { hemi: ['#fff6ff', '#ffc4dd', 1.75], sun: ['#ffeed8', 1.95], at: [14, 25, 10] }, shade: '176,72,128', skin: 'candy', isle: ['#a8e6cd', '#8fdabd'], turf: { tall: .9 }, clouds: .5, land: { path: 'cookie', ring: 'drops', pool: { k: 'milk', n: 5, r: [1.6, 2.6], wall: true, cols: ['#ffe3ec', '#ffa3c1', '#ffffff'], rim: [[.55, '#fff4e2'], [.24, '#efc698']] }, cover: [['marsh', 64, 1, 1.7], ['sweet', 52, 1, 1.6], ['sweet2', 52, 1, 1.6], ['drops', 60, 1, 1.7]] }, flowers: ['#7fd8d0', '#ffd24a', '#ffffff'], fall: '#ffe27a', grass: '#a7e0c4', card: '#a477d8', beds: ['#7fd8d0', '#ff8fb8', '#ffd24a'], wither: '#aaa0b5' },
];
const NEED = [1, 2, 4, 5, 7, 9], R = 45, SIZE = 150;

/* ---------- 저장 ---------- */
const fresh = { knew: {}, stars: 30, open: 1, look: { hair: 'twin', outfit: 'dress', hat: 'none', back: 'none', spark: 'star', face: 'none', pin: 'none', neck: 'none', hand: 'none', ride: 'none', trail: 'none', hairColor: 0, outfitColor: 0, skin: 0 }, own: {}, dex: {}, crown: {}, names: {}, deco: [], store: {}, sound: true, tut: 0, lv: {}, badge: {}, mail: [], seen: {}, adv: {}, end: {}, gift: {}, day: '', path: {}, fence: {}, rank: 1, fresh: {}, bug: {}, loose: [], sec: {}, hats: {}, pets: {}, secTip: 0, room: null, love: {}, book: {}, fish: {}, farm: null, crop: {}, seed: '', songs: {}, tune: '', home: { k: 'tile', c: 0 }, homes: {}, walk: 0, pack: {}, adult: {}, todo: null, tale: { at: 0, pick: {}, end: {}, last: '', read: 0 } };
const KEY = 'forest-rescue-1'; let S = structuredClone(fresh);
window.BOOT?.stage?.(1); let played = false; try { const o = JSON.parse(localStorage.getItem(KEY)); played = !!o; if (o) S = { ...S, ...o, look: { ...S.look, ...o.look } }; } catch { /* 저장소를 못 쓰면 새로 시작 */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...S, deco: S.deco.filter(d => !d.ghost) })); } catch { /* 무시 */ } };
for (const s in WEAR) LOOKS[s] = [...LOOKS[s] || [['none', '없음', 0]], ...Object.entries(WEAR[s]).map(([id, w]) => [id, w.name, w.price, w.lv, w.pack])];
for (const s in EXTRA) LOOKS[s] = Object.entries(EXTRA[s]).map(([id, w]) => [id, w.name, w.price || 0, w.lv, w.pack]);      // 탈것과 발자국도 옷장에서 고른다
const TABS = { outfit: '옷', hair: '머리', hat: '모자', pin: '머리핀', face: '얼굴', neck: '목', hand: '손', back: '등', ride: '탈것', trail: '발자국', spark: '반짝이' };
const DOING = { outfit: '입는 중', hat: '쓰는 중', face: '쓰는 중', hand: '드는 중', back: '메는 중', spark: '쓰는 중', ride: '타는 중' };
keep(CHAPTERS, ENDS, STAGES, LOOKS, WEAR, DECOS, KINDS, PALN, BUGS, ANIMALS, SNACKS, PNAME, CRAVE, ADV, END, MEDAL, TABS, DOING, PETS, SECRETS, GROUPS, INDOOR, ROOMKINDS, ITEMS, DISHES, PAPERS, FLOORS, ROOMS, HOUSES, RIDES, TRAILS, PACKS); keepPage(document.body); const kana = !played && !chosen(); await setLang(firstLang(played));
/* 마을을 짓는 동안 친구들과 마음 나무의 모양·그림을 미리 받아 둔다. 다 지은 뒤에야 받기 시작하면 (모양 → 그림 → 나머지 모양 차례로) 그만큼 늦게 열린다. 사전을 다 받은 다음에 시작해서 사전이 늦어지지 않게 한다 */
{ const L = [...Object.keys(ANIMALS), 'tree']; need(L); L.forEach(k => tex(k)); }
const dot = l => l.map(x => x + (/^j/.test(lang()) ? '。' : '.')).join(' ');   // 단서 여러 개를 문장으로 잇는다
const slotOf = (slot, id) => LOOKS[slot].find(x => x[0] === id), owned = (slot, id) => { const q = slotOf(slot, id); return q[4] ? !!S.pack[q[4]] : q[2] === 0 || S.own[slot + ':' + id]; }, colsOf = (slot, id) => (WEAR[slot] || EXTRA[slot])?.[id]?.cols;
function addStars(n) { S.stars += n; if (n > 0) quest('star', n); $('nStar').textContent = $('sStar').textContent = S.stars; }

/* ---------- 화면 ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { const s = tr('이 브라우저에서는 3D 화면을 열 수 없어요. 다른 브라우저로 열어 주세요.'); if (window.BOOT?.fail) { window.BOOT.note = String(e.message || e).slice(0, 90); window.BOOT.fail('gl', s); } else $('fadeT').textContent = s; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#fff', 40, 78);
const cam = new THREE.PerspectiveCamera(34, 1, .5, 160);
const hemi = new THREE.HemisphereLight('#ffffff', '#e6c6d2', 1.85), sun = new THREE.DirectionalLight('#ffeccf', 1.9);
sun.castShadow = true; sun.shadow.mapSize.set(1600, 1600); Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 70 }); sun.shadow.bias = -.0008; sun.shadow.normalBias = .04;
scene.add(hemi, sun, sun.target);
enroll(); const LOOK = makeLook({ renderer, scene, cam, sun, hemi }), SHADE = saveShadows(renderer, sun); renderer.setOpaqueSort(byKind); LOOK.eye = life.uPeek; const ECO = makeEco({ renderer, scene });      /* 풀이 자랄 자리 살피기 (eco.js) */ if (LOOK.bounce) { LOOK.bounce.still.push(life.uCloud); LOOK.bounce.wake = life.uSpots; }
let W = 1, H = 1, ratio = Math.min(devicePixelRatio || 1, 2), cap = 9, stale = false, close = false;
// 옷장처럼 가까이 보는 화면에서는 휴대폰 화면만큼 촘촘하게 그린다 (느린 휴대폰은 그대로)
// 큰 모니터: 화면이 넓을수록 한 장면에 칠할 점이 많아진다 (2560×1440은 휴대폰의 세 배, 5K 모니터는 열 배). 컴퓨터 모니터는 점 하나가 화면의 점 하나라서
// 해상도를 낮추던 단계(pace.js)가 아무 일도 하지 못했다. 그림 단계마다 점의 수에도 한도를 둔다: 단계가 내려가면 4K → 1440p → 1080p → 900p → 750p만큼만 그려서
// 화면에 맞게 늘린다. 글자와 단추는 따로 그리므로 늘 또렷하다. 휴대폰과 11인치까지의 태블릿은 이 한도에 닿지 않는다
const DOTS = r => r > 2 ? 8.3e6 : r > 1.5 ? 3.69e6 : r > 1.25 ? 2.08e6 : r > 1.05 ? 1.45e6 : 1e6;
const crisp = () => Math.min(close ? Math.min(devicePixelRatio || 1, 2.6) : ratio, Math.sqrt(DOTS(close ? 9 : cap) / (W * H)));
// 아이폰은 주소창이 나타나거나 돌릴 때 innerHeight가 늦게 바뀌므로, 화면에 실제로 놓인 크기를 잰다
function resize() { stale = false; const c = renderer.domElement; W = c.clientWidth || innerWidth; H = c.clientHeight || innerHeight; renderer.setPixelRatio(crisp()); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
const newSize = () => { const c = renderer.domElement; stale ||= c.clientWidth !== W || c.clientHeight !== H; };
new ResizeObserver(newSize).observe(renderer.domElement); for (const n of ['resize', 'orientationchange', 'pageshow']) addEventListener(n, () => { newSize(); setTimeout(newSize, 350); }); resize();
// 아이폰: 두 손가락으로 쪽이 커지거나, 글자판을 닫은 뒤 쪽이 밀려 있지 않게
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
addEventListener('focusout', () => setTimeout(() => scrollTo(0, 0), 60));

let world = new THREE.Group(); scene.add(world);
let __fast = false, mode = 'boot', G = null, T = 0, paused = false;
const hero = { x: 0, z: 6, a: 0, sp: 0, throwT: 0, m: null };
const trail = [];
let costume = null;      // 패션쇼에서 빌려 입은 차림
function dress() { let L = costume || (sheet === 'closet' ? { ...S.look, ...tryOn } : S.look); const old = hero.m, lack = files(L), full = () => loaded(lack) && lack.every(k => tex(k).userData.ok); if (!full()) { need(lack).then(() => Promise.all(lack.map(k => tex(k).userData.wait))).then(() => full() && dress()); if (old) return; L = { skin: L.skin }; }      // 옷이 아직 오는 중이면 입던 옷 그대로
  if (old) { scene.remove(old.g); old.m.geometry.dispose(); old.g.traverse(o => { if (o.userData.worn) o.material.dispose(); }); freeBones(old.m); } const me = hero.m = heroModel(L); adorn(me, L); me.g.scale.setScalar(1.2); scene.add(me.g); if (me.wait) me.wait.then(ok => { if (ok && hero.m === me) dress(); }); }

/* ---------- 반짝이 알갱이 ---------- */
const FX = {}, _o = new THREE.Object3D(), _c = new THREE.Color();
const leafG = new THREE.CircleGeometry(1, 9); leafG.scale(1.25, .72, 1); leafG.translate(.3, 0, 0);      // 나뭇잎·꽃잎 한 장
/* bead = 튀는 물방울 (splash와 drip만 쓴다): 물 구슬처럼 가운데는 밝고 가장자리는 짙으며 (비눗방울과 반대), 해 쪽에는 반짝임이, 해 반대쪽 안에는 모인 빛이 맺힌다. 날아가는 쪽으로 길쭉해진다.
   drop은 방울·물감·눈 조각처럼 여러 놀이가 같이 쓰므로 그대로 둔다 */
function glassy(m) {
  m.defines = { G_WET: '' }; m.emissiveIntensity = .04; m.transparent = true; m.depthWrite = false;
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{vec3 bV=normalize(vViewPosition);float bn=1.-abs(dot(normal,bV)),br=bn*bn,bk=0.;
#if NUM_DIR_LIGHTS>0
bk=max(0.,-dot(normal,directionalLights[0].direction)-.25);bk*=bk;
#endif
outgoingLight=mix(outgoingLight,outgoingLight*vec3(.42,.68,.8),br*.75)+vec3(.9,1.,1.)*(bk*.85);diffuseColor.a*=clamp(.8+br*.2,0.,1.);}
#include <opaque_fragment>`); };
}
for (const [k, g] of Object.entries({ ...SHAPES, drop: new THREE.SphereGeometry(1, 8, 6), note: noteGeo(), notes: noteGeo(1), puff: new THREE.SphereGeometry(1, 10, 7), leaf: leafG, bead: new THREE.SphereGeometry(1, 10, 8) })) {
  const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ emissive: '#fff', emissiveIntensity: .18, side: k === 'leaf' ? THREE.DoubleSide : THREE.FrontSide }), 90); m.visible = false; if (k === 'bead') glassy(m.material);
  m.frustumCulled = false; m.setColorAt(0, _c.set('#fff')); for (let i = 0; i < 90; i++) m.setMatrixAt(i, _o.matrix.makeScale(0, 0, 0)); scene.add(m); FX[k] = { m, list: [] };
}
function burst(x, y, z, n, shape = 'star', cols = ['#ffd24a', '#ff8fb0', '#8fd8f0'], pow = 4, size = .2, o) {
  const f = FX[shape], fly = shape === 'leaf' ? 3.2 : shape === 'puff' ? 2.4 : 9; for (let i = 0; i < n; i++) { if (f.list.length >= 90) f.list.shift(); const a = rnd(6.283), v = rnd(.3, 1) * pow; f.list.push({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(.6, 1.4) * pow, r: rnd(6), s: size * rnd(.7, 1.3), t: 0, l: (o?.l || (fly < 4 ? 1.5 : 1)) * rnd(.7, 1.3), c: pick(cols), g: o?.g ?? fly, sp: fly < 3 }); }
}
/* 튀는 물방울 하나: 날아가는 쪽으로 길쭉해지고 (부피는 그대로), 물에 닿으면 미끄러지지 않고 그 자리에서 스러진다. 물에 떨어진 방울(p.wet)은 작은 물결 고리를 남긴다 */
const _dv = new THREE.Vector3(), _dup = new THREE.Vector3(0, 1, 0);
function wetDrop(p) {
  const v = Math.hypot(p.vx, p.vy, p.vz);
  if (p.g > 0 && p.vy < 0 && p.y <= p.fl + 1e-4) { _o.position.y = p.y = p.fl; p.l = Math.min(p.l, p.t + .08); p.vx = p.vy = p.vz = p.g = 0; if (p.wet) { LOOK.water.ring(p.x, p.z, p.wet, true); p.wet = 0; } return; }
  if (v > .5) { const e = Math.min(2.4, 1 + v * .2), s = _o.scale.x, k = 1 / Math.sqrt(e); _o.quaternion.setFromUnitVectors(_dup, _dv.set(p.vx, p.vy, p.vz).multiplyScalar(1 / v)); _o.scale.set(s * k, s * e, s * k); }
}
/* 퐁당: 왕관처럼 둥글게 튀어 오르는 물방울과, 조금 뒤에 가운데에서 솟는 물기둥 방울. 진짜처럼 포물선으로 날아 물에 닿으면 스러진다.
   y = 물의 높이, k = 세기 (0.4 톡 ~ 0.75 물고기 ~ 1.5 풍덩), ring = 떨어진 방울이 남기는 작은 고리의 세기 (0 = 없음) */
function splash(x, y, z, k = 1, ring = 0, cols = ['#a9e3ef', '#d9f5fa', '#8ad6e6', '#c3eef6']) {
  if (!LOOK.water.on[2]) return; const f = FX.bead, q = Math.sqrt(k), n = Math.round(3 + 13 * k), a0 = rnd(6.283), big = .72 + .28 * k, put = (o, i) => { if (f.list.length >= 90) f.list.shift(); f.list.push({ y: y + .03, r: 0, l: 1.7, g: 9.8, c: pick(cols), fl: y, wet: i % 3 ? 0 : ring, ...o }); };
  for (let i = 0; i < n; i++) { const a = a0 + (i + rnd(-.3, .3)) / n * 6.283, up = rnd(.95, 1.25), v = rnd(2.1, 3.3) * q, h = Math.cos(up) * v, r = rnd(.05, .16) * q; put({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, vx: Math.cos(a) * h, vz: Math.sin(a) * h, vy: Math.sin(up) * v, s: (i % 4 ? rnd(.02, .033) : rnd(.036, .047)) * big, t: 0 }, i); }
  for (let i = 0, m = Math.round(.6 + 2 * k); i < m; i++) put({ x: x + rnd(-.03, .03), z: z + rnd(-.03, .03), vx: rnd(-.25, .25), vz: rnd(-.25, .25), vy: rnd(3, 4.4) * q * (1 - i * .16), s: rnd(.034, .05) * big, t: -.07 - i * .035 }, 1);
}
/* 똑: 위에서 떨어지는 물방울 하나. fl = 닿을 물의 높이, ring = 닿은 자리에 남기는 고리의 세기 */
function drip(x, y, z, fl = .05, ring = 0, c = '#b5e8f2') { const f = FX.bead; if (!LOOK.water.on[2]) return; if (f.list.length >= 90) f.list.shift(); f.list.push({ x, y, z, vx: rnd(-.15, .15), vy: rnd(-.2, .3), vz: rnd(-.15, .15), r: 0, s: rnd(.018, .03), t: 0, l: 2, g: 9.8, c, fl, wet: ring }); }
function stepFx(dt) {
  for (const f of Object.values(FX)) {
    f.list = f.list.filter(p => (p.t += dt) < p.l); f.m.visible = f.list.length > 0; if (!f.m.visible && !f.n) continue;
    for (let i = 0; i < 90; i++) { const p = f.list[i]; if (p && p.t < 0) _o.scale.setScalar(0); else if (p) { p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt + (f === FX.bead ? .5 * p.g * dt * dt : 0) /* 물방울은 화면을 1초에 몇 번 그리든 똑같은 포물선을 그린다 */; if (mode !== 'adv') p.y = Math.max(.05, p.y); p.z += p.vz * dt; _o.position.set(p.x, p.y, p.z); _o.rotation.set(-.6 + (f === FX.leaf ? Math.sin(p.r + p.t * 5) : 0), 0, p.r + p.t * 3); if (f === FX.note || f === FX.notes) _o.rotation.set(-.2, Math.sin(p.r + p.t * 4) * .5, Math.sin(p.r * 2 + p.t * 5) * .22); if (f === FX.leaf) { p.vx *= .985; p.vz *= .985; } _o.scale.setScalar(p.s * Math.min(1, (p.l - p.t) * 3) * (p.sp ? .6 + p.t : 1)); if (f === FX.bead) wetDrop(p); f.m.setColorAt(i, _c.set(p.c)); } else { if (i >= (f.n ?? 90)) break; _o.scale.setScalar(0); } _o.updateMatrix(); f.m.setMatrixAt(i, _o.matrix); }
    f.n = f.list.length; f.m.instanceMatrix.needsUpdate = true; f.m.instanceColor.needsUpdate = true;
  }
}
// 어두운 극장에서는 알갱이가 잿빛이 되지 않게 색종이처럼 제 색으로 보인다
function paperFx(on) { for (const f of Object.values(FX)) { f.lit ??= f.m.material; if (on) f.paper ??= new THREE.MeshBasicMaterial({ side: f.lit.side }); f.m.material = on ? f.paper : f.lit; } }
// 떨어지는 꽃잎·눈
const FALL = 70, fall = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshLambertMaterial({ emissive: '#fff', emissiveIntensity: .15 }), FALL); fall.frustumCulled = false; const leafy = L => { for (let i = 0; i < FALL; i++) fall.setColorAt(i, new THREE.Color(L[i % L.length])); fall.instanceColor.needsUpdate = true; }; leafy(['#ffffff']); scene.add(fall);
const flakes = Array.from({ length: FALL }, () => ({ x: rnd(36), y: rnd(11), z: rnd(30), s: rnd(.6, 1.4), p: rnd(6) }));
function stepFall(dt, cx, cz) { flakes.forEach((f, i) => { f.y -= dt * f.s; if (f.y < 0) f.y += 11; const x = f.x + Math.sin(T + f.p) * .8, w = (v, c, s) => c + ((v - c) % s + s * 1.5) % s - s / 2; _o.position.set(w(x, cx, 36), f.y + (mode === 'adv' ? look.y - 4 : 0), w(f.z, cz, 30)); _o.rotation.set(T * f.s, f.p, T); _o.scale.set(.1 * f.s, .035, .075 * f.s); if (_o.position.distanceToSquared(cam.position) < 42) _o.scale.setScalar(0); _o.updateMatrix(); fall.setMatrixAt(i, _o.matrix); }); fall.instanceMatrix.needsUpdate = true; }

/* ---------- 세계 만들기 ---------- */
const freeBones = o => { if (o.isSkinnedMesh) { o.skeleton.dispose(); o.userData.coat?.dispose(); } };       // 뼈 자리표와 껍질 재질도 치운다
const sweep = root => root.traverse(o => { freeBones(o); if (o.isInstancedMesh) { o.dispose(); } if (o.userData.worn) o.material.dispose(); if (o.userData.geo) o.geometry.dispose(); if (o.userData.own) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } });
function clearWorld() { LOOK.pool = null; LOOK.bounce?.want(); ECO.drop(); $('place').classList.remove('on'); if (hero.m) hero.m.g.rotation.x = 0; TW.stop(); if ((HS.live || DR.live || MU.live || FA.live) && sheet !== null) closeSheet(); HS.leave(); DR.leave(); MU.leave(); FA.leave(); sweep(world); world.traverse(o => o.geometry?.dispose()); restore(); flush(); scene.remove(world); world = new THREE.Group(); scene.add(world); $('tags').textContent = ''; for (const f of Object.values(FX)) f.list = []; }
// 풀밭 땅: 짙은 풀빛과 밝은 풀빛이 커다랗고 부드러운 얼룩으로 섞인다
function meadow(g, P, N, k) {
  const A = new THREE.Color(P.ground), B = new THREE.Color(P.ground2), T = new THREE.Color(), rgba = (c, a) => `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},${a})`; A.convertLinearToSRGB(); B.convertLinearToSRGB();
  const puff = (x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgba(c, a)); q.addColorStop(.5, rgba(c, a * .6)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }, n = Math.round((N / k) ** 2 / 34);
  for (let i = 0; i < n; i++) { const j = i % 4; T.copy(j === 0 ? A : B); if (j === 1) T.setRGB(B.r * .8, B.g * .93, B.b * .98); if (j === 2) T.setRGB(Math.min(1, A.r * 1.1), Math.min(1, A.g * 1.04), A.b * .82); puff(rnd(N), rnd(N), rnd(2.4, 7) * k, T, rnd(.2, .5)); }
}
// 흙길: 가운데는 고운 모래빛, 가장자리는 풀 속으로 스르르 사라진다
function trail2(g, k, u, paths, spots, way, edge, mid, white) {
  const step = (w, col, a) => { g.globalAlpha = a; g.strokeStyle = g.fillStyle = col; way(g, k, u, w); }; for (let i = 0; i < 9; i++) step(3.9 - i * .13, edge, .13); for (let i = 0; i < 6; i++) step(2.8 - i * .24, mid, .2);
  const dab = (x, z, r, col, a) => { const X = u(x), Y = u(z), R = r * k, q = g.createRadialGradient(X, Y, 0, X, Y, R); q.addColorStop(0, col); q.addColorStop(1, col + '00'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(X - R, Y - R, 2 * R, 2 * R); }, fleck = (x, z) => { g.globalAlpha = rnd(.12, .4); g.fillStyle = pick([edge, edge, '#b58f5c', '#fff6df']); g.beginPath(); g.ellipse(u(x), u(z), rnd(.03, .09) * k, rnd(.02, .06) * k, rnd(3), 0, 7); g.fill(); };
  for (const p of paths) { const L = Math.hypot(p[4] - p[0], p[5] - p[1]) + 1, at = t => { const s = 1 - t; return [s * s * p[0] + 2 * s * t * p[2] + t * t * p[4], s * s * p[1] + 2 * s * t * p[3] + t * t * p[5]]; }; for (let i = 0; i < L * 3; i++) { const [x, z] = at(Math.random()), a = rnd(6.28), q = rnd(.9, 1.75); dab(x + Math.cos(a) * q, z + Math.sin(a) * q, rnd(.25, .7), i % 3 ? edge : mid, rnd(.16, .42)); } for (let i = 0; i < L * 9; i++) { const [x, z] = at(Math.random()), a = rnd(6.28), q = rnd(1.4); fleck(x + Math.cos(a) * q, z + Math.sin(a) * q); } /* 겨울: 길가에서 밀려온 눈과 군데군데 남은 눈 */ if (white) for (let i = 0; i < L * 7; i++) { const [x, z] = at(Math.random()), a = rnd(6.28), far = i % 4, q = far ? rnd(1.35, 2.1) : rnd(1.2); dab(x + Math.cos(a) * q, z + Math.sin(a) * q, far ? rnd(.25, .75) : rnd(.15, .45), white, far ? rnd(.35, .8) : rnd(.2, .5)); } }
  for (const s of spots) { for (let i = 0; i < s.r * 14; i++) { const a = rnd(6.28), q = s.r + rnd(-.4, .55); dab(s.x + Math.cos(a) * q, s.z + Math.sin(a) * q, rnd(.25, .7), i % 3 ? edge : mid, rnd(.16, .42)); } for (let i = 0; i < s.r * 40; i++) { const a = rnd(6.28), q = Math.sqrt(Math.random()) * s.r; fleck(s.x + Math.cos(a) * q, s.z + Math.sin(a) * q); } if (white) for (let i = 0; i < s.r * 26; i++) { const a = rnd(6.28), far = i % 3, q = far ? s.r + rnd(-.35, .5) : Math.sqrt(Math.random()) * s.r * .8; dab(s.x + Math.cos(a) * q, s.z + Math.sin(a) * q, far ? rnd(.25, .75) : rnd(.15, .5), white, far ? rnd(.35, .8) : rnd(.15, .45)); } } g.globalAlpha = 1;
}
function ground(P, paths, spots, r, N = 1024, Q = 512, sea = null) {
  const Z = land.size = 2 * (r + 14), c = document.createElement('canvas'), g = c.getContext('2d'), k = N / Z, u = v => (v / Z + .5) * N; c.width = c.height = N;
  g.fillStyle = P.out; g.fillRect(0, 0, N, N);
  const blob = (rad, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 80; i++) { const a = i / 80 * 6.2832, q = (rad + Math.sin(a * 5) * 1.3 + Math.sin(a * 9 + 2) * .8) * k; g.lineTo(N / 2 + Math.cos(a) * q, N / 2 + Math.sin(a) * q); } g.fill(); };
  if (P.sea) { blob(r + 6.5, '#8fe0ea'); blob(r + 4.8, '#ffffff'); blob(r + 4.2, P.ground); } else blob(r + 5, P.ground);
  g.save(); g.beginPath(); g.arc(N / 2, N / 2, (r + 3) * k, 0, 7); g.clip();
  const soft = P.frost || P.turf && !P.skin; if (soft) meadow(g, P, N, k); else for (let i = 0; i < 150 * (N / 1024) ** 2; i++) { g.fillStyle = i % 3 ? P.ground2 : P.ground; g.globalAlpha = .3; g.beginPath(); g.ellipse(rnd(N), rnd(N), rnd(.8, 3.4) * k, rnd(.6, 2) * k, rnd(3), 0, 7); g.fill(); }
  g.globalAlpha = 1; g.lineCap = 'round'; g.lineJoin = 'round';
  /* 바다와 모래밭 (우리 마을 북동쪽): 물가에서 sand 미터까지는 모래, 그 너머는 바다 밑. 풀밭과 만나는 끝은 길처럼 스르르 번지게 여러 겹으로 칠한다 */
  const coast = (e, k, u, off, dune = 0) => { e.beginPath(); for (let i = 0; i <= 200; i++) { const a = sea.a0 + (sea.a1 - sea.a0) * i / 200, d = sea.edge(a) + off + dune * sea.dune(a); e.lineTo(u(sea.x + Math.sin(a) * d), u(sea.z + Math.cos(a) * d)); } for (const a of [sea.a1, sea.a0]) e.lineTo(u(sea.x + Math.sin(a) * 12), u(sea.z + Math.cos(a) * 12)); e.closePath(); e.fill(); };
  if (sea) { g.restore(); const S = P.beach || ['#f6e6b8', '#fdf3d3', '#ecd7a0', '#d9c38f', '#bfe6d6', '#7fd2d8'];
    for (let i = 0; i < 9; i++) { g.globalAlpha = .17; g.fillStyle = S[0]; coast(g, k, u, sea.sand + 1.1 - i * .26, 1); } g.globalAlpha = 1; g.fillStyle = S[0]; coast(g, k, u, sea.sand - 1.3, 1);
    /* 모래의 얼룩: 밝은 곳과 조금 어두운 곳, 물가로 갈수록 젖은 빛 */ for (let i = 0; i < 420; i++) { const a = sea.a0 + (sea.a1 - sea.a0) * Math.random(), d = sea.edge(a) + rnd(-.5, sea.sand - 1.6), x = sea.x + Math.sin(a) * d, z = sea.z + Math.cos(a) * d, R = rnd(.6, 2.2) * k, X = u(x), Y = u(z); if (Math.hypot(x, z) > r + 12) continue; const q = g.createRadialGradient(X, Y, 0, X, Y, R), col = i % 3 ? S[1] : S[2]; q.addColorStop(0, col); q.addColorStop(1, col + '00'); g.globalAlpha = rnd(.25, .6); g.fillStyle = q; g.fillRect(X - R, Y - R, 2 * R, 2 * R); }
    for (let i = 0; i < 7; i++) { g.globalAlpha = .2; g.fillStyle = S[3]; coast(g, k, u, 1.9 - i * .3); } for (let i = 0; i < 6; i++) { g.globalAlpha = .3; g.fillStyle = S[4]; coast(g, k, u, -.6 - i * .5); } for (let i = 0; i < 6; i++) { g.globalAlpha = .3; g.fillStyle = S[5]; coast(g, k, u, -4 - i * 1.4); } g.globalAlpha = 1;
    g.save(); g.beginPath(); g.arc(N / 2, N / 2, (r + 3) * k, 0, 7); g.clip(); }
  const way = (g, k, u, w) => { g.lineWidth = w * k; for (const p of paths) { g.beginPath(); g.moveTo(u(p[0]), u(p[1])); g.quadraticCurveTo(u(p[2]), u(p[3]), u(p[4]), u(p[5])); g.stroke(); } for (const s of spots) { g.beginPath(); g.arc(u(s.x), u(s.z), (s.r + w - 2.7) * k, 0, 7); g.fill(); } };
  if (soft) { const e = P.path2 || P.path; trail2(g, k, u, paths, spots, way, e, P.path, P.frost && P.ground); } else for (const [w, col] of P.path2 ? [[3.3, P.edge], [3, P.path2], [2.6, P.path]] : [[3.4, P.ground2], [2.7, P.path]]) { g.strokeStyle = g.fillStyle = col; way(g, k, u, w); }
  if (P.path2 && !soft) { g.globalCompositeOperation = 'source-atop'; const dirt = (x, z) => { const a = rnd(6.28), q = rnd(1.35); g.globalAlpha = rnd(.12, .4); g.fillStyle = pick([P.path2, P.path2, P.edge, '#fffaf0']); g.beginPath(); g.ellipse(u(x + Math.cos(a) * q), u(z + Math.sin(a) * q), rnd(.03, .11) * k, rnd(.03, .08) * k, rnd(3), 0, 7); g.fill(); }; for (const p of paths) for (let i = 0; i < 420; i++) { const t = Math.random(), s = 1 - t; dirt(s * s * p[0] + 2 * s * t * p[2] + t * t * p[4], s * s * p[1] + 2 * s * t * p[3] + t * t * p[5]); } for (const s of spots) for (let i = 0; i < 120; i++) { const a = rnd(6.28), q = Math.sqrt(Math.random()) * s.r; dirt(s.x + Math.cos(a) * q, s.z + Math.sin(a) * q); } g.globalAlpha = 1; }
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; /* 땅이 넓은 곳(큰 마을)에서는 바닥 판도 그만큼 넓힌다 */ const W = Math.max(SIZE, Z + 30); t.repeat.set(W / Z, W / Z); t.offset.set(.5 - W / Z / 2, .5 - W / Z / 2);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, W), lifeMat({ map: t, skin: skin(P.skin) })); m.rotation.x = -Math.PI / 2; m.position.y = -(P.low || 0); m.receiveShadow = true; m.userData.own = true; world.add(m);
  Object.assign(land, { map: t, g, k, u, m: null, holes: [], cut: [], open: null });
  if (!P.turf && !P.skin) return; const M = document.createElement('canvas'), h = M.getContext('2d'), q = Q / Z, v = x => (x / Z + .5) * Q; M.width = M.height = Q; h.fillStyle = '#000'; h.fillRect(0, 0, Q, Q);
  h.fillStyle = P.isle || !P.turf ? '#0f0' : '#fff'; h.beginPath(); h.arc(Q / 2, Q / 2, (r + 9) * q, 0, 7); h.fill(); h.lineCap = 'round'; for (const [w, col] of soft ? [[3.7, '#e4e4e4'], [3.45, '#c4c4c4'], [3.2, '#9c9c9c'], [2.95, '#707070'], [2.7, '#444'], [2.45, '#1c1c1c'], [2.2, '#000']] : [[3.1, '#888'], [2.75, '#000']]) { h.strokeStyle = h.fillStyle = col; way(h, q, v, w); }
  if (sea) ['#e4e4e4', '#c4c4c4', '#9c9c9c', '#707070', '#444', '#1c1c1c', '#000'].forEach((col, i) => { h.fillStyle = col; coast(h, q, v, sea.sand + .9 - i * .3, 1); });
  land.base = document.createElement('canvas'); land.base.width = land.base.height = Q; land.base.getContext('2d').drawImage(M, 0, 0); land.hole = (x, z, r) => { h.fillStyle = '#000'; h.beginPath(); h.arc(v(x), v(z), r * q, 0, 7); h.fill(); };
  land.open = holes => { if (holes) land.cut = holes; h.globalCompositeOperation = 'copy'; h.drawImage(land.base, 0, 0); h.globalCompositeOperation = 'source-over'; for (const o of land.holes) land.hole(o.x, o.z, o.r); for (const o of land.cut) land.hole(o.x, o.z, o.r); if (land.mask) land.mask.needsUpdate = true; };
  land.mask?.dispose(); land.mask = new THREE.CanvasTexture(M); land.mask.generateMipmaps = false; land.mask.minFilter = THREE.LinearFilter; if (P.turf) { const q = turf(world, P.turf); if (P.low) { q.position.y = -P.low; q.updateMatrix(); } }
  // 풀이 나는 자리: 나무 둘레에만 풀밭을 만든다 (모래나 크림 땅)
  land.isle = (x, z, r) => { const w = land.base.getContext('2d'), blob = (e, s, K, V) => { e.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * 6.2832, d = r * s * (1 + .1 * Math.sin(a * 3 + x) + .07 * Math.sin(a * 5 + z)); e.lineTo(V(x + Math.cos(a) * d), V(z + Math.sin(a) * d)); } e.fill(); }; w.fillStyle = '#a00'; blob(w, 1, q, v); w.fillStyle = '#f00'; blob(w, .84, q, v); g.fillStyle = P.isle[1]; blob(g, 1.03, k, u); g.fillStyle = P.isle[0]; blob(g, .86, k, u); };
}
// 나무나 집 발치에 부드러운 그늘을 그려 넣고, 그 자리의 풀을 비운다
function settle(list, col = '52,74,40') { const { g, k, u } = land; for (const [x, z, r, hole, a = .34] of list) { const q = g.createRadialGradient(u(x), u(z), 0, u(x), u(z), r * k); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(.45, `rgba(${col},${a * .62})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(u(x - r), u(z - r), 2 * r * k, 2 * r * k); if (hole) land.holes.push({ x, z, r: hole }); } land.map.needsUpdate = true; land.open?.(); }
// 같은 모양을 구역별로 묶어 그려서 휴대폰에서도 가볍게
function scatter(geo, mat, list, shadow) {
  mat = leafMat(geo, mat);
  const cells = {}; for (const p of list) (cells[Math.floor(p.x / 26) + ',' + Math.floor(p.z / 26)] ??= []).push(p);
  for (const c of Object.values(cells)) { const m = new THREE.InstancedMesh(geo, mat, c.length); c.forEach((p, i) => { _o.position.set(p.x, p.y || 0, p.z); _o.rotation.set(0, p.a ??= rnd(6.28), 0); p.m = m; p.i = i; _o.scale.setScalar(p.s || 1); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); }); m.castShadow = shadow; if (shadow) lightly(m); m.computeBoundingSphere(); if (mat === MAT.flower || mat === MAT.grass) m.boundingSphere.radius += 1; m.matrixAutoUpdate = false; world.add(m); }
}
// 하늘: 땅 가까이는 밝고 위로 갈수록 파란 큰 공. 구름은 둥근 덩어리 몇 개
const dome = new THREE.Mesh(new THREE.SphereGeometry(140, 24, 14, 0, 6.2832, 0, 1.75), LOOK.dome); dome.renderOrder = -9; dome.frustumCulled = false; dome.visible = false; scene.add(dome);
const wisps = makeClouds(LOOK.sky, LOOK.time); dome.add(wisps.o);
function skyOf(P) { dome.visible = !!P.light; wisps.show(!P.band); LOOK.light(P.sky, P.high || '#7cc3f2', sunAt, 1, P.band); LOOK.snow(P.snow); }
const geoms = {}; const G3 = (k, f) => geoms[k] ??= f();
const LIGHT = { hemi: ['#ffffff', '#e6c6d2', 1.85], sun: ['#ffeccf', 1.9], at: [13, 27, 9] }; let sunAt = LIGHT.at;
function lookOf(P) {
  const L = P.light || LIGHT; hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2]; sun.color.set(L.sun[0]); sun.intensity = L.sun[1]; sunAt = L.at; skyOf(P);
  scene.background = new THREE.Color(P.sky); scene.fog.color.set(P.sky); life.uWither.value.set(P.wither); life.uSnow.value = P.snow || 0; life.uCloud.value = P.clouds ?? 0;
  leafy(P.fall2 || [P.fall]); fall.visible = !P.sea; for (const s of life.uSpots.value) s.set(0, 0, 0);
  /* 바닥에 튕긴 빛: 장면이 자리 잡으면 새로 찍는다 (P.bounce = 이곳에서의 세기, 0이면 쓰지 않는다) */ LOOK.bounce?.want(P.bounce ?? 1);
}
const bubble = html => { const d = document.createElement('div'); d.className = 'tag'; d.innerHTML = html; d.hidden = true; $('tags').append(d); return d; };
const _v = new THREE.Vector3();
function project(x, y, z) { _v.set(x, y, z).project(cam); return [(_v.x * .5 + .5) * W, (-_v.y * .5 + .5) * H, _v.z < 1]; }
function putTag(d, x, y, z, show = true) { const p = show && project(x, y, z), on = p && p[2] && p[0] > -40 && p[0] < W + 40 && p[1] > 30 && p[1] < H; d.hidden = !on; if (on) d.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`; }

const petLook = (k, crown) => crown ? { ...S.pets[k], h: '_crown' } : S.pets[k];      // 왕관을 쓴 친구는 모자를 쓰지 않는다
function addAnimal(kind, x, z, o = {}) { const m = dressPet(animalMesh(kind), kind, o.look || petLook(kind, o.crown)); m.scale.setScalar(o.crown ? 1.12 : .98); world.add(m); const a = { kind, m, x, z, hx: x, hz: z, tx: x, tz: z, a: rnd(6.28), t: rnd(6), hop: 0, state: 'wild', wait: rnd(2), ...o }; m.position.set(x, 0, z); return a; }
function goto(a, tx, tz, sp, dt) {
  const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz), st = Math.min(d, sp * dt); a.moving = d > .08;
  if (a.moving) { a.x += dx / d * st; a.z += dz / d * st; turn(a, Math.atan2(dx, dz), dt * 10); } return d;
}
function turn(a, to, k) { let d = (to - a.a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; a.a += d * Math.min(1, k); }
function drawAnimal(a, dt) { a.t += dt; if (a.hop > 0 || a.vh) { a.vh = (a.vh ?? 0) - 16 * dt; a.hop = Math.max(0, a.hop + a.vh * dt); if (!a.hop) { a.vh = 0; a.sq = 1; } } a.sq = Math.max(0, (a.sq || 0) - dt * 5); a.m.position.set(a.x, a.hop + (a.y || 0), a.z); if (a.tw > 0) a.tw -= dt; a.m.rotation.set(a.tilt || 0, a.a + (a.tw > 0 ? (1 - a.tw / .8) ** 2 * 6.2832 : 0), a.roll || 0, 'YXZ'); const q = 1 + Math.min(.08, Math.abs(a.vh || 0) * .016) - Math.sin(a.sq * 3.14) * .1, b = (a.crown ? 1.12 : .98) * (a.k || 1); if (a.sy && a.sy !== 1) { const y = q * a.sy; a.m.scale.set(b * (2 - y), b * y, b * (2 - y)); } else a.m.scale.set(b * (2 - q), b * q, b * (2 - q)); a.trk?.step(dt); chat(a, dt); }   // 걷는 모습은 뼈대가 맡고, 여기서는 폴짝 뛸 때만 늘였다 줄인다
const jump = a => { a.vh = 5; a.hop = .01; };

/* ---------- 모험 ---------- */
let tagT = 0;
function startStage(i) {
  leaveAdv(); clearWorld(); const P = STAGES[i], lv = S.lv[i] || 1; lookOf(P); mode = 'stage'; hero.x = 0; hero.z = 6.5; hero.a = Math.PI; hero.sp = 0; trail.length = 0; for (let k = 0; k < 40; k++) trail.push({ x: 0, z: 6.5 + k * .3 });
  G = { i, P, lv, d: clamp(lv + (i >> 1), 1, 5), perfect: 0, crown: false, beds: [], animals: [], line: [], clouds: [], sparks: [], coins: [], snacks: [], puddles: [], hold: {}, got: 0, met: {}, t: 0, cool: 0, wet: 0, boss: null, end: 0, solid: [{ x: 0, z: 0, r: 1.5 }], spot0: 9, heroSpot: 3.6 };
  const taken = [{ x: 0, z: 2, r: 8 }], free = (x, z, r) => Math.hypot(x, z) < R && taken.every(q => Math.hypot(q.x - x, q.z - z) > q.r + r);
  const find = (r, near, lo, hi) => { for (let k = 0; k < 200; k++) { const a = rnd(6.28), d = rnd(lo, hi), x = near.x + Math.cos(a) * d, z = near.z + Math.sin(a) * d; if (free(x, z, r)) return { x, z }; } const a = rnd(6.28); return { x: Math.cos(a) * 20, z: Math.sin(a) * 20 }; };
  // 꽃밭마다 다른 수수께끼: 마을 대표 하나 + 나머지는 최근에 안 나온 것부터
  const rest = Object.keys(PUZZLES).filter(k => k !== SIGN[i] && (!SIGN.includes(k) || S.seen[k])).sort((a, b) => (S.seen[a] || 0) - (S.seen[b] || 0) + rnd(-1.4, 1.4)).slice(0, 4); rest.splice(i || lv > 1 ? int4() : 1, 0, SIGN[i]); const plan = [null, ...rest];
  const a0 = rnd(6.28), dir = pick([1, -1]), paths = [];
  NEED.forEach((need, k) => {
    const a = a0 + dir * k * 2.25, d = [13, 20, 25, 30, 34, 37][k], x = Math.cos(a) * d, z = Math.sin(a) * d, m = bedModel(P.beds[k % 3]); m.g.position.set(x, 0, z); m.g.rotation.y = 0; world.add(m.g);
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.3, 3.55, 48), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .7 })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, .04, z); ring.userData.own = true; world.add(ring);
    G.beds.push({ x, z, need, k: plan[k], m, ring, p: 0, done: false, r: 0, tag: bubble('<b></b><span></span>') }); taken.push({ x, z, r: 5 }); G.solid.push({ x, z, r: 1.7 });
    paths.push([0, 3, x * .5 + Math.cos(a + 1.57) * 5, z * .5 + Math.sin(a + 1.57) * 5, x, z]);
  });
  world.add(heartTree());
  G.bossTag = bubble(`<b></b><span>${tr('대장 먹구름')}</span>`);
  // 동물: 앞의 둘은 가까이, 나머지는 꽃밭 둘레에
  const kinds = []; for (let k = 0; k < 13; k++) kinds.push(P.animals[k % 3]);
  const hard = Math.min(3, 1 + i);
  kinds.forEach((kind, k) => {
    const p = k === 0 ? { x: 3.5, z: 9.5 } : k < 3 ? find(1.5, { x: 0, z: 0 }, 9, 16) : find(1.6, G.beds[clamp(k / 2.4 | 0, 0, 5)], 6, 12); taken.push({ ...p, r: 1.6 });
    const a = addAnimal(kind, p.x, p.z); if (k >= 3 && k % 4 === 0) a.guard = true; if (k >= 3 && k % 4 === 2) a.wish = true; G.animals.push(a);
  });
  // 왕관 동물 하나
  const left = P.animals.filter(k => !S.crown[k]), ck = pick(left.length ? left : P.animals), cp = find(2, { x: 0, z: 0 }, 32, 42); taken.push({ ...cp, r: 2 }); G.animals.push(addAnimal(ck, cp.x, cp.z, { crown: true }));
  for (const a of G.animals) { a.tag = bubble(''); if (a.guard) { a.cloud = addCloud(a.x, a.z, 3 + hard, a); mood(a.m, true); } if (a.wish) { const s = find(1, a, 9, 17), m = snackMesh(P.snack); m.position.set(s.x, 0, s.z); m.scale.setScalar(1.5); world.add(m); G.snacks.push({ ...s, m }); taken.push({ ...s, r: 1.5 }); const w = snackMesh(P.snack); w.scale.setScalar(.8); w.castShadow = false; world.add(w); a.want = w; } }
  for (let k = 0; k < 2 + i; k++) { const p = find(2, { x: 0, z: 0 }, 17, 38); addCloud(p.x, p.z, 3 + hard); }
  // 별
  for (const p of paths) for (let k = 1; k < 6; k++) { const t = k / 6, u = 1 - t; coin(u * u * p[0] + 2 * u * t * p[2] + t * t * p[4], u * u * p[1] + 2 * u * t * p[3] + t * t * p[5]); }
  for (let k = 0; k < 16; k++) { const p = find(.5, { x: 0, z: 0 }, 12, 42); coin(p.x, p.z); }
  G.coinMesh = new THREE.InstancedMesh(SHAPES.star, MAT.gold, 160); G.coinMesh.frustumCulled = false; G.coinMesh.castShadow = true; world.add(G.coinMesh);
  const spots = [{ x: 0, z: 0, r: 5.5 }, ...G.beds.map(b => ({ x: b.x, z: b.z, r: 3.7 }))], ok = (x, z, r) => free(x, z, r) && paths.every(p => { for (let t = 0; t <= 1; t += .1) { const u = 1 - t; if (Math.hypot(u * u * p[0] + 2 * u * t * p[2] + t * t * p[4] - x, u * u * p[1] + 2 * u * t * p[3] + t * t * p[5] - z) < r + 1.6) return false; } return true; });
  ground(P, paths, spots, R); if (P.land) furnish(world, P, { paths, spots, r: R, ok, taken, hard: G.solid }); const eco = !!P.turf && !P.isle, grown = plant(P, ok, taken, R, undefined, { late: eco }); if (eco) ECO.want({ arc: [(P.light || LIGHT).at], snow: !!(P.snow || P.frost), soil: P.path2 || P.path, sow: grown.sow });      /* 풀밭인 곳은 볕과 길을 따져 풀을 심는다 */
  if (P.step) G.print = prints(world, ...P.step, P.sea ? (x, z) => Math.hypot(x, z) < R && !paths.some(p => near(p, x, z) < 1.3) : undefined);
  life.uSpots.value[0].set(0, 0, 9); $('beds').innerHTML = G.beds.map(() => icon('flower')).join('');
  hudFor('stage'); music(STAGES[i].song); hint(i === 0 && !S.tut ? '화면을 밀면 걸어가요. 토끼에게 가 볼까요?' : tt`${P.name}에 색을 되찾아 주세요!`, 5); snapCam();
  B.start(i, lv, R - 2, (x, z) => Math.hypot(x, z) > 5 && G.solid.every(q => Math.hypot(q.x - x, q.z - z) > q.r + .8), 4);
}
function plant(P, ok, taken, r, hard = G?.solid, { nt = 74, ring = 74, nf = 1050, np = 40, edge = () => true, late = false } = {}) {      /* late = 꽃은 자리를 살핀 다음에 심는다 (돌려주는 sow로) */
  const trees = P.trees.map(() => []), props = P.props.map(() => []);
  for (let k = 0; k < nt * 12 && trees.flat().length < nt; k++) { const a = rnd(6.28), d = Math.sqrt(Math.random()) * (r - 1), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!ok(x, z, 1.7)) continue; const s = rnd(.75, 1.05); taken.push({ x, z, r: 1.4 }); hard?.push({ x, z, r: .55 }); trees[P.deal ? P.deal[k % 10] : k % P.trees.length].push({ x, z, s }); }
  for (let k = 0; k < np * 22 && props.flat().length < np; k++) { const a = rnd(6.28), d = Math.sqrt(Math.random()) * (r - 2), x = Math.cos(a) * d, z = Math.sin(a) * d; const j = k % P.props.length, wide = /igloo|parasol|sandcastle/.test(P.props[j]) ? 1.7 : .8; if (!ok(x, z, wide + .3)) continue; taken.push({ x, z, r: wide }); if (!/leaves|shell/.test(P.props[j])) hard?.push({ x, z, r: wide * .7 }); props[j].push({ x, z, s: rnd(.85, 1.15), a: rnd(-.6, .6) }); }
  const sea = P.sea; if (!sea) for (let k = 0; k < ring; k++) { const a = k / ring * 6.283, d = r + 3.5 + (k % 3) * 2.6 + rnd(1.5); if (edge(a, Math.cos(a) * d, Math.sin(a) * d)) trees[P.deal ? P.deal[k % 10] : k % P.trees.length].push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s: rnd(.95, 1.35) }); }
  if (P.isle) for (const t of trees.flat()) land.isle(t.x, t.z, 2.05 * t.s);
  if (P.shade || !sea) { settle(trees.flat().map(t => [t.x, t.z, 1.9 * t.s, .34, P.isle ? .26 : P.turf ? .5 : .34]), P.isle ? '30,92,84' : P.shade || (P.turf ? '14,72,52' : undefined)); settle(props.flat().map(p => [p.x, p.z, 1.05, .5, .3]), P.shade); }
  P.trees.forEach((t, j) => trees[j].length && scatter(G3('t' + t, () => TREES[t]().build()), MAT.sway, trees[j].map(p => /lolly/.test(t) ? { ...p, a: rnd(-.7, .7) } : p), true));
  P.props.forEach((t, j) => props[j].length && scatter(G3('p' + t, () => PROPS[t]().build()), MAT.life, props[j], true));
  /* 꽃 심기. at = 자리 지도 (eco.js): 있으면 꽃마다 자랄 만한 자리를 골라 심는다 (볕이 드는 곳, 밟히지 않는 곳, 노랑은 물가를 좋아한다). 몇 번 골라도 마땅한 데가 없으면 그 꽃은 심지 않는다 */
  const flowers = [], bloom = at => {
    const kinds = P.flowers.map(bloomKind), fit = at && ((x, z, j) => { const e = at(x, z), t = e[2]; return e[3] < .3 ? 0 : Math.min(1, LIKES[kinds[j]](e[0], e[1], t)) * (t < .2 ? 1 : t > .45 ? 0 : (.45 - t) / .25); });
    const fl = P.flowers.map(() => []), gr = []; for (let k = 0; k < nf; k++) { let a = rnd(6.28), d = Math.sqrt(Math.random()) * (r + 1), x = Math.cos(a) * d, z = Math.sin(a) * d; const q = k % 4, j = k % P.flowers.length; let f0 = 1; if (P.isle) { if (k > nf * .45) break; const t = pick(trees.flat()), b = rnd(.55, 1.75) * t.s; x = t.x + Math.cos(a) * b; z = t.z + Math.sin(a) * b; } else if (fit && q !== 3) { let ok = Math.random() < (f0 = fit(x, z, j)); for (let n = 0; n < 5 && !ok; n++) { a = rnd(6.28); d = Math.sqrt(Math.random()) * (r + 1); x = Math.cos(a) * d; z = Math.sin(a) * d; ok = Math.random() < (f0 = fit(x, z, j)); } if (!ok) continue; } for (let n = 0; n < (q ? 1 + (k % 3 === 0) : 3); n++) { const px = x + rnd(-.6, .6), pz = z + rnd(-.6, .6); if (!P.isle && !taken.every(o => Math.hypot(o.x - px, o.z - pz) > (o.big ? o.r : Math.min(o.r, 4)) * .9)) continue; if (fit && q !== 3 && !(fit(px, pz, j) > (n ? .7 * f0 : 0))) continue;      /* 꽃은 실제로 서는 자리에서 다시 따진다: 첫 송이도 못 자랄 자리면 심지 않고, 곁 송이는 첫 자리만큼 좋은 데에만 */ (q === 3 ? gr : fl[j]).push({ x: px, z: pz, s: rnd(.85, 1.4) }); } }
    P.flowers.forEach((c, j) => scatter(G3('f' + c, () => flowerGeo(c, c === '#ffd24a' ? '#ff8a3c' : '#ffd24a')), MAT.flower, fl[j], false)); if (!P.turf && !P.skin) scatter(G3('g' + P.grass, () => grassGeo(P.grass)), MAT.grass, gr, false);
    flowers.push(...fl.flatMap((L, j) => L.map(p => (p.c = P.flowers[j], p))));
  };
  if (!late) bloom(null);
  if (P.land) litter(world, P, r, (x, z) => taken.every(o => Math.hypot(o.x - x, o.z - z) > Math.min(o.r, 4) * .9), trees.flat());
  return { trees, props, kinds: P.trees, flowers, sow: late ? bloom : null };
}
/* 꽃빛으로 어떤 꽃인지 가늠한다: 0 흰, 1 노랑·주황, 2 파랑·보라, 3 분홍·빨강 (eco.js LIKES의 차례) */
const bloomKind = c => { const h = new THREE.Color(c).getHSL({}); return h.s < .25 || h.l > .92 ? 0 : h.h > .06 && h.h < .2 ? 1 : h.h >= .5 && h.h < .8 ? 2 : 3; };
const int4 = () => Math.random() * 4 | 0;
const coin = (x, z, v) => { if (G.coins.length < 160) G.coins.push({ x, z, y: v ? 1 : .55, vx: v?.x || 0, vz: v?.z || 0, vy: v ? 6 : 0, t: v ? 0 : 1, p: rnd(6) }); };
const spill = (x, z, n) => { for (let k = 0; k < n; k++) { const a = k / n * 6.28, v = rnd(2, 4); coin(x, z, { x: Math.cos(a) * v, z: Math.sin(a) * v }); } };
function addCloud(x, z, hp, guard, boss) { const m = cloudMesh(); const s = boss ? 2.5 : 1; m.scale.setScalar(s); world.add(m); const c = { x, z, hx: x, hz: z, tx: x, tz: z, y: boss ? 5 : 2.35, m, s, hp, max: hp, guard, boss, t: rnd(6), cool: 0, a: 0, hit: 0, state: 'bad' }; if (!boss) c.tag = bubble(`<b></b><span>${tr('기분 풀어 주기')}</span>`); G.clouds.push(c); return c; }

// 안내글이 양옆 칸과 겹치면 한 줄 아래로 내린다
function fitMsg() { const m = $('msg'); m.classList.remove('dn'); if (mode !== 'adv' || m.classList.contains('off')) return; const a = m.getBoundingClientRect(); for (const p of document.querySelectorAll('.pill,.round,#questT')) { const b = p.getBoundingClientRect(); if (b.width && m.offsetTop < b.bottom && m.offsetTop + m.offsetHeight > b.top && a.left < b.right + 4 && a.right > b.left - 4) return m.classList.add('dn'); } }
function hint(s, sec = 3) { const m = $('msg'); m.textContent = tr(s); m.classList.remove('off'); fitMsg(); hint.low = m.offsetTop + m.offsetHeight; for (const d of document.querySelectorAll('.cnt.small:not(.dn)')) if (!d.closest('.half')) d.style.inset = `${m.offsetTop + m.offsetHeight + 10}px 0 auto`; clearTimeout(hint.t); hint.t = setTimeout(() => $('msg').classList.add('off'), sec * 1000); }
function tut(bit, text, sec = 5) { if (S.tut & bit) return; S.tut |= bit; save(); hint(text, sec); }

function joinLine(a) {
  quest('friend', 1);
  a.state = 'friend'; mood(a.m); G.line.push(a); jump(a); burst(a.x, 1.6, a.z, 9, 'heart', ['#ff6f91', '#ffb3c6', '#fff'], 3, .2); sfx.friend(G.line.length); if (a.want) { world.remove(a.want); a.want = null; }
  if (!G.met[a.kind + (a.crown ? '*' : '')]) { const n = ANIMALS[a.kind].name, firstC = a.crown && !S.crown[a.kind], first = !a.crown && !S.dex[a.kind]; G.met[a.kind + (a.crown ? '*' : '')] = { kind: a.kind, crown: a.crown, first: first || firstC }; if (a.crown) { G.crown = true; quest('crown', 1); S.crown[a.kind] = 1; hint(tt`왕관 ${has(n, '을', '를')} 찾았어요! 별 10개`, 4); addStars(10); G.got += 10; } else { if (first) hint(tt`새 친구! ${ANIMALS[a.kind].say}`, 4); } S.dex[a.kind] = (S.dex[a.kind] || 0) + 1; save(); }
  tut(1, '친구가 생겼어요! 이제 함께 꽃밭으로 가요.'); $('nFriend').textContent = G.line.length;
}
function scare(n = 1) {
  let hit = false; for (let k = 0; k < n; k++) { const a = G.line.pop(); if (!a) break; hit = true; a.state = 'run'; const g = rnd(6.28); a.tx = clamp(hero.x + Math.cos(g) * 7, -30, 30); a.tz = clamp(hero.z + Math.sin(g) * 7, -30, 30); a.wait = 1.2; a.guard = a.wish = false; }
  if (hit) hint('비에 놀라 친구가 숨었어요. 다시 데리러 가요!', 3); $('nFriend').textContent = G.line.length; G.wet = 1.4; sfx.wet(); burst(hero.x, 1.8, hero.z, 14, 'drop', ['#7fc4f0', '#b5e0fa'], 3, .09);
}
function throwSpark() {
  if (G.cool > 0 || G.end) return; G.cool = .32; hero.throwT = 1; sfx.throw();
  const near = G.clouds.filter(c => c.state === 'bad').map(c => [c, dist(c, hero)]).filter(q => q[1] < (q[0].boss ? 16 : 11)).sort((a, b) => a[1] - b[1])[0]?.[0];
  if (near) { hero.a = Math.atan2(near.x - hero.x, near.z - hero.z); if (hero.m) hero.m.s.tw = 1; }      /* 달리다가 몸만 돌려서 던진다: 다리는 가던 쪽으로 계속 달린다 */
  const n = 1 + Math.min(2, G.line.length / 4 | 0), cols = { star: ['#ffd24a', '#ff9f5a', '#ffe78a'], heart: ['#ff6f91', '#ffa8c0', '#ff4f7f'], flower: ['#ff9fc4', '#b79af0', '#ffd24a'], snow: ['#8fd0f5', '#c8ecff', '#b9b4ff'] }[S.look.spark];
  for (let k = 0; k < n; k++) { const m = new THREE.Mesh(SHAPES[S.look.spark], new THREE.MeshLambertMaterial({ color: cols[k], emissive: cols[k], emissiveIntensity: .45 })); m.scale.setScalar(.36); world.add(m); const a = hero.a + (k - (n - 1) / 2) * .4; G.sparks.push({ x: hero.x + Math.sin(a) * .6, y: 1.6, z: hero.z + Math.cos(a) * .6, vx: Math.sin(a) * 15, vz: Math.cos(a) * 15, vy: 0, to: near, t: 0, m, c: cols[k] }); }
}
function cheerCloud(c) {
  quest('cloud', 1); c.state = 'good'; smile(c.m); if (c.tag) c.tag.remove(); burst(c.x, c.y, c.z, 22, S.look.spark, undefined, 6, .24); sfx.cheer(); spill(c.x, c.z, c.boss ? 20 : 4);
  if (c.guard) { c.guard.guard = false; jump(c.guard); mood(c.guard.m); hint(tt`먹구름이 웃었어요! ${has(ANIMALS[c.guard.kind].name, '이', '가')} 기다려요.`, 3); }
  if (c.boss) finale();
}
function finale() { quest('stage' + G.i, 1); quest('stage', 1); G.end = .01; $('hud').hidden = true; G.bossTag.hidden = true; hint('숲이 색을 되찾았어요!', 5); music('joy'); sfx.win(); for (const a of G.animals) if (a.state !== 'friend') { a.state = 'friend'; mood(a.m); if (a.want) { world.remove(a.want); a.want = null; } if (a.cloud) a.cloud.state = 'good', smile(a.cloud.m), a.cloud.tag?.remove(); G.line.push(a); } for (const c of G.clouds) if (c.state === 'bad') { c.state = 'good'; smile(c.m); c.tag?.remove(); } }

function moveHero(dt, max) {
  let x = input.x, z = input.y; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
  const sp = max * Math.min(1, l), on = l > .08, k = Math.exp(-dt * 20); hero.sp += (sp - hero.sp) * Math.min(1, dt * 12); if (!(T - hero.vt < .12)) hero.vx = hero.vz = 0; hero.vt = T;
  /* 멈추고 돌고 다시 뛸 때 빠르기가 한 장면 만에 바뀌면 툭툭 튄다. 아주 짧게 이어 준다 */
  if (on) turn(hero, Math.atan2(x, z), dt * 13); const go = (v, to) => { const n = to + (v - to) * k; return [n, to * dt + (v - to) * (1 - k) / 20]; }, [vx, mx] = go(hero.vx, on ? x * max : 0), [vz, mz] = go(hero.vz, on ? z * max : 0); hero.vx = vx; hero.vz = vz; hero.x += mx; hero.z += mz;
}
function solids(list, r) { for (const s of list) { const dx = hero.x - s.x, dz = hero.z - s.z, d = Math.hypot(dx, dz), m = s.r + .4; if (d < m && d > .001) { hero.x += dx / d * (m - d); hero.z += dz / d * (m - d); } } const d = Math.hypot(hero.x, hero.z); if (d > r) { hero.x *= r / d; hero.z *= r / d; } }

function stepStage(dt) {
  if (G.print && !G.dream) G.print(hero, dt);
  B.step(dt, T, !!G.dream || !!G.end); if (G.dream) return stepDream(dt);
  G.t += dt; G.cool -= dt; G.wet -= dt; if (hero.throwT > 0) hero.throwT = Math.max(0, hero.throwT - dt * 3.6);
  if (G.end) { hero.sp *= .8; G.end += dt; } else { moveHero(dt, input.slow ? 2 : G.wet > 0 ? 3.6 : 7.4); solids(G.solid, R); if (input.fire) throwSpark(); }
  // 지나온 길을 따라 친구들이 줄을 선다
  const h = trail[0]; if (Math.hypot(h.x - hero.x, h.z - hero.z) > .25) { trail.unshift({ x: hero.x, z: hero.z }); if (trail.length > 140) trail.pop(); }
  const nearBed = !G.end && G.beds.find(b => !b.done && dist(b, hero) < 3.9);
  G.line.forEach((a, k) => {
    if (G.end) { const g = k / G.line.length * 6.283 + G.t * .35, d = 4.4 + (k % 2) * 1.5, tx = Math.cos(g) * d, tz = Math.sin(g) * d; goto(a, tx, tz, dist(a, { x: tx, z: tz }) > 6 ? 16 : 8, dt); if (a.hop === 0 && Math.random() < dt * 1.2) jump(a); }
    else if (nearBed && G.line.length >= nearBed.need) { const g = k / G.line.length * 6.283 + G.t * .9, d = 3.1 + (k % 2) * .9; goto(a, nearBed.x + Math.cos(g) * d, nearBed.z + Math.sin(g) * d, 9, dt); }
    else { const p = trail[Math.min(trail.length - 1, 5 + k * 4)], d = Math.hypot(p.x - a.x, p.z - a.z); if (d > .35) goto(a, p.x, p.z, d > 4 ? 14 : 8.6, dt); else { a.moving = false; } }
  });
  for (const a of G.animals) {
    const d = dist(a, hero);
    if (a.state === 'wild') {
      if (a.guard) { a.moving = false; if (d < 8) turn(a, Math.atan2(hero.x - a.x, hero.z - a.z), dt * 3); }
      else { if (d < 6) { a.moving = false; turn(a, Math.atan2(hero.x - a.x, hero.z - a.z), dt * 5); if (a.hop === 0 && Math.random() < dt) jump(a); } else if ((a.wait -= dt) < 0) { a.wait = rnd(2, 5); a.tx = a.hx + rnd(-2, 2); a.tz = a.hz + rnd(-2, 2); } else goto(a, a.tx, a.tz, 1.6, dt);
        if (d < 1.9) { if (!a.wish) joinLine(a); else if (G.bag > 0) { G.bag--; a.wish = false; sfx.pop(); joinLine(a); } else tut(8, tt`${SNACKS[G.P.snack][0]} 먹고 싶대요. 근처를 찾아봐요!`); } }
      const txt = a.guard ? '' : a.wish ? (G.bag > 0 ? tr('와, 맛있겠다!') : tt`${SNACKS[G.P.snack][0]} 먹고 싶어`) : a.crown ? tr('반가워!') : '';
      if (txt !== a.txt) a.tag.textContent = a.txt = txt; putTag(a.tag, a.x, (a.wish ? 3.2 : 2.5) + (a.crown ? .4 : 0), a.z, !!txt && d < 7);
      if (a.want) { a.want.position.set(a.x, (a.crown ? 2.2 : 1.75) + Math.sin(T * 3) * .1, a.z); a.want.rotation.y = T * 1.5; }
      if (a.crown && Math.random() < dt * 2.5) FX.star.list.push({ x: a.x + rnd(-.6, .6), y: rnd(.5, 1.5), z: a.z + rnd(-.6, .6), vx: 0, vz: 0, vy: 1.4, g: 0, r: 0, s: .13, t: 0, l: .9, c: '#ffd24a' });
    } else { a.tag.hidden = true; if (a.state === 'run') { a.wait -= dt; goto(a, a.tx, a.tz, 10, dt); if (a.wait < 0) { a.state = 'wild'; a.hx = a.x; a.hz = a.z; } } }
    drawAnimal(a, dt);
  }
  // 간식
  G.snacks = G.snacks.filter(s => { s.m.position.y = .15 + Math.abs(Math.sin(T * 2.4)) * .25; s.m.rotation.y = T * 1.4; if (dist(s, hero) < 1.5) { world.remove(s.m); G.bag = (G.bag || 0) + 1; sfx.pop(); burst(s.x, 1, s.z, 8, 'star'); hint(tt`${has(SNACKS[G.P.snack][0], '을', '를')} 주웠어요! 먹고 싶어 하던 친구에게 가요.`, 4); return false; } return true; });
  // 꽃밭
  let doneN = 0, spot = 2;
  for (const b of G.beds) {
    const d = dist(b, hero), ok = G.line.length >= b.need;
    if (!b.done) {
      if (d < 3.9 && ok && !G.end) { if (!b.p) sfx.pop(); if (b.k && !b.solved) { b.p = Math.min(.5, b.p + dt / 1.6); if (b.p >= .5 && !b.wait) return enterDream(b); } else b.p = Math.min(1, b.p + dt / (b.solved ? .7 : 2.4)); if (Math.random() < dt * 14) burst(b.x + rnd(-2, 2), .4, b.z + rnd(-2, 2), 1, 'flower', G.P.flowers, 3, .17); } else { b.p = Math.max(0, b.p - dt * .5); if (d > 5) b.wait = false; }
      if (d < 3.9 && !ok) tut(2, tt`이 꽃밭은 친구 ${b.need}마리가 함께 와야 꿈속으로 들어갈 수 있어요.`);
      b.m.bud.scale.setScalar(1 + b.p * .5 + Math.sin(T * (4 + b.p * 14)) * .05); b.ring.material.color.set(ok ? '#ff6f91' : '#ffffff'); b.ring.scale.setScalar(1 + (ok ? Math.sin(T * 5) * .03 : 0));
      if (b.txt !== (b.txt = ok ? (b.k ? PNAME[b.k] : tr('여기로 와!')) : tt`친구 ${b.need}마리 필요`)) { b.tag.lastChild.textContent = b.txt; b.tag.classList.toggle('ok', ok); } b.tag.firstChild.style.width = b.p * 100 + '%'; putTag(b.tag, b.x, 3.5, b.z, !G.end);
      if (b.p >= 1) { b.done = true; b.tag.hidden = true; b.ring.visible = false; b.m.bud.visible = false; sfx.bloom(); burst(b.x, 2, b.z, 34, 'flower', G.P.flowers.concat('#ffd24a'), 7, .24); spill(b.x, b.z, 6); G.line.forEach(jump); $('beds').children[G.beds.filter(q => q.done).length - 1].classList.add('on');
        const left = G.beds.filter(q => !q.done).length; hint(left ? tr(pick(['꽃이 활짝 피었어요!', '와, 색이 돌아왔어요!', '정말 잘했어요!'])) + ' ' + tt`${left}곳 남았어요.` : '모두 피었어요! 가운데 큰 나무로 가요.', 4); }
    } else { doneN++; b.r = Math.min(13, b.r + dt * 9); b.gr = Math.min(1, (b.gr || 0) + dt * 1.6); const e = b.gr, s = e < 1 ? 1 + 2.7 * (e - 1) ** 3 + 1.7 * (e - 1) ** 2 : 1; b.m.bloom.scale.setScalar(Math.max(.001, s) * 1.15); b.m.bloom.rotation.z = Math.sin(T * 1.5 + b.x) * .12; }
    life.uSpots.value[spot++].set(b.x, b.z, b.done ? b.r : b.p * 3.2);
  }
  if (doneN === 6 && !G.boss) { G.boss = addCloud(0, -6, 34 + G.d * 6, null, true); G.boss.asks = G.d > 2 ? [.7, .35] : [.5]; sfx.thunder(); music('castle'); }
  if (G.end) G.spot0 = Math.min(75, G.spot0 + dt * 22);
  life.uSpots.value[0].set(0, 0, G.spot0); life.uSpots.value[1].set(hero.x, hero.z, G.heroSpot);
  stepClouds(dt); stepSparks(dt); stepCoins(dt); guide(nearBed);
  if (G.end > 5.2 && !G.shown) { G.shown = true; results(); }
}
function stepClouds(dt) {
  G.clouds = G.clouds.filter(c => {
    c.t += dt; c.cool -= dt; c.hit = Math.max(0, c.hit - dt * 4);
    if (c.state === 'good') { c.y += dt * (c.boss ? 3.2 : 2.4); if (c.boss) c.z -= dt * 5; c.m.position.set(c.x, c.y, c.z); c.m.rotation.y = Math.sin(c.t * 3) * .3; c.m.scale.setScalar(c.s * (1.1 + Math.sin(c.t * 8) * .05)); if (c.y > 13) { world.remove(c.m); return false; } return true; }
    const d = dist(c, hero); let tx = c.tx, tz = c.tz, sp = 1.3;
    if (c.boss) { const g = G.t * .45; tx = Math.cos(g) * 6; tz = Math.sin(g) * 6; sp = 4; if (c.ask) { tx = hero.x + 3; tz = hero.z - 5; sp = 7; } { const q = project(c.x, c.y + 2.6, c.z); putTag(G.bossTag, c.x, c.y + (q && q[1] < 128 ? -1.9 : 2.6), c.z, !G.end && !c.ask); }      /* 위쪽 단추에 가리면 먹구름 아래에 붙는다 */
      G.bossTag.firstChild.style.width = (1 - c.hp / c.max) * 100 + '%';
      if (d < 18 && c.cool < 0 && !G.end && !c.ask) { c.cool = Math.max(1.7, 2.8 - G.i * .22); for (let k = 0; k < 2 + (G.i > 1); k++) { const x = hero.x + (k ? rnd(-4, 4) : 0), z = hero.z + (k ? rnd(-4, 4) : 0), m = new THREE.Mesh(new THREE.CircleGeometry(1.5, 28), new THREE.MeshBasicMaterial({ color: '#4f7fc0', transparent: true, opacity: .3 })); m.userData.own = true; m.rotation.x = -Math.PI / 2; m.position.set(x, .06, z); world.add(m); G.puddles.push({ x, z, t: 0, m }); } }
      if (c.ask) stepAsk(c);
      if (d < 16 && !c.ask) tut(4, '반짝이 버튼을 꾹 눌러 대장 먹구름을 웃게 해 주세요!'); }
    else { if (c.guard) { tx = c.guard.x; tz = c.guard.z - .2; } else if (d < 7.5 && c.cool < 0) { tx = hero.x; tz = hero.z; sp = 2.7 + G.i * .15; } else if ((c.w = (c.w || 0) - dt) < 0) { c.w = rnd(2, 5); c.tx = c.hx + rnd(-4, 4); c.tz = c.hz + rnd(-4, 4); }
      if (d < 9) tut(4, '먹구름이에요! 반짝이 버튼을 눌러 웃게 해 주세요.');
      if (d < 1.5 && c.cool < 0 && !G.end) { c.cool = 4.5; scare(1); }
      c.tag.firstChild.style.width = (1 - c.hp / c.max) * 100 + '%'; putTag(c.tag, c.x, c.y + 1.15, c.z, d < 9 || c.hp < c.max); }
    goto(c, tx, tz, sp, dt); c.m.position.set(c.x, c.y + Math.sin(c.t * 2) * .15, c.z); c.m.rotation.y += (Math.atan2(hero.x - c.x, hero.z - c.z) * .35 - c.m.rotation.y) * dt * 4; c.m.scale.setScalar(c.s * (1 + c.hit * .18));
    if (Math.random() < dt * (c.boss ? 20 : 7) && d < 24) FX.drop.list.push({ x: c.x + rnd(-.7, .7) * c.s, y: c.y - .5, z: c.z + rnd(-.3, .3) * c.s, vx: 0, vz: 0, vy: -3, g: 8, r: 0, s: .07, t: 0, l: c.boss ? .9 : .55, c: '#7fb4ea' });
    return true;
  });
  G.puddles = G.puddles.filter(p => { p.t += dt; const k = p.t / 1.25; p.m.scale.setScalar(Math.min(1, .3 + k)); p.m.material.opacity = .2 + k * .4; if (k < 1) return true; world.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); burst(p.x, .3, p.z, 12, 'drop', ['#7fc4f0', '#b5e0fa'], 4, .1); if (!G.end && dist(p, hero) < 1.6) scare(1); return false; });
}
function stepSparks(dt) {
  G.sparks = G.sparks.filter(s => {
    s.t += dt; if (s.to && s.to.state === 'bad') { const dx = s.to.x - s.x, dy = s.to.y - s.y, dz = s.to.z - s.z, d = Math.hypot(dx, dy, dz), v = 17, k = Math.min(1, dt * 9); s.vx += (dx / d * v - s.vx) * k; s.vy += (dy / d * v - s.vy) * k; s.vz += (dz / d * v - s.vz) * k;
      if (d < s.to.s * 1.05) { if (s.to.ask) { sfx.pop(); burst(s.x, s.y, s.z, 3, 'drop', ['#cfd8ee'], 3, .1); s.t = 9; return s.t < 1 || (world.remove(s.m), s.m.material.dispose(), false); } s.to.hp--; if (s.to.boss && s.to.asks[0] >= s.to.hp / s.to.max) { s.to.asks.shift(); bossAsk(s.to); } s.to.hit = 1; sfx.hit(); burst(s.x, s.y, s.z, 5, S.look.spark, [s.c, '#fff'], 3, .16); if (s.to.hp <= 0) cheerCloud(s.to); s.t = 9; } }
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.m.position.set(s.x, s.y, s.z); s.m.rotation.set(-.5, 0, s.t * 9); if (s.t < 1.1) return true; world.remove(s.m); s.m.material.dispose(); return false;
  });
}
function stepCoins(dt) {
  G.coins = G.coins.filter(c => { c.t += dt; if (c.t < .9 && c.vy !== 0) { c.vy -= 18 * dt; c.y = Math.max(.55, c.y + c.vy * dt); c.x += c.vx * dt; c.z += c.vz * dt; } const d = dist(c, hero); if (c.t > .6 && (d < 2.6 || G.end)) { const k = Math.min(1, dt * (G.end ? 6 : 10)); c.x += (hero.x - c.x) * k; c.z += (hero.z - c.z) * k; if (d < .9) { addStars(1); G.got++; sfx.coin(); return false; } } return true; });
  for (let i = 0; i < 160; i++) { const c = G.coins[i]; if (c) { _o.position.set(c.x, c.y + Math.sin(T * 3 + c.p) * .1, c.z); _o.rotation.set(0, T * 2.4 + c.p, 0); _o.scale.setScalar(.36); } else _o.scale.setScalar(0); _o.updateMatrix(); G.coinMesh.setMatrixAt(i, _o.matrix); } G.coinMesh.instanceMatrix.needsUpdate = true;
}
// 다음에 갈 곳을 가리키는 화살표
function guide(nearBed) {
  let to = null; const n = G.line.length; if (!G.end && !nearBed) {
    const by = l => l.sort((a, b) => dist(a, hero) - dist(b, hero))[0], bed = by(G.beds.filter(b => !b.done && b.need <= n));
    if (G.boss?.ask) return void ($('arrow').hidden = true); if (G.boss) to = G.boss; else if (bed) to = bed; else { const wild = G.animals.filter(a => a.state !== 'friend'), easy = wild.filter(a => !a.crown && (!a.wish || G.bag > 0)); to = by(easy.length ? easy : wild); if (!easy.length && to?.wish && G.snacks.length) to = by([...G.snacks]); } }
  const show = to && dist(to, hero) > 6.5; $('arrow').hidden = !show; if (!show) return;
  const p = project(hero.x, 1, hero.z), q = project(hero.x + (to.x - hero.x) / dist(to, hero) * 2, 1, hero.z + (to.z - hero.z) / dist(to, hero) * 2), a = Math.atan2(q[1] - p[1], q[0] - p[0]), rad = Math.min(W, H) * .22 + Math.sin(T * 6) * 6;
  $('arrow').style.transform = `translate(${p[0] + Math.cos(a) * rad}px,${p[1] + Math.sin(a) * rad}px) rotate(${a + 1.5708}rad)`;
}
function results() {
  const i = G.i, opened = S.open === i + 1 && i < 4; if (opened) S.open = i + 2; const all = [true, G.crown, G.perfect >= 3], old = S.badge[i] || 0, bits = all.reduce((a, v, k) => a | (v ? 1 << k : 0), 0), gain = all.filter((v, k) => v && !(old >> k & 1)).length * 20; S.badge[i] = old | bits; S.lv[i] = Math.min(5, G.lv + 1); if (gain) { addStars(gain); G.got += gain; } save(); const met = Object.values(G.met), news = met.filter(m => m.first);
  modal(`<h2>${tt`${has(G.P.name, '이', '가')} 다시 예뻐졌어요!`}</h2><div class="big">${icon('star', 'star')}${G.got}</div><div class="badges">${[['flower', tr('색 되찾기')], ['crown', tr('왕관 동물')], ['star', tt`도움 없이 완벽 ${Math.min(3, G.perfect)}/3`]].map(([ic, n], k) => `<div class="${all[k] ? 'on' : ''}">${icon(ic)}${n}</div>`).join('')}</div><p>${tr(news.length ? '새로 만난 친구' : '함께해 준 친구')}</p><div class="faces">${(news.length ? news : met).map(m => `<img alt="${ANIMALS[m.kind].name}" src="${thumb('a', m.kind, m.crown)}">`).join('')}</div>${opened ? `<p>${tt`이제 ${STAGES[i + 1].name}에도 갈 수 있어요!`}</p>` : G.lv > 4 ? '' : `<p>${tt`${has(G.P.name, '은', '는')} 다음에 더 어려운 문제가 나와요.`}</p>`}<div class="row"><button class="btn soft" data-k="home">${tr('집으로')}</button><button class="btn" data-k="next">${tr(i < 4 ? '다음 마을' : '한 번 더')}</button></div>`,
    k => k === 'next' ? go(() => startStage(Math.min(4, i + 1)), Math.min(4, i + 1)) : go(startHome));
}


/* ---------- 꽃의 꿈속 ---------- */
const DX = 400, ringSel = new THREE.Mesh(new THREE.TorusGeometry(1, .07, 8, 36), new THREE.MeshBasicMaterial({ color: '#ff5f85' })); ringSel.rotation.x = -Math.PI / 2;
function enterDream(b) {
  if (G.dream || G.going) return; G.going = true; sfx.bloom(); flash(() => {
    G.going = false; const g = new THREE.Group(); g.position.x = DX; world.add(g); const D = G.dream = { b, g, t: 0, timers: [], tags: [], err: 0, help: 0, back: { x: hero.x, z: hero.z }, lock: 0, dir: -1, hint: null, hintT: 0, over: false };
    const c = {
      g, d: G.d, kinds: G.P.animals, note: (n, l) => sfx.note(n, l), say: s => { $('pSay').textContent = tr(s); }, burst: (x, y, z, n, s, cols) => burst(x + DX, y, z, n, s, cols, 3.5, .2), wait: (t, f) => D.timers.push({ t, f }),
      err(s, soft) { D.err++; sfx.no(); $('pSay').textContent = tr(s); if (D.err >= 3) $('pHelp').classList.add('sun'); }, win() { if (D.over) return; D.over = true; D.t = 0; sfx.cheer(); $('pSay').textContent = tr(D.err || D.help ? '해냈어요!' : '완벽해요! 별을 더 받아요.'); if (!D.err && !D.help) { G.perfect++; addStars(8); G.got += 8; } burst(hero.x, 2, hero.z, 26, 'flower', G.P.flowers.concat('#ffd24a'), 6, .26); G.line.forEach(jump); quest('puzzle', 1); quest(b.k, 1); S.seen[b.k] = (S.seen[b.k] || 0) + 1; save(); },
      tag: h => { const e = bubble(h); D.tags.push(e); return e; }, put: (e, x, y, z) => putTag(e, x + DX, y, z), clue: l => { $('pClue').replaceChildren(...l.map(t => Object.assign(document.createElement('li'), { textContent: tr(t) }))); },
      wilt(x, z, s = .8) { const m = bedModel(b.m.col || '#ff7f9f'), q = new THREE.Group(); m.g.children.slice().forEach(o => q.add(o)); q.children[0].visible = false; const stem = mesh(new Clay().add('cyl', '#63b35c', [0, .85, 0], [.12, 1.7, .12]).build()); q.add(stem); q.position.set(x, 0, z); q.scale.setScalar(s); g.add(q); m.bud.material = MAT.sad; let t = -1; D.flower = dt => { if (t < 0) m.bud.rotation.z = Math.sin(T * 2) * .08; else { t = Math.min(1, t + dt * 2); m.bloom.scale.setScalar(Math.max(.001, t * (1.4 - .4 * t))); m.bud.visible = false; } }; return { bloom() { t = 0; } }; },
    };
    const p = D.p = PUZZLES[b.k](c), R1 = Math.max(p.w, p.h) + 1.6, isle = new Clay().add('disc', '#a9e39a', [0, -.3, 0], [p.w + 1.7, .6, p.h + 1.9]).add('disc', '#8fd182', [0, -.62, 0], [p.w + 1.4, .3, p.h + 1.6]);
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.28; isle.add('ball', k % 2 ? '#ffffff' : '#f3e6ff', [Math.cos(a) * (p.w + 1.3), -1.2, Math.sin(a) * (p.h + 1.5)], [1.5, .9, 1.3]); } const im = mesh(isle.build()); im.receiveShadow = true; im.castShadow = false; g.add(im);
    ringSel.visible = false; g.add(ringSel); D.sky = scene.background; scene.background = new THREE.Color('#cdb8f7'); scene.fog.color.set('#cdb8f7'); fall.visible = true; fall.material.color.set('#fff3b0');
    const st = p.start || [0, p.h + .6]; hero.x = DX + st[0]; hero.z = st[1]; hero.a = Math.PI; hero.sp = 0; hero.throwT = 0; for (const e of $('tags').children) if (!D.tags.includes(e)) e.hidden = true;
    G.line.slice(0, 9).forEach((a, k, l) => { const q = Math.PI * (1.12 + .76 * (l.length < 2 ? .5 : k / (l.length - 1))); a.x = DX + Math.cos(q) * (p.w + 1.1); a.z = Math.sin(q) * (p.h + 1.2); a.moving = false; });
    if (p.items) p.items.forEach(i => { i.r ??= 1.5; }); $('pTitle').textContent = tr(p.title); if (b.k !== 'riddle') $('pClue').textContent = ''; if (!$('pSay').textContent || b.k !== 'cups') $('pSay').textContent = tr(p.say); $('pz').hidden = false; $('bar').hidden = true; $('arrow').hidden = true; $('msg').classList.add('off'); $('throw').classList.toggle('off', !p.items); $('tThrow').textContent = tr(p.btn || ''); music(['sneak', 'king']); btnFire = false; D.fire = true; snapCam();
  });
}
function leaveDream(won) {
  const D = G?.dream; if (!D || G.going) return; G.going = true; flash(() => {
    G.going = false; G.dream = null; D.tags.forEach(e => e.remove()); D.g.remove(ringSel); world.remove(D.g); D.g.traverse(o => { freeBones(o); if (o.userData.geo) o.geometry.dispose(); if (o.userData.tint) o.material.dispose(); }); scene.background = D.sky; scene.fog.color.set(G.P.sky); fall.material.color.set(G.P.fall); fall.visible = !G.P.sea;
    hero.x = D.back.x; hero.z = D.back.z; hero.sp = 0; trail.forEach(q => { q.x = hero.x; q.z = hero.z; }); G.line.forEach(a => { a.x = hero.x + rnd(-1.5, 1.5); a.z = hero.z + rnd(-1.5, 1.5); }); if (won) D.b.solved = true; else { D.b.wait = true; D.b.p = 0; }
    $('pz').hidden = true; $('bar').hidden = false; $('throw').classList.remove('off'); $('tThrow').textContent = tr('반짝이'); music(G.boss ? 'castle' : G.P.song); btnFire = false; snapCam(); if (!won) hint('괜찮아요. 조금 물러났다가 다시 오면 새 문제가 나와요.', 4);
  });
}
/* 막 뒤에서 미리 준비하기. 달리다가 처음 보는 것을 만날 때마다 멈칫하지 않게, 친구들이 다 온 다음에 이곳의 모든 모양과 그림을 한 번씩 그림 칩에 올려 둔다. 오래 걸리면 기다리지 않고 연다 */
let arrive = null, veil = 0, warmed = 0, primed = null;      // veil = 막이 다 가린 동안은 이때까지 화면을 그리지 않는다 (보이지도 않는 그림이 준비를 늦춘다)
const cover = () => { veil = performance.now() + 12000; PACE.clear(); }, warm = () => { try { renderer.compile(scene, cam); } catch (e) { console.error(e); } };
/* 켤 때: 마을을 다 짓자마자 색칠 프로그램을 맡겨 둔다. 그림 칩은 맡은 것을 따로 엮으므로, 친구들을 세우는 동안 같이 끝나 있어서 그만큼 막이 빨리 오른다 */
function early() { if (__fast) return; const rt = LOOK.lens.asScreen(new THREE.WebGLRenderTarget(64, 64)), was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); warm(); renderer.setRenderTarget(was); rt.dispose(); }
async function settled(most = 3200) { try { if (await prepare(most)) PACE.place(spot()); /* 지난번에 이곳에서 잘 돌던 그림 단계로 맞춘다 */ } finally { veil = 0; } }
async function prepare(most) {
  const here = world, late = new Promise(k => setTimeout(k, most)); if (__fast) return; const rt = LOOK.lens.asScreen(new THREE.WebGLRenderTarget(64, 64)); { const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); warm(); renderer.setRenderTarget(was); } /* 색칠 프로그램을 한꺼번에 맡겨 두면 그림 칩이 여럿을 나란히 만든다 */
  if (mode === 'home') await Promise.race([Promise.all([arrive, TW.ready()]).catch(() => { }), late]); if (world !== here) return rt.dispose();
  if (mode === 'home') TW.wild.all();      /* 먼 땅도 막 뒤에서 마저 짓는다: 데우는 그림을 찍은 뒤에 지으면 처음 다가갈 때 모양과 색칠 프로그램을 올리느라 멈칫한다 */
  const R = renderer, L = [], was = R.getRenderTarget(); scene.traverse(o => { if (o.frustumCulled && (o.isMesh || o.isPoints || o.isSprite)) { o.frustumCulled = false; L.push(o); } });
  ECO.survey();      /* 막 뒤에서: 다 지은 장면을 위에서 찍어 풀이 자랄 자리를 정하고 꽃을 심는다. 데우는 그림보다 먼저 해야 새로 심은 꽃과 물든 땅도 같이 데워진다 */
  try { R.setRenderTarget(rt); R.compile(scene, cam); const town = mode === 'home', lip = town && homeA.map(a => mouthOf(a.m, a.kind)).find(Boolean); if (lip) lip.visible = true; if (town) homeA.forEach(a => a.m.visible = true); for (const v of town ? [1, 0] : [1]) { if (town) TW.lods(v); R.render(scene, cam); } if (lip) lip.visible = false; if (town) { TW.photo(); booth(); } } catch (e) { console.error(e); }
  R.setRenderTarget(was); rt.dispose(); for (const o of L) o.frustumCulled = true; const again = warmed++; if (LOOK.q > 0) { LOOK.lens.warm(); LOOK.bounce?.warm(); } /* 놀다가 그림 단계가 바뀌어도 멈칫하지 않게, 마지막 그림 셰이더 여섯 개를 처음부터 다 만들어 둔다 */ if (again) bigAim(R, scene, cam); primed = again ? bigLand() : null; /* 크게 보일 캐릭터의 큰 그림을 받아서, 막을 열기 전에 올라가기를 잠깐 기다린다 (처음 켤 때는 기다리지 않는다) */ PACE.clear(); return true;
}
function flash(f) { if (__fast) return f(); const e = $('fade'); e.style.backgroundImage = 'none'; e.classList.add('mini'); e.classList.remove('off'); setTimeout(async () => { cover(); try { f(); } catch (e) { console.error(e); if (f !== startHome) startHome(); } /* 막이 내려온 채로 멈추지 않게 */ await settled(1800); await primed; requestAnimationFrame(() => requestAnimationFrame(() => { e.classList.add('off'); setTimeout(() => e.classList.remove('mini'), 360); })); }, 340); }
function useItem(i) { const D = G.dream; if (!i || D.over || i.used) return; D.hint = null; hero.a = Math.atan2(i.x + DX - hero.x, i.z - hero.z); if (hero.m) hero.m.s.tw = 1; hero.throwT = .6; i.use(); }
function dreamTap(x, y) {
  const D = G.dream, p = D.p; if (D.over || G.going) return;
  if (p.items) { let best = null, bd = Math.max(34, Math.min(W, H) * .1); for (const i of p.items) { const q = project(i.x + DX, i.y, i.z), d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; best = i; } } if (best) useItem(best); }
  else if (p.grid) { const q = groundAt({ clientX: x, clientY: y }); if (q) { const dx = q.x - hero.x, dz = q.z - hero.z; if (Math.hypot(dx, dz) > .5) gridGo(Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : dz > 0 ? 2 : 0); } }
}
function gridGo(k) { const D = G.dream; if (D.over || D.p.busy()) return; hero.a = [Math.PI, Math.PI / 2, 0, -Math.PI / 2][k]; if (D.p.move(k)) D.hint = null; }
function dreamHelp() { const D = G?.dream; if (!D || D.over) return; D.help++; sfx.pop(); if (D.p.help) return D.p.help(); const n = D.p.next(); if (!n) return void ($('pSay').textContent = tr('잠깐만 기다렸다가 다시 눌러 주세요.')); D.hint = n; $('pSay').textContent = tr(n.dir !== undefined ? ['위쪽으로 가 볼까요?', '오른쪽으로 가 볼까요?', '아래쪽으로 가 볼까요?', '왼쪽으로 가 볼까요?'][n.dir] : '반짝이는 곳을 골라 보세요!'); }
function stepDream(dt) {
  const D = G.dream, p = D.p, P1 = { x: hero.x - DX, z: hero.z }; D.t += dt; for (const q of D.timers.filter(q => (q.t -= dt) <= 0)) { D.timers.splice(D.timers.indexOf(q), 1); q.f(); if (G.dream !== D) return; } D.lock -= dt; if (hero.throwT > 0) hero.throwT = Math.max(0, hero.throwT - dt * 3);
  const l = Math.hypot(input.x, input.y);
  if (D.over) hero.sp *= .8;
  else if (p.grid) { const k = l < .45 ? -1 : Math.abs(input.x) > Math.abs(input.y) ? (input.x > 0 ? 1 : 3) : input.y > 0 ? 2 : 0; if (k !== D.dir) { D.dir = k; D.lock = 0; } if (k >= 0 && D.lock <= 0) { gridGo(k); D.lock = .38; } hero.sp = p.busy() ? 5 : 0; }
  else { moveHero(dt, 6.2); P1.x = hero.x - DX; P1.z = hero.z; if (p.bound) p.bound(P1); else { P1.x = clamp(P1.x, -p.w - .4, p.w + .4); P1.z = clamp(P1.z, -p.h - .4, p.h + .9); } }
  p.step(dt, T, P1); hero.x = DX + P1.x; hero.z = P1.z; hero.y = p.y || 0; D.flower?.(dt);
  let sel = null; if (p.items && !D.over) { let bd = 9; for (const i of p.items) { const d = Math.hypot(i.x - P1.x, i.z - P1.z); if (d < i.r + .3 && d < bd) { bd = d; sel = i; } } if (input.fire && !D.fire && sel) useItem(sel); D.fire = input.fire; }
  const mark = D.hint?.use ? D.hint : sel; ringSel.visible = !!mark; if (mark) { ringSel.position.set(mark.x, .32, mark.z); ringSel.scale.setScalar(.95 + Math.sin(T * 7) * (D.hint ? .14 : .04)); ringSel.material.color.set(D.hint ? '#ffb800' : '#ff5f85'); } if (D.hint?.dir !== undefined && Math.random() < dt * 14) { const [a, b] = [[0, -1], [1, 0], [0, 1], [-1, 0]][D.hint.dir]; FX.star.list.push({ x: hero.x + a, y: .8, z: hero.z + b, vx: a * 3.5, vz: b * 3.5, vy: 0, g: 0, r: 0, s: .2, t: 0, l: .6, c: '#ffd24a' }); }
  G.line.slice(0, 9).forEach(a => { turn(a, Math.atan2(hero.x - a.x, hero.z - a.z), dt * 3); if (a.hop === 0 && Math.random() < dt * (D.over ? 5 : .15)) jump(a); drawAnimal(a, dt); });
  if (D.over && D.t > 1.6) leaveDream(true);
}

/* ---------- 대장 먹구름의 부탁 ---------- */
function bossAsk(c) {
  const ks = Object.keys(CRAVE).sort(() => Math.random() - .5).slice(0, 3 + (G.d > 3)), want = pick(ks); c.ask = { want, n: 1, tag: bubble(''), it: ks.map((k, i) => { const m = snackMesh(k); m.scale.setScalar(1.7); const gap = ks.length > 3 ? 2 : 2.6; let x = clamp(hero.x, -14, 14) + (i - (ks.length - 1) / 2) * gap, z = hero.z + (hero.z > 12 ? -3 : 3); const q = Math.hypot(x, z); if (q < 3.4) { x = q ? x / q * 3.4 : 0; z = q ? z / q * 3.4 : 3.4; } m.position.set(x, 0, z); world.add(m); return { k, x, z, m, tag: bubble(SNACKS[k][0]) }; }), cl: [...CRAVE[want]] };
  c.ask.tag.classList.add('clue'); c.ask.tag.hidden = false; c.ask.tag.textContent = tr('흑흑… 그게 먹고 싶어.') + ' ' + dot(c.ask.cl.slice(0, 1)); sfx.thunder(); hint('반짝이가 안 통해요! 먹구름이 먹고 싶은 걸 찾아 주세요.', 5);
}
function stepAsk(c) {
  const A = c.ask; A.near = A.near && A.it.some(i => dist(i, hero) < 2) ? A.near : null;
  for (const i of A.it) { i.m.position.y = .2 + Math.abs(Math.sin(T * 2.4)) * .25; i.m.rotation.y = T; putTag(i.tag, i.x, 2.2, i.z); if (dist(i, hero) > 1.4 || A.near) continue; A.near = i;
    if (i.k === A.want) { A.it.forEach(q => { world.remove(q.m); q.tag.remove(); }); A.tag.remove(); c.ask = null; c.hit = 1; quest('boss', 1); burst(c.x, c.y, c.z, 24, 'heart'); sfx.cheer(); hint(tt`${has(SNACKS[i.k][0], '을', '를')} 먹고 기분이 좋아졌어요! 이제 반짝이를 뿌려요.`, 4); return; }
    world.remove(i.m); i.tag.remove(); A.it.splice(A.it.indexOf(i), 1); scare(1); hint('그게 아니래요! 단서를 다시 들어 보세요.', 4); A.tag.textContent = dot(A.cl.slice(0, ++A.n)); return; }
}

/* ---------- 편지 부탁 ---------- */
const MAIL = { star: [[60, 120, 200], 30, n => tt`별 ${n}개를 모으는 모습을 보고 싶어!`], cloud: [[4, 7, 10], 35, n => tt`심술쟁이 먹구름 ${n}개를 웃게 해 줘.`], puzzle: [[3, 5, 8], 40, n => tt`꽃의 꿈속 수수께끼를 ${n}개 풀어 줘.`], friend: [[12, 20, 30], 30, n => tt`친구를 ${n}마리 데려와 줄래?`], crown: [[1, 2], 50, n => tt`왕관 쓴 동물을 ${n}마리 만나고 싶어.`], bug: [[2, 3, 5], 30, n => tt`곤충을 ${n}마리 만나 보고 싶어. 살금살금 다가가 줘!`], adv: [[1, 2, 3], 40, n => tt`깜짝 모험을 ${n}번 다녀와 줄래?`], boss: [[1, 2], 40, n => tt`대장 먹구름이 먹고 싶은 걸 ${n}번 맞혀 줘.`], fish: [[1, 2, 4], 25, n => tt`호수에서 물고기를 ${n}마리 방울에 태워 줄래?`], crop: [[1, 2, 4], 25, n => tt`텃밭에서 채소를 ${n}번 거두어 줘!`], ride: [[1, 2], 25, n => tt`관람차를 ${n}번 타 봐! 온 마을이 다 보여.`], talk: [[3, 5, 7], 25, n => tt`마을 친구 ${n}명과 인사해 줘.`], stage: [[1, 2, 3], 45, n => tt`마을을 ${n}번 되살려 줘.`] };
const mailText = m => m.t in PNAME ? tt`「${PNAME[m.t]}」 수수께끼를 ${m.n}번 풀어 줘!` : m.t.startsWith('stage') && m.t.length > 5 ? tt`${STAGES[+m.t.at(-1)].name}에 놀러 가서 색을 되찾아 줘.` : MAIL[m.t][2](m.n);
/* 아직 「마을 되살리기」에 가 보지 않은 아이에게는 거기서만 할 수 있는 부탁을 보내지 않는다 */
const LATER = /^(cloud|puzzle|friend|crown|boss|stage)$/, NEAR = [['adv', 'seal'], ['fish', 'turtle'], ['crop', 'squirrel']];
function fillMail() {
  const early = S.open < 2 && !Object.keys(S.seen).length; if (early) { S.mail = (S.mail || []).filter(m => m && !(LATER.test(m.t) && !m.have)); if (!S.mail.length && !Object.keys(S.dex).length) S.mail = NEAR.map(([t, who]) => ({ t, n: 1, r: MAIL[t][1], have: 0, who })); }
  S.mail = S.mail.filter(m => m && ANIMALS[m.who]); const who = Object.keys(S.dex).filter(k => ANIMALS[k]); if (!who.length) who.push('rabbit');
  while (S.mail.length < 3) { const opt = [...Object.keys(MAIL), ...Object.keys(S.seen).filter(k => PNAME[k]), ...Array.from({ length: Math.min(5, S.open) }, (_, i) => 'stage' + i)].filter(t => !S.mail.some(m => m.t === t) && !(early && LATER.test(t))), t = pick(opt), q = MAIL[t], j = q ? Math.random() * q[0].length | 0 : 0; S.mail.push(q ? { t, n: q[0][j], r: q[1] + j * 20, have: 0, who: pick(who) } : { t, n: t in PNAME ? 2 : 1, r: 45, have: 0, who: pick(who) }); } save();
}
const mailDot = () => { $('dot').hidden = !S.mail.some(m => m.have >= m.n); };
function quest(t, n) { if (/^(bug|adv)$/.test(t)) TW.did(t, n); for (const m of S.mail || []) if (m.t === t && m.have < m.n) { m.have = Math.min(m.n, m.have + n); if (m.have >= m.n && mode === 'stage') hint('편지 부탁을 들어줬어요! 집에서 선물을 받아요.', 4); if (m.have >= m.n && mode === 'home') { mailDot(); setTimeout(() => { if (mode === 'home' && sheet === null && !TW.busy() && !TW.hello.on) hint('편지 부탁을 들어줬어요! 편지함에서 선물을 받아요.', 4); }, 3200); } } }

/* ---------- 깜짝 모험 ---------- */
let A = null, AV = null;                       // A = 지금 하는 모험, AV = 그 모험의 점수판
const advOf = id => (S.adv[id] ??= { lv: 1, s: [0, 0, 0] }), dayKey = () => new Date().toDateString();
function leaveAdv() {
  if (!AV) return; A?.dispose?.(); paperFx(false); A = AV = null; document.body.classList.remove('inadv', 'inend', 'induo', 'intale'); pal.stop(); $('msg').classList.add('off'); $('adv').textContent = ''; $('adv').className = ''; $('pAdv').hidden = $('questT').hidden = true; $('questT').className = ''; hero.y = 0; hero.cheer = 0; hero.throwT = 0; cam.fov = 34; cam.updateProjectionMatrix(); sun.intensity = 1.9; hemi.intensity = 1.85;
  if (hero.m) { hero.m.g.visible = true; hero.m.g.scale.setScalar(1.2); hero.m.g.rotation.set(0, 0, 0); } $('throw').classList.remove('off'); $('tThrow').textContent = tr('반짝이');
}
async function startAdv(id, lv = 1, end = null, two = null, tale = null, day = null) {      // end = 끝없는 도전 { seed, aims }, two = 둘이 한 화면에서 { names, kind }
  const start = await load(end ? END[id].file : id), M = tale ? tale.M : end ? END[id] : ADV[id]; leaveAdv(); G = null; clearWorld(); mode = 'adv'; life.uSnow.value = 0; B.stop(); Object.assign(hero, { x: 0, y: 0, z: 0, a: 0, sp: 0, throwT: 0, cheer: 0 }); life.uSpots.value.forEach((v, i) => v.set(0, 0, i ? 0 : 1e5)); fall.visible = false; btnFire = false;
  const g = new THREE.Group(); world.add(g); const V = AV = { id, lv, end, two, tale, day, got: 0, over: 0, t: 0, timers: [] };
  const c = V.c = {
    g, lv, hero, input, cam, scene, stages: STAGES, ui: $('adv'), icon, G3, scatter, ground, plant, settle, look(p) { lookOf(p); life.uSpots.value[0].set(0, 0, 1e5); }, life(r, x = 0, z = 0, i = 0) { life.uSpots.value[i].set(x, z, r); }, goto, turn, jump, draw: drawAnimal, animal: addAnimal, tag: bubble, put: putTag, hint, sfx, project, groundAt, clamp, move: moveHero, solids, mood, smile, names: ANIMALS,
    burst: (x, y, z, n, s = 'star', cols, pow = 4, size = .2) => burst(x, y, z, n, s, cols, pow, size), splash, paperFx, spark: o => FX[o.k || 'star'].list.push({ vx: 0, vy: 0, vz: 0, g: 0, r: 0, s: .15, t: 0, l: .8, c: '#ffd24a', ...o }),
    sky(col, near = 40, far = 78) { dome.visible = false; scene.background = new THREE.Color(col); scene.fog.color.set(col); V.fog = [near, far]; }, low(y) { V.low = y; }, haze(near, far) { V.fog = [near, far]; }, gfx: LOOK, dots: () => renderer.domElement.height, film(...q) { V.film = q; },
    /* 물건에 비칠 둘레 풍경을 한 번 찍어 둔다 (진짜 차처럼 반짝이는 칠에 쓴다). 다 쓰면 dispose */ env(s, k = 0) { const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, k, .1, 200); p.dispose(); return t; },
    /* 그림판(rt)에 덧그린다. 지우지 않으므로 바퀴 자국이 남는다 */ paint(s, k, rt) { const a = renderer.autoClear, m = renderer.shadowMap; m.autoUpdate = false; renderer.autoClear = false; renderer.setRenderTarget(rt); renderer.render(s, k); renderer.setRenderTarget(null); renderer.autoClear = a; m.autoUpdate = true; },
    fall(col) { fall.visible = !!col; if (col) fall.material.color.set(col); }, fov(v) { cam.fov = v; cam.updateProjectionMatrix(); },
    /* 나와 똑같이 차려입은 쌍둥이 (메아리 시계탑) */ twin() { const L = costume || S.look, m = heroModel(L); adorn(m, L); m.m.userData.geo = true; m.g.scale.setScalar(1.2); g.add(m.g); return m; }, walk(m, t, sp, cheer = 0) { poseHero(m, t, sp, 0, cheer); soles(m); },
    cloud(x, y, z, s = 1) { const m = cloudMesh(); m.scale.setScalar(s); m.position.set(x, y, z); g.add(m); return m; },
    clear(list) { for (const o of list) { sweep(o); o.removeFromParent(); } },
    star(n = 1, mute = false) { if (end) { V.raw = (V.raw || 0) + n; const k = Math.floor(V.raw / 3) - V.got; if (k > 0) { addStars(k); V.got += k; } } else { addStars(n); V.got += n; } if (!mute) sfx.coin(); }, num(h) { if (V.num !== h) { const n = V.num?.length; $('pAdv').hidden = !h; $('advN').innerHTML = V.num = h; if (n !== h.length) fitMsg(); } }, hearts: (n, m = 3) => Array.from({ length: m }, (_, i) => icon('heart', i < n ? 'heart' : 'dim')).join(''), time(f) { const was = $('questT').hidden; $('questT').hidden = f == null; if (was !== $('questT').hidden) fitMsg(); $('questT').firstChild.style.width = clamp(f, 0, 1) * 100 + '%'; $('questT').classList.toggle('low', f < .2); },
    two, tale, end: !!end, duel: !!duel && !!end, keep: (k, v) => { const o = S.box ??= {}; if (v !== undefined) { o[k] = v; save(); } return o[k]; }, seed: end?.seed ?? 1, aims: end?.aims || [], show: end?.show || null, from: end?.from || null, fair: !!end && !!(duel || dare), best: k => S.adv[k]?.s, song: music, fmt: v => brief(id, v), pace, got: () => V.raw || 0, fill(f, hot) { this.time(f); $('questT').classList.toggle('fever', !!hot); $('questT').classList.add('fill'); },
    // 놀이 기구 사진: 지금 장면을 다른 자리에서 한 장 찍어 그림으로 돌려준다
    photo(e, l, w, h, fv = 46) { const q = document.createElement('canvas'), k = new THREE.PerspectiveCamera(2 * Math.atan(Math.tan(fv * Math.PI / 360) * H / Math.min(W * h / w, H)) * 180 / Math.PI, W / H, .1, 200), s = renderer.domElement, z = Math.min(s.width / w, s.height / h); q.width = w * 2; q.height = h * 2; k.position.set(...e); k.lookAt(...l); renderer.render(scene, k); q.getContext('2d').drawImage(s, (s.width - w * z) / 2, (s.height - h * z) / 2, w * z, h * z, 0, 0, w * 2, h * 2); return q; },
    pic: thumb, day, bug: bugMesh, had: k => !!S.gift[DECOS[k][3]], toy(k) { const d = 't_' + k, one = !S.gift['toy:' + k]; S.gift['toy:' + k] = 1; S.store[d] = (S.store[d] || 0) + 1; S.fresh[d] = 1; save(); return one; }, gain(k) { const a = DECOS[k][3]; if (S.gift[a]) return false; S.gift[a] = 1; S.store[k] = (S.store[k] || 0) + 1; S.fresh[k] = 1; save(); return true; },
    // 돋보기: 숨은 것(겹 1번)까지 보이는 눈으로 한 번 더 그린다. 그림자는 다시 만들지 않는다
    glass(k, rt) { if (!rt) return new THREE.WebGLRenderTarget(384, 384, { type: renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: 4 }); const s = renderer.shadowMap; s.autoUpdate = false; renderer.setRenderTarget(rt); renderer.render(scene, k); renderer.setRenderTarget(null); s.autoUpdate = true; },
    after(t, f) { V.timers.push({ t, f }); }, thin(o) { lighten(o, () => renderer.domElement.height * LOOK.lod); return o; } /* 놀이 도중에 새로 만든 덩어리도 그림자와 먼 곳에서는 성긴 모양으로 */, get over() { return V.over > 0; }, finish(n, line = '', sc) { if (V.over) return; V.over = .01; if (two) two.sc = sc; if (end) { V.score = n; music(-1); $('hud').hidden = true; return; } V.stars = clamp(Math.round(n), 0, 3); V.line = line; music(n > 0 ? 'joy' : 'home'); n > 0 ? sfx.win() : sfx.no(); $('hud').hidden = true; },
  };
  hudFor('adv'); $('advN').innerHTML = ''; V.num = null; $('pAdv').hidden = false; $('throw').classList.toggle('off', !M.btn); $('tThrow').textContent = M.btn || ''; A = start(c); lighten(g, () => renderer.domElement.height * LOOK.lod); if (W < H && A.tall) c.fov(A.tall); else if (A.wide) c.fov(A.wide); music(M.song); snapCam(); document.body.classList.add('inadv'); document.body.classList.toggle('inend', !!end); document.body.classList.toggle('induo', !!two); document.body.classList.toggle('intale', !!tale?.done); if (tale?.pts != null && !tale.done) pal.start(tale.pts, g); if (two || tale?.done) $('msg').classList.add('off'); else hint(end?.show ? dare?.own ? tr(id === 'crayon' ? '내가 그린 그림이 움직여요!' : '내가 만든 인형극이에요!') : M.seeTip : lv === 4 && M.plus ? M.plus.tip : M.tip, 4); save();
}
function stepAdv(dt) {
  const V = AV; V.t += dt; if (hero.throwT > 0) hero.throwT = Math.max(0, hero.throwT - dt * 3.6); for (const q of V.timers.filter(q => (q.t -= dt) <= 0)) { V.timers.splice(V.timers.indexOf(q), 1); q.f(); if (AV !== V) return; }
  A.step(dt, T); if (AV === V && pal.P) pal.step(dt); if (AV === V && V.over && (V.over += dt) > (A.outro || 2) && !V.shown) { V.shown = true; V.tale ? taleOver() : V.two ? duoResults() : V.end ? endResults() : advResults(); }
}
const eul = s => s.replace(/([가-힣])」을/, (_, x) => x + '」' + ((x.charCodeAt() - 44032) % 28 ? '을' : '를'));       // 받침에 맞는 조사
function advResults() {
  const { id, lv, got, stars, line } = AV, M = ADV[id], R = advOf(id), old = R.s[lv - 1] || 0, more = Math.max(0, stars - old) * 10, twice = id === today() && S.day !== dayKey() && stars > 0; R.s[lv - 1] = Math.max(old, stars); const up = stars > 0 && lv < 3 && R.lv === lv; if (up) R.lv++;
  const gift = stars >= 3 && !S.gift[id]; if (gift) { S.gift[id] = 1; S.store[M.gift] = (S.store[M.gift] || 0) + 1; } if (twice) S.day = dayKey(); const add = more + (twice ? got : 0); if (add) addStars(add); if (stars > 0) quest('adv', 1); const dy = AV.day && stars > 0 ? DY.solve() : ''; save();
  const trip = stars > 0 && !dy ? PK.solve() : '', made = AV.c.made && { id, seed: AV.c.madeSeed, sc: AV.c.madeN, box: AV.c.made }, show = (gift, up) => modal(`${stars > 0 ? PK.heart(id) : ''}<h2>${tr(['조금만 더 하면 돼요!', '해냈어요!', '정말 잘했어요!', '완벽해요!'][stars])}</h2><div class="tri">${[1, 2, 3].map(k => icon('star', k <= stars ? 'on' : '')).join('')}</div><div class="big">${icon('star', 'star')}${got + add}</div>${line ? `<p>${line}</p>` : ''}${dy}${twice ? `<p>${tr('오늘의 모험이라 별이 두 배예요!')}</p>` : ''}${gift ? `<img alt="" src="${thumb('d', M.gift)}"><p>${eul(tt`기념품 「${DECOS[M.gift][0]}」을 받았어요!`)}<br>${tr('마을 꾸미기 상자에 넣어 두었어요.')}</p>` : up && !gift ? `<p>${tt`${lv + 1}단계가 열렸어요!`}</p>` : ''}<div class="row"><button class="btn soft" data-k="home">${tr('집으로')}</button>${stars > 0 && lv < (M.plus ? 4 : 3) ? `<button class="btn soft" data-k="again">${tr('다시')}</button><button class="btn" data-k="next">${lv === 3 ? M.plus.name : tr('다음 단계')}</button>` : `<button class="btn" data-k="again">${tr('한 번 더')}</button>`}</div>${made ? `<div class="row"><button class="btn soft" data-k="see">${tr('다시 보기')}</button><button class="btn sun" data-k="send">${icon('share')}${tr('친구에게 보내기')}</button></div>` : dy ? '' : trip || id === 'sea' && PH.teaser() || nextCard(id)}`,
    k => k === 'see' ? flash(() => replay(id, made.box, made.sc, made.seed)) : k === 'send' ? dareCard(made, () => show(false, false)) : k === 'home' ? go(startHome) : k === 'pho' ? toAlbum() : k === 'try' ? tryNext(id) : go(() => startAdv(id, lv + (k === 'next')), id)); show(gift, up); PK.wire();
}
// 다음에 해 볼 것: 끝없는 도전이 있는 모험이면 그것부터, 아니면 아직 안 해 본 모험
const nextOf = id => !S.tale.at ? { tale: 1 } : END[id] && !S.end[id] ? { end: id } : { adv: Object.keys(ADV).find(k => !S.adv[k]?.s.some(Boolean)) };
function nextCard(id) { const n = nextOf(id); if (n.tale) return `<button class="next" data-k="try"><img alt="" src="assets/tale_1.jpg"><span><small>${tr('새 이야기책')}</small>${tr('꼬마 별 콩이')}</span></button>`; const k = n.end || n.adv; return k ? `<button class="next" data-k="try"><img alt="" src="assets/quest_${n.end && END[k].pic || k}.jpg"><span><small>${tr('다음엔 이거 어때요?')}</small>${n.end ? END[k].name : ADV[k].name}</span></button>` : ''; }
function tryNext(id) { const n = nextOf(id); if (n.tale) taleGo(() => taleScene(0), 0); else if (n.end) go(() => startEnd(n.end), n.end); else go(() => startAdv(n.adv, 1), n.adv); }

/* ---------- 끝없는 도전과 둘이 겨루기 ---------- */
const UNIT = { mole: '{0}점', cans: '{0}개', claw: '인형 {0}개', cake: '{0}층', coaster: '{0}점', show: '하트 {0}개', balloon: '편지 {0}통', crayon: '{0}쪽' }, fmt = (id, v) => UNIT[id] ? tr(UNIT[id], v) : v + 'm', brief = (id, v) => HV[id] ? `<u class="hv ${id}">${icon(HV[id])}${v}</u>` : UNIT[id] && !/ko|ja|zh/.test(lang()) ? '' + v : fmt(id, v), endOf = id => (S.end[id] ??= { best: 0, n: 0 }), medalOf = (id, v) => END[id].goal.filter(g => v >= g).length, PRIZE = [20, 40, 80, 150]; const HV = { show: 'heart', balloon: 'mail', claw: 'paw' }; let duel = null, dare = null;
const medals = (id, v, now = 0) => `<div class="medals">${END[id].goal.map((g, i) => `<div class="${v >= g ? 'on' : ''} ${i >= now && v >= g ? 'new' : ''}">${icon('medal', 'm' + (i + 1))}<small>${brief(id, g)}</small></div>`).join('')}</div>`;
function startEnd(id, R = null) {      // R = 친구가 보낸 도전장
  dare = duel ? null : R;   $('home').hidden = true; if (sheet) closeSheet(); $('home').hidden = true; const E = endOf(id), D = duel, had = medalOf(id, E.best); E.n++;
  const aims = D ? D.turn ? [{ v: D.sc[D.who], name: D.names[D.who], me: !D.who }] : [] : R ? [{ v: R.ride ? 0 : R.sc, name: tr('친구') }] : [...END[id].goal.map((v, i) => ({ v, m: i + 1 })).filter(q => q.m > had), { v: E.best }];
  return startAdv(id, 1, { seed: D ? D.seed : R ? R.seed : Math.random() * 1e9 | 0, show: R?.ride ? R.box : null, from: R?.box || null, aims: aims.filter(q => q.v > 0).sort((a, b) => a.v - b.v) });
}
function endResults() {
  if (AV.end.show) return dareTurn();   const { id, got, score } = AV, E = endOf(id), was = E.best, had = medalOf(id, was), now = medalOf(id, score), D = duel, mine = !D || !(D.turn ? 1 - D.who : D.who); if (mine && score > was) E.best = score; END[id].card ? TW.did('play', 1) : quest('adv', 1); if (D) { save(); return duelNext(score); }
  let prize = 0; for (let i = had; i < now; i++) prize += PRIZE[i]; if (prize) addStars(prize); save(); const best = score > was && was > 0, goal = END[id].goal[Math.max(now, had)], left = was - score; now > had || best ? sfx.win() : sfx.friend(1); const mineIs = { id, seed: AV.end.seed, sc: score, box: AV.c.made }; if (dare) return dareResults(mineIs, got + prize);
  const line = best ? tr(id === 'coaster' ? '지난 기록보다 {0} 더 두근거려요!' : id === 'show' ? '지난번보다 {0} 더 받았어요!' : id === 'balloon' ? '지난 기록보다 {0} 더 전했어요!' : END[id].card ? '지난 기록보다 {0} 더 해냈어요!' : '지난 기록보다 {0} 더 갔어요!', fmt(id, score - was)) : left > 0 && left <= was * .25 ? tr('아깝다! 최고 기록까지 {0} 남았어요.', fmt(id, left)) : goal ? tr('{0}까지 {1} 남았어요!', MEDAL[Math.max(now, had)], fmt(id, goal - score)) : was ? tr('내 최고 기록은 {0}!', fmt(id, was)) : '';
  const show = () => modal(`<h2>${best ? tr('신기록!') : now > had ? tr('{0}!', MEDAL[now - 1]) : tr(['잘했어요!', '한 번만 더 해 볼까요?', '점점 잘하고 있어요!'][E.n % 3])}</h2><div class="score ${best || now > had ? 'hot' : ''}">${brief(id, score)}</div>${medals(id, Math.max(score, was), had)}${line ? `<p>${line}</p>` : ''}<div class="big small">${icon('star', 'star')}${got + prize}</div><div class="row"><button class="btn soft" data-k="home">${tr('집으로')}</button><button class="btn soft" data-k="duel">${tr('둘이 겨루기')}</button>${score > 0 ? `<button class="btn sun" data-k="dare">${icon('share')}${tr('도전장 보내기')}</button>` : ''}${mineIs.box?.rec ? `<button class="btn soft" data-k="see">${tr('다시 보기')}</button>` : ''}<button class="btn wide" data-k="again">${tr('한 번 더!')}</button></div>`,
    k => k === 'home' ? go(startHome) : k === 'see' ? flash(() => replay(id, mineIs.box, score, mineIs.seed)) : k === 'duel' ? duelCard(id, show) : k === 'dare' ? dareCard(mineIs, show) : flash(() => startEnd(id))); show();
}
// 도전장: 기록과 길을 링크에 담아 보내면, 받은 친구가 똑같은 길에서 도전하고 답장을 보낼 수 있다
const copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); let ok = false; a.value = t; a.style.cssText = 'position:fixed;opacity:0;user-select:text;-webkit-user-select:text'; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { /* 막혀 있으면 글자를 보여 준다 */ } a.remove(); return ok; } };
function dareCard(o, back, note = '', raw) {
  const url = link(o), card = (n, r) => dareCard(o, back, n, r);
  modal(`<h2>${tr('도전장 보내기')}</h2><p>${note || (o.box ? END[o.id].send : END[o.id].card ? tr('친구도 똑같은 놀이로 내 기록에 도전해요!') : tr('친구도 똑같은 길에서 내 기록에 도전해요!'))}</p><div class="dare">${qrSvg(url) || `<img alt="" src="assets/quest_${END[o.id].pic || o.id}.jpg">`}<span><b>${brief(o.id, o.sc)}</b>${raw ? `<i class="link">${url}</i>` : o.box?.rec ? '' : tr('옆에 있는 친구는 카메라로 비춰요.')}</span></div><div class="row"><button class="btn soft" data-k="x">${tr('돌아가기')}</button><button class="btn ${navigator.share ? 'soft' : ''}" data-k="copy">${tr('링크 복사')}</button>${navigator.share ? `<button class="btn wide send" data-k="send">${icon('share')}${tr('보내기')}</button>` : ''}</div>`,
    k => { if (k === 'x') return back(); if (k === 'copy') return copy(url).then(ok => ok ? card(tr('링크를 복사했어요! 친구에게 붙여 넣어 주세요.')) : card(tr('이 링크를 친구에게 보내 주세요.'), true)); navigator.share({ title: tr('숲속 마을 구조대'), text: tr('「{0}」 내 기록은 {1}! 나를 이길 수 있어?', END[o.id].name, fmt(o.id, o.sc)), url }).catch(() => {}); card(); });
}
const rival = d => `<div class="score">${brief(d.id, d.sc)}<small>${tr('친구 기록')}</small></div>`, doneDare = d => { const L = S.dares ??= []; if (L.includes(d.code)) return false; L.push(d.code); if (L.length > 40) L.shift(); return true; };
function dareIn(d) {
  const M = END[d.id], play = ride => go(() => startEnd(d.id, { ...d, ride }), d.id); sfx.friend(3);
  modal(`<h2>${tr('도전장이 왔어요!')}</h2><div class="dare come"><img alt="" src="assets/quest_${M.pic || d.id}.jpg"><span>${M.name}<b>${brief(d.id, d.sc)}</b><small>${tr('친구 기록')}</small></span></div><div class="row"><button class="btn soft" data-k="x">${tr('다음에 할래요')}</button>${d.box ? `<button class="btn sun" data-k="ride">${M.see}</button>` : ''}<button class="btn ${d.box ? 'wide' : ''}" data-k="go">${tr('도전!')}</button></div>`, k => { if (k !== 'x') return play(k === 'ride'); doneDare(d); save(); });
}
// v114까지 놀이동산 놀이의 도전장은 어느 놀이인지 적히지 않은 채 나갔다. 그런 링크는 받은 사람이 놀이를 고른다
function dareWhich(d) { sfx.friend(3); modal(`<h2>${tr('도전장이 왔어요!')}</h2><p>${tr('어떤 놀이의 도전장인지 골라 주세요.')}</p><div class="langs which">${d.ids.map(k => `<button class="btn sun" data-k="${k}"><img alt="" src="assets/quest_${END[k].pic || k}.jpg">${END[k].short}<small>${fmt(k, d.sc)}</small></button>`).join('')}</div><button class="btn soft" data-k="x">${tr('다음에 할래요')}</button>`, k => { if (k !== 'x') return dareIn({ ...d, id: k }); doneDare(d); save(); }); document.activeElement?.blur?.(); }
function dareTurn() { const d = dare; sfx.friend(3); if (d.own) return ownTurn(d); modal(`<h2>${tr('재미있었나요?')}</h2><p>${END[d.id].turn}</p>${rival(d)}<div class="row"><button class="btn soft" data-k="home">${tr('집으로')}</button><button class="btn" data-k="go">${tr('도전!')}</button></div>`, k => k === 'go' ? flash(() => startEnd(d.id, { ...d, ride: false })) : go(startHome)); }
function dareResults(o, got) {
  const d = dare, w = Math.sign(o.sc - d.sc), first = w > 0 && doneDare(d); if (first) { addStars(30); got += 30; } save(); w > 0 ? sfx.win() : 0;
  const show = () => modal(`<h2>${w > 0 ? tr('도전 성공!') : w ? tr('조금만 더!') : tr('비겼어요!')}</h2><div class="vs">${[[tr('나'), o.sc, w > 0], [tr('친구'), d.sc, w < 0]].map(([n, v, on]) => `<div class="${on ? 'on' : ''}">${icon('crown')}<span>${n}</span><b>${brief(o.id, v)}</b></div>`).join('')}</div>${w ? `<p>${tr('{0} 차이!', fmt(o.id, Math.abs(o.sc - d.sc)))}</p>` : ''}<div class="big small">${icon('star', 'star')}${got}</div><div class="row"><button class="btn soft" data-k="home">${tr('집으로')}</button>${w > 0 ? `<button class="btn soft" data-k="again">${tr('한 번 더!')}</button><button class="btn wide" data-k="dare">${icon('share')}${tr('답장 보내기')}</button>` : `${o.sc > 0 ? `<button class="btn soft" data-k="dare">${icon('share')}${tr('답장 보내기')}</button>` : ''}<button class="btn wide" data-k="again">${tr('한 번 더!')}</button>`}</div>`,
    k => k === 'home' ? go(startHome) : k === 'dare' ? dareCard(o, show) : flash(() => startEnd(d.id, { ...d, ride: false }))); show();
}
// 링크로 들어왔을 때. 새로고침이면 이미 끝낸 도전장은 다시 보여 주지 않는다
let dcode = location.hash; const isDare = () => location.hash.startsWith('#d=');
function dareOpen(again) {
  if (!isDare()) return; const d0 = inLink(), d = d0 && (d0.ids || Object.hasOwn(END, d0.id)) ? d0 : null, f = () => d ? d.id ? dareIn(d) : dareWhich(d) : modal(`<h2>${tr('도전장이 왔어요!')}</h2><p>${tr('그런데 링크가 조금 잘렸어요. 친구에게 다시 보내 달라고 해 주세요.')}</p><button class="btn" data-k="ok">${tr('좋아요')}</button>`, () => { });
  if (again && (!d || S.dares?.includes(d.code))) return; paused = false; if (sheet) closeSheet(); mode === 'home' ? f() : go(() => { startHome(); f(); });
}
addEventListener('hashchange', () => { if (dcode === location.hash) return; dcode = location.hash; dareOpen(); });
// 내가 한 공연을 다시 본다
const replay = (id, box, sc, seed = 1) => startEnd(id, { id, box, sc, seed, ride: true, own: true });
function ownTurn(d) { const show = () => modal(`<h2>${tr('재미있었나요?')}</h2><div class="score">${brief(d.id, d.sc)}<small>${tr('내 기록')}</small></div><div class="row"><button class="btn soft" data-k="home">${tr('집으로')}</button><button class="btn soft" data-k="see">${tr('다시 보기')}</button><button class="btn sun" data-k="dare">${icon('share')}${tr('도전장 보내기')}</button><button class="btn wide" data-k="go">${d.id === 'crayon' ? END.crayon.name : tr('새 공연 하기')}</button></div>`, k => k === 'home' ? go(startHome) : k === 'dare' ? dareCard(d, show) : flash(() => k === 'see' ? replay(d.id, d.box, d.sc, d.seed) : startEnd(d.id))); show(); }
const modalAgain = id => modal(`<h2>${END[id].name}</h2><div class="row"><button class="btn soft" data-k="home">${tr('집으로')}</button><button class="btn" data-k="again">${tr('한 번 더!')}</button></div>`, k => k === 'home' ? go(startHome) : flash(() => startEnd(id)));
const ends = make => Object.entries(END).filter(q => !!q[1].make === make).map(([k, M]) => { const v = S.end[k]?.best || 0, m = medalOf(k, v); return `<button class="card adv end" data-e="${k}" style="background:${M.card || ADV[k].card}"><img alt="" src="assets/quest_${M.pic || k}.jpg">${m ? `<i>${icon('medal', 'm' + m)}</i>` : ''}<span>${M.short}<small>${v ? brief(k, v) : tr('도전!')}</small></span></button>`; }).join('');
function endCard(id) {
  const M = END[id], E = S.end[id]; sfx.pop();
  modal(`<h2>${M.name}</h2><p>${M.how}</p>${E?.best ? `<div class="score">${brief(id, E.best)}<small>${tr('내 최고 기록')}</small></div>` : ''}${medals(id, E?.best || 0, 9)}<div class="row"><button class="btn sun" data-k="duel">${tr('둘이 겨루기')}</button><button class="btn" data-k="go">${tr(id === 'show' ? '시작!' : '도전!')}</button></div><div class="row">${id === 'show' && S.box?.play ? `<button class="btn soft" data-k="see">${tr('지난 공연 보기')}</button>` : ''}<button class="btn soft" data-k="x">${tr('다음에 할래요')}</button></div>`, k => k === 'go' ? go(() => startEnd(id), id) : k === 'see' ? go(() => replay(id, S.box.play, S.box.play.sc), id) : k === 'duel' && duelCard(id));
}
// 한 휴대폰을 번갈아 들고 똑같은 길에서 겨룬다. who = 먼저 하는 사람 (0 = 나), 진 사람이 다음 판을 먼저 한다
function duelCard(id, no) {
  modal(`<h2>${tr('누구랑 겨룰까요?')}</h2><p>${END[id].duel || END[id].card && tr('휴대폰 하나로 번갈아 해요. 누가 더 잘하나 겨뤄 봐요!') || tr('휴대폰 하나로 번갈아 해요. 둘 다 똑같은 길이라 공평해요!')}</p><div class="langs">${['친구', '엄마', '아빠', '동생'].map(n => `<button class="btn sun" data-k="${n}">${tr(n)}</button>`).join('')}</div><button class="btn soft" data-k="x">${tr('다음에 할래요')}</button>`, k => { if (k === 'x') return no?.(); duel = { id, names: [tr('나'), tr(k)], win: [0, 0], who: 0 }; duelStart(); });
}
function duelStart() { Object.assign(duel, { seed: Math.random() * 1e9 | 0, turn: 0, sc: [0, 0] }); duelTurn(); }
const duelNow = () => duel.turn ? 1 - duel.who : duel.who;
function duelTurn() {
  const D = duel, i = duelNow(), o = 1 - i; modal(`<h2>${i ? tr('{0} 차례!', D.names[i]) : tr('내 차례!')}</h2>${D.turn ? `<div class="score">${brief(D.id, D.sc[o])}<small>${o ? tr('{0} 기록', D.names[o]) : tr('내 기록')}</small></div><p>${tr('이 기록을 넘으면 이겨요!')}</p>` : `<p>${tr('먼저 기록을 세워요!')}</p>`}<div class="row"><button class="btn soft" data-k="x">${tr('그만하기')}</button><button class="btn" data-k="go">${tr('준비됐어요')}</button></div>`,
    k => k === 'go' ? AV ? flash(() => startEnd(D.id)) : go(() => startEnd(D.id), D.id) : (duel = null, mode === 'home' ? 0 : go(startHome)));
}
function duelNext(score) {
  const D = duel, i = duelNow(); D.sc[i] = score; if (!D.turn) { D.turn = 1; sfx.friend(3); return duelTurn(); }
  const w = D.sc[0] === D.sc[1] ? -1 : D.sc[0] > D.sc[1] ? 0 : 1; if (w >= 0) { D.win[w]++; D.who = 1 - w; } sfx.win(); addStars(5); save();
  modal(`<h2>${w < 0 ? tr('비겼어요!') : w ? tr('{0} 승리!', D.names[w]) : tr('내가 이겼어요!')}</h2><div class="vs">${[0, 1].map(k => `<div class="${k === w ? 'on' : ''}">${icon('crown')}<span>${D.names[k]}</span><b>${brief(D.id, D.sc[k])}</b></div>`).join('')}</div><p>${w < 0 ? '' : tr('{0} 차이!', fmt(D.id, Math.abs(D.sc[0] - D.sc[1]))) + ' '}${tr('지금까지 {0} 대 {1}', D.win[0], D.win[1])}</p><div class="row"><button class="btn soft" data-k="home">${tr('그만하기')}</button><button class="btn" data-k="go">${tr('한 판 더!')}</button></div>`, k => { if (k === 'go') return duelStart(); duel = null; go(startHome); });
}
// 한 화면에서 둘이 동시에: 누구랑 할지, 그 사람이 어떤 동물이 될지 고른다
function duoCard(id) {
  const M = ADV[id]; sfx.pop(); modal(`<h2>${M.name}</h2><p>${M.duo}</p><p class="sit2">${M.sit || tr('휴대폰을 가운데 놓고 마주 앉아요. 가로로 들면 나란히 앉아서 해요.')}</p><div class="langs">${['친구', '엄마', '아빠', '동생'].map(n => `<button class="btn sun" data-k="${n}">${tr(n)}</button>`).join('')}</div><button class="btn soft" data-k="x">${tr('다음에 할래요')}</button>`, k => k !== 'x' && duoPick({ id, names: [tr('나'), tr(k)], win: [0, 0] }));
}
function duoPick(D) {
  const L = [...new Set([...Object.keys(S.dex).filter(k => ANIMALS[k] && S.dex[k]).sort(() => Math.random() - .5), 'rabbit', 'fox', 'bear', 'cat', 'puppy', 'penguin'])].slice(0, 6);
  modal(`<h2>${tr('어떤 친구가 될까요?')}</h2><p>${tr('{0}, 마음에 드는 친구를 골라요!', D.names[1])}</p><div class="who">${L.map(k => `<button data-k="${k}" aria-label="${ANIMALS[k].name}"><img alt="" src="${thumb('a', k)}"></button>`).join('')}</div>`, k => { D.kind = k; go(() => { if (sheet) closeSheet(); $('home').hidden = true; return duoStart(D); }, D.id); });
}
const duoStart = D => startAdv(D.id, 1 + (D.n = (D.n || 0) + 1) % 3, null, D);      // 판마다 놀이터가 바뀐다
function duoResults() {
  const D = AV.two, [a, b] = D.sc, w = a === b ? -1 : a > b ? 0 : 1, u = ADV[D.id].unit || ''; if (w >= 0) D.win[w]++; addStars(5); quest('adv', 1); save();
  modal(`<h2>${w < 0 ? tr('비겼어요!') : w ? tr('{0} 승리!', D.names[1]) : tr('내가 이겼어요!')}</h2><div class="vs">${[0, 1].map(k => `<div class="${k === w ? 'on' : ''}">${icon('crown')}<span>${D.names[k]}</span><b>${D.sc[k]}${u}</b></div>`).join('')}</div><p>${tr('지금까지 {0} 대 {1}', D.win[0], D.win[1])}</p><div class="row"><button class="btn soft" data-k="home">${tr('그만하기')}</button><button class="btn" data-k="go">${tr('한 판 더!')}</button></div>`, k => k === 'go' ? flash(() => duoStart(D)) : go(startHome));
}
function advCard(id) {
  const M = ADV[id], R = advOf(id); sfx.pop();
  modal(`${PK.heart(id)}<h2>${M.name}</h2>${id === today() && S.day !== dayKey() ? `<p class="day">${tr('오늘의 모험! 별 두 배')}</p>` : ''}<p>${M.how}</p><div class="lvs">${[1, 2, 3].map(l => `<button class="btn ${l === R.lv ? '' : 'soft'}" data-k="${l}" ${l > R.lv ? 'disabled' : l === R.lv ? 'data-first' : ''}>${tr(['쉬움', '보통', '어려움'][l - 1])}<span>${[1, 2, 3].map(k => icon('star', k <= R.s[l - 1] ? 'on' : '')).join('')}</span></button>`).join('')}</div>${M.plus ? `<button class="btn plus" data-k="4" style="--p:url(assets/quest_${id}_4.jpg)"><b>${M.plus.name}</b><span>${[1, 2, 3].map(k => icon('star', k <= (R.s[3] || 0) ? 'on' : '')).join('')}</span></button>` : ''}${S.gift[id] ? '' : `<p class="gift"><img alt="" src="${thumb('d', M.gift)}">${eul(tt`별 셋을 모으면 「${DECOS[M.gift][0]}」을 드려요`)}</p>`}${id === 'sea' ? PH.teaser() : ''}${id === 'bake' ? loafRow(loaves(S)) : ''}${M.duo ? `<button class="btn sun" data-k="duo">${tr('한 화면에서 둘이 하기')}</button>` : ''}<button class="btn soft" data-k="x">${tr('다음에 할래요')}</button>`, k => { if (k === 'pho') { dexTab = 'pho'; openSheet('dex'); } else if (k === 'duo') duoCard(id); else if (k !== 'x') go(() => { closeSheet(); $('home').hidden = true; return startAdv(id, +k); }, id); }); PK.wire();
}

/* ---------- 이야기책 ---------- */
// 콩이: 이야기 속 모험에서는 주인공 옆을 떠다니고, 이야기를 시작한 뒤에는 우리 마을에도 놀러 온다
const pal = {
  P: null, x: 0, y: 0, z: 0,
  start(n, g, home) { pal.stop(); const P = pal.P = pipMesh(n, S.tale.pick.wear); pal.home = home; pal.t = 0; Object.assign(pal, { x: hero.x + 1, y: hero.y || 0, z: hero.z }); P.g.scale.setScalar(.62); g.add(P.g); if (home === 'both') { pal.c = cloudMesh(); smile(pal.c); pal.c.scale.setScalar(.6); g.add(pal.c); } },
  stop() { if (!pal.P) return; pal.P.free(); pal.P = pal.c = null; },
  step(dt) { const P = pal.P; if (!P) return; pal.t += dt; const h = hero, sky = pal.home === 'sky'; if (sky) _v.set(W > H ? -.56 : -.7, W > H ? .4 : .55, .5).unproject(cam).sub(cam.position).setLength(9).add(cam.position); const d = pal.home ? 1.25 : .95, tx = sky ? _v.x : h.x + Math.cos(h.a) * d - Math.sin(h.a) * .5, ty = sky ? _v.y - .5 : (h.y || 0) + (pal.home === 'both' ? .75 : pal.home ? .1 : 1.15) + Math.sin(T * 2) * .1, tz = sky ? _v.z : h.z - Math.sin(h.a) * d - Math.cos(h.a) * .5, far = Math.hypot(tx - pal.x, ty - pal.y, tz - pal.z), k = far > 12 || sky ? 1 : 1 - Math.exp(-dt * (pal.home ? 3.4 : 7)); pal.x += (tx - pal.x) * k; pal.y += (ty - pal.y) * k; pal.z += (tz - pal.z) * k; const up = pal.c ? .34 : 0; P.step(dt, pal.home && !pal.c && !sky && far > .6 ? 1 : 0); P.g.position.set(pal.x, pal.y + up, pal.z); if (sky) P.g.scale.setScalar(W > H ? .85 : .5); pal.c?.position.set(pal.x, pal.y + .1, pal.z); if (Math.random() < dt * (1 + P.n)) FX.star.list.push({ x: pal.x + rnd(-.3, .3), y: pal.y + rnd(.1, .7) + up, z: pal.z, vx: 0, vy: -.5, vz: 0, g: 0, r: 0, s: .1, t: 0, l: .8, c: pick(['#ffd24a', '#fff2b0']) }); },
  near(e) { if (!pal.P) return false; const k = pal.home === 'sky' ? pal.P.g.scale.x : .62, y = pal.y + (pal.c ? .34 : 0), a = project(pal.x, y + .55 * k, pal.z), b = project(pal.x, y + 1.2 * k, pal.z); return a[2] && Math.hypot(a[0] - e.clientX, a[1] - e.clientY) < Math.max(24, Math.abs(a[1] - b[1])); },
  poke() { const P = pal.P; if (!P) return; P.jump(); P.wave = 1.6; if (P.n > 3) P.spin = .8; sfx.friend(5); burst(pal.x, pal.y + .8, pal.z, 10, 'star', ['#ffd24a', '#fff2b0'], 3, .16); hint(pick(['데굴데굴! 나 불렀어?', '오늘은 어디로 갈까?', '우리 마을이 제일 좋아!', '반짝! 나 예쁘지?']), 2.4); },
};
const palHome = () => { const t = S.tale; return !t.at ? 0 : t.at >= CHAPTERS.length && t.last ? t.last : 'way'; };
const taleGo = (f, ch) => go(f, CHAPTERS[ch].adv, tr('{0}장', ch + 1) + ' · ' + CHAPTERS[ch].name);
function taleScene(ch, part = 'a') {
  const t = S.tale; if (sheet) closeSheet(); $('home').hidden = true; return startAdv('tale', 1, null, null, { M: { name: CHAPTERS[ch].name, song: part === 'a' ? [3, 2, 1, 0, 3, 2][ch] : 2 }, id: ch + 1 + part, pts: Math.min(5, ch), pick: t.pick, set(k, v) { t.pick[k] = v; save(); }, read: v => v === undefined ? t.read : (t.read = v ? 1 : 0, save()), done: () => part === 'a' ? taleGo(() => tale2(ch), ch) : taleEnd(ch) });
}
function tale2(ch) { const C = CHAPTERS[ch], M = ADV[C.adv], lv = Math.min(2, advOf(C.adv).lv); return startAdv(C.adv, lv, null, null, { M: { ...M, tip: C.tip }, ch, pts: Math.min(5, ch), pick: S.tale.pick }); }
function taleOver() {
  const { id, lv, stars, line, tale: { ch } } = AV, R = advOf(id), old = R.s[lv - 1]; R.s[lv - 1] = Math.max(old, stars); if (stars > 0 && lv < 3 && R.lv === lv) R.lv++; if (stars > old) addStars((stars - old) * 10); if (stars > 0) quest('adv', 1); save(); if (stars > 0) return flash(() => taleScene(ch, 'b'));
  modal(`<h2>${tr('조금만 더 하면 돼요!')}</h2><img alt="" src="${thumb('z', 'pip:' + Math.min(5, ch) + ':' + (S.tale.pick.wear || ''))}">${line ? `<p>${line}</p>` : ''}<div class="row"><button class="btn soft" data-k="b">${tr('그냥 넘어가기')}</button><button class="btn" data-k="again">${tr('다시 해 보기')}</button></div>`, k => k === 'b' ? flash(() => taleScene(ch, 'b')) : flash(() => tale2(ch)));
}
function taleEnd(ch) {
  const t = S.tale, first = t.at <= ch, last = ch === CHAPTERS.length - 1, n = Math.min(5, ch + 1), pip = `<img alt="" src="${thumb('z', 'pip:' + n + ':' + (t.pick.wear || ''))}">`; t.at = Math.max(t.at, ch + 1); if (first) addStars(20); sfx.win();
  if (last) { const e = t.pick.end || 'sky', E = ENDS[e], got = !t.end[e]; t.end[e] = 1; t.last = e; if (got) { S.store[E.deco] = (S.store[E.deco] || 0) + 1; addStars(50); } save(); const k = Object.keys(ENDS).filter(q => t.end[q]).length; return modal(`<h2>${tr('끝')} · ${E.name}</h2>${pip}<p>${E.line}</p>${got ? `<div class="big small">${icon('star', 'star')}${50 + (first ? 20 : 0)}</div><p class="gift"><img alt="" src="${thumb('d', E.deco)}">${eul(tt`기념품 「${DECOS[E.deco][0]}」을 받았어요!`)}</p>` : ''}<p>${k < 3 ? tr('찾은 결말 {0}/3. 다르게 고르면 다른 결말이 나와요!', k) : tr('세 가지 결말을 모두 찾았어요!')}</p><div class="row"><button class="btn soft" data-k="book">${tr('이야기책')}</button><button class="btn" data-k="home">${tr('집으로')}</button></div>`, q => go(async () => { await startHome(); if (q === 'book') taleBook(); })); }
  save(); modal(`<h2>${tr('{0}장 끝!', ch + 1)}</h2>${pip}<p>${tr('빛 조각을 {0}개 찾았어요!', n)}</p>${first ? `<div class="big small">${icon('star', 'star')}20</div>` : ''}<p>${tr('다음 이야기')}: ${CHAPTERS[ch + 1].name}</p><div class="row"><button class="btn soft" data-k="home">${tr('집으로')}</button><button class="btn" data-k="next">${tr('다음 장')}</button></div>`, k => k === 'next' ? taleGo(() => taleScene(ch + 1), ch + 1) : go(startHome));
}
function taleBook() { mapTab = 'tale'; openSheet('map'); }
function talePage() {
  const t = S.tale, k = Object.keys(ENDS); return `<div class="bookh"><img alt="" src="${thumb('z', 'pip:' + Math.min(5, t.at) + ':' + (t.pick.wear || ''))}"><div><h3>${tr('꼬마 별 콩이')}</h3><p>${t.at >= CHAPTERS.length ? tr('장을 골라 다시 읽을 수 있어요. 다르게 골라 볼까요?') : t.at ? tr('빛 조각 {0}/5', Math.min(5, t.at)) : tr('밤하늘에서 떨어진 꼬마 별을 집에 데려다줘요!')}</p></div></div>` + CHAPTERS.map((C, i) => { const on = i <= t.at; return `<button class="card adv chapc ${on ? '' : 'lock'} ${i === t.at ? 'now' : ''}" data-ch="${i}" style="background:${['#4b5296', '#5aa6e0', '#e8743c', '#c98a4a', '#8a6aa8', '#5a6fd0'][i]}"><img alt="" src="assets/tale_${i + 1}.jpg"><span><small>${tr('{0}장', i + 1)}${i < t.at ? ' ✓' : ''}</small>${on ? C.name : '?'}</span></button>`; }).join('') + `<h3>${tr('찾은 결말')}<small>${k.filter(q => t.end[q]).length}/3</small></h3><div class="trio">${k.map(q => `<div class="endc ${t.end[q] ? 'on' : ''}"><img alt="" src="${thumb('d', ENDS[q].deco)}" class="${t.end[q] ? '' : 'dark'}"><span>${t.end[q] ? ENDS[q].name : '?'}</span></div>`).join('')}</div>`;
}

/* ---------- 우리 집 ---------- */
const HOME0 = { name: 'home', ground: '#66cb52', ground2: '#36ae58', path: '#f3dba6', out: '#48b255', sky: '#cdeefa', trees: ['cherry', 'green', 'maple'], props: ['rock', 'mushroom'], flowers: ['#ff8fb0', '#ffffff', '#ffd24a'], fall: '#ffc0d4', grass: '#7cc668', wither: '#b7a9b8', turf: { w: 36, d: 34, per: 170 }, path2: '#e3c287', edge: '#c9b27c', light: SUNNY, clouds: .9 };
let homeA = [], HR = 17, HOME = HOME0; const seasonal = () => (HOME = { ...HOME0, ...THEME[seasonNow(S)] });
let wood = null;
let snowy = null;
function startHome() {
  duel = dare = null;   V.rankUp(); HR = V.radius(); leaveAdv(); G = null; clearWorld(); lookOf(seasonal()); life.uSpots.value[0].set(0, 0, 120); mode = 'home'; hero.x = 0; hero.z = 4.5; hero.a = 0; hero.sp = 0; hero.throwT = 0; trail.length = 0; trail.push({ x: 0, z: 0 });
  const h = ST.homeMesh(); h.scale.setScalar(1.55); h.position.set(0, 0, -4.5); world.add(h);
  const PL = TW.plan(HR); ground(HOME, PL.paths, PL.spots, PL.L, 2048, 1024, PL.sea); if (HOME.land?.path) furnish(world, HOME, { paths: PL.paths, spots: PL.spots, r: PL.L, clear: (x, z) => Math.hypot(x, z + 4.5) > 5 && PL.taken.every(o => (o.x - x) * (o.x - x) + (o.z - z) * (o.z - z) > o.r * o.r) });
  settle([[0, -4.5, 4.2, 0, .5], ...[-1.5, 0, 1.5].map(x => [x, -4.6, 2.6, 1.5, .2]), ...PL.shade]);
  const taken = [{ x: 0, z: 3, r: 4 }, { x: 0, z: -4, r: 3.2 }, ...PL.taken]; /* 모랫길 위에는 꽃이 나지 않는다 */ wood = plant(HOME, PL.ok, taken, PL.L, null, { nt: 150, ring: 116, np: 84, nf: 1500, edge: (a, x, z) => Math.sin(a) < .72 && !PL.wet(x, z, 3), late: true });
  snowy = HOME.step ? prints(world, ...HOME.step) : null; DY.start(); const here = world, off = DY.open() && !DY.done() ? DY.who() : '', kin = TW.guests(Object.keys(S.dex).filter(k => ANIMALS[k] && k !== off).sort(() => Math.random() - .5)), come = () => { if (world === here) homeA = kin.filter(k => loaded([k])).map((k, i) => { const at = TW.haunt(i), a = addAnimal(k, at ? at[0] + rnd(-1, 1) * at[2] : rnd(-.5, .5) * HR, at ? at[1] + rnd(-1, 1) * at[2] : rnd(0, .55) * HR, { crown: !!S.crown[k] && Math.random() < .5, at }); a.tag = bubble(''); a.tag.textContent = S.names[k] || ANIMALS[k].name; return a; }); }; homeA = []; arrive = loaded(kin) ? come() : need(kin).then(come);      // 친구들은 모양이 오는 대로 마당에 나온다
  X.start({ house: h, ...wood }); V.start(); if (palHome()) pal.start(Math.min(5, S.tale.at), world, palHome()); TW.start(wood); B.start('home', 9, PL.L - 9, TW.open, 6); hudFor('home'); radio = 0; setTune(); snapCam();
  /* 풀이 자랄 자리: 집과 나무가 다 선 다음에 하루의 볕·물가·밟히는 자리를 살펴서 풀과 꽃을 거기에 맞춘다. 마음 나무처럼 늦게 서는 것이 있으면 그때 한 번 더 살핀다 */
  ECO.want({ pose: () => TW.allNear(), arc: [SUNS.morn, HOME.light.at, SUNS.dusk], worn: () => TW.worn(), snow: !!HOME.snow, soil: HOME.path2 || HOME.path, sow: wood.sow }); TW.ready().then(() => { if (world === here) ECO.again(); }).catch(() => { });
}

/* ---------- 집 안 ---------- */
const ROOM = { name: 'room', out: '#a3d97c', sky: '#d6f0fb', fall: '#ffffff', wither: '#b7a9b8', light: { hemi: ['#fffaf4', '#f6d9cb', 1.95], sun: ['#fff0d2', 1.75], at: [7, 20, 15] } };
/* 지붕 아래: 우리 집(HS)이나 거북 할아버지 박물관(MU). IN 은 지금 들어가 있는 곳 */
function roofed(q) { duel = null; leaveAdv(); G = null; clearWorld(); lookOf(ROOM); life.uSpots.value[0].set(0, 0, 120); mode = 'room'; IN = q; homeA = []; IN.start(); hudFor('room'); snapCam(); }
const startRoom = () => roofed(HS), startMuse = () => roofed(MU), startFash = () => roofed(FA), startNest = () => roofed(DR);
const inHome = () => mode === 'home' || mode === 'room';

function stepHome(dt) {
  tuneStep(dt); if (hero.throwT > 0 && !TW.party.busy && !TW.game) hero.throwT = Math.max(0, hero.throwT - dt * 3.2); /* 던지거나 잡은 팔은 다시 내린다 */
  pal.step(dt); if (pal.P) pal.P.g.visible = !(sheet === 'closet' || sheet === 'pet') && (!pal.c || (pal.c.visible = true)); if (pal.c && (sheet === 'closet' || sheet === 'pet')) pal.c.visible = false;
  const near1 = homeA.reduce((b, a) => !b || dist(a, hero) < dist(b, hero) ? a : b, null), solo = sheet === 'closet' || sheet === 'pet'; V.step(dt, T, solo); X.step(dt, T, sheet !== null || TW.party.busy || TW.game || TW.fly.up); X.hide(solo); DY.step(dt, sheet === null, solo); for (const a of homeA) a.m.visible = !solo || a === muse;   // 옷장에서는 주인공만, 친구 꾸미기에서는 그 친구만
  B.step(dt, T, sheet !== null || TW.party.busy || TW.pals.busy || TW.asks.busy || TW.gig.busy || TW.cud.busy || TW.game); const mine = sheet === null && $('modal').hidden; TW.step(dt, T, mine); if (sheet === null) { if (!V.seat) { const fx = hero.x, fz = hero.z; if (!TW.drive(dt)) moveHero(dt, input.slow ? 2 : (6.5 + TW.far) * TW.fair.fast * TW.mate.fast * ST.fast * TW.fly.fast); if (TW.fly.up) TW.fly.air(fx, fz, TW.edge, dt); else if (!TW.busy() || TW.asks.roam) { solids([{ x: 0, z: -5.6, r: 1.9 }, { x: 1.4, z: -4.2, r: 1.5 }, { x: -1.4, z: -4.2, r: 1.5 }, ...(TW.ghost ? [] : V.solidList()), ...X.solid, ...DY.solid(), ...TW.solid()], TW.edge); TW.fix(); } } } else hero.sp *= .8;
  if (snowy && sheet === null && !V.seat && !TW.solo && !TW.fly.up) snowy(hero, dt);
  for (const a of homeA) { const d = dist(a, hero); if (d > 40 && a !== muse) { a.m.visible = false; a.tag.hidden = true; continue; } if (a === muse) { a.moving = false; a.tilt = 0; a.a = spinner.a + (spinner.t > 0 ? 0 : Math.sin(T * .7) * .35); if (spinner.on < 0 && (spinner.t -= dt) < 0) { spinner.a = Math.atan2(Math.sin(spinner.a), Math.cos(spinner.a)); spinner.a *= 1 - Math.min(1, dt * 4); } } else if (a.trk) a.moving = false; else if (sheet === null && (V.lead(a, dt) || TW.lead(a, dt))) { /* 짝꿍은 졸졸 따라온다 */ } else if (sheet === null && X.lead(a, dt)) { /* 비밀이 이끄는 중 */ } else if (d < 1.9) { a.moving = false; turn(a, Math.atan2(hero.x - a.x, hero.z - a.z), dt * 6); if (!a.said) { a.said = true; if (Math.random() < .4 && (T > tipAt)) { const w = X.whisper(); if (w) { tipAt = T + 25; a.say = 5; a.tag.textContent = w; a.tag.classList.add('talk'); } } jump(a); if (heartsOf(S.love?.[a.kind]) > 3) a.tw = .8; sfx.friend(2); burst(a.x, 1.6, a.z, 5, 'heart', ['#ff6f91', '#ffb3c6'], 2.4, .17); } } else { if (d > 4) a.said = false; if ((a.wait -= dt) < 0) { a.wait = rnd(2, 6); if (a.at) { a.tx = a.at[0] + rnd(-1, 1) * a.at[2]; a.tz = a.at[1] + rnd(-1, 1) * a.at[2]; } else { a.tx = rnd(-.55, .55) * HR; a.tz = rnd(-.06, .6) * HR; } } else goto(a, a.tx, a.tz, 2.2, dt); } if (a.say > 0 && (a.say -= dt) <= 0) { a.tag.textContent = S.names[a.kind] || ANIMALS[a.kind].name; a.tag.classList.remove('talk'); } putTag(a.tag, a.x, 1.95, a.z, (a === near1 && d < 2.6 && !TW.mate.heat || a.say > 0) && sheet === null && !((TW.mate.busy || TW.pals.busy || TW.asks.busy || TW.gig.busy || TW.cud.busy) && !(a.say > 0)) && !TW.fair.busy); if (a.say > 0 && !a.tag.hidden) TW.keepIn(a.tag, a.x, a.z); drawAnimal(a, dt); }
  TW.tidy(dt);
}

/* ---------- 카메라 ---------- */
const look = new THREE.Vector3(), eye = new THREE.Vector3(), wantL = new THREE.Vector3(), wantE = new THREE.Vector3(); let shiftX = 0, shiftY = 0, upK = 0, upT = 0, wantFov = 0; /* 마을과 집에서 바라는 시야각. 0이면 놀이가 정한 대로 둔다 */
let dressA = 0, dressK = '', peer = 1; /* 옷장에서 주인공을 보는 쪽: 앞을 가리는 물건이 없는 쪽. peer = 마우스 휠로 고른 거리 (1 = 그대로, 작을수록 가까이) */
function closetView(tall) { const k = tab === 'ride' && ST.on ? 1.62 + (ST.big - 1) * .9 : tab === 'trail' ? 1.3 : 1, y = tab === 'ride' && ST.on ? 1.5 + (ST.big - 1) * .3 : 1.05, d = tall ? Math.max(8.8, 4.05 * H / Math.max(80, H - $('sheet').offsetHeight - 24)) : 6.6, D = d * k * (tab === 'trail' ? .92 : 1) * peer, key = mode + hero.x.toFixed(1) + ',' + hero.z.toFixed(1); if (dressK !== key) { dressK = key; dressA = mode === 'home' ? TW.sight(hero.x, hero.z, 9) : 0; } wantL.set(hero.x, tab === 'trail' ? .8 : y, hero.z); wantE.set(hero.x + Math.sin(dressA) * D, tab === 'trail' ? 4.6 : y + .85 * k, hero.z + Math.cos(dressA) * D); }
function camWant() {
  const tall = W < H, wide = W >= H; wantFov = mode === 'home' || mode === 'room' ? 34 : 0;
  if (G?.dream) { const q = G.dream.p, t = Math.tan(17 * Math.PI / 180), top = $('pz').offsetHeight + 24, free = Math.max(120, H - top - (tall ? 120 : 12)), d = Math.max((q.w + .5) / (t * cam.aspect), (q.h * .86 + 1.3) / t * H / free), off = ((H - free) / 2 - (tall ? 120 : 20)) / H * 2 * t * d; wantL.set(DX, .3, .1 - off * 1.05); wantE.set(DX, .3 + d * .83, .1 - off * 1.05 + d * .56); return [0, 0]; }
  if (mode === 'adv' && A) { A.view(wantL, wantE, tall, cam.aspect); return [0, 0]; }
  if (mode === 'room') sheet === 'closet' ? closetView(tall) : IN.view(wantL, wantE, tall, cam.aspect);
  else if (mode === 'home') {
    if (sheet === 'pet' && muse) { wantL.set(muse.x, .98 * (muse.k || 1), muse.z); wantE.set(muse.x, 1.75 * (muse.k || 1), muse.z + (muse.k || 1) * (tall ? Math.max(7.6, 3.7 * H / Math.max(80, H - $('sheet').offsetHeight - 24)) : 6.2) * peer); }
    else if (sheet === 'closet') closetView(tall);
    else if (sheet === 'deco' && V.kind === 'house') { const d = (tall ? Math.max(20, 13.4 / cam.aspect * Math.max(1, H / Math.max(80, H - $('sheet').offsetHeight - 60) / 2.1)) : 21) * peer; wantL.set(0, 3.1, -4.6); { const a = .32 + V.spin; wantE.set(Math.sin(a) * d * .95, 3.1 + d * .3, -4.6 + Math.cos(a) * d * .95); } }
    else if (sheet === 'deco') { const z = V.zoom, { x: px, z: pz } = V.pan; wantL.set(px, 0, pz); wantE.set(px, (tall ? 30 : 24) * z * (z < 1 ? .8 : 1) * peer, pz + (tall ? 21 : 16) * z * peer); }
    else wantFov = TW.view(wantL, wantE, tall, cam.aspect, V.busy) || 34;
  } else { const d = (tall ? 1.32 : 1) * (G?.end ? 1.12 : 1), fx = G?.end ? 0 : hero.x, fz = G?.end ? 2.2 : hero.z; let up = G?.end ? 1 : 0; if (!up && G) for (const q of G.solid) { const z = q.z - fz, r = q.r + 2.2 - Math.abs(q.x - fx); if (z > .8 && z < 14 && r > 0) up = Math.max(up, clamp(r / 1.5, 0, 1) * clamp((14 - z) / 3, 0, 1)); } const n = clamp(T - upT, 0, .1) * 60; upT = T; upK += (up - upK) * (1 - (up > upK ? .955 : .985) ** n); const k = upK * upK * (3 - 2 * upK); wantL.set(fx, 1.7 - .7 * k, fz - 2.4 + 1.9 * k); wantE.set(fx, (9.2 + 8.3 * k) * d, fz + (16.4 - .9 * k) * d); }
  const open = SIDE.test(sheet); return [open && wide ? $('sheet').offsetWidth / 2 : 0, open && !wide ? $('sheet').offsetHeight / 2 : 0];
}
/* 따라가는 곳이 움직이는 동안에도 정확한 자리를 구한다. 장면마다 걸린 시간이 달라도 화면이 앞뒤로 흔들리지 않는다 */
const wasL = new THREE.Vector3(), wasE = new THREE.Vector3(); function chase(p, to, was, K, dt) { const e = Math.exp(-K * dt), q = 1 / (K * dt); for (const a of ['x', 'y', 'z']) { const lag = (to[a] - was[a]) * q; p[a] = to[a] - lag + (p[a] - was[a] + lag) * e; } }
function stepCam(k, K, dt) { wasL.copy(wantL); wasE.copy(wantE); const [x, y] = camWant(); if (wantFov && cam.fov !== wantFov) { const g = dt > 1e-4 ? 1 - Math.exp(-K * dt) : k; cam.fov = Math.abs(wantFov - cam.fov) < .03 ? wantFov : cam.fov + (wantFov - cam.fov) * g; cam.updateProjectionMatrix(); } if (dt > 1e-4) { chase(look, wantL, wasL, K, dt); chase(eye, wantE, wasE, K, dt); } else { look.lerp(wantL, k); eye.lerp(wantE, k); } shiftX += (x - shiftX) * k; shiftY += (y - shiftY) * k; cam.position.copy(eye); cam.lookAt(look); if (G?.dream) { scene.fog.near = 90; scene.fog.far = 150; } else if (AV?.fog) { [scene.fog.near, scene.fog.far] = AV.fog; } else { const f = mode === 'home' ? Math.max(0, eye.y - 14) : 0; const o = mode === 'home' ? 1 : 0; scene.fog.near = (40 + o * 12 + f * .8) * (o ? TW.air.near : 1); scene.fog.far = (78 + o * 24 + f) * (o ? TW.air.far : 1); } if (shiftX > .5 || shiftY > .5) cam.setViewOffset(W, H, shiftX, shiftY, W, H); else if (cam.view?.enabled) cam.clearViewOffset(); cam.updateMatrixWorld(); if (dome.visible) dome.position.copy(eye); const sy = mode === 'adv' ? AV?.low ?? look.y - 1 : 0; sunTo(look.x, sy, look.z); }
/* 그림자 지도의 한 칸 크기로만 옮긴다. 조금씩 옮기면 달리는 동안 그림자 가장자리가 자글거린다 */
const sA = new THREE.Vector3(), sB = new THREE.Vector3(), sC = new THREE.Vector3(), sT = new THREE.Vector3(), sP = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), pin = new THREE.Vector3(1e6, 0, 0); let pinK = '';
/* 넓은 곳에서는 그림자 지도를 조금 넉넉하게 잡고 몇 걸음에 한 번만 옮긴다. 그 사이에는 가만히 있는 것의 그림자를 다시 그리지 않아도 된다 */
function sunTo(x, y, z) {
  const c = sun.shadow.camera, wide = c.right - c.left > 46; if (wide) { const dx = x - pin.x, dy = y - pin.y, dz = z - pin.z, d = Math.hypot(dx, dy * 2, dz), key = sunAt.join(); if (d > 2.6 || key !== pinK) { const f = d < 6 && key === pinK ? 1 + 1.3 / d : 1; pin.set(pin.x + dx * f, y, pin.z + dz * f); pinK = key; } x = pin.x; y = pin.y; z = pin.z; } else pinK = '';
  const px = (c.right - c.left) / sun.shadow.mapSize.x, D = Math.hypot(...sunAt); sC.set(...sunAt).divideScalar(D); sA.crossVectors(UP, sC).normalize(); sB.crossVectors(sC, sA); sT.set(x, y, z); const u = sT.dot(sA), v = sT.dot(sB);
  sT.addScaledVector(sA, Math.round(u / px) * px - u).addScaledVector(sB, Math.round(v / px) * px - v); sP.copy(sT).addScaledVector(sC, D);
  /* 넓은 곳에서는 그림자 지도를 여러 장면에 나눠 새로 그린 다음에 해를 옮긴다 (look/cast.js). 그 밖에는 바로 옮긴다 */
  if (!SHADE.aim(wide ? sP : null, sT)) { sun.target.position.copy(sT); sun.position.copy(sP); }
}
function snapCam() { stepCam(1); stepCam(1); LOOK.lens.hop(); }

/* ---------- 조작 ---------- */
const input = { x: 0, y: 0, fire: false }, keys = {}; let stick = null;
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ShiftLeft: 'slow', ShiftRight: 'slow' };
for (const n of ['pointerdown', 'pointerup', 'click']) addEventListener(n, wakeSound, true);       /* 어디를 눌러도 노래가 시작된다. 아이폰은 손을 뗄 때 소리를 켤 수 있다 */
/* 컴퓨터: 마우스와 자판을 쓰는 기기에서는 단추에 글쇠 딱지를 붙이고 조작 안내를 보여 준다 (index.html의 .kb). 태블릿에 자판을 이어도 첫 글쇠에서 켜진다 */
let kbOn = false; const HTML = document.documentElement, keyed = () => { if (!kbOn) { kbOn = true; HTML.classList.add('kb'); } }; if (matchMedia?.('(hover:hover) and (pointer:fine)').matches) keyed();
const MENU = ['bGo', 'bCloset', 'bDeco', 'bDex', 'bMail'], RMENU = ['', 'rDress', 'rDeco', 'rCook'];
/* 자판으로는 마우스로 누를 수 있는 것만 누른다: 보이고, 다른 것에 가려져 있지 않은 단추 */
const live = b => { if (!b || b.hidden) return false; const r = b.getBoundingClientRect(); if (!r.width) return false; const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && (h === b || b.contains(h)); };
const reach = root => [...root.querySelectorAll('button,input,[tabindex]')].filter(q => !q.disabled && q.tabIndex >= 0 && q.getClientRects().length && getComputedStyle(q).visibility !== 'hidden');
/* 화살표로 단추 고르기: 창이나 시트가 열려 있을 때, 누른 쪽에서 가장 가까운 단추로 옮긴다 (옆으로 벗어난 만큼은 두 배로 멀게 친다) */
/* 단추가 화면에서 실제로 보이는 부분의 한가운데. 밀리는 목록에 잘려 하나도 안 보이면 잘라 낸 상자(cut)를 돌려준다.
   (목록을 밀면 머리글 밑으로 들어간 단추가 자리만으로는 바로 옆 탭보다 가까워 보여서, 보이는 부분으로 따져야 한다) */
function seenAt(q) {
  const r = q.getBoundingClientRect(); let l = r.left, t = r.top, R = r.right, b = r.bottom;
  for (let e = q.parentElement; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue; const c = e.getBoundingClientRect(); l = Math.max(l, c.left); t = Math.max(t, c.top); R = Math.min(R, c.right); b = Math.min(b, c.bottom); if (R - l < 8 || b - t < 8) return { cut: e, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  return { x: (l + R) / 2, y: (t + b) / 2 };
}
function hop(dx, dy) {
  const M = !$('modal').hidden, root = M ? $('modal') : $('sheet'), L = reach(root), a = document.activeElement; if (!L.length) return;
  if (!L.includes(a)) return (L.find(q => q.matches('#sBody button.on')) || L.find(q => q.matches('#sBody button')) || L[0]).focus();
  const A0 = a.getBoundingClientRect(), ax = A0.left + A0.width / 2, ay = A0.top + A0.height / 2; let best = null, bs = 1e9;
  for (const q of L) { if (q === a) continue; const at = seenAt(q); if (at.cut && !at.cut.contains(a)) continue; const x = at.x - ax, y = at.y - ay, p = x * dx + y * dy, o = Math.abs(x * dy) + Math.abs(y * dx); if (p < 6 || o > p * 2.5 + 40) continue; const v = p + o * 2; if (v < bs) { bs = v; best = q; } }
  best?.focus();
}
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return; wakeSound(); const M = !$('modal').hidden, arrow = /^Arrow/.test(e.code); if (KEYS[e.code] || e.code === 'Space' || e.code === 'Tab') keyed();
  /* 창이 열려 있으면 탭 글쇠는 창 안에서만 돈다 */
  if (e.code === 'Tab' && M) { const L = reach($('modal')), i = L.indexOf(document.activeElement); e.preventDefault(); if (L.length) L[i < 0 ? e.shiftKey ? L.length - 1 : 0 : (i + (e.shiftKey ? L.length - 1 : 1)) % L.length].focus(); return; }
  if (arrow && (M || sheet !== null) && !(mode === 'adv' && !M && A?.key)) { e.preventDefault(); hop(e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0, e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0); return; }
  /* 탭으로 고른 단추가 있으면 스페이스와 엔터는 그 단추의 것이다. 걷기 시작하면 고른 것을 푼다 */
  let on = document.activeElement?.tagName === 'BUTTON' && document.activeElement.getClientRects().length ? document.activeElement : null; if (on && KEYS[e.code] && sheet === null && !M) { on.blur(); on = null; }
  if (mode === 'adv' && A?.key && !paused && !e.repeat) A.key(e.code); if (KEYS[e.code]) { keys[KEYS[e.code]] = 1; if (sheet === null) e.preventDefault(); } if (e.code === 'Space' && !inHome() && !paused) { keys.fire = 1; e.preventDefault(); } /* 놀이 중의 스페이스는 언제나 놀이의 것이다 (뛰기·던지기): 탭으로 고른 단추는 엔터로 누른다. 뛰려고 누른 스페이스가 단추나 결과 창을 눌러 버리지 않게 */
  const act = (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') && !e.repeat && !(on && e.code !== 'KeyE'), free = mode === 'home' && sheet === null && !M;
  if (act && free && (TW.busy() || !$('act').hidden)) { e.preventDefault(); TW.busy() ? TW.press() : $('act').click(); } else if (act && !$('bIn').hidden && !document.body.classList.contains('title') && canIn()) { e.preventDefault(); $('bIn').click(); }
  if (e.code === 'KeyF' && !e.repeat && !$('bFly').hidden) $('bFly').click();
  if (e.code === 'KeyM' && !e.repeat && free && !TW.busy() && live($('mini'))) $('mini').click();
  if (/^Digit[1-5]$/.test(e.code) && !e.repeat && sheet === null && !M && (mode === 'room' || free && !TW.busy())) { const b = $((mode === 'room' ? RMENU : MENU)[e.code[5] - 1] || '-'); if (live(b)) b.click(); }
  if (/^(Equal|NumpadAdd|Minus|NumpadSubtract)$/.test(e.code)) zoomBy(/Equal|Add/.test(e.code) ? .87 : 1.15);
  if (e.code === 'Escape') back();
});
addEventListener('keyup', e => { if (KEYS[e.code]) keys[KEYS[e.code]] = 0; if (e.code === 'Space') keys.fire = 0; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; if (mdown && mlast) ptUp(mlast, false); dropStick(); btnFire = false; bt.classList.remove('down'); tug = null; });
let btnFire = false, btnTap = false; const bt = $('throw');       // btnTap = 아주 짧게 톡 눌러도 한 번은 꼭 알아챈다
bt.addEventListener('pointerdown', e => { e.preventDefault(); wakeSound(); try { bt.setPointerCapture(e.pointerId); } catch { /* 자판으로 누른 것 */ } btnFire = btnTap = true; bt.classList.add('down'); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) bt.addEventListener(n, () => { btnFire = false; bt.classList.remove('down'); }); bt.addEventListener('contextmenu', e => e.preventDefault());
/* ---------- 마우스 ---------- */
/* 가까이·멀리: 마우스 휠과 + − 글쇠. 마을에서는 카메라가, 옷장과 꾸미기에서는 보는 거리가 바뀐다 */
function zoomBy(k) { if (!$('modal').hidden || paused) return; if (sheet === 'closet' || sheet === 'pet' || sheet === 'deco') peer = clamp(peer * k, .5, 1.6); else if (mode === 'home' && sheet === null && !TW.busy()) TW.zoomBy(k); }
addEventListener('wheel', e => {
  const line = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1;
  /* 게임 화면 위: 휠은 가까이·멀리. 노트북 판에서 두 손가락을 벌리면 Ctrl과 함께 오는데, 그것도 같게 받는다 (쪽이 통째로 커지지 않게) */
  if (e.target === cv) { e.preventDefault(); const d = clamp(e.deltaY * line, -300, 300); if (d) zoomBy(Math.exp(d * (e.ctrlKey ? .01 : .0016))); return; }
  if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
  /* 옆으로 긴 줄(탭, 색 고르기 …)은 스크롤 막대를 감춰 두어서 마우스 휠로는 넘길 수 없었다: 위아래로 넘길 것이 없는 자리에서는 휠이 옆으로 넘긴다 */
  for (let q = e.target; q && q !== document.body; q = q.parentElement) { const c = getComputedStyle(q); if (/auto|scroll/.test(c.overflowY) && q.scrollHeight > q.clientHeight + 1) return; if (/auto|scroll/.test(c.overflowX) && q.scrollWidth > q.clientWidth + 1) { q.scrollLeft += e.deltaY * line; e.preventDefault(); return; } }
}, { passive: false });
/* 마우스로도 손가락처럼 목록을 잡아 끌어서 넘긴다. 끌었으면 놓을 때 그 밑의 단추가 눌리지 않게 한다. 제 손으로 끌기를 받는 것(touch-action: none)은 건드리지 않는다 */
let tug = null;
addEventListener('pointerdown', e => {
  tug = null; if (e.pointerType !== 'mouse' || e.button || e.target === cv || e.target.closest?.('input')) return; let qx = null, qy = null;
  for (let q = e.target; q && q !== document.body; q = q.parentElement) { const c = getComputedStyle(q); if (c.touchAction === 'none') return; if (!qx && /auto|scroll/.test(c.overflowX) && q.scrollWidth > q.clientWidth + 1) qx = q; if (!qy && /auto|scroll/.test(c.overflowY) && q.scrollHeight > q.clientHeight + 1) qy = q; }
  if (qx || qy) tug = { qx, qy, px: e.clientX, py: e.clientY, l: qx?.scrollLeft, t: qy?.scrollTop, on: false };
}, true);
addEventListener('pointermove', e => { if (!tug || e.pointerType !== 'mouse') return; if (!e.buttons) { tug = null; return; } const x = e.clientX - tug.px, y = e.clientY - tug.py; if (!tug.on) { /* 넘길 수 있는 쪽으로 7px 넘게, 가로지르는 쪽보다 많이 끌어야 넘기기로 친다. 가로지르는 쪽으로 12px 넘게 갔으면 넘기기가 아니다 (쟁반에서 물건을 끌어 꺼내는 몸짓) */ const along = Math.hypot(tug.qx ? x : 0, tug.qy ? y : 0), across = Math.hypot(tug.qx ? 0 : x, tug.qy ? 0 : y); if (across > along) { if (across > 12) tug = null; return; } if (along < 7) return; tug.on = true; } /* 넘기는 동안의 움직임은 다른 곳에 전하지 않는다: 손가락으로 넘길 때처럼, 넘기다가 꺾어도 쟁반의 물건이 끌려 나오지 않는다 */ e.stopPropagation(); if (tug.qx) tug.qx.scrollLeft = tug.l - x; if (tug.qy) tug.qy.scrollTop = tug.t - y; }, true);
addEventListener('pointerup', () => { if (tug) setTimeout(() => { tug = null; }); }, true);
addEventListener('click', e => { if (tug?.on) { e.stopPropagation(); e.preventDefault(); } tug = null; /* 마우스로 누른 단추에 자판이 붙어 있지 않게: 그대로 두면 다음 스페이스가 그 단추를 또 누른다 */ const b = document.activeElement; if (e.detail && b?.tagName === 'BUTTON') b.blur(); }, true);
/* 자판으로 누른 단추(Enter, Space)에는 click만 온다. 손가락이 닿는 순간에 일하는 단추(아이스크림 맛, 체조 동작, 박수 …)도 자판으로 눌리게 click 앞에 누름과 뗌을 만들어 준다: 손가락으로 톡 눌렀을 때와 같은 차례가 된다 */
addEventListener('click', e => { const b = e.detail || !e.isTrusted ? null : e.target.closest?.('button'); if (!b || b.disabled) return; const r = b.getBoundingClientRect(), o = { bubbles: true, cancelable: true, pointerId: 4242, pointerType: 'key', isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0 }; b.dispatchEvent(new PointerEvent('pointerdown', { ...o, buttons: 1 })); b.dispatchEvent(new PointerEvent('pointerup', o)); }, true);
addEventListener('dragstart', e => e.preventDefault());       /* 그림을 마우스로 끌면 브라우저가 그림을 집어 든다 */
addEventListener('contextmenu', e => { if (!e.target.closest?.('input,textarea,a[href]')) e.preventDefault(); });
/* 오른쪽 단추 = 노란 단추 (반짝이, 점프 …). 왼쪽 단추로 끌어 움직이면서 함께 누를 수 있다 */
let mdown = false, mlast = null; addEventListener('mousedown', e => { if (e.button === 2 && e.target === cv && !inHome() && !paused && !$('hud').hidden) { btnFire = btnTap = true; bt.classList.add('down'); } }); addEventListener('mouseup', e => { if (e.button === 2 && btnFire) { btnFire = false; bt.classList.remove('down'); } });
const cv = $('c'), ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function groundAt(e) { ray.setFromCamera({ x: e.clientX / W * 2 - 1, y: 1 - e.clientY / H * 2 }, cam); return ray.ray.intersectPlane(floor, new THREE.Vector3()); }
function ptDown(e) {
  /* 마우스는 왼쪽 단추만 손가락으로 친다 */ if (e.pointerType === 'mouse') { if (e.button) return; if (mdown) ptUp(e, false); mdown = true; mlast = e; }
  wakeSound(); if (sheet === 'room' || sheet === 'cook') { sheet === 'room' ? IN.dDown(e) : IN.stirDown(e); cv.setPointerCapture(e.pointerId); return; } if (sheet === 'deco') { V.down(e); cv.setPointerCapture(e.pointerId); return; }
  if (sheet === 'closet' || sheet === 'pet') { spinner.on = e.pointerId; spinner.px = e.clientX; cv.setPointerCapture(e.pointerId); return; }
  if (mode === 'adv' && A?.down) { if (!paused) { A.down(e.clientX, e.clientY, e.pointerId); cv.setPointerCapture(e.pointerId); } return; }
  if (mode === 'room' && sheet === null && !stick && !IN.grab && $('modal').hidden && IN.down1(e)) { cv.setPointerCapture(e.pointerId); return; }
  ate = false; if (mode === 'home' && sheet === null && $('modal').hidden && TW.busy()) { ate = true; TW.press(e); if (TW.rubs) { cv.setPointerCapture(e.pointerId); return; } } if (sheet !== null || paused || stick) return; stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; cv.setPointerCapture(e.pointerId); const s = $('stick'); s.hidden = !!G?.dream || inHome(); stick.t0 = performance.now(); stick.mx = 0; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstChild.style.transform = '';
}
cv.addEventListener('pointerdown', ptDown);
cv.addEventListener('pointermove', e => {
  /* 마우스의 다른 단추를 누른 채로 왼쪽 단추를 누르거나 떼면, 브라우저는 누름·뗌이 아니라 움직임으로 알려 준다 */ if (e.pointerType === 'mouse' && e.button === 0) { if (e.buttons & 1) ptDown(e); else ptUp(e); return; }
  if (mode === 'home' && sheet === null && TW.rubs) { if (e.buttons || e.pointerType !== 'mouse') TW.rub(e); return; } if (sheet === 'deco') { V.move(e); return; } if (mode === 'room') { if (sheet === 'room') return IN.dMove(e); if (sheet === 'cook') return IN.stirMove(e); if (IN.grab?.id === e.pointerId) return IN.move1(e); }
  if (spinner.on === e.pointerId) { spinner.a += (e.clientX - spinner.px) * .013; spinner.px = e.clientX; spinner.t = 4; return; }
  /* 손가락은 닿아 있을 때만 움직임이 오지만, 마우스는 단추를 안 눌러도 온다. 누르고 있을 때만 끌기로 친다 */ if (mode === 'adv' && A?.down) { if (!paused && (e.pointerType !== 'mouse' || mdown)) A.drag?.(e.clientX, e.clientY, e.pointerId); return; }
  if (!stick || e.pointerId !== stick.id) return; let x = (e.clientX - stick.x) / 50, y = (e.clientY - stick.y) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.mx = Math.max(stick.mx, Math.hypot(e.clientX - stick.x, e.clientY - stick.y)); if ((G?.dream || inHome()) && stick.mx < 12) return; $('stick').hidden = false; stick.dx = x; stick.dy = y; $('stick').firstChild.style.transform = `translate(${x * 33}px,${y * 33}px)`;
});
function dropStick() { stick = null; $('stick').hidden = true; }
function ptUp(e, up = true) { if (e.pointerType === 'mouse') { if (!mdown) return; mdown = false; } if (mode === 'home') TW.lift(e); if (sheet === 'deco') V.up(); if (mode === 'room') { IN.dUp(); IN.stirUp(); IN.up1(e, up && sheet === null); } if (spinner.on === e.pointerId) spinner.on = -1; if (mode === 'adv' && A?.down) A.up?.(e.pointerId); if (stick?.id === e.pointerId) { if (G?.dream && up && stick.mx < 12) dreamTap(e.clientX, e.clientY); else if (mode === 'adv' && up && stick.mx < 12 && !paused) A?.tap?.(e.clientX, e.clientY); else if (inHome() && up && stick.mx < 12 && $('modal').hidden && sheet === null) mode === 'room' ? IN.tap(e) : homeTap(e); dropStick(); } }
cv.addEventListener('pointerup', e => ptUp(e)); cv.addEventListener('pointercancel', e => ptUp(e, false));
let ate = false;      // 놀이에서 내린 손가락은, 뗄 때 다시 누른 것으로 치지 않는다
const homeTap = e => { if (TW.busy() || ate) return; if (TW.play.dab(e)) return; if (TW.fly.up) { if (!TW.tap(e)) TW.walkTo(e); return; } if (DY.near(e)) return DY.card(); if (pal.near(e)) return pal.poke(); if (TW.far < .5 && X.aim(e)) { if (X.aim(e).door && canIn()) doorTap(); return X.tap(e); } if (TW.tap(e)) return; if (X.aim(e)?.door && canIn()) doorTap(); if (X.aim(e) || TW.far < .5) X.tap(e); if (!X.aim(e)) TW.walkTo(e); };
/* 방향 글쇠 안내: 막대로 움직이는 놀이를 컴퓨터에서 할 때, 왼쪽 아래에 글쇠 그림을 보여 준다. 움직이기 시작하면 사라지고, 세 번 보고 나면 더는 나오지 않는다 */
let keyFor = null, keyT = 0, keyN = 3; const keyBox = $('keys');
function keyTip(dt) {
  const who = mode === 'stage' ? G : mode === 'adv' && A && !A.down ? A : null, on = !!who && kbOn && keyN > 0 && !paused && !AV?.over && !G?.end && $('modal').hidden; if (who !== keyFor) { keyFor = who; keyT = 0; }
  if (on && !keyT && (keys.l || keys.r || keys.u || keys.d || stick)) keyT = .01; if (keyT && keyT < 9) { keyT += dt; if (keyT > 1.2) { keyT = 9; keyN--; } }
  const show = on && keyT < 1.2; if (keyBox.hidden === show) keyBox.hidden = !show;
}
function readInput() { /* 마을이나 집에서 창이 떠 있는 동안에는 자판으로도 걷지 않는다 (창 뒤에서 주인공이 걸어가 버리지 않게) */ const still = inHome() && !$('modal').hidden; input.x = still ? 0 : (keys.r || 0) - (keys.l || 0) + (stick?.dx || 0); input.y = still ? 0 : (keys.d || 0) - (keys.u || 0) + (stick?.dy || 0); input.fire = !!(keys.fire || btnFire || btnTap); btnTap = false; input.slow = !!keys.slow; }

/* ---------- 작은 그림 (도감·가게) ---------- */
const INK2 = '#4a3238', thumbs = {}; let TR;
// 물건 그림이 칸에 꽉 차게: 카메라에 비친 테두리를 재어 가운데로 옮기고 키운다
function fill(g, cam, f = .88) {
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const v = fill.v ??= new THREE.Vector3(), M = fill.m ??= new THREE.Matrix4(), N = fill.n ??= new THREE.Matrix4(), VP = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  const see = () => { v.applyMatrix4(M); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); };
  g.traverseVisible(o => { const p = o.geometry?.attributes.position; if (!p) return; const n = o.isInstancedMesh ? Math.min(o.count, 200) : 1, B = o.isSkinnedMesh ? o.boundingBox : null, st = Math.max(1, Math.floor(p.count / (n > 1 ? 12 : 900)));
    for (let i = 0; i < n; i++) { M.multiplyMatrices(VP, o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(i, N); M.multiply(N); } if (B) for (let k = 0; k < 8; k++) { v.set(k & 1 ? B.max.x : B.min.x, k & 2 ? B.max.y : B.min.y, k & 4 ? B.max.z : B.min.z); see(); } else for (let k = 0; k < p.count; k += st) { v.fromBufferAttribute(p, k); see(); } } });
  const w = Math.max(x1 - x0, y1 - y0) / 2; if (!(w > .05 && w < 4)) return; const s = Math.min(f / w, 2), e = cam.projectionMatrix.elements; e[0] *= s; e[5] *= s; e[8] = s * (e[8] + (x0 + x1) / 2); e[9] = s * (e[9] + (y0 + y1) / 2); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
}
/* 작은 그림을 찍는 자리. 막 뒤에서 미리 차려 둔다: 달리다가 처음 찍으면 그때 멈칫한다 */
function booth() { if (TR) return; const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), s = new THREE.Scene(); r.setSize(200, 200, false); s.add(new THREE.HemisphereLight('#fff', '#f0c8d0', 2.4)); const d = new THREE.DirectionalLight('#fff1d6', 2.2); d.position.set(3, 6, 5); s.add(d); TR = { r, s, c: new THREE.PerspectiveCamera(24, 1, .1, 60) }; const m = new THREE.Mesh(new Clay().add('ball', '#ffffff', [0, 0, 0], .1).build(), MAT.soft); TR.c.position.z = 3; s.add(m); r.render(s, TR.c); s.remove(m); m.geometry.dispose(); }
function thumb(type, k, crown, look) { inStudio(1); try { return snapshot(type, k, crown, look); } finally { inStudio(0); } }
function snapshot(type, k, crown, look) {
  const pl = type === 'a' ? look || petLook(k, crown) : 0, id = type + k + (crown ? '*' : '') + (pl ? JSON.stringify(pl) : ''); if (thumbs[id]) return thumbs[id];
  const who = type === 'a' ? k : type === 'pb' ? k.split('~')[2] : type === 'i' && k.startsWith('photo:') ? k.slice(6) : type === 's' ? STAGES[k].animals[0] : 0, came = k => loaded([k]) && tex(k).userData.ok;
  if (who && !came(who)) { if (thumb.wait) thumb.wait.add(who); else { const L = thumb.wait = new Set([who]); setTimeout(async () => { await Promise.all([...L].map(async k => { await need([k]); await tex(k).userData.wait; })); thumb.wait = 0; if (sheet && [...L].some(came)) draw(); }); } return 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; }   // 그림이 아직 오는 중
  booth();
  const g = new THREE.Group(); let S1 = null;
  if (type === 'o') g.add(look()); else if (type === 'a') { const m = dressPet(posed(animalMesh(k), k), k, pl); m.rotation.y = .4; g.add(m); } else if (type === 'd') { const m = decoMesh(k, META[k]?.cols?.[defCol(k)] || ''); m.rotation.y = -.45; g.add(m); } else if (type === 'w') { const [s, id, i] = k.split(':'), m = s === 'back' ? backThumb(id, +i || 0) : wearMesh(s, id); if (s !== 'back') m.rotation.y = s === 'face' ? -.35 : -.3; g.add(m); if (/blush|stars|snow|whisk|nose/.test(id) && s === 'face') { const f = new THREE.Mesh(G3('cheek', () => new Clay().add('ball', '#ffdcc4', [0, 1.08, 0], [.31, .29, .285]).add('ball', INK2, [.142, 1.12, .235], [.03, .042, .02]).add('ball', INK2, [-.142, 1.12, .235], [.03, .042, .02]).build()), MAT.soft); f.rotation.y = -.35; g.add(f); } } else if (type === 'b') { const m = bugMesh(k), w = m.userData.w; if (w) { w[0].rotation.z = .3; w[1].rotation.z = -.3; } m.rotation.set(.5, -.5, 0, 'XYZ'); g.add(m); } else if (type === 'ki') g.add(new THREE.Mesh(myKite(k), MAT.soft)); else if (type === 'rk') { const m = new THREE.Mesh(rakeGeo(k), MAT.soft); m.rotation.set(.62, -.3, 0); g.add(m); } else if (type === 'y') g.add(sample(k)); else if (type === 'x') g.add(secIcon(k)); else if (type === 'pb') { const [id, i, who] = k.split('~'), m = dressPet(posed(animalMesh(who), who), who, { b: id, bc: +i || 0 }); m.rotation.y = .6; g.add(m); } else if (type === 'p') { const [id, i] = k.split(':'), m = petItem(id, +i || 0); m.rotation.set(.12, -.4, 0); g.add(m); } else if (type === 'mk') { const m = new THREE.Mesh(mark(k), MAT.soft); m.rotation.y = -.3; g.add(m); } else if (type === 'fi') { const m = new THREE.Mesh(pondGeo(k), MAT.soft); m.rotation.set(.08, JUNK[k] ? -.45 : 1.02, 0); g.add(m); } else if (type === 'ck') { const m = new THREE.Mesh(cakeGeo(k), MAT.soft); m.userData.geo = 1; g.add(m); } else if (type === 'cu') { const m = new THREE.Mesh(cupGeo(k), MAT.soft); m.rotation.y = -.25; g.add(m); } else if (type === 'tp') { const m = new THREE.Mesh(topGeo(k), MAT.soft); m.rotation.set(/star|heart|flower|bear/.test(k) ? 1.05 : .3, 0, 0); g.add(m); } else if (type === 'ge') { const m = new THREE.Mesh(gemGeo(k), MAT.soft); m.rotation.set(.06, -.35, 0); g.add(m); } else if (type === 'sl') { const m = new THREE.Mesh(shellGeo(k), MAT.soft); m.rotation.set(.06, -.35, 0); g.add(m); } else if (type === 'cr') { const m = new THREE.Mesh(vegGeo(k), MAT.soft); m.rotation.y = -.35; g.add(m); } else if (type === 'f') { const m = foodMesh(k); m.rotation.y = -.35; g.add(m); } else if (type === 'z') { const [, n, w] = k.split(':'), P = pipMesh(+n, w); P.g.children[1].visible = false; P.g.rotation.y = .25; g.add(P.g); }
  else if (type === 'i') { const m = indoorMesh(k); m.rotation.set(INDOOR[k]?.rug ? .5 : 0, INDOOR[k.split(':')[0]].wall ? -.2 : -.42, 0); g.add(m); if (who) { const a = posed(animalMesh(who), who); a.scale.setScalar(.4); a.position.set(-.02, -.34, .1); m.add(a); } }
  else { S1 = type === 'se' ? { ...HOME0, ...THEME[k] } : STAGES[k]; const add = (geo, x, z, s, a = 0) => { const m = new THREE.Mesh(geo, leafMat(geo, MAT.soft)); m.position.set(x, 0, z); m.scale.setScalar(s); m.rotation.y = a; g.add(m); }; add(new Clay().add('disc', S1.ground, [0, -.12, 0], [3.1, .25, 3.1]).build(), 0, 0, 1); add(G3('t' + S1.trees[0], () => TREES[S1.trees[0]]().build()), -1.2, -1, .8); add(G3('t' + S1.trees[1], () => TREES[S1.trees[1]]().build()), 1.5, -1.3, .68); if (type === 'se') { add(G3('t' + S1.trees[k === 'au' ? 2 : 0], () => TREES[S1.trees[k === 'au' ? 2 : 0]]().build()), .15, .5, .74); const p = { sp: 'mushroom', su: 'mushroom', au: 'pumpkin', wi: 'snowman' }[k]; add(G3('p' + p, () => PROPS[p]().build()), 1.75, .75, .85); for (let i = 0; i < 7; i++) add(G3('fl' + i % 3, () => flowerGeo(['#ff8fb0', '#ffffff', '#ffd24a'][i % 3])), Math.cos(i * 2.4) * 2.3, .6 + Math.sin(i * 2.4) * 1.5, k === 'wi' ? .001 : 1.5); } else { add(G3('p' + S1.props[1], () => PROPS[S1.props[1]]().build()), 1.7, .7, .75); const a = posed(animalMesh(S1.animals[0]), S1.animals[0]); a.position.set(-.1, 0, 1); a.scale.setScalar(1.25); a.rotation.y = .2; g.add(a); } }
  TR.s.add(g); g.updateMatrixWorld(true); g.traverse(o => { const q = o.userData.coat; if (q) { o.computeBoundingBox(); q.all.forEach(x => x.boundingBox = o.boundingBox); } }); const b = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere()), f = (type === 's' || type === 'se' ? .72 : type === 'b' ? .76 : type === 'ck' ? .78 : .92) * b.radius / Math.sin(12 * Math.PI / 180); TR.c.position.set(b.center.x, b.center.y + f * .3, b.center.z + f * .95); TR.c.lookAt(b.center); TR.s.background = S1 ? new THREE.Color(S1.sky) : null; snap(g, TR.c); if (!S1 && type !== 'ck') fill(g, TR.c); const sn = life.uSnow.value; life.uSnow.value = type === 'se' && S1.snow || 0; const noon = LOOK.noon(); TR.r.render(TR.s, TR.c); noon(); TR.c.updateProjectionMatrix(); life.uSnow.value = sn; TR.s.remove(g); g.traverse(o => { freeBones(o); if (o.userData.worn) o.material.dispose(); if (o.userData.geo) o.geometry.dispose(); });
  return thumbs[id] = TR.r.domElement.toDataURL('image/png');
}

/* ---------- 창 ---------- */
const SIDE = /^(closet|deco|pet|room|cook)$/;
var sheet = null, muse = null, petTab = 'h', tipAt = 12, tab = 'outfit', tryOn = {}, mapTab = ''; const body = $('sBody'), spinner = { a: 0, t: 0, on: -1, px: 0 };
const wearing = () => ({ ...S.look, ...tryOn });
function openSheet(k) { $('place').classList.remove('on'); $('msg').classList.add('off'); if (SIDE.test(k)) $('tune').classList.remove('on'); sheet = k; tryOn = {}; spinner.a = spinner.t = 0; peer = 1; mapTab ||= 'adv'; const e = $('sheet'); e.className = 'sheet ' + (SIDE.test(k) ? 'side' : 'full'); e.hidden = false; $('home').hidden = true; $('bar').hidden = !SIDE.test(k); $('bPet').hidden = true; $('sTitle').textContent = tr({ closet: '옷장', deco: '마을 꾸미기', dex: '동물 도감', map: '어디로 갈까요?', mail: '친구들의 편지', pet: '친구 꾸미기', room: '방 꾸미기', cook: '보글보글 요리', shop: '반짝 가게' }[k]); body.className = k === 'map' || k === 'shop' ? 'cards' : k === 'mail' ? 'mail' : 'list'; $('sStar').textContent = S.stars; $('bShow').hidden = k !== 'closet'; if (k === 'map') STAGES.forEach((_, i) => { if (i < S.open) new Image().src = `assets/go_${i}.jpg`; }); hero.a = k === 'closet' ? 0 : hero.a; if (k === 'closet') { hint('안 산 것도 마음껏 입어 봐요. 옆으로 밀면 빙글 돌아요!', 4); } document.body.classList.toggle('side', SIDE.test(k)); document.body.classList.toggle('deco', k === 'deco' || k === 'room'); if (k === 'deco') V.open(); else V.hide(); if (mode === 'room') { IN.opened(k); IN.hide(k); } sfx.pop(); draw(); body.scrollTop = 0; if (k === 'deco') hint(S.deco.length ? '물건을 끌면 옮겨지고, 땅을 끌면 둘러볼 수 있어요.' : '마음에 드는 물건을 골라 보세요.', 4); }
function closeSheet() { const was = sheet; document.body.classList.remove('side', 'deco'); if (sheet === 'deco') { V.close(); TW.stale = 1; } if (SIDE.test(sheet)) $('msg').classList.add('off'); if (sheet === 'pet') { dressPet(muse.m, muse.kind, petLook(muse.kind, muse.crown)); if (muse.guest) { muse.kid?.done(); world.remove(muse.m); freeBones(muse.m); muse.m.traverse(o => { if (o.userData.worn) o.material.dispose(); }); homeA.splice(homeA.indexOf(muse), 1); muse.tag?.remove(); } else { [muse.x, muse.z, muse.a] = muse.was; muse.tx = muse.x; muse.tz = muse.z; } muse = null; } const undress = sheet === 'closet' && Object.keys(tryOn).length; sheet = null; tryOn = {}; if (undress) dress(); $('sFoot').hidden = true; $('sheet').hidden = true; $('bar').hidden = false; if (mode === 'home') $('home').hidden = false; if (mode === 'room') { IN.closed(was); IN.hide(); } save(); }
$('sX').onclick = () => { sfx.pop(); closeSheet(); };
const price = (n, was) => `<small>${was > n ? `<s>${was}</s>` : ''}${icon('star', 'star')}${n}</small>`;
function draw() {
  const top = body.scrollTop; $('sTabs').hidden = !/closet|map|deco|dex|pet|room|cook/.test(sheet); if (sheet === null) return; foot();
  if (sheet === 'closet') {
    $('sTabs').innerHTML = Object.entries(TABS).map(([k, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('');
    const sw = (key, list, name) => `<div class="sw">${name}${list.map((c, i) => `<button data-c="${key}:${i}" aria-label="${name} ${i + 1}" class="${(S.look[key] || 0) === i ? 'on' : ''}" style="background:${c}"></button>`).join('')}</div>`;
    body.innerHTML = (tab === 'outfit' ? sw('outfitColor', CLOTH_COLORS, tr('색')) : tab === 'hair' ? sw('hairColor', HAIR_COLORS, tr('색')) + sw('skin', SKINS, tr('피부')) : colsOf(tab, wearing()[tab])?.length > 1 ? sw(tab + 'C', colsOf(tab, wearing()[tab]).map(chip), tr('색')) : '') + LOOKS[tab].filter(q => !q[4] || S.pack[q[4]] || SHOPPING()).map(([id, n, p, lv, pk]) => `<button class="item ${pk && !S.pack[pk] ? 'pk' : ''} ${lv > S.rank && !owned(tab, id) ? 'far' : ''} ${wearing()[tab] === id ? 'on' : ''} ${tryOn[tab] === id ? 'try' : ''}" data-i="${id}">${tab === 'back' && FLIES(id) ? `<em class="sk">${tr('날기')}</em>` : ''}${pic(tab, id)}<span>${n}</span>${owned(tab, id) ? `<small>${wearing()[tab] === id ? DOING[tab] || tr('하는 중') : tr('내 것')}</small>` : tryOn[tab] === id ? `<small>${tr(EXTRA[tab] ? '해 보는 중' : '입어 보는 중')}</small>` : pk ? `<small class="rib">${icon('gift')}${tr('꾸러미')}</small>` : lv > S.rank ? `<small>${tt`등급 ${lv}에 열려요`}</small>` : price(cost(tab, id), p)}</button>`).join(''); V.lazy(body);
  } else if (sheet === 'pet') petPage();
  else if (sheet === 'deco') { V.tabs(); body.innerHTML = V.html(); V.lazy(body); }
  else if (sheet === 'room') { IN.tabs(); body.innerHTML = IN.html(); V.lazy(body); } else if (sheet === 'cook') { body.innerHTML = HS.cookHtml(); V.lazy(body); }
  else if (sheet === 'shop') { body.innerHTML = SP.page(); V.lazy(body); }
  else if (sheet === 'dex' && dexTab === 'bug') bugPage();
  else if (sheet === 'dex' && dexTab === 'fish') fishPage(); else if (sheet === 'dex' && dexTab === 'gem') gemPage(); else if (sheet === 'dex' && dexTab === 'shell') shellPage();
  else if (sheet === 'dex' && dexTab === 'song') { dexTabs(); [$('sTitle').textContent, body.innerHTML] = SH.page(); V.lazy(body); if ($('modal').hidden) SH.gifts(); }
  else if (sheet === 'dex' && dexTab === 'sec') { dexTabs(); [$('sTitle').textContent, body.innerHTML] = X.page(); V.lazy(body); }
  else if (sheet === 'dex' && dexTab === 'pho') { dexTabs(); body.innerHTML = PH.page()[1]; $('sTitle').textContent = tr('사진첩'); body.insertAdjacentHTML('afterbegin', GP.page()); V.lazy(body); PH.prize(eul); }
  else if (sheet === 'dex') { dexTabs(); const all = Object.keys(ANIMALS), n = all.filter(k => S.dex[k]).length + all.filter(k => S.crown[k]).length; $('sTitle').textContent = tt`동물 도감 ${n}/${all.length * 2}`; body.innerHTML = [0, 1].map(c => all.map(k => { const on = c ? S.crown[k] : S.dex[k]; return `<button class="item ${on ? '' : 'lock'}" data-x="${k}:${c}"><img alt="" data-th="${k}|a${c ? '*' : ''}"><span></span></button>`; }).join('')).join(''); body.querySelectorAll('[data-x]').forEach(b => { const [k, c] = b.dataset.x.split(':'); b.lastChild.textContent = (+c ? S.crown[k] : S.dex[k]) ? (+c ? tt`왕관 ${ANIMALS[k].name}` : S.names[k] || ANIMALS[k].name) : '?'; if (!+c && S.dex[k]) b.insertAdjacentHTML('beforeend', heartRow(icon, S.love?.[k])); }); V.lazy(body); }
  else if (sheet === 'mail') { fillMail(); body.innerHTML = S.mail.map((m, i) => `<article><img alt="" src="${thumb('a', m.who)}"><p>${mailText(m)}</p><div class="bar"><i style="width:${m.have / m.n * 100}%"></i><span>${m.have}/${m.n}</span></div>${m.have >= m.n ? `<button class="btn" data-m="${i}">${tr('선물 받기')} ${icon('star')}${m.r}</button>` : ''}</article>`).join(''); }
  else if (sheet === 'map' && mapTab === 'tale') { mapTabs(); body.innerHTML = talePage(); }
  else if (sheet === 'map' && mapTab === 'adv') { mapTabs(); const k = body.querySelector('.kinds')?.scrollLeft; body.innerHTML = PK.html(); V.lazy(body); PK.ready(k); }
  else if (sheet === 'map') { mapTabs(); body.innerHTML = STAGES.map((s, i) => `<button class="card ${i < S.open ? '' : 'lock'}" data-s="${i}" style="background:${s.card}"><img alt="" src="${thumb('s', i)}"><span>${s.name}<small>${i < S.open ? tt`${S.lv[i] || 1}단계` + '<br>' + s.animals.map(a => ANIMALS[a].name.replace(' ', '\u00a0')).join(', ') : tr('앞 마을을 먼저 도와주세요')}</small>${i < S.open ? `<div class="badges">${['flower', 'crown', 'star'].map((n, k) => icon(n, (S.badge[i] || 0) >> k & 1 ? 'on' : '')).join('')}</div>` : ''}</span></button>`).join(''); }
  body.scrollTop = top; if (!$('sTabs').hidden) $('sTabs').querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
const mapTabs = () => { $('sTabs').innerHTML = [['adv', '깜짝 모험'], ['tale', '이야기책'], ['town', '마을 되살리기']].map(([k, n]) => `<button data-t="${k}" class="${k === mapTab ? 'on' : ''}">${tr(n)}</button>`).join(''); };
const ICON = Object.entries(LOOKS).flatMap(([t, l]) => l.filter(x => x[0] !== 'none' && !WEAR[t]?.[x[0]]).map(x => t + ':' + x[0])), chip = c => Array.isArray(c) ? `linear-gradient(135deg,${c.join(',')})` : c, SHOPPING = () => SP.show(), cost = (t, id) => { const p = slotOf(t, id)[2]; return p && SP.cost(t, id, p); }, pic = (t, id) => { if (EXTRA[t] && id !== 'none') return `<img alt="" data-th="${t}:${id}:${wearing()[t] === id ? S.look[t + 'C'] || 0 : 0}|y">`; if (WEAR[t]?.[id]) return `<img alt="" ${t === 'back' ? 'class="wg" ' : ''}data-th="${t}:${id}${t === 'back' ? ':' + (wearing()[t] === id ? S.look.backC || 0 : 0) : ''}|w">`; const i = ICON.indexOf(t + ':' + id); return i < 0 ? `<i class="pic no">${icon('x')}</i>` : `<i class="pic" style="background-position:${(i % 7) / 6 * 100}% ${(i / 7 | 0) / 3 * 100}%"></i>`; };
// 미리보기 아래쪽 띠: 입어 보거나 놓아 보는 동안에만 나온다
function foot() {
  const F = $('sFoot'); if (sheet === 'pet') return petFoot(F); const T1 = sheet === 'closet' ? Object.entries(tryOn) : [], q = sheet === 'deco' ? V.foot() : sheet === 'room' ? IN.foot() : sheet === 'cook' && HS.cookFoot(); F.hidden = !T1.length && !q; if (F.hidden) return; if (q) { F.innerHTML = q; return; }
  const say = T1.every(q => EXTRA[q[0]]) ? '<b>{0}</b> 해 보는 중' : '<b>{0}</b> 입어 보는 중', pk = T1.map(([t, id]) => slotOf(t, id)[4]).find(Boolean); if (pk) { const L = T1.filter(([t, id]) => slotOf(t, id)[4]); F.innerHTML = `<p>${tr(L.every(q => EXTRA[q[0]]) ? '<b>{0}</b> 해 보는 중' : '<b>{0}</b> 입어 보는 중', L.map(([t, id]) => slotOf(t, id)[1]).join(', '))}<small>${tr('「{0}」에 들어 있어요', PACKS[pk].name)}</small></p><button class="btn soft" data-f="no">${tr('벗기')}</button><button class="btn" data-f="pack:${pk}">${icon('gift')}${tr('꾸러미 보기')}</button>`; return; }
  const sum = T1.reduce((a, [t, id]) => a + cost(t, id), 0), less = sum - S.stars; F.innerHTML = `<p>${tr(say, T1.map(([s, id]) => LOOKS[s].find(x => x[0] === id)[1]).join(', '))}<small>${tr(T1.some(q => q[0] === 'back' && FLIES(q[1])) ? '사서 메면 마을에서 날 수 있어요!' : '아직 사지 않았어요')}</small></p><button class="btn soft" data-f="no">${tr('벗기')}</button><button class="btn ${less > 0 ? 'sun' : ''}" data-f="yes">${less > 0 ? icon('star') + tr('{0}개 부족', less) : icon('star') + tr('{0} 사기', sum)}</button>`;
}
$('sFoot').onclick = e => {
  const k = e.target.closest('[data-f]')?.dataset.f; if (!k) return; sfx.pop(); if (k.startsWith('pack:')) return SP.card(k.slice(5));
  if (sheet === 'closet') { if (k === 'yes') { const L = Object.entries(tryOn), sum = L.reduce((a, [t, id]) => a + cost(t, id), 0); if (!pay(sum)) return; L.forEach(([t, id]) => { S.own[t + ':' + id] = 1; S.look[t] = id; if (t === 'ride') S.walk = 0; }); tryOn = {}; sfx.cheer(); burst(hero.x, 2, hero.z, 24, 'star', undefined, 4); hero.cheer = 1.6; } else { tryOn = {}; dress(); } }
  else if (sheet === 'deco') V.footClick(k); else if (sheet === 'pet') petBuy(k); else if (sheet === 'room') IN.footClick(k); else if (sheet === 'cook') HS.cookBtn(k);
  save(); draw();
};
$('sTabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { if (sheet === 'map') mapTab = b.dataset.t; else if (sheet === 'dex') dexTab = b.dataset.t; else if (sheet === 'deco') V.kind = b.dataset.t; else if (sheet === 'pet') petTab = b.dataset.t; else if (sheet === 'room') IN.kind = b.dataset.t; else if (sheet === 'cook') HS.tabC = b.dataset.t; else if (sheet === 'shop') SP.tab = b.dataset.t; else { tab = b.dataset.t; spinner.t = 0; } sfx.pop(); draw(); body.scrollTop = 0; } };
body.onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (sheet === 'pet') return petClick(d); if (d.sp) return SP.click(d.sp);
  if (d.c) { const [k, i] = d.c.split(':'); S.look[k] = +i; if (!/^(ride|trail)C$/.test(k)) dress(); sfx.pop(); draw(); }
  else if (d.i) { const lv = LOOKS[tab].find(x => x[0] === d.i)[3]; if (lv > S.rank && !owned(tab, d.i)) { sfx.no(); return hint(tt`마을 등급 ${lv}부터 살 수 있어요. 모험을 하면 등급이 올라요!`, 4); } sfx.pop(); if (!owned(tab, d.i)) { if (tryOn[tab] === d.i) delete tryOn[tab]; else tryOn[tab] = d.i; } else { delete tryOn[tab]; S.look[tab] = d.i; if (tab === 'ride') S.walk = 0; } if (!EXTRA[tab]) dress(); hero.cheer = 1; spinner.t = 0; draw(); }
  else if (d.d) { if (sheet === 'room') IN.choose(d.d); else if (sheet === 'cook') HS.cookClick(d.d); else V.choose(d.d); if (sheet) draw(); }
  else if (d.ch) { if (d.ch === 'day') DY.card(); else if (d.ch === 'book') { mapTab = 'tale'; sfx.pop(); draw(); body.scrollTop = 0; } else if (+d.ch <= S.tale.at) { sfx.pop(); taleGo(() => taleScene(+d.ch), +d.ch); } else { sfx.no(); hint('앞 장을 먼저 읽어 주세요.'); } }
  else if (d.pk) PK.click(d.pk); else if (d.a) d.lv ? go(() => { closeSheet(); $('home').hidden = true; return startAdv(d.a, +d.lv); }, d.a) : advCard(d.a); else if (d.e) endCard(d.e); else if (d.w) duoCard(d.w);
  else if (d.m) { const m = S.mail[+d.m]; if (m && m.have >= m.n) { S.mail.splice(+d.m, 1); fillMail(); addStars(m.r); sfx.win(); mailDot(); draw(); } }
  else if (d.bug) bugCard(d.bug); else if (d.fish) fishCard(d.fish); else if (d.gem) gemCard(d.gem); else if (d.shell) shellCard(d.shell); else if (d.song) SH.card(d.song); else if (d.pho) PH.card(d.pho); else if (d.grp) GP.card(+d.grp); else if (d.sec) { sfx.pop(); X.card(d.sec); } else if (d.x) dexCard(...d.x.split(':')); else if (d.s) { if (+d.s < S.open) go(() => { closeSheet(); $('home').hidden = true; startStage(+d.s); }, +d.s); else { sfx.no(); hint('앞 마을을 먼저 도와주세요.'); } }
  save();
};
function pay(p) { if (S.stars < p) { sfx.no(); hint(tt`별이 ${p - S.stars}개 더 필요해요. 모험에서 모아 봐요!`); return false; } addStars(-p); return true; }
let dexTab = 'animal'; const dexTabs = () => { $('sTabs').innerHTML = [['animal', '동물'], ['bug', '곤충'], ['fish', '물고기'], ['gem', '보물'], ['shell', '조개'], ['song', '노래 모음'], ['sec', '비밀'], ['pho', '사진']].map(([k, n]) => `<button data-t="${k}" class="${k === dexTab ? 'on' : ''}">${tr(n)}</button>`).join(''); const T = $('sTabs'), o = T.querySelector('.on'); if (o) T.scrollLeft = o.offsetLeft - T.offsetLeft - (T.clientWidth - o.offsetWidth) / 2; };
const placeName = w => w === 'home' ? tr('우리 마을') : STAGES[w].name;
function bugPage() {
  dexTabs(); const n = found(S), next = PRIZES.find(q => q[1] > n), all = Object.keys(BUGS); $('sTitle').textContent = tt`곤충 도감 ${n}/${all.length}`;
  body.innerHTML = `<div class="rank">${next ? `<img alt="" data-th="${next[0]}"><b>${DECOS[next[0]][0]}</b><div class="bar"><i style="width:${n / next[1] * 100}%"></i><span>${tt`${next[1] - n}가지 더 찾으면 선물`}</span></div>` : `<b>${tr('곤충 박사가 되었어요!')}</b>`}</div>` + PLACES.map(w => { const L = all.filter(k => BUGS[k][1] === w); return `<h3>${placeName(w)} <small>${L.filter(k => S.bug[k]).length}/${L.length}</small></h3>` + L.map(k => `<button class="item ${S.bug[k] ? S.loose.includes(k) ? 'on' : '' : 'lock'}" data-bug="${k}"><img alt="" data-th="${k}|b"><span>${S.bug[k] ? BUGS[k][0] : '?'}</span></button>`).join(''); }).join(''); V.lazy(body);
}
function fishPage() {
  dexTabs(); const all = Object.keys(POND), n = all.filter(k => S.fish[k]).length, next = FISHPRIZE.find(q => q[1] > n); $('sTitle').textContent = tr('물고기 도감 {0}', `${n}/${all.length}`);
  body.innerHTML = `<div class="rank">${next ? `<img alt="" data-th="${next[0]}"><b>${DECOS[next[0]][0]}</b><div class="bar"><i style="width:${n / next[1] * 100}%"></i><span>${tr('{0}가지 더 만나면 선물', next[1] - n)}</span></div>` : `<b>${tr('물고기 박사가 되었어요!')}</b>`}</div>` + [1, 2, 3, 4].map(r => { const L = all.filter(k => POND[k][1] === r); return `<h3>${tr(['', '자주 만나요', '가끔 만나요', '아주 드물어요', '전설의 물고기'][r])} <small>${L.filter(k => S.fish[k]).length}/${L.length}</small></h3>` + L.map(k => `<button class="item ${S.fish[k] ? '' : 'lock'}" data-fish="${k}"><img alt="" data-th="${k}|fi"><span>${S.fish[k] ? tr(POND[k][0]) : '?'}</span>${S.fish[k] ? `<small>${S.fish[k][1]} cm</small>` : ''}</button>`).join(''); }).join(''); V.lazy(body);
}
function gemPage() {
  dexTabs(); const all = Object.keys(GEMS), H = S.dig.n, n = all.filter(k => H[k]).length, next = GEMPRIZE.find(q => q[1] > n); $('sTitle').textContent = tr('보물 도감 {0}', `${n}/${all.length}`);
  body.innerHTML = `<div class="rank">${next ? `<img alt="" data-th="${next[0]}"><b>${DECOS[next[0]][0]}</b><div class="bar"><i style="width:${n / next[1] * 100}%"></i><span>${tr('{0}가지 더 찾으면 선물', next[1] - n)}</span></div>` : `<b>${tr('보물 박사가 되었어요!')}</b>`}</div>` + SETS.map((s, i) => { const L = all.filter(k => GEMS[k][1] === i); return `<h3>${tr(s)} <small>${L.filter(k => H[k]).length}/${L.length}</small></h3><div class="four">` + L.map(k => `<button class="item ${H[k] ? '' : 'lock'}" data-gem="${k}"><img alt="" data-th="${k}|ge"><span>${H[k] ? tr(GEMS[k][0]) : '?'}</span></button>`).join('') + '</div>'; }).join(''); V.lazy(body);
}
function gemCard(k) {
  const [n, , r, say] = GEMS[k], q = S.dig.n[k]; if (!q) { sfx.pop(); return hint(tr('친구와 같이 산책하면 찾을 수 있어요.') + (r > 2 ? ' ' + tr('아주 드물어요!') : ''), 4); } sfx.friend(3); modal(`<img alt="" src="${thumb('ge', k)}"><h2>${tr(n)}</h2><p>${tr(say)}</p><p>${tr('{0}번 찾음', q)}</p><button class="btn" data-k="ok">${tr('좋아요')}</button>`, () => { });
}
/* 조개 도감: 조개 바닷가에서 주운 조개 열여섯 가지 */
function shellPage() {
  dexTabs(); const H = S.wild?.sh || {}, n = shellKinds.filter(k => H[k]).length, next = shellPrize().find(q => q[1] > n); $('sTitle').textContent = tr('조개 도감 {0}', `${n}/${shellKinds.length}`);
  body.innerHTML = `<div class="rank">${next ? `<img alt="" data-th="${next[0]}"><b>${tr(DECOS[next[0]][0])}</b><div class="bar"><i style="width:${n / next[1] * 100}%"></i><span>${tr('{0}가지 더 찾으면 선물', next[1] - n)}</span></div>` : `<b>${tr('조개 박사가 되었어요!')}</b>`}</div>` + SHELLSETS.map((s, i) => { const L = shellKinds.filter(k => SHELLS[k][1] === i); return `<h3>${tr(s)} <small>${L.filter(k => H[k]).length}/${L.length}</small></h3><div class="four">` + L.map(k => `<button class="item ${H[k] ? '' : 'lock'}" data-shell="${k}"><img alt="" data-th="${k}|sl"><span>${H[k] ? tr(SHELLS[k][0]) : '?'}</span></button>`).join('') + '</div>'; }).join(''); V.lazy(body);
}
function shellCard(k) {
  const [n, , r, say] = SHELLS[k], q = S.wild?.sh?.[k]; if (!q) { sfx.pop(); return hint(tr('조개 바닷가의 젖은 모래에서 찾을 수 있어요.') + (r > 2 ? ' ' + tr('아주 드물어요!') : ''), 4); } sfx.friend(3); modal(`<img alt="" src="${thumb('sl', k)}"><h2>${tr(n)}</h2><p>${tr(say)}</p><p>${tr('{0}번 찾음', q)}</p><button class="btn" data-k="ok">${tr('좋아요')}</button>`, () => { });
}
function fishCard(k) {
  const [n, r, , , w, say] = POND[k], c = S.fish[k]; if (!c) { sfx.pop(); return hint(tr(w === 'n' ? '밤에 방울 호수에서 만날 수 있어요.' : w === 'd' ? '낮에 방울 호수에서 만날 수 있어요.' : '방울 호수에서 만날 수 있어요.') + (r > 2 ? ' ' + tr('아주 드물어요!') : ''), 4); } sfx.friend(3);
  modal(`<img alt="" src="${thumb('fi', k)}"><h2>${tr(n)}</h2><p>${tr(say)}</p><p>${tr('가장 큰 것 {0} cm', c[1])} · ${tr('{0}번 만남', c[0])}</p><button class="btn" data-k="ok">${tr('좋아요')}</button>`, () => { });
}
function bugCard(k) {
  const [n, w, r, lv, , , say] = BUGS[k], c = S.bug[k]; if (!c) { sfx.pop(); return hint((w === 'home' ? tr('우리 마을에 가끔 놀러 와요.') : tt`${placeName(w)}에 살아요.` + (lv > 1 ? ' ' + tt`색을 ${lv - 1}번 되찾은 뒤에 나와요.` : '')) + (r === 3 ? ' ' + tr('아주 드물어요!') : ''), 4); } sfx.friend(3); const on = S.loose.includes(k);
  modal(`<img alt="" src="${thumb('b', k)}"><h2>${n}</h2><p>${say}</p><p>${placeName(w)} · ${tr(['', '자주 만나요', '가끔 만나요', '아주 드물어요'][r])} · ${tt`${c}번 만남`}</p><div class="row"><button class="btn soft" data-k="free">${tr(on ? '숲으로 보내기' : '우리 마을에 풀어 놓기')}</button><button class="btn" data-k="ok">${tr('좋아요')}</button></div>`, q => { if (q !== 'free') return; if (on) S.loose.splice(S.loose.indexOf(k), 1); else { S.loose.push(k); if (S.loose.length > 12) S.loose.shift(); } if (mode === 'home') B.free(); save(); draw(); });
}
const SH = makeShelf({ S, modal, sfx, hint, music, playing, thumb, ADV, END, stages: STAGES, eul, mine: () => TW.gig, draw: () => { if (sheet) draw(); }, back: () => { if (mode === 'home') setTune(); else music('cozy'); }, save, prize: k => { S.gift[DECOS[k][3]] = 1; S.store[k] = (S.store[k] || 0) + 1; S.fresh[k] = 1; return DECOS[k][0]; } });
// 마을 노래: 때와 곳에 따라 바뀐다. 잠깐 지나가는 곳에서는 바꾸지 않는다
let radio = 0, tuneZone = '', tuneT = 0; const setTune = () => { const h = hourNow(S); TW.fly.up ? music('float') : music(tuneAt(sheet === 'closet' || sheet === 'deco' ? 'shop' : TW.zone, h, S.tune)); };
function tuneStep(dt) { if (radio > 0) { if ((radio -= dt) <= 0) setTune(); return; } const z = sheet === 'closet' || sheet === 'deco' ? 'shop' : TW.zone; if (z !== tuneZone) { tuneZone = z; tuneT = z === 'road' ? 7 : 1; } else if (tuneT > 0 && $('modal').hidden && (tuneT -= dt) <= 0) setTune(); }
// 알림이 단추나 글을 덮지 않게: 왼쪽 아래부터 위로 빈자리를 찾아 앉힌다
function nook(e, still) {   // still = 이미 앉은 뒤: 나중에 나타난 단추를 덮게 됐을 때만 옮긴다
  if (!still) e.style.left = e.style.top = e.style.bottom = ''; const b = { left: e.offsetLeft, top: e.offsetTop, width: e.offsetWidth, height: e.offsetHeight }, W = innerWidth, H = innerHeight, m = Math.max(8, Math.min(b.left, 60)), seen = n => { for (; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < .2) return false; } return true; };
  const R = [...document.querySelectorAll('#msg,.map,.bmap,input,button,b,span,p,h1,div')].filter(n => n !== e && !e.contains(n) && (/^(BUTTON|INPUT)$/.test(n.tagName) || n.matches('#msg,.map,.bmap,.pill') || [...n.childNodes].some(q => q.nodeType === 3 && q.data.trim())) && seen(n)).map(n => n.getBoundingClientRect()).filter(r => r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < H);
  const bad = (x, y) => R.reduce((n, r) => n + Math.max(0, Math.min(x + b.width, r.right) - Math.max(x, r.left) + 6) * Math.max(0, Math.min(y + b.height, r.bottom) - Math.max(y, r.top) + 6), 0);
  let best = [bad(b.left, b.top), b.left, b.top]; for (let y = H - b.height - 14; best[0] > 0 && y > 60; y -= 12) for (const x of [m, W - b.width - m, (W - b.width) / 2]) { const n = bad(x, y); if (n < best[0] * .8) best = [n, x, y]; }
  if (best[1] !== b.left || best[2] !== b.top) { e.style.left = best[1] + 'px'; e.style.top = best[2] + 'px'; e.style.bottom = 'auto'; }
}
onHear(id => { if (S.songs[id] || isOwn(id)) return; S.songs[id] = 1; clearTimeout(nook.t); const e = $('tune'); e.classList.remove('on'); nook.t = setTimeout(() => { e.innerHTML = `<svg><use href="#i-note"/></svg><span><small>${tr('새 노래')}</small>${SH.title(id)}</span>`; void e.offsetWidth; e.classList.add('on'); nook(e); let n = 8; const again = () => { nook(e, 1); if (--n) nook.t = setTimeout(again, 450); }; nook.t = setTimeout(again, 450); }, 900); });
const PH = makeAlbum({ S, $, icon, modal, sfx, hint, thumb, draw: () => { if (sheet) draw(); } }), GP = makeGroup({ icon, modal, sfx, draw: () => { if (sheet) draw(); }, names: k => S.names[k] || ANIMALS[k]?.name || '' }), toAlbum = () => go(() => { startHome(); dexTab = 'pho'; openSheet('dex'); });
function dexCard(k, c) {
  c = +c; const on = c ? S.crown[k] : S.dex[k], st = STAGES.find(s => s.animals.includes(k)); if (!on) { sfx.pop(); return hint(tt`${st.name}에서 만날 수 있어요.`); } sfx.friend(3);
  modal(`<img alt="" src="${thumb('a', k, !!c)}"><h2>${c ? tt`왕관 ${ANIMALS[k].name}` : ANIMALS[k].name}</h2><p>${ANIMALS[k].say}</p><p>${tt`${st.name}에 살아요.`}</p>${c ? '' : heartRow(icon, S.love?.[k], 'big') + `<p class="sit2">${heartsOf(S.love?.[k]) > 1 ? tt`좋아하는 음식: ${tr(FOODS[LOVES[k]][0])}` : tr('같이 놀면 우정 하트가 자라요.')}</p><div class="trk">${TRICKS[k].map((q, i) => (S.trk?.[k] || 0) & 1 << i ? `<span>${tr(q[0])}</span>` : `<span class="no">${tr(i ? '간질간질 놀이를 하면 보여 줘요' : '누르면 재롱을 보여 줘요')}</span>`).join('')}</div><input id="pet" maxlength="8" placeholder="${tr('이름을 지어 주세요')}" aria-label="${tr('이름')}" autocomplete="off">`}<div class="row">${c ? '' : `<button class="btn soft" data-k="pet">${tr('꾸며 주기')}</button>`}<button class="btn" data-k="ok">${tr('좋아요')}</button></div>`, q => { const v = $('pet')?.value.trim(); if ($('pet')) { if (v) S.names[k] = v; else delete S.names[k]; homeA.filter(a => a.kind === k).forEach(a => a.tag.textContent = v || ANIMALS[k].name); } save(); if (q === 'pet') { closeSheet(); petSheet(k); } else draw(); });
  if (!c) $('pet').value = S.names[k] || '';
}
function modal(html, cb) { const m = $('modal'); m.classList.remove('wide'); m.firstChild.innerHTML = html; m.hidden = false; m.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; m.hidden = true; sfx.pop(); cb(b.dataset.k); }; /* 자판으로 할 때 엔터가 갈 단추: 따로 정한 것(data-first)이 있으면 그것, 없으면 맨 아래 단추 */ (m.querySelector('[data-first]:not(:disabled)') || m.querySelector('.btn:last-of-type'))?.focus({ preventScroll: true }); }
// 뒤로 가기 단추: 열린 것부터 하나씩 닫는다. 집에서 아무것도 안 열려 있을 때만 게임에서 나간다
function back() {
  const m = $('modal'); if (!m.hidden) { const b = ['on', 'x', 'no', 'ok', 'home'].map(k => m.querySelector(`[data-k=${k}]`)).find(Boolean); if (b) b.click(); else m.hidden = true; return true; }
  if (sheet !== null) closeSheet(); else if (G?.dream) leaveDream(false); else if (mode === 'room') goOut(); else if (mode !== 'home') pause(); else return false; return true;
}
let armed = false; const inside = () => !$('modal').hidden || sheet !== null || mode !== 'home', arm = () => { if (!armed && inside()) try { history.pushState({ forest: 1 }, ''); armed = true; } catch { /* 다른 쪽 안에 들어 있을 때 */ } };
document.addEventListener('click', () => setTimeout(arm)); addEventListener('popstate', () => { if (!armed) return; armed = false; if (dcode !== location.hash) return; if (back()) setTimeout(arm); else history.back(); });
function pause() { if (inHome() || G?.end || AV?.over) return; paused = true; dropStick(); btnFire = false; modal(`<h2>${tr('잠깐 쉬는 중')}</h2><p>${tr('모은 별은 그대로 남아 있어요.')}</p><div class="row"><button class="btn soft" data-k="home">${tr('집으로')}</button><button class="btn" data-k="on">${tr('계속하기')}</button></div>`, k => { paused = false; if (k === 'home') { save(); go(startHome); } }); }
// 전체 화면 단추가 없는 아이폰에서는 홈 화면에 추가하는 방법을 알려 준다 (이미 홈 화면에서 열었거나 다른 쪽 안에 들어 있으면 필요 없다)
const FULL = !!document.documentElement.requestFullscreen, PHONE = /iP(hone|od|ad)/.test(navigator.userAgent) && !navigator.standalone && self === window.top;
// 다른 앱 안에 딸린 작은 브라우저(위챗, 카카오톡, 인스타그램 …)
const INAPP = /MicroMessenger|\bQQ\/|KAKAOTALK|Instagram|FBA[NV]|\bLine\/|NAVER\(|DingTalk|Weibo|aweme|BytedanceWebview|xiaohongshu|discover/i.test(navigator.userAgent), dots = '<svg class="share"><use href="#i-dots"/></svg>';
function hudFor(m) { const st = m !== 'home' && m !== 'room'; $('sit').hidden = true; $('hud').hidden = $('bPause').hidden = !st; $('pFriend').hidden = $('pBeds').hidden = m !== 'stage'; $('arrow').hidden = true; $('home').hidden = m !== 'home'; $('rmenu').hidden = m !== 'room' || IN !== HS; $('bIn').hidden = true; for (const k of ['act', 'mini', 'bTodo']) $(k).hidden = true; if (!st) { fillMail(); mailDot(); } $('bLang').hidden = st; $('bSec').hidden = m !== 'home'; $('bPet').hidden = true; $('bFull').hidden = st || !(FULL || PHONE || INAPP); $('bSound').hidden = st && W < 480; $('nFriend').textContent = 0; $('nStar').textContent = S.stars; }
function go(f, to = 'home', text = '') { const F = $('fade'); F.style.backgroundImage = `url(assets/${ADV[to] || END[to] ? 'quest' : 'go'}_${to}.jpg)`; $('fadeT').textContent = text || (to === 'home' ? tr('집으로 가는 길') : tt`${ADV[to] ? ADV[to].name : lang() === 'ko' ? ['벚꽃 숲으로', '여름 바닷가로', '단풍 언덕으로', '눈 마을로', '사탕 나라로'][to] : STAGES[to].name} 출발!`); F.classList.remove('off'); dropStick(); const t0 = performance.now(); if (ADV[to]) load(to).catch(() => { }); /* 막이 내려오는 동안 미리 받는다 */ setTimeout(async () => { cover(); try { if (to !== 'home' && !loaded(CAST) && !await Promise.race([need(CAST), new Promise(k => setTimeout(k, 45000))])) throw Error('아직 받는 중'); await f(); await settled(); } catch (e) { console.error(e); veil = 0; startHome(); hint('지금은 갈 수 없어요. 인터넷을 확인하고 다시 해 봐요.', 5); } /* 준비가 금방 끝나도 표지 그림은 볼 수 있게 */ await new Promise(k => setTimeout(k, 1000 - (performance.now() - t0))); await primed; requestAnimationFrame(() => requestAnimationFrame(() => $('fade').classList.add('off'))); }, 420); }
// 처음 온 아이는 고르는 화면 없이 바로 눈썰매를 탄다
const rookie = () => S.open < 2 && ![S.end, S.dex].some(o => Object.keys(o).some(k => k !== 'rabbit')) && !Object.values(S.adv).some(a => a.s.some(Boolean)); $('bGo').onclick = () => rookie() ? go(() => startAdv('sled', 1), 'sled') : openSheet('map'); $('bCloset').onclick = () => openSheet('closet'); $('bShow').onclick = () => { sfx.friend(3); closeSheet(); flash(startFash); }; $('bDeco').onclick = () => openSheet('deco'); $('bDex').onclick = () => openSheet('dex'); $('bMail').onclick = () => openSheet('mail'); $('pOut').onclick = () => leaveDream(false); $('pHelp').onclick = dreamHelp; $('bPause').onclick = pause;
const soundUi = () => { $('bSound').innerHTML = icon(S.sound ? 'on' : 'off'); setSound(S.sound); }; $('bSound').onclick = () => { S.sound = !S.sound; soundUi(); wakeSound(); save(); };
$('bLang').onclick = () => { sfx.pop(); modal(`<h2>${tr('어떤 말로 할까요?')}</h2><div class="langs">${Object.entries(LANGS).map(([k, n]) => `<button class="btn ${k === lang() ? '' : 'soft'}" data-k="${k}" lang="${k === 'jk' ? 'ja' : k}">${n}${NOTE[k] ? `<small>${NOTE[k]}</small>` : ''}</button>`).join('')}</div>`, async k => { if (k === lang()) return; await pickLang(k); if (lang() !== k) return hint('지금은 갈 수 없어요. 인터넷을 확인하고 다시 해 봐요.', 5); if (sheet) closeSheet(); if (mode === 'home') startHome(); else if (mode === 'room') roofed(IN); }); $('modal').querySelector('.btn:not(.soft)').focus({ preventScroll: true }); };
$('bFull').onclick = () => { const d = document; if (INAPP) { sfx.pop(); return modal(`<h2>${tr('화면에 꽉 차게 놀기')}</h2><p>${tr('이 앱 안에서는 화면이 작아요. 이 앱의 메뉴 {0}에서 「브라우저로 열기」를 고르면 화면에 꽉 차게 놀 수 있어요.', dots)}</p><button class="btn" data-k="ok">${tr('좋아요')}</button>`, () => { }); } if (!FULL) { sfx.pop(); return modal(`<h2>${tr('화면에 꽉 차게 놀기')}</h2><p>${tr('사파리의 공유 단추 {0}를 누르고 「홈 화면에 추가」를 고르세요. 홈 화면에 생긴 그림을 누르면 꽉 찬 화면으로 열려요.', '<svg class="share"><use href="#i-share"/></svg>')}</p><p class="note">${tr('홈 화면의 게임은 처음부터 새로 시작해요.')}</p><button class="btn" data-k="ok">${tr('좋아요')}</button>`, () => { }); } (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen())?.catch(() => hint('여기서는 전체 화면을 쓸 수 없어요.')); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); setSound(false); if (!inHome() && !paused && !$('modal').hidden === false) pause(); } else setSound(S.sound); });

/* ---------- 돌리기 ---------- */
const ratio0 = ratio, sizeTo = v => { if (ratio !== v) { ratio = v; stale = true; } }; let closeUp = true;
/* 느리면 한 단계씩 가볍게, 그래도 모자라면 두 번에 한 번씩 고르게 (pace.js). 고른 단계는 다음에 열 때도 이어 쓴다 */
/* 곳마다 무게가 다르다: 마을, 방 넷, 마을 밖 다섯 곳, 모험마다 그림 단계를 따로 외운다 */
const spot = () => mode === 'adv' ? (AV?.end ? 'e:' : 'a:') + AV?.id : mode === 'room' ? 'r:' + (IN === MU ? 'm' : IN === FA ? 'f' : IN === DR ? 'n' : 'h') : mode === 'stage' ? 's:' + (G?.i ?? 0) : mode;
LOOK.mute = v => SHADE.none(v);
const PACE = makePace({ at: LOOK.step, quiet: LOOK.hold, first: () => close && !(closeUp = false), note: n => { if (mode === 'home' || mode === 'boot') LOOK.keep(n); }, set: ([q, r, grass, shade, , far, lite], n, how) => { LOOK.cheap(shade ? shade - 1 : 2, lite); LOOK.tier(q, n, far, how); SHADE.size(shade === 2 ? 1024 : lite ? 1280 : 1600); if (cap !== r) { cap = r; stale = true; } sizeTo(Math.min(ratio0, r)); thin(grass, false, how); } });
if (LOOK.step) PACE.go(LOOK.step);
function comeNear() {
  const D = devicePixelRatio || 1, on = closeUp && D > 2 && ratio === ratio0 && LOOK.q > 1 && (sheet === 'closet' || sheet === 'pet' || sheet === 'deco' && V.zoom < .75 || FA.live); if (on !== close) { close = on; stale = true; PACE.clear(); }
  LOOK.sharp = Math.min(.16, .04 + Math.max(0, D / crisp() - 1) * .22);
}
function update(dt) {
  sizeUp(); T += dt; life.uTime.value = clock.t = T; readInput(); keyTip(dt); if (window.__bot && AV && !AV.over && A?.bot) Object.assign(input, { x: 0, y: 0, fire: false }, A.bot(dt)); if (!paused) { if (mode === 'stage') stepStage(dt); else if (mode === 'home') stepHome(dt); else if (mode === 'room') IN.step(dt, T); else if (A) stepAdv(dt); }
  if (hero.m) { hero.cheer = Math.max(0, (hero.cheer || 0) - dt); hero.m.g.visible = !/^(pet|room|cook)$/.test(sheet) || DR.live; hero.m.g.position.set(hero.x, G?.dream || mode !== 'stage' ? hero.y || 0 : 0, hero.z); if (sheet === 'closet' && spinner.on < 0 && (spinner.t -= dt) < 0) { const to = tab === 'back' ? 2.5 : 0; spinner.a = Math.atan2(Math.sin(spinner.a), Math.cos(spinner.a)); spinner.a += (to - spinner.a) * Math.min(1, dt * 4); } hero.m.g.rotation.y = sheet === 'closet' ? dressA + spinner.a + (spinner.t > 0 ? 0 : Math.sin(T * .7) * .4) : G?.end ? (hero.a += dt * 0, turn(hero, 0, dt * 4), hero.a) : hero.a; const calm = ST.on, deck = mode === 'adv' && A?.ground; hero.m.s.gx = deck ? deck.x : 0; hero.m.s.gz = deck ? deck.z : 0; poseHero(hero.m, T, calm ? 0 : hero.sp, hero.throwT, hero.cheer > 0 || G?.end > 0 ? 1 : 0, hero.vt === T); if (mode === 'adv') A?.pose?.(hero.m, T); else if (mode === 'home') { V.pose(hero.m); TW.pose(hero.m); ST.pose(hero.m); } else if (mode === 'room') sheet === 'closet' ? ST.pose(hero.m) : IN.pose(hero.m); soles(hero.m); if (hero.m.hold) { hero.m.hold.g.visible = mode !== 'adv' && !(mode === 'home' && TW.busy()); if (mode !== 'adv') holdPose(hero.m, T, hero.throwT, hero.cheer > 0 || G?.end > 0 || mode === 'room' && IN.arms); } rideBtn(); SP.step(dt, mode === 'home' && sheet === null && !TW.busy() && $('modal').hidden); ST.step(dt, T, { home: mode === 'home', room: mode === 'room', stop: !(mode === 'home' && !V.seat && !TW.busy() && !TW.fly.up && sheet !== 'pet' || mode === 'room' && sheet === 'closet'), off: mode === 'home' && (V.seat || TW.busy() || TW.fly.up) }); }
  petStep(dt); inStep(dt); inBtn(); stepFx(dt); fall.count = TW.fire.busy || TW.dawn.clear || TW.soup.clear || TW.pot.clear || TW.baby.clear || TW.dol.clear ? 0 : FALL; stepFall(dt, look.x, look.z - 2); stepCam(1 - Math.exp(-dt * (A?.camK || 6)), A?.camK || 6, dt); if (land.m) lens(mode === 'home' ? cam.fov : 34); if (land.m) graze(mode === 'home' ? [TW.fly.up ? { x: 900, z: 900 } : hero, ...TW.outing.press(), ...TW.mate.press(), ...TW.cud.mow(), ...TW.dawn.mow(), ...TW.soup.mow(), ...TW.pot.mow(), ...TW.baby.mow(), ...TW.dol.mow(), ...homeA.filter(a => a.m.visible)] : G ? [hero, ...G.line] : AV?.c ? AV.c.press || [hero] : [], cam); if (sheet === 'deco' && V.picked) { const d = V.picked, p = project(d.x, 0, d.z); $('edit').style.left = clamp(p[0], 70, W - 70 - (W >= H ? $('sheet').offsetWidth : 0)) + 'px'; $('edit').style.top = clamp(p[1] + 46, W >= H ? 90 : 134, W >= H ? H - 96 : H - $('sheet').offsetHeight - 34) + 'px'; }
}
// 있는 곳마다 다른 빛깔, 입자, 번짐으로 그린다: [색 보정, 입자, 빠를 때 번지는 정도]
const VIEWS = { sled: ['wi', '', .9], snow: ['wi'], floe: ['wi'], fly: ['plain', '', .8], kart: ['plain', '', .9], coaster: ['plain', '', .9], whale: ['plain', '', .7], night: ['night', 'night'], fish: ['night', 'night'], echo: ['plain'], popup: ['plain'], globe: ['plain'], domino: ['sp', '', .5], yut: ['sp', '', .5], flow: ['sp', '', .5], herd: ['sp', '', .5], star: ['night'], show: ['night'], sea: ['sea'], case: ['room', 'room'], vet: ['room'], room: ['room', 'room'], shop: ['room'], bath: ['room'], song: ['sp', 'sp'], bean: ['sp', 'sp', .4], dig: ['su'], golf: ['sp'], train: ['sp'], still: ['sp', 'sp'], balloon: ['plain', '', .5] }, LANDS = ['sp', 'su', 'au', 'wi', 'sp'];
function paint(dt) {
  ECO.tick();      /* 막 없이 바로 연 곳은 첫 장면을 그리기 전에 풀 자리를 살핀다 */
  const adv = mode === 'adv', q = adv ? AV?.film || VIEWS[(AV?.end && END[AV.id]?.file) || AV?.id] || ['plain'] : HS.live || DR.live || MU.live || FA.live ? ['room', 'room'] : mode === 'stage' ? G?.dream ? ['night', 'night'] : [LANDS[G ? STAGES.indexOf(G.P) : 0] || 'sp', LANDS[G ? STAGES.indexOf(G.P) : 0]] : [TW.air.grade(seasonNow(S)), TW.fire.busy ? 'night' : TW.air.motes(seasonNow(S)), TW.fly.up ? .6 : .35];
  LOOK.see = mode === 'home' ? TW.see : 0; LOOK.grade = q[0]; LOOK.room(q[1] || ''); LOOK.motion = q[2] ?? .35; LOOK.free = adv; LOOK.base = adv ? look.y - 2 : 0; LOOK.at.set(look.x, LOOK.base, look.z - 2); const m = hero.m?.g; LOOK.draw(dt, T, m?.visible && m.parent ? _w.setFromMatrixPosition(m.matrixWorld).setY(m.matrixWorld.elements[13] + .85) : null); if (TW.play.dabbing) TW.play.peek(renderer, homeTap);
}
const _w = new THREE.Vector3();
function frame(now) {
  requestAnimationFrame(frame); const hid = now <= veil; if (hid) PACE.rest(now / 1000); const dt = PACE.tick(now / 1000); if (dt < 0) return; const t0 = performance.now();
  comeNear(); if (stale) resize(); update(dt); const hc = hero.m?.g.visible && hero.m.m.userData.coat; if (hc?.spin) hc.snap(cam); /* 확 돌아서는 순간에도 맞는 그림으로 */ if (!hid) paint(dt);
  sharpen(renderer, LOOK.q > 1, hid || hero.sp < .05 || sheet !== null, now, LOOK.q > 2 ? 150e6 : 90e6); if (!hid) PACE.judge((performance.now() - t0) / 1000, sheet === null && !paused); /* 창을 열어 작은 그림을 그리는 동안 늦는 것은 그림 단계 탓이 아니다 */ meter?.(now);
}
/* 주소 끝에 ?speed 를 붙이면 이 휴대폰에서 얼마나 고르게 그리는지 화면 아래에 보여 준다.
   첫 줄: 그린 장수/바라는 장수, 요 1초에 늦은 장면, 가장 길었던 장면, 계산에 든 시간, 그림 단계(올려 보는 중 up·내려 보는 중 down), 그림 q와 해상도
   둘째 줄: 화면이 부르는 박자/몇 번에 한 번 그리는지, 늦는 비율(요 2초/8초), 제 몫의 몇 배, 이 휴대폰의 버릇, 한 장면에 그리라고 시킨 횟수와 삼각형, 논 시간
   셋째 줄: 단계가 바뀐 까닭 (u 올려 봄, b 도로 내림, d 벅차서 내림, t 내려 봄, n 그림 탓이 아니라 도로 올림, p 곳이 바뀜) 넷째 줄: 화면 크기, 넘겨짚은 힘, 그림 칩 */
const meter = /[?&]speed\b/.test(location.search) ? (() => {
  const e = document.createElement('div'), chip = LOOK.chip.replace(/ANGLE \(|\)$|, OpenGL.*$/g, '').slice(0, 38), I = renderer.info, pc = v => (v * 100).toFixed(0); let n = 0, t = 0, bad = 0, worst = 0, calls = 0, tris = 0; I.autoReset = false;
  e.style.cssText = 'position:fixed;left:50%;bottom:2px;transform:translateX(-50%);z-index:99;font:10px/1.45 monospace;background:#000b;color:#fff;padding:1px 6px;border-radius:6px;white-space:pre-wrap;pointer-events:none;text-align:center;width:max-content;max-width:98vw;overflow:hidden'; document.body.append(e);
  return now => {
    n++; calls += I.render.calls; tris += I.render.triangles; I.reset(); const r = PACE.raw || 0; worst = Math.max(worst, r); if (r > (PACE.every + .5) * PACE.V) bad++; if (now - t < 1000) return;
    e.textContent = `fps ${(n * 1000 / (now - t)).toFixed(0)}/${(1 / PACE.V / PACE.every).toFixed(0)} late ${bad} max ${(worst * 1000).toFixed(0)}ms cpu ${(PACE.busy * 1000).toFixed(1)} step ${PACE.step}${PACE.state && ' ' + PACE.state} q${LOOK.q} r${ratio.toFixed(2)}\n${(1 / PACE.V).toFixed(0)}Hz/${PACE.every} L${pc(PACE.late)}/${pc(PACE.slow)}% x${PACE.over.toFixed(1)} n${pc(PACE.noise)}% ${Math.round(calls / n)}c ${Math.round(tris / n / 1000)}k ${Math.round(PACE.clock)}s\n${PACE.log.slice(-3).join(' ') || '-'}\n${W}x${H}@${(devicePixelRatio || 1).toFixed(2)} t${LOOK.power} ${chip}`;
    n = bad = worst = calls = tris = 0; t = now;
  };
})() : null;
/* ---------- 동물 친구 꾸며 주기 ---------- */
let petTry = {}, petA = null, petT = 0;
const petBase = () => muse.kid ? kidLook(S.baby.done[muse.kind], muse.kind.length % 5) : S.pets[muse.kind] || {}, petWear = () => muse.kid ? kidLook({ ...S.baby.done[muse.kind], look: { ...S.baby.done[muse.kind].look, ...petTry } }, muse.kind.length % 5) : { ...S.pets[muse.kind], ...petTry }, PT = [['b', '옷'], ['h', '머리 위'], ['n', '목']];
// 마을에 나와 있는 친구를 꾸민다. 지금 마당에 없으면 잠깐 불러낸다
function petSheet(k, a, kid) { if (!kid) a ||= homeA.find(q => q.kind === k && !q.crown); const go = () => { if (mode !== 'home') return; if (!a) { a = addAnimal(k, hero.x + 1.5, hero.z + .5, kid ? { kid, k: .72, look: kidLook(S.baby.done[k], k.length % 5) } : {}); a.guest = true; a.tag = bubble(''); a.tag.hidden = true; a.tag.textContent = S.names[k] || ANIMALS[k].name; homeA.push(a); } a.moving = false; a.wait = 5; muse = a; a.was = [a.x, a.z, a.a]; a.x = 0; a.z = 5; a.hop = 0; spinner.a = 0; petTry = {}; petTab = 'b'; $('msg').classList.add('off'); S.knew.wear = 1; $('bPetD').classList.remove('dotted'); openSheet('pet'); setTimeout(brew, 80); }; loaded([k]) ? go() : need([k]).then(go); }
/* 첫 옷을 고를 때 멈칫하지 않게, 창이 열리면 옷감 칠하는 프로그램을 미리 엮어 둔다 */
let brewed = false; function brew() { const m = muse?.m, C = m?.userData.coat; if (brewed || sheet !== 'pet' || !C?.skin) return; brewed = true; if (C.cloth) return; const rt = LOOK.lens.asScreen(new THREE.WebGLRenderTarget(16, 16)), was = renderer.getRenderTarget(); try { clothe(m, muse.kind, 'c_tee'); renderer.setRenderTarget(rt); renderer.compile(C.wear, cam, scene); } catch (e) { console.error(e); } renderer.setRenderTarget(was); rt.dispose(); petRedo(); }
function petRedo() { dressPet(muse.m, muse.kind, muse.crown ? { ...petWear(), h: '_crown' } : petWear()); }
function petPage() {
  const W = petWear(), s = petTab, id = goodsOf(W[s]), C = PETS[id]?.[4], mine = sewn(W.b) ? W.b : S.sew || SEW.first, n = muse.kid?.name || S.names[muse.kind] || ANIMALS[muse.kind].name, B = petBase(); $('sTitle').textContent = n; $('sTabs').innerHTML = PT.map(([k, n]) => `<button data-t="${k}" class="${k === petTab ? 'on' : ''}">${tr(n)}</button>`).join('');
  body.innerHTML = (C?.length > 1 ? `<div class="sw">${tr('색')}${C.map((q, i) => `<button data-pc="${i}" aria-label="${tr('색')} ${i + 1}" class="${(W[s + 'c'] || 0) === i ? 'on' : ''}" style="background:${q}"></button>`).join('')}</div>` : s === 'b' && id === 'c_sew' ? sewBox(mine) : '') + [['', '없음', 0], ...petIds(s).map(k => [k, ...PETS[k]])].map(([k, n, , p, sec]) => { const own = !k || hasPet(S, k), on = (id || '') === k, i = on ? W[s + 'c'] || 0 : B[s] === k ? B[s + 'c'] || 0 : 0; return `<button class="item ${on ? 'on' : ''} ${on && !own ? 'try' : ''} ${sec && !own ? 'gift' : ''}" data-p="${k}">${k ? `<img alt="" data-th="${s === 'b' ? `${k === 'c_sew' ? mine : k}~${i}~${muse.kind}|pb` : `${k}:${i}|p`}">` : `<i class="pic no">${icon('x')}</i>`}<span>${tr(n)}</span>${own ? `<small>${on ? tr('하는 중') : tr('내 것')}</small>` : sec ? `<small>${tr(sec === 'dol' ? '돌잔치 선물' : '비밀 선물')}</small>` : on ? `<small>${tr('입어 보는 중')}</small>` : price(p)}</button>`; }).join(''); V.lazy(body);
}
/* 내가 만드는 옷: 모양, 무늬, 가슴 그림, 빛깔 셋을 고르면 입고 있는 옷이 바로 바뀐다 */
function sewBox(id) {
  const m = sewn(id), row = (n, h, c = '') => `<div class="sw sew ${c}"><b>${tr(n)}</b>${h}</div>`, chip = (i, v, n) => `<button data-ms="${i}:${v}" class="chip ${m[i] === String(v) ? 'on' : ''}">${tr(n)}</button>`, cols = (i, n) => row(n, SEW.col.map((c, v) => `<button data-ms="${i}:${v}" aria-label="${tr(n)} ${v + 1}" class="${m[i] === String(v) ? 'on' : ''}" style="background:${c}"></button>`).join('')), paint = v => `--a:${SEW.col[m[2]]};--b:${SEW.col[m[3]]};--c:${SEW.col[m[4]]}`;
  return row('모양', Object.entries(SEW.form).map(([v, f]) => chip(0, v, f[0])).join('')) + row('무늬', [0, 1, 15, 2, 11, 4, 5, 12, 6, 13, 10].map(v => `<button data-ms="1:${v}" aria-label="${tr(SEW.pat[v])}" class="pt pt${v} ${m[1] === String(v) ? 'on' : ''}" style="${paint()}">${{ 4: icon('star'), 5: icon('heart'), 12: icon('flower') }[v] || ''}</button>`).join('')) + cols(2, '바탕색') + cols(3, '무늬색') + cols(4, '테두리색') + row('가슴 그림', Object.entries(SEW.face).map(([v, n]) => `<button data-ms="5:${v}" aria-label="${tr(n)}" class="pt ${m[5] === v ? 'on' : ''}" style="--a:#fff;--c:${SEW.col[m[4]]}">${icon({ 0: 'x', 10: 'heart', 11: 'star' }[v])}</button>`).join(''));
}
const petDue = () => ['b', 'h', 'n'].map(s => goodsOf(petTry[s])).filter(k => k && !hasPet(S, k));
function petFoot(F) { const L = petDue(); F.hidden = !L.length; if (!L.length) return; const sum = L.reduce((a, k) => a + PETS[k][2], 0), less = sum - S.stars; F.innerHTML = `<p>${tr('<b>{0}</b> 입어 보는 중', L.map(k => tr(PETS[k][0])).join(', '))}<small>${tr('아직 사지 않았어요')}</small></p><button class="btn soft" data-f="no">${tr('벗기')}</button><button class="btn ${less > 0 ? 'sun' : ''}" data-f="yes">${less > 0 ? icon('star') + tr('{0}개 부족', less) : icon('star') + tr('{0} 사기', sum)}</button>`; }
const petKeep = () => { const W = petWear(); if (petTry.b) TW.did('wear'); if (sewn(W.b)) S.sew = W.b; if (muse.kid) { const q = S.baby.done[muse.kind]; q.look = { ...q.look, ...petTry }; petTry = {}; return; } S.pets[muse.kind] = W; petTry = {}; homeA.forEach(a => a.kind === muse.kind && a !== muse && dressPet(a.m, a.kind, petLook(a.kind, a.crown))); };
function petBuy(k) { const L = petDue(); if (k === 'yes') { if (!pay(L.reduce((a, k) => a + PETS[k][2], 0))) return; L.forEach(k => S.hats[k] = 1); petKeep(); sfx.cheer(); burst(muse.x, 1.6, muse.z, 20, 'heart', ['#ff6f91', '#ffb3c6', '#ffd24a'], 3.4); jump(muse); } else { petTry = {}; petRedo(); } }
function petClick(d) {
  if (d.ms) { const [i, v] = d.ms.split(':'), W = petWear().b, m = sewn(W) || sewn(S.sew || SEW.first); m[i] = v; if (+i === 3 && m[1] === '0') m[1] = '1'; petTry.b = 'm:' + m.join('.'); petTry.bc = 0; if (!petDue().length) petKeep(); }
  else if (d.pc) { petTry[petTab + 'c'] = +d.pc; if (!petDue().length) petKeep(); }
  else if (d.p !== undefined) { const k = d.p, sec = PETS[k]?.[3]; if (k && !hasPet(S, k) && sec === 'dol') { sfx.no(); return hint(tr('돌잔치 선물이에요! 아기 친구가 이 꿈을 고르면 받아요.'), 4); } if (k && !hasPet(S, k) && sec) { sfx.no(); return hint(tr('비밀 「{0}」 선물이에요. 비밀 수첩을 볼까요?', SECRETS[sec][1] && S.sec[sec] ? SECRETS[sec][1] : '?'), 4); } if (k && goodsOf(petWear()[petTab]) === k) return; if (petTab === 'h' && muse.crown) hint(tr('왕관을 쓴 친구예요. 모자는 다른 날 쓸게요!'), 3); petTry[petTab] = k === 'c_sew' ? S.sew || SEW.first : k; petTry[petTab + 'c'] = 0; if (!petDue().length) petKeep(); jump(muse); }
  else return; sfx.pop(); petRedo(); save(); draw();
}
const petBtn = a => { petA = a; petT = 4.5; $('bPetD').classList.toggle('dotted', !S.knew.wear); TW.mate.touch(a); }; const petGo = f => () => { if (!petA || sheet !== null) return; const a = petA; petA = null; $('bPet').hidden = true; a.trk?.stop(); f(a); }; $('bPetD').onclick = petGo(a => petSheet(a.kind, a)); $('bPetC').onclick = petGo(a => TW.cud.go(a));
function petStep(dt) { const b = $('bPet'); if (!petA) return; const p = project(petA.x, 2.75, petA.z), on = (petT -= dt) > 0 && sheet === null && mode === 'home' && $('modal').hidden && p[2]; b.hidden = !on; if (petT <= 0) petA = null; if (on) { const w = b.offsetWidth / 2 + 8; b.style.left = clamp(p[0], w, W - w) + 'px'; b.style.top = Math.max(128, p[1]) + 'px'; } }
/* 우리 집에 들어가는 길 셋: 문 위의 단추, 문으로 걸어 들어가기, 문 누르기(똑똑 하고 걸어가서 조용해지면 들어간다). 세 번 두드려 집이 춤추면 들어가지 않는다 */
const DOOR = { x: 0, z: -2.3 }; let inPush = 0, inArm = false, inWant = 0;
const canIn = () => mode === 'home' && sheet === null && TW.far < .6 && $('modal').hidden && !TW.busy() && !TW.fly.up && !V.seat, atDoor = () => Math.abs(hero.x) < .8 && hero.z < -2.4 && hero.z > -3.4;
const doorIn = () => { inPush = inWant = 0; inArm = false; sfx.knock(); goIn(); }, doorTap = () => { inWant = 8; if (Math.hypot(hero.x - DOOR.x, hero.z - DOOR.z) > .6) TW.goTo(DOOR.x, DOOR.z, null, Math.PI, true); };
function inStep(dt) {
  if (!canIn()) { inPush = inWant = 0; inArm = false; return; } const held = Math.hypot(input.x, input.y) > .35, push = held && atDoor() && Math.cos(hero.a) < -.5;
  if (!push) inArm = true; inPush = push && inArm ? inPush + dt : 0; if (inPush > .2) return doorIn();       /* 문에 대고 밀면 들어간다. 나오자마자 다시 들어가지 않게, 한 번 손을 뗀 뒤부터 센다 */
  if (inWant <= 0) return; if (held || X.dancing) { inWant = 0; return; } inWant -= dt; if (!TW.walking && !X.knocking && Math.hypot(hero.x - DOOR.x, hero.z - DOOR.z) < .9) doorIn();
}
// 우리 집 문 앞에 뜨는 단추
function inBtn() { const b = $('bIn'), p = mode === 'home' && sheet === null && TW.far < .6 && !TW.walking && !X.busyDoor?.() && $('modal').hidden && project(0, 6.55, -4.7), on = p && p[2] && p[1] > (W < H || p[0] < 120 || p[0] > W - 110 ? 126 : 54) && p[1] < H - 40 && p[0] > 20 && p[0] < W - 20; b.hidden = !on; b.classList.toggle('hop', !S.room); if (on) { const w = wideOf(b) / 2 + 8; b.style.left = clamp(p[0], w, W - w) + 'px'; const m = $('msg').classList.contains('off') || Math.abs(p[0] - W / 2) > 300 ? 0 : (hint.low || 0) + 66; b.style.top = Math.max(p[1], m) + 'px'; } }      /* 안내 글 아래로 내려온다 */
const goIn = () => flash(startRoom), goOut = () => { sfx.knock(); flash(startHome); }; $('bIn').onclick = () => { sfx.knock(); goIn(); }; $('rOut').onclick = goOut; for (const [b, k] of [['rDeco', 'room'], ['rCook', 'cook'], ['rDress', 'closet']]) $(b).onclick = () => { if (mode === 'room' && IN === HS && sheet === null) openSheet(k); };
$('bSec').onclick = () => { dexTab = 'sec'; openSheet('dex'); };
const ST = makeStyle({ S, hero, sfx, burst, scene, look: wearing, tab: () => tab, solo: () => sheet === 'closet' });
const V = makeVillage({ flying: () => TW.fly.up, stale: () => { TW.stale = 1; }, ST, chip, shopping: SHOPPING, cost: (t, id, p) => SP.cost(t, id, p), S, $, hero, hint, sfx, burst, save, icon, thumb, modal, input, ADV, groundAt, project, pay, draw, foot, openSheet, world: () => world, sheet: () => sheet });
/* 탈것 단추: 고른 탈것이 있으면 마을에서 탔다 내렸다 한다 */
let rideKey = ''; function rideBtn() { const b = $('bRide'), id = S.look.ride, on = mode === 'home' && sheet === null && id && id !== 'none' && !V.seat && !TW.busy() && !TW.fly.up && !$('mini').hidden; if (b.hidden === on) b.hidden = !on; if (!on) return; const k = id + ':' + (S.look.rideC || 0); if (k !== rideKey) { rideKey = k; b.firstChild.src = thumb('y', 'ride:' + k); } b.classList.toggle('off', !!S.walk); }
$('bRide').onclick = () => { S.walk = S.walk ? 0 : 1; sfx.pop(); hero.cheer = S.walk ? 0 : .8; save(); };
const SP = makeShop({ gfx: LOOK, S, $, icon, sfx, hint, burst, hero, LOOKS, modal, pic, owned, pay, save, tryItem, equip, get: getItem, ownHouse: k => V.ownHouse(k), lazy: e => V.lazy(e), draw: () => draw() });
// 가게에서 고른 것을 옷장이나 꾸미기 화면으로 가져가서 해 본다
function tryItem(t, id) {
  if (t === 'house' || t === 'deco') { if (mode !== 'home') return hint(tr('마을로 나가면 해 볼 수 있어요.')); if (sheet !== 'deco') { if (sheet !== null) closeSheet(); openSheet('deco'); } V.kind = t === 'house' ? 'house' : META[id].t; if (t === 'house' ? (ST.mine().k !== id) : true) V.choose(t === 'house' ? 'h:' + id : id); draw(); return seek(); }
  if (sheet !== 'closet') { if (sheet !== null) closeSheet(); openSheet('closet'); } tab = t; if (owned(t, id)) { delete tryOn[t]; S.look[t] = id; if (t === 'ride') S.walk = 0; save(); } else tryOn[t] = id; if (!EXTRA[t]) dress(); hero.cheer = 1; draw(); seek();
}
/* 입어 보거나 놓아 보는 칸이 바로 보이게 */
function seek() { const el = body.querySelector('.item.try') || body.querySelector('.item.on'); if (el) body.scrollTop += el.getBoundingClientRect().top - body.getBoundingClientRect().top - 24; }
function getItem(t, id) { if (t === 'deco') S.store[id] = (S.store[id] || 0) + 1; else if (t === 'house') { S.homes[id] = 1; S.home = { k: id, c: 0 }; ST.dress(id, 0); TW.stale = 1; } else { S.own[t + ':' + id] = 1; S.look[t] = id; if (t === 'ride') S.walk = 0; if (!EXTRA[t]) dress(); } }
function equip(L) { if (sheet !== null) closeSheet(); for (const [t, id] of L) if (t === 'house') { S.home = { k: id, c: 0 }; ST.dress(id, 0); } else if (t !== 'deco') S.look[t] = id; S.walk = 0; TW.stale = 1; dress(); save(); hero.cheer = 1.8; sfx.cheer(); burst(hero.x, 2, hero.z, 30, 'star', undefined, 5); hint(tr('마당에 놓을 물건은 꾸미기의 꾸러미 칸에 있어요.'), 4); }
const DY = makeDaily({ S, $, icon, tr, hero, sfx, names: ANIMALS, DECOS, thumb, modal, addAnimal, bubble, putTag, project, groundAt, turn, jump, drawAnimal, addStars, save, loaded, need, world: () => world, play: (lv, day) => go(() => { closeSheet(); $('home').hidden = true; return startAdv('case', lv, null, null, null, day); }, 'case') });
const PK = makePick({ S, $, ADV, tr, icon, sfx, thumb, modal, eul, save, ends, today, isToday: k => k === today(), dayDone: () => S.day === dayKey(), open: k => advCard(k), lazy: e => V.lazy(e), draw: () => { if (sheet === 'map') draw(); }, prize: k => { S.gift[DECOS[k][3]] = 1; S.store[k] = (S.store[k] || 0) + 1; S.fresh[k] = 1; return DECOS[k][0]; }, books: () => `<button class="book" data-ch="book"><img alt="" src="assets/tale_1.jpg"><span><small>${S.tale.at >= CHAPTERS.length ? tr('다른 결말도 찾아봐요') : S.tale.at ? tr('{0}장 이어서 보기', S.tale.at + 1) : tr('새 이야기책')}</small>${tr('꼬마 별 콩이')}</span></button>${DY.book()}` });
const X = makeSecrets({ dim: () => TW.air.dim, hush: () => !!TW.hello.left, sit: () => TW.busy() || TW.hello.on, radio: () => { radio = 60; hint('♪ ' + SH.title(SH.nextSong()), 3); homeA.forEach(jump); }, S, $, hero, hint, sfx, burst, save, thumb, bubble, putTag, addStars, modal, project, groundAt, cam, turn, goto, jump, petBtn, village: V, world: () => world, sheet: () => sheet, homeA: () => homeA, trick: a => TW.trick(a), radius: () => HR, ray: e => { ray.setFromCamera({ x: e.clientX / W * 2 - 1, y: 1 - e.clientY / H * 2 }, cam); return ray.ray; } });
const B = makeBugs({ hush: () => !!TW.hello.left, S, $, hero, hint, sfx, burst, save, thumb, bubble, putTag, addStars, quest, world: () => world });
const INDOORS = { nextSong: () => SH.nextSong(), songName: id => SH.title(id), S, $, hero, hint, sfx, burst, save, icon, thumb, modal, input, project, groundAt, cam, sun, fall, Clay, G3, turn, goto, jump, bubble, putTag, addStars, pay, draw, foot, openSheet, closeSheet, addAnimal, drawAnimal, moveHero, loaded, need, world: () => world, sheet: () => sheet, exit: () => goOut(), ray: e => { ray.setFromCamera({ x: e.clientX / W * 2 - 1, y: 1 - e.clientY / H * 2 }, cam); return ray.ray; } }, HS = makeHouse(INDOORS);
const NE = makeNest({ ...INDOORS, renderer, scene, flash, enter: () => flash(startNest), home: () => HS.ensure(), did: (t, n) => TW.did(t, n), prize: k => winDeco(k), nameOf: k => S.names[k] || ANIMALS[k].name, kin: () => Object.keys(S.dex).filter(k => ANIMALS[k]) }), DR = makeHouse({ ...INDOORS, job: NE.J }); NE.house = DR;
LOOK.unseen = () => [land.m, fall, LOOK.motes.p];
const MU = makeMuseum({ look: LOOK, S, $, hero, hint, sfx, burst, save, icon, thumb, modal, input, project, groundAt, cam, sun, fall, scene, renderer, G3, turn, goto, jump, bubble, putTag, addStars, addAnimal, drawAnimal, moveHero, loaded, need, free: freeBones, did: (t, n) => TW.did(t, n), prize: k => winDeco(k), dex: k => { dexTab = k; openSheet('dex'); }, world: () => world, sheet: () => sheet, exit: () => goOut(), ray: e => { ray.setFromCamera({ x: e.clientX / W * 2 - 1, y: 1 - e.clientY / H * 2 }, cam); return ray.ray; } }); let IN = HS;
const FA = makeFashion({ look: LOOK, S, $, hero, cam, hint, sfx, burst, save, icon, thumb, modal, project, turn, jump, sun, fall, scene, renderer, G3, bubble, putTag, addStars, addAnimal, drawAnimal, loaded, need, files, slotOf, owned, colsOf, pic, cost, pay, TABS, flash, snapCam, free: freeBones, costume: L => { costume = L && { ...L }; dress(); }, lazy: e => V.lazy(e), did: (t, n) => TW.did(t, n), prize: k => winDeco(k), world: () => world, sheet: () => sheet, exit: () => goOut(), ray: e => { ray.setFromCamera({ x: e.clientX / W * 2 - 1, y: 1 - e.clientY / H * 2 }, cam); return ray.ray; } });
const winDeco = k => { S.gift[DECOS[k][3]] = 1; S.store[k] = (S.store[k] || 0) + 1; S.fresh[k] = 1; return DECOS[k][0]; };
const TW = makeTown({ look: LOOK, /* 조개 바닷가의 큰 소라: 조개 도감을 편다 */ shells: () => { dexTab = 'shell'; openSheet('dex'); }, /* 누른 곳으로 걸어갈 때 비켜 가야 할 것: 비밀 물건과 오늘의 사건을 들고 온 친구 */ blocks: () => [...X.solid, ...DY.solid()], wings: () => { tab = 'back'; openSheet('closet'); draw(); }, museum: () => flash(startMuse), flash: f => flash(f), snapCam: () => snapCam(), fashion: () => flash(startFash), petLook, dressPet, dressKid: (k, name, done) => petSheet(k, null, { name, done }), nest: NE, free: freeBones, dress, pic, quest, wear: L => need(files({ ...S.look, ...L })), tune: () => setTune(), hush: v => { TW.quiet = v; v ? music(-1) : setTune(); }, fast: () => ST.fast, big: () => ST.big, S, $, hero, hint, sfx, burst, splash, drip, icon, modal, input, turn, goto, jump, addAnimal, drawAnimal, bubble, putTag, project, groundAt, G3, scatter, season: () => seasonNow(S), home: () => HOME, den: () => HS.ensure(), hemi, aim: at => { sunAt = at; }, puffs: v => { if (wisps.on !== v) wisps.show(v); }, hills: () => HOME.hills || [], out: () => HOME.out, reseason: () => go(() => startHome(), 'home', tr('계절이 바뀌고 있어요')), treeKinds: () => (HOME.back || HOME.trees.slice(0, 3)).map(t => G3('t' + t, () => TREES[t]().build())), thumb, addStars, save, ADV, END, openSheet, loaded, need, renderer, scene, sun, cam, village: V, world: () => world, homeA: () => homeA, arrived: () => arrive, caller: () => DY.a ? [DY.a] : [], sheet: () => sheet, solo: () => sheet === 'closet' || sheet === 'pet', sunAt: () => sunAt, calm: () => sheet === null && $('fade').classList.contains('off') && $('modal').hidden, nameOf: k => S.names[k] || ANIMALS[k].name, kin: () => Object.keys(S.dex).filter(k => ANIMALS[k]), adv: advCard, end: endCard, quiet: () => !$('modal').hidden, prize: k => winDeco(k), ray: e => { ray.setFromCamera({ x: e.clientX / W * 2 - 1, y: 1 - e.clientY / H * 2 }, cam); return ray.ray; } });
dress(); soundUi(); addStars(0); startHome(); cover(); early(); window.BOOT?.stage?.(2); requestAnimationFrame(frame); Promise.race([ready(), new Promise(k => setTimeout(k, 6000))]).then(() => { window.BOOT?.stage?.(3); return settled(3200); }).catch(e => { console.error(e); if (window.BOOT) window.BOOT.note = 'warm: ' + String(e?.message || e).slice(0, 80); }).then(() => requestAnimationFrame(() => requestAnimationFrame(() => { window.BOOT?.end?.(); $('fade').classList.add('off'); }))).then(() => { dareOpen(performance.getEntriesByType?.('navigation')[0]?.type !== 'navigate'); askKana(); return behind(); });
/* 일본어로 처음 온 사람에게는 히라가나와 한자 가운데 읽기 편한 것을 고르게 한다 */
function askKana() { if (!kana || lang() !== 'ja' || !$('modal').hidden) return; modal(`<h2>もじを えらんでね</h2><div class="kana"><button class="btn soft" data-k="ja"><b>ひらがな</b><small>もりの むらへ ようこそ！</small></button><button class="btn soft" data-k="jk"><b>漢字</b><small>森の村へようこそ！</small></button></div><p>あとから ${icon('globe')} で かえられるよ</p>`, async k => { await pickLang(k); if (k !== 'ja' && mode === 'home') startHome(); }); }
/* 첫 화면에는 주인공만 있으면 되니, 동물과 옷은 집에서 노는 동안 뒤에서 셋씩 받아 둔다 */
async function behind() {
  const rest = () => new Promise(k => window.requestIdleCallback ? requestIdleCallback(k, { timeout: 400 }) : setTimeout(k, 60)), all = async L => { L = [...L]; await Promise.all([0, 1, 2].map(async () => { while (L.length) { const k = L.shift(); await need([k]); tex(k, 1); /* 받아만 둔다 */ await rest(); } })); };
  await all(new Set([...STAGES[Math.min(4, S.open - 1)].animals, 'cloud_bad', 'cloud_good', 'tree', ...CAST])); keepOffline(); if (!navigator.connection?.saveData) await all(Object.values(PIC));
}
function keepOffline() { if ('serviceWorker' in navigator && location.protocol === 'https:' && location.hostname.endsWith('github.io')) navigator.serviceWorker.register('sw.js').catch(() => {}); }
const later = f => (...a) => loaded(CAST) ? f(...a) : need(CAST).then(() => f(...a)); window.__game = { get mode() { return mode; }, get peer() { return peer; }, splash, drip, FX, PACE, SHADE, ECO, get PK() { return PK; }, LOOK, nook, MISS, taleScene: later(taleScene), tale2: later(tale2), taleBook, pal, need, loaded, CAST, setLang, get G() { return G; }, get A() { return A; }, get DY() { return DY; }, get AV() { return AV; }, ADV, startAdv: later(startAdv), startEnd: later(startEnd), END, get duel() { return duel; }, duelCard, get dare() { return dare; }, dareCard, dareIn, go, dress, body, V, B, BUGS, META, get paused() { return paused; }, S, hero, input, keys, startStage: later(startStage), startHome, openSheet, closeSheet, ST, SP, PACKS, HOUSES, RIDES, TRAILS, tryItem, equip, update, paint, addStars, thumb, renderer, cam, startRoom: later(startRoom), startMuse: later(startMuse), MU, startFash: later(startFash), FA, startNest: later(startNest), NE, DR, pj: project, HS, enterDream, leaveDream, useItem, gridGo, dreamHelp, dreamTap, X, TW, SECRETS, PETS, petSheet, get homeA() { return homeA; }, get homeWood() { return wood?.trees; }, get homeFlowers() { return wood?.flowers; }, get muse() { return muse; }, get sheet() { return sheet; }, fast(v) { __fast = v; } };
