// 미니팹 산출물의 형식과 연결 점검. 프로젝트 루트에서 실행한다.
// 사용법: node validate.mjs content|tour|lesson|all
import { existsSync, readFileSync, readdirSync } from 'node:fs'

const mode = process.argv[2] ?? 'all'
if (!['content', 'tour', 'lesson', 'all'].includes(mode)) {
  console.error('사용법: validate.mjs content|tour|lesson|all'); process.exit(1)
}
const errors = [], warnings = []
const err = m => errors.push(m), warn = m => warnings.push(m)
const filled = v => typeof v === 'string' && v.trim() !== ''
const read = p => {
  try { return JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, '')) }
  catch (e) { err(`${p}: ${existsSync(p) ? 'JSON 오류 - ' + e.message : '파일 없음'}`); return null }
}
const list = (o, key, fields, path, min) => {
  if (!Array.isArray(o[key])) return err(`${path}: ${key}가 배열이 아님`)
  if (o[key].length < min) err(`${path}: ${key}가 ${min}개보다 적음`)
  o[key].forEach((x, i) => fields.forEach(f => { if (!filled(x?.[f])) err(`${path}: ${key}[${i}].${f} 비어 있음`) }))
}
const evidence = (o, path) => {
  list(o, 'sources', ['title', 'url'], path, 0)
  if (!Array.isArray(o.unverified)) err(`${path}: unverified가 배열이 아님`)
  if (Array.isArray(o.sources) && !o.sources.length) warn(`${path}: 출처 없음`)
  if (o.unverified?.length) warn(`${path}: 미확인 ${o.unverified.length}건`)
}

const map = read('content/station-map.json')
const ids = Array.isArray(map?.stations) ? map.stations.map(s => s.id) : []
if (map && !ids.length) err('content/station-map.json: stations가 비어 있음')
if (new Set(ids).size !== ids.length) err('content/station-map.json: 중복 ID')

if (mode === 'content' || mode === 'all') {
  const seen = new Map()
  for (const id of ids) {
    const p = `content/stations/${id}.json`, s = read(p)
    if (s) {
      if (s.id !== id) err(`${p}: id 불일치 (${s.id})`)
      for (const f of ['hook', 'purpose', 'waferBefore', 'waferAfter', 'narration']) if (!filled(s[f])) err(`${p}: ${f} 비어 있음`)
      list(s, 'steps', ['title', 'detail'], p, 1)
      list(s, 'equipment', ['id', 'nameKo', 'nameEn', 'role', 'principle', 'look', 'motion'], p, 1)
      list(s, 'materials', ['name', 'use'], p, 0)
      list(s, 'parameters', ['name', 'why'], p, 0)
      list(s, 'defects', ['name', 'cause', 'check'], p, 0)
      list(s, 'safety', ['hazard', 'protection'], p, 0)
      list(s, 'misconceptions', ['wrong', 'right'], p, 0)
      list(s, 'quiz', ['q', 'why'], p, 1)
      if (Array.isArray(s.quiz)) s.quiz.forEach((q, i) => {
        if (!Array.isArray(q?.choices) || q.choices.length < 2 || !Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length)
          err(`${p}: quiz[${i}]의 선택지나 정답 번호가 잘못됨`)
      })
      if (Array.isArray(s.equipment)) for (const e of s.equipment) {
        if (seen.has(e?.id)) err(`${p}: 장비 ID ${e.id}가 ${seen.get(e.id)}와 중복`)
        else seen.set(e?.id, id)
      }
      evidence(s, p)
    }
    const c = `content/careers/${id}.json`, r = read(c)
    if (r) {
      if (r.id !== id) err(`${c}: id 불일치 (${r.id})`)
      list(r, 'roles', ['title', 'mission'], c, 1)
      for (const k of ['knowledge', 'skills', 'attitudes']) list(r, k, ['item', 'usedWhen'], c, 1)
      list(r, 'ncs', ['name', 'code'], c, 0)
      for (const k of ['majorsAndCerts', 'startNow']) if (!Array.isArray(r[k])) err(`${c}: ${k}가 배열이 아님`)
      if (!filled(r.dayInLife)) err(`${c}: dayInLife 비어 있음`)
      evidence(r, c)
    }
  }
  for (const d of ['stations', 'careers']) if (existsSync(`content/${d}`))
    for (const f of readdirSync(`content/${d}`)) if (f.endsWith('.json') && !ids.includes(f.slice(0, -5))) err(`content/${d}/${f}: station-map에 없는 ID`)
}

if (mode === 'tour' || mode === 'all') {
  for (const id of ids) if (!existsSync(`tour/src/stations/${id}.js`)) err(`tour/src/stations/${id}.js: 파일 없음`)
  for (const f of ['tour/dist/minifab-tour.html', 'tour/README.md']) if (!existsSync(f)) err(`${f}: 파일 없음`)
}

if (mode === 'lesson' || mode === 'all') {
  const files = existsSync('lesson') ? readdirSync('lesson').filter(f => f.endsWith('.md')) : []
  for (const f of ['00_overview.md', '02_worksheet.md', '03_assessment.md', '04_teacher_guide.md']) if (!files.includes(f)) err(`lesson/${f}: 파일 없음`)
  const plans = files.filter(f => /^01_plan_\d+\.md$/.test(f))
  if (!plans.length) err('lesson/01_plan_NN.md: 차시별 교안 없음')
  const linked = new Set()
  for (const f of files) for (const m of readFileSync(`lesson/${f}`, 'utf8').matchAll(/#station=([a-z0-9-]+)/g)) {
    if (!ids.includes(m[1])) err(`lesson/${f}: 없는 스테이션 ${m[1]}`)
    if (plans.includes(f)) linked.add(m[1])
  }
  for (const id of ids) if (!linked.has(id)) err(`lesson: 차시별 교안에 ${id} 없음`)
}

for (const w of warnings) console.log(`경고  ${w}`)
for (const e of errors) console.log(`오류  ${e}`)
console.log(`\n${mode}: 스테이션 ${ids.length}개, 오류 ${errors.length}건, 경고 ${warnings.length}건`)
process.exitCode = errors.length ? 2 : 0
