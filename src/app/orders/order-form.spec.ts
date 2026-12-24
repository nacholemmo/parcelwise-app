import { createDocumentForm, documentErrors, nextDocumentId, sameDocuments } from './order-form';
import { buildDocument } from './order-testing';

describe('sameDocuments', () => {
  it('compares values, not references', () => {
    expect(sameDocuments([buildDocument()], [buildDocument()])).toBe(true);
  });

  it('notices an edited, added or removed document', () => {
    const list = [buildDocument()];
    expect(sameDocuments(list, [buildDocument({ pages: 5 })])).toBe(false);
    expect(sameDocuments(list, [...list, buildDocument({ id: 'D2' })])).toBe(false);
    expect(sameDocuments(list, [])).toBe(false);
  });
});

describe('nextDocumentId', () => {
  it('continues after the highest number, even with gaps', () => {
    expect(nextDocumentId('PW-2026-00001', [])).toBe('PW-2026-00001-D1');
    expect(
      nextDocumentId('PW-2026-00001', [{ id: 'PW-2026-00001-D1' }, { id: 'PW-2026-00001-D4' }]),
    ).toBe('PW-2026-00001-D5');
  });
});

describe('createDocumentForm', () => {
  it('applies the shared rules, also when the number input is empty', () => {
    const form = createDocumentForm(buildDocument(), '2026-12-22');
    expect(form.valid).toBe(true);

    form.patchValue({ pages: null, recordedDate: '2026-12-23' });
    expect(Object.keys(documentErrors(form)).toSorted()).toEqual(['pages', 'recordedDate']);
  });
});
