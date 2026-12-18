import { useState, type ReactNode } from 'react'
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignVerticalJustifyCenter,
  AlignHorizontalJustifyCenter,
  AlignStartVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignEndHorizontal,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
  Type,
  Square,
  Circle,
  Image as Photo,
  Shapes,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  Layers as Stack,
  RotateCw,
  Check,
  ChevronDown,
} from 'lucide-react'
import { Button, Select, Switch } from '@forma-ui/react'
import { type Layer, type Sheet, clamp, artboards, resize } from './model'

export function Tool({
  name,
  icon,
  action,
  pressed,
  disabled,
  shortcut,
}: {
  name: string
  icon: ReactNode
  action: () => void
  pressed?: boolean
  disabled?: boolean
  shortcut?: string
}) {
  return (
    <button
      type="button"
      className="tool"
      title={name + (shortcut ? ` (${shortcut})` : '')}
      aria-label={name}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={action}
    >
      {icon}
    </button>
  )
}

function NumberField({
  name,
  label,
  n,
  set,
  min = -5000,
  max = 5000,
}: {
  name: string
  label: ReactNode
  n: number
  set: (n: number) => void
  min?: number
  max?: number
}) {
  const [draft, type] = useState<string | null>(null)
  return (
    <label className="numeric">
      <span aria-hidden="true">{label}</span>
      <input
        type="number"
        aria-label={name}
        value={draft ?? n}
        min={min}
        max={max}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') {
            type(null)
            e.stopPropagation()
          }
        }}
        onChange={(e) => type(e.target.value)}
        onBlur={() => {
          if (draft?.trim() && Number.isFinite(+draft)) set(clamp(Math.round(+draft), min, max))
          type(null)
        }}
      />
    </label>
  )
}
function Color({ name, value, change }: { name: string; value: string; change: (s: string) => void }) {
  const [hex, edit] = useState<string | null>(null)
  return (
    <div className="colorRow">
      <div className="colorField">
        <input type="color" aria-label={name} value={value} onChange={(e) => change(e.target.value)} />
        <input
          aria-label={`${name} HEX`}
          type="text"
          maxLength={7}
          value={hex ?? value.toUpperCase()}
          onChange={(e) => edit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
          onBlur={() => {
            if (hex && /^#?[a-f\d]{6}$/i.test(hex)) change(`#${hex.replace('#', '')}`)
            edit(null)
          }}
        />
      </div>
      <div className="swatches">
        {['#fff6da', '#182544', '#187aec', '#ffac26', '#ff613c'].map((v) => (
          <button
            key={v}
            aria-label={`${name} ${v}`}
            type="button"
            style={{ backgroundColor: v, color: v === '#182544' || v === '#187aec' ? 'white' : '#111' }}
            onClick={() => change(v)}
          >
            {v === value && <Check />}
          </button>
        ))}
      </div>
    </div>
  )
}
type Change = (doc: Sheet, group?: string) => void
type Props = {
  doc: Sheet
  item?: Layer
  update: Change
  modify: (p: Partial<Layer>, group?: string) => void
  finish: () => void
  select: (s: string) => void
  order: (by: number) => void
  duplicate: () => void
  remove: () => void
}
export function Layers({ doc, item, select, order, duplicate, remove, update }: Props) {
  const idx = item ? doc.layers.indexOf(item) : -1
  return (
    <>
      <div className="panelTitle">
        <h2>레이어</h2>
        <span className="counter">{doc.layers.length}</span>
      </div>
      <div className="rows">
        {!doc.layers.length && <p className="empty">텍스트, 도형 또는 이미지를 추가해 보세요.</p>}
        {doc.layers
          .slice()
          .reverse()
          .map((l) => {
            const Icon =
              l.kind === 'text'
                ? Type
                : l.kind === 'photo'
                  ? Photo
                  : l.kind === 'rect'
                    ? Square
                    : l.kind === 'ellipse'
                      ? Circle
                      : Shapes
            const toggle = (field: 'locked' | 'hidden') =>
              update({ ...doc, layers: doc.layers.map((x) => (x === l ? { ...x, [field]: !x[field] } : x)) })
            return (
              <div
                className={`layerRow${l === item ? ' current' : ''}${l.hidden ? ' faded' : ''}`}
                key={l.id}
              >
                <button
                  type="button"
                  aria-pressed={l === item}
                  onClick={() => select(l.id)}
                  className="rowName"
                >
                  <Icon />
                  <span>{l.name}</span>
                </button>
                <Tool
                  name={l.name + (l.locked ? ' 잠금 해제' : ' 잠금')}
                  icon={l.locked ? <Lock /> : <LockOpen />}
                  action={() => toggle('locked')}
                />
                <Tool
                  name={l.name + (l.hidden ? ' 보이기' : ' 숨기기')}
                  icon={l.hidden ? <EyeOff /> : <Eye />}
                  action={() => toggle('hidden')}
                />
              </div>
            )
          })}
      </div>
      <div className="layerActions">
        <Tool
          name="앞으로 한 단계"
          icon={<ArrowUp />}
          action={() => order(1)}
          disabled={!item || item.locked || idx === doc.layers.length - 1}
        />
        <Tool
          name="뒤로 한 단계"
          icon={<ArrowDown />}
          action={() => order(-1)}
          disabled={!item || item.locked || idx === 0}
        />
        <Tool
          name="복제"
          shortcut="Ctrl+D"
          icon={<Copy />}
          action={duplicate}
          disabled={!item || doc.layers.length >= 100}
        />
        <Tool
          name="삭제"
          shortcut="Delete"
          icon={<Trash2 />}
          action={remove}
          disabled={!item || item.locked}
        />
      </div>
    </>
  )
}
export function Inspector({ doc, item: l, modify, finish, select, update }: Props) {
  const [tab, setTab] = useState<'layer' | 'page'>('layer')
  const isPage = !l || tab === 'page'
  return (
    <>
      <div className="tabbar">
        <button type="button" disabled={!l} onClick={() => setTab('layer')} aria-pressed={!isPage}>
          속성
        </button>
        <button type="button" onClick={() => setTab('page')} aria-pressed={isPage}>
          아트보드
        </button>
      </div>
      <form className="inspectorBody" onSubmit={(e) => e.preventDefault()} onBlur={finish}>
        {isPage || !l ? (
          <div>
            <section>
              <h3>아트보드 크기</h3>
              <Select
                label="크기 선택"
                value={`${doc.width}x${doc.height}`}
                onChange={(e) => {
                  const [w, h] = e.target.value.split('x').map(Number)
                  update(resize(doc, w, h))
                }}
              >
                {artboards.map(([w, h, name]) => (
                  <option key={name} value={`${w}x${h}`}>
                    {name} · {w} × {h}
                  </option>
                ))}
              </Select>
            </section>
            <section>
              <h3>배경색</h3>
              <Color name="배경색" value={doc.bg} change={(bg) => update({ ...doc, bg }, 'background')} />
            </section>
            <section>
              <h3>화면 비율 변경</h3>
              <p>레이어 위치와 크기를 새 비율에 맞게 조정합니다. 변경 후 문구와 그림 배치를 확인하세요.</p>
            </section>
          </div>
        ) : (
          <>
            <section>
              <div className="between">
                <h3>위치 및 크기</h3>
                <Tool name="선택 해제" icon={<Stack />} action={() => select('')} />
              </div>
              {l.locked || l.hidden ? (
                <Button
                  variant="outline"
                  onClick={() => modify(l.hidden ? { hidden: false } : { locked: false })}
                >
                  {l.hidden ? '레이어 보이기' : '잠금 해제'}
                </Button>
              ) : null}
              <fieldset disabled={l.locked || l.hidden}>
                <div className="segments align">
                  {[
                    ['왼쪽 정렬', <AlignStartVertical key="left" />, { x: 0 }],
                    [
                      '가로 중앙 정렬',
                      <AlignHorizontalJustifyCenter key="cx" />,
                      { x: Math.round((doc.width - l.w) / 2) },
                    ],
                    ['오른쪽 정렬', <AlignEndVertical key="right" />, { x: doc.width - l.w }],
                    ['위쪽 정렬', <AlignStartHorizontal key="top" />, { y: 0 }],
                    [
                      '세로 중앙 정렬',
                      <AlignVerticalJustifyCenter key="cy" />,
                      { y: Math.round((doc.height - l.h) / 2) },
                    ],
                    ['아래쪽 정렬', <AlignEndHorizontal key="bottom" />, { y: doc.height - l.h }],
                  ].map(([name, icon, patch]) => (
                    <Tool
                      key={String(name)}
                      name={String(name)}
                      icon={icon as ReactNode}
                      action={() => modify(patch as Partial<Layer>)}
                    />
                  ))}
                </div>
                <div className="pair">
                  <NumberField name="가로 위치" label="X" n={l.x} set={(x) => modify({ x })} />
                  <NumberField name="세로 위치" label="Y" n={l.y} set={(y) => modify({ y })} />
                  <NumberField name="너비" label="W" n={l.w} min={10} set={(w) => modify({ w })} />
                  <NumberField name="높이" label="H" n={l.h} min={10} set={(h) => modify({ h })} />
                  <NumberField
                    name="회전 각도"
                    label={<RotateCw />}
                    min={-360}
                    max={360}
                    n={l.angle}
                    set={(angle) => modify({ angle })}
                  />
                  {l.kind === 'rect' && (
                    <NumberField
                      name="모서리"
                      label="R"
                      n={l.radius}
                      min={0}
                      set={(radius) => modify({ radius })}
                    />
                  )}
                </div>
              </fieldset>
            </section>
            <fieldset disabled={l.locked || l.hidden}>
              {l.kind === 'text' && (
                <section className="textPanel">
                  <h3>텍스트</h3>
                  <textarea
                    aria-label="텍스트 내용"
                    maxLength={300}
                    value={l.text}
                    rows={2}
                    onChange={(e) => modify({ text: e.target.value }, 'text')}
                  />
                  <p>긴 문구는 영역에 맞춰 작아집니다. Enter로 줄을 나눌 수 있습니다.</p>
                  <div className="font">
                    <select
                      aria-label="글꼴"
                      value={l.font}
                      onChange={(e) => modify({ font: e.target.value as Layer['font'] })}
                    >
                      <option value="sans">Pretendard</option>
                      <option value="serif">Georgia</option>
                      <option value="italic">Georgia Italic</option>
                    </select>
                    <ChevronDown />
                  </div>
                  <div className="pair">
                    <select
                      aria-label="글자 굵기"
                      value={l.weight}
                      onChange={(e) => modify({ weight: Number(e.target.value) })}
                    >
                      {[400, 500, 600, 700, 800, 900].map((v, i) => (
                        <option key={v} value={v}>
                          {['Regular', 'Medium', 'Semibold', 'Bold', 'ExtraBold', 'Black'][i]}
                        </option>
                      ))}
                    </select>
                    <NumberField
                      name="글자 크기"
                      label="T"
                      min={8}
                      max={900}
                      n={l.size}
                      set={(size) => modify({ size })}
                    />
                    <div className="segments">
                      {(['start', 'middle', 'end'] as const).map((align, i) => (
                        <Tool
                          key={align}
                          name={['문단 왼쪽', '문단 가운데', '문단 오른쪽'][i]}
                          pressed={l.align === align}
                          icon={[<AlignLeft key="l" />, <AlignCenter key="m" />, <AlignRight key="r" />][i]}
                          action={() => modify({ align })}
                        />
                      ))}
                    </div>
                    <NumberField
                      name="자간"
                      label="↔"
                      n={l.spacing}
                      min={-100}
                      max={100}
                      set={(spacing) => modify({ spacing })}
                    />
                  </div>
                </section>
              )}
              <section>
                <h3>{l.kind === 'photo' ? '이미지' : l.kind === 'coast' ? '바다 색상' : '채우기'}</h3>
                {l.kind !== 'photo' && (
                  <Color name="채우기 색상" value={l.fill} change={(fill) => modify({ fill }, 'fill')} />
                )}
                <label className="opacity">
                  불투명도 <output>{l.opacity}%</output>
                  <input
                    type="range"
                    aria-label="불투명도"
                    min={0}
                    max={100}
                    value={l.opacity}
                    onPointerUp={finish}
                    onChange={(e) => modify({ opacity: +e.target.value }, 'opacity')}
                  />
                </label>
              </section>
              <section>
                <h3>레이어 이름</h3>
                <input
                  aria-label="레이어 이름"
                  type="text"
                  maxLength={40}
                  value={l.name}
                  onChange={(e) => modify({ name: e.target.value }, 'name')}
                  onBlur={() => {
                    if (!l.name.trim()) modify({ name: '레이어' })
                  }}
                />
              </section>
            </fieldset>
          </>
        )}
      </form>
    </>
  )
}
export function Options({ snap, toggle }: { snap: boolean; toggle: () => void }) {
  return <Switch label="격자 맞춤" checked={snap} onChange={toggle} />
}
