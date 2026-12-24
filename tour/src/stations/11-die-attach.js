// 다이 본딩: 테이프 위의 양품 칩을 집어 기판에 붙이고 굳힌다. 불량 칩은 테이프에 남는다.
import { BAD, DIE, MAT, NOTE, PAL, TILT, art, chip3d, chipCut, drawMap, gantry, paintDies, ringFrame, strip3d, unitCut } from './10-dicing.js'
import { FIELDS } from '../kit/wafer.js'
import { FONT } from '../kit/text.js'
import { lerp, lin, pulse, seg } from '../kit/base.js'

const PICK = [1, 2, 3] // 0번은 불량이라 건너뛴다.

export default {
  id: '11-die-attach',
  view: { target: [0, 1.95, -0.2], az: 0, el: 26, width: 19, height: 6.6 },
  timeline: [{ step: 0, dur: 8 }, { step: 1, dur: 12 }, { step: 2, dur: 13 }, { step: 3, dur: 20 }, { step: 4, dur: 18 }, { step: 5, dur: 12 }],

  inset: {
    title: '칩과 기판 옆면 확대', note: NOTE,
    draw(ctx, W, H, { beat, p, time }) {
      const a = art(ctx, W, H), c = ctx, bw = a.right - 24
      // 테이프 위의 칩 세 개. 가운데가 다음 양품, 오른쪽이 불량이다.
      const tapeRow = (x0, w, y, { lift = 0, taken = false, marks = 0 }) => {
        const lane = 12, cw = (w - lane * 2) / 3, mid = x0 + w / 2
        c.save()
        a.slab(x0 - 12, y, w + 24, 8, PAL.dicing)
        if (lift) { c.fillStyle = PAL.dicing; c.beginPath(); c.moveTo(mid - cw * 0.62, y + 1); c.lineTo(mid - cw * 0.3, y - lift); c.lineTo(mid + cw * 0.3, y - lift); c.lineTo(mid + cw * 0.62, y + 1); c.fill() }
        for (let i = 0; i < 3; i++) { if (i === 1 && taken) continue; chipCut(a, x0 + i * (cw + lane), y - (i === 1 ? lift : 0), cw, 13) }
        c.restore()
        if (marks > 0) [0, 1, 2].forEach(i => { if (marks > i / 3) a.pill(i < 2 ? '✓ 양품' : '✕ 불량', x0 + i * (cw + lane) + cw / 2 + 10, y - 48, i < 2 ? PAL.good : PAL.bad) })
        return { cw, mid, x1: x0 + w }
      }
      const collet = (x, y, w) => { a.slab(x - w * 0.3, y - 12, w * 0.6, 12, '#2c3740', { d: 12 }); a.slab(x - 7, y - 40, 14, 28, '#c3ccd3', { d: 6 }) }
      if (beat === 0) {
        const y = 92, t = tapeRow(26, bw - 40, y, { marks: lin(p, 0.5, 0.8) }), on = p > 0.08 && p < 0.55
        if (on) for (let i = 0; i < 9; i++) { const x = 92 + i * (bw - 122) / 8, f = (time * 26 + i * 7) % 12; a.arrow(x, 138 - f, x, 122 - f, '#7a3df0', 2) }
        if (on) a.pill('자외선', 48, 126, '#5b2fd6')
        a.tag('칩(다이)', t.x1 - 14, y - 7); a.tag('다이싱 테이프', t.x1 + 4, y + 4)
      } else if (beat === 1) {
        // 액상과 필름, 두 가지 방식
        const w = bw * 0.46, y = 100, q = lin(p, 0.15, 0.7), x2 = 24 + bw * 0.53
        const u = unitCut(a, 24, y, w, { chip: false }), n = 4
        for (let i = 0; i < n; i++) { const k = Math.min(1, Math.max(0, q * n - i)); if (k > 0) a.ball(u.cx + u.cw * (i + 0.5) / n + 8, y - 5, 9 * k, PAL.glue, 5 * k) }
        const i = Math.min(n - 1, Math.floor(q * n)), nx = u.cx + u.cw * (i + 0.5) / n + 8, ny = y - 14 - (1 - pulse(p, 0.1, 0.75, 0.05)) * 16
        a.slab(nx - 9, ny - 44, 18, 28, '#f0c98f', { d: 6 }); a.line([[nx, ny - 16], [nx, ny]], '#5b6d7b', 3)
        a.text('액상 접착제: 기판에 바름', 24, 10)
        const cw = w * 0.52, cx = x2 + 34, lift = 10 * Math.sin(time * 1.5)
        a.slab(cx, y - 40 + lift * 0.4, cw, 6, PAL.glue); chipCut(a, cx, y - 40 + lift * 0.4, cw, 13)
        a.slab(x2, y, w * 0.86, 8, PAL.dicing)
        a.text('필름(DAF): 칩 뒷면에 붙어 옴', x2, 10)
        a.tag('칩(다이)', cx + cw - 8, y - 48 + lift * 0.4); a.tag('접착제', cx + cw - 8, y - 37 + lift * 0.4); a.tag('다이싱 테이프', x2 + w * 0.86 - 6, y + 4)
        a.tag('기판', 24 + w - 6, y + 8)
      } else if (beat === 2) {
        const y = 106, up = pulse(p, 0.42, 0.78, 0.1) * 13, got = p > 0.68, rise = seg(p, 0.68, 0.92) * 34, down = seg(p, 0.45, 0.62)
        const t = tapeRow(26, bw - 40, y, { lift: up, taken: got })
        if (got) chipCut(a, t.mid - t.cw / 2, y - 13 - rise, t.cw, 13)
        const top = got ? y - 13 - rise - 18 : lerp(18, y - 13 - 18, down)
        collet(t.mid + 8, top - 4, t.cw)
        a.slab(t.mid - 17, y + 10 - up, 34, 30, '#8996a1', { d: 8 })
        a.text('이젝터', t.mid + 34, y + 27); a.text('콜릿(진공)', t.mid + t.cw * 0.3 + 30, Math.max(top - 34, 10))
        a.tag('칩(다이)', t.x1 - 14, y - 7); a.tag('다이싱 테이프', t.x1 + 4, y + 4)
      } else {
        const w = bw * 0.72, x = 24 + bw * 0.1, y = 110
        const land = beat === 3 ? seg(p, 0.05, 0.22) : 1, press = beat === 3 ? seg(p, 0.2, 0.3) : 1, glue = lerp(10, 6, press), cured = beat === 3 ? 0 : beat === 4 ? seg(p, 0.35, 0.72) : 1
        const col = cured > 0.5 ? PAL.cured : PAL.glue
        if (land < 1) {
          const u = unitCut(a, x, y, w, { chip: false }), cy = y - 10 - (1 - land) * 42
          for (let i = 0; i < 4; i++) a.ball(u.cx + u.cw * (i + 0.5) / 4 + 8, y - 5, 9, PAL.glue, 5)
          a.line([[u.cx + 4, y - 4], [u.cx + 4, cy]], '#0b6fc2', 1.4, [4, 4]); a.line([[u.cx + u.cw - 4, y - 4], [u.cx + u.cw - 4, cy]], '#0b6fc2', 1.4, [4, 4])
          chipCut(a, u.cx, cy, u.cw, 13); collet(u.cx + u.cw / 2 + 8, cy - 22, u.cw)
          a.tag('칩(다이)', u.cx + u.cw - 8, cy - 7); a.tag('접착제', u.cx + u.cw - 16, y - 4)
        } else {
          const u = unitCut(a, x, y, w, { glue, tone: col, wire: [0, 0] })
          if (beat === 3 && p < 0.5) { const o = seg(p, 0.4, 0.5) * 40; collet(u.cx + u.cw / 2 + 8, u.top - 4 - o, u.cw); if (p < 0.4) for (const s of [-1, 1]) a.arrow(u.cx + u.cw / 2 + s * 74 + 8, u.top - 44, u.cx + u.cw / 2 + s * 74 + 8, u.top - 18, PAL.water, 2.6) }
          if (beat === 3 && p > 0.55) { a.pill('자리에 붙음', u.cx + u.cw / 2, 28); a.pill('전기 연결은 아직', u.cx + u.cw / 2, 52, '#8a5a14') }
          if (beat === 4) {
            const h = pulse(p, 0.32, 0.78, 0.06)
            if (h > 0.2) { a.heat(u.cx, y - 42, u.cw, time, 7); a.heat(x, 143, w, time, 9); a.pill('가열', u.cx + u.cw / 2, 40, '#b5371a') }
            if (p > 0.8) a.pill('접착제 굳음', u.cx + u.cw / 2, 44)
          }
          if (beat === 5) {
            const s = lin(p, 0.08, 0.55), sx = u.cx - 10 + (u.cw + 20) * s
            if (s < 1) { c.fillStyle = 'rgba(11,111,194,.22)'; c.fillRect(sx - 9, 24, 18, 102); a.line([[sx, 24], [sx, 126]], '#0b6fc2', 2); a.text('X선·초음파(표본)', sx + 14, 28, { color: '#0b5cad' }) }
            if (p > 0.6) a.pill('위치·기울기 ✓', u.cx + u.cw * 0.18, 40)
            if (p > 0.72) a.pill('큰 기포 없음 ✓', u.cx + u.cw * 0.9, 40)
          }
          a.tag('칩(다이)', u.cx + u.cw - 8, y - glue - 7); a.tag(cured > 0.5 ? '접착제(굳음)' : '접착제', u.cx + u.cw - 16, y - glue / 2)
        }
        a.tag('기판', x + w - 6, y + 7)
      }
      a.done()
    }
  },

  build({ THREE, kit, group: root }) {
    const { M, box, cyl, group, glow, seg, lin, lerp, pulse } = kit
    const DK = 0.85, Z = -0.35, R = 0.85, PX = -6.35, BX = -0.6, DX = -2.8, P = 0.8, CH = DIE * R, RY = 1.05 // RY: 기판 밑면
    // ================= 다이 본더 =================
    const bond = group(), cc = kit.cover({ w: 10.7, h: 3.0, d: 3.9, deck: DK, front: 'glass', left: 'glass', right: 'none', top: 'none', accent: M.blue })
    cc.position.set(-3.35, 0, -0.4); bond.add(cc)
    // 웨이퍼 테이블: 가운데가 뚫려 이젝터가 보인다.
    const ringTable = group([box(0.16, 0.12, 2.4, M.white, { x: -1.28, y: 0.02 }), box(0.16, 0.12, 2.4, M.white, { x: 1.28, y: 0.02 }), box(2.7, 0.1, 0.14, M.white, { y: 0.02, z: 1.25 }), box(2.7, 0.1, 0.14, M.white, { y: 0.02, z: -1.25 })])
    const wafer = kit.wafer({ r: R, px: 440 }), frame = ringFrame(R); wafer.scale.y = 1.1
    ringTable.add(wafer, frame); wafer.position.y = 0.16; frame.position.y = 0.155
    bond.add(ringTable, box(3.6, 0.06, 3.0, M.dark, { x: PX, y: DK + 0.01, z: Z }))
    const TY = DK + 0.42 // 테이블 높이
    ringTable.position.y = TY - 0.155
    const ej = group([cyl(0.16, 0.16, 0.2, M.chrome), cyl(0.05, 0.05, 0.04, M.dark, { y: 0.2 })], { x: PX, z: Z }), ejBase = cyl(0.22, 0.25, 0.14, M.steel, { x: PX, y: DK + 0.05, z: Z }); bond.add(ej, ejBase)
    const uv = cyl(0.95, 0.95, 0.03, glow(0x8a4dff, 0.75), { x: PX, y: DK + 0.09, z: Z, shadow: false, seg: 40 }); bond.add(uv)
    const uvb = group([cyl(1.12, 0.95, 0.26, glow(0x8a4dff, 0.3), { y: DK + 0.12, shadow: false, seg: 40, open: true }), cyl(1.05, 1.05, 0.004, glow(0x8a4dff, 0.34), { y: TY + 0.07, shadow: false, seg: 40 })], { x: PX, z: Z }); bond.add(uvb)
    // 기판 레일
    for (const s of [-1, 1]) bond.add(box(7.4, 0.12, 0.07, M.steel, { x: -1.2, y: RY - 0.1, z: Z + s * 0.53 }), box(7.4, 0.1, 0.16, M.dark, { x: -1.2, y: DK, z: Z + s * 0.5 }))
    bond.add(box(1.2, 0.12, 0.8, M.grey, { x: BX, y: RY - 0.13, z: Z }))
    const strip = strip3d({ n: 3, pitch: P, die: CH }), glue = [], chips = []
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * P, dots = group([], { x, y: 0.045 })
      for (const [u, v] of [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]]) dots.add(cyl(0.03, 0.045, 0.03, MAT.glue, { x: u * 0.09, z: v * 0.09, seg: 14 }))
      const pad = box(CH + 0.05, 0.018, CH + 0.05, MAT.glue, { x, y: 0.045 }), ch = chip3d(CH, 0.05)
      ch.position.set(x, 0.063, 0)
      strip.add(dots, pad, ch); glue.push({ dots, pad }); chips.push(ch)
    }
    root.add(strip)
    // 디스펜서
    const disp = group([cyl(0.1, 0.1, 0.5, new THREE.MeshStandardMaterial({ color: 0xf3c07c, roughness: 0.3 }), { y: 0.26 }), cyl(0.12, 0.12, 0.07, M.blue, { y: 0.76 }), cyl(0.1, 0.02, 0.1, M.white, { y: 0.16 }), cyl(0.015, 0.015, 0.16, M.steel, { seg: 8 }), box(0.14, 0.14, 1.0, M.white, { y: 0.5, z: -0.6 })], { x: DX, y: RY, z: Z }); bond.add(disp, box(0.2, 1.5, 0.2, M.white, { x: DX, y: DK, z: Z - 1.1 }))
    // 카메라 두 대
    for (const x of [PX, BX]) bond.add(group([box(0.3, 0.42, 0.3, M.dark, { r: 0.04 }), cyl(0.11, 0.08, 0.16, M.chrome, { y: -0.15 }), box(0.12, 0.12, 1.1, M.white, { y: 0.2, z: -0.65 }), box(0.16, 1.75, 0.16, M.white, { y: -1.45, z: -1.2 })], { x, y: 2.35, z: Z - 0.28 }))
    const eye = cyl(0.02, 0.1, 1, glow(0x1ea7ff, 0.35), { shadow: false, seg: 14 }); bond.add(eye)
    const map = kit.screen(1.5, 1.35, drawMap({ known: 0 }), { px: 420 }); map.position.set(-4.35, 2.42, -1.82); let mapKey = ''
    bond.add(box(1.62, 1.47, 0.08, M.black, { x: -4.35, y: 1.685, z: -1.87, r: 0.03 }), map, box(0.14, 0.9, 0.12, M.dark, { x: -4.35, y: DK, z: -1.92 }))
    const arm = gantry({ x0: -8.4, x1: 0.6, y: 2.9, z: Z, bz: 1.5, pad: CH * 0.62, lift: 0.5 }); bond.add(arm)
    const held = chip3d(CH, 0.05); root.add(held)
    root.add(bond)

    // ================= 매거진과 수레 =================
    const mag = group(), LV = [0.08, 0.3, 0.52]
    mag.add(box(2.6, 0.05, 1.12, M.blue), box(2.6, 0.05, 1.12, M.blue, { y: 0.76 }))
    for (const x of [-1.2, 0, 1.2]) for (const s of [-1, 1]) mag.add(box(0.1, 0.72, 0.05, M.steel, { x, y: 0.04, z: s * 0.53 }))
    for (const y of [LV[0], LV[2]]) { const s = strip3d({ n: 3, pitch: P, die: CH }); s.position.y = y; for (let i = 0; i < 3; i++) { const q = box(CH, 0.05, CH, MAT.si, { x: (i - 1) * P, y: 0.05 }); s.add(q) } mag.add(s) }
    const CY = RY - LV[1], cart = group([box(2.7, 0.08, 1.2, M.white, { y: CY - 0.08, r: 0.02 }), box(2.5, 0.06, 1.0, M.grey, { y: 0.25 })])
    for (const x of [-1.2, 1.2]) for (const z of [-0.48, 0.48]) { const wh = cyl(0.1, 0.1, 0.06, M.dark, { x, z, y: 0.07 }); wh.rotation.x = Math.PI / 2; cart.add(box(0.07, CY - 0.2, 0.07, M.steel, { x, z, y: 0.15 }), wh) }
    root.add(cart, mag)

    // ================= 경화 오븐 =================
    const OX = 7.15, OZ = -1.35, OW = 2.3, OD = 3.1, OH = 3.5, oven = group([], { x: OX, z: OZ })
    const hotM = new THREE.MeshStandardMaterial({ color: 0x77838e, roughness: 0.6, emissive: 0xff3a10, emissiveIntensity: 0 })
    oven.add(box(OW, 0.55, OD, M.white, { r: 0.04 }), box(OW, 0.9, OD, M.white, { y: OH - 0.9, r: 0.04 }), box(0.12, OH - 1.4, OD, M.white, { x: -OW / 2 + 0.06, y: 0.52 }), box(0.3, OH - 1.4, OD, M.white, { x: OW / 2 - 0.15, y: 0.52 }), box(OW - 0.02, OH - 1.4, 0.06, M.white, { y: 0.52, z: -OD / 2 + 0.03 }), box(OW - 0.42, OH - 1.45, 0.02, hotM, { x: -0.09, y: 0.54, z: -OD / 2 + 0.08 }),
      box(0.02, OH - 1.45, OD - 0.24, hotM, { x: -OW / 2 + 0.13, y: 0.54 }), box(0.02, OH - 1.45, OD - 0.24, hotM, { x: OW / 2 - 0.31, y: 0.54 }), box(OW - 0.4, 0.04, OD - 0.2, hotM, { x: -0.08, y: 0.54 }), box(OW + 0.01, 0.07, OD + 0.01, M.amber, { y: 0.4, shadow: false }))
    for (const y of [CY - 0.05, 1.68, 2.1]) oven.add(box(OW - 0.42, 0.03, OD - 0.2, M.steel, { x: -0.09, y }))
    const tw = kit.signalTower(); tw.position.set(0.8, OH, -1.1); oven.add(tw)
    const glowIn = box(OW - 0.44, OH - 1.5, OD - 0.3, glow(0xff5a22, 0.2), { x: -0.09, y: 0.56, shadow: false }); oven.add(glowIn)
    const door = group([box(OW - 0.1, OH - 1.38, 0.08, M.white, { x: (OW - 0.1) / 2, y: 0.52, r: 0.02 }), box(OW - 0.7, 1.4, 0.02, new THREE.MeshStandardMaterial({ color: 0x5a3a34, emissive: 0xff4a18, emissiveIntensity: 0, roughness: 0.2 }), { x: (OW - 0.1) / 2, y: 0.85, z: 0.045 }), box(0.06, 0.6, 0.08, M.dark, { x: OW - 0.28, y: 1.25, z: 0.08 })], { x: -OW / 2 + 0.05, z: OD / 2 + 0.05 }); oven.add(door)
    const win = door.children[1].material
    const drawTemp = k => (c, w, h) => {
      c.fillStyle = '#0f1a23'; c.fillRect(0, 0, w, h); c.fillStyle = '#d5e2ea'; c.font = `700 ${h * 0.17}px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('온도', w * 0.05, h * 0.14)
      c.strokeStyle = '#4c6272'; c.lineWidth = 3; c.beginPath(); c.moveTo(w * 0.07, h * 0.9); c.lineTo(w * 0.95, h * 0.9); c.stroke()
      const f = t => t < 0.3 ? t / 0.3 : t < 0.72 ? 1 : 1 - (t - 0.72) / 0.28
      c.strokeStyle = '#ff7a3c'; c.lineWidth = 7; c.beginPath(); for (let i = 0; i <= 60 * k; i++) { const t = i / 60, x = w * (0.07 + 0.86 * t), y = h * (0.86 - 0.52 * f(t)); i ? c.lineTo(x, y) : c.moveTo(x, y) } c.stroke()
    }
    const temp = kit.screen(1.3, 0.62, drawTemp(0), { px: 320 }); temp.position.set(-0.2, OH - 0.45, OD / 2 + 0.012); oven.add(temp); let tk = 0
    root.add(oven)

    // ================= 검사대 =================
    const IX = 3.75, IZ = -2.35, IY = 1.35, insp = group([box(2.9, IY - 0.1, 1.2, M.white, { r: 0.04 }), box(2.8, 0.05, 1.1, M.grey, { y: IY - 0.1 }), box(2.91, 0.06, 1.21, M.teal, { y: IY - 0.3, shadow: false })], { x: IX, z: IZ })
    const icam = group([box(0.3, 0.36, 0.3, M.dark, { r: 0.04 }), cyl(0.1, 0.07, 0.14, M.chrome, { y: -0.13 }), box(0.1, 0.1, 0.6, M.white, { y: 0.2, z: -0.4 })], { y: IY + 0.62 }), iray = cyl(0.03, 0.12, 0.44, glow(0x1ea7ff, 0.4), { y: IY + 0.06, shadow: false, seg: 14 })
    const is = kit.sign('접착 검사', { w: 1.1, h: 0.3, bg: '#1d6f69' }); is.position.set(0.8, 2.75, -0.5)
    insp.add(icam, iray, is, box(2.8, 0.1, 0.1, M.white, { y: IY + 0.88, z: -0.55 }), ...[-1.35, 1.35].map(x => box(0.1, 0.95, 0.1, M.white, { x, y: IY - 0.05, z: -0.55 })))
    root.add(insp)

    const pickAt = i => ({ x: -FIELDS[i][0] * R, z: -FIELDS[i][1] * R })
    const TOP = TY + 0.04, OUT = 3.75 // 매거진 가운데

    const update = ({ beat, p, time }) => {
      let table = pickAt(0), at = 0, known = 12, gone = [], sx = -3.6, eject = 0, seen = null, sp = null, down = 0, bonded = 0, dots = beat > 1 ? 3 : 0, hx = null, magAt = [OUT, Z, 0], open = 0, heat = 0, tq = 0, cartAt = [OUT, Z, 0], stripIn = 0
      held.visible = false
      const park = () => arm.place(-4.55, 2.1)
      const START = -3.6, spotX = i => BX - (1 - i) * P // i번째 칩(앞에서부터)을 붙일 때 기판 중심
      const mix = (a, b, k) => ({ x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k) })
      const press = k => { held.visible = true; held.position.set(hx, k, Z) }
      if (beat === 0) { park(); known = Math.floor(lin(p, 0.6, 0.95) * 12); at = p > 0.6 && known < 12 ? known : -1 } else if (beat === 1) {
        park(); at = 0
        // 오른쪽 자리부터 한 칸씩 전진하며 바른다.
        for (let i = 0; i < 3; i++) { const b = 0.08 + i * 0.28; if (i) sx += P * seg(p, b - 0.07, b); if (p > b + 0.12) dots = i + 1; down = Math.max(down, pulse(p, b, b + 0.2, 0.05)) }
      } else if (beat === 2) {
        dots = 3; sx = lerp(START + 2 * P, spotX(0), seg(p, 0, 0.12))
        table = mix(pickAt(0), pickAt(PICK[0]), seg(p, 0.24, 0.36)); at = p < 0.25 ? 0 : PICK[0]
        seen = p < 0.44 ? PX : null
        eject = pulse(p, 0.5, 0.86, 0.09)
        const y0 = TOP + 0.05, hy = p < 0.72 ? lerp(2.1, y0, seg(p, 0.46, 0.62)) : y0
        if (p < 0.72) arm.place(lerp(-4.55, PX, seg(p, 0.36, 0.46)), hy + eject * 0.07); else { gone = [PICK[0]]; const k = lerp(TOP + 0.05 + eject * 0.07, 1.85, seg(p, 0.72, 0.95)); hx = PX; arm.place(PX, Math.max(k, y0)); press(Math.max(k, y0) - 0.05) }
      } else if (beat === 3) {
        const E = [0, 0.4, 0.7, 1], n = p < E[1] ? 0 : p < E[2] ? 1 : 2, q = lin(p, E[n], E[n + 1] - (n === 2 ? 0.02 : 0))
        const bondY = RY + 0.063 + 0.05
        gone = PICK.slice(0, n + 1); at = PICK[Math.min(2, n + (q > 0.6 ? 1 : 0))]; bonded = n
        sx = n ? lerp(spotX(n - 1), spotX(n), seg(q, 0, 0.14)) : spotX(0)
        table = pickAt(PICK[n]); if (q > 0.62 && n < 2) table = mix(pickAt(PICK[n]), pickAt(PICK[n + 1]), seg(q, 0.66, 0.84))
        const pick = n ? seg(q, 0.02, 0.15) * (1 - seg(q, 0.2, 0.34)) : 0, y0 = TOP + 0.05, go = n ? seg(q, 0.32, 0.55) : seg(q, 0.02, 0.32), ph = seg(q, 0.56, 0.7) * (1 - seg(q, 0.82, 0.92)), back = seg(q, 0.9, 1)
        eject = n ? pulse(q, 0.08, 0.32, 0.05) : 0
        hx = lerp(PX, BX, go) + (PX - BX) * back
        const hy = q < 0.5 ? lerp(1.85, y0, pick) : lerp(1.85, bondY, ph)
        arm.place(hx, hy)
        if (n && q < 0.18) gone = PICK.slice(0, n)
        if (q < 0.79 && (!n || q >= 0.18)) press(hy - 0.05); else if (q >= 0.79) bonded = n + 1
        seen = q > 0.36 && q < 0.6 ? BX : null
        if (n === 2 && q > 0.8) at = -1
      } else {
        gone = PICK; bonded = 3; at = -1; if (beat === 4) arm.place(lerp(PX, -4.55, seg(p, 0, 0.08)), lerp(1.85, 2.1, seg(p, 0, 0.08))); else park(); table = pickAt(PICK[2]); sx = spotX(2)
        if (beat === 4) {
          sx = lerp(spotX(2), OUT, seg(p, 0, 0.1)); stripIn = p >= 0.1 ? 1 : 0
          // 수레가 오븐 앞으로 돌아가 매거진을 밀어 넣는다.
          const a = seg(p, 0.1, 0.17), b = seg(p, 0.17, 0.24), inn = seg(p, 0.25, 0.32), out = seg(p, 0.86, 0.97)
          const path = [lerp(OUT, OUT + 1.0, a) + (OX - 0.09 - OUT - 1.0) * b, lerp(Z, 1.95, a), b * Math.PI / 2]
          cartAt = path; open = p < 0.5 ? seg(p, 0.12, 0.2) * (1 - seg(p, 0.32, 0.38)) : seg(p, 0.8, 0.87)
          magAt = [path[0], lerp(path[1], OZ + 0.05, inn * (1 - out)), path[2]]
          tq = lin(p, 0.36, 0.8); heat = pulse(p, 0.38, 0.82, 0.08)
        } else { sp = 1; tq = 1; cartAt = magAt = [OX - 0.09, 1.95, Math.PI / 2]; open = 1 - seg(p, 0, 0.15) }
      }
      // 웨이퍼
      ringTable.position.x = PX + table.x; ringTable.position.z = Z + table.z
      paintDies(wafer, { gone, diced: true })
      const mk = [at, gone.join('.'), known].join('/'); if (mk !== mapKey) { mapKey = mk; map.redraw(drawMap({ at, done: gone, known, title: known ? '웨이퍼 맵' : '맵 읽기 대기' })) }
      uvb.position.set(PX + table.x, 0, Z + table.z); uv.visible = uvb.visible = beat === 0 && p > 0.08 && p < 0.55
      ej.visible = !uv.visible; ej.position.y = TY - 0.28 + eject * 0.07
      eye.visible = seen !== null; eye.position.set(seen ?? 0, 1.72, Z - 0.14); eye.rotation.x = -0.27
      // 기판
      disp.position.y = RY + 0.08 + (1 - down) * 0.3
      if (sp) { strip.position.set(IX, IY - 0.05, IZ); strip.rotation.y = 0 } else if (stripIn) { const c = Math.cos(magAt[2]); strip.position.set(magAt[0], RY, magAt[1]); strip.rotation.y = c < 1 ? magAt[2] : 0 } else { strip.position.set(sx, RY, Z); strip.rotation.y = 0 }
      for (let i = 0; i < 3; i++) { const k = 2 - i; glue[i].dots.visible = dots > k && bonded <= k; glue[i].pad.visible = chips[i].visible = bonded > k }
      cart.position.set(cartAt[0], 0, cartAt[1]); cart.rotation.y = cartAt[2]
      mag.position.set(magAt[0], CY, magAt[1]); mag.rotation.y = magAt[2]
      // 오븐
      door.rotation.y = -open * 1.9; hotM.emissiveIntensity = heat * 0.9; win.emissiveIntensity = heat * 1.1; glowIn.visible = heat > 0.05
      tw.set(beat === 4 ? 'run' : 'idle'); cc.status(beat < 4 ? 'run' : 'idle')
      const t = Math.round(tq * 60) / 60; if (t !== tk) { tk = t; temp.redraw(drawTemp(t)) }
      // 검사
      const s = beat === 5 ? lerp(-P, P, (1 - Math.cos(lin(p, 0.05, 0.95) * Math.PI * 2)) / 2) : 0
      icam.position.x = iray.position.x = s; iray.visible = beat === 5
    }
    return {
      equipment: {
        'die-bonder': { object: bond, beats: [0, 1, 2, 3], view: { target: [-3.4, 1.45, -0.4], az: 6, el: 33, width: 10.6, height: 4.6 }, label: [-3.0, 3.7, -1.2] },
        'cure-oven': { object: oven, beats: [4], view: { target: [6.4, 1.7, 0.4], az: -20, el: 18, width: 6.6, height: 4.4 }, label: [OX, 4.25, OZ] }
      },
      update
    }
  }
}
