// 캔버스 텍스처: 3D 표지판과 장비 화면
import * as THREE from 'three'

export const FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif'

/** draw(ctx, w, h)로 그리는 판. redraw()를 부르면 다시 그린다. w, h는 3D 크기, px는 가로 픽셀. */
export function screen(w, h, draw, { px = 512, lit = true, doubleSide = false } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = px
  canvas.height = Math.round(px * h / w)
  const ctx = canvas.getContext('2d')
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  const Mat = lit ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new Mat({
    map: tex, transparent: true, toneMapped: false, side: doubleSide ? THREE.DoubleSide : THREE.FrontSide
  }))
  mesh.redraw = (fn = draw) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    fn(ctx, canvas.width, canvas.height)
    tex.needsUpdate = true
  }
  mesh.redraw()
  return mesh
}

/** 글자가 칸을 넘으면 크기를 줄여 그린다. */
export function fitText(ctx, text, x, y, maxW, size, weight = 700) {
  do { ctx.font = `${weight} ${size}px ${FONT}` } while (ctx.measureText(text).width > maxW && (size -= 2) > 10)
  ctx.fillText(text, x, y)
}

/** 글자 표지판. setText(글, 바탕색)로 바꿀 수 있다. */
export function sign(text, { w = 2, h = 0.4, bg = '#1c3a4f', fg = '#ffffff', px = 512, doubleSide } = {}) {
  const paint = (t, b) => (ctx, W, H) => {
    if (b) { ctx.fillStyle = b; ctx.beginPath(); ctx.roundRect(0, 0, W, H, H * 0.16); ctx.fill() }
    ctx.fillStyle = fg
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    fitText(ctx, t, W / 2, H * 0.53, W * 0.9, H * 0.6)
  }
  const mesh = screen(w, h, paint(text, bg), { px, doubleSide })
  let last = text + bg
  mesh.setText = (t, b = bg) => { if (last !== t + b) { last = t + b; mesh.redraw(paint(t, b)) } }
  return mesh
}
