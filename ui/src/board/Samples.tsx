/**
 * Sample films: the films this team has made (GET /samples, the list generated from the film register), one card per film: poster
 * frame, title, one line, form, world, engine, length, status. Click to play; below it are its direction (angle, hook, payoff)
 * and 4 still frames. On an empty board they are laid out directly; with a run, the Sample films button in the header or in the
 * pictures card strip opens them as a card window.
 */
import { useEffect, useRef, useState } from 'react'
import type { AppApi } from '@kirocrew/app-sdk'
import type { Sample, SampleList } from '../types'
import { paths } from './format'
import { errorText } from './useBoard'
import { Viewer } from './Viewer'

const ENGINE: Record<string, string> = { hyperframes: 'HyperFrames', 'canvas-kit': 'canvas' }

export function fmtLen(s: number): string {
  const t = Math.round(s)
  return t >= 60 ? `${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')} s` : `${t} s`
}

function useSamples(api: AppApi) {
  const [data, setData] = useState<SampleList | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    let live = true
    api
      .get<SampleList>(paths.samples())
      .then((d) => live && setData(d))
      .catch((e) => live && setErr(errorText(e)))
    return () => {
      live = false
    }
  }, [api])
  return { data, err }
}

function SampleCard({ s, onOpen }: { s: Sample; onOpen: () => void }) {
  return (
    <li>
      <button type="button" className="kt-sample" onClick={onOpen} aria-label={`Play sample: ${s.title}`} data-testid="kt-sample">
        <span className="kt-preview-img">
          {s.poster ? <img src={paths.sample(s.id, 'poster')} alt="" loading="lazy" decoding="async" /> : <span className="kt-media-noimg">No poster</span>}
          <span className="kt-preview-play" aria-hidden="true">▶</span>
          <span className="kt-preview-count">{fmtLen(s.duration_s)}</span>
          <span className={`kt-sample-status${/^sign/i.test(s.status) ? ' is-signed' : ''}`}>{s.status}</span>
        </span>
        <b className="kt-sample-title">{s.title}</b>
        {s.line && <span className="kt-sample-line">{s.line}</span>}
        <span className="kt-sample-tags">
          <span className="kt-tag">{s.form_name || 'No form'}</span>
          <span className="kt-tag">{s.world}</span>
          <span className="kt-tag">{ENGINE[s.engine] ?? s.engine}</span>
        </span>
      </button>
    </li>
  )
}

function SampleDetail({ s }: { s: Sample }) {
  return (
    <span className="kt-sample-detail">
      {[s.form_name && `Form: ${s.form_name}`, `World: ${s.world}`, `Engine: ${ENGINE[s.engine] ?? s.engine}`, fmtLen(s.duration_s), s.date, s.status].filter(Boolean).join(' · ')}
      {(s.angle || s.hook || s.payoff) && <br />}
      {[s.angle && `Angle: ${s.angle}`, s.hook && `Hook: ${s.hook}`, s.payoff && `Payoff: ${s.payoff}`].filter(Boolean).join(' · ')}
    </span>
  )
}

export function SampleGrid({ api, compact = false }: { api: AppApi; compact?: boolean }) {
  const { data, err } = useSamples(api)
  const [open, setOpen] = useState<number | null>(null)
  const list = data?.samples ?? []
  if (err) return <p className="kt-dim" role="status">Sample films could not be read: {err}</p>
  if (!data) return <p className="kt-dim">Reading sample films…</p>
  if (!list.length) return <p className="kt-dim" role="status">{data.error || 'The sample film library is empty'}</p>
  const cur = open === null ? null : list[open]
  return (
    <>
      <ul className={`kt-samples${compact ? ' is-compact' : ''}`} aria-label="Samples">
        {list.map((s, i) => (
          <SampleCard key={s.id} s={s} onOpen={() => setOpen(i)} />
        ))}
      </ul>
      {cur && open !== null && (
        <Viewer
          title="Sample"
          items={list.map((s) => ({ key: s.id, kind: 'video' as const, src: paths.sample(s.id, 'video'), poster: s.poster ? paths.sample(s.id, 'poster') : undefined, label: s.title, sub: <SampleDetail s={s} /> }))}
          at={open}
          onAt={setOpen}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  )
}

/** The sample films on an empty board: see what kind of films this team has made before writing a requirement; the asset library (assets, components, forms, statistics) also opens from here. */
export function SampleShelf({ api, onLibrary }: { api: AppApi; onLibrary?: () => void }) {
  return (
    <section className="kt-card kt-shelf" aria-label="Sample films" data-testid="kt-shelf">
      <header className="kt-card-head">
        <h2>Sample films</h2>
        <span className="kt-dim">Films this team has made; click to play. Different forms, worlds and engines give different looks</span>
        <span className="kt-grow" />
        {onLibrary && (
          <button type="button" className="kt-btn is-small" onClick={onLibrary} title="Assets, components, forms and run statistics">
            Asset library
          </button>
        )}
      </header>
      <SampleGrid api={api} />
    </section>
  )
}

/** With a run, the sample films are a card window. */
export function SampleWindow({ api, onClose }: { api: AppApi; onClose: () => void }) {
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
  return (
    <div className="kt-sheet-back" role="dialog" aria-modal="true" aria-label="Sample films" data-testid="kt-sample-window" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="kt-card kt-sheet">
        <header className="kt-card-head">
          <h2>Sample films</h2>
          <span className="kt-dim">Films this team has made; click to play</span>
          <span className="kt-grow" />
          <button ref={close} type="button" className="kt-btn is-small" onClick={onClose} aria-label="Close sample films">
            ✕
          </button>
        </header>
        <SampleGrid api={api} />
      </section>
    </div>
  )
}
