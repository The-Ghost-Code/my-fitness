(() => {
  if (!('serviceWorker' in navigator)) return;
  const serviceWorker = navigator.serviceWorker;
  const check = $('checkForUpdate');
  const install = $('installUpdate');
  const status = $('appUpdateStatus');
  let installTimeout;

  function showWaiting(registration) {
    if (!registration.waiting) return false;
    install.hidden = false;
    status.textContent = 'An update is ready to install.';
    return true;
  }

  function waitForInstallation(worker) {
    if (['installed', 'activated', 'redundant'].includes(worker.state)) return Promise.resolve();
    return new Promise(resolve => {
      function changed() {
        if (!['installed', 'activated', 'redundant'].includes(worker.state)) return;
        worker.removeEventListener('statechange', changed);
        resolve();
      }
      worker.addEventListener('statechange', changed);
    });
  }

  function resetInstall(message) {
    clearTimeout(installTimeout);
    installTimeout = undefined;
    install.disabled = false;
    status.textContent = message;
  }

  serviceWorker.addEventListener('controllerchange', () => {
    if (installTimeout) location.reload();
  });
  serviceWorker.addEventListener('message', event => {
    if (installTimeout && event.data === 'close-other-copies') {
      resetInstall('Close other copies of My Fitness, then try again.');
    }
  });

  $('appUpdates').hidden = false;
  check.disabled = true;
  serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(registration => {
    function watchInstallation() {
      const worker = registration.installing;
      if (worker) waitForInstallation(worker).then(() => showWaiting(registration));
    }
    registration.addEventListener('updatefound', watchInstallation);
    watchInstallation();
    showWaiting(registration);
    check.disabled = false;

    check.onclick = async () => {
      check.disabled = true;
      status.textContent = 'Checking for updates…';
      try {
        await registration.update();
        if (registration.installing) await waitForInstallation(registration.installing);
        if (!showWaiting(registration)) status.textContent = 'No newer version found.';
      } catch {
        if (!showWaiting(registration)) status.textContent = 'Could not check. Go online and try again.';
      } finally {
        check.disabled = false;
      }
    };

    install.onclick = () => {
      if (!registration.waiting) {
        if (serviceWorker.controller !== registration.active) {
          status.textContent = 'Close and reopen My Fitness to finish the update.';
        } else {
          install.hidden = true;
          status.textContent = 'Check for updates again.';
        }
        return;
      }
      if (!$('routineBuilder').hidden || !$('saveError').hidden) {
        status.textContent = 'Save your work or export a backup before installing.';
        return;
      }
      install.disabled = true;
      status.textContent = 'Installing update…';
      installTimeout = setTimeout(() => resetInstall('Close and reopen My Fitness to finish the update.'), 10000);
      registration.waiting.postMessage('install-update');
    };
  }).catch(() => {
    status.textContent = 'Updates are unavailable. Reopen My Fitness while online.';
  });
})();
