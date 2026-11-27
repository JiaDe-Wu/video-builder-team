"""Production settings: the film parameters a person gives when creating a run (style, aspect ratio, maximum duration, narration, voiceover, whether AI-generated pictures are allowed).

After validation they are written as a paragraph ``[Production settings]{json}`` at the end of the requirement (``tools/steps.py`` looks for that marker). The app does not change the team file; the prep tool node reads the paragraph and writes it into project.json and docs/style.md.
The style list comes from the repository's ``knowledge/styles.json`` (team file ``styles_file``).
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

ASPECTS = {"16:9": [1920, 1080], "9:16": [1080, 1920], "1:1": [1080, 1080]}
PROVIDERS = {"polly", "volc", "edge"}
PURPOSES = {"explain": "explain a technology, method or product (for pre-sales, sales, product managers)", "brand": "brand and emotion", "training": "training and self-study", "event": "events and launches"}
MARK = "[Production settings]"  # protocol marker, matched by tools/steps.py: change both together


class SettingsError(ValueError):
    pass


def load(path: Path | None) -> dict[str, Any]:
    if path is None:
        return {"styles": [], "voices": [], "providers": [], "error": "the team file has no styles_file"}
    try:
        d = json.loads(Path(path).read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        return {"styles": [], "voices": [], "providers": [], "error": f"cannot read the style list: {exc}"}
    return {"styles": [s for s in d.get("styles") or [] if isinstance(s, dict) and isinstance(s.get("id"), str)],
            "voices": [v for v in d.get("voices") or [] if isinstance(v, dict)],
            "providers": [x for x in d.get("providers") or [] if isinstance(x, dict) and x.get("id") in PROVIDERS], "error": ""}


def public(cat: dict[str, Any]) -> dict[str, Any]:
    keep = ("id", "name", "feel", "pace", "look", "sound", "sample", "world")
    return {"styles": [{k: s.get(k) for k in keep} for s in cat["styles"]],
            "voices": cat["voices"], "providers": cat.get("providers", []), "aspects": list(ASPECTS), "purposes": [{"id": k, "name": v} for k, v in PURPOSES.items()], "error": cat["error"]}


def check(raw: Any, cat: dict[str, Any]) -> dict[str, Any]:
    """The settings as a clean dict (only what the person set); raises SettingsError with a sentence they can act on."""
    if raw is None:
        return {}
    if not isinstance(raw, dict):
        raise SettingsError("settings must be an object")
    out: dict[str, Any] = {}
    if raw.get("style") not in (None, "", "auto"):
        if raw["style"] not in {s["id"] for s in cat["styles"]}:
            raise SettingsError(f"No such style: {raw['style']}")
        out["style"] = raw["style"]
    if raw.get("purpose") not in (None, ""):
        if raw["purpose"] not in PURPOSES:
            raise SettingsError("The purpose can only be explain, brand, training or event")
        out["purpose"] = raw["purpose"]
    if raw.get("aspect") is not None:
        if raw["aspect"] not in ASPECTS:
            raise SettingsError("The aspect ratio can only be 16:9, 9:16 or 1:1")
        out["aspect"] = raw["aspect"]
    if raw.get("duration_cap_s") is not None:
        d = raw["duration_cap_s"]
        if isinstance(d, bool) or not isinstance(d, (int, float)) or not 15 <= d <= 600:
            raise SettingsError("The maximum duration must be between 15 and 600 seconds")
        out["duration_cap_s"] = int(d)
    for k in ("narration", "ai_visuals"):
        if raw.get(k) is not None:
            if not isinstance(raw[k], bool):
                raise SettingsError(f"{k} must be true or false")
            out[k] = raw[k]
    if raw.get("voice_provider") is not None:
        if raw["voice_provider"] not in PROVIDERS:
            raise SettingsError("The voiceover provider can only be polly, volc or edge")
        out["voice_provider"] = raw["voice_provider"]
    if raw.get("speaker") not in (None, "", "auto"):
        if not isinstance(raw["speaker"], str) or not re.fullmatch(r"[\w.-]{3,80}", raw["speaker"]):
            raise SettingsError("The voice name is not valid")
        out["speaker"] = raw["speaker"]
    return out


def requirement_block(s: dict[str, Any]) -> str:
    return f"\n\n{MARK}{json.dumps(s, ensure_ascii=False)}" if s else ""
