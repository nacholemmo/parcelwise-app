import { Component, inject } from '@angular/core';
import { PageFocus } from '../core/page-focus';
import { Alert } from '../ui/alert/alert';
import { Button } from '../ui/button/button';
import { FailedSave, OrdersStore } from './orders.store';

/** Changes that were rolled back, each one with the option to send it again. */
@Component({
  selector: 'app-failed-saves',
  imports: [Alert, Button],
  template: `
    @for (failed of store.failedSaves(); track failed) {
      <app-alert [heading]="heading(failed)" [message]="failed.message">
        <button
          appButton
          type="button"
          variant="danger"
          (click)="store.retrySave(failed); focus.toHeading()"
        >
          Retry
        </button>
        <button
          appButton
          type="button"
          (click)="store.dismissFailedSave(failed); focus.toHeading()"
        >
          Dismiss
        </button>
      </app-alert>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--space-sm);
    }

    :host(:empty) {
      display: none;
    }
  `,
})
export class FailedSaves {
  protected readonly store = inject(OrdersStore);
  protected readonly focus = inject(PageFocus);

  protected heading({ request }: FailedSave): string {
    const [id = ''] = request.ids;
    const target = request.ids.length === 1 ? id : `${String(request.ids.length)} orders`;
    return `Change to ${target} was not saved`;
  }
}
