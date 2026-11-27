// Video Builder team preview render (low disk use): the probe draws frame by frame -> JPEG piped to ffmpeg -> mixed with assets/mix.wav.
//   node checks/preview.mjs <project-dir> [fps, default 30]
// Writes <project>/renders/<id>-preview.mp4. It bypasses HyperFrames and is only for watching the film when HyperFrames cannot render (for example, low disk space);
// the delivery render still uses HyperFrames (tools/build.sh QUALITY=delivery). Intermediate frames are not written to disk.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import puppeteer from 'puppeteer-core'
import { readJSON, findChrome } from './lib.mjs'

const dir = path.resolve(process.argv[2] || '.')
const fps = +(process.argv[3] || 30)
const chrome = findChrome()
const tl = readJSON(path.join(dir, 'tools/timeline.json'))
const id = readJSON(path.join(dir, 'meta.json')).id
const out = path.join(dir, 'renders', `${id}-preview.mp4`)
fs.mkdirSync(path.dirname(out), { recursive: true })
const n = Math.round(tl.duration * fps)
const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
  '-i', path.join(dir, 'assets/mix.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] })
const done = new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg exit code ' + c)))))
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--allow-file-access-from-files'] })
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 })
  await page.goto(pathToFileURL(path.join(dir, 'index.html')).href, { waitUntil: 'networkidle0', timeout: 90000 })
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map(i => (i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r }))))
  })
  await page.evaluate(d => { for (let t = 0; t < d; t += 0.5) window.__vdlcDraw(t) }, tl.duration)   // warm up the font subsets
  await page.evaluate(async () => { await document.fonts.ready })
  for (let k = 0; k < n; k++) {
    const b64 = await page.evaluate(t => { window.__vdlcDraw(t); return document.getElementById('stage').toDataURL('image/jpeg', 0.92).split(',')[1] }, k / fps)
    if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise(r => ff.stdin.once('drain', r))
    if (k % 300 === 0) process.stdout.write(`${k}/${n} `)
  }
} finally {
  ff.stdin.end()
  await browser.close()
}
await done
console.log(`\npreview: ${n} frames -> ${path.relative(dir, out)}`)
