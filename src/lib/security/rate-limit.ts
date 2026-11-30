import 'server-only';
import { createHash } from 'node:crypto';
import { logger } from '@/lib/logger';

export { identityRateKey, requestRateKey, requestSessionRateKey } from './rate-limit-keys';

const script = "local blocked=0; for i=1,#KEYS do local n=redis.call('INCR',KEYS[i]); if n==1 then redis.call('PEXPIRE',KEYS[i],ARGV[1]) end; if n>tonumber(ARGV[2]) then blocked=1 end end; return blocked";

export async function enforceRateLimit(key: string | string[], limit: number, windowSeconds: number) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const keys = (Array.isArray(key) ? key : [key]).filter(Boolean).map((item) => `rate:${item}`);
  if (!keys.length) return true;
  const fingerprint = createHash('sha256').update(keys.join('|')).digest('hex').slice(0, 16);
  if (!url || !token) {
    if (process.env.NODE_ENV !== 'production') return true;
    logger.error({ bucketCount: keys.length, fingerprint }, 'rate limiter is not configured');
    return false;
  }
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(['EVAL', script, String(keys.length), ...keys, String(windowSeconds * 1000), String(limit)]),
      signal: AbortSignal.timeout(2500),
      cache: 'no-store',
    });
    if (!response.ok) {
      logger.error({ status: response.status, fingerprint }, 'rate limiter request failed');
      return false;
    }
    const result = await response.json() as { result?: number };
    const allowed = Number(result.result ?? 1) === 0;
    if (!allowed) logger.warn({ fingerprint, limit, windowSeconds }, 'rate limit exceeded');
    return allowed;
  } catch {
    logger.error({ fingerprint }, 'rate limiter is unavailable');
    return false;
  }
}
