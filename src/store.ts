import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';

import { emptyFeet, type Catalogue, type Dislike, type Feet, type Pair } from './core/types';

/** Everything the app remembers. It is kept on the device only. */
export type Saved = {
  version: 1;
  /** Whether the first questions have been answered. */
  ready: boolean;
  country: string | null;
  feet: Feet;
  pairs: Pair[];
  dislikes: Dislike[];
  rejected: string[];
  /** The user's own list of shoes, instead of the made-up ones. */
  catalogue: Catalogue | null;
  /** Where speech may be turned into text. Null until asked. */
  voice: 'any' | 'device' | null;
};

export const nothingSaved: Saved = {
  version: 1,
  ready: false,
  country: null,
  feet: emptyFeet,
  pairs: [],
  dislikes: [],
  rejected: [],
  catalogue: null,
  voice: null,
};

const KEY = 'tailor';

export type Store = {
  saved: Saved;
  update: (change: Partial<Saved> | ((saved: Saved) => Partial<Saved>)) => void;
  clear: () => void;
};

/** `null` until the device has answered. */
export function useStore(): Store | null {
  const [saved, setSaved] = useState<Saved | null>(null);
  const writing = useRef(Promise.resolve());

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((text) => {
        const old = text ? (JSON.parse(text) as Partial<Saved>) : null;
        setSaved(old?.version === 1 ? { ...nothingSaved, ...old } : nothingSaved);
      })
      .catch(() => setSaved(nothingSaved));
  }, []);

  useEffect(() => {
    if (!saved) return;
    // One at a time, so that an older state never lands last.
    writing.current = writing.current
      .then(() =>
        saved === nothingSaved
          ? AsyncStorage.removeItem(KEY)
          : AsyncStorage.setItem(KEY, JSON.stringify(saved)),
      )
      .catch(() => {});
  }, [saved]);

  const update = useCallback<Store['update']>((change) => {
    setSaved((old) => old && { ...old, ...(typeof change === 'function' ? change(old) : change) });
  }, []);
  const clear = useCallback(() => setSaved(nothingSaved), []);

  return saved && { saved, update, clear };
}
