---
name: competency-mapping
description: "미니팹 스테이션별 직무·요구 역량 JSON(content/careers/)을 작성하는 규칙과 형식. competency-analyst가 직무 데이터를 쓰거나 고칠 때 사용하는 하위 작업용 스킬이다. 일반 취업 상담, 자기소개서, 채용 정보 검색에는 사용하지 않는다."
---

# 직무·역량 작성

## 순서

1. `brief.md`의 학습자 수준과 해당 공정 데이터의 작업·장비·불량을 읽는다. 공정 데이터가 아직 없으면 `station-map.json`의 `scope`를 기준으로 쓴다.
2. NCS(국가직무능력표준), 공공 직업 정보, 기업의 공식 직무 소개 순으로 근거를 찾는다.
3. 직무를 고르고, 각 역량이 **어떤 상황에서 쓰이는지**를 적는다.

## 형식: content/careers/{id}.json

| 필드 | 형식 | 설명 |
| --- | --- | --- |
| `id` | 문자열 | 스테이션 ID |
| `roles` | `[{title, mission, tasks}]` | 직무 1~3개. 공정 엔지니어, 설비 엔지니어, 오퍼레이터, 테스트 엔지니어 등 |
| `knowledge` | `[{item, usedWhen}]` | 알아야 할 것 |
| `skills` | `[{item, usedWhen}]` | 할 줄 알아야 할 것 |
| `attitudes` | `[{item, usedWhen}]` | 일하는 태도 |
| `ncs` | `[{name, code}]` | 확인한 NCS 능력단위. 확인하지 못했으면 빈 배열 |
| `majorsAndCerts` | `[문자열]` | 관련 전공·자격. "필수"와 "도움이 됨"을 구분 |
| `dayInLife` | 문자열 | 근무 중 만나는 상황과 해결 과정을 담은 3~5문장. 가상의 예시임을 밝힌다. |
| `startNow` | `[문자열]` | 학생이 지금 할 수 있는 준비 1~3개 |
| `sources` | `[{title, url, supports}]` | 근거 |
| `unverified` | `[문자열]` | 확인하지 못한 내용 |

`roles`, `knowledge`, `skills`, `attitudes`는 한 개 이상 채운다.

## 좋은 역량 서술

- 약함: `문제 해결 능력`
- 좋음: `{"item": "측정 데이터의 추세를 읽는 능력", "usedWhen": "식각 깊이가 서서히 얕아질 때 장비 부품의 마모를 의심하고 점검을 요청한다."}`

연봉과 채용 규모는 빨리 바뀌므로 넣지 않는다. 교대 근무나 방진복 착용 같은 근무 환경은 장단점을 과장하지 않고 쓴다.
