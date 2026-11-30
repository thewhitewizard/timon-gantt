import test from 'node:test'
import assert from 'node:assert/strict'
import { HOUR, MIN, QUEUE_MAX, STALE_MAX, needsAttention } from '../src/timeline.js'

const NOW = Date.parse('2026-11-23T12:00:00Z')
const task = (id, status, extra = {}) => ({
  id, title: id, status, start: NOW - 5 * HOUR, end: NOW, startedAt: null, updatedAt: null, scheduledAt: null, deps: [], ...extra,
})
const run = (rows, opts = {}) => needsAttention(rows, new Map(rows.map((r) => [r.id, r])), { now: NOW, ...opts })
const kinds = (list) => list.map((item) => `${item.task.id}:${item.kind}`)

test('a blocked task with no open dependency is failed, one behind an open dependency is blocked', () => {
  const dep = task('dep', 'IN_PROGRESS', { updatedAt: NOW - MIN })
  const rows = [
    task('alone', 'BLOCKED', { end: NOW - HOUR }),
    task('behind', 'BLOCKED', { end: NOW - 2 * HOUR, deps: ['dep'] }),
    dep,
  ]
  assert.deepEqual(kinds(run(rows)), ['alone:failed', 'behind:blocked'])
  assert.equal(run(rows)[0].since, NOW - HOUR)
})

test('a blocked task whose dependencies are all done counts as failed', () => {
  const rows = [task('d', 'DONE', { end: NOW - 3 * HOUR }), task('b', 'BLOCKED', { deps: ['d'] })]
  assert.deepEqual(kinds(run(rows)), ['b:failed'])
})

test('a running task is stale only past STALE_MAX without an update', () => {
  const rows = [
    task('fresh', 'IN_PROGRESS', { updatedAt: NOW - STALE_MAX + MIN }),
    task('edge', 'IN_PROGRESS', { updatedAt: NOW - STALE_MAX }),
    task('stale', 'IN_PROGRESS', { updatedAt: NOW - STALE_MAX - MIN }),
  ]
  assert.deepEqual(kinds(run(rows)), ['stale:stale'])
  assert.equal(run(rows)[0].since, NOW - STALE_MAX - MIN)
})

test('a running task without a known update falls back to its start, then its creation', () => {
  const rows = [
    task('started', 'IN_PROGRESS', { start: NOW - 5 * HOUR, startedAt: NOW - 10 * MIN }),
    task('created', 'IN_PROGRESS', { start: NOW - 2 * HOUR }),
  ]
  assert.deepEqual(kinds(run(rows)), ['created:stale'])
})

test('a pending task counts as queued past QUEUE_MAX from when it became ready', () => {
  const rows = [
    task('new', 'PENDING', { start: NOW - QUEUE_MAX + MIN }),
    task('old', 'PENDING', { start: NOW - QUEUE_MAX - MIN }),
    // created long ago, but only scheduled to run a minute ago
    task('sched', 'PENDING', { start: NOW - 5 * HOUR, scheduledAt: NOW - MIN }),
    // created long ago, but its dependency only just finished
    task('d', 'DONE', { end: NOW - 2 * MIN }),
    task('after', 'PENDING', { start: NOW - 5 * HOUR, deps: ['d'] }),
  ]
  assert.deepEqual(kinds(run(rows)), ['old:queued'])
})

test('a pending task waiting on an open dependency or scheduled later is not queued', () => {
  const rows = [
    task('dep', 'IN_PROGRESS', { updatedAt: NOW }),
    task('waits', 'PENDING', { start: NOW - 5 * HOUR, deps: ['dep'] }),
    task('later', 'PENDING', { start: NOW - 5 * HOUR, scheduledAt: NOW + HOUR }),
  ]
  assert.deepEqual(run(rows), [])
})

test('done tasks and group headers are ignored; nothing to report gives an empty list', () => {
  const rows = [task('d', 'DONE'), { group: true, id: 'group:x', status: 'BLOCKED', deps: [] }]
  assert.deepEqual(run(rows), [])
  assert.deepEqual(run([]), [])
})

test('order: failed, blocked, stale, queued, then oldest first within a kind', () => {
  const rows = [
    task('q', 'PENDING', { start: NOW - 3 * HOUR }),
    task('s', 'IN_PROGRESS', { updatedAt: NOW - 3 * HOUR }),
    task('dep', 'PENDING', { start: NOW - MIN }),
    task('b', 'BLOCKED', { end: NOW - HOUR, deps: ['dep'] }),
    task('f2', 'BLOCKED', { end: NOW - MIN }),
    task('f1', 'BLOCKED', { end: NOW - HOUR }),
  ]
  assert.deepEqual(kinds(run(rows)), ['f1:failed', 'f2:failed', 'b:blocked', 's:stale', 'q:queued'])
})

test('thresholds can be overridden', () => {
  const rows = [task('s', 'IN_PROGRESS', { updatedAt: NOW - 10 * MIN })]
  assert.deepEqual(kinds(run(rows, { staleMax: 5 * MIN })), ['s:stale'])
})
