import { demoCatalogue } from '../catalogue';
import { readFeet, readPair, readPurposes, readRejection } from '../interpret';
import type { Shoe } from '../types';
import sentences from './sentences.json';

/**
 * 200 invented sentences. They were written by someone who had not seen the rules, and each has the
 * answer that a careful listener would give. The rules were adjusted with them afterwards, so the
 * numbers below guard against getting worse. They do not tell how well the rules do with new sentences.
 */

const names = demoCatalogue.shoes.map(({ brand, model }) => ({ brand, model }));
const shown = ['rantti-orchard', 'lestola-derby', 'pohjanen-penny'].map((id): Shoe =>
  demoCatalogue.shoes.find((shoe) => shoe.id === id)!,
);

function read(screen: string, text: string): { status: string; answer: unknown } {
  if (screen === 'feet') {
    const { status, fields } = readFeet(text);
    return { status, answer: fields };
  }
  if (screen === 'pair') {
    const { status, fields } = readPair(text, names);
    const { sizeNumber, ...rest } = fields;
    return { status, answer: sizeNumber ? { ...rest, size: { value: sizeNumber } } : rest };
  }
  if (screen === 'purpose') {
    const { status, fields } = readPurposes(text);
    return { status, answer: fields };
  }
  const { status, fields } = readRejection(text, shown);
  return { status, answer: { shoe: fields.shoeId, reason: fields.reason } };
}

/** The same text for the same content, whatever the order, and without empty fields. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).sort().join()}]`;
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  const entries = Object.entries(value).filter(([, item]) => item !== null && item !== undefined);
  return `{${entries
    .map(([key, item]) => `${key}:${canonical(item)}`)
    .sort()
    .join()}}`;
}

test('the rules read most sentences right and hardly any wrong', () => {
  let right = 0;
  const wrong: string[] = [];
  for (const { screen, text, expected } of sentences) {
    const { status, answer } = read(screen, text);
    if (status === 'unsure') continue;
    if (canonical(answer) === canonical(expected)) right += 1;
    else if (status === 'understood') wrong.push(text);
  }
  expect(right).toBeGreaterThanOrEqual(130);
  expect(wrong).toEqual([
    'it is for my job I am meeting clients every day',
    "come rain or shine I'm in a suit at the office so it's work shoes I'm after",
  ]);
});
