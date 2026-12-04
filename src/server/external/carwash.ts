// 세차장 목록 (docs/세차정보_*.xls → scripts/wash-data.py → car-washes.json). DB 없이 함수에 같이 묶여 배포된다
// shortcut: 1만여 곳을 요청마다 전부 거리 계산 (수 ms), 데이터가 크게 늘면 격자 색인이나 DB 로 옮긴다
import { nearbyWashRows, type Wash, type WashRow } from '@/lib/map/wash'
import rows from './car-washes.json'

const RADIUS = 5000 // m

export function nearbyWashes(lat: number, lng: number): Wash[] {
  return nearbyWashRows(rows as WashRow[], lat, lng, RADIUS)
}
