import { z } from 'zod';

const countryCode = z.string().regex(/^[A-Z]{2}$/, 'Use two-letter country codes.');

export const marketInputSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9-]{0,31}$/),
  name: z.string().trim().min(1).max(120),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
  countries: z.array(countryCode).min(1).max(250),
  status: z.enum(['draft', 'active', 'disabled']),
}).refine((input) => new Set(input.countries).size === input.countries.length, { message: 'Countries cannot be repeated.', path: ['countries'] });

export const marketSelectionSchema = z.object({ code: z.string().trim().min(1).max(32) });

export function isValidCurrency(currency: string) {
  try {
    new Intl.NumberFormat('en', { style: 'currency', currency }).format(0);
    return true;
  } catch {
    return false;
  }
}
