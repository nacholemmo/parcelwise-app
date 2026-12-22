import { Component, input } from '@angular/core';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning';

@Component({
  selector: 'app-badge',
  template: `<ng-content />`,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: var(--space-xs);
      padding: 3px var(--space-sm);
      border: var(--border-width) solid var(--color-outline-variant);
      border-radius: var(--radius-xs);
      background: var(--color-surface-high);
      color: var(--color-on-surface);
      font: var(--text-label-md);
      white-space: nowrap;
    }

    :host([data-tone='info']) {
      background: var(--color-secondary-container);
      color: var(--color-on-secondary-container);
    }

    :host([data-tone='success']) {
      border-color: var(--color-primary-container);
      background: var(--color-primary-container);
      color: var(--color-on-primary-container);
    }

    :host([data-tone='warning']) {
      border-color: var(--color-warning-border);
      background: var(--color-warning-container);
      color: var(--color-on-warning-container);
    }
  `,
  host: { '[attr.data-tone]': 'tone()' },
})
export class Badge {
  readonly tone = input<BadgeTone>('neutral');
}
