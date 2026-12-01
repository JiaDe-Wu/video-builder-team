"""Materials the user gives when creating a run: documents, style reference images, logos, links.

Files are stored in ``<data_dir>/uploads/<run id>/``; their paths go into a paragraph at the end of the requirement, and the agents read those paths. Links are only recorded; the researcher agent reads them.
Uploads come from the user, so only allowlisted extensions are accepted, the count and size are limited, file names keep only safe characters, and the path always stays inside this directory.
"""
from __future__ import annotations

import base64
import binascii
import json
import re
from pathlib import Path
from typing import Any

from . import safefs

KINDS = {"doc": "Document", "style": "Style reference image", "logo": "Logo", "link": "Link"}
EXTS = {"doc": {".md", ".txt", ".pdf", ".docx", ".pptx", ".csv", ".json"},
        "style": {".png", ".jpg", ".jpeg", ".webp"},
        "logo": {".png", ".svg", ".jpg", ".jpeg", ".webp"}}
MAX_ITEMS = 8
MAX_BYTES = 4 * 1024 * 1024  # the request is JSON (base64) and the gateway's request-body size limit was never measured, so stay conservative
MAX_TOTAL = 12 * 1024 * 1024


class UploadError(ValueError):
    pass


def _safe(name: str) -> str:
    base = Path(name).name
    stem = re.sub(r"[^\w.一-鿿-]+", "_", Path(base).stem)[:60].strip("._") or "file"  # [ZH] \w already covers any unicode letter; the CJK range is kept so Chinese file names stay readable
    return stem + Path(base).suffix.lower()


def check(items: Any) -> list[dict[str, Any]]:
    """The items as a clean list (kind, name, bytes or url); raises UploadError with a sentence the person can act on."""
    if items is None:
        return []
    if not isinstance(items, list):
        raise UploadError("attachments must be a list")
    if len(items) > MAX_ITEMS:
        raise UploadError(f"At most {MAX_ITEMS} items")
    out, total = [], 0
    for it in items:
        if not isinstance(it, dict) or it.get("kind") not in KINDS:
            raise UploadError("The kind of an item can only be doc / style / logo / link")
        kind = it["kind"]
        if kind == "link":
            url = str(it.get("url") or "").strip()
            if not re.fullmatch(r"https?://[^\s]{4,2000}", url):
                raise UploadError(f"A link must start with http:// or https://: {url[:60]}")
            out.append({"kind": kind, "url": url})
            continue
        name = _safe(str(it.get("name") or "file"))
        if Path(name).suffix not in EXTS[kind]:
            raise UploadError(f"{KINDS[kind]} does not accept this kind of file: {name} (allowed: {', '.join(sorted(EXTS[kind]))})")
        try:
            data = base64.b64decode(str(it.get("data") or ""), validate=True)
        except (binascii.Error, ValueError):
            raise UploadError(f"Cannot read the file content: {name}")
        if not data:
            raise UploadError(f"The file is empty: {name}")
        if len(data) > MAX_BYTES:
            raise UploadError(f"The file is too large: {name} (at most {MAX_BYTES // 1024 // 1024} MB each)")
        total += len(data)
        if total > MAX_TOTAL:
            raise UploadError(f"The materials are too large together (at most {MAX_TOTAL // 1024 // 1024} MB)")
        out.append({"kind": kind, "name": name, "data": data})
    return out


def save(items: list[dict[str, Any]], root: Path, data_dir: Path | None = None) -> list[dict[str, str]]:
    """Writes the checked items under *root* (``<data_dir>/uploads/<run id>``); the saved list ({kind, path|url, name})
    is also written to inputs.json there. uploads/ is an agentReadOnlyDirs folder, and a link anywhere below *data_dir*
    on the way is refused all the same: nothing is written through it."""
    base = Path(data_dir) if data_dir is not None else root.parent
    safefs.make_dir(base, root)
    saved: list[dict[str, str]] = []
    for i, it in enumerate(items, 1):
        if it["kind"] == "link":
            saved.append({"kind": "link", "url": it["url"]})
            continue
        p = root / f"{it['kind']}-{i}-{it['name']}"
        safefs.write_bytes(base, p, it["data"])
        saved.append({"kind": it["kind"], "path": str(p), "name": it["name"]})
    safefs.write_text(base, root / "inputs.json", json.dumps(saved, ensure_ascii=False, indent=1))
    return saved


def requirement_block(saved: list[dict[str, str]]) -> str:
    """The paragraph appended to the requirement: what the person gave, where to read it, and what each is for."""
    if not saved:
        return ""
    use = {"doc": "material to digest (read it in full, extract the core value)", "style": "style reference (analyze palette, texture, rhythm)", "logo": "brand logo (use it in the film)", "link": "link to read"}
    lines = ["", "", "[Materials from the user]"]
    for s in saved:
        lines.append(f"- {KINDS[s['kind']]} ({use[s['kind']]}): {s.get('path') or s.get('url')}")
    return "\n".join(lines)
