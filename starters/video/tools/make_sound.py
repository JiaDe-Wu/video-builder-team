# -*- coding: utf-8 -*-
"""
Run this film's sound cue sheet (default tools/sound.py) with the app's kit/sfx (path taken from "kit" in project.json).

  python3 tools/make_sound.py                  -> the files named by OUT and CUES in sound.py (the template uses assets/mix_raw.wav, build/cues.json)
  python3 tools/make_sound.py tools/x.py       use a different cue sheet
  python3 tools/make_sound.py --stems          also write each bus (music / amb / sfx / voice)
  Other arguments are the same as `python3 -m sfx --help` (--lufs, --ceiling, --stem, --out, --library, --list)

build.sh calls tools/make_audio.py. To use kit/sfx for the whole film's sound, replace the contents of make_audio.py with the two lines below:
  import pathlib, runpy
  runpy.run_path(str(pathlib.Path(__file__).with_name("make_sound.py")), run_name="__main__")
"""
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
kit = json.loads((ROOT / "project.json").read_text(encoding="utf-8"))["kit"]
sys.path.insert(0, str(kit))
from sfx.__main__ import main  # noqa: E402

args = sys.argv[1:]
if not args or args[0].startswith("-"):
    args = [str(HERE / "sound.py")] + args
sys.argv = [sys.argv[0], args[0], "--project", str(ROOT)] + args[1:]
main()
