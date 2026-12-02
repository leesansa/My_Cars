'use client'
// 대시보드 밖 화면의 서버 오류 (대시보드는 dashboard/error.tsx)
import { NoticeScreen } from '@/components/common/NoticeScreen'

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <NoticeScreen title="화면을 불러오지 못했어요">
      <p role="alert">잠시 후 다시 시도해 주세요.</p>
      <button type="button" className="button button--primary" onClick={reset}>다시 시도</button>
    </NoticeScreen>
  )
}
