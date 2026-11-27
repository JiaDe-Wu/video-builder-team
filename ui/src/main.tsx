/**
 * video-builder-team page: the Video Builder team's task board. One requirement in, a team of agents makes the film phase by phase
 * (run.phases), a person decides at its gates, the machine checks it, and a person signs it off at the end.
 *
 * Polls GET /board every 2 s (board/useBoard.ts) and renders only that contract (types.ts): the top bar with the
 * counters a person running the work looks at (progress, waiting on, checks, elapsed time), the team's experts, the knowledge source, the team
 * graph (with the particle layer), the final film and still frames, the merge conveyor, one lane per role, the checks and the event feed. Each
 * poll's snapshot is diffed against the previous one (board/diff.ts): new events become particles and node flashes,
 * changed checks flip, changed lanes and new merges get a one-time highlight. The first snapshot is history and never
 * animates.
 *
 * The default export is the app: its bar (its name) over this board; nav.ts says which run and where the URL opens it.
 * Click a role anywhere to look at that role only; Follow follows the most active lane. Reduced motion: nothing flies or
 * pulses, states still change. Replay (board/Replay.tsx) shows a finished run again from its event log; while it plays the
 * board's write actions are off and the polls do not animate.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAppApi } from '@kirocrew/app-sdk'
import type { BranchRef, GateDecision, GateResult, ProductionSettings, RunDetail, RoutePick, StyleList } from './types'
import { Conveyor } from './board/Conveyor'
import type { BoardDiff } from './board/diff'
import type { Item } from './board/engine'
import { EventFeed } from './board/EventFeed'
import { LIVE, POLL_MS, isRunActive, paths, phasesOf } from './board/format'
import { FolderPanel } from './board/Folder'
import { OutputsDrawer, type OutputsTarget } from './board/Outputs'
import { EmptyStart, ExpertStrip, GateDialog, Kpis, StartForm, StopConfirm, TopBar, type Attachment, type GateAnswers, type PreviewFn } from './board/Header'
import { ClockContext, useReducedMotion, type SnapshotClock } from './board/hooks'
import { Lanes } from './board/Lanes'
import { layoutGraph, visibleGraph } from './board/layout'
import { BOARD_CSS } from './board/styles'
import { TeamGraph, gateState, type FlashMap } from './board/TeamGraph'
import { TestWall } from './board/TestWall'
import { errorText, useBoard } from './board/useBoard'
import { RoleIcon } from './board/RoleIcon'
import { KnowledgePanel } from './board/Knowledge'
import { SignOff } from './board/SignOff'
import { ReplayBar, useReplay } from './board/Replay'
import { MediaPanel } from './board/Media'
import { PreviewStrip } from './board/Previews'
import { SampleShelf, SampleWindow } from './board/Samples'
import { BranchCards, BranchCompare, BranchedBanner } from './board/Branches'
import { LibraryWindow } from './board/Library'
import { SETUP_CSS, SetupPanel } from './board/Setup'
import { AppBar, APP_CSS } from './AppBar'
import { KIT_CSS } from './kit'
import { parseEntry, searchOf, type BoardEntry } from './nav'

interface Effects {
  run: string | null
  flips: Record<string, number>
  flashes: FlashMap
  bumps: Record<string, number>
  merges: ReadonlySet<string>
  fresh: ReadonlySet<number>
  announce: string
}

const NO_EFFECTS: Effects = { run: null, flips: {}, flashes: {}, bumps: {}, merges: new Set(), fresh: new Set(), announce: '' }

/** Fold one poll's diff into the one-shot effects (each counter is a key that replays an animation). */
export function applyDiff(f: Effects, d: BoardDiff): Effects {
  if (d.first || f.run !== d.run) return { ...NO_EFFECTS, run: d.run }
  const flips = { ...f.flips }
  for (const x of d.flips) flips[x.id] = (flips[x.id] ?? 0) + 1
  const flashes = { ...f.flashes }
  for (const x of d.flashes) flashes[x.target] = { n: (flashes[x.target]?.n ?? 0) + 1, tone: x.tone }
  const bumps = { ...f.bumps }
  for (const x of d.lanes) bumps[x.key] = (bumps[x.key] ?? 0) + 1
  return { run: d.run, flips, flashes, bumps, merges: new Set(d.merges), fresh: new Set(d.fresh.map((e) => e.seq)), announce: d.announce ?? f.announce }
}

/** The lane follow mode looks at: the live one that did something last, else the newest event's role. */
export function mostActive(run: RunDetail): string | null {
  let best: string | null = null
  let bestAt = -Infinity
  for (const l of run.roles) {
    if (!LIVE.has(l.status) && l.status !== 'queued') continue
    const at = l.agent?.last_activity ?? l.agent?.started ?? l.started_at ?? 0
    if (at > bestAt) {
      bestAt = at
      best = l.key
    }
  }
  if (best) return best
  for (let i = run.events.length - 1; i >= 0; i--) {
    const r = run.events[i].role
    if (r && run.roles.some((l) => l.key === r)) return r
  }
  return null
}

/** Structure only: the graph is laid out again only when roles, edges, phases or experts change, never per poll. */
const structureKey = (run: RunDetail) => `${run.roles.map((l) => `${l.key}${l.status === 'skipped' ? '-' : ''}<${l.depends_on.join(',')}`).join(';')}|${run.edges.map((e) => e.join('>')).join(';')}|${(run.phases ?? []).map((p) => `${p.key}:${p.gates.join(',')}`).join(';')}|${(run.experts ?? []).map((e) => e.key).join(',')}`

type TeamPageProps = {
  pollMs?: number
  entry?: BoardEntry
  /** a run picked in the board's picker: the URL's entry says that run now */
  onPick?: (rid: string) => void
  /** inside the app: its bar carries the name */
  inApp?: boolean
}

export function TeamPage({ pollMs = POLL_MS, entry, onPick, inApp = false }: TeamPageProps = {}) {
  const api = useAppApi()
  const reducedMotion = useReducedMotion()
  const [selected, setSelected] = useState<string | null>(entry?.run ?? null)
  const [focus, setFocus] = useState<string | null>(entry?.gate ?? entry?.role ?? null)
  const [phase, setPhase] = useState<string | null>(entry?.phase ?? null) // checked against the run's phases once it is in
  const [follow, setFollow] = useState(false)
  const [startOpen, setStartOpen] = useState(!!entry?.new)
  const [stopAsk, setStopAsk] = useState(false)
  const [gateAsk, setGateAsk] = useState<{ role: string; decision: GateDecision } | null>(null)
  const [outputs, setOutputs] = useState<OutputsTarget | null>(null)
  const [retryErr, setRetryErr] = useState('')
  const [folderOpen, setFolderOpen] = useState(false)
  const [fx, setFx] = useState<Effects>(NO_EFFECTS)
  const feed = useRef<((items: Item[]) => void) | null>(null)
  const rootRef = useRef<HTMLDivElement | null>(null)

  const replaying = useRef(false)
  const animate = useCallback((d: BoardDiff) => {
    if (d.items.length) feed.current?.(d.items)
    setFx((f) => applyDiff(f, d))
  }, [])
  // while a replay plays, the animations are the replay's; the polls of the finished run change nothing anyway
  const onDiff = useCallback((d: BoardDiff) => void (replaying.current || animate(d)), [animate])
  const { board, error, missing, loading, receivedAt, reload } = useBoard(api, { run: selected, pollMs, onDiff })
  const rp = useReplay(api, board?.run ?? null, animate)
  replaying.current = !!rp.id
  const inReplay = !!rp.run
  const run = rp.run ?? board?.run ?? null
  const phases = phasesOf(run)
  useEffect(() => {
    if (phase && run && !phases.some((p) => p.key === phase)) setPhase(null) // a phase this run does not have (an old link)
  }, [run?.id, phases, phase]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setFx(NO_EFFECTS), [rp.id])
  // the way in: once the board shows the run asked for, its replay starts (at a moment of a finished run: paused there),
  // or the page goes to its sign-off sheet, its checks, its counters, or the team graph (a gate, a role, a phase)
  const entered = useRef(false)
  const moment = useRef(false)
  useEffect(() => {
    if (entered.current || !entry?.run || board?.run?.id !== entry.run) return
    entered.current = true
    moment.current = !isRunActive(board.run.status) && (entry.at !== undefined || !!entry.phase)
    if (entry.replay || moment.current) rp.start()
    const where = entry.focus === 'signoff' ? '#kt-signoff' : entry.focus === 'tests' ? '[data-testid="kt-wall"]' : entry.focus === 'cost' ? '.kt-kpis' : entry.focus === 'lanes' ? '[data-testid="kt-lanes"]'
      : entry.gate || entry.role || entry.phase || moment.current ? '[data-testid="kt-graph"]' : ''
    if (where) setTimeout(() => rootRef.current?.querySelector(where)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }, [board?.run?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const sped = useRef(false)
  useEffect(() => {  // once the replay's events are in (its span known)
    if (!rp.id || !rp.span || sped.current) return
    sped.current = true
    if (entry?.replay) rp.setSpeed(entry.replay)
    if (!moment.current || !board?.run || !rp.span) return
    const r = board.run, span = rp.span
    let t: number | null = entry?.at !== undefined ? r.started_at + entry.at : null
    if (t === null && phase) {  // a phase: where its first role was set to work
      const ts = r.roles.filter((l) => l.phase === phase && l.started_at).map((l) => l.started_at as number)
      t = ts.length ? Math.min(...ts) : null
    }
    if (t !== null) {
      rp.seek(Math.max(span.start, Math.min(t, span.end)))
      if (!entry?.replay) rp.pause()
    }
    // the replay bar came in above the graph: look at the graph again once the board has its moment
    setTimeout(() => rootRef.current?.querySelector(entry?.focus === 'signoff' ? '#kt-signoff' : '[data-testid="kt-graph"]')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 200)
  }, [rp.id, rp.span]) // eslint-disable-line react-hooks/exhaustive-deps
  // a picked run that the board no longer has (run: null although runs exist): back to the default
  useEffect(() => {
    if (board && !board.run && board.runs.length > 0 && selected) setSelected(null)
  }, [board, selected])

  const structure = run ? structureKey(run) : ''
  // laid out again only when the structure changes, not on every snapshot
  const lay = useMemo(() => {
    if (!run) return null
    const shown = visibleGraph(run.roles, run.edges) // a role sitting this run out is not in the flow
    return layoutGraph(shown.roles, shown.edges, { phases: phasesOf(run), experts: run.experts })
  }, [structure])
  const liveClock: SnapshotClock = useMemo(() => ({ at: board?.at ?? Date.now() / 1000, receivedAt: receivedAt || Date.now() }), [board?.at, receivedAt])
  const clock = rp.clock ?? liveClock

  const onRole = useCallback((key: string) => setFocus((f) => (f === key ? null : key)), [])
  const followKey = follow && run ? mostActive(run) : null

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (outputs) setOutputs(null)
      else {
        setFocus(null)
        setPhase(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [outputs])

  const start = useCallback(
    async (requirement: string, attachments?: Attachment[], settings?: ProductionSettings) => {
      const body = { requirement, ...(attachments?.length ? { attachments } : {}), ...(settings ? { settings } : {}) }
      const res = await api.post<{ run?: string } | null>(paths.runs(), body)
      const id = typeof res?.run === 'string' ? res.run : null
      setStartOpen(false)
      setFocus(null)
      // the new run, or (no id in the answer) the backend's default: the newest active run
      setSelected(id)
      reload()
    },
    [api, reload],
  )
  const stop = useCallback(async () => {
    if (!run) return
    await api.post(paths.stop(run.id), {})
    setStopAsk(false)
    reload()
  }, [api, run, reload])

  const pickRun = useCallback((id: string) => {
    setSelected(id)
    setFocus(null)
    setPhase(null)
    setStopAsk(false)
    setOutputs(null)
    onPick?.(id)
  }, [onPick])
  const openOutputs = useCallback((role: string, path?: string | null) => setOutputs({ role, path: path ?? null }), [])
  const retry = useCallback(
    async (role?: string) => {
      if (!run) return
      setRetryErr('')
      try {
        await api.post(paths.retry(run.id), role ? { roles: [role] } : {})
      } catch (e) {
        setRetryErr(errorText(e))
      }
      reload()
    },
    [api, run, reload],
  )

  // a gate's branch question got two picks or more: the run split; the board goes to the first branch and says so
  const [split, setSplit] = useState<{ gate: string; branches: BranchRef[]; error: string } | null>(null)
  const [compareFor, setCompareFor] = useState<string | null>(null)
  const gate = useCallback(
    async (note: string, answers?: GateAnswers) => {
      if (!run || !gateAsk) return
      const res = await api.post<GateResult | null>(paths.gate(run.id), { role: gateAsk.role, decision: gateAsk.decision, note, ...(answers ? { answers } : {}) })
      setGateAsk(null)
      const made = Array.isArray(res?.branches) ? res.branches : []
      if (gateAsk.decision === 'approve' && made.length > 0) {
        const l = run.roles.find((x) => x.key === gateAsk.role)
        setSplit({ gate: l?.gate_label || l?.title || gateAsk.role, branches: made, error: res?.error ?? '' })
        pickRun(made[0].id)
      }
      reload()
    },
    [api, run, gateAsk, reload, pickRun],
  )
  const gateLane = gateAsk && run ? run.roles.find((l) => l.key === gateAsk.role) : undefined
  // switching runs: the gate dialog and stop confirmation opened on the previous run do not carry over (otherwise "Approve" would pop up on a finished run)
  const runId = run?.id
  useEffect(() => {
    setGateAsk(null)
    setStopAsk(false)
  }, [runId])
  // the "Send back: …" example of a review gate: the first member it reads that writes
  const gateExample = gateLane && run ? gateLane.depends_on.map((k) => run.roles.find((l) => l.key === k)).find((l) => l && l.writable.length > 0 && l.status !== 'skipped')?.title ?? '' : ''
  // at a writing role's gate, the documents of its phase
  const gateDocs = gateLane && run && gateLane.writable.length > 0
    ? run.roles.filter((l) => l.phase === gateLane.phase && l.writable.length > 0 && (l.status === 'merged' || l.key === gateLane.key))
      .map((l) => ({ key: l.key, title: l.title, icon: l.icon, onOpen: () => openOutputs(l.key) }))
    : []
  const sign = useCallback(
    async (by: string, note: string) => {
      if (!run) return
      await api.post(paths.signoff(run.id), { by, note })
      reload()
    },
    [api, run, reload],
  )
  const [styles, setStyles] = useState<StyleList | null>(null)
  const boardReady = Boolean(board)
  useEffect(() => {
    if (!boardReady) return // let the board's first request go out first
    let live = true
    api.get<StyleList>(paths.styles()).then((d) => live && setStyles(d)).catch(() => live && setStyles(null))
    return () => {
      live = false
    }
  }, [api, boardReady])
  const preview = useCallback<PreviewFn>((requirement) => api.post<RoutePick>(paths.route(), { requirement }), [api])
  const hide = useCallback(
    async (id: string) => {
      await api.post(paths.hide(id), {})
      setSelected(null)
      reload()
    },
    [api, reload],
  )
  const [samplesOpen, setSamplesOpen] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [cleanupMsg, setCleanupMsg] = useState('')
  const cleanup = useCallback(async () => {
    setCleanupMsg('Cleaning up…')
    try {
      const r = await api.post<{ sessions: number; folders: number }>(paths.cleanup(), {})
      setCleanupMsg(`Cleaned up ${r.sessions} finished sessions and collapsed ${r.folders} empty folders`)
    } catch (e) {
      setCleanupMsg(errorText(e))
    }
  }, [api])

  return (
    <div
      ref={rootRef}
      className={`kt-root${follow ? ' is-following' : ''}${run && isRunActive(run.status) ? ' is-live' : ''}`}
      data-testid="kt-root"
      data-motion={reducedMotion ? 'reduce' : undefined}
    >
      <style>{BOARD_CSS}</style>
      <style>{KIT_CSS}</style>
      <style>{SETUP_CSS}</style>
      <ClockContext.Provider value={clock}>
        <TopBar
          board={board}
          run={run}
          follow={follow}
          startOpen={startOpen}
          onSelect={pickRun}
          onFollow={() => setFollow((v) => !v)}
          onStart={() => setStartOpen((v) => !v)}
          onStop={() => setStopAsk(true)}
          onOutputs={(t) => setOutputs(t)}
          onRetry={run?.status === 'branched' ? undefined : () => void retry()}
          onFolder={() => setFolderOpen((v) => !v)}
          onCleanup={() => void cleanup()}
          onHide={(id) => void hide(id)}
          onReplay={rp.start}
          inApp={inApp}
          onMedia={() => rootRef.current?.querySelector('#kt-media')?.scrollIntoView?.({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })}
          onSamples={() => setSamplesOpen(true)}
          onLibrary={() => setLibraryOpen(true)}
          replaying={!!rp.id}
          folderOpen={folderOpen}
        />
        {rp.id && <ReplayBar rp={rp} />}
        {split && (
          <div className="kt-banner is-split" role="status" data-testid="kt-split">
            <span>
              Split at "{split.gate}" into {split.branches.length} branches: {split.branches.map((b) => `Branch ${b.label}`).join(', ')}. You are looking at Branch {split.branches[0].label}. Each branch continues on its own and stops at the Greenlight gate for you to compare.
            </span>
            {split.error && <span className="kt-warn">{split.error}</span>}
            <button type="button" className="kt-btn is-small" onClick={() => setCompareFor(split.branches[0].id)}>
              Compare side by side
            </button>
            <button type="button" className="kt-btn is-small" onClick={() => setSplit(null)} aria-label="Dismiss">
              ✕
            </button>
          </div>
        )}
        {cleanupMsg && (
          <p className="kt-dim kt-cleanup-msg" role="status" onClick={() => setCleanupMsg('')}>
            {cleanupMsg}
          </p>
        )}
        {folderOpen && run && <FolderPanel api={api} run={run.id} folder={run.folder} onClose={() => setFolderOpen(false)} />}
        {retryErr && (
          <div className="kt-banner is-error" role="alert">
            Retry failed: {retryErr}
          </div>
        )}
        {error && (
          <div className="kt-banner" role="status">
            {missing ? 'The backend has no board endpoint yet (GET /board returned 404)' : `Board refresh failed: ${error}`}
            {board ? ', showing the last data received' : ''}
          </div>
        )}
        {!inReplay && <SetupPanel api={api} onReady={reload} />}
        {!board && loading && <p className="kt-loading">Connecting to the board…</p>}
        {!inReplay && startOpen && run && <StartForm onStart={start} preview={preview} styles={styles} onCancel={() => setStartOpen(false)} phases={phases} experts={run.experts} />}
        {!inReplay && stopAsk && run && <StopConfirm run={run} onConfirm={stop} onCancel={() => setStopAsk(false)} />}
        {gateAsk && run && (gateLane?.gate === 'pending' || gateLane?.gate === 'discussing') && <GateDialog draftKey={`${run.id}:${gateAsk.role}:${gateAsk.decision}`} key={`${gateAsk.role}-${gateAsk.decision}-${gateLane?.talk.length ?? 0}`} label={gateLane?.gate_label || gateLane?.title || gateAsk.role} who={gateLane?.title} tip={gateLane?.gate_tip} questions={gateLane?.questions} talk={gateLane?.talk} outputs={gateDocs.length > 1 ? gateDocs : []} decision={gateAsk.decision} preset={gateAsk.decision === 'discuss' ? undefined : (gateAsk.decision === 'revise' ? gateLane?.gate_revise_preset : gateLane?.gate_preset) || undefined} split={gateLane && gateLane.writable.length === 0 ? undefined : run.roles.filter((l) => l.key !== gateAsk.role && l.status !== 'skipped' && !(l.key in run.plan_skip)).map((l) => ({ key: l.key, title: l.title, icon: l.icon, assignment: l.assignment }))} skips={gateLane && gateLane.writable.length > 0 ? Object.entries(run.plan_skip).map(([k, why]) => ({ key: k, title: run.roles.find((l) => l.key === k)?.title ?? k, why })) : undefined} overrule={gateLane?.overrule} example={gateExample} report={gateLane && gateLane.writable.length === 0 ? gateLane.summary || '' : undefined} onReport={gateLane && gateLane.writable.length === 0 ? () => openOutputs(gateLane.key) : undefined} onConfirm={gate} onCancel={() => setGateAsk(null)} />}
        {board && !run && board.runs.length === 0 && <EmptyStart onStart={start} preview={preview} styles={styles} />}
        {board && !run && <SampleShelf api={api} onLibrary={() => setLibraryOpen(true)} />}
        {samplesOpen && <SampleWindow api={api} onClose={() => setSamplesOpen(false)} />}
        {libraryOpen && <LibraryWindow api={api} onClose={() => setLibraryOpen(false)} />}
        {compareFor && <BranchCompare api={api} rid={compareFor} onClose={() => setCompareFor(null)} onPick={pickRun} onChanged={reload} />}
        {run && lay && !(startOpen && !inReplay) && ( // while the new-requirement form is open, do not keep showing the previous run's content below it
          <>
            {run.status === 'branched' && <BranchedBanner run={run} onPick={pickRun} onCompare={() => setCompareFor(run.id)} />}
            <Kpis key={`${run.id}${inReplay ? ':replay' : ''}`} run={run} onRole={onRole} api={api} />
            {!inReplay && (run.parent || (run.branches?.length ?? 0) > 0) && <BranchCards key={`branches-${run.id}`} api={api} run={run} onPick={pickRun} onCompare={() => setCompareFor(run.id)} />}
            <PreviewStrip key={`previews-${run.id}`} run={run} api={api} onSamples={() => setSamplesOpen(true)} />
            <ExpertStrip run={run} />
            <KnowledgePanel run={run} onRole={onRole} />
            {!isRunActive(run.status) && run.status !== 'branched' && run.tests.total > 0 && <SignOff run={run} onSign={sign} />}
            <div className="kt-body">
              <div className="kt-col">
                <TeamGraph key={`${run.id}${inReplay ? ':replay' : ''}`} run={run} lay={lay} focus={focus} onRole={onRole} flashes={fx.flashes} reducedMotion={reducedMotion} feed={feed} onRetry={inReplay || run.imported || run.status === 'branched' ? undefined : (k) => void retry(k)} onGate={inReplay ? undefined : (k, d) => setGateAsk({ role: k, decision: d })} onOutputs={(k) => openOutputs(k)} phase={phase} onPhase={(p) => { setFocus(null); setPhase((x) => (x === p ? null : p)) }} />
                {focus && <FocusBar run={run} focus={focus} onClear={() => setFocus(null)} />}
                {!focus && phase && <PhaseBar run={run} phase={phase} onClear={() => setPhase(null)} />}
                <MediaPanel key={`media-${run.id}`} run={run} />
                <Conveyor run={run} fresh={fx.merges} focus={focus} onRole={onRole} />
                <Lanes run={run} focus={focus} phase={phase} follow={followKey} bumps={fx.bumps} onRole={onRole} reducedMotion={reducedMotion} onOutputs={openOutputs} onRetry={inReplay || run.imported || run.status === 'branched' ? undefined : (k) => void retry(k)} />
              </div>
              <aside className="kt-side" aria-label="Checks and events">
                <TestWall tests={run.tests} roles={run.roles} focus={focus} onRole={onRole} flips={fx.flips} />
                <EventFeed run={run} focus={focus} onRole={onRole} fresh={fx.fresh} />
              </aside>
            </div>
          </>
        )}
        {run && outputs && <OutputsDrawer api={api} run={run} target={outputs} onTarget={setOutputs} onClose={() => setOutputs(null)} />}
        <div className="kt-sr" aria-live="polite" data-testid="kt-announce">
          {fx.announce}
        </div>
      </ClockContext.Provider>
    </div>
  )
}

const GATE_WORD = { approved: 'Approved', pending: 'Waiting for approval', discussing: 'In discussion', ahead: 'Not reached' } as const

/** A phase picked out on the board: which, how many roles, its gates (a phase may have two) and where each stands. */
function PhaseBar({ run, phase, onClear }: { run: RunDetail; phase: string; onClear: () => void }) {
  const p = phasesOf(run).find((x) => x.key === phase)
  const n = run.roles.filter((l) => l.status !== 'skipped' && l.phase === phase).length
  const gates = (p?.gates ?? []).map((g) => ({ label: g, ...gateState(g, run.roles) }))
  return (
    <div className="kt-focuschip" role="status" data-testid="kt-phasebar">
      {p ? `${p.n ? `${p.n} ` : ''}${p.title}` : phase} · {n} {n === 1 ? 'role' : 'roles'}
      {gates.length > 0 && (
        <span className="kt-phasebar-gates">
          {' · Gates '}
          {gates.map((g, i) => (
            <span key={g.label} className={`kt-phasebar-gate is-${g.state}`} title={g.lane ? `After ${g.lane.title}` : undefined}>
              {i ? ', ' : ''}
              {g.label} ({GATE_WORD[g.state]})
            </span>
          ))}
        </span>
      )}
      <button type="button" onClick={onClear} aria-label="Show all" title="Show all (Esc)">
        ✕
      </button>
    </div>
  )
}

function FocusBar({ run, focus, onClear }: { run: RunDetail; focus: string; onClear: () => void }) {
  const lane = run.roles.find((l) => l.key === focus)
  if (!lane) return null
  return (
    <div className="kt-focuschip" role="status" data-testid="kt-focusbar">
      <RoleIcon role={lane.icon || lane.key} size={14} /> {lane.title}
      <button type="button" onClick={onClear} aria-label="Show all" title="Show all (Esc)">
        ✕
      </button>
    </div>
  )
}

/** The app: its bar, then the board at the run and the place the URL says (nav.ts). A run picked on the board rewrites
 * the current entry; back or forward to another entry opens the board there again. */
export default function VideoTeamApp({ pollMs }: { pollMs?: number } = {}) {
  const [view, setView] = useState(() => ({ entry: parseEntry(window.location.search), n: 0 }))
  useEffect(() => {
    const onPop = () => setView((cur) => ({ entry: parseEntry(window.location.search), n: cur.n + 1 }))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  const onPick = useCallback((rid: string) => {
    try {
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${searchOf({ run: rid })}`)
    } catch {
      /* too many rewrites in a short time (Safari): the last one stands */
    }
  }, [])
  return (
    <div className="kt-app" data-testid="kt-app">
      <style>{APP_CSS}</style>
      <AppBar />
      <TeamPage key={view.n} pollMs={pollMs} entry={view.entry} onPick={onPick} inApp />
    </div>
  )
}
