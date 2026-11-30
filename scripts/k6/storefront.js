import http from 'k6/http';
import { check, sleep } from 'k6';

const baseUrl = (__ENV.BASE_URL || '').replace(/\/$/, '');
const slugs = (__ENV.PRODUCT_SLUGS || '').split(',').map((slug) => slug.trim()).filter(Boolean);

if (!/^https:\/\/[a-z0-9.-]+\.vercel\.app(?::\d+)?$/i.test(baseUrl)) {
  throw new Error('Set BASE_URL to the dedicated Vercel preview URL; production/custom domains are rejected.');
}

export const options = {
  scenarios: {
    catalog_browse: {
      executor: 'constant-arrival-rate',
      rate: Number(__ENV.RATE || 4),
      timeUnit: '1s',
      duration: __ENV.DURATION || '2m',
      preAllocatedVUs: 5,
      maxVUs: 20,
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1200'],
  },
};

export default function storefrontBrowse() {
  const paths = ['/shop', ...slugs.map((slug) => `/products/${encodeURIComponent(slug)}`)];
  const path = paths[Math.floor(Math.random() * paths.length)];
  const response = http.get(`${baseUrl}${path}`, { tags: { route: path } });
  check(response, { 'page responds successfully': (result) => result.status === 200 });
  sleep(0.5);
}
