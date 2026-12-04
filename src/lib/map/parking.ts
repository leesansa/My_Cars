// 지도 주차장 탭: 카카오 주차장 주소를 기계식주차장 목록(scripts/parking-mech-data.py 가 만든 JSON)과 맞대어 기계식 여부 표시. 화면 · 서버 공용 순수 함수
// 목록은 2021-09 기준이라 없다고 일반 주차장이라는 보장은 없다 → 화면은 "기계식 포함" 만 표시하고 "일반" 이라고 단정하지 않는다
import type { Place } from './places'

export interface Parking extends Place { mechanical: string[] | null }

/** 괄호 · '지하' 를 빼고 시도(첫 낱말)를 떼어 낸다 (scripts/parking-mech-data.py 의 address_key 와 같은 규칙) */
export function addressKey(a: string): string {
  const words = a.replace(/\(.*?\)/g, ' ').split(/\s+/).filter((w) => w && w !== '지하')
  return words.length > 2 ? words.slice(1).join(' ') : ''
}

/** JSON → 주소 키별 종류 이름 */
export function mechIndex(data: { kinds: string[]; rows: string[][] }): Map<string, string[]> {
  return new Map(data.rows.map(([k, codes]) => [k, codes.split(',').map((c) => data.kinds[Number(c)])]))
}

/** 도로명 → 지번 순으로 찾는다. 노상 주차장은 옆 건물 주소가 붙어 잘못 잡히므로 뺀다 */
export function mechanicalKinds(index: Map<string, string[]>, p: { name: string; road: string; jibun: string }): string[] | null {
  if (p.name.includes('노상')) return null
  return index.get(addressKey(p.road)) ?? index.get(addressKey(p.jibun)) ?? null
}

export function isMechanical(p: Place): boolean {
  return 'mechanical' in p && !!(p as Parking).mechanical
}

/** "기계식 포함 · 승강기식, 2단식" (큰 건물은 일부만 기계식인 경우가 많아 "포함") */
export function mechanicalLabel(kinds: string[]): string {
  return `기계식 포함 · ${kinds.join(', ')}`
}
