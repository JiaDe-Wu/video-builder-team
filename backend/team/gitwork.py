"""Git for a run: always ``git -C <dir> …`` as an async subprocess (never a shell), isolated from the user's git
config, hooks and signing. Layout: ``<root>/repo`` (base = the requirement commit), the run branch checked out in
``<root>/wt/_run`` (merges and test runs happen there), one branch + worktree per writing role in ``<root>/wt/<role>``.
"""

from __future__ import annotations

import asyncio
import functools
import os
import re
import subprocess
from pathlib import Path
from typing import Any

from . import safefs, sandbox
from .constants import GIT_BIN

AUTHOR = ("video-builder-team", "team@localhost")
# Appended to each run repo's .git/config, so the role agents' own commits behave the same way: no hooks, no
# signing prompt, no background gc while several worktrees commit at once.
REPO_CONFIG = (f"[user]\n\tname = {AUTHOR[0]}\n\temail = {AUTHOR[1]}\n[commit]\n\tgpgsign = false\n[tag]\n\tgpgsign = false\n"
               "[core]\n\thooksPath = /dev/null\n[gc]\n\tauto = 0\n[maintenance]\n\tauto = false\n")
_ENV = {
    "PATH": os.environ.get("PATH") or "/usr/bin:/bin", "HOME": os.environ.get("HOME", str(Path.home())),
    "TMPDIR": os.environ.get("TMPDIR", "/tmp"), "LC_ALL": "C", "GIT_TERMINAL_PROMPT": "0", "GIT_CONFIG_NOSYSTEM": "1", "GIT_CONFIG_GLOBAL": os.devnull,
    "GIT_AUTHOR_NAME": AUTHOR[0], "GIT_AUTHOR_EMAIL": AUTHOR[1], "GIT_COMMITTER_NAME": AUTHOR[0],
    "GIT_COMMITTER_EMAIL": AUTHOR[1],
}


class GitError(RuntimeError):
    pass


async def git(cwd: Path | str, *args: str, ok: tuple[int, ...] | None = (0,), timeout: float = 60.0,
              locks: bool = True) -> tuple[int, str, str]:
    """Run git in *cwd*; raise GitError unless the exit code is in *ok* (None: any). ``locks=False`` is for reads
    in a worktree an agent may be committing in at the same moment (no opportunistic index refresh)."""
    env = dict(_ENV, **({} if locks else {"GIT_OPTIONAL_LOCKS": "0"}))
    cmd = [GIT_BIN, "-C", str(cwd), "-c", "core.hooksPath=/dev/null", "-c", "commit.gpgsign=false",
           "-c", "core.quotepath=false", "-c", "gc.auto=0", *args]
    # git reads the run repository's .git/config, which the role sessions can edit: it runs in Kiro Crew's sandbox.
    try:
        done = await sandbox.run(cmd, env=env, timeout=timeout)
    except sandbox.SandboxUnavailable as exc:
        raise GitError(f"git {args[0] if args else ''} not run: {exc}") from exc
    except subprocess.TimeoutExpired:
        raise asyncio.TimeoutError(f"git {args[0] if args else ''} did not finish within {timeout:g} s") from None
    rc = done.returncode if done.returncode is not None else -1
    o, e = done.stdout.decode("utf-8", "replace"), done.stderr.decode("utf-8", "replace")
    if ok is not None and rc not in ok:
        raise GitError(f"git {args[0] if args else ''} failed ({rc}): {(e or o).strip()[:300]}")
    return rc, o, e


@functools.lru_cache(maxsize=256)
def _glob_re(pattern: str) -> re.Pattern[str]:
    if pattern.endswith("/"):
        pattern += "**"
    out, i = "", 0
    while i < len(pattern):
        if pattern.startswith("**/", i):
            out, i = out + "(?:.*/)?", i + 3
        elif pattern.startswith("**", i):
            out, i = out + ".*", i + 2
        elif pattern[i] == "*":
            out, i = out + "[^/]*", i + 1
        elif pattern[i] == "?":
            out, i = out + "[^/]", i + 1
        else:
            out, i = out + re.escape(pattern[i]), i + 1
    return re.compile(out + r"\Z")


def matches(path: str, globs: list[str]) -> bool:
    """``*`` stays inside one directory, ``**`` crosses them, a trailing ``/`` means everything below; a glob that starts
    with ``!`` leaves out what it matches (``["**", "!tests/**"]``: everything but the tests)."""
    if any(g.startswith("!") and _glob_re(g[1:]).match(path) for g in globs):
        return False
    return any(_glob_re(g).match(path) for g in globs if not g.startswith("!"))


# the README section that holds the requirement (the starter's README calls it "Request"); [ZH] "## 需求" is the Chinese
# heading of older READMEs, still recognized
REQUIREMENT_HEADINGS = ("## Request", "## Requirement", "## Requirements", "## 需求")


def with_requirement(readme: str, requirement: str, title: str | None = None) -> str:
    """README.md with its ``## Request`` section replaced by *requirement* (appended when there is none), and its
    first ``# `` heading by *title*: the demo's own name must not sit over somebody else's requirement."""
    if title:
        lines = readme.splitlines(keepends=True)
        at = next((i for i, line in enumerate(lines) if line.startswith("# ")), None)
        if at is not None:
            lines[at] = f"# {title.strip()}\n"
            readme = "".join(lines)
    lines = readme.splitlines(keepends=True)
    start = next((i for i, line in enumerate(lines) if line.strip() in REQUIREMENT_HEADINGS), None)
    if start is None:
        return readme.rstrip("\n") + "\n\n## Request\n\n" + requirement.strip() + "\n"
    end = next((j for j in range(start + 1, len(lines)) if lines[j].startswith("## ")), len(lines))
    tail = "".join(lines[end:])
    return "".join(lines[: start + 1]) + "\n" + requirement.strip() + "\n" + ("\n" + tail if tail else "")


def _fresh_tree(template: Path, repo: Path, requirement: str, title: str | None = None, *, root: Path | None = None,
                within: Path | None = None) -> None:
    """The run's repository folder as a copy of *template*. Everything below *root* (the app's work folder: a role
    session can write it) is removed, copied and rewritten without following a link: a half-made repo is removed as it
    is (a link there goes, not what it points to); a link in the template is copied as a link only when it stays inside
    the template, and left out otherwise; *within*: the folder the template must be in (the app's own folder)."""
    root = Path(root) if root else repo.parent
    safefs.remove_tree(root, repo)  # a half-made repo from an interrupted start
    safefs.copy_tree(template, root, repo, ignore=(".git", ".DS_Store", "node_modules"), within=within)
    readme = repo / "README.md"
    if requirement and safefs.kind(root, readme) == "file":
        safefs.write_text(root, readme, with_requirement(safefs.read_text(root, readme), requirement, title))


async def head(cwd: Path | str) -> str:
    return (await git(cwd, "rev-parse", "HEAD", locks=False))[1].strip()


async def short_head(cwd: Path | str) -> str:
    return (await git(cwd, "rev-parse", "--short", "HEAD", locks=False))[1].strip()


async def merge_base(cwd: Path | str, a: str, b: str) -> str:
    return (await git(cwd, "merge-base", a, b, locks=False))[1].strip()


OVERLAY_PARTS = ("aidlc/official", "aidlc/knowledge", "tests/enterprise")


def _overlay(repo: Path, pack: Path | list[Path] | None, *, root: Path | None = None, within: Path | None = None) -> None:
    """The spec packs a team works by, into a repo that does not have them yet: each part (the official AI-DLC
    agents, the company's knowledge, its checks) from the first pack that has it. Copied as ``_fresh_tree`` copies."""
    root = Path(root) if root else repo.parent
    packs = [] if pack is None else [pack] if isinstance(pack, Path) else list(pack)
    for rel in OVERLAY_PARTS:
        dst = repo / rel
        src = next((p / rel for p in packs if (p / rel).is_dir()), None)
        if src is not None and not safefs.exists(root, dst):
            safefs.copy_tree(src, root, dst, ignore=(".DS_Store",), within=within)


def fill_vars(repo: Path, values: dict[str, str], *, root: Path | None = None) -> list[str]:
    """A starter's placeholders (``VDLC_KIT`` and the like, from the team file's ``starter_vars``) replaced in its text
    files, so the run's repository works without a setup script; returns the files changed. Only regular files are read
    and rewritten (a link is neither followed nor written through)."""
    changed: list[str] = []
    if not values:
        return changed
    root = Path(root) if root else repo.parent
    for rel in safefs.files(root, repo, skip=(".git",)):
        path = repo / rel
        try:
            with safefs.open_read(root, path, "rb") as fh:
                if os.fstat(fh.fileno()).st_size > 1_000_000:
                    continue
                data = fh.read()
        except OSError:
            continue
        if b"\0" in data[:8192]:
            continue
        text = data.decode("utf-8", errors="ignore")
        new = text
        for key, val in values.items():
            new = new.replace(key, val)
        if new != text:
            safefs.write_text(root, path, new)
            changed.append(rel)
    return changed


def exclude_shared(repo: Path, paths: list[str], *, root: Path | None = None) -> None:
    """The shared paths are symlinks in every worktree: git sees a link as a file, so a ``build/`` (folders only) rule
    misses it and the link would count as an out-of-area write. They go into the repo's info/exclude (one file for all
    its worktrees) as plain names; the file is read and appended to without following a link."""
    root = Path(root) if root else repo.parent
    exclude = repo / ".git" / "info" / "exclude"
    have = set(safefs.read_text(root, exclude).splitlines()) if safefs.kind(root, exclude) == "file" else set()
    add = [p.rstrip("/") for p in paths if p.rstrip("/") and p.rstrip("/") not in have]
    if add:
        safefs.write_text(root, exclude, "\n" + "\n".join(add) + "\n", append=True)


def link_shared(wt: Path, shared: Path, paths: list[str], *, root: Path | None = None) -> list[str]:
    """Big generated files (voice wavs, the mix, frames, renders) are not in git: every worktree of a run gets the
    same folder of them through a symlink, so a role downstream reads what the role upstream made (team key
    ``shared_paths``; a path ending in ``/`` is a folder, else a file). Returns the links made.

    The worktree and the shared folder are written by the role sessions, so every step here works below *root* (the
    app's work folder) without following a link: a link the app did not make is removed (what it points to is not
    touched), and what a role left in a real folder is moved into the shared folder as it is (a link moves as the link)."""
    root = Path(root) if root else Path(os.path.commonpath([os.path.abspath(wt), os.path.abspath(shared)]))
    made = []
    for rel in paths:
        is_dir = rel.endswith("/")
        rel = rel.rstrip("/")
        if not rel or rel.startswith(("/", "..")) or "/../" in f"/{rel}/":
            continue
        target, link = shared / rel, wt / rel
        safefs.make_dir(root, target if is_dir else target.parent)
        here = safefs.kind(root, link)
        if here == "link":
            if safefs.read_link(root, link) == str(target):
                continue
            safefs.unlink(root, link)
        elif here == "dir":
            safefs.move_children(root, link, target)  # what a role made here before the link existed is kept
            safefs.remove_tree(root, link)
        elif here is not None:
            if not is_dir and here == "file" and not safefs.exists(root, target):
                safefs.rename(root, link, target)
            else:
                safefs.remove_tree(root, link)
        safefs.symlink(root, link, str(target))
        made.append(rel)
    return made


async def create_repo(template: Path, repo: Path, requirement: str, title: str, existing: bool = False,
                      overlay: Path | list[Path] | None = None, keep_title: bool = False,
                      values: dict[str, str] | None = None, root: Path | None = None,
                      within: Path | None = None) -> str:
    """The run's repository from the demo template (what ``demo/new_target.sh`` does), or, when *existing*, from a
    copy of an existing project the team takes over (its README title is kept); returns the base commit.
    *keep_title*: a team's starter (a company template with the product's name) keeps its README title too.
    *root*: the folder every write stays inside, without following a link (default: the repo's parent); *within*: the
    folder the template and the packs must be in (the app's own folder; not for a project the team takes over)."""
    root = Path(root) if root else repo.parent
    if (repo / ".git").exists():
        rc, out, _ = await git(repo, "rev-parse", "--verify", "-q", "HEAD", ok=None)
        if rc == 0:
            return out.strip()
    await asyncio.to_thread(functools.partial(_fresh_tree, root=root, within=None if existing else within), template, repo,
                            requirement, title if requirement and not existing and not keep_title else None)
    await asyncio.to_thread(functools.partial(_overlay, root=root, within=within), repo, overlay)
    if values:
        await asyncio.to_thread(functools.partial(fill_vars, root=root), repo, values)
    await git(repo, "init", "-q", "-b", "main")
    await asyncio.to_thread(safefs.write_text, root, repo / ".git" / "config", REPO_CONFIG, append=True)
    # info/exclude is shared by every worktree of the repo
    await asyncio.to_thread(safefs.write_text, root, repo / ".git" / "info" / "exclude",
                            "\n".join(p + "\n" for p in HOST_PREFIXES), append=True)
    await git(repo, "add", "-A")
    await git(repo, "commit", "-q", "-m", f"Take over: {title}" if existing else f"Requirement: {title}")
    return await head(repo)


async def add_worktree(repo: Path, path: Path, branch: str, start: str, root: Path | None = None) -> bool:
    """*branch* (created at *start* if new) checked out at *path*; False when it already was (a restart). Below *root*
    (default: the repo's parent) nothing is followed: a link in place of the worktree, or of the folder that holds the
    worktrees, is refused (``safefs.Unsafe``) and what it points to is left as it is."""
    root = Path(root) if root else repo.parent
    here = await asyncio.to_thread(safefs.kind, root, path)
    if here == "dir" and await asyncio.to_thread(safefs.exists, root, path / ".git"):
        return False
    if here is not None:
        await asyncio.to_thread(safefs.remove_tree, root, path)  # a leftover folder that is not a worktree (or a link)
    await asyncio.to_thread(safefs.make_dir, root, path.parent)
    rc, _, _ = await git(repo, "worktree", "add", "-q", "-b", branch, str(path), start, ok=None)
    if rc == 0:
        return True
    await git(repo, "worktree", "prune")  # the branch exists already, or a deleted worktree is still registered
    await git(repo, "worktree", "add", "-q", str(path), branch)
    return False


def _count_lines(root: Path, paths: list[str]) -> dict[str, int]:
    out = {}
    for rel in paths[:500]:
        try:
            with open(root / rel, "rb") as fh:
                data = fh.read(2_000_000)
        except OSError:
            out[rel] = 0
            continue
        out[rel] = 0 if b"\0" in data[:8192] else data.count(b"\n") + (1 if data and not data.endswith(b"\n") else 0)
    return out


def _split0(text: str) -> list[str]:
    return [p for p in text.split("\0") if p]


# KiroCrew writes its own files into every agent's working directory (.kiro/settings/cli.json and a lock, an empty
# .kiro/agents/): they are never a role's work, never committed, never an out-of-area write. A project's own steering
# (.kiro/steering/) is the project's: it is committed and every role's session loads it.
HOST_PREFIXES = (".kiro/settings/", ".kiro/agents/")


def is_host_path(path: str) -> bool:
    return path.startswith(HOST_PREFIXES)


def _raw_numstat(diff: str) -> dict[str, dict[str, Any]]:
    """``git diff --raw --numstat -z`` output → {path: {path, added, removed, status}} (host paths left out)."""
    tokens, status, files = diff.split("\0"), {}, {}
    i = 0
    while i < len(tokens):  # raw records ":<modes> <shas> <letter>" + path first, then "added\tremoved\tpath"
        tok = tokens[i]
        if tok.startswith(":") and i + 1 < len(tokens):
            status[tokens[i + 1]] = tok.split()[-1][:1]
            i += 2
            continue
        parts = tok.split("\t", 2)
        if len(parts) == 3 and not is_host_path(parts[2]):
            a, r, p = parts
            letter = status.get(p, "M")
            files[p] = {"path": p, "added": int(a) if a.isdigit() else 0, "removed": int(r) if r.isdigit() else 0,
                        "status": letter if letter in ("A", "M", "D") else "M"}
        i += 1
    return files


async def diff_files(cwd: Path, base: str, ref: str, limit: int = 400) -> list[dict[str, Any]]:
    """What *ref* has changed since *base*, committed work only (the deliverable): files sorted by path."""
    _, out, _ = await git(cwd, "diff", "--raw", "--numstat", "-z", "--no-renames", base, ref, locks=False)
    return sorted(_raw_numstat(out).values(), key=lambda f: f["path"])[:limit]


async def stats(wt: Path, fork: str) -> dict[str, Any]:
    """What a worktree changed since *fork*, uncommitted and untracked work included: files (biggest first, 12),
    total line counts, every changed path, and its commits (newest last, 8)."""
    (_, diff, _), (_, others, _), (_, log, _) = await asyncio.gather(
        git(wt, "diff", "--raw", "--numstat", "-z", "--no-renames", fork, locks=False),
        git(wt, "ls-files", "--others", "--exclude-standard", "-z", locks=False),
        git(wt, "log", "--format=%h%x1f%s%x1f%ct%x1e", "-n", "8", f"{fork}..HEAD", locks=False))
    files = _raw_numstat(diff)
    untracked = [p for p in _split0(others) if p not in files and not is_host_path(p)]
    counts = await asyncio.to_thread(_count_lines, wt, untracked) if untracked else {}
    for p in untracked:
        files[p] = {"path": p, "added": counts.get(p, 0), "removed": 0, "status": "A"}
    ordered = sorted(files.values(), key=lambda f: (-(f["added"] + f["removed"]), f["path"]))
    commits = []
    for rec in log.split("\x1e"):
        parts = rec.strip("\n").split("\x1f")
        if len(parts) == 3:
            commits.append({"sha": parts[0], "subject": parts[1][:200], "at": float(parts[2]) if parts[2].isdigit() else 0.0})
    return {"files": ordered[:12], "count": len(ordered), "paths": [f["path"] for f in ordered],
            "lines": {"added": sum(f["added"] for f in ordered), "removed": sum(f["removed"] for f in ordered)},
            "commits": commits[::-1]}


async def committed_paths(wt: Path, fork: str) -> list[str]:
    """Paths the branch's commits changed since *fork*."""
    paths = _split0((await git(wt, "diff", "--name-only", "-z", "--no-renames", fork, "HEAD", locks=False))[1])
    return [p for p in paths if not is_host_path(p)]


async def dirty_paths(wt: Path) -> list[str]:
    """Every path the worktree has changed or added since HEAD (untracked included; host paths left out)."""
    _, out, _ = await git(wt, "status", "--porcelain=v1", "-z", "--untracked-files=all", "--no-renames")
    return [rec[3:] for rec in _split0(out) if len(rec) > 3 and not is_host_path(rec[3:])]


async def commit_leftovers(wt: Path, globs: list[str], role: str, message: str | None = None) -> tuple[list[str], str | None]:
    """Commit what the agent left uncommitted, but only inside its writable globs; (paths, new head) or ([], None)."""
    mine = [p for p in await dirty_paths(wt) if matches(p, globs)][:500]
    if not mine:
        return [], None
    await git(wt, "add", "-A", "--", *mine)
    rc, _, _ = await git(wt, "commit", "-q", "-m", message or f"[{role}] (committed by the app)", "--", *mine, ok=None)
    return (mine, await short_head(wt)) if rc == 0 else ([], None)


async def reset_clean(wt: Path) -> None:
    """Back to HEAD exactly (the integration worktree only holds merged work; test runs may leave files)."""
    if (await git(wt, "status", "--porcelain=v1", "-z", "--untracked-files=all"))[1]:
        await git(wt, "reset", "-q", "--hard", "HEAD")
        await git(wt, "clean", "-q", "-fd")


async def fast_forward(wt: Path, ref: str) -> bool:
    """Move the worktree's branch up to *ref* when that is a fast-forward (its own work is already in *ref*)."""
    await reset_clean(wt)
    return (await git(wt, "merge", "--ff-only", "-q", ref, ok=None))[0] == 0


async def merge(run_wt: Path, branch: str, message: str) -> dict[str, Any]:
    """``merge --no-ff`` *branch* into the run branch; a conflict is recorded and aborted. A branch with nothing
    new (or merged already, before a restart) is "Already up to date": no empty merge commit."""
    for attempt in (1, 2):
        rc, out, err = await git(run_wt, "merge", "--no-ff", "--no-edit", "-m", message, branch, ok=None)
        if rc == 0:
            return {"ok": True, "conflicts": [], "note": None}
        conflicts = _split0((await git(run_wt, "diff", "--name-only", "--diff-filter=U", "-z", ok=None))[1])
        await git(run_wt, "merge", "--abort", ok=None)
        if conflicts or attempt == 2:
            break
        await reset_clean(run_wt)  # not a conflict: leftovers in the integration worktree got in the way
    note = ", ".join(conflicts[:6]) if conflicts else ((err or out).strip().splitlines() or ["merge failed"])[0][:200]
    return {"ok": False, "conflicts": conflicts, "note": note}
