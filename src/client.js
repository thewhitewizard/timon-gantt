// Browser half. Built into lib/client.js (the only file Timon serves) by `npm run build`.
import React from 'react'
import { NavLink, createTranslator, getLocale } from '@timon/ui'
import en from '../locales/en.json' with { type: 'json' }
import fr from '../locales/fr.json' with { type: 'json' }
import {
  HOUR, MIN, NO_PROJECT, assignColors, splitDuration, buildSegments, fitPxPerHour, layout,
  buildBreaks, buildTicks, buildNights, buildArrows, buildDays, selectRows, rowNote, groupRows, needsAttention, blockingDep,
  buildChains, chainIndex, chainLabel,
} from './timeline.js'
import { initials, themeCss, toneClass } from './theme.js'
import { agentPictures, avatarModes } from './avatars.js'

const h = React.createElement
const t = createTranslator({ en, fr })
const ROUTE = '/gantt'
const ROW = 52
const BAR_H = 16
/** Height of the ruler: the day row on top, the hours below. */
const RULER = 50
const DAY_ROW = 22
/** Smallest drawn width, in px, of a chain bar and of one of its steps, so a few minutes still read as a bar. */
const CHAIN_MIN = 12
const STEP_MIN = 3
/** Room, in px, each step needs for its own segment; a narrower chain is drawn as one block. */
const STEP_ROOM = 9
const POLL_MS = 30_000
/** Timon's agent list (it carries each agent's picture): the web interface's address, then the daemon's. */
const AGENTS_UI = '/api/ui/agents'
const AGENTS_API = '/api/agents'
/** sessionStorage key of the collapsed project groups (kept for the browser session only). */
const COLLAPSED_KEY = 'timon-gantt.collapsed'
/** Room, in px, a row label needs beside a bar before it is drawn over the bar instead. */
const NOTE_ROOM = 200
/** Width of the label column: narrow screens, normal screens, wide screens (from 1280 px). */
const LABEL_W = { narrow: 220, normal: 460, wide: 540 }
/** Width of the agent column inside the label column (the chain's avatars and the name of its first agent). */
const WHO_W = { narrow: 28, normal: 190, wide: 210 }
/** Most avatars drawn side by side in a row; the others are counted in a "+n". */
const STACK_MAX = 4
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

/** The name of a step of a chain: "Review 2", "Merge"… A chain root is named by its task type when it is not code. */
function stepName(kind, iteration, type) {
  if (kind === 'work' && (type === 'research' || type === 'chore')) return t(`step.${type}`)
  return t(`step.${kind}`, { n: iteration })
}

/** The tooltip of a chain row: title, project, then one line per step, then when it started and ended. */
function describe(chain, now) {
  const when = (ms) => formatter('when').format(ms)
  const lines = [chain.title, [t(`status.${chain.status}`), chain.project].filter(Boolean).join(' · ')]
  const steps = chain.steps || []
  if (steps.length > 1) {
    lines.push(t('bar.steps'))
    for (const s of steps) {
      lines.push(`  ${t('bar.step', {
        step: stepName(s.kind, s.iteration, chain.type), agent: s.agent || '—', status: t(`status.${s.status}`),
        duration: duration((s.open ? now : s.end) - (s.startedAt ?? s.start)),
      })}`)
    }
  } else if (chain.agent) {
    lines.push(chain.agent)
  }
  lines.push(t('bar.created', { when: when(chain.start) }))
  if (chain.startedAt !== null && chain.startedAt !== undefined) {
    lines.push(t('bar.started', { when: when(chain.startedAt) }))
    lines.push(t('bar.queued', { duration: duration(chain.startedAt - chain.start) }))
  }
  lines.push(chain.open
    ? t('bar.openSince', { duration: duration(now - chain.start) })
    : t('bar.closed', { when: when(chain.end), duration: duration(chain.end - chain.start) }))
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

/** What a chain row says after its bar (see `chainLabel`): "Done in 1 h 12 · 2 reviews", "Review 2 in progress"… */
function chainText(label, type) {
  const step = stepName(label.kind, label.iteration, type)
  if (label.status === 'DONE') {
    const done = t('chain.done', { duration: duration(label.duration) })
    return label.reviews > 1 ? `${done} · ${t('chain.reviews', { count: label.reviews })}` : done
  }
  if (label.status === 'IN_PROGRESS') return t('chain.running', { step })
  if (label.status === 'BLOCKED') return t('chain.blocked', { step })
  return t('chain.pending', { step })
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
.gt-wrap{display:grid;gap:20px;padding:24px 28px;max-width:100%;color:hsl(var(--foreground));font-family:Inter,"Inter Variable",ui-sans-serif,system-ui,"Segoe UI Variable Text","Segoe UI",sans-serif;font-feature-settings:"cv11","ss01";-webkit-font-smoothing:antialiased;letter-spacing:-.003em}
.gt-wrap button,.gt-wrap select,.gt-wrap input{font-family:inherit}
.gt-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.gt-wrap h1{margin:0 auto 0 0;font-size:22px;font-weight:600;letter-spacing:-.02em}
.gt-ctl{box-sizing:border-box;height:34px;font:inherit;font-size:13px;color:hsl(var(--foreground));background:hsl(var(--muted) / .7);border:1px solid transparent;border-radius:8px;padding:0 10px;cursor:pointer}
.gt-ctl:hover{background:hsl(var(--muted))}
.gt-ctl:focus-visible,.gt-pill:focus-within,.gt-chip:focus-visible,.gt-check:focus-within{outline:2px solid hsl(var(--foreground) / .7);outline-offset:1px}
.gt-btn{font-weight:500;padding:0 14px}
.gt-filters{position:relative}
.gt-filters > summary{list-style:none;display:inline-flex;align-items:center;gap:7px;font-weight:500;padding:0 12px;line-height:34px}
.gt-filters > summary::-webkit-details-marker{display:none}
.gt-filters > summary svg{width:15px;height:15px}
.gt-badge{min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:hsl(var(--foreground));color:${SURFACE};font-size:11px;font-weight:600;line-height:18px;text-align:center}
.gt-pop{position:absolute;right:0;top:40px;z-index:20;width:min(560px,calc(100vw - 48px));box-sizing:border-box;display:grid;gap:14px;padding:16px;border:1px solid hsl(var(--border) / .8);border-radius:12px;background:${SURFACE};box-shadow:0 12px 32px -12px hsl(var(--foreground) / .25)}
.gt-pop h3{margin:0 0 6px;font-size:11.5px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:hsl(var(--muted-foreground))}
.gt-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.gt-row .gt-ctl{flex:1 1 200px}
.gt-check{display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;user-select:none;border-radius:6px}
.gt-check input,.gt-pill input{margin:0;accent-color:hsl(var(--primary))}
.gt-pill,.gt-chip{box-sizing:border-box;height:28px;display:inline-flex;align-items:center;gap:7px;padding:0 10px;border-radius:999px;border:1px solid hsl(var(--border) / .8);background:none;font:inherit;font-size:12.5px;color:hsl(var(--foreground));cursor:pointer;user-select:none}
.gt-pill.off{color:hsl(var(--muted-foreground))}
.gt-pill.off input,.gt-pill.off .gt-sw{opacity:.4}
.gt-chip{padding:0 10px 0 3px}
.gt-chip[aria-pressed=true]{background:hsl(var(--muted));border-color:hsl(var(--muted-foreground) / .6);font-weight:600}
.gt-sw{display:inline-block;box-sizing:border-box;width:20px;height:9px;border-radius:3px}
.gt-sw.st-DONE{background:var(--gt-solid)}
.gt-av{flex:none;box-sizing:border-box;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:hsl(var(--muted));color:hsl(var(--muted-foreground));font-size:9.5px;font-weight:600;letter-spacing:.02em;line-height:1}
.gt-av.sm{width:20px;height:20px;font-size:8.5px}
.gt-av.pic{overflow:hidden;box-shadow:0 0 0 1px hsl(var(--border) / .8)}
.gt-av img{width:100%;height:100%;object-fit:cover;display:block}
.gt-box{overflow:auto;border:1px solid hsl(var(--border) / .8);border-radius:12px;max-height:calc(100vh - 210px);background:${SURFACE}}
.gt-inner{display:flex}
.gt-labels{position:sticky;left:0;z-index:5;flex:none;width:var(--gt-label);border-right:1px solid hsl(var(--border) / .7);background:${SURFACE}}
.gt-head{box-sizing:border-box;height:${RULER}px;position:sticky;top:0;z-index:6;display:flex;align-items:flex-end;gap:12px;padding:0 16px 10px;border-bottom:1px solid hsl(var(--border) / .7);font-size:12px;font-weight:500;color:hsl(var(--muted-foreground));background:${SURFACE}}
.gt-head span:first-child{flex:1}
.gt-head span:last-child{width:var(--gt-who);flex:none}
.gt-label{box-sizing:border-box;height:${ROW}px;display:flex;align-items:center;gap:12px;padding:0 16px;overflow:hidden;border-bottom:1px solid hsl(var(--border) / .3)}
.gt-ltitle{flex:1;min-width:0;font-size:13px;font-weight:450;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gt-who{flex:none;width:var(--gt-who);display:flex;align-items:center;gap:8px;min-width:0;font-size:12.5px;color:hsl(var(--foreground) / .85);white-space:nowrap}
.gt-name{min-width:0;overflow:hidden;text-overflow:ellipsis}
.gt-stack{flex:none;display:flex;align-items:center}
.gt-stack .gt-av{position:relative;box-shadow:0 0 0 2px ${SURFACE}}
.gt-stack .gt-av + .gt-av{margin-left:-7px}
.gt-stack .gt-av.now{box-shadow:0 0 0 2px ${SURFACE},0 0 0 3.5px var(--gt-now)}
.gt-more{margin-left:4px;font-size:11px;font-weight:500;color:hsl(var(--muted-foreground));font-variant-numeric:tabular-nums}
@media (max-width:760px){.gt-name,.gt-more,.gt-head span:last-child{display:none}.gt-stack .gt-av + .gt-av{display:none}.gt-label{padding:0 10px}}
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
.gt-ruler{box-sizing:border-box;height:${RULER}px;position:sticky;top:0;z-index:4;background:${SURFACE};border-bottom:1px solid hsl(var(--border) / .7)}
.gt-day{position:absolute;top:0;height:${DAY_ROW}px;display:flex;align-items:flex-end;padding-left:6px;font-size:11px;font-weight:600;letter-spacing:.03em;text-transform:uppercase;color:hsl(var(--foreground));white-space:nowrap}
.gt-day::before{content:"";position:absolute;left:0;top:6px;height:${RULER - 6}px;border-left:1px solid hsl(var(--border))}
.gt-day.first::before{display:none}
.gt-tick{position:absolute;top:${DAY_ROW}px;bottom:0;display:flex;align-items:center;padding-left:6px;font-size:11.5px;color:hsl(var(--muted-foreground));white-space:nowrap;font-variant-numeric:tabular-nums}
.gt-nowtag{position:absolute;top:${DAY_ROW + (RULER - DAY_ROW) / 2}px;z-index:2;transform:translate(-50%,-50%);padding:2px 6px;border-radius:5px;background:var(--gt-now);color:${SURFACE};font-size:11px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.gt-grid{position:absolute;top:${RULER}px;bottom:0;border-left:1px solid hsl(var(--border) / .14)}
.gt-grid.day{border-left-color:hsl(var(--border) / .55)}
.gt-night{position:absolute;top:${RULER}px;bottom:0;background:hsl(var(--muted) / .55)}
.gt-break{position:absolute;top:${RULER}px;bottom:0;z-index:1;background:hsl(var(--muted) / .8)}
.gt-break span{position:absolute;top:6px;left:50%;transform:translateX(-50%);font-size:10.5px;color:hsl(var(--muted-foreground));white-space:nowrap;font-variant-numeric:tabular-nums}
.gt-rows{position:relative}
.gt-rowbg{position:absolute;left:0;right:0;box-sizing:border-box;height:${ROW}px;border-bottom:1px solid hsl(var(--border) / .3)}
.gt-grouprow{border-bottom-color:hsl(var(--border) / .7)}
.gt-env{position:absolute;z-index:2;box-sizing:border-box;height:${BAR_H}px;border-radius:4px;background:var(--gt-tint);overflow:hidden}
.gt-env.st-PENDING{background:${SURFACE};box-shadow:inset 0 0 0 1px var(--gt-solid)}
.gt-env.st-IN_PROGRESS{box-shadow:inset 0 0 0 1px var(--gt-solid)}
.gt-env.st-BLOCKED{box-shadow:inset 0 0 0 1.5px var(--gt-blocked)}
.gt-env:focus-visible{outline:2px solid hsl(var(--foreground) / .8);outline-offset:3px}
.gt-step{position:absolute;top:0;bottom:0;background:var(--gt-solid)}
.gt-step.k-review,.gt-step.k-merge,.gt-step.k-doc{opacity:.62}
.gt-step.st-IN_PROGRESS{opacity:.5}
.gt-step.st-PENDING{display:none}
.gt-step.st-BLOCKED{background:var(--gt-blocked);opacity:.75}
.gt-queue{position:absolute;z-index:2;height:2px;border-radius:1px;background:var(--gt-solid);opacity:.35}
.gt-off{position:absolute;z-index:2;height:${ROW}px;display:flex;align-items:center;font-size:12px;color:hsl(var(--muted-foreground));white-space:nowrap;overflow:hidden;max-width:min(420px,90%);font-variant-numeric:tabular-nums}
.gt-off.tone-warn{color:var(--gt-blocked);font-weight:500}
.gt-off.tone-danger{color:var(--gt-failed);font-weight:500}
.gt-off.tone-run{color:hsl(var(--foreground) / .8)}
.gt-off span{overflow:hidden;text-overflow:ellipsis}
.gt-off:focus-visible{outline:2px solid hsl(var(--foreground) / .7);outline-offset:-2px}
.gt-now{position:absolute;top:${RULER}px;bottom:0;z-index:3;border-left:1.5px solid var(--gt-now)}
.gt-arrows{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.gt-arrows path{stroke:var(--gt-arrow)}
.gt-arrows marker path{fill:var(--gt-arrow);stroke:none}
.gt-empty{padding:36px;text-align:center;color:hsl(var(--muted-foreground))}
.gt-banner{padding:10px 14px;border:1px solid hsl(var(--border));border-radius:10px;font-size:13px;color:var(--gt-blocked)}
.gt-foot{display:grid;gap:8px}
.gt-legend{display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;font-size:12px;color:hsl(var(--muted-foreground))}
.gt-legend span{display:inline-flex;align-items:center;gap:7px}
.gt-legend .gt-count{margin-left:auto;font-variant-numeric:tabular-nums}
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
function Avatar({ name, src, small = false, extra = '' }) {
  const [failed, setFailed] = React.useState('')
  const picture = src && failed !== src ? src : ''
  return h('span', { className: `gt-av${small ? ' sm' : ''}${picture ? ' pic' : ''}${extra ? ` ${extra}` : ''}`, 'aria-hidden': true },
    picture
      ? h('img', { src: picture, alt: '', loading: 'lazy', decoding: 'async', draggable: false, referrerPolicy: 'no-referrer', onError: () => setFailed(picture) })
      : initials(name))
}
const avatar = (name, src, small = false, extra = '') => h(Avatar, { name, src, small, extra })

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

/** Three sliders: the "Filters" button. */
const FilterIcon = () => h('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', 'aria-hidden': true },
  h('path', { d: 'M2.5 4.5h11M2.5 8h11M2.5 11.5h11' }), h('circle', { cx: 5.5, cy: 4.5, r: 1.5, fill: 'currentColor' }),
  h('circle', { cx: 10.5, cy: 8, r: 1.5, fill: 'currentColor' }), h('circle', { cx: 7, cy: 11.5, r: 1.5, fill: 'currentColor' }))

const GanttIcon = ({ className }) => h('svg', { className, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
  h('path', { d: 'M4 5v14' }), h('rect', { x: 7, y: 5, width: 8, height: 3.5, rx: 1 }), h('rect', { x: 10, y: 10.5, width: 9, height: 3.5, rx: 1 }), h('rect', { x: 7, y: 16, width: 6, height: 3, rx: 1 }))

/** A legend swatch: the same shape as a bar of that status, in the neutral tone. */
const swatch = (status) => h('i', { className: `gt-sw gt-env st-${status} ${toneClass(NO_PROJECT)}`, style: { position: 'static' }, 'aria-hidden': true })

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
  const [showArrows, setShowArrows] = React.useState(false)
  const [zoom, setZoom] = React.useState(0)
  const [box, setBox] = React.useState(null)
  const [size, setSize] = React.useState({ vw: 1000, labelW: LABEL_W.normal, whoW: WHO_W.normal })
  const scrolledFor = React.useRef('')
  const requestId = React.useRef(0)
  const [focusId, setFocusId] = React.useState('')
  const [collapsed, setCollapsed] = React.useState(readCollapsed)
  const [filtersOpen, setFiltersOpen] = React.useState(false)
  const filtersRef = React.useRef(null)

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

  // The filters menu closes on a click outside it and on Escape.
  React.useEffect(() => {
    if (!filtersOpen) return undefined
    const outside = (e) => { if (filtersRef.current && !filtersRef.current.contains(e.target)) setFiltersOpen(false) }
    const escape = (e) => { if (e.key === 'Escape') { setFiltersOpen(false); filtersRef.current?.querySelector('summary')?.focus() } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [filtersOpen])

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
  // One row per chain: a task with its reviews, fixes, merge and doc (see `buildChains`).
  const chains = React.useMemo(() => buildChains(all), [all])
  const chainOf = React.useMemo(() => chainIndex(chains), [chains])
  // One tone per project: the bars of a project share it, as do its group's progress bar.
  const colors = React.useMemo(() => assignColors(unique(all, 'project')), [all])
  const toneOf = (projectName) => colors.get(projectName) || NO_PROJECT
  // Agents offered in the filter: only those with tasks in the selected project.
  const agents = React.useMemo(() => unique(project ? all.filter((task) => task.project === project) : all, 'agent'), [all, project])
  // A selected agent that is no longer offered (refresh, project change) stops filtering.
  const agent = agents.includes(pickedAgent) ? pickedAgent : ''
  const now = data?.now || Date.now()
  const spanHours = SPANS.find((s) => s.id === span)?.hours || 0
  const from = spanHours ? now - spanHours * HOUR : null

  // Rows: the chains of the period, plus the older chains they depend on. A row whose chain lies outside the period
  // (`off`) has no bar, only a plain-text label; `drawn` are the rows with a bar, which shape the time axis.
  const byId = React.useMemo(() => new Map(all.map((task) => [task.id, task])), [all])
  const chainById = React.useMemo(() => new Map(chains.map((c) => [c.id, c])), [chains])
  const view = React.useMemo(() => {
    const keep = (c) => statuses.has(c.status) && (!project || c.project === project) && (!agent || (c.agents || []).includes(agent))
    return selectRows(chains, { from, now, keep })
  }, [chains, from, project, agent, statuses, now])
  const drawn = React.useMemo(() => view.filter((c) => !c.off), [view])
  // The lines of the chart: a header per project, followed by its chains unless the group is collapsed.
  const lines = React.useMemo(() => groupRows(view, collapsed), [view, collapsed])
  const shown = React.useMemo(() => lines.filter((line) => !line.group), [lines])
  // "Needs attention" looks at each task (its thresholds are per task), then names the chain it belongs to;
  // a chain is listed once, under its most urgent problem.
  const attention = React.useMemo(() => {
    const inView = new Set(view.map((c) => c.id))
    const tasks = all.filter((task) => inView.has(chainOf.get(task.id)))
    const seen = new Set()
    return needsAttention(tasks, byId, { now })
      .map((item) => ({ ...item, chain: chainById.get(chainOf.get(item.task.id)) }))
      .filter((item) => item.chain && !seen.has(item.chain.id) && seen.add(item.chain.id))
  }, [view, all, chainOf, chainById, byId, now])
  // A click in the panel opens the chain's group if needed, then scrolls its bar (or label) into view once drawn.
  const [jumpTo, setJumpTo] = React.useState(null)
  const jump = (chain) => {
    const key = chain.project || ''
    if (collapsed.has(key)) toggleGroup(key)
    setFocusId(chain.id)
    setJumpTo({ id: chain.id })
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
  const t0 = spanHours ? from : Math.min(now - HOUR, ...drawn.map((c) => c.start))
  const pad = spanHours ? Math.min(10 * MIN, spanHours * HOUR * 0.03) : 10 * MIN
  const end = now + pad * 1.5
  const rawSegments = React.useMemo(
    () => buildSegments(drawn, { now, t0, end, pad, compress }),
    [drawn, now, t0, end, pad, compress])
  const pxPerHour = zoom || fitPxPerHour(rawSegments, size.vw - size.labelW)
  const { segments, width, x } = layout(rawSegments, pxPerHour)
  const breaks = buildBreaks(segments, x, drawn)
  // Hour ticks, minus those the "now" tag would cover.
  const ticks = buildTicks(segments, pxPerHour).filter((k) => !k.isDay && Math.abs(x(k.t) - x(now)) > 36)
  const dayLines = buildTicks(segments, pxPerHour).filter((k) => k.isDay)
  // A day label needs about 110 px: closer than that to the axis start, the midnight one replaces the first.
  const days = buildDays(segments, { minGap: (110 / pxPerHour) * HOUR })
  const nights = buildNights(segments)
  const arrows = showArrows ? buildArrows(lines, x, { row: ROW, barHalf: BAR_H / 2 }) : []

  // Show the present (the right end) when the data arrives or the axis changes, not at every poll.
  const axisKey = `${span}|${zoom}|${compress}|${hideMirror}`
  React.useEffect(() => {
    if (!box) { scrolledFor.current = ''; return } // the chart was removed (empty view): scroll again when it is back
    if (!data || scrolledFor.current === axisKey) return
    box.scrollLeft = box.scrollWidth
    scrolledFor.current = axisKey
  }, [box, data, axisKey])

  const toggleStatus = (s) => setStatuses((prev) => { const next = new Set(prev); next.has(s) ? next.delete(s) : next.add(s); return next })
  // Filters that hide something: shown as a count on the Filters button.
  const activeFilters = (project ? 1 : 0) + (agent ? 1 : 0) + (statuses.size < STATUSES.length ? 1 : 0) + (hideMirror ? 0 : 1)
  const bodyH = Math.max(lines.length, 1) * ROW
  // One tab stop for the whole chart: the arrow keys move between the bars of the open groups.
  const rovingId = shown.some((c) => c.id === focusId) ? focusId : shown[0]?.id
  const moveFocus = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity }[e.key]
    if (step === undefined) return
    e.preventDefault()
    const at = shown.findIndex((c) => c.id === e.currentTarget.dataset.task)
    const next = shown[Math.min(shown.length - 1, Math.max(0, step === Infinity ? shown.length - 1 : step === -Infinity ? 0 : at + step))]
    if (!next) return
    box?.querySelector(`[data-task="${CSS.escape(next.id)}"]`)?.focus()
  }
  const staleError = error && data
  const truncated = (data?.truncated || []).map((s) => t(`status.${s}`)).join(', ')

  // A row's label: the title, then the agent who did the work (avatar and name). The group names the project.
  // The agents of a chain, side by side (the one who started it first); while the chain is open, the agent of its
  // current step is ringed in the "now" blue.
  const rowLabel = (c) => {
    const team = (c.agents && c.agents.length ? c.agents : [c.agent]).filter(Boolean)
    const steps = c.steps || []
    const current = c.open && steps.length ? steps[steps.length - 1].agent : null
    const drawn = team.slice(0, STACK_MAX)
    return h('div', { key: c.id, className: 'gt-label', title: [c.title, team.join(', '), c.project].filter(Boolean).join(' · ') },
      h('span', { className: 'gt-ltitle' }, c.title),
      h('span', { className: 'gt-who' },
        drawn.length ? h('span', { className: 'gt-stack' },
          drawn.map((a) => h(React.Fragment, { key: a }, avatar(a, pictures.get(a), false, a === current ? 'now' : ''))),
          team.length > STACK_MAX ? h('span', { className: 'gt-more' }, `+${team.length - STACK_MAX}`) : null) : null,
        h('span', { className: 'gt-name' }, c.agent || '')))
  }

  // One chain: a light envelope from its start to its end, a solid segment per step, a label after it.
  const chainBar = (c, i) => {
    const dep = noteText(rowNote(c, chainById), c.status)
    const label = chainLabel(c, chainById)
    const said = dep || chainText(label, c.type)
    const text = `${said}\n${describe(c, now)}`
    const focus = {
      role: 'img', tabIndex: c.id === rovingId ? 0 : -1, 'data-task': c.id, onFocus: () => setFocusId(c.id), onKeyDown: moveFocus,
      'aria-label': text.replace(/\n/g, '. '), title: text,
    }
    const toneOfText = label.tone !== 'muted' ? label.tone : c.status === 'IN_PROGRESS' ? 'run' : 'muted'
    if (c.off) {
      // No bar in the period: a muted label at the edge the chain lies beyond.
      const side = c.off === 'before' ? { left: x(segments[0].a) + 6 } : { right: 8, justifyContent: 'flex-end' }
      const off = c.off === 'before' ? `‹ ${dep}` : `${dep} ›`
      return h('div', { key: c.id, className: `gt-off tone-${label.tone}`, ...focus, style: { top: i * ROW, ...side } }, h('span', null, off))
    }
    const tone = toneClass(toneOf(c.project))
    const left = x(Math.max(c.startedAt ?? c.start, t0))
    const top = i * ROW + (ROW - BAR_H) / 2
    const queueLeft = x(Math.max(c.start, t0))
    const right = Math.max(left + CHAIN_MIN, x(c.end))
    // The label is written after the bar, else before it, else over its start.
    const place = right + NOTE_ROOM <= width ? { left: right + 10 }
      : queueLeft >= NOTE_ROOM ? { right: width - queueLeft + 10, justifyContent: 'flex-end' }
      : { left: queueLeft + 4, zIndex: 3, height: 'auto', top: top + BAR_H + 2, padding: '0 4px', borderRadius: 4, background: 'hsl(var(--background) / .85)' }
    return h(React.Fragment, { key: c.id },
      c.startedAt !== null && c.startedAt !== undefined && left - queueLeft > 1
        ? h('div', { className: `gt-queue ${tone}`, style: { left: queueLeft, width: left - queueLeft, top: top + BAR_H / 2 - 1 }, 'aria-hidden': true })
        : null,
      h('div', { className: `gt-env st-${c.status} ${tone}`, ...focus, style: { left, width: right - left, top } },
        // Too narrow for its steps: one block, so a short chain does not look like a bar code.
        (right - left < (c.steps || []).length * STEP_ROOM
          ? [{ id: `${c.id}:all`, kind: 'work', status: c.status, start: c.startedAt ?? c.start, end: c.end }]
          : c.steps || []).map((s) => {
          const a = Math.max(0, x(Math.max(s.startedAt ?? s.start, t0)) - left)
          const b = Math.min(right - left, Math.max(a + STEP_MIN, x(Math.max(s.end, t0)) - left))
          // A 1 px gap separates two steps that touch, so each one reads on its own.
          return h('i', { key: s.id, className: `gt-step k-${s.kind} st-${s.status}`, style: { left: a, width: Math.max(1, b - a - 1) } })
        })),
      h('div', { className: `gt-off tone-${toneOfText}`, 'aria-hidden': true, title: text, style: { top: i * ROW, ...place } }, h('span', null, said)))
  }

  const filters = h('details', {
    className: 'gt-filters', ref: filtersRef, open: filtersOpen,
    onToggle: (e) => setFiltersOpen(e.currentTarget.open),
  },
  h('summary', { className: 'gt-ctl' }, FilterIcon(), t('filters.filters'), activeFilters ? h('span', { className: 'gt-badge' }, activeFilters) : null),
  h('div', { className: 'gt-pop' },
    h('div', null,
      h('h3', null, t('filters.filters')),
      h('div', { className: 'gt-row' },
        h('select', { className: 'gt-ctl', value: project, onChange: (e) => { setProject(e.target.value); setAgent('') }, 'aria-label': t('filters.project') },
          h('option', { value: '' }, t('filters.allProjects')), unique(all, 'project').map((p) => h('option', { key: p, value: p }, p))),
        h('select', { className: 'gt-ctl', value: agent, onChange: (e) => setAgent(e.target.value), 'aria-label': t('filters.agent') },
          h('option', { value: '' }, t('filters.allAgents')), agents.map((a) => h('option', { key: a, value: a }, a))))),
    h('div', { role: 'group', 'aria-label': t('filters.statuses') },
      h('h3', null, t('filters.statuses')),
      h('div', { className: 'gt-row' }, STATUSES.map((s) =>
        h('label', { key: s, className: `gt-pill${statuses.has(s) ? '' : ' off'}` },
          h('input', { type: 'checkbox', checked: statuses.has(s), onChange: () => toggleStatus(s) }), swatch(s), t(`status.${s}`))))),
    agents.length ? h('div', { role: 'group', 'aria-label': t('filters.agents') },
      h('h3', null, t('filters.agents')),
      h('div', { className: 'gt-row' }, agents.map((a) =>
        h('button', {
          key: a, type: 'button', className: 'gt-chip', 'aria-pressed': agent === a, onClick: () => setAgent(agent === a ? '' : a),
          title: agent === a ? t('legend.showAll') : t('legend.filterOn', { agent: a }),
        }, avatar(a, pictures.get(a), true), a)))) : null,
    h('div', null,
      h('h3', null, t('filters.options')),
      h('div', { className: 'gt-row', style: { gap: '10px 20px' } },
        h('label', { className: 'gt-check' }, h('input', { type: 'checkbox', checked: compress, onChange: (e) => setCompress(e.target.checked) }), t('filters.compress')),
        h('label', { className: 'gt-check' }, h('input', { type: 'checkbox', checked: showArrows, onChange: (e) => setShowArrows(e.target.checked) }), t('filters.arrows')),
        h('label', { className: 'gt-check' }, h('input', { type: 'checkbox', checked: hideMirror, onChange: (e) => setHideMirror(e.target.checked) }), t('filters.hideMirrors'))))))

  return h('div', { className: 'gt-wrap' },
    h('style', null, css),
    h('div', { className: 'gt-top' },
      h('h1', null, t('title')),
      h('select', { className: 'gt-ctl', value: span, onChange: (e) => setSpan(e.target.value), 'aria-label': t('filters.period') },
        SPANS.map((s) => h('option', { key: s.id, value: s.id }, t(`span.${s.id}`)))),
      h('select', { className: 'gt-ctl', value: zoom, onChange: (e) => setZoom(Number(e.target.value)), 'aria-label': t('filters.scale') },
        SCALES.map((s) => h('option', { key: s.id, value: s.v }, t('filters.scaleOption', { name: t(`scale.${s.id}`) })))),
      filters,
      h('button', { type: 'button', className: 'gt-ctl gt-btn', onClick: load }, t('filters.refresh'))),
    data?.truncated?.length ? h('div', { className: 'gt-banner', role: 'status' }, t('table.truncated', { limit: 1000, statuses: truncated })) : null,
    staleError ? h('div', { className: 'gt-banner', role: 'status' }, t('table.staleError', { message: error })) : null,
    data && view.length && attention.length ? h('section', { className: 'gt-attn', 'aria-labelledby': 'gt-attn-title' },
      h('h2', { id: 'gt-attn-title' }, t('attention.title', { count: attention.length })),
      h('ul', null, attention.map((item) => h('li', { key: item.chain.id },
        h('button', { type: 'button', onClick: () => jump(item.chain), title: t('attention.show', { title: item.chain.title }) },
          avatar(item.task.agent || '', pictures.get(item.task.agent)),
          h('span', { className: 'gt-atext' },
            h('b', null, item.chain.title),
            h('small', null, [item.task.agent, item.chain.project].filter(Boolean).join(' · '))),
          h('span', { className: `gt-kind ${item.kind}` }, AlertIcon(),
            h('span', null, `${t(`attention.kind.${item.kind}`)} · ${attentionText(item, byId, now)}`))))))) : null,
    !data && error ? h('div', { className: 'gt-empty', role: 'alert' }, t('table.error', { message: error }))
      : !data ? h('div', { className: 'gt-empty' }, t('table.loading'))
      : !view.length ? h('div', { className: 'gt-empty' }, t('table.empty'))
      : h('div', { className: 'gt-box', ref: setBox, style: { '--gt-label': `${size.labelW}px`, '--gt-who': `${size.whoW}px` } },
        h('div', { className: 'gt-inner' },
          h('div', { className: 'gt-labels' },
            h('div', { className: 'gt-head' }, h('span', null, t('table.task')), h('span', null, t('table.agent'))),
            lines.map((line) => line.group ? groupLabel(line, toggleGroup, toneOf(line.project)) : rowLabel(line))),
          h('div', { className: 'gt-canvas', style: { width } },
            h('div', { className: 'gt-ruler' },
              days.map((d, n) => h('div', { key: `d${d.t}`, className: `gt-day${n === 0 && d.t === segments[0].a ? ' first' : ''}`, style: { left: x(d.t) } }, formatter('day').format(d.day))),
              ticks.map((k) => h('div', { key: k.t, className: 'gt-tick', style: { left: x(k.t) } }, formatter('time').format(k.t))),
              h('div', { className: 'gt-nowtag', style: { left: x(now) }, title: t('table.now') }, formatter('time').format(now))),
            nights.map((n) => h('div', { key: `n${n.from}`, className: 'gt-night', style: { left: x(n.from), width: x(n.to) - x(n.from) } })),
            ticks.map((k) => h('div', { key: `g${k.t}`, className: 'gt-grid', style: { left: x(k.t) } })),
            dayLines.map((k) => h('div', { key: `gd${k.t}`, className: 'gt-grid day', style: { left: x(k.t) } })),
            breaks.map((b) => h('div', { key: `b${b.left}`, className: 'gt-break', style: { left: b.left, width: b.width }, title: t(b.busy ? 'break.titleBusy' : 'break.title', { idle: duration(b.idle) }) },
              h('span', null, t('break.label', { idle: duration(b.idle) })))),
            h('div', { className: 'gt-rows', style: { height: bodyH } },
              lines.map((line, i) => h('div', { key: `r${line.id}`, className: `gt-rowbg${line.group ? ' gt-grouprow' : ''}`, style: { top: i * ROW } })),
              arrows.length ? h('svg', { className: 'gt-arrows', width, height: bodyH, 'aria-hidden': true },
                h('defs', null, h('marker', { id: 'gt-head', viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 6, markerHeight: 6, orient: 'auto' }, h('path', { d: 'M0 0 8 4 0 8Z' }))),
                arrows.map((a) => h('path', { key: a.key, d: a.d, fill: 'none', strokeWidth: 1, opacity: 0.6, markerEnd: 'url(#gt-head)' }))) : null,
              lines.map((line, i) => (line.group ? null : chainBar(line, i))),
              h('div', { className: 'gt-now', style: { left: x(now) }, title: t('table.now') }))))),
    h('div', { className: 'gt-foot' },
      h('div', { className: 'gt-legend', role: 'group', 'aria-label': t('legend.bars') },
        STATUSES.slice().reverse().map((s) => h('span', { key: s }, swatch(s), t(`status.${s}`))),
        h('span', { className: 'gt-count' }, t('legend.count', { count: view.length }))),
      h('p', { className: 'gt-note' }, t('note'))))
}

export function apply(ctx) {
  const off = [
    ctx.slots.register({ slot: 'nav.item', key: ROUTE }, () => h(NavLink, { href: ROUTE, label: t('nav'), icon: GanttIcon })),
    ctx.slots.register({ slot: 'page', key: ROUTE }, () => h(Page, { ctx })),
  ]
  return () => off.forEach((dispose) => { try { typeof dispose === 'function' ? dispose() : dispose?.dispose?.() } catch { /* already gone */ } })
}
