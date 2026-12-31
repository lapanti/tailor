# Design system

Classic, restrained and quiet, like a good tailor: say little, and only after measuring. The values are
in [`src/theme.ts`](../src/theme.ts). Do not write a colour, size or font name anywhere else.

## Rules

- A screen has one main thing, one `display` heading and at most one filled button.
- Separate things with space first and with a `hairline` second. No shadows, gradients or nested cards.
- `oxblood` belongs to a measurement and nothing else.
- `fits` and `doubt` always come with a word, because not everyone can tell colours apart.
- EB Garamond is for headings, garment names and a single measurement. Hanken Grotesk is for the rest.
- Text grows with the phone's setting and is never cut off. The smallest size is 15.
- Anything that can be pressed is at least 48 high.
- Motion is a button fading, a panel rising or a measuring line being drawn, one at a time. Nothing
  bounces. With reduced motion on, show the end state at once.

`src/__tests__/design.test.ts` checks the contrast of both themes and that the fonts and their licences
are in the app.

## Rights

Nothing enters the app without a known licence. Record it here first.

| What                                | Source                              | Licence                   |
| ----------------------------------- | ----------------------------------- | ------------------------- |
| EB Garamond, weights 400 and 500    | `@expo-google-fonts/eb-garamond`    | SIL Open Font License 1.1 |
| Hanken Grotesk, weights 400 and 500 | `@expo-google-fonts/hanken-grotesk` | SIL Open Font License 1.1 |

- The font licence allows commercial use, but its text must come with the app. It is in
  `src/licences.json` and on the Lisenssit screen.
- To add a font, add it to `app.config.ts`, `src/theme.ts`, `src/licences.json` and this table.
- `src/libraries.json` has the licences of the code: npm packages by name, Android libraries by Maven
  group and iPhone libraries by pod. `checks.yml` and `ios.yml` fail when a build contains a library
  that is not there. Add it with the licence text from its own repository, and put libraries with the
  same text together.
- Code that a library has copied into itself is listed by hand, because no build tool reports it. When
  React Native, Hermes, Fresco, Kotlin or zstd is updated, look for new copyright notices in its
  source.
- Never bundle Apple's San Francisco font.
- A shop's photos and texts need the shop's permission. Until then, show our own drawings.
- Write a brand's name as plain text. Do not use logos.
- Care label symbols are GINETEX trademarks, so give care instructions in words.
