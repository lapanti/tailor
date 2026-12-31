#!/usr/bin/env bash
# Installs an APK on the connected emulator and runs the Maestro flows REPEAT times, without retries.
# Usage: scripts/launch-test.sh <apk>
set -euo pipefail

apk=$1
repeat=${REPEAT:-1}
out=test-output
: "${BUILD_NUMBER:?}" "${GIT_COMMIT:?}"
export MAESTRO_CLI_NO_ANALYTICS=1

[[ $repeat =~ ^[1-9][0-9]?$ && $repeat -le 50 ]] || { echo "REPEAT must be from 1 to 50, got '$repeat'" >&2; exit 2; }

mkdir -p "$out"
trap 'adb logcat -d > "$out/logcat.txt" || true' EXIT
adb install -r "$apk"

for ((i = 1; i <= repeat; i++)); do
  echo "Launch test $i of $repeat"
  # A hang must fail here, because a cancelled job would not upload its report.
  timeout --kill-after=10 300 maestro test .maestro \
    --env VERSION="$(jq -r .version package.json)" \
    --env BUILD="$BUILD_NUMBER" \
    --env COMMIT="${GIT_COMMIT:0:7}" \
    --format junit --output "$out/report-$i.xml" \
    --test-output-dir "$out/run-$i"
done
