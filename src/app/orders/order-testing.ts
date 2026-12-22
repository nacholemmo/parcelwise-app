import { OrderDocument, OrdersDataset, OrderWithDocuments } from './order.model';

/** Builders for tests: each test states only the values it cares about. */
export function buildDocument(overrides: Partial<OrderDocument> = {}): OrderDocument {
  return {
    id: 'PW-2026-00001-D1',
    type: 'Warranty Deed',
    instrumentNumber: '2021-198442',
    recordedDate: '2021-07-14',
    parties: 'J. Alder → M. Birch',
    pages: 4,
    needsReview: false,
    ...overrides,
  };
}

export function buildOrder(overrides: Partial<OrderWithDocuments> = {}): OrderWithDocuments {
  return {
    id: 'PW-2026-00001',
    county: 'Cook',
    state: 'IL',
    searchType: 'Full Search',
    researcherId: 'r-chen',
    createdDate: '2026-12-01',
    dueDate: '2026-12-20',
    status: 'In progress',
    parcelId: '14-21-304-018-0000',
    propertyAddress: '100 Larkmoor Blvd, Chicago, IL 60647',
    vestedOwner: 'M. Birch',
    notes: '',
    documents: [buildDocument()],
    ...overrides,
  };
}

export function buildDataset(orders: OrderWithDocuments[]): OrdersDataset {
  return {
    referenceDate: '2026-12-22',
    researchers: [
      { id: 'r-chen', name: 'S. Chen' },
      { id: 'r-patel', name: 'R. Patel' },
    ],
    orders,
  };
}
