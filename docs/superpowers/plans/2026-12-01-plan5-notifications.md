# 계획 5: 알림 (일일 작업 · 알림함 · 알림 설정 · 회원 탈퇴) Implementation Plan

**Goal:** 설계 3주차의 알림 부분을 끝낸다. 매일 작업이 정비 알림을 만들어 알림함에 쌓고 구독 기기로 푸시를 보내며, 사용자는 알림함에서 읽고, 설정에서 알림 종류 · 구독 기기 · 테스트 알림 · 회원 탈퇴를 다룬다.

**Architecture:** 스키마(`notification_prefs` · `notifications` · `push_subscriptions`)와 후보 계산(`lib/domain/alerts.ts` `alertCandidates`), 푸시 발송(`server/push/send.ts`)은 이미 있다 → 마이그레이션 없음. 새로 만드는 것은 알림 문구(순수 함수), 일일 작업 본체, 알림함 · 설정 조회/저장, 화면.

**범위 밖:** 지도(계획 6, 설계 3주차의 나머지), 데모 모드 · 데모 테스트 알림(4주차), 최저가 · 소식.

**디자인 (Figma, `design/mycar.fig`):**
- 알림함 `16:89`: 전체 `16:90`, 안 읽은 알림 `16:499`, 받은 알림 없음 `16:759` (데모 `16:951` 은 범위 밖)
- 설정 `18:89`: 기본 `18:90` 의 "알림 설정" · "구독 기기" · "계정" 절, 알림 꺼짐과 iPhone 안내 `18:893`, 회원 탈퇴 확인 `18:1214`
- 대시보드 `9:90` 의 "정비 알림 설정" 카드(`9:279` 데스크톱 · `9:680` 모바일, "알림 켜기")
- 헤더 "알림함" 버튼(이미 있는 자리)

---

### Task 1: 알림 문구와 일일 작업 (서버)

**Files:** Create `src/lib/notifications/message.ts`(+test), `src/server/notifications/daily.ts`(+PGlite test). Modify `src/server/jobs/daily.ts`, `src/app/api/internal/run-daily/route.ts`(테스트 갱신).

**동작:**
- `alertMessage(candidate, item, result, today)` → `{ title, body, url }` (설계 10.4 · Figma 16:90 문구):
  - DUE_SOON: "엔진오일 교체 시기가 다가와요" / "12/1 교체 예정이에요." / `/maintenance/ENGINE_OIL`. 추정 기준이면 "냉각수 교체 시기가 다가왔을 수 있어요" / "최근 교체 기록이 없어 일반 주기를 기준으로 추정했어요."
  - OVERDUE: "브레이크액 교체 시기가 지났어요" / "마지막 교체 후 24개월이 지났어요."(거리 기준이면 "약 N km 지났어요.")
  - SEASONAL: "겨울철 차량 점검 시즌이에요" / "배터리, 부동액, 겨울용 워셔액을 확인해 보세요." / `/dashboard`
- `runDailyNotifications(db, now, send)`: 전체 끄기가 아닌 사용자의 차마다 `loadVehicleContext` → `evaluate(today)` → 기존 알림(prior) · 설정(prefs, 없으면 기본 모두 켜짐)으로 `alertCandidates` → `insert … on conflict (dedupe_key) do nothing returning` → 새로 들어간 것만 사용자별로 묶어 `sendToUser` 한 번("정비 알림 3건: 엔진오일 외 2건"). 발송 실패는 로그만(알림함엔 이미 있음). 결과 `{ users, created, pushed }`.
- 같은 날 두 번 돌려도 알림이 늘지 않는다(테스트). 푸시는 테스트에서 가짜 `send` 로.

### Task 2: 알림함 (서버 + 화면)

**Files:** Create `src/server/notifications/queries.ts` · `mutations.ts`(+test), `src/lib/notifications/view.ts`(+test), `src/app/notifications/page.tsx` · `actions.ts`, `src/components/notifications/*`, `src/styles/notifications.css`. Modify `AppHeader`(안 읽은 수 배지), `layout.tsx`.

**동작:** `/notifications?filter=unread` (Figma 16:90 · 16:499 · 16:759). 날짜별 묶음(“11월 26일”), 종류 배지(교체 필요 · 곧 교체 · 계절 점검) · 시각 · "안 읽음", 제목 · 본문 · "정비 상세 보기" 링크. 링크를 누르면 읽음 처리 후 이동, "모두 읽음". 안내 문구 "기기 알림을 받지 않아도, 켜 둔 알림 종류는 알림함에 표시돼요." 사용자 범위는 `userId` 로만.

### Task 3: 알림 설정 · 구독 기기 · 테스트 알림

**Files:** Create `src/server/notifications/prefs.ts`(+test), `src/components/settings/NotificationSection.tsx`(클라이언트), `src/hooks/usePushSubscription.ts`. Modify `src/app/settings/page.tsx` · `actions.ts`, `SettingsNav`(알림 추가), `src/server/push/subscriptions.ts`(목록 · id 로 해제), 대시보드("알림 켜기" 카드), `src/app/login/page.tsx`(0주차 임시 구독 버튼 제거).

**동작:** 전체 정비 알림 · 교체 임박 · 교체 필요 · 계절 점검 스위치(`role="switch"`, "켜짐/꺼짐" 글자). 전체를 끄면 나머지는 흐리게(18:893). 구독 기기 목록("Chrome · Windows", "이 기기", "11/26 등록", "구독 해제"), "이 기기에서 알림 받기", "테스트 알림 보내기"(기존 `/api/push/test`). iOS Safari 이고 홈 화면 앱이 아니면 iPhone 안내 상자. 대시보드 카드는 이 기기가 구독 안 됐고 권한이 거부되지 않았을 때만, 누르면 권한 요청(설계: 첫 방문 즉시 요청 금지).

### Task 4: 회원 탈퇴

**Files:** Create `src/server/account/delete.ts`(+test), `src/components/settings/DeleteAccountDialog.tsx`. Modify 설정 계정 절.

**동작:** Figma 18:1214 확인 창(함께 삭제되는 정보 목록, 취소 · 회원 탈퇴). `users` 행 삭제 → CASCADE 로 차량 · 기록 · 실측 · 알림 · 구독 · 계정 연결 삭제(테스트로 확인) → 로그아웃 → `/login`.

### Task 5: 개인정보 처리 안내 (Figma 없음 — 사용자 결정: 단순 텍스트 페이지)

**Files:** Create `src/app/privacy/page.tsx`, `src/styles/privacy.css`. Modify 설정 계정 절("개인정보 처리 안내 · 내용 보기" → `/privacy`).

**동작:** 로그인 없이 열리는 텍스트 페이지(설계 12장): 모으는 정보(소셜 로그인 이름 · 이메일, 차량 정보, 정비 · 실측 기록, 알림 구독), 위치는 저장하지 않음, 저장 위치(Neon 리전), 보관 · 삭제(회원 탈퇴 시 전부 삭제). 토큰 스타일 최소한, 만든 뒤 화면을 보여 드린다.

### 마무리
- `npm run lint && npm run typecheck && npm test && npm run build`, 화면 1440 · 390 확인, 로컬에서 `curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/internal/run-daily` 로 알림 생성 · 실제 기기 푸시 수신 확인.
- 커밋은 Task 마다 하나: `feat: 알림 문구와 일일 알림 작업`, `feat: 알림함 (Figma 디자인)`, `feat: 알림 설정 · 구독 기기 · 테스트 알림`, `feat: 회원 탈퇴`, `feat: 개인정보 처리 안내`.
