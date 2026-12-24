import { TestBed } from '@angular/core/testing';
import { DEMO_USERS, User } from '../../session/user.model';
import { buildDocument, buildOrder } from '../order-testing';
import { OrderChanges, OrderWithDocuments } from '../order.model';
import { OrderDetailsForm } from './order-details-form';

const [coordinator, researcher] = DEMO_USERS as [User, User];
const order = buildOrder({ researcherId: 'r-chen', dueDate: '2026-12-20' });

async function openForm(user: User, current: OrderWithDocuments = order) {
  const fixture = TestBed.createComponent(OrderDetailsForm);
  const { componentRef, componentInstance: form } = fixture;
  componentRef.setInput('order', current);
  componentRef.setInput('user', user);
  componentRef.setInput('researchers', [{ id: 'r-chen', name: 'S. Chen' }]);
  componentRef.setInput('today', '2026-12-22');
  const saved: OrderChanges[] = [];
  form.save.subscribe((changes) => saved.push(changes));
  await fixture.whenStable();

  const page = fixture.nativeElement as HTMLElement;
  const control = (label: string) => {
    const found = [...page.querySelectorAll('label')].find((item) => item.textContent === label);
    if (!found?.control) throw new Error(`No control labelled ${label}`);
    return found.control as HTMLInputElement;
  };
  return {
    page,
    form,
    saved,
    control,
    set: async (label: string, value: string) => {
      const target = control(label);
      target.value = value;
      target.dispatchEvent(new Event(target.tagName === 'SELECT' ? 'change' : 'input'));
      await fixture.whenStable();
    },
    click: async (name: string) => {
      const button = [...page.querySelectorAll('button')].find(
        (item) => (item.getAttribute('aria-label') ?? item.textContent).trim() === name,
      );
      if (!button) throw new Error(`No button ${name}`);
      button.click();
      await fixture.whenStable();
    },
    setInput: async (name: string, value: unknown) => {
      componentRef.setInput(name, value);
      await fixture.whenStable();
    },
  };
}

describe('OrderDetailsForm', () => {
  it('starts clean and sends only what changed', async () => {
    const { form, set, click, saved } = await openForm(coordinator);
    expect(form.dirty()).toBe(false);
    await set('County', 'Lake');
    await set('State', 'in');
    await click('Save changes');
    expect(saved).toEqual([{ county: 'Lake', state: 'IN' }]);
  });

  it('is not dirty when a value goes back to the original', async () => {
    const { form, set } = await openForm(coordinator);
    await set('County', 'Lake');
    expect(form.dirty()).toBe(true);
    await set('County', 'Cook');
    expect(form.dirty()).toBe(false);
  });

  it('shows the errors and does not save an invalid order', async () => {
    const { set, click, saved, control, page } = await openForm(coordinator);
    await set('Parcel ID (APN)', ' ');
    await click('Save changes');
    expect(saved).toEqual([]);
    expect(control('Parcel ID (APN)').getAttribute('aria-invalid')).toBe('true');
    expect(page.textContent).toContain('Enter a parcel ID');
  });

  it('keeps what was typed while the save was on its way', async () => {
    const { form, set, setInput, control } = await openForm(coordinator);
    await set('County', 'Lake');
    await setInput('saving', true);
    await set('Notes', 'Typed later');
    await setInput('order', { ...order, county: 'Lake' });
    await setInput('saving', false);
    expect(control('Notes').value).toBe('Typed later');
    expect(form.dirty()).toBe(true);
  });

  it('lets a researcher edit only status, notes and documents of an own order', async () => {
    const { control } = await openForm(researcher);
    expect(control('County').disabled).toBe(true);
    expect(control('Due date').disabled).toBe(true);
    expect(control('Status').disabled).toBe(false);
    expect(control('Notes').disabled).toBe(false);
  });

  it('is read only for an order of another researcher', async () => {
    const { page, control } = await openForm(researcher, { ...order, researcherId: 'r-patel' });
    expect(control('Status').disabled).toBe(true);
    expect(page.querySelectorAll('button')).toHaveLength(0);
  });

  it('drops the draft and applies the new permissions when the user changes', async () => {
    const { form, set, setInput, control } = await openForm(coordinator);
    await set('County', 'Lake');
    await setInput('user', researcher);
    expect(control('County').value).toBe('Cook');
    expect(control('County').disabled).toBe(true);
    expect(form.dirty()).toBe(false);
  });

  describe('documents', () => {
    it('adds a document only when it is valid', async () => {
      const { set, click, saved, page } = await openForm(coordinator);
      await click('Add document');
      await click('Done');
      expect(page.textContent).toContain('Enter an instrument number');
      await click('Save changes');
      expect(saved).toEqual([]);

      await set('Document type', 'Mortgage');
      await set('Instrument #', '2024-000123');
      await set('Recorded', '2024-02-01');
      await set('Parties', 'A. Reed → Harbor Credit Union');
      await set('Pages', '12');
      await click('Done');
      await click('Save changes');
      const added = buildDocument({
        id: `${order.id}-D2`,
        type: 'Mortgage',
        instrumentNumber: '2024-000123',
        recordedDate: '2024-02-01',
        parties: 'A. Reed → Harbor Credit Union',
        pages: 12,
      });
      expect(saved).toEqual([{ documents: [...order.documents, added] }]);
    });

    it('removes a document, and Discard brings it back', async () => {
      const { form, click, page } = await openForm(coordinator);
      await click('Remove Warranty Deed 2021-198442');
      expect(page.textContent).toContain('No documents yet');
      expect(form.dirty()).toBe(true);
      await click('Discard');
      expect(page.textContent).toContain('2021-198442');
      expect(form.dirty()).toBe(false);
    });
  });
});
