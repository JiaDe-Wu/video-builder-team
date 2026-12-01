"""Open site: the product of a finished run, started from its integration worktree on a free local port so the board
can show it. One site at a time; it stops by itself after half an hour, and when the app stops.

The site runs in its own session (so it can be stopped as a group), which also means it outlives an app that is killed
rather than stopped (an update, a reinstall): with *state_file* the site's pid is kept there, and the next start stops
that one first, so a run deploys on its own port again instead of on a random one.

The entry is the target's ``npm start`` when that is ``node <file>``, else ``backend/server.js``. The server gets
``PORT`` and ``HOST=127.0.0.1``; whether it honours them is up to the code the team wrote, so the board waits for an
HTTP answer on that port before it says the site is up, and then asks lsof what the site listens on: a site that listens
beyond loopback (all interfaces, or a network address) is stopped, so a run never puts its product on the network.
"""

from __future__ import annotations

import asyncio
import contextlib
import json
import os
import re
import signal
import socket
import subprocess
import time
from collections import deque
from pathlib import Path
from typing import Any, Callable

from . import safefs, sandbox
from .constants import NODE_BIN

TTL_S = 30 * 60
READY_S = 15.0
_START_RE = re.compile(r"^node\s+((?:\./)?[\w./-]+\.(?:m?js|cjs))\s*$")


def entry_of(wt: Path) -> str | None:
    """The server file ``npm start`` runs (``node <file>``), else ``backend/server.js``; None when neither exists."""
    try:
        scripts = json.loads((wt / "package.json").read_text(encoding="utf-8")).get("scripts") or {}
    except (OSError, ValueError, AttributeError):
        scripts = {}
    m = _START_RE.match(str(scripts.get("start") or ""))
    for rel in ([m.group(1).removeprefix("./")] if m else []) + ["backend/server.js"]:
        p = (wt / rel).resolve()
        if ".." not in rel.split("/") and p.is_file() and p.is_relative_to(wt.resolve()):
            return rel
    return None


def free_port(prefer: int | None = None) -> int:
    """*prefer* when nothing listens there (a port a presenter can open in advance), else any free one."""
    for port in ([prefer] if prefer else []) + [0]:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(("127.0.0.1", port))
            except OSError:
                continue
            return int(s.getsockname()[1])
    raise OSError("no free port")


# Only the system's own lsof and ps (not one found on PATH, where a session could put a program of its own): they run
# outside the sandbox, on the site's own process.
LSOF = next((p for p in ("/usr/sbin/lsof", "/usr/bin/lsof", "/sbin/lsof", "/bin/lsof") if os.access(p, os.X_OK)), None)
PS = next((p for p in ("/bin/ps", "/usr/bin/ps") if os.access(p, os.X_OK)), None)
LOOPBACK = ("127.", "[::1]", "localhost")


def beyond_loopback(addrs: list[str]) -> list[str]:
    """The listening addresses (lsof's ``host:port``) that are not loopback: ``*:8090`` is every interface."""
    return sorted({a for a in addrs if not a.startswith(LOOPBACK)})


def wide_listeners(pgid: int) -> list[str]:
    """Where the site's process group listens beyond loopback; [] when it is loopback only, or when there is no lsof."""
    if not LSOF:
        return []
    try:
        out = subprocess.run([LSOF, "-nP", "-a", "-g", str(pgid), "-iTCP", "-sTCP:LISTEN", "-Fn"],
                             capture_output=True, text=True, timeout=5).stdout
    except (OSError, subprocess.SubprocessError):
        return []
    return beyond_loopback([ln[1:] for ln in out.splitlines() if ln.startswith("n")])


async def answers_http(port: int, timeout: float = 1.0) -> bool:
    try:
        reader, writer = await asyncio.wait_for(asyncio.open_connection("127.0.0.1", port), timeout)
    except (OSError, asyncio.TimeoutError):
        return False
    try:
        writer.write(b"GET / HTTP/1.0\r\nHost: 127.0.0.1\r\n\r\n")
        await writer.drain()
        line = await asyncio.wait_for(reader.readline(), timeout)
        return line.startswith(b"HTTP/")
    except (OSError, asyncio.TimeoutError):
        return False
    finally:
        writer.close()
        with contextlib.suppress(Exception):
            await writer.wait_closed()


async def http_status(port: int, path: str, timeout: float = 10.0) -> int | None:
    """The status code of GET *path* on 127.0.0.1:*port* (None: no answer within *timeout*)."""
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            reader, writer = await asyncio.wait_for(asyncio.open_connection("127.0.0.1", port), 2)
        except (OSError, asyncio.TimeoutError):
            await asyncio.sleep(0.3)
            continue
        try:
            writer.write(f"GET {path} HTTP/1.0\r\nHost: 127.0.0.1\r\n\r\n".encode())
            await writer.drain()
            line = (await asyncio.wait_for(reader.readline(), 3)).decode("latin-1")
            parts = line.split()
            return int(parts[1]) if len(parts) >= 2 and parts[1].isdigit() else None
        except (OSError, asyncio.TimeoutError):
            await asyncio.sleep(0.3)
        finally:
            writer.close()
            with contextlib.suppress(Exception):
                await writer.wait_closed()
    return None


class Site:
    def __init__(self, *, node: str = NODE_BIN, scrub: Callable[[str], str] = lambda s: s,
                 now: Callable[[], float] = time.time, ttl_s: float = TTL_S, ready_s: float = READY_S,
                 state_file: Path | None = None, runs_root: Path | None = None) -> None:
        self.node, self.scrub, self.now, self.ttl_s, self.ready_s = node, scrub, now, ttl_s, ready_s
        self.state_file = state_file
        self.runs_root = Path(runs_root) if runs_root else None  # where the runs' worktrees are: the only place a site of ours runs
        self.rid: str | None = None
        self.proc: asyncio.subprocess.Process | None = None
        self.port: int | None = None
        self.started_at: float | None = None
        self.entry: str | None = None
        self.error: str | None = None
        self.lines: deque[str] = deque(maxlen=80)
        self._tasks: list[asyncio.Task[None]] = []
        self._lock = asyncio.Lock()
        self._ttl = ttl_s  # this start's: a run that deploys itself may keep its site up longer

    @property
    def running(self) -> bool:
        return self.proc is not None and self.proc.returncode is None

    def status(self, rid: str) -> dict[str, Any]:
        mine = self.rid == rid
        up = mine and self.running
        state = "running" if up else ("failed" if mine and self.error else "off")
        return {"run": rid, "state": state, "url": f"http://127.0.0.1:{self.port}/" if up else None,
                "port": self.port if up else None, "entry": self.entry if mine else None,
                "started_at": self.started_at if mine and up else None,
                "expires_at": (self.started_at or 0) + self._ttl if up else None,
                "error": self.error if mine else None, "log": list(self.lines)[-40:] if mine else []}

    async def start(self, rid: str, wt: Path, *, port: int | None = None, ttl_s: float | None = None) -> dict[str, Any]:
        """The run's product on 127.0.0.1: on *port* when it is free, else any free port; it stops after *ttl_s*."""
        async with self._lock:
            await self._stop()
            await self._reap()
            self.rid, self.error, self.started_at = rid, None, self.now()
            self._ttl = float(ttl_s or self.ttl_s)
            self.lines.clear()
            self.entry = entry_of(wt)
            if self.entry is None:
                self.error = "cannot find the service entry point: start in package.json is not `node <file>`, and there is no backend/server.js"
                return self.status(rid)
            self.port = free_port(port)
            env = {"PATH": os.pathsep.join([str(Path(self.node).parent), "/usr/bin", "/bin"]),
                   "HOME": os.environ.get("HOME", "/tmp"), "LANG": "en_US.UTF-8", "NO_COLOR": "1",
                   "PORT": str(self.port), "HOST": "127.0.0.1", "NODE_ENV": "production"}
            try:  # the server is what a role session wrote: it runs in Kiro Crew's sandbox, and not at all where there is none
                proc, cleanup = await sandbox.spawn([self.node, self.entry], cwd=str(wt), env=env,
                                                    stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT)
            except sandbox.SandboxUnavailable as exc:
                self.error = f"the site was not started: {exc}"[:300]
                return self.status(rid)
            except OSError as exc:
                self.error = f"cannot run node: {exc}"
                return self.status(rid)
            self.proc = proc
            self._keep({"pid": proc.pid, "port": self.port, "run": rid, "cwd": str(wt.resolve()), "entry": self.entry,
                        "at": self.started_at})
            self._tasks = [asyncio.create_task(self._pump(proc)), asyncio.create_task(self._expire(proc)),
                           asyncio.create_task(self._release(proc, cleanup))]
            if not await self._ready(proc):
                last = next((ln for ln in reversed(self.lines) if ln.strip()), "")
                self.error = ("the site did not start: " + (last or f"nothing answered on port {self.port} within {self.ready_s:g} seconds"))[:300]
                await self._stop(keep_error=True)
            elif wide := await asyncio.to_thread(wide_listeners, proc.pid):  # its own session: the pid is the group
                self.error = f"the site listens on more than this machine ({', '.join(wide)}); stopped: the service must listen on HOST (127.0.0.1) only"[:300]
                await self._stop(keep_error=True)
            return self.status(rid)

    async def _ready(self, proc: asyncio.subprocess.Process) -> bool:
        deadline = time.monotonic() + self.ready_s
        while time.monotonic() < deadline:
            if proc.returncode is not None:
                return False
            if self.port is not None and await answers_http(self.port):
                return True
            await asyncio.sleep(0.25)
        return False

    async def _release(self, proc: asyncio.subprocess.Process, cleanup: str | None) -> None:
        """What the sandbox prepared for the site goes once the site has exited (or has been stopped)."""
        try:
            await proc.wait()
        finally:
            sandbox.release(cleanup)

    async def _pump(self, proc: asyncio.subprocess.Process) -> None:
        assert proc.stdout is not None
        with contextlib.suppress(Exception):
            async for raw in proc.stdout:
                self.lines.append(self.scrub(raw.decode("utf-8", "replace").rstrip())[:300])

    async def _expire(self, proc: asyncio.subprocess.Process) -> None:
        await asyncio.sleep(self._ttl)
        if self.proc is proc:
            asyncio.ensure_future(self.stop())

    async def stop(self) -> None:
        async with self._lock:
            await self._stop()

    async def _stop(self, *, keep_error: bool = False) -> None:
        proc, self.proc = self.proc, None
        if proc is not None and proc.returncode is None:
            for sig in (signal.SIGTERM, signal.SIGKILL):
                with contextlib.suppress(ProcessLookupError, PermissionError, OSError):
                    os.killpg(proc.pid, sig)
                try:
                    await asyncio.wait_for(proc.wait(), 3)
                    break
                except asyncio.TimeoutError:
                    continue
        if proc is not None:
            self._keep(None)
        current = asyncio.current_task()
        for task in self._tasks:
            if task is not current:
                task.cancel()
        self._tasks = []
        if not keep_error:
            self.error = None

    def _keep(self, rec: dict[str, Any] | None) -> None:
        """The running site, for the next app to find (None: nothing running)."""
        if self.state_file is None:
            return
        with contextlib.suppress(OSError):  # a link in place of the file (or of its folder) is refused, never written through
            if rec is None:
                safefs.unlink(self.state_file.parent, self.state_file)
            else:
                safefs.write_text(self.state_file.parent, self.state_file, json.dumps(rec))

    async def _reap(self) -> None:
        """Stop the site a previous app left running (its pid is in *state_file*), when that pid is still the node
        server it started there: a pid the system has given to something else since is left alone.

        The file is in a folder agents may read and never write (``agentReadOnlyDirs``), and still what it says is only
        a claim: a process is stopped only when what the system says about it shows it is a site of ours. It leads a
        session of its own (as ``start`` makes the site), its working folder is a run's worktree below the runs folder,
        and its command line ends with ``node <entry>`` (inside the sandbox launcher). Anything else is left running."""
        if self.state_file is None:
            return
        try:
            rec = json.loads(safefs.read_text(self.state_file.parent, self.state_file))
            pid, cwd, entry = int(rec["pid"]), str(rec["cwd"]), str(rec.get("entry") or "")
        except (OSError, ValueError, KeyError, TypeError, AttributeError):
            return
        if await self._is_our_site(pid, cwd, entry):
            for sig in (signal.SIGTERM, signal.SIGKILL):
                with contextlib.suppress(ProcessLookupError, PermissionError, OSError):
                    os.killpg(pid, sig)
                for _ in range(30):
                    if await _cwd_of(pid) is None:
                        break
                    await asyncio.sleep(0.1)
                else:
                    continue
                break
        self._keep(None)

    async def _is_our_site(self, pid: int, cwd: str, entry: str) -> bool:
        if self.runs_root is None or pid <= 1 or pid == os.getpid():
            return False
        try:
            if os.getpgid(pid) != pid or os.getsid(pid) != pid:  # the site leads a session of its own
                return False
            inside = Path(cwd).relative_to(self.runs_root.resolve()).parts
        except (OSError, ValueError):
            return False
        if len(inside) != 3 or inside[1] != "wt" or ".." in inside:  # <rid>/wt/<worktree>
            return False
        entry = entry or entry_of(Path(cwd)) or ""  # a record from before the entry was kept
        if not entry or await _cwd_of(pid) != cwd:
            return False
        args = await _args_of(pid)
        return len(args) >= 2 and args[-1] == entry and Path(args[-2]).name == Path(self.node).name


async def _args_of(pid: int) -> list[str]:
    """The command line of process *pid*, word by word ([] when it cannot be told): ``/proc`` where there is one, else
    the system's ``ps``."""
    try:
        raw = Path(f"/proc/{pid}/cmdline").read_bytes()
        return [a.decode("utf-8", "replace") for a in raw.split(b"\0") if a]
    except OSError:
        pass
    if not PS:
        return []
    try:
        proc = await asyncio.create_subprocess_exec(PS, "-o", "args=", "-p", str(pid), stdout=asyncio.subprocess.PIPE,
                                                    stderr=asyncio.subprocess.DEVNULL)
        out, _ = await asyncio.wait_for(proc.communicate(), 5)
    except (OSError, asyncio.TimeoutError):
        return []
    return out.decode("utf-8", "replace").split()


async def _cwd_of(pid: int) -> str | None:
    """The working directory of process *pid* (None when there is no such process, or it cannot be told)."""
    if not LSOF:
        return None
    try:
        os.kill(pid, 0)
    except (ProcessLookupError, PermissionError, OSError):
        return None
    try:
        proc = await asyncio.create_subprocess_exec(LSOF, "-a", "-p", str(pid), "-d", "cwd", "-Fn",
                                                    stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.DEVNULL)
        out, _ = await asyncio.wait_for(proc.communicate(), 5)
    except (OSError, asyncio.TimeoutError):
        return None
    names = [ln[1:] for ln in out.decode("utf-8", "replace").splitlines() if ln.startswith("n")]
    return names[0] if names else None
