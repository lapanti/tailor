import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { Button } from '../Button';
import { places, readPurposes, readRejection, type Rejection } from '../core/interpret';
import { lesson } from '../core/preferences';
import { leftOutReasons, type Result, type Suggestion } from '../core/recommend';
import {
  purposes,
  rejectReasons,
  type Catalogue,
  type Dislike,
  type Purpose,
  type RejectReason,
  type Shoe,
  type Style,
} from '../core/types';
import { strings } from '../strings';
import { space } from '../theme';
import {
  Body,
  Chips,
  Fact,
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

const nameOf = ({ brand, model }: { brand: string; model: string }) => `${brand} ${model}`.trim();

type PurposeProps = VoiceProps & {
  country: string;
  onFind: (chosen: Purpose[]) => void;
  onOpen: (screen: 'shoes' | 'learned' | 'data' | 'country') => void;
};

export function PurposeScreen({ country, onFind, onOpen, ...voice }: PurposeProps) {
  const [chosen, setChosen] = useState<Purpose[]>([]);
  return (
    <Screen
      title={strings.purpose.title}
      footer={
        <VoiceBar
          {...voice}
          example={strings.purpose.example}
          onHeard={(sentence) => {
            const reading = readPurposes(sentence);
            if (reading.status !== 'understood') return { again: strings.purpose.unknown };
            setChosen(reading.fields);
            return { ask: strings.purpose.ask(reading.fields), confirm: true };
          }}
          onYes={() => onFind(chosen)}
        />
      }
    >
      <View>
        {purposes.map((purpose) => (
          <LinkRow
            key={purpose}
            title={strings.purposes[purpose]}
            notes={[strings.purpose.notes[purpose]]}
            testID={`purpose-${purpose}`}
            onPress={() => onFind([purpose])}
          />
        ))}
      </View>
      <View style={styles.links}>
        <Button kind="plain" label={strings.purpose.shoes} onPress={() => onOpen('shoes')} />
        <Button
          kind="plain"
          label={strings.purpose.learned}
          testID="learned"
          onPress={() => onOpen('learned')}
        />
        <Button
          kind="plain"
          label={strings.purpose.country(strings.country.names[country] ?? country)}
          onPress={() => onOpen('country')}
        />
        <Button
          kind="plain"
          label={strings.purpose.data}
          testID="data"
          onPress={() => onOpen('data')}
        />
      </View>
    </Screen>
  );
}

type ResultsProps = VoiceProps & {
  result: Result;
  /** How many good pairs the user has turned down before. */
  hidden: number;
  demo: boolean;
  /** The pairs in sight and the last message. They outlive a visit to another screen. */
  slots: string[];
  note: string;
  onShow: (slots: string[], note: string) => void;
  onReject: (shoe: Shoe, reason: RejectReason, style?: Style) => void;
  onOpen: (shoe: Shoe) => void;
  onLearned: () => void;
  onBack: () => void;
};

export function ResultsScreen(props: ResultsProps) {
  const { result, hidden, demo, slots, note, onShow, ...rest } = props;
  const { onReject, onOpen, onLearned, onBack, ...voice } = rest;
  // A new number closes the spoken question when a hand has answered it.
  const [byHand, setByHand] = useState(0);
  const [asking, setAsking] = useState<string | null>(null);
  const [pending, setPending] = useState<Rejection | null>(null);

  const shown = slots
    .map((id) => result.suggestions.find(({ shoe }) => shoe.id === id))
    .filter((one) => one !== undefined);

  /** One model may come in several colours. */
  const nameIn = (shoe: Shoe) => {
    const twins = shown.filter((one) => nameOf(one.shoe) === nameOf(shoe));
    const colour = strings.shoe.colours[shoe.colour].toLowerCase();
    return twins.length > 1 ? `${nameOf(shoe)}, ${colour}` : nameOf(shoe);
  };

  const reject = (shoe: Shoe, reason: RejectReason, style?: Style) => {
    // The other two stay where they are. The best one that is not shown takes the empty place.
    const fresh = result.suggestions.find(({ shoe: { id } }) => !slots.includes(id));
    const next = slots
      .map((id) => (id === shoe.id ? fresh?.shoe.id : id))
      .filter((id) => id !== undefined);
    const learns = reason === 'own' || lesson(shoe, reason, style);
    const thanks = strings.results.noted[learns ? reason : 'other'];
    onShow(next, [thanks, fresh ? '' : strings.results.noMore].join(' ').trim());
    setAsking(null);
    setPending(null);
    onReject(shoe, reason, style);
  };

  const propose = (rejection: Rejection): Outcome => {
    const shoe = shown.find((one) => one.shoe.id === rejection.shoeId)?.shoe;
    if (!shoe) {
      return {
        ask: strings.results.which,
        choices: shown.map(({ shoe: one }, index) => ({
          label: nameIn(one),
          says: [one.brand, one.model, ...places(shown.length, index)],
          pick: () => propose({ ...rejection, shoeId: one.id }),
        })),
      };
    }
    setAsking(shoe.id);
    if (!rejection.reason) {
      return {
        ask: strings.results.why,
        choices: rejectReasons.map((reason) => ({
          label: strings.results.reasons[reason],
          pick: () => propose({ ...rejection, reason }),
        })),
      };
    }
    setPending(rejection);
    return {
      ask: strings.results.askReject(nameIn(shoe), rejection.reason, rejection.style),
      confirm: true,
    };
  };

  const heard = (sentence: string): Outcome => {
    const reading = readRejection(
      sentence,
      shown.map(({ shoe }) => shoe),
      asking ?? undefined,
    );
    return reading.status === 'unsure' ? { again: strings.voice.unsure } : propose(reading.fields);
  };

  const left = leftOutReasons.filter((reason) => result.leftOut[reason] > 0);
  const none = shown.length === 0;

  return (
    <Screen
      title={none ? strings.results.none : strings.results.title}
      onBack={onBack}
      footer={
        none ? (
          <Button label={strings.results.change} onPress={onBack} />
        ) : (
          <VoiceBar
            {...voice}
            key={byHand}
            example={strings.results.example}
            hints={shown.map(({ shoe }) => nameOf(shoe))}
            onHeard={heard}
            onYes={() => {
              const shoe = shown.find((one) => one.shoe.id === pending?.shoeId)?.shoe;
              if (shoe && pending?.reason) reject(shoe, pending.reason, pending.style);
            }}
          />
        )
      }
    >
      {demo ? <Small testID="demo">{strings.results.demo}</Small> : null}
      {note ? (
        <View style={styles.close}>
          <Notice testID="note">{note}</Notice>
          <Button kind="plain" label={strings.purpose.learned} onPress={onLearned} />
        </View>
      ) : null}
      {none ? (
        <>
          <Body muted>{strings.results.noneBody}</Body>
          <View>
            {left.map((reason) => (
              <Fact
                key={reason}
                name={strings.results.leftOut[reason]}
                value={strings.results.pairs(result.leftOut[reason])}
              />
            ))}
            {hidden > 0 ? (
              <Fact name={strings.results.leftOut.hidden} value={strings.results.pairs(hidden)} />
            ) : null}
          </View>
        </>
      ) : null}
      <View>
        {shown.map((suggestion) => (
          <View key={suggestion.shoe.id}>
            <LinkRow
              title={nameOf(suggestion.shoe)}
              notes={[
                [
                  strings.euros(suggestion.shoe.euros),
                  strings.size(suggestion.size),
                  strings.shoe.colours[suggestion.shoe.colour],
                ].join(' · '),
                ...reasons(suggestion),
              ]}
              testID={`shoe-${suggestion.shoe.id}`}
              onPress={() => onOpen(suggestion.shoe)}
            />
            <Fit suggestion={suggestion} />
            {asking === suggestion.shoe.id ? (
              <Chips
                title={strings.results.why}
                testID="why"
                options={rejectReasons}
                names={strings.results.reasons}
                chosen={pending?.reason ?? null}
                onChoose={(reason) => {
                  setByHand((count) => count + 1);
                  reject(suggestion.shoe, reason);
                }}
              />
            ) : (
              <Button
                kind="plain"
                label={strings.results.reject}
                accessibilityLabel={strings.results.rejectName(nameIn(suggestion.shoe))}
                testID={`reject-${suggestion.shoe.id}`}
                onPress={() => {
                  setByHand((count) => count + 1);
                  setPending(null);
                  setAsking(suggestion.shoe.id);
                }}
              />
            )}
          </View>
        ))}
      </View>
    </Screen>
  );
}

const Fit = ({ suggestion }: { suggestion: Suggestion }) =>
  suggestion.sure ? (
    <Verdict kind="fits">{strings.results.likely}</Verdict>
  ) : (
    <Verdict kind="doubt">{strings.results.uncertain}</Verdict>
  );

/** The reasons come from the same facts as the order, and never from a language model. */
function reasons({ basis, width, agrees }: Suggestion): string[] {
  const { results } = strings;
  const size =
    basis.kind === 'sameLast' || basis.kind === 'otherPair'
      ? results[basis.kind](nameOf(basis.pair))
      : results[basis.kind];
  return [`${size} ${results.width[width]}`, agrees ? '' : results.disagrees].filter(Boolean);
}

type ShoeProps = { suggestion: Suggestion; catalogue: Catalogue; onBack: () => void };

export function ShoeScreen({ suggestion, catalogue, onBack }: ShoeProps) {
  const { shoe, size } = suggestion;
  const words = strings.shoe;
  const last = catalogue.lasts.find(
    ({ brand, name }) => brand === shoe.brand && name === shoe.last,
  );
  const { url } = shoe;
  return (
    <Screen
      title={nameOf(shoe)}
      onBack={onBack}
      footer={
        url ? (
          <Button label={words.open} onPress={() => void Linking.openURL(url)} />
        ) : (
          <Small>{words.noLink}</Small>
        )
      }
    >
      <View style={styles.close}>
        <Label>{`${strings.euros(shoe.euros)} · ${strings.size(size)}`}</Label>
        <Fit suggestion={suggestion} />
        {reasons(suggestion).map((reason) => (
          <Body key={reason}>{reason}</Body>
        ))}
      </View>
      <View>
        <Heading>{words.facts}</Heading>
        <Fact name={words.last} value={shoe.last ?? words.unknown} />
        <Fact name={words.width} value={last?.width ? words.widths[last.width] : words.unknown} />
        <Fact name={words.construction} value={shoe.construction ?? words.unknown} />
        <Fact name={words.sole} value={shoe.sole ?? words.unknown} />
        <Fact name={words.colour} value={words.colours[shoe.colour]} />
        <Fact name={words.finish} value={words.finishes[shoe.finish]} />
      </View>
      <Small>{words.checked(shoe.checked)}</Small>
    </Screen>
  );
}

type LearnedProps = {
  dislikes: Dislike[];
  hidden: number;
  onForget: (dislike: Dislike) => void;
  onShowHidden: () => void;
  onBack: () => void;
};

export function LearnedScreen(props: LearnedProps) {
  const { dislikes, hidden, onForget, onShowHidden, onBack } = props;
  const words = strings.learned;
  return (
    <Screen title={words.title} onBack={onBack}>
      <Body muted>{words.body}</Body>
      {dislikes.length === 0 ? <Body>{words.empty}</Body> : <Heading>{words.less}</Heading>}
      <View>
        {dislikes.map((dislike) => (
          <Row key={`${dislike.kind}-${dislike.value}`}>
            <Label>{words.name(dislike)}</Label>
            <Small>{words.times(dislike.times)}</Small>
            <Button
              kind="plain"
              label={words.forget}
              accessibilityLabel={`${words.forget}: ${words.name(dislike)}`}
              onPress={() => onForget(dislike)}
            />
          </Row>
        ))}
      </View>
      {dislikes.length > 0 ? <Small>{words.small}</Small> : null}
      {hidden > 0 ? (
        <View style={styles.close}>
          <Body>{words.hidden(hidden)}</Body>
          <Button kind="plain" label={words.show} onPress={onShowHidden} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  links: { gap: space[1] },
  close: { gap: space[2] },
});
