import type { Log, LogAction, LogEntityType } from '@vinono/shared';
import { formatDate, formatEuros, plural } from './format';

export const actionLabels: Record<LogAction, string> = {
  create: 'Ajouts',
  update: 'Modifications',
  delete: 'Suppressions',
};

export const entityLabels: Record<LogEntityType, string> = {
  wine: 'Vins',
  tasting: 'Dégustations',
  producer: 'Producteurs',
  cellar: 'Caves',
  settings: 'Réglages',
  import: 'Import',
};

const titles: Record<LogEntityType, Record<LogAction, string>> = {
  wine: { create: 'Vin ajouté', update: 'Vin modifié', delete: 'Vin supprimé' },
  tasting: {
    create: 'Dégustation ajoutée',
    update: 'Dégustation modifiée',
    delete: 'Dégustation supprimée',
  },
  producer: {
    create: 'Producteur ajouté',
    update: 'Producteur modifié',
    delete: 'Producteur supprimé',
  },
  cellar: { create: 'Cave ajoutée', update: 'Cave modifiée', delete: 'Cave supprimée' },
  settings: {
    create: 'Réglages modifiés',
    update: 'Réglages modifiés',
    delete: 'Réglages modifiés',
  },
  import: {
    create: 'Import depuis Vin sur Vin',
    update: 'Import depuis Vin sur Vin',
    delete: 'Import depuis Vin sur Vin',
  },
};

const fieldLabels: Record<string, string> = {
  name: 'Nom',
  type: 'Type',
  appellation: 'Appellation',
  region: 'Région',
  country: 'Pays',
  vintage: 'Millésime',
  producerName: 'Producteur',
  bottlesBought: 'Bouteilles achetées',
  bottlesDrunk: 'Bouteilles bues',
  drinkFrom: 'À boire à partir de',
  drinkUntil: 'À boire avant',
  purchaseDate: 'Date d’achat',
  purchasePlace: 'Lieu d’achat',
  purchasePriceCents: 'Prix d’une bouteille',
  valueCents: 'Valeur d’une bouteille',
  cellar: 'Cave',
  rack: 'Casier',
  shelf: 'Étagère',
  remarks: 'Remarques',
  date: 'Date',
  bottles: 'Bouteilles',
  guests: 'Convives',
  occasion: 'Occasion',
  dishes: 'Plats',
  defaultCellar: 'Cave par défaut',
};

function formatValue(field: string, value: unknown): string {
  if (typeof value === 'number') return field.endsWith('Cents') ? formatEuros(value) : `${value}`;
  if (typeof value !== 'string' || value === '') {
    return field === 'defaultCellar' ? 'toutes' : 'vide';
  }
  if (field === 'date' || field === 'purchaseDate') return formatDate(value);
  return value.length > 80 ? `${value.slice(0, 80)}…` : value;
}

export function logTitle(log: Log): string {
  if (log.details?.addedBottles) return 'Bouteilles ajoutées';
  return titles[log.entityType][log.action];
}

/** What happened, one line per item. */
export function logLines(log: Log): string[] {
  const details = log.details ?? {};
  if (typeof details.addedBottles === 'number')
    return [`+ ${plural(details.addedBottles, 'bouteille')}`];

  if (log.entityType === 'import') {
    return [
      `${formatValue('', details['wines imported'])} vins, ${formatValue('', details['tastings imported'])} dégustations`,
    ];
  }

  if (log.action === 'update') {
    return Object.entries(details).flatMap(([field, change]) => {
      // The wine is stored as an id: its name is already on the entry.
      if (field === 'wineId') return ['Vin associé modifié'];
      const label = fieldLabels[field];
      if (!label || typeof change !== 'object' || change === null) return [];
      const { from, to } = change as { from?: unknown; to?: unknown };
      return [`${label} : ${formatValue(field, from)} → ${formatValue(field, to)}`];
    });
  }

  if (typeof details.movedWines === 'number' && typeof details.movedTo === 'string') {
    const moved = plural(details.movedWines, 'vin déplacé', 'vins déplacés');
    return [`${moved} vers ${details.movedTo}`];
  }

  const bottles = details.bottles ?? details.bottlesBought;
  const parts = [
    typeof bottles === 'number' && plural(bottles, 'bouteille'),
    typeof details.date === 'string' && `dégustation du ${formatDate(details.date)}`,
  ].filter((part) => part !== false);
  return parts.length ? [parts.join(' · ')] : [];
}
