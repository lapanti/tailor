import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Shop } from './Shop';
import { useStore } from './store';
import { useColors } from './theme';

export default function App() {
  const colors = useColors();
  const store = useStore();

  return (
    <SafeAreaProvider>
      <View style={[styles.screen, { backgroundColor: colors.chalk }]}>
        {store ? <Shop {...store} /> : null}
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
