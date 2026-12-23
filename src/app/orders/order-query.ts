import { Order, ORDER_STATUSES, OrderStatus, SEARCH_TYPES, SearchType } from './order.model';

/** An order as the table shows it, with the values that are never stored. */
export interface OrderRow extends Order {
  researcherName: string;
  overdue: boolean;
}

export const UNASSIGNED = 'unassigned';
export const OVERDUE = 'Overdue';

/** An empty string means "any", which is also the value of the first option in each select. */
export interface OrderFilters {
  search: string;
  state: string;
  searchType: SearchType | '';
  researcherId: string;
  status: OrderStatus | typeof OVERDUE | '';
}

export const STATUS_FILTERS = [...ORDER_STATUSES, OVERDUE] as const;

/** The value can come from a select or from an edited URL, so an unknown one means "any". */
export function toSearchTypeFilter(value: string | null): OrderFilters['searchType'] {
  return SEARCH_TYPES.find((type) => type === value) ?? '';
}

export function toStatusFilter(value: string | null): OrderFilters['status'] {
  return STATUS_FILTERS.find((status) => status === value) ?? '';
}

export const SORT_FIELDS = [
  'id',
  'county',
  'state',
  'searchType',
  'researcherName',
  'dueDate',
  'status',
] as const;
export type SortField = (typeof SORT_FIELDS)[number];

export interface OrderSort {
  field: SortField;
  descending: boolean;
}

export interface OrderQuery {
  filters: OrderFilters;
  /** Null is the work queue: open orders first, the most urgent on top. */
  sort: OrderSort | null;
  page: number;
}

export const NO_FILTERS: OrderFilters = {
  search: '',
  state: '',
  searchType: '',
  researcherId: '',
  status: '',
};

export function sameFilters(a: OrderFilters, b: OrderFilters): boolean {
  return (Object.keys(NO_FILTERS) as (keyof OrderFilters)[]).every((key) => a[key] === b[key]);
}

export function filterRows(rows: OrderRow[], filters: OrderFilters): OrderRow[] {
  const search = filters.search.trim().toLowerCase();
  const researcherId = filters.researcherId === UNASSIGNED ? null : filters.researcherId;

  return rows.filter(
    (row) =>
      (!filters.state || row.state === filters.state) &&
      (!filters.searchType || row.searchType === filters.searchType) &&
      (researcherId === '' || row.researcherId === researcherId) &&
      (!filters.status ||
        (filters.status === OVERDUE ? row.overdue : row.status === filters.status)) &&
      (!search ||
        [row.id, row.county, row.parcelId].some((text) => text.toLowerCase().includes(search))),
  );
}

const collator = new Intl.Collator('en');

function compareField(a: OrderRow, b: OrderRow, field: SortField): number {
  // Statuses follow the workflow, not the alphabet.
  if (field === 'status') {
    return ORDER_STATUSES.indexOf(a.status) - ORDER_STATUSES.indexOf(b.status);
  }
  return collator.compare(a[field], b[field]);
}

function compareWorkQueue(a: OrderRow, b: OrderRow): number {
  const aDone = a.status === 'Completed';
  const bDone = b.status === 'Completed';
  if (aDone !== bDone) return aDone ? 1 : -1;
  const byDueDate = collator.compare(a.dueDate, b.dueDate);
  return aDone ? -byDueDate : byDueDate;
}

export function sortRows(rows: OrderRow[], sort: OrderSort | null): OrderRow[] {
  return rows.toSorted((a, b) => {
    const order = sort
      ? compareField(a, b, sort.field) * (sort.descending ? -1 : 1)
      : compareWorkQueue(a, b);
    // The order number breaks ties, so rows never jump between pages.
    return order || collator.compare(a.id, b.id);
  });
}
