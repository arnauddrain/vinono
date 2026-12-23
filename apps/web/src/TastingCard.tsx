import type { Tasting } from '@vinono/shared';
import { Link } from 'wouter';
import { formatDate, plural, wineTitle } from './format';

export function TastingCard({
  tasting,
  showWine = true,
}: {
  tasting: Tasting;
  showWine?: boolean;
}) {
  const rows: [string, string | null][] = [
    ['Occasion', tasting.occasion],
    ['Convives', tasting.guests],
    ['Plats', tasting.dishes],
    ['Remarques', tasting.remarks],
  ];
  return (
    <article className="flex flex-col gap-2 rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-xl font-semibold">{formatDate(tasting.date)}</h3>
        <span className="text-lg text-stone-700">{plural(tasting.bottles, 'bouteille')}</span>
      </div>
      {showWine &&
        (tasting.wineId !== null && tasting.wineName !== null ? (
          <Link
            href={`/vins/${tasting.wineId}`}
            className="text-lg font-semibold text-wine-800 underline"
          >
            {wineTitle({ name: tasting.wineName, vintage: tasting.wineVintage })}
          </Link>
        ) : (
          <p className="text-lg text-stone-500 italic">Vin non renseigné</p>
        ))}
      <dl className="flex flex-col gap-1 text-lg">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label}>
              <dt className="inline font-medium">{label} : </dt>
              <dd className="inline whitespace-pre-line">{value}</dd>
            </div>
          ))}
      </dl>
      <Link
        href={`/degustations/${tasting.id}/modifier`}
        className="self-start text-lg text-wine-800 underline"
      >
        Modifier
      </Link>
    </article>
  );
}
