// 와이어 본딩과 플립칩: 칩과 기판을 전기로 잇는 두 갈래 길. 왼쪽은 금속선, 오른쪽은 뒤집은 칩의 범프로 잇는다.
import { DIE, MAT, NOTE, PAL, art, chip3d, chipCut, drawChip, gantry, ringFrame, strip3d, unitCut } from './10-dicing.js'
import { FIELDS } from '../kit/wafer.js'
import { FONT } from '../kit/text.js'
import { lerp, lin, pulse, seg } from '../kit/base.js'

const NW = 20 // 칩 하나의 와이어 수(한 변에 5개)
/** 와이어 i의 칩 패드와 기판 접점 위치. 칩 둘레를 따라 돈다. die는 칩 한 변, out은 접점까지 거리 */
const wireEnds = (i, die, out) => {
  const side = Math.floor(i / 5), t = (i % 5) - 2, k = side === 2 || side === 3 ? -t : t
  const a = [k * 0.17 * die, 0.43 * die], b = [k * 0.21 * die, out]
  // 앞, 오른쪽, 뒤, 왼쪽
  return [a, b].map(([u, v]) => side === 0 ? [u, v] : side === 1 ? [v, -u] : side === 2 ? [u, -v] : [-v, -u])
}

export default {
  id: '12-interconnect',
  view: { target: [0, 1.95, -0.2], az: 0, el: 26, width: 19, height: 6.6 },
  timeline: [{ step: 0, dur: 10 }, { step: 1, dur: 20 }, { step: 2, dur: 18 }, { step: 3, dur: 10 }, { step: 4, dur: 11 }, { step: 5, dur: 12 }],

  inset: {
    title: '칩과 기판의 연결 확대', note: NOTE,
    draw(ctx, W, H, { beat, p, time }) {
      const a = art(ctx, W, H), c = ctx, bw = a.right - 24, x = 24 + bw * 0.1, w = bw * 0.72, y = 114
      const capillary = (px, py) => {
        c.fillStyle = '#f6f3ea'; c.strokeStyle = '#8c8471'; c.lineWidth = 1.2
        c.beginPath(); c.moveTo(px - 2.5, py); c.lineTo(px - 9, py - 26); c.lineTo(px - 9, py - 120); c.lineTo(px + 9, py - 120); c.lineTo(px + 9, py - 26); c.lineTo(px + 2.5, py); c.closePath(); c.fill(); c.stroke()
        a.line([[px, py - 120], [px, py]], PAL.wire, 1.6)
      }
      const xray = (x0, x1, q) => { if (q <= 0 || q >= 1) return; const sx = lerp(x0, x1, q); c.fillStyle = 'rgba(11,111,194,.22)'; c.fillRect(sx - 8, 30, 16, 98); a.line([[sx, 30], [sx, 128]], '#0b6fc2', 2) }
      if (beat < 2) {
        const w0 = beat ? seg(p, 0.06, 0.4) : 0, w1 = beat ? seg(p, 0.54, 0.88) : 0
        const u = unitCut(a, x, y, w, { wire: [w0, w1] })
        if (beat === 0) {
          const [px, py] = u.pt(0, 0), hover = py - 34, down = seg(p, 0.5, 0.66), yy = lerp(hover, py - 3, down), spark = pulse(p, 0.16, 0.36, 0.04), ball = seg(p, 0.22, 0.36), vib = p > 0.68 && p < 0.88 ? Math.sin(time * 60) * 1.2 : 0
          if (p < 0.24) a.line([[px, yy], [px, yy + 8]], PAL.wire, 2)
          if (ball) a.ball(px + vib, yy + lerp(4, 1, down), 5.5 * ball + down * 1.5, PAL.wire, 5.5 * ball - down * 2.5)
          capillary(px + vib, yy)
          a.line([[px - 62, hover + 12], [px - 14, hover + 6]], '#5b6d7b', 4)
          if (spark > 0.1) { c.strokeStyle = '#6a4dff'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(px - 13, hover + 6); for (let i = 1; i < 4; i++) c.lineTo(px - 13 + i * 4, hover + 6 + Math.sin(time * 40 + i * 2) * 5); c.stroke(); a.text('전기 불꽃', px - 70, hover - 4, { color: '#5b2fd6', align: 'center' }) }
          if (p > 0.68 && p < 0.9) { for (const s of [-1, 1]) a.line([[px + s * 14, py - 8], [px + s * 19, py - 3], [px + s * 14, py + 2]], PAL.hot, 2); a.text('열 + 힘 + 초음파', px + 24, py - 26, { color: '#b5371a' }) }
          if (p > 0.92) a.text('첫 번째 접합 ✓', px + 24, py - 26, { color: PAL.good })
        } else {
          const s = p < 0.47 ? 0 : 1, q = s ? w1 : w0, lift = s ? seg(p, 0.92, 1) * 30 : seg(p, 0.41, 0.46) * 30
          const [px, py] = u.pt(s, Math.max(q, 0.001)); if (p > 0.03) capillary(px, py - 1 - lift)
          if (w0 === 1) a.text('스티치', x - 4, y - 16, { color: '#8a5a14' })
          if (p > 0.93) a.pill('전기로 연결됨', u.cx + u.cw / 2 + 8, 40)
        }
        a.tag('금속선(와이어)', beat && w1 > 0.4 ? u.pt(1, 0.3)[0] : beat && w0 > 0.3 ? u.pt(0, 0.25)[0] : u.pt(0, 0)[0], beat && w1 > 0.4 ? u.pt(1, 0.3)[1] : beat && w0 > 0.3 ? u.pt(0, 0.25)[1] : 12)
        a.tag('칩 패드', u.cx + u.cw - 10, u.top + 2); a.tag('칩(다이)', u.cx + u.cw - 6, y - 13); a.tag('접착제(굳음)', u.cx + u.cw - 14, y - 3); a.tag('기판 접점', x + w * 0.9 - 4, y + 1); a.tag('기판', x + w - 5, y + 9)
      } else if (beat < 5) {
        const gap0 = 13, gap = beat === 2 ? gap0 : beat === 3 ? lerp(gap0, 9, seg(p, 0.35, 0.65)) : 9
        const land = beat === 2 ? seg(p, 0.5, 0.92) : 1
        if (land < 1) {
          const u = unitCut(a, x, y, w, { chip: false }), k = seg(p, 0.12, 0.4), cy = lerp(46, y - gap0 - 9, land), mx = u.cx + u.cw / 2
          if (k === 1) for (let i = 0; i < 6; i++) { const bx = u.cx + u.cw * (i + 0.5) / 6; a.line([[bx, cy + 18], [bx, y - 2]], '#0b6fc2', 1.2, [3, 4]) }
          c.save(); c.translate(mx, cy); { const f = Math.cos(Math.PI * k); c.scale(1, Math.abs(f) < 0.04 ? 0.04 : f) }
          for (let i = 0; i < 6; i++) a.ball(-u.cw / 2 + u.cw * (i + 0.5) / 6, -9 - gap0 / 2, gap0 * 0.55, PAL.solder)
          chipCut(a, -u.cw / 2, 9, u.cw, 13, { d: 0, pads: 0 })
          c.restore()
          if (k > 0 && k < 1) a.text('뒤집기', mx + u.cw / 2 + 12, cy, { color: '#5b2fd6' })
          for (let i = 0; i < 6; i++) { c.fillStyle = PAL.copper; c.fillRect(u.cx + u.cw * (i + 0.5) / 6 - 8, y, 16, 3) }
          if (k === 0 || k === 1) a.tag(k > 0.5 ? '회로 면(아래쪽)' : '회로 면(위쪽)', mx + u.cw / 2 - 6, cy + (k > 0.5 ? 7 : -7)); if (k === 0 || k === 1) a.tag('범프', mx + u.cw * 0.417, cy + (k > 0.5 ? 16 : -16)); a.tag('기판 패드', u.cx + u.cw * 0.917, y + 1)
        } else {
          const under = beat === 4 ? seg(p, 0.2, 0.78) : 0, u = unitCut(a, x, y, w, { flip: true, gap, under }), h = beat === 3 ? pulse(p, 0.12, 0.76, 0.08) : 0, mx = u.cx + u.cw / 2 + 8
          if (h > 0.2) { a.heat(x, 143, w, time, 9); a.slab(mx - u.cw * 0.36, u.top - 22, u.cw * 0.72, 18, '#b9543a', { d: 14 }); for (const s of [-1, 1]) a.arrow(mx + s * 40, u.top - 52, mx + s * 40, u.top - 34, '#b5371a', 2.6); a.text('열 + 누르는 힘', mx, u.top - 13, { align: 'center', color: '#fff' }) }
          if (beat === 3 && p > 0.82) a.pill('고정 + 전기 연결 ✓', mx, 44)
          if (beat === 4) {
            const n = pulse(p, 0.1, 0.84, 0.06), nx = u.cx - 12, ny = y - 8 - (1 - n) * 24
            a.line([[nx, ny], [nx - 16, ny - 34]], '#5b6d7b', 3.5); a.line([[nx - 16, ny - 34], [nx - 30, ny - 64]], PAL.under, 13)
            if (under > 0 && under < 1) a.arrow(u.cx + 30, u.top - 26, u.cx + 90, u.top - 26, '#2f86c4', 2.4)
            if (p > 0.88) a.pill('틈이 채워짐 ✓', mx, 44)
          }
          a.tag('실리콘(뒷면)', u.cx + u.cw - 6, u.top + 6); a.tag('회로 면(아래쪽)', u.cx + u.cw - 12, y - gap - 2); a.tag(beat === 4 ? '언더필' : '범프', u.cx + u.cw * 0.917 + (beat === 4 ? 12 : 0), y - gap / 2)
        }
        a.tag('기판', x + w - 5, y + 9)
      } else {
        const hw = (a.w - 88) / 2, x1 = 16, x2 = x1 + hw + 34, q1 = lin(p, 0.05, 0.4), q2 = lin(p, 0.45, 0.85)
        const u1 = unitCut(a, x1, y, hw, {}), u2 = unitCut(a, x2, y, hw, { flip: true })
        a.text('와이어: 눈(카메라)에 보임', x1, 11); a.text('범프: 칩 아래라 X선으로 봄', x2, 11)
        if (q1 > 0 && q1 < 1) { const sx = lerp(x1 + 20, x1 + hw - 20, q1); a.slab(sx - 12, 26, 24, 14, '#33424f', { d: 6 }); c.fillStyle = 'rgba(30,167,255,.25)'; c.beginPath(); c.moveTo(sx - 5, 40); c.lineTo(sx + 5, 40); c.lineTo(sx + 26, y); c.lineTo(sx - 26, y); c.fill() }
        xray(u2.cx - 6, u2.cx + u2.cw + 12, q2)
        if (p > 0.42) a.pill('루프 모양 ✓', u1.cx + u1.cw / 2 + 8, 36)
        if (p > 0.87) a.pill('빠진 범프 없음 ✓', u2.cx + u2.cw / 2 + 8, 42)
      }
      a.done()
    }
  },

  build({ THREE, kit, group: root }) {
    const { M, box, cyl, group, glow } = kit
    const V = (x, y, z) => new THREE.Vector3(x, y, z)
    // ================= 와이어 본더 =================
    const WX = -5.15, WZ = 0.35, CH = 0.95, P = 1.75, OUT = CH / 2 + P * 0.13, SY = 1.1
    const wb = group([], { x: WX }), body = kit.cover({ w: 6.2, h: 1.02, d: 3.7, deck: 0.92, back: 'none', left: 'none', right: 'none', top: 'none', tower: false, accent: M.amber })
    body.children.slice(4).forEach(o => { o.visible = false }) // 덮개 없이 책상 모양으로 쓴다.
    body.position.z = -0.35; wb.add(body)
    const hotRail = new THREE.MeshStandardMaterial({ color: 0xa4513a, roughness: 0.5, emissive: 0xff4a18, emissiveIntensity: 0.18 })
    for (const s of [-1, 1]) wb.add(box(6.0, 0.24, 0.1, M.steel, { y: 0.92, z: WZ + s * 0.86 }))
    wb.add(box(2.0, 0.17, 1.6, hotRail, { y: 0.92, z: WZ }), box(5.9, 0.12, 1.5, M.dark, { y: 0.92, z: WZ }))
    const strip = strip3d({ n: 3, pitch: P, w: 1.6, die: CH, reach: 0.13 }); strip.position.set(0, SY, WZ); wb.add(strip)
    const TOP = 0.04 + 0.03 + 0.08 // 기판 밑에서 칩 윗면까지
    const curves = Array.from({ length: NW }, (_, i) => {
      const [[ax, az], [bx, bz]] = wireEnds(i, CH, OUT)
      return new THREE.CubicBezierCurve3(V(ax, TOP, az), V(ax, TOP + 0.3, az), V(lerp(ax, bx, 0.55), TOP + 0.3, lerp(az, bz, 0.55)), V(bx, 0.05, bz))
    })
    const SEG = 18, RAD = 5
    const tubes = curves.map(q => new THREE.TubeGeometry(q, SEG, 0.0105, RAD))
    const wires = []
    for (const i of [-1, 0, 1]) {
      strip.add(box(CH + 0.05, 0.03, CH + 0.05, MAT.glue, { x: i * P, y: 0.042 }))
      const ch = chip3d(CH, 0.08); ch.position.set(i * P, 0.07, 0); strip.add(ch)
      if (i < 0) continue // 기판은 오른쪽 자리부터 왼쪽으로 처리한다.
      tubes.forEach((g, k) => {
        const m = new THREE.Mesh(i ? g : g.clone(), MAT.gold); m.position.x = i * P; strip.add(m)
        const [ax, az] = wireEnds(k, CH, OUT)[0], b = cyl(0.026, 0.03, 0.022, MAT.gold, { x: i * P + ax, y: TOP, z: az, seg: 12 }); strip.add(b)
        if (!i) wires.push({ m, b })
      })
    }
    // 헤드: 뒤쪽 이송대, 수평 팔, 캐필러리, 실패
    wb.add(box(3.2, 0.2, 1.1, M.white, { y: 0.92, z: -1.55, r: 0.03 }), box(3.0, 0.05, 0.1, M.chrome, { y: 1.12, z: -1.3 }), box(3.0, 0.05, 0.1, M.chrome, { y: 1.12, z: -1.8 }))
    const head = group(), lift = group(), ceramic = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.3 })
    const ZB = -1.75 // 캐필러리에서 헤드 몸통까지
    head.add(box(0.9, 0.12, 0.95, M.blue, { y: 1.17, z: ZB }), box(0.62, 1.1, 0.7, M.white, { y: 1.28, z: ZB, r: 0.05 }), box(0.2, 1.0, 0.2, M.white, { y: 2.3, z: ZB }), box(0.12, 0.1, 1.85, M.white, { y: 3.12, z: ZB / 2 }))
    const spool = cyl(0.2, 0.2, 0.26, MAT.gold, { seg: 30 }); spool.rotation.z = Math.PI / 2; spool.position.set(0, 2.95, 0)
    for (const s of [-1, 1]) { const f = cyl(0.25, 0.25, 0.03, M.white, { seg: 30 }); f.rotation.z = Math.PI / 2; f.position.set(s * 0.145, 2.95, 0); head.add(f) }
    head.add(spool)
    // 헤드에 붙은 카메라와 불꽃 전극
    head.add(box(0.24, 0.4, 0.26, M.dark, { x: -0.62, y: 2.28, z: -0.5, r: 0.03 }), cyl(0.09, 0.07, 0.16, M.chrome, { x: -0.62, y: 2.13, z: -0.5 }), box(0.1, 0.1, 1.2, M.white, { x: -0.5, y: 2.5, z: -1.1 }))
    const HOV = SY + TOP + 0.42, eTip = box(0.36, 0.025, 0.025, M.copper, { x: 0.27, y: HOV - 0.1 }); head.add(eTip, box(0.03, 0.03, 1.4, M.copper, { x: 0.45, y: HOV - 0.1, z: -0.7 }))
    lift.add(cyl(0.05, 0.009, 0.17, ceramic, { seg: 18 }), cyl(0.05, 0.05, 0.3, ceramic, { y: 0.17, seg: 18 }), box(0.12, 0.08, 0.16, M.steel, { y: 0.34 }), box(0.1, 0.09, 1.45, M.steel, { y: 0.335, z: -0.72 }))
    const thread = cyl(0.008, 0.008, 1, MAT.gold, { seg: 6 }), ball = kit.sphere(0.034, MAT.gold)
    head.add(lift, thread, ball)
    const spark = group([kit.sphere(0.07, glow(0xa79bff, 0.9), { shadow: false }), kit.sphere(0.14, glow(0x7d6bff, 0.35), { shadow: false })], { x: 0.05, y: HOV - 0.07 }); head.add(spark)
    wb.add(head)
    const drawTop = n => (c, w, h) => {
      c.fillStyle = PAL.sub; c.fillRect(0, 0, w, h); const s = h * 0.44; c.save(); c.translate(w / 2, h * 0.46); drawChip(c, 0, 0, s)
      c.strokeStyle = '#ffcf40'; c.lineWidth = 3.5; c.beginPath(); for (let i = 0; i < n; i++) { const [[ax, az], [bx, bz]] = wireEnds(i, s, s * 0.76); c.moveTo(ax, az); c.lineTo(bx, bz) } c.stroke(); c.restore()
      c.fillStyle = '#0f1a23'; c.fillRect(0, h * 0.87, w, h * 0.13); c.fillStyle = '#d5e2ea'; c.font = `700 ${h * 0.085}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`와이어 ${n} / ${NW}`, w / 2, h * 0.94)
    }
    const mon = kit.screen(1.3, 1.1, drawTop(0), { px: 360 }); mon.position.set(-2.15, 2.5, -1.62); let mk = 0
    wb.add(box(1.42, 1.22, 0.1, M.black, { x: -2.15, y: 1.89, z: -1.69, r: 0.03 }), box(0.14, 1.0, 0.12, M.dark, { x: -2.15, y: 0.92, z: -1.74 }), mon)
    const lampW = kit.signalTower(); lampW.position.set(2.8, 0.92, -1.9); wb.add(lampW)
    root.add(wb)

    // ================= 플립칩 본더 =================
    const FX = 4.75, Z = -0.3, TY = 1.2, R = 1.0, C2 = DIE * R, PC = 2.42, ARM = 0.82, PV = PC + ARM + 0.02, HX = PV + ARM, BX = 6.75, P2 = 1.0, HB = 0.05
    const fc = group(), cv = kit.cover({ w: 7.9, h: 3.0, d: 3.9, deck: 0.85, front: 'glass', left: 'glass', right: 'glass', top: 'none', accent: M.teal })
    cv.position.set(FX, 0, -0.4); fc.add(cv)
    const wafer = kit.wafer({ r: R, px: 480 }), WXC = PC - FIELDS[2][0] * R, WZC = Z - FIELDS[2][1] * R, frame = ringFrame(R * 0.93)
    wafer.position.set(WXC, TY, WZC); wafer.scale.y = 1.1; frame.position.set(WXC, TY - 0.005, WZC)
    fc.add(wafer, frame, cyl(1.42, 1.42, 0.16, M.white, { x: WXC, y: TY - 0.19, z: WZC, seg: 48 }), cyl(0.6, 0.75, 0.2, M.dark, { x: WXC, y: 0.85, z: WZC }))
    const paintBumps = gone => wafer.draw(c => {
      c.fillStyle = PAL.dicing; c.fillRect(-1, -1, 2, 2)
      FIELDS.forEach(([x, y], i) => { if (i === 2 && gone) return; drawChip(c, x, y, DIE); c.fillStyle = '#eef3f6'; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { c.beginPath(); c.arc(x + (a - 1.5) * DIE * 0.22, y + (b - 1.5) * DIE * 0.22, DIE * 0.062, 0, 7); c.fill() } })
    }, String(gone))
    // 범프 달린 칩. 원점은 칩 두께의 가운데, 범프는 +y 쪽이다.
    const bumpGeo = new THREE.SphereGeometry(0.03, 12, 8)
    const bumpChip = () => {
      const g = group(), ch = chip3d(C2, HB), bumps = new THREE.InstancedMesh(bumpGeo, MAT.solder, 16), m = new THREE.Matrix4()
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) bumps.setMatrixAt(a * 4 + b, m.makeTranslation((a - 1.5) * C2 * 0.22, 0, (b - 1.5) * C2 * 0.22))
      ch.position.y = -HB / 2; bumps.position.y = HB / 2 + 0.02; bumps.frustumCulled = false
      g.add(ch, bumps); g.bumps = bumps
      return g
    }
    const chip = bumpChip(); fc.add(chip)
    // 반 바퀴 도는 짧은 팔
    const flip = group([cyl(0.09, 0.09, 0.3, M.dark, { y: -0.15 }), box(ARM, 0.05, 0.13, M.blue, { x: -ARM / 2, y: -0.025 }), box(0.22, 0.05, 0.22, M.black, { x: -ARM, y: -0.025 })], { x: PV, z: Z })
    flip.children[0].rotation.x = Math.PI / 2; flip.children[0].position.y = 0
    fc.add(flip, box(0.26, 0.85, 0.26, M.white, { x: PV, y: 0.85, z: Z - 0.42, r: 0.03 }))
    // 기판
    const RY = 1.12, sub = strip3d({ n: 3, pitch: P2, die: C2, w: 1.0 }); sub.position.set(BX, RY, Z); fc.add(sub)
    for (const s of [-1, 1]) fc.add(box(3.5, 0.2, 0.07, M.steel, { x: BX, y: RY - 0.17, z: Z + s * 0.54 }))
    fc.add(box(3.3, 0.26, 0.9, M.grey, { x: BX, y: 0.85, z: Z }))
    const underM = new THREE.MeshStandardMaterial({ color: 0x8fd0ea, transparent: true, opacity: 0.85, roughness: 0.2 })
    const done = bumpChip(); done.rotation.z = Math.PI; done.position.set(BX + P2, RY + 0.045 + 0.036 + HB / 2, Z); fc.add(done, box(C2 + 0.12, 0.045, C2 + 0.12, underM, { x: BX + P2, y: RY + 0.045, z: Z }))
    const under = box(1, 0.045, C2 + 0.12, underM, { x: BX, y: RY + 0.045, z: Z }); fc.add(under)
    // 본드 헤드
    const hotHead = new THREE.MeshStandardMaterial({ color: 0x47545f, roughness: 0.4, emissive: 0xff4a18, emissiveIntensity: 0 })
    const bond = gantry({ x0: 3.4, x1: 8.4, y: 2.9, z: Z, bz: 1.5, pad: 0.34, lift: 0.5 }); bond.head.add(box(0.5, 0.36, 0.5, M.white, { y: 0.12, r: 0.03 }), box(0.46, 0.05, 0.46, hotHead, { y: 0.07 })); fc.add(bond)
    // 위아래를 함께 보는 카메라
    const cam = group([box(0.34, 0.2, 0.5, M.dark, { r: 0.03 }), cyl(0.09, 0.09, 0.05, M.chrome, { y: 0.2, z: 0.1 }), cyl(0.09, 0.09, 0.05, M.chrome, { y: -0.05, z: 0.1 }), box(0.12, 0.1, 1.2, M.white, { y: 0.05, z: -0.8 })], { x: BX, y: 1.62 })
    const eyes = group([cyl(0.12, 0.03, 0.26, glow(0x1ea7ff, 0.4), { y: 0.25, z: 0.1, shadow: false }), cyl(0.03, 0.12, 0.34, glow(0x1ea7ff, 0.4), { y: -0.39, z: 0.1, shadow: false })]); cam.add(eyes); fc.add(cam, box(0.3, 0.75, 0.3, M.white, { x: BX, y: 0.85, z: -1.98 }))
    // 언더필 주입기
    const disp = group([cyl(0.02, 0.012, 0.2, M.steel, { seg: 8 }), cyl(0.08, 0.02, 0.09, M.white, { y: 0.2 }), cyl(0.08, 0.08, 0.42, underM, { y: 0.29 }), cyl(0.1, 0.1, 0.06, M.blue, { y: 0.71 }), box(0.1, 0.1, 1.0, M.white, { y: 0.5, z: -0.6 })]); fc.add(disp)
    root.add(fc)

    // ================= 연결 검사 =================
    const XX = -0.65, ins = group([box(1.7, 0.95, 1.6, M.white, { r: 0.04 }), box(1.71, 0.07, 1.61, M.teal, { y: 0.72, shadow: false }), box(1.5, 0.03, 1.4, M.grey, { y: 0.94 })], { x: XX, z: -1.35 })
    const xs = group([cyl(0.18, 0.12, 0.34, M.dark, { y: 1.98 }), cyl(0.05, 0.3, 0.66, glow(0x5fd0ff, 0.3), { y: 1.32, shadow: false })])
    const smp = strip3d({ n: 1, pitch: P2, die: C2, w: 1.0 }), smpC = bumpChip(); smpC.rotation.z = Math.PI; smpC.position.y = 0.045 + 0.036 + HB / 2; smp.add(smpC); smp.position.set(0, 1.2, 0.1)
    ins.add(xs, smp, box(1.1, 0.24, 1.1, M.dark, { y: 0.96, z: 0.1 }), box(0.14, 2.4, 0.14, M.white, { x: -0.72, y: 0.94, z: -0.6 }), box(0.14, 2.4, 0.14, M.white, { x: 0.72, y: 0.94, z: -0.6 }), box(0.9, 0.1, 0.1, M.white, { y: 2.32, z: -0.3 }), box(1.58, 0.1, 0.1, M.white, { y: 2.32, z: -0.6 }), box(0.1, 0.1, 0.65, M.white, { y: 2.3, z: -0.3 }))
    const drawX = (k, ok) => (c, w, h) => {
      c.fillStyle = '#1a242c'; c.fillRect(0, 0, w, h); c.fillStyle = '#56636d'; c.fillRect(w * 0.2, h * 0.06, w * 0.6, h * 0.72)
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { if ((a + 0.5) / 4 > k) continue; c.fillStyle = '#0a0f13'; c.beginPath(); c.arc(w * (0.29 + a * 0.14), h * (0.16 + b * 0.175), h * 0.055, 0, 7); c.fill() }
      if (k > 0 && k < 1) { c.fillStyle = '#5fd0ff'; c.fillRect(w * (0.2 + 0.6 * k), h * 0.03, 4, h * 0.78) }
      c.fillStyle = ok ? '#49e29b' : '#d5e2ea'; c.font = `700 ${h * 0.12}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ok ? '접합 정상 ✓' : 'X선 검사', w / 2, h * 0.9)
    }
    const xm = kit.screen(1.34, 0.95, drawX(0, false), { px: 380 }); xm.position.set(0, 2.98, -0.5); let xk = '0'
    ins.add(box(1.46, 1.07, 0.08, M.black, { y: 2.44, z: -0.56, r: 0.03 }), xm); root.add(ins)

    const tip = V(0, 0, 0)
    const update = ({ beat, p, time }) => {
      // ---- 와이어 본더 ---- tip은 가운데 칩 좌표(y는 기판 밑면 기준)
      let n = 0, part = 0, ballOn = 0, sp = 0
      const hov = (i, k) => { const q = curves[i]; return tip.set(q.v0.x, TOP + 0.02 + 0.4 * (1 - k), q.v0.z) }
      if (beat === 0) {
        hov(0, seg(p, 0.48, 0.64)); sp = pulse(p, 0.16, 0.38, 0.04); ballOn = seg(p, 0.22, 0.38)
        if (p > 0.68 && p < 0.9) tip.x += Math.sin(time * 70) * 0.006
      } else if (beat === 1) {
        // 첫 와이어는 천천히, 나머지는 점점 빠르게
        let i, f
        if (p < 0.3) { i = 0; f = 0.2 + lin(p, 0, 0.3) * 0.8 } else { const s = lin(p, 0.3, 0.97) * (NW - 1); i = Math.min(NW - 1, 1 + Math.floor(s)); f = Math.min(1, s - (i - 1)) }
        n = i
        if (f < 0.2) { const prev = curves[i - 1].v3, a = seg(f, 0, 0.12); hov(i, seg(f, 0.12, 0.2)); tip.x = lerp(prev.x, tip.x, a); tip.z = lerp(prev.z, tip.z, a); ballOn = 1 } else {
          part = seg(f, 0.2, 0.82); curves[i].getPoint(part, tip); tip.y += 0.012 + seg(f, 0.88, 1) * 0.4
          if (f >= 0.999 && i === NW - 1) n = NW
        }
      } else { n = NW; curves[NW - 1].getPoint(1, tip); tip.y = TOP + 0.45 }
      wires.forEach(({ m, b }, i) => {
        const k = i < n ? 1 : i === n && beat === 1 ? part : 0
        m.visible = k > 0; m.geometry.setDrawRange(0, Math.ceil(k * SEG) * RAD * 6); b.visible = k > 0
      })
      head.position.set(tip.x, 0, WZ + tip.z); lift.position.y = SY + tip.y
      thread.position.y = (SY + tip.y + 0.45 + 2.76) / 2; thread.scale.y = 2.76 - (SY + tip.y + 0.45)
      ball.visible = ballOn > 0; ball.scale.setScalar(Math.max(ballOn, 0.01)); ball.position.y = SY + tip.y + 0.005
      spark.visible = sp > 0.1; spark.scale.setScalar(0.7 + 0.5 * Math.abs(Math.sin(time * 31)))
      hotRail.emissiveIntensity = beat < 2 ? 0.45 : 0.1
      if (n !== mk) { mk = n; mon.redraw(drawTop(n)) }
      lampW.set(beat < 2 ? 'run' : 'idle')

      // ---- 플립칩 본더 ----
      const b2 = beat === 2, after = beat > 2, topY = TY + 0.0385 + HB // 테이프 위 칩의 윗면(범프 아래)
      const dip = b2 ? pulse(p, 0.04, 0.19, 0.055) : 0, turn = b2 ? seg(p, 0.2, 0.38) * (1 - seg(p, 0.54, 0.66)) : 0
      const pivY = topY + 0.07 + (1 - dip) * 0.22 + 0.12 * Math.sin(turn * Math.PI)
      flip.position.y = pivY; flip.rotation.z = -Math.PI * turn
      const taken = after || (b2 && p > 0.12)
      paintBumps(taken); chip.visible = taken
      const squash = after ? (beat === 3 ? seg(p, 0.35, 0.6) : 1) : 0, seat = RY + 0.045 + 0.05 - squash * 0.014 + HB / 2 // 놓인 칩의 가운데 높이
      const handY = pivY + 0.025 + 0.04 + HB / 2
      const grab = b2 ? seg(p, 0.4, 0.48) : 1, go = b2 ? seg(p, 0.55, 0.67) : 1, low = b2 ? seg(p, 0.86, 0.98) : 1
      let hx = HX, hy = 2.05
      if (b2) { hx = lerp(HX, BX, go); hy = p < 0.5 ? lerp(2.05, handY + HB / 2, grab) : p < 0.67 ? lerp(handY + HB / 2, 2.05, seg(p, 0.5, 0.55)) : lerp(2.05, seat + HB / 2, low) } else if (after) { const up = beat === 3 ? seg(p, 0.8, 0.95) : 1; hx = lerp(BX, HX, beat === 3 ? 0 : seg(p, 0, 0.12)); hy = lerp(seat + HB / 2, 2.05, up); if (beat > 4) hx = HX }
      bond.place(hx, hy)
      if (b2 && p < 0.485) { chip.position.set(PV - ARM * Math.cos(Math.PI * turn) - (0.065 + HB / 2) * Math.sin(Math.PI * turn), pivY + ARM * Math.sin(Math.PI * turn) - (0.065 + HB / 2) * Math.cos(Math.PI * turn), Z); chip.rotation.z = -Math.PI * turn } else { chip.rotation.z = Math.PI; chip.position.set(b2 ? hx : BX, b2 ? hy - HB / 2 : seat, Z) }
      chip.bumps.scale.set(1 + squash * 0.25, 1 - squash * 0.35, 1 + squash * 0.25)
      const look = b2 ? pulse(p, 0.67, 0.86, 0.05) : 0; cam.position.z = lerp(-1.5, Z - 0.1, look); eyes.visible = look > 0.97
      hotHead.emissiveIntensity = beat === 3 ? pulse(p, 0.15, 0.78, 0.08) * 1.3 : 0
      const uf = beat === 4 ? seg(p, 0.22, 0.75) : beat > 4 ? 1 : 0, W2 = C2 + 0.12
      under.visible = uf > 0; under.scale.x = W2 * Math.max(uf, 0.01); under.position.x = BX - W2 / 2 + under.scale.x / 2
      const dn = beat === 4 ? pulse(p, 0.08, 0.86, 0.08) : 0; disp.position.set(BX - C2 / 2 - 0.05, RY + 0.08 + (1 - dn) * 0.75, lerp(-1.25, Z, dn) + (beat === 4 && dn > 0.95 ? Math.sin(time * 1.6) * 0.14 : 0))
      cv.status(beat > 1 && beat < 5 ? 'run' : 'idle')
      // ---- 검사 ----
      const k = beat === 5 ? lin(p, 0.15, 0.75) : 0; xs.children[1].visible = beat === 5; xs.position.x = beat === 5 ? lerp(-0.2, 0.2, k) : 0; xs.position.z = 0.1
      const key = `${Math.round(k * 40)},${k === 1}`; if (key !== xk) { xk = key; xm.redraw(drawX(Math.round(k * 40) / 40, k === 1)) }
    }
    return {
      equipment: {
        'wire-bonder': { object: wb, beats: [0, 1], view: { target: [WX, 1.65, 0.1], az: -24, el: 30, width: 4.6, height: 3.0 }, label: [WX, 3.65, -0.9] },
        'flip-chip-bonder': { object: fc, beats: [2, 3, 4], view: { target: [FX + 0.15, 1.45, -0.3], az: 10, el: 30, width: 7.6, height: 3.9 }, label: [FX, 3.65, -1.2] }
      },
      update
    }
  }
}
