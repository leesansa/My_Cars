// 차량용품 최저가 (Figma 22:89). 검색 링크 + 쇼핑인사이트 검색 추이 카드(키가 있을 때만)
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { SearchLinks } from '@/components/common/SearchLinks'
import { PageLayout } from '@/components/common/PageLayout'
import { ShopNotes, ShopSearch, ShopTrend } from '@/components/shop/ShopParts'
import { firstParam, searchTerm } from '@/lib/external/query'
import { shopLinks, shopQuery } from '@/lib/external/shop'
import { trendSummary } from '@/lib/external/trend'
import { getUserId } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { getSearchContext } from '@/server/external/context'
import { fetchTrend } from '@/server/external/trend'

export const metadata: Metadata = { title: '차량용품 최저가 | 마이카노트' }

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; item?: string | string[] }> }) {
  const { q: input, item } = await searchParams
  const typed = searchTerm(input)
  const ctx = typed ? null : await getSearchContext(getDb(), await getUserId(), firstParam(item))
  const fromItem = ctx?.item
  const q = typed || (fromItem?.shopKeyword ? shopQuery(fromItem.shopKeyword, ctx?.modelLabel ?? null) : '')
  // 추이는 차종 없이 정비 키워드로 (차종까지 붙이면 데이터가 거의 없다)
  const trendKeyword = typed || fromItem?.shopKeyword || ''

  return (
    <PageLayout className="shop" active="shop">
      <main className="shop__main page">
        <ShopSearch q={q} itemName={fromItem?.shopKeyword ? fromItem.name : null} />
        {trendKeyword && (
          <Suspense key={trendKeyword} fallback={null}>
            <Trend keyword={trendKeyword} />
          </Suspense>
        )}
        {q ? (
          <SearchLinks title="쇼핑몰에서 가격 비교" q={q} links={shopLinks(q)} />
        ) : (
          <p className="shop__state">찾을 차량용품을 입력하세요. 예: {ctx?.modelLabel || '아반떼'} 엔진오일</p>
        )}
        <ShopNotes />
      </main>
    </PageLayout>
  )
}

/** 추이는 따로 받아서 받는 동안에도 검색 링크가 먼저 보인다. 키가 없거나 데이터가 없으면 아무것도 그리지 않는다 */
async function Trend({ keyword }: { keyword: string }) {
  const points = await fetchTrend(keyword)
  if (!points?.length) return null
  return <ShopTrend keyword={keyword} points={points} summary={trendSummary(points)} />
}
