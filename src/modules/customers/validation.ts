import { z } from 'zod';
const clean = (max: number) => z.string().trim().min(1).max(max).transform((value) => value.replace(/[\u0000-\u001F\u007F<>]/g, ''));
export const addressInputSchema = z.object({
  name: clean(160), line1: clean(180), line2: z.string().trim().max(180).transform((value) => value.replace(/[\u0000-\u001F\u007F<>]/g, '')).default(''),
  city: clean(120), region: clean(120), postalCode: clean(30), country: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/), isDefault: z.boolean().default(false),
});
