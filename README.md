# 반도체 3D 미니팹 견학

**한국폴리텍대학 광주캠퍼스 기계시스템과** 수업용 자료입니다.
3D로 만든 작은 반도체 공장을 공정 순서대로 견학하면서, 각 공정에서 **어떤 장비가 무슨 일을 하는지**와 **그곳에서 일하려면 어떤 능력이 필요한지**를 배웁니다.

[![15개 공정이 놓인 3D 미니팹 전체 모습](docs/img/overview.jpg)](https://kgh-dac.github.io/lecture-minifab/minifab-tour.html)

## 바로 사용하기

| 웹에서 열기 | 휴대전화로 열기 |
| --- | --- |
| 소개 페이지: <https://kgh-dac.github.io/lecture-minifab/><br>3D 견학: <https://kgh-dac.github.io/lecture-minifab/minifab-tour.html> | <img src="docs/img/qr.png" width="140" alt="소개 페이지 QR코드"> |

- PC의 Chrome이나 Edge를 권합니다. 휴대전화에서도 열리지만 화면이 좁아 일부 기능이 보이지 않습니다.
- **인터넷 없이 쓰기:** [minifab-tour.html](https://github.com/kgh-DaC/lecture-minifab/raw/main/docs/minifab-tour.html) 파일 하나를 내려받아 두 번 누르면 열립니다. 설치할 것은 없습니다.

## 견학하는 곳

| 구역 | 스테이션 |
| --- | --- |
| 입장 | 00 방진복과 클린룸 |
| 전공정 | 01 웨이퍼 제조 → 02 산화 → 03 포토 → 04 식각 → 05 이온주입 → 06 박막 증착 → 07 CMP 평탄화 → 08 금속 배선 |
| 웨이퍼 테스트 | 09 웨이퍼 테스트(EDS) |
| 후공정 | 10 백그라인딩과 다이싱 → 11 다이 본딩 → 12 와이어 본딩과 플립칩 → 13 몰딩과 패키지 마감 |
| 최종 테스트 | 14 최종 테스트와 출하 |

03~08은 층마다 필요한 공정을 골라 되풀이하는 구간입니다. 스테이션마다 **공정·장비·직무·퀴즈** 탭과 작업 단계별 단면 그림이 있습니다.

![포토 공정에서 빛을 받은 감광액이 단면에 나타나는 모습](docs/img/photo.jpg)

## 조작 방법

| 하고 싶은 일 | 방법 |
| --- | --- |
| 앞뒤 공정으로 이동 | 아래쪽 **이전·다음** 또는 키보드 ←·→ |
| 원하는 공정으로 바로 이동 | 아래 공정 이름, **공정 지도**, 또는 **전체 보기**의 이름표 |
| 장비 가까이 보기 | 장비나 이름표 누르기 |
| 동작 멈추기·다시 재생 | 단면 그림 위 버튼 또는 Space |

주소 끝에 `#station=03-photo`를 붙이면 그 공정에서 시작하고, `#station=03-photo&step=2`를 붙이면 두 번째 작업 단계가 열립니다. 자세한 조작법은 [tour/README.md](tour/README.md)에 있습니다.

## 수업 자료 (50분 × 6차시)

전문대·대학생과 직업훈련생, 모둠당 노트북 1대를 기준으로 만들었습니다.

| 자료 | Word | 원문 |
| --- | --- | --- |
| 단원 개요와 1~6차시 교안 | [내려받기](https://github.com/kgh-DaC/lecture-minifab/raw/main/docs/files/minifab-lesson-plan.docx) | [lesson/](lesson/) |
| 팹 투어 여권(학생 활동지) | [내려받기](https://github.com/kgh-DaC/lecture-minifab/raw/main/docs/files/minifab-passport.docx) | [02_worksheet.md](lesson/02_worksheet.md) |
| 학생용 평가지 | [내려받기](https://github.com/kgh-DaC/lecture-minifab/raw/main/docs/files/minifab-assessment.docx) | - |

> 평가 정답과 해설, 교사용 안내서, 불량 분석 카드는 학생도 볼 수 있는 이 저장소에 **올리지 않았습니다**. 교안에서 가리키는 `03_assessment.md`와 `04_teacher_guide.md`가 여기에 해당합니다.

## 수업 전에 확인할 것

- 장비 모양, 크기 비율, 웨이퍼 맵과 수율은 이해를 돕는 **예시**이며 실제와 다릅니다.
- 안전 설명은 개요입니다. 실제 약품과 장비는 해당 사업장의 안전 절차와 물질안전보건자료(MSDS)를 따르세요.
- `content/`의 `unverified` 항목은 원문으로 확인하지 못한 내용입니다. NCS·자격 정보와 일부 불량 원인이 들어 있으므로 수업 전에 확인하세요.
- 실제 수업의 소요 시간과 저사양 노트북에서의 속도는 아직 시험하지 않았습니다.

## 고쳐서 다시 만들기

[Node.js](https://nodejs.org/)가 필요합니다. 프로젝트 폴더에서 실행합니다.

```sh
npm install --prefix tour
node tour/scripts/publish-pages.mjs
```

`docs/minifab-tour.html`이 새로 만들어집니다. 이 파일을 커밋해 올리면 공개 페이지도 바뀝니다.

| 폴더 | 내용 |
| --- | --- |
| `content/` | 공정·장비·직무·퀴즈 데이터(JSON). **설명은 여기서 고칩니다.** |
| `tour/` | 3D 견학 소스([Three.js](https://threejs.org/)) |
| `lesson/` | 교안과 학생 활동지 원문 |
| `docs/` | 공개 웹페이지(GitHub Pages) |
| `.claude/`, `CLAUDE.md`, `brief.md` | Claude Code로 자료를 만들고 고칠 때 쓰는 설정과 기획 |

3D 화면에는 MIT 라이선스인 Three.js를 사용했습니다.
