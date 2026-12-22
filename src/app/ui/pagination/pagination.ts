import { Component, computed, input, output } from '@angular/core';
import { Button } from '../button/button';
import { pageItems } from './page-items';

@Component({
  selector: 'app-pagination',
  imports: [Button],
  template: `
    <nav [attr.aria-label]="label()">
      <!-- aria-disabled instead of disabled: the button keeps focus on the first and last page. -->
      <button
        appButton
        type="button"
        [attr.aria-disabled]="page() <= 1 || null"
        (click)="goTo(page() - 1)"
      >
        Previous
      </button>
      @for (item of items(); track item) {
        @if (item === 'gap-start' || item === 'gap-end') {
          <span aria-hidden="true">…</span>
        } @else {
          <button
            appButton
            type="button"
            [variant]="item === page() ? 'primary' : 'secondary'"
            [attr.aria-label]="'Page ' + item"
            [attr.aria-current]="item === page() ? 'page' : null"
            (click)="goTo(item)"
          >
            {{ item }}
          </button>
        }
      }
      <button
        appButton
        type="button"
        [attr.aria-disabled]="page() >= pageCount() || null"
        (click)="goTo(page() + 1)"
      >
        Next
      </button>
    </nav>
  `,
  styles: `
    nav {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-xs);
    }
  `,
})
export class Pagination {
  readonly label = input('Pagination');
  readonly page = input.required<number>();
  readonly pageCount = input.required<number>();
  readonly pageChange = output<number>();

  protected readonly items = computed(() => pageItems(this.page(), this.pageCount()));

  protected goTo(page: number): void {
    if (page < 1 || page > this.pageCount() || page === this.page()) return;
    this.pageChange.emit(page);
  }
}
