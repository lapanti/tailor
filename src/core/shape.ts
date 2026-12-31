import type { Catalogue, Feet, Last, LastWidth, Pair } from './types';

/** What the feet and the user's own shoes say about the last that would suit him. */
export type Clue =
  | { from: 'feet'; tells: LastWidth }
  | { from: 'pair'; pair: Pair; tells: LastWidth; lastKnown: boolean }
  | { from: 'heel'; pair: Pair };

export type Shape = {
  /** Millimetres, from the longer foot. */
  length: number | null;
  width: LastWidth | null;
  narrowHeel: boolean;
  /** `good` needs a pair that fits on a last whose width is known. */
  confidence: 'good' | 'rough' | 'none';
  clues: Clue[];
};

export const longerFoot = ({ left, right }: Feet) => larger(left.length, right.length);
export const widerFoot = ({ left, right }: Feet) => larger(left.width, right.width);

function larger(a: number | null, b: number | null): number | null {
  if (a === null || b === null) return a ?? b;
  return Math.max(a, b);
}

/**
 * The usual width of a man's foot of this length and how much it varies, worked out from the open
 * ANSUR II survey of 4,082 men in the US Army. They are not our users, so this only gives a first guess.
 */
const usualWidth = (length: number) => 38.1 + 0.235 * length;
const WIDTH_SPREAD = 4.2;

const step: Record<LastWidth, number> = { narrow: -1, standard: 0, wide: 1 };
const widthAt = (value: number): LastWidth =>
  value > 0.5 ? 'wide' : value < -0.5 ? 'narrow' : 'standard';

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The last of a pair the user owns, when the catalogue knows the model. */
export function lastOf(pair: Pick<Pair, 'brand' | 'model'>, catalogue: Catalogue): Last | null {
  const shoe = catalogue.shoes.find(
    ({ brand, model }) => same(brand, pair.brand) && same(model, pair.model),
  );
  if (!shoe?.last) return null;
  return (
    catalogue.lasts.find(({ brand, name }) => same(brand, shoe.brand) && same(name, shoe.last!)) ??
    null
  );
}

export function estimateShape(feet: Feet, pairs: Pair[], catalogue: Catalogue): Shape {
  const length = longerFoot(feet);
  const width = widerFoot(feet);
  const clues: Clue[] = [];
  const votes: { value: number; weight: number }[] = [];
  let fits = false;

  if (length !== null && width !== null) {
    const difference = width - usualWidth(length);
    const value = difference > WIDTH_SPREAD ? 1 : difference < -WIDTH_SPREAD ? -1 : 0;
    votes.push({ value, weight: 1 });
    clues.push({ from: 'feet', tells: widthAt(value) });
  }

  for (const pair of pairs) {
    if (pair.fit.heel === 'slips') clues.push({ from: 'heel', pair });
    const feel = pair.fit.width;
    if (!feel) continue;
    // In a shoe of the wrong length the foot sits at the wrong place, so its width says little.
    if (feel === 'narrow' && pair.fit.length === 'short') continue;
    if (feel === 'wide' && pair.fit.length === 'long') continue;
    const last = lastOf(pair, catalogue);
    const known = last?.width ?? null;
    // An unknown last that fits could be of any width.
    if (feel === 'right' && !known) continue;
    const base = known ? step[known] : 0;
    const value = Math.max(
      -1,
      Math.min(1, base + (feel === 'narrow' ? 1 : feel === 'wide' ? -1 : 0)),
    );
    votes.push({ value, weight: known ? (feel === 'right' ? 4 : 2) : 1 });
    clues.push({ from: 'pair', pair, tells: widthAt(value), lastKnown: known !== null });
    if (feel === 'right') fits = true;
  }

  const weight = votes.reduce((sum, vote) => sum + vote.weight, 0);
  const average = votes.reduce((sum, vote) => sum + vote.value * vote.weight, 0) / (weight || 1);
  return {
    length,
    width: weight > 0 ? widthAt(average) : null,
    narrowHeel: clues.some(({ from }) => from === 'heel'),
    confidence: weight === 0 ? 'none' : fits ? 'good' : 'rough',
    clues,
  };
}
