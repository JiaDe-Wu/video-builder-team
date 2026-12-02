"""Delivery tags: what a run delivers, as the CTO view counts it: a short name, kind, size and business line.

The run's first gated role proposes them in a small JSON file (a team file role's ``"delivery"``: a path in the run
branch), the person confirms or changes them when approving that gate. Until then, or when the file is missing or wrong,
the team file's ``delivery_defaults`` stand (a team without a gate, the bugfix pair, only ever has those)."""

from __future__ import annotations

import json
import re
import zlib
from pathlib import Path
from typing import Any

from . import safefs

KINDS = ("New app", "New feature", "Fix")
SIZES = ("Small", "Medium", "Large")
LINES = ("E-commerce", "Mobile app", "CRM", "Supply chain", "Internal systems")
NAME_MAX = 20
WHY_MAX = 60
FIELDS = {"kind": KINDS, "size": SIZES, "line": LINES}
# [ZH] the Chinese values of earlier team files and runs, still accepted and turned into the English ones
LEGACY = {"新应用": "New app", "新功能": "New feature", "修复": "Fix", "小": "Small", "中": "Medium", "大": "Large",
          "电商": "E-commerce", "移动应用": "Mobile app", "客户关系管理": "CRM", "供应链": "Supply chain", "内部系统": "Internal systems"}
# who raises a business line's Issues when a run does not say (an imported run brings its own)
REPORTERS = {"E-commerce": "Operations", "Mobile app": "UX group", "CRM": "Membership operations", "Supply chain": "Supply-chain management", "Internal systems": "Administration"}


def _canon(value: Any) -> Any:
    """A tag value with a legacy Chinese value turned into its English one; anything else as it is."""
    return LEGACY.get(value, value) if isinstance(value, str) else value


def issue_id(rid: str) -> str:
    """A run's Issue number, from its id (stable, and apart from the shipped history's TY-1001…TY-2999)."""
    return f"TY-{3000 + zlib.crc32(rid.encode()) % 7000}"


def pr_number(rid: str) -> int:
    """A run's pull request number, from its id (stable, and apart from the history's #1201…#4999)."""
    return 5000 + zlib.crc32(f"{rid}:pr".encode()) % 5000


def short_name(title: str) -> str:
    """A delivery's name from a requirement's first line: up to its first colon or comma, at most NAME_MAX characters."""
    head = re.split(r"[：:，,。]", " ".join(str(title or "").split()), maxsplit=1)[0].strip()  # [ZH] also splits at Chinese punctuation
    return head[:NAME_MAX] or "Untitled delivery"


def clean(data: Any, base: dict[str, Any]) -> dict[str, Any]:
    """*base* with every valid field of *data* over it (anything else in *data* is ignored)."""
    out = dict(base)
    if not isinstance(data, dict):
        return out
    for key, allowed in FIELDS.items():
        value = _canon(data.get(key))
        if value in allowed:
            out[key] = value
    name = " ".join(str(data.get("name") or "").split())
    if name:
        out["name"] = name[:NAME_MAX]
    why = " ".join(str(data.get("why") or "").split())
    if why:
        out["why"] = why[:WHY_MAX]
    return out


def defaults(team: dict[str, Any], title: str, *, on_source: bool = False, team_dir: Path | None = None) -> dict[str, Any]:
    """The team file's ``delivery_defaults``; a run that began before teams had them takes those of the team file of the
    same name in *team_dir*; without any: a change to an existing project is a "New feature", anything else a "New app", "Medium", "Internal systems"."""
    base = {"name": short_name(title), "kind": "New feature" if on_source else "New app", "size": "Medium", "line": "Internal systems", "why": ""}
    dd = team.get("delivery_defaults")
    if not isinstance(dd, dict) and team_dir is not None and team.get("name"):
        dd = _defaults_by_name(team_dir).get(str(team["name"]))
    return clean(dd, base)


def _defaults_by_name(team_dir: Path) -> dict[str, Any]:
    """Every team file's ``delivery_defaults``, by its name (read once per change of the folder)."""
    key = (str(team_dir), max((p.lstat().st_mtime for p in team_dir.glob("team*.json")), default=0.0))
    if _by_name.get("key") != key:
        found: dict[str, Any] = {}
        for p in team_dir.glob("team*.json"):
            try:  # never through a link: a role session can write team/
                t = json.loads(safefs.read_text(team_dir, p))
            except (OSError, ValueError):
                continue
            if isinstance(t, dict) and t.get("name") and isinstance(t.get("delivery_defaults"), dict):
                found[str(t["name"])] = t["delivery_defaults"]
        _by_name.update(key=key, found=found)
    return _by_name["found"]


_by_name: dict[str, Any] = {}


def check(team: dict[str, Any]) -> None:
    """A team file's delivery settings, or a ValueError saying what is wrong."""
    dd = team.get("delivery_defaults")
    if dd is not None:
        if not isinstance(dd, dict):
            raise ValueError("team.json: delivery_defaults must be written as {kind, size, line}")
        for key, allowed in FIELDS.items():
            if key in dd and _canon(dd[key]) not in allowed:
                raise ValueError(f"team.json: delivery_defaults.{key} can only be {', '.join(allowed)}")
    for r in team.get("roles") or []:
        rel = r.get("delivery")
        if rel is None:
            continue
        if not isinstance(rel, str) or not rel.endswith(".json") or rel.startswith(("/", "~")) or ".." in rel.split("/"):
            raise ValueError(f"team.json: delivery of {r.get('key')} must be a relative path inside the run branch (.json)")
        if r.get("gate") != "human":
            raise ValueError(f"team.json: {r.get('key')} writes a delivery tag, so a human gate must follow it (gate: human)")


def label(d: dict[str, Any]) -> str:
    """One line for events and the gate: New feature · Medium · E-commerce (Double 11 appliance sale)."""
    return f"{d['kind']} · {d['size']} · {d['line']} ({d['name']})"
