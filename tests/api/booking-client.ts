import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { Booking } from './schemas';

/** Small typed client so specs read as behaviour, not HTTP plumbing. */
export class BookingClient {
  constructor(private readonly request: APIRequestContext) {}

  ping(): Promise<APIResponse> {
    return this.request.get('/ping');
  }

  async token(username = process.env.BOOKER_USER ?? 'admin', password = process.env.BOOKER_PASSWORD ?? 'password123') {
    const res = await this.request.post('/auth', { data: { username, password } });
    const body = await res.json();
    return body.token as string | undefined;
  }

  create(booking: Booking): Promise<APIResponse> {
    return this.request.post('/booking', { data: booking });
  }

  get(id: number): Promise<APIResponse> {
    return this.request.get(`/booking/${id}`);
  }

  list(filter: Partial<Pick<Booking, 'firstname' | 'lastname'>> = {}): Promise<APIResponse> {
    return this.request.get('/booking', { params: filter });
  }

  update(id: number, booking: Booking, token: string): Promise<APIResponse> {
    return this.request.put(`/booking/${id}`, { data: booking, headers: { Cookie: `token=${token}` } });
  }

  patch(id: number, changes: Partial<Booking>, token: string): Promise<APIResponse> {
    return this.request.patch(`/booking/${id}`, { data: changes, headers: { Cookie: `token=${token}` } });
  }

  delete(id: number, token?: string): Promise<APIResponse> {
    return this.request.delete(`/booking/${id}`, { headers: token ? { Cookie: `token=${token}` } : {} });
  }
}

export function newBooking(overrides: Partial<Booking> = {}): Booking {
  const unique = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  return {
    firstname: 'Test',
    lastname: `Automation${unique}`,
    totalprice: 245,
    depositpaid: true,
    bookingdates: { checkin: '2027-03-01', checkout: '2027-03-05' },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}
