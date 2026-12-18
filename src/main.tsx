import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Button, Alert, Dialog, TextField, Checkbox, RadioGroup, Select, Skeleton } from '@forma-ui/react'
import {
  ArrowDownToLine,
  Undo2,
  Redo2,
  MousePointer2,
  Hand,
  Type,
  Shapes,
  ImagePlus,
  Layers as Stack,
  SlidersHorizontal,
  Keyboard,
  CloudCheck,
  FilePlus2,
  ChevronDown,
  ScanEye,
  Square,
  Circle,
  Upload,
  LayoutGrid,
  Save,
  Pencil,
  CloudOff,
} from 'lucide-react'
import {
  initial,
  push,
  undo,
  redo,
  jeju,
  patch,
  layer,
  template,
  reorder,
  type Sheet,
  type Layer,
  type Kind,
} from './model'
import { transact, Conflict, backup, restore } from './storage'
import { Board, Picture } from './Board'
import { Inspector, Layers, Options, Tool } from './Panels'
import { renderFile, download, importImage } from './files'
import './styles.css'

const labels = {
  new: '새 디자인',
  shapes: '도형 추가',
  photo: '이미지 추가',
  keys: '키보드 단축키',
  export: '내보내기',
  rename: '디자인 이름 변경',
  layers: '레이어 관리',
  edit: '속성 편집',
  preview: '미리보기',
  conflict: '다른 탭에서 수정한 시안',
  save: '저장하지 못했습니다',
}
type Panel = keyof typeof labels
const shortcuts = [
  ['선택 / 화면 이동', 'V / H'],
  ['텍스트 추가', 'T'],
  ['사각형 / 원 추가', 'R / O'],
  ['선택한 레이어 이동', '방향키 · Shift로 10px'],
  ['비율 유지 크기 조절', 'Shift + 모서리 드래그'],
  ['복제 / 삭제', 'Ctrl+D / Delete'],
  ['실행 취소 / 다시 실행', 'Ctrl+Z / Ctrl+Shift+Z'],
  ['지금 저장', 'Ctrl+S'],
  ['선택 해제 · 드래그 취소', 'Esc'],
]
function App() {
  const [history, set] = useState(() => initial(jeju()))
  const { doc } = history
  const [selected, choose] = useState('title')
  const [modal, open] = useState<Panel | null>(null)
  const [pan, hand] = useState(false)
  const [snap, grid] = useState(false)
  const [notice, tell] = useState('')
  const [error, fail] = useState('')
  const [phase, status] = useState<
    'loading' | 'saved' | 'dirty' | 'saving' | 'failed' | 'conflict' | 'offline'
  >('loading')
  const [format, chooseFormat] = useState('PNG')
  const [scale, zoom] = useState(1)
  const [include, background] = useState(true)
  const [busy, wait] = useState(false)
  const [filename, name] = useState('')
  const [revision, reload] = useState(0)
  const current = useRef(doc)
  current.current = doc
  const saved = useRef<Sheet | null>(null)
  const version = useRef(0)
  const pending = useRef(false)
  const reference = useRef<SVGSVGElement>(null)
  const [boardKey, resetBoard] = useState(0)
  const item = doc.layers.find((l) => l.id === selected)
  const finish = () => set((h) => (h.group ? { ...h, group: undefined } : h))
  const select = (id: string) => {
    choose(id)
    finish()
  }
  const update = (doc: Sheet, group?: string) => set((h) => push(h, doc, group && selected + group))
  const modify = (change: Partial<Layer>, group?: string) => update(patch(doc, selected, change), group)
  const close = () => {
    if (!busy) {
      open(null)
      fail('')
    }
  }
  const start = (p: Panel) => {
    fail('')
    name(doc.title)
    open(p)
  }
  // 열린 대화상자 안에서 복구 화면을 내보내기로 교체할 때 사라진 버튼의 초점을 이어받습니다.
  useEffect(() => {
    if (modal === 'export') {
      const dialog = document.querySelector('dialog[open]')
      if (dialog && !dialog.contains(document.activeElement)) dialog.querySelector('button')?.focus()
    }
  }, [modal])
  const say = useCallback((msg: string) => tell(msg), [])
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => tell(''), 3000)
      return () => clearTimeout(timer)
    }
  }, [notice])
  useEffect(() => {
    let live = true
    transact()
      .then((record) => {
        if (!live) return
        const next = record?.doc ?? jeju()
        version.current = record?.revision ?? 0
        saved.current = next
        set(initial(next))
        choose(next.layers.find((l) => !l.hidden && !l.locked && l.id === 'title')?.id ?? '')
        status('saved')
      })
      .catch(() => {
        if (live) status('offline')
      })
    return () => {
      live = false
    }
  }, [revision])
  const save = useCallback(async () => {
    if (pending.current || phase === 'loading' || phase === 'offline' || phase === 'conflict') return
    const doc = current.current
    if (doc === saved.current) {
      status('saved')
      return
    }
    pending.current = true
    status('saving')
    try {
      const record = await transact({ doc, revision: version.current })
      if (!record) throw Error()
      version.current = record.revision
      saved.current = doc
      status(current.current === doc ? 'saved' : 'dirty')
    } catch (e) {
      status(e instanceof Conflict ? 'conflict' : 'failed')
    } finally {
      pending.current = false
    }
  }, [phase])
  useEffect(() => {
    if (['loading', 'failed', 'offline', 'conflict', 'saving'].includes(phase)) return
    if (doc === saved.current) {
      status('saved')
      return
    }
    status('dirty')
    const timer = setTimeout(save, 480)
    const onHide = () => {
      if (document.hidden) void save()
    }
    document.addEventListener('visibilitychange', onHide)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [doc, phase, save])
  useEffect(() => {
    function leave(e: BeforeUnloadEvent) {
      if (
        (saved.current || phase === 'failed' || phase === 'conflict') &&
        current.current !== saved.current
      ) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    window.addEventListener('beforeunload', leave)
    return () => window.removeEventListener('beforeunload', leave)
  }, [phase])
  function refresh() {
    open(null)
    status('loading')
    reload((r) => r + 1)
  }
  function insert(kind: Kind, props: Partial<Layer> = {}) {
    const base = current.current
    if (base.layers.length >= 100) {
      fail('레이어는 최대 100개까지 추가할 수 있습니다.')
      say('레이어 한도 100개에 도달했습니다.')
      return
    }
    const width = props.w ?? (kind === 'text' ? 370 : 220),
      height = props.h ?? (kind === 'text' ? 86 : 220)
    const id = crypto.randomUUID()
    const newLayer = layer(
      kind,
      id,
      Math.round((base.width - width) / 2),
      Math.round((base.height - height) / 2),
      width,
      height,
      kind === 'text' ? '#162853' : '#ff7337',
      {
        ...(kind === 'text' ? { text: '새 텍스트', size: 68 } : {}),
        ...props,
        id,
        locked: false,
        hidden: false,
      },
    )
    update({ ...base, layers: [...base.layers, newLayer] })
    choose(id)
    hand(false)
    open(null)
  }
  const duplicate = () => {
    if (item) insert(item.kind, { ...item, name: `${item.name} 복사`, x: item.x + 24, y: item.y + 24 })
  }
  const remove = () => {
    if (item && !item.locked) {
      update({ ...doc, layers: doc.layers.filter((l) => l !== item) })
      choose('')
      say('레이어를 삭제했습니다. 실행 취소로 복원할 수 있습니다.')
    }
  }
  const order = (by: number) => update(reorder(doc, selected, by))
  const panelProps = { doc, item, select, modify, update, finish, order, duplicate, remove }
  async function attach(file: File) {
    fail('')
    wait(true)
    try {
      const { src, ratio } = await importImage(file)
      const w = Math.min(doc.width * 0.72, doc.height * 0.72 * ratio)
      insert('photo', {
        name: file.name.slice(0, 36),
        src,
        w: Math.max(10, Math.round(w)),
        h: Math.max(10, Math.round(w / ratio)),
      })
    } catch (e) {
      fail(e instanceof Error ? e.message : '파일을 불러오지 못했습니다.')
    } finally {
      wait(false)
    }
  }
  function replaceDoc(next: Sheet) {
    update(next)
    resetBoard((k) => k + 1)
    choose(next.layers.find((l) => l.id === 'title' && !l.locked && !l.hidden)?.id ?? '')
    hand(false)
    close()
  }
  async function openFile(file: File) {
    fail('')
    wait(true)
    try {
      replaceDoc(await restore(file))
      say('작업 파일을 열었습니다. 실행 취소로 이전 시안에 돌아갈 수 있습니다.')
    } catch {
      fail('작업 파일을 열지 못했습니다. Canvas Studio에서 저장한 32MB 이하의 JSON 파일을 선택하세요.')
    } finally {
      wait(false)
    }
  }
  async function exportFile() {
    if (!reference.current) return
    if (!filename.trim()) {
      fail('시안 이름을 입력하세요.')
      return
    }
    fail('')
    wait(true)
    try {
      const blob =
        format === 'JSON' ? backup(doc) : await renderFile(reference.current, format, scale, include)
      download(blob, filename, format === 'JSON' ? 'canvas.json' : format)
      open(null)
      say(`${format} 파일을 만들었습니다.`)
    } catch (e) {
      fail(
        format === 'JSON' && e instanceof Error
          ? e.message
          : '파일을 만들지 못했습니다. 편집 내용은 유지됩니다. 연결을 확인한 뒤 다시 시도하세요.',
      )
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (modal || phase === 'loading' || phase === 'offline' || e.isComposing || e.altKey) return
      const t = e.target as HTMLElement
      const mod = e.metaKey || e.ctrlKey
      const key = e.key.toLowerCase()
      if (mod && key === 's') {
        e.preventDefault()
        void save()
        return
      }
      if (t.closest('input,select,textarea,[contenteditable]')) return
      if (mod && key === 'z') {
        e.preventDefault()
        set(e.shiftKey ? redo : undo)
        return
      }
      if (mod && key === 'y') {
        e.preventDefault()
        set(redo)
        return
      }
      if (mod && key === 'd') {
        e.preventDefault()
        duplicate()
        return
      }
      if (mod) return
      if (key === 'delete' || key === 'backspace') {
        e.preventDefault()
        remove()
      }
      if (key === 'escape') {
        select('')
        hand(false)
      }
      if (key === 'h' || key === 'v') hand(key === 'h')
      if (['t', 'r', 'o'].includes(key) && !e.repeat)
        insert(key === 't' ? 'text' : key === 'r' ? 'rect' : 'ellipse')
      if (!pan && item && !item.hidden && !item.locked && key.startsWith('arrow')) {
        e.preventDefault()
        const step = e.shiftKey ? 10 : 1
        modify(
          {
            x: item.x + (key === 'arrowleft' ? -step : key === 'arrowright' ? step : 0),
            y: item.y + (key === 'arrowup' ? -step : key === 'arrowdown' ? step : 0),
          },
          e.repeat ? 'keys' : undefined,
        )
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })
  if (phase === 'loading')
    return (
      <main className="loading">
        <Skeleton label="저장한 시안 불러오는 중" />
      </main>
    )
  if (phase === 'offline')
    return (
      <main className="loading">
        <Alert tone="negative">저장된 시안을 열 수 없습니다. 사이트 저장 권한을 확인하세요.</Alert>
        <Button onClick={refresh}>다시 불러오기</Button>
        <Button
          variant="outline"
          onClick={() => {
            saved.current = null
            version.current = 0
            status('failed')
          }}
        >
          예제 시안으로 계속
        </Button>
      </main>
    )
  const saveIssue = phase === 'failed' || phase === 'conflict'
  const saveLabel = {
    saved: doc === saved.current ? '저장됨' : '저장 대기',
    dirty: '저장 대기',
    saving: '저장 중',
    failed: '저장 실패',
    conflict: '저장 충돌',
  }[phase]
  const action = (name: string, icon: ReactNode, fn: () => void, pressed?: boolean) => (
    <button type="button" key={name} aria-pressed={pressed} onClick={fn}>
      {icon}
      <span>{name}</span>
    </button>
  )
  return (
    <main className="studio">
      <div className="top">
        <div className="brand">
          <img src="./mark.svg" alt="" width={32} height={32} />
          <h1>Canvas Studio</h1>
        </div>
        <div className="undo group">
          <Tool
            name="실행 취소"
            icon={<Undo2 />}
            shortcut="Ctrl+Z"
            action={() => set(undo)}
            disabled={!history.past.length}
          />
          <Tool
            name="다시 실행"
            icon={<Redo2 />}
            shortcut="Ctrl+Shift+Z"
            action={() => set(redo)}
            disabled={!history.future.length}
          />
        </div>
        <button
          type="button"
          className="project"
          aria-label={`시안 이름 변경 ${doc.title}`}
          onClick={() => start('rename')}
        >
          <span>{doc.title}</span>
          <Pencil />
        </button>
        <div className="topActions">
          <button
            type="button"
            className={`save${saveIssue ? ' issue' : ''}`}
            aria-label={`${saveLabel} · 저장 옵션`}
            onClick={() =>
              phase === 'conflict' ? start('conflict') : phase === 'failed' ? start('save') : void save()
            }
          >
            {saveIssue ? <CloudOff /> : <CloudCheck />}
            <span>{saveLabel}</span>
          </button>
          <Tool name="미리보기" icon={<ScanEye />} action={() => start('preview')} />
          <Button onClick={() => start('export')}>
            <ArrowDownToLine />
            내보내기
          </Button>
        </div>
      </div>
      <nav aria-label="편집 도구" className="rail">
        {action('선택', <MousePointer2 />, () => hand(false), !pan)}
        {action('이동', <Hand />, () => hand(true), pan)}
        <hr />
        {action('텍스트', <Type />, () => insert('text'))}
        {action('도형', <Shapes />, () => start('shapes'))}
        {action('이미지', <ImagePlus />, () => start('photo'))}
        <hr />
        {action('새 시안', <FilePlus2 />, () => start('new'))}
        <div className="smallPanels">
          {action('레이어', <Stack />, () => start('layers'))}
          {action('속성', <SlidersHorizontal />, () => start('edit'))}
        </div>
        <div className="help">{action('단축키', <Keyboard />, () => start('keys'))}</div>
      </nav>
      <aside className="left" aria-label="레이어 목록">
        <Layers {...panelProps} />
      </aside>
      <div className="workspace">
        <div className="bar">
          <button type="button" onClick={() => start('new')}>
            <LayoutGrid />
            템플릿 <ChevronDown />
          </button>
          <div className="compactPreview">
            <Tool name="미리보기" icon={<ScanEye />} action={() => start('preview')} />
          </div>
          <Options snap={snap} toggle={() => grid(!snap)} />
        </div>
        <Board
          key={boardKey}
          doc={doc}
          selected={selected}
          select={select}
          reference={reference}
          pan={pan}
          update={update}
          snap={snap}
          inspect={() => start('edit')}
        />
      </div>
      <aside className="right" aria-label="디자인 속성">
        <Inspector {...panelProps} key={selected} />
      </aside>
      {saveIssue && (
        <button
          className="saveAlert"
          type="button"
          onClick={() => start(phase === 'conflict' ? 'conflict' : 'save')}
        >
          {phase === 'conflict' ? '다른 탭의 수정사항을 확인하세요' : '저장 실패 · 다시 시도'}
        </button>
      )}
      <div role="status" className={notice ? 'notice' : 'fu-sr'}>
        {notice || saveLabel}
      </div>
      <Dialog open={!!modal} onOpenChange={close} title={modal ? labels[modal] : ''}>
        {modal && (
          <div className="dialogBody">
            {modal === 'new' && (
              <>
                <p>새 시안으로 바꾸면 현재 작업이 교체됩니다. 실행 취소로 이전 시안을 복원할 수 있습니다.</p>
                <div className="templates">
                  {(['jeju', 'photo', 'blank'] as const).map((type) => {
                    const next = template(type)
                    return (
                      <button type="button" key={type} disabled={busy} onClick={() => replaceDoc(next)}>
                        <Picture doc={next} />
                        <b>{type === 'blank' ? '빈 상품 카드' : next.title}</b>
                      </button>
                    )
                  })}
                </div>
                <label className="file">
                  <Upload />
                  작업 파일 열기 (.canvas.json)
                  <input
                    type="file"
                    disabled={busy}
                    accept=".json,application/json"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) void openFile(file)
                      e.target.value = ''
                    }}
                  />
                </label>
              </>
            )}
            {modal === 'keys' &&
              shortcuts.map(([k, v]) => (
                <div className="between" key={k}>
                  <span>{k}</span>
                  <kbd>{v}</kbd>
                </div>
              ))}
            {modal === 'layers' && <Layers {...panelProps} />}
            {modal === 'edit' && <Inspector {...panelProps} key={selected} />}
            {modal === 'rename' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (filename.trim()) {
                    update({ ...doc, title: filename.trim() })
                    close()
                  } else fail('시안 이름을 입력하세요.')
                }}
              >
                <TextField
                  label="시안 이름"
                  value={filename}
                  maxLength={80}
                  onChange={(e) => name(e.target.value)}
                />
                <Button type="submit">변경하기</Button>
              </form>
            )}
            {modal === 'shapes' && (
              <div className="shapes">
                {(['rect', 'ellipse', 'sun', 'birds', 'flourish'] as const).map((kind, i) => (
                  <Button
                    variant="outline"
                    key={kind}
                    onClick={() =>
                      insert(kind, {
                        w: i === 4 ? 340 : 200,
                        h: i === 4 ? 40 : 200,
                        fill: ['#8850ef', '#eb6c6b', '#ffb63e', '#152954', '#ffca42'][i],
                      })
                    }
                  >
                    {[<Square key="s" />, <Circle key="c" />, '☀', '⌁', '〰'][i]}
                    {['사각형', '원', '태양', '갈매기', '밑줄'][i]}
                  </Button>
                ))}
              </div>
            )}
            {modal === 'photo' && (
              <>
                <label className="file">
                  <Upload />내 기기에서 선택
                  <input
                    disabled={busy}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) void attach(f)
                      e.target.value = ''
                    }}
                  />
                </label>
                <p>PNG · JPEG · WebP, 최대 8MB. 사진은 현재 브라우저에서만 처리됩니다.</p>
                <div className="templates">
                  {['제주 숲', '성산 바다'].map((name, i) => (
                    <button
                      type="button"
                      key={name}
                      disabled={busy}
                      onClick={() => insert('photo', { name, w: 600, h: 450, src: `./jeju${9 + i}.webp` })}
                    >
                      <img alt="" src={`./jeju${9 + i}.webp`} />
                      {name}
                    </button>
                  ))}
                </div>
              </>
            )}
            {modal === 'preview' && <Picture doc={doc} />}
            {modal === 'export' && (
              <>
                <TextField
                  label="파일 이름"
                  maxLength={80}
                  value={filename}
                  onChange={(e) => name(e.target.value)}
                />
                <RadioGroup
                  label="파일 형식"
                  value={format}
                  options={['PNG', 'SVG', 'JSON'].map((value) => ({
                    label: value === 'JSON' ? '작업 파일' : value,
                    value,
                  }))}
                  onValueChange={chooseFormat}
                />
                {format === 'PNG' && (
                  <Select label="해상도" value={scale} onChange={(e) => zoom(+e.target.value)}>
                    {[1, 2].map((v) => (
                      <option key={v} value={v}>
                        {v}× · {doc.width * v} × {doc.height * v} px
                      </option>
                    ))}
                  </Select>
                )}
                {format === 'JSON' ? (
                  <p>
                    레이어와 첨부 사진, 숨긴 항목을 모두 포함합니다. 새 시안에서 이 파일을 다시 열 수
                    있습니다.
                  </p>
                ) : (
                  <Checkbox
                    label="배경색 포함"
                    checked={include}
                    onChange={(e) => background(e.target.checked)}
                  />
                )}
                <Button loading={busy} onClick={exportFile}>
                  <ArrowDownToLine />
                  {error ? '다시 시도' : `${format} 다운로드`}
                </Button>
              </>
            )}
            {modal === 'conflict' && (
              <>
                <Alert tone="warning">
                  저장을 중단했습니다. 내 시안을 유지하려면 먼저 파일로 내보내세요. 최신본을 불러오면 이 탭의
                  미저장 변경은 사라집니다.
                </Alert>
                <Button
                  onClick={() => {
                    chooseFormat('JSON')
                    start('export')
                  }}
                >
                  내 시안 내보내기
                </Button>
                <Button variant="outline" onClick={refresh}>
                  변경을 버리고 최신본 불러오기
                </Button>
              </>
            )}
            {modal === 'save' && (
              <>
                <Alert tone="negative">
                  기기 저장소가 부족하거나 접근이 차단됐습니다. 편집 내용은 이 탭에 남아 있습니다.
                </Alert>
                <Button
                  onClick={() => {
                    close()
                    void save()
                  }}
                >
                  <Save />
                  다시 시도
                </Button>
                <Button variant="outline" onClick={() => start('export')}>
                  파일로 내보내기
                </Button>
              </>
            )}
            {error && <Alert tone="negative">{error}</Alert>}
          </div>
        )}
      </Dialog>
    </main>
  )
}
const root = document.getElementById('root')
if (root) createRoot(root).render(<App />)
