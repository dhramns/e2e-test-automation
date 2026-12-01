// k6 performance test against Grafana's public QuickPizza demo.
//   k6 run perf/quickpizza.js                 # smoke: 1 user, 30s
//   k6 run -e PROFILE=load perf/quickpizza.js # load: ramp to 20 users
// Thresholds act as the pass/fail SLO, so the run exits non-zero if breached.
import http from 'k6/http';
import { check, group, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'https://quickpizza.grafana.com';

const profiles = {
  smoke: { vus: 1, duration: '30s' },
  load: {
    stages: [
      { duration: '1m', target: 10 },
      { duration: '3m', target: 20 },
      { duration: '1m', target: 0 },
    ],
  },
};

export const options = {
  ...profiles[__ENV.PROFILE || 'smoke'],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:home}': ['p(95)<800'],
    'http_req_duration{name:recommend}': ['p(95)<1500'],
    checks: ['rate>0.99'],
  },
};

const restrictions = {
  maxCaloriesPerSlice: 1000,
  mustBeVegetarian: false,
  excludedIngredients: [],
  excludedTools: [],
  maxNumberOfToppings: 5,
  minNumberOfToppings: 2,
};

export default function () {
  group('browse', () => {
    const res = http.get(`${BASE_URL}/`, { tags: { name: 'home' } });
    check(res, { 'home is 200': (r) => r.status === 200 });
  });

  group('get a recommendation', () => {
    const res = http.post(`${BASE_URL}/api/pizza`, JSON.stringify(restrictions), {
      headers: { 'Content-Type': 'application/json', Authorization: 'token abcdef0123456789' },
      tags: { name: 'recommend' },
    });
    check(res, {
      'recommend is 200': (r) => r.status === 200,
      'returns a pizza': (r) => r.status === 200 && Boolean(r.json('pizza.name')),
    });
  });

  sleep(1);
}

export function handleSummary(data) {
  const p95 = data.metrics.http_req_duration.values['p(95)'].toFixed(0);
  const failed = (data.metrics.http_req_failed.values.rate * 100).toFixed(2);
  const md = `## k6 results\n\n| Requests | p95 (ms) | Failed |\n|---:|---:|---:|\n| ${data.metrics.http_reqs.values.count} | ${p95} | ${failed}% |\n`;
  return { stdout: md, 'perf-summary.md': md, 'perf-summary.json': JSON.stringify(data, null, 2) };
}
