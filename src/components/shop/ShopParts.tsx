// 차량용품 최저가 화면 조각 (Figma 22:89): 검색 카드 · 결과 목록 · 로딩 · 결과 없음 · 실패
import Link from 'next/link'
import type { ShopItem } from '@/lib/external/shop'

export function ShopSearch({ q, itemName }: { q: string; itemName: string | null }) {
  return (
    <section className="shop__hero">
      <div className="shop__hero-head">
        <div className="shop__hero-name">
          <span className="shop__hero-icon"><span className="icon icon--tag" /></span>
          <h1 className="shop__title">차량용품 최저가</h1>
        </div>
        {itemName && <span className="shop__context"><span className="icon icon--wrench" />{itemName} 정비</span>}
      </div>
      <form className="shop__search" role="search" action="/shop">
        <label className="shop__field">
          <span className="icon icon--tag" aria-hidden="true" />
          <span className="sr-only">차량용품 검색어</span>
          <input name="q" defaultValue={q} maxLength={50} placeholder="예: 아반떼 CN7 엔진오일" required />
        </label>
        <button type="submit" className="shop__search-button">검색</button>
      </form>
      {itemName && <p className="shop__hint"><span className="icon icon--info" />{itemName} 정비 항목과 등록한 차종을 검색어에 넣었어요.</p>}
    </section>
  )
}

function ResultsHead({ count }: { count?: number }) {
  return (
    <div className="shop__results-head">
      <h2 className="shop__results-title">검색 결과{count !== undefined && <b>{count}개</b>}</h2>
      <span className="shop__sort"><span className="icon icon--arrow-right" />가격 낮은 순</span>
    </div>
  )
}

export function ShopResults({ items }: { items: ShopItem[] }) {
  if (!items.length) return <ShopState title="검색 결과가 없어요" text="차종이나 용량을 빼고 부품명으로 다시 검색해 보세요." count={0} />
  return (
    <section className="shop__results" aria-label="상품 검색 결과">
      <ResultsHead count={items.length} />
      <ul className="shop__grid">
        {items.map((i) => (
          <li key={i.id || i.url} className="shop__card">
            <span className="shop__image">
              {/* 11번가 이미지 주소는 판매처마다 달라서 next/image 허용 목록 대신 일반 img 로 */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {i.image && <img src={i.image} alt="" loading="lazy" referrerPolicy="no-referrer" />}
            </span>
            <div className="shop__info">
              <h3 className="shop__name">{i.title}</h3>
              <b className="shop__price">{i.price}</b>
              <span className="shop__mall">{i.mall}</span>
              <a className="shop__link" href={i.url} target="_blank" rel="noopener noreferrer">상품 보기<span className="icon icon--chevron-right" /></a>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function ShopState({ title, text, count, retryHref }: { title: string; text: string; count?: number; retryHref?: string }) {
  return (
    <section className="shop__results" aria-label="상품 검색 결과">
      <ResultsHead count={count} />
      <div className="shop__state" role={retryHref ? 'alert' : undefined}>
        <span className="shop__state-icon"><span className={`icon icon--${retryHref ? 'warning' : 'tag'}`} /></span>
        <h3 className="shop__state-title">{title}</h3>
        <p className="shop__state-text">{text}</p>
        {retryHref && <Link className="button button--primary shop__retry" href={retryHref}>다시 시도</Link>}
      </div>
    </section>
  )
}

export function ShopLoading() {
  return (
    <section className="shop__results" aria-label="상품 검색 결과" aria-busy="true">
      <ResultsHead />
      <p className="shop__loading" role="status">상품을 찾는 중이에요.</p>
      <ul className="shop__grid" aria-hidden="true">
        {[0, 1, 2, 3].map((n) => <li key={n} className="shop__card is-skeleton" />)}
      </ul>
    </section>
  )
}

export function ShopNotes() {
  return (
    <div className="shop__notes">
      <p><span className="icon icon--info" />가격은 11번가 검색 결과 기준이며 실제 판매가와 다를 수 있어요.</p>
      <p><span className="icon icon--info" />구매 전 차량 설명서에서 규격과 용량을 확인하세요.</p>
    </div>
  )
}
