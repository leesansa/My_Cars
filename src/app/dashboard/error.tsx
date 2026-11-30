'use client'
// 대시보드 오류 화면 (Figma 에 없음 → 같은 토큰으로)
export default function DashboardError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="dashboard__main page dashboard__error" role="alert">
      <h1 className="dashboard__title">정비 현황을 불러오지 못했어요</h1>
      <p>잠시 후 다시 시도해 주세요.</p>
      <button type="button" className="button button--primary" onClick={reset}>
        다시 시도
      </button>
    </main>
  )
}
