import { ParamMap, Params } from '@angular/router';
import {
  OrderQuery,
  OrderSort,
  SORT_FIELDS,
  toSearchTypeFilter,
  toStatusFilter,
} from './order-query';

/** Reads the query from the URL. Anyone can edit a URL, so bad values become the defaults. */
export function readOrderQuery(params: ParamMap): OrderQuery {
  const page = Number(params.get('page') ?? 1);
  return {
    filters: {
      search: params.get('q') ?? '',
      state: params.get('state') ?? '',
      searchType: toSearchTypeFilter(params.get('type')),
      researcherId: params.get('researcher') ?? '',
      status: toStatusFilter(params.get('status')),
    },
    sort: readSort(params.get('sort')),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

/** Defaults are left out, so a list without filters has a clean URL. */
export function writeOrderQuery({ filters, sort, page }: OrderQuery): Params {
  return {
    ...(filters.search && { q: filters.search }),
    ...(filters.state && { state: filters.state }),
    ...(filters.searchType && { type: filters.searchType }),
    ...(filters.researcherId && { researcher: filters.researcherId }),
    ...(filters.status && { status: filters.status }),
    ...(sort && { sort: `${sort.descending ? '-' : ''}${sort.field}` }),
    ...(page > 1 && { page }),
  };
}

function readSort(value: string | null): OrderSort | null {
  const descending = value?.startsWith('-') ?? false;
  const field = SORT_FIELDS.find((name) => name === (descending ? value?.slice(1) : value));
  return field ? { field, descending } : null;
}
