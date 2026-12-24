// 장비 덮개, 표시등, FOUP, 적재대
import * as THREE from 'three'
import { M, box, cyl, glow, group } from './base.js'

const LAMP = { alarm: 0xe5484d, idle: 0xf2b134, run: 0x2fb36d }

/** 장비 위 3색 표시등. set('run' | 'idle' | 'alarm') */
export function signalTower() {
  const g = group([cyl(0.03, 0.03, 0.25, M.steel, { seg: 10 })])
  const lamps = {}
  Object.keys(LAMP).reverse().forEach((k, i) => {
    lamps[k] = cyl(0.075, 0.075, 0.13, glow(LAMP[k]), { y: 0.25 + i * 0.14, seg: 14, shadow: false })
    g.add(lamps[k])
  })
  g.set = state => { for (const k in lamps) lamps[k].material.color.set(LAMP[k]).multiplyScalar(k === state ? 1 : 0.28) }
  g.set('idle')
  return g
}

/**
 * 장비 덮개. 중심이 원점이고 바닥이 y=0이다.
 * deck: 내부 작업면 높이. 면마다 'solid' | 'glass' | 'none', top은 'half'(뒤쪽 절반만)도 된다.
 * 반환 그룹의 status('run'|'idle'|'alarm')로 표시등을 바꾼다.
 */
export function cover({ w, h, d, deck = 0.9, front = 'none', back = 'solid', left = 'solid', right = 'solid', top = 'glass', accent = M.blue, tower = true, frontRail = true }) {
  const g = group(), t = 0.07, ih = h - deck
  g.add(
    box(w, deck - 0.12, d, M.white, { y: 0.12, r: 0.05 }),
    box(w - 0.16, 0.12, d - 0.16, M.dark),
    box(w + 0.01, 0.07, d + 0.01, accent, { y: deck - 0.2, shadow: false }),
    box(w - 0.14, 0.03, d - 0.14, M.grey, { y: deck - 0.01 })
  )
  const wall = (kind, ww, dd, x, z) => {
    if (kind === 'solid') g.add(box(ww, ih, dd, M.white, { x, y: deck, z }))
    if (kind === 'glass') g.add(box(ww, ih, dd, M.glass, { x, y: deck, z }))
  }
  wall(back, w - 0.02, t, 0, -d / 2 + t / 2)
  wall(front, w - 0.02, 0.03, 0, d / 2 - 0.03)
  wall(left, t, d - 0.02, -w / 2 + t / 2, 0)
  wall(right, t, d - 0.02, w / 2 - t / 2, 0)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.1, ih, 0.1, M.panel, { x: sx * (w / 2 - 0.05), y: deck, z: sz * (d / 2 - 0.05) }))
  for (const sz of frontRail ? [-1, 1] : [-1]) g.add(box(w, 0.1, 0.1, M.panel, { y: h - 0.1, z: sz * (d / 2 - 0.05) }))
  for (const sx of [-1, 1]) g.add(box(0.1, 0.1, d, M.panel, { x: sx * (w / 2 - 0.05), y: h - 0.1 }))
  if (top === 'solid') g.add(box(w, 0.1, d, M.white, { y: h - 0.02, r: 0.03 }))
  if (top === 'half') g.add(box(w, 0.1, d * 0.5, M.white, { y: h - 0.02, z: -d * 0.25, r: 0.03 }))
  if (top === 'glass') g.add(box(w - 0.1, 0.02, d - 0.1, M.glass, { y: h - 0.05 }))
  const lamp = tower ? signalTower() : null
  if (lamp) { lamp.position.set(w / 2 - 0.25, h, -d / 2 + 0.25); g.add(lamp) }
  g.status = s => lamp?.set(s)
  return g
}

const foupMat = new THREE.MeshStandardMaterial({ color: 0x9fc3d6, transparent: true, opacity: 0.5, roughness: 0.2, depthWrite: false })
/** 웨이퍼 운반 용기(FOUP). 폭과 깊이 약 1, 높이 0.9. 문은 -z쪽이다. */
export function foup({ slots = 6 } = {}) {
  const g = group([
    box(1, 0.06, 0.95, M.dark, { r: 0.02 }),
    box(1, 0.74, 0.92, foupMat, { y: 0.06, r: 0.08 }),
    box(0.94, 0.7, 0.05, M.panel, { y: 0.08, z: -0.45 }),
    box(0.42, 0.07, 0.42, M.dark, { y: 0.8, r: 0.02 })
  ])
  const inst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.4, 0.4, 0.018, 28), M.steel, slots)
  const m = new THREE.Matrix4()
  for (let i = 0; i < slots; i++) inst.setMatrixAt(i, m.makeTranslation(0, 0.16 + i * 0.56 / slots, 0))
  g.add(inst)
  return g
}

/** FOUP을 올리는 받침대. 윗면 높이는 deck이다. */
export const loadPort = ({ deck = 0.9 } = {}) => group([
  box(1.1, deck - 0.06, 0.95, M.white, { r: 0.04 }),
  box(1.0, 0.06, 0.9, M.dark, { y: deck - 0.06 }),
  box(0.3, 0.05, 0.02, glow(0x2fb36d), { y: deck - 0.25, z: 0.48, shadow: false })
])
