# -*- coding: utf-8 -*-
"""
Capability inventory: for every form, whether it can be made now and what is missing. Computed from the form cards, the recipe-card index, the component library list and the asset library register; written to knowledge/capabilities.md.
The Director reads it at 1.2 when proposing directions and judging feasibility; the G0 gate material uses it to write, for every direction, "can it be done, what is missing, which module has to be attached".

  python3 tools/capabilities.py            regenerate knowledge/capabilities.md (do not edit that file by hand)
  python3 tools/capabilities.py --json     print JSON (for the app and other tools)

Judgment rules (they live here; to change a rule, change it here):
  Verified     the form card status is "Verified" or "Has sample" (this system has made at least one film in this form)
  Can do       no sample film, but dedicated recipe cards + dedicated components >= 4 (generic components do not count), and every material this form needs has an existing source
  Needs parts  a needed material has no existing source (only an unverified module could supply it, or nothing can), or dedicated recipe cards + dedicated components < 4
Material sources come in three kinds: have (ready), module (an unverified module has to be attached, e.g. generative), none. A draft in the asset library counts as "have":
it is good enough for the animatic, but a person must accept it before sign-off (stage 3.6).

The form cards (knowledge/forms/*.md) are read through their property table; the property names and values used here are:
  Name, Group, Status (Verified | Has sample | Card only), Samples in this system (starts with "None" when there are none).
"""
from __future__ import annotations

import json
import re
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GROUPS = {"A": "Follows the person", "B": "Follows the content", "C": "Follows the interface", "D": "Follows the rhythm"}

# What materials each form needs besides code-drawn pictures. The key is the form; the values are material kinds (looked up in sources()).
NEEDS = {
    "first-person-monologue": ["voice"],
    "character-fable": ["character_stylized"],
    "dialogue-sketch": ["character_any", "voice_multi"],
    "talking-head-plus": ["presenter"],
    "concept-explainer": [],
    "scale-journey": [],
    "timeline-chronicle": ["facts"],
    "data-story": ["facts"],
    "before-after": [],
    "list-countdown": [],
    "ui-walkthrough": ["ui"],
    "screen-story": ["ui"],
    "launch-reveal": ["music"],
    "kinetic-manifesto": [],
    "beat-montage": ["music", "footage"],
    "viewer-challenge": [],
}
NEED_NAMES = {
    "voice": "Narration voiceover", "voice_multi": "Two or more voices", "character_stylized": "Characters (people or animals) for a non-realistic world",
    "character_any": "Two or more characters that can do expressions", "presenter": "A presenter (real footage or a realistic character)", "facts": "Facts and numbers with sources",
    "ui": "Product interface (real screenshots / screen recordings, or an HTML interface marked \"example\")", "music": "Licensed track or synthesized score", "footage": "Cuttable footage (screen recordings, images, clips)",
}


def read(p: Path) -> str:
    return p.read_text(encoding="utf-8") if p.exists() else ""


def load_assets() -> list[dict]:
    m = ROOT / "assets/manifest.json"
    return json.loads(read(m)).get("assets", []) if m.exists() else []


def sources(assets: list[dict]) -> dict[str, tuple[str, str]]:
    """For each material: (have / module / none, one-line note)."""
    def count(**kw):
        out = [a for a in assets if all((a.get(k) == v) if not callable(v) else v(a.get(k)) for k, v in kw.items())]
        acc = sum(1 for a in out if a.get("status") == "accepted")
        return len(out), acc
    chars, chars_acc = count(type="character")
    real = sum(1 for a in assets if a["type"] == "character" and "realistic-drama" in (a.get("worlds") or []))
    stylized = chars - real
    music, music_acc = count(type="music")
    sfx, sfx_acc = count(type="sfx")
    tts = (ROOT / "starters/video/tools/tts.py").exists()
    gen = (ROOT / "tools/gen.py").exists()
    yes = lambda c: "have" if c else "none"  # noqa: E731
    return {
        "voice": (yes(tts), "TTS (starters/video/tools/tts.py)" if tts else "no TTS tool"),
        "voice_multi": (yes(tts), "TTS with several voices (to be auditioned and chosen at G1)"),
        "character_stylized": ("have" if stylized else ("module" if gen else "none"),
                               (f"{stylized} in the asset library" if stylized else "0 in the asset library (realistic people only)")
                               + ("; generative module: produces character layers, motion done in code (tools/gen.py); no film has been completed with it; "
                                  "the 2026-11-01 shepherd fable stopped at the storyboard (precedent P-11)" if gen and not stylized else "")),
        "character_any": (yes(chars), f"{chars} in the asset library, all realistic (realistic-drama), {chars_acc} accepted"),
        "presenter": (yes(real), f"{real} realistic character portraits (asset library), no real-person footage; {chars_acc} accepted"),
        "facts": ("have", "checked item by item in 1.4 Material and claims; every item needs a source"),
        "ui": ("have", "HTML interface (marked \"example\"); real screenshots have to be collected separately"),
        "music": ("have", f"{music} tracks in the asset library ({music_acc} accepted) + sound_kit synthesized score"),
        "footage": ("none", "no footage library; it has to be collected per film"),
        "_sfx": (yes(sfx), f"{sfx} sound effects ({sfx_acc} accepted)"),
    }


def form_cards() -> dict[str, dict]:
    out = {}
    for p in sorted((ROOT / "knowledge/forms").glob("*.md")):
        if p.stem.startswith("_") or p.stem == "README":
            continue
        t = read(p)
        def prop(name):
            m = re.search(rf"^\|\s*{name}\s*\|\s*(.+?)\s*\|\s*$", t, re.M)
            return m.group(1) if m else ""
        group = (prop("Group") or "?")[:1]
        out[p.stem] = {"name": re.sub(r"\s*\([a-z-]+\)$", "", prop("Name")) or p.stem, "group": group, "status": prop("Status"),
                       "samples": prop("Samples in this system")}
    return out


def recipe_counts() -> dict[str, tuple[int, str]]:
    t = read(ROOT / "knowledge/recipes/README.md")
    out = {}
    for m in re.finditer(r"^\|\s*([ABCD])\s*\|\s*([a-z-]+)\s*\|\s*(\d+)\s*\|\s*(.*?)\s*\|\s*$", t, re.M):
        out[m.group(2)] = (int(m.group(3)), m.group(4))
    return out


def components(forms: dict[str, dict]) -> tuple[dict[str, list[str]], list[str]]:
    """Section 2 of kit/hf/README: which forms or groups the "Forms" column of each component names (dedicated); components marked "Generic" are listed separately."""
    t = read(ROOT / "kit/hf/README.md")
    m = re.search(r"^## [^\n]*component list[^\n]*\n", t, re.M | re.I)  # section "2. Component list"
    sec = t[m.end():].split("\n## ", 1)[0] if m else ""
    out = {f: [] for f in forms}
    generic: list[str] = []
    for row in sec.splitlines():
        cells = [c.strip() for c in row.strip().strip("|").split("|")]
        if len(cells) < 4 or not cells[0].startswith("`"):
            continue
        name = re.findall(r"`([a-z-]+)`", cells[0])[0]
        col = cells[3]
        hit = set()
        if col.lower().startswith("generic") or "grain generic" in col.lower():
            generic.append(name)
        for f in forms:
            if f in col:
                hit.add(f)
        for g in GROUPS:
            if f"Group {g}" in col:
                hit |= {f for f, v in forms.items() if v["group"] == g}
        for f in hit:
            if name not in generic:
                out[f].append(name)
    return out, generic


def assess() -> dict:
    forms = form_cards()
    rc = recipe_counts()
    comp, generic = components(forms)
    src = sources(load_assets())
    rows = []
    for f, v in forms.items():
        cards = rc.get(f, (0, ""))[0]
        comps = comp.get(f, [])
        needs = NEEDS.get(f, [])
        missing = [n for n in needs if src.get(n, ("none", ""))[0] != "have"]
        verified = v["status"].startswith(("Verified", "Has sample")) or (v["samples"] and not v["samples"].startswith("None"))
        if verified:
            level = "Verified"
        elif missing or cards + len(comps) < 4:
            level = "Needs parts"
        else:
            level = "Can do"
        rows.append({"form": f, "name": v["name"], "group": v["group"], "level": level, "status": v["status"],
                     "samples": v["samples"], "cards": cards, "components": comps,
                     "needs": [{"need": n, "name": NEED_NAMES.get(n, n), "state": src.get(n, ("none", ""))[0],
                                "source": src.get(n, ("none", ""))[1]} for n in needs],
                     "missing": missing})
    order = {"Verified": 0, "Can do": 1, "Needs parts": 2}
    rows.sort(key=lambda r: (r["group"], order[r["level"]], r["form"]))
    return {"at": time.strftime("%Y-%m-%d %H:%M"), "rows": rows, "generic_components": generic,
            "sources": {k: {"state": a, "note": b} for k, (a, b) in src.items()}}


def markdown(d: dict) -> str:
    rows = d["rows"]
    n = {lv: sum(1 for r in rows if r["level"] == lv) for lv in ("Verified", "Can do", "Needs parts")}
    now = time.strftime("%Y-%m-%dT%H:%M:%S+08:00")
    out = [
        "---", 'title: "Capability inventory: can each form be made now"', f"date: {now}", f"lastmod: {now}", "tags: [ai-dlc, reference]",
        "status: draft", "---", "", "# Capability inventory: can each form be made now", "",
        f"Generated by `tools/capabilities.py` at {d['at']}. **Do not edit by hand**: change the form cards, recipe cards, component library or asset library, then rerun. The judgment rules are at the top of the tool.", "",
        f"16 forms: Verified {n['Verified']}, Can do {n['Can do']}, Needs parts {n['Needs parts']}.", "",
        "When the Director proposes directions at 1.2: a \"Verified\" form needs no explanation; for a \"Can do\" form, say it is the first time and leave extra time; for a \"Needs parts\" form, say what is missing, where it will come from (which module to attach) and how much extra time it costs; a person decides at G0.", "",
        "## 1. By form", "",
        f"Generic components (usable in every form, not counted in the table below): {', '.join(d['generic_components'])}.", "",
        "| Group | Form | Judgment | Sample film | Dedicated recipe cards | Dedicated components (kit/hf) | Materials needed |", "|---|---|---|---|---|---|---|",
    ]
    for r in rows:
        smp = r["samples"] if r["samples"] and not r["samples"].startswith("None") else "None"
        smp = (smp[:60] + "…") if len(smp) > 60 else smp
        mark = {"have": "", "module": "**needs a module**: ", "none": "**missing**: "}
        needs = "; ".join(mark[x["state"]] + x["name"] for x in r["needs"]) or "code-drawn pictures only"
        out.append(f"| {r['group']} | `{r['form']}` {r['name']} | **{r['level']}** | {smp} | {r['cards']} | "
                   f"{len(r['components'])} ({', '.join(r['components']) or '—'}) | {needs} |")
    out += ["", "## 2. Material sources", "", "| Material | Available | Note |", "|---|---|---|"]
    for k, v in d["sources"].items():
        name = NEED_NAMES.get(k, "Sound effects" if k == "_sfx" else k)
        out.append(f"| {name} | {v['state'] if v['state'] == 'have' else '**' + v['state'] + '**'} | {v['note']} |")
    out += ["", "Every asset in the asset library is currently `draft`: good enough for the animatic; a person must accept them in the asset library before sign-off (stage 3.6).", ""]
    return "\n".join(out)


def main() -> None:
    d = assess()
    if "--json" in sys.argv:
        print(json.dumps(d, ensure_ascii=False, indent=1))
        return
    p = ROOT / "knowledge/capabilities.md"
    p.write_text(markdown(d), encoding="utf-8")
    n = {lv: sum(1 for r in d["rows"] if r["level"] == lv) for lv in ("Verified", "Can do", "Needs parts")}
    print(f"wrote {p.relative_to(ROOT)}: Verified {n['Verified']}, Can do {n['Can do']}, Needs parts {n['Needs parts']}")


if __name__ == "__main__":
    main()
