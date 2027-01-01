import { type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from './Button';
import { strings } from './strings';
import { radius, space, text, useColors } from './theme';

type ScreenProps = {
  title: string;
  testID?: string;
  onBack?: () => void;
  step?: number;
  children: ReactNode;
  /** Always in sight at the bottom, so that a question is seen together with the fields. */
  footer?: ReactNode;
};

export function Screen({ title, testID = 'title', onBack, step, children, footer }: ScreenProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={styles.fill} behavior="padding">
      <ScrollView
        contentContainerStyle={[
          styles.screen,
          {
            paddingTop: insets.top + (onBack ? space[2] : space[12]),
            paddingBottom: footer ? space[6] : insets.bottom + space[6],
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {onBack ? (
          <View style={styles.top}>
            <Button kind="plain" label={strings.back} testID="back" onPress={onBack} />
            {step ? <Small>{strings.step(step)}</Small> : null}
          </View>
        ) : null}
        <Text
          testID={testID}
          accessibilityRole="header"
          style={[text.display, { color: colors.ink }]}
        >
          {title}
        </Text>
        {children}
      </ScrollView>
      {footer ? (
        // With large text the footer itself can be taller than its share, so it scrolls too.
        <ScrollView
          style={styles.footer}
          contentContainerStyle={[
            styles.footerContent,
            { borderColor: colors.hairline, paddingBottom: insets.bottom + space[4] },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {footer}
        </ScrollView>
      ) : null}
    </KeyboardAvoidingView>
  );
}

export function Body({ children, muted }: { children: ReactNode; muted?: boolean }) {
  const colors = useColors();
  return <Text style={[text.body, { color: muted ? colors.muted : colors.ink }]}>{children}</Text>;
}

export function Small({ children, testID }: { children: ReactNode; testID?: string }) {
  const colors = useColors();
  return (
    <Text testID={testID} style={[text.small, { color: colors.muted }]}>
      {children}
    </Text>
  );
}

export function Label({ children }: { children: ReactNode }) {
  const colors = useColors();
  return <Text style={[text.label, { color: colors.ink }]}>{children}</Text>;
}

export function Heading({ children }: { children: ReactNode }) {
  const colors = useColors();
  return (
    <Text accessibilityRole="header" style={[text.heading, { color: colors.ink }]}>
      {children}
    </Text>
  );
}

/** A message that a screen reader says at once. */
export function Notice({ children, testID }: { children: ReactNode; testID?: string }) {
  const colors = useColors();
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.notice, { backgroundColor: colors.cloth }]}
    >
      <Text testID={testID} style={[text.body, { color: colors.ink }]}>
        {children}
      </Text>
    </View>
  );
}

export function Verdict({ kind, children }: { kind: 'fits' | 'doubt'; children: string }) {
  const colors = useColors();
  return <Text style={[text.label, { color: colors[kind] }]}>{children}</Text>;
}

export function Row({ children }: { children: ReactNode }) {
  const colors = useColors();
  return <View style={[styles.row, { borderColor: colors.hairline }]}>{children}</View>;
}

/** A row that opens something. */
export function LinkRow(props: {
  title: string;
  notes?: string[];
  label?: string;
  testID?: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      testID={props.testID}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.row,
        { borderColor: colors.hairline, opacity: pressed ? 0.82 : 1 },
      ]}
    >
      <Text style={[text.heading, { color: colors.ink }]}>{props.title}</Text>
      {props.notes?.map((note) => (
        <Small key={note}>{note}</Small>
      ))}
    </Pressable>
  );
}

export function Fact({ name, value }: { name: string; value: string }) {
  return (
    <Row>
      <View style={styles.fact}>
        <Small>{name}</Small>
        <Label>{value}</Label>
      </View>
    </Row>
  );
}

type FieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  /** A measurement is large and in its own colour. */
  measure?: boolean;
  unit?: string;
};

export function Field({ label, measure, unit, multiline, ...input }: FieldProps) {
  const colors = useColors();
  return (
    <View style={styles.field}>
      <Label>{label}</Label>
      <View style={[styles.box, { borderColor: colors.control, backgroundColor: colors.surface }]}>
        <TextInput
          accessibilityLabel={input.accessibilityLabel ?? label}
          {...input}
          multiline={multiline}
          placeholderTextColor={colors.muted}
          style={[
            styles.input,
            measure ? styles.measure : styles.words,
            multiline && styles.multiline,
            { color: measure ? colors.oxblood : colors.ink },
          ]}
        />
        {unit ? <Small>{unit}</Small> : null}
      </View>
    </View>
  );
}

type ChipsProps<Value extends string> = {
  title: string;
  options: readonly Value[];
  names: Record<Value, string>;
  chosen: Value | null;
  onChoose: (value: Value) => void;
  testID?: string;
};

export function Chips<Value extends string>(props: ChipsProps<Value>) {
  const colors = useColors();
  return (
    <View style={styles.field}>
      <Label>{props.title}</Label>
      <View style={styles.chips}>
        {props.options.map((option) => {
          const on = option === props.chosen;
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${props.title}: ${props.names[option]}`}
              testID={props.testID && `${props.testID}-${option}`}
              onPress={() => props.onChoose(option)}
              style={[
                styles.chip,
                {
                  borderColor: on ? colors.ink : colors.control,
                  backgroundColor: on ? colors.ink : 'transparent',
                },
              ]}
            >
              <Text style={[text.body, { color: on ? colors.onInk : colors.ink }]}>
                {props.names[option]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  screen: {
    flexGrow: 1,
    gap: space[6],
    paddingHorizontal: space[6],
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  footer: { flexGrow: 0, flexShrink: 0, maxHeight: '60%' },
  footerContent: {
    gap: space[3],
    paddingHorizontal: space[6],
    paddingTop: space[4],
    borderTopWidth: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  notice: { padding: space[4] },
  row: { borderTopWidth: 1, paddingVertical: space[4], gap: space[1], minHeight: 48 },
  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: space[4], flexWrap: 'wrap' },
  field: { gap: space[2], flexGrow: 1, flexShrink: 1 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    borderWidth: 1,
    borderRadius: radius.control,
    paddingHorizontal: space[4],
  },
  input: { flex: 1, minWidth: 0, minHeight: 52, padding: 0 },
  measure: {
    fontFamily: text.display.fontFamily,
    fontSize: text.display.fontSize,
    minHeight: 60,
  },
  words: { fontFamily: text.body.fontFamily, fontSize: text.body.fontSize },
  multiline: { minHeight: 84, paddingVertical: space[3], textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  chip: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: space[4],
    borderWidth: 1,
    borderRadius: radius.control,
  },
});
