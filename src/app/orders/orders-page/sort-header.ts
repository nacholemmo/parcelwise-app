import { Component, computed, input, output } from '@angular/core';
import { Icon } from '../../ui/icon/icon';
import { OrderSort, SortField } from '../order-query';

/** Column header that cycles ascending, descending and default order. */
@Component({
  // The th must stay a direct child of the row.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'th[appSortHeader]',
  imports: [Icon],
  template: `
    <button type="button" (click)="toggle()">
      <ng-content />
      @if (active(); as sort) {
        <app-icon [name]="sort.descending ? 'chevron-down' : 'chevron-up'" />
      }
    </button>
  `,
  styles: `
    button {
      display: inline-flex;
      align-items: center;
      gap: var(--space-xs);
      min-height: 24px;
      padding: 0;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }

    button:hover {
      color: var(--color-on-surface);
      text-decoration: underline;
    }
  `,
  host: { scope: 'col', '[attr.aria-sort]': 'ariaSort()' },
})
export class SortHeader {
  readonly field = input.required<SortField>({ alias: 'appSortHeader' });
  readonly sort = input.required<OrderSort | null>();
  readonly sortChange = output<OrderSort | null>();

  protected readonly active = computed(() => {
    const sort = this.sort();
    return sort?.field === this.field() ? sort : null;
  });
  protected readonly ariaSort = computed(() => {
    const active = this.active();
    if (!active) return null;
    return active.descending ? 'descending' : 'ascending';
  });

  protected toggle(): void {
    const active = this.active();
    if (active?.descending) this.sortChange.emit(null);
    else this.sortChange.emit({ field: this.field(), descending: active !== null });
  }
}
