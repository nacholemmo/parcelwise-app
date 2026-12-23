import { User } from '../session/user.model';
import { canChange, editableFields } from './order-permissions';
import { buildOrder } from './order-testing';

const coordinator: User = { id: 'u-vance', name: 'M. Vance', role: 'coordinator' };
const researcher: User = { id: 'r-chen', name: 'S. Chen', role: 'researcher' };

const own = buildOrder({ researcherId: 'r-chen' });
const foreign = buildOrder({ researcherId: 'r-patel' });
const completed = buildOrder({ researcherId: 'r-chen', status: 'Completed' });

describe('order permissions', () => {
  it('lets a coordinator change any order, including a completed one', () => {
    expect(canChange(coordinator, foreign, { researcherId: 'r-chen' })).toBe(true);
    expect(canChange(coordinator, foreign, { status: 'Completed' })).toBe(true);
    expect(canChange(coordinator, completed, { status: 'In progress' })).toBe(true);
  });

  it('lets a researcher change status, notes and documents of their own open orders', () => {
    expect([...editableFields(researcher, own)]).toEqual(['status', 'notes', 'documents']);
    expect(canChange(researcher, own, { status: 'Under review', notes: 'Done' })).toBe(true);
  });

  it.each([
    ['reassign', own, { researcherId: 'r-patel' }],
    ['move the due date', own, { dueDate: '2027-01-10' }],
    ['mix allowed and forbidden fields', own, { notes: 'Hi', county: 'Lake' }],
    ['complete', own, { status: 'Completed' }],
    ['reopen a completed order', completed, { status: 'In progress' }],
    ['touch an order assigned to someone else', foreign, { notes: 'Hi' }],
  ] as const)('does not let a researcher %s', (_action, order, changes) => {
    expect(canChange(researcher, order, changes)).toBe(false);
  });
});
