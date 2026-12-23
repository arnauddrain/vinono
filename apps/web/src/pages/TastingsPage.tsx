import type { Tasting } from '@vinono/shared';
import { useMemo, useState } from 'react';
import { urls } from '../api';
import { normalize, plural } from '../format';
import { TastingCard } from '../TastingCard';
import { Button, ErrorMessage, Loading, PageTitle, TextInput } from '../ui';
import { useData, useSessionState } from '../useData';

const PAGE_SIZE = 50;

export function TastingsPage() {
  const { data: tastings, error } = useData<Tasting[]>(urls.tastings);
  const [query, setQuery] = useSessionState('tastings.query', '');
  const [shown, setShown] = useState(PAGE_SIZE);

  const indexed = useMemo(
    () =>
      (tastings ?? []).map((tasting) => ({
        tasting,
        text: normalize(
          [
            tasting.wineName,
            tasting.wineVintage,
            tasting.occasion,
            tasting.guests,
            tasting.dishes,
            tasting.remarks,
            tasting.date.slice(0, 4),
          ].join(' '),
        ),
      })),
    [tastings],
  );
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const visible = indexed
    .filter(({ text }) => words.every((word) => text.includes(word)))
    .map(({ tasting }) => tasting);

  return (
    <>
      <PageTitle>Dégustations</PageTitle>
      <TextInput
        type="search"
        placeholder="Rechercher…"
        aria-label="Rechercher"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setShown(PAGE_SIZE);
        }}
      />
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {!tastings && !error && <Loading />}
      {tastings && (
        <p className="text-lg text-stone-700">{plural(visible.length, 'dégustation')}</p>
      )}
      <ul className="flex flex-col gap-3">
        {visible.slice(0, shown).map((tasting) => (
          <li key={tasting.id}>
            <TastingCard tasting={tasting} />
          </li>
        ))}
      </ul>
      {visible.length > shown && (
        <Button variant="secondary" onClick={() => setShown(shown + PAGE_SIZE)}>
          Afficher plus
        </Button>
      )}
    </>
  );
}
