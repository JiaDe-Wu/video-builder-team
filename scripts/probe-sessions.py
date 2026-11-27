#!/usr/bin/env python3
"""Probe: can video-builder-team run its roles as visible Crew sessions, in parallel, each in its own directory?

Runs as the APP (app token from the installed copy's .app_secret), the identity the real session layer
will use. No real task: every session is asked to run `pwd`, read a marker file, and touch a file.

    /usr/bin/python3 scripts/probe-sessions.py [--n 5] [--model claude-sonnet-5.5]

Answers three questions and writes report.json next to the probe directories:
  1. cwd   -- is a slot's project directory (POST /api/chat/slots/{key}/project) the agent's cwd?
  2. trust -- may the app set its own slots to trust (POST /api/chat/mode), so no approval reaches a person?
  3. load  -- do n sessions start together, or does anything hold them (memory pressure level is sampled)?

The sessions are left in the sidebar (folder "AI-DLC team / Probe · <time>") so a person can open them.
Neither the secret nor the token is ever printed.
"""

import argparse
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

APP = "video-builder-team"
BASE = "http://127.0.0.1:%s" % os.environ.get("KC_PORT", "5476")
SECRET = Path.home() / ".kiro/crew/apps" / APP / ".app_secret"
WORK = Path.home() / "workplace" / APP / "probe"
ROOT_FOLDER = "AI-DLC team"

_token = {"value": "", "at": 0.0}


def _http(method, path, body=None, params=None, headers=None):
    q = dict(params or {})
    url = BASE + path + ("?" + urllib.parse.urlencode(q) if q else "")
    data = json.dumps(body).encode() if body is not None else None
    h = {"Content-Type": "application/json"} if data is not None else {}
    h.update(headers or {})
    req = urllib.request.Request(url, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            raw = r.read().decode() or "{}"
            return r.status, json.loads(raw)
    except urllib.error.HTTPError as e:
        raw = e.read().decode() or "{}"
        try:
            return e.code, json.loads(raw)
        except ValueError:
            return e.code, {"raw": raw[:300]}


def token():
    if _token["value"] and time.time() - _token["at"] < 240:
        return _token["value"]
    st, d = _http("POST", "/api/apps/%s/token" % APP, headers={"X-App-Secret": SECRET.read_text().strip()})
    if st != 200 or not d.get("token"):
        sys.exit("app token exchange refused: HTTP %s %s" % (st, d.get("code") or d.get("error") or ""))
    _token.update(value=d["token"], at=time.time())
    return _token["value"]


def api(method, path, body=None, params=None):
    p = dict(params or {})
    p["token"] = token()
    return _http(method, path, body, p)


def must(res, what):
    st, d = res
    if st >= 400:
        sys.exit("%s failed: HTTP %s %s" % (what, st, json.dumps(d, ensure_ascii=False)[:300]))
    return d


def rows_of(d):
    if isinstance(d, list):
        return d
    for k in ("slots", "items", "data", "folders"):
        if isinstance(d.get(k), list):
            return d[k]
    return []


def pressure():
    try:
        return int(subprocess.check_output(["/usr/sbin/sysctl", "-n", "kern.memorystatus_vm_pressure_level"]).strip())
    except Exception:
        return -1


def text_of(msg):
    for k in ("content", "text", "message"):
        v = msg.get(k)
        if isinstance(v, str) and v.strip():
            return v
    return ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--n", type=int, default=5)
    ap.add_argument("--model", default="claude-sonnet-5.5")
    ap.add_argument("--timeout", type=int, default=420)
    a = ap.parse_args()

    stamp = time.strftime("%H%M%S")
    base = WORK / stamp
    base.mkdir(parents=True, exist_ok=True)

    folders = rows_of(must(api("GET", "/api/chat/folders"), "list folders"))
    root = next((f for f in folders if f.get("name") == ROOT_FOLDER and not f.get("parent_id")
                 and f.get("owner_app") == APP), None)
    if root is None:
        d = must(api("POST", "/api/chat/folders", {"name": ROOT_FOLDER}), "create root folder")
        root = d.get("folder", d)
    d = must(api("POST", "/api/chat/folders", {"name": "Probe · %s" % stamp, "parent_id": root["id"],
                                               "project_dir": str(base)}), "create probe folder")
    sub = d.get("folder", d)

    probes = []
    for i in range(a.n):
        wt = base / ("wt-%d" % i)
        wt.mkdir(exist_ok=True)
        marker = "marker-%d-%s" % (i, os.urandom(3).hex())
        (wt / "marker.txt").write_text(marker + "\n")
        row = must(api("POST", "/api/chat/slots", {"name": "video-builder-team-probe-%s-%d" % (stamp, i),
                                                   "title": "Probe %d agent" % i, "folder_id": sub["id"],
                                                   "model": a.model, "memory_mode": "incognito"}), "create slot")
        key = row.get("key") or row.get("name") or ""
        p = {"i": i, "key": key, "dir": str(wt), "marker": marker, "created_row": {
            k: row.get(k) for k in ("app", "agent", "model", "memory_mode", "project", "folder_id")}}
        p["set_project"] = api("POST", "/api/chat/slots/%s/project" % urllib.parse.quote(key, safe=""),
                               {"project": str(wt)})
        p["set_trust"] = api("POST", "/api/chat/mode", {"mode": "trust", "slot": key})
        probes.append(p)

    msg = ("This is a connectivity check; do nothing else. In order: 1) run pwd in the shell; 2) read marker.txt in the current directory; "
           "3) run touch probe-ok.txt in the shell. Then reply with exactly two lines: the first line is the output of pwd, the second line is the content of marker.txt.")
    t0 = time.time()
    for p in probes:
        p["send"] = api("POST", "/api/chat", {"slot": p["key"], "message": msg,
                                              "meta": {"sendId": "probe-%s-%d" % (stamp, p["i"])}}, {"ws": 1})
        p["t_send"] = round(time.time() - t0, 1)

    def last_error(k):
        d = api("GET", "/api/chat/slots/%s" % urllib.parse.quote(k, safe=""), params={"limit": 5})[1]
        msgs = [m for m in (d.get("messages") or []) if isinstance(m, dict)]
        if msgs and msgs[-1].get("role") == "error":
            return (msgs[-1].get("meta") or {}).get("code") or "error"
        return ""

    samples = []
    retries = {p["key"]: [] for p in probes}
    idle = {p["key"]: 0 for p in probes}
    seen_busy = {p["key"]: None for p in probes}
    done = {}
    approvals = {p["key"]: 0 for p in probes}
    while time.time() - t0 < a.timeout and len(done) < len(probes):
        time.sleep(2)
        now = round(time.time() - t0, 1)
        rows = {r.get("key"): r for r in rows_of(must(api("GET", "/api/chat/slots"), "list slots"))}
        busy_n = 0
        for p in probes:
            k = p["key"]
            r = rows.get(k) or {}
            busy = bool(r.get("running") or r.get("pending_approval") or int(r.get("queue_depth") or 0))
            if r.get("pending_approval"):
                approvals[k] += 1
            if busy:
                busy_n += 1
                idle[k] = 0
                if seen_busy[k] is None:
                    seen_busy[k] = now
            elif k not in done:
                # A turn that failed to start (KiroCrew answered with an error row) is sent once more.
                code = last_error(k) if seen_busy[k] is None and not retries[k] else ""
                if code:
                    retries[k].append({"t": now, "code": code})
                    api("POST", "/api/chat", {"slot": k, "message": msg,
                                              "meta": {"sendId": "probe-%s-%d-retry" % (stamp, p["i"])}}, {"ws": 1})
                    idle[k] = 0
                    continue
                idle[k] += 1
                if idle[k] >= 2 and (seen_busy[k] is not None or now > 30):
                    done[k] = now
        samples.append({"t": now, "busy": busy_n, "pressure": pressure()})

    for p in probes:
        k = p["key"]
        d = api("GET", "/api/chat/slots/%s" % urllib.parse.quote(k, safe=""), params={"limit": 100})[1]
        msgs = [m for m in (d.get("messages") or []) if isinstance(m, dict)]
        last = next((text_of(m) for m in reversed(msgs) if m.get("role") == "assistant" and text_of(m)), "")
        p.update(first_busy=seen_busy[k], done=done.get(k), approval_polls=approvals[k], retries=retries[k],
                 roles=[m.get("role") for m in msgs], reply=last[-400:],
                 permission_rows=sum(1 for m in msgs if m.get("role") == "permission"),
                 cwd_ok=p["dir"] in last, marker_ok=p["marker"] in last,
                 touched=(Path(p["dir"]) / "probe-ok.txt").exists(),
                 row_after={x: (rows.get(k) or {}).get(x) for x in ("project", "agent", "app", "memory_mode")})
        p["set_project"] = {"status": p["set_project"][0], "body": p["set_project"][1]}
        p["set_trust"] = {"status": p["set_trust"][0], "body": p["set_trust"][1]}
        p["send"] = {"status": p["send"][0], "keys": sorted(p["send"][1])[:8]}

    report = {"stamp": stamp, "folder": sub.get("id"), "base": str(base), "model": a.model,
              "probes": probes, "samples": samples}
    (base / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1))

    print("folder: AI-DLC team / Probe · %s   (%s)" % (stamp, base))
    print("%-3s %-8s %-6s %-6s %-6s %-7s %-6s %-6s %-10s %s" % ("i", "project", "trust", "busy@", "done@", "cwd", "marker", "touch", "approvals", "retries"))
    for p in probes:
        print("%-3d %-8s %-6s %-6s %-6s %-7s %-6s %-6s %-10s %s" % (
            p["i"], p["set_project"]["status"], p["set_trust"]["status"], p["first_busy"], p["done"],
            p["cwd_ok"], p["marker_ok"], p["touched"], "%s/%s" % (p["approval_polls"], p["permission_rows"]),
            ",".join(r["code"] for r in p["retries"]) or "-"))
    peak = max([s["busy"] for s in samples] or [0])
    print("peak concurrent busy: %d of %d; memory pressure levels seen: %s" % (
        peak, len(probes), sorted({s["pressure"] for s in samples})))


if __name__ == "__main__":
    main()
