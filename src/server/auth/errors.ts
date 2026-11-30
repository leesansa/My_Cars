// 인증 오류. next-auth 를 불러오지 않는 가벼운 파일이라 route 공용 도구(http.ts)와 테스트가 바로 쓸 수 있다
export class UnauthorizedError extends Error {
  constructor() {
    super('로그인이 필요합니다')
    this.name = 'UnauthorizedError'
  }
}
