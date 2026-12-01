# 계획 7: 차량용품 최저가 · 차량 소식 Implementation Plan

**Goal:** 설계 4주차 연결 기능(기능 타 · 파). `/shop` 에서 차량용품을 낮은 가격순으로, `/news` 에서 내 차 소식 · 신차 출시 · 자동차 일반 기사를 보여 준다. 정비 항목 상세에서 "○○ 최저가 보기"로 들어오면 항목의 쇼핑 키워드 + 차종으로 바로 검색한다.

**설계와 달라진 점 (2026-12-01 사용자 결정):**
- 네이버 검색 API 의 **쇼핑 검색은 2026-07-31 에 대체 없이 종료**됐다(검색 · 책 · 전문자료 종료, 나머지 검색은 NAVER API HUB 로 이관). → 최저가는 **11번가 OpenAPI 상품검색**(`apiCode=ProductSearch`, `sortCd=L` 낮은 가격순)으로 바꾼다. 11번가 상품만 나오므로 화면 문구는 "11번가 검색 결과 기준"으로 바꾼다.
- 뉴스 검색은 **NAVER API HUB**(네이버 클라우드 플랫폼)로 옮겨졌다. 개발자 센터 신규 앱 등록은 2026-07-31 에 막혔다. 주소 `https://naverapihub.apigw.ntruss.com/search/v1/news`, 헤더 `X-NCP-APIGW-API-KEY-ID` · `X-NCP-APIGW-API-KEY`, `format=json`. 응답 칸(`items` 의 title · description · originallink · link · pubDate)은 그대로.
- 설계의 `/api/shop` · `/api/news` 경로 대신 페이지(서버 컴포넌트)가 서버 함수를 직접 부른다. 키는 서버에만 있다.

**Architecture:** 외부 호출은 `src/server/external/` 의 서버 함수만(키 보호). 응답 정리(11번가 XML · EUC-KR 해독, 네이버 HTML 태그 · 엔티티 제거)는 `src/lib/` 의 순수 함수로 테스트. 캐시는 검색어 단위로 쇼핑 1시간 · 뉴스 30분, **실패는 캐시하지 않는다**(설계 11.3). 검색어는 50자로 자른다(설계 12장).

**범위 밖:** 데모 모드, 랜딩, README.

**디자인 (Figma, `design/mycar.fig`):**
- 최저가 `22:89`: 낮은 가격순 결과 `22:90`, 로딩 `22:457`, 결과 없음 `22:684`, 실패 `22:884`
- 소식 `23:89`: 내 차 소식 `23:90`, 신차 출시 `23:426`, 자동차 일반 `23:732`, 로딩 `23:1060`, 결과 없음 `23:1282`, 실패 `23:1500`
- 상세 화면의 "최저가 보기" 카드 `10:237`(계획 6 의 "근처 정비소 보기" 옆)

**사람이 할 일 (계정 로그인 필요 — 화면 보며 한 단계씩 안내, 키 값은 사용자가 직접 입력):**
1. 11번가 OpenAPI 센터(openapi.11st.co.kr) 로그인 → API 신청 → 발급된 키를 `ELEVENST_API_KEY` 로. **키 유효기간 180일**(2026-06-30 정책) → 만료 전에 재발급해야 한다(README · 메모에 적는다).
2. 네이버 클라우드 플랫폼 콘솔 → Application Service → NAVER API HUB → 앱 등록, 검색(뉴스) API 선택 → 앱의 Client ID · Secret 을 `NAVER_CLIENT_ID` · `NAVER_CLIENT_SECRET` 으로(이름은 `.env.example` 에 이미 있음). NCP 가입 때 결제수단 등록을 요구할 수 있다(지금은 임시 무료).
3. 둘 다 로컬 `.env.development.local` 과 Vercel Production · Preview(Sensitive).

---

### Task 1: 외부 응답 정리 (순수)

**Files:** Create `src/lib/external/shop.ts` · `news.ts`(+test).
- `parseElevenSt(xml)`: `<Product>` 마다 `ProductName · SalePrice(없으면 ProductPrice) · ProductImage · DetailPageUrl · Seller` (CDATA 포함) → `{ title, url, image, price: '12,400원', priceValue, mall }`, 가격 오름차순. 형식이 틀리면 null.
- `shopQuery({ keyword, model })`: "아반떼 CN7 엔진오일", 50자.
- `cleanText(s)`: 태그 제거 + 엔티티 복원. `toNewsItems(json)`: zod 로 items → `{ title, summary, url, date: '11/26'(KST), source(원문 도메인) }`.
- `newsQuery(tab, model)`: 내 차 소식 = 모델명, 신차 출시 = "신차 출시", 자동차 일반 = "자동차".

### Task 2: 외부 검색 서버 함수

**Files:** Create `src/server/external/elevenst.ts` · `naver-news.ts`(+test, fetch 가짜로).
- `searchShop(q)`: `https://openapi.11st.co.kr/openapi/OpenApiService.tmall?key=…&apiCode=ProductSearch&keyword=…&pageNum=1&pageSize=20&sortCd=L`, 응답 바이트를 EUC-KR 로 해독 → `parseElevenSt`.
- `searchNews(q)`: API HUB 뉴스, `display=20&sort=date&format=json`.
- 둘 다 `{ ok: true, items } | { ok: false }`. 키 없음 · 비 2xx · 네트워크 · 형식 오류는 ok: false. `next: { revalidate }` 로 캐시하고, 실패가 캐시되는지 확인해 그렇다면 실패 응답은 캐시에서 빼는 방식으로.

### Task 3: 최저가 화면 `/shop` + 상세 연결

**Files:** Create `src/app/shop/page.tsx` · `loading.tsx`, `src/components/shop/*`, `src/styles/shop.css`. Modify `src/server/maintenance/queries.ts` · `src/types`(shopKeyword), `PlaceLinks`(최저가 카드), `navigation.ts`(최저가), `layout.tsx`, `responsive.css`, `.env.example`(`ELEVENST_API_KEY`).
- 검색창 + 낮은 가격순 카드(이미지 · 상품명 · 판매처 · 가격 · "상품 보기"), 안내 "가격은 11번가 검색 결과 기준이며 실제 판매가와 다를 수 있어요. 구매 전 차량 설명서에서 규격과 용량을 확인하세요." 상세에서 오면(`?item=`) 항목 배지와 "○○ 정비 항목과 등록한 차종을 검색어에 넣었어요."
- 로딩 · 결과 없음 · 실패 상태(Figma).

### Task 4: 차량 소식 화면 `/news`

**Files:** Create `src/app/news/page.tsx` · `loading.tsx`, `src/components/news/*`, `src/styles/news.css`. Modify `navigation.ts`(소식), `layout.tsx`, `responsive.css`.
- 탭(내 차 소식 · 신차 출시 · 자동차 일반) + 검색창, 최신순 기사(제목 · 요약 · 언론사 · 날짜 · "원문 보기"). 차가 없으면 내 차 소식 탭에 "차량을 등록하면 …" + "내 차 등록".
- 로딩 · 결과 없음 · 실패 상태(Figma).

### 마무리
- `npm run lint && npm run typecheck && npm test && npm run build`, 1440 · 390 확인(키를 넣은 뒤 로컬 실제 검색, 키 없을 때 실패 화면).
- 커밋: `feat: 11번가 · 네이버 뉴스 응답 정리`, `feat: 최저가 · 뉴스 검색 서버 함수`, `feat: 차량용품 최저가 (Figma 디자인)`, `feat: 차량 소식 (Figma 디자인)`.
- 병합 뒤 Neon `preview/feat/plan7-shop-news` 를 지운다.
