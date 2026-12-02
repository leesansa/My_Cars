// 랜딩 (설계 5.1 /, Figma 3:88 · 3:179): 서비스 소개, "내 차 등록하기", "데모로 둘러보기".
// DB 를 읽지 않는 정적 페이지 (설계 16장: Neon 이 잠들어 있어도 첫 화면은 바로 뜨게)
import { SiteFooter } from '@/components/common/SiteFooter'
import { LandingFeatures, LandingHeader, LandingHero } from '@/components/landing/Landing'

export default function Home() {
  return (
    <div className="landing">
      <LandingHeader />
      <main className="landing__main">
        <LandingHero />
        <LandingFeatures />
      </main>
      <SiteFooter />
    </div>
  )
}
