#!/usr/bin/env bash
# Installs a pinned Maestro release and puts it on PATH for later workflow steps.
set -euo pipefail

version=2.14.0
sha256=8ec4d45b57d8fe1cabac5063fba93fe8badd1b0768a01918be2c192b28b96500
target="${RUNNER_TEMP:?}/maestro-cli"

curl --fail --silent --show-error --location --retry 3 --output "$RUNNER_TEMP/maestro.zip" \
  "https://github.com/mobile-dev-inc/maestro/releases/download/cli-$version/maestro.zip"
# shasum and not sha256sum, whose options differ on macOS.
echo "$sha256  $RUNNER_TEMP/maestro.zip" | shasum -a 256 -c -
unzip -q "$RUNNER_TEMP/maestro.zip" -d "$target"
echo "$target/maestro/bin" >> "$GITHUB_PATH"
