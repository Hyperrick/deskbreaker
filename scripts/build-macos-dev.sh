#!/bin/bash
# A stable Apple Development signature lets macOS recognise subsequent builds.
set -euo pipefail

project_root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$project_root"

identity="${DESKBREAKER_SIGNING_IDENTITY:-}"
if [ -z "$identity" ]; then
  identities="$(security find-identity -v -p codesigning | awk '/"Apple Development: / {print $2}')"
  identity_count="$(printf '%s\n' "$identities" | awk 'NF {count++} END {print count+0}')"
  if [ "$identity_count" != 1 ]; then
    printf '%s\n' 'Set DESKBREAKER_SIGNING_IDENTITY to one valid Apple Development signing identity.' >&2
    printf '%s\n' 'A stable development signature is needed for macOS screen-capture permission.' >&2
    exit 1
  fi
  identity="$identities"
fi
if [ "$identity" = '-' ]; then
  printf '%s\n' 'Ad-hoc signing changes the app identity and breaks screen-capture permissions.' >&2
  exit 1
fi

npm run tauri -- build --debug --bundles app --no-sign --config '{"bundle":{"active":true}}'
bundle="$project_root/src-tauri/target/debug/bundle/macos/Deskbreaker.app"
codesign --force --sign "$identity" --timestamp=none "$bundle"
codesign --verify --deep --strict --verbose=2 "$bundle"
printf '\nSigned local development app: %s\n' "$bundle"
