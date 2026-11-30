// Colour tokens of the Gantt page, in one place, for Timon's two themes. Pure: no DOM, tested with `node --test`.
// Timon marks its theme with a class on <html>: `dark` (the default) or `light`. The page reads the dark values
// unless `.light` is set; `themeCss()` writes both as CSS custom properties.
//
// The page is almost colourless: surfaces, text and lines come from Timon's own tokens. Colour is kept for two
// things only: the bars (one deep, slightly muted tone per project) and what needs attention (coloured text).

/**
 * One tone per project. `solid` draws a finished bar, the outline of an open one and the group's progress; `tint`
 * is the light wash of the same hue that fills an open bar. `solid` stands out from the page (3:1, WCAG for
 * graphics) in both themes (checked by the tests). Amber and red are left out on purpose: they mean "attention".
 */
export const PROJECT_PALETTE = [
  { name: 'indigo', light: { solid: '#4c63b6', tint: '#e4e8f6' }, dark: { solid: '#8c9ee0', tint: '#262d47' } },
  { name: 'green', light: { solid: '#2f8466', tint: '#dff0e9' }, dark: { solid: '#6cc3a0', tint: '#1f3a31' } },
  { name: 'violet', light: { solid: '#7c55c7', tint: '#ece6f8' }, dark: { solid: '#b39ae8', tint: '#342a4f' } },
  { name: 'teal', light: { solid: '#2a7e96', tint: '#ddeef3' }, dark: { solid: '#6dbdd4', tint: '#1d3a44' } },
  { name: 'rose', light: { solid: '#b04a70', tint: '#f6e4eb' }, dark: { solid: '#e596b3', tint: '#452633' } },
  { name: 'olive', light: { solid: '#667a2c', tint: '#ecf0dc' }, dark: { solid: '#b3c46e', tint: '#333a1d' } },
]

/** The tone of a task with no project, and of the status swatches of the legend. */
export const NO_PROJECT = { name: 'none', light: { solid: '#6f7a8b', tint: '#eceef2' }, dark: { solid: '#9aa3b1', tint: '#2f333a' } }

/**
 * The other colours of the page, by role. Text colours (`failed`, `blocked`, `stale`, `queued`) are read on the
 * page surface (WCAG AA, 4.5:1); `now` and `arrow` are lines (3:1).
 */
export const TOKENS = {
  light: {
    now: '#3f6bd8', // the "now" line and its time tag: a calm blue, as in a calendar
    arrow: '#8a94a6', // dependency arrows
    failed: '#c0343f', // late, failed: red text
    blocked: '#9a5b00', // blocked, waiting on something: amber text and the outline of a blocked bar
    stale: '#6b46b5', // running with no news for too long
    queued: '#5b6472', // waiting in the queue
  },
  dark: {
    now: '#7fa2f0',
    arrow: '#7d8697',
    failed: '#f08a92',
    blocked: '#e8ac5c',
    stale: '#bba3ee',
    queued: '#aeb5c0',
  },
}

/** Text tokens of TOKENS, for the contrast check. */
export const TEXT_KINDS = ['failed', 'blocked', 'stale', 'queued']

/** WCAG relative luminance of a `#rrggbb` colour. */
export function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio between two `#rrggbb` colours (1 to 21). */
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (hi + 0.05) / (lo + 0.05)
}

/** Up to two letters for an avatar: the first letter of the first two words of a name, else its first two letters. */
export function initials(name) {
  const words = String(name || '').split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  if (!words.length) return '?'
  const letters = words.length > 1 ? [...words[0]][0] + [...words[1]][0] : [...words[0]].slice(0, 2).join('')
  return letters.toUpperCase()
}

/** The CSS class that carries a project tone (`--gt-solid`, `--gt-tint`). */
export const toneClass = (tone) => `gt-t-${tone.name}`

const vars = (theme) => {
  const tk = TOKENS[theme]
  return [`--gt-now:${tk.now}`, `--gt-arrow:${tk.arrow}`, ...TEXT_KINDS.map((kind) => `--gt-${kind}:${tk[kind]}`)].join(';')
}

/** The tokens as CSS: page-wide variables and one class per project tone, dark by default, light under `.light`. */
export function themeCss(scope = '.gt-wrap') {
  const out = [`${scope}{${vars('dark')}}`, `.light ${scope}{${vars('light')}}`]
  for (const tone of [...PROJECT_PALETTE, NO_PROJECT]) {
    out.push(`${scope} .${toneClass(tone)}{--gt-solid:${tone.dark.solid};--gt-tint:${tone.dark.tint}}`)
    out.push(`.light ${scope} .${toneClass(tone)}{--gt-solid:${tone.light.solid};--gt-tint:${tone.light.tint}}`)
  }
  return out.join('\n')
}
