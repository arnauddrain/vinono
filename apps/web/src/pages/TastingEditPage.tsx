import type { Tasting, Wine } from '@vinono/shared';
import { useState } from 'react';
import { useLocation, useParams } from 'wouter';
import { api, errorMessage, urls } from '../api';
import { wineTitle } from '../format';
import { TastingForm } from '../TastingForm';
import { Button, ErrorMessage, Loading, PageTitle } from '../ui';
import { useData } from '../useData';
import { WinePicker } from '../WinePicker';

export function TastingEditPage() {
  const id = Number(useParams<{ id: string }>().id);
  const { data: tastings, error } = useData<Tasting[]>(urls.tastings);

  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  if (!tastings) return <Loading />;
  const tasting = tastings.find((t) => t.id === id);
  if (!tasting)
    return <ErrorMessage>Cette dégustation n’existe pas ou a été supprimée.</ErrorMessage>;
  return <TastingEditor tasting={tasting} />;
}

function TastingEditor({ tasting }: { tasting: Tasting }) {
  const [, navigate] = useLocation();
  const [wine, setWine] = useState(
    tasting.wineId === null || tasting.wineName === null
      ? null
      : { id: tasting.wineId, name: tasting.wineName, vintage: tasting.wineVintage },
  );
  const [picking, setPicking] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();

  const back = tasting.wineId ? `/vins/${tasting.wineId}` : '/degustations';

  // A new wine must have enough bottles left, except for imported tastings
  // (already counted in the stock) and for the wine the tasting is already linked to.
  const canPick = (candidate: Wine) =>
    !tasting.affectsStock ||
    candidate.id === tasting.wineId ||
    candidate.bottlesRemaining >= tasting.bottles;

  async function remove() {
    const message =
      tasting.wineId && tasting.affectsStock
        ? 'Supprimer cette dégustation ? Les bouteilles reviendront en cave.'
        : 'Supprimer cette dégustation ?';
    if (!confirm(message)) return;
    try {
      await api.deleteTasting(tasting.id);
      navigate(back, { replace: true });
    } catch (e) {
      setDeleteError(errorMessage(e));
    }
  }

  if (picking) {
    return (
      <>
        <PageTitle>Choisir le vin</PageTitle>
        <Button variant="secondary" onClick={() => setPicking(false)}>
          Annuler
        </Button>
        <WinePicker
          filter={canPick}
          onPick={(picked) => {
            setWine(picked);
            setPicking(false);
          }}
        />
      </>
    );
  }

  return (
    <>
      <PageTitle back={back}>Modifier la dégustation</PageTitle>
      <div className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm">
        <span className="text-base text-stone-600">Vin</span>
        <span className="text-xl font-semibold">
          {wine ? wineTitle(wine) : 'Vin non renseigné'}
        </span>
        <Button variant="secondary" onClick={() => setPicking(true)}>
          {wine ? 'Changer de vin' : 'Choisir le vin'}
        </Button>
      </div>
      <TastingForm
        wineId={wine?.id ?? null}
        initial={{
          date: tasting.date,
          bottles: String(tasting.bottles),
          guests: tasting.guests ?? '',
          occasion: tasting.occasion ?? '',
          dishes: tasting.dishes ?? '',
          remarks: tasting.remarks ?? '',
        }}
        submitLabel="Enregistrer"
        onSubmit={async (input) => {
          await api.updateTasting(tasting.id, input);
          navigate(input.wineId ? `/vins/${input.wineId}` : '/degustations', { replace: true });
        }}
      />
      {deleteError && <ErrorMessage>{deleteError}</ErrorMessage>}
      <Button variant="danger" onClick={() => void remove()}>
        Supprimer la dégustation
      </Button>
    </>
  );
}
