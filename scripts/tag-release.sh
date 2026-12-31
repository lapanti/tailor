#!/usr/bin/env bash
# Tags the released commit. A tag that is already on this commit counts as success.
# Needs GH_TOKEN, GITHUB_REPOSITORY, GITHUB_SHA and TAG.
set -euo pipefail

: "${TAG:?}"
existing=$(gh api "repos/$GITHUB_REPOSITORY/git/matching-refs/tags/$TAG" \
  --jq ".[] | select(.ref == \"refs/tags/$TAG\") | .object.sha")
if [[ -z $existing ]]; then
  gh api "repos/$GITHUB_REPOSITORY/git/refs" -f ref="refs/tags/$TAG" -f sha="$GITHUB_SHA" --silent
elif [[ $existing != "$GITHUB_SHA" ]]; then
  echo "::error::Tag $TAG is already on another commit"
  exit 1
fi
echo "Tagged $GITHUB_SHA as $TAG"
