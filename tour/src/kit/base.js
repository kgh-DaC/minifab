// 기본 도형과 공용 재질. 약속: 모든 부품의 y는 "바닥 높이"다. 단위는 대략 1 = 1m.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o })

export const M = {
  white: std(0xf4f7f9, { roughness: 0.42 }),
  panel: std(0xdbe3e9, { roughness: 0.5 }),
  grey: std(0x9fadb8),
  dark: std(0x33424f, { roughness: 0.6 }),
  black: std(0x18222b, { roughness: 0.4 }),
  steel: std(0xc3ccd3, { metalness: 0.75, roughness: 0.3 }),
  chrome: std(0xe8eef2, { metalness: 0.95, roughness: 0.15 }),
  copper: std(0xc77b4a, { metalness: 0.8, roughness: 0.3 }),
  blue: std(0x2b6ea6),
  teal: std(0x2f8f8b),
  amber: std(0xe8a33d),
  cloth: std(0xfbfcfd, { roughness: 0.9 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xbfd9e6, transparent: true, opacity: 0.16, roughness: 0.1, metalness: 0, depthWrite: false, side: THREE.DoubleSide }),
  amberGlass: new THREE.MeshStandardMaterial({ color: 0xffb52e, transparent: true, opacity: 0.22, roughness: 0.2, depthWrite: false, side: THREE.DoubleSide }),
  ghost: new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, roughness: 0.9, depthWrite: false })
}

/** 스스로 빛나는 재질. 표시등, 가열판, 빛줄기에 쓴다. */
export const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({
  color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide, toneMapped: false
})

const cache = new Map()
/** 같은 치수의 지오메트리를 한 번만 만든다. */
export const geo = (key, make) => {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key)
}

const place = (mesh, y0, { x = 0, y = 0, z = 0, shadow = true, name } = {}) => {
  mesh.position.set(x, y + y0, z)
  const solid = shadow && !mesh.material.transparent
  mesh.castShadow = solid
  mesh.receiveShadow = solid
  if (name) mesh.name = name
  return mesh
}

/** 상자. r을 주면 모서리를 둥글린다. */
export function box(w, h, d, mat = M.white, o = {}) {
  let mesh
  if (o.r) mesh = new THREE.Mesh(geo(`rb${w},${h},${d},${o.r}`, () => new RoundedBoxGeometry(w, h, d, 2, o.r)), mat)
  else {
    mesh = new THREE.Mesh(geo('unit', () => new THREE.BoxGeometry(1, 1, 1)), mat)
    mesh.scale.set(w, h, d)
  }
  return place(mesh, h / 2, o)
}

/** 원기둥. rTop과 rBottom이 다르면 원뿔대가 된다. */
export function cyl(rTop, rBottom, h, mat = M.steel, o = {}) {
  const n = o.seg ?? 28, open = !!o.open
  return place(new THREE.Mesh(geo(`c${rTop},${rBottom},${h},${n},${open}`, () => new THREE.CylinderGeometry(rTop, rBottom, h, n, 1, open)), mat), h / 2, o)
}

export function sphere(r, mat = M.white, o = {}) {
  return place(new THREE.Mesh(geo(`s${r}`, () => new THREE.SphereGeometry(r, 20, 14)), mat), 0, o)
}

export function capsule(r, len, mat = M.white, o = {}) {
  return place(new THREE.Mesh(geo(`cap${r},${len}`, () => new THREE.CapsuleGeometry(r, len, 5, 14)), mat), 0, o)
}

/** 자식들을 한 묶음으로 만든다. group([a, b], { x, y, z }) */
export function group(children = [], { x = 0, y = 0, z = 0, name } = {}) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  if (name) g.name = name
  if (children.length) g.add(...children)
  return g
}

// ---- 시간 계산 ----
export const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v
export const lerp = (a, b, t) => a + (b - a) * t
/** p가 a에서 b로 가는 동안 0에서 1로 부드럽게 변한다. */
export const seg = (p, a, b) => { const t = clamp01((p - a) / (b - a)); return t * t * (3 - 2 * t) }
/** seg와 같지만 일정한 속도로 변한다. */
export const lin = (p, a, b) => clamp01((p - a) / (b - a))
/** a~b에서만 1이고 양 끝에서 부드럽게 0이 된다. */
export const pulse = (p, a, b, edge = 0.03) => seg(p, a, a + edge) * (1 - seg(p, b - edge, b))
