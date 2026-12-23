import { drinkStatus, type Wine } from '@vinono/shared';
import { useMemo } from 'react';
import { urls } from '../api';
import { formatEuros, normalize, plural } from '../format';
import { ButtonLink, ErrorMessage, Loading, Select, TextInput } from '../ui';
import { useData, useSessionState } from '../useData';
import { WineCard } from '../WineCard';
import { GlassIcon, PlusIcon } from '../icons';

type Tab = 'in-stock' | 'drink' | 'keep' | 'all';

const tabs: { value: Tab; label: string }[] = [
  { value: 'in-stock', label: 'En cave' },
  { value: 'drink', label: 'À boire' },
  { value: 'keep', label: 'À garder' },
  { value: 'all', label: 'Toutes' },
];

const currentYear = new Date().getFullYear();

type Sort = 'drink' | 'purchase' | 'stock';

const sorts: { value: Sort; label: string }[] = [
  { value: 'drink', label: 'À boire en premier' },
  { value: 'purchase', label: 'Date d’achat (récent d’abord)' },
  { value: 'stock', label: 'Nombre de bouteilles' },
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
  purchase: (a, b) => (b.purchaseDate ?? '').localeCompare(a.purchaseDate ?? '') || byName(a, b),
  stock: (a, b) => b.bottlesRemaining - a.bottlesRemaining || byName(a, b),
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

function distinct(wines: Wine[], key: 'type' | 'region' | 'cellar'): string[] {
  const values = new Set(wines.map((wine) => wine[key]).filter((v): v is string => !!v));
  return [...values].sort((a, b) => a.localeCompare(b, 'fr'));
}

export function CellarPage() {
  const { data: wines, error } = useData<Wine[]>(urls.wines);
  const [tab, setTab] = useSessionState<Tab>('cellar.tab', 'in-stock');
  const [query, setQuery] = useSessionState('cellar.query', '');
  const [type, setType] = useSessionState('cellar.type', '');
  const [region, setRegion] = useSessionState('cellar.region', '');
  const [cellar, setCellar] = useSessionState('cellar.cellar', '');
  const [sort, setSort] = useSessionState<Sort>('cellar.sort', 'drink');

  const indexed = useMemo(
    () => (wines ?? []).map((wine) => ({ wine, text: searchText(wine) })),
    [wines],
  );

  const words = normalize(query).split(/\s+/).filter(Boolean);
  const visible = indexed
    .filter(
      ({ wine, text }) =>
        matchesTab(wine, tab) &&
        (!type || wine.type === type) &&
        (!region || wine.region === region) &&
        (!cellar || wine.cellar === cellar) &&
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
  const filtersActive = !!(type || region || cellar);
  const all = wines ?? [];

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <ButtonLink href="/sortir">
          <GlassIcon />
          Sortir une bouteille
        </ButtonLink>
        <ButtonLink href="/vins/nouveau" variant="secondary">
          <PlusIcon />
          Ajouter un vin
        </ButtonLink>
      </div>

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
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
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
          <Select aria-label="Cave" value={cellar} onChange={(e) => setCellar(e.target.value)}>
            <option value="">Toutes les caves</option>
            {distinct(all, 'cellar').map((value) => (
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
              setCellar('');
            }}
          >
            Effacer les filtres
          </button>
        )}
      </details>

      {error && <ErrorMessage>{error}</ErrorMessage>}
      {!wines && !error && <Loading />}

      {wines && (
        <>
          <label className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
            <span className="text-lg font-medium">Trier par</span>
            <Select
              className="sm:w-80"
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
            >
              {sorts.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </Select>
          </label>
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
