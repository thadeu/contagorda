#!/usr/bin/env bash
#
# Builds Conta Gorda for the App Store (iPhone and iPad), and sends it to App Store Connect.
#
#   make ios:release           builds the app, signed for the App Store, then asks: send it
#                              now? Enter is yes.
#   make ios:release YES=1     builds and sends, with no question (for a CI job).
#   make ios:upload            sends the last build to App Store Connect. It shows in
#                              TestFlight after Apple processed it (some minutes).
#
# It needs two files in apps/native that git ignores (each has an .example):
#   .env.release      APPLE_DEVELOPMENT_TEAM and the key of App Store Connect
#                     (APPLE_API_ISSUER, APPLE_API_KEY, APPLE_API_KEY_PATH). With the key,
#                     Xcode makes the certificate and the profile itself.
#   .env.production   VITE_API_URL and VITE_CLOWK_PUBLISHABLE_KEY (a pk_live_ key).
# And the app record in App Store Connect, with the identifier com.contagorda.mobile.
#
# Each upload needs a build number that App Store Connect did not get before: the date and
# the time, with two digits for the year (2612211530), so a new build is always higher.

set -euo pipefail

native="$(cd "$(dirname "$0")/.." && pwd)"
root="$(cd "$native/../.." && pwd)"
step="build"
yes=false

. "$native/scripts/lib.sh"

for arg in "$@"; do
  case "$arg" in
    build | upload) step="$arg" ;;
    -y | --yes) yes=true ;;
    *)
      echo "ios: unknown option: $arg (use build, upload or --yes)" >&2

      exit 1
      ;;
  esac
done

cd "$root"

# part: the key of App Store Connect

[ -f "$native/.env.release" ] || { echo "ios: apps/native/.env.release is missing (copy .env.release.example)." >&2; exit 1; }

set -a
. "$native/.env.release"
set +a

for name in APPLE_DEVELOPMENT_TEAM APPLE_API_ISSUER APPLE_API_KEY APPLE_API_KEY_PATH; do
  [ -n "${!name:-}" ] || { echo "ios: $name is not in apps/native/.env.release." >&2; exit 1; }
done

case "$APPLE_API_KEY_PATH" in
  /*) ;;
  *) export APPLE_API_KEY_PATH="$native/$APPLE_API_KEY_PATH" ;;
esac

[ -f "$APPLE_API_KEY_PATH" ] || { echo "ios: the key file of APPLE_API_KEY_PATH is not there." >&2; exit 1; }

# part: upload

upload() {
  local ipa

  ipa="$(last_ipa)"

  [ -n "$ipa" ] || { echo "ios: no build to send. Run make ios:release first." >&2; exit 1; }

  echo "ios: sending $(basename "$ipa") to App Store Connect"

  # altool looks for the key file AuthKey_<id>.p8 in this folder.
  API_PRIVATE_KEYS_DIR="$(dirname "$APPLE_API_KEY_PATH")" xcrun altool --upload-app --type ios --file "$ipa" --apiKey "$APPLE_API_KEY" --apiIssuer "$APPLE_API_ISSUER"

  echo "ios: sent. It shows in TestFlight after Apple processed it."
}

if [ "$step" = upload ]; then
  upload

  exit 0
fi

# part: build

production_settings

version="$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$native/src-tauri/tauri.conf.json" | head -1)"
build="$(date +%y%m%d%H%M)"

echo "ios: Conta Gorda $version, build $build, for the App Store"

# An older file (a build for a phone, from make ios:build) must not be taken for this one.
rm -f "$native"/src-tauri/gen/apple/build/arm64/*.ipa

trap restore_project EXIT

save_project

# The build number goes in alone, as the bundle version (CFBundleVersion): --build-number
# would put it after the version, and Apple takes three numbers at the most.
pnpm --filter @contagorda/native tauri ios build --export-method app-store-connect --config "{\"bundle\":{\"iOS\":{\"bundleVersion\":\"$build\"}}}"

ipa="$(last_ipa)"

[ -n "$ipa" ] || { echo "ios: the build ended with no .ipa" >&2; exit 1; }

echo "ios: the build is ready: $ipa"

# part: the next step, the upload

if [ "$yes" = true ]; then
  upload

  exit 0
fi

# A job with no terminal can not answer: it sends only when it asked for it with YES=1.
if [ ! -t 0 ]; then
  echo "ios: not sent. Send it with make ios:upload, or build with YES=1 to send at once."

  exit 0
fi

read -r -p "Send Conta Gorda $version ($build) to App Store Connect now? [Y/n] " answer || answer=n

case "$answer" in
  "" | y | Y | yes | Yes)
    upload
    ;;
  *)
    echo "ios: not sent. Send it later with make ios:upload."
    ;;
esac
