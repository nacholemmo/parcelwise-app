import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { User } from '../../session/user.model';
import { Button } from '../../ui/button/button';
import { Icon } from '../../ui/icon/icon';
import { Skeleton } from '../../ui/skeleton/skeleton';
import { editableFields } from '../order-permissions';
import { OrderRow, OrderSort } from '../order-query';
import { OrderChanges, Researcher } from '../order.model';
import { StatusBadge } from '../status-badge';
import { OrderEditRow } from './order-edit-row';
import { SortHeader } from './sort-header';

@Component({
  selector: 'app-orders-table',
  imports: [Button, Icon, OrderEditRow, RouterLink, Skeleton, SortHeader, StatusBadge],
  templateUrl: './orders-table.html',
  styleUrl: './orders-table.css',
  host: { tabindex: '-1' },
})
export class OrdersTable {
  readonly rows = input.required<OrderRow[]>();
  readonly user = input.required<User>();
  readonly researchers = input.required<Researcher[]>();
  readonly loading = input(false);
  readonly sort = input.required<OrderSort | null>();
  readonly selectable = input(false);
  readonly selectedIds = input<string[]>([]);
  readonly savingIds = input<string[]>([]);

  readonly sortChange = output<OrderSort | null>();
  readonly rowToggle = output<string>();
  readonly pageToggle = output<boolean>();
  readonly rowSave = output<{ id: string; changes: OrderChanges }>();

  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** One row at a time. Closes by itself when the row leaves the page. */
  protected readonly editingId = linkedSignal<OrderRow[], string | null>({
    source: this.rows,
    computation: (rows, previous) => rows.find(({ id }) => id === previous?.value)?.id ?? null,
  });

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

  protected canEdit(row: OrderRow): boolean {
    return editableFields(this.user(), row).size > 0;
  }

  protected edit(row: OrderRow): void {
    if (!this.savingIds().includes(row.id)) this.editingId.set(row.id);
  }

  protected save(id: string, changes: OrderChanges): void {
    this.rowSave.emit({ id, changes });
    this.close(id);
  }

  /** Returns the focus to the button that opened the row, or to the table if the row moved away. */
  protected close(id: string): void {
    this.editingId.set(null);
    afterNextRender(
      () => {
        const button = this.host.querySelector<HTMLElement>(`[data-edit="${id}"]`);
        (button ?? this.host).focus();
      },
      { injector: this.injector },
    );
  }
}
