// 고른 박자: 화면이 부르는 때를 재서 한 장면에 흐를 시간을 고르게 정하고, 휴대폰이 따라오지 못하면 그림을 가볍게 하거나 두 번에 한 번씩 고르게 그린다.
// 단계는 놀면서 진짜로 늦는 장면을 세어서 고른다.
//  · 막 뒤에서 몇 장면 그려 보고 재는 것은 그만두었다. 휴대폰의 그림 칩은 일이 없으면 힘을 아껴 천천히 돌기 때문에, 쉬다가 잠깐 재면 가장 빠른 휴대폰도
//    느리다고 나온다 (진짜 휴대폰에서 가장 좋은 그림 칩이 맨 아래 단계에 묶여 있었다). 처음에는 그림 칩의 이름으로 넘겨짚고 (look/index.js), 그다음은 아래처럼 한다.
//  · 벅차다 (요 2초 동안 열 장면에 넷 넘게 늦는다): 모자란 만큼 바로 내린다.
//  · 어쩌다 늦는 것이 이어진다: 한 칸 내려 보고 10초를 지켜본다. 눈에 띄게 줄면 그대로 가고, 줄지 않으면 그림 탓이 아니므로 도로 올린 다음
//    그만큼은 이 휴대폰의 버릇(noise)으로 쳐서 그 때문에 다시 내리지 않는다. 힘을 아끼는 그림 칩은 그림이 가벼워져도 똑같이 가끔 늦는다.
//  · 10초쯤 매끈하면 한 칸 올려 보고 7초를 지켜본다. 자주 늦으면 도로 내리고, 그 단계는 점점 더 오래 쉬었다가 다시 해 본다.
//  · 마을과 모험은 무게가 많이 달라서, 곳마다 잘 돌던 단계를 따로 외워 두고 막 뒤에서 맞춘다 (place).
const { min, max, abs, round, floor, exp } = Math, RATES = [144, 120, 90, 75, 60, 50, 40, 30];
const ones = v => { let k = 0; for (; v; v &= v - 1) k++; return k; };
const snapRate = v => { let b = v, d = .07; for (const r of RATES) { const e = abs(v * r - 1); if (e < d) { d = e; b = 1 / r; } } return b; };

// 그림 단계 아홉 가지: [그림(3 = 모두, 2 = 물에 비침 빼고, 1 = 틈새 그늘·번지는 빛 없이 색 보정만, 0 = 아주 가볍게), 해상도, 풀, 그림자(1 = 부드럽게, 2 = 가볍게, 0 = 없음),
//  먼 것을 성기게 바꾸는 거리(1 = 그대로), 겉면의 결(0 = 그리기, 1 = 결 그림은 빼기)]
const LOOKS = [[3, 9, 1, 1, 1, 0], [2, 9, 1, 1, 1, 0], [2, 1.65, 1, 1, .9, 0], [2, 1.65, .8, 1, .8, 1], [2, 1.35, .8, 1, .7, 1], [1, 1.35, .6, 1, .65, 1], [1, 1.15, .5, 2, .55, 1], [1, 1, .4, 2, .5, 1], [0, 1, .3, 0, .45, 1]];
// 그리는 단계: [그림, 해상도, 풀, 그림자, 쉬는 박자, 먼 것, 결]. 앞의 일곱 칸은 화면이 부를 때마다 그리고, 뒤의 다섯 칸(HALF부터)은 두 번에 한 번만 그린다.
// 해상도를 한참 낮춰 가며 매번 그리는 것보다, 예쁜 그림을 두 번에 한 번 고르게 그리는 쪽이 보기 좋다. 그래서 두 번에 한 번으로 넘어갈 때는 그림이 다시 좋아진다
const put = (L, half) => [L[0], L[1], L[2], L[3], half, L[4], L[5]];
export const HALF = 7, STEPS = [...LOOKS.slice(0, HALF).map(L => put(L, 0)), ...LOOKS.slice(4).map(L => put(L, 1))];

export function makePace({ set, at = 0, quiet = false, first = () => false, note = () => { } }) {
  const R = new Float32Array(48), I = [], END = STEPS.length - 1, LOG = [], MEM = new Map(), fresh = () => STEPS.map(() => [0, 45]);      // 단계마다 [이때까지는 올라가지 않는다, 다음에 쉴 시간]
  let n = 0, V = 1 / 60, V0 = 0, prev = 0, drawn = 0, debt = 0, every = 1, step = at, late = 0, slow = 0, over = 1, seen = 0, busy = 0, calm = 0, wait = 1.5, near = 0, clock = 0, spot = '', B = fresh();
  let noise = 0, up = 0, down = null, lull = 0, gap = 30, sec = 0, bins = 0, fell = null;      // noise = 그림과 상관없이 늦는 비율, up = 올려 보고 지켜보는 남은 시간, down = 내려 보는 중 { from, rate, left }, lull = 이때까지는 내려 보지 않는다, fell = 벅차서 내려온 일 { top 처음 있던 단계, tries, rested 내려와서 한참 괜찮았다 }
  const base = () => max(1, floor(1 / 60 / V + .3)), per = k => V > .03 ? 1 : base() * (STEPS[k][4] ? 2 : 1), beat = () => { every = per(step); };
  /* how = 놀이 중에 바꿀 때 그림이 스르르 넘어가게 알려 준다 ('soft'). 막 뒤에서는 비워 둔다 (바로 바뀐다). why = 까닭 한 글자 (?speed 화면에 적는다) */
  const go = (k, how, why) => { k = max(0, min(END, k)); if (why) { LOG.push(`${why}${step}>${k}@${round(clock)}s:${round(late * 100)}/${round(slow * 100)}`); if (LOG.length > 6) LOG.shift(); } step = k; late = slow = seen = calm = bins = 0; over = 1; wait = .8; beat(); set(STEPS[step], step, how); if (why !== 'u' && why !== 't') note(step); };      /* note = 해 보는 중이 아니라 자리 잡은 단계 (다음에 열 때 여기서 시작하라고 적어 둔다) */
  /* 이 단계는 벅찼다: 한동안 올라오지 않는다. 또 그러면 더 오래 쉰다 */
  const shy = k => { B[k][0] = clock + B[k][1]; B[k][1] = min(1200, B[k][1] * 3); };
  /* 지금까지 센 것으로 어림한 늦는 비율 (센 지 얼마 안 됐으면 그만큼 키워 본다) */
  const est = () => slow / max(.2, 1 - exp(-seen / 8));
  // 그리느라 늦어진 것과 화면이 본디 느린 것을 헷갈리지 않게, 달리는 동안에는 더 빨라진 것만 받아들인다. 느려진 것은 막 뒤에서 다시 잴 때 안다
  function rate() { let m = 0; for (const v of R) m += v / 48; const q = snapRate(m); if (q < V * .85) { V = q; beat(); } }
  const me = {
    get V() { return V; }, get every() { return every; }, get step() { return step; }, get late() { return late; }, get slow() { return slow; }, get over() { return over; }, get busy() { return busy; }, get idle() { return V0; }, get noise() { return noise; }, get log() { return LOG; }, get clock() { return clock; },
    /* 지금 하는 일: 'up' = 올려 보는 중, 'down' = 내려 보는 중 */ get state() { return up > 0 ? 'up' : down ? 'down' : ''; },
    // 시험과 어른의 선택: 이 단계로 바로 간다
    go(k, how) { up = 0; down = fell = null; go(k, how); },
    // 막 뒤에서 아무것도 그리지 않는 동안 화면이 부르는 박자를 재 둔다 (절전 모드인지 알 수 있다)
    rest(now) { const r = now - (near || now); near = now; if (r > .004 && r < .05) { I.push(r); if (I.length > 40) I.shift(); if (I.length > 11) { V0 = snapRate([...I].sort((a, b) => a - b)[I.length >> 2]); if (V0 !== V) { V = V0; beat(); } } } },
    // 막이 내려오거나 화면 크기가 바뀔 때: 지금까지 센 것을 잊는다. 막이 열리고 처음 잠깐은 세지 않는다 (처음 보는 것을 그림 칩에 올리느라 늦는다)
    clear() { near = 0; I.length = 0; late = slow = seen = calm = bins = 0; over = 1; wait = 1.5; },
    // 막 뒤에서 새 곳에 들어설 때: 지난번에 이곳에서 잘 돌던 단계로 맞춘다. 처음 온 곳은 지금 단계에서 시작한다
    place(key) {
      if (spot) MEM.set(spot, { step: down ? down.from : up > 0 ? min(END, step + 1) : step, B }); spot = key; up = 0; down = fell = null;
      const m = MEM.get(key); B = m ? m.B : fresh(); if (!quiet && m && m.step !== step) go(m.step, undefined, 'p'); me.clear(); return step;
    },
    // 화면이 부를 때마다: 이번에 흐를 시간(초). 쉬는 박자면 -1
    tick(now) {
      const r = now - prev; prev = now; if (r > .004 && r < .1) { R[n++ % 48] = r; if (n > 47 && n % 24 === 0) rate(); }
      const raw = now - drawn; if (every > 1 && raw < (every - .5) * V && raw >= 0) return -1; drawn = now; me.raw = raw; if (raw > .5 || raw < 0) { debt = 0; return min(.05, max(0, raw)); }
      const beatT = every * V, k = max(1, round(raw / V)), even = k * V; let d = abs(raw - even) < .32 * V ? even : raw; debt = max(-.03, min(.05, debt + raw - d));      // 부르는 때가 조금씩 흔들리는 것은 걸음에 옮기지 않는다
      if (d > beatT * 2.2) { const cut = min(.05, d) - beatT * 2; debt = min(.05, debt + max(0, cut)); d = beatT * 2; }                                         // 어쩌다 한 번 크게 멈추면 한꺼번에 뛰지 않고 몇 장면에 나누어 따라간다
      const pay = max(-.12 * d, min(.3 * d, debt * .22)); debt -= pay; return min(.05, d + pay);
    },
    // 한 장면을 그린 뒤: cpu = 계산에 든 시간(초), fair = 이 장면으로 그림의 무게를 따져도 되는지 (창을 열어 작은 그림을 그리는 동안처럼 그림과 상관없이 늦는 때는 세지 않는다)
    judge(cpu, fair = true) {
      const T = every * V, raw = me.raw; if (!(raw < .5)) { wait = max(wait, 1); return; } /* 다른 앱에 갔다 온 뒤 잠깐은 세지 않는다 */ busy += (cpu - busy) * .04; clock += raw; if (!fair) { wait = max(wait, .6); return; } if (wait > 0) { wait -= raw; return; }
      // late = 요 2초쯤, slow = 요 8초쯤 동안 늦은 장면의 비율, over = 한 장면이 제 몫의 몇 배나 걸리는지. 어쩌다 한 번 길게 멈춘 장면도 한 장면으로만 센다 (w)
      const bad = raw > T + .5 * V ? 1 : 0, w = min(raw, 3 * T), a = 1 - exp(-w / 2); late += (bad - late) * a; slow += (bad - slow) * (1 - exp(-w / 8)); over += (min(4, raw / T) - over) * a; seen += w; noise *= exp(-raw / 3600);
      if ((sec += w) >= 1) { sec -= 1; bins = bins << 1 & 255; } if (bad) bins |= 1;          /* bins = 요 8초를 1초씩 나눠, 늦은 장면이 있던 초 */
      if (quiet) return; const lim = max(.05, noise * 1.6 + .01);          /* 이보다 자주 늦으면 그림이 무거운지 알아본다 */
      calm = late < lim * 2 && slow < lim ? calm + w : 0; if (fell && calm > 8) fell.rested = 1;
      // hard = 벅차다 (2초 가까이 내리 늦는다. 1초 남짓 잠깐 몰아서 늦는 것은 넘어간다), mild = 어쩌다 늦는 것이 이어진다 (요 8초 가운데 5초 넘게, 초마다 늦은 장면이 있다)
      const hard = seen > 1 && late > .4 && (up > 0 || slow > max(.2, lim)), mild = !hard && !(up > 0) && !down && seen > 8 && slow > lim && ones(bins) > 4 && clock > lull;
      if (hard || mild) {
        if (first()) { me.clear(); return; }
        if (up > 0) { up = 0; shy(step); return go(step + 1, 'soft', 'b'); }                                               // 올려 보다가 벅차면 있던 데로만 돌아간다
        const r = est();
        if (fell && fell.rested && step > fell.top) {                                                                      // 내려왔는데도 한참 괜찮다가 또 그런다
          if (fell.tries > 1 || step >= END) { const top = fell.top; fell = down = null; noise = max(noise, min(.3, r * 1.3)); lull = clock + gap; gap = min(600, gap * 3); return go(top, 'soft', 'n'); }      /* 두 번 더 내려도 그러면 그림 탓이 아니다: 처음 있던 데로 돌아간다 */
          fell.tries++; fell.rested = 0;
        } else if (!fell || fell.rested) fell = { top: step, tries: 0, rested: 0 };
        if (step >= END) { if (mild) { noise = max(noise, min(.3, r)); lull = clock + 60; } late = slow = seen = 0; return; }      /* 더 내릴 데가 없다: 이 휴대폰의 버릇으로 친다 (그래야 위로 올라가 볼 수 있다) */
        const from = step; down = null;
        if (mild) { go(step + (r > .15 ? 2 : 1), 'soft', 't'); down = { from, rate: r, left: 10 }; return; }                 // 내려 보고 10초 동안 정말 줄어드는지 본다
        shy(step); return go(step < HALF ? busy > .75 * T || over > 2.6 ? HALF : min(HALF, step + (over > 1.45 ? 2 : 1)) : step + (over > 1.9 ? 3 : over > 1.45 ? 2 : 1), 'soft', 'd');      /* 모자란 만큼 내린다. 계산만으로도 벅차거나 몫의 세 배쯤 걸리면 바로 두 번에 한 번으로 */
      }
      if (up > 0) { if ((up -= raw) <= 0) { if (est() > lim) { shy(step); go(step + 1, 'soft', 'b'); } else note(step); } return; }                  // 올려 보는 중: 자주 늦으면 도로 내린다
      if (down) {                                                                                                          // 내려 보는 중: 줄지 않으면 그림 탓이 아니다. 도로 올리고 이 휴대폰의 버릇으로 친다
        if ((down.left -= raw) > 0) return; const d = down, now = est(); down = null;
        if (now > d.rate * .65) { noise = max(noise, min(.3, now)); lull = clock + gap; gap = min(600, gap * 3); if (fell && fell.top === d.from) fell = null; return go(d.from, 'soft', 'n'); }
        shy(d.from); gap = 30; note(step); return;
      }
      // 10초쯤 매끈했으면 한 칸 좋은 그림으로 올려 본다 (계산이 새 박자의 절반을 넘으면 올리지 않는다). 올려 본 것이 맞으면 곧 한 칸 더 올려 본다
      if (calm > 10 && step > 0 && clock > B[step - 1][0] && busy < .5 * per(step - 1) * V) { const c = calm - 7; go(step - 1, 'soft', 'u'); up = 7; calm = c; if (fell && step <= fell.top) fell = null; }
    },
  };
  beat(); return me;
}
