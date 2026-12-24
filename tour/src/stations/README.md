# 스테이션 모듈 만들기

`src/stations/{id}.js` 파일 하나가 스테이션 하나다. 파일을 넣고 빌드하면 자동으로 등록된다. **자기 파일만 새로 만들고 공용 파일(`kit/`, `section/`, `main.js` 등)은 고치지 않는다.** 공용 부품에 문제가 있으면 반환값에 적는다. 완성된 예는 `03-photo.js`(단면 있음)와 `00-gowning.js`(단면 대신 다른 확대 그림)다.

## 모듈 형식

```js
import { AFTER, OPEN, at } from '../section/handoff.js'

export default {
  id: '04-etch',                       // 파일 이름과 같아야 한다
  tint: 'yellow',                      // 선택. 포토 구역의 노란 조명에만 쓴다
  view: { target: [0, 1.75, -0.3], az: 0, el: 25, width: 20, height: 7 },
  timeline: [{ step: 0, dur: 8 }, { step: 1, dur: 14 }],
  section: { steps: [{ set: {} }, { set: AFTER['04-etch'] }] },
  build({ THREE, kit, group, data, reduced }) {
    const machine = kit.cover({ w: 4, h: 3, d: 3, accent: kit.M.blue })
    group.add(machine)
    return {
      equipment: {
        'plasma-etcher': { object: machine, beats: [0, 1], view: { target: [0, 1.6, 0], az: -10, el: 20, width: 6, height: 4.5 }, label: [0, 3.3, 0] }
      },
      update({ beat, step, p, time, dt }) { /* 매 프레임 */ }
    }
  }
}
```

| 항목 | 뜻 |
| --- | --- |
| `view` | 처음 시점. `target`을 중심으로 `width`×`height`가 화면에 들어오게 거리를 자동 계산한다. `az`는 좌우 각도(+는 오른쪽에서 봄), `el`은 내려다보는 각도(도). 권장 `el` 15~30 |
| `signX` | 선택. 뒷벽 표지의 가운데 x(기본 −4.7, 범위 −5~5). 키 큰 장비가 표지를 가릴 때 쓴다 |
| `signW` | 선택. 뒷벽 표지의 폭(기본 9.6). 이름이 짧고 벽의 빈자리가 좁을 때 줄이면 `signX`를 더 옆으로 보낼 수 있다(글자 크기는 그대로) |
| `timeline` | 이야기 순서. `step`은 `content/stations/{id}.json`의 `steps` 번호(0부터), `dur`는 초. **모든 단계가 한 번 이상** 나와야 한다. 배열의 자리가 `beat`다. 화면 목록은 작업 단계마다 한 줄이고, 한 단계를 여러 구간으로 나누면 1-1, 1-2 단추가 붙는다 |
| `section` | 웨이퍼 단면. `steps`의 길이는 `timeline`과 같다. 01~09는 필수, 10~14는 선택 |
| `inset` | 단면 대신 그릴 때. `{ title, note, draw(ctx, W, H, frame) }`. 00, 10~14처럼 층 단면이 맞지 않는 곳에 쓴다. `section`과 `inset`이 모두 없으면 아래 그림과 단계 목록이 나오지 않으므로 하나는 만든다 |
| `equipment` | 키는 데이터의 `equipment[].id`와 **정확히** 같아야 한다. 다르면 오류가 나고 장면이 등록되지 않는다 |
| `beats` | 그 장비가 일하는 구간. 장비를 누르면 이 구간만 되풀이하고, 이름표에 "작동 중"이 뜬다 |
| `view`, `label`(장비) | 선택. 생략하면 크기를 재서 정한다 |

## 좌표와 크기

- 원점은 칸 바닥의 가운데, +z가 관람객 쪽, 단위는 약 1m. 쓸 수 있는 자리는 x −9~9, z −5.5~5, 높이 5까지다. 뒷벽 표지는 높이 3.9~5.1에 있고, 그 앞 z −5.6, 높이 5.6~7.1로 OHT가 지나간다.
- 카메라는 앞쪽 위에 있다. 큰 장비를 뒤에, 낮은 것을 앞에 둔다. 앞면은 `none`이나 `glass`로 열어 내부를 보여 준다.
- `kit`의 모든 부품은 `y`가 **바닥 높이**다. 구와 캡슐만 중심이다.

## 움직임 규칙

- `update`는 되도록 `beat`와 `p`(0~1)만으로 모습을 정한다. 학생이 단계를 건너뛰거나 되돌릴 수 있으므로 이전 프레임에 기대면 안 된다. 입자처럼 흘러가는 것만 `dt`를 쓴다.
- 멈춤이면 `dt`는 0이고 `time`도 멈춘다. `Date.now()`, `setTimeout`, 자체 `requestAnimationFrame`을 쓰지 않는다.
- 다른 구간에서 숨길 것은 매번 `visible`을 정한다.
- 멀리서 보는 모습은 `beat 0, p 0` 상태를 한 번 합쳐 쓴다. 이때 `InstancedMesh`와 웨이퍼는 빠진다.
- `material`을 직접 바꿀 때는 `kit.M`의 공용 재질을 고치지 말고 새로 만든다.

## 공용 부품 (`kit`)

| 부품 | 쓰임 |
| --- | --- |
| `box(w,h,d,재질,{x,y,z,r})`, `cyl(위 반지름,아래 반지름,h,재질,{…})`, `sphere`, `capsule`, `group([…],{x,y,z})` | 기본 도형 |
| `M.white panel grey dark black steel chrome copper blue teal amber glass amberGlass`, `glow(색,투명도)` | 재질. `glow`는 표시등, 빛, 플라스마 |
| `cover({w,h,d,deck,front,back,left,right,top,accent,tower})` | 장비 덮개. 면은 `'solid'｜'glass'｜'none'`, `top`은 `'half'`도 가능. `frontRail: false`면 앞쪽 위 가로대를 뺀다. `.status('run'｜'idle'｜'alarm')` |
| `signalTower()`, `foup()`, `loadPort({deck})` | 표시등, 웨이퍼 용기, 받침대 |
| `wafer({r,film})` | 웨이퍼. `.fill(색)`, `.draw(ctx => …, key)`는 중심 0, 반지름 1 좌표. `key`가 같으면 다시 그리지 않는다. `FILM`, `FIELDS`, `FIELD` 참고 |
| `robotArm({railZ,y,link})` | `.transfer(q, from, to, wafer)`로 집어 옮기기, `.park(자리)`로 대기. 자리는 `{x,y,z,rail}`. 웨이퍼와 로봇의 부모가 같아야 하고, 레일에서 자리까지 거리는 `link`의 2배보다 짧아야 한다 |
| `shell(r,h,{from,to,y})` | 앞을 튼 원통 챔버 벽. 각도 0이 관람객 쪽 |
| `paintPattern(wafer, 남은 막 색, 열린 곳 색)`, `mixColor(a,b,k)`, `cassette({r,count,gap})` | 03과 같은 칸 무늬, 색 섞기, 세운 웨이퍼 묶음 |
| `person()` | `.wear({hood,suit,boots,gloves})`, `.pose({walk,arms})` |
| `particles({max,color,size})`, `arrows({count,color,length})` | 입자, 방향이 있는 흐름 |
| `sign(글,{w,h,bg})`, `screen(w,h,draw)` | 표지판, 장비 화면. `.setText`, `.redraw` |
| `seg(p,a,b)`, `lin(p,a,b)`, `pulse(p,a,b,edge)`, `lerp` | 구간 계산. 부드럽게, 일정하게, 켜졌다 꺼지게 |

3D 글자는 짧은 이름표만 쓴다. 공정 설명문은 코드에 쓰지 않는다. 설명은 패널이 `content/`에서 읽는다.

## 웨이퍼 단면

층은 데이터로 선언한다. 각 단계의 `set`에는 **그 단계가 끝났을 때 달라지는 층만** 적고, 나머지는 앞 단계를 이어받는다. 첫 단계의 시작 모습은 앞 스테이션의 끝(`AFTER`)에서 자동으로 온다.

```js
section: {
  steps: [
    { set: {} },                                              // 변화 없음
    { set: { ox: at(10, 0) }, during: [0.3, 0.8],             // 열린 두 곳의 산화막만 0으로
      fx: { type: 'rain', during: [0.25, 0.8], spans: OPEN, color: '#7a4dff', label: '이온' } },
    { set: { pr: 0 }, during: [0.4, 0.7] }                    // 감광액 제거
  ]
}
```

- 층 ID와 쌓이는 순서: `section/model.js`의 `LAYERS` (`poly si dop ox pr prx ild m1 ild2 m2 ild3 m3 pad pass`)
- 두께: 숫자는 전면, `at(기본, 열린 곳)`은 열린 두 곳만 다르게, `{ top: 61 }`은 높이 61까지 평평하게 채움, `{ base, spans: [[x0, x1, 두께]] }`는 원하는 구간. 가로는 0~100
- `during`: 그 구간의 `p` 중 언제 변하는지. 3D 동작과 시각을 맞춘다.
- `layers: { bar: [0.24, 0.42] }`: 한 구간에서 층마다 변하는 시각을 달리할 때만 쓴다. `names: { m2: '구리 시드' }`는 그 구간에서만 층 이름표를 바꾼다. `fx`는 배열로도 줄 수 있다.
- `via: [{ set, during }]`: 한 구간 안에서 거쳐 가는 모습. 차례로 겹치고 마지막에 `set`이 된다. `morph: ['poly', 'melt']`: 두 층을 쌓지 않고 한 덩어리가 바뀌는 것으로 그린다. `note`: 그 구간에서만 단면 제목 옆에 덧붙이는 말.
- `fx.type`: `light`(마스크와 빛), `rain`(내려오는 액체·이온·가스), `measure`(폭 재기)
- **약속:** 01~09의 마지막 상태는 `section/handoff.js`의 `AFTER[id]`와 같아야 한다. 모두 이 값에 맞추면 앞뒤 스테이션이 없어도 따로 만들 수 있다.
- 도금 구리가 넘쳤다가 갈려 나가는 것처럼 중간에만 있는 모습은 가운데 단계에서 자유롭게 만든다.

## 점검

```sh
cd tour && npm run check                                             # 선언, 단계 누락, 단면 이어짐
cd .. && node .claude/skills/minifab-3d-build/scripts/build-single.mjs
node tour/scripts/shot.mjs <저장 폴더> 04-etch 04-etch:1:0.5 04-etch:1:0.5:plasma-etcher   # 원하는 순간 캡처
```

`shot.mjs`의 장면은 `{id}:{beat}:{p}:{장비 id}`다. 브라우저 오류도 함께 출력한다. 여러 명이 동시에 작업하면 `dist`를 서로 덮어쓰고, 한 파일의 문법 오류가 모두의 빌드를 막는다. 빌드가 남의 파일 때문에 실패하면 잠시 뒤 다시 한다.

목표: 스테이션당 도형 250개 이하, 반투명 재질은 꼭 필요한 곳만, 새 광원은 추가하지 않는다.
