// stations 폴더의 {id}.js를 자동으로 찾는다. 새 스테이션을 만들 때 이 파일을 고칠 필요가 없다.
/* global MINIFAB_DATA */
export const modules = {}
export const loadErrors = []
for (const { id } of MINIFAB_DATA.map.stations) {
  try {
    const m = require('./' + id + '.js').default
    if (m.id !== id) throw Error(`모듈 id가 파일 이름과 다릅니다: ${m.id}`)
    modules[id] = m
  } catch (e) {
    if (!/Module not found in bundle/.test(e.message)) loadErrors.push(Error(`${id}: ${e.message}`))
  }
}
