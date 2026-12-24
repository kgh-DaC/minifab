// 최종 테스트와 출하: 번인 → 전기 검사 → 분류 → 외관 검사 → 포장 → 불량 분석. 오른쪽에서 왼쪽으로 진행한다.
import { BAD as EDS_BAD, MAT, NOTE, PAL, art, gantry } from './10-dicing.js'
import { package3d, pkgCut } from './13-molding.js'
import { FIELD, FIELDS } from '../kit/wafer.js'
import { FONT } from '../kit/text.js'
import { lerp, lin, pulse, seg } from '../kit/base.js'

// 설명용 결과: 0 = 1등급, 1 = 2등급, 2 = 불량
const BIN = [0, 1, 0, 0, 0, 2, 1, 0], BINS = ['✓ 1등급', '✓ 2등급', '✕ 불량'], BG = ['#1f8f55', '#0b6fa8', '#c5353a']
// 최종 불량이 한쪽에 모인 웨이퍼 맵. 09에서 불량이던 칩은 조립하지 않았으므로 회색으로 구분한다.
const CLUSTER = [2, 3, 9], ORIGIN = ['03~08 전공정', '10 다이싱', '11 다이 본딩', '12 와이어·플립칩', '13 몰딩']
const drawCluster = (c, cx, cy, r, blink = 1) => {
  c.fillStyle = '#8e9aa6'; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill()
  const s = FIELD * r * 0.9; c.font = `700 ${s * 0.75}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'
  FIELDS.forEach(([x, y], i) => { const bad = CLUSTER.includes(i), skip = EDS_BAD.includes(i), px = cx + x * r, py = cy + y * r; c.fillStyle = skip ? '#56646f' : bad ? '#c5353a' : '#2a9b61'; c.fillRect(px - s / 2, py - s / 2, s, s); c.fillStyle = '#fff'; c.fillText(skip ? '–' : bad ? '✕' : '✓', px, py) })
  if (blink) { c.strokeStyle = '#ffd43b'; c.lineWidth = r * 0.07; c.beginPath(); c.arc(cx + 0.46 * r, cy - 0.02 * r, r * 0.52, 0, 7); c.stroke() }
}

export default {
  id: '14-final-test',
  view: { target: [0, 1.95, -0.3], az: 0, el: 26, width: 19, height: 6.6 },
  timeline: [{ step: 0, dur: 17 }, { step: 1, dur: 24 }, { step: 2, dur: 14 }, { step: 3, dur: 11 }, { step: 4, dur: 16 }, { step: 5, dur: 12 }],

  inset: {
    title: '패키지 검사 확대', note: `${NOTE} · 판정은 설명용 예`,
    draw(ctx, W, H, { beat, p, time }) {
      const a = art(ctx, W, H), c = ctx
      const socket = (x, y, w, touch = 1) => {
        a.slab(x - 8, y + 34, w + 16, 9, '#dfe5ea', { d: 24 })
        for (let i = 0; i < 6; i++) { const px = x + w * (i + 0.5) / 6; a.line([[px, y + 34], [px, y + 25 + (1 - touch) * 2]], '#c98b1f', 3.5) }
      }
      if (beat === 0) {
        const bw = a.right - 52, w = (bw - 40) / 3, y = 88, hot = pulse(p, 0.32, 0.74, 0.06)
        a.slab(8, y + 43, bw + 10, 8, '#23704a', { d: 26 })
        for (let i = 0; i < 3; i++) {
          const x = 20 + i * (w + 20), bad = i === 2 && p > 0.64
          socket(x, y, w); pkgCut(a, x, y, w, { mark: 0, d: 20 })
          if (hot > 0.2) a.heat(x + 14, 24, w - 20, time, 4)
          if (bad) { c.strokeStyle = '#ff4a3c'; c.lineWidth = 3; const bx = x + w * 0.74, by = y - 30; c.beginPath(); c.moveTo(bx - 7, by - 7); c.lineTo(bx + 7, by + 7); c.moveTo(bx + 7, by - 7); c.lineTo(bx - 7, by + 7); c.stroke() }
          if (p > 0.8) a.pill(i === 2 ? '✕ 초기 고장' : '✓ 견딤', x + w / 2 + 6, 16, i === 2 ? PAL.bad : PAL.good)
        }
        if (hot > 0.2) { a.text('높은 온도', a.right + 14, 14, { color: '#b5371a' }); a.text('+ 높은 전압', a.right + 14, 14 + a.fs + 5, { color: '#b5371a' }) }
        a.tag('패키지', 20 + 3 * w + 40 - 14, y - 20); a.tag('소켓', 20 + 3 * w + 44, y + 38); a.tag('번인 보드', bw + 12, y + 47)
      } else if (beat === 1) {
        const bw = a.right - 24, w = bw * 0.5, x = 30, down = seg(p, 0.42, 0.54) * (1 - seg(p, 0.86, 0.94)), y = 90 - (1 - down) * 16
        socket(x, 90, w, down); pkgCut(a, x, y, w, { mark: 0, d: 24 })
        a.slab(x + 26, y - 82 - (1 - down) * 14, w - 52, 36, '#8996a1', { d: 24 }); if (down > 0.6) a.text('누름판', x + w / 2, y - 64 - (1 - down) * 14, { color: '#fff', align: 'center' })
        const run = down === 1
        if (run) for (let i = 0; i < 6; i++) { const f = (time * 1.4 + i * 0.17) % 1, px = x + w * (i + 0.5) / 6, up = i % 2; c.fillStyle = up ? '#ffd43b' : '#5fd0ff'; c.beginPath(); c.arc(px, up ? 140 - f * 38 : 102 + f * 38, 3.4, 0, 7); c.fill() }
        const sx = x + w + 46, sw = a.w - sx - 12
        c.fillStyle = '#0f1a23'; c.beginPath(); c.roundRect(sx, 6, sw, 132, 6); c.fill()
        ;[['전류·전압(DC)', 0.56], ['신호 시간(AC)', 0.65], ['기능', 0.74]].forEach(([t, at], i) => {
          const yy = 24 + i * 44, on = p > at - 0.08, ok = p > at + 0.03
          a.text(t, sx + 10, yy, { color: '#d5e2ea' }); if (ok) a.text('합격 ✓', sx + sw - 10, yy, { color: '#49e29b', align: 'right', weight: 700 })
          c.strokeStyle = on ? '#49e29b' : '#33495a'; c.lineWidth = 2; c.beginPath()
          for (let q = 0; q <= sw - 20; q += 2) { const v = i === 0 ? Math.min(1, q / 40) : ((q + (on && !ok ? time * 40 : 0)) / (i === 1 ? 26 : 14) | 0) % 2, yv = yy + 24 - (on ? v * 12 : 0); q ? c.lineTo(sx + 10 + q, yv) : c.moveTo(sx + 10 + q, yv) } c.stroke()
        })
      } else if (beat === 2) {
        const bw = a.w - 24, w = (bw - 70) / 3
        for (let i = 0; i < 3; i++) {
          const x = 16 + i * (w + 28), k = seg(p, 0.16 + i * 0.26, 0.36 + i * 0.26), y = lerp(81, 93, k)
          a.slab(x - 7, 122, w + 14, 7, '#2c3740', { d: 22 }); a.slab(x - 9, 100, 5, 29, '#2c3740', { d: 0 })
          pkgCut(a, x, y, w, { d: 20, cut: false }); a.slab(x + w + 4, 100, 5, 29, '#2c3740', { d: 0 })
          if (k > 0.05) a.pill(BINS[i], x + w / 2 + 8, 14, BG[i])
          else a.text('검사 결과 확인', x + w / 2 + 8, 14, { align: 'center', color: PAL.sub2 })
        }
      } else if (beat === 3) {
        const bw = a.right - 24, w = bw * 0.6, x = 34, y = 92, s = p < 0.33 ? 0 : p < 0.63 ? 1 : 2
        pkgCut(a, x, y, w, { cut: false, d: 34 })
        const q = [lin(p, 0.05, 0.33), lin(p, 0.35, 0.63), lin(p, 0.65, 0.88)][s], gx = x + 10 + (w + 8) * q, gy = [y - 24, y - 57, y + 18][s]
        if (p > 0.04 && p < 0.89) { c.strokeStyle = '#0b6fc2'; c.lineWidth = 3; c.beginPath(); c.arc(gx, gy, 17, 0, 7); c.stroke(); a.line([[gx + 12, gy + 12], [gx + 26, gy + 26]], '#0b6fc2', 5); c.fillStyle = 'rgba(95,208,255,.2)'; c.beginPath(); c.arc(gx, gy, 17, 0, 7); c.fill() }
        ;[['몸체 깨짐·균열 없음 ✓', 0.33], ['마킹 정상 ✓', 0.63], ['솔더볼 정상 ✓', 0.88]].forEach(([t, at], i) => { const yy = 30 + i * 34; if (p > at) a.pill(t, x + w + 34 + (a.w - x - w - 40) / 2, yy); else a.text(['몸체', '마킹', '솔더볼'][i], x + w + 34 + (a.w - x - w - 40) / 2, yy, { align: 'center', color: PAL.sub2 }) })
      } else if (beat === 4) {
        const x = 34, bw = a.right - 60, w = (bw - 150) / 2, y = 92, ins = seg(p, 0.05, 0.3), dry = seg(p, 0.34, 0.46), card = seg(p, 0.46, 0.58), seal = seg(p, 0.62, 0.74)
        const ox = -(1 - ins) * 60
        a.slab(x + ox, y + 29, w * 2 + 24, 7, '#2c3740', { d: 20 })
        for (const i of [0, 1]) pkgCut(a, x + 6 + ox + i * (w + 10), y, w, { cut: false, d: 20 })
        const bx = x + w * 2 + 50
        if (dry > 0) { const dy = -(1 - dry) * 50; a.slab(bx, 92 + dy, 46, 26, '#f4f1e4', { d: 10 }); a.text('건조제', bx + 23, 105 + dy, { align: 'center', size: Math.min(a.fs, 13) }) }
        if (card > 0) { const dy = -(1 - card) * 50; a.slab(bx + 4, 46 + dy, 42, 34, '#ffffff', { d: 3 }); [0, 1, 2].forEach(i => { c.fillStyle = '#5a8fd0'; c.beginPath(); c.arc(bx + 13 + i * 12, 63 + dy, 4.5, 0, 7); c.fill() }) }
        // 방습 봉투
        c.fillStyle = `rgba(150,170,186,${0.18 + 0.25 * seal})`; c.strokeStyle = '#6c7f8d'; c.lineWidth = 2; c.beginPath(); c.roundRect(12, 22, bw + 34, 114, 8); c.fill(); c.stroke()
        if (seal > 0) { c.fillStyle = '#b5371a'; c.fillRect(bw + 34, 22, 6, 114 * seal) }
        if (p > 0.8) a.pill('밀봉 완료 · 출하', 12 + (bw + 34) / 2, 14)
        a.tag('방습 봉투', bw + 44, 30); if (card > 0.9) a.tag('습도 표시 카드', bx + 44, 56); if (dry > 0.9) a.tag('건조제', bx + 48, 100); a.tag('트레이', x + w * 2 + 34 + ox, y + 32)
      } else {
        const w = Math.min(150, a.w * 0.24), y = 86, r = 46, cx = a.w * 0.46, sx = a.w * 0.68, bw = a.w - sx - 14
        pkgCut(a, 14, y, w, { cut: true, d: 20, mark: 0 }); a.pill('✕ 불량', 14 + w / 2 + 8, 14, PAL.bad)
        if (p > 0.15) a.arrow(w + 46, 72, cx - r - 12, 72, PAL.ink, 2.4)
        if (p > 0.22) { drawCluster(c, cx, 74, r, p > 0.4 ? 1 : 0); a.text('– 조립 안 함', cx, 133, { align: 'center', color: PAL.sub2 }); a.text(p > 0.4 ? '불량이 모인 자리(다른 예)' : '웨이퍼에서의 위치', cx, 14, { align: 'center', color: p > 0.4 ? PAL.bad : PAL.ink }) }
        if (p > 0.52) {
          a.arrow(cx + r + 10, 74, sx - 10, 74, PAL.ink, 2.4); a.text('앞 공정에 알림', sx + bw / 2, 14, { align: 'center' })
          const at = Math.min(4, Math.floor(lin(p, 0.56, 0.98) * 5)); ORIGIN.forEach((t, i) => { const yy = 25 + i * 23; c.fillStyle = i === at ? '#fff0c9' : '#eef3f6'; c.strokeStyle = i === at ? '#b5790a' : '#a9b8c3'; c.lineWidth = i === at ? 2.4 : 1.2; c.beginPath(); c.roundRect(sx, yy, bw, 20, 5); c.fill(); c.stroke(); a.text((i === at ? '? ' : '') + t, sx + bw / 2, yy + 10.5, { align: 'center' }) })
        }
      }
      a.done()
    }
  },

  build({ THREE, kit, group: root }) {
    const { M, box, cyl, group, glow } = kit
    const K = 0.26 / 0.45, PP = 0.3, V = (x, y, z) => new THREE.Vector3(x, y, z), m4 = new THREE.Matrix4()
    const OFF = Array.from({ length: 8 }, (_, i) => [(i % 4 - 1.5) * PP, (Math.floor(i / 4) - 0.5) * PP])

    // 같은 모양 여덟 개를 한 번에 그린다.
    const many = (geo, mat, at) => { const m = new THREE.InstancedMesh(geo, mat, 8); OFF.forEach((o, i) => m.setMatrixAt(i, m4.makeTranslation(...at(o)))); m.frustumCulled = false; return m }

    // ================= 번인 챔버 =================
    const OX = 6.95, OZ = -1.35, OW = 3.1, OD = 2.5, OH = 3.7, oven = group([], { x: OX, z: OZ })
    const hotM = new THREE.MeshStandardMaterial({ color: 0x7d8994, roughness: 0.6, emissive: 0xff3a10, emissiveIntensity: 0 })
    oven.add(box(OW, 0.5, OD, M.white, { r: 0.04 }), box(OW, 0.85, OD, M.white, { y: OH - 0.85, r: 0.04 }), box(0.14, OH - 1.3, OD, M.white, { x: -OW / 2 + 0.07, y: 0.48 }), box(0.14, OH - 1.3, OD, M.white, { x: OW / 2 - 0.07, y: 0.48 }), box(OW - 0.02, OH - 1.3, 0.06, M.white, { y: 0.48, z: -OD / 2 + 0.03 }),
      box(OW - 0.3, OH - 1.36, 0.03, hotM, { y: 0.5, z: -OD / 2 + 0.08 }), box(OW - 0.3, 0.03, OD - 0.2, hotM, { y: 0.5 }), box(OW + 0.01, 0.07, OD + 0.01, M.amber, { y: 0.36, shadow: false }))
    const LV = [0.72, 1.24, 1.76, 2.28], BAD = [[0, 16], [2, 18], [3, 8]], boards = [], alarm = []
    const pkgG = new THREE.BoxGeometry(0.26, 0.09, 0.26), sockG = new THREE.BoxGeometry(0.36, 0.05, 0.36)
    LV.forEach((y, l) => {
      for (const s of [-1, 1]) oven.add(box(0.06, 0.06, OD - 0.2, M.steel, { x: s * (OW / 2 - 0.18), y: y - 0.05 }))
      oven.add(box(1.5, 0.12, 0.08, M.dark, { y, z: -OD / 2 + 0.14 })) // 보드 뒤쪽 커넥터
      const g = group([box(OW - 0.42, 0.04, 2.0, MAT.sub), box(OW - 0.42, 0.14, 0.05, M.dark, { z: 1.0 }), box(0.6, 0.05, 0.1, M.steel, { z: 1.05, y: 0.04 }), box(1.4, 0.05, 0.1, MAT.gold, { z: -1.02 })], { y })
      const so = new THREE.InstancedMesh(sockG, M.panel, 20), pk = new THREE.InstancedMesh(pkgG, MAT.emc, 20)
      for (let i = 0; i < 20; i++) { const x = (i % 5 - 2) * 0.5, z = (Math.floor(i / 5) - 1.5) * 0.46; so.setMatrixAt(i, m4.makeTranslation(x, 0.065, z)); pk.setMatrixAt(i, m4.makeTranslation(x, 0.12, z)) }
      so.frustumCulled = pk.frustumCulled = false; g.add(so, pk)
      BAD.filter(q => q[0] === l).forEach(([, i]) => { const t = kit.sign('✕', { w: 0.32, h: 0.32, bg: '#e0252c', px: 64 }); t.rotation.x = -Math.PI / 2; t.position.set((i % 5 - 2) * 0.5, 0.175, (Math.floor(i / 5) - 1.5) * 0.46); g.add(t); alarm.push(t) })
      oven.add(g); boards.push(g)
    })
    const ovGlow = box(OW - 0.32, OH - 1.4, OD - 0.3, glow(0xff5a22, 0.22), { y: 0.52, shadow: false }); oven.add(ovGlow)
    const win = new THREE.MeshStandardMaterial({ color: 0x5a3a34, emissive: 0xff4a18, emissiveIntensity: 0, roughness: 0.2, transparent: true, opacity: 0.72 })
    const door = group([box(OW - 0.06, 0.3, 0.09, M.white, { x: -OW / 2 + 0.03, y: 0.48 }), box(OW - 0.06, 0.3, 0.09, M.white, { x: -OW / 2 + 0.03, y: OH - 1.15 }), box(0.3, OH - 1.4, 0.09, M.white, { x: -0.18, y: 0.5 }), box(0.3, OH - 1.4, 0.09, M.white, { x: -OW + 0.21, y: 0.5 }), box(OW - 0.6, OH - 1.9, 0.04, win, { x: -OW / 2 + 0.03, y: 0.75 }), box(0.07, 0.7, 0.1, M.dark, { x: -OW + 0.2, y: 1.3, z: 0.09 })], { x: OW / 2 - 0.02, z: OD / 2 + 0.05 }); oven.add(door)
    const drawB = (k, h) => (c, w, hh) => {
      c.fillStyle = '#0f1a23'; c.fillRect(0, 0, w, hh); const cx = hh * 0.5, cy = hh * 0.5, r = hh * 0.34
      c.strokeStyle = '#d5e2ea'; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(k * 60) * r * 0.8, cy - Math.cos(k * 60) * r * 0.8); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(k * 5) * r * 0.5, cy - Math.cos(k * 5) * r * 0.5); c.stroke()
      const x = w * 0.42; c.fillStyle = '#d5e2ea'; c.font = `700 ${hh * 0.21}px ${FONT}`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(h > 0.5 ? '번인 중' : k >= 1 ? '번인 끝' : '번인 대기', x, hh * 0.27)
      c.fillStyle = '#33495a'; c.fillRect(x, hh * 0.55, w * 0.52, hh * 0.22); c.fillStyle = '#ff7a3c'; c.fillRect(x, hh * 0.55, w * 0.52 * Math.max(0.06, h), hh * 0.22)
    }
    const bs = kit.screen(1.7, 0.6, drawB(0, 0), { px: 420 }); bs.position.set(-0.3, OH - 0.43, OD / 2 + 0.012); oven.add(bs); let bk = ''
    const lampO = kit.signalTower(); lampO.position.set(1.25, OH, -0.9); oven.add(lampO); root.add(oven)

    // ================= 테스트 핸들러 =================
    const HX = 0.15, DK = 0.85, Z = 0.55, IN = -2.75, LD = -1.2, BX = [0.35, 1.7, 3.05], TY = 1.02, hand = group()
    const cv = kit.cover({ w: 7.5, h: 2.75, d: 3.7, deck: DK, front: 'glass', back: 'none', left: 'glass', right: 'glass', top: 'none', accent: M.teal }); cv.position.set(HX, 0, -0.65); hand.add(cv)
    // 온도실 세 칸. 가운데 칸 뒷벽에 소켓이 있다.
    const CX = [-2.15, 0.15, 2.45], CZ = -1.75, tint = new THREE.MeshStandardMaterial({ color: 0xffa27a, transparent: true, opacity: 0.2, roughness: 0.2, depthWrite: false })
    hand.add(box(7.1, 0.1, 1.45, M.white, { x: HX, y: 2.42, z: CZ }), box(7.1, 1.6, 0.08, M.white, { x: HX, y: DK, z: CZ - 0.7 }))
    for (const x of [-3.35, 3.65]) hand.add(box(0.1, 1.6, 1.45, M.white, { x, y: DK, z: CZ }))
    for (const x of [-1, 1.3]) hand.add(box(0.1, 1.6, 0.1, M.white, { x, y: DK, z: CZ + 0.7 }), box(0.06, 0.25, 1.4, M.panel, { x, y: 2.17, z: CZ })) // 칸 사이는 운반판이 지나가도록 틔운다.
    const doors = CX.map((x, i) => { const g = group([box(2.16, 1.5, 0.04, tint, { x: 0 }), box(2.16, 0.09, 0.07, M.steel, { y: 1.46 }), box(2.16, 0.07, 0.07, M.steel)], { x, y: DK, z: CZ + 0.72 }); hand.add(g); const s = kit.sign(['온도 맞추기', '검사', '온도 되돌리기'][i], { w: i === 1 ? 0.8 : 1.4, h: 0.28, bg: ['#a3441c', '#6b4aa3', '#0b6fa8'][i] }); s.position.set(x, 2.68, CZ + 0.76); hand.add(s); return g })
    // 소켓 벽과 누름판
    const wall = group([box(1.6, 1.0, 0.05, MAT.sub)], { x: CX[1], y: 1.2, z: CZ - 0.62 })
    wall.add(many(new THREE.BoxGeometry(0.27, 0.27, 0.06), M.panel, ([x, y]) => [x, 0.5 + y, 0.05]), many(new THREE.BoxGeometry(0.17, 0.17, 0.02), MAT.gold, ([x, y]) => [x, 0.5 + y, 0.085])); hand.add(wall)
    const push = group([box(1.35, 0.72, 0.06, new THREE.MeshStandardMaterial({ color: 0x9fb2c0, transparent: true, opacity: 0.5, roughness: 0.3, depthWrite: false }), { y: -0.36 }), box(1.4, 0.06, 0.08, M.steel, { y: 0.35 }), box(1.4, 0.06, 0.08, M.steel, { y: -0.41 }), box(0.1, 0.1, 0.7, M.chrome, { x: -0.72, y: -0.05, z: 0.32 }), box(0.1, 0.1, 0.7, M.chrome, { x: 0.72, y: -0.05, z: 0.32 })], { x: CX[1], y: 1.7 }); hand.add(push)
    // 트레이 묶음과 이름표
    const mkTray = () => { const g = group([box(1.26, 0.04, 0.68, M.black), box(1.26, 0.07, 0.03, M.dark, { z: 0.33 }), box(1.26, 0.07, 0.03, M.dark, { z: -0.33 }), box(1.26, 0.05, 0.02, M.dark)]); for (let i = -1; i < 2; i++) g.add(box(0.025, 0.06, 0.66, M.dark, { x: i * PP })); return g }
    ;[[IN, '검사할 패키지', '#4c5b67'], ...BX.map((x, i) => [x, BINS[i], BG[i]])].forEach(([x, t, bg]) => {
      hand.add(box(1.28, TY - DK - 0.06, 0.7, M.grey, { x, y: DK, z: Z })); const tr = mkTray(); tr.position.set(x, TY - 0.05, Z); hand.add(tr)
      const s = kit.sign(t, { w: 1.2, h: 0.28, bg }); s.position.set(x, 0.42, 1.215); hand.add(s)
    })
    const carrier = group([box(1.3, 0.03, 0.7, M.blue, { y: -0.03 }), box(1.3, 0.05, 0.03, M.steel, { z: 0.34, y: -0.03 }), box(1.3, 0.05, 0.03, M.steel, { z: -0.34, y: -0.03 })]); hand.add(carrier, box(1.35, TY - DK - 0.08, 0.5, M.panel, { x: LD, y: DK, z: Z }), box(6.6, 0.06, 0.1, M.dark, { x: HX, y: DK + 0.02, z: -0.65 }))
    const pusher = box(0.1, 1, 0.1, M.steel, { z: -0.65 }); hand.add(pusher)
    const arm = gantry({ x0: -3.4, x1: 3.7, y: 2.64, z: Z, bz: 1.1, pad: 0.12, lift: 0.4 }); arm.head.add(box(1.2, 0.07, 0.5, M.white, { y: 0.1 })); arm.head.add(many(new THREE.CylinderGeometry(0.035, 0.05, 0.1, 12), M.black, ([x, z]) => [x, 0.05, z])); hand.add(arm)
    const tileM = BINS.map((t, i) => kit.sign(t[0], { w: 1, h: 1, bg: BG[i], px: 64 }).material), tileG = new THREE.PlaneGeometry(0.2, 0.2).rotateX(-Math.PI / 2), PH = 0.151 * K + 0.004
    const pks = OFF.map((_, i) => { const g = package3d(kit, { s: 0.26, balls: false }), t = new THREE.Mesh(tileG, tileM[BIN[i]]); t.position.y = PH + 0.004; g.add(t); g.tile = t; hand.add(g); return g })
    root.add(hand)

    // ================= 자동 테스터 =================
    const ate = group(), AX = -7.15, AZ = -2.7
    ate.add(box(2.6, 3.3, 1.5, M.white, { x: AX, y: 0.1, z: AZ, r: 0.05 }), box(2.4, 0.12, 1.3, M.dark, { x: AX, z: AZ }), box(2.61, 0.08, 1.51, M.blue, { x: AX, y: 0.4, z: AZ, shadow: false }), box(1.1, 2.4, 0.04, M.dark, { x: AX - 0.6, y: 0.75, z: AZ + 0.75 }), box(1.1, 2.4, 0.04, M.panel, { x: AX + 0.6, y: 0.75, z: AZ + 0.75 }))
    const leds = []
    for (let i = 0; i < 9; i++) { const l = box(0.6, 0.06, 0.02, glow(0x2fb36d), { x: AX - 0.72, y: 0.89 + i * 0.255, z: AZ + 0.8, shadow: false }); leds.push(l); ate.add(l) }
    // 핸들러 뒤에 맞붙은 테스트 헤드와 굵은 케이블
    ate.add(box(2.1, 2.5, 0.95, M.dark, { x: CX[1], y: 1.0, z: CZ - 1.24, r: 0.06 }), box(1.7, 0.2, 0.7, M.blue, { x: CX[1], y: 3.42, z: CZ - 1.24, r: 0.03 }), box(0.5, 1.0, 0.6, M.panel, { x: CX[1] - 0.7, z: CZ - 1.4 }), box(0.5, 1.0, 0.6, M.panel, { x: CX[1] + 0.7, z: CZ - 1.4 }))
    const hs = kit.sign('테스트 헤드', { w: 1.5, h: 0.32, bg: '#5b3f8c' }); hs.position.set(CX[1], 3.16, CZ - 0.74); ate.add(hs)
    for (const d of [-0.14, 0.14]) { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(AX + 1.2, 2.9 + d, AZ), V(-4.4, 3.35 + d, AZ - 0.1), V(-2.4, 3.3 + d, AZ - 0.2), V(CX[1] - 1, 2.95 + d, CZ - 1.24)]), 30, 0.12, 10), M.black); t.castShadow = true; ate.add(t) }
    const drawA = (mode, k) => (c, w, h) => {
      c.fillStyle = '#0f1a23'; c.fillRect(0, 0, w, h); c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = `700 ${h * 0.1}px ${FONT}`
      if (mode === 2) { drawCluster(c, w * 0.27, h * 0.51, h * 0.33, 1); c.fillStyle = '#d5e2ea'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${h * 0.09}px ${FONT}`; c.fillText('불량 위치', w * 0.27, h * 0.09); c.fillText('– 조립 안 함', w * 0.27, h * 0.93); c.textAlign = 'left'; c.fillText('이력 추적', w * 0.55, h * 0.09); c.font = `700 ${h * 0.078}px ${FONT}`; ORIGIN.forEach((t, i) => { c.fillStyle = i === k ? '#ffd43b' : '#8ea2b0'; c.fillText((i === k ? '▶ ' : '') + t, w * (i === k ? 0.5 : 0.55), h * (0.26 + i * 0.16)) }); return }
      c.fillStyle = '#d5e2ea'; c.fillText(mode ? '전기 검사' : '검사 대기', w / 2, h * 0.09)
      c.lineWidth = 5; for (let j = 0; j < 3; j++) { c.strokeStyle = ['#49e29b', '#5fd0ff', '#ffd43b'][j]; c.beginPath(); for (let x = 0; x <= w * 0.9 * (mode ? k : 0.02); x += 4) { const y = h * (0.32 + j * 0.17) - (((x / (22 + j * 13)) | 0) % 2) * h * 0.09; x ? c.lineTo(w * 0.05 + x, y) : c.moveTo(w * 0.05, y) } c.stroke() }
      if (mode && k >= 1) { const n = BIN.filter(b => b < 2).length; c.fillStyle = '#49e29b'; c.fillText(`✓ 합격 ${n}`, w * 0.3, h * 0.86); c.fillStyle = '#ff7b7b'; c.fillText(`✕ 불합격 ${8 - n}`, w * 0.7, h * 0.86) }
    }
    const am = kit.screen(1.75, 1.2, drawA(0, 0), { px: 480 }); am.position.set(-4.92, 2.87, -1.95); let ak = ''
    ate.add(box(1.88, 1.33, 0.1, M.black, { x: -4.92, y: 2.205, z: -2.02, r: 0.03 }), box(0.16, 2.25, 0.14, M.dark, { x: -4.92, z: -2.08 }), box(0.9, 0.06, 0.6, M.dark, { x: -4.92, z: -2.05 }), am); root.add(ate)

    // ================= 외관 검사와 포장대 =================
    const BY = 0.95, bench = group([box(4.7, 0.78, 1.5, M.white, { x: -6.35, y: 0.1, z: 1.15, r: 0.04 }), box(4.5, 0.1, 1.3, M.dark, { x: -6.35, z: 1.15 }), box(4.7, 0.06, 1.5, M.grey, { x: -6.35, y: BY - 0.07, z: 1.15 }), box(4.71, 0.06, 1.51, M.amber, { x: -6.35, y: 0.7, z: 1.15, shadow: false })])
    const s1 = kit.sign('외관 검사', { w: 1.1, h: 0.3, bg: '#1d6f69' }), s2 = kit.sign('포장 · 출하', { w: 1.3, h: 0.3, bg: '#8a5a14' }); s1.position.set(-7.8, 0.4, 1.915); s2.position.set(-5.5, 0.4, 1.915); bench.add(s1, s2)
    const cam = group([box(0.24, 0.32, 0.24, M.dark, { r: 0.03 }), cyl(0.08, 0.06, 0.12, M.chrome, { y: -0.11 }), box(0.08, 0.08, 0.8, M.white, { y: 0.2, z: -0.45 })], { y: 1.55, z: 1.15 }), ray = cyl(0.03, 0.14, 0.42, glow(0x1ea7ff, 0.35), { y: 1.02, z: 1.15, shadow: false }); bench.add(cam, ray, box(1.7, 0.08, 0.1, M.white, { x: -7.75, y: 1.74, z: 0.5 }), ...[-0.8, 0.8].map(x => box(0.08, 0.8, 0.1, M.white, { x: -7.75 + x, y: BY - 0.02, z: 0.5 })))
    const ship = mkTray(); ship.add(many(new THREE.BoxGeometry(0.3, 0.023, 0.3), MAT.sub, ([x, z]) => [x, 0.05, z]), many(new THREE.BoxGeometry(0.26, 0.064, 0.26), MAT.emc, ([x, z]) => [x, 0.094, z])); bench.add(ship)
    const foil = new THREE.MeshStandardMaterial({ color: 0xb9c6d2, metalness: 0.6, roughness: 0.25, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide })
    const bag = group([box(1.56, 0.02, 0.92, foil), box(1.56, 0.02, 0.92, foil, { y: 0.24 }), box(1.56, 0.24, 0.02, foil, { z: 0.46 }), box(1.56, 0.24, 0.02, foil, { z: -0.46 }), box(0.02, 0.24, 0.92, foil, { x: 0.78 })]); bench.add(bag)
    const sealBar = box(0.07, 0.06, 1.0, new THREE.MeshStandardMaterial({ color: 0xd2542c, emissive: 0xff4a18, emissiveIntensity: 0.6 })), dry = box(0.26, 0.07, 0.2, M.cloth, { r: 0.02 }), card = kit.sign('습도 ●●●', { w: 0.3, h: 0.2, bg: '#ffffff', fg: '#2b6ea6', px: 128 }); card.rotation.x = -Math.PI / 2; bench.add(sealBar, dry, card)
    const cardboard = new THREE.MeshStandardMaterial({ color: 0xc99b63, roughness: 0.9 }), carton = group([box(1.3, 0.04, 1.1, cardboard), box(1.3, 0.5, 0.04, cardboard, { z: 0.53 }), box(1.3, 0.5, 0.04, cardboard, { z: -0.53 }), box(0.04, 0.5, 1.1, cardboard, { x: 0.63 })], { x: -4.62, y: BY - 0.01, z: 1.15 }), cs = kit.sign('출하', { w: 0.7, h: 0.28, bg: '#8a5a14' }); cs.position.set(0, 0.24, 0.555); carton.add(cs); bench.add(carton)
    // 릴 포장 예
    const reelG = group([cyl(0.42, 0.42, 0.03, M.blue), cyl(0.18, 0.18, 0.16, M.white, { y: 0.02 }), cyl(0.36, 0.36, 0.12, M.black, { y: 0.03 }), cyl(0.42, 0.42, 0.03, foil, { y: 0.16 })], { x: -5.95, y: BY + 0.42, z: 0.52 }); reelG.rotation.x = Math.PI / 2; const rs = kit.sign('릴', { w: 0.3, h: 0.24, bg: '#0b6fa8', px: 128 }); rs.position.set(-5.95, BY + 0.42, 0.74); bench.add(reelG, rs, box(0.5, 0.06, 0.24, M.dark, { x: -5.95, y: BY - 0.02, z: 0.6 }))
    root.add(bench)

    const COOL = 0.93
    const update = ({ beat, p, time }) => {
      const b = beat
      // ---- 번인 ----
      const open = b ? (b === 1 ? 1 - seg(p, 0.09, 0.14) : 0) : (1 - seg(p, 0.2, 0.3)) + seg(p, 0.74, 0.82), h = b ? 0 : pulse(p, 0.32, 0.72, 0.07), aft = b === 0 && p > 0.82
      door.rotation.y = open * 1.75
      boards.forEach((g, i) => { const a = b ? (b === 1 ? seg(p, 0.01 + i * 0.01, 0.05 + i * 0.01) : 1) : seg(p, 0.02 + i * 0.035, 0.09 + i * 0.035) * (1 - seg(p, 0.82 + (3 - i) * 0.02, 0.9 + (3 - i) * 0.02)); g.position.z = lerp(0.95 + (3 - i) * 0.42, 0, a) })
      alarm.forEach(t => { t.visible = aft && Math.sin(time * 7) > -0.5 })
      hotM.emissiveIntensity = h * 0.9; win.emissiveIntensity = h * 0.8; ovGlow.visible = h > 0.05; lampO.set(b === 0 ? (aft ? 'alarm' : 'run') : 'idle')
      const kb = b ? 1 : Math.round(lin(p, 0.3, 0.74) * 80) / 80, key = `${kb},${h.toFixed(1)}`; if (key !== bk) { bk = key; bs.redraw(drawB(kb, h)) }

      // ---- 핸들러: 운반판의 자리와 기울기 ----
      let cx = LD, cy = TY, cz = Z, tilt = 0, d0 = 0, d2 = 0, d1 = 0, press = 0, know = b > 1, held = [], where = 'in', ay = 2.0, axx = IN, k = 0
      if (b === 1) {
        if (p < 0.2) { const q = p / 0.2; where = q < 0.2 ? 'in' : q > 0.82 ? 'car' : 'arm'; k = arm.carry(q, { x: IN, y: TY + PH }, { x: LD, y: TY + PH }, null); axx = null } else { where = 'car'; axx = LD; ay = 2.0 }
        const back = seg(p, 0.2, 0.25), c1 = seg(p, 0.25, 0.29), in1 = seg(p, 0.29, 0.34), mid = seg(p, 0.42, 0.48), over = seg(p, 0.76, 0.82), out = seg(p, 0.84, 0.89), home = seg(p, 0.89, 0.95), fwd = seg(p, 0.95, 1)
        tilt = seg(p, 0.23, 0.28) * (1 - seg(p, 0.89, 0.93))
        cz = lerp(Z, -0.65, back) + (CZ + 0.02 + 0.65) * in1; press = pulse(p, 0.48, 0.76, 0.04)
        cz -= press * 0.42
        cx = lerp(LD, CX[0], c1); cx = lerp(cx, CX[1], mid); cx = lerp(cx, CX[2], over)
        cz = lerp(cz, -0.65, out); cx = lerp(cx, LD, home); cz = lerp(cz, Z, fwd)
        cy = lerp(TY, 1.7, tilt)
        d0 = pulse(p, 0.27, 0.36, 0.02); d2 = pulse(p, 0.82, 0.91, 0.02); know = p > 0.74
      } else if (b === 2) {
        // 결과에 따라 세 트레이를 차례로 들른다.
        const T = [[0.16, 0.26], [0.42, 0.52], [0.68, 0.78]], dn = at => seg(p, at, at + 0.06) * (1 - seg(p, at + 0.09, at + 0.15)), lo = TY + PH
        axx = lerp(LD, BX[0], seg(p, ...T[0])); axx = lerp(axx, BX[1], seg(p, ...T[1])); axx = lerp(axx, BX[2], seg(p, ...T[2]))
        ay = lerp(1.75, lo, Math.max(dn(0.01), dn(0.26), dn(0.52), dn(0.78))); held = BIN.map((x, i) => p > 0.07 && p < [0.33, 0.59, 0.85][x]); where = 'sort'
      } else if (b > 2) { where = 'sort'; held = BIN.map(() => false); axx = BX[2]; ay = 1.75 }
      if (axx !== null) arm.place(axx, ay)
      carrier.position.set(cx, cy, cz); carrier.rotation.x = tilt * Math.PI / 2
      pusher.position.set(cx, DK + (cy - DK) / 2, cz); pusher.scale.y = Math.max(0.02, cy - DK - 0.35 * tilt); pusher.position.y = DK + pusher.scale.y / 2; pusher.visible = tilt > 0.05
      doors[0].position.y = DK + d0 * COOL * 1.5; doors[2].position.y = DK + d2 * COOL * 1.5; doors[1].position.y = DK
      push.position.z = CZ + 0.35 - press * 0.5; push.position.y = 1.7
      pks.forEach((g, i) => {
        const [x, z] = OFF[i]; g.rotation.x = 0; g.tile.visible = know
        if (where === 'in') g.position.set(IN + x, TY - 0.01, Z + z); else if (where === 'arm') g.position.set(arm.head.position.x + x, arm.head.position.y - PH, Z + z)
        else if (where === 'car') { const t = tilt * Math.PI / 2; g.rotation.x = t; g.position.set(cx + x, cy - z * Math.sin(t), cz + z * Math.cos(t)) }
        else if (held[i]) g.position.set(axx + x, ay - PH, Z + z); else if (b === 2 && p <= 0.07) g.position.set(LD + x, TY, Z + z); else g.position.set(BX[BIN[i]] + x, TY - 0.01, Z + z)
      })
      cv.status(b === 1 || b === 2 ? 'run' : 'idle')

      // ---- 테스터 ----
      const run = b === 1 ? lin(p, 0.52, 0.72) : 0
      leds.forEach((l, i) => { const on = b === 1 && p > 0.52 && p < 0.78 && (run * 9 > i || run === 1); l.material.color.set(on ? 0x35e08a : 0x1b4a35) })
      const mode = b === 5 ? 2 : b === 1 && p > 0.5 || b > 1 ? 1 : 0, ka = mode === 2 ? Math.min(4, Math.floor(lin(p, 0.56, 0.98) * 5)) : mode ? (b === 1 ? Math.round(run * 40) / 40 : 1) : 0, keyA = mode + '/' + ka
      if (keyA !== ak) { ak = keyA; am.redraw(drawA(mode, ka)) }

      // ---- 외관 검사, 포장 ----
      const SX = -7.75, GX = -6.0, scan = b === 3
      cam.position.x = ray.position.x = SX + (scan ? OFF[Math.min(3, Math.floor(p * 8) % 4)][0] : 0); cam.position.z = ray.position.z = 1.15 + (scan ? (p < 0.5 ? -0.15 : 0.15) : 0); ray.visible = scan
      const inn = b === 4 ? seg(p, 0.06, 0.32) : b > 4 ? 1 : 0, toBox = b === 4 ? seg(p, 0.76, 0.95) : b > 4 ? 1 : 0, dk = b === 4 ? seg(p, 0.33, 0.46) : b > 4 ? 1 : 0, ck = b === 4 ? seg(p, 0.45, 0.58) : b > 4 ? 1 : 0
      const bx = lerp(GX, -4.72, toBox), lift = Math.sin(toBox * Math.PI) * 0.62
      bag.position.set(bx, BY + 0.02 + lift + toBox * 0.03, 1.15); bag.scale.x = lerp(1, 0.78, toBox)
      ship.position.set(lerp(SX, GX + 0.02, inn) + (bx - GX), BY + 0.04 * inn + lift + toBox * 0.03, 1.15); ship.scale.x = lerp(1, 0.8, toBox)
      dry.visible = dk > 0; card.visible = ck > 0
      dry.position.set(lerp(-7.0, GX - 0.35, dk) + (bx - GX), BY + 0.2 + lift, 1.02); card.position.set(lerp(-7.0, GX + 0.25, ck) + (bx - GX), BY + 0.235 + lift, 1.25)
      const sl = b === 4 ? pulse(p, 0.6, 0.76, 0.05) : 0; sealBar.position.set(GX - 0.78, BY + 0.5 - sl * 0.24, 1.15); sealBar.visible = b === 4 && p > 0.56 && p < 0.78
    }
    return {
      equipment: {
        'test-handler': { object: hand, beats: [1, 2], view: { target: [0.15, 1.05, -0.3], az: 0, el: 32, width: 8.6, height: 4.4 }, label: [2.75, 3.35, -1.0] },
        'ate-tester': { object: ate, beats: [1], view: { target: [-3.7, 1.9, -1.8], az: 8, el: 16, width: 9.8, height: 4.2 }, label: [AX, 3.75, AZ] },
        'burn-in-oven': { object: oven, beats: [0], view: { target: [6.7, 1.75, 0], az: -16, el: 24, width: 5.6, height: 4.6 }, label: [OX, 4.4, OZ] }
      },
      update
    }
  }
}
