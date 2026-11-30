// 참조 데이터 시드 실행: `npm run db:seed` (로컬은 .env.development.local 의 Neon dev 브랜치),
// Vercel 빌드(vercel-build)에서는 마이그레이션 뒤에 그 환경의 DB 로 돈다. 몇 번 돌려도 결과가 같다
import nextEnv from '@next/env'
import { getDb } from '../src/server/db/client'
import { seedReferenceData } from '../src/server/db/seed'

nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== 'production')

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL 이 없습니다 (.env.development.local 또는 Vercel 환경 변수)')
  process.exit(1)
}

const counts = await seedReferenceData(getDb())
console.log(`시드 완료: 항목 ${counts.items} · 차종 ${counts.models} · 규칙 ${counts.rules} · 계절 ${counts.seasonal}`)
// Neon Pool 이 열려 있으면 프로세스가 끝나지 않는다
process.exit(0)
