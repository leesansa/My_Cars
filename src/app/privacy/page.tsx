// 개인정보 처리 안내 (설계 12장). Figma 에 없는 화면이라 사용자 결정으로 단순 텍스트 페이지. 로그인 없이 볼 수 있다
import type { Metadata } from 'next'
import Link from 'next/link'
import { AppHeader } from '@/components/common/AppHeader'
import { SiteFooter } from '@/components/common/SiteFooter'

export const metadata: Metadata = { title: '개인정보 처리 안내 | 마이카노트' }

export default function PrivacyPage() {
  return (
    <div className="privacy">
      <AppHeader />
      <main className="privacy__main page">
        <Link className="maintenance__back" href="/settings"><span className="icon icon--arrow-left" />설정</Link>
        <h1 className="privacy__title">개인정보 처리 안내</h1>
        <p className="privacy__lead">마이카노트는 정비 시기를 계산하고 알려 드리는 데 필요한 정보만 저장해요.</p>

        <section className="privacy__section">
          <h2>저장하는 정보</h2>
          <ul>
            <li>소셜 로그인(카카오 · 구글)이 알려 주는 이름 · 이메일 · 프로필 사진 주소</li>
            <li>차량 정보: 제조사 · 모델 · 연식 · 연료 · 별명, 일 평균 주행거리</li>
            <li>직접 입력한 정비 기록(날짜 · 주행거리 · 비용 · 메모)과 계기판 주행거리</li>
            <li>계절 점검 체크, 알림함 내용, 알림 설정</li>
            <li>기기 알림을 켠 경우: 브라우저가 만든 푸시 구독 정보와 브라우저 종류(user-agent)</li>
          </ul>
        </section>

        <section className="privacy__section">
          <h2>저장하지 않는 정보</h2>
          <ul>
            <li>위치: 주변 정비소 지도는 브라우저에서만 위치를 쓰고 서버에 저장하지 않아요.</li>
            <li>비밀번호: 로그인은 카카오 · 구글에서 하고, 비밀번호는 받지 않아요.</li>
          </ul>
        </section>

        <section className="privacy__section">
          <h2>저장 위치</h2>
          <p>데이터는 Neon(PostgreSQL) 싱가포르 리전에, 서비스는 Vercel 싱가포르 리전에서 운영해요.</p>
        </section>

        <section className="privacy__section">
          <h2>보관과 삭제</h2>
          <p>회원 탈퇴를 하면 계정과 차량 · 정비 · 계기판 기록, 알림함, 기기 구독, 알림 설정을 바로 모두 삭제해요. 탈퇴는 설정 → 계정 → 회원 탈퇴에서 할 수 있어요.</p>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
