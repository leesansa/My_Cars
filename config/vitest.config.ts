// 단위 테스트 설정. 도메인 로직 · route handler 를 Node 환경에서 돌린다 (DB 테스트는 PGlite 메모리 DB)
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  // PGlite(WASM Postgres) 테스트가 많아 병렬로 돌면 5초 기본값을 넘길 수 있다
  test: { include: ['src/**/*.test.ts'], testTimeout: 15_000 },
})
