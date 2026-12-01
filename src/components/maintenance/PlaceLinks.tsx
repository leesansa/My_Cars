// 정비소 · 부품 가격 조회 카드 (Figma 10:222 · 10:407): 근처 정비소(지도) · 최저가(11번가)
import Link from 'next/link'
import type { ItemDetail } from '@/types'

export function PlaceLinks({ d }: { d: ItemDetail }) {
  if (!d.mapKeyword && !d.shopKeyword) return null
  return (
    <nav className="maintenance__links" aria-label="정비소와 부품 가격 조회">
      {d.mapKeyword && (
        <Link className="maintenance__link" href={`/map?item=${d.itemCode}`}>
          <span className="maintenance__link-icon"><span className="icon icon--pin" /></span>
          <span className="maintenance__link-text">
            <b>근처 {d.mapKeyword} 보기</b>
            <small>주변 {d.mapKeyword}를 지도에서 찾아요.</small>
          </span>
          <span className="icon icon--chevron-right" />
        </Link>
      )}
      {d.shopKeyword && (
        <Link className="maintenance__link" href={`/shop?item=${d.itemCode}`}>
          <span className="maintenance__link-icon"><span className="icon icon--tag" /></span>
          <span className="maintenance__link-text">
            <b>{d.shopKeyword} 최저가 보기</b>
            <small>교체용 {d.shopKeyword} 가격을 비교해요.</small>
          </span>
          <span className="icon icon--chevron-right" />
        </Link>
      )}
    </nav>
  )
}
