import { AbstractControl, FormControl, FormGroup, ValidatorFn } from '@angular/forms';
import { FieldErrors, hasErrors, validateDocument, validateOrder } from './order-validation';
import { IsoDate, Order, OrderDocument } from './order.model';

const ERROR_KEY = 'rules';

/**
 * Runs the shared business rules on the whole form. A rule can depend on two fields, such as
 * status and researcher, so it does not belong to a single control.
 */
export function orderValidator(draft: () => Order): ValidatorFn {
  return () => toFormErrors(validateOrder(draft()));
}

export function orderErrors(form: AbstractControl): FieldErrors<Order> {
  return (form.getError(ERROR_KEY) as FieldErrors<Order> | null) ?? {};
}

/** Sends only what changed: smaller requests, and no permission error for untouched fields. */
export function changedFields<T extends object>(original: T, draft: Partial<T>): Partial<T> {
  const changed = (Object.keys(draft) as (keyof T)[]).filter((key) => draft[key] !== original[key]);
  return Object.fromEntries(changed.map((key) => [key, draft[key]])) as Partial<T>;
}

export type DocumentForm = ReturnType<typeof createDocumentForm>;

export function createDocumentForm(document: OrderDocument, today: IsoDate) {
  const options = { nonNullable: true } as const;
  const form = new FormGroup({
    id: new FormControl(document.id, options),
    type: new FormControl(document.type, options),
    instrumentNumber: new FormControl(document.instrumentNumber, options),
    recordedDate: new FormControl(document.recordedDate, options),
    parties: new FormControl(document.parties, options),
    // Angular gives null when a number input is empty.
    pages: new FormControl<number | null>(document.pages),
    needsReview: new FormControl(document.needsReview, options),
  });
  form.addValidators(() => toFormErrors(validateDocument(readDocument(form), today)));
  form.updateValueAndValidity();
  return form;
}

export function readDocument(form: DocumentForm): OrderDocument {
  const value = form.getRawValue();
  return { ...value, pages: value.pages ?? 0 };
}

export function documentErrors(form: DocumentForm): FieldErrors<OrderDocument> {
  return (form.getError(ERROR_KEY) as FieldErrors<OrderDocument> | null) ?? {};
}

export function sameDocuments(a: OrderDocument[], b: OrderDocument[]): boolean {
  return (
    a.length === b.length &&
    a.every((document, index) => {
      const other = b[index];
      return other !== undefined && Object.keys(changedFields(document, other)).length === 0;
    })
  );
}

/** Follows the numbering of the data, PW-YYYY-NNNNN-D1. A real server would assign it. */
export function nextDocumentId(orderId: string, documents: Pick<OrderDocument, 'id'>[]): string {
  const numbers = documents.map(({ id }) => Number(id.split('-D').at(-1)) || 0);
  return `${orderId}-D${String(Math.max(0, ...numbers) + 1)}`;
}

function toFormErrors(errors: object) {
  return hasErrors(errors) ? { [ERROR_KEY]: errors } : null;
}
