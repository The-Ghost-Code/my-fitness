(() => {
  const key = 'my-fitness-username';
  const input = $('username');
  const status = $('profileStatus');
  let username = null;

  function showApp(page = 'water') {
    $('profileName').textContent = username ? 'Username: ' + username : 'No username set.';
    $('welcome').hidden = true;
    $('app').hidden = false;
    tab(recoveryRequired ? 'settings' : page, true);
  }

  function showWelcome(editing = false) {
    $('app').hidden = true;
    $('welcome').hidden = false;
    $('welcomeTitle').textContent = editing ? 'Change username' : 'Welcome';
    $('continueGuest').hidden = editing;
    $('cancelProfile').hidden = !editing;
    input.value = username || '';
    status.textContent = '';
    window.scrollTo(0, 0);
    if (editing) input.focus();
  }

  function continueAs(name) {
    username = name;
    try {
      localStorage.setItem(key, name);
    } catch {
      $('saveError').textContent = 'This browser could not save your profile. It will be available during this visit.';
      $('saveError').hidden = false;
    }
    showApp($('cancelProfile').hidden ? 'water' : 'settings');
  }

  try {
    username = localStorage.getItem(key);
  } catch {
    // The storage recovery screen includes the backup controls.
  }

  $('profileForm').onsubmit = event => {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) {
      status.textContent = 'Enter a username to continue.';
      input.focus();
      return;
    }
    continueAs(name);
  };
  $('continueGuest').onclick = () => continueAs('');
  $('editProfile').onclick = () => showWelcome(true);
  $('cancelProfile').onclick = () => showApp('settings');

  if (username !== null || recoveryRequired) showApp();
  else showWelcome();

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(console.error);
})();
