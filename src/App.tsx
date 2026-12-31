import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, useColorScheme, View } from 'react-native';

import { toBuildInfo } from './buildInfo';

const info = toBuildInfo({
  nativeVersion: Application.nativeApplicationVersion,
  nativeBuild: Application.nativeBuildVersion,
  configVersion: Constants.expoConfig?.version,
  commit: Constants.expoConfig?.extra?.commit,
});

export default function App() {
  if (!__DEV__) throw new Error('Deliberate crash in release builds');
  const dark = useColorScheme() === 'dark';
  const color = dark ? '#f5f5f4' : '#1c1917';

  return (
    <View style={[styles.container, { backgroundColor: dark ? '#1c1917' : '#fafaf9' }]}>
      <Text testID="title" accessibilityRole="header" style={[styles.title, { color }]}>
        Hei maailma
      </Text>
      <Text testID="version" style={{ color }}>
        Versio {info.version} ({info.build})
      </Text>
      <Text testID="commit" style={{ color }}>
        Muutos {info.commit}
      </Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '600',
  },
});
