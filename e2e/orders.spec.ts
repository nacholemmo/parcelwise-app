import { expect, Locator, Page, test } from '@playwright/test';

/** Two open orders of the dataset. Their due dates move with the calendar; the rest is fixed. */
const CHEN_ORDER = 'PW-2026-04191';
const PATEL_ORDER = 'PW-2026-04197';

// Each test gets a new browser context, so the changes saved by one never reach another.

function orderRow(page: Page, id: string): Locator {
  return page.getByRole('row').filter({ has: page.getByRole('rowheader', { name: id }) });
}

async function openList(page: Page, search: string): Promise<void> {
  await page.goto(`/orders?q=${search}`);
  await expect(orderRow(page, search)).toBeVisible();
}

async function changeSearchType(page: Page, id: string, searchType: string): Promise<void> {
  await page.getByRole('button', { name: `Edit ${id}` }).click();
  const row = orderRow(page, id);
  await row.getByLabel('Search type').selectOption(searchType);
  await row.getByRole('button', { name: 'Save' }).click();
}

function searchTypeCell(page: Page, id: string, searchType: string): Locator {
  return orderRow(page, id).getByRole('cell', { name: searchType, exact: true });
}

test('filters live in the URL and survive a reload', async ({ page }) => {
  await page.goto('/orders');
  await page.getByLabel('State').selectOption('IL');
  await page.getByLabel('Status').selectOption('Completed');
  await page.getByRole('button', { name: 'Due date' }).click();
  await page.getByRole('button', { name: 'Page 2' }).click();
  await expect(page).toHaveURL('/orders?state=IL&status=Completed&sort=dueDate&page=2');

  const results = page.getByRole('status').filter({ hasText: 'Showing 26–50 of' });
  const summary = await results.innerText();
  const firstOrder = await page.getByRole('rowheader').first().innerText();

  await page.reload();
  await expect(results).toHaveText(summary);
  await expect(page.getByRole('rowheader').first()).toHaveText(firstOrder);
  await expect(page.getByLabel('State')).toHaveValue('IL');
  await expect(page.getByLabel('Status')).toHaveValue('Completed');
  await expect(page.getByRole('columnheader', { name: 'Due date' })).toHaveAttribute(
    'aria-sort',
    'ascending',
  );
});

test('an inline edit is saved and survives a reload', async ({ page }) => {
  await openList(page, CHEN_ORDER);
  await changeSearchType(page, CHEN_ORDER, 'Update');
  // The new value is on screen before the save ends. Reloading earlier would cancel it.
  await expect(page.getByText(`Saved ${CHEN_ORDER}`)).toBeAttached();

  await page.reload();
  await expect(searchTypeCell(page, CHEN_ORDER, 'Update')).toBeVisible();
});

test('a failed save restores the row and can be retried', async ({ page }) => {
  await openList(page, CHEN_ORDER);
  const failures = page.getByLabel('Failing requests');
  await page.getByRole('button', { name: 'Demo settings' }).click();
  await failures.selectOption('Saving changes');
  await page.keyboard.press('Escape');

  await changeSearchType(page, CHEN_ORDER, 'Update');
  await expect(searchTypeCell(page, CHEN_ORDER, 'Update')).toBeVisible();

  const alert = page.getByRole('alert');
  await expect(alert).toContainText(`Change to ${CHEN_ORDER} was not saved`);
  await expect(searchTypeCell(page, CHEN_ORDER, 'Full Search')).toBeVisible();

  await page.getByRole('button', { name: 'Demo settings' }).click();
  await failures.selectOption('None');
  await page.keyboard.press('Escape');
  await alert.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByText(`Saved ${CHEN_ORDER}`)).toBeAttached();
  await expect(searchTypeCell(page, CHEN_ORDER, 'Update')).toBeVisible();
  await expect(alert).toBeHidden();
});

test('a researcher can only change the allowed fields of their own orders', async ({ page }) => {
  await openList(page, PATEL_ORDER);
  await expect(page.getByRole('button', { name: `Edit ${PATEL_ORDER}` })).toBeVisible();
  await page.getByLabel('Signed in as').selectOption('S. Chen · Researcher');
  await expect(page.getByRole('button', { name: `Edit ${PATEL_ORDER}` })).toBeHidden();
  await expect(page.getByRole('checkbox')).toHaveCount(0);

  await page.getByRole('link', { name: PATEL_ORDER }).click();
  await expect(page.getByText('Read only')).toBeVisible();
  await expect(page.getByLabel('Status')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeHidden();

  await page.goto(`/orders/${CHEN_ORDER}`);
  await expect(page.getByLabel('County')).toBeDisabled();
  await expect(page.getByLabel('Status').getByRole('option')).toHaveText([
    'Pending',
    'In progress',
    'Under review',
  ]);
  await page.getByLabel('Status').selectOption('Under review');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('All changes saved')).toBeVisible();
});
