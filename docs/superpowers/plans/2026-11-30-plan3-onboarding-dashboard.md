# 계획 3: 시드 · 온보딩 · 대시보드 1차 (Figma 디자인 적용) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 차종 · 규칙 · 계절 시드를 DB 에 넣고, 로그인한 사용자가 온보딩 3단계로 차를 등록하면 정비 현황 대시보드(1차)를 Figma 디자인대로 보게 한다.

**Architecture:** 시드는 TS 상수 → 멱등 upsert 스크립트(`npm run db:seed`, 빌드 때 마이그레이션 뒤 실행). 저장 · 조회는 `src/server/` 의 함수(`db` 첫 인자, PGlite 로 테스트), 화면 문구 · 숫자 형식은 `src/lib/` 의 순수 함수(단위 테스트), 화면은 서버 컴포넌트 + 상태가 필요한 곳만 클라이언트 컴포넌트. 디자인 값은 Figma MCP 한도 때문에 `.fig` 파일을 직접 풀어 읽는다(`scripts/figma/`).

**Tech Stack:** Next.js 16 App Router · Drizzle(Neon / PGlite) · Auth.js · zod(새로 추가) · tsx(새로 추가, 시드 실행) · Vitest · 전역 CSS

**Spec:** `docs/superpowers/specs/2026-11-27-car-care-design-vercel.md` (4.1 가 · 나 · 다 · 라 · 마 · 바, 5.1 ~ 5.4, 6.2 ~ 6.4, 9.0 시드, 12장 입력 검증, 13.3, 15장 1주차)

**범위 밖 (계획 4):** 대시보드의 보정 제안 카드 · 계절 점검 카드 · 알림 권한 카드 · 계기판 값 업데이트, 정비 항목 상세 · 기록, 설정, 데모 모드, 지도 · 최저가 · 소식, 랜딩 · 로그인 디자인.

## Global Constraints
- 코드 스타일 · 커밋 메시지 · 폴더 규칙은 CLAUDE.md (작은따옴표 · 세미콜론 없음 · 한국어 커밋 `feat: …`).
- 디자인 원본: Figma 파일 `0XLsG8DzPBOzfR7SM8zFuV`, 로컬 사본 `design/mycar.fig`(커밋하지 않음). 프레임: 온보딩 `7:89`(`7:90` 1단계, `7:382` 2단계 계산기, `7:662` 2단계 직접 입력, `7:926` 3단계), 대시보드 기본 `9:90`. 각 프레임 안에 데스크톱 1440 과 모바일 390 이 나란히 있다.
- 색 · 모서리는 Figma 변수 그대로 토큰으로: ink `#10213b` · sub `#495e78` · line `#dce5f1` · paper `#ffffff` · fog `#f4f7fc` · primary `#225bd4` · navy `#0c2040` · sky `#9bc0ff` · light `#d4e3fc` · pastel `#e8f0ff` · red `#a72d35` · redBg `#fcebec` · amber `#8f4909` · amberBg `#fff1db` · radius/card `16px`.
- 상태 색(Figma 배지 · 막대에서 읽은 값): 교체 필요 글자 `#a72d35` 배경 `#fcebec` 막대 `#c65259` / 곧 교체 `#8f4909` · `#fff1db` · `#be7227` / 양호 `#226747` · `#e6f4eb` · `#31845f` / 정보 없음 `#47566d` · `#e9eef5` / "기록 없음 · 추정 기준" `#435471` · `#edf1f7` / 막대 바탕 `#e6edf5`, 높이 5px. 색만으로 구분하지 않고 배지 글자를 함께.
- 글꼴: Noto Sans KR (Regular 400 · Medium 500 · Bold 700), `next/font/google` 로 불러 `--f-kr` 에 연결.
- 숫자는 천 단위 구분(42,775), 날짜는 올해면 `M/D`, 내년 이후면 `YYYY/MM` (설계 5.4).
- 입력 검증(설계 12장, zod): 주행거리 0 ~ 2,000,000 정수, 일 평균 1 ~ 500 정수, 날짜는 미래 불가(KST 오늘 기준).
- 사용자당 차량 1대(설계 4.1 나). 모든 조회 · 저장은 세션 user_id 로 범위를 좁힌다.
- 화면을 바꾸면 1440×900 · 390×844 로 열어 Figma 참고 이미지(`design/screens/`)와 나란히 비교하고, 모바일은 `document.documentElement.scrollWidth <= 390` 을 확인한다. 개발 서버는 끝나면 그 프로세스만 끈다.
- 디자인에 없는 상태(오류 · 빈 목록 · 로딩)는 같은 토큰으로 만들고 사용자에게 알린다.
- 마이그레이션은 추가형만. 이 계획은 스키마를 바꾸지 않는다(시드만 넣는다).

## Review Focus
- 온보딩을 두 번 제출(더블 클릭 · 뒤로 가기 후 다시 제출) → 차량이 두 대 생기지 않고 두 번째는 대시보드로 보낸다. (Task 4 테스트)
- 미래 날짜 · 연료에 없는 항목(전기차 엔진오일) · 계기판보다 큰 정비 km · 고른 차종에 없는 연료 → 서버가 거부하고 아무것도 저장하지 않는다. (Task 4 테스트)
- 온보딩 저장 중 하나가 실패(예: 없는 항목 코드) → 차량 · 실측 · 기록 모두 저장되지 않는다(트랜잭션). (Task 4 테스트)
- 다른 사용자의 차량이 대시보드 조회에 섞이지 않는다. (Task 6 테스트)
- 빌드 재시도로 시드가 두 번 돈다 → 중복 행 없이 같은 결과, 상수를 고치면 값이 갱신된다. (Task 2 테스트)

---

### Task 1: Figma 추출 도구와 디자인 토큰

**Files:**
- Create: `scripts/figma/fig.mjs`, `scripts/figma/dump.mjs`, `scripts/figma/svg.mjs`, `public/icons/ui/*.svg`, `src/styles/common.css`, `src/styles/responsive.css`
- Modify: `.gitignore`(`/design/` 추가), `src/styles/variables.css`, `src/app/layout.tsx`(글꼴 · CSS 순서), `src/styles/login.css`(바뀐 토큰 이름이 있으면)

**Interfaces:**
- Produces: `loadFig(path = 'design/mycar.fig'): { nodes: Map<string, FigNode>, children: Map<string, string[]>, blobs: Uint8Array[], variables: Record<string, string> }` (노드 id 는 Figma 와 같은 `세션:로컬`, 예 `7:90`)
- CLI: `node scripts/figma/dump.mjs <nodeId> [--depth N]` → 한 줄에 한 노드: `[id] TYPE "이름" W×H layout=row|col gap pad fill stroke r font "글자"`
- CLI: `node scripts/figma/svg.mjs <nodeId> <out.svg>` → 노드 아래 벡터를 하나의 SVG 로
- 토큰(CSS 변수): `--c-ink --c-sub --c-line --c-paper --c-fog --c-primary --c-navy --c-sky --c-light --c-pastel --c-red --c-red-bg --c-amber --c-amber-bg --c-ok --c-ok-bg --c-ok-bar --c-soon-bar --c-over-bar --c-unknown --c-unknown-bg --c-guess --c-guess-bg --c-track --radius-card`, 기존 이름(`--c-bg --c-surface --c-text --c-over --c-soon`)은 새 값의 별칭으로 남긴다

- [ ] **Step 1: 디자인 사본 · 참고 이미지 준비** — `design/mycar.fig`(사용자 Downloads 의 `mycar.fig` 복사), `design/screens/onboarding.png` · `dashboard.png`(MCP 스크린샷), `.gitignore` 에 `/design/`. `git status` 에 `design/` 이 안 보이면 통과.

- [ ] **Step 2: `fig.mjs` 구현** — zip 에서 `canvas.fig` 꺼내기(`node:zlib` 로 로컬 파일 헤더 파싱, 새 의존성 없이) → `fig-kiwi` 헤더 뒤 청크 2개(1: deflate-raw 스키마, 2: zstd 데이터, `zstdDecompressSync`) → kiwi 이진 스키마 · 메시지 해독. 노드 트리는 `parentIndex.guid` 로, 변수는 `type === 'VARIABLE'` 노드의 `variableDataValues` 에서. 바이트 배열(blobs)은 `Uint8Array` 로 보존.

- [ ] **Step 3: 확인** — Run: `node scripts/figma/dump.mjs 7:90 --depth 3`
  Expected: `"내 차를 등록해 주세요"` 와 `"1/3 · 차량 등록"` 이 보이고, 변수 출력에 `color/primary #225bd4`.

- [ ] **Step 4: `svg.mjs` 구현** — `fillGeometry` / `strokeGeometry` 의 `commandsBlob` 을 path 로: 명령 바이트 `0`=Z, `1`=M(x,y), `2`=L(x,y), `3`=Q(x1,y1,x,y), `4`=C(x1,y1,x2,y2,x,y), 좌표는 float32 LE. 각 노드의 `transform`(m02, m12 = 이동)을 부모까지 누적해 `<g transform>` 으로, 색은 그 노드의 fill/stroke. 
  Run: `node scripts/figma/svg.mjs 3:28 public/icons/ui/car.svg` 후 브라우저로 열어 Figma 의 "아이콘 / 차량" 모양인지 눈으로 확인. 온보딩 · 대시보드에 쓰는 아이콘(브랜드, 차량, 화살표, 알림, 경고 삼각형, 시계, 달력, 꺾쇠 등)을 `public/icons/ui/` 에 뽑는다. 벡터 해독이 맞지 않는 아이콘은 같은 크기의 단순 SVG 로 직접 그리고 장부에 Ruling 으로 남긴다.

- [ ] **Step 5: 토큰 · 글꼴 · CSS 순서** — `variables.css` 를 위 Global Constraints 값으로. `layout.tsx` 에 `Noto_Sans_KR({ weight: ['400','500','700'], variable: '--font-noto-kr', display: 'swap', preload: false })`, CSS import 순서 variables → reset → globals → common → login → (onboarding · dashboard 는 각 Task) → responsive.
  Run: `npm run lint && npm run typecheck && npm run build` → 모두 통과. `/login` 을 열어 글자가 Noto Sans KR 로 바뀌고 깨진 곳이 없는지 확인.

- [ ] **Step 6: Commit** — `git add .gitignore scripts/figma public/icons/ui src/styles src/app/layout.tsx && git commit -m "feat: Figma(.fig) 추출 도구와 디자인 토큰"`

---

### Task 2: 차종 시드와 멱등 시드 실행

**Files:**
- Create: `src/server/db/seeds/vehicle-models.ts`, `src/server/db/seed.ts`, `src/server/db/__tests__/seed.test.ts`, `scripts/db-seed.ts`
- Modify: `package.json`(`tsx` devDependency, `db:seed`, `vercel-build`)

**Interfaces:**
- Consumes: 계획 2 의 `MAINTENANCE_ITEMS`, `MAINTENANCE_RULES`, `SEASONAL_ITEMS` (`src/server/db/seeds/maintenance.ts`)
- Produces:
  - `VEHICLE_MODELS: { id: string; maker: string; name: string; generation: string | null; yearFrom: number; yearTo: number | null; fuelTypes: FuelType[] }[]`
  - `seedReferenceData(db: Db): Promise<{ items: number; models: number; rules: number; seasonal: number }>` — 4개 테이블에 `ON CONFLICT DO UPDATE`
  - 스크립트: `"db:seed": "tsx scripts/db-seed.ts"`, `"vercel-build": "drizzle-kit migrate && tsx scripts/db-seed.ts && next build"`

차종 데이터(설계 6.4): 현대 · 기아 · 제네시스 · 쉐보레 · 르노코리아 · KGM 의 현행 · 직전 세대 인기 모델 + 수입 주요 모델 일부, **60 ~ 100개**. id 는 고정 슬러그(`hyundai-avante-cn7`), 세대 코드는 `generation`(예 `CN7`), 단종 모델은 `yearTo`. 값은 제조사 공식 라인업 기준 수작업 정리(작성자 지식 기반 → 사용자 검토 대상, 규칙은 연료로 정해지므로 계산에는 영향 없음).

- [ ] **Step 1: 실패하는 테스트** (`seed.test.ts`, PGlite `createTestDb`)
```ts
it('VEHICLE_MODELS: 60~100개, id 중복 없음, 연식 범위와 연료가 올바름', () => {
  expect(VEHICLE_MODELS.length).toBeGreaterThanOrEqual(60)
  expect(VEHICLE_MODELS.length).toBeLessThanOrEqual(100)
  expect(new Set(VEHICLE_MODELS.map((m) => m.id)).size).toBe(VEHICLE_MODELS.length)
  expect(VEHICLE_MODELS.every((m) => m.fuelTypes.length > 0 && (m.yearTo === null || m.yearFrom <= m.yearTo))).toBe(true)
  for (const maker of ['현대', '기아', '제네시스', '쉐보레', '르노코리아', 'KGM']) expect(VEHICLE_MODELS.some((m) => m.maker === maker)).toBe(true)
})
it('시드 후 행 수가 상수와 같다', async () => {
  const { db } = await createTestDb()
  expect(await seedReferenceData(db)).toEqual({ items: 15, models: VEHICLE_MODELS.length, rules: MAINTENANCE_RULES.length, seasonal: 14 })
  expect(await db.$count(maintenanceRules)).toBe(MAINTENANCE_RULES.length)
})
it('두 번 돌려도 중복이 없다', async () => {
  const { db } = await createTestDb()
  await seedReferenceData(db); await seedReferenceData(db)
  expect(await db.$count(vehicleModels)).toBe(VEHICLE_MODELS.length)
  expect(await db.$count(maintenanceRules)).toBe(MAINTENANCE_RULES.length)
})
it('이미 있는 행은 값이 갱신된다', async () => {
  const { db } = await createTestDb()
  await seedReferenceData(db)
  await db.update(maintenanceRules).set({ intervalKm: 1 }).where(and(eq(maintenanceRules.itemCode, 'ENGINE_OIL'), eq(maintenanceRules.fuelType, 'GASOLINE')))
  await db.update(maintenanceItems).set({ name: '옛 이름' }).where(eq(maintenanceItems.code, 'WIPER'))
  await seedReferenceData(db)
  // ENGINE_OIL/GASOLINE 은 다시 10000, WIPER 이름은 시드 값
})
```
  Run: `npx vitest run src/server/db/__tests__/seed.test.ts` → FAIL (모듈 없음)

- [ ] **Step 2: 구현** — `VEHICLE_MODELS` 정리, `seedReferenceData` 는 항목 → 차종 → 규칙 → 계절 순서(외래 키). 규칙의 충돌 대상은 고유키 `(item_code, fuel_type, vehicle_model_id)`(NULLS NOT DISTINCT). 하나의 트랜잭션으로. `scripts/db-seed.ts` 는 `@next/env` 의 `loadEnvConfig(process.cwd())` 로 로컬 `.env*` 를 읽고 `getDb()` 로 실행, 결과 수를 출력, Pool 을 닫는다.

- [ ] **Step 3: 통과 확인** — Run: 같은 명령 → PASS. 전체 `npm test` 도 통과.

- [ ] **Step 4: 로컬 dev 브랜치에 실제 시드** — Run: `npm run db:seed` (`.env.development.local` 의 Neon `dev` 브랜치)
  Expected: `items 15 · models N · rules R · seasonal 14` 출력. 한 번 더 돌려도 같은 출력.

- [ ] **Step 5: Commit** — `git add src/server/db scripts/db-seed.ts package.json package-lock.json && git commit -m "feat: 차종 시드와 멱등 시드 실행 (빌드에서 마이그레이션 뒤 실행)"`

---

### Task 3: 화면 공통 부품과 표시 형식

**Files:**
- Create: `src/lib/format.ts`, `src/lib/__tests__/format.test.ts`, `src/components/common/AppHeader.tsx`, `src/components/common/BottomTabs.tsx`, `src/components/common/SiteFooter.tsx`, `src/components/common/StatusBadge.tsx`
- Modify: `src/styles/common.css`, `src/styles/responsive.css`

**Interfaces:**
- Produces:
  - `formatKm(km: number): string` → `'42,775'`
  - `formatDueDate(date: IsoDate, today: IsoDate): string` → 같은 해 `'12/1'`, 다른 해 `'2027/03'`
  - `formatMonthDay(date: IsoDate): string` → `'11/1'`
  - `FUEL_LABELS: Record<FuelType, string>` → 가솔린 · 디젤 · LPG · 하이브리드 · 전기
  - `STATUS_LABELS: Record<ItemStatus, string>` → 양호 · 곧 교체 · 교체 필요 · 정보 없음
  - `<AppHeader active="dashboard" />`, `<BottomTabs active="dashboard" />`, `<SiteFooter />`, `<StatusBadge status={ItemStatus} />`
- 내비게이션 항목은 `NAV_ITEMS: { key: string; href: string; label: string }[]` 하나로 두 부품이 같이 쓴다. **아직 페이지가 없는 항목(지도 · 최저가 · 소식 · 설정 · 알림함)은 넣지 않는다** — 404 로 보내지 않기 위해. 페이지가 생기는 계획에서 한 줄씩 추가.

- [ ] **Step 1: 실패하는 테스트** (`format.test.ts`)
```ts
expect(formatKm(42775)).toBe('42,775'); expect(formatKm(0)).toBe('0')
expect(formatDueDate('2026-12-01', '2026-11-26')).toBe('12/1')
expect(formatDueDate('2027-03-15', '2026-11-26')).toBe('2027/03')
expect(formatDueDate('2025-11-12', '2026-11-26')).toBe('2025/11') // 지난해
expect(formatMonthDay('2026-11-01')).toBe('11/1')
expect(FUEL_LABELS.EV).toBe('전기'); expect(STATUS_LABELS.DUE_SOON).toBe('곧 교체')
```
  Run: `npx vitest run src/lib/__tests__/format.test.ts` → FAIL

- [ ] **Step 2: 형식 함수 구현** → 같은 명령 PASS

- [ ] **Step 3: 부품 마크업 · CSS** — 헤더는 대시보드 프레임 `9:90` 의 헤더(브랜드 아이콘 + "마이카노트", 가운데 내비, 데스크톱), 모바일 하단 탭(`BottomTabs`, 390 에서만), 푸터("© 2026 MyCar Note"). 값은 `node scripts/figma/dump.mjs 9:90 --depth 4` 로 읽어 토큰으로. 클래스 `app-header__*`, `bottom-tabs__*`, `site-footer__*`, `status-badge` + `is-ok|is-soon|is-over|is-unknown`. 현재 위치 링크는 `aria-current="page"`.

- [ ] **Step 4: Commit** — `git add src/lib src/components/common src/styles && git commit -m "feat: 화면 공통 부품(헤더 · 하단 탭 · 푸터 · 상태 배지)과 표시 형식"`

---

### Task 4: 온보딩 저장 (서버)

**Files:**
- Create: `src/lib/validation/onboarding.ts`, `src/lib/validation/__tests__/onboarding.test.ts`, `src/server/vehicles/onboarding.ts`, `src/server/vehicles/queries.ts`, `src/server/vehicles/__tests__/onboarding.test.ts`
- Modify: `package.json`(`zod`)

**Interfaces:**
- Consumes: Task 2 `seedReferenceData`(테스트 준비), 계획 2 `isValidDailyKm`, `toKstDate`
- Produces:
  - `ONBOARDING_RECORD_ITEMS = ['ENGINE_OIL', 'TIRE_REPLACE', 'BRAKE_FLUID', 'BATTERY_12V'] as const` (설계 5.3, Figma 3단계 순서)
  - `onboardingSchema(today: IsoDate)` → zod 스키마. 입력 형태:
    `{ vehicleModelId: string | null; customModelName: string | null; modelYear: number; fuelType: FuelType; nickname: string | null; odometerKm: number; odometerDate: IsoDate; dailyKm: number; records: { itemCode: string; month: string /* YYYY-MM */; km: number }[] }`
  - `type OnboardingInput = z.infer<…>`
  - `listVehicleModels(db: Db): Promise<VehicleModelOption[]>` (`{ id, maker, name, generation, yearFrom, yearTo, fuelTypes }`, 제조사 → 이름 순)
  - `getUserVehicle(db: Db, userId: string): Promise<VehicleRow | null>`
  - `createVehicleFromOnboarding(db: Db, userId: string, input: unknown, today: IsoDate): Promise<{ ok: true; vehicleId: string } | { ok: false; reason: 'INVALID'; fieldErrors: Record<string, string> } | { ok: false; reason: 'ALREADY_REGISTERED' }>`

검증 규칙: 차종을 고르면 `customModelName` 은 null, "기타"면 `vehicleModelId` null 이고 이름 1 ~ 40자. 고른 차종이 있으면 `fuelType ∈ fuelTypes` 이고 `yearFrom ≤ modelYear ≤ (yearTo ?? 올해 + 1)`. 연식 1990 ~ 올해 + 1. 별명 0 ~ 20자. 주행거리 0 ~ 2,000,000 정수, 기준일 ≤ today. 일 평균은 `isValidDailyKm`. 기록: 항목은 `ONBOARDING_RECORD_ITEMS` 중 그 연료에 규칙이 있는 것만, 항목당 하나, 월 ≤ today 의 월, km 0 ~ `odometerKm`. 기록 날짜는 그 달 1일로 저장하고 실측은 만들지 않는다(설계 4.1 사). 저장은 한 트랜잭션: vehicles → odometer_readings(`ONBOARDING`) → maintenance_records(`ONBOARDING`).

- [ ] **Step 1: 실패하는 테스트** — 검증(`onboarding.test.ts` in lib) 과 저장(server, PGlite + `seedReferenceData`)
```ts
// lib: today = '2026-11-26'
const ok = { vehicleModelId: 'hyundai-avante-cn7', customModelName: null, modelYear: 2021, fuelType: 'GASOLINE', nickname: '내 아반떼',
  odometerKm: 42000, odometerDate: '2026-11-01', dailyKm: 31, records: [{ itemCode: 'ENGINE_OIL', month: '2025-12', km: 32000 }] }
expect(onboardingSchema(TODAY).safeParse(ok).success).toBe(true)
for (const bad of [
  { odometerDate: '2026-11-27' },                                   // 미래 날짜
  { dailyKm: 0 }, { dailyKm: 501 }, { dailyKm: 30.5 },
  { odometerKm: -1 }, { odometerKm: 2_000_001 },
  { records: [{ itemCode: 'ENGINE_OIL', month: '2026-12', km: 1 }] }, // 미래 월
  { records: [{ itemCode: 'ENGINE_OIL', month: '2025-12', km: 50000 }] }, // 계기판보다 큼
  { records: [{ itemCode: 'WIPER', month: '2025-12', km: 1 }] },     // 온보딩 항목 아님
  { vehicleModelId: null, customModelName: null },                   // 차종도 이름도 없음
]) expect(onboardingSchema(TODAY).safeParse({ ...ok, ...bad }).success).toBe(false)

// server
it('차량 · 실측 · 기록을 한 번에 저장', async () => { /* ok 저장 → vehicles 1, odometer_readings 1(ONBOARDING, 42000, 2026-11-01), maintenance_records 1(date 2025-12-01, ONBOARDING, odometer_reading_id null) */ })
it('전기차에 엔진오일 기록 → INVALID, 아무것도 저장 안 됨', …)
it('고른 차종에 없는 연료(아반떼 CN7 + EV) → INVALID', …)
it('이미 차가 있으면 ALREADY_REGISTERED, 두 번째 차 없음', …)
it('기록 저장이 실패하면 차량 · 실측도 없음', …) // 검증은 통과하고 insert 에서 실패하게: 테스트 DB 에 `ALTER TABLE maintenance_records ADD CONSTRAINT t_fail CHECK (km < 0)` 를 건 뒤 저장 → throw, vehicles · odometer_readings 0행
it('getUserVehicle 은 자기 차만', …) // 사용자 A, B 각각 등록 → A 로 조회하면 A 차
```
  Run: `npx vitest run src/lib/validation src/server/vehicles` → FAIL

- [ ] **Step 2: 구현** — `npm i zod`. 오류 메시지는 화면에 그대로 보일 한국어(예: "일 평균은 1~500km 사이로 입력해 주세요", "기준일은 오늘 이후일 수 없어요"). 차종 · 규칙 조건은 DB 를 봐야 하므로 `createVehicleFromOnboarding` 안에서 스키마 통과 뒤 확인하고 같은 `fieldErrors` 형태로 돌려준다.

- [ ] **Step 3: 통과 확인** → PASS, `npm test` 전체 통과

- [ ] **Step 4: Commit** — `git add src/lib/validation src/server/vehicles package.json package-lock.json && git commit -m "feat: 온보딩 입력 검증과 차량 등록 저장(트랜잭션)"`

---

### Task 5: 온보딩 화면

**Files:**
- Create: `src/app/onboarding/page.tsx`, `src/app/onboarding/actions.ts`, `src/components/onboarding/OnboardingWizard.tsx`('use client'), `StepVehicle.tsx`, `StepHabit.tsx`, `StepRecords.tsx`, `OnboardingAside.tsx`, `src/styles/onboarding.css`
- Modify: `src/app/layout.tsx`(onboarding.css), `src/app/login/page.tsx`(로그인 후 `redirectTo: '/dashboard'`)

**Interfaces:**
- Consumes: Task 4 `listVehicleModels`, `getUserVehicle`, `createVehicleFromOnboarding`, `ONBOARDING_RECORD_ITEMS`; 계획 2 `dailyKmFromCalculator`, `monthlyFromDaily`, `dailyFromMonthly`, `isValidDailyKm`, `toKstDate`; Task 3 형식 함수
- Produces: Server Action `submitOnboarding(input: OnboardingInput): Promise<{ fieldErrors: Record<string, string> } | never>` — 성공하면 `redirect('/dashboard')`, `ALREADY_REGISTERED` 도 `redirect('/dashboard')`

동작:
- 페이지: 로그인 안 했으면 `redirect('/login')`, 차가 있으면 `redirect('/dashboard')`. 서버에서 오늘(`toKstDate(new Date())`)과 차종 목록을 넘긴다.
- 1단계: 제조사 → 모델(그 제조사 것만) → 연식(모델 범위) → 연료(모델의 연료). 목록 끝에 "기타"(모델명 직접 입력, 연료는 5종). 계기판 주행거리 · 기준일(기본 오늘) · 별명(선택). 2단계: 입력 방법 "주행 습관 계산기 / 직접 입력"(직접 입력은 일 평균 · 월 평균 선택), 계산 결과 "일 평균 약 31 km · 월 평균 약 940 km" 즉시 표시, 범위 밖이면 안내 문구. 3단계: `ONBOARDING_RECORD_ITEMS` 중 연료에 맞는 항목마다 "기억 안 남 / 기록 입력"(월 · km), "건너뛰기"(기록 없이 저장) · "대시보드로 이동".
- 단계 이동 전 그 단계 필드를 같은 스키마로 검사해 오류를 필드 아래에 보여 준다(`aria-describedby`, `aria-invalid`). 서버가 돌려준 `fieldErrors` 는 해당 단계로 돌아가 보여 준다. 제출 중에는 버튼 비활성(두 번 제출 방지).
- 디자인: `7:90`(1단계) · `7:382`(계산기) · `7:662`(직접 입력) · `7:926`(3단계). 데스크톱은 왼쪽 남색 패널(단계 목록, 2단계부터 아래에 "내 아반떼 · CN7 · 2021 · 가솔린" 요약) + 오른쪽 카드, 모바일은 위쪽 단계 탭 + 카드. 헤더 오른쪽 "차량 설정". 클래스 `onboarding__*`.

- [ ] **Step 1: 화면 · 액션 구현** (UI 는 단위 테스트 대신 Step 2 의 실제 확인으로 검증 — 저장 규칙은 Task 4 테스트가 덮는다)
- [ ] **Step 2: 실제 확인** — `npm run dev`(로컬 dev 브랜치, Task 2 Step 4 로 시드됨). 로컬 로그인 → `/onboarding` → 3단계 완료 → `/dashboard` 로 이동(Task 7 전이면 404 여도 됨, DB 에 차량 · 실측 · 기록이 생겼는지 쿼리로 확인). 미래 날짜 · 일 평균 0 입력 시 오류 문구. 1440×900 · 390×844 로 네 화면을 `design/screens/onboarding.png` 와 비교, 모바일 `scrollWidth <= 390`.
- [ ] **Step 3: 확인용 데이터 정리** — 로컬 dev 브랜치에서 방금 만든 내 차량을 지운다(다시 온보딩을 볼 수 있게). 사용자 확인 후.
- [ ] **Step 4: Commit** — `git add src/app/onboarding src/components/onboarding src/styles src/app/layout.tsx src/app/login && git commit -m "feat: 온보딩 3단계 화면 (Figma 디자인)"`

---

### Task 6: 대시보드 데이터

**Files:**
- Create: `src/lib/dashboard/view.ts`, `src/lib/dashboard/__tests__/view.test.ts`, `src/server/dashboard.ts`, `src/server/__tests__/dashboard.test.ts`
- Modify: `src/types/index.ts`(없으면 생성)

**Interfaces:**
- Consumes: 계획 2 `evaluateVehicle`, `estimateOdometer`, `latestReading`, `monthlyFromDaily`; Task 3 형식 함수 · 라벨; Task 4 `createVehicleFromOnboarding`(테스트 준비)
- Produces (`src/types/index.ts`):
```ts
export interface ItemView {
  itemCode: string; name: string; status: ItemStatus; statusLabel: string; guessed: boolean
  summary: string            // 목록용: '약 525km 남음' | '기간 초과 · 24개월 경과' | '마지막 교체 시기를 알려주세요'
  attentionSummary: string   // 경고 카드용: '약 525km 남음 · 12/1 예상' | '기간 초과 · 24개월 경과'
  progressPercent: number | null   // 반올림, 막대는 min(100, x). UNKNOWN 이면 null
  expectedLabel: string      // '12/1' | '2027/03' | '—'
  expectedByLabel: string | null   // '거리 기준' | '기간 기준'
}
export interface DashboardData {
  today: IsoDate
  vehicle: { title: string; subtitle: string; estimatedKm: number; lastReadingDate: IsoDate; dailyKm: number; monthlyKm: number }
  attention: ItemView[]      // OVERDUE 먼저, 그다음 DUE_SOON
  items: ItemView[]          // 상태(교체 필요 > 곧 교체 > 양호 > 정보 없음) → 항목 sortOrder
}
```
  - `toItemView(result: ItemResult, item: { name: string }, rule: { intervalMonths: number | null }, today: IsoDate): ItemView`
  - `getDashboard(db: Db, userId: string, today: IsoDate): Promise<DashboardData | null>` — 규칙은 DB(`maintenance_rules`), 항목 이름 · 순서는 `maintenance_items`

문구 규칙: OVERDUE 는 남은 기간 ≤ 0 이면 `기간 초과 · {intervalMonths}개월 경과`, 아니면 `약 {초과 km}km 초과`. DUE_SOON · OK 는 거리 주기가 있으면 `약 {남은 km}km 남음`, 없으면 `약 {남은 일}일 남음`. 경고 카드는 거기에 ` · {예상일} 예상`(OVERDUE 는 붙이지 않음). UNKNOWN 은 `마지막 교체 시기를 알려주세요`. 차량 제목은 별명 → 모델명 → 직접 입력한 이름, 부제는 `[세대, 연식, 연료 라벨]` 중 있는 것을 ` · ` 로.

- [ ] **Step 1: 실패하는 테스트**
```ts
// view.test.ts — 설계 7.5 의 엔진오일 결과(계획 2 rules 테스트와 같은 입력)를 넣어
expect(toItemView(engineOil, { name: '엔진오일·오일필터' }, { intervalMonths: 12 }, '2026-11-26')).toMatchObject({
  status: 'DUE_SOON', statusLabel: '곧 교체', guessed: false, summary: '약 525km 남음',
  attentionSummary: '약 525km 남음 · 12/1 예상', expectedLabel: '12/1', expectedByLabel: '기간 기준' })
// 브레이크액 기간 초과(기록 2024-11-26) → summary '기간 초과 · 24개월 경과', progressPercent 100 이상
// BATTERY_12V UNKNOWN → summary '마지막 교체 시기를 알려주세요', progressPercent null, expectedLabel '—'
// GUESS 항목 → guessed true

// dashboard.test.ts — 시드 + 온보딩(아반떼 CN7 2021 가솔린, 42,000km 2026-11-01, 일 31, 엔진오일 2025-12/33,300)
const d = await getDashboard(db, userA, '2026-11-26')
expect(d?.vehicle).toMatchObject({ title: '내 아반떼', subtitle: 'CN7 · 2021 · 가솔린', estimatedKm: 42775, lastReadingDate: '2026-11-01', dailyKm: 31, monthlyKm: 942 })
expect(d?.attention.map((x) => x.itemCode)).toContain('ENGINE_OIL')
expect(d?.items.map((x) => x.status)).toEqual([...d!.items.map((x) => x.status)].sort(bySeverity)) // 정렬 확인
expect(await getDashboard(db, userWithoutCar, '2026-11-26')).toBeNull()
// 사용자 B 의 차(엔진오일 OVERDUE)를 만들어도 A 의 결과는 그대로
```
  Run: `npx vitest run src/lib/dashboard src/server/__tests__/dashboard.test.ts` → FAIL

- [ ] **Step 2: 구현** → 같은 명령 PASS, `npm test` 전체 통과
- [ ] **Step 3: Commit** — `git add src/lib/dashboard src/server src/types && git commit -m "feat: 대시보드 데이터와 항목 표시 문구"`

---

### Task 7: 대시보드 화면

**Files:**
- Create: `src/app/dashboard/page.tsx`, `src/app/dashboard/loading.tsx`, `src/app/dashboard/error.tsx`('use client'), `src/components/dashboard/VehicleSummary.tsx`, `AttentionList.tsx`, `ItemList.tsx`, `ProgressBar.tsx`, `src/styles/dashboard.css`
- Modify: `src/app/layout.tsx`(dashboard.css)

**Interfaces:**
- Consumes: Task 6 `getDashboard`, `DashboardData`, `ItemView`; Task 3 `AppHeader`, `BottomTabs`, `SiteFooter`, `StatusBadge`, `formatKm`, `formatMonthDay`

동작 · 디자인(`9:90` 기본 대시보드):
- 로그인 안 했으면 `/login`, 차가 없으면(`getDashboard` 가 null) `/onboarding`. 오늘은 `toKstDate(new Date())`.
- 제목 "정비 현황" + 오른쪽 "{M/D} 기준". 차량 요약 카드(남색 그라데이션 `#0c2040 → #143160 → #1c4783`): 제목 · 부제, "추정 주행거리 42,775 km", "{M/D} 실측 기준", 일 평균 · 월 평균. "계기판 값 업데이트" 버튼은 계획 4 에서(이번엔 넣지 않음).
- "먼저 확인할 정비": `attention` 이 있을 때만. 카드 = 상태 배지 + 항목명 + `attentionSummary`.
- "전체 정비 항목 {n}개 항목": 데스크톱은 열(정비 항목 / 상태 / 진행률 / 예상 도래일) 표, 모바일은 카드형 목록. 진행 막대 5px(`--progress` 인라인 변수), "진행률 95%" 글자, 예상일 + `expectedByLabel`, GUESS 는 "기록 없음 · 추정 기준" 배지. 행은 계획 4(상세 화면) 전까지 링크가 아니다.
- 아래 문구 "정비 주기는 참고용이며 차량 설명서와 다를 수 있어요."
- `loading.tsx`: 같은 자리의 회색 블록(설계 16장 — Neon 첫 요청 지연 대비). `error.tsx`: "정비 현황을 불러오지 못했어요" + 다시 시도 버튼. 둘 다 Figma 에 없음 → 토큰으로 만들고 사용자에게 알림.
- 클래스 `dashboard__*`, 상태는 `is-ok` 등. 목록은 `<ul>`/`<table>` 의미 구조, 진행 막대는 `role="progressbar"` + `aria-valuenow`.

- [ ] **Step 1: 화면 구현**
- [ ] **Step 2: 실제 확인** — 로컬에서 온보딩 → 대시보드. 1440×900 · 390×844 로 `design/screens/dashboard.png`(기본 대시보드 부분)와 비교: 차량 카드 · 경고 카드 · 목록 · 배지 색 · 진행 막대. 모바일 `scrollWidth <= 390`. 로딩 화면은 개발자 도구 네트워크 느리게로 한 번 본다.
- [ ] **Step 3: 전체 검사** — Run: `npm run lint && npm run typecheck && npm test && npm run build` → 모두 통과
- [ ] **Step 4: Commit** — `git add src/app/dashboard src/components/dashboard src/styles src/app/layout.tsx && git commit -m "feat: 정비 현황 대시보드 1차 (Figma 디자인)"`

---

## 배포 때 주의
- 이 계획을 main 에 병합하면 운영 빌드가 `db:seed` 를 처음 실행해 운영 DB 에 차종 · 규칙 · 계절 시드를 넣는다(추가 · 갱신만, 삭제 없음). 프리뷰 빌드는 프리뷰 DB 브랜치에 같은 일을 한다.
- 로그인 후 이동이 `/dashboard` 로 바뀌므로, 차가 없는 운영 사용자는 온보딩으로 간다.
