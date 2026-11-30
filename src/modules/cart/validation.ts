import { z } from 'zod';

const plainText = (maximum: number) => z.string().trim().min(1).max(maximum).transform((value) => value.replace(/[\u0000-\u001F\u007F<>]/g, ''));
const country = z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/);

export const cartMutationSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('add'), variantId: z.uuid(), quantity: z.number().int().min(1).max(20) }),
  z.object({ action: z.literal('remove'), variantId: z.uuid() }),
  z.object({ action: z.literal('quantity'), variantId: z.uuid(), quantity: z.number().int().min(1).max(20) }),
]);

export const discountSchema = z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9_-]{1,47}$/) });

export const checkoutSchema = z.object({
  email: z.email().max(320),
  shippingAddress: z.object({
    name: plainText(160),
    line1: plainText(180),
    line2: z.string().trim().max(180).transform((value) => value.replace(/[\u0000-\u001F\u007F<>]/g, '')).optional().default(''),
    city: plainText(120),
    region: plainText(120),
    postalCode: plainText(30),
    country,
  }),
});
