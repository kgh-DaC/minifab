// 금속 배선: 왼쪽에서 배리어·시드를 입히고 오른쪽에서 구리를 도금한다. 가운데 확대 모형은 모든 단계를 단면과 같은 시각에 쌓아 보여 준다.
import { FIELD, FIELDS, wafer as makeWafer } from '../kit/wafer.js'
import { FONT } from '../kit/text.js'
import { AFTER, BOTTOM, LINES, WALL } from '../section/handoff.js'
import { vacuumChamber } from './06-deposition.js'

const TWO = Math.PI * 2
const COPPER = '#c77b4a', BARRIER = '#4f5c66'
const HOLES = [[28, 34], [66, 72]]
/** 홈의 바닥과 옆면, 윗면에 얇게 덮인 막. 옆면은 폭이 좁은 기둥으로 나타낸다. 시드는 배리어 안쪽에 붙는다. */
const lining = (inset, top) => ({ base: BOTTOM, spans: LINES.flatMap(([a, b]) => [[a + inset, a + inset + WALL, { top }], [b - inset - WALL, b - inset, { top }]]) })
const BAR = lining(0, 73 + BOTTOM), SEED = lining(WALL, 73 + BOTTOM * 2)

function paint(w, k, film) {
  w.draw(c => {
    c.fillStyle = '#9ec5d0'; c.fillRect(-1, -1, 2, 2)
    for (const [x, y] of FIELDS) {
      const l = x - FIELD / 2 + 0.015, t = y - FIELD / 2 + 0.015, s = FIELD - 0.03
      c.fillStyle = '#7eb2c1'; c.fillRect(l, t, s, s); c.fillStyle = '#3f6d7c'
      for (let i = 0; i < 4; i++) c.fillRect(l + 0.03 + i * 0.09, t + 0.03, 0.045, s * 0.86)
    }
    if (k > 0) { c.globalAlpha = 0.8 * k; c.fillStyle = film; c.fillRect(-1, -1, 2, 2); c.globalAlpha = 1 }
  }, k.toFixed(2) + film)
}

/** 배리어와 시드 확대 화면. b, s = 0~1 */
const drawTrench = (b, s) => (c, W, H) => {
  c.fillStyle = '#101c26'; c.fillRect(0, 0, W, H)
  const top = H * 0.2, bot = H * 0.64, base = H * 0.76, g = [[0.16, 0.42], [0.58, 0.84]], T = H * 0.045
  c.fillStyle = '#8fc3d1'
  c.beginPath(); c.moveTo(0, top)
  for (const [l, r] of g) { c.lineTo(W * l, top); c.lineTo(W * l, bot); c.lineTo(W * r, bot); c.lineTo(W * r, top) }
  c.lineTo(W, top); c.lineTo(W, base); c.lineTo(0, base); c.fill()
  // 날아와 붙는 막이라 옆면은 윗면과 바닥보다 얇다. off는 이미 덮인 두께다.
  const film = (t, off, color) => {
    if (t <= 0.2) return
    c.fillStyle = color
    const e = [0, ...g.flat().map(v => v * W), W], so = off * 0.55, st = t * 0.55
    for (let i = 0; i < 6; i += 2) c.fillRect(e[i] - (i ? so + st : 0), top - off - t, e[i + 1] - e[i] + (i ? so + st : 0) + (i < 4 ? so + st : 0), t)
    for (const [l, r] of g) {
      c.fillRect(W * l + so, top - off, st, bot - top); c.fillRect(W * r - so - st, top - off, st, bot - top)
      c.fillRect(W * l + so, bot - off - t, W * (r - l) - 2 * so, t)
    }
  }
  film(T * b, 0, '#b4bdc4'); film(T * s, T * b, '#e07a3c')
  c.fillStyle = '#22333f'; c.fillRect(0, base, W, H - base)
  c.font = `700 ${H * 0.115}px ${FONT}`; c.textBaseline = 'middle'
  for (const [x, on, color, t] of [[0.06, b, '#b4bdc4', '배리어'], [0.52, s, '#e07a3c', '구리 시드']]) {
    c.globalAlpha = on > 0 ? 1 : 0.4
    c.fillStyle = color; c.fillRect(W * x, H * 0.845, H * 0.08, H * 0.08)
    c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(t + (on >= 1 ? ' ✓' : ''), W * x + H * 0.12, H * 0.89)
  }
  c.globalAlpha = 1
}

export default {
  id: '08-metal',
  view: { target: [0, 2.1, -0.4], az: 0, el: 23, width: 19.8, height: 7 },
  // 접점, 홈 파기, 반복 단계는 "파기 → 채우기"처럼 순서가 중요해 두 구간씩 나눈다.
  timeline: [{ step: 0, dur: 8 }, { step: 0, dur: 7 }, { step: 1, dur: 7 }, { step: 1, dur: 8 }, { step: 2, dur: 26 }, { step: 3, dur: 18 }, { step: 4, dur: 9 }, { step: 5, dur: 9 }, { step: 5, dur: 10 }],

  section: {
    steps: [
      { set: { ild: { base: { top: 61 }, spans: HOLES.map(h => [...h, 0]) } }, during: [0.25, 0.8], fx: { type: 'rain', during: [0.2, 0.8], spans: HOLES, color: '#6a35c9', label: '구멍 식각' } },
      { set: { m1: { base: 0, spans: HOLES.map(h => [...h, { top: 61 }]) } }, during: [0.2, 0.8], fx: { type: 'rain', during: [0.15, 0.8], spans: HOLES, color: '#5b6d7b', label: '텅스텐 채움' } },
      { set: { ild2: { top: 73 } }, during: [0.2, 0.8], fx: { type: 'rain', during: [0.15, 0.8], label: '절연막 증착' } },
      { set: { ild2: { base: { top: 73 }, spans: LINES.map(h => [...h, 0]) } }, during: [0.25, 0.8], fx: { type: 'rain', during: [0.2, 0.8], spans: LINES, color: '#6a35c9', label: '홈 식각' } },
      { set: { bar: BAR, m2: SEED }, names: { m2: '구리 시드' }, layers: { bar: [0.24, 0.42], m2: [0.68, 0.86] }, fx: [{ type: 'rain', during: [0.22, 0.43], color: BARRIER, label: '배리어' }, { type: 'rain', during: [0.66, 0.86], color: '#b05a1a', label: '구리 시드' }] },
      { set: { m2: { top: 81 } }, during: [0.22, 0.8], fx: { type: 'rain', during: [0.2, 0.8], color: '#b05a1a', label: '구리 이온' } },
      { set: { bar: AFTER['08-metal'].bar, m2: AFTER['08-metal'].m2 }, during: [0.2, 0.8], fx: { type: 'rain', during: [0.15, 0.8], color: '#7d8b95', label: '연마(CMP)' } },
      { set: { ild3: { base: { top: 84 }, spans: [[66, 72, 0]] }, bar3: AFTER['08-metal'].bar3, m3: AFTER['08-metal'].m3 }, during: [0.15, 0.8] },
      { set: { pad: { base: 0, spans: [[56, 82, 5]] }, pass: { base: { top: 96 }, spans: [[60, 78, 0]] } }, during: [0.15, 0.75] }
    ]
  },

  build({ THREE, kit, group: root }) {
    const { M, box, cyl, group, glow, seg, lin, lerp, pulse } = kit, T = { THREE, kit }
    const std = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, ...o })

    // ================= 배리어·시드 장비 =================
    const clu = group([], { x: -5.7, z: -0.95 }), CY = 1.35, D = 2.15, R = 0.84, WY = CY + 0.42
    clu.add(cyl(1.32, 1.36, 0.85, M.white, { seg: 8, y: 0.1 }), cyl(1.28, 1.32, 0.1, M.dark, { seg: 8 }), cyl(1.38, 1.38, 0.07, M.blue, { seg: 8, y: 0.72, shadow: false }), cyl(1.3, 1.3, 0.05, M.grey, { seg: 8, y: 0.95 }))
    for (let i = 0; i < 8; i++) { const a = i * TWO / 8; clu.add(box(0.07, 1.0, 0.07, M.panel, { x: Math.sin(a) * 1.27, y: 1.0, z: Math.cos(a) * 1.27 })) }
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.05, 6, 8), M.panel); rim.rotation.x = Math.PI / 2; rim.rotation.z = Math.PI / 8 * 2; rim.position.y = 2.02
    clu.add(rim)
    const robot = kit.robotArm({ railZ: 0, y: 1.0, link: 1.12 })
    clu.add(robot)
    const foot = (x, z) => clu.add(cyl(0.66, 0.72, CY - 0.2, M.white, { x, z, y: 0.1, seg: 36 }), cyl(0.64, 0.68, 0.1, M.dark, { x, z, seg: 36 }))
    // 뒤쪽의 닫힌 챔버 두 개
    for (const s of [-1, 1]) {
      const x = s * 1.27, z = -1.78
      foot(x, z)
      clu.add(cyl(R, R, 1.25, M.steel, { x, z, y: CY, seg: 44 }), cyl(R + 0.07, R + 0.07, 0.12, M.panel, { x, z, y: CY + 1.25, seg: 44 }), cyl(0.3, 0.36, 0.25, M.dark, { x, z, y: CY + 1.37 }))
    }
    const sputter = (s, color, text, bg) => {
      const x = s * D, tgt = std(color, { metalness: 0.5, roughness: 0.4 }), b = vacuumChamber(T, { r: R, h: 1.4, open: Math.PI * 1.12, turn: -s * Math.PI / 4, accent: s < 0 ? M.grey : M.copper })
      b.position.set(x, CY, 0); foot(x, 0)
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.09, 10, 36), glow(0xc07bff, 0.6)); ring.rotation.x = Math.PI / 2; ring.position.set(x, CY + 1.02, 0)
      const mag = group([box(0.9, 0.12, 0.24, M.dark), box(0.2, 0.16, 0.22, std(0xc9403a), { x: -0.32, y: 0.1 }), box(0.2, 0.16, 0.22, M.blue, { x: 0.32, y: 0.1 })], { x, y: CY + 1.42 })
      const atoms = kit.particles({ max: 120, color, size: 0.07 }), tag = kit.sign(text, { w: 1.1, h: 0.36, bg })
      tag.position.set(x, 0.82, 0.76)
      clu.add(b, cyl(0.64, 0.64, 0.18, tgt, { x, y: CY + 1.12, seg: 44 }), cyl(0.7, 0.7, 0.08, M.dark, { x, y: CY + 1.3, seg: 44 }), cyl(0.56, 0.52, 0.12, M.dark, { x, y: WY - 0.14, seg: 40 }), cyl(0.1, 0.1, 0.3, M.steel, { x, y: CY }), ring, mag, atoms, tag)
      return { x, ring, mag, atoms }
    }
    const bar = sputter(-1, 0x4f5c66, '배리어', '#4f5c66'), cu = sputter(1, 0xc4622d, '구리 시드', '#a14c1c')
    // 앞쪽 출입실
    foot(0, D)
    clu.add(cyl(R - 0.08, R - 0.08, 0.06, M.steel, { z: D, y: CY - 0.08, seg: 40 }), cyl(0.5, 0.46, 0.1, M.dark, { z: D, y: WY - 0.12, seg: 36 }), cyl(0.1, 0.1, 0.3, M.steel, { z: D, y: CY }))
    const lock = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.1, R - 0.1, 0.72, 40, 1, true, -Math.PI / 2, Math.PI), M.glass); lock.position.set(0, CY + 0.34, D)
    const lockTag = kit.sign('출입실', { w: 0.9, h: 0.32, bg: '#1f5f94' }); lockTag.position.set(0, 0.86, D + 0.76)
    clu.add(lock, lockTag)
    const w = makeWafer({ r: 0.5 }); clu.add(w)
    const zoom = kit.screen(2.0, 1.2, drawTrench(0, 0), { px: 640 }); zoom.position.set(-1.25, 3.64, -2.45)
    clu.add(zoom, box(2.1, 1.3, 0.1, M.black, { x: -1.25, y: 2.99, z: -2.52, r: 0.04 }), box(0.14, 2.9, 0.14, M.panel, { x: -1.25, y: 0.1, z: -2.75 }))
    root.add(clu)
    const S = { lock: { x: 0, y: WY, z: D, rail: 0 }, bar: { x: -D, y: WY, z: 0, rail: 0 }, cu: { x: D, y: WY, z: 0, rail: 0 } }

    // ================= 전해도금 장비 =================
    const pl = group([], { x: 5.75, z: -0.35 }), DK = 0.9
    const pc = kit.cover({ w: 6.3, h: 3.75, d: 3.4, deck: DK, front: 'none', left: 'none', right: 'none', top: 'none', accent: M.copper })
    pc.remove(...pc.children.filter(o => o.position.y > DK + 0.1 && o.position.z > -1.4)) // 앞 기둥이 도금조를 가리지 않게 뺀다.
    pl.add(pc, box(6.0, 0.16, 0.24, M.panel, { y: 3.4, z: -0.95 }))
    const liquid = new THREE.MeshStandardMaterial({ color: 0x1b7fd0, transparent: true, opacity: 0.36, roughness: 0.1, depthWrite: false })
    const LV = 1.78, cells = [-1.52, 1.52].map((x, n) => {
      const c = group([], { x })
      const rimC = new THREE.Mesh(new THREE.TorusGeometry(1.03, 0.05, 10, 56), M.white); rimC.rotation.x = Math.PI / 2; rimC.position.y = 1.96
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.94, 1.0, 48, 1, true), M.glass); wall.position.y = DK + 0.54
      c.add(cyl(1.08, 1.12, 0.07, M.panel, { y: DK + 0.01, seg: 48 }), cyl(0.78, 0.78, 0.09, std(0xe0793a), { y: DK + 0.13, seg: 48 }), cyl(0.15, 0.15, 0.06, M.dark, { y: DK + 0.07 }), wall, rimC, cyl(1.0, 0.93, LV - DK - 0.09, liquid, { y: DK + 0.09, seg: 48, shadow: false }))
      // 웨이퍼 가장자리를 고리로 잡는 홀더
      const holder = group(), spin = group()
      const ringH = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.055, 10, 48), M.steel); ringH.rotation.x = Math.PI / 2
      const wf = makeWafer({ r: 0.68 }); wf.rotation.x = Math.PI
      spin.add(ringH, wf, cyl(0.68, 0.68, 0.05, M.dark, { y: 0.02, seg: 48 }), cyl(0.36, 0.5, 0.16, M.white, { y: 0.07 }))
      for (let i = 0; i < 3; i++) { const a = i * TWO / 3; spin.add(box(0.09, 0.2, 0.09, M.blue, { x: Math.cos(a) * 0.7, z: Math.sin(a) * 0.7 })) }
      holder.add(spin, cyl(0.08, 0.08, 1.7, M.steel, { y: 0.2 }))
      c.add(holder, box(0.46, 0.5, 0.75, M.white, { y: 3.2, z: -0.62, r: 0.04 }), cyl(0.16, 0.16, 0.34, M.blue, { y: 3.26 }))
      const plus = kit.sign('양극 (+)', { w: 0.95, h: 0.3, bg: '#a14c1c' }), minus = kit.sign('웨이퍼 (−)', { w: 1.05, h: 0.3, bg: '#1f5f94' })
      plus.position.set(0, DK + 0.17, 1.34); plus.rotation.x = -0.5; minus.position.set(0, 0.46, 0.4); holder.add(minus); c.add(plus)
      const ions = kit.particles({ max: 120, color: 0xffa15c, size: 0.085 }), water = kit.particles({ max: 90, color: 0x3f9fd4, size: 0.07 })
      ions.renderOrder = 3 // 도금액보다 나중에 그려야 액 속에서도 보인다.
      c.add(ions, water)
      pl.add(c)
      return { holder, spin, wf, ions, water, lag: n * 0.04 }
    })
    root.add(pl)

    // ================= 가운데 확대 모형 =================
    const mod = group([], { x: 0, z: 0.7 }), L = 2.7, Z = 1.7
    mod.add(box(L + 0.3, 0.72, Z + 0.3, M.white, { y: 0.1, r: 0.05 }), box(L + 0.2, 0.1, Z + 0.2, M.dark), box(L + 0.31, 0.06, Z + 0.31, M.teal, { y: 0.66, shadow: false }))
    const name = kit.sign('배선 확대 모형', { w: 1.9, h: 0.36, bg: '#26706d' }); name.position.set(0, 0.43, Z / 2 + 0.16); mod.add(name)
    const what = kit.sign('구멍 식각', { w: 1.8, h: 0.46, bg: '#1c3a4f' }); what.position.set(0, 3.95, -Z / 2); mod.add(what, box(0.06, 0.8, 0.06, M.panel, { y: 2.95, z: -Z / 2 - 0.05 }), box(0.06, 2.0, 0.06, M.panel, { y: 0.8, z: -Z / 2 - 0.05 }))
    const ins = (color, o) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity: o, roughness: 0.2, depthWrite: false })
    const Y0 = 0.82, Y1 = Y0 + 0.26, Y2 = Y1 + 0.46, Y3 = Y2 + 0.36, Y4 = Y3 + 0.6, X = 0.72, ZS = [-0.45, 0.45]
    const sil = std(0xa9b4bf), dop = std(0x6fae7a), poly = std(0x5a6b8c)
    mod.add(box(L, Y1 - Y0, Z, sil, { y: Y0 }))
    for (const x of [-X, X]) for (const z of ZS) mod.add(box(0.5, 0.05, 0.4, dop, { x, y: Y1 - 0.04, z }))
    for (const x of [-X, X]) mod.add(box(0.16, 0.12, Z - 0.1, poly, { x: x - 0.42, y: Y1 }))
    /** y0에서 위로 자라는 상자 */
    const grow = (wd, d, mat, y0, x = 0, z = 0) => { const m = box(wd, 1, d, mat, { x, y: 0, z, shadow: false }); mod.add(m); m.to = h => { m.visible = h > 0.004; m.scale.y = Math.max(h, 0.004); m.position.y = y0 + m.scale.y / 2 }; return m }
    const each = (list, h) => list.forEach(m => m.to(h))
    const hollow = ins(0x14303c, 0.5), tung = std(0x79848d, { metalness: 0.6 }), cop = std(0xc77b4a, { metalness: 0.55, roughness: 0.35 }), linerMat = std(0x4f5c66, { metalness: 0.4 })
    const i1 = grow(L, Z, ins(0x7fc3d4, 0.3), Y1), i2 = grow(L, Z, ins(0x5fb2c8, 0.3), Y2), i3 = grow(L, Z, ins(0x7fc3d4, 0.3), Y3)
    i1.to(Y2 - Y1)
    const spots = [-X, X].flatMap(x => ZS.map(z => [x, z]))
    // 구멍은 위에서 아래로 깊어진다.
    const cut = (wd, d, top, x, z) => { const m = box(wd, 1, d, hollow, { x, y: 0, z, shadow: false }); mod.add(m); m.to = h => { m.visible = h > 0.004; m.scale.y = Math.max(h, 0.004); m.position.y = top - m.scale.y / 2 }; return m }
    const holes = spots.map(([x, z]) => cut(0.22, 0.22, Y2 + 0.004, x, z)), plugs = spots.map(([x, z]) => grow(0.21, 0.21, tung, Y1, x, z))
    const trench = [-X, X].map(x => cut(0.5, Z + 0.006, Y3 + 0.004, x, 0)), wires = [-X, X].map(x => grow(0.49, Z + 0.01, cop, Y2, x))
    const liner = group(); mod.add(liner)
    for (const x of [-X, X]) liner.add(box(0.5, 0.03, Z + 0.01, linerMat, { x, y: Y2, shadow: false }), ...[-1, 1].map(s => box(0.025, Y3 - Y2, Z + 0.01, linerMat, { x: x + s * 0.24, y: Y2, shadow: false })))
    const over = grow(L, Z + 0.01, cop, Y3)
    const vias = [[-X, ZS[0]], [X, ZS[1]]].map(([x, z]) => grow(0.2, 0.2, cop, Y3, x, z)), cross = ZS.map(z => grow(L, 0.36, cop, Y3 + 0.32, 0, z))
    const padM = std(0xdcb25a, { metalness: 0.5, roughness: 0.35 }), pads = [[X, ZS[1]], [-X, ZS[0]]].map(([x, z]) => grow(0.72, 0.6, padM, Y4, x, z))
    // 보호막: 패드 두 곳만 비운다.
    const passM = ins(0x5c7468, 0.55), pass = [[L / 2 - X - 0.28, Z, -(L / 2 + X + 0.28) / 2, 0], [2 * X - 0.56, Z, 0, 0], [L / 2 - X - 0.28, Z, (L / 2 + X + 0.28) / 2, 0]].map(([wd, d, x, z]) => grow(wd, d, passM, Y4, x, z))
    for (const [x, z] of [[X, ZS[1]], [-X, ZS[0]]]) { const s = Math.sign(z), edge = 0.22, z0 = z - s * edge, z1 = z + s * edge; pass.push(grow(0.56, Z / 2 + Math.abs(z0), passM, Y4, x, (z0 - s * Z / 2) / 2), grow(0.56, Z / 2 - Math.abs(z1), passM, Y4, x, (z1 + s * Z / 2) / 2)) }
    root.add(mod)
    const NAME = ['구멍 식각', '텅스텐 채움', '절연막 증착', '홈 식각', '배리어·시드', '구리 도금', 'CMP로 갈기', '위층 반복', '패드와 보호막']
    const gray = new THREE.Color(0x4f5c66), red = new THREE.Color(0xc4622d)
    let zoomKey = ''

    const update = ({ beat, p, time, dt }) => {
      const at = (b, a, c) => beat > b ? 1 : beat < b ? 0 : seg(p, a, c)
      // 장비 1
      let film = 0, tint = BARRIER, onB = 0, onC = 0
      const rest = s => { const o = S[s]; w.position.set(o.x, o.y, o.z); robot.park(o) }
      if (beat === 4) {
        if (p < 0.2) robot.transfer(p / 0.2, S.lock, S.bar, w)
        else if (p < 0.44) { rest('bar'); onB = pulse(p, 0.22, 0.43, 0.02) } else if (p < 0.65) robot.transfer((p - 0.44) / 0.21, S.bar, S.cu, w)
        else if (p < 0.87) { rest('cu'); onC = pulse(p, 0.66, 0.86, 0.02) } else robot.transfer((p - 0.87) / 0.13, S.cu, S.lock, w)
      } else rest('lock')
      const b = at(4, 0.24, 0.42), s = at(4, 0.68, 0.86)
      if (s > 0) { film = 0.4 + 0.6 * s; tint = COPPER } else film = b * 0.8
      paint(w, beat > 4 ? 0 : film, tint)
      for (const [c, on] of [[bar, onB], [cu, onC]]) {
        c.ring.visible = on > 0.1; c.ring.material.opacity = 0.6 * on * (0.88 + 0.12 * Math.sin(time * 11))
        c.mag.rotation.y = on > 0.1 ? time * 1.5 : 0
        if (on > 0.4 && dt) for (let i = 0; i < 2; i++) { const a = Math.random() * TWO, r = 0.2 + Math.random() * 0.3; c.atoms.spawn({ x: c.x + Math.cos(a) * r, y: CY + 1.08, z: Math.sin(a) * r, vx: Math.random() * 0.6 - 0.3, vy: -0.75 - Math.random() * 0.3, vz: Math.random() * 0.6 - 0.3, life: 1.2 }) }
        c.atoms.step(dt, q => { const r = Math.hypot(q.x - c.x, q.z); if (q.y < WY + 0.04 && r < 0.56 || r > 0.72 || q.y < CY + 0.05) q.life = 0 })
      }
      const qb = Math.round(b * 20) / 20, qs = Math.round(s * 20) / 20, key = qb + ',' + qs
      if (key !== zoomKey) { zoomKey = key; zoom.redraw(drawTrench(qb, qs)) }

      // 장비 2
      pc.status(beat === 5 ? 'run' : 'idle')
      for (const c of cells) {
        const q = beat === 5 ? p - c.lag : 0, dip = beat === 5 ? seg(q, 0.04, 0.16) - seg(q, 0.81, 0.89) : 0, on = beat === 5 && q > 0.18 && p < 0.8
        c.holder.position.y = lerp(2.42, LV - 0.16, dip)
        c.spin.rotation.y = beat === 5 ? time * (q > 0.9 ? 9 : 1.6) : 0
        paint(c.wf, beat === 5 ? 0.5 + 0.5 * seg(p, 0.2, 0.8) : beat > 5 ? 1 : 0.5, COPPER)
        if (on && dt) for (let i = 0; i < 2; i++) { const a = Math.random() * TWO, r = Math.sqrt(Math.random()) * 0.64; c.ions.spawn({ x: Math.cos(a) * r, y: DK + 0.24, z: Math.sin(a) * r, vy: 0.42, life: (LV - 0.2 - DK - 0.24) / 0.42 }) }
        c.ions.step(dt)
        if (beat === 5 && q > 0.89 && dt) { const a = Math.random() * TWO; c.water.spawn({ x: Math.cos(a) * 0.95, y: 2.0, z: Math.sin(a) * 0.95, vx: -Math.cos(a) * 0.9, vy: 0.9, vz: -Math.sin(a) * 0.9, life: 0.4 }) }
        c.water.step(dt)
      }

      // 확대 모형: 단면의 during과 같은 구간을 쓴다.
      const fill = at(1, 0.2, 0.8), plate = at(5, 0.22, 0.8), up = at(7, 0.15, 0.8), end = at(8, 0.15, 0.75), H2 = Y3 - Y2
      each(holes, fill < 1 ? at(0, 0.25, 0.8) * (Y2 - Y1) : 0)
      each(plugs, fill * (Y2 - Y1))
      i2.to(at(2, 0.2, 0.8) * H2)
      each(trench, plate < 0.7 ? at(3, 0.25, 0.8) * H2 : 0)
      liner.visible = b > 0
      linerMat.color.copy(gray).lerp(red, s)
      each(wires, Math.min(1, plate / 0.75) * H2)
      over.to(Math.max(0, (plate - 0.75) / 0.25) * 0.12 * (1 - at(6, 0.2, 0.8)))
      const h3 = up * (Y4 - Y3)
      i3.to(h3); each(vias, Math.min(h3, 0.32)); each(cross, Math.max(0, h3 - 0.32))
      each(pads, end * 0.1); each(pass, end * 0.2)
      what.setText(NAME[beat])
    }

    return {
      equipment: {
        'barrier-seed-pvd': { object: clu, beats: [4], view: { target: [-5.7, 2.2, -0.8], az: 0, el: 22, width: 7.2, height: 5.3 }, label: [-3.2, 2.95, -1.0] },
        'copper-electroplater': { object: pl, beats: [5], view: { target: [5.75, 2.0, 0], az: -6, el: 15, width: 7, height: 4 }, label: [5.75, 4.25, -1.2] }
      },
      update
    }
  }
}
