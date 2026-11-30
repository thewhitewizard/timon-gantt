import test from 'node:test'
import assert from 'node:assert/strict'
import { PROJECT_PALETTE, NO_PROJECT, TOKENS, TEXT_KINDS, contrast, initials, themeCss, toneClass } from '../src/theme.js'

const HEX = /^#[0-9a-f]{6}$/
// The page surfaces the tones are read on: Timon's card in the light theme, a near-black in the dark one.
const SURFACE = { light: '#ffffff', dark: '#0a0a0a' }

test('contrast: the WCAG ratio of known pairs', () => {
  assert.equal(contrast('#000000', '#ffffff').toFixed(1), '21.0')
  assert.equal(contrast('#ffffff', '#ffffff'), 1)
  assert.equal(contrast('#777777', '#ffffff').toFixed(2), '4.48')
})

test('project tones: valid and distinct; the solid stands out from the page (3:1) and from its tint in both themes', () => {
  const tones = [...PROJECT_PALETTE, NO_PROJECT]
  assert.equal(new Set(tones.map((tone) => tone.name)).size, tones.length)
  for (const tone of tones) {
    for (const theme of ['light', 'dark']) {
      const { solid, tint } = tone[theme]
      assert.match(solid, HEX)
      assert.match(tint, HEX)
      assert.ok(contrast(solid, SURFACE[theme]) >= 3, `${tone.name} ${theme} solid: ${contrast(solid, SURFACE[theme]).toFixed(2)}`)
      assert.ok(contrast(solid, tint) >= 3, `${tone.name} ${theme} solid on tint: ${contrast(solid, tint).toFixed(2)}`)
    }
  }
  for (const theme of ['light', 'dark']) {
    assert.equal(new Set(PROJECT_PALETTE.map((tone) => tone[theme].solid)).size, PROJECT_PALETTE.length)
  }
})

test('text tokens: problems written in colour read on the page (WCAG AA) in both themes', () => {
  for (const theme of ['light', 'dark']) {
    for (const kind of TEXT_KINDS) {
      assert.match(TOKENS[theme][kind], HEX)
      assert.ok(contrast(TOKENS[theme][kind], SURFACE[theme]) >= 4.5, `${kind} ${theme}: ${contrast(TOKENS[theme][kind], SURFACE[theme]).toFixed(2)}`)
    }
  }
})

test('line tokens: the "now" line and the arrows stand out from the page in both themes', () => {
  for (const key of ['now', 'arrow']) {
    for (const theme of ['light', 'dark']) {
      assert.match(TOKENS[theme][key], HEX)
      assert.ok(contrast(TOKENS[theme][key], SURFACE[theme]) >= 3, `${key} ${theme}`)
    }
  }
})

test('the "now" tag: white text reads on its blue in the light theme', () => {
  assert.ok(contrast(TOKENS.light.now, '#ffffff') >= 4.5)
})

test('initials: two words give two letters, one word its first two, nothing a question mark', () => {
  assert.equal(initials('dev-alpha'), 'DA')
  assert.equal(initials('qa_review bot'), 'QR')
  assert.equal(initials('hermes'), 'HE')
  assert.equal(initials('élise'), 'ÉL')
  assert.equal(initials('x'), 'X')
  assert.equal(initials(''), '?')
  assert.equal(initials(null), '?')
})

test('themeCss: dark by default, light under .light, one class per tone', () => {
  const css = themeCss()
  assert.ok(css.includes(`.gt-wrap{--gt-now:${TOKENS.dark.now}`))
  assert.ok(css.includes(`.light .gt-wrap{--gt-now:${TOKENS.light.now}`))
  for (const kind of TEXT_KINDS) assert.ok(css.includes(`--gt-${kind}:${TOKENS.light[kind]}`))
  for (const tone of [...PROJECT_PALETTE, NO_PROJECT]) {
    assert.ok(css.includes(`.gt-wrap .${toneClass(tone)}{--gt-solid:${tone.dark.solid};--gt-tint:${tone.dark.tint}}`))
    assert.ok(css.includes(`.light .gt-wrap .${toneClass(tone)}{--gt-solid:${tone.light.solid};--gt-tint:${tone.light.tint}}`))
  }
})
