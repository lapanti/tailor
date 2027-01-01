import { useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { Button } from '../Button';
import { readCountry, readFeet, readPair, type Measurement, type Name } from '../core/interpret';
import { euCountries } from '../core/catalogue';
import { estimateShape } from '../core/shape';
import { footRange, isSize } from '../core/sizes';
import {
  emptyFit,
  heelFits,
  lengthFits,
  widthFits,
  type Catalogue,
  type Feet,
  type Fit,
  type Pair,
  type Side,
  type SizeSystem,
} from '../core/types';
import { strings } from '../strings';
import { space } from '../theme';
import {
  Body,
  Chips,
  Field,
  Heading,
  Label,
  LinkRow,
  Notice,
  Row,
  Screen,
  Small,
  Verdict,
} from '../ui';
import { VoiceBar, type Outcome, type VoiceProps } from '../VoiceBar';

const nameOf = ({ brand, model }: Pick<Pair, 'brand' | 'model'>) => `${brand} ${model}`.trim();

/** Asks before the way back loses what has been filled in. */
function useLeave(changed: boolean, onBack: () => void) {
  const [asking, setAsking] = useState(false);
  const back = () => (changed && !asking ? setAsking(true) : onBack());
  const latest = useRef(back);
  useEffect(() => {
    latest.current = back;
  });
  useEffect(() => {
    if (!changed) return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current();
      return true;
    });
    return () => listener.remove();
  }, [changed]);
  const question = asking ? (
    <>
      <Label>{strings.leave.ask}</Label>
      <Button label={strings.leave.no} testID="stay" onPress={() => setAsking(false)} />
      <Button kind="outlined" label={strings.leave.yes} testID="leave" onPress={onBack} />
    </>
  ) : null;
  return { back, question };
}

export function StartScreen({ onStart }: { onStart: () => void }) {
  return (
    <Screen
      title={strings.start.title}
      footer={<Button label={strings.start.go} testID="start" onPress={onStart} />}
    >
      <Body muted>{strings.start.body}</Body>
      <Body muted>{strings.start.voice}</Body>
    </Screen>
  );
}

type FeetText = Record<Side, { length: string; width: string }>;
const sides = ['left', 'right'] as const;
const dimensions = ['length', 'width'] as const;

const toText = (millimetres: number | null) =>
  millimetres === null ? '' : String(millimetres / 10);

/** Millimetres, null for an empty field and NaN for anything that is not a number. */
function toMillimetres(text: string): number | null {
  const clean = text.trim().replace(',', '.');
  if (!clean) return null;
  return /^\d+(\.\d+)?$/.test(clean) ? Math.round(Number(clean) * 10) : NaN;
}

type FeetProps = VoiceProps & {
  feet: Feet;
  onSave: (feet: Feet) => void;
  /** Keeps what has been measured so far. */
  onLater: (feet: Feet) => void;
  onBack: () => void;
};

export function FeetScreen({ feet, onSave, onLater, onBack, ...voice }: FeetProps) {
  const [start] = useState<FeetText>(() => ({
    left: { length: toText(feet.left.length), width: toText(feet.left.width) },
    right: { length: toText(feet.right.length), width: toText(feet.right.width) },
  }));
  const [fields, setFields] = useState(start);
  const [problem, setProblem] = useState('');
  const changed = JSON.stringify(fields) !== JSON.stringify(start);
  const { back, question } = useLeave(changed, onBack);

  const isFoot = (what: 'length' | 'width', value: number) =>
    value >= footRange[what].min && value <= footRange[what].max;
  const read = (side: Side) => ({
    length: toMillimetres(fields[side].length),
    width: toMillimetres(fields[side].width),
  });
  const later = () => {
    const keep = (side: Side) => {
      const { length, width } = read(side);
      return {
        length: length !== null && isFoot('length', length) ? length : null,
        width: width !== null && isFoot('width', width) ? width : null,
      };
    };
    onLater({ left: keep('left'), right: keep('right') });
  };
  const save = () => {
    const next: Feet = { left: read('left'), right: read('right') };
    const wrong = (what: 'length' | 'width') =>
      sides.some((side) => {
        const value = next[side][what];
        return value !== null && !isFoot(what, value);
      });
    if (wrong('length')) setProblem(strings.feet.lengthRange);
    else if (wrong('width')) setProblem(strings.feet.widthRange);
    else if (next.left.length === null && next.right.length === null) {
      setProblem(strings.feet.lengthMissing);
    } else onSave(next);
  };

  const fill = (list: Measurement[]): Outcome => {
    setProblem('');
    setFields((old) => {
      const next = { left: { ...old.left }, right: { ...old.right } };
      for (const { side, dimension, millimetres } of list) {
        for (const one of side === 'both' ? sides : side ? [side] : []) {
          next[one][dimension] = toText(millimetres);
        }
      }
      return next;
    });
    const known = list.map((item) => ({ ...item, side: item.side ?? ('both' as const) }));
    return { ask: strings.feet.heard(known), confirm: true };
  };

  const heard = (sentence: string): Outcome => {
    const reading = readFeet(sentence);
    if (reading.status === 'unsure') return { again: strings.voice.unsure };
    if (reading.status === 'understood') return fill(reading.fields);
    if (reading.ask === 'side') {
      const pick = (side: Measurement['side']) => () =>
        fill(reading.fields.map((item) => ({ ...item, side: item.side ?? side })));
      return {
        ask: strings.feet.whichFoot,
        choices: [
          { label: strings.feet.left, pick: pick('left') },
          { label: strings.feet.right, pick: pick('right') },
          { label: strings.feet.both, pick: pick('both') },
        ],
      };
    }
    if (reading.ask === 'unit') return { again: strings.feet.unitMissing };
    if (reading.ask === 'shoeSize') return { again: strings.feet.shoeSize };
    return { again: strings.feet.measureAgain };
  };

  return (
    <Screen
      title={strings.feet.title}
      step={1}
      onBack={back}
      footer={
        <>
          {problem ? <Notice>{problem}</Notice> : null}
          {question ?? (
            <VoiceBar
              {...voice}
              main={{ label: strings.feet.go, testID: 'feet-save', onPress: save }}
              example={strings.feet.example}
              onHeard={heard}
              onYes={save}
            />
          )}
        </>
      }
    >
      <Body muted>{strings.feet.body}</Body>
      {sides.map((side) => (
        <View key={side} style={styles.pair}>
          {dimensions.map((what) => (
            <View key={what} style={styles.half}>
              <Field
                label={
                  what === 'length'
                    ? `${strings.feet[side]}: ${strings.feet.length.toLowerCase()}`
                    : strings.feet.width
                }
                accessibilityLabel={strings.feet.field(strings.feet[side], strings.feet[what])}
                testID={`${side}-${what}`}
                measure
                unit={strings.feet.unit}
                keyboardType="decimal-pad"
                value={fields[side][what]}
                onChangeText={(value) =>
                  setFields((old) => ({ ...old, [side]: { ...old[side], [what]: value } }))
                }
              />
            </View>
          ))}
        </View>
      ))}
      <Button kind="plain" label={strings.feet.later} testID="feet-later" onPress={later} />
    </Screen>
  );
}

type ShoesProps = {
  pairs: Pair[];
  onOpen: (id: string | null) => void;
  onNext: () => void;
  onBack: () => void;
};

export function ShoesScreen({ pairs, onOpen, onNext, onBack }: ShoesProps) {
  return (
    <Screen
      title={strings.shoes.title}
      step={2}
      onBack={onBack}
      footer={
        <>
          <Button
            kind={pairs.length > 0 ? 'outlined' : 'filled'}
            label={strings.shoes.add}
            testID="add-pair"
            onPress={() => onOpen(null)}
          />
          <Button
            kind={pairs.length > 0 ? 'filled' : 'outlined'}
            label={strings.shoes.go}
            testID="see-shape"
            onPress={onNext}
          />
        </>
      }
    >
      <Body muted>{strings.shoes.body}</Body>
      <View>
        {pairs.map((pair) => (
          <LinkRow
            key={pair.id}
            title={nameOf(pair)}
            label={strings.shoes.edit(nameOf(pair))}
            notes={describe(pair)}
            onPress={() => onOpen(pair.id)}
          />
        ))}
      </View>
    </Screen>
  );
}

function describe({ size, fit, words }: Pair): string[] {
  const { lengths, widths, heels, length, width, heel } = strings.pair;
  const parts = [
    fit.length && `${length}: ${lengths[fit.length].toLowerCase()}`,
    fit.width && `${width}: ${widths[fit.width].toLowerCase()}`,
    fit.heel && `${heel}: ${heels[fit.heel].toLowerCase()}`,
  ].filter((part) => part !== null);
  return [size ? strings.size(size) : '', parts.join('. '), words].filter(Boolean);
}

type PairProps = VoiceProps & {
  pair: Pair | null;
  names: Name[];
  onSave: (pair: Omit<Pair, 'id'>) => void;
  onRemove: () => void;
  onBack: () => void;
};

export function PairScreen({ pair, names, onSave, onRemove, onBack, ...voice }: PairProps) {
  const [brand, setBrand] = useState(pair?.brand ?? '');
  const [model, setModel] = useState(pair?.model ?? '');
  const [value, setValue] = useState(pair?.size ? String(pair.size.value) : '');
  const [system, setSystem] = useState<SizeSystem | null>(pair?.size?.system ?? null);
  const [fit, setFit] = useState<Fit>(pair?.fit ?? emptyFit);
  const [words, setWords] = useState(pair?.words ?? '');
  const [problem, setProblem] = useState('');

  const filled = JSON.stringify([brand, model, value, system, fit, words]);
  const [start] = useState(filled);
  const { back, question } = useLeave(filled !== start, onBack);

  // Pressing the chosen answer again takes it back.
  const toggle = (change: Partial<Fit>) =>
    setFit((old) => {
      const [key] = Object.keys(change) as (keyof Fit)[];
      return { ...old, ...change, ...(key && old[key] === change[key] && { [key]: null }) };
    });

  const save = () => {
    if (!brand.trim()) return setProblem(strings.pair.brandMissing);
    const number = value.trim().replace(',', '.');
    const size = number && system ? { system, value: Number(number) } : null;
    if (number && !(size && isSize(size))) return setProblem(strings.pair.sizeWrong);
    onSave({ brand: brand.trim(), model: model.trim(), size, fit, words: words.trim() });
  };

  const heard = (sentence: string): Outcome => {
    const reading = readPair(sentence, names, { brand, model });
    const { fields } = reading;
    setProblem('');
    if (fields.brand !== undefined) {
      setBrand(fields.brand);
      // A new brand makes the old model wrong.
      if (fields.brand !== brand) setModel('');
    }
    if (fields.model !== undefined) setModel(fields.model);
    if (fields.size) {
      setValue(String(fields.size.value));
      setSystem(fields.size.system);
    }
    if (fields.fit) setFit((old) => ({ ...old, ...fields.fit }));
    // Words that the rules do not know may matter to the user, so they are kept.
    if (
      reading.status === 'unsure' ||
      (reading.status === 'understood' && reading.ignored.length)
    ) {
      setWords((old) => (old ? `${old} ${sentence.trim()}` : sentence.trim()));
    }
    if (reading.status === 'unsure') {
      return { ask: strings.pair.partly, confirm: true };
    }
    if (fields.sizeNumber !== undefined) {
      const { sizeNumber } = fields;
      setValue(String(sizeNumber));
      setSystem(null);
      return {
        ask: strings.pair.whichSystem(sizeNumber),
        choices: (['UK', 'US'] as const).map((one) => ({
          label: one,
          says: one === 'UK' ? ['British', 'English'] : ['American'],
          pick: () => {
            setSystem(one);
            return { ask: strings.pair.heard, confirm: true };
          },
        })),
      };
    }
    return { ask: strings.pair.heard, confirm: true };
  };

  return (
    <Screen
      title={strings.pair.title}
      step={2}
      onBack={back}
      footer={
        <>
          {problem ? <Notice>{problem}</Notice> : null}
          {question ?? (
            <VoiceBar
              {...voice}
              main={{ label: strings.pair.save, testID: 'pair-save', onPress: save }}
              example={strings.pair.example}
              hints={[...new Set(names.flatMap((name) => [name.brand, nameOf(name)]))]}
              onHeard={heard}
              onYes={save}
            />
          )}
          {pair && !question ? (
            <Button
              kind="plain"
              label={strings.pair.remove}
              testID="pair-remove"
              onPress={onRemove}
            />
          ) : null}
        </>
      }
    >
      <Field
        label={strings.pair.brand}
        testID="brand"
        value={brand}
        onChangeText={setBrand}
        autoCorrect={false}
      />
      <Field
        label={strings.pair.model}
        testID="model"
        value={model}
        onChangeText={setModel}
        autoCorrect={false}
      />
      <Field
        label={strings.pair.size}
        testID="size"
        value={value}
        onChangeText={(text) => {
          setValue(text);
          // Only a European size is this large.
          if (!system && Number(text.replace(',', '.')) >= 36) setSystem('EU');
        }}
        keyboardType="decimal-pad"
      />
      <Chips
        title={strings.pair.system}
        testID="system"
        options={['EU', 'UK', 'US']}
        names={strings.pair.systems}
        chosen={system}
        onChoose={setSystem}
      />
      <Chips
        title={strings.pair.length}
        testID="fit-length"
        options={lengthFits}
        names={strings.pair.lengths}
        chosen={fit.length}
        onChoose={(length) => toggle({ length })}
      />
      <Chips
        title={strings.pair.width}
        testID="fit-width"
        options={widthFits}
        names={strings.pair.widths}
        chosen={fit.width}
        onChoose={(width) => toggle({ width })}
      />
      <Chips
        title={strings.pair.heel}
        testID="fit-heel"
        options={heelFits}
        names={strings.pair.heels}
        chosen={fit.heel}
        onChoose={(heel) => toggle({ heel })}
      />
      <Field
        label={strings.pair.words}
        testID="words"
        value={words}
        onChangeText={setWords}
        multiline
      />
    </Screen>
  );
}

type ShapeProps = VoiceProps & {
  feet: Feet;
  pairs: Pair[];
  catalogue: Catalogue;
  onAdd: () => void;
  onNext: () => void;
  onBack: () => void;
};

export function ShapeScreen(props: ShapeProps) {
  const { feet, pairs, catalogue, onAdd, onNext, onBack, ...voice } = props;
  const shape = estimateShape(feet, pairs, catalogue);
  const [adding, setAdding] = useState(false);
  const heard = (sentence: string): Outcome => {
    const add = /\b(add|another|more)\b/i.test(sentence);
    setAdding(add);
    if (add) return { ask: strings.shape.askAdd, confirm: true };
    return /\b(find|show|go|yes|continue|next|shoes)\b/i.test(sentence)
      ? { ask: strings.shape.ask, confirm: true }
      : { again: strings.shape.unknown };
  };
  return (
    <Screen
      title={strings.shape.title}
      step={3}
      onBack={onBack}
      footer={
        <VoiceBar
          {...voice}
          main={{ label: strings.shape.go, testID: 'find-shoes', onPress: onNext }}
          example={strings.shape.example}
          onHeard={heard}
          onYes={() => (adding ? onAdd() : onNext())}
        />
      }
    >
      <View style={styles.close}>
        <Heading>{shape.width ? strings.shape.widths[shape.width] : strings.shape.noWidth}</Heading>
        {shape.narrowHeel ? <Body>{strings.shape.heel}</Body> : null}
        {shape.length ? <Body>{strings.shape.length(shape.length)}</Body> : null}
        <Verdict kind={shape.confidence === 'good' ? 'fits' : 'doubt'}>
          {strings.shape.confidence[shape.confidence]}
        </Verdict>
      </View>
      <Body muted>{strings.shape.last}</Body>
      {shape.clues.length > 0 ? (
        <View>
          <Heading>{strings.shape.how}</Heading>
          {shape.clues.map((clue, index) => (
            <Row key={index}>
              <Label>{clue.from === 'feet' ? strings.shape.feet : nameOf(clue.pair)}</Label>
              <Body>
                {clue.from === 'heel' ? strings.shape.heelSlips : strings.shape.tells(clue.tells)}
              </Body>
              {clue.from === 'pair' && !clue.lastKnown ? (
                <Small>{strings.shape.unknownLast}</Small>
              ) : null}
            </Row>
          ))}
        </View>
      ) : null}
      <Button kind="plain" label={strings.shape.add} onPress={onAdd} />
    </Screen>
  );
}

type CountryProps = VoiceProps & {
  country: string | null;
  onChoose: (country: string) => void;
  onBack: () => void;
};

/** The region of the phone's language settings. It is only a suggestion. */
function likelyCountry(): string | null {
  const region = /-([A-Z]{2})\b/.exec(Intl.DateTimeFormat().resolvedOptions().locale)?.[1];
  return region && euCountries.includes(region) ? region : null;
}

export function CountryScreen({ country, onChoose, onBack, ...voice }: CountryProps) {
  const [chosen, setChosen] = useState(country);
  const first = country ?? likelyCountry();
  const names = strings.country.names;
  const all = [...euCountries].sort((a, b) => names[a]!.localeCompare(names[b]!));
  const ordered = first ? [first, ...all.filter((one) => one !== first)] : all;
  return (
    <Screen
      title={strings.country.title}
      onBack={onBack}
      footer={
        <VoiceBar
          {...voice}
          example={strings.country.example}
          hints={Object.values(names)}
          onHeard={(sentence) => {
            const found = readCountry(sentence, names);
            if (!found) return { again: strings.country.unknown };
            setChosen(found);
            return { ask: strings.country.ask(names[found]!), confirm: true };
          }}
          onYes={() => chosen && onChoose(chosen)}
        />
      }
    >
      <Body muted>{strings.country.body}</Body>
      <View>
        {ordered.map((code) => (
          <LinkRow
            key={code}
            title={names[code]!}
            testID={`country-${code}`}
            onPress={() => onChoose(code)}
          />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: space[3], alignItems: 'flex-end' },
  half: { flex: 1 },
  close: { gap: space[2] },
});
