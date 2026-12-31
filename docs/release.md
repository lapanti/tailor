# Releasing

## One-time setup (account owner)

The application id `fi.lavanti.tailor` cannot be changed after the first upload to Google Play. Decide
on the final name before that.

Create the upload key and keep an offline copy of the file and its password:

```bash
keytool -genkeypair -keystore upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
```

Add these secrets to the `production` environment, not to the repository:

| Secret                      | Content                                                       |
| --------------------------- | ------------------------------------------------------------- |
| `UPLOAD_KEYSTORE_BASE64`    | `base64 -w0 upload.jks`                                       |
| `KEYSTORE_PASSWORD`         | Password of the key file                                      |
| `KEY_ALIAS`                 | `upload`                                                      |
| `KEY_PASSWORD`              | Password of the key; the same as the file's for a PKCS12 file |
| `PLAY_SERVICE_ACCOUNT_JSON` | Service account key with release access to this app only      |

Google may require the first bundle to be uploaded by hand in Play Console. Until the app's store
setup is finished, Google accepts only draft releases, so the workflow uploads a draft that you
publish to testers in Play Console. Afterwards, set the repository variable `PLAY_RELEASE_STATUS` to
`completed` to skip that step.

## Release

1. Raise `version` in `package.json` with `npm version <version> --no-git-tag-version` and merge it.
2. Start **Release to internal testing** from `main`.
3. Approve the `production` deployment when the checks have passed.
4. Install the build from Google Play and compare the version, build number and commit on the start
   screen with the run and its tag, `android-v<version>-<build>`.

The build number is the workflow's run number times 100 plus the attempt. A run is refused after
approval if `main` has moved on or a newer build has been released; start a new release instead.

If the upload step fails, look in Play Console before running it again: the bundle may have arrived.
In that case create the tag by hand. If only the tag job fails, run just that job again.

## When something goes wrong

| Problem                                    | What to do                                                                                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| A bad release is in testing                | Fix it or revert the commit, then release again. Google Play cannot go back to a lower build number.                                              |
| A bad release is rolling out in production | Halt the rollout in Play Console, then release a fix. A track's first release cannot be halted.                                                   |
| The upload key is lost or leaked           | Request an upload key reset in Play Console, then replace the four key secrets. Users are not affected, because Google holds the app signing key. |
| The service account key has leaked         | Delete the key in Google Cloud, create a new one and replace the secret.                                                                          |

Over-the-air updates and crash reports are not set up yet; they have their own issue.

## iPhone, later

TestFlight needs a paid Apple Developer account (USD 99 a year), an app entry in App Store Connect, signing
certificates and, for distribution in the EU, a declared trader status.
