#!/usr/bin/env node
// Sound self-check: draw anchors on a waveform (marks, narration line starts, bar lines, SFX hit points), measure loudness and true peak, and measure how many milliseconds the transient near each mark is off.
//
//   node <video-dlc>/checks/wave.mjs <file.wav|file.mp4> [--project <project-dir>] [--from <seconds> --to <seconds>] [--out x.png]
//        [--timeline tools/timeline.json] [--marks tools/marks.json] [--beats tools/beats.json] [--cues build/cues.json]
//
//   Without --project, project.json is searched upward from the input file; anchor files default to the project's tools/ and build/cues.json (or <input>.cues.json).
//   Image (without --out it is written next to the input: <input>_wave.png, or <input>_wave_<from>-<to>.png when --from/--to are given):
//     full-height coral line = mark (marks.json)   upper blue part = narration line start (timeline.json)
//     short white line at the top = bar line (beats.json)     short yellow line at the bottom = SFX hit point (cues.json)   grey grid = 1 second (5 / 10 seconds for long films)
//   The local ffmpeg has no drawtext, so the image carries no text; mark names and pixel positions are printed in the terminal.
//   The loudness target comes from loudness in spec/film.json (target, tol, true_peak_max); otherwise loudness_lufs in project.json; default -15 +/- 1.5, -1.0 dBTP.
//   Sync: for each mark, the loudest point from 100 ms before to 150 ms after (peak) and the attack start before it (onset, where it is 12 dB under the peak); the offset is printed (milliseconds, frames);
//   only marks that have a sound are measured (a cue within +/-2 frames in cues.json). When there is a score, measure the <output>.sfx.wav written by make_sound.py --stems (SFX on a separate track),
//   because the pad and long tails in the mix would steal the peak.
//   Last, measure the file that will be delivered: the final film MP4 (AAC encoding raises the true peak).
//
// The method comes from claude-motion scripts/wave.mjs and teardown wave.mjs (MIT, github.com/whaleyxbt/claude-motion @ e627941,
// github.com/elvarofficial/teardown @ a91262a): "every transient should land on a line, or a little after it; landing between two lines means the seconds were hard-coded or the WAV is stale".
// Changes: the lines come from our four anchor files instead of drawing every number in timeline.json; added the window, sync offset, mono loudness, and reading the target per project.
import {execFileSync, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const FFPROBE = process.env.FFPROBE || 'ffprobe';
const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(name);
  return i === -1 ? null : argv.splice(i, 2)[1];
};
const projectArg = opt('--project'), outArg = opt('--out'), fromArg = opt('--from'), toArg = opt('--to');
const tlArg = opt('--timeline'), marksArg = opt('--marks'), beatsArg = opt('--beats'), cuesArg = opt('--cues');
if (!argv[0] || !fs.existsSync(argv[0])) {
  console.error('usage: node checks/wave.mjs <file.wav|file.mp4> [--project DIR] [--from S --to S] [--out PNG] [--timeline F] [--marks F] [--beats F] [--cues F]');
  process.exit(1);
}
const input = path.resolve(argv[0]);
const readJSON = (p) => (p && fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null);
const findProject = (start) => {
  for (let d = start; ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, 'project.json'))) return d;
    if (path.dirname(d) === d) return null;
  }
};
const proj = projectArg ? path.resolve(projectArg) : findProject(path.dirname(input));
const inProj = (rel) => (proj ? path.join(proj, rel) : null);
const pick = (arg, rel) => (arg ? path.resolve(arg) : inProj(rel) && fs.existsSync(inProj(rel)) ? inProj(rel) : null);
const tlPath = pick(tlArg, 'tools/timeline.json'), marksPath = pick(marksArg, 'tools/marks.json'), beatsPath = pick(beatsArg, 'tools/beats.json');
const cuesPath = cuesArg ? path.resolve(cuesArg)
  : fs.existsSync(input.replace(/\.[^.]+$/, '.cues.json')) ? input.replace(/\.[^.]+$/, '.cues.json') : pick(null, 'build/cues.json');

const film = readJSON(inProj('spec/film.json')) || {}, pj = readJSON(inProj('project.json')) || {};
const L = film.loudness || {};
const TARGET = L.target ?? pj.loudness_lufs ?? -15, TOL = L.tol ?? 1.5, TPMAX = L.true_peak_max ?? -1.0;
const FPS = pj.fps || 30;

const total = Number(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', input]).toString());
const t0 = fromArg ? Number(fromArg) : 0, t1 = toArg ? Math.min(Number(toArg), total) : total, span = t1 - t0;
const W = 1800, H = 280;
const x = (t) => Math.round(((t - t0) / span) * W);
const inWin = (t) => t >= t0 && t <= t1;

// anchors
const tl = readJSON(tlPath) || {}, mk = readJSON(marksPath) || {}, bt = readJSON(beatsPath), cues = readJSON(cuesPath);
const marks = [];
for (const src of [tl.marks, mk.marks]) {
  if (Array.isArray(src)) src.forEach((m) => marks.push({name: m.name, t: +m.t}));
  else if (src && typeof src === 'object') Object.entries(src).forEach(([name, t]) => marks.push({name, t: +t}));
}
const lines = (tl.lines || []).map((l) => ({id: l.id, t: +l.start}));
const bars = [];
if (bt && bt.bpm) {
  const bar = (60 / bt.bpm) * (bt.beats_per_bar || 4);
  for (let t = bt.start || 0; t <= total; t += bar) bars.push(t);
}
const cueTimes = ((cues && cues.cues) || []).map((c) => +c.t);

const box = (t, y, h, color) => `drawbox=x=${x(t)}:y=${y}:w=2:h=${h}:color=${color}:t=fill`;
const draws = [
  ...bars.filter(inWin).map((t) => box(t, 0, 18, 'white@0.55')),
  ...lines.filter((l) => inWin(l.t)).map((l) => box(l.t, 0, Math.round(H * 0.4), '0x6A9BCC@0.9')),
  ...marks.filter((m) => inWin(m.t)).map((m) => box(m.t, 0, H, '0xD97757@0.9')),
  ...cueTimes.filter(inWin).map((t) => box(t, H - 22, 22, '0xE8C547@0.95')),
];
const step = span <= 60 ? 1 : span <= 180 ? 5 : 10;
const grid = `drawgrid=w=${(W / span) * step}:h=${H}:color=white@0.12`;
const png = outArg ? path.resolve(outArg)
  : input.replace(/\.[^.]+$/, '') + (fromArg || toArg ? `_wave_${t0}-${t1}.png` : '_wave.png');
const win = fromArg || toArg ? ['-ss', String(t0), '-t', String(span)] : [];
execFileSync(FFMPEG, [
  '-loglevel', 'error', '-y', ...win, '-i', input,
  '-filter_complex',
  `color=c=0x141413:s=${W}x${H}:d=1[bg];` +
    `[0:a]aformat=channel_layouts=mono,showwavespic=s=${W}x${H}:scale=sqrt:colors=0x8A877F[w];` +
    `[bg][w]overlay=format=auto,${grid}${draws.length ? ',' + draws.join(',') : ''}`,
  '-frames:v', '1', png,
]);

// loudness of the whole file, stereo and mono downmix
const measure = (extra) => {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-nostats', '-i', input, ...extra, '-af', 'ebur128=peak=true', '-f', 'null', '-'], {encoding: 'utf8'});
  const s = r.stderr.slice(r.stderr.lastIndexOf('Summary'));
  return {I: Number(s.match(/I:\s+(-?[\d.]+) LUFS/)?.[1]), LRA: Number(s.match(/LRA:\s+(-?[\d.]+) LU/)?.[1]), P: Number(s.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1])};
};
const st = measure([]), mono = measure(['-ac', '1']);

// sync: strongest attack near each mark (16 kHz mono, 2 ms RMS frames)
const SR = 16000, HOP = 32;
const raw = execFileSync(FFMPEG, ['-v', 'error', ...win, '-i', input, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], {maxBuffer: 1 << 30});
const pcm = new Float32Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 4));
const nf = Math.floor(pcm.length / HOP), env = new Float64Array(nf);
let envMax = 1e-9;
for (let i = 0; i < nf; i++) {
  let s = 0;
  for (let j = i * HOP; j < (i + 1) * HOP; j++) s += pcm[j] * pcm[j];
  env[i] = Math.sqrt(s / HOP);
  envMax = Math.max(envMax, env[i]);
}
const dB = (v) => 20 * Math.log10(Math.max(v, 1e-9));
const frameT = (i) => t0 + (i * HOP) / SR;
const sync = [];
const cued = (t) => !cueTimes.length || cueTimes.some((c) => Math.abs(c - t) <= 2 / FPS);   // only marks a sound was placed on
for (const m of marks.filter((m) => inWin(m.t) && cued(m.t))) {
  // loudest 2 ms frame within -100/+150 ms of the mark, then back to where the attack starts (12 dB under that peak)
  const a = Math.max(1, Math.floor(((m.t - 0.1 - t0) * SR) / HOP)), b = Math.min(nf - 1, Math.ceil(((m.t + 0.15 - t0) * SR) / HOP));
  let pi = a;
  for (let i = a; i <= b; i++) if (env[i] > env[pi]) pi = i;
  const floor = Math.min(...Array.from(env.subarray(Math.max(0, a - 50), a + 1)));
  if (dB(env[pi]) < dB(envMax) - 40 || dB(env[pi]) - dB(floor) < 6) { sync.push({name: m.name, t: m.t, none: true}); continue; }
  let oi = pi;
  const back = Math.max(0, pi - Math.round((0.1 * SR) / HOP));
  while (oi > back && dB(env[oi - 1]) > dB(env[pi]) - 12) oi--;
  sync.push({name: m.name, t: m.t, onset: frameT(oi), peak: frameT(pi) + HOP / SR / 2});
}

const rel = (p) => (p ? path.relative(process.cwd(), p) || p : '—');
console.log(`waveform: ${rel(png)} (${t0}–${t1.toFixed(2)} s; marks ${marks.filter((m) => inWin(m.t)).length}, line starts ${lines.filter((l) => inWin(l.t)).length}, bars ${bars.filter(inWin).length}, cues ${cueTimes.filter(inWin).length}; grid ${step} s)`);
console.log(`anchors: timeline ${rel(tlPath)}, marks ${rel(marksPath)}, beats ${rel(beatsPath)}, cues ${rel(cuesPath)}`);
const ok = (c) => (c ? 'ok' : 'NO');
console.log(`loudness: ${st.I} LUFS integrated (target ${TARGET} ± ${TOL}: ${ok(Math.abs(st.I - TARGET) <= TOL)}), LRA ${st.LRA} LU`);
console.log(`true peak: ${st.P} dBFS (≤ ${TPMAX}: ${ok(st.P <= TPMAX)}); mono downmix ${mono.I} LUFS, true peak ${mono.P} dBFS`);
if (sync.length) {
  const fr = 1000 / FPS;
  console.log(`sync (1 frame = ${fr.toFixed(1)} ms; peak = loudest point within -100/+150 ms, onset = where its attack starts; + = after the mark):`);
  for (const s of sync) {
    if (s.none) { console.log(`  ${s.name.padEnd(16)} ${s.t.toFixed(3).padStart(8)} s  x=${String(x(s.t)).padStart(4)}  no sound within -100/+150 ms`); continue; }
    const d = (s.onset - s.t) * 1000, p = (s.peak - s.t) * 1000;
    const flag = p < -fr ? '  EARLY' : p > 2 * fr && d > 2 * fr ? '  LATE' : '';
    console.log(`  ${s.name.padEnd(16)} ${s.t.toFixed(3).padStart(8)} s  x=${String(x(s.t)).padStart(4)}  onset ${d >= 0 ? '+' : ''}${d.toFixed(0)} ms (${(d / fr).toFixed(1)} f), peak ${p >= 0 ? '+' : ''}${p.toFixed(0)} ms${flag}`);
  }
}
if (Math.abs(st.I - TARGET) > TOL) console.warn('WARN loudness off target: check the cue sheet master / build.sh loudnorm');
if (st.P > TPMAX) console.warn('WARN true peak too hot: lower the ceiling (python3 -m sfx --ceiling), re-render');
