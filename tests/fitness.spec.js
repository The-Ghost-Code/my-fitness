const { test, expect } = require('@playwright/test');
const { readFile } = require('node:fs/promises');

const app = '/my-fitness/';
const key = 'miletracker-v1';
const stored = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const backup = value => ({
  name: 'fixture.json',
  mimeType: 'application/json',
  buffer: Buffer.from(JSON.stringify(value))
});

async function openApp(page, path = app) {
  await page.goto(path);
  await page.getByRole('button', { name: 'Continue without a username' }).click();
}

test('logs runs, water, workouts and weight and retains them after reload', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Running', exact: true }).click();
  for (const miles of ['0.25', '1.5']) {
    await page.locator('#miles').fill(miles);
    await page.locator('#runForm button').click();
  }
  await expect(page.locator('#total')).toHaveText('1.75');
  await page.getByRole('button', { name: 'Water', exact: true }).click();
  for (const amount of [8, 12, 16]) await page.locator(`[data-oz="${amount}"]`).click();
  await expect(page.locator('#waterCups')).toHaveText('4.5 cups of fluid');
  await page.getByRole('button', { name: 'Workouts', exact: true }).click();
  await page.locator('#minutes').fill('20');
  await page.locator('#workoutForm button').click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Weight', exact: true }).click();
  await page.locator('#pounds').fill('165.5');
  await page.locator('#weightForm button').click();
  await page.reload();
  await page.getByRole('button', { name: 'Running', exact: true }).click();
  await expect(page.locator('#total')).toHaveText('1.75');
  expect(await stored(page)).toMatchObject({
    runs: [{ miles: 0.25 }, { miles: 1.5 }],
    water: [{ oz: 8 }, { oz: 12 }, { oz: 16 }],
    workouts: [{ minutes: 20 }],
    weights: [{ lb: 165.5 }]
  });
});

test('keeps all main destinations in view and makes room for controls at the bottom', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openApp(page);
  const nav = page.getByRole('navigation', { name: 'Tracker navigation' });
  const screens = [
    ['Water', 'Water'], ['Supplements', 'Supplements'], ['Workouts', 'Workouts'],
    ['Calendar', 'Calendar'], ['Routines', 'Routines'], ['Running', 'Running progress']
  ];
  await expect(nav.getByRole('button')).toHaveCount(screens.length);
  await expect(nav.locator('.icon-running')).toHaveCSS('background-image', /linear-gradient/);
  for (const [label, heading] of screens) {
    const destination = nav.getByRole('button', { name: label, exact: true });
    await expect(destination).toBeInViewport({ ratio: 1 });
    await destination.click();
    await expect(destination).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const goal = await page.locator('#annualForm button').boundingBox();
  const bar = await nav.boundingBox();
  expect(goal.y + goal.height).toBeLessThan(bar.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  await page.setViewportSize({ width: 900, height: 700 });
  const tabPositions = await Promise.all((await nav.getByRole('button').all()).map(button => button.boundingBox()));
  expect(new Set(tabPositions.map(position => position.y)).size).toBe(1);
});

test('changes the app theme immediately and remembers it when reopened offline', async ({ page, context }) => {
  await openApp(page);
  await page.locator('[data-oz="8"]').click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const root = page.locator('html');
  const picker = page.getByRole('group', { name: 'Color theme' });
  await expect(picker.getByRole('radio', { name: 'Teal' })).toBeChecked();
  for (const [name, theme, canvas] of [
    ['Ocean', 'ocean', '#edf5ff'], ['Plum', 'plum', '#f9eff8'], ['Dark', 'dark', '#111823']
  ]) {
    await picker.getByText(name, { exact: true }).click();
    await expect(root).toHaveAttribute('data-theme', theme);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', canvas);
  }
  await expect(root).toHaveCSS('color-scheme', 'dark');
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('#waterTotal')).toHaveText('8 / 64 oz');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(picker.getByRole('radio', { name: 'Dark' })).toBeChecked();
  await picker.getByText('Teal', { exact: true }).click();
  await expect(root).toHaveAttribute('data-theme', 'teal');
});

test('restores a legacy backup and leaves history intact when nested data is invalid', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  page.on('dialog', dialog => dialog.accept());
  const legacy = { runs: [{ id: 'old-run', date: '2025-12-31', miles: 2.1 }], goals: { '2025-12': 20 } };
  await page.locator('#file').setInputFiles(backup(legacy));
  await expect(page.locator('#status')).toHaveText('Backup restored.');
  expect(await stored(page)).toMatchObject({
    ...legacy, schemaVersion: 5, routines: [], supplementShortcuts: [], supplementLog: [], proteinLog: []
  });
  const versionOne = { ...legacy, schemaVersion: 1, workouts: [
    { id: 'old-workout', date: '2025-12-31', type: 'Cycling', minutes: 18 }
  ] };
  await page.locator('#file').setInputFiles(backup(versionOne));
  await expect.poll(async () => (await stored(page)).workouts).toEqual(versionOne.workouts);
  for (const malformed of [
    { ...legacy, schedule: {} },
    { ...legacy, runs: [{ id: 'bad', date: '2025-02-30', miles: 4 }] },
    { ...legacy, workouts: [{ id: 'bad', date: '2025-02-28', type: 'Strength', minutes: 1, results: {} }] },
    { ...legacy, schemaVersion: 42 },
    { ...legacy, waterReminders: { noDrinks: '25:00' } },
    { ...legacy, water: [{ id: 'bad-drink', date: '2025-02-28', oz: 8, kind: 'unknown' }] },
    { ...legacy, supplementLog: [{ id: 'bad-dose', shortcutId: 'blend', date: '2025-02-28', time: '25:00', name: 'Blend', serving: '' }] }
  ]) {
    await page.locator('#file').setInputFiles(backup(malformed));
    await expect(page.locator('#status')).toContainText('invalid or uses an unsupported version');
    expect(await stored(page)).toMatchObject(legacy);
  }
});

test('retains unreadable local data until a valid backup is confirmed', async ({ page }) => {
  await openApp(page);
  await page.evaluate(key => localStorage.setItem(key, '{broken'), key);
  await page.reload();
  await expect(page.locator('#status')).toContainText('Saved data could not be opened');
  await expect(page.locator('#tabs')).toBeHidden();
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe('{broken');
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#file').setInputFiles(backup({ runs: [], goals: {} }));
  await expect(page.locator('#tabs')).toBeVisible();
  expect(await stored(page)).toMatchObject({ runs: [], goals: {}, schemaVersion: 5 });
});

test('resumes a circuit, keeps actual sets, and only transfers running mileage', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Routines', exact: true }).click();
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
  await expect(page.locator('#tabs')).toBeHidden();
  await page.getByLabel('Username', { exact: true }).fill('River');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Water', exact: true })).toBeVisible();
  await expect(page.locator('#profileName')).toBeHidden();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.locator('#profileName')).toHaveText('Username: River');
  await page.getByRole('button', { name: 'Water', exact: true }).click();
  await page.locator('[data-oz="8"]').click();
  await page.reload();
  expect(await stored(page)).toMatchObject({ water: [{ oz: 8 }] });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
});

test('logs bike and run activities with actual time and counts running miles once', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Workouts', exact: true }).click();
  await page.getByRole('button', { name: 'Bike ride', exact: true }).click();
  await page.getByLabel('Minutes (optional)').fill('42');
  await page.getByLabel('Distance in miles (optional)').fill('8');
  await page.getByRole('button', { name: 'Log workout', exact: true }).click();
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await page.getByLabel('Minutes (optional)').fill('25');
  await page.getByLabel('Distance in miles (optional)').fill('2.5');
  await page.getByRole('button', { name: 'Log workout', exact: true }).click();
  const state = await stored(page);
  expect(state.workouts).toMatchObject([
    { type: 'Cycling', minutes: 42, distanceMiles: 8 },
    { type: 'Running', minutes: 25, distanceMiles: 2.5 }
  ]);
  expect(state.runs).toHaveLength(1);
  expect(state.runs[0]).toMatchObject({ id: state.workouts[1].runId, miles: 2.5 });
  await page.getByRole('button', { name: 'Calendar', exact: true }).click();
  await expect(page.locator('#scheduleList')).toContainText('Bike ride · 42 min · 8 mi');
  await expect(page.locator('#scheduleList')).toContainText('Running · 25 min · 2.5 mi');
  await page.getByRole('button', { name: 'Workouts', exact: true }).click();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: /Delete Running/ }).click();
  expect((await stored(page)).runs).toEqual([]);
});

test('saves a starter routine and moves a planned workout to completed', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Routines', exact: true }).click();
  await page.getByRole('button', { name: 'Use Bodyweight Basics' }).click();
  await page.getByLabel('Routine name').fill('My Bodyweight Circuit');
  await page.getByRole('button', { name: 'Save routine' }).click();
  await expect(page.locator('#savedRoutines')).toContainText('My Bodyweight Circuit');
  await page.getByRole('button', { name: 'Workouts', exact: true }).click();
  await page.getByRole('button', { name: 'Saved routines', exact: true }).click();
  await expect(page.locator('#workoutRoutines')).toContainText('My Bodyweight Circuit');
  await expect(page.locator('#activityPanel')).toBeHidden();
  await page.getByRole('button', { name: 'Routines', exact: true }).click();
  await page.getByRole('button', { name: 'Plan', exact: true }).click();
  await page.getByRole('button', { name: 'Plan routine' }).click();
  const plans = (await stored(page)).schedule;
  expect(plans).toHaveLength(1);
  await page.getByRole('button', { name: 'Plan routine' }).click();
  await expect(page.locator('#scheduleNotice')).toContainText('Already planned');
  await page.locator('#scheduleList').getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.locator('#activeSession')).toBeVisible();
  await page.locator('#activeSession').getByRole('button', { name: '+ Complete set' }).first().click();
  await page.reload();
  await page.getByRole('button', { name: 'Calendar', exact: true }).click();
  await page.locator('#scheduleList').getByRole('button', { name: 'Resume', exact: true }).click();
  await expect(page.locator('#sessionProgress')).toContainText('1 / 6');
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#finishRoutine').click();
  await page.getByRole('button', { name: 'Calendar', exact: true }).click();
  await expect(page.locator('#scheduleList')).toContainText('✓ Completed');
  await expect(page.locator('#scheduleList').getByRole('button', { name: 'Start' })).toHaveCount(0);
  expect((await stored(page)).workouts[0].scheduleId).toBe(plans[0].id);
});

test('starts, ends, restarts and expires a preset countdown across reload', async ({ page }) => {
  await page.clock.install();
  await openApp(page);
  await page.locator('#openTimer').click();
  const dialog = page.getByRole('dialog', { name: 'Quick timer' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: '1 min' }).click();
  await expect(page.locator('#timerClock')).toHaveText('1:00');
  await dialog.getByRole('button', { name: 'End' }).click();
  await expect(page.locator('#timerStatus')).toHaveText('Ended');
  await dialog.getByRole('button', { name: '10 sec' }).click();
  await page.clock.fastForward(4000);
  await expect(page.locator('#timerClock')).toHaveText(/0:0[56]/);
  await dialog.getByRole('button', { name: 'Restart' }).click();
  await expect(page.locator('#timerClock')).toHaveText('0:10');
  await page.reload();
  await page.locator('#openTimer').click();
  await expect(page.locator('#timerStatus')).toHaveText('Counting down');
  await page.clock.fastForward(11000);
  await expect(page.locator('#timerStatus')).toHaveText('Time’s up');
  await dialog.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.locator('#timerClock')).toHaveText('0:10');
});

test('starts an elapsed workout clock while the custom countdown remains independent', async ({ page }) => {
  await page.clock.install();
  await openApp(page);
  await page.getByRole('button', { name: 'Routines', exact: true }).click();
  await page.getByRole('button', { name: 'Use Bodyweight Basics' }).click();
  await page.getByRole('button', { name: 'Save routine' }).click();
  await page.locator('#savedRoutines').getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.locator('#sessionClock')).toHaveText(/^0:0[01]$/);
  await page.locator('#openTimer').click();
  const dialog = page.getByRole('dialog', { name: 'Quick timer' });
  await dialog.getByLabel('Minutes', { exact: true }).fill('2');
  await dialog.getByLabel('Seconds', { exact: true }).fill('15');
  await dialog.getByRole('button', { name: 'Start custom timer', exact: true }).click();
  await expect(page.locator('#timerClock')).toHaveText('2:15');
  await dialog.getByRole('button', { name: 'Close' }).click();
  await page.clock.fastForward(90000);
  await page.reload();
  await page.getByRole('button', { name: 'Workouts', exact: true }).click();
  await expect(page.locator('#sessionClock')).toHaveText(/^1:3[0-5]$/);
  await page.locator('#openTimer').click();
  await expect(page.locator('#timerClock')).toHaveText(/^0:4[0-5]$/);
  await dialog.getByRole('button', { name: 'Restart', exact: true }).click();
  await expect(page.locator('#timerClock')).toHaveText('2:15');
});

test('checks daily fluid reminders and counts typed drinks at their recorded volume', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 4, 10) });
  await openApp(page);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.locator('#noDrinksTime').fill('09:00');
  await page.locator('#goalCheckTime').fill('20:00');
  await page.getByRole('button', { name: 'Save reminders' }).click();
  await expect(page.locator('#waterReminderMessage')).toContainText('No drinks logged today');
  await page.getByRole('button', { name: 'Water', exact: true }).click();
  for (const [kind, oz] of [['coffee', 8], ['sparkling', 12], ['energy', 16]]) {
    await page.locator('#drinkType').selectOption(kind);
    await page.locator('#customOz').fill(String(oz));
    await page.getByRole('button', { name: 'Log drink' }).click();
  }
  await expect(page.locator('#waterTotal')).toHaveText('36 / 64 oz');
  await expect(page.locator('#waterOnly')).toContainText('12 fl oz');
  await expect(page.locator('#waterHistory')).toContainText('Energy drink');
  await expect(page.locator('#reminderBanner')).toBeHidden();
  await page.clock.setSystemTime(new Date(2026, 11, 4, 20, 5));
  await page.clock.fastForward(31000);
  await expect(page.locator('#waterReminderMessage')).toContainText('28 fl oz below');
  await page.locator('[data-oz="32"]').click();
  await expect(page.locator('#reminderBanner')).toBeHidden();
});

test('sets and edits a scheduled workout reminder and exports a calendar alarm', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 4, 18) });
  await openApp(page);
  await page.getByRole('button', { name: 'Routines', exact: true }).click();
  await page.getByRole('button', { name: 'Use Bodyweight Basics' }).click();
  await page.getByRole('button', { name: 'Save routine' }).click();
  await page.getByRole('button', { name: 'Plan', exact: true }).click();
  await page.locator('#scheduleReminder').fill('20:00');
  await page.getByRole('button', { name: 'Plan routine' }).click();
  await expect(page.locator('#reminderBanner')).toBeHidden();
  await page.getByRole('button', { name: 'Edit reminder' }).click();
  await page.locator('#workoutReminderTime').fill('17:45');
  await page.getByRole('button', { name: 'Save workout reminder' }).click();
  await expect(page.locator('#workoutReminderMessage')).toContainText('Bodyweight Basics');
  await page.getByRole('button', { name: 'Edit reminder' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download calendar alert' }).click();
  const file = await download;
  const contents = await readFile(await file.path(), 'utf8');
  expect(contents).toContain('DTSTART:20261204T174500\r\n');
  expect(contents).toContain('BEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:PT0S\r\n');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.locator('#scheduleList').getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.locator('#reminderBanner')).toBeHidden();
});

test('logs a blend with one tap and keeps its previous serving after editing or removal', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Supplements', exact: true }).click();
  await page.getByRole('button', { name: 'Add supplement', exact: true }).click();
  await page.getByLabel('Product name').fill('Amino blend');
  await page.getByLabel('Usual serving (optional)').fill('1 scoop');
  await page.getByRole('button', { name: 'Save shortcut' }).click();
  await page.getByRole('button', { name: /^Log Amino blend/ }).click();
  await expect(page.locator('#supplementHistory')).toContainText('Amino blend · 1 scoop');
  await page.getByText('Manage shortcuts', { exact: true }).click();
  await page.getByRole('button', { name: 'Edit Amino blend' }).click();
  await page.getByLabel('Usual serving (optional)').fill('½ scoop');
  await page.getByRole('button', { name: 'Save shortcut' }).click();
  await page.getByRole('button', { name: /^Log Amino blend/ }).click();
  await expect(page.locator('#supplementHistory')).toContainText('Amino blend · ½ scoop');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Remove shortcut for Amino blend' }).click();
  await expect(page.getByRole('button', { name: /^Log Amino blend/ })).toHaveCount(0);
  await expect(page.locator('#supplementHistory')).toContainText('Amino blend · 1 scoop');
  expect((await stored(page)).supplementLog.map(item => item.serving)).toEqual(['1 scoop', '½ scoop']);
});

test('adds several products, logs offline and undoes just the last entry', async ({ page, context }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Supplements', exact: true }).click();
  await page.getByText('Manage shortcuts', { exact: true }).click();
  await page.getByLabel('Add several products').fill('Creatine | 1 scoop\nMultivitamin\ncreatine | ¾ scoop');
  await page.getByRole('button', { name: 'Add shortcuts' }).click();
  await expect(page.locator('#supplementListNotice')).toHaveText('Added 2 shortcuts. Skipped 1 duplicate.');
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Supplements', exact: true }).click();
  await page.getByRole('button', { name: /^Log Creatine/ }).click();
  await page.getByRole('button', { name: 'Log Multivitamin', exact: true }).click();
  await page.getByRole('button', { name: 'Undo last log' }).click();
  const state = await stored(page);
  expect(state.supplementLog).toMatchObject([{ name: 'Creatine', serving: '1 scoop' }]);
  expect(state.supplementLog[0].date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(state.supplementLog[0].time).toMatch(/^\d{2}:\d{2}$/);
  expect(state.water).toEqual([]);
});

test('adds the product library without duplicating old names and adjusts only the selected day', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 4, 10) });
  await openApp(page);
  await page.getByRole('button', { name: 'Supplements', exact: true }).click();
  await page.getByText('Manage shortcuts', { exact: true }).click();
  await page.getByLabel('Add several products').fill('Orgain Creatine | my scoop');
  await page.getByRole('button', { name: 'Add shortcuts', exact: true }).click();
  await page.getByText('Product library and timing', { exact: true }).click();
  await page.getByRole('button', { name: 'Add listed products' }).click();
  expect((await stored(page)).supplementShortcuts).toHaveLength(10);
  await expect(page.getByRole('button', { name: 'Log H2TAB Molecular Hydrogen', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Log Zeal Naturals Electrolyte Powder Recovery Drink with BCAAs', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Log Orgain Creatine/ })).toHaveCount(1);
  const plus = page.getByRole('button', { name: /^Log Orgain Creatine/ });
  const minus = page.getByRole('button', { name: 'Remove one Orgain Creatine on this day' });
  await plus.click();
  await page.getByRole('button', { name: 'Previous supplement day' }).click();
  await expect(minus).toBeDisabled();
  await plus.click();
  await expect(page.locator('#supplementHistory')).toContainText('Time not recorded');
  await minus.click();
  await expect(minus).toBeDisabled();
  await page.getByRole('button', { name: 'Next supplement day' }).click();
  await expect(page.locator('#supplementHistory')).toContainText('my scoop');
  expect((await stored(page)).supplementLog).toMatchObject([{ date: '2026-12-04' }]);
});

test('tracks protein by day and handles daily supplement reminders and calendar export', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 4, 10) });
  await openApp(page);
  await page.getByRole('button', { name: 'Supplements', exact: true }).click();
  await page.getByRole('button', { name: 'Add supplement', exact: true }).click();
  await page.getByLabel('Product name').fill('Sample blend');
  await page.getByLabel('Daily reminder', { exact: true }).fill('09:00');
  await page.getByLabel('Second reminder (optional)', { exact: true }).fill('18:00');
  await page.getByRole('button', { name: 'Save shortcut' }).click();
  await expect(page.locator('#supplementReminderMessage')).toContainText('Sample blend');
  await page.getByRole('button', { name: 'Log Sample blend', exact: true }).click();
  await expect(page.locator('#reminderBanner')).toBeHidden();
  await page.clock.setSystemTime(new Date(2026, 11, 4, 18, 5));
  await page.clock.fastForward(11000);
  await expect(page.locator('#supplementReminderMessage')).toContainText('Sample blend');
  await page.getByText('Supplement reminders', { exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download daily calendar alerts' }).click();
  const file = await download;
  expect(await readFile(await file.path(), 'utf8')).toContain('RRULE:FREQ=DAILY');
  await page.getByLabel('Food or shake').fill('Shake');
  await page.getByLabel('Protein (g)', { exact: true }).fill('25');
  await page.getByRole('button', { name: 'Log protein', exact: true }).click();
  await expect(page.locator('#proteinTotal')).toHaveText('25 g');
  await page.getByRole('button', { name: 'Previous supplement day' }).click();
  await expect(page.locator('#proteinTotal')).toHaveText('0 g');
});

test('transfers history by backup while the receiving profile keeps its own username', async ({ page, browser }) => {
  await openApp(page);
  await page.locator('[data-oz="12"]').click();
  await page.getByRole('button', { name: 'Supplements', exact: true }).click();
  await page.getByRole('button', { name: 'Add supplement', exact: true }).click();
  await page.getByLabel('Product name').fill('Pre-workout blend');
  await page.getByRole('button', { name: 'Save shortcut' }).click();
  await page.getByRole('button', { name: 'Log Pre-workout blend', exact: true }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup' }).click();
  const exported = await download;

  const receivingDevice = await browser.newContext();
  try {
    const receiver = await receivingDevice.newPage();
    await receiver.goto(page.url());
    await receiver.getByLabel('Username', { exact: true }).fill('Phone');
    await receiver.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(receiver.locator('#waterTotal')).toHaveText('0 / 64 oz');
    await receiver.getByRole('button', { name: 'Settings', exact: true }).click();
    receiver.once('dialog', dialog => dialog.accept());
    await receiver.locator('#file').setInputFiles(await exported.path());
    await expect(receiver.locator('#status')).toHaveText('Backup restored.');
    await expect(receiver.locator('#profileName')).toHaveText('Username: Phone');
    await receiver.getByRole('button', { name: 'Water', exact: true }).click();
    await expect(receiver.locator('#waterTotal')).toHaveText('12 / 64 oz');
    await receiver.getByRole('button', { name: 'Supplements', exact: true }).click();
    await expect(receiver.getByRole('button', { name: 'Log Pre-workout blend', exact: true })).toBeVisible();
    await expect(receiver.locator('#supplementHistory')).toContainText('Pre-workout blend');
  } finally {
    await receivingDevice.close();
  }
});

test('checks for an update and installs only after other open copies close', async ({ page, context, request, browserName }) => {
  const appPath = '/manual-update-' + browserName + '/';
  await openApp(page, appPath);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await page.locator('[data-oz="8"]').click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Check for updates', exact: true }).click();
  await expect(page.locator('#appUpdateStatus')).toHaveText('No newer version found.');

  const other = await context.newPage();
  await other.goto(appPath);
  expect((await request.post(appPath + 'release')).ok()).toBe(true);
  await page.getByRole('button', { name: 'Check for updates', exact: true }).click();
  const install = page.getByRole('button', { name: 'Install update', exact: true });
  await install.click();
  await expect(page.locator('#appUpdateStatus')).toHaveText('Close other copies of My Fitness, then try again.');
  await other.close();
  await install.click();
  await expect(page.locator('#waterTotal')).toBeVisible();
  await expect(page.locator('#waterTotal')).toHaveText('8 / 64 oz');
  expect(await page.evaluate(async () => (await caches.keys()).filter(key => key.includes(location.pathname + ':'))))
    .toEqual([await page.evaluate(() => 'my-fitness:' + location.origin + location.pathname + ':next-test')]);
});

test('activates an updated cache after closing the old page and keeps saved data', async ({ page, context, request, browserName }) => {
  test.skip(browserName !== 'chromium', 'The upgrade fixture has one shared release switch.');
  await openApp(page, '/upgrade/');
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await page.getByRole('button', { name: 'Running', exact: true }).click();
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
  })).toEqual(['next-test']);
  await context.setOffline(true);
  await next.reload();
  await next.getByRole('button', { name: 'Running', exact: true }).click();
  await expect(next.locator('#total')).toHaveText('0.25');
});
