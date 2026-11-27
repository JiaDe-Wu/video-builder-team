// Shared check functions for Video Builder team: read build outputs, compute sample times, judge the on-screen log.
// Every judge function returns { ok, msg, evidence }. The generated check files only call them and assert; failure messages go straight into the send-back note.
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

// Find a Chrome/Chromium executable for the probe scripts (measure, preview, sheet).
// Order: HYPERFRAMES_BROWSER_PATH, then the macOS Google Chrome app, then common Linux names on PATH and in the usual install directories.
export function findChrome() {
  const env = process.env.HYPERFRAMES_BROWSER_PATH
  if (env) return env
  const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  if (process.platform === 'darwin' && fs.existsSync(mac)) return mac
  const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']
  const dirs = [...(process.env.PATH || '').split(path.delimiter).filter(Boolean), '/usr/bin', '/usr/local/bin', '/snap/bin', '/opt/google/chrome']
  for (const d of dirs) for (const n of names) {
    const p = path.join(d, n)
    if (fs.existsSync(p)) return p
  }
  if (fs.existsSync(mac)) return mac
  throw new Error('Chrome/Chromium not found: install Google Chrome or Chromium, or set HYPERFRAMES_BROWSER_PATH to the executable')
}

export function readJSON(p, dflt) {
  if (!fs.existsSync(p)) { if (dflt !== undefined) return dflt; throw new Error(`not found: ${p}`) }
  return JSON.parse(fs.readFileSync(p, 'utf8'))
}

export function sourceHash(dir) {
  const h = createHash('sha256')
  for (const f of ['index.html', 'assets/mix.wav']) {
    const p = path.join(dir, f)
    if (fs.existsSync(p)) h.update(fs.readFileSync(p))
  }
  return h.digest('hex').slice(0, 16)
}

const SETTLE = 0.8 // add 0.8 s to the appearance time in the contract by default, to leave room for the entrance animation

export function lineMap(tl) { const m = {}; for (const l of tl.lines) m[l.id] = l; return m }
export function at(tl, line, frac = 0.5, plus = 0) {
  const l = lineMap(tl)[line]
  if (!l) throw new Error(`the contract refers to a narration line that does not exist: ${line}`)
  return +(l.start + frac * l.dur + plus).toFixed(2)
}

export function sampleTimes(tl, shots, film = {}) {
  const ts = new Set(), frames = []
  for (const l of tl.lines) ts.add(+(l.start + l.dur / 2).toFixed(2))
  for (const sh of shots) {
    const lines = sh.lines || []
    if (lines.length) { const a = at(tl, lines[0], 0), b = at(tl, lines[lines.length - 1], 1); ts.add(+((a + b) / 2).toFixed(2)) }
    let first = null
    for (const m of [...(sh.must_show || []), ...(sh.must_show_asset || [])]) {
      const t = at(tl, m.at_line, m.frac ?? 0.5, m.within_s ?? SETTLE); ts.add(t)
      if (sh.hold_after_s) ts.add(+(t + sh.hold_after_s).toFixed(2))
      if (first === null) first = t
    }
    if (first === null && lines.length) first = at(tl, lines[0], 0.5)
    if (first !== null) frames.push({ key: `${sh.id}@${first.toFixed(2)}`, t: first })
  }
  for (let t = 0.5; t < tl.duration; t += 2) ts.add(+t.toFixed(2))
  for (const c of film.extra_times || []) ts.add(+(+c).toFixed(2))
  return { times: [...ts].filter(t => t >= 0 && t <= tl.duration).sort((a, b) => a - b), frames }
}

// Take the sample closest to t (measurement sampled at these times, so it normally hits exactly)
export function itemsAt(m, t) {
  const keys = Object.keys(m.samples).map(Number)
  let best = keys[0]
  for (const k of keys) if (Math.abs(k - t) < Math.abs(best - t)) best = k
  return { t: best, items: m.samples[best.toFixed(2)] || [] }
}

const TEXTY = new Set(['text', 'title', 'chip', 'stamp', 'bubble', 'number', 'nameplate', 'breadcrumb', 'subtitle'])
const norm = s => String(s || '').replace(/\s+/g, '')

export function load(dir) {
  return {
    dir,
    tl: readJSON(path.join(dir, 'tools/timeline.json')),
    film: readJSON(path.join(dir, 'spec/film.json'), {}),
    shots: readJSON(path.join(dir, 'spec/shots.json')),
    m: readJSON(path.join(dir, 'build/measure.json')),
    project: readJSON(path.join(dir, 'project.json'), {}),
  }
}

// ---------------------------------------------------------------- judgments
export function fresh(P) {
  const now = sourceHash(P.dir)
  return { ok: now === P.m.hash, msg: now === P.m.hash ? 'outputs are up to date' : `measure.json is stale (hash at measurement ${P.m.hash}, now ${now}): re-run build first`, evidence: null }
}

export function mustShowText(P, sh, req) {
  const t = at(P.tl, req.at_line, req.frac ?? 0.5, req.within_s ?? SETTLE)
  const { items } = itemsAt(P.m, t)
  const want = norm(req.text)
  const hit = items.filter(i => TEXTY.has(i.kind) && i.kind !== 'subtitle' && norm(i.text).includes(want))
  const good = hit.find(i => i.alpha >= 0.85 && (i.reveal ?? 1) >= 0.99 && i.size >= (req.min_px || 0))
  let msg
  if (good) msg = `"${req.text}" appears at ${t}s, text height ${Math.round(good.size)}px`
  else if (!hit.length) msg = `"${req.text}" should appear at ${Math.round((req.frac ?? 0.5) * 100)}% of line ${req.at_line} (${t}s), but it is not on screen`
  else { const h = hit[0]; msg = `"${req.text}" fails at ${t}s: opacity ${h.alpha.toFixed(2)}, reveal ${(h.reveal ?? 1).toFixed(2)}, text height ${Math.round(h.size)}px (required >= ${req.min_px || 0}px and fully revealed)` }
  let ok = !!good
  if (ok && sh.hold_after_s) {
    const t2 = +(t + sh.hold_after_s).toFixed(2)
    const still = itemsAt(P.m, t2).items.find(i => TEXTY.has(i.kind) && norm(i.text).includes(want) && i.alpha >= 0.85)
    if (!still) { ok = false; msg = `"${req.text}" must stay for ${sh.hold_after_s}s after it appears, but it is gone at ${t2}s` }
  }
  return { ok, msg, evidence: { t, shot: sh.id, frame: P.m.frames[`${sh.id}@${t.toFixed(2)}`] || null } }
}

export function mustShowAsset(P, sh, req) {
  const t = at(P.tl, req.at_line, req.frac ?? 0.5, req.within_s ?? SETTLE)
  const { items } = itemsAt(P.m, t)
  const hit = items.find(i => i.kind === 'asset' && i.id === req.id && i.alpha >= 0.85)
  return { ok: !!hit, msg: hit ? `asset ${req.id} appears at ${t}s` : `asset ${req.id} should appear at ${t}s (line ${req.at_line}), but it is not on screen`, evidence: { t, shot: sh.id } }
}

export function shotCovers(P, sh) {
  const bad = []
  for (const id of sh.lines || []) {
    const t = at(P.tl, id, 0.5)
    const { items } = itemsAt(P.m, t)
    if (!items.some(i => i.kind === 'shot' && i.id === sh.id && i.alpha > 0.5)) bad.push(`line ${id} (${t}s)`)
  }
  return { ok: !bad.length, msg: bad.length ? `shot ${sh.id} should cover ${bad.join(', ')}, but it is not on screen then` : `shot ${sh.id} covers line(s) ${(sh.lines || []).join(', ')}`, evidence: { shot: sh.id } }
}

export function maxFocus(P, sh) {
  if (!sh.max_focus) return { ok: true, msg: 'no focus limit set', evidence: null }
  const ts = (sh.lines || []).map(id => at(P.tl, id, 0.5))
  let worst = { n: 0, t: null, list: [] }
  for (const t of ts) {
    const big = itemsAt(P.m, t).items.filter(i => TEXTY.has(i.kind) && i.kind !== 'subtitle' && i.size >= 64 && i.alpha >= 0.5)
    const uniq = [...new Set(big.map(i => norm(i.text)))]
    if (uniq.length > worst.n) worst = { n: uniq.length, t, list: uniq }
  }
  const ok = worst.n <= sh.max_focus
  return { ok, msg: ok ? `at most ${worst.n} large text item(s) on screen at once (limit ${sh.max_focus})` : `at ${worst.t}s there are ${worst.n} large text items on screen (${worst.list.join(' / ')}), limit ${sh.max_focus}`, evidence: { t: worst.t, shot: sh.id } }
}

export function subtitles(P) {
  const min = (P.film.subtitle || {}).min_px || 0
  const nosub = new Set([...((P.film.subtitle || {}).nosub || []), ...P.tl.lines.filter(l => l.nosub).map(l => l.id)])   // listed in the contract + marked in the script
  const bad = []
  for (const l of P.tl.lines) {
    if (nosub.has(l.id)) continue
    const t = +(l.start + l.dur / 2).toFixed(2)
    const s = itemsAt(P.m, t).items.filter(i => i.kind === 'subtitle' && i.id === l.id)
    if (!s.length) bad.push(`line ${l.id} (${t}s) has no subtitle`)
    else if (Math.min(...s.map(i => i.size)) < min) bad.push(`line ${l.id} subtitle ${Math.round(Math.min(...s.map(i => i.size)))}px < ${min}px`)
  }
  return { ok: !bad.length, msg: bad.length ? bad.join('; ') : `all ${P.tl.lines.length - nosub.size} subtitles are present and large enough`, evidence: null }
}

export function textMin(P) {
  const min = P.film.text_min_px || 0
  if (!min) return { ok: true, msg: 'no minimum text height set', evidence: null }
  const bad = new Map()
  for (const [t, items] of Object.entries(P.m.samples)) for (const i of items) {
    if (TEXTY.has(i.kind) && i.kind !== 'subtitle' && i.alpha >= 0.85 && i.size < min && i.role !== 'texture') bad.set(norm(i.text), `${t}s "${i.text}" ${Math.round(i.size)}px`)
  }
  return { ok: !bad.size, msg: bad.size ? `text to be read is too small (< ${min}px): ${[...bad.values()].slice(0, 6).join('; ')}` : `all on-screen text >= ${min}px`, evidence: null }
}

export function forbidden(P, where = 'all') {         // where: 'sub' subtitles (Screenwriter) | 'screen' on-screen text (Motion Designer) | 'all'
  const words = P.film.forbid || []
  const hits = new Set()
  if (where !== 'screen') for (const l of P.tl.lines) for (const w of words) if (l.sub.includes(w)) hits.add(`subtitle line ${l.id} "${w}"`)
  if (where !== 'sub') for (const [t, items] of Object.entries(P.m.samples)) for (const i of items) for (const w of words) if (TEXTY.has(i.kind) && i.kind !== 'subtitle' && String(i.text || '').includes(w)) hits.add(`on screen at ${t}s "${w}"`)
  return { ok: !hits.size, msg: hits.size ? `forbidden words found: ${[...hits].join('; ')}` : `no forbidden words (${words.length} listed)`, evidence: null }
}

export function duration(P) {
  const cap = P.film.duration_cap_s
  return { ok: !cap || P.tl.duration <= cap, msg: `total length ${P.tl.duration}s, cap ${cap ?? '—'}s`, evidence: null }
}

export function loudness(P) {
  const L = P.film.loudness || {}, a = P.m.audio || {}
  if (L.target == null) return { ok: true, msg: 'no loudness target set', evidence: null }
  const okI = a.lufs != null && Math.abs(a.lufs - L.target) <= (L.tol ?? 1.5)
  const okP = a.true_peak == null || a.true_peak <= (L.true_peak_max ?? -1.0)
  return { ok: okI && okP, msg: `loudness ${a.lufs} LUFS (target ${L.target}±${L.tol ?? 1.5}), true peak ${a.true_peak} dBFS (cap ${L.true_peak_max ?? -1.0})`, evidence: null }
}

export function musicCuts(P) {
  const want = P.film.music_cuts || []
  const cuts = ((P.m.audio || {}).cues || {}).cuts || []
  const bad = []
  for (const w of want) {
    const a = at(P.tl, w.from_line, w.from_frac ?? 0.5), b = at(P.tl, w.to_line, w.to_frac ?? 0), tol = w.tol_s ?? 0.5
    if (!cuts.some(c => c.t0 <= a + tol && c.t1 >= b - tol)) bad.push(`${a}–${b}s: the music should drop out completely (lines ${w.from_line}→${w.to_line}), but the score has no pause here`)
  }
  return { ok: !bad.length, msg: bad.length ? bad.join('; ') : `all ${want.length} music pause(s) are present`, evidence: null }
}

export function assetsAccepted(P, manifestPath) {
  const man = readJSON(manifestPath, { assets: [] })
  const status = new Map((man.assets || []).map(a => [a.id, a.status]))
  const allowDraft = !!(P.film.assets || {}).allow_draft
  const bad = new Set()
  for (const items of Object.values(P.m.samples)) for (const i of items) {
    if (i.kind !== 'asset' || !i.id || i.id.startsWith('ui.') || i.id.startsWith('char.flat')) continue
    const s = status.get(i.id)
    if (!s) bad.add(`${i.id} (not in the asset library)`)
    else if (s === 'deprecated' || (s === 'draft' && !allowDraft)) bad.add(`${i.id} (${s})`)
  }
  return { ok: !bad.size, msg: bad.size ? `uses assets that are not accepted: ${[...bad].join(', ')}` : `all assets used are in the asset library with an allowed status (allow_draft=${allowDraft})`, evidence: null }
}

// One character may appear with only one portrait in the whole film (char.<source>.<character>.<expression>): library expression variants are not guaranteed to be the same person (process precedent P-08).
// Takes effect when film.assets.one_look_per_character is true; film.assets.allow_look_change: ["liao"] lets individual characters through.
export function oneLookPerCharacter(P) {
  const A = P.film.assets || {}
  if (!A.one_look_per_character) return { ok: true, msg: 'not required', evidence: null }
  const allow = new Set(A.allow_look_change || [])
  const looks = {}
  for (const [t, items] of Object.entries(P.m.samples)) for (const i of items) {
    const m = i.kind === 'asset' && /^char\.([^.]+)\.([^.]+)\.([^.]+)$/.exec(i.id || '')
    if (!m || m[1] === 'flat' || (i.alpha ?? 1) < 0.3) continue
    const who = `${m[1]}.${m[2]}`
    ;(looks[who] = looks[who] || {})[m[3]] ??= +t
  }
  const bad = Object.entries(looks).filter(([who, l]) => Object.keys(l).length > 1 && !allow.has(who.split('.')[1]))
  return { ok: !bad.length, msg: bad.length ? `the same character appears with more than one portrait: ${bad.map(([w, l]) => `${w} (${Object.entries(l).map(([e, t]) => `${e} from ${t}s`).join(', ')})`).join('; ')}` : `each character uses one portrait only (${Object.keys(looks).join(', ') || 'none'})`, evidence: null }
}
