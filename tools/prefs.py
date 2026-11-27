# -*- coding: utf-8 -*-
"""
Preference library: turns what the owner said in rounds of send-back, approval comments and conversations into cards; the next run picks the cards by purpose and style and the roles read them first.

  knowledge/preferences/global.md             applies to every film
  knowledge/preferences/unsorted.md           feedback ticked in runs that had no purpose chosen: parked here, **never used automatically**; after you have looked at it and confirmed its scope, move it into one of the files above
  knowledge/preferences/purpose-<purpose>.md  explain: explain a technology/method/product - brand: brand and emotion - training: training and self-study - event: events and launches
  knowledge/preferences/style-<style id>.md   one style (heartfelt narrative, upbeat and bright, ...)

Each card:
  ## P-<three digits> [Trial|Stable] <one-line requirement>
  - Requirement: the owner's own words, or one tidied sentence
  - Source: date, run number, context (gate comment / conversation / send-back)
  - Confirmed: N times
  A new card is "Trial"; once it has been used in two finished runs without being overturned, it becomes "Stable". A card enters the library only when the owner ticks it at the Watch the film gate.
  python3 tools/prefs.py list [--purpose explain] [--style heartfelt]    show the cards that would be selected
"""
from __future__ import annotations

import argparse
import re
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIR = ROOT / "knowledge/preferences"
PURPOSES = {"explain": "Explain a technology, method or product", "brand": "Brand and emotion", "training": "Training and self-study", "event": "Events and launches"}
HEAD = re.compile(r"^## (P-\d{3}) \[(Trial|Stable)\] (.+)$")


def files_for(purpose: str | None, style: str | None, base: Path = DIR) -> list[Path]:
    out = [base / "global.md"]  # unsorted.md is not here: feedback that was never sorted is not used automatically
    if purpose in PURPOSES:
        out.append(base / f"purpose-{purpose}.md")
    if style and re.fullmatch(r"[\w-]+", style):
        out.append(base / f"style-{style}.md")
    return out


def parse(path: Path) -> list[dict]:
    """The cards of one file: id, status, title, Requirement, Source, Confirmed (the lines under the heading), and the file."""
    if not path.is_file():
        return []
    cards, cur = [], None
    for ln in path.read_text(encoding="utf-8").splitlines():
        m = HEAD.match(ln)
        if m:
            cur = {"id": m.group(1), "status": m.group(2), "title": m.group(3).strip(), "text": "", "source": "", "confirmed": 0, "file": path.name}
            cards.append(cur)
        elif cur is not None:
            for key, field in (("Requirement", "text"), ("Source", "source")):
                if ln.startswith(f"- {key}:"):
                    cur[field] = ln.split(":", 1)[1].strip()
            if ln.startswith("- Confirmed:"):
                n = re.search(r"\d+", ln)
                cur["confirmed"] = int(n.group()) if n else 0
    return cards


def select(purpose: str | None, style: str | None, base: Path = DIR) -> list[dict]:
    return [c for f in files_for(purpose, style, base) for c in parse(f)]


def render_for_agents(cards: list[dict], purpose: str | None, style: str | None) -> str:
    """docs/preferences.md: what the roles read first."""
    if not cards:
        return ""
    lines = ["# The owner's preferences (picked for this run's purpose and style)", "",
             f"Purpose: {PURPOSES.get(purpose or '', 'not chosen')} · Style: {style or 'not chosen'}. These are requirements the owner raised on earlier films: **read them first and follow them**. "
             "If one conflicts with what this brief says explicitly, the brief wins, and you state the conflict in your reply; \"Trial\" cards are to be followed too, but when you are done, say in your reply whether the card helped.", ""]
    for c in cards:
        lines += [f"- **{c['id']}** ({c['status']}, confirmed {c['confirmed']} times) {c['text'] or c['title']}"]
    return "\n".join(lines) + "\n"


def next_id(base: Path = DIR) -> int:
    n = 0
    for f in base.glob("*.md"):
        for c in parse(f):
            n = max(n, int(c["id"][2:]))
    return n + 1


def add_card(path: Path, text: str, source: str, base: Path = DIR) -> str | None:
    """Appends a Trial card unless the same sentence is already in the library; returns its id (None: duplicate)."""
    key = re.sub(r"\s+", "", text)
    for f in base.glob("*.md"):
        if any(re.sub(r"\s+", "", c["text"]) == key for c in parse(f)):
            return None
    path.parent.mkdir(parents=True, exist_ok=True)
    cid = f"P-{next_id(base):03d}"
    title = text.strip().splitlines()[0][:40]
    block = f"\n## {cid} [Trial] {title}\n- Requirement: {text.strip()}\n- Source: {source}\n- Confirmed: 0 times\n"
    if not path.exists():
        path.write_text(f"---\ntitle: \"Preferences: {path.stem}\"\ntags: [video-builder, preferences]\nstatus: active\n---\n\n# {path.stem}\n" + block, encoding="utf-8")
    else:
        path.write_text(path.read_text(encoding="utf-8").rstrip("\n") + "\n" + block, encoding="utf-8")
    return cid


def confirm(ids: list[str], base: Path = DIR) -> list[str]:
    """+1 Confirmed for the cards that were used in a finished run; a Trial card with 2 confirmations becomes Stable. Returns the promoted ids."""
    promoted: list[str] = []
    for f in base.glob("*.md"):
        text = f.read_text(encoding="utf-8")
        lines, cur, changed = text.splitlines(), None, False
        for i, ln in enumerate(lines):
            m = HEAD.match(ln)
            if m:
                cur = m.group(1)
                continue
            if cur in ids and ln.startswith("- Confirmed:"):
                n = int((re.search(r"\d+", ln) or re.match(r"", "0")).group()) if re.search(r"\d+", ln) else 0
                lines[i] = f"- Confirmed: {n + 1} times"
                changed = True
                if n + 1 >= 2:
                    for j in range(i, -1, -1):
                        if HEAD.match(lines[j]):
                            if "[Trial]" in lines[j]:
                                lines[j] = lines[j].replace("[Trial]", "[Stable]", 1)
                                promoted.append(cur)
                            break
        if changed:
            f.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return promoted


def today() -> str:
    return datetime.now().strftime("%Y-%m-%d")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["list"])
    ap.add_argument("--json", action="store_true", help="JSON of all cards (all scopes), for the preferences page of the board")
    ap.add_argument("--purpose")
    ap.add_argument("--style")
    a = ap.parse_args()
    if a.json:
        import json
        allc = [c for f in sorted(DIR.glob("*.md")) for c in parse(f)]
        print(json.dumps({"cards": allc, "purposes": PURPOSES, "dir": "knowledge/preferences"}, ensure_ascii=False))
        return
    cards = select(a.purpose, a.style)
    print(render_for_agents(cards, a.purpose, a.style) or "No preference cards")


if __name__ == "__main__":
    main()
