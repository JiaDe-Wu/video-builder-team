/**
 * Standalone preview of the board for screenshots without KiroCrew: the real page (src/main.tsx) against the stubbed
 * SDK (src/test/stubs, the same ones vitest uses) and the video team's fixtures (src/test/fixtures.ts). Built by
 * `npm run preview:build` into preview-dist/index.html (one file).
 *
 *   ?fixture=running|gate|start|no-media|finished|signed|failed|trouble|empty|multi|branched|fanout   the board the stub serves
 *                      (running: the production moment; gate: Script lock waiting for the person; start: just handed in;
 *                      empty: no task yet; branched: a branch of a run that split at Kickoff, its Branches card and Compare side by side;
 *                      fanout: 1.2's directions as a fan-out group, Prep a tool node). New requirement makes a run that has just
 *                      started (videoBoard('start')). Asset library serves the library fixtures (no thumbnails).
 *   ?simulate=1        play the run forward (scenario()), one board every 3.2 s (?stepMs=…); ?step=n freezes it
 *   ?mode=light        the kiro-light theme (default kiro-dark)
 *
 * The stills of Film and stills are drawn here and its videos recorded from a canvas a few seconds after the page opens (the
 * preview has no files). Every board's times are moved so that its `at` is now: relative times read as in a live run.
 */
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from '../src/main'
import { setApiRoutes } from '../src/test/stubs/app-sdk'
import { ASSETS, BRANCH_B, COMPONENTS, FIXTURES, FORMS, PARENT, STATS, asRun, branchList, branchedBoard, clone, libraryAssets, multiRunBoard, scenario, shiftTimes, videoBoard, type FixtureName } from '../src/test/fixtures'
import type { Board } from '../src/types'
import { setMediaSource } from '../src/board/Media'

const q = new URLSearchParams(location.search)
const fixture = (q.get('fixture') && q.get('fixture')! in FIXTURES ? q.get('fixture') : 'running') as FixtureName
const simulate = q.get('simulate') === '1'
const mode = q.get('mode') === 'light' ? 'light' : 'dark'
const STEP_MS = Math.max(500, Number(q.get('stepMs') ?? 3200))
const frozen = q.get('step')
document.documentElement.dataset.mode = mode
document.documentElement.dataset.theme = `kiro-${mode}`

const steps = scenario()
const t0 = performance.now()
/** What starting a new run / Stop turned the preview's world into. */
let override: Board | null = null

function stepIndex(): number {
  if (frozen !== null) return Math.min(steps.length - 1, Math.max(0, Number(frozen) || 0))
  return Math.min(steps.length - 1, Math.floor((performance.now() - t0) / STEP_MS))
}

function snapshot(run: string | null): Board {
  let b: Board
  if (override) b = clone(override)
  else if (simulate) b = clone(steps[stepIndex()])
  else if (fixture === 'multi') b = multiRunBoard(run)
  else if (fixture === 'branched') b = branchedBoard(run === PARENT ? 'parent' : run === BRANCH_B ? 'b' : 'a')
  else b = FIXTURES[fixture]()
  return shiftTimes(b, Date.now() / 1000 - b.at)
}

setApiRoutes({
  'GET /api/apps/video-builder-team/board*': (_body, path) => snapshot(new URL(path, location.origin).searchParams.get('run')),
  'POST /api/apps/video-builder-team/runs': (body) => {
    const requirement = (body as { requirement?: string } | null)?.requirement?.trim()
    const title = requirement ? requirement.split('\n')[0].slice(0, 24) : 'New requirement'
    // a run of the video team that has just started: Prep at work
    const started = videoBoard('start')
    override = shiftTimes(asRun(started, 'r1007b', title, 0), Date.now() / 1000 - started.at)
    if (override.run) override.run.requirement = requirement ?? ''
    return { run: 'r1007b' }
  },
  'POST /api/apps/video-builder-team/runs/*': (_body, path) => {
    if (path.endsWith('/stop')) {
      const b = snapshot(null)
      const r = b.run
      if (r) {
        r.status = 'stopped'
        r.ended_at = b.at
        for (const l of r.roles) {
          if (['running', 'fixing', 'stalled', 'awaiting_approval', 'queued'].includes(l.status)) {
            l.status = 'failed'
            if (l.agent) l.agent.error = 'The run was stopped'
          }
        }
        b.runs = b.runs.map((c) => (c.id === r.id ? { ...c, status: 'stopped', ended_at: b.at } : c))
      }
      override = b
    }
    return { ok: true }
  },
  'POST /api/apps/video-builder-team/route': () => ({ team: null, matched: [], why: 'Preview: no team-building endpoint', others: [], roster: [], teams: [] }),
  'GET /api/apps/video-builder-team/runs/*': (_body, path) => {
    if (path.endsWith('/branches')) return branchList()
    throw new Error('API 404: {"error": "The preview has no such endpoint"}')
  },
  'GET /api/apps/video-builder-team/library/assets*': (_body, path) => libraryAssets(path),
  'POST /api/apps/video-builder-team/library/assets/review': (body) => {
    const { ids, decision, note, by } = body as { ids: string[]; decision: string; note: string; by: string }
    const status = decision === 'accept' ? 'accepted' : 'deprecated'
    return { decision, status, by, note, output: '', items: ASSETS.filter((a) => ids.includes(a.id)).map((a) => ({ ...clone(a), status })) }
  },
  'GET /api/apps/video-builder-team/library/components': () => clone(COMPONENTS),
  'GET /api/apps/video-builder-team/library/components/spring/card': () => ({ name: 'spring', card: 'knowledge/recipes/hf-spring.md', title: 'Closed-form spring', text: '# Closed-form spring\n\nA recipe card in the preview.' }),
  'GET /api/apps/video-builder-team/library/forms': () => clone(FORMS),
  'GET /api/apps/video-builder-team/library/stats': () => clone(STATS),
})

/** Film and stills without files: a still is a drawn frame with its label; a video is a few seconds drawn on a canvas and recorded
 * in the page (MediaRecorder), ready a moment after it opens (until then the player says it cannot play it). */
const hueOf = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)
const still = (label: string, hue: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},55%,34%)"/><stop offset="1" stop-color="hsl(${(hue + 60) % 360},60%,16%)"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><circle cx="470" cy="150" r="74" fill="hsla(${(hue + 180) % 360},70%,62%,.55)"/><rect x="60" y="96" width="240" height="18" rx="9" fill="rgba(255,255,255,.75)"/><rect x="60" y="130" width="170" height="14" rx="7" fill="rgba(255,255,255,.45)"/><text x="40" y="320" font-family="sans-serif" font-size="30" fill="#fff">${label}</text></svg>`)}`
const clips = new Map<string, string>()
function record(path: string, label: string): void {
  if (clips.has(path) || typeof MediaRecorder === 'undefined') return
  clips.set(path, '')
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 360
  const g = c.getContext('2d')
  if (!g || typeof c.captureStream !== 'function') return
  const rec = new MediaRecorder(c.captureStream(30))
  const parts: Blob[] = []
  rec.ondataavailable = (e) => parts.push(e.data)
  rec.onstop = () => clips.set(path, URL.createObjectURL(new Blob(parts, { type: rec.mimeType || 'video/webm' })))
  const hue = hueOf(path)
  const t0 = performance.now()
  const draw = () => {
    const t = (performance.now() - t0) / 1000
    g.fillStyle = `hsl(${hue},50%,${18 + 6 * Math.sin(t)}%)`
    g.fillRect(0, 0, 640, 360)
    g.fillStyle = `hsl(${(hue + 180) % 360},70%,62%)`
    g.beginPath()
    g.arc(120 + t * 130, 170 + 50 * Math.sin(t * 3), 46, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#fff'
    g.font = '28px sans-serif'
    g.fillText(`${label} · ${t.toFixed(1)}s`, 36, 330)
    if (t < 3.2) requestAnimationFrame(draw)
    else rec.stop()
  }
  rec.start()
  draw()
}
setMediaSource((_run, m) => {
  if (m.kind === 'image') return still(m.label, hueOf(m.path))
  record(m.path, m.label)
  return clips.get(m.path) ?? ''
})

/** Real-data mode (for manual screenshots): preview/real_server.py puts the board data of real runs in window.__REAL__, and the page uses it instead of the fixtures.
 *   ?run=<run id>        which run to look at
 *   ?pending=<role>      show this role's gate as "Waiting for approval" (only a person can click a gate, so for a screenshot the real content of a finished run is replayed up to that moment)
 * The final films, stills and posters are real files, served by real_server.py. */
type Real = { default: string; boards: Record<string, Board>; styles: unknown; samples: unknown; prefs: unknown }
const REAL = (window as unknown as { __REAL__?: Real }).__REAL__
if (REAL) {
  const board = (): Board => {
    const rid = q.get('run') ?? REAL.default
    const b = clone(REAL.boards[rid])
    const role = q.get('pending')
    if (b.run && role) {
      const l = b.run.roles.find((x) => x.key === role)
      if (l) {
        l.gate = 'pending'
        b.run.status = 'gating'
        b.run.ended_at = null
        b.run.roles.forEach((x) => {
          if (x !== l && x.gate === 'pending') x.gate = 'approved'
        })
      }
    }
    return shiftTimes(b, Date.now() / 1000 - b.at)
  }
  setApiRoutes({
    'GET /api/apps/video-builder-team/board*': () => board(),
    'GET /api/apps/video-builder-team/styles': () => clone(REAL.styles),
    'GET /api/apps/video-builder-team/samples': () => clone(REAL.samples),
    'GET /api/apps/video-builder-team/library/preferences': () => clone(REAL.prefs),
    'POST /api/apps/video-builder-team/route': () => ({ team: null, matched: [], why: '', others: [], roster: [], teams: [] }),
    'GET /api/apps/video-builder-team/runs/*': () => ({ branches: [] }),
  })
  setMediaSource((run, m) => `/real/media?run=${encodeURIComponent(run)}&path=${encodeURIComponent(m.path)}`)
}

function href(params: Record<string, string | null>): string {
  const u = new URLSearchParams(location.search)
  for (const [k, v] of Object.entries(params)) {
    if (v === null) u.delete(k)
    else u.set(k, v)
  }
  return `?${u.toString()}`
}

function Bar() {
  const [step, setStep] = useState(stepIndex())
  useEffect(() => {
    if (!simulate) return
    const id = setInterval(() => setStep(stepIndex()), 250)
    return () => clearInterval(id)
  }, [])
  return (
    <div className="pv-bar">
      <b>Board preview</b>
      {(Object.keys(FIXTURES) as FixtureName[]).map((f) => (
        <a key={f} href={href({ fixture: f, simulate: null, step: null })} aria-current={!simulate && f === fixture}>
          {f}
        </a>
      ))}
      <a href={href({ simulate: '1', step: null, fixture: null })} aria-current={simulate}>
        simulate ▶
      </a>
      {simulate && (
        <span className="pv-step">
          Step {step + 1}/{steps.length}{frozen === null && step < steps.length - 1 ? ` · one step every ${(STEP_MS / 1000).toFixed(1)} s` : ''}
        </span>
      )}
      {simulate && <a href={href({ simulate: '1', step: null })}>Play again</a>}
      <a href={href({ mode: mode === 'dark' ? 'light' : 'dark' })}>{mode === 'dark' ? 'Light mode' : 'Dark mode'}</a>
      <span>The data is fixtures; the API is the fake implementation in src/test/stubs</span>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <>
    {!REAL && <Bar />}
    <App />
  </>,
)
