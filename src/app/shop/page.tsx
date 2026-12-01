// 차량용품 최저가 (설계 기능 타, Figma 22:89). 로그인 없이 열린다. 검색어는 주소의 ?q=,
// 정비 항목 상세에서 오면(?item=) 그 항목 쇼핑 키워드 + 차종으로 시작. 검색은 11번가(네이버 쇼핑 API 종료, 계획 7)
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AppHeader } from '@/components/common/AppHeader'
import { BottomTabs } from '@/components/common/BottomTabs'
import { SiteFooter } from '@/components/common/SiteFooter'
import { ShopLoading, ShopNotes, ShopResults, ShopSearch, ShopState } from '@/components/shop/ShopParts'
import { shopQuery } from '@/lib/external/shop'
import { getUserId } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { getSearchContext } from '@/server/external/context'
import { searchShop } from '@/server/external/elevenst'

export const metadata: Metadata = { title: '차량용품 최저가 | 마이카노트' }

async function Results({ q }: { q: string }) {
  const r = await searchShop(q)
  if (!r.ok) return <ShopState title="상품을 불러올 수 없어요" text="검색어는 그대로 두었어요. 잠시 후 다시 시도해 주세요." retryHref={`/shop?q=${encodeURIComponent(q)}`} />
  return <ShopResults items={r.items} />
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ q?: string; item?: string }> }) {
  const { q: typed, item: itemCode } = await searchParams
  const ctx = await getSearchContext(getDb(), await getUserId(), itemCode)
  const fromItem = !typed && ctx.item?.shopKeyword ? ctx.item : null
  const q = (typed ?? (fromItem ? shopQuery(fromItem.shopKeyword!, ctx.modelLabel) : '')).trim().slice(0, 50)

  return (
    <div className="shop">
      <AppHeader active="shop" />
      <main className="shop__main page">
        <ShopSearch q={q} itemName={fromItem?.name ?? null} />
        {q ? (
          <Suspense key={q} fallback={<ShopLoading />}>
            <Results q={q} />
          </Suspense>
        ) : (
          <ShopState title="찾을 차량용품을 입력하세요" text={ctx.modelLabel ? `예: ${ctx.modelLabel} 엔진오일` : '예: 엔진오일 5W-30'} />
        )}
        <ShopNotes />
      </main>
      <SiteFooter />
      <BottomTabs active="shop" />
    </div>
  )
}
