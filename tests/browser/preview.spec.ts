import { test, expect, Page } from '@playwright/test';

const rows = (page: Page) => page.locator('tbody tr[data-row-position]');
async function open(page: Page, query = '') {
  await page.goto('/?' + query);
  await expect(
    page.getByRole('button', { name: /^All \(\d+\)$/ })
  ).toBeVisible();
  await expect(rows(page).first()).toBeVisible();
}
async function submit(page: Page) {
  await page.getByRole('button', { name: 'Upload', exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => (window as any).submitted))
    .not.toBeNull();
  return page.evaluate(() => (window as any).submitted);
}
async function scrollToEnd(page: Page) {
  await page.locator('.hello-csv-table-scroll').evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(
    page.getByRole('button', { name: /row 5000 Invoice INV-05000/ })
  ).toBeAttached();
}

for (const count of [500, 600, 1000, 3000, 5000]) {
  test(`${count} rows stay bounded in DOM and submit completely`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await open(page, `rows=${count}`);
    expect(await rows(page).count()).toBeLessThan(50);
    await page.locator('.hello-csv-table-scroll').evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    await expect(
      page.getByRole('button', {
        name: `row ${count} Invoice INV-${String(count).padStart(5, '0')}`,
        exact: true,
      })
    ).toBeAttached();
    const data = await submit(page);
    expect(data).toHaveLength(count);
    expect(data[0].invoice).toBe('INV-00001');
    expect(data.map((row: { invoice: string }) => row.invoice)).toEqual(
      Array.from(
        { length: count },
        (_, index) => `INV-${String(index + 1).padStart(5, '0')}`
      )
    );
    expect(data.map((row: { amount: number }) => row.amount)).toEqual(
      Array.from({ length: count }, (_, index) => index + 1)
    );
    expect(errors).toEqual([]);
  });
}

test('editing the last row after sorting and filtering updates the source record only', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('button', { name: 'Invoice *', exact: true }).click();
  await page.getByRole('button', { name: 'Invoice *', exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Search', exact: true })
    .fill('INV-05000');
  const cell = page.getByRole('button', {
    name: 'row 5000 Invoice INV-05000',
    exact: true,
  });
  await cell.dblclick();
  await page
    .getByRole('textbox', { name: "edit row 5000's Invoice" })
    .fill('CHANGED');
  await page.getByRole('textbox', { name: 'Search', exact: true }).click();
  const data = await submit(page);
  expect(data).toHaveLength(5000);
  expect(data[4999].invoice).toBe('CHANGED');
  expect(data[0].invoice).toBe('INV-00001');
});

test('active edit survives virtualization and global validation still blocks upload', async ({
  page,
}) => {
  await open(page, 'preventErrors');
  await page
    .getByRole('button', { name: 'row 1 Invoice INV-00001', exact: true })
    .dblclick();
  const input = page.getByRole('textbox', { name: "edit row 1's Invoice" });
  await input.fill('INV-05000');
  await scrollToEnd(page);
  await expect(input).toBeAttached();
  await page.getByRole('textbox', { name: 'Search', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Upload', exact: true })
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: /^Invalid \(1\)$/ })
  ).toBeVisible();
});

test('select all deletes every filtered row and export includes rows outside the viewport', async ({
  page,
}) => {
  await open(page, 'invalid');
  await page.getByRole('button', { name: /^Invalid \(1000\)$/ }).click();
  const downloadPromise = page.waitForEvent('download');
  await page
    .getByRole('button', { name: 'Download this sheet', exact: true })
    .click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  let csv = '';
  for await (const chunk of stream!) csv += chunk;
  expect(csv.trim().split(/\r?\n/)).toHaveLength(1001);
  await page.getByRole('checkbox', { name: 'All', exact: true }).check();
  await page.getByRole('button', { name: 'Remove rows', exact: true }).click();
  await expect(
    page.getByText('Are you sure you want to remove 1000 rows?')
  ).toBeVisible();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await page.getByRole('button', { name: /^All \(4000\)$/ }).click();
  const data = await submit(page);
  expect(data).toHaveLength(4000);
  expect(data.every((row: any) => row.amount > 0)).toBe(true);
});

test('read-only and calculated fields stay protected; editable numbers recalculate', async ({
  page,
}) => {
  await open(page, 'rows=500');
  const locked = page.getByRole('button', {
    name: 'row 1 Locked unchanged',
    exact: true,
  });
  await locked.dispatchEvent('click', { detail: 2 });
  await expect(
    page.getByRole('textbox', { name: "edit row 1's Locked" })
  ).toHaveCount(0);
  const calculated = page.getByRole('button', {
    name: 'row 1 Double 2',
    exact: true,
  });
  await calculated.press('Enter');
  await expect(
    page.getByRole('textbox', { name: "edit row 1's Double" })
  ).toHaveCount(0);
  await page
    .getByRole('button', { name: 'row 1 Amount 1', exact: true })
    .press('Enter');
  await page
    .getByRole('spinbutton', { name: "edit row 1's Amount" })
    .fill('12');
  await page.getByRole('textbox', { name: 'Search', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'row 1 Double 24', exact: true })
  ).toBeAttached();
  const data = await submit(page);
  expect(data[0]).toMatchObject({
    amount: 12,
    double: 24,
    locked: 'unchanged',
  });
});

test('keyboard navigation reaches the final row and duplicate values keep separate identities', async ({
  page,
}) => {
  await open(page, 'duplicates');
  const first = page.getByRole('button', {
    name: 'row 1 Invoice duplicate',
    exact: true,
  });
  await first.focus();
  await first.press('Control+End');
  await expect(
    page.locator('[data-row-position="4999"] [data-column-position="23"]')
  ).toBeFocused();
  const finalCell = page.locator(
    '[data-row-position="4999"] [data-column-position="23"]'
  );
  await expect
    .poll(() =>
      finalCell.evaluate((cell) => {
        const viewport = cell
          .closest('.hello-csv-table-scroll')!
          .getBoundingClientRect();
        const bounds = cell.getBoundingClientRect();
        return (
          bounds.left >= viewport.left &&
          bounds.right <= viewport.right &&
          bounds.top >= viewport.top &&
          bounds.bottom <= viewport.bottom
        );
      })
    )
    .toBe(true);
  await page
    .getByRole('textbox', { name: 'Search', exact: true })
    .fill('duplicate');
  await page
    .getByRole('button', { name: 'row 2 Invoice duplicate', exact: true })
    .dblclick();
  await page
    .getByRole('textbox', { name: "edit row 2's Invoice" })
    .fill('SECOND');
  await page.getByRole('textbox', { name: 'Search', exact: true }).click();
  const data = await submit(page);
  expect(data[0].invoice).toBe('duplicate');
  expect(data[1].invoice).toBe('SECOND');
});

for (const runtime of ['react-render', 'preact', 'bundled']) {
  test(`${runtime} supports virtualized full-data imports`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await open(page, `runtime=${runtime}`);
    await scrollToEnd(page);
    expect(await rows(page).count()).toBeLessThan(50);
    expect(await submit(page)).toHaveLength(5000);
    expect(errors).toEqual([]);
  });
}

test('mapping failure waits for an explicit retry instead of retrying on mount', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?preparationError&rows=500');
  await expect(page.getByRole('alert')).toContainText('Something went wrong');
  await expect
    .poll(() => page.evaluate(() => (window as any).preparationAttempts))
    .toBe(1);
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => (window as any).preparationAttempts)).toBe(
    1
  );
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'All (500)', exact: true })
  ).toBeVisible();
  expect(await page.evaluate(() => (window as any).preparationAttempts)).toBe(
    2
  );
  expect(await submit(page)).toHaveLength(500);
  expect(errors).toEqual([]);
});

test('manual mapping still opens the editable preview after confirmation', async ({
  page,
}) => {
  await page.goto('/?mapping&rows=500');
  await expect(
    page.getByRole('button', { name: 'Confirm', exact: true })
  ).toBeEnabled();
  await expect(page.locator('.hello-csv-data-table')).toHaveCount(0);
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'All (500)', exact: true })
  ).toBeVisible();
  expect(await submit(page)).toHaveLength(500);
});

test('measured custom row heights keep the final row reachable', async ({
  page,
}) => {
  await open(page, 'tallRows');
  await scrollToEnd(page);
  expect(await rows(page).count()).toBeLessThan(50);
  expect(await submit(page)).toHaveLength(5000);
});

test('enum editing and empty search keep the complete underlying data', async ({
  page,
}) => {
  await open(page, 'rows=500');
  await page
    .getByRole('button', { name: 'row 1 Currency Polish zloty', exact: true })
    .press('Enter');
  const editor = page.getByRole('combobox', { name: "edit row 1's Currency" });
  await expect(editor).toBeFocused();
  await editor.fill('Euro');
  await page.getByRole('option', { name: 'Euro', exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Search', exact: true })
    .fill('no matching invoice');
  await expect(rows(page)).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Download this sheet', exact: true })
  ).toBeDisabled();
  const data = await submit(page);
  expect(data).toHaveLength(500);
  expect(data[0].currency).toBe('EUR');
  expect(data[1].currency).toBe('PLN');
});

test('reference editing preserves cross-sheet validation and source identity', async ({
  page,
}) => {
  await open(page, 'rows=500&references');
  await page
    .getByRole('button', { name: 'row 1 Country PL', exact: true })
    .press('Enter');
  const editor = page.getByRole('combobox', { name: "edit row 1's Country" });
  await expect(editor).toBeFocused();
  await editor.fill('DE');
  await page.getByRole('option', { name: 'DE', exact: true }).click();
  const data = await submit(page);
  expect(data).toHaveLength(500);
  expect(data[0].country).toBe('DE');
  expect(data[1].country).toBe('DE');
});

test('host rerenders never repeat or overlap automatic mapping and do not retry failures', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?rerenderMapping&preparationError&rows=500');
  await expect(page.getByRole('alert')).toBeVisible();
  await page.evaluate(() => (window as any).rerenderHost());
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => (window as any).preparationAttempts)).toBe(
    1
  );
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'All (500)', exact: true })
  ).toBeVisible();
  expect(await page.evaluate(() => (window as any).preparationAttempts)).toBe(
    2
  );
  expect(await submit(page)).toHaveLength(500);
  expect(errors).toEqual([]);
});

test('host rerenders during suggestions parse the supplied file only once', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page, 'rerenderUpload&rows=500');
  await page.evaluate(() => (window as any).rerenderHost());
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => (window as any).suggestionAttempts)).toBe(1);
  expect(await page.evaluate(() => (window as any).preparationAttempts)).toBe(
    1
  );
  expect(await submit(page)).toHaveLength(500);
  expect(errors).toEqual([]);
});

test('host theme variables apply to rendered controls inside the importer', async ({
  page,
}) => {
  await open(page, 'rows=500');
  await page
    .getByRole('group', { name: 'Hello CSV', exact: true })
    .evaluate((element) => {
      (element as HTMLElement).style.setProperty(
        '--hello-csv-color-primary',
        '#123456'
      );
    });
  await expect(
    page.getByRole('button', { name: 'Upload', exact: true })
  ).toHaveCSS('background-color', 'rgb(18, 52, 86)');
});
