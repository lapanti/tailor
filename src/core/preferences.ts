import type { Dislike, RejectReason, Shoe, Style } from './types';

/** What a rejection teaches. "Own" and "other" teach nothing beyond hiding the shoe itself. */
export function learn(
  dislikes: Dislike[],
  shoe: Shoe,
  reason: RejectReason,
  style?: Style,
): Dislike[] {
  const fresh = lesson(shoe, reason, style);
  if (!fresh) return dislikes;
  const old = dislikes.find(
    (one) => one.kind === fresh.kind && (one.kind === 'price' || one.value === fresh.value),
  );
  if (!old) return [...dislikes, fresh];
  return dislikes.map((one) => {
    if (one !== old) return one;
    if (one.kind !== 'price' || fresh.kind !== 'price') return { ...one, times: one.times + 1 };
    return { ...one, value: Math.min(one.value, fresh.value), times: one.times + 1 };
  });
}

/** Null when nothing certain can be learned. */
export function lesson(shoe: Shoe, reason: RejectReason, style?: Style): Dislike | null {
  const times = 1;
  switch (reason) {
    case 'price':
      return { kind: 'price', value: shoe.euros, times };
    case 'style': {
      // A brogued derby turned down for its style does not say which of the two was wrong.
      const value = style ?? (shoe.styles.length === 1 ? shoe.styles[0] : undefined);
      return value ? { kind: 'style', value, times } : null;
    }
    case 'colour':
      return { kind: 'colour', value: shoe.colour, times };
    case 'finish':
      return { kind: 'finish', value: shoe.finish, times };
    case 'toe':
      return shoe.toe ? { kind: 'toe', value: shoe.toe, times } : null;
    default:
      return null;
  }
}

export function applies(dislike: Dislike, shoe: Shoe): boolean {
  switch (dislike.kind) {
    case 'price':
      return shoe.euros >= dislike.value;
    case 'style':
      return shoe.styles.includes(dislike.value);
    case 'colour':
      return shoe.colour === dislike.value;
    case 'finish':
      return shoe.finish === dislike.value;
    case 'toe':
      return shoe.toe === dislike.value;
  }
}

/** One rejection changes little. The same reason twice clearly changes the order. */
export const penalty = (dislikes: Dislike[], shoe: Shoe) =>
  dislikes
    .filter((dislike) => applies(dislike, shoe))
    .reduce((sum, { times }) => sum + (times === 1 ? 1 : 4), 0);
