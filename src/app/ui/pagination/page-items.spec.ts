import { pageItems } from './page-items';

describe('pageItems', () => {
  it.each([
    [1, 0, []],
    [1, 1, [1]],
    [2, 3, [1, 2, 3]],
    [1, 15, [1, 2, 3, 'gap-end', 15]],
    [4, 15, [1, 2, 3, 4, 5, 'gap-end', 15]],
    [8, 15, [1, 'gap-start', 7, 8, 9, 'gap-end', 15]],
    [15, 15, [1, 'gap-start', 13, 14, 15]],
  ])('page %i of %i', (page, pageCount, expected) => {
    expect(pageItems(page, pageCount)).toEqual(expected);
  });
});
