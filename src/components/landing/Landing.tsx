// 랜딩 (Figma 3:88 데스크톱 · 3:179 모바일). DB 를 읽지 않는 정적 화면이라 미리보기 숫자는 예시 값
import Link from 'next/link'
import { DemoButton } from '@/components/common/DemoButton'
import { StatusBadge } from '@/components/common/StatusBadge'

const FEATURES = [
  { icon: 'gauge', title: '주행거리 자동 추정', text: '계기판 기록과 평소 주행거리를 바탕으로 오늘의 주행거리를 추정해요.' },
  { icon: 'calendar', title: '내 차에 맞는 정비 시기', text: '차량 정보와 정비 이력으로 교체 항목과 예상 시기를 계산해요.' },
  { icon: 'bell', title: '정비 시기 알림', text: '교체 시기가 다가오면 브라우저 알림으로 미리 알려드려요.' },
]

export function LandingHeader() {
  return (
    <header className="landing__header">
      <div className="landing__header-inner">
        <Link className="app-header__brand" href="/"><span className="app-header__mark"><span className="icon icon--brand" /></span>마이카노트</Link>
        <Link className="landing__login" href="/login">로그인</Link>
      </div>
    </header>
  )
}

export function LandingHero() {
  return (
    <section className="landing__hero" aria-labelledby="landing-title">
      <div className="landing__intro">
        <p className="landing__eyebrow">내 차 맞춤 정비 알림</p>
        <h1 className="landing__title" id="landing-title">내 차 정비 시기,<br /><span>미리 알려드려요.</span></h1>
        <p className="landing__lead">차량과 주행 습관을 등록하면 정비 시기를 계산하고,<br className="landing__br" /> 교체가 가까워질 때 알려드려요.</p>
        <div className="landing__actions">
          <Link className="landing__primary" href="/login">내 차 등록하기<span className="icon icon--arrow-right" /></Link>
          <DemoButton className="landing__secondary" />
        </div>
        <p className="landing__note">로그인 없이 데모를 볼 수 있어요.</p>
      </div>

      <div className="landing__preview" aria-label="정비 현황 미리보기 (예시 화면)">
        <div className="landing__card">
          <div className="landing__card-head">
            <b>정비 현황 미리보기</b>
            <span className="landing__tag">예시 화면</span>
          </div>
          <div className="landing__car">
            <span className="landing__car-icon"><span className="icon icon--car" /></span>
            <span className="landing__car-name"><b>내 아반떼</b><small>CN7 · 2021 · 가솔린</small></span>
            <span className="landing__car-km"><b>42,775 km</b><small>추정 · 11/1 실측 기준</small></span>
          </div>
          <ul className="landing__rows">
            <li><span><b>브레이크액</b><small>교체 주기 24개월 경과</small></span><StatusBadge status="OVERDUE" /></li>
            <li><span><b>엔진오일</b><small>약 525km 남음 · 12/1 예상</small></span><StatusBadge status="DUE_SOON" /></li>
          </ul>
          <p className="landing__card-note">정비 주기는 참고용이며 차량 설명서와 다를 수 있어요.</p>
        </div>
        <p className="landing__toast"><span className="icon icon--bell" />엔진오일 교체 시기가 다가와요</p>
      </div>
    </section>
  )
}

export function LandingFeatures() {
  return (
    <section className="landing__features" aria-labelledby="features-title">
      <h2 className="landing__features-title" id="features-title">마이카노트가 알려주는 정비 시기</h2>
      <ul className="landing__feature-list">
        {FEATURES.map((f) => (
          <li key={f.title} className="landing__feature">
            <span className="landing__feature-icon"><span className={`icon icon--${f.icon}`} /></span>
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
