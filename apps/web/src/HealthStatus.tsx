import { useEffect, useState } from 'react';
import { healthResponseSchema } from '@vinono/shared';

type State = 'loading' | 'ok' | 'database-error' | 'offline';

const messages: Record<State, { text: string; className: string }> = {
  loading: {
    text: 'Vérification en cours…',
    className: 'border-stone-300 bg-white text-stone-700',
  },
  ok: { text: 'Tout fonctionne.', className: 'border-green-600 bg-green-50 text-green-900' },
  'database-error': {
    text: 'Le serveur répond, mais la base de données a un problème.',
    className: 'border-red-600 bg-red-50 text-red-900',
  },
  offline: {
    text: 'Impossible de joindre le serveur. Vérifiez la connexion Wi-Fi.',
    className: 'border-amber-600 bg-amber-50 text-amber-900',
  },
};

async function fetchHealthState(): Promise<State> {
  try {
    const response = await fetch('/api/health', { cache: 'no-store' });
    const health = healthResponseSchema.parse(await response.json());
    return health.status === 'ok' ? 'ok' : 'database-error';
  } catch {
    return 'offline';
  }
}

export function HealthStatus() {
  const [state, setState] = useState<State>('loading');

  useEffect(() => {
    let cancelled = false;
    void fetchHealthState().then((result) => {
      if (!cancelled) setState(result);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function recheck() {
    setState('loading');
    void fetchHealthState().then(setState);
  }

  const { text, className } = messages[state];

  return (
    <section className={`flex flex-col gap-4 rounded-2xl border-2 p-5 ${className}`}>
      <h2 className="text-xl font-semibold">État du serveur</h2>
      <p className="text-lg" role="status">
        {text}
      </p>
      <button
        type="button"
        onClick={recheck}
        disabled={state === 'loading'}
        className="min-h-14 rounded-xl bg-wine-800 px-6 text-lg font-semibold text-white active:bg-wine-900 disabled:opacity-60"
      >
        Vérifier à nouveau
      </button>
    </section>
  );
}
