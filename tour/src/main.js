/* global MINIFAB_DATA */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as kit from './kit/index.js'
import { createEngine } from './engine.js'
import { ZONES, bayPosition, createFab, createPlaceholder } from './fab.js'
import { modules, loadErrors } from './stations/index.js'
import { createTimeline } from './timeline.js'
import { createSectionView } from './section/view.js'
import { AFTER, startOf } from './section/handoff.js'
import { progress } from './progress.js'
import { $, h, createNav, createPanel, openMap } from './ui.js'
import { createPhone } from './phone.js'

const data = MINIFAB_DATA, list = data.map.stations, ids = list.map(s => s.id)
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const host = $('#view')
/** 한 모듈의 오류가 투어 전체를 멈추지 않게 하되, 점검 도구에는 드러나게 한다. */
const report = e => setTimeout(() => { throw e })
loadErrors.forEach(report)

let engine = null
try { engine = createEngine(host, $('#labels'), { reduced }) } catch (e) { console.warn('WebGL을 쓸 수 없어 글로 보여 줍니다.', e) }

// ---------------- 장면 만들기 ----------------
const scenes = {}, built = []
let fab = null
if (engine) {
  fab = createFab(engine.scene, list)
  for (const s of list) {
    const bay = fab.bays[s.id], mod = modules[s.id], st = data.stations[s.id]
    if (mod && st) {
      const group = new THREE.Group()
      try {
        const made = mod.build({ THREE, kit, group, data: st, reduced })
        const want = st.equipment.map(e => e.id), got = Object.keys(made.equipment)
        if (want.some(e => !got.includes(e)) || got.some(e => !want.includes(e))) throw Error(`장비 목록이 데이터와 다릅니다. 데이터: ${want} / 모듈: ${got}`)
        made.update?.({ beat: 0, step: mod.timeline[0].step, p: 0, time: 0, dt: 0 })
        scenes[s.id] = { group, ...made, mod }
        built.push(s.id)
      } catch (e) { report(Error(`${s.id}: ${e.message}`)); group.clear() }
    }
    if (!scenes[s.id] && st) scenes[s.id] = { ...createPlaceholder(st), mod: null }
    const sc = scenes[s.id]
    if (!sc) continue
    bay.group.add(sc.group)
    if (sc.mod?.signW) bay.setPlate(sc.mod.signW)
    if (sc.mod?.signX !== undefined) bay.plate.position.x = sc.mod.signX // 큰 장비가 뒷벽 표지를 가릴 때 옆으로 옮긴다.
    bay.group.updateMatrixWorld(true)
    for (const [id, e] of Object.entries(sc.equipment)) {
      e.object.userData.equip = id
      e.box = new THREE.Box3()
      e.object.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible) e.box.expandByObject(o) })
      const info = st.equipment.find(q => q.id === id)
      const at = e.label ? new THREE.Vector3(...e.label).add(bay.group.position) : new THREE.Vector3((e.box.min.x + e.box.max.x) / 2, e.box.max.y + 0.25, (e.box.min.z + e.box.max.z) / 2)
      e.tag = engine.addLabel(h('button', { cls: 'tag', title: info.role, onclick: () => focus(id) }, info.nameKo), at)
    }
    if (sc.mod) { sc.still = snapshot(sc.group, bay.group); bay.group.add(sc.still); sc.group.visible = false }
    bay.tag = engine.addLabel(h('button', { cls: 'tag st', z: ZONES[s.stage].css, onclick: () => goTo(s.id) }, h('b', {}, s.id.slice(0, 2)), s.name), bay.group.position.clone().add(new THREE.Vector3(0, 0.1, 6.2)))
  }
}

/** 멀리 있는 스테이션은 재질별로 합친 정지 모형으로 바꿔 그리기 호출을 줄인다. */
function snapshot(group, parent) {
  const out = new THREE.Group(), byMat = new Map(), inv = parent.matrixWorld.clone().invert(), m = new THREE.Matrix4()
  group.updateMatrixWorld(true)
  group.traverseVisible(o => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k)
    g.applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))
    if (!byMat.has(o.material)) byMat.set(o.material, [])
    byMat.get(o.material).push(g)
  })
  for (const [mat, gs] of byMat) out.add(new THREE.Mesh(mergeGeometries(gs), mat))
  return out
}

// ---------------- 단면과 작업 단계 ----------------
const dock = $('#dock'), sectionCanvas = h('canvas', { role: 'img' }), section = createSectionView(sectionCanvas), insetCtx = sectionCanvas.getContext('2d')
const dockTitle = h('b'), dockNote = h('span'), beatList = h('ol', { id: 'beats' })
const togglePlay = () => { tl.playing = !tl.playing; syncPlay() }
const phone = createPhone({ move: d => moveStep(d), toggle: togglePlay })
const playBtn = h('button', { cls: 'btn', onclick: togglePlay })
const minBtn = h('button', { cls: 'btn', onclick: () => { dock.classList.toggle('min'); syncMin(); sizeSection() } })
const syncPlay = () => { playBtn.textContent = tl.playing ? '❚❚ 멈춤' : '▶ 재생'; phone.playing(tl.playing) }
const syncMin = () => { minBtn.textContent = dock.classList.contains('min') ? '펼치기' : '접기' }
dock.append(h('div', { cls: 'head' }, h('div', { cls: 'cap' }, dockTitle, dockNote), playBtn, minBtn, phone.bigBtn()), h('div', { cls: 'body' }, sectionCanvas), h('div', { cls: 'body' }, beatList))
const sizeSection = () => section.resize()

let current = ids[0], mode = 'overview', selected = null, tl = createTimeline([{ step: 0, dur: 6 }], { paused: reduced }), inset = null, hasSection = false, beatEls = [], shownBeat = null, clock = 0

function loadDock(id) {
  const mod = modules[id], st = data.stations[id], live = mod && (built.includes(id) || !engine)
  inset = null; hasSection = false; beatEls = []
  let items = []
  if (live) {
    tl = createTimeline(mod.timeline, { paused: reduced })
    if (reduced) tl.jump(0)
    if (mod.section) { section.load(id, mod.section); hasSection = true } else inset = mod.inset ?? null
    // 한 줄이 작업 단계 하나다. 번호를 설명 패널과 맞추고, 단계를 나눈 구간은 4-1, 4-2 단추로 붙인다.
    items = st.steps.map((s, n) => [s.title, null, n + 1, mod.timeline.flatMap((b, i) => b.step === n ? [i] : [])]).filter(t => t[3].length)
  } else if (AFTER[id] && st) {
    // 모형이 없어도 이어지는 단면의 공정 전후는 보여 준다.
    const start = startOf(id), set = { ...Object.fromEntries(Object.keys(start).map(k => [k, 0])), ...AFTER[id] }
    section.load(id, { steps: [{ set, during: [0.3, 0.6] }] })
    hasSection = true
    tl = createTimeline([{ step: 0, dur: 6 }], { paused: reduced })
    items = [['공정 전', () => hold(0)], ['공정 후', () => hold(1)]]
  } else tl = createTimeline([{ step: 0, dur: 6 }], { paused: true })
  dock.hidden = !(hasSection || inset)
  dockTitle.textContent = hasSection ? '웨이퍼 단면' : inset?.title ?? ''
  dockNote.textContent = hasSection ? '크기 비율은 실제와 다름' : inset?.note ?? ''
  phone.cutName(hasSection ? '단면' : '확대')
  sectionCanvas.setAttribute('aria-label', hasSection ? `웨이퍼 단면. 전: ${st.waferBefore} 후: ${st.waferAfter}` : `${dockTitle.textContent}. ${dockNote.textContent}`)
  beatEls = items.map(([t, fn, n, parts]) => {
    const bar = h('i'), b = h('button', { onclick: fn ?? (() => step(parts[0])) }, n && h('em', {}, String(n)), t, bar)
    const subs = parts?.length > 1 ? parts.map((i, k) => h('button', { cls: 'sub', 'aria-label': `${t} ${n}-${k + 1}`, onclick: () => step(i) }, `${n}-${k + 1}`)) : []
    return { b, bar, subs, parts, t, n, li: h('li', {}, b, ...subs) }
  })
  beatList.replaceChildren(...beatEls.map(e => e.li))
  beatList.scrollTop = 0; shownBeat = null
  syncPlay(); syncMin(); sizeSection()
}
const hold = p => { tl.playing = false; tl.jump(0, p); syncPlay() }
function step(i) {
  const beats = selected && scenes[current]?.equipment[selected]?.beats
  if (beats && !beats.includes(i)) unfocus()
  tl.jump(i)
}

/** 휴대폰의 ‹ › 단추: 단계 목록의 단추를 차례로 누른 것과 같다. */
function moveStep(d) {
  const all = beatEls.flatMap(e => e.subs.length ? e.subs : [e.b]), at = all.findIndex(b => b.hasAttribute('aria-current'))
  all[(at + d + all.length) % all.length]?.click()
}

// ---------------- 이동 ----------------
const act = {
  go: id => goTo(id), focus: id => focus(id), unfocus: () => unfocus(), progress: () => refresh(),
  step: n => { const i = tl.beats.findIndex(b => b.step === n); if (modules[current] && i >= 0) { phone.picture(); step(i) } },
  tab: t => phone.tab(t), textBtn: phone.textBtn, map: () => openMap(data, built, act),
  canFocus: (id, eq) => !!scenes[id]?.equipment[eq],
  prev: () => goTo(ids[Math.max(0, ids.indexOf(current) - 1)]),
  next: () => mode === 'overview' ? goTo(current) : goTo(ids[Math.min(ids.length - 1, ids.indexOf(current) + 1)])
}
const panel = createPanel(data, act), paintNav = createNav(data, act)

const worldView = (v, id) => ({ ...v, target: new THREE.Vector3(...v.target).add(bayPosition(ids.indexOf(id))) })
const stationView = id => worldView(scenes[id]?.mod?.view ?? { target: [0, 1.7, -1], az: 0, el: 25, width: 18.8, height: 6.4 }, id)
const OVERVIEW = { target: new THREE.Vector3(0, 0, 6), az: 0, el: 52, width: 117, height: 75 }

function setCurrent(id) {
  current = id; selected = null
  loadDock(id)
  panel.open(id)
  if (!engine) paintText()
  $('#live').textContent = list[ids.indexOf(id)].name
}
/** 스테이션으로 이동한다. 상태와 패널은 바로 바뀌고 카메라가 뒤따른다. */
function goTo(id, { instant = false } = {}) {
  if (!ids.includes(id)) return false
  if (mode === 'free') engine.setFree(false)
  mode = 'station'
  setCurrent(id)
  progress.visit(id)
  refresh()
  if (new URLSearchParams(location.hash.slice(1)).get('station') !== id) location.hash = `station=${id}`
  engine?.look(stationView(id), { instant, area: bayPosition(ids.indexOf(id)) })
  return true
}
function overview({ instant = false } = {}) {
  if (mode === 'free') engine.setFree(false)
  mode = 'overview'; selected = null
  if (location.hash) history.replaceState(null, '', location.pathname + location.search)
  refresh()
  engine?.look(OVERVIEW, { instant })
}
function focus(eq) {
  const e = scenes[current]?.equipment[eq]
  if (!e) { panel.select(eq); return }
  selected = eq
  phone.picture('3d')
  panel.select(eq)
  tl.only(e.beats)
  engine.mark(e.box)
  let v
  if (e.view) v = worldView(e.view, current)
  else {
    const c = e.box.getCenter(new THREE.Vector3()), s = e.box.getSize(new THREE.Vector3())
    v = { target: c, az: -12, el: 20, width: s.x + 1.8, height: s.y + 1.8, pad: s.z / 2 }
  }
  engine.look(v, { area: bayPosition(ids.indexOf(current)) })
  refresh()
}
function unfocus() {
  selected = null
  tl.only(null); panel.select(null)
  engine?.look(stationView(current), { area: bayPosition(ids.indexOf(current)) })
  refresh()
}
function freeWalk() {
  if (mode === 'free') { goTo(current); return }
  if (mode === 'overview') setCurrent(current)
  mode = 'free'; selected = null
  tl.only(null); panel.select(null)
  const p = bayPosition(ids.indexOf(current))
  engine.setFree(true, { x: p.x, z: p.z + 9.5 })
  refresh()
}
function readHash(instant) {
  const q = new URLSearchParams(location.hash.slice(1)), id = q.get('station')
  if (!ids.includes(id)) return false
  if (id !== current || mode !== 'station') goTo(id, { instant })
  const n = +q.get('step')
  if (n) act.step(n - 1)
  return true
}

// ---------------- 화면 틀 ----------------
const overBtn = h('button', { cls: 'btn', onclick: () => overview() }, '전체 보기'), freeBtn = h('button', { cls: 'btn opt', onclick: freeWalk, disabled: !engine }, '자유 관람')
$('#top').append(h('h1', {}, data.map.title), overBtn, h('button', { cls: 'btn', onclick: () => openMap(data, built, act) }, '공정 지도'), freeBtn, h('div', { id: 'progress' }))
const where = h('div', { id: 'where' })
const tools = h('div', { id: 'tools', role: 'group', 'aria-label': '시점 조작' },
  h('button', { title: '왼쪽으로 돌리기', 'aria-label': '왼쪽으로 돌리기', onclick: () => engine.nudge(-0.35, 1) }, '↺'),
  h('button', { title: '오른쪽으로 돌리기', 'aria-label': '오른쪽으로 돌리기', onclick: () => engine.nudge(0.35, 1) }, '↻'),
  h('button', { title: '가까이', 'aria-label': '가까이', onclick: () => engine.nudge(0, 0.8) }, '+'),
  h('button', { title: '멀리', 'aria-label': '멀리', onclick: () => engine.nudge(0, 1.25) }, '−'),
  h('button', { cls: 'wide', onclick: () => engine.reset() }, '처음 시점'), phone.bigBtn())
const startBtn = h('button', { cls: 'btn primary', onclick: () => goTo(current) })
const intro = h('div', { id: 'intro' }, h('p', {}, h('b', {}, '초록 안내선'), '을 따라 공정 순서대로 둘러봅니다. 이름표를 누르면 그곳으로 바로 갑니다.'),
  h('ul', {}, Object.values(ZONES).map(z => h('li', { z: z.css }, h('span', { cls: 'mark' }, z.mark), z.name))), startBtn)
const holdKey = k => ({
  onpointerdown: e => { e.preventDefault(); e.target.setPointerCapture(e.pointerId); engine.free.keys.add(k) },
  onpointerup: () => engine.free.keys.delete(k), onpointercancel: () => engine.free.keys.delete(k),
  onkeydown: e => { if (e.key === ' ' || e.key === 'Enter') engine.free.keys.add(k) }, onkeyup: () => engine.free.keys.delete(k), onblur: () => engine.free.keys.delete(k)
})
const pad = [['tl', '⟲', '왼쪽 보기'], ['f', '▲', '앞으로'], ['tr', '⟳', '오른쪽 보기'], ['l', '◀', '왼쪽으로'], ['b', '▼', '뒤로'], ['r', '▶', '오른쪽으로']]
const walkUi = h('div', { id: 'walk' }, h('div', { id: 'pad' }, pad.map(([k, t, n]) => h('button', { 'aria-label': n, title: n, ...holdKey(k) }, t))),
  h('p', {}, '방향키나 WASD로 걷고, 끌어서 둘러봅니다. 나가기: Esc'))
const textView = h('div', { id: 'nogl' })
host.append(where, tools, intro, walkUi)
dock.after(phone.el)
if (!engine) host.append(textView)
function paintText() {
  const st = data.stations[current]
  textView.replaceChildren(h('p', { cls: 'note' }, '이 기기에서는 3D를 표시할 수 없어 장비를 글로 보여 줍니다. 단면 그림, 설명, 퀴즈는 그대로 쓸 수 있습니다.'),
    ...(st?.equipment ?? []).map(e => h('article', { cls: 'eq' }, h('h4', {}, e.nameKo), h('p', {}, e.look), h('p', {}, e.motion))))
}

function refresh() {
  const over = mode === 'overview', s = list[ids.indexOf(current)]
  document.body.classList.toggle('overview', over)
  paintNav(current, over)
  const right = ids.reduce((n, id) => n + (data.stations[id] ? progress.score(data.stations[id]) : 0), 0), all = ids.reduce((n, id) => n + (data.stations[id]?.quiz.length ?? 0), 0)
  $('#progress').replaceChildren('방문 ', h('b', {}, `${progress.visitedCount()}/${ids.length}`), ' · 퀴즈 정답 ', h('b', {}, `${right}/${all}`))
  $('#here').replaceChildren(h('b', {}, over ? '공정 지도' : `▾ ${current.slice(0, 2)} ${s.name}`), h('small', {}, `방문 ${progress.visitedCount()}/${ids.length} · 정답 ${right}/${all}`))
  overBtn.setAttribute('aria-pressed', over); freeBtn.setAttribute('aria-pressed', mode === 'free')
  intro.hidden = !over; walkUi.hidden = mode !== 'free'; tools.hidden = mode === 'free' || !engine
  startBtn.textContent = progress.visitedCount() ? `${current.slice(0, 2)} ${s.name}부터 이어 보기` : '투어 시작'
  where.hidden = over || mode === 'free'
  dock.style.display = mode === 'free' ? 'none' : ''
  where.replaceChildren(...(s.loop ? [h('span', { cls: 'chip loop' }, '↻ 층마다 골라 되풀이하는 구간')] : []),
    ...(selected ? [h('button', { cls: 'btn', onclick: unfocus }, '← 스테이션 전체')] : []))
  if (!engine) return
  for (const id of ids) {
    const sc = scenes[id], on = !over && id === current
    if (sc?.mod) { sc.group.visible = on; sc.still.visible = !on }
    fab.bays[id].tag.show = over
    if (sc) for (const e of Object.values(sc.equipment)) { e.tag.show = on && !selected }
  }
  if (!selected) engine.mark(null)
  engine.setTint(!over && modules[current]?.tint === 'yellow' ? 'yellow' : 'white')
  engine.lightAt(bayPosition(ids.indexOf(current)))
}

// ---------------- 입력 ----------------
const WALK = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', KeyQ: 'tl', KeyE: 'tr' }
addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey || $('#mapdlg').open) return
  if (e.key === 'Escape') { if (mode === 'free') goTo(current); else if (selected) unfocus(); return }
  if (e.target.closest?.('input,[role=tablist]')) return
  if (mode === 'free') { const k = WALK[e.code]; if (k) { e.preventDefault(); engine.free.keys.add(k) } return }
  if (e.key === 'ArrowRight') act.next()
  else if (e.key === 'ArrowLeft' && mode === 'station') act.prev()
  else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); playBtn.click() }
})
// 마우스로 누른 버튼에 초점이 남으면 Space가 그 버튼을 다시 누른다. 키보드로 누른 버튼(detail 0)과 탭은 초점을 둔다.
let pointer = false
addEventListener('pointerdown', () => { pointer = true }, true)
addEventListener('keydown', () => { pointer = false }, true)
addEventListener('click', e => { const b = e.detail > 0 && e.target.closest?.('button:not([role=tab])'); if (b && b === document.activeElement) b.blur() })
// 창을 닫으면 브라우저가 창을 연 버튼으로 초점을 돌려놓는다.
$('#mapdlg').addEventListener('close', () => { if (pointer) document.activeElement?.blur() })
addEventListener('keyup', e => { const k = WALK[e.code]; if (k && engine) engine.free.keys.delete(k) })
addEventListener('blur', () => engine?.free.keys.clear())
addEventListener('hashchange', () => readHash(false))
engine?.pick(hit => {
  if (!hit) return
  if (mode === 'overview') { if (hit.station) goTo(hit.station) } else if (mode === 'station' && hit.equip && hit.station === current) focus(hit.equip)
})
if (engine) {
  engine.free.limit = { x: 56, z: 37.5 }
  engine.free.boxes = Object.values(scenes).flatMap(s => Object.values(s.equipment).map(e => e.box))
    .concat(ids.map(id => { const p = bayPosition(ids.indexOf(id)); return new THREE.Box3(new THREE.Vector3(p.x - 10, 0, p.z - 7), new THREE.Vector3(p.x + 10, 5, p.z - 6.7)) }))
}
const sizes = new ResizeObserver(() => { engine?.resize(phone.on); sizeSection() })
sizes.observe(host); sizes.observe(sectionCanvas)

// ---------------- 반복 ----------------
let lastT = 0, broken = new Set()
function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.1, Math.max(0, (now - lastT) / 1000))
  lastT = now
  const run = mode !== 'overview' && tl.playing
  if (run) { tl.tick(dt); clock += dt }
  const f = { beat: tl.beat, step: tl.step, p: tl.p, time: clock, dt: run ? dt : 0 }
  if (mode !== 'overview') {
    const sc = scenes[current]
    if (sc?.mod && sc.update && !broken.has(current)) { try { sc.update(f) } catch (e) { broken.add(current); report(e) } }
    if (sc?.mod) for (const e of Object.values(sc.equipment)) e.tag.el.classList.toggle('work', !!e.beats?.includes(f.beat))
    // 접혔거나 화면이 낮아 그릴 자리가 없으면 건너뛴다. 그림의 오류가 3D까지 멈추지 않게 한다.
    const W = sectionCanvas.clientWidth, H = sectionCanvas.clientHeight
    if (mode === 'station' && W > 60 && H > 60 && !broken.has('그림' + current)) try {
      if (hasSection) section.draw(f.beat, f.p, f.time)
      else if (inset) {
        // 확대 그림은 폭 420 이상을 기준으로 그렸다. 더 좁으면 글자가 잘리지 않게 통째로 줄인다.
        const fit = Math.min(1, W / 420), r = sectionCanvas.width / W * fit
        insetCtx.setTransform(r, 0, 0, r, 0, 0); insetCtx.clearRect(0, 0, W / fit, H / fit)
        inset.draw(insetCtx, W / fit, H / fit, f)
      }
    } catch (e) { broken.add('그림' + current); report(e) }
    beatEls.forEach((e, i) => {
      const k = e.parts ? e.parts.indexOf(f.beat) : -1, on = e.parts ? k >= 0 : i === (f.p > 0.5 ? 1 : 0)
      const mark = (b, v) => { if (v) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current') }
      mark(e.b, on); e.subs.forEach((b, n) => mark(b, n === k))
      if (on) { phone.step(`${e.n ?? i + 1}${e.subs.length ? '-' + (k + 1) : ''}/${beatEls.length} ${e.t}`); phone.fill(k >= 0 ? f.p : 0) }
      e.bar.style.transform = `scaleX(${k >= 0 ? (k + f.p) / e.parts.length : 0})`
      // 화면이 작아 목록이 넘치면 목록 안에서만 움직여 현재 줄을 보인다.
      if (on && shownBeat !== i && beatList.clientHeight) {
        shownBeat = i
        const y = e.li.offsetTop - beatList.offsetTop
        if (y < beatList.scrollTop) beatList.scrollTop = y - 4
        else if (y + e.li.offsetHeight > beatList.scrollTop + beatList.clientHeight) beatList.scrollTop = y + e.li.offsetHeight + 4 - beatList.clientHeight
      }
    })
    // 단계마다 그림을 읽는 데 필요한 말이 있으면 덧붙인다.
    if (hasSection) { const t = ['크기 비율은 실제와 다름', modules[current]?.section?.steps[f.beat]?.note].filter(Boolean).join(' · '); if (dockNote.textContent !== t) dockNote.textContent = t }
    if (modules[current]) panel.step(f.step)
    if (mode === 'free') {
      const c = engine.camera.position, near = ids.find((_, i) => { const p = bayPosition(i); return Math.abs(c.x - p.x) < 10 && c.z > p.z - 7 && c.z < p.z + 10.5 })
      if (near && near !== current) { setCurrent(near); progress.visit(near); refresh() }
    }
  }
  if (engine) {
    if (!reduced) fab.update(now / 1000)
    for (const id of ids) fab.bays[id].wall.visible = engine.camera.position.z > fab.bays[id].wall.getWorldPosition(tmp).z - 0.2
    fab.side.visible = engine.camera.position.x < fab.side.position.x - 0.2
    if (mode === 'overview' || !phone.covered) engine.frame(dt)
  }
}
const tmp = new THREE.Vector3()

window.__MINIFAB__ = {
  stations: built, goTo: id => goTo(id), current: () => current,
  // 제작용: 특정 순간에 멈춰 보기(scripts/shot.mjs가 쓴다)
  seek: (beat, p = 0.5) => { engine?.fixQuality(); hold(p); tl.jump(beat, p) }, focus: eq => focus(eq), overview: () => overview({ instant: true })
}
engine?.resize()
panel.open(current)
if (!engine) paintText()
if (!readHash(true)) { loadDock(current); overview({ instant: true }) }
requestAnimationFrame(t => { lastT = t; frame(t); document.documentElement.dataset.minifab = 'ready' })
