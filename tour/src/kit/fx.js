// 입자와 공기 흐름
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

let dot
const dotTex = () => {
  if (dot) return dot
  const c = document.createElement('canvas')
  c.width = c.height = 32
  const x = c.getContext('2d')
  x.fillStyle = '#fff'
  x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill()
  return dot = new THREE.CanvasTexture(c)
}

/** 입자 모음. spawn({x,y,z,vx,vy,vz,life})로 내보내고 step(dt, fn)으로 움직인다. fn(입자, dt)는 선택. */
export function particles({ max = 200, color = 0x8a4b1f, size = 0.09, opacity = 0.9 } = {}) {
  const pos = new Float32Array(max * 3).fill(-999), geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, map: dotTex(), alphaTest: 0.4, transparent: true, opacity, sizeAttenuation: true }))
  pts.frustumCulled = false
  pts.raycast = () => {}
  const list = Array.from({ length: max }, () => ({ life: 0 }))
  let next = 0
  pts.spawn = o => { Object.assign(list[next], { vx: 0, vy: 0, vz: 0, life: 2 }, o); next = (next + 1) % max }
  pts.step = (dt, fn) => {
    list.forEach((q, i) => {
      if (q.life > 0) {
        q.life -= dt
        fn?.(q, dt)
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt
      }
      if (q.life > 0) { pos[i * 3] = q.x; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = q.z } else pos[i * 3 + 1] = -999
    })
    geo.attributes.position.needsUpdate = true
  }
  pts.clear = () => { list.forEach(q => { q.life = 0 }); pts.step(0) }
  return pts
}

const UP = new THREE.Vector3(0, 1, 0)
/**
 * 화살표 떼. set(i, 위치, 방향, 크기)로 하나씩 놓고 commit()으로 반영한다. 크기 0이면 숨는다.
 * 공기, 가스, 이온처럼 방향이 중요한 흐름에 쓴다.
 */
export function arrows({ count, color = 0x4aa3d8, opacity = 0.7, length = 0.5, width = 0.035 }) {
  const s = new THREE.Shape()
  s.moveTo(-width / 2, length); s.lineTo(-width / 2, width * 4); s.lineTo(-width * 1.8, width * 4); s.lineTo(0, 0)
  s.lineTo(width * 1.8, width * 4); s.lineTo(width / 2, width * 4); s.lineTo(width / 2, length); s.closePath()
  const mesh = new THREE.InstancedMesh(mergeGeometries([new THREE.ShapeGeometry(s), new THREE.ShapeGeometry(s).rotateY(Math.PI / 2)]),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), count)
  mesh.frustumCulled = false
  mesh.raycast = () => {}
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), k = new THREE.Vector3()
  mesh.set = (i, pos, dir, scale = 1) => {
    q.setFromUnitVectors(UP, v.copy(dir).normalize().negate())
    mesh.setMatrixAt(i, m.compose(pos, q, k.setScalar(Math.max(scale, 1e-4))))
  }
  mesh.commit = () => { mesh.instanceMatrix.needsUpdate = true }
  return mesh
}
