#!/usr/bin/env bash
# Installs a simulator build on an iPhone simulator and runs the same Maestro flows as Android.
# Usage: scripts/launch-ios.sh <app>
set -euo pipefail

app=$1
out=test-output
: "${BUILD_NUMBER:?}" "${GIT_COMMIT:?}"
export MAESTRO_CLI_NO_ANALYTICS=1
export MAESTRO_DRIVER_STARTUP_TIMEOUT=300000

mkdir -p "$out"
device=$(xcrun simctl list devices available --json |
  jq -r '[.devices | to_entries[] | select(.key | contains("iOS")) | .value[] | select(.name | startswith("iPhone"))][0].udid // empty')
[[ -n $device ]] || { echo "No iPhone simulator is available" >&2; exit 1; }

xcrun simctl bootstatus "$device" -b
trap 'xcrun simctl io "$device" screenshot "$out/ios-last-screen.png" || true' EXIT
xcrun simctl install "$device" "$app"

maestro --device "$device" test .maestro \
  --env VERSION="$(jq -r .version package.json)" \
  --env BUILD="$BUILD_NUMBER" \
  --env COMMIT="${GIT_COMMIT:0:7}" \
  --test-output-dir "$out/run"
