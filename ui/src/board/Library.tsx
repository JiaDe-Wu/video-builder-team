/**
 * Asset library: a card window (like the Sample films), with segmented buttons switching between its parts; the data is read from the repository (backend/team/library.py):
 *
 * - Assets: the entries of assets/manifest.json. Filter by type, status and world; search by ID, source, tag and concept; the counts of each type and status are on top.
 *   Cards are thumbnails (images 320 px, audio as a waveform, and an audio card plays directly) with status, license and automatic checks; tick several and "Accept" or "Send back" them together
 *   (sending back needs a reason); POST /library/assets/review has the repository's tools/assets.py write it back to the register.
 * - Components: the HyperFrames component library (kit/hf/README.md, section 2): the still taken from the component sample, what it does, parameters, forms it fits; click to see the recipe card.
 * - Forms: can each form be made (tools/capabilities.py): readiness, samples, number of recipe cards and components, the parts needed (missing ones marked).
 * - Statistics: the minutes and credits each node actually took (tools/runstats.py, median), the current version first, the other as reference.
 */
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import type { AppApi } from '@kirocrew/app-sdk'
import { MarkdownRenderer } from '@kirocrew/app-sdk/ui'
import type { AssetDecision, ComponentCard, FormRow, FormsCapabilities, LibraryAsset, LibraryAssets, LibraryComponent, PrefLibrary, ReviewResult, RunStats, StatsVersion } from '../types'
import { fmtCredits, paths } from './format'
import { errorText } from './useBoard'
import { Viewer } from './Viewer'

export type LibrarySection = 'assets' | 'components' | 'forms' | 'prefs' | 'stats'
const SECTIONS: { key: LibrarySection; label: string; hint: string }[] = [
  { key: 'assets', label: 'Assets', hint: 'The asset register (assets/manifest.json): tick, then accept or send back; the decision is written back to the register by the repository\'s tools/assets.py' },
  { key: 'components', label: 'Components', hint: 'The HyperFrames component library (kit/hf): stills taken from the component sample; click to see the recipe card' },
  { key: 'forms', label: 'Forms', hint: 'Whether each form can be made now: samples, recipe cards, components, parts needed (tools/capabilities.py)' },
  { key: 'prefs', label: 'Preferences', hint: 'Requests you made on earlier films, kept as cards by purpose and style and followed automatically next time; new ones are added only when you tick feedback at the Watch the film gate (knowledge/preferences/)' },
  { key: 'stats', label: 'Statistics', hint: 'The minutes and credits each node actually took in the runs so far (tools/runstats.py)' },
]

export const STATUS_WORD: Record<string, string> = { draft: 'To review', accepted: 'Accepted', deprecated: 'Deprecated' }
export const TYPE_WORD: Record<string, string> = { character: 'Character', background: 'Background', logo: 'Logo', icon: 'Icon', music: 'Music', sfx: 'Sound effect' }
const statusWord = (s: string) => STATUS_WORD[s] ?? s
const typeWord = (t: string) => TYPE_WORD[t] ?? t
/** Who made the decision: the same name the sign-off sheet keeps. */
const SIGNER_KEY = 'video-builder-team:signer'
export const PAGE = 60
/** The search box is applied this long after the last key. */
export const SEARCH_MS = 300

/** A table cell of the repository's markdown: its `code` spans as code, the rest as text. */
export function Ticks({ text }: { text: string }) {
  return (
    <>
      {text.split('`').map((p, i) => (i % 2 ? <code key={i}>{p}</code> : p ? <Fragment key={i}>{p}</Fragment> : null))}
    </>
  )
}

export function LibraryWindow({ api, onClose, initial = 'assets' }: { api: AppApi; onClose: () => void; initial?: LibrarySection }) {
  const [section, setSection] = useState<LibrarySection>(initial)
  const [seen, setSeen] = useState<ReadonlySet<LibrarySection>>(() => new Set([initial]))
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
  const pick = (s: LibrarySection) => {
    setSection(s)
    setSeen((x) => (x.has(s) ? x : new Set([...x, s])))
  }
  const cur = SECTIONS.find((s) => s.key === section)!
  return (
    <div className="kt-sheet-back" role="dialog" aria-modal="true" aria-label="Asset library" data-testid="kt-library" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="kt-card kt-sheet kt-library">
        <header className="kt-card-head">
          <h2>Asset library</h2>
          <div className="kt-seg kt-lib-seg" role="group" aria-label="Which part">
            {SECTIONS.map((s) => (
              <button key={s.key} type="button" className="kt-btn is-small" aria-pressed={s.key === section} onClick={() => pick(s.key)}>
                {s.label}
              </button>
            ))}
          </div>
          <span className="kt-dim">{cur.hint}</span>
          <span className="kt-grow" />
          <button ref={close} type="button" className="kt-btn is-small" onClick={onClose} aria-label="Close asset library">
            ✕
          </button>
        </header>
        {/* a part once opened stays mounted (its filters, picks and scroll are kept), hidden while another is shown */}
        {seen.has('assets') && <div hidden={section !== 'assets'} data-testid="kt-lib-assets"><AssetsSection api={api} /></div>}
        {seen.has('components') && <div hidden={section !== 'components'} data-testid="kt-lib-components"><ComponentsSection api={api} /></div>}
        {seen.has('forms') && <div hidden={section !== 'forms'} data-testid="kt-lib-forms"><FormsSection api={api} /></div>}
        {seen.has('prefs') && <div hidden={section !== 'prefs'} data-testid="kt-lib-prefs"><PrefsSection api={api} /></div>}
        {seen.has('stats') && <div hidden={section !== 'stats'} data-testid="kt-lib-stats"><StatsSection api={api} /></div>}
      </section>
    </div>
  )
}

/** One GET, read when the part is first shown. */
function useOnce<T>(api: AppApi, path: string) {
  const [data, setData] = useState<T | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    let alive = true
    api
      .get<T>(path)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setErr(errorText(e)))
    return () => {
      alive = false
    }
  }, [api, path])
  return { data, err }
}

// ---------------------------------------------------------------------------------------------
// Assets
// ---------------------------------------------------------------------------------------------

type Filters = { type: string; status: string; world: string; q: string }
const NO_FILTERS: Filters = { type: '', status: '', world: '', q: '' }

function AssetsSection({ api }: { api: AppApi }) {
  const [f, setF] = useState<Filters>(NO_FILTERS)
  const [q, setQ] = useState('')
  const [data, setData] = useState<LibraryAssets | null>(null)
  const [items, setItems] = useState<LibraryAsset[]>([])
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)
  const [n, setN] = useState(0)
  const [picked, setPicked] = useState<ReadonlySet<string>>(() => new Set())
  const [by, setBy] = useState(() => (typeof localStorage !== 'undefined' && localStorage.getItem(SIGNER_KEY)) || '')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState<{ text: string; bad: boolean } | null>(null)
  const [big, setBig] = useState<number | null>(null)
  const noteRef = useRef<HTMLInputElement | null>(null)
  const byRef = useRef<HTMLInputElement | null>(null)
  useEffect(() => {
    const t = setTimeout(() => setF((x) => (x.q === q.trim() ? x : { ...x, q: q.trim() })), SEARCH_MS)
    return () => clearTimeout(t)
  }, [q])
  useEffect(() => setPicked(new Set()), [f])
  useEffect(() => {
    let alive = true
    setLoading(true)
    api
      .get<LibraryAssets>(paths.libAssets({ ...f, limit: PAGE }))
      .then((d) => {
        if (!alive) return
        setData(d)
        setItems(d.items)
        setErr('')
      })
      .catch((e) => alive && setErr(errorText(e)))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [api, f, n])
  const more = async () => {
    setLoading(true)
    try {
      const d = await api.get<LibraryAssets>(paths.libAssets({ ...f, offset: items.length, limit: PAGE }))
      setData(d)
      setItems((x) => [...x, ...d.items.filter((a) => !x.some((y) => y.id === a.id))])
    } catch (e) {
      setErr(errorText(e))
    } finally {
      setLoading(false)
    }
  }
  const toggle = (id: string) => setPicked((x) => {
    const s = new Set(x)
    if (s.has(id)) s.delete(id)
    else s.add(id)
    return s
  })
  const review = async (decision: AssetDecision) => {
    setSaid(null)
    if (!picked.size) return
    if (!by.trim()) {
      setSaid({ text: 'Fill in who accepted it: who made this decision', bad: true })
      byRef.current?.focus()
      return
    }
    if (decision !== 'accept' && !note.trim()) {
      setSaid({ text: 'Sending back needs a reason: say in the note what is wrong', bad: true })
      noteRef.current?.focus()
      return
    }
    setBusy(true)
    try {
      const ids = items.filter((a) => picked.has(a.id)).map((a) => a.id)
      const r = await api.post<ReviewResult>(paths.libReview(), { ids, decision, note: note.trim(), by: by.trim() })
      try {
        localStorage.setItem(SIGNER_KEY, by.trim())
      } catch {
        /* private mode */
      }
      const fresh = new Map((r.items ?? []).map((a) => [a.id, a]))
      setItems((x) => x.map((a) => fresh.get(a.id) ?? a))
      setPicked(new Set())
      setNote('')
      setSaid({ text: `${decision === 'accept' ? 'Accepted' : 'Sent back'} ${ids.length}, registered as "${statusWord(r.status)}"${r.output ? `: ${r.output}` : ''}`, bad: false })
      setN((x) => x + 1) // the counts, and the filter may no longer take them
    } catch (e) {
      setSaid({ text: errorText(e), bad: true })
    } finally {
      setBusy(false)
    }
  }
  const types = useMemo(() => {
    const t = Object.keys(data?.counts ?? {})
    return f.type && !t.includes(f.type) ? [...t, f.type] : t
  }, [data?.counts, f.type])
  const images = items.filter((a) => a.kind === 'image' && a.has_file)
  const set = (k: keyof Filters, v: string) => setF((x) => ({ ...x, [k]: v }))
  if (err && !data) return <p className="kt-error" role="alert">The asset library could not be read: {err}</p>
  return (
    <div className="kt-lib-assets">
      {data && (
        <ul className="kt-lib-counts" aria-label="Counts by type">
          {Object.entries(data.counts).map(([t, row]) => {
            const total = Object.values(row).reduce((a, b) => a + b, 0)
            return (
              <li key={t}>
                <button type="button" className="kt-lib-count" aria-pressed={f.type === t} onClick={() => set('type', f.type === t ? '' : t)} title={`Show only ${typeWord(t)}`}>
                  <b>{typeWord(t)} {total}</b>
                  <span className="kt-dim">{Object.entries(row).map(([s, k]) => `${statusWord(s)} ${k}`).join(' · ')}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <div className="kt-lib-filters">
        <select className="kt-select" aria-label="Type" value={f.type} onChange={(e) => set('type', e.target.value)}>
          <option value="">All types</option>
          {types.map((t) => (
            <option key={t} value={t}>
              {typeWord(t)}{typeWord(t).toLowerCase() === t.toLowerCase() ? '' : ` (${t})`}
            </option>
          ))}
        </select>
        <select className="kt-select" aria-label="Status" value={f.status} onChange={(e) => set('status', e.target.value)}>
          <option value="">All statuses</option>
          {(data?.statuses ?? Object.keys(STATUS_WORD)).map((s) => (
            <option key={s} value={s}>
              {statusWord(s)}
            </option>
          ))}
        </select>
        <select className="kt-select" aria-label="World" value={f.world} onChange={(e) => set('world', e.target.value)}>
          <option value="">All worlds</option>
          {Object.entries(data?.worlds ?? {}).map(([w, k]) => (
            <option key={w} value={w}>
              {w} ({k})
            </option>
          ))}
        </select>
        <input className="kt-lib-search" type="search" aria-label="Search assets" placeholder="Search ID, source, tag, concept" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="kt-dim" role="status">
          {data ? `${data.total} ${data.total === 1 ? 'asset' : 'assets'}${data.total > items.length ? `, showing ${items.length}` : ''}` : ''}
          {loading ? ' (loading…)' : ''}
          {data?.updated ? ` · register updated ${data.updated}` : ''}
        </span>
      </div>
      <div className="kt-lib-batch" role="group" aria-label="Batch review">
        <b>{picked.size} selected</b>
        <button type="button" className="kt-btn is-small" onClick={() => setPicked(new Set(items.map((a) => a.id)))} disabled={!items.length}>
          Select this page
        </button>
        {picked.size > 0 && (
          <button type="button" className="kt-btn is-small" onClick={() => setPicked(new Set())}>
            Clear
          </button>
        )}
        <input ref={byRef} className="kt-lib-by" aria-label="Accepted by" placeholder="Accepted by" value={by} maxLength={60} onChange={(e) => setBy(e.target.value)} />
        <input ref={noteRef} className="kt-lib-note" aria-label="Note" placeholder="Note (required when sending back: say what is wrong)" value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} />
        <button type="button" className="kt-btn is-primary" onClick={() => void review('accept')} disabled={!picked.size || busy}>
          {busy ? 'Submitting…' : 'Accept'}
        </button>
        <button type="button" className="kt-btn is-danger" onClick={() => void review('reject')} disabled={!picked.size || busy}>
          Send back
        </button>
      </div>
      {said && (
        <p className={said.bad ? 'kt-error' : 'kt-dim kt-lib-said'} role={said.bad ? 'alert' : 'status'}>
          {said.text}
        </p>
      )}
      {data && !items.length && <p className="kt-dim">No assets match these filters.</p>}
      <ul className="kt-assets" aria-label="Assets">
        {items.map((a) => (
          <AssetCard key={a.id} a={a} on={picked.has(a.id)} onToggle={() => toggle(a.id)} onOpen={a.kind === 'image' && a.has_file ? () => setBig(images.indexOf(a)) : undefined} />
        ))}
      </ul>
      {data && data.total > items.length && (
        <button type="button" className="kt-btn kt-lib-more" onClick={() => void more()} disabled={loading}>
          Show {Math.min(PAGE, data.total - items.length)} more ({data.total - items.length} left)
        </button>
      )}
      {big !== null && images[big] && (
        <Viewer
          title="Assets"
          items={images.map((a) => ({ key: a.id, kind: 'image' as const, src: paths.libFile(a.id), label: a.id, sub: [typeWord(a.type), a.worlds.join(', '), a.license, statusWord(a.status)].filter(Boolean).join(' · ') }))}
          at={big}
          onAt={setBig}
          onClose={() => setBig(null)}
        />
      )}
    </div>
  )
}

function AssetCard({ a, on, onToggle, onOpen }: { a: LibraryAsset; on: boolean; onToggle: () => void; onOpen?: () => void }) {
  const img = a.kind === 'image' && a.has_file ? (a.thumb ? paths.libThumb(a.id) : paths.libFile(a.id)) : null
  const wave = a.kind === 'audio' && a.thumb ? paths.libThumb(a.id) : null
  const failed = a.checks?.failed ?? []
  return (
    <li className={`kt-asset${on ? ' is-picked' : ''}`} data-testid="kt-asset" data-id={a.id}>
      <span className="kt-asset-img">
        {img && onOpen ? (
          <button type="button" className="kt-asset-open" onClick={onOpen} aria-label={`View large: ${a.id}`}>
            <img src={img} alt="" loading="lazy" decoding="async" />
          </button>
        ) : wave ? (
          <img className="is-wave" src={wave} alt={`Waveform of ${a.id}`} loading="lazy" decoding="async" />
        ) : (
          <span className="kt-media-noimg">{a.has_file ? `${a.ext || a.kind}, no thumbnail` : 'The registered file is not on this Mac'}</span>
        )}
        <span className={`kt-asset-status is-${a.status}`}>{statusWord(a.status)}</span>
        <label className="kt-asset-pick" title="Tick to accept or send back together">
          <input type="checkbox" checked={on} onChange={onToggle} aria-label={`Select ${a.id}`} />
        </label>
      </span>
      {a.kind === 'audio' && a.has_file && <audio className="kt-asset-audio" controls preload="none" src={paths.libFile(a.id)} aria-label={`Play ${a.id}`} data-testid="kt-asset-audio" />}
      <code className="kt-asset-id" title={a.id}>{a.id}</code>
      <span className="kt-sample-tags">
        <span className="kt-tag">{typeWord(a.type)}</span>
        {a.worlds.map((w) => (
          <span key={w} className="kt-tag">{w}</span>
        ))}
        {a.license && <span className="kt-tag" title={[a.attribution, a.license_url].filter(Boolean).join(' · ') || undefined}>{a.license}</span>}
      </span>
      {a.checks && (
        <span className={`kt-asset-check${a.checks.ok ? ' is-ok' : ' is-bad'}`} title={failed.map((x) => `${x.key}: ${x.msg}`).join('\n') || undefined}>
          {a.checks.ok ? `Automatic checks: all ${a.checks.n} passed` : `Automatic checks: ${failed.length}/${a.checks.n} failed: ${failed.map((x) => x.msg || x.key).join('; ')}`}
        </span>
      )}
      {a.review && (
        <span className="kt-dim kt-asset-review">
          {a.review.by ?? 'Someone'}{a.review.at ? ` (${a.review.at})` : ''}
          {a.review.note ? `: ${a.review.note}` : ''}
        </span>
      )}
      {a.note && <span className="kt-sample-line" title={a.note}>{a.note}</span>}
    </li>
  )
}

// ---------------------------------------------------------------------------------------------
// Components
// ---------------------------------------------------------------------------------------------

function ComponentsSection({ api }: { api: AppApi }) {
  const { data, err } = useOnce<LibraryComponent[]>(api, paths.libComponents())
  const [open, setOpen] = useState<string | null>(null)
  if (err) return <p className="kt-error" role="alert">The component library could not be read: {err}</p>
  if (!data) return <p className="kt-dim">Reading the component library…</p>
  const cur = open ? data.find((c) => c.name === open) : undefined
  if (cur) return <ComponentCardView api={api} c={cur} onBack={() => setOpen(null)} />
  return (
    <>
      <p className="kt-dim">{data.length} {data.length === 1 ? 'component' : 'components'} · {data.filter((c) => c.card).length} recipe {data.filter((c) => c.card).length === 1 ? 'card' : 'cards'} · stills taken from the component sample vdlc-hf-kit-demo</p>
      <ul className="kt-comps" aria-label="Components">
        {data.map((c) => (
          <li key={c.name}>
            <button type="button" className="kt-comp" onClick={() => setOpen(c.name)} aria-label={`Component ${c.name}${c.card ? ': view recipe card' : ': no recipe card'}`} data-testid="kt-comp">
              <span className="kt-preview-img">
                {c.preview ? <img src={paths.libPreview(c.name)} alt="" loading="lazy" decoding="async" /> : <span className="kt-media-noimg">Not in the component sample</span>}
                {c.preview_at !== null && <span className="kt-preview-count">{c.preview_at.toFixed(1)} s</span>}
              </span>
              <b className="kt-comp-name kt-mono">{c.name}</b>
              <span className="kt-comp-what"><Ticks text={c.what} /></span>
              <span className="kt-comp-row"><span className="kt-dim">Parameters</span> <Ticks text={c.params} /></span>
              <span className="kt-comp-row"><span className="kt-dim">Forms</span> <Ticks text={c.forms} /></span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

function ComponentCardView({ api, c, onBack }: { api: AppApi; c: LibraryComponent; onBack: () => void }) {
  const [card, setCard] = useState<ComponentCard | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    if (!c.card) return
    let alive = true
    api
      .get<ComponentCard>(paths.libCard(c.name))
      .then((d) => alive && setCard(d))
      .catch((e) => alive && setErr(errorText(e)))
    return () => {
      alive = false
    }
  }, [api, c.name, c.card])
  return (
    <article className="kt-comp-card" aria-label={`Recipe card of component ${c.name}`} data-testid="kt-comp-card">
      <div className="kt-comp-card-bar">
        <button type="button" className="kt-btn is-small" onClick={onBack}>
          ‹ All components
        </button>
        <b>{card?.title || c.name}</b>
        {c.card && <code className="kt-dim">{c.card}</code>}
      </div>
      <div className="kt-comp-card-top">
        {c.preview && <img className="kt-comp-card-img" src={paths.libPreview(c.name)} alt={`${c.name} in the component sample`} />}
        <dl className="kt-comp-facts">
          <dt>What it does</dt>
          <dd><Ticks text={c.what} /></dd>
          <dt>Parameters</dt>
          <dd><Ticks text={c.params} /></dd>
          <dt>Forms</dt>
          <dd><Ticks text={c.forms} /></dd>
          <dt>Source</dt>
          <dd><Ticks text={c.source} /></dd>
          <dt>Sample</dt>
          <dd>
            <Ticks text={c.sample} />
            {c.preview_at !== null && <span className="kt-dim">(still at {c.preview_at.toFixed(2)} s{c.preview_scene ? `, ${c.preview_scene}` : ''})</span>}
          </dd>
        </dl>
      </div>
      {!c.card ? (
        <p className="kt-dim">This component has no recipe card yet.</p>
      ) : card ? (
        <div className="kt-md msg-content kt-comp-md">
          <MarkdownRenderer content={card.text} />
        </div>
      ) : err ? (
        <p className="kt-error" role="alert">The recipe card could not be read: {err}</p>
      ) : (
        <p className="kt-dim">Reading the recipe card…</p>
      )}
    </article>
  )
}

// ---------------------------------------------------------------------------------------------
// Forms
// ---------------------------------------------------------------------------------------------

const LEVEL_TONE: Record<string, string> = { Verified: 'ok', 'Can do': 'info', 'Needs parts': 'warn' }

/** A need of a form the library does not cover now: the tool lists it as missing, or its state is none. */
export const needMissing = (r: FormRow, need: { need: string; state: string }) => r.missing.includes(need.need) || need.state === 'none'

function FormsSection({ api }: { api: AppApi }) {
  const { data, err } = useOnce<FormsCapabilities>(api, paths.libForms())
  if (err) return <p className="kt-error" role="alert">The forms inventory could not be run: {err}</p>
  if (!data) return <p className="kt-dim">Taking inventory (tools/capabilities.py)…</p>
  const by = (l: string) => data.rows.filter((r) => r.level === l).length
  return (
    <>
      <p className="kt-dim" data-testid="kt-forms-summary">
        {data.rows.length} {data.rows.length === 1 ? 'form' : 'forms'}: Verified {by('Verified')} · Can do {by('Can do')} · Needs parts {by('Needs parts')}
        {data.at ? ` · inventory taken ${data.at}` : ''}
        {data.generic_components?.length ? ` · generic components ${data.generic_components.join(', ')}` : ''}
      </p>
      <div className="kt-lib-tablewrap">
        <table className="kt-lib-table kt-forms" aria-label="Forms">
          <thead>
            <tr>
              <th>Form</th>
              <th>Readiness</th>
              <th>Samples</th>
              <th>Recipe cards</th>
              <th>Components</th>
              <th>Parts needed</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((r) => (
              <tr key={r.form} data-testid="kt-form-row" data-form={r.form}>
                <td>
                  <b>{r.name}</b>
                  <br />
                  <code className="kt-dim">{r.form}</code> {r.group && <span className="kt-tag">Group {r.group}</span>}
                </td>
                <td>
                  <span className={`kt-pill tone-${LEVEL_TONE[r.level] ?? 'idle'}`}>{r.level}</span>
                  {r.status && r.status !== r.level && <div className="kt-dim kt-forms-status"><Ticks text={r.status} /></div>}
                </td>
                <td className="kt-forms-samples">{r.samples ? <Ticks text={r.samples} /> : <span className="kt-dim">None</span>}</td>
                <td className="kt-num">{r.cards}</td>
                <td title={r.components.join(', ') || undefined}>
                  <span className="kt-num">{r.components.length}</span>
                  {r.components.length > 0 && <span className="kt-dim kt-forms-comps"> {r.components.join(', ')}</span>}
                </td>
                <td>
                  <ul className="kt-needs">
                    {r.needs.map((x) => (
                      <li key={x.need} className={`kt-need${needMissing(r, x) ? ' is-missing' : x.state === 'have' ? ' is-ok' : ''}`} title={x.source || undefined}>
                        {x.name}: {x.state}
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

// ---------------------------------------------------------------------------------------------
// Statistics
// ---------------------------------------------------------------------------------------------

/** Minutes as the table shows them: under a minute in seconds. */
export function fmtMin(m: number | null | undefined): string {
  if (m === null || m === undefined || !Number.isFinite(m)) return '—'
  if (m < 1) return `${Math.max(1, Math.round(m * 60))} s`
  return `${m < 10 ? m.toFixed(1) : Math.round(m)} min`
}
const pct = (x: number | null | undefined) => (x === null || x === undefined || !Number.isFinite(x) ? '—' : `${Math.round(x * 100)}%`)

function PrefsSection({ api }: { api: AppApi }) {
  const { data, err } = useOnce<PrefLibrary>(api, paths.libPrefs())
  if (err) return <p className="kt-error" role="alert">The preference library could not be read: {err}</p>
  if (!data) return <p className="kt-dim">Reading the preference library (tools/prefs.py)…</p>
  const scope = (file: string) => (file === 'global.md' ? 'All' : file === 'unsorted.md' ? 'Unsorted (not used automatically; sort it first, then move it)' : file.startsWith('purpose-') ? `Purpose: ${data.purposes[file.slice(8, -3)] ?? file.slice(8, -3)}` : file.startsWith('style-') ? `Style: ${file.slice(6, -3)}` : file)
  return (
    <>
      <p className="kt-dim">{data.cards.length} in all. A "Trial" card that was used in two finished runs without being overturned becomes "Stable". To change or delete one: open the matching file in <code>{data.dir}/</code> and edit it, or delete the whole card.</p>
      <div className="kt-lib-tablewrap">
        <table className="kt-lib-table" aria-label="Preferences">
          <thead><tr><th>ID</th><th>Status</th><th>Request</th><th>Applies to</th><th>Source</th><th>Confirmed</th></tr></thead>
          <tbody>
            {data.cards.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td><td>{c.status}</td><td>{c.text || c.title}</td><td>{scope(c.file)}</td><td className="kt-dim">{c.source}</td><td>{c.confirmed} {c.confirmed === 1 ? 'time' : 'times'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function StatsSection({ api }: { api: AppApi }) {
  const { data, err } = useOnce<RunStats>(api, paths.libStats())
  if (err) return <p className="kt-error" role="alert">The run statistics could not be run: {err}</p>
  if (!data) return <p className="kt-dim">Calculating (tools/runstats.py)…</p>
  const keys = Object.keys(data.versions)
  const order = [...keys].sort((a, b) => Number(b === data.latest) - Number(a === data.latest) || b.localeCompare(a))
  if (!order.length) return <p className="kt-dim">No finished runs to calculate from yet.</p>
  const [main, ...rest] = order
  return (
    <>
      <p className="kt-dim">
        Basis: all rounds of a node in one run are added up; time excludes queueing and waiting for approval; the median is taken. Calculated {data.generated_at}.
      </p>
      <StatsTable v={data.versions[main]} id={main} />
      {rest.map((k) => (
        <details key={k} className="kt-stats-ref">
          <summary>{data.versions[k].label} (reference: the nodes differ, so counted separately)</summary>
          <StatsTable v={data.versions[k]} id={k} />
        </details>
      ))}
    </>
  )
}

function StatsTable({ v, id }: { v: StatsVersion; id: string }) {
  const s = v.summary ?? {}
  return (
    <section className="kt-stats" aria-label={`${v.label} each node`} data-testid={`kt-stats-${id}`}>
      <p className="kt-stats-sum">
        <b>{v.label}</b> · {v.runs} {v.runs === 1 ? 'run' : 'runs'}
        {s.g0_wall_min ? ` · to the Kickoff gate ${fmtMin(s.g0_wall_min.median)}, ${fmtCredits(s.g0_credits?.median)} credits` : ''}
        {s.wall_min ? ` · whole run ${fmtMin(s.wall_min.median)} (team working ${fmtMin(s.team_min?.median)}), ${fmtCredits(s.credits?.median)} credits` : ''}
      </p>
      <div className="kt-lib-tablewrap">
        <table className="kt-lib-table">
          <thead>
            <tr>
              <th>Node</th>
              <th>Type</th>
              <th className="kt-num">Runs</th>
              <th className="kt-num">Typical time</th>
              <th className="kt-num">Typical credits</th>
              <th className="kt-num">Rounds per run</th>
              <th className="kt-num">Send-back rate</th>
              <th className="kt-num">Success rate</th>
            </tr>
          </thead>
          <tbody>
            {v.roles.map((r) => (
              <tr key={r.key} data-testid="kt-stats-row" data-role={r.key}>
                <td>
                  {r.title} <code className="kt-dim">{r.key}</code>
                  {r.gate && <span className="kt-tag">Gate {r.gate}</span>}
                </td>
                <td>{r.node === 'tool' ? 'Tool' : 'agent'}</td>
                <td className="kt-num">{r.runs}{r.skipped ? ` (skipped ${r.skipped})` : ''}</td>
                <td className="kt-num">{fmtMin(r.lane_min?.median)}</td>
                <td className="kt-num">{r.node === 'tool' && !r.lane_credits ? 'none' : fmtCredits(r.lane_credits?.median)}</td>
                <td className="kt-num">{r.attempts_per_lane ? r.attempts_per_lane.median : '—'}</td>
                <td className="kt-num">{pct(r.bounce_rate)}</td>
                <td className="kt-num">{pct(r.success_rate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
