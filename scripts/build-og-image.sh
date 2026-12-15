#!/usr/bin/env bash
# Renders public/og-image.png and the PNG app icons from the HTML in scripts/og
# with headless Firefox, then sizes the icons with ImageMagick.
set -euo pipefail
cd "$(dirname "$0")/.."
profile=$(mktemp -d)
trap 'rm -rf "$profile" .og-icon.png' EXIT

shot() { # html out width height
  firefox --headless --no-remote --profile "$profile" --window-size="$3,$4" --screenshot "$PWD/$2" "file://$PWD/$1" >/dev/null 2>&1
}

shot scripts/og/og-image.html public/og-image.png 1200 630
shot scripts/og/icon.html ".og-icon.png" 512 512

magick .og-icon.png -strip public/icon-512.png
magick .og-icon.png -resize 192x192 -strip public/icon-192.png
magick .og-icon.png -resize 180x180 -strip public/apple-touch-icon.png
magick public/og-image.png -strip -define png:compression-level=9 public/og-image.png
echo "Built og-image.png, icon-512.png, icon-192.png, apple-touch-icon.png"
