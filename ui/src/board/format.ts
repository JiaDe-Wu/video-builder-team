/**
 * Words, tones and number formats every part of the board shares. Pure: no React, no DOM.
 *
 * A tone is a meaning, not a colour: styles.ts maps each to a colour per host mode (kiro-dark /
 * kiro-light), so the same word always has the same colour and every colour has a word next to it.
 */
import type { AttemptKind, Expert, Lane, LaneStatus, MediaItem, Phase, RunDetail, RunStatus, TeamEventKind, TestCase } from '../types'

export const BASE = '/api/apps/video-builder-team'
export const POLL_MS = 2000
const enc = encodeURIComponent

export const paths = {
  board: (run?: string | null) => `${BASE}/board${run ? `?run=${enc(run)}` : ''}`,
  runs: () => `${BASE}/runs`,
  stop: (run: string) => `${BASE}/runs/${enc(run)}/stop`,
  role: (run: string, role: string) => `${BASE}/runs/${enc(run)}/roles/${enc(role)}`,
  file: (run: string, role: string, path: string, view: 'content' | 'diff') =>
    `${BASE}/runs/${enc(run)}/roles/${enc(role)}/file?path=${enc(path)}&view=${view}`,
  retry: (run: string) => `${BASE}/runs/${enc(run)}/retry`,
  gate: (run: string) => `${BASE}/runs/${enc(run)}/gate`,
  open: (run: string) => `${BASE}/runs/${enc(run)}/open`,
  route: () => `${BASE}/route`,
  cleanup: () => `${BASE}/sessions/cleanup`,
  signoff: (run: string) => `${BASE}/runs/${enc(run)}/signoff`,
  hide: (run: string) => `${BASE}/runs/${enc(run)}/hide`,
  events: (run: string) => `${BASE}/runs/${enc(run)}/events`,
  /** a video or still of the run (run.media): the file's own bytes; `v` (its mtime) only makes a new render a new URL */
  media: (run: string, path: string, v?: number, role?: string | null) =>
    `${BASE}/runs/${enc(run)}/media?path=${enc(path)}${role ? `&role=${enc(role)}` : ''}${v ? `&v=${Math.round(v)}` : ''}`,
  /** a cut's poster frame (the backend picks one and caches it until the cut is written again) */
  poster: (run: string, path: string, v?: number) => `${BASE}/runs/${enc(run)}/poster?path=${enc(path)}${v ? `&v=${Math.round(v)}` : ''}`,
  samples: () => `${BASE}/samples`,
  styles: () => `${BASE}/styles`,
  style: (id: string, what: 'poster' | 'video' = 'poster') => `${BASE}/styles/${enc(id)}/file?what=${what}`,
  sample: (id: string, what: 'poster' | 'still' | 'video', i = 0) => `${BASE}/samples/${enc(id)}/media?what=${what}${what === 'still' ? `&i=${i}` : ''}`,
  /** a run that split at a gate, asked for through itself or any of its branches: the family side by side */
  branches: (run: string) => `${BASE}/runs/${enc(run)}/branches`,
  /** Asset library: the asset list, filtered (empty filters are left out) */
  libAssets: (q: { type?: string; status?: string; world?: string; q?: string; offset?: number; limit?: number } = {}) => {
    const s = new URLSearchParams()
    for (const k of ['type', 'status', 'world', 'q', 'offset', 'limit'] as const) {
      const v = q[k]
      if (v !== undefined && v !== '' && !(k === 'offset' && v === 0)) s.set(k, String(v))
    }
    const qs = s.toString()
    return `${BASE}/library/assets${qs ? `?${qs}` : ''}`
  },
  libThumb: (id: string) => `${BASE}/library/assets/${enc(id)}/thumb`,
  libFile: (id: string) => `${BASE}/library/assets/${enc(id)}/file`,
  libReview: () => `${BASE}/library/assets/review`,
  libComponents: () => `${BASE}/library/components`,
  libCard: (name: string) => `${BASE}/library/components/${enc(name)}/card`,
  libPreview: (name: string) => `${BASE}/library/components/${enc(name)}/preview`,
  libForms: () => `${BASE}/library/forms`,
  libStats: () => `${BASE}/library/stats`,
  libPrefs: () => `${BASE}/library/preferences`,
}

/** A tool node: the app runs its command in the run's worktree, no agent (its rounds are kind `tool`, or a re-run after
 * one that did not run through). */
export const isToolLane = (l: Pick<Lane, 'kinds' | 'agent'>) => !l.agent && l.kinds.includes('tool')

/** A fan-out template's title without its placeholder ("Rough {item}" → "Rough", "Direction ({item.name})" → "Direction"). */
export const templateTitle = (t: string) => t.replace(/[（(]\s*\{[^}]*\}\s*[）)]/g, '').replace(/\{[^}]*\}/g, '').trim() || t

export type Tone = 'run' | 'fix' | 'ok' | 'done' | 'queue' | 'warn' | 'approve' | 'bad' | 'idle' | 'handoff' | 'info'

export interface StatusMeta {
  label: string
  tone: Tone
  icon: string
  /** One line for a person who does not know the word. */
  hint: string
}

export const LANE_META: Record<LaneStatus, StatusMeta> = {
  waiting: { label: 'Waiting', tone: 'idle', icon: '⏳', hint: 'Upstream has not merged yet; it cannot start' },
  queued: { label: 'Queued', tone: 'queue', icon: '⏸', hint: 'Dispatched, not started: KiroCrew has not started it yet, or a tool is waiting for another tool to finish (one runs at a time)' },
  running: { label: 'Running', tone: 'run', icon: '●', hint: 'The agent is working' },
  stalled: { label: 'Stuck', tone: 'warn', icon: '⚠', hint: 'KiroCrew marked it as stuck' },
  awaiting_approval: { label: 'Awaiting your approval', tone: 'approve', icon: '✋', hint: 'A tool call is waiting for your approval' },
  done: { label: 'Done · to merge', tone: 'done', icon: '✓', hint: 'The agent is finished; its branch is not merged into the run branch yet' },
  merged: { label: 'Merged', tone: 'ok', icon: '✔', hint: 'Its branch is merged into the run branch' },
  fixing: { label: 'Fixing', tone: 'fix', icon: '↻', hint: 'Sent back after a check failed; being fixed' },
  failed: { label: 'Failed', tone: 'bad', icon: '✕', hint: 'This role failed' },
  skipped: { label: 'Skipped', tone: 'idle', icon: '–', hint: 'Sitting this run out: not added, or the approved division of work leaves it out (the reason is on its card)' },
  expanded: { label: 'Split', tone: 'ok', icon: '⑂', hint: 'Split into several paths by the list upstream wrote, each path a node; it is done only when all paths are done' },
}

export const RUN_META: Record<RunStatus, { label: string; tone: Tone; active: boolean }> = {
  starting: { label: 'Starting', tone: 'run', active: true },
  running: { label: 'Running', tone: 'run', active: true },
  fixing: { label: 'Fixing', tone: 'fix', active: true },
  reviewing: { label: 'In review', tone: 'run', active: true },
  gating: { label: 'Awaiting your approval', tone: 'approve', active: true },
  done: { label: 'Done', tone: 'ok', active: false },
  failed: { label: 'Failed', tone: 'bad', active: false },
  stopped: { label: 'Stopped', tone: 'idle', active: false },
  branched: { label: 'Branched', tone: 'handoff', active: false },
}

export const EVENT_META: Record<TeamEventKind, { icon: string; label: string; tone: Tone }> = {
  run: { icon: '🏁', label: 'Run', tone: 'info' },
  handoff: { icon: '📨', label: 'Handoff', tone: 'handoff' },
  spawned: { icon: '▶️', label: 'Started', tone: 'run' },
  tool: { icon: '🔧', label: 'Tool', tone: 'idle' },
  committed: { icon: '📝', label: 'Commit', tone: 'info' },
  merged: { icon: '⤵️', label: 'Merged', tone: 'ok' },
  conflict: { icon: '⚡', label: 'Conflict', tone: 'bad' },
  tests: { icon: '🧪', label: 'Checks', tone: 'info' },
  bounce: { icon: '↩️', label: 'Sent back', tone: 'bad' },
  violation: { icon: '🚫', label: 'Out-of-scope change', tone: 'bad' },
  done: { icon: '✅', label: 'Done', tone: 'ok' },
  failed: { icon: '❌', label: 'Failed', tone: 'bad' },
  review: { icon: '🔍', label: 'Review', tone: 'info' },
  ownership: { icon: '🧭', label: 'Assignment', tone: 'info' },
  skipped: { icon: '–', label: 'Skipped', tone: 'idle' },
  gate: { icon: '✋', label: 'Waiting for approval', tone: 'approve' },
  approved: { icon: '👍', label: 'Approved', tone: 'ok' },
  deployed: { icon: '🚀', label: 'Deployed', tone: 'ok' },
  standards: { icon: '📚', label: 'Standards matched', tone: 'info' },
  signoff: { icon: '✍️', label: 'Signed off', tone: 'approve' },
  plan: { icon: '🗂️', label: 'Division of work', tone: 'handoff' },
  member: { icon: '⏸', label: 'Missing member', tone: 'warn' },
  talk: { icon: '💬', label: 'Discussion', tone: 'approve' },
  warn: { icon: '⏰', label: 'Reminder', tone: 'warn' },
  fanout: { icon: '⑂', label: 'Fan-out', tone: 'handoff' },
}

/** What one round of a role was (Lane.kinds, OutputAttempt.kind). */
export const ATTEMPT_KIND_LABEL: Record<AttemptKind, string> = {
  work: 'Start',
  fix: 'Fix',
  conflict: 'Resolve conflict',
  review: 'Fix per review',
  revise: 'Fix per comment',
  discuss: 'Discuss',
  tool: 'Tool',
}

export const attemptKindLabel = (kind: string): string => ATTEMPT_KIND_LABEL[kind as AttemptKind] ?? kind

export const CASE_META: Record<TestCase['status'], { label: string; glyph: string }> = {
  pass: { label: 'Pass', glyph: '✓' },
  fail: { label: 'Fail', glyph: '✕' },
  skip: { label: 'Skip', glyph: '–' },
}

/** The meaning of a lane's status: a role that writes nothing (the reviewer) has nothing to merge, so
 * for it `done` is the end (Done), not Done · to merge. */
export function laneMeta(lane: Pick<Lane, 'status' | 'writable'>): StatusMeta {
  if (lane.status === 'done' && lane.writable.length === 0) return { label: 'Done', tone: 'ok', icon: '✔', hint: 'It only reads and writes nothing; when it is done, it is finished' }
  // a status this page does not know yet (a newer backend) is shown as is, never a crash
  return LANE_META[lane.status] ?? { label: String(lane.status), tone: 'idle', icon: '•', hint: '' }
}

export function caseMeta(status: string): { label: string; glyph: string } {
  return CASE_META[status as TestCase['status']] ?? { label: status, glyph: '?' }
}

export function runMeta(status: string): { label: string; tone: Tone; active: boolean } {
  return RUN_META[status as RunStatus] ?? { label: status, tone: 'idle', active: false }
}

/** Nothing more will happen to this lane in this run. */
export const isFinal = (lane: Pick<Lane, 'status' | 'writable'>) => lane.status === 'merged' || (lane.status === 'done' && lane.writable.length === 0)

/** The phases a run is drawn in: its team file's, in order (the team graph's bands, the phase filter, the Progress card). */
export const phasesOf = (run?: Pick<RunDetail, 'phases'> | null): ReadonlyArray<Phase> => run?.phases ?? []

/** An agent of this role is alive in KiroCrew right now. */
export const LIVE: ReadonlySet<LaneStatus> = new Set<LaneStatus>(['running', 'fixing', 'stalled', 'awaiting_approval'])
/** …and making progress (these glow; stalled and awaiting-approval get their own loud look). */
export const WORKING: ReadonlySet<LaneStatus> = new Set<LaneStatus>(['running', 'fixing'])
/** Finished its part. */
export const FINISHED: ReadonlySet<LaneStatus> = new Set<LaneStatus>(['done', 'merged'])

export const isRunActive = (s: RunStatus) => RUN_META[s]?.active ?? false

/** 0:05, 25:00, 1:02:03 */
export function fmtClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(r).padStart(2, '0')}`
}

/** 45 s, 23 min, 1 h 5 min */
export function fmtSpan(sec: number): string {
  const s = Math.max(0, Math.round(sec))
  if (s < 60) return `${s} s`
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  const mm = m % 60
  return mm ? `${h} h ${mm} min` : `${h} h`
}

export function fmtAgo(delta: number): string {
  const s = Math.max(0, Math.round(delta))
  if (s < 5) return 'just now'
  if (s < 60) return `${s} s ago`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} h ago`
  return `${Math.floor(h / 24)} d ago`
}

/** An epoch time in seconds (a millisecond one is taken as such): 11-01 14:05, local time. */
export function fmtStamp(t: number): string {
  const d = new Date((t > 1e12 ? t : t * 1000))
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/** 820 B, 36 KB, 12.4 MB */
export function fmtBytes(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '—'
  if (n < 1024) return `${Math.round(n)} B`
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
  if (n < 1024 ** 3) return `${(n / 1024 / 1024).toFixed(1)} MB`
  return `${(n / 1024 ** 3).toFixed(2)} GB`
}

/** A media file's mtime in seconds (the board's times are seconds; a millisecond one is taken as such). */
export const mediaAt = (m: Pick<MediaItem, 'mtime'>) => (m.mtime > 1e12 ? m.mtime / 1000 : m.mtime)

export function fmtCredits(c: number | null | undefined): string {
  if (c === null || c === undefined || !Number.isFinite(c)) return '—'
  return c >= 100 ? String(Math.round(c)) : (Math.round(c * 10) / 10).toFixed(1)
}

/** The upstream roles a lane still waits for: its dependencies whose branch is not merged yet. */
export function waitingFor(lane: Pick<Lane, 'depends_on'>, lanes: Lane[]): Lane[] {
  const by = new Map(lanes.map((l) => [l.key, l]))
  return lane.depends_on.map((k) => by.get(k)).filter((l): l is Lane => !!l && l.status !== 'merged')
}

export function waitingText(lane: Pick<Lane, 'depends_on'>, lanes: Lane[]): string {
  const w = waitingFor(lane, lanes)
  if (w.length) return `Waiting for ${w.map((l) => l.title).join(', ')}`
  return lane.depends_on.length ? 'Upstream all merged, starting shortly' : 'Starting shortly'
}

/** Case-id groups, in wall order (a check's id starts with its group: AC-3, SEC-1 …); an id of no group goes last. */
export const CASE_GROUPS: { prefix: string; label: string }[] = [
  { prefix: 'AC', label: 'Function' },
  { prefix: 'RULE', label: 'Business rule' },
  { prefix: 'ACC', label: 'Account security' },
  { prefix: 'PII', label: 'Personal data' },
  { prefix: 'SEC', label: 'Security' },
  { prefix: 'FE', label: 'Front-end engineering' },
  { prefix: 'UX', label: 'Experience' },
  { prefix: 'BR', label: 'Brand' },
  { prefix: 'COMP', label: 'Compliance' },
  { prefix: 'STORE', label: 'Store listing' },
  { prefix: 'PRC', label: 'Price compliance' },
  { prefix: 'MGN', label: 'Margin' },
  { prefix: 'PP', label: 'Price protection' },
  { prefix: 'DATA', label: 'Data' },
]

export function caseGroup(ac: string | null): number {
  const prefix = ac ? ac.split('-')[0] : ''
  const i = CASE_GROUPS.findIndex((g) => g.prefix === prefix)
  return i < 0 ? CASE_GROUPS.length : i
}

/** Sort key of a case id: its group, then its number; ids without a number go last. */
export function acNumber(ac: string | null): number {
  const m = ac ? /(\d+)/.exec(ac) : null
  return m ? caseGroup(ac) * 1e6 + Number(m[1]) : 1e9
}

export const baseName = (p: string) => p.replace(/\/+$/, '').split('/').pop() || p

/** Approximate rendered width in em: CJK ≈ 1, emoji ≈ 1.2, latin ≈ 0.58, space ≈ 0.3. */
export function textWidth(s: string): number {
  let w = 0
  for (const ch of s) w += charWidth(ch)
  return w
}

function charWidth(ch: string): number {
  const c = ch.codePointAt(0) ?? 0
  if (c === 0x20) return 0.3
  if (c > 0x1f000) return 1.2
  if ((c >= 0x2e80 && c <= 0x9fff) || (c >= 0xff00 && c <= 0xffef) || (c >= 0x3000 && c <= 0x303f)) return 1
  return 0.58
}

/** Cut *s* to about *maxEm* em with an ellipsis (SVG text does not ellipsize by itself). */
export function clip(s: string, maxEm: number): string {
  if (textWidth(s) <= maxEm) return s
  let out = ''
  let w = 0
  for (const ch of s) {
    const cw = charWidth(ch)
    if (w + cw > maxEm - 0.8) break
    out += ch
    w += cw
  }
  return `${out.trimEnd()}…`
}

/** An emoji-ish icon for a tool call kind (KiroCrew's live tool log). */
export function toolIcon(kind: string | null, tool: string): string {
  const k = (kind ?? '').toLowerCase()
  const t = tool.toLowerCase()
  if (k === 'read' || /read|cat\b|view/.test(t)) return '📖'
  if (k === 'write' || k === 'edit' || /write|edit|patch|replace/.test(t)) return '✏️'
  if (k === 'search' || /grep|glob|search|find/.test(t)) return '🔎'
  if (k === 'shell' || /bash|shell|exec|command/.test(t)) return '⌘'
  if (/web|fetch|http/.test(t)) return '🌐'
  return '🔧'
}

/** 'passed/total' parsed from a check event's text ("Checks 7/12"), or null. */
export function parseScore(text: string): { passed: number; total: number } | null {
  const m = /(\d+)\s*\/\s*(\d+)/.exec(text)
  if (!m) return null
  const passed = Number(m[1])
  const total = Number(m[2])
  return total > 0 && passed <= total ? { passed, total } : null
}

/** The lane an event is about, for filtering: its role, or the role at either end. */
export function eventTouches(e: { role: string | null; from: string | null; to: string | null }, role: string): boolean {
  return e.role === role || e.from === role || e.to === role
}

/** An expert's name as the run names it (run.experts), else its key. */
export const expertName = (key: string, experts?: ReadonlyArray<Expert> | null) => experts?.find((a) => a.key === key)?.name ?? key

/** The experts (run.experts keys) a role stands on: its member, and the agent definitions its team file names. */
export function expertKeys(l: Pick<Lane, 'aidlc_agent'> & { member?: string }): string[] {
  const keys = l.aidlc_agent.split(',').map((x) => x.trim()).filter(Boolean)
  return l.member && !keys.includes(l.member) ? [...keys, l.member] : keys
}
