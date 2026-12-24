import { useLocation, useParams } from 'wouter';
import { api, urls, type WineDetail } from '../api';
import { todayIso } from '../format';
import { TastingForm } from '../TastingForm';
import { ErrorMessage, Loading, PageTitle } from '../ui';
import { useData } from '../useData';
import { WineCard } from '../WineCard';

/** Takes bottles out of the cellar and logs the tasting. */
export function TakeOutPage() {
  const id = Number(useParams<{ id: string }>().id);
  const [, navigate] = useLocation();
  const { data, error } = useData<WineDetail>(urls.wine(id));

  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  if (!data) return <Loading />;
  const { wine } = data;

  return (
    <>
      <PageTitle back={`/vins/${id}`}>Sortir une bouteille</PageTitle>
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
