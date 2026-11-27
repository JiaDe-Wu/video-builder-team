// Video Builder team probe measurement: draw frame by frame in headless Chrome at the times the shot contract needs, read the on-screen log, capture key frames, measure the audio.
//   node checks/measure.mjs <project-dir>
// Writes <project>/build/measure.json:
//   { hash, duration, samples: { "<t>": [on-screen log entries...] }, frames: { "<shot>@<t>": "build/frames/....png" }, audio: {lufs, true_peak, cues} }
// hash = sha256 of index.html + assets/mix.wav; the checks compare it, so stale outputs cannot pass.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import puppeteer from 'puppeteer-core'
import { sampleTimes, sourceHash, readJSON, findChrome } from './lib.mjs'

const dir = path.resolve(process.argv[2] || '.')
const chrome = findChrome()
const tl = readJSON(path.join(dir, 'tools/timeline.json'))
const shots = readJSON(path.join(dir, 'spec/shots.json'))
const film = readJSON(path.join(dir, 'spec/film.json'), {})
const { times, frames } = sampleTimes(tl, shots, film)

fs.mkdirSync(path.join(dir, 'build/frames'), { recursive: true })
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--allow-file-access-from-files'] })
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 })
  await page.evaluateOnNewDocument(() => { window.__VDLC_PROBE = true })
  await page.goto(pathToFileURL(path.join(dir, 'index.html')).href, { waitUntil: 'networkidle0', timeout: 90000 })
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map(i => (i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r }))))
  })
  // Font subsets only load when the canvas first uses them: draw every sample time once, wait until the fonts are ready, then measure for real
  await page.evaluate(ts => { for (const t of ts) window.__vdlcDraw(t) }, times)
  await page.evaluate(async () => { await document.fonts.ready })
  await new Promise(r => setTimeout(r, 300))

  const samples = {}
  for (const t of times) samples[t.toFixed(2)] = await page.evaluate(t => { window.__vdlcDraw(t); return window.__VDLC_LOG || [] }, t)
  const shotFrames = {}
  const stage = await page.$('#stage')
  for (const f of frames) {
    await page.evaluate(t => window.__vdlcDraw(t), f.t)
    const file = `build/frames/${f.key.replace(/[^\w@.-]/g, '_')}.png`
    await stage.screenshot({ path: path.join(dir, file) })
    shotFrames[f.key] = file
  }

  // Audio: overall loudness and true peak (ebur128); score pauses and SFX times come from build/cues.json, written by make_audio.py
  const audio = { lufs: null, true_peak: null, cues: readJSON(path.join(dir, 'build/cues.json'), null) }
  const mix = path.join(dir, 'assets/mix.wav')
  if (fs.existsSync(mix)) {
    const err = execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -i "${mix}" -af ebur128=peak=true -f null - 2>&1 | tail -16`], { encoding: 'utf8' })
    const I = err.match(/I:\s+(-?[\d.]+) LUFS/), P = err.match(/Peak:\s+(-?[\d.]+) dBFS/)
    audio.lufs = I ? +I[1] : null
    audio.true_peak = P ? +P[1] : null
  }
  const result = { hash: sourceHash(dir), duration: tl.duration, samples, frames: shotFrames, audio }
  fs.writeFileSync(path.join(dir, 'build/measure.json'), JSON.stringify(result))
  console.log(`measure: ${times.length} sample times, ${frames.length} key frames, loudness ${audio.lufs} LUFS, true peak ${audio.true_peak} dBFS`)
} finally {
  await browser.close()
}
