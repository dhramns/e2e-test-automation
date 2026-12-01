import { test as base } from '@playwright/test';
import { CartPage, CheckoutPage } from './pages/CheckoutPages';
import { InventoryPage } from './pages/InventoryPage';
import { LoginPage } from './pages/LoginPage';

export const USERS = {
  standard: 'standard_user',
  lockedOut: 'locked_out_user',
  problem: 'problem_user',
  performanceGlitch: 'performance_glitch_user',
} as const;

// Public demo credentials published on the saucedemo.com login page.
export const PASSWORD = process.env.SAUCE_PASSWORD ?? 'secret_sauce';

interface Pages {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  /** An inventory page already logged in as standard_user. */
  shop: InventoryPage;
}

export const test = base.extend<Pages>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  inventoryPage: async ({ page }, use) => use(new InventoryPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),

  shop: async ({ page, loginPage }, use) => {
    await loginPage.goto();
    await loginPage.login(USERS.standard, PASSWORD);
    const inventory = new InventoryPage(page);
    await inventory.expectLoaded();
    await use(inventory);
  },
});

export { expect } from '@playwright/test';
