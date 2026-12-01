import { expect, test } from '@playwright/test';
import { BookingClient, newBooking } from './booking-client';
import { assertBooking } from './schemas';

// restful-booker is a public practice API that resets regularly. If it's down,
// skip with a clear reason rather than reporting a false failure of our own code.
test.beforeAll(async ({ request }) => {
  const res = await new BookingClient(request).ping().catch(() => null);
  test.skip(!res || res.status() !== 201, 'restful-booker is unavailable');
});

test.describe('Booking API', () => {
  test('auth returns a token for valid credentials @smoke', async ({ request }) => {
    const token = await new BookingClient(request).token();

    expect(token).toMatch(/^\w{10,}$/);
  });

  test('auth rejects bad credentials', async ({ request }) => {
    const res = await request.post('/auth', { data: { username: 'admin', password: 'wrong' } });

    expect(await res.json()).toEqual({ reason: 'Bad credentials' });
  });

  test('create then read a booking (schema validated) @smoke', async ({ request }) => {
    const api = new BookingClient(request);
    const booking = newBooking();

    const created = await api.create(booking);
    expect(created.status()).toBe(200);
    const { bookingid, booking: echoed } = await created.json();
    expect(bookingid).toEqual(expect.any(Number));
    expect(echoed).toEqual(booking);

    const fetched = await api.get(bookingid);
    expect(fetched.status()).toBe(200);
    const body = await fetched.json();
    assertBooking(body);
    expect(body).toEqual(booking);
  });

  test('bookings can be filtered by name', async ({ request }) => {
    const api = new BookingClient(request);
    const booking = newBooking();
    const { bookingid } = await (await api.create(booking)).json();

    const ids: { bookingid: number }[] = await (await api.list({ lastname: booking.lastname })).json();

    expect(ids.map((b) => b.bookingid)).toContain(bookingid);
  });

  test('full update and partial update require a token', async ({ request }) => {
    const api = new BookingClient(request);
    const { bookingid } = await (await api.create(newBooking())).json();
    const token = (await api.token()) as string;

    const updated = newBooking({ firstname: 'Grace', totalprice: 999 });
    const put = await api.update(bookingid, updated, token);
    expect(put.status()).toBe(200);
    expect(await put.json()).toEqual(updated);

    const patch = await api.patch(bookingid, { additionalneeds: 'Late checkout' }, token);
    expect(patch.status()).toBe(200);
    expect((await patch.json()).additionalneeds).toBe('Late checkout');

    const noAuth = await api.patch(bookingid, { totalprice: 1 }, 'invalid-token');
    expect(noAuth.status()).toBe(403);
  });

  test('delete removes the booking', async ({ request }) => {
    const api = new BookingClient(request);
    const { bookingid } = await (await api.create(newBooking())).json();
    const token = (await api.token()) as string;

    expect((await api.delete(bookingid)).status(), 'delete without auth').toBe(403);

    // This API returns 201 for a successful delete. Documented quirk, asserted explicitly.
    expect((await api.delete(bookingid, token)).status()).toBe(201);
    expect((await api.get(bookingid)).status()).toBe(404);
  });

  test('responses are fast enough', async ({ request }) => {
    const started = Date.now();
    const res = await new BookingClient(request).list();
    const elapsed = Date.now() - started;

    expect(res.ok()).toBeTruthy();
    expect(elapsed, 'GET /booking latency (ms)').toBeLessThan(3000);
  });
});
