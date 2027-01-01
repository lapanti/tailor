/** Turns a sentence into words and numbers. A speech recogniser may write a number either way. */

export type Token = { word: string } | { number: number };

const small: Record<string, number> = Object.fromEntries(
  (
    'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen ' +
    'sixteen seventeen eighteen nineteen'
  )
    .split(' ')
    .map((word, value) => [word, value]),
);
const tens: Record<string, number> = Object.fromEntries(
  'twenty thirty forty fifty sixty seventy eighty ninety'
    .split(' ')
    .map((word, index) => [word, (index + 2) * 10]),
);

const contractions: [RegExp, string][] = [
  [/\b(can|do|does|did|is|are|was|were|would|should|could)n't\b/g, '$1 not'],
  [/\bcannot\b/g, 'can not'],
  [/\bcan not\b/g, 'can not'],
  [/\bwon't\b/g, 'will not'],
  [/\bi'm\b/g, 'i am'],
  [/\bi've\b/g, 'i have'],
  [/\bi'd\b/g, 'i would'],
  [/\b(they|you|we)'re\b/g, '$1 are'],
  [/'(s|ll|ve|d)\b/g, ' '],
];

const fractions: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75 };

export function tokenise(sentence: string): Token[] {
  let text = sentence.toLowerCase().replace(/[’‘]/g, "'");
  for (const [from, to] of contractions) text = text.replace(from, to);
  text = text
    // "the left one" is not the number one.
    .replace(/\b(left|right|first|second|third|middle|last|that|this|other|new) ones?\b/g, '$1')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/(\d)\s*([½¼¾])/g, (_, whole, part) => String(Number(whole) + fractions[part]!))
    .replace(/(\d+)\s+1\/2\b/g, '$1.5')
    .replace(/(\d)([a-z"])/g, '$1 $2')
    .replace(/([a-z])(\d)/g, '$1 $2')
    .replace(/"/g, ' inches ')
    .replace(/(\d)\.(?!\d)/g, '$1 ')
    .replace(/[^\p{L}\d.\s]/gu, ' ')
    .replace(/(^|\D)\.|\.(?=\D|$)/g, '$1 ');
  const words = text.split(/\s+/).filter(Boolean);

  const tokens: Token[] = [];
  let at = 0;
  while (at < words.length) {
    const found = readNumber(words, at);
    if (found) {
      tokens.push({ number: found.value });
      at = found.next;
    } else {
      tokens.push({ word: words[at]! });
      at += 1;
    }
  }
  return tokens;
}

function readNumber(words: string[], start: number): { value: number; next: number } | null {
  let at = start;
  let value: number;
  const first = words[at]!;
  if (/^\d+(\.\d+)?$/.test(first)) {
    value = Number(first);
    at += 1;
  } else {
    const whole = readWhole(words, at);
    if (!whole) return null;
    ({ value, next: at } = whole);
  }

  // Many Europeans say a comma where the English say a point.
  if (words[at] === 'point' || words[at] === 'comma') {
    let digits = '';
    let next = at + 1;
    while (next < words.length) {
      const word = words[next]!;
      const digit = /^\d$/.test(word) ? Number(word) : small[word];
      if (digit === undefined || digit > 9) break;
      digits += digit;
      next += 1;
    }
    if (digits) return { value: Number(`${value}.${digits}`), next };
  }
  if (words[at] === 'and' && words[at + 1] === 'a' && words[at + 2] === 'half') {
    return { value: value + 0.5, next: at + 3 };
  }
  const quarter = /^(and )?((a|one|three) )?(quarters?)\b/.exec(words.slice(at, at + 3).join(' '));
  if (quarter && Number.isInteger(value)) {
    const part = quarter[3] === 'three' ? 0.75 : 0.25;
    return { value: value + part, next: at + quarter[0].split(' ').length };
  }
  if (words[at] === 'half' && Number.isInteger(value)) return { value: value + 0.5, next: at + 1 };
  return { value, next: at };
}

/** Whole numbers below a thousand, which is as large as a foot gets in millimetres. */
function readWhole(words: string[], start: number): { value: number; next: number } | null {
  const head = readBelowHundred(words, start);
  const hundred = head ? words[head.next] === 'hundred' : false;
  const spokenHundred = words[start] === 'a' && words[start + 1] === 'hundred';
  if (!hundred && !spokenHundred) return head;
  const hundreds = head && hundred ? head.value : 1;
  let next = head && hundred ? head.next + 1 : start + 2;
  const rest = readBelowHundred(words, words[next] === 'and' ? next + 1 : next);
  if (rest) next = rest.next;
  return { value: hundreds * 100 + (rest?.value ?? 0), next };
}

function readBelowHundred(words: string[], at: number): { value: number; next: number } | null {
  const word = words[at];
  if (word === undefined) return null;
  const ten = Object.hasOwn(tens, word) ? tens[word] : undefined;
  if (ten !== undefined) {
    const unit = Object.hasOwn(small, words[at + 1] ?? '') ? small[words[at + 1]!] : undefined;
    if (unit !== undefined && unit > 0 && unit < 10) return { value: ten + unit, next: at + 2 };
    return { value: ten, next: at + 1 };
  }
  return Object.hasOwn(small, word) ? { value: small[word]!, next: at + 1 } : null;
}

/** Reads a list of phrases from tokens. The longest phrase wins. */
export function phraseBook<Value>(entries: Record<string, Value>) {
  const phrases = Object.entries(entries)
    .map(([phrase, value]) => ({ words: phrase.split(' '), value }))
    .sort((a, b) => b.words.length - a.words.length);
  return (tokens: Token[], at: number): { value: Value; next: number } | null => {
    for (const { words, value } of phrases) {
      const matches = words.every((word, index) => {
        const token = tokens[at + index];
        return token !== undefined && 'word' in token && token.word === word;
      });
      if (matches) return { value, next: at + words.length };
    }
    return null;
  };
}
