# -*- coding: utf-8 -*-
"""
Volcano Engine Doubao speech synthesis 2.0 (seed-tts-2.0), one-way streaming HTTP call.
The key is read from ~/.volc_tts_env (VOLC_TTS_API_KEY=<36-character UUID>, mode 600) and is never written into the code.

  python tools/volc_tts.py <speaker> <out.mp3> "<text>" [speech_rate] [additions-json]
"""
import base64, json, pathlib, sys, uuid
import urllib.request

URL = "https://openspeech.bytedance.com/api/v3/tts/unidirectional"


def key():
    for ln in (pathlib.Path.home() / ".volc_tts_env").read_text().splitlines():
        if ln.startswith("VOLC_TTS_API_KEY="):
            return ln.split("=", 1)[1].strip()
    raise SystemExit("No VOLC_TTS_API_KEY in ~/.volc_tts_env")


def synth(text, speaker, out, speech_rate=0, additions=None, resource="seed-tts-2.0"):
    req = {"text": text, "speaker": speaker,
           "audio_params": {"format": "mp3", "sample_rate": 24000, "speech_rate": speech_rate}}
    if additions:
        req["additions"] = additions if isinstance(additions, str) else json.dumps(additions, ensure_ascii=False)
    body = json.dumps({"req_params": req}, ensure_ascii=False).encode()
    r = urllib.request.Request(URL, data=body, method="POST", headers={
        "X-Api-Key": key(), "X-Api-Resource-Id": resource, "X-Api-Request-Id": str(uuid.uuid4()),
        "Content-Type": "application/json"})
    audio, last = bytearray(), None
    with urllib.request.urlopen(r, timeout=60) as resp:
        for raw in resp:
            raw = raw.strip()
            if not raw:
                continue
            msg = json.loads(raw)
            last = msg
            if msg.get("data"):
                audio += base64.b64decode(msg["data"])
            if msg.get("code") not in (0, 20000000, None):
                raise SystemExit(f"TTS failed: code={msg.get('code')} message={msg.get('message')}")
    if not audio:
        raise SystemExit(f"No audio received: {last}")
    pathlib.Path(out).write_bytes(audio)
    return len(audio)


if __name__ == "__main__":
    a = sys.argv[1:]
    n = synth(a[2], a[0], a[1], int(a[3]) if len(a) > 3 else 0, a[4] if len(a) > 4 else None)
    print(f"{a[1]}  {n // 1024} KB")
