# End-to-End Test Automation Framework

[![e2e](https://github.com/dhramns/e2e-test-automation/actions/workflows/e2e.yml/badge.svg)](https://github.com/dhramns/e2e-test-automation/actions/workflows/e2e.yml)
[![performance](https://github.com/dhramns/e2e-test-automation/actions/workflows/performance.yml/badge.svg)](https://github.com/dhramns/e2e-test-automation/actions/workflows/performance.yml)
![Playwright](https://img.shields.io/badge/Playwright-TypeScript-2EAD33?logo=playwright)
![k6](https://img.shields.io/badge/k6-performance-7D64FF?logo=k6)

A test automation framework covering four layers in one repo:

| Layer | Tool | Target | Tests |
|---|---|---|---|
| **UI** (cross-browser) | Playwright + Page Object Model | [Sauce Demo](https://www.saucedemo.com) | Login (data-driven), sorting, cart, full checkout with independently recalculated totals, form validation |
| **API** | Playwright `request` + Ajv JSON Schema | [Restful Booker](https://restful-booker.herokuapp.com) | Auth, full CRUD, filtering, auth enforcement, schema validation, latency budget |
| **Accessibility** | axe-core (WCAG 2.1 AA) | Sauce Demo | Login, inventory and cart pages, with a ratchet baseline |
| **Performance** | k6 with SLO thresholds | [QuickPizza](https://quickpizza.grafana.com) | Smoke and ramping load profiles, with p95 and error-rate thresholds |

All three targets are public sites built for practising test automation.

## Quick start

```bash
npm ci
npx playwright install --with-deps chromium firefox
npm test                 # UI (Chromium + Firefox) + API
npm run test:a11y        # accessibility
npm run test:headed      # watch it run
npm run report           # open the HTML report
npm run perf:smoke       # needs k6 installed
```

## Design

```
tests/
├── ui/
│   ├── pages/            # Page Objects: LoginPage, InventoryPage, CartPage, CheckoutPage
│   ├── fixtures.ts       # custom fixtures, e.g. `shop` = already logged in
│   ├── login.spec.ts
│   └── shopping.spec.ts
├── api/
│   ├── booking-client.ts # typed API client + test-data builder
│   ├── schemas.ts        # Ajv JSON Schema with readable errors
│   └── booking.spec.ts
└── a11y/
    ├── accessibility.spec.ts
    └── a11y-baseline.json
perf/quickpizza.js        # k6 scenarios, thresholds, Markdown summary
```

Practices worth pointing out:

- **Selectors use `data-test` IDs** (`testIdAttribute` in the config) and accessible roles, never CSS chains that break on a restyle.
- **The `shop` fixture logs in once per test** and hands over a ready page object, so specs describe behaviour instead of setup.
- **Checkout totals are recalculated independently** from the line items and the 8% tax rate. The test asserts that the page's maths is right, not just that a number appears.
- **Test data is unique per run** (`newBooking()`), so parallel workers and repeated runs never collide.
- **External dependencies fail honestly.** If the public API is down, the API suite is *skipped with a reason* instead of reporting a false failure.
- **The accessibility tests are a ratchet.** Known violations live in `a11y-baseline.json`, and only *new* ones fail the build. Record the baseline with `UPDATE_A11Y_BASELINE=1 npm run test:a11y`.
- **Debuggable failures.** Traces on retry, plus screenshots and video on failure, all in the uploaded artifact.

## CI

- **`e2e.yml`** runs a type-check, then a matrix of `ui-chromium`, `ui-firefox`, `api` and `a11y` on every push and **nightly**. The nightly run catches the target sites changing. Reports are uploaded as artifacts, and setting the repo variable `PUBLISH_REPORT=true` also publishes the HTML report to **GitHub Pages**.
- **`performance.yml`** runs k6 weekly or on demand (smoke or load), and writes a results table to the job summary. A breached threshold fails the run.

## Pointing it at your own app

Override the base URLs with `UI_BASE_URL` and `API_BASE_URL`, or perf with `BASE_URL`. Then replace the page objects, keeping the same structure.
