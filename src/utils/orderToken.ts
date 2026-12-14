import { createHmac, timingSafeEqual } from 'node:crypto';

export type Decision = 'accept' | 'refuse' | 'other';

export type OrderItem = {
  id: number;
  name: string;
  price: number;
  count: number;
};

export type OrderPayload = {
  v: 1;
  id: string;
  name: string;
  email: string;
  date: string;
  slot: string;
  mode: 'pickup' | 'delivery';
  total: number;
  items: OrderItem[];
  exp: number;
};

export type UnsignedOrder = Omit<OrderPayload, 'v' | 'exp'>;

// Long enough for the baker to answer after a holiday, short enough that a
// leaked inbox link stops working.
// shortcut: the token is a bearer credential and its payload (name, email,
// items) is only base64, so any URL leak — server logs, browser history —
// grants 14 days of accept/refuse and exposes the customer's details. Nothing
// records a decision, so a second POST sends a second email to the customer.
// Rotating ORDER_SECRET kills every pending link; store the order server-side
// if that ever stops being enough.
export const TOKEN_TTL_SECONDS = 14 * 24 * 60 * 60;

function sign(data: string, secret: string): Buffer {
  return createHmac('sha256', secret).update(data).digest();
}

export function signOrder(
  order: UnsignedOrder,
  secret: string,
  now = Date.now(),
): string {
  const body: OrderPayload = {
    ...order,
    v: 1,
    exp: Math.floor(now / 1000) + TOKEN_TTL_SECONDS,
  };
  const data = Buffer.from(JSON.stringify(body)).toString('base64url');
  const signature = sign(data, secret).toString('base64url');
  return `${data}.${signature}`;
}

export function verifyOrder(
  token: string,
  secret: string,
  now = Date.now(),
): OrderPayload | null {
  const [data, signature] = token.split('.');
  if (!data || !signature) return null;

  const expected = sign(data, secret);
  const given = Buffer.from(signature, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(data, 'base64url').toString(),
    ) as OrderPayload;
    if (payload.v !== 1) return null;
    if (payload.exp <= Math.floor(now / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}
