// 데모 진입 → 대시보드 → 항목 상세 → 지도 화면 이동 (외부 API 결과는 보지 않고 이동만 확인)
import { expect, test } from '@playwright/test'

test('데모로 대시보드 · 정비 상세 · 지도까지 이동한다', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '데모로 둘러보기' }).click()

  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByText('데모 모드 ·')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('정비 현황')

  const attention = page.getByRole('region', { name: '먼저 확인할 정비' })
  await attention.getByRole('link').first().click()

  await expect(page).toHaveURL(/\/maintenance\/[A-Z_0-9]+$/)
  const itemCode = page.url().split('/').pop()
  await page.getByRole('navigation', { name: '정비소와 부품 가격 조회' }).getByRole('link').first().click()

  await expect(page).toHaveURL((url) => url.pathname === '/map' && url.searchParams.get('item') === itemCode)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('내 주변 장소 찾기')
})
