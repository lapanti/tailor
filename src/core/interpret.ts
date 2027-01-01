import { footRange, isSize } from './sizes';
import type {
  Fit,
  Pair,
  Purpose,
  RejectReason,
  Shoe,
  Side,
  Size,
  SizeSystem,
  Style,
} from './types';
import { phraseBook, tokenise, type Token } from './words';

/**
 * Turns a sentence into the fields of one screen, with rules only. The user always checks the fields,
 * so a strange word does not matter unless it may turn the meaning around ("not too tight"). Then
 * nothing uncertain is filled in and the caller may ask a language model or the user.
 */
export type Reading<Fields> =
  /** `ignored` are words that the rules do not know and that looked harmless. */
  | { status: 'understood'; fields: Fields; ignored: string[] }
  /** The words are clear but something is missing. `fields` is safe to show. */
  | { status: 'ask'; ask: Ask; fields: Fields }
  /** `fields` has only what is certain whatever the other words mean. */
  | { status: 'unsure'; words: string[]; fields: Fields };

export type Ask = 'side' | 'unit' | 'shoeSize' | 'measureAgain' | 'system' | 'which' | 'why';

const fillers = (words: string) => new Set(words.split(' '));

const common = fillers(
  'a an and the um uh er erm so well ok okay oh i am is it its are was that this they them these those ' +
    'my mine me have has had got think say would please thanks of on in at to with for about roughly',
);

const without = (tokens: Token[], ...sets: Set<string>[]) =>
  tokens.filter((token) => !('word' in token && sets.some((set) => set.has(token.word))));

/** Words that can turn a sentence around or compare two things. The rules do not guess around them. */
const turning =
  'not no never nothing none neither nor without except unless if other another than instead before ' +
  'previously half double twice sorry wait actually mean same different difference';

const show = (token: Token) => ('word' in token ? token.word : String(token.number));

// The answer to "Did I get that right?"

const yes = fillers('yes yep yeah yup correct right sure perfect great exactly good fine');
const politeness = fillers('that is it all the looks ok okay thanks thank you please um uh oh');

export function readAnswer(sentence: string): 'yes' | 'no' | null {
  const tokens = tokenise(sentence);
  if (tokens.length === 0) return null;
  const text = tokens.map(show).join(' ');
  if (/^(ok|okay|go ahead|yes go ahead|yes please)$/.test(text)) return 'yes';
  if (
    /^(no|nope|wrong|no it is not|not right|that not right|that is not right|not quite|change it)$/.test(
      text,
    )
  ) {
    return 'no';
  }
  const rest = without(tokens, politeness);
  return rest.length > 0 && rest.every((token) => 'word' in token && yes.has(token.word))
    ? 'yes'
    : null;
}

// The answer to a question with buttons

const choiceFillers = fillers('foot feet one 1 pair shoe shoes size no yes please only in');

/** The place of the only choice that the sentence names, and nothing else. */
export function readChoice(sentence: string, choices: string[][]): number | null {
  const key = (text: string) => {
    const words = tokenise(text).map(show);
    return words.filter((word) => !common.has(word) && !choiceFillers.has(word)).join(' ');
  };
  const said = key(sentence);
  if (!said) return null;
  const found = choices.flatMap((names, index) =>
    names.some((name) => key(name) === said) ? [index] : [],
  );
  return found.length === 1 ? found[0]! : null;
}

/** What a list of choices can be called besides its names. */
export const places = (count: number, index: number) => [
  ['first', 'second', 'third'][index] ?? '',
  ...(index === count - 1 ? ['last'] : []),
];

// Feet

type Dimension = 'length' | 'width';
export type Measurement = { side: Side | 'both' | null; dimension: Dimension; millimetres: number };
export type FeetFocus = { side: Side; dimension: Dimension };

const perUnit = { mm: 1, cm: 10, inch: 25.4 } as const;
type Unit = keyof typeof perUnit;

const feetWord = phraseBook<
  | { unit: Unit }
  | { side: Side | 'both' }
  | { before: Dimension }
  | { after: Dimension }
  | { repair: true }
>({
  mm: { unit: 'mm' },
  mil: { unit: 'mm' },
  mils: { unit: 'mm' },
  millimetre: { unit: 'mm' },
  millimetres: { unit: 'mm' },
  millimeter: { unit: 'mm' },
  millimeters: { unit: 'mm' },
  cm: { unit: 'cm' },
  cms: { unit: 'cm' },
  centimetre: { unit: 'cm' },
  centimetres: { unit: 'cm' },
  centimeter: { unit: 'cm' },
  centimeters: { unit: 'cm' },
  inch: { unit: 'inch' },
  inches: { unit: 'inch' },
  left: { side: 'left' },
  right: { side: 'right' },
  both: { side: 'both' },
  each: { side: 'both' },
  long: { before: 'length' },
  'in length': { before: 'length' },
  'heel to toe': { before: 'length' },
  wide: { before: 'width' },
  across: { before: 'width' },
  broad: { before: 'width' },
  'in width': { before: 'width' },
  length: { after: 'length' },
  width: { after: 'width' },
  'no wait': { repair: true },
  'no sorry': { repair: true },
  sorry: { repair: true },
  mean: { repair: true },
  actually: { repair: true },
  'make that': { repair: true },
});
const feetFillers = fillers(
  'a an and the um uh so is it its i am are was my think say foot feet about',
);
const feetTurning = fillers(
  `${turning} shorter longer bigger smaller wider narrower minus plus less more almost nearly between ` +
    'quarter quarters size sizes wear uk us eu',
);

type Item = { value: number; unit: Unit | null; dimension: Dimension | null; side: Said };
type Said = Side | 'both' | null;

const plausible = (millimetres: number, dimension: Dimension) =>
  millimetres >= footRange[dimension].min && millimetres <= footRange[dimension].max;

export function readFeet(sentence: string, focus?: FeetFocus): Reading<Measurement[]> {
  // "Right, so it's 27.5" does not name a foot.
  const tokens = without(tokenise(sentence.replace(/^\s*right(,| so\b)/i, ' ')), feetFillers);
  const nothing = (words: string[]) => ({ status: 'unsure' as const, words, fields: [] });
  const items: Item[] = [];
  const strange: string[] = [];
  let side: Said = null;
  let sideUsed = true;
  let dimension: Dimension | null = null;
  const firstNumber = tokens.findIndex((token) => 'number' in token);
  const firstSide = tokens.findIndex(
    (token) => 'word' in token && ['left', 'right', 'both', 'each'].includes(token.word),
  );
  // "27.5 on the left" names the foot after the number, "left is 27.5" before it.
  const sideComesAfter = firstSide > firstNumber;

  for (let at = 0; at < tokens.length;) {
    const token = tokens[at]!;
    if ('number' in token) {
      items.push({
        value: token.number,
        unit: null,
        dimension,
        side: sideComesAfter ? null : side,
      });
      sideUsed = true;
      dimension = null;
      at += 1;
      continue;
    }
    const found = feetWord(tokens, at);
    if (!found) {
      if (!(at === 0 && token.word === 'no')) strange.push(token.word);
      at += 1;
      continue;
    }
    at = found.next;
    const { value } = found;
    const last = items.at(-1);
    if ('unit' in value) {
      if (!last || last.unit) return nothing(sentence.split(/\s+/));
      last.unit = value.unit;
    } else if ('before' in value) {
      // "Across the widest part it's 10" says it before the number.
      if (!last) dimension = value.before;
      else if (last.dimension) return nothing(sentence.split(/\s+/));
      else last.dimension = value.before;
    } else if ('after' in value) {
      dimension = value.after;
    } else if ('repair' in value) {
      items.pop();
    } else if (sideComesAfter) {
      const open = items.filter((item) => item.side === null);
      if (open.length === 0) return nothing(sentence.split(/\s+/));
      for (const item of open) item.side = value.side;
    } else {
      if (!sideUsed) return nothing(sentence.split(/\s+/));
      side = value.side;
      sideUsed = false;
    }
  }
  if (strange.some((word) => feetTurning.has(word))) {
    const measured = items.length === 1 ? resolveUnits(items) : null;
    return measured && 'ask' in measured && measured.ask === 'shoeSize'
      ? { status: 'ask', ask: 'shoeSize', fields: [] }
      : nothing(strange);
  }
  if (items.length === 0 || !sideUsed || dimension) return nothing(sentence.split(/\s+/));

  for (const item of items) {
    if (focus && item.side === null) item.side = focus.side;
    if (focus && item.dimension === null && items.length === 1) item.dimension = focus.dimension;
  }
  const measured = resolveUnits(items);
  if ('ask' in measured) return { status: 'ask', ask: measured.ask, fields: [] };

  const seen = new Set<string>();
  for (const { side: foot, dimension: what } of measured.list) {
    const feet = foot === 'both' ? ['left', 'right'] : [foot ?? 'unknown'];
    for (const one of feet) {
      if (seen.has(one + what)) return nothing(sentence.split(/\s+/));
      seen.add(one + what);
    }
  }
  return measured.list.some((item) => item.side === null)
    ? { status: 'ask', ask: 'side', fields: measured.list }
    : { status: 'understood', fields: measured.list, ignored: strange };
}

/** A unit that was not said is accepted only when no other unit makes sense. */
function resolveUnits(items: Item[]): { list: Measurement[] } | { ask: Ask } {
  const said = items.find((item) => item.unit)?.unit;
  const measureAll = (unit: Unit): Measurement[] | null => {
    const list: Measurement[] = [];
    for (const item of items) {
      const millimetres = Math.round(item.value * perUnit[item.unit ?? unit]);
      const fits = (['length', 'width'] as const).filter(
        (dimension) =>
          (item.dimension ?? dimension) === dimension && plausible(millimetres, dimension),
      );
      if (fits.length !== 1) return null;
      list.push({ side: item.side, dimension: fits[0]!, millimetres });
    }
    return list;
  };
  if (said) {
    const list = measureAll(said);
    return list ? { list } : { ask: 'measureAgain' };
  }
  const metric = [measureAll('cm'), measureAll('mm')].filter((list) => list !== null);
  const inches = measureAll('inch');
  if (metric.length === 1 && !inches) return { list: metric[0]! };
  if (metric.length > 0 || inches) return { ask: 'unit' };
  return {
    ask: items.some(({ value }) => value >= 35 && value <= 50) ? 'shoeSize' : 'measureAgain',
  };
}

// One pair

export type PairFields = {
  brand?: string;
  model?: string;
  size?: Size;
  /** A number that is a size in a system that was not said. */
  sizeNumber?: number;
  fit?: Partial<Fit>;
};
export type Name = { brand: string; model: string };

const systems: Record<string, SizeSystem> = {
  eu: 'EU',
  european: 'EU',
  euro: 'EU',
  uk: 'UK',
  british: 'UK',
  us: 'US',
  american: 'US',
};
const pairFillers = fillers(
  'but bit slightly little too very really quite rather pretty just also still size sizes pair shoes ' +
    'shoe feel feels across though also some wear own bought pairs when walk which',
);
// A strange word about the fit means that the rules missed something that matters.
const pairTurning = fillers(
  `${turning} toe toes heel heels width length left foot feet side sides instep hurt hurts pain painful ` +
    'sore snug big small large roomy room smaller bigger wider narrower longer shorter tighter looser badly hardly barely wrong used first time day',
);
const slips = { heel: 'slips' } as const;
const narrow = { width: 'narrow' } as const;
const fitWord = phraseBook<Partial<Fit> | 'good'>({
  // The name of a width or a time, and not how the shoe feels.
  'wide fit': {},
  'narrow fit': {},
  'long as': {},
  tight: narrow,
  narrow,
  'tight toes': narrow,
  'tight toe': narrow,
  'toes hit': { length: 'short' },
  'toes touch': { length: 'short' },
  'good length': { length: 'right' },
  'right length': { length: 'right' },
  'good width': { width: 'right' },
  'right width': { width: 'right' },
  'fits like glove': 'good',
  'fit like glove': 'good',
  'tight width': narrow,
  squeeze: narrow,
  'squeeze feet': narrow,
  'pinch toes': narrow,
  'pinch toe': narrow,
  'pinches toes': narrow,
  'pinches toe': narrow,
  wide: { width: 'wide' },
  loose: { width: 'wide' },
  long: { length: 'long' },
  short: { length: 'short' },
  'length right': { length: 'right' },
  'length fine': { length: 'right' },
  'length good': { length: 'right' },
  'length perfect': { length: 'right' },
  'width right': { width: 'right' },
  'width fine': { width: 'right' },
  'width good': { width: 'right' },
  'width perfect': { width: 'right' },
  'heel slips': slips,
  'heel slip': slips,
  'heel lifts': slips,
  'heel comes out': slips,
  'heels slip': slips,
  'slips heel': slips,
  'slip heel': slips,
  'heel loose': slips,
  'loose heel': slips,
  'heel rubs': { heel: 'rubs' },
  'blisters heel': { heel: 'rubs' },
  'heels rub': { heel: 'rubs' },
  'rubs heel': { heel: 'rubs' },
  'rub heel': { heel: 'rubs' },
  'heel stays put': { heel: 'right' },
  'heel fine': { heel: 'right' },
  'heel good': { heel: 'right' },
  fits: 'good',
  fit: 'good',
  'fits perfectly': 'good',
  'fit perfectly': 'good',
  'fits fine': 'good',
  'fit fine': 'good',
  'fits great': 'good',
  'fit great': 'good',
  'fits right': 'good',
  right: 'good',
  perfect: 'good',
});

export function readPair(
  sentence: string,
  names: Name[],
  current?: Pick<Pair, 'brand' | 'model'>,
): Reading<PairFields> {
  const tokens = without(tokenise(sentence), common, pairFillers);
  const nameAt = nameReader(names);
  const fields: PairFields = {};
  const strange: string[] = [];
  const ownMaker = Boolean(current?.brand) && !names.some(({ brand }) => brand === current?.brand);
  const rightShoe = /\b(the|my) right\b(?! (length|width|size|fit))/i.test(sentence);
  let modelOnly = false;
  let conflict = false;
  let good = false;

  const setFit = (fit: Partial<Fit>) => {
    if (Object.keys(fit).length === 0) return;
    for (const key of Object.keys(fit) as (keyof Fit)[]) {
      const before = fields.fit?.[key];
      if (before && before !== fit[key]) conflict = true;
    }
    fields.fit = { ...fields.fit, ...fit };
  };
  const setSize = (value: number, system: SizeSystem | null) => {
    if (fields.size || fields.sizeNumber !== undefined) conflict = true;
    // No men's UK or US size is this large, so the number itself tells the system.
    const known = system ?? (value >= 36 ? 'EU' : null);
    if (known && isSize({ system: known, value })) fields.size = { system: known, value };
    else if (!known && isSize({ system: 'UK', value })) fields.sizeNumber = value;
    else strange.push(String(value));
  };

  for (let at = 0; at < tokens.length;) {
    const name = nameAt(tokens, at);
    if (name) {
      if ((fields.brand && fields.brand !== name.value.brand) || fields.model) conflict = true;
      if (name.value.modelOnly) modelOnly = true;
      // The maker that the user has already given stands.
      if (!(name.value.modelOnly && ownMaker)) fields.brand = name.value.brand;
      if (name.value.model) fields.model = name.value.model;
      at = name.next;
      continue;
    }
    const token = tokens[at]!;
    const next = tokens[at + 1];
    if ('number' in token) {
      const system = next && 'word' in next ? systems[next.word] : undefined;
      setSize(token.number, system ?? null);
      at += system ? 2 : 1;
      continue;
    }
    const system = Object.hasOwn(systems, token.word) ? systems[token.word]! : null;
    if (system && next && 'number' in next) {
      setSize(next.number, system);
      at += 2;
      continue;
    }
    if (token.word === 'not') {
      // "It was the Kempton, not the Aldwych."
      const wrong = nameAt(tokens, at + 1);
      if (wrong && current && fields.model && wrong.value.model === current.model) {
        at = wrong.next;
        continue;
      }
    }
    if (token.word === 'right' && rightShoe) {
      strange.push('foot');
      at += 1;
      continue;
    }
    const fit = fitWord(tokens, at);
    if (fit) {
      if (fit.value === 'good') good = true;
      else setFit(fit.value);
      at = fit.next;
      continue;
    }
    if (!(at === 0 && token.word === 'no')) strange.push(token.word);
    at += 1;
  }

  // "Loake Derby": the rules know a Derby, but by another maker than the one they did not recognise.
  if (modelOnly && !ownMaker && strange.length > 0) {
    const { size, sizeNumber } = fields;
    const sized = { ...(size && { size }), ...(sizeNumber !== undefined && { sizeNumber }) };
    return { status: 'unsure', words: strange, fields: conflict ? {} : sized };
  }
  const empty = Object.keys(fields).length === 0 && !good;
  if (strange.some((word) => pairTurning.has(word) || /\d/.test(word)) || conflict || empty) {
    const { fit: _, ...certain } = fields;
    return { status: 'unsure', words: strange, fields: conflict ? {} : certain };
  }
  // "Fits well, but the heel slips": the exception wins.
  if (good) fields.fit = { length: 'right', width: 'right', ...fields.fit };
  if (fields.sizeNumber !== undefined) return { status: 'ask', ask: 'system', fields };
  return { status: 'understood', fields, ignored: strange };
}

function nameReader(names: Name[]) {
  const entries: Record<string, Name & { modelOnly?: boolean }> = {};
  const key = (text: string) => without(tokenise(text), common, pairFillers).map(show).join(' ');
  for (const { brand } of names) {
    const word = key(brand);
    if (!word) continue;
    entries[word] = { brand, model: '' };
    entries[`${word}s`] = { brand, model: '' };
  }
  const models = new Map<string, Name | null>();
  for (const name of names) {
    const word = key(name.model);
    if (!word) continue;
    entries[`${key(name.brand)} ${word}`] = name;
    entries[`${key(name.brand)} ${word}s`] = name;
    // Two brands may have a model of the same name. Then the name alone says too little.
    models.set(word, models.has(word) ? null : name);
  }
  for (const [word, name] of models) {
    if (name && !(word in entries)) entries[word] = { ...name, modelOnly: true };
  }
  const read = phraseBook(entries);
  return (tokens: Token[], at: number) =>
    read(
      tokens.map((token) => ({ word: show(token) })),
      at,
    );
}

// What the shoes are for

const purposeFillers = fillers(
  'need want new shoes shoe pair some something find show looking look good wear also but them get buy or',
);
// "I already have winter boots" is not a wish for them.
const purposeTurning = fillers(`${turning} already plenty enough less too hate anything`);
const ownedShoes = /\bi( have|'ve|’ve)( got)? (\w+ ){0,3}(shoes|boots)\b/i;
const purposeWord = phraseBook<Purpose>({
  work: 'work',
  office: 'work',
  business: 'work',
  job: 'work',
  client: 'work',
  clients: 'work',
  meeting: 'work',
  meetings: 'work',
  interview: 'work',
  interviews: 'work',
  daily: 'everyday',
  'every day': 'everyday',
  everyday: 'everyday',
  casual: 'everyday',
  weekend: 'everyday',
  weekends: 'everyday',
  formal: 'formal',
  wedding: 'formal',
  weddings: 'formal',
  funeral: 'formal',
  suit: 'formal',
  'black tie': 'formal',
  tuxedo: 'formal',
  party: 'formal',
  parties: 'formal',
  rain: 'rain',
  rainy: 'rain',
  rains: 'rain',
  raining: 'rain',
  pouring: 'rain',
  waterproof: 'rain',
  puddles: 'rain',
  wet: 'rain',
  winter: 'winter',
  snow: 'winter',
  snowy: 'winter',
  ice: 'winter',
  icy: 'winter',
});

export function readPurposes(sentence: string): Reading<Purpose[]> {
  const tokens = without(tokenise(sentence), common, purposeFillers);
  const found = new Set<Purpose>();
  const strange: string[] = [];
  for (let at = 0; at < tokens.length;) {
    const purpose = purposeWord(tokens, at);
    if (purpose) found.add(purpose.value);
    else strange.push(show(tokens[at]!));
    at = purpose?.next ?? at + 1;
  }
  const unclear = ownedShoes.test(sentence) || strange.some((word) => purposeTurning.has(word));
  return unclear || found.size === 0
    ? { status: 'unsure', words: strange, fields: [] }
    : { status: 'understood', fields: [...found], ignored: strange };
}

// The country

const countryFillers = fillers('live living from country deliver send no yes home');

/** Names are in the language of the app. Two countries in one sentence are none. */
export function readCountry(sentence: string, names: Record<string, string>): string | null {
  const tokens = without(tokenise(sentence), common, countryFillers);
  const [token] = tokens;
  if (tokens.length !== 1 || !token) return null;
  const word = show(token);
  return Object.keys(names).find((code) => names[code]!.toLowerCase() === word) ?? null;
}

// Turning down a suggestion

export type Rejection = { shoeId?: string; reason?: RejectReason; style?: Style };

const rejectFillers = fillers(
  'too bit little very really quite rather just looks look feels no suggestion shoe shoes pair because',
);
// Praise may be about another pair than the blame.
const rejectTurning = fillers(
  `${turning} like love prefer keep fine good great perfect problem both all either others most least ` +
    'many enough plenty cheap cheaper',
);
const styleNames: Record<string, Style> = {
  oxford: 'oxford',
  oxfords: 'oxford',
  derby: 'derby',
  derbies: 'derby',
  brogue: 'brogue',
  brogues: 'brogue',
  loafer: 'loafer',
  loafers: 'loafer',
  boot: 'boot',
  boots: 'boot',
};
const styleWord = phraseBook(styleNames);
const dislike = phraseBook<true>({
  'do not like': true,
  'did not like': true,
  'do not want': true,
  'can not stand': true,
  'not keen': true,
  'not fan': true,
  'not into': true,
  hate: true,
  dislike: true,
  'no more': true,
});
const reasonWord = phraseBook<RejectReason>({
  price: 'price',
  expensive: 'price',
  pricey: 'price',
  dear: 'price',
  costs: 'price',
  cost: 'price',
  money: 'price',
  style: 'style',
  'not style': 'style',
  dainty: 'style',
  chunky: 'style',
  plain: 'style',
  fussy: 'style',
  colour: 'colour',
  color: 'colour',
  'wrong colour': 'colour',
  'wrong color': 'colour',
  dark: 'colour',
  light: 'colour',
  shiny: 'finish',
  glossy: 'finish',
  pointy: 'toe',
  pointed: 'toe',
  toe: 'toe',
  toes: 'toe',
  'shape toe': 'toe',
  own: 'own',
  'already have': 'own',
  'have already': 'own',
  'already got': 'own',
  'got already': 'own',
});
/** What can be disliked by name. Without "I don't like" these may only say which pair is meant. */
const lookWord = phraseBook<RejectReason>({
  black: 'colour',
  brown: 'colour',
  tan: 'colour',
  burgundy: 'colour',
  navy: 'colour',
  suede: 'finish',
  matte: 'finish',
  polished: 'finish',
});
const placePhrase = phraseBook<number>({
  first: 0,
  second: 1,
  third: 2,
  middle: 1,
  last: -1,
  'number 1': 0,
  'number 2': 1,
  'number 3': 2,
});
const placeWord = (tokens: Token[], at: number) =>
  placePhrase(
    tokens.map((token) => ({ word: show(token) })),
    at,
  );
const rejectWord = phraseBook<true>({
  reject: true,
  'not me': true,
  remove: true,
  'get rid': true,
  drop: true,
  'take away': true,
  skip: true,
});

const not = phraseBook<true>({ not: true });

export function readRejection(
  sentence: string,
  shown: Shoe[],
  focusId?: string,
): Reading<Rejection> {
  const rejectCommon = new Set([...common].filter((word) => !['me', 'have', 'got'].includes(word)));
  const tokens = without(tokenise(sentence), rejectCommon, rejectFillers);
  // "Not that one" says no more than the button does.
  if (tokens.length === 1 && show(tokens[0]!) === 'not') tokens[0] = { word: 'reject' };
  const nameAt = nameReader(shown);
  const targets = new Set<string>();
  const reasons = new Set<RejectReason>();
  const strange: string[] = [];
  let style: Style | undefined;
  let place = false;
  let rejected = false;
  // A name or a place that fits none of the pairs, and one that fits more than one.
  let lost = false;
  let several = false;

  for (let at = 0; at < tokens.length;) {
    const name = nameAt(tokens, at);
    if (name) {
      const same = shown.filter(
        (shoe) =>
          shoe.brand === name.value.brand && (!name.value.model || shoe.model === name.value.model),
      );
      if (same.length === 1) targets.add(same[0]!.id);
      else several = true;
      at = name.next;
      continue;
    }
    const where = placeWord(tokens, at);
    if (where) {
      const shoe = shown.at(where.value);
      place = true;
      if (shoe) targets.add(shoe.id);
      else lost = true;
      at = where.next;
      continue;
    }
    const verb = dislike(tokens, at);
    const all = verb && styleWord(tokens, verb.next);
    if (all) {
      reasons.add('style');
      style = all.value;
      at = all.next;
      continue;
    }
    const kind = styleWord(tokens, at);
    if (kind) {
      const same = shown.filter((shoe) => shoe.styles.includes(kind.value));
      if (same.length === 1) targets.add(same[0]!.id);
      else if (same.length > 1) several = true;
      else lost = true;
      at = kind.next;
      continue;
    }
    const reason = verb
      ? (reasonWord(tokens, verb.next) ?? lookWord(tokens, verb.next))
      : reasonWord(tokens, at);
    if (reason) {
      reasons.add(reason.value);
      at = reason.next;
      continue;
    }
    const reject = rejectWord(tokens, at) ?? verb ?? not(tokens, at);
    // "Not the first one", "I don't like the first one" and "I don't want that".
    const aimed =
      reject &&
      (reject.next === tokens.length ||
        nameAt(tokens, reject.next) ||
        placeWord(tokens, reject.next) ||
        rejectWord(tokens, at));
    if (reject && aimed) {
      rejected = true;
      at = reject.next;
      continue;
    }
    strange.push(show(tokens[at]!));
    at += 1;
  }

  const unclear = lost || strange.some((word) => rejectTurning.has(word) || word === '1');
  const empty = targets.size === 0 && reasons.size === 0 && !rejected && !several;
  if (unclear || empty || targets.size > 1 || reasons.size > 1) {
    return { status: 'unsure', words: strange, fields: {} };
  }
  const reason = [...reasons][0];
  let shoeId = [...targets][0];
  if (style && !shoeId) {
    const same = shown.filter((shoe) => shoe.styles.includes(style!));
    shoeId = same.find((shoe) => shoe.id === focusId)?.id;
    if (!shoeId && same.length === 1) shoeId = same[0]!.id;
    if (!shoeId) return { status: 'ask', ask: 'which', fields: { reason, style } };
  }
  if (!shoeId && !place && !several) shoeId = focusId;
  const fields: Rejection = {
    ...(shoeId && { shoeId }),
    ...(reason && { reason }),
    ...(style && { style }),
  };
  if (!shoeId) return { status: 'ask', ask: 'which', fields };
  const shoe = shown.find(({ id }) => id === shoeId);
  if (style && !shoe?.styles.includes(style))
    return { status: 'unsure', words: [style], fields: {} };
  if (!reason) return { status: 'ask', ask: 'why', fields };
  return { status: 'understood', fields, ignored: strange };
}
