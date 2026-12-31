#!/usr/bin/env bash
# Refuses to publish a commit that is no longer the head of main, or a build number that does not rise.
# Both can happen when an old run is approved late or started again.
# Needs GH_TOKEN, GITHUB_REPOSITORY, GITHUB_SHA and BUILD_NUMBER.
set -euo pipefail

: "${BUILD_NUMBER:?}"
head=$(gh api "repos/$GITHUB_REPOSITORY/commits/main" --jq .sha)
if [[ $head != "$GITHUB_SHA" ]]; then
  echo "::error::main has moved on since this run started. Start a new release."
  exit 1
fi

newest=$(gh api --paginate "repos/$GITHUB_REPOSITORY/git/matching-refs/tags/android-v" --jq '.[].ref' |
  sed 's/.*-//' | sort -n | tail -n 1)
if ((BUILD_NUMBER <= ${newest:-0})); then
  echo "::error::Build $BUILD_NUMBER is not newer than the released build $newest. Start a new release."
  exit 1
fi
