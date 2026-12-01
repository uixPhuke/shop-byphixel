import http from 'k6/http';
import { check } from 'k6';

const baseUrl = (__ENV.BASE_URL || '').replace(/\/$/, '');
const cartCookies = (__ENV.CART_COOKIES || '').split(',').map((cookie) => cookie.trim()).filter(Boolean);
const virtualUsers = Number(__ENV.VUS || 2);

if (!/^https:\/\/[a-z0-9.-]+\.vercel\.app(?::\d+)?$/i.test(baseUrl)) {
  throw new Error('Set BASE_URL to the dedicated Vercel preview URL; production/custom domains are rejected.');
}
if (cartCookies.length < virtualUsers) throw new Error('Provide one CART_COOKIES entry for each distinct disposable preview cart and set VUS accordingly.');

export const options = {
  vus: virtualUsers,
  iterations: virtualUsers,
  thresholds: { checks: ['rate==1'], http_req_failed: ['rate<0.02'], http_req_duration: ['p(95)<2000'] },
};

export default function createPreviewCheckout() {
  const cartCookie = cartCookies[__VU - 1];
  const response = http.post(`${baseUrl}/api/checkout`, JSON.stringify({
    email: 'checkout-load-test@example.invalid',
    shippingAddress: {
      name: 'Preview Load Test', line1: '1 Test Street', line2: '', city: 'Bengaluru',
      region: 'KA', postalCode: '560001', country: 'IN',
    },
  }), {
    headers: {
      'content-type': 'application/json',
      origin: baseUrl,
      cookie: `byphixel-cart=${cartCookie}`,
      'idempotency-key': `preview-load-${__VU}-${Date.now()}`,
    },
  });
  check(response, {
    'hosted checkout session was created': (result) => {
      if (result.status !== 200) return false;
      try {
        const checkoutUrl = JSON.parse(result.body).url;
        return typeof checkoutUrl === 'string' && checkoutUrl.startsWith('https://checkout.stripe.com/');
      } catch {
        return false;
      }
    },
  });
}
