// 백그라인딩과 다이싱: 앞면 테이프 → 뒷면 연삭 → 링 프레임 → 절단 → 세정과 검사. 한 장의 웨이퍼를 따라간다.
// 아래쪽 절반은 후공정(10~14)이 함께 쓰는 그림과 부품이다. 같은 칩, 기판, 색을 쓰도록 11~14가 여기서 가져간다.
import * as THREE from 'three'
import * as kit from '../kit/index.js'

const { M, box, cyl, group, glow, seg, lin, lerp, pulse, FIELD, FIELDS, FONT } = kit
const TWO = Math.PI * 2

// ==================== 후공정 공용: 색과 칩 ====================
export const PAL = {
  si: '#a9b4bf', circuit: '#5a74b8', pad: '#dcb25a', front: '#58b9a8', dicing: '#5aa7e0', frame: '#7e8b96', glue: '#ee9a3a', cured: '#b8651b',
  sub: '#3f9a6b', copper: '#c77b4a', wire: '#e0a21a', solder: '#d3dbe1', emc: '#333c45', under: '#8fd0ea', blade: '#4a5763', ink: '#1b2b38', sub2: '#5b6d7b', good: '#1f8f55', bad: '#c5353a', water: '#2f86c4', hot: '#e2502a'
}
const std = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o })
export const MAT = {
  si: std(PAL.si, { metalness: 0.35, roughness: 0.35 }), front: std(PAL.front), dicing: std(PAL.dicing), sub: std(PAL.sub), emc: std(0x2b323a, { roughness: 0.7 }),
  glue: std(PAL.glue), gold: std(0xe8b02a, { metalness: 0.7, roughness: 0.3 }), solder: std(0xdfe6ea, { metalness: 0.85, roughness: 0.22 })
}
/** 웨이퍼 맵의 불량 칩 번호(FIELDS의 자리). 09-eds.js의 최종 불량과 같다. */
export const BAD = [0, 6, 8]
export const DIE = FIELD - 0.035

/** 칩 앞면 무늬. (x, y)는 중심, s는 한 변 */
export function drawChip(c, x, y, s) {
  c.fillStyle = PAL.circuit; c.fillRect(x - s / 2, y - s / 2, s, s)
  c.fillStyle = '#7f95d0'
  for (const [a, b, w, h] of [[-0.3, -0.3, 0.26, 0.34], [0.02, -0.3, 0.28, 0.16], [0.02, -0.08, 0.28, 0.12], [-0.3, 0.12, 0.6, 0.18]]) c.fillRect(x + a * s, y + b * s, w * s, h * s)
  c.fillStyle = PAL.pad
  for (let i = 0; i < 5; i++) for (const e of [-0.43, 0.43]) {
    const t = (i - 2) * 0.17
    c.fillRect(x + (t - 0.04) * s, y + (e - 0.035) * s, 0.08 * s, 0.07 * s); c.fillRect(x + (e - 0.035) * s, y + (t - 0.04) * s, 0.07 * s, 0.08 * s)
  }
}
/** 칩이 놓인 웨이퍼 표면. gone: 떼어 낸 칩, cuts: 자른 선, tape: 앞면 테이프를 덮은 x 위치(-1~1) */
export function paintDies(w, { gone = [], cuts = [], diced = false, tape = -1 }, extra = '') {
  w.draw(c => {
    c.fillStyle = diced ? PAL.dicing : '#8e9aa6'; c.fillRect(-1, -1, 2, 2)
    FIELDS.forEach(([x, y], i) => { if (!gone.includes(i)) drawChip(c, x, y, DIE) })
    c.strokeStyle = '#173a5c'; c.lineWidth = 0.035
    c.beginPath()
    for (const q of cuts) { if (q.v) { c.moveTo(q.at, q.a); c.lineTo(q.at, q.b) } else { c.moveTo(q.a, q.at); c.lineTo(q.b, q.at) } }
    c.stroke()
    if (tape > -1) { c.globalAlpha = 0.82; c.fillStyle = PAL.front; c.fillRect(-1, -1, tape + 1, 2); c.globalAlpha = 1 }
  }, [gone.join('.'), diced, tape.toFixed(2), cuts.map(q => [q.v ? 1 : 0, q.at, q.a.toFixed(2), q.b.toFixed(2)].join('/')).join(), extra].join('|'))
}
/** 웨이퍼 맵 화면 그림. at: 지금 보는 칩, done: 이미 옮긴 칩, known: 읽어 들인 칩 수 */
export const drawMap = ({ at = -1, done = [], known = 12, title = '웨이퍼 맵', foot = '✓ 양품  ✕ 불량' } = {}) => (c, W, H) => {
  c.fillStyle = '#0f1a23'; c.fillRect(0, 0, W, H)
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#d5e2ea'; c.font = `700 ${H * 0.09}px ${FONT}`
  c.fillText(title, W / 2, H * 0.075); c.fillText(foot, W / 2, H * 0.93)
  const r = H * 0.38, cx = W / 2, cy = H * 0.505, s = r * FIELD * 0.92
  c.fillStyle = '#2c3d4a'; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill()
  c.font = `700 ${s * 0.7}px ${FONT}`
  FIELDS.forEach(([x, y], i) => {
    const bad = BAD.includes(i), px = cx + x * r, py = cy + y * r
    c.fillStyle = done.includes(i) || i >= known ? '#3f5361' : bad ? '#c5353a' : '#2a9b61'; c.fillRect(px - s / 2, py - s / 2, s, s)
    c.fillStyle = '#fff'; if (!done.includes(i) && i < known) c.fillText(bad ? '✕' : '✓', px, py + s * 0.04)
    if (i === at) { c.strokeStyle = '#ffd43b'; c.lineWidth = H * 0.018; c.strokeRect(px - s / 2 - 3, py - s / 2 - 3, s + 6, s + 6) }
  })
}
let chipMat
/** 칩 한 개. 바닥이 y=0이고 회로 면이 위다. */
export function chip3d(s = 0.4, h = 0.05) {
  if (!chipMat) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128
    const x = cv.getContext('2d'); drawChip(x, 64, 64, 128)
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    chipMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.1 })
  }
  const top = new THREE.Mesh(kit.geo('chipTop', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), chipMat)
  top.scale.set(s, 1, s); top.position.y = h + 0.002
  return group([box(s, h, s, MAT.si), top])
}
const siteMats = {}
/** 띠 모양 기판(스트립). 윗면이 y=0.04다. n개의 자리가 pitch 간격으로 x 방향에 늘어선다. */
export function strip3d({ n = 3, pitch = 0.8, w = 0.95, die = 0.4, reach = 0.085, bottom = false } = {}) {
  const key = [pitch, w, die, reach, bottom].join()
  if (!siteMats[key]) {
    const cv = document.createElement('canvas'), S = 200; cv.width = S; cv.height = Math.round(S * w / pitch)
    const c = cv.getContext('2d'), X = S / 2, Y = cv.height / 2, d = die / pitch * S
    c.fillStyle = PAL.sub; c.fillRect(0, 0, S, cv.height)
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.setLineDash([9, 7]); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, cv.height); c.moveTo(S, 0); c.lineTo(S, cv.height); c.stroke(); c.setLineDash([])
    c.fillStyle = '#e6b15a'
    if (bottom) for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(X + (i % 4 - 1.5) * 0.1 / pitch * S, Y + (Math.floor(i / 4) - 1.5) * 0.1 / pitch * S, 0.034 / pitch * S, 0, 7); c.fill() }
    else {
      c.fillStyle = '#2f7a54'; c.fillRect(X - d / 2, Y - d / 2, d, d); c.fillStyle = '#e6b15a'
      const e = d / 2 + S * reach, k = S * 0.035
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const t = (i - 2) * d * 0.21; c.fillRect(X + t - k / 2, Y + s * e - k, k, k * 2); c.fillRect(X + s * e - k, Y + t - k / 2, k * 2, k) }
    }
    for (const y of [0.045, 0.955]) for (const x of [0.25, 0.75]) { c.fillStyle = '#1d4a35'; c.beginPath(); c.arc(x * S, y * cv.height, S * 0.022, 0, 7); c.fill() }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    siteMats[key] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 })
  }
  const g = group([box(n * pitch, 0.04, w, MAT.sub)])
  for (let i = 0; i < n; i++) {
    const s = new THREE.Mesh(kit.geo('site' + key, () => new THREE.PlaneGeometry(pitch, w).rotateX(-Math.PI / 2)), siteMats[key])
    s.position.set((i - (n - 1) / 2) * pitch, 0.043, 0); s.receiveShadow = true
    g.add(s)
  }
  return g
}
/** 링 프레임과 다이싱 테이프. 웨이퍼 반지름 r에 맞춘다. 테이프 윗면이 y=0이다. */
export function ringFrame(r) {
  const s = new THREE.Shape(); s.absarc(0, 0, r * 1.5, 0, TWO)
  const o = new THREE.Path(); o.absarc(0, 0, r * 1.25, 0, TWO, true); s.holes.push(o)
  const ring = new THREE.Mesh(kit.geo('ring' + r, () => new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2)), M.steel)
  ring.castShadow = true
  return group([ring, cyl(r * 1.36, r * 1.36, 0.012, MAT.dicing, { y: -0.013, seg: 48 })])
}
/**
 * 위에서 집어 옮기는 이송 팔. 가로 보를 따라 움직인다. 물건의 원점이 집는 높이다.
 * carry(q, from, to, obj, { start }): q 0~1에 집기, 들기, 이동, 내려놓기를 한다. 반환값은 이동 진행(0~1).
 */
export function gantry({ x0, x1, y = 2.7, z = 0, bz = z, grip = 0.6, pad = 0, lift = 0.75, legs = [] }) {
  // bz: 보가 지나가는 자리. 물건을 집는 줄(z)에서 떼어 놓으면 장면을 덜 가린다.
  const g = group([box(x1 - x0, 0.1, 0.12, M.panel, { x: (x0 + x1) / 2, y, z: bz }), box(x1 - x0, 0.03, 0.05, M.blue, { x: (x0 + x1) / 2, y: y + 0.035, z: bz + 0.05 })])
  for (const x of legs) g.add(box(0.12, y, 0.14, M.panel, { x, z: bz }))
  const car = group([box(0.34, 0.22, 0.26, M.white, { r: 0.03, y: y - 0.06, z: bz }), box(0.12, 0.09, Math.abs(bz - z) + 0.14, M.white, { y, z: (bz + z) / 2 })]), rod = cyl(0.035, 0.035, 1, M.steel, { z, seg: 12 }), head = group([], { z })
  let fingers = []
  if (pad) head.add(cyl(0.05, 0.05, 0.16, M.steel, { y: 0.08, seg: 12 }), box(pad, 0.08, pad, M.black, { r: 0.015 }))
  else {
    fingers = [-1, 1].map(() => group([box(0.05, 0.36, 0.14, M.dark, { y: -0.04 })]))
    head.add(box(grip * 2 + 0.1, 0.06, 0.14, M.white, { y: 0.32 }), ...fingers)
  }
  g.add(car, rod, head)
  g.head = head
  g.place = (x, hy, open = 0) => {
    car.position.x = rod.position.x = head.position.x = x
    head.position.y = hy
    const b = hy + (pad ? 0.22 : 0.36)
    rod.scale.y = Math.max(0.02, y - b); rod.position.y = b + rod.scale.y / 2
    fingers.forEach((f, i) => { f.position.x = (i ? 1 : -1) * (grip + 0.03 + open * 0.06) })
  }
  g.carry = (q, a, b, obj, { start = a.x, end = b.x } = {}) => {
    const up = Math.max(a.y, b.y) + lift, m = seg(q, 0.34, 0.66)
    const x = q < 0.34 ? lerp(start, a.x, seg(q, 0, 0.1)) : q < 0.8 ? lerp(a.x, b.x, m) : lerp(b.x, end, seg(q, 0.92, 1))
    const hy = q < 0.5 ? lerp(up, a.y, seg(q, 0.08, 0.17) * (1 - seg(q, 0.21, 0.34))) : lerp(up, b.y, seg(q, 0.66, 0.8) * (1 - seg(q, 0.84, 0.92)))
    g.place(x, hy, q < 0.5 ? 1 - seg(q, 0.17, 0.2) : seg(q, 0.8, 0.84))
    if (obj) { const held = q > 0.2 && q < 0.82; obj.position.set(held ? x : q < 0.5 ? a.x : b.x, held ? hy : q < 0.5 ? a.y : b.y, z) }
    return m
  }
  g.place(x0 + 0.4, 1.8)
  return g
}
/** 두 점을 잇는 가는 막대를 맞춘다. */
const UP = new THREE.Vector3(0, 1, 0), tv = new THREE.Vector3()
export const link = (m, a, b) => { tv.subVectors(b, a); const l = tv.length() || 1e-4; m.scale.y = l; m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, tv.normalize()) }

// ==================== 후공정 공용: 확대 그림 ====================
const tone = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})` }
export const NOTE = '크기 비율은 실제와 다름'
export const TILT = 0.62
/** 높이 145의 가상 화면. w는 가상 폭이다. 끝에 done()을 부른다. */
export function art(c, W, H) {
  const k = Math.min(H / 145, W / 560), w = W / k, fs = Math.min(12 / k, 15), tags = []
  c.save(); c.scale(k, k); c.translate(0, (H / k - 145) / 2); c.lineJoin = 'round'
  const font = (s = fs, b = 600) => { c.font = `${b} ${s}px ${FONT}` }
  const a = {
    c, w, fs, right: w - 122,
    /** 비스듬한 상자. (x, y)는 앞면의 왼쪽 위 */
    slab(x, y, ww, h, color, { d = 22, stroke = true, top } = {}) {
      if (ww < 0.4 || h < 0.3) return
      if (d) {
        const e = d * TILT
        c.fillStyle = tone(color, -0.24); c.beginPath(); c.moveTo(x + ww, y); c.lineTo(x + ww + d, y - e); c.lineTo(x + ww + d, y + h - e); c.lineTo(x + ww, y + h); c.closePath(); c.fill()
        c.fillStyle = top ?? tone(color, 0.32); c.beginPath(); c.moveTo(x, y); c.lineTo(x + d, y - e); c.lineTo(x + ww + d, y - e); c.lineTo(x + ww, y); c.closePath(); c.fill()
      }
      c.fillStyle = color; c.fillRect(x, y, ww, h)
      if (stroke) { c.strokeStyle = tone(color, -0.45); c.lineWidth = 1; c.strokeRect(x, y, ww, h) }
    },
    line(pts, color, lw = 2, dash) { c.strokeStyle = color; c.lineWidth = lw; c.setLineDash(dash ?? []); c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.setLineDash([]) },
    ball(x, y, r, color, ry = r) { c.fillStyle = color; c.strokeStyle = tone(color, -0.45); c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(x - r * 0.3, y - ry * 0.35, r * 0.25, 0, 7); c.fill() },
    arrow(x0, y0, x1, y1, color, lw = 1.8) {
      const t = Math.atan2(y1 - y0, x1 - x0)
      a.line([[x0, y0], [x1, y1]], color, lw)
      a.line([[x1 - Math.cos(t - 0.5) * 6, y1 - Math.sin(t - 0.5) * 6], [x1, y1], [x1 - Math.cos(t + 0.5) * 6, y1 - Math.sin(t + 0.5) * 6]], color, lw)
    },
    text(t, x, y, { color = PAL.ink, align = 'left', size = fs, weight = 600 } = {}) { font(size, weight); c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(t, x, y) },
    pill(t, x, y, bg = PAL.good) { font(fs, 700); const ww = c.measureText(t).width + 14, hh = fs + 7; c.fillStyle = bg; c.beginPath(); c.roundRect(x - ww / 2, y - hh / 2, ww, hh, 5); c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(t, x, y + 0.5) },
    /** 열: 아래에서 올라오는 물결 */
    heat(x, y, ww, time, n = 6, color = PAL.hot) {
      c.strokeStyle = color; c.lineWidth = 2
      for (let i = 0; i < n; i++) { const px = x + ww * (i + 0.5) / n; c.beginPath(); for (let j = 0; j <= 12; j++) { const yy = y - j, xx = px + Math.sin(j * 0.8 + time * 5 + i) * 2.4; j ? c.lineTo(xx, yy) : c.moveTo(xx, yy) } c.stroke() }
    },
    tag(t, x, y) { tags.push({ t, x, y }) },
    clearTags() { tags.length = 0 },
    done() {
      tags.sort((m, n) => m.y - n.y)
      const gap = fs + 3.5
      let last = 9 - gap
      for (const t of tags) { t.ly = Math.max(t.y, last + gap); last = t.ly }
      let over = last - 137
      for (let i = tags.length - 1; i >= 0 && over > 0; i--) { tags[i].ly -= over; if (i) over = Math.max(0, tags[i - 1].ly + gap - tags[i].ly) }
      for (const t of tags) {
        const lx = a.right + 14
        a.line([[t.x, t.y], [lx - 8, t.ly], [lx - 2, t.ly]], '#3b4d5b', 1)
        c.fillStyle = '#3b4d5b'; c.beginPath(); c.arc(t.x, t.y, 2.2, 0, 7); c.fill()
        // 좁은 화면에서는 이름표가 잘리지 않게 줄인다.
        font(fs); a.text(t.t, lx, t.ly, { size: Math.min(fs, fs * (w - lx - 3) / c.measureText(t.t).width) })
      }
      c.restore()
    }
  }
  return a
}
/** 칩 단면. y는 바닥. up=false면 회로 면이 아래다. */
export function chipCut(a, x, y, w, t, { up = true, d = 22, pads = 2 } = {}) {
  const k = 5, c = a.c
  if (up) { a.slab(x, y - t, w, t, PAL.si, { d }); a.slab(x, y - t - k, w, k, PAL.circuit, { d }) } else { a.slab(x, y - k, w, k, PAL.circuit, { d }); a.slab(x, y - k - t, w, t, PAL.si, { d }) }
  if (!pads) return
  const py = up ? y - t - k : y - k
  c.fillStyle = PAL.pad
  for (let i = 0; i < pads; i++) for (const px of [x + 5 + i * 13, x + w - 14 - i * 13]) { c.fillRect(px, py, 9, k - 1); if (up && d) for (const j of [0.3, 0.65]) { c.beginPath(); c.moveTo(px + d * j, py - d * j * TILT); c.lineTo(px + 9 + d * j, py - d * j * TILT); c.lineTo(px + 12 + d * j, py - d * (j + 0.14) * TILT); c.lineTo(px + 3 + d * j, py - d * (j + 0.14) * TILT); c.fill() } }
}
/**
 * 기판 한 자리와 그 위의 제품. y는 기판 윗면, x는 왼쪽 끝.
 * chip: 칩 유무, flip: 플립칩, glue: 접착층 두께, wire: 왼쪽·오른쪽 와이어 진행(0~1), under: 언더필 진행, balls: 솔더볼 유무
 */
export function unitCut(a, x, y, w, { chip = true, flip = false, glue = 6, tone: gt = PAL.cured, wire = [1, 1], under = 1, balls = 0, d = 22, flat = false, gap = 9 } = {}) {
  const cw = w * 0.52, cx = x + (w - cw) / 2, c = a.c, D = flat ? 0 : d, T = 13
  if (balls) for (let i = 0; i < 6; i++) a.ball(x + w * (i + 0.5) / 6, y + 12 + 6, 7 * balls, PAL.solder, 6.5 * balls)
  a.slab(x, y, w, 12, PAL.sub, { d })
  c.fillStyle = PAL.copper
  for (const px of [x + w * 0.1, x + w * 0.9 - 14]) c.fillRect(px, y, 14, 3)
  for (const px of [0.18, 0.5, 0.82]) c.fillRect(x + w * px - 12, y + 6, 24, 2)
  if (!chip) return { cx, cw, top: y }
  if (flip) {
    if (under > 0) { c.globalAlpha = 0.9; a.slab(cx - 7, y - gap, (cw + 14) * under, gap, PAL.under, { d: D }); c.globalAlpha = 1 }
    for (let i = 0; i < 6; i++) a.ball(cx + cw * (i + 0.5) / 6, y - gap / 2, gap * 0.62, PAL.solder, gap * 0.5)
    chipCut(a, cx, y - gap, cw, T, { up: false, d: D, pads: 0 })
    return { cx, cw, top: y - gap - T - 5 }
  }
  a.slab(cx, y - glue, cw, glue, gt, { d: D })
  chipCut(a, cx, y - glue, cw, T, { d: D })
  const top = y - glue - T - 5
  const pt = (s, t, j = 0) => {
    const m = 1 - t, x0 = s ? cx + cw - 9 : cx + 9, qx = s ? cx + cw + 6 : cx - 6, x1 = s ? x + w * 0.9 - 7 : x + w * 0.1 + 7
    return [D * j + m * m * m * x0 + 3 * m * m * t * x0 + 3 * m * t * t * qx + t * t * t * x1, -D * j * TILT + m * m * m * top + 3 * m * m * t * (top - 24) + 3 * m * t * t * (top - 18) + t * t * t * y]
  }
  for (const s of [0, 1]) for (const j of flat ? [0] : [0.6, 0.3, 0]) {
    if (wire[s] <= 0) continue
    a.line(Array.from({ length: 25 }, (_, i) => pt(s, i / 24 * wire[s], j)), PAL.wire, 2.4)
    const [bx, by] = pt(s, 0, j); a.ball(bx, by - 1.5, 3.4, PAL.wire, 2.4)
  }
  return { cx, cw, top, pt }
}

// ==================== 이 스테이션 ====================
const LINES = [-0.88, -0.44, 0, 0.44, 0.88]
// 한 방향을 세 번에 자른다. 두 날의 자리(-1~1). 마지막은 왼쪽 날만 쓴다.
const PASS = [[-0.88, 0.44], [-0.44, 0.88], [0, null]]
const T0 = 0.12, T1 = 0.06, T2 = 0.032, R = 0.58
// 한 줄 자르기와 90도 돌리기의 시간표
const C0 = 0.05, CW = 0.135, TURN = [C0 + CW * 3, C0 + CW * 3 + 0.07]
const passStart = i => i < 3 ? C0 + CW * i : TURN[1] + CW * (i - 3)
function cutsAt(beat, p) {
  if (beat < 3) return []
  const out = []
  for (let i = 0; i < 6; i++) {
    const q = beat > 3 ? 1 : lin(p, passStart(i) + 0.02, passStart(i) + CW - 0.03)
    if (!q) continue
    const back = i % 2, v = i < 3
    for (const at of PASS[i % 3]) if (at !== null) {
      const l = Math.sqrt(1 - at * at), far = v ? !back : back // 어느 끝에서 시작하는가
      out.push({ v, at, a: far ? -l : l, b: far ? -l + 2 * l * q : l - 2 * l * q })
    }
  }
  return out
}

export default {
  id: '10-dicing',
  view: { target: [0.1, 1.95, -0.2], az: 0, el: 25, width: 19, height: 6.6 },
  timeline: [{ step: 0, dur: 9 }, { step: 1, dur: 22 }, { step: 2, dur: 15 }, { step: 3, dur: 22 }, { step: 4, dur: 15 }],

  inset: {
    title: '웨이퍼 옆면 확대', note: NOTE,
    draw(ctx, W, H, { beat, p, time }) {
      const a = art(ctx, W, H), c = ctx, x0 = 24, bw = a.right - x0 - 34, lane = 16, cw = (bw - lane * 2) / 3
      const ys = 128, thick = 50, thin = 12
      const water = (x, y, n, sp = 1) => { c.fillStyle = PAL.water; for (let i = 0; i < n; i++) { const f = (time * 1.7 + i * 0.37) % 1; c.beginPath(); c.ellipse(x + ((i * 47) % 100) / 100 * sp, y - 24 + f * 24, 1.7, 3.2, 0, 0, 7); c.fill() } }
      if (beat < 2) {
        const flip = beat === 1 ? seg(p, 0.05, 0.18) : 0, down = flip > 0.5
        const rough = seg(p, 0.3, 0.54), fine = seg(p, 0.64, 0.86), t = beat ? lerp(lerp(thick, 22, rough), thin, fine) : thick
        const mid = 98, sq = Math.abs(Math.cos(flip * Math.PI))
        c.save()
        if (beat && flip < 1) { c.translate(0, mid * (1 - sq)); c.scale(1, Math.max(sq, 0.02)) }
        if (!down) {
          a.slab(x0, ys - thick, bw, thick, PAL.si)
          a.slab(x0, ys - thick - 6, bw, 6, PAL.circuit)
          for (let i = 0; i < 3; i++) { const x = x0 + i * (cw + lane); c.fillStyle = PAL.pad; for (const px of [x + 6, x + cw - 16]) c.fillRect(px, ys - thick - 6, 10, 5); if (i) { c.fillStyle = PAL.si; c.fillRect(x - lane, ys - thick - 6, lane, 6) } }
          const on = beat ? 1 : seg(p, 0.12, 0.62), tw = bw * on
          a.slab(x0, ys - thick - 14, tw, 8, PAL.front)
          if (!beat && on > 0 && on < 1) { a.line([[x0 + tw, ys - thick - 10], [x0 + tw + 60, ys - thick - 52]], PAL.front, 6); a.ball(x0 + tw + 8, ys - thick - 26, 14, '#c3ccd3') }
          if (on > 0.05) a.tag('앞면 보호 테이프', x0 + tw * 0.97, ys - thick - 10)
          a.tag('회로 면(앞면)', x0 + bw - 24, ys - thick - 3); a.tag('실리콘(뒷면)', x0 + bw - 8, ys - 20)
        } else {
          a.slab(x0, ys - 8, bw, 8, PAL.front); a.slab(x0, ys - 14, bw, 6, PAL.circuit); a.slab(x0, ys - 14 - t, bw, t, PAL.si)
          a.tag('앞면 보호 테이프', x0 + bw - 8, ys - 4); a.tag('회로 면(아래쪽)', x0 + bw - 24, ys - 11); a.tag('실리콘(뒷면)', x0 + bw - 8, ys - 14 - t / 2)
        }
        c.restore()
        if (flip > 0 && flip < 1) a.clearTags()
        if (down && flip === 1) {
          if (t < thick - 1) { a.line([[x0, ys - 14 - t], [x0, ys - 14 - thick], [x0 + bw, ys - 14 - thick], [x0 + bw, ys - 14 - t]], PAL.sub2, 1.4, [5, 4]); a.text('처음 두께', x0 + 2, ys - 14 - thick - 9, { color: PAL.sub2 }) }
          const g1 = pulse(p, 0.28, 0.56, 0.03), g2 = pulse(p, 0.62, 0.88, 0.03), g = Math.max(g1, g2)
          if (g > 0) {
            const ww = bw * 0.4, wx = x0 + bw * 0.32, y = ys - 14 - t - (1 - g) * 26, sh = (time * 90) % 18
            c.save(); c.beginPath(); c.rect(wx, y - 9, ww, 9); c.clip()
            for (let i = -1; i < ww / 18 + 1; i++) { c.fillStyle = g1 > 0 ? '#c98b35' : '#6ab0a5'; c.fillRect(wx + i * 18 + sh, y - 9, 13, 9) }
            c.restore()
            a.slab(wx, y - 24, ww, 15, '#8996a1', { d: 14 })
            a.text(g1 > 0 ? '거친 휠' : '고운 휠', wx + ww / 2, y - 16, { align: 'center', color: '#fff' })
            if (g > 0.9) { water(wx - 22, y, 5, 18); water(wx + ww + 4, y, 5, 18) }
          }
          if (p > 0.89) a.pill('얇아짐', x0 + bw / 2, ys - 50)
        }
      } else {
        const flip = beat === 2 ? seg(p, 0.02, 0.2) : 1, y = 104, cuts = beat === 2 ? 0 : beat === 3 ? 1 : 2
        const mount = beat === 2 ? seg(p, 0.24, 0.4) : 1, peel = beat === 2 ? seg(p, 0.5, 0.78) : 1
        const lanes = [0, 1].map(i => cuts === 2 ? 1 : cuts ? seg(p, 0.12 + i * 0.4, 0.42 + i * 0.4) : 0)
        const yt = y + (1 - mount) * 30
        // 링 프레임과 다이싱 테이프
        if (flip === 1 || mount > 0) {
          a.slab(x0 - 18, yt, bw + 36, 9, PAL.dicing)
          a.slab(x0 - 18, yt - 9, 13, 9, PAL.frame); a.slab(x0 + bw + 5, yt - 9, 13, 9, PAL.frame)
          a.tag('다이싱 테이프', x0 + bw + 14, yt + 5); a.tag('링 프레임', x0 + bw + 12, yt - 5)
        }
        c.save()
        if (flip < 1) { const sq = Math.cos(flip * Math.PI); c.translate(0, 95); c.scale(1, -sq || 0.02); c.translate(0, -95) }
        for (let i = 0; i < 3; i++) {
          const x = x0 + i * (cw + lane)
          chipCut(a, x, y, cw, thin)
          if (i < 2) {
            const q = lanes[i], lx = x + cw, h = thin * (1 - Math.min(1, q * 1.3))
            if (h > 0.4) a.slab(lx, y - h, lane, h, PAL.si, { stroke: false })
            // 날은 테이프에 얕은 홈만 남긴다.
            if (q > 0.77) { c.fillStyle = tone(PAL.dicing, -0.45); c.fillRect(lx + 3, y, lane - 6, 4 * lin(q, 0.77, 1)) }
          }
        }
        if (peel < 1) {
          const sx = x0 + bw * peel
          a.slab(sx, y - thin - 13, bw * (1 - peel), 8, PAL.front)
          if (peel > 0) a.line([[sx, y - thin - 9], [sx + 12, y - thin - 30], [sx - 50, y - thin - 56]], PAL.front, 6)
          a.tag('앞면 보호 테이프', x0 + bw - 4, y - thin - 9)
        }
        c.restore()
        if (flip < 1) a.clearTags()
        if (flip === 1) { a.tag('회로 면(위쪽)', x0 + bw - 24, y - thin - 3); a.tag('얇아진 실리콘', x0 + bw - 8, y - 5) }
        if (beat === 3) {
          const i = p < 0.5 ? 0 : 1, on = pulse(p, i ? 0.5 : 0.08, i ? 0.92 : 0.48, 0.05), lx = x0 + cw + i * (cw + lane)
          if (on > 0) {
            const by = lerp(y - 52, y + 3 - thin * 1.3 * (1 - lanes[i]) - 0, on)
            a.slab(lx - 10, by - 72, lane + 20, 26, '#8996a1', { d: 12 })
            a.slab(lx + 4, by - 47, lane - 8, 47, PAL.blade, { d: 10 })
            a.text('다이아몬드 날', lx + 40, Math.max(by - 58, 12))
            water(lx - 14, y - thin - 6, 5, 12); water(lx + lane + 4, y - thin - 6, 5, 12)
          }
          if (p > 0.93) a.pill('테이프는 끝까지 자르지 않음', x0 + bw / 2, 44)
        } else if (beat === 4) {
          if (p > 0.26 && p < 0.52) water(x0, y - thin - 8, 26, bw)
          if (p > 0.52 && p < 0.66) for (let i = 0; i < 5; i++) { const f = (time * 0.9 + i * 0.2) % 1; a.arrow(x0 + bw * f, 50 + i * 6, x0 + bw * f + 26, 50 + i * 6, '#7fa9c4') }
          const z = seg(p, 0.66, 0.74)
          if (z > 0) {
            const lx = x0 + cw + lane / 2, r = 40 * z, ox = lx + 92, oy = 46
            a.line([[lx, y - 8], [ox - r * 0.75, oy + r * 0.6]], PAL.ink, 1.2)
            c.save(); c.beginPath(); c.arc(ox, oy, r, 0, 7); c.clip()
            c.fillStyle = '#eef4f8'; c.fillRect(ox - 50, oy - 50, 100, 100)
            c.fillStyle = PAL.dicing; c.fillRect(ox - 50, oy + 22, 100, 30); c.fillStyle = tone(PAL.dicing, -0.45); c.fillRect(ox - 12, oy + 22, 24, 7)
            for (const s of [-1, 1]) { c.fillStyle = PAL.si; c.fillRect(s > 0 ? ox + 15 : ox - 65, oy - 14, 50, 36); c.fillStyle = PAL.circuit; c.fillRect(s > 0 ? ox + 15 : ox - 65, oy - 23, 50, 9) }
            c.restore(); c.strokeStyle = PAL.ink; c.lineWidth = 2.5; c.beginPath(); c.arc(ox, oy, r, 0, 7); c.stroke()
            if (p > 0.8) { a.pill('깨짐 없음 ✓', ox + 96, 34); a.pill('절단 위치 ✓', ox + 96, 58) }
          }
        }
      }
      a.done()
    }
  },

  build({ group: root }) {
    const DK = 0.85, Z = 0.75, SY = DK + 0.2 // 척 윗면 높이
    // ================= 백그라인더 =================
    const GX = -5.5, GZ = -0.5, TR = 1.25, grinder = group([], { x: GX })
    const gc = kit.cover({ w: 5.6, h: 3.1, d: 4.3, deck: DK, front: 'glass', left: 'glass', right: 'none', top: 'none', accent: M.teal })
    gc.position.z = -0.5
    const turn = group([cyl(1.98, 1.98, 0.08, M.panel, { seg: 60 }), cyl(0.3, 0.34, 0.16, M.white, { y: 0.08 })], { y: DK + 0.02, z: GZ })
    for (let i = 0; i < 3; i++) { const t = i * TWO / 3; turn.add(cyl(0.66, 0.66, 0.1, M.dark, { x: Math.sin(t) * TR, y: 0.08, z: Math.cos(t) * TR, seg: 40 }), box(0.05, 0.02, 1.2, M.blue, { x: 0, y: 0.075, shadow: false })) }
    turn.children.filter(o => o.material === M.blue).forEach((o, i) => { const t = i * TWO / 3 + Math.PI / 3; o.position.x = Math.sin(t) * 1.25; o.position.z = Math.cos(t) * 1.25; o.rotation.y = t })
    grinder.add(gc, turn)
    const col = box(4.6, 1.75, 0.55, M.white, { y: DK, z: -2.2, r: 0.04 })
    grinder.add(col)
    const wheel = (sx, mat, name, bg) => {
      // 휠의 가장자리가 웨이퍼 중심을 지나도록 옆으로 비켜 놓는다.
      const x = sx * (TR * 0.866 + 0.42), z = GZ - TR / 2, g = group([], { x, z }), spin = group()
      spin.add(cyl(0.5, 0.5, 0.1, M.steel, { y: 0.09, seg: 40 }), cyl(0.16, 0.16, 0.1, M.dark, { y: 0.19 }))
      for (let i = 0; i < 14; i++) { const t = i * TWO / 14, b = box(0.17, 0.09, 0.06, mat, { x: Math.sin(t) * 0.45, z: Math.cos(t) * 0.45 }); b.rotation.y = t; spin.add(b) }
      const s = kit.sign(name, { w: 0.8, h: 0.27, bg }); s.position.set(0, 0.85, 0.3)
      g.add(spin, cyl(0.27, 0.27, 1.05, M.white, { y: 0.29 }), cyl(0.29, 0.29, 0.07, M.chrome, { y: 0.42 }), cyl(0.2, 0.2, 0.2, M.dark, { y: 1.34 }), box(0.34, 0.5, 0.8, M.grey, { y: 0.6, z: -0.55 }), s)
      const tip = group([cyl(0.03, 0.03, 0.5, M.steel, { seg: 8 })], { x: -sx * 0.72, y: 0.12, z: 0.2 }); tip.rotation.z = -sx * 0.5
      g.add(tip); grinder.add(g)
      return { g, spin, x: GX + x, z }
    }
    const wheels = [wheel(-1, std(0xc98b35), '거친 휠', '#8a5a14'), wheel(1, std(0x6ab0a5), '고운 휠', '#1d6f69')]
    // 두께 표시 화면
    let gk = ''
    const drawT = t => (c, w, h) => {
      c.fillStyle = '#0f1a23'; c.fillRect(0, 0, w, h); c.fillStyle = '#d5e2ea'; c.font = `700 ${h * 0.15}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('웨이퍼 두께', w / 2, h * 0.13)
      c.strokeStyle = '#5c7282'; c.lineWidth = 3; c.setLineDash([10, 8]); c.strokeRect(w * 0.15, h * 0.3, w * 0.7, h * 0.52); c.setLineDash([])
      const k = t / T0; c.fillStyle = '#a9b4bf'; c.fillRect(w * 0.15, h * (0.3 + 0.52 * (1 - k)), w * 0.7, h * 0.52 * k); c.fillStyle = PAL.front; c.fillRect(w * 0.15, h * 0.82, w * 0.7, h * 0.06)
    }
    const gauge = kit.screen(1.15, 0.8, drawT(T0), { px: 320 }); gauge.position.set(0, 2.98, -1.6)
    grinder.add(box(1.27, 0.92, 0.08, M.black, { y: 2.52, z: -1.66, r: 0.03 }), gauge)

    // ================= 테이프 부착대 =================
    const BX = -1.15, bench = group([box(2.0, 0.75, 2.1, M.white, { y: 0.1, r: 0.05 }), box(1.8, 0.1, 1.9, M.dark), box(2.02, 0.07, 2.12, M.amber, { y: 0.66, shadow: false }), cyl(0.92, 0.92, 0.2, M.grey, { y: DK, seg: 44 })], { x: BX, z: Z })
    const roll = group(), barR = cyl(0.1, 0.1, 1.5, M.chrome), reel = cyl(0.2, 0.2, 1.3, MAT.front)
    barR.rotation.x = reel.rotation.x = Math.PI / 2; barR.position.y = 0.1; reel.position.set(0.08, 0.52, 0)
    roll.add(barR, reel); for (const s of [-1, 1]) roll.add(box(0.12, 0.66, 0.06, M.steel, { z: s * 0.79 }))
    const web = box(0.02, 1, 1.2, MAT.front); roll.add(web)
    roll.position.y = SY; bench.add(roll)
    for (const s of [-1, 1]) bench.add(box(1.96, 0.1, 0.08, M.steel, { y: DK + 0.08, z: s * 0.99 }))
    const bs = kit.sign('테이프 부착', { w: 1.3, h: 0.3, bg: '#8a5a14' }); bs.position.set(0, 0.42, 1.065); bench.add(bs)

    // ================= 다이싱 소 =================
    const SX = 3.05, saw = group([], { x: 4.75 }), KZ = -0.72, sx = SX - 4.75, WX = 1.95
    const cc = kit.cover({ w: 7.6, h: 3.1, d: 4.3, deck: DK, front: 'glass', left: 'none', right: 'glass', top: 'none', accent: M.blue })
    cc.position.z = -0.5; saw.add(cc)
    saw.add(box(1.5, 0.05, 4.0, M.dark, { x: sx, y: DK + 0.02, z: -0.5 }), box(0.07, 0.04, 3.9, M.chrome, { x: sx - 0.5, y: DK + 0.06, z: -0.5 }), box(0.07, 0.04, 3.9, M.chrome, { x: sx + 0.5, y: DK + 0.06, z: -0.5 }))
    const chuck = group([box(1.2, 0.07, 0.9, M.steel, { y: 0.08 }), cyl(0.9, 0.9, 0.05, M.dark, { y: 0.15, seg: 44 })], { x: sx, y: DK, z: Z }); saw.add(chuck)
    // 마주 보는 스핀들 두 개. 날은 세로로 선다.
    saw.add(box(3.7, 0.24, 0.3, M.white, { x: sx, y: 2.15, z: KZ - 0.55 }), ...[-1.7, 1.7].map(x => box(0.26, 1.3, 0.3, M.white, { x: sx + x, y: DK, z: KZ - 0.55 })))
    const spindle = s => {
      const g = group([], { y: SY + 0.36, z: KZ }), disc = group(), flat = (r, h, mat, x) => { const m = cyl(r, r, h, mat, { seg: 36 }); m.rotation.z = Math.PI / 2; m.position.set(x, 0, 0); return m }
      disc.add(flat(0.34, 0.022, M.black, 0), flat(0.16, 0.07, M.chrome, 0)); for (let i = 0; i < 3; i++) disc.add(box(0.03, 0.05, 0.05, MAT.gold, { y: Math.cos(i * 2.09) * 0.25 - 0.025, z: Math.sin(i * 2.09) * 0.25 }))
      g.add(disc, flat(0.15, 1.0, M.steel, s * 0.56), flat(0.18, 0.4, M.white, s * 0.88), box(0.16, 0.1, 0.72, M.blue, { y: 0.35, x: s * 0.02 }), box(0.2, 0.78, 0.2, M.white, { x: s * 0.7, y: 0.1, z: -0.3 }))
      for (const q of [-1, 1]) g.add(box(0.03, 0.03, 0.5, M.copper, { x: q * 0.1, y: -0.26, z: 0.12 }), box(0.03, 0.62, 0.03, M.copper, { x: q * 0.1, y: -0.26, z: 0.36 }))
      saw.add(g); return { g, disc }
    }
    const bl = [spindle(-1), spindle(1)]
    // 세정용 회전 테이블과 현미경 카메라
    const bowl = cyl(1.1, 1.0, 0.36, new THREE.MeshStandardMaterial({ color: 0xe9eff3, side: THREE.DoubleSide, roughness: 0.4 }), { open: true, seg: 44, x: WX, y: DK + 0.01, z: Z })
    saw.add(bowl, cyl(0.5, 0.5, 0.2, M.dark, { x: WX, y: DK, z: Z }))
    const arm = group([cyl(0.07, 0.07, 1.0, M.steel), box(0.09, 0.07, 1.3, M.steel, { y: 0.96, z: 0.6 }), cyl(0.06, 0.03, 0.22, M.dark, { y: 0.76, z: 1.2 })], { x: WX - 0.55, y: DK, z: Z - 1.4 }); saw.add(arm)
    const cam = group([box(0.36, 0.5, 0.36, M.dark, { y: 0.24, r: 0.04 }), cyl(0.13, 0.09, 0.24, M.steel), box(0.12, 0.12, 1.5, M.white, { y: 0.5, z: -0.9 })], { x: WX, y: 1.55, z: Z }); saw.add(cam)
    const ray = cyl(0.05, 0.02, 0.42, glow(0x1ea7ff, 0.7), { x: WX, y: 1.12, z: Z, seg: 10, shadow: false }); saw.add(ray)
    // 0 대기, 1 자르기 전 레인 맞춤, 2 절단면 보는 중, 3 합격
    const drawEdge = k => (c, w, h) => {
      c.fillStyle = '#0f1a23'; c.fillRect(0, 0, w, h); c.font = `700 ${h * 0.115}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'
      if (!k) { c.fillStyle = '#8ea2b0'; c.fillText('대기', w / 2, h * 0.5); return }
      c.fillStyle = k > 1 ? PAL.dicing : PAL.si; c.fillRect(w * 0.43, 0, w * 0.14, h * 0.78); c.fillStyle = PAL.circuit; c.fillRect(0, 0, w * 0.43, h * 0.78); c.fillRect(w * 0.57, 0, w * 0.43, h * 0.78)
      c.fillStyle = PAL.pad; for (let i = 0; i < 3; i++) for (const x of [0.3, 0.63]) c.fillRect(w * x, h * (0.1 + i * 0.24), w * 0.07, h * 0.12)
      if (k) { c.strokeStyle = '#ffd43b'; c.lineWidth = 5; c.beginPath(); for (const x of [0.43, 0.57]) { c.moveTo(w * x, h * 0.04); c.lineTo(w * x, h * 0.74) } c.stroke() }
      c.fillStyle = k > 2 ? '#49e29b' : '#d5e2ea'; c.fillText(k > 2 ? '절단면 합격 ✓' : k > 1 ? '절단면 보는 중' : '스크라이브 레인', w / 2, h * 0.89)
    }
    const mon = kit.screen(1.5, 1.08, drawEdge(0), { px: 400 }); mon.position.set(1.95, 2.72, -1.33); let mk = 0
    saw.add(box(1.64, 1.22, 0.1, M.black, { x: 1.95, y: 2.11, z: -1.4, r: 0.04 }), box(0.14, 1.27, 0.12, M.dark, { x: 1.95, y: DK, z: -1.45 }), mon)

    root.add(grinder, bench, saw)
    const hand = gantry({ x0: GX - 0.6, x1: 4.75 + WX + 0.7, y: 2.99, z: Z, bz: 1.55, grip: R, legs: [-2.42, 0.42] }); root.add(hand)

    // ================= 웨이퍼 =================
    const item = group(), w = kit.wafer({ r: R, px: 400 }), tape = cyl(R * 1.01, R * 1.01, 0.018, MAT.front, { seg: 48 }), frame = ringFrame(R)
    item.add(w, tape); root.add(item, frame)
    const wet = kit.particles({ max: 160, color: 0x3f9fdc, size: 0.06 }); root.add(wet)

    const update = ({ beat, p, time, dt }) => {
      let t = beat ? T2 : T0, up = beat !== 1, a = 0, cover = -1, x = BX, y = SY, z = Z, yaw = 0, roller = 0.86, phi = 0, down = [0, 0], framed = beat > 2, diced = false, look = 0
      let park = [-3.3, 1.75], carried = false, wz = null, spray = 0, lens = 0
      const at = { bench: { x: BX, y: 0 }, load: { x: GX, y: 0 }, saw: { x: SX, y: 0 }, wash: { x: 4.75 + WX, y: 0 } }
      const carry = (q, m, n, o) => { carried = true; const A = { x: at[m].x, y: SY + t / 2 }, B = { x: at[n].x, y: SY + t / 2 }, k = hand.carry(q, A, B, item, o); x = item.position.x; y = item.position.y - t / 2; return k }
      if (beat === 0) { cover = lerp(-1, 1, lin(p, 0.15, 0.75)); roller = p < 0.8 ? lerp(-0.86, 0.86, lin(p, 0.1, 0.8)) : 0.86 } else if (beat === 1) {
        cover = 1; t = T0
        phi = -(seg(p, 0.21, 0.28) + seg(p, 0.55, 0.62) + seg(p, 0.88, 0.96)) * TWO / 3
        if (p < 0.2) { a = seg(p / 0.2, 0.36, 0.64) * Math.PI; carry(p / 0.2, 'bench', 'load', { start: -3.3, end: -3.3 }); if (p > 0.13) { up = false; a = 0 } } else {
          up = false
          t = lerp(lerp(T0, T1, lin(p, 0.32, 0.53)), T2, lin(p, 0.66, 0.85))
          x = GX + Math.sin(phi) * TR; z = GZ + Math.cos(phi) * TR; yaw = phi
          down = [pulse(p, 0.28, 0.55, 0.035), pulse(p, 0.62, 0.88, 0.035)]
          if (down[0] > 0.95 || down[1] > 0.95) yaw += time * 1.6
        }
      } else if (beat === 2) {
        cover = 1
        if (p < 0.3) { up = false; a = seg(p / 0.3, 0.36, 0.64) * Math.PI; carry(p / 0.3, 'load', 'bench', { start: -3.3, end: -0.2 }); if (p > 0.2) { up = true; a = 0 } } else {
          framed = true; park = [-0.2, 2.05]
          const k = lin(p, 0.4, 0.64); cover = 1 - 2 * k; roller = lerp(0.86, -0.86, k)
          if (p > 0.72) carry((p - 0.72) / 0.28, 'bench', 'saw', { start: -0.2 })
          if (p > 0.64) roller = lerp(-0.86, 0.86, seg(p, 0.64, 0.71))
        }
      } else if (beat === 3) {
        x = SX; park = [lerp(SX, 0.4, seg(p, 0, 0.05)), 1.95]
        let i = 0; while (i < 5 && p >= passStart(i + 1)) i++
        const q = seg(p, passStart(i) + 0.02, passStart(i) + CW - 0.03), back = i % 2
        z = KZ + (back ? -1 : 1) * lerp(R, -R, lin(p, passStart(i) + 0.02, passStart(i) + CW - 0.03))
        if (p < C0) z = lerp(Z, KZ + R, seg(p, 0, C0)); else if (p > 0.95) z = lerp(z, Z, seg(p, 0.95, 1)); else if (i === 3 && p < passStart(3) + 0.02) z = KZ + -R
        if (p < C0 + 0.02 && p >= C0) z = KZ + R
        yaw = seg(p, TURN[0], TURN[1]) * Math.PI / 2
        const work = q > 0 && q < 1
        for (const s of [0, 1]) { const o = PASS[i % 3][s]; bl[s].g.position.x = sx + (o === null ? 1.0 : o * R); down[s] = o === null ? 0 : pulse(p, passStart(i) - 0.005, passStart(i) + CW - 0.005, 0.018) }
        spray = work ? 1 : 0; look = 1; diced = false; wz = z
      } else {
        x = at.wash.x; diced = true; park = [3.4, 1.95]; yaw = Math.PI / 2
        if (p < 0.24) { carry(p / 0.24, 'saw', 'wash', { start: 0.4, end: 3.4 }); arm.rotation.y = -1.2 } else {
          y = SY
          const sp = pulse(p, 0.27, 0.64, 0.03); if (sp > 0.05) yaw = time * 13
          spray = p > 0.29 && p < 0.52 ? 2 : 0
        }
        lens = seg(p, 0.66, 0.72); look = p > 0.86 ? 3 : p > 0.73 ? 2 : 0
      }
      // 웨이퍼와 테이프
      w.scale.set(R, t / 0.035, R); w.position.y = -t / 2
      const showBack = up ? a > Math.PI / 2 : a < Math.PI / 2
      if (showBack) w.draw(c => {
        c.fillStyle = PAL.si; c.fillRect(-1, -1, 2, 2); c.strokeStyle = t < T0 ? 'rgba(70,86,100,.35)' : 'rgba(70,86,100,.12)'; c.lineWidth = 0.012
        for (let i = 0; i < 28; i++) { c.beginPath(); c.arc(Math.cos(i * TWO / 28) * 0.75, Math.sin(i * TWO / 28) * 0.75, 0.75, i * TWO / 28 + Math.PI - 0.9, i * TWO / 28 + Math.PI + 0.3); c.stroke() }
      }, 'back' + (t < T0)); else paintDies(w, { tape: beat < 3 ? cover : -1, cuts: cutsAt(beat, p) })
      tape.visible = beat === 1 || (beat === 2 && cover === 1); tape.position.y = up ? t / 2 + 0.009 : -t / 2 - 0.009
      item.position.set(x, y + t / 2, z); item.rotation.set(a, yaw, 0)
      frame.visible = beat > 1
      if (framed) { frame.position.set(x, y + 0.005, z); frame.rotation.y = yaw } else { frame.position.set(BX, SY + 0.005, Z); frame.rotation.y = 0 }
      if (!carried) hand.place(...park)
      // 테이프 롤러
      roll.position.x = roller; web.visible = beat === 0 && p > 0.13 && p < 0.78; web.scale.y = 0.42; web.position.set(0.02, 0.3, 0)
      barR.rotation.y = roller * 8
      // 연삭
      turn.rotation.y = phi
      wheels.forEach((o, i) => {
        const g = beat === 1 ? down[i] : 0
        o.g.position.y = SY + (beat === 1 ? t : T0) + 0.002 + (1 - g) * 0.32
        o.spin.rotation.y = beat === 1 ? time * (g > 0.1 ? 26 : 3) : 0
        if (g > 0.9 && dt) for (let n = 0; n < 3; n++) { const q = Math.random() * TWO; wet.spawn({ x: o.x + Math.cos(q) * 0.54, y: SY + t + 0.04, z: o.z + Math.sin(q) * 0.54, vx: Math.cos(q) * 1.3, vy: 0.5, vz: Math.sin(q) * 1.3, life: 0.32 }) }
      })
      const key = t.toFixed(3); if (key !== gk) { gk = key; gauge.redraw(drawT(t)) }
      // 절단
      if (beat !== 3) { bl[0].g.position.x = sx + (beat > 3 ? 0 : -0.88 * R); bl[1].g.position.x = sx + (beat > 3 ? 1 : 0.44 * R) }
      bl.forEach((b, s) => { const d = beat === 3 ? down[s] : 0; b.g.position.y = SY + 0.345 + (1 - d) * 0.4; b.disc.rotation.x = beat === 3 ? time * 24 : 0 })
      chuck.position.z = wz ?? Z; chuck.rotation.y = beat === 3 ? yaw : 0
      if (spray === 1 && dt) for (const b of bl) if (b.g.position.y < SY + 0.4) for (let n = 0; n < 2; n++) wet.spawn({ x: 4.75 + b.g.position.x + (Math.random() - 0.5) * 0.12, y: SY + 0.08, z: KZ + 0.1, vx: (Math.random() - 0.5) * 0.7, vy: 0.5, vz: -1.6 * Math.random(), life: 0.3 })
      // 세정과 검사
      if (beat !== 4 || p >= 0.24) arm.rotation.y = beat === 4 ? lerp(-1.2, 0.42, pulse(p, 0.25, 0.56, 0.03)) : -1.2
      if (spray === 2 && dt) for (let n = 0; n < 3; n++) { const q = Math.random() * TWO; wet.spawn(n ? { x, y: SY + 0.5, z: Z, vy: -2, life: 0.22 } : { x: x + Math.cos(q) * 0.5, y: SY + 0.06, z: Z + Math.sin(q) * 0.5, vx: Math.cos(q) * 1.3, vy: 0.2, vz: Math.sin(q) * 1.3, life: 0.35 }) }
      wet.step(dt, (q, d) => { q.vy -= 3 * d })
      cam.position.z = lerp(-0.75, Z, lens); cam.position.y = 1.5; ray.visible = lens > 0.99
      const sh = lens > 0.99 ? Math.sin(time * 0.9) * 0.35 : 0; cam.position.x = WX + sh; ray.position.x = WX + sh; ray.position.y = 1.29
      if (look !== mk) { mk = look; mon.redraw(drawEdge(look)) }
      gc.status(beat === 1 ? 'run' : 'idle'); cc.status(beat > 2 ? 'run' : 'idle')
    }

    return {
      equipment: {
        'back-grinder': { object: grinder, beats: [1], view: { target: [GX, 1.45, -0.4], az: 12, el: 30, width: 6.6, height: 4.2 }, label: [GX, 3.75, -1.2] },
        'dicing-saw': { object: saw, beats: [3, 4], view: { target: [4.6, 1.45, -0.3], az: -16, el: 32, width: 8, height: 4.2 }, label: [4.75, 3.75, -1.2] }
      },
      update
    }
  }
}
