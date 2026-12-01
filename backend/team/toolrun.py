"""Tool node: a role that is a command, not an agent (team key ``tool``). The sequencer starts it in the run's integration
worktree as a background job (``<zsh or bash> -lc <run>``, its output into a log file) and looks at it once a tick, so a
fifteen-minute render never holds the tick. A job lives in memory only: after a restart the sequencer runs it again.
"""

from __future__ import annotations

import asyncio
import contextlib
import os
import re
import signal
import time
from pathlib import Path
from typing import Any

from . import safefs, sandbox



def _login_shell() -> str:
    """zsh where there is one (macOS), else bash: tool commands run as ``<shell> -lc <command>`` and Linux often has no zsh."""
    for path in ("/bin/zsh", "/usr/bin/zsh", "/bin/bash", "/usr/bin/bash", "/bin/sh"):
        if os.access(path, os.X_OK):
            return path
    return "/bin/sh"


SHELL = _login_shell()
EXTRA_PATH = ("/opt/homebrew/bin", "/usr/local/bin")  # Crew starts the backend without Homebrew on PATH
LOG_DIR = "build/tools"  # in the run's worktree; build/ is the run's shared folder (or ignored), never committed
TAIL_LINES = 15
_ANSI = re.compile(r"\x1b\[[0-9;?]*[A-Za-z]")


def env() -> dict[str, str]:
    out = dict(os.environ)
    have = [p for p in out.get("PATH", "").split(os.pathsep) if p]
    out["PATH"] = os.pathsep.join(have + [p for p in EXTRA_PATH if p not in have])
    return out


def log_lines(path: Path, keep: int = 400, root: Path | None = None) -> list[str]:
    """The last *keep* non-empty lines of a log, as a terminal would show them (a ``\\r`` progress line: its last
    state; colour codes dropped). The log is opened without following a link below *root* (default: its folder)."""
    try:
        with safefs.open_read(root if root is not None else Path(path).parent, path, "rb") as fh:
            fh.seek(0, os.SEEK_END)
            size = fh.tell()
            fh.seek(max(0, size - 256_000))
            data = fh.read()
    except OSError:
        return []
    lines = []
    for raw in data.decode("utf-8", "replace").split("\n"):
        parts = [p for p in raw.split("\r") if p.strip()]
        line = _ANSI.sub("", parts[-1]).rstrip() if parts else ""
        if line.strip():
            lines.append(line)
    return lines[-keep:]


class Job:
    """One run of a tool's command: started with ``start()``, done when ``done()``; ``result()`` is
    ``{"rc": int | None, "timed_out": bool, "error": str | None}``."""

    def __init__(self, n: int, command: str, cwd: Path, log: Path, timeout_s: float, *, log_root: Path | None = None) -> None:
        """*log*: where the command's output goes, below *log_root* (default *cwd*): a role session can write there, so
        the log is made new without following a link (``safefs.open_new``)."""
        self.n, self.command, self.cwd, self.log, self.timeout_s = n, command, Path(cwd), Path(log), float(timeout_s)
        self.log_root = Path(log_root) if log_root is not None else self.cwd
        self.proc: asyncio.subprocess.Process | None = None
        self.task: asyncio.Task[dict[str, Any]] | None = None

    def start(self) -> "Job":
        self.task = asyncio.get_running_loop().create_task(self._run())
        return self

    def done(self) -> bool:
        return self.task is not None and self.task.done()

    def result(self) -> dict[str, Any]:
        assert self.task is not None
        try:
            return self.task.result()
        except asyncio.CancelledError:
            return {"rc": None, "timed_out": False, "error": "stopped"}
        except Exception as exc:  # noqa: BLE001
            return {"rc": None, "timed_out": False, "error": f"{type(exc).__name__}: {exc}"}

    async def _run(self) -> dict[str, Any]:
        try:
            fh = safefs.open_new(self.log_root, self.log)
        except OSError as exc:
            return {"rc": None, "timed_out": False, "error": f"not run: cannot open its log: {exc}"[:300]}
        with fh:
            # the command renders, mixes and voices what the role sessions wrote (scenes, tools/sound.py, script.json):
            # it runs in Kiro Crew's sandbox, and not at all where there is none
            try:
                self.proc, cleanup = await sandbox.spawn([SHELL, "-lc", self.command], cwd=str(self.cwd), env=env(),
                                                         stdout=fh, stderr=asyncio.subprocess.STDOUT)
            except sandbox.SandboxUnavailable as exc:
                return {"rc": None, "timed_out": False, "error": f"not run: {exc}"[:300]}
            except OSError as exc:
                return {"rc": None, "timed_out": False, "error": f"could not start: {exc}"}
            try:
                rc = await asyncio.wait_for(self.proc.wait(), self.timeout_s)
            except asyncio.TimeoutError:
                self.kill()
                await self.proc.wait()
                return {"rc": self.proc.returncode, "timed_out": True, "error": None}
            except asyncio.CancelledError:
                self.kill()
                raise
            finally:
                sandbox.release(cleanup)  # the child has exited or been killed: what the sandbox prepared for it goes
        return {"rc": rc, "timed_out": False, "error": None}

    def kill(self) -> None:
        """The command and everything it started (its own process group)."""
        proc = self.proc
        if proc is None or proc.returncode is not None:
            return
        with contextlib.suppress(ProcessLookupError, PermissionError, OSError):
            os.killpg(proc.pid, signal.SIGKILL)
        with contextlib.suppress(ProcessLookupError):
            proc.kill()

    def cancel(self) -> None:
        self.kill()
        if self.task is not None and not self.task.done():
            self.task.cancel()


class Slots:
    """At most *limit* tool commands at once across every run that shares this (the app's runs: renders are CPU-heavy).
    The others wait their turn, first come first served; a waiter that stopped asking (its run ended) is let go."""

    STALE_S = 60.0

    def __init__(self, limit: int = 1) -> None:
        self.limit = limit
        self.running: dict[str, str] = {}  # who → what it is (for the waiters' message)
        self.waiting: list[str] = []
        self._seen: dict[str, float] = {}

    def take(self, who: str, what: str = "") -> bool:
        """The slot for *who* (``<run>/<role>``): True when it may start now, else it waits in line."""
        if who in self.running:
            return True
        now = time.monotonic()
        self._seen[who] = now
        self.waiting = [w for w in self.waiting if now - self._seen.get(w, now) < self.STALE_S]
        if who not in self.waiting:
            self.waiting.append(who)
        if len(self.running) < self.limit and self.waiting[0] == who:
            self.waiting.pop(0)
            self._seen.pop(who, None)
            self.running[who] = what or who
            return True
        return False

    def give(self, who: str) -> None:
        self.running.pop(who, None)
        if who in self.waiting:
            self.waiting.remove(who)
        self._seen.pop(who, None)

    def drop_run(self, rid: str) -> None:
        """Everything of run *rid*: it ended or stopped."""
        for who in [w for w in (*self.running, *self.waiting) if w.split("/", 1)[0] == rid]:
            self.give(who)

    def busy_with(self) -> str:
        """What holds the slot now ('' when nothing)."""
        return ", ".join(self.running.values())

    def ahead(self, who: str) -> int:
        """How many wait before *who*."""
        return self.waiting.index(who) if who in self.waiting else 0
