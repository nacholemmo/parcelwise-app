import { Component, computed, DestroyRef, inject, input, output } from '@angular/core';
import { Button } from '../../ui/button/button';
import { Control } from '../../ui/field/control';
import { Field } from '../../ui/field/field';
import {
  NO_FILTERS,
  OrderFilters,
  STATUS_FILTERS,
  toSearchTypeFilter,
  toStatusFilter,
  UNASSIGNED,
} from '../order-query';
import { Researcher, SEARCH_TYPES } from '../order.model';

const SEARCH_DELAY_MS = 250;

@Component({
  selector: 'app-orders-filters',
  imports: [Button, Control, Field],
  templateUrl: './orders-filters.html',
  styleUrl: './orders-filters.css',
})
export class OrdersFilters {
  readonly filters = input.required<OrderFilters>();
  readonly states = input.required<string[]>();
  readonly researchers = input.required<Researcher[]>();
  readonly filtersChange = output<OrderFilters>();

  protected readonly searchTypes = SEARCH_TYPES;
  protected readonly statuses = STATUS_FILTERS;
  protected readonly unassigned = UNASSIGNED;
  protected readonly toSearchTypeFilter = toSearchTypeFilter;
  protected readonly toStatusFilter = toStatusFilter;

  // A link can filter by a value that is not in the data. The select must still show it,
  // or the user would see an empty list with no filter applied.
  protected readonly stateOptions = computed(() => {
    const { state } = this.filters();
    return state && !this.states().includes(state) ? [...this.states(), state] : this.states();
  });
  protected readonly unknownResearcher = computed(() => {
    const { researcherId } = this.filters();
    const known = this.researchers().some(({ id }) => id === researcherId);
    return researcherId && researcherId !== UNASSIGNED && !known ? researcherId : null;
  });

  /** Text typed but not applied yet. Only this component cares about it. */
  private pendingSearch: string | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
    });
  }

  protected searchLater(search: string): void {
    this.pendingSearch = search;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.change({});
    }, SEARCH_DELAY_MS);
  }

  /** Includes the pending text, so choosing a state right after typing does not lose it. */
  protected change(changes: Partial<OrderFilters>): void {
    clearTimeout(this.timer);
    const search = this.pendingSearch ?? this.filters().search;
    this.pendingSearch = null;
    this.filtersChange.emit({ ...this.filters(), search, ...changes });
  }

  protected reset(searchInput: HTMLInputElement): void {
    // The binding cannot clear text that never reached the filters.
    searchInput.value = '';
    this.change(NO_FILTERS);
  }
}
