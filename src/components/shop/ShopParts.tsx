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

export function ShopNotes() {
  return (
    <div className="shop__notes">
      <p><span className="icon icon--info" />최종 가격과 배송비는 각 쇼핑몰에서 확인하세요.</p>
      <p><span className="icon icon--info" />구매 전 차량 설명서에서 규격과 용량을 확인하세요.</p>
    </div>
  )
}

/** 지난 12개월 검색 클릭 추이 (네이버 쇼핑인사이트, 가장 많은 달 = 100). 막대마다 값을 글로도 읽어 준다 */
export function ShopTrend({ keyword, points, summary }: { keyword: string; points: { month: number; ratio: number }[]; summary: string[] }) {
  return (
    <section className="shop__trend" aria-labelledby="shop-trend-title">
      <h2 id="shop-trend-title" className="shop__trend-title">최근 1년 ‘{keyword}’ 검색 추이</h2>
      <ol className="shop__trend-bars">
        {points.map((p, i) => (
          <li key={i} className="shop__trend-bar" style={{ '--progress': `${p.ratio}%` } as React.CSSProperties}>
            <span className="shop__trend-fill" aria-hidden="true" />
            <span className="shop__trend-month">{p.month}월<span className="sr-only"> {p.ratio}</span></span>
          </li>
        ))}
      </ol>
      {summary.map((s) => <p key={s} className="shop__trend-text">{s}</p>)}
      <p className="shop__trend-source">가장 많이 찾은 달을 100으로 둔 상대값 · 자료: 네이버 데이터랩 쇼핑인사이트</p>
    </section>
  )
}
