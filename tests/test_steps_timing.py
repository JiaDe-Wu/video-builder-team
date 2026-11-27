"""Film timing for a film without narration: every scene lasts its own `dur`, one after the other."""

import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load_steps():
    spec = importlib.util.spec_from_file_location("vb_steps", ROOT / "tools" / "steps.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_scenes_without_narration_follow_each_other_by_their_own_duration(tmp_path):
    proj = tmp_path / "film"
    (proj / "docs").mkdir(parents=True)
    (proj / "tools").mkdir()
    (proj / "project.json").write_text(json.dumps({"title": "t", "world": "cinematic-story", "kit": str(ROOT / "kit"),
                                                   "assets": str(ROOT / "assets"), "size": [1920, 1080], "narration": False}))
    scenes = [{"id": "open", "lane": "a", "lines": [], "dur": 2.0}, {"id": "pull", "lane": "a", "lines": [], "dur": 3.0},
              {"id": "stop", "lane": "b", "lines": [], "dur": 3.0}, {"id": "end", "lane": "b", "lines": [], "dur": 3.7}]
    (proj / "docs" / "scenes.json").write_text(json.dumps(scenes))
    (proj / "tools" / "script.json").write_text(json.dumps({"lines": [], "tail_s": 0}))
    steps = load_steps()
    assert steps.step_skeleton(proj) == 0
    marks = {m["name"]: m["t"] for m in json.loads((proj / "tools" / "marks.json").read_text())["marks"]}
    assert (marks["open"], marks["pull"], marks["stop"], marks["end"]) == (0, 2.0, 5.0, 8.0)
    assert marks["end-end"] == 11.7
