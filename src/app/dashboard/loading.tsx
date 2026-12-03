/* Lucian UX/UI Prompt #439 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#439 */
// 대시보드 로딩 화면 (설계 16장: Neon 이 잠들었다 깨는 첫 요청 대비). lucian #439 의 반짝이는 뼈대를 실제 화면과 같은 자리에
// (제목 → 차량 카드 → 정비 항목 목록). 다 오면 Next 가 이 화면을 실제 대시보드로 바꾼다
import { AppHeader } from '@/components/common/AppHeader'

export default function DashboardLoading() {
  return (
    <div className="dashboard">
      <AppHeader active="dashboard" />
      <main className="dashboard__main page" aria-busy="true">
        <p className="sr-only" role="status">정비 현황을 불러오는 중이에요</p>
        <div className="u439" aria-hidden="true">
          <div className="u439-head"><i className="a" /><i className="b" /></div>
          <div className="u439-c is-car">
            <div className="u439-mt"><i className="av" /><i className="c" /></div>
            <i className="u439-im" />
          </div>
          <div className="u439-c is-list">
            {[0, 1, 2, 3, 4].map((n) => (
              <div key={n} className="u439-mt" style={{ '--d': `${n * 0.06}s` } as React.CSSProperties}><i className="av" /><i className="c" /><i className="d" /></div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
