import type { Metadata } from 'next'
import { SearchLinks } from '@/components/common/SearchLinks'
import { PageLayout } from '@/components/common/PageLayout'
import { ShopNotes, ShopSearch } from '@/components/shop/ShopParts'
import { firstParam, searchTerm } from '@/lib/external/query'
import { shopLinks, shopQuery } from '@/lib/external/shop'
import { getUserId } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { getSearchContext } from '@/server/external/context'

export const metadata: Metadata = { title: '차량용품 최저가 | 마이카노트' }

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; item?: string | string[] }> }) {
  const { q: input, item } = await searchParams
  const typed = searchTerm(input)
  const ctx = typed ? null : await getSearchContext(getDb(), await getUserId(), firstParam(item))
  const fromItem = ctx?.item
  const q = typed || (fromItem?.shopKeyword ? shopQuery(fromItem.shopKeyword, ctx?.modelLabel ?? null) : '')

  return (
    <PageLayout className="shop" active="shop">
      <main className="shop__main page">
        <ShopSearch q={q} itemName={fromItem?.shopKeyword ? fromItem.name : null} />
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
