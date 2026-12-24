import { z } from 'zod';
import { isoDate, optionalCents, optionalText, optionalYear, timestamps } from './fields.js';

/** Data sent by the client to create or edit a wine (one wine = one purchase). */
export const wineInputSchema = z
  .object({
    name: z.string().trim().min(1, 'Le nom est obligatoire').max(200),
    type: optionalText,
    appellation: optionalText,
    region: optionalText,
    country: optionalText,
    vintage: optionalYear,
    /** Producer name: matched case-insensitively, created if unknown. */
    producerName: optionalText,
    bottlesBought: z.number().int().min(0).max(10000),
    bottlesDrunk: z.number().int().min(0).max(10000),
    drinkFrom: optionalYear,
    drinkUntil: optionalYear,
    purchaseDate: isoDate.nullable(),
    purchasePlace: optionalText,
    purchasePriceCents: optionalCents,
    valueCents: optionalCents,
    cellarId: z.number().int().nullable(),
    rack: optionalText,
    shelf: optionalText,
    remarks: optionalText,
  })
  .refine((wine) => wine.bottlesDrunk <= wine.bottlesBought, {
    message: 'Il ne peut pas y avoir plus de bouteilles bues que de bouteilles achetées',
    path: ['bottlesDrunk'],
  })
  .refine(
    (wine) =>
      wine.drinkFrom === null || wine.drinkUntil === null || wine.drinkFrom <= wine.drinkUntil,
    { message: 'L’apogée de début doit précéder celle de fin', path: ['drinkUntil'] },
  );

export type WineInput = z.input<typeof wineInputSchema>;

export const wineSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  type: z.string().nullable(),
  appellation: z.string().nullable(),
  region: z.string().nullable(),
  country: z.string().nullable(),
  vintage: z.number().int().nullable(),
  producerId: z.number().int().nullable(),
  producerName: z.string().nullable(),
  bottlesBought: z.number().int(),
  bottlesDrunk: z.number().int(),
  bottlesRemaining: z.number().int(),
  drinkFrom: z.number().int().nullable(),
  drinkUntil: z.number().int().nullable(),
  purchaseDate: z.string().nullable(),
  purchasePlace: z.string().nullable(),
  purchasePriceCents: z.number().int().nullable(),
  valueCents: z.number().int().nullable(),
  cellarId: z.number().int().nullable(),
  /** Name of the cellar. */
  cellar: z.string().nullable(),
  rack: z.string().nullable(),
  shelf: z.string().nullable(),
  remarks: z.string().nullable(),
  ...timestamps,
});

export type Wine = z.infer<typeof wineSchema>;

export const addBottlesInputSchema = z.object({
  quantity: z.number().int().min(1).max(1000),
});

export type AddBottlesInput = z.infer<typeof addBottlesInputSchema>;

/** Values already used, offered as suggestions in the wine form. */
export interface WineSuggestions {
  types: string[];
  appellations: string[];
  regions: string[];
  countries: string[];
  producers: string[];
  purchasePlaces: string[];
}

export type DrinkStatus = 'keep' | 'drink' | 'drink-soon';

/**
 * Drinking window: "keep" before `drinkFrom`, "drink" until `drinkUntil`, then "drink-soon".
 * Null when the window is unknown.
 */
export function drinkStatus(
  wine: Pick<Wine, 'drinkFrom' | 'drinkUntil'>,
  year: number,
): DrinkStatus | null {
  const { drinkFrom, drinkUntil } = wine;
  if (drinkFrom === null && drinkUntil === null) return null;
  if (drinkFrom !== null && year < drinkFrom) return 'keep';
  if (drinkUntil !== null && year > drinkUntil) return 'drink-soon';
  return 'drink';
}
