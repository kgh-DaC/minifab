// 웨이퍼 제조: 단결정 성장로 → 와이어 쏘 → (래핑·식각) → 연마기 → (세정·검사)
import { AFTER } from '../section/handoff.js'

/** 표면이 거친 실리콘: 톱 자국처럼 높낮이가 번갈아 나온다. */
const rough = (h, d) => ({ base: h, spans: Array.from({ length: 25 }, (_, i) => [i * 4, i * 4 + 2, h - d * (0.55 + 0.45 * Math.sin(i * 2.3))]) })

export default {
  id: '01-wafer',
  view: { target: [0.1, 2.15, -0.3], az: 0, el: 21, width: 19.6, height: 6.9 },
  signX: 3.4,
  timeline: [{ step: 0, dur: 10 }, { step: 1, dur: 16 }, { step: 2, dur: 15 }, { step: 3, dur: 11 }, { step: 4, dur: 12 }, { step: 5, dur: 11 }],
  section: {
    steps: [
      // 3D에서 덩어리가 녹고, 액면에서 잉곳이 자라는 시각과 같다.
      { set: { poly: 0, melt: 46 }, morph: ['poly', 'melt'], during: [0.25, 0.8] },
      { set: { melt: 0, si: 66 }, morph: ['melt', 'si'], during: [0.18, 0.97] },
      { set: { si: rough(62, 7) }, during: [0.45, 0.88] },
      { set: { si: rough(54.5, 2.6) }, during: [0.12, 0.9] },
      { set: AFTER['01-wafer'], during: [0.18, 0.72], fx: { type: 'rain', during: [0.15, 0.72], label: '연마액' } },
      { set: {}, fx: { type: 'rain', during: [0.05, 0.42], label: '초순수' } }
    ]
  },

  build({ THREE, kit, group: root }) {
    const { M, box, cyl, group, glow, shell, seg, lin, lerp, pulse } = kit
    const PI = Math.PI
    const siMat = new THREE.MeshStandardMaterial({ color: 0xaab3bb, metalness: 0.7, roughness: 0.34 })

    // ================= 단결정 성장로 =================
    const puller = group([], { x: -6.3, z: -1.1 })
    puller.add(box(3.6, 0.35, 3.4, M.dark, { r: 0.05 }), box(3.7, 0.06, 3.5, M.blue, { y: 0.3, shadow: false }))
    const RC = 1.45
    puller.add(shell(RC, 2.1, { y: 0.36 }), shell(RC, 0.5, { y: 2.46, rTop: 0.6 }), shell(0.6, 1.95, { y: 2.96, from: 62, to: 298 }), cyl(0.68, 0.68, 0.12, M.steel, { y: 4.9 }))
    for (const [y, r] of [[0.36, RC], [2.42, RC], [2.94, 0.62]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 8, 48), M.steel)
      ring.rotation.x = PI / 2; ring.position.y = y
      puller.add(ring)
    }
    puller.add(cyl(RC - 0.04, RC - 0.04, 0.05, M.dark, { y: 0.36, seg: 40 }))
    // 제어반
    puller.add(box(0.7, 1.5, 0.5, M.white, { x: 1.95, y: 0, z: 1.1, r: 0.04 }), box(0.5, 0.36, 0.03, glow(0x2e87b8), { x: 1.95, y: 0.98, z: 1.36, shadow: false }))
    const heatMat = new THREE.MeshStandardMaterial({ color: 0x3a3f45, emissive: 0xff5a14, emissiveIntensity: 0 })
    for (let i = 0; i < 13; i++) {
      const a = (75 + i * 17.5) * PI / 180
      const b = box(0.17, 1.05, 0.06, heatMat, { x: Math.sin(a) * 1.18, y: 0.75, z: Math.cos(a) * 1.18, shadow: false })
      b.rotation.y = a
      puller.add(b)
    }
    const quartz = new THREE.MeshStandardMaterial({ color: 0xe9eef0, roughness: 0.3, side: THREE.DoubleSide })
    const cruc = group([], { y: 0.72 }), CR = 0.86
    const turn = group([cyl(CR, 0.6, 0.12, quartz, { seg: 40 })])
    for (let i = 0; i < 4; i++) turn.add(box(0.06, 0.05, 0.06, M.dark, { x: Math.cos(i * PI / 2) * 0.75, z: Math.sin(i * PI / 2) * 0.75, y: -0.02 }))
    cruc.add(cyl(0.13, 0.13, 0.36, M.steel, { y: -0.36 }), turn, shell(CR, 0.72, { mat: quartz, y: 0.1, from: 62, to: 298 }))
    const melt = cyl(CR - 0.03, CR - 0.03, 1, glow(0xff8a24), { seg: 44, shadow: false })
    const surf = cyl(CR - 0.035, CR - 0.035, 0.012, glow(0xffb445), { seg: 44, shadow: false })
    cruc.add(melt, surf)
    puller.add(cruc)
    const chunkMat = new THREE.MeshStandardMaterial({ color: 0x7d8893, metalness: 0.5, roughness: 0.45, flatShading: true })
    const chunks = Array.from({ length: 22 }, (_, i) => {
      const a = i * 2.4, r = Math.sqrt((i % 11) / 11) * 0.62
      const m = new THREE.Mesh(kit.geo('chunk', () => new THREE.IcosahedronGeometry(0.17, 0)), chunkMat)
      m.userData.at = [Math.cos(a) * r, 0.24 + Math.floor(i / 11) * 0.25, Math.sin(a) * r]
      m.rotation.set(i, i * 2, i * 3)
      cruc.add(m)
      return m
    })
    const dopant = Array.from({ length: 5 }, (_, i) => { const s = kit.sphere(0.055, glow(0x2f7fe0), { x: (i - 2) * 0.12, shadow: false }); puller.add(s); return s })
    // 시드와 잉곳: 원점이 시드 아래 끝
    const crystal = group(), NECK = 0.22, SH = 0.3, RI = 0.42
    const wire = cyl(0.014, 0.014, 1, M.dark, { seg: 6 })
    const neck = cyl(0.045, 0.045, 1, siMat, { seg: 14 }), shoulder = cyl(0.05, RI, SH, siMat, { seg: 40 }), body = cyl(RI, RI, 1, siMat, { seg: 44 })
    crystal.add(cyl(0.09, 0.09, 0.16, M.steel, { y: 0.16 }), box(0.07, 0.17, 0.07, siMat), neck, shoulder, body)
    puller.add(wire, crystal)

    // ================= 와이어 쏘 =================
    const saw = group([], { x: -1.55, z: -1 }), SW = 3.5
    const sc = kit.cover({ w: SW, h: 3.7, d: 3, deck: 0.5, left: 'none', right: 'glass', top: 'none', accent: M.teal })
    saw.add(sc)
    const LEN = 2.2, WEB = 2.0
    const rollers = [[1.0, 1.72, 0.28], [-1.0, 1.72, 0.28], [0, 0.86, 0.2]].map(([z, y, r]) => {
      const g = group([], { y, z })
      const c = cyl(r, r, LEN + 0.5, M.grey, { seg: 28 }), s = box(LEN + 0.5, 0.02, 0.07, M.dark, { y: r - 0.01, shadow: false }), s2 = box(LEN + 0.5, 0.02, 0.07, M.dark, { y: -r - 0.01, shadow: false })
      c.rotation.z = PI / 2; c.position.y = 0
      g.add(c, s, s2)
      saw.add(g)
      return g
    })
    for (const sx of [-1, 1]) saw.add(box(0.16, 1.7, 2.5, M.panel, { x: sx * (LEN / 2 + 0.33), y: 0.5, r: 0.03 }), box(0.16, 1.1, 0.5, M.panel, { x: sx * (LEN / 2 + 0.33), y: 2.1, r: 0.03 }))
    const N = 18, step = LEN / N, wireMat = new THREE.MeshBasicMaterial({ color: 0x3d4a55 })
    const span = (z0, y0, z1, y1) => {
      const len = Math.hypot(z1 - z0, y1 - y0), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.014, len), wireMat, N + 1), m = new THREE.Matrix4()
      for (let i = 0; i <= N; i++) im.setMatrixAt(i, m.makeTranslation((i - N / 2) * step, 0, 0))
      im.position.set(0, (y0 + y1) / 2, (z0 + z1) / 2)
      im.rotation.x = -Math.atan2(y1 - y0, z1 - z0)
      saw.add(im)
    }
    span(-1.0, WEB, 1.0, WEB); span(1.22, 1.55, 0.13, 0.7); span(-1.22, 1.55, -0.13, 0.7)
    const bead = new THREE.InstancedMesh(new THREE.BoxGeometry(0.024, 0.024, 0.15), glow(0xe9a23b), N + 1)
    bead.frustumCulled = false
    saw.add(bead)
    // 잉곳: 자른 깊이를 옆면 그림으로 보여 준다.
    const R = 0.38, cv = document.createElement('canvas')
    cv.width = 256; cv.height = 432
    const cx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.SRGBColorSpace
    const side = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.6, roughness: 0.38 })
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(R, R, LEN - 0.06, 48), [side, siMat, siMat])
    rod.castShadow = true
    let cutKey = -1
    const cuts = k => { // k: 지름에 대한 깊이 0~1
      const key = Math.round(k * 40)
      if (key === cutKey) return
      cutKey = key
      cx.fillStyle = '#b4bdc5'; cx.fillRect(0, 0, 256, 432)
      const half = Math.acos(1 - 2 * key / 40) / (2 * PI) * 256
      cx.fillStyle = '#2b353d'
      // u=0.5가 아래를 향하도록 막대를 돌려 두었다.
      for (let i = 1; i < N; i++) cx.fillRect(128 - half, i * 432 / N - 2, half * 2, 4)
      tex.needsUpdate = true
    }
    const ingot = group(), spin = group()
    rod.rotation.z = PI / 2
    spin.add(rod)
    const ends = [-1, 1].map(s => { const c = cyl(0.06, R, 0.34, siMat, { seg: 40 }); c.rotation.z = -s * PI / 2; c.position.y = 0; spin.add(c); return c })
    const slices = Array.from({ length: N }, () => { const d = cyl(R, R, step * 0.42, siMat, { seg: 40 }); d.rotation.z = PI / 2; d.position.y = 0; ingot.add(d); return d })
    const beam = box(LEN - 0.1, 0.12, 0.3, M.amber, { y: R - 0.02 }), hold = box(LEN + 0.1, 0.14, 0.5, M.dark, { y: R + 0.1 })
    ingot.add(spin, beam, hold)
    const post = box(0.3, 1, 0.3, M.steel)
    const wheel = group([cyl(0.24, 0.24, 0.16, M.dark, { seg: 28 }), cyl(0.05, 0.05, 0.6, M.steel, { y: 0.1, seg: 10 })])
    const spindles = [-1, 1].map(s => { const c = cyl(0.1, 0.16, 0.24, M.dark, { seg: 20 }); c.rotation.z = s * PI / 2; c.position.set(s * (LEN / 2 + 0.12), 2.82, 0); saw.add(c); return c })
    const wArm = box(0.12, 1, 0.12, M.steel)
    saw.add(wArm, box(LEN, 0.1, 0.14, M.panel, { y: 3.6, z: R + 0.31 }))
    saw.add(ingot, post, wheel, box(0.5, 0.24, 2.6, M.panel, { y: 3.55, z: -0.1 }))
    const chips = kit.particles({ max: 90, color: 0x707c86, size: 0.06 })
    saw.add(chips)

    // ================= 래핑과 식각(장비 목록에 없는 작은 설비) =================
    const lap = group([], { x: 1.75, z: -0.9 })
    lap.add(box(1.9, 0.85, 2.0, M.white, { r: 0.05 }), box(1.92, 0.06, 2.02, M.grey, { y: 0.62, shadow: false }), cyl(0.82, 0.82, 0.16, M.grey, { y: 0.85, seg: 44 }), box(0.18, 1.7, 0.18, M.panel, { y: 0.85, z: -0.88 }), box(0.3, 0.16, 1.1, M.panel, { y: 2.5, z: -0.45 }))
    const upper = group([cyl(0.8, 0.8, 0.14, M.steel, { seg: 44 }), box(1.2, 0.03, 0.12, M.dark, { y: 0.14, shadow: false }), cyl(0.09, 0.09, 1, M.steel, { y: 0.14 })])
    const lapW = [0, 1, 2].map(() => { const w = kit.wafer({ r: 0.33, px: 128 }); lap.add(w); return w })
    lap.add(upper)
    const etch = group([], { x: 1.75, z: 2.1 })
    etch.add(box(1.7, 0.75, 1.1, M.white, { r: 0.05 }), box(1.3, 0.72, 0.85, M.glass, { y: 0.76 }), box(1.24, 0.5, 0.8, new THREE.MeshStandardMaterial({ color: 0x9fd6b0, transparent: true, opacity: 0.45, depthWrite: false }), { y: 0.77 }),
      box(0.1, 2.0, 0.1, M.panel, { x: 0.78, y: 0.75, z: -0.4 }), box(0.9, 0.08, 0.1, M.panel, { x: 0.36, y: 2.68, z: -0.4 }))
    const dip = kit.cassette({ r: 0.3, count: 4, gap: 0.12 }), dipRod = box(0.05, 1, 0.05, M.steel, { z: -0.4 }), dipArm = box(0.5, 0.05, 0.05, M.steel, { z: -0.33 })
    etch.add(dip, dipRod, dipArm)
    const plate = (t, x, y, z, w = 1.25) => { const s = kit.sign(t, { w, h: 0.34, bg: '#33566b' }); s.position.set(x, y, z); root.add(s) }
    plate('래핑', 1.75, 2.95, -1.2, 0.95); plate('화학 식각', 1.75, 0.38, 2.67)

    // ================= 웨이퍼 연마기 =================
    const pol = group([], { x: 4.75, z: -0.9 })
    const pc = kit.cover({ w: 3.3, h: 3.2, d: 3, deck: 0.8, left: 'none', right: 'none', top: 'none', accent: M.blue })
    const platen = group([cyl(1.18, 1.18, 0.14, M.steel, { seg: 56 }), cyl(1.15, 1.15, 0.04, new THREE.MeshStandardMaterial({ color: 0x5d6b74, roughness: 0.95 }), { y: 0.14, seg: 56 })], { x: -0.15, y: 0.82, z: 0.15 })
    for (let i = 0; i < 6; i++) { const l = box(2.2, 0.008, 0.025, M.dark, { y: 0.18, shadow: false }); l.rotation.y = i * PI / 6; platen.add(l) }
    const HX = -0.55, HZ = 0.3, PADY = 1.005
    const head = group([], { x: HX, z: HZ }), face = group()
    const mirror = new THREE.MeshStandardMaterial({ color: 0xa9b3bc, metalness: 0.95, roughness: 0.7, envMapIntensity: 2.6 })
    const pw = new THREE.Mesh(kit.geo('polface', () => new THREE.CylinderGeometry(0.53, 0.53, 0.03, 56)), mirror)
    pw.position.y = 0.015
    face.add(pw, cyl(0.62, 0.62, 0.15, M.white, { y: 0.03, seg: 44 }), cyl(0.63, 0.63, 0.04, M.blue, { y: 0.08, seg: 44, shadow: false }), cyl(0.2, 0.24, 0.14, M.dark, { y: 0.18 }), box(0.3, 0.03, 0.1, M.amber, { x: 0.35, y: 0.18, shadow: false }))
    const shaft = cyl(0.09, 0.09, 1, M.steel)
    head.add(face)
    pol.add(pc, platen, head, shaft, box(0.4, 0.3, 1.9, M.white, { x: HX, y: 2.75, z: -0.4, r: 0.05 }))
    // 연마액 관
    const slurry = new THREE.MeshStandardMaterial({ color: 0xf6f3ea, roughness: 0.3 })
    pol.add(cyl(0.05, 0.05, 1.05, M.steel, { x: 1.2, y: 0.82, z: -0.9 }), box(0.07, 0.07, 1.15, M.steel, { x: 0.86, y: 1.82, z: -0.42 }))
    pol.children.at(-1).rotation.y = -0.65
    const drip = cyl(0.03, 0.03, 0.75, slurry, { x: 0.5, y: 1.03, z: 0.04, seg: 10, shadow: false }), pool = cyl(0.3, 0.3, 0.012, slurry, { x: 0.5, y: 1.0, z: 0.04, shadow: false })
    pol.add(drip, pool)

    // ================= 최종 세정과 검사(장비 목록에 없는 작은 설비) =================
    const fin = group([], { x: 7.9, z: -0.9 })
    fin.add(box(1.9, 0.85, 2.2, M.white, { r: 0.05 }), box(1.92, 0.06, 2.22, M.teal, { y: 0.62, shadow: false }), cyl(0.74, 0.68, 0.16, M.grey, { y: 0.85, z: 0.15, seg: 44, open: true }), cyl(0.12, 0.16, 0.23, M.dark, { y: 0.85, z: 0.15 }),
      box(0.12, 1.6, 0.12, M.panel, { x: -0.7, y: 0.85, z: -0.85 }), box(0.12, 1.6, 0.12, M.panel, { x: 0.7, y: 0.85, z: -0.85 }), box(1.52, 0.12, 0.12, M.panel, { y: 2.4, z: -0.85 }))
    fin.children[2].material = new THREE.MeshStandardMaterial({ color: 0xdfe7ec, side: THREE.DoubleSide })
    const nozzle = group([box(0.08, 0.08, 0.95, M.steel, { y: 1.9, z: -0.4 }), cyl(0.05, 0.03, 0.22, M.dark, { y: 1.72, z: 0.05 })]), water = cyl(0.03, 0.05, 0.58, glow(0x4aa9dd, 0.75), { y: 1.13, z: 0.05, shadow: false })
    const line = box(1.2, 0.012, 0.03, glow(0x18b36b), { y: 1.13, shadow: false }), sheet = box(1.0, 1.24, 0.012, glow(0x18b36b, 0.22), { y: 1.13, shadow: false })
    const fw = kit.wafer({ r: 0.5 }), blade = box(0.16, 0.03, 1.5, M.steel)
    fw.material[0].roughness = 0.08; fw.material[0].metalness = 0.9
    const port = kit.loadPort({ deck: 0.85 }), pod = kit.foup()
    port.position.set(0, 0, 2.2); port.scale.x = 1.15; pod.position.set(0, 0.85, 2.2); pod.scale.set(1.12, 1, 1.12)
    fin.add(nozzle, water, line, sheet, fw, blade, port, pod)
    plate('최종 세정·검사', 7.9, 2.75, -1.66, 1.7)
    const splash = kit.particles({ max: 60, color: 0x4aa9dd, size: 0.06 })
    fin.add(splash)

    root.add(puller, saw, lap, etch, pol, fin)

    const m4 = new THREE.Matrix4()
    const update = ({ beat, p, time, dt }) => {
      // ---- 성장로 ----
      const melted = beat ? 1 : seg(p, 0.25, 0.8), g = beat === 1 ? lin(p, 0.18, 0.97) : beat > 1 ? 1 : 0
      heatMat.emissiveIntensity = beat ? 1 : seg(p, 0, 0.3)
      const level = beat ? lerp(0.62, 0.36, g) : 0.05 + 0.57 * melted
      melt.scale.y = level; melt.position.y = 0.1 + level / 2; surf.position.y = 0.1 + level
      melt.visible = surf.visible = melted > 0.01
      chunks.forEach((c, i) => {
        const k = beat ? 1 : seg(p, 0.25 + (i % 7) * 0.03, 0.6 + (i % 7) * 0.03), [x, y, z] = c.userData.at
        c.visible = k < 0.98
        c.scale.setScalar(1 - k); c.position.set(x, y - k * 0.1, z)
      })
      dopant.forEach((d, i) => {
        const k = lin(p, 0.72 + i * 0.03, 0.86 + i * 0.03)
        d.visible = beat === 0 && k > 0 && k < 1
        d.position.y = lerp(2.3, 1.42, k * k); d.position.z = 0.1
      })
      turn.rotation.y = -time * 0.5
      const top = 0.72 + 0.1 + level, L = g * (NECK + SH + 1.75)
      const y0 = beat === 0 ? 3.9 : beat === 1 && p < 0.18 ? lerp(3.9, top, seg(p, 0, 0.15)) : top + L + (beat > 1 ? 0.12 : 0)
      crystal.position.y = y0
      crystal.rotation.y = time * 0.9
      neck.visible = g > 0
      neck.scale.y = Math.max(0.01, Math.min(L, NECK)); neck.position.y = -neck.scale.y / 2
      shoulder.visible = L > NECK; shoulder.position.y = -NECK - SH / 2
      // 어깨가 액면 아래로 나오지 않게, 나온 만큼만 넓힌다.
      const sk = Math.min(1, Math.max(0.02, (L - NECK) / SH))
      shoulder.scale.set(sk, sk, sk); shoulder.position.y = -NECK - SH * sk / 2
      const bl = L - NECK - SH
      body.visible = bl > 0.001; body.scale.y = Math.max(bl, 0.001); body.position.y = -NECK - SH - body.scale.y / 2
      wire.scale.y = 4.88 - y0 - 0.3; wire.position.y = y0 + 0.3 + wire.scale.y / 2

      // ---- 와이어 쏘 ----
      const b = beat === 2, trim = b ? seg(p, 0.04, 0.14) : beat > 2 ? 1 : 0, grind = b ? pulse(p, 0.13, 0.4, 0.03) : 0, down = b ? lin(p, 0.46, 0.8) : beat > 2 ? 1 : 0, open = b ? seg(p, 0.8, 0.82) : beat > 2 ? 1 : 0
      const iy = lerp(2.82, 2.82 - 0.42, b ? seg(p, 0.4, 0.46) : down) - down * (2 * R + 0.03) + (b ? seg(p, 0.83, 0.96) : beat > 2 ? 1 : 0) * 1.05
      const cut = Math.min(1, Math.max(0, (WEB - (lerp(2.82, 2.4, down > 0 ? 1 : 0) - down * (2 * R + 0.03) - R)) / (2 * R)))
      ingot.position.y = iy
      spin.visible = open < 0.02
      slices.forEach((s, i) => { s.visible = open >= 0.02; s.position.x = (i - (N - 1) / 2) * step })
      const fat = 1 + 0.07 * (b ? 1 - seg(p, 0.16, 0.37) : beat > 2 ? 0 : 1)
      rod.scale.set(fat, 1, fat)
      ends.forEach((e, i) => { const s = i ? 1 : -1; e.visible = trim < 0.95; e.position.x = s * (LEN / 2 + 0.14 + trim * 0.22) ; e.scale.setScalar(1 - trim * 0.9) })
      spin.rotation.x = grind > 0.02 ? time * 5 : 0
      hold.visible = beam.visible = post.visible = !grind && trim > 0.95
      hold.visible = post.visible = beat < 2 || !grind
      beam.visible = hold.visible
      post.scale.y = 3.55 - (iy + R + 0.24); post.position.y = iy + R + 0.24 + post.scale.y / 2
      cuts(cut)
      wheel.visible = b && p > 0.1 && p < 0.43
      wheel.position.set(lerp(-1.05, 1.05, lin(p, 0.15, 0.38)), iy, R + 0.31)
      wArm.visible = wheel.visible
      wArm.scale.y = 3.6 - wheel.position.y; wArm.position.set(wheel.position.x + 0.22, (3.6 + wheel.position.y) / 2, wheel.position.z)
      spindles.forEach(c => { c.visible = b && p > 0.13 && p < 0.41 })
      wheel.rotation.z = PI / 2; wheel.rotation.x = -time * 12
      const run = b && p > 0.42 && p < 0.82
      rollers.forEach(r => { r.rotation.x = run ? time * 9 : 0 })
      bead.visible = run
      for (let i = 0; i <= N; i++) bead.setMatrixAt(i, m4.makeTranslation((i - N / 2) * step, WEB, -0.95 + (time * 2.6 + i * 0.37) % 1.9))
      bead.instanceMatrix.needsUpdate = true
      sc.status(b ? 'run' : 'idle')
      if (dt && ((run && cut > 0 && cut < 1) || grind > 0.5)) for (let i = 0; i < 2; i++) chips.spawn(run
        ? { x: (Math.random() - 0.5) * LEN, y: WEB - 0.03, z: (Math.random() - 0.5) * 0.7, vy: -0.6, vx: 0, vz: 0.2, life: 0.9 }
        : { x: wheel.position.x, y: iy, z: R + 0.05, vx: (Math.random() - 0.5) * 0.6, vy: -0.4, vz: 0.5, life: 0.8 })
      chips.step(dt, (q, d) => { q.vy -= 2.5 * d })

      // ---- 래핑, 식각 ----
      const c = beat === 3, lapOn = c ? pulse(p, 0.03, 0.5, 0.08) : 0
      upper.position.y = lerp(1.62, 1.05, lapOn); upper.children[2].scale.y = 2.5 - upper.position.y - 0.14; upper.children[2].position.y = 0.14 + upper.children[2].scale.y / 2
      upper.rotation.y = lapOn > 0.9 ? -time * 3 : 0
      lapW.forEach((w, i) => {
        const a = i * 2.094 + (lapOn > 0.9 ? time * 1.2 : 0)
        w.visible = beat === 3 && p < 0.58
        w.position.set(Math.cos(a) * 0.43, 1.012, Math.sin(a) * 0.43)
        w.fill(p > 0.3 ? '#98a4ae' : '#7f8a94')
      })
      dip.visible = c && p >= 0.55 || beat === 4
      const wet = c ? pulse(p, 0.62, 0.92, 0.06) : 0
      dip.position.y = lerp(1.62, 0.83, wet)
      dipArm.position.y = dip.position.y + 0.78; dipRod.visible = dipArm.visible = true
      dipRod.scale.y = Math.max(0.05, 2.7 - dipArm.position.y); dipRod.position.y = dipArm.position.y + dipRod.scale.y / 2
      dip.wafers.forEach(w => w.fill(c && p < 0.75 ? '#8b97a1' : '#a3afb9'))

      // ---- 연마기 ----
      const d = beat === 4, rub = d ? pulse(p, 0.16, 0.74, 0.05) : 0, show = d ? 1 - seg(p, 0.05, 0.13) + seg(p, 0.79, 0.88) : beat > 4 ? 1 : 0
      head.visible = true
      pw.visible = beat >= 4
      mirror.roughness = d ? lerp(0.75, 0.04, lin(p, 0.18, 0.74)) : beat > 4 ? 0.04 : 0.75
      mirror.color.set(kit.mixColor('#87929c', '#dfe7ed', d ? lin(p, 0.18, 0.74) : beat > 4 ? 1 : 0))
      const hy = lerp(1.75, PADY, rub)
      head.position.y = hy
      face.rotation.set(-1.85 * show, rub > 0.5 ? time * 3 : 0, 0)
      const st = hy + 0.3
      shaft.position.set(HX, (st + 2.78) / 2, HZ - 0.08 * show); shaft.scale.y = 2.78 - st
      platen.rotation.y = rub > 0.5 ? time * 1.7 : 0
      drip.visible = pool.visible = d && p > 0.12 && p < 0.76
      pool.scale.x = pool.scale.z = 1 + Math.sin(time * 3) * 0.08
      pc.status(d ? 'run' : 'idle')

      // ---- 최종 세정, 검사 ----
      const e = beat === 5, rinse = e ? pulse(p, 0.05, 0.42, 0.04) : 0, scan = e && p > 0.45 && p < 0.7, out = e ? seg(p, 0.76, 0.94) : 0
      fw.visible = e
      fw.position.set(0, lerp(1.08, 1.24, e ? pulse(p, 0.7, 1.2, 0.05) : 0), 0.15 + out * 2.05)
      fw.rotation.y = rinse > 0.3 ? time * 10 : 0
      blade.visible = e && p > 0.7
      blade.position.set(0, fw.position.y - 0.02, fw.position.z - 0.65)
      water.visible = rinse > 0.4
      line.visible = sheet.visible = scan
      line.position.z = 0.15 + lerp(-0.5, 0.5, lin(p, 0.45, 0.7)); sheet.position.z = line.position.z
      if (dt && rinse > 0.4) { const a = Math.random() * 6.28; splash.spawn({ x: Math.cos(a) * 0.45, y: 1.12, z: 0.15 + Math.sin(a) * 0.45, vx: Math.cos(a) * 0.9, vy: 0.2, vz: Math.sin(a) * 0.9, life: 0.25 }) }
      splash.step(dt)
    }

    return {
      equipment: {
        'crystal-puller': { object: puller, beats: [0, 1], view: { target: [-6.3, 2.3, -1.1], az: 0, el: 14, width: 7, height: 5.7 }, label: [-6.3, 5.15, -1.1] },
        'wire-saw': { object: saw, beats: [2], view: { target: [-1.5, 1.95, -0.9], az: -24, el: 24, width: 6, height: 4.4 }, label: [-1.55, 4.0, -1] },
        'wafer-polisher': { object: pol, beats: [4], view: { target: [4.7, 1.75, -0.7], az: 10, el: 24, width: 6, height: 4 }, label: [4.75, 3.6, -0.9] }
      },
      update
    }
  }
}
