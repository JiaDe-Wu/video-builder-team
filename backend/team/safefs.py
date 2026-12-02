"""Files the backend writes, copies or removes in a place a role session can also write.

The backend runs in the gateway process, outside every sandbox, with the rights of the person who runs Kiro Crew. The role
sessions work unattended and can write the run's worktrees, the app's work folder (``~/workplace/video-builder-team``)
and the app's own folders, so a link they leave where the backend is about to write, copy or remove must never carry the
backend somewhere else. Everything here works from an open *root* folder and walks to the file one name at a time
(``dir_fd`` with ``O_NOFOLLOW``), so a link in the way, at any level below *root*, is refused and never followed:

- a file is written to a temporary file with a name nobody can guess, beside its place, and renamed into it: a link at
  the place is replaced by the new file, and what it pointed to is not touched; appending opens without following;
- a path is only ever used as the names below *root* it spells: a ``..`` or a path outside *root* is refused;
- a copy never reads through a link: a link in the source is copied as a link when it is relative and stays inside the
  copied tree, and is left out otherwise;
- a removal removes a link, never what it points to.

Anything refused raises :class:`Unsafe` (an ``OSError``, so the callers that already say "cannot write" cover it).
The same module, with the same names, is in agent-rd-team: the two apps share the engine.
"""

from __future__ import annotations

import contextlib
import errno
import os
import posixpath
import secrets
import stat
from pathlib import Path, PurePosixPath
from typing import IO, Any, Iterator

_NOFOLLOW = getattr(os, "O_NOFOLLOW", 0)
_CLOEXEC = getattr(os, "O_CLOEXEC", 0)
_DIR = os.O_RDONLY | getattr(os, "O_DIRECTORY", 0) | _NOFOLLOW | _CLOEXEC
_NEW = os.O_WRONLY | os.O_CREAT | os.O_EXCL | _NOFOLLOW | _CLOEXEC


class Unsafe(OSError):
    """A link in the way, or a path that leaves its folder: nothing was written, copied or removed."""

    def __init__(self, message: str) -> None:
        super().__init__(errno.EPERM, message)


def _tmp_name(name: str) -> str:
    return f".{name[:60]}.{secrets.token_hex(8)}.tmp"


def _refuse_if_link(exc: OSError, what: str) -> None:
    if exc.errno in (errno.ELOOP, errno.ENOTDIR, errno.EMLINK):
        raise Unsafe(f"{what} is not a plain file or folder (a link, or something else in its place)") from exc


def _parts(root: Path | str, path: Path | str) -> list[str]:
    """The names *path* spells below *root* (lexically: nothing is resolved, so a link cannot make it look inside)."""
    root_p, path_p = Path(os.path.abspath(root)), Path(os.path.abspath(path))
    try:
        rel = path_p.relative_to(root_p)
    except ValueError:
        raise Unsafe(f"{path} is not inside {root}") from None
    parts = [p for p in PurePosixPath(rel.as_posix()).parts if p not in ("", ".")]
    if any(p == ".." for p in parts):
        raise Unsafe(f"{path} is not inside {root}")
    return parts


def open_root(root: Path | str, *, create: bool = False) -> int:
    """An open handle on the folder *root* (a link at *root* itself is refused)."""
    if create:
        os.makedirs(root, exist_ok=True)
    try:
        return os.open(root, _DIR)
    except OSError as exc:
        _refuse_if_link(exc, str(root))
        raise


def _open_dir(parent_fd: int, name: str, create: bool) -> int:
    try:
        return os.open(name, _DIR, dir_fd=parent_fd)
    except FileNotFoundError:
        if not create:
            raise
    except OSError as exc:
        _refuse_if_link(exc, name)
        raise
    with contextlib.suppress(FileExistsError):  # made by somebody between the two calls: a link is refused below
        os.mkdir(name, 0o755, dir_fd=parent_fd)
    try:
        return os.open(name, _DIR, dir_fd=parent_fd)
    except OSError as exc:
        _refuse_if_link(exc, name)
        raise


@contextlib.contextmanager
def _walk(root: Path | str, names: list[str], *, create: bool) -> Iterator[int]:
    """The open folder at *names* below *root*; each folder on the way is opened without following a link."""
    fd = open_root(root, create=create)
    try:
        for name in names:
            nxt = _open_dir(fd, name, create)
            os.close(fd)
            fd = nxt
        yield fd
    finally:
        os.close(fd)


def _split(root: Path | str, path: Path | str) -> tuple[list[str], str]:
    parts = _parts(root, path)
    if not parts:
        raise Unsafe(f"{path} is the folder {root} itself")
    return parts[:-1], parts[-1]


def make_dir(root: Path | str, path: Path | str) -> None:
    """``mkdir -p`` for the folder *path* below *root* (*root* is made too), refusing a link on the way."""
    with _walk(root, _parts(root, path), create=True):
        pass


def kind(root: Path | str, path: Path | str) -> str | None:
    """What is at *path* below *root*, not following it: ``"dir"``, ``"file"``, ``"link"``, ``"other"`` or None. A link
    on the way to it raises :class:`Unsafe`."""
    names, name = _split(root, path)
    try:
        with _walk(root, names, create=False) as dfd:
            st = os.stat(name, dir_fd=dfd, follow_symlinks=False)
    except FileNotFoundError:
        return None
    if stat.S_ISLNK(st.st_mode):
        return "link"
    return "dir" if stat.S_ISDIR(st.st_mode) else "file" if stat.S_ISREG(st.st_mode) else "other"


def exists(root: Path | str, path: Path | str) -> bool:
    """Whether *path* (below *root*) is there, a link counting as there (it is not followed)."""
    return kind(root, path) is not None


def read_link(root: Path | str, path: Path | str) -> str:
    names, name = _split(root, path)
    with _walk(root, names, create=False) as dfd:
        return os.readlink(name, dir_fd=dfd)


def symlink(root: Path | str, path: Path | str, target: str) -> None:
    """A link at *path* below *root* (its folders made, never through a link) that points at *target*."""
    names, name = _split(root, path)
    with _walk(root, names, create=True) as dfd:
        os.symlink(target, name, dir_fd=dfd)


def _existing_mode(dfd: int, name: str, default: int) -> int:
    try:
        st = os.stat(name, dir_fd=dfd, follow_symlinks=False)
    except OSError:
        return default
    return stat.S_IMODE(st.st_mode) if stat.S_ISREG(st.st_mode) else default


def _replace(root: Path | str, path: Path | str, data: bytes, *, fsync: bool, mode: int) -> None:
    names, name = _split(root, path)
    with _walk(root, names, create=True) as dfd:
        tmp = _tmp_name(name)
        fd = os.open(tmp, _NEW, _existing_mode(dfd, name, mode), dir_fd=dfd)
        try:
            with os.fdopen(fd, "wb") as fh:
                fh.write(data)
                if fsync:
                    fh.flush()
                    os.fsync(fh.fileno())
            os.rename(tmp, name, src_dir_fd=dfd, dst_dir_fd=dfd)
        except BaseException:
            with contextlib.suppress(OSError):
                os.unlink(tmp, dir_fd=dfd)
            raise


def write_bytes(root: Path | str, path: Path | str, data: bytes, *, fsync: bool = False, mode: int = 0o644) -> None:
    """*data* into *path* below *root*, through a temporary file renamed into place (a link at *path* is replaced, not
    written through); the folders on the way are made, a link among them is refused."""
    _replace(root, path, data, fsync=fsync, mode=mode)


def write_text(root: Path | str, path: Path | str, text: str, *, append: bool = False, fsync: bool = False,
               mode: int = 0o644) -> None:
    """Write *text* to *path* below *root*. Replacing writes a temporary file beside it and renames it into place (a link
    at *path* is replaced, not written through); appending opens without following a link."""
    if not append:
        _replace(root, path, text.encode("utf-8"), fsync=fsync, mode=mode)
        return
    names, name = _split(root, path)
    with _walk(root, names, create=True) as dfd:
        try:
            fd = os.open(name, os.O_WRONLY | os.O_APPEND | os.O_CREAT | _NOFOLLOW | _CLOEXEC, mode, dir_fd=dfd)
        except OSError as exc:
            _refuse_if_link(exc, str(path))
            raise
        if not stat.S_ISREG(os.fstat(fd).st_mode):
            os.close(fd)
            raise Unsafe(f"{path} is not a regular file")
        with os.fdopen(fd, "a", encoding="utf-8") as fh:
            fh.write(text)
            if fsync:
                fh.flush()
                os.fsync(fh.fileno())


def open_new(root: Path | str, path: Path | str, *, mode: int = 0o644) -> IO[bytes]:
    """A new, empty file at *path* below *root*, open for writing (binary): made under a name nobody can guess and renamed
    into place before anything is written, so whatever was at *path* (a link included) is replaced and never written
    through. The caller writes into the handle (a child's output, for example) and closes it."""
    names, name = _split(root, path)
    with _walk(root, names, create=True) as dfd:
        tmp = _tmp_name(name)
        fd = os.open(tmp, _NEW, mode, dir_fd=dfd)
        try:
            os.rename(tmp, name, src_dir_fd=dfd, dst_dir_fd=dfd)
        except BaseException:
            os.close(fd)
            with contextlib.suppress(OSError):
                os.unlink(tmp, dir_fd=dfd)
            raise
    return os.fdopen(fd, "wb")


def open_read(root: Path | str, path: Path | str, mode: str = "r") -> Any:
    """*path* below *root* opened for reading without following a link (the last name, or any folder on the way).
    ``mode``: ``"r"`` (text, UTF-8) or ``"rb"``. Something that is not a regular file is refused."""
    names, name = _split(root, path)
    with _walk(root, names, create=False) as dfd:
        try:
            fd = os.open(name, os.O_RDONLY | _NOFOLLOW | _CLOEXEC | getattr(os, "O_NONBLOCK", 0), dir_fd=dfd)
        except OSError as exc:
            _refuse_if_link(exc, str(path))
            raise
    if not stat.S_ISREG(os.fstat(fd).st_mode):  # a fifo or a device would hang or never end
        os.close(fd)
        raise Unsafe(f"{path} is not a regular file")
    return os.fdopen(fd, "rb") if "b" in mode else os.fdopen(fd, "r", encoding="utf-8", errors="replace")


def read_text(root: Path | str, path: Path | str) -> str:
    with open_read(root, path) as fh:
        return str(fh.read())


def read_bytes(root: Path | str, path: Path | str) -> bytes:
    with open_read(root, path, "rb") as fh:
        return bytes(fh.read())


def unlink(root: Path | str, path: Path | str) -> None:
    """Remove the file or link *path* below *root* (a link is removed, not what it points to); missing is fine."""
    names, name = _split(root, path)
    try:
        with _walk(root, names, create=False) as dfd:
            with contextlib.suppress(FileNotFoundError):
                os.unlink(name, dir_fd=dfd)
    except FileNotFoundError:
        pass


def rename(root: Path | str, src: Path | str, dst: Path | str) -> None:
    """Move the entry *src* to *dst*, both below *root* (a link moves as the link); *dst*'s folders are made."""
    s_names, s_name = _split(root, src)
    d_names, d_name = _split(root, dst)
    with _walk(root, s_names, create=False) as sfd, _walk(root, d_names, create=True) as dfd:
        os.rename(s_name, d_name, src_dir_fd=sfd, dst_dir_fd=dfd)


def move_children(root: Path | str, src: Path | str, dst: Path | str) -> list[str]:
    """Each entry of the folder *src* that *dst* does not have yet, moved into *dst* (links move as links; nothing is
    followed). Returns the names moved."""
    moved: list[str] = []
    with _walk(root, _parts(root, src), create=False) as sfd, _walk(root, _parts(root, dst), create=True) as dfd:
        with os.scandir(sfd) as it:
            names = sorted(e.name for e in it)
        for name in names:
            try:
                os.stat(name, dir_fd=dfd, follow_symlinks=False)
                continue  # already there: kept
            except FileNotFoundError:
                pass
            os.rename(name, name, src_dir_fd=sfd, dst_dir_fd=dfd)
            moved.append(name)
    return moved


def _rm(dfd: int, name: str) -> None:
    try:
        st = os.stat(name, dir_fd=dfd, follow_symlinks=False)
    except FileNotFoundError:
        return
    if not stat.S_ISDIR(st.st_mode):
        os.unlink(name, dir_fd=dfd)  # a file, or a link: the entry goes, never what a link points to
        return
    cfd = os.open(name, _DIR, dir_fd=dfd)
    try:
        with os.scandir(cfd) as it:
            children = [e.name for e in it]
        for child in children:
            _rm(cfd, child)
    finally:
        os.close(cfd)
    os.rmdir(name, dir_fd=dfd)


def remove_tree(root: Path | str, path: Path | str) -> None:
    """Remove *path* below *root* and everything in it. A link on the way is refused; a link as *path*, or inside it, is
    removed itself and never followed. Missing is fine."""
    names, name = _split(root, path)
    try:
        with _walk(root, names, create=False) as dfd:
            _rm(dfd, name)
    except FileNotFoundError:
        pass


def files(root: Path | str, path: Path | str | None = None, *, skip: tuple[str, ...] = ()) -> list[str]:
    """The regular files below the folder *path* (default *root*), as paths relative to it, never entering a link;
    folders named in *skip* (at any level) are not entered."""
    out: list[str] = []

    def walk(fd: int, rel: str) -> None:
        with os.scandir(fd) as it:
            entries = sorted((e.name for e in it))
        for name in entries:
            st = os.stat(name, dir_fd=fd, follow_symlinks=False)
            here = f"{rel}/{name}" if rel else name
            if stat.S_ISDIR(st.st_mode):
                if name in skip:
                    continue
                cfd = os.open(name, _DIR, dir_fd=fd)
                try:
                    walk(cfd, here)
                finally:
                    os.close(cfd)
            elif stat.S_ISREG(st.st_mode):
                out.append(here)

    with _walk(root, _parts(root, path) if path is not None else [], create=False) as top:
        walk(top, "")
    return out


def _link_stays_inside(rel_dir: str, target: str) -> bool:
    if not target or "\0" in target or posixpath.isabs(target):
        return False
    joined = posixpath.normpath(posixpath.join(rel_dir or ".", target))
    return joined != ".." and not joined.startswith("../") and joined != "."


def copy_tree(src: Path | str, dst_root: Path | str, dst: Path | str, *, ignore: tuple[str, ...] = (),
              within: Path | str | None = None) -> dict[str, list[str]]:
    """Copy the folder *src* to *dst* (below *dst_root*) without reading or writing through a link anywhere in either tree.

    A link in *src* is copied as a link when it is relative and its target, read as a path, stays inside *src*; any other
    link is left out. Other special files are left out. *ignore*: names (any level) that are not copied. A file already
    at its place in *dst* is refused (``FileExistsError``): copy into a folder that is new or empty.
    *within*: the folder *src* is in (the app's folder, for a starter or a spec pack): *src* is then opened by walking from
    *within* one name at a time without following a link, so a link on the way, or a path outside *within*, is refused.
    Without it *src* is opened as given (a project the person names: the top may be a link they chose).
    Returns ``{"copied": [...], "left_out": [...]}`` (paths below *src*)."""
    report: dict[str, list[str]] = {"copied": [], "left_out": []}
    sfd = _open_src(src, within)
    try:
        with _walk(dst_root, _parts(dst_root, dst), create=True) as dfd:
            _copy_dir(sfd, dfd, "", ignore, report)
    finally:
        os.close(sfd)
    return report


def _open_src(src: Path | str, within: Path | str | None) -> int:
    """An open handle on the folder *src*: walked from *within* without following a link when it is given."""
    if within is None:
        try:
            return os.open(src, os.O_RDONLY | getattr(os, "O_DIRECTORY", 0) | _CLOEXEC)
        except OSError as exc:
            _refuse_if_link(exc, str(src))
            raise
    names = _parts(within, src)
    fd = open_root(within)
    try:
        for name in names:
            nxt = _open_dir(fd, name, False)
            os.close(fd)
            fd = nxt
    except BaseException:
        os.close(fd)
        raise
    return fd


def _copy_dir(sfd: int, dfd: int, rel: str, ignore: tuple[str, ...], report: dict[str, list[str]]) -> None:
    with os.scandir(sfd) as it:
        entries = sorted((e.name for e in it))
    for name in entries:
        if name in ignore:
            continue
        here = f"{rel}/{name}" if rel else name
        st = os.stat(name, dir_fd=sfd, follow_symlinks=False)
        if stat.S_ISLNK(st.st_mode):
            target = os.readlink(name, dir_fd=sfd)
            if not _link_stays_inside(rel, target):
                report["left_out"].append(here)
                continue
            os.symlink(target, name, dir_fd=dfd)
            report["copied"].append(here)
        elif stat.S_ISDIR(st.st_mode):
            child_s = os.open(name, _DIR, dir_fd=sfd)
            try:
                child_d = _open_dir(dfd, name, True)
                try:
                    _copy_dir(child_s, child_d, here, ignore, report)
                finally:
                    os.close(child_d)
            finally:
                os.close(child_s)
        elif stat.S_ISREG(st.st_mode):
            if _copy_file(sfd, dfd, name):
                report["copied"].append(here)
        else:
            report["left_out"].append(here)


def _copy_file(sfd: int, dfd: int, name: str) -> bool:
    try:
        in_fd = os.open(name, os.O_RDONLY | _NOFOLLOW | _CLOEXEC | getattr(os, "O_NONBLOCK", 0), dir_fd=sfd)
    except OSError as exc:
        _refuse_if_link(exc, name)  # swapped for a link since it was listed
        raise
    try:
        st = os.fstat(in_fd)
        if not stat.S_ISREG(st.st_mode):
            return False
        mode = stat.S_IMODE(st.st_mode)
        out_fd = os.open(name, _NEW, mode, dir_fd=dfd)
        with os.fdopen(out_fd, "wb") as out, os.fdopen(os.dup(in_fd), "rb") as inp:
            while chunk := inp.read(1 << 20):
                out.write(chunk)
            os.fchmod(out.fileno(), mode)
        return True
    finally:
        os.close(in_fd)


def copy_file(src_root: Path | str, src: Path | str, dst_root: Path | str, dst: Path | str) -> None:
    """One regular file *src* (below *src_root*, read without following a link) to *dst* (below *dst_root*, renamed into
    place)."""
    write_bytes(dst_root, dst, read_bytes(src_root, src))
