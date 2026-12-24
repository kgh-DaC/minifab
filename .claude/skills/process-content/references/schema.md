# content/stations/{id}.json 형식

모든 필드는 필수다. 해당 사항이 없는 배열은 빈 배열로 둔다. 단, 점검 스크립트는 `steps`, `equipment`, `quiz`가 비어 있으면 실패로 처리한다.

| 필드 | 형식 | 설명 |
| --- | --- | --- |
| `id` | 문자열 | `station-map.json`의 ID이자 파일 이름 |
| `hook` | 문자열 | 스테이션에 들어설 때 던지는 질문 한 문장 |
| `purpose` | 문자열 | 이 공정이 필요한 이유 |
| `waferBefore`, `waferAfter` | 문자열 | 공정 전후 웨이퍼·칩의 상태 |
| `steps` | `[{title, detail}]` | 작업 순서 3~6개 |
| `equipment` | `[{id, nameKo, nameEn, role, principle, look, motion}]` | 대표 장비 1~3개. `id`는 영문 소문자와 하이픈, 전체에서 유일 |
| `materials` | `[{name, use}]` | 재료·가스·약품과 용도 |
| `parameters` | `[{name, why, example}]` | 관리 변수. `example`은 출처가 없으면 빈 문자열 |
| `defects` | `[{name, cause, check}]` | 대표 불량, 원인, 확인 방법 |
| `safety` | `[{hazard, protection}]` | 위험과 보호 방법 |
| `misconceptions` | `[{wrong, right}]` | 자주 하는 오해와 바른 설명 |
| `narration` | 문자열 | 투어 가이드 해설 |
| `quiz` | `[{q, choices, answer, why}]` | 1~3문항. `answer`는 0부터 세는 선택지 번호 |
| `sources` | `[{title, url, supports}]` | `supports`는 근거가 되는 필드 이름 배열 |
| `unverified` | `[문자열]` | 확인하지 못한 내용과 이유 |

## 부분 예시

```json
{
  "id": "03-photo",
  "hook": "이 방만 조명이 노란 이유는 무엇일까요?",
  "waferBefore": "표면에 박막이 고르게 덮여 있고 무늬는 없다.",
  "waferAfter": "감광액이 회로 모양대로 남아 다음 식각의 가림막이 된다.",
  "equipment": [{
    "id": "scanner",
    "nameKo": "노광기",
    "nameEn": "Scanner",
    "role": "마스크의 회로 무늬를 감광액에 옮긴다.",
    "principle": "빛을 마스크와 광학계에 통과시키거나 반사시켜 웨이퍼에 축소해 비춘다.",
    "look": "큰 직육면체 본체 안에 위에서부터 마스크대, 광학계, 웨이퍼 스테이지가 놓인다.",
    "motion": "빛이 칸 하나를 훑으면 웨이퍼 스테이지가 다음 칸으로 이동한다."
  }],
  "quiz": [{
    "q": "포토 공정이 끝난 직후 웨이퍼에 남는 것은?",
    "choices": ["감광액 무늬", "완성된 금속 배선", "잘린 칩"],
    "answer": 0,
    "why": "포토는 무늬를 감광액에 만드는 단계이고, 아래 막을 깎는 일은 식각이 한다."
  }]
}
```
