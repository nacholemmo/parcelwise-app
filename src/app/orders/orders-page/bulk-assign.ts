import { Component, input, output, signal } from '@angular/core';
import { Button } from '../../ui/button/button';
import { Control } from '../../ui/field/control';
import { Field } from '../../ui/field/field';
import { Researcher } from '../order.model';

@Component({
  selector: 'app-bulk-assign',
  imports: [Button, Control, Field],
  template: `
    <strong>{{ count() }} selected</strong>
    <app-field label="Assign to" [labelHidden]="true">
      <select appControl #researcher (change)="researcherId.set(researcher.value)">
        <option value="">Assign to…</option>
        @for (option of researchers(); track option.id) {
          <option [value]="option.id">{{ option.name }}</option>
        }
      </select>
    </app-field>
    <button
      appButton
      type="button"
      variant="primary"
      [disabled]="!researcherId() || saving()"
      (click)="assign.emit(researcherId())"
    >
      Assign
    </button>
    <button appButton type="button" (click)="clear.emit()">Clear selection</button>
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-sm);
      padding: var(--space-sm) var(--space-md);
      border: var(--border-width) solid var(--color-outline-variant);
      border-radius: var(--radius-sm);
      background: var(--color-secondary-container);
      color: var(--color-on-secondary-container);
      font: var(--text-body-sm);
    }

    app-field {
      width: 180px;
    }
  `,
  host: { role: 'group', 'aria-label': 'Selected orders' },
})
export class BulkAssign {
  readonly count = input.required<number>();
  readonly researchers = input.required<Researcher[]>();
  readonly saving = input(false);
  readonly assign = output<string>();
  readonly clear = output();

  protected readonly researcherId = signal('');
}
