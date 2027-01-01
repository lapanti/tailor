import { penalty } from './preferences';
import { estimateShape, lastOf, type Shape } from './shape';
import { convertSize, sizeForFoot, toHalf } from './sizes';
import type { Catalogue, Dislike, Feet, Last, LastWidth, Pair, Purpose, Shoe, Size } from './types';

export type SizeBasis =
  /** The user owns a pair on the same last. */
  | { kind: 'sameLast'; pair: Pair }
  /** The length of the foot and the size advice for the last. */
  | { kind: 'advice' }
  /** The length of the foot alone. */
  | { kind: 'foot' }
  /** Another pair that has the right length, converted between makers. */
  | { kind: 'otherPair'; pair: Pair };

export type WidthMatch = 'match' | 'near' | 'unknown';

export type Suggestion = {
  shoe: Shoe;
  size: Size;
  basis: SizeBasis;
  width: WidthMatch;
  /** True when both the size and the width rest on something the user or the maker has said. */
  sure: boolean;
  /** False when the user's own shoes point to another size. */
  agrees: boolean;
  score: number;
};

export const leftOutReasons = ['delivery', 'size', 'stock', 'width'] as const;
export type LeftOut = (typeof leftOutReasons)[number];

export type Result = {
  suggestions: Suggestion[];
  /** Why the other shoes for this purpose are not shown. */
  leftOut: Record<LeftOut, number>;
};

export type Request = {
  purposes: Purpose[];
  country: string;
  feet: Feet;
  pairs: Pair[];
  dislikes: Dislike[];
  /** Shoes that have been turned down. */
  rejected: string[];
  catalogue: Catalogue;
};

const step: Record<LastWidth, number> = { narrow: 0, standard: 1, wide: 2 };

/** Plain rules, so the same answers always give the same suggestions in the same order. */
export function recommend(request: Request): Result {
  const { catalogue, pairs, dislikes } = request;
  const shape = estimateShape(request.feet, pairs, catalogue);
  const leftOut: Result['leftOut'] = { delivery: 0, size: 0, stock: 0, width: 0 };
  const suggestions: Suggestion[] = [];

  for (const shoe of catalogue.shoes) {
    if (!request.purposes.every((purpose) => shoe.purposes.includes(purpose))) continue;
    if (request.rejected.includes(shoe.id)) continue;
    if (!shoe.deliversTo.includes(request.country)) {
      leftOut.delivery += 1;
      continue;
    }
    const last = lastFor(shoe, catalogue);
    const width = matchWidth(shape, last, pairs, catalogue);
    if (width === 'no') {
      leftOut.width += 1;
      continue;
    }
    const found = findSize(shoe, last, shape, pairs, catalogue);
    if (!found) {
      leftOut.size += 1;
      continue;
    }
    if (!shoe.sizesInStock.includes(found.value)) {
      leftOut.stock += 1;
      continue;
    }
    const proven = found.basis.kind === 'sameLast' || found.basis.kind === 'advice';
    const sure = proven && found.agrees && width === 'match';
    const score =
      { sameLast: 6, advice: 3, otherPair: 1, foot: 0 }[found.basis.kind] +
      { match: 3, near: 0, unknown: 0 }[width] +
      (found.agrees ? 0 : -2) -
      penalty(dislikes, shoe);
    suggestions.push({
      shoe,
      size: { system: shoe.system, value: found.value },
      basis: found.basis,
      width,
      sure,
      agrees: found.agrees,
      score,
    });
  }
  suggestions.sort((a, b) => b.score - a.score || (a.shoe.id < b.shoe.id ? -1 : 1));
  return { suggestions, leftOut };
}

function lastFor(shoe: Shoe, catalogue: Catalogue): Last | null {
  if (!shoe.last) return null;
  return (
    catalogue.lasts.find(({ brand, name }) => brand === shoe.brand && name === shoe.last) ?? null
  );
}

const isSame = (a: Last | null, b: Last | null) =>
  a !== null && b !== null && a.brand === b.brand && a.name === b.name;

function matchWidth(
  shape: Shape,
  last: Last | null,
  pairs: Pair[],
  catalogue: Catalogue,
): WidthMatch | 'no' {
  // What he has worn himself is better evidence than any estimate.
  const worn = pairs.filter((pair) => isSame(lastOf(pair, catalogue), last));
  if (worn.some(({ fit }) => fit.width === 'right')) return 'match';
  if (worn.some(({ fit }) => fit.width === 'wide' && fit.length !== 'long')) return 'no';
  if (worn.some(({ fit }) => fit.width === 'narrow' && fit.length !== 'short')) return 'no';
  if (!last?.width || !shape.width) return 'unknown';
  const difference = Math.abs(step[last.width] - step[shape.width]);
  return difference === 0 ? 'match' : difference === 1 ? 'near' : 'no';
}

type Found = { value: number; basis: SizeBasis; agrees: boolean };

function findSize(
  shoe: Shoe,
  last: Last | null,
  shape: Shape,
  pairs: Pair[],
  catalogue: Catalogue,
): Found | null {
  const { system } = shoe;
  const sized = pairs.filter((pair) => pair.size !== null);
  const rightLength = sized.filter(({ fit }) => fit.length === 'right');
  const convert = (pair: Pair) => toHalf(convertSize(pair.size!, system));

  const onSameLast = sized.filter((pair) => isSame(lastOf(pair, catalogue), last));
  const proven = onSameLast.find(({ fit }) => fit.length === 'right');
  if (proven) {
    const agrees = proven.size!.system === system;
    return { value: convert(proven), basis: { kind: 'sameLast', pair: proven }, agrees };
  }

  // A size he has found too long or too short on this last rules out itself and all beyond it.
  const tried = (fit: 'short' | 'long') =>
    onSameLast.filter((pair) => pair.fit.length === fit).map(convert);
  const low = Math.max(...tried('short')) + 0.5;
  const high = Math.min(...tried('long')) - 0.5;
  if (low > high) return null;
  const within = (value: number) => Math.min(Math.max(value, low), high);

  const other = rightLength[0];
  if (shape.length !== null) {
    const known = last?.sizeOffset ?? null;
    const estimate = toHalf(sizeForFoot(shape.length, system) + (known ?? 0));
    const value = within(estimate);
    const agrees = value === estimate && (!other || Math.abs(convert(other) - estimate) <= 1);
    return { value, basis: { kind: known === null ? 'foot' : 'advice' }, agrees };
  }
  if (other) {
    const value = within(convert(other));
    return { value, basis: { kind: 'otherPair', pair: other }, agrees: value === convert(other) };
  }
  return null;
}
