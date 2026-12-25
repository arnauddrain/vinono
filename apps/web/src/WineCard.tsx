import { drinkStatus, type Wine } from '@vinono/shared';
import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { drinkStatusColors, drinkStatusLabels, typeColor, wineLocation, wineTitle } from './format';

const currentYear = new Date().getFullYear();

export function DrinkStatusBadge({ wine, compact = false }: { wine: Wine; compact?: boolean }) {
  const status = drinkStatus(wine, currentYear);
  if (!status || wine.bottlesRemaining === 0) return null;
  const size = compact ? 'px-2.5 py-0.5 text-sm' : 'px-3 py-1 text-base';
  return (
    <span
      className={`rounded-full font-semibold whitespace-nowrap ${size} ${drinkStatusColors[status]}`}
    >
      {drinkStatusLabels[status]}
    </span>
  );
}

/** A wine in a list. Links to its page unless an action is given. */
export function WineCard({
  wine,
  href,
  action,
}: {
  wine: Wine;
  href?: string;
  action?: ReactNode;
}) {
  const details = [wine.appellation, wine.producerName].filter(Boolean).join(' · ');
  const location = wineLocation(wine);
  const content = (
    <>
      {/* The invisible ::before widens the hover area of the tooltip. */}
      <span
        title={wine.type ?? undefined}
        className={`relative w-2 shrink-0 self-stretch rounded-full before:absolute before:-inset-x-3 before:inset-y-0 ${typeColor(wine.type)}`}
      />
      {/* Mobile: badge and count on a top row, text below at full width. Wider: right column. */}
      <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-start sm:gap-4">
        <span className="order-2 flex min-w-0 flex-1 flex-col gap-1 sm:order-1">
          <span className="text-xl font-semibold">{wineTitle(wine)}</span>
          {details && <span className="text-base text-stone-700">{details}</span>}
          {location && <span className="text-base text-stone-500">{location}</span>}
        </span>
        <span className="order-1 flex shrink-0 items-center gap-3 sm:order-2 sm:flex-col sm:items-end sm:gap-2">
          <DrinkStatusBadge wine={wine} compact />
          <span
            className={`ml-auto text-base whitespace-nowrap sm:ml-0 ${wine.bottlesRemaining ? 'text-stone-700' : 'text-stone-400'}`}
          >
            <span
              className={`text-2xl font-bold ${wine.bottlesRemaining ? 'text-wine-800' : 'text-stone-400'}`}
            >
              {wine.bottlesRemaining}
            </span>{' '}
            {wine.bottlesRemaining > 1 ? 'bouteilles' : 'bouteille'}
          </span>
        </span>
        {action && <span className="order-3 mt-2 shrink-0 self-start sm:mt-0">{action}</span>}
      </span>
    </>
  );
  const className = 'flex items-start gap-4 rounded-2xl bg-white p-4 shadow-sm';
  return href ? (
    <Link href={href} className={`${className} hover:shadow-md`}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}
