import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, of, Subject, throwError } from 'rxjs';
import { TODAY } from '../core/today';
import { SessionStore } from '../session/session.store';
import { NO_FILTERS } from './order-query';
import { buildOrder } from './order-testing';
import { Order, OrderWithDocuments, Researcher } from './order.model';
import { OrdersApi } from './orders-api';
import { OrdersStore, PAGE_SIZE } from './orders.store';

const researchers: Researcher[] = [
  { id: 'r-chen', name: 'S. Chen' },
  { id: 'r-patel', name: 'R. Patel' },
];
const unavailable = new HttpErrorResponse({ status: 503 });

const A = 'PW-2026-00001';
const B = 'PW-2026-00002';
const C = 'PW-2026-00003';

/** A due yesterday, B due tomorrow, C completed. */
const orders = [
  buildOrder({ id: A, dueDate: '2026-12-21', researcherId: 'r-chen' }),
  buildOrder({ id: B, dueDate: '2026-12-23', researcherId: 'r-patel' }),
  buildOrder({ id: C, dueDate: '2026-12-01', status: 'Completed' }),
];

function setup(getOrders: () => Observable<Order[]> = () => of(orders)) {
  // Each save waits for the test to answer it, to look at the state in between.
  const saves: { id: string; response: Subject<OrderWithDocuments> }[] = [];
  const assigned = new Subject<Order[]>();
  const api = {
    getOrders,
    getResearchers: () => of(researchers),
    updateOrder: (id: string) => {
      const response = new Subject<OrderWithDocuments>();
      saves.push({ id, response });
      return response;
    },
    assignOrders: () => assigned,
  } satisfies Partial<OrdersApi>;

  TestBed.configureTestingModule({
    providers: [
      { provide: OrdersApi, useValue: api },
      { provide: TODAY, useValue: () => '2026-12-22' },
    ],
  });
  const store = TestBed.inject(OrdersStore);
  const responseFor = (id: string) => {
    const save = saves.findLast((item) => item.id === id);
    if (!save) throw new Error(`No save was sent for ${id}`);
    return save.response;
  };
  return { store, saves, responseFor, assigned };
}

describe('OrdersStore', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('loading', () => {
    it('loads on creation and exposes the loading state', () => {
      const response = new Subject<Order[]>();
      const { store } = setup(() => response);
      expect(store.loading()).toBe(true);

      response.next(orders);
      response.complete();
      expect(store.loading()).toBe(false);
      expect(store.total()).toBe(3);
    });

    it('exposes the error and recovers on retry', () => {
      let fails = true;
      const { store } = setup(() => (fails ? throwError(() => unavailable) : of(orders)));
      expect(store.loadError()).toContain('HTTP 503');
      expect(store.loading()).toBe(false);

      fails = false;
      store.load();
      expect(store.loadError()).toBeNull();
      expect(store.total()).toBe(3);
    });
  });

  describe('derived data', () => {
    it('computes names, overdue orders and the default order', () => {
      const { store } = setup();
      expect(store.pageRows().map(({ id }) => id)).toEqual([A, B, C]);
      expect(store.pageRows().map(({ overdue }) => overdue)).toEqual([true, false, false]);
      expect(store.pageRows()[1]?.researcherName).toBe('R. Patel');
      expect(store.overdueCount()).toBe(1);
    });

    it('counts filtered results without losing the total', () => {
      const { store } = setup();
      store.setQuery({ filters: { ...NO_FILTERS, status: 'Overdue' }, sort: null, page: 1 });
      expect(store.resultCount()).toBe(1);
      expect(store.total()).toBe(3);
      expect(store.hasFilters()).toBe(true);
    });

    it('splits pages and falls back to the last one when the page does not exist', () => {
      const many = Array.from({ length: PAGE_SIZE + 1 }, (_, i) =>
        buildOrder({ id: `PW-${String(i)}` }),
      );
      const { store } = setup(() => of(many));
      expect(store.pageRows()).toHaveLength(PAGE_SIZE);

      store.setQuery({ filters: NO_FILTERS, sort: null, page: 99 });
      expect(store.currentPage()).toBe(2);
      expect(store.pageRows()).toHaveLength(1);
    });
  });

  describe('optimistic edit', () => {
    it('shows the change at once, locks the row and then takes the server version', () => {
      const { store, responseFor } = setup();
      store.updateOrder(A, { dueDate: '2026-12-30' });
      expect(store.entityMap()[A]?.dueDate).toBe('2026-12-30');
      expect(store.overdueCount()).toBe(0);
      expect(store.savingIds()).toEqual([A]);

      responseFor(A).next(buildOrder({ id: A, dueDate: '2026-12-30', notes: 'From the server' }));
      responseFor(A).complete();
      expect(store.entityMap()[A]?.notes).toBe('From the server');
      expect(store.entityMap()[A]).not.toHaveProperty('documents');
      expect(store.savingIds()).toEqual([]);
    });

    it('announces a save only when the server confirms it', () => {
      const { store, responseFor } = setup();
      store.updateOrder(A, { status: 'Under review' });
      expect(store.savedMessage()).toBe('');
      responseFor(A).next(buildOrder({ id: A, status: 'Under review' }));
      expect(store.savedMessage()).toBe(`Saved ${A}`);

      store.updateOrder(B, { status: 'Under review' });
      responseFor(B).error(unavailable);
      expect(store.savedMessage()).toBe('');
    });

    it('rolls back only the row that failed', () => {
      const { store, responseFor } = setup();
      store.updateOrder(A, { status: 'Under review' });
      store.updateOrder(B, { status: 'Under review' });

      responseFor(A).error(unavailable);
      expect(store.entityMap()[A]?.status).toBe('In progress');
      expect(store.entityMap()[B]?.status).toBe('Under review');
      expect(store.savingIds()).toEqual([B]);
      expect(store.failedSaves()).toHaveLength(1);
    });

    it('retries a failed change and clears the error', () => {
      const { store, responseFor } = setup();
      store.updateOrder(A, { status: 'Under review' });
      responseFor(A).error(unavailable);

      const [failed] = store.failedSaves();
      if (!failed) throw new Error('Expected a failed save');
      store.retrySave(failed);
      expect(store.entityMap()[A]?.status).toBe('Under review');
      expect(store.failedSaves()).toEqual([]);
    });

    it('ignores a second edit while the row is saving', () => {
      const { store, saves } = setup();
      store.updateOrder(A, { status: 'Under review' });
      store.updateOrder(A, { status: 'Pending' });
      expect(saves).toHaveLength(1);
      expect(store.entityMap()[A]?.status).toBe('Under review');
    });

    it('does not apply or send a change the user is not allowed to make', () => {
      const { store, saves } = setup();
      TestBed.inject(SessionStore).signInAs('r-chen');
      store.updateOrder(B, { status: 'Under review' });
      expect(saves).toHaveLength(0);
      expect(store.entityMap()[B]?.status).toBe('In progress');
    });
  });

  it('takes a version saved elsewhere, and ignores orders that are not in the list', () => {
    const { store } = setup();
    store.syncOrder(buildOrder({ id: A, vestedOwner: 'New owner' }));
    store.syncOrder(buildOrder({ id: 'PW-2026-99999' }));
    expect(store.entityMap()[A]?.vestedOwner).toBe('New owner');
    expect(store.total()).toBe(3);
  });

  describe('selection', () => {
    it('survives sorting and paging, and is cleared by new filters', () => {
      const { store } = setup();
      store.toggleSelected(A);
      store.setQuery({
        filters: { ...NO_FILTERS },
        sort: { field: 'county', descending: true },
        page: 2,
      });
      expect(store.selectedIds()).toEqual([A]);

      store.setQuery({ filters: { ...NO_FILTERS, state: 'IL' }, sort: null, page: 1 });
      expect(store.selectedIds()).toEqual([]);
    });

    it('selects and clears the current page', () => {
      const { store } = setup();
      store.toggleSelected(B);
      store.selectPage(true);
      expect(store.selectedIds().toSorted()).toEqual([A, B, C]);
      store.selectPage(false);
      expect(store.selectedIds()).toEqual([]);
    });

    it('assigns the selected orders and restores each one if it fails', () => {
      const { store, assigned } = setup();
      store.toggleSelected(A);
      store.toggleSelected(C);
      store.assignSelected('r-patel');
      expect(store.entityMap()[A]?.researcherId).toBe('r-patel');
      expect(store.entityMap()[C]?.researcherId).toBe('r-patel');
      expect(store.selectedIds()).toEqual([]);

      assigned.error(unavailable);
      expect(store.entityMap()[A]?.researcherId).toBe('r-chen');
      expect(store.entityMap()[C]?.researcherId).toBe('r-chen');
      expect(store.failedSaves()).toHaveLength(1);
    });
  });
});
