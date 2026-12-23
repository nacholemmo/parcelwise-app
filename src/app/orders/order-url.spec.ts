import { convertToParamMap } from '@angular/router';
import { NO_FILTERS, OrderQuery } from './order-query';
import { readOrderQuery, writeOrderQuery } from './order-url';

const defaults: OrderQuery = { filters: NO_FILTERS, sort: null, page: 1 };

describe('order URL', () => {
  it('keeps the URL clean for the default query', () => {
    expect(writeOrderQuery(defaults)).toEqual({});
    expect(readOrderQuery(convertToParamMap({}))).toEqual(defaults);
  });

  it('restores the same query it wrote', () => {
    const query: OrderQuery = {
      filters: {
        search: 'cook',
        state: 'IL',
        searchType: 'Lien & Judgment',
        researcherId: 'unassigned',
        status: 'Overdue',
      },
      sort: { field: 'dueDate', descending: true },
      page: 3,
    };
    const params = writeOrderQuery(query);
    expect(params).toMatchObject({ sort: '-dueDate', page: 3 });
    expect(readOrderQuery(convertToParamMap(params))).toEqual(query);
  });

  it.each([
    { status: 'Lost' },
    { type: 'Everything' },
    { sort: 'password' },
    { sort: '-' },
    { page: '-2' },
    { page: '1.5' },
    { page: 'last' },
  ])('ignores the invalid value %o', (params) => {
    expect(readOrderQuery(convertToParamMap(params))).toEqual(defaults);
  });
});
