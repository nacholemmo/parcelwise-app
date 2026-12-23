export const SEARCH_TYPES = [
  'Current Owner',
  '2-Owner',
  'Full Search',
  'Lien & Judgment',
  'Update',
] as const;
export type SearchType = (typeof SEARCH_TYPES)[number];

/** "Overdue" is not here on purpose: it is derived from the status and the due date. */
export const ORDER_STATUSES = ['Pending', 'In progress', 'Under review', 'Completed'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const DOCUMENT_TYPES = [
  'Warranty Deed',
  'Mortgage',
  'Assignment of Rents',
  "Mechanic's Lien",
  'Tax Assessment',
  'Plat Map',
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

/** Calendar date without time, as YYYY-MM-DD. It sorts and compares as plain text. */
export type IsoDate = string;

export interface Researcher {
  id: string;
  name: string;
}

export interface OrderDocument {
  id: string;
  type: DocumentType;
  instrumentNumber: string;
  recordedDate: IsoDate;
  parties: string;
  pages: number;
  needsReview: boolean;
}

export interface Order {
  /** Order number, PW-YYYY-NNNNN. */
  id: string;
  county: string;
  state: string;
  searchType: SearchType;
  researcherId: string | null;
  createdDate: IsoDate;
  dueDate: IsoDate;
  status: OrderStatus;
  parcelId: string;
  propertyAddress: string;
  vestedOwner: string;
  notes: string;
}

export interface OrderWithDocuments extends Order {
  documents: OrderDocument[];
}

export function withoutDocuments({ documents, ...order }: OrderWithDocuments): Order {
  return order;
}

/** What a user can change. The order number and the creation date never change. */
export type OrderChanges = Partial<Omit<OrderWithDocuments, 'id' | 'createdDate'>>;

/** Shape of public/data/orders.json. */
export interface OrdersDataset {
  /** The day the data was written for. The simulated API shifts order dates from here to today. */
  referenceDate: IsoDate;
  researchers: Researcher[];
  orders: OrderWithDocuments[];
}
