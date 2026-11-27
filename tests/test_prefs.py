"""Preference library: reading and writing cards, selecting, confirming to promote; the purpose in the settings; the new checks in script-lines review; what is kept after watching the film."""
import json
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parents[1]  # the repository root: tools/, knowledge/ and kit/ sit next to tests/
sys.path.insert(0, str(REPO / "tools"))
prefs = pytest.importorskip("prefs")
steps = pytest.importorskip("steps")


def card(cid, status, title):
    return f"\n## {cid} [{status}] {title}\n- Requirement: {title}\n- Source: 2026-11-03 r1 · gate comment\n- Confirmed: {1 if status == 'Trial' else 2} times\n"


def seed_repo(tmp_path):
    """A repository with a few preference cards (the shipped library starts empty) and the shipped styles and voice default."""
    repo = tmp_path / "seed-repo"
    base = repo / "knowledge/preferences"
    base.mkdir(parents=True)
    for name, cards in {"global.md": [("P-001", "Stable", "The script lines must state the number of stages"), ("P-002", "Trial", "Do not write compliance")],
                        "purpose-explain.md": [("P-005", "Trial", "Answer the audience question in the first third")],
                        "purpose-brand.md": [("P-009", "Trial", "Keep the logo on screen")],
                        "style-heartfelt.md": [("P-010", "Trial", "Leave a pause after the key sentence")],
                        "style-upbeat.md": [("P-011", "Trial", "Cut on the beat")]}.items():
        (base / name).write_text(f"# {name}\n" + "".join(card(*c) for c in cards), encoding="utf-8")
    for name in ("styles.json", "voice-default.json"):
        if (REPO / "knowledge" / name).is_file():
            shutil.copy(REPO / "knowledge" / name, repo / "knowledge" / name)
    return repo


def test_seed_library_parses_and_selects_by_purpose_and_style(tmp_path):
    base = seed_repo(tmp_path) / "knowledge/preferences"
    cards = prefs.select("explain", "heartfelt", base)
    ids = {c["id"] for c in cards}
    assert {"P-001", "P-005", "P-010"} <= ids and "P-009" not in ids and "P-011" not in ids  # brand / upbeat cards stay out
    assert all(c["text"] and c["source"] for c in cards)
    assert {c["id"] for c in prefs.select(None, None, base)} == {c["id"] for c in prefs.parse(base / "global.md")}
    assert isinstance(prefs.select("explain", "heartfelt"), list)  # the shipped library (it starts empty) still parses


def test_add_card_dedupes_and_confirm_promotes(tmp_path):
    f = tmp_path / "purpose-explain.md"
    a = prefs.add_card(f, "The script lines must state the number of stages", "2026-11-03 r1 · gate comment", tmp_path)
    assert a == "P-001"
    assert prefs.add_card(f, "The script lines  must state the number of stages", "x", tmp_path) is None  # same sentence (spaces ignored)
    b = prefs.add_card(tmp_path / "global.md", "Do not write compliance", "y", tmp_path)
    assert b == "P-002"
    assert prefs.confirm(["P-001"], tmp_path) == []  # one confirmation: still Trial
    assert prefs.parse(f)[0]["status"] == "Trial" and prefs.parse(f)[0]["confirmed"] == 1
    assert prefs.confirm(["P-001"], tmp_path) == ["P-001"]  # two: Stable
    assert prefs.parse(f)[0]["status"] == "Stable" and prefs.parse(f)[0]["confirmed"] == 2


def test_settings_accept_a_purpose():
    from backend.team import settings
    cat = {"styles": [], "voices": [], "error": ""}
    assert settings.check({"purpose": "explain"}, cat) == {"purpose": "explain"}
    with pytest.raises(settings.SettingsError):
        settings.check({"purpose": "nope"}, cat)
    assert {p["id"] for p in settings.public(cat)["purposes"]} == {"explain", "brand", "training", "event"}


def make_project(tmp_path, settings_json='{"purpose": "explain", "style": "heartfelt"}'):
    for d in ("docs", "tools", "docs/gates"):
        (tmp_path / d).mkdir(parents=True, exist_ok=True)
    (tmp_path / "README.md").write_text(f"# t\n\n## Request\nMake a film\n\n[Production settings]{settings_json}\n", encoding="utf-8")
    (tmp_path / "project.json").write_text(json.dumps({"kit": str(REPO / "kit"), "assets": str(REPO / "assets"), "world": "cinematic-story"}))
    return tmp_path


def test_prep_settings_put_the_chosen_preferences_in_the_project(tmp_path):
    proj = make_project(tmp_path)
    steps.apply_settings(proj, seed_repo(tmp_path))
    md = (proj / "docs/preferences.md").read_text(encoding="utf-8")
    assert "P-005" in md and "P-010" in md and "P-009" not in md
    assert json.loads((proj / "project.json").read_text())["purpose"] == "explain"
    applied = json.loads((proj / "docs/preferences-applied.json").read_text())
    assert "P-001" in applied["ids"] and applied["purpose"] == "explain"
    assert "applied" in (proj / "docs/style.md").read_text(encoding="utf-8")


def test_global_preferences_apply_even_without_a_settings_block(tmp_path):
    proj = make_project(tmp_path, settings_json="")
    (proj / "README.md").write_text("# t\n\n## Request\nMake a film\n", encoding="utf-8")
    steps.apply_settings(proj, seed_repo(tmp_path))
    assert "P-002" in (proj / "docs/preferences.md").read_text(encoding="utf-8")


def test_script_review_flags_missing_key_facts_and_lists_polyphones(tmp_path):
    proj = make_project(tmp_path)
    (proj / "docs/brief.md").write_text("# Brief\n\n## 1. Core value\nx\n\n## 3. Three key facts\n- F-4: a\n- F-8: b\n\n## 4. What not to say\n- y\n", encoding="utf-8")
    lines = [{"id": 1, "tts": "先把回答量一量。", "part": "answer", "answers": ["Q1"], "facts": ["F-4"]}, {"id": 2, "tts": "Then go live.", "part": "proof"}]  # [ZH] the first line is Chinese on purpose: 量 is a polyphonic character
    (proj / "tools/script.json").write_text(json.dumps({"lines": lines}, ensure_ascii=False))
    (proj / "docs/outline.json").write_text(json.dumps({"type": "explain", "core": "c", "questions": [{"id": "Q1", "q": "What is it"}]}, ensure_ascii=False))
    (proj / "docs/preferences.md").write_text("- **P-005** (Trial, confirmed 1 time) x\n", encoding="utf-8")
    assert steps.step_script(proj) == 0
    md = (proj / "docs/gates/G1-script-lines.md").read_text(encoding="utf-8")
    assert "key facts of the brief F-8 do not appear in the script lines" in md and "F-4" not in md.split("Focus check")[1].split("## Script lines")[0].replace("F-4:", "")
    assert "polyphonic" in md and "| 1 |" in md and "量" in md
    assert "P-005" in md


def test_remember_writes_only_the_cards_the_person_ticked(tmp_path, monkeypatch):
    proj = make_project(tmp_path)
    repo = tmp_path / "repo"
    (repo / "knowledge/preferences").mkdir(parents=True)
    monkeypatch.setattr(steps, "repo_of", lambda p: repo)
    (proj / "docs/gates/feedback-candidates.json").write_text(json.dumps([
        {"key": "C1", "text": "Make it 30 seconds longer and explain what AIDLC is", "source": "what you said in the agent session"},
        {"key": "C2", "text": "I said this in passing, do not record it", "source": "what you said in the agent session"}], ensure_ascii=False))
    (proj / "docs/gates/decisions.md").write_text("## Watch the film\n\n- Decision 1 \"x\": A. y\n- Decision 2 \"Which feedback you gave this time should be remembered?\": C1. Make it 30 seconds longer and explain what AIDLC is (what you said in the agent session)\n", encoding="utf-8")
    (proj / "docs/preferences-applied.json").write_text(json.dumps({"ids": []}))
    (proj / "project.json").write_text(json.dumps({"purpose": "explain"}))
    assert steps.step_remember(proj) == 0
    text = (repo / "knowledge/preferences/purpose-explain.md").read_text(encoding="utf-8")
    assert "30 seconds longer" in text and "do not record it" not in text and "[Trial]" in text
    assert "1 newly remembered" in (proj / "docs/remember.md").read_text(encoding="utf-8")


def test_deliver_offers_the_persons_own_words_to_remember(tmp_path, monkeypatch):
    proj = make_project(tmp_path)
    (proj / "renders").mkdir()
    (proj / "meta.json").write_text(json.dumps({"id": "film"}))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=black:s=64x36:d=2", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
                    "-t", "2", "-shortest", str(proj / "renders/film.mp4")], check=True)
    monkeypatch.setattr(steps, "collect_feedback", lambda p: [{"key": "C1", "text": "Make it 30 seconds longer and explain what AIDLC is", "source": "what you said in the agent session"}])
    assert steps.step_deliver(proj) == 0
    q = json.loads((proj / "docs/gates/G3-questions.json").read_text())["questions"]
    assert len(q) == 1 and q[0]["multi"] and q[0]["options"][0]["key"] == "C1" and "AIDLC" in q[0]["options"][0]["text"]
    monkeypatch.setattr(steps, "collect_feedback", lambda p: [])
    assert steps.step_deliver(proj) == 0
    assert json.loads((proj / "docs/gates/G3-questions.json").read_text())["questions"] == []


def test_collect_feedback_keeps_only_the_persons_own_words(tmp_path, monkeypatch):
    home = tmp_path / "home"
    runs = tmp_path / "x/runs/r1/wt/_run"
    runs.mkdir(parents=True)
    (home / ".kiro/crew/sessions").mkdir(parents=True)
    rows = [{"role": "user", "content": "[video-builder-team run=r1 role=touch] task"}, {"role": "user", "content": "(Orchestrator) Your previous turn was interrupted"},
            {"role": "user", "content": "hi"}, {"role": "user", "content": "Make it 30 seconds longer and explain what AIDLC is, and what the value is"},
            {"role": "user", "content": "![image](/x/y.png)  Make it 30 seconds longer and explain what AIDLC is, and what the value is"}]
    (home / ".kiro/crew/sessions/dashboard_video-builder-team-r1-1-ab.jsonl").write_text("\n".join(json.dumps(r, ensure_ascii=False) for r in rows), encoding="utf-8")
    monkeypatch.setattr(Path, "home", classmethod(lambda cls: home))
    got = steps.collect_feedback(runs)
    assert len(got) == 1 and got[0]["text"].startswith("Make it 30 seconds longer") and got[0]["source"] == "what you said in the agent session"


def test_tool_nodes_may_write_what_their_steps_write(tmp_path):
    """The board reports a tool that changes a file outside its writable list as an out-of-scope change: keep the lists and the steps in line."""
    from backend.team import gitwork
    roles = {r["key"]: r for r in json.loads((REPO / "team/team-story.json").read_text())["roles"]}
    proj = make_project(tmp_path)
    before = {p for p in proj.rglob("*") if p.is_file()}
    steps.apply_settings(proj, REPO)  # what prep adds to the project
    wrote = {str(p.relative_to(proj)) for p in proj.rglob("*") if p.is_file()} - {str(p.relative_to(proj)) for p in before}
    wrote |= {"project.json"}
    for rel in wrote:
        assert gitwork.matches(rel, roles["prep"]["writable"]), f"prep writes {rel}"
    for rel in ("index.html", "docs/cut.md", "docs/metrics.json", "docs/gates/feedback-candidates.json", "docs/gates/G3-sign-off.md", "tools/marks.json"):
        assert gitwork.matches(rel, roles["deliver"]["writable"]), f"deliver writes {rel}"
    assert gitwork.matches("docs/gates/G1-questions.json", roles["script"]["writable"])
    assert gitwork.matches("docs/remember.md", roles["remember"]["writable"])


def test_feedback_from_a_run_without_a_purpose_waits_in_unsorted_and_is_never_applied(tmp_path, monkeypatch):
    proj = make_project(tmp_path, settings_json='{}')
    repo = tmp_path / "repo"
    (repo / "knowledge/preferences").mkdir(parents=True)
    monkeypatch.setattr(steps, "repo_of", lambda p: repo)
    (proj / "docs/gates/feedback-candidates.json").write_text(json.dumps([{"key": "C1", "text": "Just estimate the numbers, make them look good, set it up for our story", "source": "gate comment (taste)"}], ensure_ascii=False))
    (proj / "docs/gates/decisions.md").write_text("- Decision 2 \"Which feedback you gave this time should be remembered?\": C1. x\n", encoding="utf-8")
    (proj / "project.json").write_text(json.dumps({}))
    assert steps.step_remember(proj) == 0
    base = repo / "knowledge/preferences"
    assert (base / "unsorted.md").is_file() and not (base / "global.md").exists()
    assert prefs.select("explain", "heartfelt", base) == [] and prefs.select(None, None, base) == []  # never picked for a run
    assert [c["id"] for c in prefs.parse(base / "unsorted.md")] == ["P-001"]
