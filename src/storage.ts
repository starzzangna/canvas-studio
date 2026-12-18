import { artboards, names, type Sheet } from './model.ts'

export type RecordData = { revision: number; doc: Sheet }
export class Conflict extends Error {}
const color = /^#[a-f0-9]{6}$/i
export function valid(doc: Sheet) {
  return (
    !!doc &&
    typeof doc.title === 'string' &&
    !!doc.title.trim() &&
    doc.title.length <= 80 &&
    typeof doc.bg === 'string' &&
    color.test(doc.bg) &&
    artboards.some(([w, h]) => doc.width === w && doc.height === h) &&
    Array.isArray(doc.layers) &&
    doc.layers.length <= 100 &&
    new Set(doc.layers.map((l) => l?.id)).size === doc.layers.length &&
    doc.layers.every(
      (l) =>
        l &&
        typeof l.kind === 'string' &&
        Object.hasOwn(names, l.kind) &&
        typeof l.id === 'string' &&
        /^[a-zA-Z0-9_-]{1,64}$/.test(l.id) &&
        typeof l.name === 'string' &&
        typeof l.text === 'string' &&
        l.text.length <= 300 &&
        typeof l.locked === 'boolean' &&
        typeof l.hidden === 'boolean' &&
        typeof l.fill === 'string' &&
        color.test(l.fill) &&
        [l.x, l.y, l.w, l.h, l.size, l.angle, l.opacity, l.radius, l.spacing, l.weight].every(
          (n) => Number.isFinite(n) && Math.abs(n) <= 100000,
        ) &&
        l.w > 0 &&
        l.h > 0 &&
        l.size > 0 &&
        l.opacity >= 0 &&
        l.opacity <= 100 &&
        typeof l.src === 'string' &&
        ['sans', 'serif', 'italic'].includes(l.font) &&
        ['start', 'middle', 'end'].includes(l.align) &&
        (l.kind !== 'photo' ||
          /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(l.src) ||
          ['./jeju10.webp', './jeju9.webp'].includes(l.src)),
    )
  )
}
const fileLimit = 32 * 1024 * 1024
export function backup(doc: Sheet) {
  if (!valid(doc)) throw Error('시안 정보를 확인하세요.')
  const blob = new Blob([JSON.stringify({ format: 'canvas-studio', version: 1, doc })], {
    type: 'application/json',
  })
  if (blob.size > fileLimit)
    throw Error('작업 파일이 32MB를 넘습니다. 이미지 수를 줄이거나 PNG로 내보내세요.')
  return blob
}
export async function restore(file: File): Promise<Sheet> {
  if (file.size > fileLimit) throw Error('32MB 이하의 작업 파일을 선택하세요.')
  const data = JSON.parse(await file.text())
  if (data?.format !== 'canvas-studio' || data.version !== 1 || !valid(data.doc))
    throw Error('작업 파일 형식이 맞지 않습니다.')
  return data.doc
}
export function transact(change?: { doc: Sheet; revision: number }): Promise<RecordData | null> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('canvas-studio-v1', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('documents')
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result
      try {
        const tx = db.transaction('documents', change ? 'readwrite' : 'readonly')
        const store = tx.objectStore('documents')
        const read = store.get('active')
        let data: RecordData | null = null
        let problem: unknown
        read.onsuccess = () => {
          try {
            data = read.result ?? null
            if (data && (!valid(data.doc) || !Number.isSafeInteger(data.revision)))
              throw Error('저장된 시안이 손상되었습니다.')
            if (change) {
              if ((data?.revision ?? 0) !== change.revision) throw new Conflict()
              if (!valid(change.doc)) throw Error('시안 정보를 확인하세요.')
              data = { doc: change.doc, revision: change.revision + 1 }
              store.put(data, 'active')
            }
          } catch (err) {
            problem = err
            tx.abort()
          }
        }
        tx.onabort = () => reject(problem ?? tx.error)
        tx.oncomplete = () => resolve(data)
      } catch (err) {
        reject(err)
      } finally {
        db.close()
      }
    }
  })
}
