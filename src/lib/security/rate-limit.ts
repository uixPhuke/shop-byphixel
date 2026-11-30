import 'server-only';

const script = "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('PEXPIRE',KEYS[1],ARGV[1]) end; return {n,redis.call('PTTL',KEYS[1])}";

export async function enforceRateLimit(key: string, limit: number, windowSeconds: number) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return process.env.NODE_ENV !== 'production';
  const response = await fetch(url, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(['EVAL', script, '1', `rate:${key}`, String(windowSeconds * 1000)]),
    signal: AbortSignal.timeout(2500),
    cache: 'no-store',
  });
  if (!response.ok) return false;
  const result = await response.json() as { result?: [number, number] };
  return Number(result.result?.[0] ?? limit + 1) <= limit;
}

export function requestRateKey(request: Request, scope: string) {
  const ip = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  return `${scope}:${ip.replace(/[^a-zA-Z0-9:.\-]/g, '').slice(0, 80)}`;
}
