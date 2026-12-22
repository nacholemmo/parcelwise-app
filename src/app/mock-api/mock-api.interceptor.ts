import {
  HttpErrorResponse,
  HttpEvent,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, map, Observable, switchMap, throwError, timer } from 'rxjs';
import { isRecord } from '../core/browser-storage';
import { TODAY } from '../core/today';
import {
  IsoDate,
  Order,
  OrderChanges,
  OrderDocument,
  OrderWithDocuments,
} from '../orders/order.model';
import { hasErrors, validateDocument, validateOrder } from '../orders/order-validation';
import { MockApiSettings } from './mock-api-settings';
import { MockDatabase, Snapshot } from './mock-database';

/** Record instead of an array: the compiler complains if a new editable field is missing. */
const EDITABLE_FIELDS: Record<keyof OrderChanges, true> = {
  county: true,
  state: true,
  searchType: true,
  researcherId: true,
  dueDate: true,
  status: true,
  parcelId: true,
  propertyAddress: true,
  vestedOwner: true,
  notes: true,
  documents: true,
};

class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Answers every /api request in the browser. It also runs in production: there is no backend. */
export const mockApiInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/')) return next(request);

  const { delayMs, failures } = inject(MockApiSettings).config();
  const database = inject(MockDatabase);
  const today = inject(TODAY);
  const isRead = request.method === 'GET';
  const fails = failures === 'all' || failures === (isRead ? 'reads' : 'writes');

  return timer(delayMs).pipe(
    switchMap(() => {
      // Fails before touching the data, so an error always means "nothing was saved".
      if (fails) return throwError(() => new ApiError(503, 'Service unavailable'));
      return handle(request, database, today());
    }),
    map((body): HttpEvent<unknown> => {
      // A copy, as if it came over the network: callers cannot modify the database by accident.
      return new HttpResponse({ status: 200, url: request.url, body: structuredClone(body) });
    }),
    toHttpErrors(request),
  );
};

function handle(
  request: HttpRequest<unknown>,
  database: MockDatabase,
  today: IsoDate,
): Observable<unknown> {
  const route = `${request.method} ${request.url}`;

  if (route === 'GET /api/researchers') {
    return database.read().pipe(map(({ researchers }) => researchers));
  }
  if (route === 'GET /api/orders') {
    return database.read().pipe(map(({ orders }) => [...orders.values()].map(withoutDocuments)));
  }
  if (route === 'POST /api/orders/assign') return assign(request.body, database, today);

  const id = /^\/api\/orders\/([^/]+)$/.exec(request.url)?.[1];
  if (id && request.method === 'GET') {
    return database.read().pipe(map((snapshot) => findOrder(snapshot, decodeURIComponent(id))));
  }
  if (id && request.method === 'PATCH') {
    return update(decodeURIComponent(id), request.body, database, today);
  }
  return throwError(() => new ApiError(404, `No route for ${route}`));
}

function update(
  id: string,
  body: unknown,
  database: MockDatabase,
  today: IsoDate,
): Observable<OrderWithDocuments> {
  const changes = readChanges(body);
  return database.read().pipe(
    switchMap((snapshot) => {
      checkChanges(snapshot, id, changes, today);
      return database.save({ [id]: changes });
    }),
    map((snapshot) => findOrder(snapshot, id)),
  );
}

function assign(body: unknown, database: MockDatabase, today: IsoDate): Observable<Order[]> {
  const { ids, researcherId } = isRecord(body) ? body : {};
  const validIds = Array.isArray(ids) && ids.every((id) => typeof id === 'string');
  if (!validIds || !(typeof researcherId === 'string' || researcherId === null)) {
    return throwError(() => new ApiError(400, 'Expected ids and researcherId'));
  }
  return database.read().pipe(
    switchMap((snapshot) => {
      for (const id of ids) checkChanges(snapshot, id, { researcherId }, today);
      return database.save(Object.fromEntries(ids.map((id) => [id, { researcherId }])));
    }),
    map((snapshot) => ids.map((id) => withoutDocuments(findOrder(snapshot, id)))),
  );
}

/** Keeps only the editable fields, like a server that does not trust the client. */
function readChanges(body: unknown): OrderChanges {
  if (!isRecord(body)) return {};
  return Object.fromEntries(Object.entries(body).filter(([key]) => key in EDITABLE_FIELDS));
}

function checkChanges(snapshot: Snapshot, id: string, changes: OrderChanges, today: IsoDate): void {
  const order = { ...findOrder(snapshot, id), ...changes };
  const knownResearcher =
    order.researcherId === null || snapshot.researchers.some((r) => r.id === order.researcherId);
  const validDocument = (document: OrderDocument) => !hasErrors(validateDocument(document, today));

  if (!knownResearcher) throw new ApiError(422, 'Unknown researcher');
  const [message] = Object.values(validateOrder(order));
  if (message) throw new ApiError(422, `${id}: ${message}`);
  if (!order.documents.every(validDocument)) throw new ApiError(422, `${id}: invalid document`);
}

function findOrder({ orders }: Snapshot, id: string): OrderWithDocuments {
  const order = orders.get(id);
  if (!order) throw new ApiError(404, `Order ${id} was not found`);
  return order;
}

function withoutDocuments({ documents, ...order }: OrderWithDocuments): Order {
  return order;
}

function toHttpErrors(request: HttpRequest<unknown>) {
  return catchError<HttpEvent<unknown>, Observable<never>>((error: unknown) =>
    throwError(() =>
      error instanceof ApiError
        ? new HttpErrorResponse({
            status: error.status,
            url: request.url,
            error: { message: error.message },
          })
        : error,
    ),
  );
}
