// 빌드된 투어를 브라우저에서 열어 스테이션 이동을 점검한다. 프로젝트 루트에서 실행한다.
// 사용법: node smoke.mjs [화면 캡처를 저장할 폴더]
// 브라우저 경로는 환경 변수 MINIFAB_BROWSER로 지정할 수 있다.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const env = process.env
const browser = [env.MINIFAB_BROWSER,
  ...[env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA].filter(Boolean).flatMap(d =>
    [join(d, 'Google/Chrome/Application/chrome.exe'), join(d, 'Microsoft/Edge/Application/msedge.exe')]),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'
].find(p => p && existsSync(p))
const dist = 'tour/dist/minifab-tour.html'
if (!existsSync(dist)) { console.error(`${dist} 없음. 먼저 빌드하세요.`); process.exit(1) }
if (!browser) { console.error('미검증: Chrome이나 Edge를 찾지 못했습니다. MINIFAB_BROWSER를 지정하세요.'); process.exit(3) }

const ids = JSON.parse(readFileSync('content/station-map.json', 'utf8').replace(/^\uFEFF/, '')).stations.map(s => s.id)
const work = mkdtempSync(join(tmpdir(), 'minifab-'))
const run = (profile, url, ...extra) => new Promise(done => {
  const child = spawn(browser, ['--headless=new', '--disable-extensions', '--no-first-run',
    '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--window-size=1366,768', '--virtual-time-budget=8000',
    `--user-data-dir=${join(work, profile)}`, ...extra, url], { timeout: 120000 })
  let stdout = '', stderr = ''
  child.stdout.setEncoding('utf8').on('data', d => { stdout += d })
  child.stderr.setEncoding('utf8').on('data', d => { stderr += d })
  child.on('error', error => done({ stdout, stderr, error }))
  child.on('close', () => done({ stdout, stderr }))
})

// 빌드 결과는 건드리지 않고, 사본에 점검 코드를 덧붙인다.
const before = `<script>window.__errs=[];addEventListener('error',e=>__errs.push(e.message));addEventListener('unhandledrejection',e=>__errs.push(String(e.reason)));</script>`
const after = `<script>setTimeout(()=>{const r={ready:document.documentElement.dataset.minifab==='ready',built:[],failed:[]};
try{const a=window.__MINIFAB__;r.built=[...a.stations];for(const id of ${JSON.stringify(ids)}){a.goTo(id);
const p=document.querySelector('[data-panel-station]');if(a.current()!==id||p?.dataset.panelStation!==id)r.failed.push(id)}}
catch(e){__errs.push(String(e))}r.errors=__errs;const o=document.createElement('pre');o.id='minifab-report';
o.textContent=encodeURIComponent(JSON.stringify(r));document.body.append(o)},4000)</script>`
try {
  const page = join(work, 'check.html')
  writeFileSync(page, readFileSync(dist, 'utf8').replace(/<head[^>]*>/i, m => m + before) + after)
  const res = await run('check', pathToFileURL(page).href, '--dump-dom')
  const hit = res.stdout?.match(/<pre id="minifab-report">([^<]+)<\/pre>/)
  if (!hit) {
    console.error('미검증: 브라우저에서 점검 결과를 받지 못했습니다.', res.error?.message ?? (res.stderr ?? '').slice(-500))
    process.exitCode = 3
  } else {
    const r = JSON.parse(decodeURIComponent(hit[1]))
    const absent = ids.filter(id => !r.built.includes(id))
    const ok = r.ready && !absent.length && !r.failed.length && !r.errors.length
    console.log(JSON.stringify({ 준비: r.ready, 장면: `${ids.length - absent.length}/${ids.length}`, 장면없음: absent, 이동실패: r.failed, 오류: r.errors }, null, 2))
    console.log(ok ? '통과' : '실패')
    process.exitCode = ok ? 0 : 2
    const shots = process.argv[2]
    if (shots) {
      mkdirSync(shots, { recursive: true })
      // 소프트웨어 렌더링은 CPU를 많이 쓰므로 동시에 3개까지만 띄운다. 프로필은 서로 나눈다.
      const queue = [...ids]
      await Promise.all([0, 1, 2].map(async n => {
        for (let id; (id = queue.shift());) {
          const png = resolve(shots, `${id}.png`)
          rmSync(png, { force: true })
          await run(`shot${n}`, `${pathToFileURL(resolve(dist)).href}#station=${id}`, `--screenshot=${png}`)
          if (existsSync(png)) console.log(`캡처 ${png}`)
          else { console.log(`캡처 실패 ${id}`); process.exitCode ||= 3 }
        }
      }))
    }
  }
} finally {
  try { rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }) } catch {}
}
