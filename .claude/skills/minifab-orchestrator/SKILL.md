---
name: minifab-orchestrator
description: "반도체 3D 미니팹 투어와 교안을 제작하는 전체 흐름을 조율한다. '미니팹 만들어줘', '미니팹 건설 시작', '반도체 팹 투어 교안 만들어줘'와 같은 최초 제작, 그리고 '포토 스테이션 장비 설명 고쳐줘', '미니팹에 세정 공정 추가', '교안을 4차시로 줄여줘', '투어 화면만 다시 만들어줘'처럼 미니팹 산출물을 지정한 수정·재실행에 사용한다. 반도체 개념 질문, 미니팹과 무관한 교안·3D 작업, 하네스 자체의 구조 변경에는 사용하지 않는다."
---

# 미니팹 오케스트레이터

공정 데이터 하나를 원본으로 삼아 3D 투어와 교안을 만든다. 현황이나 계획만 물으면 파일을 바꾸거나 에이전트를 부르지 않고 답한다.

```
brief.md + station-map ─→ [1 콘텐츠: 공정 ∥ 직무] ─→ 검토 ─→ [2 투어 시제품 → 전체] ─→ 검토 ─→ [3 교안] ─→ 검토 ─→ 완료
```

## 담당과 파일 소유권

| 담당 | 쓰는 곳 | 스킬 |
| --- | --- | --- |
| 메인 | `brief.md`, `content/station-map.json`, `_workspace/` | 이 스킬 |
| `process-curator` | `content/stations/` | `process-content` |
| `competency-analyst` | `content/careers/` | `competency-mapping` |
| `fab-builder` | `tour/` | `minifab-3d-build` |
| `lesson-designer` | `lesson/` | `tour-lesson-plan` |
| `minifab-qa` | 없음(결과 반환) | `minifab-qa` |

각 파일의 담당을 하나로 유지해 병렬 작업의 충돌을 막는다. 결함도 원본 담당에게 보낸다. 예를 들어 투어 패널의 공정 설명이 틀리면 `content/`를 고치고 다시 빌드한다.

## 실행 모드

| 단계 | 모드 | 이유 |
| --- | --- | --- |
| 1 콘텐츠 작성 | 서브에이전트 병렬 위임 | 스테이션끼리 독립적이다. |
| 2 투어, 3 교안 | 지속형 에이전트 | 같은 담당이 검토 결과를 받아 고친다. |
| 검토 | 서브에이전트 | 작성 맥락과 떨어져 판단한다. |

`SendMessage`를 쓸 수 있으면 에이전트 ID로 수정 요청을 보낸다. 없으면 산출물 경로와 지적 사항을 담아 새로 호출한다. `Agent`를 쓸 수 없으면 메인이 각 스킬을 읽고 순서대로 수행하되 "독립 검토 없음"을 보고한다. 사용자 정의 유형이 목록에 없으면 정의 파일이 아직 로드되지 않은 것이므로 세션을 다시 시작하도록 안내한다.

## 0단계 — 범위 확인

1. `brief.md`를 읽는다. 대상 학년·총 시수·기기 여건이 `미정`이면 한 번에 모아 묻는다. 답을 받을 수 없으면 파일의 기본값을 쓰고 가정임을 알린다.
2. `content/station-map.json`이 없으면 이 스킬의 `assets/station-map.json`을 복사한다. 사용자가 공정을 추가·제외했으면 반영한다.
3. 요청을 구분한다.
   - **최초 제작**: 1단계부터 진행한다.
   - **일부 수정**: 아래 「일부 재실행」을 따른다.
   - **중단 후 이어가기**: 이전 `run_meta.json`과 실제 파일을 대조해 끝나지 않은 단계부터 진행한다.
4. `_workspace/runs/<YYYYMMDD-순번>/`을 만들고 `run_meta.json`을 기록한다. 이전 실행 폴더는 보존한다. 수정 실행이면 바꿀 산출물을 `before/`에 복사해 되돌릴 수 있게 한다.

## 1단계 — 콘텐츠

1. 스테이션을 전공정·후공정 등 연속된 묶음으로 나눠 `process-curator` 3개와 `competency-analyst` 2개 이하를 한 메시지에서 병렬로 부른다. 각 호출에 담당 ID를 명시한다.
2. 완료된 ID를 실제 파일과 대조한 뒤 점검한다.
   `node .claude/skills/minifab-orchestrator/scripts/validate.mjs content`
3. 묶음 경계의 웨이퍼 상태가 이어지는지 메인이 확인한다.
4. `minifab-qa`에 콘텐츠 검토를 맡긴다. 투어를 만들기 전에 사실 오류를 잡아야 3D와 교안을 다시 만드는 일을 막는다.

## 2단계 — 3D 투어

1. `fab-builder`에 공통 틀과 `00-gowning`, `03-photo`를 먼저 맡긴다. 포토는 조명, 동작, 단면 변화, 반복 표시가 모두 필요해 틀을 시험하기 좋다. 스테이션 구성이 다르면 비슷한 조건의 두 곳을 고른다.
2. 시제품을 열어 볼 수 있게 경로를 알리고 화면 캡처를 확인한다. 사용자가 단계별 확인을 원했으면 여기서 의견을 받는다. 시제품에서는 점검 도구가 미구현 스테이션을 실패로 보고하는 것이 정상이다. 구현한 두 곳에 문제가 없는지만 본다.
3. 나머지 스테이션을 같은 담당에게 맡긴다.
4. 메인이 직접 점검하고 출력을 저장한다.
   `node .claude/skills/minifab-orchestrator/scripts/validate.mjs tour`
   `node .claude/skills/minifab-3d-build/scripts/smoke.mjs _workspace/runs/<id>/shots`
5. 출력과 캡처 경로를 넘겨 `minifab-qa`에 투어 검토를 맡긴다.

## 3단계 — 교안

1. 투어가 통과하면 `lesson-designer`를 부른다. 실제 조작법과 위치를 교안에 적어야 하므로 투어보다 먼저 시작하지 않는다.
2. `node .claude/skills/minifab-orchestrator/scripts/validate.mjs lesson`을 실행한다.
3. `minifab-qa`에 교안 검토를 맡긴다.
4. `brief.md`의 문서 형식에 Word가 있으면 `anthropic-skills:docx` 등 사용할 수 있는 문서 스킬로 `lesson/export/`에 변환한다. 도구가 없으면 Markdown까지만 제공하고 알린다.

## 검토와 수정 반복

- 결과를 `_workspace/runs/<id>/{단계}_qa_{회차}.md`에 저장하고 `치명`, `중요` 항목을 담당에게 보낸다. 고친 뒤 스크립트와 해당 범위를 다시 검토한다.
- 단계마다 수정은 최대 2회다. 그 뒤에도 남은 문제는 숨기지 말고 사용자에게 선택지를 준다. 남은 `치명` 항목이 있으면 다음 단계로 넘어가지 않는다.

## 일부 재실행

| 바뀐 것 | 다시 할 일 |
| --- | --- |
| 공정·직무 설명 | 해당 JSON → 콘텐츠 점검·검토 → 투어 재빌드·점검 → 그 내용을 쓴 교안 부분 |
| 장비의 `look`, `motion`, 장비 `id` | 위 작업 + 해당 스테이션 모형 |
| 스테이션 추가·삭제·순서 | `station-map.json`과 앞뒤 스테이션 → 해당 투어 모듈과 동선 → 차시 배치와 평가 |
| 투어 화면만 | 투어 → 점검·검토. 조작법이 바뀌면 교안의 해당 부분 |
| 대상 학년 | 콘텐츠 난이도 → 투어 재빌드 → 교안 전체 |
| 시수·교안 형식 | 교안만 |

## 기록

`run_meta.json`에 로컬 ID, 이전 ID, 요청 요약, 단계별 `id`, `status`, `needs`, `inputs`, `outputs`를 적는다. `inputs`와 `outputs`는 프로젝트 기준 파일 경로와 SHA-256의 쌍이다. 입력에는 데이터와 사용한 스킬 파일을 넣는다. 단계는 선행 단계부터 배열 `stages`에 넣는다.

```sh
node .claude/skills/minifab-orchestrator/scripts/check-reuse.mjs hash brief.md content/station-map.json
node .claude/skills/minifab-orchestrator/scripts/check-reuse.mjs verify _workspace/runs/<id>/run_meta.json
```

`verify`의 종료 코드 0은 모두 재사용 가능, 2는 다시 할 단계 있음, 1은 기록 오류다.

## 오류 처리

- 일시 오류는 한 번만 다시 시도한다. 인증·권한·사용량 한도 문제는 해결될 때까지 멈추고 알린다.
- 일부 스테이션이 빠지면 해당 ID를 남기고, 그 스테이션에 의존하는 작업을 보류한다. 빈칸을 추측으로 채우지 않는다.
- `npm install`이 막히면 콘텐츠 작업까지 마치고 필요한 패키지(`three`, `esbuild`)를 알린다.
- `smoke.mjs`가 종료 코드 3을 내면 통과가 아니라 `미검증`이다. 사용자에게 직접 열어 확인해 달라고 요청한다.

## 완료 보고

투어 파일 경로, 교안 경로, 스테이션 완료 수, 점검 결과, `unverified` 항목, 미검증 범위를 짧게 알린다. `unverified` 항목은 수업 전에 교사가 확인해야 하므로 빠뜨리지 않는다.

## 테스트 시나리오

- **정상 흐름**: "미니팹 만들어줘" → 브리프 확인 → 15개 스테이션의 콘텐츠 30개 파일 → 콘텐츠 통과 → 시제품 2곳 → 전체 투어 `장면 15/15` → 교안 검토 통과 → 경로와 미확인 항목 보고
- **오류 흐름**: `competency-analyst`가 `05-implant`를 남기고 중단 → `validate.mjs content`가 누락 파일을 보고 → 원인이 일시 오류면 그 ID만 한 번 재시도 → 다시 실패하면 2단계를 보류하고 완료 14/15와 사유 보고
- **수정 흐름**: "포토 장비 설명 고쳐줘" → `03-photo` JSON만 수정 → 콘텐츠 검토 → 투어 재빌드 → 해당 교안 부분만 대조. 다른 스테이션은 다시 만들지 않는다.
