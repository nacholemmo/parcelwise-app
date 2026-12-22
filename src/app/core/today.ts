import { InjectionToken } from '@angular/core';
import { toIsoDate } from '../orders/order-dates';
import { IsoDate } from '../orders/order.model';

/** Returns the current day. A function, so a tab left open overnight does not keep the old date. */
export const TODAY = new InjectionToken<() => IsoDate>('TODAY', {
  providedIn: 'root',
  factory: () => () => toIsoDate(new Date()),
});
