import { useEffect } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from './Button';
import licences from './licences.json';
import { space, text, useColors } from './theme';

/** The Open Font License requires its text to travel with the fonts. */
export function Licences({ onClose }: { onClose: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => listener.remove();
  }, [onClose]);

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + space[3], paddingBottom: insets.bottom + space[12] },
      ]}
    >
      <Button kind="plain" label="Takaisin" testID="back" onPress={onClose} />
      <Text
        testID="licences-title"
        accessibilityRole="header"
        style={[text.display, { color: colors.ink }]}
      >
        Lisenssit
      </Text>
      <Text style={[text.body, { color: colors.muted }]}>
        Sovelluksen fontit ovat avoimesti lisensoituja. Lisenssitekstit ovat alkukielellä.
      </Text>
      {licences.map(({ name, licence }) => (
        <View key={name} style={[styles.item, { borderColor: colors.hairline }]}>
          <Text accessibilityRole="header" style={[text.heading, { color: colors.ink }]}>
            {name}
          </Text>
          <Text style={[text.small, { color: colors.muted }]}>{unwrap(licence)}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

/** Joins the lines that the licence file breaks at about 80 characters, which is wider than a phone. */
export function unwrap(licence: string): string {
  return licence.replace(/^(?!-)(.{55,})\n(?=[^\n-])/gm, '$1 ');
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: space[6],
    gap: space[4],
  },
  item: {
    borderTopWidth: 1,
    paddingTop: space[4],
    marginTop: space[4],
    gap: space[2],
  },
});
