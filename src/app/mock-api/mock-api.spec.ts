import {
  HttpBackend,
  HttpErrorResponse,
  HttpResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { defer, firstValueFrom, Observable, of, throwError } from 'rxjs';
import { TODAY } from '../core/today';
import { buildDataset, buildOrder } from '../orders/order-testing';
import { OrdersApi } from '../orders/orders-api';
import { authInterceptor } from '../session/auth.interceptor';
import { SessionStore } from '../session/session.store';
import { MockApiSettings } from './mock-api-settings';
import { mockApiInterceptor } from './mock-api.interceptor';
import { CHANGES_KEY, MockDatabase } from './mock-database';

const FIRST = 'PW-2026-00001';
const SECOND = 'PW-2026-00002';

/** A new injector over the same localStorage is what a page reload looks like to the app. */
function openApp({ today = '2026-12-22', fileFailures = 0 } = {}) {
  const dataset = buildDataset([
    buildOrder({ id: FIRST }),
    buildOrder({ id: SECOND, status: 'Pending', researcherId: null, documents: [] }),
  ]);
  let failuresLeft = fileFailures;
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([authInterceptor, mockApiInterceptor])),
      {
        provide: HttpBackend,
        useValue: {
          handle: () =>
            defer(() =>
              failuresLeft-- > 0
                ? throwError(() => new HttpErrorResponse({ status: 0 }))
                : of(new HttpResponse({ body: dataset })),
            ),
        },
      },
      { provide: TODAY, useValue: () => today },
    ],
  });
  TestBed.inject(MockApiSettings).update({ delayMs: 0 });
  return TestBed.inject(OrdersApi);
}

async function statusOf(request: Observable<unknown>): Promise<number> {
  try {
    await firstValueFrom(request);
  } catch (error) {
    if (error instanceof HttpErrorResponse) return error.status;
    throw error;
  }
  return 200;
}

describe('simulated API', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('lists orders without documents and returns them in the detail', async () => {
    const api = openApp();
    const orders = await firstValueFrom(api.getOrders());
    expect(orders.map(({ id }) => id)).toEqual([FIRST, SECOND]);
    expect(orders[0]).not.toHaveProperty('documents');
    expect((await firstValueFrom(api.getOrder(FIRST))).documents).toHaveLength(1);
  });

  it('keeps changes after a reload and saves only what changed', async () => {
    await firstValueFrom(openApp().updateOrder(FIRST, { status: 'Under review' }));
    expect(JSON.parse(localStorage.getItem(CHANGES_KEY) ?? '')).toEqual({
      [FIRST]: { status: 'Under review' },
    });

    const reloaded = openApp();
    expect((await firstValueFrom(reloaded.getOrder(FIRST))).status).toBe('Under review');

    TestBed.inject(MockDatabase).reset();
    expect((await firstValueFrom(reloaded.getOrder(FIRST))).status).toBe('In progress');
  });

  it('moves original and edited due dates forward with the calendar', async () => {
    await firstValueFrom(openApp().updateOrder(FIRST, { dueDate: '2026-12-28' }));

    const [first, second] = await firstValueFrom(openApp({ today: '2027-01-01' }).getOrders());
    expect(first?.dueDate).toBe('2027-01-07');
    expect(second?.dueDate).toBe('2026-12-30');
  });

  it('fails on demand without saving anything', async () => {
    const api = openApp();
    const settings = TestBed.inject(MockApiSettings);

    settings.update({ failures: 'writes' });
    expect(await statusOf(api.updateOrder(FIRST, { status: 'Completed' }))).toBe(503);
    expect((await firstValueFrom(api.getOrder(FIRST))).status).toBe('In progress');

    settings.update({ failures: 'reads' });
    expect(await statusOf(api.getOrders())).toBe(503);
  });

  it('can retry after the data file fails to download', async () => {
    const api = openApp({ fileFailures: 1 });
    expect(await statusOf(api.getOrders())).toBe(0);
    expect(await firstValueFrom(api.getOrders())).toHaveLength(2);
  });

  it('rejects invalid changes and unknown orders', async () => {
    const api = openApp();
    expect(await statusOf(api.updateOrder(FIRST, { dueDate: '2026-11-01' }))).toBe(422);
    expect(await statusOf(api.updateOrder(FIRST, { researcherId: 'nobody' }))).toBe(422);
    expect(await statusOf(api.updateOrder('PW-2026-99999', { notes: 'Hi' }))).toBe(404);
    expect(await statusOf(api.getOrder('PW-2026-99999'))).toBe(404);
  });

  it('checks permissions on the server side too', async () => {
    const api = openApp();
    TestBed.inject(SessionStore).signInAs('r-chen');

    expect(await statusOf(api.updateOrder(FIRST, { status: 'Under review' }))).toBe(200);
    expect(await statusOf(api.updateOrder(FIRST, { status: 'Completed' }))).toBe(403);
    expect(await statusOf(api.updateOrder(SECOND, { notes: 'Mine now' }))).toBe(403);
    expect(await statusOf(api.assignOrders([FIRST], 'r-patel'))).toBe(403);
  });

  it('assigns several orders, or none if one is invalid', async () => {
    const api = openApp();
    // The first order is in progress, so it cannot be left without a researcher.
    expect(await statusOf(api.assignOrders([SECOND, FIRST], null))).toBe(422);
    expect(localStorage.getItem(CHANGES_KEY)).toBeNull();

    const updated = await firstValueFrom(api.assignOrders([FIRST, SECOND], 'r-patel'));
    expect(updated.map(({ researcherId }) => researcherId)).toEqual(['r-patel', 'r-patel']);
  });

  it('ignores damaged data in the browser storage', async () => {
    localStorage.setItem(CHANGES_KEY, '{not json');
    localStorage.setItem('parcelwise.mock-api', '{"delayMs":-5,"failures":"sometimes"}');
    expect(await firstValueFrom(openApp().getOrders())).toHaveLength(2);
    expect(TestBed.inject(MockApiSettings).config().failures).toBe('none');
  });
});
