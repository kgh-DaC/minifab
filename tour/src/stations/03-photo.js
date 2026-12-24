// 포토: 트랙(도포, 굽기, 현상) → 노광기 → 트랙 → CD-SEM. 한 장의 웨이퍼를 따라간다.
import { OPEN, at } from '../section/handoff.js'
import { FIELD, FIELDS, FILM, wafer as makeWafer } from '../kit/wafer.js'
import { FONT } from '../kit/text.js'

const TWO = Math.PI * 2

/** 웨이퍼 표면: 도포 반지름 coat, 노광한 칸 수 exposed(소수 = 훑는 중), 현상 dev, 덮인 액체 puddle */
function paint(w, { coat = 0, exposed = 0, dev = 0, puddle = 0 }) {
  const key = [coat.toFixed(2), exposed.toFixed(1), dev.toFixed(2), puddle.toFixed(2)].join()
  w.draw(c => {
    c.fillStyle = FILM.oxide; c.fillRect(-1, -1, 2, 2)
    if (coat > 0) { c.fillStyle = FILM.resist; c.beginPath(); c.arc(0, 0, coat * 1.01, 0, 7); c.fill() }
    FIELDS.forEach(([x, y], i) => {
      const part = Math.min(1, Math.max(0, exposed - i))
      if (!part) return
      const l = x - FIELD / 2 + 0.015, t = y - FIELD / 2 + 0.015, s = FIELD - 0.03
      c.save()
      c.beginPath(); c.rect(l, t, s * part, s); c.clip()
      // 마스크의 투명한 자리로 빛이 지난 곳만 색이 바뀌고, 현상 때 그 자리가 녹는다.
      for (const [color, a] of [[FILM.exposed, 1], [FILM.oxide, dev]]) {
        c.globalAlpha = a; c.fillStyle = color
        for (let k = 0; k < 4; k++) c.fillRect(l + 0.03 + k * 0.09, t + 0.03, 0.045, s * 0.56)
        c.fillRect(l + 0.03, t + s * 0.72, s - 0.06, 0.05); c.fillRect(l + 0.03, t + s * 0.88, s * 0.5, 0.035)
      }
      c.restore()
    })
    if (puddle > 0) { c.fillStyle = `rgba(120,190,225,${0.6 * puddle})`; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill() }
  }, key)
}

export default {
  id: '03-photo',
  tint: 'yellow',
  view: { target: [0, 1.75, -0.3], az: 0, el: 25, width: 20.4, height: 7 },
  timeline: [{ step: 0, dur: 8 }, { step: 1, dur: 14 }, { step: 2, dur: 20 }, { step: 3, dur: 18 }, { step: 4, dur: 13 }],

  // 단면: 앞 스테이션(산화)의 끝 상태에서 시작한다. 각 단계의 set은 그 단계가 끝난 모습이다.
  section: {
    steps: [
      { set: {} },
      { set: { pr: 14 }, during: [0.4, 0.62], fx: { type: 'rain', during: [0.33, 0.55], spans: [[40, 60]], color: '#d9731a', label: '감광액' } },
      { set: { pr: at(14, 0), prx: at(0, 14) }, during: [0.36, 0.85], fx: { type: 'light', during: [0.32, 0.92], spans: OPEN } },
      { set: { prx: 0 }, during: [0.6, 0.84], fx: { type: 'rain', during: [0.55, 0.86], label: '현상액' } },
      { set: {}, fx: { type: 'measure', during: [0.22, 1], spans: [[38, 62]], label: '선폭(CD)' } }
    ]
  },

  build({ THREE, kit, group: root }) {
    const { M, box, cyl, group, glow, seg, lin, lerp, pulse } = kit

    // ================= 트랙 =================
    const track = group([], { x: -5.25, z: -0.5 }), DECK = 0.9
    const tc = kit.cover({ w: 7, h: 3.1, d: 4.2, deck: DECK, front: 'glass', left: 'glass', right: 'none', top: 'none', accent: M.amber })
    track.add(tc)
    track.add(box(6, 0.06, 0.28, M.dark, { y: DECK + 0.02, z: 0.5 }), box(6, 0.04, 0.06, M.chrome, { y: DECK + 0.08, z: 0.5 }))
    const cup = x => {
      const g = group([
        cyl(0.86, 0.78, 0.42, M.panel, { open: true, seg: 40 }), cyl(0.8, 0.8, 0.03, M.grey, { y: 0.02 }),
        cyl(0.14, 0.18, 0.34, M.dark, { y: 0.02 })], { x, y: DECK + 0.02, z: -1.05 })
      g.children[0].material = new THREE.MeshStandardMaterial({ color: 0xe9eff3, side: THREE.DoubleSide, roughness: 0.4 })
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.035, 8, 48), M.steel)
      lip.rotation.x = Math.PI / 2; lip.position.y = 0.42
      const arm = group([cyl(0.07, 0.07, 0.95, M.steel), box(0.09, 0.07, 1.02, M.steel, { y: 0.92, z: 0.45 }), cyl(0.05, 0.02, 0.26, M.dark, { y: 0.7, z: 0.92 })], { x: -0.05, z: -0.92 })
      g.add(lip, arm)
      track.add(g)
      return { g, arm }
    }
    const CX = -2.2, DX = 2.2, BX = 0
    const coat = cup(CX), dev = cup(DX)
    // 굽기 칸: 가열판을 여러 층으로 쌓고 맨 아래 칸을 쓴다.
    const bake = group([], { x: BX, y: DECK, z: -1.15 }), hot = []
    for (const sx of [-1, 1]) bake.add(box(0.08, 2.0, 1.5, M.panel, { x: sx * 0.86 }))
    for (let i = 0; i < 3; i++) {
      const m = new THREE.MeshStandardMaterial({ color: 0x8b98a3, roughness: 0.4, emissive: 0xff4a12, emissiveIntensity: 0 })
      hot.push(m)
      bake.add(box(1.7, 0.05, 1.5, M.panel, { y: 0.12 + i * 0.62 }), cyl(0.68, 0.68, 0.09, m, { y: 0.17 + i * 0.62, z: 0.05 }))
    }
    bake.add(box(1.8, 0.07, 1.5, M.white, { y: 2.0 }))
    track.add(bake)
    for (const [t, x] of [['도포', CX], ['굽기', BX], ['현상', DX]]) {
      const s = kit.sign(t, { w: 1, h: 0.36, bg: '#7a4a08' })
      s.position.set(x, x === BX ? 3.12 : 2.82, x === BX ? -0.4 : -2.0); track.add(s)
    }
    for (const x of [-2.75, -1.55]) {
      const lp = kit.loadPort({ deck: DECK }), f = kit.foup()
      lp.position.set(x, 0, 2.62); f.position.set(x, DECK, 2.62)
      track.add(lp, f)
    }
    const robot = kit.robotArm({ railZ: 0.5, y: DECK + 0.1, link: 0.96 })
    track.add(robot)
    const tw = makeWafer({ r: 0.58 })
    track.add(tw)
    const drop = kit.sphere(0.07, glow(0xf08a24), { shadow: false }), rinse = cyl(0.035, 0.05, 0.36, glow(0x4aa9dd, 0.8), { shadow: false })
    track.add(drop, rinse)
    const spray = kit.particles({ max: 90, color: 0xe58a2a, size: 0.07 })
    track.add(spray)

    const S = {
      foup: { x: -2.75, y: DECK + 0.42, z: 2.25, rail: -2.6 },
      coat: { x: CX, y: DECK + 0.38, z: -1.05, rail: CX },
      bake: { x: BX, y: DECK + 0.27, z: -1.1, rail: BX },
      dev: { x: DX, y: DECK + 0.38, z: -1.05, rail: DX },
      port: { x: 4.12, y: DECK + 0.42, z: 0.5, rail: 2.5 }
    }

    // ================= 노광기 =================
    const scanner = group([], { x: 2.35, z: -0.6 }), SH = 4.75
    const sc = kit.cover({ w: 6, h: SH, d: 3.8, deck: 0.8, left: 'none', right: 'solid', top: 'half', accent: M.blue })
    scanner.add(sc)
    // 오른쪽 전장부: 단면을 보여 주는 창 옆의 닫힌 몸체
    scanner.add(box(1.25, SH - 0.8, 3.78, M.white, { x: 2.38, y: 0.8, r: 0.05 }), box(0.9, 2.2, 0.03, M.panel, { x: 2.38, y: 1.4, z: 1.9 }), box(0.05, 0.4, 0.05, M.dark, { x: 2.05, y: 2.3, z: 1.93 }))
    for (let i = 0; i < 6; i++) scanner.add(box(0.8, 0.04, 0.02, M.grey, { x: 2.38, y: 3.95 + i * 0.09, z: 1.91, shadow: false }))
    const LX = 0.55, MX = -1.75, WY = 1.3
    scanner.add(box(4.7, 0.16, 3, M.grey, { x: -0.6, y: 0.8, r: 0.03 }))
    // 렌즈 묶음
    const barrel = new THREE.MeshStandardMaterial({ color: 0x4c5f70, metalness: 0.55, roughness: 0.35 })
    for (const [y, a, b, h] of [[1.68, 0.4, 0.3, 0.2], [1.88, 0.56, 0.5, 0.42], [2.3, 0.62, 0.62, 0.5], [2.8, 0.5, 0.58, 0.3]]) scanner.add(cyl(a, b, h, barrel, { x: LX, y, seg: 40 }))
    for (const y of [2.28, 2.78, 3.08]) scanner.add(cyl(0.67, 0.67, 0.05, M.chrome, { x: LX, y, seg: 40 }))
    scanner.add(box(2.6, 0.12, 1.5, M.panel, { x: LX, y: 2.5, z: -0.95 }), box(0.18, 2.6, 0.18, M.panel, { x: LX - 1.2, y: 0.95, z: -1.55 }), box(0.18, 2.6, 0.18, M.panel, { x: LX + 1.0, y: 0.95, z: -1.55 }))
    // 마스크대
    const frame = [box(2.7, 0.08, 0.1, M.dark, { x: LX, y: 3.36, z: 0.42 }), box(2.7, 0.08, 0.1, M.dark, { x: LX, y: 3.36, z: -0.42 })]
    const reticle = group([], { x: LX, y: 3.45 })
    reticle.add(box(1.1, 0.05, 0.1, M.steel, { z: 0.4 }), box(1.1, 0.05, 0.1, M.steel, { z: -0.4 }), box(0.1, 0.05, 0.8, M.steel, { x: 0.52 }), box(0.1, 0.05, 0.8, M.steel, { x: -0.52 }))
    const mask = kit.screen(0.92, 0.7, (c, w, h) => {
      c.fillStyle = '#20303d'; c.fillRect(0, 0, w, h)
      const open = (...r) => { c.clearRect(...r); c.fillStyle = 'rgba(205,232,245,.8)'; c.fillRect(...r) }
      for (let k = 0; k < 4; k++) open(w * (0.08 + k * 0.23), h * 0.08, w * 0.12, h * 0.5)
      open(w * 0.08, h * 0.68, w * 0.84, h * 0.08); open(w * 0.08, h * 0.84, w * 0.45, h * 0.07)
    }, { px: 256, doubleSide: true })
    mask.rotation.x = -Math.PI / 2; mask.position.y = 0.04
    reticle.add(mask)
    scanner.add(...frame, reticle)
    // 조명부와 띠 모양 빛
    scanner.add(box(1.0, 0.42, 1.0, M.dark, { x: LX, y: 3.98, z: -0.1, r: 0.05 }), box(0.45, 0.35, 1.3, M.dark, { x: LX, y: 4.02, z: -1.1 }))
    const VIO = 0x8a4dff
    // 위아래 폭이 다른 띠: 렌즈 위는 넓고, 웨이퍼 위에서는 줄어든다.
    const beam = (wTop, wBot, dTop, dBot, h, y, o) => {
      const g = new THREE.BoxGeometry(1, h, 1), q = g.attributes.position
      for (let i = 0; i < q.count; i++) { const up = q.getY(i) > 0; q.setX(i, q.getX(i) * (up ? wTop : wBot)); q.setZ(i, q.getZ(i) * (up ? dTop : dBot)) }
      const m = new THREE.Mesh(g, glow(VIO, o))
      m.position.set(LX, y + h / 2, 0)
      scanner.add(m)
      return m
    }
    const beams = [beam(0.2, 0.2, 0.62, 0.62, 0.5, 3.5, 0.6), beam(0.2, 0.5, 0.62, 0.7, 0.34, 3.12, 0.45), beam(0.3, 0.07, 0.4, 0.24, 0.38, WY + 0.02, 0.75)]
    // 받침대 두 개와 측정부
    const stage = () => {
      const g = group([box(1.45, 0.16, 1.45, M.white, { r: 0.03 }), box(1.46, 0.04, 1.46, M.blue, { y: 0.03, shadow: false }), cyl(0.62, 0.62, 0.07, M.dark, { y: 0.16 })], { y: 1.05 })
      scanner.add(g)
      return g
    }
    const stA = stage(), stB = stage()
    const sensor = group([box(0.5, 0.42, 0.5, M.dark, { r: 0.05 }), cyl(0.1, 0.07, 0.18, M.steel, { y: -0.18 })], { x: MX, y: 2.2 })
    scanner.add(sensor, box(0.14, 0.14, 1.5, M.panel, { x: MX, y: 2.34, z: -0.95 }))
    const probe = cyl(0.018, 0.018, 0.75, glow(0x1ea7ff, 0.85), { x: MX, y: WY, seg: 8, shadow: false })
    scanner.add(probe)
    const sw = makeWafer({ r: 0.58 }), next = makeWafer({ r: 0.58 })
    scanner.add(sw, next)
    paint(next, { coat: 1 })
    const tagA = kit.sign('노광용', { w: 0.95, h: 0.3, bg: '#5b2fd6' }), tagB = kit.sign('측정용', { w: 0.95, h: 0.3, bg: '#0b6fa8' })
    for (const [t, x] of [[tagA, LX], [tagB, MX]]) { t.position.set(x, 0.99, 1.52); t.rotation.x = -0.35; scanner.add(t) }

    // ================= CD-SEM =================
    const sem = group([], { x: 7.6, z: -0.6 })
    const cc = kit.cover({ w: 2.7, h: 1.75, d: 2.6, deck: 0.85, front: 'glass', left: 'glass', right: 'solid', top: 'half', accent: M.teal, tower: false })
    sem.add(cc)
    const KX = -0.45
    for (const [y, a, b, h] of [[1.5, 0.12, 0.05, 0.14], [1.64, 0.36, 0.36, 0.2], [1.84, 0.26, 0.3, 0.6], [2.44, 0.31, 0.31, 0.16], [2.6, 0.22, 0.26, 0.55], [3.15, 0.27, 0.27, 0.12], [3.27, 0.13, 0.2, 0.3]]) sem.add(cyl(a, b, h, y === 2.44 || y === 3.15 ? M.chrome : M.white, { x: KX, y, seg: 30 }))
    const semStage = group([box(1.05, 0.1, 1.05, M.steel, { r: 0.02 }), cyl(0.5, 0.5, 0.05, M.dark, { y: 0.1 })], { x: KX, y: 0.87, z: 0.1 })
    const mw = makeWafer({ r: 0.55 })
    mw.position.y = 0.16
    semStage.add(mw)
    paint(mw, { coat: 1, exposed: 12, dev: 1 })
    const ebeam = cyl(0.012, 0.022, 0.46, glow(0x19c37d), { x: KX, y: 1.05, z: 0.1, seg: 8, shadow: false })
    sem.add(semStage, ebeam)
    sem.add(box(0.09, 1.0, 0.09, M.dark, { x: 0.75, y: 1.7, z: 0.1 }), box(1.75, 1.35, 0.1, M.black, { x: 0.58, y: 2.42, z: 0.2, r: 0.04 }))
    // 화면 그림: 어두운 바탕에 양쪽 가장자리가 밝은 감광액 선
    const drawSem = (k, ok) => (c, W, H) => {
      c.fillStyle = '#0c1116'; c.fillRect(0, 0, W, H)
      const h = H * 0.8 * k, lw = W * 0.17
      for (let y = 0; y < h; y += 3) for (let i = 0; i < 3; i++) {
        const j = Math.sin(y * 0.35 + i * 2) * 1.6 + Math.sin(y * 0.11 + i) * 1.6, x = W * (0.12 + i * 0.3) + j
        c.fillStyle = '#5f666c'; c.fillRect(x, y, lw, 3)
        c.fillStyle = '#f1f4f6'; c.fillRect(x - 5, y, 9, 3); c.fillRect(x + lw - 4, y, 9, 3)
      }
      if (k < 1 && ok >= 0) { c.fillStyle = '#2fe08d'; c.fillRect(0, h, W, 3) }
      c.fillStyle = '#17222b'; c.fillRect(0, H * 0.8, W, H * 0.2)
      if (ok > 0) {
        const x0 = W * 0.42, x1 = x0 + lw, y = H * 0.42
        c.strokeStyle = c.fillStyle = '#ffd43b'; c.lineWidth = 5
        c.beginPath(); c.moveTo(x0, y - 60); c.lineTo(x0, y + 60); c.moveTo(x1, y - 60); c.lineTo(x1, y + 60); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke()
      }
      c.font = `700 ${H * 0.115}px ${FONT}`; c.textBaseline = 'middle'; c.textAlign = 'center'
      c.fillStyle = ok >= 1 ? '#49e29b' : '#c9d5de'
      c.fillText(ok >= 1 ? '선폭(CD) 합격 ✓' : ok < 0 ? '대기' : ok > 0 ? '선폭(CD) 재는 중' : '전자빔 주사 중', W / 2, H * 0.905)
    }
    const monitor = kit.screen(1.62, 1.22, drawSem(0, -1), { px: 512 })
    monitor.position.set(0.58, 3.095, 0.31)
    sem.add(monitor)
    const semPort = kit.loadPort({ deck: 0.85 }), semFoup = kit.foup()
    semPort.position.set(0.75, 0, 1.85); semFoup.position.set(0.75, 0.85, 1.85)
    sem.add(semPort, semFoup)
    let monKey = ''

    root.add(track, scanner, sem)

    const idleRobot = () => robot.park(S.bake)
    const fields = FIELDS.length
    const PTS = [[-0.22, 0.22], [0.22, 0.22], [0.22, -0.22]]

    const update = ({ beat, p, time, dt }) => {
      tw.visible = beat < 4
      tw.rotation.y = 0
      sw.visible = false
      drop.visible = rinse.visible = false
      let look = { coat: beat >= 2 ? 1 : 0, exposed: beat >= 3 ? 12 : 0 }, heat = 0, nozzleC = 0, nozzleD = 0, spin = 0, spinAt = null
      let shine = false, sensing = false, ax = LX, az = 0, bx = MX, rx = 0, nextOn = true

      const move = (q, a, b) => robot.transfer(q, S[a], S[b], tw)
      const rest = (s, at) => { const o = S[s]; tw.position.set(o.x, o.y, o.z); robot.park(S[at ?? s]) }

      if (beat === 0) { // 표면 준비: 굽기 칸으로
        if (p < 0.55) move(p / 0.55, 'foup', 'bake'); else { rest('bake'); heat = pulse(p, 0.56, 1, 0.1) }
      } else if (beat === 1) { // 도포와 소프트 베이크
        if (p < 0.27) move(p / 0.27, 'bake', 'coat')
        else if (p < 0.64) {
          rest('coat', 'bake')
          nozzleC = pulse(p, 0.27, 0.5, 0.045)
          if (p > 0.32 && p < 0.38) { drop.visible = true; drop.position.set(CX, lerp(DECK + 0.72, DECK + 0.46, lin(p, 0.32, 0.38)), -1.05) }
          look.coat = 0.13 * seg(p, 0.37, 0.4) + 0.87 * seg(p, 0.42, 0.56)
          spin = pulse(p, 0.41, 0.63, 0.03); spinAt = 'coat'
        } else if (p < 0.88) { look.coat = 1; move((p - 0.64) / 0.24, 'coat', 'bake') } else { look.coat = 1; rest('bake'); heat = pulse(p, 0.88, 1, 0.04) }
      } else if (beat === 2) { // 정렬과 노광
        const E0 = 0.36, E1 = 0.9
        if (p < 0.19) move(p / 0.19, 'bake', 'port')
        else {
          robot.park(S.port)
          tw.visible = false; sw.visible = true
          look.exposed = lin(p, E0, E1) * fields
          const inn = seg(p, 0.19, 0.23), swap = seg(p, 0.31, 0.355)
          // 받침대 A가 측정 자리에서 받아 노광 자리로 간다. B는 뒤로 비켜 측정 자리로 간다.
          ax = lerp(MX, LX, swap); bx = lerp(LX, MX, swap); az = Math.sin(swap * Math.PI) * 0.85
          sensing = (p > 0.235 && p < 0.31) || (p > E0 && p < E1)
          nextOn = p > 0.355
          if (p > E0 && p < E1) {
            const n = Math.min(fields - 1, Math.floor(look.exposed)), f = look.exposed - n
            const [fx, fy] = FIELDS[n], prev = FIELDS[Math.max(0, n - 1)], hop = seg(f, 0, 0.22), scan = lin(f, 0.22, 1)
            look.exposed = n + scan
            shine = f > 0.22
            // 훑는 동안 마스크와 웨이퍼는 반대 방향으로 움직인다.
            const wx = lerp(prev[0] + FIELD / 2, fx - FIELD / 2, hop) + FIELD * scan
            ax = LX - wx * 0.58; az = -lerp(prev[1], fy, hop) * 0.58
            rx = f > 0.22 ? lerp(-0.4, 0.4, scan) : lerp(0.4, -0.4, hop)
          } else if (p >= E1) look.exposed = fields
          sw.position.set(lerp(-3.48, ax, inn), WY - 0.02, lerp(0.4, az, inn))
        }
      } else if (beat === 3) { // 노광 후 베이크와 현상
        look = { coat: 1, exposed: 12, dev: 0 }
        if (p < 0.2) move(p / 0.2, 'port', 'bake')
        else if (p < 0.33) { rest('bake'); heat = pulse(p, 0.2, 0.33, 0.03) } else if (p < 0.52) move((p - 0.33) / 0.19, 'bake', 'dev')
        else if (p < 0.92) {
          rest('dev', 'bake')
          nozzleD = pulse(p, 0.52, 0.9, 0.03)
          rinse.visible = p > 0.55 && p < 0.86
          rinse.position.set(DX, DECK + 0.61, -1.05)
          look.puddle = pulse(p, 0.56, 0.86, 0.05); look.dev = seg(p, 0.6, 0.84)
          spin = pulse(p, 0.72, 0.91, 0.03); spinAt = 'dev'
        } else { rest('dev', 'bake'); look.dev = 1 }
      }
      if (beat === 4) idleRobot()

      paint(tw, look)
      paint(sw, look)
      if (spinAt && spin > 0.02) tw.rotation.y = time * 16
      coat.arm.rotation.y = lerp(1.15, 0, nozzleC); dev.arm.rotation.y = lerp(1.15, 0, nozzleD)
      hot.forEach((m, i) => { m.emissiveIntensity = i ? 0.12 : 0.1 + heat * 1.3 })
      tc.status(beat < 4 && beat !== 2 ? 'run' : 'idle'); sc.status(beat === 2 ? 'run' : 'idle')
      // 회전으로 밀려나는 액체
      if (spin > 0.3) for (let i = 0; i < 2; i++) {
        const a = Math.random() * TWO, s = S[spinAt], c = Math.cos(a), n = Math.sin(a)
        spray.spawn({ x: s.x + c * 0.56, y: s.y + 0.04, z: s.z + n * 0.56, vx: c * 0.8 - n, vy: 0.1, vz: n * 0.8 + c, life: 0.2 })
      }
      spray.material.color.set(spinAt === 'dev' ? 0x4aa9dd : 0xe58a2a)
      spray.step(dt)

      // 노광기
      stA.position.x = ax; stA.position.z = az
      stB.position.x = bx; stB.position.z = beat === 2 && p > 0.31 && p < 0.355 ? -az : 0
      if (beat !== 2) { sensing = true; next.visible = true } else next.visible = nextOn
      // 측정 중인 받침대는 작은 원을 그리며 여러 점을 잰다.
      if (sensing) {
        const t = Math.floor(time * 1.1), k = seg((time * 1.1) % 1, 0, 0.35), ang = lerp(t - 1, t, k) * 1.2566
        const mover = beat === 2 && p < 0.33 ? stA : stB
        mover.position.x = MX + Math.cos(ang) * 0.3; mover.position.z = Math.sin(ang) * 0.3
        if (mover === stA && p > 0.235) sw.position.set(stA.position.x, WY - 0.02, stA.position.z)
      }
      next.position.set(stB.position.x, WY - 0.02, stB.position.z)
      probe.visible = sensing
      reticle.position.x = LX + rx
      for (const b of beams) b.visible = shine

      // CD-SEM
      const on = beat === 4, inn = on ? seg(p, 0.02, 0.16) : 1
      mw.visible = on
      mw.position.set(on ? lerp(1.2, 0, inn) : 0, 0.16 + (on ? Math.sin(inn * Math.PI) * 0.12 : 0), on ? lerp(1.4, 0, inn) : 0)
      const n = Math.min(2, Math.floor(lin(p, 0.16, 0.34) * 3)), pt = PTS[n]
      semStage.position.x = KX - (on ? pt[0] * 0.55 * inn : 0); semStage.position.z = 0.1 - (on ? pt[1] * 0.55 * inn : 0)
      ebeam.visible = on && p > 0.34 && p < 0.72
      ebeam.rotation.z = Math.sin(time * 14) * 0.06
      const k = on ? lin(p, 0.34, 0.7) : 0, ok = !on || p < 0.34 ? -1 : p > 0.84 ? 1 : p > 0.71 ? 0.5 : 0
      const key = `${Math.round(k * 40)},${ok}`
      if (key !== monKey) { monKey = key; monitor.redraw(drawSem(Math.round(k * 40) / 40, ok)) }
    }

    return {
      equipment: {
        'photo-track': { object: track, beats: [0, 1, 3], view: { target: [-5.2, 1.45, -0.4], az: -8, el: 34, width: 8.6, height: 5 }, label: [-5.25, 4.0, -0.5] },
        scanner: { object: scanner, beats: [2], view: { target: [2.1, 2.45, -0.4], az: -14, el: 14, width: 8, height: 5.6 }, label: [2.0, 5.0, -0.6] },
        'cd-sem': { object: sem, beats: [4], view: { target: [7.6, 2.05, 0], az: -8, el: 24, width: 5, height: 3.9 }, label: [7.05, 4.0, -0.6] }
      },
      update
    }
  }
}
