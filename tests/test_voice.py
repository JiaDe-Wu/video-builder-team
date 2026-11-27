"""Voiceover service: the choice between Amazon Polly (default) and edge-tts, and Polly synthesis (generative engine, neural fallback)."""
import io
import json
import sys
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parents[1]  # the repository root: tools/, knowledge/ and kit/ sit next to tests/
sys.path.insert(0, str(REPO / "tools"))
sys.path.insert(0, str(REPO / "starters/video/tools"))
steps = pytest.importorskip("steps")
polly_tts = pytest.importorskip("polly_tts")


class FakePolly:
    def __init__(self, data=b"ID3audio", no_generative=False):
        self.data, self.calls, self.no_generative = data, [], no_generative

    def synthesize_speech(self, **kw):
        self.calls.append(kw)
        if self.no_generative and kw["Engine"] == "generative":
            raise RuntimeError("ValidationException: This voice does not support the selected engine: generative")
        return {"AudioStream": io.BytesIO(self.data)}


def test_polly_gets_ssml_with_the_speed_and_escaped_text(tmp_path):
    c = FakePolly()
    out = tmp_path / "a.mp3"
    polly_tts.synth('A & B <measure it>', "Zhiyu", out, rate=-20, client=c)
    kw = c.calls[0]
    assert kw["TextType"] == "ssml" and kw["VoiceId"] == "Zhiyu" and kw["Engine"] == "generative" and kw["LanguageCode"] == "cmn-CN" and kw["OutputFormat"] == "mp3"
    assert kw["Text"] == '<speak><prosody rate="80%">A &amp; B &lt;measure it&gt;</prosody></speak>'
    assert out.read_bytes() == b"ID3audio"
    polly_tts.synth("x", None, out, rate=500, client=c)  # no voice: Matthew; the speed stays inside Polly's range
    assert c.calls[1]["VoiceId"] == "Matthew" and c.calls[1]["LanguageCode"] == "en-US" and 'rate="200%"' in c.calls[1]["Text"]
    with pytest.raises(RuntimeError):
        polly_tts.synth("x", "Zhiyu", out, client=FakePolly(b""))


def test_a_voice_without_the_generative_engine_falls_back_to_long_form_then_neural(tmp_path):
    c = FakePolly(no_generative=True)
    polly_tts.synth("Hello.", "Gregory", tmp_path / "a.mp3", client=c)
    assert [k["Engine"] for k in c.calls] == ["generative", "long-form"] and c.calls[0]["Text"] == c.calls[1]["Text"]

    class NeuralOnly(FakePolly):
        def synthesize_speech(self, **kw):
            self.calls.append(kw)
            if kw["Engine"] != "neural":
                raise RuntimeError("ValidationException: This voice does not support the selected engine")
            return {"AudioStream": io.BytesIO(self.data)}
    c = NeuralOnly()
    polly_tts.synth("Hello.", "Kendra", tmp_path / "a.mp3", client=c)
    assert [k["Engine"] for k in c.calls] == ["generative", "long-form", "neural"]
    assert (tmp_path / "a.mp3").read_bytes() == b"ID3audio"

    class Broken(FakePolly):
        def synthesize_speech(self, **kw):
            raise RuntimeError("AccessDeniedException: not authorized to perform polly:SynthesizeSpeech")
    with pytest.raises(RuntimeError, match="AccessDenied"):  # any other error is not hidden by a retry
        polly_tts.synth("Hello.", "Matthew", tmp_path / "b.mp3", client=Broken())


def test_polly_region_follows_the_aws_environment(monkeypatch):
    monkeypatch.delenv("AWS_REGION", raising=False)
    monkeypatch.delenv("AWS_DEFAULT_REGION", raising=False)
    assert polly_tts.region_of() == "us-east-1"
    monkeypatch.setenv("AWS_DEFAULT_REGION", "us-west-2")
    assert polly_tts.region_of() == "us-west-2" and polly_tts.region_of("eu-west-1") == "eu-west-1"


def make(tmp_path, settings):
    for d in ("docs", "tools"):
        (tmp_path / d).mkdir(parents=True, exist_ok=True)
    (tmp_path / "README.md").write_text(f"# t\n\n## Request\nMake a film\n\n[Production settings]{json.dumps(settings, ensure_ascii=False)}\n", encoding="utf-8")
    (tmp_path / "project.json").write_text(json.dumps({"world": "cinematic-story"}))
    return tmp_path


def voice_of(proj):
    return json.loads((proj / "project.json").read_text()).get("voice")


def test_the_default_narration_service_is_polly(tmp_path):
    proj = make(tmp_path, {"style": "heartfelt"})
    steps.apply_settings(proj, REPO)
    assert voice_of(proj) == {"provider": "polly", "speaker": "Ruth", "rate": -3}  # the heartfelt style's English voice and pace
    assert "Amazon Polly" in (proj / "docs/style.md").read_text(encoding="utf-8") and "no tone instructions" in (proj / "docs/style.md").read_text(encoding="utf-8")
    proj = make(tmp_path / "plain", {})
    steps.apply_settings(proj, REPO)
    assert voice_of(proj) == {"provider": "polly", "speaker": "Matthew"}


def test_a_speaker_of_another_service_is_replaced_by_that_service_default(tmp_path):
    proj = make(tmp_path / "b", {"voice_provider": "edge", "speaker": "zh_female_vv_uranus_bigtts"})  # a Volc voice asked of edge
    steps.apply_settings(proj, REPO)
    assert voice_of(proj) == {"provider": "edge", "speaker": "en-US-AndrewNeural"}
    proj = make(tmp_path / "c", {"voice_provider": "edge", "speaker": "en-US-AriaNeural"})
    steps.apply_settings(proj, REPO)
    assert voice_of(proj)["speaker"] == "en-US-AriaNeural"


def test_no_narration_means_no_voice(tmp_path):
    proj = make(tmp_path, {"narration": False})
    steps.apply_settings(proj, REPO)
    assert voice_of(proj) is None


def test_the_machine_default_from_setup_is_used_when_the_form_does_not_say(tmp_path):
    repo = tmp_path / "repo"
    (repo / "knowledge").mkdir(parents=True)
    (repo / "knowledge/styles.json").write_text((REPO / "knowledge/styles.json").read_text(encoding="utf-8"), encoding="utf-8")
    (repo / "knowledge/voice-default.json").write_text('{"provider": "edge"}')
    proj = make(tmp_path / "p", {})
    steps.apply_settings(proj, repo)
    assert voice_of(proj) == {"provider": "edge", "speaker": "en-US-AndrewNeural"}


def test_the_form_can_choose_both_services():
    from backend.team import settings
    cat = settings.load(REPO / "knowledge/styles.json")
    assert [p["id"] for p in cat["providers"]] == ["polly", "edge"]
    assert all(p["egress"] and p["needs"] and p["voices"] for p in cat["providers"])
    assert settings.check({"voice_provider": "polly", "speaker": "Joanna"}, cat) == {"voice_provider": "polly", "speaker": "Joanna"}
    with pytest.raises(settings.SettingsError):
        settings.check({"voice_provider": "say"}, cat)
    assert [p["id"] for p in settings.public(cat)["providers"]] == ["polly", "edge"]
