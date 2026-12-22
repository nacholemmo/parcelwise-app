import { Component, input } from '@angular/core';

@Component({
  selector: 'app-panel',
  template: `
    <header>
      <h2>{{ heading() }}</h2>
      <ng-content select="[panelAside]" />
    </header>
    <div class="body" [class.is-flush]="flush()"><ng-content /></div>
  `,
  styles: `
    :host {
      display: block;
      overflow: hidden;
      border: var(--border-width) solid var(--color-outline-variant);
      border-radius: var(--radius-sm);
      background: var(--color-surface);
    }

    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-md);
      padding: var(--space-md) var(--space-lg);
      border-bottom: var(--border-width) solid var(--color-outline-variant);
    }

    .body {
      padding: var(--space-lg);
    }

    .is-flush {
      padding: 0;
    }
  `,
})
export class Panel {
  readonly heading = input.required<string>();
  /** Removes the body padding so a table can reach the borders. */
  readonly flush = input(false);
}
