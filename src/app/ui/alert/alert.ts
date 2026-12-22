import { Component, input } from '@angular/core';
import { Icon } from '../icon/icon';

/** Error banner. `role="alert"` makes screen readers announce it when it appears. */
@Component({
  selector: 'app-alert',
  imports: [Icon],
  template: `
    <app-icon name="alert" />
    <div class="text">
      <strong>{{ heading() }}</strong>
      <p>{{ message() }}</p>
    </div>
    <ng-content />
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: var(--space-md);
      padding: var(--space-md) var(--space-lg);
      border: var(--border-width) solid var(--color-error);
      border-radius: var(--radius-sm);
      background: var(--color-error-container);
      color: var(--color-on-error-container);
      font: var(--text-body-sm);
    }

    .text {
      flex: 1;
    }

    strong {
      font: var(--text-label-lg);
    }
  `,
  host: { role: 'alert' },
})
export class Alert {
  readonly heading = input.required<string>();
  readonly message = input.required<string>();
}
