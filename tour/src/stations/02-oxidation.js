// 산화: 세정 → 보트에 싣기 → 수직형 확산로 → 타원계측기
import { AFTER } from '../section/handoff.js'
import { FILM } from '../kit/wafer.js'
import { FONT } from '../kit/text.js'

const SLOTS = 22, LOADED = 16, HAND = 4 // 위아래 끝은 더미 웨이퍼. HAND장은 로봇이 꽂는 모습을 보여 준다.

export default {
  id: '02-oxidation',
  signX: 6.6, signW: 6,
  view: { target: [-0.2, 2.2, -0.3], az: 0, el: 19, width: 19, height: 6.8 },
  timeline: [{ step: 0, dur: 9 }, { step: 1, dur: 16 }, { step: 2, dur: 11 }, { step: 3, dur: 13 }, { step: 4, dur: 17 }],
  section: {
    steps: [
      { set: {}, fx: { type: 'rain', during: [0.2, 0.75], label: '세정액' } },
      { set: {} },
      { set: {} },
      { set: AFTER['02-oxidation'], during: [0.1, 0.9], fx: { type: 'rain', during: [0.05, 0.92], color: '#c0392b', label: '산소·수증기' } },
      { set: {} }
    ]
  },

  build({ THREE, kit, group: root }) {
    const { M, box, cyl, group, glow, shell, seg, lin, lerp, pulse } = kit
    const PI = Math.PI, BARE = FILM.bare

    // ================= 산화 전 세정(장비 목록에 없는 작은 설비) =================
    const bath = group([], { x: -6.9, z: -0.7 })
    const liquid = c => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.1 })
    bath.add(box(3.1, 0.85, 1.9, M.white, { r: 0.05 }), box(3.12, 0.06, 1.92, M.teal, { y: 0.62, shadow: false }))
    for (const [x, c] of [[-0.75, 0x6fc7b8], [0.75, 0x6db8e8]]) bath.add(box(1.25, 1.0, 1.2, M.glass, { x, y: 0.86 }), box(1.2, 0.8, 1.15, liquid(c), { x, y: 0.87 }))
    for (const sx of [-1, 1]) bath.add(box(0.1, 2.5, 0.1, M.panel, { x: sx * 1.48, y: 0.85, z: -0.8 }))
    bath.add(box(3.06, 0.14, 0.14, M.panel, { y: 3.3, z: -0.8 }))
    const grip = group([box(0.34, 0.24, 0.9, M.dark, { y: 3.12, z: -0.42 })]), rod = box(0.07, 1, 0.07, M.steel), bar = box(0.75, 0.06, 0.08, M.steel), cas = kit.cassette({ r: 0.38, count: 5, gap: 0.13 })
    grip.add(rod, bar, cas)
    const fingers = [-1, 1].map(s => { const f = box(0.05, 0.6, 0.06, M.steel, { x: s * 0.4 }); grip.add(f); return f })
    bath.add(grip)
    const sg = kit.sign('산화 전 세정', { w: 1.7, h: 0.38, bg: '#33566b' }); sg.position.set(0, 0.36, 0.96); bath.add(sg)
    const bubble = kit.particles({ max: 60, color: 0xffffff, size: 0.06 })
    bath.add(bubble)

    // ================= 수직형 확산로 =================
    const furnace = group([], { x: -0.9, z: -0.9 }), DECK = 0.6
    const fc = kit.cover({ w: 5.4, h: 4.95, d: 3.5, deck: DECK, left: 'glass', right: 'solid', top: 'half', accent: M.amber, tower: false })
    furnace.add(fc)
    const BX = 0.95, BZ = -0.35, RT = 0.68, TUBE = 2.78, TH = 1.95, PITCH = 0.068
    // 석영관과 코일 히터
    const quartz = new THREE.MeshStandardMaterial({ color: 0xd6ecf5, transparent: true, opacity: 0.3, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })
    const dome = new THREE.Mesh(new THREE.SphereGeometry(RT, 36, 12, 0, PI * 2, 0, PI / 2), quartz)
    dome.scale.y = 0.35; dome.position.set(BX, TUBE + TH - 0.25, BZ)
    furnace.add(cyl(RT, RT, TH - 0.25, quartz, { x: BX, y: TUBE, z: BZ, open: true, seg: 44 }), dome, box(1.9, 0.12, 1.9, M.grey, { x: BX, y: TUBE - 0.12, z: BZ }))
    // 받침판 가운데는 보트가 지나는 구멍으로 보이게 한다.
    furnace.add(cyl(RT + 0.02, RT + 0.02, 0.13, M.black, { x: BX, y: TUBE - 0.125, z: BZ, seg: 44, shadow: false }))
    const coilMat = new THREE.MeshStandardMaterial({ color: 0x5c4a42, roughness: 0.6, emissive: 0xff5312, emissiveIntensity: 0 })
    for (let i = 0; i < 10; i++) {
      const t = new THREE.Mesh(kit.geo('coil', () => new THREE.TorusGeometry(0.88, 0.045, 8, 40, PI * 1.28)), coilMat)
      t.rotation.set(PI / 2, 0, PI * 0.86 ); t.position.set(BX, TUBE + 0.12 + i * 0.17, BZ)
      furnace.add(t)
    }
    furnace.add(shell(1.06, TH, { x: BX, y: TUBE, z: BZ, from: 80, to: 280 }))
    const gasIn = cyl(0.05, 0.05, 0.5, M.steel, { x: BX, y: TUBE + TH - 0.05, z: BZ - 0.3 })
    furnace.add(gasIn)
    // 보트: 원점이 받침 뚜껑 아래
    const boat = group([], { x: BX, z: BZ }), clear = new THREE.MeshStandardMaterial({ color: 0xe3f3fa, transparent: true, opacity: 0.6, roughness: 0.05 })
    const STACK = SLOTS * PITCH, Y0 = 0.2
    boat.add(cyl(RT + 0.06, RT + 0.06, 0.08, M.steel, { seg: 44 }), cyl(0.3, 0.3, 0.08, clear, { y: 0.08 }), cyl(0.54, 0.54, 0.03, clear, { y: 0.15, seg: 40 }), cyl(0.54, 0.54, 0.03, clear, { y: Y0 + STACK + 0.03, seg: 40 }))
    for (const a of [20, 100, 260, 340]) boat.add(cyl(0.025, 0.025, STACK + 0.06, clear, { x: Math.sin(a * PI / 180) * -0.51, y: 0.17, z: -Math.cos(a * PI / 180) * 0.51, seg: 8 }))
    const waferMat = new THREE.MeshStandardMaterial({ color: BARE, metalness: 0.35, roughness: 0.3 }), dummyMat = new THREE.MeshStandardMaterial({ color: 0x69757f, roughness: 0.6 })
    const slotY = i => Y0 + i * PITCH
    const dummy = i => i < 2 || i >= SLOTS - 2
    const discs = Array.from({ length: SLOTS }, (_, i) => { const d = cyl(0.47, 0.47, 0.018, dummy(i) ? dummyMat : waferMat, { y: slotY(i), seg: 36 }); d.castShadow = false; boat.add(d); return d })
    const lift = cyl(0.12, 0.12, 1, M.chrome, { x: BX, z: BZ })
    furnace.add(boat, lift)
    // 이송 로봇과 웨이퍼 용기
    const RX = -0.85, robot = kit.robotArm({ railZ: BZ, y: DECK, link: 0.97 }), hw = kit.wafer({ r: 0.47 })
    furnace.add(robot, hw)
    const LOW = DECK + 0.03
    const from = { x: RX, y: 1.25, z: 1.5, rail: RX }
    const port = kit.loadPort({ deck: 0.9 }), pod = kit.foup()
    port.position.set(RX, 0, 2.3); pod.position.set(RX, 0.9, 2.3)
    furnace.add(port, pod)
    const spot = i => ({ x: BX, y: LOW + slotY(i), z: BZ, rail: RX })
    const gas = kit.particles({ max: 160, color: 0xe2553d, size: 0.085 })
    furnace.add(gas)
    const temp = kit.sign('대기', { w: 1.15, h: 0.36, bg: '#33566b' }); temp.position.set(2.05, 2.35, 1.78); furnace.add(temp)
    furnace.add(box(0.9, 1.15, 0.03, M.panel, { x: 2.05, y: 0.9, z: 1.7 }), box(1.25, 4.3, 0.06, M.white, { x: 2.07, y: DECK, z: 1.7 }))

    // ================= 타원계측기 =================
    const ell = group([], { x: 5.9, z: -0.7 })
    const ec = kit.cover({ w: 5, h: 1.05, d: 2.7, deck: 0.95, left: 'none', right: 'none', back: 'none', top: 'none', accent: M.teal, tower: false })
    ec.children.slice(4).forEach(o => { o.visible = false }) // 윗면이 열린 탁자이므로 받침만 쓴다.
    ell.add(ec)
    const EX = -0.75, WY = 1.24, ew = kit.wafer({ r: 0.56, film: FILM.oxide })
    const stage = group([box(1.3, 0.1, 1.3, M.grey, { r: 0.02 }), cyl(0.5, 0.5, 0.14, M.dark, { y: 0.1 }), ew], { y: 0.98, z: 0.15 })
    ew.position.y = WY - 0.98
    ell.add(stage, box(2.9, 0.18, 0.3, M.panel, { x: EX, y: 0.97, z: -0.85 }), box(0.3, 2.35, 0.24, M.panel, { x: EX, y: 0.97, z: -0.9, r: 0.04 }))
    const ANG = 0.62, Lb = 1.55, dir = s => [Math.cos(ANG) * s, Math.sin(ANG)]
    const optic = (s, mat, name) => {
      const [dx, dy] = dir(s), g = group([], { x: EX + dx * 1.45, y: WY + dy * 1.45, z: 0.15 })
      const b = cyl(0.19, 0.19, 0.75, M.white, { seg: 24 }), t = cyl(0.13, 0.1, 0.22, mat, { seg: 20 }), r = cyl(0.2, 0.2, 0.08, mat, { seg: 24 })
      b.position.y = 0.4; t.position.y = -0.08; r.position.y = 0.55
      g.add(b, t, r)
      g.rotation.z = -s * (PI / 2 - ANG)
      ell.add(g)
      // 기둥에서 나온 팔
      const ex = EX + dx * 1.9, ey = WY + dy * 1.9, len = Math.hypot(ex - EX, ey - 3.1)
      const a = box(len, 0.14, 0.16, M.panel); a.position.set((ex + EX) / 2, (ey + 3.1) / 2, -0.62); a.rotation.z = Math.atan2(ey - 3.1, ex - EX)
      ell.add(a, box(0.16, 0.16, 0.85, M.panel, { x: ex, y: ey - 0.08, z: -0.25 }))
      const sgn = kit.sign(name, { w: 0.8, h: 0.27, bg: '#33566b' }); sgn.position.set(ex + s * 0.05, ey + 0.55, 0.2); ell.add(sgn)
    }
    optic(-1, M.blue, '광원'); optic(1, M.amber, '검출기')
    const ray = s => { const [dx, dy] = dir(s), m = cyl(0.018, 0.018, 1.32, glow(s < 0 ? 0x19a35b : 0x8bc34a), { seg: 8, shadow: false }); m.position.set(EX + dx * 0.66, WY + 0.02 + dy * 0.66, 0.15); m.rotation.z = -s * (PI / 2 - ANG); ell.add(m); return m }
    const rays = [ray(-1), ray(1)], spotL = cyl(0.05, 0.05, 0.01, glow(0xd8ff9a), { x: EX, y: WY + 0.022, z: 0.15, shadow: false })
    ell.add(spotL)
    const PTS = [[0, 0], [0.55, 0], [0.39, 0.39], [0, 0.55], [-0.39, 0.39], [-0.55, 0], [-0.39, -0.39], [0, -0.55], [0.39, -0.39]]
    const HUE = ['#4b9fd6', '#58b58e', '#4b9fd6', '#58b58e', '#7cc06a', '#58b58e', '#4b9fd6', '#4b9fd6', '#58b58e']
    const map = n => (c, W, H) => {
      c.fillStyle = '#101a22'; c.fillRect(0, 0, W, H)
      const cx = W * 0.36, cy = H * 0.5, r = H * 0.4
      c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip()
      c.fillStyle = '#2a3944'; c.fillRect(0, 0, W, H)
      PTS.forEach(([x, y], i) => {
        if (i >= n) return
        c.fillStyle = HUE[i]; c.beginPath()
        if (!i) c.arc(cx, cy, r * 0.36, 0, 7)
        else { const a = Math.atan2(-y, x); c.arc(cx, cy, r, a - PI / 8, a + PI / 8); c.arc(cx, cy, r * 0.36, a + PI / 8, a - PI / 8, true) }
        c.fill()
      })
      c.restore()
      c.strokeStyle = '#dfe8ee'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke()
      c.fillStyle = '#c9d5de'; c.textAlign = 'center'; c.textBaseline = 'middle'
      if (!n) { c.font = `700 ${H * 0.14}px ${FONT}`; c.fillText('대기', cx, cy) }
      c.fillStyle = '#eaf1f5'; c.textAlign = 'left'
      c.font = `700 ${H * 0.115}px ${FONT}`; c.fillText('막 두께', W * 0.69, H * 0.24)
      c.font = `600 ${H * 0.1}px ${FONT}`
      ;[['두꺼움', '#7cc06a'], ['목표', '#58b58e'], ['얇음', '#4b9fd6']].forEach(([t, k], i) => { c.fillStyle = k; c.fillRect(W * 0.69, H * (0.4 + i * 0.16), H * 0.08, H * 0.08); c.fillStyle = '#eaf1f5'; c.fillText(t, W * 0.69 + H * 0.12, H * (0.445 + i * 0.16)) })
    }
    const mon = kit.screen(1.62, 1.08, map(0)); mon.position.set(1.68, 2.02, 0.37)
    ell.add(box(1.74, 1.2, 0.08, M.black, { x: 1.68, y: 1.42, z: 0.31, r: 0.03 }), box(0.12, 0.5, 0.12, M.dark, { x: 1.68, y: 0.96, z: 0.25 }), mon)
    // 웨이퍼를 넣는 납작한 받침팔
    const paddle = box(0.3, 0.03, 1.5, M.steel); ell.add(paddle)
    const eport = kit.loadPort({ deck: 0.92 }), epod = kit.foup()
    eport.position.set(EX, 0, 2.15); eport.scale.x = 1.15; epod.position.set(EX, 0.92, 2.15); epod.scale.set(1.2, 1, 1.05)
    ell.add(eport, epod)
    let monN = 9

    root.add(bath, furnace, ell)

    const c0 = new THREE.Color(BARE), c1 = new THREE.Color(FILM.oxide)
    const update = ({ beat, p, time, dt }) => {
      // 세정
      const a = beat === 0
      const slide = a ? seg(p, 0.45, 0.55) : 1, dipIn = a ? pulse(p, 0.08, 0.44, 0.07) + pulse(p, 0.56, 0.9, 0.07) : 0
      grip.position.x = lerp(-0.75, 0.75, slide)
      const cy = lerp(1.98, 0.92, Math.min(1, dipIn))
      cas.visible = beat === 0
      cas.position.y = cy; bar.position.y = cy + 0.98; rod.scale.y = 3.14 - bar.position.y; rod.position.y = bar.position.y + rod.scale.y / 2
      fingers.forEach(f => { f.position.y = cy + 0.68 })
      if (dt && dipIn > 0.7 && Math.random() < 0.6) bubble.spawn({ x: grip.position.x + (Math.random() - 0.5) * 1.0, y: 0.95, z: (Math.random() - 0.3) * 0.9, vy: 0.7, life: 0.95 })
      bubble.step(dt)

      // 확산로
      const up = beat === 2 ? seg(p, 0.05, 0.5) : beat === 3 ? 1 : beat === 4 ? 1 - seg(p, 0.08, 0.32) : 0
      boat.position.y = lerp(LOW, TUBE - 0.08, up)
      lift.scale.y = Math.max(0.02, boat.position.y - DECK); lift.position.y = DECK + lift.scale.y / 2
      const heat = beat === 2 ? 0.12 + 0.88 * seg(p, 0.5, 0.95) : beat === 3 ? 1 : beat === 4 ? 1 - 0.88 * seg(p, 0, 0.25) : 0.12
      coilMat.emissiveIntensity = heat * 1.5
      const grown = beat === 3 ? seg(p, 0.1, 0.9) : beat > 3 ? 1 : 0
      waferMat.color.copy(c0).lerp(c1, grown)
      waferMat.emissive.set(0xff4a10); waferMat.emissiveIntensity = up > 0.9 ? Math.max(0, heat - 0.5) * 0.35 : 0
      // 보트에 싣기: 마지막 네 장을 한 장씩 꽂는다(아래에서 위로).
      let n = beat ? LOADED + HAND : LOADED - 2
      hw.visible = false
      if (beat === 1) {
        const k = Math.min(HAND - 1, Math.floor(p * HAND)), q = Math.min(1, (p * HAND - k))
        n = LOADED - 2 + k
        hw.visible = q < 0.84
        robot.transfer(q, from, spot(n), hw)
        if (q >= 0.84) n++
      } else robot.park(from)
      discs.forEach((d, i) => { d.visible = dummy(i) || i < (beat === 0 ? LOADED - 2 : beat === 1 ? n : SLOTS) })
      if (dt && beat === 3 && p < 0.94) for (let i = 0; i < 2; i++) {
        const t = Math.random() * 6.28, r = 0.5 + Math.random() * 0.13
        gas.spawn({ x: BX + Math.cos(t) * r, y: TUBE + TH - 0.15, z: BZ + Math.sin(t) * r, vx: 0, vz: 0, vy: -0.95, life: 1.85 })
      }
      gas.step(dt)
      if (beat !== 3) gas.clear()
      temp.setText(beat === 2 ? (p < 0.5 ? '올리는 중' : '가열 중') : beat === 3 ? '산화 중' : beat === 4 && p < 0.35 ? '냉각 중' : beat === 1 ? '싣는 중' : '대기', heat > 0.5 ? '#b5421a' : '#33566b')

      // 타원계측기
      const on = beat === 4, inn = on ? seg(p, 0.36, 0.46) : 1, u = on ? lin(p, 0.5, 0.96) * PTS.length : 0, i = Math.min(PTS.length - 1, Math.floor(u)), f = u - i
      const A = PTS[Math.max(0, i - 1)], B = PTS[i], go = seg(f, 0, 0.35), px = lerp(A[0], B[0], go) * 0.52, pz = lerp(A[1], B[1], go) * 0.52
      ew.visible = on && p > 0.36
      ew.position.z = (1 - inn) * 1.85
      stage.position.set(EX - px, 0.98, 0.15 - pz)
      paddle.visible = on && p > 0.36 && p < 0.52
      const back = on ? seg(p, 0.47, 0.51) : 0
      paddle.position.set(EX, WY - 0.03, 0.15 + (1 - inn) * 1.85 + 0.65 + back * 1.3)
      const shine = on && p > 0.5 && p < 0.965 && f > 0.35
      rays[0].visible = rays[1].visible = spotL.visible = shine
      const cnt = on ? Math.min(9, Math.floor(u + 0.3)) : 0
      if (cnt !== monN) { monN = cnt; mon.redraw(map(cnt)) }
    }
    return {
      equipment: {
        'vertical-furnace': { object: furnace, beats: [1, 2, 3], view: { target: [-0.8, 2.45, -0.8], az: -8, el: 13, width: 7.6, height: 5.8 }, label: [-0.9, 5.25, -0.9] },
        ellipsometer: { object: ell, beats: [4], view: { target: [5.75, 2.05, -0.4], az: 0, el: 20, width: 6.2, height: 4 }, label: [5.9, 3.75, -0.7] }
      },
      update
    }
  }
}
