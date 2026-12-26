// 입장: 방진복을 입고 에어샤워를 지나 팬 필터 유닛 아래로 들어간다. 사람에게서 떨어지는 입자가 단계마다 줄어든다.
import { FONT } from '../kit/text.js'

// 설명용 상대값. 단계가 끝났을 때 사람에게서 나오는 입자의 양(처음 = 1)
const DUST = [1, 0.72, 0.36, 0.26, 0.07, 0.05]
const S = 1.45 // 사람을 알아보기 쉽게 키운 비율

export default {
  id: '00-gowning',
  view: { target: [0.15, 2.45, -0.6], az: 0, el: 17, width: 19.2, height: 6.9 },
  timeline: [{ step: 0, dur: 5 }, { step: 1, dur: 5 }, { step: 2, dur: 6 }, { step: 3, dur: 5 }, { step: 4, dur: 14 }, { step: 5, dur: 12 }],

  // 웨이퍼 작업이 없는 곳이므로 단면 대신 옷 표면을 확대해 보여 준다.
  inset: {
    title: '옷 표면 확대', note: '설명용 그림 · 입자 수는 실제 값이 아님',
    draw(c, W, H, { beat, p, time }) {
      const before = beat ? DUST[beat - 1] : 1, k = beat === 4 ? Math.min(1, Math.max(0, (p - 0.3) / 0.42)) : Math.min(1, p / 0.6)
      const now = before + (DUST[beat] - before) * k, blow = beat === 4 && p > 0.3 && p < 0.74
      const r = Math.min(H / 2 - 7, Math.max(40, (W - 268) / 2)), cx = r + 14, cy = H / 2
      c.save()
      c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip()
      const suit = beat > 2 || (beat === 2 && p > 0.45)
      c.fillStyle = suit ? '#eef4f8' : '#5f8bb3'; c.fillRect(cx - r, 0, r * 2, H)
      c.strokeStyle = suit ? '#cfdbe4' : '#45709a'; c.lineWidth = suit ? 1 : 3
      const g = suit ? 9 : 13, wob = blow ? Math.sin(time * 30) * 1.5 : 0
      c.beginPath()
      for (let i = -r; i <= r; i += g) { c.moveTo(cx + i + wob, 0); c.lineTo(cx + i - wob, H); c.moveTo(cx - r, cy + i - wob); c.lineTo(cx + r, cy + i + wob) }
      c.stroke()
      const n = Math.round(70 * now)
      for (let i = 0; i < 70; i++) {
        const h = Math.sin(i * 127.1 + 3) * 43758.5453, a = i * 2.39996, d = Math.sqrt(h - Math.floor(h)) * r * 0.93
        let x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d
        const gone = i >= n
        if (gone) {
          if (!blow || i > n + 14) continue
          const f = (time * 1.6 + i * 0.37) % 1
          x += f * 40; y += f * f * 70
        }
        c.fillStyle = '#7a3f12'; c.beginPath(); c.arc(x, y, 2 + i % 3, 0, 7); c.fill()
      }
      if (blow) {
        c.strokeStyle = 'rgba(38,132,196,.75)'; c.lineWidth = 2
        c.beginPath()
        for (let i = 0; i < 6; i++) { const y = cy - r + (i + 0.5) * r / 3, x = cx - r + (time * 150 + i * 37) % (r * 2); c.moveTo(x - 24, y); c.lineTo(x, y); c.lineTo(x - 5, y - 4); c.moveTo(x, y); c.lineTo(x - 5, y + 4) }
        c.stroke()
      }
      c.restore()
      c.strokeStyle = '#33485a'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke()
      // 단계별 막대
      const x0 = cx + r + 34, bw = (W - x0 - 14) / DUST.length, top = 29, bot = H - 20
      c.font = `600 12px ${FONT}`; c.fillStyle = '#1b2b38'; c.textAlign = 'left'; c.textBaseline = 'middle'
      c.fillText('사람에게서 떨어지는 입자(상대 비교)', x0, 15)
      DUST.forEach((v, i) => {
        const h = (i < beat ? v : i === beat ? now : 0) * (bot - top), x = x0 + i * bw
        c.fillStyle = '#e4ebf0'; c.fillRect(x, top, bw - 8, bot - top)
        c.fillStyle = i === beat ? '#b05a1a' : '#d59a68'; c.fillRect(x, bot - h, bw - 8, h)
        c.fillStyle = i === beat ? '#1b2b38' : '#5b6d7b'; c.textAlign = 'center'; c.fillText(String(i + 1), x + (bw - 8) / 2, H - 9)
      })
    }
  },

  build({ THREE, kit, group: root }) {
    const { M, box, cyl, group, glow, seg, lin, lerp, pulse } = kit
    const V = (x, y, z) => new THREE.Vector3(x, y, z)

    // ---- 착의실 ----
    const mat = new THREE.MeshStandardMaterial({ color: 0xd5e6df, roughness: 0.8 })
    root.add(box(6.6, 0.02, 7.4, mat, { x: -5.9, y: 0.025, z: -1.2 }))
    const locker = group([box(2.5, 2.7, 0.8, M.panel, { r: 0.04 })], { x: -8.1, z: -4.9 })
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) locker.add(box(0.74, 0.8, 0.04, [M.teal, M.white, M.white][(i + j) % 3], { x: (i - 1) * 0.8, y: 0.12 + j * 0.86, z: 0.41, r: 0.015 }), box(0.05, 0.16, 0.05, M.dark, { x: (i - 1) * 0.8 + 0.27, y: 0.44 + j * 0.86, z: 0.44 }))
    root.add(locker)
    // 방진복 걸이
    const rack = group([box(3, 0.07, 0.07, M.steel, { y: 2.75 })], { x: -4.9, z: -4.9 })
    for (const sx of [-1.5, 1.5]) rack.add(box(0.07, 2.8, 0.07, M.steel, { x: sx }), box(0.09, 0.06, 0.9, M.steel, { x: sx }))
    for (let i = 0; i < 5; i++) {
      const x = -1.1 + i * 0.55
      rack.add(cyl(0.1, 0.24, 1.55, M.cloth, { x, y: 1.05, seg: 12 }), box(0.17, 0.85, 0.2, M.cloth, { x: x - 0.1, y: 0.3, r: 0.06 }), box(0.17, 0.85, 0.2, M.cloth, { x: x + 0.1, y: 0.3, r: 0.06 }), box(0.02, 0.17, 0.02, M.steel, { x, y: 2.6 }))
    }
    root.add(rack)
    root.add(group([box(2.6, 0.14, 0.7, M.steel, { y: 0.62, r: 0.03 }), ...[-1.1, 1.1].map(x => box(0.1, 0.62, 0.6, M.dark, { x })),
      ...[-0.7, -0.4, 0.5, 0.8].map(x => box(0.2, 0.5, 0.36, M.cloth, { x, y: 0.76, r: 0.06 }))], { x: -5, z: -2.7 }))
    // 전신 거울
    const mirror = group([box(1.1, 2.7, 0.08, M.dark, { r: 0.03 }), box(0.96, 2.5, 0.02, new THREE.MeshStandardMaterial({ color: 0xcfe2ec, metalness: 0.9, roughness: 0.08 }), { y: 0.1, z: 0.05, shadow: false })], { x: -2.95, z: -4.5 })
    mirror.rotation.y = -0.15
    root.add(mirror)
    // 끈끈이 매트: 신발 먼지를 잡는다.
    root.add(box(1, 0.03, 1.5, M.blue, { x: -2.85, y: 0.03, z: -0.6 }))
    const bag = group([box(0.55, 0.45, 0.28, new THREE.MeshStandardMaterial({ color: 0x8c4a3a, roughness: 0.9 }), { r: 0.08 }), box(0.3, 0.16, 0.04, M.dark, { y: 0.42 })], { x: -7.5, y: 0, z: -3.9 })
    root.add(bag)

    // ---- 에어샤워 ----
    const W = 3, D = 2.5, H = 3.5, bz = -0.6, shower = group([], { x: -0.6, z: bz })
    shower.add(box(W, 0.05, D, M.steel, { y: 0.02 }), box(W, 0.35, D, M.white, { y: H, r: 0.05 }), box(W, H, 0.3, M.grey, { z: -D / 2 + 0.02 }),
      box(W - 0.4, 2.2, 0.03, M.glass, { y: 1.05, z: D / 2 }), box(W, 0.75, 0.1, M.white, { y: 0.02, z: D / 2 }), box(W, 0.12, 0.1, M.white, { y: H - 0.1, z: D / 2 }),
      box(W + 0.01, 0.07, D + 0.02, M.teal, { y: H + 0.05, shadow: false }))
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) shower.add(box(0.2, H, 0.2, M.white, { x: sx * (W / 2 - 0.1), z: sz * (D / 2 - 0.05) }))
    for (let i = 0; i < 12; i++) shower.add(box(0.05, 0.03, D - 0.5, M.dark, { x: -1.1 + i * 0.2, y: 0.06, shadow: false }))
    // 문 위 표시등과 글자
    const status = kit.sign('문 열림', { w: 1.7, h: 0.42, bg: '#1f8f55' })
    status.position.set(0, H + 0.18, D / 2 + 0.03)
    const lamps = [-1, 1].map(s => cyl(0.1, 0.1, 0.16, glow(0x2fb36d), { x: s * (W / 2 - 0.2), y: H + 0.35, z: D / 2 - 0.25, shadow: false }))
    shower.add(status, ...lamps)
    const door = sx => {
      const j = group([box(0.08, 2.95, 1.7, M.panel, { z: 0.85, y: 0.05, r: 0.02 }), box(0.1, 1.5, 1, new THREE.MeshStandardMaterial({ color: 0x9cc4d8, roughness: 0.15 }), { y: 1.25, z: 0.85 }), box(0.18, 0.4, 0.06, M.dark, { y: 1.05, z: 1.55 })], { x: sx * W / 2, z: -0.85 })
      shower.add(j)
      return j
    }
    const outer = door(-1), inner = door(1)
    // 노즐: 뒷벽과 천장
    const nozzles = []
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) nozzles.push([V(-0.96 + i * 0.64, 0.75 + j * 0.66, -D / 2 + 0.2), V(0, 0, 1)])
    for (let i = 0; i < 4; i++) for (const z of [-0.45, 0.35]) nozzles.push([V(-0.96 + i * 0.64, H - 0.02, z), V(0, -1, 0)])
    for (const [p, d] of nozzles) {
      const n = cyl(0.07, 0.1, 0.09, M.chrome, { seg: 14 })
      n.position.copy(p)
      if (d.z) n.rotation.x = Math.PI / 2
      shower.add(n)
    }
    const jets = kit.arrows({ count: nozzles.length * 2, color: 0x1f86cc, opacity: 0.8, length: 0.42, width: 0.03 })
    shower.add(jets)
    root.add(shower)

    // ---- 클린룸 쪽: 팬 필터 유닛과 타공 바닥 ----
    const room = group([], { x: 5.25, z: -1.5 }), RW = 7.2, RD = 4.4, CY = 4.55
    const tile = document.createElement('canvas'); tile.width = tile.height = 64
    const tc = tile.getContext('2d')
    tc.fillStyle = '#d7e0e6'; tc.fillRect(0, 0, 64, 64); tc.strokeStyle = '#a9b7c1'; tc.strokeRect(0, 0, 64, 64); tc.fillStyle = '#5c6d7a'
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { tc.beginPath(); tc.arc(10 + i * 11, 10 + j * 11, 2.6, 0, 7); tc.fill() }
    const tt = new THREE.CanvasTexture(tile); tt.wrapS = tt.wrapT = THREE.RepeatWrapping; tt.repeat.set(9, 5.5); tt.colorSpace = THREE.SRGBColorSpace; tt.anisotropy = 8
    const slab = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), new THREE.MeshStandardMaterial({ map: tt, roughness: 0.5 }))
    slab.rotation.x = -Math.PI / 2; slab.position.y = 0.05; slab.receiveShadow = true
    room.add(slab)
    const ffu = group(), fans = []
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) ffu.add(box(0.12, CY + 0.1, 0.12, M.panel, { x: sx * RW / 2, z: sz * RD / 2 }))
    const mesh = document.createElement('canvas'); mesh.width = mesh.height = 64
    const mc = mesh.getContext('2d'); mc.fillStyle = '#f6fafc'; mc.fillRect(0, 0, 64, 64); mc.strokeStyle = '#a9bac6'; mc.lineWidth = 1
    for (let i = 0; i <= 64; i += 6) { mc.moveTo(i, 0); mc.lineTo(i, 64); mc.moveTo(0, i); mc.lineTo(64, i) } mc.stroke()
    const mt = new THREE.CanvasTexture(mesh); mt.colorSpace = THREE.SRGBColorSpace
    const meshMat = new THREE.MeshBasicMaterial({ map: mt })
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const x = (i - 1.5) * 1.78, z = (j - 0.5) * 2.15
      ffu.add(box(1.7, 0.42, 2.05, M.white, { x, y: CY, z, r: 0.04 }), cyl(0.62, 0.62, 0.08, M.dark, { x, y: CY + 0.4, z }))
      const fan = group([cyl(0.12, 0.12, 0.05, M.steel, { seg: 14 })], { x, y: CY + 0.49, z })
      for (let b = 0; b < 5; b++) { const v = box(0.46, 0.02, 0.17, M.panel, { shadow: false }); v.position.set(Math.cos(b * 1.2566) * 0.33, 0.02, Math.sin(b * 1.2566) * 0.33); v.rotation.y = -b * 1.2566; fan.add(v) }
      const under = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.9), meshMat)
      under.rotation.x = Math.PI / 2; under.position.set(x, CY - 0.01, z)
      ffu.add(fan, under); fans.push(fan)
    }
    room.add(ffu)
    // 뒤쪽 공정 장비와 FOUP
    const tool = kit.cover({ w: 5.4, h: 2.5, d: 1.1, deck: 1.1, front: 'glass', top: 'solid', accent: M.teal })
    tool.position.set(0.3, 0.05, -1.55); tool.status('run')
    for (const x of [-1.6, 0.4]) { const f = kit.foup(); f.position.set(x, 1.12, 0.05); f.scale.setScalar(0.85); tool.add(f) }
    room.add(tool)
    root.add(room)
    const FN = 60, flow = kit.arrows({ count: FN, color: 0x3a9bdc, opacity: 0.6, length: 0.42, width: 0.03 })
    root.add(flow)

    // ---- 사람 ----
    const hero = kit.person(), mate = kit.person()
    hero.scale.setScalar(S); mate.scale.setScalar(S)
    root.add(hero, mate)
    const dust = kit.particles({ max: 260, color: 0x8a3c08, size: 0.13 })
    root.add(dust)

    let debt = 0, jet = 0
    const p3 = V(0, 0, 0), dir = V(0, 0, 0)
    const spots = [-7.2, -6.2, -5, -3.9]
    const HZ = -0.6

    const update = ({ beat, p, time, dt }) => {
      // 사람의 자리와 옷
      let x, z = HZ, rot = 0, walk = null, arms = 0, blow = 0
      const lock = beat === 4 && p > 0.17 && p < 0.8
      if (beat < 4) {
        const go = lin(p, 0, 0.25), from = beat ? spots[beat - 1] : -8.3
        x = lerp(from, spots[beat], go)
        if (go < 1) { walk = time * 7; rot = 1.2 } else rot = 0.35
        if (beat === 1 || beat === 2) arms = pulse(p, 0.35, 0.65, 0.12) * 0.7
      } else if (beat === 4) {
        const a = lin(p, 0.05, 0.16), b = lin(p, 0.86, 1)
        x = b > 0 ? lerp(-0.6, 1.7, b) : lerp(spots[3], -0.6, a)
        rot = Math.PI / 2
        if ((a > 0 && a < 1) || (b > 0 && b < 1)) walk = time * 7
        arms = pulse(p, 0.24, 0.78, 0.05)
        rot += seg(p, 0.3, 0.72) * Math.PI * 2
        blow = pulse(p, 0.27, 0.74, 0.03)
      } else {
        // 천천히 걸어갔다가 장비 앞에 선다.
        x = lerp(1.7, 6.9, lin(p, 0, 0.62)); z = lerp(HZ, -0.5, p)
        if (p < 0.62) { walk = time * 4; rot = Math.PI / 2 } else rot = Math.PI / 2 - seg(p, 0.62, 0.72) * 2
      }
      hero.pose({ walk, arms })
      hero.position.set(x, 0.05 + hero.userData.bob, z)
      hero.rotation.y = rot
      const after = (b, t) => beat > b || (beat === b && p > t)
      hero.wear({ hood: after(1, 0.5), suit: after(2, 0.5), boots: after(2, 0.75), gloves: after(3, 0.5) })
      bag.position.set(after(0, 0.4) ? -7.5 : x + 0.45, after(0, 0.4) ? 0.02 : 0.95, after(0, 0.4) ? -3.9 : z + 0.1)

      // 동료: 장비 앞에서 천천히 오간다.
      const mw = Math.sin(time * 0.22)
      mate.position.set(4.1 + mw * 0.9, 0.05, -1.75)
      mate.rotation.y = Math.cos(time * 0.22) > 0 ? 1.3 : -1.3
      mate.pose({ walk: time * 2.4 })

      // 문, 표시등
      const outOpen = beat === 4 ? pulse(p, 0, 0.17, 0.04) : beat === 3 ? seg(p, 0.85, 1) : 0
      outer.rotation.y = -(beat === 4 ? 1 - seg(p, 0.12, 0.17) : outOpen) * 1.7
      inner.rotation.y = (beat === 4 ? seg(p, 0.8, 0.86) : beat === 5 ? 1 - seg(p, 0, 0.08) : 0) * 1.7
      status.setText(lock ? (blow > 0.1 ? '바람 나옴 · 문 잠김' : '문 잠김') : '통과 가능', lock ? '#c5353a' : '#1f8f55')
      for (const l of lamps) l.material.color.set(lock ? 0xe5383f : 0x2fb36d)

      // 노즐 바람
      jet += dt
      nozzles.forEach(([a, d], i) => { for (const k of [0, 1]) {
        const f = (jet * 2.6 + i * 0.29 + k * 0.5) % 1
        p3.copy(a).addScaledVector(d, 0.45 + f * (d.y ? 0.55 : 0.6))
        jets.set(i * 2 + k, p3, d, blow * (1 - f * 0.45))
      } })
      jets.commit()

      // 천장 공기: 사람 곁에서 잠시 휘었다가 곧게 돌아온다.
      for (let i = 0; i < FN; i++) {
        const col = i % 20, f = (time * 0.24 + (i * 0.6180339) % 1) % 1
        const bx = 1.95 + (col % 10) * 0.73, bz2 = -0.15 - Math.floor(col / 10) * 1.15, y = CY - 0.45 - f * (CY - 0.75)
        let ox = 0
        for (const h of [hero, mate]) {
          const dx = bx - h.position.x, dz = bz2 - h.position.z, near = Math.exp(-(dx * dx + dz * dz) / 0.8)
          ox += (dx >= 0 ? 1 : -1) * near * seg(3.2 - y, 0, 1.4) * 0.6
        }
        p3.set(bx + ox, y, bz2)
        dir.set(ox * 0.8, -1, 0)
        flow.set(i, p3, dir, Math.min(1, f * 8, (1 - f) * 8))
      }
      flow.commit()
      for (const f of fans) f.rotation.y = -time * 5

      // 사람에게서 떨어지는 입자
      const was = beat ? DUST[beat - 1] : 1
      const rate = (beat === 4 ? blow * 60 + 3 : lerp(was, DUST[beat], seg(p, 0.4, 0.7)) * 34)
      debt += Math.min(dt, 0.1) * rate
      for (; debt > 1; debt--) {
        const a = Math.random() * 6.283, h = 0.5 + Math.random() * 2
        dust.spawn({ x: x + Math.cos(a) * 0.38, y: h, z: z + Math.sin(a) * 0.38, vx: Math.cos(a) * 0.25, vy: blow ? -0.4 : 0.05, vz: Math.sin(a) * 0.25 + blow * 0.5, life: 2.4 })
      }
      dust.step(dt, (q, d) => {
        q.vy -= (blow ? 2.4 : 0.55) * d
        if (q.y < 0.09) { q.y = 0.09; q.vx = q.vy = q.vz = 0; if (blow || q.x > -2) q.life = 0 }
      })
    }

    return {
      equipment: {
        'air-shower': { object: shower, beats: [4], view: { target: [-0.6, 1.95, -0.6], az: 14, el: 12, width: 7, height: 5 }, label: [-0.6, 4.35, -0.6] },
        'fan-filter-unit': { object: ffu, beats: [5], view: { target: [5.2, 2.7, -1.2], az: -12, el: 9, width: 9.4, height: 5.9 }, label: [5.25, 5.35, -1.4] }
      },
      update
    }
  }
}
