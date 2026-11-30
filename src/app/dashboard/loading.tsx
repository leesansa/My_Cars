// 대시보드 로딩 화면 (설계 16장: Neon 이 잠들었다 깨는 첫 요청 대비). Figma 에 없어 같은 자리 회색 블록으로
import { AppHeader } from '@/components/common/AppHeader'

export default function DashboardLoading() {
  return (
    <div className="dashboard">
      <AppHeader active="dashboard" />
      <main className="dashboard__main page" aria-busy="true">
        <p className="sr-only" role="status">정비 현황을 불러오는 중이에요</p>
        <div className="dashboard__skeleton is-title" />
        <div className="dashboard__skeleton is-car" />
        <div className="dashboard__skeleton is-list" />
      </main>
    </div>
  )
}
