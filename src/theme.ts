import { useColorScheme, type TextStyle } from 'react-native';

/** The values of the design system. docs/design.md says how to use them. */
const light = {
  chalk: '#F6F7F7',
  surface: '#FFFFFF',
  cloth: '#E6E9EB',
  hairline: '#CFD5D9',
  control: '#727D88',
  ink: '#141C28',
  onInk: '#F6F7F7',
  muted: '#54606C',
  oxblood: '#6E1F2E',
  fits: '#1D5A5E',
  doubt: '#7F4B00',
};

export type Colors = typeof light;

const dark: Colors = {
  chalk: '#10161F',
  surface: '#18202B',
  cloth: '#222C39',
  hairline: '#33404F',
  control: '#7E8C9A',
  ink: '#EEF1F3',
  onInk: '#10161F',
  muted: '#A3AFBB',
  oxblood: '#E0A0A8',
  fits: '#8CC7C8',
  doubt: '#E3B574',
};

export const colors = { light, dark };

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 6: 24, 8: 32, 12: 48, 18: 72 } as const;

export const radius = { control: 3, panel: 14 } as const;

export const duration = { touch: 120, move: 280, measure: 600 } as const;

/**
 * A weight is chosen by its family name, never with fontWeight. The line heights are at least the
 * font's natural height, because Android and iOS place text differently in a tighter line.
 */
export const text = {
  figure: { fontFamily: 'EBGaramond-Regular', fontSize: 64, lineHeight: 84, letterSpacing: -1.3 },
  display: { fontFamily: 'EBGaramond-Regular', fontSize: 34, lineHeight: 45, letterSpacing: -0.3 },
  heading: { fontFamily: 'EBGaramond-Medium', fontSize: 26, lineHeight: 34 },
  body: { fontFamily: 'HankenGrotesk-Regular', fontSize: 17, lineHeight: 26 },
  label: { fontFamily: 'HankenGrotesk-Medium', fontSize: 17, lineHeight: 24 },
  small: { fontFamily: 'HankenGrotesk-Regular', fontSize: 15, lineHeight: 22 },
} satisfies Record<string, TextStyle>;
