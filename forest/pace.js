// 고른 박자: 화면이 부르는 때를 재서 한 장면에 흐를 시간을 고르게 정하고, 휴대폰이 따라오지 못하면 그림을 가볍게 하거나 두 번에 한 번씩 고르게 그린다.
// 뚝뚝 끊겨 보이는 까닭은 느려서가 아니라 고르지 않아서다. 1초에 60장과 30장 사이를 오락가락하는 것보다 늘 30장이 훨씬 부드럽다.
// 그래서 놀면서 이 단계 저 단계를 해 보지 않는다. 막 뒤에서 몇 장면을 실제로 그려 걸린 시간을 재고, 넉넉히 맞는 단계를 골라 그대로 간다 (tune).
const { min, max, abs, round, floor } = Math, RATES = [144, 120, 90, 75, 60, 50, 40, 30];
const snapRate = v => { let b = v, d = .07; for (const r of RATES) { const e = abs(v * r - 1); if (e < d) { d = e; b = 1 / r; } } return b; };

// 그림 단계 아홉 가지: [그림(3 = 모두, 2 = 물에 비침 빼고, 1 = 틈새 그늘·번지는 빛 없이 색 보정만, 0 = 아주 가볍게), 해상도, 풀, 그림자(1 = 부드럽게, 2 = 가볍게, 0 = 없음),
//  먼 것을 성기게 바꾸는 거리(1 = 그대로), 겉면의 결(0 = 그리기, 1 = 결 그림은 빼기)]. 이 컴퓨터에서 재면 결 그림이 한 장면 값의 절반이다
const LOOKS = [[3, 9, 1, 1, 1, 0], [2, 9, 1, 1, 1, 0], [2, 1.65, 1, 1, .9, 0], [2, 1.65, .8, 1, .8, 1], [2, 1.35, .8, 1, .7, 1], [1, 1.35, .6, 1, .65, 1], [1, 1.15, .5, 2, .55, 1], [1, 1, .4, 2, .5, 1], [0, 1, .3, 0, .45, 1]];
// 그리는 단계: [그림, 해상도, 풀, 그림자, 쉬는 박자, 먼 것, 결]. 앞의 여섯 칸은 화면이 부를 때마다 그리고, 뒤의 여섯 칸(HALF부터)은 두 번에 한 번만 그린다.
// 해상도를 한참 낮춰 가며 매번 그리는 것보다, 예쁜 그림을 두 번에 한 번 고르게 그리는 쪽이 보기 좋다. 그래서 두 번에 한 번으로 넘어갈 때는 그림이 다시 좋아진다
const put = (L, half) => [L[0], L[1], L[2], L[3], half, L[4], L[5]];
export const HALF = 6, STEPS = [...LOOKS.slice(0, HALF).map(L => put(L, 0)), ...LOOKS.slice(3).map(L => put(L, 1))];
// 잰 시간이 한 장면 몫의 이만큼을 넘지 않아야 맞는다고 본다. 오래 놀면 휴대폰이 뜨거워져 느려지고, 더 무거운 곳도 지나가기 때문이다
const ROOM = .66;

export function makePace({ set, at = 0, quiet = false, first = () => false, note = () => { }, shot = null }) {
  const R = new Float32Array(48), I = []; let n = 0, V = 1 / 60, V0 = 0, prev = 0, drawn = 0, debt = 0, every = 1, step = at, late = 0, slow = 0, seen = 0, busy = 0, calm = 0, hold = 40, t = 0, near = 0, last = null;
  const base = () => max(1, floor(1 / 60 / V + .3)), beat = () => { every = base() * (STEPS[step][4] ? 2 : 1); if (V > .03) every = 1; };
  /* how = 놀이 중에 바꿀 때 그림이 스르르 넘어가게 알려 준다: 'soft' = 눈앞에서 바뀐다, 'try' = 재 보려고 잠깐 바꾼다. 막 뒤에서는 비워 둔다 (바로 바뀐다) */
  const go = (k, how) => { step = max(0, min(STEPS.length - 1, k)); late = slow = 0; seen = 0; beat(); set(STEPS[step], step, how); note(step); };
  // 그리느라 늦어진 것과 화면이 본디 느린 것을 헷갈리지 않게, 달리는 동안에는 더 빨라진 것만 받아들인다. 느려진 것은 막 뒤에서 다시 잴 때 안다
  function rate() { let m = 0; for (const v of R) m += v / 48; const q = snapRate(m); if (q < V * .85) { V = q; beat(); } }
  // 지금 단계로 몇 장면을 그려 보고 한 장면에 드는 시간을 어림한다: cpu = 계산, gpu = 그림 칩 (초). 처음 두 장은 새 크기에 맞추느라 느리므로 버린다.
  // shot() = [그리라고 시키는 데 든 시간, 그림 칩이 다 그릴 때까지, 다 그렸는지 물어보는 데만 드는 시간]
  function cost() {
    const L = []; let sum = 0; for (let i = 0; i < 5 && sum < .3; i++) { const r = shot(); if (!r) return null; if (i > 1) { L.push(r); sum += r[1]; } else if (i && r[1] > .35) { L.push(r); break; } }       /* 둘째 장도 이렇게 느리면 더 재지 않아도 안다 */
    const mid = k => { const S = L.map(r => r[k]).sort((a, b) => a - b), h = S.length >> 1; return S.length % 2 ? S[h] : (S[h - 1] + S[h]) / 2; }, cpu = mid(0), all = mid(1), ask = min(...L.map(r => r[2] || 0));
    return last = { step, cpu: cpu * 1.35, gpu: max(0, all - cpu * .5 - ask), T: every * V };       /* 놀 때는 계산(update)이 그리기의 삼분의 일쯤 더 든다 */
  }
  const load = c => max(c.cpu, c.gpu) / (c.T * ROOM);          // 1보다 작으면 맞는다
  const me = {
    get V() { return V; }, get every() { return every; }, get step() { return step; }, get late() { return late; }, get busy() { return busy; }, get slow() { return slow; }, get idle() { return V0; }, get last() { return last; }, go,
    // 막 뒤에서 아무것도 그리지 않는 동안 화면이 부르는 박자를 재 둔다 (절전 모드인지 알 수 있다)
    rest(now) { const r = now - (near || now); near = now; if (r > .004 && r < .05) { I.push(r); if (I.length > 40) I.shift(); if (I.length > 11) { V0 = snapRate([...I].sort((a, b) => a - b)[I.length >> 2]); if (V0 !== V) { V = V0; beat(); } } } },
    // 막이 내려오거나 화면 크기가 바뀔 때: 지금까지 센 것을 잊는다
    clear() { near = 0; I.length = 0; late = slow = seen = calm = 0; },
    // 막 뒤에서: 이곳을 실제로 그려 보고 넉넉히 맞는 가장 좋은 단계를 고른다. most = 재 보는 횟수
    tune(most = 4) {
      if (quiet || !shot) return step; const end = STEPS.length - 1; let k = step, fit = -1, over = -1, c = cost(); if (!c) return step;       /* fit = 맞는다고 잰 단계, over = 안 맞는다고 잰 단계 */
      try {
        for (; ;) {
          const l = load(c); let to;
          if (l <= 1) { fit = k; if (l >= .8 || k < 1 || k - 1 <= over) break; to = k - 1; }                               // 맞는다: 넉넉하면 한 칸 더 좋은 그림을 재 본다
          else {                                                                                                          // 안 맞는다: 모자란 만큼 내려간다. 계산만으로도 벅차면 바로 두 번에 한 번으로
            over = k; if (k >= end) break; const d = l > 2.6 ? 3 : l > 1.7 ? 2 : 1; to = l > 6 ? max(k + 1, end - 1) : k < HALF ? c.cpu > c.T * ROOM ? HALF : min(HALF, k + d) : min(end, k + d);
            if (fit >= 0) to = min(to, fit); k = to; if (to === fit || to >= end) break;                                    // 맨 아래는 더 재 볼 것이 없다
          }
          if (--most <= 0) break; go(k = to); c = cost(); if (!c) { if (fit >= 0) k = fit; break; }                           /* 잴 수 없으면 맞는다고 잰 곳으로 돌아간다 */
        }
      } catch (e) { console.error(e); }
      if (k !== step) go(k); me.clear(); return step;
    },
    // 화면이 부를 때마다: 이번에 흐를 시간(초). 쉬는 박자면 -1
    tick(now) {
      const r = now - prev; prev = now; if (r > .004 && r < .1) { R[n++ % 48] = r; if (n > 47 && n % 24 === 0) rate(); }
      const raw = now - drawn; if (every > 1 && raw < (every - .5) * V && raw >= 0) return -1; drawn = now; me.raw = raw; if (raw > .5 || raw < 0) { debt = 0; return min(.05, max(0, raw)); }
      const beatT = every * V, k = max(1, round(raw / V)), even = k * V; let d = abs(raw - even) < .32 * V ? even : raw; debt = max(-.03, min(.05, debt + raw - d));      // 부르는 때가 조금씩 흔들리는 것은 걸음에 옮기지 않는다
      if (d > beatT * 2.2) { const cut = min(.05, d) - beatT * 2; debt = min(.05, debt + max(0, cut)); d = beatT * 2; }                                         // 어쩌다 한 번 크게 멈추면 한꺼번에 뛰지 않고 몇 장면에 나누어 따라간다
      const pay = max(-.12 * d, min(.3 * d, debt * .22)); debt -= pay; return min(.05, d + pay);
    },
    // 한 장면을 그린 뒤: cpu = 계산에 든 시간(초), free = 서 있어서 그림이 바뀌어도 눈에 띄지 않는 때
    judge(cpu, free) {
      const T = every * V, raw = me.raw; if (!(raw < .5)) return; t += raw; if (t < 1.2) return; busy += (cpu - busy) * .04; const bad = raw > T + .5 * V ? 1 : 0; late += (bad - late) * .022; slow += (bad - slow) * .0033; seen++;
      if (quiet || seen < 50) return;
      if (late > .13 || slow > .03) {                                                                                      // 1초에 서너 번만 늦어도 끊겨 보인다
        if (first()) { me.clear(); return; } calm = 0; hold = min(900, hold * 2); if (step >= STEPS.length - 1) { late = slow = 0; seen = 0; return; }
        return go(step < HALF ? busy > .72 * T ? HALF : min(HALF, step + (late > .55 ? 2 : 1)) : step + (late > .55 ? 2 : 1), 'soft');
      }
      // 오래 매끈했고 가만히 서 있을 때만, 한 칸 좋은 그림을 그 자리에서 재 본다. 맞으면 올라가고 안 맞으면 조용히 그대로 둔다 (해 보다가 끊기는 일이 없다)
      calm = late < .02 ? calm + raw : 0; if (calm > hold && step > 0 && free && shot && busy < .6 * T) {
        calm = 0; const was = step; let ok = false; try { go(was - 1, 'try'); const c = cost(); ok = !!c && load(c) < .85; } catch (e) { console.error(e); }
        if (!ok) hold = min(900, hold * 3); go(ok ? was - 1 : was, 'soft'); shot(); me.clear();           /* 잰 뒤에는 보이던 그림으로 한 장 다시 그려 두고, 올라갈 때는 거기서부터 스르르 바뀐다 */
      }
    },
  };
  beat(); return me;
}
