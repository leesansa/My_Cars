// 구글 뉴스 검색 RSS → 기사 목록 (제목 · 언론사 · 날짜 · 링크). 본문 · 요약은 가져오지 않는다(저작권, RSS 에도 없음)
import { toKstDate } from '../domain/dates'
import { formatMonthDay } from '../format'
export interface NewsArticle {
  title: string
  source: string | null
  /** ISO 시각, 날짜를 못 읽으면 null */
  publishedAt: string | null
  url: string
}

/** 구글 뉴스 검색 RSS 주소 (한국어 · 한국) */
export function newsRssUrl(q: string): string {
  return `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=ko&gl=KR&ceid=KR:ko`
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) =>
      e[0] === '#' ? String.fromCodePoint(parseInt(e.slice(e[1] === 'x' || e[1] === 'X' ? 2 : 1), e[1] === 'x' || e[1] === 'X' ? 16 : 10)) : ENTITIES[e.toLowerCase()] ?? m)
    .trim()
}

function tag(item: string, name: string): string | null {
  const m = item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))
  return m ? decode(m[1]) : null
}

/** RSS 글을 최신순 기사 목록으로 (구글은 관련도순으로 주므로 날짜로 다시 정렬, 날짜 없는 기사는 뒤로).
 * 링크가 https 가 아니거나 제목이 없는 항목은 버린다 */
export function parseNewsRss(xml: string, limit = 20): NewsArticle[] {
  const out: NewsArticle[] = []
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const url = tag(item, 'link'), source = tag(item, 'source')
    let title = tag(item, 'title')
    if (!title || !url?.startsWith('https://')) continue
    // 구글 뉴스 제목 끝의 ' - 언론사' 는 따로 보여 주므로 뗀다
    if (source && title.endsWith(` - ${source}`)) title = title.slice(0, -(source.length + 3))
    const time = Date.parse(tag(item, 'pubDate') ?? '')
    out.push({ title, source, publishedAt: Number.isNaN(time) ? null : new Date(time).toISOString(), url })
  }
  return out.sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '')).slice(0, limit)
}

/** 기사 날짜 표시 '12/3' (한국 시각 기준) */
export function articleDate(iso: string): string {
  return formatMonthDay(toKstDate(new Date(iso)))
}
