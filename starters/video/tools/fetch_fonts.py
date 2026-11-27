# -*- coding: utf-8 -*-
"""Fetch, from Google Fonts, the subsets of the fonts named in the world tokens, limited to the characters index.html actually uses, into assets/fonts/, and generate the @font-face rules.
Re-run after changing on-screen text or narration. Inter is injected automatically by the HyperFrames compiler."""
import json, pathlib, re, time, urllib.parse, urllib.request
ROOT = pathlib.Path(__file__).resolve().parent.parent
P = json.loads((ROOT / "project.json").read_text())
tok = json.loads((pathlib.Path(P["kit"]) / "worlds" / f"{P['world']}.json").read_text())
OUT = ROOT / "assets" / "fonts"; OUT.mkdir(parents=True, exist_ok=True)
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
src = (ROOT / "index.html").read_text(encoding="utf-8")
# HyperFrames-native films: characters live in sub-compositions, on-screen text and narration subtitles, so the font subset must include them too
for extra in sorted((ROOT / "compositions").glob("*.html")) + [ROOT / "tools/content.json", ROOT / "tools/script.json", ROOT / "tools/timeline.json"]:
    if extra.is_file():
        src += "\n" + extra.read_text(encoding="utf-8", errors="ignore")
# The fixed list holds digits, Latin letters, ASCII punctuation and typographic quotes and dashes (English text). Mandarin narration only: ord(c) > 0x2E7F also collects the CJK characters used (Chinese font subsetting), and the full-width punctuation is kept for Mandarin text
text = "".join(dict.fromkeys(c for c in src if ord(c) > 0x2E7F)) + "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz？！，。：；、—·「」%+-./,:;!?'\"()[]&@#$_=<>*~…“”‘’–—·"


def get(req):
    for k in range(4):
        try:
            return urllib.request.urlopen(req, timeout=30).read()
        except OSError:
            if k == 3:
                raise
            time.sleep(2 + 3 * k)


faces = []
warm_list = []
for role, weights in tok.get("weights", {}).items():
    family = tok["fonts"].get(role)
    if not family or not weights or family == "Inter":
        continue
    for w in weights:
        fn = f"{family.lower().replace(' ', '-')}-{w}.woff2"
        url = "https://fonts.googleapis.com/css2?family=%s:wght@%d&text=%s" % (family.replace(" ", "+"), w, urllib.parse.quote(text))
        css = get(urllib.request.Request(url, headers={"User-Agent": UA})).decode()
        furl = re.search(r"url\((https://[^)]+)\)", css).group(1)
        data = get(urllib.request.Request(furl, headers={"User-Agent": UA}))
        (OUT / fn).write_bytes(data)
        warm_list.append((family, w))
        faces.append(f'@font-face {{ font-family: "{family}"; font-weight: {w}; src: url("assets/fonts/{fn}") format("woff2"); }}')
        print(f"  {fn}: {len(data) // 1024} KB")
html = re.sub(r"/\*FONTS-BEGIN\*/.*?/\*FONTS-END\*/", lambda m: "/*FONTS-BEGIN*/\n      " + "\n      ".join(faces) + "\n      /*FONTS-END*/", src, flags=re.S)
# "字" is a CJK sample glyph used to warm up the subset font (Mandarin text only; the Latin part "Aa 0" warms up English text)
warm = "".join(f'<span style="font-family:&quot;{f}&quot;;font-weight:{w}">字 Aa 0</span>' for f, w in warm_list)
html = re.sub(r"<!--WARM-BEGIN-->.*?<!--WARM-END-->", lambda m: "<!--WARM-BEGIN-->" + warm + "<!--WARM-END-->", html, flags=re.S)
(ROOT / "index.html").write_text(html, encoding="utf-8")
print(f"{len(text)} characters, {len(faces)} fonts")
