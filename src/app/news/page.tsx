// 차량 소식 (설계 기능 파, Figma 23:89). 로그인 없이 열린다. ?tab=mine|new|general, 자유 검색은 ?q=
// 뉴스는 네이버 뉴스 검색(NAVER API HUB, 계획 7)
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AppHeader } from '@/components/common/AppHeader'
import { BottomTabs } from '@/components/common/BottomTabs'
import { SiteFooter } from '@/components/common/SiteFooter'
import { NewsHero, NewsList, NewsLoading, NewsSearch, NewsState } from '@/components/news/NewsParts'
import { NEWS_TABS, type NewsTab, newsQuery } from '@/lib/external/news'
import { getUserId } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { getSearchContext } from '@/server/external/context'
import { searchNews } from '@/server/external/naver-news'

export const metadata: Metadata = { title: '차량 소식 | 마이카노트' }

async function Results({ query, title, chip, retryHref }: { query: string; title: string; chip: string | null; retryHref: string }) {
  const r = await searchNews(query)
  if (!r.ok) return <NewsState title={title} chip={chip} heading="지금은 소식을 불러올 수 없어요" text="잠시 후 다시 시도해 주세요." retryHref={retryHref} />
  return <NewsList title={title} chip={chip} items={r.items} />
}

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const params = await searchParams
  const { modelName } = await getSearchContext(getDb(), await getUserId())
  const q = (params.q ?? '').trim().slice(0, 50)
  const tab: NewsTab = NEWS_TABS.some((t) => t.key === params.tab) ? (params.tab as NewsTab) : modelName ? 'mine' : 'general'
  const query = q || newsQuery(tab, modelName)
  const title = q ? '검색 결과' : NEWS_TABS.find((t) => t.key === tab)!.label
  const chip = q || (tab === 'mine' ? modelName : null)
  const retryHref = q ? `/news?q=${encodeURIComponent(q)}` : `/news?tab=${tab}`

  return (
    <div className="news">
      <AppHeader active="news" />
      <main className="news__main page">
        <NewsHero />
        <NewsSearch tab={tab} q={q} hasCar={!!modelName} />
        {query ? (
          <Suspense key={query} fallback={<NewsLoading title={title} chip={chip} />}>
            <Results query={query} title={title} chip={chip} retryHref={retryHref} />
          </Suspense>
        ) : (
          <NewsState title={title} heading="등록한 차가 없어요" text="신차 출시나 자동차 일반 탭에서 소식을 볼 수 있어요." />
        )}
      </main>
      <SiteFooter />
      <BottomTabs active="news" />
    </div>
  )
}
