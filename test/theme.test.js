import test from 'node:test'
import assert from 'node:assert/strict'
import { AGENT_PALETTE, NO_AGENT, TOKENS, TAG_KINDS, contrast, initials, themeCss, toneClass } from '../src/theme.js'

const HEX = /^#[0-9a-f]{6}$/

test('contrast: the WCAG ratio of known pairs', () => {
  assert.equal(contrast('#000000', '#ffffff').toFixed(1), '21.0')
  assert.equal(contrast('#ffffff', '#ffffff'), 1)
  assert.equal(contrast('#777777', '#ffffff').toFixed(2), '4.48')
})

test('agent tones: valid, distinct, and the ink reads on the fill (WCAG AA) in both themes', () => {
  const tones = [...AGENT_PALETTE, NO_AGENT]
  assert.equal(new Set(tones.map((tone) => tone.name)).size, tones.length)
  for (const tone of tones) {
    for (const theme of ['light', 'dark']) {
      const { fill, ink } = tone[theme]
      assert.match(fill, HEX)
      assert.match(ink, HEX)
      assert.ok(contrast(fill, ink) >= 4.5, `${tone.name} ${theme}: ${contrast(fill, ink).toFixed(2)}`)
    }
  }
  assert.equal(new Set(AGENT_PALETTE.map((tone) => tone.light.fill)).size, AGENT_PALETTE.length)
  assert.equal(new Set(AGENT_PALETTE.map((tone) => tone.dark.fill)).size, AGENT_PALETTE.length)
})

test('tag tokens: the ink reads on the fill (WCAG AA) in both themes', () => {
  for (const theme of ['light', 'dark']) {
    for (const kind of TAG_KINDS) {
      const { fill, ink } = TOKENS[theme][kind]
      assert.ok(contrast(fill, ink) >= 4.5, `${kind} ${theme}`)
    }
    for (const key of ['now', 'blocked', 'progress', 'arrow']) assert.match(TOKENS[theme][key], HEX)
  }
})

test('shape tokens: markers remain distinguishable from the page surface in both themes', () => {
  for (const key of ['now', 'blocked', 'progress', 'arrow']) {
    assert.ok(contrast(TOKENS.light[key], '#ffffff') >= 3, `${key} light`)
    assert.ok(contrast(TOKENS.dark[key], '#0a0a0a') >= 3, `${key} dark`)
  }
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
  for (const tone of [...AGENT_PALETTE, NO_AGENT]) {
    assert.ok(css.includes(`.gt-wrap .${toneClass(tone)}{--gt-fill:${tone.dark.fill};--gt-ink:${tone.dark.ink}}`))
    assert.ok(css.includes(`.light .gt-wrap .${toneClass(tone)}{--gt-fill:${tone.light.fill};--gt-ink:${tone.light.ink}}`))
  }
})
