import { Directive, inject } from '@angular/core';
import { Field } from './field';

/**
 * Connects a native control to its parent field. The element stays native, so reactive forms
 * work with Angular's built-in accessors.
 */
@Directive({
  selector: 'input[appControl], select[appControl], textarea[appControl]',
  host: {
    class: 'control',
    '[id]': 'field.controlId',
    '[attr.aria-invalid]': 'field.invalid() || null',
    '[attr.aria-describedby]': 'field.describedBy()',
  },
})
export class Control {
  protected readonly field = inject(Field);
}
