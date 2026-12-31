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
  extra: {
    commit: process.env.GIT_COMMIT ?? 'local',
  },
};

export default config;
