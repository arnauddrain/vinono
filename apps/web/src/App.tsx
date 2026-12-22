import { HealthStatus } from './HealthStatus';
import { UpdatePrompt } from './UpdatePrompt';

export function App() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-8 px-5 py-8">
      <header className="flex items-center gap-4">
        <img src="/logo.svg" alt="" className="size-16" />
        <div>
          <h1 className="text-4xl font-bold text-wine-800">Vinono</h1>
          <p className="text-lg text-stone-600">Ma cave à vin</p>
        </div>
      </header>

      <main className="flex flex-col gap-6">
        <HealthStatus />
        <p className="text-lg text-stone-600">La liste de vos vins arrive bientôt.</p>
      </main>

      <UpdatePrompt />
    </div>
  );
}
