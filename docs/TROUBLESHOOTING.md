# 트러블슈팅: 마이카노트 (Vercel 버전)

Next.js 로 만든 정비 알림 서비스를 Vercel · Neon 에 올리면서 실제로 겪은 문제와 해결 방법을 정리한 문서입니다.
근거는 [0주차 결과](decisions/0001-week0-vercel.md)의 "주의할 점"과 `fix:` 커밋입니다.

- 구성: Next.js(App Router) → Vercel Functions(Node.js) → Neon Postgres(Drizzle) · Auth.js · Web Push · GitHub Actions

| # | 문제 | 원인 | 해결 |
|---|---|---|---|
| 1 | Vercel 프로젝트 · create-next-app 이 이름을 거부 | 이름에 대문자(`MyCars`, `My_Cars`)가 있음 | 프로젝트는 `mycar-note`, 앱은 임시 폴더에서 만들어 옮김 |
| 2 | 세션을 읽는 페이지를 Suspense 로 감싸야 함 | create-next-app 기본값이 `cacheComponents` 를 켬 | 설계(fetch revalidate)와 맞지 않아 끔 |
| 3 | `.env.example` 이 git 에서 빠짐 | `vercel link` 가 `.gitignore` 끝에 `.env*` 를 덧붙여 `!.env.example` 예외를 덮음 | 덧붙은 줄을 되돌림 (다시 link 하면 확인) |
| 4 | 로컬에서 운영 DB 에 데이터가 쌓일 뻔함 | Neon 연동은 Preview 만 브랜치를 나누고, Development 변수는 운영 DB 를 가리킴 | Neon `dev` 브랜치를 만들어 `.env.development.local` 에 넣음 |
| 5 | 프리뷰 배포에서 로그인이 안 됨 | 로그인 키(`AUTH_*`)가 Production 에만 있음 | 프리뷰는 로그인 없이 확인. 로컬은 `.env.development.local` 에 키를 직접 넣음 |
| 6 | 배포 뒤 스모크 테스트가 아예 실행되지 않음 | Vercel 의 `deployment_status` 이벤트가 기본으로 꺼짐 | Settings → Git 에서 이벤트를 켬 |
| 7 | 스모크가 401 로 실패 | 배포별 주소는 Standard Protection 으로 로그인이 필요 | 공개된 운영 도메인을 검사 |
| 8 | 깨진 배포도 스모크를 통과할 수 있음 | 운영 도메인이 아직 이전 배포를 가리키면 200 이 옴 | `/api/health` 가 커밋을 돌려주고, 이번 커밋이 될 때까지 기다린 뒤 검사 |
| 9 | 아무나 `/api/health?db=1` 로 Neon 을 깨울 수 있음 | DB 확인 경로에 보호가 없음 | `CRON_SECRET` Bearer 토큰이 없으면 401 |
| 10 | 테스트(vitest)에서 `web-push` 기본 import 가 비어 있음 | `web-push` 가 CommonJS 패키지 | 이름 import(`import { generateRequestDetails }`)로 바꿈 |
| 11 | Git Bash 에서 `vercel api /v9/...` 가 실패 | Git Bash 가 `/v9/...` 를 Windows 경로로 바꿈 | `MSYS_NO_PATHCONV=1` 을 붙여 실행 |
| 12 | 테스트 알림이 "보내는 중…" 에서 멈춤 | 네트워크 오류 · 로그인 만료(401) · 서버 오류를 처리하지 않음 | 실패하면 다시 시도 안내를 보여 줌 |
| 13 | 데모 상태로 로그인하면 실제 계정이 데모 사용자에 붙음 | Auth.js 는 로그인된 상태의 새 OAuth 로그인을 현재 사용자에 연결 | 로그인 버튼이 데모 세션과 쿠키를 먼저 지움 |
| 14 | `/api/auth/session` 응답에 세션 토큰 · 사용자 행 전체가 실림 | 어댑터가 준 객체를 그대로 돌려줌 | id · 이름 · 이메일 · 사진만 돌려줌 |
| 15 | 메뉴로 화면을 옮기면 오류 화면이 뜸 | React 19 가 커스텀 요소의 읽기 전용 프로퍼티 `state` 에 값을 넣으려다 TypeError | `state` 는 ref 로 속성(attribute)에 넣음 |
| 16 | 헤더 선택 상자가 화면 전환 도중 건너뜀 | 새 화면이 빨리 오면 상자가 미끄러지는 도중에 헤더가 새로 그려짐 | 떼어지기 직전 자리를 남기고, 새 헤더가 거기서 이어서 출발 |
| 17 | 최저가를 보여 줄 API 가 없음 | 네이버 쇼핑 검색 API 가 2026-07-31 에 종료, 대안은 셀러 가입 · 결제수단 필요 | 검색 링크 + 쇼핑인사이트 검색 추이로 바꿈 |
| 18 | 쇼핑인사이트 "지난달" 문구가 어긋날 수 있음 | 검색이 적은 달은 응답에서 빠짐 | 12개월이 다 차지 않으면 추이 카드를 숨김 |

---

## 1. 프로젝트 이름에 대문자를 쓸 수 없음

**증상**
Vercel 프로젝트 이름 `MyCars` 가 거부됐고, create-next-app 도 폴더 이름 `My_Cars` 의 대문자 때문에 앱을 만들지 않았습니다.

**원인**
두 도구 모두 npm 패키지 이름 규칙(소문자)을 따릅니다.

**해결**
Vercel 프로젝트는 `mycar-note` 로 만들었습니다. 앱은 임시 폴더에서 create-next-app 으로 만든 뒤 저장소로 옮겼습니다. 저장소 폴더 이름은 그대로 두었습니다.

## 2. `cacheComponents` 가 기본으로 켜져 있음

**증상**
`cacheComponents` 가 켜진 상태에서는 로그인 화면처럼 요청마다 세션을 읽는 페이지를 Suspense 로 감싸야 했습니다.

**원인**
create-next-app 기본 설정이 `cacheComponents` · `partialPrefetching` 을 켭니다. 설계에서는 외부 데이터 캐시를 `fetch` 의 `next.revalidate` 로 정했기 때문에 맞지 않았습니다.

**해결**
`next.config.ts` 에서 두 설정을 빼고, 그 이유를 주석으로 남겼습니다.

## 3. `vercel link` 가 `.gitignore` 를 고침

**증상**
`vercel link` 뒤에 `.env.example` 이 git 에 잡히지 않았습니다.

**원인**
`vercel link` 가 `.gitignore` 끝에 `.env*` 한 줄을 덧붙였습니다. 이 줄이 앞에 있던 `!.env.example` 예외를 덮어 버립니다.

**해결**
덧붙은 줄을 되돌렸습니다. 다시 link 할 때 확인하도록 결정 기록에 적어 두었습니다.

## 4. 로컬 개발 환경이 운영 DB 를 가리킴

**증상**
`vercel env pull` 로 받은 Development 변수의 `DATABASE_URL` 이 운영 DB(Neon main 브랜치)였습니다.

**원인**
Vercel 의 Neon 연동은 Preview 배포에만 DB 브랜치를 따로 만들어 줍니다. Development 는 운영과 같은 주소를 받습니다.

**해결**
Neon 에 `dev` 브랜치(main 에서 분기)를 만들고, 그 주소를 `.env.development.local` 에 넣었습니다. Next.js 는 이 파일을 `.env.local` 보다 먼저 읽습니다. 로컬에서 로그인하면 세션이 dev 브랜치에만 생기고 운영은 그대로인 것을 확인했습니다.

## 5. 프리뷰 배포에서 로그인이 안 됨

**증상**
PR 프리뷰 주소에서 카카오 · 구글 로그인이 되지 않았습니다.

**원인**
로그인 키(`AUTH_*`)를 Production 환경에만 넣었습니다.

**해결**
프리뷰는 로그인 없이 확인하는 용도로 두고 키를 넣지 않았습니다. 로컬은 `.env.development.local` 에 카카오 · 구글 키와 로컬 전용 `AUTH_SECRET` 을 넣고, 두 콘솔에 `http://localhost:3000/api/auth/callback/*` 를 등록했습니다.

## 6. 배포 뒤 스모크 테스트가 실행되지 않음

**증상**
운영 배포가 끝나도 `smoke.yml` 워크플로가 Actions 에 나타나지 않았습니다.

**원인**
`smoke.yml` 은 GitHub 의 `deployment_status` 이벤트로 시작합니다. 그런데 Vercel 은 이 이벤트를 기본으로 보내지 않습니다. 그래서 GitHub Deployment 자체가 생기지 않았습니다.

**해결**
Vercel Settings → Git → `deployment_status Events` 를 켰습니다. 2026-11-28 `d8359da` 운영 배포에서 Smoke 가 성공한 것을 Actions 실행 기록으로 확인했습니다. 프리뷰 배포 이벤트는 조건에서 걸러져 skipped 로 남는 것이 정상입니다.

## 7. 스모크가 401 로 실패

**증상**
스모크가 돌기 시작했지만 첫 요청부터 401 이 왔습니다.

**원인**
이벤트에 실려 오는 배포별 주소(`environment_url`)는 Deployment Protection(Standard Protection) 때문에 Vercel 로그인이 필요합니다. 공개된 것은 운영 도메인뿐입니다.

**해결**
배포별 주소 대신 운영 도메인을 검사합니다. 주소는 저장소 변수 `PROD_URL` 로 바꿀 수 있고, 없으면 기본 운영 도메인을 씁니다.

## 8. 깨진 배포가 스모크를 통과할 수 있음

**증상**
7번처럼 운영 도메인을 검사하자, 새 배포가 아직 반영되기 전에 검사하면 **이전 배포**가 200 을 돌려줘서 통과할 수 있다는 것을 코드 리뷰에서 발견했습니다.

**원인**
배포 완료 이벤트와 운영 도메인이 새 배포를 가리키는 시점 사이에 차이가 있습니다.

**해결**
`/api/health` 가 배포 커밋 앞 7자리(`VERCEL_GIT_COMMIT_SHA`)를 돌려주게 했습니다. 스모크는 이 값이 이번 배포 커밋과 같아질 때까지 10초 간격으로 최대 5분 기다리고, 끝내 바뀌지 않으면 실패합니다. 그 뒤에 curl 검사와 Playwright E2E 를 돌립니다.

```bash
# .github/workflows/smoke.yml 의 대기 단계
want="${COMMIT:0:7}"
for i in $(seq 1 30); do
  got=$(curl -fsS "$URL/api/health" | jq -r '.commit // empty' || true)
  [ "$got" = "$want" ] && exit 0
  sleep 10
done
exit 1
```

## 9. `/api/health?db=1` 로 누구나 DB 를 깨울 수 있음

**증상**
DB 응답 시간을 재려고 만든 `?db=1` 이 공개 경로라, 아무나 불러 잠든 Neon 을 계속 깨울 수 있었습니다.

**원인**
DB 확인 경로에 인증이 없었습니다.

**해결**
`?db=1` 은 `Authorization: Bearer <CRON_SECRET>` 이 있어야 DB 에 접속하고, 토큰이 없거나 틀리면 401 을 돌려줍니다. `?db=1` 이 없는 기본 요청은 DB 를 건드리지 않습니다.

## 10. 테스트에서 `web-push` 기본 import 가 비어 있음

**증상**
vitest 에서 `web-push` 를 기본(default) import 로 가져오면 값이 비어 있었습니다.

**원인**
`web-push` 는 CommonJS 패키지라 기본 import 가 ES 모듈처럼 맞춰지지 않습니다.

**해결**
필요한 함수만 이름 import 로 가져왔습니다. 발송은 `generateRequestDetails` 로 요청 내용만 만들고 `fetch` 로 보냅니다.

```ts
import { generateRequestDetails } from 'web-push'
```

## 11. Git Bash 에서 `vercel api` 경로가 바뀜

**증상**
Git Bash 에서 `vercel api /v9/...` 를 실행하면 API 경로가 아닌 엉뚱한 경로로 요청이 갔습니다.

**원인**
Git Bash(MSYS)가 `/` 로 시작하는 인자를 Windows 경로로 바꿉니다.

**해결**
변환을 끄고 실행했습니다.

```bash
MSYS_NO_PATHCONV=1 vercel api /v9/projects/mycar-note
```

## 12. 테스트 알림이 "보내는 중…" 에서 멈춤

**증상**
설정 화면에서 테스트 알림을 보낼 때 요청이 실패하면 버튼이 "보내는 중…" 에서 돌아오지 않았습니다.

**원인**
성공 응답만 처리하고 네트워크 오류 · 로그인 만료(401) · 서버 오류를 처리하지 않았습니다.

**해결**
`fetch` 실패(네트워크 오류)와 실패 응답을 모두 잡아 "테스트 알림을 보내지 못했어요" 안내로 바꿉니다. 처음에는 오류마다 문구를 나눴다가, 뒤의 코드 정리에서 하나로 합쳤습니다(`NotificationSections.tsx`).

## 13. 데모 상태로 로그인하면 실제 계정이 데모 사용자에 붙음

**증상**
데모 모드를 둘러보다가 카카오 · 구글로 로그인하면, 새 계정이 아니라 데모 사용자에 소셜 계정이 연결됐습니다.

**원인**
Auth.js 는 이미 로그인된 상태에서 새 OAuth 로그인이 오면 그 계정을 **현재 사용자에 연결**합니다. 데모 모드도 실제 세션 행과 쿠키로 만들었기 때문에, 데모 사용자가 "로그인된 사용자"로 취급됐습니다.

**해결**
로그인 버튼(Server Action)이 OAuth 로 넘어가기 전에, 쿠키의 세션이 데모면 그 세션 행과 쿠키를 먼저 지웁니다(`src/server/demo/session.ts`). 실제 계정의 세션은 지우지 않는 것을 PGlite 테스트로 확인합니다.

## 14. 세션 응답에 필요 없는 값이 실림

**증상**
13번을 고치다가 `/api/auth/session` 응답에 세션 토큰과 사용자 행 전체가 실려 있는 것을 발견했습니다.

**원인**
DB 어댑터가 준 사용자 객체를 그대로 세션 콜백에서 돌려줬습니다.

**해결**
세션 콜백에서 id · 이름 · 이메일 · 사진만 골라 돌려줍니다.

## 15. 메뉴로 화면을 옮기면 오류 화면이 뜸

**증상**
첫 화면은 정상인데, 헤더 메뉴로 다른 화면에 가면 오류 화면이 떴습니다. 새로고침하면 다시 정상이었습니다.

**원인**
헤더 알림함의 종 아이콘(lucian-icons 커스텀 요소)에 `state` 를 JSX 속성으로 넘겼습니다. React 19 는 등록된 커스텀 요소에 같은 이름의 프로퍼티가 있으면 속성 대신 **프로퍼티**로 값을 넣습니다. 그런데 이 아이콘의 `state` 는 읽기 전용이라 TypeError 가 났습니다. 첫 화면은 서버 HTML 이라 문제가 없고, 클라이언트 이동 때만 났습니다.

**해결**
`state` 는 JSX 로 넘기지 않고 ref 로 속성(attribute)에 넣습니다. 요소가 등록되기 전후 모두 동작합니다.

```tsx
bell.current?.setAttribute('state', unread ? 'unread' : 'idle')
```

## 16. 헤더 선택 상자가 화면 전환 도중 건너뜀

**증상**
헤더 메뉴를 누르면 선택 상자가 다음 메뉴로 미끄러지는데, 운영에서는 중간에 한 번에 건너뛰었습니다.

**원인**
운영은 새 화면이 빨리 와서, 상자가 미끄러지는 도중에 헤더가 새로 그려졌습니다. 새 헤더는 이전 메뉴 자리에서 다시 출발해 남은 거리를 건너뛰었습니다.

**해결**
헤더가 떼어지기 직전 상자의 실제 자리를 남겨 두고, 새 헤더는 1초 안이면 그 자리에서 이어서 출발합니다. 새 화면에서는 그리기 전에 상자 자리를 먼저 잡습니다.

## 17. 네이버 쇼핑 검색 API 종료

**증상**
설계대로 차량용품 최저가를 네이버 쇼핑 검색 API 로 보여 주려 했는데, 이미 종료된 API 였습니다.

**원인**
네이버 쇼핑 검색 API 가 2026-07-31 에 끝났습니다. 대안으로 본 11번가 · NAVER API HUB 는 셀러 가입이나 결제수단이 필요했습니다.

**해결**
가격을 직접 보여 주는 대신 쇼핑몰 **검색 링크**와 네이버 데이터랩 **쇼핑인사이트 검색 추이**로 바꿨습니다. 외부 데이터가 없어도 화면이 깨지지 않게, 실패하면 검색 링크만 보여 주는 길을 같이 만들었습니다.

## 18. 쇼핑인사이트 "지난달" 문구가 어긋남

**증상**
검색 추이 카드의 "지난달(○월)은 1년 평균보다 ○% 많이 찾았어요" 문구가 실제 지난달이 아닌 달을 가리킬 수 있었습니다.

**원인**
쇼핑인사이트는 검색이 적은 달을 응답에서 빼고 돌려줍니다. 그래서 응답의 마지막 달이 지난달이라는 가정이 어긋납니다.

**해결**
12개월이 다 차지 않으면 추이 카드를 숨깁니다. 자동차용품 분야 코드(`50000055`)는 실제 호출로 확인했습니다.
