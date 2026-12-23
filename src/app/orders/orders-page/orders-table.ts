import { Component, computed, input, output } from '@angular/core';
import { Skeleton } from '../../ui/skeleton/skeleton';
import { OrderRow, OrderSort } from '../order-query';
import { StatusBadge } from '../status-badge';
import { SortHeader } from './sort-header';

@Component({
  selector: 'app-orders-table',
  imports: [Skeleton, SortHeader, StatusBadge],
  templateUrl: './orders-table.html',
  styleUrl: './orders-table.css',
})
export class OrdersTable {
  readonly rows = input.required<OrderRow[]>();
  readonly loading = input(false);
  readonly sort = input.required<OrderSort | null>();
  readonly selectable = input(false);
  readonly selectedIds = input<string[]>([]);
  readonly savingIds = input<string[]>([]);

  readonly sortChange = output<OrderSort | null>();
  readonly rowToggle = output<string>();
  readonly pageToggle = output<boolean>();

  protected readonly placeholders = Array.from({ length: 10 }, (_, index) => index);
  private readonly selectedOnPage = computed(
    () => this.rows().filter(({ id }) => this.selectedIds().includes(id)).length,
  );
  protected readonly allSelected = computed(
    () => this.rows().length > 0 && this.selectedOnPage() === this.rows().length,
  );
  protected readonly someSelected = computed(
    () => this.selectedOnPage() > 0 && !this.allSelected(),
  );
}
