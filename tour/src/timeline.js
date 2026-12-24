// 스테이션의 진행 시계. beats = [{ step, dur }]를 되풀이한다. step은 content의 steps 번호다.
export function createTimeline(beats, { paused = false } = {}) {
  let i = 0, t = 0, range = null
  const tl = {
    playing: !paused, beats,
    get beat() { return i },
    get step() { return beats[i].step },
    get p() { return Math.min(t / beats[i].dur, 1) },
    /** 한 단계로 이동. 멈춘 상태에서는 결과가 보이도록 끝 모습을 보여 준다. */
    jump(n, p = tl.playing ? 0 : 0.92) { i = Math.max(0, Math.min(beats.length - 1, n)); t = p * beats[i].dur },
    jumpStep(step) { const n = beats.findIndex(b => b.step === step); if (n >= 0) { range = null; tl.jump(n) } },
    /** 장비를 가까이 볼 때 그 장비가 일하는 구간만 되풀이한다. null이면 전체. */
    only(list) { range = list?.length ? list : null; if (range && !range.includes(i)) tl.jump(range[0]) },
    tick(dt) {
      if (!tl.playing) return
      t += dt
      if (t < beats[i].dur) return
      t = 0
      i = range ? range[(range.indexOf(i) + 1) % range.length] : (i + 1) % beats.length
    }
  }
  return tl
}
