import { z } from 'zod';

export const loginInputSchema = z.object({
  user: z.string().max(200),
  password: z.string().max(200),
});

export type LoginInput = z.infer<typeof loginInputSchema>;
