// 외부 검색 결과로 가는 링크 카드 (최저가 · 소식 공용). 새 창으로 연다
import type { SearchLink } from '@/lib/external/links'

export function SearchLinks({ title, q, links }: { title: string; q: string; links: SearchLink[] }) {
  return (
    <section className="search-links" aria-labelledby="search-links-title">
      <div className="search-links__head">
        <h2 className="search-links__title" id="search-links-title">{title}</h2>
        <span className="search-links__query">‘{q}’</span>
      </div>
      <ul className="search-links__list">
        {links.map((l) => (
          <li key={l.name}>
            <a className="search-links__item" href={l.url} target="_blank" rel="noopener noreferrer">
              <span className="search-links__text">
                <b>{l.name}에서 보기</b>
                <small>{l.desc}</small>
              </span>
              <span className="search-links__go">새 창<span className="icon icon--chevron-right" /></span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
