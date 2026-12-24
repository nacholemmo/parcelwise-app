import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, of, Subject, throwError } from 'rxjs';
import { TODAY } from '../../core/today';
import { buildOrder } from '../order-testing';
import { OrderWithDocuments, withoutDocuments } from '../order.model';
import { OrdersApi } from '../orders-api';
import { OrdersStore } from '../orders.store';
import { OrderDetailStore } from './order-detail.store';

const order = buildOrder({ dueDate: '2026-12-20' });
const { id } = order;

function setup(getOrder: () => Observable<OrderWithDocuments> = () => of(order)) {
  const saves: Subject<OrderWithDocuments>[] = [];
  const api = {
    getOrder,
    getOrders: () => of([withoutDocuments(order)]),
    getResearchers: () => of([]),
    updateOrder: () => {
      const response = new Subject<OrderWithDocuments>();
      saves.push(response);
      return response;
    },
  } satisfies Partial<OrdersApi>;
  TestBed.configureTestingModule({
    providers: [
      OrderDetailStore,
      { provide: OrdersApi, useValue: api },
      { provide: TODAY, useValue: () => '2026-12-22' },
    ],
  });
  const store = TestBed.inject(OrderDetailStore);
  store.load(id);
  return { store, list: TestBed.inject(OrdersStore), saves };
}

describe('OrderDetailStore', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('loads the order with its documents', () => {
    const { store } = setup();
    expect(store.order()?.documents).toHaveLength(1);
    expect(store.loading()).toBe(false);
    expect(store.overdue()).toBe(true);
  });

  it('tells a missing order apart from a failed request', () => {
    let status = 503;
    const { store } = setup(() => throwError(() => new HttpErrorResponse({ status })));
    expect(store.notFound()).toBe(false);
    expect(store.loadError()).toContain('HTTP 503');

    status = 404;
    store.load(id);
    expect(store.notFound()).toBe(true);
  });

  it('saves and updates the row of the list', () => {
    const { store, list, saves } = setup();
    store.save({ id, changes: { notes: 'Checked' } });
    expect(store.saving()).toBe(true);
    expect(store.order()?.notes).toBe('');

    saves[0]?.next({ ...order, notes: 'Checked' });
    saves[0]?.complete();
    expect(store.saving()).toBe(false);
    expect(store.saved()).toBe(true);
    expect(store.order()?.notes).toBe('Checked');
    expect(list.entityMap()[id]?.notes).toBe('Checked');
    expect(list.entityMap()[id]).not.toHaveProperty('documents');
  });

  it('keeps the last saved order and the error when saving fails', () => {
    const { store, list, saves } = setup();
    store.save({ id, changes: { notes: 'Checked' } });
    saves[0]?.error(new HttpErrorResponse({ status: 503 }));
    expect(store.saveError()).toContain('HTTP 503');
    expect(store.saved()).toBe(false);
    expect(store.saving()).toBe(false);
    expect(store.order()).toEqual(order);
    expect(list.entityMap()[id]?.notes).toBe('');
  });

  it('ignores a second save while one is on its way, also from the list', () => {
    const { store, list, saves } = setup();
    list.updateOrder(id, { status: 'Under review' });
    expect(store.saving()).toBe(true);
    store.save({ id, changes: { notes: 'Checked' } });
    expect(saves).toHaveLength(1);
  });
});
