import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'

const btn = (p: Page, name: string | RegExp) =>
  p.getByRole('button', { name, exact: typeof name === 'string' })
const field = (p: Page, name: string) => p.getByLabel(name, { exact: true })
async function start(p: Page) {
  await p.goto('./')
  await expect(p.locator('.sheet')).toBeVisible()
  await p.evaluate(() => document.fonts.ready)
}
async function scan(p: Page) {
  const report = await new AxeBuilder({ page: p })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(report.violations.map((x) => [x.id, x.nodes[0].target, x.nodes[0].failureSummary])).toEqual([])
}
const saved = async (p: Page) => {
  await expect(btn(p, /저장됨/)).toBeVisible()
}
const drag = async (p: Page, target: string, dx: number, dy: number, steps = 6) => {
  const box = await p.locator(target).boundingBox()
  if (!box) throw Error('편집 대상 없음')
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + dx, y + dy, { steps })
}
test('드래그 60회 이동을 문서 변경·저장 한 번으로 처리', async ({ page: p }) => {
  await start(p)
  const before = await field(p, '가로 위치').inputValue()
  const width = await p.locator('.sheet').evaluate((x) => x.getBoundingClientRect().width)
  await p.evaluate(() => {
    const el = document.querySelector('.viewport')
    if (!el) throw Error()
    let count = 0
    el.addEventListener('pointermove', (e) => {
      if ((e as PointerEvent).buttons) el.setAttribute('data-samples', String(++count))
    })
  })
  await drag(p, '[data-id=title].hit', 74, 33, 60)
  await p.mouse.up()
  await expect(field(p, '가로 위치')).toHaveValue(String(Math.round(+before + (74 * 1200) / width)))
  await saved(p)
  const writes = await p.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const req = indexedDB.open('canvas-studio-v1')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => {
          const db = req.result
          const q = db.transaction('documents').objectStore('documents').get('active')
          q.onerror = () => reject(q.error)
          q.onsuccess = () => resolve(q.result?.revision ?? 0)
          db.close()
        }
      }),
  )
  const events = await p.locator('.viewport').getAttribute('data-samples')
  console.log({ events, writes })
  expect(writes).toBe(1)
  expect(Number(events)).toBeGreaterThan(1)
  await p.keyboard.press('Control+z')
  await expect(field(p, '가로 위치')).toHaveValue(before)
  await expect(btn(p, '실행 취소')).toBeDisabled()
  await p.keyboard.press('Control+Shift+z')
  await expect(field(p, '가로 위치')).not.toHaveValue(before)
})
test('Esc로 드래그를 취소하고 즉시 핸들 조절 후 실행 취소', async ({ page: p }) => {
  await start(p)
  await drag(p, '.hit.picked', 50, 25)
  await p.keyboard.press('Escape')
  await p.mouse.up()
  await expect(btn(p, '실행 취소')).toBeDisabled()
  await drag(p, '.handle.se', 55, 24)
  await p.mouse.up()
  expect(Number(await field(p, '너비').inputValue())).toBeGreaterThan(574)
  await btn(p, '실행 취소').click()
  await expect(field(p, '너비')).toHaveValue('574')
})
test('레이어 순서·잠금·숨김·복제와 삭제', async ({ page: p }) => {
  await start(p)
  await btn(p, '메인 타이틀 잠금').click()
  await expect(btn(p, '삭제')).toBeDisabled()
  await btn(p, '메인 타이틀 숨기기').click()
  await expect(p.locator('.sheet').getByText('Jeju')).toHaveCount(0)
  await btn(p, '레이어 보이기').click()
  await expect(btn(p, '메인 타이틀 잠금 해제')).toBeVisible()
  await expect(btn(p, '삭제')).toBeDisabled()
  await btn(p, '메인 타이틀 잠금 해제').click()
  await btn(p, '앞으로 한 단계').click()
  await expect(p.locator('.rowName').nth(2)).toHaveText('메인 타이틀')
  await p.keyboard.press('Control+d')
  await expect(btn(p, '메인 타이틀 복사')).toBeVisible()
  await p.keyboard.press('Delete')
  await expect(btn(p, '메인 타이틀 복사')).toHaveCount(0)
})
test('Tab만으로 레이어 선택에 도달하고 내보내기에서 초점 이동과 복귀', async ({ page: p }) => {
  await start(p)
  async function tabTo(name: string) {
    for (let i = 0; i < 50; i++) {
      await p.keyboard.press('Tab')
      if (await btn(p, name).evaluate((el) => el === document.activeElement)) return
    }
    throw Error(`Tab으로 ${name}에 도달할 수 없습니다.`)
  }
  await tabTo('내보내기')
  await p.keyboard.press('Enter')
  await expect(btn(p, '닫기')).toBeFocused()
  await p.keyboard.press('Tab')
  await expect(field(p, '파일 이름')).toBeFocused()
  await p.keyboard.press('Escape')
  await expect(btn(p, '내보내기')).toBeFocused()
  await tabTo('서브 타이틀')
  await p.keyboard.press('Enter')
  await p.keyboard.press('ArrowRight')
  await expect(field(p, '가로 위치')).toHaveValue('99')
  await p.keyboard.press('Control+z')
  await expect(field(p, '가로 위치')).toHaveValue('98')
})
test('한글 문구 편집·자동 저장·새로고침과 방향키 조작', async ({ page: p }) => {
  await start(p)
  await btn(p, '서브 타이틀').press('Enter')
  await field(p, '텍스트 내용').fill('제주의 가을')
  await saved(p)
  await p.reload()
  await btn(p, '서브 타이틀').click()
  await expect(field(p, '텍스트 내용')).toHaveValue('제주의 가을')
  await p.keyboard.press('Shift+ArrowRight')
  await expect(field(p, '가로 위치')).toHaveValue('108')
  await field(p, '가로 위치').fill('230')
  await field(p, '가로 위치').press('Enter')
  await expect(field(p, '가로 위치')).toHaveValue('230')
})
test('빈 시안 생성, 도형 추가 및 비율 변경 후 이전 시안 복원', async ({ page: p }) => {
  await start(p)
  await btn(p, '새 시안').click()
  await btn(p, '빈 상품 카드').click()
  await expect(p.getByText(/텍스트, 도형 또는/)).toBeVisible()
  await btn(p, '도형').click()
  await btn(p, '사각형').click()
  await btn(p, '아트보드').click()
  await field(p, '크기 선택').selectOption('1440x810')
  await expect(p.locator('.sheet .picture')).toHaveAttribute('viewBox', '0 0 1440 810')
  for (let i = 0; i < 3; i++) await btn(p, '실행 취소').click()
  await expect(btn(p, '메인 타이틀')).toBeVisible()
})
for (const width of [320, 390, 768, 1024, 1440]) {
  test(`반응형 편집과 대화상자 초점 복원 ${width}px`, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 800 })
    await start(p)
    const overflow = () =>
      p.evaluate(() => [
        document.body.scrollWidth > innerWidth,
        document.querySelector('.top')?.scrollWidth ?? 0,
        innerWidth,
      ])
    const [off, bar, screen] = await overflow()
    expect(off).toBe(false)
    expect(bar).toBeLessThanOrEqual(screen as number)
    if (width === 1440 || width === 390) await scan(p)
    if (width <= 768) {
      await btn(p, '속성 편집').click()
      await p.getByRole('dialog').getByLabel('텍스트 내용').fill('Busan')
      await expect(p.locator('.sheet').getByText('Busan')).toHaveCount(1)
      await p.keyboard.press('Escape')
      await expect(btn(p, '속성 편집')).toBeFocused()
      await btn(p, '레이어').click()
      await btn(p, '여행 기간').click()
      await p.keyboard.press('Escape')
    }
    await btn(p, '내보내기').press('Enter')
    await expect(btn(p, '닫기')).toBeFocused()
    if (width === 390) await scan(p)
    await p.keyboard.press('Escape')
    await expect(btn(p, '내보내기')).toBeFocused()
  })
}
test('긴 한글 문구와 줄바꿈은 글자 영역에 맞추고 원문 복원 시 크기도 복원', async ({ page: p }) => {
  await start(p)
  await btn(p, '서브 타이틀').click()
  const label = field(p, '텍스트 내용')
  const el = p.locator('.sheet text').nth(2)
  const original = await el.boundingBox()
  if (!original) throw Error('원본 문구의 경계를 확인하지 못했습니다.')
  await label.fill(
    '제주의 여름과 가을 사이에서 떠나는 길고 여유로운 가족 여행 기획전\n한 달만 만날 수 있는 특별한 혜택',
  )
  const bounds = await p.locator('.hit.picked').boundingBox()
  const glyph = await el.boundingBox()
  if (!bounds || !glyph) throw Error()
  expect(glyph.width).toBeLessThanOrEqual(bounds.width + 1)
  expect(glyph.height).toBeLessThanOrEqual(bounds.height + 1)
  expect(await el.locator('tspan').count()).toBe(2)
  await label.fill('여름, 제주로 떠나요')
  const restored = await el.boundingBox()
  if (!restored) throw Error('복원한 문구의 경계를 확인하지 못했습니다.')
  // 브라우저의 글꼴 측정 반올림 오차만 허용합니다.
  for (const key of ['x', 'y', 'width', 'height'] as const)
    expect(Math.abs(restored[key] - original[key])).toBeLessThan(0.5)
})
test('세로 시안 맞춤·미리보기와 키보드 스크롤', async ({ page: p }) => {
  await start(p)
  await btn(p, '아트보드').click()
  await field(p, '크기 선택').selectOption('1080x1920')
  const view = p.locator('.viewport')
  await expect.poll(() => view.evaluate((v) => v.scrollHeight - v.clientHeight)).toBeLessThanOrEqual(1)
  await btn(p, '미리보기').click()
  await expect(p.locator('[role="dialog"] .picture, dialog .picture')).toHaveAttribute(
    'viewBox',
    '0 0 1080 1920',
  )
  await p.keyboard.press('Escape')
  await btn(p, '원본 크기').click()
  await btn(p, '이동').click()
  await view.focus()
  const y = await view.evaluate((v) => v.scrollTop)
  await p.keyboard.press('ArrowDown')
  await expect.poll(() => view.evaluate((v) => v.scrollTop)).toBeGreaterThan(y)
  await btn(p, /화면에 맞추기/).click()
  await expect.poll(() => view.evaluate((v) => v.scrollHeight - v.clientHeight)).toBeLessThanOrEqual(1)
})
test('모바일 터치 이동, 격자 정렬, 미리보기와 속성 확인', async ({ browser }) => {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await start(p)
  await p.getByText('격자 맞춤').tap()
  const session = await p.context().newCDPSession(p)
  const box = await p.locator('.hit.picked').boundingBox()
  if (!box) throw Error()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: x + 38, y: y + 14 }],
  })
  // 마지막 이동 직후 손을 떼면 Chrome이 플링 제스처로 판정해 다음 탭을 소비할 수 있습니다.
  await p.waitForTimeout(160)
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(btn(p, '실행 취소')).toBeEnabled()
  await saved(p)
  await btn(p, '속성 편집').tap()
  await expect(p.getByRole('dialog')).toBeVisible()
  const next = Number(await p.getByRole('dialog').getByLabel('가로 위치').inputValue())
  expect(next).toBeGreaterThan(82)
  expect(next % 10).toBe(0)
  await btn(p, '닫기').tap()
  await btn(p, '미리보기').tap()
  await expect(p.getByRole('dialog').locator('.picture')).toBeVisible()
  await p.close()
})
test('SVG는 숨긴 요소와 편집용 제어점을 제외하고 문자 이스케이프 및 사진 내장', async ({ page: p }) => {
  await start(p)
  await btn(p, '새 시안').click()
  await btn(p, '제주 스테이 배너').click()
  await field(p, '텍스트 내용').fill('<봄 & 제주>')
  await btn(p, '브랜드 숨기기').click()
  await btn(p, '내보내기').click()
  await p.getByRole('radio', { name: 'SVG' }).check()
  await p.getByRole('checkbox', { name: '배경색 포함' }).uncheck()
  const [file] = await Promise.all([p.waitForEvent('download'), btn(p, 'SVG 다운로드').click()])
  const text = readFileSync(await file.path(), 'utf8')
  expect(text).toContain('&lt;봄 &amp; 제주&gt;')
  expect(text).toContain('data:image/webp;base64')
  expect(text).not.toMatch(/data-bg|class="handle|STAYFLOW|\.\/jeju/)
  expect(text).toContain('@font-face')
  expect(file.suggestedFilename()).toMatch(/\.svg$/)
})
test('PNG 2배 해상도 및 투명 배경을 실제 픽셀로 확인', async ({ page: p }) => {
  await start(p)
  await btn(p, '내보내기').click()
  await field(p, '해상도').selectOption('2')
  await p.getByRole('checkbox', { name: '배경색 포함' }).uncheck()
  const [file] = await Promise.all([p.waitForEvent('download'), btn(p, 'PNG 다운로드').click()])
  const data = readFileSync(await file.path())
  expect([data.readUInt32BE(16), data.readUInt32BE(20)]).toEqual([2400, 1800])
  const result = await p.evaluate(
    async (uri) => {
      const img = new Image()
      img.src = uri
      await img.decode()
      const c = document.createElement('canvas')
      c.width = 1200
      c.height = 900
      const ctx = c.getContext('2d')
      if (!ctx) throw Error()
      ctx.drawImage(img, 0, 0, 1200, 900)
      return [ctx.getImageData(5, 5, 1, 1).data[3], ctx.getImageData(900, 200, 1, 1).data[3]]
    },
    `data:image/png;base64,${data.toString('base64')}`,
  )
  expect(result).toEqual([0, 255])
})
test('잘못된 첨부 파일 차단 후 정상 파일 추가', async ({ page: p }) => {
  await start(p)
  await btn(p, '이미지').click()
  const file = p.locator('input[type=file]')
  await file.setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: Buffer.from('bad') })
  await expect(p.getByRole('alert')).toContainText('이미지를 읽을 수 없습니다')
  await file.setInputFiles('public/jeju9.webp')
  await expect(btn(p, 'jeju9.webp')).toBeVisible()
})
