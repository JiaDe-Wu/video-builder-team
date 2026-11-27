/**
 * Sign-off sheet: the last acceptance, at the end of a run. Everything a person needs to sign for the finished film on one card:
 * the requirement, what people decided at the gates, what the machine checks said, what each independent review
 * concluded, and what the agents did. Then the one step no agent takes: a person signs (Sign off), and the board keeps
 * who, when and what the checks said then.
 */
import { useState, type FormEvent } from 'react'
import type { RunDetail } from '../types'
import { CASE_GROUPS, caseGroup, fmtCredits, fmtSpan } from './format'
import { RoleIcon } from './RoleIcon'

const SIGNER_KEY = 'video-builder-team:signer'

export function SignOff({ run, onSign }: { run: RunDetail; onSign?: (by: string, note: string) => Promise<void> }) {
  const [by, setBy] = useState(() => (typeof localStorage !== 'undefined' && localStorage.getItem(SIGNER_KEY)) || '')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const t = run.tests
  const groups = CASE_GROUPS.map((g, i) => {
    const cases = t.cases.filter((c) => caseGroup(c.ac) === i)
    return { ...g, total: cases.length, passed: cases.filter((c) => c.status === 'pass').length }
  }).filter((g) => g.total > 0)
  const over = run.overruled // a person approved over a review that still said Needs changes
  const gates = run.roles.filter((l) => l.gate_label && run.gate_notes[l.key] && l.key !== over?.role)
  const sentBack = run.events.filter((e) => e.kind === 'bounce' && e.from === 'person')
  // in the order they were made: an approval sits where its "Approved by a person…" event is
  const approvedAt = (key: string) => Math.max(-1, ...run.events.filter((e) => e.kind === 'approved' && e.role === key).map((e) => e.seq))
  const decisions = [
    ...sentBack.map((e) => ({ seq: e.seq, key: `b${e.seq}`, back: true, text: e.text.replace(/^(?:人|(?:a )?person\s+)/i, '') })),
    ...gates.map((l) => ({ seq: approvedAt(l.key), key: l.key, back: false, text: `Approved ${l.gate_label}: ${run.gate_notes[l.key]}` })),
  ].sort((a, b) => (a.seq < 0 ? Infinity : a.seq) - (b.seq < 0 ? Infinity : b.seq))
  // the read-only roles: the independent reviews (Script Reviewer, the Director's film review, Final Reviewer, screening)
  const reviews = run.roles.filter((l) => l.writable.length === 0 && l.status !== 'skipped')
  const review = reviews[0]
  const commits = run.roles.reduce((n, l) => n + l.commits.length, 0)
  const members = run.roles.filter((l) => l.status !== 'skipped')
  const green = t.total > 0 && t.failed === 0
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!onSign || !by.trim() || busy) return
    setBusy(true)
    setErr('')
    try {
      localStorage.setItem(SIGNER_KEY, by.trim())
      await onSign(by.trim(), note.trim())
    } catch (x) {
      setErr(x instanceof Error ? x.message : String(x))
    } finally {
      setBusy(false)
    }
  }
  return (
    <section id="kt-signoff" className={`kt-sign${run.signoff ? ' is-signed' : ''}`} aria-label="Sign-off sheet" data-testid="kt-sign">
      <header className="kt-sign-head">
        <h2>Sign-off sheet</h2>
        <p className="kt-dim">Confirmed by the owner before release</p>
      </header>
      <dl className="kt-sign-grid">
        <div>
          <dt>Requirement</dt>
          <dd>{run.requirement || run.title}</dd>
        </div>
        <div>
          <dt>Decisions made by people</dt>
          <dd>
            {gates.length || sentBack.length || over ? (
              <ul>
                {decisions.map((d) => (
                  <li key={d.key} className={d.back ? 'kt-sign-back' : undefined}>
                    {d.text}
                  </li>
                ))}
                {over && (
                  <li className="kt-sign-back" data-testid="kt-sign-overruled">
                    Overruled the review and approved {run.roles.find((l) => l.key === over.role)?.gate_label || over.role}: {over.note}
                  </li>
                )}
              </ul>
            ) : (
              '(no comments left at the gates)'
            )}
          </dd>
        </div>
        <div>
          <dt>Machine checks</dt>
          <dd>
            <b className={green ? 'kt-ok' : 'kt-bad'}>
              {t.passed}/{t.total} passed
            </b>
            <ul className="kt-sign-groups">
              {groups.map((g) => (
                <li key={g.prefix} className={g.passed === g.total ? 'is-ok' : 'is-bad'}>
                  {g.label} {g.passed}/{g.total}
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div>
          <dt>Independent review</dt>
          {reviews.length > 1 ? (
            <dd data-testid="kt-sign-reviews">
              Each in its own session, reading the changes only:
              <ul>
                {reviews.map((l) => (
                  <li key={l.key}>
                    {l.title}: {l.summary || (l.status === 'waiting' ? 'Not its turn yet' : 'No verdict')}{over?.role === l.key ? ' (a person overruled this verdict)' : ''}
                  </li>
                ))}
              </ul>
            </dd>
          ) : (
            <dd>{review ? `${review.title} (separate session, reads the changes only): ${review.summary || 'No verdict'}${over?.role === review.key ? ' (a person overruled this verdict)' : ''}` : 'This team has no independent review'}</dd>
          )}
        </div>
        <div>
          <dt>What the agents did</dt>
          <dd>
            {members.length} {members.length === 1 ? 'member' : 'members'} · {commits} {commits === 1 ? 'commit' : 'commits'} · time {fmtSpan(run.wall_s)} · {fmtCredits(run.credits)} credits
          </dd>
        </div>
      </dl>
      {run.signoff ? (
        <p className="kt-sign-done" role="status">
          <RoleIcon role="sign" size={16} /> <b>{run.signoff.by}</b> signed off on {new Date(run.signoff.at * 1000).toLocaleString('en-US', { hour12: false })}
          {run.signoff.note ? `: ${run.signoff.note}` : ''} (checks at signing: {run.signoff.tests})
        </p>
      ) : run.sign_block ? (
        <p className="kt-sign-blocked" role="status" data-testid="kt-sign-blocked">
          {run.sign_block}
        </p>
      ) : onSign ? (
        <form className="kt-sign-form" onSubmit={submit}>
          <input aria-label="Signed by" placeholder="Signed by" value={by} onChange={(e) => setBy(e.target.value)} />
          <input aria-label="Note" placeholder="Note (optional), e.g. checked in the staging environment" value={note} onChange={(e) => setNote(e.target.value)} />
          <button type="submit" className="kt-btn is-primary" disabled={busy || !by.trim()}>
            {busy ? 'Signing…' : green ? 'Sign off' : `${t.failed} not passed, sign off anyway`}
          </button>
          {err && <span className="kt-error">{err}</span>}
        </form>
      ) : null}
    </section>
  )
}
