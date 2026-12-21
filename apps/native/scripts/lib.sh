# shellcheck shell=bash disable=SC2154
#
# What run.sh and release.sh share. Each one sets `native` (the folder of apps/native) first.

# part: the files of the Xcode project that a build changes

# The build tool writes the id of the app and the build number into two files that git
# follows. They are copied before a build and put back after it. A copy, and not a
# `git checkout`: that would throw away an edit that is not committed yet.
project_files=(contagorda.xcodeproj/project.pbxproj contagorda_iOS/Info.plist)
project_copy=""

save_project() {
  local file

  project_copy="$(mktemp -d)"

  for file in "${project_files[@]}"; do
    mkdir -p "$project_copy/$(dirname "$file")"
    cp "$native/src-tauri/gen/apple/$file" "$project_copy/$file"
  done
}

restore_project() {
  local file

  [ -n "$project_copy" ] || return 0

  for file in "${project_files[@]}"; do
    cp "$project_copy/$file" "$native/src-tauri/gen/apple/$file"
  done

  rm -rf "$project_copy"
  project_copy=""
}

# part: settings

# production_settings exports the VITE_ names of .env.production, and nothing else of it: they
# go into the bundle, and a value in the environment wins over the one of apps/pwa/.env.
# Without the address of the API, the app would look for it on the phone itself.
production_settings() {
  local settings="$native/.env.production" key value

  [ -f "$settings" ] || { echo "ios: apps/native/.env.production is missing (copy .env.production.example)." >&2; exit 1; }

  # A value of the shell must not hide one that the file does not have.
  unset VITE_API_URL VITE_CLOWK_PUBLISHABLE_KEY

  while IFS='=' read -r key value; do
    value="${value%\"}"
    value="${value#\"}"

    export "$key=$value"
  done < <(grep -E '^VITE_[A-Z0-9_]*=' "$settings")

  case "${VITE_API_URL:-}" in
    https://?*) ;;
    *) echo "ios: VITE_API_URL in apps/native/.env.production must be an https address." >&2; exit 1 ;;
  esac

  case "${VITE_CLOWK_PUBLISHABLE_KEY:-}" in
    pk_live_?*) ;;
    *) echo "ios: VITE_CLOWK_PUBLISHABLE_KEY in apps/native/.env.production is not a live key (pk_live_...)." >&2; exit 1 ;;
  esac
}

# part: the result of a build

# last_ipa gives the newest .ipa, or nothing when there is none.
last_ipa() {
  { ls -t "$native"/src-tauri/gen/apple/build/arm64/*.ipa 2>/dev/null || true; } | head -1
}
