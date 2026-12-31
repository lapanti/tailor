#!/usr/bin/env bash
# Replaces a bundle's signature with one made with the given key, and proves that no other remains.
# Usage: scripts/sign-bundle.sh <aab>
# Needs KEYSTORE_FILE, KEYSTORE_PASSWORD, KEY_ALIAS and KEY_PASSWORD.
set -euo pipefail

bundle=$1
: "${KEYSTORE_FILE:?}" "${KEYSTORE_PASSWORD:?}" "${KEY_ALIAS:?}" "${KEY_PASSWORD:?}"

if unzip -l "$bundle" 'META-INF/MANIFEST.MF' > /dev/null; then
  zip -q -d "$bundle" 'META-INF/MANIFEST.MF' 'META-INF/*.SF' 'META-INF/*.RSA'
fi
jarsigner -keystore "$KEYSTORE_FILE" -storepass:env KEYSTORE_PASSWORD -keypass:env KEY_PASSWORD \
  -sigalg SHA256withRSA -digestalg SHA-256 "$bundle" "$KEY_ALIAS" > /dev/null

verification=$(jarsigner -verify "$bundle")
[[ $verification == *"jar verified."* ]] || { echo "The signature does not match the bundle" >&2; exit 1; }

fingerprints() { sed -n 's/^[[:space:]]*SHA256: //p'; }
expected=$(keytool -list -v -keystore "$KEYSTORE_FILE" -storepass:env KEYSTORE_PASSWORD -alias "$KEY_ALIAS" | fingerprints)
actual=$(keytool -printcert -jarfile "$bundle" | fingerprints)
if [[ -z $expected || $expected != "$actual" ]]; then
  echo "The bundle is not signed with the given key alone" >&2
  exit 1
fi
echo "Signed $bundle with the given key"
