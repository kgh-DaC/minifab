// 방문과 퀴즈 기록. localStorage를 쓸 수 없으면 메모리에만 둔다.
const KEY = 'minifab-progress-v1'
let state = { visited: [], quiz: {} }
try {
  const s = JSON.parse(localStorage.getItem(KEY))
  if (Array.isArray(s?.visited) && s.quiz && typeof s.quiz === 'object') state = s
} catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch {} }

export const progress = {
  visited: id => state.visited.includes(id),
  visitedCount: () => state.visited.length,
  visit(id) { if (!state.visited.includes(id)) { state.visited.push(id); save() } },
  answer: (id, q) => state.quiz[id]?.[q],
  setAnswer(id, q, choice) { (state.quiz[id] ??= {})[q] = choice; save() },
  clearQuiz(id) { delete state.quiz[id]; save() },
  quizDone: st => st.quiz.every((_, i) => state.quiz[st.id]?.[i] !== undefined),
  score: st => st.quiz.filter((q, i) => state.quiz[st.id]?.[i] === q.answer).length,
  reset() { state = { visited: [], quiz: {} }; save() }
}
