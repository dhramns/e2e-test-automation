import Ajv, { type JSONSchemaType } from 'ajv';

export interface BookingDates {
  checkin: string;
  checkout: string;
}

export interface Booking {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: BookingDates;
  additionalneeds?: string;
}

const isoDate = '^\\d{4}-\\d{2}-\\d{2}$';

export const bookingSchema: JSONSchemaType<Booking> = {
  type: 'object',
  properties: {
    firstname: { type: 'string' },
    lastname: { type: 'string' },
    totalprice: { type: 'number' },
    depositpaid: { type: 'boolean' },
    bookingdates: {
      type: 'object',
      properties: {
        checkin: { type: 'string', pattern: isoDate },
        checkout: { type: 'string', pattern: isoDate },
      },
      required: ['checkin', 'checkout'],
    },
    additionalneeds: { type: 'string', nullable: true },
  },
  required: ['firstname', 'lastname', 'totalprice', 'depositpaid', 'bookingdates'],
};

const ajv = new Ajv({ allErrors: true });
const validateBooking = ajv.compile(bookingSchema);

/** Throws with every schema error listed, which reads much better in a report than "expected true". */
export function assertBooking(data: unknown): asserts data is Booking {
  if (!validateBooking(data)) {
    throw new Error(`Booking failed schema validation: ${ajv.errorsText(validateBooking.errors)}`);
  }
}
