export type PageItem = number | 'gap-start' | 'gap-end';

/** First page, last page and three pages around the current one, with gaps in between. */
export function pageItems(page: number, pageCount: number): PageItem[] {
  const start = Math.max(1, Math.min(page - 1, pageCount - 2));
  const end = Math.min(pageCount, start + 2);
  const items: PageItem[] = [];

  if (start > 1) items.push(1);
  // A gap that would hide a single page shows that page instead.
  if (start === 3) items.push(2);
  else if (start > 3) items.push('gap-start');

  for (let current = start; current <= end; current++) items.push(current);

  if (end === pageCount - 2) items.push(pageCount - 1);
  else if (end < pageCount - 2) items.push('gap-end');
  if (end < pageCount) items.push(pageCount);

  return items;
}
