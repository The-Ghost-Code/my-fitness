const { test, expect } = require('@playwright/test');

const app = '/my-fitness/';
const key = 'miletracker-v1';
const stored = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const backup = value => ({
  name: 'fixture.json',
  mimeType: 'application/json',
  buffer: Buffer.from(JSON.stringify(value))
});

test('logs runs, water, workouts and weight and retains them after reload', async ({ page }) => {
  await page.goto(app);
  for (const miles of ['0.25', '1.5']) {
    await page.locator('#miles').fill(miles);
    await page.locator('#runForm button').click();
  }
  await expect(page.locator('#total')).toHaveText('1.75');
  await page.getByRole('button', { name: 'Water', exact: true }).click();
  for (const amount of [8, 12, 16]) await page.locator(`[data-oz="${amount}"]`).click();
  await expect(page.locator('#waterCups')).toHaveText('4.5 cups of water');
  await page.getByRole('button', { name: 'Workouts', exact: true }).click();
  await page.locator('#minutes').fill('20');
  await page.locator('#workoutForm button').click();
  await page.getByRole('button', { name: 'Weight', exact: true }).click();
  await page.locator('#pounds').fill('165.5');
  await page.locator('#weightForm button').click();
  await page.reload();
  await expect(page.locator('#total')).toHaveText('1.75');
  expect(await stored(page)).toMatchObject({
    runs: [{ miles: 0.25 }, { miles: 1.5 }],
    water: [{ oz: 8 }, { oz: 12 }, { oz: 16 }],
    workouts: [{ minutes: 20 }],
    weights: [{ lb: 165.5 }]
  });
});

test('restores a legacy backup and leaves history intact when nested data is invalid', async ({ page }) => {
  await page.goto(app);
  page.on('dialog', dialog => dialog.accept());
  const legacy = { runs: [{ id: 'old-run', date: '2025-12-31', miles: 2.1 }], goals: { '2025-12': 20 } };
  await page.locator('#file').setInputFiles(backup(legacy));
  await expect(page.locator('#status')).toHaveText('Backup restored.');
  expect(await stored(page)).toMatchObject({ ...legacy, schemaVersion: 1, routines: [] });
  for (const malformed of [
    { ...legacy, schedule: {} },
    { ...legacy, runs: [{ id: 'bad', date: '2025-02-30', miles: 4 }] },
    { ...legacy, workouts: [{ id: 'bad', date: '2025-02-28', type: 'Strength', minutes: 1, results: {} }] },
    { ...legacy, schemaVersion: 42 }
  ]) {
    await page.locator('#file').setInputFiles(backup(malformed));
    await expect(page.locator('#status')).toContainText('invalid or uses an unsupported version');
    expect(await stored(page)).toMatchObject(legacy);
  }
});

test('retains unreadable local data until a valid backup is confirmed', async ({ page }) => {
  await page.goto(app);
  await page.evaluate(key => localStorage.setItem(key, '{broken'), key);
  await page.reload();
  await expect(page.locator('#status')).toContainText('Saved data could not be opened');
  await expect(page.locator('#tabs')).toBeHidden();
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe('{broken');
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#file').setInputFiles(backup({ runs: [], goals: {} }));
  await expect(page.locator('#tabs')).toBeVisible();
  expect(await stored(page)).toMatchObject({ runs: [], goals: {}, schemaVersion: 1 });
});

test('resumes a circuit, keeps actual sets, and only transfers running mileage', async ({ page }) => {
  await page.goto(app);
  await page.getByRole('button', { name: 'Workouts', exact: true }).click();
  await page.locator('#newRoutine').click();
  await page.locator('#routineName').fill('Run and walk');
  await page.locator('#rounds').fill('2');
  for (const exercise of ['Run a lap', 'Sprint', 'Walk', 'Farmer’s carry']) {
    await page.locator('.library-row').filter({ has: page.getByText(exercise, { exact: true }) })
      .getByRole('button', { name: '+ Add' }).click();
  }
  await page.locator('#saveRoutine').click();
  await page.locator('#savedRoutines').getByRole('button', { name: 'Start', exact: true }).click();
  const cards = page.locator('#sessionItems .exercise-card');
  await cards.first().getByLabel('Actual amount').fill('0.5');
  await cards.first().getByRole('button', { name: '+ Complete set' }).click();
  await expect(page.locator('#sessionProgress')).toHaveText('1 / 8 sets or rounds completed');
  await page.reload();
  await page.getByRole('button', { name: 'Workouts', exact: true }).click();
  await expect(page.locator('#sessionProgress')).toHaveText('1 / 8 sets or rounds completed');
  for (const index of [1, 2, 3]) await cards.nth(index).getByRole('button', { name: '+ Complete set' }).click();
  await page.locator('#restSkip').click();
  await expect(page.locator('#restClock')).toHaveText('Ready');
  page.on('dialog', dialog => dialog.accept());
  await page.locator('#finishRoutine').click();
  await expect(page.locator('#activeSession')).toBeHidden();
  await expect(page.locator('#records')).toContainText('Best set: 0.5 mi');
  await expect(page.locator('#workoutHistory')).toContainText('Session details');
  const state = await stored(page);
  expect(state.workouts).toHaveLength(1);
  expect(state.workouts[0].results[0]).toEqual([{ amount: 0.5, weight: 0 }]);
  expect(state.routines[0].items[0].amount).toBe(0.25);
  expect(state.runs).toHaveLength(1);
  expect(state.runs[0].miles).toBeCloseTo(0.5 + 100 / 1609.344, 8);
});

test('remembers the local username and logs offline on the Pages-style URL', async ({ page, context }) => {
  await page.goto(app);
  await page.locator('#profileLink').click();
  await page.getByLabel('Username', { exact: true }).fill('River');
  await page.getByRole('button', { name: 'Save username' }).click();
  await expect(page.locator('#profileStatus')).toHaveText('Username saved on this device.');
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#profileLink')).toHaveText('River');
  await page.getByRole('button', { name: 'Water', exact: true }).click();
  await page.locator('[data-oz="8"]').click();
  await page.reload();
  expect(await stored(page)).toMatchObject({ water: [{ oz: 8 }] });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

test('activates an updated cache after closing the old page and keeps saved data', async ({ page, context, request, browserName }) => {
  test.skip(browserName !== 'chromium', 'The upgrade fixture has one shared release switch.');
  await page.goto('/upgrade/');
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await page.locator('#miles').fill('0.25');
  await page.locator('#runForm button').click();
  expect((await request.post('/upgrade/release')).ok()).toBe(true);
  await page.evaluate(async () => (await navigator.serviceWorker.ready).update());
  await expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.ready).waiting)).toBe(true);
  await page.close();
  const next = await context.newPage();
  await next.goto('/upgrade/');
  await expect.poll(() => next.evaluate(async () => {
    const keys = (await caches.keys()).filter(key => key.includes('/upgrade/:'));
    return keys.map(key => key.split(':').at(-1));
  })).toEqual(['v6-test']);
  await context.setOffline(true);
  await next.reload();
  await expect(next.locator('#total')).toHaveText('0.25');
});
