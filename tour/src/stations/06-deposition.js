// 박막 증착: 세정 → CVD 챔버 → 두께 계측을 한 장의 웨이퍼로 따라간다. PVD와 ALD는 옆에서 같은 시각에 각자의 웨이퍼로 일한다.
import { FIELD, FIELDS, wafer as makeWafer } from '../kit/wafer.js'
import { FONT } from '../kit/text.js'
import { AFTER, ILD as FILM_END, conformal } from '../section/handoff.js'

const TWO = Math.PI * 2
const ILD = '#9ed0dc' // 단면의 절연막 색과 같다.
const GAS_A = 0xe8842a, GAS_B = 0x2b7fd0

/**
 * 앞을 잘라 낸 원통형 진공 챔버. 원점은 챔버 바닥의 가운데다. 08의 배리어·시드 장비도 쓴다.
 * open: 잘라 낸 각도(라디안), turn: 잘린 쪽의 방향(0이면 +z), lid: 'cut'(같은 각도로 자름) | 'full'
 */
export function vacuumChamber({ THREE, kit }, { r, h, open = Math.PI, turn = 0, accent = kit.M.blue, lid = 'cut' }) {
  const { M, box, cyl, group } = kit
  const mat = new THREE.MeshStandardMaterial({ color: 0xc9d2d9, metalness: 0.5, roughness: 0.38, side: THREE.DoubleSide })
  const g = group([cyl(r + 0.08, r + 0.08, 0.1, M.steel, { y: -0.1, seg: 48 }), cyl(r - 0.02, r - 0.02, 0.015, M.grey, { seg: 48 })])
  const shell = group(); shell.rotation.y = turn; g.add(shell)
  const arc = (rad, hh, y, caps) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, hh, 48, 1, !caps, open / 2, TWO - open), mat)
    m.position.y = y + hh / 2; m.castShadow = m.receiveShadow = true
    shell.add(m)
  }
  arc(r, h, 0); arc(r - 0.08, h, 0)
  if (lid === 'cut') arc(r + 0.08, 0.12, h, true); else shell.add(cyl(r + 0.08, r + 0.08, 0.12, mat, { y: h, seg: 48 }))
  // 잘린 면은 강조색으로 칠해 "잘라서 보여 주는 곳"임을 알린다.
  for (const s of [-1, 1]) {
    const a = s * open / 2, e = box(0.035, h, 0.1, accent, { shadow: false })
    e.position.x = Math.sin(a) * (r - 0.04); e.position.z = Math.cos(a) * (r - 0.04); e.rotation.y = a
    shell.add(e)
    if (lid === 'cut') { const q = box(0.035, 0.125, r + 0.08, accent, { y: h, shadow: false }); q.position.x = Math.sin(a) * (r + 0.08) / 2; q.position.z = Math.cos(a) * (r + 0.08) / 2; q.rotation.y = a; shell.add(q) }
  }
  return g
}

/** 꺾인 관 */
export function pipe({ THREE }, points, r, mat) {
  const path = new THREE.CurvePath(), v = points.map(p => new THREE.Vector3(...p))
  for (let i = 1; i < v.length; i++) path.add(new THREE.LineCurve3(v[i - 1], v[i]))
  const pts = path.curves.flatMap((c, i) => [c.getPoint(i ? 0.12 : 0), c.getPoint(0.5), c.getPoint(i < path.curves.length - 1 ? 0.88 : 1)])
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), pts.length * 5, r, 10), mat)
  m.castShadow = !mat.transparent
  return m
}

/** 무늬가 있는 웨이퍼 위에 film 색이 k만큼 덮인 모습 */
function paint(w, k, film, base = '#7f86c9') {
  w.draw(c => {
    c.fillStyle = '#a9b4bf'; c.fillRect(-1, -1, 2, 2)
    for (const [x, y] of FIELDS) {
      const l = x - FIELD / 2 + 0.015, t = y - FIELD / 2 + 0.015, s = FIELD - 0.03
      c.fillStyle = base; c.fillRect(l, t, s, s)
      c.fillStyle = '#6fae7a'
      for (let i = 0; i < 4; i++) c.fillRect(l + 0.03 + i * 0.09, t + 0.03, 0.045, s * 0.86)
    }
    c.globalAlpha = 0.86 * k; c.fillStyle = film; c.fillRect(-1, -1, 2, 2); c.globalAlpha = 1
  }, k.toFixed(2) + film)
}

const CYCLES = 6, PHASE = ['기체 A', '씻어 내기', '기체 B', '씻어 내기'], PHASE_CSS = ['#ff9f4a', '#cdd8e0', '#5fb0ff', '#cdd8e0']
/** ALD 확대 화면: 깊은 홈의 윗면, 옆면, 바닥에 한 주기마다 같은 두께가 더해진다. */
const drawAld = (done, phase, k) => (c, W, H) => {
  c.fillStyle = '#101c26'; c.fillRect(0, 0, W, H)
  const top = H * 0.2, bot = H * 0.7, base = H * 0.79, g = [[0.13, 0.31], [0.41, 0.59], [0.69, 0.87]]
  const surface = () => {
    c.beginPath(); c.moveTo(-40, top)
    for (const [a, b] of g) { c.lineTo(W * a, top); c.lineTo(W * a, bot); c.lineTo(W * b, bot); c.lineTo(W * b, top) }
    c.lineTo(W + 40, top)
  }
  const T = H * 0.0125, t = (done + (phase === 2 ? k : phase === 3 ? 1 : 0)) * T
  c.lineJoin = 'miter'
  const stuck = phase === 0 ? k : phase === 1 ? 1 : phase === 2 ? 1 - k : 0
  if (stuck > 0.05) { surface(); c.setLineDash([5, 6]); c.globalAlpha = stuck; c.strokeStyle = PHASE_CSS[0]; c.lineWidth = 2 * (t + T * 1.3); c.stroke(); c.setLineDash([]); c.globalAlpha = 1 }
  if (t > 0) {
    surface(); c.strokeStyle = ILD; c.lineWidth = 2 * t; c.stroke()
    c.strokeStyle = 'rgba(20,60,80,.55)'
    for (let i = Math.floor(t / T); i > 0; i--) { surface(); c.strokeStyle = '#4d8798'; c.lineWidth = 2 * i * T; c.stroke(); surface(); c.strokeStyle = ILD; c.lineWidth = 2 * i * T - 2; c.stroke() }
  }
  surface(); c.lineTo(W + 40, base); c.lineTo(-40, base); c.closePath(); c.fillStyle = '#8b98a5'; c.fill()
  c.fillStyle = '#22333f'; c.fillRect(0, base, W, H - base)
  c.textBaseline = 'middle'; c.font = `700 ${H * 0.115}px ${FONT}`
  c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillText(`주기 ${Math.min(CYCLES, done + (phase >= 0 ? 1 : 0))} / ${CYCLES}`, W * 0.04, H * 0.9)
  c.textAlign = 'right'; c.fillStyle = phase < 0 ? '#8fa2b0' : PHASE_CSS[phase]; c.fillText(phase < 0 ? (done ? '완료' : '대기') : PHASE[phase], W * 0.96, H * 0.9)
}

export default {
  id: '06-deposition',
  view: { target: [-0.1, 2.2, -0.4], az: 0, el: 22, width: 20.2, height: 7 },
  timeline: [{ step: 0, dur: 11 }, { step: 1, dur: 11 }, { step: 2, dur: 20 }, { step: 3, dur: 12 }, { step: 4, dur: 12 }],

  section: {
    steps: [
      { set: {}, fx: { type: 'rain', during: [0.5, 0.86], label: '세정액' } },
      { set: {} },
      // 윗면, 바닥, 옆벽이 함께 두꺼워지도록 여섯 번에 나눠 키운다.
      { set: { ild: AFTER['06-deposition'].ild }, during: [0.73, 0.84], via: [1, 2, 3, 4, 5].map(i => ({ set: { ild: conformal(FILM_END[0] * i / 6, FILM_END[1] * i / 6) }, during: [0.18 + 0.11 * (i - 1), 0.18 + 0.11 * i] })), fx: { type: 'rain', during: [0.14, 0.84], color: '#c96a1a', label: '원료 기체' } },
      { set: {} },
      { set: {}, fx: { type: 'rain', during: [0.14, 0.86], spans: [[6, 12], [28, 34], [47, 53], [66, 72], [88, 94]], color: '#1f8f55', label: '측정용 빛' } }
    ]
  },

  build({ THREE, kit, group: root }) {
    const { M, box, cyl, group, glow, seg, lin, lerp, pulse } = kit, T = { THREE, kit }
    const std = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, ...o })
    const orange = std(GAS_A), blue = std(GAS_B), green = std(0x4fa06a)
    const CY = 1.5, R = 1.25
    const legs = (g, r = 0.95) => { for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(box(0.12, CY - 0.1, 0.12, M.panel, { x: x * r, z: z * r * 0.8 })); g.add(box(2.5, 0.14, 2.1, M.white, { r: 0.04 }), box(2.52, 0.05, 2.12, M.dark)) }
    const plate = (g, text, bg) => { const s = kit.sign(text, { w: 1.15, h: 0.4, bg }); s.position.set(0, CY - 0.36, R + 0.12); g.add(s); return s }
    const heater = () => new THREE.MeshStandardMaterial({ color: 0x7d8993, roughness: 0.4, emissive: 0xff4a12, emissiveIntensity: 0 })

    // ================= CVD =================
    const cvd = group([], { x: -4.9, z: -1.2 }), cH = 1.75
    const cBody = vacuumChamber(T, { r: R, h: cH, accent: M.blue }); cBody.position.y = CY
    cvd.add(cBody); legs(cvd)
    // 샤워헤드: 옆에서도 구멍이 보이도록 아래에 짧은 노즐을 심는다.
    const head = group([cyl(0.92, 0.92, 0.16, M.panel, { seg: 48 }), cyl(0.3, 0.45, 0.14, M.steel, { y: 0.16 })], { y: CY + 1.42 })
    const holes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 8), M.black, 91), m4 = new THREE.Matrix4()
    let n = 0
    for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) if (Math.abs(q + r) <= 5) holes.setMatrixAt(n++, m4.makeTranslation((q + r / 2) * 0.165, -0.025, r * 0.143))
    head.add(holes); cvd.add(head)
    cvd.add(pipe(T, [[-0.1, CY + 1.65, 0], [-0.1, CY + 2.2, 0], [-1.6, CY + 2.2, -0.5], [-1.6, 0.1, -0.5]], 0.055, orange), pipe(T, [[0.1, CY + 1.65, -0.05], [0.1, CY + 2.38, -0.05], [-1.78, CY + 2.38, -0.75], [-1.78, 0.1, -0.75]], 0.055, blue))
    const hot = heater(), ped = group([cyl(0.82, 0.78, 0.13, hot, { seg: 44, y: -0.13 }), cyl(0.14, 0.14, 0.9, M.steel, { y: -1.0 })], { y: CY + 0.45 })
    cvd.add(ped)
    const glassPipe = pipe(T, [[0.95, CY, 0.25], [0.95, 0.95, 0.25], [0.95, 0.6, 0.25]], 0.17, M.glass)
    cvd.add(glassPipe, cyl(0.21, 0.21, 0.06, M.dark, { x: 0.95, y: CY - 0.13, z: 0.25 }), cyl(0.33, 0.36, 0.5, M.teal, { x: 0.95, y: 0.14, z: 0.25 }), cyl(0.2, 0.2, 0.06, M.dark, { x: 0.95, y: 0.62, z: 0.25 }))
    const plasma = cyl(0.8, 0.8, 0.5, glow(0xb58cff, 0.24), { y: CY + 0.89, shadow: false, seg: 40 })
    cvd.add(plasma)
    const cvdSign = plate(cvd, 'CVD', '#1f5f94')
    const gasA = kit.particles({ max: 110, color: GAS_A, size: 0.075 }), gasB = kit.particles({ max: 110, color: GAS_B, size: 0.075 }), waste = kit.particles({ max: 130, color: 0x5d6871, size: 0.07 })
    cvd.add(gasA, gasB, waste)

    // ================= 앞쪽 이송부, 세정, 계측 =================
    const RZ = 1.05
    root.add(box(7.7, 0.78, 0.9, M.white, { x: -4.95, y: 0.1, z: RZ, r: 0.05 }), box(7.6, 0.1, 0.8, M.dark, { x: -4.95, z: RZ }), box(7.5, 0.04, 0.7, M.grey, { x: -4.95, y: 0.88, z: RZ }), box(7.3, 0.05, 0.08, M.chrome, { x: -4.95, y: 0.92, z: RZ }))
    const port = kit.loadPort(), fp = kit.foup()
    port.position.set(-7.9, 0, 2.3); fp.position.set(-7.9, 0.9, 2.3)
    root.add(port, fp)
    const robot = kit.robotArm({ railZ: RZ, y: 0.96, link: 1.2 })
    const w = makeWafer({ r: 0.58 })
    root.add(robot, w)
    const table = (x, text) => {
      const g = group([box(1.9, 0.78, 1.9, M.white, { y: 0.1, r: 0.05 }), box(1.8, 0.1, 1.8, M.dark), box(1.91, 0.07, 1.91, M.teal, { y: 0.68, shadow: false })], { x, z: -0.95 })
      const s = kit.sign(text, { w: 0.95, h: 0.34, bg: '#26706d' })
      s.position.set(0, 2.5, -0.8); g.add(s); root.add(g)
      return g
    }
    const wash = table(-7.95, '세정')
    const bowl = cyl(0.84, 0.76, 0.42, std(0xe9eff3, { side: THREE.DoubleSide }), { open: true, seg: 40, y: 0.88 })
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.035, 8, 48), M.steel); lip.rotation.x = Math.PI / 2; lip.position.y = 1.3
    wash.add(bowl, lip, cyl(0.16, 0.2, 0.36, M.dark, { y: 0.88 }), box(0.08, 1.7, 0.08, M.panel, { y: 0.88, z: -0.88 }))
    const arm = group([cyl(0.07, 0.07, 1.0, M.steel), box(0.09, 0.07, 0.98, M.steel, { y: 0.96, z: 0.42 }), cyl(0.05, 0.025, 0.24, M.dark, { y: 0.76, z: 0.87 })], { x: 0, y: 0.88, z: -0.86 })
    const jet = cyl(0.03, 0.045, 0.32, glow(0x4aa9dd, 0.85), { y: 1.29, shadow: false })
    const splash = kit.particles({ max: 90, color: 0x4aa9dd, size: 0.07 })
    wash.add(arm, jet); root.add(splash)

    const meas = table(-1.75, '두께 계측')
    meas.add(box(0.12, 1.75, 0.12, M.panel, { y: 0.88, z: -0.88 }))
    const stage = group([box(1.0, 0.1, 1.0, M.steel, { r: 0.02 }), cyl(0.5, 0.5, 0.08, M.dark, { y: 0.1 })], { y: 0.9 })
    meas.add(stage)
    const optic = s => {
      const g = group([cyl(0.13, 0.13, 0.5, M.dark), cyl(0.07, 0.1, 0.1, M.chrome, { y: -0.1 })], { x: s * 0.62, y: 1.78 })
      g.rotation.z = -s * 0.785
      meas.add(g, box(0.07, 0.07, 0.9, M.panel, { x: s * 0.78, y: 1.93, z: -0.45 }))
      const b = cyl(0.014, 0.014, 0.92, glow(0x1fae5c), { seg: 8, shadow: false })
      b.position.set(s * 0.325, 1.445, 0); b.rotation.z = -s * 0.785
      meas.add(b)
      return b
    }
    const beams = [optic(-1), optic(1)]
    meas.add(box(1.75, 0.07, 0.07, M.panel, { y: 1.93, z: -0.88 }))
    const PTS = [[0, 0], [-0.62, 0], [0, 0.62], [0.62, 0], [0, -0.62]]
    const drawMap = k => (c, W, H) => {
      c.fillStyle = '#101c26'; c.fillRect(0, 0, W, H)
      const r = H * 0.43, x0 = W * 0.33, y0 = H / 2
      c.fillStyle = k ? ILD : '#5b6d7b'; c.beginPath(); c.arc(x0, y0, r, 0, 7); c.fill()
      c.textAlign = 'center'; c.textBaseline = 'middle'
      PTS.forEach(([a, b], i) => {
        c.fillStyle = i < k ? '#0d6b3c' : 'rgba(255,255,255,.65)'; c.beginPath(); c.arc(x0 + a * r, y0 + b * r, H * 0.085, 0, 7); c.fill()
        if (i < k) { c.fillStyle = '#fff'; c.font = `700 ${H * 0.12}px ${FONT}`; c.fillText('✓', x0 + a * r, y0 + b * r) }
      })
      c.fillStyle = k === 5 ? '#49e29b' : '#c9d5de'; c.font = `700 ${H * 0.17}px ${FONT}`
      c.fillText(k === 5 ? '고름' : '여러 점', W * 0.8, H * 0.38); c.fillText(k === 5 ? '✓' : k ? `${k} / 5` : '대기', W * 0.8, H * 0.64)
    }
    const mapScreen = kit.screen(1.5, 0.84, drawMap(0), { px: 384 })
    mapScreen.position.set(0, 3.2, -0.82)
    meas.add(mapScreen, box(1.6, 0.94, 0.08, M.black, { y: 2.73, z: -0.88, r: 0.03 }))

    // ================= PVD =================
    const pvd = group([], { x: 1.8, z: -1.2 }), COP = 0xc9824f
    const pBody = vacuumChamber(T, { r: R, h: cH, accent: M.amber }); pBody.position.y = CY
    pvd.add(pBody); legs(pvd)
    const tgt = std(COP, { metalness: 0.6, roughness: 0.35 })
    pvd.add(cyl(0.9, 0.9, 0.2, tgt, { y: CY + 1.42, seg: 48 }), cyl(0.98, 0.98, 0.08, M.dark, { y: CY + 1.62, seg: 48 }))
    const magnet = group([cyl(0.1, 0.1, 0.5, M.steel), box(1.5, 0.08, 0.34, M.panel, { y: 0.06 })], { y: CY + 1.76 })
    for (let i = 0; i < 4; i++) magnet.add(box(0.28, 0.22, 0.3, i % 2 ? M.blue : std(0xc9403a), { x: -0.54 + i * 0.36, y: 0.14, r: 0.02 }))
    pvd.add(magnet)
    const pPed = group([cyl(0.78, 0.74, 0.14, M.dark, { seg: 44 }), cyl(0.14, 0.14, 0.5, M.steel, { y: -0.45 })], { y: CY + 0.42 })
    pvd.add(pPed, pipe(T, [[-0.6, CY, 0], [-0.6, 0.7, 0], [-0.6, 0.6, 0]], 0.15, M.steel), cyl(0.33, 0.36, 0.5, M.teal, { x: -0.6, y: 0.14 }))
    pvd.add(pipe(T, [[1.2, CY + 1.0, -0.3], [1.6, CY + 1.0, -0.3], [1.6, 0.1, -0.3]], 0.05, green))
    const ringGlow = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.12, 12, 44), glow(0xc07bff, 0.62)); ringGlow.rotation.x = Math.PI / 2; ringGlow.position.y = CY + 1.27
    const halo = cyl(0.84, 0.84, 0.22, glow(0xb58cff, 0.2), { y: CY + 1.18, shadow: false, seg: 40 })
    const pw = makeWafer({ r: 0.58 }); pw.position.y = CY + 0.56
    pvd.add(ringGlow, halo, pw)
    const ions = kit.particles({ max: 50, color: 0x7a3df0, size: 0.085 }), atoms = kit.particles({ max: 190, color: 0xb8621f, size: 0.075 })
    pvd.add(ions, atoms)
    plate(pvd, 'PVD', '#8a5510')

    // ================= ALD =================
    const ald = group([], { x: 5.8, z: -1.2 }), aH = 0.78
    const aBody = vacuumChamber(T, { r: R, h: aH, accent: M.teal }); aBody.position.y = CY
    ald.add(aBody); legs(ald)
    const front = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.03, 40, 1, false, -Math.PI / 2, Math.PI), M.glass); front.position.y = CY + aH + 0.06
    ald.add(front, cyl(0.8, 0.76, 0.16, M.dark, { y: CY + 0.08, seg: 44 }))
    const aw = makeWafer({ r: 0.58 }); aw.position.y = CY + 0.25
    ald.add(aw)
    const valves = [['A', orange, GAS_A, '#a8530c', 0.62], ['씻기', M.grey, 0xf2f7fa, '#4a5b68', 0], ['B', blue, GAS_B, '#1b5c9e', -0.62]].map(([t, mat, color, bg, z], i) => {
      const y = CY + 0.5, edge = Math.sqrt(R * R - z * z) - 0.1, vx = 1.6 + i * 0.55 // 뒤쪽 이름표가 가리지 않게 엇갈려 놓는다.
      ald.add(pipe(T, [[edge, y, z], [vx, y, z], [vx + 0.4, y, z], [vx + 0.4, 0.1, z]], 0.06, mat))
      const lamp = glow(color), v = group([box(0.4, 0.34, 0.36, M.white, { r: 0.03 }), cyl(0.14, 0.14, 0.12, M.dark, { y: 0.34 }), cyl(0.13, 0.13, 0.14, lamp, { y: 0.46, shadow: false })], { x: vx, y: y - 0.17, z })
      const s = kit.sign(t, { w: 0.42, h: 0.24, bg }); s.position.set(0, 0.17, 0.19); v.add(s); ald.add(v)
      return { lamp, color: new THREE.Color(color), z }
    })
    ald.add(pipe(T, [[-1.15, CY + 0.35, 0], [-1.62, CY + 0.35, 0], [-1.62, 0.6, 0]], 0.16, M.steel), cyl(0.33, 0.36, 0.5, M.teal, { x: -1.62, y: 0.05 }))
    const aScreen = kit.screen(2.5, 1.72, drawAld(0, -1, 0), { px: 640 }); aScreen.position.set(0, CY + 2.02, -0.92)
    ald.add(aScreen, box(2.62, 1.84, 0.1, M.black, { y: CY + 1.1, z: -1.0, r: 0.04 }), box(0.12, 0.5, 0.12, M.panel, { y: CY + 0.7, z: -1.02 }))
    const flow = kit.particles({ max: 120, color: 0xffffff, size: 0.085 })
    ald.add(flow)
    plate(ald, 'ALD', '#23716e')
    // 두 장비에도 웨이퍼 용기를 하나씩 둔다.
    for (const g of [pvd, ald]) { const a = kit.loadPort(), b = kit.foup(); a.position.set(0, 0, 3.0); b.position.set(0, 0.9, 3.0); a.scale.setScalar(0.85); b.scale.setScalar(0.85); b.position.y = 0.765; g.add(a, b) }
    root.add(cvd, pvd, ald)

    const LOW = CY + 0.45, UP = CY + 0.87
    const S = {
      foup: { x: -7.9, y: 1.32, z: 2.3, rail: -7.8 },
      wash: { x: -7.95, y: 1.24, z: -0.95, rail: -7.7 },
      cvd: { x: -4.9, y: LOW, z: -1.2, rail: -4.9 },
      meas: { x: -1.75, y: 1.08, z: -0.95, rail: -2.0 }
    }
    /** 로봇이 빈손으로 옆으로 비킨다. */
    const slide = (k, a, b) => { const A = S[a], B = S[b], o = {}; for (const i in A) o[i] = lerp(A[i], B[i], k); robot.park(o) }
    const rest = (s, at = s) => { const o = S[s]; w.position.set(o.x, o.y, o.z); robot.park(S[at]) }
    let mapKey = 0, aldKey = ''
    const R1 = () => Math.random() * 2 - 1

    const update = ({ beat, p, time, dt }) => {
      let y = LOW, heat = beat === 1 ? seg(p, 0.6, 0.95) : beat === 2 ? 1 : beat === 3 ? 1 - seg(p, 0.1, 0.6) : 0
      let film = beat > 2 ? 1 : 0, gas = 0, purge = 0, pts = 0, nozzle = 0, sx = 0, sz = 0, lit = false
      w.rotation.y = 0
      jet.visible = false
      let label = '대기'
      if (beat === 0) {
        if (p < 0.4) robot.transfer(p / 0.4, S.foup, S.wash, w)
        else {
          rest('wash')
          nozzle = pulse(p, 0.4, 0.92, 0.07)
          jet.visible = p > 0.5 && p < 0.84
          if (p > 0.46 && p < 0.96) w.rotation.y = time * 14
          if (jet.visible && dt) for (let i = 0; i < 2; i++) {
            const a = Math.random() * TWO, c = Math.cos(a), s = Math.sin(a)
            splash.spawn({ x: S.wash.x + c * 0.57, y: S.wash.y + 0.05, z: S.wash.z + s * 0.57, vx: c * 0.8 - s, vy: 0.15, vz: s * 0.8 + c, life: 0.22 })
          }
        }
      } else if (beat === 1) {
        if (p < 0.5) robot.transfer(p / 0.5, S.wash, S.cvd, w); else { rest('cvd'); slide(seg(p, 0.52, 0.72), 'cvd', 'wash') }
        label = p < 0.5 ? '넣기' : p < 0.8 ? '공기 빼기' : '진공 ✓'
      } else if (beat === 2) {
        rest('cvd', 'wash')
        y = lerp(LOW, UP, seg(p, 0.02, 0.12))
        gas = pulse(p, 0.12, 0.88, 0.03); film = seg(p, 0.18, 0.84)
        label = gas > 0.5 ? '증착 중' : 'CVD'
      } else if (beat === 3) {
        y = lerp(UP, LOW, seg(p, 0.26, 0.38)); purge = 1 - seg(p, 0.24, 0.34)
        if (p < 0.42) { rest('cvd'); slide(seg(p, 0.2, 0.41), 'wash', 'cvd') } else robot.transfer((p - 0.42) / 0.58, S.cvd, S.meas, w)
        label = p < 0.36 ? '배기' : '꺼내기'
      } else {
        rest('meas')
        const q = lin(p, 0.12, 0.88) * 5, i = Math.min(4, Math.floor(q)), f = q - i, a = PTS[Math.max(0, i - 1)], b = PTS[i], k = seg(f, 0, 0.35)
        const back = seg(p, 0.9, 0.98)
        sx = -lerp(lerp(a[0], b[0], k), 0, back) * 0.58; sz = -lerp(lerp(a[1], b[1], k), 0, back) * 0.58
        lit = p > 0.12 && p < 0.88 && f > 0.35
        pts = Math.min(5, i + (f > 0.8 ? 1 : 0))
        w.position.x += sx; w.position.z += sz
      }
      // CVD
      ped.position.y = y
      if (beat === 1 && p >= 0.5 || beat === 2 || beat === 3 && p < 0.42) w.position.y = y
      hot.emissiveIntensity = heat * 0.45
      plasma.visible = gas > 0.1; plasma.material.opacity = 0.26 * gas * (0.9 + 0.1 * Math.sin(time * 9))
      cvdSign.setText(beat === 0 || beat === 4 ? 'CVD' : label, beat === 2 ? '#6a35c9' : '#1f5f94')
      paint(w, film, ILD)
      if (dt) {
        if (gas > 0.3) for (let i = 0; i < 2; i++) for (const s of [gasA, gasB]) if (Math.random() < 0.6) {
          const a = Math.random() * TWO, r = Math.sqrt(Math.random()) * 0.78
          s.spawn({ x: Math.cos(a) * r, y: CY + 1.38, z: Math.sin(a) * r, vy: -0.75, life: 0.66 })
        }
        // 부산물: 웨이퍼 가장자리로 흘러 배기관으로 빠진다.
        if (gas > 0.3 && Math.random() < 0.8 || purge > 0.3) {
          const a = Math.random() * TWO, r = purge > 0.3 ? Math.random() * 0.8 : 0.6
          waste.spawn({ x: Math.cos(a) * r, y: y + 0.06 + Math.random() * 0.2, z: Math.sin(a) * r, life: 2.2, a })
        }
      }
      gasA.step(dt); gasB.step(dt)
      waste.step(dt, (q, d) => {
        const r = Math.hypot(q.x, q.z)
        if (q.y < CY + 0.12) { const k = Math.min(1, d * 9); q.x += (0.95 - q.x) * k; q.z += (0.25 - q.z) * k; q.vx = q.vz = 0; q.vy = Math.hypot(q.x - 0.95, q.z - 0.25) < 0.14 ? -1.1 : 0; if (q.y < 0.75) q.life = 0 }
        else if (r < 0.95) { q.vx = Math.cos(q.a) * 0.9; q.vz = Math.sin(q.a) * 0.9; q.vy = 0 } else { q.vx = q.vz = 0; q.vy = -1.2 }
      })
      // 세정, 계측
      arm.rotation.y = lerp(1.2, 0, nozzle)
      splash.step(dt)
      stage.position.x = sx; stage.position.z = sz
      for (const b of beams) b.visible = lit
      const mk = beat === 4 ? pts : 0
      if (mk !== mapKey) { mapKey = mk; mapScreen.redraw(drawMap(mk)) }

      // PVD
      const on = beat === 2 ? pulse(p, 0.06, 0.92, 0.03) : 0, filmP = beat === 2 ? seg(p, 0.1, 0.9) : beat > 2 ? 1 : 0
      ringGlow.visible = halo.visible = on > 0.1
      ringGlow.material.opacity = 0.62 * on * (0.88 + 0.12 * Math.sin(time * 11))
      magnet.rotation.y = beat === 2 ? time * 1.3 : 0
      paint(pw, filmP, '#c9824f')
      if (on > 0.4 && dt) {
        if (Math.random() < 0.4) { const a = Math.random() * TWO, r = 0.42 + Math.random() * 0.2; ions.spawn({ x: Math.cos(a) * r, y: CY + 1.0, z: Math.sin(a) * r, vy: 1.7, life: 0.24 }) }
        for (let i = 0; i < 2; i++) { const a = Math.random() * TWO, r = 0.35 + Math.random() * 0.35; atoms.spawn({ x: Math.cos(a) * r, y: CY + 1.38, z: Math.sin(a) * r, vx: R1() * 0.42, vy: -0.8 - Math.random() * 0.35, vz: R1() * 0.42, life: 1.4 }) }
      }
      ions.step(dt)
      atoms.step(dt, q => { if (q.y < CY + 0.62 && Math.hypot(q.x, q.z) < 0.78 || q.y < CY + 0.05 || Math.hypot(q.x, q.z) > 1.12) q.life = 0 })

      // ALD
      let done = beat > 2 ? CYCLES : 0, phase = -1, k = 0
      if (beat === 2 && p > 0.06 && p < 0.94) { const c = lin(p, 0.06, 0.94) * CYCLES; done = Math.floor(c); const f = (c - done) * 4; phase = Math.floor(f); k = f - phase } else if (beat === 2 && p >= 0.94) done = CYCLES
      const open = phase < 0 ? -1 : [0, 1, 2, 1][phase]
      valves.forEach((v, i) => v.lamp.color.copy(v.color).multiplyScalar(i === open ? 1 : 0.22))
      const q8 = Math.round(k * 6) / 6, key = `${done},${phase},${q8}`
      if (key !== aldKey) { aldKey = key; aScreen.redraw(drawAld(done, phase, q8)) }
      paint(aw, (done + (phase === 2 ? k : phase === 3 ? 1 : 0)) / CYCLES, ILD)
      if (open >= 0 && k < 0.8 && dt) for (let i = 0; i < 2; i++) flow.spawn({ x: 1.0, y: CY + 0.36 + Math.random() * 0.25, z: valves[open].z * 0.7, vx: -2.6, vz: (Math.random() * 1.5 - 0.75) - valves[open].z * 0.35, life: 0.85 })
      if (open >= 0) flow.material.color.set([GAS_A, 0x8d9ba6, GAS_B][open])
      flow.step(dt, q => { if (q.x < -0.55) q.vz = -q.z * 3; if (Math.hypot(q.x, q.z) > 1.14 && q.x < 0) q.life = 0 })
    }

    return {
      equipment: {
        'cvd-chamber': { object: cvd, beats: [1, 2, 3], view: { target: [-4.9, 2.15, -0.9], az: 6, el: 15, width: 6, height: 4.5 }, label: [-4.7, 4.3, -1.2] },
        'pvd-sputter': { object: pvd, beats: [2], view: { target: [1.8, 2.2, -0.9], az: -8, el: 13, width: 5, height: 4.1 }, label: [1.8, 4.25, -1.2] },
        'ald-chamber': { object: ald, beats: [2], view: { target: [6.2, 2.5, -0.9], az: -8, el: 17, width: 5.6, height: 4.4 }, label: [5.9, 4.75, -1.8] }
      },
      update
    }
  }
}
