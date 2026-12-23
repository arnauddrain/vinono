import type { Wine } from '@vinono/shared';
import { urls } from './api';
import { normalize } from './format';
import { Button, ErrorMessage, Loading, TextInput } from './ui';
import { useData, useSessionState } from './useData';
import { WineCard } from './WineCard';

/** Searchable list of wines, each with a "Choisir" button. */
export function WinePicker({
  filter,
  onPick,
}: {
  filter: (wine: Wine) => boolean;
  onPick: (wine: Wine) => void;
}) {
  const { data: wines, error } = useData<Wine[]>(urls.wines);
  const [query, setQuery] = useSessionState('picker.query', '');

  const words = normalize(query).split(/\s+/).filter(Boolean);
  const visible = (wines ?? []).filter((wine) => {
    if (!filter(wine)) return false;
    const text = normalize(
      [wine.name, wine.vintage, wine.appellation, wine.producerName, wine.region].join(' '),
    );
    return words.every((word) => text.includes(word));
  });

  return (
    <>
      <TextInput
        type="search"
        placeholder="Rechercher un vin…"
        aria-label="Rechercher un vin"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {!wines && !error && <Loading />}
      <ul className="flex flex-col gap-3">
        {visible.map((wine) => (
          <li key={wine.id}>
            <WineCard
              wine={wine}
              action={
                <Button className="min-h-12 px-4" onClick={() => onPick(wine)}>
                  Choisir
                </Button>
              }
            />
          </li>
        ))}
      </ul>
      {wines && visible.length === 0 && (
        <p className="text-lg text-stone-600">Aucun vin ne correspond à cette recherche.</p>
      )}
    </>
  );
}
