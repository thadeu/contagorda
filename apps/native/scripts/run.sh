#!/usr/bin/env bash
#
# Runs Conta Gorda on an iPhone or iPad that you pick from a list (fzf): a simulator, or a
# phone that is connected with a cable (or on the same Wi-Fi, paired in Xcode).
#
#   make ios:dev       hot reload: each save shows on the device. The API of this computer
#                      (started here when it does not run yet) and the Clowk key of
#                      apps/pwa/.env.
#   make ios:prod      hot reload too, but with the API and the Clowk key of production
#                      (apps/native/.env.production).
#   make ios:build     a phone only: a release build, installed and started. It then works
#                      with no computer, with the API of production.
#
# ios:dev and ios:prod install "com.contagorda.mobile.dev", an app of its own next to the
# one of TestFlight. ios:build installs the real app. A phone needs APPLE_DEVELOPMENT_TEAM
# in apps/native/.env.release. Ctrl+C stops the app (and the API, when this script started it).

set -euo pipefail

native="$(cd "$(dirname "$0")/.." && pwd)"
root="$(cd "$native/../.." && pwd)"
bundle="com.contagorda.mobile"
dev_app='{"identifier":"com.contagorda.mobile.dev"}'

. "$native/scripts/lib.sh"

mode="development"

for arg in "$@"; do
  case "$arg" in
    --production) mode="production" ;;
    --build) mode="build" ;;
    -h | --help)
      sed -n '3,17p' "$0" | sed 's/^# \{0,1\}//'

      exit 0
      ;;
    *)
      echo "ios: unknown option: $arg (use --production, --build or --help)" >&2

      exit 1
      ;;
  esac
done

for tool in fzf jq xcrun; do
  command -v "$tool" >/dev/null || { echo "ios: $tool is missing (brew install $tool)" >&2; exit 1; }
done

cd "$root"

trap restore_project EXIT

save_project

# part: settings that are not in git (the team of the signature, the keys of App Store Connect)

if [ -f "$native/.env.release" ]; then
  set -a
  . "$native/.env.release"
  set +a

  case "${APPLE_API_KEY_PATH:-}" in
    "" | /*) ;;
    *) export APPLE_API_KEY_PATH="$native/$APPLE_API_KEY_PATH" ;;
  esac

  # A name with no value would tell the build tool to use a key that is not there.
  for name in APPLE_API_ISSUER APPLE_API_KEY APPLE_API_KEY_PATH; do
    [ -n "${!name:-}" ] || unset "$name"
  done
fi

# part: the list to pick from (kind, udid, the name for Tauri, the line to show), the phones first

phones() {
  local json

  json="$(mktemp)"

  xcrun devicectl list devices --json-output "$json" >/dev/null 2>&1 || true

  jq -r '.result.devices[]? | select(.hardwareProperties.reality == "physical" and .hardwareProperties.platform == "iOS") | "device\t\(.hardwareProperties.udid)\t\(.deviceProperties.name)\t📱 \(.deviceProperties.name) (\(.hardwareProperties.marketingName // "iPhone"))\(if .connectionProperties.tunnelState == "unavailable" then ", not connected" else "" end)"' "$json"

  rm -f "$json"
}

# The simulators: the open ones first, then the iPhones, then the iPads.
simulators() {
  xcrun simctl list devices available -j | jq -r '[.devices | to_entries[] | select(.key | test("iOS")) | (.key | capture("iOS-(?<a>[0-9]+)-(?<b>[0-9]+)") | "\(.a).\(.b)") as $os | .value[] | select(.name | test("iPhone|iPad")) | . + {os: $os}] | sort_by([(.state != "Booted"), (.name | test("iPad")), .name, .os]) | .[] | "sim\t\(.udid)\t\(.name)\t💻 \(.name), iOS \(.os)\(if .state == "Booted" then " (open)" else "" end)"'
}

list="$({ phones; [ "$mode" = build ] || simulators; })"

[ -n "$list" ] || { echo "ios: no device. Connect an iPhone with a cable and unlock it." >&2; exit 1; }

choice="$(fzf --delimiter=$'\t' --with-nth=4 --prompt="Run on > " --height=40% --reverse <<<"$list")" || { echo "ios: nothing chosen." >&2; exit 1; }

kind="$(cut -f1 <<<"$choice")"
udid="$(cut -f2 <<<"$choice")"
name="$(cut -f3 <<<"$choice")"

echo "ios: $(cut -f4 <<<"$choice"), $mode"

# A phone runs only a signed app. A simulator needs no signature.
if [ "$kind" = device ] && [ -z "${APPLE_DEVELOPMENT_TEAM:-}" ]; then
  echo "ios: APPLE_DEVELOPMENT_TEAM is missing. Put it in apps/native/.env.release (see .env.release.example): a phone needs a signed app." >&2

  exit 1
fi

# part: a release build on a phone (it works with no computer)

if [ "$mode" = build ]; then
  production_settings

  pnpm --filter @contagorda/native tauri ios build --export-method debugging

  ipa="$(last_ipa)"

  [ -n "$ipa" ] || { echo "ios: the build ended with no .ipa." >&2; exit 1; }

  xcrun devicectl device install app --device "$udid" "$ipa"
  xcrun devicectl device process launch --device "$udid" --terminate-existing "$bundle" >/dev/null

  echo "ios: Conta Gorda is on $name, with the API of production."

  exit 0
fi

# part: development, with hot reload

# A phone gets the page, and the API, from this computer over the network.
host=()
ip="localhost"

if [ "$kind" = device ]; then
  ip="$(ipconfig getifaddr en0 || ipconfig getifaddr en1 || true)"

  [ -n "$ip" ] || { echo "ios: this computer has no Wi-Fi address, so the phone can not find it." >&2; exit 1; }

  host=(--host "$ip")
fi

# The page can come from a PWA server that runs already (make up-with-logs): Tauri must not
# start a second one on the same port then.
pwa_runs=false

if lsof -iTCP:5173 -sTCP:LISTEN >/dev/null 2>&1; then
  pwa_runs=true
fi

if [ "$mode" = production ]; then
  # A server that runs already has the settings of development.
  [ "$pwa_runs" = false ] || { echo "ios: port 5173 is in use. Stop the PWA server first: ios:prod needs its own, with the settings of production." >&2; exit 1; }

  production_settings

  echo "ios: the API of production ($VITE_API_URL)"

  pnpm --filter @contagorda/native tauri ios dev "$name" --config "$dev_app" ${host[@]+"${host[@]}"}

  exit 0
fi

# The API of this computer: started here only when nothing listens on its port yet.
if ! lsof -iTCP:3000 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "ios: starting the API on :3000 (Postgres: make up)"

  (cd apps/rapi && exec bin/rails server -p 3000 -b 0.0.0.0) &
  server=$!

  trap 'kill "$server" 2>/dev/null || true; restore_project' EXIT
fi

if [ "$pwa_runs" = true ]; then
  echo "ios: using the PWA server that runs on :5173"

  dev_app='{"identifier":"com.contagorda.mobile.dev","build":{"beforeDevCommand":""}}'
fi

export VITE_API_URL="http://$ip:3000"

echo "ios: the API of this computer ($VITE_API_URL)"

pnpm --filter @contagorda/native tauri ios dev "$name" --config "$dev_app" ${host[@]+"${host[@]}"}
