# -*- coding: utf-8 -*-
"""
Video Builder team score and sound-effects library: all numpy, deterministic (fixed seed).
Origin: merged from the Series 1 60-second opening version (rhythmic instruments) and the sincere-narrative version (piano, strings, reverb, ambience).
Music from a licensed library is placed with Score.place_file(); the synthesized instruments are only a fallback and accents.

Usage (see make_audio.py):
    sc = Score(duration_s)
    sc.piano("A4", 1.0, vel=0.3)
    sc.bar("Am", 2.0, length, "arp")
    sc.place_file("assets/music/xxx.wav", at=0, gain_db=-6)
    sc.mix_voice(timeline_lines, voice_dir)          # narration + automatic ducking
    sc.write("assets/mix_raw.wav")
"""
import json
import wave
from pathlib import Path

import numpy as np

SR = 48000

NAMES = {"C": -9, "C#": -8, "D": -7, "D#": -6, "E": -5, "F": -4, "F#": -3, "G": -2, "G#": -1, "A": 0, "A#": 1, "B": 2}


def hz(note):
    return 440.0 * 2 ** ((NAMES[note[:-1]] + (int(note[-1]) - 4) * 12) / 12)


def tax(sec):
    return np.arange(int(SR * sec)) / SR


def adsr(n, a, r):
    e = np.ones(n)
    na, nr = min(int(a * SR), n // 2), min(int(r * SR), n // 2)
    if na:
        e[:na] = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, na))
    if nr:
        e[n - nr:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, nr))
    return e


CHORDS = {
    "Am": ("A2", ["A3", "E4", "A4", "C5", "E5", "C5", "A4", "E4"], ["A2", "E3", "A3", "C4", "E4"]),
    "F": ("F2", ["F3", "C4", "F4", "A4", "C5", "A4", "F4", "C4"], ["F2", "C3", "F3", "A3", "C4"]),
    "C": ("C3", ["C4", "G4", "C5", "E5", "G5", "E5", "C5", "G4"], ["C3", "G3", "C4", "E4", "G4"]),
    "G": ("G2", ["G3", "D4", "G4", "B4", "D5", "B4", "G4", "D4"], ["G2", "D3", "G3", "B3", "D4"]),
    "Em": ("E2", ["E3", "B3", "E4", "G4", "B4", "G4", "E4", "B3"], ["E2", "B2", "E3", "G3", "B3"]),
    "Dm": ("D2", ["D3", "A3", "D4", "F4", "A4", "F4", "D4", "A3"], ["D2", "A2", "D3", "F3", "A3"]),
    "Fmaj7": ("F2", ["F3", "C4", "E4", "A4", "C5", "A4", "E4", "C4"], ["F2", "C3", "E3", "A3", "C4"]),
    "Gsus": ("G2", ["G3", "C4", "D4", "G4", "C5", "G4", "D4", "C4"], ["G2", "D3", "G3", "C4", "D4"]),
    "Dm9": ("D2", ["D3", "A3", "F4", "C5", "E5", "C5", "F4", "A3"], ["D2", "A2", "F3", "C4", "E4"]),
}


class Score:
    """Multi-bus mixer: piano / strings / drums / amb / sfx / music (licensed track); finally adds reverb and ducking and writes the file"""

    def __init__(self, duration_s, seed=20261101, bpm=72):
        self.dur = float(duration_s)
        self.N = int(SR * self.dur)
        self.rng = np.random.default_rng(seed)
        self.bpm = bpm
        self.buses = {k: (np.zeros(self.N), np.zeros(self.N)) for k in ("piano", "strings", "drums", "amb", "sfx", "music")}
        self.cuts = []                 # [(t0, t1)] ranges where the music drops out completely
        self.cues = []                 # records sound effects and accents, written to cues.json for the checks

    # ------------------------------------------------------------ basics
    @property
    def beat(self):
        return 60.0 / self.bpm

    @property
    def bar_s(self):
        return 4 * self.beat

    def add(self, bus, sig, at, gain=1.0, pan=0.0):
        i = int(round(at * SR))
        if i >= self.N or i + len(sig) <= 0:
            return
        if i < 0:
            sig, i = sig[-i:], 0
        sig = sig[: self.N - i]
        a = (pan + 1) * np.pi / 4
        L, R = self.buses[bus]
        L[i:i + len(sig)] += sig * gain * np.cos(a)
        R[i:i + len(sig)] += sig * gain * np.sin(a)

    def cue(self, kind, at, note=""):
        self.cues.append({"kind": kind, "t": round(at, 3), "note": note})

    # ------------------------------------------------------------ instruments
    def piano(self, note, at, vel=0.3, length=4.0, pan=None):
        f0 = hz(note)
        t = tax(length)
        s = np.zeros_like(t)
        bright = 0.55 + 0.6 * vel
        for n in range(1, 9):
            fn = f0 * n * np.sqrt(1 + 0.00035 * n * n)
            if fn > 9000:
                break
            amp = (1 / n ** 1.25) * (bright ** (n - 1))
            dec = 3.2 * (262 / f0) ** 0.45 / (1 + 0.55 * (n - 1))
            for det in (-0.0005, 0.0005):
                s += 0.5 * amp * np.sin(2 * np.pi * fn * (1 + det) * t + n) * np.exp(-t / dec)
        s = (s + self.rng.standard_normal(len(t)) * np.exp(-t / 0.004) * 0.04) * np.minimum(1, t / 0.003)
        s *= np.clip(np.minimum(1, (length - t) / 0.25), 0, 1)
        if pan is None:
            pan = float(np.clip(np.log2(f0 / 262) * 0.35, -0.6, 0.6))
        self.add("piano", s, at, vel, pan)

    def strings(self, notes, at, length, gain=0.2, attack=1.2, release=1.6):
        t = tax(length)
        env = adsr(len(t), attack, release)
        for k, nt in enumerate(notes):
            f0 = hz(nt)
            for v, (det, pan) in enumerate(((-0.0035, -0.6), (0.0, 0.0), (0.0035, 0.6))):
                vib = 0.0022 * np.sin(2 * np.pi * (5.1 + 0.3 * v) * t + k + v)
                ph = 2 * np.pi * f0 * (1 + det) * (t + np.cumsum(vib) / SR)
                s = sum(np.sin(n * ph + v) / n ** 1.7 for n in range(1, 8) if f0 * n < 7000)
                self.add("strings", s * env, at, gain / len(notes) / 3, pan)

    def pad(self, notes, at, length, gain=0.12, attack=0.6, release=1.2):
        t = tax(length)
        env = adsr(len(t), attack, release)
        for k, nt in enumerate(notes):
            f = hz(nt)
            for det, pan in ((-0.002, -0.5), (0.002, 0.5)):
                s = np.sin(2 * np.pi * f * (1 + det) * t + k) + 0.2 * np.sin(2 * np.pi * 2 * f * (1 + det) * t)
                self.add("strings", s * env, at, gain / len(notes), pan)

    def marimba(self, note, at, g=0.1, pan=0.0):
        t = tax(0.8)
        f = hz(note)
        s = (np.sin(2 * np.pi * f * t) * np.exp(-t / 0.32) + 0.35 * np.sin(2 * np.pi * 3.93 * f * t) * np.exp(-t / 0.05)
             + 0.12 * np.sin(2 * np.pi * 9.2 * f * t) * np.exp(-t / 0.015))
        self.add("piano", s * np.minimum(1, t / 0.002), at, g, pan)

    def bass(self, note, at, length, g=0.28):
        t = tax(length)
        f = hz(note)
        s = (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-t / 0.42) * adsr(len(t), 0.004, 0.05)
        self.add("drums", s, at, g, 0)

    def kick(self, at, g=0.5):
        t = tax(0.35)
        f = 48 + 90 * np.exp(-t / 0.035)
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.13) * np.minimum(1, t / 0.0015)
        self.add("drums", s, at, g, 0)

    def shaker(self, at, g=0.05, pan=0.15):
        t = tax(0.09)
        nz = self.rng.standard_normal(len(t))
        nz = nz - np.concatenate([[0], nz[:-1]])
        self.add("drums", nz * np.exp(-t / 0.022) * np.minimum(1, t / 0.004), at, g, pan)

    def bar(self, name, at, length, style="arp", vel=0.22, sgain=0.0, lh=True):
        """One bar of harmony: arp = eighth-note arpeggio / sparse / hold = sustained notes; sgain>0 adds strings"""
        root, arp, padn = CHORDS[name]
        eighth = self.bar_s / 8
        if lh:
            self.piano(root, at, vel * 1.25, min(length + 1.5, 6.0))
            self.piano(root[:-1] + str(int(root[-1]) + 1), at, vel * 0.7, min(length + 1.5, 6.0))
        if style == "arp":
            k = 0
            while k * eighth < length - 0.05:
                self.piano(arp[k % 8], at + k * eighth, vel * 0.62 * (1.15 if k % 4 == 0 else 0.85), 3.0)
                k += 1
        elif style == "sparse":
            self.piano(arp[4], at + 0.02, vel * 0.7, 4.0)
            if length > self.bar_s * 0.6:
                self.piano(arp[3], at + self.bar_s / 2, vel * 0.55, 4.0)
        elif style == "hold":
            for i, nt in enumerate(arp[:5:2]):
                self.piano(nt, at + i * 0.09, vel * 0.6, length + 2.0)
        if sgain > 0:
            self.strings(padn, at, length + 0.8, sgain)

    def progression(self, names, at, until, style="arp", vel=0.22, sgain=0.0):
        t, i = at, 0
        while t < until - 0.3:
            ln = min(self.bar_s, until - t)
            self.bar(names[i % len(names)], t, ln, style, vel, sgain)
            t += ln
            i += 1
        return t

    # ------------------------------------------------------------ sound effects and ambience
    def heartbeat(self, at, g=0.5):
        for dt, gg in ((0.0, 1.0), (0.24, 0.6)):
            t = tax(0.4)
            f = 38 + 30 * np.exp(-t / 0.03)
            s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.09) * np.minimum(1, t / 0.004)
            self.add("amb", s, at + dt, g * gg)
        self.cue("heartbeat", at)

    def noise_bed(self, t0, t1, gain, smooth_n=60, hp=False, name="room"):
        n = int((t1 - t0) * SR)
        if n <= 0:
            return
        x = np.convolve(self.rng.standard_normal(n), np.ones(smooth_n) / smooth_n, mode="same")
        if hp:
            x = x - np.convolve(x, np.ones(400) / 400, mode="same")
        env = np.minimum(1, np.arange(n) / (SR * 1.2)) * np.minimum(1, (n - np.arange(n)) / (SR * 1.2))
        self.add("amb", x * env, t0, gain, 0.0)
        self.add("amb", np.roll(x, 2311) * env, t0, gain * 0.8, 0.5)
        self.cue(name, t0, f"→{t1:.2f}")

    def rain(self, t0, t1, gain=0.016, rate=7.0):
        self.noise_bed(t0, t1, gain, 12, hp=True, name="rain")
        tt = t0
        while tt < t1:
            t = tax(0.05)
            s = np.sin(2 * np.pi * self.rng.uniform(2500, 5200) * t) * np.exp(-t / 0.006)
            self.add("amb", s, tt, 0.035 * self.rng.uniform(0.4, 1.0), self.rng.uniform(-0.8, 0.8))
            tt += self.rng.exponential(1 / rate)

    def click(self, at, g=0.32):
        t = tax(0.08)
        s = self.rng.standard_normal(len(t)) * np.exp(-t / 0.004) + 0.6 * np.sin(2 * np.pi * 1800 * t) * np.exp(-t / 0.008)
        self.add("sfx", s, at, g, -0.3)
        self.cue("click", at)

    def paper(self, at, g=0.12):
        t = tax(0.35)
        x = self.rng.standard_normal(len(t))
        x = x - np.convolve(x, np.ones(30) / 30, mode="same")
        self.add("sfx", x * np.sin(np.pi * t / 0.35) ** 3, at, g, 0.3)
        self.cue("paper", at)

    def thud(self, at, g=0.35):
        t = tax(0.7)
        f = 42 + 50 * np.exp(-t / 0.05)
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.22) + 0.25 * self.rng.standard_normal(len(t)) * np.exp(-t / 0.01)
        self.add("sfx", s * np.minimum(1, t / 0.0015), at, g)
        self.cue("thud", at)

    def pop(self, at, f=880, g=0.05, pan=0.0):
        t = tax(0.18)
        ff = f * (1 + 0.6 * np.exp(-t / 0.01))
        self.add("sfx", np.sin(2 * np.pi * np.cumsum(ff) / SR) * np.exp(-t / 0.045) * np.minimum(1, t / 0.002), at, g, pan)
        self.cue("pop", at)

    def whoosh(self, at, length=0.9, g=0.06, rev=False):
        t = tax(length)
        nz = np.convolve(self.rng.standard_normal(len(t)), np.ones(40) / 40, mode="same") * 6
        env = (t / length) ** 2.2 * np.minimum(1, (length - t) / 0.03) if rev else np.sin(np.pi * t / length) ** 2
        self.add("sfx", nz * env, at, g)
        self.cue("whoosh", at)

    def swell(self, t0, length, g=0.05):
        t = tax(length)
        x = np.convolve(self.rng.standard_normal(len(t)), np.ones(25) / 25, mode="same")
        self.add("sfx", x * (t / length) ** 3 * np.minimum(1, (length - t) / 0.05), t0, g)
        self.cue("swell", t0 + length)

    def glint(self, at, g=0.03, f=2093.0):
        t = tax(1.2)
        s = (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.01 * t)) * np.exp(-t / 0.35) * np.minimum(1, t / 0.005)
        self.add("sfx", s, at, g, 0.3)

    def bell(self, f0, at, g=0.12):
        t = tax(3.0)
        s = sum(amp * np.sin(2 * np.pi * f0 * ratio * t) * np.exp(-t / dec) for ratio, amp, dec in ((1, 1.0, 2.0), (2.76, 0.42, 0.9), (5.40, 0.2, 0.4)))
        self.add("sfx", s * np.minimum(1, t / 0.002), at, g)
        self.cue("bell", at)

    # ------------------------------------------------------------ licensed library and external sound effects
    def place_file(self, path, at=0.0, gain_db=0.0, bus="music", fade_in=0.5, fade_out=1.5, until=None):
        """Place a piece of audio (wav/mp3, decoded by ffmpeg) on the timeline; until truncates it, with automatic fade in and out"""
        import subprocess
        raw = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(path), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                             capture_output=True, check=True).stdout
        x = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)
        if until is not None:
            x = x[: max(0, int((until - at) * SR))]
        n = len(x)
        env = np.ones(n)
        fi, fo = min(int(fade_in * SR), n // 2), min(int(fade_out * SR), n // 2)
        if fi:
            env[:fi] = np.linspace(0, 1, fi)
        if fo:
            env[n - fo:] *= np.linspace(1, 0, fo)
        g = 10 ** (gain_db / 20)
        i = int(at * SR)
        L, R = self.buses[bus]
        m = min(n, self.N - i)
        L[i:i + m] += x[:m, 0] * env[:m] * g
        R[i:i + m] += x[:m, 1] * env[:m] * g
        self.cue("file", at, str(path))

    def cut_music(self, t0, t1, ramp=0.04):
        """t0-t1: music and bed drop out completely (sound effects and ambience stay)"""
        self.cuts.append((t0, t1, ramp))
        self.cue("music_cut", t0, f"→{t1:.2f}")

    # ------------------------------------------------------------ mixing and output
    @staticmethod
    def _ir(sec, tau, seed):
        r = np.random.default_rng(seed)
        t = tax(sec)
        x = np.convolve(r.standard_normal(len(t)) * np.exp(-t / tau), np.ones(6) / 6, mode="same")
        x = np.concatenate([np.zeros(int(0.022 * SR)), x])
        return x / np.sqrt(np.sum(x ** 2))

    @staticmethod
    def _conv(x, h):
        n = 1 << int(np.ceil(np.log2(len(x) + len(h))))
        return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(h, n), n)[: len(x)]

    def music_stems(self, reverb=True):
        L, R = np.zeros(self.N), np.zeros(self.N)
        irl, irr = self._ir(3.2, 0.5, 1), self._ir(3.2, 0.5, 2)
        for bus, wet in (("piano", 0.30), ("strings", 0.42), ("drums", 0.06), ("music", 0.0)):
            bl, br = self.buses[bus]
            if not bl.any() and not br.any():
                continue
            if reverb and wet > 0:
                L += bl * (1 - wet * 0.5) + self._conv(bl, irl) * wet * 6
                R += br * (1 - wet * 0.5) + self._conv(br, irr) * wet * 6
            else:
                L += bl
                R += br
        env = np.ones(self.N)
        for t0, t1, ramp in self.cuts:
            i0, i1, rr = int(t0 * SR), int(t1 * SR), int(ramp * SR)
            env[i0:i0 + rr] *= np.linspace(1, 0, min(rr, self.N - i0))[: len(env[i0:i0 + rr])]
            env[i0 + rr:i1] = 0
            env[i1:i1 + rr] *= np.linspace(0, 1, len(env[i1:i1 + rr]))
        return L * env, R * env

    def mix_voice(self, lines, voice_dir, music_rms_db=-23.0, duck=0.45, fade_out_s=2.4):
        """lines: the lines of timeline.json; returns the finished (L, R) (narration peak -3 dB, score set to music_rms_db by RMS, lowered under the narration)"""
        mL, mR = self.music_stems()
        aL, aR = self.buses["amb"]
        sL, sR = self.buses["sfx"]
        mL, mR = mL + aL + sL, mR + aR + sR
        f0 = int((self.dur - fade_out_s) * SR)
        fade = np.ones(self.N)
        fade[f0:] = np.linspace(1, 0, self.N - f0) ** 1.6
        mL, mR = mL * fade, mR * fade
        voice = np.zeros(self.N)
        for l in lines:
            p = Path(voice_dir) / f"{l['id']:02d}.wav"
            if not p.exists():          # a line with a subtitle but no voiceover
                continue
            with wave.open(str(p)) as w:
                v = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
            i = int(round(l["start"] * SR))
            voice[i:i + len(v)] += v[: self.N - i]
        if voice.any():
            voice *= 10 ** (-3 / 20) / np.abs(voice).max()

        def smooth(x, sec):
            n = max(1, int(sec * SR))
            c = np.cumsum(np.concatenate([[0.0], x]))
            y = (c[n:] - c[:-n]) / n
            pl = n // 2
            return np.concatenate([np.full(pl, y[0]), y, np.full(len(x) - len(y) - pl, y[-1])])

        if voice.any():
            env = smooth(np.abs(voice), 0.25)
            env = np.clip(env / (np.percentile(env[env > 1e-4], 60) + 1e-9), 0, 1)
            dk = 1 - duck * smooth(env, 0.5)
        else:
            dk = np.ones(self.N)
        rms = np.sqrt(np.mean((mL ** 2 + mR ** 2) / 2)) + 1e-12
        g = 10 ** (music_rms_db / 20) / rms
        L, R = mL * g * dk + voice, mR * g * dk + voice
        pk = max(np.abs(L).max(), np.abs(R).max())
        if pk > 0.97:
            L, R = L * 0.97 / pk, R * 0.97 / pk
        return L, R

    def write(self, path, LR, cues_path=None):
        L, R = LR
        pcm = (np.stack([L, R], axis=1) * 32767).astype(np.int16)
        with wave.open(str(path), "wb") as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(pcm.tobytes())
        if cues_path:
            Path(cues_path).write_text(json.dumps({"cuts": [{"t0": a, "t1": b} for a, b, _ in self.cuts], "cues": self.cues}, ensure_ascii=False, indent=1))
