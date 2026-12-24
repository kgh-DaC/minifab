// 팹 전체 배치: 구역 바닥, 뒷벽 표지, 견학 동선, 반복 구간, 천장 이송 장치(OHT), 준비 중 자리
import * as THREE from 'three'
import { M, arrows, box, cyl, foup, glow, group, screen, sign, fitText, FONT } from './kit/index.js'

export const BAY = { w: 20, d: 14 }
const COL = 21, ROW = 26

export const ZONES = {
  prep: { name: '입장', mark: '입', floor: 0xa9cbbd, css: '#3f7d68' },
  front: { name: '전공정', mark: '전', floor: 0xa8c4de, css: '#2a659c' },
  test: { name: '테스트', mark: '검', floor: 0xc3b5dd, css: '#6b4fa0' },
  back: { name: '후공정', mark: '후', floor: 0xe0c6a0, css: '#96611c' }
}

/** 5칸 × 3줄. 줄마다 방향을 바꿔 동선이 끊기지 않게 한다. */
export const bayPosition = i => {
  const row = Math.floor(i / 5), c = i % 5
  return new THREE.Vector3(((row === 1 ? 4 - c : c) - 2) * COL, 0, (row - 1) * ROW)
}

const wallMat = new THREE.MeshStandardMaterial({ color: 0xc3d1db, roughness: 0.8 })
const loopMat = glow(0xd9731a)

export function createFab(scene, stations) {
  const root = group(), bays = {}
  scene.add(root)

  // 바닥: 타일 줄눈이 있는 밝은 에폭시
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const x = c.getContext('2d')
  x.fillStyle = '#e6ecf0'; x.fillRect(0, 0, 128, 128)
  x.strokeStyle = '#d3dce2'; x.lineWidth = 2; x.strokeRect(0, 0, 128, 128)
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(70, 50); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 100), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  root.add(floor)

  // 천장은 아래에서 볼 때만 보인다(단면 재질). 위에서 내려다볼 때 시야를 막지 않는다.
  const cc = document.createElement('canvas')
  cc.width = cc.height = 128
  const cx = cc.getContext('2d')
  cx.fillStyle = '#eef3f6'; cx.fillRect(0, 0, 128, 128)
  cx.strokeStyle = '#b9c6cf'; cx.lineWidth = 6; cx.strokeRect(0, 0, 128, 128)
  cx.fillStyle = '#ffffff'; cx.fillRect(20, 52, 88, 24)
  const ct = new THREE.CanvasTexture(cc)
  ct.wrapS = ct.wrapT = THREE.RepeatWrapping
  ct.repeat.set(56, 40); ct.colorSpace = THREE.SRGBColorSpace
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(140, 100), new THREE.MeshBasicMaterial({ map: ct }))
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.y = 7.8
  root.add(ceiling)

  stations.forEach((s, i) => {
    const zone = ZONES[s.stage], g = group([], { name: s.id }), yellow = s.id === '03-photo'
    g.position.copy(bayPosition(i))
    g.userData.station = s.id
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(BAY.w, BAY.d), new THREE.MeshStandardMaterial({ color: yellow ? 0xf3cf62 : zone.floor, roughness: 0.55 }))
    pad.rotation.x = -Math.PI / 2
    pad.position.y = 0.012
    pad.receiveShadow = true
    const inner = new THREE.Mesh(new THREE.PlaneGeometry(BAY.w - 0.7, BAY.d - 0.7), new THREE.MeshStandardMaterial({ color: yellow ? 0xf7e3a6 : new THREE.Color(zone.floor).lerp(new THREE.Color(0xe3eaee), 0.72), roughness: 0.5 }))
    inner.rotation.x = -Math.PI / 2
    inner.position.y = 0.024
    inner.receiveShadow = true
    g.add(pad, inner)

    // 뒷벽: 카메라가 뒤로 가면 숨긴다.
    const hex = '#' + new THREE.Color(zone.floor).getHexString()
    const makePlate = w => screen(w, 1.2, (k, W, H) => {
      k.fillStyle = zone.css; k.beginPath(); k.roundRect(0, 0, W, H, 18); k.fill()
      k.fillStyle = '#fff'; k.beginPath(); k.roundRect(12, 12, H * 1.15, H - 24, 12); k.fill()
      k.textAlign = 'center'; k.textBaseline = 'middle'
      k.fillStyle = zone.css; fitText(k, s.id.slice(0, 2), 12 + H * 0.575, H * 0.54, H, H * 0.62, 800)
      k.textAlign = 'left'; k.fillStyle = '#fff'
      fitText(k, s.name, H * 1.42, H * 0.54, W - H * 1.42 - (w < 9 ? 190 : 210), H * 0.52, 700)
      k.textAlign = 'right'; k.font = `600 34px ${FONT}`; k.fillText(zone.name + ' 구역', W - 24, H * 0.54)
    }, { px: Math.round(1024 * w / 9.6) })
    const plate = makePlate(9.6)
    plate.position.set(-4.7, 4.5, 0.13)
    const wall = group([
      box(BAY.w, 5.4, 0.2, yellow ? new THREE.MeshStandardMaterial({ color: 0xf3e6c0, roughness: 0.8 }) : wallMat),
      box(BAY.w, 0.28, 0.24, new THREE.MeshStandardMaterial({ color: hex }), { y: 3.45, shadow: false }), plate
    ], { z: -BAY.d / 2 + 0.15 })
    wall.userData.wall = true
    g.add(wall)
    if (yellow) {
      // 포토 구역: 노란 조명 막대와 호박색 유리 칸막이
      for (const lx of [-6.6, -2.2, 2.2, 6.6]) wall.add(box(3.6, 0.1, 0.5, glow(0xffc93c), { x: lx, y: 5.5, z: 1, shadow: false }), box(0.05, 0.1, 1, M.grey, { x: lx, y: 5.42, z: 0.5 }))
      for (const sx of [-1, 1]) g.add(box(0.06, 3.2, BAY.d - 1, M.amberGlass, { x: sx * (BAY.w / 2 - 0.05) }))
      const lamp = new THREE.PointLight(0xffb428, 60, 17, 1.6)
      lamp.position.set(0, 6.4, 2.5)
      g.add(lamp)
    }
    root.add(g)
    const bay = bays[s.id] = { group: g, wall, plate, zone, index: i }
    // 큰 장비 옆 좁은 벽에 맞게 표지 폭만 줄인다. 글자 크기는 그대로다.
    bay.setPlate = w => { const p = makePlate(w); p.position.copy(bay.plate.position); wall.remove(bay.plate); wall.add(p); bay.plate = p }
  })

  // 05는 줄의 끝이라 옆벽을 세워 구역 밖의 바닥과 안내선을 가린다.
  const end = bayPosition(5), side = box(0.2, 5.4, 9.6, wallMat, { x: end.x + BAY.w / 2, z: end.z - BAY.d / 2 + 4.85 })
  root.add(side)

  // 견학 동선: 바닥 안내선과 화살표
  const X = COL * 2, off = 8.6
  const route = [[-X - 9, -ROW + off], [X + 13, -ROW + off], [X + 13, off], [-X - 13, off], [-X - 13, ROW + off], [X + 9, ROW + off]]
  const guide = glow(0x2f8f8b)
  const strip = (pts, mat, w, y) => pts.slice(1).forEach(([x1, z1], i) => {
    const [x0, z0] = pts[i], len = Math.hypot(x1 - x0, z1 - z0)
    const m = box(len + w, 0.012, w, mat, { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2, shadow: false })
    m.rotation.y = -Math.atan2(z1 - z0, x1 - x0)
    root.add(m)
  })
  const chevrons = (pts, color, gap, size) => {
    const spots = []
    pts.slice(1).forEach(([x1, z1], i) => {
      const [x0, z0] = pts[i], len = Math.hypot(x1 - x0, z1 - z0), d = new THREE.Vector3((x1 - x0) / len, 0, (z1 - z0) / len)
      for (let t = gap / 2; t < len; t += gap) spots.push([new THREE.Vector3(x0 + d.x * t, 0.05, z0 + d.z * t), d])
    })
    const tri = new THREE.Shape([new THREE.Vector2(-size, size), new THREE.Vector2(0, -size * 0.6), new THREE.Vector2(size, size), new THREE.Vector2(0, size * 0.35)])
    const mesh = new THREE.InstancedMesh(new THREE.ShapeGeometry(tri).rotateX(-Math.PI / 2), glow(color), spots.length)
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1)
    // 도형의 꼭짓점은 회전 뒤 +z를 향한다.
    spots.forEach(([p, d], i) => mesh.setMatrixAt(i, m.compose(p, q.setFromAxisAngle(up, Math.atan2(d.x, d.z)), one)))
    mesh.frustumCulled = false
    root.add(mesh)
  }
  strip(route, guide, 0.28, 0.02)
  chevrons(route, 0x1f6f6c, 5.25, 0.85)

  // 반복 구간: 08에서 03으로 돌아가는 길
  const from = bayPosition(8), to = bayPosition(3)
  const back = [[from.x, 12.6 - ROW], [from.x, 11 - ROW], [to.x, 11 - ROW], [to.x, 9.4 - ROW]]
  strip(back, loopMat, 0.3, 0.03)
  chevrons(back, 0xa85208, 5, 0.85)

  // 구역 이름(바닥 글자)
  const floorText = (text, color, x, z, w) => {
    const m = sign(text, { w, h: w * 0.13, bg: null, fg: color, px: 1024 })
    m.rotation.x = -Math.PI / 2
    m.position.set(x, 0.05, z)
    root.add(m)
  }
  floorText('입구 → 전공정(앞 단계)', ZONES.prep.css, -X + 3, -ROW + off + 1.7, 14)
  floorText('↻ 층마다 03~08에서 골라 되풀이', '#a85208', to.x - 10.5, 12.6 - ROW, 17)
  floorText('← 전공정 계속 · 웨이퍼 테스트', ZONES.front.css, -X + 12, off + 1.7, 17)
  floorText('후공정(조립) → 최종 테스트 · 출하', ZONES.back.css, X - 14, ROW + off + 1.7, 18)

  // 천장 이송 장치(OHT): 전공정 구역을 도는 레일과 FOUP을 매단 운반차
  const ry = 7.05, z1 = -ROW - 5.6, z2 = -5.6, xl = -COL * 1.5, xr = X + 11.6, xe = -X - 11.5, zb = -ROW - 10.2
  const corners = [[xl, z1], [xr, z1], [xr, z2], [xe, z2], [xe, zb], [xl, zb]].map(([a, b]) => new THREE.Vector3(a, ry, b))
  const path = new THREE.CurvePath(), r = 2
  corners.forEach((p, i) => {
    const prev = corners.at(i - 1), next = corners[(i + 1) % corners.length], after = corners[(i + 2) % corners.length]
    const cut = (a, b) => a.clone().add(b.clone().sub(a).setLength(r))
    if (!i) path.userData = prev
    path.add(new THREE.LineCurve3(cut(p, next), cut(next, p)))
    path.add(new THREE.QuadraticBezierCurve3(cut(next, p), next, cut(next, after)))
  })
  const pts = path.getSpacedPoints(700)
  const railGeo = side => {
    const curve = new THREE.CatmullRomCurve3(pts.filter((_, i) => i % 2 === 0).map((p, i, a) => {
      const n = a[(i + 1) % a.length], d = n.clone().sub(a.at(i - 1)).normalize()
      return new THREE.Vector3(p.x - d.z * side, p.y, p.z + d.x * side)
    }), true)
    return new THREE.TubeGeometry(curve, 500, 0.07, 5, true)
  }
  for (const s of [-0.3, 0.3]) root.add(new THREE.Mesh(railGeo(s), M.grey))
  const cars = Array.from({ length: 9 }, () => {
    const pod = foup({ slots: 2 })
    pod.position.y = -1.42
    const car = group([box(1.15, 0.34, 0.8, M.white, { y: -0.36, r: 0.08 }), box(1.17, 0.07, 0.82, M.blue, { y: -0.26, shadow: false }),
      cyl(0.03, 0.03, 0.3, M.dark, { x: 0.25, y: -0.62, seg: 6 }), cyl(0.03, 0.03, 0.3, M.dark, { x: -0.25, y: -0.62, seg: 6 }), pod])
    car.traverse(o => { o.castShadow = false })
    root.add(car)
    return car
  })
  const total = path.getLength(), a = new THREE.Vector3(), b = new THREE.Vector3()
  const update = time => cars.forEach((car, i) => {
    const u = ((time * 2.4 + i * total / cars.length) % total) / total * (pts.length - 1), k = Math.floor(u)
    a.copy(pts[k]).lerp(pts[(k + 1) % pts.length], u - k)
    b.copy(pts[(k + 2) % pts.length]).sub(pts[k])
    car.position.copy(a)
    car.rotation.y = -Math.atan2(b.z, b.x)
  })
  update(0)
  return { root, bays, side, update, floor }
}

/** 아직 모형이 없는 자리: 장비 수만큼 반투명 상자와 안내판을 세운다. */
export function createPlaceholder(station) {
  const g = group(), equipment = {}, list = station.equipment, gap = 16 / list.length
  list.forEach((e, i) => {
    const w = Math.min(4, gap - 1), x = (i - (list.length - 1) / 2) * gap
    const body = box(w, 2.6, 3, M.ghost, { y: 0.06 })
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, 2.6, 3)), new THREE.LineDashedMaterial({ color: 0x6d8191, dashSize: 0.22, gapSize: 0.14 }))
    edge.computeLineDistances()
    edge.position.y = 1.36
    const tag = sign('준비 중', { w: 1.9, h: 0.5, bg: '#5d7282' })
    tag.position.set(0, 1.4, 1.53)
    const o = group([body, edge, tag], { x, z: -1.6 })
    g.add(o)
    equipment[e.id] = { object: o }
  })
  return { group: g, equipment }
}
