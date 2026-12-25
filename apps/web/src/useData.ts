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
