# AGENTS.md

Expo and React Native app in strict TypeScript. See `README.md` for commands and the release path.

## Rules

- **Public repository.** Never commit real body or garment measurements, garment photos, size tables
  copied from shops, merchant replies, test participants' data or secrets. Test data is made up.
- Expo changes with every SDK. Read the docs for the installed version
  (`https://docs.expo.dev/versions/v<major>.0.0/`) before using an Expo API.
- Add Expo and React Native packages with `npx expo install`, so versions match the SDK.
- `android/` and `ios/` are generated. Change native settings in `app.config.ts`.
- Read `docs/design.md` before changing anything visible. A font, icon, image or sound needs a known
  licence, recorded there, before it is added.
- The app is for an international market. Its text is in English, in `src/strings.ts`, ready to be
  translated. Code, commits and documentation are in English too.
- `checks.yml` must stay free of secrets, because pull requests from forks run it.
- Pin every GitHub Action to a commit hash with its version in a comment.
- Run `npm run check` before every commit.

## Git

- Work on a branch and open a pull request. History on `main` is linear.
- Commits are GPG-signed and use Conventional Commits, one concern each.
