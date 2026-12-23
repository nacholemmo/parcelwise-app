import { AbstractControl, ValidatorFn } from '@angular/forms';
import { FieldErrors, hasErrors, validateOrder } from './order-validation';
import { Order } from './order.model';

const ERROR_KEY = 'order';

/**
 * Runs the shared business rules on the whole form. A rule can depend on two fields, such as
 * status and researcher, so it does not belong to a single control.
 */
export function orderValidator(draft: () => Order): ValidatorFn {
  return () => {
    const errors = validateOrder(draft());
    return hasErrors(errors) ? { [ERROR_KEY]: errors } : null;
  };
}

export function orderErrors(form: AbstractControl): FieldErrors<Order> {
  return (form.getError(ERROR_KEY) as FieldErrors<Order> | null) ?? {};
}

/** Sends only what changed: smaller requests, and no permission error for untouched fields. */
export function changedFields<T extends object>(original: T, draft: Partial<T>): Partial<T> {
  const changed = (Object.keys(draft) as (keyof T)[]).filter((key) => draft[key] !== original[key]);
  return Object.fromEntries(changed.map((key) => [key, draft[key]])) as Partial<T>;
}
