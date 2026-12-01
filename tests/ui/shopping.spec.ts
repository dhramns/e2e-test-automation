import { expect, test } from './fixtures';

const BACKPACK = 'Sauce Labs Backpack';
const BIKE_LIGHT = 'Sauce Labs Bike Light';
const TAX_RATE = 0.08;

const roundMoney = (n: number) => Math.round(n * 100) / 100;

test.describe('Shopping', () => {
  test('sorting by price low to high orders the products', async ({ shop }) => {
    await shop.sortBy('lohi');

    const prices = await shop.prices();
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  test('sorting by name Z to A orders the products', async ({ shop }) => {
    await shop.sortBy('za');

    const names = await shop.names();
    expect(names).toEqual([...names].sort((a, b) => b.localeCompare(a)));
  });

  test('cart badge tracks adds and removes', async ({ shop }) => {
    await shop.addToCart(BACKPACK, BIKE_LIGHT);
    await expect(shop.cartBadge).toHaveText('2');

    await shop.removeFromCart(BACKPACK);
    await expect(shop.cartBadge).toHaveText('1');

    await shop.removeFromCart(BIKE_LIGHT);
    await expect(shop.cartBadge).toBeHidden();
  });

  test('cart survives a page reload', async ({ shop, page }) => {
    await shop.addToCart(BACKPACK);
    await page.reload();

    await expect(shop.cartBadge).toHaveText('1');
  });
});

test.describe('Checkout', () => {
  test('completes a purchase with correct totals @smoke', async ({ shop, cartPage, checkoutPage }) => {
    await shop.addToCart(BACKPACK, BIKE_LIGHT);
    await shop.openCart();

    await cartPage.expectLoaded();
    expect((await cartPage.itemNames()).sort()).toEqual([BACKPACK, BIKE_LIGHT].sort());
    await cartPage.checkout.click();

    await checkoutPage.fillCustomer({ firstName: 'Ada', lastName: 'Lovelace', postalCode: 'SW1A 1AA' });

    // Recalculate the totals independently rather than trusting the page.
    const itemPrices = await checkoutPage.summaryItemPrices();
    const expectedSubtotal = roundMoney(itemPrices.reduce((sum, p) => sum + p, 0));
    const expectedTax = roundMoney(expectedSubtotal * TAX_RATE);
    const { subtotal, tax, total } = await checkoutPage.totals();

    expect(subtotal).toBe(expectedSubtotal);
    expect(tax).toBe(expectedTax);
    expect(total).toBe(roundMoney(expectedSubtotal + expectedTax));

    await checkoutPage.finish.click();
    await expect(checkoutPage.completeHeader).toHaveText('Thank you for your order!');
  });

  const missing = [
    { field: 'first name', data: { firstName: '', lastName: 'L', postalCode: '1' }, message: 'First Name is required' },
    { field: 'last name', data: { firstName: 'F', lastName: '', postalCode: '1' }, message: 'Last Name is required' },
    { field: 'postal code', data: { firstName: 'F', lastName: 'L', postalCode: '' }, message: 'Postal Code is required' },
  ];

  for (const { field, data, message } of missing) {
    test(`requires ${field}`, async ({ shop, cartPage, checkoutPage }) => {
      await shop.addToCart(BACKPACK);
      await shop.openCart();
      await cartPage.checkout.click();

      await checkoutPage.fillCustomer(data);

      await expect(checkoutPage.error).toContainText(message);
    });
  }
});
