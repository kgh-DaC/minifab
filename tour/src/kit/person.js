// 사람. 키 약 1.75, 기본 방향은 +z를 본다.
import * as THREE from 'three'
import { M, box, capsule, cyl, group, sphere } from './base.js'

const skin = new THREE.MeshStandardMaterial({ color: 0xe6b796, roughness: 0.8 })
const hair = new THREE.MeshStandardMaterial({ color: 0x2c2523, roughness: 0.9 })
const shirt = new THREE.MeshStandardMaterial({ color: 0x4f7ea8, roughness: 0.9 })
const jeans = new THREE.MeshStandardMaterial({ color: 0x3a4a63, roughness: 0.9 })
const shoe = new THREE.MeshStandardMaterial({ color: 0x7a4a35, roughness: 0.8 })
const glove = new THREE.MeshStandardMaterial({ color: 0x9cc7e6, roughness: 0.7 })
const visor = new THREE.MeshStandardMaterial({ color: 0x2b4256, roughness: 0.25 })

/**
 * wear({ hood, suit, boots, gloves }): 입은 것만 true.
 * pose({ walk, arms }): walk는 걸음 위상(라디안), arms는 팔 드는 정도 0~1.
 */
export function person() {
  const g = group(), P = {}
  const head = group([sphere(0.125, skin), box(0.03, 0.03, 0.03, skin, { y: -0.03, z: 0.125 })], { y: 1.57 })
  P.hair = sphere(0.137, hair, { y: 0.03, z: -0.018 })
  P.hood = group([sphere(0.155, M.cloth, { y: 0.005, z: -0.02 }), cyl(0.12, 0.21, 0.17, M.cloth, { y: -0.24 }),
    box(0.2, 0.05, 0.05, visor, { y: 0.0, z: 0.115, r: 0.02 }), box(0.17, 0.09, 0.06, M.cloth, { y: -0.095, z: 0.11, r: 0.025 })])
  head.add(P.hair, P.hood)
  const torso = (r, len, mat) => { const m = capsule(r, len, mat, { y: 1.13 }); m.scale.z = 0.72; return m }
  P.shirt = torso(0.19, 0.32, shirt)
  P.suit = group([torso(0.215, 0.38, M.cloth), box(0.012, 0.5, 0.01, M.grey, { y: 0.88, z: 0.156 })])
  g.add(head, P.shirt, P.suit)
  const limb = (x, y, len, r, bare, tipBare, tipOn, foot) => {
    const j = group([], { x, y })
    const a = capsule(r, len, bare, { y: -len / 2 - r * 0.4 }), b = capsule(r * 1.22, len, M.cloth, { y: -len / 2 - r * 0.4 })
    const end = -len - r * 1.1
    const tip = mat => foot ? box(0.12, 0.09, 0.27, mat, { y: end - 0.04, z: 0.05, r: 0.035 }) : sphere(r * 1.15, mat, { y: end })
    const t0 = tip(tipBare), t1 = foot ? group([tip(tipOn), cyl(r * 1.35, r * 1.35, 0.26, tipOn, { y: end + 0.02 })]) : group([tip(tipOn), cyl(r * 1.3, r * 1.15, 0.12, tipOn, { y: end + 0.02 })])
    t1.scale.setScalar(1.08)
    j.add(a, b, t0, t1)
    g.add(j)
    return { j, a, b, t0, t1 }
  }
  const arms = [-1, 1].map(s => limb(s * 0.25, 1.38, 0.46, 0.055, shirt, skin, glove, false))
  const legs = [-1, 1].map(s => limb(s * 0.1, 0.86, 0.66, 0.075, jeans, shoe, M.cloth, true))
  g.wear = ({ hood = false, suit = false, boots = false, gloves = false } = {}) => {
    P.hood.visible = hood; P.hair.visible = !hood
    P.suit.visible = suit; P.shirt.visible = !suit
    for (const l of [...arms, ...legs]) { l.a.visible = !suit; l.b.visible = suit }
    for (const l of arms) { l.t0.visible = !gloves; l.t1.visible = gloves }
    for (const l of legs) { l.t0.visible = !boots; l.t1.visible = boots }
  }
  g.pose = ({ walk = null, arms: up = 0 } = {}) => {
    const s = walk === null ? 0 : Math.sin(walk)
    legs[0].j.rotation.x = s * 0.45; legs[1].j.rotation.x = -s * 0.45
    arms.forEach((l, i) => {
      l.j.rotation.x = (i ? s : -s) * 0.35 * (1 - up)
      l.j.rotation.z = (i ? 1 : -1) * (0.1 + up * 2.3)
    })
    g.userData.bob = walk === null ? 0 : Math.abs(Math.cos(walk)) * 0.025
  }
  g.wear({ hood: true, suit: true, boots: true, gloves: true })
  g.pose()
  return g
}
