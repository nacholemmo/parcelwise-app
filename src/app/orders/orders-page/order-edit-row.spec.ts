import { TestBed } from '@angular/core/testing';
import { DEMO_USERS, User } from '../../session/user.model';
import { OrderRow } from '../order-query';
import { buildOrder } from '../order-testing';
import { OrderChanges } from '../order.model';
import { OrderEditRow } from './order-edit-row';

const [coordinator, researcher] = DEMO_USERS as [User, User];
const order: OrderRow = {
  ...buildOrder({ researcherId: 'r-chen', createdDate: '2026-12-01', dueDate: '2026-12-20' }),
  researcherName: 'S. Chen',
  overdue: true,
};

async function openRow(user: User) {
  const fixture = TestBed.createComponent(OrderEditRow);
  fixture.componentRef.setInput('appOrderEditRow', order);
  fixture.componentRef.setInput('user', user);
  fixture.componentRef.setInput('researchers', [
    { id: 'r-chen', name: 'S. Chen' },
    { id: 'r-patel', name: 'R. Patel' },
  ]);
  const saved: OrderChanges[] = [];
  let cancelled = 0;
  fixture.componentInstance.saved.subscribe((changes) => saved.push(changes));
  fixture.componentInstance.cancelled.subscribe(() => cancelled++);
  await fixture.whenStable();

  const row = fixture.nativeElement as HTMLElement;
  const control = (label: string) => {
    const found = [...row.querySelectorAll('label')].find((item) => item.textContent === label);
    return (found?.control ?? null) as HTMLInputElement | HTMLSelectElement | null;
  };
  return {
    row,
    saved,
    control,
    cancelledTimes: () => cancelled,
    set: (label: string, value: string) => {
      const target = control(label);
      if (!target) throw new Error(`No control labelled ${label}`);
      target.value = value;
      target.dispatchEvent(new Event(target.tagName === 'SELECT' ? 'change' : 'input'));
    },
    save: async () => {
      row.querySelector('button')?.click();
      await fixture.whenStable();
    },
  };
}

describe('OrderEditRow', () => {
  it('saves only the fields that changed', async () => {
    const { set, save, saved } = await openRow(coordinator);
    set('Due date', '2026-12-28');
    set('Assigned researcher', 'r-patel');
    await save();
    expect(saved).toEqual([{ dueDate: '2026-12-28', researcherId: 'r-patel' }]);
  });

  it('closes without saving when nothing changed', async () => {
    const { save, saved, cancelledTimes } = await openRow(coordinator);
    await save();
    expect(saved).toEqual([]);
    expect(cancelledTimes()).toBe(1);
  });

  it('shows the error next to the field and does not save', async () => {
    const { set, save, saved, control, row } = await openRow(coordinator);
    set('Due date', '2026-11-01');
    await save();
    expect(saved).toEqual([]);
    expect(control('Due date')?.getAttribute('aria-invalid')).toBe('true');
    expect(row.textContent).toContain('Due date cannot be before 2026-12-01');
  });

  it('checks rules that involve two fields', async () => {
    const { set, save, saved, control } = await openRow(coordinator);
    set('Assigned researcher', '');
    await save();
    expect(saved).toEqual([]);
    expect(control('Assigned researcher')?.getAttribute('aria-invalid')).toBe('true');

    set('Status', 'Pending');
    await save();
    expect(saved).toEqual([{ researcherId: null, status: 'Pending' }]);
  });

  it('lets a researcher change only the status, without completing the order', async () => {
    const { control } = await openRow(researcher);
    expect(control('Due date')).toBeNull();
    expect(control('Assigned researcher')).toBeNull();
    const options = [...(control('Status') as HTMLSelectElement).options].map(({ value }) => value);
    expect(options).toEqual(['Pending', 'In progress', 'Under review']);
  });
});
