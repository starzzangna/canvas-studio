import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  initial,
  jeju,
  template,
  patch,
  push,
  undo,
  redo,
  project,
  layer,
  reorder,
  resize,
  limit,
} from '../src/model.ts'
import { valid } from '../src/storage.ts'

const d = jeju()
const rect = layer('rect', 'unit', 40, 20, 200, 100, '#123456')
test('잠긴 요소와 같은 값은 문서를 변경하지 않음', () => {
  assert.equal(patch(d, 'coast', { x: 12 }), d)
  assert.equal(patch(d, 'title', { text: 'Jeju' }), d)
  assert.equal(reorder(d, 'coast', 1), d)
  const next = patch(d, 'title', { text: 'Seoul' })
  assert.equal(next.layers[0], d.layers[0])
  assert.notEqual(next, d)
})
test('같은 입력 세션을 한 단계로 묶고 새 편집에서 재실행 경로를 끊음', () => {
  let s = initial(d)
  for (const text of ['A', 'AB', 'ABC']) s = push(s, patch(s.doc, 'title', { text }), 'title-text')
  assert.equal(s.past.length, 1)
  const back = undo(s)
  assert.equal(back.doc, d)
  assert.equal(redo(back).doc, s.doc)
  assert.equal(push(back, template('blank')).future.length, 0)
})
test('이력은 최근 80단계 유지', () => {
  let s = initial(d)
  for (let i = 0; i < 130; i++) s = push(s, { ...d, title: String(i) })
  assert.equal(s.past.length, limit)
  for (let i = 0; i < limit; i++) s = undo(s)
  assert.equal(s.doc.title, '49')
  assert.equal(undo(s), s)
})
test('회전 중 크기 조절은 반대쪽 꼭짓점을 고정', () => {
  const turned = { ...rect, angle: 90 }
  const a = project(turned, 'se', -30, 40, false, false)
  assert.deepEqual(a, { x: 5, y: 25, w: 240, h: 130 })
  assert.deepEqual(project(rect, 'nw', 20, 10, false, true), { x: 60, y: 30, w: 180, h: 90 })
})
test('이동 격자와 최소 치수', () => {
  assert.deepEqual(project(rect, 'move', 34, -18, true, false), { x: 70, y: 0 })
  const result = project(rect, 'nw', 400, 400, false, false)
  assert.ok('h' in result)
  assert.equal(result.h, 10)
})
test('레이어 순서, 배너 크기 변경 및 템플릿 독립', () => {
  assert.equal(reorder(d, 'title', 1).layers[5].id, 'title')
  const a = resize(d, 1080, 1080)
  assert.equal(a.layers[0].w, a.layers[0].h)
  assert.equal(a.layers[1].w, 1080)
  assert.equal(a.width, 1080)
  assert.equal(d.width, 1200)
  assert.equal(template('blank').layers.length, 0)
})
test('가로 배너와 세로 피드를 왕복해도 크기가 누적 축소되지 않음', () => {
  let next = d
  for (let j = 0; j < 10; j++) next = resize(resize(resize(next, 1440, 810), 1080, 1920), 1200, 900)
  const original = d.layers[4]
  assert.ok(Math.abs(next.layers[4].w - original.w) <= 1)
  assert.ok(Math.abs(next.layers[4].size - original.size) <= 1)
})
test('잘못된 저장 데이터와 외부 이미지 참조 거절', () => {
  assert.ok(valid(d) && valid(template('photo')) && valid(template('blank')))
  assert.equal(valid({ ...d, width: 0 }), false)
  assert.equal(valid({ ...d, layers: [rect, rect] }), false)
  assert.equal(valid({ ...d, layers: [{ ...rect, kind: 'photo', src: 'https://example.org/1.png' }] }), false)
})
