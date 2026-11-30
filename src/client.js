// Browser half. Built into lib/client.js (the only file Timon serves) by `npm run build`.
import React from 'react'
import { NavLink, createTranslator, getLocale } from '@timon/ui'
import en from '../locales/en.json' with { type: 'json' }
import fr from '../locales/fr.json' with { type: 'json' }
import {
  HOUR, MIN, NO_PROJECT, assignColors, splitDuration, buildSegments, fitPxPerHour, layout,
  buildBreaks, buildTicks, buildNights, buildArrows, selectRows, rowNote, groupRows, needsAttention, blockingDep,
} from './timeline.js'
import { initials, themeCss, toneClass } from './theme.js'
import { agentPictures, avatarModes } from './avatars.js'

const h = React.createElement
const t = createTranslator({ en, fr })
const ROUTE = '/gantt'
const ROW = 48
const BAR_H = 18
const POLL_MS = 30_000
/** Timon's agent list (it carries each agent's picture): the web interface's address, then the daemon's. */
const AGENTS_UI = '/api/ui/agents'
const AGENTS_API = '/api/agents'
/** sessionStorage key of the collapsed project groups (kept for the browser session only). */
const COLLAPSED_KEY = 'timon-gantt.collapsed'
/** Room, in px, a row label needs beside a bar before it is drawn over the bar instead. */
const NOTE_ROOM = 200
/** Width of the label column: narrow screens, normal screens, wide screens (from 1280 px). */
const LABEL_W = { narrow: 220, normal: 420, wide: 500 }
/** Width of the agent column inside the label column (avatar and name). */
const WHO_W = { narrow: 24, normal: 132, wide: 150 }
const STATUSES = ['PENDING', 'IN_PROGRESS', 'DONE', 'BLOCKED']
const SPANS = [
  { id: '5m', hours: 5 / 60 }, { id: '15m', hours: 15 / 60 }, { id: '30m', hours: 30 / 60 },
  { id: '1h', hours: 1 }, { id: '6h', hours: 6 }, { id: '12h', hours: 12 }, { id: '24h', hours: 24 },
  { id: '2d', hours: 48 }, { id: '7d', hours: 168 }, { id: '30d', hours: 720 }, { id: 'all', hours: 0 },
]
// 0 = fit the drawn time to the width of the page; the others are a fixed number of px per hour.
const SCALES = [{ id: 'fit', v: 0 }, { id: 'tight', v: 60 }, { id: 'normal', v: 140 }, { id: 'wide', v: 320 }]

/* ─────────────────────────── Formatting ─────────────────────────── */

const formatters = new Map()
function formatter(kind) {
  const locale = getLocale()
  const key = `${locale}|${kind}`
  if (!formatters.has(key)) {
    const options = {
      when: { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' },
      day: { weekday: 'short', day: 'numeric', month: 'short' },
      date: { day: 'numeric', month: 'short' },
      time: { hour: '2-digit', minute: '2-digit' },
    }[kind]
    formatters.set(key, new Intl.DateTimeFormat(locale, options))
  }
  return formatters.get(key)
}

function duration(ms) {
  const d = splitDuration(ms)
  if (d.under) return t('duration.under')
  if (d.days !== undefined) return t('duration.days', { days: d.days, hours: d.hours })
  if (d.hours !== undefined) return t('duration.hours', { hours: d.hours, minutes: String(d.minutes).padStart(2, '0') })
  return t('duration.minutes', { minutes: d.minutes })
}

function describe(task, now) {
  const when = (ms) => formatter('when').format(ms)
  const lines = [task.title, [t(`status.${task.status}`), task.agent, task.project].filter(Boolean).join(' · '), t('bar.created', { when: when(task.start) })]
  if (task.startedAt !== null) {
    lines.push(t('bar.started', { when: when(task.startedAt) }))
    lines.push(t('bar.queued', { duration: duration(task.startedAt - task.start) }))
  }
  lines.push(task.open
    ? t('bar.openSince', { duration: duration(now - task.start) })
    : t('bar.closed', { when: when(task.end), duration: duration(task.end - task.start) }))
  return lines.join('\n')
}

function dateRange(from, to) {
  const f = formatter('date')
  if (typeof f.formatRange === 'function') return f.formatRange(from, Math.max(from, to))
  const a = f.format(from)
  const b = f.format(to)
  return a === b ? a : `${a} – ${b}`
}

/** The plain-text label of a row (see `rowNote`): where an off-range task lies, and what blocks it. */
function noteText(note, status) {
  if (!note) return ''
  const parts = []
  if (note.off === 'before') parts.push(t('row.before', { status: t(`status.${note.status}`), range: dateRange(note.from, note.to) }))
  if (note.dep) parts.push(t(status === 'BLOCKED' ? 'row.blockedBy' : 'row.waitingFor', { title: note.dep.title, status: t(`status.${note.dep.status}`) }))
  if (note.off === 'after') parts.push(t('row.after', { when: formatter('when').format(note.at) }))
  return parts.join(' · ')
}

/** The detail line of a "Needs attention" entry (see `needsAttention`). */
function attentionText(item, byId, now) {
  if (item.kind === 'blocked') {
    const dep = blockingDep(item.task, byId)
    if (dep) return t('row.blockedBy', { title: dep.title, status: t(`status.${dep.status}`) })
  }
  return t(`attention.detail.${item.kind}`, { duration: duration(now - item.since) })
}

function readCollapsed() {
  try {
    const list = JSON.parse(window.sessionStorage.getItem(COLLAPSED_KEY) || '[]')
    return new Set(Array.isArray(list) ? list.filter((p) => typeof p === 'string') : [])
  } catch { return new Set() }
}

function saveCollapsed(set) {
  try { window.sessionStorage.setItem(COLLAPSED_KEY, JSON.stringify([...set])) } catch { /* storage unavailable: kept in memory only */ }
}

const unique = (rows, key) => [...new Set(rows.map((r) => r[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b))

/* ─────────────────────────── Styles ─────────────────────────── */

// Neutral surfaces, text and borders come from Timon's own tokens; every other colour is a token of `src/theme.js`.
const SURFACE = 'hsl(var(--card, var(--background)))'
const css = `
${themeCss()}
.gt-wrap{display:grid;gap:18px;padding:24px 28px;max-width:100%;color:hsl(var(--foreground));font-family:Inter,"Inter Variable",ui-sans-serif,system-ui,"Segoe UI Variable Text","Segoe UI",sans-serif;font-feature-settings:"cv11","ss01";-webkit-font-smoothing:antialiased;letter-spacing:-.003em}
.gt-wrap button,.gt-wrap select,.gt-wrap input{font-family:inherit}
.gt-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.gt-wrap h1{margin:0;font-size:22px;font-weight:600;letter-spacing:-.02em}
.gt-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px}
.gt-tgroup{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.gt-tgroup + .gt-tgroup{padding-left:18px;border-left:1px solid hsl(var(--border) / .7)}
.gt-ctl,.gt-toggle{box-sizing:border-box;height:32px;font:inherit;font-size:13px;color:hsl(var(--foreground));background:hsl(var(--muted) / .7);border:1px solid transparent;border-radius:8px;padding:0 10px;cursor:pointer}
.gt-ctl:hover,.gt-toggle:hover{background:hsl(var(--muted))}
.gt-ctl:focus-visible,.gt-toggle:focus-within,.gt-pill:focus-within,.gt-chip:focus-visible{outline:2px solid hsl(var(--foreground) / .7);outline-offset:1px}
.gt-btn{font-weight:500;padding:0 14px}
.gt-toggle{display:inline-flex;align-items:center;gap:7px;padding:0 12px;user-select:none}
.gt-toggle input,.gt-pill input{margin:0;accent-color:hsl(var(--primary))}
.gt-legend{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:12.5px;color:hsl(var(--muted-foreground))}
.gt-legend .gt-count{margin-left:auto;font-variant-numeric:tabular-nums}
.gt-pill,.gt-chip{box-sizing:border-box;height:28px;display:inline-flex;align-items:center;gap:7px;padding:0 10px;border-radius:999px;border:1px solid hsl(var(--border) / .8);background:none;font:inherit;font-size:12.5px;color:hsl(var(--foreground));cursor:pointer;user-select:none}
.gt-pill.off{color:hsl(var(--muted-foreground))}
.gt-pill.off input,.gt-pill.off .gt-sw{opacity:.4}
.gt-chip{padding:0 10px 0 3px}
.gt-chip[aria-pressed=true]{background:hsl(var(--muted));border-color:hsl(var(--muted-foreground) / .6);font-weight:600}
.gt-sw{display:inline-block;box-sizing:border-box;width:18px;height:9px;border-radius:3px}
.gt-fillbar{background:var(--gt-solid)}
.gt-fillbar.st-IN_PROGRESS{background:var(--gt-tint);box-shadow:inset 0 0 0 1px var(--gt-solid),inset -3px 0 0 var(--gt-solid)}
.gt-fillbar.st-PENDING{background:${SURFACE};box-shadow:inset 0 0 0 1px var(--gt-solid)}
.gt-fillbar.st-BLOCKED{background:var(--gt-tint);box-shadow:inset 0 0 0 1.5px var(--gt-blocked)}
.gt-av{flex:none;box-sizing:border-box;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:hsl(var(--muted));color:hsl(var(--muted-foreground));font-size:9.5px;font-weight:600;letter-spacing:.02em;line-height:1}
.gt-av.sm{width:20px;height:20px;font-size:8.5px}
.gt-av.pic{overflow:hidden;box-shadow:0 0 0 1px hsl(var(--border) / .8)}
.gt-av img{width:100%;height:100%;object-fit:cover;display:block}
.gt-box{overflow:auto;border:1px solid hsl(var(--border) / .8);border-radius:12px;max-height:calc(100vh - 290px);background:${SURFACE}}
.gt-inner{display:flex}
.gt-labels{position:sticky;left:0;z-index:5;flex:none;width:var(--gt-label);border-right:1px solid hsl(var(--border) / .7);background:${SURFACE}}
.gt-head{box-sizing:border-box;height:44px;position:sticky;top:0;z-index:6;display:flex;align-items:center;gap:12px;padding:0 16px;border-bottom:1px solid hsl(var(--border) / .7);font-size:12px;font-weight:500;color:hsl(var(--muted-foreground));background:${SURFACE}}
.gt-head span:first-child{flex:1}
.gt-head span:last-child{width:var(--gt-who);flex:none}
.gt-label{box-sizing:border-box;height:${ROW}px;display:flex;align-items:center;gap:12px;padding:0 16px;overflow:hidden;border-bottom:1px solid hsl(var(--border) / .35)}
.gt-ltitle{flex:1;min-width:0;font-size:13px;font-weight:450;line-height:16px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.gt-who{flex:none;width:var(--gt-who);display:flex;align-items:center;gap:8px;min-width:0;font-size:12.5px;color:hsl(var(--foreground) / .85);white-space:nowrap}
.gt-who span{min-width:0;overflow:hidden;text-overflow:ellipsis}
@media (max-width:760px){.gt-who span,.gt-head span:last-child{display:none}.gt-wrap{--gt-who:24px}.gt-label{padding:0 10px}}
.gt-group{border-bottom-color:hsl(var(--border) / .7)}
.gt-group button{font:inherit;display:flex;align-items:center;gap:10px;flex:1;min-width:0;height:100%;padding:0;border:0;background:none;color:hsl(var(--foreground));cursor:pointer;text-align:left}
.gt-group button:focus-visible{outline:2px solid hsl(var(--foreground) / .7);outline-offset:-2px}
.gt-chev{flex:none;width:12px;height:12px;color:hsl(var(--muted-foreground));transition:transform .15s}
.gt-chev.shut{transform:rotate(-90deg)}
.gt-gname{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;font-weight:600;letter-spacing:-.01em}
.gt-progress{flex:none;width:40px;height:4px;border-radius:999px;background:hsl(var(--border) / .7);overflow:hidden}
.gt-progress > div{height:100%;border-radius:inherit;background:var(--gt-solid)}
.gt-gcount{flex:none;font-size:12.5px;color:hsl(var(--muted-foreground));white-space:nowrap;font-variant-numeric:tabular-nums}
.gt-canvas{position:relative;flex:none}
.gt-ruler{box-sizing:border-box;height:44px;position:sticky;top:0;z-index:4;background:${SURFACE};border-bottom:1px solid hsl(var(--border) / .7)}
.gt-tick{position:absolute;top:0;bottom:0;display:flex;align-items:center;padding-left:6px;font-size:11.5px;color:hsl(var(--muted-foreground));white-space:nowrap;font-variant-numeric:tabular-nums}
.gt-tick.day{font-weight:600;color:hsl(var(--foreground));text-transform:uppercase;font-size:11px;letter-spacing:.03em}
.gt-tick.day::before{content:"";position:absolute;left:0;top:10px;bottom:10px;border-left:1px solid hsl(var(--border))}
.gt-nowtag{position:absolute;top:50%;z-index:2;transform:translate(-50%,-50%);padding:2px 6px;border-radius:5px;background:var(--gt-now);color:${SURFACE};font-size:11px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.gt-grid{position:absolute;top:44px;bottom:0;border-left:1px solid hsl(var(--border) / .14)}
.gt-grid.day{border-left-color:hsl(var(--border) / .55)}
.gt-night{position:absolute;top:44px;bottom:0;background:hsl(var(--muted) / .55)}
.gt-break{position:absolute;top:44px;bottom:0;z-index:1;background:hsl(var(--muted) / .8)}
.gt-break span{position:absolute;top:6px;left:50%;transform:translateX(-50%);font-size:10.5px;color:hsl(var(--muted-foreground));white-space:nowrap;font-variant-numeric:tabular-nums}
.gt-rows{position:relative}
.gt-rowbg{position:absolute;left:0;right:0;box-sizing:border-box;height:${ROW}px;border-bottom:1px solid hsl(var(--border) / .35)}
.gt-grouprow{border-bottom-color:hsl(var(--border) / .7)}
.gt-task{position:absolute;z-index:2;box-sizing:border-box;height:${BAR_H}px;border-radius:4px;min-width:6px}
.gt-task:focus-visible{outline:2px solid hsl(var(--foreground) / .8);outline-offset:2px}
.gt-queue{position:absolute;z-index:2;height:2px;border-radius:1px;background:var(--gt-solid);opacity:.35}
.gt-off{position:absolute;z-index:2;height:${ROW}px;display:flex;align-items:center;font-size:12px;color:hsl(var(--muted-foreground));white-space:nowrap;overflow:hidden;max-width:min(420px,90%)}
.gt-off.st-BLOCKED{color:var(--gt-blocked);font-weight:500}
.gt-off span{overflow:hidden;text-overflow:ellipsis}
.gt-off:focus-visible{outline:2px solid hsl(var(--foreground) / .7);outline-offset:-2px}
.gt-now{position:absolute;top:44px;bottom:0;z-index:3;border-left:1.5px solid var(--gt-now)}
.gt-arrows{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.gt-arrows path{stroke:var(--gt-arrow)}
.gt-arrows marker path{fill:var(--gt-arrow);stroke:none}
.gt-empty{padding:36px;text-align:center;color:hsl(var(--muted-foreground))}
.gt-banner{padding:10px 14px;border:1px solid hsl(var(--border));border-radius:10px;font-size:13px;color:var(--gt-blocked)}
.gt-note{font-size:12px;line-height:1.55;color:hsl(var(--muted-foreground));margin:0;max-width:110ch}
.gt-attn{font-size:13px}
.gt-attn h2{margin:0 0 6px;padding-bottom:10px;border-bottom:1px solid hsl(var(--border) / .7);font-size:15px;font-weight:600;letter-spacing:-.01em}
.gt-attn ul{list-style:none;margin:0;padding:0;max-height:200px;overflow:auto}
.gt-attn li + li{border-top:1px solid hsl(var(--border) / .45)}
.gt-attn button{font:inherit;width:100%;min-height:48px;display:flex;align-items:center;gap:12px;padding:6px 8px 6px 2px;border:0;border-radius:8px;background:none;color:hsl(var(--foreground));cursor:pointer;text-align:left;white-space:nowrap;overflow:hidden}
.gt-attn button:hover{background:hsl(var(--muted) / .6)}
.gt-attn button:focus-visible{outline:2px solid hsl(var(--foreground) / .7);outline-offset:-2px}
.gt-atext{flex:0 1 38%;min-width:0;display:grid;gap:1px}
.gt-atext b{font-weight:500;overflow:hidden;text-overflow:ellipsis}
.gt-atext small{font-size:12px;color:hsl(var(--muted-foreground));overflow:hidden;text-overflow:ellipsis}
.gt-kind{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:500;overflow:hidden}
.gt-kind svg{flex:none;width:14px;height:14px}
.gt-kind span{overflow:hidden;text-overflow:ellipsis}
.gt-kind.failed{color:var(--gt-failed)}
.gt-kind.blocked{color:var(--gt-blocked)}
.gt-kind.stale{color:var(--gt-stale)}
.gt-kind.queued{color:var(--gt-queued)}
`

/**
 * A small round avatar: the agent's Timon picture when it has one, else its initials on a neutral disc. A picture that
 * fails to load falls back to the initials. Decorative: the agent's name is always written next to it.
 */
function Avatar({ name, src, small = false }) {
  const [failed, setFailed] = React.useState('')
  const picture = src && failed !== src ? src : ''
  return h('span', { className: `gt-av${small ? ' sm' : ''}${picture ? ' pic' : ''}`, 'aria-hidden': true },
    picture
      ? h('img', { src: picture, alt: '', loading: 'lazy', decoding: 'async', draggable: false, referrerPolicy: 'no-referrer', onError: () => setFailed(picture) })
      : initials(name))
}
const avatar = (name, src, small = false) => h(Avatar, { name, src, small })

const Chevron = ({ shut }) => h('svg', { className: `gt-chev${shut ? ' shut' : ''}`, viewBox: '0 0 12 12', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
  h('path', { d: 'M3 4.5 6 7.5 9 4.5' }))

/** The header line of a project group: a button that folds or unfolds it, with its progress. */
function groupLabel(group, onToggle, tone) {
  const name = group.project || t('group.none')
  const progress = t('group.progress', { done: group.done, total: group.total })
  const pct = group.total ? Math.round((group.done / group.total) * 100) : 0
  return h('div', { key: group.id, className: `gt-label gt-group ${toneClass(tone)}`, title: `${name} · ${progress}` },
    h('button', {
      type: 'button', 'aria-expanded': !group.collapsed, onClick: () => onToggle(group.project),
      'aria-label': t(group.collapsed ? 'group.expand' : 'group.collapse', { project: name, progress }),
    },
    h(Chevron, { shut: group.collapsed }),
    h('span', { className: 'gt-gname' }, name),
    h('span', { className: 'gt-progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': group.total, 'aria-valuenow': group.done, 'aria-label': progress },
      h('div', { style: { width: `${pct}%` } })),
    h('span', { className: 'gt-gcount' }, progress)))
}

/** A small circled exclamation mark, in the colour of the problem it precedes. */
const AlertIcon = () => h('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', 'aria-hidden': true },
  h('circle', { cx: 8, cy: 8, r: 6.25 }), h('path', { d: 'M8 4.9v3.6M8 10.9v.1' }))

const GanttIcon = ({ className }) => h('svg', { className, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
  h('path', { d: 'M4 5v14' }), h('rect', { x: 7, y: 5, width: 8, height: 3.5, rx: 1 }), h('rect', { x: 10, y: 10.5, width: 9, height: 3.5, rx: 1 }), h('rect', { x: 7, y: 16, width: 6, height: 3, rx: 1 }))

/* ─────────────────────────── Page ─────────────────────────── */

function Page({ ctx }) {
  const [data, setData] = React.useState(null)
  const [error, setError] = React.useState('')
  const [span, setSpan] = React.useState('24h')
  const [project, setProject] = React.useState('')
  const [pickedAgent, setAgent] = React.useState('')
  const [statuses, setStatuses] = React.useState(() => new Set(STATUSES))
  const [hideMirror, setHideMirror] = React.useState(true)
  const [compress, setCompress] = React.useState(true)
  const [zoom, setZoom] = React.useState(0)
  const [box, setBox] = React.useState(null)
  const [size, setSize] = React.useState({ vw: 1000, labelW: LABEL_W.normal, whoW: WHO_W.normal })
  const scrolledFor = React.useRef('')
  const requestId = React.useRef(0)
  const [focusId, setFocusId] = React.useState('')
  const [collapsed, setCollapsed] = React.useState(readCollapsed)

  // Several requests can overlap (a poll and a click on Refresh): only the latest one is kept.
  const load = React.useCallback(async () => {
    const mine = ++requestId.current
    try {
      const res = await ctx.api(`/tasks${hideMirror ? '' : '?mirror=1'}`, { cache: 'no-store' })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body?.detail || body?.error || `HTTP ${res.status}`)
      if (mine !== requestId.current) return
      setData(body)
      setError('')
    } catch (e) {
      if (mine === requestId.current) setError(String(e?.message || e))
    }
  }, [ctx, hideMirror])
  // Agent pictures, read once per visit: Timon's agent list gives the picture, the plugin's route the chosen head.
  // Optional: any failure leaves the initials.
  const [pictures, setPictures] = React.useState(() => new Map())
  React.useEffect(() => {
    let live = true
    const json = (call) => Promise.resolve().then(call).then((res) => (res?.ok ? res.json() : null)).catch(() => null)
    const read = (path) => json(() => fetch(path, { credentials: 'same-origin', cache: 'no-store' }))
    Promise.all([
      // The web interface serves the agent list under /api/ui; the daemon's own address is the fallback.
      read(AGENTS_UI).then((body) => body ?? read(AGENTS_API)),
      json(() => ctx.api('/agents', { cache: 'no-store' })),
    ]).then(([agents, modes]) => { if (live) setPictures(agentPictures(agents, avatarModes(modes))) })
    return () => { live = false }
  }, [ctx])

  React.useEffect(() => {
    load()
    const poll = () => { if (document.visibilityState !== 'hidden') load() }
    const timer = setInterval(poll, POLL_MS)
    document.addEventListener('visibilitychange', poll)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', poll) }
  }, [load])

  // Width of the scrolling area: the "fit" scale depends on it.
  React.useEffect(() => {
    if (!box) return undefined
    const measure = () => {
      const narrow = window.matchMedia?.('(max-width:760px)').matches
      const wide = window.matchMedia?.('(min-width:1280px)').matches
      const pick = (w) => (narrow ? w.narrow : wide ? w.wide : w.normal)
      setSize({ vw: box.clientWidth || 1000, labelW: pick(LABEL_W), whoW: pick(WHO_W) })
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(measure)
    ro.observe(box)
    return () => ro.disconnect()
  }, [box])

  const all = React.useMemo(() => data?.tasks || [], [data])
  // One tone per project: the bars of a project share it, as do its group's progress bar.
  const colors = React.useMemo(() => assignColors(unique(all, 'project')), [all])
  const toneOf = (projectName) => colors.get(projectName) || NO_PROJECT
  // Agents offered in the filter and the legend: only those with tasks in the selected project.
  const agents = React.useMemo(() => unique(project ? all.filter((task) => task.project === project) : all, 'agent'), [all, project])
  // A selected agent that is no longer offered (refresh, project change) stops filtering.
  const agent = agents.includes(pickedAgent) ? pickedAgent : ''
  const now = data?.now || Date.now()
  const spanHours = SPANS.find((s) => s.id === span)?.hours || 0

  // Rows: the tasks of the period, plus the older tasks they depend on. A row whose task lies outside the period
  // (`off`) has no bar, only a plain-text label; `drawn` are the rows with a bar, which shape the time axis.
  const byId = React.useMemo(() => new Map(all.map((task) => [task.id, task])), [all])
  const view = React.useMemo(() => {
    const from = spanHours ? now - spanHours * HOUR : null
    const keep = (task) => statuses.has(task.status) && (!project || task.project === project) && (!agent || task.agent === agent)
    return selectRows(all, { from, now, keep })
  }, [all, spanHours, project, agent, statuses, now])
  const drawn = React.useMemo(() => view.filter((task) => !task.off), [view])
  // The lines of the chart: a header per project, followed by its tasks unless the group is collapsed.
  const lines = React.useMemo(() => groupRows(view, collapsed), [view, collapsed])
  const shown = React.useMemo(() => lines.filter((line) => !line.group), [lines])
  const attention = React.useMemo(() => needsAttention(view, byId, { now }), [view, byId, now])
  // A click in the panel opens the task's group if needed, then scrolls its bar (or label) into view once drawn.
  const [jumpTo, setJumpTo] = React.useState(null)
  const jump = (task) => {
    const key = task.project || ''
    if (collapsed.has(key)) toggleGroup(key)
    setFocusId(task.id)
    setJumpTo({ id: task.id })
  }
  React.useEffect(() => {
    if (!jumpTo || !box) return
    // The group opens in the same render as the click, so the row is drawn by now; a row gone meanwhile is skipped.
    const el = box.querySelector(`[data-task="${CSS.escape(jumpTo.id)}"]`)
    el?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' })
    el?.focus({ preventScroll: true })
    setJumpTo(null)
  }, [jumpTo, box, lines])
  const toggleGroup = (p) => setCollapsed((prev) => {
    const next = new Set(prev)
    next.has(p) ? next.delete(p) : next.add(p)
    saveCollapsed(next)
    return next
  })

  // Time axis.
  const t0 = spanHours ? now - spanHours * HOUR : Math.min(now - HOUR, ...drawn.map((task) => task.start))
  const pad = spanHours ? Math.min(10 * MIN, spanHours * HOUR * 0.03) : 10 * MIN
  const end = now + pad * 1.5
  const rawSegments = React.useMemo(
    () => buildSegments(drawn, { now, t0, end, pad, compress }),
    [drawn, now, t0, end, pad, compress])
  const pxPerHour = zoom || fitPxPerHour(rawSegments, size.vw - size.labelW)
  const { segments, width, x } = layout(rawSegments, pxPerHour)
  const breaks = buildBreaks(segments, x, drawn)
  const ticks = buildTicks(segments, pxPerHour)
  const nights = buildNights(segments)
  const arrows = buildArrows(lines, x, { row: ROW, barHalf: BAR_H / 2 })

  // Show the present (the right end) when the data arrives or the axis changes, not at every poll.
  const axisKey = `${span}|${zoom}|${compress}|${hideMirror}`
  React.useEffect(() => {
    if (!box) { scrolledFor.current = ''; return } // the chart was removed (empty view): scroll again when it is back
    if (!data || scrolledFor.current === axisKey) return
    box.scrollLeft = box.scrollWidth
    scrolledFor.current = axisKey
  }, [box, data, axisKey])

  const toggleStatus = (s) => setStatuses((prev) => { const next = new Set(prev); next.has(s) ? next.delete(s) : next.add(s); return next })
  const bodyH = Math.max(lines.length, 1) * ROW
  // One tab stop for the whole chart: the arrow keys move between the bars of the open groups.
  const rovingId = shown.some((task) => task.id === focusId) ? focusId : shown[0]?.id
  const moveFocus = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity }[e.key]
    if (step === undefined) return
    e.preventDefault()
    const at = shown.findIndex((task) => task.id === e.currentTarget.dataset.task)
    const next = shown[Math.min(shown.length - 1, Math.max(0, step === Infinity ? shown.length - 1 : step === -Infinity ? 0 : at + step))]
    if (!next) return
    box?.querySelector(`[data-task="${CSS.escape(next.id)}"]`)?.focus()
  }
  const staleError = error && data
  const truncated = (data?.truncated || []).map((s) => t(`status.${s}`)).join(', ')

  // A row's label: the title, then the agent (avatar and name) in its own column. The group names the project.
  const rowLabel = (task) =>
    h('div', { key: task.id, className: 'gt-label', title: [task.title, task.agent, task.project].filter(Boolean).join(' · ') },
      h('span', { className: 'gt-ltitle' }, task.title),
      h('span', { className: 'gt-who' }, task.agent ? avatar(task.agent, pictures.get(task.agent)) : null, h('span', null, task.agent || '')))

  return h('div', { className: 'gt-wrap' },
    h('style', null, css),
    h('div', { className: 'gt-top' },
      h('h1', null, t('title')),
      h('button', { type: 'button', className: 'gt-ctl gt-btn', onClick: load }, t('filters.refresh'))),
    h('div', { className: 'gt-toolbar' },
      h('div', { className: 'gt-tgroup', role: 'group', 'aria-label': t('filters.view') },
        h('select', { className: 'gt-ctl', value: span, onChange: (e) => setSpan(e.target.value), 'aria-label': t('filters.period') },
          SPANS.map((s) => h('option', { key: s.id, value: s.id }, t(`span.${s.id}`)))),
        h('select', { className: 'gt-ctl', value: zoom, onChange: (e) => setZoom(Number(e.target.value)), 'aria-label': t('filters.scale') },
          SCALES.map((s) => h('option', { key: s.id, value: s.v }, t('filters.scaleOption', { name: t(`scale.${s.id}`) })))),
        h('label', { className: 'gt-toggle' }, h('input', { type: 'checkbox', checked: compress, onChange: (e) => setCompress(e.target.checked) }), t('filters.compress'))),
      h('div', { className: 'gt-tgroup', role: 'group', 'aria-label': t('filters.filters') },
        h('select', { className: 'gt-ctl', value: project, onChange: (e) => { setProject(e.target.value); setAgent('') }, 'aria-label': t('filters.project') },
          h('option', { value: '' }, t('filters.allProjects')), unique(all, 'project').map((p) => h('option', { key: p, value: p }, p))),
        h('select', { className: 'gt-ctl', value: agent, onChange: (e) => setAgent(e.target.value), 'aria-label': t('filters.agent') },
          h('option', { value: '' }, t('filters.allAgents')), agents.map((a) => h('option', { key: a, value: a }, a))),
        h('label', { className: 'gt-toggle' }, h('input', { type: 'checkbox', checked: hideMirror, onChange: (e) => setHideMirror(e.target.checked) }), t('filters.hideMirrors')))),
    h('div', { className: 'gt-legend', role: 'group', 'aria-label': t('legend.status') },
      STATUSES.map((s) =>
        h('label', { key: s, className: `gt-pill${statuses.has(s) ? '' : ' off'}` },
          h('input', { type: 'checkbox', checked: statuses.has(s), onChange: () => toggleStatus(s) }),
          h('i', { className: `gt-sw gt-fillbar st-${s} ${toneClass(NO_PROJECT)}`, 'aria-hidden': true }), t(`status.${s}`))),
      h('span', { className: 'gt-count' }, t('legend.count', { count: view.length }))),
    agents.length ? h('div', { className: 'gt-legend', role: 'group', 'aria-label': t('legend.agents') },
      agents.map((a) =>
        h('button', {
          key: a, type: 'button', className: 'gt-chip', 'aria-pressed': agent === a, onClick: () => setAgent(agent === a ? '' : a),
          title: agent === a ? t('legend.showAll') : t('legend.filterOn', { agent: a }),
        }, avatar(a, pictures.get(a), true), a))) : null,
    data?.truncated?.length ? h('div', { className: 'gt-banner', role: 'status' }, t('table.truncated', { limit: 1000, statuses: truncated })) : null,
    staleError ? h('div', { className: 'gt-banner', role: 'status' }, t('table.staleError', { message: error })) : null,
    data && view.length && attention.length ? h('section', { className: 'gt-attn', 'aria-labelledby': 'gt-attn-title' },
      h('h2', { id: 'gt-attn-title' }, t('attention.title', { count: attention.length })),
      h('ul', null, attention.map((item) => h('li', { key: item.task.id },
        h('button', { type: 'button', onClick: () => jump(item.task), title: t('attention.show', { title: item.task.title }) },
          avatar(item.task.agent || '', pictures.get(item.task.agent)),
          h('span', { className: 'gt-atext' },
            h('b', null, item.task.title),
            h('small', null, [item.task.agent, item.task.project].filter(Boolean).join(' · '))),
          h('span', { className: `gt-kind ${item.kind}` }, AlertIcon(),
            h('span', null, `${t(`attention.kind.${item.kind}`)} · ${attentionText(item, byId, now)}`))))))) : null,
    !data && error ? h('div', { className: 'gt-empty', role: 'alert' }, t('table.error', { message: error }))
      : !data ? h('div', { className: 'gt-empty' }, t('table.loading'))
      : !view.length ? h('div', { className: 'gt-empty' }, t('table.empty'))
      : h('div', { className: 'gt-box', ref: setBox, style: { '--gt-label': `${size.labelW}px`, '--gt-who': `${size.whoW}px` } },
        h('div', { className: 'gt-inner' },
          h('div', { className: 'gt-labels' },
            h('div', { className: 'gt-head' }, h('span', null, t('table.task')), h('span', null, t('table.agent'))),
            lines.map((task) => task.group ? groupLabel(task, toggleGroup, toneOf(task.project)) : rowLabel(task))),
          h('div', { className: 'gt-canvas', style: { width } },
            h('div', { className: 'gt-ruler' },
              ticks.map((k) => h('div', { key: k.t, className: `gt-tick${k.isDay ? ' day' : ''}`, style: { left: x(k.t) } }, (k.isDay ? formatter('day') : formatter('time')).format(k.t))),
              h('div', { className: 'gt-nowtag', style: { left: x(now) }, title: t('table.now') }, formatter('time').format(now))),
            nights.map((n) => h('div', { key: `n${n.from}`, className: 'gt-night', style: { left: x(n.from), width: x(n.to) - x(n.from) } })),
            ticks.map((k) => h('div', { key: `g${k.t}`, className: `gt-grid${k.isDay ? ' day' : ''}`, style: { left: x(k.t) } })),
            breaks.map((b) => h('div', { key: `b${b.left}`, className: 'gt-break', style: { left: b.left, width: b.width }, title: t(b.busy ? 'break.titleBusy' : 'break.title', { idle: duration(b.idle) }) },
              h('span', null, t('break.label', { idle: duration(b.idle) })))),
            h('div', { className: 'gt-rows', style: { height: bodyH } },
              lines.map((line, i) => h('div', { key: `r${line.id}`, className: `gt-rowbg${line.group ? ' gt-grouprow' : ''}`, style: { top: i * ROW } })),
              h('svg', { className: 'gt-arrows', width, height: bodyH, 'aria-hidden': true },
                h('defs', null, h('marker', { id: 'gt-head', viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 6, markerHeight: 6, orient: 'auto' }, h('path', { d: 'M0 0 8 4 0 8Z' }))),
                arrows.map((a) => h('path', { key: a.key, d: a.d, fill: 'none', strokeWidth: 1.25, opacity: 0.75, markerEnd: 'url(#gt-head)' }))),
              lines.map((task, i) => {
                if (task.group) return null
                const note = noteText(rowNote(task, byId), task.status)
                const text = note ? `${note}\n${describe(task, now)}` : describe(task, now)
                const focus = {
                  role: 'img', tabIndex: task.id === rovingId ? 0 : -1, 'data-task': task.id, onFocus: () => setFocusId(task.id), onKeyDown: moveFocus,
                  'aria-label': text.replace(/\n/g, '. '), title: text,
                }
                if (task.off) {
                  // No bar in the period: a muted label at the edge the task lies beyond.
                  const side = task.off === 'before' ? { left: x(segments[0].a) + 6 } : { right: 8, justifyContent: 'flex-end' }
                  const label = task.off === 'before' ? `‹ ${note}` : `${note} ›`
                  return h('div', { key: task.id, className: `gt-off st-${task.status}`, ...focus, style: { top: i * ROW, ...side } }, h('span', null, label))
                }
                const tone = toneClass(toneOf(task.project))
                const barFrom = Math.max(task.startedAt ?? task.start, t0)
                const left = x(barFrom)
                const top = i * ROW + (ROW - BAR_H) / 2
                const queueLeft = x(Math.max(task.start, t0))
                const barEnd = left + Math.max(8, x(task.end) - left)
                // The blocking dependency is written after the bar, else before it, else over its start.
                const notePlace = barEnd + NOTE_ROOM <= width ? { left: barEnd + 8 }
                  : queueLeft >= NOTE_ROOM ? { right: width - queueLeft + 8, justifyContent: 'flex-end' }
                  : { left: queueLeft + 4, zIndex: 3, height: 'auto', top: top + 2, padding: '1px 6px', borderRadius: 4, background: 'hsl(var(--background) / .85)' }
                return h(React.Fragment, { key: task.id },
                  task.startedAt !== null && left - queueLeft > 1
                    ? h('div', { className: `gt-queue ${tone}`, style: { left: queueLeft, width: left - queueLeft, top: top + BAR_H / 2 - 2 }, 'aria-hidden': true })
                    : null,
                  h('div', {
                    className: `gt-task gt-fillbar st-${task.status} ${tone}`, ...focus,
                    style: { left, width: barEnd - left, top },
                  }),
                  note ? h('div', { className: `gt-off st-${task.status}`, 'aria-hidden': true, title: text, style: { top: i * ROW, ...notePlace } }, h('span', null, note)) : null)
              }),
              h('div', { className: 'gt-now', style: { left: x(now) }, title: t('table.now') }))))),
    h('p', { className: 'gt-note' }, t('note')))
}

export function apply(ctx) {
  const off = [
    ctx.slots.register({ slot: 'nav.item', key: ROUTE }, () => h(NavLink, { href: ROUTE, label: t('nav'), icon: GanttIcon })),
    ctx.slots.register({ slot: 'page', key: ROUTE }, () => h(Page, { ctx })),
  ]
  return () => off.forEach((dispose) => { try { typeof dispose === 'function' ? dispose() : dispose?.dispose?.() } catch { /* already gone */ } })
}
