import { HttpBackend, HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable, shareReplay, switchMap } from 'rxjs';
import { isRecord, readStorage, removeStorage, writeStorage } from '../core/browser-storage';
import { TODAY } from '../core/today';
import { addDays, daysBetween } from '../orders/order-dates';
import { OrderChanges, OrdersDataset, OrderWithDocuments, Researcher } from '../orders/order.model';

export const CHANGES_KEY = 'parcelwise.order-changes';

export interface Snapshot {
  researchers: Researcher[];
  orders: Map<string, OrderWithDocuments>;
}

/**
 * The JSON file plus the changes made in this browser.
 *
 * Only the changes are saved. Their due dates are stored relative to the file's reference date,
 * so edited orders move forward day by day together with the rest of the data.
 */
@Service()
export class MockDatabase {
  private readonly today = inject(TODAY);
  // Built on HttpBackend, so this request skips the interceptors.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment -- HttpBackend is an HttpHandler.
  private readonly http = new HttpClient(inject(HttpBackend));
  // shareReplay forgets a failed request, so retrying downloads the file again.
  private readonly dataset = this.http.get<OrdersDataset>('data/orders.json').pipe(shareReplay(1));

  read(): Observable<Snapshot> {
    return this.dataset.pipe(
      map((dataset) => {
        const offset = this.offset(dataset);
        const changes = this.readChanges();
        const orders = dataset.orders.map((original): [string, OrderWithDocuments] => {
          const order = { ...original, ...changes[original.id] };
          return [
            order.id,
            {
              ...order,
              createdDate: addDays(order.createdDate, offset),
              dueDate: addDays(order.dueDate, offset),
            },
          ];
        });
        return { researchers: dataset.researchers, orders: new Map(orders) };
      }),
    );
  }

  save(changesById: Record<string, OrderChanges>): Observable<Snapshot> {
    return this.dataset.pipe(
      map((dataset) => {
        // Read again on each save, so two open tabs do not erase each other's changes.
        const saved = this.readChanges();
        for (const [id, changes] of Object.entries(changesById)) {
          const { dueDate } = changes;
          saved[id] = {
            ...saved[id],
            ...changes,
            ...(dueDate && { dueDate: addDays(dueDate, -this.offset(dataset)) }),
          };
        }
        writeStorage(CHANGES_KEY, saved);
      }),
      switchMap(() => this.read()),
    );
  }

  reset(): void {
    removeStorage(CHANGES_KEY);
  }

  private offset(dataset: OrdersDataset): number {
    return daysBetween(dataset.referenceDate, this.today());
  }

  private readChanges(): Record<string, OrderChanges> {
    const saved = readStorage(CHANGES_KEY);
    return isRecord(saved) ? (saved as Record<string, OrderChanges>) : {};
  }
}
