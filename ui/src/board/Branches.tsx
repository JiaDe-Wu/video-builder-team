/**
 * Branches: when a gate's branch question gets two or more directions ticked, the run splits at that moment into several branch runs (each with its own repository and working folder), and the parent run is marked "Branched".
 *
 * - Branch cards (under the counters): shown for a run with a parent or with branches, one card per branch: status, the gate it
 *   stopped at, the latest picture, credits and time; click a card to see that branch's board. The data is `GET /runs/<id>/branches`
 *   (the parent run or any branch will do), read again every 5 s.
 * - A banner on top of a branched parent run: its own lanes stop at the gate that branched, and the later work is in the branches.
 * - Side-by-side comparison (a card window, like the Sample films): one column per branch, with the latest animatic or final film
 *   (a player with a poster frame), the 2.7 and 3.7 contact sheets (click to view large), and the gate state; each column has
 *   "Approve Greenlight, continue" (when it stops at the Greenlight gate: confirm first, then POST /runs/<branch>/gate) and
 *   "Stop this one" (confirm first, then POST /runs/<branch>/stop). Below, "Delivery" lists the branches with a final film or a sign-off; click to play.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { AppApi } from '@kirocrew/app-sdk'
import type { BranchList, BranchRun, MediaItem, RunDetail } from '../types'
import { fmtAgo, fmtClock, fmtCredits, isRunActive, mediaAt, paths, runMeta } from './format'
import { useServerNow } from './hooks'
import { mediaSrc } from './Media'
import { posterSrc, stageOf } from './Previews'
import { errorText } from './useBoard'
import { Viewer, type ViewItem } from './Viewer'

/** How often the branch list is read again (the parent has ended; its board does not move when a branch does). */
export const BRANCH_REFRESH_MS = 5000
/** The gate a branch stops at to be compared (G2 Greenlight): the comparison window approves it right there. */
export const COMPARE_GATE = 'Greenlight'

export function useBranches(api: AppApi, rid: string, refreshMs: number = BRANCH_REFRESH_MS) {
  const [data, setData] = useState<BranchList | null>(null)
  const [err, setErr] = useState('')
  const [n, setN] = useState(0)
  const reload = useCallback(() => setN((x) => x + 1), [])
  useEffect(() => {
    let alive = true
    api
      .get<BranchList>(paths.branches(rid))
      .then((d) => {
        if (!alive) return
        setData(d)
        setErr('')
      })
      .catch((e) => alive && setErr(errorText(e)))
    return () => {
      alive = false
    }
  }, [api, rid, n])
  useEffect(() => {
    if (!refreshMs) return
    const t = setInterval(reload, refreshMs)
    return () => clearInterval(t)
  }, [refreshMs, reload])
  return { data, err, reload }
}

/** The gate a run split at: the role whose questions carry the branch question. */
export function branchGate(run: RunDetail): string {
  const l = run.roles.find((x) => x.questions?.some((q) => q.branch))
  return l?.gate_label || l?.title || ''
}

/** Where a branch is, in one line: the gate it waits at, else whether it delivered and was signed, else its state. */
export function branchState(b: BranchRun): string {
  if (b.gate) return `${b.gate.state === 'discussing' ? 'In discussion' : 'Awaiting your approval'}: ${b.gate.label}`
  if (b.signoff) return `Signed off: ${b.signoff.by}`
  if (b.delivery) return 'Final film made, awaiting sign-off'
  return isRunActive(b.status) ? 'Working' : runMeta(b.status).label
}

/** A branch for a screen reader: the gate it waits at, else its state and what it delivered (no word twice). */
const say = (b: BranchRun) => {
  const st = branchState(b)
  const label = runMeta(b.status).label
  return b.gate || st === label ? st : st === 'Working' ? label : `${label}, ${st}`
}

const newest = (items: ReadonlyArray<MediaItem>): MediaItem | null => items.reduce<MediaItem | null>((a, m) => (!a || mediaAt(m) > mediaAt(a) ? m : a), null)

/** The cut to compare a branch by: its film (delivery), else its newest Final film or Animatic in the run branch. */
export function branchCut(b: BranchRun): MediaItem | null {
  if (b.delivery) return b.media.find((m) => m.path === b.delivery) ?? { path: b.delivery, kind: 'video', bytes: 0, mtime: 0, label: b.delivery.split('/').pop() ?? b.delivery, stage: 'Final film', role: null }
  return newest(b.media.filter((m) => m.kind === 'video' && m.role === null && (stageOf(m) === 'Final film' || stageOf(m) === 'Animatic')))
}

/** Its 2.7 (Animatic) and 3.7 (Technical check and review) contact sheets: docs/sheets/2.7-*, docs/sheets/3.7-*. */
export function branchSheets(b: BranchRun): { key: string; title: string; items: MediaItem[] }[] {
  return [
    { key: '2.7', title: '2.7 Animatic contact sheet' },
    { key: '3.7', title: '3.7 Review contact sheet' },
  ]
    .map((g) => ({ ...g, items: b.media.filter((m) => m.kind === 'image' && m.path.startsWith(`docs/sheets/${g.key}-`)).sort((x, y) => x.path.localeCompare(y.path)) }))
    .filter((g) => g.items.length > 0)
}

const thumbOf = (rid: string, m: MediaItem) => (m.kind === 'video' ? posterSrc(rid, m) : mediaSrc(rid, m))

// ---------------------------------------------------------------------------------------------
// the Branches card under the counters, and the banner of a branched parent
// ---------------------------------------------------------------------------------------------

export function BranchCards({ api, run, onPick, onCompare, refreshMs }: { api: AppApi; run: RunDetail; onPick: (id: string) => void; onCompare: () => void; refreshMs?: number }) {
  const { data, err } = useBranches(api, run.id, refreshMs)
  const list = data?.branches ?? []
  const gate = branchGate(run)
  const lead = run.parent
    ? `This is Branch ${run.parent.label} (option ${run.parent.option}) split from "${data?.parent.title ?? run.parent.id}"; the ${list.length || 'several'} branches from the same gate:`
    : `${gate ? `Split at the "${gate}" gate into ` : 'Split into '}${list.length || run.branches?.length || 0} branches, each carrying on and signed off on its own`
  return (
    <section className="kt-card kt-branches" aria-label="Branches" data-testid="kt-branches">
      <header className="kt-card-head">
        <h2>Branches</h2>
        <span className="kt-dim">{lead}</span>
        <span className="kt-grow" />
        {run.parent && (
          <button type="button" className="kt-btn is-small" onClick={() => onPick(run.parent!.id)} title="The run from before the branch">
            See the original run
          </button>
        )}
        {list.length > 0 && (
          <button type="button" className="kt-btn is-small is-primary" onClick={onCompare}>
            Compare side by side
          </button>
        )}
      </header>
      {err && !data && <p className="kt-dim" role="status">Branches could not be read: {err}</p>}
      {!data && !err && <p className="kt-dim">Reading branches…</p>}
      {data && !list.length && <p className="kt-dim">The branches are not set up yet; the app will try again.</p>}
      {list.length > 0 && (
        <ol className="kt-branch-row">
          {list.map((b) => {
            const pic = newest(b.media)
            const meta = runMeta(b.status)
            const here = b.id === run.id
            return (
              <li key={b.id}>
                <button type="button" className={`kt-branch${here ? ' is-current' : ''}${b.gate ? ' is-wait' : ''}`} onClick={() => onPick(b.id)} aria-current={here ? 'true' : undefined}
                  aria-label={`Branch ${b.label}: ${say(b)}${here ? ' (viewing)' : ''}`} data-testid="kt-branch">
                  <span className="kt-preview-img">
                    {pic ? <img src={thumbOf(b.id, pic)} alt="" loading="lazy" decoding="async" /> : <span className="kt-media-noimg">No pictures yet</span>}
                    {pic?.kind === 'video' && <span className="kt-preview-play" aria-hidden="true">▶</span>}
                    {here && <span className="kt-preview-new">Viewing</span>}
                  </span>
                  <span className="kt-branch-name">
                    <b>Branch {b.label}</b>
                    <span className={`kt-pill tone-${meta.tone}${meta.active ? ' is-live' : ''}`}>{meta.label}</span>
                  </span>
                  <span className={`kt-branch-state${b.gate ? ' is-wait' : ''}`}>{branchState(b)}</span>
                  <small className="kt-dim">
                    Time {fmtClock(b.wall_s)} · {b.credits === null ? 'credits not reported yet' : `${fmtCredits(b.credits)} credits`}
                    {pic ? ` · latest picture: ${stageOf(pic)}` : ''}
                  </small>
                </button>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

/** A run that split: its own lanes stopped at the gate; the work goes on in its branches. */
export function BranchedBanner({ run, onPick, onCompare }: { run: RunDetail; onPick: (id: string) => void; onCompare?: () => void }) {
  const refs = run.branches ?? []
  const gate = branchGate(run)
  return (
    <div className="kt-banner is-branched" role="note" data-testid="kt-branched">
      <span>
        This run split into {refs.length} branches{gate ? ` at the "${gate}" gate` : ' at a gate'}; its own lanes stop at that gate, the later work is done in the branches, and each branch is signed off on its own.
      </span>
      {refs.map((b) => (
        <button key={b.id} type="button" className="kt-chip-link" onClick={() => onPick(b.id)}>
          Branch {b.label} ›
        </button>
      ))}
      {onCompare && refs.length > 0 && (
        <button type="button" className="kt-btn is-small" onClick={onCompare}>
          Compare side by side
        </button>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// the comparison window
// ---------------------------------------------------------------------------------------------

type Ask = { id: string; what: 'approve' | 'stop' }

export function BranchCompare({ api, rid, onClose, onPick, onChanged, refreshMs }: {
  api: AppApi; rid: string; onClose: () => void
  /** look at a branch's own board */
  onPick?: (id: string) => void
  /** a branch was approved or stopped: the board reads again */
  onChanged?: () => void
  refreshMs?: number
}) {
  const { data, err, reload } = useBranches(api, rid, refreshMs)
  const now = useServerNow()
  const [view, setView] = useState<{ title: string; items: ViewItem[]; at: number } | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState<{ id: string; text: string; bad: boolean } | null>(null)
  const close = useRef<HTMLButtonElement | null>(null)
  useEffect(() => close.current?.focus(), [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('[data-testid="kt-viewer"]')) return
      e.preventDefault()
      e.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, { capture: true })
    return () => window.removeEventListener('keydown', onKey, { capture: true })
  }, [onClose])
  const list = data?.branches ?? []
  const act = async (b: BranchRun, what: Ask['what']) => {
    setBusy(true)
    setSaid(null)
    try {
      if (what === 'approve' && b.gate) await api.post(paths.gate(b.id), { role: b.gate.role, decision: 'approve', note: '' })
      else await api.post(paths.stop(b.id), {})
      setAsk(null)
      setSaid({ id: b.id, text: what === 'approve' ? `Branch ${b.label} approved ${b.gate?.label ?? 'the gate'} and carries on` : `Branch ${b.label} stopped`, bad: false })
      reload()
      onChanged?.()
    } catch (e) {
      setSaid({ id: b.id, text: errorText(e), bad: true })
    } finally {
      setBusy(false)
    }
  }
  const go = (id: string) => {
    onPick?.(id)
    onClose()
  }
  const sheetView = (b: BranchRun, title: string, items: MediaItem[], at: number) =>
    setView({ title: `Branch ${b.label} · ${title}`, at, items: items.map((m) => ({ key: m.path, kind: 'image', src: mediaSrc(b.id, m), label: m.label, sub: `Written ${fmtAgo(now - mediaAt(m))} · ${m.path}` })) })
  const delivered = list.filter((b) => b.delivery || b.signoff)
  const films = delivered.filter((b) => b.delivery)
  const play = (b: BranchRun) => {
    const items: ViewItem[] = films.map((x) => {
      const m = branchCut(x)!
      return { key: x.id, kind: 'video', src: mediaSrc(x.id, m), poster: posterSrc(x.id, m), label: `Branch ${x.label} final film`, sub: `${x.delivery}${x.signoff ? ` · signed off by ${x.signoff.by}` : ' · not signed off yet'}` }
    })
    setView({ title: 'Delivery', items, at: Math.max(0, films.findIndex((x) => x.id === b.id)) })
  }
  return (
    <div className="kt-sheet-back" role="dialog" aria-modal="true" aria-label="Branch side-by-side comparison" data-testid="kt-compare" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="kt-card kt-sheet kt-compare">
        <header className="kt-card-head">
          <h2>Branch side-by-side comparison</h2>
          <span className="kt-dim">{data ? `${list.length} branches of "${data.parent.title}": each one's latest animatic or final film, contact sheets and gate` : 'Reading branches…'}</span>
          <span className="kt-grow" />
          <button ref={close} type="button" className="kt-btn is-small" onClick={onClose} aria-label="Close branch comparison">
            ✕
          </button>
        </header>
        {err && !data && <p className="kt-error" role="alert">Branches could not be read: {err}</p>}
        {data && !list.length && <p className="kt-dim">This run has no branches.</p>}
        {list.length > 0 && (
          <div className="kt-compare-cols" style={{ gridTemplateColumns: `repeat(${Math.min(list.length, 4)}, minmax(260px, 1fr))` }}>
            {list.map((b) => {
              const meta = runMeta(b.status)
              const cut = branchCut(b)
              const sheets = branchSheets(b)
              const g2 = b.gate?.state === 'pending' && b.gate.label === COMPARE_GATE
              const asking = ask?.id === b.id ? ask.what : null
              return (
                <section key={b.id} className={`kt-compare-col${b.gate ? ' is-wait' : ''}`} aria-label={`Branch ${b.label}`} data-testid="kt-compare-col">
                  <header className="kt-compare-head">
                    <b>Branch {b.label}</b>
                    <span className={`kt-pill tone-${meta.tone}${meta.active ? ' is-live' : ''}`}>{meta.label}</span>
                  </header>
                  <p className="kt-dim kt-compare-meta">
                    Option {b.option} · time {fmtClock(b.wall_s)} · {b.credits === null ? 'credits not reported yet' : `${fmtCredits(b.credits)} credits`}
                  </p>
                  {cut ? (
                    <figure className="kt-compare-cut">
                      <video className="kt-compare-video" src={mediaSrc(b.id, cut)} poster={posterSrc(b.id, cut)} controls playsInline preload="metadata" aria-label={`Play Branch ${b.label} ${stageOf(cut).toLowerCase()}`} data-testid="kt-compare-video" />
                      <figcaption className="kt-dim">
                        {stageOf(cut)} · <code>{cut.path}</code>
                        {cut.mtime ? ` · written ${fmtAgo(now - mediaAt(cut))}` : ''}
                      </figcaption>
                    </figure>
                  ) : (
                    <div className="kt-media-noimg kt-compare-novideo">No animatic yet: it exists once the run reaches 2.7 Animatic</div>
                  )}
                  {sheets.map((g) => (
                    <div key={g.key} className="kt-compare-sheets">
                      <span className="kt-dim">{g.title} · {g.items.length}</span>
                      <ul>
                        {g.items.map((m, i) => (
                          <li key={m.path}>
                            <button type="button" className="kt-compare-thumb" onClick={() => sheetView(b, g.title, g.items, i)} aria-label={`View large: Branch ${b.label} ${m.label}`} title={m.path}>
                              <img src={mediaSrc(b.id, m)} alt="" loading="lazy" decoding="async" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  {!sheets.length && <p className="kt-dim kt-compare-nosheet">No 2.7 / 3.7 contact sheets yet</p>}
                  <p className={`kt-compare-gate${b.gate ? ' is-wait' : ''}`} data-testid="kt-compare-gate">{branchState(b)}</p>
                  <div className="kt-compare-actions">
                    {g2 && (
                      <button type="button" className="kt-btn is-primary is-solid" onClick={() => setAsk({ id: b.id, what: 'approve' })} disabled={busy}>
                        Approve {b.gate!.label}, continue
                      </button>
                    )}
                    {b.gate?.state === 'pending' && !g2 && onPick && (
                      <button type="button" className="kt-btn is-primary" onClick={() => go(b.id)}>
                        Approve {b.gate.label} on the branch's board
                      </button>
                    )}
                    {isRunActive(b.status) && (
                      <button type="button" className="kt-btn is-danger" onClick={() => setAsk({ id: b.id, what: 'stop' })} disabled={busy}>
                        Stop this one
                      </button>
                    )}
                    {onPick && (
                      <button type="button" className="kt-btn is-small" onClick={() => go(b.id)}>
                        See this branch's board ›
                      </button>
                    )}
                  </div>
                  {asking && (
                    <div className="kt-confirm kt-compare-confirm" role="alertdialog" aria-label={asking === 'approve' ? `Approve Branch ${b.label}` : `Stop Branch ${b.label}`}>
                      <span>
                        {asking === 'approve'
                          ? `Approve the ${b.gate?.label ?? ''} gate of Branch ${b.label}? After approval this branch carries on and stops at the next gate to wait for you.`
                          : `Stop Branch ${b.label}? Running agents will stop and nodes that have not started will not be sent out; its record and files are kept.`}
                      </span>
                      <span className="kt-confirm-actions">
                        <button type="button" className={`kt-btn is-solid ${asking === 'approve' ? 'is-primary' : 'is-danger'}`} onClick={() => void act(b, asking)} disabled={busy}>
                          {busy ? 'Submitting…' : asking === 'approve' ? 'Confirm approval' : 'Confirm stop'}
                        </button>
                        <button type="button" className="kt-btn" onClick={() => setAsk(null)}>
                          Cancel
                        </button>
                      </span>
                    </div>
                  )}
                  {said?.id === b.id && (
                    <p className={said.bad ? 'kt-error' : 'kt-dim'} role={said.bad ? 'alert' : 'status'}>
                      {said.text}
                    </p>
                  )}
                </section>
              )
            })}
          </div>
        )}
        {data && list.length > 0 && (
          <section className="kt-compare-deliver" aria-label="Delivery" data-testid="kt-compare-delivery">
            <h3>Delivery</h3>
            {!delivered.length ? (
              <p className="kt-dim">No branch has a final film yet. Once a branch past the Greenlight gate finishes the edit, its film is listed here; signed-off ones are listed here too.</p>
            ) : (
              <ul>
                {delivered.map((b) => (
                  <li key={b.id}>
                    <b>Branch {b.label}</b>
                    {b.signoff ? <span className="kt-ok">{b.signoff.by} signed off</span> : <span className="kt-dim">Not signed off yet</span>}
                    {b.delivery ? <code>{b.delivery}</code> : <span className="kt-dim">No film file</span>}
                    {b.delivery && (
                      <button type="button" className="kt-btn is-small" onClick={() => play(b)} aria-label={`Play Branch ${b.label} final film`}>
                        ▶ Play
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </section>
      {view && <Viewer title={view.title} items={view.items} at={Math.min(view.at, view.items.length - 1)} onAt={(i) => setView({ ...view, at: i })} onClose={() => setView(null)} />}
    </div>
  )
}
