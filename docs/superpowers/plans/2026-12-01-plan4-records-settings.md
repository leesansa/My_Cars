# 계획 4: 정비 기록 · 계기판 · 보정 · 계절 · 설정 (2주차) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 정비 항목 상세에서 정비 완료를 기록하고(실측도 함께), 기록 타임라인에서 고치거나 지우고, 계기판 값을 업데이트하고, 대시보드에서 일 평균 보정 · 계절 점검을 하고, 설정에서 차량 · 주행 습관을 바꿀 수 있게 한다.

**Architecture:** CLAUDE.md "새 기능 순서" 그대로: 검증 스키마(`lib/<기능>`) → 저장 · 조회(`server/<기능>`, PGlite 테스트) → 표시 문구(`lib/<기능>`) → 페이지 · Server Action(`app`) → 조각 · 훅. 계산은 계획 2 의 `lib/domain`(`checkNewReading`, `calibrationSuggestion`, `seasonOf`, `seasonalItemsFor`, `evaluateVehicle`)을 그대로 쓴다. 스키마 변경 없음(필요한 테이블 · 컬럼은 이미 있음).

**Tech Stack:** Next.js 16 · Drizzle(Neon / PGlite) · zod · Vitest · 전역 CSS · 네이티브 `<dialog>`

**Spec:** `docs/superpowers/specs/2026-11-27-car-care-design-vercel.md` (4.1 라 · 바 · 사 · 아 · 자, 5.1 · 5.4, 7.6, 9.3, 12장, 15장 2주차)

**범위 밖 (계획 5):** 알림 설정 · 구독 기기 · 테스트 알림 · 회원 탈퇴 · 개인정보 안내(설정 화면의 "알림" · "계정" 절), 대시보드 "알림 켜기" 카드, 알림함, 지도 · 최저가 연결 버튼(상세 화면의 "근처 정비소 보기" · "최저가 보기"), 데모 모드.

## Global Constraints
- 계획 3 과 같음: CLAUDE.md 규칙, Figma 토큰(`variables.css`), 숫자 천 단위, 날짜는 올해 `M/D` · 다른 해 `YYYY/MM`, 데스크톱 1440 · 모바일 390 비교와 `scrollWidth`, 디자인에 없는 상태는 토큰으로 만들고 알린다.
- Figma 프레임 (각 프레임 안에 데스크톱 1440 · 모바일 390):
  - 정비 항목 상세 `10:90`(`10:91` · `10:301`), 정비 완료 입력 창 `10:508`(`10:509` · `10:780`), 과거 날짜 안내 `10:861`(`10:862` · `10:1125`)
  - 기록 타임라인 `13:90`(`13:91` · `13:316`), 계기판 실측 필터 `13:554`, 기록 수정 창 `13:860`, 삭제 확인 창 `13:1224`
  - 대시보드 보정 카드 `9:212`, 계절 카드 `9:245` (모바일은 `9:524` 안)
  - 설정 기본 `18:90`(`18:91` · `18:333`) 중 "내 차" 절과 로그아웃만, 차량 · 주행 습관 수정 `18:587`(`18:588` · `18:735`)
- **"계기판 값 업데이트" 창은 Figma 에 없다** → 정비 완료 입력 창(`10:509`)과 같은 모양 · 토큰으로 날짜 + 주행거리 두 칸 창을 만들고 사용자에게 보여 준다(사용자 결정 2026-12-01).
- 입력 검증(설계 12장): 주행거리 0 ~ 2,000,000 정수, 일 평균 1 ~ 500 정수, 날짜는 실제 날짜이고 미래 불가, 비용 0 ~ 100,000,000 정수 또는 없음, 메모 500자.
- 소유권: 모든 저장 · 조회는 세션 user_id 의 차량으로 범위를 좁힌다. 남의 기록 id 는 없는 것과 같게(`NOT_FOUND`) 처리한다(존재 여부를 알리지 않음).
- 실측 규칙(설계 4.1 사 · 아): 정비 완료 기록은 입력 주행거리를 실측(`MAINTENANCE`)으로도 저장하고 기록과 연결한다. `checkNewReading` 이 `DECREASING` 이면 기록만 저장하고 알린다. 계기판 업데이트(`MANUAL`)는 `DECREASING` 이면 거부한다. 기록을 지우면 연결된 실측도 지운다.
- 창(dialog)은 네이티브 `<dialog>` + `showModal()`(포커스 가두기 · Esc 닫기는 브라우저 기본). 닫히면 연 버튼으로 포커스를 돌려준다.

## Review Focus
- 다른 사용자의 기록 id · 시즌 항목 id 로 수정 · 삭제 · 체크 → `NOT_FOUND`, 아무것도 바뀌지 않는다. (Task 1 · 2 테스트)
- 최근 실측보다 이른 날짜 또는 작은 주행거리의 정비 완료 → 기록만 저장되고 실측은 생기지 않으며 추정 주행거리가 그대로다. (Task 1 테스트)
- 실측이 연결된 기록을 고쳐 순서가 어긋나거나 기록을 지움 → 연결된 실측이 지워지고, 그 실측으로 "그대로 두기"를 했던 보정 거절도 같이 풀린다(`calibration_dismissals` CASCADE). (Task 1 테스트)
- 보정 "바꾸기"는 서버가 제안을 다시 계산한 값으로만 바꾼다(화면이 보낸 숫자를 믿지 않음), 제안이 없으면 거부. (Task 2 테스트)
- 차량 수정으로 연료가 바뀜 → 그 연료에 없는 항목의 기록은 지워지지 않고 대시보드에서만 빠진다. (Task 2 · 3 테스트)

---

### Task 1: 정비 기록 저장 · 수정 · 삭제 (서버)

**Files:**
- Create: `src/lib/validation/fields.ts`, `src/lib/records/schema.ts`, `src/lib/records/__tests__/schema.test.ts`, `src/server/records/mutations.ts`, `src/server/records/__tests__/mutations.test.ts`
- Modify: `src/lib/onboarding/schema.ts`(날짜 · 주행거리 칸을 `fields.ts` 에서 가져다 씀)

**Interfaces:**
- `fields.ts`: `realDate(today: IsoDate, label: string)`(실제 날짜 · 미래 불가 zod), `kmField(requiredMessage: string)`(0 ~ 2,000,000 정수), `toFieldErrors(error: ZodError): FieldErrors`, `type FieldErrors = Record<string, string>`
- `records/schema.ts`: `recordSchema(today)` → `{ date: IsoDate; km: number; cost: number | null; memo: string | null }`, `readingSchema(today)` → `{ date: IsoDate; km: number }`, `parseRecord(input, today)` · `parseReading(input, today)` → `{ ok: true; data } | { ok: false; fieldErrors }`
- `server/records/mutations.ts` (모두 `db` 첫 인자, 한 트랜잭션):
  - `addMaintenanceRecord(db, userId, itemCode, input: unknown, today): Promise<{ ok: true; readingSaved: boolean } | { ok: false; reason: 'INVALID'; fieldErrors } | { ok: false; reason: 'NOT_FOUND' }>` — 항목이 내 차 연료의 규칙에 없으면 `NOT_FOUND`. `checkNewReading(내 실측, 입력) === 'OK'` 면 실측(`MAINTENANCE`)을 만들고 `odometer_reading_id` 로 연결
  - `updateMaintenanceRecord(db, userId, recordId, input: unknown, today): Promise<{ ok: true; readingKept: boolean } | INVALID | NOT_FOUND>` — 연결된 실측이 있으면 그 실측을 뺀 나머지로 `checkNewReading`: OK 면 실측도 같은 날짜 · km 로 고치고, 아니면 연결을 풀고 그 실측을 지운다
  - `deleteMaintenanceRecord(db, userId, recordId): Promise<{ ok: true } | { ok: false; reason: 'NOT_FOUND' }>` — 연결된 실측도 지움

- [ ] **Step 1: 실패하는 테스트** — 스키마(경계값: 오늘 · 0km · 비용 0 · 메모 500자 통과 / 내일 · 2026-02-30 · 비용 음수 · 메모 501자 거부, 빈 비용 · 메모는 null)와 저장(PGlite + 시드 + 온보딩으로 차 1대: 실측 2026-11-01 · 42,000km):
```ts
it('정비 완료 → 기록 + 실측(MAINTENANCE) 연결, 추정 기준이 새 실측으로', …)   // 2026-11-27 · 43,100 → readingSaved true, 대시보드 추정 = 43,100 + 31×(today−11/27)
it('최근 실측보다 이른 날짜 · 작은 km → 기록만, readingSaved false, 실측 수 그대로', …) // 2026-10-20 · 41,450
it('내 차 연료에 없는 항목(가솔린 차의 REDUCER_OIL) · 없는 항목 → NOT_FOUND', …)
it('수정: 연결 실측도 같이 고침', …)
it('수정: 고친 값이 실측 순서와 어긋나면 연결 해제 + 그 실측 삭제, readingKept false', …)
it('수정: 연결 없는 기록(온보딩 월 단위)은 실측을 새로 만들지 않음', …)
it('삭제: 연결 실측도 삭제, 그 실측의 보정 거절(calibration_dismissals)도 같이 사라짐', …)
it('남의 기록 id 로 수정 · 삭제 → NOT_FOUND, 그대로', …)
it('기록 insert 가 실패하면 실측도 남지 않음 (트랜잭션)', …) // 계획 3 과 같은 CHECK 제약 방식
```
  Run: `npx vitest run src/lib/records src/server/records` → FAIL
- [ ] **Step 2: 구현** — 오류 문구는 한국어(예: "정비 날짜는 오늘 이후일 수 없어요", "메모는 500자까지 쓸 수 있어요"). 온보딩 스키마의 날짜 · 주행거리 칸을 `fields.ts` 로 옮기고 기존 온보딩 테스트가 그대로 통과하는지 확인.
- [ ] **Step 3: 통과 확인** — 같은 명령 PASS, `npm test` 전체 통과
- [ ] **Step 4: Commit** — `feat: 정비 기록 저장 · 수정 · 삭제 (실측 연결 규칙, 트랜잭션)`

---

### Task 2: 계기판 실측 · 보정 · 계절 체크 · 차량 수정 (서버)

**Files:**
- Create: `src/server/vehicles/mutations.ts`, `src/server/vehicles/__tests__/mutations.test.ts`, `src/server/seasonal/mutations.ts`, `src/server/seasonal/__tests__/mutations.test.ts`, `src/lib/vehicles/schema.ts`
- Modify: `src/server/vehicles/onboarding.ts`(차종 · 연료 · 연식 DB 확인을 `checkVehicleModel` 로 꺼내 같이 씀), `src/lib/onboarding/schema.ts`(차량 칸 · 주행 습관 칸을 `lib/vehicles/schema.ts` 에서 가져다 씀)

**Interfaces:**
- `lib/vehicles/schema.ts`: `vehicleEditSchema(today)` → `{ vehicleModelId; customModelName; modelYear; fuelType; nickname; dailyKm }` (온보딩과 같은 규칙, 주행거리 · 기록 없음), `parseVehicleEdit(input, today)`
- `server/vehicles/mutations.ts`:
  - `checkVehicleModel(db, v: { vehicleModelId; fuelType; modelYear }, today): Promise<FieldErrors>` (온보딩에서 꺼냄)
  - `addOdometerReading(db, userId, input: unknown, today): Promise<{ ok: true } | INVALID | NOT_FOUND>` — `MANUAL`, `DECREASING` 이면 `fieldErrors.km = '이전 기록과 맞지 않아요: 앞 실측보다 작거나 뒤 실측보다 클 수 없어요'`. 차가 없으면 `NOT_FOUND`
  - `applyCalibration(db, userId, today): Promise<{ ok: true; dailyKm: number } | { ok: false; reason: 'NO_SUGGESTION' }>` — 서버에서 `calibrationSuggestion` 을 다시 계산한 `actualDailyKm` 으로 `daily_km` 갱신(1 ~ 500 밖이면 `NO_SUGGESTION`)
  - `dismissCalibration(db, userId): Promise<{ ok: true } | { ok: false; reason: 'NO_SUGGESTION' }>` — 최신 실측 id 로 `calibration_dismissals` upsert
  - `updateVehicle(db, userId, input: unknown, today): Promise<{ ok: true } | INVALID | NOT_FOUND>`
- `server/seasonal/mutations.ts`: `setSeasonalCheck(db, userId, seasonalItemId, checked: boolean, today): Promise<{ ok: true } | { ok: false; reason: 'NOT_FOUND' }>` — 시즌 키는 `seasonOf(today)`. 지금 계절 · 내 차 연료에 해당하는 항목만(`seasonalItemsFor`), 아니면 `NOT_FOUND`. 체크는 insert on conflict do nothing, 해제는 delete

- [ ] **Step 1: 실패하는 테스트** (PGlite)
```ts
it('계기판 업데이트: 맞는 값은 MANUAL 실측 추가, 감소면 INVALID(km) 이고 그대로', …)
it('보정 바꾸기: 실측 11/1 42,000 · 11/15 42,532, 설정 31 → daily_km 38', …) // 계획 2 의 7.6 예시
it('보정 바꾸기: 제안이 없으면 NO_SUGGESTION, daily_km 그대로', …)
it('그대로 두기 → 대시보드 제안 없음, 새 실측이 생기면 다시 제안', …) // Task 3 의 getDashboard 로 확인
it('계절 체크: 겨울(2026-11-26) 가솔린 차의 "부동액 농도" 체크 · 해제, 두 번 체크해도 1행', …)
it('계절 체크: 전기차의 부동액 · 다른 계절 항목 · 남의 차 → NOT_FOUND', …)
it('차량 수정: 별명 · 일 평균 변경, 고른 차종에 없는 연료 → INVALID(fuelType)', …)
it('차량 수정: 가솔린 → 전기로 바꿔도 엔진오일 기록은 남는다', …)
```
  Run: `npx vitest run src/server/vehicles src/server/seasonal src/lib/vehicles` → FAIL (온보딩 기존 테스트는 계속 PASS)
- [ ] **Step 2: 구현** → 같은 명령 PASS, `npm test` 전체 통과
- [ ] **Step 3: Commit** — `feat: 계기판 실측 · 보정 · 계절 체크 · 차량 수정 (서버)`

---

### Task 3: 조회 — 대시보드 확장 · 항목 상세 · 기록 타임라인

**Files:**
- Create: `src/lib/maintenance/view.ts`, `src/lib/maintenance/__tests__/view.test.ts`, `src/lib/records/timeline.ts`, `src/lib/records/__tests__/timeline.test.ts`, `src/server/maintenance/queries.ts`, `src/server/maintenance/__tests__/queries.test.ts`, `src/server/records/queries.ts`, `src/server/records/__tests__/queries.test.ts`
- Modify: `src/server/dashboard/queries.ts`(+테스트), `src/lib/dashboard/view.ts`, `src/types/index.ts`

**Interfaces (`src/types/index.ts` 에 추가):**
```ts
// ItemView 에 href: string ('/maintenance/ENGINE_OIL') 추가
interface DashboardData { …; calibration: { currentDailyKm: number; suggestedDailyKm: number } | null
  seasonal: { title: string /* '겨울철 점검' */; months: string /* '11~2월' */; items: { id: string; label: string; checked: boolean }[] } }
interface ItemDetail {
  itemCode: string; name: string; vehicleLabel: string /* '내 아반떼 · CN7 · 2021 · 가솔린' */; description: string
  status: ItemStatus; statusLabel: string; guessed: boolean
  nextDueLabel: string /* '12월 1일' | '—' */; nextDueBasis: string /* '기간 기준 · 11/26 현재' */
  remainingDays: string /* '5일' | '—' */; remainingKm: string /* '약 525 km' | '—' */
  basis: { label: string; value: string }[] // 마지막 교체 · 적용 교체 주기 · 다음 교체 거리 · 추정 주행거리
  byPeriod: string | null; byDistance: string | null // '12/1', '12/13'
  records: { id: string; date: string; km: string; cost: string; memo: string; editable: boolean }[]
  latestReading: { date: IsoDate; km: number }; readings: { date: IsoDate; km: number }[] // 창에서 checkNewReading 미리보기용
}
interface TimelineEntry { id: string; kind: 'maintenance' | 'odometer'; day: string /* '11/27' | '12월' */; title: string
  badge: string | null /* '계기판 실측 연동' | '직접 입력' | '과거 정비 기록' | '차량 등록 시 입력한 월 단위 기록' */
  km: string; cost: string | null; record: { date: IsoDate; km: number; cost: number | null; memo: string | null } | null }
interface Timeline { vehicleLabel: string; latestReading: { km: string; note: string /* '11/27 · 정비 기록에서 반영' */ }
  count: number; groups: { month: string /* '2026년 11월' */; entries: TimelineEntry[] }[] }
```
- `getDashboard` 는 위 필드를 채운다(보정은 `calibrationSuggestion(실측, daily_km, 거절한 실측 id)`, 계절은 `seasonOf(today)` + `seasonalItemsFor` + 이번 시즌 체크).
- `getItemDetail(db, userId, itemCode, today): Promise<ItemDetail | null>` — 차가 없거나 연료에 없는 항목이면 null
- `getTimeline(db, userId, filter: 'all' | 'maintenance' | 'odometer', today): Promise<Timeline | null>` — 날짜 내림차순, 같은 날은 정비 먼저. 정비에 연결된 실측은 따로 나오지 않는다(정비 항목에 "계기판 실측 연동" 배지). `odometer` 필터는 실측(연결된 것 포함)만, `maintenance` 는 정비만. 온보딩 기록은 `day` 를 `'12월'`, 배지 "차량 등록 시 입력한 월 단위 기록"
- 계절 이름 · 기간: SPRING '봄철 점검' '3~5월', SUMMER '여름철 점검' '6~8월', FALL '가을철 점검' '9~10월', WINTER '겨울철 점검' '11~2월' (`lib/dashboard/view.ts` 상수)

- [ ] **Step 1: 실패하는 테스트** — 설계 7.5 데이터(온보딩: 엔진오일 2025-12 · 33,300)로
```ts
// view: ENGINE_OIL 상세 = nextDueLabel '12월 1일', nextDueBasis '기간 기준 · 11/26 현재', remainingDays '5일', remainingKm '약 525 km',
//       basis [마지막 교체 '2025/12/01 · 33,300 km', 적용 교체 주기 '10,000 km 또는 12개월', 다음 교체 거리 '43,300 km', 추정 주행거리 '42,775 km'],
//       byPeriod '12/1', byDistance '12/13'  (Figma 10:90 과 같은 값)
// view: 기록 없는 TIRE_ROTATION → 마지막 교체 '기록 없음 · 연식 기준 추정', 기간 주기 없음 → byPeriod null
// view: BATTERY_12V(정보 없음) → nextDueLabel '—', 마지막 교체 '마지막 교체 시기를 알려주세요'
// timeline: 정비(실측 연동) · 직접 입력 실측 · 과거 정비 · 온보딩 기록이 Figma 13:90 순서 · 배지로 묶임, 필터별 개수
// dashboard: 보정 제안(31 → 38), 그대로 두기 후 null, 겨울 항목 4개(가솔린) / 3개(전기), 체크 반영, items[].href
// 상세: 남의 차 · 연료에 없는 항목 → null
```
  Run: `npx vitest run src/lib/maintenance src/lib/records src/server/maintenance src/server/records src/server/dashboard src/lib/dashboard` → FAIL
- [ ] **Step 2: 구현** → PASS, `npm test` 전체 통과
- [ ] **Step 3: Commit** — `feat: 대시보드 확장 · 항목 상세 · 기록 타임라인 조회`

---

### Task 4: 공통 창(dialog)과 입력 창 3종

**Files:**
- Create: `src/components/common/Dialog.tsx`('use client'), `src/components/records/RecordDialog.tsx`, `src/components/records/DeleteRecordDialog.tsx`, `src/components/vehicles/OdometerDialog.tsx`, `src/hooks/useDialogForm.ts`, `src/styles/dialog.css`
- Modify: `src/app/layout.tsx`(dialog.css)

**Interfaces:**
- `<Dialog open onClose title description footer>` — `<dialog>` 를 `showModal()` 로, 닫히면 `onClose`, 바깥 클릭 · Esc 로 닫힘. 모양은 Figma `10:509` 의 창(값은 `dump.mjs 10:509`).
- `useDialogForm<T>(submit: (values: T) => Promise<{ fieldErrors?: FieldErrors; message?: string }>)` → `{ errors, pending, run(values), reset() }` — 제출 중 버튼 비활성, 성공하면 닫기, 오류는 칸 아래
- `<RecordDialog mode="add" | "edit" itemName readings latest initial? submit />` — 날짜(기본 오늘) · 계기판 주행거리(필수) · 비용(선택, 원) · 메모(선택). 날짜 · km 를 바꿀 때마다 `checkNewReading(readings, …)` 로 미리 보고 Figma `10:861` 안내("최근 실측일(M/D)보다 이전 날짜예요 …" / 기록만 저장)와 `10:508` 안내("입력한 주행거리는 새 계기판 실측값으로도 저장돼요") 중 하나를 보여 준다. 수정 모드는 `13:860` 문구.
- `<DeleteRecordDialog title linkedReading submit />` — `13:1224` 문구("이 정비 기록을 삭제할까요?", 함께 삭제되는 계기판 실측)
- `<OdometerDialog readings submit />` — **Figma 에 없음**: 정비 완료 창 모양으로 제목 "계기판 값 업데이트", 날짜(기본 오늘) · 계기판 주행거리, 안내 "입력한 값으로 현재 주행거리 추정을 다시 계산해요"

- [ ] **Step 1: 구현** — 순수 로직(미리보기 문구 고르기)은 `lib/records/schema.ts` 옆 `notice.ts` 의 `recordNotice(readings, date, km)` 로 두고 테스트 1개(이른 날짜 → 기록만 안내, 맞는 값 → 실측 저장 안내).
- [ ] **Step 2: 확인** — 다음 Task 화면에서 같이 확인(창만 따로 띄울 페이지는 만들지 않음)
- [ ] **Step 3: Commit** — `feat: 공통 창과 정비 기록 · 삭제 · 계기판 입력 창`

---

### Task 5: 정비 항목 상세 화면

**Files:**
- Create: `src/app/maintenance/[itemCode]/page.tsx`, `src/app/maintenance/[itemCode]/actions.ts`, `src/components/maintenance/*`(DueCard · BasisCard · RecordTable), `src/styles/maintenance.css`
- Modify: `src/app/layout.tsx`

**동작:** `requirePageUser()` → `getItemDetail` 이 null 이면 `notFound()`. 상단 항목 이름 · 차량, "정비 완료" 버튼(→ RecordDialog add), 다음 교체 예정 카드, 교체 시기 계산 근거, 항목 설명(제목은 "왜 교체하나요?" — Figma 의 "엔진오일과 오일필터를 왜 교체하나요?" 처럼 항목마다 다른 제목은 시드에 없어서 공통 제목, 본문은 시드 `description`), 정비 기록 표(데스크톱) · 카드(모바일), "전체 기록 보기" → `/records`. 정비소 · 최저가 버튼은 넣지 않음(계획 5 · 6). 액션: `addRecordAction(itemCode, values)` → `addMaintenanceRecord`, 성공 후 `revalidatePath` (상세 · 대시보드 · 기록). 저장 결과가 `readingSaved: false` 면 창을 닫고 상단에 "정비 기록만 저장했어요" 알림(`role="status"`).

- [ ] **Step 1: 화면 · 액션 구현** (Figma `10:91` · `10:301`, 창 `10:509` · `10:780` · `10:862` · `10:1125`)
- [ ] **Step 2: 실제 확인** — 로컬: 대시보드 항목 → 상세, 정비 완료(맞는 값 · 과거 날짜 두 경우) 후 대시보드 추정 · 상태가 바뀌는지, 1440 · 390 비교, `scrollWidth`
- [ ] **Step 3: Commit** — `feat: 정비 항목 상세와 정비 완료 기록 (Figma 디자인)`

---

### Task 6: 기록 타임라인 화면

**Files:**
- Create: `src/app/records/page.tsx`(`?type=all|maintenance|odometer`), `src/app/records/actions.ts`, `src/components/records/Timeline.tsx` · `RecordActions.tsx`('use client', 수정 · 삭제 버튼과 창), `src/styles/records.css`

**동작:** 상단 차량 · 최근 계기판 실측 카드 + "계기판 값 업데이트"(OdometerDialog), 필터 탭(링크, `aria-current`), 월별 묶음, 정비 항목에 수정 · 삭제(창). 실측 항목은 수정 · 삭제 없음. 액션: `updateRecordAction`, `deleteRecordAction`, `addReadingAction`, 성공 후 `revalidatePath`. 수정 결과 `readingKept: false` 면 "연결된 실측은 순서가 맞지 않아 지웠어요" 알림. 빈 목록은 "아직 기록이 없어요"(Figma 없음 → 토큰).

- [ ] **Step 1: 화면 · 액션 구현** (Figma `13:91` · `13:316`, 필터 `13:555`, 수정 `13:861` · `13:1145`, 삭제 `13:1225` · `13:1462`)
- [ ] **Step 2: 실제 확인** — 수정(순서 맞음 · 어긋남), 삭제(연결 실측 함께), 필터 3종, 계기판 업데이트(정상 · 감소 거부), 1440 · 390
- [ ] **Step 3: Commit** — `feat: 정비 · 실측 기록 타임라인 (수정 · 삭제 · 계기판 업데이트)`

---

### Task 7: 대시보드 완성 — 보정 · 계절 카드, 항목 링크, 계기판 버튼

**Files:**
- Create: `src/app/dashboard/actions.ts`, `src/components/dashboard/CalibrationCard.tsx`, `SeasonalCard.tsx`('use client', 체크 즉시 저장), `OdometerButton.tsx`
- Modify: `src/app/dashboard/page.tsx`, `src/components/dashboard/AttentionList.tsx` · `ItemList.tsx`(행 · 카드를 `item.href` 링크로 + 오른쪽 꺾쇠), `VehicleSummary.tsx`("계기판 값 업데이트" 버튼), `src/styles/dashboard.css`

**동작:** 보정 카드는 `data.calibration` 이 있을 때만(Figma `9:212`: 현재 설정 → 실측 기준 제안, 바꾸기 · 그대로 두기). 계절 카드는 항상(Figma `9:245`: 체크박스 목록, "n/m 완료"). 체크는 낙관적으로 바꾸고 실패하면 되돌린다. 두 카드는 데스크톱 2열 · 모바일 1열.

- [ ] **Step 1: 구현**
- [ ] **Step 2: 실제 확인** — 보정(실측 두 개를 넣어 제안이 뜨는지 → 바꾸기 → 일 평균 바뀜 / 그대로 두기 → 사라짐), 계절 체크 · 새로고침 후 유지, 항목 링크 → 상세, 1440 · 390
- [ ] **Step 3: Commit** — `feat: 대시보드 보정 · 계절 카드와 항목 상세 링크`

---

### Task 8: 설정 · 차량 수정 화면

**Files:**
- Create: `src/app/settings/page.tsx`, `src/app/settings/vehicle/page.tsx`, `src/app/settings/vehicle/actions.ts`, `src/components/settings/*`, `src/hooks/useVehicleEditForm.ts`, `src/styles/settings.css`
- Modify: `src/lib/navigation.ts`(설정 추가 → 하단 탭이 나타남), `src/components/onboarding/StepVehicle.tsx`(계기판 주행거리 · 기준일 칸을 끌 수 있게 `withOdometer` 프롭), `src/lib/onboarding/form.ts`(차량 행 → 폼 상태 `stateFromVehicle`)

**동작:** `/settings` 는 Figma `18:90` 의 "내 차" 절(차량 정보 · 일 평균, "차량 · 주행 습관 수정" 링크)과 "계정" 절의 로그인 계정 · 로그아웃만. 알림 · 탈퇴는 계획 5. `/settings/vehicle` 은 `18:587`: 온보딩 1단계(주행거리 칸 없이) + 2단계 부품을 다시 쓰고 "취소"(→ /settings) · "변경사항 저장"(→ `updateVehicle`, 성공하면 /settings). `stateFromVehicle` 은 순수 함수라 테스트 1개(저장된 차 → 폼 상태 → 다시 입력으로 바꾸면 같은 값).

- [ ] **Step 1: 구현**
- [ ] **Step 2: 실제 확인** — 별명 · 일 평균 변경 후 대시보드 반영, 잘못된 값 오류, 하단 탭(대시보드 · 설정) 모바일 표시, 1440 · 390
- [ ] **Step 3: 전체 검사** — `npm run lint && npm run typecheck && npm test && npm run build`
- [ ] **Step 4: Commit** — `feat: 설정과 차량 · 주행 습관 수정 (Figma 디자인)`
