// 데모 사용자 (설계 4.4). id 가 고정이라 DB 를 읽지 않고 데모인지 알 수 있다
export const DEMO_USER_ID = 'demo-user'
export const isDemoUser = (userId: string) => userId === DEMO_USER_ID
