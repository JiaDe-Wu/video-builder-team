"""``GET /board``: exactly the ``Board`` type of ui/src/types.ts, built from the runs' state plus what KiroCrew says
about their agents right now (cheap attribute reads), so the live parts stay live between ticks."""

from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import subprocess
from pathlib import Path
from typing import Any, Callable

from . import gitwork, safefs, sandbox
from .sessions import agent_fields, find_agent
from .team import ACTIVE, TeamRun, clean_risk, live_status
from .toollog import short

# The backend that Crew starts does not always have Homebrew on its PATH
FFMPEG = shutil.which("ffmpeg") or next((p for p in ("/opt/homebrew/bin/ffmpeg", "/usr/local/bin/ffmpeg") if Path(p).exists()), "ffmpeg")


def _sample_id(v: Any) -> str:
    """A gate option may show a sample film (the id of a film in the sample library); anything that is not a plain id is dropped."""
    return v if isinstance(v, str) and re.fullmatch(r"[\w.-]{1,80}", v) else ""


def _newest_first(runs: dict[str, TeamRun]) -> list[TeamRun]:
    """The runs the page lists, newest first: a run a person removed from the list (``hidden``) is not one of them."""
    shown = [r for r in runs.values() if not r.s.get("hidden")]
    return sorted(shown, key=lambda r: float(r.s.get("started_at") or 0), reverse=True)


def cards(runs: dict[str, TeamRun]) -> list[dict[str, Any]]:
    return [card(r) for r in _newest_first(runs)]


def build(runs: dict[str, TeamRun], selected: str | None, *, mgr: Any, scrub: Callable[[str], str],
          now: float, crew: Any = None) -> dict[str, Any]:
    """``run`` is the one asked for (``?run=``), else the newest active one, else the newest."""
    ordered = _newest_first(runs)
    pick = runs.get(selected) if selected else None
    if pick is not None and pick.s.get("hidden"):
        pick = None
    if pick is None:
        pick = next((r for r in ordered if not r.ended), ordered[0] if ordered else None)
    return {"at": now, "runs": [card(r) for r in ordered],
            "run": detail(pick, mgr=mgr, scrub=scrub, now=now, crew=crew) if pick is not None else None}


def _counted(run: TeamRun) -> list[str]:
    """The roles the run card counts: a fan-out template stands for its instances once it expanded."""
    return [k for k in run.order if not (run.is_template(k) and run.lane(k)["status"] == "expanded")]


def _parent(run: TeamRun) -> dict[str, Any] | None:
    up = run.s.get("parent")
    return {k: up.get(k) for k in ("id", "label", "option")} if isinstance(up, dict) and up.get("id") else None


def card(run: TeamRun) -> dict[str, Any]:
    s, t = run.s, run.s["tests"]
    up = _parent(run)
    return {"id": s["id"], "title": s["title"], "status": s["status"], "started_at": s["started_at"],
            "ended_at": s["ended_at"],
            "roles_done": sum(run.lane(k)["status"] in ("merged", "done") for k in _counted(run)),
            "roles_total": len(_counted(run)),
            "tests": {"passed": t["passed"], "failed": t["failed"], "total": t["total"]},
            "imported": bool(s.get("imported")), "parent": up["id"] if up else None, "branch": up["label"] if up else None}


def wall_s(run: TeamRun, now: float) -> float:
    """Its real elapsed time (a branch run's from the moment it split off), the time it spent ended left out."""
    s = run.s
    return round(max(0.0, (s["ended_at"] or now) - s["started_at"] - float(s.get("paused_s") or 0)), 1)


def wait_s(run: TeamRun, now: float) -> float:
    """How long the run sat at a person's gate (from the "waiting for a person" event to the approval or the person's send-back): the machine did
    not work then, and a run left overnight must not look slow. A gate still open counts up to *now* while the run is live."""
    total, opened = 0.0, None
    for e in run.events:
        k = e.get("kind")
        if k == "gate" and opened is None:
            opened = float(e.get("at") or 0)
        elif opened is not None and (k == "approved" or (k == "bounce" and e.get("from") == "person")):
            total += max(0.0, float(e.get("at") or 0) - opened)
            opened = None
    if opened is not None and not run.s.get("ended_at"):
        total += max(0.0, now - opened)
    return round(total, 1)


def film_metrics(wt: Path) -> dict[str, Any] | None:
    """docs/metrics.json that the deliver step (make the film and watch it) writes (tools/steps.py): the film's spec, the facts it cites, what nobody has heard."""
    try:
        d = json.loads((wt / "docs/metrics.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    return d if isinstance(d, dict) else None


def run_credits(run: TeamRun) -> float | None:
    """Its credits, as Kiro Crew reported them per finished round: a branch run's inherited rounds are its parent's."""
    known = [a["credits"] for k in run.order for a in run.lane(k)["attempts"]
             if a.get("credits") is not None and not a.get("inherited")]
    return round(sum(known), 3) if known else None


def cost_view(run: TeamRun, film: dict[str, Any] | None, credits: float | None, wall: float, wait: float) -> dict[str, Any] | None:
    """Cost card: what this run cost, compared with traditional production. The basis is the assumptions in the repository's knowledge/cost.json (credit price, quote per minute,
    workdays); a person can change them and the change takes effect. Before the film exists the length is estimated from the duration cap, afterwards the actual film is used. Without credits or without a configured basis, only what can be given is given."""
    repo = (run.team.get("starter_vars") or {}).get("VDLC_REPO")
    try:
        cfg = json.loads((Path(str(repo)) / "knowledge/cost.json").read_text(encoding="utf-8")) if repo else {}
    except (OSError, ValueError):
        cfg = {}
    if not cfg:
        return None
    price, per_min, days = cfg.get("credit_price"), cfg.get("traditional_per_minute"), cfg.get("traditional_workdays")
    spend = round(credits * price, 2) if (credits is not None and isinstance(price, (int, float))) else None
    mins, basis = None, ""
    if film and film.get("film", {}).get("duration_s"):
        mins, basis = round(film["film"]["duration_s"] / 60, 2), "actual duration of the final film"
    else:
        cap = None
        try:
            cap = json.loads((Path(run.s["run_wt"]) / "project.json").read_text(encoding="utf-8")).get("duration_cap_s")
        except (OSError, ValueError):
            pass
        if cap:
            mins, basis = round(float(cap) / 60, 2), "duration cap (replaced by the actual duration once the film exists)"
    trad = round(mins * per_min) if (mins and isinstance(per_min, (int, float))) else None
    saved = round(trad - spend) if (trad is not None and spend is not None) else None
    return {"credits": credits, "currency": str(cfg.get("currency_symbol") or "$"), "price": price, "spend": spend, "minutes": mins, "minutes_basis": basis,
            "traditional": trad, "saved": saved, "saved_pct": round(saved / trad * 100) if (saved is not None and trad) else None,
            "traditional_workdays": days, "machine_s": max(0.0, round(wall - wait, 1)), "wait_s": wait, "assumed": True,
            "note": "Calculated on assumptions, not an actual bill; the assumptions are in the repository's knowledge/cost.json and can be changed"}


def detail(run: TeamRun, *, mgr: Any, scrub: Callable[[str], str], now: float,
           crew: Any = None) -> dict[str, Any]:
    s, t = run.s, run.s["tests"]
    lanes = [lane(run, k, mgr=mgr, scrub=scrub, now=now) for k in run.order]
    kb = run.team.get("knowledge") or {}
    known = [ln["credits"] for ln in lanes if ln["credits"] is not None]
    return {
        "id": s["id"], "title": s["title"], "status": s["status"], "repo": s["repo"], "folder": s["run_wt"], "base": (s["base"] or "")[:7],
        "branch": s["branch"], "started_at": s["started_at"], "ended_at": s["ended_at"],
        "wall_s": wall_s(run, now),
        "wait_s": wait_s(run, now),
        "kpi": run.team.get("kpi") or ("film" if {"skeleton", "deliver"} <= set(run.order) else ""),  # the team snapshot of an old run has no kpi: infer it from whether the run has the skeleton and deliver steps
        "film": film_metrics(Path(s["run_wt"])),
        "cost": cost_view(run, film_metrics(Path(s["run_wt"])), round(sum(known), 3) if known else None, wall_s(run, now), wait_s(run, now)),
        "serial_s": round(sum(ln["active_s"] for ln in lanes), 1),
        "credits": round(sum(known), 3) if known else None,
        "roles": lanes,
        # a fan-out template keeps its own edges; its instances get the same ones (upstream → instance → downstream)
        "edges": [[dep, k] for k in run.order for dep in run.deps_of(k)],
        "parent": _parent(run),
        "branches": [{k: b.get(k) for k in ("id", "label", "option")} for b in s.get("branches") or []],
        "team": {"name": run.team.get("name") or "", "orchestrator": run.team.get("orchestrator") or "kirocrew-team"},
        "ownership": s.get("ownership"), "review_rounds": int(s.get("review_rounds") or 0),
        "gate_notes": dict(s.get("gate_notes") or {}),
        "gate_discuss": bool(run.team.get("defaults", {}).get("gate_discuss")),
        "plan_skip": dict(s.get("plan_skip") or {}),
        "overruled": dict(s["overruled"]) if s.get("overruled") else None,
        "sign_block": run.sign_block(),
        "tests": {"at": t["at"], "command": t.get("command", ""), "cases": [_case(c) for c in t["cases"]],
                  "passed": t["passed"], "failed": t["failed"], "total": t["total"],
                  "history": [{"at": h["at"], "passed": h["passed"], "failed": h["failed"]} for h in t["history"]]},
        "merges": [{k: m.get(k) for k in ("role", "sha", "at", "status", "files", "note")} for m in s["merges"]],
        "events": [{**e, "data": e.get("data")} for e in run.events if not (e.get("kind") == "violation" and any(p in str(e.get("text", "")) for p in gitwork.HOST_PREFIXES))],
        "standards": list(s.get("standards") or []),
        "roster": [dict(x) for x in s["roster"]] if s.get("roster") else None,
        "imported": dict(s["imported"]) if s.get("imported") else None,
        "signoff": dict(s["signoff"]) if s.get("signoff") else None,
        "requirement": s.get("requirement") or "",
        "knowledge": {"source": (crew.knowledge_view(str(kb.get("source") or "")) if crew is not None else None)
                      or (source_row(str(kb["source"]), None) if kb.get("source") else None),
                      "hits": knowledge_hits(run, mgr, scrub, str(kb.get("data_dir") or ""))},
        "crew_members": crew_members(run, crew),
        **team_view(run),
        "media": media_list(Path(s["run_wt"])) + lane_media(run),
    }


def team_view(run: TeamRun) -> dict[str, Any]:
    """What the page draws from the team file instead of the AI-DLC defaults: its phases (with their gates), the
    members it uses (display names from ``member_names``) and which views it shows. A team without them gets empty
    lists and the CTO view: the page then keeps its AI-DLC defaults."""
    out: dict[str, Any] = {"phases": [], "experts": []}
    phases = run.team.get("phases")
    if isinstance(phases, list) and phases:
        out["phases"] = [{"key": str(p.get("key", "")), "n": str(p.get("n", "")), "title": str(p.get("title", "")),
                          "en": str(p.get("en", "")), "gates": [str(g) for g in (p.get("gates") or [])]}
                         for p in phases if isinstance(p, dict) and p.get("key")]
    names = run.team.get("member_names")
    if isinstance(names, dict) and names:
        seen: list[str] = []
        for k in run.order:
            if run.tool_of(k) is not None:  # tool node: a command, nobody's expertise
                continue
            m = run.roles[k].get("aidlc_agent") or run.roles[k].get("member")
            if isinstance(m, str) and m and m not in seen:
                seen.append(m)
        out["experts"] = [{"key": m, "name": str(names.get(m) or m)} for m in seen]
    return out


MEDIA_GLOBS = (("renders", "*.mp4", "video"), ("renders", "*_sheets/*.jpg", "image"), ("docs/sheets", "*.jpg", "image"),
               ("docs/sheets", "*.png", "image"), ("build/sheet", "contact.jpg", "image"), ("build/frames", "*.png", "image"),
               ("assets/gen/keys", "*.jpg", "image"))
REVIEW_SHEETS = ("marks", "cuts", "phone", "tr-", "scrub", "every", "lines", "bars", "picked", "wave")


def media_stage(rel: str) -> str:
    """The board groups pictures by it: Directions, World, Storyboard, Key frames, Animatic, Final film, Review, Contact sheet, Still frames (the identifiers of the UI's MediaStage type)."""
    name = rel.rsplit("/", 1)[-1].lower()
    if rel.startswith("renders/"):
        if "_sheets/" in rel:
            return "Review"
        if any(w in name for w in ("delivery", "final", "sound")):
            return "Final film"
        return "Animatic" if any(w in name for w in ("draft", "animatic", "preview")) else "Final film"
    if rel.startswith("docs/sheets/"):
        if name.startswith("1.2"):
            return "Directions"
        if name.startswith("2.2"):
            return "World"
        if name.startswith("2.6"):
            return "Storyboard"
        return "Review" if name.startswith(REVIEW_SHEETS) else "Still frames"
    if rel.startswith(("build/frames/", "assets/gen/keys/")):
        return "Key frames"
    return "Contact sheet" if rel.startswith("build/sheet/") else "Still frames"
MEDIA_KINDS = {".mp4": ("video", "video/mp4"), ".jpg": ("image", "image/jpeg"), ".jpeg": ("image", "image/jpeg"),
               ".png": ("image", "image/png")}


def media_list(wt: Path, limit: int = 60, globs: tuple = ()) -> list[dict[str, Any]]:
    """The cuts and stills in the run branch's working folder (renders, contact sheets, key frames), newest first.
    Big files live in the run's shared folder; the links in the worktree lead there."""
    found: list[dict[str, Any]] = []
    for folder, pattern, kind in globs or MEDIA_GLOBS:
        base = wt / folder
        if not base.exists():
            continue
        for f in sorted(base.glob(pattern)):
            try:
                st = f.stat()
            except OSError:
                continue
            rel = f"{folder}/{f.relative_to(base).as_posix()}"
            found.append({"path": rel, "kind": kind, "bytes": st.st_size, "mtime": st.st_mtime,
                          "label": f.name if folder != "build/frames" else f"Key frame {f.stem}", "stage": media_stage(rel),
                          "role": None})
    found.sort(key=lambda m: (m["kind"] != "video", -m["mtime"]))
    return found[:limit]


# Pictures in a role's own working directory that are not merged into the run branch yet: only folders that each working directory has its own copy of (renders and build are shared, so the run branch's copy is the one)
LANE_MEDIA = (("docs/sheets", "*.jpg", "image"), ("docs/sheets", "*.png", "image"), ("assets/gen/keys", "*.jpg", "image"))
LANE_SHOWN = ("running", "fixing", "stalled", "awaiting_approval", "done", "failed", "conflict")


def lane_media(run: TeamRun, limit: int = 24) -> list[dict[str, Any]]:
    """Contact sheets and keyframes in the working directory of a role that is working, finished but not merged yet, or failed: with the role set, and a label saying whose they are and that they are not merged."""
    out: list[dict[str, Any]] = []
    for key in run.order:
        lane = run.lane(key)
        wt = lane.get("worktree")
        if not wt or lane.get("status") not in LANE_SHOWN:
            continue
        for m in media_list(Path(wt), limit=limit, globs=LANE_MEDIA):
            out.append(dict(m, role=key, label=f"{m['label']} ({run.title(key)}, not merged yet)"))
    out.sort(key=lambda m: -m["mtime"])
    return out[:limit]


def media_file(wt: Path, rel: Any) -> tuple[Path, str] | None:
    """A file the media panel may show: one of ``media_list``'s, by its relative path; None otherwise."""
    if not isinstance(rel, str) or not rel or rel.startswith("/") or ".." in rel.split("/"):
        return None
    if not any(rel.startswith(folder + "/") and Path(rel[len(folder) + 1:]).match(pattern) for folder, pattern, _ in MEDIA_GLOBS):
        return None
    path = wt / rel
    kind = MEDIA_KINDS.get(path.suffix.lower())
    if kind is None or not path.is_file():
        return None
    return path, kind[1]


def poster_file(wt: Path, rel: Any, *, root: Path | None = None, cache: Path | None = None) -> Path | None:
    """The poster frame of a final film (the most representative of 90 frames taken after the first second, 640 wide), cached in *cache* (the run's build/posters/) and replaced when the film is rewritten.
    None when it is not a final film or ffmpeg cannot extract it.

    The film is what the role sessions made: ffmpeg reads it in Kiro Crew's sandbox (a crafted file can make ffmpeg
    open others), and writes the frame to its standard output; the app writes the cache file itself, below *root*,
    without following a link. The film must be the run's own file (its folder: ``<runs>/<rid>``)."""
    found = media_file(wt, rel)
    if found is None or found[1] != "video/mp4":
        return None
    root = Path(root) if root is not None else wt
    cache = Path(cache) if cache is not None else wt / "build" / "posters"
    try:
        src = found[0].resolve(strict=True)
        src.relative_to((wt.parents[1] if len(wt.parents) > 1 else wt).resolve())
        st = src.stat()
    except (OSError, ValueError):
        return None
    key = hashlib.sha1(f"{rel}:{st.st_mtime_ns}:{st.st_size}".encode()).hexdigest()[:16]
    out = cache / f"{key}.jpg"
    try:
        if safefs.kind(root, out) == "file":
            return out
    except OSError:
        return None
    env = {"PATH": os.pathsep.join([str(Path(FFMPEG).parent), "/usr/bin", "/bin"]), "HOME": os.environ.get("HOME", "/tmp"),
           "LANG": "en_US.UTF-8"}
    for at in ("1", "0"):
        try:
            done = sandbox.run_sync([FFMPEG, "-nostdin", "-v", "error", "-ss", at, "-i", str(src), "-vf", "thumbnail=90,scale=640:-2",
                                     "-frames:v", "1", "-f", "image2pipe", "-c:v", "mjpeg", "pipe:1"], env=env, timeout=60)
        except (sandbox.SandboxUnavailable, OSError, subprocess.SubprocessError):
            return None
        if done.returncode == 0 and done.stdout:
            try:
                safefs.write_bytes(root, out, done.stdout)
            except OSError:
                return None
            return out
    return None


def crew_members(run: TeamRun, crew: Any) -> list[str] | None:
    """The team's members on Crew's "Agents" page (its workspace): now, for a run still going; as they were when it
    ended, for one that is over (none known for runs that ended before rosters were kept, or a team without one)."""
    if not run.team.get("workspace"):
        return None
    if run.ended:
        kept = run.s.get("crew_members")
        return list(kept) if isinstance(kept, list) else None
    names = crew.member_names(run.team["workspace"]) if crew is not None else None
    return sorted(names) if names is not None else None


def source_row(name: str, row: dict[str, Any] | None) -> dict[str, Any]:
    """A knowledge source as the page shows it (KnowledgeSource): *row* is Crew's, None while not read, {} when absent."""
    spend = (row or {}).get("spend") if isinstance((row or {}).get("spend"), dict) else {}
    return {"name": name, "present": None if row is None else bool(row), "items": (row or {}).get("item_count"),
            "status": str((row or {}).get("sync_status") or ""), "files_total": spend.get("files_total"),
            "files_done": spend.get("files_done"), "path": str((row or {}).get("uri") or "").replace(str(Path.home()), "~")}


def knowledge_hits(run: TeamRun, mgr: Any, scrub: Callable[[str], str], data_dir: str) -> list[dict[str, Any]]:
    """What the roles looked up: their knowledge search calls, and their reads of the knowledge base's data files."""
    hits_of = getattr(mgr, "knowledge_hits", None)
    history = getattr(mgr, "history", None) or getattr(getattr(mgr, "ses", None), "history", None)
    marker = "/".join(Path(data_dir).expanduser().parts[-2:]) if data_dir else ""
    out: list[dict[str, Any]] = []
    for k in run.order:
        for att in run.lane(k)["attempts"]:
            aid = att.get("agent")
            if not aid:
                continue
            for h in (hits_of(aid) if hits_of is not None else []):
                out.append({"role": k, "at": h.get("at"), "kind": "search", "text": scrub(str(h.get("detail") or ""))})
            if marker and history is not None and str(aid).startswith("s-"):
                for c in history(aid):  # reading a data file, or copying it into the project (cp …/data/x.json …)
                    detail = str(c.get("detail") or "")
                    if c.get("tool") != "Knowledge search" and marker in detail:
                        names = re.findall(re.escape(marker) + r"/([\w.-]+)", detail)
                        out.append({"role": k, "at": c.get("at"), "kind": "data",
                                    "text": ", ".join(dict.fromkeys(names)) or detail.rsplit("/", 1)[-1].split(":")[0]})
    out.sort(key=lambda h: float(h.get("at") or 0))
    return out[-60:]


def _case(c: dict[str, Any]) -> dict[str, Any]:
    return {k: c.get(k) for k in ("id", "ac", "name", "file", "status", "owner", "ms", "message")}


def _duration(att: dict[str, Any], live: dict[str, Any] | None, now: float) -> float:
    """An attempt's own working time: not while it waits in KiroCrew's queue, up to now while it runs."""
    if (live is not None and live["queued"]) or att.get("queued"):  # waiting in a queue is not working
        return 0.0
    return max(0.0, float(att.get("ended") or now) - float(att.get("started") or att.get("requested_at") or now))


def lane(run: TeamRun, key: str, *, mgr: Any, scrub: Callable[[str], str], now: float) -> dict[str, Any]:
    role, ln = run.roles[key], run.lane(key)
    atts = ln["attempts"]
    att = atts[-1] if atts else None
    live = None
    if att is not None and att.get("agent") and not att.get("ended"):
        info = find_agent(mgr, att["agent"])
        live = agent_fields(info) if info is not None else None
    status = ln["status"]
    if status in ACTIVE and live is not None and not live["done"]:
        status = live_status(att["kind"], live)
    own = [a for a in atts if not a.get("inherited")]  # a branch run's inherited rounds are counted on its parent
    credits = [a["credits"] for a in own if a.get("credits") is not None]
    defaults = run.team.get("defaults", {})
    queued_tool = run.tool_of(key) is not None and att is not None and bool(att.get("queued"))
    return {
        "key": key, "title": run.title(key), "emoji": role.get("emoji", ""),
        "model": "" if run.tool_of(key) is not None else role.get("model") or defaults.get("model") or "", "status": status,
        "depends_on": list(role["depends_on"]), "writable": list(role["writable"]), "attempt": max(1, len(atts)),
        "agent": agent(att, live, mgr=mgr, scrub=scrub, now=now) if att is not None and att.get("agent") else None,
        "worktree": ln["worktree"], "branch": ln["branch"], "files": [f for f in ln["files"] if not gitwork.is_host_path(f["path"])], "lines": dict(ln["lines"]),
        "commits": list(ln["commits"]), "violations": [p for p in ln["violations"] if not gitwork.is_host_path(p)],
        "owns_tests": [c["id"] for c in run.s["tests"]["cases"] if c.get("owner") == key],
        "started_at": ln["started_at"], "done_at": ln["done_at"],
        "active_s": round(sum(_duration(a, live if a is att else None, now) for a in own), 1),
        "credits": round(sum(credits), 3) if credits else None, "summary": ln["summary"],
        "phase": role.get("phase") or "", "stage": role.get("stage") or "", "mission": role.get("mission") or "",
        "aidlc_agent": role.get("aidlc_agent") or "", "gate": ln.get("gate") if role.get("gate") == "human" else None,
        "gate_label": role.get("gate_label") or "", "gate_preset": str(role.get("gate_preset") or ""),
        "gate_tip": str(role.get("gate_tip") or ""),
        "gate_revise_preset": str(role.get("gate_revise_preset") or ""),
        "gate_revise_risk": clean_risk(role.get("gate_revise_risk")),
        "kinds": [a["kind"] for a in atts],
        "session": _session(atts, mgr),
        "icon": str(role.get("icon") or key),
        "assignment": run.assignment(key),
        "doing": ("queued: waiting for other tools to finish (one at a time)" if queued_tool else ("a person is talking to it in the session: it is done only when its reply says DONE:, downstream is waiting" if (live is not None and live.get("talking")) else ("dispatched, waiting for its turn in Kiro Crew (queue time is not limited; the budget starts counting when its turn comes)" if (live is not None and not live["done"] and not live["queued"] and live["tool_total"] == 0 and not live["text"] and run.tool_of(key) is None) else str((att or {}).get("label") or run.assignment(key))))),
        "member": role.get("member") or "", "member_kind": _member_kind(atts, mgr),
        "deployed": dict(ln["deployed"]) if ln.get("deployed") else None,
        "optional": bool(role.get("optional")), "overrule": bool(ln.get("overrule")),
        "awaiting_member": str(ln.get("awaiting_member") or "") or None,
        "delivery_gate": bool(role.get("delivery")),
        "questions": [dict(q, multi=bool(q.get("multi")), branch=bool(q.get("branch")),
                           options=[dict(o, label=o.get("label") or "", form=o.get("form") or "", sample=_sample_id(o.get("sample"))) for o in q["options"]])
                      for q in (run.s.get("questions") or {}).get(key) or []],
        "answers": [{**{k: a[k] for k in ("id", "choice", "option", "text", "differs")}, "choices": list(a.get("choices") or [a["choice"]])}
                    for a in (run.s.get("answers") or {}).get(key) or []],
        "talk": [{k: x.get(k) for k in ("who", "text", "at", "changed")} for x in (run.s.get("talks") or {}).get(key) or []],
        "can_discuss": role.get("gate") == "human" and run.discuss_allowed(key),
        "template": role.get("template") or None,  # a fan-out instance: the template it was made from
        "instances": list(ln.get("instances") or []),  # a fan-out template: what it became, in order
        "inherited": bool(ln.get("inherited")),  # a branch run: done before the split (its rounds are the parent's)
    }


def _member_kind(atts: list[dict[str, Any]], mgr: Any) -> str | None:
    """How the role's session was booted: as its Crew member, from the template of that name, or Crew's default."""
    agent_of = getattr(mgr, "agent_of", None)
    for att in reversed(atts):
        got = agent_of(att.get("agent")) if agent_of is not None and att.get("agent") else None
        if got:
            return got.get("kind") or "default"
    return None


def _session(atts: list[dict[str, Any]], mgr: Any) -> str | None:
    """The Kiro Crew session the role works in (the session runner), for "Open the session in Crew". The slot is remembered on the
    attempt the first time the manager knows it (a finished agent is forgotten by the manager); a session Crew has since
    dropped is not offered, because opening it fails with "Could not open the target session"."""
    slot_of = getattr(mgr, "slot_of", None)
    gone = getattr(mgr, "gone_slots", None)
    dropped = gone() if callable(gone) else set()
    for att in reversed(atts):
        for aid in [att.get("agent"), *att.get("dead", [])]:
            slot = slot_of(aid) if (aid and slot_of is not None) else None
            if slot:
                att["slot"] = slot
                return None if slot in dropped else slot
        if att.get("slot"):
            return None if str(att["slot"]) in dropped else str(att["slot"])
    return None


def agent(att: dict[str, Any], live: dict[str, Any] | None, *, mgr: Any, scrub: Callable[[str], str],
          now: float) -> dict[str, Any]:
    """AgentLive for the lane's current (or last) attempt: live from its session, else what was kept when it ended."""
    snap = att.get("snap") or {}
    aid = att["agent"]
    started = float((live or {}).get("started") or att.get("started") or att.get("requested_at") or now)
    recent = list(mgr.recent(aid)) if mgr is not None else []
    if live is not None:
        tail = (live["text"] or live["result"]).strip()
        view = {"turns": live["turns"], "tool_count": live["tool_count"], "last_tool": short(scrub(live["last_tool"])),
                "last_activity": live["last_activity"], "text_tail": tail[-300:] or None,
                "queued_reason": live["queued_reason"] if live["queued"] else None, "error": live["error"] or att.get("error")}
    else:
        view = {k: snap.get(k) for k in ("turns", "tool_count", "last_tool", "last_activity", "text_tail")}
        view.update(turns=view["turns"] or 0, tool_count=view["tool_count"] or 0, last_tool=view["last_tool"] or "",
                    queued_reason=None, error=att.get("error"))
    return {"id": aid, "turns": view["turns"], "tool_count": view["tool_count"], "last_tool": view["last_tool"],
            "last_activity": view["last_activity"], "started": started,
            "elapsed_s": round(max(0.0, float(att.get("ended") or now) - started), 1),
            "queued_reason": view["queued_reason"], "error": view["error"],
            "recent_tools": recent or list(snap.get("recent_tools") or []), "text_tail": view["text_tail"],
            "credits": att.get("credits")}


def pending_gate(run: TeamRun) -> dict[str, Any] | None:
    """The person's gate the run waits at now (or is discussing at), the first in team order; None when none."""
    for k in run.order:
        g = run.lane(k).get("gate")
        if run.roles[k].get("gate") == "human" and g in ("pending", "discussing"):
            return {"role": k, "label": run.roles[k].get("gate_label") or run.title(k), "state": g}
    return None


def delivered_cut(media: list[dict[str, Any]]) -> str | None:
    """The film a run has delivered so far: its newest cut of stage "Final film" in the run branch (None before there is one)."""
    return next((m["path"] for m in media if m["kind"] == "video" and m["stage"] == "Final film" and m.get("role") is None), None)


def branches_view(runs: dict[str, TeamRun], run: TeamRun, *, now: float) -> dict[str, Any]:
    """``GET /runs/<id>/branches``: a run that split at a gate (asked for itself or through any of its branches), and
    each branch run as the page compares them: where it is, its time and credits (its own, not the parent's), the gate
    it waits at, its pictures, its sign-off and its film."""
    up = run.s.get("parent")
    root = runs.get(str(up.get("id"))) if isinstance(up, dict) and up.get("id") in runs else run
    listed = [b for b in root.s.get("branches") or [] if b.get("id") in runs]
    seen = {b["id"] for b in listed}
    listed += [{"id": r.rid, "label": r.s["parent"].get("label"), "option": r.s["parent"].get("option")}
               for r in sorted(runs.values(), key=lambda r: float(r.s.get("started_at") or 0))
               if isinstance(r.s.get("parent"), dict) and r.s["parent"].get("id") == root.rid and r.rid not in seen]
    out = []
    for b in listed:
        br = runs[b["id"]]
        media = media_list(Path(br.s["run_wt"])) + lane_media(br)
        out.append({"id": br.rid, "label": b.get("label") or "", "option": b.get("option") or "", "title": br.s["title"],
                    "status": br.s["status"], "wall_s": wall_s(br, now), "credits": run_credits(br),
                    "gate": pending_gate(br), "media": media,
                    "signoff": dict(br.s["signoff"]) if br.s.get("signoff") else None, "delivery": delivered_cut(media)})
    return {"parent": {"id": root.rid, "title": root.s["title"], "status": root.s["status"]}, "branches": out}
