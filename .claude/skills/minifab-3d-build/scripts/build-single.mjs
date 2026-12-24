// tour/src와 content/를 서버 없이 열리는 HTML 하나로 묶는다. 프로젝트 루트에서 실행한다.
// 여러 명이 동시에 만들 때는 --out=<파일>로 결과를 나눈다. 기본은 tour/dist/minifab-tour.html이다.
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const dist = process.argv.find(a => a.startsWith('--out='))?.slice(6) || 'tour/dist/minifab-tour.html'
const json = p => JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''))
try {
  const { build } = createRequire(resolve('tour/package.json'))('esbuild')
  const map = json('content/station-map.json')
  const data = { map, stations: {}, careers: {} }, missing = []
  for (const { id } of map.stations) for (const kind of ['stations', 'careers']) {
    const p = `content/${kind}/${id}.json`
    if (existsSync(p)) data[kind][id] = json(p); else missing.push(p)
  }
  const out = await build({
    entryPoints: ['tour/src/main.js'], bundle: true, minify: true, write: false,
    format: 'iife', target: 'es2020', charset: 'utf8',
    define: { MINIFAB_DATA: '__MINIFAB_DATA__' }
  })
  const html = readFileSync('tour/src/index.html', 'utf8')
  if (html.split('<!--APP-->').length !== 2) throw Error('tour/src/index.html에 <!--APP-->가 정확히 한 번 있어야 합니다')
  const external = html.match(/(?:src|href)\s*=\s*["']?(?:https?:)?\/\/[^"'\s>]+/gi)
  if (external) throw Error('외부 자원 참조: ' + external.join(', '))
  // '<'를 이스케이프해 데이터나 코드 속 </script>가 태그를 닫지 못하게 한다.
  const safeData = JSON.stringify(data).replace(/</g, '\\u003c')
  const safeCode = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
  const app = `<script>var __MINIFAB_DATA__=${safeData};</script>\n<script>${safeCode}</script>`
  mkdirSync(dirname(dist), { recursive: true })
  writeFileSync(dist, html.replace('<!--APP-->', () => app))
  console.log(`${dist} 생성 (${Math.round((app.length + html.length) / 1024)}KB)`)
  if (missing.length) { console.log('누락된 데이터:\n' + missing.join('\n')); process.exitCode = 2 }
} catch (e) { console.error(e.message); process.exitCode = 1 }
