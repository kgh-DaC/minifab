// 몰딩과 패키지 마감: 수지로 감싸기 → 후경화 → 마킹 → 솔더볼 → 낱개 절단 → 검사. 앞쪽 스트립 한 줄을 끝까지 따라간다.
import { MAT, NOTE, PAL, TILT, art, chip3d, gantry, strip3d, unitCut } from './10-dicing.js'
import { FONT } from '../kit/text.js'
import { lerp, lin, pulse, seg } from '../kit/base.js'

const N = 4, P = 0.52, W = 0.7, CAP = 0.45, CAPH = 0.11, CH = 0.25
export const MARK = ['MINIFAB', 'A15-2612']

/** 완성된 패키지의 확대 그림. y는 기판 윗면. fill: 수지가 찬 정도, cut: 잘라 본 면을 보일지, mark: 마킹 진행, balls: 솔더볼 크기 */
export function pkgCut(a, x, y, w, { fill = 1, cut = true, mark = 1, balls = 1, tone = PAL.emc, d = 30, bare = true } = {}) {
  const c = a.c, h = 46, ex = x + 7, ew = (w - 14) * fill
  unitCut(a, x, y, w, { balls, chip: bare && fill < 1, d })
  if (fill <= 0) return
  a.slab(ex, y - h, ew, h, tone, { d })
  if (cut) { c.save(); c.beginPath(); c.rect(ex, y - h, ew, h + 13); c.clip(); unitCut(a, x, y, w, { flat: true, d: 0 }); c.restore() }
  if (mark > 0) {
    c.save(); c.beginPath(); c.rect(ex, y - h - d, (w - 14 + d) * mark, d); c.clip()
    c.transform(1, 0, -1 / TILT, 1, ex + (w - 14) / 2 + d / 2, y - h - d * TILT / 2)
    c.font = `700 ${d * 0.42}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#eef2f5'; c.fillText(MARK.join('  '), 0, 0.5); c.restore()
  }
  return { top: y - h, ex, ew }
}
/** 뒤집어 볼 쪽이 위로 온 모습. y는 수지 바닥 */
function pkgInv(a, x, y, w, { cut = true, balls = [], melt = 0, flux = 0, d = 30 }) {
  const c = a.c, h = 46, top = y - h - 12
  a.slab(x + 7, y - h, w - 14, h, PAL.emc, { d })
  if (cut) { c.save(); c.beginPath(); c.rect(x + 7, y - h, w - 14, h); c.clip(); c.translate(0, 2 * (y - h)); c.scale(1, -1); unitCut(a, x, y - h, w, { flat: true, d: 0 }); c.restore() }
  a.slab(x, top, w, 12, PAL.sub, { d })
  for (let i = 0; i < 6; i++) {
    const bx = x + w * (i + 0.5) / 6
    c.fillStyle = PAL.copper; c.fillRect(bx - 8, top, 16, 3)
    if (flux > i / 6) a.ball(bx, top - 1, 6, '#e9d27a', 2)
    const b = balls[i]; if (b !== undefined) a.ball(bx, top - 7 + melt - b, 7 + melt * 0.6, PAL.solder, 7 - melt)
  }
  return top
}

let markMats
/** 낱개 패키지 3D. 기판 밑면이 y=0이다. s는 몰딩 한 변. 14에서도 쓴다. */
export function package3d(kit, { s = CAP, balls = true } = {}) {
  const { box, group } = kit, k = s / CAP
  const top = kit.sign(MARK[0], { w: s * 0.86, h: s * 0.3, bg: null, px: 128 }); top.rotation.x = -Math.PI / 2; top.position.set(0, 0.042 + CAPH * k, 0)
  markMats ??= top.material; top.material = markMats
  const g = group([box(P * k, 0.04 * k, P * k, MAT.sub), box(s, CAPH * k, s, MAT.emc, { y: 0.04 * k }), top]); top.position.y = (0.04 + CAPH) * k + 0.004
  if (balls) for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) g.add(kit.sphere(0.03 * k, MAT.solder, { x: u * 0.16 * k, y: -0.018 * k, z: v * 0.16 * k, shadow: false }))
  return g
}

export default {
  id: '13-molding',
  view: { target: [-0.2, 1.95, -0.3], az: 0, el: 26, width: 20, height: 6.8 },
  timeline: [{ step: 0, dur: 20 }, { step: 1, dur: 11 }, { step: 2, dur: 10 }, { step: 3, dur: 20 }, { step: 4, dur: 18 }, { step: 5, dur: 13 }],

  inset: {
    title: '패키지 옆면 확대', note: `${NOTE} · 와이어 본딩 제품 기준`,
    draw(ctx, W0, H, { beat, p, time }) {
      const a = art(ctx, W0, H), c = ctx, bw = a.right - 34, x = 14, w = bw / 2, y = 108, x2 = x + w
      const caps = dx => { a.text('잘라 본 면', x + 4, 136, { color: PAL.sub2 }); a.text('겉모습', x2 + dx + 12, 136, { color: PAL.sub2 }) }
      if (beat === 0) {
        const die = seg(p, 0.15, 0.27) * (1 - seg(p, 0.75, 0.87)), f = lin(p, 0.33, 0.62) * 2
        pkgCut(a, x, y, w, { fill: Math.min(1, f), balls: 0, mark: 0 }); pkgCut(a, x2, y, w, { fill: Math.max(0, f - 1), balls: 0, mark: 0, cut: false })
        // 위 금형: 칸 두 개가 파인 판
        if (die > 0) {
          const dy = -(1 - die) * 64, t = y - 46 + dy
          c.fillStyle = 'rgba(122,138,152,.62)'; c.strokeStyle = '#4c5b67'; c.lineWidth = 1.5
          c.beginPath(); c.moveTo(x - 10, y + dy); c.lineTo(x - 10, t - 17); c.lineTo(x2 + w + 10, t - 17); c.lineTo(x2 + w + 10, y + dy)
          for (const u of [x2, x]) { c.lineTo(u + w - 6, y + dy); c.lineTo(u + w - 6, t); c.lineTo(u + 6, t); c.lineTo(u + 6, y + dy) }
          c.closePath(); c.fill(); c.stroke(); a.text('위 금형', x2, t - 8, { align: 'center', color: '#fff' })
        }
        if (f > 0 && f < 2) { const fx = x + 7 + (f < 1 ? 0 : w) + (w - 14) * (f % 1); a.arrow(fx - 34, y - 24, fx - 6, y - 24, '#fff', 2.4) }
        a.tag(p > 0.33 ? '몰딩 수지(EMC)' : '칩과 와이어', f > 1 ? x2 + (w - 14) * Math.min(1, f - 1) - 2 : x2 + w * 0.74, y - 30)
        a.tag('기판(스트립)', x2 + w - 5, y + 8); if (p > 0.88) caps(0)
      } else if (beat < 3) {
        const cure = beat === 1 ? pulse(p, 0.25, 0.85, 0.1) : 0, m = beat === 2 ? lin(p, 0.12, 0.85) * 2 : 0
        const tone = cure > 0.05 ? `#${[51 + 60 * cure, 60 - 8 * cure, 69 - 22 * cure].map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}` : PAL.emc
        pkgCut(a, x, y, w, { balls: 0, mark: Math.min(1, m), tone }); pkgCut(a, x2, y, w, { balls: 0, cut: false, mark: Math.max(0, m - 1), tone })
        if (cure > 0.2) { a.heat(x + 20, 36, bw - 40, time, 12); a.pill('더 가열해 굳힘', x2, 12, '#b5371a') }
        if (beat === 1 && p > 0.9) a.pill('단단해짐 ✓', x2, 22)
        if (m > 0 && m < 2) { const lx = x + 7 + (m < 1 ? 0 : w) + (w + 10) * (m % 1); a.slab(lx - 13, 2, 26, 16, '#33424f', { d: 6 }); a.line([[lx, 18], [lx - 6, y - 46 - 9]], '#ff3b30', 2.5); a.ball(lx - 6, y - 55, 3.5, '#ffb199'); a.text('레이저', lx + 22, 12, { color: PAL.bad }) }
        a.tag('마킹(제품 정보)'.slice(0, beat === 2 ? 9 : 0) || '몰딩 수지(EMC)', x2 + w - 24, beat === 2 ? y - 55 : y - 26); if (beat === 2) a.tag('몰딩 수지(EMC)', x2 + w - 12, y - 26)
        a.tag('기판(스트립)', x2 + w - 5, y + 8); caps(0)
      } else if (beat === 3) {
        const fl = seg(p, 0.08, 0.2), yb = 128
        if (fl < 1) {
          const f = Math.cos(fl * Math.PI); c.save(); c.translate(0, 90); c.scale(1, Math.max(Math.abs(f), 0.04)); c.translate(0, -90)
          if (f > 0) { pkgCut(a, x, y, w, { balls: 0 }); pkgCut(a, x2, y, w, { balls: 0, cut: false }) } else { pkgInv(a, x, yb, w, {}); pkgInv(a, x2, yb, w, { cut: false }) }
          c.restore(); a.text('뒤집기', x2 - 10, 14, { color: '#5b2fd6' })
        } else {
          const flux = lin(p, 0.22, 0.34) * 2, roll = lin(p, 0.44, 0.6), st = pulse(p, 0.35, 0.68, 0.06), hot = pulse(p, 0.76, 0.96, 0.04), melt = seg(p, 0.8, 0.9) * 2.4
          const fall = i => roll * 13 > i + 0.4 ? Math.max(0, 20 * (1 - (roll * 13 - i - 0.4))) : undefined
          const t = pkgInv(a, x, yb, w, { flux, melt, balls: Array.from({ length: 6 }, (_, i) => fall(i)) }); pkgInv(a, x2, yb, w, { cut: false, flux: flux - 1, melt, balls: Array.from({ length: 6 }, (_, i) => fall(i + 6)) })
          if (st > 0) {
            const sy = t - 14 - (1 - st) * 34
            for (let i = 0; i < 12; i++) { const s0 = x + bw * i / 12; a.slab(s0 - (i ? 0 : 6), sy, bw / 12 / 2 - 9 + (i ? 0 : 6), 4, '#9aa7b2', { d: 0 }); a.slab(s0 + bw / 24 + 9, sy, bw / 24 - 9, 4, '#9aa7b2', { d: 0 }) }
            if (st > 0.95 && roll < 1) for (let i = 0; i < 9; i++) a.ball(x + bw * roll + (i % 5) * 11 - 12, sy - 7 - (i > 4 ? 9 : 0), 6, PAL.solder)
            a.text('구멍 뚫린 판(스텐실)', x + 4, sy - 22)
          }
          if (hot > 0.2) { a.heat(x + 10, 42, bw, time, 12); a.text('리플로우: 녹았다가 둥글게 굳음', x + 4, 14, { color: '#b5371a' }) }
          a.tag(p < 0.44 ? '플럭스' : '솔더볼', x2 + w * 0.917, t - 3)
          a.tag('기판 아랫면', x2 + w - 4, t + 6); a.tag('몰딩 수지(EMC)', x2 + w - 14, yb - 20)
        }
      } else {
        const fl = beat === 4 ? seg(p, 0.02, 0.14) : 1, q = beat === 4 ? lin(p, 0.3, 0.62) : 1, sep = beat === 4 ? seg(p, 0.7, 0.85) * 22 : 22, yy = 100
        if (fl < 1) { const f = Math.cos(fl * Math.PI); c.save(); c.translate(0, 90); c.scale(1, Math.max(Math.abs(f), 0.04)); c.translate(0, -90); if (f > 0) { const o = { balls: [0, 0, 0, 0, 0, 0], melt: 2.4 }; pkgInv(a, x, 128, w, o); pkgInv(a, x2, 128, w, { ...o, cut: false }) } else { pkgCut(a, x, yy, w); pkgCut(a, x2, yy, w, { cut: false }) } c.restore() } else {
          const n = w - 12 // 잘려 나가는 폭을 빼면 조금 좁아진다.
          pkgCut(a, x, yy, n); if (q < 1) a.slab(x + n, yy + 12 * q, 12, 12 * (1 - q), PAL.sub, { d: 30, stroke: false }); pkgCut(a, x2 + sep, yy, n - 6, { cut: false })
          if (beat === 4) {
            const on = pulse(p, 0.18, 0.72, 0.08); if (on > 0) { const by = lerp(-40, yy + 14 - 14 * (1 - q), on); a.slab(x + n + 3, by - 74, 6, 74, PAL.blade, { d: 8 }); if (on > 0.9) { c.fillStyle = PAL.water; for (let i = 0; i < 8; i++) { const g = (time * 1.6 + i * 0.3) % 1; c.beginPath(); c.arc(x + n - 6 + (i % 2) * 24, yy - 40 + g * 40, 1.8, 0, 7); c.fill() } } a.text('절단 날', x + n + 22, 12) }
            if (p > 0.88) { a.pill('낱개 패키지 1', x + n / 2, 12); a.pill('낱개 패키지 2', x2 + sep + n / 2, 12) }
          } else {
            const s = lin(p, 0.1, 0.45), s2 = lin(p, 0.5, 0.8)
            if (s > 0 && s < 1) { const sx = x + n * s; c.fillStyle = 'rgba(95,208,255,.35)'; c.fillRect(sx - 9, 26, 18, 100); a.line([[sx, 26], [sx, 126]], '#0b6fc2', 2); a.text('X선·초음파(표본)', x + 4, 10, { color: '#0b5cad' }) }
            if (s2 > 0 && s2 < 1) { const sx = x2 + sep + n * s2; c.fillStyle = 'rgba(30,167,255,.25)'; c.beginPath(); c.moveTo(sx, 8); c.lineTo(sx + 26, 50); c.lineTo(sx - 26, 50); c.fill(); a.slab(sx - 12, 1, 24, 11, '#33424f', { d: 0 }) }
            if (p > 0.47) a.pill('와이어 쏠림·박리 없음 ✓', x + n / 2 + 8, 14)
            if (p > 0.83) a.pill('마킹·볼 ✓', x2 + sep + n / 2 + 8, 14)
          }
          if (p > 0.2 || beat === 5) caps(sep)
          a.tag('마킹', x2 + sep + n - 34, yy - 54); a.tag('몰딩 수지(EMC)', x2 + sep + n - 16, yy - 26); a.tag('기판', x2 + sep + n - 10, yy + 6); a.tag('솔더볼', x2 + sep + n * 0.9, yy + 19)
        }
      }
      a.done()
    }
  },

  build({ THREE, kit, group: root }) {
    const { M, box, cyl, group, glow } = kit
    const Z = 0.35, ZM = -0.27, ZB = 2 * ZM - Z, RY = 1.05 // Z: 따라가는 앞줄, ZM: 금형 가운데, ZB: 뒷줄
    const PXC = -6.7, MXC = -3.35, BXC = -0.25, TXC = 2.62, SXC = 5.45, TRX = 7.72
    const glassDie = new THREE.MeshStandardMaterial({ color: 0x9db4c4, transparent: true, opacity: 0.3, roughness: 0.2, depthWrite: false })

    // ================= 스트립 두 줄 =================
    const arc = new THREE.TorusGeometry(0.045, 0.006, 5, 10, Math.PI), ballG = new THREE.SphereGeometry(0.028, 12, 8), fluxG = new THREE.CylinderGeometry(0.03, 0.03, 0.006, 10)
    const fluxM = new THREE.MeshStandardMaterial({ color: 0xf0d768, roughness: 0.3 }), hotBall = new THREE.MeshStandardMaterial({ color: 0xdfe6ea, metalness: 0.85, roughness: 0.22, emissive: 0xff5a1a, emissiveIntensity: 0 })
    const marks = Array.from({ length: N }, () => kit.screen(CAP * 0.9, CAP * 0.62, () => {}, { px: 128 })), markKey = Array(N).fill('')
    const drawMark = k => (c, w, h) => { c.save(); c.beginPath(); c.rect(0, 0, w * k, h); c.clip(); c.fillStyle = '#f2f5f7'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${h * 0.29}px ${FONT}`; c.fillText(MARK[0], w / 2, h * 0.3); c.font = `600 ${h * 0.24}px ${FONT}`; c.fillText(MARK[1], w / 2, h * 0.7); c.restore() }
    const mk4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v1 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), ax = new THREE.Vector3(0, 1, 0)
    const makeStrip = follow => {
      const g = group(), units = []
      for (let i = 0; i < N; i++) {
        const u = group([strip3d({ n: 1, pitch: P, w: W, die: CH })], { x: (i - 1.5) * P })
        const ch = chip3d(CH, 0.04); ch.position.y = 0.045
        const wires = new THREE.InstancedMesh(arc, MAT.gold, 12)
        for (let k = 0; k < 12; k++) { const s = Math.floor(k / 3), t = (k % 3 - 1) * 0.07, r = s * Math.PI / 2; q4.setFromAxisAngle(ax, r); v1.set(0.155, 0.075, t).applyAxisAngle(ax, r); wires.setMatrixAt(k, mk4.compose(v1, q4, one)) }
        const cap = box(1, CAPH, CAP, MAT.emc, { y: 0.043 }), mark = i < N ? (follow ? marks[i] : new THREE.Mesh(marks[i].geometry, marks[i].material)) : null
        mark.rotation.x = -Math.PI / 2; mark.position.y = 0.043 + CAPH + 0.003
        u.add(ch, wires, cap, mark)
        const o = { u, ch, wires, cap, mark }
        if (follow) {
          const pads = strip3d({ n: 1, pitch: P, w: W, bottom: true }); pads.rotation.x = Math.PI; pads.scale.y = 0.1; pads.position.y = 0.002
          o.balls = new THREE.InstancedMesh(ballG, hotBall, 16); o.flux = new THREE.InstancedMesh(fluxG, fluxM, 16); o.balls.frustumCulled = o.flux.frustumCulled = false
          for (let k = 0; k < 16; k++) o.flux.setMatrixAt(k, mk4.makeTranslation((k % 4 - 1.5) * 0.1, -0.006, (Math.floor(k / 4) - 1.5) * 0.1))
          u.add(pads, o.balls, o.flux)
        }
        g.add(u); units.push(o)
      }
      root.add(g)
      return { g, units }
    }
    const A = makeStrip(true), B = makeStrip(false)

    // ================= 몰딩 프레스 =================
    const press = group([], { x: PXC, z: ZM }), hotM = new THREE.MeshStandardMaterial({ color: 0x8d99a4, metalness: 0.5, roughness: 0.4, emissive: 0xff4a18, emissiveIntensity: 0.12 })
    press.add(box(3.5, 0.62, 2.9, M.white, { r: 0.05 }), box(3.51, 0.07, 2.91, M.blue, { y: 0.45, shadow: false }), box(3.4, 0.14, 2.8, M.grey, { y: 0.6 }), box(2.5, 0.3, 2.2, hotM, { y: 0.74 }), box(3.6, 0.5, 2.95, M.white, { y: 3.35, r: 0.05 }), box(3.61, 0.08, 2.96, M.blue, { y: 3.42, shadow: false }))
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) press.add(cyl(0.13, 0.13, 2.7, M.chrome, { x: sx * 1.5, y: 0.7, z: sz * 1.2 }), cyl(0.2, 0.2, 0.12, M.dark, { x: sx * 1.5, y: 0.72, z: sz * 1.2 }))
    // 금형 바닥의 구멍과 통로
    const DY = 1.045
    const pot = cyl(0.13, 0.13, 0.012, M.black, { y: DY }), tablet = cyl(0.1, 0.1, 0.16, MAT.emc, { y: DY }), plunger = cyl(0.1, 0.1, 0.5, M.chrome)
    press.add(pot, tablet, plunger, box(P * 3 + 0.05, 0.008, 0.07, M.dark, { y: DY - 0.002, shadow: false }))
    for (let i = 0; i < N; i++) press.add(box(0.05, 0.008, 1.0, M.dark, { x: (i - 1.5) * P, y: DY - 0.002, shadow: false }))
    const runner = box(1, 0.03, 0.06, MAT.emc, { y: DY }), gates = Array.from({ length: N }, (_, i) => box(0.045, 0.03, 1, MAT.emc, { x: (i - 1.5) * P, y: DY })); press.add(runner, ...gates)
    // 위 금형: 오목한 칸 여덟 개가 보이도록 반투명하게 만들었다.
    const upper = group([box(2.5, 0.3, 2.2, glassDie, { y: 0.0 }), box(2.7, 0.16, 0.2, M.steel, { y: 0.3, z: -1.0 }), box(2.7, 0.16, 0.2, M.steel, { y: 0.3, z: 1.0 }), box(0.2, 0.16, 2.2, M.steel, { x: -1.25, y: 0.3 }), box(0.2, 0.16, 2.2, M.steel, { x: 1.25, y: 0.3 }), box(3.3, 0.14, 0.26, M.panel, { y: 0.42, z: 1.12 }), box(3.3, 0.14, 0.26, M.panel, { y: 0.42, z: -1.12 }), box(0.7, 0.14, 2.3, M.panel, { y: 0.42 })])
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(CAP + 0.04, CAPH + 0.02, CAP + 0.04)), new THREE.LineBasicMaterial({ color: 0x2c4152 }))
    for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const e = edge.clone(); e.position.set((i - 1.5) * P, 0.062, s * (Z - ZM)); upper.add(e) }
    const ram = cyl(0.26, 0.26, 1, M.chrome); press.add(upper, ram)
    const lampP = kit.signalTower(); lampP.position.set(1.4, 3.85, -1.1); press.add(lampP); root.add(press)

    // ================= 후경화 오븐과 레이저 마킹 =================
    const side = group([], { x: MXC }), OZ = ZM - 2.2
    side.add(box(2.4, 0.86, 2.3, M.white, { z: ZM, y: 0.08, r: 0.04 }), box(2.2, 0.1, 2.1, M.dark, { z: ZM }), box(2.41, 0.06, 2.31, M.amber, { y: 0.74, z: ZM, shadow: false }), box(2.3, 0.1, 2.2, M.grey, { y: 0.94, z: ZM }))
    const warm = new THREE.MeshStandardMaterial({ color: 0x8c5a4c, emissive: 0xff4a18, emissiveIntensity: 0, roughness: 0.6 })
    side.add(box(2.6, 1.0, 2.1, M.white, { z: OZ, r: 0.04 }), box(2.6, 0.75, 2.1, M.white, { y: 1.95, z: OZ, r: 0.04 }), box(0.14, 1.0, 2.1, M.white, { x: -1.23, y: 0.97, z: OZ }), box(0.14, 1.0, 2.1, M.white, { x: 1.23, y: 0.97, z: OZ }), box(2.4, 1.0, 0.1, warm, { y: 0.97, z: OZ - 1.0 }), box(2.3, 0.03, 2.0, warm, { y: 1.0, z: OZ }))
    const oglow = box(2.3, 0.9, 1.95, glow(0xff5a22, 0.25), { y: 1.02, z: OZ, shadow: false }); side.add(oglow)
    const os = kit.sign('후경화 오븐', { w: 1.5, h: 0.34, bg: '#8f3a1c' }); os.position.set(0, 2.92, OZ + 0.9); side.add(os)
    const las = group([box(0.36, 0.5, 1.5, M.dark, { y: 0.16, r: 0.04 }), ...[Z, ZB].map(z => cyl(0.1, 0.05, 0.16, M.steel, { z: z - ZM }))], { y: 1.78, z: ZM }); side.add(las)
    const beams = [Z, ZB].map(z => { const b = cyl(0.01, 0.01, 0.58, glow(0xff3b30), { y: 1.2, z, seg: 8, shadow: false }); side.add(b); return b })
    side.add(box(2.4, 0.1, 0.12, M.panel, { y: 2.42, z: ZM - 0.98 }), ...[-1.14, 1.14].map(x => box(0.1, 1.4, 0.12, M.panel, { x, y: 1.04, z: ZM - 0.98 })))
    const lasArm = box(0.12, 0.1, 1.05, M.panel, { y: 2.4, z: ZM - 0.48 }); side.add(lasArm)
    const ls = kit.sign('레이저 마킹', { w: 1.4, h: 0.3, bg: '#8f2430' }); ls.position.set(0, 0.42, ZM + 1.165); side.add(ls); root.add(side)

    // ================= 솔더볼 마운터와 리플로우 터널 =================
    const bm = group()
    bm.add(box(2.75, 0.8, 2.3, M.white, { x: BXC, y: 0.1, z: ZM, r: 0.05 }), box(2.55, 0.12, 2.1, M.dark, { x: BXC, z: ZM }), box(2.76, 0.07, 2.31, M.teal, { x: BXC, y: 0.7, z: ZM, shadow: false }), box(2.7, 0.06, 2.2, M.grey, { x: BXC, y: 0.88, z: ZM }))
    for (const s of [-1, 1]) bm.add(box(7.6, 0.07, 0.05, M.steel, { x: 0.6, y: RY - 0.12, z: Z + s * (W / 2 - 0.02) }))
    for (let i = 0; i < 6; i++) { const r = cyl(0.03, 0.03, W - 0.1, M.chrome, { seg: 10 }); r.rotation.x = Math.PI / 2; r.position.set(1.3 + i * 0.52, RY - 0.12, Z); bm.add(r) }
    const clamps = [-1, 1].map(s => { const g = group([box(0.12, 1.0, 0.16, M.white, { x: s * 0.09, y: 0.9, z: Z }), box(0.1, 0.16, 0.3, M.blue, { y: 0, z: Z })], { x: BXC + s * (P * 2 + 0.07) }); bm.add(g); return g })
    const fluxHead = group([box(0.42, 0.18, 0.5, M.amber, { r: 0.02 }), box(0.36, 0.05, 0.44, M.dark, { y: -0.04 }), box(0.1, 0.1, 1.5, M.white, { y: 0.16, z: -0.95 })], { z: Z }); bm.add(fluxHead, box(2.7, 0.1, 0.12, M.white, { x: BXC, y: 1.68, z: ZM - 1.07 }), ...[-1.3, 1.3].map(s => box(0.1, 0.85, 0.12, M.white, { x: BXC + s, y: 0.9, z: ZM - 1.07 })))
    const holes = kit.screen(P * N + 0.2, W + 0.1, (c, w, h) => { c.fillStyle = '#c4ced6'; c.fillRect(0, 0, w, h); c.fillStyle = '#25323c'; const sx = w / (P * N + 0.2), sz = h / (W + 0.1); for (let i = 0; i < N; i++) for (let k = 0; k < 16; k++) { c.beginPath(); c.arc(w / 2 + ((i - 1.5) * P + (k % 4 - 1.5) * 0.1) * sx, h / 2 + (Math.floor(k / 4) - 1.5) * 0.1 * sz, 0.032 * sx, 0, 7); c.fill() } }, { px: 640, doubleSide: true }); holes.rotation.x = -Math.PI / 2
    const sten = group([holes, ...[-1, 1].map(s => box(0.06, 0.04, 1.4, M.steel, { x: s * 0.95, y: 0.01, z: -0.95 })), box(P * N + 0.3, 0.04, 0.05, M.steel, { z: W / 2 + 0.07, y: -0.02 }), box(P * N + 0.3, 0.04, 0.05, M.steel, { z: -W / 2 - 0.07, y: -0.02 }), box(0.05, 0.04, W + 0.2, M.steel, { x: -P * 2 - 0.12, y: -0.02 }), box(0.05, 0.04, W + 0.2, M.steel, { x: P * 2 + 0.12, y: -0.02 })], { x: BXC }); bm.add(sten)
    const heap = new THREE.InstancedMesh(ballG, MAT.solder, 60), heapPos = Array.from({ length: 60 }, (_, i) => [((i * 0.618) % 1 - 0.5) * 0.24, i % 3 * 0.035, ((i * 0.377) % 1 - 0.5) * 0.52]); heap.frustumCulled = false; bm.add(heap)
    const tunnelGlass = new THREE.MeshStandardMaterial({ color: 0xffb08a, transparent: true, opacity: 0.22, depthWrite: false, roughness: 0.1 })
    const TW = 2.5
    bm.add(box(TW, 0.76, 1.5, M.white, { x: TXC, z: Z - 0.2, y: 0.08, r: 0.04 }), box(TW - 0.2, 0.1, 1.3, M.dark, { x: TXC, z: Z - 0.2 }), box(TW, 0.75, 0.1, M.white, { x: TXC, y: 0.95, z: Z - 0.75 }), box(TW, 0.2, 1.3, M.white, { x: TXC, y: 1.7, z: Z - 0.2, r: 0.03 }), box(TW, 0.8, 0.03, tunnelGlass, { x: TXC, y: 0.9, z: Z + 0.44 }), box(TW, 0.09, 0.08, M.teal, { x: TXC, y: 0.82, z: Z + 0.44 }))
    const heaters = [0, 1, 2, 3].map(i => { const m = new THREE.MeshStandardMaterial({ color: 0x9a5a48, emissive: 0xff4a18, emissiveIntensity: 0.15 }); bm.add(box(0.46, 0.07, 0.8, m, { x: TXC - 0.87 + i * 0.58, y: 1.6, z: Z })); return m })
    const ts = kit.sign('리플로우 오븐', { w: 1.6, h: 0.32, bg: '#8f3a1c' }); ts.position.set(TXC, 2.1, Z - 0.3); bm.add(ts)
    const lampB = kit.signalTower(); lampB.position.set(TXC + 1, 1.9, Z - 0.7); bm.add(lampB); root.add(bm)

    // ================= 패키지 절단기 =================
    const sg = group(), cv = kit.cover({ w: 4.65, h: 3.0, d: 3.8, deck: 0.8, front: 'glass', left: 'none', right: 'glass', top: 'none', accent: M.blue }); cv.position.set(6.45, 0, -0.4); sg.add(cv)
    const table = group([box(P * N + 0.1, 0.12, W + 0.1, M.dark), box(1.2, 0.1, 0.6, M.steel, { y: -0.1 })], { x: SXC, y: RY - 0.13 }); sg.add(table, box(0.9, 0.04, 2.6, M.dark, { x: SXC, y: 0.82, z: -0.4 }))
    const disc = group(), flat = (r, h, m, x) => { const o = cyl(r, r, h, m, { seg: 34 }); o.rotation.z = Math.PI / 2; o.position.set(x, 0, 0); return o }
    disc.add(flat(0.27, 0.02, M.black, 0), flat(0.12, 0.06, M.chrome, 0))
    const blade = group([disc, flat(0.13, 0.75, M.steel, 0.42), flat(0.16, 0.3, M.white, 0.62), box(0.14, 0.09, 0.56, M.blue, { y: 0.28 }), box(0.18, 1.5, 0.18, M.white, { x: 0.62, y: 0.12 })]); sg.add(blade, box(2.6, 0.14, 0.2, M.white, { x: SXC + 0.2, y: 2.66, z: -0.95 }))
    const water = kit.particles({ max: 90, color: 0x3f9fdc, size: 0.05 }); root.add(water)
    const camB = group([box(0.34, 0.3, 0.34, M.dark, { r: 0.03 }), cyl(0.09, 0.12, 0.1, M.chrome, { y: 0.3 })], { x: 6.62, y: 0.8, z: Z }), camRay = cyl(0.16, 0.05, 0.36, glow(0x1ea7ff, 0.35), { x: 6.62, y: 1.2, z: Z, shadow: false }); sg.add(camB, camRay)
    // 칸이 나뉜 검은 트레이
    const tray = group([box(P * N + 0.04, 0.05, W * 2 + 0.1, M.black)], { x: TRX - 0.02, y: 0.86, z: Z - W / 2 })
    for (let i = 0; i <= N; i++) tray.add(box(0.03, 0.1, W * 2 + 0.1, M.dark, { x: (i - 2) * P, y: 0.05 })); for (const z of [-W, 0, W]) tray.add(box(P * N, 0.1, 0.03, M.dark, { y: 0.05, z }))
    for (let i = 0; i < N; i++) { const q = package3d(kit, { s: CAP * 0.96, balls: false }); q.position.set((i - 1.5) * P, 0.07, -W / 2); tray.add(q) }
    sg.add(tray)
    const pick = gantry({ x0: 4.5, x1: 8.6, y: 2.9, z: Z, bz: 1.4, pad: 0.4, lift: 0.35 }); pick.head.add(box(P * N, 0.05, 0.5, M.black), box(P * N - 0.1, 0.05, 0.34, M.blue, { y: 0.05 })); sg.add(pick)
    const drawI = k => (c, w, h) => {
      c.fillStyle = '#0f1a23'; c.fillRect(0, 0, w, h)
      if (k < 0) { c.font = `700 ${h * 0.14}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#8ea2b0'; c.fillText('검사 대기', w / 2, h / 2); return }
      const s = h * 0.62, x = w * 0.27, y = h * 0.42
      c.fillStyle = '#3f9a6b'; c.fillRect(x - s / 2, y - s / 2, s, s); c.fillStyle = '#e8eef2'; for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(x + (i % 4 - 1.5) * s * 0.21, y + (Math.floor(i / 4) - 1.5) * s * 0.21, s * 0.07, 0, 7); c.fill() }
      const x2 = w * 0.73; c.fillStyle = '#5a6872'; c.fillRect(x2 - s / 2, y - s / 2, s, s); c.fillStyle = '#26323b'; c.fillRect(x2 - s * 0.24, y - s * 0.24, s * 0.48, s * 0.48); c.strokeStyle = '#0c1217'; c.lineWidth = 3; c.beginPath(); for (let i = -2; i < 3; i++) for (const e of [-1, 1]) { c.moveTo(x2 + i * s * 0.08, y + e * s * 0.2); c.lineTo(x2 + i * s * 0.1, y + e * s * 0.42); c.moveTo(x2 + e * s * 0.2, y + i * s * 0.08); c.lineTo(x2 + e * s * 0.42, y + i * s * 0.1) } c.stroke()
      c.font = `700 ${h * 0.12}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = k ? '#49e29b' : '#d5e2ea'; c.fillText(k ? '솔더볼 ✓' : '솔더볼', x, h * 0.88); c.fillText(k ? 'X선 ✓' : 'X선(표본)', x2, h * 0.88)
    }
    const mon = kit.screen(1.7, 1.0, drawI(-1), { px: 440 }); mon.position.set(7.5, 3.12, -1.7); let ik = -1
    sg.add(box(1.82, 1.12, 0.08, M.black, { x: 7.5, y: 2.56, z: -1.76, r: 0.03 }), box(0.14, 1.8, 0.12, M.dark, { x: 7.5, y: 0.8, z: -1.8 }), mon); root.add(sg)

    const CUT = 7 // 세로 다섯 번, 가로 두 번
    const update = ({ beat, p, time, dt }) => {
      const b = beat, a = A.g, bz = B.g
      let x = MXC, y = RY, z = Z, rx = 0, fill = b > 0 ? 9 : 0, closed = 0, mark = b > 2 ? N : 0, rowZ = 0, xB = MXC, spread = 0, balls = b > 3 ? 1 : 0, flux = 0, melt = 0, cut = b > 4 ? CUT : -1
      if (b === 0) {
        const s = seg(p, 0.01, 0.14) * (1 - seg(p, 0.88, 0.99)); x = xB = lerp(MXC, PXC, s)
        closed = seg(p, 0.15, 0.26) * (1 - seg(p, 0.76, 0.87)); fill = lin(p, 0.4, 0.66) * 2.2
      } else if (b === 1) rowZ = -2.2 * seg(p, 0.02, 0.2) * (1 - seg(p, 0.84, 0.98)); else if (b === 2) mark = lin(p, 0.1, 0.9) * N; else if (b === 3) {
        x = p < 0.7 ? lerp(MXC, BXC, seg(p, 0, 0.09)) : lerp(BXC, TXC, seg(p, 0.7, 0.98))
        const up = pulse(p, 0.09, 0.22, 0.04); y = RY + up * 0.5; rx = seg(p, 0.12, 0.19) * Math.PI
        flux = lin(p, 0.23, 0.35) * N; balls = lin(p, 0.44, 0.61); melt = pulse(p, 0.8, 0.97, 0.06)
      } else if (b === 4) {
        x = lerp(TXC, SXC, seg(p, 0, 0.1)); const up = pulse(p, 0.1, 0.23, 0.04); y = RY + up * 0.5; rx = Math.PI * (1 - seg(p, 0.13, 0.2)); cut = lin(p, 0.27, 0.93) * CUT
      } else { x = SXC; spread = 1 }
      // 절단: 세로 줄은 테이블이, 가로 줄은 날이 움직인다.
      const rest = b > 4 ? 1 - seg(p, 0, 0.06) : 0
      let bx = SXC - 1.08 * rest, by = 1.95, bzz = -0.55 + 0.29 * rest, yaw = rest * Math.PI / 2, spray = false
      if (b === 4 && p > 0.24) {
        const i = Math.min(CUT - 1, Math.max(0, Math.floor(cut))), f = p < 0.93 ? cut - i : 1, dn = pulse(f, 0, 1, 0.14), s = lin(f, 0.14, 0.86), back = i % 2
        if (i < 5) { bx = SXC + (i - 2) * P; z = lerp(Z, -0.55, seg(p, 0.23, 0.27)) + (back ? -1 : 1) * lerp(0.55, -0.55, s) * seg(p, 0.24, 0.27); bzz = -0.55 } else { yaw = Math.PI / 2; z = -0.55; bx = SXC + (back ? 1 : -1) * lerp(-1.08, 1.08, s); bzz = -0.55 + (i === 5 ? -1 : 1) * 0.29 }
        by = lerp(1.95, RY + 0.29, dn); spray = dn > 0.95 && s < 1
        if (p > 0.94) z = lerp(-0.55, Z, seg(p, 0.94, 1)); if (cut >= CUT) by = 1.95
        spread = seg(p, 0.92, 0.97)
      }
      const off = rx ? 0.09 * Math.sin(Math.min(rx, Math.PI) / 2) : 0
      table.position.z = b === 4 ? z : Z
      // 검사: 흡착판이 네 개를 한꺼번에 들어 카메라 위를 지난다.
      let hold = 0
      if (b === 5) {
        const top = 0.04 + CAPH + 0.05, dn = seg(p, 0.05, 0.12), up = seg(p, 0.15, 0.24), go = lin(p, 0.24, 0.68), low = seg(p, 0.7, 0.8), rel = seg(p, 0.84, 0.93), hi = RY + 0.42
        hold = p < 0.15 ? 0 : p < 0.82 ? 1 : 2
        y = hold ? (hold === 2 ? 0.94 : p < 0.5 ? lerp(RY, hi, up) : lerp(hi, 0.94, low)) : RY; x = lerp(SXC, TRX, go)
        const hy = p < 0.15 ? lerp(2.1, RY + top - 0.007, dn) : hold === 1 ? y + top - 0.007 : lerp(0.94 + top, 2.1, rel); pick.place(p < 0.05 ? lerp(TRX - 0.2, SXC, seg(p, 0, 0.05)) : x, hy)
      } else pick.place(TRX - 0.2, 2.1)
      camRay.visible = b === 5 && p > 0.26 && p < 0.68
      a.position.set(x, y + off * 2 * (rx ? 1 : 0), z); a.rotation.x = rx
      bz.position.set(b < 3 ? xB : MXC, RY, ZB); a.position.z += rowZ; bz.position.z += rowZ
      // 자리마다의 상태
      const order = i => Math.abs(i - 1.5) < 1 ? 0 : 1
      A.units.forEach((o, i) => {
        const f = Math.min(1, Math.max(0, fill - order(i) * 1.1)); for (const q of [o, B.units[i]]) { q.cap.visible = f > 0; q.cap.scale.x = CAP * Math.max(f, 0.01); q.cap.position.x = (i < 2 ? 1 : -1) * CAP / 2 * (1 - f); q.ch.visible = q.wires.visible = f < 1; q.mark.visible = mark > i }
        const mkp = Math.min(1, Math.max(0, mark - i)), key = mkp.toFixed(1); if (key !== markKey[i]) { markKey[i] = key; marks[i].redraw(drawMark(+key)) }
        o.u.position.x = (i - 1.5) * P * (1 + 0.04 * spread); o.u.children[0].scale.set(1 - 0.06 * spread, 1, 1 - 0.2 * spread)
        // 볼은 판 위를 지나는 무리를 따라 왼쪽부터 놓인다.
        for (let k = 0; k < 16; k++) { const u = ((i - 1.5) * P + (k % 4 - 1.5) * 0.1 + P * 2) / (P * 4), on = balls >= 1 || balls > u; mk4.makeScale(on ? 1 + melt * 0.12 : 1e-4, on ? 1 - melt * 0.2 : 1e-4, on ? 1 + melt * 0.12 : 1e-4).setPosition((k % 4 - 1.5) * 0.1, -0.026, (Math.floor(k / 4) - 1.5) * 0.1); o.balls.setMatrixAt(k, mk4) }
        o.balls.instanceMatrix.needsUpdate = true; o.balls.visible = balls > 0; o.flux.visible = b === 3 && flux > i && p < 0.9
      })
      hotBall.emissiveIntensity = melt * 0.55
      // 프레스
      const uy = lerp(2.05, DY + 0.002, closed); upper.position.y = uy; ram.scale.y = 3.36 - uy - 0.5; ram.position.y = uy + 0.5 + ram.scale.y / 2
      const pushQ = b === 0 ? lin(p, 0.3, 0.6) : 0, rn = b === 0 ? lin(p, 0.31, 0.38) : 0, gt = b === 0 ? lin(p, 0.36, 0.42) : 0, live = b === 0 && p < 0.89
      tablet.visible = b === 0 && p < 0.58; tablet.scale.y = Math.max(0.05, 1 - pushQ); tablet.position.y = DY + 0.08 * tablet.scale.y; plunger.position.y = DY - 0.26 + pushQ * 0.02
      runner.visible = live && rn > 0; runner.scale.x = Math.max(0.01, (P * 3 + 0.04) * rn); gates.forEach((g, i) => { const v = Math.max(0, Math.min(1, gt * 2 - order(i))); g.visible = live && v > 0; g.scale.z = Math.max(0.01, 0.82 * v) })
      hotM.emissiveIntensity = b === 0 ? 0.12 + closed * 0.4 : 0.1; lampP.set(b === 0 ? 'run' : 'idle')
      // 후경화, 마킹
      const h = b === 1 ? pulse(p, 0.22, 0.84, 0.08) : 0; warm.emissiveIntensity = h * 0.9; oglow.visible = h > 0.05
      const mi = Math.min(N - 1, Math.floor(mark)), lx = b === 2 ? (mi - 1.5) * P + (Math.min(1, mark - mi) - 0.5) * CAP * 0.9 : b === 3 ? lerp(1.5 * P + CAP * 0.45, -0.9, seg(p, 0, 0.06)) : -0.9
      las.position.x = lasArm.position.x = lx; beams.forEach(o => { o.position.x = lx; o.visible = b === 2 && p > 0.1 && p < 0.9 && Math.sin(time * 40) > -0.7 })
      // 볼 마운터
      clamps.forEach((g, i) => { const on = b === 3 ? pulse(p, 0.08, 0.23, 0.02) : 0; g.children[1].position.y = b === 3 && p > 0.05 && p < 0.25 ? y - 0.03 : 0.95; g.children[0].position.x = (i ? 1 : -1) * 0.1; g.position.x = BXC + (i ? 1 : -1) * (P * 2 + 0.2 - on * 0.14); g.position.z = b === 3 && p < 0.25 && p > 0.08 ? 0 : -0.9 })
      const fo = b === 3 ? pulse(p, 0.21, 0.37, 0.02) : 0; fluxHead.position.set(BXC + (Math.min(b > 3 ? N : flux, N - 0.01) | 0) * P - 1.5 * P, RY + 0.3 - fo * 0.17 * Math.abs(Math.sin(Math.min(flux, N) * Math.PI)), lerp(-0.8, Z, fo))
      const st = b === 3 ? pulse(p, 0.36, 0.67, 0.05) : 0; sten.position.set(BXC, RY + 0.2 + (1 - st) * 0.35, lerp(ZM - 0.75, Z, st))
      const hx = b === 3 && p > 0.42 && p < 0.63 ? lerp(-P * 2 + 0.05, P * 2 + 0.02, balls) : -P * 2 + 0.05
      heapPos.forEach(([u, v, w], i) => { const r = b === 3 && balls > 0 && balls < 1 ? Math.sin(time * 9 + i) * 0.02 : 0; heap.setMatrixAt(i, mk4.makeTranslation(sten.position.x + hx + u + r, sten.position.y + 0.03 + v + Math.abs(r) * 0.6, sten.position.z + w)) }); heap.instanceMatrix.needsUpdate = true
      heaters.forEach((m, i) => { m.emissiveIntensity = b === 3 && p > 0.68 ? 0.35 + (i === 1 || i === 2 ? 0.8 : 0.1) : 0.15 }); lampB.set(b === 3 ? 'run' : 'idle')
      // 절단기
      blade.position.set(bx, by, bzz); blade.rotation.y = yaw; disc.rotation.x = b === 4 ? time * 24 : 0; cv.status(b > 3 ? 'run' : 'idle')
      if (spray && dt) for (let i = 0; i < 2; i++) water.spawn({ x: bx + (Math.random() - 0.5) * 0.15, y: RY + 0.2, z: bzz, vx: (Math.random() - 0.5) * 1.2, vy: 0.6, vz: (Math.random() - 0.5) * 1.2, life: 0.35 })
      water.step(dt, (q, d) => { q.vy -= 3.5 * d })
      const ok = b < 5 || p < 0.26 ? -1 : p > 0.66 ? 1 : 0; if (ok !== ik) { ik = ok; mon.redraw(drawI(ok)) }
    }
    return {
      equipment: {
        'molding-press': { object: press, beats: [0], view: { target: [PXC + 0.2, 1.75, -0.2], az: 16, el: 24, width: 5.4, height: 4.4 }, label: [PXC, 4.35, -0.6] },
        'ball-mounter': { object: bm, beats: [3], view: { target: [1.0, 1.25, 0], az: -8, el: 34, width: 6.4, height: 3.2 }, label: [0.6, 2.85, -0.4] },
        'package-singulator': { object: sg, beats: [4, 5], view: { target: [6.45, 1.95, -0.4], az: -12, el: 28, width: 6.2, height: 4.4 }, label: [5.9, 4.1, -1.2] }
      },
      update
    }
  }
}
