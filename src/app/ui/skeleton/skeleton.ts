import { Component, input } from '@angular/core';

/** Visual placeholder only. The container announces the loading state. */
@Component({
  selector: 'app-skeleton',
  template: '',
  styles: `
    :host {
      display: block;
      height: 14px;
      border-radius: var(--radius-xs);
      background: var(--color-surface-high);
    }
  `,
  host: { 'aria-hidden': 'true', '[style.width]': 'width()' },
})
export class Skeleton {
  readonly width = input('100%');
}
