# -*- coding: utf-8 -*-
"""
Run statistics: from the production-team app's run records (<runs>/<rid>/run.json and events.jsonl), compute how many minutes and how many credits each node actually took;
write knowledge/run-stats.json and knowledge/run-stats.md (both are generated: do not edit by hand, rerun this tool).
The Director quotes it when writing the feasibility table at 1.2; tools/steps.py prep writes a summary of the current version into docs/0-prep.md.

  python3 tools/runstats.py                  read the default runs directory (~/.kiro/crew/apps/video-builder-team/data/runs) and write the two files
  python3 tools/runstats.py --runs DIR       read a different runs directory
  python3 tools/runstats.py --json           print JSON only, write no files (used by the app's /library/stats)

Definitions (to change a definition, change it here):
  attempt         one round of work by one node in one run: the first start, a rework after a send-back, a discussion at a gate, one run of a tool each count as one
  time            minutes of an attempt from started to ended: excludes queueing and waiting for approval; attempts that have not ended are not counted
  lane            all attempts of one node in one run; the time and credits of a lane are the sum of its attempts; nodes that never started or were skipped do not count
  credits         credits recorded by the Crew session; tool nodes have no credits; an attempt that ended without recording credits (stopped, errored) keeps that lane out of the credits statistics, and the number of such attempts is listed separately
  send-back rate  lanes with rework / lanes. Rework = fix (tests failed), conflict (merge conflict), review (changed after a review), revise (rewritten after comments);
                  a tool node that ran more than once also counts
  success rate    lanes that were merged or done (merged, done) / lanes that have an outcome (merged, done, failed, stopped)
  to G0           from the start of the run until the Kickoff gate waits for approval (the first gate event of that gate in events.jsonl); credits are those of the attempts that started before that
  whole run       from the start of the run to its end (for a run not yet finished, to the last record), minus pauses; waiting for a person = the time at each gate from waiting for approval to approval
  team version    the version of the team file at run time: v1 has 33 nodes, v2 has 31; node keys differ, so the two versions are counted separately and not merged
"""
from __future__ import annotations

import argparse
import json
import re
import statistics
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_RUNS = Path.home() / ".kiro/crew/apps/video-builder-team/data/runs"
RID = re.compile(r"^r[0-9a-z]{4,24}$")
REWORK = ("fix", "conflict", "review", "revise")
OK = ("merged", "done")
SETTLED = OK + ("failed", "stopped")
TZ = timezone(timedelta(hours=8))


# ---------- reading ----------

def jread(p: Path, default=None):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def events_of(p: Path) -> list:
    try:
        lines = p.read_text(encoding="utf-8", errors="replace").splitlines()
    except OSError:
        return []
    seen = {}
    for ln in lines:
        try:
            ev = json.loads(ln)
        except ValueError:
            continue
        if isinstance(ev, dict) and isinstance(ev.get("seq"), int):
            seen[ev["seq"]] = ev  # after a restart the same event may have been written twice: the later one wins
    return [seen[k] for k in sorted(seen)]


def load_runs(runs: Path) -> list:
    """[(contents of run.json, all events)], ordered by start time. Runs that cannot be read, or whose id does not match the directory name, are skipped."""
    out = []
    if not runs.is_dir():
        return out
    for d in sorted(runs.iterdir()):
        if not (d.is_dir() and RID.match(d.name)):
            continue
        s = jread(d / "run.json")
        if not isinstance(s, dict) or s.get("id") != d.name or not isinstance(s.get("lanes"), dict):
            continue
        out.append((s, events_of(d / "events.jsonl")))
    out.sort(key=lambda x: num(x[0].get("started_at")) or 0)
    return out


# ---------- helpers ----------

def num(x):
    return float(x) if isinstance(x, (int, float)) and not isinstance(x, bool) else None


def r2(x):
    return None if x is None else round(float(x), 2)


def rate(a: int, b: int):
    return round(a / b, 3) if b else None


def dist(xs: list) -> dict:
    xs = [float(x) for x in xs if x is not None]
    if not xs:
        return {"n": 0, "median": None, "mean": None}
    return {"n": len(xs), "median": r2(statistics.median(xs)), "mean": r2(sum(xs) / len(xs))}


def iso(t) -> str | None:
    t = num(t)
    return datetime.fromtimestamp(t, TZ).strftime("%Y-%m-%d %H:%M") if t else None


def version_of(s: dict) -> tuple:
    """(group key v1 / v2, number of nodes, the version written in the team file)."""
    team = s.get("team") if isinstance(s.get("team"), dict) else {}
    raw = team.get("version")
    try:
        major = int(float(str(raw)))
    except (TypeError, ValueError):
        major = None
    return (f"v{major}" if major else "v?"), len(team.get("roles") or []), raw


def roles_of(s: dict) -> list:
    team = s.get("team") if isinstance(s.get("team"), dict) else {}
    return [r for r in team.get("roles") or [] if isinstance(r, dict) and isinstance(r.get("key"), str)]


# ---------- one run ----------

def lane_record(role: dict, lane: dict) -> dict | None:
    """The record of one node in one run; None if it never started."""
    atts = [a for a in lane.get("attempts") or [] if isinstance(a, dict) and num(a.get("started"))]
    if not atts:
        return None
    tool = bool(role.get("tool"))
    mins, credits, missing, kinds = [], [], 0, {}
    for a in atts:
        k = str(a.get("kind") or "work")
        kinds[k] = kinds.get(k, 0) + 1
        start, end = num(a.get("started")), num(a.get("ended"))
        if end is None:
            continue
        mins.append(max(0.0, (end - start) / 60))
        c = num(a.get("credits"))
        if c is not None:
            credits.append(c)
        elif not tool and k != "tool":
            missing += 1
    status = str(lane.get("status") or "")
    return {
        "status": status, "attempts": len(atts), "attempt_min": [r2(m) for m in mins], "min": r2(sum(mins)),
        "credits": r2(sum(credits)) if credits and not missing else None, "credits_missing": missing, "kinds": kinds,
        "bounced": any(k in REWORK for k in kinds) or (tool and kinds.get("tool", 0) > 1),
    }


def run_record(s: dict, events: list) -> dict:
    vkey, nodes, raw = version_of(s)
    roles = roles_of(s)
    lanes = s.get("lanes") or {}
    t0 = num(s.get("started_at")) or 0.0
    gated = [r for r in roles if r.get("gate")]
    g0 = next((r for r in gated if r.get("gate_label") == "Kickoff"), gated[0] if gated else None)
    reached, decided = {}, {}
    for ev in events:
        role, at = ev.get("role"), num(ev.get("at"))
        if at is None or not isinstance(role, str):
            continue
        if ev.get("kind") == "gate":
            reached.setdefault(role, at)
        elif ev.get("kind") == "approved" and role in reached:
            decided.setdefault(role, at)
    last = max([num(s.get("ended_at")) or 0.0] + [num(ev.get("at")) or 0.0 for ev in events]
               + [num(a.get("ended")) or 0.0 for ln in lanes.values() if isinstance(ln, dict) for a in ln.get("attempts") or []
                  if isinstance(a, dict)])
    end = num(s.get("ended_at")) or last or t0
    paused = num(s.get("paused_s")) or 0.0
    gates, waits = [], 0.0
    for r in gated:
        k = r["key"]
        at = reached.get(k)
        if at is None and isinstance(lanes.get(k), dict) and lanes[k].get("gate") in ("pending", "approved"):
            at = num(lanes[k].get("done_at"))
        if at is None:
            continue
        done = decided.get(k)
        wait = ((done if done is not None else end) - at) / 60
        waits += max(0.0, wait)
        gates.append({"role": k, "label": r.get("gate_label") or r.get("title") or k, "reached_min": r2((at - t0) / 60),
                      "decided_min": r2((done - t0) / 60) if done is not None else None, "wait_min": r2(max(0.0, wait))})
    g0_at = None
    if g0 is not None:
        g0_at = next((g for g in gates if g["role"] == g0["key"]), {}).get("reached_min")
    atts = [a for ln in lanes.values() if isinstance(ln, dict) for a in ln.get("attempts") or []
            if isinstance(a, dict) and num(a.get("started"))]
    before = [a for a in atts if g0_at is not None and (num(a["started"]) - t0) / 60 < g0_at]
    recs = {}
    for r in roles:
        rec = lane_record(r, lanes.get(r["key"]) or {})
        if rec is not None:
            recs[r["key"]] = rec
    skipped = [r["key"] for r in roles if (lanes.get(r["key"]) or {}).get("status") == "skipped"]
    wall = max(0.0, (end - t0 - paused) / 60)
    return {
        "id": s.get("id"), "title": s.get("title") or "", "version": vkey, "team_version": raw, "nodes": nodes,
        "status": s.get("status") or "", "started": iso(t0), "ended": iso(s.get("ended_at")),
        "wall_min": r2(wall), "wait_min": r2(waits), "team_min": r2(max(0.0, wall - waits)),
        "g0": {"role": g0["key"] if g0 else None, "reached": g0_at is not None, "wall_min": g0_at,
               "credits": r2(sum(num(a.get("credits")) or 0.0 for a in before)) if g0_at is not None else None,
               "attempts": len(before) if g0_at is not None else None},
        "total": {"credits": r2(sum(num(a.get("credits")) or 0.0 for a in atts)), "attempts": len(atts),
                  "active_min": r2(sum(x["min"] or 0.0 for x in recs.values())), "lanes_run": len(recs),
                  "lanes_ok": sum(1 for x in recs.values() if x["status"] in OK),
                  "lanes_failed": sum(1 for x in recs.values() if x["status"] in ("failed", "stopped")),
                  "lanes_skipped": len(skipped), "credits_missing": sum(x["credits_missing"] for x in recs.values())},
        "gates": gates, "skipped": skipped, "lanes": recs,
    }


# ---------- aggregation ----------

def role_stats(role: dict, recs: list, skipped: int) -> dict:
    tool = bool(role.get("tool"))
    settled = [x for x in recs if x["status"] in SETTLED]
    credit_lanes = [x["credits"] for x in recs if x["credits"] is not None]
    return {
        "key": role["key"], "title": role.get("title") or role["key"], "node": "tool" if tool else "agent",
        "gate": role.get("gate_label") if role.get("gate") else None,
        "runs": len(recs), "skipped": skipped,
        "attempt_min": dist([m for x in recs for m in x["attempt_min"]]),
        "lane_min": dist([x["min"] for x in recs]),
        "lane_credits": None if tool else dist(credit_lanes),
        "attempts_per_lane": dict(dist([x["attempts"] for x in recs]), max=max([x["attempts"] for x in recs], default=None)),
        "bounce_rate": rate(sum(1 for x in recs if x["bounced"]), len(recs)),
        "success_rate": rate(sum(1 for x in settled if x["status"] in OK), len(settled)), "settled": len(settled),
        "credits_missing": sum(x["credits_missing"] for x in recs),
        "kinds": {k: sum(x["kinds"].get(k, 0) for x in recs) for k in sorted({k for x in recs for k in x["kinds"]})},
    }


def compute(runs_dir: Path) -> dict:
    loaded = load_runs(runs_dir)
    runs = [run_record(s, ev) for s, ev in loaded]
    versions = {}
    for (s, _), rec in zip(loaded, runs):
        v = versions.setdefault(rec["version"], {"states": [], "runs": []})
        v["states"].append(s)
        v["runs"].append(rec)
    out_versions = {}
    for vkey in sorted(versions, key=lambda k: (k == "v?", k)):
        v = versions[vkey]
        latest_roles = roles_of(v["states"][-1])
        order = [r["key"] for r in latest_roles]
        meta = {r["key"]: r for r in latest_roles}
        for s in v["states"]:  # nodes that exist only in older runs go last
            for r in roles_of(s):
                if r["key"] not in meta:
                    meta[r["key"]] = r
                    order.append(r["key"])
        rows = []
        for k in order:
            recs = [r["lanes"][k] for r in v["runs"] if k in r["lanes"]]
            rows.append(role_stats(meta[k], recs, sum(1 for r in v["runs"] if k in r["skipped"])))
        rs = v["runs"]
        out_versions[vkey] = {
            "label": f"{vkey} ({len(latest_roles)} nodes)", "nodes": len(latest_roles), "team_version": rs[-1]["team_version"],
            "runs": len(rs), "run_ids": [r["id"] for r in rs],
            "summary": {
                "g0_wall_min": dist([r["g0"]["wall_min"] for r in rs]), "g0_credits": dist([r["g0"]["credits"] for r in rs]),
                "wall_min": dist([r["wall_min"] for r in rs]), "team_min": dist([r["team_min"] for r in rs]),
                "credits": dist([r["total"]["credits"] for r in rs]),
            },
            "roles": rows,
        }
    latest = runs[-1]["version"] if runs else None
    return {"generated_at": datetime.now(TZ).strftime("%Y-%m-%d %H:%M"), "runs_dir": str(runs_dir), "rules": "see the top of tools/runstats.py for the definitions",
            "latest": latest, "runs": runs, "versions": out_versions}


# ---------- writing ----------

def fmt(x, unit: str = "") -> str:
    return "—" if x is None else f"{x:g}{unit}"


def pct(x) -> str:
    return "—" if x is None else f"{round(x * 100):d}%"


def md_pair(d: dict | None) -> str:
    if not d or not d.get("n"):
        return "—"
    return f"{fmt(d['median'])} / {fmt(d['mean'])}"


def markdown(d: dict, date: str | None = None) -> str:
    now = datetime.now(TZ).strftime("%Y-%m-%dT%H:%M:%S+08:00")
    out = ["---", 'title: "Run statistics: minutes and credits each node actually took"', f"date: {date or now}", f"lastmod: {now}",
           "tags: [ai-dlc, reference]", "status: draft", "---", "", "# Run statistics: minutes and credits each node actually took", "",
           f"Generated by `tools/runstats.py` at {d['generated_at']}; **do not edit by hand**. It read {len(d['runs'])} runs under `{d['runs_dir']}`; "
           "rerun the tool to update. The definitions are at the top of the tool: time counts only an attempt from start to end, excluding queueing and waiting for approval; v1 and v2 have different nodes and are counted separately.", ""]
    if not d["runs"]:
        out += ["No run records yet.", ""]
        return "\n".join(out)
    small = [v["label"] for v in d["versions"].values() if v["runs"] < 3]
    if small:
        out += [f"Versions with fewer than 3 runs ({', '.join(small)}): the median is just the value of those one or two runs; use it only as an order of magnitude.", ""]
    for n, (vkey, v) in enumerate(d["versions"].items(), 1):
        rs = [r for r in d["runs"] if r["version"] == vkey]
        out += [f"## {n}. {v['label']}: {v['runs']} runs", "", "### Each run", "",
                "| Run | Started | Status | Time to G0 (min) | Credits to G0 | Whole run (min) | Of which waiting for a person | Total credits | Attempts | Nodes run (done / failed / skipped) |",
                "|---|---|---|---|---|---|---|---|---|---|"]
        for r in rs:
            t = r["total"]
            out.append(f"| `{r['id']}` | {r['started'] or '—'} | {r['status']} | {fmt(r['g0']['wall_min'])} | {fmt(r['g0']['credits'])} | "
                       f"{fmt(r['wall_min'])} | {fmt(r['wait_min'])} | {fmt(t['credits'])} | {t['attempts']} | "
                       f"{t['lanes_run']} ({t['lanes_ok']} / {t['lanes_failed']} / {t['lanes_skipped']}) |")
        sm = v["summary"]
        out += ["", f"To G0: median time {fmt(sm['g0_wall_min']['median'])} min, median credits {fmt(sm['g0_credits']['median'])} "
                    f"({sm['g0_wall_min']['n']} runs reached G0).", "", "### Each node", "",
                "Time and credits are written as \"median / mean\". \"Per attempt\" is one round of work; \"per run\" is all rounds of this node in one run.", "",
                "| Node | Type | Runs | Time per attempt (min) | Time per run (min) | Credits per run | Attempts per run | Send-back rate | Success rate |",
                "|---|---|---|---|---|---|---|---|---|"]
        idle = []
        for row in v["roles"]:
            if not row["runs"]:
                idle.append(f"`{row['key']}`" + (" (skipped %d times)" % row["skipped"] if row["skipped"] else ""))
                continue
            kind = "Tool" if row["node"] == "tool" else "Agent"
            if row["gate"]:
                kind += f" · gate {row['gate']}"
            credits = "none (tool)" if row["lane_credits"] is None else md_pair(row["lane_credits"])
            if row["credits_missing"]:
                credits += f" ({row['credits_missing']} attempts not recorded)"
            apl = row["attempts_per_lane"]
            out.append(f"| `{row['key']}` {row['title']} | {kind} | {row['runs']} | {md_pair(row['attempt_min'])} | {md_pair(row['lane_min'])} | "
                       f"{credits} | {fmt(apl['mean'])} (max {fmt(apl['max'])}) | {pct(row['bounce_rate'])} | "
                       f"{pct(row['success_rate'])}{'' if row['settled'] == row['runs'] else ' (%d runs without an outcome yet)' % (row['runs'] - row['settled'])} |")
        if idle:
            out += ["", "Nodes that have not run yet: " + ", ".join(idle) + "."]
        out.append("")
    return "\n".join(out)


def prep_section(repo: Path, version: str | None = None) -> list:
    """For tools/steps.py prep: the section "Measured time and credits" of docs/0-prep.md (reads knowledge/run-stats.json).
    Version: the argument, else the version of the repository's team/team-video.json, else the newest version in the statistics."""
    head = ["", "## Measured time and credits (`knowledge/run-stats.json`)", ""]
    d = jread(repo / "knowledge/run-stats.json")
    if not isinstance(d, dict) or not d.get("versions"):
        return head + ["No run statistics yet: run `python3 tools/runstats.py` in the Video-DLC repository. In the feasibility table, write \"not measured\" for time and credits."]
    if version is None:
        raw = (jread(repo / "team/team-video.json", {}) or {}).get("version")
        try:
            version = f"v{int(float(str(raw)))}"
        except (TypeError, ValueError):
            version = None
    if version not in d["versions"]:
        version = d.get("latest") if d.get("latest") in d["versions"] else next(iter(d["versions"]))
    v = d["versions"][version]
    sm = v["summary"]
    others = [f"{o['label']} {o['runs']} runs" for k, o in d["versions"].items() if k != version]
    out = head + [
        f"{v['label']}: {v['runs']} runs, statistics generated at {d.get('generated_at') or '—'} (recompute with `python3 tools/runstats.py`; definitions are at the top of the tool). "
        "The Director quotes this when writing \"estimated time and credits\" in the 1.2 feasibility table; fewer than 3 runs is only an order of magnitude; for nodes that have not run, write \"not measured\"."
        + (f" There are also {', '.join(others)} with different nodes, not merged here (see `knowledge/run-stats.md`)." if others else ""), "",
        f"- To G0 (the Kickoff gate waiting for approval): median time {fmt(sm['g0_wall_min']['median'])} min, median credits {fmt(sm['g0_credits']['median'])} "
        f"({sm['g0_wall_min']['n']} runs)",
        f"- Whole run: median time excluding waiting for a person {fmt(sm['team_min']['median'])} min, median credits {fmt(sm['credits']['median'])} ({sm['credits']['n']} runs, including unfinished ones)",
        "", "| Node | Type | Runs | Time per run, median / mean (min) | Credits per run, median / mean | Send-back rate |", "|---|---|---|---|---|---|",
    ]
    idle = []
    for row in v["roles"]:
        if not row["runs"]:
            idle.append(f"`{row['key']}`")
            continue
        credits = "— (tool)" if row["lane_credits"] is None else md_pair(row["lane_credits"])
        out.append(f"| `{row['key']}` {row['title']} | {'Tool' if row['node'] == 'tool' else 'Agent'} | {row['runs']} | "
                   f"{md_pair(row['lane_min'])} | {credits} | {pct(row['bounce_rate'])} |")
    if idle:
        out += ["", "Not measured: " + ", ".join(idle) + "."]
    return out


def old_date(p: Path) -> str | None:
    try:
        m = re.search(r"^date:\s*(\S+)\s*$", p.read_text(encoding="utf-8").split("\n---", 1)[0], re.M)
    except OSError:
        return None
    return m.group(1) if m else None


def main() -> None:
    ap = argparse.ArgumentParser(description="Run statistics of the production-team app")
    ap.add_argument("--runs", default=str(DEFAULT_RUNS), help="run records directory (<rid>/run.json)")
    ap.add_argument("--json", action="store_true", help="print JSON only, write no files")
    a = ap.parse_args()
    d = compute(Path(a.runs).expanduser())
    if a.json:
        print(json.dumps(d, ensure_ascii=False, indent=1))
        return
    pj, pm = ROOT / "knowledge/run-stats.json", ROOT / "knowledge/run-stats.md"
    pj.parent.mkdir(parents=True, exist_ok=True)
    pj.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    pm.write_text(markdown(d, old_date(pm)), encoding="utf-8")
    vs = ", ".join(f"{v['label']} {v['runs']} runs" for v in d["versions"].values()) or "no runs"
    print(f"wrote {pj.relative_to(ROOT)}, {pm.relative_to(ROOT)}: {vs}")


if __name__ == "__main__":
    sys.exit(main())
