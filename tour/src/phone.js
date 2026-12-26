// 휴대폰 화면 구성. 좁은 화면에서는 그림(3D·확대 그림)과 설명을 한꺼번에 쌓지 않고 크기를 바꿔 가며 본다.
//   split: 그림 + 설명   read: 설명만 크게   big: 3D와 확대 그림만 크게
// 배치는 index.html의 body.phone 규칙이 맡고, 여기서는 상태만 바꾼다.
import { h } from './ui.js'

export function createPhone({ move, toggle }) {
  const small = matchMedia('(max-width:720px),(max-height:500px)'), wide = matchMedia('(min-aspect-ratio:5/4)')
  const root = document.body, size = { study: 'split', read: 'read' } // 직무·퀴즈는 그림이 필요 없어 글부터 크게 연다.
  let kind = 'study', big = false, vis = '3d'
  const now = () => big ? 'big' : size[kind]

  const pick = v => () => { vis = v; apply() }
  const b3d = h('button', { onclick: pick('3d') }, '3D'), bCut = h('button', { onclick: pick('cut') }, '단면')
  const name = h('span', { cls: 'name' }), bar = h('i'), play = h('button', { cls: 'btn', onclick: toggle })
  const el = h('div', { id: 'stepbar', role: 'group', 'aria-label': '그림과 작업 단계' },
    h('div', { cls: 'seg' }, b3d, bCut), h('button', { cls: 'btn primary back', onclick: () => { big = false; if (size[kind] === 'read') size[kind] = 'split'; apply() } }, '설명 보기'),
    h('button', { cls: 'btn', 'aria-label': '앞 단계', onclick: () => move(-1) }, '‹'), h('div', { cls: 'now' }, name, bar),
    h('button', { cls: 'btn', 'aria-label': '다음 단계', onclick: () => move(1) }, '›'), play)
  const textBtn = h('button', { cls: 'btn ph', id: 'textsize', onclick: () => { size[kind] = size[kind] === 'read' ? 'split' : 'read'; apply() } })
  const bigBtn = () => h('button', { cls: 'btn wide ph bigger', onclick: () => { big = true; apply() } }, '크게')

  function apply() {
    root.classList.toggle('phone', small.matches); root.classList.toggle('wide', wide.matches)
    root.dataset.size = now(); root.dataset.vis = vis
    b3d.setAttribute('aria-pressed', vis === '3d'); bCut.setAttribute('aria-pressed', vis === 'cut')
    textBtn.textContent = now() === 'read' ? '그림 보기' : '글 크게'
  }
  small.addEventListener('change', apply); wide.addEventListener('change', apply)
  apply()
  return {
    el, textBtn, bigBtn,
    get on() { return small.matches },
    /** 3D가 다른 화면에 가려 그릴 필요가 없는 상태 */
    get covered() { return small.matches && (now() === 'read' || now() === 'split' && vis === 'cut') },
    tab(t) { kind = t === 'career' || t === 'quiz' ? 'read' : 'study'; apply() },
    /** 단계나 장비를 고르면 결과가 보이도록 그림을 연다. */
    picture(v = vis) { vis = v; size.study = 'split'; apply() },
    cutName(t) { bCut.textContent = t },
    playing(on) { play.textContent = on ? '❚❚' : '▶'; play.setAttribute('aria-label', on ? '멈춤' : '재생') },
    step(text) { if (name.textContent !== text) name.textContent = text },
    fill(k) { bar.style.transform = `scaleX(${k})` }
  }
}
