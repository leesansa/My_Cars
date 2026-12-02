# 계획 9: 반응형 · 접근성 · 오류 화면 점검, E2E, README Implementation Plan

**Goal:** 4주차 마무리(설계 15장 마지막 두 줄). 모든 화면을 데스크톱 · 모바일 · 키보드로 한 번씩 훑어 깨진 곳을 고치고, 핵심 흐름 하나를 Playwright 로 자동 확인하고, 포트폴리오 README 를 쓴다. 새 기능은 넣지 않는다.

**잘리는 순서(설계 15장):** 밀리면 E2E 를 먼저 뺀다. 점검 · README 는 자르지 않는다.

---

### Task 1: 전 화면 점검 (반응형 · 접근성 · 상태)

**대상 화면 13개:** `/` · `/login` · `/onboarding` · `/dashboard` · `/maintenance/[itemCode]` · `/records` · `/notifications` · `/settings` · `/settings/vehicle` · `/map` · `/shop` · `/news` · `/privacy`.

- **반응형:** 각 화면을 1440×900 · 390×844 에서 연다. 모바일은 `scrollWidth` 가 390 을 넘지 않는지 본다. 고칠 것은 `responsive.css` 에 둔다.
- **접근성:**
  - 버튼 · 입력에 라벨이 있는지(이름 없는 버튼 0개) 확인한다.
  - 페이지마다 `h1` 이 하나인지 확인한다.
  - Tab 키로 이동할 때 포커스 테두리가 보이는지 확인한다.
  - 대화 창은 Esc 로 닫히고, 닫히면 포커스가 원래 자리로 돌아오는지 확인한다.
  - 상태가 색만이 아니라 텍스트 배지로도 보이는지 확인한다.
  - 터치 대상이 44px 이상인지 확인한다.
  - 검사는 스크래치 스크립트로 한다(`scrollWidth`, 이름 없는 버튼 · 입력, h1 개수, 44px 미만 대상). 결과는 이 문서 아래 "점검 결과"에 적는다.
- **오류 · 빈 상태:**
  - 지금은 `dashboard/` 에만 `error.tsx` · `loading.tsx` 가 있다.
  - 앱 전체용 `src/app/not-found.tsx`(없는 정비 항목 · 주소)와 `src/app/error.tsx`(서버 오류 시 "다시 시도")를 추가한다.
  - Figma 에 없는 화면이므로 먼저 사용자에게 디자인이 있는지 묻는다. 없으면 같은 토큰으로 `PageLayout` 안에 단순 텍스트 + 링크로 만든다.
- 고친 것마다 테스트가 가능하면(순수 함수 · 서버) 테스트를 함께 둔다. CSS 만 고친 것은 화면 확인으로 대신한다.

### Task 2: E2E (Playwright, 데모 흐름 1개)

**Files:** `playwright.config.ts`, `e2e/demo.spec.ts`, `package.json`(`e2e` 스크립트 · `@playwright/test` devDependency), `.gitignore`(`test-results/` · `playwright-report/`), `.github/workflows/smoke.yml`.

- **흐름(설계 14장):** 랜딩 → "데모로 둘러보기" → 대시보드(데모 띠 · 차 이름) → "먼저 확인할 정비" 첫 항목 → 상세 → 지도로 이동(주소에 `item=`). 외부 API(카카오 지도) 결과는 확인하지 않고 화면 이동만 본다.
- 모바일(390) 한 번, 데스크톱 한 번 실행한다(Playwright projects 2개, Chromium 만).
- **실행 대상: 운영 주소(배포 뒤 smoke 에 이어서).** 이유:
  - 프리뷰는 Vercel 보호(우회 토큰 필요)가 걸려 있다.
  - 프리뷰에는 `AUTH_*` 가 없어서 세션 확인이 운영과 다르다.
  - 데모는 운영 DB 에서도 저장하지 않게 설계돼 있다(설계 10.2).
  - 그래서 `smoke.yml` 의 commit 대기 뒤에 `npx playwright test` 를 붙인다. `BASE_URL` 은 기존 `URL` 을 그대로 쓴다.
- 로컬에서는 `BASE_URL=http://localhost:3000 npm run e2e` 로 같은 테스트를 돌린다.
- Playwright 브라우저 내려받기(약 150MB)는 CI 에서만 하고(`npx playwright install --with-deps chromium`), 로컬에서는 사용자에게 한 번 확인받고 설치한다.

### Task 3: README

**File:** `README.md`(지금 없음). 이미지는 `docs/images/`.

설계 19장 구성을 따른다.
1. 한 줄 소개 + 데모 링크("로그인 없이 둘러보기" → `https://mycar-note.vercel.app`)
2. 스크린샷:
   - 데모 대시보드 · 상세 · 알림함 · 지도를 데스크톱 · 모바일로 찍는다.
   - Playwright 로 찍어 `docs/images/*.png` 에 둔다.
   - 30초 GIF 는 실제 푸시 수신 장면이 필요해서 사용자가 녹화한다(선택). 없으면 빼고 넣을 자리만 적는다.
3. 아키텍처 그림: 설계 8.2 를 Mermaid 로 옮긴다. GitHub 에서 그대로 그려진다.
4. 핵심 로직: 주행거리 추정 → 규칙 엔진 → 상태 → 알림 dedupe. 파일 경로 링크와 테스트 수를 적는다(커버리지 배지는 쓰지 않는다. CI 에 커버리지 수집이 없다).
5. 기술적 고민:
   - Schedules 중복 실행과 dedupe
   - 빌드 단계 마이그레이션 · 추가형 규칙
   - 프리뷰 DB 브랜치(무료 10개 한도 포함)
   - 서버리스 DB 연결
   - KST 날짜
   - 외부 API 종료(네이버 쇼핑) → 검색 링크로 바꾼 결정
6. Cloudflare 버전과 비교: 설계 0.2 표를 줄여서 넣는다.
7. 로컬 실행(CLAUDE.md "명령" 절 요약) · 환경 변수(`.env.example` 링크) · 정비 주기 출처 · 한계와 다음 단계.

### 마무리
- `npm run lint && npm run typecheck && npm test && npm run build` 를 모두 통과시킨다. 로컬에서 `npm run e2e` 도 돌린다.
- 커밋은 Task 마다 하나, 브랜치는 `feat/plan9-polish-e2e-readme`.
- 병합 뒤 smoke 에서 E2E 가 운영에 대해 통과하는지 Actions 에서 확인한다. Neon `preview/feat/plan9-…` 브랜치를 지운다.
- 실제 기기 푸시 수신 확인(안드로이드 · 데스크톱 Chrome · iOS PWA)은 사용자가 휴대폰으로 하고, 결과를 README 에 적는다.

## 점검 결과 (2026-12-02, 로컬 · 데모 세션)

- **점검 방법:** 화면을 iframe 으로 차례로 열어 검사했다. 검사 항목은 `scrollWidth`, h1 개수, 이름 없는 조작 요소, 높이 44px 미만 조작 요소이고, 글 속 인라인 링크는 빼고 봤다.
- **대상 화면:** `/` · `/login` · `/dashboard` · `/maintenance/*` · `/records` · `/notifications` · `/map` · `/shop` · `/news` · `/privacy` · 404
  - 실제 로그인으로 `/settings` · `/settings/vehicle` 도 봤다. `/onboarding` 은 차가 있는 계정이라 대시보드로 넘어가서 보지 못했다(계획 3 에서 Figma 와 비교해 확인한 화면).
- **반응형:** 390 · 1440 모두 가로 넘침 없음.
- **h1:** 모든 화면에 하나씩.
- **이름 없는 조작 요소:** 없음. 지도 왼쪽 아래 카카오 로고 링크는 SDK 가 만든 것이라 제외.
- **고친 것:**
  - 대시보드 "전체 정비 항목"의 이름 링크(높이 24px): 행 전체를 덮도록 했다(`::after`).
  - 지도 장소 버튼(32px) · 전화 링크(19px): 44px 로 늘렸다.
  - 없는 주소 · 없는 정비 항목: Next 기본 영문 404 대신 `NoticeScreen` 으로 한국어 404 · 오류 화면을 만들었다.
- **그대로 둔 것:**
  - 헤더 로고 링크(높이 32px): WCAG 2.2 최소 24px 은 넘는다.
  - 검색 입력(높이 24px): 44px 인 `<label>` 안에 있어서 라벨 어디를 눌러도 입력으로 간다.
- **대화 창:** 네이티브 `<dialog>` + `showModal()` 이라 Esc 로 닫기 · 포커스 가두기 · 포커스 복귀를 브라우저가 한다. 전역 `:focus-visible` 테두리가 있다.
- **점검 중 찾은 버그 (3b16922):**
  - 데모 세션인 채로 카카오 · 구글 로그인을 하면 Auth.js 가 새 계정을 데모 사용자에 연결했다. → 로그인 버튼이 데모 세션을 먼저 지운다.
  - `/api/auth/session` 응답에 sessionToken 이 실렸다. → id · 이름 · 이메일 · 사진만 돌려준다.
- **남은 것:** 데모 세션은 2시간으로 만들지만, Auth.js 가 세션을 읽을 때 만료를 30일로 늘린다(updateAge). 데모는 쓰기가 막혀 있어 그대로 둔다.
