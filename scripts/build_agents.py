#!/usr/bin/env python3
"""Build the role templates Kiro Crew registers for this app: roles/agents/*.md and roles/story-agents/*.md -> agents/*.json.

    python3 scripts/build_agents.py          # rewrite agents/*.json and the "agents" list in app.json
    python3 scripts/build_agents.py --check  # change nothing; exit 1 if either is out of date

Kiro Crew copies every file named in app.json "agents" into ~/.kiro/agents/ as `video-builder-team--<name>.json` when the
app is installed or enabled, so the files here hold no placeholders and no machine paths. A role is a Kiro Crew member
`vdlc-<role>` (added by the app's Setup) whose session boots from the template `vdlc-<role>-agent`: Kiro Crew refuses a
member named like a template, hence the suffix.

Each role file is a markdown file with a small frontmatter (name, display_name, description, ...) and the role's definition as
the body. The text every role shares sits in roles/suffix-full.md (the full flow) and roles/suffix-story.md (the story-first flow).
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ROLES = ROOT / "roles"
OUT = ROOT / "agents"
TEMPLATE_SUFFIX = "-agent"
TOOLS = ["@kirocrew-core", "read", "shell", "write"]
PERMISSIONS = {"rules": [{"capability": "fs_read", "effect": "allow"}, {"capability": "fs_write", "effect": "allow"},
                         {"capability": "shell", "effect": "allow"}, {"capability": "mcp", "match": ["kirocrew-core/*"], "effect": "allow"},
                         {"capability": "skill", "effect": "allow"}]}
SOURCES = [("agents", "suffix-full.md"), ("story-agents", "suffix-story.md")]
MIN_PROMPT = 1000
VERSION_ROW = re.compile(r"^\|\s*(Version|版本)\s*\|", re.I)


def scalar(s: str):
    s = s.strip()
    if len(s) >= 2 and s[0] == s[-1] and s[0] in "\"'":
        return s[1:-1]
    if s.startswith("[") and s.endswith("]"):
        inner = s[1:-1].strip()
        return [scalar(x) for x in inner.split(",")] if inner else []
    return s


def parse_frontmatter(text: str, src: str):
    """The small YAML subset the role files use: ``key: value``, ``key: [a, b]``, ``key:`` + ``  - item`` lines and
    one level of ``key:`` + ``  sub: value`` lines. Returns (meta, body)."""
    if not text.startswith("---\n"):
        raise SystemExit(f"{src}: no frontmatter")
    end = text.find("\n---\n", 4)
    if end < 0:
        raise SystemExit(f"{src}: frontmatter has no closing ---")
    lines, body = text[4:end].split("\n"), text[end + 5:]
    meta: dict = {}
    key = None
    for n, raw in enumerate(lines, 1):
        if not raw.strip() or raw.lstrip().startswith("#"):
            continue
        if not raw.startswith(" "):
            m = re.match(r"^([A-Za-z_][\w-]*):\s*(.*)$", raw)
            if not m:
                raise SystemExit(f"{src}: frontmatter line {n} is not understood: {raw}")
            key, val = m.group(1), m.group(2)
            meta[key] = scalar(val) if val.strip() else None
            continue
        item = raw.strip()
        if item.startswith("- "):
            meta[key] = (meta[key] or []) + [scalar(item[2:])]
        else:
            m = re.match(r"^([A-Za-z_][\w-]*):\s*(.*)$", item)
            if not m:
                raise SystemExit(f"{src}: frontmatter line {n} is not understood: {raw}")
            meta[key] = {**(meta[key] or {}), m.group(1): scalar(m.group(2))}
    return meta, body


def prompt_of(body: str) -> str:
    """The body as the role's prompt: the version log under the title is for people, not for the agent."""
    out, skipping = [], False
    for line in body.strip().split("\n"):
        if VERSION_ROW.match(line):
            skipping = True
            continue
        if skipping:
            if line.startswith("|"):
                continue
            skipping = False
            if not line.strip():
                continue
        out.append(line)
    return "\n".join(out).strip()


def template(meta: dict, prompt: str) -> dict:
    return {
        "name": meta["name"] + TEMPLATE_SUFFIX,
        "description": f"{meta['display_name']} · {meta['description']}",
        "prompt": prompt,
        "tools": list(TOOLS),
        "allowedTools": [],
        "includeMcpJson": False,
        "includeCrewContext": False,
        "permissions": json.loads(json.dumps(PERMISSIONS)),
    }


def build() -> dict[str, str]:
    """file name -> file text, for every role of both flows."""
    out: dict[str, str] = {}
    for folder, suffix_file in SOURCES:
        suffix = (ROLES / suffix_file).read_text(encoding="utf-8").strip()
        for path in sorted(p for p in (ROLES / folder).glob("*.md") if not p.name.startswith(".")):
            meta, body = parse_frontmatter(path.read_text(encoding="utf-8"), path.name)
            for k in ("name", "display_name", "description"):
                if not meta.get(k):
                    raise SystemExit(f"{path.name}: frontmatter lacks {k}")
            if meta["name"] + ".md" != path.name:
                raise SystemExit(f"{path.name}: name must match the file name")
            prompt = prompt_of(body) + "\n\n---\n\n" + suffix
            if len(prompt) < MIN_PROMPT:
                raise SystemExit(f"{path.name}: prompt is too short ({len(prompt)} characters)")
            out[f"{meta['name']}{TEMPLATE_SUFFIX}.json"] = json.dumps(template(meta, prompt), ensure_ascii=False, indent=2) + "\n"
    return out


def main() -> int:
    check = "--check" in sys.argv
    files = build()
    manifest_path = ROOT / "app.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    listed = [f"agents/{n}" for n in sorted(files)]
    stale = [n for n, text in files.items() if not (OUT / n).exists() or (OUT / n).read_text(encoding="utf-8") != text]
    stale += [p.name for p in OUT.glob("*.json") if p.name not in files] if OUT.is_dir() else []
    if check:
        if stale or manifest.get("agents") != listed:
            print("out of date:", ", ".join(stale) or "app.json agents list")
            return 1
        print(f"{len(files)} role templates are up to date")
        return 0
    OUT.mkdir(exist_ok=True)
    for n, text in files.items():
        (OUT / n).write_text(text, encoding="utf-8")
    for p in OUT.glob("*.json"):
        if p.name not in files:
            p.unlink()
    manifest["agents"] = listed
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(files)} role templates -> {OUT}; app.json agents list updated")
    return 0


if __name__ == "__main__":
    sys.exit(main())
