import { Component, input } from '@angular/core';
import { Icon, IconName } from '../icon/icon';

@Component({
  selector: 'app-empty-state',
  imports: [Icon],
  template: `
    <span class="icon"><app-icon [name]="icon()" /></span>
    <p class="heading">{{ heading() }}</p>
    <p class="description">{{ description() }}</p>
    <ng-content />
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-sm);
      padding: var(--space-section) var(--space-lg);
      text-align: center;
    }

    .icon {
      display: inline-flex;
      padding: var(--space-md);
      border: var(--border-width) solid var(--color-outline-variant);
      border-radius: var(--radius-sm);
      background: var(--color-surface-low);
    }

    .heading {
      font: var(--text-headline-sm);
    }

    .description {
      max-width: 60ch;
      color: var(--color-on-surface-variant);
      font: var(--text-body-sm);
    }
  `,
})
export class EmptyState {
  readonly icon = input<IconName>('search-off');
  readonly heading = input.required<string>();
  readonly description = input.required<string>();
}
