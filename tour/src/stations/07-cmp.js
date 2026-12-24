// CMP: 계측 → 뒤집어 헤드에 붙이기 → 연마 → 종말점 → 후세정과 건조 → 검사. 매단 집게가 웨이퍼 한 장을 나른다.
import { FIELD, FIELDS, wafer as makeWafer } from '../kit/wafer.js'
import { FONT } from '../kit/text.js'

const TWO = Math.PI * 2, WR = 0.7

/** rough 1 = 무늬를 따라 울퉁불퉁한 막, 0 = 평평한 막. dirt는 남은 연마 입자의 양 */
function paint(w, rough, dirt) {
  const key = rough.toFixed(2) + dirt.toFixed(2)
  w.draw(c => {
    c.fillStyle = '#a5d3de'; c.fillRect(-1, -1, 2, 2)
    for (const [x, y] of FIELDS) {
      const l = x - FIELD / 2 + 0.015, t = y - FIELD / 2 + 0.015, s = FIELD - 0.03
      c.globalAlpha = 0.25 + 0.75 * rough
      c.fillStyle = '#7db4c4'; c.fillRect(l, t, s, s)
      c.globalAlpha = rough
      for (let i = 0; i < 4; i++) { c.fillStyle = '#e9f8fc'; c.fillRect(l + 0.03 + i * 0.09, t + 0.03, 0.03, s * 0.86); c.fillStyle = '#3f7486'; c.fillRect(l + 0.06 + i * 0.09, t + 0.03, 0.025, s * 0.86) }
    }
    c.globalAlpha = 1
    c.fillStyle = '#5d666d'
    const n = Math.round(150 * dirt)
    for (let i = 0; i < n; i++) { const a = i * 2.39996, r = Math.sqrt((i * 0.6180339) % 1) * 0.94; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 0.018 + (i % 3) * 0.009, 0, 7); c.fill() }
  }, key)
}

export default {
  id: '07-cmp',
  view: { target: [-0.1, 2.0, -0.2], az: 0, el: 27, width: 19.6, height: 7 },
  timeline: [{ step: 0, dur: 8 }, { step: 1, dur: 14 }, { step: 2, dur: 18 }, { step: 3, dur: 10 }, { step: 4, dur: 20 }, { step: 5, dur: 9 }],

  section: {
    steps: [
      { set: {}, fx: { type: 'rain', during: [0.15, 0.85], spans: [[10, 16], [28, 34], [47, 53], [66, 72], [84, 90]], color: '#1f8f55', label: '측정용 빛' } },
      { set: {}, note: '보기 쉽게 앞면을 위로 그림' },
      // 봉우리만 낮아져 골짜기 높이까지 온다. 조금 더 갈아 멈추는 일은 다음 단계다.
      { set: { ild: { top: 62 } }, note: '보기 쉽게 앞면을 위로 그림', during: [0.16, 0.92], fx: { type: 'rain', during: [0.1, 0.94], color: '#7d8b95', label: '슬러리' } },
      { set: { ild: { top: 61 } }, during: [0.05, 0.55], note: '보기 쉽게 앞면을 위로 그림' },
      { set: {}, fx: { type: 'rain', during: [0.34, 0.6], label: '세정액' } },
      { set: {}, fx: { type: 'rain', during: [0.15, 0.85], spans: [[10, 16], [28, 34], [47, 53], [66, 72], [84, 90]], color: '#1f8f55', label: '측정용 빛' } }
    ]
  },

  build({ THREE, kit, group: root }) {
    const { M, box, cyl, group, glow, seg, lin, lerp, pulse } = kit
    const std = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o })

    // ================= 연마기 =================
    const pol = group([], { x: -4.7, z: -0.3 }), DECK = 0.85, PX = -1.35, PZ = 0.15, PR = 1.95, PY = 1.16
    const pc = kit.cover({ w: 7.8, h: 3.7, d: 5.1, deck: DECK, front: 'none', left: 'none', right: 'none', top: 'none', accent: M.blue })
    // 앞과 옆의 기둥과 들보는 패드와 헤드를 가리므로 뺀다.
    pc.remove(...pc.children.filter(o => o.position.y > DECK + 0.1 && o.position.z > -2.2))
    pol.add(pc)
    // 플래튼과 홈이 파인 패드
    const cv = document.createElement('canvas'); cv.width = cv.height = 512
    const x = cv.getContext('2d')
    x.fillStyle = '#6f7f8b'; x.fillRect(0, 0, 512, 512)
    x.strokeStyle = '#4d5b66'; x.lineWidth = 2.5
    for (let r = 14; r < 256; r += 11) { x.beginPath(); x.arc(256, 256, r, 0, 7); x.stroke() }
    x.lineWidth = 4
    for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(256, 256); x.lineTo(256 + Math.cos(i * TWO / 8) * 256, 256 + Math.sin(i * TWO / 8) * 256); x.stroke() }
    x.fillStyle = '#d6f1ff'; x.fillRect(256 + 128, 243, 46, 26) // 빛으로 막을 보는 창
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
    const platen = group([cyl(PR + 0.05, PR + 0.05, 0.2, M.steel, { y: -0.27, seg: 64 }), cyl(PR, PR, 0.07, M.dark, { y: -0.07, seg: 64 })], { x: PX, y: PY, z: PZ })
    const pad = new THREE.Mesh(new THREE.CircleGeometry(PR, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }))
    pad.rotation.x = -Math.PI / 2; pad.position.y = 0.002; pad.receiveShadow = true
    // 슬러리가 퍼진 자국: 패드와 함께 돈다.
    const wetMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x8b9490, transparent: true, opacity: 0, roughness: 0.15, depthWrite: false })
    const wetShape = new THREE.Shape()
    for (let i = 0; i <= 80; i++) { const a = i / 80 * TWO, r = 1.42 + 0.22 * Math.sin(a * 3) + 0.13 * Math.sin(a * 7 + 1); wetShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) }
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.3, 0, TWO, true); wetShape.holes.push(hole)
    const wet = new THREE.Mesh(new THREE.ShapeGeometry(wetShape), wetMat); wet.rotation.x = -Math.PI / 2; wet.position.y = 0.008
    platen.add(pad, wet); pol.add(platen, cyl(PR + 0.2, PR + 0.2, 0.06, M.panel, { x: PX, y: DECK + 0.02, z: PZ, seg: 64 }))

    // 연마 헤드: 뒤쪽 기둥에서 뻗은 팔에 매달린다.
    const HX = 1.45, HZ = -1.95, ARM = 2.75
    const armG = group([], { x: HX, z: HZ })
    pol.add(cyl(0.3, 0.36, 2.05, M.white, { x: HX, y: DECK, z: HZ }), cyl(0.34, 0.34, 0.1, M.blue, { x: HX, y: 2.85, z: HZ }))
    armG.add(box(ARM + 0.5, 0.3, 0.5, M.white, { x: ARM / 2, y: 2.96, r: 0.08 }), box(ARM - 0.3, 0.03, 0.12, M.blue, { x: ARM / 2, y: 3.26, shadow: false }))
    const headG = group([], { x: ARM })
    const rod = cyl(0.1, 0.1, 1.5, M.steel, { y: 0.4 })
    const spinner = group([cyl(WR + 0.1, WR + 0.1, 0.24, M.white, { y: 0.06, seg: 44 }), cyl(0.4, WR, 0.12, M.panel, { y: 0.3, seg: 44 }), cyl(WR + 0.11, WR + 0.11, 0.07, M.dark, { seg: 44 }), box(0.14, 0.02, 0.5, M.blue, { x: 0.52, y: 0.3 }), cyl(0.2, 0.2, 0.12, M.steel, { y: 0.4 })])
    headG.add(rod, spinner); armG.add(headG); pol.add(armG)
    const headAt = (ang, y) => { armG.rotation.y = -ang; headG.position.y = y }
    const angTo = (tx, tz) => Math.atan2(tz - HZ, tx - HX)
    const A_POL = angTo(PX + 1.02, PZ + 0.1), LOAD = [HX + ARM * Math.cos(1.25), HZ + ARM * Math.sin(1.25)], A_LOAD = 1.25

    // 슬러리 노즐
    const nz = group([cyl(0.09, 0.11, 1.0, M.steel), box(0.1, 0.08, 1.75, M.steel, { y: 1.0, z: 0.8 }), cyl(0.055, 0.03, 0.2, M.dark, { y: 0.82, z: 1.62 })], { x: PX - 0.1, y: DECK, z: -2.25 })
    const stream = cyl(0.035, 0.06, 0.46, glow(0xffffff), { x: PX - 0.1, y: PY + 0.02, z: -0.63, shadow: false })
    const slurry = kit.particles({ max: 160, color: 0xf4f7f5, size: 0.085 })
    pol.add(nz, stream, slurry)
    // 컨디셔너
    const cond = group([cyl(0.15, 0.19, 0.85, M.white), box(1.95, 0.12, 0.2, M.white, { x: 0.95, y: 0.8, r: 0.03 })], { x: PX - 2.12, y: DECK, z: -1.75 })
    const disc = group([cyl(0.06, 0.06, 0.4, M.steel, { y: 0.1 }), cyl(0.3, 0.3, 0.08, M.amber, { y: 0.03 }), cyl(0.3, 0.3, 0.03, M.chrome)], { x: 1.85, y: PY - DECK + 0.005 })
    for (let i = 0; i < 6; i++) disc.add(box(0.05, 0.02, 0.05, M.dark, { x: Math.cos(i * 1.047) * 0.2, y: 0.11, z: Math.sin(i * 1.047) * 0.2, shadow: false }))
    cond.add(disc); pol.add(cond)
    // 뒤집은 웨이퍼를 받는 컵
    const cupG = group([cyl(0.62, 0.7, 0.2, M.panel, { seg: 40 }), cyl(0.5, 0.5, 0.05, M.dark, { y: 0.2 })], { x: LOAD[0], y: DECK, z: LOAD[1] })
    pol.add(cupG)
    // 종말점 화면
    const drawEnd = (k, ok) => (c, W, H) => {
      c.fillStyle = '#101c26'; c.fillRect(0, 0, W, H)
      c.fillStyle = '#c9d5de'; c.font = `700 ${H * 0.13}px ${FONT}`; c.textBaseline = 'middle'; c.textAlign = 'left'
      c.fillText('막에서 온 빛 신호', W * 0.06, H * 0.13)
      c.strokeStyle = '#3d5363'; c.lineWidth = 3; c.beginPath(); c.moveTo(W * 0.07, H * 0.24); c.lineTo(W * 0.07, H * 0.72); c.lineTo(W * 0.94, H * 0.72); c.stroke()
      c.strokeStyle = '#ffd43b'; c.lineWidth = 6; c.beginPath()
      const f = t => 0.47 + 0.13 * Math.sin(t * 17) * (t < 0.8 ? 1 : Math.max(0, 1 - (t - 0.8) / 0.05))
      for (let i = 0; i <= 90 * k; i++) { const t = i / 90; c[i ? 'lineTo' : 'moveTo'](W * (0.08 + 0.85 * t), H * f(t)) }
      c.stroke()
      if (ok) { c.strokeStyle = '#49e29b'; c.setLineDash([10, 8]); c.lineWidth = 4; c.beginPath(); c.moveTo(W * 0.79, H * 0.24); c.lineTo(W * 0.79, H * 0.72); c.stroke(); c.setLineDash([]) }
      c.textAlign = 'center'; c.fillStyle = ok ? '#49e29b' : k ? '#ffd43b' : '#8fa2b0'
      c.fillText(ok ? '종말점 ✓ 멈춤' : k ? '연마 중' : '대기', W / 2, H * 0.87)
    }
    const endScreen = kit.screen(1.7, 1.15, drawEnd(0, false), { px: 512 }); endScreen.position.set(2.75, 2.95, -1.9)
    pol.add(endScreen, box(1.8, 1.25, 0.09, M.black, { x: 2.75, y: 2.325, z: -1.96, r: 0.03 }), box(0.12, 1.5, 0.12, M.panel, { x: 2.85, y: DECK, z: -2.02 }))
    root.add(pol)

    // ================= 계측대 =================
    const met = group([box(1.7, 0.75, 1.9, M.white, { y: 0.1, r: 0.05 }), box(1.6, 0.1, 1.8, M.dark), box(1.71, 0.07, 1.91, M.teal, { y: 0.66, shadow: false }), box(0.14, 2.0, 0.14, M.panel, { y: 0.85, z: -0.85 })], { x: 0.75, z: 0.15 })
    const mStage = group([box(1.0, 0.08, 1.0, M.steel, { r: 0.02 }), cyl(0.5, 0.5, 0.07, M.dark, { y: 0.08 })], { y: 0.86 })
    const optic = group([cyl(0.15, 0.15, 0.42, M.dark), cyl(0.06, 0.1, 0.14, M.chrome, { y: -0.14 }), box(0.1, 0.1, 0.9, M.panel, { y: 0.26, z: -0.45 })], { y: 1.75 })
    const ray = cyl(0.016, 0.016, 0.58, glow(0x1fae5c), { y: 1.03, seg: 8, shadow: false })
    const mSign = kit.sign('두께 계측', { w: 1.2, h: 0.38, bg: '#26706d' }); mSign.position.set(0, 3.42, -0.85)
    // 높낮이 그래프
    const drawTop = (k, flat) => (c, W, H) => {
      c.fillStyle = '#101c26'; c.fillRect(0, 0, W, H)
      c.strokeStyle = '#49b6d6'; c.lineWidth = 7; c.lineJoin = 'round'; c.beginPath()
      for (let i = 0; i <= 100 * k; i++) { const u = (i % 34) / 34, h = flat ? 0.4 : u > 0.25 && u < 0.62 ? 0.6 : 0.28; c[i ? 'lineTo' : 'moveTo'](W * (0.05 + 0.009 * i), H * h) }
      c.stroke()
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${H * 0.2}px ${FONT}`; c.fillStyle = k < 1 ? '#c9d5de' : flat ? '#49e29b' : '#ffd43b'
      c.fillText(!k ? '대기' : k < 1 ? '재는 중' : flat ? '평평함 ✓' : '울퉁불퉁 △', W / 2, H * 0.84)
    }
    const topScreen = kit.screen(1.3, 0.72, drawTop(1, false), { px: 384 }); topScreen.position.set(0, 2.82, -0.75)
    met.add(mStage, optic, ray, mSign, topScreen, box(1.4, 0.82, 0.07, M.black, { y: 2.41, z: -0.81, r: 0.03 }))
    root.add(met)

    // ================= 후세정기 =================
    const cln = group([], { x: 5.45, z: 0.15 }), CD = 0.85
    const cc = kit.cover({ w: 6.2, h: 2.5, d: 2.7, deck: CD, front: 'glass', left: 'glass', right: 'glass', top: 'none', accent: M.teal })
    cln.add(cc, box(0.07, 1.35, 2.5, M.panel, { x: 0.2, y: CD }))
    const BX = -1.5, DX = 1.7, WY = 1.62
    for (const [t, px] of [['브러시 세정', BX], ['회전 건조', DX]]) { const s = kit.sign(t, { w: 1.35, h: 0.38, bg: '#26706d' }); s.position.set(px, 2.82, -1.25); cln.add(s, box(0.06, 0.4, 0.06, M.panel, { x: px, y: 2.45, z: -1.29 })) }
    // 돌기가 난 스펀지 원통 두 개
    const sponge = std(0xffffff, { roughness: 0.95 }), nubGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.05, 8), mat4 = new THREE.Matrix4(), rq = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), ax = new THREE.Vector3(1, 0, 0)
    const roller = () => {
      const c = cyl(0.17, 0.17, 1.75, sponge); c.rotation.z = Math.PI / 2; c.position.set(0, 0, 0)
      const s = cyl(0.05, 0.05, 2.1, M.steel); s.rotation.z = Math.PI / 2; s.position.set(0, 0, 0)
      const nubs = new THREE.InstancedMesh(nubGeo, std(0xdfe9ee, { roughness: 0.9 }), 11 * 8)
      for (let i = 0; i < 11; i++) for (let j = 0; j < 8; j++) {
        const a = (j + (i % 2) / 2) * TWO / 8
        nubs.setMatrixAt(i * 8 + j, mat4.compose(new THREE.Vector3(-0.8 + i * 0.16, Math.cos(a) * 0.19, Math.sin(a) * 0.19), rq.setFromAxisAngle(ax, a), one))
      }
      const g = group([c, s, nubs]); cln.add(g)
      return g
    }
    const rTop = roller(), rBot = roller()
    rBot.position.set(BX, WY - 0.225, 0)
    for (const s of [-1, 1]) cln.add(box(0.08, WY - CD - 0.1, 0.16, M.steel, { x: BX + s * 1.05, y: CD }))
    // 가장자리를 받치며 웨이퍼를 돌리는 작은 롤러
    for (const a of [0.62, Math.PI - 0.62, Math.PI + 0.62, -0.62]) { const h = group([cyl(0.045, 0.045, WY - CD + 0.02, M.steel, { seg: 12 }), cyl(0.09, 0.09, 0.1, M.dark, { y: WY - CD - 0.04, seg: 14 })], { x: BX + Math.cos(a) * (WR + 0.07), y: CD, z: Math.sin(a) * (WR + 0.07) }); cln.add(h) }
    const pipes = [-0.55, 0.55].map(z => { const g = group([box(1.7, 0.07, 0.07, M.steel)], { x: BX, y: 2.12, z: z * 1.7 }); for (let i = 0; i < 5; i++) g.add(cyl(0.03, 0.02, 0.09, M.dark, { x: -0.7 + i * 0.35, y: -0.08, seg: 8 })); cln.add(g); return z * 1.7 })
    const water = kit.particles({ max: 170, color: 0x3f9fd4, size: 0.06 }), grit = kit.particles({ max: 90, color: 0x50595f, size: 0.075 }), drops = kit.particles({ max: 110, color: 0x3f9fd4, size: 0.075 })
    cln.add(water, grit, drops)
    // 회전 건조대
    const dryer = group([cyl(0.5, 0.56, 0.12, M.dark, { seg: 36 }), cyl(0.12, 0.16, WY - CD - 0.12, M.steel, { y: -(WY - CD) + 0.1 })], { x: DX, y: WY - 0.17 })
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.5; dryer.add(box(0.07, 0.2, 0.07, M.blue, { x: Math.cos(a) * (WR + 0.02), y: 0.08, z: Math.sin(a) * (WR + 0.02) })) ; const b = box(WR + 0.02, 0.05, 0.07, M.blue, { y: 0.08 }); b.position.x = Math.cos(a) * WR / 2; b.position.z = Math.sin(a) * WR / 2; b.rotation.y = -a; dryer.add(b) }
    const bowl = cyl(1.12, 1.0, 0.55, std(0xe9eff3, { side: THREE.DoubleSide, roughness: 0.4 }), { open: true, seg: 44, x: DX, y: CD })
    cln.add(dryer, bowl); root.add(cln)

    // ================= 매단 집게 =================
    const GZ = -1.0, GY = 3.95
    for (const px of [-0.5, 8.75]) root.add(box(0.16, GY, 0.16, M.panel, { x: px, z: GZ - 0.35 }))
    root.add(box(11.85, 0.18, 0.2, M.panel, { x: 2.925, y: GY, z: GZ - 0.35 }), box(11.6, 0.05, 0.08, M.chrome, { x: 2.925, y: GY - 0.05, z: GZ - 0.35 }))
    const car = group([box(0.5, 0.26, 1.6, M.white, { y: GY - 0.3, z: -0.55, r: 0.04 }), box(0.51, 0.05, 1.61, M.blue, { y: GY - 0.24, z: -0.55, shadow: false })])
    const mast = cyl(0.055, 0.055, 1, M.steel), YOKE = 0.86
    const yoke = group([box(WR * 2 + 0.3, 0.1, 0.12, M.white, { r: 0.02 }), cyl(0.1, 0.1, 0.12, M.blue, { y: 0.08 })])
    for (const s of [-1, 1]) yoke.add(box(0.07, YOKE + 0.06, 0.1, M.white, { x: s * (WR + 0.11), y: -YOKE - 0.04 }), box(0.14, 0.08, 0.16, M.dark, { x: s * (WR + 0.05), y: -YOKE - 0.04 }))
    car.add(mast, yoke); root.add(car)
    /** 집게 끝(웨이퍼 자리)을 x, y, z로 보낸다. */
    const grip = (gx, gy, gz) => {
      car.position.set(gx, 0, gz)
      yoke.position.y = gy + YOKE
      const len = GY - 0.3 - yoke.position.y - 0.1
      mast.scale.y = Math.max(0.05, len); mast.position.y = yoke.position.y + 0.1 + mast.scale.y / 2
    }

    const w = makeWafer({ r: WR }), wg = group([w, cyl(WR * 0.995, WR * 0.995, 0.004, M.steel, { y: -0.005, seg: 56 })])
    root.add(wg)

    const P = {
      met: [0.75, 1.02, 0.15], cup: [pol.position.x + LOAD[0], DECK + 0.26, pol.position.z + LOAD[1]],
      brush: [cln.position.x + BX, WY, cln.position.z], dry: [cln.position.x + DX, WY - 0.03, cln.position.z]
    }
    const HIGH = 2.72, PARK = [2.6, HIGH, -0.5] // 계측 화면을 가리지 않는 대기 자리
    /** q 0~1: from에서 집어 올려 옮기고 내려놓은 뒤 위로 비킨다. flip이면 가는 길에 뒤집는다. */
    const carry = (q, from, to, flip) => {
      const a = P[from], b = P[to], up = seg(q, 0.22, 0.4), go = seg(q, 0.36, 0.64), down = seg(q, 0.62, 0.8)
      const gx = lerp(a[0], b[0], go), gz = lerp(a[2], b[2], go)
      const gy = q < 0.22 ? lerp(HIGH, a[1], seg(q, 0, 0.18)) : q < 0.82 ? lerp(lerp(a[1], HIGH, up), b[1], down) : lerp(b[1], HIGH, seg(q, 0.84, 1))
      grip(gx, gy, gz)
      const held = q > 0.2 && q < 0.82
      if (held) wg.position.set(gx, gy, gz); else { const o = q <= 0.2 ? a : b; wg.position.set(...o) }
      return flip ? seg(q, 0.4, 0.62) : 0
    }
    const wait = s => grip(P[s][0], HIGH, P[s][2])
    /** k 0~1: 대기 자리에서 s 위로 */
    const near = (k, s) => grip(lerp(PARK[0], P[s][0], k), HIGH, lerp(PARK[2], P[s][2], k))
    const PRESS = PY + 0.03
    let endKey = '', topKey = ''

    const update = ({ beat, p, time, dt }) => {
      let turn = 0, rough = beat < 2 ? 1 : 0, dirt = 0, ang = A_POL, hy = 1.75, spin = false, plat = false, flow = 0, sweep = false
      let end = beat > 3 ? [1, true] : [0, false], top = [beat < 5 ? 1 : 0, beat === 5], sx = 0, lit = false, brush = 0, dry = 0
      wg.rotation.set(0, 0, 0)
      const onHead = () => { // 헤드에 붙은 웨이퍼: 회로 면이 아래
        wg.position.set(pol.position.x + HX + Math.cos(ang) * ARM, hy - 0.012, pol.position.z + HZ + Math.sin(ang) * ARM)
        turn = 1
      }
      if (beat === 0 || beat === 5) {
        wg.position.set(...P.met)
        sx = (lin(p, 0.15, 0.8) * 2 - 1) * -0.5 * seg(p, 0.05, 0.15) * (1 - seg(p, 0.82, 0.92))
        wg.position.x += sx
        lit = p > 0.15 && p < 0.8
        top = [lin(p, 0.15, 0.8), beat === 5]
        near(beat ? 1 - seg(p, 0, 0.13) : seg(p, 0.84, 1), 'met')
      } else if (beat === 1) {
        // 집게가 뒤집어 컵에 놓고 비키면, 헤드가 와서 잡아 패드로 옮긴다.
        if (p < 0.56) { turn = carry(p / 0.56, 'met', 'cup', true); wg.position.y += p > 0.4 ? 0.03 : 0 } else near(1 - seg(p, 0.56, 0.68), 'cup')
        const hold = P.cup[1] + 0.05
        ang = lerp(A_POL, A_LOAD, seg(p, 0.6, 0.7) - seg(p, 0.8, 0.91))
        hy = lerp(1.75, hold, pulse(p, 0.69, 0.82, 0.05))
        if (p > 0.755) onHead(); else if (p >= 0.56) { wg.position.set(...P.cup); wg.position.y += 0.03; turn = 1 }
        if (p > 0.9) { hy = lerp(1.75, PRESS, seg(p, 0.91, 0.99)); onHead() }
        plat = p > 0.88
      } else if (beat === 2 || beat === 3) {
        const stop = beat === 3 ? seg(p, 0.56, 0.66) : 0
        ang = A_POL + Math.sin(time * 1.1) * 0.07 * (1 - stop) * (beat === 2 ? seg(p, 0, 0.08) : 1)
        hy = lerp(PRESS, 1.75, beat === 3 ? seg(p, 0.7, 0.84) : 0)
        onHead()
        spin = plat = stop < 0.6; sweep = stop < 0.6
        flow = beat === 2 ? seg(p, 0.04, 0.1) : 1 - seg(p, 0.5, 0.58)
        rough = beat === 2 ? 1 - seg(p, 0.16, 0.92) : 0
        dirt = 1
        end = beat === 2 ? [0.02 + 0.6 * lin(p, 0.1, 1), false] : [0.62 + 0.38 * lin(p, 0, 0.7), p > 0.5]
        near(0, 'met')
      } else if (beat === 4) {
        dirt = 1
        ang = lerp(A_POL, A_LOAD, seg(p, 0, 0.06) - seg(p, 0.12, 0.19))
        hy = lerp(1.75, P.cup[1] + 0.05, pulse(p, 0.05, 0.13, 0.03))
        if (p < 0.09) { onHead(); near(0, 'met') } else if (p < 0.17) { wg.position.set(...P.cup); wg.position.y += 0.03; turn = 1; near(seg(p, 0.1, 0.17), 'cup') }
        else if (p < 0.33) turn = 1 - carry(lin(p, 0.17, 0.33), 'cup', 'brush', true)
        else if (p < 0.6) { wg.position.set(...P.brush); wait('brush'); brush = pulse(p, 0.33, 0.6, 0.035); wg.rotation.y = seg(p, 0.35, 0.58) * 12 }
        else if (p < 0.72) carry(lin(p, 0.6, 0.72), 'brush', 'dry')
        else if (p < 0.86) { wg.position.set(...P.dry); wait('dry'); dry = pulse(p, 0.72, 0.86, 0.02); wg.rotation.y = seg(p, 0.72, 0.86) * 70 }
        else carry(lin(p, 0.86, 1), 'dry', 'met')
        dirt = 1 - seg(p, 0.37, 0.56)
      }
      wg.rotation.x = turn * Math.PI
      if (turn > 0.99) wg.position.y += 0.02
      paint(w, rough, dirt)

      // 연마기
      headAt(ang, hy)
      const a = time * 2.4
      if (plat) platen.rotation.y = a
      spinner.rotation.y = spin ? time * 3.1 : 0
      pc.status(beat === 2 || beat === 3 && p < 0.6 ? 'run' : 'idle')
      cond.rotation.y = -(sweep ? 0.62 + Math.sin(time * 0.9) * 0.3 : -0.35)
      disc.rotation.y = sweep ? time * 5 : 0
      disc.position.y = PY - DECK + (sweep ? 0.005 : 0.16)
      stream.visible = flow > 0.3
      wetMat.opacity = 0.7 * (beat === 2 ? seg(p, 0.06, 0.2) : beat === 3 ? 1 - 0.6 * seg(p, 0.6, 1) : 0)
      wet.visible = wetMat.opacity > 0.01
      if (flow > 0.3 && dt) for (let i = 0; i < 2; i++) {
        // 원심력으로 가장자리로 밀려나 떨어진다.
        const q = Math.random() * TWO, c = Math.cos(q), s = Math.sin(q)
        slurry.spawn({ x: PX + c * PR, y: PY + 0.02, z: PZ + s * PR, vx: c * 0.35 + s * 0.8, vz: s * 0.35 - c * 0.8, vy: 0, life: 0.45 })
      }
      slurry.step(dt, (q, d) => { q.vy -= 3 * d })
      const ek = `${Math.round(end[0] * 60)},${end[1]}`
      if (ek !== endKey) { endKey = ek; endScreen.redraw(drawEnd(Math.round(end[0] * 60) / 60, end[1])) }

      // 계측대
      mStage.position.x = sx
      ray.visible = lit
      const tk = `${Math.round(top[0] * 40)},${top[1]}`
      if (tk !== topKey) { topKey = tk; topScreen.redraw(drawTop(Math.round(top[0] * 40) / 40, top[1])) }

      // 후세정기
      rTop.position.set(BX, lerp(WY + 0.42, WY + 0.25, brush), lerp(-0.98, 0, brush))
      rTop.rotation.x = brush > 0.5 ? time * 7 : 0; rBot.rotation.x = brush > 0.5 ? -time * 7 : 0
      cc.status(brush > 0.1 || dry > 0.1 ? 'run' : 'idle')
      if (dt && brush > 0.6) {
        for (const z of pipes) if (Math.random() < 0.8) water.spawn({ x: BX - 0.7 + Math.floor(Math.random() * 5) * 0.35, y: 2.02, z, vx: Math.random() * 0.3 - 0.15, vy: -1.3, vz: -z * 0.75, life: 0.32 })
        if (dirt > 0.03 && Math.random() < 0.75) { const q = Math.random() * TWO; grit.spawn({ x: BX + Math.cos(q) * (WR + 0.04), y: WY, z: Math.sin(q) * (WR + 0.04), vx: Math.cos(q) * 0.25, vz: Math.sin(q) * 0.25, vy: -0.2, life: 0.7 }) }
      }
      water.step(dt); grit.step(dt, (q, d) => { q.vy -= 2.2 * d })
      dryer.rotation.y = beat === 4 && p > 0.7 && p < 0.88 ? wg.rotation.y : 0
      if (dt && dry > 0.6 && p < 0.82) for (let i = 0; i < 2; i++) { const q = Math.random() * TWO, c = Math.cos(q), s = Math.sin(q); drops.spawn({ x: DX + c * WR, y: WY, z: s * WR, vx: c * 1.3 - s, vz: s * 1.3 + c, vy: 0.1, life: 0.3 }) }
      drops.step(dt, (q, d) => { q.vy -= 2 * d })
    }

    return {
      equipment: {
        'cmp-polisher': { object: pol, beats: [1, 2, 3], view: { target: [-4.7, 1.85, -0.2], az: 0, el: 30, width: 8.6, height: 5 }, label: [-6.3, 4.25, -0.9] },
        'post-cmp-cleaner': { object: cln, beats: [4], view: { target: [5.2, 1.65, 0.1], az: -8, el: 24, width: 7.4, height: 4 }, label: [5.7, 3.75, -1.2] }
      },
      update
    }
  }
}
