// 스테이션 모듈의 선언을 점검한다. 브라우저 없이 tour/에서 `npm run check`로 실행한다.
import { createRequire } from 'node:module'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), { buildSync } = createRequire(resolve(root, 'package.json'))('esbuild')
const json = p => JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''))
const load = async p => {
  const out = buildSync({ entryPoints: [p], bundle: true, write: false, format: 'esm', absWorkingDir: root, nodePaths: [resolve(root, 'node_modules')] })
  return import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'))
}
const { buildStates, sameState } = await load(resolve(root, 'src/section/model.js'))
const { AFTER, startOf } = await load(resolve(root, 'src/section/handoff.js'))
let bad = 0
for (const { id } of json(resolve(root, '../content/station-map.json')).stations) {
  const p = resolve(root, `src/stations/${id}.js`), errs = []
  if (!existsSync(p)) { console.log(`- ${id}: 모듈 없음`); continue }
  try {
    const m = (await load(p)).default, st = json(resolve(root, `../content/stations/${id}.json`))
    if (m.id !== id) errs.push(`id가 ${m.id}`)
    if (typeof m.build !== 'function') errs.push('build 없음')
    if (!m.timeline?.length) errs.push('timeline 없음')
    m.timeline?.forEach((b, i) => { if (!st.steps[b.step] || !(b.dur > 0)) errs.push(`timeline[${i}]의 step이나 dur 오류`) })
    st.steps.forEach((s, i) => { if (!m.timeline?.some(b => b.step === i)) errs.push(`작업 단계 ${i + 1}(${s.title})이 timeline에 없음`) })
    if (AFTER[id] && !m.section) errs.push('01~09는 section이 필요함')
    if (m.section) {
      if (m.section.steps.length !== m.timeline.length) errs.push('section.steps와 timeline의 길이가 다름')
      if (AFTER[id]) {
        if (m.section.start && !sameState(m.section.start, startOf(id))) errs.push('단면 시작이 앞 스테이션의 끝과 다름')
        if (!sameState(buildStates(m.section, startOf(id)).at(-1), AFTER[id])) errs.push('단면 끝이 AFTER 약속과 다름')
      }
    }
  } catch (e) { errs.push(e.message) }
  bad += errs.length
  console.log(errs.length ? `✕ ${id}: ${errs.join(' / ')}` : `○ ${id}: 선언 정상`)
}
process.exitCode = bad ? 1 : 0
