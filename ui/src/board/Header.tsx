/**
 * The top of the board: the run's title and status, the run picker, the actions (New requirement, Stop after a confirmation, Replay,
 * Outputs, Film and stills, Follow), and the counters a person running the work looks at: Progress (roles done, the phase it is in),
 * Waiting on (a gate waiting for the person, members at work, one stuck), Checks (passed of total, how often work went back),
 * Time and credits. Also the start form (here and on the empty board) and the gate dialog.
 */
import { useEffect, useState, type FormEvent } from 'react'
import type { Board, Expert, ProductionSettings, StyleList, GateDecision, GateQuestion, Lane, Phase, RouteRole, RoutePick, RunCard, RunDetail, TalkLine } from '../types'
import { paths, FINISHED, LIVE, WORKING, expertKeys, fmtClock, fmtCredits, isFinal, isRunActive, laneMeta, phasesOf, runMeta } from './format'
import { useSinceSnapshot } from './hooks'
import { errorText } from './useBoard'
import { RoleIcon } from './RoleIcon'
import { FilmActions } from './Previews'
import type { AppApi } from '@kirocrew/app-sdk'
import { MarkdownRenderer } from '@kirocrew/app-sdk/ui'

// ---------------------------------------------------------------------------------------------
// the top bar
// ---------------------------------------------------------------------------------------------

export interface TopBarProps {
  board: Board | null
  run: RunDetail | null
  follow: boolean
  startOpen: boolean
  onSelect: (id: string) => void
  onFollow: () => void
  onStart: () => void
  onStop: () => void
  /** Retry every failed role of the run. */
  onRetry?: () => void
  /** Folder: where the run's files are on this Mac. */
  onFolder?: () => void
  folderOpen?: boolean
  /** Outputs: the drawer with each role's deliverables. */
  onOutputs?: (target: { role: string }) => void
  /** Clean up finished sessions: delete the Kiro Crew sessions earlier runs opened (none while a run is going). */
  onHide?: (run: string) => void
  onCleanup?: () => void
  /** Replay: play a finished run again from its record; while it plays the write actions are hidden. */
  onReplay?: () => void
  replaying?: boolean
  /** inside the app: the app bar carries its name */
  inApp?: boolean
  /** Film and stills: to the panel of the run's videos and stills */
  onMedia?: () => void
  /** Sample films: the films the team made before, as a card window */
  onSamples?: () => void
  /** Asset library: the asset library, the components, the forms and the run statistics, as a card window */
  onLibrary?: () => void
}

/** The run picker's order: each run as the board lists it (newest first), a run that split at a gate followed by its
 * branch runs (oldest pick first), indented. A branch whose parent is not in the list stands on its own. */
export function groupRuns(runs: ReadonlyArray<RunCard>): { card: RunCard; branch: boolean }[] {
  const ids = new Set(runs.map((r) => r.id))
  const kids = new Map<string, RunCard[]>()
  for (const r of runs) if (r.parent && ids.has(r.parent)) kids.set(r.parent, [...(kids.get(r.parent) ?? []), r])
  const out: { card: RunCard; branch: boolean }[] = []
  for (const r of runs) {
    if (r.parent && ids.has(r.parent)) continue
    out.push({ card: r, branch: false })
    for (const k of [...(kids.get(r.id) ?? [])].sort((a, b) => a.started_at - b.started_at || (a.branch ?? '').localeCompare(b.branch ?? ''))) out.push({ card: k, branch: true })
  }
  return out
}

export function TopBar({ board, run, follow, startOpen, onSelect, onFollow, onStart, onStop, onOutputs, onRetry, onFolder, onCleanup, onHide, onReplay, inApp = false, onMedia, onSamples, onLibrary, replaying = false, folderOpen = false }: TopBarProps) {
  const failed = run ? run.roles.filter((l) => l.status === 'failed') : []
  const meta = run ? runMeta(run.status) : null
  const runs = board?.runs ?? []
  return (
    <header className="kt-top">
      <div className="kt-title">
        {!inApp && <h1>Video Builder team</h1>}
        {run && meta && (
          <>
            <span className="kt-run-title" title={run.requirement || run.title}>{run.title}</span>
            <span className={`kt-pill tone-${meta.tone}${meta.active ? ' is-live' : ''}`} data-testid="kt-run-status">
              <i aria-hidden="true">{meta.active ? '●' : run.status === 'done' ? '✔' : run.status === 'failed' ? '✕' : '■'}</i>
              {meta.label}
            </span>
            {run.imported && (
              <span className="kt-pill tone-info" title={`This run was made on "${run.imported.from}" and imported here to view and replay; its files and sessions stay on that Mac`}>
                Imported · {run.imported.from}
              </span>
            )}
            {!run.imported && (
              <span className="kt-run-meta kt-mono" title={run.repo}>
                {run.branch} ← {run.base}
              </span>
            )}
          </>
        )}
      </div>
      <div className="kt-actions">
        {runs.length > 1 && run && (
          <select className="kt-select" aria-label="Select run" value={run.id} onChange={(e) => onSelect(e.target.value)}>
            {groupRuns(runs).map(({ card: r, branch }) => (
              <option key={r.id} value={r.id}>
                {branch ? `\u00a0\u00a0└ Branch ${r.branch || r.id}` : r.title} · {r.imported ? 'Imported · ' : ''}{runMeta(r.status).label} · Checks {r.tests.passed}/{r.tests.total}
              </option>
            ))}
          </select>
        )}
        {!replaying && run && onHide && !isRunActive(run.status) && (
          <button type="button" className="kt-btn kt-btn-icon" onClick={() => onHide(run.id)} title="Remove this run from the list (the record and files stay on this Mac)" aria-label="Remove this run from the list">
            🗑
          </button>
        )}
        {run && onReplay && !replaying && !isRunActive(run.status) && run.events.length > 0 && (
          <button type="button" className="kt-btn" onClick={onReplay} title="Replay this run from its record, from the start: who did what and when, where work was sent back, how checks went from red to green. Calls no agent and spends no credits">
            ▶ Replay
          </button>
        )}
        {!replaying && board && (board.runs.length > 0 || run) && (
          <button type="button" className="kt-btn is-primary" aria-expanded={startOpen} onClick={onStart}>
            New requirement
          </button>
        )}
        {!replaying && run && isRunActive(run.status) && (
          <button type="button" className="kt-btn is-danger" onClick={onStop}>
            Stop
          </button>
        )}
        {!replaying && onCleanup && board && board.runs.length > 0 && !board.runs.some((r) => isRunActive(r.status)) && (
          <button type="button" className="kt-btn" onClick={onCleanup} title="Delete the sessions that finished runs opened in the Kiro Crew sidebar (signed-off runs keep theirs and still open in replay); run records and files are kept">
            Clean up finished sessions
          </button>
        )}
        {!replaying && !run?.imported && onRetry && failed.length > 0 && (
          <button type="button" className="kt-btn is-danger is-solid" onClick={onRetry} title={`Give the failed roles another round: ${failed.map((l) => l.title).join(', ')}`}>
            ↻ Retry {failed.length} failed {failed.length === 1 ? 'role' : 'roles'}
          </button>
        )}
        {run && !run.imported && onFolder && (
          <button type="button" className="kt-btn" aria-expanded={folderOpen} onClick={onFolder} title="Which folder on this Mac holds the project: open it in Finder or Kiro">
            📁 Folder
          </button>
        )}
        {run && onOutputs && run.roles.length > 0 && (
          <button type="button" className="kt-btn" onClick={() => onOutputs({ role: run.roles[0].key })} title="Step through what each role handed in: files, replies, what it did">
            Outputs
          </button>
        )}
        {run && onMedia && (
          <button type="button" className="kt-btn" onClick={onMedia} title="This run's final film and still frames: play them here, view them large">
            Film and stills{run.media?.length ? ` ${run.media.length}` : ''}
          </button>
        )}
        {run && onSamples && (
          <button type="button" className="kt-btn" onClick={onSamples} title="Films this team has made: a card window, click to play">
            Sample films
          </button>
        )}
        {run && onLibrary && (
          <button type="button" className="kt-btn" onClick={onLibrary} title="Assets, components, forms and run statistics: accept materials, see component cards, see which forms can be made and how much time and credits each node takes">
            Asset library
          </button>
        )}
        {run && (
          <button type="button" className="kt-btn" aria-pressed={follow} onClick={onFollow} title="Scroll automatically to the most active lane">
            Follow
          </button>
        )}
      </div>
    </header>
  )
}

// ---------------------------------------------------------------------------------------------
// the counters
// ---------------------------------------------------------------------------------------------

/** Progress · Waiting on · Checks · Time: how far the run is and in which phase, what it waits for (a person's gate, members at work,
 * one stuck or failed or without its Crew member), what the checks say and how often work went back, time and credits. */
export function Kpis({ run, onRole, api }: { run: RunDetail; onRole?: (key: string) => void; api?: AppApi }) {
  return (
    <div className="kt-kpis is-task" role="group" aria-label="Counters">
      <ProgressKpi run={run} onRole={onRole} />
      <WaitingKpi run={run} onRole={onRole} />
      {run.kpi === 'film' ? <FilmKpi run={run} api={api} /> : <ChecksKpi run={run} />}
      <TimeKpi run={run} />
      {run.cost && <CostKpi run={run} />}
    </div>
  )
}

/** The phases the run is in now: those of its members at work or waiting at a gate; else the first with work left. */
export function currentPhases(run: RunDetail): Phase[] {
  const of = (keys: string[]) => phasesOf(run).filter((b) => keys.includes(b.key))
  const roles = run.roles.filter((l) => l.status !== 'skipped')
  const now = roles.filter((l) => LIVE.has(l.status) || l.status === 'queued' || l.gate === 'pending' || l.gate === 'discussing')
  if (now.length) return of(now.map((l) => l.phase))
  const left = roles.find((l) => !isFinal(l))
  return left ? of([left.phase]) : []
}

function ProgressKpi({ run, onRole }: { run: RunDetail; onRole?: (key: string) => void }) {
  const roles = run.roles.filter((l) => l.status !== 'skipped')
  const done = roles.filter((l) => FINISHED.has(l.status)).length
  const skipped = run.roles.length - roles.length
  const now = currentPhases(run)
  const ended = !isRunActive(run.status)
  return (
    <div className="kt-kpi kt-kpi-progress">
      <div className="kt-kpi-label">Progress</div>
      <div className="kt-kpi-value" data-testid="kt-progress" aria-label={`Roles done ${done}/${roles.length}`}>
        <span className="kt-kpi-big">{done}</span>
        <span className="kt-kpi-of">/{roles.length}</span>
      </div>
      <div className="kt-kpi-note" data-testid="kt-progress-phase">
        {ended ? `Ended: ${runMeta(run.status).label}` : now.length ? `Current phase ${now.map((p) => `${p.n ? `${p.n} ` : ''}${p.title}`).join(', ')}` : 'Not started'}
        {skipped ? ` · ${skipped} sitting this run out` : ''}
      </div>
      <div className="kt-role-dots">
        {roles.map((l) => (
          <button key={l.key} type="button" className={`kt-role-dot tone-${laneMeta(l).tone}${WORKING.has(l.status) ? ' is-working' : ''}`}
            title={`${l.title}: ${laneMeta(l).label} (click to show only it)`} aria-label={`${l.title}: ${laneMeta(l).label}`} onClick={() => onRole?.(l.key)}>
            <RoleIcon role={l.icon || l.key} size={16} />
          </button>
        ))}
      </div>
    </div>
  )
}

/** What the run waits for, most urgent first, each member a way to look at it. */
function WaitingKpi({ run, onRole }: { run: RunDetail; onRole?: (key: string) => void }) {
  const roles = run.roles.filter((l) => l.status !== 'skipped')
  type Row = { key: string; label: string; tone: string; lanes: Lane[]; name?: (l: Lane) => string }
  const rows: Row[] = ([
    { key: 'gate', label: 'Waiting for approval', tone: 'approve', lanes: roles.filter((l) => l.gate === 'pending'), name: (l) => l.gate_label || l.title },
    { key: 'talk', label: 'In discussion', tone: 'approve', lanes: roles.filter((l) => l.gate === 'discussing'), name: (l) => l.gate_label || l.title },
    { key: 'failed', label: 'Failed', tone: 'bad', lanes: roles.filter((l) => l.status === 'failed') },
    { key: 'stuck', label: 'Stuck', tone: 'warn', lanes: roles.filter((l) => l.status === 'stalled' || l.status === 'awaiting_approval') },
    { key: 'member', label: 'Missing member', tone: 'warn', lanes: roles.filter((l) => l.status === 'waiting' && !!l.awaiting_member), name: (l) => `${l.title} (${l.awaiting_member})` },
    { key: 'run', label: 'Running', tone: 'run', lanes: roles.filter((l) => WORKING.has(l.status)), name: (l) => (l.attempt > 1 ? `${l.title} (round ${l.attempt})` : l.title) },
    { key: 'queue', label: 'Queued', tone: 'queue', lanes: roles.filter((l) => l.status === 'queued') },
  ] as Row[]).filter((r) => r.lanes.length > 0)
  const gates = rows.find((r) => r.key === 'gate')?.lanes.length ?? 0
  const head = gates ? `${gates} ${gates === 1 ? 'gate' : 'gates'} waiting for your approval` : rows[0] ? `${rows[0].lanes.length} ${rows[0].label.toLowerCase()}` : isRunActive(run.status) ? 'Nothing running' : 'Nothing waiting'
  return (
    <div className={`kt-kpi kt-kpi-waiting${gates ? ' is-wait' : ''}`}>
      <div className="kt-kpi-label">Waiting on</div>
      <div className="kt-kpi-value" data-testid="kt-waiting">
        <span className="kt-kpi-mid">{head}</span>
      </div>
      {rows.length > 0 && (
        <ul className="kt-waiting-rows">
          {rows.map((r) => (
            <li key={r.key}>
              <b className={`tone-${r.tone}`}>{r.label}</b>
              {r.lanes.map((l, i) => (
                <span key={l.key}>
                  {i ? ', ' : ''}
                  <button type="button" className="kt-chip-link" onClick={() => onRole?.(l.key)} title={`Show only ${l.title}`}>
                    {r.name ? r.name(l) : l.title}
                  </button>
                </span>
              ))}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ChecksKpi({ run }: { run: RunDetail }) {
  const t = run.tests
  const green = t.total > 0 && t.failed === 0
  const fixes = run.roles.flatMap((l) => l.kinds).filter((k) => k === 'fix').length
  const people = run.events.filter((e) => e.kind === 'bounce' && e.from === 'person').length
  return (
    <div className={`kt-kpi kt-kpi-tests${green ? ' is-green' : ''}`}>
      <div className="kt-kpi-label">Checks</div>
      <div className="kt-kpi-value" data-testid="kt-tests-counter" aria-label={`Checks passed ${t.passed}/${t.total}`}>
        {t.total ? (
          <>
            <span className="kt-kpi-big">{t.passed}</span>
            <span className="kt-kpi-of">/{t.total}</span>
          </>
        ) : (
          <span className="kt-kpi-mid">Not run yet</span>
        )}
      </div>
      <div className="kt-gates-rows">
        <span className={fixes ? 'is-hit' : ''}>Sent back by checks <b>{fixes}</b> {fixes === 1 ? 'time' : 'times'}</span>
        <span className={run.review_rounds ? 'is-hit' : ''}>Sent back by review <b>{run.review_rounds}</b> {run.review_rounds === 1 ? 'round' : 'rounds'}</span>
        <span className={people ? 'is-hit' : ''}>Sent back by people <b>{people}</b> {people === 1 ? 'time' : 'times'}</span>
      </div>
    </div>
  )
}

/** Final film: what a film is judged by when it is made for a customer meeting: can it be played as it is (length, loudness, size),
 * can what it says be defended (every fact it cites has a source), and what nobody has checked with their ears yet. */
function FilmKpi({ run, api }: { run: RunDetail; api?: AppApi }) {
  const m = run.film
  const signed = run.roles.some((l) => l.gate === 'approved' && l.key === 'deliver')
  if (!m) {
    return (
      <div className="kt-kpi kt-kpi-film">
        <div className="kt-kpi-label">Final film</div>
        <div className="kt-kpi-value"><span className="kt-kpi-mid">Shown once the film is made</span></div>
        <div className="kt-kpi-note">Length, loudness, frame size, and whether the facts the narration cites have sources</div>
      </div>
    )
  }
  const f = m.film
  const x = m.facts
  const ok = !f.over_cap && f.loudness_ok && f.peak_ok
  return (
    <div className={`kt-kpi kt-kpi-film${ok ? ' is-green' : ''}`} data-testid="kt-film">
      <div className="kt-kpi-label">Final film</div>
      <div className="kt-kpi-value">
        <span className="kt-kpi-big">{f.duration_s}</span>
        <span className="kt-kpi-of">s{f.cap_s ? ` / cap ${f.cap_s}` : ''}</span>
      </div>
      <div className="kt-gates-rows">
        <span className={f.over_cap ? 'is-hit' : ''}>{f.over_cap ? '⚠ Over the length cap' : '✓ Within the length cap'} · {f.aspect}</span>
        <span className={f.loudness_ok && f.peak_ok ? '' : 'is-hit'}>
          {f.loudness_ok && f.peak_ok ? '✓' : '⚠'} Loudness {f.lufs ?? '—'} LUFS · peak {f.true_peak ?? '—'} dBTP
        </span>
        <span className={x.ok || x.cited_n === 0 ? '' : 'is-hit'} data-testid="kt-film-facts">
          {x.cited_n === 0
            ? 'Fact sources: the narration marks no cited facts'
            : x.ok
              ? `✓ ${x.cited_n} facts cited, all with sources`
              : `⚠ ${x.cited_n} cited, ${[x.no_source.length && `${x.no_source.length} without a source`, x.banned.length && `${x.banned.length} that should not be on screen`, x.unknown.length && `${x.unknown.length} with IDs that do not match`].filter(Boolean).join(', ')}`}
        </span>
        {api && <FilmActions api={api} run={run.id} />}
        {!signed && m.unheard.length > 0 && <span className="is-hit">For you to check: {m.unheard.map((u) => u.split(/[（(]/)[0].trim()).join(', ')}</span>}
      </div>
    </div>
  )
}

const money = (n: number | null | undefined, symbol = '$') => (n === null || n === undefined ? '—' : `${symbol}${Math.round(n).toLocaleString('en-US')}`)

/** Cost: what this film cost against making it the traditional way (an agency or in-house motion team). The numbers are
 * assumptions kept in the repository (knowledge/cost.json) and the card says so: they are the person's to correct. */
function CostKpi({ run }: { run: RunDetail }) {
  const c = run.cost!
  return (
    <div className="kt-kpi kt-kpi-cost" data-testid="kt-cost" title={c.note}>
      <div className="kt-kpi-label">Cost</div>
      <div className="kt-kpi-value">
        <span className="kt-kpi-big">{c.spend === null ? '—' : money(c.spend, c.currency)}</span>
        <span className="kt-kpi-of">{c.credits === null ? ' credits not reported yet' : ` / ${c.credits} credits`}</span>
      </div>
      <div className="kt-gates-rows">
        {c.traditional !== null && <span>Traditional production about {money(c.traditional, c.currency)} ({c.minutes} min, {c.minutes_basis})</span>}
        {c.saved !== null && <span className={c.saved >= 0 ? 'kt-ok' : 'is-hit'} data-testid="kt-cost-saved">{c.saved >= 0 ? 'Saved' : 'Over by'} {money(Math.abs(c.saved), c.currency)}{c.saved_pct !== null ? ` (${Math.abs(c.saved_pct)}%)` : ''}</span>}
        {c.traditional_workdays ? <span>Turnaround: traditional about {c.traditional_workdays} workdays; this time the machine took {fmtClock(c.machine_s)}{c.wait_s > 60 ? `, waiting on you ${fmtClock(c.wait_s)}` : ''}</span> : null}
        <span className="kt-dim">Based on assumptions you can change (knowledge/cost.json)</span>
      </div>
    </div>
  )
}

function TimeKpi({ run }: { run: RunDetail }) {
  const since = useSinceSnapshot()
  const wall = run.wall_s + (isRunActive(run.status) ? since : 0)
  return (
    <div className="kt-kpi kt-kpi-time">
      <div className="kt-kpi-label">Time</div>
      <div className="kt-kpi-value" data-testid="kt-time">
        <span className="kt-kpi-big kt-mono">{fmtClock(wall)}</span>
      </div>
      <div className="kt-kpi-note">{run.credits === null ? 'credits not reported yet' : `${fmtCredits(run.credits)} credits`}</div>
      {run.wait_s > 60 && (
        <div className="kt-kpi-note" data-testid="kt-time-split">Machine {fmtClock(Math.max(0, wall - run.wait_s))} · waiting on you {fmtClock(run.wait_s)}</div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// start and stop
// ---------------------------------------------------------------------------------------------

/** What the person hands over with the requirement: a document to digest, a style reference picture, a logo, or a link. */
export type Attachment = { kind: 'doc' | 'style' | 'logo' | 'link'; name?: string; data?: string; url?: string }
export type StartFn = (requirement: string, attachments?: Attachment[], settings?: ProductionSettings) => Promise<void>

const ATTACH_KINDS: Array<{ kind: 'doc' | 'style' | 'logo'; label: string; accept: string; hint: string }> = [
  { kind: 'doc', label: 'Materials document', accept: '.md,.txt,.pdf,.docx,.pptx,.csv,.json', hint: 'AI reads it and extracts the core value' },
  { kind: 'style', label: 'Style reference image', accept: '.png,.jpg,.jpeg,.webp', hint: 'AI analyzes color and texture' },
  { kind: 'logo', label: 'logo', accept: '.png,.svg,.jpg,.jpeg,.webp', hint: 'Used in the film; a transparent background is best' },
]
const MAX_FILE = 4 * 1024 * 1024

const readB64 = (f: File): Promise<string> =>
  new Promise((ok, no) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result).split(',')[1] ?? '')
    r.onerror = () => no(new Error(`Cannot read ${f.name}`))
    r.readAsDataURL(f)
  })
export type PreviewFn = (requirement: string) => Promise<RoutePick>

/** What the box takes, in grey: a placeholder, not a value. */
export const PLACEHOLDER = [
  '[Write it like this for the best result]',
  'A [length] explainer film for [audience], to be played at [occasion]: explain what [product or method] is, what problem it solves, how it works, and what it is worth to the customer.',
  'After watching, people should be able to repeat it in one sentence: [one sentence].',
  'It must make clear: what it is → why it is needed → how it works → the value. Say the key numbers plainly: [numbers].',
  'No long story build-up; with narration, clear and restrained.',
  '',
  'Internal or private material (product documents, data, customer information) should not just be pasted here: upload files under "Materials" below, or give links.',
  '(Three full examples are below; click one to fill it in)',
].join('\n')

/** A good first paragraph has five parts: who it is for and where it plays; the one sentence to remember; the kind of film and the
 * few things it must make clear; hard facts (numbers, names); constraints (length, narration, what not to do). The three examples
 * below are written by purpose; click one to fill the box and replace what is in [brackets] with your own. Basis: of the most
 * recent runs, the best one started with "who it is for, what they should know, what value to pitch", followed by material organized as
 * "what it is, why, value"; the weak one had background only and did not say who it was for or what it had to make clear. */
export const EXAMPLES: Array<{ id: string; name: string; text: string }> = [
  {
    id: 'explain',
    name: 'Explain a product or method',
    text: `A 2-minute explainer film for [customers' engineering leaders], played by [pre-sales architects and sales] in customer meetings: explain what [product or method name] is, what problem it solves, how it works, and what it is worth to the customer.
After watching, people should be able to repeat it in one sentence: [the customer's biggest pain, and your answer to it].
It must make four things clear: what it is, why it is needed, how it works ([number of phases, steps, agents]), and the value. Carry all four with one concrete example the viewer can follow from the problem to the fix: [e.g. one wrong answer that the method catches and fixes].
Why it is needed: [the 4-6 pains customers actually hit, one line each], and one figure with its source: [e.g. a survey number, with who published it and when].
How it works: [the steps in your own words, and what the person decides at each step].
The value and the products: [which product delivers which part, and one result with its source].
No long story build-up and no lecture: let the viewer feel the problem in the first quarter, then show the method working on that same example; every number needs a source. With narration, clear and restrained. The film ends on the one sentence above.
Upload your slide deck, specification or one-pager under Materials, plus your logo. The team reads them in full; the more of the real material it has, the closer the film gets.`,
  },
  {
    id: 'brand',
    name: 'Brand and emotion',
    text: `A 90-second film for [everyone at the company], to be played at [the opening of the annual meeting]: make people feel something about [a subject, e.g. how the team tackled hard problems together this year] and want to pass it on.
The one sentence to remember: [e.g. hard things cannot be finished by one person, but a group can].
Tell it through one specific person, one specific moment and one turn; do not write it as a work summary; within the first 5 seconds people should want to know "and then?".
With narration, warm and a little slow, with a moment of quiet before the key line; heartfelt in style.
Material: [a few real moments or quotes, pasted here]`,
  },
  {
    id: 'training',
    name: 'Training and self-study',
    text: `A 3-minute self-study film for [newly hired developers]: explain how to use [a process or tool, e.g. the three checks to pass before committing code].
After watching, they should be able to do it once on their own: [what to do in step one, what in step two, who to ask when stuck].
Tell it as "why do it → how to do it step by step → the three most common pitfalls", with one on-screen action for each step; no story, no metaphors.
With narration at a moderate pace, and subtitles on the key steps.
Materials: [process document, screenshots, FAQ]`,
  },
]

/** The picked team's roles by phase, in the order of *phases*; a role in none of them goes under Other. When none of them
 * is in *phases* (a team of its own before any run of it has brought its phases), by its own phase keys in team order,
 * each named by the number its stages start with (Phase 1). */
export function pickPhases(roles: ReadonlyArray<RouteRole>, phases: ReadonlyArray<Phase>): Array<{ key: string; n: string; title: string; roles: RouteRole[] }> {
  if (roles.length && !roles.some((r) => phases.some((ph) => ph.key === r.phase))) {
    const keys = [...new Set(roles.map((r) => r.phase))]
    return keys.map((k) => {
      const own = roles.filter((r) => r.phase === k)
      const num = own.map((r) => /^(\d+)\./.exec(r.stage)?.[1]).find((x) => x !== undefined)
      return { key: k, n: '', title: num !== undefined ? `Phase ${num}` : 'Other', roles: own }
    })
  }
  const groups = phases.map((ph) => ({ key: ph.key, n: ph.n, title: ph.title, roles: roles.filter((r) => r.phase === ph.key) }))
  const rest = roles.filter((r) => !phases.some((ph) => ph.key === r.phase))
  return [...groups, { key: '', n: '', title: 'Other', roles: rest }].filter((g) => g.roles.length)
}

/** Team preview: the team that will take the requirement, its roles by phase, the members Crew does not have yet (an optional
 * post sits the run out; any other one waits until it is added), and whether the team's knowledge source is there. */
export function TeamPick({ pick, phases = [], experts = [] }: { pick: RoutePick | null; phases?: ReadonlyArray<Phase>; experts?: ReadonlyArray<Expert> }) {
  if (!pick?.team) {
    return (
      <p className="kt-pick is-empty" data-testid="kt-pick">
        The orchestrator is putting a team together for the requirement…
      </p>
    )
  }
  const t = pick.team
  const absent = t.roles.filter((r) => r.on_crew === false)
  const kb = pick.knowledge
  const groups = pickPhases(t.roles, phases)
  const members = [...new Set(t.roles.map((r) => r.member).filter(Boolean))].map((m) => ({ key: m, name: experts.find((e) => e.key === m)?.name ?? m }))
  return (
    <section className="kt-pick" aria-label="Team preview" data-testid="kt-pick">
      <p className="kt-pick-team">
        <b>{t.name}</b> · {t.roles.length} {t.roles.length === 1 ? 'role' : 'roles'}{members.length ? ` · ${members.length} ${members.length === 1 ? 'member' : 'members'}` : ''}
      </p>
      <ol className="kt-pick-phases" aria-label="By phase">
        {groups.map((ph) => (
          <li key={ph.key || 'other'}>
            <span className="kt-pick-phase">
              {ph.n ? `${ph.n} ` : ''}{ph.title}
            </span>
            {ph.roles.map((r) => (
              <span key={r.key} className={`kt-pick-role${r.on_crew === false ? ' is-absent' : ''}`} title={`${r.stage}${r.member ? ` · Crew member ${r.member}` : ''}`}>
                <RoleIcon role={r.icon || r.key} size={16} />
                <span>
                  {r.title}
                  {r.gate ? <em> · person approves</em> : null}
                  {r.assignment && <small>{r.assignment}</small>}
                </span>
              </span>
            ))}
          </li>
        ))}
      </ol>
      {absent.some((r) => r.optional) && (
        <p className="kt-warn" data-testid="kt-pick-unhired">
          <span title="Optional post: if this member is not on Crew's Agents page when the work is handed to the team, it is left out of this team">
            {absent.filter((r) => r.optional).map((r) => r.title).join(', ')} not added yet, sitting this run out (add {absent.filter((r) => r.optional).map((r) => r.member).join(', ')} on Crew's Agents page, then hand the work to the team again to bring them in)
          </span>
        </p>
      )}
      {absent.some((r) => !r.optional) && (
        <p className="kt-warn">
          <span title="If it is not added, the run stops and waits when its turn comes; once added, it starts automatically">{absent.filter((r) => !r.optional).map((r) => r.title).join(', ')} not in the team yet (add {absent.filter((r) => !r.optional).map((r) => r.member).join(', ')} on Crew's Agents page; if not added, the run stops and waits when its turn comes)</span>
        </p>
      )}
      {kb && (
        <p className={kb.present === false ? 'kt-warn' : 'kt-dim'}>
          Knowledge base "{kb.name}": {kb.present === false ? `not attached yet; add ${kb.path ? kb.path : 'this source'} under "Knowledge base → Sources" in the Crew sidebar` : kb.present === null ? 'loading' : `${kb.items ?? 0} ${(kb.items ?? 0) === 1 ? 'document' : 'documents'}${kb.status === 'synced' ? ' · synced' : ' · indexing'}`}
        </p>
      )}
    </section>
  )
}

/** How often the open form asks again who the team would be: a member added in Crew meanwhile (the service reads Crew's
 * members every 5 s) shows up in the preview without retyping the requirement. */
export const PREVIEW_REFRESH_MS = 5000

/** New requirement: one box (a grey placeholder, nothing filled in) and Hand to the team; it does not go out empty. */
export function StartForm({ onStart, onCancel, preview, refreshMs = PREVIEW_REFRESH_MS, phases, experts, styles }: {
  onStart: StartFn; onCancel?: () => void; preview?: PreviewFn; refreshMs?: number
  /** the style cards and voices for the production settings (GET /styles); without them the form has no settings */
  styles?: StyleList | null
  /** the board's run: its phases and experts name the preview's groups and members */
  phases?: ReadonlyArray<Phase>; experts?: ReadonlyArray<Expert>
}) {
  const [text, setText] = useState('')
  const [pick, setPick] = useState<RoutePick | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [tick, setTick] = useState(0)
  const [files, setFiles] = useState<Array<{ kind: 'doc' | 'style' | 'logo'; file: File }>>([])
  const [links, setLinks] = useState('')
  const [cfg, setCfg] = useState<ProductionSettings>({})
  const set = (patch: ProductionSettings) => setCfg((c) => ({ ...c, ...patch }))
  const addFiles = (kind: 'doc' | 'style' | 'logo', list: FileList | null) => {
    if (!list) return
    const big = [...list].find((f) => f.size > MAX_FILE)
    if (big) return setErr(`${big.name} is too large (max ${MAX_FILE / 1024 / 1024} MB each)`)
    setErr('')
    setFiles((cur) => [...cur, ...[...list].map((file) => ({ kind, file }))])
  }
  useEffect(() => {
    if (!preview) return
    const t = setInterval(() => setTick((n) => n + 1), refreshMs)
    return () => clearInterval(t)
  }, [preview, refreshMs])
  useEffect(() => {
    if (!preview) return
    let alive = true
    const t = setTimeout(() => {
      preview(text)
        .then((p) => alive && setPick(p))
        .catch(() => alive && setPick(null))
    }, 250)
    return () => {
      alive = false
      clearTimeout(t)
    }
  }, [preview, text, tick])
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy || !text.trim()) return
    if (EXAMPLES.some((ex) => text.trim().split('\n')[0] === ex.text.split('\n')[0])) {
      setErr('The first line is still the example: replace the [brackets] with your own content before handing it to the team')
      return
    }
    setBusy(true)
    setErr('')
    try {
      const urls = links.split(/\s+/).filter(Boolean)
      const att: Attachment[] = [
        ...(await Promise.all(files.map(async ({ kind, file }) => ({ kind, name: file.name, data: await readB64(file) })))),
        ...urls.map((url) => ({ kind: 'link' as const, url })),
      ]
      const touched = Object.keys(cfg).length > 0
      await (att.length || touched ? onStart(text.trim(), att.length ? att : undefined, touched ? cfg : undefined) : onStart(text.trim()))
    } catch (x) {
      setErr(errorText(x))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="kt-start" onSubmit={submit} aria-label="Give the agent team a requirement">
      <label htmlFor="kt-req">Requirement for the agent team</label>
      <p className="kt-dim kt-req-hint">Say who it is for, what they should remember afterward, and what it must make clear (the grey text is an example). The team works phase by phase, and each gate waits for your approval before it goes on. <b>Private information (product documents, data, customer material): upload files or give links under "Materials" below</b>; do not just paste it in the box.</p>
      <textarea id="kt-req" value={text} rows={text.length > 200 ? 9 : 3} onChange={(e) => setText(e.target.value)} placeholder={PLACEHOLDER} />
      <div className="kt-examples" role="group" aria-label="Examples of a good first paragraph">
        <span className="kt-dim">A good first paragraph has five parts: who it is for, the one sentence to remember, the few things it must make clear, hard facts (numbers, names), and constraints. Examples (click to fill in, then replace the [brackets] with yours):</span>
        {EXAMPLES.map((ex) => (
          <button key={ex.id} type="button" className="kt-btn is-small" onClick={() => setText(ex.text)} title={ex.text}>
            {ex.name}
          </button>
        ))}
      </div>
      {styles && styles.styles.length > 0 && (
        <fieldset className="kt-settings">
          <legend>Production settings (optional)</legend>
          <p className="kt-dim">Each card shows the look of a style. If you pick none, the Director recommends one based on the story.</p>
          <div className="kt-style-cards" role="radiogroup" aria-label="Style">
            {styles.styles.map((st) => (
              <label key={st.id} className={`kt-style-card${cfg.style === st.id ? ' is-picked' : ''}`}>
                <input type="radio" name="kt-style" checked={cfg.style === st.id} onChange={() => set({ style: st.id })} aria-label={`Style ${st.name}`} />
                {st.poster !== false && <img src={paths.style(st.id)} alt="" loading="lazy" />}
                <b>{st.name}</b>
                <span className="kt-dim">{st.feel}</span>
                {st.video && <a href={paths.style(st.id, 'video')} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>Watch sample</a>}
              </label>
            ))}
            <label className={`kt-style-card kt-style-auto${cfg.style === undefined ? ' is-picked' : ''}`}>
              <input type="radio" name="kt-style" checked={cfg.style === undefined} onChange={() => setCfg(({ style: _s, ...rest }) => rest)} aria-label="Style Director's pick" />
              <b>Director's pick</b>
              <span className="kt-dim">The style is decided after the story is seen, and offered to you at the Pick the story gate</span>
            </label>
          </div>
          {styles.purposes?.length > 0 && (
            <div className="kt-settings-row">
              <label>Purpose (decides which of your preferences apply)
                <select value={cfg.purpose ?? ''} onChange={(e) => set({ purpose: e.target.value || undefined })} aria-label="Purpose">
                  <option value="">None</option>
                  {styles.purposes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
            </div>
          )}
          <div className="kt-settings-row">
            <label>Aspect ratio
              <select value={cfg.aspect ?? '16:9'} onChange={(e) => set({ aspect: e.target.value })} aria-label="Aspect ratio">
                {styles.aspects.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </label>
            <label>Length cap (seconds)
              <input type="number" min={15} max={600} value={cfg.duration_cap_s ?? 120} onChange={(e) => set({ duration_cap_s: Number(e.target.value) })} aria-label="Length cap" />
            </label>
            <label>
              <input type="checkbox" checked={cfg.narration ?? true} onChange={(e) => set({ narration: e.target.checked })} aria-label="Narration" /> Narration
            </label>
            <label>
              <input type="checkbox" checked={cfg.ai_visuals ?? false} onChange={(e) => set({ ai_visuals: e.target.checked })} aria-label="Allow AI-generated visuals" /> Allow AI-generated visuals (slow)
            </label>
          </div>
          {(cfg.duration_cap_s ?? 0) > 180 && (
            <p className="kt-warn" role="note" data-testid="kt-length-warn">
              ⚠ Films longer than 3 minutes are untested (only 25–85 s films have been made): scenes and rendering will take very long and may time out.
              {(cfg.duration_cap_s ?? 0) > 300 && ' Over 5 minutes, split it by chapter into several films of under 3 minutes each and make them separately; they are not joined automatically, so you join the final films yourself.'}
            </p>
          )}
          {(cfg.narration ?? true) && styles.providers.length > 0 && (() => {
            const prov = styles.providers.find((p) => p.id === (cfg.voice_provider ?? styles.providers[0].id)) ?? styles.providers[0]
            return (
              <>
                <div className="kt-settings-row">
                  <label>Voiceover service
                    <select value={prov.id} onChange={(e) => set({ voice_provider: e.target.value, speaker: undefined })} aria-label="Voiceover service">
                      {styles.providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </label>
                  <label>Voice
                    <select value={cfg.speaker ?? ''} onChange={(e) => set({ speaker: e.target.value || undefined })} aria-label="Voice">
                      <option value="">Default</option>
                      {prov.voices.map((v) => <option key={v.speaker} value={v.speaker}>{v.name}{v.for ? ` (${v.for})` : ''}</option>)}
                    </select>
                  </label>
                </div>
                <p className="kt-warn" role="note" data-testid="kt-egress">⚠ Data leaves this machine: {prov.egress} <span className="kt-dim">Needs: {prov.needs}</span></p>
              </>
            )
          })()}
        </fieldset>
      )}
      <fieldset className="kt-attach">
        <legend>Materials (optional)</legend>
        <p className="kt-dim">If the requirement takes more than one sentence to explain, give the team documents, links, style reference images and a logo together.</p>
        {ATTACH_KINDS.map((k) => (
          <div key={k.kind} className="kt-attach-row">
            <label>
              {k.label}
              <input type="file" multiple accept={k.accept} aria-label={`Upload ${k.label}`} onChange={(e) => { addFiles(k.kind, e.target.files); e.target.value = '' }} />
            </label>
            <span className="kt-dim">{k.hint}</span>
            {files.map((f, i) => f.kind === k.kind && (
              <span key={i} className="kt-chip">
                {f.file.name}
                <button type="button" aria-label={`Remove ${f.file.name}`} onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))}>×</button>
              </span>
            ))}
          </div>
        ))}
        <label className="kt-attach-links">
          Links (one per line)
          <textarea rows={2} value={links} onChange={(e) => setLinks(e.target.value)} placeholder="https://…" />
        </label>
      </fieldset>
      {preview && <TeamPick pick={pick} phases={phases} experts={experts} />}
      <div className="kt-start-actions">
        <button type="submit" className="kt-btn is-primary" disabled={busy || !text.trim()}>
          {busy ? 'Handing to the team…' : 'Hand to the team'}
        </button>
        {onCancel && (
          <button type="button" className="kt-btn" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
      {err && (
        <p className="kt-error" role="alert">
          {err}
        </p>
      )}
    </form>
  )
}

export function StopConfirm({ run, onConfirm, onCancel }: { run: RunDetail; onConfirm: () => Promise<void>; onCancel: () => void }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const live = run.roles.filter((l) => LIVE.has(l.status) || l.status === 'queued').length
  const confirm = async () => {
    setBusy(true)
    setErr('')
    try {
      await onConfirm()
    } catch (x) {
      setErr(errorText(x))
      setBusy(false)
    }
  }
  return (
    <div className="kt-confirm" role="alertdialog" aria-labelledby="kt-stop-title" aria-describedby="kt-stop-desc">
      <strong id="kt-stop-title">Stop "{run.title}"?</strong>
      <span id="kt-stop-desc">{live ? `The ${live} running and queued ${live === 1 ? 'agent' : 'agents'} will be stopped, and roles that have not started will not be sent out.` : 'Roles that have not started will not be sent out.'}</span>
      <span className="kt-confirm-actions">
        <button type="button" className="kt-btn is-danger is-solid" onClick={confirm} disabled={busy}>
          {busy ? 'Stopping…' : 'Confirm stop'}
        </button>
        <button type="button" className="kt-btn" onClick={onCancel} autoFocus>
          Cancel
        </button>
      </span>
      {err && (
        <p className="kt-error" role="alert">
          {err}
        </p>
      )}
    </div>
  )
}

/** A person at a gate, inside the page (the desktop app has no window.prompt): approve with an optional note for
 * everyone after it, or send it back with what to change. *skips*: the optional members the proposal leaves out (they
 * sit the run out once approved). *overrule*: a review that still says Needs changes with its rounds used up: approving it is
 * overruling the review (a reason is required), sending it back is one more round as the review says. */
/** The person's choice for each question of a gate, by question id (sent with Approve); a multi question's is the list of
 * the keys picked, in the options' order (`{"1": ["A", "C"]}`). */
export type GateAnswers = Record<string, { choice: string; text: string } | string[]>

/** The keys a multi question recommends ('A,C', 'A、C' or 'A'), those it has as options, in their order. */
export function recommended(q: GateQuestion): string[] {
  const keys = (q.recommend || '').split(/[\s,，、/]+/).filter(Boolean)
  return q.options.map((o) => o.key).filter((k) => keys.includes(k))
}

/** What the dialog keeps per question: a single choice (and the words of "Other"), or a multi question's picks. */
type Draft = { choice: string; text: string; picks: string[] }

const draftOf = (q: GateQuestion): Draft => {
  if (q.multi) {
    const rec = recommended(q)
    return { choice: '', text: '', picks: rec.length ? rec : [] }
  }
  return { choice: q.recommend || q.options[0]?.key || '', text: '', picks: [] }
}

/** The answers as the backend takes them: a multi question's picks in the options' order. */
export function answersOf(questions: GateQuestion[], drafts: Record<string, Draft>): GateAnswers {
  return Object.fromEntries(questions.map((q) => {
    const d = drafts[q.id] ?? draftOf(q)
    return [q.id, q.multi ? q.options.map((o) => o.key).filter((k) => d.picks.includes(k)) : { choice: d.choice, text: d.text }]
  }))
}

/** A branch option's name as its branch run will carry it: its label ('A Referee seat'), else its key and the start of its
 * text, as the engine names it (team.py _branch_off). */
export const branchName = (o: { key: string; text: string; label?: string }) => o.label || `${o.key} ${o.text.slice(0, 8)}`.trim()

/** A gate: Approve (with an answer for each question the role put to the person), Discuss (it answers; the gate stays open),
 * or Send back. What was said in a Discuss so far is shown in all three; at a writing role's gate, the stage's documents too. */
/** What a person has ticked and typed in an open gate dialog, kept while the page lives: the dialog is closed and opened again
 * when the board reloads or the run switches, and a pick (a second story to make) must not fall back to the recommendation. */
const GATE_DRAFTS = new Map<string, { note: string; answers: Record<string, Draft> }>()

export function GateDialog({ draftKey, label, who = '', tip = '', decision, preset, split, skips, report, onReport, overrule = false, questions = [], talk = [], outputs = [], example = '', onConfirm, onCancel }: {
  draftKey?: string; label: string; who?: string; tip?: string; decision: GateDecision; preset?: string; split?: { key: string; title: string; icon: string; assignment: string }[]
  skips?: { key: string; title: string; why: string }[]; report?: string; onReport?: () => void; overrule?: boolean
  questions?: GateQuestion[]; talk?: TalkLine[]; outputs?: { key: string; title: string; icon: string; onOpen: () => void }[]
  /** a member a review gate could send work back to, for the "Send back: …" example */
  example?: string
  onConfirm: (note: string, answers?: GateAnswers) => Promise<void>; onCancel: () => void
}) {
  const kept = draftKey ? GATE_DRAFTS.get(draftKey) : undefined
  const sameQuestions = !!kept && questions.every((q) => kept.answers[q.id]) && Object.keys(kept.answers).length === questions.length
  const [note, setNote] = useState(() => (sameQuestions ? kept!.note : ''))
  const [answers, setAnswers] = useState<Record<string, Draft>>(() => (sameQuestions ? kept!.answers : Object.fromEntries(questions.map((q) => [q.id, draftOf(q)]))))
  useEffect(() => {
    if (draftKey) GATE_DRAFTS.set(draftKey, { note, answers })
  }, [draftKey, note, answers])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const approve = decision === 'approve'
  const discuss = decision === 'discuss'
  const branchQ = approve ? questions.find((q) => q.multi && q.branch) : undefined
  const branchCount = branchQ ? (answers[branchQ.id]?.picks.length ?? 0) : 0
  const asking = approve && questions.length > 0
  const answer = (id: string, a: Partial<Draft>) => setAnswers((x) => ({ ...x, [id]: { ...x[id], ...a } }))
  const toggle = (id: string, key: string) => setAnswers((x) => {
    const picks = x[id]?.picks ?? []
    return { ...x, [id]: { ...x[id], picks: picks.includes(key) ? picks.filter((k) => k !== key) : [...picks, key] } }
  })
  const confirm = async () => {
    if (overrule && approve && !note.trim()) {
      setErr('The review still says Needs changes: overruling it requires a reason')
      return
    }
    if (discuss && !note.trim()) {
      setErr('Write what you want to ask or discuss')
      return
    }
    if (!approve && !discuss && !overrule && !note.trim()) {
      setErr('Say what to change')
      return
    }
    const none = asking ? questions.find((q) => q.multi && !(answers[q.id]?.picks.length)) : undefined
    if (none) {
      setErr(`Decision ${none.id}: pick at least one`)
      return
    }
    const blank = asking ? questions.find((q) => !q.multi && answers[q.id]?.choice === 'other' && !answers[q.id].text.trim()) : undefined
    if (blank) {
      setErr(`Decision ${blank.id}: you chose "Other"; write your decision`)
      return
    }
    setBusy(true)
    setErr('')
    try {
      await (asking ? onConfirm(note.trim(), answersOf(questions, answers)) : onConfirm(note.trim()))
      if (draftKey) GATE_DRAFTS.delete(draftKey)
    } catch (x) {
      setErr(errorText(x))
      setBusy(false)
    }
  }
  const title = discuss ? `Discuss ${label}` : overrule ? (approve ? `Approve ${label} anyway` : `Send back ${label} for another round`) : approve ? `Approve ${label}` : `Send back ${label}`
  const lead = discuss
    ? `Write what you want to ask or discuss. ${who || 'It'} will answer and, if needed, change its own documents; the gate stays open until you approve or send back.`
    : overrule ? (approve ? 'The review still says Needs changes and the rounds for sending back are used up. Approving overrules the review and lets the work through: give your reason; it is recorded on the sign-off sheet and the later roles carry on.' : 'One more round following the review: if you do not say who to send it back to, it goes back to the members the review named; your comment goes to them as well, and where it conflicts with the review, yours wins. After the changes the review looks again, then it comes back here.')
      : report !== undefined ? (approve ? 'After approval, the later roles start. Your comment is recorded on the sign-off sheet.' : `Say who to send it back to and what to change ("Send back: ${example || 'role name'}"). After the changes the review looks again, then it comes back here.`)
        : approve ? (asking ? (questions.some((q) => q.multi) ? 'After approval, the orchestrator starts the next phase according to this division of work. Answer each item below by its type (pick one for a single-choice question, tick several for a multi-choice one; the default is its recommendation); your decisions and comment go to every agent after it.' : 'After approval, the orchestrator starts the next phase according to this division of work. Pick one answer for each item below (the default is its recommendation); your decisions and comment go to every agent after it.') : 'After approval, the orchestrator starts the next phase according to this division of work. You can write a comment here; it goes to every agent after it (optional).')
          : 'Write what to change; it will rewrite following your comment, then hand it back to you for approval.'
  return (
    <div className={`kt-confirm kt-gate-dialog${approve ? ' is-approve' : ''}${discuss ? ' is-discuss' : ''}`} role="dialog" aria-labelledby="kt-gate-title" data-testid="kt-gate-dialog">
      <strong id="kt-gate-title">{title}</strong>
      <span>{lead}</span>
      {tip && !discuss && <p className="kt-gate-tip kt-dim" data-testid="kt-gate-tip">{tip}</p>}
      {outputs.length > 0 && (
        <p className="kt-gate-docs" data-testid="kt-gate-docs">
          <span className="kt-dim">This phase's outputs:</span>
          {outputs.map((o) => (
            <button key={o.key} type="button" className="kt-chip-link" onClick={o.onOpen}>
              <RoleIcon role={o.icon || o.key} size={13} /> {o.title} ↗
            </button>
          ))}
        </p>
      )}
      {asking && (
        <div className="kt-gate-questions" data-testid="kt-gate-questions">
          {questions.map((q) => {
            const a = answers[q.id] ?? draftOf(q)
            if (q.multi) return <MultiQuestion key={q.id} q={q} picks={a.picks} onToggle={(k) => toggle(q.id, k)} />
            const differs = !!q.recommend && a.choice !== q.recommend
            return (
              <fieldset key={q.id} className="kt-gate-q" aria-label={`Decision ${q.id}`}>
                <legend>
                  <b>Decision {q.id}</b> {q.q}
                </legend>
                {q.options.map((o) => (
                  <label key={o.key} className={a.choice === o.key ? 'is-picked' : undefined}>
                    <input type="radio" name={`q-${q.id}`} checked={a.choice === o.key} onChange={() => answer(q.id, { choice: o.key })} />
                    <span>
                      {o.sample && <img className="kt-gate-thumb" src={paths.sample(o.sample, 'poster')} alt={`Sample: ${o.label || o.text}`} loading="lazy" />}
                      {o.key}. {o.text}
                      {o.key === q.recommend && <em className="kt-gate-rec">Recommended</em>}
                    </span>
                  </label>
                ))}
                <label className={a.choice === 'other' ? 'is-picked' : undefined}>
                  <input type="radio" name={`q-${q.id}`} checked={a.choice === 'other'} onChange={() => answer(q.id, { choice: 'other' })} />
                  <span>Other</span>
                  {a.choice === 'other' && <input className="kt-gate-other" aria-label={`Decision ${q.id}, other answer`} value={a.text} maxLength={300} onChange={(e) => answer(q.id, { text: e.target.value })} placeholder="Write your decision" />}
                </label>
                {(q.why || differs) && (
                  <span className="kt-dim">
                    {q.why && `Reason for the recommendation: ${q.why}`}
                    {differs && <b className="kt-gate-differs">{q.why ? '; ' : ''}differs from the recommendation ({q.recommend})</b>}
                  </span>
                )}
              </fieldset>
            )
          })}
        </div>
      )}
      {talk.length > 0 && (
        <ol className="kt-gate-talk" aria-label="Discussion record" data-testid="kt-gate-talk">
          {talk.map((t, i) => (
            <li key={i} className={t.who === 'person' ? 'is-person' : 'is-agent'}>
              <b>{t.who === 'person' ? 'You' : who || 'It'}</b>
              <div className="kt-gate-talk-text">{t.who === 'agent' ? <MarkdownRenderer content={t.text} /> : t.text}{t.changed ? <em className="kt-dim">(changed the document)</em> : null}</div>
            </li>
          ))}
        </ol>
      )}
      {report !== undefined && !discuss && (
        <div className="kt-gate-report">
          <b>{overrule ? 'The review still says Needs changes: ' : 'Review verdict: '}</b>
          {report || '(no verdict)'}
          {onReport && (
            <button type="button" className="kt-btn" onClick={onReport}>
              See the full review report
            </button>
          )}
        </div>
      )}
      {split && split.length > 0 && !discuss && (
        <ul className="kt-gate-split" aria-label="Division of work proposal">
          {split.map((m) => (
            <li key={m.key}>
              <RoleIcon role={m.icon || m.key} size={14} /> <b>{m.title}</b> {m.assignment}
            </li>
          ))}
        </ul>
      )}
      {skips && skips.length > 0 && !discuss && (
        <ul className="kt-gate-split is-out" aria-label="Members left out this run" data-testid="kt-gate-skips">
          {skips.map((m) => (
            <li key={m.key}>
              <RoleIcon role={m.key} size={14} /> <b>{m.title}</b> left out this run: {m.why}
            </li>
          ))}
          <li className="kt-dim">After approval they sit this run out and the checks that belong to them are not run; to keep them, send it back and say whom you want.</li>
        </ul>
      )}
      <textarea className="kt-gate-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={discuss ? 'For example: why is B recommended for question 2? What would changing it to A affect?' : overrule && approve ? 'For example: I accept the risk, because…' : approve ? 'For example: add one more requirement' : 'For example: replace the numbers in unit 4 with sourced ones'} autoFocus aria-label={discuss ? 'Discussion' : 'Comment'} />
      <span className="kt-confirm-actions">
        {preset && note !== preset && !discuss && (
          <button type="button" className="kt-btn" onClick={() => setNote(preset)} title={preset}>
            Fill in the preset comment
          </button>
        )}
        <button type="button" className={`kt-btn is-solid${approve || discuss ? ' is-primary' : ' is-danger'}`} onClick={confirm} disabled={busy}>
          {busy ? 'Submitting…' : discuss ? 'Send' : overrule && approve ? 'Confirm overrule and approve' : approve ? `Confirm approval${branchCount ? ` (make ${branchCount} ${branchCount === 1 ? 'film' : 'films'})` : ''}` : 'Confirm send back'}
        </button>
        <button type="button" className="kt-btn" onClick={onCancel}>
          Cancel
        </button>
      </span>
      {err && (
        <p className="kt-error" role="alert">
          {err}
        </p>
      )}
    </div>
  )
}

/** A question the person may answer with several picks. A branch question: two picks or more split the run, one branch
 * run per pick (its label names it, its form goes into that branch's project.json); one pick goes on as usual. */
function MultiQuestion({ q, picks, onToggle }: { q: GateQuestion; picks: string[]; onToggle: (key: string) => void }) {
  const rec = recommended(q)
  const ordered = q.options.filter((o) => picks.includes(o.key))
  const differs = rec.length > 0 && (ordered.length !== rec.length || ordered.some((o) => !rec.includes(o.key)))
  return (
    <fieldset className={`kt-gate-q is-multi${q.branch ? ' is-branch' : ''}`} aria-label={`Decision ${q.id}`}>
      <legend>
        <b>Decision {q.id}</b> {q.q} <em className="kt-dim">(pick several)</em>
      </legend>
      {q.branch && <span className="kt-gate-branch-hint">Tick several directions to open that many branches, made in parallel up to the animatic and then compared; tick one and the run goes on as usual</span>}
      {q.options.map((o) => (
        <label key={o.key} className={picks.includes(o.key) ? 'is-picked' : undefined}>
          <input type="checkbox" name={`q-${q.id}`} checked={picks.includes(o.key)} onChange={() => onToggle(o.key)} />
          <span>
            {o.key}. {o.text}
            {rec.includes(o.key) && <em className="kt-gate-rec">Recommended</em>}
            {q.branch && <span className="kt-tag kt-gate-chip-label" title="When two or more are ticked, this branch has this name">Branch {branchName(o)}</span>}
            {o.form && <span className="kt-tag kt-gate-chip-form" title="The form written in this branch's project.json">Form {o.form}</span>}
          </span>
        </label>
      ))}
      <span className="kt-dim" data-testid="kt-gate-picks">
        {ordered.length === 0 ? 'None ticked yet' : q.branch && ordered.length > 1
          ? `${ordered.length} ticked: after approval it splits into ${ordered.length} branches (${ordered.map((o) => `Branch ${branchName(o)}`).join(', ')})`
          : `Ticked ${ordered.map((o) => o.key).join(', ')}`}
        {q.why && `; reason for the recommendation: ${q.why}`}
        {differs && <b className="kt-gate-differs">; differs from the recommendation ({rec.join(', ')})</b>}
      </span>
    </fieldset>
  )
}

// ---------------------------------------------------------------------------------------------
// the empty board
// ---------------------------------------------------------------------------------------------

/** No run yet: one plain line, and the form. */
export function EmptyStart({ onStart, preview, styles }: { onStart: StartFn; preview?: PreviewFn; styles?: StyleList | null }) {
  return (
    <section className="kt-empty is-plain" data-testid="kt-empty" aria-label="No runs yet">
      <p className="kt-empty-line">No runs yet. Write a requirement and hand it to the team.</p>
      <StartForm onStart={onStart} preview={preview} styles={styles} />
    </section>
  )
}

// ---------------------------------------------------------------------------------------------
// the team's experts
// ---------------------------------------------------------------------------------------------

const EXPERT_STATE = {
  busy: { label: 'Working', hint: 'Its agent is working' },
  used: { label: 'Called', hint: 'The orchestrator has already given it work' },
  team: { label: 'Standing by', hint: 'This team has tasks for it; its turn has not come yet' },
  none: { label: 'Sitting out', hint: 'None of its roles take part this run' },
  absent: { label: 'Not added', hint: 'This team needs it, but Crew\'s Agents page does not have this member yet: add it from its template on the Agents page (until then the template of the same name stands in)' },
} as const

/** The team's experts (run.experts, in role order), each in one state: at work, called, its turn not yet, its member not
 * on Crew's Agents page yet, or every role of it sitting this run out. A member on the page that no role needs is shown
 * too (Added). */
export function ExpertStrip({ run }: { run: RunDetail }) {
  const experts = run.experts ?? []
  if (!experts.length) return null
  const members = run.crew_members ? new Set(run.crew_members) : null
  const of = (key: string) => run.roles.filter((l) => l.status !== 'skipped' && expertKeys(l).includes(key))
  const extra = (run.crew_members ?? []).filter((m) => !experts.some((a) => a.key === m) && !run.roles.some((l) => l.member === m))
  const inUse = experts.filter((a) => of(a.key).length > 0).length
  return (
    <section className="kt-experts" aria-label="This team's experts" data-testid="kt-experts">
      <span className="kt-experts-title">
        This team's {experts.length} {experts.length === 1 ? 'expert' : 'experts'} · {inUse} in use this run
      </span>
      <ul className="kt-experts-list">
        {experts.map((a) => {
          const lanes = of(a.key)
          const absent = members !== null && lanes.some((l) => l.member && !members.has(l.member))
          const state = !lanes.length ? 'none' : lanes.some((l) => LIVE.has(l.status) || l.status === 'queued') ? 'busy' : lanes.some((l) => l.status !== 'waiting') ? 'used' : absent ? 'absent' : 'team'
          const who = lanes.map((l) => l.title).join(', ')
          const hint = state === 'none' ? 'None of its roles take part this run' : EXPERT_STATE[state].hint
          return (
            <li key={a.key} className={`kt-expert is-${state}`} data-state={state} title={`${a.name} (${a.key}): ${hint}${who ? `; this run: ${who}` : ''}`}>
              <b>
                {a.name}
                {lanes.length > 1 ? ` ×${lanes.length}` : ''}
              </b>
              <small>{EXPERT_STATE[state].label}</small>
            </li>
          )
        })}
        {extra.length > 0 && (
          <li className="kt-expert is-none is-custom is-joined" data-state="joined" title={`${extra.join(', ')}: on Crew's Agents page, but this team has no task for ${extra.length === 1 ? 'it' : 'them'}`}>
            <b>+{extra.length} more {extra.length === 1 ? 'member' : 'members'}</b>
            <small>Added, not used here</small>
          </li>
        )}
      </ul>
    </section>
  )
}
