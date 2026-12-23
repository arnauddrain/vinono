import { useLocation, useParams } from 'wouter';
import { api, urls, type WineDetail } from '../api';
import { todayIso } from '../format';
import { TastingForm } from '../TastingForm';
import { ErrorMessage, Loading, PageTitle } from '../ui';
import { useData } from '../useData';
import { WineCard } from '../WineCard';
import { WinePicker } from '../WinePicker';

export function TakeOutPage() {
  const params = useParams<{ id?: string }>();
  return params.id ? <TakeOutForm id={Number(params.id)} /> : <PickWine />;
}

/** Step 1: choose the wine among those still in the cellar. */
function PickWine() {
  const [, navigate] = useLocation();
  return (
    <>
      <PageTitle back="/">Sortir une bouteille</PageTitle>
      <p className="text-lg">Quel vin ouvrez-vous ?</p>
      <WinePicker
        filter={(wine) => wine.bottlesRemaining > 0}
        onPick={(wine) => navigate(`/vins/${wine.id}/sortir`)}
      />
    </>
  );
}

/** Step 2: log the tasting. */
function TakeOutForm({ id }: { id: number }) {
  const [, navigate] = useLocation();
  const { data, error } = useData<WineDetail>(urls.wine(id));

  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  if (!data) return <Loading />;
  const { wine } = data;

  return (
    <>
      <PageTitle back="/sortir">Sortir une bouteille</PageTitle>
      <WineCard wine={wine} />
      {wine.bottlesRemaining === 0 ? (
        <ErrorMessage>Il ne reste plus de bouteille de ce vin.</ErrorMessage>
      ) : (
        <TastingForm
          wineId={wine.id}
          maxBottles={wine.bottlesRemaining}
          initial={{
            date: todayIso(),
            bottles: '1',
            guests: '',
            occasion: '',
            dishes: '',
            remarks: '',
          }}
          submitLabel="Valider la sortie"
          onSubmit={async (input) => {
            await api.createTasting(input);
            navigate(`/vins/${wine.id}`, { replace: true });
          }}
        />
      )}
    </>
  );
}
