# 홍익대학교 IEEE 웹사이트 — Frontend

홍익대학교 IEEE 웹사이트의 프론트엔드 저장소입니다.

## 관련 저장소

- Frontend: https://github.com/ieee-hongik/frontend
- Backend: https://github.com/ieee-hongik/backend

## 기술 방향

- React · TypeScript
- Tailwind CSS
- Zustand
- TanStack Query

## 개발 환경

- Node.js: 24.21.0
- npm: 11.19.0
- 빌드 도구: Vite
- 린터: ESLint
- 패키지 매니저: npm

의존성 버전 범위는 package.json에서, 정확한 설치 버전은
package-lock.json에서 관리합니다.

## 공통 라이브러리

- Tailwind CSS: Vite 플러그인 및 공통 CSS 연결
- Zustand: 설치 완료, 기능별 store는 추후 작성
- TanStack Query: QueryClientProvider 연결
- TanStack Query Devtools: 개발 환경에서 사용
- React Router: BrowserRouter 연결, 페이지별 라우트는 추후 작성
- Prettier: 공통 코드 포맷 적용
- ESLint: 코드 검사 및 Prettier 충돌 방지 설정 적용

코드 포맷 적용: npm run format
코드 포맷 검사: npm run format:check

## 설치 및 실행

저장소 루트에서 실행합니다.

```sh
npm ci
npm run dev
```

개발 서버 주소는 터미널의 Local 항목을 확인합니다.

## 코드 검사 및 빌드

```sh
npm run lint
npm run build
```

빌드 결과는 dist 폴더에 생성됩니다.

## Project 공고·지원 데모

- 방문자 모집 목록은 `/projects?demo=guest`, 학회원 모집 목록은 `/projects?demo=member`에서 시작합니다.
- `/admin/projects?demo=admin`에서 **메이커스 스튜디오**의 **이어서 작성하기**를 열어
  공고를 미리보기하고 게시할 수 있습니다.
- **공개 공고 보기**로 이동하고 상단의 **Logout → Log in**으로 학회원 계정으로 전환합니다.
  지원 완료 화면의 **지원 현황 조회하기**에서 제출본을 열 수 있습니다.
- 전체 목록에는 마감된 **컴퓨터 비전 워크숍** 공고가 있습니다. 모집 중인 공고의 주소에
  `?demo=student` 또는 `?demo=restricted`를 붙이면 자격 안내를 확인할 수 있습니다.
- 공고와 제출본은 브라우저 로컬 저장소에 저장됩니다. 데모 계정 전환은 현재 탭에 적용됩니다.
- `/projects/applications?tab=ended&demo=member`에서 종료된 지원의 불합격 및 보관 종료 데모를 확인할 수 있습니다.
- 라우트에서 기존 TanStack Query 개발 도구를 사용하려면 URL에 `?query-devtools`를 붙입니다.

### Project 심사부터 참여 완료까지

1. `/admin/projects/act-selection/selection?demo=admin`에서 ACT 페스티벌을 엽니다. **판정 공개하기**로 미결정 차단을 확인한 뒤 **22 김동규**와 **23 이서윤**을 선택해 일괄 통과로 판정하고 **판정 저장하기 → 판정 공개하기**를 누릅니다.
2. 면접에서 **22 김동규**와 **24 박민서**의 판정을 **통과**로 바꾼 뒤 **내부 판정 저장하기 → 면접 결과 공개하기**를 누릅니다. 운영진 검토의 **검토 결과 공개하기**를 누르면 최종으로 이동합니다.
3. **최종 판정하기**에서 **24 박민서**를 **최종 불합격**으로 저장하고 **최종 결과 공개하기**를 누릅니다. 학회원 계정의 `/projects/applications?tab=ended&demo=member`에서 **ACT 페스티벌 · 최종 합격**의 결과를 확인합니다.
4. `/admin/projects/act-selection/operations?demo=admin&demoAfterDeadline=1`을 열면 시연 공고의 참여 포기 마감이 지난 상태가 됩니다. **시작 조건 확인하기 → 활동 시작하기**를 누릅니다. 하차를 확인하려면 **23 이서윤**을 상태 관리에서 하차 처리합니다.
5. **활동 종료하기 → 종료 확정하기**를 누르고 `/mypage?demo=member`의 **참여 완료 이력**과 **전체 이력 조회하기**를 확인합니다.

학회원 데모 계정은 22 김동규의 지원에 연결됩니다. 3단계에서 참여 포기를 제출하면 해당 계정은 완료 이력에 포함되지 않습니다. 결과 공개 전에는 **진행 중 지원**에 접수 내역만 표시됩니다.

관리자 목록의 **ACT 페스티벌 (활동 예정 데모)**와 **ACT 페스티벌 (운영·종료 데모)**의 **참여자 관리**에서는 각각 시작 확인과 활동 종료 화면을 곧바로 확인할 수 있습니다. 게시한 공고의 대표 공고 지정은 **공고 관리 → 게시 설정**에서 변경하고, 미게시 초안은 **이어서 작성하기 → 프로젝트 기본 정보 → 초안 삭제하기**에서 삭제합니다.

**공개 결과 정정**은 `/admin/projects/act-result-correction/selection?stage=3&demo=admin`에서 확인할 수 있습니다. **공개 결과 정정하기**에서 **22 김동규 / 1차 지원서**를 선택하고 **탈락 → 통과**, 정정 사유를 확인한 뒤 **정정 내용 확인하기**를 누릅니다. `/projects/applications?demo=member`의 결과 정정 데모 카드에서 정정 안내와 통과 결과를 확인합니다. 참여 확정 이후의 비활성 상태는 `/admin/projects/act-operations-ready/selection?demo=admin`에서 확인할 수 있습니다.

### 다른 기능에서 UI 재사용

`src/components/ui/controls.tsx`에서 `Button`, `ButtonLink`, `Field`, `Input`,
`Select`, `Textarea`, `Panel`, `Dialog`를 가져올 수 있습니다. 버튼 모양은
`tone`으로 선택합니다. `Field`와 입력 컨트롤에 같은 `id`, `error`, `hint`를
넘기면 라벨과 입력 안내가 연결됩니다. 색상은 `src/components/ui/ui.css`의
`--ui-*` 변수에서 관리합니다.

Project 전용 화면, 스타일, 모집·지원 규칙은 `src/features/project/`에 있습니다.

## 브랜치 규칙

| 브랜치         | 용도                     |
| -------------- | ------------------------ |
| main           | 배포 브랜치              |
| dev            | 개발 통합 브랜치         |
| 타입/#이슈번호 | 작업 브랜치. 예: feat/#1 |

- 작업 브랜치는 최신 dev에서 생성합니다.
- 작업 브랜치에서 dev로 PR을 생성합니다.
- PR 작성자를 제외한 다른 개발자 최소 1명의 승인을 받습니다.
- 작업 브랜치 → dev: Squash and merge
- dev → main: Create a merge commit
- main·dev에 직접 푸시하지 않고 PR로 변경합니다.
- main 관리 및 머지 담당자는 추후 확정합니다.

저장소 초기 파일과 main·dev 생성은 보호 설정 적용 전에 진행합니다.

## 커밋 규칙

- 형식: 타입: 변경 내용
- 타입은 영문 소문자, 설명은 한글로 작성합니다.
- 제목 끝에 마침표를 붙이지 않습니다.
- 커밋에 이슈 번호를 넣지 않습니다.
- 본문은 변경 내용과 이유를 추가로 설명해야 할 때만 작성합니다.
- 관련 이슈는 작업 브랜치 이름과 PR에 표시합니다.

| 타입     | 용도                            |
| -------- | ------------------------------- |
| feat     | 새로운 기능 추가                |
| fix      | 버그 수정                       |
| refactor | 기능 변경 없는 코드 구조 개선   |
| docs     | 문서 작성 및 수정               |
| chore    | 기타 유지보수 작업              |
| build    | 빌드 설정 및 의존성 변경        |
| test     | 테스트 추가 및 수정             |
| style    | 들여쓰기·공백 등 코드 형식 변경 |
| design   | UI·CSS 변경                     |

예: feat: 공지사항 목록 조회 구현
예: chore: 저장소 협업 기반 초기 설정

## 환경 설정

실제 비밀값을 포함한 환경 파일은 커밋하지 않습니다.
필요한 환경변수가 정해지면 비밀값 없이 .env.example에 작성합니다.
