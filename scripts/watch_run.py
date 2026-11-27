"""Print one line per change of the active run's lanes/tests/status (reads the board JSON on stdin)."""
import json, sys

try:
    b = json.load(sys.stdin)
except Exception:
    print("ERR")
    raise SystemExit
r = b.get("run") or {}
t = r.get("tests") or {}
lanes = []
for l in r.get("roles", []):
    att = l.get("attempt", 1)
    lanes.append(l["key"] + "=" + l["status"] + ("#" + str(att) if att > 1 else ""))
print("%s tests=%s/%s wall=%d serial=%d credits=%s | %s" % (
    r.get("status"), t.get("passed"), t.get("total"), int(r.get("wall_s", 0)), int(r.get("serial_s", 0)),
    r.get("credits"), " ".join(lanes)))
