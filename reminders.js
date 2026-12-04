function formatReminderTime(time) {
  return new Date('2000-01-01T' + time).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function syncReminderSettings() {
  $('noDrinksTime').value = state.waterReminders?.noDrinks || '';
  $('goalCheckTime').value = state.waterReminders?.belowGoal || '';
  $('reminderSettingsNotice').textContent = '';
}

function renderReminders() {
  const now = new Date();
  const date = localDate(now);
  const time = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  const due = scheduled => !!scheduled && scheduled <= time;
  let waterMessage = '';
  let workoutMessage = '';
  if (!recoveryRequired) {
    const total = state.water.filter(drink => drink.date === date).reduce((sum, drink) => sum + drink.oz, 0);
    const remaining = state.waterGoal - total;
    const reminders = state.waterReminders;
    if (due(reminders?.belowGoal) && remaining > 0) {
      waterMessage = 'Fluid reminder: You’re ' + fmt(remaining) + ' fl oz below your logged goal today.';
    } else if (due(reminders?.noDrinks) && total === 0) {
      waterMessage = 'Fluid reminder: No drinks logged today.';
    }
    const completed = new Set(state.workouts.map(workout => workout.scheduleId));
    const names = state.schedule.filter(plan =>
      plan.date === date && due(plan.reminderTime) && !completed.has(plan.id) &&
      plan.id !== state.activeRoutine?.scheduleId
    ).map(plan => state.routines.find(routine => routine.id === plan.routineId)?.name).filter(Boolean);
    if (names.length) workoutMessage = 'Workout reminder: ' + names.join(' · ');
  }
  const banner = $('reminderBanner');
  banner.hidden = !waterMessage && !workoutMessage;
  for (const [id, message] of [['waterReminderMessage', waterMessage], ['workoutReminderMessage', workoutMessage]]) {
    const output = $(id);
    if (output.textContent !== message) output.textContent = message;
  }
}

$('waterReminderForm').onsubmit = event => {
  event.preventDefault();
  const noDrinks = $('noDrinksTime').value;
  const belowGoal = $('goalCheckTime').value;
  const reminders = {};
  if (validTime(noDrinks)) reminders.noDrinks = noDrinks;
  if (validTime(belowGoal)) reminders.belowGoal = belowGoal;
  state.waterReminders = reminders;
  $('reminderSettingsNotice').textContent = save() ? 'Daily reminders saved.' : '';
};

const reminderDialog = $('workoutReminderDialog');
const reminderInput = $('workoutReminderTime');
const downloadAlert = $('downloadWorkoutAlert');
let reminderPlanId;
let reminderName;

function editWorkoutReminder(plan, routine) {
  reminderPlanId = plan.id;
  reminderName = routine.name;
  reminderInput.value = plan.reminderTime || '';
  downloadAlert.disabled = !validTime(reminderInput.value);
  $('workoutReminderDetails').textContent = reminderName + ' · ' +
    parseLocalDate(plan.date).toLocaleDateString(undefined, { dateStyle: 'full' });
  reminderDialog.showModal();
}

function closeWorkoutReminder() {
  reminderDialog.close();
  $('scheduleDate').focus();
}

reminderInput.oninput = () => { downloadAlert.disabled = !validTime(reminderInput.value); };
$('workoutReminderForm').onsubmit = event => {
  event.preventDefault();
  const plan = state.schedule.find(entry => entry.id === reminderPlanId);
  if (!plan) return;
  if (validTime(reminderInput.value)) plan.reminderTime = reminderInput.value;
  else delete plan.reminderTime;
  save();
  closeWorkoutReminder();
};

function calendarText(value) {
  return value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[,;]/g, '\\$&');
}

function foldCalendarLine(line) {
  const encoder = new TextEncoder();
  let result = '';
  let bytes = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > 75) {
      result += '\r\n ';
      bytes = 1;
    }
    result += character;
    bytes += size;
  }
  return result;
}

downloadAlert.onclick = () => {
  const plan = state.schedule.find(entry => entry.id === reminderPlanId);
  const time = reminderInput.value;
  if (!plan || !validTime(time)) return;
  const dateTime = plan.date.replaceAll('-', '') + 'T' + time.replace(':', '') + '00';
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const title = calendarText('Workout: ' + reminderName);
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//My Fitness//Workout Reminder//EN',
    'BEGIN:VEVENT', 'UID:' + encodeURIComponent(plan.id) + '@my-fitness',
    'DTSTAMP:' + stamp, 'DTSTART:' + dateTime, 'DURATION:PT1M', 'TRANSP:TRANSPARENT',
    'SUMMARY:' + title, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0S', 'DESCRIPTION:' + title,
    'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'
  ];
  const contents = lines.map(foldCalendarLine).join('\r\n') + '\r\n';
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([contents], { type: 'text/calendar;charset=utf-8' }));
  link.download = 'my-fitness-' + plan.date + '.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

syncReminderSettings();
document.addEventListener('visibilitychange', renderReminders);
setInterval(renderReminders, 10000);
