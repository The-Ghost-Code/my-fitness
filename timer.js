(() => {
  const key = 'my-fitness-quick-timer';
  const presets = [10, 30, 60];
  const dialog = $('timerDialog');
  const clock = $('timerClock');
  const status = $('timerStatus');
  const open = $('openTimer');
  const presetButtons = dialog.querySelectorAll('[data-seconds]');
  const startButton = $('timerStart');
  const endButton = $('timerEnd');
  const minutesInput = $('timerMinutes');
  const secondsInput = $('timerSeconds');
  let seconds = 30;
  let endsAt = null;

  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && Number.isInteger(saved.seconds) && saved.seconds >= 1 && saved.seconds <= 59999 &&
      (saved.endsAt === null || Number.isFinite(saved.endsAt) && saved.endsAt >= 0)) {
      seconds = saved.seconds;
      endsAt = saved.endsAt;
      if (!presets.includes(seconds)) {
        minutesInput.value = Math.floor(seconds / 60);
        secondsInput.value = seconds % 60;
      }
    }
  } catch {
    // Timer controls still work for this visit.
  }

  function update() {
    const remaining = endsAt === null ? seconds : Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
    const running = endsAt > 0 && remaining > 0;
    const time = formatDuration(remaining);
    const message = running ? 'Counting down' : endsAt > 0 ? 'Time’s up' : endsAt === 0 ? 'Ended' : 'Ready';
    if (clock.textContent !== time) clock.textContent = time;
    if (status.textContent !== message) status.textContent = message;
    const label = running ? 'Timer · ' + time : endsAt > 0 ? 'Timer done' : 'Timer';
    if (open.textContent !== label) open.textContent = label;
    startButton.disabled = running;
    endButton.disabled = !running;
    presetButtons.forEach(button => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.seconds) === seconds));
    });
  }

  function setEnd(time) {
    endsAt = time;
    try {
      localStorage.setItem(key, JSON.stringify({ seconds, endsAt }));
    } catch {
      // Keep the countdown active in memory.
    }
    update();
  }

  function start() {
    setEnd(Date.now() + seconds * 1000);
  }

  open.onclick = () => {
    update();
    dialog.showModal();
  };
  startButton.onclick = start;
  $('customTimerForm').onsubmit = event => {
    event.preventDefault();
    const duration = Number(minutesInput.value) * 60 + Number(secondsInput.value);
    if (!duration) {
      $('customTimerNotice').textContent = 'Enter a duration of at least one second.';
      return;
    }
    $('customTimerNotice').textContent = '';
    seconds = duration;
    start();
  };
  $('timerRestart').onclick = start;
  endButton.onclick = () => setEnd(0);
  presetButtons.forEach(button => {
    button.onclick = () => {
      $('customTimerNotice').textContent = '';
      seconds = Number(button.dataset.seconds);
      start();
    };
  });
  document.addEventListener('visibilitychange', update);
  setInterval(update, 250);
  update();
})();
