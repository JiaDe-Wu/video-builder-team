#!/usr/bin/env python3
# Ported from whaleyxbt/claude-motion sims/beats.py @ e627941543d9988b155dc610bb9cc0115a5e365e
#   https://github.com/whaleyxbt/claude-motion (teardown carries the same file: elvarofficial/teardown sims/beats.py @ a91262a)
# MIT License. Copyright (c) 2026 whaleyxbt. Full text: <video-dlc>/kit/sfx/LICENSE
# Changes for Video-DLC: writes our tools/beats.json (bpm, start = bar 1 beat 1 in film time, beats_per_bar, sections,
# drop, source); --at / --offset map track time to film time; sections from 4-bar energy changes; bar_beat() helper
# for cue sheets. Kept from theirs: onset envelope, autocorrelation tempo weighted toward ~126 BPM, downbeat phase from
# low-band attack, drop = biggest sustained jump in bar energy, the window placement. Changed: beat_grid() (integer-
# frame period, +-2-frame snapping) is replaced by refine(), a comb search +-6 % around the autocorrelation period, because
# on test tracks with a known tempo the original was off by 1.5-4 % (120 -> 117.9, 96 -> 100.0, 140 -> 142.2 BPM).
"""Beat timing (1.7): from one piece of music find the BPM, bar 1 beat 1, the sections and the drop, and write tools/beats.json.

  python3 tools/beats.py <track> [-o tools/beats.json] [--at 0] [--offset 0] [--duration 30 --start auto|seconds]

  --at        second of the film at which this track starts (at in tools/music.json)
  --offset    second of the track to start using from (skips the intro)
  --duration  use only one section (D-group shorts); with --start auto, as in the original, the window is placed so the drop lands at about 40% and is aligned to a bar
  Writes: {"bpm", "start", "beats_per_bar", "sections": [{"name", "bar", "t", "energy"}], "drop", "source",
         "offset", "duration", "bar_energy"}; all times are seconds in the film

To get the time of "bar.beat" in a cue sheet:
  from beats import bar_beat;  bar_beat(json.load(open("tools/beats.json")), 9, 1)
  or use tl.B(9, 1) from kit/sfx (same formula).

Uses only the standard library and ffmpeg for decoding. The BPM is estimated automatically; common errors are being off by a factor of two (60 <-> 120) or locking onto the off-beat: look at the waveform image from checks/wave.mjs
to see whether the bar lines sit on the kick drum, then decide whether to override with --bpm (start does not change when bpm is overridden).
"""
import argparse
import json
import math
import os
import subprocess
import sys
from array import array

FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')
SR = 11025
HOP = 256
FPS = SR / HOP  # envelope frames per second (~43)


def bar_beat(beats, bar, beat=1):
    """Seconds in the film: beat number `beat` of bar `bar` on the beats.json grid (both counted from 1; beat may be fractional, 2.5 = the second half of beat 2)."""
    if isinstance(bar, str):
        b, _, k = bar.partition('.')
        bar, beat = int(b), float(k or 1)
    bpb = int(beats.get('beats_per_bar', 4))
    return float(beats.get('start', 0.0)) + ((bar - 1) * bpb + (beat - 1)) * 60.0 / float(beats['bpm'])


def decode(path, filt=None):
    cmd = [FFMPEG, '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR)]
    if filt:
        cmd += ['-af', filt]
    cmd += ['-f', 's16le', '-']
    raw = subprocess.run(cmd, check=True, capture_output=True).stdout
    a = array('h')
    a.frombytes(raw[: len(raw) // 2 * 2])
    return a


def frame_energy(samples):
    n = len(samples) // HOP
    out = array('d', bytes(8 * n))
    for i in range(n):
        s = 0
        for x in samples[i * HOP:(i + 1) * HOP]:
            s += x * x
        out[i] = s / HOP
    return out


def onset(env):
    """Positive change of log energy, lightly smoothed."""
    lg = [math.log(1e-3 + e) for e in env]
    d = [0.0] + [max(0.0, lg[i] - lg[i - 1]) for i in range(1, len(lg))]
    return [0.5 * d[i] + 0.25 * (d[i - 1] if i else 0) + 0.25 * (d[i + 1] if i + 1 < len(d) else 0)
            for i in range(len(d))]


def tempo(nov):
    """Best period in frames from the autocorrelation, weighted toward ~126 BPM."""
    n = len(nov)
    mean = sum(nov) / n
    x = [v - mean for v in nov]
    best, best_lag = -1e18, None
    scores = {}
    lo = int(FPS * 60 / 190)
    hi = int(FPS * 60 / 70) + 1
    for lag in range(lo, hi):
        s = 0.0
        for i in range(n - lag):
            s += x[i] * x[i + lag]
        bpm = 60 * FPS / lag
        w = math.exp(-0.5 * (math.log2(bpm / 126) / 0.6) ** 2)
        scores[lag] = s
        if s * w > best:
            best, best_lag = s * w, lag
    # parabolic refinement
    l = best_lag
    if l - 1 in scores and l + 1 in scores:
        a, b, c = scores[l - 1], scores[l], scores[l + 1]
        den = a - 2 * b + c
        if den:
            l = l + 0.5 * (a - c) / den
    return l


def _at(x, f):
    """Linear interpolation of list x at fractional index f."""
    i = int(f)
    if i + 1 >= len(x):
        return x[-1] if x else 0.0
    return x[i] + (x[i + 1] - x[i]) * (f - i)


def _comb(nov, P, ph):
    s, k, f, n = 0.0, 0, ph, len(nov) - 1
    while f < n:
        s += _at(nov, f)
        f += P
        k += 1
    return s / max(1, k)


def refine(nov, period, span=0.06):
    """Period and phase (fractional frames) of the constant-tempo comb that sits on the most onset energy.

    The autocorrelation lag is only good to about a frame (2-4 % at 120 BPM), which drifts a beat or more over a
    minute; searching +-6 % around it, coarse then fine, pins the period to ~0.01 frame on a constant-tempo track."""
    best = (-1.0, period, 0.0)
    for k in range(-60, 61):
        P = period * (1 + span * k / 60)
        ph = 0.0
        while ph < P:
            sc = _comb(nov, P, ph)
            if sc > best[0]:
                best = (sc, P, ph)
            ph += 0.5
    _, P0, ph0 = best
    step = period * span / 60
    for k in range(-20, 21):
        P = P0 + step * k / 20
        for j in range(-20, 21):
            ph = ph0 + 0.05 * j
            if ph < 0:
                continue
            sc = _comb(nov, P, ph)
            if sc > best[0]:
                best = (sc, P, ph)
    return best[1], best[2]


def local_peak(nov, f, r=2):
    """Sub-frame position of the onset peak within +-r frames of f (parabolic), or None if flat."""
    i = int(round(f))
    lo, hi = max(1, i - r), min(len(nov) - 2, i + r)
    if lo > hi:
        return None
    j = max(range(lo, hi + 1), key=lambda q: nov[q])
    a, b, c = nov[j - 1], nov[j], nov[j + 1]
    if b <= 0:
        return None
    den = a - 2 * b + c
    return j + (0.5 * (a - c) / den if den else 0.0)


def analyse(track, offset=0.0, duration=None, start='auto', bpb=4):
    full = decode(track)
    low = decode(track, 'lowpass=f=140,lowpass=f=140')
    total = len(full) / SR
    env = frame_energy(full)
    envl = frame_energy(low)
    nov = onset(env)
    novl = onset(envl)
    comb = [a + 1.5 * b for a, b in zip(nov, novl)]

    period = tempo(comb)
    P, ph = refine(comb, period)
    while ph - P >= 0:
        ph -= P
    beats = []
    f = ph
    while f < len(comb) - 1:
        beats.append(f)
        f += P
    # downbeat phase: most low-band attack
    phase = max(range(bpb), key=lambda p: sum(_at(novl, b) for b in beats[p::bpb]))
    downs = beats[phase::bpb]

    # energy per bar
    bar_e = []
    for b in range(len(downs) - 1):
        seg = env[int(downs[b]):int(downs[b + 1])]
        bar_e.append(math.sqrt(sum(seg) / max(1, len(seg))))
    mx = max(bar_e) if bar_e else 1
    bar_e = [e / (mx or 1) for e in bar_e]

    # drop: biggest jump vs the previous 4 bars that holds for the next 2
    drop_bar, best = None, 0
    for b in range(4, len(bar_e) - 2):
        before = sum(bar_e[b - 4:b]) / 4
        after = min(bar_e[b:b + 2])
        j = after - before
        if j > best:
            best, drop_bar = j, b
    drop_t = downs[drop_bar] / FPS if drop_bar is not None else None

    # window
    if duration:
        D = duration
        if start == 'auto':
            if drop_t is not None and best > 0.12:
                want = drop_t - 0.4 * D
            else:
                nb = max(1, int(D / (240 / (60 * FPS / P))))
                want_bar = max(range(max(1, len(bar_e) - nb)), key=lambda b: sum(bar_e[b:b + nb]))
                want = downs[want_bar] / FPS
            want = min(max(0.0, want), max(0.0, total - D))
            w0 = min((d / FPS for d in downs), key=lambda d: abs(d - want))
            if w0 + D > total:
                w0 = max(0.0, total - D)
        else:
            w0 = float(start)
    else:
        w0, D = offset, total - offset
    w1 = w0 + D
    inwin = lambda f: w0 - 1e-6 <= f / FPS < w1

    bt = [b for b in beats if inwin(b)]
    win_downs = [d for d in downs if inwin(d)]
    start_track = win_downs[0] / FPS if win_downs else (bt[0] / FPS if bt else w0)   # bar 1 beat 1
    err = []
    for g in bt:                                                     # how far the grid sits from the onsets
        q = local_peak(comb, g)
        if q is not None:
            err.append(abs(q - g) / FPS)
    err.sort()
    bars = [(i + 1, d / FPS, bar_e[downs.index(d)] if downs.index(d) < len(bar_e) else None) for i, d in enumerate(win_downs)]
    return dict(total=total, w0=w0, D=D, bpm=60 * FPS / P, bpm_autocorr=60 * FPS / period, start_track=start_track, bars=bars,
                drop=drop_t if drop_t is not None and w0 <= drop_t < w1 else None, drop_jump=best,
                grid_err_med=err[len(err) // 2] if err else 0.0, grid_err_p90=err[int(len(err) * 0.9)] if err else 0.0, nbeats=len(bt))


def sections(bars, drop_track, phrase=4, jump=0.2):
    """New section where the mean energy of a 4-bar phrase moves by more than `jump` (0..1) from the previous one."""
    out, prev = [], None
    for i in range(0, len(bars), phrase):
        ph = [e for _, _, e in bars[i:i + phrase] if e is not None]
        if not ph:
            continue
        m = sum(ph) / len(ph)
        if prev is None or abs(m - prev) > jump:
            out.append({'bar': bars[i][0], 't_track': bars[i][1], 'energy': round(m, 2)})
        prev = m
    if drop_track is not None:
        db = min(bars, key=lambda b: abs(b[1] - drop_track))
        out = [s for s in out if s['bar'] != db[0]]
        out.append({'bar': db[0], 't_track': db[1], 'energy': round(db[2] or 0, 2), 'drop': True})
        out.sort(key=lambda s: s['bar'])
    for k, s in enumerate(out):
        s['name'] = 'drop' if s.pop('drop', False) else ('intro' if k == 0 else f'part{k + 1}')
    return out


def main():
    ap = argparse.ArgumentParser(description='Beat timing: track -> tools/beats.json')
    ap.add_argument('track')
    ap.add_argument('-o', '--out', default='tools/beats.json')
    ap.add_argument('--at', type=float, default=0.0, help='start of the track in the film (seconds)')
    ap.add_argument('--offset', type=float, default=0.0, help='second of the track to start using from')
    ap.add_argument('--duration', type=float, help='use only one section (seconds)')
    ap.add_argument('--start', default='auto', help='with --duration: auto or seconds into the track')
    ap.add_argument('--beats-per-bar', type=int, default=4)
    ap.add_argument('--bpm', type=float, help='set the BPM manually (when the estimate is off by a factor of two); start does not change')
    a = ap.parse_args()

    r = analyse(a.track, a.offset, a.duration, a.start, a.beats_per_bar)
    film = lambda t: round(a.at + (t - r['w0']), 3)
    bpm = a.bpm or r['bpm']
    secs = sections(r['bars'], r['drop'])
    out = {
        'bpm': round(bpm, 3),
        'start': film(r['start_track']),
        'beats_per_bar': a.beats_per_bar,
        'sections': [{'name': s['name'], 'bar': s['bar'], 't': film(s['t_track']), 'energy': s['energy']} for s in secs],
        'drop': film(r['drop']) if r['drop'] is not None else None,
        'source': os.path.abspath(a.track),
        'offset': round(r['w0'], 3),
        'duration': round(r['D'], 3),
        'bar_energy': [round(e, 3) for _, _, e in r['bars'] if e is not None],
    }
    if a.bpm is None:
        out['sections'] = [dict(s, t=round(bar_beat(out, s['bar']), 3)) for s in out['sections']]
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    with open(a.out, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(f"{os.path.basename(a.track)}: {out['bpm']} BPM (autocorrelation {r['bpm_autocorr']:.1f}), bar 1 beat 1 at {out['start']} s (film), "
          f"{len(r['bars'])} bars, drop {out['drop'] if out['drop'] is not None else 'none'}; "
          f"grid error median {r['grid_err_med'] * 1000:.0f} ms, 90th percentile {r['grid_err_p90'] * 1000:.0f} ms over {r['nbeats']} beats "
          f"(frame = {1000 / FPS:.0f} ms) -> {a.out}")
    print('sections: ' + ', '.join(f"{s['name']} bar {s['bar']} @ {s['t']} s (energy {s['energy']})" for s in out['sections']))


if __name__ == '__main__':
    sys.exit(main())
