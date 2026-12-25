import { useState, type FormEvent } from 'react';
import { useLocation, useParams } from 'wouter';
import { api, errorMessage, urls, type WineDetail } from '../api';
import { formatDate, formatEuros, plural, typeColor, wineLocation, wineTitle } from '../format';
import { TastingCard } from '../TastingCard';
import { Button, ButtonLink, ErrorMessage, Loading, PageTitle, TextInput } from '../ui';
import { useData } from '../useData';
import { DrinkStatusBadge } from '../WineCard';
import { GlassIcon, PlusIcon } from '../icons';

export function WinePage() {
  const id = Number(useParams<{ id: string }>().id);
  const [, navigate] = useLocation();
  const { data, error, reload } = useData<WineDetail>(urls.wine(id));
  const [adding, setAdding] = useState(false);
  const [quantity, setQuantity] = useState('1');
  const [actionError, setActionError] = useState<string>();

  if (error && !data) {
    return (
      <>
        <PageTitle back="/">Vin</PageTitle>
        <ErrorMessage>{error}</ErrorMessage>
      </>
    );
  }
  if (!data) return <Loading />;
  const { wine, tastings } = data;

  async function addBottles(event: FormEvent) {
    event.preventDefault();
    try {
      await api.addBottles(id, { quantity: Number(quantity) });
      setAdding(false);
      setQuantity('1');
      setActionError(undefined);
      reload();
    } catch (e) {
      setActionError(errorMessage(e));
    }
  }

  async function remove() {
    if (
      !confirm(
        `Supprimer définitivement « ${wineTitle(wine)} » ? Ses dégustations restent dans le journal.`,
      )
    ) {
      return;
    }
    try {
      await api.deleteWine(id);
      navigate('/');
    } catch (e) {
      setActionError(errorMessage(e));
    }
  }

  const drinkWindow =
    wine.drinkFrom && wine.drinkUntil
      ? `de ${wine.drinkFrom} à ${wine.drinkUntil}`
      : wine.drinkFrom
        ? `à partir de ${wine.drinkFrom}`
        : wine.drinkUntil
          ? `avant ${wine.drinkUntil}`
          : null;
  const details: [string, string | null][] = [
    ['Type', wine.type],
    ['Appellation', wine.appellation],
    ['Producteur', wine.producerName],
    ['Région', wine.region],
    ['Pays', wine.country],
    ['À boire', drinkWindow],
    ['Emplacement', wineLocation(wine)],
    ['Acheté le', wine.purchaseDate && formatDate(wine.purchaseDate)],
    ['Acheté à', wine.purchasePlace],
    [
      'Prix d’achat',
      wine.purchasePriceCents !== null ? formatEuros(wine.purchasePriceCents) : null,
    ],
    ['Valeur', wine.valueCents !== null ? formatEuros(wine.valueCents) : null],
    ['Bouteilles', `${plural(wine.bottlesBought, 'achetée')}, ${plural(wine.bottlesDrunk, 'bue')}`],
  ];

  return (
    <>
      <PageTitle back="/">{wineTitle(wine)}</PageTitle>

      <div className="flex flex-wrap items-center gap-4">
        {/* The invisible ::before widens the hover area of the tooltip. */}
        <span
          title={wine.type ?? undefined}
          className={`relative h-10 w-2 rounded-full before:absolute before:-inset-x-3 before:inset-y-0 ${typeColor(wine.type)}`}
        />
        <span className="text-2xl font-semibold text-wine-800">
          {wine.bottlesRemaining
            ? `${plural(wine.bottlesRemaining, 'bouteille')} en cave`
            : 'Plus de bouteille en cave'}
        </span>
        <DrinkStatusBadge wine={wine} />
      </div>

      {actionError && <ErrorMessage>{actionError}</ErrorMessage>}

      <div className="grid gap-3 sm:grid-cols-2">
        {wine.bottlesRemaining > 0 && (
          <ButtonLink href={`/vins/${id}/sortir`}>
            <GlassIcon />
            Sortir une bouteille
          </ButtonLink>
        )}
        {!adding && (
          <Button variant="secondary" onClick={() => setAdding(true)}>
            <PlusIcon />
            Ajouter des bouteilles
          </Button>
        )}
      </div>

      {adding && (
        <form
          onSubmit={(e) => void addBottles(e)}
          className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm"
        >
          <label className="flex flex-col gap-1">
            <span className="text-lg font-medium">Combien de bouteilles ajouter ?</span>
            <TextInput
              type="number"
              inputMode="numeric"
              min={1}
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button type="submit">Ajouter</Button>
            <Button variant="secondary" onClick={() => setAdding(false)}>
              Annuler
            </Button>
          </div>
        </form>
      )}

      <dl className="grid gap-x-6 gap-y-3 rounded-2xl bg-white p-5 text-lg shadow-sm sm:grid-cols-2">
        {details
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label}>
              <dt className="text-base text-stone-600">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        {wine.remarks && (
          <div className="sm:col-span-2">
            <dt className="text-base text-stone-600">Remarques</dt>
            <dd className="whitespace-pre-line">{wine.remarks}</dd>
          </div>
        )}
      </dl>

      <div className="grid gap-3 sm:grid-cols-2">
        <ButtonLink href={`/vins/${id}/modifier`} variant="secondary">
          Modifier
        </ButtonLink>
        <Button variant="danger" onClick={() => void remove()}>
          Supprimer
        </Button>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-bold text-wine-800">Dégustations</h2>
        {tastings.length === 0 && (
          <p className="text-lg text-stone-600">Aucune dégustation pour ce vin.</p>
        )}
        {tastings.map((tasting) => (
          <TastingCard key={tasting.id} tasting={tasting} showWine={false} />
        ))}
      </section>
    </>
  );
}
