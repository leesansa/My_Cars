<h1 align="center">마이카노트 (MyCar Note)</h1>

<h3 align="center">내 차와 주행 습관을 등록하면 소모품 교체 시기를 계산해 미리 알려 주는 정비 알림 서비스</h3>

<p align="center">
  <a href="https://mycar-note.vercel.app">서비스 바로가기 (mycar-note.vercel.app)</a>
  <br>
  2026.11.26 ~ 12.08 (13일), 개인 프로젝트
</p>

---

## 어떤 서비스인가요?

차를 타다 보면 엔진오일을 언제 갈았는지, 브레이크액은 바꿀 때가 됐는지 잊어버리기 쉽습니다. 정비소에서 붙여 준 스티커나 영수증을 찾아봐야 겨우 알 수 있고, 그마저 없으면 "대충 때가 된 것 같다"는 느낌으로 정비를 받게 됩니다.
마이카노트는 **마지막 정비 기록과 평소 주행 습관만으로 항목별 교체 시기를 계산해 두었다가, 때가 되면 먼저 알려 주는** 웹 서비스입니다.

<p align="center"><img src="docs/images/demo-desktop.gif" width="800" alt="첫 화면에서 데모로 들어가 정비 현황 대시보드를 훑어보고 브레이크액 상세 화면을 여는 모습"></p>

휴대폰 화면을 기준으로 만들고 데스크탑 화면을 따로 맞췄습니다. 홈 화면에 추가하면 앱처럼(PWA) 쓰고 웹 푸시도 받을 수 있습니다.

> [!TIP]
> 첫 화면에서 **"데모로 둘러보기"** 를 누르면 로그인 없이 예시 차량(데모 K5)으로 모든 화면을 볼 수 있습니다. 데모에서는 아무것도 저장되지 않습니다.

[설계 문서 (Vercel 버전)](docs/superpowers/specs/2026-11-27-car-care-design-vercel.md)

---

## 기술 스택

| 구분 | 사용한 기술 |
| --- | --- |
| **언어** | <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"> <img src="https://img.shields.io/badge/CSS-663399?style=for-the-badge&logo=css&logoColor=white" alt="CSS"> |
| **프론트엔드** | <img src="https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js"> <img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React"> |
| **백엔드** | <img src="https://img.shields.io/badge/Server_Actions-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Server Actions"> <img src="https://img.shields.io/badge/Auth.js-7C3AED?style=for-the-badge" alt="Auth.js"> <img src="https://img.shields.io/badge/Web_Push-5A0FC8?style=for-the-badge" alt="Web Push"> |
| **DB** | <img src="https://img.shields.io/badge/Neon-00E599?style=for-the-badge&logo=neon&logoColor=black" alt="Neon"> <img src="https://img.shields.io/badge/Drizzle_ORM-C5F74F?style=for-the-badge&logo=drizzle&logoColor=black" alt="Drizzle ORM"> |
| **배포** | <img src="https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel"> <img src="https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white" alt="GitHub Actions"> |
| **테스트** | <img src="https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest"> <img src="https://img.shields.io/badge/PGlite-336791?style=for-the-badge&logo=postgresql&logoColor=white" alt="PGlite"> <img src="https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge" alt="Playwright"> |
| **디자인 · AI 도구** | <img src="https://img.shields.io/badge/Figma-F24E1E?style=for-the-badge&logo=figma&logoColor=white" alt="Figma"> <img src="https://img.shields.io/badge/Claude-D97757?style=for-the-badge&logo=claude&logoColor=white" alt="Claude"> |

화면 디자인은 Figma 로 직접 만들었고, AI 도구(Claude)는 설계를 정리하고 코드를 작성 · 리뷰할 때 함께 사용했습니다.

---

## 구조 흐름

<p align="center">
  <b>브라우저</b> (Next.js 화면 · PWA) &nbsp;⇄&nbsp; <b>Vercel Functions</b> (서버 컴포넌트 · Server Actions · Route Handlers) &nbsp;⇄&nbsp; <b>DB</b> (Neon Postgres) · <b>외부 API</b> (오피넷 · 네이버 쇼핑인사이트 · 구글 뉴스 RSS · 카카오/구글 로그인)
</p>

```mermaid
flowchart LR
  CDN[Vercel CDN<br/>정적 페이지 · 파일]
  UI[브라우저<br/>Next.js 화면 · PWA]
  KM[브라우저<br/>카카오맵 SDK]
  SW[브라우저<br/>서비스 워커 · 푸시 수신]
  SCH[Vercel Schedules<br/>매일 09:00 KST]

  RSC[Functions<br/>서버 컴포넌트<br/>+ Server Actions]
  API[Functions · Route Handlers<br/>auth · push · fuel · wash<br/>parking · run-daily · health]
  DOM[lib/domain<br/>순수 계산]

  DB[(Neon Postgres<br/>운영 main<br/>PR 마다 DB 브랜치)]
  EXT[외부 API<br/>오피넷<br/>네이버 쇼핑인사이트<br/>구글 뉴스 RSS<br/>카카오 · 구글 로그인]
  PUSH[푸시 서비스<br/>FCM · Mozilla · Apple]
  Kakao[카카오 로컬 API]

  CDN <--> UI
  UI <--> RSC
  UI <--> API
  SCH -- Bearer CRON_SECRET --> API
  RSC <--> DOM
  API <--> DOM
  RSC <--> DB
  API <--> DB
  RSC <--> EXT
  API <--> EXT
  API --> PUSH --> SW
  KM <--> Kakao
```

배포는 Vercel 의 Git 연동으로 합니다. PR 을 올리면 GitHub Actions 가 lint · typecheck · test · build 를 돌리고, Vercel 은 프리뷰 앱과 Neon 프리뷰 DB 브랜치를 만듭니다. main 에 병합하면 마이그레이션 → 시드 → 빌드 순으로 운영에 올라가고, 배포가 끝나면 스모크 테스트(E2E 포함)가 돕니다.

```mermaid
flowchart LR
  PR[Pull Request] --> CI[GitHub Actions<br/>lint · typecheck · test · build]
  PR --> PV[Vercel 프리뷰<br/>+ Neon 프리뷰 DB 브랜치]
  CI -- 필수 통과 --> MAIN[main 병합]
  MAIN --> PROD[Vercel 운영 빌드<br/>마이그레이션 → 시드 → next build]
  PROD -- deployment_status --> SMOKE[Smoke<br/>/ · /api/health · E2E]
```

---

## 화면과 주요 기능

화면마다 그 화면을 만든 **핵심 코드**를 함께 붙였습니다. 실제 코드에서 핵심 부분만 잘라 왔고, `// …` 는 생략한 부분입니다. 전체 코드는 파일 링크에서 볼 수 있습니다.

### 정비 현황 대시보드

<p align="center"><img src="docs/images/dashboard-desktop.png" width="640" alt="데스크탑 대시보드 화면"></p>
<p align="center"><img src="docs/images/dashboard-mobile.png" width="260" alt="모바일 대시보드 화면"></p>

로그인하면 가장 먼저 **지금 신경 써야 할 항목(교체 필요 · 곧 교체)** 을 위에 모아서 보여 주고, 그 아래에 전체 항목을 급한 순서로 보여 줍니다. 항목마다 **남은 거리 · 남은 기간과 진행 막대**가 있고, 상태는 색만이 아니라 **양호 · 곧 교체 · 교체 필요 · 정보 없음** 글자 배지로 같이 표시합니다.

- 오늘의 주행거리는 **마지막 계기판 실측 + 경과 일수 × 하루 평균**으로 추정합니다.
- 계기판 값을 몇 번 입력해 실제 하루 평균이 설정값과 많이 다르면 **"하루 평균을 바꿀까요?"** 하고 보정을 제안합니다.
- 계절이 바뀌면 **계절 점검 목록**(봄 황사 대비 에어컨 필터, 겨울 배터리 점검 등)을 체크할 수 있습니다.

#### 백엔드 코드 · 교체 시기 계산 (규칙 엔진)

[`src/lib/domain/rules.ts`](src/lib/domain/rules.ts): 거리와 기간을 각각 계산해 **더 급한 쪽을 상태로** 씁니다. 오늘 날짜를 인자로 받는 순수 함수라 DB 없이 테스트합니다.

```ts
// …
let status: ItemStatus = 'OK'
if (remainingKm !== null && intervalKm !== null) {
  const soon = Math.max(Math.round(intervalKm * 0.1), 500)
  status = worse(status, remainingKm <= 0 ? 'OVERDUE' : remainingKm <= soon ? 'DUE_SOON' : 'OK')
}
if (remainingDays !== null) {
  status = worse(status, remainingDays <= 0 ? 'OVERDUE' : remainingDays <= 30 ? 'DUE_SOON' : 'OK')
}
```

### 차량 등록 (온보딩)

<p align="center"><img src="docs/images/onboarding-desktop.png" width="640" alt="데스크탑 차량 등록 화면"></p>
<p align="center"><img src="docs/images/onboarding-mobile.png" width="260" alt="모바일 차량 등록 화면"></p>

차종 · 연식 · 연료를 고르고, 평소 주행거리와 최근 정비 기록을 넣는 **3단계 화면**입니다. 주행거리는 **주행 습관 계산기**(출퇴근 편도 거리 · 주당 출근 일수 · 주말 주행거리)로 계산하거나 일 평균 · 월 평균을 직접 넣을 수 있습니다. 연료에 맞는 항목만 남기고(예: 전기차는 엔진오일 대신 감속기 오일), **기록을 몰라도 연식과 주행거리로 "추정 기준"을 잡아** 바로 시작할 수 있습니다. 틀린 칸이 있으면 위에 오류를 모아 보여 주고 첫 칸으로 이동합니다.

#### 프론트엔드 코드 · 단계별 검증과 첫 오류 칸으로 이동

[`src/hooks/useOnboardingForm.ts`](src/hooks/useOnboardingForm.ts): 「다음」을 누르면 **서버와 같은 검증 규칙**(`parseOnboarding`)으로 지금 단계의 칸만 검사합니다. 틀린 칸이 있으면 요약에 올리고 흔든 뒤 첫 오류 칸으로 커서를 옮깁니다.

```ts
function goNext() {
  const found = stepErrors(state, recordCodes, today, step)
  setErrors(found)
  if (Object.keys(found).length) return flag(found)
  // …
}

/** 틀린 칸들을 요약에 올리고 흔든 뒤 첫 칸으로 간다 */
function flag(found: FieldErrors) {
  setFlagged(errorTargets(found, state, recordCodes))
  setShake((n) => n + 1)
  focusFirstError()
}
```

### 정비 항목 상세와 기록

<p align="center"><img src="docs/images/detail-desktop.png" width="640" alt="데스크탑 정비 상세 화면"></p>
<p align="center"><img src="docs/images/detail-mobile.png" width="260" alt="모바일 정비 상세 화면"></p>

항목을 누르면 **교체 예정일이 왜 그날인지(거리 기준 · 기간 기준 중 먼저 오는 날)** 와 지난 기록을 보여 줍니다. 여기서 **정비 완료를 바로 기록**하면 입력한 주행거리가 계기판 실측으로도 남아 추정이 더 정확해집니다. 엔진오일은 제품 정보(오일 제품 · 점도 · 필터)도 같이 적을 수 있습니다.

> [!TIP]
> 항목 상세에서 **근처 정비소 지도, 부품 최저가 검색**으로 바로 넘어갈 수 있습니다.

기록 화면에서는 정비 기록과 계기판 실측을 **한 타임라인**으로 모아 보고, 수정 · 삭제할 수 있습니다.

#### 백엔드 코드 · 정비 기록과 계기판 실측을 한 번에 저장

[`src/server/records/mutations.ts`](src/server/records/mutations.ts): 정비 기록과 실측을 **한 트랜잭션**으로 저장해서 둘 중 하나만 남는 일이 없습니다. 오늘 이후 날짜(예정 정비)처럼 실측으로 쓸 수 없는 값이면 기록만 저장합니다(`savesReading`).

```ts
return db.transaction(async (tx) => {
  const readingSaved = savesReading(await readingsOf(tx, vehicle.id), v, today)
  const [reading] = readingSaved
    ? await tx.insert(odometerReadings).values({ vehicleId: vehicle.id, date: v.date, km: v.km, source: 'MAINTENANCE' }).returning({ id: odometerReadings.id })
    : [null]
  await tx.insert(maintenanceRecords).values({ vehicleId: vehicle.id, itemCode, ...v, odometerReadingId: reading?.id ?? null, source: 'MANUAL' })
  return { ok: true, readingSaved } as const
})
```

### 알림함과 웹 푸시

<p align="center"><img src="docs/images/inbox-desktop.png" width="640" alt="데스크탑 알림함 화면"></p>
<p align="center"><img src="docs/images/inbox-mobile.png" width="260" alt="모바일 알림함 화면"></p>

매일 아침 9시(KST)에 **곧 교체 · 교체 필요 · 계절 점검** 알림을 알림함에 넣고, 구독한 기기로 웹 푸시를 보냅니다.

- 곧 교체는 **한 번만**, 교체 필요는 **14일 간격으로 주기당 최대 3번**까지 보냅니다.
- 설정에서 알림 종류별로 끄거나 전체를 끌 수 있고, 구독한 기기 목록과 테스트 알림 보내기도 있습니다.

#### 프론트엔드 코드 · 웹 푸시 구독

[`src/hooks/usePushSubscription.ts`](src/hooks/usePushSubscription.ts): 권한은 **사용자가 버튼을 눌렀을 때만** 묻습니다. 서비스 워커를 등록하고, 이미 구독한 기기면 그 구독을 다시 씁니다.

```ts
async function ensureSubscription(): Promise<PushSubscription> {
  const reg = await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready
  return (await reg.pushManager.getSubscription())
    ?? reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '') })
}
```

#### 백엔드 코드 · 매일 09시 작업 경로 보호

[`src/app/api/internal/run-daily/route.ts`](src/app/api/internal/run-daily/route.ts) · [`src/server/http.ts`](src/server/http.ts): Vercel Schedules 가 부르는 경로는 맨 처음 `requireJobToken()` 을 부릅니다. `CRON_SECRET` 이 맞지 않거나 **비어 있으면 항상 401** 입니다.

```ts
export function requireJobToken(request: Request): void {
  if (!isValidJobToken(bearerToken(request.headers.get('authorization')), process.env.CRON_SECRET ?? '')) {
    throw new HttpError(401, '권한이 없습니다')
  }
}
```

#### 백엔드 코드 · 두 번 실행돼도 알림은 한 번만

[`src/server/notifications/daily.ts`](src/server/notifications/daily.ts): `dedupe_key` 유니크 제약에 걸린 알림은 넣지 않고, **새로 들어간 것만** 골라 푸시합니다.

```ts
const inserted = await db.insert(notifications)
  // …
  .onConflictDoNothing({ target: notifications.dedupeKey })
  .returning({ dedupeKey: notifications.dedupeKey })
// …
const fresh = rows.filter((r) => insertedKeys.has(r.dedupeKey))
```

#### 백엔드 코드 · 푸시 발송과 만료된 구독 정리

[`src/server/push/send.ts`](src/server/push/send.ts): 한 사용자의 모든 기기로 동시에 보냅니다. 푸시 서비스가 404 · 410 을 돌려준 **만료된 구독은 바로 지우고**, 한 기기가 실패해도 나머지는 계속 보냅니다.

```ts
const result = await sendPush(sub, payload, vapid, fetchFn)
// …
if (result.gone) {
  await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id))
  return 'removed'
}
```

### 주변 장소 지도

<p align="center"><img src="docs/images/map-desktop.png" width="640" alt="데스크탑 지도 화면"></p>
<p align="center"><img src="docs/images/map-mobile.gif" width="300" alt="모바일 지도에서 주유소 탭을 누르고 10km 이내 최저가순 목록에서 한 곳을 고르는 모습"></p>

카카오맵으로 **정비소 · 타이어 · 주유소 · 세차장 · 주차장**을 찾습니다. 탭마다 쓸모 있는 정보를 하나씩 더 붙였습니다.

- **주유소:** 오피넷 기름값을 붙여 **최저가순 · 거리순**으로 정렬해 보여 주고, 5km · 10km 반경을 고를 수 있습니다.
- **세차장:** 세차맵(washmap.app)에서 모은 세차장 자료(1만 3천여 곳)로 **자동 · 손세차 · 셀프 요금을 종류별로 비교**합니다.
- **주차장:** 한국교통안전공단 자료로 **기계식 주차장을 표시**하고, 「기계식 빼고 보기」로 걸러 낼 수 있습니다.
- **북마크:** 자주 가는 곳을 별표로 저장해 「북마크만 보기」로 보고, 설정에서 관리합니다.
- **이 지역에서 다시 검색:** 지도를 끌어 옮기면 버튼이 나타나서, 내 위치가 아닌 **지금 보고 있는 곳 기준으로** 다시 찾습니다. 주소 · 지역 이름으로 검색할 수도 있습니다.

#### 프론트엔드 코드 · 지도 검색: 늦게 온 응답은 버리고, 실패하면 카카오 목록으로

[`src/hooks/useKakaoMap.ts`](src/hooks/useKakaoMap.ts): 탭이나 위치를 빠르게 바꿔도 **이전 검색 결과가 새 화면을 덮지 않게** `alive` 로 막습니다. 기름값 API 가 실패하면 카카오 거리순 목록을 대신 보여 줍니다.

```ts
let alive = true
// …
fetch(`/api/fuel/nearby?${new URLSearchParams({ lat: String(center.lat), lng: String(center.lng), prod, radius: String(radius) })}`)
  // …
  .then((b: { stations: Station[] }) => alive && setResult({ key, places: [], stations: b.stations, status: b.stations.length ? 'ok' : 'empty' }))
  .catch(() => alive && kakao())
// …
return () => {
  alive = false
}
```

#### 프론트엔드 코드 · 누르면 바로 바뀌는 북마크 (낙관적 업데이트)

[`src/hooks/useBookmarks.ts`](src/hooks/useBookmarks.ts): 별을 **먼저 바꾸고 저장**합니다. 저장에 실패하면 이전 목록으로 되돌리고 토스트로 알립니다.

```ts
const before = list
setList(on ? [...list, { ...input, id: `new-${p.id}` }] : list.filter((b) => !(b.category === category && b.placeId === p.id)))
const r = await save(input, on) // …
if (r.fieldErrors) {
  setList(before)
  // …
}
```

### 차량용품 최저가와 차량 소식

<p align="center"><img src="docs/images/shop-desktop.png" width="640" alt="데스크탑 차량용품 최저가 화면"></p>
<p align="center"><img src="docs/images/news-desktop.png" width="640" alt="데스크탑 차량 소식 화면"></p>

- **최저가:** 내 차종과 항목 이름으로 쇼핑몰 검색 링크(네이버쇼핑 · 11번가 · 쿠팡)를 만들어 주고, 네이버 쇼핑인사이트로 **최근 12개월 검색 추이** 카드를 보여 줍니다.
- **소식:** 구글 뉴스 RSS 로 **내 차종 관련 기사 목록**을 보여 줍니다(30분 캐시). 받지 못하면 다시 시도 버튼과 포털 검색 링크를 보여 줍니다.

#### 백엔드 코드 · 기사 목록 받기 (캐시와 실패 대비)

[`src/server/external/news.ts`](src/server/external/news.ts): RSS 는 서버에서 받아 **30분 동안 캐시**하고, 5초 안에 오지 않거나 실패하면 `null` 을 돌려줍니다. 화면은 `null` 이면 다시 시도 버튼과 포털 검색 링크를 보여 줍니다.

```ts
export async function fetchNews(q: string): Promise<NewsArticle[] | null> {
  try {
    const res = await fetch(newsRssUrl(q), { next: { revalidate: 1800 }, signal: AbortSignal.timeout(5000) })
    if (!res.ok) throw new Error(`RSS ${res.status}`)
    return parseNewsRss(await res.text())
  } catch (e) {
    // …
    return null
  }
}
```

### 그 밖에

- 카카오 · Google 로그인, 회원 탈퇴(데이터 모두 삭제), 개인정보 처리 안내
- 설정에서 차량 · 주행 습관 수정
- 저장 안내 토스트, 삭제 확인 창, 대시보드 로딩 스켈레톤, 빈 알림함 화면, 공용 404 · 오류 화면

### 만들면서 바꾼 것들

- 처음 설계에서는 네이버 쇼핑 검색 API 로 최저가를 보여 주려 했는데, 그 API 가 2026-07-31 에 끝났습니다. 대안(11번가 · NAVER API HUB)도 셀러 가입이나 결제수단이 필요해서 **검색 링크 + 쇼핑인사이트 추이**로 바꿨습니다.
- 차량 소식도 처음에는 뉴스 검색 링크만 있었는데, 키가 필요 없는 **구글 뉴스 RSS** 를 찾아 실제 기사 목록으로 바꿨습니다.
- 세차장 탭은 처음에 카카오 장소 검색 결과만 보여 줬는데, 요금을 비교할 수 없어서 **세차장 엑셀 자료**로 바꾸고 종류별 최저가순을 넣었습니다.

---

## 실제 사용자 피드백

주변 사람 6명(차를 모는 가족 1명, 학원 동기 1명, 친구 · 지인 4명)이 일주일 정도 **자기 차를 등록해 직접** 써 보고, 불편하거나 아쉬운 점을 알려 주었습니다. 그 의견을 바탕으로 아래처럼 고쳤습니다.

| 누가 | 받은 피드백 | 고친 것 |
| --- | --- | --- |
| 학원 동기 | 주유소를 최저가와 거리순으로 볼 수 있으면 좋겠다 | 주유소 최저가순에 **5km · 10km 반경 선택** 추가 |
| 학원 선생님 | 주차장 정보가 필요하고, 가장 중요한 건 기계식인지 여부다 | 주차장 탭에 기계식 주차장 표시와 **「기계식 빼고 보기」** 추가 |
| 가족 | 오래된 차라 차종 목록에 없어서 등록하기 곤란하다 | **오래된 차종 추가**, 「기타」 최소 연식을 1970년으로 낮춤 |
| 친구 A | 엔진오일은 주로 넣는 제품을 적어 두고 싶다 | 엔진오일 기록에 **제품 정보(오일 제품 · 점도 · 필터)** 입력 추가 |
| 친구 B | 자주 가는 정비소를 저장해 두고 싶다 | **지도 장소 북마크** 추가(「북마크만 보기」, 설정에서 관리) |
| 학원 선생님 | 지도 검색이 불편하다 | 지도를 옮긴 곳 기준으로 찾는 **「이 지역에서 다시 검색」** 추가 |

---

## 핵심 로직

계산은 모두 [`src/lib/domain`](src/lib/domain) 의 순수 함수입니다. DB · 네트워크 · 현재 시각에 의존하지 않고, 오늘 날짜는 인자로 받습니다.

1. **주행거리 추정** ([`odometer.ts`](src/lib/domain/odometer.ts)): 최신 계기판 실측(정비 완료를 기록할 때 남긴 값 포함)에 경과 일수 × 일 평균을 더합니다. 실측값은 줄어들 수 없습니다.
2. **규칙 엔진** ([`rules.ts`](src/lib/domain/rules.ts)): 연료별 규칙(거리 · 기간 주기)으로 다음 교체 거리 · 날짜, 남은 거리 · 기간, 진행률, 상태를 계산합니다. 정비 항목은 엔진오일 · 브레이크액 · 타이어 등 15개이고, 연료에 맞는 것만 씁니다. 기록이 없는 항목은 "추정 기준"으로 표시합니다.
3. **보정** ([`calibration.ts`](src/lib/domain/calibration.ts)): 180일 안의 실측 두 개(간격 14일 이상)로 실제 일 평균을 구해, 설정값과 20% 이상 다르면 제안합니다.
4. **알림 후보 · dedupe** ([`alerts.ts`](src/lib/domain/alerts.ts)): 알림마다 `dedupe_key` 를 만들고 유니크 제약으로 막아서, 같은 날 작업이 두 번 돌아도 알림은 한 번만 갑니다. 정비를 기록하면 주기가 바뀌어 다시 보낼 수 있습니다.
5. **KST 날짜** ([`dates.ts`](src/lib/domain/dates.ts)): 서버는 UTC 라서 "오늘"을 항상 한국 시간으로 바꿔 계산합니다.

테스트는 Vitest 356개입니다(도메인 단위 + PGlite 로 실제 SQL 까지 도는 서버 통합 테스트). E2E 는 데모 흐름 하나를 모바일 · 데스크탑에서 확인합니다([`e2e/demo.spec.ts`](e2e/demo.spec.ts)).

---

## 핵심 코드

화면마다 쓰인 코드는 [화면과 주요 기능](#화면과-주요-기능)의 각 화면 아래에 있습니다. 여기에는 특정 화면이 아니라 **모든 화면에 공통인 코드**만 모았습니다.

### 프론트엔드 코드 · 서버 컴포넌트에서 데이터를 읽어 화면 조각에 넘기기

[`src/app/dashboard/page.tsx`](src/app/dashboard/page.tsx): 페이지는 **로그인 확인 → 조회 함수 하나 → 조각 배치**만 합니다. 브라우저에서 API 를 다시 부르지 않고, 저장은 Server Action 을 props 로 넘깁니다.

```tsx
export default async function DashboardPage() {
  const userId = await requirePageUser()
  const data = await getDashboard(getDb(), userId, toKstDate(new Date()))
  if (!data) redirect('/onboarding')
  // …
    <OdometerButton today={data.today} onSubmit={addReadingAction} />
  // …
}
```

### 백엔드 코드 · 저장 권한은 한 곳에서 확인

[`src/server/auth/session.ts`](src/server/auth/session.ts) · [`src/app/dashboard/actions.ts`](src/app/dashboard/actions.ts): 알림 읽음 처리를 뺀 저장 Server Action 은 모두 `requireWriter()` 로 시작합니다. 로그인하지 않았으면 로그인 화면으로 보내고, **데모 사용자의 저장은 막습니다.**

```ts
// session.ts
export async function requireWriter(): Promise<string | null> {
  const id = await requirePageUser()
  return isDemoUser(id) ? null : id
}

// actions.ts
const userId = await requireWriter()
if (!userId) return DEMO_BLOCKED
```

---

## 기술적으로 고민한 점

- **중복 실행에 안전한 일일 작업:** Vercel Schedules 는 같은 작업을 두 번 부르거나 늦게 부를 수 있습니다. 그래서 알림은 `dedupe_key` 유니크 제약으로 막고, 데모 데이터는 한 트랜잭션 안에서 "지우고 다시 만들기"로 재생성합니다. 같은 날 두 번 호출해도 결과가 같다는 것을 테스트로 확인합니다.
- **빌드 단계 마이그레이션과 추가형 규칙:** `vercel-build` 가 마이그레이션 → 시드 → 빌드 순으로 돕니다. 빌드가 실패해도 DB 가 앞서 있을 수 있고 Instant Rollback 은 코드만 되돌리므로, 마이그레이션은 테이블 · nullable 컬럼 추가만 씁니다.
- **PR 마다 생기는 DB 브랜치:** Neon 연동이 PR 마다 운영 DB 의 복사본 브랜치를 만듭니다. 무료 플랜은 브랜치가 10개까지라 병합 뒤 지워야 합니다.
- **서버리스와 DB 연결:** 앱 쿼리는 풀링 연결(`DATABASE_URL`), 마이그레이션은 직접 연결을 씁니다. 랜딩은 DB 를 읽지 않는 정적 페이지라 Neon 콜드 스타트의 영향을 받지 않습니다.
- **데모 모드:** 고정 데모 사용자에게 Auth.js 와 같은 형식의 database 세션을 만들어 주므로 화면 코드는 그대로입니다. 쓰기는 `requireWriter()` 한 곳에서 막습니다. 데모 테스트 푸시는 구독을 저장하지 않고, 기기마다 10분에 1번만 보냅니다(endpoint 는 해시로만 저장).
- **외부 키는 서버에만:** 오피넷 · 쇼핑인사이트 키는 서버에서만 쓰고 응답을 캐시합니다(기름값 10분 · 소식 30분 · 검색 추이 하루). 세차장 · 기계식 주차장 자료는 DB 없이 JSON 으로 함수에 같이 묶어 배포합니다.

---

## 디자인

화면은 Figma 로 직접 디자인했고, Figma 변수를 그대로 CSS 토큰([`variables.css`](src/styles/variables.css))으로 옮겨 씁니다. 차와 정비라는 주제에 맞게 **믿음직한 남색과 파란색**을 바탕으로 하고, 정비 상태에만 초록 · 주황 · 빨강을 썼습니다.

- 메인 파랑 `#225BD4`: 버튼, 선택된 상태, 링크
- 남색 `#0C2040`: 대시보드 · 상세 상단 카드 (그라데이션)
- 배경 `#F4F7FC`, 글자 `#10213B`
- 양호 `#226747` · 곧 교체 `#8F4909` · 교체 필요 `#A72D35`: 정비 상태 (항상 글자 배지와 함께)

일부 인터랙션(토스트, 삭제 확인 창, 로딩 스켈레톤, 빈 화면, 달력, 알림 종 아이콘)은 Lucian UX/UI · Lucian Icons 요소를 프로젝트 토큰에 맞춰 옮겨 썼습니다.

---

## 개발 과정

| 날짜 | 한 일 |
| --- | --- |
| 11.26 | 서비스 설계 (Cloudflare 버전), 도메인 로직 계획 |
| 11.27 | Vercel 버전 설계, 0주차: 배포 · Neon · 로그인 · 일일 작업 · 웹 푸시를 운영 주소에서 먼저 확인 |
| 11.30 | 정비 계산 로직(추정 · 규칙 엔진 · 보정 · 알림 후보), 온보딩, 대시보드 |
| 12.01 | 정비 기록 · 타임라인 · 설정, 알림함 · 일일 알림, 지도, 최저가 · 소식 |
| 12.02 | 데모 모드, 랜딩 · 로그인, 접근성 다듬기, E2E 와 배포 뒤 스모크 |
| 12.03 | UI 다듬기(토스트 · 스켈레톤 · 헤더 애니메이션), 구글 뉴스 RSS, 오피넷 기름값 |
| 12.04 | 지도 주차장 · 세차장 탭(기계식 표시 · 종류별 최저가), 달력 입력 |
| 12.05 ~ 12.06 | 구세대 차종 추가, 엔진오일 제품 정보 |
| 12.07 | 쇼핑인사이트 검색 추이, 지도 북마크, 코드 리뷰 정리 |
| 12.08 | 지도 「이 지역에서 다시 검색」, 코드 리뷰 정리 |

일정은 계획 문서 9개로 나눠 진행했고, 각 계획은 PR 하나로 병합했습니다. 0주차에 확인한 내용과 Vercel 에서 알게 된 주의할 점은 [0주차 결과](docs/decisions/0001-week0-vercel.md)에 정리해 두었습니다.

진행하면서 생긴 문제와 해결 방법은 트러블슈팅 문서에 18건으로 정리해 두었습니다.
[트러블슈팅](docs/TROUBLESHOOTING.md)

### 회고

- **위험한 것부터 먼저 확인하자.** 화면을 만들기 전에 배포 · 빌드 단계 마이그레이션 · 프리뷰 DB · 로그인 · 예약 작업 · 웹 푸시를 운영 주소에서 먼저 돌려 봤습니다. 그 덕에 나중에 플랫폼 문제로 설계를 뒤집는 일이 없었습니다.
- **플랫폼 기본값을 믿지 말자.** Vercel 의 `deployment_status` 이벤트가 기본으로 꺼져 있어 스모크 테스트가 돌지 않았고, `vercel link` 가 `.gitignore` 를 고쳐 `.env.example` 예외를 덮었습니다. 설정을 바꾼 뒤에는 실제로 동작하는지 한 번 더 확인합니다.
- **외부 API 는 언제든 사라질 수 있다.** 쓰려던 쇼핑 검색 API 가 이미 종료돼 있었습니다. 외부 데이터가 없어도 화면이 깨지지 않게, 실패하면 검색 링크로 대신하는 길을 항상 같이 만들었습니다.
- **계산은 순수 함수로 떼어 두자.** 정비 계산을 DB · 시간과 떼어 두니 테스트가 쉬웠고, Cloudflare 버전과 Vercel 버전 설계가 같은 계산 코드를 쓸 수 있었습니다.

### 아쉬운 점과 다음에 할 것

- **정비 주기는 일반적인 참고값입니다.** 규칙 값은 일반적인 권장 주기를 정리한 초안이라([`maintenance.ts`](src/server/db/seeds/maintenance.ts)) 제조사 · 모델별 수치와 다를 수 있습니다. 화면에도 그렇게 적어 두었고, 다음에는 제조사 · 모델별 규칙을 넣고 싶습니다.
- 주행거리를 직접 입력해야 해서, **OBD 연동으로 실제 주행거리를 받아 오면** 추정이 훨씬 정확해질 것입니다.
- Vercel Hobby 플랜이라 예약 작업 시각에 최대 15분 오차가 있습니다. 사용자가 늘면 Vercel Queues 로 푸시를 나눠 보내야 합니다.

---

## Cloudflare 버전과 비교

같은 서비스를 Cloudflare(Workers + D1) 기준으로도 설계했습니다. 서비스 내용은 같고, 플랫폼 차이만 보이도록 ORM · 인증 · 스타일 · 테스트 도구는 같게 두었습니다.

| 영역 | Cloudflare 버전 | Vercel 버전 (이 저장소) |
|---|---|---|
| 실행 | Next.js → vinext → Workers | 순정 Next.js → Vercel Functions (Node.js) |
| DB | D1 (SQLite), 바인딩 | Neon Postgres, 연결 문자열 |
| 예약 작업 | Cron Trigger → `scheduled()` | Vercel Schedules → 보호된 HTTP 경로 |
| Web Push | Web Crypto 기반 라이브러리 | `web-push` (Node) |
| 배포 | GitHub Actions 가 마이그레이션 · 배포 | Vercel Git 연동, Actions 는 검사 · 스모크 |
| PR 프리뷰 | 선택 | PR 마다 앱 + DB 브랜치 자동 |
| 테스트 DB | `node:sqlite` | PGlite |

---

## 로컬에서 실행

```bash
npm install
npx vercel env pull .env.local   # 환경 변수 (이름 목록: .env.example)
                                  # + .env.development.local 에 Neon dev 브랜치 주소 (아래 주의)
npm run db:seed                   # 차종 · 정비 규칙 · 계절 시드 (멱등)
npm run dev                       # http://localhost:3000

npm run lint && npm run typecheck && npm test && npm run build
npm run e2e                       # Playwright (BASE_URL 기본 localhost:3000)
```

> [!IMPORTANT]
> `vercel env pull` 로 받은 `DATABASE_URL` 은 **운영 DB** 입니다. Neon 에서 main 을 분기한 `dev` 브랜치를 만들고, 그 주소(`DATABASE_URL` · `DATABASE_URL_UNPOOLED`)를 `.env.development.local` 에 넣어 주세요. `npm run dev` 와 `npm run db:seed` 는 이 파일을 `.env.local` 보다 먼저 읽어서, 로컬에서 만든 데이터가 운영에 들어가지 않습니다. ([트러블슈팅 4번](docs/TROUBLESHOOTING.md#4-로컬-개발-환경이-운영-db-를-가리킴))

---

## 문서

- [설계 문서 (Vercel 버전)](docs/superpowers/specs/2026-11-27-car-care-design-vercel.md) · [설계 문서 (Cloudflare 버전)](docs/superpowers/specs/2026-11-26-car-care-design.md)
- [구현 계획](docs/superpowers/plans/) (계획 1 ~ 9)
- [0주차 결과와 Vercel 주의할 점](docs/decisions/0001-week0-vercel.md)
- [트러블슈팅](docs/TROUBLESHOOTING.md)
