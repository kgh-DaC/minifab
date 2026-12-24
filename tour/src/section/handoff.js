// 01~09가 이어받는 같은 웨이퍼의 단면. AFTER[id]는 그 스테이션이 끝난 모습이다.
// 여러 명이 동시에 만들어도 앞뒤가 맞도록 이 값을 약속으로 삼는다. 바꾸려면 앞뒤 스테이션을 함께 고친다.
// `npm run check`가 각 스테이션의 시작과 끝을 이 값과 비교한다.

/** 열린 무늬 두 곳. 감광액, 산화막, 불순물 영역이 모두 이 자리를 쓴다. */
export const OPEN = [[24, 38], [62, 76]]
/** 열린 곳만 v로 바꾸고 나머지는 base로 둔다. */
export const at = (base, v) => ({ base, spans: OPEN.map(([a, b]) => [a, b, v]) })

// 산화막은 실리콘 일부를 소모하며 자란다(막 두께의 약 44%).
const wafer = { si: 50.4 }
const oxide = { si: 46, ox: 10 }
const photo = { ...oxide, pr: at(14, 0) }
const etch = { ...oxide, ox: at(10, 0) }
const implant = { ...etch, si: at(46, 38), dop: at(0, 8) }
/** 고르게 덮이는 막: 윗면과 바닥에 t, 홈의 옆벽에 폭 side만큼 붙어 홈이 좁아진다. */
export const conformal = (t, side) => ({ base: t, spans: OPEN.flatMap(([a, b]) => [[a, a + side, { top: 56 + t }], [b - side, b, { top: 56 + t }]]) })
export const ILD = [16, 3] // 06이 끝났을 때의 두께와 옆벽 폭
const depo = { ...implant, ild: conformal(...ILD) }
const cmp = { ...implant, ild: { top: 61 } }
/** 구리 배선이 들어갈 홈 두 곳. 배리어가 바닥과 옆벽을 얇게 감싸고 그 안을 구리가 채운다. */
export const LINES = [[22, 40], [60, 78]]
export const WALL = 1, BOTTOM = 2 // 배리어의 옆벽 폭과 바닥 두께
const metal = {
  ...implant,
  ild: { base: { top: 61 }, spans: [[28, 34, 0], [66, 72, 0]] },
  m1: { base: 0, spans: [[28, 34, { top: 61 }], [66, 72, { top: 61 }]] },
  ild2: { base: { top: 73 }, spans: [[22, 40, 0], [60, 78, 0]] },
  bar: { base: 0, spans: LINES.flatMap(([a, b]) => [[a, a + WALL, { top: 73 }], [a + WALL, b - WALL, BOTTOM], [b - WALL, b, { top: 73 }]]) },
  m2: { base: 0, spans: LINES.map(([a, b]) => [a + WALL, b - WALL, { top: 73 }]) },
  ild3: { base: { top: 84 }, spans: [[66, 72, 0]] },
  bar3: { base: 0, spans: [[66, 66 + WALL, { top: 84 }], [66 + WALL, 72 - WALL, BOTTOM], [72 - WALL, 72, { top: 84 }]] },
  m3: { base: 0, spans: [[66 + WALL, 72 - WALL, { top: 84 }]] },
  pad: { base: 0, spans: [[56, 82, 5]] },
  pass: { base: { top: 96 }, spans: [[60, 78, 0]] }
}
const eds = { ...metal, pad: { base: 0, spans: [[67, 70, 3.4], [56, 82, 5]] } }

export const BEFORE_FIRST = { poly: 46 }
export const AFTER = {
  '01-wafer': wafer, '02-oxidation': oxide, '03-photo': photo, '04-etch': etch, '05-implant': implant,
  '06-deposition': depo, '07-cmp': cmp, '08-metal': metal, '09-eds': eds
}
const order = Object.keys(AFTER)
/** 이 스테이션이 이어받는 시작 상태 */
export const startOf = id => AFTER[order[order.indexOf(id) - 1]] ?? BEFORE_FIRST
