// 차량 소식 (설계 기능 파, Figma 23:89). 로그인 없이 열린다. ?tab=mine|new|general, 자유 검색은 ?q=
// 기사는 구글 뉴스 검색 RSS (키 없이, 30분 캐시). 받지 못하면 네이버 · 다음 · 구글 뉴스 검색 링크로 대신한다
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { PageLayout } from '@/components/common/PageLayout'
import { NewsEmpty, NewsFailed, NewsHero, NewsLoading, NewsResults, NewsSearch } from '@/components/news/NewsParts'
import { firstParam, searchTerm } from '@/lib/external/query'
import { NEWS_TABS, newsLinks, newsQuery } from '@/lib/external/links'
import { getUserId } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { getSearchContext } from '@/server/external/context'
import { fetchNews } from '@/server/external/news'

export const metadata: Metadata = { title: '차량 소식 | 마이카노트' }

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ tab?: string | string[]; q?: string | string[] }> }) {
  const params = await searchParams
  const { modelName } = await getSearchContext(getDb(), await getUserId())
  const q = searchTerm(params.q)
  const selected = NEWS_TABS.find(t => t.key === firstParam(params.tab))
  const tab = selected?.key ?? (modelName ? 'mine' : 'general')
  const query = q || newsQuery(tab, modelName)
  const label = selected?.label ?? (modelName ? '내 차 소식' : '자동차 일반')
  const title = q ? '다른 사이트에서 검색 결과 보기' : `다른 사이트에서 ${label} 보기`
  const heading = q ? '검색 결과' : label
  const chip = !q && tab === 'mine' ? modelName : null
  const retryHref = q ? `/news?q=${encodeURIComponent(q)}` : `/news?tab=${tab}`

  return (
    <PageLayout className="news" active="news">
      <main className="news__main page">
        <NewsHero />
        <NewsSearch tab={tab} q={q} hasCar={!!modelName} />
        {query ? (
          <Suspense key={query} fallback={<NewsLoading heading={heading} chip={chip} />}>
            <Articles q={query} heading={heading} chip={chip} isSearch={!!q} retryHref={retryHref} title={title} />
          </Suspense>
        ) : <NewsEmpty />}
      </main>
    </PageLayout>
  )
}

/** 기사는 따로 받아서, 받는 동안 위쪽(소개 · 검색)은 먼저 보이고 목록 자리에 로딩 뼈대가 선다 */
async function Articles({ q, heading, chip, isSearch, retryHref, title }: { q: string; heading: string; chip: string | null; isSearch: boolean; retryHref: string; title: string }) {
  const articles = await fetchNews(q)
  if (!articles) return <NewsFailed heading={heading} chip={chip} retryHref={retryHref} title={title} q={q} links={newsLinks(q)} />
  return <NewsResults heading={heading} chip={isSearch ? `${articles.length}건` : chip} articles={articles} />
}
