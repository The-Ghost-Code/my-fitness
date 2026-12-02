(() => {
  const key = 'my-fitness-username';
  const input = $('username');
  const link = $('profileLink');
  const status = $('profileStatus');

  function showUsername(name) {
    input.value = name;
    link.textContent = name || 'Set username';
    link.setAttribute('aria-label', name ? 'Edit username: ' + name : 'Set username');
  }

  try {
    showUsername(localStorage.getItem(key) || '');
  } catch {
    status.textContent = 'Browser storage is unavailable.';
  }

  $('profileForm').onsubmit = event => {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) {
      status.textContent = 'Enter a username.';
      input.focus();
      return;
    }
    try {
      localStorage.setItem(key, name);
      showUsername(name);
      status.textContent = 'Username saved on this device.';
    } catch {
      status.textContent = 'Could not save your username on this device.';
    }
  };

  link.onclick = () => input.focus({ preventScroll: true });
})();
