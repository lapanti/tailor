import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Button } from './Button';
import { Shop } from './Shop';
import { useStore } from './store';
import { strings } from './strings';
import { useColors } from './theme';
import { Body, Screen } from './ui';

export default function App() {
  const colors = useColors();
  const store = useStore();

  return (
    <SafeAreaProvider>
      <View style={[styles.screen, { backgroundColor: colors.chalk }]}>
        {store && 'retry' in store ? (
          <Screen
            title={strings.unreadable.title}
            footer={<Button label={strings.unreadable.retry} onPress={store.retry} />}
          >
            <Body muted>{strings.unreadable.body}</Body>
          </Screen>
        ) : null}
        {store && 'saved' in store ? <Shop {...store} /> : null}
      </View>
      <StatusBar style="auto" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
