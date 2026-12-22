import { addDays, daysBetween, isIsoDate, isOverdue, toIsoDate } from './order-dates';

describe('order dates', () => {
  it('formats the local calendar day, even late at night', () => {
    expect(toIsoDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(toIsoDate(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05');
  });

  it('adds days across months, years and leap days', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('counts days between dates', () => {
    expect(daysBetween('2026-12-20', '2026-12-22')).toBe(2);
    expect(daysBetween('2026-12-22', '2026-12-20')).toBe(-2);
  });
});

describe('isIsoDate', () => {
  it.each([
    ['2028-02-29', true],
    ['2026-02-29', false],
    ['2026-02-30', false],
    ['2026-13-01', false],
    ['2026-1-5', false],
    ['', false],
  ])('%s: %s', (value, expected) => {
    expect(isIsoDate(value)).toBe(expected);
  });
});

describe('isOverdue', () => {
  const today = '2026-12-22';

  it.each([
    ['In progress', '2026-12-21', true],
    ['In progress', '2026-12-22', false],
    ['Pending', '2026-12-23', false],
    ['Completed', '2026-12-01', false],
  ] as const)('%s due %s: %s', (status, dueDate, expected) => {
    expect(isOverdue({ status, dueDate }, today)).toBe(expected);
  });
});
