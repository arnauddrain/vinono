import type { Cellar, Settings } from '@vinono/shared';
import { urls } from '../api';
import { CellarSettings } from '../CellarSettings';
import { logout } from '../logout';
import { Button, ButtonLink, ErrorMessage, Loading, PageTitle, Section } from '../ui';
import { useData } from '../useData';

export function SettingsPage() {
  const settings = useData<Settings>(urls.settings);
  const cellars = useData<Cellar[]>(urls.cellars);
  const error = settings.error ?? cellars.error;

  return (
    <>
      <PageTitle>Réglages</PageTitle>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {!error && !(settings.data && cellars.data) && <Loading />}
      {settings.data && cellars.data && (
        <CellarSettings
          initialCellars={cellars.data}
          initialDefault={settings.data.defaultCellarId}
        />
      )}
      <Section title="Historique">
        <p className="text-lg">Tout ce qui a été ajouté, modifié ou supprimé dans Vinono.</p>
        <ButtonLink href="/reglages/historique" variant="secondary">
          Voir l’historique
        </ButtonLink>
      </Section>
      <Section title="Connexion">
        <Button variant="secondary" onClick={() => void logout()}>
          Se déconnecter
        </Button>
      </Section>
    </>
  );
}
