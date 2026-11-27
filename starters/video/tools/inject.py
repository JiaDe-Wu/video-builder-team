# -*- coding: utf-8 -*-
"""Write kit.js, the world tokens and the narration timeline into index.html between three pairs of markers (fetch is not allowed in a composition):
  /*KIT-BEGIN*/…/*KIT-END*/   <- kit.js in the kit directory named by project.json
  /*TOKENS-BEGIN*/…/*TOKENS-END*/ <- kit/worlds/<world>.json
  /*TL-BEGIN*/…/*TL-END*/     <- tools/timeline.json
Also sets data-duration to the full length of the timeline."""
import json, pathlib, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
P = json.loads((ROOT / "project.json").read_text())
kit = pathlib.Path(P["kit"])
html = (ROOT / "index.html").read_text(encoding="utf-8")
tl = json.loads((ROOT / "tools/timeline.json").read_text())
tokens = json.loads((kit / "worlds" / f"{P['world']}.json").read_text())


def put(name, payload):
    global html
    html, n = re.subn(rf"/\*{name}-BEGIN\*/.*?/\*{name}-END\*/", lambda m: f"/*{name}-BEGIN*/{payload}/*{name}-END*/", html, flags=re.S)
    assert n == 1, f"No {name} marker found in index.html"


put("KIT", "\n" + (kit / "kit.js").read_text(encoding="utf-8") + "\n")
put("TOKENS", json.dumps(tokens, ensure_ascii=False))
put("TL", json.dumps(tl, ensure_ascii=False))
dur = str(tl.get("duration", 60))
html = re.sub(r'data-duration="[\d.]+"', f'data-duration="{dur}"', html)
(ROOT / "index.html").write_text(html, encoding="utf-8")
print(f"Written: kit.js, world {P['world']}, timeline with {len(tl['lines'])} lines, total length {dur}s")
