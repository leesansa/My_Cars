// E2E: 데모 흐름 1개를 모바일 · 데스크톱에서 (설계 14장). 대상 주소는 BASE_URL (기본 로컬 dev 서버)
// CI 는 운영 배포 뒤 smoke.yml 에서 운영 주소로 돌린다
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: '../e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: process.env.BASE_URL ?? 'http://localhost:3000', trace: 'retain-on-failure' },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
})
