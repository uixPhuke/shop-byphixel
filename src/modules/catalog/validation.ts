import { z } from 'zod';

const plainText = (maximum: number) => z.string().trim().max(maximum).transform((value) => value.replace(/[\u0000-\u001F\u007F<>]/g, ''));
const requiredText = (maximum: number) => z.string().trim().min(1).max(maximum).transform((value) => value.replace(/[\u0000-\u001F\u007F<>]/g, ''));

export const productInputSchema = z.object({
  title: requiredText(240),
  slug: z.string().trim().max(180).optional().default(''),
  description: plainText(8000),
  productType: z.enum(['apparel', 'poster', 'accessory', 'digital']),
  status: z.enum(['draft', 'active', 'archived']),
  seoTitle: plainText(240).optional().default(''),
  seoDescription: plainText(320).optional().default(''),
  categories: z.array(requiredText(80)).max(30).default([]),
  variants: z.array(z.object({
    id: z.uuid().optional(),
    sku: requiredText(100),
    title: requiredText(180),
    optionValues: z.record(z.string().trim().max(80), z.string().trim().max(120)).default({}),
    weightGrams: z.number().int().nonnegative().nullable().default(null),
    prices: z.array(z.object({
      marketId: z.uuid(),
      price: z.string().trim().max(24),
      compareAtPrice: z.string().trim().max(24).optional().default(''),
    })).max(100),
  })).max(100),
});

export type ProductInput = z.infer<typeof productInputSchema>;

export function slugify(value: string) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 180);
}
