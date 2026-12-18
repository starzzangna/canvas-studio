import fontUrl from 'pretendard/dist/web/variable/woff2/PretendardVariable.woff2?url'
function dataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
async function embedded(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw Error('리소스 조회 실패')
  return dataUrl(await response.blob())
}
function canvas(w: number, h: number) {
  const surface = document.createElement('canvas')
  surface.width = w
  surface.height = h
  const ctx = surface.getContext('2d')
  if (!ctx) throw Error('캔버스 생성 실패')
  return ctx
}
export async function importImage(file: File) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024)
    throw Error('8MB 이하의 PNG, JPEG, WebP 파일을 선택하세요.')
  const bitmap = await createImageBitmap(file).catch(() => {
    throw Error('이미지를 읽을 수 없습니다. 다른 파일을 선택하세요.')
  })
  try {
    const k = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height))
    const ctx = canvas(Math.max(1, Math.round(k * bitmap.width)), Math.max(1, Math.round(k * bitmap.height)))
    ctx.drawImage(bitmap, 0, 0, ctx.canvas.width, ctx.canvas.height)
    return { src: ctx.canvas.toDataURL('image/webp', 0.9), ratio: bitmap.width / bitmap.height }
  } finally {
    bitmap.close()
  }
}
export async function renderFile(source: SVGSVGElement, format: string, scale: number, bg: boolean) {
  const svg = source.cloneNode(true) as SVGSVGElement
  const { width, height } = source.viewBox.baseVal
  svg.setAttribute('width', String(width))
  svg.setAttribute('height', String(height))
  svg.removeAttribute('class')
  svg.removeAttribute('aria-hidden')
  if (!bg) svg.querySelector('[data-bg]')?.remove()
  for (const img of svg.querySelectorAll('image')) {
    const href = img.getAttribute('href')
    if (href && !href.startsWith('data:')) img.setAttribute('href', await embedded(href))
  }
  if (svg.querySelector('text[font-family^="Pretendard"]')) {
    const license = await fetch('./licenses/pretendard.txt')
    if (!license.ok) throw Error('글꼴 라이선스를 불러오지 못했습니다.')
    const metadata = document.createElementNS('http://www.w3.org/2000/svg', 'metadata')
    metadata.textContent = await license.text()
    svg.prepend(metadata)
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style')
    style.textContent = `@font-face{font-family:Pretendard;src:url(${await embedded(fontUrl)}) format("woff2");font-weight:100 900}`
    svg.prepend(style)
  }
  const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml;charset=utf-8' })
  if (format === 'SVG') return blob
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const ctx = canvas(width * scale, height * scale)
    ctx.drawImage(img, 0, 0, width * scale, height * scale)
    return await new Promise<Blob>((resolve, reject) =>
      ctx.canvas.toBlob((b) => (b ? resolve(b) : reject(Error('이미지 변환 실패'))), 'image/png'),
    )
  } finally {
    URL.revokeObjectURL(url)
  }
}
export function download(blob: Blob, title: string, format: string) {
  const a = document.createElement('a')
  a.download = `${title.replace(/[\\/:*?"<>|]/g, '_').trim() || 'design'}.${format.toLowerCase()}`
  a.href = URL.createObjectURL(blob)
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
