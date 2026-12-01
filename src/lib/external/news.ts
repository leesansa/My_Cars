// 차량 소식 (설계 기능 파): 네이버 뉴스 검색(NAVER API HUB) 응답을 화면용으로 정리. 서버 · 화면 공용 순수 함수
import { z } from 'zod'
import { toKstDate } from '@/lib/domain/dates'
import { formatMonthDay } from '@/lib/format'

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" }

/** 검색 결과 강조 태그(<b>) 등을 지우고 HTML 엔티티를 되돌린다 */
export function cleanText(s: string): string {
  return s
    .replace(/<[^>]*>/g, '')
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
      if (ENTITIES[e.toLowerCase()]) return ENTITIES[e.toLowerCase()]
      if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))
      return m
    })
    .replace(/\s+/g, ' ')
    .trim()
}

export type NewsTab = 'mine' | 'new' | 'general'
export const NEWS_TABS: { key: NewsTab; label: string }[] = [
  { key: 'mine', label: '내 차 소식' },
  { key: 'new', label: '신차 출시' },
  { key: 'general', label: '자동차 일반' },
]

/** 탭별 검색어. 내 차 소식은 차가 없으면 null (화면은 "차량을 등록하면…") */
export function newsQuery(tab: NewsTab, model: string | null): string | null {
  if (tab === 'mine') return model
  return tab === 'new' ? '신차 출시' : '자동차'
}

export interface NewsItem { id: string; title: string; summary: string; url: string; date: string; source: string }

const newsSchema = z.object({
  items: z.array(z.object({ title: z.string(), description: z.string(), originallink: z.string(), link: z.string(), pubDate: z.string() })),
})

export function toNewsItems(json: unknown): NewsItem[] | null {
  const r = newsSchema.safeParse(json)
  if (!r.success) return null
  return r.data.items.map((i) => {
    const url = i.originallink || i.link
    const when = new Date(i.pubDate)
    return {
      id: url,
      title: cleanText(i.title),
      summary: cleanText(i.description),
      url,
      date: Number.isNaN(when.getTime()) ? '' : formatMonthDay(toKstDate(when)),
      source: hostOf(url),
    }
  })
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}
