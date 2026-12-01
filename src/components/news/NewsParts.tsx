// 차량 소식 화면 조각 (Figma 23:89): 소개 · 검색과 탭 · 기사 목록 · 로딩 · 결과 없음 · 실패
import Link from 'next/link'
import { NEWS_TABS, type NewsItem, type NewsTab } from '@/lib/external/news'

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

function Head({ title, chip, count }: { title: string; chip?: string | null; count?: number }) {
  return (
    <div className="news__results-head">
      <h2 className="news__results-title">
        {title}
        {chip && <span className="news__chip">{chip}</span>}
        {count !== undefined && <b>{count}건</b>}
      </h2>
      <span className="news__sort">최신순</span>
    </div>
  )
}

export function NewsList({ title, chip, items }: { title: string; chip?: string | null; items: NewsItem[] }) {
  if (!items.length) return <NewsState title={title} chip={chip} heading="검색 결과가 없어요" text="차종이나 주제를 짧게 입력해 다시 검색해 보세요." count={0} />
  return (
    <section className="news__results" aria-label="뉴스 결과">
      <Head title={title} chip={chip} />
      <ul className="news__list">
        {items.map((n, i) => (
          <li key={n.id} className={`news__item${i === 0 ? ' is-top' : ''}`}>
            <div className="news__text">
              <p className="news__meta">{[n.source, n.date].filter(Boolean).join(' · ')}</p>
              <h3 className="news__headline">{n.title}</h3>
              {n.summary && <p className="news__summary">{n.summary}</p>}
            </div>
            <a className="news__link" href={n.url} target="_blank" rel="noopener noreferrer" aria-label={`${n.title} 기사 원문 보기`}>
              원문 보기<span className="icon icon--chevron-right" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function NewsState({ title, chip, heading, text, count, retryHref }: {
  title: string; chip?: string | null; heading: string; text: string; count?: number; retryHref?: string
}) {
  return (
    <section className="news__results" aria-label="뉴스 결과">
      <Head title={title} chip={chip} count={count} />
      <div className="news__state" role={retryHref ? 'alert' : undefined}>
        <span className="news__state-icon"><span className={`icon icon--${retryHref ? 'warning' : 'news'}`} /></span>
        <h3 className="news__state-title">{heading}</h3>
        <p className="news__state-text">{text}</p>
        {retryHref && <Link className="button button--primary news__retry" href={retryHref}>다시 시도</Link>}
      </div>
    </section>
  )
}

export function NewsLoading({ title, chip }: { title: string; chip?: string | null }) {
  return (
    <section className="news__results" aria-label="뉴스 결과" aria-busy="true">
      <Head title={title} chip={chip} />
      <p className="news__loading" role="status">소식을 불러오는 중이에요.</p>
      <ul className="news__list" aria-hidden="true">
        {[0, 1, 2].map((n) => <li key={n} className="news__item is-skeleton" />)}
      </ul>
    </section>
  )
}
