# -*- coding: utf-8 -*-
"""
Narration: one audio file per line, with a tone instruction per act, trim leading and trailing silence, measure duration, lay out the timeline.
  script.json: provider = polly (Amazon Polly, default; credentials from the default AWS chain), volc (Volcano Doubao TTS 2.0, key read from ~/.volc_tts_env) or edge (edge-tts, an online service, needs edge-tts installed)
  Each line: at = absolute start, gap = pause after the previous line ends; starts are rounded up to 0.1 s
Output: build/voice/NN.wav (48 kHz mono), tools/timeline.json, build/voice_only.wav (narration-only rough cut, used for read-through timing)
"""
import asyncio, json, math, pathlib, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
S = json.loads((HERE / "script.json").read_text())
VOICE = ROOT / "build/voice"
VOICE.mkdir(parents=True, exist_ok=True)


def ctx_of(line):
    return line.get("ctx") or S.get("acts", {}).get(str(line.get("act", 1)))


def synth_volc(line, mp3):
    """A single line can override the film-wide settings with speaker / ctx (for example a different voice for dialogue)"""
    sys.path.insert(0, str(HERE))
    from volc_tts import synth
    ctx = ctx_of(line)
    synth(line["tts"], line.get("speaker", S["speaker"]), mp3, line.get("rate", S.get("rate", 0)), {"context_texts": [ctx]} if ctx else None)


def synth_polly(line, mp3):
    """Amazon Polly (default): speaker is a Polly voice name (Matthew by default); Polly does not support tone instructions, so they are ignored."""
    sys.path.insert(0, str(HERE))
    from polly_tts import synth
    synth(line["tts"], line.get("speaker", S.get("speaker", "Matthew")), mp3, line.get("rate", S.get("rate", 0)), S.get("region"))


def synth_edge(line, mp3):
    import edge_tts
    rate = S.get("rate", 0)
    asyncio.run(edge_tts.Communicate(line["tts"], S.get("edge_voice", "en-US-AndrewNeural"), rate=f"{rate:+d}%").save(str(mp3)))


def one(line):
    prov = S.get("provider", "polly")
    stamp = json.dumps([prov, line.get("speaker", S.get("speaker")), S.get("edge_voice"), S.get("region"), line.get("rate", S.get("rate", 0)), ctx_of(line), line["tts"]], ensure_ascii=False)
    mp3, key, wav = (VOICE / f"{line['id']:02d}{ext}" for ext in (".mp3", ".txt", ".wav"))
    if not (mp3.exists() and key.exists() and key.read_text() == stamp):
        {"volc": synth_volc, "polly": synth_polly}.get(prov, synth_edge)(line, mp3)
        key.write_text(stamp)
    trim = ("silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02,"
            "areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08,areverse")
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(mp3), "-af", trim, "-ar", "48000", "-ac", "1", str(wav)], check=True)
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(wav)], capture_output=True, text=True).stdout)


with ThreadPoolExecutor(4) as ex:
    durs = list(ex.map(one, S["lines"]))

out, t = [], 0.0
for l, d in zip(S["lines"], durs):
    start = l["at"] if "at" in l else t + l.get("gap", 0.5)
    start = math.ceil(start * 10 - 1e-6) / 10
    out.append({"id": l["id"], "act": l.get("act", 1), "start": round(start, 2), "dur": round(d, 3), "end": round(start + d, 3), "sub": l.get("sub", l["tts"]),
                **({"who": l["who"]} if "who" in l else {}), **({"nosub": True} if l.get("nosub") else {})})
    t = start + d
tail = float(S.get("tail_s", 3.0))   # at least 3 s on the last frame, left for whoever speaks next on stage
(HERE / "timeline.json").write_text(json.dumps({"lines": out, "duration": round(out[-1]["end"] + tail, 1)}, ensure_ascii=False, indent=1))

parts = []
for o in out:
    parts += ["-i", str(VOICE / f"{o['id']:02d}.wav")]
flt = "".join(f"[{i}:a]adelay={int(o['start'] * 1000)}|{int(o['start'] * 1000)}[a{i}];" for i, o in enumerate(out))
flt += "".join(f"[a{i}]" for i in range(len(out))) + f"amix=inputs={len(out)}:normalize=0,apad=whole_dur={out[-1]['end'] + tail}[m]"
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *parts, "-filter_complex", flt, "-map", "[m]", "-ar", "48000", str(ROOT / "build/voice_only.wav")], check=True)

chars = sum(sum(1 for c in l["tts"] if c.isalnum()) for l in S["lines"])   # counted by what is spoken (`tts`), not by the subtitle; letters and digits count, spaces and punctuation do not
words = sum(len(l["tts"].split()) for l in S["lines"])   # English narration is measured in words (about 2.5 words/s at Polly rate 0); Mandarin narration only: use the character count
speech = sum(o["dur"] for o in out)
for o in out:
    print(f"{o['id']:>2} act {o['act']} {o['start']:6.1f} → {o['end']:6.1f} ({o['dur']:.1f}s)  {o['sub']}")
print(f"Narration: {words} words, {chars} chars, {speech:.1f}s of speech ({words / max(speech, 1e-9):.1f} words/s, {chars / max(speech, 1e-9):.1f} chars/s), total length {out[-1]['end'] + tail:.1f}s")   # pure reading speed; the whole-film rate is words / film length
