# -*- coding: utf-8 -*-
"""
Video-DLC generation tool: image generation, image editing and image-to-video on Bedrock. Every generation writes a .json with the same name next to the output (model, parameters, seed, time, estimated cost)
and appends it to the project's build/gen/ledger.jsonl (the project = the first directory above the output path that has a project.json).

Image generation (Stability, us-west-2)
  python3 tools/gen.py image   --prompt P [--negative N] [--model ultra|core|sd35] [--aspect 16:9] [--seed S] --out a.jpg
  python3 tools/gen.py style   --ref reference.jpg --prompt P [--fidelity 0.5] [--aspect 16:9] [--seed S] --out a.jpg
                               a new image in the style of a reference image (character sheet -> key frame of each shot; this keeps the style and the character's look consistent)
  python3 tools/gen.py sketch  --image sketch.png --prompt P [--strength 0.7] --out a.jpg      image from the composition of a sketch
  python3 tools/gen.py structure --image layout.png --prompt P [--strength 0.7] --out a.jpg   image from the structure of an existing picture
  python3 tools/gen.py transfer --image original --ref style-image [--prompt P] [--strength 1] [--composition 0.9] --out a.jpg
  python3 tools/gen.py img2img --image original --prompt P [--strength 0.35] --out a.jpg          small change to an image (the smaller the value, the closer to the original)
Image editing
  python3 tools/gen.py inpaint --image original [--mask mask.png] --prompt P --out a.jpg          redraw where the mask is white (without a mask, the transparent area)
  python3 tools/gen.py erase   --image original [--mask mask.png] --out a.jpg
  python3 tools/gen.py replace --image original --search "the dog" --prompt P --out a.jpg        find an object by text and replace it
  python3 tools/gen.py recolor --image original --select "the coat" --prompt P --out a.jpg
  python3 tools/gen.py outpaint --image original [--left 0 --right 0 --up 0 --down 0] [--prompt P] --out a.jpg
  python3 tools/gen.py cutout  --image original --out a.png                                       remove the background (transparent PNG, for layers)
  python3 tools/gen.py upscale --image original --out a.jpg                                        enlarge 4x (fast)
Image to video (Luma Ray2, us-west-2; one account can run only 1 at a time: this tool queues with a file lock, so several roles calling at once run one after another)
  python3 tools/gen.py video --image keyframe.jpg --prompt P [--end last-frame.jpg] [--duration 5|9] [--res 720p|540p] --out c.mp4
      When it finishes, it checks the clip and writes the result into the .json:
        cuts       times of hard cuts inside the shot (Ray2 sometimes cuts to a new scene on its own near the end: if there is one, use only the part before the cut, see usable_s)
        first_ssim similarity of the first frame to the key frame (< 0.5 means the picture ran away from the start)
        drift      similarity of the first and last frames (too low: the person or scene changed; check the strip image)
      It also writes a strip image <out>.strip.jpg (6 evenly spaced frames) to check whether a face changed or the camera moved on its own.
  python3 tools/gen.py check --video c.mp4 [--image keyframe.jpg]     run only the checks above (for a clip you already have)
Batch (several videos take ten-odd minutes: run it in the background and watch the progress at any time; outputs that already exist are skipped, so it resumes after an interruption)
  nohup python3 tools/gen.py batch plan.json > build/gen/batch.log 2>&1 &
      plan.json = [{"cmd": "video", "image": "...", "prompt": "...", "out": "..."}, ...]  (keys are the same as the command-line arguments)
  python3 tools/gen.py batch-status plan.json
Contact sheet
  python3 tools/gen.py sheet assets/gen/keys --out docs/sheets/2.6-contact-sheet.jpg [--cols 4]

Notes for writing prompts (measured): Ray2 ignores "camera does not move" and slowly pushes in by default; to get a locked-off camera, scale the clip back in the composition, or write the movement you want.
A close-up face changes within 5 seconds, so keep people in medium shots, from behind, or in silhouette; a 9-second clip is more likely to cut to a new scene near the end, so prefer 5 seconds.

Requires: boto3, Pillow, ffmpeg; credentials are the machine's default AWS credentials (~/.aws/config). Environment variables VDLC_GEN_REGION (default us-west-2),
VDLC_GEN_BUCKET (the S3 bucket for Ray2 output, default vdlc-ray2-<account>-usw2).
"""
from __future__ import annotations

import argparse
import base64
import contextlib
import fcntl
import io
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

REGION = os.environ.get("VDLC_GEN_REGION", "us-west-2")
MODELS = {
    "ultra": ("stability.stable-image-ultra-v1:1", 0.14),
    "core": ("stability.stable-image-core-v1:1", 0.04),
    "sd35": ("stability.sd3-5-large-v1:0", 0.08),
    "style": ("us.stability.stable-image-style-guide-v1:0", 0.08),
    "sketch": ("us.stability.stable-image-control-sketch-v1:0", 0.07),
    "structure": ("us.stability.stable-image-control-structure-v1:0", 0.07),
    "transfer": ("us.stability.stable-style-transfer-v1:0", 0.08),
    "inpaint": ("us.stability.stable-image-inpaint-v1:0", 0.07),
    "erase": ("us.stability.stable-image-erase-object-v1:0", 0.07),
    "replace": ("us.stability.stable-image-search-replace-v1:0", 0.07),
    "recolor": ("us.stability.stable-image-search-recolor-v1:0", 0.07),
    "outpaint": ("us.stability.stable-outpaint-v1:0", 0.07),
    "cutout": ("us.stability.stable-image-remove-background-v1:0", 0.07),
    "upscale": ("us.stability.stable-fast-upscale-v1:0", 0.03),
}
RAY2 = "luma.ray-v2:0"
RAY2_PRICE = {"720p": 1.50, "540p": 0.75}  # USD per second (estimate; the bill is authoritative)
LOCK = Path.home() / ".cache" / "vdlc-gen" / "ray2.lock"
NEG = "text, letters, watermark, signature, logo, blurry, deformed hands, extra limbs, duplicate figures"


def die(msg: str, code: int = 2) -> None:
    print(f"gen.py: {msg}", file=sys.stderr)
    sys.exit(code)


def client(service: str):
    try:
        import boto3
        from botocore.config import Config
    except ImportError:
        die("boto3 is missing: pip install boto3")
    return boto3.client(service, region_name=REGION, config=Config(read_timeout=600, retries={"max_attempts": 2}))


def b64(path: str | Path, max_px: int | None = None, fmt: str | None = None) -> str:
    """Read an image as base64; if max_px is given, shrink it to that many total pixels (the models limit the input size)."""
    from PIL import Image
    p = Path(path)
    if not p.is_file():
        die(f"cannot find image {p}")
    im = Image.open(p)
    keep_alpha = im.mode in ("RGBA", "LA") and (fmt or "").lower() == "png"
    im = im.convert("RGBA" if keep_alpha else "RGB")
    if max_px and im.width * im.height > max_px:
        k = (max_px / (im.width * im.height)) ** 0.5
        im = im.resize((max(64, int(im.width * k)), max(64, int(im.height * k))), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "PNG" if keep_alpha else "JPEG", quality=95)
    return base64.b64encode(buf.getvalue()).decode()


def project_root(out: Path) -> Path | None:
    for d in [out.parent, *out.parent.parents]:
        if (d / "project.json").is_file():
            return d
    return None


def record(out: Path, meta: dict) -> None:
    meta = {"at": time.strftime("%Y-%m-%dT%H:%M:%S"), "out": str(out), **meta}
    out.with_suffix(out.suffix + ".json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    root = project_root(out.resolve())
    if root:
        ledger = root / "build" / "gen" / "ledger.jsonl"
        ledger.parent.mkdir(parents=True, exist_ok=True)
        rel = dict(meta, out=os.path.relpath(out.resolve(), root))
        with open(ledger, "a", encoding="utf-8") as fh:
            fh.write(json.dumps({k: v for k, v in rel.items() if k != "prompt_full"}, ensure_ascii=False) + "\n")


def stability(kind: str, body: dict, out: Path, show: dict) -> None:
    model, price = MODELS[kind]
    ext = out.suffix.lower().lstrip(".")
    body = {k: v for k, v in body.items() if v is not None}
    body["output_format"] = "png" if ext == "png" else "webp" if ext == "webp" else "jpeg"
    t0 = time.time()
    try:
        resp = client("bedrock-runtime").invoke_model(modelId=model, body=json.dumps(body), accept="application/json",
                                                      contentType="application/json")
    except Exception as e:  # noqa: BLE001 — reported to the agent
        die(f"{kind} call failed: {str(e)[:500]}", 1)
    data = json.loads(resp["body"].read())
    reasons = [r for r in (data.get("finish_reasons") or []) if r]
    if reasons:
        die(f"{kind} produced no image: {reasons} (most likely the content filter; reword the prompt)", 1)
    imgs = data.get("images") or ([data["image"]] if data.get("image") else [])
    if not imgs:
        die(f"{kind} response contains no image: {str(data)[:300]}", 1)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(base64.b64decode(imgs[0]))
    from PIL import Image
    w, h = Image.open(out).size
    seeds = data.get("seeds") or [body.get("seed")]
    record(out, {"tool": kind, "model": model, "seed": seeds[0] if seeds else None, "size": [w, h],
                 "seconds": round(time.time() - t0, 1), "usd": price, **show})
    print(json.dumps({"out": str(out), "size": [w, h], "seed": seeds[0] if seeds else None,
                      "seconds": round(time.time() - t0, 1)}, ensure_ascii=False))


# ---------- video ----------

def account() -> str:
    return client("sts").get_caller_identity()["Account"]


def ffprobe_duration(path: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                       capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        return 0.0


def frame_at(video: Path, t: float, size=(320, 180)):
    from PIL import Image
    r = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{max(0.0, t):.3f}", "-i", str(video), "-frames:v", "1",
                        "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True)
    if not r.stdout:
        return None
    return Image.open(io.BytesIO(r.stdout)).convert("L").resize(size)


def ssim(a, b) -> float:
    """Global grayscale SSIM (good enough to tell "same picture" from "ran away"; not meant as a precise metric)."""
    if a is None or b is None:
        return 0.0
    xa, xb = list(a.tobytes()), list(b.tobytes())
    n = len(xa)
    ma, mb = sum(xa) / n, sum(xb) / n
    va = sum((x - ma) ** 2 for x in xa) / n
    vb = sum((x - mb) ** 2 for x in xb) / n
    cov = sum((x - ma) * (y - mb) for x, y in zip(xa, xb)) / n
    c1, c2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    return round(((2 * ma * mb + c1) * (2 * cov + c2)) / ((ma ** 2 + mb ** 2 + c1) * (va + vb + c2)), 3)


def cuts(video: Path, threshold: float = 0.18) -> list[float]:
    """Hard cuts inside a shot: candidates from a low scene-score threshold, confirmed by the similarity of the frames before and after the cut (in hand-drawn styles the cut score is often 0.2-0.3)."""
    r = subprocess.run(["ffmpeg", "-v", "info", "-i", str(video), "-vf", f"select='gt(scene,{threshold})',showinfo",
                        "-f", "null", "-"], capture_output=True, text=True)
    out = []
    for m in re.findall(r"pts_time:([0-9.]+)", r.stderr):
        t = float(m)
        if ssim(frame_at(video, max(0.0, t - 0.09)), frame_at(video, t + 0.01)) < 0.55:
            out.append(round(t, 2))
    return out


def check_video(video: Path, key: Path | None) -> dict:
    from PIL import Image
    dur = ffprobe_duration(video)
    cut = [t for t in cuts(video) if 0.3 < t < dur - 0.05]
    first, last = frame_at(video, 0.0), frame_at(video, max(0.0, dur - 0.1))
    keyimg = Image.open(key).convert("L").resize((320, 180)) if key and Path(key).is_file() else None
    usable = round((cut[0] - 0.1) if cut else dur, 2)
    # strip image: 6 evenly spaced frames
    n, tw, th = 6, 320, 180
    strip = Image.new("RGB", (tw * n, th), "black")
    for i in range(n):
        t = (min(dur, usable) - 0.05) * i / (n - 1) if n > 1 else 0
        r = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{max(0.0, t):.3f}", "-i", str(video), "-frames:v", "1",
                            "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True)
        if r.stdout:
            strip.paste(Image.open(io.BytesIO(r.stdout)).convert("RGB").resize((tw, th)), (i * tw, 0))
    strip_path = video.with_suffix(".strip.jpg")
    strip.save(strip_path, quality=85)
    res = {"duration_s": round(dur, 2), "cuts": cut, "usable_s": usable,
           "first_ssim": ssim(first, keyimg) if keyimg else None, "drift": ssim(first, last), "strip": str(strip_path)}
    warn = []
    if cut:
        warn.append(f"hard cut inside the shot at {cut[0]} s; use only the first {usable} s")
    if res["first_ssim"] is not None and res["first_ssim"] < 0.5:
        warn.append("first frame does not match the key frame; the clip ran away from the start")
    if res["drift"] < 0.25:
        warn.append("first and last frames differ a lot; check the strip image to see whether the person or scene changed")
    res["warnings"] = warn
    return res


@contextlib.contextmanager
def ray2_slot():
    LOCK.parent.mkdir(parents=True, exist_ok=True)
    with open(LOCK, "a+") as fh:
        t0 = time.time()
        try:
            fcntl.flock(fh, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            print("gen.py: Ray2 is in use by another call, waiting in the queue...", file=sys.stderr, flush=True)
            fcntl.flock(fh, fcntl.LOCK_EX)
        waited = round(time.time() - t0, 1)
        try:
            yield waited
        finally:
            fcntl.flock(fh, fcntl.LOCK_UN)


def ray2_image(path: str) -> dict:
    """Convert the key frame to a 16:9 1280x720 JPEG (Ray2 produces the clip in the ratio of the first frame)."""
    from PIL import Image
    im = Image.open(path).convert("RGB")
    tw, th = 1280, 720
    k = max(tw / im.width, th / im.height)
    im = im.resize((int(im.width * k + 0.5), int(im.height * k + 0.5)), Image.LANCZOS)
    x, y = (im.width - tw) // 2, (im.height - th) // 2
    im = im.crop((x, y, x + tw, y + th))
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=92)
    return {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg",
                                        "data": base64.b64encode(buf.getvalue()).decode()}}


def video(a) -> None:
    out = Path(a.out)
    if out.suffix.lower() != ".mp4":
        die("--out must be .mp4")
    frames = {"frame0": ray2_image(a.image)}
    if a.end:
        frames["frame1"] = ray2_image(a.end)
    body = {"prompt": a.prompt, "aspect_ratio": "16:9", "loop": False, "duration": f"{a.duration}s",
            "resolution": a.res, "keyframes": frames}
    rt, s3 = client("bedrock-runtime"), client("s3")
    bucket = os.environ.get("VDLC_GEN_BUCKET") or f"vdlc-ray2-{account()}-usw2"
    prefix = f"gen/{time.strftime('%Y%m%d')}/{out.stem}-{int(time.time())}"
    with ray2_slot() as waited:
        t0 = time.time()
        for attempt in range(8):
            try:
                arn = rt.start_async_invoke(modelId=RAY2, modelInput=body,
                                            outputDataConfig={"s3OutputDataConfig": {"s3Uri": f"s3://{bucket}/{prefix}/"}})["invocationArn"]
                break
            except Exception as e:  # noqa: BLE001
                if "Throttl" in str(e) or "ServiceQuota" in str(e) or "TooMany" in str(e):
                    time.sleep(20 + 10 * attempt)  # another call outside this tool is running
                    continue
                die(f"Ray2 submit failed: {str(e)[:500]}", 1)
        else:
            die("Ray2 keeps being throttled (only 1 can run at a time); try again later", 1)
        print(f"gen.py: Ray2 submitted, about 80-150 seconds...", file=sys.stderr, flush=True)
        while True:
            time.sleep(8)
            job = rt.get_async_invoke(invocationArn=arn)
            st = job["status"]
            if st == "Completed":
                break
            if st == "Failed":
                die(f"Ray2 failed: {job.get('failureMessage', '')[:500]}", 1)
            if time.time() - t0 > 900:
                die(f"Ray2 did not finish within 15 minutes ({arn})", 1)
        gen_s = round(time.time() - t0, 1)
    uri = job["outputDataConfig"]["s3OutputDataConfig"]["s3Uri"].rstrip("/")
    key = uri.split(f"s3://{bucket}/", 1)[1] + "/output.mp4"
    out.parent.mkdir(parents=True, exist_ok=True)
    s3.download_file(bucket, key, str(out))
    chk = check_video(out, Path(a.image))
    secs = int(a.duration)
    record(out, {"tool": "video", "model": RAY2, "prompt": a.prompt, "image": a.image, "end": a.end,
                 "duration": secs, "resolution": a.res, "seconds": gen_s, "queued_s": waited,
                 "usd": RAY2_PRICE.get(a.res, 1.5) * secs, "s3": f"s3://{bucket}/{key}", "check": chk})
    print(json.dumps({"out": str(out), "seconds": gen_s, "queued_s": waited, **chk}, ensure_ascii=False))


# ---------- batch and contact sheet ----------

def job_argv(job: dict) -> list[str]:
    job = dict(job)
    argv = [job.pop("cmd")]
    for k, v in job.items():
        if v is None or v is False:
            continue
        argv += [f"--{k}"] if v is True else [f"--{k}", str(v)]
    return argv


def batch(plan: Path) -> None:
    """The plan file is a JSON list; each item is {"cmd": "video", "out": ..., the rest as command-line arguments}. Items run one after another; an item whose output already exists (with its .json) is skipped."""
    jobs = json.loads(plan.read_text(encoding="utf-8"))
    status_path = plan.with_suffix(".status.json")
    status = []
    for i, job in enumerate(jobs):
        out = Path(job["out"])
        st = {"n": i + 1, "cmd": job["cmd"], "out": str(out)}
        if out.is_file() and out.with_suffix(out.suffix + ".json").is_file():
            st["state"] = "skipped"
        else:
            st["state"] = "running"
            status_path.write_text(json.dumps(status + [st], ensure_ascii=False, indent=1), encoding="utf-8")
            r = subprocess.run([sys.executable, str(Path(__file__).resolve()), *job_argv(job)], capture_output=True, text=True)
            st["state"] = "done" if r.returncode == 0 else "failed"
            if r.returncode:
                st["error"] = (r.stderr or r.stdout).strip().splitlines()[-1][:300] if (r.stderr or r.stdout).strip() else "failed"
        meta = out.with_suffix(out.suffix + ".json")
        if meta.is_file():
            warn = (json.loads(meta.read_text(encoding="utf-8")).get("check") or {}).get("warnings")
            if warn:
                st["warnings"] = warn
        status.append(st)
        status_path.write_text(json.dumps(status, ensure_ascii=False, indent=1), encoding="utf-8")
        print(json.dumps(st, ensure_ascii=False), flush=True)
    print(f"gen.py: batch finished, status in {status_path}", file=sys.stderr)


def batch_status(plan: Path) -> None:
    jobs = json.loads(plan.read_text(encoding="utf-8"))
    sp = plan.with_suffix(".status.json")
    status = json.loads(sp.read_text(encoding="utf-8")) if sp.is_file() else []
    done = {s["out"]: s for s in status}
    for i, job in enumerate(jobs):
        s = done.get(str(Path(job["out"])), {"state": "waiting"})
        print(f"{i + 1:>2}. {s['state']:<8} {job['out']}" + (f"  error: {s['error']}" if s.get("error") else "")
              + (f"  warning: {'; '.join(s['warnings'])}" if s.get("warnings") else ""))


def sheet(src: list[str], out: Path, cols: int = 4) -> None:
    """Tile images (or all jpg/png in a directory, strip images excluded) into a contact sheet labelled with file names."""
    from PIL import Image, ImageDraw, ImageFont
    files: list[Path] = []
    for s in src:
        p = Path(s)
        if p.is_dir():
            files += sorted(f for f in p.iterdir() if f.suffix.lower() in (".jpg", ".jpeg", ".png") and ".strip." not in f.name)
        elif p.is_file():
            files.append(p)
    if not files:
        die("no images")
    tw, th, pad, label = 480, 270, 8, 34
    rows = (len(files) + cols - 1) // cols
    img = Image.new("RGB", (cols * (tw + pad) + pad, rows * (th + label + pad) + pad), (24, 24, 28))
    font = None
    for f in ("/System/Library/Fonts/Supplemental/Arial.ttf", "/System/Library/Fonts/Helvetica.ttc",
              "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/dejavu/DejaVuSans.ttf",
              "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"):
        try:
            font = ImageFont.truetype(f, 22)
            break
        except OSError:
            continue
    font = font or ImageFont.load_default()
    d = ImageDraw.Draw(img)
    for i, f in enumerate(files):
        x, y = pad + (i % cols) * (tw + pad), pad + (i // cols) * (th + label + pad)
        im = Image.open(f).convert("RGB")
        k = min(tw / im.width, th / im.height)
        im = im.resize((int(im.width * k), int(im.height * k)))
        img.paste(im, (x + (tw - im.width) // 2, y + (th - im.height) // 2))
        d.text((x + 4, y + th + 6), f.stem, fill=(235, 235, 235), font=font)
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out, quality=88)
    print(json.dumps({"out": str(out), "images": len(files)}, ensure_ascii=False))


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)

    def cmd(name, *extra):
        p = sub.add_parser(name)
        p.add_argument("--out", required=name != "check")
        for e in extra:
            e(p)
        return p

    prompt = lambda p: p.add_argument("--prompt", required=True)  # noqa: E731
    prompt_opt = lambda p: p.add_argument("--prompt")  # noqa: E731
    neg = lambda p: p.add_argument("--negative", default=NEG)  # noqa: E731
    seed = lambda p: p.add_argument("--seed", type=int)  # noqa: E731
    aspect = lambda p: p.add_argument("--aspect", default="16:9")  # noqa: E731
    image = lambda p: p.add_argument("--image", required=True)  # noqa: E731
    mask = lambda p: p.add_argument("--mask")  # noqa: E731

    p = cmd("image", prompt, neg, seed, aspect)
    p.add_argument("--model", choices=["ultra", "core", "sd35"], default="ultra")
    p = cmd("style", prompt, neg, seed, aspect)
    p.add_argument("--ref", required=True)
    p.add_argument("--fidelity", type=float, default=0.5)
    for name in ("sketch", "structure"):
        p = cmd(name, image, prompt, neg, seed)
        p.add_argument("--strength", type=float, default=0.7)
    p = cmd("transfer", image, prompt_opt, neg, seed)
    p.add_argument("--ref", required=True)
    p.add_argument("--strength", type=float, default=1.0)
    p.add_argument("--composition", type=float, default=0.9)
    p.add_argument("--change", type=float, default=0.9)
    p = cmd("img2img", image, prompt, neg, seed)
    p.add_argument("--strength", type=float, default=0.35)
    cmd("inpaint", image, mask, prompt, neg, seed)
    cmd("erase", image, mask, seed)
    p = cmd("replace", image, prompt, neg, seed)
    p.add_argument("--search", required=True)
    p = cmd("recolor", image, prompt, neg, seed)
    p.add_argument("--select", required=True)
    p = cmd("outpaint", image, prompt_opt, seed)
    for side in ("left", "right", "up", "down"):
        p.add_argument(f"--{side}", type=int, default=0)
    p.add_argument("--creativity", type=float, default=0.5)
    cmd("cutout", image)
    cmd("upscale", image)
    p = cmd("video", image, prompt)
    p.add_argument("--end")
    p.add_argument("--duration", choices=["5", "9"], default="5")
    p.add_argument("--res", choices=["720p", "540p"], default="720p")
    p = sub.add_parser("check")
    p.add_argument("--video", required=True)
    p.add_argument("--image")
    for name in ("batch", "batch-status"):
        sub.add_parser(name).add_argument("plan")
    p = sub.add_parser("sheet")
    p.add_argument("src", nargs="+")
    p.add_argument("--out", required=True)
    p.add_argument("--cols", type=int, default=4)

    a = ap.parse_args()
    if a.cmd == "check":
        print(json.dumps(check_video(Path(a.video), Path(a.image) if a.image else None), ensure_ascii=False, indent=1))
        return
    if a.cmd == "video":
        video(a)
        return
    if a.cmd == "batch":
        batch(Path(a.plan))
        return
    if a.cmd == "batch-status":
        batch_status(Path(a.plan))
        return
    if a.cmd == "sheet":
        sheet(a.src, Path(a.out), a.cols)
        return
    out = Path(a.out)
    show = {"prompt": getattr(a, "prompt", None)}
    MP = 9_000_000
    if a.cmd == "image":
        stability(a.model, {"prompt": a.prompt, "negative_prompt": a.negative,
                            "aspect_ratio": a.aspect, "seed": a.seed, **({"mode": "text-to-image"} if a.model == "sd35" else {})},
                  out, dict(show, model_key=a.model))
        return
    if a.cmd == "style":
        stability("style", {"prompt": a.prompt, "negative_prompt": a.negative, "image": b64(a.ref, MP), "fidelity": a.fidelity,
                            "aspect_ratio": a.aspect, "seed": a.seed}, out, dict(show, ref=a.ref, fidelity=a.fidelity))
        return
    if a.cmd in ("sketch", "structure"):
        stability(a.cmd, {"prompt": a.prompt, "negative_prompt": a.negative, "image": b64(a.image, MP),
                          "control_strength": a.strength, "seed": a.seed}, out, dict(show, image=a.image, strength=a.strength))
        return
    if a.cmd == "transfer":
        stability("transfer", {"init_image": b64(a.image, MP), "style_image": b64(a.ref, MP), "prompt": a.prompt,
                               "negative_prompt": a.negative, "style_strength": a.strength, "composition_fidelity": a.composition,
                               "change_strength": a.change, "seed": a.seed}, out, dict(show, image=a.image, ref=a.ref))
        return
    if a.cmd == "img2img":
        stability("sd35", {"prompt": a.prompt, "negative_prompt": a.negative, "image": b64(a.image, MP), "strength": a.strength,
                           "mode": "image-to-image", "seed": a.seed}, out, dict(show, image=a.image, strength=a.strength))
        return
    if a.cmd == "inpaint":
        body = {"prompt": a.prompt, "negative_prompt": a.negative, "image": b64(a.image, MP, "png"), "seed": a.seed}
        if a.mask:
            body["mask"] = b64(a.mask, MP)
        stability("inpaint", body, out, dict(show, image=a.image, mask=a.mask))
        return
    if a.cmd == "erase":
        body = {"image": b64(a.image, MP, "png"), "seed": a.seed}
        if a.mask:
            body["mask"] = b64(a.mask, MP)
        stability("erase", body, out, {"image": a.image, "mask": a.mask})
        return
    if a.cmd == "replace":
        stability("replace", {"prompt": a.prompt, "negative_prompt": a.negative, "search_prompt": a.search,
                              "image": b64(a.image, MP), "seed": a.seed}, out, dict(show, image=a.image, search=a.search))
        return
    if a.cmd == "recolor":
        stability("recolor", {"prompt": a.prompt, "negative_prompt": a.negative, "select_prompt": a.select,
                              "image": b64(a.image, MP), "seed": a.seed}, out, dict(show, image=a.image, select=a.select))
        return
    if a.cmd == "outpaint":
        stability("outpaint", {"image": b64(a.image, MP), "prompt": a.prompt, "left": a.left, "right": a.right, "up": a.up,
                               "down": a.down, "creativity": a.creativity, "seed": a.seed}, out, dict(show, image=a.image))
        return
    if a.cmd == "cutout":
        stability("cutout", {"image": b64(a.image, MP)}, out, {"image": a.image})
        return
    if a.cmd == "upscale":
        stability("upscale", {"image": b64(a.image, 1_000_000)}, out, {"image": a.image})
        return


if __name__ == "__main__":
    main()
