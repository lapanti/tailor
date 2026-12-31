import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { toBuildInfo } from './buildInfo';
import { Button } from './Button';
import { Licences } from './Licences';
import { strings } from './strings';
import { space, text, useColors } from './theme';

const info = toBuildInfo({
  nativeVersion: Application.nativeApplicationVersion,
  nativeBuild: Application.nativeBuildVersion,
  configVersion: Constants.expoConfig?.version,
  commit: Constants.expoConfig?.extra?.commit,
});

export default function App() {
  const colors = useColors();
  const [showLicences, setShowLicences] = useState(false);
  const closeLicences = useCallback(() => setShowLicences(false), []);

  return (
    <SafeAreaProvider>
      <View style={[styles.screen, { backgroundColor: colors.chalk }]}>
        {showLicences ? (
          <Licences onClose={closeLicences} />
        ) : (
          <Home onShowLicences={() => setShowLicences(true)} />
        )}
      </View>
      <StatusBar style="auto" />
    </SafeAreaProvider>
  );
}

function Home({ onShowLicences }: { onShowLicences: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const small = [text.small, { color: colors.muted }];

  return (
    <View
      style={[
        styles.home,
        { paddingTop: insets.top + space[18], paddingBottom: insets.bottom + space[6] },
      ]}
    >
      <View style={styles.greeting}>
        <Text
          testID="title"
          accessibilityRole="header"
          style={[text.display, { color: colors.ink }]}
        >
          {strings.home.title}
        </Text>
        <Text testID="version" style={small}>
          {strings.home.version(info.version, info.build)}
        </Text>
        <Text testID="commit" style={small}>
          {strings.home.commit(info.commit)}
        </Text>
      </View>
      <Button
        kind="outlined"
        label={strings.licences.title}
        testID="licences"
        onPress={onShowLicences}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  home: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: space[6],
  },
  greeting: {
    gap: space[2],
  },
});
