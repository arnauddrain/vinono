import { drinkStatus, type Cellar, type Settings, type Wine } from '@vinono/shared';
import { useMemo, useState } from 'react';
import { urls } from '../api';
import { formatEuros, normalize, plural } from '../format';
import { ButtonLink, ErrorMessage, Field, Loading, Select, TextInput } from '../ui';
import { useData } from '../useData';
import { WineCard } from '../WineCard';
import { PlusIcon } from '../icons';

type Tab = 'in-stock' | 'drink' | 'keep' | 'all';

const tabs: { value: Tab; label: string }[] = [
  { value: 'in-stock', label: 'En cave' },
  { value: 'drink', label: 'À boire' },
  { value: 'keep', label: 'À garder' },
  { value: 'all', label: 'Toutes' },
];

const currentYear = new Date().getFullYear();

type Sort = 'drink' | 'vintage-asc' | 'vintage-desc' | 'purchase' | 'stock-desc' | 'stock-asc';

const sorts: { value: Sort; label: string }[] = [
  { value: 'drink', label: 'À boire en premier' },
  { value: 'vintage-asc', label: 'Millésime (ancien d’abord)' },
  { value: 'vintage-desc', label: 'Millésime (récent d’abord)' },
  { value: 'purchase', label: 'Date d’achat (récent d’abord)' },
  { value: 'stock-desc', label: 'Nombre de bouteilles (plus grand d’abord)' },
  { value: 'stock-asc', label: 'Nombre de bouteilles (plus petit d’abord)' },
];

/** Most urgent first: "à boire vite", then "à boire", then "à garder", then unknown. */
function drinkRank(wine: Wine): number {
  const order = { 'drink-soon': 0, drink: 1, keep: 2 } as const;
  const status = drinkStatus(wine, currentYear);
  return status ? order[status] : 3;
}

function urgencyYear(wine: Wine): number {
  const year = drinkRank(wine) === 2 ? wine.drinkFrom : (wine.drinkUntil ?? wine.drinkFrom);
  return year ?? 9999;
}

const byName = (a: Wine, b: Wine) =>
  a.name.localeCompare(b.name, 'fr') || (a.vintage ?? 0) - (b.vintage ?? 0);

const comparators: Record<Sort, (a: Wine, b: Wine) => number> = {
  drink: (a, b) =>
    Number(a.bottlesRemaining === 0) - Number(b.bottlesRemaining === 0) ||
    drinkRank(a) - drinkRank(b) ||
    // Within a group: the window that closes first, or for "à garder" the one ready first.
    urgencyYear(a) - urgencyYear(b) ||
    byName(a, b),
  // Wines without a vintage go last in both directions.
  'vintage-asc': (a, b) => (a.vintage ?? 9999) - (b.vintage ?? 9999) || byName(a, b),
  'vintage-desc': (a, b) => (b.vintage ?? 0) - (a.vintage ?? 0) || byName(a, b),
  purchase: (a, b) => (b.purchaseDate ?? '').localeCompare(a.purchaseDate ?? '') || byName(a, b),
  'stock-desc': (a, b) => b.bottlesRemaining - a.bottlesRemaining || byName(a, b),
  'stock-asc': (a, b) => a.bottlesRemaining - b.bottlesRemaining || byName(a, b),
};

function matchesTab(wine: Wine, tab: Tab): boolean {
  if (tab === 'all') return true;
  if (wine.bottlesRemaining === 0) return false;
  const status = drinkStatus(wine, currentYear);
  if (tab === 'drink') return status === 'drink' || status === 'drink-soon';
  if (tab === 'keep') return status === 'keep';
  return true;
}

function searchText(wine: Wine): string {
  return normalize(
    [
      wine.name,
      wine.vintage,
      wine.appellation,
      wine.producerName,
      wine.region,
      wine.country,
      wine.type,
      wine.remarks,
    ]
      .filter(Boolean)
      .join(' '),
  );
}

function distinct(wines: Wine[], key: 'type' | 'region'): string[] {
  const values = new Set(wines.map((wine) => wine[key]).filter((v): v is string => !!v));
  return [...values].sort((a, b) => a.localeCompare(b, 'fr'));
}

export function CellarPage() {
  const { data: wines, error } = useData<Wine[]>(urls.wines);
  const settings = useData<Settings>(urls.settings);
  const cellarList = useData<Cellar[]>(urls.cellars);
  const [tab, setTab] = useState<Tab>('in-stock');
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [region, setRegion] = useState('');
  // Null until another cellar is picked: the list then follows the default one.
  const [cellarChoice, setCellarChoice] = useState<number | 'all' | null>(null);
  const [sort, setSort] = useState<Sort>('drink');

  const indexed = useMemo(
    () => (wines ?? []).map((wine) => ({ wine, text: searchText(wine) })),
    [wines],
  );

  const all = wines ?? [];
  const cellars = cellarList.data ?? [];
  const wanted = cellarChoice ?? settings.data?.defaultCellarId;
  // Show everything if this cellar has been deleted meanwhile.
  const cellarId = cellars.find(({ id }) => id === wanted)?.id;
  // Wait for the cellars and the default one, so that the list does not change right after it appears.
  const ready = wines && (settings.data ?? settings.error) && (cellarList.data ?? cellarList.error);

  const words = normalize(query).split(/\s+/).filter(Boolean);
  const visible = indexed
    .filter(
      ({ wine, text }) =>
        matchesTab(wine, tab) &&
        (!type || wine.type === type) &&
        (!region || wine.region === region) &&
        (cellarId === undefined || wine.cellarId === cellarId) &&
        words.every((word) => text.includes(word)),
    )
    .map(({ wine }) => wine)
    .sort(comparators[sort]);

  const bottles = visible.reduce((sum, wine) => sum + wine.bottlesRemaining, 0);
  const purchaseValue = visible.reduce(
    (sum, wine) => sum + wine.bottlesRemaining * (wine.purchasePriceCents ?? 0),
    0,
  );
  const currentValue = visible.reduce(
    (sum, wine) => sum + wine.bottlesRemaining * (wine.valueCents ?? wine.purchasePriceCents ?? 0),
    0,
  );
  const filtersActive = !!(type || region);

  return (
    <>
      <ButtonLink href="/vins/nouveau">
        <PlusIcon />
        Ajouter un vin
      </ButtonLink>

      <TextInput
        type="search"
        placeholder="Rechercher…"
        aria-label="Rechercher"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Afficher">
        {tabs.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={tab === item.value}
            onClick={() => setTab(item.value)}
            className={`min-h-12 rounded-xl border-2 text-lg font-semibold ${
              tab === item.value
                ? 'border-wine-800 bg-wine-800 text-white'
                : 'border-stone-300 bg-white text-stone-800'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <details className="rounded-2xl bg-white p-4 shadow-sm" open={filtersActive}>
        <summary className="cursor-pointer text-lg font-semibold text-wine-800">
          Filtres{filtersActive ? ' (actifs)' : ''}
        </summary>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Select aria-label="Type" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Tous les types</option>
            {distinct(all, 'type').map((value) => (
              <option key={value}>{value}</option>
            ))}
          </Select>
          <Select aria-label="Région" value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="">Toutes les régions</option>
            {distinct(all, 'region').map((value) => (
              <option key={value}>{value}</option>
            ))}
          </Select>
        </div>
        {filtersActive && (
          <button
            type="button"
            className="mt-3 text-lg text-wine-800 underline"
            onClick={() => {
              setType('');
              setRegion('');
            }}
          >
            Effacer les filtres
          </button>
        )}
      </details>

      {error && <ErrorMessage>{error}</ErrorMessage>}
      {!ready && !error && <Loading />}

      {ready && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {cellars.length > 1 && (
              <Field label="Cave">
                <Select
                  value={cellarId ?? ''}
                  onChange={(e) => setCellarChoice(e.target.value ? Number(e.target.value) : 'all')}
                >
                  <option value="">Toutes les caves</option>
                  {cellars.map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
            <Field label="Trier par">
              <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                {sorts.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <p className="text-lg text-stone-700">
            {plural(visible.length, 'vin')} · {plural(bottles, 'bouteille')}
            {purchaseValue > 0 && <> · achat {formatEuros(purchaseValue)}</>}
            {currentValue > 0 && <> · valeur {formatEuros(currentValue)}</>}
          </p>
          <ul className="flex flex-col gap-3">
            {visible.map((wine) => (
              <li key={wine.id}>
                <WineCard wine={wine} href={`/vins/${wine.id}`} />
              </li>
            ))}
          </ul>
          {visible.length === 0 && (
            <p className="text-lg text-stone-600">Aucun vin ne correspond à cette recherche.</p>
          )}
        </>
      )}
    </>
  );
}
