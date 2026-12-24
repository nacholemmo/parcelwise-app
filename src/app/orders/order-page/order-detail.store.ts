import { computed, inject } from '@angular/core';
import { tapResponse } from '@ngrx/operators';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { exhaustMap, filter, forkJoin, pipe, switchMap, tap } from 'rxjs';
import { apiErrorMessage, isNotFound } from '../../core/api-error';
import { TODAY } from '../../core/today';
import { isOverdue } from '../order-dates';
import {
  IsoDate,
  OrderChanges,
  OrderWithDocuments,
  Researcher,
  withoutDocuments,
} from '../order.model';
import { OrdersApi } from '../orders-api';
import { OrdersStore } from '../orders.store';

interface OrderDetailState {
  /** The last version confirmed by the server. The draft lives in the form. */
  order: OrderWithDocuments | null;
  researchers: Researcher[];
  today: IsoDate;
  loading: boolean;
  notFound: boolean;
  loadError: string | null;
  sending: boolean;
  saved: boolean;
  saveError: string | null;
}

const NOTHING_LOADED = {
  order: null,
  loading: true,
  notFound: false,
  loadError: null,
  sending: false,
  saved: false,
  saveError: null,
};

/**
 * One order with its documents. The page provides it, so it is created and destroyed with it.
 *
 * Saving is not optimistic here: the form already shows the new values, and undoing them after
 * an error would delete what the user typed.
 */
export const OrderDetailStore = signalStore(
  withState((): OrderDetailState => ({
    ...NOTHING_LOADED,
    researchers: [],
    today: inject(TODAY)(),
  })),
  withComputed(({ order, today, sending }, orders = inject(OrdersStore)) => ({
    overdue: computed(() => {
      const current = order();
      return current !== null && isOverdue(current, today());
    }),
    // A change made in the list can still be on its way when this page opens.
    saving: computed(() => sending() || orders.savingIds().includes(order()?.id ?? '')),
  })),
  withMethods(
    (store, api = inject(OrdersApi), orders = inject(OrdersStore), today = inject(TODAY)) => ({
      load: rxMethod<string>(
        pipe(
          tap(() => {
            patchState(store, NOTHING_LOADED);
          }),
          switchMap((id) =>
            forkJoin({ order: api.getOrder(id), researchers: api.getResearchers() }).pipe(
              tapResponse({
                next: ({ order, researchers }) => {
                  patchState(store, { order, researchers, today: today(), loading: false });
                },
                error: (error) => {
                  patchState(store, {
                    loading: false,
                    notFound: isNotFound(error),
                    loadError: apiErrorMessage(error),
                  });
                },
              }),
            ),
          ),
        ),
      ),

      /** exhaustMap ignores a second click while the first save is on its way. */
      save: rxMethod<{ id: string; changes: OrderChanges }>(
        pipe(
          filter(() => !store.saving()),
          exhaustMap(({ id, changes }) => {
            patchState(store, { sending: true, saved: false, saveError: null });
            return api.updateOrder(id, changes).pipe(
              tapResponse({
                next: (order) => {
                  patchState(store, { order, saved: true });
                  orders.syncOrder(withoutDocuments(order));
                },
                error: (error) => {
                  patchState(store, { saveError: apiErrorMessage(error) });
                },
                finalize: () => {
                  patchState(store, { sending: false });
                },
              }),
            );
          }),
        ),
      ),

      dismissSaveError(): void {
        patchState(store, { saveError: null });
      },
    }),
  ),
);
