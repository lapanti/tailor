# tailor

A phone app for people who want good clothes but do not enjoy shopping for them. It starts from
something you already own and like, and aims to find a good match you can buy.

**Status:** a first version for the owner's own testing. It finds men's leather shoes that fit: you give
the size of your feet and the shoes you wear, by hand or by voice, and it suggests three pairs. The shoes
in it are made up, and you can [add your own list](docs/catalogue.md). See
[how it works](docs/how-it-works.md) and the [issues](https://github.com/lapanti/tailor/issues).

## Develop

Needs Node 24. Java 17 and the Android SDK are needed only to build the Android app locally.

| Task             | Command           |
| ---------------- | ----------------- |
| Install          | `npm ci`          |
| Run in a browser | `npm run web`     |
| Run on Android   | `npm run android` |
| All checks       | `npm run check`   |
| Format           | `npm run format`  |

Built with Expo SDK 58, the latest stable release when the project started on 31 December 2026.
SDK 59 was still in beta. The `android/` and `ios/` folders are generated and never committed.

## How a change reaches a phone

1. A pull request runs [Checks](.github/workflows/checks.yml): lint, types, unit tests, a web build, a
   signed store bundle made with a throwaway key, and a release APK that must start on an Android
   emulator. The APK can be downloaded from the run.
2. The owner starts [Release to internal testing](.github/workflows/release.yml) from `main`. The checks
   run again on that commit and then wait for approval.
3. After approval the bundle is signed, uploaded to Google Play's internal track and tagged.

The [iPhone version](.github/workflows/ios.yml) is built for the simulator every week.

See [docs/release.md](docs/release.md) for setup and for what to do when a release goes wrong.

## Design

[docs/design.md](docs/design.md) has the rules for the app's look and the licences of its fonts.

## Contributing

This repository is public. Real personal measurements, garment photos, size tables copied from shops and
secrets must never be committed, and test data is made up. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

No licence is granted. The code is public to read, and all rights are reserved. See [LICENSE](LICENSE).
