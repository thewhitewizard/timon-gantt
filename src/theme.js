// Colour tokens of the Gantt page, in one place, for Timon's two themes. Pure: no DOM, tested with `node --test`.
// Timon marks its theme with a class on <html>: `dark` (the default) or `light`. The page reads the dark values
// unless `.light` is set; `themeCss()` writes both as CSS custom properties.

/**
 * One soft tone per agent: `fill` is the pastel background of its bars and avatar, `ink` the darker (light theme)
 * or lighter (dark theme) tone of the same hue, used for the avatar initials, the progress cap and the stripes.
 * `ink` on `fill` reaches WCAG AA for text (4.5:1) in both themes (checked by the tests).
 * Red and orange are left out on purpose: they belong to the "now" marker and to the BLOCKED ring.
 */
export const AGENT_PALETTE = [
  { name: 'blue', light: { fill: '#b6d2f7', ink: '#0a3b7b' }, dark: { fill: '#224777', ink: '#bfd7f8' } },
  { name: 'pink', light: { fill: '#f3bad6', ink: '#741142' }, dark: { fill: '#72274d', ink: '#f4c2db' } },
  { name: 'green', light: { fill: '#c2ebd6', ink: '#1e6742' }, dark: { fill: '#32674d', ink: '#c9eddb' } },
  { name: 'violet', light: { fill: '#d2bcf1', ink: '#3b1471' }, dark: { fill: '#472a6f', ink: '#d7c4f3' } },
  { name: 'cyan', light: { fill: '#bceaf1', ink: '#146471' }, dark: { fill: '#2a666f', ink: '#c4ecf3' } },
  { name: 'lime', light: { fill: '#daebc2', ink: '#48671e' }, dark: { fill: '#516732', ink: '#deedc9' } },
  { name: 'fuchsia', light: { fill: '#e9c0ed', ink: '#631b6a' }, dark: { fill: '#652f6a', ink: '#ecc8ef' } },
  { name: 'teal', light: { fill: '#c2ebe4', ink: '#1e675b' }, dark: { fill: '#32675e', ink: '#c9ede7' } },
  { name: 'indigo', light: { fill: '#bec1ef', ink: '#171d6d' }, dark: { fill: '#2c316d', ink: '#c6c9f1' } },
  { name: 'sky', light: { fill: '#b8e0f5', ink: '#0d5477' }, dark: { fill: '#245a75', ink: '#c1e4f6' } },
  { name: 'sand', light: { fill: '#e7dbc6', ink: '#604a24' }, dark: { fill: '#625237', ink: '#eadfcd' } },
  { name: 'slate', light: { fill: '#cfd5de', ink: '#334052' }, dark: { fill: '#434b56', ink: '#d5dae2' } },
]

/** The tone of a task with no agent, and of the status swatches of the legend. */
export const NO_AGENT = { name: 'none', light: { fill: '#dde1e7', ink: '#3d4654' }, dark: { fill: '#3e434b', ink: '#d3d8e0' } }

/**
 * The other colours of the page, by role. `fill`/`ink` pairs carry text (ink on fill, AA); the others are lines
 * and shapes. Neutral surfaces, text and borders come from Timon's own tokens (`--background`, `--muted`…).
 */
export const TOKENS = {
  light: {
    now: '#e0707c', // the "now" marker: a soft coral, not a saturated red
    blocked: '#b9741c', // the ring around a blocked bar, the edge of the attention panel
    progress: '#32875f', // the progress bar of a project group
    arrow: '#8a94a6', // dependency arrows
    failed: { fill: '#f8d3d6', ink: '#8a1c27' },
    blockedTag: { fill: '#f7e0c0', ink: '#6e4310' },
    stale: { fill: '#e0d3f5', ink: '#4a2384' },
    queued: { fill: '#dde1e7', ink: '#3d4654' },
  },
  dark: {
    now: '#f0939c',
    blocked: '#e8ac5c',
    progress: '#6cc499',
    arrow: '#7d8697',
    failed: { fill: '#5e3035', ink: '#f8d3d6' },
    blockedTag: { fill: '#5b4426', ink: '#f7e0c0' },
    stale: { fill: '#45365f', ink: '#e0d3f5' },
    queued: { fill: '#3e434b', ink: '#d3d8e0' },
  },
}

/** Text pairs of TOKENS (`fill` + `ink`), for the contrast check. */
export const TAG_KINDS = ['failed', 'blockedTag', 'stale', 'queued']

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

/** The CSS class that carries an agent tone (`--gt-fill`, `--gt-ink`). */
export const toneClass = (tone) => `gt-t-${tone.name}`

const vars = (theme) => {
  const tk = TOKENS[theme]
  const lines = [`--gt-now:${tk.now}`, `--gt-blocked:${tk.blocked}`, `--gt-progress:${tk.progress}`, `--gt-arrow:${tk.arrow}`]
  for (const kind of TAG_KINDS) lines.push(`--gt-${kind}-fill:${tk[kind].fill}`, `--gt-${kind}-ink:${tk[kind].ink}`)
  return lines.join(';')
}

/** The tokens as CSS: page-wide variables and one class per agent tone, dark by default, light under `.light`. */
export function themeCss(scope = '.gt-wrap') {
  const out = [`${scope}{${vars('dark')}}`, `.light ${scope}{${vars('light')}}`]
  for (const tone of [...AGENT_PALETTE, NO_AGENT]) {
    out.push(`${scope} .${toneClass(tone)}{--gt-fill:${tone.dark.fill};--gt-ink:${tone.dark.ink}}`)
    out.push(`.light ${scope} .${toneClass(tone)}{--gt-fill:${tone.light.fill};--gt-ink:${tone.light.ink}}`)
  }
  return out.join('\n')
}
