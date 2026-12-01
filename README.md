# Timon Gantt

A read-only Gantt timeline for the [Timon](https://timon-ai.com) Kanban. It adds a **Gantt** page next to the
Kanban in the side menu.

![The Gantt page: tasks grouped by project, one row per chain with the avatars of its team,
and a label after each bar](docs/screenshot.png)

- **One row per chain**: a task and what Timon runs after it (its reviews, fixes, merge and doc, linked by
  `parent_task_id`) share one row. The bar runs from the start of the work to the end of the last step, or to *now*
  while open: a light envelope with one solid segment per step (reviews, merge and doc a little lighter), so the waits
  between steps show. A chain too short for its steps is drawn as one block. The tooltip lists every step with its
  agent, status and duration. A thin line before a bar is the time the work waited in the queue.
- **A plain label after each bar**: `Done in 1 h 12 · 2 reviews`, `Review 2 in progress`, `Merge waiting`, or in
  amber or red `Stopped at: Fix 3` and the dependency that holds a chain back.
- **Dependency arrows** between chains, off by default (*Filters › Show dependencies*).
- **Off-range rows**: an older task that a task of the period depends on stays in the chart as a muted text row
  (`‹ Done · Oct 23 – 29`), and a task scheduled for later shows `Starts later · … ›` instead of a bar.
- **A calm, almost colourless page**: surfaces, text and lines follow Timon's theme, in Inter (the font Timon ships).
  Colour is kept for the bars and for what needs attention.
- **One deep, muted colour per project**, shared by its bars and its group's progress bar. The status is in the bar
  style: solid = done, light tint with an outline = in progress, outline only = pending, amber outline = blocked.
- **The team of each row in its own column**: every agent of the chain side by side (the one who started it first,
  up to four, then `+n`), with the name of the first one. Each shows its Timon picture when it has one, else its
  initials on a neutral disc. While a chain is open, the agent of its current step is ringed in blue. Filtering on an
  agent (in *Filters*, or with its chip) keeps every chain it worked on.
- **Now** is a thin blue line with the current time in the header. The ruler has two rows: the day, then the hours.
- **Grafana-style period picker**: last 5, 15, 30 minutes, 1, 6, 12, 24 hours, 2, 7, 30 days, or all history.
- **Scales**: *Fit* (the drawn time fills the page, the default) or a fixed *Tight*, *Normal* or *Wide*.
- **Collapse idle time** (on by default): stretches with no activity become narrow shaded breaks labelled with
  their real length, so a day of work is not lost in a month of silence.
- **One quiet header line**: period, scale, a *Filters* menu (project, agent, statuses, agent chips, idle-time
  compression, dependencies, mirrored tickets from GitHub, Linear, Jira… hidden by default) with a count of the active
  filters, and *Refresh*. Each row shows the task title on one line, then the agent of the work.
- **Project groups**: rows are grouped by project under a header with "n/m tasks done" and a small progress bar
  (counted over the rows on screen, so the filters apply). Click a header to collapse or expand its group; the
  choice is kept for the browser session.
- **Needs attention** panel above the chart (hidden when empty): failed tasks (blocked with no open dependency),
  blocked tasks (behind a dependency not done), running tasks with no update for more than 60 min, and pending
  tasks ready to run that wait in the queue for more than 30 min (`STALE_MAX` and `QUEUE_MAX` in
  `src/timeline.js`). Each task is checked on its own, then listed once under its chain, by its most urgent
  problem. Click an entry to scroll to its bar. It lists the rows on screen, so the filters apply.
- Refreshes every 30 s (paused while the tab is hidden). The interface is in English and French, following
  Timon's language.

The official Kanban view cannot be extended with another display mode, so this is a separate page.

> **A bar shows elapsed time, not work time.** Timon records when a task was created and last updated, not
> how long an agent spent on it, and some later steps (a merge, a worktree cleanup) also touch `updated_at`.

## Requirements

- Timon with plugin API **15** or later (the page uses `@timon/ui`'s `NavLink` and `createTranslator`).
- Node.js 20 or later (the tests run with `node --test`, which works on 20 and newer), only to run the tests or to rebuild the page.
- **Developer mode**: this plugin is not signed, and Timon loads an unsigned plugin only in developer mode.
  Turn it on in *Settings › Plugins › Developer mode* (superadmin), or in `timon.config.json`
  (takes effect after a restart):

  ```json
  { "developer": { "unsignedPlugins": true } }
  ```

## Install from this repository

```sh
git clone https://github.com/thewhitewizard/timon-gantt.git
cd timon-gantt
timon plugin add .
```

`lib/client.js` (the page) is committed already built, so there is nothing else to run. The plugin is linked
from your working copy: Timon loads it within a second, with no restart. Then open **Gantt** in the side menu,
or go to `/gantt`.

- Check that it is active: `timon plugin list`.
- Update: `git pull`. If `src/` or `locales/` changed, run `npm install && npm run build` first
  (Timon serves `lib/client.js`, not `src/`).
- Remove: `timon plugin remove gantt` (the plugin stores nothing).

You can also build a package and install that: `npm pack`, then `timon plugin add ./thewhitewizard-plugin-gantt-0.1.0.tgz`.

## Permissions

- `kanban:read`: list the tasks the signed-in user is allowed to see.
- `agents:read`: list the agents' names and the head each one picked (picture, emoji or mascot), to show an agent's
  picture only where Timon does. The picture itself is read by the page from Timon's own agent list, with the
  signed-in user's rights, and loaded from Timon (`/api/uploads/…`); any other address is ignored.

Nothing is written; no settings, no outside network access, no storage.

## Development

```sh
npm install
npm run build     # src/client.js + locales/*.json  ->  lib/client.js (esbuild)
npm test          # the time-axis maths (src/timeline.js), the colour tokens (src/theme.js), the agent pictures
                  # (src/avatars.js) and the server half
timon plugin check .
```

| Path | What it is |
| --- | --- |
| `lib/index.js` | Server half: `GET /tasks`, asks Timon for the tasks status by status and flattens them |
| `src/timeline.js` | The time axis (stretches, breaks, ticks, nights, arrows, colours): pure, tested |
| `src/theme.js` | Colour tokens (project palette, now line, attention text) for both themes, checked for WCAG AA contrast |
| `src/client.js` | The React page |
| `locales/en.json`, `locales/fr.json` | Texts. English is complete; add a language by adding `locales/<tag>.json` and importing it in `src/client.js` |
| `lib/client.js` | **Built** page, committed because Timon runs no build step when it installs a plugin |

## Known limits

- Timon lists at most 1000 tasks per call, sorted by priority (highest first) then age (oldest first). The plugin
  asks status by status, so open tasks are never pushed out by closed ones, and it shows a banner when a status
  reaches the limit: the missing tasks are then the most recent ones of low priority. The limit applies per
  status, so up to 4000 tasks can be shown; to see more, clear old tasks in Timon.
- A task's first start (`started_at`) is optional and undocumented in Timon. When it equals the last update of a
  closed task it is ignored, because older history copied `updated_at` into it.
- The project filter uses the project stored on the task; a task whose project only comes from its agent has none.
- Timon has no "failed" status: a failed task is BLOCKED like a task stuck behind a dependency. The panel tells
  them apart by whether an unfinished dependency holds the task back.
- An agent that picked an emoji or a mascot as its head in Timon keeps its initials here: the page draws neither.
  A picture that cannot be read or loaded falls back to the initials too.
- Project colours are stable for a given set of projects; adding a project can move the colour of one that collided.

## Licence

[MIT](LICENSE). The idea is inspired by [Hermes Kanban Gantt](https://hermes-agent.nousresearch.com/marketplace/kanban-gantt)
(GPL-3.0); no code was taken from it.
