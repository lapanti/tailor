/// <reference types="node" />
import { readFileSync } from 'node:fs';

import appConfig from '../../app.config';
import libraries from '../libraries.json';
import licences from '../licences.json';
import { unwrap } from '../Licences';
import { colors, text } from '../theme';

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [low = 0, high = 0] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

describe.each(['light', 'dark'] as const)('%s colours', (theme) => {
  const c = colors[theme];

  test.each(['chalk', 'surface', 'cloth'] as const)('are legible on %s', (ground) => {
    for (const name of ['ink', 'muted', 'oxblood', 'fits', 'doubt'] as const) {
      expect(contrast(c[name], c[ground])).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(c.control, c[ground])).toBeGreaterThanOrEqual(3);
  });

  test('are legible on a filled button', () => {
    expect(contrast(c.onInk, c.ink)).toBeGreaterThanOrEqual(4.5);
  });
});

test('every font in a text style is built into the app', () => {
  const config = JSON.stringify(appConfig.plugins);
  for (const { fontFamily } of Object.values(text)) {
    expect(config).toContain(`"fontFamily":"${fontFamily}"`);
  }
});

test('every built-in font has its current licence text in the app', () => {
  const packages = new Set(
    [...JSON.stringify(appConfig.plugins).matchAll(/@expo-google-fonts\/[a-z-]+/g)].map(
      ([name]) => name,
    ),
  );
  expect(licences.map((item) => item.package).sort()).toEqual([...packages].sort());
  for (const item of licences) {
    expect(item.licence).toBe(readFileSync(`node_modules/${item.package}/LICENSE_FONT`, 'utf8'));
  }
});

test('unwrapping a licence changes only line breaks', () => {
  for (const { licence } of [...licences, ...libraries]) {
    expect(unwrap(licence).replace(/\s+/g, ' ')).toBe(licence.replace(/\s+/g, ' '));
  }
});
