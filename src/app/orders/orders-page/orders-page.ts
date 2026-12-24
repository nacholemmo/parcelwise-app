import { DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { PageFocus } from '../../core/page-focus';
import { SessionStore } from '../../session/session.store';
import { Alert } from '../../ui/alert/alert';
import { Badge } from '../../ui/badge/badge';
import { Button } from '../../ui/button/button';
import { EmptyState } from '../../ui/empty-state/empty-state';
import { Icon } from '../../ui/icon/icon';
import { Pagination } from '../../ui/pagination/pagination';
import { FailedSaves } from '../failed-saves';
import { NO_FILTERS, OrderFilters, OrderQuery, OrderSort, sameFilters } from '../order-query';
import { readOrderQuery, writeOrderQuery } from '../order-url';
import { OrdersStore, PAGE_SIZE } from '../orders.store';
import { BulkAssign } from './bulk-assign';
import { OrdersFilters } from './orders-filters';
import { OrdersTable } from './orders-table';

/**
 * The URL owns filters, sort and page. User actions only navigate, and the store follows the URL.
 * Reload, back button and shared links use the same path as a click.
 */
@Component({
  selector: 'app-orders-page',
  imports: [
    Alert,
    Badge,
    BulkAssign,
    Button,
    DecimalPipe,
    EmptyState,
    FailedSaves,
    Icon,
    OrdersFilters,
    OrdersTable,
    Pagination,
  ],
  templateUrl: './orders-page.html',
  styleUrl: './orders-page.css',
})
export class OrdersPage {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly store = inject(OrdersStore);
  protected readonly session = inject(SessionStore);
  protected readonly focus = inject(PageFocus);

  protected readonly firstResult = computed(() => (this.store.currentPage() - 1) * PAGE_SIZE + 1);
  protected readonly lastResult = computed(
    () => this.firstResult() + this.store.pageRows().length - 1,
  );

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.store.setQuery(readOrderQuery(params));
    });
  }

  protected setFilters(filters: OrderFilters): void {
    const current = this.store.filters();
    if (sameFilters(filters, current)) return;
    // Typing replaces the history entry: Back should not undo a search letter by letter.
    const onlySearch = sameFilters({ ...filters, search: current.search }, current);
    this.navigate({ filters, page: 1 }, onlySearch);
  }

  protected clearFilters(): void {
    this.setFilters(NO_FILTERS);
  }

  protected setSort(sort: OrderSort | null): void {
    this.navigate({ sort, page: 1 });
  }

  protected setPage(page: number): void {
    this.navigate({ page });
  }

  private navigate(changes: Partial<OrderQuery>, replaceUrl = false): void {
    const { filters, sort, page } = this.store;
    const query: OrderQuery = { filters: filters(), sort: sort(), page: page(), ...changes };
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: writeOrderQuery(query),
      replaceUrl,
    });
  }
}
