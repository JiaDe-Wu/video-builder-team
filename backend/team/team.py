"""The sequencer: one TeamRun per run. ``tick()`` moves a run forward; it is idempotent and restart-safe: all state
is in run.json, live agents are found again by id (a start whose id never reached run.json by the tag on its task's
first line), and every git step checks what is already done. Every role's agent is a Kiro Crew chat session
(``sessions.py``), started through the manager the deps hand out.

A role: waiting → (its dependencies merged) worktree from the run branch head, handoffs, spawn → queued / running /
stalled / awaiting_approval → done → the app commits its leftovers and merges it into the run branch → merged (or a
conflict, sent back) → the app runs the tests; failing cases go back to their owner, whose conversation is continued
(fixing), until green or out of fix rounds → the read-only reviewer → the run is done (failed if it still says "Needs changes" when
its rounds are used up; a reviewer behind a person's gate hands that to the person instead).

A role marked ``"optional": true`` may sit a run out: its Crew member is not on the team's "Agents" page when the run is
handed over ("Not hired"), or the planner's ownership proposal leaves it out and the person approves ("Not needed this time").
"""

from __future__ import annotations

import asyncio
import json
import logging
import re
import secrets
import time
from collections import deque
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Awaitable, Callable

from . import checks, gitwork, safefs, toolrun
from . import delivery as delivery_mod
from . import standards as standards_mod
from .constants import APP_NAME, CONTENT_ROOT, EVENTS_KEPT, TAG_PREFIX, read_team_text
from .store import Store
from .sessions import agent_fields, cancel, cancel_parent, find_agent, find_by_tag, first_line
from .toollog import short

ACTIVE = ("queued", "running", "stalled", "awaiting_approval", "fixing")
DONE_OK = ("merged", "skipped")  # a dependency that is done: merged, or not needed in this project
PENDING_GLOB = "(to be assigned)"  # what a role whose directories come from the ownership file may write until then: nothing
ENDED = ("done", "failed", "stopped", "branched")  # branched: a gate split it into branch runs, which go on
FINISHED = ("merged", "done", "skipped", "expanded")  # a lane with nothing left to do (expanded: a fan-out template)
KEY_RE = re.compile(r"[a-z][a-z0-9-]{0,23}")
# fan-out: a template role becomes one role per item of a list an upstream role wrote (``fan_out``)
_ITEM_RE = re.compile(r"\{item(?:\.([A-Za-z_][A-Za-z0-9_]*))?\}")
FAN_TEXT = ("title", "mission", "brief", "stage", "review_doc")  # the template's fields that may carry {item…}
FAN_LISTS = ("writable", "outputs")
FAN_MAX = 8  # instances of a template when its fan_out does not say
FORM_RE = re.compile(r"[A-Za-z0-9][\w.-]{0,39}")  # a form id a branch option may set in project.json
LOST_GRACE_S = 60.0  # an agent KiroCrew no longer knows is given up on after this
TOOL_EVENT_GAP_S = 3.0  # at most one ``tool`` event per role this often
STATS_GAP_S, STATS_EVERY_S = 6.0, 30.0  # a running worktree's git stats: at most / at least this often
HUMAN_MARK = "[Sent back by the person in charge]"  # a review-kind fix task that a person, not the reviewer, sent back
# a turn the model backend could not finish (an HTTP 5xx, a runtime that died): worth one more go in a new session
TRANSIENT_ERROR = re.compile(r"transient|HTTP 5\d\d|5xx|runtime failed|timed? ?out|overloaded|rate.?limit|throttl", re.I)
ERRORS_TO_FAIL = 30  # this many failing ticks in a row (about a minute) end the run
REPLY_KEEP = 20_000  # characters of an agent's last reply kept for the Outputs view
_DONE_RE = re.compile(r"(?<![A-Za-z])DONE\s*[:：]\s*(.*)$", re.M)  # also mid-line: KiroCrew joins messages with no break (a full-width colon is accepted too)
REVIEW_KEEP = 12_000  # characters of a "Needs changes" review a bounced role is given
BUDGET_WARN, BUDGET_STOP = 0.8, 1.2  # node budget: told to wrap up at this share of its minutes or tool calls, stopped at that
TOOL_TIMEOUT_S = 600  # a tool role's command is killed after this many seconds unless its ``timeout_s`` says otherwise
TALK_KEEP = 2_000  # characters of a role's answer in a discussion at its gate, kept for the gate card
DECISIONS_FILE = "docs/aidlc/decisions.md"  # what people decided at the gates, written into the run branch by the app
# A review names who fixes what: its own `Send back:` line (role keys or titles), else every `Owner: X` it writes.
# `Send back:` has to start a line (after a list marker or bold/backtick markup); a colon or a full-width colon follows it.
_BOUNCE_LINE_RE = re.compile(r"^\s*(?:[-*+]\s+|\d+[.)、]\s*)?[*_`]*Send back[*_`]*\s*[:：]\s*(.+)$", re.M)  # a list item too
# `Owner: X` is as strict about prose: it has to start a line, follow a list marker or bold markup, or follow an opening
# bracket, a clause break (comma, semicolon, dash, full stop) or a table bar; "the file owner: Bob" does not count.
_OWNER_RE = re.compile(r"(?:^[ \t]*(?:[-*+][ \t]+|\d+[.)][ \t]+)?|(?<=[(\[（|,;，；—–.!?-])[ \t]*)"
                       r"[*_`]*Owner[*_`]*[ \t]*[:：][ \t]*([^)）,，;；。|\n]{1,40})", re.M)
# [ZH] When a Crew session cannot write its own working directory, the agent's reply carries these words (Kiro's workspace
# scope); the Chinese alternative is the wording of a Chinese-language Kiro client
SCOPE_DENIED = re.compile(r"workspace-escape|kiro-scope|文件写入工具.{0,20}拒绝|fs_write.{0,40}deny")
# [ZH] role names a review may use for the development roles of the upstream dev teams: Chinese names, plus their English
# equivalents (matched case-insensitively)
_ROLE_ALIASES = {"后端": "backend", "服务端": "backend", "前端": "frontend", "网页": "frontend", "网页前端": "frontend",
                 "移动端": "mobile", "安卓": "mobile", "Android": "mobile", "运维": "ops", "合规": "compliance",
                 "安全": "compliance", "合规与安全": "compliance", "测试": "tester", "体验设计": "designer",
                 "设计": "designer", "UI 设计": "designer", "产品经理": "pm", "产品": "pm", "架构师": "architect",
                 "架构": "architect",
                 "back-end": "backend", "server": "backend", "front-end": "frontend", "web": "frontend",
                 "web front-end": "frontend", "mobile": "mobile", "ops": "ops", "compliance": "compliance",
                 "security": "compliance", "compliance and security": "compliance", "test": "tester",
                 "tester": "tester", "ux design": "designer", "design": "designer", "ui design": "designer",
                 "product manager": "pm", "product": "pm", "architecture": "architect"}


@dataclass
class Deps:
    """What a run needs from outside; tests pass fakes."""

    store: Store
    manager: Callable[[], Any]
    run_tests: Callable[[Path, dict[str, Any]], Awaitable[dict[str, Any]]]
    template: Path
    scrub: Callable[[str], str] = lambda s: s
    # deploy execution: (run id, run worktree, the role's "deploy" spec) → {"ok", "url" | "error"}; None: no deployment here
    deploy: Callable[[str, Path, dict[str, Any]], Awaitable[dict[str, Any]]] | None = None
    # the members on Crew's "Agents" page of a workspace (None: not read yet, or not readable: nothing is held then)
    members: Callable[[str | None], set[str] | None] | None = None
    now: Callable[[], float] = time.time
    log: Any = field(default_factory=lambda: logging.getLogger(APP_NAME))
    # tool nodes run one at a time across every run that shares these deps (the app's): the others wait their turn
    tool_slots: toolrun.Slots = field(default_factory=toolrun.Slots)


def load_team(path: Path) -> dict[str, Any]:
    return check_team(json.loads(read_team_text(path)))


def check_team(team: Any) -> dict[str, Any]:
    """team.json, validated (every dependency listed before its dependant, so no cycles) and filled in."""
    roles = team.get("roles") if isinstance(team, dict) else None
    if not isinstance(roles, list) or not roles:
        raise ValueError("team.json has no roles")
    keys = [r.get("key") for r in roles]
    if len(set(keys)) != len(keys) or not all(isinstance(k, str) and KEY_RE.fullmatch(k) for k in keys):
        raise ValueError("a role key in team.json is not valid")
    by_key = {r["key"]: r for r in roles}
    upstream: dict[str, set[str]] = {}  # every role a role waits for, directly or further up
    for r in roles:
        for dep in r.setdefault("depends_on", []):
            if dep not in keys or keys.index(dep) >= keys.index(r["key"]):
                raise ValueError(f"team.json: {dep}, which {r['key']} depends on, must come before it")
        upstream[r["key"]] = set(r["depends_on"]).union(*(upstream[d] for d in r["depends_on"]))
        r.setdefault("writable", [])
        r.setdefault("outputs", [])
        r.setdefault("title", r["key"])
        r.setdefault("emoji", "")
        r.setdefault("phase", "")
        r.setdefault("stage", "")
        if r.get("gate") not in (None, "human"):
            raise ValueError(f"team.json: the gate of {r['key']} can only be human")
        if r.get("gate_revise_risk") is not None and clean_risk(r["gate_revise_risk"]) is None:
            raise ValueError(f"team.json: gate_revise_risk of {r['key']} must be written as {{what, amount}} (amount in dollars)")
        if r.get("questions") is not None and not (r.get("gate") == "human" and isinstance(r["questions"], str) and _app_rel(r["questions"])):
            raise ValueError(f"team.json: questions of {r['key']} must be a relative path inside the repository, and the role needs a human gate")
        if not isinstance(r.get("optional", False), bool):
            raise ValueError(f"team.json: optional of {r['key']} must be true or false")
        if r.get("writable_from") and not r["writable"]:
            r["writable"] = [PENDING_GLOB]
        if r.get("member") is not None and not (isinstance(r["member"], str) and re.fullmatch(r"[A-Za-z0-9][\w.-]{0,63}", r["member"])):
            raise ValueError(f"team.json: member of {r['key']} must be the name of a Crew member")
        if r.get("tool") is not None:
            _check_tool(r, by_key, upstream[r["key"]])
        if r.get("budget") is not None and (r.get("tool") is not None or clean_budget(r["budget"]) is None):
            raise ValueError(f"team.json: budget of {r['key']} must be written as {{minutes, tools}} (positive numbers, at least one; a tool role uses tool.timeout_s)")
        if r.get("fan_out") is not None:
            _check_fan_out(r)
        elif _has_item(r):
            raise ValueError(f"team.json: {r['key']} has an {{item}} placeholder, which only a template role with fan_out may use")
    if isinstance(team.get("defaults"), dict) and team["defaults"].get("budget") is not None \
            and clean_budget(team["defaults"]["budget"]) is None:
        raise ValueError("team.json: defaults.budget must be written as {minutes, tools} (positive numbers, at least one)")
    own = team.get("ownership")
    if own is not None and (not isinstance(own, dict) or own.get("from") not in keys or not isinstance(own.get("file"), str)):
        raise ValueError("team.json: ownership must name the ownership file (file) and who writes it (from)")
    if any(r.get("writable_from") for r in roles) and own is None:
        raise ValueError("team.json: a role's directories are decided by the ownership proposal (writable_from), but there is no ownership")
    for name in [team.get("starter")] * ("starter" in team) + spec_packs(team) + [team.get("standards")] * ("standards" in team):
        if not _app_folder(name):
            raise ValueError(f"team.json: starter, spec_pack and standards must be relative paths inside the app: {name}")
    delivery_mod.check(team)
    return team


def _check_tool(r: dict[str, Any], by_key: dict[str, dict[str, Any]], up: set[str]) -> None:
    """Tool node: a role whose work is a command the app runs (``tool``: ``run``, ``timeout_s``, ``bounce_to``, ``label``),
    filled in with its defaults. It commits what it changes inside ``writable``; a failure goes back to ``bounce_to``."""
    key, tool = r["key"], r["tool"]
    if not isinstance(tool, dict) or not isinstance(tool.get("run"), str) or not tool["run"].strip():
        raise ValueError(f"team.json: tool of {key} must be written as {{run, timeout_s, bounce_to, label}}; run is the command to run")
    if r.get("member") is not None:
        raise ValueError(f"team.json: {key} is a tool, so it cannot also have a member")
    if r.get("writable_from"):
        raise ValueError(f"team.json: the writable range of tool {key} must be written directly in writable, not decided by the ownership proposal")
    if not r["writable"]:
        raise ValueError(f"team.json: tool {key} must give writable (the files it may commit when it finishes)")
    timeout = tool.setdefault("timeout_s", TOOL_TIMEOUT_S)
    if isinstance(timeout, bool) or not isinstance(timeout, int) or timeout <= 0:
        raise ValueError(f"team.json: timeout_s of tool {key} must be a positive integer (seconds)")
    back = tool.get("bounce_to")
    back = [] if back is None else [back] if isinstance(back, str) else back
    if not isinstance(back, list) or any(not isinstance(t, str) or t not in up or by_key[t].get("tool") is not None
                                         or not by_key[t]["writable"] for t in back):
        raise ValueError(f"team.json: bounce_to of tool {key} must be a role upstream of it (depends_on, direct or indirect) that writes files")
    tool["bounce_to"] = list(dict.fromkeys(back))
    label = tool.get("label")
    tool["label"] = " ".join(label.split())[:40] if isinstance(label, str) and label.strip() else r["title"]


def _strings(value: Any) -> list[str]:
    """Every string in *value* (a string, or a list / dict of them, any depth)."""
    if isinstance(value, str):
        return [value]
    if isinstance(value, list):
        return [s for v in value for s in _strings(v)]
    if isinstance(value, dict):
        return [s for v in value.values() for s in _strings(v)]
    return []


def _has_item(r: dict[str, Any], skip: tuple[str, ...] = ()) -> bool:
    return any("{item" in s for k, v in r.items() if k not in skip for s in _strings(v))


def _check_fan_out(r: dict[str, Any]) -> None:
    """Fan-out: a template role (``fan_out``: ``from``, ``list`` | ``unique``, ``key``, ``min``, ``max``, ``owns_tests``),
    filled in with its defaults; it becomes one role per item at run time (``TeamRun._expand``)."""
    key, fan = r["key"], r["fan_out"]
    say = f"team.json: fan_out of template role {key}"
    if not isinstance(fan, dict) or set(fan) - {"from", "list", "unique", "key", "min", "max", "owns_tests"}:
        raise ValueError(f"{say} must be written as {{from, list or unique, key, min, max, owns_tests}}")
    if not (isinstance(fan.get("from"), str) and _app_rel(fan["from"]) and fan["from"].endswith(".json")):
        raise ValueError(f"{say}.from must be the relative path of a JSON file in the repository")
    picks = [k for k in ("list", "unique") if fan.get(k) is not None]
    if len(picks) != 1 or not isinstance(fan[picks[0]], str) or not fan[picks[0]].strip():
        raise ValueError(f"{say} must give one of list (the array's key) and unique (the field whose distinct values to take)")
    if not isinstance(fan.get("key"), str) or not _ITEM_RE.search(fan["key"]):
        raise ValueError(f"{say}.key must contain {{item}} or {{item.field}}, so that the key of each branch differs")
    lo, hi = fan.setdefault("min", 1), fan.setdefault("max", FAN_MAX)
    if any(isinstance(v, bool) or not isinstance(v, int) for v in (lo, hi)) or not 0 <= lo <= hi or not 1 <= hi <= 24:
        raise ValueError(f"{say}: min and max must be integers, 0 ≤ min ≤ max ≤ 24")
    if fan.get("owns_tests") is not None and not (isinstance(fan["owns_tests"], str) and _app_rel(fan["owns_tests"])):
        raise ValueError(f"{say}.owns_tests must be a relative glob of test files (for example checks/{{item}}/**)")
    for what, bad in (("a tool role (tool)", r.get("tool") is not None), ("a role with a human gate (gate)", r.get("gate") is not None),
                      ("a role whose directories are decided by the ownership proposal (writable_from)", bool(r.get("writable_from"))),
                      ("a deploy role (deploy)", r.get("deploy") is not None)):
        if bad:
            raise ValueError(f"team.json: {key} is {what} and cannot have fan_out")
    if not r["writable"]:
        raise ValueError(f"team.json: template role {key} must give writable (what each branch may write)")
    if _has_item(r, skip=("fan_out", *FAN_TEXT, *FAN_LISTS)):
        raise ValueError(f"team.json: {{item}} of template role {key} may only be written in key, title, mission, brief, stage, writable, outputs, "
                         "review_doc and owns_tests")
    texts = [fan["key"], *([fan["owns_tests"]] if fan.get("owns_tests") else []),
             *(s for f in FAN_TEXT + FAN_LISTS for s in _strings(r.get(f)))]
    if any("{item" in _ITEM_RE.sub("", s) for s in texts):
        raise ValueError(f"team.json: the placeholder of template role {key} may only be written as {{item}} or {{item.field}}")


def fill_item(text: str, item: Any) -> str:
    """*text* with ``{item}`` (a string item) and ``{item.field}`` (a field of an object item) filled in."""
    def one(m: re.Match[str]) -> str:
        name = m.group(1)
        if name is None:
            if isinstance(item, dict):
                raise ValueError("this item in the list is an object, so the template must write {item.field}, not {item}")
            return str(item).strip()
        if not isinstance(item, dict):
            raise ValueError(f"the item \"{str(item)[:20]}\" in the list is not an object, so it has no {name}")
        v = item.get(name)
        if isinstance(v, bool) or not isinstance(v, (str, int, float)) or not str(v).strip():
            raise ValueError(f"an item in the list has no {name} (or it is not text)")
        return str(v).strip()
    return _ITEM_RE.sub(one, text)


def template_title(title: str) -> str:
    """A template's title without its placeholders: "Rough cut {item}" → "Rough cut", "Route ({item.name})" → "Route"."""
    t = re.sub(r"[（(]\s*[）)]", "", _ITEM_RE.sub("", title or ""))
    return " ".join(t.split()).strip(" ·-—:：、") or title


def clean_budget(raw: Any) -> dict[str, float] | None:
    """Node budget ``{minutes, tools}`` (either may be left out, not both), or None when it is not one."""
    if not isinstance(raw, dict) or not raw or set(raw) - {"minutes", "tools"}:
        return None
    out: dict[str, float] = {}
    for k in ("minutes", "tools"):
        v = raw.get(k)
        if v is None:
            continue
        if isinstance(v, bool) or not isinstance(v, (int, float)) or not 0 < v < 1e6:
            return None
        out[k] = v
    return out or None


def budget_text(b: dict[str, float]) -> str:
    """25 minutes, 90 tool calls · 25 minutes · 90 tool calls"""
    mins = f"{b['minutes']:g} minutes" if b.get("minutes") else ""
    tools = f"{b['tools']:g} tool calls" if b.get("tools") else ""
    return ", ".join(p for p in (mins, tools) if p)


def _app_rel(path: str) -> bool:
    """A path inside the target repo (no absolute path, no ``..``)."""
    return bool(path) and not path.startswith("/") and ".." not in Path(path).parts


def spec_packs(team: dict[str, Any]) -> list[str]:
    """The team's spec packs (folders of the app), in order: one name or a list."""
    pack = team.get("spec_pack")
    return [p for p in ([pack] if isinstance(pack, str) else pack if isinstance(pack, list) else []) if p]


def _app_folder(name: Any) -> bool:
    return isinstance(name, str) and bool(name) and not name.startswith(("/", "~")) and ".." not in name.split("/")


def ok_glob(g: Any) -> bool:
    """A directory a role may be given by the ownership file: a relative pattern, never the tests or everything."""
    return (isinstance(g, str) and 0 < len(g) <= 120 and not g.startswith(("/", ".git", "tests/", "~")) and ".." not in g
            and g.strip("*/") != "")


def ownership_problem(path: Path, dynamic: list[str], root: Path | None = None) -> str | None:
    """What is wrong with the ownership file the team reads its directories from (None: it can be used). With *root*
    the file is read without following a link below it."""
    try:
        data = json.loads(safefs.read_text(root, path) if root is not None else Path(path).read_text(encoding="utf-8"))
    except FileNotFoundError:
        return "the file does not exist"
    except (OSError, ValueError) as exc:
        return f"cannot be read or is not JSON: {exc}"[:200]
    roles = data.get("roles") if isinstance(data, dict) else None
    if not isinstance(roles, dict):
        return "roles is missing (role key → list of writable directories)"
    bad = [f"{k}: {g}" for k, gs in roles.items() for g in (gs if isinstance(gs, list) else [gs]) if not ok_glob(g)]
    if bad:
        return "these directories cannot be given to development roles (they cannot be tests/, the whole repository, or contain ..): " + "; ".join(bad[:6])
    unknown = [k for k in roles if k not in dynamic]
    if unknown:
        return f"these roles are not covered by the ownership file: {', '.join(unknown)} (roles that can be assigned: {', '.join(dynamic)})"
    if not any(roles.get(k) for k in dynamic):
        return "not a single role got a directory"
    areas = data.get("test_areas", {})
    if not isinstance(areas, dict) or any(not re.fullmatch(r"[a-z0-9]{2,16}", str(a)) or r not in roles or not roles.get(r)
                                          for a, r in areas.items()):
        return "test_areas must be written as area name → key of a role that got directories (area names use only lowercase letters and digits)"
    return None


def clean_risk(raw: Any) -> dict[str, Any] | None:
    """Risk held back: what a person sent back at a gate kept from going live, as they write it: ``{what, amount}`` with the
    amount in dollars (or none). Nothing usable (no words and no amount): None."""
    if not isinstance(raw, dict):
        return None
    what = " ".join(str(raw.get("what") or "").split())[:60]
    amount = raw.get("amount")
    try:
        amount = round(float(amount), 2) if amount not in (None, "") else None
    except (TypeError, ValueError):
        amount = None
    if amount is not None and not (0 < amount < 1e12):
        amount = None
    if not what and amount is None:
        return None
    return {"what": what or "not stated", "amount": amount}


def money(amount: float | None) -> str:
    """$206,000 · $8,000 · '' (no amount)."""
    if amount is None:
        return ""
    return f"${amount:,.0f}"


def _title_hits(chunk: str, titles: dict[str, str]) -> tuple[set[str], str]:
    """The role keys whose *titles* the *chunk* names, and the chunk with those names blanked out. The longest title goes
    first, so "Art Director" is not also read as "Director"; an ASCII title has to stand on word boundaries."""
    hit: set[str] = set()
    for title in sorted(titles, key=len, reverse=True):
        if not title:
            continue
        pat = re.compile((r"(?<![A-Za-z0-9])" if title[0].isascii() and title[0].isalnum() else "") + re.escape(title)
                         + (r"(?![A-Za-z0-9])" if title[-1].isascii() and title[-1].isalnum() else ""))
        if pat.search(chunk):
            hit.add(titles[title])
            chunk = pat.sub(" ", chunk)
    return hit, chunk


def review_targets(text: str, roles: list[dict[str, Any]]) -> list[str]:
    """The writing roles a "Needs changes" review sends back, in team order: its ``Send back:`` lines (one per role is fine), else every
    ``Owner: X`` it names."""
    # a tool has nothing to rewrite; a fan-out template is its instances: naming it (its key, or its title without the
    # placeholder: "Rough") sends back every instance, unless the same line names some of them ("Rough motion-a")
    writers = [r["key"] for r in roles if r.get("writable") and r.get("tool") is None and not r.get("fan_out")]
    groups = {r["key"]: [x["key"] for x in roles if x.get("template") == r["key"] and x["key"] in writers]
              for r in roles if r.get("fan_out")}
    heads = {k: template_title(r["title"]) for r in roles if (k := r["key"]) in groups}
    titles = {**{r["title"]: r["key"] for r in roles if r["key"] not in groups}, **{t: k for k, t in heads.items()}}
    names = {**_ROLE_ALIASES, **{k: k for k in writers}, **{k: k for k in groups}}
    names_lower = {k.lower(): v for k, v in names.items()}
    lines = _BOUNCE_LINE_RE.findall(text or "")
    chunks = lines or _OWNER_RE.findall(text or "")
    found: set[str | None] = set()
    for chunk in chunks:
        hit, rest = _title_hits(chunk, titles)
        for tok in re.split(r"[、,，/和及与&\s]+", rest):
            tok = tok.strip(" `*_（）():：;；")
            hit.add(names.get(tok) or names_lower.get(tok.lower()))
        for k, members in groups.items():
            if k in hit and not hit & set(members):
                hit |= set(members)
        found |= hit
    return [k for k in writers if k in found]


def parse_done(text: str) -> str | None:
    """The agent's last ``DONE: …`` line."""
    found = _DONE_RE.findall(text or "")
    summary = found[-1].strip().strip("*_`").strip() if found else ""
    return summary[:200] or None


def gist(text: str) -> str | None:
    """No ``DONE:`` line: the first line of its last message that reads like a sentence (markdown stripped)."""
    for line in (text or "").splitlines():
        line = line.strip()
        if not line or line.startswith(("```", "|", "---")):
            continue
        line = line.lstrip("#>*-+ ").replace("**", "").replace("`", "").strip()
        if len(line) >= 4:
            return line[:120] + ("…" if len(line) > 120 else "")
    return None






def title_of(requirement: str, template: Path, root: Path | None = None) -> str:
    """The first line of the requirement, else the template README's title. With *root* (the app's folder, for the demo
    template) the README is read from it without following a link; without it (a project the person names) as given."""
    for line in (requirement or "").splitlines():
        if line.strip().lstrip("#").strip():
            return line.strip().lstrip("#").strip()[:40]
    readme = template / "README.md"
    try:
        text = safefs.read_text(root, readme) if root is not None else readme.read_text(encoding="utf-8")
        heads = [ln[2:].strip() for ln in text.splitlines() if ln.startswith("# ")]
    except OSError:
        heads = []
    return (heads[0] if heads else "Untitled run")[:40]


def new_rid(taken: Any) -> str:
    while True:
        rid = "r" + time.strftime("%m%d") + secrets.token_hex(2)
        if rid not in taken:
            return rid


def _lane() -> dict[str, Any]:
    return {"status": "waiting", "attempt": 0, "attempts": [], "conv": None, "worktree": None, "branch": None,
            "fork": None, "files": [], "file_count": 0, "lines": {"added": 0, "removed": 0}, "commits": [],
            "violations": [], "started_at": None, "done_at": None, "summary": None, "seen_commits": [],
            "tool_seen": "", "tool_at": 0.0}


def new_state(rid: str, requirement: str, team: dict[str, Any], task_template: str, work_root: Path, template: Path,
              now: float, source: Path | None = None) -> dict[str, Any]:
    root = Path(work_root) / "runs" / rid
    return {
        "version": 1, "id": rid,
        "title": title_of(requirement, Path(source)) if source else title_of(requirement, template, root=CONTENT_ROOT),
        "requirement": requirement or "", "source": str(source) if source else None,
        "status": "starting", "started_at": now, "ended_at": None, "repo": str(root / "repo"), "base": None,
        "branch": f"team/{rid}/run", "run_wt": str(root / "wt" / "_run"), "team": team, "task_template": task_template,
        "seq": 0, "needs_test": False, "lanes": {r["key"]: _lane() for r in team["roles"]}, "merges": [], "standards": [],
        "tests": {"at": None, "head": None, "command": " ".join(team.get("test_command") or []), "cases": [],
                  "passed": 0, "failed": 0, "total": 0, "history": []},
    }


def live_status(kind: str, f: dict[str, Any]) -> str:
    """A live attempt's lane status from KiroCrew's view of its agent."""
    if f["queued"]:
        return "queued"
    if f["awaiting"]:
        return "awaiting_approval"
    if f["stalled"]:
        return "stalled"
    return "running" if kind in ("work", "discuss") else "fixing"


def _name(path: str) -> str:
    return path.rstrip("/").rsplit("/", 1)[-1] + ("/" if path.endswith("/") else "")


def paused_from(events: Any) -> float:
    """Seconds a run spent ended before a retry picked it up again, from its ``run`` events (runs from before
    ``paused_s`` was kept)."""
    paused, ended = 0.0, None
    for e in events:
        if e.get("kind") != "run":
            continue
        text = str(e.get("text") or "")
        if text.startswith("Retry"):
            if ended is not None:
                paused += max(0.0, float(e.get("at") or 0) - ended)
                ended = None
        elif not text.startswith("Run started"):
            ended = float(e.get("at") or 0)
    return round(paused, 1)


class _Keep(dict):
    def __missing__(self, key: str) -> str:
        return "{" + key + "}"


class TeamRun:
    def __init__(self, state: dict[str, Any], deps: Deps, events: Any = ()) -> None:
        self.s, self.d = state, deps
        self.rid, self.parent = state["id"], f"{APP_NAME}:{state['id']}"  # the parent session key of its agents
        self.team = state["team"]
        self._index()
        self.events: deque[dict[str, Any]] = deque(events, maxlen=EVENTS_KEPT)
        if "paused_s" not in state:
            state["paused_s"] = paused_from(self.events)
        self._unsaved: list[dict[str, Any]] = []
        self._lock = asyncio.Lock()
        self._save_lock = asyncio.Lock()
        self._head: str | None = None  # the run branch head, known within one tick
        self.errors = 0
        self._tools: dict[str, toolrun.Job] = {}  # tool nodes running in the integration worktree (in memory only)

    def _index(self) -> None:
        """The roles by key, in team order (again after a fan-out template's instances went in)."""
        self.roles = {r["key"]: r for r in self.team["roles"]}
        self.order = [r["key"] for r in self.team["roles"]]

    def is_template(self, key: str) -> bool:
        return bool(self.roles[key].get("fan_out"))

    def deps_of(self, key: str) -> list[str]:
        """What *key* waits for: its ``depends_on``, each fan-out template followed by its instances."""
        out: list[str] = []
        for d in self.roles[key]["depends_on"]:
            out.append(d)
            out.extend(self.lane(d).get("instances") or [])
        return out

    def flat_deps(self, key: str) -> list[str]:
        """Its dependencies as roles that work: a fan-out template stands for its instances (none before it expanded)."""
        return list(dict.fromkeys(k for k in self.deps_of(key) if not self.is_template(k)))

    def expand_keys(self, keys: list[str]) -> list[str]:
        """Role keys with each fan-out template replaced by its instances (a tool's ``bounce_to``)."""
        return list(dict.fromkeys(x for k in keys if k in self.roles
                                  for x in ((self.lane(k).get("instances") or []) if self.is_template(k) else [k])))

    @property
    def impl(self) -> list[str]:
        """The roles that make the tests pass (they get bounced); the ownership file may name them during the run."""
        owners = {o.get("role") for o in self.team.get("test_owners", [])}
        return [k for k in self.order if k in owners and self.lane(k)["status"] != "skipped" and self.tool_of(k) is None
                and not self.is_template(k)]

    @property
    def test_writers(self) -> list[str]:
        return [k for k in self.order if any(g.startswith("tests/") for g in self.roles[k]["writable"]) and self.tool_of(k) is None
                and not self.is_template(k)]

    def tool_of(self, key: str) -> dict[str, Any] | None:
        """The role's ``tool`` (tool node: a command the app runs instead of an agent), else None."""
        tool = self.roles[key].get("tool")
        return tool if isinstance(tool, dict) else None

    def budget(self, key: str) -> dict[str, float] | None:
        """Node budget of an agent role: its own ``budget``, else the team's ``defaults.budget``; None: no budget."""
        if self.tool_of(key) is not None:
            return None
        return clean_budget(self.roles[key].get("budget")) or clean_budget(self.team.get("defaults", {}).get("budget"))

    @property
    def ended(self) -> bool:
        return self.s["status"] in ENDED

    def lane(self, key: str) -> dict[str, Any]:
        return self.s["lanes"][key]

    def title(self, key: str) -> str:
        """Its title; a fan-out template's without the placeholder ("Rough cut {item}" → "Rough cut")."""
        role = self.roles[key]
        return template_title(role["title"]) if role.get("fan_out") else role["title"]

    def max_attempts(self, key: str | None = None) -> int:
        """Rounds a role may take; every manual retry of it allows one more."""
        extra = int(self.lane(key).get("extra") or 0) if key else 0
        if key:  # a discussion at its gate is not a fix: it does not count against them
            extra += sum(a.get("kind") == "discuss" for a in self.lane(key)["attempts"])
        return 1 + int(self.team.get("defaults", {}).get("max_fix_rounds", 2)) + extra

    def emit(self, kind: str, text: str, role: str | None = None, frm: str | None = None, to: str | None = None,
             data: dict[str, Any] | None = None) -> None:
        self.s["seq"] = int(self.s.get("seq") or 0) + 1
        ev = {"seq": self.s["seq"], "at": self.d.now(), "kind": kind, "role": role, "text": " ".join(text.split())[:360],
              "from": frm, "to": to, "data": data or None}
        self.events.append(ev)
        self._unsaved.append(ev)

    async def save(self) -> None:
        async with self._save_lock:
            text = json.dumps(self.s, ensure_ascii=False)
            events, self._unsaved = self._unsaved, []
            try:
                await asyncio.to_thread(self.d.store.write, self.rid, text, [json.dumps(e, ensure_ascii=False) + "\n" for e in events])
            except BaseException:
                self._unsaved[:0] = events
                raise

    # --- the tick ------------------------------------------------------------------------------------------- #

    async def tick(self) -> None:
        if self.ended or self._lock.locked():
            return
        async with self._lock:
            try:
                await self._advance()
                self.errors = 0
            except Exception as exc:
                self.errors += 1
                if self.errors >= ERRORS_TO_FAIL:
                    await self.stop(status="failed", text=f"The run hit an error and stopped: {exc}")
                raise
            finally:
                await self.save()

    async def run_head(self) -> str:
        if self._head is None:
            self._head = await gitwork.head(Path(self.s["run_wt"]))
        return self._head

    async def _advance(self) -> None:
        self._head = None
        if self.s["base"] is None:
            await self._setup()
        mgr = self.d.manager()
        await self._resolve_ownership()
        i = 0
        while i < len(self.order):  # by position: a template that expands puts its instances right after it
            if self.ended:
                return
            await self._step(self.order[i], mgr)
            i += 1
        if self.s["needs_test"] and not self.ended and not self._tools:  # not while a tool works in the run's worktree
            await self._test_and_bounce(mgr)
        if not self.ended:
            self._settle()

    async def _setup(self) -> None:
        s = self.s
        try:
            source = s.get("source")
            starter = self.team.get("starter")  # a folder of the app (starters/<name>/): the company template
            template = Path(source) if source else CONTENT_ROOT / starter if starter else self.d.template
            packs = [CONTENT_ROOT / p for p in spec_packs(self.team)]  # laid into the repo where missing
            base = await gitwork.create_repo(template, Path(s["repo"]), s["requirement"], s["title"],
                                             existing=bool(source), overlay=packs or None,
                                             keep_title=bool(starter and not source), values=self.starter_values(),
                                             root=self.fs_root, within=CONTENT_ROOT)
            await gitwork.add_worktree(Path(s["repo"]), Path(s["run_wt"]), s["branch"], base, root=self.fs_root)
            shared = [p for p in (self.team.get("shared_paths") or []) if isinstance(p, str)]
            if shared:
                gitwork.exclude_shared(Path(s["repo"]), shared, root=self.fs_root)
            self.link_shared(Path(s["run_wt"]))
        except Exception as exc:  # noqa: BLE001
            self._end("failed", f"Run failed: error creating the repository: {exc}")
            return
        s["base"], s["status"] = base, "running"

    async def _step(self, key: str, mgr: Any) -> None:
        lane, tool = self.lane(key), self.tool_of(key)
        if self.is_template(key):  # a fan-out template does no work: once its inputs are in, it becomes its instances
            if lane["status"] == "waiting" and self._ready(key):
                await self._expand(key)
            return
        if lane["status"] == "waiting":
            if self._ready(key):
                # The integration worktree is a tool's while it runs: one tool at a time, and a read-only role's first
                # start (it cleans that worktree) waits for it.
                if self._tools and (tool is not None or not self.roles[key]["writable"]):
                    return
                missing = self._member_missing(key)
                if missing:  # held until a person adds the member: once, not every tick
                    if lane.get("awaiting_member") != missing:
                        lane["awaiting_member"] = missing
                        self.emit("member", f"{self.title(key)} has not started: the Crew \"Agents\" page has no member {missing}; add it and the role starts by itself", role=key)
                    return
                if lane.get("awaiting_member"):
                    self.emit("member", f"Member {lane['awaiting_member']} was added; {self.title(key)} starts", role=key)
                    lane["awaiting_member"] = None
                await self._start(key, "work", mgr)
            return
        if tool is not None:
            if lane["status"] in ACTIVE and lane["attempts"]:
                await self._poll_tool(key)
            return
        if lane["status"] not in ACTIVE or not lane["attempts"] or mgr is None:
            return
        att = lane["attempts"][-1]
        if not att.get("agent"):
            await self._dispatch(key, att, mgr)
            return
        info = find_agent(mgr, att["agent"])
        if info is None:
            now = self.d.now()
            if now - att.setdefault("missing_since", now) >= LOST_GRACE_S:
                self._fail_lane(key, "KiroCrew can no longer find this sub-agent (did KiroCrew restart?)")
            return
        att.pop("missing_since", None)
        f = agent_fields(info)
        if f["done"]:
            if self._tools and self.roles[key]["writable"]:
                self._hold(key, att)  # its merge would change the worktree under the tool: after it
                return
            await self._finish(key, att, f)
        else:
            await self._refresh(key, att, f)

    def starter_values(self) -> dict[str, str]:
        """The team file's ``starter_vars``: placeholder → value, ``{run}`` and ``{repo}`` filled in."""
        raw = self.team.get("starter_vars") or {}
        title = json.dumps(str(self.s.get("title") or ""), ensure_ascii=False)[1:-1]  # safe inside JSON and Markdown
        return {str(k): str(v).replace("{run}", self.rid).replace("{repo}", self.s["repo"]).replace("{title}", title)
                for k, v in raw.items() if isinstance(k, str) and k and isinstance(v, (str, int, float))}

    def shared_root(self) -> Path:
        return Path(self.s["repo"]).parent / "shared"

    @property
    def fs_root(self) -> Path:
        """The app's work folder (``<work root>/runs/<rid>/repo`` → ``<work root>``): every file the app writes, copies or
        removes for this run is below it, and is reached from it without following a link (``safefs``)."""
        return Path(self.s["repo"]).parents[2]

    def place(self, wt: Path, rel: str) -> Path:
        """Where the file *rel* of worktree *wt* really is: in the run's shared folder when *rel* is one of the team's
        ``shared_paths`` (the worktree has a link there, which the app writes past rather than through), else in *wt*."""
        for p in self.team.get("shared_paths") or []:
            top = p.rstrip("/") if isinstance(p, str) else ""
            if top and (rel == top or (p.endswith("/") and rel.startswith(top + "/"))):
                return self.shared_root() / rel
        return Path(wt) / rel

    def read_run_file(self, rel: str) -> str:
        """A file of the run's integration worktree, as text, never through a link (an ``OSError`` when it is one)."""
        return safefs.read_text(self.fs_root, self.place(Path(self.s["run_wt"]), rel))

    def write_run_file(self, rel: str, text: str) -> None:
        """A file of the run's integration worktree written whole: a link in its place is replaced, never written through."""
        safefs.write_text(self.fs_root, self.place(Path(self.s["run_wt"]), rel), text)

    def link_shared(self, wt: Path) -> None:
        paths = [p for p in (self.team.get("shared_paths") or []) if isinstance(p, str)]
        if not paths:
            return
        try:
            gitwork.link_shared(wt, self.shared_root(), paths, root=self.fs_root)
        except OSError as exc:
            self.d.log.info("video-builder-team: %s cannot link shared files into %s: %s", self.rid, wt, exc)

    @property
    def decisions_file(self) -> str:
        v = self.team.get("decisions_file")
        return v if isinstance(v, str) and _app_rel(v) else DECISIONS_FILE

    @property
    def crew_noun(self) -> str:
        v = self.team.get("crew_noun")
        return v if isinstance(v, str) and v.strip() else "development team"

    @property
    def self_check(self) -> str:
        v = self.team.get("self_check")
        return v if isinstance(v, str) and v.strip() else "node tests/enterprise/_run.cjs"

    def _settled(self, key: str) -> bool:
        """Done as a dependency: merged (and, behind a person's gate, approved) or skipped."""
        lane = self.lane(key)
        if self.is_template(key):  # a fan-out template: once it expanded and every instance is done
            return lane["status"] == "skipped" or (lane["status"] == "expanded" and all(
                self._settled(k) for k in lane.get("instances") or [] if k in self.roles))
        if not self.roles[key]["writable"]:  # a reviewer: done, it let the work through, and a person did (its gate)
            return lane["status"] == "skipped" or (lane["status"] == "done" and bool(lane.get("passed")) and (
                self.roles[key].get("gate") != "human" or lane.get("gate") == "approved"))
        return lane["status"] == "skipped" or (lane["status"] == "merged" and (
            self.roles[key].get("gate") != "human" or lane.get("gate") == "approved"))

    def _after(self, key: str) -> set[str]:
        """The roles that wait for *key*, directly or further down (a deployment after the review)."""
        out: set[str] = set()
        for k in self.order:
            if any(d == key or d in out for d in self.deps_of(k)):
                out.add(k)
        return out

    def _before(self, key: str) -> set[str]:
        """The roles *key* waits for, directly or further up (a fan-out template's instances with it)."""
        out: set[str] = set()
        todo = self.deps_of(key)
        while todo:
            k = todo.pop()
            if k not in out:
                out.add(k)
                todo.extend(self.deps_of(k))
        return out

    def _ready(self, key: str) -> bool:
        role = self.roles[key]
        if not all(self._settled(d) for d in role["depends_on"]):
            return False
        if role.get("writable_from") and not (self.s.get("ownership") or {}).get("roles"):
            return False  # its directories are not known yet
        if role.get("deploy") and (self.s["needs_test"] or int(self.s["tests"].get("failed") or 0)):
            return False  # nothing red or untested goes out: a red run ends saying why
        if role["writable"]:
            return True
        # Read-only (the reviewer): every writing role it depends on (directly or further up) is in, no gate waits for
        # a person, and the latest test run has settled: green, or nothing left to send back (a bounced role is fixing,
        # not merged). A role beside it (the tester, when the team says the review does not wait for it) goes on.
        before = self._before(key)
        return not self.s["needs_test"] and all(self._settled(k) for k in self.order
                                                if self.roles[k]["writable"] and k in before)

    async def _start(self, key: str, kind: str, mgr: Any, *, failing: list[dict[str, Any]] | None = None,
                     conflicts: list[str] | None = None, review: str = "") -> None:
        """A new attempt: ``work`` (the role's first, or a retry of it), ``fix`` (failing tests), ``conflict`` (its
        merge) or ``review`` (what a "Needs changes" review found in its area). A tool role's round is a run of its command."""
        if self.tool_of(key) is not None:
            await self._start_tool(key)
            return
        s, lane, role, now = self.s, self.lane(key), self.roles[key], self.d.now()
        again = kind == "work" and bool(lane["attempts"]) and bool(lane.get("worktree"))  # a retry: its worktree stays
        if again and not role["writable"]:  # read-only: it looks at what is merged now, in its own snapshot
            run_head = await self.run_head()
            await gitwork.reset_clean(Path(lane["worktree"]))
            await gitwork.git(Path(lane["worktree"]), "reset", "-q", "--hard", run_head)
            lane["fork"] = run_head
        if kind == "work" and not again:
            run_wt = Path(s["run_wt"])
            run_head = await self.run_head()
            if role["writable"]:
                wt, branch = Path(s["repo"]).parent / "wt" / key, f"team/{self.rid}/{key}"
                if await gitwork.add_worktree(Path(s["repo"]), wt, branch, run_head, root=self.fs_root):
                    fork = run_head
                else:  # made before a restart: where it branched off
                    fork = await gitwork.merge_base(run_wt, branch, "HEAD")
                lane.update(worktree=str(wt), branch=branch, fork=fork, base_fork=fork)
                self.link_shared(wt)
            else:  # read-only (a reviewer): a snapshot of the run branch of its own, so merges that go on meanwhile (a
                # tester beside it) neither change what it reads nor count as its writes
                await gitwork.reset_clean(run_wt)
                wt, branch = Path(s["repo"]).parent / "wt" / key, f"team/{self.rid}/{key}"
                if not await gitwork.add_worktree(Path(s["repo"]), wt, branch, run_head, root=self.fs_root):
                    await gitwork.git(wt, "reset", "-q", "--hard", run_head)
                lane.update(worktree=str(wt), branch=branch, fork=run_head, base_fork=run_head)
                self.link_shared(wt)
            lane["started_at"] = now
            for dep in self.flat_deps(key):
                outs = ", ".join(_name(p) for p in self.roles[dep]["outputs"]) or "outputs"
                self.emit("handoff", f"{self.title(dep)} hands {outs} to {self.title(key)}", role=key, frm=dep, to=key,
                          data={"carry": outs})
        n = len(lane["attempts"]) + 1
        if kind == "fix":
            names = ", ".join(c["ac"] or c["name"] for c in failing[:6]) + (" and more" if len(failing) > 6 else "")
            caught_up = await self._catch_up(key)
            task, label = self._fix_task(key, n, failing, caught_up, said=review), f"Fix {names}"
        elif kind == "conflict":
            task, label = self._conflict_task(key, n, conflicts or []), "Resolve merge conflict"
        elif kind == "review":
            caught_up = await self._catch_up(key)
            task, label = self._review_task(key, n, review, caught_up), "Change as the review says"
        elif kind == "revise":  # never merged yet (a wrong ownership file): it redoes its own branch as it is
            caught_up = await self._catch_up(key) if lane.get("merged_sha") else False
            task, label = self._revise_task(key, n, review, caught_up), "Rewrite as the person says"
        elif kind == "discuss":  # a person at its gate talks with it: it answers, and changes its documents if it has to
            caught_up = await self._catch_up(key) if role["writable"] and lane.get("merged_sha") else False
            task, label = self._discuss_task(key, n, review, caught_up), "Discuss"
        else:
            task, label = self._work_task(key, n), ("Start again" if n > 1 else "")
        lane["attempts"].append({"n": n, "kind": kind, "label": label, "agent": None, "conv": None, "task": task,
                                 "requested_at": now, "started": None, "ended": None, "error": None, "summary": None,
                                 "credits": None, "tries": 0})
        lane.update(attempt=n, status="queued" if kind in ("work", "discuss") else "fixing", done_at=None)
        await self.save()  # the intent is on disk before anything starts
        await self._dispatch(key, lane["attempts"][-1], mgr)

    async def _dispatch(self, key: str, att: dict[str, Any], mgr: Any) -> None:
        if self.ended:
            return
        known = {i for k in self.order for a in self.lane(k)["attempts"] for i in [a.get("agent"), *a.get("dead", [])]} - {None}
        info = find_by_tag(mgr, self.parent, self._matcher(key, att["n"]))
        if info is None or getattr(info, "id", None) in known:
            try:
                info = await self._launch(key, att, mgr)
            except Exception as exc:  # noqa: BLE001
                info = find_by_tag(mgr, self.parent, self._matcher(key, att["n"]))  # it may have started anyway
                if info is None or getattr(info, "id", None) in known:
                    self._fail_lane(key, f"Dispatch failed: {type(exc).__name__}: {exc}")
                    return
            if self.ended:  # stopped while a continuation was being started
                if info is not None and not getattr(info, "done", False):
                    await cancel(mgr, info.id)
                return
            if info is None:
                self._fail_lane(key, "Kiro Crew did not open a session for this role")
                return
        f = agent_fields(info)
        if f["done"] and f["outcome"] != "completed":
            att["agent"] = f["id"] or None
            self._fail_lane(key, f"KiroCrew did not take this job: {f['error'] or 'stopped'}")
            return
        conv = f["id"]  # the session a fix round continues
        att.update(agent=f["id"], conv=conv, error=None, queued_reason=f["queued_reason"])
        self.lane(key).update(conv=conv, status=live_status(att["kind"], f))
        task = self.assignment(key) if self.roles[key].get("assignment") or self.s.get("plan") else ""
        label = ((f"Orchestrator dispatched: {self.title(key)} · {task}" if task else f"{self.title(key)} starts") if att["kind"] == "work" and att["n"] == 1
                 else f"{self.title(key)} started, round {att['n']}: {att['label']}")
        if att.get("again"):
            label += f" ({att.pop('again')})"
        self.emit("spawned", label, role=key)
        await self.save()

    async def _launch(self, key: str, att: dict[str, Any], mgr: Any) -> Any | None:
        """A fix round continues the role's own session (it keeps its context); else a new session in the run's folder,
        booted as the role's Crew member: a person can open it, read every step, type into it."""
        lane, role, defaults = self.lane(key), self.roles[key], self.team.get("defaults", {})
        model = role.get("model") or defaults.get("model")
        att["via"] = "fresh"
        if att["kind"] != "work" and lane.get("conv"):
            att["via"] = "continue"
            try:
                info = await mgr.continue_conversation_async(lane["conv"], att["task"], parent_session_key=self.parent,
                                                             cwd=lane["worktree"], model=model or None)
                why = str(getattr(info, "error", "") or "") if info is not None else "not supported"
            except Exception as exc:  # noqa: BLE001
                info, why = None, f"{type(exc).__name__}: {exc}"
            if info is not None and not (getattr(info, "done", False) and why):
                return info
            self.d.log.info("video-builder-team: %s/%s cannot continue its session (%s): a new one takes over",
                            self.rid, key, why[:160])
            att["via"] = "fresh"
            if self.ended:
                return None
        task = att["task"] if att["kind"] == "work" else self._with_context(key, att["task"])
        return mgr.spawn_session(task, parent_session_key=self.parent, cwd=lane["worktree"], model=model,
                                 title=f"{self.title(key)} agent", folder=f"{self.s['title'][:24]} · {self.rid}",
                                 agent=role.get("member") or "")

    async def _refresh(self, key: str, att: dict[str, Any], f: dict[str, Any]) -> None:
        lane, now = self.lane(key), self.d.now()
        lane["status"] = live_status(att["kind"], f)
        if f["queued"]:
            return
        if att.get("started") is None:
            att["started"] = f["started"] or now
        if await self._over_budget(key, att, f):
            return
        tool = short(self.d.scrub(f["last_tool"]))
        if tool and tool != lane.get("tool_seen") and now - float(lane.get("tool_at") or 0) >= TOOL_EVENT_GAP_S:
            lane["tool_seen"], lane["tool_at"] = tool, now
            self.emit("tool", f"{self.title(key)}: {tool}", role=key)
        # The worktree only changes through the agent's tool calls: look again after new ones (or now and then).
        since = now - float(lane.get("stats_at") or 0)
        if since >= STATS_EVERY_S or (since >= STATS_GAP_S and f["tool_count"] != lane.get("stats_tools")):
            lane["stats_tools"], lane["stats_at"] = f["tool_count"], now
            await self._stats(key)

    async def _over_budget(self, key: str, att: dict[str, Any], f: dict[str, Any]) -> bool:
        """Node budget: at 80% of its minutes or tool calls (whichever is further) the agent's turn is stopped and it is told
        to wrap up, once an attempt; at 120% it is stopped and the lane waits for a person (retry gives it another
        round). True when it was stopped. A discussion at a gate has no budget."""
        b = self.budget(key)
        if b is None or att["kind"] == "discuss" or not att.get("agent") or att.get("started") is None:
            return False
        if f.get("talking"):
            return False  # a person is talking to it in the session: this time does not count against the budget
        now, mgr = self.d.now(), self.d.manager()
        tools = int(f.get("tool_total") or f["tool_count"] or 0)
        # The budget counts from its first action: when Crew has too many sessions running at once, a session is opened but sits in the queue (measured: 5 agents idled 16–21 minutes and were then judged dead by the budget).
        # Time in the queue does not count, however long it is.
        if att.get("active_from") is None and tools > 0:
            att["active_from"] = now
        if att.get("active_from") is None:
            return False  # it has not started yet: it is queued in Crew, however long; the budget starts counting when its turn comes
        mins = max(0.0, now - float(att["active_from"])) / 60
        use = max(mins / b["minutes"] if b.get("minutes") else 0.0, tools / b["tools"] if b.get("tools") else 0.0)
        used = f"{round(mins)} minutes, {tools} tool calls"
        if use >= BUDGET_STOP:
            if mgr is not None:
                att["snap"] = {"turns": f["turns"], "tool_count": tools, "last_tool": short(self.d.scrub(f["last_tool"])),
                               "last_activity": f["last_activity"], "recent_tools": list(mgr.recent(att["agent"])),
                               "text_tail": (f["text"] or f["result"]).strip()[-300:] or None}
                att["calls"] = list(mgr.history(att["agent"]))
                await cancel(mgr, att["agent"])
            att["budget_stopped"] = {"at": now, "minutes": round(mins, 1), "tools": tools}
            self._fail_lane(key, f"Over budget: used {used} (budget {budget_text(b)}); stopped to wait for a person")
            return True
        if use >= BUDGET_WARN and not att.get("budget_warned"):
            text = (f"(Orchestrator) This step is nearly out of budget (used {used}, budget {budget_text(b)}). Wrap up now: commit what is already done, "
                    "write at the end of your output document what is left undone and where you are stuck, then reply DONE.")
            remind, sent = getattr(mgr, "remind", None), False
            if remind is not None:
                try:
                    sent = bool(await remind(att["agent"], text))
                except Exception as exc:  # noqa: BLE001 - it is stopped at 120% either way
                    self.d.log.info("video-builder-team: %s/%s cannot be told about its budget: %s", self.rid, key, exc)
            att["budget_warned"] = {"at": now, "minutes": round(mins, 1), "tools": tools, "sent": sent}
            self.emit("warn", f"{self.title(key)} is close to its budget; " + ("it was told to wrap up" if sent else "the reminder was not sent"), role=key)
        return False

    async def _catch_up(self, key: str) -> bool:
        """Before a fix round: its branch (merged already) fast-forwards to the run branch, so the failing tests and
        everyone else's code are in its worktree. What it changed so far is kept for the board; this round counts
        from here."""
        lane = self.lane(key)
        wt = Path(lane["worktree"])
        if not await gitwork.fast_forward(wt, self.s["branch"]):
            self.d.log.info("video-builder-team: %s/%s cannot fast-forward to the run branch", self.rid, key)
            return False
        head = await gitwork.head(wt)
        lane["prior"] = {"files": lane["files"], "lines": lane["lines"], "commits": lane["commits"],
                         "file_count": lane.get("file_count", len(lane["files"]))}
        lane.update(fork=head, merged_sha=head)
        return True

    async def _stats(self, key: str) -> None:
        lane = self.lane(key)
        if not lane.get("worktree") or not lane.get("fork"):
            return
        st = await gitwork.stats(Path(lane["worktree"]), lane["fork"])
        files, count, lines, commits = st["files"], st["count"], st["lines"], st["commits"]
        prior = lane.get("prior")
        if prior:  # earlier rounds, already merged, plus this one
            by = {f["path"]: dict(f) for f in prior["files"]}
            for f in st["files"]:
                old = by.get(f["path"])
                if old is None:
                    by[f["path"]] = dict(f)
                else:
                    old.update(added=old["added"] + f["added"], removed=old["removed"] + f["removed"],
                               status="A" if old["status"] == "A" else f["status"])
            files = sorted(by.values(), key=lambda f: (-(f["added"] + f["removed"]), f["path"]))[:12]
            count = prior["file_count"] + sum(f["path"] not in {p["path"] for p in prior["files"]} for f in st["files"])
            lines = {k: prior["lines"][k] + st["lines"][k] for k in ("added", "removed")}
            shas = {c["sha"] for c in prior["commits"]}
            commits = (prior["commits"] + [c for c in st["commits"] if c["sha"] not in shas])[-8:]
        lane.update(files=files, file_count=count, lines=lines, commits=commits)
        seen = lane.setdefault("seen_commits", [])
        for c in commits:
            if c["sha"] not in seen:
                seen.append(c["sha"])
                self.emit("committed", f"{self.title(key)} committed: {c['subject']}", role=key)
        del seen[:-50]
        self._violations(key, st["paths"])

    def _violations(self, key: str, paths: list[str]) -> None:
        lane, globs = self.lane(key), self.roles[key]["writable"]
        for p in paths:
            if gitwork.is_host_path(p) or p in lane["violations"] or gitwork.matches(p, globs) or len(lane["violations"]) >= 50:
                continue
            lane["violations"].append(p)
            if len(lane["violations"]) <= 12:
                self.emit("violation", f"{self.title(key)} changed {p}, which is not theirs", role=key)

    async def _finish(self, key: str, att: dict[str, Any], f: dict[str, Any]) -> None:
        lane, now = self.lane(key), self.d.now()
        att["ended"] = now
        att["started"] = att.get("started") or f["started"] or att["requested_at"]
        att["summary"] = parse_done(f["result"]) or parse_done(f["text"]) or gist(f["result"] or f["text"])
        mgr = self.d.manager()
        recent = list(mgr.recent(f["id"])) if mgr is not None else []
        tail = (f["text"] or f["result"]).strip()
        att["snap"] = {"turns": f["turns"], "tool_count": f["tool_count"], "last_tool": short(self.d.scrub(f["last_tool"])),
                       "last_activity": f["last_activity"], "recent_tools": recent, "text_tail": tail[-300:] or None}
        att["reply"] = self.d.scrub(f["result"] or f["text"])[:REPLY_KEEP]
        att["calls"] = list(mgr.history(f["id"])) if mgr is not None else []
        att["credits"] = await self._credits(att)
        if (f["outcome"] == "failed" and not self.ended and not att.get("fresh_retry")
                and TRANSIENT_ERROR.search(str(f["error"] or ""))):
            # the model backend kept failing in that session (it was told to carry on already): once more in a new one,
            # with the worktree as it was left
            att["fresh_retry"] = True
            await self._again(key, att, "model backend error; continue in a fresh session")
            return
        said = f"{f['result'] or ''}\n{f['text'] or ''}"
        if (f["outcome"] == "completed" and not self.ended and not att.get("scope_retry")
                and SCOPE_DENIED.search(said)):
            # the session could not write in its own worktree (Crew scoped it elsewhere): the work is not the agent's
            # fault and not done; once more in a new session, set to the worktree again
            att["scope_retry"] = True
            self.emit("warn", f"The session of {self.title(key)} cannot write its own working directory (wrong write scope); redoing it in a fresh session", role=key)
            await self._again(key, att, "the session's write scope is wrong; redo in a fresh session")
            return
        if f["outcome"] != "completed" and att["kind"] == "discuss" and not self.ended:
            # the answer did not come: the gate is open again as it was, the person can ask once more or decide
            self.lane(key).update(status="merged" if self.roles[key]["writable"] else "done", done_at=now)
            self._discussed(key, att, failed=f["error"] or "stopped")
            return
        if f["outcome"] != "completed":
            # A failed fix round leaves the role's merged work in place, and the run goes on without it.
            self._fail_lane(key, f["error"] or "stopped", keep_merged=att["kind"] == "fix")
            return
        if att["summary"]:
            lane["summary"] = att["summary"]
        self.emit("done", f"{self.title(key)} finished" + (f": {att['summary']}" if att["summary"] else ""), role=key)
        if self.roles[key]["writable"]:
            await self._integrate(key)
        elif att["kind"] == "discuss":  # a reviewer answered the person: its verdict stands, the gate is open again
            lane.update(status="done", done_at=now)
            self._discussed(key, att)
        else:
            await self._review_done(key, att)

    async def _again(self, key: str, att: dict[str, Any], why: str) -> None:
        """The same attempt once more, in a new agent (the old one is remembered, so it is never adopted again)."""
        att.setdefault("dead", []).append(att["agent"])
        att.update(agent=None, conv=None, started=None, ended=None, error=None, tries=0, snap=None, reply=None, calls=None,
                   again=why)
        self.lane(key)["status"] = "queued" if att["kind"] in ("work", "discuss") else "fixing"
        await self.save()
        await self._dispatch(key, att, self.d.manager())

    def _resume(self) -> None:
        """An ended run carries on; the time it spent ended is not working time: the wall clock leaves it out."""
        gap = max(0.0, self.d.now() - float(self.s.get("ended_at") or self.d.now()))
        self.s.update(status="running", ended_at=None, paused_s=round(float(self.s.get("paused_s") or 0) + gap, 1))
        self.errors = 0

    async def retry(self, keys: list[str] | None = None, note: str = "") -> list[str]:
        """The person's retry: every failed role (or the given ones) gets one more round, and an ended run carries on.
        A role whose work never got merged starts over in its own worktree (what it left there stays); a role that
        failed later is sent back with what is failing now, or its merge is tried again."""
        async with self._lock:
            if self.s["status"] == "branched":  # it goes on in its branch runs
                return []
            failed = [k for k in self.order if self.lane(k)["status"] == "failed"]
            if not keys and not failed and self.ended:  # it ended on a "Needs changes" review: the person sends that back
                rev = next((k for k in self.order if not self.roles[k]["writable"] and self.lane(k)["status"] == "done"), None)
                last = self.lane(rev)["attempts"][-1] if rev and self.lane(rev)["attempts"] else {}
                review = last.get("reply") or ""
                if (last.get("summary") or "").startswith("Needs changes") and review_targets(review, self.team["roles"]):
                    self._resume()
                    if note:  # the person's decisions on what the review left to them
                        self.s["review_note"] = note
                    self.emit("run", "Retry: change as the review says" + (", with the person's decision" if note else ""))
                    picked = await self._review_bounce(rev, review)
                    self._settle()
                    await self.save()
                    return picked
            picked = [k for k in self.order if k in set(keys)] if keys else failed
            if not picked or any(k not in failed for k in picked):
                return []
            if self.ended:
                self._resume()
            self.emit("run", f"Retry: {', '.join(self.title(k) for k in picked)}")
            mgr = self.d.manager()
            for key in picked:
                lane = self.lane(key)
                lane["extra"] = int(lane.get("extra") or 0) + 1
                last = lane["attempts"][-1] if lane["attempts"] else None
                if self.is_template(key):  # a fan-out template reads its list again
                    lane.update(status="waiting", summary=None, error=None)
                    if self._ready(key):
                        await self._expand(key)
                    continue
                if self.tool_of(key) is not None:  # a tool runs again (now, or once the integration worktree is free)
                    lane["status"] = "waiting"
                    if self._ready(key) and not self._tools:
                        await self._start(key, "work", mgr)
                elif last is not None and last["kind"] == "conflict":
                    await self._integrate(key)  # merge again: a conflict goes back to it, with the round it was given
                elif lane.get("merged_sha"):
                    t = self.s["tests"]
                    failing = [c for c in t["cases"] if c.get("owner") == key and c["status"] == "fail"]
                    lane.update(status="merged", stuck=False)
                    if failing:
                        await self._start(key, "fix", mgr, failing=failing)
                else:
                    lane.update(status="waiting" if not self._ready(key) else lane["status"])
                    if self._ready(key):
                        await self._start(key, "work", mgr)
            self._settle()
            await self.save()
            return picked

    async def _integrate(self, key: str) -> None:
        """Commit its leftovers, record what it changed, merge it into the run branch."""
        s, lane, role = self.s, self.lane(key), self.roles[key]
        wt = Path(lane["worktree"])
        paths, sha = await gitwork.commit_leftovers(wt, role["writable"], key)
        if paths:
            lane.setdefault("seen_commits", []).append(sha)
            self.emit("committed", f"The app committed {len(paths)} files for {self.title(key)}", role=key)
        _, committed = await asyncio.gather(self._stats(key), gitwork.committed_paths(wt, lane["fork"]))
        self._violations(key, committed)
        # what it changed outside its area and then put back (a stub to try its tests, a checkout that only touched line
        # endings) was seen live but is not part of its work: the badge keeps what it merges, and what earlier rounds did
        kept = set(committed) | set(lane.get("merged_violations") or [])
        lane["violations"] = [v for v in lane["violations"] if v in kept]
        lane["merged_violations"] = list(lane["violations"])
        head, att = await gitwork.head(wt), lane["attempts"][-1]
        if att["kind"] == "discuss" and head == lane.get("merged_sha"):  # it only answered: the gate is open again
            lane.update(status="merged", done_at=self.d.now())
            self._discussed(key, att)
            return
        if att["kind"] != "work" and head == lane.get("merged_sha"):
            # Nothing new since its last merge: sending the same failures back again would only spend credits.
            lane.update(status="merged", done_at=self.d.now(), stuck=True)
            self.emit("failed", f"{self.title(key)}, round {lane['attempt']}, changed nothing: {att.get('summary') or 'no reason given'}", role=key)
            self.s["needs_test"] = True  # same head, so no new test run: only who to send the failures to is looked at again
            return
        own = self.team.get("ownership")
        if own and own.get("from") == key and lane["attempt"] < self.max_attempts(key):
            err = ownership_problem(wt / own["file"], [k for k in self.order if self.roles[k].get("writable_from")],
                                    root=self.fs_root)
            if err:  # the team cannot be dispatched from a wrong ownership file: it goes back before it is merged
                self.emit("bounce", f"The ownership file is wrong; sent back to {self.title(key)}: {err}", role=key, frm="run", to=key)
                await self._start(key, "revise", self.d.manager(), review=f"The ownership file you wrote, `{own['file']}`, cannot be used: {err}. "
                                  "Fix it in the format given in the task description (changing only this file is fine), then commit.")
                return
        res = await gitwork.merge(Path(s["run_wt"]), lane["branch"], f"[run] merge {self.title(key)} (round {lane['attempt']})")
        self._head = None
        now = self.d.now()
        sha = lane["commits"][-1]["sha"] if lane["commits"] else lane["fork"][:7]
        s["merges"].append({"role": key, "sha": sha, "at": now, "status": "merged" if res["ok"] else "conflict",
                            "files": lane.get("file_count", 0), "note": res["note"]})
        if res["ok"]:
            lane.update(status="merged", done_at=now, merged_sha=head)
            if key in self.test_writers and att["kind"] == "fix":
                for k in self.impl:  # the tests changed: an implementer that gave up on the old ones may be sent back
                    self.lane(k)["stuck"] = False
            self.emit("merged", f"The branch of {self.title(key)} is merged into the run branch", role=key, frm=key, to="run")
            if own and own.get("from") == key:
                await self._resolve_ownership()  # before any role it dispatches is looked at in this same tick
            if role.get("deploy") and self.d.deploy is not None:
                await self._deploy(key, role["deploy"])
                if lane["status"] != "merged":
                    return  # sent back or failed
            self._open_gate(key, att)
            if key in self.impl or key in self.test_writers or any(self.lane(k)["status"] == "merged" for k in self.impl):
                s["needs_test"] = True
            return
        self.emit("conflict", f"{self.title(key)} has a merge conflict: {res['note']}", role=key, frm=key, to="run",
                  data={"paths": [p.strip() for p in str(res.get("note") or "").replace("、", ",").split(",") if p.strip()][:12]})
        if lane["attempt"] >= self.max_attempts(key):
            self._fail_lane(key, f"Merge conflict, and the fix rounds are used up: {res['note']}")
            return
        self.emit("bounce", f"Merge conflict; sent back to {self.title(key)}", role=key, frm="run", to=key)
        await self._start(key, "conflict", self.d.manager(), conflicts=res["conflicts"] or [res["note"]])

    def _open_gate(self, key: str, att: dict[str, Any]) -> None:
        """After its work is in the run branch (a merge, or a tool's commit): a person's gate opens, with what the role
        proposes there (ownership, delivery tag, matters for the person to decide) read from the run branch."""
        role, lane = self.roles[key], self.lane(key)
        if role.get("gate") != "human" or lane.get("gate") == "approved":
            return
        if role.get("plan"):
            self._read_plan(key, role["plan"])
        if role.get("delivery"):
            self._read_delivery(key, role["delivery"])
        if role.get("questions"):
            self._read_questions(key, role["questions"])
        if att["kind"] == "discuss":  # it answered and changed its documents: the person looks again
            self._discussed(key, att, changed=True)
        else:
            lane["gate"] = "pending"
            self.emit("gate", f"Waiting for approval: {role.get('gate_label') or self.title(key)}", role=key, frm=key, to="person")

    async def _test_and_bounce(self, mgr: Any) -> None:
        """The app's own test run on the run branch; failing cases go back to the role that owns them."""
        s, t = self.s, self.s["tests"]
        run_wt = Path(s["run_wt"])
        head = await self.run_head()
        if head != t.get("head"):  # this exact head was tested before a restart: its result stands
            try:
                wall = await self.d.run_tests(run_wt, self._tested_team())
            except checks.TestsUnavailable as exc:  # without tests nothing can be checked: stop spending credits
                await self.stop(status="failed", text=f"Run failed: the app cannot run the tests: {exc}")
                return
            finally:
                await gitwork.reset_clean(run_wt)  # what the tests left behind must not get in a merge's way
            t.update({k: wall[k] for k in ("at", "cases", "passed", "failed", "total")}, head=head,
                     command=wall.get("command") or t.get("command", ""))
            t["history"] = (t.get("history", []) + [{"at": wall["at"], "passed": wall["passed"], "failed": wall["failed"]}])[-60:]
            note = ""
            if t["total"] and not t["failed"]:
                note = ": all green"
            elif t["total"] and not t["passed"] and not any(self.lane(k)["status"] == "merged" for k in self.impl):
                note = ": nothing implemented yet, all red"
            # every case's status rides along: a replay of the run turns the test wall cell by cell
            self.emit("tests", f"Tests {t['passed']}/{t['total']}{note}", data={"passed": t["passed"], "total": t["total"],
                      "cases": [[c["id"], c["status"]] for c in t["cases"]][:400]})
        s["needs_test"] = False
        # A test of one role often needs another's work: nobody is sent back until every implementing role is in.
        if not all(self.lane(k).get("merged_sha") or self.lane(k)["status"] == "failed" for k in self.impl):
            return
        for key in self.impl:
            lane = self.lane(key)
            failing = [c for c in t["cases"] if c.get("owner") == key and c["status"] == "fail"]
            if (lane["status"] != "merged" or lane.get("stuck") or not failing or lane["attempt"] >= self.max_attempts(key)
                    or self.ended):
                continue
            names = ", ".join(c["ac"] or c["name"] for c in failing[:6]) + (" and more" if len(failing) > 6 else "")
            self.emit("bounce", f"{names} failed; sent back to {self.title(key)}", role=key, frm="tests", to=key,
                      data={"cases": [c["ac"] or c["name"] for c in failing][:24]})
            await self._start(key, "fix", mgr, failing=failing)
        await self._test_writer_bounce(mgr)

    async def _deploy(self, key: str, spec: dict[str, Any]) -> None:
        """Deploy execution: the deploy role wrote the configuration and checked it itself; the app starts the service the way it
        says and calls it healthy only when it answers. A failure goes back to the role, like a red test."""
        lane = self.lane(key)
        try:
            res = await self.d.deploy(self.rid, Path(self.s["run_wt"]), spec)  # type: ignore[misc]
        except Exception as exc:  # noqa: BLE001
            res = {"ok": False, "error": f"{type(exc).__name__}: {exc}"}
        if res.get("ok"):
            lane["deployed"] = {"url": res["url"], "at": self.d.now()}
            note = f"; {res['note']}" if res.get("note") else ""
            text = f"Deployed on this machine: {res['url']} (the orchestrator started the service from the configuration {self.title(key)} wrote; health check passed{note})"
            self.emit("deployed", text, role=key, data={"url": res["url"]})
            return
        why = str(res.get("error") or "did not start")[:300]
        if lane["attempt"] < self.max_attempts(key):
            self.emit("bounce", f"Deployment did not succeed; sent back to {self.title(key)}: {why}", role=key, frm="run", to=key)
            await self._start(key, "fix", self.d.manager(), failing=[{"name": "health check after deployment", "file": "deploy/local.json",
                                                                       "message": why, "ac": None}])
        else:
            self._fail_lane(key, f"Deployment did not succeed: {why}")

    # --- tool nodes: a role that is a command ------------------------------------------------------------------- #

    def tool_command(self, key: str) -> str:
        """The tool's command with the team's ``starter_vars`` placeholders filled in (as in the run's files)."""
        cmd = str(self.tool_of(key)["run"])  # type: ignore[index]
        for name, value in self.starter_values().items():
            cmd = cmd.replace(name, value)
        return cmd

    async def _start_tool(self, key: str) -> None:
        """A tool role's next round: its command runs in the integration worktree, where the merged work is."""
        lane, tool, now = self.lane(key), self.tool_of(key), self.d.now()
        if not lane["attempts"]:
            lane["started_at"] = now
            for dep in self.flat_deps(key):
                outs = ", ".join(_name(p) for p in self.roles[dep]["outputs"]) or "outputs"
                self.emit("handoff", f"{self.title(dep)} hands {outs} to {self.title(key)}", role=key, frm=dep, to=key,
                          data={"carry": outs})
        n = len(lane["attempts"]) + 1
        att = {"n": n, "kind": "tool", "label": tool["label"], "agent": None, "conv": None, "task": self.tool_command(key),
               "requested_at": now, "started": now, "ended": None, "error": None, "summary": None, "credits": None,
               "tries": 0, "log": f"{toolrun.LOG_DIR}/{key}-{n}.log"}
        lane["attempts"].append(att)
        lane.update(attempt=n, status="running", done_at=None)
        if not self._take_slot(key, att):
            await self.save()
            return
        self.emit("spawned", f"Orchestrator runs the tool: {self.title(key)} · {tool['label']}" if n == 1
                  else f"{self.title(key)} started, round {n}: {tool['label']} (tool)", role=key)
        await self.save()
        await self._run_tool(key, att)

    def _slot_id(self, key: str) -> str:
        return f"{self.rid}/{key}"

    def _take_slot(self, key: str, att: dict[str, Any]) -> bool:
        """The app runs one tool command at a time across its runs: True when this one may start now; else its round
        waits (lane ``queued``), told once, and starts on a later tick when its turn comes."""
        slots = self.d.tool_slots
        if slots.take(self._slot_id(key), f"{self.title(key)} of {self.s['title'][:20]} ({self.rid})"):
            if att.pop("queued", None):
                att["started"] = self.d.now()
                self.lane(key)["status"] = "running"
            return True
        if not att.get("queued"):
            att.update(queued=True, started=None)
            self.lane(key)["status"] = "queued"
            self.emit("warn", f"{self.title(key)} (tool) is queued: {slots.busy_with() or 'another tool'} is running, and only one tool runs at a time; "
                              "it goes when that one is done", role=key)
        return False

    async def _run_tool(self, key: str, att: dict[str, Any]) -> None:
        run_wt = Path(self.s["run_wt"])
        try:  # whatever the worktree holds beyond the run branch afterwards is the tool's doing
            await gitwork.reset_clean(run_wt)
            gitwork.exclude_shared(Path(self.s["repo"]), [toolrun.LOG_DIR], root=self.fs_root)  # its logs are never committed or cleaned
        except Exception as exc:  # noqa: BLE001
            self.d.log.info("video-builder-team: %s/%s cannot prepare the run's worktree: %s", self.rid, key, exc)
        tool = self.tool_of(key)
        self._tools[key] = toolrun.Job(att["n"], att["task"], run_wt, self.place(run_wt, att["log"]), tool["timeout_s"],
                                       log_root=self.fs_root).start()

    async def _poll_tool(self, key: str) -> None:
        lane = self.lane(key)
        att = lane["attempts"][-1]
        job = self._tools.get(key)
        if att.get("queued"):  # waiting for its turn (another tool runs, in this run or another)
            if job is None and not self._tools and self._take_slot(key, att):
                n = att["n"]
                self.emit("spawned", f"Orchestrator runs the tool: {self.title(key)} · {att['label']}" if n == 1
                          else f"{self.title(key)} started, round {n}: {att['label']} (tool)", role=key)
                await self._run_tool(key, att)
            return
        if job is None or job.n != att["n"]:  # the app restarted while it ran (a job lives in memory): again from the start
            if job is not None:
                job.cancel()
                self._tools.pop(key, None)
            if self._tools or not self._take_slot(key, att):
                return
            att.update(started=self.d.now(), restarts=int(att.get("restarts") or 0) + 1)
            self.emit("spawned", f"{self.title(key)} runs again: {att['label']} (the last run did not finish; the app was restarted)", role=key)
            await self._run_tool(key, att)
            return
        if not job.done():
            return
        del self._tools[key]
        self.d.tool_slots.give(self._slot_id(key))
        await self._tool_done(key, att, job.result())

    async def _tool_done(self, key: str, att: dict[str, Any], res: dict[str, Any]) -> None:
        lane, tool, now = self.lane(key), self.tool_of(key), self.d.now()
        run_wt = Path(self.s["run_wt"])
        att["ended"] = now
        lines = [self.d.scrub(ln) for ln in toolrun.log_lines(self.place(run_wt, att["log"]), root=self.fs_root)]
        last = lines[-1].strip()[:200] if lines else ""
        att["summary"] = last or None
        att["reply"] = "```\n" + "\n".join(lines[-40:]) + "\n```" if lines else None  # the Outputs view shows the end of the log
        if res.get("rc") == 0 and not res.get("timed_out") and not res.get("error"):
            await self._tool_merged(key, att)
            return
        why = (f"timed out ({tool['timeout_s']} seconds), stopped" if res.get("timed_out")
               else str(res.get("error") or f"exit code {res.get('rc')}"))
        tail = "\n".join(lines[-toolrun.TAIL_LINES:])
        try:
            await gitwork.reset_clean(run_wt)  # a half-done run leaves nothing behind in the integration worktree
        except Exception as exc:  # noqa: BLE001
            self.d.log.info("video-builder-team: %s/%s cannot clean the run's worktree: %s", self.rid, key, exc)
        name = f"{self.title(key)} (tool)"
        candidates = [t for t in self.expand_keys(tool["bounce_to"]) if self.lane(t)["status"] == "merged" and self.lane(t).get("worktree")
                      and self.lane(t)["attempt"] < self.max_attempts(t)]
        # a role that was sent this failure and came back without a change has nothing to fix: not again
        targets = [t for t in candidates if not self.lane(t).get("stuck")]
        if targets and lane["attempt"] < self.max_attempts(key) and not self.ended:
            # like a red test: the roles it renders from fix their part; it runs again once they are merged again
            att["error"] = (why + ("\n" + tail if tail else ""))[:4000]
            lane.update(status="waiting", done_at=now)
            failing = [{"name": name, "file": att["log"], "message": tail or why, "ac": None, "tool": key}]
            mgr = self.d.manager()
            for t in targets:
                self.emit("bounce", f"{name} did not pass ({why}); sent back to {self.title(t)}" + (f": {last}" if last else ""), role=t,
                          frm=key, to=t, data={"cases": [name]})
                await self._start(t, "fix", mgr, failing=failing)
            return
        if candidates and not targets:
            why = f"nothing changed upstream after the send-back ({why}); stopped for a person to read the log {att['log']}"
        self._fail_lane(key, why + (f": {last}" if last else ""))
        att["error"] = (why + ("\n" + tail if tail else ""))[:4000]

    async def _tool_merged(self, key: str, att: dict[str, Any]) -> None:
        """Exit 0: what it changed inside its area is committed on the run branch (the rest is put back), like a merge."""
        s, lane, role, now = self.s, self.lane(key), self.roles[key], self.d.now()
        run_wt = Path(s["run_wt"])
        before = await gitwork.head(run_wt)
        self._violations(key, await gitwork.dirty_paths(run_wt))
        paths, sha = await gitwork.commit_leftovers(run_wt, role["writable"], key, message=f"[run] {self.title(key)} (tool)")
        await gitwork.reset_clean(run_wt)  # what it wrote outside its area is not kept
        self._head = None
        head = await gitwork.head(run_wt)
        if paths:
            st = await gitwork.stats(run_wt, before)
            lane.update(files=st["files"], file_count=st["count"], lines=st["lines"],
                        commits=(lane["commits"] + st["commits"])[-8:])
        s["merges"].append({"role": key, "sha": sha or head[:7], "at": now, "status": "merged", "files": len(paths),
                            "note": None})
        lane.update(status="merged", done_at=now, merged_sha=head, summary=att["summary"] or lane["summary"])
        self.emit("done", f"{self.title(key)} finished" + (f": {att['summary']}" if att["summary"] else ""), role=key)
        self.emit("merged", f"{self.title(key)} (tool) finished; " + (f"committed {len(paths)} files" if paths else "no files to commit"),
                  role=key, frm=key, to="run")
        if paths and self.team.get("test_command"):
            s["needs_test"] = True
        self._open_gate(key, att)

    def _hold(self, key: str, att: dict[str, Any]) -> None:
        """An agent that finished while a tool works in the integration worktree: it is merged after the tool."""
        if not att.get("held"):
            att["held"] = True
            busy = ", ".join(self.title(k) for k in self._tools)
            self.emit("warn", f"{self.title(key)} is done; waiting for {busy} (tool) to finish before merging", role=key)

    def _gate_targets(self, key: str, note: str) -> list[str]:
        """Whom a person's send-back at a tool's gate goes to: the upstream roles the note names, else its ``bounce_to``, else
        the writing roles it depends on directly (those that are merged)."""
        up = self._before(key)
        named = [t for t in review_targets(note, self.team["roles"]) if t in up]
        pool = named or self.expand_keys(self.tool_of(key)["bounce_to"]) or [  # type: ignore[index]
            d for d in self.flat_deps(key) if self.roles[d]["writable"] and self.tool_of(d) is None]
        return [t for t in pool if self.lane(t).get("worktree") and self.lane(t)["status"] == "merged"]

    def _tool_fix_task(self, key: str, n: int, case: dict[str, Any], caught_up: bool) -> str:
        """A role sent back because the tool after it did not run through: the tool's log, not a test."""
        s, lane, tk = self.s, self.lane(key), case["tool"]
        last = self.lane(tk)["attempts"][-1] if self.lane(tk)["attempts"] else {}
        why = str(last.get("error") or "").split("\n", 1)[0] or "did not pass"
        lines = [self._tag(key, n), "", f"You are \"{self.title(key)}\" in the {self.crew_noun}. After your output was merged into the run branch `{s['branch']}`, "
                 f"the app ran the step \"{self.title(tk)}\" (a tool, not an agent: `{last.get('task') or self.tool_command(tk)}`), "
                 f"and it did not pass: {why}.", f"Full log: `{Path(s['run_wt']) / case['file']}`; the last lines:", "", "```",
                 str(case.get("message") or "(no output)"), "```", "",
                 "Compare with the log to find the cause: if the problem is in the part you own, fix it; if it is not yours, do not change it, and say in your summary whose it is and what is wrong."]
        if caught_up:
            lines += ["", "The app has fast-forwarded your branch to the latest commit of the run branch: the outputs of the other roles are now in your working directory."]
        lines += ["", f"Make the changes in your working directory {lane['worktree']} (branch {lane['branch']}). You may only change: {self._writable(key)}."]
        return "\n".join(lines + self._closing(key))

    def _gave_up(self, key: str) -> bool:
        """The implementing role will not fix more: its last round changed nothing, or it has no rounds left."""
        lane = self.lane(key)
        return lane["status"] == "merged" and (bool(lane.get("stuck")) or lane["attempt"] >= self.max_attempts(key))

    async def _test_writer_bounce(self, mgr: Any) -> None:
        """A failing test whose implementer gave up on it ("the test itself is wrong", or out of rounds) goes back to the role that
        wrote that test file, with what the implementer said: a wrong test is not the implementer's to fix."""
        t = self.s["tests"]
        for writer in self.test_writers:
            lane = self.lane(writer)
            if lane["status"] != "merged" or lane.get("stuck") or lane["attempt"] >= self.max_attempts(writer) or self.ended:
                continue
            globs = self.roles[writer]["writable"]
            failing = [c for c in t["cases"] if c["status"] == "fail" and gitwork.matches(c["file"], globs)
                       and c.get("owner") in self.impl and self._gave_up(c["owner"])]
            if not failing:
                continue
            owners = sorted({c["owner"] for c in failing}, key=self.order.index)
            said = "\n".join(f"- {self.title(o)}: {self.lane(o).get('summary') or self.lane(o)['attempts'][-1].get('summary') or 'no reason given'}"
                              for o in owners)
            names = ", ".join(c["ac"] or c["name"] for c in failing[:6]) + (" and more" if len(failing) > 6 else "")
            self.emit("bounce", f"{names} failed; {', '.join(self.title(o) for o in owners)} say the test itself is wrong; sent back to {self.title(writer)}",
                      role=writer, frm="tests", to=writer, data={"cases": [c["ac"] or c["name"] for c in failing][:24]})
            await self._start(writer, "fix", mgr, failing=failing, review=said)

    async def _review_done(self, key: str, att: dict[str, Any]) -> None:
        s, lane = self.s, self.lane(key)
        # whatever the reviewer wrote in its snapshot is a violation
        _, committed = await asyncio.gather(self._stats(key), gitwork.committed_paths(Path(lane["worktree"]), lane["fork"]))
        self._violations(key, committed)
        lane.update(status="done", done_at=self.d.now())
        summary = att.get("summary") or ""
        self.emit("review", f"Review: {summary or 'no verdict given'}", role=key)
        await self._record_review(key, att.get("reply") or "")
        if summary.startswith("Needs changes"):
            rounds = int(s.get("review_rounds") or 0)
            limit = int(self.team.get("defaults", {}).get("max_review_rounds", 0) or 0)
            if rounds < limit and not self.ended and await self._review_bounce(key, att.get("reply") or ""):
                return
            if self.roles[key].get("gate") == "human" and not self.ended:
                # its rounds are used up (or it names nobody): the person at its gate decides, the run does not end here
                lane.update(gate="pending", overrule=True, passed=False)
                label = self.roles[key].get("gate_label") or self.title(key)
                s["verdict"] = f"Review still says Needs changes after {rounds} send-back round{'s' if rounds != 1 else ''}" if rounds else "Review says Needs changes"
                self.emit("gate", f"Waiting for the person to decide {label}: {s['verdict']}; the person can send it back for one more round, or give a reason and overrule the review to let it through", role=key,
                          frm=key, to="person")
                return
            self._end("failed", f"Run ended: the review still says Needs changes after {rounds} send-back round{'s' if rounds != 1 else ''}; left to the person" if rounds else "Run ended: the review says Needs changes")
        else:
            lane["passed"] = True
            if self.roles[key].get("gate") == "human" and lane.get("gate") != "approved":
                lane["gate"] = "pending"  # a person signs this review off before anything after it starts
                label = self.roles[key].get("gate_label") or self.title(key)
                self.emit("gate", f"Waiting for approval: {label}", role=key, frm=key, to="person")
            first = re.split(r"[。；;\n]", summary, maxsplit=1)[0].strip() if summary else ""  # [ZH] also splits at Chinese punctuation
            s["verdict"] = f"Review says {first[:30]}" if first else "Review gave no verdict"
            if lane.get("gate") == "pending" or any(self.lane(k)["status"] not in FINISHED for k in self._after(key)):
                return  # a person's gate, or a deployment after the review: _settle ends the run once they are done
            red = int(s["tests"].get("failed") or 0)
            if red:  # done, but not green: said as it is, the person decides
                self._end("done", f"Run ended: the review says {summary[:20] or 'no verdict'}, but {red} tests still fail; left to the person")
            else:
                self._end("done", "Run complete: the review says Ready to ship" if summary.startswith("Ready to ship") else "Run complete")

    async def _record_review(self, key: str, reply: str) -> None:
        """A read-only role's conclusion into the run branch (role key ``review_doc``), so the sign-off and the
        retrospective can read it: written whole, or appended as a section (``review_doc_mode: "append"``)."""
        rel = self.roles[key].get("review_doc")
        if not (isinstance(rel, str) and _app_rel(rel) and reply.strip()):
            return
        run_wt = Path(self.s["run_wt"])
        try:  # the run branch has the roles' work merged in: a link committed in the file's place is replaced, never followed
            n = len(self.lane(key)["attempts"])
            if self.roles[key].get("review_doc_mode") == "append":
                try:
                    old = self.read_run_file(rel)
                except FileNotFoundError:
                    old = ""
                self.write_run_file(rel, old.rstrip() + f"\n\n## {self.title(key)} (round {n}, written by the app)\n\n" + reply.strip() + "\n")
            else:
                self.write_run_file(rel, reply.strip() + "\n")
            await gitwork.git(run_wt, "add", "--", rel)
            await gitwork.git(run_wt, "commit", "-q", "-m", f"[run] conclusion of {self.title(key)} (round {n})", "--", rel, ok=(0, 1))
            self._head = None
        except Exception as exc:  # noqa: BLE001 - the review stands either way
            self.d.log.info("video-builder-team: %s cannot write %s: %s", self.rid, rel, exc)

    async def _resolve_ownership(self) -> None:
        """Once the role that writes the ownership file is merged: every role whose directories come from it gets
        them, or is skipped (this project does not need it), and the test areas say whom a failure goes back to."""
        own, s = self.team.get("ownership"), self.s
        if not own or s.get("ownership") is not None or self.lane(own["from"])["status"] != "merged":
            return
        dynamic = [k for k in self.order if self.roles[k].get("writable_from")]
        path = Path(s["run_wt"]) / own["file"]
        err = ownership_problem(path, dynamic, root=self.fs_root)
        if err:
            s["ownership"] = {"error": err}
            await self.stop(status="failed", text=f"Run failed: the ownership file {own['file']} cannot be used: {err}")
            return
        data = json.loads(safefs.read_text(self.fs_root, path))
        now, assigned = self.d.now(), {}
        for k in dynamic:
            globs = [g for g in (data["roles"].get(k) or []) if ok_glob(g)]
            if globs:
                self.roles[k]["writable"] = assigned[k] = globs
            else:
                self.lane(k).update(status="skipped", done_at=now)
                self.emit("skipped", f"{self.title(k)}: not needed in this project, skipped", role=k)
        areas = {str(a): r for a, r in (data.get("test_areas") or {}).items() if r in assigned}
        if areas:
            self.team["test_owners"] = [{"glob": f"tests/**/*-{a}-*", "role": r} for a, r in areas.items()]
        s["ownership"] = {"roles": assigned, "test_areas": areas}
        self.emit("ownership", f"The orchestrator dispatches by the ownership of {self.title(own['from'])}: " + "; ".join(
            f"{self.title(k)} {', '.join(g)}" for k, g in assigned.items()), data={"roles": assigned})

    # --- fan-out: a template role becomes one role per item of a list an upstream role wrote ------------------------- #

    async def _expand(self, key: str) -> None:
        """Its dependencies are in: the list its ``fan_out`` names is read from the run branch, and one role per item
        goes in right after it (key, title, brief … filled in from the item), each with a lane of its own, kept in the
        run's state. A missing or wrong file, or too few or too many items: the template fails, saying why (retry reads
        the file again)."""
        lane, spec = self.lane(key), self.roles[key]["fan_out"]
        try:
            items = await self._fan_items(spec)
            n, rel = len(items), spec["from"]
            if n < spec["min"]:
                raise ValueError(f"{rel} has only {n} items; at least {spec['min']} are needed")
            if n > spec["max"]:
                raise ValueError(f"{rel} has {n} items; at most {spec['max']} are allowed: ask upstream to merge them into groups")
            made = []
            for i, item in enumerate(items, 1):
                try:
                    made.append(self._instance(key, item))
                except ValueError as exc:
                    raise ValueError(f"{rel} item {i}: {exc}") from None
            keys = [r["key"] for r in made]
            bad = [k for k in keys if not KEY_RE.fullmatch(k)]
            if bad:
                raise ValueError(f"the generated keys are not valid (start with a lowercase letter, use only lowercase letters, digits and -, at most 24 characters): {', '.join(bad[:6])}")
            dup = [k for k in keys if k in self.roles or keys.count(k) > 1]
            if dup:
                raise ValueError(f"the generated keys are duplicated or clash with an existing role: {', '.join(dict.fromkeys(dup))}")
            paths = [p for r in made for p in [*r["writable"], *r["outputs"], *([r["review_doc"]] if r.get("review_doc") else [])]]
            wrong = [p for p in paths if not (isinstance(p, str) and _app_rel(p))]
            if wrong:
                raise ValueError(f"the generated paths are not inside the repository: {', '.join(map(str, wrong[:6]))}")
        except ValueError as exc:
            self._fail_fan(key, str(exc))
            return
        at = self.order.index(key) + 1
        self.team["roles"][at:at] = made
        for r in made:
            self.s["lanes"][r["key"]] = _lane()
        if spec.get("owns_tests"):  # newest first: the later stage owns the same checks once it is split
            self.team["test_owners"] = [{"glob": fill_item(spec["owns_tests"], it), "role": r["key"]}
                                        for it, r in zip(items, made)] + list(self.team.get("test_owners") or [])
        self._index()
        lane.update(status="expanded", instances=keys, done_at=self.d.now(), error=None,
                    summary=f"split into {n} lanes by {rel}")
        self.emit("fanout", f"The orchestrator splits {self.title(key)} into {n} lanes by {rel}: " + ", ".join(r["title"] for r in made),
                  role=key, data={"instances": keys})

    async def _fan_items(self, spec: dict[str, Any]) -> list[Any]:
        """The items a template becomes: the array ``list`` names in its file, or the distinct values of field
        ``unique`` across the file's top-level array (in order of first appearance). Read from the run branch head."""
        rel, run_wt = spec["from"], Path(self.s["run_wt"])
        rc, text, _ = await gitwork.git(run_wt, "show", f"HEAD:{rel}", ok=None, locks=False)
        if rc != 0:  # not committed (a shared folder, a file the app writes): what the worktree has
            try:
                text = await asyncio.to_thread(self.read_run_file, rel)
            except FileNotFoundError:
                raise ValueError(f"{rel} does not exist (upstream has not written it yet)") from None
            except OSError as exc:
                raise ValueError(f"cannot read {rel}: {exc}") from None
        try:
            data = json.loads(text)
        except ValueError as exc:
            raise ValueError(f"{rel} is not valid JSON: {exc}") from None
        if spec.get("list") is not None:
            rows = data.get(spec["list"]) if isinstance(data, dict) else None
            if not isinstance(rows, list):
                raise ValueError(f"{rel} has no array {spec['list']}")
            for i, x in enumerate(rows, 1):
                if not isinstance(x, (dict, str)) or (isinstance(x, str) and not x.strip()):
                    raise ValueError(f"item {i} of {spec['list']} in {rel} is neither an object nor text")
            return rows
        if not isinstance(data, list):
            raise ValueError(f"the outermost level of {rel} must be an array (split by {spec['unique']})")
        out: list[str] = []
        for i, row in enumerate(data, 1):
            v = row.get(spec["unique"]) if isinstance(row, dict) else None
            if v is None or v == "":
                continue
            if isinstance(v, bool) or not isinstance(v, (str, int)):
                raise ValueError(f"item {i} of {rel}: {spec['unique']} must be text")
            if str(v).strip() and str(v).strip() not in out:
                out.append(str(v).strip())
        return out

    def _instance(self, key: str, item: Any) -> dict[str, Any]:
        """One role of the template *key* for *item*: its fields with ``{item…}`` filled in, ``template`` set."""
        tmpl, spec = self.roles[key], self.roles[key]["fan_out"]
        r = json.loads(json.dumps({k: v for k, v in tmpl.items() if k != "fan_out"}, ensure_ascii=False))
        r.update(key=fill_item(spec["key"], item), template=key)
        for f in FAN_TEXT:
            if isinstance(r.get(f), str):
                r[f] = fill_item(r[f], item)
        for f in FAN_LISTS:
            r[f] = [fill_item(g, item) if isinstance(g, str) else g for g in r.get(f) or []]
        r["title"] = " ".join(r["title"].split())[:40]
        return r

    def _fail_fan(self, key: str, why: str) -> None:
        why = " ".join(why.split())[:300]
        self.lane(key).update(status="failed", done_at=self.d.now(), summary=why, error=why)
        self.emit("failed", f"{self.title(key)} cannot be split into lanes: {why}", role=key)

    async def gate(self, key: str, decision: str, note: str = "", delivery: Any = None, answers: Any = None,
                   risk: Any = None) -> bool:
        """A person's answer at a gate: approve (the roles after it start), send it back with what to change, or discuss
        (it answers, and changes its documents if it has to; the gate stays). *delivery*: the delivery tag as the person
        confirms them when approving the gate of the role that proposes them (fields left out keep the proposal's).
        *answers*: the person's choice for each question the role put to them (``{id: {"choice": "A", "text": ""}}``;
        a question left out takes the role's recommendation). *risk*: with a send-back, what the send-back kept from going live
        (``{what, amount}``, amount in dollars): kept on the run as "steadier" in the CTO view and on the sign-off sheet."""
        async with self._lock:
            lane, role = self.lane(key), self.roles.get(key) or {}
            if self.ended or role.get("gate") != "human" or lane.get("gate") != "pending":
                return False
            label = role.get("gate_label") or self.title(key)
            if decision == "discuss":
                if not note.strip() or not self.discuss_allowed(key):
                    return False
                lane["gate"] = "discussing"
                self.s.setdefault("talks", {}).setdefault(key, []).append({"who": "person", "text": note.strip(), "at": self.d.now()})
                self.emit("talk", f"The person discusses with {self.title(key)} at the {label} gate: {note}", role=key, frm="person", to=key)
                await self._start(key, "discuss", self.d.manager(), review=note.strip())
                self._settle()
                await self.save()
                return True
            if decision == "approve":
                if lane.get("overrule") and not note.strip():
                    return False  # overruling a review that still says "Needs changes" takes a reason
                if self.answers_problem(key, answers):
                    return False
                lane.update(gate="approved", gate_note=note or None)
                if note:
                    self.s.setdefault("gate_notes", {})[key] = note
                picked = self._answers_for(key, answers)
                if picked:
                    self.s.setdefault("answers", {})[key] = picked
                    note_text = note
                    note = (note + "; " if note else "") + "Decisions: " + ", ".join(
                        f"{a['id']} chose {a['choice']}" + (" (differs from the recommendation)" if a["differs"] else "")
                        for a in picked)
                    lane["gate_note"] = note_text or None
                if lane.pop("overrule", None):
                    lane["passed"] = True
                    last = lane["attempts"][-1] if lane["attempts"] else {}
                    self.s["overruled"] = {"role": key, "note": note, "review": str(last.get("summary") or "")}
                    self.s["verdict"] = "The person overruled the review and let it through"
                    self.emit("approved", f"The person overruled the review and approved {label}: {note}", role=key, frm="person", to=key)
                else:
                    self.emit("approved", f"The person approved {label}" + (f": {note}" if note else ""), role=key, frm="person", to=key)
                if role.get("delivery"):  # the person confirms the delivery tag the role proposed (or changes it)
                    self.s["delivery"] = delivery_mod.clean(delivery, self.delivery())
                    self.emit("plan", f"The person confirmed the delivery tag: {delivery_mod.label(self.s['delivery'])}", role=key,
                              data={"delivery": self.s["delivery"]})
                if role.get("plan"):  # the roles the approved proposal leaves out sit this run out
                    for k, why in (self.s.get("plan_skip") or {}).items():
                        if k in self.roles and self._skippable(k):
                            self._sit_out(k, f"Not needed this time: {why}", f"Not needed this time ({self.title(key)} proposed it, the person approved at the {label} gate): {why}")
                if self.s.get("gate_notes") or self.s.get("answers"):
                    await self._record_decisions()
                await self._picked_direction(key, picked)
            elif not role["writable"] and lane.get("overrule") and (review_targets(note, self.team["roles"])
                                                                     or review_targets(self.overrule_review(key), self.team["roles"])):
                # the review still says "Needs changes": one more round as it says, with what the person adds (the person's note wins)
                review = self.overrule_review(key)
                lane.update(gate=None, overrule=False)
                if note:
                    self.s["review_note"] = note
                caught = self._keep_risk(key, label, clean_risk(risk), note)
                self.emit("bounce", f"Person sent it back at the {label} gate: one more round as the review says" + (f": {note}" if note else ""), role=key,
                          frm="person", to=key, data=caught)
                await self._review_bounce(key, review, only=review_targets(note, self.team["roles"]) or None)
            elif not role["writable"]:  # a review gate: the person sends work back to the members the note names
                targets = review_targets(note, self.team["roles"])
                if not targets:
                    return False  # a send-back has to say to whom (Send back: Editor: F-1 …)
                lane.update(gate=None, passed=False)
                self.s["human_review"] = note
                caught = self._keep_risk(key, label, clean_risk(risk), note)
                self.emit("bounce", f"Person sent it back at the {label} gate: {note}", role=key, frm="person", to=key, data=caught)
                lane["status"] = "waiting"
                mgr = self.d.manager()
                for t in targets:
                    self.emit("bounce", f"Sent back to {self.title(t)} as the person says", role=t, frm=key, to=t)
                    await self._start(t, "review", mgr, review=HUMAN_MARK + note)
            elif self.tool_of(key) is not None:
                # a tool cannot redo its part: what the person wants changed goes to the roles it works from (those the
                # note names, else its bounce_to), and it runs again once they are merged again
                targets = self._gate_targets(key, note)
                if not targets:
                    return False
                lane.update(gate=None, status="waiting")
                caught = self._keep_risk(key, label, clean_risk(risk), note)
                self.emit("bounce", f"Person sent back {label}: {note or 'no reason given'}", role=key, frm="person", to=key, data=caught)
                mgr = self.d.manager()
                for t in targets:
                    self.emit("bounce", f"Sent back to {self.title(t)} as the person says", role=t, frm=key, to=t)
                    await self._start(t, "revise", mgr, review=f"The person did not approve at the \"{label}\" gate (after {self.title(key)}), "
                                                               f"comment: {note or 'no reason given'}")
            else:
                lane["gate"] = None
                caught = self._keep_risk(key, label, clean_risk(risk), note)
                self.emit("bounce", f"Person sent back {label}: {note or 'no reason given'}", role=key, frm="person", to=key, data=caught)
                await self._start(key, "revise", self.d.manager(), review=f"The person did not approve at the gate, comment: {note or 'no reason given'}")
            if not self.ended:
                self._settle()
            await self.save()
            return True

    async def _picked_direction(self, key: str, picked: list[dict[str, Any]]) -> None:
        """The branch question of this gate (multi + branch): two picks or more split the run (``_branch_off``); one
        pick goes on here, its option's ``form`` written into project.json."""
        q = next((q for q in (self.s.get("questions") or {}).get(key) or [] if q.get("branch")), None)
        a = next((a for a in picked if q is not None and a["id"] == q["id"]), None)
        if a is None:
            return
        opts = {o["key"]: o for o in q["options"]}
        label = self.roles[key].get("gate_label") or self.title(key)
        if len(a["choices"]) >= 2:
            await self._branch_off(key, q, [opts[k] for k in a["choices"] if k in opts])
        elif opts.get(a["choices"][0], {}).get("form"):
            await self.set_form(opts[a["choices"][0]]["form"], f"[run] {label}: form {opts[a['choices'][0]]['form']}")

    async def _branch_off(self, key: str, q: dict[str, Any], picks: list[dict[str, Any]]) -> None:
        """Several directions picked at the gate: this run ends as ``branched`` and the app starts one branch run per
        pick from where it is now (``branching``: what to clone; the service makes them, ``branches`` lists them).
        Anything still at work here is stopped: it is redone in each branch."""
        s, now, label = self.s, self.d.now(), self.roles[key].get("gate_label") or self.title(key)
        options = [{"key": o["key"], "text": o["text"], "label": o.get("label") or f"{o['key']} {o['text'][:8]}".strip(),
                    "form": o.get("form") or ""} for o in picks]
        s["branching"] = {"role": key, "gate": label, "question": q["id"], "q": q["q"], "at": now,
                          "head": await gitwork.head(Path(s["run_wt"])), "options": options}
        s.setdefault("branches", [])
        ids = []
        for k in self.order:
            lane = self.lane(k)
            if lane["status"] not in ACTIVE:
                continue
            att = lane["attempts"][-1] if lane["attempts"] else {}
            if att.get("agent") and not att.get("ended"):
                ids.append(att["agent"])
            if att:
                att["error"], att["ended"] = att.get("error") or "The run was split into branches; this step is redone in each branch", att.get("ended") or now
            lane.update(status="failed", done_at=now)
        self._end("branched", f"At the \"{label}\" gate {len(options)} directions were chosen, splitting the run into {len(options)} branches: "
                  + ", ".join(o["label"] for o in options) + "; each branch goes on by itself and is signed off by itself")
        await self.save()
        mgr = self.d.manager()
        if mgr is not None and ids:
            await asyncio.gather(*(cancel(mgr, aid) for aid in ids))

    async def set_form(self, form: str, message: str) -> bool:
        """``form`` in the run branch's project.json, committed with *message*; False when it already says so (or the
        file cannot be read as JSON: it is left as it is)."""
        run_wt = Path(self.s["run_wt"])
        try:  # read and written without following a link: the run branch has the roles' work merged in
            try:
                data = json.loads(self.read_run_file("project.json"))
            except FileNotFoundError:
                data = {}
        except (OSError, ValueError) as exc:
            self.d.log.info("video-builder-team: %s cannot read project.json to set its form: %s", self.rid, exc)
            return False
        if not isinstance(data, dict) or data.get("form") == form:
            return False
        data["form"] = form
        try:
            self.write_run_file("project.json", json.dumps(data, ensure_ascii=False, indent=2) + "\n")
            await gitwork.git(run_wt, "add", "--", "project.json")
            await gitwork.git(run_wt, "commit", "-q", "-m", message, "--", "project.json", ok=(0, 1))
            self._head = None
        except Exception as exc:  # noqa: BLE001 - the decision stands in the decisions file either way
            self.d.log.info("video-builder-team: %s cannot commit the form: %s", self.rid, exc)
            return False
        self.emit("plan", f"{message.removeprefix('[run] ')}, written into project.json", data={"form": form})
        return True

    def _keep_risk(self, key: str, label: str, risk: dict[str, Any] | None, note: str) -> dict[str, Any] | None:
        """The risk held back by a send-back, on the run (``risks``), with the gate and the moment; the event carries it too."""
        if risk is None:
            return None
        rec = {**risk, "role": key, "gate": str(label), "at": self.d.now(), "note": " ".join(note.split())[:200]}
        self.s.setdefault("risks", []).append(rec)
        return {"risk": {k: rec[k] for k in ("what", "amount", "gate")}}

    def _read_plan(self, key: str, rel: str) -> None:
        """Ownership proposal: the gated role proposed who does what this time (``{member key: one line}``, a JSON file in the run
        branch). Lines for the team's own members are kept (40 characters at most) and become their assignments on
        the board and in their tasks once a person approves the gate; anything else is ignored. No file, or a wrong
        one: the team file's assignments stand."""
        try:
            data = json.loads(self.read_run_file(rel))
        except (OSError, ValueError):
            self.emit("plan", f"{self.title(key)} made no ownership proposal ({rel}); the team configuration decides who does what", role=key)
            return
        skip = data.get("skip") if isinstance(data, dict) else None
        drop = {k: " ".join(str(v).split())[:60] or "no reason given" for k, v in (skip.items() if isinstance(skip, dict) else [])
                if k in self.roles and self.roles[k].get("optional") and self._skippable(k)}
        plan = {k: " ".join(str(v).split())[:40] for k, v in (data.items() if isinstance(data, dict) else [])
                if k in self.roles and k != key and k not in drop and isinstance(v, str) and v.strip()}
        self.s["plan"], self.s["plan_skip"] = plan, drop
        if plan or drop:
            self.emit("plan", f"{self.title(key)} proposes the ownership: " + "; ".join(f"{self.title(k)} · {v}" for k, v in plan.items())
                      + ("; not needed this time: " + ", ".join(f"{self.title(k)} ({v})" for k, v in drop.items()) if drop else ""),
                      role=key, data={"plan": plan, "skip": drop})

    def _read_delivery(self, key: str, rel: str) -> None:
        """Delivery tag: the gated role's proposal (``{name, kind, size, line, why}``, a JSON file in the run branch), shown at
        its gate for the person to confirm. No file, or a wrong one: the team file's defaults stand."""
        try:
            data = json.loads(self.read_run_file(rel))
        except (OSError, ValueError):
            data = None
        if not isinstance(data, dict):
            self.emit("plan", f"{self.title(key)} made no delivery-tag proposal ({rel}); the team configuration says: {delivery_mod.label(self.delivery())}", role=key)
            return
        self.s["delivery_proposed"] = delivery_mod.clean(data, self._delivery_defaults())
        self.emit("plan", f"{self.title(key)} proposes the delivery tag: {delivery_mod.label(self.s['delivery_proposed'])}", role=key,
                  data={"delivery": self.s["delivery_proposed"]})

    def _read_questions(self, key: str, rel: str) -> None:
        """Matters for the person to decide: the gated role's questions for the person (``{"questions": [{id, q, options: [{key, text}], recommend,
        why}]}``, a JSON file in the run branch), each answered at its gate by picking an option (or writing another).
        ``"multi": true``: the person may pick several; one multi question may also be ``"branch": true``: picking two or
        more of its options splits the run into one branch run per pick (an option's ``label`` names its branch, its
        ``form`` goes into project.json there). No file, or a wrong one: none, the person writes what they decide in the
        note."""
        try:
            data = json.loads(self.read_run_file(rel))
        except (OSError, ValueError):
            data = None
        rows = data.get("questions") if isinstance(data, dict) else data
        out: list[dict[str, Any]] = []
        for i, q in enumerate(rows if isinstance(rows, list) else []):
            if not isinstance(q, dict) or not str(q.get("q") or "").strip():
                continue
            opts = []
            for j, o in enumerate(q.get("options") if isinstance(q.get("options"), list) else []):
                if not isinstance(o, dict) or j >= 4:
                    continue
                opt = {"key": str(o.get("key") or "").strip()[:2] or "ABCD"[j], "text": " ".join(str(o.get("text") or "").split())[:200]}
                label, form = " ".join(str(o.get("label") or "").split())[:20], str(o.get("form") or "").strip()
                if label:
                    opt["label"] = label
                if form and FORM_RE.fullmatch(form):
                    opt["form"] = form
                opts.append(opt)
            opts = [o for o in opts if o["text"]]
            if len(opts) < 2:
                continue
            keys = [o["key"] for o in opts]
            rec = str(q.get("recommend") or "").strip()[:2]
            multi = q.get("multi") is True
            out.append({"id": " ".join(str(q.get("id") or i + 1).split())[:8], "q": " ".join(str(q["q"]).split())[:160],
                        "options": opts, "recommend": rec if rec in keys else "", "why": " ".join(str(q.get("why") or "").split())[:200],
                        "multi": multi, "branch": multi and q.get("branch") is True and not any(x["branch"] for x in out)})
            if len(out) >= 10:
                break
        self.s.setdefault("questions", {})[key] = out
        if out:
            self.emit("plan", f"{self.title(key)} lists {len(out)} matters for the person to decide", role=key, data={"questions": len(out)})

    @staticmethod
    def _picks(raw: Any) -> tuple[list[Any] | None, str]:
        """A multi question's answer as given: ``["A", "C"]`` or ``{"choice": [...] | "A", "text"}`` → (keys, text);
        keys None when it was left out (or written in a way that picks nothing)."""
        if isinstance(raw, list):
            return raw, ""
        if isinstance(raw, dict):
            text = " ".join(str(raw.get("text") or "").split())[:300]
            c = raw.get("choice")
            return (c if isinstance(c, list) else [c] if isinstance(c, str) and c else None), text
        return None, ""

    def answers_problem(self, key: str, answers: Any) -> str:
        """What is wrong with the answers a person gives at *key*'s gate ("" when nothing): a multi question takes a list
        of its option keys (one at least), a single one a single choice."""
        if not isinstance(answers, dict):
            return ""
        qs = {q["id"]: q for q in (self.s.get("questions") or {}).get(key) or []}
        for qid, raw in answers.items():
            q = qs.get(str(qid))
            if q is None:
                continue
            keys = [o["key"] for o in q["options"]]
            if q.get("multi"):
                picks, _ = self._picks(raw)
                if isinstance(raw, list) and not raw:
                    return f"decision {qid} needs at least one choice"
                bad = [str(p) for p in picks or [] if p not in keys]
                if bad:
                    return f"decision {qid} has no option {', '.join(bad)} (possible: {', '.join(keys)})"
            elif isinstance(raw, list) or (isinstance(raw, dict) and isinstance(raw.get("choice"), list)):
                return f"decision {qid} takes only one choice"
        return ""

    def _answers_for(self, key: str, answers: Any) -> list[dict[str, Any]]:
        """The person's choices for the questions *key* put to them; one left out (or not one of its options) takes the
        recommendation, else the first option. ``other`` with words is the person's own answer. A multi question keeps
        every pick (``choices``, in the options' order; ``choice`` is them joined)."""
        given = answers if isinstance(answers, dict) else {}
        out = []
        for q in (self.s.get("questions") or {}).get(key) or []:
            keys = {o["key"]: o["text"] for o in q["options"]}
            rec = q["recommend"]
            if q.get("multi"):
                raw, text = self._picks(given.get(q["id"]))
                picks = [k for k in keys if k in (raw or [])] or [rec or q["options"][0]["key"]]
                out.append({"id": q["id"], "q": q["q"], "choice": ", ".join(picks), "choices": picks,
                            "option": keys[picks[0]] if len(picks) == 1 else "; ".join(f"{k}. {keys[k]}" for k in picks),
                            "text": text, "recommend": rec, "differs": bool(rec) and picks != [rec], "multi": True})
                continue
            a = given.get(q["id"]) if isinstance(given.get(q["id"]), dict) else {}
            choice, text = str(a.get("choice") or ""), " ".join(str(a.get("text") or "").split())[:300]
            if choice == "other" and not text:
                choice = ""
            if choice != "other" and choice not in keys:
                choice = rec or q["options"][0]["key"]
            out.append({"id": q["id"], "q": q["q"], "choice": choice, "choices": [choice], "option": keys.get(choice, ""),
                        "text": text, "recommend": rec, "differs": bool(rec) and choice != rec})
        return out

    def discuss_allowed(self, key: str) -> bool:
        """Discussion at this role's gate: the team allows it, and the rounds for this gate are not used up."""
        d = self.team.get("defaults", {})
        if not d.get("gate_discuss") or self.tool_of(key) is not None:  # a tool has nobody to talk with
            return False
        said = sum(t["who"] == "person" for t in (self.s.get("talks") or {}).get(key) or [])
        return said < int(d.get("max_discuss_rounds", 5) or 5)

    def _discussed(self, key: str, att: dict[str, Any], failed: str = "", changed: bool = False) -> None:
        """The role answered the person (or could not): the answer is kept for the gate card, the gate is open again."""
        lane, role = self.lane(key), self.roles[key]
        label = role.get("gate_label") or self.title(key)
        said = (att.get("reply") or "").strip()  # its answer, without the DONE: line (that is the summary)
        reply = "\n".join(ln for ln in said.splitlines() if not ln.strip().startswith("DONE:")).strip() or att.get("summary") or ""
        text = f"(no answer this round: {failed})" if failed else (reply[:TALK_KEEP] or "(no answer written)")
        self.s.setdefault("talks", {}).setdefault(key, []).append(
            {"who": "agent", "text": text, "summary": att.get("summary") or "", "at": self.d.now(), "changed": changed})
        lane["gate"] = "pending"
        self.emit("talk", f"{self.title(key)}" + (f" did not answer: {failed}" if failed else f" answered: {att.get('summary') or text[:80]}"),
                  role=key, frm=key, to="person")
        self.emit("gate", f"Waiting for approval: {label} (after the discussion)", role=key, frm=key, to="person")

    async def _record_decisions(self) -> None:
        """What people said and decided at the gates so far, as a document in the run branch: the roles after them read
        it with the rest of the documents (their tasks say it too), and it stays with the delivered code."""
        lines = ["# Decisions the person made at the gates", "", "Recorded by the app: the notes the person in charge wrote when approving at each gate, and the decisions made item by item; these are authoritative.", ""]
        up = self.s.get("parent") if isinstance(self.s.get("parent"), dict) else None
        if up:
            lines += [f"This is branch {up['label']} of run {up['id']}, split at the \"{up.get('gate') or 'gate'}\" gate: decision {up.get('question') or ''} "
                      f"takes only {up['option']} here; carry on in this one direction.", ""]
        notes, answers = self.s.get("gate_notes") or {}, self.s.get("answers") or {}
        for k in self.order:
            if k not in notes and k not in answers:
                continue
            lines += [f"## {self.roles[k].get('gate_label') or self.title(k)} gate ({self.title(k)})", ""]
            if notes.get(k):
                lines += ["Note: " + notes[k].strip(), ""]
            for a in answers.get(k) or []:
                many = len(a.get("choices") or []) > 1
                pick = (f"Other: {a['text']}" if a["choice"] == "other" else (a["option"] if many else f"{a['choice']}. {a['option']}")
                        + (f" (addition: {a['text']})" if a["text"] else ""))
                lines.append(f"- Decision {a['id']} \"{a['q']}\": {pick}" + (" (differs from the recommendation)" if a["differs"] else ""))
            lines.append("")
        run_wt = Path(self.s["run_wt"])
        try:  # a link committed in the file's place is replaced in the run branch; what it points to is not touched
            self.write_run_file(self.decisions_file, "\n".join(lines).rstrip() + "\n")
            await gitwork.git(run_wt, "add", "--", self.decisions_file)
            await gitwork.git(run_wt, "commit", "-q", "-m", "[run] decisions the person made at the gates", "--", self.decisions_file, ok=(0, 1))
            self._head = None
        except Exception as exc:  # noqa: BLE001  (the tasks say the same: the run goes on without the file)
            self.d.log.info("video-builder-team: %s cannot write %s: %s", self.rid, self.decisions_file, exc)

    def _delivery_defaults(self) -> dict[str, Any]:
        return delivery_mod.defaults(self.team, self.s.get("title") or "", on_source=bool(self.s.get("source")),
                                     team_dir=CONTENT_ROOT / "team")

    def delivery(self) -> dict[str, Any]:
        """The run's delivery tag: as a person confirmed it, else as proposed, else the team file's defaults."""
        got = self.s.get("delivery") or self.s.get("delivery_proposed")
        return delivery_mod.clean(got, self._delivery_defaults()) if isinstance(got, dict) else self._delivery_defaults()

    def issue(self) -> dict[str, Any]:
        """The run's Issue: the requirement as the organisation tracks it — its number, Requirement or Defect, who raised it and
        when. A run's record may carry its own (``issue``: an imported run brings its reporter); else they follow from
        its id and its delivery tag."""
        got = self.s.get("issue") if isinstance(self.s.get("issue"), dict) else {}
        d = self.delivery()
        return {"id": str(got.get("id") or delivery_mod.issue_id(self.rid)),
                "kind": str(got.get("kind") or ("Defect" if d["kind"] == "Fix" else "Requirement")),
                "reporter": str(got.get("reporter") or delivery_mod.REPORTERS[d["line"]]),
                "created_at": float(got.get("created_at") or self.s.get("started_at") or 0)}

    def pr(self) -> dict[str, Any] | None:
        """The run's pull request: its run branch into main. Open once the run delivered (finished, and deployed where its
        team deploys); merged when a person signs it off (sign-off) and main moved here; ``signed`` when they signed but it
        was not merged on this computer (an imported run: its repository is on the other one). None before it delivered."""
        s = self.s
        sig = s.get("signoff") if isinstance(s.get("signoff"), dict) else None
        if not sig and (not self.ended or s["status"] != "done" or self.sign_block()):
            return None
        lanes = [self.lane(k) for k in self.order]
        t = s["tests"]
        return {"number": delivery_mod.pr_number(self.rid), "head": str(s.get("branch") or f"team/{self.rid}/run"), "base": "main",
                "state": ("merged" if sig.get("merged") else "signed") if sig else "open", "opened_at": float(s.get("ended_at") or 0),
                "merged_at": float(sig["at"]) if sig else None, "merged_by": str(sig.get("by") or "") if sig else None,
                "sha": str(sig.get("merged") or "") if sig else "",
                "files": sum(int(ln.get("file_count") or len(ln.get("files") or [])) for ln in lanes),
                "added": sum(int((ln.get("lines") or {}).get("added") or 0) for ln in lanes),
                "removed": sum(int((ln.get("lines") or {}).get("removed") or 0) for ln in lanes),
                "checks": f"{t['passed']}/{t['total']}", "review": str(s.get("verdict") or "")}

    async def merge_pr(self) -> str:
        """Sign-off merge of the PR: the run branch goes into main of the run's repository (a fast-forward: main has not moved
        since the run branched off). Returns main's new commit, or "" when there is no repository here (a run imported
        from another computer) or main cannot move."""
        repo = Path(self.s["repo"])
        if not (repo / ".git").exists():
            return ""
        try:
            if (await gitwork.git(repo, "merge", "--ff-only", "-q", self.s["branch"], ok=None))[0] != 0:
                return ""
            return await gitwork.short_head(repo)
        except Exception:  # noqa: BLE001 - the signature stands; the PR then says it was not merged here
            self.d.log.warning("video-builder-team: %s cannot merge its PR into main", self.rid, exc_info=True)
            return ""

    def overrule_review(self, key: str) -> str:
        """The review a person is deciding over at its gate (it still says "Needs changes" with its rounds used up), else ""."""
        lane = self.lane(key)
        return str(lane["attempts"][-1].get("reply") or "") if lane.get("overrule") and lane["attempts"] else ""

    def leave_out_unhired(self, members: set[str] | None) -> list[str]:
        """Hired: an optional role whose Crew member is not on the team's "Agents" page (*members*) when the run is handed
        over sits it out, like a post the company has not filled. *members* None (Crew not read) leaves everyone in;
        the other roles boot the template of their member's name when the member is not there (sessions.py)."""
        if members is None:
            return []
        out = [k for k in self.order if self.roles[k].get("optional") and self.roles[k].get("member")
               and self.roles[k]["member"] not in members and self.lane(k)["status"] == "waiting"]
        for k in out:
            self._sit_out(k, "Not hired", f"The Crew \"Agents\" page does not have {self.roles[k]['member']} yet (not hired); it does not take part this time")
        return out

    def _member_missing(self, key: str) -> str | None:
        """The Crew member a required role runs as, when the team's "Agents" page does not have it: the role holds (its
        session would boot the template of that name instead, and nobody would know). None while the members are not
        read; an optional role is ``leave_out_unhired``'s, decided when the run is handed over."""
        role = self.roles[key]
        member = role.get("member")
        if not member or role.get("optional") or self.d.members is None or self.tool_of(key) is not None:
            return None
        names = self.d.members(self.team.get("workspace"))
        return member if names is not None and member not in names else None

    def _skippable(self, key: str) -> bool:
        """Nothing of *key* has started: it waits, or it is a fan-out template whose instances all wait."""
        lane = self.lane(key)
        return lane["status"] == "waiting" or (lane["status"] == "expanded" and all(
            self.lane(k)["status"] == "waiting" for k in lane.get("instances") or [] if k in self.roles))

    def _sit_out(self, key: str, summary: str, why: str) -> None:
        """*key* takes no part in this run: skipped (a dependency that is done), and the checks only it owns are not run.
        A fan-out template sits out with its instances (and expands no more)."""
        for k in self.lane(key).get("instances") or []:
            if k in self.roles and self.lane(k)["status"] == "waiting":
                self.lane(k).update(status="skipped", done_at=self.d.now(), summary=summary)
        self.lane(key).update(status="skipped", done_at=self.d.now(), summary=summary)
        globs = [str(o["glob"]) for o in self.team.get("test_owners", []) if o.get("role") == key]
        self.emit("skipped", f"{self.title(key)}: {why}" + (f"; its checks ({', '.join(globs)}) are not run this time" if globs else ""), role=key)

    def _tested_team(self) -> dict[str, Any]:
        """The team as the test run sees it: the test files owned by a role that sits this run out are left out."""
        out = [k for k in self.order if self.lane(k)["status"] == "skipped"]
        return {**self.team, "skip_owners": out} if out else self.team

    def sign_block(self) -> str:
        """Why this run cannot be signed off ("" when it can): sign-off is a person taking responsibility for what the
        team delivered, so a run that failed, was stopped, or has a deployment that never went out has nothing to sign."""
        s = self.s
        if not self.ended:
            return "A run can only be signed after it has ended"
        if s["status"] == "failed":
            return "The run failed and delivered nothing, so it cannot be signed off (the failed roles can be retried)"
        if s["status"] == "stopped":
            return "The run was stopped and delivered nothing, so it cannot be signed off"
        if s["status"] == "branched":
            return "This run was split into branches at a gate; sign off in each branch"
        deployers = [k for k in self.order if self.roles[k].get("deploy") and self.lane(k)["status"] != "skipped"]
        if deployers and not any(self.lane(k).get("deployed") for k in deployers):
            red = int(s["tests"].get("failed") or 0)
            return "Nothing is deployed, so it cannot be signed off" + (f" ({red} tests still fail)" if red else "")
        return ""

    def _planner(self) -> str:
        return next((self.title(k) for k in self.order if self.roles[k].get("plan")), "upstream")

    def plan_line(self, key: str) -> str:
        """The approved proposal's line for *key* (a fan-out instance: its template's, unless it has its own)."""
        plan = self.s.get("plan") or {}
        return str(plan.get(key) or plan.get(self.roles[key].get("template") or "") or "")

    def assignment(self, key: str) -> str:
        """What this member is assigned this run: the approved proposal's line, else the team file's."""
        role = self.roles[key]
        return str(self.plan_line(key) or role.get("assignment") or role.get("mission") or "")

    def _revise_task(self, key: str, n: int, why: str, caught_up: bool) -> str:
        lane = self.lane(key)
        lines = [self._tag(key, n), "", f"You are \"{self.title(key)}\" in the {self.crew_noun}. Your output from the last round needs changes:", "", why.strip()[:REVIEW_KEEP]]
        if caught_up:
            lines += ["", "The app has fast-forwarded your branch to the latest commit of the run branch."]
        lines += ["", f"Make the changes in your working directory {lane['worktree']} (branch {lane['branch']}). You may only change: {self._writable(key)}."]
        return "\n".join(lines + self._closing(key))

    async def _review_bounce(self, key: str, review: str, only: list[str] | None = None) -> list[str]:
        """A "Needs changes" review goes back to the roles it names (or *only*, those a person named); the reviewer looks again
        once their fixes are in."""
        targets = [k for k in (only or review_targets(review, self.team["roles"])) if self.lane(k).get("worktree")]
        if not targets:
            return []
        self.s["review_rounds"] = rnd = int(self.s.get("review_rounds") or 0) + 1
        self.lane(key)["status"] = "waiting"
        mgr = self.d.manager()
        for t in targets:
            self.emit("bounce", f"The review says Needs changes; sent back to {self.title(t)} (review round {rnd})", role=t, frm=key, to=t,
                      data={"review_round": rnd})
            await self._start(t, "review", mgr, review=review)
        return targets

    def _discuss_task(self, key: str, n: int, said: str, caught_up: bool) -> str:
        lane, role = self.lane(key), self.roles[key]
        label = role.get("gate_label") or self.title(key)
        lines = [self._tag(key, n), "", f"You are \"{self.title(key)}\" in the {self.crew_noun}. Your output is held at the \"{label}\" gate waiting for the person in charge to approve, and the person wants to discuss it with you first:",
                 "", said.strip()[:REVIEW_KEEP], "",
                 "Answer the person first: be clear and short, and give your basis where you have one (file, standard number). The person has not approved yet, so do not start the work of other roles."]
        if role["writable"]:
            if caught_up:
                lines += ["", "The app has fast-forwarded your branch to the latest commit of the run branch."]
            lines += ["", f"Change files only if the discussion changes your output: make the changes in your working directory {lane['worktree']} (branch {lane['branch']}); you may only change: "
                      f"{self._writable(key)}. If the matters for the person to decide have changed, update the questions file to match. If you are only answering, change no file.",
                      "", "When you are done:", f"1. If you changed files, `git add` them and commit to {lane['branch']}, with a commit message that starts with `[{key}]`; if you changed nothing, do not commit.",
                      "2. On the first line of your last reply write `DONE: ` plus a one-sentence summary, and below it write your answer to the person in charge.", "3. Do not push, do not touch other branches, do not change the git configuration."]
        else:
            lines += ["", "You are read-only: change no file and do not commit.", "",
                      "On the first line of your last reply write `DONE: ` plus a one-sentence summary, and below it write your answer to the person in charge."]
        return "\n".join(lines)

    def _review_task(self, key: str, n: int, review: str, caught_up: bool) -> str:
        s, lane, title = self.s, self.lane(key), self.title(key)
        if review.startswith(HUMAN_MARK):
            lines = [self._tag(key, n), "", f"You are \"{title}\" in the {self.crew_noun}. All checks passed and the independent review let it through, but the person in charge sent it back at the gate. "
                     "The comments follow verbatim: the parts that name you ({title}) in the send-back are yours to change; just look at the rest.", "", "---", review[len(HUMAN_MARK):].strip()[:REVIEW_KEEP], "---"]
            lines[2] = lines[2].replace("{title}", title)
            if caught_up:
                lines += ["", "The app has fast-forwarded your branch to the latest commit of the run branch: the code of the other roles is now in your working directory."]
            lines += ["", f"Make the changes in your working directory {lane['worktree']} (branch {lane['branch']}), changing only what needs changing. You may only change: {self._writable(key)}. "
                      f"When you are done, run `{self.self_check}` yourself and confirm the checks are still all green."]
            return "\n".join(lines + self._closing(key))
        lines = [self._tag(key, n), "", f"You are \"{title}\" in the {self.crew_noun}. All checks passed, but after reading all the changes the independent review said \"Needs changes\" "
                 f"(review round {s.get('review_rounds') or 1}). The review comments follow verbatim: fix the items marked \"Owner: {title}\"; "
                 "just look at the items that belong to others, no change needed.", "", "---", review.strip()[:REVIEW_KEEP], "---"]
        if s.get("review_note"):
            lines += ["", "The person has already decided the matters the review left to a person; follow this (where it conflicts with the review, this wins):", "", s["review_note"]]
        if caught_up:
            lines += ["", "The app has fast-forwarded your branch to the latest commit of the run branch: the code of the other roles is now in your working directory."]
        lines += ["", f"Make the changes in your working directory {lane['worktree']} (branch {lane['branch']}). You may only change: {self._writable(key)}; "
                  f"other directories are not yours: you may look, not change. When you are done, run `{self.self_check}` yourself and confirm the checks are still all green.",
                  "If you think an item should not be changed or cannot be changed, do not force it: write the reason in your summary and leave it to the person."]
        return "\n".join(lines + self._closing(key))

    def _settle(self) -> None:
        """End a run nothing can move any more; else name what it is doing."""
        lanes = [self.lane(k) for k in self.order]
        busy = self.s["needs_test"] or any(lane["status"] in ACTIVE for lane in lanes)
        gating = any(lane.get("gate") == "pending" for lane in lanes)
        if not busy and not gating and not any(self.lane(k)["status"] == "waiting" and self._ready(k) for k in self.order):
            failed = [self.title(k) for k in self.order if self.lane(k)["status"] == "failed"]
            if failed:
                self._end("failed", f"Run failed: {', '.join(failed)} did not finish, so the roles after it cannot start")
                return
            if all(lane["status"] in FINISHED for lane in lanes):
                dk = next((k for k in self.order if self.lane(k).get("deployed")), None)
                url = self.lane(dk)["deployed"]["url"] if dk else None
                parts = [p for p in (self.s.get("verdict"), f"deployed on this machine at {url}" if url else None) if p]
                self._end("done", "Run complete" + (f": {', '.join(parts)}" if parts else ""))
                return
            held = [k for k in self.order if self.lane(k)["status"] == "waiting" and self.roles[k].get("deploy")]
            red = int(self.s["tests"].get("failed") or 0)
            if held and red:
                self._end("done", f"Run ended: {self.s.get('verdict') or 'the review gave no verdict'}, but {red} tests still fail "
                                  f"and nothing is deployed; left to the person")
                return
        if gating and not busy:
            self.s["status"] = "gating"
        elif any(self.lane(k)["status"] in ACTIVE and not self.roles[k]["writable"]
                 and self.lane(k)["attempts"][-1]["kind"] != "discuss" for k in self.order if self.lane(k)["attempts"]):
            self.s["status"] = "reviewing"
        elif any(lane["status"] in ACTIVE and lane["attempts"][-1]["kind"] not in ("work", "discuss", "tool")
                 for lane in lanes if lane["attempts"]):
            self.s["status"] = "fixing"
        else:
            self.s["status"] = "running"

    def _end(self, status: str, text: str) -> None:
        if not self.ended:
            self._stop_tools("the run ended, so the tools were stopped")
            self.s.update(status=status, ended_at=self.d.now())
            self.emit("run", text)

    def _stop_tools(self, why: str) -> None:
        """Every tool still running is killed; its lane is failed (retry runs it again)."""
        jobs, self._tools = self._tools, {}
        now = self.d.now()
        slots = getattr(self.d, "tool_slots", None)
        if slots is not None:
            slots.drop_run(self.rid)
        queued = [k for k in self.order if self.tool_of(k) is not None and self.lane(k)["status"] == "queued"
                  and self.lane(k)["attempts"] and self.lane(k)["attempts"][-1].get("queued")]
        for key, job in [*jobs.items(), *((k, None) for k in queued if k not in jobs)]:
            if job is not None:
                job.cancel()
            lane = self.lane(key)
            if lane["status"] in ACTIVE:
                if lane["attempts"]:
                    att = lane["attempts"][-1]
                    att["error"], att["ended"] = att.get("error") or why, att.get("ended") or now
                lane.update(status="failed", done_at=now)

    def _fail_lane(self, key: str, why: str, *, keep_merged: bool = False) -> None:
        lane, now = self.lane(key), self.d.now()
        why = " ".join(str(why).split())[:200]
        if lane["attempts"]:
            att = lane["attempts"][-1]
            att["error"], att["ended"] = why, att.get("ended") or now
        lane.update(status="merged" if keep_merged else "failed", done_at=now)
        text = f"{self.title(key)}, round {lane['attempt']}, did not fix it: {why}" if keep_merged else f"{self.title(key)} failed: {why}"
        self.emit("failed", text, role=key)

    async def stop(self, *, status: str = "stopped", text: str = "Run stopped") -> bool:
        """Cancel every live agent of the run; it ends as *status*."""
        if self.ended:
            return False
        now, mgr, ids = self.d.now(), self.d.manager(), []
        self._stop_tools("the run was stopped")
        for key in self.order:
            lane = self.lane(key)
            if lane["status"] not in ACTIVE:
                continue
            if lane["attempts"]:
                att = lane["attempts"][-1]
                if att.get("agent") and not att.get("ended"):
                    ids.append(att["agent"])
                att["error"], att["ended"] = att.get("error") or "the run was stopped", att.get("ended") or now
            lane.update(status="failed", done_at=now)
        self._end(status, text)
        await self.save()  # the end is on disk before anything is cancelled
        if mgr is not None:
            await asyncio.gather(*(cancel(mgr, aid) for aid in ids))
            await cancel_parent(mgr, self.parent)
        return True

    async def _credits(self, att: dict[str, Any]) -> float | None:
        """This attempt's credits: the turn stats Kiro Crew put on the session's replies."""
        mgr = self.d.manager()
        val = mgr.credits_of(att["agent"]) if mgr is not None and att.get("agent") else None
        return round(float(val), 3) if val is not None else None

    # --- what each agent is told ------------------------------------------------------------------------------- #

    def _tag(self, key: str, n: int) -> str:
        lane = self.lane(key)
        head = f"{TAG_PREFIX}run={self.rid} role={key} branch={lane['branch']} worktree={lane['worktree']}"
        return head + ("]" if n == 1 else f" attempt={n}]")

    def _matcher(self, key: str, n: int) -> Callable[[str], bool]:
        needle, mark = f"run={self.rid} role={key} ", f" attempt={n}]"
        return lambda line: line.startswith(TAG_PREFIX) and needle in line and (
            line.endswith(mark) if n > 1 else " attempt=" not in line)

    def _inputs(self, key: str) -> list[str]:
        """Every upstream role's outputs, in team order (a fan-out template's are its instances')."""
        seen, todo = set(), self.deps_of(key)
        while todo:
            k = todo.pop()
            if k not in seen:
                seen.add(k)
                todo.extend(self.deps_of(k))
        return list(dict.fromkeys(p for k in self.order if k in seen and not self.is_template(k) for p in self.roles[k]["outputs"]))

    def _writable(self, key: str) -> str:
        return ", ".join(f"`{g}`" for g in self.roles[key]["writable"]) or "none (read-only: change no file)"

    def _work_task(self, key: str, n: int = 1) -> str:
        s, lane, role = self.s, self.lane(key), self.roles[key]
        brief = role.get("brief", "")
        if self.plan_line(key):  # the split a person approved at the gate
            brief = f"Your task this time (the ownership proposed by {self._planner()} and approved by the person at the gate): {self.plan_line(key)}.\n\n" + brief
        if not role["writable"] and s.get("base"):
            brief += f"(The requirement commit is {s['base'][:12]}; `git diff {s['base'][:12]} HEAD` is the whole change.)"
            t = s.get("tests") or {}
            if t.get("total"):
                red = [c["name"] for c in t.get("cases", []) if c.get("status") == "fail"]
                brief += (f"Tests the app just ran: {t.get('passed')}/{t.get('total')} passed" +
                          (f"; failing: {'; '.join(red[:8])}. The failing tests have to count in your conclusion." if red else "; all green."))
        values = {"run": self.rid, "role": key, "title": role["title"], "branch": lane["branch"],
                  "stage": role.get("stage", ""), "gate_notes": "", "bounce": "",
                  "worktree": lane["worktree"], "writable": self._writable(key), "brief": brief,
                  "inputs": ", ".join(f"`{p}`" for p in self._inputs(key)) or "none", "repo": s["repo"],
                  "standards": standards_mod.task_lines(s.get("standards") or [], (self.team.get("knowledge") or {}).get("source") or "",
                                                        s.get("knowledge_source_id") or "")}
        text = s["task_template"].format_map(_Keep(values))
        notes = s.get("gate_notes") or {}
        if notes:  # what a person said when approving an earlier stage holds for everyone after it
            text += "\n\nWhat the person said when approving at the gates (this is authoritative):\n" + "\n".join(
                f"- {self.roles[k].get('gate_label') or self.title(k)}: {v}" for k, v in notes.items() if k in self.roles)
        answers = s.get("answers") or {}
        if answers:  # …and what they decided, question by question
            text += f"\n\nDecisions the person made at the gates, item by item (authoritative; also recorded in `{self.decisions_file}` on the run branch):\n" + "\n".join(
                f"- {self.roles[k].get('gate_label') or self.title(k)} · decision {a['id']} \"{a['q']}\": "
                + (f"Other: {a['text']}" if a["choice"] == "other" else f"{a['choice']} ({a['option']})" + (f"; addition: {a['text']}" if a["text"] else ""))
                for k, rows in answers.items() if k in self.roles for a in rows)
        out = [k for k in self.order if k != key and self.lane(k)["status"] == "skipped" and self.lane(k).get("summary")]
        if out:  # an optional member that sits this run out: nobody writes its part or plans work for it
            text += ("\n\nMembers who do not take part this time: " + "; ".join(f"{self.title(k)} ({self.lane(k)['summary']})" for k in out)
                     + ". The parts they own stay as the template has them: do not write them for them, and do not assign work to them.")
        if not role["writable"]:
            text = "\n".join("1. You are read-only: change no file and do not commit." if "git add" in ln else ln for ln in text.splitlines())
        tag = self._tag(key, n)
        prev = self.lane(key)["attempts"][-1] if n > 1 and self.lane(key)["attempts"] else {}
        if n > 1 and not role["writable"] and (prev.get("summary") or "").startswith("Needs changes") and s.get("review_rounds"):
            text += (f"\n\nThis is review round {int(s['review_rounds']) + 1}. The previous review said \"Needs changes\"; the roles concerned have changed things as it said and merged again, "
                     "and the test results are on the test wall. First go through the previous round's issue numbers (F-1, F-2 ...) one by one and check whether each is fixed (for one that was not changed, see whether the reason in the commit message or summary holds); keep the numbers unchanged, "
                     "then look at whether this round's new changes introduce new problems. The previous review:\n\n---\n"
                     + (prev.get("reply") or prev.get("summary") or "").strip()[:REVIEW_KEEP] + "\n---")
            if s.get("review_note"):
                text += f"\n\nAfter the last round the person decided the matters the review left to a person (authoritative, not an issue):\n\n{s['review_note']}"
        elif n > 1 and not role["writable"] and s.get("human_review"):
            text += ("\n\nLast round you let it through, but the person in charge sent it back at the gate, with this comment:\n\n---\n" + s["human_review"].strip()[:REVIEW_KEEP] +
                     "\n---\n\nThe members concerned have changed things as it says and merged again. First check whether this item is fixed, then look at whether the new changes introduce new problems; "
                     "keep the issue numbers of the last round unchanged.")
        elif n > 1:  # a retry: say what happened to the round before
            text += (f"\n\nThis is start number {n}: the last one did not finish ({prev.get('error') or 'no result'}). The working directory may hold half-finished work from it; "
                     "run `git status` and `git log` to take a look, and carry on with what is usable.")
        return text if first_line(text) == tag else f"{tag}\n\n{text}"

    def _closing(self, key: str) -> list[str]:
        lane = self.lane(key)
        return ["", "When you are done:", f"1. In {lane['worktree']}, `git add` the files you changed and commit them to {lane['branch']}, with a commit message that starts with `[{key}]`.",
                "2. On the first line of your last reply write `DONE: ` plus a one-sentence summary.", "3. Do not push, do not touch other branches, do not change the git configuration."]

    def _fix_task(self, key: str, n: int, failing: list[dict[str, Any]], caught_up: bool = False, said: str = "") -> str:
        s, lane = self.s, self.lane(key)
        if failing and failing[0].get("tool") in self.roles:
            return self._tool_fix_task(key, n, failing[0], caught_up)
        files = " ".join(sorted({c["file"] for c in failing}))
        if said:  # the test writer: the implementers say these tests are wrong themselves
            lines = [self._tag(key, n), "", f"You are \"{self.title(key)}\" in the {self.crew_noun}, and you wrote these tests. The app ran the tests on the run branch `{s['branch']}`; "
                     f"the ones below failed and the roles that implement could not change them; this is what they say:", said, "", "Failing tests:"]
            lines += [f"- {c['name']} ({c['file']}): {c.get('message') or 'failed'}" for c in failing[:15]]
            lines += ["", "Check them against the requirement and the contract: if a test is wrong (for example several cases share one service, an earlier order changed the stock, an assertion disagrees with the contract), "
                      "fix the test; if the test is right, do not change it, and say in your reply what is wrong in the implementation."]
            if caught_up:
                lines += ["", "The app has fast-forwarded your branch to the latest commit of the run branch: the implementation code is now in your working directory."]
            lines += ["", f"Make the changes in your working directory {lane['worktree']} (branch {lane['branch']}). You may only change: {self._writable(key)}.",
                      f"You can run `node --test {files}` yourself to see the result."]
            return "\n".join(lines + self._closing(key))
        lines = [self._tag(key, n), "", f"You are \"{self.title(key)}\" in the {self.crew_noun}. The app ran the tests on the run branch `{s['branch']}` "
                 f"(`{s['tests'].get('command') or 'npm test'}`), and these, which are yours, failed:"]
        lines += [f"- {c['name']} ({c['file']}): {c.get('message') or 'failed'}" for c in failing[:15]]
        if caught_up:
            lines += ["", "The app has fast-forwarded your branch to the latest commit of the run branch: the tests and the code of the other roles are now in your working directory."]
        lines += ["", f"Fix them in your working directory {lane['worktree']} (branch {lane['branch']}). You may only change: {self._writable(key)}; "
                  "the tests and other directories are not yours: you may look, not change.", f"You can run `node --test {files}` yourself to see the result."]
        return "\n".join(lines + self._closing(key))

    def _with_context(self, key: str, task: str) -> str:
        """A fix or conflict task for a fresh agent: it has not seen the role's earlier rounds, so they are summed up."""
        lane = self.lane(key)
        files = ", ".join(f["path"] for f in lane.get("files", [])[:12]) or "none yet"
        story = ["", f"Background: this role's conversation from the earlier rounds cannot be continued, so you carry on. Summary of the last round: {lane.get('summary') or 'none'}; "
                 f"files changed since the start: {files}. First look at `git log --oneline {lane['fork'][:12]}..HEAD` to see what was done."]
        head, _, rest = task.partition("\n")
        return "\n".join([head, *story, rest.lstrip("\n")]) if rest else "\n".join([head, *story])

    def _conflict_task(self, key: str, n: int, conflicts: list[str]) -> str:
        s, lane = self.s, self.lane(key)
        lines = [self._tag(key, n), "", f"You are \"{self.title(key)}\" in the {self.crew_noun}. Your branch `{lane['branch']}` conflicted when merged into the run branch "
                 f"`{s['branch']}`; the conflicting files: {', '.join(conflicts[:12])}. They have already been changed on the run branch by other roles.",
                 f"- Files outside your writable range ({self._writable(key)}): you should not have changed them. Restore them to how they were when you started: "
                 f"`git checkout {lane['fork'][:12]} -- <file>`; for a file that did not exist when you started, `git rm` it.",
                 f"- Files inside your writable range: first `git checkout {s['branch']} -- <file>` to get the version on the run branch, then redo your changes on top of it."]
        return "\n".join(lines + self._closing(key))
