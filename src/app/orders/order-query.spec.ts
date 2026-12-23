import { filterRows, NO_FILTERS, OrderRow, sortRows } from './order-query';
import { buildOrder } from './order-testing';

function buildRow(id: string, overrides: Partial<OrderRow> = {}): OrderRow {
  return { ...buildOrder({ id }), researcherName: 'S. Chen', overdue: false, ...overrides };
}
const ids = (rows: OrderRow[]) => rows.map(({ id }) => id);

describe('filterRows', () => {
  const rows = [
    buildRow('PW-1', { county: 'Cook', state: 'IL', parcelId: '14-21', overdue: true }),
    buildRow('PW-2', { county: 'Wake', state: 'NC', parcelId: '1799', status: 'Completed' }),
    buildRow('PW-3', { county: 'Mecklenburg', state: 'NC', parcelId: '055', researcherId: null }),
  ];

  it.each([
    ['nothing', {}, ['PW-1', 'PW-2', 'PW-3']],
    ['the order number', { search: 'pw-2' }, ['PW-2']],
    ['the county, ignoring case and spaces', { search: ' COOK ' }, ['PW-1']],
    ['the parcel', { search: '055' }, ['PW-3']],
    ['the state', { state: 'NC' }, ['PW-2', 'PW-3']],
    ['no researcher', { researcherId: 'unassigned' }, ['PW-3']],
    ['overdue', { status: 'Overdue' }, ['PW-1']],
    ['a status, overdue or not', { status: 'In progress' }, ['PW-1', 'PW-3']],
    ['several filters together', { state: 'NC', status: 'Completed' }, ['PW-2']],
  ] as const)('filters by %s', (_name, filters, expected) => {
    expect(ids(filterRows(rows, { ...NO_FILTERS, ...filters }))).toEqual(expected);
  });
});

describe('sortRows', () => {
  const rows = [
    buildRow('PW-1', { status: 'Completed', dueDate: '2026-12-01' }),
    buildRow('PW-2', { status: 'Under review', dueDate: '2026-12-20' }),
    buildRow('PW-3', { status: 'Pending', dueDate: '2026-12-10' }),
    buildRow('PW-4', { status: 'Completed', dueDate: '2026-12-05' }),
  ];

  it('defaults to open orders by urgency, then the latest completed ones', () => {
    expect(ids(sortRows(rows, null))).toEqual(['PW-3', 'PW-2', 'PW-4', 'PW-1']);
  });

  it('sorts statuses by workflow and breaks ties by order number', () => {
    const sort = { field: 'status', descending: false } as const;
    expect(ids(sortRows(rows, sort))).toEqual(['PW-3', 'PW-2', 'PW-1', 'PW-4']);
    expect(ids(sortRows(rows, { ...sort, descending: true }))).toEqual([
      'PW-1',
      'PW-4',
      'PW-2',
      'PW-3',
    ]);
  });

  it('does not change the original list', () => {
    sortRows(rows, { field: 'dueDate', descending: true });
    expect(ids(rows)).toEqual(['PW-1', 'PW-2', 'PW-3', 'PW-4']);
  });
});
