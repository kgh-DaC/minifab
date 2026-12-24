// 웨이퍼 단면의 데이터 모형. 화면이나 Three.js에 의존하지 않아 Node에서도 점검할 수 있다.
//
// 상태 = { 층ID: 두께 }. 층은 LAYERS 순서대로 아래에서 위로 쌓인다. 가로는 0~100이다.
// 두께 = 숫자                             전면에 고르게
//      | { top: 61 }                      아래가 어떤 높이든 61까지 채움(평탄화, 홈 채움)
//      | { base: 14, spans: [[24, 38, 0]] }  기본 14, 24~38 구간만 0. base와 구간 값에도 { top }을 쓸 수 있다.

export const LAYERS = [
  { id: 'poly', name: '다결정 실리콘', color: '#8c97a3', pattern: 'grain' },
  { id: 'melt', name: '녹은 실리콘', color: '#f08a2c' },
  { id: 'si', name: '실리콘', color: '#a9b4bf' },
  { id: 'imp', name: '불순물(활성화 전)', color: '#c2b866', pattern: 'dots' },
  { id: 'dop', name: '불순물 영역', color: '#6fae7a', pattern: 'dots' },
  { id: 'ox', name: '산화막', color: '#7f86c9' },
  { id: 'pr', name: '감광액', color: '#f0a04b' },
  { id: 'prx', name: '빛 받은 감광액', color: '#c9601c', pattern: 'hatch' },
  { id: 'ild', name: '절연막', color: '#9ed0dc' },
  { id: 'm1', name: '텅스텐 접점', color: '#76828c', pattern: 'metal' },
  { id: 'ild2', name: '절연막', color: '#86c0cf' },
  { id: 'bar', name: '배리어', color: '#4f5c66' },
  { id: 'm2', name: '구리 배선', color: '#c77b4a', pattern: 'metal' },
  { id: 'ild3', name: '절연막', color: '#9ed0dc' },
  { id: 'bar3', name: '배리어', color: '#4f5c66' },
  { id: 'm3', name: '구리 배선', color: '#c77b4a', pattern: 'metal' },
  { id: 'pad', name: '금속 패드', color: '#dcb25a', pattern: 'metal' },
  { id: 'pass', name: '보호막', color: '#7d8f86' }
]

export const COLS = 200

/** 상태를 층별 열 두께 배열로 푼다. */
export function resolve(state) {
  const out = {}, h = new Float32Array(COLS)
  for (const { id } of LAYERS) {
    const spec = state[id] ?? 0, t = out[id] = new Float32Array(COLS)
    for (let c = 0; c < COLS; c++) {
      const x = (c + 0.5) * 100 / COLS
      let v = spec
      if (typeof spec === 'object' && spec.spans) {
        const hit = spec.spans.find(([a, b]) => x >= a && x < b)
        v = hit ? hit[2] : spec.base ?? 0
      }
      if (typeof v === 'object') v = Math.max(0, v.top - h[c])
      t[c] = v
      h[c] += v
    }
  }
  return out
}

/** k는 0~1, 또는 층마다 진행을 달리할 때 층 ID를 받는 함수 */
export const mix = (a, b, k) => {
  const out = {}
  for (const { id } of LAYERS) { const q = typeof k === 'function' ? k(id) : k; out[id] = a[id].map((v, i) => v + (b[id][i] - v) * q) }
  return out
}

/** 스테이션 단면 선언에서 단계별 상태를 만든다. states[0]은 시작, states[i + 1]은 i번째 단계가 끝난 모습. */
export function buildStates(section, start) {
  const states = [section.start ?? start]
  for (const s of section.steps) states.push({ ...states.at(-1), ...s.set })
  return states
}

export const sameState = (a, b) => {
  const A = resolve(a), B = resolve(b)
  return LAYERS.every(({ id }) => A[id].every((v, i) => Math.abs(v - B[id][i]) < 0.01))
}
