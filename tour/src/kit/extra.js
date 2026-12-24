// 내부가 보이는 원통 챔버, 무늬 있는 웨이퍼, 세운 웨이퍼 묶음
import * as THREE from 'three'
import { M, box, geo, group } from './base.js'
import { FIELD, FIELDS, wafer } from './wafer.js'

const shellMat = new THREE.MeshStandardMaterial({ color: 0xc9d3da, metalness: 0.45, roughness: 0.38, side: THREE.DoubleSide })
/** 앞쪽을 튼 원통 벽. from, to는 각도(도)이고 0이 +z(관람객 쪽), 90이 +x쪽이다. y는 바닥 높이. */
export function shell(r, h, { mat = shellMat, from = 70, to = 290, rTop = r, x = 0, y = 0, z = 0 } = {}) {
  const a = from * Math.PI / 180, len = (to - from) * Math.PI / 180
  const m = new THREE.Mesh(geo(`sh${r},${rTop},${h},${from},${to}`, () => new THREE.CylinderGeometry(rTop, r, h, 48, 1, true, a, len)), mat)
  m.position.set(x, y + h / 2, z)
  m.castShadow = m.receiveShadow = !mat.transparent
  return m
}

/** 03 포토와 같은 칸 무늬. top은 남은 막의 색, open은 열린 곳에 보이는 색. */
export function paintPattern(w, top, open) {
  w.draw(c => {
    c.fillStyle = top; c.fillRect(-1, -1, 2, 2)
    c.fillStyle = open
    for (const [x, y] of FIELDS) {
      const s = FIELD - 0.03, l = x - s / 2, t = y - s / 2
      for (let k = 0; k < 4; k++) c.fillRect(l + 0.03 + k * 0.09, t + 0.03, 0.045, s * 0.56)
      c.fillRect(l + 0.03, t + s * 0.72, s - 0.06, 0.05); c.fillRect(l + 0.03, t + s * 0.88, s * 0.5, 0.035)
    }
  }, 'pat' + top + open)
}

/** 두 색 사이의 색을 '#rrggbb'로 돌려준다. */
export const mixColor = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.round(k * 24) / 24).getHexString()

/** 웨이퍼를 세워 꽂은 운반대. 앞면이 +z를 본다. 바닥이 y=0, 폭 약 2r. front는 맨 앞 웨이퍼다. */
export function cassette({ r = 0.42, count = 6, gap = 0.13 } = {}) {
  const g = group(), d = (count - 1) * gap
  for (let i = 0; i < count; i++) {
    const w = wafer({ r, px: i === count - 1 ? 256 : 32 })
    w.rotation.x = Math.PI / 2
    w.position.set(0, r + 0.07, i * gap - d / 2)
    g.add(w)
    g.front = w
  }
  for (const s of [-1, 1]) g.add(box(0.05, 0.07, d + 0.2, M.white, { x: s * r * 0.6, y: 0.05 }), box(0.05, 0.05, d + 0.2, M.white, { x: s * r * 0.97, y: r * 0.72 }))
  for (const s of [-1, 1]) g.add(box(r * 2 + 0.06, r * 0.72 + 0.05, 0.03, M.glass, { z: s * (d / 2 + 0.09) }))
  g.wafers = g.children.filter(o => o.draw)
  return g
}
