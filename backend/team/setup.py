"""Setup: check this machine and create what the team needs in Kiro Crew (workspace, members, knowledge source).

An app installed from Discover cannot run an installer that talks to Kiro Crew, so the app does it itself, on the
owner's click: ``status()`` reads, ``run()`` creates what is missing. Both are safe to repeat: nothing that exists is
changed. The role templates (``agents/*.json``) are registered by Kiro Crew when the app is enabled, as
``<app>--<role>``, and a role's session boots from its template. Setup adds one member per role to the team's workspace
(a seat the board counts: a role waits for its member); Kiro Crew creates a member from the built-in worker, not from a template.
"""

from __future__ import annotations

import asyncio
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any, Callable

from . import sandbox
from .constants import APP_NAME, APP_ROOT, GIT_BIN, NODE_BIN
from .gateway import GatewayError

MIN_NODE = 22
MIN_DISK_GB = 5
RECOMMENDED_RAM_GB = 16
EXTRA_PATH = ("/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin")
CHROME_APPS = ("/Applications/Google Chrome.app", "/Applications/Chromium.app")
CHROME_COMMANDS = ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser")
PYTHON_PACKAGES = ("PIL", "numpy")
DEFAULT_WORKSPACE = "video-dlc"
BOT_BASE = "kirocrew"  # a Crew member starts from the built-in worker; the role's prompt comes from the registered template


def _which(name: str) -> str | None:
    return shutil.which(name, path=os.pathsep.join([os.environ.get("PATH", ""), *EXTRA_PATH]))


def _run(argv: list[str], timeout: float = 20.0) -> tuple[int, str]:
    """A check's command in Kiro Crew's sandbox: what answers to ``node`` or ``python3`` here may be a program a session
    put on the way (``~/.local/bin``, ``~/.nvm``), so asking its version runs it there and not with the owner's rights."""
    env = {"PATH": os.pathsep.join([os.environ.get("PATH", ""), *EXTRA_PATH]), "HOME": os.environ.get("HOME", "/tmp"),
           "LANG": "en_US.UTF-8"}
    try:
        r = sandbox.run_sync(argv, env=env, timeout=timeout)
    except sandbox.SandboxUnavailable as exc:
        return 126, f"not checked: {exc}"
    except (OSError, subprocess.SubprocessError) as exc:
        return 127, str(exc)
    return r.returncode, (r.stdout or b"").decode("utf-8", "replace") + (r.stderr or b"").decode("utf-8", "replace")


def _missing(rc: int, text: str) -> str:
    return text.strip()[:200] if rc == 126 else "not found"  # 126: the sandbox is not there, so nothing was asked


def _last_line(text: str) -> str:
    """The last non-empty line of a tool's output: for a Python traceback that is the error, not the first frame."""
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    return lines[-1][:200] if lines else "failed"


def _row(key: str, label: str, ok: bool, detail: str, fix: str = "", required: bool = True) -> dict[str, Any]:
    return {"id": key, "label": label, "ok": ok, "required": required, "detail": detail, "fix": "" if ok else fix}


class Setup:
    def __init__(self, gateway: Any, *, team: dict[str, Any], app_root: Path = APP_ROOT, home: Path | None = None,
                 which: Callable[[str], str | None] = _which, run: Callable[..., tuple[int, str]] = _run,
                 voice_file: Path | None = None) -> None:
        self.gw, self.team, self.app_root = gateway, team, Path(app_root)
        self.home = Path(home) if home else Path.home()
        self._which, self._run = which, run
        self.voice_file = Path(voice_file) if voice_file else self.app_root / "knowledge" / "voice-default.json"

    # ---- what the team names ---------------------------------------------------------------------------- #

    @property
    def workspace(self) -> str:
        return str(self.team.get("workspace") or DEFAULT_WORKSPACE)

    @property
    def workspace_dir(self) -> Path:
        return self.home / "workplace" / self.workspace

    @property
    def knowledge_name(self) -> str:
        return str((self.team.get("knowledge") or {}).get("source") or "")

    def templates(self) -> list[dict[str, Any]]:
        """The role templates this app ships: [{name, template, description}] (template = the name Crew registers)."""
        rows = []
        for path in sorted((self.app_root / "agents").glob("*.json")):
            d = json.loads(path.read_text(encoding="utf-8"))
            member = str(d["name"]).removesuffix("-agent")
            rows.append({"name": member, "template": f"{APP_NAME}--{d['name']}",
                         "description": str(d.get("description") or "")})
        return rows

    # ---- checks ------------------------------------------------------------------------------------------- #

    def narration_provider(self) -> str:
        try:
            return str(json.loads(self.voice_file.read_text(encoding="utf-8")).get("provider") or "polly")
        except (OSError, ValueError):
            return "polly"

    def checks(self) -> list[dict[str, Any]]:
        out: list[dict[str, Any]] = []
        rc, text = self._run([NODE_BIN, "--version"])
        major = int(text.strip().lstrip("v").split(".")[0]) if rc == 0 and text.strip().lstrip("v")[:1].isdigit() else 0
        out.append(_row("node", f"Node {MIN_NODE} or newer", major >= MIN_NODE, text.strip() if rc == 0 else _missing(rc, text),
                        "Install Node 22+ (macOS: brew install node), then reopen Kiro Crew."))
        for tool in ("ffmpeg", "ffprobe"):
            path = self._which(tool)
            out.append(_row(tool, tool, bool(path), path or "not found", "Install ffmpeg (macOS: brew install ffmpeg)."))
        rc, text = self._run([GIT_BIN, "--version"])
        out.append(_row("git", "git", rc == 0, text.strip() if rc == 0 else _missing(rc, text), "Install git."))
        chrome = next((p for p in CHROME_APPS if Path(p).exists()), None) or next(
            (c for c in map(self._which, CHROME_COMMANDS) if c), None)
        out.append(_row("chrome", "Google Chrome", bool(chrome), chrome or "not found",
                        "Install Google Chrome; the team uses it to capture frames."))
        py = self._which("python3")
        rc, text = self._run([py, "-c", "import " + ", ".join(PYTHON_PACKAGES)]) if py else (127, "python3 not found")
        out.append(_row("python", "Python 3 with pillow and numpy", rc == 0, "ok" if rc == 0 else _last_line(text),
                        "Run: python3 -m pip install --user pillow numpy"))
        where = self.workspace_dir
        while not where.exists() and where != where.parent:  # the folder runs will live in may not exist yet
            where = where.parent
        free_gb = shutil.disk_usage(where).free / 1e9
        out.append(_row("disk", f"{MIN_DISK_GB} GB free disk", free_gb >= MIN_DISK_GB, f"{free_gb:.0f} GB free",
                        "Each run keeps its own repository and outputs; free some space."))
        try:
            ram_gb = os.sysconf("SC_PAGE_SIZE") * os.sysconf("SC_PHYS_PAGES") / 1e9
        except (ValueError, OSError, AttributeError):
            ram_gb = 0.0
        out.append(_row("ram", f"{RECOMMENDED_RAM_GB} GB RAM recommended", ram_gb >= RECOMMENDED_RAM_GB,
                        f"{ram_gb:.0f} GB" if ram_gb else "unknown", "Run one film at a time.", required=False))
        out.append(self._narration(py))
        return out

    def _narration(self, py: str | None) -> dict[str, Any]:
        provider = self.narration_provider()
        if provider == "none":
            return _row("narration", "Narration service: none", True, "no text leaves this machine", required=False)
        module = {"polly": "boto3", "edge": "edge_tts"}.get(provider)
        if module is None:
            return _row("narration", f"Narration service: {provider}", False, "unknown service",
                        "Choose Amazon Polly, Edge or none.", required=False)
        rc, text = self._run([py, "-c", f"import {module}"]) if py else (127, "python3 not found")
        fix = ("Run: python3 -m pip install --user boto3, and sign in to AWS with polly:SynthesizeSpeech."
               if provider == "polly" else "Run: python3 -m pip install --user edge-tts")
        return _row("narration", f"Narration service: {provider}", rc == 0, "ready" if rc == 0 else _last_line(text),
                    fix, required=False)

    # ---- Kiro Crew side --------------------------------------------------------------------------------- #

    async def crew_state(self) -> dict[str, Any]:
        members = {str(r.get("name")) for r in await self.gw.members() if r.get("workspace") == self.workspace}
        workspaces = await self.gw.request("GET", "/api/workspaces")
        rows = workspaces.get("workspaces") if isinstance(workspaces, dict) else workspaces
        have_ws = any(isinstance(r, dict) and r.get("name") == self.workspace for r in rows or [])
        sources = await self.gw.knowledge_sources()
        have_kb = bool(self.knowledge_name) and any(r.get("name") == self.knowledge_name for r in sources)
        return {"workspace": have_ws, "members": members, "knowledge": have_kb}

    async def status(self) -> dict[str, Any]:
        checks = await asyncio.to_thread(self.checks)
        want = [t["name"] for t in self.templates()]
        try:
            crew = await self.crew_state()
            crew_err = ""
        except GatewayError as exc:
            crew, crew_err = {"workspace": False, "members": set(), "knowledge": False}, str(exc)
        missing = [n for n in want if n not in crew["members"]]
        machine_ok = all(c["ok"] for c in checks if c["required"])
        return {"checks": checks, "workspace": {"name": self.workspace, "exists": crew["workspace"]},
                "members": {"wanted": len(want), "missing": missing},
                "knowledge": {"name": self.knowledge_name, "exists": crew["knowledge"]},
                "crew_error": crew_err, "narration": self.narration_provider(),
                "ready": machine_ok and not crew_err and crew["workspace"] and not missing
                and (crew["knowledge"] or not self.knowledge_name)}

    async def plan(self) -> dict[str, Any]:
        """The calls that create what is missing, for the dashboard page to make as the owner.

        Kiro Crew refuses an app token on ``POST /api/workspaces`` (and creating members is the owner's decision too):
        ``owner_only``. The page runs these steps with the owner's own session instead, one at a time, and reads
        ``status`` again at the end. A step whose ``then`` is set needs the id from its answer: the knowledge source is
        created, then confirmed.
        """
        crew = await self.crew_state()
        steps: list[dict[str, Any]] = []
        if not crew["workspace"]:
            await asyncio.to_thread(self.workspace_dir.mkdir, parents=True, exist_ok=True)
            steps.append({"id": "workspace", "label": f"Create workspace {self.workspace}", "method": "POST",
                          "path": "/api/workspaces", "body": {"name": self.workspace, "dir": str(self.workspace_dir)}})
        for t in self.templates():
            if t["name"] in crew["members"]:
                continue
            steps.append({"id": f"member:{t['name']}", "label": f"Add member {t['name']}", "method": "POST",
                          "path": "/api/agents", "body": {
                              "name": t["name"], "kiro_agent": BOT_BASE, "workspace": self.workspace,
                              "display_name": t["description"].split(" \u00b7 ")[0], "description": t["description"]}})
        if self.knowledge_name and not crew["knowledge"]:
            steps.append({"id": "knowledge", "label": f"Add knowledge source {self.knowledge_name}", "method": "POST",
                          "path": "/api/knowledge/sources",
                          "body": {"name": self.knowledge_name, "source_type": "local_folder",
                                   "uri": str(self.app_root / "knowledge")},
                          "then": {"method": "POST", "path": "/api/knowledge/sources/{id}/confirm", "body": {}}})
        return {"steps": steps}
