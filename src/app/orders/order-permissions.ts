import { User } from '../session/user.model';
import { Order, ORDER_STATUSES, OrderChanges, OrderStatus } from './order.model';

export type EditableField = keyof OrderChanges;
type OrderAccess = Pick<Order, 'researcherId' | 'status'>;

/** Record instead of an array: the compiler complains if a new editable field is missing. */
const EDITABLE_FIELDS: Record<EditableField, true> = {
  county: true,
  state: true,
  searchType: true,
  researcherId: true,
  dueDate: true,
  status: true,
  parcelId: true,
  propertyAddress: true,
  vestedOwner: true,
  notes: true,
  documents: true,
};
const ALL_FIELDS: ReadonlySet<string> = new Set(Object.keys(EDITABLE_FIELDS));
const RESEARCHER_FIELDS: ReadonlySet<string> = new Set<EditableField>([
  'status',
  'notes',
  'documents',
]);
const NO_FIELDS: ReadonlySet<string> = new Set();

export function isEditableField(field: string): field is EditableField {
  return ALL_FIELDS.has(field);
}

/** A researcher works only on their own open orders. Completing an order closes it for them. */
export function editableFields(user: User, order: OrderAccess): ReadonlySet<string> {
  if (user.role === 'coordinator') return ALL_FIELDS;
  const isOwnOpenOrder = order.researcherId === user.id && order.status !== 'Completed';
  return isOwnOpenOrder ? RESEARCHER_FIELDS : NO_FIELDS;
}

/** Only a coordinator can complete an order, after reviewing it. */
export function selectableStatuses(user: User): readonly OrderStatus[] {
  return user.role === 'coordinator'
    ? ORDER_STATUSES
    : ORDER_STATUSES.filter((status) => status !== 'Completed');
}

export function canChange(user: User, order: OrderAccess, changes: OrderChanges): boolean {
  const allowed = editableFields(user, order);
  return (
    Object.keys(changes).every((field) => allowed.has(field)) &&
    (changes.status === undefined || selectableStatuses(user).includes(changes.status))
  );
}
