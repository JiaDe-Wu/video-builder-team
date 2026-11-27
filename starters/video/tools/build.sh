#!/usr/bin/env bash
# One-command build: narration -> inject kit/tokens/timeline -> fonts -> score -> loudness -> HyperFrames check -> probe measurements -> shot contract check -> render
#   QUALITY=draft (default, for send-back loops) | delivery
#   SKIP_TTS=1 skips narration (when the script lines did not change); SKIP_RENDER=1 checks only, no render; FORCE_RENDER=1 renders even if the contract check fails (for the 2.7 animatic)
set -e
cd "$(dirname "$0")/.."
PY=.venv/bin/python
[ -x "$PY" ] || PY=python3
KIT=$(python3 -c "import json;print(json.load(open('project.json'))['kit'])")
LUFS=$(python3 -c "import json;print(json.load(open('project.json')).get('loudness_lufs',-15))")

[ -n "$SKIP_TTS" ] || python3 tools/tts.py
python3 tools/inject.py
# Marks, on-screen text and version are written into index.html (tools/marks.json, tools/content.json; HyperFrames-native films read text with HF.text)
[ -f tools/inject_data.py ] && python3 tools/inject_data.py
python3 tools/fetch_fonts.py
if [ -f tools/sound.py ]; then
  # The sound engine kit/sfx (tools/sound.py is the cue sheet) masters the audio itself: loudness target and true-peak ceiling come from film.json, so no loudnorm pass (it would flatten the dynamics)
  $PY tools/make_sound.py
  ffmpeg -hide_banner -loglevel error -y -i assets/mix_raw.wav -ar 48000 -c:a pcm_s16le assets/mix.wav
else
  $PY tools/make_audio.py
  ffmpeg -hide_banner -loglevel error -y -i assets/mix_raw.wav -af "loudnorm=I=${LUFS}:TP=-1.5:LRA=11" -ar 48000 -c:a pcm_s16le assets/mix.wav
fi
rm -f assets/mix_raw.wav
npm run check
if [ -f spec/shots.json ]; then
  node "$KIT/../checks/measure.mjs" .
  node "$KIT/../checks/spec2checks.mjs" .
  if ! node "$KIT/../checks/bounce.mjs" .; then
    echo "✗ Shot contract check failed; the send-back notes are in build/bounces/"
    [ -n "$FORCE_RENDER" ] || exit 3
    echo "  FORCE_RENDER=1: rendering anyway (only for the animatic)"
  fi
fi
if [ -z "$SKIP_RENDER" ]; then
  mkdir -p renders
  OUT=renders/$(python3 -c "import json;print(json.load(open('meta.json'))['id'])")-${QUALITY:-draft}.mp4
  npm run render -- --quality ${QUALITY:-draft} -o "$OUT" --quiet
  # After AAC encoding the true peak is 0.3-1.2 dB higher (measured with kit/sfx); the check measures mix.wav, so measure the final film again here
  TP=$(ffmpeg -hide_banner -nostats -i "$OUT" -map '0:a:0?' -af ebur128=peak=true -f null - 2>&1 | awk '/True peak:/{f=1} f&&/Peak:/{print $2; exit}')
  if [ -n "$TP" ] && awk "BEGIN{exit !($TP > -1.0)}"; then
    echo "⚠ True peak of the film audio is ${TP} dBTP, above -1.0 (raised by AAC encoding): lower true_peak_max in film.json by another 1 dB and remix"
  fi
  echo "✅ $OUT"
fi
