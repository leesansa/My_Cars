// 없는 주소 · 없는 정비 항목(notFound()) 공용 404
import type { Metadata } from 'next'
import Link from 'next/link'
import { NoticeScreen } from '@/components/common/NoticeScreen'

export const metadata: Metadata = { title: '페이지를 찾을 수 없어요 | 마이카노트' }

export default function NotFound() {
  return (
    <NoticeScreen title="페이지를 찾을 수 없어요">
      <p>주소가 바뀌었거나 없는 페이지예요.</p>
      <Link className="button button--primary" href="/dashboard">대시보드로</Link>
    </NoticeScreen>
  )
}
