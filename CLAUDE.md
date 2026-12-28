# CLAUDE.md

마이카노트(Vercel 버전): 내 차 맞춤 정비 시기 추천·알림 서비스(포트폴리오). 저장소 최상단이 곧 프로젝트 폴더다. 하위 폴더를 새로 감싸지 않는다.
설계는 `docs/superpowers/specs/2026-11-27-car-care-design-vercel.md`(짝: Cloudflare 버전 `2026-11-26-car-care-design.md`, 서비스 내용은 같음), 구현 계획은 `docs/superpowers/plans/`.

## 소통

- 답변 · 코드 주석 · 커밋 메시지 · 문서는 모두 한국어.
- 작업은 단계별로 하나씩 진행하고, 단계가 끝나면 결과를 보고한 뒤 다음 단계로 넘어간다.
- 되돌리기 어려운 일(DB 초기화 · 마이그레이션 적용, 실제 배포, git push, 파일 대량 삭제)은 한 번 확인받고 한다.
- Vercel · Neon · 카카오 · 구글처럼 계정 로그인이 필요한 일은 사용자가 할 단계를 안내한다.

## 명령 (저장소 최상단에서)

```bash
npm run dev        # next dev, 포트 3000 (쓰고 있으면 3001…로 바뀌니 로그에서 Local 주소 확인)
npm run lint       # eslint (eslint-config-next)
npm run typecheck  # tsc --noEmit
npm test           # vitest (DB 테스트는 PGlite, 접속 정보 필요 없음)
npm run build      # next build
npm run db:generate  # 스키마 → 마이그레이션 SQL (drizzle-kit generate)
npm run db:seed    # 차종 · 규칙 · 계절 시드 (멱등. 로컬은 .env.development.local 의 Neon dev 브랜치)
```

- 배포는 명령이 아니라 Git 연동이다: main push → 운영, PR → 프리뷰(+ Neon 프리뷰 DB 브랜치). Vercel 은 `vercel-build`(마이그레이션 → 시드 → `next build`)로 빌드한다.
- 코드를 고치면 lint · typecheck · test · build 를 모두 통과시킨 뒤 끝낸다.

## 구조 (순정 Next.js App Router, Vercel Functions · Node.js 런타임)

### 요청 흐름

```
화면  주소 → app/<경로>/page.tsx (서버 컴포넌트: requirePageUser() → server/<기능>/queries.ts 하나로 읽어 props 로)
           → components/<화면>/*.tsx (그리기만)  +  hooks/use*.ts (입력 폼 같은 화면 상태)
      저장 → app/<경로>/actions.ts (Server Action) → server/<기능>/*.ts → Neon
API   app/api/*/route.ts (route() 로 감쌈, 오류는 HttpError → 한국어 JSON) → server/* → Neon
계산  server/* 가 lib/domain(순수 계산)을 부르고, 화면 문구는 lib/<기능>/ (예: lib/dashboard/view.ts) 에서 만든다
```

### 폴더 역할

| 폴더 | 역할 | 규칙 |
|---|---|---|
| `src/app/` | 페이지 · Server Action(`actions.ts`) · route handler(`api/*/route.ts`) | 페이지는 로그인 확인 + 조회 함수 하나 + 조각 배치만. route 는 `route()`(`server/http.ts`)로 감싸고 오류는 `throw new HttpError(상태, '한국어')` |
| `src/components/common/` | 여러 화면이 같이 쓰는 부품(`PageLayout` · 헤더 · 하단 탭 · 푸터 · 상태 배지 · `Dialog` · `Field` · `DemoBanner` · `DemoButton` · `SearchLinks`) | 새 부품을 만들기 전에 여기부터 찾는다 |
| `src/components/<화면>/` | 화면 조각(`onboarding/`, `dashboard/` …) | 마크업 · 클래스만. 데이터 가공 · 상태 규칙을 넣지 않는다 |
| `src/hooks/` | 클라이언트 화면 상태 훅(`useOnboardingForm`) | 규칙은 lib 순수 함수를 부르고, 훅은 상태 변경 · 포커스 이동만 |
| `src/lib/domain/` | 정비 계산 순수 로직(추정 · 규칙 엔진 · 보정 · 계절 · 알림 후보) | DB · 네트워크 · 현재 시각에 의존하지 않는다. 오늘 날짜는 인자로 |
| `src/lib/<기능>/` | 화면 · 서버 공용 순수 함수(`onboarding/` 검증 스키마 · 폼 변환, `dashboard/` 표시 문구) | React · DB 를 import 하지 않는다 |
| `src/lib/*.ts` | 표시 형식(`format.ts`), 화면 구조 상수(`navigation.ts`) | |
| `src/server/<기능>/` | 기능별 서버 코드(`vehicles/`, `dashboard/`, `push/`, `jobs/`). 조회는 `queries.ts` | 함수는 `db` 를 첫 인자로, 사용자 데이터는 `userId` 로 범위를 좁힌다 |
| `src/server/auth/` | Auth.js 설정 · 세션 헬퍼 · `errors.ts` | route 는 `requireUserId()`(→ 401), 페이지 · 액션은 `requirePageUser()`(→ /login) |
| `src/server/db/` | 스키마 · 연결 · 마이그레이션 · 시드(`seeds/`, `seed.ts`) · 테스트 DB | 아래 "DB" 절 |
| `src/server/http.ts` | route 공용: `HttpError` · `route()` · `readJson` · `requireJobToken` | |
| `src/types/index.ts` | 화면과 서버가 같이 쓰는 타입(`ItemView`, `DashboardData` …) | 클라이언트 컴포넌트는 서버 타입을 여기서 가져온다 |
| `src/styles/` | 전역 CSS | 아래 "스타일 규칙" 절 |
| `scripts/` | 도구: `db-seed.ts`, `figma/`(.fig 해독), `vapid-keys.mjs` | 배포 코드가 아니다 |

- 테스트는 대상 파일과 같은 폴더의 `__tests__/` 에 둔다(`app/` 아래도 밑줄 폴더라 라우트가 생기지 않는다). DB 가 필요하면 PGlite(`createTestDb`).
- `src/server` 는 서버 컴포넌트 · route handler · Server Action 에서만 import 한다. 클라이언트 컴포넌트에서 부르지 않는다(타입은 `src/types`).
- 새 기능 순서: `lib/domain`(계산) → `server/<기능>`(저장 · 조회 + PGlite 테스트) → `lib/<기능>`(검증 · 표시 문구) → `app` 페이지 · 액션 → `components` · `hooks`.
- 상태가 필요한 컴포넌트만 `'use client'`.
- Edge 런타임은 쓰지 않는다(Neon 드라이버 · `web-push` 가 Node API 를 씀). route 에 `runtime = 'edge'` 를 넣지 않는다.
- 비밀값 · 설정은 `process.env` 로 읽는다. 서버 함수는 테스트를 위해 `db` 를 첫 인자로 받는다(`upsertSubscription(db, …)`).
- 코드 스타일: 작은따옴표, 세미콜론 없음, 2칸 들여쓰기.

## DB (Neon Postgres + Drizzle)

- 앱 쿼리는 풀링 연결 `DATABASE_URL`, 마이그레이션은 직접 연결 `DATABASE_URL_UNPOOLED`. 둘 다 Vercel 의 Neon 연동이 넣어 준다.
- 스키마를 고치면 `npm run db:generate` 로 SQL 을 만들어 커밋한다. 적용은 Vercel 빌드(`vercel-build`)가 한다.
- 마이그레이션은 **추가형만**(테이블 · nullable 컬럼 추가). 컬럼 삭제 · 이름 바꾸기는 두 번의 배포로 나눈다(설계 13.3).
- 테스트는 `src/server/db/test-db.ts`(PGlite 메모리 DB 에 같은 마이그레이션 SQL 적용)를 쓴다.

## 디자인 (Figma)

- 페이지의 시각 디자인(레이아웃 · 색 · 글꼴 · 간격 · 컴포넌트 모양)은 사용자가 Figma 로 직접 만든다. 임의로 디자인을 정하거나 꾸미지 않는다.
- Figma 디자인이 오기 전까지 화면은 **기능 우선 기본 화면**으로 만든다: 의미 있는 HTML 구조, 접근성(라벨 · 포커스 · 텍스트 배지), 동작과 데이터 연결, 상태(로딩 · 빈 상태 · 오류)까지. 스타일은 `variables.css` 토큰을 쓴 최소한(읽을 수 있는 간격 · 정렬)만.
- 컴포넌트는 나중에 디자인을 입히기 쉽게 나눈다: 데이터 · 로직(서버 컴포넌트, 훅, `src/lib`)과 보이는 부분(마크업 · 클래스)을 분리하고, 클래스 이름은 `화면__요소` 규칙을 지킨다.
- 사용자가 Figma 링크를 주면 그때 디자인을 적용한다:
  1. 해당 프레임을 읽는다. Figma MCP(design-to-code 스킬을 먼저 불러옴, `get_design_context` · `get_screenshot`)는 Starter 플랜 호출 한도가 작으므로, 사용자가 준 `.fig` 사본(`design/mycar.fig`, 커밋 안 함)을 `node scripts/figma/dump.mjs <노드id>`(값) · `svg.mjs <노드id> <파일>`(아이콘) · `dump.mjs --vars`(변수)로 읽는 것을 기본으로 한다. 프레임 id 는 계획 문서(`docs/superpowers/plans/`)에 적는다.
  2. 색 · 글꼴 · 간격 · 모서리 값은 `variables.css` 토큰으로 옮기고, 화면별 CSS 는 `src/styles/` 의 해당 파일에 쓴다. Figma 가 만든 코드를 그대로 붙이지 않고 이 프로젝트 구조 · 규칙에 맞춘다.
  3. 기능 · 데이터 흐름은 바꾸지 않는다. 디자인에 없는 상태(오류 · 빈 상태 등)는 같은 토큰으로 맞춰 만들고 사용자에게 알린다.
  4. 데스크탑 · 모바일을 Figma 와 나란히 비교해 확인한다.
- Figma 에 없는 화면이 필요해지면 만들기 전에 사용자에게 디자인이 있는지 묻는다.

## 스타일 규칙

- CSS 는 `src/styles/` 의 전역 CSS 파일(Tailwind 안 씀). `app/layout.tsx` 에서 variables → reset → globals → (공통 · 화면별) → responsive 순으로 불러온다.
- 클래스 이름은 `화면__요소`, 상태는 `is-` 접두사(`is-on`, `is-over`).
- 다른 화면의 클래스를 빌려 쓰지 않는다. 여러 화면이 같은 모양이면 `common.css` 의 공용 클래스로 만든다(`back-link` 뒤로 가기, `odometer-button` 계기판 값 업데이트, `demo-banner` 데모 안내, `status-badge`, `button`). 남색 카드 배경은 `--c-navy-grad` 토큰.
- 색 · 글꼴 · 간격은 `variables.css` 토큰만 쓴다. 인라인 스타일은 계산값(진행률 `--progress` 등)에만.
- 정비 상태 색(`--c-ok` · `--c-soon` · `--c-over` · `--c-unknown`)은 색만으로 구분하지 않고 텍스트 배지를 함께 쓴다.
- 모바일 우선. 넓은 화면 조정은 `responsive.css` 한 곳에 모은다.

## Git

- 브랜치에서 작업하고 PR 로 main 에 합친다(main 은 ruleset 「main 보호」로 PR · CI `check` 통과 필수). 원격 `origin` = 이 저장소(My_Cars).
- 예외: 문서 파일(`*.md`, `docs/`)만 바뀐 커밋은 PR 없이 main 에 바로 push 해도 된다(ruleset 에 저장소 관리자 우회를 둠). GitHub 는 파일 경로로 우회를 제한하지 못하므로, 코드 · 설정 · 워크플로가 하나라도 섞이면 반드시 PR 로 한다. push 전에 `git diff --stat origin/main..HEAD` 로 문서만 있는지 확인한다. 이런 커밋은 Vercel 이 운영 빌드를 건너뛴다(`vercel.json` 의 `ignoreCommand`).
- 커밋 메시지: `feat: …`(기능), `fix: …`, `docs: …`(문서), `ci: …`(워크플로), `chore: …`(설정 · 정리). 첫 줄 요약 + 필요하면 `-` 목록.
- 커밋 · PR 에 Claude 표기(`Co-Authored-By`, `Claude-Session` 등)를 넣지 않는다(`.claude/settings.json` 의 `attribution`). 클라우드 세션처럼 작성자가 `Claude` 로 잡힌 환경에서는 커밋 전에 `git config user.name "geon young Hwang"`, `git config user.email "180247491+leesansa@users.noreply.github.com"` 으로 맞춘다.
- 커밋 전에 `git status` 로 의도한 파일만 들어가는지 본다. `.env*` 는 절대 커밋하지 않는다(값 없는 `.env.example` 만).
- 새 도구를 설치하면 그 도구의 캐시 · 생성물이 `.gitignore` 에 있는지 확인한다.

## 비밀값

- 운영 · 프리뷰 값은 Vercel 환경 변수(Production / Preview / Development 별, Sensitive)에만. 로컬은 `vercel env pull .env.local` 로 받은 `.env.local`.
- 새 변수를 추가하면 `.env.example` 에 이름과 설명(값 없이)을 같이 적는다. 환경 변수를 바꾸면 재배포해야 반영된다.

## 화면 확인

- 화면을 바꾸면 데스크탑(1440×900)과 모바일(390×844) 둘 다 실제로 열어서 본다. 모바일은 가로 넘침(`scrollWidth`)을 확인.
- 개발 서버를 띄웠으면 끝나고 그 프로세스만 정확히 끈다.

반드시 한글로 작성할것
