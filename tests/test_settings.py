import pytest

from backend.team import settings

CAT = {"styles": [{"id": "upbeat", "name": "Bright and upbeat", "sample": "x", "world": "brand-beat"}], "voices": [], "error": ""}


def test_check_keeps_only_what_was_set():
    assert settings.check(None, CAT) == {}
    assert settings.check({"style": "auto"}, CAT) == {}
    out = settings.check({"style": "upbeat", "aspect": "9:16", "duration_cap_s": 60, "narration": False, "voice_provider": "edge", "speaker": "zh_female_vv_uranus_bigtts", "ai_visuals": True}, CAT)
    assert out == {"style": "upbeat", "aspect": "9:16", "duration_cap_s": 60, "narration": False, "voice_provider": "edge", "speaker": "zh_female_vv_uranus_bigtts", "ai_visuals": True}


@pytest.mark.parametrize("bad", [
    {"style": "nope"}, {"aspect": "4:3"}, {"duration_cap_s": 5}, {"duration_cap_s": True}, {"duration_cap_s": 601},
    {"narration": "yes"}, {"voice_provider": "x"}, {"speaker": "a b;rm"}, "text",
])
def test_rejects(bad):
    with pytest.raises(settings.SettingsError):
        settings.check(bad, CAT)


def test_block_round_trips():
    import json
    b = settings.requirement_block({"style": "upbeat"})
    assert b.startswith("\n\n[Production settings]") and json.loads(b.split("]", 1)[1]) == {"style": "upbeat"}
    assert settings.requirement_block({}) == ""
