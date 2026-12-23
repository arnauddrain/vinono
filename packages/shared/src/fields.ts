import { z } from 'zod';

/** Optional free text: trimmed, and an empty string becomes null. */
export const optionalText = z
  .string()
  .trim()
  .max(5000)
  .nullable()
  .transform((value) => value || null);

export const optionalYear = z.number().int().min(1800).max(2200).nullable();

/** Amount in euro cents. */
export const optionalCents = z.number().int().min(0).nullable();

export const isoDate = z.iso.date();

export const timestamps = {
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
};
