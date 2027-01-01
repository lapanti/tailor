import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { duration, radius, space, text, useColors } from './theme';

type Props = {
  label: string;
  onPress: () => void;
  /** At most one filled button on a screen. */
  kind?: 'filled' | 'outlined' | 'plain';
  testID?: string;
  accessibilityLabel?: string;
};

export function Button({ label, onPress, kind = 'filled', testID, accessibilityLabel }: Props) {
  const colors = useColors();
  const reduceMotion = useReduceMotion();
  // React Native Web has no useAnimatedValue.
  const [opacity] = useState(() => new Animated.Value(1));

  const fadeTo = (toValue: number) =>
    Animated.timing(opacity, {
      toValue,
      duration: reduceMotion ? 0 : duration.touch,
      useNativeDriver: true,
    }).start();

  return (
    <Pressable
      accessibilityRole="button"
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onPressIn={() => fadeTo(0.82)}
      onPressOut={() => fadeTo(1)}
    >
      <Animated.View
        style={[
          styles.button,
          kind === 'filled' && { backgroundColor: colors.ink, borderColor: colors.ink },
          kind === 'outlined' && { borderColor: colors.control },
          kind === 'plain' && styles.plain,
          { opacity },
        ]}
      >
        <View style={kind === 'plain' && [styles.underline, { borderColor: colors.ink }]}>
          <Text style={[text.label, { color: kind === 'filled' ? colors.onInk : colors.ink }]}>
            {label}
          </Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce, () => {});
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => listener.remove();
  }, []);
  return reduce;
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[6],
    paddingVertical: space[3],
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: radius.control,
  },
  plain: {
    alignSelf: 'flex-start',
    paddingHorizontal: 0,
  },
  // React Native cannot place a text underline, so the line is a border.
  underline: {
    borderBottomWidth: 1,
  },
});
