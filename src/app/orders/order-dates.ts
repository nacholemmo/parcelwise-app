import { IsoDate, Order } from './order.model';

const MS_PER_DAY = 86_400_000;

/** Uses the local calendar day. `toISOString()` alone would return the UTC day. */
export function toIsoDate(date: Date): IsoDate {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Whole days from one date to another. Both are read as UTC, so clock changes do not matter. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / MS_PER_DAY);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return new Date(Date.parse(date) + days * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Rejects impossible days such as 2026-02-30, which `Date` would move to March. */
export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

/** An order due today is still on time. */
export function isOverdue(order: Pick<Order, 'status' | 'dueDate'>, today: IsoDate): boolean {
  return order.status !== 'Completed' && order.dueDate < today;
}
