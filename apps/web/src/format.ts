import type { DrinkStatus, Wine } from '@vinono/shared';

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const longDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' });

const dateTime = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });

export function formatEuros(cents: number): string {
  return euros.format(cents / 100);
}

/** "12,50" → 1250. Empty → null. Invalid → NaN. */
export function parseEuros(value: string): number | null {
  const normalized = value.replace(/\s|€/g, '').replace(',', '.');
  if (normalized === '') return null;
  const amount = Number(normalized);
  return Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) : NaN;
}

export function centsToInput(cents: number | null): string {
  return cents === null ? '' : (cents / 100).toFixed(2).replace('.', ',').replace(',00', '');
}

/** ISO date (YYYY-MM-DD) → "24 décembre 2026". */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return longDate.format(new Date(year ?? 0, (month ?? 1) - 1, day ?? 1));
}

/** ISO timestamp → "24 déc. 2026, 10:30". */
export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}

export function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count > 1 ? pluralForm : singular}`;
}

export function wineTitle(wine: Pick<Wine, 'name' | 'vintage'>): string {
  return wine.vintage ? `${wine.name} ${wine.vintage}` : wine.name;
}

export function wineLocation(wine: Pick<Wine, 'cellar' | 'rack' | 'shelf'>): string | null {
  const parts = [
    wine.cellar,
    wine.rack && `casier ${wine.rack}`,
    wine.shelf && `étagère ${wine.shelf}`,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : null;
}

export const drinkStatusLabels: Record<DrinkStatus, string> = {
  keep: 'À garder',
  drink: 'À boire',
  'drink-soon': 'À boire vite',
};

export const drinkStatusColors: Record<DrinkStatus, string> = {
  keep: 'bg-sky-100 text-sky-900',
  drink: 'bg-green-100 text-green-900',
  'drink-soon': 'bg-orange-100 text-orange-900',
};

/** Colored mark for the wine type. */
export function typeColor(type: string | null): string {
  switch (type?.toLowerCase()) {
    case 'rouge':
      return 'bg-wine-800';
    case 'rosé':
      return 'bg-pink-300';
    case 'blanc':
    case 'gris':
      return 'bg-amber-200';
    case 'brut':
    case 'pétillant':
      return 'bg-yellow-300';
    case 'liquoreux':
    case 'moelleux':
    case 'doux':
      return 'bg-amber-500';
    default:
      return 'bg-stone-300';
  }
}

/** Lowercase, without accents: for search. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}
