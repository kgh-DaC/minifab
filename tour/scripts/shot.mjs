// 원하는 순간의 화면을 저장하는 제작용 도구. 프로젝트 루트나 tour/ 어디서나 실행한다.
//   node tour/scripts/shot.mjs <저장 폴더> <장면> [장면...] [--size=1366x768] [--tab=equipment] [--reduced] [--nogl] [--soft: GPU 없이] [--html=빌드 파일]
// 장면이 여럿이면 브라우저를 최대 3개 띄워 나눠 찍는다.
// 장면: overview | {id} | {id}:{beat}:{p} | {id}:{beat}:{p}:{장비 id}     예) 03-photo:2:0.6:scanner
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const env = process.env, args = process.argv.slice(2)
const opt = (k, d) => args.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d
const [dir, ...shots] = args.filter(a => !a.startsWith('--'))
if (!dir || !shots.length) { console.error('사용법: node shot.mjs <저장 폴더> <장면> [장면...]'); process.exit(1) }
const browser = [env.MINIFAB_BROWSER, ...[env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA].filter(Boolean).flatMap(d =>
  [join(d, 'Google/Chrome/Application/chrome.exe'), join(d, 'Microsoft/Edge/Application/msedge.exe')]),
'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && existsSync(p))
const [W, H] = opt('size', '1366x768').split('x').map(Number)
const html = opt('html') ? resolve(opt('html')) : resolve(dirname(fileURLToPath(import.meta.url)), '../dist/minifab-tour.html')
if (!existsSync(html)) { console.error(`${html} 없음. 먼저 빌드하세요.`); process.exit(1) }
const wait = ms => new Promise(r => setTimeout(r, ms))
mkdirSync(dir, { recursive: true })
const queue = [...shots]
async function worker() {
const work = mkdtempSync(join(tmpdir(), 'minifab-shot-'))
const child = spawn(browser, ['--headless=new', '--disable-extensions', '--no-first-run', ...(args.includes('--nogl') ? ['--disable-3d-apis'] : args.includes('--soft') ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : ['--enable-gpu', '--enable-unsafe-swiftshader']),
  ...(args.includes('--reduced') ? ['--force-prefers-reduced-motion'] : []), '--remote-debugging-port=0', `--user-data-dir=${work}`, 'about:blank'])
try {
  const port = await new Promise((ok, no) => {
    let s = ''
    child.stderr.on('data', d => { s += d; const m = s.match(/ws:\/\/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]) })
    setTimeout(() => no(Error('브라우저가 응답하지 않습니다')), 20000).unref()
  })
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page')
  const ws = new WebSocket(page.webSocketDebuggerUrl), pending = new Map()
  let n = 0
  await new Promise(r => { ws.onopen = r })
  ws.onmessage = e => {
    const m = JSON.parse(e.data)
    if (m.id) { pending.get(m.id)?.(m.result ?? m.error); pending.delete(m.id) }
    if (m.method === 'Runtime.exceptionThrown') console.log('오류:', m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) console.log(m.params.type + ':', m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 300))
  }
  const send = (method, params = {}) => new Promise(r => { pending.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })) })
  const js = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) console.log('오류:', r.exceptionDetails.exception?.description); return r.result?.value }
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: pathToFileURL(html).href })
  for (let i = 0; i < 150 && await js('document.documentElement.dataset.minifab') !== 'ready'; i++) await wait(200)
  const tab = opt('tab'), run = opt('eval')
  for (let s; (s = queue.shift());) {
    const [id, beat, p, eq] = s.split(':')
    if (id === 'overview') await js('__MINIFAB__.overview()')
    else {
      await js(`__MINIFAB__.goTo(${JSON.stringify(id)})`)
      if (eq) await js(`__MINIFAB__.focus(${JSON.stringify(eq)})`)
      if (beat) await js(`__MINIFAB__.seek(${+beat},${+(p ?? 0.5)})`)
      if (tab) await js(`document.getElementById('tab-${tab}').click()`)
    }
    if (run) console.log(run, '=>', JSON.stringify(await js(run)))
    // 카메라 이동(최대 1.9초)이 끝날 만큼 프레임과 시간을 모두 기다린다.
    await js('new Promise(r=>{let n=0;const t=performance.now(),f=()=>++n>45&&performance.now()-t>2300?r():requestAnimationFrame(f);f()})')
    const { data } = await send('Page.captureScreenshot', { format: 'png' })
    const file = resolve(dir, s.replace(/:/g, '_') + (tab ? '_' + tab : '') + opt('suffix', '') + '.png')
    writeFileSync(file, Buffer.from(data, 'base64'))
    console.log('캡처', file)
  }
  ws.close()
} finally {
  child.kill()
  await wait(500)
  try { rmSync(work, { recursive: true, force: true, maxRetries: 8, retryDelay: 300 }) } catch {}
}
}
const done = await Promise.allSettled(Array.from({ length: Math.min(3, shots.length) }, worker))
for (const r of done) if (r.status === 'rejected') { console.error('캡처 실패:', r.reason?.message); process.exitCode = 1 }
if (queue.length) { console.error('찍지 못한 장면:', queue.join(' ')); process.exitCode = 1 }
