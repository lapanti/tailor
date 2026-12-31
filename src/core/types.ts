/** The words of the whole app. Lengths are in millimetres. A size is kept as it was given. */

export type Side = 'left' | 'right';
export type Foot = { length: number | null; width: number | null };
export type Feet = Record<Side, Foot>;

export type SizeSystem = 'EU' | 'UK' | 'US';
export type Size = { system: SizeSystem; value: number };

export const lengthFits = ['short', 'right', 'long'] as const;
export const widthFits = ['narrow', 'right', 'wide'] as const;
export const heelFits = ['right', 'slips', 'rubs'] as const;
export type Fit = {
  length: (typeof lengthFits)[number] | null;
  width: (typeof widthFits)[number] | null;
  heel: (typeof heelFits)[number] | null;
};

/** A pair the user owns. */
export type Pair = {
  id: string;
  brand: string;
  model: string;
  size: Size | null;
  fit: Fit;
  words: string;
};

export const purposes = ['work', 'everyday', 'formal', 'rain', 'winter'] as const;
export type Purpose = (typeof purposes)[number];

export const styles = ['oxford', 'derby', 'brogue', 'loafer', 'boot'] as const;
export type Style = (typeof styles)[number];
export const colours = ['black', 'brown', 'tan', 'burgundy', 'navy'] as const;
export type Colour = (typeof colours)[number];
export const finishes = ['polished', 'matte', 'suede'] as const;
export type Finish = (typeof finishes)[number];
export const toes = ['round', 'almond', 'pointed', 'square'] as const;
export type Toe = (typeof toes)[number];
export const lastWidths = ['narrow', 'standard', 'wide'] as const;
export type LastWidth = (typeof lastWidths)[number];

/** The form a shoe is built on. Whatever the maker does not say stays null. */
export type Last = {
  brand: string;
  name: string;
  width: LastWidth | null;
  /** How many sizes to add to the size worked out from the length of the foot. */
  sizeOffset: number | null;
};

export type Shoe = {
  id: string;
  brand: string;
  model: string;
  last: string | null;
  styles: Style[];
  colour: Colour;
  finish: Finish;
  toe: Toe | null;
  purposes: Purpose[];
  construction: string | null;
  sole: string | null;
  euros: number;
  system: SizeSystem;
  sizesInStock: number[];
  deliversTo: string[];
  url: string | null;
  checked: string;
};

export type Catalogue = { lasts: Last[]; shoes: Shoe[] };

export const rejectReasons = ['price', 'style', 'colour', 'finish', 'toe', 'own', 'other'] as const;
export type RejectReason = (typeof rejectReasons)[number];

/** Something the user has turned down, and how many times. */
export type Dislike =
  | { kind: 'price'; value: number; times: number }
  | { kind: 'style'; value: Style; times: number }
  | { kind: 'colour'; value: Colour; times: number }
  | { kind: 'finish'; value: Finish; times: number }
  | { kind: 'toe'; value: Toe; times: number };

export const emptyFeet: Feet = {
  left: { length: null, width: null },
  right: { length: null, width: null },
};
export const emptyFit: Fit = { length: null, width: null, heel: null };
