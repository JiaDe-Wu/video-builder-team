"""Setup: the machine checks and what it creates in Kiro Crew, with a fake gateway and no real tools."""

import asyncio
import json
from pathlib import Path

from teamkit import mod

setup = mod("setup")
gateway = mod("gateway")
constants = mod("constants")

TEAM = {"workspace": "video-dlc", "knowledge": {"source": "Video Builder knowledge"}}


class FakeGateway:
    def __init__(self, members=(), workspaces=(), sources=()):
        self.member_rows = [{"name": n, "workspace": "video-dlc"} for n in members]
        self.workspaces = [{"name": n} for n in workspaces]
        self.sources = [{"name": n, "id": "s0"} for n in sources]
        self.calls = []
        self.fail = set()

    async def members(self):
        return self.member_rows

    async def knowledge_sources(self):
        return self.sources

    async def request(self, method, path, *, params=None, body=None):
        self.calls.append((method, path, body))
        if path in self.fail:
            raise gateway.GatewayError(409, "refused", "conflict", path)
        if (method, path) == ("GET", "/api/workspaces"):
            return {"workspaces": self.workspaces}
        if (method, path) == ("POST", "/api/knowledge/sources"):
            return {"source": {"id": "s1"}}
        return {}


def app(tmp_path, names=("vdlc-director", "vdlc-qa")):
    (tmp_path / "agents").mkdir(exist_ok=True)
    for n in names:
        (tmp_path / "agents" / f"{n}-agent.json").write_text(json.dumps({"name": n + "-agent", "description": f"{n} · does a thing"}))
    (tmp_path / "knowledge").mkdir(exist_ok=True)
    return tmp_path


def make(tmp_path, gw, **kw):
    kw.setdefault("which", lambda name: f"/usr/bin/{name}")
    kw.setdefault("run", lambda argv, timeout=8.0: (0, "v22.1.0"))
    return setup.Setup(gw, team=TEAM, app_root=app(tmp_path), home=tmp_path / "home", **kw)


def test_templates_are_registered_under_the_app_namespace(tmp_path):
    t = make(tmp_path, FakeGateway()).templates()
    assert [(x["name"], x["template"]) for x in t] == [
        ("vdlc-director", "video-builder-team--vdlc-director-agent"), ("vdlc-qa", "video-builder-team--vdlc-qa-agent")]


def test_plan_lists_what_is_missing_as_owner_calls(tmp_path):
    gw = FakeGateway()
    plan = asyncio.run(make(tmp_path, gw).plan())
    ids = [st["id"] for st in plan["steps"]]
    assert ids == ["workspace", "member:vdlc-director", "member:vdlc-qa", "knowledge"]
    ws, first, _, kb = plan["steps"]
    assert (ws["method"], ws["path"], ws["body"]["name"]) == ("POST", "/api/workspaces", "video-dlc")
    assert first["body"]["kiro_agent"] == "kirocrew" and first["body"]["workspace"] == "video-dlc"
    assert first["body"]["display_name"] == "vdlc-director"
    assert kb["then"]["path"] == "/api/knowledge/sources/{id}/confirm"
    assert (tmp_path / "home" / "workplace" / "video-dlc").is_dir()
    assert [c for c in gw.calls if c[0] == "POST"] == []  # planning changes nothing in Crew


def test_plan_is_empty_when_everything_exists(tmp_path):
    full = FakeGateway(members=["vdlc-director", "vdlc-qa"], workspaces=["video-dlc"], sources=["Video Builder knowledge"])
    assert asyncio.run(make(tmp_path, full).plan()) == {"steps": []}


def test_plan_only_adds_the_missing_members(tmp_path):
    gw = FakeGateway(members=["vdlc-qa"], workspaces=["video-dlc"], sources=["Video Builder knowledge"])
    steps = asyncio.run(make(tmp_path, gw).plan())["steps"]
    assert [st["id"] for st in steps] == ["member:vdlc-director"]


def test_status_ready_only_when_everything_is_there(tmp_path):
    full = FakeGateway(members=["vdlc-director", "vdlc-qa"], workspaces=["video-dlc"], sources=["Video Builder knowledge"])
    st = asyncio.run(make(tmp_path, full).status())
    required = [c for c in st["checks"] if c["required"]]
    assert all(c["ok"] for c in required) or st["ready"] is False  # disk and RAM are the real machine's here
    assert st["members"] == {"wanted": 2, "missing": []}

    st2 = asyncio.run(make(tmp_path, FakeGateway(members=["vdlc-qa"])).status())
    assert st2["ready"] is False and st2["members"]["missing"] == ["vdlc-director"]
    assert st2["workspace"]["exists"] is False and st2["knowledge"]["exists"] is False


def test_missing_tools_are_listed_with_a_fix(tmp_path):
    def run(argv, timeout=8.0):
        return (127, "no such file") if "--version" in argv or "-c" in argv else (0, "")

    s = make(tmp_path, FakeGateway(), which=lambda name: None, run=run)
    rows = {c["id"]: c for c in s.checks()}
    for key in ("node", "ffmpeg", "ffprobe", "git", "python"):
        assert rows[key]["ok"] is False and rows[key]["fix"], key
    assert rows["node"]["detail"] == "not found"


def test_an_old_node_is_not_enough(tmp_path):
    s = make(tmp_path, FakeGateway(), run=lambda argv, timeout=8.0: (0, "v20.11.0"))
    assert {c["id"]: c for c in s.checks()}["node"]["ok"] is False


def test_narration_none_needs_nothing(tmp_path):
    voice = tmp_path / "voice.json"
    voice.write_text(json.dumps({"provider": "none"}))
    row = {c["id"]: c for c in make(tmp_path, FakeGateway(), voice_file=voice).checks()}["narration"]
    assert row["ok"] and not row["required"]


def test_a_crew_that_cannot_be_read_is_reported_not_raised(tmp_path):
    gw = FakeGateway()

    async def boom():
        raise gateway.GatewayError(0, "gateway unreachable", "unreachable", "/api/agents")

    gw.members = boom
    st = asyncio.run(make(tmp_path, gw).status())
    assert st["ready"] is False and "unreachable" in st["crew_error"]
