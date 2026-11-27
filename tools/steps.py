# -*- coding: utf-8 -*-
"""
Steps of the v2 trunk that do not use an Agent: the Video Builder team app's tool nodes run them in the integration directory of the current run (team file `tool.run`); they can also be run on their own from the command line.
Each step writes its own output document; return code 0 = done, non-zero = not done (the app sends the last lines back to the role named in the team file).

  python3 tools/steps.py prep <project>        0.1 environment check + capability snapshot       -> docs/0-prep.md
  python3 tools/steps.py bible <project>       film bible (after G1)                             -> docs/0-film-bible.md
  python3 tools/steps.py voice <project>       3.1 voiceover lock (runs TTS when there is narration) -> tools/timeline.json, docs/3.1-voiceover.md
  python3 tools/steps.py check <project>       pre-production check after 2.5                    -> docs/2.5-check.md (non-zero if it fails: sent back to the Director)
  python3 tools/steps.py animatic <project>    2.7 animatic + G2 material                        -> renders/<id>-draft.mp4, docs/sheets/2.7-*, docs/gates/G2-greenlight.md
  python3 tools/steps.py script <project>      story-first: material for approving the script lines (script lines, audience questions, length, focus check) -> docs/gates/G1-script-lines.md
  python3 tools/steps.py skeleton <project>    story-first: build index.html, tools/marks.json and scene placeholders from the voiceover timeline
  python3 tools/steps.py cut <project>         story-first: mix, render, wrap up, contact sheets -> renders/, docs/cut.md
  python3 tools/steps.py remember <project>    story-first: after the film is approved, record the ticked feedback as preference cards -> knowledge/preferences/, docs/remember.md
  python3 tools/steps.py deliver <project>     story-first: watch-the-film material -> docs/gates/G3-sign-off.md
  python3 tools/steps.py g1 <project>          G1 Script lock material                           -> docs/gates/G1-script-lock.md
  python3 tools/steps.py review <project>      3.7 technical check and review material          -> docs/sheets/3.7-*, docs/3.7-technical-check.md
  python3 tools/steps.py signoff <project>     4.4 Sign-off material (G3)                        -> docs/gates/G3-sign-off.md
  python3 tools/steps.py versions <project>    4.3 versions module (hook x aspect ratio)         -> renders/<id>-<version>.mp4, docs/sheets/4.3-<version>-*, the "Versions" section of docs/4.3-export.md

<project> defaults to the current directory. The repo location is the project's project.json `kit` with the trailing /kit removed.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent
NOW = lambda: time.strftime("%Y-%m-%d %H:%M")  # noqa: E731


# ---------- helpers ----------

def jread(p: Path, default=None):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def write(p: Path, text: str) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text.rstrip("\n") + "\n", encoding="utf-8")


def sh(cmd: list[str], cwd: Path, timeout: int = 1800, env: dict | None = None) -> tuple[int, str]:
    e = dict(os.environ)
    e["PATH"] = ":".join([e.get("PATH", ""), "/opt/homebrew/bin", "/usr/local/bin"])
    if env:
        e.update(env)
    try:
        r = subprocess.run(cmd, cwd=str(cwd), capture_output=True, text=True, timeout=timeout, env=e)
    except subprocess.TimeoutExpired:
        return 124, f"timed out ({timeout} s): {' '.join(cmd)}"
    except OSError as exc:
        return 127, f"cannot run: {' '.join(cmd)}: {exc}"
    return r.returncode, (r.stdout or "") + (r.stderr or "")


def tail(text: str, n: int = 12) -> str:
    return "\n".join([ln for ln in text.splitlines() if ln.strip()][-n:])


def repo_of(proj: Path) -> Path:
    kit = (jread(proj / "project.json", {}) or {}).get("kit") or ""
    p = Path(kit).parent if kit.endswith("kit") else REPO
    return p if (p / "tools").is_dir() else REPO


def film_id(proj: Path) -> str:
    return str((jread(proj / "meta.json", {}) or {}).get("id") or proj.name)


def duration(video: Path) -> float:
    rc, out = sh(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(video)], video.parent, 60)
    try:
        return round(float(out.strip().splitlines()[0]), 2)
    except (ValueError, IndexError):
        return 0.0


def loudness(video: Path) -> tuple[str, str]:
    rc, out = sh(["ffmpeg", "-hide_banner", "-nostats", "-i", str(video), "-map", "0:a:0?", "-af", "ebur128=peak=true",
                  "-f", "null", "-"], video.parent, 600)
    i = re.findall(r"I:\s+(-?[\d.]+) LUFS", out)
    tp = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", out)
    return (i[-1] if i else "—"), (tp[-1] if tp else "—")


def checks_summary(proj: Path) -> tuple[int, int, str]:
    """node --test checks/: (passed, failed, last lines); (0, 0, '') when there are no checks."""
    if not (proj / "checks").is_dir() or not any((proj / "checks").rglob("*.test.mjs")):
        return 0, 0, ""
    files = sorted(str(f.relative_to(proj)) for f in (proj / "checks").rglob("*.test.mjs"))  # Node 24's --test does not accept a directory
    rc, out = sh(["node", "--test", *files], proj, 900)
    p = re.findall(r"^(?:#|ℹ) pass (\d+)", out, re.M)
    f = re.findall(r"^(?:#|ℹ) fail (\d+)", out, re.M)
    return (int(p[-1]) if p else 0), (int(f[-1]) if f else (0 if rc == 0 else 1)), tail(out, 8)


def vsheets(proj: Path, video: Path, prefix: str, phone: bool = False, cuts: bool = True) -> list[str]:
    """By marks (every 2.5 s if there are no marks) and by cuts (not with cuts=False), optionally phone size; copies into docs/sheets/<prefix>-*.jpg and returns the relative paths."""
    repo = repo_of(proj)
    out_dir = proj / "build" / "tmp" / f"{prefix}-sheets"
    shutil.rmtree(out_dir, ignore_errors=True)
    modes = [["--marks", "tools/marks.json"] if (proj / "tools/marks.json").is_file() else ["--every", "2.5"]] + ([["--cuts"]] if cuts else [])
    if phone:
        modes.append((["--marks", "tools/marks.json"] if (proj / "tools/marks.json").is_file() else ["--every", "2.5"]) + ["--phone"])
    for m in modes:
        sh([sys.executable, str(repo / "tools/vsheet.py"), str(video), *m, "--out", str(out_dir)], proj, 900)
    made = []
    (proj / "docs/sheets").mkdir(parents=True, exist_ok=True)
    for f in sorted(out_dir.glob("*.jpg")):
        dst = proj / "docs/sheets" / f"{prefix}-{f.name}"
        shutil.copyfile(f, dst)
        made.append(str(dst.relative_to(proj)))
    return made


def wave(proj: Path, audio: Path, out_png: Path) -> str:
    if not audio.is_file():
        return ""
    repo = repo_of(proj)
    rc, out = sh(["node", str(repo / "checks/wave.mjs"), str(audio), "--project", str(proj), "--out", str(out_png)], proj, 600)
    if out_png.is_file():
        return str(out_png.relative_to(proj))
    pngs = sorted(audio.parent.glob(audio.stem + "*wave*.png"), key=lambda p: p.stat().st_mtime)
    if pngs:
        shutil.copyfile(pngs[-1], out_png)
        return str(out_png.relative_to(proj))
    return ""


def newest(proj: Path, words: tuple[str, ...]) -> Path | None:
    vids = [v for v in (proj / "renders").glob("*.mp4") if any(w in v.name for w in words)] if (proj / "renders").is_dir() else []
    return max(vids, key=lambda v: v.stat().st_mtime) if vids else None


def ensure_kit(proj: Path) -> str:
    """HyperFrames-native film: install the component library kit/hf into the project's assets/hf/ (use.py; safe to re-run). Only the tool installs the library and commits it to the run branch;
    the motion lanes do not install it themselves (files they install are outside their writable scope, never merge, and assets/hf/ would be a 404 at render time)."""
    pj = jread(proj / "project.json", {}) or {}
    if pj.get("engine") != "hyperframes":
        return ""
    use = repo_of(proj) / "kit/hf/use.py"
    if not use.is_file():
        return "no kit/hf/use.py"
    rc, o = sh([sys.executable, str(use), str(proj)], proj, 300)
    return "component library installed into assets/hf/" if rc == 0 else f"component library not installed: {tail(o, 3)}"


def render(proj: Path, quality: str, out: Path, variant: str | None = None, aspect: str | None = None) -> tuple[bool, str]:
    """HyperFrames render (both engines use it to make the film); the canvas engine first writes the kit and timeline into index.html; if tools/inject_data.py exists,
    it first writes marks, on-screen text, version and aspect ratio (without variant and aspect = original wording, project aspect ratio); the font subset is fetched after it (it must include the characters of content.json)."""
    log = []
    kit = ensure_kit(proj)
    if kit:
        log.append(kit)
    data_env = {"VDLC_VARIANT": variant or "", "VDLC_ASPECT": aspect or ""}
    canvas = (jread(proj / "project.json", {}) or {}).get("engine") != "hyperframes"  # inject.py only knows the KIT marker of the canvas template
    for tool in (("tools/inject.py",) if canvas else ()) + ("tools/inject_data.py", "tools/fetch_fonts.py"):
        if (proj / tool).is_file():
            rc, o = sh([sys.executable, tool], proj, 600, env=data_env if tool.endswith("inject_data.py") else None)
            log.append(f"{tool}: {rc}" + (f" ({tail(o, 3)})" if rc != 0 or tool.endswith("inject_data.py") else ""))
            if rc != 0 and tool.endswith("inject_data.py"):
                return False, "\n".join(log)
    rc, o = sh(["npm", "run", "render", "--", "--quality", quality, "-o", str(out.relative_to(proj)), "--quiet"], proj, 3600)
    log.append(tail(o, 10))
    ok = rc == 0 and out.is_file()
    mixf = proj / "assets/mix.wav"
    if ok and mixf.is_file():  # a HyperFrames-native composition without <audio> gives a silent film: mux the mix in (video stream copied as is)
        rc2, streams = sh(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", str(out)], proj, 60)
        if not streams.strip():
            tmp = out.with_name(out.stem + ".mux.mp4")
            vd = duration(out)  # the film is as long as the picture: pad short audio with silence, never cut the picture
            rc3, o3 = sh(["ffmpeg", "-v", "error", "-y", "-i", str(out), "-i", str(mixf), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                          "-af", "apad", "-c:a", "aac", "-b:a", "192k", "-t", str(vd), "-movflags", "+faststart", str(tmp)], proj, 600)
            if rc3 == 0 and tmp.is_file():
                tmp.replace(out)
                log.append("muxed in assets/mix.wav (the composition has no <audio>)")
            else:
                log.append("muxing the audio failed: " + tail(o3, 3))
    return ok, "\n".join(log)


def mix(proj: Path) -> str:
    """Score and sound effects: use the new engine's SFX sheet if there is one, otherwise the old make_audio.py; the result goes to assets/mix.wav."""
    py = str(proj / ".venv/bin/python") if (proj / ".venv/bin/python").exists() else sys.executable
    if (proj / "tools/sound.py").is_file() and (proj / "tools/make_sound.py").is_file():
        m = re.search(r'^OUT\s*=\s*["\']([^"\']+)["\']', (proj / "tools/sound.py").read_text(encoding="utf-8"), re.M)
        raw = m.group(1) if m else "assets/mix_raw.wav"  # the output path the SFX sheet writes itself (the template uses assets/mix_raw.wav)
        rc, o = sh([py, "tools/make_sound.py"], proj, 1200)
        if rc == 0 and (proj / raw).is_file():
            (proj / "assets").mkdir(exist_ok=True)
            sh(["ffmpeg", "-v", "error", "-y", "-i", raw, "-ar", "48000", "-c:a", "pcm_s16le", "assets/mix.wav"], proj, 300)
            return f"tools/sound.py ({raw})"
        return f"tools/sound.py did not run: {tail(o, 3)}"
    if (proj / "tools/make_audio.py").is_file():
        rc, o = sh([py, "tools/make_audio.py"], proj, 1200)
        if rc == 0 and (proj / "assets/mix_raw.wav").is_file():
            lufs = (jread(proj / "project.json", {}) or {}).get("loudness_lufs", -15)
            sh(["ffmpeg", "-v", "error", "-y", "-i", "assets/mix_raw.wav", "-af", f"loudnorm=I={lufs}:TP=-1.5:LRA=11",
                "-ar", "48000", "-c:a", "pcm_s16le", "assets/mix.wav"], proj, 300)
            return "tools/make_audio.py"
        return f"tools/make_audio.py did not run: {tail(o, 3)}"
    return "no score script"


def questions(proj: Path, gate: str) -> None:
    p = proj / "docs/gates" / f"{gate}-questions.json"
    if not p.exists():
        write(p, json.dumps({"questions": []}, ensure_ascii=False))


# ---------- the steps ----------

def find_chrome() -> str:
    """Path of a Chrome/Chromium for rendering, or "". macOS: the app bundles; any platform: google-chrome, google-chrome-stable, chromium, chromium-browser on PATH."""
    if sys.platform == "darwin":
        for app in ("Google Chrome", "Chromium"):
            for base in ("/Applications", str(Path.home() / "Applications")):
                exe = Path(base) / f"{app}.app/Contents/MacOS/{app}"
                if os.access(exe, os.X_OK):
                    return str(exe)
    path = ":".join([os.environ.get("PATH", ""), "/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/snap/bin"])
    for name in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser"):
        found = shutil.which(name, path=path)
        if found:
            return found
    return ""


def step_prep(proj: Path) -> int:
    repo = repo_of(proj)
    rows = []
    for name, cmd in (("ffmpeg", ["ffmpeg", "-version"]), ("Node", ["node", "--version"]), ("Chrome", None)):
        if cmd is None:  # Chrome: macOS app paths, else the usual command names on PATH (Linux)
            chrome = find_chrome()
            rc, o = (0, chrome) if chrome else (1, "")
        else:
            rc, o = sh(cmd, proj, 60)
        rows.append(f"| {name} | {'yes' if rc == 0 else '**missing**'} | {(o.splitlines() or [''])[0][:60]} |")
    dprov = (jread(repo_of(proj) / "knowledge/voice-default.json", {}) or {}).get("provider") or "polly"
    if dprov == "volc":
        volc = Path.home() / ".volc_tts_env"
        rows.append(f"| Voiceover: Doubao (Volcano Engine) TTS credentials `~/.volc_tts_env` | {'yes' if volc.exists() else '**missing** (films with narration cannot get a voiceover)'} | |")
    elif dprov == "edge":
        rc_, _o = sh([sys.executable, "-c", "import edge_tts"], proj, 30)
        rows.append(f"| Voiceover: edge-tts | {'yes' if rc_ == 0 else '**not installed** (pip install --user edge-tts)'} | online service, the text is sent out |")
    else:
        rc_, _o = sh([sys.executable, "-c", "import boto3; boto3.client('polly', region_name='us-east-1')"], proj, 30)
        rows.append(f"| Voiceover: Amazon Polly (boto3 and AWS credentials) | {'yes' if rc_ == 0 else '**boto3 not installed**'} | credentials come from the default AWS chain, permission polly:SynthesizeSpeech |")
    free = shutil.disk_usage(str(proj)).free / 1e9
    rows.append(f"| Free disk space | {free:.1f} GB | {'below 3 GB: stop before rendering and tell the person' if free < 3 else ''} |")
    kit_ok = (repo / "kit").is_dir() and (repo / "assets").is_dir()
    rows.append(f"| kit and assets in project.json | {'point to real directories' if kit_ok else '**wrong**'} | `{repo}` |")
    rc, o = sh([sys.executable, str(repo / "tools/capabilities.py"), "--json"], proj, 120)
    cap = {}
    try:
        cap = json.loads(o)
    except ValueError:
        pass
    lv = {}
    for r in cap.get("rows", []):
        lv.setdefault(r["level"], []).append(f"`{r['form']}`")
    write(proj / "docs/0-prep.md", "\n".join([
        "# 0 Preparation (generated by the tool node)", "", f"Generated {NOW()} by `tools/steps.py prep`.", "", "## Environment", "", "| Item | Status | Note |", "|---|---|---|", *rows, "",
        "## Capability snapshot (summary; full text in `knowledge/capabilities.md` of the repo)", "",
        *[f"- {k}: {', '.join(v)}" for k, v in lv.items()], "",
        "When the Director proposes routes in 1.2 and writes feasibility, the full text decides: a form that needs a module added must say what is missing and which module it attaches to.",
    ]))
    # ---- measured time and credits: knowledge/run-stats.json generated by tools/runstats.py, quoted by the Director's 1.2 feasibility table ----
    try:
        import importlib.util
        spec = importlib.util.spec_from_file_location("runstats", HERE / "runstats.py")
        runstats = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(runstats)
        extra = runstats.prep_section(repo)
    except Exception as exc:  # noqa: BLE001 - unreadable statistics do not block preparation
        extra = ["", "## Measured time and credits", "", f"Cannot read the run statistics (`tools/runstats.py`): {exc}"]
    doc = proj / "docs/0-prep.md"
    write(doc, doc.read_text(encoding="utf-8") + "\n".join(extra))
    # ---- end of measured time and credits ----
    apply_settings(proj, repo)
    bad = [r for r in rows if "**" in r and "TTS" not in r]
    print(f"environment: {len(rows)} items, {len(bad)} not OK")
    return 1 if not kit_ok else 0


ASPECT_SIZE = {"16:9": [1920, 1080], "9:16": [1080, 1920], "1:1": [1080, 1080]}


def apply_settings(proj: Path, repo: Path) -> None:
    """The "[Production settings]{json}" at the end of the README request (the form of the app's new-run dialog) is written to project.json, and docs/style.md is written from the chosen style.
    No settings: nothing is changed; with style "Director's choice" (no style written) docs/style.md is not written and the Director picks one in Pick the story."""
    readme = proj / "README.md"
    m = re.search(r"\[Production settings\](\{.*\})", readme.read_text(encoding="utf-8") if readme.is_file() else "")
    try:
        st = json.loads(m.group(1)) if m else {}  # without settings the preferences still have to be picked (global preferences always apply)
    except ValueError:
        st = {}
    pj = jread(proj / "project.json", {}) or {}
    cat = jread(repo / "knowledge/styles.json", {}) or {}
    style = next((x for x in cat.get("styles", []) if x.get("id") == st.get("style")), None)
    lines = ["# Production settings (chosen by the person when creating the run; these decide)", ""]
    if style:
        pj["world"], pj["style"] = style["world"], style["id"]
        v = dict(style.get("voice") or {})
        lines += [f"- Style: **{style['name']}** (sample film `{style['sample']}`, viewable in the sample library of the repo)", f"  - Feel: {style['feel']}", f"  - Pace: {style['pace']}", f"  - Look: {style['look']}", f"  - Sound: {style['sound']}"]
    else:
        lines.append("- Style: none chosen; the Director decides from the story and says so in the Pick the story note")
        v = {}
    if st.get("aspect"):
        pj["size"] = ASPECT_SIZE[st["aspect"]]
        lines.append(f"- Aspect ratio: {st['aspect']} ({pj['size'][0]}x{pj['size'][1]})")
    if st.get("duration_cap_s"):
        pj["duration_cap_s"] = st["duration_cap_s"]
        lines.append(f"- Duration cap: {st['duration_cap_s']} s (narration plus end card must not exceed it)")
        if st["duration_cap_s"] > 180:
            lines.append("  - ⚠ Films over 3 minutes have not been tested; the scene lanes and rendering will take a long time. Plan 4-6 scenes per minute with at most 4 scene lanes; the Director should write sharper scenes, not more of them."
                         + (" Over 5 minutes, split the film by chapter into several parts (each under 3 minutes) and make them separately; there is no automatic concatenation yet." if st["duration_cap_s"] > 300 else ""))
    pj["narration"] = bool(st.get("narration", True))
    lines.append(f"- Narration: {'yes (default)' if pj['narration'] else 'none, told through picture, text and sound'}")
    # ---- Voiceover: provider and voice. Default Amazon Polly; if another one was chosen on this machine (knowledge/voice-default.json, written by setup.sh) that one is used; what the form chose wins ----
    dflt = jread(repo / "knowledge/voice-default.json", {}) or {}
    prov = st.get("voice_provider") or (dflt.get("provider") if dflt.get("provider") in ("polly", "volc", "edge") else "polly")
    catp = next((q for q in cat.get("providers", []) if q.get("id") == prov), {})
    chosen = st.get("speaker") if any(q.get("speaker") == st.get("speaker") for q in catp.get("voices", [])) else None
    style_voice = (style.get("voice") or {}) if style else {}
    style_ok = any(q.get("speaker") == style_voice.get("speaker") for q in catp.get("voices", []))  # the style's voice only counts if this provider has it
    speaker = chosen or (style_voice.get("speaker") if style_ok else None) or catp.get("default_speaker")
    v = {"provider": prov, "speaker": speaker}
    if style_ok and not chosen and style_voice.get("rate") is not None:
        v["rate"] = style_voice["rate"]
    if prov == "polly" and dflt.get("region"):
        v["region"] = dflt["region"]
    if pj["narration"]:
        pj["voice"] = v
        name = catp.get("name") or prov
        note = {"polly": "no tone instructions (acts); tone comes from punctuation and gap; have a person listen to the narration before sharing the film", "volc": "supports one tone instruction (acts) per act", "edge": "no tone instructions (acts)"}.get(prov, "")
        lines.append(f"- Voiceover: {name} / `{speaker}`" + (f", speaking rate {v['rate']}" if "rate" in v else "") + f" (when writing `tools/script.json` use `provider: {prov}`, `speaker: {speaker}`; {note})")
    pj["ai_visuals"] = bool(st.get("ai_visuals", False))
    purpose = st.get("purpose")
    if purpose:
        pj["purpose"] = purpose
    prefs = _prefs()
    base = repo / "knowledge/preferences"
    cards = prefs.select(purpose, pj.get("style"), base)
    if cards:
        write(proj / "docs/preferences.md", prefs.render_for_agents(cards, purpose, pj.get("style")))
        write(proj / "docs/preferences-applied.json", json.dumps({"purpose": purpose, "style": pj.get("style"), "ids": [c["id"] for c in cards]}, ensure_ascii=False))
        lines.append(f"- Preferences: {len(cards)} preferences you gave before are applied, see `docs/preferences.md` (read it first and follow it)")
    if purpose:
        lines.insert(2, f"- Purpose: {prefs.PURPOSES.get(purpose, purpose)}")
    lines.append(f"- AI-generated visuals: {'allowed (Bedrock, few and slow)' if pj['ai_visuals'] else 'not used, everything is made in code'}")
    write(proj / "project.json", json.dumps(pj, ensure_ascii=False, indent=2))
    write(proj / "docs/style.md", "\n".join(lines) + "\n")
    print("production settings written to project.json and docs/style.md")


def first_lines(p: Path, n: int = 8) -> list[str]:
    if not p.is_file():
        return []
    out = []
    for ln in p.read_text(encoding="utf-8").splitlines():
        s = ln.strip()
        if not s or s.startswith(("#", "---", "|---", "title:", "date:", "lastmod:", "tags:", "status:")):
            continue
        out.append(ln)
        if len(out) >= n:
            break
    return out


def core_lines(p: Path) -> list[str]:
    """The body of the section of 1.3 whose heading contains "core sentence" (preferring one that also contains "final"; case-insensitive); without such a section, the first few lines."""
    if not p.is_file():
        return []
    text = p.read_text(encoding="utf-8")
    secs = re.split(r"^(#{2,3} .*)$", text, flags=re.M)
    best = None
    for i in range(1, len(secs) - 1, 2):
        if "core sentence" in secs[i].lower() and (best is None or "final" in secs[i].lower()):
            best = secs[i + 1]
    if best is None:
        return first_lines(p, 4)
    return [ln for ln in best.strip().splitlines() if ln.strip()][:6]


def step_bible(proj: Path) -> int:
    repo = repo_of(proj)
    pj = jread(proj / "project.json", {}) or {}
    form, world = pj.get("form", ""), pj.get("world", "")
    rc, o = sh([sys.executable, str(repo / "tools/capabilities.py"), "--json"], proj, 120)
    try:
        cap = next((r for r in json.loads(o)["rows"] if r["form"] == form), {})
    except (ValueError, KeyError):
        cap = {}
    readme = (repo / "knowledge/recipes/README.md").read_text(encoding="utf-8") if (repo / "knowledge/recipes/README.md").exists() else ""
    m = re.search(rf"^\|\s*[ABCD]\s*\|\s*{re.escape(form)}\s*\|\s*\d+\s*\|\s*(.*?)\s*\|\s*$", readme, re.M) if form else None
    cards = re.findall(r"`([a-z0-9-]+)`", m.group(1)) if m else []
    decisions = (proj / "docs/gates/decisions.md")
    dec = decisions.read_text(encoding="utf-8").strip().splitlines()[-30:] if decisions.is_file() else ["(no gate decisions yet)"]
    files = [f"`{f}`" for f in ("tools/script.json", "tools/timeline.json", "tools/marks.json", "tools/beats.json") if (proj / f).is_file()]
    write(proj / "docs/0-film-bible.md", "\n".join([
        "# Film bible (generated by the tool node; do not edit by hand)", "",
        f"Generated {NOW()}. Every role reads this page first when starting work, then the output of its direct upstream; other stage documents are read only when named here or by the upstream.", "",
        "## This film", "",
        f"- Request: see \"Request\" in `README.md`", f"- Form: `{form}` (`knowledge/forms/{form}.md` in the repo)" if form else "- Form: not decided yet",
        f"- World: `{world}` (`knowledge/worlds/{world}.md`, `kit/worlds/{world}.json`)" if world else "- World: not decided yet",
        f"- Engine: `{pj.get('engine', 'canvas')}`; visuals source: `{pj.get('visuals', 'not decided yet (decided in 2.2)')}`; duration cap {pj.get('duration_cap_s', '—')} s",
        f"- Capability snapshot: {cap.get('level', '—')}; materials needed: {'; '.join(n['name'] + ('' if n['state'] == 'have' else ' (' + n['state'] + ')') for n in cap.get('needs', [])) or 'code visuals only'}",
        "", "## One-line core (docs/1.3)", "", *(core_lines(proj / "docs/1.3-one-line-core.md") or ["(not written yet)"]),
        "", "## Chosen route (gate decisions, end of docs/gates/decisions.md)", "", "```", *dec, "```",
        "", "## Timing files", "", (", ".join(files) or "(none yet)") + ". Visuals, sound and review follow these anchors; no hard-coded seconds.",
        "", "## What to read for this film (picked by form; read nothing else)", "",
        f"- Form card: `knowledge/forms/{form}.md`" if form else "- Form card: —",
        f"- Recipe cards (specific to this form): {', '.join(f'`knowledge/recipes/{c}.md`' for c in cards) or '—'}",
        f"- Components (`kit/hf/`; pick a component before writing from scratch): {', '.join(f'`{c}`' for c in cap.get('components', [])) or '—'}; common components in `kit/hf/README.md`",
        "- Motion rules `knowledge/books/practice-motion-design.md`; sound rules `knowledge/books/practice-sound-design.md`; review rules `knowledge/books/practice-review-loop.md`",
    ]))
    print(f"wrote docs/0-film-bible.md (form {form or '—'}, {len(cards)} specific cards)")
    return 0


def step_voice(proj: Path) -> int:
    sc = jread(proj / "tools/script.json", {}) or {}
    lines = [ln for ln in sc.get("lines") or [] if (ln.get("tts") or ln.get("sub"))]
    if not lines:
        write(proj / "docs/3.1-voiceover.md", f"# 3.1 Voiceover lock (tool node)\n\n{NOW()}: `tools/script.json` has no narration or dialogue, 3.1 skipped.")
        print("no narration, skipped")
        return 0
    rc, out = sh([sys.executable, "tools/tts.py"], proj, 3600)
    tl = jread(proj / "tools/timeline.json", {}) or {}
    n = len(tl.get("lines") or [])
    end = max((float(x.get("end") or 0) for x in tl.get("lines") or []), default=0.0)
    write(proj / "docs/3.1-voiceover.md", "\n".join([
        "# 3.1 Voiceover lock (tool node)", "", f"{NOW()}: synthesized line by line from the locked script (`tools/tts.py`): {len(lines)} lines, {n} in the timeline, the last line ends at {end:.2f} s.",
        "", "```", tail(out, 10), "```"]))
    print(f"voiceover {n}/{len(lines)} lines")
    if rc != 0 or n != len(lines):
        return 1
    cap = float((jread(proj / "project.json", {}) or {}).get("duration_cap_s") or 0)
    total = end + float(sc.get("tail_s", 2.0))
    if cap and total > cap:
        chars = sum(len(str(x.get("tts") or "")) for x in lines)
        rate = chars / max(end, 1.0)  # characters per second (about 14 for English, 4.5 for Mandarin); words are estimated from it at about 5.6 characters per English word
        cut = int((total - cap + 3) * rate) + 1
        cut_words = max(1, round(cut / 5.6))
        gaps = sorted(lines, key=lambda y: -float(y.get("gap") or 0))[:3]
        print(f"✗ Narration runs {end:.1f} s, {total:.1f} s with the end card, over the cap of {cap:g} s. Measured speaking rate is about {rate:.1f} chars/s: cut about {cut} characters (about {cut_words} words in English) from the lines. Keep the gaps: the silences are what let the film breathe; shorten a gap only if it is longer than 1.5 s and is not the turn. "
              f"Longest gaps: " + ", ".join(f"line {x['id']} {x.get('gap')}" for x in gaps))
        return 1
    return 0


def recipe_exists(repo: Path, name: str) -> bool:
    name = name.strip()
    if not name:
        return True
    if name.startswith(("block:", "component:")):
        return True  # from the HyperFrames registry, cannot be checked offline: name the source in 2.5, the Motion Designer verifies it in 2.6
    if name.startswith("hf-") or (repo / "kit/hf/components" / name).is_dir():
        return (repo / "knowledge/recipes" / f"{name}.md").exists() or (repo / "kit/hf/components" / name.replace("hf-", "")).is_dir()
    if (repo / "knowledge/recipes" / f"{name}.md").exists():
        return True
    for f in ("knowledge/shots/transitions.md", "knowledge/shots/camera-moves.md"):  # transition and camera-move entries count too
        t = (repo / f).read_text(encoding="utf-8") if (repo / f).exists() else ""
        if f"`{name}`" in t:
            return True
    return False


def is_hf(proj: Path) -> bool:
    """HyperFrames-native film: engine in project.json is hyperframes, or compositions/*.html already exist."""
    pj = jread(proj / "project.json", {}) or {}
    return pj.get("engine") == "hyperframes" or any((proj / "compositions").glob("*.html"))


LANE = re.compile(r"^motion-[a-f]$")   # motion lanes: opened per shot owner, at most 6, each with 1-4 adjacent shots
LANE_MAX_SHOTS = 4
CJK = r"[㐀-鿿]"  # Mandarin on-screen text only: CJK character range, used to find hard-coded Chinese text in compositions (hard-coded English text is not detected)


def screen_len(s: str) -> int:
    """On-screen character count (the max_chars convention of content.json): whitespace and the "|" used for word splitting are removed, punctuation counts."""
    return len(re.sub(r"[\s|]", "", s))


def content_problems(proj: Path, shot_ids: set[str] | None = None) -> tuple[list[str], list[str], int]:
    """Check of tools/content.json (HyperFrames-native film): (problems, warnings, count). Rules: every text has `id`, `text` and `max_chars`; a text with a number needs a `source` found in docs/1.4-material-and-claims.md;
    no forbidden words (spec/film.json); each text names its `shot`; every id used in the compositions exists."""
    p = proj / "tools/content.json"
    if not p.is_file():
        return ["`tools/content.json` is missing: in a HyperFrames-native film every text to be read on screen is written here (the Screenwriter writes it in 1.6, the Director fills `shot` in 2.5)"], [], 0
    data = jread(p)
    if not isinstance(data, dict) or not isinstance(data.get("texts"), list):
        return ["`tools/content.json` cannot be read, or has no `texts` list"], [], 0
    texts = data["texts"]
    film = jread(proj / "spec/film.json", {}) or {}
    forbid = [w for w in film.get("forbid") or [] if isinstance(w, str) and w]
    facts_p = proj / "docs/1.4-material-and-claims.md"
    facts = facts_p.read_text(encoding="utf-8") if facts_p.is_file() else ""
    seen = set()
    for i, x in enumerate(texts):
        tid = x.get("id") if isinstance(x, dict) else None
        if not isinstance(tid, str) or not isinstance(x.get("text"), str):
            errs.append(f"`tools/content.json` entry {i + 1} has no `id` or `text`")
            continue
        if tid in seen:
            errs.append(f"`{tid}`: duplicate id")
        seen.add(tid)
        if not re.fullmatch(r"[a-z0-9][a-z0-9_-]*(\.[a-z0-9_-]+)+", tid):
            warns.append(f"`{tid}`: the id should be written as \"unit.name\" (lowercase, e.g. `u03.title`); once chosen, do not rename it")
        variants = [("", x["text"])] + [(f" (version {k})", v) for k, v in (x.get("alt") or {}).items() if isinstance(v, str)]
        mc = x.get("max_chars")
        if not isinstance(mc, int) or mc <= 0:
            errs.append(f"`{tid}`: no `max_chars` (character limit; the layout reserves space by it)")
        else:
            for tag, s in variants:
                if screen_len(s) > mc:
                    errs.append(f"`{tid}`{tag} \"{s}\" is {screen_len(s)} characters, over max_chars {mc}")
        if any(re.search(r"[0-9０-９]", s) for _, s in variants):  # digits (the full-width range is for Mandarin text)
            src = x.get("source")
            if not src:
                errs.append(f"`{tid}` \"{x['text']}\" has a number but no `source` (the number must be found in `docs/1.4-material-and-claims.md`)")
            elif not facts:
                errs.append(f"`{tid}`: source `{src}` cannot be checked, `docs/1.4-material-and-claims.md` does not exist")
            elif not re.search(r"(?<![A-Za-z0-9-])" + re.escape(str(src)) + r"(?![A-Za-z0-9])", facts):
                errs.append(f"`{tid}`: source `{src}` is not found in `docs/1.4-material-and-claims.md`")
        for tag, s in variants:
            for w in forbid:
                if w in s:
                    errs.append(f"`{tid}`{tag} \"{s}\" contains the forbidden word \"{w}\" (`forbid` in `spec/film.json`)")
        if shot_ids is not None:
            sh_id = x.get("shot")
            if not sh_id:
                errs.append(f"`{tid}`: no `shot` (the Director fills it in 2.5 from the shot list)")
            elif shot_ids and sh_id not in shot_ids:
                errs.append(f"`{tid}`: `shot` is `{sh_id}`, there is no such shot in `spec/shots.json`")
    # every id used in a composition must be in content.json; long hard-coded Chinese text inside sub-compositions only gives a warning
    files = [f for f in [proj / "index.html", *sorted((proj / "compositions").glob("*.html"))] if f.is_file()]
    for f in files:
        src = f.read_text(encoding="utf-8", errors="ignore")
        src = re.sub(r"/\*(MARKS|CONTENT|VARIANT)-BEGIN\*/.*?/\*\1-END\*/", "", src, flags=re.S)
        rel = f.relative_to(proj)
        for m in sorted(set(re.findall(r"HF\.text\(\s*[\"']([^\"']+)[\"']", src) + re.findall(r'\sdata-text="([^"]+)"', src))):
            if m not in seen:
                errs.append(f"`{rel}` uses `{m}`, which is not an id in `tools/content.json`")
        for m in sorted(set(re.findall(r"\b(?:text|id)\s*:\s*[\"']([a-z0-9][a-z0-9_-]*\.[a-z0-9_.-]+)[\"']", src))):
            if m not in seen and re.fullmatch(r"[a-z0-9][a-z0-9_-]*(\.[a-z0-9_-]+)+", m):
                warns.append(f"`{rel}` has `{m}` in a component parameter; it looks like an on-screen text id, but `tools/content.json` does not have it")
        if f.parent.name != "compositions":
            continue
        body = re.sub(r"<style\b.*?</style>|<!--.*?-->|<title>.*?</title>", "", src, flags=re.S)
        scripts = " ".join(re.findall(r"<script\b[^>]*>(.*?)</script>", body, flags=re.S))
        scripts = re.sub(r"/\*.*?\*/|//[^\n]*", "", scripts, flags=re.S)
        html_text = re.sub(r"<script\b.*?</script>", "", body, flags=re.S)
        long = [t.strip() for t in re.findall(r">([^<>]+)<", html_text) if len(re.findall(CJK, t)) >= 5]  # Mandarin on-screen text only: 5 or more CJK characters count as hard-coded text
        long += [s for pair in re.findall(r"\"([^\"\n]*)\"|'([^'\n]*)'", scripts) for s in pair if len(re.findall(CJK, s)) >= 5]
        if long:
            ex = "\" \"".join(dict.fromkeys(s[:16] for s in long))
            warns.append(f"`{rel}` hard-codes {len(long)} passage(s) of Chinese text (\"{ex[:60]}\"): take on-screen text from `tools/content.json` (`HF.text` / `data-text`)"
                         " so that text edits and versions can follow")
    return errs, warns, len(texts)


def step_check(proj: Path) -> int:
    repo = repo_of(proj)
    errs, warns = [], []
    kit = ensure_kit(proj)
    if kit.startswith(("component library not installed", "no kit")):
        errs.append(kit)
    shots = jread(proj / "spec/shots.json")
    if not isinstance(shots, list) or not shots:
        errs.append("`spec/shots.json` is missing or cannot be read")
        shots = []
    manifest = {a["id"]: a for a in (jread(repo / "assets/manifest.json", {}) or {}).get("assets", [])}
    local = {p.stem for d in ("assets/lib", "assets/gen", "assets/gen/keys", "assets/gen/look") for p in (proj / d).glob("*") if p.is_file()}
    for sh_ in shots:
        sid = sh_.get("id", "?")
        rec = str(sh_.get("recipe") or "")
        if not rec:
            errs.append(f"{sid}: no recipe card, component or block given")
        elif not recipe_exists(repo, rec):
            errs.append(f"{sid}: recipe card or component `{rec}` does not exist (neither in knowledge/recipes/ nor in kit/hf/components/)")
        for fb in sh_.get("fallback_recipes") or []:
            if not recipe_exists(repo, str(fb)):
                warns.append(f"{sid}: fallback `{fb}` does not exist")
        if not LANE.match(str(sh_.get("owner") or "")):
            errs.append(f"{sid}: owner is `{sh_.get('owner')}`; it must be one of motion-a to motion-f (one owner per motion lane; adjacent shots go to the same lane)")
        for a in sh_.get("must_show_asset") or []:
            aid = a.get("id") if isinstance(a, dict) else str(a)
            if aid and aid not in manifest and aid.split(".")[-1] not in local and aid not in local:
                errs.append(f"{sid}: the required asset `{aid}` is neither in the asset library nor in the project's assets/ (either replace it with one that exists, or attach a generated-assets module and say in 2.2 where it comes from)")
    marks = jread(proj / "tools/marks.json")
    if not isinstance(marks, dict) or not marks.get("marks"):
        errs.append("`tools/marks.json` is missing or has no marks (visuals, sound and review all follow it; it must be written in pre-production)")
    else:
        dur = float(marks.get("duration") or 0)
        bad = [m.get("name") for m in marks["marks"] if not (0 <= float(m.get("t", -1)) <= (dur or 1e9))]
        if bad:
            errs.append(f"`tools/marks.json`: these marks have a time outside 0 to the full length: {', '.join(map(str, bad))}")
    if shots and not (proj / "checks/owners.json").is_file():
        errs.append("`checks/` has not been generated yet (run `node <repo>/checks/spec2checks.mjs .`)")
    pj = jread(proj / "project.json", {}) or {}
    if not pj.get("visuals"):
        errs.append("`project.json` has no `visuals` (library / native / generated; see stage 2.2)")
    owners, order = {}, {}
    for i, s in enumerate(shots):
        owners.setdefault(s.get("owner"), []).append(s.get("id"))
        order.setdefault(s.get("owner"), []).append(i)
    for k, ids in owners.items():
        if not LANE.match(str(k or "")):
            continue
        if len(ids) > LANE_MAX_SHOTS:
            errs.append(f"`{k}` has {len(ids)} shots ({', '.join(map(str, ids))}); a motion lane takes at most {LANE_MAX_SHOTS} shots: give the later shots to the next lane")
        idx = order[k]
        if idx != list(range(idx[0], idx[0] + len(idx))):
            warns.append(f"`{k}` shots are not adjacent ({', '.join(map(str, ids))}): give adjacent shots to the same lane so that both sides of a seam are in one person's hands")
    used = sorted(k for k in owners if LANE.match(str(k or "")))
    want = [f"motion-{c}" for c in "abcdef"[:len(used)]]
    if used and used != want:
        warns.append(f"Motion lanes in use are {', '.join(f'`{k}`' for k in used)}: use them in the order motion-a, motion-b, ... without skipping letters")
    texts_n = None
    if is_hf(proj):
        ce, cw, texts_n = content_problems(proj, {str(s.get("id")) for s in shots if s.get("id")})
        errs += ce
        warns += cw
    write(proj / "docs/2.5-check.md", "\n".join([
        "# Pre-production check after 2.5 (tool node)", "", f"{NOW()}, `tools/steps.py check`. If it fails it is sent back to the Director and does not enter production.", "",
        f"Result: **{'passed' if not errs else f'failed ({len(errs)} items)'}**", "",
        "## Problems", "", *([f"- {e}" for e in errs] or ["- none"]), "", "## Warnings (not sent back)", "", *([f"- {w}" for w in warns] or ["- none"]), "",
        "## Lanes", "", *[f"- `{k}`: {', '.join(map(str, v))}" for k, v in owners.items()],
        *(["", "## On-screen text", "", f"- `tools/content.json`: {texts_n} entries (character limit, number sources, forbidden words, `shot`, ids used in the compositions)"]
          if texts_n is not None else []),
    ]))
    for e in errs:
        print("✗ " + e)
    print(f"pre-production check: {len(errs)} problems, {len(warns)} warnings")
    return 1 if errs else 0


def step_animatic(proj: Path) -> int:
    fid = film_id(proj)
    audio = mix(proj)
    out = proj / "renders" / f"{fid}-draft.mp4"
    ok, log = render(proj, "draft", out)
    if not ok:
        print("animatic did not render:\n" + log)
        return 1
    dur = duration(out)
    sheets = vsheets(proj, out, "2.7")
    wv = wave(proj, proj / "assets/mix.wav", proj / "docs/sheets/2.7-wave.png")
    p, f, ctail = checks_summary(proj)
    cap = (jread(proj / "project.json", {}) or {}).get("duration_cap_s")
    write(proj / "docs/2.7-animatic.md", "\n".join([
        "# 2.7 Animatic (tool node)", "", f"{NOW()}: `renders/{out.name}`, {dur} s long (cap {cap or '—'} s). Sound: {audio}.",
        f"Contract check: {p} passed, {f} failed (not sent back at this point; written into G2).", "", "## Contact sheets", "", *[f"- `{s}`" for s in sheets], *( [f"- Waveform comparison: `{wv}`"] if wv else []),
    ]))
    write(proj / "docs/gates/G2-greenlight.md", "\n".join([
        "# G2 Greenlight (tool node summary)", "", f"{NOW()}. Approve after watching the animatic; after approval the motion lanes build each shot in detail and the Composer locks the mix.", "",
        f"- Animatic: `renders/{out.name}` ({dur} s, cap {cap or '—'} s)", f"- Contract check: {p} passed, {f} failed",
        f"- Pre-production check: `docs/2.5-check.md`", "- Contact sheets (by marks, by cuts):", *[f"  - `{s}`" for s in sheets],
        *( [f"- Waveform comparison: `{wv}`"] if wv else []), "", "To request changes use \"Discuss\" or \"Send back\" and say which shot and which time point.",
    ]))
    questions(proj, "G2")
    print(f"animatic {dur} s, {len(sheets)} contact sheets, checks {p} passed {f} failed")
    return 0


def step_review(proj: Path) -> int:
    fid = film_id(proj)
    vid = newest(proj, ("delivery",)) or newest(proj, ("final",))
    note = "the delivery version exported by the Editor"
    if vid is None:
        mix(proj)
        vid = proj / "renders" / f"{fid}-delivery.mp4"
        ok, log = render(proj, "standard", vid)
        if not ok:
            print("delivery version did not render:\n" + log)
            return 1
        note = "standard version rendered by the tool (the Editor did not export a delivery version)"
    dur = duration(vid)
    lufs, tp = loudness(vid)
    sheets = vsheets(proj, vid, "3.7", phone=True)
    wv = wave(proj, proj / "assets/mix.wav", proj / "docs/sheets/3.7-wave.png")
    p, f, ctail = checks_summary(proj)
    marks = (jread(proj / "tools/marks.json", {}) or {}).get("marks") or []
    content = []
    if is_hf(proj):  # check the on-screen text once more: by now all sub-compositions are done, so the ids used in the compositions and hard-coded Chinese text can be checked completely (listed only, not sent back)
        ce, cw, n = content_problems(proj)
        content = ["", f"## On-screen text (`tools/content.json`, {n} entries)", "", *([f"- {e}" for e in ce] or ["- no problems"]),
                   *[f"- Warning: {w}" for w in cw]]
    write(proj / "docs/3.7-technical-check.md", "\n".join([
        "# 3.7 Technical check and review material (tool node)", "", f"{NOW()}. The Final Reviewer and the Screening look only at the encoded film and contact sheets listed here; quote time points in the report.", "",
        f"- Final film: `{vid.relative_to(proj)}` ({note}), {dur} s; overall loudness {lufs} LUFS, true peak {tp} dBTP (measured on the mp4)",
        f"- Contract check: {p} passed, {f} failed", *( [f"```\n{ctail}\n```"] if f else []),
        "- Contact sheets:", *[f"  - `{s}`" for s in sheets], *( [f"- Waveform comparison: `{wv}`"] if wv else []),
        *content,
        "", f"## Marks ({len(marks)})", "", *[f"- {m.get('t')} s: {m.get('name')}" for m in marks[:80]],
    ]))
    print(f"review material: {dur} s, {lufs} LUFS, {tp} dBTP, {len(sheets)} contact sheets, {f} failed checks")
    return 0


def step_signoff(proj: Path) -> int:
    repo = repo_of(proj)
    vid = newest(proj, ("delivery",)) or newest(proj, ("final",))
    manifest = {a["id"]: a for a in (jread(repo / "assets/manifest.json", {}) or {}).get("assets", [])}
    used = set()
    for f in [proj / "index.html", *(proj / "compositions").glob("*.html")] if (proj / "compositions").is_dir() else [proj / "index.html"]:
        if f.is_file():
            used |= set(re.findall(r'data-asset="([^"]+)"', f.read_text(encoding="utf-8", errors="ignore")))
    draft = sorted(a for a in used if a in manifest and manifest[a].get("status") != "accepted")
    p, fl, _ = checks_summary(proj)
    lufs, tp = loudness(vid) if vid else ("—", "—")
    write(proj / "docs/gates/G3-sign-off.md", "\n".join([
        "# G3 Sign-off (tool node summary)", "", f"{NOW()}. A person watches the film before sign-off; the conclusions of the final review and the screening are quoted below as they are.", "",
        f"- Delivery version: `{vid.relative_to(proj) if vid else 'none'}`, {duration(vid) if vid else '—'} s, {lufs} LUFS, {tp} dBTP",
        f"- Contract check: {p} passed, {fl} failed", f"- Review material: `docs/3.7-technical-check.md`",
        "", "## Final review (start of docs/4.1-final-review.md)", "", *(first_lines(proj / "docs/4.1-final-review.md", 10) or ["(none)"]),
        "", "## Screening (start of docs/4.2-screening.md)", "", *(first_lines(proj / "docs/4.2-screening.md", 8) or ["(no screening this time)"]),
        "", f"## Assets not yet accepted ({len(draft)}; signing means accepting delivery with draft assets, or accept them in the asset library first)", "",
        *([f"- `{a}` ({manifest[a].get('type')}, {manifest[a].get('status')})" for a in draft] or ["- none"]),
    ]))
    questions(proj, "G3")
    print(f"sign-off material: delivery version {'present' if vid else 'missing'}, {len(draft)} draft assets")
    return 0 if vid else 1


def section(p: Path, word: str, n: int = 12) -> list[str]:
    """The body (first n lines) of the section of a document whose heading contains word."""
    if not p.is_file():
        return []
    secs = re.split(r"^(#{2,3} .*)$", p.read_text(encoding="utf-8"), flags=re.M)
    for i in range(1, len(secs) - 1, 2):
        if word in secs[i]:
            return [ln for ln in secs[i + 1].strip().splitlines() if ln.strip()][:n]
    return []


def step_g1(proj: Path) -> int:
    tl = jread(proj / "tools/timeline.json", {}) or {}
    end = max((float(x.get("end") or 0) for x in tl.get("lines") or []), default=0.0)
    audio = [f for f in ("build/voice_only.wav",) if (proj / f).is_file()]
    write(proj / "docs/gates/G1-script-lock.md", "\n".join([
        "# G1 Script lock (tool node summary)", "", f"{NOW()}. After approval: the tool synthesizes the final voiceover, generates the film bible, and the Director starts pre-production.", "",
        "## One-line core", "", *(core_lines(proj / "docs/1.3-one-line-core.md") or ["(none)"]),
        "", "## Script and timing", "", "- Script: `docs/1.6-script.md`, `tools/script.json`", "- Structure: `docs/1.5-structure.md`",
        f"- Timing: `docs/1.7-timing.md`" + (f"; read-through audio `{audio[0]}`, the last line ends at {end:.2f} s" if audio else ""),
        "", "## Script review (start of docs/1.8-script-review.md)", "", *(first_lines(proj / "docs/1.8-script-review.md", 10) or ["(none)"]),
        "", "## Left by the Screenwriter for the human to decide (section \"For the human to decide\" of docs/1.6)", "", *(section(proj / "docs/1.6-script.md", "For the human to decide") or ["- none"]),
    ]))
    questions(proj, "G1")
    print("wrote docs/gates/G1-script-lock.md")
    return 0


FRAMES = {"16:9": (1920, 1080), "9:16": (1080, 1920), "1:1": (1080, 1080)}   # same as starter/tools/inject_data.py and HF.FRAMES in kit/hf
VERSION_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9-]{0,31}$")


def size_of(video: Path) -> tuple[int, int]:
    rc, out = sh(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0",
                  str(video)], video.parent, 60)
    try:
        w, h = out.strip().splitlines()[0].split(",")[:2]
        return int(w), int(h)
    except (ValueError, IndexError):
        return 0, 0


def replace_section(p: Path, heading: str, lines: list[str], title: str) -> None:
    """Replace the whole "## heading" section of a document (up to the next ##); without that section it is added at the end, without the document it is created; other sections are untouched."""
    text = p.read_text(encoding="utf-8") if p.is_file() else title + "\n"
    block = "\n".join([f"## {heading}", "", *lines]).rstrip("\n") + "\n"
    pat = re.compile(rf"^## {re.escape(heading)}[ \t]*\n.*?(?=^## |\Z)", re.M | re.S)
    if pat.search(text):
        text = pat.sub(lambda _: block + "\n", text, count=1)
    else:
        text = text.rstrip("\n") + "\n\n" + block
    write(p, text)


def step_versions(proj: Path) -> int:
    """Versions module: for each version in tools/versions.json write version and aspect ratio, render, mux the audio and make contact sheets; at the end write the composition back to the default."""
    fid = film_id(proj)
    doc, title = proj / "docs/4.3-export.md", "# 4.3 Multi-version export"
    vers = jread(proj / "tools/versions.json")
    if not isinstance(vers, list) or not vers:
        replace_section(doc, "Versions", [f"{NOW()}: there is no `tools/versions.json` (or it is empty), the versions module did not run. To export versions, the Editor writes it in 4.3"
                                      " (format in `knowledge/versions/README.md`)."], title)
        print("✗ no tools/versions.json")
        return 1
    hf = is_hf(proj)
    alts = set()
    for x in (jread(proj / "tools/content.json", {}) or {}).get("texts") or []:
        alts |= set((x.get("alt") or {}).keys()) if isinstance(x, dict) else set()
    errs, notes, plan, seen = [], [], [], set()
    for v in vers:
        v = v if isinstance(v, dict) else {}
        vid, var, asp = v.get("id"), v.get("variant"), v.get("aspect") or "16:9"
        if not isinstance(vid, str) or not VERSION_ID.match(vid):
            errs.append(f"version id `{vid}` is invalid: letters, digits and hyphens, e.g. `hookB-16x9`")
            continue
        if vid in seen:
            errs.append(f"`{vid}`: duplicate version id")
        seen.add(vid)
        if asp not in FRAMES:
            errs.append(f"`{vid}`: aspect ratio `{asp}` not recognized, only {', '.join(FRAMES)} are")
        elif asp != "16:9" and not hf:
            errs.append(f"`{vid}`: a canvas-engine film is drawn on one 1920x1080 canvas and cannot produce {asp}")
        if var is not None and not isinstance(var, str):
            errs.append(f"`{vid}`: variant must be a string (a key of alt in content.json) or null")
        elif var and var not in alts:
            notes.append(f"`{vid}`: no entry in `tools/content.json` has an alt for version `{var}`; the text of this version is the same as the original")
        plan.append((vid, var or None, asp))
    if errs:
        replace_section(doc, "Versions", [f"{NOW()}: `tools/versions.json` has problems, nothing was rendered:", "", *[f"- {e}" for e in errs]], title)
        for e in errs:
            print("✗ " + e)
        return 1
    audio = mix(proj)
    quality = os.environ.get("QUALITY") or "standard"
    rows, bad = [], []
    try:
        for vid, var, asp in plan:
            out = proj / "renders" / f"{fid}-{vid}.mp4"
            out.parent.mkdir(parents=True, exist_ok=True)
            ok, log = render(proj, quality, out, var, asp)
            if not ok:
                bad.append(f"`{vid}`: did not render: {tail(log, 4)}")
                print(f"✗ {vid} did not render")
                continue
            w, h = size_of(out)
            if (w, h) != FRAMES[asp]:
                bad.append(f"`{vid}`: rendered at {w}x{h}, not the {FRAMES[asp][0]}x{FRAMES[asp][1]} of {asp}"
                           " (data-width / data-height of the composition node were not changed; see the output of `tools/inject_data.py`)")
            sheets = vsheets(proj, out, f"4.3-{vid}", cuts=False)
            dur = duration(out)
            rows.append(f"| `{vid}` | {var or 'original wording'} | {asp} | `renders/{out.name}` | {dur} s | {w}x{h} | "
                        f"{', '.join(f'`{s}`' for s in sheets) or '—'} |")
            print(f"{vid}: {w}x{h}, {dur} s, {len(sheets)} contact sheets")
    finally:  # whether or not it worked, the composition is written back to the default (original wording, project aspect ratio)
        if (proj / "tools/inject_data.py").is_file():
            sh([sys.executable, "tools/inject_data.py"], proj, 600, env={"VDLC_VARIANT": "", "VDLC_ASPECT": ""})
    replace_section(doc, "Versions", [
        f"{NOW()}, `tools/steps.py versions` (tool node; this section is rewritten whole each time, other sections are untouched). For each entry of `tools/versions.json`: "
        f"write version and aspect ratio (`tools/inject_data.py`) -> render ({quality}) -> mux into `assets/mix.wav` -> contact sheets by marks. Sound: {audio}.", "",
        "| Version | Text | Aspect ratio | File | Duration | Resolution | Contact sheets (by marks) |", "|---|---|---|---|---|---|---|", *rows,
        *(["", "Not done:", "", *[f"- {b}" for b in bad]] if bad else []),
        *(["", "Notes:", "", *[f"- {n}" for n in notes]] if notes else []),
        "", "Vertical and square versions need a person to look at the contact sheets: is the focus in the frame, is text that must be read still at least `text_min_px` of `spec/film.json`, is any text that must be read in the top 10% or bottom 20% of a vertical frame"
        " (how: `knowledge/versions/README.md`). After rendering, the compositions in the project are written back to the default (original wording, project aspect ratio).",
    ], title)
    print(f"versions: {len(rows)}/{len(plan)} rendered")
    return 1 if bad else 0


# ---------- story-first flow (team-story.json) ----------

SCENE_STUB = """<!doctype html>
<html lang="en">
  <head><meta charset="UTF-8" /><title>__ID__ placeholder</title></head>
  <body>
    <template>
      <div id="__ID__" data-composition-id="__ID__" data-width="__W__" data-height="__H__" data-duration="__DUR__">
        <style>
          #__ID__ { position: absolute; inset: 0; overflow: hidden; font-family: var(--hf-font-sans); color: __FG__; }
          #__ID__-stub { position: absolute; left: 160px; right: 160px; top: 380px; font-size: 64px; font-weight: 700; line-height: 1.4; }
        </style>
        <div id="__ID__-stage" class="clip" data-start="0" data-duration="__DUR__" data-track-index="0" style="position:absolute; inset:0;">
          <!-- placeholder: the Scene Maker replaces this with the real picture (read the intent and visual idea of this scene in docs/scenes.json) -->
          <div id="__ID__-stub">__TEXT__</div>
        </div>
        <script>
          (function () {
            "use strict";
            var T0 = __T0__;          /* start of this scene in the full film (seconds); get the film's marks with M("name") and subtract T0 for the time within the scene */
            var DUR = __DUR__;
            var L = function (name) { return M(name) - T0; };
            var tl = gsap.timeline({ paused: true });
            tl.fromTo("#__ID__-stub", { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.out" }, 0.1);
            tl.set({}, {}, DUR);
            window.__timelines = window.__timelines || {};
            window.__timelines["__ID__"] = tl;
          })();
        </script>
      </div>
    </template>
  </body>
</html>
"""


def step_skeleton(proj: Path) -> int:
    """Story-first: after G1 (after the voiceover when there is narration) build the skeleton of the film from docs/scenes.json and tools/timeline.json:
    scene start and end (hugging the narration), index.html (host nodes, narration subtitles, background), one placeholder sub-composition per scene, and the film-wide marks tools/marks.json.
    Scene Makers draw only into the sub-composition of their own scene and do not touch index.html. Existing sub-compositions are not overwritten (safe to re-run)."""
    scenes = jread(proj / "docs/scenes.json")
    if not isinstance(scenes, list) or not scenes:
        print("✗ docs/scenes.json is missing or is not a list of scenes")
        return 1
    tl = jread(proj / "tools/timeline.json", {}) or {}
    lines = {str(x.get("id")): x for x in tl.get("lines") or []}
    pj = jread(proj / "project.json", {}) or {}
    w, h = (pj.get("size") or [1920, 1080])[:2]
    world = jread(repo_of(proj) / f"kit/worlds/{pj.get('world', 'flat-infographic')}.json", {}) or {}
    bg = str((world.get("colors") or {}).get("bg") or "#ffffff").lstrip("#")
    try:
        lum = (0.299 * int(bg[0:2], 16) + 0.587 * int(bg[2:4], 16) + 0.114 * int(bg[4:6], 16)) / 255
    except ValueError:
        lum = 1.0
    fg = "var(--hf-cream, #F7F3E8)" if lum < 0.5 else "var(--hf-ink)"  # the placeholder text color must contrast with the background (HyperFrames contrast check 3:1)
    errs, rows = [], []
    sc_lines = []
    for i, sc in enumerate(scenes):
        sid = str(sc.get("id") or "")
        if not re.fullmatch(r"[a-z][a-z0-9-]{0,11}", sid):
            errs.append(f"id \"{sid}\" of scene {i + 1} is invalid (starts with a lowercase letter; letters, digits and hyphens; at most 12 characters)")
        ls = [lines[str(x)] for x in sc.get("lines") or [] if str(x) in lines]
        if sc.get("lines") and not ls:
            errs.append(f"narration lines {sc.get('lines')} of scene {sid} are not in tools/timeline.json (run the voiceover first)")
        sc_lines.append(ls)
    if errs:
        print("\n".join("✗ " + e for e in errs))
        return 1
    script = jread(proj / "tools/script.json", {}) or {}
    last_end = max((float(x["end"]) for x in lines.values()), default=0.0)
    # end card = max(tail_s of script.json, post of the last scene with narration + the sum of dur of the scenes after it that have no narration (end card)): changing post or dur needs no matching change of tail_s
    k = max((i for i, ls in enumerate(sc_lines) if ls), default=-1)
    need = (float(scenes[k].get("post", 0.4)) + sum(float(sc.get("dur") or 3.0) for sc in scenes[k + 1:])) if k >= 0 else 0.0
    total = round(last_end + max(float(script.get("tail_s", 2.0)), need), 3) if lines else round(sum(float(sc.get("dur") or 3.0) for sc in scenes), 3)
    # Timing rules: a scene starts where the previous one ends; a scene with narration ends when its last line ends (plus post, default 0.4 s;
    # if the next scene with narration is only a short gap away, take the midpoint); a scene without narration ends before the first line of the next scene with narration starts (pre, default 0.3 s);
    # the last scene runs to the end of the film (end of the last line + tail_s of script.json).
    t = 0.0
    n = len(scenes)
    for i, sc in enumerate(scenes):
        ls = sc_lines[i]
        start = t
        if ls:
            last = max(float(x["end"]) for x in ls)
            if i + 1 >= n:
                end = total
            elif sc_lines[i + 1]:
                gap = min(float(x["start"]) for x in sc_lines[i + 1]) - last
                end = last + min(float(sc.get("post", 0.4)), max(gap * 0.5, 0.05))
            else:
                end = last + float(sc.get("post", 0.4))
        else:
            nxt_j = next((j for j in range(i + 1, n) if sc_lines[j]), None)
            if nxt_j is None:
                # no narration after this scene: it lasts its own `dur` (the last scene runs to the end of the film)
                end = total if i + 1 >= n else start + float(sc.get("dur") or 3.0)
            else:
                end = min(float(x["start"]) for x in sc_lines[nxt_j]) - float(scenes[nxt_j].get("pre", 0.3))
                end = max(end, start + 0.8)
        end = max(end, start + float(sc.get("min", 0.8)))
        rows.append({**sc, "id": str(sc["id"]), "start": round(start, 3), "end": round(end, 3), "dur": round(end - start, 3),
                     "text": " ".join(str(x.get("sub") or x.get("tts") or "") for x in ls)})
        t = end
    rows[-1]["end"], rows[-1]["dur"] = total, round(total - rows[-1]["start"], 3)
    OV = 0.35  # cross-fade between scenes: the window of the next scene reaches OV seconds back and fades in during that time (T0 in the scene is this earlier start); scenes with "cut": true in scenes.json cut hard
    for i, r in enumerate(rows):
        ov = 0.0 if i == 0 or r.get("cut") else OV
        r["hstart"], r["ov"] = round(r["start"] - ov, 3), ov
        r["hdur"] = round(r["end"] - r["hstart"], 3)
    # film-wide marks: start and end of the scenes, start and end of each narration line (visuals, sound and review all follow them)
    marks = {}
    for r in rows:
        marks[r["id"]] = r["start"]
        marks[r["id"] + "-end"] = r["end"]
    for lid, x in lines.items():
        marks[f"L{lid}"] = round(float(x["start"]), 3)
        marks[f"L{lid}-end"] = round(float(x["end"]), 3)
    for r in rows:  # planned hit points in a scene: {"name": "stamp", "at": "L3+0.4"}; at can be L3, L3-end, S:sceneid or S:sceneid-end, optionally followed by +seconds or -seconds
        for hit in r.get("hits") or []:
            m = re.fullmatch(r"(.+?)([+-]\d+(?:\.\d+)?)?", str(hit.get("at") or ""))
            base = marks.get((m.group(1) if m else "").replace("S:", "", 1))
            if base is None:
                errs.append(f"hit point {hit.get('name')} of scene {r['id']}: at \"{hit.get('at')}\" not found (write L3, L3-end or S:sceneid, optionally followed by +0.4 or -0.6)")
            else:
                marks[f"{r['id']}.{hit['name']}"] = round(base + float(m.group(2) or 0), 3)
    if errs:
        print("\n".join("✗ " + e for e in errs))
        return 1
    if tl.get("lines"):  # the film length has one source only: the total computed by the skeleton; the old value written by the voiceover tool and the mix both follow it
        tl["duration"] = total
        (proj / "tools/timeline.json").write_text(json.dumps(tl, ensure_ascii=False, indent=1), encoding="utf-8")
    write(proj / "tools/marks.json", json.dumps({"duration": total, "marks": [{"name": k, "t": v} for k, v in marks.items()]}, ensure_ascii=False, indent=1))
    # sub-composition placeholders
    made = []
    (proj / "compositions").mkdir(exist_ok=True)
    for r in rows:
        f = proj / "compositions" / f"{r['id']}.html"
        if f.exists():  # existing sub-compositions are not overwritten; only start and duration are aligned to the current window (when a scene gets longer or shorter its data-duration must follow, otherwise the picture goes blank at the old length)
            txt = f.read_text(encoding="utf-8")
            old = re.search(r"var DUR = ([\d.]+);", txt)
            new = re.sub(r"(var T0 = )[\d.]+;", lambda m: f"{m.group(1)}{r['hstart']};", txt, count=1)
            new = re.sub(r"(var DUR = )[\d.]+;", lambda m: f"{m.group(1)}{r['hdur']};", new, count=1)
            if old:
                od = float(old.group(1))
                def fix_dur(m):
                    v = float(m.group(2))
                    if abs(v - od) < 0.011:
                        return f'{m.group(1)}{r["hdur"]}"'
                    if abs(v - (od - 0.35)) < 0.011:
                        return f'{m.group(1)}{round(r["hdur"] - 0.35, 3)}"'
                    return m.group(0)
                new = re.sub(r'(data-duration=")([\d.]+)"', fix_dur, new)
            if new != txt:
                f.write_text(new, encoding="utf-8")
        else:
            f.write_text(SCENE_STUB.replace("__ID__", r["id"]).replace("__W__", str(w)).replace("__H__", str(h)).replace("__DUR__", str(r["hdur"])).replace("__FG__", fg)
                         .replace("__T0__", str(r["hstart"])).replace("__TEXT__", r["text"] or r.get("title", r["id"])), encoding="utf-8")
            made.append(r["id"])
    # index.html: host nodes + narration subtitles
    hosts = "\n".join(
        f'      <div id="h-{r["id"]}" class="host" data-composition-id="{r["id"]}" data-composition-src="compositions/{r["id"]}.html" '
        f'data-start="{r["hstart"]}" data-duration="{r["hdur"]}" data-width="{w}" data-height="{h}" data-track-index="{i + 1}" style="z-index:{10 + i}"></div>' for i, r in enumerate(rows))
    fade_js = "\n".join(f'        tl.fromTo("#h-{r["id"]}", {{ opacity: 0 }}, {{ opacity: 1, duration: {r["ov"]}, ease: "power1.inOut" }}, {r["hstart"]});' for r in rows if r["ov"])
    disc = str(pj.get("disclaimer") or "").strip()
    disc_div = f'      <div class="disc">{disc}</div>' if disc else ""
    caps = [x for x in tl.get("lines") or [] if x.get("sub") and not x.get("nosub")]
    cap_divs = "\n".join(f'      <div class="cap" id="cap-{x["id"]}">{x["sub"]}</div>' for x in caps)
    cap_js = "\n".join(f'        tl.to("#cap-{x["id"]}", {{ opacity: 1, y: 0, duration: 0.25, ease: "power2.out" }}, {round(float(x["start"]), 3)}).to("#cap-{x["id"]}", {{ opacity: 0, duration: 0.2 }}, {round(max(float(x["end"]) - 0.1, float(x["start"]) + 0.3), 3)});' for x in caps)
    sub = (jread(repo_of(proj) / f"kit/worlds/{pj.get('world', 'flat-infographic')}.json", {}) or {}).get("subtitle") or {}
    if not sub.get("shadow"):  # the world defines no subtitle shadow: dark text gets a light glow, light text a dark shadow (a black shadow on a light background looks dirty)
        _c = str(sub.get("color", "#fff")).lstrip("#")
        _c = "".join(ch * 2 for ch in _c) if len(_c) == 3 else _c
        try:
            _lum = (int(_c[0:2], 16) * 299 + int(_c[2:4], 16) * 587 + int(_c[4:6], 16) * 114) / 1000
        except ValueError:
            _lum = 255
        sub = dict(sub, shadow="rgba(255,255,255,0.9)" if _lum < 140 else "rgba(0,0,0,0.6)")
    html = f"""<!doctype html>
<html lang="en" data-resolution="landscape">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={w}, height={h}" />
    <title>{pj.get('title') or film_id(proj)}</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
    <link rel="stylesheet" href="assets/hf/world.css" />
    <link rel="stylesheet" href="assets/hf/hf.css" />
    <script src="assets/hf/world.js"></script>
    <script src="assets/hf/hf.js"></script>
    <script>
      window.MARKS = /*MARKS-BEGIN*/{{}}/*MARKS-END*/;
      window.CONTENT = /*CONTENT-BEGIN*/{{}}/*CONTENT-END*/;
      window.VARIANT = /*VARIANT-BEGIN*/null/*VARIANT-END*/;
      window.M = function (name) {{ var v = window.MARKS[name]; if (v === undefined) throw new Error("No such mark: " + name); return v; }};
    </script>
    <style>
      /*FONTS-BEGIN*/
      /*FONTS-END*/
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ width: {w}px; height: {h}px; overflow: hidden; background: var(--hf-bg); }}
      #vroot {{ position: relative; width: {w}px; height: {h}px; overflow: hidden; background: var(--hf-bg); font-family: var(--hf-font-sans); color: var(--hf-ink); }}
      .host {{ position: absolute; left: 0; top: 0; width: {w}px; height: {h}px; }}
      .disc {{ position: absolute; right: 36px; bottom: 24px; z-index: 210; font-size: 26px; font-weight: 500; color: {sub.get('color', '#fff')}; opacity: .55; text-shadow: 0 1px 8px {sub.get('shadow', 'rgba(0,0,0,.6)')}; }}
      .cap {{ position: absolute; left: 140px; right: 140px; bottom: {int(h) - int(sub.get('y', 990)) - 20}px; text-align: center; z-index: 200; opacity: 0; transform: translateY(8px);
        font-size: {sub.get('size', 48)}px; font-weight: {sub.get('weight', 500)}; line-height: 1.35; color: {sub.get('color', '#fff')}; text-shadow: 0 2px 14px {sub.get('shadow', 'rgba(0,0,0,.6)')}, 0 0 2px {sub.get('shadow', 'rgba(0,0,0,.6)')}; }}
    </style>
  </head>
  <body>
    <div id="vroot" data-composition-id="main" data-start="0" data-duration="{total}" data-width="{w}" data-height="{h}">
{hosts}
{cap_divs}
{disc_div}
    </div>
    <script>
      (function () {{
        "use strict";
        var tl = gsap.timeline({{ paused: true }});
{cap_js}
{fade_js}
        tl.set({{}}, {{}}, {total});
        window.__timelines = window.__timelines || {{}};
        window.__timelines["main"] = tl;
      }})();
    </script>
  </body>
</html>
"""
    (proj / "index.html").write_text(html, encoding="utf-8")
    pj["engine"], pj["duration_s"] = "hyperframes", total
    (proj / "project.json").write_text(json.dumps(pj, ensure_ascii=False, indent=2), encoding="utf-8")
    ensure_kit(proj)
    sh([sys.executable, "tools/inject_data.py"], proj, 120)
    lanes = sorted({str(r.get("lane") or "a") for r in rows})
    print(f"skeleton: {len(rows)} scenes, total {total} s, {len(caps)} subtitles, {len(marks)} marks; {len(made)} new placeholder sub-compositions; {len(lanes)} scene lanes ({', '.join(lanes)})")
    return 0


def loudness_curve(video: Path, marks: list[dict], out_png: Path) -> str:
    """Loudness over time (momentary loudness M, one point per 0.1 s, smoothed over 0.5 s); the vertical lines are scene boundaries, used to see whether the quiet parts are really quiet."""
    from PIL import Image, ImageDraw, ImageFont
    fnt = ImageFont.load_default()
    for f in ("/System/Library/Fonts/Hiragino Sans GB.ttc", "/System/Library/Fonts/STHeiti Medium.ttc",
              "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):  # CJK-capable fonts (macOS, Linux), kept for Mandarin scene ids; Latin labels also work with the default font
        try:
            fnt = ImageFont.truetype(f, 14)
            break
        except OSError:
            continue
    rc, o = sh(["ffmpeg", "-hide_banner", "-nostats", "-loglevel", "verbose", "-i", str(video), "-map", "0:a:0?", "-af", "ebur128=peak=true:framelog=verbose", "-f", "null", "-"], video.parent, 600)
    pts = [(float(t), max(-70.0, float(m))) for t, m in re.findall(r"Parsed_ebur128.*?t:\s*([\d.]+)\s+TARGET:\S+ LUFS\s+M:\s*(-?[\d.]+)", o)]
    if not pts:
        return ""
    W, H, L, B = 1800, 260, 60, 30
    dur = max(t for t, _ in pts)
    img = Image.new("RGB", (W, H), (24, 24, 28))
    d = ImageDraw.Draw(img)
    X = lambda t: L + (W - L - 10) * t / dur  # noqa: E731
    Y = lambda v: 10 + (H - 10 - B) * (1 - (max(-60.0, min(-5.0, v)) + 60) / 55)  # noqa: E731
    for v in (-50, -40, -30, -20, -10):
        d.line((L, Y(v), W - 10, Y(v)), fill=(50, 50, 56))
        d.text((6, Y(v) - 6), f"{v}", fill=(150, 150, 156), font=fnt)
    for m in marks:
        if "." not in m["name"] and not m["name"].startswith("L") and not m["name"].endswith("-end"):
            x = X(float(m["t"]))
            d.line((x, 10, x, H - B), fill=(110, 80, 40))
            d.text((x + 3, H - B + 4), m["name"][:8], fill=(210, 170, 110), font=fnt)
    sm = []
    for i, (t, v) in enumerate(pts):
        win = [vv for tt, vv in pts if abs(tt - t) <= 0.25]
        sm.append((t, sum(win) / len(win)))
    d.line([(X(t), Y(v)) for t, v in sm], fill=(120, 200, 255), width=2)
    d.text((L, H - 18), "Momentary loudness LUFS (0.5 s smoothing), vertical lines: scene starts", fill=(150, 150, 156), font=fnt)
    img.save(out_png)
    return str(out_png)



def step_cut(proj: Path) -> int:
    """Story-first: one step makes the film. Score and sound effects (the SFX sheet if there is one) -> render standard -> mux audio -> contact sheets by narration line, cut and phone size -> measure loudness.
    Only a failed render counts as failure (log in build/tools/); whether the picture is good is judged by the Taste Critic from the contact sheets, not here."""
    fid = film_id(proj)
    audio = mix(proj)
    out = proj / "renders" / f"{fid}.mp4"
    ok, log = render(proj, "standard", out)
    if not ok:
        print("did not render:\n" + log)
        return 1
    dur = duration(out)
    lufs, tp = loudness(out)
    repo = repo_of(proj)
    shutil.rmtree(proj / "build/tmp/cut-sheets", ignore_errors=True)
    out_dir = proj / "build/tmp/cut-sheets"
    mode = ["--timeline", "tools/timeline.json"] if (proj / "tools/timeline.json").is_file() and (jread(proj / "tools/timeline.json", {}) or {}).get("lines") else ["--every", "5"]
    for m in (mode, ["--cuts"], ["--marks", "tools/marks.json", "--phone"] if (proj / "tools/marks.json").is_file() else ["--every", "6", "--phone"]):
        sh([sys.executable, str(repo / "tools/vsheet.py"), str(out), *m, "--out", str(out_dir), "--cols", "6", "--size", "320", "--per", "36"], proj, 900)
    scenes = jread(proj / "docs/scenes.json", []) or []
    mk = (jread(proj / "tools/marks.json", {}) or {}).get("marks") or []
    mt = {m["name"]: float(m["t"]) for m in mk}
    big = [round((mt[x["id"]] + mt.get(x["id"] + "-end", mt[x["id"]] + 2)) / 2, 2) for x in scenes if x.get("id") in mt]
    if big:  # one high-resolution sheet: one frame at the midpoint of each scene, 640 wide, type size readable
        sh([sys.executable, str(repo / "tools/vsheet.py"), str(out), *[str(t) for t in big], "--name", "scenes", "--out", str(out_dir), "--cols", "3", "--size", "640", "--per", "12"], proj, 900)
    sheets = []
    (proj / "docs/sheets").mkdir(parents=True, exist_ok=True)
    curve_png = loudness_curve(out, mk, proj / "docs/sheets/cut-loudness.png")
    if curve_png:
        sheets.append("docs/sheets/cut-loudness.png")
    for f in sorted(out_dir.glob("*.jpg")):
        dst = proj / "docs/sheets" / f"cut-{f.name}"
        shutil.copyfile(f, dst)
        sheets.append(str(dst.relative_to(proj)))
    cover = proj / "renders" / f"{fid}-cover.jpg"
    best, best_sz = None, -1  # cover: take 7 frames between 25% and 95%, pick the one with the most information (largest jpg) to avoid blank frames
    for k in range(7):
        t = max(1.0, min(dur - 0.5, dur * (0.25 + 0.7 * k / 6)))
        tmp = proj / "renders" / f".cover-{k}.jpg"
        sh(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.2f}", "-i", str(out), "-frames:v", "1", "-vf", "scale=960:-2", str(tmp)], proj, 60)
        if tmp.is_file() and tmp.stat().st_size > best_sz:
            best, best_sz = tmp, tmp.stat().st_size
    if best is not None:
        shutil.copyfile(best, cover)
    for k in range(7):
        (proj / "renders" / f".cover-{k}.jpg").unlink(missing_ok=True)
    rc_, head_ = sh(["git", "rev-parse", "--short", "HEAD"], proj, 30)
    write(proj / "docs/cut.md", "\n".join([
        "# Cut (tool)", "", f"{NOW()}: `{out.relative_to(proj)}`, {dur} s, {lufs} LUFS, {tp} dBTP (measured on the mp4). Sound: {audio}. Commit {head_.strip() if rc_ == 0 else '(not a git directory)'}; at render time {len((sh(['git', 'status', '--short'], proj, 30)[1]).splitlines())} files were not yet committed.", "",
        "Contact sheets (the Taste Critic looks at these):",
        "- `cut-scenes-*.jpg`: one frame at the midpoint of each scene, 640 wide, to check type size and composition; `cut-lines-*.jpg`: start and end of each narration line; `cut-cuts-*.jpg`: the moments with the largest picture change; `cut-marks-phone-*.jpg`: phone width; `cut-loudness.png`: loudness over time (to see whether the quiet parts are really quiet);",
        *[f"- `{s}`" for s in sheets]]))
    print(f"cut: {dur} s, {lufs} LUFS, {tp} dBTP, {len(sheets)} contact sheets")
    return 0



def _prefs():
    import importlib.util
    spec = importlib.util.spec_from_file_location("vdlc_prefs", HERE / "prefs.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# last cell of a docs/facts.md row: "yes" = can go on screen; "no: <reason>" / "unusable" = cannot
UNUSABLE = re.compile(r"\s*(no\b|unusable|not usable|cannot|can't)", re.I)


def facts_table(proj: Path) -> dict[str, dict]:
    """Table of docs/facts.md -> {F-n: {text, source, usable}}; usable means the last cell does not start with "no" / "unusable" / "cannot"."""
    out: dict[str, dict] = {}
    f = proj / "docs/facts.md"
    if not f.is_file():
        return out
    for ln in f.read_text(encoding="utf-8").splitlines():
        cells = [c.strip() for c in ln.strip().strip("|").split("|")]
        if len(cells) >= 4 and re.fullmatch(r"F-\d+", cells[0]):
            src = cells[2]
            out[cells[0]] = {"text": cells[1], "source": src, "usable": not UNUSABLE.match(cells[3]),
                             "sourced": bool(src) and src.lower() not in ("not retrieved", "—", "-")}
    return out


def write_metrics(proj: Path, vid: Path, lufs: str, tp: str) -> dict:
    """docs/metrics.json: read by the "final film" metric card of the board. Specs (duration, loudness, aspect ratio), fact sources (whether the F-n cited by the narration have a source and may be used),
    and what nobody has verified yet (voiceover, sound effects, core value: if nobody has listened, say so instead of treating it as good)."""
    pj = jread(proj / "project.json", {}) or {}
    script = jread(proj / "tools/script.json", {}) or {}
    scenes = jread(proj / "docs/scenes.json", []) or []
    size = pj.get("size") or [1920, 1080]
    dur = duration(vid)
    cap = pj.get("duration_cap_s")
    try:
        lv, tv = float(lufs), float(tp)
    except ValueError:
        lv = tv = None
    lines = [l for l in script.get("lines", []) if isinstance(l, dict)]
    facts = facts_table(proj)
    cited: dict[str, list[int]] = {}
    for l in lines:
        for fid in l.get("facts") or []:
            cited.setdefault(str(fid), []).append(l.get("id"))
    no_source = sorted(f for f in cited if f in facts and not facts[f]["sourced"])
    banned = sorted(f for f in cited if f in facts and not facts[f]["usable"])
    unknown = sorted(f for f in cited if f not in facts)
    narr = bool(pj.get("narration", True)) and bool(lines)
    film = {
        "duration_s": dur, "cap_s": cap, "over_cap": bool(cap and dur > cap),
        "lufs": lv, "true_peak": tv,
        "loudness_ok": lv is not None and -16.5 <= lv <= -13.5, "peak_ok": tv is not None and tv <= -1.0,
        "size": size, "aspect": (lambda g: f"{size[0] // g}:{size[1] // g}")(__import__("math").gcd(size[0], size[1])) if size else "", "scenes": len(scenes), "narration": narr,
        "voice": (pj.get("voice") or {}).get("speaker") or script.get("speaker"), "style": pj.get("style") or pj.get("world"),
    }
    fx = {"total": len(facts), "usable": sum(1 for v in facts.values() if v["usable"]), "cited": sorted(cited), "cited_n": len(cited),
          "lines_with_facts": sum(1 for l in lines if l.get("facts")), "lines": len(lines),
          "no_source": no_source, "banned": banned, "unknown": unknown,
          "ok": bool(cited) and not (no_source or banned or unknown)}
    unheard = (["Voiceover tone and pronunciation (nobody has listened)"] if narr else []) + ["Sound effects and score (nobody has listened)"]  # tone and pronunciation (abbreviations, numbers, homographs; Mandarin: polyphonic characters)
    out = {"at": NOW(), "film": film, "facts": fx, "unheard": unheard}
    write(proj / "docs/metrics.json", json.dumps(out, ensure_ascii=False, indent=1))
    return out


PARTS = {"hook": "Opening hook", "setup": "Setup / plot", "answer": "Explanation (answers the question)", "proof": "Evidence", "action": "Call to action"}
CPS_BY_LANG = {"en": 14.0, "zh": 4.5}  # rough characters per second of narration: English ~2.5 words/s (about 14 characters with spaces); Mandarin (Doubao measured 4.5-5)
CPS = CPS_BY_LANG["en"]


def step_script(proj: Path) -> int:
    """Review material for the script lines (the gate where a person approves the script lines): script lines one by one, whether each audience question is answered, how much each part takes, focus check.
    Uses only the part and answers the Director marked in docs/outline.json and tools/script.json; no guessing; where nothing is marked it says "unmarked"."""
    outline = jread(proj / "docs/outline.json", None)
    script = jread(proj / "tools/script.json", None)
    if not isinstance(outline, dict) or not isinstance(script, dict) or not script.get("lines"):
        print("docs/outline.json or the lines of tools/script.json are missing: the Director first writes the outline (audience questions) and marks part and answers on every line")
        return 1
    lines = [l for l in script["lines"] if isinstance(l, dict)]
    scenes = jread(proj / "docs/scenes.json", []) or []
    scene_of = {}
    for sc in scenes:
        for n in sc.get("lines") or []:
            scene_of[n] = sc.get("title") or sc.get("id")
    gap_default = float(script.get("gap", 0.5) or 0.5)
    cps = CPS_BY_LANG.get(str((jread(proj / "project.json", {}) or {}).get("lang", "en")), CPS)
    t, rows = 0.0, []
    for l in lines:
        n = l.get("id")
        sec = len(str(l.get("tts", ""))) / cps + float(l.get("gap", gap_default) or 0)
        rows.append({"n": n, "t0": round(t, 1), "sec": sec, "text": str(l.get("sub") or l.get("tts", "")), "part": l.get("part"),
                     "answers": [a for a in (l.get("answers") or []) if a], "facts": l.get("facts") or [], "scene": scene_of.get(n, "")})
        t += sec
    total = max(t, 0.1)
    qs = [q for q in outline.get("questions") or [] if isinstance(q, dict) and q.get("id")]
    typ = outline.get("type", "explain")
    core = str(outline.get("core") or "")
    if not core:
        m = re.search(r"##\s*1\.\s*Core value\s*\n+(.+)", (proj / "docs/brief.md").read_text(encoding="utf-8"), re.I) if (proj / "docs/brief.md").is_file() else None
        core = m.group(1).strip() if m else "(not written)"
    share: dict[str, float] = {}
    for r in rows:
        share[r["part"] or "unmarked"] = share.get(r["part"] or "unmarked", 0.0) + r["sec"]
    problems: list[str] = []
    qrows = []
    for q in qs:
        hit = [r for r in rows if q["id"] in r["answers"]]
        if hit:
            qrows.append(f"| {q['id']} | {q.get('q', '')} | from line {hit[0]['n']}, {len(hit)} lines in all | about second {hit[0]['t0']} ({round(hit[0]['t0'] / total * 100)}%) |")
        else:
            qrows.append(f"| {q['id']} | {q.get('q', '')} | **no line answers it directly** | — |")
            problems.append(f"audience question {q['id']} \"{q.get('q', '')}\" is not answered directly by any line")
    if typ == "explain":
        setup = share.get("hook", 0) + share.get("setup", 0)
        first = next((r for r in rows if r["part"] == "answer"), None)
        if setup / total > 0.25:
            problems.append(f"hook plus setup take {round(setup / total * 100)}% (for a film that explains one technology or product, at most 25% is recommended)")
        if first is None:
            problems.append("no line is marked as an explanation")
        elif first["t0"] / total > 0.30:
            problems.append(f"the first explanation line is at about second {first['t0']} ({round(first['t0'] / total * 100)}%), too late (recommended within the first 30%)")
        if share.get("proof", 0) <= 0:
            problems.append("no evidence line (number, comparison, fact)")
        if not qs:
            problems.append("no audience questions written (questions in docs/outline.json)")
    # ---- whether the key facts of the brief made it into the script lines (explainer type): the F-n in the brief's "three key facts" must be cited by some line ----
    brief = (proj / "docs/brief.md").read_text(encoding="utf-8") if (proj / "docs/brief.md").is_file() else ""
    sec = re.search(r"##\s*3\.[^\n]*\n(.*?)(?=\n##|\Z)", brief, re.S)
    key_facts = list(dict.fromkeys(re.findall(r"F-\d+", sec.group(1)))) if sec else []
    cited = {f for r in rows for f in r["facts"]}
    if typ == "explain" and key_facts:
        miss = [f for f in key_facts if f not in cited]
        if miss:
            problems.append(f"the key facts of the brief {', '.join(miss)} do not appear in the script lines (mark facts on the lines, or add a line that says it directly)")
    # ---- pronunciation reminder: words a TTS voice often misreads (acronyms, numbers, homographs); list the lines they are in and ask a person to listen ----
    # Mandarin narration only: the character list `risky` holds the polyphonic characters Doubao often misreads
    risky = "量行长重还得着省调数传率乐发觉背薄差模宁切载藏称朝处创"
    risky_en = re.compile(r"\b[A-Z]{2,}s?\b|\b\w*\d\w*\b|\b(?i:read|lead|live|wind|tear|bass|record|minute|wound|bow|row|close)\b")
    poly = []
    for r in rows:
        spoken = str(lines[rows.index(r)].get("tts", ""))
        hit = sorted({c for c in spoken if c in risky} | set(risky_en.findall(spoken)))
        if hit:
            poly.append(f"| {r['n']} | {spoken[:40]} | {', '.join(hit)} |")
    # ---- which preferences were used this time ----
    pref_txt = (proj / "docs/preferences.md").read_text(encoding="utf-8") if (proj / "docs/preferences.md").is_file() else ""
    pref_ids = re.findall(r"\*\*(P-\d{3})\*\*", pref_txt)
    unmarked = [r["n"] for r in rows if not r["part"]]
    if unmarked:
        problems.append(f"{len(unmarked)} lines have no part: lines {', '.join(str(n) for n in unmarked[:8])}")
    srows = [f"| {PARTS.get(k, k)} | {round(v)} s | {round(v / total * 100)}% |" for k, v in sorted(share.items(), key=lambda kv: -kv[1])]
    trows = [f"| {r['n']} | {r['text']} | {PARTS.get(r['part'], r['part'] or 'unmarked')} | {', '.join(r['answers']) or '—'} | {', '.join(r['facts']) or '—'} | {r['scene']} |" for r in rows]
    verdict = "✓ focus check passed" if not problems else f"⚠ focus check: {len(problems)} items failed"
    title = (jread(proj / "project.json", {}) or {}).get("title") or film_id(proj)
    write(proj / "docs/gates/G1-script-lines.md", "\n".join([
        f"# Approve the script lines: {title}", "",
        f"{NOW()}. Film type: **{'explains a technology, method or product (explainer)' if typ == 'explain' else 'driven by emotion and story (emotional)'}**; about {round(total)} s (rough estimate at {CPS} characters per second; after the voiceover the actual length counts).", "",
        "## What this film should convey", "", core, "",
        "## Questions the audience should be able to answer after watching", "", "| No. | Question | Answered in the script lines at | Time |", "|---|---|---|---|", *(qrows or ["| — | (not written) | | |"]), "",
        "## Length allocation", "", "| Part | Duration | Share |", "|---|---|---|", *srows, "",
        f"## Focus check: {verdict}", "", *([f"- ⚠ {x}" for x in problems] or ["- Every audience question has a direct answer, and the setup does not outweigh the explanation."]), "",
        "## Your preferences applied this time", "", (f"{len(pref_ids)}: {', '.join(pref_ids)} (full text in `docs/preferences.md`). If one is wrong, edit the matching card in `knowledge/preferences/` of the repo, or send back here and say which." if pref_ids else "None (the preference library has no card for this purpose and style yet)."), "",
        "## Pronunciation: please listen to these lines", "", *(["| # | Line (first 40 characters) | Words easily misread |", "|---|---|---|", *poly[:20]] if poly else ["No acronyms, numbers or common homographs in the script lines."]), "",
        "(When the voice misreads a word, write it out phonetically or spelled out in `tts` in `script.json` and keep the real text in `sub`; example: `tts` \"A W S\" for `sub` \"AWS\". Mandarin narration only: for a polyphonic character write a homophone in `tts`, e.g. 梁一梁 for 量一量.)", "",
        "## Script lines", "", "| # | Line | Part | Answers | Facts | Scene |", "|---|---|---|---|---|---|", *trows, "",
        "When done: if it is fine, click \"Approve\"; if not, click \"Send back\" and say what to change: \"more explanation / less setup / change line N to ...\". Voiceover and visuals start only after approval; changing script lines here is the cheapest."]))
    write(proj / "docs/gates/G1-questions.json", json.dumps({"questions": [{
        "id": "1", "q": "Are the focus and the script lines OK to go on with?",
        "options": [{"key": "A", "text": "Yes, go on (click \"Approve\", then voiceover and visuals follow)"},
                    {"key": "B", "text": "Change something: click \"Send back\" and write what to change (e.g. more explanation, shorter setup, line 7 becomes ...); the Story Director will follow it"}],
        "recommend": "A" if not problems else "B",
        "why": "all focus checks passed" if not problems else "; ".join(problems[:3])}]}, ensure_ascii=False, indent=1))
    print(f"script lines: {len(rows)} lines, about {round(total)} s; {verdict}")
    return 0


def collect_feedback(proj: Path) -> list[dict]:
    """Candidates for "feedback worth remembering": what the person in charge said themselves during this run: comments when sending back at a gate, comments written on approval,
    text typed in agent sessions (messages sent by the orchestrator and very short ones do not count). Quoted verbatim, not paraphrased, so the meaning cannot be recorded wrongly."""
    parts = proj.resolve().parts
    rid = parts[parts.index("runs") + 1] if "runs" in parts else ""
    out: list[dict] = []
    seen: set[str] = set()

    def add(text: str, source: str) -> None:
        t = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", text).strip()
        key = re.sub(r"\s+", "", t)
        if len(t) < 12 or key in seen:
            return
        seen.add(key)
        out.append({"key": f"C{len(out) + 1}", "text": t[:400], "source": source})

    base = Path.home() / ".kiro/crew/apps/video-builder-team/data/runs" / rid
    try:
        run = json.loads((base / "run.json").read_text(encoding="utf-8"))
        for role, note in (run.get("gate_notes") or {}).items():
            if isinstance(note, str) and note.strip():
                add(note, f"gate comment ({role})")
    except (OSError, ValueError):
        pass
    try:
        for ln in (base / "events.jsonl").read_text(encoding="utf-8").splitlines():
            e = json.loads(ln)
            if e.get("kind") == "bounce" and e.get("from") == "person" and ":" in str(e.get("text", "")):
                add(str(e["text"]).split(":", 1)[1], "what you wrote when sending back at a gate")
    except (OSError, ValueError):
        pass
    if rid:
        import glob
        for f in sorted(glob.glob(str(Path.home() / f".kiro/crew/sessions/dashboard_video-builder-team-{rid}-*.jsonl"))):
            try:
                for ln in Path(f).read_text(encoding="utf-8", errors="ignore").splitlines():
                    r = json.loads(ln)
                    c = r.get("content")
                    if r.get("role") == "user" and isinstance(c, str) and not c.startswith(("(Orchestrator)", "[video-builder-team", "[aidlc-team")):
                        add(c, "what you said in the agent session")
            except (OSError, ValueError):
                continue
    return out[:8]


def step_remember(proj: Path) -> int:
    """After the watch-the-film gate is approved: write the feedback ticked by the person in charge as preference cards (trial), then record one confirmation for each preference used in this run (two confirmations promote it to stable).
    Only what the person ticked is recorded; nothing ticked, nothing recorded. Written to knowledge/preferences/ of the repo."""
    prefs = _prefs()
    repo = repo_of(proj)
    base = repo / "knowledge/preferences"
    pj = jread(proj / "project.json", {}) or {}
    cands = {c["key"]: c for c in (jread(proj / "docs/gates/feedback-candidates.json", []) or [])}
    picked: list[str] = []
    dec = proj / "docs/gates/decisions.md"
    if dec.is_file():
        for ln in dec.read_text(encoding="utf-8").splitlines():
            if ln.startswith("- Decision 2") or "should be remembered" in ln:
                picked += re.findall(r"(?:^|[:;])\s*(C\d+)\.", ln)
    purpose = pj.get("purpose")
    target = base / (f"purpose-{purpose}.md" if purpose in prefs.PURPOSES else "unsorted.md")  # no purpose chosen: put it in "unsorted" for now, not applied automatically; you sort it and move it
    parts = proj.resolve().parts
    rid = parts[parts.index("runs") + 1] if "runs" in parts else ""
    added, dup = [], 0
    for k in dict.fromkeys(picked):
        c = cands.get(k)
        if not c:
            continue
        cid = prefs.add_card(target, c["text"], f"{prefs.today()} {rid} · {c['source']}", base)
        if cid:
            added.append((cid, c["text"]))
        else:
            dup += 1
    applied = (jread(proj / "docs/preferences-applied.json", {}) or {}).get("ids", [])
    promoted = prefs.confirm(applied, base) if applied else []
    lines = ["# Remembered (generated by the tool node)", "", f"{NOW()}.",
             f"- {len(added)} newly remembered, written to `{target.relative_to(repo)}`: " + ("; ".join(f"{a} \"{t[:30]}\"" for a, t in added) if added else "none"),
             f"- {dup} feedback items were already in the library and were not written twice.", f"- One confirmation recorded for each of the {len(applied)} preferences used this time" + (f"; promoted to stable: {', '.join(promoted)}" if promoted else "") + "."]
    write(proj / "docs/remember.md", "\n".join(lines) + "\n")
    print(f"remember: {len(added)} new, {len(applied)} confirmed, {len(promoted)} promoted to stable")
    return 0


def step_deliver(proj: Path) -> int:
    """Story-first: material for the last gate (watch the film): final film, cover, loudness, the Taste Critic's one-line verdict. A person watches and picks which one."""
    fid = film_id(proj)
    vid = proj / "renders" / f"{fid}.mp4"
    if not vid.is_file():
        print("no final film renders/" + vid.name)
        return 1
    lufs, tp = loudness(vid)
    write_metrics(proj, vid, lufs, tp)
    taste = first_lines(proj / "docs/taste.md", 12)
    title = (jread(proj / "project.json", {}) or {}).get("title") or fid
    write(proj / "docs/gates/G3-sign-off.md", "\n".join([
        f"# Watch the film: {title}", "", f"{NOW()}. Final film `renders/{vid.name}`, {duration(vid)} s, {lufs} LUFS, {tp} dBTP (measured on the mp4); cover `renders/{fid}-cover.jpg`.", "",
        "## Story (start of docs/story.md)", "", *(first_lines(proj / "docs/story.md", 8) or ["(none)"]),
        "", "## What the Taste Critic says (start of docs/taste.md)", "", *(taste or ["(none)"]),
        "", "We cannot hear the mood of the sound or the tone of the voiceover; please listen. Clicking \"Approve\" after watching keeps this version; if you are not satisfied, write down what is wrong."]))
    cands = collect_feedback(proj)
    write(proj / "docs/gates/feedback-candidates.json", json.dumps(cands, ensure_ascii=False, indent=1))
    qs = []
    if cands:
        qs.append({"id": "2", "q": "Which of the feedback you gave in this run should be remembered? Ticked items are stored in the preference library and applied automatically to the next film with the same purpose and style (stored verbatim, not paraphrased). Tick them here; they take effect after approval.",
                   "multi": True, "options": [{"key": c["key"], "text": f"{c['text'][:160]} ({c['source']})"} for c in cands],
                   "recommend": "", "why": "Not ticked, not remembered; the preference library is in knowledge/preferences/ of the repo and can be edited at any time"})
    write(proj / "docs/gates/G3-questions.json", json.dumps({"questions": qs}, ensure_ascii=False, indent=1))
    print(f"watch-the-film material: {vid.name}, {duration(vid)} s")
    return 0



STEPS = {"prep": step_prep, "bible": step_bible, "g1": step_g1, "voice": step_voice, "check": step_check, "animatic": step_animatic,
         "review": step_review, "signoff": step_signoff, "versions": step_versions,
         "skeleton": step_skeleton, "cut": step_cut, "deliver": step_deliver, "script": step_script, "remember": step_remember}


def main() -> None:
    if len(sys.argv) < 2 or sys.argv[1] not in STEPS:
        print(__doc__)
        sys.exit(2)
    proj = Path(sys.argv[2] if len(sys.argv) > 2 else ".").resolve()
    sys.exit(STEPS[sys.argv[1]](proj))


if __name__ == "__main__":
    main()
