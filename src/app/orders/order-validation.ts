import { isIsoDate } from './order-dates';
import { IsoDate, Order, ORDER_STATUSES, OrderDocument, SEARCH_TYPES } from './order.model';

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export const NOTES_MAX_LENGTH = 500;

/** Business rules of an order. The forms and the simulated API share them. */
export function validateOrder(order: Order): FieldErrors<Order> {
  const errors: FieldErrors<Order> = {};

  if (!order.county.trim()) errors.county = 'Enter a county';
  if (!/^[A-Z]{2}$/.test(order.state)) errors.state = 'Enter a two-letter state code';
  if (!order.parcelId.trim()) errors.parcelId = 'Enter a parcel ID';
  if (!order.propertyAddress.trim()) errors.propertyAddress = 'Enter a property address';
  if (!order.vestedOwner.trim()) errors.vestedOwner = 'Enter the current vested owner';
  if (!SEARCH_TYPES.includes(order.searchType)) errors.searchType = 'Select a search type';
  if (!ORDER_STATUSES.includes(order.status)) errors.status = 'Select a status';

  if (order.researcherId === null && order.status !== 'Pending') {
    errors.researcherId = 'Assign a researcher, or set the status to Pending';
  }

  // A past due date is valid: overdue orders must stay editable.
  if (!isIsoDate(order.dueDate)) errors.dueDate = 'Enter a valid due date';
  else if (order.dueDate < order.createdDate) {
    errors.dueDate = `Due date cannot be before ${order.createdDate}, when the order was created`;
  }

  if (order.notes.length > NOTES_MAX_LENGTH) {
    errors.notes = `Notes cannot exceed ${String(NOTES_MAX_LENGTH)} characters`;
  }

  return errors;
}

export function validateDocument(
  document: OrderDocument,
  today: IsoDate,
): FieldErrors<OrderDocument> {
  const errors: FieldErrors<OrderDocument> = {};

  if (!document.instrumentNumber.trim()) errors.instrumentNumber = 'Enter an instrument number';
  if (!document.parties.trim()) errors.parties = 'Enter the parties';
  if (!isIsoDate(document.recordedDate)) errors.recordedDate = 'Enter a valid recorded date';
  else if (document.recordedDate > today) {
    errors.recordedDate = 'Recorded date cannot be in the future';
  }
  if (!Number.isInteger(document.pages) || document.pages < 1) {
    errors.pages = 'Pages must be a whole number, 1 or more';
  }

  return errors;
}

export function hasErrors(errors: object): boolean {
  return Object.keys(errors).length > 0;
}
