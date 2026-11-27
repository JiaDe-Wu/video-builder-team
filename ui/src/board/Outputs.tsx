/**
 * Outputs: what each step of the team actually produced. Step through the roles in team order and open any one:
 * its files (markdown rendered, code with line numbers, or exactly what it changed as a diff), its whole last
 * reply, the task the app gave it and every tool call it made, per round. Whole product is the run branch as a
 * whole: its Film and stills to play and look at, and its files.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useChatLauncher, type AppApi } from '@kirocrew/app-sdk'
import { MarkdownRenderer } from '@kirocrew/app-sdk/ui'
import type { FileView, OutputAttempt, OutputFile, RoleOutput, RunDetail } from '../types'
import { fmtClock, isToolLane, laneMeta, paths, runMeta, toolIcon } from './format'
import { MediaPanel } from './Media'
import { FolderActions } from './Folder'
import { errorText } from './useBoard'
import { RoleIcon } from './RoleIcon'

export const PRODUCT = 'run'
export type OutputsTab = 'files' | 'reply' | 'task' | 'calls' | 'media'
export interface OutputsTarget {
  role: string
  path?: string | null
  tab?: OutputsTab | null
}

const TAB_LABEL: Record<OutputsTab, string> = { files: 'Output files', reply: 'Its reply', task: 'Task it got', calls: 'What it did', media: 'Film and stills' }

export function tabsFor(role: string, writable: boolean): OutputsTab[] {
  if (role === PRODUCT) return ['media', 'files']
  return writable ? ['files', 'reply', 'task', 'calls'] : ['reply', 'task', 'calls']
}

export function OutputsDrawer({ api, run, target, onTarget, onClose }: { api: AppApi; run: RunDetail; target: OutputsTarget; onTarget: (t: OutputsTarget) => void; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement | null>(null)
  useEffect(() => closeRef.current?.focus(), [])
  const index = run.roles.findIndex((l) => l.key === target.role)
  const order = [...run.roles.map((l) => l.key), PRODUCT]
  const at = order.indexOf(target.role)
  const step = (d: number) => {
    const next = order[at + d]
    if (next) onTarget({ role: next })
  }
  const title = target.role === PRODUCT ? 'Whole product' : (run.roles[index]?.title ?? target.role)
  return (
    <div className="kt-drawer-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="kt-drawer" role="dialog" aria-modal="true" aria-label={`${title} outputs`} data-testid="kt-outputs">
        <div className="kt-drawer-top">
          <h2>Outputs by step</h2>
          <span className="kt-dim">{run.title}</span>
          <span className="kt-grow" />
          <button type="button" className="kt-btn" onClick={() => step(-1)} disabled={at <= 0} aria-label="Previous step">
            ‹ Previous step
          </button>
          <button type="button" className="kt-btn" onClick={() => step(1)} disabled={at < 0 || at >= order.length - 1} aria-label="Next step">
            Next step ›
          </button>
          <button ref={closeRef} type="button" className="kt-btn" onClick={onClose} aria-label="Close outputs">
            ✕
          </button>
        </div>
        <nav className="kt-steps" aria-label="Each step of the team">
          {run.roles.map((l, i) => (
            <button key={l.key} type="button" className={`kt-step tone-${laneMeta(l).tone}${l.key === target.role ? ' is-on' : ''}`} aria-current={l.key === target.role ? 'step' : undefined} onClick={() => onTarget({ role: l.key })} title={laneMeta(l).label}>
              <span className="kt-step-n">{i + 1}</span>
              <RoleIcon role={l.icon || l.key} size={16} />
              <span>{l.title}</span>
            </button>
          ))}
          <button type="button" className={`kt-step is-product${target.role === PRODUCT ? ' is-on' : ''}`} aria-current={target.role === PRODUCT ? 'step' : undefined} onClick={() => onTarget({ role: PRODUCT })}>
            <span aria-hidden="true">📦</span>
            <span>Whole product</span>
          </button>
        </nav>
        {run.imported && (
          <p className="kt-banner" role="note">
            This run was imported from "{run.imported.from}" and carries only the run record: each member's task, reply and what it did are all here; which files changed, and what is in them, can only be seen on the original Mac.
          </p>
        )}
        <RolePane key={target.role} api={api} run={run} target={target} />
      </aside>
    </div>
  )
}

/** Open session in Crew: the role's agent is a Kiro Crew chat session (the session runner): open it in the dashboard to
 * read every step it took, or type into it. */
export function OpenSession({ slot, title }: { slot: string; title: string }) {
  const { openChat } = useChatLauncher()
  return (
    <button type="button" className="kt-btn is-primary" onClick={() => openChat({ slotKey: slot, autoSend: false })} title={`"${title} agent" is a session in Kiro Crew: you can see every step, and type in to cut in`}>
      Open session in Crew
    </button>
  )
}

/** One role (or the product): loaded when shown, again when its lane moves on. */
function RolePane({ api, run, target }: { api: AppApi; run: RunDetail; target: OutputsTarget }) {
  const role = target.role
  const lane = run.roles.find((l) => l.key === role) ?? null
  const product = role === PRODUCT
  const tabs = tabsFor(role, product || !!lane?.writable.length)
  const [tab, setTab] = useState<OutputsTab>(target.tab && tabs.includes(target.tab) ? target.tab : tabs[0])
  const [data, setData] = useState<RoleOutput | null>(null)
  const [err, setErr] = useState('')
  const version = product ? `${run.status}|${run.merges.length}` : lane ? `${lane.status}|${lane.attempt}|${lane.commits.length}|${lane.done_at ?? ''}` : ''
  const live = !!data?.attempts.some((a) => a.live)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!live) return
    const t = setInterval(() => setTick((n) => n + 1), 4000) // a working agent: its tool calls keep coming
    return () => clearInterval(t)
  }, [live])
  useEffect(() => {
    let alive = true
    setErr('')
    api
      .get<RoleOutput>(paths.role(run.id, role))
      .then((d) => alive && setData(d))
      .catch((e) => alive && setErr(errorText(e)))
    return () => {
      alive = false
    }
  }, [api, run.id, role, version, tick])

  const meta = lane ? laneMeta(lane) : runMeta(run.status)
  const tool = !!lane && isToolLane(lane)
  return (
    <section className="kt-pane" aria-label={data?.title ?? role}>
      <header className="kt-pane-head">
        <div className="kt-pane-who">
          <span className="kt-pane-emoji" aria-hidden="true">
            <RoleIcon role={product ? 'product' : lane?.icon || lane?.key} size={26} />
          </span>
          <h3>{product ? 'Whole product' : `${lane?.title ?? role} outputs`}</h3>
          <span className={`kt-pill tone-${meta.tone}`}>{meta.label}</span>
          {tool && <span className="kt-tag" title="Tool node: the app runs a command in the run's working folder; no agent">Tool</span>}
          {lane?.inherited && <span className="kt-tag" title="Done before the branch; carried over from the original run">Inherited</span>}
          {data?.branch && (
            <code className="kt-dim" title={data.base ? `Compared with ${data.base}` : undefined}>
              {data.branch}
              {data.head ? ` @ ${data.head}` : ''}
            </code>
          )}
        </div>
        {lane && <p className="kt-dim kt-pane-scope">{lane.writable.length ? `Can write: ${lane.writable.join(', ')}` : 'Read-only: changes no files'}</p>}
        {(data?.folder || lane?.session) && (
          <div className="kt-pane-folder">
            {lane?.session && <OpenSession slot={lane.session} title={lane.title} />}
            {data?.folder && <FolderActions api={api} run={run.id} role={product ? null : role} path={data.folder} />}
          </div>
        )}
        <div className="kt-tabs" role="tablist" aria-label="What to look at">
          {tabs.map((t) => (
            <button key={t} type="button" role="tab" className="kt-tab" aria-selected={tab === t} onClick={() => setTab(t)}>
              {t === 'reply' && tool ? 'Run log' : t === 'reply' && !lane?.writable.length ? 'Review report' : t === 'task' && tool ? 'Command run' : TAB_LABEL[t]}
              {t === 'files' && data ? <sub>{data.files.length}</sub> : null}
            </button>
          ))}
        </div>
      </header>
      <div className="kt-pane-body" role="tabpanel">
        {err && (
          <p className="kt-error" role="alert">
            Cannot read: {err}
          </p>
        )}
        {!data && !err && <p className="kt-dim">Loading…</p>}
        {data && tab === 'files' && <FilesTab api={api} run={run} data={data} initial={target.path ?? null} />}
        {data && (tab === 'reply' || tab === 'task' || tab === 'calls') && <AttemptTab data={data} tab={tab} tool={tool} />}
        {tab === 'media' && <MediaPanel run={run} inDrawer />}
      </div>
    </section>
  )
}


// ---------------------------------------------------------------------------------------------
// files: the list, and one file's content or diff
// ---------------------------------------------------------------------------------------------

export function sortFiles(files: OutputFile[]): OutputFile[] {
  return files.slice().sort((a, b) => Number(b.output) - Number(a.output) || a.path.localeCompare(b.path))
}

function FilesTab({ api, run, data, initial }: { api: AppApi; run: RunDetail; data: RoleOutput; initial: string | null }) {
  const files = useMemo(() => sortFiles(data.files), [data.files])
  const [sel, setSel] = useState<string | null>(() => (initial && files.some((f) => f.path === initial) ? initial : (files[0]?.path ?? null)))
  useEffect(() => {
    if (!sel && files[0]) setSel(files[0].path)
  }, [files, sel])
  const owners = useMemo(() => new Map(run.roles.map((l) => [l.key, l])), [run.roles])
  if (!files.length) return <p className="kt-dim">{data.role === PRODUCT ? 'No changes merged into the run branch yet.' : 'It has not committed any files yet.'}</p>
  const outputs = files.filter((f) => f.output)
  const others = files.filter((f) => !f.output)
  const row = (f: OutputFile) => {
    const owner = data.role === PRODUCT && f.owner ? owners.get(f.owner) : null
    const slash = f.path.lastIndexOf('/')
    return (
      <li key={f.path}>
        <button type="button" className={`kt-frow${sel === f.path ? ' is-on' : ''}`} aria-current={sel === f.path ? 'true' : undefined} aria-label={f.path} onClick={() => setSel(f.path)} title={`${f.path}  +${f.added} −${f.removed}`}>
          <span className={`kt-file-st is-${f.status}`}>{f.status}</span>
          <span className="kt-frow-path kt-mono">
            {slash >= 0 && <span className="kt-dim">{f.path.slice(0, slash + 1)}</span>}
            {f.path.slice(slash + 1)}
          </span>
          <span className="kt-frow-num kt-mono">
            {owner && <span title={owner.title}><RoleIcon role={owner.icon || owner.key} size={13} /> </span>}
            <span className="kt-add">+{f.added}</span>
          </span>
        </button>
      </li>
    )
  }
  return (
    <div className="kt-files-pane">
      <div className="kt-flist">
        {outputs.length > 0 && (
          <>
            <p className="kt-flist-h">{data.role === PRODUCT ? 'Agreed outputs' : 'What it agreed to hand in'}</p>
            <ul>{outputs.map(row)}</ul>
          </>
        )}
        {others.length > 0 && (
          <>
            <p className="kt-flist-h">{outputs.length ? 'Other changes' : 'Changed files'}</p>
            <ul>{others.map(row)}</ul>
          </>
        )}
      </div>
      {sel && <FileViewer key={sel} api={api} run={run} role={data.role} path={sel} head={data.head} file={files.find((f) => f.path === sel) ?? null} />}
    </div>
  )
}

function FileViewer({ api, run, role, path, head, file }: { api: AppApi; run: RunDetail; role: string; path: string; head: string | null; file: OutputFile | null }) {
  const [view, setView] = useState<'content' | 'diff'>(file?.status === 'D' ? 'diff' : 'content')
  const [md, setMd] = useState<'rendered' | 'source'>('rendered')
  const [got, setGot] = useState<FileView | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    let alive = true
    setGot(null)
    setErr('')
    api
      .get<FileView>(paths.file(run.id, role, path, view))
      .then((d) => alive && setGot(d))
      .catch((e) => alive && setErr(errorText(e)))
    return () => {
      alive = false
    }
  }, [api, run.id, role, path, view, head])
  const markdown = got?.lang === 'markdown' && view === 'content'
  return (
    <div className="kt-fview" data-testid="kt-file-view">
      <div className="kt-fview-bar">
        <code className="kt-fview-path">{path}</code>
        {file && (
          <span className="kt-mono kt-dim">
            <span className="kt-add">+{file.added}</span> <span className="kt-del">−{file.removed}</span>
          </span>
        )}
        <span className="kt-grow" />
        {markdown && (
          <button type="button" className="kt-btn is-small" aria-pressed={md === 'source'} onClick={() => setMd((m) => (m === 'rendered' ? 'source' : 'rendered'))}>
            Source
          </button>
        )}
        <div className="kt-seg" role="group" aria-label="Content or changes">
          <button type="button" className="kt-btn is-small" aria-pressed={view === 'content'} onClick={() => setView('content')} disabled={file?.status === 'D'}>
            Content
          </button>
          <button type="button" className="kt-btn is-small" aria-pressed={view === 'diff'} onClick={() => setView('diff')}>
            Changes
          </button>
        </div>
      </div>
      <div className="kt-fview-body">
        {err && (
          <p className="kt-error kt-pad" role="alert">
            {err}
          </p>
        )}
        {!got && !err && <p className="kt-dim kt-pad">Loading…</p>}
        {got && got.binary && <p className="kt-dim kt-pad">Binary file; content not shown</p>}
        {got && !got.binary && !got.text && <p className="kt-dim kt-pad">{view === 'diff' ? 'No changes' : 'Empty file'}</p>}
        {got && !got.binary && got.text && (markdown && md === 'rendered' ? (
          <div className="kt-md msg-content">
            <MarkdownRenderer content={got.text} />
          </div>
        ) : (
          <CodeLines text={got.text} diff={view === 'diff'} />
        ))}
        {got?.truncated && <p className="kt-dim kt-pad">Only the first 300 KB is shown</p>}
      </div>
    </div>
  )
}

export function lineKind(line: string): string {
  if (line.startsWith('@@')) return 'is-hunk'
  if (/^(diff --git|index |--- |\+\+\+ |new file mode|deleted file mode|similarity |rename )/.test(line)) return 'is-meta'
  if (line.startsWith('+')) return 'is-add'
  if (line.startsWith('-')) return 'is-del'
  return ''
}

function CodeLines({ text, diff }: { text: string; diff: boolean }) {
  const lines = text.endsWith('\n') ? text.slice(0, -1).split('\n') : text.split('\n')
  return (
    <ol className={`kt-code${diff ? ' is-diff' : ''}`}>
      {lines.map((ln, i) => (
        <li key={i} className={diff ? lineKind(ln) : undefined}>
          <code>{ln || ' '}</code>
        </li>
      ))}
    </ol>
  )
}

// ---------------------------------------------------------------------------------------------
// reply / task / calls, per round
// ---------------------------------------------------------------------------------------------

function AttemptTab({ data, tab, tool = false }: { data: RoleOutput; tab: 'reply' | 'task' | 'calls'; tool?: boolean }) {
  const [n, setN] = useState<number | null>(null)
  const atts = data.attempts
  if (!atts.length) return <p className="kt-dim">It has not started yet.</p>
  const att = atts.find((a) => a.n === n) ?? atts[atts.length - 1]
  return (
    <div className="kt-attempt">
      {atts.length > 1 && (
        <div className="kt-rounds" role="group" aria-label="Which round">
          {atts.map((a) => (
            <button key={a.n} type="button" className="kt-btn is-small" aria-pressed={a.n === att.n} onClick={() => setN(a.n)}>
              Round {a.n}{a.label ? ` · ${a.label}` : a.kind === 'work' ? ' · Start' : ''}
            </button>
          ))}
        </div>
      )}
      <AttemptMeta att={att} />
      {tab === 'reply' && (tool || (att.kind === 'tool' && !att.agent) ? <ToolLog att={att} /> : <Reply att={att} />)}
      {tab === 'task' && <pre className="kt-task kt-mono">{att.task}</pre>}
      {tab === 'calls' && <Calls att={att} />}
    </div>
  )
}

function AttemptMeta({ att }: { att: OutputAttempt }) {
  const took = att.started && att.ended ? fmtClock(att.ended - att.started) : null
  return (
    <p className="kt-dim kt-attempt-meta">
      {att.live ? 'Still working' : took ? `Time ${took}` : 'Did not run'}
      {att.calls.length > 0 && ` · ${att.calls.length} ${att.calls.length === 1 ? 'tool call' : 'tool calls'}`}
      {att.credits !== null && ` · ${att.credits.toFixed(1)} credits`}
      {att.agent && <span className="kt-mono"> · KiroCrew sub-agent {att.agent}</span>}
    </p>
  )
}

function Reply({ att }: { att: OutputAttempt }) {
  if (att.error && !att.reply) return <p className="kt-error">Did not finish: {att.error}</p>
  if (!att.reply) return <p className="kt-dim">{att.live ? 'It is still working; no reply yet.' : 'No reply was left.'}</p>
  return (
    <>
      {att.error && <p className="kt-error">Did not finish: {att.error}</p>}
      <div className="kt-md kt-reply msg-content" data-testid="kt-reply">
        <MarkdownRenderer content={att.reply} />
      </div>
    </>
  )
}

/** A tool's run: the end of its log, as the app kept it (a fenced block), shown as the terminal had it. */
export function logText(reply: string): string {
  const m = /^\s*```[\w-]*\n([\s\S]*?)\n?```\s*$/.exec(reply)
  return m ? m[1] : reply
}

function ToolLog({ att }: { att: OutputAttempt }) {
  return (
    <>
      {att.error && <p className="kt-error">Did not run through: {att.error}</p>}
      {att.summary && <p className="kt-dim">{att.summary}</p>}
      {att.reply ? (
        <pre className="kt-task kt-mono kt-tool-log" data-testid="kt-tool-log" aria-label="Run log (last few dozen lines)">{logText(att.reply)}</pre>
      ) : (
        <p className="kt-dim">{att.live ? 'Still running; no log yet.' : 'No log was left.'}</p>
      )}
    </>
  )
}

function Calls({ att }: { att: OutputAttempt }) {
  if (!att.calls.length) return <p className="kt-dim">{att.live ? 'No tool calls yet.' : 'No tool calls were recorded.'}</p>
  const t0 = att.started ?? att.calls[0].at
  return (
    <ol className="kt-calls" aria-label="What it did">
      {att.calls.map((c, i) => (
        <li key={`${c.at}-${i}`}>
          <time className="kt-mono kt-dim">{fmtClock(Math.max(0, c.at - t0))}</time>
          <span aria-hidden="true">{toolIcon(c.kind, c.tool)}</span>
          <span className="kt-mono">
            <b>{c.tool}</b> {c.detail}
          </span>
        </li>
      ))}
    </ol>
  )
}
