"""The board's picture previews and the sample library: final films and still frames grouped by stage, review contact sheets listed too, a poster frame for the final film; the sample library serves only files registered in its list."""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from backend.team import samples
from teamkit import mod

board = mod("board")  # the app's own module (the one the tests' sandbox stand-in is set on): its poster runs ffmpeg there


def test_media_are_grouped_by_stage_and_review_sheets_are_listed(tmp_path):
    for rel in ("renders/a-draft.mp4", "renders/a-delivery.mp4", "renders/a-delivery_sheets/marks-1.jpg",
                "docs/sheets/1.2-sample.jpg", "docs/sheets/2.6-contact-sheet.jpg", "docs/sheets/cuts-1.jpg",
                "build/frames/f01.png", "assets/gen/keys/C01.jpg", "build/sheet/contact.jpg"):
        (tmp_path / rel).parent.mkdir(parents=True, exist_ok=True)
        (tmp_path / rel).write_bytes(b"x")
    stages = {m["path"]: m["stage"] for m in board.media_list(tmp_path)}
    assert stages == {"renders/a-draft.mp4": "Animatic", "renders/a-delivery.mp4": "Final film", "renders/a-delivery_sheets/marks-1.jpg": "Review",
                      "docs/sheets/1.2-sample.jpg": "Directions", "docs/sheets/2.6-contact-sheet.jpg": "Storyboard", "docs/sheets/cuts-1.jpg": "Review",
                      "build/frames/f01.png": "Key frames", "assets/gen/keys/C01.jpg": "Key frames", "build/sheet/contact.jpg": "Contact sheet"}
    assert board.media_file(tmp_path, "renders/a-delivery_sheets/marks-1.jpg")[1] == "image/jpeg"
    for bad in ("renders/a-delivery_sheets/../../docs/x.jpg", "renders/x/y/z.jpg", "assets/gen/clips/c.mp4"):
        assert board.media_file(tmp_path, bad) is None


@pytest.mark.skipif(not shutil.which(board.FFMPEG) and not Path(board.FFMPEG).exists(), reason="no ffmpeg")
def test_a_cut_gets_a_poster_frame_cached_until_it_is_written_again(tmp_path):
    (tmp_path / "renders").mkdir()
    cut = tmp_path / "renders" / "x-draft.mp4"
    subprocess.run([board.FFMPEG, "-v", "error", "-f", "lavfi", "-i", "testsrc=size=320x180:rate=10:duration=3",
                    "-pix_fmt", "yuv420p", str(cut)], check=True)
    first = board.poster_file(tmp_path, "renders/x-draft.mp4")
    assert first is not None and first.stat().st_size > 0 and first.parent == tmp_path / "build" / "posters"
    assert board.poster_file(tmp_path, "renders/x-draft.mp4") == first
    assert board.poster_file(tmp_path, "docs/sheets/x.jpg") is None and board.poster_file(tmp_path, "../x.mp4") is None


def write_samples(tmp_path: Path) -> Path:
    film = tmp_path / "film-a"
    (film / "renders").mkdir(parents=True)
    (film / "renders" / "a.mp4").write_bytes(b"v")
    (tmp_path / "prev").mkdir()
    (tmp_path / "prev" / "film-a.jpg").write_bytes(b"\xff\xd8")
    (tmp_path / "prev" / "film-a-0.jpg").write_bytes(b"\xff\xd8")
    (tmp_path / "secret.mp4").write_bytes(b"s")
    p = tmp_path / "samples.json"
    p.write_text(json.dumps({"root": str(tmp_path), "samples": [
        {"id": "film-a", "n": 1, "title": "A", "form": "ui-walkthrough", "duration_s": 3.0, "status": "sample",
         "video": "film-a/renders/a.mp4", "poster": "prev/film-a.jpg", "stills": ["prev/film-a-0.jpg"]},
        {"id": "evil", "n": 2, "title": "B", "video": "../outside.mp4", "poster": "/etc/hosts", "stills": []}]}, ensure_ascii=False))
    return p


def test_the_sample_library_lists_without_paths_and_serves_only_its_own_files(tmp_path):
    data = samples.load(write_samples(tmp_path))
    rows = samples.public(data)
    assert [r["id"] for r in rows] == ["film-a", "evil"] and rows[0]["stills"] == 1 and rows[0]["poster"] is True
    assert all("video" not in r for r in rows)
    assert samples.file(data, "film-a", "video") == ((tmp_path / "film-a/renders/a.mp4").resolve(), "video/mp4")
    assert samples.file(data, "film-a", "poster")[1] == "image/jpeg"
    assert samples.file(data, "film-a", "still", "0")[0].name == "film-a-0.jpg"
    for args in (("film-a", "still", "5"), ("film-a", "still", "x"), ("film-a", "nope"), ("evil", "video"), ("evil", "poster"), ("nobody", "video")):
        assert samples.file(data, *args) is None


def test_no_sample_list_is_an_empty_library_with_the_reason(tmp_path):
    assert samples.load(None)["error"] and samples.load(tmp_path / "none.json")["samples"] == []
    (tmp_path / "bad.json").write_text("{")
    assert "cannot read the sample list" in samples.load(tmp_path / "bad.json")["error"]


def test_a_role_s_unmerged_sheets_show_with_its_name_and_only_from_its_own_folders(tmp_path):
    from types import SimpleNamespace
    wt = tmp_path / "wt-boards"
    (wt / "docs" / "sheets").mkdir(parents=True)
    (wt / "docs" / "sheets" / "2.6-contact-sheet.jpg").write_bytes(b"\xff\xd8")
    (wt / "renders").mkdir()
    (wt / "renders" / "x.mp4").write_bytes(b"v")  # shared with the run branch: not listed again
    lanes = {"boards": {"status": "failed", "worktree": str(wt)}, "music": {"status": "merged", "worktree": str(tmp_path / "wt-music")},
             "edit": {"status": "waiting", "worktree": None}}
    run = SimpleNamespace(order=list(lanes), lane=lambda k: lanes[k], title=lambda k: {"boards": "Storyboard stills"}.get(k, k))
    items = board.lane_media(run)
    assert [(m["path"], m["role"], m["stage"]) for m in items] == [("docs/sheets/2.6-contact-sheet.jpg", "boards", "Storyboard")]
    assert "Storyboard stills, not merged yet" in items[0]["label"]
