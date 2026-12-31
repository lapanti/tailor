#!/usr/bin/env bash
# Builds the store bundle and proves that it carries the given build number and commit. The result is
# signed with Expo's public debug key; scripts/sign-bundle.sh replaces that signature.
# Needs a generated android/ folder.
set -euo pipefail

: "${BUILD_NUMBER:?}" "${GIT_COMMIT:?}"
bundle=android/app/build/outputs/bundle/release/app-release.aab

grep -Eq "^[[:space:]]*versionCode $BUILD_NUMBER\$" android/app/build.gradle || {
  echo "The Android project was not generated with build number $BUILD_NUMBER" >&2
  exit 1
}

(cd android && ./gradlew :app:bundleRelease)

commit=$(unzip -p "$bundle" base/assets/app.config | jq -r .extra.commit)
if [[ $commit != "$GIT_COMMIT" ]]; then
  echo "The bundle says commit '$commit', expected '$GIT_COMMIT'" >&2
  exit 1
fi
echo "Built $bundle with build number $BUILD_NUMBER from $GIT_COMMIT"
