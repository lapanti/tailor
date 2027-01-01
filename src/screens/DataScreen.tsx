import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { BuildInfo } from '../buildInfo';
import { Button } from '../Button';
import { parseCatalogue } from '../core/catalogue';
import type { Catalogue } from '../core/types';
import type { Saved } from '../store';
import { strings } from '../strings';
import { space } from '../theme';
import { Body, Field, Heading, Label, Notice, Screen, Small } from '../ui';

type Props = {
  saved: Saved;
  info: BuildInfo;
  onCatalogue: (catalogue: Catalogue | null) => void;
  onAskVoice: () => void;
  onRemove: () => void;
  onLicences: () => void;
  onBack: () => void;
};

export function DataScreen(props: Props) {
  const { saved, info, onCatalogue, onAskVoice, onRemove, onLicences, onBack } = props;
  const words = strings.data;
  const [list, setList] = useState('');
  const [mistake, setMistake] = useState('');
  const [removing, setRemoving] = useState(false);
  const [leavingList, setLeavingList] = useState(false);

  const use = () => {
    const result = parseCatalogue(list);
    if ('mistake' in result) return setMistake(result.mistake);
    setMistake('');
    setList('');
    onCatalogue(result.catalogue);
  };

  return (
    <Screen
      title={words.title}
      onBack={onBack}
      footer={
        <View style={styles.close}>
          <Small testID="version">{words.version(info.version, info.build)}</Small>
          <Small testID="commit">{words.commit(info.commit)}</Small>
        </View>
      }
    >
      <Body muted>{words.body}</Body>
      <Field
        label={words.copy}
        testID="saved"
        value={JSON.stringify(saved, null, 2)}
        // An editable field lets the text be selected and copied on every platform.
        onChangeText={() => {}}
        showSoftInputOnFocus={false}
        multiline
        numberOfLines={6}
      />

      <Heading>{words.list}</Heading>
      <Body muted>{words.listBody}</Body>
      {saved.catalogue ? (
        <>
          <Label>{words.used(saved.catalogue.shoes.length)}</Label>
          {leavingList ? (
            <View style={styles.close}>
              <Notice>{words.demoAsk}</Notice>
              <Button
                label={words.removeYes}
                onPress={() => {
                  setLeavingList(false);
                  onCatalogue(null);
                }}
              />
              <Button kind="outlined" label={words.keep} onPress={() => setLeavingList(false)} />
            </View>
          ) : (
            <Button kind="plain" label={words.demo} onPress={() => setLeavingList(true)} />
          )}
        </>
      ) : null}
      <Field
        label={words.listField}
        testID="list"
        value={list}
        onChangeText={setList}
        autoCapitalize="none"
        autoCorrect={false}
        multiline
        numberOfLines={6}
      />
      {mistake ? <Notice testID="mistake">{mistake}</Notice> : null}
      <Button kind="outlined" label={words.use} testID="use-list" onPress={use} />

      <View style={styles.links}>
        {saved.voice ? <Button kind="plain" label={words.voice} onPress={onAskVoice} /> : null}
        <Button
          kind="plain"
          label={strings.licences.title}
          testID="licences"
          onPress={onLicences}
        />
      </View>
      {removing ? (
        <View style={styles.close}>
          <Notice>{words.removeAsk}</Notice>
          <Button label={words.removeYes} testID="remove-yes" onPress={onRemove} />
          <Button kind="outlined" label={words.keep} onPress={() => setRemoving(false)} />
        </View>
      ) : (
        <Button
          kind="plain"
          label={words.remove}
          testID="remove"
          onPress={() => setRemoving(true)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  close: { gap: space[2] },
  links: { gap: space[1] },
});
