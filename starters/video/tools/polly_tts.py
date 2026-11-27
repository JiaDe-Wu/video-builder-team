# -*- coding: utf-8 -*-
"""
Synthesize one narration line with Amazon Polly (the default voiceover service). Credentials come from the default AWS chain (environment variables / ~/.aws / SSO / role); no key is stored in the code or the repository.

  python tools/polly_tts.py <voice> <out.mp3> "<text>" [rate] [region]
  Voice: an Amazon Polly neural voice name: English (Matthew, Joanna, Ruth, Stephen, Kendra; en-GB: Amy, Brian, Arthur) or Zhiyu (Mandarin narration only, optional). Default Matthew. Region: AWS_REGION / AWS_DEFAULT_REGION, default us-east-1.
  rate: same as Volcano, 0 is normal speed, +20 is 20% faster, -20 is 20% slower (converted to the SSML prosody rate).
  Tone instructions (acts / ctx in script.json) are not supported by Polly and are ignored: tone is carried by punctuation and gap.
  Engine: generative first, then long-form, then neural, whichever the voice and region offer first (checked 2026-11-27 in us-east-1:
  generative for Matthew, Ruth, Stephen, Joanna, Danielle; long-form for Gregory, Patrick, Danielle, Ruth; SSML prosody rate works on both).
"""
import os
import sys
from xml.sax.saxutils import escape

DEFAULT_VOICE = "Matthew"   # English (US) neural voice
LANGUAGE = {"Zhiyu": "cmn-CN", "Amy": "en-GB", "Brian": "en-GB", "Arthur": "en-GB", "Emma": "en-GB"}  # a voice not listed speaks en-US; the code is only needed for a voice that speaks more than one language
DEFAULT_REGION = "us-east-1"
ENGINES = ("generative", "long-form", "neural")  # most natural first; long-form voices (Gregory, Patrick, Danielle) are built for narration, us-east-1 only


def region_of(region=None):
    return region or os.environ.get("AWS_REGION") or os.environ.get("AWS_DEFAULT_REGION") or DEFAULT_REGION


def ssml_of(text, rate=0):
    pct = max(20, min(200, 100 + int(rate or 0)))
    return f'<speak><prosody rate="{pct}%">{escape(text)}</prosody></speak>'


def synth(text, voice, out, rate=0, region=None, client=None):
    """text -> mp3 file `out`. `client` is for tests (a stand-in for boto3's polly client)."""
    if client is None:
        import boto3
        client = boto3.client("polly", region_name=region_of(region))
    args = dict(Text=ssml_of(text, rate), TextType="ssml", OutputFormat="mp3", VoiceId=voice or DEFAULT_VOICE,
                SampleRate="24000", LanguageCode=LANGUAGE.get(voice or DEFAULT_VOICE, "en-US"))
    for engine in ENGINES:
        try:
            r = client.synthesize_speech(Engine=engine, **args)
            break
        except Exception as exc:  # the voice or region lacks this engine (ValidationException / EngineNotSupportedException)
            if engine == ENGINES[-1] or not any(k in f"{type(exc).__name__} {exc}" for k in ("Engine", "engine", "Validation")):
                raise
    data = r["AudioStream"].read()
    if not data:
        raise RuntimeError("Polly returned no audio")
    with open(out, "wb") as f:
        f.write(data)


if __name__ == "__main__":
    synth(sys.argv[3], sys.argv[1], sys.argv[2], int(sys.argv[4]) if len(sys.argv) > 4 else 0, sys.argv[5] if len(sys.argv) > 5 else None)
