/**
 * Board fixtures for the tests and the standalone preview: one Video Builder team run (33 nodes, team-video.json's roles
 * plus the three parallel 1.2 directions), simulated once and kept as two files:
 *
 * - fixtures/board-running.json: GET /board at the production moment. Kickoff, Script lock, Greenlight approved; the Voice Director's first
 *   merge clashed on tools/script.json and its second round merged; the Composer and Sound Designer merged, MIX-2 failed and it is on its
 *   second round; the Motion Designer is at work and changed tools/music.json, outside its area; the Editor and everything after waits;
 *   Beat timing and Reading timing sit the run out. Checks 6/12. The backend's contract test (tests/test_board.py) compares its shape
 *   with what board.py builds, so its dicts keyed by role (gate_notes, plan_skip) stay empty and ownership is null.
 * - fixtures/replay-video.json: the finished run's record (its last state and every event, as GET /runs/<id>/events):
 *   all four gates approved, checks 12/12, signed off.
 *
 * The other boards are moments of that run (its replay rebuilds them from the record) or the snapshot changed a little:
 * videoBoard('production' | 'gate' | 'start' | 'none' | 'finished'), failedBoard, troubleBoard, multiRunBoard, and
 * scenario() (the run played forward, one board per step: the preview's ?simulate=1).
 */
import raw from './fixtures/board-running.json'
import record from './fixtures/replay-video.json'
import type { Board, BranchList, FormsCapabilities, GateQuestion, Lane, LibraryAsset, LibraryAssets, LibraryComponent, MediaItem, RunCard, RunDetail, RunStats, TeamEvent, TeamEventKind, TestCase } from '../types'
import { replayAt, replaySpan } from '../board/timeline'

export const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T

/** The board at the production moment (fixtures/board-running.json). Its run carries a signoff only so the backend's
 * shape check sees one; a running run shows none. */
export function runningBoard(): Board {
  return clone(raw) as unknown as Board
}

/** The finished run's record: its last state and every event. */
export function replayRecord(): { run: RunDetail; events: TeamEvent[] } {
  return clone(record) as unknown as { run: RunDetail; events: TeamEvent[] }
}

export function emptyBoard(at: number = raw.at): Board {
  return { at, runs: [], run: null }
}

export function cardOf(r: RunDetail): RunCard {
  return {
    id: r.id, title: r.title, status: r.status, started_at: r.started_at, ended_at: r.ended_at,
    roles_done: r.roles.filter((l) => l.status === 'done' || l.status === 'merged').length, roles_total: r.roles.length,
    tests: { passed: r.tests.passed, failed: r.tests.failed, total: r.tests.total }, imported: !!r.imported,
  }
}

export function lane(b: Board, key: string): Lane {
  const l = b.run?.roles.find((r) => r.key === key)
  if (!l) throw new Error(`no lane ${key}`)
  return l
}

export function caseOf(b: Board, id: string): TestCase {
  const c = b.run?.tests.cases.find((x) => x.id === id || x.ac === id)
  if (!c) throw new Error(`no check ${id}`)
  return c
}

/** Recount passed / failed / total from the cases. */
export function recount(b: Board): Board {
  const t = b.run!.tests
  t.passed = t.cases.filter((c) => c.status === 'pass').length
  t.failed = t.cases.filter((c) => c.status === 'fail').length
  t.total = t.cases.length
  return b
}

/** One check to *status* (an id like `mix.test.mjs#MIX-2`, or just `MIX-2`). */
export function setCase(b: Board, id: string, status: TestCase['status'], message: string | null = null): Board {
  const c = caseOf(b, id)
  c.status = status
  c.message = status === 'fail' ? (message ?? c.message ?? 'failed') : null
  return recount(b)
}

/** Append an event (next seq, at the snapshot's time unless given). */
export function withEvent(b: Board, e: Partial<TeamEvent> & { kind: TeamEventKind }): Board {
  const r = b.run!
  const seq = r.events.reduce((m, x) => Math.max(m, x.seq), 0) + 1
  r.events.push({ seq, at: e.at ?? b.at, kind: e.kind, role: e.role ?? null, text: e.text ?? e.kind, from: e.from ?? null, to: e.to ?? null, data: e.data ?? null })
  return b
}

/** Move every timestamp in the board by *dt* seconds. */
export function shiftTimes(b: Board, dt: number): Board {
  const s = (v: number | null) => (v === null ? null : v + dt)
  b.at += dt
  for (const c of b.runs) {
    c.started_at += dt
    c.ended_at = s(c.ended_at)
  }
  const r = b.run
  if (!r) return b
  r.started_at += dt
  r.ended_at = s(r.ended_at)
  for (const l of r.roles) {
    l.started_at = s(l.started_at)
    l.done_at = s(l.done_at)
    for (const c of l.commits) c.at += dt
    if (l.agent) {
      l.agent.started += dt
      l.agent.last_activity = s(l.agent.last_activity)
      for (const t of l.agent.recent_tools) t.at += dt
    }
  }
  r.tests.at = s(r.tests.at)
  for (const h of r.tests.history) h.at += dt
  for (const m of r.merges) m.at += dt
  for (const e of r.events) e.at += dt
  for (const m of r.media ?? []) m.mtime += dt
  for (const h of r.knowledge.hits) h.at += dt
  if (r.signoff) r.signoff.at += dt
  return b
}

/** The same board as another run (id, title and branch names), its times moved by *dt*. */
export function asRun(b: Board, id: string, title: string, dt: number): Board {
  const old = b.run!.id
  const was = b.run!.title
  const swap = (s: string | null) => (s === null ? null : s.split(old).join(id))
  shiftTimes(b, dt)
  const r = b.run!
  r.id = id
  r.title = title
  r.branch = swap(r.branch)!
  r.repo = swap(r.repo)!
  r.folder = swap(r.folder)!
  for (const l of r.roles) {
    l.branch = swap(l.branch)
    l.worktree = swap(l.worktree)
  }
  b.runs = b.runs.map((c) => (c.id === old ? { ...c, id, title } : c))
  r.events = r.events.map((e) => (e.kind === 'run' ? { ...e, text: e.text.replace(was, title) } : e))
  return b
}

/** Keep the run's card (Board.runs) and the derived totals in step with the run. */
function sync(b: Board): Board {
  const r = b.run!
  recount(b)
  b.runs = b.runs.map((c) => (c.id === r.id ? cardOf(r) : c))
  return b
}

/** The finished run as the board shows it once it is over: signed off, or (*signed* false) waiting for the signature. */
export function finishedBoard(signed = true): Board {
  const { run } = replayRecord()
  if (!signed) run.signoff = null
  return { at: (run.ended_at ?? run.started_at) + 300, runs: [cardOf(run)], run }
}

/** The board at moment *t* (epoch seconds) of the finished run, as its replay rebuilds it from the record. */
export function boardAt(t: number): Board {
  const { run, events } = replayRecord()
  const r = replayAt(run, events, t)
  r.sign_block = 'Sign-off is possible only after the run ends'
  // a gate waiting now can be discussed (the team allows it)
  r.roles = r.roles.map((l) => (l.gate === 'pending' ? { ...l, can_discuss: run.gate_discuss } : l))
  r.gate_notes = Object.fromEntries(Object.entries(run.gate_notes).filter(([k]) => r.roles.find((l) => l.key === k)?.gate === 'approved'))
  r.plan_skip = r.roles.some((l) => l.status === 'skipped') ? run.plan_skip : {}
  return { at: t, runs: [cardOf(r)], run: r }
}

/** When the record has *kind* for *role* (the first one). */
export function eventAt(kind: TeamEventKind, role: string): number {
  const e = replayRecord().events.find((x) => x.kind === kind && x.role === role)
  if (!e) throw new Error(`no ${kind} of ${role}`)
  return e.at
}

/**
 * The video team's run at a moment:
 * - 'production': the snapshot (board-running.json);
 * - 'gate': Script Reviewer done, Script lock waiting for the person; everything before merged, nothing after begun;
 * - 'start': just handed in: Prep at work, nothing else begun, nothing rendered;
 * - 'none': the snapshot with nothing rendered yet (media []);
 * - 'finished': the run over and signed off.
 */
export function videoBoard(at: 'production' | 'gate' | 'start' | 'none' | 'finished' = 'production'): Board {
  if (at === 'finished') return finishedBoard()
  if (at === 'gate') return boardAt(eventAt('gate', 'script-review') + 5)
  if (at === 'start') return boardAt(eventAt('spawned', 'prep') + 10)
  const b = runningBoard()
  if (at === 'none') b.run!.media = []
  return b
}

export function startedBoard(): Board {
  return videoBoard('start')
}

/** The run stopped by a failure: the Motion Designer failed after its rounds (its first one still at work in the snapshot). */
export function failedBoard(): Board {
  const b = runningBoard()
  const r = b.run!
  const m = lane(b, 'motion')
  m.status = 'failed'
  m.attempt = 2
  m.kinds = ['work', 'fix']
  m.agent = m.agent && { ...m.agent, error: 'Still failing after two rounds of fixes: SHOT-3, no product UI at 2.1 s in shot 3' }
  const s = lane(b, 'sound')
  s.status = 'merged'
  s.agent = s.agent && { ...s.agent, credits: 6.2 }
  r.status = 'failed'
  r.ended_at = b.at
  r.signoff = null // the snapshot carries one only for the backend's shape check
  r.sign_block = 'The run failed, so it cannot be signed off'
  return sync(b)
}

/** Things a person has to look at: the Motion Designer stalled, the Composer and Sound Designer waiting for a tool call's approval, the Voice Director queued. */
export function troubleBoard(): Board {
  const b = runningBoard()
  const m = lane(b, 'motion')
  m.status = 'stalled'
  if (m.agent) m.agent.last_activity = b.at - 260
  const s = lane(b, 'sound')
  s.status = 'awaiting_approval'
  if (s.agent) s.agent.last_tool = 'Running: ffmpeg -i assets/mix.wav -af loudnorm=I=-16 assets/mix.wav'
  const v = lane(b, 'voice')
  v.status = 'queued'
  v.agent = v.agent && { ...v.agent, queued_reason: 'Kiro Crew allows 4 sessions at a time, and 4 are ahead of it' }
  return sync(b)
}

/** Three runs: the one at work, yesterday's finished one, a failed one the day before. */
export function multiRunBoard(selected?: string | null): Board {
  const live = runningBoard()
  const done = asRun(finishedBoard(), 'r1005z', 'A 90-second explainer film for the sales team', -86400)
  const failed = asRun(failedBoard(), 'r1004x', 'Opening film for the product launch', -2 * 86400)
  const pick = selected === 'r1005z' ? done : selected === 'r1004x' ? failed : live
  return { at: live.at, runs: [live.runs[0], done.runs[0], failed.runs[0]], run: pick.run }
}

/** The run played forward, *steps* boards from its start to its end (the record's moments). */
export function scenario(steps = 40): Board[] {
  const { run, events } = replayRecord()
  const span = replaySpan(run, events)
  return Array.from({ length: steps }, (_, i) => (i === steps - 1 ? finishedBoard(false) : boardAt(span.start + 5 + ((span.end - span.start) * i) / (steps - 1))))
}

// ---------------------------------------------------------------------------------------------
// Branches: the Kickoff gate with a branch question, the run that split there and its two branches
// ---------------------------------------------------------------------------------------------

/** Kickoff's branch question: pick several directions and each becomes a branch run (A and B carry a label and a form). */
export const BRANCH_Q: GateQuestion = {
  id: '1', q: 'Which direction should this film take?', multi: true, branch: true, recommend: 'B', why: 'Easiest for sales to retell',
  options: [
    { key: 'A', text: 'Misdirection and reversal: first let the audience guess wrong', label: 'A Referee seat', form: 'concept-explainer' },
    { key: 'B', text: 'Analogy and fable: evaluation is like a referee scoring', label: 'B Fable', form: 'character-fable' },
    { key: 'C', text: 'Object view', label: '', form: '' },
  ],
}

export const PARENT = 'r1007p0'
export const BRANCH_A = 'r1007a1'
export const BRANCH_B = 'r1007b2'

/** At the Kickoff gate (G0) with the branch question on the Kickoff pack. */
export function g0Board(): Board {
  const b = boardAt(eventAt('gate', 'g0-pack') + 5)
  lane(b, 'g0-pack').questions = [clone(BRANCH_Q)]
  return b
}

function familyCards(parent: RunDetail, a: RunDetail, bb: RunDetail): RunCard[] {
  return [
    { ...cardOf(bb), parent: PARENT, branch: 'B Fable' },
    { ...cardOf(a), parent: PARENT, branch: 'A Referee seat' },
    { ...cardOf(parent), parent: null, branch: null },
  ]
}

/** The run split at Kickoff into A and B: the parent ended there (branched), each branch goes on with what was done before
 * inherited. *which*: the board of the parent, or of a branch. */
export function branchedBoard(which: 'parent' | 'a' | 'b' = 'a'): Board {
  const parent = asRun(g0Board(), PARENT, 'Make an explainer film of about 60 seconds', 0)
  const pr = parent.run!
  const g0 = lane(parent, 'g0-pack')
  g0.gate = 'approved'
  g0.answers = [{ id: '1', choice: 'A, B', option: 'A. Misdirection and reversal: first let the audience guess wrong; B. Analogy and fable: evaluation is like a referee scoring', text: '', differs: true, choices: ['A', 'B'] }]
  pr.status = 'branched'
  pr.ended_at = parent.at
  pr.branches = [{ id: BRANCH_A, label: 'A Referee seat', option: 'A' }, { id: BRANCH_B, label: 'B Fable', option: 'B' }]
  pr.parent = null
  const branch = (id: string, label: string, option: string, dt: number) => {
    const x = asRun(g0Board(), id, `Make an explainer film of about 60 seconds · Branch ${label}`, dt)
    const r = x.run!
    r.status = 'running'
    r.parent = { id: PARENT, label, option }
    r.branches = []
    for (const l of r.roles) if (l.status === 'merged') l.inherited = true
    const g = lane(x, 'g0-pack')
    g.gate = 'approved'
    g.inherited = true
    g.answers = [{ id: '1', choice: option, option: BRANCH_Q.options.find((o) => o.key === option)!.text, text: '', differs: option !== 'B', choices: [option] }]
    return x
  }
  const a = branch(BRANCH_A, 'A Referee seat', 'A', 2)
  const bb = branch(BRANCH_B, 'B Fable', 'B', 3)
  const runs = familyCards(pr, a.run!, bb.run!)
  const pick = which === 'parent' ? parent : which === 'b' ? bb : a
  return { at: parent.at + 10, runs, run: pick.run }
}

const media = (path: string, kind: 'video' | 'image', stage: MediaItem['stage'], mtime: number, label = path.split('/').pop()!): MediaItem => ({ path, kind, bytes: 1000, mtime, label, stage, role: null })

/** GET /runs/<id>/branches for that family: A waits at Greenlight with its animatic and 2.7 sheets; B is done, delivered and
 * signed off. */
export function branchList(): BranchList {
  const t = branchedBoard('parent').at
  return {
    parent: { id: PARENT, title: 'Make an explainer film of about 60 seconds', status: 'branched' },
    branches: [
      {
        id: BRANCH_A, label: 'A Referee seat', option: 'A', title: 'Make an explainer film of about 60 seconds · Branch A Referee seat', status: 'gating', wall_s: 1830, credits: 41.2,
        gate: { role: 'animatic', label: 'Greenlight', state: 'pending' }, signoff: null, delivery: null,
        media: [
          media('renders/a-draft.mp4', 'video', 'Animatic', t + 600),
          media('docs/sheets/2.7-marks.jpg', 'image', 'Still frames', t + 610),
          media('docs/sheets/2.7-cuts.jpg', 'image', 'Still frames', t + 611),
          media('build/frames/shot-01.png', 'image', 'Key frames', t + 500, 'Key frame shot-01'),
        ],
      },
      {
        id: BRANCH_B, label: 'B Fable', option: 'B', title: 'Make an explainer film of about 60 seconds · Branch B Fable', status: 'done', wall_s: 5400, credits: 96.5,
        gate: null, signoff: { by: 'Alex Reviewer', note: '', at: t + 5400, tests: '12/12' }, delivery: 'renders/b-delivery.mp4',
        media: [
          media('renders/b-delivery.mp4', 'video', 'Final film', t + 5300),
          media('renders/b-draft.mp4', 'video', 'Animatic', t + 900),
          media('docs/sheets/2.7-marks.jpg', 'image', 'Still frames', t + 910),
          media('docs/sheets/3.7-phone.jpg', 'image', 'Still frames', t + 5200),
          media('docs/sheets/3.7-marks.jpg', 'image', 'Still frames', t + 5201),
        ],
      },
    ],
  }
}

/** The production snapshot with 1.2's three directions made by a fan-out template (Route, expanded into them) and Prep a
 * tool node (no agent, its round of kind tool). */
export function fanoutBoard(): Board {
  const b = runningBoard()
  const r = b.run!
  const keys = ['route-misdirect', 'route-analogy', 'route-presence']
  const first = r.roles.findIndex((l) => l.key === keys[0])
  const tpl: Lane = { ...clone(lane(b, keys[0])), key: 'route', title: 'Route', status: 'expanded', instances: keys, template: null, summary: 'Split into 3 paths by docs/1.2-angles.json', files: [], commits: [], agent: null, kinds: [] }
  r.roles.splice(first, 0, tpl)
  for (const k of keys) lane(b, k).template = 'route'
  const p = lane(b, 'prep')
  p.kinds = ['tool']
  p.agent = null
  p.model = ''
  return b
}

// ---------------------------------------------------------------------------------------------
// Asset library
// ---------------------------------------------------------------------------------------------

const asset = (id: string, type: string, extra: Partial<LibraryAsset> = {}): LibraryAsset => ({
  id, type, status: 'draft', worlds: ['realistic-drama'], license: 'internal-generated', license_url: null, attribution: null, note: '', review: null,
  checks: null, has_file: true, kind: type === 'music' || type === 'sfx' ? 'audio' : 'image', thumb: true, ext: type === 'music' || type === 'sfx' ? 'm4a' : 'png',
  size: null, tags: {}, concept: [], source: 'asset-library-sample', ...extra,
})

export const ASSETS: LibraryAsset[] = [
  asset('char.lib.analyst_01', 'character', { checks: { ok: true, n: 3, failed: [] } }),
  asset('char.lib.analyst_02', 'character', { checks: { ok: false, n: 3, failed: [{ key: 'alpha', msg: 'No transparent background' }] } }),
  asset('bg.lib.office_aphx', 'background', { status: 'accepted', review: { by: 'Alex Reviewer', at: '2026-11-01', note: 'The meeting room is good enough' } }),
  asset('music.lib.fanfare', 'music', { worlds: ['brand-beat', 'launch-keynote'] }),
  asset('sfx.lib.click', 'sfx', { status: 'deprecated', thumb: false, has_file: false, review: { by: 'Alex Reviewer', at: '2026-11-01', note: 'Volume too low' } }),
]

/** GET /library/assets for *query* (its type, status, world and q taken as the backend takes them). */
export function libraryAssets(path = ''): LibraryAssets {
  const q = new URLSearchParams(path.split('?')[1] ?? '')
  const scope = ASSETS.filter((a) => (!q.get('world') || a.worlds.includes(q.get('world')!)) && (!q.get('q') || a.id.includes(q.get('q')!)))
  const counts: Record<string, Record<string, number>> = {}
  for (const a of scope) counts[a.type] = { ...counts[a.type], [a.status]: (counts[a.type]?.[a.status] ?? 0) + 1 }
  const items = scope.filter((a) => (!q.get('type') || a.type === q.get('type')) && (!q.get('status') || a.status === q.get('status')))
  return { total: items.length, offset: 0, limit: 60, items: clone(items), counts, worlds: { 'realistic-drama': 4, 'brand-beat': 1, 'launch-keynote': 1 }, statuses: ['draft', 'accepted', 'deprecated'], updated: '2026-11-01' }
}

export const COMPONENTS: LibraryComponent[] = [
  { name: 'spring', what: 'Closed-form spring: easing for GSAP (`HF.springEase`)', params: 'Presets `HF.SPRING.*`', forms: 'Generic', source: 'motion-broll `motion.js`', sample: 'Whole film',
    card: 'knowledge/recipes/hf-spring.md', preview: true, preview_at: 2.43, preview_mark: 'w4', preview_scene: 'compositions/s1.html' },
  { name: 'roll-number', what: 'Odometer-style rolling number', params: '`to`, `from` 0, `dur` 1.2', forms: 'Generic (mainly data-story, before-after)', source: 'claude-motion `Roll`', sample: 's3 score',
    card: null, preview: false, preview_at: null, preview_mark: null, preview_scene: null },
]

export const FORMS: FormsCapabilities = {
  at: '2026-11-02 00:52', generic_components: ['spring', 'mask-reveal'], sources: {},
  rows: [
    { form: 'concept-explainer', name: 'Explainer diagram', group: 'B', level: 'Verified', status: 'Verified (`series1-verify-60s` signed off)', samples: '`series1-verify-60s` (60 s)', cards: 12, components: ['spring', 'roll-number'],
      needs: [{ need: 'voice', name: 'Narration voiceover', state: 'have', source: 'TTS' }], missing: [] },
    { form: 'character-fable', name: 'Character fable', group: 'A', level: 'Needs parts', status: 'Card only', samples: '', cards: 6, components: [],
      needs: [{ need: 'voice', name: 'Narration voiceover', state: 'have', source: 'TTS' }, { need: 'character_stylized', name: 'Cartoon character', state: 'module', source: '0 in the asset library' }], missing: ['character_stylized'] },
    { form: 'beat-montage', name: 'Beat montage', group: 'D', level: 'Needs parts', status: 'Card only', samples: '', cards: 4, components: ['beat-type'],
      needs: [{ need: 'footage', name: 'Live footage', state: 'none', source: '' }], missing: ['footage'] },
  ],
}

const stat = (median: number, n = 2) => ({ n, median, mean: median })
export const STATS: RunStats = {
  generated_at: '2026-11-02 00:22', latest: 'v2', runs: [],
  versions: {
    v1: { label: 'v1 (33 nodes)', nodes: 33, runs: 1, run_ids: ['r1101ed44'], summary: { g0_wall_min: stat(9.88, 1), g0_credits: stat(47.47, 1), wall_min: stat(202.58, 1), team_min: stat(82.78, 1), credits: stat(126.88, 1) },
      roles: [{ key: 'audience', title: 'Producer', node: 'agent', gate: null, runs: 1, skipped: 0, attempt_min: stat(0.91, 1), lane_min: stat(0.91, 1), lane_credits: stat(2.6, 1), attempts_per_lane: stat(1, 1), bounce_rate: 0, success_rate: 1, settled: 1, credits_missing: 0, kinds: { work: 1 } }] },
    v2: { label: 'v2 (31 nodes)', nodes: 31, runs: 2, run_ids: ['r1101b6f5', 'r1102c0de'], summary: { g0_wall_min: stat(7.23), g0_credits: stat(43.12), wall_min: stat(95.5), team_min: stat(61), credits: stat(140.2) },
      roles: [
        { key: 'prep', title: 'Prep', node: 'tool', gate: null, runs: 2, skipped: 0, attempt_min: stat(0.02), lane_min: stat(0.02), lane_credits: null, attempts_per_lane: stat(1), bounce_rate: 0, success_rate: 1, settled: 2, credits_missing: 0, kinds: { tool: 2 } },
        { key: 'brief', title: 'Producer', node: 'agent', gate: null, runs: 2, skipped: 0, attempt_min: stat(1.48), lane_min: stat(1.48), lane_credits: stat(2.85), attempts_per_lane: stat(1), bounce_rate: 0, success_rate: 1, settled: 2, credits_missing: 0, kinds: { work: 2 } },
        { key: 'proposal', title: 'Creative proposal', node: 'agent', gate: 'Kickoff', runs: 2, skipped: 0, attempt_min: stat(3.1), lane_min: stat(12.4), lane_credits: stat(18.25), attempts_per_lane: stat(2), bounce_rate: 0.5, success_rate: 1, settled: 2, credits_missing: 0, kinds: { work: 2, discuss: 2 } },
      ] },
  },
}

export const FIXTURES = {
  running: () => videoBoard('production'),
  gate: () => videoBoard('gate'),
  start: () => videoBoard('start'),
  'no-media': () => videoBoard('none'),
  finished: () => finishedBoard(false),
  signed: () => finishedBoard(),
  failed: failedBoard,
  trouble: troubleBoard,
  empty: () => emptyBoard(),
  multi: () => multiRunBoard(),
  branched: () => branchedBoard('a'),
  fanout: fanoutBoard,
} as const

export type FixtureName = keyof typeof FIXTURES
