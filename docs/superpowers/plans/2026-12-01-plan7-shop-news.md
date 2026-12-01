# 계획 7: 차량용품 최저가 · 차량 소식 Implementation Plan

**Goal:** 설계 4주차 연결 기능(기능 타 · 파). `/shop` 에서 네이버 쇼핑 검색으로 차량용품을 낮은 가격순으로, `/news` 에서 네이버 뉴스 검색으로 내 차 소식 · 신차 출시 · 자동차 일반 기사를 보여 준다. 정비 항목 상세에서 "○○ 최저가 보기"로 들어오면 항목의 쇼핑 키워드 + 차종으로 바로 검색한다.

**Architecture:** 네이버 검색 API 는 Client Secret 을 지켜야 해서 **서버에서만** 부른다(설계 11.1). 화면은 서버 컴포넌트가 주소의 `?q=` 로 검색해 그려서 별도 `/api/shop` · `/api/news` 경로는 두지 않는다(같은 서버 함수를 페이지가 직접 부름 — 설계의 "서버 프록시"를 페이지 렌더가 대신). 검색어는 50자로 자른다. 캐시는 검색어 단위로 쇼핑 1시간 · 뉴스 30분, **실패 응답은 캐시하지 않는다**(설계 11.3). 응답은 zod 로 필요한 칸만 꺼내고 HTML 태그 · 엔티티를 지운다(설계 11.2).

**범위 밖:** 데모 모드, 랜딩, README(4주차 나머지).

**디자인 (Figma, `design/mycar.fig`):**
- 최저가 `22:89`: 낮은 가격순 결과 `22:90`, 로딩 `22:457`, 결과 없음 `22:684`, 실패 `22:884`
- 소식 `23:89`: 내 차 소식 `23:90`, 신차 출시 `23:426`, 자동차 일반 `23:732`, 로딩 `23:1060`, 결과 없음 `23:1282`, 실패 `23:1500`
- 상세 화면의 "최저가 보기" 카드 `10:237`(계획 6 의 "근처 정비소 보기" 옆)

**사람이 할 일 (네이버 개발자 센터, 계정 로그인 필요 — 화면 보며 한 단계씩 안내):**
1. 애플리케이션 등록 → 사용 API "검색" 선택 → 비로그인 오픈 API 서비스 환경에 웹 `https://mycar-note.vercel.app`, `http://localhost:3000`
2. 발급된 Client ID · Client Secret 을 `NAVER_CLIENT_ID` · `NAVER_CLIENT_SECRET` 으로: 로컬 `.env.development.local`, Vercel Production · Preview(Sensitive). 값은 사용자가 직접 넣는다(이름은 `.env.example` 에 이미 있음).

---

### Task 1: 네이버 응답 정리 (순수)

**Files:** Create `src/lib/naver/clean.ts`(+test).
- `cleanText(s)`: `<b>` 등 태그 제거, `&quot; &amp; &lt; &gt; &#39; &apos;` 등 엔티티 복원, 공백 정리.
- `toShopItems(json)`: zod 로 `items[]` 의 `title, link, image, lprice, mallName` → `{ title, url, image, price: '12,400원', mall }`, 가격 오름차순.
- `toNewsItems(json)`: `title, description, originallink|link, pubDate` → `{ title, summary, url, date: '11/26' (KST), source }`(언론사는 원문 링크 도메인으로).
- `shopQuery({ keyword, model })`: "아반떼 CN7 엔진오일", `newsQuery(tab, model)`: 내 차 소식 = 모델명, 신차 출시 = "신차 출시", 자동차 일반 = "자동차". 50자 자르기.

### Task 2: 네이버 검색 서버 함수

**Files:** Create `src/server/naver/search.ts`(+test, fetch 가짜로).
- `searchShop(q)`, `searchNews(q)`: `https://openapi.naver.com/v1/search/{shop|news}.json?query=…&display=…&sort=asc|date`, 헤더 `X-Naver-Client-Id/Secret`, `next: { revalidate: 3600 | 1800 }`. 키가 없거나 실패(비 2xx · 네트워크 · 형식 오류)면 `{ ok: false }` 를 돌려 화면이 실패 상태를 그린다. 실패가 캐시되지 않는지 구현 때 확인하고, 캐시되면 실패 때 `cache: 'no-store'` 로 다시 받는 방식으로 바꾼다.

### Task 3: 최저가 화면 `/shop` + 상세 연결

**Files:** Create `src/app/shop/page.tsx` · `loading.tsx`, `src/components/shop/*`, `src/styles/shop.css`. Modify `src/server/maintenance/queries.ts` · `src/types`(shopKeyword), `PlaceLinks`(최저가 카드 추가), `navigation.ts`(최저가), `layout.tsx`, `responsive.css`.
- 검색창 + 낮은 가격순 카드 목록(이미지 · 상품명 · 판매처 · 가격 · "상품 보기"), 안내 "가격은 네이버 쇼핑 검색 결과 기준이며 실제와 다를 수 있어요." 상세에서 오면(`?item=`) 항목 이름 배지와 "엔진오일 정비 항목과 등록한 차종을 검색어에 넣었어요."
- 로딩 · 결과 없음 · 실패 상태(Figma).

### Task 4: 차량 소식 화면 `/news`

**Files:** Create `src/app/news/page.tsx` · `loading.tsx`, `src/components/news/*`, `src/styles/news.css`. Modify `navigation.ts`(소식), `layout.tsx`, `responsive.css`.
- 탭(내 차 소식 · 신차 출시 · 자동차 일반) + 검색창, 최신순 기사(제목 · 요약 · 언론사 · 날짜 · "원문 보기"). 차가 없으면 내 차 소식 탭에 "차량을 등록하면 …" 안내 + "내 차 등록".
- 로딩 · 결과 없음 · 실패 상태(Figma).

### 마무리
- `npm run lint && npm run typecheck && npm test && npm run build`, 1440 · 390 확인(키를 넣은 뒤 로컬에서 실제 검색, 키 없을 때 실패 화면).
- 커밋: `feat: 네이버 검색 응답 정리`, `feat: 네이버 검색 서버 함수`, `feat: 차량용품 최저가 (Figma 디자인)`, `feat: 차량 소식 (Figma 디자인)`.
- 병합 뒤 Neon `preview/feat/plan7-shop-news` 를 지운다.
