# 계획 8: 데모 모드 · 랜딩 · 로그인 화면 Implementation Plan

**Goal:** 포트폴리오 리뷰어가 **로그인 없이** 핵심 흐름을 본다(설계 G6, 시나리오 다). 랜딩 `/` 에서 "데모로 둘러보기"를 누르면 미리 준비된 데모 차량(기아 K5)으로 대시보드에 들어가, 교체 필요 · 곧 교체 · 보정 제안 · 계절 점검 · 예시 알림을 바로 보고, "테스트 알림 받기"로 실제 푸시를 받아 본다. 데모에서는 아무것도 저장되지 않는다.

**4주차 나누기:** 설계 4주차 나머지를 둘로 나눈다. 이 계획 = 데모 모드 + 랜딩 + 로그인 화면. 계획 9 = 반응형 · 접근성 · 오류/빈 상태 점검, E2E, README.

**Architecture:**
- 데모 데이터는 `src/server/demo/seed.ts` 가 **오늘 기준 상대 날짜**로 만든다(설계 4.4). 데모 사용자(`users.is_demo = true`, 고정 id) 1명 + 차 1대 + 정비 기록 · 실측 + 예시 알림 3건. "지우고 다시 만들기"를 한 트랜잭션으로(설계 10.2) → 일일 작업이 매일 다시 만들고, 없으면 데모 진입 때 만든다(프리뷰 DB 대비).
- 데모 세션은 Auth.js 의 database 세션을 그대로 쓴다: `/demo` 가 데모 사용자의 `sessions` 행을 만들고 Auth.js 와 같은 이름의 세션 쿠키를 심은 뒤 `/dashboard` 로 보낸다. 그래서 기존 `requirePageUser()` · 화면 코드는 바뀌지 않는다.
- 쓰기 차단은 한 곳: `src/server/auth/session.ts` 에 `requireWriter()`(데모면 "데모에서는 저장되지 않아요" 오류)를 두고, 모든 `actions.ts` · 쓰기 route 가 `requirePageUser()` / `requireUserId()` 대신 이것을 쓴다. 데모 허용 페이지는 설계 5.1(대시보드 · 상세 · 기록 · 알림함). 설정 · 온보딩은 데모면 랜딩으로.
- 데모는 일일 알림 작업에서 이미 빠진다(`users.is_demo` 조건, 계획 5).

**디자인 (Figma, `design/mycar.fig`):** 랜딩 `3:88`(데스크톱) · `3:179`(모바일), 로그인 `6:89`, 데모 대시보드 `9:943`, 데모 알림함 `16:951`.

**데모 데이터 목표 (Figma 9:943 · 설계 4.4):** 데모 K5(DL3 · 2020 · 가솔린), 설정 일 평균 35 km · 실측상 약 45 km → 보정 제안 1개, 교체 필요 1(브레이크액, 24개월 경과), 곧 교체 2(엔진오일 약 400 km 남음, 에어컨 필터 약 12일 남음), 겨울철 점검 체크 일부, 예시 알림 3건(교체 필요 · 곧 교체 · 계절 점검).

---

### Task 1: 데모 데이터 (서버)

**Files:** Create `src/server/demo/seed.ts`(+PGlite test). Modify `src/server/jobs/daily.ts`(데모 재생성).
- `resetDemo(db, today)`: 트랜잭션 안에서 데모 사용자의 차(→ CASCADE 로 기록 · 실측 · 체크 · 알림)를 지우고 다시 만든다. 사용자 행은 유지(세션이 끊기지 않게).
- `ensureDemo(db, today)`: 데모 차가 없을 때만 `resetDemo`.
- 테스트: 오늘이 언제든(예: 3월 · 11월 두 날짜로) 상태가 "교체 필요 1 · 곧 교체 2 · 보정 제안 있음"이고, 두 번 돌려도 행 수가 같다(멱등).

### Task 2: 데모 세션 · 쓰기 차단

**Files:** Create `src/app/demo/route.ts`(GET: ensureDemo → 세션 행 + 쿠키 → /dashboard), `src/server/demo/session.ts`(+test). Modify `src/server/auth/session.ts`(`requireWriter`, `isDemoUser`), 모든 `src/app/**/actions.ts` · `api/push/*/route.ts`(쓰기), 설정 · 온보딩 페이지(데모면 `/`로).
- 데모 세션 만료는 짧게(예: 2시간). 쿠키 이름은 Auth.js 규칙(`authjs.session-token`, https 면 `__Secure-` 접두사).
- 쓰기 시도 → 창 · 카드에 "데모에서는 저장되지 않아요" 안내(기존 `fieldErrors._` 경로로 보여 줌).
- 테스트: 데모 사용자는 `requireWriter` 가 거절, 일반 사용자는 통과. 다른 사람 세션을 만들 수 없음(데모 사용자 고정 id 만).

### Task 3: 데모 화면 문구 · 테스트 알림

**Files:** Modify 대시보드 · 알림함 페이지(데모 띠 문구, Figma 9:943 · 16:951), `CalibrationCard`(데모면 버튼 대신 "내 차를 등록하면 제안을 적용할 수 있어요."), 헤더(데모면 "내 차 등록" · "데모 나가기"). Create `src/app/api/push/demo-test/route.ts`, `src/server/push/demo.ts`(+test).
- `POST /api/push/demo-test`: 브라우저 구독 정보를 받아 **저장하지 않고** 1건만 보낸다. 같은 endpoint 는 10분에 1회(`demo_push_sends` 에 endpoint 해시와 시각).
- 대시보드 데모 띠에 "테스트 알림 받기" 버튼(권한 요청은 누를 때만).

### Task 4: 랜딩 `/` · 로그인 화면

**Files:** Modify `src/app/page.tsx`(지금은 임시 "준비 중"), `src/app/login/page.tsx`. Create `src/components/landing/*`, `src/styles/landing.css`, 로그인 CSS 정리.
- 랜딩(Figma 3:88 · 3:179): "내 차 정비 시기, 미리 알려드려요." 소개, "내 차 등록하기"(→ /login, 로그인돼 있으면 /dashboard) · "데모로 둘러보기"(→ /demo), 정비 현황 미리보기(정적 예시), 기능 소개. DB 를 읽지 않는 정적 페이지(설계 16장: Neon 콜드 스타트).
- 로그인(Figma 6:89): 카카오 · Google 버튼, "로그인 없이 먼저 써보고 싶으신가요? 데모로 둘러보기", 개인정보 처리 안내 링크.

### 마무리
- `npm run lint && npm run typecheck && npm test && npm run build`, 1440 · 390 확인(랜딩 → 데모 → 대시보드 · 상세 · 기록 · 알림함, 저장 시도 차단, 테스트 알림).
- 커밋: Task 마다 하나. 계획 7 브랜치에 남은 `AGENTS.md` 커밋(cb1c079)도 이 브랜치로 함께 들어간다.
- 병합 뒤 Neon `preview/feat/plan7-shop-news` · `preview/feat/plan8-demo-landing` 을 지운다.
