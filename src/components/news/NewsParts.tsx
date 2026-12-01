// 차량 소식 화면 조각 (Figma 23:90 의 소개 · 검색과 탭 · 차 등록 안내). 결과는 뉴스 검색 링크(계획 7)
import Link from 'next/link'
import { NEWS_TABS, type NewsTab } from '@/lib/external/links'

export function NewsHero() {
  return (
    <section className="news__hero">
      <span className="news__hero-icon"><span className="icon icon--news" /></span>
      <h1 className="news__title">차량 소식</h1>
      <p className="news__lead">내 차부터 신차 출시까지,<br />관심 있는 소식을 찾아보세요.</p>
    </section>
  )
}

export function NewsSearch({ tab, q, hasCar }: { tab: NewsTab; q: string; hasCar: boolean }) {
  return (
    <section className="news__search" aria-label="뉴스 검색과 카테고리">
      <form className="news__search-row" role="search" action="/news">
        <label className="news__field">
          <span className="icon icon--news" aria-hidden="true" />
          <span className="sr-only">뉴스 검색어</span>
          <input name="q" defaultValue={q} maxLength={50} placeholder="차종이나 주제를 입력하세요" required />
        </label>
        <button type="submit" className="news__search-button">검색</button>
      </form>
      <nav className="news__tabs" aria-label="뉴스 카테고리">
        {NEWS_TABS.map((t) => {
          const on = !q && t.key === tab
          return (
            <Link key={t.key} href={`/news?tab=${t.key}`} className={`news__tab${on ? ' is-on' : ''}`} aria-current={on ? 'page' : undefined}>
              <span className={`icon icon--${t.key === 'mine' ? 'car' : t.key === 'new' ? 'tag' : 'news'}`} />{t.label}
            </Link>
          )
        })}
      </nav>
      {!hasCar && (
        <div className="news__notice">
          <p><span className="icon icon--info" />차량을 등록하면 ‘내 차 소식’에서 차종별 기사를 볼 수 있어요.</p>
          <Link className="news__notice-button" href="/onboarding">내 차 등록</Link>
        </div>
      )}
    </section>
  )
}

export function NewsEmpty() {
  return (
    <div className="news__state">
      <span className="news__state-icon"><span className="icon icon--news" /></span>
      <h2 className="news__state-title">등록한 차가 없어요</h2>
      <p className="news__state-text">신차 출시나 자동차 일반 탭, 또는 검색으로 소식을 찾아보세요.</p>
    </div>
  )
}
