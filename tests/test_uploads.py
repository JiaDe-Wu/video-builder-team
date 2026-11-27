import base64
import json

import pytest

from backend.team import uploads


def b64(b: bytes) -> str:
    return base64.b64encode(b).decode()


def test_check_and_save(tmp_path):
    items = uploads.check([
        {"kind": "doc", "name": "../../etc/评估 说明.md", "data": b64(b"# hi")},  # [ZH] a Chinese file name: unicode letters stay allowed
        {"kind": "logo", "name": "logo.png", "data": b64(b"\x89PNG")},
        {"kind": "link", "url": "https://example.com/a"},
    ])
    saved = uploads.save(items, tmp_path / "r1")
    assert [s["kind"] for s in saved] == ["doc", "logo", "link"]
    for s in saved[:2]:
        assert (tmp_path / "r1") in __import__("pathlib").Path(s["path"]).parents  # the path stays under the run directory
    assert json.loads((tmp_path / "r1/inputs.json").read_text())[2]["url"] == "https://example.com/a"
    block = uploads.requirement_block(saved)
    assert "[Materials from the user]" in block and "https://example.com/a" in block


@pytest.mark.parametrize("bad", [
    [{"kind": "doc", "name": "x.exe", "data": b64(b"a")}],
    [{"kind": "style", "name": "x.pdf", "data": b64(b"a")}],
    [{"kind": "link", "url": "file:///etc/passwd"}],
    [{"kind": "doc", "name": "x.md", "data": "!!!"}],
    [{"kind": "doc", "name": "x.md", "data": ""}],
    [{"kind": "other", "name": "x.md", "data": b64(b"a")}],
    [{"kind": "doc", "name": "x.md", "data": b64(b"a" * (uploads.MAX_BYTES + 1))}],
    [{"kind": "link", "url": "https://a.com"}] * 9,
])
def test_rejects(bad):
    with pytest.raises(uploads.UploadError):
        uploads.check(bad)


def test_none_is_empty():
    assert uploads.check(None) == [] and uploads.requirement_block([]) == ""
