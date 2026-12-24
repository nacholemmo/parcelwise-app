import { computed, inject } from '@angular/core';
import { tapResponse } from '@ngrx/operators';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import {
  setAllEntities,
  setEntities,
  updateEntities,
  updateEntity,
  withEntities,
} from '@ngrx/signals/entities';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, forkJoin, map, mergeMap, Observable, pipe, switchMap, tap } from 'rxjs';
import { apiErrorMessage } from '../core/api-error';
import { TODAY } from '../core/today';
import { SessionStore } from '../session/session.store';
import { isOverdue } from './order-dates';
import { canChange } from './order-permissions';
import { filterRows, NO_FILTERS, OrderQuery, OrderRow, sameFilters, sortRows } from './order-query';
import { IsoDate, Order, OrderChanges, Researcher, withoutDocuments } from './order.model';
import { OrdersApi } from './orders-api';

export const PAGE_SIZE = 25;

type SaveRequest =
  | { kind: 'update'; ids: [string]; changes: OrderChanges }
  | { kind: 'assign'; ids: string[]; changes: { researcherId: string | null } };

/** Keeps the request, so the user can retry without typing the change again. */
export interface FailedSave {
  request: SaveRequest;
  message: string;
}

interface OrdersState extends OrderQuery {
  researchers: Researcher[];
  /** The day used to decide what is overdue. Refreshed on each load. */
  today: IsoDate;
  selectedIds: string[];
  loading: boolean;
  loadError: string | null;
  savingIds: string[];
  /** For screen readers: the change is already visible when the server confirms it. */
  savedMessage: string;
  failedSaves: FailedSave[];
}

export const OrdersStore = signalStore(
  { providedIn: 'root' },
  withState((): OrdersState => ({
    filters: NO_FILTERS,
    sort: null,
    page: 1,
    researchers: [],
    today: inject(TODAY)(),
    selectedIds: [],
    loading: false,
    loadError: null,
    savingIds: [],
    savedMessage: '',
    failedSaves: [],
  })),
  withEntities<Order>(),

  // A chain of small steps: changing the page does not filter or sort again.
  withComputed(({ entities, researchers, today }) => ({
    _rows: computed(() => {
      const names = new Map(researchers().map(({ id, name }) => [id, name]));
      return entities().map((order): OrderRow => {
        const researcherName = order.researcherId ? names.get(order.researcherId) : undefined;
        return {
          ...order,
          researcherName: researcherName ?? 'Unassigned',
          overdue: isOverdue(order, today()),
        };
      });
    }),
  })),
  withComputed(({ _rows, filters }) => ({
    _filteredRows: computed(() => filterRows(_rows(), filters())),
    total: computed(() => _rows().length),
    overdueCount: computed(() => _rows().filter(({ overdue }) => overdue).length),
    states: computed(() => [...new Set(_rows().map(({ state }) => state))].sort()),
    hasFilters: computed(() => !sameFilters(filters(), NO_FILTERS)),
  })),
  withComputed(({ _filteredRows, sort }) => ({
    _sortedRows: computed(() => sortRows(_filteredRows(), sort())),
    resultCount: computed(() => _filteredRows().length),
    pageCount: computed(() => Math.max(1, Math.ceil(_filteredRows().length / PAGE_SIZE))),
  })),
  withComputed(({ page, pageCount }) => ({
    // An old link, or an edit that empties the last page, can ask for a page that is gone.
    currentPage: computed(() => Math.min(Math.max(1, page()), pageCount())),
  })),
  withComputed(({ _sortedRows, currentPage, selectedIds, savingIds }) => ({
    pageRows: computed(() => {
      const start = (currentPage() - 1) * PAGE_SIZE;
      return _sortedRows().slice(start, start + PAGE_SIZE);
    }),
    selectionIsSaving: computed(() => selectedIds().some((id) => savingIds().includes(id))),
  })),

  withMethods(
    (store, api = inject(OrdersApi), session = inject(SessionStore), today = inject(TODAY)) => {
      function send({ kind, ids, changes }: SaveRequest): Observable<Order[]> {
        return kind === 'update'
          ? api.updateOrder(ids[0], changes).pipe(map((order) => [withoutDocuments(order)]))
          : api.assignOrders(ids, changes.researcherId);
      }

      /** Documents are not part of the list, so they stay out of the optimistic change. */
      function listChanges({ documents, ...changes }: OrderChanges): Partial<Order> {
        return changes;
      }

      return {
        /**
         * Optimistic save: apply, send, and put the previous rows back if the API fails.
         * mergeMap lets different rows save at the same time. A row that is saving is locked, so
         * the previous version kept here cannot go stale.
         */
        _save: rxMethod<SaveRequest>(
          mergeMap((request) => {
            const { ids, changes } = request;
            const user = session.user();
            const previous = ids.flatMap((id) => store.entityMap()[id] ?? []);
            const blocked =
              previous.length !== ids.length ||
              ids.some((id) => store.savingIds().includes(id)) ||
              !previous.every((order) => canChange(user, order, changes));
            if (blocked) return EMPTY;

            patchState(
              store,
              updateEntities({ ids, changes: listChanges(changes) }),
              ({ savingIds, failedSaves }) => ({
                savingIds: [...savingIds, ...ids],
                savedMessage: '',
                failedSaves: failedSaves.filter((failed) => !sharesOrder(failed.request, ids)),
              }),
            );

            return send(request).pipe(
              tapResponse({
                next: (orders) => {
                  const [id = ''] = ids;
                  patchState(store, setEntities(orders), {
                    savedMessage: `Saved ${ids.length === 1 ? id : `${String(ids.length)} orders`}`,
                  });
                },
                error: (error) => {
                  patchState(store, setEntities(previous), ({ failedSaves }) => ({
                    failedSaves: [...failedSaves, { request, message: apiErrorMessage(error) }],
                  }));
                },
                finalize: () => {
                  patchState(store, ({ savingIds }) => ({
                    savingIds: savingIds.filter((id) => !ids.includes(id)),
                  }));
                },
              }),
            );
          }),
        ),

        // eslint-disable-next-line @typescript-eslint/no-invalid-void-type -- NgRx's form for "no argument".
        load: rxMethod<void>(
          pipe(
            tap(() => {
              patchState(store, { loading: true, loadError: null });
            }),
            switchMap(() =>
              forkJoin({ orders: api.getOrders(), researchers: api.getResearchers() }).pipe(
                tapResponse({
                  next: ({ orders, researchers }) => {
                    patchState(store, setAllEntities(orders), {
                      researchers,
                      today: today(),
                      loading: false,
                    });
                  },
                  error: (error) => {
                    patchState(store, { loading: false, loadError: apiErrorMessage(error) });
                  },
                }),
              ),
            ),
          ),
        ),

        setQuery({ filters, sort, page }: OrderQuery): void {
          const filtersChanged = !sameFilters(filters, store.filters());
          patchState(store, {
            sort,
            page,
            // New filters can hide selected rows. Nobody should assign orders they cannot see.
            ...(filtersChanged && { filters, selectedIds: [] }),
          });
        },

        toggleSelected(id: string): void {
          patchState(store, ({ selectedIds }) => ({
            selectedIds: selectedIds.includes(id)
              ? selectedIds.filter((selected) => selected !== id)
              : [...selectedIds, id],
          }));
        },

        selectPage(selected: boolean): void {
          const pageIds = store.pageRows().map(({ id }) => id);
          patchState(store, ({ selectedIds }) => {
            const others = selectedIds.filter((id) => !pageIds.includes(id));
            return { selectedIds: selected ? [...others, ...pageIds] : others };
          });
        },

        /** The detail page saves on its own. This keeps its row up to date without a new load. */
        syncOrder(order: Order): void {
          patchState(store, updateEntity({ id: order.id, changes: order }));
        },

        clearSelection(): void {
          patchState(store, { selectedIds: [] });
        },
      };
    },
  ),

  withMethods((store) => ({
    updateOrder(id: string, changes: OrderChanges): void {
      store._save({ kind: 'update', ids: [id], changes });
    },

    assignSelected(researcherId: string | null): void {
      const ids = store.selectedIds();
      if (ids.length === 0 || store.selectionIsSaving()) return;
      patchState(store, { selectedIds: [] });
      store._save({ kind: 'assign', ids, changes: { researcherId } });
    },

    retrySave(failed: FailedSave): void {
      store._save(failed.request);
    },

    dismissFailedSave(failed: FailedSave): void {
      patchState(store, ({ failedSaves }) => ({
        failedSaves: failedSaves.filter((item) => item !== failed),
      }));
    },
  })),

  withHooks({
    onInit(store) {
      store.load();
    },
  }),
);

function sharesOrder(request: SaveRequest, ids: string[]): boolean {
  return request.ids.some((id) => ids.includes(id));
}
