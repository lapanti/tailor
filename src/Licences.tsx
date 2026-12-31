import { useEffect, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from './Button';
import libraries from './libraries.json';
import fonts from './licences.json';
import { strings } from './strings';
import { space, text, useColors } from './theme';

/** The licences of the fonts and the code require their texts to travel with the app. */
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

  const heading = [text.heading, styles.section, { color: colors.ink }];

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + space[3], paddingBottom: insets.bottom + space[12] },
      ]}
    >
      <Button kind="plain" label={strings.back} testID="back" onPress={onClose} />
      <Text
        testID="licences-title"
        accessibilityRole="header"
        style={[text.display, { color: colors.ink }]}
      >
        {strings.licences.title}
      </Text>
      <Text style={[text.body, { color: colors.muted }]}>{strings.licences.intro}</Text>

      <Text accessibilityRole="header" style={heading}>
        {strings.licences.fonts}
      </Text>
      {fonts.map(({ name, licence }) => (
        <Item key={name} names={name} kind="SIL Open Font License 1.1" licence={licence} />
      ))}

      <Text accessibilityRole="header" style={heading}>
        {strings.licences.libraries}
      </Text>
      {libraries.map(({ title, libraries: names, licence }) => (
        <Item key={licence} names={names.join(', ')} kind={title} licence={licence} />
      ))}
    </ScrollView>
  );
}

type ItemProps = { names: string; kind: string; licence: string };

function Item({ names, kind, licence }: ItemProps) {
  const colors = useColors();
  const [open, setOpen] = useState(false);

  return (
    <View style={[styles.item, { borderColor: colors.hairline }]}>
      <Text style={[text.label, { color: colors.ink }]}>{names}</Text>
      <Text style={[text.small, { color: colors.muted }]}>{kind}</Text>
      <Button
        kind="plain"
        label={open ? strings.licences.hide : strings.licences.show}
        onPress={() => setOpen(!open)}
      />
      {open && <Text style={[text.small, { color: colors.muted }]}>{unwrap(licence)}</Text>}
    </View>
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
  section: {
    marginTop: space[8],
  },
  item: {
    borderTopWidth: 1,
    paddingTop: space[4],
  },
});
