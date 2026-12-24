import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, input, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageFocus } from '../../core/page-focus';
import { SessionStore } from '../../session/session.store';
import { Alert } from '../../ui/alert/alert';
import { Button } from '../../ui/button/button';
import { EmptyState } from '../../ui/empty-state/empty-state';
import { Icon } from '../../ui/icon/icon';
import { Panel } from '../../ui/panel/panel';
import { Skeleton } from '../../ui/skeleton/skeleton';
import { writeOrderQuery } from '../order-url';
import { OrdersStore } from '../orders.store';
import { StatusBadge } from '../status-badge';
import { OrderDetailStore } from './order-detail.store';
import { OrderDetailsForm } from './order-details-form';

@Component({
  selector: 'app-order-page',
  imports: [
    Alert,
    Button,
    EmptyState,
    Icon,
    OrderDetailsForm,
    Panel,
    RouterLink,
    Skeleton,
    StatusBadge,
  ],
  providers: [OrderDetailStore],
  templateUrl: './order-page.html',
  styleUrl: './order-page.css',
  host: { '(window:beforeunload)': 'warnBeforeUnload($event)' },
})
export class OrderPage {
  /** From the route, orders/:id. */
  readonly id = input.required<string>();

  protected readonly store = inject(OrderDetailStore);
  protected readonly session = inject(SessionStore);
  protected readonly focus = inject(PageFocus);
  private readonly orders = inject(OrdersStore);
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly form = viewChild(OrderDetailsForm);

  /** Back to the list as the user left it: same filters, sort and page. */
  protected readonly listQuery = computed(() =>
    writeOrderQuery({
      filters: this.orders.filters(),
      sort: this.orders.sort(),
      page: this.orders.page(),
    }),
  );

  constructor() {
    this.store.load(this.id);
  }

  /** Called by the route before leaving. */
  canLeave(): boolean {
    if (!this.form()?.dirty()) return true;
    return this.window?.confirm('Leave this order? Your unsaved changes will be lost.') ?? true;
  }

  /** Closing the tab or reloading does not go through the router. */
  protected warnBeforeUnload(event: Event): void {
    if (this.form()?.dirty()) event.preventDefault();
  }
}
