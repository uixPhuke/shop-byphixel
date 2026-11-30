import { z } from 'zod';
const countries = z.array(z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/)).min(1).max(100).refine((items) => new Set(items).size === items.length);
export const shippingZoneSchema = z.object({
  marketId: z.uuid(), name: z.string().trim().min(1).max(140), countries,
  regionCodes: z.array(z.string().trim().toUpperCase().min(1).max(20)).max(100).default([]),
  rate: z.string().trim().max(24), currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
  minSubtotal: z.string().trim().max(24).default('0'), taxRateBasisPoints: z.number().int().min(0).max(10000), taxInclusive: z.boolean().default(false), taxShipping: z.boolean().default(false), active: z.boolean().default(false),
}).refine((value) => new Set(value.regionCodes).size === value.regionCodes.length, { message: 'Region codes cannot repeat.' });

export const discountCodeSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9_-]{1,47}$/),
  type: z.enum(['fixed', 'percentage']), value: z.number().int().positive().max(100000000),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/).nullable().optional(),
  minimumSubtotalMinor: z.number().int().nonnegative().default(0), maximumRedemptions: z.number().int().positive().nullable().default(null),
  startsAt: z.iso.datetime().nullable().optional(), endsAt: z.iso.datetime().nullable().optional(), active: z.boolean().default(false),
}).refine((value) => value.type !== 'fixed' || Boolean(value.currency), { message: 'Fixed discounts require a currency.', path: ['currency'] });
