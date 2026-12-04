const $ = id => document.getElementById(id);
const localDate = date => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return date.getFullYear() + '-' + month + '-' + day;
};
const parseLocalDate = date => new Date(date + 'T12:00:00');
const formatLocalTime = time => new Date('2000-01-01T' + time)
  .toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const today = () => localDate(new Date());
const localTime = now => String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
const fmt = number => Number(number.toFixed(2)).toLocaleString();
const formatDuration = seconds => {
  const minutes = Math.floor(seconds / 60);
  const rest = String(seconds % 60).padStart(2, '0');
  if (minutes < 60) return minutes + ':' + rest;
  return Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0') + ':' + rest;
};
const drinkNames = {
  water: 'Water', sparkling: 'Sparkling water', coffee: 'Coffee', tea: 'Tea', energy: 'Energy drink'
};
const uid = () => Date.now() + '-' + Math.random();
const sorted = rows => [...rows].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
const describeWorkout = workout => [
  workout.type === 'Cycling' ? 'Bike ride' : workout.type,
  workout.minutes ? workout.minutes + ' min' : '',
  workout.distanceMiles ? fmt(workout.distanceMiles) + ' mi' : ''
].filter(Boolean).join(' · ');

let state = { runs: [], goals: {} };
let view = new Date();
view.setDate(1);
for (const key of ['date', 'waterDate', 'workoutDate', 'weightDate']) $(key).value = today();

function normalize() {
  state.schemaVersion = SCHEMA_VERSION;
  state.water ??= [];
  state.workouts ??= [];
  state.weights ??= [];
  state.supplementShortcuts ??= [];
  state.supplementLog ??= [];
  state.proteinLog ??= [];
  state.annualGoals ??= {};
  state.waterGoal ??= 64;
  state.workoutGoal ??= 4;
}

function save(redraw = true) {
  normalize();
  const stored = persistState();
  if (redraw) {
    render();
    renderExtras();
  }
  return stored;
}

function tab(name, focus = false) {
  if (recoveryRequired) name = 'settings';
  document.querySelectorAll('.panel').forEach(panel => { panel.hidden = panel.id !== name; });
  document.querySelectorAll('#tabs [data-tab]').forEach(button => {
    const current = button.dataset.tab === name || button.dataset.tab === 'workouts' && name === 'running' ||
      button.dataset.tab === 'water' && name === 'supplements';
    button.classList.toggle('selected', current);
    if (current) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (!recoveryRequired) renderExtras();
  if (name === 'supplements') renderSupplements();
  if (focus) {
    window.scrollTo(0, 0);
    $(name).querySelector('h1').focus({ preventScroll: true });
  }
}

document.querySelectorAll('[data-tab]').forEach(button => {
  button.onclick = () => tab(button.dataset.tab, true);
});

function render() {
  const month = localDate(view).slice(0, 7);
  const year = month.slice(0, 4);
  const goal = state.goals[month] || 30;
  const runs = sorted(state.runs.filter(row => row.date.startsWith(month)));
  const total = runs.reduce((sum, row) => sum + row.miles, 0);
  $('monthTitle').textContent = view.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  $('total').textContent = fmt(total);
  $('goalText').textContent = 'of ' + fmt(goal) + ' miles';
  $('progress').setAttribute('stroke-dashoffset', 515.22 * (1 - Math.min(1, total / goal)));
  $('remaining').textContent = total >= goal ? 'Goal reached!' : fmt(goal - total) + ' miles to go';
  $('runs').textContent = runs.length;
  $('yearTotal').textContent = fmt(state.runs.filter(row => row.date.startsWith(year)).reduce((sum, row) => sum + row.miles, 0));
  $('best').textContent = fmt(runs.reduce((best, row) => Math.max(best, row.miles), 0));
  $('goal').value = goal;
  const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const daily = Array.from({ length: days }, () => 0);
  runs.forEach(row => { daily[Number(row.date.slice(-2)) - 1] += row.miles; });
  const peak = Math.max(1, ...daily);
  $('bars').replaceChildren();
  daily.forEach((miles, index) => {
    const bar = document.createElement('div');
    bar.className = miles ? 'bar active' : 'bar';
    bar.style.height = Math.max(4, miles / peak * 100) + '%';
    bar.title = 'Day ' + (index + 1) + ': ' + fmt(miles) + ' miles';
    $('bars').append(bar);
  });
  list('history', runs, 'runs', row => fmt(row.miles) + ' mi', 'No runs logged this month yet.');
}

function deleteEntry(key, entry) {
  let message = 'Delete this entry?';
  if (key === 'runs') message = 'Delete this run from your mileage totals?';
  if (key === 'workouts' && entry.runId) message = 'Delete this workout and its running mileage?';
  if (!confirm(message)) return;
  state[key] = state[key].filter(row => row.id !== entry.id);
  if (key === 'workouts' && entry.runId) {
    state.runs = state.runs.filter(run => run.id !== entry.runId);
  }
  if (key === 'runs') {
    for (const workout of state.workouts.filter(row => row.runId === entry.id)) {
      delete workout.runId;
      delete workout.distanceMiles;
    }
  }
  save();
}

function list(id, items, key, describe, emptyMessage = 'Nothing logged yet.') {
  const root = $(id);
  root.replaceChildren();
  if (!items.length) root.textContent = emptyMessage;
  items.forEach(entry => {
    const row = document.createElement('div');
    row.className = 'entry';
    const summary = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = describe(entry);
    const date = document.createElement('span');
    date.textContent = parseLocalDate(entry.date).toLocaleDateString(undefined, {
      month: 'short', day: 'numeric', year: 'numeric'
    });
    summary.append(title, document.createElement('br'), date);
    const remove = document.createElement('button');
    remove.className = 'delete';
    remove.textContent = 'Delete';
    remove.setAttribute('aria-label', 'Delete ' + title.textContent + ' on ' + date.textContent);
    remove.onclick = () => deleteEntry(key, entry);
    row.append(summary, remove);
    root.append(row);
  });
}

function renderWeight() {
  const weights = sorted(state.weights).slice(0, 30).reverse();
  const last = weights.at(-1);
  $('latestWeight').textContent = last ? fmt(last.lb) + ' lb' : '—';
  const change = last ? last.lb - weights[0].lb : 0;
  $('weightChange').textContent = weights.length > 1 ?
    (change > 0 ? '+' : '') + fmt(change) + ' lb across displayed entries' :
    'Log entries to see your trend';
  const chart = $('weightChart');
  chart.replaceChildren();
  if (weights.length) {
    const lo = Math.min(...weights.map(row => row.lb)) - 1;
    const hi = Math.max(...weights.map(row => row.lb)) + 1;
    const points = weights.map((row, index) => [
      weights.length === 1 ? 160 : 20 + index * 280 / (weights.length - 1),
      110 - (row.lb - lo) / (hi - lo) * 90
    ]);
    const svg = (tag, attributes) => {
      const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
      chart.append(element);
    };
    svg('polyline', { points: points.map(point => point.join(',')).join(' '), fill: 'none', stroke: '#0d695a', 'stroke-width': 3 });
    points.forEach(([cx, cy]) => svg('circle', { cx, cy, r: 4, fill: '#0d695a' }));
  }
  list('weightHistory', sorted(state.weights), 'weights', row => fmt(row.lb) + ' lb');
}

function renderExtras() {
  const day = $('waterDate').value || today();
  const drinks = state.water.filter(row => row.date === day);
  const total = drinks.reduce((sum, row) => sum + row.oz, 0);
  const water = drinks.filter(row => !row.kind || ['water', 'sparkling'].includes(row.kind))
    .reduce((sum, row) => sum + row.oz, 0);
  const goal = state.waterGoal;
  $('waterTotal').textContent = fmt(total) + ' / ' + fmt(goal) + ' oz';
  $('waterCups').textContent = fmt(total / 8) + ' cups of fluid';
  $('waterOnly').textContent = fmt(water) + ' fl oz from water (still or sparkling)';
  $('waterBar').style.width = Math.min(100, total / goal * 100) + '%';
  $('waterRemaining').textContent = total >= goal ? 'Daily goal reached!' : fmt(goal - total) + ' oz to go';
  $('waterGoal').value = goal;
  $('cups').replaceChildren();
  for (let index = 0; index < Math.ceil(goal / 8); index++) {
    const cup = document.createElement('div');
    const fill = document.createElement('i');
    cup.className = 'cup';
    const capacity = Math.min(8, goal - index * 8);
    fill.style.height = Math.max(0, Math.min(100, (total - index * 8) / capacity * 100)) + '%';
    cup.append(fill);
    $('cups').append(cup);
  }
  list('waterHistory', sorted(state.water), 'water', row =>
    (drinkNames[row.kind] || 'Water') + ' · ' + fmt(row.oz) + ' fl oz · ' + fmt(row.oz / 8) + ' cups');
  const start = new Date();
  start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  const workouts = state.workouts.filter(row => row.date >= localDate(start) && row.date < localDate(end));
  $('workoutCount').textContent = workouts.length + ' / ' + state.workoutGoal;
  $('workoutMinutes').textContent = workouts.reduce((sum, row) => sum + row.minutes, 0) + ' minutes logged';
  $('workoutBar').style.width = Math.min(100, workouts.length / state.workoutGoal * 100) + '%';
  $('workoutGoal').value = state.workoutGoal;
  list('workoutHistory', sorted(state.workouts), 'workouts', describeWorkout);
  renderWeight();
  const year = String(view.getFullYear());
  const annual = state.annualGoals[year] || 360;
  const miles = state.runs.filter(row => row.date.startsWith(year)).reduce((sum, row) => sum + row.miles, 0);
  $('annualGoal').value = annual;
  $('annualProgress').textContent = year + ': ' + fmt(miles) + ' / ' + fmt(annual) + ' miles (' + fmt(miles / annual * 100) + '%)';
}

for (const [id, delta] of [['prev', -1], ['next', 1]]) {
  $(id).onclick = () => { view.setMonth(view.getMonth() + delta); render(); renderExtras(); };
}
$('runForm').onsubmit = event => {
  event.preventDefault();
  const date = $('date').value;
  const miles = Number($('miles').value);
  if (!(miles > 0) || !validDate(date)) return;
  state.runs.push({ id: uid(), date, miles });
  view = parseLocalDate(date);
  view.setDate(1);
  $('miles').value = '';
  save();
};

function addWater(oz, kind = 'water') {
  if (!(oz > 0 && oz <= 256) || !validDate($('waterDate').value)) return;
  if (!Object.hasOwn(drinkNames, kind)) return;
  const drink = { id: uid(), date: $('waterDate').value, oz };
  if (kind !== 'water') drink.kind = kind;
  state.water.push(drink);
  save();
}
document.querySelectorAll('[data-oz]').forEach(button => {
  button.onclick = () => addWater(Number(button.dataset.oz));
});
$('waterDate').onchange = () => renderExtras();
for (const [id, delta] of [['waterPrev', -1], ['waterNext', 1]]) {
  $(id).onclick = () => {
    const date = parseLocalDate($('waterDate').value || today());
    date.setDate(date.getDate() + delta);
    $('waterDate').value = localDate(date);
    renderExtras();
  };
}
$('waterForm').onsubmit = event => {
  event.preventDefault();
  addWater(Number($('customOz').value), $('drinkType').value);
  $('customOz').value = '';
};

const activityButtons = document.querySelectorAll('[data-activity]');
const distanceTypes = ['Running', 'Cycling', 'Walking', 'Hiking'];
const workoutModes = document.querySelectorAll('[data-workout-mode]');
function selectWorkoutMode(mode) {
  $('activityPanel').hidden = mode !== 'activity';
  $('workoutRoutinePanel').hidden = mode !== 'routines';
  workoutModes.forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.workoutMode === mode));
  });
}
workoutModes.forEach(button => {
  button.onclick = () => selectWorkoutMode(button.dataset.workoutMode);
});
selectWorkoutMode('activity');

function updateActivity() {
  const type = $('workoutType').value;
  const showDistance = distanceTypes.includes(type);
  $('distanceField').hidden = !showDistance;
  $('workoutDistance').disabled = !showDistance;
  $('runningNote').hidden = type !== 'Running';
  activityButtons.forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.activity === type));
  });
}
activityButtons.forEach(button => {
  button.onclick = () => {
    const changed = $('workoutType').value !== button.dataset.activity;
    $('workoutType').value = button.dataset.activity;
    if (changed) $('workoutDistance').value = '';
    $('workoutNotice').textContent = '';
    updateActivity();
  };
});
$('workoutType').onchange = () => {
  $('workoutDistance').value = '';
  $('workoutNotice').textContent = '';
  updateActivity();
};
updateActivity();

$('workoutForm').onsubmit = event => {
  event.preventDefault();
  const date = $('workoutDate').value;
  if (!validDate(date)) return;
  const type = $('workoutType').value;
  const minutes = Number($('minutes').value);
  const distance = $('workoutDistance').disabled ? 0 : Number($('workoutDistance').value);
  const workout = { id: uid(), date, type, minutes };
  if (distance > 0) {
    workout.distanceMiles = distance;
    if (type === 'Running') {
      workout.runId = uid();
      state.runs.push({ id: workout.runId, date, miles: distance });
    }
  }
  state.workouts.push(workout);
  $('minutes').value = '';
  $('workoutDistance').value = '';
  $('workoutNotice').textContent = save() ? 'Logged ' + describeWorkout(workout) + '.' : '';
};

$('weightForm').onsubmit = event => {
  event.preventDefault();
  if (!validDate($('weightDate').value)) return;
  state.weights.push({ id: uid(), date: $('weightDate').value, lb: Number($('pounds').value) });
  $('pounds').value = '';
  save();
};
$('goalForm').onsubmit = event => {
  event.preventDefault();
  state.goals[localDate(view).slice(0, 7)] = Number($('goal').value);
  save();
};
$('annualForm').onsubmit = event => {
  event.preventDefault();
  state.annualGoals[String(view.getFullYear())] = Number($('annualGoal').value);
  save();
};
for (const [form, key] of [['waterGoalForm', 'waterGoal'], ['workoutGoalForm', 'workoutGoal']]) {
  $(form).onsubmit = event => {
    event.preventDefault();
    state[key] = Number($(key).value);
    save();
  };
}
$('export').onclick = exportBackup;
$('import').onclick = () => $('file').click();
$('file').onchange = restoreBackup;
