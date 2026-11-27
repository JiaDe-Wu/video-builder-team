// Video Builder team contact sheet: draw and capture frame by frame at given times, tile them into one contact sheet (used by 2.6 Storyboard stills, 3.6 Color and consistency, 4.1 Independent final review).
//   node checks/sheet.mjs <project-dir> [interval in seconds, default 2.5] [extra times...]
// Writes <project>/build/sheet/<index>.jpg (single frames, time and shot labelled top left) and build/sheet/contact.jpg (4 columns).
// build/sheet/ is emptied on every run. With SHEET_NOLABEL=1 no time label is drawn (for making cover images).
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import puppeteer from 'puppeteer-core'
import { readJSON, findChrome } from './lib.mjs'

const dir = path.resolve(process.argv[2] || '.')
const step = +(process.argv[3] || 2.5)
const extra = process.argv.slice(4).map(Number).filter(Number.isFinite)
const chrome = findChrome()
const tl = readJSON(path.join(dir, 'tools/timeline.json'))
const times = [...new Set([...Array.from({ length: Math.floor(tl.duration / step) + 1 }, (_, i) => +(i * step).toFixed(2)), ...extra])].filter(t => t <= tl.duration).sort((a, b) => a - b)
const out = path.join(dir, 'build/sheet')
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })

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
  await page.evaluate(ts => { for (const t of ts) window.__vdlcDraw(t) }, times)
  await page.evaluate(async () => { await document.fonts.ready })
  await new Promise(r => setTimeout(r, 300))
  const stage = await page.$('#stage')
  for (const [k, t] of times.entries()) {
    await page.evaluate((t, nolabel) => {
      window.__vdlcDraw(t)
      if (nolabel) return
      const log = window.__VDLC_LOG || [], shot = log.filter(i => i.kind === 'shot' && i.alpha > 0.5).map(i => i.id).join('+')
      const c = document.getElementById('stage').getContext('2d')
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.filter = 'none'
      c.fillStyle = 'rgba(0,0,0,0.75)'; c.fillRect(0, 0, 330, 64)
      c.fillStyle = '#FFE14D'; c.font = '700 40px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'
      c.fillText(`${t.toFixed(1)}s ${shot}`, 16, 33); c.restore()
    }, t, !!process.env.SHEET_NOLABEL)
    await stage.screenshot({ path: path.join(out, `${String(k).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 80 })
  }
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', path.join(out, '%03d.jpg'), '-vf', `scale=480:-1,tile=4x${Math.ceil(times.length / 4)}:padding=6:color=black`, '-frames:v', '1', '-q:v', '3', path.join(out, 'contact.jpg')])
  console.log(`sheet: ${times.length} frames -> build/sheet/contact.jpg`)
} finally {
  await browser.close()
}
