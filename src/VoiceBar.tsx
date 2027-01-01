import { useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { Button } from './Button';
import { readAnswer, readChoice } from './core/interpret';
import { canListen, canStayOnDevice, listen, type Listening } from './speech';
import type { Saved } from './store';
import { strings } from './strings';
import { space } from './theme';
import { Body, Field, Label, Small } from './ui';

/** `says` are other words for the same choice. */
type Choice = { label: string; says?: string[]; pick: () => Outcome | null };

/** What a screen makes of a sentence. It has already filled in its own fields. */
export type Outcome =
  /** Ask whether it is right. "Yes" calls `onYes`. */
  | { ask: string; confirm: true }
  /** Something is missing. Each choice gives the next outcome. */
  | { ask: string; choices: Choice[] }
  | { again: string };

export type VoiceProps = {
  voice: Saved['voice'];
  onVoice: (voice: 'any' | 'device') => void;
};

type Props = VoiceProps & {
  /** The button for the hand. */
  main?: { label: string; onPress: () => void; testID?: string };
  example?: string;
  hints?: string[];
  onHeard: (sentence: string) => Outcome;
  onYes: () => void;
};

type Mode =
  | { is: 'idle' }
  | { is: 'consent' }
  | { is: 'listening'; live: boolean; note?: string }
  | { is: 'checking'; outcome: Outcome };

/** Speech, writing and buttons lead to the same fields, and then the app asks if they are right. */
export function VoiceBar(props: Props) {
  const { voice, onVoice, main, example, hints = [] } = props;
  const [mode, setMode] = useState<Mode>({ is: 'idle' });
  const [heard, setHeard] = useState('');
  const session = useRef<Listening | null>(null);
  const answering = useRef<Outcome | null>(null);
  const slow = useRef<ReturnType<typeof setTimeout>>(undefined);
  const text = useRef('');

  // The recogniser answers much later, when the fields may have changed.
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
    text.current = heard;
  });
  useEffect(
    () => () => {
      clearTimeout(slow.current);
      session.current?.cancel();
    },
    [],
  );

  const start = (allowed: 'any' | 'device', note?: string) => {
    session.current?.cancel();
    setHeard('');
    if (!canListen()) {
      setMode({ is: 'listening', live: false, note: note ?? strings.voice.write });
      return;
    }
    let words = '';
    setMode({ is: 'listening', live: true, note });
    session.current = listen(
      { hints, onlyOnDevice: allowed === 'device' },
      {
        onText: (said) => {
          words = said;
          setHeard(said);
        },
        onEnd: (problem) => {
          session.current = null;
          if (problem) {
            setMode({ is: 'listening', live: false, note: strings.voice.problems[problem] });
          } else {
            understand(words);
          }
        },
      },
    );
  };

  const talk = (note?: string) => {
    if (canListen() && !voice) setMode({ is: 'consent' });
    else start(voice ?? 'any', note);
  };

  const finish = (outcome: Outcome | null) => {
    answering.current = outcome;
    setMode(outcome ? { is: 'checking', outcome } : { is: 'idle' });
  };

  const understand = (sentence: string) => {
    if (!sentence.trim()) {
      setMode({ is: 'listening', live: false, note: strings.voice.problems.nothing });
      return;
    }
    const before = answering.current;
    if (before && 'choices' in before) {
      const names = before.choices.map(({ label, says = [] }) => [label, ...says]);
      const chosen = readChoice(sentence, names);
      if (chosen !== null) return finish(before.choices[chosen]!.pick());
    }
    const answer = before && 'confirm' in before ? readAnswer(sentence) : null;
    if (answer === 'yes') {
      finish(null);
      latest.current.onYes();
    } else if (answer === 'no') {
      talk(strings.voice.again);
    } else {
      finish(latest.current.onHeard(sentence));
    }
  };

  const cancel = () => {
    session.current?.cancel();
    session.current = null;
    finish(null);
  };

  // The back button of the phone closes the question before it leaves the screen.
  const open = mode.is !== 'idle';
  const close = useRef(cancel);
  useEffect(() => {
    close.current = cancel;
  });
  useEffect(() => {
    if (!open) return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      close.current();
      return true;
    });
    return () => listener.remove();
  }, [open]);

  const done = () => {
    const live = session.current;
    if (!live) return understand(heard);
    // The last word may still be on its way: "27" can become "27.1".
    live.stop();
    clearTimeout(slow.current);
    slow.current = setTimeout(() => {
      if (session.current !== live) return;
      session.current = null;
      live.cancel();
      understand(text.current);
    }, 2000);
  };

  if (mode.is === 'consent') {
    const allow = (choice: 'any' | 'device') => {
      onVoice(choice);
      start(choice);
    };
    return (
      <View style={styles.panel}>
        <Label>{strings.voice.consent.title}</Label>
        <Body muted>{strings.voice.consent.body}</Body>
        {canStayOnDevice() ? (
          <Button
            kind="outlined"
            label={strings.voice.consent.device}
            onPress={() => allow('device')}
          />
        ) : null}
        <Button kind="outlined" label={strings.voice.consent.any} onPress={() => allow('any')} />
        <Button
          kind="plain"
          label={strings.voice.consent.no}
          testID="write"
          onPress={() => setMode({ is: 'listening', live: false })}
        />
      </View>
    );
  }

  if (mode.is === 'listening') {
    return (
      <View accessibilityLiveRegion="polite" style={styles.panel}>
        {mode.note ? <Label>{mode.note}</Label> : null}
        {mode.live ? <Label>{strings.voice.listening}</Label> : null}
        {example ? <Small>{example}</Small> : null}
        <Field
          label={strings.voice.field}
          testID="said"
          value={heard}
          onChangeText={(words) => {
            // Writing takes over from the microphone.
            session.current?.cancel();
            session.current = null;
            setHeard(words);
          }}
          multiline
        />
        <View style={styles.buttons}>
          <View style={styles.wide}>
            <Button label={strings.voice.done} testID="said-done" onPress={done} />
          </View>
          <Button kind="outlined" label={strings.voice.cancel} onPress={cancel} />
        </View>
      </View>
    );
  }

  if (mode.is === 'checking') {
    const { outcome } = mode;
    return (
      <View accessibilityLiveRegion="polite" style={styles.panel}>
        <Label>{'ask' in outcome ? outcome.ask : outcome.again}</Label>
        {'choices' in outcome ? (
          <View style={styles.choices}>
            {outcome.choices.map(({ label, pick }, index) => (
              <Button key={index} kind="outlined" label={label} onPress={() => finish(pick())} />
            ))}
          </View>
        ) : null}
        <View style={styles.buttons}>
          {'confirm' in outcome ? (
            <View style={styles.wide}>
              <Button
                label={strings.voice.yes}
                testID="yes"
                onPress={() => {
                  finish(null);
                  props.onYes();
                }}
              />
            </View>
          ) : null}
          <Button
            kind="outlined"
            label={'confirm' in outcome ? strings.voice.change : strings.voice.talk}
            testID="change"
            onPress={() => talk()}
          />
          {'confirm' in outcome ? null : (
            <Button kind="outlined" label={strings.voice.cancel} onPress={cancel} />
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.buttons}>
      {main ? (
        <View style={styles.wide}>
          <Button label={main.label} testID={main.testID} onPress={main.onPress} />
        </View>
      ) : null}
      <View style={main ? undefined : styles.wide}>
        <Button kind="outlined" label={strings.voice.talk} testID="talk" onPress={() => talk()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: space[3] },
  buttons: { flexDirection: 'row', gap: space[3] },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  wide: { flex: 1 },
});
