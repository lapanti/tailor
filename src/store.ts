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
/** A copy of what this version could not read. */
const UNREADABLE = 'tailor-unreadable';

async function read(): Promise<Saved> {
  const text = await AsyncStorage.getItem(KEY);
  if (!text) return nothingSaved;
  try {
    const old = JSON.parse(text) as Partial<Saved> | null;
    if (old?.version === 1) return { ...nothingSaved, ...old };
  } catch {
    // Fall through: it is kept as it is.
  }
  await AsyncStorage.setItem(UNREADABLE, text);
  return nothingSaved;
}

export type Store = {
  saved: Saved;
  update: (change: Partial<Saved> | ((saved: Saved) => Partial<Saved>)) => void;
  clear: () => void;
};

/**
 * `null` until the device has answered. When it cannot answer, the app must not start as if nothing were
 * saved, because the first change would then replace what is there.
 */
export function useStore(): Store | { retry: () => void } | null {
  const [saved, setSaved] = useState<Saved | null>(null);
  const [failed, setFailed] = useState(false);
  const writing = useRef(Promise.resolve());

  const load = useCallback(() => {
    read().then(
      (old) => {
        setFailed(false);
        setSaved(old);
      },
      () => setFailed(true),
    );
  }, []);
  useEffect(load, [load]);

  useEffect(() => {
    if (!saved || saved === nothingSaved) return;
    // One at a time, so that an older state never lands last.
    writing.current = writing.current
      .then(() => AsyncStorage.setItem(KEY, JSON.stringify(saved)))
      .catch(() => {});
  }, [saved]);

  const update = useCallback<Store['update']>((change) => {
    setSaved((old) => old && { ...old, ...(typeof change === 'function' ? change(old) : change) });
  }, []);
  const clear = useCallback(() => {
    writing.current = writing.current
      .then(() => AsyncStorage.multiRemove([KEY, UNREADABLE]))
      .catch(() => {});
    setSaved(nothingSaved);
  }, []);

  if (failed) return { retry: load };
  return saved && { saved, update, clear };
}
