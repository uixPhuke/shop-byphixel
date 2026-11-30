import { createHash } from 'node:crypto';

export function requestRateKey(request: Request, scope: string) {
  const ip = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  return `${scope}:${ip.replace(/[^a-zA-Z0-9:.\-]/g, '').slice(0, 80)}`;
}

export function requestSessionRateKey(request: Request, scope: string) {
  const cookie = request.headers.get('cookie')?.match(/(?:^|;\s*)byphixel-cart=([^;]+)/)?.[1];
  if (!cookie) return null;
  const hash = createHash('sha256').update(cookie).digest('hex');
  return `${scope}:session:${hash}`;
}

export function identityRateKey(scope: string, identity: string) {
  const hash = createHash('sha256').update(identity.trim().toLowerCase()).digest('hex');
  return `${scope}:identity:${hash}`;
}
