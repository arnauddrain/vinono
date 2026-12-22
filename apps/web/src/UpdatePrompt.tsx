import { useRegisterSW } from 'virtual:pwa-register/react';

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    // The installed app may stay open for days: look for a new version every hour.
    onRegisteredSW(_url, registration) {
      if (registration) {
        setInterval(() => void registration.update(), UPDATE_CHECK_INTERVAL_MS);
      }
    },
  });

  if (!needRefresh) return null;

  return (
    <div
      role="alert"
      className="fixed inset-x-4 bottom-4 mx-auto flex max-w-2xl flex-col gap-4 rounded-2xl bg-wine-900 p-5 text-white shadow-xl"
    >
      <p className="text-lg">Une nouvelle version de Vinono est disponible.</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => void updateServiceWorker(true)}
          className="min-h-14 flex-1 rounded-xl bg-gold px-6 text-lg font-semibold text-wine-900"
        >
          Mettre à jour
        </button>
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          className="min-h-14 rounded-xl border-2 border-white/60 px-6 text-lg"
        >
          Plus tard
        </button>
      </div>
    </div>
  );
}
