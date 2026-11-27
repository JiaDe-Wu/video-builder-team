#!/usr/bin/env bash
# Create a new film: copy the project from the starter, fill in the component library path, the asset library path and the world
#   tools/new_project.sh <project dir> <project id> <world>
#   world: cinematic-story | flat-infographic | whiteboard-doodle | realistic-drama | brand-beat | launch-keynote
set -e
DIR=$1; ID=$2; WORLD=${3:-cinematic-story}
[ -n "$DIR" ] && [ -n "$ID" ] || { echo "Usage: $0 <project dir> <project id> <world>"; exit 1; }
[ -e "$DIR" ] && { echo "Already exists: $DIR"; exit 1; }
ROOT=$(cd "$(dirname "$0")/.." && pwd)
[ -f "$ROOT/kit/worlds/$WORLD.json" ] || { echo "No such world: $WORLD"; exit 1; }
cp -R "$ROOT/starters/video" "$DIR"
cd "$DIR"
mkdir -p assets build spec checks docs
sed_i() { if [ "$(uname)" = Darwin ]; then sed -i '' "$@"; else sed -i "$@"; fi; }
sed_i "s/VDLC_PROJECT/$ID/g" package.json meta.json
python3 - "$ROOT" "$WORLD" <<'PY'
import json, sys
p = json.load(open("project.json")); p["kit"] = sys.argv[1] + "/kit"; p["assets"] = sys.argv[1] + "/assets"; p["world"] = sys.argv[2]
json.dump(p, open("project.json", "w"), ensure_ascii=False, indent=2)
PY
if command -v uv >/dev/null; then uv venv -q --python 3.13 .venv && VIRTUAL_ENV=$PWD/.venv uv pip install -q numpy; fi
echo "Created: $DIR (world $WORLD)"
