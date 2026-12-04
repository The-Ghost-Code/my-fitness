const STORAGE_KEY = 'miletracker-v1';
const SCHEMA_VERSION = 5;
const SUPPLEMENT_NAME_LIMIT = 100;
const SUPPLEMENT_SERVING_LIMIT = 60;
let recoveryRequired = false;
let originalData;

function isRecord(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T12:00:00');
  return Number.isFinite(date.getTime()) && localDate(date) === value;
}

function validTime(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function validLogName(name) {
  return typeof name === 'string' && !!name.trim() && name.length <= SUPPLEMENT_NAME_LIMIT;
}

function validSupplementProduct(product) {
  return isRecord(product) && typeof product.id === 'string' &&
    validLogName(product.name) &&
    typeof product.serving === 'string' && product.serving.length <= SUPPLEMENT_SERVING_LIMIT;
}

function validateBackup(value) {
  const positive = number => Number.isFinite(number) && number > 0;
  const entries = (rows, check) => Array.isArray(rows) && rows.every(row =>
    isRecord(row) && typeof row.id === 'string' && validDate(row.date) && check(row)
  );
  const optional = (key, check) => value[key] === undefined || check(value[key]);
  const goals = (record, pattern) => isRecord(record) && Object.entries(record).every(
    ([key, goal]) => pattern.test(key) && positive(goal)
  );

  return isRecord(value) &&
    optional('schemaVersion', version => Number.isInteger(version) && version >= 1 && version <= SCHEMA_VERSION) &&
    entries(value.runs, row => positive(row.miles)) &&
    goals(value.goals, /^\d{4}-(0[1-9]|1[0-2])$/) &&
    optional('annualGoals', record => goals(record, /^\d{4}$/)) &&
    optional('water', rows => entries(rows, row =>
      positive(row.oz) && (row.kind === undefined || typeof row.kind === 'string' && Object.hasOwn(drinkNames, row.kind))
    )) &&
    optional('waterReminders', reminders => isRecord(reminders) &&
      [reminders.noDrinks, reminders.belowGoal].every(time => time === undefined || validTime(time))) &&
    optional('supplementShortcuts', shortcuts => Array.isArray(shortcuts) &&
      shortcuts.every(item => validSupplementProduct(item) && (item.reminders === undefined ||
        Array.isArray(item.reminders) && item.reminders.length <= 2 && item.reminders.every(validTime) &&
        new Set(item.reminders).size === item.reminders.length)) &&
      new Set(shortcuts.map(item => item.id)).size === shortcuts.length) &&
    optional('supplementLog', log => entries(log, item => validSupplementProduct(item) && (item.time === '' || validTime(item.time)) &&
      typeof item.shortcutId === 'string') && new Set(log.map(item => item.id)).size === log.length) &&
    optional('proteinLog', log => entries(log, item => validLogName(item.name) &&
      positive(item.grams) && item.grams <= 500) && new Set(log.map(item => item.id)).size === log.length) &&
    optional('proteinGoal', goal => Number.isInteger(goal) && goal >= 1 && goal <= 500) &&
    optional('weights', rows => entries(rows, row => positive(row.lb))) &&
    optional('workouts', rows => entries(rows, row =>
      typeof row.type === 'string' && (row.minutes === 0 || positive(row.minutes)) &&
      (row.distanceMiles === undefined || positive(row.distanceMiles)) &&
      (row.runId === undefined || typeof row.runId === 'string' && row.type === 'Running' && positive(row.distanceMiles)) &&
      (row.scheduleId === undefined || typeof row.scheduleId === 'string')
    )) &&
    optional('waterGoal', goal => positive(goal) && goal <= 256) &&
    optional('workoutGoal', positive) &&
    window.validRoutineData(value);
}

function loadState() {
  try {
    originalData = localStorage.getItem(STORAGE_KEY);
    if (originalData === null) return;
    const saved = JSON.parse(originalData);
    if (!validateBackup(saved)) throw new Error('Unsupported saved data');
    state = saved;
  } catch {
    recoveryRequired = true;
    setRecoveryMode(true);
    $('status').textContent = 'Saved data could not be opened. Export a copy or restore a valid backup to resume logging.';
  }
}

function setRecoveryMode(enabled) {
  $('tabs').hidden = enabled;
  $('otherTrackers').hidden = enabled;
  $('reminderSettings').hidden = enabled;
  if (enabled) tab('settings');
  $('export').disabled = enabled && originalData == null;
}

function persistState() {
  if (recoveryRequired) return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    $('saveError').hidden = true;
    return true;
  } catch {
    $('saveError').textContent = 'Could not save locally. Open Settings and export a backup before closing.';
    $('saveError').hidden = false;
    return false;
  }
}

function exportBackup() {
  const raw = recoveryRequired ? originalData : JSON.stringify(state);
  if (raw == null) return;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  link.download = recoveryRequired ? 'my-fitness-recovery-backup.json' : 'my-fitness-backup.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function restoreBackup() {
  const input = $('file');
  const file = input.files[0];
  input.value = '';
  if (!file) return;
  let backup;
  try {
    backup = JSON.parse(await file.text());
    if (!validateBackup(backup)) throw new Error('Invalid backup');
  } catch {
    $('status').textContent = 'This backup is invalid or uses an unsupported version.';
    return;
  }
  if (!confirm('Replace current data with this backup?')) return;
  const previous = state;
  const wasInRecovery = recoveryRequired;
  state = backup;
  normalize();
  recoveryRequired = false;
  if (!persistState()) {
    state = previous;
    recoveryRequired = wasInRecovery;
    $('status').textContent = 'Could not restore this backup to browser storage.';
    return;
  }
  if (wasInRecovery) setRecoveryMode(false);
  window.resetRoutineBuilder();
  syncReminderSettings();
  render();
  renderExtras();
  $('status').textContent = 'Backup restored.';
}
