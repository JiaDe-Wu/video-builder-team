/**
 * Setup panel: what this machine and Kiro Crew still need before the team can make a film.
 *
 * GET /setup/status says what is missing (tools on this machine, the Crew workspace, the team members, the knowledge
 * source); GET /setup/plan lists the calls that create the Crew parts. Kiro Crew only lets the dashboard owner create
 * those, so this page makes the calls itself with useAppApi (the owner's session), one at a time, and reads the status
 * again at the end. It shows nothing once everything is ready.
 */
import { useCallback, useEffect, useState } from 'react'
import { useAppApi } from '@kirocrew/app-sdk'
import { errorText } from './useBoard'

type Api = ReturnType<typeof useAppApi>

export interface SetupCheck { id: string; label: string; ok: boolean; required: boolean; detail: string; fix: string }
export interface SetupStatus {
  checks: SetupCheck[]
  workspace: { name: string; exists: boolean }
  members: { wanted: number; missing: string[] }
  knowledge: { name: string; exists: boolean }
  crew_error: string
  narration: string
  ready: boolean
}
interface Step { id: string; label: string; method: 'POST'; path: string; body: unknown; then?: { method: 'POST'; path: string; body: unknown } }

export const SETUP_CSS = `
.kt-setup { display: grid; gap: 10px; }
.kt-setup h2 { margin: 0; font-size: 1.05em; }
.kt-setup-list { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; }
.kt-setup-item { display: grid; grid-template-columns: 1.4em 1fr; gap: 8px; align-items: baseline; }
.kt-setup-item small { display: block; color: var(--muted); }
.kt-setup-mark { font-weight: 700; }
.kt-setup-mark.ok { color: var(--kt-ok); }
.kt-setup-mark.no { color: var(--kt-bad); }
.kt-setup-mark.opt { color: var(--muted); }
.kt-setup-actions { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.kt-setup-err { color: var(--kt-bad); margin: 0; }
.kt-link { appearance: none; background: none; border: 0; padding: 0; font: inherit; color: var(--accent); cursor: pointer; text-decoration: underline; }
`

export function SetupPanel({ api, onReady }: { api: Api; onReady?: () => void }) {
  const [status, setStatus] = useState<SetupStatus | null>(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)

  const load = useCallback(async () => {
    try {
      const s = await api.get<SetupStatus>('/api/apps/video-builder-team/setup/status')
      setStatus(s)
      if (s.ready) onReady?.()
      return s
    } catch (e) {
      setError(errorText(e))
      return null
    }
  }, [api, onReady])

  useEffect(() => { void load() }, [load])

  const run = useCallback(async () => {
    setBusy(true)
    setError('')
    try {
      const plan = await api.get<{ steps: Step[] }>('/api/apps/video-builder-team/setup/plan')
      let done = 0
      for (const step of plan.steps) {
        setProgress(`${step.label} (${done + 1}/${plan.steps.length})`)
        const made = await api.post<{ id?: string; source?: { id?: string } }>(step.path, step.body)
        if (step.then) {
          const id = made?.source?.id ?? made?.id
          if (!id) throw new Error(`${step.label}: Kiro Crew did not return an id`)
          await api.post(step.then.path.replace('{id}', encodeURIComponent(String(id))), step.then.body)
        }
        done += 1
      }
    } catch (e) {
      setError(errorText(e))
    } finally {
      setProgress('')
      setBusy(false)
      await load()
    }
  }, [api, load])

  if (!status || status.ready) return null
  const toolsOk = status.checks.filter((c) => c.required).every((c) => c.ok)
  const crewTodo = !status.workspace.exists || status.members.missing.length > 0 || !status.knowledge.exists
  type Row = { key: string; ok: boolean; required: boolean; label: string; note: string }
  const rows: Row[] = [
    ...status.checks.map((c) => ({ key: c.id, ok: c.ok, required: c.required, label: `${c.label}${!c.required && !c.ok ? ' (optional)' : ''}`, note: c.ok ? c.detail : c.fix || c.detail })),
    { key: 'workspace', ok: status.workspace.exists, required: true, label: `Kiro Crew workspace ${status.workspace.name}`, note: '' },
    { key: 'members', ok: status.members.missing.length === 0, required: true, label: `Team members: ${status.members.wanted - status.members.missing.length} of ${status.members.wanted}`, note: '' },
    ...(status.knowledge.name ? [{ key: 'knowledge', ok: status.knowledge.exists, required: true, label: `Knowledge source ${status.knowledge.name}`, note: '' }] : []),
  ]
  const todo = rows.filter((r) => !r.ok)
  const shown = open ? rows : todo
  return (
    <section className="kt-card kt-setup" data-testid="kt-setup" aria-label="Setup">
      <h2>Set up Video Builder team</h2>
      <p className="kt-dim">{todo.length === 1 ? '1 item still needs attention' : `${todo.length} items still need attention`} before the team can make a film.{' '}
        <button type="button" className="kt-link" onClick={() => setOpen(!open)}>{open ? 'Show only what is missing' : `Show all ${rows.length} checks`}</button>
      </p>
      <ul className="kt-setup-list">
        {shown.map((r) => (
          <li key={r.key} className="kt-setup-item" data-ok={r.ok}>
            <span className={`kt-setup-mark ${r.ok ? 'ok' : r.required ? 'no' : 'opt'}`} aria-hidden>{r.ok ? '✓' : r.required ? '✗' : '–'}</span>
            <span>{r.label}{r.note && <small>{r.note}</small>}</span>
          </li>
        ))}
      </ul>
      {status.crew_error && <p className="kt-setup-err">Could not read Kiro Crew: {status.crew_error}</p>}
      {error && <p className="kt-setup-err" role="alert">{error}</p>}
      <div className="kt-setup-actions">
        {crewTodo && !status.crew_error && (
          <button type="button" className="kt-btn" onClick={run} disabled={busy}>{busy ? 'Setting up…' : 'Add to Kiro Crew'}</button>
        )}
        <button type="button" className="kt-btn" onClick={() => void load()} disabled={busy}>Check again</button>
        {busy && progress && <span>{progress}</span>}
        {!toolsOk && <span className="kt-dim">Fix the missing tools above, then check again.</span>}
      </div>
    </section>
  )
}
