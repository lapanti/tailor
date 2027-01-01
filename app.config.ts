import type { ExpoConfig } from 'expo/config';

import packageJson from './package.json';

/** Play and App Store reject a build number they have already seen, so CI passes a rising one. */
function buildNumber(): number {
  const raw = process.env.BUILD_NUMBER ?? '1';
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 2_100_000_000) {
    throw new Error(`BUILD_NUMBER must be an integer from 1 to 2100000000, got "${raw}"`);
  }
  return value;
}

/** Each weight is a family of its own. The names are the fonts' PostScript names, which iOS requires. */
const fonts = {
  'EBGaramond-Regular': 'eb-garamond/400Regular/EBGaramond_400Regular.ttf',
  'EBGaramond-Medium': 'eb-garamond/500Medium/EBGaramond_500Medium.ttf',
  'HankenGrotesk-Regular': 'hanken-grotesk/400Regular/HankenGrotesk_400Regular.ttf',
  'HankenGrotesk-Medium': 'hanken-grotesk/500Medium/HankenGrotesk_500Medium.ttf',
};
const fontFiles = Object.entries(fonts).map(([fontFamily, file]) => ({
  fontFamily,
  path: `./node_modules/@expo-google-fonts/${file}`,
}));

const config: ExpoConfig = {
  name: 'tailor',
  slug: 'tailor',
  version: packageJson.version,
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: 'fi.lavanti.tailor',
    buildNumber: String(buildNumber()),
    supportsTablet: true,
  },
  android: {
    package: 'fi.lavanti.tailor',
    // The app says that measurements stay on the device, so they must not go to a cloud backup.
    allowBackup: false,
    versionCode: buildNumber(),
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    [
      'expo-speech-recognition',
      {
        microphonePermission: 'Lets you talk instead of filling in the fields.',
        speechRecognitionPermission: 'Turns what you say into text for the fields.',
      },
    ],
    [
      'expo-font',
      {
        android: {
          fonts: fontFiles.map(({ fontFamily, path }) => ({
            fontFamily,
            fontDefinitions: [{ path, weight: 400 }],
          })),
        },
        ios: { fonts: fontFiles.map(({ path }) => path) },
      },
    ],
  ],
  extra: {
    commit: process.env.GIT_COMMIT ?? 'local',
  },
};

export default config;
