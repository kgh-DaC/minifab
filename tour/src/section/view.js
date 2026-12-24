// 웨이퍼 단면을 비스듬한 입체로 그리는 2D 캔버스 구성 요소
import { COLS, LAYERS, buildStates, mix, resolve } from './model.js'
import { startOf } from './handoff.js'
import { FONT } from '../kit/text.js'
import { lin, seg } from '../kit/base.js'

const FLOOR = 24 // 실리콘 아래쪽은 잘라서 보여 준다.
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16)
  const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)))
  return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`
}
const blend = (a, b, k) => '#' + [1, 3, 5].map(i => { const u = parseInt(a.slice(i, i + 2), 16), v = parseInt(b.slice(i, i + 2), 16); return Math.round(u + (v - u) * k).toString(16).padStart(2, '0') }).join('')
const patterns = {}
function pattern(ctx, kind) {
  if (patterns[kind]) return patterns[kind]
  const c = document.createElement('canvas'), x = c.getContext('2d')
  c.width = c.height = 12
  x.strokeStyle = x.fillStyle = kind === 'metal' ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.28)'
  if (kind === 'hatch') { x.beginPath(); for (const o of [-12, -6, 0, 6, 12]) { x.moveTo(o, 12); x.lineTo(o + 12, 0) } x.stroke() }
  if (kind === 'dots') for (const [a, b] of [[3, 3], [9, 9]]) { x.beginPath(); x.arc(a, b, 1.4, 0, 7); x.fill() }
  if (kind === 'metal') x.fillRect(0, 5, 12, 1.2)
  if (kind === 'grain') { x.beginPath(); x.moveTo(0, 4); x.lineTo(5, 0); x.lineTo(8, 7); x.lineTo(12, 4); x.moveTo(8, 7); x.lineTo(5, 12); x.stroke() }
  return patterns[kind] = ctx.createPattern(c, 'repeat')
}

export function createSectionView(canvas) {
  const ctx = canvas.getContext('2d')
  let states = [], vias = [], section = null, W = 0, H = 0, dpr = 1

  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2)
    W = canvas.clientWidth; H = canvas.clientHeight
    canvas.width = W * dpr; canvas.height = H * dpr
  }

  /** section이 없으면 공정 전후 두 장면만 만든다(준비 중 스테이션). */
  const load = (id, decl) => {
    const raw = buildStates(decl, startOf(id))
    section = decl; states = raw.map(resolve)
    // via: 한 단계 안에서 거쳐 가는 모습들. 앞의 것 위에 차례로 겹친다.
    vias = decl.steps.map((s, i) => { let acc = raw[i]; return (s.via ?? []).map(v => ({ during: v.during, state: resolve(acc = { ...acc, ...v.set }) })) })
  }

  function draw(step, p, time) {
    if (!W || !H || !section) return
    const s = section.steps[step] ?? {}, [a, b] = s.during ?? [0.2, 0.8]
    const k = seg(p, a, b), own = s.layers // layers: 층마다 따로 정한 시각
    let now = states[step]
    for (const v of vias[step] ?? []) now = mix(now, v.state, lin(p, ...v.during))
    now = mix(now, states[step + 1] ?? states[step], own ? id => own[id] ? seg(p, ...own[id]) : k : vias[step]?.length ? lin(p, a, b) : k)
    // morph: [앞 층, 뒤 층]. 두 층을 쌓지 않고 한 덩어리의 색과 이름이 바뀌는 것으로 그린다(녹기, 굳기, 활성화).
    const [mf, mt] = (s.morph ?? []).map(id => LAYERS.find(l => l.id === id))
    const fxs = [s.fx ?? []].flat()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    const labelW = 118, D = 22, x0 = 10, bw = W - labelW - x0 - D, base = H - 8
    const u = (H - 8 - D * 0.62 - 8) / (100 - FLOOR)
    const X = c => x0 + c / COLS * bw, Y = h => base - Math.max(0, h - FLOOR) * u
    // 층마다 아래, 위 높이
    let low = new Float32Array(COLS)
    const bands = []
    for (const one of LAYERS) {
      if (mf && one === mf) continue
      const L = mf && one === mt ? { ...(k < 0.5 ? mf : mt), color: blend(mf.color, mt.color, k) } : one
      const t = mf && one === mt ? now[mf.id].map((v, i) => v + now[mt.id][i]) : now[one.id], high = low.map((v, i) => v + t[i])
      if (t.some(v => v > 0.05)) bands.push({ L, t, low, high })
      low = high
    }
    const top = low
    const path = ({ low: lo, high: hi, t }, dx, dy) => {
      ctx.beginPath()
      let c = 0
      while (c < COLS) {
        if (t[c] <= 0.05) { c++; continue }
        const from = c
        while (c < COLS && t[c] > 0.05) c++
        ctx.moveTo(X(from) + dx, Y(lo[from]) + dy)
        for (let i = from; i < c; i++) { ctx.lineTo(X(i) + dx, Y(hi[i]) + dy); ctx.lineTo(X(i + 1) + dx, Y(hi[i]) + dy) }
        for (let i = c - 1; i >= from; i--) { ctx.lineTo(X(i + 1) + dx, Y(lo[i]) + dy); ctx.lineTo(X(i) + dx, Y(lo[i]) + dy) }
        ctx.closePath()
      }
    }
    // 뒤에서 앞으로 겹쳐 그려 깊이를 만든다. 보이는 윗면은 밝게, 옆면은 어둡게.
    for (let d = D; d >= 1; d--) {
      const dx = d, dy = -d * 0.62
      for (const band of bands) { path(band, dx, dy); ctx.fillStyle = shade(band.L.color, -0.22); ctx.fill() }
      for (const band of bands) {
        ctx.fillStyle = shade(band.L.color, 0.32)
        for (let i = 0; i < COLS; i++) if (band.t[i] > 0.05 && band.high[i] >= top[i] - 0.01) ctx.fillRect(X(i) + dx, Y(top[i]) + dy, bw / COLS + 0.6, 1.4)
      }
    }
    for (const band of bands) {
      path(band, 0, 0)
      ctx.fillStyle = band.L.color; ctx.fill()
      if (band.L.pattern) { ctx.fillStyle = pattern(ctx, band.L.pattern); ctx.fill() }
      ctx.strokeStyle = shade(band.L.color, -0.45); ctx.lineWidth = 1; ctx.stroke()
    }
    for (const fx of fxs) effect(fx, p, time, { X: x => x0 + x / 100 * bw, Y, top, bw, D, u })
    // 이름표
    // 이름이 같은 층은 맨 위 하나에만 붙인다.
    const tags = bands.filter((q, i) => !bands.slice(i + 1).some(o => o.L.name === q.L.name)).map(band => {
      let c = COLS - 1
      while (c > 0 && band.t[c] < 1.2) c--
      const lo = Math.max(band.low[c], FLOOR)
      return c || band.t[0] >= 1.2 ? { name: s.names?.[band.L.id] ?? band.L.name, x: X(c + 1) - 5, y: (Y(lo) + Y(band.high[c])) / 2 } : null
    }).filter(Boolean).sort((m, n) => m.y - n.y)
    // 맨 윗줄은 효과 이름(빛, 약액 등)의 자리이고, 맨 아래는 글자가 잘리지 않게 띄운다.
    const head = fxs.some(f => f.type === 'light' || f.type === 'rain' && f.label) ? 24 : 9, foot = H - 12
    const gap = Math.min(15, (foot - head) / Math.max(1, tags.length - 1))
    let last = head - gap
    for (const t of tags) { t.ly = Math.max(t.y, last + gap); last = t.ly }
    let over = last - foot
    for (let i = tags.length - 1; i >= 0 && over > 0; i--) { tags[i].ly -= over; if (i) over = Math.max(0, tags[i - 1].ly + gap - tags[i].ly) }
    ctx.font = `600 ${gap < 12.5 ? 11 : 12}px ${FONT}`
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    for (const t of tags) {
      const lx = W - labelW + 14
      ctx.strokeStyle = '#3b4d5b'; ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(lx - 8, t.ly); ctx.lineTo(lx - 2, t.ly); ctx.stroke()
      ctx.fillStyle = '#3b4d5b'; ctx.beginPath(); ctx.arc(t.x, t.y, 2.2, 0, 7); ctx.fill()
      ctx.fillStyle = '#1b2b38'; ctx.fillText(t.name, lx, t.ly)
    }
  }

  // fx: { type: 'light' | 'rain' | 'measure', during: [시작, 끝], spans, color, label }
  function effect(fx, p, time, { X, Y, top, D, u }) {
    const [a, b] = fx.during ?? [0.1, 0.9]
    if (p < a || p > b) return
    const spans = fx.spans ?? [[0, 100]], hAt = x => top[Math.min(COLS - 1, Math.floor(x / 100 * COLS))]
    ctx.save()
    if (fx.type === 'light') {
      const my = 9
      for (const [m, n] of spans) {
        const y = Y(hAt((m + n) / 2)), grad = ctx.createLinearGradient(0, my, 0, y)
        grad.addColorStop(0, 'rgba(124,77,255,.55)'); grad.addColorStop(1, 'rgba(124,77,255,.2)')
        ctx.fillStyle = grad
        ctx.fillRect(X(m), my, X(n) - X(m), y - my)
        ctx.strokeStyle = '#5b2fd6'; ctx.lineWidth = 1.5
        for (let i = 0; i < 3; i++) arrow(X(m + (n - m) * (i + 0.5) / 3), my + 8 + ((time * 34 + i * 13) % Math.max(8, y - my - 18)), 9)
      }
      // 마스크: 빛을 막는 부분만 검게
      ctx.fillStyle = 'rgba(190,220,235,.9)'; ctx.fillRect(X(0), 2, X(100) - X(0), 4)
      ctx.fillStyle = '#1b2b38'
      let from = 0
      for (const [m, n] of [...spans, [100, 100]]) { ctx.fillRect(X(from), 5, X(m) - X(from), 5); from = n }
      ctx.font = `600 12px ${FONT}`; ctx.textBaseline = 'middle'; ctx.fillText('마스크', X(100) + D + 8, 9)
    }
    if (fx.type === 'rain') {
      ctx.strokeStyle = fx.color ?? '#2f86c4'; ctx.lineWidth = 1.6
      for (const [m, n] of spans) {
        const cnt = Math.max(2, Math.round((n - m) / 7))
        for (let i = 0; i < cnt; i++) {
          const x = m + (n - m) * (i + 0.5) / cnt, room = Y(hAt(x)) - 16
          if (room > 6) arrow(X(x), 3 + (time * 40 + i * 17) % room, 10)
        }
      }
      if (fx.label) { ctx.fillStyle = '#1b2b38'; ctx.font = `600 12px ${FONT}`; ctx.textBaseline = 'middle'; ctx.fillText(fx.label, X(100) + D + 8, 9) }
    }
    if (fx.type === 'measure') {
      for (const [m, n] of spans) {
        const y = Y(hAt((m + n) / 2)) - D * 0.62 - 9
        ctx.strokeStyle = '#0b5cad'; ctx.lineWidth = 1.6
        ctx.beginPath()
        for (const x of [X(m), X(n)]) { ctx.moveTo(x, y - 6); ctx.lineTo(x, Y(hAt((m + n) / 2))) }
        ctx.moveTo(X(m), y); ctx.lineTo(X(n), y); ctx.stroke()
        ctx.fillStyle = '#0b5cad'; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'
        ctx.fillText(fx.label ?? '', (X(m) + X(n)) / 2, y - 2)
      }
    }
    ctx.restore()
  }
  function arrow(x, y, len) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + len); ctx.moveTo(x - 3, y + len - 4); ctx.lineTo(x, y + len); ctx.lineTo(x + 3, y + len - 4); ctx.stroke()
  }
  return { resize, load, draw }
}
