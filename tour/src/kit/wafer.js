// 웨이퍼와 표면 그림
import * as THREE from 'three'
import { M, geo } from './base.js'

const waferGeo = () => geo('wafer', () => {
  const a = 0.045, s = new THREE.Shape()
  s.absarc(0, 0, 1, -Math.PI / 2 + a, Math.PI * 1.5 - a, false)
  s.lineTo(0, -0.93) // 노치
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false, curveSegments: 56 })
  const p = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2 + 0.5, p.getY(i) / 2 + 0.5)
  g.rotateX(-Math.PI / 2)
  return g
})

export const FILM = { bare: '#aeb9c4', oxide: '#7f86c9', resist: '#ef9a3c', exposed: '#c9641f', metal: '#c9824f' }

/**
 * 웨이퍼 한 장. draw(fn)으로 표면을 그린다. fn(ctx)의 좌표는 중심 0, 반지름 1이다.
 * key를 주면 값이 바뀔 때만 다시 그리므로 매 프레임 불러도 된다.
 */
export function wafer({ r = 0.58, film = FILM.bare, px = 320 } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = px
  const ctx = canvas.getContext('2d')
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  const mesh = new THREE.Mesh(waferGeo(), [new THREE.MeshStandardMaterial({ map: tex, metalness: 0.25, roughness: 0.28 }), M.steel])
  mesh.scale.setScalar(r)
  mesh.castShadow = true
  let last
  mesh.draw = (fn, key) => {
    if (key !== undefined && key === last) return
    last = key
    ctx.setTransform(px / 2, 0, 0, px / 2, px / 2, px / 2)
    fn(ctx)
    tex.needsUpdate = true
  }
  mesh.fill = color => mesh.draw(c => { c.fillStyle = color; c.fillRect(-1, -1, 2, 2) }, 'fill' + color)
  mesh.fill(film)
  return mesh
}

/** 노광 칸 12개의 중심(반지름 1 기준)과 한 변의 길이. 뱀처럼 이어지는 순서다. */
export const FIELD = 0.42
export const FIELDS = (() => {
  const out = [], c = [-0.66, -0.22, 0.22, 0.66]
  c.forEach((y, r) => (r % 2 ? [...c].reverse() : c).forEach(x => { if (Math.abs(x) + Math.abs(y) < 1.2) out.push([x, y]) }))
  return out
})()
