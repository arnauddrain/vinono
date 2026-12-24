import { useEffect, useState } from 'react';
import { errorMessage, request } from './api';

interface State<T> {
  url: string;
  data?: T;
  error?: string;
}

/**
 * Loads JSON from the API. Keeps showing the previous data while reloading.
 * A null URL loads nothing.
 */
export function useData<T>(url: string | null) {
  const [state, setState] = useState<State<T>>({ url: url ?? '' });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (url === null) return;
    let cancelled = false;
    request<T>('GET', url).then(
      (data) => {
        if (!cancelled) setState({ url, data });
      },
      (error: unknown) => {
        if (!cancelled) {
          setState((previous) => ({
            url,
            data: previous.url === url ? previous.data : undefined,
            error: errorMessage(error),
          }));
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [url, version]);

  const current: State<T> = state.url === url ? state : { url: url ?? '' };
  return { ...current, reload: () => setVersion((v) => v + 1) };
}

/** Session key: id of the cellar picked in the list, when it differs from the default one. */
export const CELLAR_CHOICE_KEY = 'cellar.choiceId';

/** Like useState, but kept for the browser session (e.g. list filters). */
export function useSessionState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    const stored = sessionStorage.getItem(key);
    return stored === null ? initial : (JSON.parse(stored) as T);
  });
  const update = (next: T) => {
    sessionStorage.setItem(key, JSON.stringify(next));
    setValue(next);
  };
  return [value, update] as const;
}
