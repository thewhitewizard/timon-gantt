// Agent pictures for the avatars. Pure: no DOM, tested with `node --test`.
// The picture of an agent is the `icon_url` of Timon's agent list (`GET /api/ui/agents` in the web interface, `GET /api/agents` on the daemon); which head the agent shows
// (`avatar`: emoji, image, mascot, or null for Timon's usual order) comes from the plugin's own `/agents` route.
// Both are data from Timon: a picture is only kept when it is a file Timon itself serves, on the app's own origin.

/**
 * Timon's own rule for a served picture: agent pictures (`agents`), the main agent's onboarding picture
 * (`avatars`) and project logos (`projects`), one plain file name with an image extension.
 */
const SERVED = /^\/api\/uploads\/(?:agents|avatars|projects)\/[A-Za-z0-9-]+\.(?:png|jpg|webp|gif)$/

/** A picture address Timon serves (`/api/uploads/<folder>/<file>`), else null: no other host, scheme or path. */
export function pictureUrl(raw) {
  if (typeof raw !== 'string' || !SERVED.test(raw)) return null
  return raw
}

/**
 * Pure: agent name -> picture address, for the agents that show their picture.
 * `agents` is the `agents` array of `GET /api/agents` (or the whole body); `modes` maps a name to its `avatar`
 * mode. An agent that picked an emoji or a mascot keeps the initials (the plugin draws neither); an agent with
 * no mode (`null`, or unknown because the route failed) shows its picture when it has one, as Timon does.
 */
export function agentPictures(agents, modes = new Map()) {
  const list = Array.isArray(agents) ? agents : Array.isArray(agents?.agents) ? agents.agents : []
  const out = new Map()
  for (const a of list) {
    if (!a || typeof a.name !== 'string' || !a.name) continue
    const mode = modes.get(a.name) ?? null
    if (mode !== null && mode !== 'image') continue
    const url = pictureUrl(a.icon_url)
    if (url) out.set(a.name, url)
  }
  return out
}

/** Pure: the `/agents` route's body as a Map name -> avatar mode. */
export function avatarModes(body) {
  const list = Array.isArray(body?.agents) ? body.agents : []
  const out = new Map()
  for (const a of list) if (a && typeof a.name === 'string') out.set(a.name, typeof a.avatar === 'string' ? a.avatar : null)
  return out
}
