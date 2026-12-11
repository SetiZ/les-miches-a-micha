export type CartLine = {
  count: number;
  poids?: number | null;
};

export type OrderLoad = {
  count: number;
  weightGrams: number;
  weightComplete: boolean;
};

// Thresholds for a one-person bakery. Count is the primary signal; weight only
// counts when every line has one, so a missing poids never under-counts a load.
export const MEDIUM_COUNT = 20;
export const LARGE_COUNT = 40;
export const MEDIUM_WEIGHT_GRAMS = 8000;
export const LARGE_WEIGHT_GRAMS = 15000;

export function orderLoad(lines: CartLine[]): OrderLoad {
  const count = lines.reduce((sum, line) => sum + line.count, 0);
  const weightComplete =
    lines.length > 0 &&
    lines.every((line) => typeof line.poids === 'number' && line.poids > 0);
  const weightGrams = weightComplete
    ? lines.reduce((sum, line) => sum + (line.poids ?? 0) * line.count, 0)
    : 0;
  return { count, weightGrams, weightComplete };
}

export function leadTimeDays(load: OrderLoad): 1 | 2 | 3 {
  const largeWeight =
    load.weightComplete && load.weightGrams >= LARGE_WEIGHT_GRAMS;
  const mediumWeight =
    load.weightComplete && load.weightGrams >= MEDIUM_WEIGHT_GRAMS;
  if (load.count >= LARGE_COUNT || largeWeight) return 3;
  if (load.count >= MEDIUM_COUNT || mediumWeight) return 2;
  return 1;
}

export function isoDate(date: Date, timeZone?: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const part = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// A shape check alone lets "2026-02-31" through, and JS silently rolls it over
// to March 3, so the parsed date has to round-trip to the same string.
export function isValidDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

// The customer and the server must agree on "today", so the server pins the
// bakery's timezone instead of whatever region the function runs in.
export function earliestOrderDate(load: OrderLoad, now = new Date()): string {
  return addDays(isoDate(now, 'Europe/Paris'), leadTimeDays(load));
}
