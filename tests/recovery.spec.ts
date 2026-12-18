import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
const button = (p: Page, name: string | RegExp) =>
  p.getByRole('button', { name, exact: typeof name === 'string' })
const title = (p: Page) => p.getByRole('textbox', { name: '텍스트 내용' })
async function ready(p: Page) {
  await p.goto('./')
  await expect(title(p)).toHaveValue('Jeju')
}
test('두 탭의 저장 충돌 시 현재 시안을 내보내고 먼저 저장된 최신본을 보존', async ({ page: p, context }) => {
  const second = await context.newPage()
  await Promise.all([ready(p), ready(second)])
  await title(p).fill('먼저 저장')
  await expect(button(p, /저장됨/)).toBeVisible()
  await title(second).fill('두 번째 탭')
  const conflict = button(second, '다른 탭의 수정사항을 확인하세요')
  await conflict.click()
  await button(second, '내 시안 내보내기').press('Enter')
  await expect(button(second, '닫기')).toBeFocused()
  await expect(second.getByRole('radio', { name: '작업 파일' })).toBeChecked()
  await second.getByRole('radio', { name: 'SVG' }).check()
  const [file] = await Promise.all([second.waitForEvent('download'), button(second, 'SVG 다운로드').click()])
  expect(readFileSync(await file.path(), 'utf8')).toContain('두 번째 탭')
  await expect(title(second)).toHaveValue('두 번째 탭')
  await conflict.click()
  await button(second, '변경을 버리고 최신본 불러오기').click()
  await expect(title(second)).toHaveValue('먼저 저장')
  await p.reload()
  await expect(title(p)).toHaveValue('먼저 저장')
})
test('손상된 작업 파일을 거절한 뒤 정상 백업에서 레이어·첨부 사진을 복원하고 되돌리기', async ({
  page: p,
}) => {
  await ready(p)
  await title(p).fill('포스터 원본')
  await button(p, '여행 기간 숨기기').click()
  await button(p, '이미지').click()
  await p.locator('input[type=file]').setInputFiles('public/jeju9.webp')
  await expect(button(p, 'jeju9.webp')).toBeVisible()
  await button(p, '내보내기').click()
  await p.getByRole('radio', { name: '작업 파일' }).check()
  const [file] = await Promise.all([p.waitForEvent('download'), button(p, 'JSON 다운로드').click()])
  expect(file.suggestedFilename()).toMatch(/\.canvas\.json$/)
  await button(p, '새 시안').click()
  await button(p, '빈 상품 카드').click()
  await button(p, '새 시안').click()
  const input = p.locator('input[type=file]')
  const hostile = JSON.parse(readFileSync(await file.path(), 'utf8'))
  hostile.doc.layers.at(-1).src = 'https://example.org/image.png'
  await input.setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(hostile)),
  })
  await expect(p.getByRole('alert')).toContainText('작업 파일을 열지 못했습니다')
  await expect(p.locator('.sheet image')).toHaveCount(0)
  await input.setInputFiles(await file.path())
  await expect(title(p)).toHaveValue('포스터 원본')
  await expect(button(p, '여행 기간 보이기')).toBeVisible()
  await expect(p.locator('.sheet image')).toHaveAttribute('href', /^data:image\/webp;base64,/)
  await button(p, '실행 취소').click()
  await expect(p.getByText(/텍스트, 도형 또는/)).toBeVisible()
})
test('첫 저장 트랜잭션 중단 후 재시도와 새로고침 복원', async ({ page: p }) => {
  await p.addInitScript(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      const result = put.call(this, value, key)
      if (key === 'active') {
        IDBObjectStore.prototype.put = put
        this.transaction.abort()
      }
      return result
    }
  })
  await ready(p)
  await title(p).fill('작업 중')
  await button(p, '저장 실패 · 다시 시도').click()
  await button(p, '다시 시도').click()
  await expect(button(p, /저장됨/)).toBeVisible()
  await p.reload()
  await expect(title(p)).toHaveValue('작업 중')
})
test('읽기 실패 후 기존 시안을 덮어쓰지 않고 재조회', async ({ page: p }) => {
  await ready(p)
  await title(p).fill('원본')
  await expect(button(p, /저장됨/)).toBeVisible()
  await p.addInitScript(() => {
    const get = IDBObjectStore.prototype.get
    IDBObjectStore.prototype.get = function (key) {
      const result = get.call(this, key)
      if (key === 'active') {
        IDBObjectStore.prototype.get = get
        this.transaction.abort()
      }
      return result
    }
  })
  await p.reload()
  await button(p, '다시 불러오기').click()
  await expect(title(p)).toHaveValue('원본')
})
test('PNG 인코딩 오류 후 재시도하고 편집 내용 유지', async ({ page: p }) => {
  await ready(p)
  await p.evaluate(() => {
    const original = HTMLCanvasElement.prototype.toBlob
    HTMLCanvasElement.prototype.toBlob = (done) => {
      HTMLCanvasElement.prototype.toBlob = original
      done(null)
    }
  })
  await title(p).fill('새로운 여행')
  await button(p, '내보내기').click()
  await button(p, 'PNG 다운로드').click()
  await expect(p.getByRole('alert')).toContainText('파일을 만들지 못했습니다')
  const [file] = await Promise.all([p.waitForEvent('download'), button(p, '다시 시도').click()])
  expect(readFileSync(await file.path()).readUInt32BE(16)).toBe(1200)
  await expect(title(p)).toHaveValue('새로운 여행')
})
