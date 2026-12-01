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
