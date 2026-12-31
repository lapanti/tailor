import { sizeRange } from './sizes';
import {
  colours,
  finishes,
  lastWidths,
  purposes,
  styles,
  toes,
  type Catalogue,
  type Last,
  type Purpose,
  type Shoe,
  type SizeSystem,
  type Style,
} from './types';

/** The countries of the EU, where the app is used first. */
export const euCountries =
  'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' ');

const last = (
  brand: string,
  name: string,
  width: Last['width'],
  sizeOffset: number | null,
): Last => ({ brand, name, width, sizeOffset });

type Made = Pick<Shoe, 'brand' | 'model' | 'last' | 'colour' | 'finish' | 'toe' | 'euros'> &
  Partial<Shoe> & { styles: Style[]; purposes: Purpose[] };

const everySize = Array.from({ length: 17 }, (_, index) => 39 + index / 2);

const shoe = (made: Made): Shoe => ({
  id: `${made.brand}-${made.model}`.toLowerCase().replaceAll(' ', '-'),
  construction: 'Goodyear welted',
  sole: 'Leather',
  system: 'EU',
  sizesInStock: everySize,
  deliversTo: euCountries,
  url: null,
  checked: '2026-12-31',
  ...made,
});

/** Invented makers and shoes, so that the app can be tried without anyone's real data. */
export const demoCatalogue: Catalogue = {
  lasts: [
    last('Lestola', 'L1', 'standard', 0),
    last('Lestola', 'L4', 'wide', 0),
    last('Kaarna', 'K7', 'narrow', 0.5),
    last('Kaarna', 'K9', 'wide', -0.5),
    last('Rantti', 'R2', 'standard', -0.5),
    last('Pohjanen', 'P3', 'standard', null),
  ],
  shoes: [
    shoe({
      brand: 'Lestola',
      model: 'Oxford',
      last: 'L1',
      styles: ['oxford'],
      purposes: ['work', 'formal'],
      colour: 'black',
      finish: 'polished',
      toe: 'almond',
      euros: 310,
    }),
    shoe({
      brand: 'Lestola',
      model: 'Derby',
      last: 'L1',
      styles: ['derby'],
      purposes: ['work', 'everyday'],
      colour: 'brown',
      finish: 'matte',
      toe: 'round',
      euros: 295,
    }),
    shoe({
      brand: 'Lestola',
      model: 'Harbour',
      last: 'L4',
      styles: ['derby'],
      purposes: ['work', 'everyday', 'rain'],
      colour: 'brown',
      finish: 'matte',
      toe: 'round',
      sole: 'Rubber',
      euros: 320,
    }),
    shoe({
      brand: 'Lestola',
      model: 'Chapel',
      last: 'L4',
      styles: ['oxford'],
      purposes: ['work', 'formal'],
      colour: 'black',
      finish: 'polished',
      toe: 'round',
      euros: 335,
    }),
    shoe({
      brand: 'Kaarna',
      model: 'Boot',
      last: 'K7',
      styles: ['boot'],
      purposes: ['everyday', 'rain', 'winter'],
      colour: 'brown',
      finish: 'matte',
      toe: 'almond',
      sole: 'Rubber',
      euros: 390,
    }),
    shoe({
      brand: 'Kaarna',
      model: 'Drover',
      last: 'K9',
      styles: ['boot'],
      purposes: ['everyday', 'rain', 'winter'],
      colour: 'tan',
      finish: 'matte',
      toe: 'round',
      sole: 'Rubber',
      euros: 380,
    }),
    shoe({
      brand: 'Kaarna',
      model: 'Slipper',
      last: 'K7',
      styles: ['loafer'],
      purposes: ['work', 'everyday'],
      colour: 'burgundy',
      finish: 'polished',
      toe: 'almond',
      euros: 280,
    }),
    shoe({
      brand: 'Rantti',
      model: 'Field',
      last: 'R2',
      styles: ['boot'],
      purposes: ['everyday', 'rain', 'winter'],
      colour: 'black',
      finish: 'matte',
      toe: 'round',
      sole: 'Rubber',
      euros: 340,
    }),
    shoe({
      brand: 'Rantti',
      model: 'Clerk',
      last: 'R2',
      styles: ['derby'],
      purposes: ['work', 'formal'],
      colour: 'black',
      finish: 'polished',
      toe: 'almond',
      euros: 260,
    }),
    shoe({
      brand: 'Rantti',
      model: 'Orchard',
      last: 'R2',
      styles: ['derby', 'brogue'],
      purposes: ['work', 'everyday'],
      colour: 'tan',
      finish: 'polished',
      toe: 'almond',
      euros: 275,
    }),
    shoe({
      brand: 'Pohjanen',
      model: 'Penny',
      last: 'P3',
      styles: ['loafer'],
      purposes: ['work', 'everyday'],
      colour: 'tan',
      finish: 'suede',
      toe: 'round',
      construction: null,
      euros: 220,
    }),
    shoe({
      brand: 'Pohjanen',
      model: 'Sleet',
      last: null,
      styles: ['boot'],
      purposes: ['everyday', 'rain', 'winter'],
      colour: 'navy',
      finish: 'suede',
      toe: null,
      construction: null,
      sole: 'Rubber',
      euros: 210,
    }),
  ],
};

class Mistake extends Error {}

/**
 * Reads a catalogue that the user has typed for himself. It stays on the device. The message says
 * where the first mistake is.
 */
export function parseCatalogue(json: string): { catalogue: Catalogue } | { mistake: string } {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return { mistake: 'This is not JSON.' };
  }
  try {
    const root = object(data, 'the catalogue');
    const lasts = array(root.lasts, 'lasts').map((item, index): Last => {
      const at = `lasts[${index}]`;
      const one = object(item, at);
      return {
        brand: text(one.brand, `${at}.brand`),
        name: text(one.name, `${at}.name`),
        width: maybe(one.width, (value) => oneOf(value, lastWidths, `${at}.width`)),
        sizeOffset: maybe(one.sizeOffset, (value) => number(value, -3, 3, `${at}.sizeOffset`)),
      };
    });
    const shoes = array(root.shoes, 'shoes').map((item, index): Shoe => {
      const at = `shoes[${index}]`;
      const one = object(item, at);
      const brand = text(one.brand, `${at}.brand`);
      const model = text(one.model, `${at}.model`);
      const system = oneOf(one.system, ['EU', 'UK', 'US'] as const, `${at}.system`) as SizeSystem;
      const { min, max } = sizeRange[system];
      const lastName = maybe(one.last, (value) => text(value, `${at}.last`));
      if (lastName && !lasts.some((form) => form.brand === brand && form.name === lastName)) {
        throw new Mistake(`${at}.last is not in the list of lasts for ${brand}.`);
      }
      return {
        id: `${brand}-${model}-${text(one.colour, `${at}.colour`)}`.toLowerCase(),
        brand,
        model,
        last: lastName,
        styles: list(one.styles, styles, `${at}.styles`),
        colour: oneOf(one.colour, colours, `${at}.colour`),
        finish: oneOf(one.finish, finishes, `${at}.finish`),
        toe: maybe(one.toe, (value) => oneOf(value, toes, `${at}.toe`)),
        purposes: list(one.purposes, purposes, `${at}.purposes`),
        construction: maybe(one.construction, (value) => text(value, `${at}.construction`)),
        sole: maybe(one.sole, (value) => text(value, `${at}.sole`)),
        euros: number(one.euros, 1, 10_000, `${at}.euros`),
        system,
        sizesInStock: array(one.sizesInStock, `${at}.sizesInStock`).map((value) =>
          number(value, min, max, `${at}.sizesInStock`),
        ),
        deliversTo:
          one.deliversTo === 'EU'
            ? euCountries
            : list(one.deliversTo, euCountries, `${at}.deliversTo`),
        url: maybe(one.url, (value) => link(value, `${at}.url`)),
        checked: day(one.checked, `${at}.checked`),
      };
    });
    if (shoes.length === 0) throw new Mistake('shoes is empty.');
    const twice = shoes.find(({ id }, index) => shoes.findIndex((one) => one.id === id) !== index);
    if (twice) throw new Mistake(`${twice.brand} ${twice.model} is there twice in one colour.`);
    return { catalogue: { lasts, shoes } };
  } catch (error) {
    if (error instanceof Mistake) return { mistake: error.message };
    throw error;
  }
}

function object(value: unknown, at: string): Record<string, unknown> {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  throw new Mistake(`${at} is not an object.`);
}

function array(value: unknown, at: string): unknown[] {
  if (Array.isArray(value)) return value;
  throw new Mistake(`${at} is not a list.`);
}

function text(value: unknown, at: string): string {
  if (typeof value === 'string' && value.trim()) return value.trim();
  throw new Mistake(`${at} is missing.`);
}

function number(value: unknown, min: number, max: number, at: string): number {
  if (typeof value === 'number' && value >= min && value <= max) return value;
  throw new Mistake(`${at} must be a number from ${min} to ${max}.`);
}

function oneOf<Value extends string>(value: unknown, all: readonly Value[], at: string): Value {
  if (all.includes(value as Value)) return value as Value;
  throw new Mistake(`${at} must be one of: ${all.join(', ')}.`);
}

function list<Value extends string>(value: unknown, all: readonly Value[], at: string): Value[] {
  const items = array(value, at).map((item) => oneOf(item, all, at));
  if (items.length === 0) throw new Mistake(`${at} is empty.`);
  return items;
}

function link(value: unknown, at: string): string {
  if (typeof value === 'string' && /^https:\/\/[^\s/]+\.[^\s]+$/.test(value)) return value;
  throw new Mistake(`${at} must start with https://.`);
}

function day(value: unknown, at: string): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  throw new Mistake(`${at} must be a date such as 2026-12-31.`);
}

const maybe = <Value>(value: unknown, read: (value: unknown) => Value): Value | null =>
  value === null || value === undefined ? null : read(value);
