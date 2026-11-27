# Ported from elvarofficial/teardown sfx/__init__.py @ a91262ac1109051e014662d42ecb0b7bc1f113b1
#   https://github.com/elvarofficial/teardown (from whaleyxbt/claude-motion sfx/__init__.py @ e627941)
# MIT License. Copyright (c) 2026 elvarofficial; Copyright (c) 2026 whaleyxbt. Full text: kit/sfx/LICENSE
"""Sound design for Video-DLC films: synthesized accents, the CC0 library in assets/sfx, beds, mastering. 48 kHz stereo.

    PYTHONPATH=<video-dlc>/kit python3 -m sfx tools/sound.py      render a cue sheet (from the project folder)
    PYTHONPATH=<video-dlc>/kit python3 -m sfx --list              list the sound generators
    PYTHONPATH=<video-dlc>/kit python3 -m sfx --library [cat]     list the library sounds

A cue sheet is a .py file with score(mix, tl); tl carries the anchors (tl.S/E/D lines, tl.M marks, tl.B bar.beat).
"""

from .mix import Mix
from .synth import SR
from .timeline import Timeline, bar_beat

__all__ = ["Mix", "SR", "Timeline", "bar_beat"]
