// 화면 요소. 설명문은 모두 content/ 데이터에서 온다. 여기에는 버튼과 제목만 쓴다.
import { ZONES } from './fab.js'
import { progress } from './progress.js'

export const $ = s => document.querySelector(s)
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
    else if (k === 'z') el.style.setProperty('--z', v)
    else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v
    else el.setAttribute(k === 'cls' ? 'class' : k, v === true ? '' : v)
  }
  el.append(...kids.flat(Infinity).filter(k => k !== null && k !== undefined && k !== false))
  return el
}

const num = id => id.slice(0, 2)
const fold = (title, items, open) => items.length ? h('details', { open }, h('summary', {}, title), items) : null
const item = (head, ...lines) => h('div', { cls: 'item' }, h('b', {}, head), lines.filter(Boolean).map(l => h('span', {}, l)))
const sources = list => fold('출처', [h('ul', {}, list.map(s => h('li', {}, s.url ? h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.title) : s.title)))])

const TABS = [['process', '공정'], ['equipment', '장비'], ['career', '직무'], ['quiz', '퀴즈']]

export function createPanel(data, act) {
  const root = $('#panel'), head = h('header'), content = h('div', { id: 'content', role: 'tabpanel', tabindex: '0' })
  const tabs = TABS.map(([id, name]) => h('button', { role: 'tab', id: 'tab-' + id, 'aria-controls': 'content', onclick: () => show(id) }, name))
  const list = h('div', { role: 'tablist', 'aria-label': '설명 종류', onkeydown: e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!d) return
    e.preventDefault(); e.stopPropagation()
    const n = (TABS.findIndex(t => t[0] === tab) + d + 4) % 4
    show(TABS[n][0]); tabs[n].focus()
  } }, tabs)
  root.append(head, h('div', { cls: 'tabs' }, list, act.textBtn), content)
  let id, tab = 'process', sel = null, stepEls = [], stepNow = -1

  const views = {
    process(s) {
      stepEls = s.steps.map((st, i) => h('li', {}, h('button', { onclick: () => { act.step(i); stepEls[i].scrollIntoView({ block: 'nearest' }) }, title: '이 단계 보기' }, `${i + 1}. ${st.title}`), h('p', {}, st.detail)))
      return [
        h('p', { cls: 'hook' }, s.hook), h('p', {}, s.purpose),
        fold('가이드 해설', [h('p', {}, s.narration)]),
        h('h3', {}, '작업 순서'), h('ol', { cls: 'steps' }, stepEls),
        h('h3', {}, '공정 전과 후'), h('div', { cls: 'ba' }, h('div', {}, h('b', {}, '전'), s.waferBefore), h('div', {}, h('b', {}, '후'), s.waferAfter)),
        h('h3', {}, '더 알아보기'),
        fold('재료', s.materials.map(m => item(m.name, m.use))),
        fold('관리 변수', s.parameters.map(m => item(m.name, m.why, m.example && `예: ${m.example}`))),
        fold('대표 불량', s.defects.map(m => item(m.name, `원인: ${m.cause}`, `확인: ${m.check}`))),
        fold('안전', s.safety.map(m => item(m.hazard, `보호: ${m.protection}`))),
        fold('자주 하는 오해', s.misconceptions.map(m => item(`✕ ${m.wrong}`, `○ ${m.right}`))),
        sources(s.sources)
      ]
    },
    equipment(s) {
      return s.equipment.map(e => h('article', { cls: 'eq' + (sel === e.id ? ' sel' : ''), 'data-eq': e.id },
        h('h4', {}, e.nameKo), h('div', { cls: 'sub' }, e.nameEn),
        h('dl', {}, [['하는 일', e.role], ['원리', e.principle], ['생김새', e.look], ['움직임', e.motion]].map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])),
        act.canFocus(id, e.id) && h('button', { cls: 'btn', onclick: () => sel === e.id ? act.unfocus() : act.focus(e.id) }, sel === e.id ? '전체로 돌아가기' : '가까이 보기')))
    },
    career() {
      const c = data.careers[id]
      if (!c) return [h('p', {}, '직무 자료가 아직 없습니다.')]
      const use = list => list.map(k => item(k.item, k.usedWhen))
      return [
        h('h3', {}, '이곳에서 일하는 사람'),
        c.roles.map(r => h('article', { cls: 'eq' }, h('h4', {}, r.title), h('p', { cls: 'sub' }, r.mission), h('ul', {}, r.tasks.map(t => h('li', {}, t))))),
        h('h3', {}, '필요한 능력'), fold('지식', use(c.knowledge), true), fold('기술', use(c.skills), true), fold('태도', use(c.attitudes), true),
        h('h3', {}, '현장 이야기'), h('p', {}, c.dayInLife),
        h('h3', {}, '지금 시작할 수 있는 일'), h('ul', {}, c.startNow.map(t => h('li', {}, t))),
        fold('NCS 능력단위', [h('ul', {}, c.ncs.map(n => h('li', {}, `${n.name} (${n.code})`)))]),
        fold('관련 전공과 자격', [h('ul', {}, c.majorsAndCerts.map(t => h('li', {}, t)))]), sources(c.sources)
      ]
    },
    quiz(s) {
      const done = s.quiz.filter((_, i) => progress.answer(id, i) !== undefined).length
      return [
        s.quiz.map((q, i) => {
          const a = progress.answer(id, i), answered = a !== undefined
          return h('fieldset', {}, h('legend', {}, `${i + 1}. ${q.q}`), h('div', {}, q.choices.map((c, n) => {
            const good = answered && n === q.answer, bad = answered && n === a && !good
            return h('label', { cls: good ? 'good' : bad ? 'bad' : '' },
              h('input', { type: 'radio', name: `q${i}`, checked: n === a, disabled: answered, onchange: () => { progress.setAnswer(id, i, n); act.progress(); const y = content.scrollTop; render(); content.scrollTop = y; content.querySelectorAll('.why')[s.quiz.slice(0, i).filter((_, k) => progress.answer(id, k) !== undefined).length]?.focus() } }),
              h('span', {}, c, good && ' ○ 정답', bad && ' ✕ 내가 고른 답'))
          })), answered && h('div', { cls: 'why', tabindex: '-1' }, h('b', {}, a === q.answer ? '맞았습니다. ' : '다시 생각해 봅시다. '), q.why))
        }),
        done > 0 && h('button', { cls: 'btn', onclick: () => { progress.clearQuiz(id); act.progress(); render() } }, '퀴즈 다시 풀기')
      ]
    }
  }
  const render = () => {
    const s = data.stations[id], meta = data.map.stations.find(m => m.id === id)
    act.tab(tab)
    stepEls = []; stepNow = -1
    head.replaceChildren(h('small', {}, `${ZONES[meta.stage].name} 구역 · ${num(id)}`), h('h2', {}, meta.name))
    tabs.forEach((t, i) => { const on = TABS[i][0] === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1 })
    content.setAttribute('aria-labelledby', 'tab-' + tab)
    content.replaceChildren(...(s ? views[tab](s).flat(3).filter(Boolean) : [h('p', {}, '설명 자료가 아직 없습니다.')]))
  }
  const show = t => { tab = t; render(); content.scrollTop = 0 }
  return {
    open(next) { if (id !== next) tab = 'process'; id = next; sel = null; root.dataset.panelStation = id; render(); content.scrollTop = 0 },
    show,
    select(eq) {
      sel = eq
      if (eq) tab = 'equipment'
      if (tab === 'equipment') { render(); if (eq) content.querySelector(`[data-eq="${eq}"]`)?.scrollIntoView({ block: 'nearest' }) }
    },
    step(n) { if (n !== stepNow) { stepNow = n; stepEls.forEach((e, i) => e.classList.toggle('now', i === n)) } },
    render
  }
}

export function createNav(data, act) {
  const list = data.map.stations, btns = {}
  const groups = []
  for (const s of list) { if (groups.at(-1)?.[0].stage !== s.stage) groups.push([]); groups.at(-1).push(s) }
  const strip = h('div', { id: 'strip' }, groups.map(g => h('section', { style: `flex:${g.length} 1 0;--z:${ZONES[g[0].stage].css}` },
    h('h3', {}, ZONES[g[0].stage].name, g.some(s => s.loop) && h('span', {}, `↻ ${num(g.find(s => s.loop).id)}~${num(g.findLast(s => s.loop).id)} 층마다 골라 반복`)),
    h('ol', {}, g.map(s => h('li', { cls: s.loop ? 'loop' : '' }, btns[s.id] = h('button', { title: s.name, onclick: () => act.go(s.id) })))))))
  const prev = h('button', { cls: 'btn', onclick: act.prev }, '← 이전'), next = h('button', { cls: 'btn primary', onclick: act.next }, '다음 →')
  $('#nav').append(prev, strip, h('button', { id: 'here', cls: 'btn ph', onclick: act.map }), next)
  return (current, overview) => {
    const i = list.findIndex(s => s.id === current)
    prev.disabled = overview || i === 0
    next.disabled = !overview && i === list.length - 1
    next.textContent = overview ? '투어 시작 →' : '다음 →'
    for (const s of list) {
      const seen = progress.visited(s.id), quiz = data.stations[s.id] && progress.quizDone(data.stations[s.id])
      btns[s.id].replaceChildren(h('span', { cls: 'n' }, num(s.id), h('i', {}, (seen ? ' ✓' : '') + (quiz ? ' Q' : ''))), s.name.split(':')[0])
      btns[s.id].setAttribute('aria-label', `${num(s.id)} ${s.name}${seen ? ', 방문함' : ''}${quiz ? ', 퀴즈 완료' : ''}`)
      if (s.id === current && !overview) { btns[s.id].setAttribute('aria-current', 'step'); if (strip.scrollWidth > strip.clientWidth) btns[s.id].scrollIntoView({ block: 'nearest', inline: 'center' }) } else btns[s.id].removeAttribute('aria-current')
    }
  }
}

export function openMap(data, built, act) {
  const dlg = $('#mapdlg')
  const go = id => { dlg.close(); act.go(id) }
  const reset = h('button', { cls: 'btn', onclick: () => {
    if (reset.dataset.sure) { progress.reset(); act.progress(); openMap(data, built, act) } else { reset.dataset.sure = 1; reset.textContent = '한 번 더 누르면 방문·퀴즈 기록을 지웁니다' }
  } }, '기록 지우기')
  dlg.replaceChildren(h('div', { id: 'map' },
    h('header', {}, h('h2', {}, '공정 지도'), h('button', { cls: 'btn', onclick: () => dlg.close() }, '닫기')),
    h('div', { cls: 'grid' }, data.map.stations.map(s => {
      const st = data.stations[s.id], z = ZONES[s.stage]
      return h('button', { z: z.css, cls: s.loop ? 'loop' : '', onclick: () => go(s.id) },
        h('small', {}, `${num(s.id)} · ${z.name}${s.loop ? ' · ↻ 골라 반복' : ''}`), h('b', {}, s.name), h('small', {}, s.scope),
        h('span', { cls: 'state' }, [progress.visited(s.id) && '✓ 방문', st && progress.quizDone(st) && `퀴즈 ${progress.score(st)}/${st.quiz.length}`, !built.includes(s.id) && '모형 준비 중'].filter(Boolean).join(' · ')))
    })),
    h('footer', {}, '↻ 주황색 구간은 층마다 필요한 공정을 골라 되풀이합니다.', reset)))
  if (!dlg.open) dlg.showModal()
}
