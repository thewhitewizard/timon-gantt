import test from 'node:test'
import assert from 'node:assert/strict'
import { pictureUrl, agentPictures, avatarModes } from '../src/avatars.js'

test('pictureUrl keeps only a picture Timon serves on its own origin', () => {
  assert.equal(pictureUrl('/api/uploads/agents/3f2a-01.png'), '/api/uploads/agents/3f2a-01.png')
  assert.equal(pictureUrl('/api/uploads/projects/logo.webp'), '/api/uploads/projects/logo.webp')
  // The main agent's picture chosen at onboarding is stored under `avatars`.
  assert.equal(pictureUrl('/api/uploads/avatars/me.png'), '/api/uploads/avatars/me.png')
  assert.equal(pictureUrl('/api/uploads/agents/a-1.jpg'), '/api/uploads/agents/a-1.jpg')
  assert.equal(pictureUrl('/api/uploads/agents/a.gif'), '/api/uploads/agents/a.gif')
  for (const bad of [
    'https://example.com/a.png', '//example.com/a.png', 'javascript:alert(1)', 'data:image/png;base64,AAAA',
    '/api/uploads/agents/../../api/agents', '/api/uploads/agents/a/b.png', '/api/uploads/other/me.png',
    '/api/uploads/agents/a', '/api/uploads/agents/a.svg', '/api/uploads/agents/a.b.png', '/api/uploads/agents/.png',
    '/api/uploads/agents/', '/api/uploads/agents/a.png?x=1', '/api/uploads/agents/a.png"onerror=1', '/etc/passwd',
    '', null, undefined, 42, {},
  ]) assert.equal(pictureUrl(bad), null, String(bad))
})

test('agentPictures maps names to pictures and skips agents without a valid one', () => {
  const body = { agents: [
    { name: 'alpha', icon_url: '/api/uploads/agents/a.png' },
    { name: 'beta', icon_url: null },
    { name: 'gamma', icon_url: 'https://tracker.example/pixel.gif' },
    { icon_url: '/api/uploads/agents/noname.png' },
    null,
  ] }
  assert.deepEqual([...agentPictures(body)], [['alpha', '/api/uploads/agents/a.png']])
  assert.deepEqual([...agentPictures(body.agents)], [['alpha', '/api/uploads/agents/a.png']])
})

test('agentPictures follows the head each agent picked', () => {
  const agents = ['image', 'none', 'emoji', 'mascot'].map((n) => ({ name: n, icon_url: `/api/uploads/agents/${n}.png` }))
  const modes = new Map([['image', 'image'], ['none', null], ['emoji', 'emoji'], ['mascot', 'mascot']])
  assert.deepEqual([...agentPictures(agents, modes).keys()], ['image', 'none'])
})

test('agentPictures tolerates a failed request on either side', () => {
  assert.equal(agentPictures(null).size, 0)
  assert.equal(agentPictures({ error: 'forbidden' }).size, 0)
  const agents = [{ name: 'a', icon_url: '/api/uploads/agents/a.png' }]
  assert.equal(agentPictures(agents, avatarModes(null)).size, 1)
})

test('avatarModes reads the plugin route body', () => {
  assert.deepEqual([...avatarModes({ agents: [{ name: 'a', avatar: 'mascot' }, { name: 'b', avatar: null }, { avatar: 'image' }] })],
    [['a', 'mascot'], ['b', null]])
  assert.equal(avatarModes(undefined).size, 0)
})
