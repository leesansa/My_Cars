// 로그인 (Figma 6:89): 카카오 · Google, 로그인 없이 "데모로 둘러보기".
// 이미 로그인했으면 대시보드로 (데모 세션은 진짜 로그인을 할 수 있게 그대로 보여 준다)
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { DemoButton } from '@/components/common/DemoButton'
import { cookies } from 'next/headers'
import { auth, signIn } from '@/server/auth/config'
import { getDb } from '@/server/db/client'
import { deleteDemoSession, sessionCookieName } from '@/server/demo/session'
import { isDemoUser } from '@/server/demo/user'

export const metadata: Metadata = { title: '로그인 | 마이카노트' }

// 데모 세션인 채로 로그인하면 실제 계정이 데모 사용자에 연결되므로(deleteDemoSession 설명) 먼저 끊는다
async function leaveDemo() {
  const jar = await cookies()
  for (const name of [sessionCookieName(true), sessionCookieName(false)]) {
    const token = jar.get(name)?.value
    if (!token) continue
    await deleteDemoSession(getDb(), token)
    jar.delete(name)
  }
}

function Provider({ id, className, icon, label }: { id: 'kakao' | 'google'; className: string; icon: string; label: string }) {
  return (
    <form action={async () => {
      'use server'
      await leaveDemo()
      await signIn(id, { redirectTo: '/dashboard' })
    }}>
      <button type="submit" className={`login__provider ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={icon} alt="" width={18} height={18} />
        {label}
      </button>
    </form>
  )
}

export default async function LoginPage() {
  const userId = (await auth())?.user?.id
  if (userId && !isDemoUser(userId)) redirect('/dashboard')

  return (
    <div className="login">
      <header className="login__header">
        <Link className="app-header__brand" href="/"><span className="app-header__mark"><span className="icon icon--brand" /></span>마이카노트</Link>
        <Link className="login__home" href="/"><span className="icon icon--arrow-left" />메인으로</Link>
      </header>
      <main className="login__main">
        <div className="login__panel">
          <section className="login__intro" aria-hidden="true">
            <span className="login__intro-icon"><span className="icon icon--car" /></span>
            <h2 className="login__intro-title">내 차에 맞춘 정비를<br />시작하세요.</h2>
            <p className="login__intro-text">차량과 주행 습관을 등록하면<br />다음 정비 시기를 미리 알려드려요.</p>
            <p className="login__intro-toast">
              <span className="login__intro-bell"><span className="icon icon--bell" /></span>
              <span><small>정비 알림 예시</small><b>엔진오일 교체까지 약 525km 남았어요</b></span>
            </p>
          </section>
          <section className="login__box" aria-labelledby="login-title">
            <span className="login__box-icon"><span className="icon icon--user" /></span>
            <h1 className="login__title" id="login-title">마이카노트 로그인</h1>
            <p className="login__lead">처음이라면 로그인 후<br />내 차를 등록할 수 있어요.</p>
            <div className="login__providers">
              <Provider id="kakao" className="is-kakao" icon="/icons/brand/kakao.svg" label="카카오 로그인" />
              <Provider id="google" className="is-google" icon="/icons/brand/google.svg" label="Google 계정으로 로그인" />
            </div>
            <div className="login__demo">
              <p>로그인 없이 먼저 써보고 싶으신가요?</p>
              <DemoButton className="login__demo-button">데모로 둘러보기<span className="icon icon--arrow-right" /></DemoButton>
            </div>
          </section>
        </div>
      </main>
      <footer className="login__footer">
        <p>© 2026 MyCar Note</p>
        <Link href="/privacy">개인정보 처리 안내</Link>
      </footer>
    </div>
  )
}
