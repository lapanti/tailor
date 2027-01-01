import { demoCatalogue } from '../catalogue';
import {
  readAnswer,
  readFeet,
  readPair,
  readPurposes,
  readRejection,
  type FeetFocus,
  places,
  readChoice,
} from '../interpret';
import type { Shoe } from '../types';

const leftLength: FeetFocus = { side: 'left', dimension: 'length' };
const leftWidth: FeetFocus = { side: 'left', dimension: 'width' };

const length = (side: 'left' | 'right' | 'both' | null, millimetres: number) => ({
  side,
  dimension: 'length',
  millimetres,
});
const width = (side: 'left' | 'right' | 'both' | null, millimetres: number) => ({
  side,
  dimension: 'width',
  millimetres,
});

describe('feet', () => {
  test.each([
    ['twenty-seven and a half', leftLength, [length('left', 275)]],
    ['27 1/2', leftLength, [length('left', 275)]],
    ['27½', leftLength, [length('left', 275)]],
    ['27,5 cm', leftLength, [length('left', 275)]],
    ['twenty seven point five', leftLength, [length('left', 275)]],
    [
      'left is 27.5 and right is 27.8 centimetres',
      undefined,
      [length('left', 275), length('right', 278)],
    ],
    [
      '27.5 on the left and 27.8 on the right',
      undefined,
      [length('left', 275), length('right', 278)],
    ],
    ['two hundred and seventy-five millimetres, both feet', undefined, [length('both', 275)]],
    ['ten point eight inches', leftLength, [length('left', 274)]],
    ['ten centimetres across', leftWidth, [width('left', 100)]],
    ['twenty-seven, no wait, twenty-eight', leftLength, [length('left', 280)]],
    ['no, the left one is 28', undefined, [length('left', 280)]],
    [
      "Both feet: it's twenty-seven point one long and ten point three wide.",
      undefined,
      [length('both', 271), width('both', 103)],
    ],
    [
      'Left foot length 27.1, width 10.3. Right foot length 27.4, width 10.4',
      undefined,
      [length('left', 271), width('left', 103), length('right', 274), width('right', 104)],
    ],
  ])('%s', (sentence, focus, fields) => {
    expect(readFeet(sentence, focus)).toMatchObject({ status: 'understood', fields });
  });

  test.each([
    ['ten and a half', leftLength, 'unit'],
    ["I'm a forty-two", undefined, 'shoeSize'],
    ['seventy-two and a half', leftLength, 'measureAgain'],
    ['27 centimetres wide', undefined, 'measureAgain'],
  ])('asks about: %s', (sentence, focus, ask) => {
    expect(readFeet(sentence, focus)).toEqual({ status: 'ask', ask, fields: [] });
  });

  test('asks which foot when it was not said', () => {
    expect(readFeet("it's 27 and a half")).toEqual({
      status: 'ask',
      ask: 'side',
      fields: [length(null, 275)],
    });
  });

  test.each([
    "left's 27.5, the other one's about three mil longer",
    "yes, but the right one's a bit wider",
    'the left is not 27',
    'left 27 and 28 on the right',
    'left is 27, left is 28',
    'somewhere between 27 and 28',
    'almost 28',
    '',
  ])('fills nothing from: %s', (sentence) => {
    expect(readFeet(sentence)).toMatchObject({ status: 'unsure', fields: [] });
  });
});

describe('a pair', () => {
  const names = [
    { brand: 'Lestola', model: 'Oxford' },
    { brand: 'Lestola', model: 'Derby' },
    { brand: 'Kaarna', model: 'Boot' },
    { brand: 'Rantti', model: 'Derby' },
  ];

  test.each([
    [
      'Lestola Oxford, UK nine',
      { brand: 'Lestola', model: 'Oxford', size: { system: 'UK', value: 9 } },
    ],
    ['EU forty-three', { size: { system: 'EU', value: 43 } }],
    ['forty-two and a half', { size: { system: 'EU', value: 42.5 } }],
    ['too narrow', { fit: { width: 'narrow' } }],
    [
      "I've got the Kaarna Boots in a UK nine, bit tight across the toes",
      {
        brand: 'Kaarna',
        model: 'Boot',
        size: { system: 'UK', value: 9 },
        fit: { width: 'narrow' },
      },
    ],
    [
      "Kaarna boots, size 43. They're a bit too long, but they still pinch my little toe.",
      {
        brand: 'Kaarna',
        model: 'Boot',
        size: { system: 'EU', value: 43 },
        fit: { length: 'long', width: 'narrow' },
      },
    ],
    [
      'They fit well, but the heel slips',
      { fit: { length: 'right', width: 'right', heel: 'slips' } },
    ],
  ])('%s', (sentence, fields) => {
    expect(readPair(sentence, names)).toMatchObject({ status: 'understood', fields });
  });

  test('says which words it did not know', () => {
    expect(readPair('the low key ones, UK nine', names)).toEqual({
      status: 'understood',
      fields: { size: { system: 'UK', value: 9 } },
      ignored: ['low', 'key', 'ones'],
    });
  });

  test('takes a correction', () => {
    expect(
      readPair('it was the Oxford, not the Boot', names, { brand: 'Kaarna', model: 'Boot' }),
    ).toMatchObject({ status: 'understood', fields: { brand: 'Lestola', model: 'Oxford' } });
  });

  test('asks for the system of a size that could be British or American', () => {
    expect(readPair('nine and a half', names)).toEqual({
      status: 'ask',
      ask: 'system',
      fields: { sizeNumber: 9.5 },
    });
  });

  test.each([
    ["they're not too tight", {}],
    ['great for an hour, then my little toe starts to complain', {}],
    ["the length's spot on but I need a thick sock to fill them", {}],
    ['my Lestola 1880s, UK nine, tight', { brand: 'Lestola', size: { system: 'UK', value: 9 } }],
    ['too long and too short', {}],
    ['Lestola Oxford and Kaarna Boot in 43', {}],
    ['', {}],
  ])('keeps only what is certain from: %s', (sentence, fields) => {
    expect(readPair(sentence, names)).toMatchObject({ status: 'unsure', fields });
    expect(readPair(sentence, names).fields).toEqual(fields);
  });

  test('a model that two makers have needs its maker', () => {
    expect(readPair('the Derby', names).status).toBe('unsure');
    expect(readPair('Rantti Derby', names).fields).toEqual({ brand: 'Rantti', model: 'Derby' });
  });
});

describe('purpose', () => {
  test.each([
    ['office', ['work']],
    ['I need new shoes for work.', ['work']],
    ['something for weddings, but I also need to wear them to the office', ['formal', 'work']],
  ])('%s', (sentence, fields) => {
    expect(readPurposes(sentence)).toMatchObject({ status: 'understood', fields });
  });

  test.each([
    'not for work, just weekends',
    "I walk to work, and it's slush half the winter",
    'something nice',
    "my brother's getting married in June and it's on a beach",
  ])('does not guess: %s', (sentence) => {
    expect(readPurposes(sentence)).toMatchObject({ status: 'unsure', fields: [] });
  });
});

describe('turning down', () => {
  const find = (id: string) => demoCatalogue.shoes.find((shoe) => shoe.id === id)!;
  const shown: Shoe[] = [find('rantti-orchard'), find('lestola-derby'), find('pohjanen-penny')];

  test.each([
    ['too shiny', 'rantti-orchard', { shoeId: 'rantti-orchard', reason: 'finish' }],
    [
      "I don't like brogues",
      'rantti-orchard',
      { shoeId: 'rantti-orchard', reason: 'style', style: 'brogue' },
    ],
    ["The loafer's too dainty.", undefined, { shoeId: 'pohjanen-penny', reason: 'style' }],
    ['the second one is too expensive', undefined, { shoeId: 'lestola-derby', reason: 'price' }],
    ['I already own the Pohjanen Penny', undefined, { shoeId: 'pohjanen-penny', reason: 'own' }],
  ])('%s', (sentence, focus, fields) => {
    expect(readRejection(sentence, shown, focus)).toMatchObject({ status: 'understood', fields });
  });

  test('asks which one and why', () => {
    expect(readRejection('not that one', shown)).toMatchObject({ ask: 'which', fields: {} });
    expect(readRejection('too shiny', shown)).toMatchObject({
      ask: 'which',
      fields: { reason: 'finish' },
    });
    expect(readRejection('not the first one', shown)).toMatchObject({ status: 'ask', ask: 'why' });
    expect(readRejection('the first one is not for me', shown)).toMatchObject({
      ask: 'why',
      fields: { shoeId: 'rantti-orchard' },
    });
  });

  test.each([
    "I don't mind brogues, just not these",
    'the second one looks like something my grandad would wear',
    "the first and third are too pointy, the middle one's lovely",
    'not too expensive',
    'the oxford is too plain',
  ])('does not guess: %s', (sentence) => {
    expect(readRejection(sentence, shown, 'rantti-orchard')).toMatchObject({
      status: 'unsure',
      fields: {},
    });
  });
});

describe('the answer to "is this right?"', () => {
  test.each([
    ["yep, that's right", 'yes'],
    ['Yes.', 'yes'],
    ['OK', 'yes'],
    ['no', 'no'],
    ["that's not right", 'no'],
    ["yes, but the right one's a bit wider", null],
    ['no, the left one is 28', null],
    ['not right now, thanks', null],
    ['', null],
  ])('%s', (sentence, answer) => {
    expect(readAnswer(sentence)).toBe(answer);
  });
});

describe('sentences that the rules once read wrong', () => {
  const names = demoCatalogue.shoes.map(({ brand, model }) => ({ brand, model }));

  test.each(['Loake Derby, size 43, fits well', "Church's Oxford 43, perfect"])(
    'does not take another maker for a known one: %s',
    (sentence) => {
      expect(readPair(sentence, names)).toMatchObject({ status: 'unsure' });
      expect(readPair(sentence, names).fields).toEqual({ size: { system: 'EU', value: 43 } });
    },
  );

  test('keeps the maker that the user has given', () => {
    const current = { brand: 'Loake', model: '' };
    const { fields } = readPair('the Oxford, size 43', names, current);
    expect(fields).toEqual({ model: 'Oxford', size: { system: 'EU', value: 43 } });
  });

  test.each([
    'Lestola Oxford 43, they fit badly',
    'Lestola Oxford 43, they hardly fit',
    'Lestola Oxford 43, they used to fit',
    'Lestola Oxford 43, tight at first but now they fit perfectly',
    "I've had the Lestola Oxford in 43 for a long time and they fit well",
    'Lestola Oxford 43, the right one is tight',
    'Lestola Oxford 43, tight on the right',
  ])('does not guess the fit: %s', (sentence) => {
    expect(readPair(sentence, names).fields.fit).toBeUndefined();
  });

  test('the name of a width is not a complaint', () => {
    expect(readPair('Lestola Oxford UK 9 wide fit', names).fields.fit).toBeUndefined();
  });

  test.each([
    'my left foot is 27.5 cm and I wear a size 10',
    'both feet are 27.5 cm, I wear a UK 9',
  ])('a shoe size is not a width: %s', (sentence) => {
    expect(readFeet(sentence)).toMatchObject({ status: 'unsure', fields: [] });
  });

  test('reads quarters of an inch', () => {
    const both = { side: 'both', dimension: 'length' };
    expect(readFeet('both feet are ten and three quarter inches')).toMatchObject({
      fields: [{ ...both, millimetres: 273 }],
    });
    expect(readFeet('both feet are eleven and a quarter inches')).toMatchObject({
      fields: [{ ...both, millimetres: 286 }],
    });
  });

  test('"right" at the start is not a foot', () => {
    expect(readFeet("Right, so it's 27.5 long and 10 wide")).toMatchObject({ ask: 'side' });
  });

  test.each([
    'something a bit less formal',
    'too formal',
    'anything but formal',
    'I hate formal shoes',
    'I have shoes for work, I need something for winter',
  ])('does not take what is not wanted: %s', (sentence) => {
    expect(readPurposes(sentence).fields).toEqual([]);
  });
});

test('an answer to a question with buttons', () => {
  const feet = [['Left foot'], ['Right foot'], ['Both feet']];
  expect(readChoice('the left one', feet)).toBe(0);
  expect(readChoice('both', feet)).toBe(2);
  expect(readChoice('left is 27', feet)).toBeNull();
  expect(readChoice('American', [['UK'], ['US', 'American']])).toBe(1);
  const shown = [0, 1, 2].map((index) => places(3, index));
  expect(readChoice('the second one', shown)).toBe(1);
  expect(readChoice('the last one', shown)).toBe(2);
});
