"""Each run on disk: ``runs/<rid>/run.json`` (its whole state, replaced atomically) and ``events.jsonl`` (appended).

Both are written together, off the event loop; events go first, so a crash in between leaves events whose ``seq``
is ahead of run.json, which ``load_all`` reconciles.
"""

from __future__ import annotations

import json
import os
import re
from pathlib import Path
from typing import Any

from . import safefs

RID_RE = re.compile(r"^r[0-9a-z]{4,24}$")


class Store:
    def __init__(self, root: Path) -> None:
        self.root = Path(root)

    def write(self, rid: str, state_text: str, event_lines: list[str]) -> None:
        """Blocking: call it in a thread."""
        if not RID_RE.match(rid):
            raise ValueError(f"bad run id {rid!r}")
        d = self.root / rid
        # runs/ is declared in agentReadOnlyDirs, and a link in place of the run's folder, its events or its state is
        # refused all the same, never written through
        if event_lines:
            safefs.write_text(self.root, d / "events.jsonl", "".join(event_lines), append=True)
        safefs.write_text(self.root, d / "run.json", state_text)

    def remove_events(self, rid: str) -> None:
        """A run's events.jsonl gone (an imported run is written again from its first event): the link, if one is there."""
        if not RID_RE.match(rid):
            raise ValueError(f"bad run id {rid!r}")
        safefs.unlink(self.root, self.root / rid / "events.jsonl")

    def load_all(self, keep: int = 200) -> list[tuple[dict[str, Any], list[dict[str, Any]]]]:
        """Every readable run with its latest *keep* events. Blocking: call it in a thread."""
        out = []
        if not self.root.is_dir():
            return out
        for d in sorted(self.root.iterdir()):
            if not RID_RE.match(d.name) or d.is_symlink() or not d.is_dir():
                continue
            try:
                state = json.loads(safefs.read_text(self.root, d / "run.json"))
            except (OSError, ValueError):
                continue
            if not isinstance(state, dict) or state.get("id") != d.name:
                continue
            events = _tail_events(d / "events.jsonl", keep)
            if events:
                state["seq"] = max(int(state.get("seq") or 0), int(events[-1].get("seq") or 0))
            out.append((state, events))
        return out


def all_events(path: Path) -> list[dict[str, Any]]:
    """Every event of a run, oldest first (a replay plays them all)."""
    try:  # <runs>/<rid>/events.jsonl, never through a link
        with safefs.open_read(path.parent.parent, path, "rb") as fh:
            lines = fh.read().decode("utf-8", "replace").splitlines()
    except OSError:
        return []
    out = []
    for line in lines:
        try:
            ev = json.loads(line)
        except ValueError:
            continue
        if isinstance(ev, dict) and "seq" in ev:
            out.append(ev)
    seen: dict[int, dict[str, Any]] = {}
    for ev in out:  # a restart may have appended an event twice: the later copy wins
        seen[int(ev["seq"])] = ev
    return [seen[k] for k in sorted(seen)]


def _tail_events(path: Path, keep: int) -> list[dict[str, Any]]:
    try:
        with safefs.open_read(path.parent.parent, path, "rb") as fh:
            fh.seek(0, os.SEEK_END)
            size = fh.tell()
            fh.seek(max(0, size - 2_000_000))
            lines = fh.read().decode("utf-8", "replace").splitlines()
    except OSError:
        return []
    events = []
    for line in lines[-keep - 1:]:
        try:
            ev = json.loads(line)
        except ValueError:
            continue  # a torn first or last line
        if isinstance(ev, dict) and "seq" in ev:
            events.append(ev)
    return events[-keep:]
