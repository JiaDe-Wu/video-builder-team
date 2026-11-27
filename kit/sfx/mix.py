# Ported from elvarofficial/teardown sfx/mix.py @ a91262ac1109051e014662d42ecb0b7bc1f113b1
#   https://github.com/elvarofficial/teardown (identical to whaleyxbt/claude-motion sfx/mix.py @ e627941)
# MIT License. Copyright (c) 2026 elvarofficial; Copyright (c) 2026 whaleyxbt. Full text: kit/sfx/LICENSE
# Changes for Video-DLC (numpy rewrite; put/put_stereo/typing/master/write keep their names and meaning):
# - buses (sfx, music, amb, voice) so music can be cut and ducked under narration; cues recorded for build/cues.json;
# - sample()/loop() place CC0 library sounds, aligned by start, peak or end (Barty-Bart/motion-graphics @ 3d83d98:
#   whoosh 2 frames early, riser ends on the hit, typing looped to the span);
# - score() takes a tools/sound_kit.py Score (our music beds), voice()/duck()/balance() port sound_kit.mix_voice();
# - master(): the target comes from the project (spec/film.json, else project.json loudness_lufs, default -15) and the
#   true-peak ceiling is film tp_max - 1 dB (-2 dBTP: room for AAC, same reasoning as theirs); a look-ahead limiter
#   replaces the tanh drive search, which saturated narration; "too sparse to get louder" still comes out quieter
#   with a warning instead of crushing (max_gr_db);
# - pan clamped to +-0.3 by default (our rule, craft-playbook 9.4; theirs pans -1..+1 with screen position).
"""Mixer: place sounds in time on buses, duck music under narration, master to a loudness target, write a WAV."""

import json
import math
import os
import random
import wave

import numpy as np

from . import library
from .loudness import block_loudness, db, integrated_lufs, tp_envelope, true_peak
from .synth import SR, key

BUSES = ("music", "amb", "sfx", "voice")


def _arr(x):
    return np.asarray(x, dtype=np.float64)


def _smooth(x, sec):
    n = max(1, int(sec * SR))
    c = np.concatenate([[0.0], np.cumsum(x)])
    y = (c[n:] - c[:-n]) / n
    if not len(y):
        return np.full(len(x), float(np.mean(x)) if len(x) else 0.0)
    pl = n // 2
    return np.concatenate([np.full(pl, y[0]), y, np.full(len(x) - len(y) - pl, y[-1])])


def limit(left, right, ceiling, lookahead=0.003, release=0.08, block=32):
    """Look-ahead peak limiter on the true-peak envelope; returns (left, right, max gain reduction in dB)."""
    env = np.maximum(tp_envelope(left), tp_envelope(right))
    g = np.minimum(1.0, ceiling / np.maximum(env, 1e-12))
    if g.min() >= 1.0:
        return left, right, 0.0
    n = len(g)
    nb = (n + block - 1) // block
    gb = np.ones(nb * block)
    gb[:n] = g
    gb = gb.reshape(nb, block).min(axis=1)
    gb = np.minimum(gb, np.minimum(np.r_[gb[1:], 1.0], np.r_[1.0, gb[:-1]]))   # neighbour blocks: interpolation stays below
    la = max(1, int(lookahead * SR / block))
    pad = np.r_[gb, np.ones(la)]
    ahead = np.lib.stride_tricks.sliding_window_view(pad, la + 1).min(axis=1)[:nb]    # min over the next la blocks
    c = np.concatenate([[0.0], np.cumsum(np.r_[np.full(la, ahead[0]), ahead])])
    att = (c[la + 1:] - c[:-la - 1]) / (la + 1)                                         # ramp down before the peak
    att = np.minimum(att, ahead)
    rel = math.exp(-block / (release * SR))
    out = np.empty(nb)
    r = 1.0
    for k in range(nb):                                                                 # release: recover slowly
        r = min(float(att[k]), r * rel + (1 - rel))
        out[k] = r
    centers = (np.arange(nb) + 0.5) * block
    gs = np.interp(np.arange(n), centers, out)
    return left * gs, right * gs, -db(float(out.min()))


class Mix:
    def __init__(self, duration, seed=11, pan_limit=0.3, fps=30):
        random.seed(seed)
        self.rng = np.random.default_rng(seed)
        self.duration = float(duration)
        self.n = int(SR * self.duration)
        self.fps = fps
        self.pan_limit = pan_limit
        self.bus = {b: np.zeros((2, self.n)) for b in BUSES}
        self.count = 0
        self.cues = []                  # {"kind", "t", "note"}: what was placed where (build/cues.json)
        self.cuts = []                  # (t0, t1, ramp): music fully out
        self.used = {}                  # library id -> times used
        self.ducked = {}
        self._out = None
        self.stats = {}

    # ---------------------------------------------------------------- placing
    def _pan(self, pan):
        p = max(-self.pan_limit, min(self.pan_limit, pan)) if self.pan_limit is not None else pan
        ang = (p + 1) * math.pi / 4
        return math.cos(ang), math.sin(ang)

    def _add(self, bus, t, left, right):
        i0 = int(round(t * SR))
        if i0 >= self.n or i0 + len(left) <= 0:
            return
        if i0 < 0:
            left, right, i0 = left[-i0:], right[-i0:], 0
        m = min(len(left), self.n - i0)
        B = self.bus.setdefault(bus, np.zeros((2, self.n)))
        B[0, i0:i0 + m] += left[:m]
        B[1, i0:i0 + m] += right[:m]

    def cue(self, kind, t, note=""):
        self.cues.append({"kind": kind, "t": round(float(t), 3), "note": note})

    def put(self, t, samples, gain=1.0, pan=0.0, bus="sfx", kind=None, note=""):
        """Place mono samples at t seconds. pan: -1 left, 0 centre, +1 right (equal power, clamped to pan_limit)."""
        x = _arr(samples)
        gl, gr = self._pan(pan)
        self._add(bus, t, x * gain * gl, x * gain * gr)
        self.count += 1
        if kind is not False and (kind or bus == "sfx"):
            self.cue(kind or "sfx", t, note)

    def put_stereo(self, t, left, right, gain=1.0, bus="music", kind=None, note=""):
        """Place a stereo pair (e.g. from synth.pad or score_kit.bed) at t seconds."""
        self._add(bus, t, _arr(left) * gain, _arr(right) * gain)
        self.count += 1
        if kind:
            self.cue(kind, t, note)

    def typing(self, start, end, chars, gain=(0.16, 0.26), jitter=0.006, spread=0.3):
        """One synthesized keystroke per character, evenly spaced from start to end, humanized."""
        for k in range(chars):
            tk = start + (end - start) * k / chars
            self.put(tk + random.uniform(-jitter, jitter), key(), random.uniform(*gain), random.uniform(-spread, spread), kind=False)
        self.cue("typing", start, f"→{end:.2f}, {chars} keys")

    def pick(self, category, i=0, include_game=False):
        """Library id of the i-th take of a category (cycles; default-kit take first)."""
        return library.pick(category, i, include_game=include_game)

    def sample(self, t, name, gain=1.0, pan=0.0, align="start", start=0.0, dur=None, fade_in=0.0, fade_out=0.01,
               bus="sfx", kind=None, note="", stereo=False, pitch=0.0):
        """Place a library sound or file. align: "start" (attack at t), "peak" (loudest point at t: impacts, pops),
        "end" (ends at t: risers into a hit; with dur, the last dur seconds). pitch: semitones (resampled, so a
        higher take is also shorter), for rising sequences. Returns where it actually starts."""
        if align == "end" and dur is not None:
            full = library.load(name, start=start, channels=2 if stereo else 1)
            n = int(dur * SR)
            x = full[..., -n:] if full.shape[-1] > n else full
        else:
            x = library.load(name, start=start, dur=dur, channels=2 if stereo else 1)
        x = x.copy()
        if pitch:
            r = 2 ** (pitch / 12)
            src = np.arange(int(x.shape[-1] / r)) * r
            x = np.interp(src, np.arange(x.shape[-1]), x) if x.ndim == 1 else np.stack([np.interp(src, np.arange(x.shape[-1]), c) for c in x])
        nn = x.shape[-1]
        if fade_in:
            k = min(nn, int(fade_in * SR))
            x[..., :k] *= np.linspace(0, 1, k)
        if fade_out:
            k = min(nn, int(fade_out * SR))
            x[..., nn - k:] *= np.linspace(1, 0, k)
        if align == "peak":
            at = t - library.peak_time(x)
        elif align == "end":
            at = t - nn / SR
        else:
            at = t
        gl, gr = self._pan(pan)
        if x.ndim == 1:
            self._add(bus, at, x * gain * gl, x * gain * gr)
        else:
            self._add(bus, at, x[0] * gain * gl * math.sqrt(2), x[1] * gain * gr * math.sqrt(2))
        self.count += 1
        m = library.meta(name)
        label = m["id"] if m else os.path.basename(str(name))
        if m:
            self.used[label] = self.used.get(label, 0) + 1
        cat = ((m or {}).get("tags") or {}).get("category")
        self.cue(kind or cat or "sample", t, (note + " " if note else "") + f"{label} align={align}" + (f" pitch={pitch:+g}" if pitch else ""))
        return at

    def loop(self, t0, t1, name, gain=1.0, pan=0.0, fade=0.05, bus="sfx", kind=None, start=0.0):
        """Fill t0..t1 with a sound, looped or trimmed (typing over a span, room tone under a scene)."""
        x = library.load(name, start=start)
        need = int((t1 - t0) * SR)
        if need <= 0:
            return
        if len(x) < need:                               # repeat with an equal-power crossfade at each seam
            xf = min(int(0.5 * SR), len(x) // 4)
            ramp = np.sin(np.linspace(0, np.pi / 2, xf)) if xf else np.zeros(0)
            out, pos = np.zeros(need + len(x)), 0
            while pos < need:
                seg = x.copy()
                if pos and xf:
                    seg[:xf] *= ramp
                if xf:
                    seg[-xf:] *= ramp[::-1]
                out[pos:pos + len(seg)] += seg
                pos += len(x) - xf
            x = out
        x = x[:need].copy()
        k = min(need // 2, int(fade * SR))
        if k:
            x[:k] *= np.linspace(0, 1, k)
            x[need - k:] *= np.linspace(1, 0, k)
        gl, gr = self._pan(pan)
        self._add(bus, t0, x * gain * gl, x * gain * gr)
        self.count += 1
        m = library.meta(name)
        label = m["id"] if m else os.path.basename(str(name))
        if m:
            self.used[label] = self.used.get(label, 0) + 1
        self.cue(kind or ((m or {}).get("tags") or {}).get("category") or "loop", t0, f"{label} →{t1:.2f}")

    def file(self, path, at=0.0, gain_db=0.0, bus="music", fade_in=0.5, fade_out=1.5, until=None, offset=0.0):
        """A licensed track or any audio file (stereo), like sound_kit.place_file: until cuts it, fades both ends."""
        x = library.load(path, start=offset, channels=2)
        if until is not None:
            x = x[:, : max(0, int((until - at) * SR))]
        n = x.shape[1]
        env = np.ones(n)
        fi, fo = min(int(fade_in * SR), n // 2), min(int(fade_out * SR), n // 2)
        if fi:
            env[:fi] = np.linspace(0, 1, fi)
        if fo:
            env[n - fo:] *= np.linspace(1, 0, fo)
        g = 10 ** (gain_db / 20)
        self._add(bus, at, x[0] * env * g, x[1] * env * g)
        self.count += 1
        self.cue("file", at, str(path))

    def score(self, sc, reverb=True):
        """Take a tools/sound_kit.py Score: its music stems (with reverb) on the music bus, amb and sfx buses as they
        are, its cuts and cues. Use it for music beds (piano, strings, pad, marimba, progression)."""
        n = min(self.n, sc.N)
        L, R = sc.music_stems(reverb=reverb)
        for bus, (l, r) in (("music", (L, R)), ("amb", sc.buses["amb"]), ("sfx", sc.buses["sfx"])):
            self.bus[bus][0, :n] += l[:n]
            self.bus[bus][1, :n] += r[:n]
        self.cuts.extend(sc.cuts)          # already applied inside music_stems(); recorded for cues.json
        self.cues.extend(c for c in sc.cues if c["kind"] != "music_cut")
        self.count += 1

    def voice(self, lines, voice_dir, peak_db=-3.0):
        """Narration: build/voice/<id:02d>.wav at each line's start (as sound_kit.mix_voice), peak-normalised."""
        from pathlib import Path

        v = np.zeros(self.n)
        for l in lines:
            p = Path(voice_dir) / f"{l['id']:02d}.wav"
            if not p.exists():
                continue
            x = library.load(str(p.resolve()))
            i = int(round(l["start"] * SR))
            m = min(len(x), self.n - i)
            if m > 0:
                v[i:i + m] += x[:m]
        if v.any():
            v *= 10 ** (peak_db / 20) / np.abs(v).max()
            self.bus["voice"][0] += v
            self.bus["voice"][1] += v

    def voice_file(self, path, at=0.0, gain_db=0.0):
        """Narration as one file (build/voice_only.wav), centred."""
        x = library.load(path) * 10 ** (gain_db / 20)
        self._add("voice", at, x, x)

    def cut(self, t0, t1, ramp=0.04, bus="music"):
        """t0..t1 the music is fully out (ambience and sfx stay); recorded as a cut for the music_cuts check."""
        env = np.ones(self.n)
        i0, i1, rr = int(t0 * SR), int(t1 * SR), max(1, int(ramp * SR))
        a = max(0, i0 - rr)
        env[a:i0] = np.linspace(1, 0, i0 - a)
        env[i0:i1] = 0
        b = min(self.n, i1 + rr)
        env[i1:b] = np.linspace(0, 1, b - i1)
        self.bus[bus] *= env
        self.cuts.append((t0, t1, ramp))
        self.cue("music_cut", t0, f"→{t1:.2f}")

    def duck(self, bus="music", under="voice", depth=0.45, attack=0.25, release=0.5):
        """Lower `bus` while `under` plays (sound_kit.mix_voice: 0.25 s envelope, 0.5 s smoothing; depth 0.45 = -5.2 dB)."""
        v = np.abs(self.bus[under]).max(axis=0)
        if not v.any():
            return
        env = _smooth(v, attack)
        ref = np.percentile(env[env > 1e-4], 60) + 1e-9
        env = np.clip(env / ref, 0, 1)
        g = 1 - depth * _smooth(env, release)
        self.bus[bus] *= g
        self.ducked[bus] = {"under": under, "depth_db": round(db(1 - depth), 1)}

    def _voice_blocks(self):
        lv, ts = block_loudness(*self.bus["voice"])
        if not np.isfinite(lv).any() or lv.max() < -70:
            return None, None
        vi = integrated_lufs(*self.bus["voice"])
        return lv > vi - 10, vi

    def music_under_voice(self, bus="music"):
        """dB that `bus` sits under the narration, over the 400 ms blocks where the narration is within 10 LU of its
        integrated loudness (K-weighted, so it reads like the LUFS meters)."""
        mask, vi = self._voice_blocks()
        if mask is None:
            return None
        lm, _ = block_loudness(*self.bus[bus])
        p = 10 ** ((lm[mask] + 0.691) / 10)
        if not p.size or p.mean() <= 1e-12:
            return None
        return vi - (-0.691 + 10 * math.log10(p.mean()))

    def under(self, bus="music", ref="voice"):
        """dB that `bus` sits under `ref`: for ref="voice" over the narration's blocks (music_under_voice), else the
        difference of the two buses' integrated loudness."""
        if ref == "voice":
            return self.music_under_voice(bus)
        a, b = integrated_lufs(*self.bus[ref]), integrated_lufs(*self.bus[bus])
        return a - b if np.isfinite(a) and np.isfinite(b) else None

    def balance(self, under_db=13.0, bus="music", ref="voice"):
        """Scale `bus` so it sits under_db under `ref`. With narration (ref="voice", call after duck()): our rule
        12-15 dB. Without narration (ref="sfx"): about 8 LU (claude-motion's effort example measures 7.9). Returns the
        difference it found before scaling."""
        cur = self.under(bus, ref)
        if cur is None:
            return None
        self.bus[bus] *= 10 ** ((cur - under_db) / 20)
        return cur

    # ---------------------------------------------------------------- mastering and output
    def sum(self):
        L = sum(b[0] for b in self.bus.values())
        R = sum(b[1] for b in self.bus.values())
        return L, R

    def master(self, target_lufs=-15.0, ceiling_db=-2.0, fade_out=0.25, max_gr_db=6.0, normalize=True):
        """Gain to target_lufs, look-ahead limit to a true-peak ceiling. normalize=False: no loudness change, only
        the ceiling (a stem that HyperFrames mixes with other audio)."""
        L, R = self.sum()
        fn = min(self.n, int(fade_out * SR))
        if fn:
            f = np.ones(self.n)
            f[self.n - fn:] = np.linspace(1, 0, fn)
            L, R = L * f, R * f
        ceiling = 10 ** (ceiling_db / 20)
        tp0 = max(true_peak(L), true_peak(R)) or 1e-12
        I0 = integrated_lufs(L, R)
        if not normalize or not np.isfinite(I0):
            g = 1.0
        else:
            g = 10 ** ((target_lufs - I0) / 20)
        quieter = False
        if g * tp0 / ceiling > 10 ** (max_gr_db / 20):          # the loudest peak would need more than max_gr_db
            g = ceiling * 10 ** (max_gr_db / 20) / tp0
            quieter = normalize
        gr = 0.0
        for _ in range(6):
            l2, r2, gr = limit(L * g, R * g, ceiling)
            I = integrated_lufs(l2, r2)
            if not normalize or quieter or not np.isfinite(I) or abs(I - target_lufs) < 0.1:
                break
            step = 10 ** ((target_lufs - I) / 20)
            if g * step * tp0 / ceiling > 10 ** (max_gr_db / 20):
                g = ceiling * 10 ** (max_gr_db / 20) / tp0
                quieter = True
            else:
                g *= step
        tp = max(true_peak(l2), true_peak(r2))
        if tp > ceiling:                                          # inter-block residue: trim the last fraction of a dB
            l2, r2 = l2 * ceiling / tp, r2 * ceiling / tp
            tp = ceiling
        self._out = (l2, r2)
        I = integrated_lufs(l2, r2)
        if normalize and I < target_lufs - 0.5:
            print(f"warning: {I:.1f} LUFS, short of {target_lufs}: the mix is too sparse to get louder without limiting "
                  f"the loudest hit by more than {max_gr_db} dB. Add sustained sound (a bed, room tone, longer tails) "
                  "or accept it quieter.")
        buses = {}
        for b, x in self.bus.items():
            v = integrated_lufs(*x) if x.any() else float("-inf")
            if np.isfinite(v):
                buses[b] = round(v + db(g), 1)          # each bus at the master gain, before the limiter
        self.stats = {"lufs": round(I, 2), "buses_lufs": buses, "true_peak_db": round(db(tp), 2), "gain_db": round(db(g), 2),
                      "limiter_gr_db": round(gr, 2), "target_lufs": target_lufs if normalize else None, "ceiling_db": ceiling_db,
                      "music_under_voice_db": None if not self.bus["voice"].any() else round(self.music_under_voice() or 0, 1)}
        return self.stats

    def write(self, path, cues_path=None, stems_dir=None):
        """Write 16-bit stereo WAV (masters with defaults first if master() wasn't called); optional cues JSON and stems."""
        if self._out is None:
            self.master()
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        _wav(path, *self._out)
        if stems_dir:
            os.makedirs(stems_dir, exist_ok=True)
            stem = os.path.splitext(os.path.basename(path))[0]
            for b, x in self.bus.items():
                if x.any():
                    pk = max(np.abs(x).max(), 1e-12)
                    _wav(os.path.join(stems_dir, f"{stem}.{b}.wav"), *(x / pk * 0.9 if pk > 0.99 else x))
        if cues_path:
            os.makedirs(os.path.dirname(os.path.abspath(cues_path)), exist_ok=True)
            data = {"cuts": [{"t0": round(a, 3), "t1": round(b, 3)} for a, b, _ in self.cuts],
                    "cues": sorted(self.cues, key=lambda c: c["t"]), "library": self.used, "master": self.stats,
                    "ducked": self.ducked}
            with open(cues_path, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False, indent=1)


def _wav(path, left, right):
    pcm = (np.clip(np.stack([left, right], axis=1), -1, 32767 / 32768) * 32767).astype("<i2")
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
