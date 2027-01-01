import { demoCatalogue, parseCatalogue } from '../catalogue';
import { learn } from '../preferences';
import { recommend, type Request } from '../recommend';
import { estimateShape } from '../shape';
import { convertSize, sizeForFoot } from '../sizes';
import { emptyFeet, emptyFit, type Dislike, type Feet, type Pair } from '../types';

const feet = (length: number, width: number): Feet => ({
  left: { length, width },
  right: { length: length - 2, width: width - 1 },
});

const pair = (brand: string, model: string, value: number, fit: Partial<Pair['fit']>): Pair => ({
  id: `${brand}-${model}`,
  brand,
  model,
  size: { system: 'EU', value },
  fit: { ...emptyFit, ...fit },
  words: '',
});

const request = (more: Partial<Request> = {}): Request => ({
  purposes: ['work'],
  country: 'FI',
  feet: feet(270, 101),
  pairs: [],
  dislikes: [],
  rejected: [],
  catalogue: demoCatalogue,
  ...more,
});

const ids = (more?: Partial<Request>) =>
  recommend(request(more)).suggestions.map(({ shoe }) => shoe.id);

describe('sizes', () => {
  test('follow the published formulas', () => {
    expect(sizeForFoot(270, 'EU')).toBeCloseTo(42.5);
    expect(sizeForFoot(270, 'UK')).toBeCloseTo(8.89, 2);
    expect(sizeForFoot(270, 'US')).toBeCloseTo(9.89, 2);
  });

  test('of a shoe are converted through the last and not through the foot', () => {
    expect(convertSize({ system: 'UK', value: 9 }, 'EU')).toBeCloseTo(43.18, 2);
    expect(convertSize({ system: 'EU', value: 43.18 }, 'US')).toBeCloseTo(10, 2);
  });
});

describe('the shape', () => {
  test('starts from the feet alone', () => {
    expect(estimateShape(feet(270, 101), [], demoCatalogue)).toMatchObject({
      length: 270,
      width: 'standard',
      confidence: 'rough',
    });
    expect(estimateShape(feet(270, 110), [], demoCatalogue).width).toBe('wide');
    expect(estimateShape(feet(270, 94), [], demoCatalogue).width).toBe('narrow');
    expect(estimateShape(emptyFeet, [], demoCatalogue)).toMatchObject({
      width: null,
      confidence: 'none',
    });
  });

  test('trusts a pair that fits more than the tape', () => {
    const pairs = [pair('Lestola', 'Harbour', 42.5, { length: 'right', width: 'right' })];
    expect(estimateShape(feet(270, 101), pairs, demoCatalogue)).toMatchObject({
      width: 'wide',
      confidence: 'good',
    });
  });

  test('does not blame the width of a shoe that is too short', () => {
    const pairs = [pair('Lestola', 'Derby', 41, { length: 'short', width: 'narrow' })];
    const shape = estimateShape(feet(270, 101), pairs, demoCatalogue);
    expect(shape.width).toBe('standard');
    expect(shape.clues).toHaveLength(1);
  });

  test('says nothing about width from a fitting pair whose last is unknown', () => {
    const pairs = [pair('Someone', 'Else', 42, { length: 'right', width: 'right' })];
    expect(estimateShape(emptyFeet, pairs, demoCatalogue).width).toBeNull();
  });
});

describe('suggestions', () => {
  test('are the same every time and for the right purpose only', () => {
    expect(ids()).toEqual(ids());
    const { suggestions } = recommend(request({ purposes: ['work', 'formal'] }));
    expect(suggestions.length).toBeGreaterThan(0);
    for (const { shoe } of suggestions) {
      expect(shoe.purposes).toEqual(expect.arrayContaining(['work', 'formal']));
    }
  });

  test('put a pair on a last that already fits first, in the size that fits', () => {
    const pairs = [pair('Lestola', 'Oxford', 43, { length: 'right', width: 'right' })];
    const [first] = recommend(request({ pairs })).suggestions;
    expect(first).toMatchObject({
      size: { system: 'EU', value: 43 },
      basis: { kind: 'sameLast' },
      width: 'match',
      sure: true,
    });
    expect(first!.shoe.last).toBe('L1');
  });

  test('leave out every shoe on a last that has pinched', () => {
    const pairs = [pair('Lestola', 'Oxford', 42.5, { length: 'right', width: 'narrow' })];
    const { suggestions, leftOut } = recommend(request({ pairs }));
    expect(suggestions.some(({ shoe }) => shoe.last === 'L1')).toBe(false);
    expect(leftOut.width).toBeGreaterThan(0);
  });

  test('move away from a size that was too long on the same last', () => {
    const pairs = [pair('Lestola', 'Oxford', 42.5, { length: 'long' })];
    const found = recommend(request({ pairs })).suggestions.find(({ shoe }) => shoe.last === 'L1');
    expect(found).toMatchObject({ size: { value: 42 }, sure: false });
  });

  test('are never sure when the last or its width is unknown', () => {
    const { suggestions } = recommend(request({ purposes: ['winter'] }));
    expect(suggestions.find(({ shoe }) => shoe.model === 'Sleet')).toMatchObject({
      width: 'unknown',
      basis: { kind: 'foot' },
      sure: false,
    });
  });

  test('say why nothing is left', () => {
    const none = {
      ...demoCatalogue,
      shoes: demoCatalogue.shoes.map((s) => ({ ...s, sizesInStock: [] })),
    };
    const { suggestions, leftOut } = recommend(request({ catalogue: none }));
    expect(suggestions).toEqual([]);
    expect(leftOut.stock).toBeGreaterThan(0);
    expect(recommend(request({ country: 'US' })).leftOut.delivery).toBeGreaterThan(0);
    expect(recommend(request({ feet: emptyFeet })).suggestions).toEqual([]);
  });

  test('come back in a new order after the same reason twice, and return when it is forgotten', () => {
    const before = ids();
    const first = demoCatalogue.shoes.find(({ id }) => id === before[0])!;
    const once = learn([], first, 'colour');
    const twice = learn(once, first, 'colour');
    expect(twice).toEqual([{ kind: 'colour', value: first.colour, times: 2 }]);
    const after = ids({ dislikes: twice });
    expect(after[0]).not.toBe(before[0]);
    expect([...after].sort()).toEqual([...before].sort());
    expect(ids({ dislikes: [] })).toEqual(before);
  });

  test('learn nothing from a shoe the user already owns', () => {
    const none: Dislike[] = [];
    expect(learn(none, demoCatalogue.shoes[0]!, 'own')).toBe(none);
  });

  test('keep the lowest price that was too much', () => {
    const [oxford, derby] = demoCatalogue.shoes;
    expect(learn(learn([], oxford!, 'price'), derby!, 'price')).toEqual([
      { kind: 'price', value: 295, times: 2 },
    ]);
  });
});

describe('a catalogue of the user’s own', () => {
  test('is read back as it was', () => {
    const shoes = demoCatalogue.shoes.map((shoe) => ({ ...shoe, deliversTo: 'EU' }));
    const result = parseCatalogue(JSON.stringify({ ...demoCatalogue, shoes }));
    expect(result).toHaveProperty('catalogue');
    if ('catalogue' in result) {
      expect(result.catalogue.lasts).toEqual(demoCatalogue.lasts);
      expect(result.catalogue.shoes[0]).toMatchObject({ model: 'Oxford', euros: 310 });
    }
  });

  test.each([
    ['{', 'This is not JSON.'],
    ['{}', 'lasts is not a list.'],
    ['{"lasts":[],"shoes":[]}', 'shoes is empty.'],
    ['{"lasts":[{"brand":"A"}],"shoes":[]}', 'lasts[0].name is missing.'],
    [
      '{"lasts":[{"brand":"A","name":"1","width":"huge"}],"shoes":[]}',
      'lasts[0].width must be one of: narrow, standard, wide.',
    ],
  ])('says what is wrong: %s', (json, mistake) => {
    expect(parseCatalogue(json)).toEqual({ mistake });
  });

  test('takes only secure links', () => {
    const shoe = { ...demoCatalogue.shoes[0], deliversTo: 'EU', url: 'javascript:alert(1)' };
    expect(parseCatalogue(JSON.stringify({ ...demoCatalogue, shoes: [shoe] }))).toEqual({
      mistake: 'shoes[0].url must start with https://.',
    });
  });
});

describe('sizes that did not fit on the same last', () => {
  const sizeOf = (more: Partial<Request>) =>
    recommend(request(more)).suggestions.find(({ shoe }) => shoe.id === 'lestola-oxford');
  const short = pair('Lestola', 'Oxford', 42, { length: 'short' });
  const long = pair('Lestola', 'Derby', 43, { length: 'long' });

  test('are not suggested, whatever the order of the pairs', () => {
    expect(sizeOf({ pairs: [short, long] })?.size.value).toBe(42.5);
    expect(sizeOf({ pairs: [long, short] })?.size.value).toBe(42.5);
    const impossible = pair('Lestola', 'Derby', 42.5, { length: 'long' });
    expect(sizeOf({ pairs: [short, impossible] })).toBeUndefined();
  });

  test('count also without the length of the foot', () => {
    const other = pair('Someone', 'Else', 43, { length: 'right' });
    const found = sizeOf({ feet: emptyFeet, pairs: [long, other] });
    expect(found).toMatchObject({ size: { value: 42.5 }, agrees: false, sure: false });
  });
});

test('a style is learned only when it is known which one was wrong', () => {
  const orchard = demoCatalogue.shoes.find(({ id }) => id === 'rantti-orchard')!;
  expect(learn([], orchard, 'style')).toEqual([]);
  expect(learn([], orchard, 'style', 'brogue')).toEqual([
    { kind: 'style', value: 'brogue', times: 1 },
  ]);
});
