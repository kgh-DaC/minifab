// 웨이퍼 이송 로봇
import { M, box, cyl, group, lerp, seg } from './base.js'

/**
 * 두 마디 로봇 팔. 부모 좌표계의 x축 레일(z = railZ) 위를 움직인다.
 * reach(x, y, z, railX): 손끝을 해당 위치로 보낸다. y는 웨이퍼 아랫면 높이.
 * transfer(q, from, to, wafer): q가 0~1로 갈 때 from에서 집어 to에 놓는다.
 *   from, to = { x, y, z, rail }이고 rail은 그 자리에 갈 때 몸통의 x 위치다. 웨이퍼는 로봇과 같은 부모에 있어야 한다.
 */
export function robotArm({ railZ = 0, y = 0.9, link = 0.98, height = 0.55 } = {}) {
  const g = group(), body = group([], { y, z: railZ }), L = link
  const lift = cyl(0.13, 0.13, 1, M.steel)
  body.add(box(0.7, 0.12, 0.5, M.dark, { r: 0.03 }), cyl(0.24, 0.27, 0.26, M.white, { y: 0.1 }), lift)
  const shoulder = group([], { y: height }), elbow = group([], { x: L, y: 0.09 }), wrist = group([], { x: L, y: 0.07 })
  shoulder.add(cyl(0.17, 0.17, 0.1, M.blue), box(L, 0.08, 0.2, M.white, { x: L / 2, y: 0.01, r: 0.03 }), elbow)
  elbow.add(cyl(0.13, 0.13, 0.09, M.blue), box(L, 0.06, 0.16, M.white, { x: L / 2, y: 0.01, r: 0.025 }), wrist)
  wrist.add(cyl(0.09, 0.09, 0.06, M.dark), box(0.34, 0.025, 0.1, M.steel, { x: -0.1, y: 0.05 }),
    box(0.62, 0.025, 0.08, M.steel, { x: 0.08, y: 0.05, z: 0.16 }), box(0.62, 0.025, 0.08, M.steel, { x: 0.08, y: 0.05, z: -0.16 }))
  body.add(shoulder)
  g.add(body)
  const TOP = 0.09 + 0.07 + 0.075
  g.reach = (x, wy, z, railX) => {
    const dx = x - railX, dz = z - railZ
    const dist = Math.min(Math.max(Math.hypot(dx, dz), 0.25), L * 2 - 0.001)
    const dir = Math.atan2(-dz, dx), bend = Math.acos(dist / (2 * L))
    body.position.x = railX
    shoulder.position.y = wy - y - TOP
    lift.scale.y = Math.max(shoulder.position.y, 0.05)
    lift.position.y = lift.scale.y / 2
    shoulder.rotation.y = dir + bend
    elbow.rotation.y = -2 * bend
    wrist.rotation.y = bend
  }
  // 접은 자세의 손끝은 몸통에서 목표 쪽으로 0.45 떨어진 곳에 둔다.
  const tucked = s => {
    const dx = s.x - s.rail, dz = s.z - railZ, k = 0.45 / Math.hypot(dx, dz)
    return { a: Math.atan2(dz, dx), r: 0.45, k }
  }
  g.transfer = (q, from, to, wafer) => {
    const A = tucked(from), B = tucked(to)
    const full = s => Math.hypot(s.x - s.rail, s.z - railZ)
    let rail, ang, rad, wy
    if (q < 0.45) {
      const out = seg(q, 0.12, 0.28) * (1 - seg(q, 0.31, 0.45))
      rail = from.rail; ang = A.a; rad = lerp(A.r, full(from), out); wy = from.y + 0.1 * seg(q, 0.28, 0.32)
    } else if (q < 0.65) {
      const k = seg(q, 0.45, 0.65)
      let d = B.a - A.a
      d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI
      rail = lerp(from.rail, to.rail, k); ang = A.a + d * k; rad = 0.45; wy = lerp(from.y, to.y, k) + 0.1
    } else {
      const out = seg(q, 0.65, 0.8) * (1 - seg(q, 0.86, 1))
      rail = to.rail; ang = B.a; rad = lerp(B.r, full(to), out); wy = to.y + 0.1 * (1 - seg(q, 0.8, 0.85))
    }
    const x = rail + Math.cos(ang) * rad, z = railZ + Math.sin(ang) * rad
    g.reach(x, wy, z, rail)
    if (wafer) {
      if (q < 0.3) wafer.position.set(from.x, from.y, from.z)
      else if (q < 0.84) wafer.position.set(x, wy, z)
      else wafer.position.set(to.x, to.y, to.z)
    }
  }
  /** 한 자리 앞에서 팔을 접고 기다린다. */
  g.park = s => {
    const A = tucked(s)
    g.reach(s.rail + Math.cos(A.a) * A.r, s.y + 0.1, railZ + Math.sin(A.a) * A.r, s.rail)
  }
  return g
}
