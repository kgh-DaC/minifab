// 이온주입: (포토에서 가림막을 만들어 옴) → 이온주입기 → 감광액 제거 → 급속 열처리 → 면저항 계측
import { AFTER, OPEN, at } from '../section/handoff.js'
import { FILM } from '../kit/wafer.js'
import { FONT } from '../kit/text.js'

const DOPED = '#6fae7a', RAW = '#c2b866' // 활성화된 뒤와 앞의 불순물 색(단면과 같다)

export default {
  id: '05-implant',
  signX: 3.6,
  view: { target: [0.1, 1.8, -0.1], az: 0, el: 22, width: 20.6, height: 6.8 },
  timeline: [{ step: 0, dur: 13 }, { step: 1, dur: 13 }, { step: 2, dur: 15 }, { step: 3, dur: 10 }, { step: 4, dur: 13 }, { step: 5, dur: 11 }],
  section: {
    steps: [
      // 도포 → 노광 → 현상을 짧게 되짚고, 가림막이 완성된 뒤 운반차가 들어온다.
      {
        set: { pr: at(14, 0), prx: 0 }, during: [0.42, 0.56],
        via: [{ set: { pr: 14 }, during: [0.06, 0.2] }, { set: { pr: at(14, 0), prx: at(0, 14) }, during: [0.26, 0.38] }],
        fx: [{ type: 'rain', during: [0.03, 0.2], color: '#d9731a', label: '감광액' }, { type: 'light', during: [0.24, 0.38], spans: OPEN }, { type: 'rain', during: [0.41, 0.56], label: '현상액' }]
      },
      { set: {} },
      { set: { si: at(46, 38), imp: at(0, 8) }, during: [0.16, 0.95], fx: { type: 'rain', during: [0.1, 0.97], color: '#7a3ff0', label: '이온' } },
      { set: { pr: 0 }, during: [0.2, 0.75], fx: { type: 'rain', during: [0.15, 0.85], label: '제거·세정액' } },
      { set: { ...AFTER['05-implant'], imp: 0 }, morph: ['imp', 'dop'], during: [0.4, 0.56], names: { dop: '불순물(활성화됨)' }, fx: { type: 'rain', during: [0.3, 0.62], color: '#e2571a', label: '램프 열' } },
      { set: {}, names: { dop: '불순물(활성화됨)' } }
    ]
  },

  build({ THREE, kit, group: root }) {
    const { M, box, cyl, group, glow, shell, seg, lin, lerp, pulse, paintPattern, mixColor } = kit
    const PI = Math.PI
    const ringX = (r, t, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 40), mat); m.rotation.y = PI / 2; m.position.set(x, y, z); m.castShadow = true; return m }
    const label = (parent, t, x, y, z, w, bg = '#33566b') => { const s = kit.sign(t, { w, h: 0.32, bg }); s.position.set(x, y, z); parent.add(s); return s }

    // ================= 이온주입기 =================
    const imp = group([], { x: -3.2, z: -1.1 }), DK = 0.7, BY = 1.75
    const ic = kit.cover({ w: 11, h: 3.35, d: 4.4, deck: DK, front: 'none', left: 'glass', right: 'solid', top: 'none', accent: M.blue, frontRail: false })
    imp.add(ic, box(11, 0.7, 0.03, M.glass, { y: DK, z: 2.17 }))
    // 이온 소스
    const SX = -4.3, SZ = 1.25
    imp.add(box(1.3, 1.5, 1.0, M.white, { x: SX, y: DK, z: SZ + 0.1, r: 0.05 }), box(1.32, 0.08, 1.02, M.amber, { x: SX, y: DK + 1.2, z: SZ + 0.1, shadow: false }))
    const srcGlow = cyl(0.2, 0.2, 0.06, glow(0xb07cff), { seg: 24, shadow: false }); srcGlow.rotation.x = PI / 2; srcGlow.position.set(SX, BY, SZ - 0.42); imp.add(srcGlow)
    label(imp, '이온 소스', SX, DK + 0.75, SZ + 0.62, 1.15)
    // 90도 자석: 굽은 투명 관, 아래 철심, 안팎 구리 코일
    const CX = -2.9, RB = 1.4, TW = 0.3, Z0 = 0.35 // 휘는 중심은 (CX, Z0)
    const sector = (r0, r1, h, mat, y) => {
      const s = new THREE.Shape()
      s.absarc(0, 0, r1, PI / 2, PI, false); s.absarc(0, 0, r0, PI, PI / 2, true); s.closePath()
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 28 }).rotateX(-PI / 2), mat)
      m.position.set(CX, y, Z0); m.castShadow = !mat.transparent; m.receiveShadow = true
      imp.add(m)
      return m
    }
    sector(0.72, 2.05, 0.42, M.blue, DK + 0.03); sector(0.85, 1.92, 0.06, M.dark, DK + 0.45)
    sector(RB + TW, RB + TW + 0.04, 0.6, M.glass, BY - 0.3); sector(RB - TW - 0.04, RB - TW, 0.6, M.glass, BY - 0.3)
    sector(0.72, 0.98, 0.5, M.copper, DK + 0.45); sector(1.82, 2.05, 0.5, M.copper, DK + 0.45)
    imp.add(box(0.7, 0.55, 0.02, M.glass, { x: SX, y: BY - 0.28, z: SZ - 0.62 }))
    label(imp, '질량 선별 자석', -2.55, DK + 0.25, Z0 + 0.13, 1.5)
    // 슬릿: 좁은 틈
    const BZ = Z0 - RB, SLX = -2.45
    for (const s of [-1, 1]) imp.add(box(0.1, 0.95, 0.42, M.dark, { x: SLX, y: BY - 0.45, z: BZ + s * 0.31 }))
    label(imp, '슬릿', SLX, BY + 0.72, BZ, 0.7)
    // 가속관
    const accGlass = new THREE.MeshStandardMaterial({ color: 0xcfe5f2, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide })
    const at0 = cyl(0.36, 0.36, 3.0, accGlass, { open: true, shadow: false }); at0.rotation.z = PI / 2; at0.position.set(-0.45, BY, BZ); imp.add(at0)
    for (let i = 0; i < 8; i++) imp.add(ringX(0.46, 0.055, i % 2 ? M.steel : M.copper, -1.8 + i * 0.385, BY, BZ), box(0.08, BY - 0.46 - DK, 0.12, M.panel, { x: -1.8 + i * 0.385, y: DK, z: BZ }))
    label(imp, '가속관', -0.45, BY + 0.85, BZ, 0.95)
    // 웨이퍼 챔버
    const WX = 3.0, cham = group([], { x: WX, y: DK, z: BZ })
    cham.add(box(2.1, 0.1, 2.0, M.steel), box(2.1, 2.2, 0.07, M.panel, { z: -0.97 }), box(0.07, 2.2, 1.95, M.panel, { x: 1.02 }), box(2.1, 0.07, 2.0, M.glass, { y: 2.2 }), box(2.1, 2.2, 0.03, M.glass, { z: 0.98 }))
    for (const [y, h, z, d] of [[0, 0.68, 0, 1.95], [1.42, 0.8, 0, 1.95], [0.68, 0.74, -0.68, 0.6], [0.68, 0.74, 0.68, 0.6]]) cham.add(box(0.05, h, d, M.glass, { x: -1.03, y, z }))
    imp.add(cham)
    label(imp, '웨이퍼 챔버', WX, DK + 0.14, BZ + 1.05, 1.25)
    const holder = group([], { x: WX + 0.25, y: BY, z: BZ }), disk = cyl(0.62, 0.62, 0.08, M.dark, { seg: 44 }), iw = kit.wafer({ r: 0.6 })
    disk.rotation.z = PI / 2; disk.position.set(0.05, 0, 0); iw.rotation.z = PI / 2; iw.position.x = 0
    const stem = box(0.12, 1, 0.12, M.steel)
    holder.add(disk, iw); imp.add(holder, stem)
    const track = box(0.2, 0.06, 1.7, M.dark, { x: WX + 0.35, y: DK + 0.1, z: BZ }); imp.add(track)
    // 정면에서 본 웨이퍼 화면
    const drawW = k => (c, W, H) => {
      c.fillStyle = '#101a22'; c.fillRect(0, 0, W, H)
      const cx = W * 0.5, cy = H * 0.42, r = H * 0.34
      c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip()
      c.fillStyle = FILM.resist; c.fillRect(0, 0, W, H)
      const y1 = cy - r + 2 * r * k
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const x = cx - r + (i + 0.22) * r * 0.4, y = cy - r + (j + 0.22) * r * 0.4; c.fillStyle = y < y1 ? '#d8cf6e' : '#aeb9c4'; c.fillRect(x, y, r * 0.23, r * 0.23) }
      if (k > 0 && k < 1) { c.fillStyle = 'rgba(176,124,255,.85)'; c.fillRect(cx - r, y1 - 6, 2 * r, 12) }
      c.restore()
      c.strokeStyle = '#dfe8ee'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke()
      c.fillStyle = '#eaf1f5'; c.font = `700 ${H * 0.115}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.fillText(k >= 1 ? '주입 완료' : k > 0 ? `주입 중 ${Math.round(k * 100)}%` : '주입 전', cx, H * 0.88)
    }
    const mon = kit.screen(1.3, 1.1, drawW(0), { px: 400 }); mon.position.set(4.6, 2.55, 2.27)
    imp.add(box(1.42, 1.22, 0.07, M.black, { x: 4.6, y: 1.94, z: 2.2, r: 0.03 }), box(0.12, 1.3, 0.1, M.dark, { x: 4.6, y: 0.7, z: 2.17 }), mon)
    let monK = 0
    // 이온: 가벼운 것(작은 점), 고른 것(중간), 무거운 것(큰 점)
    const N = 78, ballGeo = new THREE.SphereGeometry(1, 10, 8)
    const kinds = [{ c: 0x18a0e0, s: 0.045, R: 0.92 }, { c: 0x8a3dff, s: 0.06, R: RB }, { c: 0xe0621a, s: 0.082, R: 2.5 }].map((k, i) => {
      const m = new THREE.InstancedMesh(ballGeo, glow(k.c), N); m.frustumCulled = false; m.raycast = () => {}; imp.add(m)
      // 관 벽에 닿는 각도
      let hit = PI / 2
      if (i !== 1) for (let a = 0; a < PI / 2; a += 0.01) {
        const x = SX + k.R - k.R * Math.cos(a), z = Z0 - k.R * Math.sin(a), d = Math.hypot(x - CX, z - Z0)
        if (Math.abs(d - RB) > TW - 0.03) { hit = a; break }
      }
      return { ...k, m, hit }
    })
    const post = (x, y0, y1, z) => imp.add(cyl(0.018, 0.018, y1 - y0, M.dark, { x, y: y0, z, seg: 6 }))
    // 막힌 이온의 이름표: 가벼운 것은 안쪽 벽, 무거운 것은 바깥벽에 닿는다.
    label(imp, '가벼운 이온 ✕', -2.45, BY - 0.24, 0.42, 1.25, '#0f6f9f'); post(-2.45, DK, BY - 0.38, 0.4)
    const hv = kinds[2], hx = SX + hv.R - hv.R * Math.cos(hv.hit) - 0.1, hz = Z0 - hv.R * Math.sin(hv.hit) - 0.5
    label(imp, '무거운 이온 ✕', hx, BY + 0.55, hz, 1.25, '#a8440c'); post(hx, DK, BY + 0.4, hz - 0.02)
    post(-0.45, BY + 0.48, BY + 0.72, BZ - 0.02); post(SLX, BY + 0.3, BY + 0.58, BZ - 0.33)
    // 가림막 모형 대신 단면 그림이 주입 깊이를 보여 준다.

    // ================= 운반차: 포토에서 가림막을 만들어 돌아온 웨이퍼 =================
    const cart = group([box(1.25, 0.5, 1.05, M.white, { y: 0.12, r: 0.08 }), box(1.27, 0.07, 1.07, M.amber, { y: 0.32, shadow: false })])
    for (const x of [-0.42, 0.42]) for (const z of [-0.36, 0.36]) { const w = cyl(0.12, 0.12, 0.09, M.dark, { seg: 16 }); w.rotation.x = PI / 2; w.position.set(x, 0.12, z); cart.add(w) }
    const cpod = kit.foup(); cpod.position.y = 0.62; cart.add(cpod)
    const cs = label(cart, '포토에서 가림막 완성', 0, 1.72, 0.2, 2.1, '#7a4a08')

    // ================= 감광액 제거와 세정(장비 목록에 없는 작은 설비) =================
    const strip = group([], { x: 3.85, z: 2.6 })
    strip.add(box(1.7, 0.75, 1.5, M.white, { r: 0.05 }), box(1.72, 0.05, 1.52, M.teal, { y: 0.56, shadow: false }), cyl(0.7, 0.64, 0.2, new THREE.MeshStandardMaterial({ color: 0xdfe7ec, side: THREE.DoubleSide }), { y: 0.75, open: true, seg: 40 }), cyl(0.12, 0.15, 0.24, M.dark, { y: 0.75 }), cyl(0.05, 0.05, 1.0, M.steel, { x: -0.62, y: 0.75, z: -0.6 }))
    const sArm = box(0.07, 0.07, 0.86, M.steel, { x: -0.31, y: 1.7, z: -0.3 }); sArm.rotation.y = 0.8; strip.add(sArm, cyl(0.05, 0.03, 0.2, M.dark, { y: 1.52 }))
    const jet = cyl(0.03, 0.05, 0.5, glow(0x4aa9dd, 0.8), { y: 1.03, shadow: false }), sw = kit.wafer({ r: 0.54 }); sw.position.y = 0.99; strip.add(jet, sw)
    label(strip, '감광액 제거·세정', 0, 0.3, 0.77, 1.5)
    const spray = kit.particles({ max: 60, color: 0x4aa9dd, size: 0.06 }); strip.add(spray)

    // ================= 급속 열처리 =================
    const rta = group([], { x: 6.35, z: -1.0 }), RD = 0.9, RR = 1.35
    const rb = kit.cover({ w: 4.3, h: 1.0, d: 3.3, deck: RD, left: 'none', right: 'none', back: 'none', top: 'none', accent: M.amber, tower: false })
    rb.children.slice(4).forEach(o => { o.visible = false })
    const rc = group([], { x: 0.55 })
    rta.add(rb, rc)
    rc.add(shell(RR, 1.6, { y: RD, from: 68, to: 254 }), shell(RR, 0.5, { y: RD, from: 254, to: 292 }), shell(RR, 0.72, { y: RD + 0.88, from: 254, to: 292 }), cyl(RR - 0.03, RR - 0.03, 0.05, M.dark, { y: RD, seg: 44 }))
    const lidB = new THREE.Mesh(new THREE.CylinderGeometry(RR, RR, 0.1, 44, 1, false, PI / 2, PI), M.panel); lidB.position.y = RD + 1.65; rc.add(lidB)
    // 벌집 램프: 앞이 트여 보이도록 판 아래에 매단다.
    const lampMat = new THREE.MeshBasicMaterial({ color: 0x8b959e, toneMapped: false }), lamps = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 6), lampMat, 61), m4 = new THREE.Matrix4()
    let n = 0
    for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) if (Math.abs(q + r) <= 4) lamps.setMatrixAt(n++, m4.makeTranslation((q + r / 2) * 0.255, RD + 1.42, r * 0.221))
    rc.add(lamps, cyl(1.2, 1.2, 0.05, new THREE.MeshStandardMaterial({ color: 0xcde8f5, transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false }), { y: RD + 1.05, seg: 44 }))
    const RY = RD + 0.62, sup = group([], { y: RD + 0.05 }), gr = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.045, 8, 48), M.dark)
    gr.rotation.x = PI / 2; gr.position.y = RY - RD - 0.08; sup.add(gr)
    for (let i = 0; i < 3; i++) sup.add(cyl(0.035, 0.035, RY - RD - 0.1, M.steel, { x: Math.cos(i * 2.09) * 0.62, z: Math.sin(i * 2.09) * 0.62, seg: 8 }))
    rc.add(sup)
    const rw = kit.wafer({ r: 0.62 }); rc.add(rw)
    rw.material[0].emissive.set(0xff3a08); rw.material[0].emissiveIntensity = 0
    const beamL = cyl(1.0, 0.75, 0.62, glow(0xffb05a, 0.3), { y: RY + 0.08, seg: 40, shadow: false }); rc.add(beamL)
    rta.add(box(0.7, 1.15, 1.5, M.white, { x: -1.72, y: RD, r: 0.04 }), box(0.02, 0.2, 1.3, M.dark, { x: -1.36, y: RD + 0.56, shadow: false }))
    const blade = box(1.5, 0.03, 0.2, M.steel); rc.add(blade)
    const temp = label(rta, '대기', -1.62, RD + 1.34, 0.3, 1.25)

    // ================= 네 탐침 계측(장비 목록에 없는 작은 설비) =================
    const four = group([], { x: 6.9, z: 3.0 })
    four.add(box(2.9, 0.7, 1.2, M.white, { r: 0.05 }), box(2.92, 0.05, 1.22, M.grey, { y: 0.52, shadow: false }), cyl(0.46, 0.46, 0.1, M.dark, { x: -0.72, y: 0.7, seg: 36 }), box(0.12, 0.9, 0.12, M.panel, { x: -0.72, y: 0.7, z: -0.52 }), box(0.12, 0.1, 0.62, M.panel, { x: -0.72, y: 1.55, z: -0.26 }), box(1.2, 0.82, 0.07, M.black, { x: 0.68, y: 0.8, z: 0.1, r: 0.03 }))
    const fw = kit.wafer({ r: 0.46 }); fw.position.set(-0.72, 0.8, 0); four.add(fw)
    const probe = group([box(0.34, 0.2, 0.2, M.blue, { y: 0.16 }), cyl(0.04, 0.04, 0.4, M.steel, { y: 0.34 })], { x: -0.72 })
    for (let i = 0; i < 4; i++) probe.add(cyl(0.012, 0.004, 0.17, M.copper, { x: (i - 1.5) * 0.08, seg: 8 }))
    four.add(probe)
    label(four, '면저항 계측', 0, 0.28, 0.62, 1.3)
    const drawF = s => (c, W, H) => {
      c.fillStyle = '#101a22'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'
      c.fillStyle = '#c9d5de'; c.font = `600 ${H * 0.15}px ${FONT}`; c.fillText('면저항(네 탐침)', W / 2, H * 0.2)
      for (let i = 0; i < 5; i++) { c.fillStyle = i < s ? '#49b87f' : '#2a3944'; c.fillRect(W * (0.12 + i * 0.155), H * 0.38, W * 0.13, H * 0.22) }
      c.fillStyle = s >= 5 ? '#49e29b' : '#c9d5de'; c.font = `700 ${H * 0.16}px ${FONT}`; c.fillText(s >= 5 ? '목표 범위 ✓' : !s ? '대기' : `측정 ${s}/5`, W / 2, H * 0.8)
    }
    const mon4 = kit.screen(1.08, 0.7, drawF(0), { px: 380 }); mon4.position.set(0.68, 1.21, 0.145); four.add(mon4)
    let m4K = 0

    root.add(imp, cart, strip, rta, four)

    const hide = m4.clone().makeScale(1e-4, 1e-4, 1e-4), mm = new THREE.Matrix4()
    const update = ({ beat, p, time, dt }) => {
      // ---- 운반차 ----
      const c0 = beat === 0 ? seg(p, 0.52, 0.86) : 1
      cart.position.set(lerp(-8.8, -0.2, c0), 0.02, 2.85)
      cart.visible = c0 > 0 // 출발 전 운반차가 옆 구역(06) 화면에 보이지 않게 한다
      cs.visible = beat === 0

      // ---- 이온주입기 ----
      const src = beat === 1 ? 1 : beat === 2 ? 1 - seg(p, 0.95, 1) : 0, wait = beat === 1 ? lin(p, 0.04, 0.6) : 1
      srcGlow.material.color.set(src ? 0xc79bff : 0x4d4560)
      const shot = beat === 2 ? lin(p, 0.1, 0.95) : beat > 2 ? 1 : 0
      const by = beat === 2 ? lerp(0.42, -0.42, shot) : 0, bz = beat === 2 && p > 0.1 && p < 0.95 ? Math.sin(time * 5) * 0.3 : 0
      holder.position.y = BY + by; holder.position.z = BZ + bz
      stem.position.set(WX + 0.36, (DK + 0.12 + BY + by) / 2, BZ + bz); stem.scale.y = BY + by - DK - 0.12
      iw.visible = beat === 1 || beat === 2
      paintPattern(iw, FILM.resist, mixColor(FILM.bare, RAW, shot))
      // 경로 길이: 소스 직선 + 호 + 직선. 가속관에서 빨라진다.
      const line0 = SZ - 0.42 - Z0
      kinds.forEach((k, ki) => {
        const arc = k.R * k.hit, max = line0 + arc
        for (let i = 0; i < N; i++) {
          // 세 종류의 비율과 간격은 설명용이다.
          const cyc = ki === 1 ? 3.4 : 2.6, f = (time / cyc + i / N * 1.0 + (i * 0.618 % 1) * 0.004) % 1, t = f * cyc
          if (!src || (ki !== 1 && i % 3)) { k.m.setMatrixAt(i, hide); continue }
          const jx = Math.sin(i * 12.9) * 0.07, jy = Math.sin(i * 7.3) * 0.08
          let s = t * 1.7, x, z, y = BY + jy, sc = k.s
          if (ki === 1) {
            const flat = line0 + arc
            if (s > flat) {
              const t2 = t - flat / 1.7, x0 = CX, xa = -1.95
              const ta = (xa - x0) / 1.7
              const dx = t2 < ta ? x0 + 1.7 * t2 : xa + 1.7 * (t2 - ta) + 2.4 * (t2 - ta) ** 2
              x = dx; z = BZ + jx * 0.6; y = BY + jy * 0.7
              // 웨이퍼 챔버까지 빔이 도착하는 과정. 주입 전에는 챔버 앞 차단판에서 멈춘다.
              const stop = beat === 2 && p > 0.08 ? WX + 0.2 : WX - 1.05
              if (x > stop) { k.m.setMatrixAt(i, hide); continue }
            }
          } else if (s > max) { const over = (s - max) / 1.7; s = max; sc *= Math.max(0, 1 - over / 0.45) }
          if (x === undefined) {
            if (s < line0) { x = SX + jx; z = Z0 + line0 - s } else { const a = (s - line0) / k.R; x = SX + k.R - (k.R - jx) * Math.cos(a); z = Z0 - (k.R - jx) * Math.sin(a) }
          }
          const reach = ki === 1 ? wait * 8.5 : 99
          if (sc < 1e-3 || (ki === 1 && x > SX + reach)) k.m.setMatrixAt(i, hide)
          else k.m.setMatrixAt(i, mm.makeScale(sc, sc, sc).setPosition(x, y, z))
        }
        k.m.instanceMatrix.needsUpdate = true
      })
      ic.status(src ? 'run' : 'idle')
      const kk = Math.round(shot * 25) / 25
      if (kk !== monK) { monK = kk; mon.redraw(drawW(kk)) }

      // ---- 감광액 제거 ----
      const s = beat === 3, wash = s ? pulse(p, 0.12, 0.86, 0.05) : 0
      sw.visible = s
      paintPattern(sw, mixColor(FILM.resist, FILM.oxide, s ? seg(p, 0.2, 0.75) : 1), RAW)
      sw.rotation.y = wash > 0.2 ? time * 9 : 0
      jet.visible = wash > 0.5
      if (dt && wash > 0.5) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28; spray.spawn({ x: Math.cos(a) * 0.5, y: 1.02, z: Math.sin(a) * 0.5, vx: Math.cos(a) * 0.9, vy: 0.15, vz: Math.sin(a) * 0.9, life: 0.22 }) }
      spray.material.color.set(p < 0.55 ? 0xe39a4a : 0x4aa9dd)
      spray.step(dt)

      // ---- 급속 열처리 ----
      const r = beat === 4, inn = r ? seg(p, 0.03, 0.18) : 0, back = r ? seg(p, 0.19, 0.27) : 1
      rw.visible = r
      rw.position.set(lerp(-1.95, 0, inn), RY + 0.0, 0)
      rw.rotation.y = sup.rotation.y = r && p > 0.27 ? (p - 0.27) * 14 : 0
      paintPattern(rw, FILM.oxide, mixColor(RAW, DOPED, r ? seg(p, 0.4, 0.56) : 1))
      blade.visible = r && back < 1
      blade.position.set(lerp(lerp(-1.95, 0, inn), -2.0, back) - 0.45, RY - 0.025, 0)
      const on = r ? seg(p, 0.33, 0.37) * (1 - seg(p, 0.58, 0.62)) : 0, heat = r ? seg(p, 0.36, 0.48) * (1 - seg(p, 0.61, 0.84)) : 0
      lampMat.color.set(0x8b959e).lerp(new THREE.Color(0xfff0c0), on)
      beamL.visible = on > 0.02; beamL.material.opacity = 0.3 * on
      rw.material[0].emissiveIntensity = heat * 1.1
      temp.setText(!r ? '대기' : p < 0.33 ? '웨이퍼 넣기' : p < 0.6 ? '급속 가열' : p < 0.85 ? '식히는 중' : '완료', r && p >= 0.33 && p < 0.6 ? '#b5421a' : '#33566b')

      // ---- 면저항 ----
      const f = beat === 5, u = f ? lin(p, 0.12, 0.88) * 5 : 0, i = Math.min(4, Math.floor(u)), h = u - i
      const PT = [[0, 0], [0.24, 0], [0, 0.2], [-0.24, 0], [0, -0.2]]
      fw.visible = f; paintPattern(fw, FILM.oxide, DOPED)
      const press = f && p > 0.12 && p < 0.88 ? pulse(h, 0.3, 0.95, 0.15) : 0
      const g = seg(h, 0, 0.28), A = PT[Math.max(0, i - 1)], B = PT[i]
      fw.position.x = -0.72 - (f ? lerp(A[0], B[0], g) * 0.5 : 0); fw.position.z = f ? -lerp(A[1], B[1], g) * 0.5 : 0
      probe.position.y = 0.825 + 0.17 * (1 - press)
      const cnt = f ? (p >= 0.88 ? 5 : p < 0.12 ? 0 : i + (h > 0.8 ? 1 : 0)) : 0
      if (cnt !== m4K) { m4K = cnt; mon4.redraw(drawF(cnt)) }
    }
    return {
      equipment: {
        'ion-implanter': { object: imp, beats: [1, 2], view: { target: [-3.0, 1.5, -1.0], az: -8, el: 30, width: 12.6, height: 4.6 }, label: [-3.2, 3.75, -1.6] },
        'rapid-thermal-annealer': { object: rta, beats: [4], view: { target: [6.45, 1.6, -0.9], az: 0, el: 17, width: 5.6, height: 4 }, label: [6.6, 3.55, -1] }
      },
      update
    }
  }
}
