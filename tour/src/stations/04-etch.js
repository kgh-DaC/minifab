// 식각: 플라즈마 식각기 → 애셔 → 습식 세정조 → 검사
import { AFTER, OPEN, at } from '../section/handoff.js'
import { FILM } from '../kit/wafer.js'
import { FONT } from '../kit/text.js'

export default {
  id: '04-etch',
  view: { target: [0.1, 1.9, -0.2], az: 0, el: 22, width: 19.6, height: 6.8 },
  timeline: [{ step: 0, dur: 9 }, { step: 1, dur: 14 }, { step: 2, dur: 9 }, { step: 3, dur: 12 }, { step: 4, dur: 16 }, { step: 5, dur: 10 }],
  section: {
    steps: [
      { set: {} },
      // 이온을 맞은 감광액도 조금 얇아진다. 산화막은 종말점 직전까지 깎인다.
      { set: { ox: at(10, 1.6), pr: at(11, 0) }, during: [0.18, 0.96], fx: { type: 'rain', during: [0.14, 1], color: '#7a3ff0', label: '이온·라디칼' } },
      { set: { ox: at(10, 0) }, during: [0.05, 0.45], fx: { type: 'rain', during: [0, 0.66], color: '#7a3ff0', label: '이온·라디칼' } },
      { set: { pr: 0 }, during: [0.25, 0.85], fx: { type: 'rain', during: [0.2, 0.88], color: '#c2410c', label: '반응성 산소' } },
      { set: AFTER['04-etch'], fx: { type: 'rain', during: [0.1, 0.62], label: '세정액·초순수' } },
      { set: {}, fx: { type: 'measure', during: [0.2, 1], spans: [[OPEN[0][1], OPEN[1][0]]], label: '선폭(CD)' } }
    ]
  },

  build({ THREE, kit, group: root }) {
    const { M, box, cyl, group, glow, shell, seg, lin, lerp, pulse, paintPattern, mixColor } = kit
    const PI = Math.PI, dark = '#5b3a1e'
    const torus = (r, t, y, mat = M.steel) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 52), mat); m.rotation.x = PI / 2; m.position.y = y; return m }

    // ================= 플라즈마 식각기 =================
    const etcher = group([], { x: -5.75, z: -0.9 }), DK = 0.9
    const base = kit.cover({ w: 5.6, h: 1.0, d: 3.5, deck: DK, left: 'none', right: 'none', back: 'none', top: 'none', accent: M.blue, tower: false })
    base.children.slice(4).forEach(o => { o.visible = false })
    etcher.add(base)
    const ch = group([], { x: 1.15 }), CR = 1.36
    etcher.add(ch)
    // 원통 벽: 왼쪽에 웨이퍼 출입구(높이 1.55~2.0)를 낸다.
    ch.add(shell(CR, 0.6, { y: DK }), shell(CR, 0.5, { y: DK + 0.6, from: 70, to: 250 }), shell(CR, 0.95, { y: DK + 1.1 }))
    const gate = shell(CR + 0.03, 0.56, { y: DK + 0.57, from: 248, to: 291, mat: M.blue })
    ch.add(gate, torus(CR, 0.05, DK), torus(CR, 0.05, DK + 2.05), cyl(CR - 0.03, CR - 0.03, 0.04, M.dark, { y: DK + 0.01, seg: 48 }))
    // 덮개는 뒤쪽 절반만 두어 안을 내려다보게 한다.
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(CR, CR, 0.09, 48, 1, false, PI / 2, PI), M.panel); lid.position.y = DK + 2.1; ch.add(lid)
    // 가스 분사판
    ch.add(cyl(0.98, 0.98, 0.1, M.steel, { y: DK + 1.72, seg: 48 }), cyl(0.09, 0.09, 0.62, M.steel, { y: DK + 1.8 }), cyl(0.22, 0.22, 0.14, M.blue, { y: DK + 2.36 }))
    const holes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 8), M.black, 61), m4 = new THREE.Matrix4()
    let n = 0
    for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) if (Math.abs(q + r) <= 4) holes.setMatrixAt(n++, m4.makeTranslation((q + r / 2) * 0.2, DK + 1.715, r * 0.173))
    ch.add(holes)
    // 받침대, 웨이퍼, 펌프 관, 관찰창
    const WY = DK + 0.72
    ch.add(cyl(0.78, 0.82, 0.62, M.grey, { y: DK + 0.02, seg: 44 }), cyl(0.7, 0.7, 0.07, M.dark, { y: DK + 0.64, seg: 44 }))
    const ew = kit.wafer({ r: 0.62 }); ch.add(ew)
    const pipe = cyl(0.2, 0.2, 0.9, M.steel); pipe.rotation.z = PI / 2; pipe.position.set(1.3, DK + 0.26, 0.55); ch.add(pipe)
    etcher.add(cyl(0.34, 0.34, 0.75, M.dark, { x: 2.3, y: 0.3, z: 1.05 }), cyl(0.36, 0.36, 0.06, M.blue, { x: 2.3, y: 1.05, z: 1.05 }))
    const pv = kit.sign('진공 펌프', { w: 1.1, h: 0.3, bg: '#33566b' }); pv.position.set(1.25, 0.46, 1.77); etcher.add(pv)
    const win = cyl(0.23, 0.23, 0.08, M.steel, { seg: 28 }), winG = cyl(0.17, 0.17, 0.1, glow(0x223040), { seg: 28, shadow: false })
    for (const w of [win, winG]) { w.rotation.set(PI / 2, 0, -PI * 0.36); w.position.set(CR * Math.sin(PI * 0.36), DK + 1.35, CR * Math.cos(PI * 0.36)); ch.add(w) }
    // 플라즈마
    const VIO = new THREE.Color(0x9a4dff), END = new THREE.Color(0x4f8dff)
    const plasma = [[0.92, 0.95, 0.24], [0.75, 0.8, 0.26], [0.5, 0.6, 0.3]].map(([r, h, o]) => { const c = cyl(r, r * 1.02, h, glow(0x9a4dff, o), { y: WY + 0.05 + (0.95 - h) / 2, seg: 40, shadow: false }); ch.add(c); return c })
    const ions = kit.arrows({ count: 46, color: 0xffffff, opacity: 0.95, length: 0.2, width: 0.022 }); ch.add(ions)
    const gas = kit.particles({ max: 90, color: 0x7db7e8, size: 0.06 }); ch.add(gas)
    // 이송실의 로봇과 용기
    const robot = kit.robotArm({ railZ: 0, y: DK, link: 0.94 }), hw = kit.wafer({ r: 0.62 })
    etcher.add(robot, hw)
    const RX = -0.75 - 0.0, S0 = { x: -2.0, y: WY, z: 1.1, rail: RX }, S1 = { x: 1.05, y: WY, z: 0, rail: RX }
    const pod = kit.foup(), stand = kit.loadPort({ deck: DK + 0.2 })
    pod.position.set(-2.05, DK + 0.2, 2.2); stand.position.set(-2.05, 0, 2.2); etcher.add(pod, stand)
    const roomBack = box(2.5, 1.5, 0.08, M.white, { x: -1.5, y: DK, z: -1.65 }); etcher.add(roomBack)
    const lamp = kit.sign('대기', { w: 1.5, h: 0.4, bg: '#33566b' }); lamp.position.set(-1.95, 2.05, -1.58); etcher.add(lamp)

    // ================= 애셔 =================
    const asher = group([], { x: -0.55, z: -0.9 }), ab = kit.cover({ w: 3.4, h: 1.0, d: 2.9, deck: DK, left: 'none', right: 'none', back: 'none', top: 'none', accent: M.amber, tower: false })
    ab.children.slice(4).forEach(o => { o.visible = false })
    const ac = group([], { x: 0.4 }), AR = 1.1
    asher.add(ab, ac)
    ac.add(shell(AR, 1.35, { y: DK, from: 72, to: 252 }), shell(AR, 0.62, { y: DK, from: 252, to: 288 }), shell(AR, 0.4, { y: DK + 0.95, from: 252, to: 288 }), torus(AR, 0.045, DK), torus(AR, 0.045, DK + 1.35),
      shell(AR, 0.42, { y: DK + 1.35, rTop: 0.24, from: 72, to: 288 }), torus(0.25, 0.04, DK + 1.78))
    const tube = new THREE.MeshStandardMaterial({ color: 0xd6ecf5, transparent: true, opacity: 0.32, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })
    ac.add(cyl(0.22, 0.22, 1.15, tube, { y: DK + 1.78, open: true }), cyl(0.27, 0.27, 0.1, M.steel, { y: DK + 2.92 }), cyl(0.06, 0.06, 0.35, M.steel, { y: DK + 3.0 }))
    for (let i = 0; i < 4; i++) ac.add(torus(0.3, 0.025, DK + 2.05 + i * 0.2, M.copper))
    const aGlow = [cyl(0.17, 0.17, 1.0, glow(0xff7ab0, 0.85), { y: DK + 1.82, shadow: false }), cyl(0.2, 0.8, 0.95, glow(0xff9cc4, 0.2), { y: DK + 0.82, seg: 36, shadow: false })]
    ac.add(...aGlow)
    const hot = new THREE.MeshStandardMaterial({ color: 0x7d8993, emissive: 0xff4a12, emissiveIntensity: 0.1, roughness: 0.5 })
    ac.add(cyl(0.72, 0.76, 0.55, M.grey, { y: DK + 0.02, seg: 40 }), cyl(0.68, 0.68, 0.09, hot, { y: DK + 0.57, seg: 40 }))
    const aw = kit.wafer({ r: 0.58 }), AY = DK + 0.665, blade = box(1.3, 0.03, 0.18, M.steel); ac.add(aw, blade)
    asher.add(box(0.55, 0.95, 1.3, M.white, { x: -1.4, y: DK, r: 0.04 }), box(0.02, 0.16, 1.05, M.dark, { x: -1.115, y: DK + 0.62, shadow: false }))
    const rad = kit.particles({ max: 130, color: 0xff5f9e, size: 0.075 }); ac.add(rad)

    // ================= 습식 세정조 =================
    const bench = group([], { x: 5.35, z: -0.9 }), BW = 7
    const bc = kit.cover({ w: BW, h: 3.5, d: 2.5, deck: DK, front: 'glass', left: 'glass', right: 'glass', top: 'glass', accent: M.teal })
    bench.add(bc)
    for (const x of [-1.8, 1.8]) bench.add(cyl(0.24, 0.24, 1.0, M.steel, { x, y: 3.45, z: -0.95 }))
    bench.add(box(BW - 0.4, 0.4, 0.3, M.panel, { y: 2.95, z: -1.02 }))
    const TX = [-2.15, 0, 2.15], liq = c => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false })
    TX.forEach((x, i) => {
      bench.add(box(1.7, 0.06, 1.5, M.panel, { x, y: DK + 0.02 }))
      for (const s of [-1, 1]) bench.add(box(0.05, 1.05, 1.5, i === 2 ? M.steel : M.glass, { x: x + s * 0.83, y: DK + 0.04 }))
      bench.add(box(1.7, 1.05, 0.05, i === 2 ? M.steel : M.glass, { x, y: DK + 0.04, z: -0.73 }), box(1.7, i === 2 ? 0.5 : 1.05, 0.05, M.glass, { x, y: DK + 0.04, z: 0.73 }))
      if (i < 2) bench.add(box(1.6, i ? 0.98 : 0.86, 1.4, liq([0x7cc48f, 0x6db8e8][i]), { x, y: DK + 0.06 }))
      const s = kit.sign(['약액', '헹굼(초순수)', '건조'][i], { w: 1.6, h: 0.36, bg: '#1f6664' }); s.position.set(x, 0.4, 1.27); bench.add(s)
    })
    const fall = kit.arrows({ count: 16, color: 0x3a9bdc, opacity: 0.8, length: 0.3, width: 0.04 }); bench.add(fall)
    const air = kit.arrows({ count: 12, color: 0xe08a3c, opacity: 0.8, length: 0.32, width: 0.035 }); bench.add(air)
    bench.add(box(BW - 0.5, 0.12, 0.16, M.dark, { y: 2.98, z: -0.55 }))
    const car = group([box(0.6, 0.24, 0.8, M.blue, { y: 2.82, z: -0.25, r: 0.03 })]), rod = box(0.08, 1, 0.08, M.steel), bar = box(1.0, 0.07, 0.1, M.steel), cas = kit.cassette({ r: 0.46, count: 6, gap: 0.12 })
    const fin = [-1, 1].map(s => box(0.05, 0.66, 0.08, M.steel, { x: s * 0.49 }))
    car.add(rod, bar, cas, ...fin); bench.add(car)
    const drops = kit.particles({ max: 60, color: 0x4aa9dd, size: 0.06 }); bench.add(drops)

    // ================= 식각 후 검사(장비 목록에 없는 작은 설비) =================
    const insp = group([], { x: -1.0, z: 3.3 })
    insp.add(box(2.7, 0.7, 1.1, M.white, { r: 0.05 }), box(2.72, 0.05, 1.12, M.grey, { y: 0.52, shadow: false }), box(0.12, 0.85, 0.12, M.panel, { x: -0.65, y: 0.7, z: -0.42 }), box(0.14, 0.12, 0.6, M.panel, { x: -0.65, y: 1.5, z: -0.18 }), cyl(0.13, 0.08, 0.34, M.dark, { x: -0.65, y: 1.22, z: 0.05 }), box(1.2, 0.88, 0.07, M.black, { x: 0.65, y: 0.78, z: 0.1, r: 0.03 }))
    const st = group([cyl(0.42, 0.42, 0.08, M.dark)], { x: -0.65, y: 0.7, z: 0.05 }), iw = kit.wafer({ r: 0.45 }); iw.position.y = 0.08; st.add(iw); insp.add(st)
    const eye = cyl(0.02, 0.05, 0.42, glow(0x19c37d, 0.7), { x: -0.65, y: 0.81, z: 0.05, shadow: false }); insp.add(eye)
    const is = kit.sign('식각 후 검사', { w: 1.3, h: 0.3, bg: '#33566b' }); is.position.set(0, 0.28, 0.57); insp.add(is)
    // 단면 영상: 홈이 바닥까지 곧게 뚫렸는지 본다.
    const drawI = k => (c, W, H) => {
      c.fillStyle = '#0d1318'; c.fillRect(0, 0, W, H)
      c.fillStyle = '#59636b'; c.fillRect(0, H * 0.58, W, H * 0.2)
      for (let i = 0; i < 4; i++) { const x = W * (0.03 + i * 0.26); c.fillStyle = '#aab4bb'; c.fillRect(x, H * 0.24, W * 0.16, H * 0.34); c.strokeStyle = '#f3f6f8'; c.lineWidth = 4; c.strokeRect(x, H * 0.24, W * 0.16, H * 0.34) }
      if (k < 1) { c.fillStyle = 'rgba(13,19,24,.94)'; c.fillRect(0, H * 0.8 * k, W, H) }
      c.fillStyle = '#17222b'; c.fillRect(0, H * 0.8, W, H * 0.2)
      if (k >= 1) for (const [color, lw] of [['#17222b', 11], ['#ffd43b', 5]]) { c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); const a = W * 0.29, b = W * 0.45; for (const x of [a, b]) { c.moveTo(x, H * 0.3); c.lineTo(x, H * 0.5) } c.moveTo(a, H * 0.4); c.lineTo(b, H * 0.4); c.stroke() }
      c.font = `700 ${H * 0.12}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = k >= 1 ? '#49e29b' : '#c9d5de'
      c.fillText(k >= 1 ? '선폭·깊이 확인 ✓' : k > 0 ? '검사 중' : '대기', W / 2, H * 0.905)
    }
    const mon = kit.screen(1.1, 0.78, drawI(0), { px: 420 }); mon.position.set(0.65, 1.22, 0.145); insp.add(mon)
    let monK = 0

    root.add(etcher, asher, bench, insp)

    const v = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0), up = new THREE.Vector3(0, 1, 0)
    const update = ({ beat, p, time, dt }) => {
      // ---- 식각기 ----
      const load = beat === 0 && p < 0.62, closed = beat === 0 ? seg(p, 0.6, 0.68) : beat === 2 ? 1 - seg(p, 0.86, 0.94) : beat < 2 ? 1 : 0
      gate.position.y = DK + 0.57 + 0.28 - (1 - closed) * 0.56
      const cutK = beat === 0 ? 0 : beat === 1 ? lin(p, 0.18, 0.96) * 0.84 : beat === 2 ? 0.84 + 0.16 * seg(p, 0.05, 0.45) : 1
      const openCol = mixColor(FILM.oxide, FILM.bare, cutK)
      paintPattern(ew, FILM.resist, openCol); paintPattern(hw, FILM.resist, FILM.oxide)
      hw.visible = load && p < 0.61
      if (load) robot.transfer(p / 0.62, S0, S1, hw); else robot.park(S0)
      ew.visible = (beat === 0 && !hw.visible) || beat === 1 || beat === 2
      ew.position.set(-0.1 * (beat === 0 ? 1 : 1), WY - 0.01, 0)
      const on = beat === 1 ? seg(p, 0.1, 0.18) : beat === 2 ? 1 - seg(p, 0.64, 0.7) : 0, end = beat === 2 ? seg(p, 0.36, 0.46) : 0
      plasma.forEach((c, i) => { c.visible = on > 0.01; c.material.color.copy(VIO).lerp(END, end); c.material.opacity = [0.24, 0.26, 0.3][i] * on * (0.92 + 0.08 * Math.sin(time * 23 + i)) })
      winG.material.color.set(0x223040); if (on > 0.01) winG.material.color.lerp(plasma[0].material.color, on)
      for (let i = 0; i < 46; i++) {
        const a = i * 2.39996, r = Math.sqrt(i / 46) * 0.6, f = (time * 1.1 + i * 0.618) % 1
        ions.set(i, v.set(-0.1 + Math.cos(a) * r, WY + 0.05 + (1 - f) * 0.62, Math.sin(a) * r), down, on > 0.5 ? Math.min(1, f * 6) : 0)
      }
      ions.commit()
      const flow = (beat === 1 && p > 0.02) || (beat === 2 && p < 0.64)
      if (dt && flow) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 0.8; gas.spawn({ x: Math.cos(a) * r, y: DK + 1.7, z: Math.sin(a) * r, vy: -0.8, life: 0.55 }) }
      // 공기 빼기와 반응 뒤 기체: 바닥 옆 펌프 관으로 빠진다.
      if (dt && (flow || (beat === 0 && p > 0.68))) { const a = Math.random() * 1.2 + 0.4; gas.spawn({ x: Math.sin(a) * 1.05, y: WY + 0.3, z: Math.cos(a) * 1.05, vx: 0.15, vy: -0.75, life: 0.9 }) }
      gas.step(dt)
      const T = beat === 0 ? (p < 0.62 ? '웨이퍼 넣기' : '공기 빼는 중') : beat === 1 ? '식각 중' : beat === 2 ? (p < 0.4 ? '식각 중' : p < 0.68 ? '종말점 감지' : '완료') : '대기'
      lamp.setText(T, T === '종말점 감지' ? '#1f63c4' : T === '식각 중' ? '#6a35c9' : '#33566b')

      // ---- 애셔 ----
      const A = beat === 3, inn = A ? seg(p, 0.02, 0.12) - seg(p, 0.92, 1) * 0 : 0
      aw.visible = A
      aw.position.set(lerp(-1.75, 0, inn), AY + 0.02 * (1 - inn), 0)
      const back = A ? seg(p, 0.13, 0.19) : 1
      blade.visible = A && back < 1
      blade.position.set(lerp(lerp(-1.75, 0, inn), -1.9, back) - 0.35, AY - 0.005, 0)
      const ash = A ? seg(p, 0.25, 0.85) : 0
      paintPattern(aw, mixColor(mixColor(FILM.resist, dark, Math.sin(ash * PI) * 0.35), FILM.oxide, ash), FILM.bare)
      const ag = A ? pulse(p, 0.19, 0.9, 0.04) : 0
      aGlow[0].visible = aGlow[1].visible = ag > 0.01
      aGlow[0].material.opacity = 0.85 * ag * (0.93 + 0.07 * Math.sin(time * 21)); aGlow[1].material.opacity = 0.2 * ag
      hot.emissiveIntensity = 0.1 + 0.8 * (A ? pulse(p, 0.1, 0.95, 0.06) : 0)
      if (dt && ag > 0.5) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, s = Math.random() * 0.55; rad.spawn({ x: 0, y: DK + 1.85, z: 0, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: -1.05, life: 1.05 }) }
      rad.step(dt)

      // ---- 세정조 ----
      const W = beat === 4
      const x = !W ? TX[0] : p < 0.38 ? TX[0] : p < 0.7 ? lerp(TX[0], TX[1], seg(p, 0.32, 0.4)) : lerp(TX[1], TX[2], seg(p, 0.66, 0.73))
      const xx = W ? lerp(lerp(TX[0], TX[1], seg(p, 0.32, 0.4)), TX[2], seg(p, 0.64, 0.72)) : x
      const wet = W ? pulse(p, 0.04, 0.32, 0.06) + pulse(p, 0.4, 0.64, 0.06) + pulse(p, 0.72, 0.96, 0.05) : 0
      car.visible = true; cas.visible = W
      car.position.x = xx
      const cy = lerp(1.98, DK + 0.12, Math.min(1, wet))
      cas.position.y = cy; bar.position.y = cy + 1.14; rod.scale.y = Math.max(0.05, 2.84 - bar.position.y); rod.position.y = bar.position.y + rod.scale.y / 2
      if (!W) { bar.position.y = 2.55; rod.scale.y = 0.29; rod.position.y = 2.69 }
      fin.forEach(f => { f.position.y = bar.position.y - 0.31 })
      paintPattern(cas.front, FILM.oxide, FILM.bare)
      for (const w of cas.wafers) if (w !== cas.front) w.fill(FILM.oxide)
      for (let i = 0; i < 16; i++) {
        const s = i % 2 ? 1 : -1, f = (time * 0.9 + i * 0.23) % 1, front = i < 10
        v.set(front ? TX[1] + (i - 4.5) * 0.16 : TX[1] + s * 0.89, DK + 1.02 - f * 0.75, front ? 0.79 : (i - 13) * 0.2)
        fall.set(i, v, down, W && p > 0.36 && p < 0.7 ? Math.min(1, (1 - f) * 4) : 0)
      }
      fall.commit()
      for (let i = 0; i < 12; i++) {
        const f = (time * 0.7 + i * 0.29) % 1
        v.set(TX[2] + ((i % 6) - 2.5) * 0.24, DK + 0.55 + f * 0.85, i < 6 ? 0.62 : -0.5)
        air.set(i, v, up, W && p > 0.75 && p < 0.96 ? Math.min(1, f * 5, (1 - f) * 5) : 0)
      }
      air.commit()
      if (dt && W && ((p > 0.3 && p < 0.38) || (p > 0.62 && p < 0.7))) drops.spawn({ x: xx + (Math.random() - 0.5) * 0.7, y: cy, z: (Math.random() - 0.5) * 0.6, vy: -0.8, life: 0.9 })
      drops.step(dt)
      bc.status(W ? 'run' : 'idle')

      // ---- 검사 ----
      const I = beat === 5
      iw.visible = I; paintPattern(iw, FILM.oxide, FILM.bare)
      const t = I ? Math.min(3, Math.floor(p * 5)) : 0
      st.position.x = -0.65 + (I ? [0, 0.14, -0.14, 0][t] : 0)
      eye.visible = I && p > 0.08 && p < 0.72
      const k = I ? Math.round(lin(p, 0.1, 0.7) * 20) / 20 : 0
      if (k !== monK) { monK = k; mon.redraw(drawI(k)) }
    }
    return {
      equipment: {
        'plasma-etcher': { object: etcher, beats: [0, 1, 2], view: { target: [-5.45, 1.7, -0.8], az: -6, el: 24, width: 7, height: 4.6 }, label: [-4.6, 3.75, -0.9] },
        asher: { object: asher, beats: [3], view: { target: [-0.4, 2.3, -0.8], az: 0, el: 16, width: 5.6, height: 4.5 }, label: [-0.15, 4.32, -0.9] },
        'etch-wet-bench': { object: bench, beats: [4], view: { target: [5.35, 1.55, -0.8], az: -6, el: 17, width: 8.6, height: 5 }, label: [5.35, 4.15, -0.9] }
      },
      update
    }
  }
}
