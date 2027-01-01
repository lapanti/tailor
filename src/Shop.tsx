import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler } from 'react-native';

import { toBuildInfo } from './buildInfo';
import { demoCatalogue } from './core/catalogue';
import { learn } from './core/preferences';
import { recommend } from './core/recommend';
import type { Pair, Purpose } from './core/types';
import { Licences } from './Licences';
import { DataScreen } from './screens/DataScreen';
import { LearnedScreen, PurposeScreen, ResultsScreen, ShoeScreen } from './screens/finding';
import {
  CountryScreen,
  FeetScreen,
  PairScreen,
  ShapeScreen,
  ShoesScreen,
  StartScreen,
} from './screens/onboarding';
import type { Store } from './store';

const info = toBuildInfo({
  nativeVersion: Application.nativeApplicationVersion,
  nativeBuild: Application.nativeBuildVersion,
  configVersion: Constants.expoConfig?.version,
  commit: Constants.expoConfig?.extra?.commit,
});

type Route =
  | { screen: 'start' | 'feet' | 'shoes' | 'shape' | 'country' | 'purpose' }
  | { screen: 'learned' | 'data' | 'licences' }
  | { screen: 'pair'; id: string | null }
  | { screen: 'results'; purposes: Purpose[]; slots: string[]; note: string }
  | { screen: 'shoe'; id: string; purposes: Purpose[] };

const SHOWN = 3;

/** Every screen, and the way from one to the next. */
export function Shop({ saved, update, clear }: Store) {
  const [path, setPath] = useState<Route[]>([{ screen: saved.ready ? 'purpose' : 'start' }]);
  const route = path.at(-1)!;
  const open = (next: Route) => setPath((old) => [...old, next]);
  const back = useCallback(() => setPath((old) => (old.length > 1 ? old.slice(0, -1) : old)), []);

  useEffect(() => {
    if (path.length < 2) return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => listener.remove();
  }, [path.length, back]);

  const catalogue = saved.catalogue ?? demoCatalogue;
  const names = useMemo(
    () => catalogue.shoes.map(({ brand, model }) => ({ brand, model })),
    [catalogue],
  );
  const { feet, pairs, dislikes, rejected, country } = saved;
  const find = (purposes: Purpose[]) =>
    recommend({ purposes, country: country ?? '', feet, pairs, dislikes, rejected, catalogue });

  const voice = {
    voice: saved.voice,
    onVoice: (allowed: 'any' | 'device') => update({ voice: allowed }),
  };
  const toPurpose = () => {
    update({ ready: true });
    setPath([{ screen: 'purpose' }]);
  };

  switch (route.screen) {
    case 'start':
      return <StartScreen onStart={() => open({ screen: 'feet' })} />;
    case 'feet':
      return (
        <FeetScreen
          {...voice}
          feet={feet}
          onSave={(next) => {
            update({ feet: next });
            open({ screen: 'shoes' });
          }}
          onLater={(next) => {
            update({ feet: next });
            open({ screen: 'shoes' });
          }}
          onBack={back}
        />
      );
    case 'shoes':
      return (
        <ShoesScreen
          pairs={pairs}
          onOpen={(id) => open({ screen: 'pair', id })}
          onNext={() => open({ screen: 'shape' })}
          onBack={back}
        />
      );
    case 'pair': {
      const { id } = route;
      return (
        <PairScreen
          {...voice}
          key={id}
          pair={pairs.find((pair) => pair.id === id) ?? null}
          names={names}
          onSave={(pair) => {
            update((old) => ({ pairs: savePair(old.pairs, id, pair) }));
            back();
          }}
          onRemove={() => {
            update((old) => ({ pairs: old.pairs.filter((pair) => pair.id !== id) }));
            back();
          }}
          onBack={back}
        />
      );
    }
    case 'shape':
      return (
        <ShapeScreen
          {...voice}
          feet={feet}
          pairs={pairs}
          catalogue={catalogue}
          onAdd={() => open({ screen: 'pair', id: null })}
          onNext={() => (country ? toPurpose() : open({ screen: 'country' }))}
          onBack={back}
        />
      );
    case 'country':
      return (
        <CountryScreen
          {...voice}
          country={country}
          onChoose={(chosen) => {
            update({ country: chosen });
            toPurpose();
          }}
          onBack={back}
        />
      );
    case 'purpose':
      return (
        <PurposeScreen
          {...voice}
          country={country ?? ''}
          onFind={(purposes) => {
            const best = find(purposes).suggestions.slice(0, SHOWN);
            const slots = best.map(({ shoe }) => shoe.id);
            open({ screen: 'results', purposes, slots, note: '' });
          }}
          onOpen={(screen) => open({ screen: screen === 'shoes' ? 'feet' : screen })}
        />
      );
    case 'results': {
      const { purposes, slots, note } = route;
      const turnedDown = catalogue.shoes.filter(
        (shoe) =>
          rejected.includes(shoe.id) && purposes.every((one) => shoe.purposes.includes(one)),
      );
      return (
        <ResultsScreen
          {...voice}
          key={purposes.join()}
          result={find(purposes)}
          hidden={turnedDown.length}
          demo={!saved.catalogue}
          slots={slots}
          note={note}
          onShow={(nextSlots, nextNote) =>
            setPath((old) => [
              ...old.slice(0, -1),
              { screen: 'results', purposes, slots: nextSlots, note: nextNote },
            ])
          }
          onReject={(shoe, reason, style) =>
            update((old) => ({
              rejected: [...old.rejected, shoe.id],
              dislikes: learn(old.dislikes, shoe, reason, style),
            }))
          }
          onOpen={({ id }) => open({ screen: 'shoe', id, purposes })}
          onLearned={() => open({ screen: 'learned' })}
          onBack={back}
        />
      );
    }
    case 'shoe': {
      const suggestion = find(route.purposes).suggestions.find(({ shoe }) => shoe.id === route.id);
      return suggestion ? (
        <ShoeScreen suggestion={suggestion} catalogue={catalogue} onBack={back} />
      ) : null;
    }
    case 'learned':
      return (
        <LearnedScreen
          dislikes={dislikes}
          hidden={rejected.length}
          onForget={(dislike) =>
            update((old) => ({
              dislikes: old.dislikes.filter(
                ({ kind, value }) => kind !== dislike.kind || value !== dislike.value,
              ),
            }))
          }
          onShowHidden={() => update({ rejected: [] })}
          onBack={back}
        />
      );
    case 'data':
      return (
        <DataScreen
          saved={saved}
          info={info}
          onCatalogue={(next) => {
            // An updated list keeps the same ids, so the shoes that were turned down stay hidden.
            const ids = new Set((next ?? demoCatalogue).shoes.map(({ id }) => id));
            update((old) => ({
              catalogue: next,
              rejected: old.rejected.filter((id) => ids.has(id)),
            }));
          }}
          onAskVoice={() => update({ voice: null })}
          onRemove={() => {
            clear();
            setPath([{ screen: 'start' }]);
          }}
          onLicences={() => open({ screen: 'licences' })}
          onBack={back}
        />
      );
    case 'licences':
      return <Licences onClose={back} />;
  }
}

function savePair(pairs: Pair[], id: string | null, pair: Omit<Pair, 'id'>): Pair[] {
  if (id && pairs.some((one) => one.id === id)) {
    return pairs.map((one) => (one.id === id ? { ...pair, id } : one));
  }
  const last = Math.max(0, ...pairs.map((one) => Number(one.id)));
  return [...pairs, { ...pair, id: String(last + 1) }];
}
