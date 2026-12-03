# 마이카노트 (MyCar Note)

내 차와 주행 습관을 등록하면 **소모품 교체 시기를 계산해 미리 알려 주는** 정비 알림 서비스입니다. 포트폴리오 프로젝트입니다.

**▶ 데모: https://mycar-note.vercel.app** — "데모로 둘러보기"를 누르면 로그인 없이 예시 차량(데모 K5)으로 모든 화면을 볼 수 있습니다. 데모에서는 아무것도 저장되지 않습니다.

| 대시보드 (데스크톱) | 정비 상세 · 알림함 (모바일) |
|---|---|
| ![대시보드](docs/images/dashboard-desktop.png) | <img src="docs/images/detail-mobile.png" width="200" alt="정비 상세"> <img src="docs/images/inbox-mobile.png" width="200" alt="알림함"> |
| ![주변 정비소 지도](docs/images/map-desktop.png) | <img src="docs/images/dashboard-mobile.png" width="200" alt="모바일 대시보드"> |

## 무엇을 하나

- **정비 시기 계산:** 마지막 정비와 주행 습관으로 오늘의 주행거리를 추정합니다. 항목마다 "거리 기준 · 기간 기준 중 먼저 오는 날"을 교체 예정일로 계산합니다(엔진오일 · 브레이크액 · 타이어 등 15개 항목 중 연료에 맞는 것).
- **상태와 알림:** 양호 · 곧 교체 · 교체 필요 · 정보 없음 상태를 보여 줍니다. 곧 교체 · 교체 필요 · 계절 점검을 매일 아침 웹 푸시와 알림함으로 알립니다.
- **보정:** 계기판 실측값이 쌓이면 실제 일 평균 주행거리를 계산하고, 설정값과 차이가 크면 바꾸자고 제안합니다.
- **연결:** 항목 상세에서 근처 정비소 지도(카카오맵), 부품 최저가 검색 링크, 차량 소식(구글 뉴스 RSS 기사 목록)으로 이어집니다.

## 아키텍처

```mermaid
flowchart LR
  subgraph Browser[브라우저 / PWA]
    UI[Next.js 화면]
    SW[서비스 워커<br/>푸시 수신]
    KM[카카오맵 SDK]
  end
  subgraph Vercel[Vercel Functions · Node.js]
    RSC[서버 컴포넌트<br/>+ Server Actions]
    API[Route Handlers<br/>auth · push · run-daily · health]
    DOM[lib/domain<br/>순수 계산]
  end
  DB[(Neon Postgres<br/>운영 main · PR 마다 DB 브랜치)]
  PUSH[푸시 서비스<br/>FCM · Mozilla · Apple]
  SCH[Vercel Schedules<br/>매일 09:00 KST]

  UI --> RSC
  UI --> API
  RSC --> DOM
  API --> DOM
  RSC --> DB
  API --> DB
  API --> PUSH --> SW
  SCH -- Bearer CRON_SECRET --> API
  KM --> Kakao[카카오 로컬 API]
```

```mermaid
flowchart LR
  PR[Pull Request] --> CI[GitHub Actions<br/>lint · typecheck · test · build]
  PR --> PV[Vercel 프리뷰<br/>+ Neon 프리뷰 DB 브랜치]
  CI -- 필수 통과 --> MAIN[main 병합]
  MAIN --> PROD[Vercel 운영 빌드<br/>마이그레이션 → 시드 → next build]
  PROD -- deployment_status --> SMOKE[Smoke<br/>/ · /api/health · E2E]
```

| 영역 | 사용 기술 |
|---|---|
| 앱 | Next.js 16 App Router (서버 컴포넌트 · Server Actions), React 19, 순수 CSS (토큰 + `화면__요소` 클래스) |
| DB | Neon Postgres + Drizzle ORM, 마이그레이션은 Vercel 빌드 단계에서 |
| 인증 | Auth.js (카카오 · Google, database 세션) |
| 알림 | Web Push (`web-push`, VAPID) + Vercel Schedules |
| 테스트 | Vitest + PGlite (WASM Postgres, 같은 마이그레이션 SQL), Playwright E2E |

## 핵심 로직

계산은 모두 [`src/lib/domain`](src/lib/domain) 의 순수 함수입니다. DB · 네트워크 · 현재 시각에 의존하지 않고, 오늘 날짜는 인자로 받습니다.

1. **주행거리 추정** ([`odometer.ts`](src/lib/domain/odometer.ts)): 최신 실측(없으면 정비 기록)에 경과 일수 × 일 평균을 더합니다. 실측값은 줄어들 수 없습니다.
2. **규칙 엔진** ([`rules.ts`](src/lib/domain/rules.ts)): 연료별 규칙(거리 · 기간 주기)으로 다음 교체 거리 · 날짜, 남은 거리 · 기간, 진행률, 상태를 계산합니다. 기록이 없는 항목은 "추정 기준"으로 표시합니다.
3. **보정** ([`calibration.ts`](src/lib/domain/calibration.ts)): 180일 안의 실측 두 개(간격 14일 이상)로 실제 일 평균을 구해, 설정값과 20% 이상 다르면 제안합니다.
4. **알림 후보 · dedupe** ([`alerts.ts`](src/lib/domain/alerts.ts)):
   - 곧 교체는 한 번만 보냅니다.
   - 교체 필요는 14일 간격으로, 주기당 최대 3번 보냅니다.
   - 정비를 기록하면 다시 보낼 수 있습니다.
   - `dedupe_key` 의 유니크 제약으로 같은 날 작업이 두 번 돌아도 알림은 한 번만 갑니다.
5. **KST 날짜** ([`dates.ts`](src/lib/domain/dates.ts)): 서버는 UTC 라서 "오늘"을 항상 한국 시간으로 바꿔 계산합니다.

테스트는 Vitest 296개입니다(도메인 단위 + PGlite 로 실제 SQL 까지 도는 서버 통합 테스트). E2E 는 데모 흐름 하나를 모바일 · 데스크톱에서 확인합니다([`e2e/demo.spec.ts`](e2e/demo.spec.ts)).

## 기술적으로 고민한 점

- **중복 실행에 안전한 일일 작업:** Vercel Schedules 는 같은 작업을 두 번 부르거나 늦게 부를 수 있습니다. 그래서 알림마다 `dedupe_key` 를 만들어 유니크 제약으로 막고, 데모 데이터는 한 트랜잭션 안에서 "지우고 다시 만들기"로 재생성합니다. 같은 날 두 번 호출해도 결과가 같다는 것을 테스트로 확인합니다.
- **빌드 단계 마이그레이션과 추가형 규칙:** `vercel-build` 가 마이그레이션 → 시드 → 빌드 순으로 돕니다. 빌드가 실패해도 DB 가 앞서 있을 수 있고 Instant Rollback 은 코드만 되돌리므로, 마이그레이션은 테이블 · nullable 컬럼 추가만 씁니다.
- **PR 마다 생기는 DB 브랜치:** Neon 연동이 PR 마다 운영 DB 의 복사본 브랜치를 만듭니다. 무료 플랜은 브랜치가 10개까지라 병합 뒤 지워야 합니다(한도에 걸려 프리뷰가 실패한 적이 있습니다).
- **서버리스와 DB 연결:** 앱 쿼리는 풀링 연결(`DATABASE_URL`), 마이그레이션은 직접 연결을 씁니다. 랜딩은 DB 를 읽지 않는 정적 페이지라 Neon 콜드 스타트의 영향을 받지 않습니다.
- **데모 모드:** 고정 데모 사용자에게 Auth.js 와 같은 형식의 database 세션을 만들어 주므로 화면 코드는 그대로입니다. 쓰기는 `requireWriter()` 한 곳에서 막습니다. 데모 테스트 푸시는 구독을 저장하지 않고, 기기마다 10분에 1번만 보냅니다(endpoint 는 해시로만 저장).
- **외부 API 종료에 맞춘 결정:** 설계 때 쓰려던 네이버 쇼핑 검색 API 가 2026-07-31 에 끝났습니다. 대안(11번가 · NAVER API HUB)도 셀러 가입이나 결제수단이 필요해서, 최저가는 쇼핑몰 · 포털 검색 링크로 바꿨습니다. 소식은 키가 필요 없는 구글 뉴스 검색 RSS 로 실제 기사 목록을 보여 주고(30분 캐시), 받지 못하면 포털 검색 링크로 대신합니다.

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

설계 문서: [Vercel 버전](docs/superpowers/specs/2026-11-27-car-care-design-vercel.md) · [Cloudflare 버전](docs/superpowers/specs/2026-11-26-car-care-design.md)

## 로컬에서 실행

```bash
npm install
npx vercel env pull .env.local   # 환경 변수 (이름 목록: .env.example)
npm run db:seed                   # 차종 · 정비 규칙 · 계절 시드 (멱등)
npm run dev                       # http://localhost:3000

npm run lint && npm run typecheck && npm test && npm run build
npm run e2e                       # Playwright (BASE_URL 기본 localhost:3000)
```

## 참고와 한계

- **정비 주기는 일반적인 참고값입니다.** 규칙 값은 일반적인 권장 주기를 정리한 초안입니다([`maintenance.ts`](src/server/db/seeds/maintenance.ts)). 제조사 · 모델별 수치가 아닙니다. 차량 설명서와 다를 수 있다고 화면에 적어 두었습니다.
- 지도 · 장소 검색은 카카오맵 JavaScript SDK(브라우저에서 호출, 도메인 제한 키)를 씁니다.
- Vercel Hobby 플랜(비상업)이라 예약 작업 시각에 최대 15분 오차가 있습니다.
- 다음 단계:
  - OBD 연동으로 실제 주행거리 받기
  - 사용자가 늘면 Vercel Queues 로 푸시를 나눠 보내기
  - 제조사 · 모델별 정밀 규칙
