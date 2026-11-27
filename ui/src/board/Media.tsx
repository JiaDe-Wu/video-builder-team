/**
 * Film and stills: what a video team has made so far, from the run branch's working directory (run.media). The videos
 * (renders/*.mp4) play right here, one at a time: the list beside the player picks which. The stills (docs/sheets, the
 * contact sheet build/sheet/contact.jpg, build/frames) are a grid of thumbnails; one opens large, and ‹ › step through.
 * Each file is named by its label and shows when it was last written.
 *
 * The bytes are `GET /runs/<id>/media?path=`, which the browser loads itself as the <video> / <img> src. The app's calls
 * (useAppApi) carry no token: they are same-origin fetches with the dashboard's session cookie, and a media src on the
 * same origin sends that cookie too, so the route sees the dashboard owner as for every other call. A video streams with
 * Range requests this way instead of being read into memory first.
 */
import { useEffect, useRef, useState } from 'react'
import type { MediaItem, RunDetail } from '../types'
import { fmtAgo, fmtBytes, fmtStamp, mediaAt, paths } from './format'
import { useServerNow } from './hooks'

/** Where a file's bytes are: the app's media route; `v` (its mtime) makes a file written again a new URL, so a new render
 * is not served from the browser's cache. */
let sourceOf = (run: string, m: MediaItem): string => paths.media(run, m.path, mediaAt(m), m.role)

/** The standalone preview has no backend: it puts pictures of its own here. */
export function setMediaSource(fn: (run: string, m: MediaItem) => string): void {
  sourceOf = fn
}

export const mediaSrc = (run: string, m: MediaItem) => sourceOf(run, m)

/** Stills shown before "Show all" (a run renders dozens of frames). */
export const STILLS_SHOWN = 24

/** The video to play first: the one written last. */
export function newestOf(items: ReadonlyArray<MediaItem>): MediaItem | null {
  return items.reduce<MediaItem | null>((a, m) => (!a || mediaAt(m) > mediaAt(a) ? m : a), null)
}

function When({ m }: { m: MediaItem }) {
  const now = useServerNow()
  const at = mediaAt(m)
  return (
    <time dateTime={new Date(at * 1000).toISOString()} title={`Written ${fmtAgo(now - at)}`}>
      {fmtStamp(at)}
    </time>
  )
}

export function MediaPanel({ run, inDrawer = false }: { run: RunDetail; inDrawer?: boolean }) {
  const media = run.media ?? []
  const videos = media.filter((m) => m.kind === 'video')
  const images = media.filter((m) => m.kind === 'image')
  const [pick, setPick] = useState<string | null>(null)
  const [big, setBig] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  const [broken, setBroken] = useState<ReadonlySet<string>>(() => new Set())
  const cur = videos.find((v) => v.path === pick) ?? newestOf(videos)
  const curSrc = cur ? mediaSrc(run.id, cur) : ''
  const shown = all ? images : images.slice(0, STILLS_SHOWN)
  const bigAt = big === null ? -1 : images.findIndex((m) => m.path === big)
  const fail = (src: string) => setBroken((b) => (b.has(src) ? b : new Set([...b, src])))
  return (
    <section id={inDrawer ? undefined : 'kt-media'} className={`kt-card kt-media${inDrawer ? ' is-drawer' : ''}`} aria-label="Film and stills" data-testid="kt-media">
      <header className="kt-card-head">
        <h2>Film and stills</h2>
        <span className="kt-dim">
          {[videos.length ? `${videos.length} ${videos.length === 1 ? 'film' : 'films'}` : '', images.length ? `${images.length} still ${images.length === 1 ? 'frame' : 'frames'}` : '', 'files in the run branch working folder'].filter(Boolean).join(' · ')}
        </span>
      </header>
      {!media.length && (
        <p className="kt-dim kt-media-empty" data-testid="kt-media-empty">
          {run.imported ? `No final film or still frames yet (an imported run carries only the record; the files stay on "${run.imported.from}")` : 'No final film or still frames yet'}
        </p>
      )}
      {cur && (
        <div className={`kt-media-videos${videos.length > 1 ? ' has-list' : ''}`}>
          <figure className="kt-media-stage">
            {broken.has(curSrc) ? (
              <p className="kt-media-bad" role="status">
                Cannot play "{cur.label}": the file cannot be read, or the browser does not support its encoding
              </p>
            ) : (
              <video
                key={curSrc}
                className="kt-media-player"
                src={curSrc}
                controls
                preload="metadata"
                playsInline
                aria-label={`Film: ${cur.label}`}
                data-testid="kt-media-player"
                onError={() => fail(curSrc)}
              />
            )}
            <figcaption>
              <b>{cur.label}</b>
              <span className="kt-dim">
                <When m={cur} /> · {fmtBytes(cur.bytes)} · <code>{cur.path}</code>
              </span>
            </figcaption>
          </figure>
          {videos.length > 1 && (
            <ol className="kt-media-vlist" aria-label="Films">
              {videos.map((v) => (
                <li key={v.path}>
                  <button type="button" className="kt-media-vbtn" aria-pressed={v.path === cur.path} onClick={() => setPick(v.path)} title={v.path}>
                    <span aria-hidden="true">{v.path === cur.path ? '▶' : '▷'}</span>
                    <b>{v.label}</b>
                    <small className="kt-dim">
                      <When m={v} /> · {fmtBytes(v.bytes)}
                    </small>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
      {images.length > 0 && (
        <>
          <ul className="kt-media-grid" aria-label="Still frames">
            {shown.map((m) => {
              const src = mediaSrc(run.id, m)
              return (
                <li key={m.path}>
                  <button type="button" className="kt-media-thumb" onClick={() => setBig(m.path)} aria-label={`View large: ${m.label}`} title={m.path}>
                    {broken.has(src) ? <span className="kt-media-noimg">Cannot be read</span> : <img src={src} alt="" loading="lazy" decoding="async" onError={() => fail(src)} />}
                    <span className="kt-media-name">{m.label}</span>
                    <small className="kt-dim">
                      <When m={m} />
                    </small>
                  </button>
                </li>
              )
            })}
          </ul>
          {images.length > STILLS_SHOWN && (
            <button type="button" className="kt-btn is-small kt-media-more" onClick={() => setAll((x) => !x)}>
              {all ? `Show only the first ${STILLS_SHOWN}` : `Show all ${images.length}`}
            </button>
          )}
        </>
      )}
      {bigAt >= 0 && <Lightbox run={run} items={images} at={bigAt} onAt={(i) => setBig(images[i].path)} onClose={() => setBig(null)} />}
    </section>
  )
}

/** One still, large: ‹ › (or ← →) step through the stills, Esc or ✕ or a click beside it closes. */
function Lightbox({ run, items, at, onAt, onClose }: { run: RunDetail; items: MediaItem[]; at: number; onAt: (i: number) => void; onClose: () => void }) {
  const m = items[at]
  const close = useRef<HTMLButtonElement | null>(null)
  useEffect(() => close.current?.focus(), [])
  useEffect(() => {
    // before the page's own Esc (which takes the focus off a role): the still closes, nothing else happens
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft' && at > 0) onAt(at - 1)
      else if (e.key === 'ArrowRight' && at < items.length - 1) onAt(at + 1)
      else return
      e.preventDefault()
      e.stopPropagation()
    }
    window.addEventListener('keydown', onKey, { capture: true })
    return () => window.removeEventListener('keydown', onKey, { capture: true })
  }, [at, items.length, onAt, onClose])
  return (
    <div className="kt-lightbox" role="dialog" aria-modal="true" aria-label={`Still frame: ${m.label}`} data-testid="kt-lightbox" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <figure>
        <img src={mediaSrc(run.id, m)} alt={m.label} />
        <figcaption>
          <b>{m.label}</b>
          <span className="kt-dim">
            <When m={m} /> · {fmtBytes(m.bytes)} · <code>{m.path}</code> · {at + 1}/{items.length}
          </span>
          <span className="kt-grow" />
          <button type="button" className="kt-btn is-small" onClick={() => onAt(at - 1)} disabled={at <= 0} aria-label="Previous still">
            ‹ Previous
          </button>
          <button type="button" className="kt-btn is-small" onClick={() => onAt(at + 1)} disabled={at >= items.length - 1} aria-label="Next still">
            Next ›
          </button>
          <button ref={close} type="button" className="kt-btn is-small" onClick={onClose} aria-label="Close large view">
            ✕
          </button>
        </figcaption>
      </figure>
    </div>
  )
}
