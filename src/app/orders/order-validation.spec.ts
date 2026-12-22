import { buildDocument, buildOrder } from './order-testing';
import { validateDocument, validateOrder } from './order-validation';

describe('validateOrder', () => {
  it('accepts a complete order, even when it is overdue', () => {
    expect(validateOrder(buildOrder({ dueDate: '2026-12-02' }))).toEqual({});
  });

  it.each([
    ['county', { county: ' ' }],
    ['state', { state: 'Illinois' }],
    ['parcelId', { parcelId: '' }],
    ['propertyAddress', { propertyAddress: '' }],
    ['vestedOwner', { vestedOwner: '' }],
    ['dueDate', { dueDate: '' }],
    ['dueDate', { dueDate: '2026-02-30' }],
    ['dueDate', { dueDate: '2026-11-30' }],
    ['notes', { notes: 'x'.repeat(501) }],
  ])('reports only %s for %o', (field, overrides) => {
    expect(Object.keys(validateOrder(buildOrder(overrides)))).toEqual([field]);
  });

  it('allows an unassigned order only while it is pending', () => {
    expect(validateOrder(buildOrder({ researcherId: null, status: 'Pending' }))).toEqual({});
    expect(validateOrder(buildOrder({ researcherId: null }))).toHaveProperty('researcherId');
  });
});

describe('validateDocument', () => {
  const today = '2026-12-22';

  it('accepts a document recorded today', () => {
    expect(validateDocument(buildDocument({ recordedDate: today }), today)).toEqual({});
  });

  it.each([
    ['instrumentNumber', { instrumentNumber: '' }],
    ['parties', { parties: '' }],
    ['recordedDate', { recordedDate: '2026-12-23' }],
    ['recordedDate', { recordedDate: 'soon' }],
    ['pages', { pages: 0 }],
    ['pages', { pages: 1.5 }],
  ])('reports only %s for %o', (field, overrides) => {
    expect(Object.keys(validateDocument(buildDocument(overrides), today))).toEqual([field]);
  });
});
