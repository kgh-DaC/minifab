// 웨이퍼 테스트(EDS): 프로버가 웨이퍼를 탐침에 맞대고, 테스터가 칩마다 판정해 웨이퍼 맵을 채운다.
import { FIELD, FIELDS, wafer as makeWafer } from '../kit/wafer.js'
import { FONT } from '../kit/text.js'

const TWO = Math.PI * 2
// 설명용 가상 결과. 노광 칸 하나가 칩 하나이고 모두 12개다.
// 최종 불량은 0, 6, 8번이다. 10-dicing.js의 BAD와 같아야 10~14에서 같은 웨이퍼 맵이 이어진다.
const DIES = FIELDS.map(([x, y], f) => ({ f, x, y }))
const BAD = [0], COLD_BAD = 8, FIX = [4, 6, 10], LOST = 6
const GOOD = 'good', FAIL = 'bad', MEND = 'fix'
const LOOK = { good: ['#1f9d5b', '○', '양품'], bad: ['#d33d3d', '✕', '불량'], fix: ['#f2c230', '△', '수선 가능'] }

/** 칩 하나를 재는 동작. from은 바로 앞에 있던 칩, q는 순서 번호(소수 = 진행). 옮기기 → 올리기 → 접촉 → 내리기 */
const touch = (q, list, from, seg, lerp) => {
  const i = Math.min(list.length - 1, Math.floor(q)), f = q - i, a = FIELDS[i ? list[i - 1] : from], b = FIELDS[list[i]], k = seg(f, 0, 0.28)
  return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), up: seg(f, 0.28, 0.42) * (1 - seg(f, 0.86, 1)) }
}
const ALL = FIELDS.map((_, i) => i), FIX_FIELDS = FIX.map(i => DIES[i].f)
const HOT = [0.05, 0.48], COLD = [0.53, 0.96], MENDING = [0.06, 0.94]

export default {
  id: '09-eds',
  view: { target: [0.2, 2.2, -0.3], az: 0, el: 19, width: 18.6, height: 6.8 },
  timeline: [{ step: 0, dur: 13 }, { step: 1, dur: 15 }, { step: 2, dur: 30 }, { step: 3, dur: 18 }, { step: 4, dur: 13 }],

  section: {
    steps: [
      { set: {} },
      // 처음 닿는 순간 패드에 작은 자국이 생긴다.
      { set: { pad: { base: 0, spans: [[67, 70, 3.4], [56, 82, 5]] } }, during: [0.18, 0.24], fx: { type: 'rain', during: [0.1, 0.94], spans: [[65.5, 71.5]], color: '#b3261e', label: '탐침 접촉' } },
      { set: {}, fx: { type: 'rain', during: [0.06, 0.96], spans: [[65.5, 71.5]], color: '#1f6fc4', label: '시험 신호' } },
      { set: {}, fx: { type: 'rain', during: [0.08, 0.92], spans: [[65.5, 71.5]], color: '#1f6fc4', label: '재검사 신호' } },
      { set: {} }
    ]
  },

  build({ THREE, kit, group: root }) {
    const { M, box, cyl, group, glow, seg, lin, lerp, pulse } = kit
    const std = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o })
    const X0 = -1.6, DK = 0.75, TIP = 1.93, WR = 0.62, CH = 0.42 // CH: 척 윗면이 내려와 있을 때 탐침 끝과의 거리

    // ================= 프로버 =================
    const pro = group()
    const pc = kit.cover({ w: 4.4, h: 2.3, d: 3.6, deck: DK, front: 'none', left: 'none', right: 'glass', top: 'none', accent: M.blue, tower: false })
    pc.remove(...pc.children.filter(o => o.position.y > DK + 0.1 && (o.position.z > 1.5 || o.position.x < -2 && o.position.z > -1))) // 안쪽이 보이게 앞을 연다.
    pc.position.x = X0; pro.add(pc)
    // 윗판: 둥근 구멍에 프로브 카드가 끼워진다. 앞쪽 절반은 잘라서 보여 준다.
    const s = new THREE.Shape(); s.moveTo(-2.2, 0); s.lineTo(-2.2, 1.8); s.lineTo(2.2, 1.8); s.lineTo(2.2, 0); s.lineTo(1.06, 0); s.absarc(0, 0, 1.06, 0, Math.PI, false); s.closePath()
    const top = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 32 }), M.white); top.rotation.x = -Math.PI / 2; top.position.set(X0, 2.24, 0); top.castShadow = top.receiveShadow = true
    pro.add(top, box(1.15, 0.13, 0.03, M.blue, { x: X0 - 1.63, y: 2.235, shadow: false }), box(1.15, 0.13, 0.03, M.blue, { x: X0 + 1.63, y: 2.235, shadow: false }))
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.055, 10, 60), M.steel); ring.rotation.x = Math.PI / 2; ring.position.set(X0, 2.3, 0); pro.add(ring)
    // 앞뒤, 좌우, 위아래로 움직이는 척
    const xs = group([box(1.3, 0.12, 3.0, M.panel, { r: 0.02 }), box(0.08, 0.05, 2.9, M.chrome, { x: -0.4, y: 0.12 }), box(0.08, 0.05, 2.9, M.chrome, { x: 0.4, y: 0.12 })], { y: DK + 0.08 })
    pro.add(xs, ...[-1.15, 1.15].map(z => box(4.1, 0.06, 0.1, M.chrome, { x: X0, y: DK + 0.02, z })))
    const hot = std(0xaeb9c2, { metalness: 0.35, emissive: 0x000000 })
    const chuck = group([cyl(0.68, 0.68, 0.12, hot, { y: -0.12, seg: 48 }), cyl(0.5, 0.6, 0.06, M.dark, { y: -0.18, seg: 40 })]), post = cyl(0.26, 0.26, 1, M.steel), ys = box(1.1, 0.12, 0.9, M.white, { r: 0.03 })
    pro.add(chuck, post, ys)
    // 정렬용 카메라
    const camX = X0 - 1.2, cam = group([box(0.3, 0.34, 0.3, M.dark, { r: 0.03 }), cyl(0.1, 0.07, 0.12, M.chrome, { y: -0.12 }), box(0.1, 0.1, 1.2, M.panel, { y: 0.12, z: -0.7 })], { x: camX, y: 1.86 })
    const camRay = cyl(0.03, 0.09, 0.26, glow(0x2aa3e0, 0.55), { x: camX, y: TIP - CH + 0.03, shadow: false })
    pro.add(cam, camRay)
    // 웨이퍼 보관함과 이송 로봇
    pro.add(box(3.1, DK - 0.02, 2.3, M.white, { x: -5.5, y: 0.1, z: -0.45, r: 0.05 }), box(3.0, 0.1, 2.2, M.dark, { x: -5.5, z: -0.45 }), box(3.11, 0.07, 2.31, M.blue, { x: -5.5, y: 0.6, z: -0.45, shadow: false }), box(2.6, 0.05, 0.08, M.chrome, { x: -5.4, y: DK + 0.08, z: -0.45 }))
    const port = kit.loadPort(), fp = kit.foup(); port.position.set(-6.4, 0, 1.4); fp.position.set(-6.4, 0.9, 1.4)
    const robot = kit.robotArm({ railZ: -0.45, y: DK + 0.1, link: 1.0 })
    const w = makeWafer({ r: WR }); pro.add(port, fp, robot, w)
    w.draw(c => {
      c.fillStyle = '#8fa3ad'; c.fillRect(-1, -1, 2, 2)
      const h = FIELD - 0.035
      for (const d of DIES) {
        const l = d.x - h / 2, t = d.y - h / 2
        c.fillStyle = '#4e7f8f'; c.fillRect(l, t, h, h); c.fillStyle = '#39616e'; c.fillRect(l + 0.075, t + 0.075, h - 0.15, h - 0.15)
        c.fillStyle = '#e2b95f'
        for (let i = 0; i < 5; i++) for (const e of [0.022, h - 0.052]) { const k = h / 2 + (i - 2) * 0.065 - 0.015; c.fillRect(l + k, t + e, 0.03, 0.03); c.fillRect(l + e, t + k, 0.03, 0.03) } // 칩 둘레의 패드
      }
    }, 'dies')
    root.add(pro)
    const heat = kit.sign('실온', { w: 0.95, h: 0.34, bg: '#4a5b68' }); heat.position.set(X0 + 1.45, DK + 0.24, 1.6); heat.rotation.x = -0.2; pro.add(heat)

    // ================= 프로브 카드 =================
    const card = group(), pcb = std(0x1f7a55)
    card.add(cyl(1.0, 1.0, 0.06, pcb, { x: X0, y: 2.29, seg: 64 }), cyl(0.42, 0.42, 0.05, M.steel, { x: X0, y: 2.35, seg: 40 }), box(0.36, 0.13, 0.36, std(0xe9e2d2), { x: X0, y: TIP + 0.24 }))
    const m4 = new THREE.Matrix4(), tabs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.02, 0.05), std(0xe2b95f, { metalness: 0.5 }), 96)
    for (let i = 0; i < 96; i++) { const r = i < 52 ? 0.88 : 0.72, a = i < 52 ? i * TWO / 52 : i * TWO / 44; tabs.setMatrixAt(i, m4.makeTranslation(X0 + Math.cos(a) * r, 2.358, Math.sin(a) * r)) }
    const needles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.009, 0.004, 0.24, 6).translate(0, -0.12, 0), std(0xd9a441, { metalness: 0.5, roughness: 0.3 }), 64)
    for (let i = 0; i < 64; i++) needles.setMatrixAt(i, m4.makeTranslation((i % 8 - 3.5) * 0.03, 0, (Math.floor(i / 8) - 3.5) * 0.03))
    needles.position.set(X0, TIP + 0.24, 0)
    const spark = box(0.26, 0.05, 0.26, glow(0x35b6ff, 0.7), { x: X0, y: TIP, shadow: false })
    card.add(tabs, needles, spark)
    // 확대 화면: 바늘 같은 탐침, 자국이 남는 패드, 수선
    const drawZoom = ({ gap, sig, mark, mode, k, ok }) => (c, W, H) => {
      c.fillStyle = '#101c26'; c.fillRect(0, 0, W, H)
      c.textBaseline = 'middle'; c.textAlign = 'center'
      let text = '', tone = '#c9d5de'
      if (mode === 'align') {
        const off = (1 - k) * 0.12, r = H * 0.13
        for (let i = 0; i < 4; i++) { const x = W * (0.2 + i * 0.2), y = H * 0.4; c.fillStyle = '#dcb25a'; c.fillRect(x - r + off * W, y - r + off * H * 0.8, r * 2, r * 2); c.strokeStyle = '#5fd0ff'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r * 0.5, 0, 7); c.moveTo(x - r * 0.85, y); c.lineTo(x + r * 0.85, y); c.moveTo(x, y - r * 0.85); c.lineTo(x, y + r * 0.85); c.stroke() }
        text = k >= 1 ? '패드 위치 맞음 ✓' : '패드 위치 맞추는 중'; tone = k >= 1 ? '#49e29b' : '#c9d5de'
      } else if (mode === 'repair') {
        // 고장 난 줄의 퓨즈를 끊고 여분 줄을 잇는다.
        const cw = W * 0.095
        for (let i = 0; i < 7; i++) {
          const x = W * 0.07 + i * W * 0.125, spare = i === 6, dead = i === 3, live = spare ? k > 0.55 : !(dead && k > 0.3)
          c.strokeStyle = live ? '#5fd0ff' : '#50626f'; c.lineWidth = 7; c.beginPath(); c.moveTo(x + cw / 2, H * 0.12)
          if (dead && k > 0.3 || spare && k <= 0.55) { c.lineTo(x + cw / 2, H * 0.17); c.moveTo(x + cw / 2, H * 0.26) }
          c.lineTo(x + cw / 2, H * 0.32); c.stroke()
          for (let j = 0; j < 3; j++) { c.fillStyle = dead ? (k > 0.3 ? '#46545f' : '#d33d3d') : spare ? (k > 0.55 ? '#1f9d5b' : '#7a8893') : '#2f7fae'; c.fillRect(x, H * (0.32 + j * 0.115), cw, H * 0.095) }
          if (dead && k <= 0.3) { c.fillStyle = '#fff'; c.font = `700 ${H * 0.1}px ${FONT}`; c.fillText('✕', x + cw / 2, H * 0.485) }
          if (spare) { c.fillStyle = '#fff'; c.font = `700 ${H * 0.07}px ${FONT}`; c.fillText('여분', x + cw / 2, H * 0.72) }
        }
        c.strokeStyle = '#5fd0ff'; c.lineWidth = 5; c.beginPath(); c.moveTo(W * 0.05, H * 0.12); c.lineTo(W * 0.95, H * 0.12); c.stroke()
        text = k <= 0.3 ? '불량 셀 찾음' : k <= 0.55 ? '퓨즈 끊기' : k <= 0.8 ? '여분 셀로 연결' : ok ? '재검사: 양품 ○' : '재검사: 불량 ✕'
        tone = k > 0.8 ? (ok ? '#49e29b' : '#ff8a8a') : '#ffd43b'
      } else {
        const tip0 = H * 0.54, surf = lerp(H * 0.7, H * 0.5, gap), hit = surf < tip0
        c.fillStyle = '#1f7a55'; c.fillRect(W * 0.06, H * 0.06, W * 0.88, H * 0.09); c.fillStyle = '#e9e2d2'; c.fillRect(W * 0.14, H * 0.15, W * 0.72, H * 0.06)
        c.fillStyle = '#4e7f8f'; c.fillRect(0, surf + H * 0.04, W, H * 0.77 - surf - H * 0.04)
        for (let i = 0; i < 6; i++) {
          const x = W * (0.2 + i * 0.12), ty = Math.min(tip0, surf + (hit ? 3 : 0)), bow = (tip0 - ty) * 1.5 + 4
          c.fillStyle = '#dcb25a'; c.fillRect(x - W * 0.04, surf, W * 0.08, H * 0.045)
          if (mark) { c.fillStyle = '#7d5a1c'; c.fillRect(x - 6, surf, 16, 5) }
          c.strokeStyle = '#f0c96a'; c.lineWidth = 7; c.lineCap = 'round'
          c.beginPath(); c.moveTo(x, H * 0.21); c.quadraticCurveTo(x + bow, (H * 0.21 + ty) / 2, x, ty); c.stroke()
          if (hit && sig >= 0) { const u = (sig + i * 0.37) % 1, t = i % 2 ? u : 1 - u, y = lerp(H * 0.21, ty, t), xx = x + 2 * t * (1 - t) * bow; c.fillStyle = i % 2 ? '#5fd0ff' : '#7dffb0'; c.beginPath(); c.arc(xx, y, 11, 0, 7); c.fill() }
        }
        text = hit ? '접촉: 신호 ↓ 응답 ↑' : '탐침과 패드'; tone = hit ? '#5fd0ff' : '#c9d5de'
      }
      c.fillStyle = '#22333f'; c.fillRect(0, H * 0.79, W, H * 0.21)
      c.fillStyle = tone; c.font = `700 ${H * 0.115}px ${FONT}`; c.fillText(text, W / 2, H * 0.9)
    }
    const zoom = kit.screen(2.7, 1.75, drawZoom({ gap: 0, sig: -1, mode: 'touch' }), { px: 640 }); zoom.position.set(-5.5, 2.75, -1.4)
    const zoomTag = kit.sign('탐침 확대', { w: 1.3, h: 0.36, bg: '#1b6a4a' }); zoomTag.position.set(-5.5, 1.6, -1.36)
    card.add(zoom, zoomTag, box(2.82, 1.87, 0.1, M.black, { x: -5.5, y: 1.815, z: -1.47, r: 0.04 }), box(0.14, 3.4, 0.14, M.panel, { x: -5.5, y: 0.1, z: -1.68 }))
    root.add(card)

    // ================= 테스터 =================
    const tst = group(), CX = 7.1
    tst.add(box(2.5, 4.1, 1.9, M.white, { x: CX, y: 0.12, z: -1.5, r: 0.06 }), box(2.4, 0.12, 1.8, M.dark, { x: CX, z: -1.5 }), box(2.51, 0.08, 1.91, M.teal, { x: CX, y: 3.6, z: -1.5, shadow: false }))
    for (const sx of [-0.6, 0.6]) {
      tst.add(box(1.08, 3.2, 0.04, M.panel, { x: CX + sx, y: 0.3, z: -0.54, r: 0.015 }), box(0.05, 0.5, 0.06, M.dark, { x: CX + sx * 0.18, y: 1.7, z: -0.5 }))
      for (let i = 0; i < 5; i++) tst.add(box(0.8, 0.05, 0.02, M.grey, { x: CX + sx, y: 2.75 + i * 0.12, z: -0.51, shadow: false }))
    }
    const tower = kit.signalTower(); tower.position.set(CX + 0.9, 4.2, -1.9); tst.add(tower)
    // 테스트 헤드와 팔
    const HX = 1.35, HZ = -1.75
    tst.add(box(0.5, 4.5, 0.5, M.panel, { x: HX, y: 0.1, z: HZ, r: 0.04 }), box(1.0, 0.12, 1.0, M.dark, { x: HX, z: HZ }))
    const head = group([box(2.3, 1.0, 1.9, M.white, { x: X0, y: 0.16, z: -0.15, r: 0.08 }), box(2.31, 0.08, 1.91, M.teal, { x: X0, y: 0.42, z: -0.15, shadow: false }), cyl(0.92, 0.92, 0.16, M.dark, { x: X0, seg: 48 }),
      box(0.72, 0.7, 0.72, M.blue, { x: HX, y: 0.25, z: HZ, r: 0.05 }), box(HX - X0 - 0.6, 0.32, 0.36, M.white, { x: (HX + X0) / 2 + 0.3, y: 0.45, z: HZ + 0.15, r: 0.04 }), box(0.36, 0.32, 1.0, M.white, { x: X0 + 0.75, y: 0.45, z: -1.3, r: 0.04 })])
    const headTag = kit.sign('테스트 헤드', { w: 1.5, h: 0.4, bg: '#23716e' }); headTag.position.set(X0, 0.78, 0.82); head.add(headTag); tst.add(head)
    const cable = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.BufferGeometry(), M.dark); tst.add(m); return m })
    let cableY = NaN
    const setCable = y => {
      if (Math.abs(y - cableY) < 0.01) return
      cableY = y
      cable.forEach((m, i) => {
        m.geometry.dispose()
        const o = (i - 1) * 0.2
        m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[X0 + 1.1, y + 0.85, -0.5 + o], [X0 + 1.9, y + 0.95, -0.7 + o], [2.4, 3.3 + (y - 2.4) * 0.3, -1.6 + o], [4.4, 3.2, -1.9 + o], [CX - 1.2, 3.35, -1.6 + o]].map(v => new THREE.Vector3(...v))), 28, 0.075, 8)
      })
    }
    // 웨이퍼 맵 화면
    const drawMap = ({ st, title, iv, burn, final }) => (c, W, H) => {
      c.fillStyle = '#101c26'; c.fillRect(0, 0, W, H)
      const r = H * 0.405, cx = W * 0.33, cy = H * 0.56
      c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = `700 ${H * 0.085}px ${FONT}`; c.fillText(title, W * 0.04, H * 0.075)
      if (iv >= 0) {
        c.strokeStyle = '#6d8292'; c.lineWidth = 4; c.beginPath(); c.moveTo(W * 0.12, H * 0.2); c.lineTo(W * 0.12, H * 0.86); c.lineTo(W * 0.62, H * 0.86); c.stroke()
        c.fillStyle = '#c9d5de'; c.font = `700 ${H * 0.065}px ${FONT}`; c.fillText('전류', W * 0.14, H * 0.22); c.fillText('전압', W * 0.5, H * 0.93)
        for (let g = 0; g < 3; g++) { c.strokeStyle = ['#5fd0ff', '#7dffb0', '#ffd43b'][g]; c.lineWidth = 6; c.beginPath(); const e = Math.max(0, Math.min(1, iv * 3 - g)); for (let i = 0; i <= 40 * e; i++) { const t = i / 40; c[i ? 'lineTo' : 'moveTo'](W * (0.12 + 0.48 * t), H * (0.86 - (0.2 + g * 0.17) * (1 - Math.exp(-t * 6)))) } c.stroke() }
      } else {
        c.fillStyle = burn > 0 ? `rgb(${Math.round(92 + 110 * burn)},${Math.round(110 - 10 * burn)},${Math.round(124 - 60 * burn)})` : '#5c6e7c'; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill()
        const d = r * (FIELD - 0.036)
        c.textAlign = 'center'; c.font = `700 ${d * 0.62}px ${FONT}`
        DIES.forEach((q, i) => {
          const x = cx + q.x * r, y = cy + q.y * r, l = LOOK[st[i]]
          c.fillStyle = l ? l[0] : '#25343f'; c.fillRect(x - d / 2, y - d / 2, d, d)
          if (l) { c.fillStyle = st[i] === MEND ? '#2a2204' : '#fff'; c.fillText(l[1], x, y + d * 0.04) }
        })
      }
      const n = k => st.filter(v => v === k).length, done = st.filter(Boolean).length
      c.textAlign = 'left'
      ;[GOOD, FAIL, MEND].forEach((k, i) => {
        const y = H * (0.24 + i * 0.135), l = LOOK[k], x = W * 0.665
        c.fillStyle = l[0]; c.fillRect(x, y - H * 0.045, H * 0.09, H * 0.09); c.fillStyle = k === MEND ? '#2a2204' : '#fff'; c.font = `700 ${H * 0.07}px ${FONT}`; c.textAlign = 'center'; c.fillText(l[1], x + H * 0.045, y + 2)
        c.textAlign = 'left'; c.fillStyle = '#e3ebf0'; c.font = `700 ${H * 0.062}px ${FONT}`; c.fillText(`${l[2]} ${n(k)}`, x + H * 0.12, y)
      })
      c.fillStyle = '#9fb1bd'; c.font = `700 ${H * 0.052}px ${FONT}`; c.fillText(final ? `수율 = ${n(GOOD)} ÷ ${DIES.length}` : `검사한 칩 ${done} / ${DIES.length}`, W * 0.655, H * 0.68)
      c.fillStyle = final ? '#49e29b' : '#fff'; c.font = `700 ${H * 0.13}px ${FONT}`; c.fillText(done ? `${(n(GOOD) / done * 100).toFixed(1)}%` : '– %', W * 0.655, H * 0.81)
      c.fillStyle = '#9fb1bd'; c.font = `700 ${H * 0.045}px ${FONT}`; c.fillText('설명용 가상 결과', W * 0.655, H * 0.93)
    }
    const none = DIES.map(() => null)
    const MX = 3.75, map = kit.screen(3.3, 2.3, drawMap({ st: none, title: '웨이퍼 맵', iv: -1, burn: 0 }), { px: 860 }); map.position.set(MX, 2.3, 0.4)
    tst.add(map, box(3.44, 2.44, 0.1, M.black, { x: MX, y: 1.08, z: 0.33, r: 0.04 }), box(0.16, 1.1, 0.16, M.dark, { x: MX, y: 0.05, z: 0.28 }), box(1.7, 0.08, 0.9, M.dark, { x: MX, z: 0.3, r: 0.02 }))
    root.add(tst)

    const LOW = TIP - CH, S = { foup: { x: -6.4, y: 1.32, z: 1.4, rail: -6.3 }, chuck: { x: X0 - 1.2, y: LOW, z: 0, rail: -4.35 } }
    const cHot = new THREE.Color(0xe0401a), cCold = new THREE.Color(0x1f7fe0)
    let zKey = '', mKey = ''

    const update = ({ beat, p, time }) => {
      // 척의 위치: ox, oz는 카드 중심에서 벗어난 거리, up은 0(내림)~1(접촉)
      let ox = 0, oz = 0, h = 0, on = true, dock = beat > 0 && beat < 4 ? 1 : 0, warm = 0, cold = 0, label = '실온', tint = '#4a5b68', ray = false
      let z = { gap: 0, sig: -1, mark: beat > 0, mode: 'touch', k: 0, ok: true }, title = '웨이퍼 맵', iv = -1, burn = 0
      const st = none.slice(), park = S.chuck, near = 1 - 0.14 / CH
      const go = q => { ox = -q.x * WR; oz = -q.y * WR; h = lerp(near, 1.02, q.up) }
      const judge = (i, frozen) => BAD.includes(i) || frozen && i === COLD_BAD ? FAIL : FIX.includes(i) ? MEND : GOOD
      if (beat === 0) {
        if (p < 0.5) { on = false; ox = -1.2; robot.transfer(p / 0.5, S.foup, S.chuck, w) } else {
          robot.park(park)
          // 카메라 아래에서 두 점을 보고 카드 아래로 간다.
          const a = seg(p, 0.55, 0.6) - seg(p, 0.66, 0.71), b = seg(p, 0.66, 0.71) - seg(p, 0.76, 0.8)
          ox = lerp(-1.2 + a * 0.3 - b * 0.3, -FIELDS[0][0] * WR, seg(p, 0.8, 0.95)); oz = -FIELDS[0][1] * WR * seg(p, 0.8, 0.95); h = near * seg(p, 0.86, 0.96)
          ray = p > 0.52 && p < 0.79
        }
        z = { ...z, mode: 'align', k: lin(p, 0.54, 0.78) }
      } else if (beat === 1) {
        dock = seg(p, 0, 0.12)
        title = p < 0.5 ? '기본 전기 특성' : '웨이퍼 번인'
        const a = FIELDS[0], b = FIELDS[5], m = FIELDS[6], k = seg(p, 0.05, 0.13), k2 = seg(p, 0.5, 0.55)
        go({ x: lerp(lerp(a[0], b[0], k), m[0], k2), y: lerp(lerp(a[1], b[1], k), m[1], k2), up: pulse(p, 0.15, 0.49, 0.05) + pulse(p, 0.56, 0.96, 0.04) })
        z.mark = p > 0.21
        if (p < 0.5) iv = lin(p, 0.22, 0.46); else { burn = warm = pulse(p, 0.55, 0.97, 0.06); if (warm > 0.3) { label = '열·전압'; tint = '#b3411a' } }
        robot.park(park)
      } else if (beat === 2) {
        const c = p > 0.505, r = c ? COLD : HOT, q = lin(p, ...r) * 12
        go(touch(q, ALL, c ? 11 : 6, seg, lerp))
        if (p > HOT[1] && !c || p >= COLD[1]) h = near
        warm = 1 - seg(p, 0.47, 0.51); warm *= seg(p, 0, 0.03); cold = seg(p, 0.5, 0.54)
        label = c ? '저온' : '고온'; tint = c ? '#1f5f94' : '#b3411a'; title = c ? '저온 기능 검사' : '고온 기능 검사'
        DIES.forEach((d, i) => { const t = q - d.f; if (c) st[i] = judge(i, t > 0.7); else if (t > 0.7) st[i] = judge(i, false) })
        robot.park(park)
      } else if (beat === 3) {
        const q = lin(p, ...MENDING) * FIX.length, i = Math.min(FIX.length - 1, Math.floor(q)), f = q - i
        // 먼저 셀을 바꾸고(신호로 퓨즈를 끊음) 같은 접촉에서 다시 검사한다.
        go(touch(q, FIX_FIELDS, 11, seg, lerp))
        if (p >= MENDING[1]) h = near
        DIES.forEach((_, n) => { st[n] = judge(n, true) })
        FIX.forEach((d, n) => { if (q - n > 0.84) st[d] = d === LOST ? FAIL : GOOD })
        z = { ...z, mode: 'repair', k: p < MENDING[0] ? 0 : Math.min(1, f / 0.96), ok: FIX[i] !== LOST }
        if (p >= MENDING[1]) z.k = 1
        title = '수선과 재검사'
        robot.park(park)
      } else {
        DIES.forEach((_, n) => { st[n] = FIX.includes(n) && n !== LOST ? GOOD : n === LOST ? FAIL : judge(n, true) })
        title = p > 0.25 ? '웨이퍼 맵 저장 ✓' : '웨이퍼 맵 저장 중'
        dock = 1 - seg(p, 0.02, 0.2)
        const last = FIELDS[FIX_FIELDS.at(-1)], k = seg(p, 0.06, 0.26)
        ox = lerp(-last[0] * WR, -1.2, k); oz = lerp(-last[1] * WR, 0, k); h = near * (1 - seg(p, 0, 0.12))
        if (p > 0.3) { on = false; robot.transfer((p - 0.3) / 0.7, S.chuck, S.foup, w) } else robot.park(park)
      }
      const y = LOW + CH * Math.min(h, 1) - (h > 0.9 ? 0.022 : 0)
      const cx = X0 + ox
      chuck.position.set(cx, y, oz)
      ys.position.set(cx, DK + 0.31, oz); xs.position.x = cx
      post.scale.y = y - 0.18 - DK - 0.36; post.position.set(cx, DK + 0.36 + post.scale.y / 2, oz)
      if (on) w.position.set(cx, y, oz)
      camRay.visible = ray
      hot.emissive.setRGB(0, 0, 0)
      if (warm > 0) hot.emissive.copy(cHot).multiplyScalar(warm * 0.75); else if (cold > 0) hot.emissive.copy(cCold).multiplyScalar(cold * 0.7)
      heat.setText(label, tint)

      const contact = h > 0.97
      needles.scale.y = contact ? 0.93 : 1
      spark.visible = contact
      spark.position.y = TIP + 0.03 + 0.18 * ((time * 1.6) % 1)
      head.position.y = lerp(3.3, 2.4, dock)
      setCable(head.position.y)
      tower.set(beat > 0 && beat < 4 ? 'run' : 'idle')

      z.gap = Math.round(Math.max(0, (h - near) / (1.02 - near)) * 12) / 12
      z.sig = contact && z.mode === 'touch' ? Math.round((time * 0.9 % 1) * 14) / 14 : -1
      z.k = Math.round(z.k * 24) / 24
      const zk = [z.gap, z.sig, z.mark, z.mode, z.k, z.ok].join()
      if (zk !== zKey) { zKey = zk; zoom.redraw(drawZoom(z)) }
      iv = iv < 0 ? iv : Math.round(iv * 40) / 40; burn = Math.round(burn * 10) / 10
      const mk = [title, iv, burn, st.map(v => v?.[0] ?? '-').join('')].join()
      if (mk !== mKey) { mKey = mk; map.redraw(drawMap({ st, title, iv, burn, final: beat === 4 })) }
    }

    return {
      equipment: {
        'wafer-prober': { object: pro, beats: [0, 1, 2, 3], view: { target: [-3.2, 1.75, 0], az: 0, el: 17, width: 8.2, height: 4.5 }, label: [-1.9, 0.22, 1.9] },
        'probe-card': { object: card, beats: [1, 2, 3], view: { target: [-3.4, 2.35, -0.4], az: 0, el: 9, width: 7, height: 3.7 }, label: [-5.5, 3.75, -1.4] },
        'wafer-tester': { object: tst, beats: [1, 2, 3, 4], view: { target: [3.2, 2.35, -0.3], az: -4, el: 12, width: 11.4, height: 5 }, label: [6.0, 4.75, -1.5] }
      },
      update
    }
  }
}
