import { memo, useRef, useState, useLayoutEffect, type RefObject, type PointerEvent } from 'react'
import { Minus, Plus, Maximize } from 'lucide-react'
import { type Sheet, type Layer, type Handle, clamp, project, patch } from './model'
import { Art } from './Art'

const Drawing = memo(function Drawing({ item: l }: { item: Layer }) {
  return (
    <g
      transform={`translate(${l.x} ${l.y}) rotate(${l.angle} ${l.w / 2} ${l.h / 2})`}
      opacity={l.opacity / 100}
    >
      <Art l={l} />
    </g>
  )
})
export function Picture({ doc, reference }: { doc: Sheet; reference?: RefObject<SVGSVGElement | null> }) {
  return (
    <svg ref={reference} viewBox={`0 0 ${doc.width} ${doc.height}`} aria-hidden="true" className="picture">
      <rect data-bg="" width={doc.width} height={doc.height} fill={doc.bg} />
      {doc.layers.map((l) => !l.hidden && <Drawing key={l.id} item={l} />)}
    </svg>
  )
}
type Drag = {
  layer: Layer | null
  handle: Handle
  fromX: number
  fromY: number
  zoom: number
  id: number
  left: number
  top: number
  origin: Sheet
  next: Sheet
}
type Props = {
  doc: Sheet
  reference: RefObject<SVGSVGElement | null>
  selected: string
  select: (id: string) => void
  update: (doc: Sheet) => void
  pan: boolean
  snap: boolean
  inspect: () => void
}
export function Board({ doc, selected, select, update, pan, snap, reference, inspect }: Props) {
  const viewport = useRef<HTMLElement>(null)
  const [fit, setFit] = useState(0.4)
  const [override, zoom] = useState<number | null>(null)
  const [preview, show] = useState<Sheet | null>(null)
  const drag = useRef<Drag | null>(null)
  const frame = useRef(0)
  const scale = override ?? fit
  const page = preview ?? doc
  const l = page.layers.find((x) => x.id === selected)
  useLayoutEffect(() => {
    const el = viewport.current
    if (!el) return
    const resize = () => {
      const pad = window.matchMedia('(max-width: 800px)').matches ? 32 : 84
      setFit(
        Math.max(0.05, Math.min((el.clientWidth - pad) / doc.width, (el.clientHeight - 64) / doc.height, 1)),
      )
    }
    resize()
    const obs = new ResizeObserver(resize)
    obs.observe(el)
    return () => obs.disconnect()
  }, [doc.width, doc.height])
  useLayoutEffect(() => {
    const view = viewport.current
    if (view) {
      view.scrollLeft = (view.scrollWidth - view.clientWidth) / 2
      view.scrollTop = (view.scrollHeight - view.clientHeight) / 2
    }
  }, [scale, doc.width, doc.height])
  useLayoutEffect(() => {
    function reset() {
      cancelAnimationFrame(frame.current)
      frame.current = 0
      drag.current = null
      show(null)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && drag.current) {
        e.stopImmediatePropagation()
        reset()
      }
    }
    window.addEventListener('keydown', key, true)
    window.addEventListener('blur', reset)
    return () => {
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('blur', reset)
      cancelAnimationFrame(frame.current)
    }
  }, [])
  function start(e: PointerEvent<HTMLElement>) {
    const el = viewport.current
    if (!el || e.button !== 0 || drag.current || !e.isPrimary) return
    const target = e.target as HTMLElement
    const layer = doc.layers.find((x) => x.id === target.dataset.id)
    if (!pan) select(layer?.id ?? '')
    if (!pan && (!layer || layer.locked)) return
    el.setPointerCapture(e.pointerId)
    drag.current = {
      fromX: e.clientX,
      fromY: e.clientY,
      left: el.scrollLeft,
      top: el.scrollTop,
      layer: pan ? null : (layer ?? null),
      handle: (target.dataset.handle as Handle) || 'move',
      id: e.pointerId,
      zoom: scale,
      origin: doc,
      next: doc,
    }
  }
  function move(e: PointerEvent<HTMLElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.fromX,
      dy = e.clientY - d.fromY
    if (!d.layer) {
      e.currentTarget.scrollLeft = d.left - dx
      e.currentTarget.scrollTop = d.top - dy
      return
    }
    d.next =
      dx || dy
        ? patch(
            d.origin,
            d.layer.id,
            project(d.layer, d.handle, dx / d.zoom, dy / d.zoom, snap && !e.altKey, e.shiftKey),
          )
        : d.origin
    if (!frame.current)
      frame.current = requestAnimationFrame(() => {
        frame.current = 0
        if (d === drag.current) show(d.next)
      })
  }
  function end(e: PointerEvent<HTMLElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    if (e.type === 'pointerup' && doc === d.origin) {
      move(e)
      if (d.next !== doc) update(d.next)
    }
    drag.current = null
    cancelAnimationFrame(frame.current)
    frame.current = 0
    show(null)
  }
  return (
    <div className="board">
      <section
        ref={viewport}
        aria-label="시안 편집 영역"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: 확대 후 키보드로 시안을 스크롤할 수 있어야 합니다.
        tabIndex={0}
        className={`viewport${pan ? ' panning' : ''}`}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
      >
        <div className="sheetSpace">
          <div className="sheet" style={{ width: page.width * scale, height: page.height * scale }}>
            <span className="dimensions">
              {page.width} × {page.height} px
            </span>
            <Picture doc={page} reference={reference} />
            {page.layers.map(
              (item) =>
                !item.hidden &&
                !item.locked && (
                  <div
                    key={item.id}
                    data-id={item.id}
                    className={item.id === selected ? 'hit picked' : 'hit'}
                    aria-hidden="true"
                    style={{
                      left: item.x * scale,
                      top: item.y * scale,
                      width: item.w * scale,
                      height: item.h * scale,
                      transform: `rotate(${item.angle}deg)`,
                    }}
                  />
                ),
            )}
            {l && !l.hidden && !l.locked && !pan && (
              <div
                className="bounds"
                style={{
                  left: l.x * scale,
                  top: l.y * scale,
                  width: l.w * scale,
                  height: l.h * scale,
                  transform: `rotate(${l.angle}deg)`,
                }}
              >
                {['nw', 'ne', 'sw', 'se'].map((v) => (
                  <span key={v} data-handle={v} data-id={l.id} className={`handle ${v}`} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
      <div className="zoom group">
        <button
          type="button"
          title="축소"
          aria-label="축소"
          onClick={() => zoom(clamp(scale / 1.25, 0.04, 3))}
        >
          <Minus />
        </button>
        <button
          type="button"
          aria-label={`화면에 맞추기, 현재 ${Math.round(scale * 100)}%`}
          title="화면에 맞추기"
          onClick={() => zoom(null)}
        >
          {Math.round(scale * 100)}%
        </button>
        <button
          type="button"
          aria-label="확대"
          title="확대"
          onClick={() => zoom(clamp(scale * 1.25, 0.04, 3))}
        >
          <Plus />
        </button>
        <i />
        <button type="button" aria-label="원본 크기" title="원본 크기" onClick={() => zoom(1)}>
          <Maximize />
        </button>
      </div>
      {l && (
        <button type="button" className="mobileEdit" onClick={inspect}>
          속성 편집
        </button>
      )}
    </div>
  )
}
