// 기계식주차장 목록 (docs/한국교통안전공단_전국 기계식주차장 설치 현황_*.csv → scripts/parking-mech-data.py → parking-mech.json). DB 없이 함수에 같이 묶여 배포된다
import { mechanicalKinds, mechIndex } from '@/lib/map/parking'
import data from './parking-mech.json'

const index = mechIndex(data)

/** 주차장 id → 기계식 종류 (목록에 없는 곳은 빠진다) */
export function mechanicalByPlace(places: { id: string; name: string; road: string; jibun: string }[]): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const p of places) {
    const kinds = mechanicalKinds(index, p)
    if (kinds) out[p.id] = kinds
  }
  return out
}
