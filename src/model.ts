export type Kind = 'text' | 'rect' | 'ellipse' | 'photo' | 'coast' | 'sun' | 'flourish' | 'birds'
export type Layer = {
  id: string
  name: string
  kind: Kind
  x: number
  y: number
  w: number
  h: number
  angle: number
  opacity: number
  fill: string
  hidden: boolean
  locked: boolean
  radius: number
  text: string
  size: number
  font: 'sans' | 'serif' | 'italic'
  weight: number
  align: 'start' | 'middle' | 'end'
  spacing: number
  src: string
}
export type Sheet = { title: string; width: number; height: number; bg: string; layers: Layer[] }
export const limit = 80
export const names: Record<Kind, string> = {
  text: '텍스트',
  rect: '사각형',
  ellipse: '원',
  photo: '이미지',
  coast: '제주 해안',
  sun: '태양',
  flourish: '밑줄',
  birds: '갈매기',
}
export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
export function layer(
  kind: Kind,
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  props: Partial<Layer> = {},
): Layer {
  return {
    id,
    name: names[kind],
    kind,
    x,
    y,
    w,
    h,
    fill,
    angle: 0,
    opacity: 100,
    hidden: false,
    locked: false,
    radius: 0,
    text: '',
    size: 56,
    font: 'sans',
    weight: 700,
    align: 'start',
    spacing: 0,
    src: '',
    ...props,
  }
}
const cream = '#fff6da'
export function jeju(): Sheet {
  return {
    title: '제주 여름 여행 포스터',
    width: 1200,
    height: 900,
    bg: '#187aec',
    layers: [
      layer('sun', 'sun', 813, 123, 262, 262, '#ffac26', { name: '오렌지빛 태양' }),
      layer('coast', 'coast', 0, 246, 1200, 654, '#05bbc7', { name: '제주 해안 일러스트', locked: true }),
      layer('birds', 'birds', 677, 148, 119, 90, '#102756'),
      layer('text', 'eyebrow', 98, 90, 560, 54, cream, {
        name: '상단 문구',
        text: 'SUMMER ESCAPE',
        size: 30,
        weight: 700,
        spacing: 8,
      }),
      layer('text', 'title', 82, 132, 574, 291, cream, {
        name: '메인 타이틀',
        text: 'Jeju',
        font: 'italic',
        size: 260,
        weight: 700,
        spacing: -16,
      }),
      layer('flourish', 'swoosh', 94, 418, 465, 48, '#ffcd45', { name: '브러시 밑줄' }),
      layer('text', 'subtitle', 98, 473, 620, 74, '#ffffff', {
        text: '여름, 제주로 떠나요',
        name: '서브 타이틀',
        size: 52,
        spacing: -2,
        weight: 800,
      }),
      layer('text', 'date', 101, 548, 530, 46, '#ffffff', {
        text: '07. 01  —  08. 31',
        name: '여행 기간',
        size: 29,
        spacing: 3,
        weight: 600,
      }),
    ],
  }
}
export function template(type: 'jeju' | 'photo' | 'blank'): Sheet {
  if (type === 'jeju') return jeju()
  if (type === 'blank') return { title: '새 디자인', width: 1080, height: 1080, bg: '#ffffff', layers: [] }
  return {
    title: '제주 스테이 배너',
    width: 1440,
    height: 810,
    bg: '#d7e5f6',
    layers: [
      layer('photo', 'sky', 0, 0, 1440, 810, '#111111', {
        src: './jeju10.webp',
        name: '성산 바다',
        locked: true,
      }),
      layer('text', 'small', 90, 75, 860, 60, '#082d55', {
        text: 'STAYFLOW     /     JEJU ISLAND',
        name: '브랜드',
        size: 26,
        spacing: 6,
      }),
      layer('text', 'title', 82, 146, 1020, 151, '#082d55', {
        text: '잠시, 제주에서',
        name: '메인 타이틀',
        size: 117,
        spacing: -6,
        weight: 800,
      }),
      layer('text', 'sub', 94, 323, 930, 68, '#082d55', {
        text: '오션뷰 숙소 기획전    ·    최대 30% 할인',
        name: '혜택',
        size: 38,
        weight: 500,
      }),
    ],
  }
}
export const artboards = [
  [1200, 900, '포스터'],
  [1440, 810, '메인 배너'],
  [1080, 1080, '상품 카드'],
  [1080, 1350, '피드'],
  [1080, 1920, '스토리'],
] as const
export function resize(doc: Sheet, width: number, height: number) {
  const sx = width / doc.width,
    sy = height / doc.height
  // 기준 폭의 비율을 사용해 가로와 세로 규격을 오갈 때 요소가 계속 작아지지 않게 합니다.
  const s = Math.min(width, (height * 4) / 3) / Math.min(doc.width, (doc.height * 4) / 3)
  return {
    ...doc,
    width,
    height,
    layers: doc.layers.map((l) => {
      const fill = l.kind === 'coast' || (l.kind === 'photo' && l.w === doc.width && l.h === doc.height)
      return {
        ...l,
        x: Math.round(l.x * sx),
        y: Math.round(l.y * sy),
        w: Math.max(10, Math.round(l.w * (fill ? sx : s))),
        h: Math.max(10, Math.round(l.h * (fill ? sy : s))),
        size: Math.max(8, Math.round(l.size * s)),
        spacing: Math.round(l.spacing * s),
      }
    }),
  }
}
export function patch(doc: Sheet, id: string, changes: Partial<Layer>) {
  const old = doc.layers.find((l) => l.id === id)
  if (!old || Object.entries(changes).every(([k, v]) => old[k as keyof Layer] === v)) return doc
  if (old.locked && changes.locked === undefined && changes.hidden === undefined) return doc
  return { ...doc, layers: doc.layers.map((l) => (l === old ? { ...l, ...changes } : l)) }
}
export function reorder(doc: Sheet, id: string, by: number) {
  const list = doc.layers.slice(),
    i = list.findIndex((l) => l.id === id),
    to = i + by
  if (i < 0 || to < 0 || to >= list.length || list[i].locked) return doc
  list.splice(to, 0, ...list.splice(i, 1))
  return { ...doc, layers: list }
}
export type History = { doc: Sheet; past: Sheet[]; future: Sheet[]; group?: string }
export const initial = (doc: Sheet): History => ({ doc, past: [], future: [] })
export function push(state: History, next: Sheet, group?: string): History {
  if (next === state.doc) return state
  const join = group && state.group === group
  return {
    doc: next,
    past: join ? state.past : [...state.past.slice(1 - limit), state.doc],
    future: [],
    group,
  }
}
export function undo(state: History): History {
  const doc = state.past.at(-1)
  return doc ? { doc, past: state.past.slice(0, -1), future: [state.doc, ...state.future] } : state
}
export function redo(state: History): History {
  const doc = state.future[0]
  return doc ? { doc, past: [...state.past, state.doc], future: state.future.slice(1) } : state
}
export type Handle = 'move' | 'nw' | 'ne' | 'sw' | 'se'
export function project(l: Layer, handle: Handle, dx: number, dy: number, grid: boolean, ratio: boolean) {
  const snap = (v: number) => Math.round(v / (grid ? 10 : 1)) * (grid ? 10 : 1)
  if (handle === 'move') return { x: snap(l.x + dx), y: snap(l.y + dy) }
  const a = (l.angle * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a)
  const x = handle.endsWith('w') ? -1 : 1,
    y = handle.startsWith('n') ? -1 : 1
  let w = clamp(snap(l.w + x * (dx * c + dy * s)), 10, 5000),
    h = clamp(snap(l.h + y * (dy * c - dx * s)), 10, 5000)
  if (ratio) {
    const scale = clamp(
      Math.abs(w / l.w - 1) > Math.abs(h / l.h - 1) ? w / l.w : h / l.h,
      10 / Math.min(l.w, l.h),
      5000 / Math.max(l.w, l.h),
    )
    w = Math.round(l.w * scale)
    h = Math.round(l.h * scale)
  }
  const u = (x * (w - l.w)) / 2,
    v = (y * (h - l.h)) / 2
  return {
    w,
    h,
    x: Math.round(l.x + (l.w - w) / 2 + c * u - s * v),
    y: Math.round(l.y + (l.h - h) / 2 + s * u + c * v),
    ...(l.kind === 'text'
      ? { size: clamp(Math.round((l.size * h) / l.h), 8, 900), spacing: Math.round((l.spacing * w) / l.w) }
      : {}),
  }
}
