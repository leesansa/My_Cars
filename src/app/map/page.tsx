// 주변 장소 지도 (설계 5.1 /map, 기능 카, Figma 19:89). 로그인 없이 열린다.
// 로그인했으면 연료로 기본 탭, 정비 항목 상세에서 오면(?item=) 그 항목의 지도 키워드로 시작
import type { Metadata } from 'next'
import { AppHeader } from '@/components/common/AppHeader'
import { BottomTabs } from '@/components/common/BottomTabs'
import { SiteFooter } from '@/components/common/SiteFooter'
import { MapView } from '@/components/map/MapView'
import { categoriesFor, categoryFromQuery } from '@/lib/map/places'
import { getUserId } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { getMapContext } from '@/server/map/queries'

export const metadata: Metadata = { title: '주변 장소 지도 | 마이카노트' }

export default async function MapPage({ searchParams }: { searchParams: Promise<{ item?: string; q?: string }> }) {
  const { item: itemCode, q } = await searchParams
  const { fuel, item } = await getMapContext(getDb(), await getUserId(), itemCode)
  const categories = categoriesFor(fuel)
  const wanted = categoryFromQuery(item?.mapKeyword ?? q, fuel)
  const initial = categories.some((c) => c.key === wanted) ? wanted : categories[0].key

  return (
    <div className="map">
      <AppHeader active="map" />
      <main className="map__main page">
        <div className="map__title-row">
          <div>
            <h1 className="map__title">내 주변 장소 찾기</h1>
            <p className="map__lead">내 위치나 검색한 지역에서 가까운 장소를 확인하세요.</p>
          </div>
          {item && <span className="map__context"><span className="icon icon--wrench" />{item.name} 정비</span>}
        </div>
        <MapView categories={categories} initial={initial} />
      </main>
      <SiteFooter />
      <BottomTabs active="map" />
    </div>
  )
}
