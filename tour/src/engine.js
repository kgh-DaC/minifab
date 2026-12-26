// 렌더러, 조명, 카메라, 이름표, 선택, 자유 관람
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { glow } from './kit/index.js'

const EASE = t => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
const TINT = {
  white: { hemi: 0xffffff, ground: 0xb4c2cc, sun: 0xffffff, bg: 0xd3dfe7, hemiI: 0.95, sunI: 1.75 },
  yellow: { hemi: 0xffdc8c, ground: 0xb89250, sun: 0xffe4a6, bg: 0xeed9a6, hemiI: 1.0, sunI: 1.6 }
}

export function createEngine(host, labelHost, { reduced }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  let ratio = Math.min(devicePixelRatio || 1, 2)
  renderer.setPixelRatio(ratio)
  host.prepend(renderer.domElement)
  renderer.domElement.setAttribute('aria-hidden', 'true')

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(TINT.white.bg)
  scene.fog = new THREE.Fog(TINT.white.bg, 140, 420)
  const pm = new THREE.PMREMGenerator(renderer)
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.35
  pm.dispose()
  const hemi = new THREE.HemisphereLight(TINT.white.hemi, TINT.white.ground, TINT.white.hemiI)
  const sun = new THREE.DirectionalLight(TINT.white.sun, TINT.white.sunI)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10, near: 1, far: 40 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.03
  scene.add(hemi, sun, sun.target)

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 400)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = !reduced
  controls.maxPolarAngle = 1.5
  controls.zoomSpeed = 0.8

  let tint = TINT.white, tintNow = 1, tween = null, home = null, bound = null, view = null
  const setTint = (name, now) => {
    if (tint === TINT[name]) return
    tint = TINT[name]; tintNow = now ? 1 : 0
    if (now) applyTint(1)
  }
  const col = new THREE.Color()
  const applyTint = k => {
    hemi.color.lerp(col.set(tint.hemi), k); hemi.groundColor.lerp(col.set(tint.ground), k)
    sun.color.lerp(col.set(tint.sun), k)
    scene.background.lerp(col.set(tint.bg), k); scene.fog.color.copy(scene.background)
    hemi.intensity += (tint.hemiI - hemi.intensity) * k; sun.intensity += (tint.sunI - sun.intensity) * k
  }

  /** view = { target, az, el, width, height }: 폭과 높이가 화면에 들어오는 거리를 계산한다. */
  const poseOf = v => {
    const tan = Math.tan(camera.fov * Math.PI / 360)
    const dist = Math.max(v.height / 2 / tan, v.width / 2 / (tan * camera.aspect)) + (v.pad ?? 0)
    const az = (v.az ?? 0) * Math.PI / 180, el = (v.el ?? 25) * Math.PI / 180
    return { target: v.target.clone(), pos: v.target.clone().add(new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist)), dist }
  }
  const look = (v, { instant = false, area = null } = {}) => {
    view = v
    const to = home = poseOf(v)
    bound = area
    controls.minDistance = Math.min(2.5, to.dist * 0.4)
    controls.maxDistance = to.dist * (area ? 1.7 : 1.25)
    if (instant || reduced) { camera.position.copy(to.pos); controls.target.copy(to.target); tween = null; controls.update(); return }
    const far = camera.position.distanceTo(to.pos)
    tween = { t: 0, dur: Math.min(1.9, 0.7 + far / 55), a: camera.position.clone(), b: to.pos, c: controls.target.clone(), d: to.target, lift: far > 14 ? Math.min(9, far * 0.16) : 0 }
    controls.enabled = false
  }

  /** refit: 화면 모양이 크게 바뀌면(휴대폰 돌리기, 그림 크게 보기) 돌려 본 시점이라도 다시 맞춘다. */
  const resize = refit => {
    const w = host.clientWidth, h = host.clientHeight
    if (!w || !h) return
    const turned = refit && Math.abs(Math.log(w / h / camera.aspect)) > 0.15
    for (const l of labels) l.w = 0
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    if (view && !free.on) {
      // 사용자가 시점을 바꾸지 않았다면 새 화면 비율에 다시 맞춘다.
      const still = turned || home && camera.position.distanceTo(home.pos) < 0.3
      if (still || tween) look(view, { instant: !tween, area: bound }); else home = poseOf(view)
    }
  }

  // ---- 이름표 ----
  const labels = new Set(), v3 = new THREE.Vector3()
  const addLabel = (el, position) => { const l = { el, position, show: false, w: 0 }; labelHost.append(el); labels.add(l); el.hidden = true; return l }
  const layoutLabels = () => {
    const W = host.clientWidth, H = host.clientHeight, placed = []
    for (const l of labels) {
      v3.copy(l.position).project(camera)
      const on = l.show && !free.on && v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.1
      if (l.el.hidden === on) l.el.hidden = !on
      if (!on) continue
      if (!l.w) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight }
      const x = Math.max(l.w / 2 + 6, Math.min(W - l.w / 2 - 6, (v3.x + 1) / 2 * W))
      let y = Math.max(l.h + 6, Math.min(H - 10, (1 - v3.y) / 2 * H))
      for (const q of placed) if (Math.abs(q.x - x) < (q.w + l.w) / 2 + 4 && Math.abs(q.y - y) < l.h + 3) y = q.y + l.h + 4
      placed.push({ x, y, w: l.w })
      l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`
    }
  }

  // ---- 누르기 ----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
  let down = null, onPick = () => {}
  const hit = e => {
    const r = renderer.domElement.getBoundingClientRect()
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2)
    ray.setFromCamera(ndc, camera)
    for (const h of ray.intersectObjects(scene.children, true)) {
      let o = h.object, shown = true, equip, station
      for (; o; o = o.parent) { shown &&= o.visible; equip ??= o.userData.equip; station ??= o.userData.station }
      if (shown && (equip || station)) return { equip, station }
    }
    return null
  }
  const dom = renderer.domElement
  dom.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, id: e.pointerId }; if (free.on) dom.setPointerCapture(e.pointerId) })
  dom.addEventListener('pointerup', e => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) onPick(hit(e))
    down = null
  })
  let hoverAt = 0
  dom.addEventListener('pointermove', e => {
    if (free.on && down) { free.yaw += e.movementX * 0.0035; free.pitch = Math.max(-0.9, Math.min(0.7, free.pitch + e.movementY * 0.003)); return }
    if (e.buttons || e.timeStamp - hoverAt < 90) return
    hoverAt = e.timeStamp
    dom.style.cursor = hit(e) ? 'pointer' : 'grab'
  })
  dom.addEventListener('webglcontextlost', e => e.preventDefault())

  // ---- 선택 표시 ----
  const ring = new THREE.Group()
  const bar = () => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), glow(0x0b6fc2))
  for (let i = 0; i < 4; i++) ring.add(bar())
  ring.visible = false
  scene.add(ring)
  const mark = b => {
    ring.visible = !!b
    if (!b) return
    const w = b.max.x - b.min.x + 0.5, d = b.max.z - b.min.z + 0.5, x = (b.max.x + b.min.x) / 2, z = (b.max.z + b.min.z) / 2, t = 0.1
    const put = (m, sx, sz, px, pz) => { m.scale.set(sx, 0.03, sz); m.position.set(px, 0.06, pz) }
    put(ring.children[0], w, t, x, z - d / 2); put(ring.children[1], w, t, x, z + d / 2)
    put(ring.children[2], t, d, x - w / 2, z); put(ring.children[3], t, d, x + w / 2, z)
  }

  // ---- 자유 관람 ----
  const free = { on: false, yaw: 0, pitch: 0, keys: new Set(), boxes: [], limit: null }
  const EYE = 2.3
  const setFree = (on, at) => {
    free.on = on
    controls.enabled = !on && !tween
    free.keys.clear()
    if (on) {
      tween = null
      camera.position.set(at.x, EYE, at.z)
      free.yaw = 0; free.pitch = -0.02
      mark(null)
    }
    camera.fov = on ? 58 : 35
    camera.updateProjectionMatrix()
  }
  const walk = dt => {
    const k = free.keys, f = (k.has('f') ? 1 : 0) - (k.has('b') ? 1 : 0), s = (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0)
    free.yaw += ((k.has('tl') ? 1 : 0) - (k.has('tr') ? 1 : 0)) * dt * 1.1
    if (f || s) {
      const v = 5.5 * dt / Math.hypot(f, s), sn = Math.sin(free.yaw), cs = Math.cos(free.yaw)
      const nx = camera.position.x + (-sn * f + cs * s) * v, nz = camera.position.z + (-cs * f - sn * s) * v
      const ok = (x, z) => Math.abs(x) < free.limit.x && Math.abs(z) < free.limit.z && !free.boxes.some(b => x > b.min.x - 0.6 && x < b.max.x + 0.6 && z > b.min.z - 0.6 && z < b.max.z + 0.6)
      if (ok(nx, camera.position.z)) camera.position.x = nx
      if (ok(camera.position.x, nz)) camera.position.z = nz
    }
    camera.rotation.set(free.pitch, free.yaw, 0, 'YXZ')
  }

  // ---- 버튼으로 보는 시점 조작 ----
  const nudge = (dAz, zoom) => {
    if (tween || free.on) return
    const o = camera.position.clone().sub(controls.target), s = new THREE.Spherical().setFromVector3(o)
    s.theta += dAz
    s.radius = Math.max(controls.minDistance, Math.min(controls.maxDistance, s.radius * zoom))
    camera.position.copy(controls.target).add(o.setFromSpherical(s))
  }

  // 느린 기기: 픽셀 비율을 낮추고, 그래도 느리면 그림자를 끈다.
  let slow = 0, seen = 0, adapt = true
  const watch = dt => {
    if (!adapt || ++seen < 30 || dt > 0.5) return
    slow = slow * 0.95 + dt * 0.05
    if (seen % 60 || slow < 0.042) return
    if (ratio > 1) renderer.setPixelRatio(ratio = Math.max(1, ratio - 0.5))
    else if (sun.castShadow) sun.castShadow = false
    else if (ratio > 0.75) renderer.setPixelRatio(ratio = 0.75)
    else return
    seen = 0; slow = 0
    resize()
  }

  const frame = dt => {
    watch(dt)
    if (tintNow < 1) { tintNow = Math.min(1, tintNow + dt * 1.2); applyTint(tintNow) }
    if (free.on) walk(dt)
    else if (tween) {
      tween.t = Math.min(1, tween.t + dt / tween.dur)
      const k = EASE(tween.t)
      camera.position.lerpVectors(tween.a, tween.b, k)
      camera.position.y += Math.sin(k * Math.PI) * tween.lift
      controls.target.lerpVectors(tween.c, tween.d, k)
      camera.lookAt(controls.target)
      if (tween.t >= 1) { tween = null; controls.enabled = true; controls.update() }
    } else {
      if (bound) {
        controls.target.x = Math.max(bound.x - 10, Math.min(bound.x + 10, controls.target.x))
        controls.target.z = Math.max(bound.z - 7, Math.min(bound.z + 7, controls.target.z))
        controls.target.y = Math.max(0.2, Math.min(5, controls.target.y))
      }
      controls.update()
      if (camera.position.y < 0.4) camera.position.y = 0.4
    }
    renderer.render(scene, camera)
    layoutLabels()
  }
  const lightAt = p => { sun.position.set(p.x - 7, 17, p.z + 9); sun.target.position.set(p.x, 0, p.z) }
  return {
    scene, camera, controls, free, frame, resize, look, addLabel, mark, setTint, setFree, nudge, lightAt,
    fixQuality: () => { adapt = false; ratio = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(ratio); sun.castShadow = true; resize() },
    reset: () => view && look(view, { area: bound }),
    pick: fn => { onPick = fn },
    dropLabel: l => { l.el.remove(); labels.delete(l) }
  }
}
