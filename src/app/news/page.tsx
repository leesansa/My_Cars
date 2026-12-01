// 차량 소식 (설계 기능 파, Figma 23:89). 로그인 없이 열린다. ?tab=mine|new|general, 자유 검색은 ?q=
// 기사는 네이버 · 다음 · 구글 뉴스 검색 결과로 가는 링크 (뉴스 API 는 결제수단 등록이 필요해서, 계획 7)
import type { Metadata } from 'next'
import { AppHeader } from '@/components/common/AppHeader'
import { BottomTabs } from '@/components/common/BottomTabs'
import { SearchLinks } from '@/components/common/SearchLinks'
import { SiteFooter } from '@/components/common/SiteFooter'
import { NewsEmpty, NewsHero, NewsSearch } from '@/components/news/NewsParts'
import { NEWS_TABS, type NewsTab, newsLinks, newsQuery } from '@/lib/external/links'
import { getUserId } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { getSearchContext } from '@/server/external/context'

export const metadata: Metadata = { title: '차량 소식 | 마이카노트' }

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const params = await searchParams
  const { modelName } = await getSearchContext(getDb(), await getUserId())
  const q = (params.q ?? '').trim().slice(0, 50)
  const tab: NewsTab = NEWS_TABS.some((t) => t.key === params.tab) ? (params.tab as NewsTab) : modelName ? 'mine' : 'general'
  const query = q || newsQuery(tab, modelName)
  const title = q ? '검색 결과 최신순으로 보기' : `${NEWS_TABS.find((t) => t.key === tab)!.label} 최신순으로 보기`

  return (
    <div className="news">
      <AppHeader active="news" />
      <main className="news__main page">
        <NewsHero />
        <NewsSearch tab={tab} q={q} hasCar={!!modelName} />
        {query ? <SearchLinks title={title} q={query} links={newsLinks(query)} /> : <NewsEmpty />}
      </main>
      <SiteFooter />
      <BottomTabs active="news" />
    </div>
  )
}
