import type {
  Colour,
  Dislike,
  Finish,
  LastWidth,
  Purpose,
  RejectReason,
  Side,
  Size,
  Style,
  Toe,
} from './core/types';

const purposes: Record<Purpose, string> = {
  work: 'Work',
  everyday: 'Every day',
  formal: 'Formal',
  rain: 'Rain',
  winter: 'Winter',
};
const styles: Record<Style, string> = {
  oxford: 'Oxfords',
  derby: 'Derbies',
  brogue: 'Brogues',
  loafer: 'Loafers',
  boot: 'Boots',
};
const colours: Record<Colour, string> = {
  black: 'Black',
  brown: 'Brown',
  tan: 'Tan',
  burgundy: 'Burgundy',
  navy: 'Navy',
};
const finishes: Record<Finish, string> = {
  polished: 'Polished leather',
  matte: 'Matte leather',
  suede: 'Suede',
};
const toes: Record<Toe, string> = {
  round: 'Round toes',
  almond: 'Almond toes',
  pointed: 'Pointed toes',
  square: 'Square toes',
};
const widths: Record<LastWidth, string> = { narrow: 'Narrow', standard: 'Standard', wide: 'Wide' };
const because: Record<Exclude<RejectReason, 'own'>, string> = {
  price: 'price',
  style: 'style',
  colour: 'colour',
  finish: 'finish',
  toe: 'toe shape',
  other: 'details',
};

const listOf = (items: string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

const number = (value: number) =>
  value % 1 === 0.5 ? `${Math.floor(value)}½` : String(Math.round(value * 10) / 10);
const size = ({ system, value }: Size) => `${system} ${number(value)}`;
const centimetres = (millimetres: number) => (millimetres / 10).toFixed(1);
const euros = (value: number) => `€${value}`;

/** Every text the user sees. English is the source that other languages are translated from. */
export const strings = {
  size,
  euros,
  purposes,
  back: 'Back',
  step: (now: number) => `Step ${now} of 3`,
  unreadable: {
    title: 'We can’t open your data',
    body: 'It is still on this device. Nothing has been changed.',
    retry: 'Try again',
  },
  leave: {
    ask: 'Leave without saving your changes?',
    yes: 'Leave',
    no: 'Stay',
  },
  start: {
    title: 'Let’s find shoes that fit',
    body: 'Tell us your foot size and the shoes you already wear. We use them to work out the shape that suits you.',
    voice: 'Tap or talk, whichever feels natural.',
    go: 'Get started',
  },
  feet: {
    title: 'Measure your feet on paper',
    body: 'Stand on the paper with your heel against a wall. Mark your longest toe and the widest part of the ball. Measure both feet.',
    left: 'Left foot',
    right: 'Right foot',
    length: 'Length',
    width: 'Width',
    unit: 'cm',
    field: (foot: string, what: string) => `${foot}, ${what.toLowerCase()} in centimetres`,
    go: 'Continue',
    later: 'I’ll measure later',
    lengthMissing: 'Please give the length of at least one foot.',
    lengthRange: 'A foot is 20 to 33 cm long. Please check the length.',
    widthRange: 'A foot is 7.5 to 13 cm wide. Please check the width.',
    example: 'For example: “Left is 27.1 long and 10.3 wide.”',
    heard: (
      list: { side: Side | 'both'; dimension: 'length' | 'width'; millimetres: number }[],
    ) => {
      const names = { both: 'Both feet', left: 'Left', right: 'Right' };
      const ends = { length: 'long', width: 'wide' };
      const feet = (['both', 'left', 'right'] as const).map((side) => {
        const parts = list
          .filter((item) => item.side === side)
          .map((item) => `${centimetres(item.millimetres)} cm ${ends[item.dimension]}`);
        return parts.length > 0 ? `${names[side]}: ${parts.join(', ')}. ` : '';
      });
      return `${feet.join('')}Did I get that right?`;
    },
    whichFoot: 'Which foot is that?',
    both: 'Both feet',
    unitMissing: 'Is that centimetres or inches? Please say it with the unit.',
    shoeSize: 'That sounds like a shoe size. Please say how long your foot is in centimetres.',
    measureAgain: 'That can’t be the size of a foot. Please say it again.',
  },
  shoes: {
    title: 'Which shoes do you wear?',
    body: 'Include pairs that don’t fit. They help just as much.',
    add: 'Add a pair',
    go: 'See my shape',
    edit: (name: string) => `Change ${name}`,
  },
  pair: {
    title: 'Tell us about one pair',
    brand: 'Brand',
    model: 'Model',
    size: 'Size',
    system: 'Size system',
    systems: { EU: 'EU', UK: 'UK', US: 'US' },
    length: 'Length',
    width: 'Width',
    heel: 'Heel',
    lengths: { short: 'Too short', right: 'Just right', long: 'Too long' },
    widths: { narrow: 'Too narrow', right: 'Just right', wide: 'Too wide' },
    heels: { right: 'Stays put', slips: 'Slips', rubs: 'Rubs' },
    words: 'In your own words',
    save: 'Save pair',
    remove: 'Remove pair',
    brandMissing: 'Please give the brand.',
    sizeWrong: 'Please check the size and its system.',
    example: 'For example: “Lestola Oxford, UK nine, a bit too narrow.”',
    heard: 'I filled in the fields above. Did I get that right?',
    partly:
      'I filled in only what I was sure of and kept your sentence in your own words. Are the fields right?',
    whichSystem: (value: number) => `Which system is size ${number(value)} in?`,
  },
  shape: {
    title: 'The shape that suits you',
    last: 'Shoemakers build a shoe on a form called a last. Its shape decides how the shoe fits.',
    widths: {
      narrow: 'Narrower than usual at the ball of the foot.',
      standard: 'A usual width at the ball of the foot.',
      wide: 'Wider than usual at the ball of the foot.',
    } satisfies Record<LastWidth, string>,
    noWidth: 'We can’t tell the width yet. Measure your feet or add a pair.',
    heel: 'A narrow heel would hold your foot better.',
    length: (millimetres: number) => `Your longer foot is ${centimetres(millimetres)} cm.`,
    confidence: {
      good: 'Based on a pair that fits you',
      rough: 'A rough estimate',
      none: 'Not enough to go on yet',
    },
    how: 'How we worked this out',
    feet: 'Your feet',
    tells: (width: LastWidth) => `Points to: ${widths[width].toLowerCase()} width`,
    unknownLast: 'We don’t know the last of this pair, so it counts less.',
    heelSlips: 'The heel slips',
    add: 'Add a pair for a better estimate',
    go: 'Find shoes',
    ask: 'Shall I find shoes with this estimate?',
    askAdd: 'Shall I add a pair of your shoes?',
    unknown: 'You can say “find shoes” or “add a pair”.',
    example: 'For example: “Find shoes.”',
  },
  country: {
    title: 'Where should they be sent?',
    body: 'We only show shoes that can be delivered to your country.',
    names: {
      AT: 'Austria',
      BE: 'Belgium',
      BG: 'Bulgaria',
      HR: 'Croatia',
      CY: 'Cyprus',
      CZ: 'Czechia',
      DK: 'Denmark',
      EE: 'Estonia',
      FI: 'Finland',
      FR: 'France',
      DE: 'Germany',
      GR: 'Greece',
      HU: 'Hungary',
      IE: 'Ireland',
      IT: 'Italy',
      LV: 'Latvia',
      LT: 'Lithuania',
      LU: 'Luxembourg',
      MT: 'Malta',
      NL: 'Netherlands',
      PL: 'Poland',
      PT: 'Portugal',
      RO: 'Romania',
      SK: 'Slovakia',
      SI: 'Slovenia',
      ES: 'Spain',
      SE: 'Sweden',
    } as Record<string, string>,
    ask: (name: string) => `Deliver to ${name}?`,
    example: 'For example: “Finland.”',
    unknown: 'I didn’t catch the country. Please say its name or choose it above.',
  },
  purpose: {
    title: 'What do you need shoes for?',
    notes: {
      work: 'Smart, and comfortable all day',
      everyday: 'Relaxed and hard-wearing',
      formal: 'To go with a dark suit',
      rain: 'Good grip, sheds water',
      winter: 'Good grip, sturdy',
    } satisfies Record<Purpose, string>,
    ask: (chosen: Purpose[]) =>
      `Shall I find shoes for ${listOf(chosen.map((one) => purposes[one].toLowerCase()))}?`,
    unknown: 'I’m not sure which of these you mean. Please say it another way or choose one above.',
    shoes: 'My feet, shoes and shape',
    learned: 'What we’ve learned',
    country: (name: string) => `Deliver to: ${name}`,
    data: 'My data and about the app',
    example: 'For example: “I need new shoes for work.”',
  },
  results: {
    title: 'Pairs for you',
    demo: 'These makers and shoes are made up, so that you can try the app. You can add your own list of real shoes under “My data”.',
    likely: 'Likely to fit',
    uncertain: 'Size uncertain',
    sameLast: (pair: string) => `Same last as your ${pair}.`,
    advice: 'From your foot length and the size advice for this last.',
    foot: 'From your foot length only.',
    otherPair: (pair: string) => `Worked out from your ${pair}.`,
    disagrees: 'Your own shoes point to another size.',
    width: {
      match: 'The width suits you.',
      near: 'The width is close to yours, but not the same.',
      unknown: 'We can’t compare the width.',
    },
    reject: 'Not for me',
    rejectName: (name: string) => `Not for me: ${name}`,
    why: 'What’s wrong with it?',
    reasons: {
      price: 'Price',
      style: 'Style',
      colour: 'Colour',
      finish: 'Finish',
      toe: 'Toe shape',
      own: 'I own it',
      other: 'Other',
    } satisfies Record<RejectReason, string>,
    askReject: (name: string, reason: RejectReason, style?: Style) => {
      if (reason === 'own') return `Hide the ${name}, because you own it?`;
      if (style) return `Turn down the ${name} and show ${styles[style].toLowerCase()} less often?`;
      return `Turn down the ${name} because of its ${because[reason]}?`;
    },
    which: 'Which pair do you mean?',
    noted: {
      price: 'Got it. We’ll favour lower prices.',
      style: 'Got it. We’ll show this style less often.',
      colour: 'Got it. We’ll show this colour less often.',
      finish: 'Got it. We’ll show this finish less often.',
      toe: 'Got it. We’ll show this toe shape less often.',
      own: 'Got it. We won’t suggest it again.',
      other: 'Got it. We won’t suggest it again.',
    } satisfies Record<RejectReason, string>,
    noMore: 'There are no more good pairs right now.',
    none: 'We found no good pair',
    noneBody: 'We won’t show you poor options just to fill the list.',
    leftOut: {
      delivery: 'Not delivered to your country',
      size: 'We don’t know your size yet',
      stock: 'Your size is out of stock',
      width: 'The last is the wrong width',
      hidden: 'You turned them down',
    },
    pairs: (count: number) => (count === 1 ? '1 pair' : `${count} pairs`),
    change: 'Change the occasion',
    example: 'For example: “The second one is too shiny.”',
  },
  shoe: {
    facts: 'What the maker says',
    last: 'Last',
    width: 'Width of the last',
    widths,
    construction: 'Construction',
    sole: 'Sole',
    colour: 'Colour',
    colours,
    finish: 'Finish',
    finishes,
    unknown: 'Not stated',
    checked: (day: string) => `Price and stock were checked on ${day}. They may have changed.`,
    open: 'Open the shop’s page',
    noLink: 'This pair has no link to a shop.',
  },
  learned: {
    title: 'What we’ve learned',
    body: 'We only use this for your suggestions. It stays on this device and we don’t show it to shops.',
    small:
      'One rejection changes little. The same reason twice clearly changes what you see first.',
    empty: 'Nothing yet. It fills up when you turn down a suggestion.',
    less: 'Shown less often',
    name: (dislike: Dislike) => {
      switch (dislike.kind) {
        case 'price':
          return `${euros(dislike.value)} or more`;
        case 'style':
          return styles[dislike.value];
        case 'colour':
          return colours[dislike.value];
        case 'finish':
          return finishes[dislike.value];
        case 'toe':
          return toes[dislike.value];
      }
    },
    times: (count: number) => (count === 1 ? 'Turned down once' : `Turned down ${count} times`),
    forget: 'Forget',
    hidden: (count: number) =>
      count === 1 ? 'You’ve hidden 1 pair.' : `You’ve hidden ${count} pairs.`,
    show: 'Show them again',
  },
  data: {
    title: 'My data',
    body: 'What you enter stays on this device. The app does not send it to us or to shops.',
    show: 'Show everything the app has saved',
    hide: 'Hide what the app has saved',
    list: 'Your own list of shoes',
    listBody:
      'Paste a list in the format that docs/catalogue.md in the source code describes. It replaces the made-up shoes and stays on this device.',
    listField: 'List of shoes',
    use: 'Use this list',
    used: (count: number) => `Your own list is in use. Shoes in it: ${count}.`,
    demo: 'Go back to the made-up shoes',
    demoAsk: 'Delete your own list and go back to the made-up shoes?',
    voice: 'Ask me about speech again',
    remove: 'Delete everything',
    removeAsk: 'Delete your measurements, shoes and everything the app has learned?',
    removeYes: 'Delete',
    keep: 'Keep',
    version: (version: string, build: string) => `Version ${version} (${build})`,
    commit: (commit: string) => `Commit ${commit}`,
  },
  voice: {
    talk: 'Talk',
    yes: 'Yes',
    change: 'Change it',
    done: 'Done',
    cancel: 'Cancel',
    listening: 'Listening…',
    field: 'What you said',
    write: 'Speech isn’t available here. You can write what you would say.',
    unsure: 'I didn’t understand all of that, so I changed nothing. Try again or use the fields.',
    again: 'What should I change?',
    consent: {
      title: 'May your speech leave this device?',
      body: 'Your phone or browser turns speech into text. Its speech service may send the sound to its maker, for example Google. The app only gets the text.',
      any: 'Allow the speech service',
      device: 'Only on this device',
      no: 'Write instead',
    },
    problems: {
      denied: 'The microphone isn’t allowed. You can allow it in the settings, or write here.',
      nothing: 'I heard nothing. You can cancel and try again, or write here.',
      language: 'English speech isn’t installed on this device. You can write here.',
      failed: 'Speech didn’t work this time. You can write here.',
    },
  },
  licences: {
    title: 'Licences',
    intro:
      'The app uses the work of these authors. The licence texts are in their original language.',
    fonts: 'Fonts',
    libraries: 'Code libraries',
    show: 'Show licence',
    hide: 'Hide licence',
  },
};
