// src/client.js
import React from "react";
import { NavLink, createTranslator, getLocale } from "@timon/ui";

// locales/en.json
var en_default = {
  title: "Gantt",
  nav: "Gantt",
  filters: {
    period: "Period",
    view: "View",
    filters: "Filters",
    project: "Project",
    agent: "Agent",
    scale: "Scale",
    allProjects: "All projects",
    allAgents: "All agents",
    scaleOption: "Scale: {name}",
    compress: "Collapse idle time",
    hideMirrors: "Hide mirrored tickets",
    refresh: "Refresh",
    arrows: "Show dependencies",
    statuses: "Statuses",
    agents: "Agents",
    options: "Display"
  },
  span: {
    "5m": "Last 5 minutes",
    "15m": "Last 15 minutes",
    "30m": "Last 30 minutes",
    "1h": "Last hour",
    "6h": "Last 6 hours",
    "12h": "Last 12 hours",
    "24h": "Last 24 hours",
    "2d": "Last 2 days",
    "7d": "Last 7 days",
    "30d": "Last 30 days",
    all: "All history"
  },
  scale: {
    fit: "Fit",
    tight: "Tight",
    normal: "Normal",
    wide: "Wide"
  },
  status: {
    PENDING: "Pending",
    IN_PROGRESS: "In progress",
    DONE: "Done",
    BLOCKED: "Blocked"
  },
  legend: {
    status: "Status",
    agents: "Agents",
    count: "{count, plural, one {# task} other {# tasks}}",
    filterOn: "Show only {agent}",
    showAll: "Show all agents",
    bars: "Legend"
  },
  table: {
    head: "Task \xB7 agent",
    task: "Task",
    agent: "Agent",
    now: "Now",
    loading: "Loading\u2026",
    empty: "No task in this period with these filters.",
    error: "The tasks could not be loaded: {message}",
    staleError: "The last refresh failed ({message}). The chart shows the previous data.",
    truncated: "Some tasks may be missing: Timon lists at most {limit} tasks per status (reached for: {statuses})."
  },
  bar: {
    created: "Created: {when}",
    started: "Started: {when}",
    openSince: "Open for {duration}",
    closed: "Last update: {when} ({duration} after creation)",
    queued: "Waited {duration} before starting",
    step: "{step} \xB7 {agent} \xB7 {status} \xB7 {duration}",
    steps: "Steps:"
  },
  break: {
    label: "\u22EF {idle}",
    title: "{idle} without activity",
    titleBusy: "{idle} compressed: a task is still running"
  },
  duration: {
    under: "< 1 min",
    minutes: "{minutes} min",
    hours: "{hours}h {minutes}m",
    days: "{days}d {hours}h"
  },
  row: {
    before: "{status} \xB7 {range}",
    after: "Starts later \xB7 {when}",
    blockedBy: "Blocked by: {title} ({status})",
    waitingFor: "Waiting for: {title} ({status})"
  },
  group: {
    none: "No project",
    progress: "{done}/{total} {total, plural, one {task} other {tasks}} done",
    collapse: "Collapse {project} ({progress})",
    expand: "Expand {project} ({progress})"
  },
  attention: {
    title: "{count, plural, one {Needs attention (# task)} other {Needs attention (# tasks)}}",
    show: "Show {title} on the chart",
    kind: {
      failed: "Failed",
      blocked: "Blocked",
      stale: "Stalled",
      queued: "Queued"
    },
    detail: {
      failed: "stopped {duration} ago",
      blocked: "blocked for {duration}",
      stale: "no update for {duration}",
      queued: "waiting in the queue for {duration}"
    }
  },
  note: "Read only. A row gathers a task and what follows it (reviews, fixes, merge, docs): each solid segment is a step, the light part the wait between two steps, the thin line before the bar the time in the queue. Shaded areas: 10 pm to 6 am. A row without a bar lies outside the period: an older task another one depends on (\u2039), or a task scheduled for later (\u203A).",
  step: {
    work: "Work",
    review: "Review {n}",
    fix: "Fix {n}",
    merge: "Merge",
    doc: "Docs",
    chore: "Chore",
    research: "Research"
  },
  chain: {
    done: "Done in {duration}",
    reviews: "{count, plural, one {# review} other {# reviews}}",
    running: "{step} in progress",
    pending: "{step} waiting",
    blocked: "Stopped at: {step}"
  }
};

// locales/fr.json
var fr_default = {
  title: "Gantt",
  nav: "Gantt",
  filters: {
    period: "P\xE9riode",
    view: "Affichage",
    filters: "Filtres",
    project: "Projet",
    agent: "Agent",
    scale: "\xC9chelle",
    allProjects: "Tous les projets",
    allAgents: "Tous les agents",
    scaleOption: "\xC9chelle : {name}",
    compress: "R\xE9duire les temps morts",
    hideMirrors: "Masquer les tickets miroirs",
    refresh: "Actualiser",
    arrows: "Afficher les d\xE9pendances",
    statuses: "Statuts",
    agents: "Agents",
    options: "Affichage"
  },
  span: {
    "5m": "5 derni\xE8res minutes",
    "15m": "15 derni\xE8res minutes",
    "30m": "30 derni\xE8res minutes",
    "1h": "Derni\xE8re heure",
    "6h": "6 derni\xE8res heures",
    "12h": "12 derni\xE8res heures",
    "24h": "24 derni\xE8res heures",
    "2d": "2 derniers jours",
    "7d": "7 derniers jours",
    "30d": "30 derniers jours",
    all: "Tout l\u2019historique"
  },
  scale: {
    fit: "Ajust\xE9e",
    tight: "Serr\xE9e",
    normal: "Normale",
    wide: "Large"
  },
  status: {
    PENDING: "En attente",
    IN_PROGRESS: "En cours",
    DONE: "Termin\xE9e",
    BLOCKED: "Bloqu\xE9e"
  },
  legend: {
    status: "Statut",
    agents: "Agents",
    count: "{count, plural, one {# t\xE2che} other {# t\xE2ches}}",
    filterOn: "Afficher seulement {agent}",
    showAll: "Afficher tous les agents",
    bars: "L\xE9gende"
  },
  table: {
    head: "T\xE2che \xB7 agent",
    task: "T\xE2che",
    agent: "Agent",
    now: "Maintenant",
    loading: "Chargement\u2026",
    empty: "Aucune t\xE2che sur cette p\xE9riode avec ces filtres.",
    error: "Les t\xE2ches n\u2019ont pas pu \xEAtre charg\xE9es : {message}",
    staleError: "Le dernier rafra\xEEchissement a \xE9chou\xE9 ({message}). Le graphique montre les donn\xE9es pr\xE9c\xE9dentes.",
    truncated: "Des t\xE2ches peuvent manquer : Timon liste au plus {limit} t\xE2ches par statut (limite atteinte pour : {statuses})."
  },
  bar: {
    created: "Cr\xE9\xE9e : {when}",
    started: "D\xE9marr\xE9e : {when}",
    openSince: "Ouverte depuis {duration}",
    closed: "Derni\xE8re mise \xE0 jour : {when} ({duration} apr\xE8s la cr\xE9ation)",
    queued: "A attendu {duration} avant de d\xE9marrer",
    step: "{step} \xB7 {agent} \xB7 {status} \xB7 {duration}",
    steps: "\xC9tapes :"
  },
  break: {
    label: "\u22EF {idle}",
    title: "{idle} sans activit\xE9",
    titleBusy: "{idle} compress\xE9es : une t\xE2che est toujours en cours"
  },
  duration: {
    under: "< 1 min",
    minutes: "{minutes} min",
    hours: "{hours} h {minutes}",
    days: "{days} j {hours} h"
  },
  row: {
    before: "{status} \xB7 {range}",
    after: "D\xE9marre plus tard \xB7 {when}",
    blockedBy: "Bloqu\xE9e par : {title} ({status})",
    waitingFor: "En attente de : {title} ({status})"
  },
  group: {
    none: "Sans projet",
    progress: "{done}/{total} {total, plural, one {t\xE2che termin\xE9e} other {t\xE2ches termin\xE9es}}",
    collapse: "Replier {project} ({progress})",
    expand: "D\xE9plier {project} ({progress})"
  },
  attention: {
    title: "{count, plural, one {\xC0 surveiller (# t\xE2che)} other {\xC0 surveiller (# t\xE2ches)}}",
    show: "Afficher {title} sur le graphique",
    kind: {
      failed: "En \xE9chec",
      blocked: "Bloqu\xE9e",
      stale: "Fig\xE9e",
      queued: "En file"
    },
    detail: {
      failed: "arr\xEAt\xE9e il y a {duration}",
      blocked: "bloqu\xE9e depuis {duration}",
      stale: "aucune mise \xE0 jour depuis {duration}",
      queued: "en file d\u2019attente depuis {duration}"
    }
  },
  note: "Lecture seule. Une ligne regroupe une t\xE2che et sa suite (relectures, corrections, int\xE9gration, documentation) : chaque segment plein est une \xE9tape, la partie claire l\u2019attente entre deux \xE9tapes, le trait fin avant la barre l\u2019attente dans la file. Zones gris\xE9es : de 22 h \xE0 6 h. Une ligne sans barre est hors de la p\xE9riode : une t\xE2che plus ancienne dont une autre d\xE9pend (\u2039), ou une t\xE2che planifi\xE9e plus tard (\u203A).",
  step: {
    work: "R\xE9alisation",
    review: "Relecture {n}",
    fix: "Correction {n}",
    merge: "Int\xE9gration",
    doc: "Documentation",
    chore: "T\xE2che",
    research: "Recherche"
  },
  chain: {
    done: "Termin\xE9e en {duration}",
    reviews: "{count, plural, one {# relecture} other {# relectures}}",
    running: "{step} en cours",
    pending: "{step} en attente",
    blocked: "Arr\xEAt\xE9e \xE0 : {step}"
  }
};

// src/theme.js
var PROJECT_PALETTE = [
  { name: "indigo", light: { solid: "#4c63b6", tint: "#e4e8f6" }, dark: { solid: "#8c9ee0", tint: "#262d47" } },
  { name: "green", light: { solid: "#2f8466", tint: "#dff0e9" }, dark: { solid: "#6cc3a0", tint: "#1f3a31" } },
  { name: "violet", light: { solid: "#7c55c7", tint: "#ece6f8" }, dark: { solid: "#b39ae8", tint: "#342a4f" } },
  { name: "teal", light: { solid: "#2a7e96", tint: "#ddeef3" }, dark: { solid: "#6dbdd4", tint: "#1d3a44" } },
  { name: "rose", light: { solid: "#b04a70", tint: "#f6e4eb" }, dark: { solid: "#e596b3", tint: "#452633" } },
  { name: "olive", light: { solid: "#667a2c", tint: "#ecf0dc" }, dark: { solid: "#b3c46e", tint: "#333a1d" } }
];
var NO_PROJECT = { name: "none", light: { solid: "#6f7a8b", tint: "#eceef2" }, dark: { solid: "#9aa3b1", tint: "#2f333a" } };
var TOKENS = {
  light: {
    now: "#3f6bd8",
    // the "now" line and its time tag: a calm blue, as in a calendar
    arrow: "#8a94a6",
    // dependency arrows
    failed: "#c0343f",
    // late, failed: red text
    blocked: "#9a5b00",
    // blocked, waiting on something: amber text and the outline of a blocked bar
    stale: "#6b46b5",
    // running with no news for too long
    queued: "#5b6472"
    // waiting in the queue
  },
  dark: {
    now: "#7fa2f0",
    arrow: "#7d8697",
    failed: "#f08a92",
    blocked: "#e8ac5c",
    stale: "#bba3ee",
    queued: "#aeb5c0"
  }
};
var TEXT_KINDS = ["failed", "blocked", "stale", "queued"];
function initials(name) {
  const words = String(name || "").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (!words.length) return "?";
  const letters = words.length > 1 ? [...words[0]][0] + [...words[1]][0] : [...words[0]].slice(0, 2).join("");
  return letters.toUpperCase();
}
var toneClass = (tone) => `gt-t-${tone.name}`;
var vars = (theme) => {
  const tk = TOKENS[theme];
  return [`--gt-now:${tk.now}`, `--gt-arrow:${tk.arrow}`, ...TEXT_KINDS.map((kind) => `--gt-${kind}:${tk[kind]}`)].join(";");
};
function themeCss(scope = ".gt-wrap") {
  const out = [`${scope}{${vars("dark")}}`, `.light ${scope}{${vars("light")}}`];
  for (const tone of [...PROJECT_PALETTE, NO_PROJECT]) {
    out.push(`${scope} .${toneClass(tone)}{--gt-solid:${tone.dark.solid};--gt-tint:${tone.dark.tint}}`);
    out.push(`.light ${scope} .${toneClass(tone)}{--gt-solid:${tone.light.solid};--gt-tint:${tone.light.tint}}`);
  }
  return out.join("\n");
}

// src/timeline.js
var HOUR = 36e5;
var MIN = 6e4;
var GAP_MIN = 90;
var BREAK_W = 44;
var SOLID_MAX = 6 * HOUR;
function assignColors(names) {
  const used = /* @__PURE__ */ new Set();
  const out = /* @__PURE__ */ new Map();
  for (const name of [...names].sort((a, b) => a.localeCompare(b))) {
    let hash = 0;
    for (const c of name) hash = Math.imul(hash, 31) + c.charCodeAt(0) >>> 0;
    let idx = hash % PROJECT_PALETTE.length;
    for (let n = 0; n < PROJECT_PALETTE.length && used.has(idx); n++) idx = (idx + 1) % PROJECT_PALETTE.length;
    used.add(idx);
    out.set(name, PROJECT_PALETTE[idx]);
  }
  return out;
}
function splitDuration(ms) {
  const m = Math.round(ms / MIN);
  if (m < 1) return { under: true };
  if (m < 60) return { minutes: m };
  const hours = Math.floor(m / 60);
  if (hours < 48) return { hours, minutes: m % 60 };
  return { days: Math.floor(hours / 24), hours: hours % 24 };
}
function buildSegments(view, { now, t0, end, pad, compress, gapMin = GAP_MIN }) {
  const spans = [];
  for (const t2 of view) {
    const from = Math.max(t2.start, t0);
    const to = Math.max(t2.end, from);
    if (to - from <= SOLID_MAX) spans.push([from, to]);
    else spans.push([from, from], [to, to]);
  }
  spans.push([now, now]);
  spans.sort((p, q) => p[0] - q[0]);
  if (!compress) {
    const first = Number.isFinite(t0) ? t0 : spans[0][0];
    return [{ a: first - pad, b: end, ra: first, rb: end }];
  }
  const out = [];
  for (const [from, to] of spans) {
    const prev = out[out.length - 1];
    if (prev && from - pad - prev.b <= gapMin * MIN) {
      prev.b = Math.max(prev.b, to + pad);
      prev.rb = Math.max(prev.rb, to);
    } else {
      out.push({ a: from - pad, b: to + pad, ra: from, rb: to });
    }
  }
  out[out.length - 1].b = Math.max(out[out.length - 1].b, end);
  return out;
}
function fitPxPerHour(segments, viewport) {
  const drawnHours = segments.reduce((sum, s) => sum + (s.b - s.a) / HOUR, 0);
  const room = Math.max(300, viewport - 24 - BREAK_W * (segments.length - 1));
  return Math.min(4e4, Math.max(4, room / Math.max(drawnHours, 1 / 60)));
}
function layout(rawSegments, pxPerHour) {
  let cursor = 0;
  const segments = rawSegments.map((s, i) => {
    const seg = { ...s, off: cursor + (i ? BREAK_W : 0) };
    cursor = seg.off + (s.b - s.a) / HOUR * pxPerHour;
    return seg;
  });
  const last = segments[segments.length - 1];
  const width = Math.max(300, last.off + (last.b - last.a) / HOUR * pxPerHour + 24);
  return { segments, width, x: makeX(segments, pxPerHour) };
}
function makeX(segments, pxPerHour) {
  return (t2) => {
    if (t2 <= segments[0].a) return segments[0].off;
    for (let i = 0; i < segments.length; i++) {
      const s = segments[i];
      if (t2 <= s.b) return s.off + (t2 - s.a) / HOUR * pxPerHour;
      const next = segments[i + 1];
      if (next && t2 < next.a) {
        const endPx = s.off + (s.b - s.a) / HOUR * pxPerHour;
        return endPx + (t2 - s.b) / (next.a - s.b) * (next.off - endPx);
      }
    }
    const last = segments[segments.length - 1];
    return last.off + (last.b - last.a) / HOUR * pxPerHour;
  };
}
function buildBreaks(segments, x, view = []) {
  return segments.slice(1).map((s, i) => {
    const prev = segments[i];
    return {
      left: x(prev.b),
      width: BREAK_W,
      idle: Math.max(0, s.ra - prev.rb),
      busy: view.some((t2) => t2.start <= prev.rb && t2.end >= s.ra)
    };
  });
}
var STEPS_MIN = [1, 2, 5, 10, 15, 30, 60, 120, 180, 360, 720, 1440];
var MAX_TICKS = 1500;
function buildTicks(segments, pxPerHour) {
  let stepMin = STEPS_MIN.find((m) => m / 60 * pxPerHour >= 70) || 1440;
  const drawnMin = segments.reduce((sum, s) => sum + (s.b - s.a) / MIN, 0);
  while (stepMin < 1440 && drawnMin / stepMin > MAX_TICKS) stepMin = STEPS_MIN[STEPS_MIN.indexOf(stepMin) + 1] || 1440;
  const stride = stepMin < 10 ? 1 : 10;
  const ticks = [];
  for (const s of segments) {
    const first = new Date(s.a);
    first.setSeconds(0, 0);
    first.setMinutes(Math.floor(first.getMinutes() / stride) * stride);
    for (let t2 = first.getTime(); t2 <= s.b; t2 += stride * MIN) {
      if (t2 < s.a) continue;
      const d = new Date(t2);
      const minOfDay = d.getHours() * 60 + d.getMinutes();
      if (minOfDay % stepMin === 0) ticks.push({ t: t2, isDay: stepMin >= 1440 || minOfDay === 0 });
    }
  }
  return ticks;
}
function buildNights(segments) {
  const nights = [];
  for (const s of segments) {
    const hourStart = new Date(s.a);
    hourStart.setMinutes(0, 0, 0);
    let open = null;
    for (let t2 = hourStart.getTime(); t2 < s.b; t2 += HOUR) {
      const hr = new Date(t2).getHours();
      const dark = hr >= 22 || hr < 6;
      const from = Math.max(t2, s.a);
      const to = Math.min(t2 + HOUR, s.b);
      if (dark && open) open.to = to;
      else if (dark) {
        open = { from, to };
        nights.push(open);
      } else open = null;
    }
  }
  return nights;
}
function buildArrows(rows, x, { row, barHalf = 9 }) {
  const index = new Map(rows.map((t2, i) => [t2.id, i]));
  const out = [];
  for (const child of rows) {
    for (const dep of child.deps) {
      const pi = index.get(dep);
      if (pi === void 0) continue;
      const parent = rows[pi];
      if (parent.off || child.off) continue;
      const ci = index.get(child.id);
      const x1 = x(parent.end);
      const y1 = pi * row + row / 2;
      const y2 = ci * row + row / 2;
      const cs = x(child.start);
      const ce = Math.max(x(child.end), cs + 8);
      let d;
      if (x1 + 4 <= cs) {
        const gap = cs - x1;
        const mid = gap >= 16 ? cs - 8 : x1 + gap / 2;
        d = `M${x1} ${y1} H${mid} V${y2} H${cs}`;
      } else {
        const tx = Math.min(x1, ce);
        const stop = y2 + (y2 >= y1 ? -barHalf : barHalf);
        d = y1 === y2 ? `M${x1} ${y1} H${cs}` : `M${tx} ${y1} V${stop}`;
      }
      out.push({ key: `${dep}>${child.id}`, d });
    }
  }
  return out;
}
function offRange(task, { from, now }) {
  if (from !== null && from !== void 0 && task.end < from) return "before";
  if (task.status === "PENDING" && Number.isFinite(task.scheduledAt) && task.scheduledAt > now) return "after";
  return null;
}
function selectRows(all, { from, now, keep = () => true }) {
  const inPeriod = (task) => from === null || from === void 0 || task.end >= from;
  const byId = new Map(all.map((task) => [task.id, task]));
  const ids = new Set(all.filter((task) => keep(task) && inPeriod(task)).map((task) => task.id));
  for (const id of [...ids]) {
    for (const dep of byId.get(id).deps || []) {
      const parent = byId.get(dep);
      if (parent && keep(parent)) ids.add(dep);
    }
  }
  return all.filter((task) => ids.has(task.id)).map((task) => ({ ...task, off: offRange(task, { from, now }) }));
}
function blockingDep(task, byId) {
  if (task.status !== "PENDING" && task.status !== "BLOCKED") return null;
  const open = (task.deps || []).map((id) => byId.get(id)).filter((dep) => dep && dep.status !== "DONE");
  return open.find((dep) => dep.status === "BLOCKED") || open[0] || null;
}
function rowNote(task, byId) {
  const parent = blockingDep(task, byId);
  const dep = parent ? { id: parent.id, title: parent.title, status: parent.status } : null;
  if (task.off === "before") return { off: "before", status: task.status, from: task.start, to: task.end, dep };
  if (task.off === "after") return { off: "after", at: task.scheduledAt, dep };
  return dep ? { off: null, dep } : null;
}
function groupRows(rows, collapsed = /* @__PURE__ */ new Set()) {
  const groups = /* @__PURE__ */ new Map();
  for (const task of rows) {
    const key = task.project || "";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(task);
  }
  const keys = [...groups.keys()].sort((a, b) => (a === "") - (b === "") || a.localeCompare(b));
  const lines = [];
  for (const project of keys) {
    const tasks = groups.get(project);
    const shut = collapsed.has(project);
    lines.push({
      group: true,
      id: `group:${project}`,
      project,
      deps: [],
      collapsed: shut,
      done: tasks.filter((task) => task.status === "DONE").length,
      total: tasks.length
    });
    if (!shut) lines.push(...tasks);
  }
  return lines;
}
var QUEUE_MAX = 30 * MIN;
var STALE_MAX = 60 * MIN;
var ATTENTION_KINDS = ["failed", "blocked", "stale", "queued"];
function needsAttention(rows, byId, { now, queueMax = QUEUE_MAX, staleMax = STALE_MAX } = {}) {
  const out = [];
  for (const task of rows) {
    if (task.group) continue;
    if (task.status === "BLOCKED") {
      out.push({ task, kind: blockingDep(task, byId) ? "blocked" : "failed", since: task.end });
    } else if (task.status === "IN_PROGRESS") {
      const since = task.updatedAt ?? task.startedAt ?? task.start;
      if (now - since > staleMax) out.push({ task, kind: "stale", since });
    } else if (task.status === "PENDING") {
      if (blockingDep(task, byId)) continue;
      if (Number.isFinite(task.scheduledAt) && task.scheduledAt > now) continue;
      const deps = (task.deps || []).map((id) => byId.get(id)).filter(Boolean);
      const since = Math.max(task.start, Number.isFinite(task.scheduledAt) ? task.scheduledAt : -Infinity, ...deps.map((dep) => dep.end));
      if (now - since > queueMax) out.push({ task, kind: "queued", since });
    }
  }
  const rank = (item) => ATTENTION_KINDS.indexOf(item.kind);
  return out.sort((a, b) => rank(a) - rank(b) || a.since - b.since);
}
var FOLLOW_UP_TYPES = /* @__PURE__ */ new Set(["review", "merge", "doc"]);
function followsUp(task, byId) {
  if (!task.parentId || !byId.has(task.parentId)) return false;
  return FOLLOW_UP_TYPES.has(task.type) || task.type === "code" && (task.iteration || 1) > 1;
}
function stepKind(task, isRoot) {
  if (isRoot) return "work";
  if (task.type === "code") return "fix";
  return task.type;
}
function buildChains(tasks) {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const rootOf = /* @__PURE__ */ new Map();
  const find = (task) => {
    if (rootOf.has(task.id)) return rootOf.get(task.id);
    const seen = /* @__PURE__ */ new Set();
    let cur = task;
    while (followsUp(cur, byId) && !seen.has(cur.id)) {
      seen.add(cur.id);
      cur = byId.get(cur.parentId);
    }
    for (const id of seen) rootOf.set(id, cur.id);
    rootOf.set(task.id, cur.id);
    return cur.id;
  };
  const members = /* @__PURE__ */ new Map();
  for (const task of tasks) {
    const root = find(task);
    if (!members.has(root)) members.set(root, []);
    members.get(root).push(task);
  }
  const rows = [];
  for (const task of tasks) {
    if (rootOf.get(task.id) !== task.id) continue;
    const steps = members.get(task.id).slice().sort((a, b) => a.start - b.start || (a.id === task.id ? -1 : b.id === task.id ? 1 : 0));
    const last = steps[steps.length - 1];
    const own = new Set(steps.map((s) => s.id));
    const deps = [...new Set(steps.flatMap((s) => s.deps || []).filter((d) => !own.has(d)).map((d) => rootOf.get(d) ?? d))].filter((d) => d !== task.id);
    const updates = steps.map((s) => s.updatedAt).filter(Number.isFinite);
    rows.push({
      ...task,
      end: Math.max(...steps.map((s) => s.end)),
      updatedAt: updates.length ? Math.max(...updates) : null,
      status: last.status,
      open: last.open,
      scheduledAt: last.scheduledAt ?? null,
      deps,
      agents: [...new Set(steps.map((s) => s.agent).filter(Boolean))],
      steps: steps.map((s) => ({
        id: s.id,
        kind: stepKind(s, s.id === task.id),
        iteration: s.iteration || 1,
        status: s.status,
        agent: s.agent,
        start: s.start,
        startedAt: s.startedAt ?? null,
        end: s.end,
        open: s.open,
        title: s.title
      }))
    });
  }
  return rows;
}
function chainIndex(chains) {
  const out = /* @__PURE__ */ new Map();
  for (const chain of chains) for (const step of chain.steps || [{ id: chain.id }]) out.set(step.id, chain.id);
  return out;
}
function chainLabel(chain, byId) {
  const steps = chain.steps || [];
  const last = steps[steps.length - 1] || { kind: "work", iteration: 1, status: chain.status };
  const reviews = steps.filter((s) => s.kind === "review").length;
  const tone = chain.status === "BLOCKED" ? blockingDep(chain, byId) ? "warn" : "danger" : "muted";
  return { tone, kind: last.kind, iteration: last.iteration, status: chain.status, reviews, duration: chain.end - (chain.startedAt ?? chain.start) };
}
function buildDays(segments, { minGap = 0 } = {}) {
  if (!segments.length) return [];
  const midnight = (ms) => {
    const d = new Date(ms);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };
  const out = [{ t: segments[0].a, day: midnight(segments[0].a) }];
  for (const s of segments) {
    const next = new Date(midnight(s.a));
    next.setDate(next.getDate() + 1);
    for (let m = next.getTime(); m <= s.b; ) {
      const last = out[out.length - 1];
      if (m - last.t < minGap) out.pop();
      out.push({ t: m, day: m });
      const d = new Date(m);
      d.setDate(d.getDate() + 1);
      m = d.getTime();
    }
  }
  return out;
}

// src/avatars.js
var SERVED = /^\/api\/uploads\/(?:agents|avatars|projects)\/[A-Za-z0-9-]+\.(?:png|jpg|webp|gif)$/;
function pictureUrl(raw) {
  if (typeof raw !== "string" || !SERVED.test(raw)) return null;
  return raw;
}
function agentPictures(agents, modes = /* @__PURE__ */ new Map()) {
  const list = Array.isArray(agents) ? agents : Array.isArray(agents?.agents) ? agents.agents : [];
  const out = /* @__PURE__ */ new Map();
  for (const a of list) {
    if (!a || typeof a.name !== "string" || !a.name) continue;
    const mode = modes.get(a.name) ?? null;
    if (mode !== null && mode !== "image") continue;
    const url = pictureUrl(a.icon_url);
    if (url) out.set(a.name, url);
  }
  return out;
}
function avatarModes(body) {
  const list = Array.isArray(body?.agents) ? body.agents : [];
  const out = /* @__PURE__ */ new Map();
  for (const a of list) if (a && typeof a.name === "string") out.set(a.name, typeof a.avatar === "string" ? a.avatar : null);
  return out;
}

// src/client.js
var h = React.createElement;
var t = createTranslator({ en: en_default, fr: fr_default });
var ROUTE = "/gantt";
var ROW = 52;
var BAR_H = 16;
var RULER = 50;
var DAY_ROW = 22;
var CHAIN_MIN = 12;
var STEP_MIN = 3;
var STEP_ROOM = 9;
var POLL_MS = 3e4;
var AGENTS_UI = "/api/ui/agents";
var AGENTS_API = "/api/agents";
var COLLAPSED_KEY = "timon-gantt.collapsed";
var NOTE_ROOM = 200;
var LABEL_W = { narrow: 220, normal: 460, wide: 540 };
var WHO_W = { narrow: 28, normal: 190, wide: 210 };
var STACK_MAX = 4;
var STATUSES = ["PENDING", "IN_PROGRESS", "DONE", "BLOCKED"];
var SPANS = [
  { id: "5m", hours: 5 / 60 },
  { id: "15m", hours: 15 / 60 },
  { id: "30m", hours: 30 / 60 },
  { id: "1h", hours: 1 },
  { id: "6h", hours: 6 },
  { id: "12h", hours: 12 },
  { id: "24h", hours: 24 },
  { id: "2d", hours: 48 },
  { id: "7d", hours: 168 },
  { id: "30d", hours: 720 },
  { id: "all", hours: 0 }
];
var SCALES = [{ id: "fit", v: 0 }, { id: "tight", v: 60 }, { id: "normal", v: 140 }, { id: "wide", v: 320 }];
var formatters = /* @__PURE__ */ new Map();
function formatter(kind) {
  const locale = getLocale();
  const key = `${locale}|${kind}`;
  if (!formatters.has(key)) {
    const options = {
      when: { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" },
      day: { weekday: "short", day: "numeric", month: "short" },
      date: { day: "numeric", month: "short" },
      time: { hour: "2-digit", minute: "2-digit" }
    }[kind];
    formatters.set(key, new Intl.DateTimeFormat(locale, options));
  }
  return formatters.get(key);
}
function duration(ms) {
  const d = splitDuration(ms);
  if (d.under) return t("duration.under");
  if (d.days !== void 0) return t("duration.days", { days: d.days, hours: d.hours });
  if (d.hours !== void 0) return t("duration.hours", { hours: d.hours, minutes: String(d.minutes).padStart(2, "0") });
  return t("duration.minutes", { minutes: d.minutes });
}
function stepName(kind, iteration, type) {
  if (kind === "work" && (type === "research" || type === "chore")) return t(`step.${type}`);
  return t(`step.${kind}`, { n: iteration });
}
function describe(chain, now) {
  const when = (ms) => formatter("when").format(ms);
  const lines = [chain.title, [t(`status.${chain.status}`), chain.project].filter(Boolean).join(" \xB7 ")];
  const steps = chain.steps || [];
  if (steps.length > 1) {
    lines.push(t("bar.steps"));
    for (const s of steps) {
      lines.push(`  ${t("bar.step", {
        step: stepName(s.kind, s.iteration, chain.type),
        agent: s.agent || "\u2014",
        status: t(`status.${s.status}`),
        duration: duration((s.open ? now : s.end) - (s.startedAt ?? s.start))
      })}`);
    }
  } else if (chain.agent) {
    lines.push(chain.agent);
  }
  lines.push(t("bar.created", { when: when(chain.start) }));
  if (chain.startedAt !== null && chain.startedAt !== void 0) {
    lines.push(t("bar.started", { when: when(chain.startedAt) }));
    lines.push(t("bar.queued", { duration: duration(chain.startedAt - chain.start) }));
  }
  lines.push(chain.open ? t("bar.openSince", { duration: duration(now - chain.start) }) : t("bar.closed", { when: when(chain.end), duration: duration(chain.end - chain.start) }));
  return lines.join("\n");
}
function dateRange(from, to) {
  const f = formatter("date");
  if (typeof f.formatRange === "function") return f.formatRange(from, Math.max(from, to));
  const a = f.format(from);
  const b = f.format(to);
  return a === b ? a : `${a} \u2013 ${b}`;
}
function noteText(note, status) {
  if (!note) return "";
  const parts = [];
  if (note.off === "before") parts.push(t("row.before", { status: t(`status.${note.status}`), range: dateRange(note.from, note.to) }));
  if (note.dep) parts.push(t(status === "BLOCKED" ? "row.blockedBy" : "row.waitingFor", { title: note.dep.title, status: t(`status.${note.dep.status}`) }));
  if (note.off === "after") parts.push(t("row.after", { when: formatter("when").format(note.at) }));
  return parts.join(" \xB7 ");
}
function chainText(label, type) {
  const step = stepName(label.kind, label.iteration, type);
  if (label.status === "DONE") {
    const done = t("chain.done", { duration: duration(label.duration) });
    return label.reviews > 1 ? `${done} \xB7 ${t("chain.reviews", { count: label.reviews })}` : done;
  }
  if (label.status === "IN_PROGRESS") return t("chain.running", { step });
  if (label.status === "BLOCKED") return t("chain.blocked", { step });
  return t("chain.pending", { step });
}
function attentionText(item, byId, now) {
  if (item.kind === "blocked") {
    const dep = blockingDep(item.task, byId);
    if (dep) return t("row.blockedBy", { title: dep.title, status: t(`status.${dep.status}`) });
  }
  return t(`attention.detail.${item.kind}`, { duration: duration(now - item.since) });
}
function readCollapsed() {
  try {
    const list = JSON.parse(window.sessionStorage.getItem(COLLAPSED_KEY) || "[]");
    return new Set(Array.isArray(list) ? list.filter((p) => typeof p === "string") : []);
  } catch {
    return /* @__PURE__ */ new Set();
  }
}
function saveCollapsed(set) {
  try {
    window.sessionStorage.setItem(COLLAPSED_KEY, JSON.stringify([...set]));
  } catch {
  }
}
var unique = (rows, key) => [...new Set(rows.map((r) => r[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b));
var SURFACE = "hsl(var(--card, var(--background)))";
var css = `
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
`;
function Avatar({ name, src, small = false, extra = "" }) {
  const [failed, setFailed] = React.useState("");
  const picture = src && failed !== src ? src : "";
  return h(
    "span",
    { className: `gt-av${small ? " sm" : ""}${picture ? " pic" : ""}${extra ? ` ${extra}` : ""}`, "aria-hidden": true },
    picture ? h("img", { src: picture, alt: "", loading: "lazy", decoding: "async", draggable: false, referrerPolicy: "no-referrer", onError: () => setFailed(picture) }) : initials(name)
  );
}
var avatar = (name, src, small = false, extra = "") => h(Avatar, { name, src, small, extra });
var Chevron = ({ shut }) => h(
  "svg",
  { className: `gt-chev${shut ? " shut" : ""}`, viewBox: "0 0 12 12", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
  h("path", { d: "M3 4.5 6 7.5 9 4.5" })
);
function groupLabel(group, onToggle, tone) {
  const name = group.project || t("group.none");
  const progress = t("group.progress", { done: group.done, total: group.total });
  const pct = group.total ? Math.round(group.done / group.total * 100) : 0;
  return h(
    "div",
    { key: group.id, className: `gt-label gt-group ${toneClass(tone)}`, title: `${name} \xB7 ${progress}` },
    h(
      "button",
      {
        type: "button",
        "aria-expanded": !group.collapsed,
        onClick: () => onToggle(group.project),
        "aria-label": t(group.collapsed ? "group.expand" : "group.collapse", { project: name, progress })
      },
      h(Chevron, { shut: group.collapsed }),
      h("span", { className: "gt-gname" }, name),
      h(
        "span",
        { className: "gt-progress", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": group.total, "aria-valuenow": group.done, "aria-label": progress },
        h("div", { style: { width: `${pct}%` } })
      ),
      h("span", { className: "gt-gcount" }, progress)
    )
  );
}
var AlertIcon = () => h(
  "svg",
  { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", "aria-hidden": true },
  h("circle", { cx: 8, cy: 8, r: 6.25 }),
  h("path", { d: "M8 4.9v3.6M8 10.9v.1" })
);
var FilterIcon = () => h(
  "svg",
  { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", "aria-hidden": true },
  h("path", { d: "M2.5 4.5h11M2.5 8h11M2.5 11.5h11" }),
  h("circle", { cx: 5.5, cy: 4.5, r: 1.5, fill: "currentColor" }),
  h("circle", { cx: 10.5, cy: 8, r: 1.5, fill: "currentColor" }),
  h("circle", { cx: 7, cy: 11.5, r: 1.5, fill: "currentColor" })
);
var GanttIcon = ({ className }) => h(
  "svg",
  { className, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true },
  h("path", { d: "M4 5v14" }),
  h("rect", { x: 7, y: 5, width: 8, height: 3.5, rx: 1 }),
  h("rect", { x: 10, y: 10.5, width: 9, height: 3.5, rx: 1 }),
  h("rect", { x: 7, y: 16, width: 6, height: 3, rx: 1 })
);
var swatch = (status) => h("i", { className: `gt-sw gt-env st-${status} ${toneClass(NO_PROJECT)}`, style: { position: "static" }, "aria-hidden": true });
function Page({ ctx }) {
  const [data, setData] = React.useState(null);
  const [error, setError] = React.useState("");
  const [span, setSpan] = React.useState("24h");
  const [project, setProject] = React.useState("");
  const [pickedAgent, setAgent] = React.useState("");
  const [statuses, setStatuses] = React.useState(() => new Set(STATUSES));
  const [hideMirror, setHideMirror] = React.useState(true);
  const [compress, setCompress] = React.useState(true);
  const [showArrows, setShowArrows] = React.useState(false);
  const [zoom, setZoom] = React.useState(0);
  const [box, setBox] = React.useState(null);
  const [size, setSize] = React.useState({ vw: 1e3, labelW: LABEL_W.normal, whoW: WHO_W.normal });
  const scrolledFor = React.useRef("");
  const requestId = React.useRef(0);
  const [focusId, setFocusId] = React.useState("");
  const [collapsed, setCollapsed] = React.useState(readCollapsed);
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const filtersRef = React.useRef(null);
  const load = React.useCallback(async () => {
    const mine = ++requestId.current;
    try {
      const res = await ctx.api(`/tasks${hideMirror ? "" : "?mirror=1"}`, { cache: "no-store" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.detail || body?.error || `HTTP ${res.status}`);
      if (mine !== requestId.current) return;
      setData(body);
      setError("");
    } catch (e) {
      if (mine === requestId.current) setError(String(e?.message || e));
    }
  }, [ctx, hideMirror]);
  const [pictures, setPictures] = React.useState(() => /* @__PURE__ */ new Map());
  React.useEffect(() => {
    let live = true;
    const json = (call) => Promise.resolve().then(call).then((res) => res?.ok ? res.json() : null).catch(() => null);
    const read = (path) => json(() => fetch(path, { credentials: "same-origin", cache: "no-store" }));
    Promise.all([
      // The web interface serves the agent list under /api/ui; the daemon's own address is the fallback.
      read(AGENTS_UI).then((body) => body ?? read(AGENTS_API)),
      json(() => ctx.api("/agents", { cache: "no-store" }))
    ]).then(([agents2, modes]) => {
      if (live) setPictures(agentPictures(agents2, avatarModes(modes)));
    });
    return () => {
      live = false;
    };
  }, [ctx]);
  React.useEffect(() => {
    load();
    const poll = () => {
      if (document.visibilityState !== "hidden") load();
    };
    const timer = setInterval(poll, POLL_MS);
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [load]);
  React.useEffect(() => {
    if (!filtersOpen) return void 0;
    const outside = (e) => {
      if (filtersRef.current && !filtersRef.current.contains(e.target)) setFiltersOpen(false);
    };
    const escape = (e) => {
      if (e.key === "Escape") {
        setFiltersOpen(false);
        filtersRef.current?.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [filtersOpen]);
  React.useEffect(() => {
    if (!box) return void 0;
    const measure = () => {
      const narrow = window.matchMedia?.("(max-width:760px)").matches;
      const wide = window.matchMedia?.("(min-width:1280px)").matches;
      const pick = (w) => narrow ? w.narrow : wide ? w.wide : w.normal;
      setSize({ vw: box.clientWidth || 1e3, labelW: pick(LABEL_W), whoW: pick(WHO_W) });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return void 0;
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [box]);
  const all = React.useMemo(() => data?.tasks || [], [data]);
  const chains = React.useMemo(() => buildChains(all), [all]);
  const chainOf = React.useMemo(() => chainIndex(chains), [chains]);
  const colors = React.useMemo(() => assignColors(unique(all, "project")), [all]);
  const toneOf = (projectName) => colors.get(projectName) || NO_PROJECT;
  const agents = React.useMemo(() => unique(project ? all.filter((task) => task.project === project) : all, "agent"), [all, project]);
  const agent = agents.includes(pickedAgent) ? pickedAgent : "";
  const now = data?.now || Date.now();
  const spanHours = SPANS.find((s) => s.id === span)?.hours || 0;
  const from = spanHours ? now - spanHours * HOUR : null;
  const byId = React.useMemo(() => new Map(all.map((task) => [task.id, task])), [all]);
  const chainById = React.useMemo(() => new Map(chains.map((c) => [c.id, c])), [chains]);
  const view = React.useMemo(() => {
    const keep = (c) => statuses.has(c.status) && (!project || c.project === project) && (!agent || (c.agents || []).includes(agent));
    return selectRows(chains, { from, now, keep });
  }, [chains, from, project, agent, statuses, now]);
  const drawn = React.useMemo(() => view.filter((c) => !c.off), [view]);
  const lines = React.useMemo(() => groupRows(view, collapsed), [view, collapsed]);
  const shown = React.useMemo(() => lines.filter((line) => !line.group), [lines]);
  const attention = React.useMemo(() => {
    const inView = new Set(view.map((c) => c.id));
    const tasks = all.filter((task) => inView.has(chainOf.get(task.id)));
    const seen = /* @__PURE__ */ new Set();
    return needsAttention(tasks, byId, { now }).map((item) => ({ ...item, chain: chainById.get(chainOf.get(item.task.id)) })).filter((item) => item.chain && !seen.has(item.chain.id) && seen.add(item.chain.id));
  }, [view, all, chainOf, chainById, byId, now]);
  const [jumpTo, setJumpTo] = React.useState(null);
  const jump = (chain) => {
    const key = chain.project || "";
    if (collapsed.has(key)) toggleGroup(key);
    setFocusId(chain.id);
    setJumpTo({ id: chain.id });
  };
  React.useEffect(() => {
    if (!jumpTo || !box) return;
    const el = box.querySelector(`[data-task="${CSS.escape(jumpTo.id)}"]`);
    el?.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
    el?.focus({ preventScroll: true });
    setJumpTo(null);
  }, [jumpTo, box, lines]);
  const toggleGroup = (p) => setCollapsed((prev) => {
    const next = new Set(prev);
    next.has(p) ? next.delete(p) : next.add(p);
    saveCollapsed(next);
    return next;
  });
  const t0 = spanHours ? from : Math.min(now - HOUR, ...drawn.map((c) => c.start));
  const pad = spanHours ? Math.min(10 * MIN, spanHours * HOUR * 0.03) : 10 * MIN;
  const end = now + pad * 1.5;
  const rawSegments = React.useMemo(
    () => buildSegments(drawn, { now, t0, end, pad, compress }),
    [drawn, now, t0, end, pad, compress]
  );
  const pxPerHour = zoom || fitPxPerHour(rawSegments, size.vw - size.labelW);
  const { segments, width, x } = layout(rawSegments, pxPerHour);
  const breaks = buildBreaks(segments, x, drawn);
  const ticks = buildTicks(segments, pxPerHour).filter((k) => !k.isDay && Math.abs(x(k.t) - x(now)) > 36);
  const dayLines = buildTicks(segments, pxPerHour).filter((k) => k.isDay);
  const days = buildDays(segments, { minGap: 110 / pxPerHour * HOUR });
  const nights = buildNights(segments);
  const arrows = showArrows ? buildArrows(lines, x, { row: ROW, barHalf: BAR_H / 2 }) : [];
  const axisKey = `${span}|${zoom}|${compress}|${hideMirror}`;
  React.useEffect(() => {
    if (!box) {
      scrolledFor.current = "";
      return;
    }
    if (!data || scrolledFor.current === axisKey) return;
    box.scrollLeft = box.scrollWidth;
    scrolledFor.current = axisKey;
  }, [box, data, axisKey]);
  const toggleStatus = (s) => setStatuses((prev) => {
    const next = new Set(prev);
    next.has(s) ? next.delete(s) : next.add(s);
    return next;
  });
  const activeFilters = (project ? 1 : 0) + (agent ? 1 : 0) + (statuses.size < STATUSES.length ? 1 : 0) + (hideMirror ? 0 : 1);
  const bodyH = Math.max(lines.length, 1) * ROW;
  const rovingId = shown.some((c) => c.id === focusId) ? focusId : shown[0]?.id;
  const moveFocus = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity }[e.key];
    if (step === void 0) return;
    e.preventDefault();
    const at = shown.findIndex((c) => c.id === e.currentTarget.dataset.task);
    const next = shown[Math.min(shown.length - 1, Math.max(0, step === Infinity ? shown.length - 1 : step === -Infinity ? 0 : at + step))];
    if (!next) return;
    box?.querySelector(`[data-task="${CSS.escape(next.id)}"]`)?.focus();
  };
  const staleError = error && data;
  const truncated = (data?.truncated || []).map((s) => t(`status.${s}`)).join(", ");
  const rowLabel = (c) => {
    const team = (c.agents && c.agents.length ? c.agents : [c.agent]).filter(Boolean);
    const steps = c.steps || [];
    const current = c.open && steps.length ? steps[steps.length - 1].agent : null;
    const drawn2 = team.slice(0, STACK_MAX);
    return h(
      "div",
      { key: c.id, className: "gt-label", title: [c.title, team.join(", "), c.project].filter(Boolean).join(" \xB7 ") },
      h("span", { className: "gt-ltitle" }, c.title),
      h(
        "span",
        { className: "gt-who" },
        drawn2.length ? h(
          "span",
          { className: "gt-stack" },
          drawn2.map((a) => h(React.Fragment, { key: a }, avatar(a, pictures.get(a), false, a === current ? "now" : ""))),
          team.length > STACK_MAX ? h("span", { className: "gt-more" }, `+${team.length - STACK_MAX}`) : null
        ) : null,
        h("span", { className: "gt-name" }, c.agent || "")
      )
    );
  };
  const chainBar = (c, i) => {
    const dep = noteText(rowNote(c, chainById), c.status);
    const label = chainLabel(c, chainById);
    const said = dep || chainText(label, c.type);
    const text = `${said}
${describe(c, now)}`;
    const focus = {
      role: "img",
      tabIndex: c.id === rovingId ? 0 : -1,
      "data-task": c.id,
      onFocus: () => setFocusId(c.id),
      onKeyDown: moveFocus,
      "aria-label": text.replace(/\n/g, ". "),
      title: text
    };
    const toneOfText = label.tone !== "muted" ? label.tone : c.status === "IN_PROGRESS" ? "run" : "muted";
    if (c.off) {
      const side = c.off === "before" ? { left: x(segments[0].a) + 6 } : { right: 8, justifyContent: "flex-end" };
      const off = c.off === "before" ? `\u2039 ${dep}` : `${dep} \u203A`;
      return h("div", { key: c.id, className: `gt-off tone-${label.tone}`, ...focus, style: { top: i * ROW, ...side } }, h("span", null, off));
    }
    const tone = toneClass(toneOf(c.project));
    const left = x(Math.max(c.startedAt ?? c.start, t0));
    const top = i * ROW + (ROW - BAR_H) / 2;
    const queueLeft = x(Math.max(c.start, t0));
    const right = Math.max(left + CHAIN_MIN, x(c.end));
    const place = right + NOTE_ROOM <= width ? { left: right + 10 } : queueLeft >= NOTE_ROOM ? { right: width - queueLeft + 10, justifyContent: "flex-end" } : { left: queueLeft + 4, zIndex: 3, height: "auto", top: top + BAR_H + 2, padding: "0 4px", borderRadius: 4, background: "hsl(var(--background) / .85)" };
    return h(
      React.Fragment,
      { key: c.id },
      c.startedAt !== null && c.startedAt !== void 0 && left - queueLeft > 1 ? h("div", { className: `gt-queue ${tone}`, style: { left: queueLeft, width: left - queueLeft, top: top + BAR_H / 2 - 1 }, "aria-hidden": true }) : null,
      h(
        "div",
        { className: `gt-env st-${c.status} ${tone}`, ...focus, style: { left, width: right - left, top } },
        // Too narrow for its steps: one block, so a short chain does not look like a bar code.
        (right - left < (c.steps || []).length * STEP_ROOM ? [{ id: `${c.id}:all`, kind: "work", status: c.status, start: c.startedAt ?? c.start, end: c.end }] : c.steps || []).map((s) => {
          const a = Math.max(0, x(Math.max(s.startedAt ?? s.start, t0)) - left);
          const b = Math.min(right - left, Math.max(a + STEP_MIN, x(Math.max(s.end, t0)) - left));
          return h("i", { key: s.id, className: `gt-step k-${s.kind} st-${s.status}`, style: { left: a, width: Math.max(1, b - a - 1) } });
        })
      ),
      h("div", { className: `gt-off tone-${toneOfText}`, "aria-hidden": true, title: text, style: { top: i * ROW, ...place } }, h("span", null, said))
    );
  };
  const filters = h(
    "details",
    {
      className: "gt-filters",
      ref: filtersRef,
      open: filtersOpen,
      onToggle: (e) => setFiltersOpen(e.currentTarget.open)
    },
    h("summary", { className: "gt-ctl" }, FilterIcon(), t("filters.filters"), activeFilters ? h("span", { className: "gt-badge" }, activeFilters) : null),
    h(
      "div",
      { className: "gt-pop" },
      h(
        "div",
        null,
        h("h3", null, t("filters.filters")),
        h(
          "div",
          { className: "gt-row" },
          h(
            "select",
            { className: "gt-ctl", value: project, onChange: (e) => {
              setProject(e.target.value);
              setAgent("");
            }, "aria-label": t("filters.project") },
            h("option", { value: "" }, t("filters.allProjects")),
            unique(all, "project").map((p) => h("option", { key: p, value: p }, p))
          ),
          h(
            "select",
            { className: "gt-ctl", value: agent, onChange: (e) => setAgent(e.target.value), "aria-label": t("filters.agent") },
            h("option", { value: "" }, t("filters.allAgents")),
            agents.map((a) => h("option", { key: a, value: a }, a))
          )
        )
      ),
      h(
        "div",
        { role: "group", "aria-label": t("filters.statuses") },
        h("h3", null, t("filters.statuses")),
        h("div", { className: "gt-row" }, STATUSES.map((s) => h(
          "label",
          { key: s, className: `gt-pill${statuses.has(s) ? "" : " off"}` },
          h("input", { type: "checkbox", checked: statuses.has(s), onChange: () => toggleStatus(s) }),
          swatch(s),
          t(`status.${s}`)
        )))
      ),
      agents.length ? h(
        "div",
        { role: "group", "aria-label": t("filters.agents") },
        h("h3", null, t("filters.agents")),
        h("div", { className: "gt-row" }, agents.map((a) => h("button", {
          key: a,
          type: "button",
          className: "gt-chip",
          "aria-pressed": agent === a,
          onClick: () => setAgent(agent === a ? "" : a),
          title: agent === a ? t("legend.showAll") : t("legend.filterOn", { agent: a })
        }, avatar(a, pictures.get(a), true), a)))
      ) : null,
      h(
        "div",
        null,
        h("h3", null, t("filters.options")),
        h(
          "div",
          { className: "gt-row", style: { gap: "10px 20px" } },
          h("label", { className: "gt-check" }, h("input", { type: "checkbox", checked: compress, onChange: (e) => setCompress(e.target.checked) }), t("filters.compress")),
          h("label", { className: "gt-check" }, h("input", { type: "checkbox", checked: showArrows, onChange: (e) => setShowArrows(e.target.checked) }), t("filters.arrows")),
          h("label", { className: "gt-check" }, h("input", { type: "checkbox", checked: hideMirror, onChange: (e) => setHideMirror(e.target.checked) }), t("filters.hideMirrors"))
        )
      )
    )
  );
  return h(
    "div",
    { className: "gt-wrap" },
    h("style", null, css),
    h(
      "div",
      { className: "gt-top" },
      h("h1", null, t("title")),
      h(
        "select",
        { className: "gt-ctl", value: span, onChange: (e) => setSpan(e.target.value), "aria-label": t("filters.period") },
        SPANS.map((s) => h("option", { key: s.id, value: s.id }, t(`span.${s.id}`)))
      ),
      h(
        "select",
        { className: "gt-ctl", value: zoom, onChange: (e) => setZoom(Number(e.target.value)), "aria-label": t("filters.scale") },
        SCALES.map((s) => h("option", { key: s.id, value: s.v }, t("filters.scaleOption", { name: t(`scale.${s.id}`) })))
      ),
      filters,
      h("button", { type: "button", className: "gt-ctl gt-btn", onClick: load }, t("filters.refresh"))
    ),
    data?.truncated?.length ? h("div", { className: "gt-banner", role: "status" }, t("table.truncated", { limit: 1e3, statuses: truncated })) : null,
    staleError ? h("div", { className: "gt-banner", role: "status" }, t("table.staleError", { message: error })) : null,
    data && view.length && attention.length ? h(
      "section",
      { className: "gt-attn", "aria-labelledby": "gt-attn-title" },
      h("h2", { id: "gt-attn-title" }, t("attention.title", { count: attention.length })),
      h("ul", null, attention.map((item) => h(
        "li",
        { key: item.chain.id },
        h(
          "button",
          { type: "button", onClick: () => jump(item.chain), title: t("attention.show", { title: item.chain.title }) },
          avatar(item.task.agent || "", pictures.get(item.task.agent)),
          h(
            "span",
            { className: "gt-atext" },
            h("b", null, item.chain.title),
            h("small", null, [item.task.agent, item.chain.project].filter(Boolean).join(" \xB7 "))
          ),
          h(
            "span",
            { className: `gt-kind ${item.kind}` },
            AlertIcon(),
            h("span", null, `${t(`attention.kind.${item.kind}`)} \xB7 ${attentionText(item, byId, now)}`)
          )
        )
      )))
    ) : null,
    !data && error ? h("div", { className: "gt-empty", role: "alert" }, t("table.error", { message: error })) : !data ? h("div", { className: "gt-empty" }, t("table.loading")) : !view.length ? h("div", { className: "gt-empty" }, t("table.empty")) : h(
      "div",
      { className: "gt-box", ref: setBox, style: { "--gt-label": `${size.labelW}px`, "--gt-who": `${size.whoW}px` } },
      h(
        "div",
        { className: "gt-inner" },
        h(
          "div",
          { className: "gt-labels" },
          h("div", { className: "gt-head" }, h("span", null, t("table.task")), h("span", null, t("table.agent"))),
          lines.map((line) => line.group ? groupLabel(line, toggleGroup, toneOf(line.project)) : rowLabel(line))
        ),
        h(
          "div",
          { className: "gt-canvas", style: { width } },
          h(
            "div",
            { className: "gt-ruler" },
            days.map((d, n) => h("div", { key: `d${d.t}`, className: `gt-day${n === 0 && d.t === segments[0].a ? " first" : ""}`, style: { left: x(d.t) } }, formatter("day").format(d.day))),
            ticks.map((k) => h("div", { key: k.t, className: "gt-tick", style: { left: x(k.t) } }, formatter("time").format(k.t))),
            h("div", { className: "gt-nowtag", style: { left: x(now) }, title: t("table.now") }, formatter("time").format(now))
          ),
          nights.map((n) => h("div", { key: `n${n.from}`, className: "gt-night", style: { left: x(n.from), width: x(n.to) - x(n.from) } })),
          ticks.map((k) => h("div", { key: `g${k.t}`, className: "gt-grid", style: { left: x(k.t) } })),
          dayLines.map((k) => h("div", { key: `gd${k.t}`, className: "gt-grid day", style: { left: x(k.t) } })),
          breaks.map((b) => h(
            "div",
            { key: `b${b.left}`, className: "gt-break", style: { left: b.left, width: b.width }, title: t(b.busy ? "break.titleBusy" : "break.title", { idle: duration(b.idle) }) },
            h("span", null, t("break.label", { idle: duration(b.idle) }))
          )),
          h(
            "div",
            { className: "gt-rows", style: { height: bodyH } },
            lines.map((line, i) => h("div", { key: `r${line.id}`, className: `gt-rowbg${line.group ? " gt-grouprow" : ""}`, style: { top: i * ROW } })),
            arrows.length ? h(
              "svg",
              { className: "gt-arrows", width, height: bodyH, "aria-hidden": true },
              h("defs", null, h("marker", { id: "gt-head", viewBox: "0 0 8 8", refX: 7, refY: 4, markerWidth: 6, markerHeight: 6, orient: "auto" }, h("path", { d: "M0 0 8 4 0 8Z" }))),
              arrows.map((a) => h("path", { key: a.key, d: a.d, fill: "none", strokeWidth: 1, opacity: 0.6, markerEnd: "url(#gt-head)" }))
            ) : null,
            lines.map((line, i) => line.group ? null : chainBar(line, i)),
            h("div", { className: "gt-now", style: { left: x(now) }, title: t("table.now") })
          )
        )
      )
    ),
    h(
      "div",
      { className: "gt-foot" },
      h(
        "div",
        { className: "gt-legend", role: "group", "aria-label": t("legend.bars") },
        STATUSES.slice().reverse().map((s) => h("span", { key: s }, swatch(s), t(`status.${s}`))),
        h("span", { className: "gt-count" }, t("legend.count", { count: view.length }))
      ),
      h("p", { className: "gt-note" }, t("note"))
    )
  );
}
function apply(ctx) {
  const off = [
    ctx.slots.register({ slot: "nav.item", key: ROUTE }, () => h(NavLink, { href: ROUTE, label: t("nav"), icon: GanttIcon })),
    ctx.slots.register({ slot: "page", key: ROUTE }, () => h(Page, { ctx }))
  ];
  return () => off.forEach((dispose) => {
    try {
      typeof dispose === "function" ? dispose() : dispose?.dispose?.();
    } catch {
    }
  });
}
export {
  apply
};
