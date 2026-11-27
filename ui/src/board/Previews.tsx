/**
 * Pictures: what this run has made so far, one card per stage from left to right in the film's order of progress (Directions →
 * World → Storyboard → Key frames → Animatic → Review → Final film); each card shows the latest of its stage with a count in the
 * corner; click to see it large or play it in an overlay, and ‹ › step through everything of that stage. A film's card uses
 * the poster frame the backend extracts (`GET /runs/<id>/poster`). With no pictures yet, it says when they will come and links to the sample films.
 */
import { useState } from 'react'
import type { AppApi } from '@kirocrew/app-sdk'
import type { MediaItem, MediaStage, RunDetail } from '../types'
import { fmtAgo, fmtBytes, mediaAt, paths } from './format'
import { useServerNow } from './hooks'
import { mediaSrc } from './Media'
import { Viewer, type ViewItem } from './Viewer'
import { errorText } from './useBoard'

export const STAGE_ORDER: MediaStage[] = ['Directions', 'World', 'Storyboard', 'Key frames', 'Animatic', 'Review', 'Final film', 'Contact sheet', 'Still frames']
const STAGE_HINT: Record<MediaStage, string> = {
  Directions: '1.2 Creative proposal samples', World: '2.2 World style samples', Storyboard: '2.6 Storyboard contact sheet', 'Key frames': 'Key frames of each shot', Animatic: 'Animatic and rough cut (draft)',
  Review: 'Review contact sheets pulled by marks, transitions and phone size', 'Final film': 'The delivery cut', 'Contact sheet': 'Contact sheet assembled by a tool', 'Still frames': 'Other still frames',
}

/** When the backend's stage is missing (an old record) or not one of these, guess it from the path, as backend board.media_stage does. */
export function stageOf(m: MediaItem): MediaStage {
  if (m.stage && STAGE_ORDER.includes(m.stage)) return m.stage
  const name = m.path.split('/').pop()?.toLowerCase() ?? ''
  if (m.path.startsWith('renders/')) {
    if (m.path.includes('_sheets/')) return 'Review'
    if (/delivery|final|sound/.test(name)) return 'Final film'
    return /draft|animatic|preview/.test(name) ? 'Animatic' : 'Final film'
  }
  if (m.path.startsWith('docs/sheets/')) return name.startsWith('1.2') ? 'Directions' : name.startsWith('2.2') ? 'World' : name.startsWith('2.6') ? 'Storyboard' : 'Still frames'
  if (m.path.startsWith('build/frames/')) return 'Key frames'
  return m.path.startsWith('build/sheet/') ? 'Contact sheet' : 'Still frames'
}

/** Grouped by stage, the groups in STAGE_ORDER, the newest first within a group. */
export function byStage(media: ReadonlyArray<MediaItem>): { stage: MediaStage; items: MediaItem[] }[] {
  const groups = new Map<MediaStage, MediaItem[]>()
  for (const m of media) {
    const s = stageOf(m)
    groups.set(s, [...(groups.get(s) ?? []), m])
  }
  return STAGE_ORDER.filter((s) => groups.has(s)).map((s) => ({ stage: s, items: [...groups.get(s)!].sort((a, b) => mediaAt(b) - mediaAt(a)) }))
}

export const posterSrc = (run: string, m: MediaItem) => paths.poster(run, m.path, mediaAt(m))

/** Where the final film is on this Mac: select it in Finder, or open it with the default player, and take it away. */
export function FilmActions({ api, run }: { api: AppApi; run: string }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const go = (app: 'film-reveal' | 'film-play') => {
    setMsg(null)
    api
      .post(paths.open(run), { app })
      .then(() => setMsg({ ok: true, text: app === 'film-reveal' ? 'Selected the film in Finder' : 'Opened in the player' }))
      .catch((e) => setMsg({ ok: false, text: errorText(e) }))
  }
  return (
    <span className="kt-film-acts" data-testid="kt-film-acts">
      <button type="button" className="kt-btn is-small is-primary" onClick={() => go('film-reveal')} title="Open the folder holding the film in Finder, with the film selected">
        📁 Open film folder
      </button>
      <button type="button" className="kt-btn is-small" onClick={() => go('film-play')} title="Open the film with this Mac's default player">
        ▶ Open in player
      </button>
      {msg && (
        <span role="status" className={msg.ok ? 'kt-dim' : 'kt-error'}>
          {msg.text}
        </span>
      )}
    </span>
  )
}

export function PreviewStrip({ run, onSamples, api }: { run: RunDetail; onSamples?: () => void; api?: AppApi }) {
  const now = useServerNow()
  const groups = byStage(run.media ?? [])
  const [open, setOpen] = useState<{ stage: MediaStage; at: number } | null>(null)
  const newest = (run.media ?? []).reduce<MediaItem | null>((a, m) => (!a || mediaAt(m) > mediaAt(a) ? m : a), null)
  const view = (items: MediaItem[]): ViewItem[] =>
    items.map((m) => ({
      key: m.path, kind: m.kind, src: mediaSrc(run.id, m), label: m.label, poster: m.kind === 'video' ? posterSrc(run.id, m) : undefined,
      sub: `Written ${fmtAgo(now - mediaAt(m))} · ${fmtBytes(m.bytes)} · ${m.path}`,
    }))
  const openGroup = open ? groups.find((g) => g.stage === open.stage) : undefined
  return (
    <section className="kt-card kt-previews" aria-label="Pictures" data-testid="kt-previews">
      <header className="kt-card-head">
        <h2>Pictures</h2>
        <span className="kt-dim">{groups.length ? `${(run.media ?? []).length} ${(run.media ?? []).length === 1 ? 'file' : 'files'} · in the film's order of progress; click to view large or play` : 'The pictures this run has made'}</span>
        <span className="kt-grow" />
        {api && (run.media ?? []).some((m) => m.kind === 'video') && <FilmActions api={api} run={run.id} />}
        {onSamples && (
          <button type="button" className="kt-btn is-small" onClick={onSamples} title="Films this team has made">
            Sample films
          </button>
        )}
      </header>
      {!groups.length ? (
        <p className="kt-dim kt-previews-empty" data-testid="kt-previews-empty">
          No pictures yet. The creative direction samples, the storyboard contact sheet and the animatic will appear here in order, once they are made.
        </p>
      ) : (
        <ol className="kt-previews-row">
          {groups.map((g) => {
            const m = g.items[0]
            const thumb = m.kind === 'video' ? posterSrc(run.id, m) : mediaSrc(run.id, m)
            const fresh = newest?.path === m.path
            return (
              <li key={g.stage}>
                <button type="button" className={`kt-preview${fresh ? ' is-fresh' : ''}`} onClick={() => setOpen({ stage: g.stage, at: 0 })} title={STAGE_HINT[g.stage]} aria-label={`${g.stage}: ${m.label}${g.items.length > 1 ? `, ${g.items.length} in all` : ''}`}>
                  <span className="kt-preview-img">
                    <img src={thumb} alt="" loading="lazy" decoding="async" />
                    {m.kind === 'video' && <span className="kt-preview-play" aria-hidden="true">▶</span>}
                    {g.items.length > 1 && <span className="kt-preview-count">×{g.items.length}</span>}
                    {fresh && <span className="kt-preview-new">Latest</span>}
                    {m.role && <span className="kt-preview-wip" title="Still in this role's own working folder, not merged into the run branch">Not merged yet</span>}
                  </span>
                  <span className="kt-preview-stage">{g.stage}</span>
                  <span className="kt-preview-name">{m.label}</span>
                  <small className="kt-dim">{fmtAgo(now - mediaAt(m))}</small>
                </button>
              </li>
            )
          })}
        </ol>
      )}
      {open && openGroup && (
        <Viewer title={open.stage} items={view(openGroup.items)} at={Math.min(open.at, openGroup.items.length - 1)} onAt={(i) => setOpen({ stage: open.stage, at: i })} onClose={() => setOpen(null)} />
      )}
    </section>
  )
}
