// 차량 · 주행거리 요약 카드 (Figma 9:132 데스크톱 · 9:546 모바일)
import { formatKm, formatMonthDay } from '@/lib/format'
import type { DashboardData } from '@/types'

export function VehicleSummary({ vehicle, children }: { vehicle: DashboardData['vehicle']; children?: React.ReactNode }) {
  return (
    <section className="dashboard__car" aria-labelledby="car-title">
      <div className="dashboard__car-main">
        <div className="dashboard__car-name">
          <span className="dashboard__car-icon">
            <span className="icon icon--car" />
          </span>
          <div>
            <h2 className="dashboard__car-title" id="car-title">{vehicle.title}</h2>
            <p className="dashboard__car-sub">{vehicle.subtitle}</p>
          </div>
        </div>
        <dl className="dashboard__car-stats">
          <div>
            <dt>일 평균</dt>
            <dd>{formatKm(vehicle.dailyKm)} km</dd>
          </div>
          <div>
            <dt>월 평균</dt>
            <dd>약 {formatKm(vehicle.monthlyKm)} km</dd>
          </div>
        </dl>
      </div>
      <div className="dashboard__car-odo">
        <p className="dashboard__car-odo-label">추정 주행거리</p>
        <p className="dashboard__car-odo-value">
          {formatKm(vehicle.estimatedKm)} <small>km</small>
        </p>
        <p className="dashboard__car-odo-note">{formatMonthDay(vehicle.lastReadingDate)} 실측 기준</p>
        {children}
      </div>
    </section>
  )
}
