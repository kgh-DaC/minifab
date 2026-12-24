// 투어를 빌드해 공개 페이지 폴더(docs/)에 넣는다. 프로젝트 루트에서 실행한다.
//   node tour/scripts/publish-pages.mjs
// Word 자료는 이 컴퓨터의 lesson/export/에 있을 때만 새로 복사한다. 정답이 든 교사용 문서는 복사하지 않는다.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
execFileSync(process.execPath, ['.claude/skills/minifab-3d-build/scripts/build-single.mjs'], { stdio: 'inherit' })
mkdirSync('docs/files', { recursive: true })
const files = [
  ['tour/dist/minifab-tour.html', 'docs/index.html'], // 공개 주소에서 바로 열리는 투어
  ['tour/dist/minifab-tour.html', 'docs/minifab-tour.html'], // 내려받기용. 예전 주소로 들어와도 열린다
  ['lesson/export/1_교안_단원개요와_1-6차시.docx', 'docs/files/minifab-lesson-plan.docx'],
  ['lesson/export/2_학생용_팹투어여권.docx', 'docs/files/minifab-passport.docx'],
  ['lesson/export/3_학생용_평가지.docx', 'docs/files/minifab-assessment.docx']
]
for (const [from, to] of files) if (existsSync(from)) { copyFileSync(from, to); console.log('복사', to) } else console.log('건너뜀(없음)', from)
