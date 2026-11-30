// 화면과 서버가 같이 쓰는 타입 (클라이언트 컴포넌트가 src/server 를 import 하지 않게 여기 둔다)
import type { FuelType } from '@/lib/domain/types'

export interface VehicleModelOption {
  id: string
  maker: string
  name: string
  generation: string | null
  yearFrom: number
  yearTo: number | null
  fuelTypes: FuelType[]
}
