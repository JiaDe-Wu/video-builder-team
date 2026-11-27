"""The Video-DLC additions: the team file loads, the starter's placeholders are filled, big files are shared through
links, checks are found under the team's test_dir, the media panel serves only its own folders."""

from __future__ import annotations

import json
from pathlib import Path

from backend.team import board, checks, gitwork
from backend.team.service import strip_frontmatter
from backend.team.team import load_team

APP = Path(__file__).resolve().parents[1]


def test_the_default_team_is_the_story_flow_and_the_full_flow_is_still_there():
    """Story-first flow (default): 13 nodes, 2 gates (pick the story, watch the film), scene lanes fanned out by the lane field of docs/scenes.json; no contract checks and no out-of-scope judgement."""
    assert 'or "team-story.json"' in (APP / "backend" / "team" / "constants.py").read_text(encoding="utf-8")  # the default team (the tests swap in fixtures through an environment variable)
    team = load_team(APP / "team" / "team-story.json")
    roles = {r["key"]: r for r in team["roles"]}
    assert [r["key"] for r in team["roles"]] == ["prep", "facts", "pitch", "story", "script", "voice", "skeleton", "scene", "sound", "cut", "taste", "touch", "deliver", "remember"]
    assert sorted(k for k, r in roles.items() if r.get("tool")) == ["cut", "deliver", "prep", "remember", "script", "skeleton", "voice"]
    assert {r["gate_label"]: k for k, r in roles.items() if r.get("gate") == "human"} == {"Pick the story": "pitch", "Approve script lines": "script", "Read the review and add your comments": "taste", "Watch the film": "deliver"}
    q = roles["pitch"]["questions"]
    assert q == "docs/gates/G0-questions.json" and "multi-select branch question" in roles["pitch"]["brief"]
    assert roles["scene"]["fan_out"] == {"from": "docs/scenes.json", "unique": "lane", "key": "scene-{item}", "min": 1, "max": 4}
    assert roles["cut"]["depends_on"] == ["scene", "sound"] and roles["scene"]["depends_on"] == ["skeleton"] and roles["sound"]["depends_on"] == ["skeleton"]
    assert roles["voice"]["tool"]["bounce_to"] == ["story"] and roles["cut"]["tool"]["bounce_to"] == ["scene"]
    assert not team.get("test_command") and not team.get("test_dir") and not team.get("test_owners")  # no contract checks
    assert roles["taste"]["writable"] == [] and roles["taste"]["review_doc"] == "docs/taste.md"  # taste review: gives only how to change it, the reply is saved as a document
    assert all(r["writable"][0] in ("**", "docs/**", "tools/**", "index.html", "docs/pitch.md") or r["tool"] for r in team["roles"] if r.get("writable"))
    assert team["task_template"] == "task_template-story.md" and (APP / "team" / team["task_template"]).is_file()
    assert team["defaults"]["max_fix_rounds"] == 2
    tips = {k: r.get("gate_tip", "") for k, r in roles.items() if r.get("gate") == "human"}
    assert all(t.startswith("What to check:") for t in tips.values()), tips  # every gate tells the person what to look at


def test_the_sample_list_ships_the_two_101_films_and_every_file_it_names():
    """Posters and stills ship with the app; the films themselves are release downloads (about 10 MB each) that the
    user may drop in as samples/<id>/film.mp4, so the video is named in the list but not required in the repository."""
    from backend.team import samples
    data = samples.load(APP / "knowledge" / "samples.json")
    assert [s["id"] for s in data["samples"]] == ["ai-dlc-101", "agent-dlc-101"] and data["root"] == APP / "samples"
    for s in data["samples"]:
        assert s["video"] == f"{s['id']}/film.mp4" and samples.file(data, s["id"], "poster")
        assert all(samples.file(data, s["id"], "still", i) for i in range(len(s["stills"])))


def test_the_app_carries_the_video_team_only_and_its_file_passes_the_engine_checks():
    """Full flow (team-video.json, v2.1): 27 nodes, 3 expansion templates (routes by angle, rough and polish by shot owner), 9 tool nodes; question 1 of G0 is a multi-select branch."""
    team = load_team(APP / "team" / "team-video.json")
    roles = {r["key"]: r for r in team["roles"]}
    assert len(roles) == 27 and team["fallback"] is False and team["routable"] is False and team["test_dir"] == "checks"
    tools = sorted(k for k, r in roles.items() if r.get("tool"))
    assert tools == ["animatic", "bible", "check", "g1", "prep", "review", "signoff", "versions", "voice"]
    assert all("VDLC_REPO/tools/steps.py" in roles[k]["tool"]["run"] for k in tools) and "VDLC_REPO" in team["starter_vars"]
    fans = {k: r["fan_out"] for k, r in roles.items() if r.get("fan_out")}
    assert sorted(fans) == ["polish", "rough", "route"]
    assert fans["route"]["from"] == "docs/1.2-angles.json" and fans["route"]["key"] == "route-{item.id}"
    assert fans["rough"]["unique"] == "owner" and fans["polish"]["key"] == "polish-{item}" and fans["polish"]["owns_tests"] == "checks/{item}/**"
    assert roles["route"]["depends_on"] == ["angles"] and roles["proposal"]["depends_on"] == ["brief", "facts", "route"]
    assert '"multi": true, "branch": true' in roles["proposal"]["brief"]
    gates = {r["gate_label"]: k for k, r in roles.items() if r.get("gate") == "human"}
    assert gates == {"Kickoff": "proposal", "Script lock": "g1", "Greenlight": "animatic", "Sign-off": "signoff"}
    assert roles["check"]["tool"]["bounce_to"] == ["preprod"] and roles["animatic"]["tool"]["bounce_to"] == ["rough"]
    assert roles["animatic"]["depends_on"] == ["rough", "sound"] and roles["edit"]["depends_on"] == ["polish", "mix"]
    assert all(r.get("budget") for r in roles.values() if not r.get("tool")) and not any(r.get("budget") for r in roles.values() if r.get("tool"))
    optional = sorted(k for k, r in roles.items() if r.get("optional"))
    assert optional == ["animatic", "beats", "gen-assets", "retro", "screening", "versions"]  # modules the G0 plan can skip
    assert sorted(p.name for p in (APP / "team").iterdir()) == ["task_template-story.md", "task_template-video.md", "team-story.json", "team-video.json"]
    assert sorted(p.name for p in (APP / "starters").iterdir()) == ["video"] and not (APP / "packs").exists() and not (APP / "cto").exists()
    reviewers = {k: r for k, r in roles.items() if not r.get("writable")}
    assert {k: r.get("review_doc") for k, r in reviewers.items()} == {
        "script-review": "docs/1.8-script-review.md", "final-review": "docs/4.1-final-review.md", "screening": "docs/4.2-screening.md"}


def test_the_starter_placeholders_are_filled_and_binary_files_are_skipped(tmp_path):
    (tmp_path / "project.json").write_text('{"kit": "VDLC_KIT", "id": "VDLC_PROJECT"}', encoding="utf-8")
    (tmp_path / "a.bin").write_bytes(b"VDLC_KIT\0\0")
    changed = gitwork.fill_vars(tmp_path, {"VDLC_KIT": "/k", "VDLC_PROJECT": "vdlc-r1"})
    assert changed == ["project.json"] and json.loads((tmp_path / "project.json").read_text()) == {"kit": "/k", "id": "vdlc-r1"}
    assert (tmp_path / "a.bin").read_bytes() == b"VDLC_KIT\0\0"


def test_every_worktree_reaches_the_same_shared_files_and_what_was_there_is_kept(tmp_path):
    shared, a, b = tmp_path / "shared", tmp_path / "wt" / "a", tmp_path / "wt" / "b"
    (a / "build").mkdir(parents=True)
    (a / "build" / "measure.json").write_text("{}")
    (b / "assets").mkdir(parents=True)
    paths = ["build/", "renders/", "assets/mix.wav", "../escape/"]
    assert gitwork.link_shared(a, shared, paths) == ["build", "renders", "assets/mix.wav"]
    gitwork.link_shared(b, shared, paths)
    assert (b / "build" / "measure.json").read_text() == "{}"  # a's file, seen from b
    (b / "assets" / "mix.wav").write_bytes(b"RIFF")  # written through the link
    assert (shared / "assets" / "mix.wav").read_bytes() == b"RIFF" and (a / "assets" / "mix.wav").read_bytes() == b"RIFF"
    assert gitwork.link_shared(a, shared, paths) == []  # again: nothing to do
    assert not (tmp_path / "escape").exists()


def test_checks_are_found_under_the_team_test_dir(tmp_path):
    (tmp_path / "checks" / "editor").mkdir(parents=True)
    (tmp_path / "checks" / "editor" / "duration.test.mjs").write_text("")
    (tmp_path / "tests").mkdir()
    (tmp_path / "tests" / "x.test.mjs").write_text("")
    assert checks.test_files(tmp_path, "checks") == ["checks/editor/duration.test.mjs"]
    assert checks.test_files(tmp_path) == ["tests/x.test.mjs"]
    assert checks.test_files(tmp_path, "../etc") == ["tests/x.test.mjs"]


def test_a_task_template_loses_its_frontmatter_so_the_marker_is_the_first_line():
    assert strip_frontmatter('---\ntitle: "x"\n---\n\n[video-builder-team run={run}]\n') == "[video-builder-team run={run}]\n"
    assert strip_frontmatter("[video-builder-team run={run}]\n") == "[video-builder-team run={run}]\n"


def test_the_media_panel_lists_and_serves_only_cuts_and_stills(tmp_path):
    (tmp_path / "renders").mkdir()
    (tmp_path / "renders" / "x-draft.mp4").write_bytes(b"\0" * 10)
    (tmp_path / "docs" / "sheets").mkdir(parents=True)
    (tmp_path / "docs" / "sheets" / "2.6-contact-sheet.jpg").write_bytes(b"\xff\xd8")
    (tmp_path / "docs" / "1.6-script.md").write_text("x")
    listed = board.media_list(tmp_path)
    assert [m["path"] for m in listed] == ["renders/x-draft.mp4", "docs/sheets/2.6-contact-sheet.jpg"]
    assert [m["kind"] for m in listed] == ["video", "image"]
    assert board.media_file(tmp_path, "renders/x-draft.mp4") == (tmp_path / "renders" / "x-draft.mp4", "video/mp4")
    for bad in ("docs/1.6-script.md", "../renders/x-draft.mp4", "/etc/passwd", "renders/../docs/1.6-script.md", None):
        assert board.media_file(tmp_path, bad) is None



def test_the_shared_links_are_not_changes_git_sees(tmp_path):
    import subprocess
    repo = tmp_path / "repo"
    repo.mkdir()
    subprocess.run(["git", "init", "-q", str(repo)], check=True)
    gitwork.exclude_shared(repo, ["build/", "renders/", "assets/mix.wav"])
    gitwork.link_shared(repo, tmp_path / "shared", ["build/", "renders/", "assets/mix.wav"])
    out = subprocess.run(["git", "-C", str(repo), "status", "--porcelain", "--untracked-files=all"], capture_output=True, text=True).stdout
    assert out.strip() in ("", "?? assets/") or "build" not in out and "renders" not in out and "mix.wav" not in out
    gitwork.exclude_shared(repo, ["build/"])  # again: written once
    assert (repo / ".git" / "info" / "exclude").read_text().count("\nbuild\n") == 1


def test_scene_snapshots_go_to_a_real_folder_the_roles_can_read():
    """build/ links into the run's shared folder, and Kiro Crew refuses to read images through it (workspace-escape,
    seen in every scene lane of runs r112509a5 and r11261de6), so snapshots must go to .snap/, which git ignores."""
    maker = (APP / "roles" / "story-agents" / "vdlc-scene-maker.md").read_text(encoding="utf-8")
    assert "-o .snap/" in maker and "-o build/" not in maker
    assert ".snap/" in (APP / "starters" / "video" / ".gitignore").read_text(encoding="utf-8").splitlines()
    assert "build/" in load_team(APP / "team" / "team-story.json")["shared_paths"]  # the reason: build/ is shared
