#!/usr/bin/env bash
# Print the path of a Chrome/Chromium binary for HYPERFRAMES_BROWSER_PATH (nothing if none is found).
# macOS: the Google Chrome app bundle. Linux: google-chrome, google-chrome-stable, chromium, chromium-browser on PATH.
mac="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
if [ -x "$mac" ]; then printf '%s\n' "$mac"; exit 0; fi
for c in google-chrome google-chrome-stable chromium chromium-browser; do
  p=$(PATH="$PATH:/usr/local/bin:/usr/bin:/snap/bin:/opt/google/chrome" command -v "$c" 2>/dev/null) && [ -n "$p" ] && { printf '%s\n' "$p"; exit 0; }
done
exit 0
