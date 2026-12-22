import { Component, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

/** Styles a native button or link, so focus, keyboard and form behaviour stay native. */
@Component({
  // An attribute selector keeps the native element instead of wrapping it.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[appButton], a[appButton]',
  template: `<ng-content />`,
  styleUrl: './button.css',
  host: {
    '[attr.data-variant]': 'variant()',
    '[class.is-icon-only]': 'iconOnly()',
  },
})
export class Button {
  readonly variant = input<ButtonVariant>('secondary');
  readonly iconOnly = input(false);
}
