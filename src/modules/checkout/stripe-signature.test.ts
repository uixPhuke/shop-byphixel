import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyStripeSignature } from './stripe-signature';

describe('Stripe webhook signature verification', () => {
  it('accepts a current signature for the exact raw payload', () => {
    const now = 1_800_000_000_000;
    const payload = '{"id":"evt_test","type":"checkout.session.completed"}';
    const timestamp = String(now / 1000);
    const digest = createHmac('sha256', 'whsec_fixture').update(`${timestamp}.${payload}`).digest('hex');
    expect(verifyStripeSignature(payload, `t=${timestamp},v1=${digest}`, 'whsec_fixture', now)).toBe(true);
    expect(verifyStripeSignature(`${payload} `, `t=${timestamp},v1=${digest}`, 'whsec_fixture', now)).toBe(false);
  });

  it('rejects missing secrets and stale timestamps', () => {
    const now = 1_800_000_000_000;
    const timestamp = String(now / 1000 - 301);
    const payload = '{}';
    const digest = createHmac('sha256', 'whsec_fixture').update(`${timestamp}.${payload}`).digest('hex');
    expect(verifyStripeSignature(payload, `t=${timestamp},v1=${digest}`, undefined, now)).toBe(false);
    expect(verifyStripeSignature(payload, `t=${timestamp},v1=${digest}`, 'whsec_fixture', now)).toBe(false);
  });
});
