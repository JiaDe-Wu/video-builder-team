# -*- coding: utf-8 -*-
"""
Video-DLC asset library tool: ingest, automatic checks, contact sheets, acceptance status, copy into a project.
Register: assets/manifest.json. Large files are not copied into git: the register records the absolute path of the source file and its sha256, and the file is copied into the project when used.
Files that live under assets/ (such as the CC0 sound effects in assets/sfx/) are recorded with a path relative to assets/, so they work wherever the repository is moved.

  python3 tools/assets.py ingest <file> --id ID --type T --worlds a,b --license NAME [--url U] [--concept word,word] [--note ...]
  python3 tools/assets.py check [--type T]                   run the automatic checks on all assets (or one type); results are written back to the manifest's checks field
  python3 tools/assets.py sheet <world> [--type T]           make an acceptance contact sheet assets/previews/<world>-<type>.png (with asset IDs)
  python3 tools/assets.py accept|reject|deprecate <ID...> --by NAME [--note ...]   human acceptance (for people only)
  python3 tools/assets.py use <project dir> <ID...>          copy into the project's assets/lib/ and write them into the preload area of index.html
  python3 tools/assets.py list [--world W] [--type T] [--status S]

Status is only draft / accepted / deprecated; reject is recorded as deprecated with a reason (the reason is also appended to knowledge/judgments/asset-rejections.md).
"""
import argparse
import datetime as dt
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MAN = ROOT / "assets/manifest.json"
ALLOWED = {"internal-generated", "CC0", "MIT", "ISC", "Apache-2.0", "OFL", "Mixkit-Free", "Pixabay", "CC-BY", "AWS-Architecture-Icons"}
TODAY = dt.date.today().isoformat()


def load():
    if MAN.exists():
        return json.loads(MAN.read_text())
    return {"version": 1, "assets": []}


def save(m):
    m["assets"].sort(key=lambda a: a["id"])
    m["updated"] = TODAY
    MAN.parent.mkdir(parents=True, exist_ok=True)
    MAN.write_text(json.dumps(m, ensure_ascii=False, indent=1))


def fpath(a):
    """Path of the asset file: an absolute path is used as is, a relative path is relative to assets/"""
    f = Path(a["file"])
    return f if f.is_absolute() else MAN.parent / f


def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()[:16]


def upsert(m, rec):
    idx = {a["id"]: i for i, a in enumerate(m["assets"])}
    old = m["assets"][idx[rec["id"]]] if rec["id"] in idx else None
    if old:
        for k in ("status", "review", "notes_human"):          # decisions made by a person are not overwritten by re-ingesting
            if k in old:
                rec[k] = old[k]
        m["assets"][idx[rec["id"]]] = rec
    else:
        rec.setdefault("status", "draft")
        m["assets"].append(rec)


# ---------------------------------------------------------------- general ingest
def ingest(a):
    f = Path(a.file).resolve()
    m = load()
    rel = f.relative_to(MAN.parent.resolve()) if f.is_relative_to(MAN.parent.resolve()) else None
    rec = {"id": a.id, "type": a.type, "worlds": [w for w in a.worlds.split(",") if w], "file": str(rel or f), "sha256": sha(f),
           "source": a.source or "", "license": {"name": a.license, "url": a.url, "attribution": a.attribution, "downloaded": TODAY},
           "tags": json.loads(a.tags) if a.tags else {}, "concept": [c for c in (a.concept or "").split(",") if c], "animatable": [],
           "notes_auto": a.note or ""}
    if f.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp"):
        from PIL import Image
        rec["size"] = list(Image.open(f).size)
    upsert(m, rec)
    save(m)
    print(f"ingest: {a.id}")


# ---------------------------------------------------------------- automatic checks
def check_one(a):
    out = []
    f = fpath(a)
    if not f.exists():
        return [("file", False, "file does not exist")]
    out.append(("hash", sha(f) == a.get("sha256"), "hash matches" if sha(f) == a.get("sha256") else "file changed, re-ingest needed"))
    lic = (a.get("license") or {}).get("name")
    out.append(("license", lic in ALLOWED, f"license {lic}" + ("" if lic in ALLOWED else " (not on the allowed list)")))
    if lic == "CC-BY":
        out.append(("attribution", bool((a.get("license") or {}).get("attribution")), "CC BY needs an attribution text"))
    if a["type"] in ("character", "background", "logo", "icon"):
        from PIL import Image
        im = Image.open(f)
        w, h = im.size
        if a["type"] == "background":
            out.append(("resolution", w >= 1280, f"{w}×{h}" + (" (below 1280, usable only as a blurred background)" if w < 1920 else "")))
        if a["type"] == "character":
            out.append(("alpha", im.mode == "RGBA", "transparent background" if im.mode == "RGBA" else "not a transparent background"))
            out.append(("height", h >= 1000, f"height {h}px"))
    if f.suffix.lower() == ".svg":
        s = f.read_text(errors="ignore")
        out.append(("svg-viewbox", "viewBox" in s, "has viewBox" if "viewBox" in s else "missing viewBox"))
        out.append(("svg-clean", not re.search(r"<script|href=\"http|xlink:href=\"http|<image", s), "no script, no external links, no embedded bitmaps"))
    if a["type"] in ("music", "sfx"):
        import subprocess
        r = subprocess.run(["sh", "-c", f'ffmpeg -hide_banner -nostats -i "{f}" -af ebur128=peak=true -f null - 2>&1 | tail -14'], capture_output=True, text=True).stdout
        I = re.search(r"I:\s+(-?[\d.]+) LUFS", r)
        P = re.search(r"Peak:\s+(-?[\d.]+) dBFS", r)
        if I:
            a.setdefault("tags", {})["lufs"] = float(I.group(1))
        if P:
            out.append(("clip", float(P.group(1)) < 0.0, f"true peak {P.group(1)} dBFS"))
    return out


def check(_a):
    m = load()
    bad = 0
    for a in m["assets"]:
        if getattr(_a, "type", None) and a["type"] != _a.type:
            continue
        res = check_one(a)
        a["checks"] = {k: {"ok": ok, "msg": msg} for k, ok, msg in res}
        a["checks_ok"] = all(ok for _, ok, _ in res)
        bad += 0 if a["checks_ok"] else 1
    save(m)
    by = {}
    for a in m["assets"]:
        if getattr(_a, "type", None) and a["type"] != _a.type:
            continue
        by.setdefault((a["type"], a["status"]), 0)
        by[(a["type"], a["status"])] += 1
    print(f"check: {sum(v for v in by.values())} entries, {bad} failed the automatic checks")
    for (t, s), n in sorted(by.items()):
        print(f"  {t:<10} {s:<10} {n}")


# ---------------------------------------------------------------- contact sheets
def sheet_people(a, m, font):
    """Characters by person: the three expressions of one person side by side in one cell, marked with whether the pose differs, gender and company"""
    from PIL import Image, ImageDraw
    people = {}
    for x in m["assets"]:
        if x["type"] == "character" and a.world in x.get("worlds", []):
            people.setdefault(x["tags"]["person"], {})[x["tags"]["expression"]] = x
    keys = sorted(people, key=lambda k: (not people[k]["normal"]["tags"]["expr_pose_distinct"], k))
    if a.distinct:
        keys = [k for k in keys if people[k]["normal"]["tags"]["expr_pose_distinct"]]
    cw, ch, cols, per = 300, 230, 8, 48
    out = []
    for pi in range(0, len(keys), per):
        page = keys[pi:pi + per]
        rows = (len(page) + cols - 1) // cols
        s = Image.new("RGB", (cols * cw, rows * (ch + 44)), (24, 26, 30))
        d = ImageDraw.Draw(s)
        for k, pid in enumerate(page):
            X, Y = (k % cols) * cw, (k // cols) * (ch + 44)
            cell = Image.new("RGBA", (cw - 8, ch - 8), (226, 222, 214, 255))
            for j, e in enumerate(("normal", "happy", "angry")):
                im = Image.open(fpath(people[pid][e])).convert("RGBA")
                im.thumbnail(((cw - 8) // 3, ch - 8))
                cell.alpha_composite(im, (j * ((cw - 8) // 3) + ((cw - 8) // 3 - im.width) // 2, cell.height - im.height))
            s.paste(cell.convert("RGB"), (X + 4, Y + 4))
            t = people[pid]["normal"]["tags"]
            d.text((X + 6, Y + ch + 2), pid[:28], fill=(255, 220, 120), font=font)
            d.text((X + 6, Y + ch + 22), f"{people[pid]['normal']['status']} {'✓ pose differs' if t['expr_pose_distinct'] else '· same pose'} {t.get('gender') or ''} {t.get('company') or ''}", fill=(190, 196, 206), font=font)
        p = ROOT / f"assets/previews/{a.world}-people{'-distinct' if a.distinct else ''}-{pi // per + 1}.png"
        p.parent.mkdir(parents=True, exist_ok=True)
        s.save(p)
        out.append(p)
    print("sheet: " + ", ".join(str(p.relative_to(ROOT)) for p in out))


LABEL_FONTS = ["/System/Library/Fonts/PingFang.ttc",  # CJK-capable macOS font, kept for Mandarin labels; labels are Latin now (Latin text renders in it too)
               "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
               "/usr/share/fonts/dejavu/DejaVuSans.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"]


def _label_font(ImageFont, size):
    """First available font from LABEL_FONTS (macOS, then Linux); falls back to Pillow's default."""
    for f in LABEL_FONTS:
        try:
            return ImageFont.truetype(f, size)
        except Exception:
            continue
    return ImageFont.load_default()


def sheet(a):
    from PIL import Image, ImageDraw, ImageFont
    m = load()
    if a.type == "people":
        font = _label_font(ImageFont, 18)
        return sheet_people(a, m, font)
    items = [x for x in m["assets"] if a.world in x.get("worlds", []) and (not a.type or x["type"] == a.type) and x["type"] in ("character", "background", "logo", "icon")]
    if a.type == "character" and a.expr:
        items = [x for x in items if x["tags"].get("expression") == a.expr]
    if not items:
        print("no assets to put on a contact sheet")
        return
    font = _label_font(ImageFont, 18)
    cw, ch = (200, 350) if items[0]["type"] == "character" else (400, 229) if items[0]["type"] == "background" else (180, 180)
    cols = max(1, min(10, 2400 // cw))
    pages = [items[i:i + cols * 6] for i in range(0, len(items), cols * 6)]
    out = []
    for pi, page in enumerate(pages):
        rows = (len(page) + cols - 1) // cols
        s = Image.new("RGB", (cols * cw, rows * (ch + 44)), (24, 26, 30))
        d = ImageDraw.Draw(s)
        for k, x in enumerate(page):
            im = Image.open(fpath(x)).convert("RGBA")
            im.thumbnail((cw - 8, ch - 8))
            cell = Image.new("RGBA", (cw - 8, ch - 8), (226, 222, 214, 255) if x["type"] != "background" else (0, 0, 0, 255))
            cell.alpha_composite(im, ((cell.width - im.width) // 2, cell.height - im.height))
            X, Y = (k % cols) * cw, (k // cols) * (ch + 44)
            s.paste(cell.convert("RGB"), (X + 4, Y + 4))
            tag = x["tags"]
            label = x["id"].replace("char.lib.", "").replace("bg.lib.", "")
            mark = "" if x["type"] != "character" else (" ✓ pose differs" if tag.get("expr_pose_distinct") else " · same pose")
            d.text((X + 6, Y + ch + 2), label[:30], fill=(255, 220, 120), font=font)
            d.text((X + 6, Y + ch + 22), f"{x['status']}{mark} {tag.get('gender') or ''} {tag.get('company') or ''}", fill=(190, 196, 206), font=font)
        p = ROOT / f"assets/previews/{a.world}-{a.type or 'all'}{'-' + a.expr if a.expr else ''}-{pi + 1}.png"
        p.parent.mkdir(parents=True, exist_ok=True)
        s.save(p)
        out.append(p)
    print("sheet: " + ", ".join(str(p.relative_to(ROOT)) for p in out))


# ---------------------------------------------------------------- acceptance status (for people)
def set_status(a, status):
    m = load()
    ids = set(a.ids)
    for x in m["assets"]:
        if x["id"] in ids or any(x["id"].startswith(i.rstrip("*")) for i in ids if i.endswith("*")):
            x["status"] = status
            x["review"] = {"by": a.by, "at": TODAY, "note": a.note or ""}
            if a.cmd == "reject":
                j = ROOT / "knowledge/judgments/asset-rejections.md"
                j.parent.mkdir(parents=True, exist_ok=True)
                with open(j, "a", encoding="utf-8") as fh:
                    fh.write(f"- {TODAY} {a.by} rejected `{x['id']}`: {a.note or '(no reason given)'}\n")
    save(m)
    print(f"{a.cmd}: {len(ids)} ID pattern(s)")


# ---------------------------------------------------------------- copy into a project
def use(a):
    m = {x["id"]: x for x in load()["assets"]}
    proj = Path(a.project).resolve()
    lib = proj / "assets/lib"
    lib.mkdir(parents=True, exist_ok=True)
    tags = []
    for i in a.ids:
        x = m.get(i)
        if not x:
            sys.exit(f"{i} is not in the asset library")
        # Compress by use when copying into the project: HyperFrames inlines only files <= 2 MB when it bundles, and images that are too large also slow down page loading
        #   background (opaque) -> JPEG 90; character portrait (transparent) -> scaled by --sprite-scale (default 0.8; on screen it is usually shown at only 0.7-0.8 of the original) and saved as PNG
        from PIL import Image
        if x["type"] == "background":
            dst = lib / (i + ".jpg")
            Image.open(fpath(x)).convert("RGB").save(dst, "JPEG", quality=90, optimize=True)
        elif x["type"] == "character" and a.sprite_scale < 1:
            dst = lib / (i + ".png")
            im = Image.open(fpath(x)).convert("RGBA")
            im.resize((round(im.width * a.sprite_scale), round(im.height * a.sprite_scale)), Image.LANCZOS).save(dst, optimize=True)
        else:
            dst = lib / (i + Path(x["file"]).suffix)
            shutil.copyfile(fpath(x), dst)
        if x["type"] in ("character", "background", "logo", "icon"):
            bb = (x.get("tags") or {}).get("bbox")
            if bb and x["type"] == "character" and a.sprite_scale < 1:
                bb = [round(v * a.sprite_scale) for v in bb]
            hw = (x.get("tags") or {}).get("head_w")
            if hw and x["type"] == "character" and a.sprite_scale < 1:
                hw = round(hw * a.sprite_scale)
            extra = (f' data-bbox="{",".join(map(str, bb))}"' if bb else "") + (f' data-head="{hw}"' if hw else "")
            tags.append(f'<img data-asset="{i}"{extra} src="assets/lib/{dst.name}" alt="">')
    html = (proj / "index.html").read_text(encoding="utf-8")
    cur = re.search(r"<!--ASSETS-BEGIN-->(.*?)<!--ASSETS-END-->", html, re.S).group(1)
    # when the same asset is used again, replace its old tag (the file name or size may have changed)
    keep = [ln for ln in re.findall(r"<img [^>]+>", cur) if re.search(r'data-asset="([^"]+)"', ln).group(1) not in set(a.ids)]
    html = html.replace(f"<!--ASSETS-BEGIN-->{cur}<!--ASSETS-END-->", "<!--ASSETS-BEGIN-->" + "".join("\n        " + t for t in keep + tags) + "\n      <!--ASSETS-END-->")
    add = tags
    (proj / "index.html").write_text(html, encoding="utf-8")
    print(f"use: copied {len(a.ids)}, added {len(add)} preload tag(s)")


def unuse(a):
    proj = Path(a.project).resolve()
    html = (proj / "index.html").read_text(encoding="utf-8")
    for i in a.ids:
        html = re.sub(r'\s*<img data-asset="' + re.escape(i) + r'"[^>]*>', "", html)
        for f in (proj / "assets/lib").glob(i + ".*"):
            f.unlink()
    (proj / "index.html").write_text(html, encoding="utf-8")
    print(f"unuse: removed {len(a.ids)}")


def lst(a):
    for x in load()["assets"]:
        if (a.world and a.world not in x.get("worlds", [])) or (a.type and x["type"] != a.type) or (a.status and x["status"] != a.status):
            continue
        print(f"{x['id']:<44} {x['type']:<10} {x['status']:<10} {json.dumps(x.get('tags', {}), ensure_ascii=False)[:90]}")


def main():
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest="cmd", required=True)
    p = sp.add_parser("ingest"); p.add_argument("file"); p.add_argument("--id", required=True); p.add_argument("--type", required=True)
    p.add_argument("--worlds", default=""); p.add_argument("--license", required=True); p.add_argument("--url"); p.add_argument("--attribution")
    p.add_argument("--source"); p.add_argument("--tags"); p.add_argument("--concept"); p.add_argument("--note")
    p = sp.add_parser("check"); p.add_argument("--type")
    p = sp.add_parser("sheet"); p.add_argument("world"); p.add_argument("--type"); p.add_argument("--expr"); p.add_argument("--distinct", action="store_true")
    for c in ("accept", "reject", "deprecate"):
        p = sp.add_parser(c); p.add_argument("ids", nargs="+"); p.add_argument("--by", required=True); p.add_argument("--note")
    p = sp.add_parser("use"); p.add_argument("project"); p.add_argument("ids", nargs="+"); p.add_argument("--sprite-scale", type=float, default=0.8)
    p = sp.add_parser("unuse"); p.add_argument("project"); p.add_argument("ids", nargs="+")
    p = sp.add_parser("list"); p.add_argument("--world"); p.add_argument("--type"); p.add_argument("--status")
    a = ap.parse_args()
    {"ingest": lambda: ingest(a), "check": lambda: check(a), "sheet": lambda: sheet(a),
     "accept": lambda: set_status(a, "accepted"), "reject": lambda: set_status(a, "deprecated"), "deprecate": lambda: set_status(a, "deprecated"),
     "use": lambda: use(a), "unuse": lambda: unuse(a), "list": lambda: lst(a)}[a.cmd]()


if __name__ == "__main__":
    main()
