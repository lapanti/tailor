import type { Size, SizeSystem } from './types';

/**
 * A size number describes the last and not the foot, and the last is longer. The usual formulas assume
 * two sizes of room. Makers differ, so a pair that fits is always better evidence than these.
 * https://en.wikipedia.org/wiki/Shoe_size
 */
const PARIS_POINT = 20 / 3;
const BARLEYCORN = 25.4 / 3;

/** What the measured foot may be, in millimetres. Anything outside is a mistake. */
export const footRange = {
  length: { min: 200, max: 330 },
  width: { min: 75, max: 130 },
} as const;

export const sizeRange: Record<SizeSystem, { min: number; max: number }> = {
  EU: { min: 36, max: 52 },
  UK: { min: 3, max: 16 },
  US: { min: 4, max: 17 },
};

export const isSize = ({ system, value }: Size) =>
  value >= sizeRange[system].min && value <= sizeRange[system].max;

export const toHalf = (value: number) => Math.round(value * 2) / 2;

/** The size that the formulas give for a foot of this length. Not rounded. */
export function sizeForFoot(length: number, system: SizeSystem): number {
  if (system === 'EU') return length / PARIS_POINT + 2;
  const uk = length / BARLEYCORN - 23;
  return system === 'UK' ? uk : uk + 1;
}

/** The nominal length of the last in a shoe of this size. */
export function lastLength({ system, value }: Size): number {
  if (system === 'EU') return value * PARIS_POINT;
  return (value + (system === 'UK' ? 25 : 24)) * BARLEYCORN;
}

/** The same shoe in another system. It goes through the last, never through the foot. Not rounded. */
export function convertSize(size: Size, system: SizeSystem): number {
  if (size.system === system) return size.value;
  const length = lastLength(size);
  if (system === 'EU') return length / PARIS_POINT;
  return length / BARLEYCORN - (system === 'UK' ? 25 : 24);
}
