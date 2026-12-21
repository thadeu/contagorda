#!/usr/bin/env bash
#
# Makes every icon of the native app from the one of the PWA (apps/pwa/public/icons/icon.svg).
#
#   make ios:icon
#
# `tauri ios init` puts the logo of Tauri in the Xcode project, so make ios:init runs this
# after it. The App Store refuses an icon with an alpha channel, even one with no
# transparent pixel: the channel is taken out of the iOS files here.

set -euo pipefail

native="$(cd "$(dirname "$0")/.." && pwd)"
source="$native/../pwa/public/icons/icon.svg"
xcode_icons="$native/src-tauri/gen/apple/Assets.xcassets/AppIcon.appiconset"

for tool in rsvg-convert magick; do
  command -v "$tool" >/dev/null || { echo "icon: $tool is missing (brew install librsvg imagemagick)" >&2; exit 1; }
done

work="$(mktemp -d)"

trap 'rm -rf "$work"' EXIT

rsvg-convert -w 1024 -h 1024 "$source" -o "$work/icon.png"

cd "$native"

pnpm tauri icon "$work/icon.png" --ios-color '#ffffff' >/dev/null

for file in src-tauri/icons/ios/*.png; do
  magick "$file" -background white -alpha remove -alpha off "$work/flat.png"

  cp "$work/flat.png" "$file"
  cp "$work/flat.png" "$xcode_icons/$(basename "$file")"
done

echo "icon: done, from apps/pwa/public/icons/icon.svg"
