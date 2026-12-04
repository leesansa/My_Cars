// 차량 소식 화면 조각 (Figma 23:90 소개 · 검색과 탭 · 차 등록 안내 · 기사 목록, 23:1060 로딩 · 23:1282 결과 없음 · 23:1500 실패)
import Link from 'next/link'
import { SearchLinks } from '@/components/common/SearchLinks'
import { NEWS_TABS, type NewsTab, type SearchLink } from '@/lib/external/links'
import { articleDate, type NewsArticle } from '@/lib/external/rss'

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
          <input id="news-q" name="q" defaultValue={q} maxLength={50} placeholder="차종이나 주제를 입력하세요" required />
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

/** 결과 제목 줄: '내 차 소식' + 차종 칩 / '검색 결과' + 건수 칩, 오른쪽 '최신순' */
function ResultsHead({ heading, chip }: { heading: string; chip: string | null }) {
  return (
    <div className="news__results-head">
      <h2 className="news__results-title" id="news-results-title">
        {heading}
        {chip && <span className="news__results-chip">{chip}</span>}
      </h2>
      <span className="news__results-sort">최신순</span>
    </div>
  )
}

export function NewsResults({ heading, chip, articles }: { heading: string; chip: string | null; articles: NewsArticle[] }) {
  if (!articles.length) return <NewsNoResult heading={heading} chip={chip} />
  return (
    <section className="news__results" aria-labelledby="news-results-title">
      <ResultsHead heading={heading} chip={chip} />
      <ul className="news__list">
        {articles.map((a, i) => (
          <li key={a.url}>
            <article className={`news__article${i === 0 ? ' is-top' : ''}`}>
              <div className="news__article-body">
                <p className="news__article-meta">
                  {a.source}
                  {a.source && a.publishedAt && <span aria-hidden="true"> · </span>}
                  {a.publishedAt && <time dateTime={a.publishedAt}>{articleDate(a.publishedAt)}</time>}
                </p>
                <h3 className="news__article-title">{a.title}</h3>
              </div>
              <a className="news__article-link" href={a.url} target="_blank" rel="noopener noreferrer" aria-label={`${a.title} 기사 원문 보기 (새 창)`}>
                원문 보기<span className="icon icon--external" />
              </a>
            </article>
          </li>
        ))}
      </ul>
      <p className="news__source-note"><span className="icon icon--info" />기사는 구글 뉴스 검색 결과예요. 원문은 각 언론사 사이트에서 열려요.</p>
    </section>
  )
}

export function NewsLoading({ heading, chip }: { heading: string; chip: string | null }) {
  return (
    <section className="news__results" aria-labelledby="news-results-title" aria-busy="true">
      <ResultsHead heading={heading} chip={chip} />
      <p className="news__loading-text" role="status">소식을 불러오는 중이에요.</p>
      <ul className="news__list" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <li key={i} className="news__skeleton"><i /><i /><i /></li>
        ))}
      </ul>
    </section>
  )
}

function NewsNoResult({ heading, chip }: { heading: string; chip: string | null }) {
  return (
    <section className="news__results" aria-labelledby="news-results-title">
      <ResultsHead heading={heading} chip={chip} />
      <div className="news__state">
        <span className="news__state-icon"><span className="icon icon--search" /></span>
        <h3 className="news__state-title">검색 결과가 없어요</h3>
        <p className="news__state-text">차종이나 주제를 짧게 입력해 다시 검색해 보세요.</p>
        {/* 라벨이라 누르면 위 검색칸으로 초점이 간다 */}
        <label htmlFor="news-q" className="news__state-button"><span className="icon icon--search" />검색어 수정</label>
      </div>
    </section>
  )
}

/** RSS 를 받지 못했을 때: 다시 시도 + 다른 사이트 검색 링크 */
export function NewsFailed({ heading, chip, retryHref, title, q, links }: { heading: string; chip: string | null; retryHref: string; title: string; q: string; links: SearchLink[] }) {
  return (
    <>
      <section className="news__results" aria-labelledby="news-results-title">
        <ResultsHead heading={heading} chip={chip} />
        <div className="news__state" role="alert">
          <span className="news__state-icon"><span className="icon icon--refresh" /></span>
          <h3 className="news__state-title">지금은 소식을 불러올 수 없어요</h3>
          <p className="news__state-text">잠시 후 다시 시도해 주세요.</p>
          <a href={retryHref} className="news__state-button is-primary"><span className="icon icon--refresh" />다시 시도</a>
        </div>
      </section>
      <SearchLinks title={title} q={q} links={links} />
    </>
  )
}
