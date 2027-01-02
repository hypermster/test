// 바깥 땅 (v117): 옛 마을 둘레 밖으로 넓힌 땅. 북동쪽 조개 바닷가, 북서쪽 바람 들판, 남동쪽 꿀벌 꽃밭, 남서쪽 수정 숲
import * as THREE from '../vendor/three.module.min.js';
import { MAT } from '../models.js';
import { tr } from '../lang.js';
import { water, sheet } from '../lands.js';
import { block } from './art.js';
import { geoOf, SPROUT, LANDCOL } from './wildart.js';
import { makeShore } from './wildsea.js';
import { makeGrove } from './wildgem.js';
import { makeField } from './wildwind.js';
import { makeGarden } from './wildbee.js';
const { sin, cos, hypot, max } = Math;
/* 마음 새싹이 한 뼘씩 자라는 데 드는 것: 주운 조개 수, 따라 한 메아리 마디, 해낸 바람개비 단계, 해낸 꽃밭 단계 */
export const GROW = { sea: [3, 8, 15, 24], gem: [3, 4, 5, 7], wind: [1, 2, 3, 4], bee: [1, 2, 3, 4] }, LANDS = ['sea', 'gem', 'wind', 'bee'];
/* 마음 꽃이 피면 받는 선물 */ const GIFT = { sea: 'w_conch', gem: 'w_gem', wind: 'w_mill', bee: 'w_hive' };

/* 바다: 물가를 따라 띠를 두르고 먼바다까지 넓힌다. shore = 물가에서 물속으로 들어간 거리(미터, 뭍 쪽은 −).
   빛깔은 얕은 곳의 모래빛 → 옥빛 → 깊은 파랑으로 가고, 물가에는 흰 거품이 밀려왔다 물러난다 */
function seaMesh(sea, look) {
  const n = 110, S = [-1.3, 0, .5, 1.2, 2.5, 5, 9, 14, 24, 45, 90], p = [], s = [], N = [], I = [], m = S.length;
  for (let i = 0; i <= n; i++) { const a = sea.a0 + (sea.a1 - sea.a0) * i / n, e = sea.edge(a); for (const k of S) { const d = e - k; p.push(sea.x + sin(a) * d, 0, sea.z + cos(a) * d); s.push(k); N.push(0, 1, 0); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = sheet(p, s, N, I); let q;
  if (look && !look.bad) {
    q = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, depthWrite: false }); q.defines = { G_WATER: '', G_SEA: '' };
    q.onBeforeCompile = sh => look.water.dress(sh, { head: 'attribute float shore;varying float vD;', put: 'vD=shore;', pre: 'varying float vD;', d0: '1.-clamp(vD/13.,0.,1.)',
      ramp: 'w=mix(vec3(.012,.30,.52),vec3(.03,.55,.68),smoothstep(.08,.6,d1));w=mix(w,vec3(.25,.82,.78),smoothstep(.48,.86,d1));w=mix(w,vec3(.88,.90,.68),smoothstep(.84,1.,d1)*.9);w*=.94+.12*sin(p.x*.31+sin(p.y*.23+uT*.12)*2.);',
      top: 'float ti=uT,sd=vD+.30*sin(ti*.9+p.x*.33+p.y*.27)+.09*sin(ti*1.7+p.x*1.1),fo=smoothstep(.36,.1,sd),wl=smoothstep(.1,.0,abs(fract(sd*.34+ti*.14+.07*sin(p.x*.8+p.y*.6))-.5)-.02)*smoothstep(7.5,1.5,sd)*smoothstep(.15,.6,sin(p.x*1.3-p.y*1.1+ti*.4)*.5+.5);w=mix(w,vec3(.96,1.,1.),clamp(fo*.9+wl*.55,0.,1.));diffuseColor.a*=smoothstep(-.05,.16,sd);' });
  } else q = water('sea', ['#9be6e2', '#2fa3d8', '#ffffff']);
  const o = new THREE.Mesh(g, q); o.receiveShadow = true; o.userData.own = true; o.renderOrder = 1; o.position.y = .04; return o;
}

export function makeWild(c) {
  const { S, hero, sfx, burst, hint } = c, D = { sea: 999, gem: 999, wind: 999, bee: 999 };
  /* 적어 두는 것: sh 조개마다 주운 수, n 주운 조개 모두, echo 메아리 최고 마디, wind·bee 해낸 단계, st 새싹이 자란 만큼, all 네 꽃이 다 핌 (1 선물 받음, 2 알림도 봄) */
  const sv = () => (S.wild?.sh ? S.wild : S.wild = { sh: {}, n: 0, echo: 0, wind: 0, bee: 0, st: {} });
  let sea = null, wave = null, wet = 0, stepT = 0, live = false, T = 0, here = null, jobs = [], jobT = 0, keep = [], sprouts = [], gotT = 0, later = null, allT = 0, playT = 0;
  const flush = k => { for (let i = 0; i < jobs.length;) if (jobs[i][0] === k) jobs.splice(i, 1)[0][1](); else i++; };
  const sproutGeo = (k, st) => geoOf('sprout_' + k + st, b => SPROUT(b, st, ...LANDCOL[k]), 0);
  /* 네 땅이 같이 쓰는 것 */
  const U = {
    c, sv, D, get T() { return T; }, get live() { return live; },
    /* 모양 짓기는 조금씩 나눠서 한다 (마을이 켜지는 시간을 늘리지 않으려고). 주인공이 가까이 오면 남은 것을 한꺼번에 끝낸다 */
    job: (k, f) => jobs.push([k, f]), need: flush,
    put: (g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = cast; return c.add(o); },
    /* 늘 서 있는 풍경 한 덩어리: 멀어지면 가볍게 그린다 */
    still: (L, far = .13, m = MAT.soft) => c.lod(c.add(block(L, far, m))),
    /* 자리를 지키는 친구: 가까이 올 때에야 불러온다 (다른 가게 지기가 이 친구를 기다리지 않게) */
    keeper: (k, kind, look, x, z, face, lines) => { c.hard.push({ x, z, r: .5 }); keep.push({ k, kind, look, x, z, face, lines, on: 0 }); },
    /* 화면 위쪽의 「찾았어요」 쪽지 */
    toast: (src, small, big, n) => { c.$('msg').classList.add('off'); const e = c.$('got'); e.innerHTML = `<img alt="" src="${src}"><p><small>${small}</small><b>${big}</b></p>` + (n ? `<i><svg><use href="#i-star"/></svg>${n}</i>` : ''); e.hidden = false; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); clearTimeout(gotT); gotT = setTimeout(() => { e.hidden = true; }, 2800); },
    /* 「찾았어요」 쪽지와 새싹이 끝난 다음에 띄울 안내 (같은 자리에 겹쳐 뜨지 않게). 너무 오래 못 띄우면 버린다 */
    after: (s, sec = 4) => { later = [s, sec, 25]; },
    /* 놀이 알림판: 화면 위쪽의 쪽지에 가려지는 동안은 숨긴다 (낮은 화면) */
    tag: (d, x, y, z, show = true) => { c.putTag(d, x, y, z, show); const g = c.$('got'); if (d.hidden || g.hidden) return; const a = d.getBoundingClientRect(), b = g.getBoundingClientRect(); if (a.top < b.bottom + 4 && a.bottom > b.top && a.left < b.right && a.right > b.left) d.hidden = true; },
    sprout: (k, x, z, quiet) => { const q = { k, x, z, st: sv().st[k] || 0, a: -1, w: .6, m: null, quiet }; sprouts.push(q); c.hard.push({ x, z, r: .34 }); c.place({ id: 'sp_' + k, x, z: z + 1, r: 1.45, tx: x, tz: z, h: 1.1, name: '마음 새싹', label: '새싹 살펴보기', icon: 'heart', quiet, run: () => peek(q) }); U.job(k, () => { q.m = U.put(sproutGeo(k, q.st), MAT.food, x, 0, z); }); return q; },
  };
  const lands = [makeShore(U), makeGrove(U), makeField(U), makeGarden(U)];
  const worth = k => { const v = sv(); return k === 'sea' ? v.n : k === 'gem' ? v.echo : v[k] || 0; }, want = k => GROW[k].filter(n => worth(k) >= n).length;
  /* 새싹을 살펴보면 무엇을 하면 자라는지 알려 준다 */
  function peek(q) {
    sfx.pop(); burst(q.x, .8 + q.st * .2, q.z, 5, 'heart', [LANDCOL[q.k][0], '#ffffff'], 2.2, .16); if (q.st >= 4) return hint(tr('마음 꽃이 활짝 피었어요!'), 3);
    const n = GROW[q.k][q.st]; hint(q.k === 'sea' ? tr('조개를 {0}개 더 주우면 새싹이 자라요.', max(1, n - sv().n)) : q.k === 'gem' ? tr('메아리 놀이에서 {0}마디를 따라 하면 새싹이 자라요.', n) : q.k === 'wind' ? tr('바람개비 놀이 {0}단계를 해내면 새싹이 자라요.', n) : tr('꽃 짝 맞추기 {0}단계를 해내면 새싹이 자라요.', n), 4);
  }
  /* 마음 꽃이 피었다: 그 땅의 선물을 준다. 네 곳이 다 피면 「마음 꽃」까지 */
  function bloom(q) {
    const v = sv(), name = c.prize(GIFT[q.k]); c.addStars(30); sfx.bloom(); hero.cheer = 1.6; burst(q.x, 1.7, q.z, 22, 'flower', undefined, 3.6);
    U.toast(c.thumb('d', GIFT[q.k]), tr('{0}의 마음 꽃이 피었어요!', tr(c.nameAt(q.k))), tr('선물 「{0}」', tr(name)), 30);
    if (!v.all && LANDS.every(k => v.st[k] >= 4)) { v.all = 1; c.prize('w_heart'); c.addStars(60); allT = 3.2; }
    c.save();
  }
  function tellAll() { sfx.win(); sv().all = 2; c.save(); c.modal(`<img alt="" src="${c.thumb('d', 'w_heart')}"><h2>${tr('마음 꽃이 모두 피었어요!')}</h2><p>${tr('바깥 땅 네 곳의 마음 새싹을 모두 꽃피웠어요. 선물 「{0}」! 별도 {1}개 받았어요.', tr('마음 꽃'), 60)}</p><button class="btn" data-k="ok">${tr('좋아요')}</button>`, () => { }); }
  function growStep(dt) {
    for (const q of sprouts) {
      if (!q.m) continue; const d = hypot(hero.x - q.x, hero.z - q.z); q.m.visible = d < 48; if (d > 48) continue;
      /* 쪽지가 떠 있는 동안은 기다렸다가 자란다 (꽃이 필 때의 쪽지가 앞의 쪽지를 덮지 않게) */
      if (q.a < 0) { if (d < 14 && (q.w -= dt) < 0 && want(q.k) > q.st && c.calm() && c.$('got').hidden) q.a = 0; }
      else {
        const a0 = q.a; q.a += dt / 1.1;
        if (a0 < .35 && q.a >= .35) { q.st++; sv().st[q.k] = q.st; q.m.geometry = sproutGeo(q.k, q.st); burst(q.x, .5 + q.st * .3, q.z, 10, 'heart', [LANDCOL[q.k][0], '#ffffff'], 2.8, .17); if (q.st >= 4) bloom(q); else { sfx.friend(q.st * 2); c.save(); } }
        const u = q.a; q.m.scale.setScalar(u >= 1 ? 1 : u < .35 ? 1 - u / .35 * .7 : u < .7 ? .3 + (u - .35) / .35 * .92 : 1.22 - (u - .7) / .3 * .22); if (u >= 1) { q.a = -1; q.w = 1.3; }
      }
      /* 바람에 살랑 */ q.m.rotation.z = q.st ? sin(T * 1.7 + q.x) * .03 : 0;
    }
  }
  function start() {
    sea = c.sea; wet = 0; stepT = 0; live = true; here = c.world(); jobs = []; jobT = .4; keep = []; sprouts = []; later = null; playT = 0; /* 지난번에 알림을 못 보고 나갔으면 이번에 띄운다 */ allT = sv().all === 1 ? 4 : 0; for (const k of LANDS) D[k] = 999; wave = c.add(seaMesh(sea, c.look));
    for (const m of lands) m.start();
  }
  /* 바다에는 발목까지만: 그보다 깊이 들어가면 물가 쪽으로 되밀린다 */
  const DEEP = -1.1;
  function fix() { if (!sea) return; const d = sea.at(hero.x, hero.z); if (d < DEEP) { const l = hypot(hero.x - sea.x, hero.z - sea.z) || 1, k = (DEEP - d) / l; hero.x += (hero.x - sea.x) * k; hero.z += (hero.z - sea.z) * k; } for (const m of lands) m.fix?.(); }
  function step(dt, t, open) {
    if (!sea) return; T = t; const d = sea.at(hero.x, hero.z); wet = d < .15 ? 1 : 0;
    /* 물에 발을 담그고 걸으면 찰박찰박 물결이 퍼진다 */
    if (wet && hero.sp > .6 && (stepT -= dt) < 0) { stepT = .3; c.look?.water?.ring(hero.x, hero.z, .34); }
    for (const k of LANDS) D[k] = hypot(hero.x - c.at[k][0], hero.z - c.at[k][1]);
    /* 주인공이 있는 땅에서 놀이가 한창이면 3초 동안 "놀이 중": 바람개비 한 바퀴와 다음 바퀴 사이의 짧은 틈도 잇는다. 하다 말고 떠나면 (12 m 밖) 곧 풀린다 */
    if (sprouts.some(q => D[q.k] < 12 && q.quiet?.())) playT = 3; else if (playT > 0) playT -= dt;
    /* 풍경은 한 장면에 조금씩 짓는다: 가까운 땅부터, 한 번에 몇 ms까지만. 바로 옆이면 남은 것을 한꺼번에 */
    if (jobs.length) { let k = jobs[0][0], kd = 1e9; for (const q of LANDS) if (D[q] < kd && jobs.some(j => j[0] === q)) { kd = D[q]; k = q; } if (kd < 24) flush(k); else if ((jobT -= dt) < 0) { const t0 = performance.now(), lim = kd < 44 ? 9 : 4; do jobs.splice(jobs.findIndex(j => j[0] === k), 1)[0][1](); while (jobs.some(j => j[0] === k) && performance.now() - t0 < lim); } }
    for (const q of keep) if (!q.on && hypot(hero.x - q.x, hero.z - q.z) < 58) { q.on = 1; const w0 = here, come = () => { if (!live || c.world() !== w0) return; const a = c.addAnimal(q.kind, q.x, q.z, { look: q.look }); a.a = a.face = q.face; a.tag = c.bubble(''); a.tag.classList.add('talk'); a.say = 0; a.L = q.lines; a.line = Math.random() * a.L.length | 0; a.job = q.k; c.crew().push(a); }; c.loaded([q.kind]) ? come() : c.need([q.kind]).then(come); }
    for (const m of lands) m.step(dt, t, open);
    growStep(dt);
    /* 네 꽃이 다 핀 알림: 꽃 쪽지가 사라지고 화면이 한가할 때 */
    if (allT > 0 && (allT -= dt) <= 0) { if (c.calm() && c.$('got').hidden) tellAll(); else allT = .25; }
    if (later) { if ((later[2] -= dt) < 0) later = null; else if (allT <= 0 && c.$('got').hidden && c.calm() && !sprouts.some(q => q.a >= 0 || q.m && hypot(hero.x - q.x, hero.z - q.z) < 14 && want(q.k) > q.st)) { hint(later[0], later[1]); later = null; } }
  }
  const near = () => { if (c.flying()) return null; for (const m of lands) { const q = m.near?.(); if (q) return q; } return null; };
  function tap(e) { if (!live || c.flying() || c.others()) return false; for (const m of lands) if (m.tap?.(e)) return true; return false; }
  function stop() { live = false; sea = null; wave = null; jobs = []; keep = []; sprouts = []; later = null; allT = 0; for (const m of lands) m.stop?.(); }
  const wild = { start, step, stop, fix, near, tap, get wet() { return wet; }, get wave() { return wave; }, get left() { return jobs.length; }, get sprouts() { return sprouts; }, /* 새 땅에서 놀이가 한창인가: 그동안에는 별똥별 같은 장면이 끼어들지 않는다 */ get playing() { return playT > 0; }, want, all: () => { for (const k of LANDS) flush(k); } };
  for (const m of lands) wild[m.k] = m;
  return wild;
}
