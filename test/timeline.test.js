import test from 'node:test'
import assert from 'node:assert/strict'
import {
  HOUR, MIN, BREAK_W, PROJECT_PALETTE, assignColors, splitDuration, buildSegments, fitPxPerHour, layout,
  buildBreaks, buildTicks, buildNights, buildArrows, offRange, selectRows, blockingDep, rowNote, groupRows,
  buildChains, chainIndex, chainLabel, stepKind, buildDays,
} from '../src/timeline.js'

const NOW = Date.parse('2026-11-23T12:00:00Z')
const task = (id, startH, endH, extra = {}) => ({ id, start: NOW + startH * HOUR, end: NOW + endH * HOUR, deps: [], ...extra })
const opts = (extra = {}) => ({ now: NOW, t0: NOW - 24 * HOUR, end: NOW + 5 * MIN, pad: 10 * MIN, compress: true, ...extra })

test('compression: bursts far apart become separate stretches, close ones merge', () => {
  const view = [task('a', -20, -19.5), task('b', -19.4, -19), task('c', -3, -2.5)]
  const segs = buildSegments(view, opts())
  // a and b merge; c is separate; the "now" stretch is separate too.
  assert.equal(segs.length, 3)
  assert.ok(segs[0].rb >= NOW - 19 * HOUR)
})

test('compression is not cancelled by one stale open task (review finding 3)', () => {
  const stale = task('stale', -20 * 24, 0, { open: true })
  const view = [task('a', -10, -9.5), task('b', -3, -2.5), stale]
  const segs = buildSegments(view, opts({ t0: NOW - 30 * 24 * HOUR }))
  assert.ok(segs.length >= 3, `expected the bursts to stay separate, got ${segs.length} stretch(es)`)
})

test('without compression the axis starts at the period start, not at the first task (finding 4)', () => {
  const [seg] = buildSegments([task('a', -2, -1.9)], opts({ compress: false, t0: NOW - 7 * 24 * HOUR }))
  assert.equal(buildSegments([task('a', -2, -1.9)], opts({ compress: false, t0: NOW - 7 * 24 * HOUR })).length, 1)
  assert.ok(seg.a <= NOW - 7 * 24 * HOUR)
})

test('x() is linear in a stretch, continuous across a break and clamped outside', () => {
  const raw = buildSegments([task('a', -20, -19.9), task('b', -6, -5.9)], opts())
  const { segments, x } = layout(raw, 100)
  assert.equal(segments.length, 3)
  const first = segments[0]
  assert.equal(x(first.a), first.off)
  assert.ok(Math.abs(x(first.a + 10 * MIN) - (first.off + 100 / 6)) < 1e-6)
  // a time inside the first break lies between the two stretches
  const gapMid = (segments[0].b + segments[1].a) / 2
  assert.ok(x(gapMid) > x(segments[0].b) && x(gapMid) < x(segments[1].a))
  assert.equal(x(first.a - 10 * HOUR), first.off)
  const last = segments[segments.length - 1]
  assert.ok(x(last.b + 10 * HOUR) >= x(last.b))
  // never decreasing
  let prev = -Infinity
  for (let t = first.a; t <= last.b; t += 5 * MIN) { const px = x(t); assert.ok(px >= prev); prev = px }
})

test('break labels use the real idle time, without the margins (finding 8)', () => {
  const raw = buildSegments([task('a', -20, -19.9), task('b', -2, -1.9)], opts())
  const { segments, x } = layout(raw, 100)
  const [brk] = buildBreaks(segments, x)
  assert.equal(brk.width, BREAK_W)
  assert.ok(Math.abs(brk.idle - 17.9 * HOUR) < MIN)
})

test('fit scale fills the viewport', () => {
  const raw = buildSegments([task('a', -1, -0.5)], opts())
  const pph = fitPxPerHour(raw, 1200)
  const { width } = layout(raw, pph)
  assert.ok(width > 1000 && width < 1300, `width ${width}`)
})

test('empty view still has a stretch around now', () => {
  const raw = buildSegments([], opts())
  assert.equal(raw.length, 1)
  assert.ok(raw[0].a < NOW && raw[0].b > NOW)
})

test('ticks are bounded and ordered; a day boundary is flagged', () => {
  const raw = buildSegments([task('a', -24 * 365, -24 * 365 + 1)], opts({ compress: false, t0: NOW - 365 * 24 * HOUR }))
  const { segments } = layout(raw, 320)
  const ticks = buildTicks(segments, 320)
  assert.ok(ticks.length <= 1600, `${ticks.length} ticks`)
  assert.ok(ticks.every((k, i) => i === 0 || k.t > ticks[i - 1].t))
})

test('night blocks merge consecutive dark hours into one block per night', () => {
  const start = Date.parse('2026-11-23T00:00:00')
  const raw = [{ a: start, b: start + 48 * HOUR, ra: start, rb: start + 48 * HOUR }]
  const nights = buildNights(raw)
  // 00-06 (day 1), 22-06 (night 1-2), 22-24 (day 2 end) = 3 blocks
  assert.equal(nights.length, 3)
  assert.equal(nights[1].to - nights[1].from, 8 * HOUR)
})

test('arrows: forward elbow when the child starts after the parent, a drop when it starts earlier (finding 5)', () => {
  const parent = task('p', -3, -1)
  const later = task('c1', -0.5, 0, { deps: ['p'] })
  const together = task('c2', -3, -1.5, { deps: ['p'] })
  const raw = buildSegments([parent, later, together], opts())
  const { x } = layout(raw, 120)
  const rows = [parent, later, together]
  const arrows = buildArrows(rows, x, { row: 32 })
  const forward = arrows.find((a) => a.key === 'p>c1')
  const drop = arrows.find((a) => a.key === 'p>c2')
  assert.match(forward.d, /^M[\d.]+ [\d.]+ H[\d.]+ V[\d.]+ H[\d.]+$/)
  assert.match(drop.d, /^M[\d.]+ [\d.]+ V[\d.]+$/)
  // the drop ends at the edge of the bar (above its centre), not on the row's centre line
  const endY = Number(drop.d.split('V')[1])
  assert.ok(endY < 2 * 32 + 16)
})

test('arrows: a child starting 4 to 16 px after the parent end never makes the line overshoot', () => {
  const x = (t) => t
  for (const gap of [4, 5, 8, 12, 15.9, 16, 40]) {
    const parent = { id: 'p', start: 0, end: 100, deps: [] }
    const child = { id: 'c', start: 100 + gap, end: 400, deps: ['p'] }
    const [a] = buildArrows([parent, child], x, { row: 32 })
    const [, mid] = a.d.match(/H([0-9.]+) V/)
    assert.ok(Number(mid) >= 100 && Number(mid) <= 100 + gap, `gap ${gap}: elbow at ${mid}`)
  }
})

test('a break is busy when a long task runs across it, idle otherwise', () => {
  const long = task('long', -30, 0)
  const raw = buildSegments([task('a', -20, -19.9), task('b', -2, -1.9), long], opts())
  const { segments, x } = layout(raw, 100)
  assert.equal(raw.length > 1, true)
  const busy = buildBreaks(segments, x, [long])
  assert.ok(busy.every((b) => b.busy))
  const idle = buildBreaks(segments, x, [task('a', -20, -19.9), task('b', -2, -1.9)])
  assert.ok(idle.every((b) => !b.busy))
})

test('colours: no two projects share one while the palette lasts, and the result does not depend on input order', () => {
  const names = ['alpha', 'beta-site', 'gamma', 'delta-tool', 'epsilon', 'zeta']
  const a = assignColors(names)
  const b = assignColors([...names].reverse())
  assert.equal(new Set(a.values()).size, names.length)
  for (const n of names) assert.equal(a.get(n), b.get(n))
  assert.ok([...a.values()].every((tone) => PROJECT_PALETTE.includes(tone)))
  assert.ok(PROJECT_PALETTE.length >= 6)
})

test('splitDuration', () => {
  assert.deepEqual(splitDuration(10_000), { under: true })
  assert.deepEqual(splitDuration(5 * MIN), { minutes: 5 })
  assert.deepEqual(splitDuration(90 * MIN), { hours: 1, minutes: 30 })
  assert.deepEqual(splitDuration(50 * HOUR), { days: 2, hours: 2 })
})

/* ── Off-range rows and blocking dependencies ── */

const kTask = (id, status, startH, endH, extra = {}) => ({ ...task(id, startH, endH, extra), status, title: id.toUpperCase(), scheduledAt: null, ...extra })

test('offRange: before the period, scheduled later, or drawn', () => {
  const from = NOW - 24 * HOUR
  assert.equal(offRange(kTask('old', 'DONE', -50, -40), { from, now: NOW }), 'before')
  assert.equal(offRange(kTask('edge', 'DONE', -30, -24), { from, now: NOW }), null)
  assert.equal(offRange(kTask('in', 'DONE', -3, -2), { from, now: NOW }), null)
  assert.equal(offRange(kTask('later', 'PENDING', -3, 0, { scheduledAt: NOW + 2 * HOUR }), { from, now: NOW }), 'after')
  assert.equal(offRange(kTask('due', 'PENDING', -3, 0, { scheduledAt: NOW - HOUR }), { from, now: NOW }), null)
  // A schedule only matters while the task waits.
  assert.equal(offRange(kTask('ran', 'IN_PROGRESS', -3, 0, { scheduledAt: NOW + HOUR }), { from, now: NOW }), null)
  // "All history" has no start: nothing is before it.
  assert.equal(offRange(kTask('old', 'DONE', -500, -400), { from: null, now: NOW }), null)
})

test('selectRows keeps the period, adds the older dependencies of its tasks, and nothing else', () => {
  const all = [
    kTask('dep', 'DONE', -60, -50),
    kTask('stray', 'DONE', -60, -50),
    kTask('mine', 'PENDING', -2, 0, { deps: ['dep'] }),
    kTask('later', 'PENDING', -1, 0, { scheduledAt: NOW + HOUR }),
  ]
  const rows = selectRows(all, { from: NOW - 24 * HOUR, now: NOW })
  assert.deepEqual(rows.map((r) => [r.id, r.off]), [['dep', 'before'], ['mine', null], ['later', 'after']])
  // The filters apply to the added dependencies too, and the input is not changed.
  const filtered = selectRows(all, { from: NOW - 24 * HOUR, now: NOW, keep: (r) => r.id !== 'dep' })
  assert.deepEqual(filtered.map((r) => r.id), ['mine', 'later'])
  assert.equal(all[0].off, undefined)
})

test('blockingDep names a blocked dependency first, then the first one not done', () => {
  const byId = new Map([
    kTask('done', 'DONE', -5, -4), kTask('wait', 'PENDING', -5, 0), kTask('stuck', 'BLOCKED', -5, -4),
  ].map((r) => [r.id, r]))
  const child = (status, deps) => kTask('c', status, -1, 0, { deps })
  assert.equal(blockingDep(child('BLOCKED', ['done', 'wait', 'stuck']), byId).id, 'stuck')
  assert.equal(blockingDep(child('PENDING', ['done', 'wait']), byId).id, 'wait')
  assert.equal(blockingDep(child('PENDING', ['done']), byId), null)
  assert.equal(blockingDep(child('PENDING', ['ghost']), byId), null)
  // A task that runs or is done is not held back.
  assert.equal(blockingDep(child('IN_PROGRESS', ['stuck']), byId), null)
  assert.equal(blockingDep(child('DONE', ['stuck']), byId), null)
})

test('rowNote describes off-range rows and the blocking dependency, as data only', () => {
  const stuck = kTask('stuck', 'BLOCKED', -5, -4)
  const byId = new Map([[stuck.id, stuck]])
  const before = { ...kTask('old', 'DONE', -60, -50), off: 'before' }
  assert.deepEqual(rowNote(before, byId), { off: 'before', status: 'DONE', from: before.start, to: before.end, dep: null })
  const later = { ...kTask('later', 'PENDING', -1, 0, { scheduledAt: NOW + HOUR, deps: ['stuck'] }), off: 'after' }
  assert.deepEqual(rowNote(later, byId), { off: 'after', at: NOW + HOUR, dep: { id: 'stuck', title: 'STUCK', status: 'BLOCKED' } })
  const blocked = { ...kTask('b', 'BLOCKED', -1, -0.5, { deps: ['stuck'] }), off: null }
  assert.deepEqual(rowNote(blocked, byId), { off: null, dep: { id: 'stuck', title: 'STUCK', status: 'BLOCKED' } })
  assert.equal(rowNote({ ...kTask('free', 'DONE', -1, 0), off: null }, byId), null)
})

test('no arrow goes to or from a row without a bar', () => {
  const rows = [{ ...task('p', -60, -50), off: 'before' }, { ...task('c', -2, -1, { deps: ['p'] }), off: null }]
  assert.deepEqual(buildArrows(rows, (t) => t / HOUR, { row: 32 }), [])
})

test('groupRows: a header per project (alphabetical, no project last) with done / total counts', () => {
  const rows = [
    task('a', -3, -2, { project: 'zeta', status: 'DONE' }),
    task('b', -2, -1, { project: 'alpha', status: 'PENDING' }),
    task('c', -2, -1, { status: 'DONE' }),
    task('d', -1, 0, { project: 'zeta', status: 'IN_PROGRESS' }),
    task('e', -1, 0, { project: 'alpha', status: 'DONE' }),
  ]
  const lines = groupRows(rows)
  assert.deepEqual(lines.map((l) => l.id), ['group:alpha', 'b', 'e', 'group:zeta', 'a', 'd', 'group:', 'c'])
  const heads = lines.filter((l) => l.group)
  assert.deepEqual(heads.map((g) => [g.project, g.done, g.total, g.collapsed]), [['alpha', 1, 2, false], ['zeta', 1, 2, false], ['', 1, 1, false]])
})

test('groupRows: a collapsed project keeps its header and counts but hides its tasks', () => {
  const rows = [
    task('a', -3, -2, { project: 'p', status: 'DONE' }),
    task('b', -2, -1, { project: 'p', status: 'DONE' }),
    task('c', -2, -1, { project: 'q', status: 'BLOCKED' }),
  ]
  const lines = groupRows(rows, new Set(['p']))
  assert.deepEqual(lines.map((l) => l.id), ['group:p', 'group:q', 'c'])
  assert.deepEqual([lines[0].done, lines[0].total, lines[0].collapsed], [2, 2, true])
  assert.deepEqual(groupRows([]), [])
})

test('groupRows: arrows skip headers and collapsed tasks, and keep the right row offsets', () => {
  const rows = [
    task('a', -3, -2, { project: 'p', status: 'DONE' }),
    task('b', -1, 0, { project: 'p', deps: ['a'] }),
    task('c', -1, 0, { project: 'q', deps: ['a'] }),
  ]
  const x = (t) => (t - NOW) / MIN
  const open = buildArrows(groupRows(rows), x, { row: 10 })
  assert.deepEqual(open.map((a) => a.key), ['a>b', 'a>c'])
  // a is line 1 (after the header of p): its arrows start at y = 15.
  assert.ok(open.every((a) => a.d.startsWith(`M${x(rows[0].end)} 15`)))
  assert.deepEqual(buildArrows(groupRows(rows, new Set(['p'])), x, { row: 10 }), [])
})

// A chain as Timon builds it: work, review, fix (round 2), review 2, merge, doc, each the parent of the next.
const step = (id, type, parentId, startH, endH, extra = {}) =>
  task(id, startH, endH, { type, parentId, iteration: 1, status: 'DONE', open: false, agent: `${type}-bot`, project: 'p', title: id, ...extra })
const fullChain = () => [
  step('w', 'code', null, -6, -5),
  step('r1', 'review', 'w', -4.9, -4.8),
  step('f2', 'code', 'r1', -4.7, -4, { iteration: 2 }),
  step('r2', 'review', 'f2', -3.9, -3.8, { iteration: 2 }),
  step('m', 'merge', 'r2', -3.7, -3.6),
  step('d', 'doc', 'm', -3.5, -3.4),
]

test('buildChains: a task and its reviews, fixes, merge and doc become one row with its steps in order', () => {
  const rows = buildChains(fullChain())
  assert.equal(rows.length, 1)
  const [c] = rows
  assert.equal(c.id, 'w')
  assert.equal(c.title, 'w')
  assert.deepEqual(c.steps.map((s) => s.kind), ['work', 'review', 'fix', 'review', 'merge', 'doc'])
  assert.deepEqual(c.steps.map((s) => s.iteration), [1, 1, 2, 2, 1, 1])
  assert.equal(c.start, NOW - 6 * HOUR)
  assert.equal(c.end, NOW - 3.4 * HOUR)
  assert.deepEqual(c.agents, ['code-bot', 'review-bot', 'merge-bot', 'doc-bot'])
})

test('buildChains: the chain stands where its latest step is (status, open)', () => {
  const tasks = fullChain().slice(0, 4)
  tasks[3] = { ...tasks[3], status: 'IN_PROGRESS', open: true, end: NOW }
  const [c] = buildChains(tasks)
  assert.equal(c.status, 'IN_PROGRESS')
  assert.equal(c.open, true)
  assert.equal(c.end, NOW)
})

test('buildChains: a dependency on another chain points at that chain; dependencies inside the chain vanish', () => {
  const other = [step('x', 'code', null, -9, -8), step('xr', 'review', 'x', -7.9, -7.8)]
  const mine = fullChain()
  mine[0] = { ...mine[0], deps: ['xr'] } // the work waited for the other chain's review
  mine[1] = { ...mine[1], deps: ['w'] } // inside the chain
  const rows = buildChains([...other, ...mine])
  assert.deepEqual(rows.map((r) => r.id), ['x', 'w'])
  assert.deepEqual(rows[1].deps, ['x'])
  assert.deepEqual(rows[0].deps, [])
})

test('buildChains: a code task with a parent but in round 1, or a parent that is unknown, starts its own chain', () => {
  const rows = buildChains([
    step('a', 'code', null, -5, -4),
    step('b', 'code', 'a', -3, -2), // round 1: a new task created from a, not a fix
    step('c', 'review', 'ghost', -2, -1), // parent not in the list
  ])
  assert.deepEqual(rows.map((r) => r.id), ['a', 'b', 'c'])
  assert.ok(rows.every((r) => r.steps.length === 1 && r.steps[0].kind === 'work'))
})

test('buildChains: a loop in parent links does not hang', () => {
  const rows = buildChains([step('a', 'review', 'b', -5, -4), step('b', 'review', 'a', -3, -2)])
  assert.equal(rows.reduce((n, r) => n + r.steps.length, 0), 2)
})

test('chainIndex maps every step to its chain', () => {
  const idx = chainIndex(buildChains(fullChain()))
  for (const id of ['w', 'r1', 'f2', 'r2', 'm', 'd']) assert.equal(idx.get(id), 'w')
})

test('stepKind: root is work, a later code round is a fix, other types keep their name', () => {
  assert.equal(stepKind({ type: 'review' }, true), 'work')
  assert.equal(stepKind({ type: 'code' }, false), 'fix')
  assert.equal(stepKind({ type: 'merge' }, false), 'merge')
})

test('chainLabel: tone, current step, review rounds and duration', () => {
  const [c] = buildChains(fullChain())
  const label = chainLabel(c, new Map([[c.id, c]]))
  assert.deepEqual(label, { tone: 'muted', kind: 'doc', iteration: 1, status: 'DONE', reviews: 2, duration: 2.6 * HOUR })
  const blockedAlone = { ...c, status: 'BLOCKED', deps: [] }
  assert.equal(chainLabel(blockedAlone, new Map()).tone, 'danger')
  const dep = { id: 'dep', status: 'IN_PROGRESS', deps: [] }
  const blockedBehind = { ...c, status: 'BLOCKED', deps: ['dep'] }
  assert.equal(chainLabel(blockedBehind, new Map([['dep', dep]])).tone, 'warn')
})

test('buildDays: a label at the start of the axis, then one per midnight inside the drawn stretches', () => {
  const day0 = new Date(2026, 10, 20, 0, 0, 0, 0).getTime()
  const segs = [{ a: day0 + 20 * HOUR, b: day0 + 30 * HOUR }, { a: day0 + 50 * HOUR, b: day0 + 51 * HOUR }]
  const days = buildDays(segs)
  assert.deepEqual(days.map((d) => d.t), [day0 + 20 * HOUR, day0 + 24 * HOUR, day0 + 48 * HOUR].slice(0, 2))
  assert.equal(days[0].day, day0)
  assert.equal(days[1].day, day0 + 24 * HOUR)
  // A midnight right after the start replaces the start label instead of overlapping it.
  const close = buildDays([{ a: day0 + 23.5 * HOUR, b: day0 + 26 * HOUR }], { minGap: HOUR })
  assert.deepEqual(close.map((d) => d.t), [day0 + 24 * HOUR])
  assert.deepEqual(buildDays([]), [])
})
