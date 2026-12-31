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
# The newest iOS matches the selected Xcode. Older runtimes on the machine belong to older Xcodes.
device=$(xcrun simctl list devices available --json |
  jq -r '[.devices | to_entries[] | select(.key | contains("SimRuntime.iOS-"))
    | (.key | split("iOS-")[1] | split("-") | map(tonumber)) as $version
    | .value[] | select(.name | startswith("iPhone")) | {$version, udid}]
    | sort_by(.version) | last | .udid // empty')
[[ -n $device ]] || { echo "No iPhone simulator is available" >&2; exit 1; }
xcodebuild -version
xcrun simctl list devices | grep "$device"

collect() {
  xcrun simctl io "$device" screenshot "$out/ios-last-screen.png" || true
  cp -R "$HOME/.maestro/tests" "$out/maestro-logs" 2> /dev/null || true
  cp -R "$HOME/Library/Logs/maestro" "$out/driver-logs" 2> /dev/null || true
}

xcrun simctl bootstatus "$device" -b > /dev/null
trap collect EXIT
xcrun simctl install "$device" "$app"

maestro --device "$device" test .maestro \
  --env VERSION="$(jq -r .version package.json)" \
  --env BUILD="$BUILD_NUMBER" \
  --env COMMIT="${GIT_COMMIT:0:7}" \
  --test-output-dir "$out/run"
