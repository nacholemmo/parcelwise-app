import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { Order, OrderChanges, OrderWithDocuments, Researcher } from './order.model';

/** The only place that knows the URLs. It would stay the same with a real backend. */
@Service()
export class OrdersApi {
  private readonly http = inject(HttpClient);

  getOrders(): Observable<Order[]> {
    return this.http.get<Order[]>('/api/orders');
  }

  getResearchers(): Observable<Researcher[]> {
    return this.http.get<Researcher[]>('/api/researchers');
  }

  getOrder(id: string): Observable<OrderWithDocuments> {
    return this.http.get<OrderWithDocuments>(`/api/orders/${encodeURIComponent(id)}`);
  }

  updateOrder(id: string, changes: OrderChanges): Observable<OrderWithDocuments> {
    return this.http.patch<OrderWithDocuments>(`/api/orders/${encodeURIComponent(id)}`, changes);
  }

  /** All or nothing: if one order cannot be assigned, none changes. */
  assignOrders(ids: string[], researcherId: string | null): Observable<Order[]> {
    return this.http.post<Order[]>('/api/orders/assign', { ids, researcherId });
  }
}
