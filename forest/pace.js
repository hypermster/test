// 고른 박자: 화면이 부르는 때를 재서 한 장면에 흐를 시간을 고르게 정하고, 휴대폰이 따라오지 못하면 그림을 가볍게 하거나 두 번에 한 번씩 고르게 그린다.
// 뚝뚝 끊겨 보이는 까닭은 느려서가 아니라 고르지 않아서다. 1초에 60장과 30장 사이를 오락가락하는 것보다 늘 30장이 훨씬 부드럽다.
const { min, max, abs, round, floor } = Math, RATES = [144, 120, 90, 75, 60, 50, 40, 30];
const snapRate = v => { let b = v, d = .07; for (const r of RATES) { const e = abs(v * r - 1); if (e < d) { d = e; b = 1 / r; } } return b; };

// 그리는 단계: [그림 단계, 해상도, 풀, 그림자, 쉬는 박자]. 위에서부터 한 칸씩 내려간다. 다섯째 칸부터는 두 번에 한 번만 그리는 대신 그림을 다시 좋게 한다
export const STEPS = [[3, 9, 1, 1, 0], [2, 9, 1, 1, 0], [2, 1.65, 1, 1, 0], [1, 1.65, 1, 1, 0], [1, 1.4, .6, 1, 0], [2, 1.65, .6, 1, 1], [1, 1.65, .6, 1, 1], [1, 1.35, .3, 1, 1], [1, 1.15, .3, 1, 1], [0, 1, .3, 0, 1]], HALF = 5;

export function makePace({ set, at = 0, quiet = false, first = () => false, note = () => { } }) {
  const R = new Float32Array(48), I = []; let n = 0, V = 1 / 60, V0 = 0, prev = 0, drawn = 0, debt = 0, every = 1, step = at, late = 0, slow = 0, seen = 0, busy = 0, calm = 0, hold = at ? 90 : 45, rose = -999, t = 0, near = 0;
  const base = () => max(1, floor(1 / 60 / V + .3)), beat = () => { every = base() * (STEPS[step][4] ? 2 : 1); if (V > .03) every = 1; };
  const go = k => { step = max(0, min(STEPS.length - 1, k)); late = slow = 0; seen = 0; beat(); set(STEPS[step], step); note(step); };
  // 그리느라 늦어진 것과 화면이 본디 느린 것을 헷갈리지 않게, 달리는 동안에는 더 빨라진 것만 받아들인다. 느려진 것은 막 뒤에서 다시 잴 때 안다
  function rate() { let m = 0; for (const v of R) m += v / 48; const q = snapRate(m); if (q < V * .85) { V = q; beat(); } }
  const me = {
    get V() { return V; }, get every() { return every; }, get step() { return step; }, get late() { return late; }, get busy() { return busy; }, get slow() { return slow; }, get idle() { return V0; }, go,
    // 막 뒤에서 아무것도 그리지 않는 동안 화면이 부르는 박자를 재 둔다 (절전 모드인지 알 수 있다)
    rest(now) { const r = now - (near || now); near = now; if (r > .004 && r < .05) { I.push(r); if (I.length > 40) I.shift(); if (I.length > 11) { V0 = snapRate([...I].sort((a, b) => a - b)[I.length >> 2]); if (V0 !== V) { V = V0; beat(); } } } },
    // 막이 내려오거나 화면 크기가 바뀔 때: 지금까지 센 것을 잊는다
    clear() { near = 0; I.length = 0; late = slow = seen = calm = 0; },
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
        if (first()) { me.clear(); return; } if (t - rose < 20) hold = min(900, hold * 3); calm = 0;
        return go(step < HALF && step > 0 && busy > .72 * T ? HALF : min(step < HALF ? HALF : 99, step + (late > .55 ? 2 : 1)));
      }
      calm = late < .02 ? calm + raw : 0; if (calm > hold && step > 0 && free) { calm = 0; rose = t; go(step === HALF ? V > .03 ? 1 : busy < .5 * V * base() ? 3 : step : step - 1); }
    },
  };
  beat(); return me;
}
