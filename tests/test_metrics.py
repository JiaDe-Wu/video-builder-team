"""Final-film metrics: the cross-check of fact sources in steps.write_metrics, and the board's waiting time at gates."""
import json
import subprocess
import sys
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parents[1]  # the repository root: tools/, knowledge/ and kit/ sit next to tests/
sys.path.insert(0, str(REPO / "tools"))
steps = pytest.importorskip("steps")

FACTS = """| No. | Fact | Source | Can it go on screen |
|---|---|---|---|
| F-1 | Can assess | https://docs.aws.amazon.com/x | Yes |
| F-2 | Quota 1000 | https://docs.aws.amazon.com/y | Cannot: a quota-type number |
| F-3 | Price | Not retrieved | Cannot use: no source |
"""


def project(tmp_path, facts_cited):
    (tmp_path / "docs").mkdir()
    (tmp_path / "tools").mkdir()
    (tmp_path / "renders").mkdir()
    (tmp_path / "docs/facts.md").write_text(FACTS, encoding="utf-8")
    (tmp_path / "project.json").write_text(json.dumps({"size": [1920, 1080], "duration_cap_s": 30, "narration": True}))
    (tmp_path / "tools/script.json").write_text(json.dumps({"lines": [{"id": i + 1, "tts": "x", "facts": f} for i, f in enumerate(facts_cited)]}))
    vid = tmp_path / "renders/a.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=black:s=64x36:d=2", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
                    "-t", "2", "-shortest", str(vid)], check=True)
    return vid


def test_facts_all_sourced(tmp_path):
    vid = project(tmp_path, [["F-1"], []])
    m = steps.write_metrics(tmp_path, vid, "-15.1", "-1.9")
    assert m["facts"]["ok"] and m["facts"]["cited"] == ["F-1"] and m["facts"]["lines_with_facts"] == 1
    assert m["film"]["aspect"] == "16:9" and m["film"]["loudness_ok"] and m["film"]["peak_ok"] and not m["film"]["over_cap"]
    assert m["unheard"] and (tmp_path / "docs/metrics.json").is_file()


def test_banned_unsourced_and_unknown_are_flagged(tmp_path):
    vid = project(tmp_path, [["F-2"], ["F-3"], ["F-9"]])
    m = steps.write_metrics(tmp_path, vid, "-15.1", "-0.5")
    assert not m["facts"]["ok"]
    assert m["facts"]["banned"] == ["F-2", "F-3"] and m["facts"]["no_source"] == ["F-3"] and m["facts"]["unknown"] == ["F-9"]
    assert not m["film"]["peak_ok"]


def test_script_review_flags_a_story_that_spends_its_time_on_setup(tmp_path):
    (tmp_path / "docs").mkdir()
    (tmp_path / "tools").mkdir()
    (tmp_path / "docs/gates").mkdir()
    lines = [{"id": i, "tts": "a" * 22, "part": "setup"} for i in range(1, 9)] + [{"id": 9, "tts": "b" * 22, "part": "answer", "answers": ["Q1"]}]
    (tmp_path / "tools/script.json").write_text(json.dumps({"lines": lines}))
    (tmp_path / "docs/outline.json").write_text(json.dumps({"type": "explain", "core": "core", "questions": [{"id": "Q1", "q": "What is it"}, {"id": "Q2", "q": "How to do it"}]}))
    assert steps.step_script(tmp_path) == 0
    md = (tmp_path / "docs/gates/G1-script-lines.md").read_text(encoding="utf-8")
    assert "Q2" in md and "no line answers it directly" in md and "setup" in md and "too late" in md
    q = json.loads((tmp_path / "docs/gates/G1-questions.json").read_text())["questions"][0]
    assert q["recommend"] == "B"


def test_script_review_needs_the_outline(tmp_path):
    (tmp_path / "tools").mkdir()
    (tmp_path / "tools/script.json").write_text(json.dumps({"lines": [{"id": 1, "tts": "x"}]}))
    assert steps.step_script(tmp_path) == 1


def test_cost_view_compares_with_traditional_production(tmp_path):
    from backend.team import board

    class R:
        team = {"starter_vars": {"VDLC_REPO": str(REPO)}}
        s = {"run_wt": str(tmp_path)}

    (tmp_path / "project.json").write_text(json.dumps({"duration_cap_s": 120}))
    c = board.cost_view(R(), None, 30.0, 2400.0, 600.0)  # before the film exists: estimated from the length cap
    cfg = json.loads((REPO / "knowledge/cost.json").read_text(encoding="utf-8"))
    assert c["minutes"] == 2.0 and c["minutes_basis"].startswith("duration cap")
    assert c["spend"] == round(30.0 * cfg["credit_price"], 2)
    assert c["traditional"] == round(2.0 * cfg["traditional_per_minute"]) and c["saved"] == c["traditional"] - round(c["spend"])
    assert c["machine_s"] == 1800.0 and c["assumed"]
    d = board.cost_view(R(), {"film": {"duration_s": 63.0}}, None, 0.0, 0.0)  # credits not reported yet: no spend, no saving, still the baseline
    assert d["minutes_basis"] == "actual duration of the final film" and d["spend"] is None and d["saved"] is None and d["traditional"] is not None
