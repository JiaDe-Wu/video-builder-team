/**
 * Picture viewer: an overlay that shows one still frame large or plays one film; ‹ › (or ← →) step through the same set;
 * Esc, ✕ or a click outside closes it. The pictures card strip and the Sample films window both use it.
 */
import { useEffect, useRef, type ReactNode } from 'react'

export type ViewItem = { key: string; kind: 'video' | 'image'; src: string; label: string; sub?: ReactNode; poster?: string }

export function Viewer({ items, at, onAt, onClose, title }: { items: ViewItem[]; at: number; onAt: (i: number) => void; onClose: () => void; title?: string }) {
  const m = items[at]
  const close = useRef<HTMLButtonElement | null>(null)
  useEffect(() => close.current?.focus(), [])
  useEffect(() => {
    // ahead of the page's own Esc (which would clear the selected role): close only the overlay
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
  if (!m) return null
  return (
    <div className="kt-lightbox kt-viewer" role="dialog" aria-modal="true" aria-label={`${title ? title + ': ' : ''}${m.label}`} data-testid="kt-viewer" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <figure>
        {m.kind === 'video' ? (
          <video key={m.src} className="kt-viewer-video" src={m.src} poster={m.poster} controls autoPlay playsInline preload="metadata" aria-label={`Play: ${m.label}`} data-testid="kt-viewer-video" />
        ) : (
          <img src={m.src} alt={m.label} />
        )}
        <figcaption>
          <b>{m.label}</b>
          {m.sub && <span className="kt-dim">{m.sub}</span>}
          {items.length > 1 && <span className="kt-dim">{at + 1}/{items.length}</span>}
          <span className="kt-grow" />
          {items.length > 1 && (
            <>
              <button type="button" className="kt-btn is-small" onClick={() => onAt(at - 1)} disabled={at <= 0} aria-label="Previous">
                ‹ Previous
              </button>
              <button type="button" className="kt-btn is-small" onClick={() => onAt(at + 1)} disabled={at >= items.length - 1} aria-label="Next">
                Next ›
              </button>
            </>
          )}
          <button ref={close} type="button" className="kt-btn is-small" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </figcaption>
      </figure>
    </div>
  )
}
