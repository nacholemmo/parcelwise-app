import { Component, computed, input } from '@angular/core';

let nextId = 0;

/** Label, hint and error around one native control marked with `appControl`. */
@Component({
  selector: 'app-field',
  template: `
    <label [attr.for]="controlId" [class.visually-hidden]="labelHidden()">{{ label() }}</label>
    <ng-content />
    @if (error()) {
      <p class="message is-error" [id]="messageId">{{ error() }}</p>
    } @else if (hint()) {
      <p class="message" [id]="messageId">{{ hint() }}</p>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
      min-width: 0;
    }

    label {
      font: var(--text-label-md);
    }

    .message {
      color: var(--color-on-surface-variant);
      font: var(--text-body-sm);
    }

    .is-error {
      color: var(--color-error);
    }
  `,
})
export class Field {
  readonly label = input.required<string>();
  /** Keeps the label for screen readers when a column header already shows it. */
  readonly labelHidden = input(false);
  readonly hint = input<string | null>(null);
  readonly error = input<string | null>(null);

  readonly controlId = `field-${String(nextId++)}`;
  protected readonly messageId = `${this.controlId}-message`;

  readonly invalid = computed(() => !!this.error());
  readonly describedBy = computed(() => (this.error() || this.hint() ? this.messageId : null));
}
