import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Accessibility "ratchet": known violations are recorded in a11y-baseline.json.
 * The test fails only on NEW violations, so the number can only go down.
 * Regenerate after fixing issues:  UPDATE_A11Y_BASELINE=1 npm run test:a11y
 */
const BASELINE_FILE = path.join(__dirname, 'a11y-baseline.json');
const baseline: Record<string, string[]> = JSON.parse(readFileSync(BASELINE_FILE, 'utf8'));
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function login(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByTestId('username').fill('standard_user');
  await page.getByTestId('password').fill(process.env.SAUCE_PASSWORD ?? 'secret_sauce');
  await page.getByTestId('login-button').click();
  await expect(page).toHaveURL(/inventory/);
}

const pages: { name: string; open: (page: Page) => Promise<void> }[] = [
  { name: 'login', open: async (page) => void (await page.goto('/')) },
  { name: 'inventory', open: login },
  {
    name: 'cart',
    open: async (page) => {
      await login(page);
      await page.getByTestId('shopping-cart-link').click();
    },
  },
];

for (const { name, open } of pages) {
  test(`${name} page has no new WCAG 2.1 AA violations`, async ({ page }, testInfo) => {
    await open(page);

    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    const found = results.violations.map((v) => v.id).sort();

    await testInfo.attach(`axe-${name}.json`, {
      body: JSON.stringify(results.violations, null, 2),
      contentType: 'application/json',
    });

    if (process.env.UPDATE_A11Y_BASELINE) {
      console.log(`[a11y-baseline] ${name}: ${JSON.stringify(found)}`);
      return;
    }

    const known = new Set(baseline[name] ?? []);
    const fresh = results.violations
      .filter((v) => !known.has(v.id))
      .map((v) => `${v.id} (${v.impact}): ${v.help} - ${v.nodes.length} element(s)`);

    expect(fresh, `New accessibility violations on ${name}`).toEqual([]);
  });
}
