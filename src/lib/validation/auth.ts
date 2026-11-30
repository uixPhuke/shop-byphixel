import { z } from 'zod';

export const emailAuthSchema = z.object({
  email: z.email().trim().max(254),
  password: z.string().min(8).max(128),
  intent: z.enum(['sign-in', 'sign-up']),
  returnTo: z.string().optional(),
});

export function safeReturnPath(value: string | undefined) {
  return value && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') ? value : '/';
}

export function sanitizePlainText(value: string, maxLength = 500) {
  return value.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, maxLength);
}
