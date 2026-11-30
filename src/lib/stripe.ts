import 'server-only';

export type StripeRecord = Record<string, unknown>;

export async function stripeRequest(path: string, params: URLSearchParams, idempotencyKey?: string) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) throw new Error('Stripe checkout is not configured.');
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: 'POST',
    headers: {
      authorization: `Basic ${Buffer.from(`${secret}:`).toString('base64')}`,
      'content-type': 'application/x-www-form-urlencoded',
      ...(idempotencyKey ? { 'idempotency-key': idempotencyKey } : {}),
    },
    body: params.toString(),
    signal: AbortSignal.timeout(10000),
    cache: 'no-store',
  });
  const body = await response.json() as StripeRecord & { error?: { message?: string } };
  if (!response.ok) throw new Error(body.error?.message ?? `Stripe request failed (${response.status}).`);
  return body;
}

export async function getStripeCheckoutSession(sessionId: string) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) throw new Error('Stripe checkout is not configured.');
  const response = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
    headers: { authorization: `Basic ${Buffer.from(`${secret}:`).toString('base64')}` },
    signal: AbortSignal.timeout(7000),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('Stripe session could not be verified.');
  return await response.json() as StripeRecord;
}

export async function expireStripeCheckoutSession(sessionId: string) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) throw new Error('Stripe checkout is not configured.');
  const response = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}/expire`, {
    method: 'POST', headers: { authorization: `Basic ${Buffer.from(`${secret}:`).toString('base64')}` },
    signal: AbortSignal.timeout(7000), cache: 'no-store',
  });
  const session = await response.json() as StripeRecord;
  if (!response.ok) return getStripeCheckoutSession(sessionId);
  return session;
}
