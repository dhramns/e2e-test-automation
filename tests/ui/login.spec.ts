import { expect, PASSWORD, test, USERS } from './fixtures';

test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('standard user lands on the product list @smoke', async ({ loginPage, inventoryPage }) => {
    await loginPage.login(USERS.standard, PASSWORD);

    await inventoryPage.expectLoaded();
    await expect(inventoryPage.items).toHaveCount(6);
  });

  test('locked-out user sees a clear error', async ({ loginPage, page }) => {
    await loginPage.login(USERS.lockedOut, PASSWORD);

    await expect(loginPage.error).toContainText('this user has been locked out');
    await expect(page).not.toHaveURL(/inventory/);
  });

  const invalid = [
    { case: 'wrong password', user: USERS.standard, pass: 'nope', message: 'Username and password do not match' },
    { case: 'unknown user', user: 'not_a_user', pass: PASSWORD, message: 'Username and password do not match' },
    { case: 'empty username', user: '', pass: PASSWORD, message: 'Username is required' },
    { case: 'empty password', user: USERS.standard, pass: '', message: 'Password is required' },
  ];

  for (const { case: name, user, pass, message } of invalid) {
    test(`rejects ${name}`, async ({ loginPage }) => {
      await loginPage.login(user, pass);

      await expect(loginPage.error).toContainText(message);
    });
  }

  test('protected pages redirect anonymous users to login', async ({ page, loginPage }) => {
    await page.goto('/inventory.html');

    await expect(loginPage.error).toContainText('only access');
    await expect(loginPage.submit).toBeVisible();
  });
});
